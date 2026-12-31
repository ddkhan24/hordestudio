/**
 * Canonical location graph and timeline geography regression audit.
 * Run with: node scratch/world_graph_consistency_audit.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { buildContext, functionSource } = require('./app_source.js');

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

function json(value) { return JSON.parse(JSON.stringify(value)); }

test('canonical ids win over colliding display names and ambiguous names fail closed', () => {
    const context = buildContext(vm, ['getLocationRef', 'resolveWorldExitTarget', 'findWorldTravelPath'], {});
    const collision = { locations: [
        { id: 'room_a', name: 'hall' },
        { id: 'hall', name: 'Gallery' }
    ] };
    assert.equal(context.getLocationRef(collision, 'hall').id, 'hall');
    assert.equal(context.getLocationRef({ locations: [
        { id: 'a', name: 'Hall' },
        { id: 'b', name: 'hall' }
    ] }, 'hall'), null);
    const duplicateIds = { locations: [
        { id: 'same', name: 'One', exits: [] },
        { id: 'same', name: 'Two', exits: [] }
    ] };
    assert.equal(context.resolveWorldExitTarget(duplicateIds, { targetLocationId: 'same' }), null);
    assert.equal(context.resolveWorldExitTarget(collision, 'to Galler'), null,
        'a misspelled saved exit must remain unresolved instead of guessing');
    assert.equal(context.findWorldTravelPath(collision, 'room', 'hall'), null,
        'the graph walker must not fuzzy-resolve persisted endpoint ids');
});

test('session world view owns dynamic exits and timeline-created locations', () => {
    const context = buildContext(vm, ['worldForSession', 'resolveWorldExitTarget'], {
        isPlainObject: value => value && typeof value === 'object' && !Array.isArray(value)
    });
    const world = { entities: [
        { id: 'template_person', type: 'npc' },
        { id: 'person_a', type: 'npc', sessionOrigin: 'a' },
        { id: 'person_b', type: 'npc', sessionOrigin: 'b' }
    ], locations: [
        { id: 'square', name: 'Square', exits: [] },
        { id: 'secret_a', name: 'Secret Room', sessionOrigin: 'a', exits: [] },
        { id: 'secret_b', name: 'Secret Room', sessionOrigin: 'b', exits: [] }
    ] };
    const session = { id: 'a', dynamicExits: { square: [{ targetLocationId: 'secret_a' }] } };
    const view = context.worldForSession(world, session);
    assert.deepEqual(Array.from(view.locations, location => location.id), ['square', 'secret_a']);
    assert.deepEqual(Array.from(view.entities, entity => entity.id), ['template_person', 'person_a']);
    assert.equal(world.entities.length, 3, 'the projected view must not remove another timeline’s records');
    assert.deepEqual(Array.from(context.worldForSession(world, null).entities, entity => entity.id), ['template_person'],
        'missing session context must not expose all timelines');
    assert.equal(context.resolveWorldExitTarget(view, view.locations[0].exits[0]).id, 'secret_a');
});

test('renaming a location migrates authored and every live timeline reference', () => {
    const state = { worldInstances: { w: { sessions: [] } } };
    const context = buildContext(vm, ['renameWorldLocationId'], {
        state, saveState: async () => {}, saveWorldsState: async () => {}, showToast() {},
        isPlainObject: value => value && typeof value === 'object' && !Array.isArray(value)
    });
    const session = {
        playerLocation: 'old',
        entityStates: { npc: { location: 'old' } },
        locationStates: { old: { danger: 2 } },
        economy: { markets: { old: { stock: 1 } } },
        dynamicExits: { old: [{ targetLocationId: 'old' }] },
        scheduledEvents: [{ locationId: 'old' }],
        npcScheduleOverrides: { npc: [{ locationId: 'old' }] },
        consequences: [{ locationId: 'old' }],
        worldNews: [{ locationId: 'old' }],
        turnEvents: [{ location_id: 'old', from_location_id: 'old', to_location_id: 'old' }],
        playerIdentity: { homeLocationId: 'old' },
        lifeSeed: { homeLocationId: 'old', startLocationId: 'old' }
    };
    state.worldInstances.w.sessions.push(session);
    const world = {
        id: 'w', startLocationId: 'old', groups: [], factions: [], startingLives: [],
        entities: [{ startLocation: 'old', homeLocation: 'old', schedule: [{ locationId: 'old' }] }],
        locations: [
            { id: 'old', name: 'Old Room', exits: [] },
            { id: 'other', name: 'Other', parentLocationId: 'old', exits: [{ targetLocationId: 'old' }] }
        ]
    };
    context.renameWorldLocationId(world, world.locations[0], 'new');
    assert.equal(world.startLocationId, 'new');
    assert.equal(world.locations[1].parentLocationId, 'new');
    assert.equal(world.locations[1].exits[0].targetLocationId, 'new');
    assert.equal(session.playerLocation, 'new');
    assert.equal(session.entityStates.npc.location, 'new');
    assert.equal(session.locationStates.new.danger, 2);
    assert.equal(session.economy.markets.new.stock, 1);
    assert.equal(session.dynamicExits.new[0].targetLocationId, 'new');
    assert.equal(session.npcScheduleOverrides.npc[0].locationId, 'new');
    assert.equal(session.turnEvents[0].to_location_id, 'new');
});

test('deleting a location removes dangling name exits and invalid future session work', () => {
    const state = { worldInstances: { w: { sessions: [] } } };
    const context = buildContext(vm, ['removeWorldLocationRecord'], {
        state, saveState: async () => {}, saveWorldsState: async () => {}, showToast() {},
        isPlainObject: value => value && typeof value === 'object' && !Array.isArray(value)
    });
    const session = {
        playerLocation: 'old', entityStates: { npc: { location: 'old' } },
        locationStates: { old: {} }, economy: { markets: { old: {} } },
        dynamicExits: { safe: ['to Old Room', { targetLocationId: 'old' }] },
        scheduledEvents: [{ locationId: 'old' }, { locationId: 'safe' }],
        npcScheduleOverrides: { npc: [{ locationId: 'old' }, { locationId: 'safe' }] },
        consequences: [{ locationId: 'old' }], worldNews: [{ locationId: 'old' }],
        turnEvents: [{ location_id: 'old' }], playerIdentity: { homeLocationId: 'old' },
        lifeSeed: { homeLocationId: 'old', startLocationId: 'old' }
    };
    state.worldInstances.w.sessions.push(session);
    const world = {
        id: 'w', startLocationId: 'old', entities: [], groups: [], factions: [], startingLives: [],
        locations: [
            { id: 'old', name: 'Old Room', exits: [] },
            { id: 'safe', name: 'Safe', exits: ['to Old Room', { targetLocationId: 'old' }] }
        ]
    };
    context.removeWorldLocationRecord(world, 'old');
    assert.equal(world.startLocationId, 'safe');
    assert.deepEqual(Array.from(world.locations[0].exits), []);
    assert.equal(session.playerLocation, 'safe');
    assert.deepEqual(Array.from(session.dynamicExits.safe), []);
    assert.deepEqual(Array.from(session.scheduledEvents, event => event.locationId), ['safe']);
    assert.deepEqual(Array.from(session.npcScheduleOverrides.npc, block => block.locationId), ['safe']);
    assert.equal(session.consequences[0].locationId, '');
    assert.equal(session.playerIdentity.homeLocationId, '');
    assert.equal(session.lifeSeed.startLocationId, 'safe');
});

test('turn snapshots restore only the active timeline dynamic geography', () => {
    const context = buildContext(vm, ['captureWorldTurnState', 'restoreWorldTurnState'], {
        safeJsonClone: json,
        isPlainObject: value => value && typeof value === 'object' && !Array.isArray(value),
        bumpMemoryEpoch: session => { session._memEpoch = (session._memEpoch || 0) + 1; },
        bumpWorldEpoch: session => { session._worldEpoch = (session._worldEpoch || 0) + 1; }
    });
    const world = {
        locations: [
            { id: 'authored', name: 'Authored' },
            { id: 'kept', name: 'Kept', sessionOrigin: 'a' },
            { id: 'other', name: 'Other timeline', sessionOrigin: 'b' }
        ],
        entities: []
    };
    const session = { id: 'a', name: 'A', history: [], ledger: '', dynamicExits: {}, _memEpoch: 0, _worldEpoch: 0 };
    const snapshot = context.captureWorldTurnState(world, session);
    assert.equal(snapshot.schema, 5);
    world.locations.push({ id: 'ghost', name: 'Ghost', sessionOrigin: 'a' });
    context.restoreWorldTurnState(world, session, snapshot);
    assert.deepEqual(Array.from(world.locations, location => location.id), ['authored', 'other', 'kept']);
});

test('turn snapshots store the latest audit once and restore old snapshots', () => {
    const context = buildContext(vm, ['captureWorldTurnState', 'restoreWorldTurnState'], {
        safeJsonClone: json,
        isPlainObject: value => value && typeof value === 'object' && !Array.isArray(value),
        bumpMemoryEpoch: () => {},
        bumpWorldEpoch: () => {}
    });
    const world = { entities: [], locations: [] };
    const audit = { world_state_version: 7, rejected: [{ reason: 'example' }] };
    const session = { id: 'a', name: 'A', history: [], worldStateVersion: 7,
        lastTurnAudit: audit,
        worldTurnReceipts: [{ receipt: { turn_id: 'turn_7' }, audit }] };
    const snapshot = context.captureWorldTurnState(world, session);
    assert.equal(snapshot.schema, 5);
    assert.equal(Object.hasOwn(snapshot.session, 'lastTurnAudit'), false);
    assert.deepEqual(snapshot.receiptCheckpoint.tail.audit, audit);
    session.lastTurnAudit = { world_state_version: 8 };
    session.worldTurnReceipts.push({ receipt: { turn_id: 'turn_8' }, audit: { world_state_version: 8 } });
    assert.equal(context.restoreWorldTurnState(world, session, snapshot), true);
    assert.deepEqual(session.lastTurnAudit, audit);
    assert.equal(session.worldTurnReceipts.at(-1).receipt.turn_id, 'turn_7');
    assert.equal(session.lastTurnAudit, session.worldTurnReceipts.at(-1).audit,
        'a restored audit must remain the selected receipt audit, not diverge on later annotation');

    const oldSnapshot = json(snapshot);
    oldSnapshot.schema = 4;
    oldSnapshot.session.lastTurnAudit = { world_state_version: 6, source: 'old_snapshot' };
    session.lastTurnAudit = null;
    assert.equal(context.restoreWorldTurnState(world, session, oldSnapshot), true);
    assert.equal(session.lastTurnAudit.source, 'old_snapshot');
});

test('deleting one timeline removes only its story-born people and places', () => {
    const context = buildContext(vm, ['removeWorldTimelineOwnedContent'], {});
    const world = {
        locations: [
            { id: 'square', name: 'Square', exits: ['to Secret A', 'to Secret B'] },
            { id: 'secret_a', name: 'Secret A', sessionOrigin: 'a', exits: [] },
            { id: 'secret_b', name: 'Secret B', sessionOrigin: 'b', exits: [] }
        ],
        entities: [
            { id: 'author', type: 'npc' },
            { id: 'npc_a', type: 'npc', sessionOrigin: 'a' },
            { id: 'npc_b', type: 'npc', sessionOrigin: 'b' }
        ]
    };
    context.removeWorldTimelineOwnedContent(world, 'a');
    assert.deepEqual(Array.from(world.locations, location => location.id), ['square', 'secret_b']);
    assert.deepEqual(Array.from(world.entities, entity => entity.id), ['author', 'npc_b']);
    assert.deepEqual(Array.from(world.locations[0].exits), ['to Secret B']);
});

function deletionFixture() {
    const chosen = { id: 'a', name: 'First summer' };
    const second = { id: 'b', name: 'Second summer' };
    const world = { id: 'original', entities: [{ id: 'npc_a', sessionOrigin: 'a' }],
        locations: [{ id: 'lobby', exits: [{ targetLocationId: 'secret' }] },
            { id: 'secret', sessionOrigin: 'a' }, { id: 'path' }] };
    const otherWorld = { ...json(world), id: 'other' };
    const instance = { activeSessionId: 'a', sessions: [chosen, second] };
    const state = { activeWorldId: 'original', globalSettings: {}, worlds: [world, otherWorld],
        worldInstances: { original: instance, other: { activeSessionId: 'a', sessions: [{ id: 'a' }] } } };
    const dependencies = buildContext(vm, ['getCurrentWorldSession', 'removeWorldTimelineOwnedContent'], { state });
    const controls = new Map();
    const calls = { saves: [], files: [], backups: [], toasts: [], renders: 0, preparations: 0 };
    const document = {
        getElementById(id) {
            if (!controls.has(id)) controls.set(id, { addEventListener() {}, setAttribute() {},
                insertBefore() {}, append() {}, after() {}, closest() { return this; }, classList: { toggle() {}, remove() {}, contains() { return false; } } });
            return controls.get(id);
        },
        querySelector: () => ({ insertBefore() {}, prepend() {}, append() {}, classList: { remove() {} } }),
        querySelectorAll: () => [],
        addEventListener() {}
    };
    const context = { document, window: { matchMedia: () => ({ matches: false, addEventListener() {} }) }, console };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'worlds/app/play-ui.js'), 'utf8'), context);
    const ports = {
        state,
        worldTurnInProgress: false,
        worldMutationInProgress: false,
        getCurrentWorldSession: dependencies.getCurrentWorldSession,
        removeWorldTimelineOwnedContent: dependencies.removeWorldTimelineOwnedContent,
        bumpMemoryEpoch: () => {},
        bumpWorldEpoch: () => {},
        prepareCurrentWorldSession: () => { calls.preparations++; },
        resetWorldInsightFilters: () => {},
        renderWorldPlayState: () => { calls.renders++; },
        pendingWorldSnapshotBackups: new Map([['worldSnapshotBackup:original:a', {}], ['worldSnapshotBackup:other:a', {}]]),
        HordeDB: { delete: async key => calls.backups.push(key) },
        showConfirmModal: (_title, message, confirm) => Object.assign(calls, { message, confirm }),
        saveWorldsState: async ({ worldId }) => {
            calls.saves.push(worldId);
            assert.equal(ports.worldMutationInProgress, true);
            if (calls.failSave) throw new Error('fixture storage failure');
        },
        livingWorldFileServiceAvailable: async () => true,
        livingWorldFileRequest: async (action, options) => calls.files.push([action, JSON.parse(options.body)]),
        showToast: (...toast) => calls.toasts.push(toast)
    };
    context.HordeWorldPlayUi.create(ports).setupWorldPlayLogic();
    const remove = document.getElementById('world-del-session-btn').onclick;
    return { state, world, otherWorld, instance, chosen, second, calls, ports, remove };
}

test('a timeline confirmation keeps its original World and timeline after selection changes', async () => {
    const { state, world, otherWorld, instance, second, calls, ports, remove } = deletionFixture();
    const otherBefore = json(otherWorld);
    remove();
    assert.match(calls.message, /First summer/);
    instance.activeSessionId = 'b';
    state.activeWorldId = 'other';
    await calls.confirm();
    assert.deepEqual(instance.sessions, [second]);
    assert.equal(instance.activeSessionId, 'b');
    assert.deepEqual(json(otherWorld), otherBefore);
    assert.deepEqual(Array.from(world.locations, place => place.id), ['lobby', 'path']);
    assert.equal(world.locations[0].exits.length, 0);
    assert.equal(world.entities.length, 0);
    assert.deepEqual(calls.saves, ['original']);
    assert.deepEqual(calls.files, [['delete', { worldId: 'original', timelineId: 'a' }]]);
    assert.deepEqual(calls.backups, ['worldSnapshotBackup:original:a']);
    assert.equal(ports.pendingWorldSnapshotBackups.has('worldSnapshotBackup:other:a'), true);
    assert.equal(calls.preparations, 0);
    assert.equal(calls.renders, 0);
    assert.equal(ports.worldMutationInProgress, false);
});

test('a failed timeline deletion save restores the selected timeline and exact World geography', async () => {
    const { world, instance, chosen, second, calls, ports, remove } = deletionFixture();
    const worldBefore = json(world);
    calls.failSave = true;
    remove();
    await calls.confirm();
    assert.deepEqual(instance.sessions, [chosen, second]);
    assert.equal(instance.activeSessionId, 'a');
    assert.deepEqual(json(world), worldBefore);
    assert.equal(calls.files.length, 0);
    assert.equal(calls.backups.length, 0);
    assert.equal(ports.pendingWorldSnapshotBackups.has('worldSnapshotBackup:original:a'), true);
    assert.equal(ports.worldMutationInProgress, false);
    assert.match(calls.toasts.at(-1)[0], /timeline was kept/);
});

test('play and prompt paths resolve exits against the same session world view', () => {
    const play = functionSource('renderWorldPlayState');
    const turn = functionSource('executeWorldTurn');
    assert.match(play, /const playWorldView = worldForSession\(world, sess\)/);
    assert.match(play, /HordeWorldPlayerView\.allowedExits\(playWorldView, sess, loc,\s+resolveWorldExitTarget\)/);
    assert.match(turn, /const visibleWorld = worldForSession\(world, sess\)/);
    assert.match(turn, /getLocationRef\(visibleWorld, ex\.targetLocationId \|\| getExitTargetName\(ex\)\)/);
});

(async () => {
    let passed = 0;
    for (const { name, fn } of tests) {
        try {
            await fn();
            passed++;
            console.log(`✓ ${name}`);
        } catch (error) {
            console.error(`✗ ${name}`);
            throw error;
        }
    }
    console.log(`\n${passed}/${tests.length} world graph consistency checks passed.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
