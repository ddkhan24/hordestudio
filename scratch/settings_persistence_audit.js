const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { functionSource } = require('./app_source');

const html = fs.readFileSync('index.html', 'utf8');
const loadState = functionSource('loadState');
const setupSettings = functionSource('setupGlobalSettings');
const persistence = fs.readFileSync('infrastructure/persistence/state.js', 'utf8');
const fullBackup = fs.readFileSync('infrastructure/transfer/full-backup.js', 'utf8');
const { isPlainObject, safeJsonClone } = require('../infrastructure/utilities/value-shapes');

let passed = 0;
async function test(name, fn) {
    await fn();
    passed += 1;
    console.log(`✓ ${name}`);
}

function fixture() {
    const events = [];
    const context = { isPlainObject, localStorage: { setItem: (key, json) => events.push([key, JSON.parse(json)]) } };
    vm.createContext(context);
    vm.runInContext(fullBackup, context);
    vm.runInContext(persistence, context);
    const state = { globalSettings: { rememberApiKey: false, defaultModel: 'fixture/model', localApiKey: 'local-key',
        embeddingApiKey: 'embedding-key', localTtsApiKey: 'tts-key', localImageApiKey: 'image-key',
        comfyWorkflow: { large: true }, comfyWorkflowProfiles: [{ name: 'Example', workflow: { large: true } }],
        vh2SelfHosts: { local: { url: 'https://fixture.invalid', accessToken: 'host-key' } },
        labs: { apiKey: 'labs-key' } }, apiKey: 'cloud-key' };
    let databaseError;
    const ports = {
        state, safeJsonClone, SETTINGS_MIRROR_KEY: 'mirror',
        HordeDB: { setMultiple: async values => { events.push(['database', values]); if (databaseError) throw databaseError; } }
    };
    ports.redactGlobalSettingsCredentials = context.HordeFullBackup.create(ports).redactGlobalSettingsCredentials;
    const service = context.HordeAppPersistence.create(ports);
    Object.assign(ports, service);
    return { state, events, service, fail: error => { databaseError = error; } };
}

(async () => {
await test('Settings use a dedicated small persistence transaction', async () => {
    const handler = setupSettings.match(/document\.getElementById\('save-global-settings'\)\.onclick = async \(\) => \{([\s\S]*?)\n    \};/);
    assert.ok(handler, 'Settings save handler should exist');
    assert.match(handler[1], /await persistGlobalSettingsOnly\(\)/);
    assert.doesNotMatch(handler[1], /await saveState\(\)/);
    const { state, events, service } = fixture();
    await service.persistGlobalSettingsOnly();
    assert.deepEqual(events.map(([key]) => key), ['database', 'mirror']);
    const stored = events[0][1];
    assert.equal(stored.globalSettings.defaultModel, state.globalSettings.defaultModel);
    assert.equal(stored.apiKey, '');
    assert.ok(Object.keys(stored).every(key => key === 'globalSettings' || /(?:ApiKey|apiKey|customHeaders)$/.test(key)));
    state.globalSettings.rememberApiKey = true;
    await service.persistGlobalSettingsOnly();
    assert.equal(events[2][1].apiKey, 'cloud-key');
});

await test('saved settings are timestamped and restored from the newest store', async () => {
    const { service, events } = fixture();
    await service.persistGlobalSettingsOnly();
    const timestamp = events[0][1].globalSettings.settingsSavedAt;
    assert.ok(timestamp > 0);
    assert.equal(events[1][1].settingsSavedAt, timestamp);
    assert.match(loadState, /storedSettingsTime >= mirroredSettingsTime/);
    assert.match(loadState, /Recovered Settings from the local fallback snapshot/);
});

await test('recovery storage cannot overwrite a newer tab after a revision conflict', async () => {
    const { events, service, fail } = fixture();
    fail(Object.assign(new Error('fixture stale revision'), { code: 'STATE_CONFLICT' }));
    await assert.rejects(service.persistGlobalSettingsOnly(), /stale revision/);
    assert.deepEqual(events.map(([key]) => key), ['database']);
    events.length = 0;
    fail(new Error('fixture storage quota'));
    await assert.rejects(service.persistGlobalSettingsOnly(), /storage quota/);
    assert.deepEqual(events.map(([key]) => key), ['database', 'mirror']);
});

await test('recovery storage excludes credentials and heavyweight workflows', async () => {
    const { events, service } = fixture();
    await service.persistGlobalSettingsOnly();
    const mirror = events[1][1];
    for (const key of ['localApiKey', 'embeddingApiKey', 'localTtsApiKey', 'localImageApiKey'])
        assert.ok(!(key in mirror));
    assert.equal(mirror.vh2SelfHosts.local.accessToken, '');
    assert.ok(!('apiKey' in mirror.labs));
    assert.deepEqual(mirror.comfyWorkflow, {});
    assert.deepEqual(mirror.comfyWorkflowProfiles, [{ name: 'Example', workflow: {} }]);
});

await test('cloud-key session behavior is clearly reported', () => {
    assert.match(setupSettings, /API keys remain in this tab only/);
    assert.match(setupSettings, /Settings saved for future sessions/);
    assert.match(setupSettings, /STATE_CONFLICT'[\s\S]*?Reload this tab before saving again/);
});

await test('the changed persistence bundle is cache-busted consistently', () => {
    const versions = [...html.matchAll(/(?:style\.css|help-system\.js|app\.js)\?v=([^"']+)/g)].map(match => match[1]);
    assert.equal(versions.length, 3);
    assert.equal(new Set(versions).size, 1, 'style, help and app assets must advance under one cache key');
    assert.match(versions[0], /^\d{8}-[a-z0-9-]+$/i);
});

console.log(`\n${passed} Settings persistence checks passed.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
