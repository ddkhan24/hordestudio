/** Unseen world names, verbs, entities and state graphs use the same operations. */
'use strict';
const assert = require('node:assert/strict');
const { compile } = require('../worlds/scene-draft');
const { executeLinkedActions } = require('../worlds/linked-world-actions');

function runWorld(seed, verb, initialState, nextState, requirement) {
    const world = { id: `world_${seed}`, entities: [{ id: `device_${seed}`,
        name: `Device ${seed}`, type: 'object', interactable: {
            initialState, transitions: [{ from: initialState, to: nextState,
                requiredItem: requirement }] } }], locations: [
        { id: `place_${seed}`, name: `Place ${seed}`, exits: [] }
    ] };
    const session = { id: `session_${seed}`, playerLocation: `place_${seed}`,
        entityStates: { [`device_${seed}`]: { location: `place_${seed}` } },
        locationStates: {}, inventory: [requirement], npcRelationships: {},
        history: [], turnCount: 1, worldStateVersion: 1 };
    const input = `I ${verb} the device.`;
    const draft = { protocol: 'scene_draft_v3', narrative: [
        { id: 'p1', action_id: 'alter_device', text: `The device becomes ${nextState}.` }
    ], actions: [{ action_id: 'alter_device', kind: 'physical', status: 'resolved',
        response_id: 'p1', action_effects: { interactable_transition: [
            { target_id: `device_${seed}`, to_state: nextState } ] } }],
    events: [], effects: {}, speech: [], commitments: [] };
    const compiled = compile(draft, { input, linkedRequired: true, effectKeys: [],
        inventory: session.inventory, locations: world.locations.map(item => item.id),
        present: [], commitments: [], now: 0 });
    assert(compiled.ok, JSON.stringify(compiled.errors));
    const result = executeLinkedActions(compiled.linkedPlan, world, session);
    assert(result.ok, JSON.stringify(result.errors));
    assert.equal(result.working.getEntity(`device_${seed}`).state.interactableState, nextState);
    assert.equal(session.entityStates[`device_${seed}`].interactableState, undefined);
}
runWorld('moss', 'consecrate', 'dormant', 'luminous', 'Saffron lens');
runWorld('brass', 'retune', 'discordant', 'harmonic', 'Copper fork');
runWorld('glass', 'anneal', 'brittle', 'resilient', 'Silver tongs');

const dynamicWorld = { id: 'dynamic_world', entities: [],
    locations: [{ id: 'quay', name: 'Quay', exits: [] }] };
const dynamicSession = { id: 'dynamic_session', playerLocation: 'quay',
    entityStates: {}, locationStates: {}, inventory: [], npcRelationships: {},
    history: [], turnCount: 1, worldStateVersion: 1 };
const accepted = executeLinkedActions({ actions: [
    { action_id: 'discover', status: 'resolved', action_effects: { location_introduce: [
        { id: 'amber_alcove', name: 'Amber Alcove', connects_to: 'quay' }] } },
    { action_id: 'meet', status: 'resolved', depends_on: [
        { action_id: 'discover', outcome: 'succeeded' } ], action_effects: {
            entity_introduce: [{ id: 'npc_tavi', name: 'Tavi',
                location_id: 'amber_alcove', persona: 'patient cartographer' }] } },
    { action_id: 'enter', status: 'resolved', depends_on: [
        { action_id: 'meet', outcome: 'succeeded' } ], action_effects: {
            actor_move: [{ actor_id: 'player', to_location_id: 'amber_alcove' }] } },
    { action_id: 'trust', status: 'resolved', state_conditions: [
        { fact: 'actor_at', subject_id: 'npc_tavi', operator: 'equals', value: 'amber_alcove' }
    ], action_effects: { relation_set: [{ subject_id: 'npc_tavi',
        target_id: 'player', value: 35 }] } }
], events: [], narrative: [] }, dynamicWorld, dynamicSession);
// Player is a valid actor ID even without a stored entity definition.
assert(accepted.ok, JSON.stringify(accepted.errors));
assert.equal(accepted.working.getSession('playerLocation'), 'amber_alcove');
assert.equal(accepted.working.getEntity('npc_tavi').state.location, 'amber_alcove');
assert.equal(accepted.working.getSession('npcRelationships')['npc_tavi|player'].score, 35);
assert.equal(dynamicSession.playerLocation, 'quay');
const saved = JSON.parse(JSON.stringify(accepted.working.prepare()));
assert.deepEqual(saved.world.locations.find(row=>row.id==='quay').exits,[], 'Shared map must not gain a private exit');
assert.equal(saved.session.dynamicExits.quay[0].targetLocationId, 'amber_alcove');
assert.equal(saved.world.entities.find(n=>n.id==='npc_tavi').sessionOrigin, dynamicSession.id);
assert.equal(saved.world.locations.find(n=>n.id==='amber_alcove').sessionOrigin, dynamicSession.id);
const attempt=(effect,entry,session=saved.session)=>executeLinkedActions({
    actions:[{action_id:'attempt',status:'resolved',action_effects:{[effect]:[entry]}}],
    events:[],narrative:[]},saved.world,session);
const sibling={...dynamicSession,id:'other'};
for (const [type,value,session] of [
    ['entity_introduce',{id:'player',name:'Impostor',location_id:'quay',persona:'traveler'}],
    ['entity_introduce',{id:'second',name:' TAVI ',location_id:'quay',persona:'surveyor'}],
    ['entity_introduce',{id:'third',name:'Linn',location_id:'amber_alcove',persona:'surveyor'},sibling],
    ['entity_introduce',{id:'fourth',name:'  ',location_id:'quay',persona:'surveyor'}],
    ['location_introduce',{id:'another',name:' amber   alcove ',connects_to:'quay'}],
    ['location_introduce',{id:'cellar',name:'Cellar',connects_to:'unknown_building'}],
    ['location_introduce',{id:'cellar',name:'Cellar',connects_to:'amber_alcove'},sibling],
    ['location_introduce',{id:'quay',name:'Remapped',connects_to:'quay'}],
    ['actor_move',{actor_id:'player',to_location_id:'amber_alcove'},sibling]
]) {
    const result=attempt(type,value,session);
    assert(!result.ok || result.outcomes.get('attempt')!=='succeeded',JSON.stringify(value));
}
const building=executeLinkedActions({actions:[
    {action_id:'find',status:'resolved',action_effects:{location_introduce:[
        {id:'old_mill',name:'Old Mill',connects_to:'quay'}]}},
    {action_id:'descend',status:'resolved',action_effects:{location_introduce:[
        {id:'cellar',name:'Mill Basement',connects_to:'old_mill'}]}},
    {action_id:'meet',status:'resolved',action_effects:{entity_introduce:[
        {id:'warden',name:'Eda',location_id:'cellar',persona:'Night warden'}]}}
],events:[],narrative:[]},dynamicWorld,dynamicSession);
assert(building.ok,JSON.stringify(building.errors));
const recovered=JSON.parse(JSON.stringify(building.working.prepare()));
assert.equal(recovered.session.dynamicExits.old_mill[0].targetLocationId,'cellar');
assert.equal(recovered.session.entityStates.warden.location,'cellar');
assert.equal(recovered.session.playerLocation,'quay');
assert.deepEqual(dynamicWorld.locations[0].exits,[]);
console.log('PASS unseen verbs, worlds, interactables, and same-turn dynamic references');
