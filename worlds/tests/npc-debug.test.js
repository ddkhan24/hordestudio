const test = require('node:test');
const assert = require('node:assert/strict');
const needs = require('../npc-needs.js');
const health = require('../npc-health.js');

function fixture() {
    const world = { settings: { npcNeedsEnabled: true, npcHealthEnabled: true }, locations: [] };
    const npc = { id: 'mara', name: 'Mara', type: 'npc',
        needProfile: needs.defaultProfile(true), healthProfile: health.defaultProfile(true) };
    const session = { id: 'timeline-a', turnCount: 1,
        worldClock: { absoluteMinutes: 0, turnCount: 1 },
        entityStates: { mara: { location: 'foyer' } } };
    return { world, npc, session };
}
test('optional debug reports before/after, exposure and proof rejection without changing state', () => {
    const logged = fixture(), plain = fixture(), events = [];
    const debug = { detailed: true, emit: (type, data) => events.push({ type, data }) };
    for (const f of [logged, plain]) {
        needs.tick(f.world, f.session, [f.npc], 0);
        health.tick(f.world, f.session, [f.npc], 0);
        f.session.entityStates.mara.needState.causes.sustenance.hunger = 100;
    }
    needs.tick(logged.world, logged.session, [logged.npc], 480, debug);
    health.tick(logged.world, logged.session, [logged.npc], 480, debug);
    needs.tick(plain.world, plain.session, [plain.npc], 480);
    health.tick(plain.world, plain.session, [plain.npc], 480);
    assert.deepEqual(logged.session.entityStates, plain.session.entityStates);
    assert.ok(events.some(item => item.type === 'tick' && item.data.before && item.data.after
        && item.data.elapsedMinutes === 480));
    assert.ok(events.some(item => item.type === 'tick' && item.data.afterExposures));
    assert.equal(health.applyConfirmed(logged.world, logged.session, logged.npc,
        [{ type: 'damage', amount: 20 }], { id: 'proof-1', committed: true, source: 'test' }, debug), true);
    assert.equal(health.applyConfirmed(logged.world, logged.session, logged.npc,
        [{ type: 'damage', amount: 20 }], { id: 'proof-1', committed: true, source: 'test' }, debug), false);
    assert.ok(events.some(item => item.type === 'confirmed_effect'
        && item.data.proofId === 'proof-1' && item.data.source === 'test'));
    assert.ok(events.some(item => item.type === 'rejected' && item.data.reason === 'duplicate_proof'));
});
test('invalid game minute emits warning and leaves states untouched', () => {
    const f = fixture(), events = [];
    const debug = { emit: (type, data) => events.push({ type, data }) };
    const before = structuredClone(f.session.entityStates);
    needs.tick(f.world, f.session, [f.npc], NaN, debug);
    health.tick(f.world, f.session, [f.npc], NaN, debug);
    assert.deepEqual(f.session.entityStates, before);
    assert.deepEqual(events.map(item => item.data.reason),
        ['invalid_world_minute', 'invalid_world_minute']);
});
