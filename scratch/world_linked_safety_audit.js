'use strict';
const assert = require('node:assert/strict');
const { executeLinkedActions } = require('../worlds/linked-world-actions');

const world = { id: 'safety', entities: [
    { id: 'key', name: 'Bronze key', type: 'item' },
    { id: 'guide', name: 'Guide', type: 'npc' }
], locations: [
    { id: 'a', name: 'Foyer', exits: [{ targetLocationId: 'b', travelTime: 60 }] },
    { id: 'b', name: 'Vault', exits: [{ targetLocationId: 'a', travelTime: 60 }] }
] };
const initial = { id: 'safety_session', playerLocation: 'a', inventory: [],
    entityStates: { player: { location: 'a' }, key: { location: 'b' },
        guide: { location: 'b', inventory: ['Coin'] } },
    unlockedExits: {}, locationStates: {}, npcRelationships: {}, engineEvents: [],
    turnCount: 1, bonusTimeMinutes: 0, worldStateVersion: 1 };
const action = (id, kind, effects) => ({ action_id: id, kind, status: 'resolved',
    action_effects: effects });
const run = (actions, session = initial, includedMinutes = 0) => executeLinkedActions({
    actions, events: [],
    narrative: actions.map(entry => ({ action_id: entry.action_id, text: 'The requested step completes.' }))
}, world, structuredClone(session), {
    includedTurnMinutes: includedMinutes,
    canMove(view, state, _actor, from, to) {
        const exit = view.locations.find(location => location.id === from)?.exits
            .find(candidate => candidate.targetLocationId === to);
        return { ok: !!exit, travelTime: exit?.travelTime,
            elapsedMinutes: includedMinutes + state.bonusTimeMinutes };
    }
});

for (const transfer of [{ item_id: 'key', from_id: 'b', to_id: 'player' },
    { item_id: 'Coin', from_id: 'guide', to_id: 'player' }]) {
    const result = run([action('take', 'physical', { item_transfer: [transfer] })]);
    assert(result.ok);
    assert.equal(result.outcomes.get('take'), 'blocked');
    assert.equal(result.blockedReasons.get('take'), 'item_out_of_reach');
    assert.deepEqual(result.working.getSession('inventory'), []);
    assert.deepEqual(result.confirmedEffects, []);
}

const local = structuredClone(initial);
local.entityStates.key.location = 'a';
const pickup = run([action('take', 'physical', { item_transfer: [
    { item_id: 'key', from_id: 'a', to_id: 'player' }
] })], local);
assert(pickup.ok);
assert.equal(pickup.outcomes.get('take'), 'succeeded');
assert.deepEqual(pickup.working.getSession('inventory'), [{ id: 'key', name: 'Bronze key', quantity: 1 }]);

const movement = { actor_move: [{ actor_id: 'player', to_location_id: 'b' }] };
for (const kind of ['observation', 'speech', 'question', 'wait']) {
    const unrelated = run([action('action', kind, {
        time_advance: [{ minutes: 60 }], ...movement
    })]);
    assert(unrelated.ok);
    assert.equal(unrelated.outcomes.get('action'), 'blocked');
    assert.equal(unrelated.blockedReasons.get('action'), 'unrequested_player_movement');
    assert.equal(unrelated.working.getSession('playerLocation'), 'a');
    assert.equal(unrelated.working.getSession('bonusTimeMinutes'), 0);
}

const rushed = run([action('go', 'travel', movement)]);
assert(rushed.ok);
assert.equal(rushed.blockedReasons.get('go'), 'insufficient_travel_time');
const travel = action('go', 'travel', { time_advance: [{ minutes: 60 }], ...movement });
const stated = run([travel], initial, 5);
assert(stated.ok);
assert.equal(stated.outcomes.get('go'), 'succeeded');
assert.equal(stated.working.getSession('playerLocation'), 'b');
assert.equal(stated.working.getSession('bonusTimeMinutes'), 55,
    'the five minutes included in the ordinary turn count toward the sixty-minute route');
const waitThenTravel = run([action('wait', 'wait', { time_advance: [{ minutes: 30 }] }), travel]);
assert(waitThenTravel.ok);
assert.equal(waitThenTravel.working.getSession('bonusTimeMinutes'), 90,
    'a separate wait remains additional to journey time');
assert.equal(initial.playerLocation, 'a');
assert.deepEqual(initial.inventory, []);
assert.equal(initial.bonusTimeMinutes, 0);
console.log('PASS linked safety: out-of-reach items, action scope, minimum travel time, explicit clocks and canonical state isolation.');
