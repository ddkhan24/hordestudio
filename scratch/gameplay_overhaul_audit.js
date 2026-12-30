/** Regression checks for the August 2026 gameplay-kernel overhaul. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { buildContext, constSource, functionSource } = require('./app_source.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
const turn = functionSource('executeWorldTurn');

let passed = 0;
function test(name, fn) {
    fn();
    passed++;
    console.log(`✓ ${name}`);
}

test('snapshots contain only timeline-owned dynamic characters and locations', () => {
    const context = buildContext(vm, ['captureWorldTurnState', 'restoreWorldTurnState'], {});
    const world = {
        locations: [{ id: 'authored' }, { id: 'mine-place', sessionOrigin: 's1' }, { id: 'their-place', sessionOrigin: 's2' }],
        entities: [{ id: 'template' }, { id: 'mine', sessionOrigin: 's1' }, { id: 'theirs', sessionOrigin: 's2' }]
    };
    const session = { id: 's1', name: 'One', history: [], inventory: [] };
    const snapshot = context.captureWorldTurnState(world, session);
    assert.equal(snapshot.schema, 5);
    assert.deepEqual(JSON.parse(JSON.stringify(snapshot.world.dynamicEntities)).map(item => item.id), ['mine']);
    assert.deepEqual(JSON.parse(JSON.stringify(snapshot.world.dynamicLocations)).map(item => item.id), ['mine-place']);
    assert.equal('locations' in snapshot.world, false, 'shared geography must not be snapshotted wholesale');
    world.locations.push({ id: 'later-authored' });
    world.locations.push({ id: 'later-other-place', sessionOrigin: 's2' });
    world.entities.push({ id: 'later-other', sessionOrigin: 's2' });
    context.restoreWorldTurnState(world, session, snapshot);
    assert(world.locations.some(location => location.id === 'later-authored'));
    assert(world.locations.some(location => location.id === 'later-other-place'));
    assert(world.locations.some(location => location.id === 'mine-place'));
    assert(world.entities.some(entity => entity.id === 'later-other'));
});

test('checks expose conditional outcomes and reject sibling mutations', () => {
    assert.match(turn, /checks:\s*\{\s*type: "array",\s*maxItems: 1,[\s\S]*?on_success: \{[\s\S]*?on_failure: \{/);
    const actions = functionSource('processStructuredActions');
    assert(actions.includes('CHECK_GUARDED_ACTION_FIELDS'));
    assert(actions.includes("reason: 'unconditional_update_beside_check'"));
    assert(functionSource('commitWorldTurnReceipt').includes("reason: 'completed_event_beside_unresolved_check'"));
});

test('pending rolls are queued, block later actions and use engine identities', () => {
    const checks = functionSource('performAuthoritativeChecks');
    assert(checks.includes('sess.pendingChecks.push(pendingRequest)'));
    assert(turn.includes('Resolve the pending check before taking another action.'));
    assert(checks.includes('`check_${turn}_${index + 1}`'));
    assert(checks.includes('sess.pendingChecks = sess.pendingChecks.filter'));
});

test('resources are not rollable by default and custom stat mechanics are editable', () => {
    const { worldStatRollConfig } = buildContext(vm, ['worldStatRollConfig'], {});
    assert.equal(worldStatRollConfig({ id: 'hp', name: 'Health' }).enabled, false);
    assert.equal(worldStatRollConfig({ id: 'cash', name: 'Cash' }).enabled, false);
    assert.equal(worldStatRollConfig({ id: 'agility', name: 'Agility' }).enabled, true);
    assert(html.includes('Per-stat mechanics (recommended)'));
    const editor = fs.readFileSync(path.join(__dirname, '..', 'worlds/app/editor/rules-ui.js'), 'utf8');
    assert(editor.includes('stat-roll-direction'));
    assert(editor.includes('stat-roll-scale'));
});

test('hard reset reseeds authored systems and invalidates background work', () => {
    const source = functionSource('resetWorldTimeline');
    assert(source.includes('scheduledEvents: safeJsonClone'));
    assert(source.includes('turnEvents: []'));
    assert(source.includes('worldTurnReceipts: []'));
    assert(source.includes('pendingChecks: []'));
    assert(source.includes('episodicMemories: []'));
    assert(source.includes('setupComplete: false'));
    assert(source.includes('bumpWorldEpoch(sess)'));
});

test('late World Agent responses cannot enter a changed timeline', () => {
    const source = functionSource('runWorldAgent');
    assert(source.includes('const startEpoch'));
    assert(source.includes('timelineStillExists'));
    assert(source.includes('discarded stale World Agent response'));
});

test('lore supports delimiter-free keywords with token boundaries', () => {
    const { parseLoreKeywords, loreKeywordMatches } = buildContext(vm, ['parseLoreKeywords', 'loreKeywordMatches'], {});
    assert.deepEqual(Array.from(parseLoreKeywords('succession crown queen prince')), ['succession', 'crown', 'queen', 'prince']);
    assert.equal(loreKeywordMatches('the queen arrived', 'queen'), true);
    assert.equal(loreKeywordMatches('a sequence began', 'queen'), false);
});

test('ledger stays bounded while archived canon remains retrievable', () => {
    assert(constSource('WORLD_LEDGER_HOT_LINES').includes('= 100'));
    assert(constSource('WORLD_LEDGER_HOT_CHARS').includes('= 24000'));
    assert(turn.includes('retrieveWorldLedgerArchive(sess, archiveQuery)'));
    assert(!turn.includes("if (!extractedChronicle && kernelConfig.enabled && command !== 'init'"));
});

test('large-world attention rotates and crowded foreground context is bounded', () => {
    const { rotatingWorldWindow } = buildContext(vm, ['rotatingWorldWindow'], {});
    const items = Array.from({ length: 100 }, (_, index) => index);
    assert.notDeepEqual(Array.from(rotatingWorldWindow(items, 10, 1)), Array.from(rotatingWorldWindow(items, 10, 2)));
    assert(turn.includes('selectForegroundNpcs(world, sess, allPresentNPCs, userInput, 16)'));
    assert(turn.includes('additional background people are present'));
});

test('compact gameplay controls and collapsible HUD exist at constrained widths', () => {
    assert(html.includes('id="world-more-btn"'));
    assert(html.includes('id="world-hud-toggle"'));
    assert(css.includes('.world-more-actions.is-open'));
    assert(css.includes('.world-status-col.is-collapsed'));
});

console.log(`\n${passed} gameplay-overhaul checks passed.`);
