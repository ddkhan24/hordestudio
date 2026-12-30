const test = require('node:test');
const assert = require('node:assert/strict');
require('../app/history.js');
globalThis.isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const clone = value => JSON.parse(JSON.stringify(value));
let api;
const ports = {
    safeJsonClone: clone, bumpMemoryEpoch: sess => { sess._memEpoch = (sess._memEpoch || 0) + 1; },
    bumpWorldEpoch: sess => { sess._worldEpoch = (sess._worldEpoch || 0) + 1; },
    worldSnapshotMaterializationCache: new WeakMap(), WORLD_SNAPSHOT_CHECKPOINT_INTERVAL: 20
};
for (const name of ['materializeWorldTurnSnapshot', 'worldSnapshotApply', 'worldSnapshotDiff',
    'captureWorldTurnState', 'restoreWorldTurnState']) Object.defineProperty(ports, name, { get: () => api[name] });
api = globalThis.HordeWorldHistory.create(ports);

function fixture() {
    const world = { entities: [{ id: 'mara', sessionOrigin: 's1' }, { id: 'other', sessionOrigin: 's2' }],
        locations: [{ id: 'room-a', sessionOrigin: 's1' }, { id: 'elsewhere', sessionOrigin: 's2' }] };
    const sess = { id: 's1', name: 'Timeline', history: [], worldStateVersion: 0, turnCount: 0,
        playerLocation: 'room-a', minuteOfDay: 720,
        entityStates: { mara: { location: 'room-a', needs: { hunger: 20 }, health: 100,
            memory: ['home'], relationshipToPlayer: 3 } },
        inventory: ['key'], objectStates: { gate: { locked: true } }, quests: [{ id: 'q', status: 'open' }],
        turnEvents: [], worldTurnReceipts: [] };
    function turn(id, input, mutate) {
        const before = api.captureWorldTurnState(world, sess);
        sess.history.push({ id: `u${id}`, role: 'user', text: input });
        mutate(sess, world);
        sess.turnCount++;
        sess.worldStateVersion++;
        sess.turnEvents.push({ id: `e${id}` });
        sess.worldTurnReceipts.push({ receipt: { turn_id: id }, audit: { world_state_version: sess.worldStateVersion } });
        sess.history.push({ id: `d${id}`, role: 'dm', text: `reply ${id}`, debugTurnId: id, turnSnapshot: before });
    }
    return { world, sess, turn };
}

test('delete a player or DM message restores the atomic turn and every later turn', () => {
    for (const selected of ['u1', 'd1']) {
        const { world, sess, turn } = fixture();
        const before = api.captureWorldTurnState(world, sess);
        turn('1', 'Move together', (s, w) => {
            s.playerLocation = 'room-b'; s.minuteOfDay = 725;
            Object.assign(s.entityStates.mara, { location: 'room-b', needs: { hunger: 30 }, health: 82,
                memory: ['home', 'trip'], relationshipToPlayer: 5 });
            s.inventory = []; s.objectStates.gate.locked = false; s.quests[0].status = 'done';
            w.entities.push({ id: 'visitor', sessionOrigin: 's1' });
            w.locations.push({ id: 'room-b', sessionOrigin: 's1' });
        });
        turn('2', 'Continue', s => { s.minuteOfDay = 730; s.inventory.push('gem'); });
        const result = api.rollbackWorldTimeline(world, sess, selected);
        assert.deepEqual(sess.history, []);
        assert.deepEqual(api.captureWorldTurnState(world, sess).session, before.session);
        assert.deepEqual(api.captureWorldTurnState(world, sess).world, before.world);
        assert.equal(world.entities.some(e => e.id === 'other'), true);
        assert.equal(world.locations.some(e => e.id === 'elsewhere'), true);
        assert.deepEqual(sess.worldTurnReceipts, []);
        assert.deepEqual(result.audit.removedTurnIds, ['1', '2']);
    }
});

test('delete an older turn keeps the preceding turn and supports repeated rollback', () => {
    const { world, sess, turn } = fixture();
    turn('1', 'First', s => { s.playerLocation = 'room-b'; });
    const afterFirst = api.captureWorldTurnState(world, sess);
    turn('2', 'Second', s => { s.minuteOfDay = 725; });
    turn('3', 'Third', s => { s.minuteOfDay = 730; });
    api.rollbackWorldTimeline(world, sess, 'd2');
    assert.deepEqual(sess.history.map(m => m.id), ['u1', 'd1']);
    assert.deepEqual(api.captureWorldTurnState(world, sess).session, afterFirst.session);
    api.rollbackWorldTimeline(world, sess, 'u1');
    assert.equal(sess.playerLocation, 'room-a');
});

test('missing or incomplete checkpoint fails without changing world or transcript', () => {
    const { world, sess, turn } = fixture();
    turn('1', 'Move', s => { s.playerLocation = 'room-b'; });
    const before = clone(sess);
    sess.history[1].turnSnapshot = { schema: 3, session: {}, world: {} };
    assert.throws(() => api.rollbackWorldTimeline(world, sess, 'u1'), /checkpoint/i);
    assert.equal(sess.playerLocation, before.playerLocation);
    assert.deepEqual(sess.history.map(m => m.id), before.history.map(m => m.id));
    assert.equal(sess.rollbackAudits.at(-1).consistency, 'failed');
});

test('explicit rollback restores manual ledger and invalidates asynchronous epochs', () => {
    const { world, sess, turn } = fixture();
    sess.ledger = 'Before'; sess.ledgerManualRevision = 1;
    turn('1', 'Change', s => { s.ledger = 'After'; s.ledgerManualRevision = 2; });
    const memoryEpoch = sess._memEpoch || 0;
    const worldEpoch = sess._worldEpoch || 0;
    api.rollbackWorldTimeline(world, sess, 'd1');
    assert.equal(sess.ledger, 'Before');
    assert.equal(sess.ledgerManualRevision, 1);
    assert.ok(sess._memEpoch > memoryEpoch);
    assert.ok(sess._worldEpoch > worldEpoch);
});

test('other timeline dynamic objects survive rollback', () => {
    const { world, sess, turn } = fixture();
    turn('1', 'Move', (s, w) => { s.playerLocation = 'room-b';
        w.entities.push({ id: 'later', sessionOrigin: 's1' }); });
    const otherEntity = world.entities.find(item => item.id === 'other');
    api.rollbackWorldTimeline(world, sess, 'u1');
    assert.equal(world.entities.find(item => item.id === 'other'), otherEntity);
    assert.equal(world.entities.some(item => item.id === 'later'), false);
});
