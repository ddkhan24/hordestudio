const test = require('node:test');
const assert = require('node:assert/strict');
const needs = require('../npc-needs.js');
const environment = require('../npc-needs-environment.js');
const worldTime = require('../world-time.js');
require('../background-sim.js');
const background = globalThis.HordeBackgroundSim;

function fixture(profile = null, worldEnabled = true) {
    const world = { settings: { npcNeedsEnabled: worldEnabled }, hudConfig: { timeStep: 5 },
        locations: [{ id: 'room', description: 'A plain room.' }] };
    const npc = { id: 'a', type: 'npc', needProfile: profile };
    const session = { turnCount: 1, entityStates: { a: { location: 'room' } },
        locationStates: { room: { conditions: [] } } };
    return { world, npc, session, state: session.entityStates.a };
}
test('six defaults, independent causes, elapsed time and idempotence', () => {
    const f = fixture();
    assert.equal(needs.tick(f.world, f.session, [f.npc], 480), 0);
    assert.deepEqual(f.state.needs, { sustenance: 25, rest: 20, comfort: 15,
        safety: 10, social: 30, engagement: 35 });
    assert.equal(needs.tick(f.world, f.session, [f.npc], 540), 1);
    assert.equal(f.state.needs.sustenance, 25.6);
    assert.equal(needs.tick(f.world, f.session, [f.npc], 540), 0);
    assert.equal(f.state.needState.causes.sustenance.hunger, 25.6);
    assert.equal(f.state.needState.causes.sustenance.thirst, 25.6);
});
test('profiles allow different life forms, rates, starts and disabled categories', () => {
    const profile = needs.defaultProfile(true);
    profile.needs.sustenance.start = 70;
    profile.needs.sustenance.rate = 2;
    profile.needs.rest.enabled = false;
    profile.needs.sustenance.causes.hunger.enabled = false;
    profile.needs.sustenance.causes.thirst.start = 10;
    const f = fixture(profile);
    needs.tick(f.world, f.session, [f.npc], 0);
    assert.equal(f.state.needs.sustenance, 10);
    needs.tick(f.world, f.session, [f.npc], 6000);
    assert.equal(f.state.needs.sustenance, 100);
    assert.equal(f.state.needs.rest, 20);
});
test('migration preserves existing need values and starts at current minute', () => {
    const f = fixture();
    f.npc.needs = { rest: 61, authoredExtra: 12 };
    f.state.needs = { sustenance: 67, custom: 42 };
    needs.tick(f.world, f.session, [f.npc], 10000);
    assert.equal(f.state.needs.sustenance, 67);
    assert.equal(f.state.needs.custom, 42);
    assert.equal(f.state.needs.rest, 61);
    assert.equal(f.state.needs.authoredExtra, 12);
    assert.equal(f.state.needState.lastMinute, 10000);
    needs.tick(f.world, f.session, [f.npc], 10000);
    assert.equal(f.state.needs.sustenance, 67);
});
test('editing a profile adds a cause without resetting an active timeline', () => {
    const f = fixture();
    needs.tick(f.world, f.session, [f.npc], 480);
    needs.tick(f.world, f.session, [f.npc], 540);
    const prior = f.state.needState.causes.sustenance.hunger;
    f.npc.needProfile = needs.defaultProfile(true);
    f.npc.needProfile.needs.sustenance.causes.energy = { enabled: true, weight: 1, start: 5, rate: 3 };
    needs.tick(f.world, f.session, [f.npc], 600);
    assert.equal(f.state.needState.causes.sustenance.hunger, prior + 0.6);
    assert.equal(f.state.needState.causes.sustenance.energy, 5);
    needs.tick(f.world, f.session, [f.npc], 660);
    assert.equal(f.state.needState.causes.sustenance.energy, 8);
});
test('existing worlds default off, individual override and playable exclusion', () => {
    const f = fixture(null, false);
    needs.tick(f.world, f.session, [f.npc], 480);
    assert.equal(f.state.needState, undefined);
    f.npc.needProfile = needs.defaultProfile(true);
    f.npc.playable = true;
    f.session.playerEntityId = f.npc.id;
    needs.tick(f.world, f.session, [f.npc], 480);
    assert.equal(f.state.needState, undefined);
    f.session.playerEntityId = null;
    needs.tick(f.world, f.session, [f.npc], 480);
    assert.ok(f.state.needState);
});
test('confirmed cause changes are specific and replay safe', () => {
    const f = fixture();
    needs.tick(f.world, f.session, [f.npc], 480);
    f.session.worldClock = { absoluteMinutes: 480, turnCount: 1, bonusTimeMinutes: 0 };
    assert.equal(needs.applyConfirmed(f.world, f.session, f.npc,
        [{ need: 'sustenance', cause: 'hunger', delta: -20 }], { id: 'receipt-1', committed: false }), false);
    assert.equal(needs.applyConfirmed(f.world, f.session, f.npc,
        [{ need: 'sustenance', cause: 'hunger', delta: -20 }], { id: 'receipt-1', committed: true }), true);
    assert.equal(f.state.needState.causes.sustenance.hunger, 5);
    assert.equal(f.state.needState.causes.sustenance.thirst, 25);
    assert.equal(f.state.needs.sustenance, 15);
    assert.equal(needs.applyConfirmed(f.world, f.session, f.npc,
        [{ need: 'sustenance', cause: 'hunger', delta: -20 }], { id: 'receipt-1', committed: true }), false);
});
test('environment cache validates, reuses, invalidates and yields to dynamic state', () => {
    const f = fixture();
    const loc = f.world.locations[0], state = f.session.locationStates.room;
    assert.equal(environment.acceptSemanticResult(loc, state, { safety: -1 }), false);
    assert.equal(environment.acceptSemanticResult(loc, state, { inventedObject: true }), false);
    assert.equal(environment.acceptSemanticResult(loc, state, { safety: 20 }), true);
    assert.equal(environment.resolve(loc, state).safety, 20);
    state.environmentProfile = { safety: 90 };
    assert.equal(environment.resolve(loc, state).safety, 90);
    delete state.environmentProfile;
    loc.description = 'Changed.';
    assert.equal(environment.resolve(loc, state).safety, undefined);
});
test('confirmed location conditions and co-presence affect only relevant causes', () => {
    const f = fixture();
    const companion = { id: 'b', type: 'npc' };
    f.session.entityStates.b = { location: 'room' };
    f.session.locationStates.room.environmentProfile = { temperature: 'cold', safety: 10 };
    needs.tick(f.world, f.session, [f.npc, companion], 480);
    needs.tick(f.world, f.session, [f.npc, companion], 540);
    assert.equal(f.state.needState.causes.comfort.cold, 17.2);
    assert.equal(f.state.needState.causes.comfort.heat, 15.2);
    assert.equal(f.state.needState.causes.safety.environmentalDanger, 11.6);
    assert.ok(f.state.needState.causes.social.loneliness < f.state.needState.causes.social.lackOfAffection);
});
test('timeline copies are independent and optional influences can be removed', () => {
    const f = fixture();
    needs.tick(f.world, f.session, [f.npc], 480);
    const other = structuredClone(f.session);
    const remove = needs.registerInfluence('test', () => [{ need: 'safety', cause: 'threats', delta: 5 }]);
    needs.tick(f.world, f.session, [f.npc], 540);
    remove();
    needs.tick(f.world, other, [f.npc], 540);
    assert.ok(f.state.needs.safety > other.entityStates.a.needs.safety);
    assert.equal(other.entityStates.a.needState.lastMinute, 540);
});
test('background clock uses existing world time and keeps input snapshot intact', () => {
    const f = fixture();
    needs.tick(f.world, f.session, [f.npc], worldTime.getWorldTimeData(f.world, f.session).currentTotalMinutes);
    const outcome = background.tick(f.world, f.session, 120, (world, session, minute) => {
        needs.tick(world, session, [f.npc], minute);
        return [];
    });
    assert.equal(outcome.session.entityStates.a.needs.sustenance, 26.2);
    assert.equal(f.state.needs.sustenance, 25);
    assert.equal(outcome.proof.toMinutes - outcome.proof.fromMinutes, 120);
});
test('rewound snapshots reproduce the same state and large populations remain bounded', () => {
    const f = fixture();
    const population = Array.from({ length: 1000 }, (_, index) => ({ id: `npc${index}`, type: 'npc' }));
    f.session.entityStates = Object.fromEntries(population.map(npc => [npc.id, { location: 'room' }]));
    needs.tick(f.world, f.session, population, 480);
    const snapshot = structuredClone(f.session);
    const started = performance.now();
    needs.tick(f.world, f.session, population, 480 + 1440 * 100);
    const elapsed = performance.now() - started;
    const replay = structuredClone(snapshot);
    needs.tick(f.world, replay, population, 480 + 1440 * 100);
    assert.deepEqual(replay.entityStates.npc0.needState, f.session.entityStates.npc0.needState);
    assert.deepEqual(replay.entityStates.npc999.needs, f.session.entityStates.npc999.needs);
    assert.ok(elapsed < 2000, `1000 NPCs took ${elapsed.toFixed(1)} ms`);
});
