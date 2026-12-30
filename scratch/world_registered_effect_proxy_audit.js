'use strict';
const assert = require('node:assert/strict');
const { createWorkingState, guardCanonicalWrites } = require('../worlds/working-state');
require('../worlds/world-time');
require('../worlds/npc-health');
const { createWorldEffectRegistry } = require('../worlds/linked-world-actions');
const world = { id: 'new_world', settings: { npcHealthEnabled: true }, entities: [
    { id: 'player', type: 'player' }, { id: 'guide', type: 'npc' },
    { id: 'keeper', type: 'npc' }, { id: 'loose_key', name: 'Silver key', type: 'item' },
    { id: 'lever', type: 'object', interactable: {
        initialState: 'idle', transitions: [{ from: 'idle', to: 'active' }] } }
], locations: [{ id: 'hall', discoverableItems: ['Scroll'], exits: [{ targetLocationId: 'room' }] },
    { id: 'room', exits: [{ targetLocationId: 'hall' }] }] };
const session = { id: 's1', playerLocation: 'hall', inventory: ['Pebble'],
    entityStates: { player: { location: 'hall' }, guide: { location: 'hall', observations: [{ id: 'obs_known', text: 'The gate is open.', sourceType: 'witnessed' }] },
        keeper: { location: 'hall', observations: [] }, loose_key: { location: 'hall' },
        lever: { location: 'hall' } }, locationStates: {}, dynamicExits: {},
    npcRelationships: {}, engineEvents: [], playerSceneConditions: [],
    bonusTimeMinutes: 0, turnCount: 2 };
const cases = {
    actor_move: { actor_id: 'player', to_location_id: 'room', companion_ids: ['guide'] },
    interactable_transition: { target_id: 'lever', to_state: 'active' },
    item_transfer: { item_id: 'loose_key', from_id: 'hall', to_id: 'player' },
    item_consume: { item_id: 'Pebble', actor_id: 'player' },
    npc_follow: { actor_id: 'guide', following: true },
    npc_goal_set: { actor_id: 'keeper', goal: 'Guard the hall.' },
    knowledge_share: { actor_id: 'guide', recipient_id: 'keeper', observation_id: 'obs_known' },
    item_introduce: { id: 'new_scroll', name: 'Scroll', location_id: 'hall' },
    entity_introduce: { id: 'new_visitor', name: 'Visitor', persona: 'traveler', location_id: 'hall' },
    location_introduce: { id: 'new_cellar', name: 'Cellar', connects_to: 'hall' },
    npc_health_change: { target_id: 'keeper', effect_id: 'health_1', type: 'damage', amount: 15 },
    condition_change: { target_id: 'player', condition: 'tired', action: 'add' },
    relation_set: { subject_id: 'guide', target_id: 'keeper', value: 20 },
    event_emit: { id: 'event_1', type: 'signal', description: 'A bell rings.' },
    time_advance: { minutes: 10 },
    outfit_set: { actor_id: 'player', outfit: 'clean coat' }
};
const registry = createWorldEffectRegistry();
// Contextual introduction has its own proof and guarded-write regression.
assert.deepEqual(registry.types().filter(type => type !== 'contextual_object_introduce').sort(),
    Object.keys(cases).sort(), 'every other registered operation needs a proxy-instrumented case');
for (const [type, payload] of Object.entries(cases)) {
    const guardedWorld = guardCanonicalWrites(world, 'world');
    const guardedSession = guardCanonicalWrites(session, 'sess');
    const working = createWorkingState(guardedWorld, guardedSession);
    registry.run([{ type, payload }], working, {
        sessionId: session.id, canMove: () => ({ ok: true }),
        actionEvents: [{ id: 'proof_scroll', type: 'discovery', status: 'completed',
            actor_id: 'player', target_id: 'new_scroll', item: 'Scroll' },
        { type: 'escort', status: 'completed', actor_id: 'guide', target_id: 'player',
            action: 'join', evidence: 'I will follow you.' },
        { type: 'quest', status: 'completed', actor_id: 'keeper', action: 'accept',
            evidence: 'I accept this goal.' }],
        actionSpeech: [{ speaker: 'guide', statement: 'I will follow you.' },
            { speaker: 'keeper', statement: 'I accept this goal.' }]
    });
    const candidate = working.prepare();
    assert(working.dirtySet.size > 0, `${type} must report dirty state`);
    assert(candidate.world && candidate.session);
    if (type === 'npc_health_change') {
        assert.equal(candidate.session.entityStates.keeper.healthState.general, 85);
        assert.equal(session.entityStates.keeper.healthState, undefined);
    }
}
assert.equal(session.playerLocation, 'hall');
assert.deepEqual(session.engineEvents, []);
assert.throws(() => { guardCanonicalWrites(session, 'sess').entityStates.guide.location = 'room'; },
    /direct_canonical_write:sess\.entityStates\.guide/);
assert.throws(() => guardCanonicalWrites(session, 'sess').engineEvents.push({ id: 'bad' }),
    /direct_canonical_write/);
console.log('PASS all registered effects use guarded working state only');
