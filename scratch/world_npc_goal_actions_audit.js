'use strict';
const assert = require('node:assert/strict');
const { executeNpcGoalStep, acceptNpcGoalProposal,
    decideNpcGoalStep, npcObjectEvidence, npcGoalOptions } = require('../worlds/npc-goal-actions');

const steps = [
    { label: 'takes the brass key', effect: { type: 'item_transfer',
        payload: { actor_id: 'keeper', item_id: 'brass_key', from_id: 'store', to_id: 'keeper' } } },
    { label: 'unlocks the archive door', effect: { type: 'interactable_transition',
        payload: { actor_id: 'keeper', target_id: 'archive_door', to_state: 'open' } } },
    { label: 'enters the archive', effect: { type: 'actor_move',
        payload: { actor_id: 'keeper', to_location_id: 'archive' } } }
];
const world = { id: 'npc_goal', entities: [
    { id: 'keeper', type: 'npc', name: 'Keeper' },
    { id: 'brass_key', type: 'item', name: 'Brass key' }
], locations: [
    { id: 'store', name: 'Store', exits: [{ targetLocationId: 'archive',
        doorId: 'archive_door', requiredItem: 'Brass key', lockState: 'locked' }] },
    { id: 'archive', name: 'Archive', exits: [{ targetLocationId: 'store' }] }
] };
const base = () => ({ id: 'goal_save', playerLocation: 'archive', inventory: [],
    unlockedExits: {}, entityStates: { keeper: { location: 'store', inventory: [] },
        brass_key: { location: 'store' } }, locationStates: {}, npcRelationships: {}, turnCount: 1 });
const canMove = (view, sess, actor, from, to) => ({ ok: !!view.locations.find(p => p.id === from)
    ?.exits.some(exit => exit.targetLocationId === to && (!exit.doorId
        || sess.unlockedExits?.[exit.doorId])), reason: 'locked_or_unmapped' });
const run = (sess, index) => executeNpcGoalStep(world.entities[0], steps[index], world, sess, { canMove });
const missing = base();
delete missing.entityStates.brass_key.location;
assert(!run(missing, 0).ok);
assert.deepEqual(missing.entityStates.keeper.inventory, []);
assert.equal(missing.unlockedExits.archive_door, undefined);
const owned = base();
owned.entityStates.brass_key.location = null;
owned.entityStates.other = { location: 'store', inventory: ['Brass key'] };
world.entities.push({ id: 'other', type: 'npc', name: 'Other' });
assert(!run(owned, 0).ok);
assert.equal(owned.entityStates.keeper.inventory.length, 0);
let session = base();
assert(!run(session, 1).ok, 'the locked door requires the actual key');
assert(!run(session, 2).ok, 'the closed route blocks movement');
for (let index = 0; index < steps.length; index++) {
    if (index === 1) {
        const sealed = executeNpcGoalStep(world.entities[0], steps[index], world, session,
            { canMove, canTransition: () => ({ ok: false, reason: 'sealed_route' }) });
        assert.equal(sealed.reason, 'goal_action_blocked');
        assert.equal(session.unlockedExits.archive_door, undefined,
            'a new obstacle between goal steps rolls back the attempted action');
    }
    const outcome = run(session, index);
    assert(outcome.ok, `${index}: ${outcome.reason}`);
    assert.equal(session.entityStates.keeper.location, 'store', 'no mutation before publication');
    session = structuredClone(outcome.candidate.session); // save/reload between every step
}
assert.equal(session.entityStates.keeper.location, 'archive');
assert.equal(session.unlockedExits.archive_door, true);
assert(session.entityStates.keeper.inventory.some(item =>
    (typeof item === 'string' ? item : item.name) === 'Brass key'));
assert(!run(session, 0).ok, 'a used key cannot be collected twice from its old location');
for (const [goal, description, name] of [
    ['Secure the blue ribbon.', 'A blue ribbon lies on the workbench.', 'blue ribbon'],
    ['Sichere das blaue Band.', 'Ein blaues Band liegt auf der Werkbank.', 'blaues Band']
]) {
    const worldView = { id: 'npc_prose', locations: [{ id: 'atelier',
        name: 'Atelier', description }], entities: [{ id: 'maker',
        name: 'Maker', type: 'npc' }], gameRules: { modules: { inventory: false } } };
    const timeline = { id: 'npc_prose_session', playerLocation: 'atelier',
        inventory: [], turnCount: 1, sceneItemSeeds: {},
        entityStates: { maker: { location: 'atelier', inventory: [],
            goal, goalStatus: 'active' } } };
    const assessment = { source_quote: goal, name, concept_key: name,
        classification: 'established', kind: 'item', operation: 'take',
        place_fit: 'strong', technology_level: 0, supernatural: false,
        special: false, desired_state: '', evidence_id: 'author_location_atelier',
        evidence_quote: description, evidence_relation: 'direct',
        evidence_term: name, rule_id: '', response: '' };
    assert.equal(acceptNpcGoalProposal(worldView.entities[0], {
        npc_id: 'maker', goal, effect: { type: 'item_transfer', payload: {} },
        object_assessment: assessment
    }, worldView, timeline, { allowObjectEvidence: false }), false,
    'a provider without scoped evidence permission cannot guess a citation');
    assert.equal(acceptNpcGoalProposal(worldView.entities[0], {
        npc_id: 'maker', goal, label: goal,
        effect: { type: 'item_transfer', payload: {} },
        object_assessment: assessment
    }, worldView, timeline), true);
    const step = decideNpcGoalStep(worldView.entities[0], worldView, timeline);
    const outcome = executeNpcGoalStep(worldView.entities[0], step,
        worldView, timeline);
    assert(outcome.ok, `${outcome.reason}: ${outcome.detail}`);
    const id = step.effect.payload.item_id;
    assert.equal(outcome.candidate.world.entities.filter(item => item.id === id).length, 1);
    assert.equal(outcome.candidate.session.entityStates.maker.inventory[0].id, id);
    assert.equal(timeline.entityStates.maker.inventory.length, 0,
        'proposal and reducer must not mutate the source timeline');
    const saved = structuredClone(outcome.candidate);
    const reloaded = structuredClone(saved.session);
    assert.equal(npcGoalOptions(saved.world.entities.find(item => item.id === 'maker'),
        saved.world, reloaded).filter(option => option.effect.type === 'item_transfer'
            && option.effect.payload.item_id === id
            && option.effect.payload.to_id === 'maker').length, 0,
        'reloaded owned item is not offered for a duplicate pickup');
}
{
    const worldView = { id: 'npc_knowledge', locations: [{ id: 'room',
        name: 'Room', description: 'A brass cup rests on the shelf. A sealed drawer stands nearby.' }],
        entities: [{ id: 'maker', name: 'Maker', type: 'npc' },
            { id: 'secret', name: 'hidden ruby', type: 'item', locationId: 'room',
                properties: { hidden: true } }] };
    const timeline = { id: 'knowledge_save', playerLocation: 'room', inventory: [],
        entityStates: { maker: { location: 'room', inventory: [],
            goal: 'Take the brass cup', goalStatus: 'active' },
            secret: { location: 'room', hidden: true } },
        turnEvents: [{ id: 'private', type: 'discovery', committed: true,
            location_id: 'room', item: 'hidden ruby' }] };
    const npc = worldView.entities[0];
    const packet = npcObjectEvidence(npc, worldView, timeline);
    assert.equal(packet.length, 1);
    assert(packet[0].text.includes('brass cup'));
    assert(!packet.some(item => item.text.includes('hidden ruby')));
    const assessment = { source_quote: 'brass cup', name: 'brass cup',
        concept_key: 'brass cup', classification: 'established', kind: 'item',
        operation: 'take', place_fit: 'strong', technology_level: 0,
        supernatural: false, special: false, desired_state: '',
        evidence_id: 'committed_event_private', evidence_quote: 'hidden ruby',
        evidence_relation: 'direct', evidence_term: 'hidden ruby',
        rule_id: '', response: '' };
    assert.equal(acceptNpcGoalProposal(npc, { npc_id: npc.id,
        goal: timeline.entityStates.maker.goal,
        effect: { type: 'item_transfer', payload: {} },
        object_assessment: assessment }, worldView, timeline), false,
    'private event cannot authorize an NPC object');
    worldView.locations[0].knowledge = { visibility: 'narrator' };
    assert.equal(npcObjectEvidence(npc, worldView, timeline).length, 0,
        'narrator-only room prose is not NPC knowledge');
    worldView.locations[0].knowledge = { visibility: 'public' };
    assert.equal(npcObjectEvidence(npc, worldView, timeline).length, 1);
    timeline.entityStates.maker.goal = 'Find the spare cup';
    timeline.turnEvents.push({ id: 'seen', type: 'discovery', committed: true,
        location_id: 'room', item: 'spare cup', privateNote: 'Narrator secret' });
    timeline.entityStates.maker.observations = [{ eventId: 'seen',
        sourceType: 'witnessed', evidenceMode: 'direct' }];
    const witnessed = npcObjectEvidence(npc, worldView, timeline);
    assert(witnessed.some(item => item.text === '"item":"spare cup"'));
    assert(!witnessed.some(item => item.text.includes('Narrator secret')));
    timeline.entityStates.maker.location = 'elsewhere';
    assert.equal(npcObjectEvidence(npc, worldView, timeline).length, 0);
}
{
    const worldView = { id: 'npc_switch', locations: [{ id: 'room',
        name: 'Room', description: 'A wall switch is mounted beside the doorway.' }],
        entities: [{ id: 'maker', name: 'Maker', type: 'npc' }] };
    const timeline = { id: 'switch_save', playerLocation: 'room', inventory: [],
        entityStates: { maker: { location: 'room', inventory: [],
            goal: 'Turn on the wall switch.', goalStatus: 'active' } } };
    const npc = worldView.entities[0];
    const proposal = { npc_id: npc.id, goal: timeline.entityStates.maker.goal,
        effect: { type: 'interactable_transition', payload: {} },
        object_assessment: { source_quote: 'wall switch', name: 'wall switch',
            concept_key: 'wall switch', classification: 'established',
            kind: 'interactable', place_fit: 'strong', technology_level: 1,
            supernatural: false, special: false, operation: 'manipulate',
            desired_state: 'on', evidence_id: 'author_location_room',
            evidence_quote: 'A wall switch is mounted beside the doorway.',
            evidence_relation: 'direct', evidence_term: 'wall switch',
            rule_id: '', response: '' } };
    assert.equal(acceptNpcGoalProposal(npc, proposal, worldView, timeline), true);
    const step = decideNpcGoalStep(npc, worldView, timeline);
    const result = executeNpcGoalStep(npc, step, worldView, timeline);
    assert(result.ok, `${result.reason}: ${result.detail}`);
    assert.equal(result.candidate.session.entityStates[step.targetId].interactableState, 'on');
    assert.deepEqual(result.events.map(event => event.type), ['discovery', 'environment']);
    const reloaded = structuredClone(result.candidate);
    assert(npcGoalOptions(npc, reloaded.world, reloaded.session).some(option =>
        option.effect.type === 'interactable_transition'
        && option.effect.payload.target_id === step.targetId
        && option.effect.payload.to_state === 'off'));
}
{
    const worldView = { id: 'npc_discovery', description: 'A modern village.',
        locations: [{ id: 'shed', name: 'Shed',
            description: 'An ordinary workshop with benches and tools.' }],
        entities: [{ id: 'maker', name: 'Maker', type: 'npc' }],
        gameRules: { modules: { inventory: false, universalChecks: false },
            dynamicObjectDiscovery: { enabled: false } } };
    const timeline = { id: 'discovery_save', playerLocation: 'shed', inventory: [],
        turnCount: 1, entityStates: { maker: { location: 'shed', inventory: [],
            goal: 'Find a hammer', goalStatus: 'active' } } };
    const npc = worldView.entities[0];
    assert.equal(acceptNpcGoalProposal(npc, { npc_id: npc.id,
        goal: 'Find a hammer', label: 'Find a hammer',
        effect: { type: 'item_introduce', payload: {} },
        discovery_request: { name: 'hammer' } }, worldView, timeline), true);
    const step = decideNpcGoalStep(npc, worldView, timeline);
    const outcome = executeNpcGoalStep(npc, step, worldView, timeline,
        { checkRoll: () => 20 });
    assert(outcome.ok, `${outcome.reason}: ${outcome.detail}`);
    const itemId = step.effect.payload.id;
    assert.equal(outcome.candidate.world.entities.filter(item => item.id === itemId).length, 1);
    assert.equal(outcome.candidate.session.entityStates[itemId].location, 'shed');
    const reloaded = structuredClone(outcome.candidate);
    assert(npcGoalOptions(npc, reloaded.world, reloaded.session).some(option =>
        option.effect.type === 'item_transfer'
        && option.effect.payload.item_id === itemId),
    'discovered object is selectable after reload');
    assert(!npcGoalOptions(npc, reloaded.world, reloaded.session).some(option =>
        option.effect.type === 'item_introduce'),
    'the NPC has no parallel discovery inventory');
}
console.log('PASS NPC linked goal actions: key, locked door, travel, competing owner, save/reload');
