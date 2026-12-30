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
    const directory = mkdtempSync(join(tmpdir(), 'horde-rpg-audit-'));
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
        page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('resource')) console.error(msg.text().slice(0, 250)); });
        await page.route('**/*', route => {
            if (route.request().url().includes('/chat/completions')) {
                const messages = route.request().postDataJSON()?.messages;
                // Other features may start background work on a fresh profile.
                if (!messages?.[0]?.content?.startsWith('Plan a small batch of ordinary supporting-person')) modelCalls++;
                return route.fulfill({ status: 503, body: 'fixture' });
            }
            return route.request().url().startsWith(base + '/') ? route.continue() : route.abort();
        });
        async function boot(initial) {
            await page.goto(base);
            await page.waitForFunction(() => !!companionAgencyTimer && state.worlds.some(w => w.id === 'linnet_reach'));
            await page.evaluate(initial => {
                clearInterval(companionAgencyTimer);
                clearInterval(companionAlwaysOnTimer);
                state.globalSettings.companionAgencyPaused = true;
                hideGlobalSettings();
                state.activeWorldId = 'linnet_reach';
                if (initial) state.worldInstances.linnet_reach = { sessions: [], activeSessionId: null };
                const s = prepareCurrentWorldSession();
                if (initial) {
                    s.setupComplete = true;
                    s.playerLocation = 'lr_tea';
                }
                switchView('worldPlay');
                renderWorldPlayState();
            }, initial);
        }
        const snapshot = () => page.evaluate(() => {
            const w = state.worlds.find(w => w.id === state.activeWorldId);
            const s = getCurrentWorldSession(), a = s.entityStates.lr_ada, j = s.entityStates.lr_jun;
            const index = HordeRpgSimulation.ledger(w, s);
            return { minute: getWorldTimeData(w, s).currentTotalMinutes, player: s.playerLocation,
                jun: j.location, job: j.goalStatus, problem: j.goalBlockedReason, decision: j.rpgLife, ada: a.location,
                rest: a.needs?.rest, medic: a.rpgLife, cup: index.items.get('lr_green_cup'), issues: index.issues,
                bun: index.items.get('lr_bun'), food: s.entityStates.lr_dax.needs?.sustenance, dax: s.entityStates.lr_dax.location,
                notebook: HordeRpgSimulation.notebook(w, s).find(row => row.id === 'lr_green_cup')?.detail,
                feedback: document.querySelector('#world-room-action-feedback').innerText,
                events: s.turnEvents.filter(e => e.item_id === 'lr_green_cup').map(e =>
                    [e.actor_id,e.action,e.status,e.committed,e.item_id,e.to_id]) };
        });
        async function send(text) {
            await page.locator('#world-user-input').fill(text);
            await page.locator('#world-send-btn').click();
            await page.waitForFunction(() => !worldTurnInProgress && !worldMutationInProgress);
            return snapshot();
        }
        await boot(true);
        assert.equal((await snapshot()).cup.locationId, 'lr_tea');
        const room = page.locator('#world-room-object-list');
        await room.getByRole('button', { name: 'Take Green Cup' }).click();
        await page.waitForFunction(() => !worldMutationInProgress && getCurrentWorldSession().inventory.length);
        assert.equal((await snapshot()).cup.ownerId, 'player');
        const placed = await send('put the cup on the table');
        assert.equal(placed.cup.anchorId, 'lr_tea_table');
        assert.equal(placed.jun, 'lr_square');
        await send('east');
        const pickup = await send('wait 6 min');
        assert.equal(pickup.job, 'completed');
        assert.equal(pickup.jun, 'lr_tea');
        assert.equal(pickup.cup.ownerId, 'lr_jun');
        assert.equal(pickup.decision.kind, 'collect');
        assert.match(pickup.notebook, /You left it on Tea Table.+unknown/);
        assert.doesNotMatch(pickup.feedback + pickup.notebook, /Washstand|picks up|Jun Fen/);
        assert.equal(pickup.bun.quantity, 0);
        assert(pickup.food < 65);
        await boot(false);
        const reloaded = await snapshot();
        assert.deepEqual(reloaded.cup, pickup.cup);
        assert.deepEqual(reloaded.decision, pickup.decision);
        const carried = await send('wait 1 min');
        assert.equal(carried.jun, 'lr_linen');
        assert.equal(carried.cup.ownerId, 'lr_jun');
        assert.equal(carried.cup.roomId, carried.jun);
        assert.equal(carried.medic.kind, 'break');
        const returned = await send('wait 1 min');
        assert.equal(returned.cup.anchorId, 'lr_washstand');
        assert.equal(returned.events.length, 4);
        assert.equal(returned.events.at(-1)[0], 'lr_jun');
        assert.equal(returned.events.at(-1)[1], 'place');
        assert.deepEqual(returned.issues, []);
        await boot(false);
        const recalled = await send('where is the cup?');
        assert.equal(recalled.minute, returned.minute);
        assert.match(recalled.feedback, /Current location unknown/);
        const later = await send('wait 6 min');
        assert(later.rest < 30);
        assert.equal(later.ada, 'lr_market');
        await send('west');
        await send('north');
        assert.match((await send('where is the cup?')).feedback, /on Washstand/);
        await boot(false);
        assert.equal((await snapshot()).cup.anchorId, 'lr_washstand');
        assert.match(await room.locator('details').filter({ hasText: 'Object notes' }).textContent(), /Green Cup · on Washstand/);

        // Alternate timeline. Removing the only serving changes the courier's
        // decision. The other timeline's cup and consumed food cannot leak in.
        await boot(true);
        await page.evaluate(() => { getCurrentWorldSession().playerLocation = 'lr_pump_walk'; renderWorldPlayState(); });
        const removed = await send('take the bun');
        assert.equal(removed.bun.ownerId, 'player');
        const hungry = await send('wait 10 min');
        assert.equal(hungry.bun.ownerId, 'player');
        assert.equal(hungry.dax, 'lr_tea');
        assert.equal(hungry.cup.locationId, 'lr_tea');
        assert.equal(hungry.cup.ownerId, '');
        assert(hungry.food >= 70);
        await boot(false);
        assert.deepEqual((await snapshot()).bun, hungry.bun);

        // Travel with custody, including a reload between rooms and a lock
        // applied while the actor is on the road.
        await boot(true);
        await send('take the cup');
        await send('put the cup on the table');
        await send('wait 7 min');
        await page.evaluate(() => {
            const w = state.worlds.find(w => w.id === state.activeWorldId);
            const exit = w.locations.find(d => d.id === 'lr_tea').exits.find(d => d.targetLocationId === 'lr_linen');
            w.locations.find(d => d.id === 'lr_tea').exits.find(d => d.targetLocationId === 'lr_square').travelTime = 8;
            Object.assign(exit, { travelTime: 4, physicalDoor: true, doorId: 'test_wash_gate' });
        });
        const walking = await send('wait 1 min');
        assert.equal(walking.jun, null);
        assert.equal(walking.cup.roomId, null);
        await boot(false);
        assert.equal((await snapshot()).jun, null);
        await page.evaluate(() => { (getCurrentWorldSession().unlockedExits ||= {}).test_wash_gate = 'locked'; });
        const stopped = await send('wait 3 min');
        assert.equal(stopped.jun, 'lr_tea');
        assert.equal(stopped.cup.ownerId, 'lr_jun');
        assert(stopped.decision.blocked);
        await page.evaluate(() => { getCurrentWorldSession().unlockedExits.test_wash_gate = 'open'; });
        const final = await send('wait 5 min');
        assert.equal(final.cup.anchorId, 'lr_washstand');
        assert.deepEqual(final.issues, []);

        // A single wait and repeated short waits must agree on custody,
        // routes and need pressure, independent of turn count.
        const physical = snap => [snap.minute, snap.cup, snap.jun, snap.ada, snap.dax,
            snap.food, snap.rest, snap.bun, snap.issues];
        const beginWait = async () => {
            await boot(true);
            await send('take the cup');
            await send('put the cup on the table');
        };
        await beginWait();
        const single = await send('wait 15 minutes');
        await beginWait();
        for (let n = 0; n < 15; n++) await send('wait 1 minute');
        const repeated = await snapshot();
        assert.deepEqual(physical(single), physical(repeated));
        const day = await send('wait 1440 minutes');
        assert.equal(day.minute, repeated.minute + 1440);
        assert.equal(day.cup.anchorId, 'lr_washstand');
        assert.equal(day.bun.quantity, 0);
        assert.deepEqual(day.issues, []);
        await boot(false);
        assert.deepEqual(physical(await snapshot()), physical(day));

        await page.evaluate(() => {
            openWorldStudio(state.activeWorldId);
            openWorldRecordInspector('entity', 'lr_jun', 'simulation', 'people');
        });
        const editor = page.locator('.resident-editor:visible');
        await editor.getByRole('button', { name: 'Add break' }).click();
        await editor.getByLabel('Pressure threshold').fill('57');
        const edited = await page.evaluate(() => {
            HordeRpgSimulation.validate(state.editingWorld);
            return state.editingWorld.actionRules.residents.lr_jun.breaks[0].threshold;
        });
        assert.equal(edited, 57);
        assert.deepEqual(errors, []);
        assert.equal(modelCalls, 0);
        console.log('PASS resident choices, needs, contested food, custody, recall, save/load, locked journeys and Studio');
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
