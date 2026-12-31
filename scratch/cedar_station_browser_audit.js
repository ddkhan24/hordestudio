'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const fixtureServer = `
from pathlib import Path
import horde_mcp_bridge as bridge
from http.server import ThreadingHTTPServer
from living_world_storage import LivingWorldStore

bridge.LIVING_WORLD_STORE = LivingWorldStore(Path(bridge.CONFIG_DIR) / 'worlds')
server = ThreadingHTTPServer(('127.0.0.1', 0), bridge.BridgeHandler)
print(server.server_port, flush=True)
server.serve_forever()
`;

(async () => {
    const directory = mkdtempSync(join(tmpdir(), 'horde-cedar-audit-'));
    const server = spawn(process.env.HORDE_PYTHON_EXECUTABLE || 'python3', ['-c', fixtureServer], {
        cwd: resolve(__dirname, '..'), env: { ...process.env, HORDE_CONFIG_DIR: directory },
        stdio: ['ignore', 'pipe', 'inherit']
    });
    let browser;
    try {
        const port = await new Promise((accept, reject) => {
            server.stdout.once('data', chunk => accept(Number(String(chunk).trim())));
            server.once('error', reject);
            server.once('exit', code => reject(Error('fixture bridge exited: ' + code)));
        });
        browser = await chromium.launch(launchOptions);
        const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
        page.setDefaultTimeout(12000);
        const base = 'http://127.0.0.1:' + port;
        const errors = [];
        let modelCalls = 0;
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            if (route.request().url().includes('/chat/completions')) {
                modelCalls++;
                return route.fulfill({ status: 503, body: 'fixture' });
            }
            return route.request().url().startsWith(base + '/') ? route.continue() : route.abort();
        });
        await page.goto(base);
        await page.waitForFunction(() => !!companionAgencyTimer && state.worlds.some(world => world.id === 'cedar_station'));
        await page.evaluate(() => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            state.globalSettings.companionAgencyPaused = true;
            hideGlobalSettings();
        });
        await page.locator('#nav-worlds-btn').click();
        await page.locator('#world-grid .char-card').filter({ hasText: 'Cedar Station' }).getByRole('button', { name: /Enter World/ }).click();
        await page.locator('#sz-begin-btn').click();
        await page.waitForFunction(() => getCurrentWorldSession()?.setupComplete
            && getCurrentWorldSession().history.some(entry => entry.role === 'dm')
            && !worldTurnInProgress && !worldMutationInProgress);
        await page.evaluate(() => {
            const travel = window.travelThroughWorldExit;
            window.travelThroughWorldExit = async (...args) => {
                const movement = await travel(...args);
                window.fixtureMovement = movement;
                return movement;
            };
        });
        const contents = page.locator('#world-room-object-list');
        const location = () => page.locator('#world-loc-name').innerText();
        const go = async (name, id) => {
            await page.locator('#world-exits-list button').filter({ hasText: name }).click();
            try {
                await page.waitForFunction(id => getCurrentWorldSession()?.playerLocation === id && !worldTurnInProgress && !worldMutationInProgress, id);
            } catch (error) {
                console.error(await page.evaluate(() => ({
                    location: getCurrentWorldSession()?.playerLocation, movement: window.fixtureMovement,
                    turn: worldTurnInProgress, mutation: worldMutationInProgress,
                    toast: document.querySelector('#toast-container').innerText,
                    error: document.getElementById('world-turn-error-text').textContent
                })), errors);
                throw error;
            }
        };
        const act = async (name, feedback) => {
            await contents.getByRole('button', { name, exact: true }).click();
            await page.waitForFunction(text => document.getElementById('world-room-action-feedback').textContent === text && !worldMutationInProgress, feedback);
        };
        const yardExit = page.locator('#world-exits-list button').filter({ hasText: 'Service Yard' });
        assert(await yardExit.isEnabled(), 'the Service Yard starts reachable');
        await go('Lobby', 'cs_lobby');
        assert.equal(await location(), 'Lobby');
        assert.equal(await contents.getByRole('button', { name: 'Take Studio Key' }).count(), 0);
        await act('Open Cabinet', 'You open Cabinet.');
        await act('Take Studio Key', 'You take Studio Key.');
        await act('Take Blue Mug', 'You take Blue Mug.');
        await contents.getByLabel('Carried item').selectOption('cs_mug');
        await contents.getByLabel('Place to put item').selectOption('on:cs_table');
        await act('Place item', 'You put Blue Mug on Worktable.');
        await go('Landing', 'cs_landing');
        await act('Lock', 'You lock door to Studio.');
        await page.locator('#world-room-quick-actions').getByRole('button', { name: 'Wait 5 min' }).click();
        await page.locator('#world-messages-container .world-room-result').last().filter({ hasText: 'You wait 5 minutes.' }).waitFor();
        assert(!await page.locator('.world-action-notice').isVisible());
        const snapshot = await page.evaluate(() => {
            const session = getCurrentWorldSession(), world = state.worlds.find(entry => entry.id === 'cedar_station');
            return { npc: session.entityStates.cs_samira, clock: getWorldTimeData(world, session), config: world.hudConfig,
                player: session.playerLocation, reason: session.lastTurnAudit };
        });
        assert.equal(snapshot.clock.currentTotalMinutes, 17 * 60 + 9);
        assert.equal(snapshot.npc.location, 'cs_lobby', 'Samira stays in the lobby before her appointment');
        const wait = page.locator('#world-room-quick-actions').getByRole('button', { name: 'Wait 5 min' });
        for (let index = 0; index < 4; index++) {
            const previous = await page.evaluate(() => getCurrentWorldSession().worldStateVersion);
            await wait.click();
            await page.waitForFunction(version => getCurrentWorldSession().worldStateVersion > version && !worldMutationInProgress, previous);
            if (!index) {
                const actor = await page.evaluate(() => getCurrentWorldSession().entityStates.cs_samira);
                assert.equal(actor.location, 'cs_landing', '17:10 departure plus two minutes must finish before 17:14');
                assert(!actor.journey);
            }
        }
        const afterShift = await page.evaluate(() => {
            const world = state.worlds.find(entry => entry.id === 'cedar_station'), session = getCurrentWorldSession();
            return { actor: session.entityStates.cs_samira, turn: session.turnCount, clock: getWorldTimeData(world, session),
                door: session.unlockedExits.cs_studio_door, storm: session.scheduledEvents,
                yard: session.locationStates.cs_yard, rules: world.gameRules?.modules,
                path: findWorldTravelPath(world, 'cs_landing', 'cs_studio', {
                    npcId: 'cs_samira', session
                }) };
        });
        assert.equal(afterShift.actor.location, 'cs_landing', JSON.stringify(afterShift));
        assert.equal(afterShift.door, 'locked');
        assert.equal(afterShift.path, null, JSON.stringify(afterShift));
        assert.equal(afterShift.storm.find(event => event.id === 'cs_yard_closure')?.status, 'triggered',
            JSON.stringify({ storm: afterShift.storm, yard: afterShift.yard, rules: afterShift.rules, now: afterShift.clock }));
        assert(afterShift.yard?.conditions.some(condition => /impassable/.test(condition.label)), JSON.stringify(afterShift.yard));
        await go('Lobby', 'cs_lobby');
        await go('Rain Platform', 'cs_platform');
        const yardStatus = await page.evaluate(() => {
            const button = [...document.querySelectorAll('#world-exits-list button')]
                .find(exit => exit.textContent.includes('Service Yard'));
            const session = getCurrentWorldSession();
            return { disabled: button?.disabled, label: button?.textContent, location: session.playerLocation,
                block: worldLocationTravelBlock(session, 'cs_yard'), exits: document.getElementById('world-exits-list').innerText };
        });
        assert(yardStatus.disabled && /impassable after flooding/i.test(yardStatus.label), JSON.stringify(yardStatus));
        await go('Lobby', 'cs_lobby');
        await contents.getByText('on Worktable', { exact: true }).waitFor();
        const saved = await page.evaluate(async () => {
            const session = getCurrentWorldSession();
            const disk = (await HordeDB.get('worldInstance:cedar_station')).sessions.find(entry => entry.id === session.id);
            return { location: disk.playerLocation, mug: disk.entityStates.cs_mug, doors: disk.unlockedExits,
                receipts: disk.worldTurnReceipts.map(entry => entry.audit?.source) };
        });
        assert.equal(saved.location, 'cs_lobby');
        assert.equal(saved.mug.anchorId, 'cs_table');
        assert.equal(saved.doors.cs_studio_door, 'locked');
        assert(saved.receipts.includes('engine_room_action'));
        assert.equal(modelCalls, 0, 'room commands run offline by default');
        const trace = () => page.evaluate(() => {
            const s = state.worldInstances.cedar_station.sessions[0];
            const drops = s.turnEvents.filter(e => e.item_id === 'cs_mug' && e.action === 'drop');
            return drops.map(e => [e.anchor_id, e.witnessed_by.includes('cs_samira'),
                s.entityStates.cs_samira.observations.some(o => o.eventId === e.id && o.text.includes('Worktable'))]);
        });
        assert.deepEqual(await trace(), [['cs_table', true, true]]);
        // An enabled narrator only writes a temporary impression. Neither
        // a late reply nor a provider outage can block or roll back a move.
        const requests = [];
        let finish;
        const held = new Promise(resolve => { finish = resolve; });
        const prose = 'The edge of the signal check slip curls on the worktable.';
        await page.route('**/chat/completions', async route => {
            const index = requests.push(route.request().postDataJSON());
            if (index === 2) await held;
            if (index > 2) return route.fulfill({ status: 503, body: 'offline' });
            return route.fulfill({ status: 200, json: { choices: [{
                message: { role: 'assistant', content: index === 1 ? prose : 'A stale reply.' }, finish_reason: 'stop'
            }] } });
        });
        await page.evaluate(() => {
            Object.assign(state.globalSettings, { apiProvider: 'openrouter', defaultModel: 'mock-model', rememberApiKey: false });
            state.apiKey = 'isolated-fixture';
            state.worlds.find(w => w.id === 'cedar_station').model = 'mock-model';
        });
        await page.locator('#world-more-btn').click();
        await page.locator('#world-session-zero-btn').click();
        await page.locator('#sz-narrate-actions').check();
        await page.locator('#sz-begin-btn').click();
        await page.waitForFunction(() => getCurrentWorldSession().storyPrefs?.narrateActions === true
            && document.getElementById('world-session-zero-overlay').classList.contains('hidden'));
        const version = await page.evaluate(() => getCurrentWorldSession().worldStateVersion);
        await page.locator('#world-user-input').fill('look around');
        await page.locator('#world-send-btn').click();
        const impression = page.locator('#world-room-action-feedback .world-room-impression[aria-busy="false"]');
        await impression.waitFor();
        assert.equal(await impression.textContent(), prose);
        assert.equal(await page.evaluate(() => getCurrentWorldSession().worldStateVersion), version);
        assert.equal(requests.length, 1);
        assert(!requests[0].tools);
        assert(!/Samira|cs_samira|checking the broadcast desk/.test(JSON.stringify(requests[0].messages)));
        const nextRequest = () => page.waitForRequest('**/chat/completions');
        await Promise.all([nextRequest(), act('Take Blue Mug', 'You take Blue Mug.')]);
        await contents.getByLabel('Carried item').selectOption('cs_mug');
        await contents.getByLabel('Place to put item').selectOption('on:cs_table');
        await Promise.all([nextRequest(), act('Place item', 'You put Blue Mug on Worktable.')]);
        finish();
        await page.waitForFunction(() => !document.querySelector('.world-room-impression[aria-busy="true"]'));
        assert.equal(await page.getByText('A stale reply.').count(), 0);
        const expected = [['cs_table', true, true], ['cs_table', false, false]];
        assert.deepEqual(await trace(), expected, 'Samira has left the room for the second placement');
        await page.reload();
        await page.waitForFunction(() => state.worldInstances.cedar_station?.sessions.length);
        assert.deepEqual(await trace(), expected);
        assert(await page.evaluate(text => {
            const s = state.worldInstances.cedar_station.sessions[0];
            return s.storyPrefs.narrateActions && !JSON.stringify(s.history).includes(text);
        }, prose));
        const sessions = await page.evaluate(() => state.worldInstances.cedar_station.sessions.map(session => ({
            location: session.playerLocation, anchor: session.entityStates.cs_mug?.anchorId
        })));
        assert.deepEqual(sessions, [{ location: 'cs_lobby', anchor: 'cs_table' }]);
        assert.deepEqual(errors, []);
        console.log('PASS Cedar Station: stairs, doors, mug placement, witnesses, optional narration, cancellation, outage and reload.');
    } finally {
        try { await browser?.close(); }
        finally {
            if (server.exitCode === null && server.signalCode === null && server.pid) {
                const exited = new Promise(accept => server.once('exit', accept));
                server.kill();
                await exited;
            }
            rmSync(directory, { recursive: true, force: true });
        }
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
