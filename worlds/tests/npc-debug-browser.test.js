'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('../../scratch/browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '../..');
const artifacts = process.env.HORDE_DEBUG_ARTIFACT_DIR || require('../../scratch/browser_runtime').artifactDirectory('npc-debug');
fs.mkdirSync(artifacts, { recursive: true });
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'npc-debug.test') return route.abort();
            const target = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile())
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(target)] || 'application/octet-stream', body: fs.readFileSync(target) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://npc-debug.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        await page.evaluate(() => { clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            document.getElementById('modal-overlay').classList.add('hidden');
            document.getElementById('create-new-world-btn').click(); });
        await page.locator('.world-studio-tab[data-tab="w-basics"]').click();
        await page.locator('#w-studio-name').fill('NPC Debug Browser Verification');
        await page.locator('.world-studio-tab[data-tab="w-entities"]').click();
        await page.locator('#add-entity-btn').click();
        await page.locator('#world-record-body .ent-name').fill('Mara');
        const worldId = await page.evaluate(async () => { await saveWorld(); return state.editingWorld.id; });
        const result = await page.evaluate(id => {
            enterWorld(id);
            document.getElementById('world-record-overlay').classList.add('hidden');
            document.getElementById('world-session-zero-overlay').classList.add('hidden');
            const world = state.worlds.find(item => item.id === id);
            const session = getCurrentWorldSession();
            session.setupComplete = true;
            const npc = world.entities.find(item => item.name === 'Mara');
            localStorage.setItem(WORLD_DEBUG_ENABLED_KEY, 'true');
            localStorage.setItem('horde_world_debug_npc_needs', 'true');
            localStorage.setItem('horde_world_debug_npc_health', 'true');
            localStorage.setItem('horde_world_debug_npc_details', 'true');
            const minute = HordeWorldTime.getWorldTimeData(world, session).currentTotalMinutes;
            tickNpcVitals(world, session, [npc], minute);
            const actor = session.entityStates[npc.id];
            actor.needState.causes.sustenance.hunger = 100;
            HordeWorldTime.advanceMinutes(world, session, 240);
            tickNpcVitals(world, session, [npc], minute + 240);
            const beforeInspect = structuredClone(actor);
            worldDebugSelectedNpcId = npc.id;
            setWorldStatusTab('debug');
            renderWorldDirectorPanel(world, session);
            const afterInspect = structuredClone(actor);
            const entries = worldDebugEntries(world, session);
            return { worldId: world.id, sessionId: session.id, npcId: npc.id,
                beforeInspect, afterInspect, entries,
                labels: [...document.querySelectorAll('#world-director-debug-controls button')].map(item => item.textContent) };
        }, worldId);
        assert.deepEqual(result.afterInspect, result.beforeInspect);
        const activities = result.entries.flatMap(entry => entry.activities || []);
        assert.ok(activities.some(item => item.kind === 'npc_needs_tick'));
        assert.ok(activities.some(item => item.kind === 'npc_health_tick'));
        assert.ok(activities.some(item => item.data?.before && item.data?.after));
        assert.ok(result.labels.includes('Basic Needs log: on'));
        assert.ok(result.labels.includes('Health log: on'));
        await page.locator('[aria-label="NPC simulation module"]').selectOption('health');
        assert.ok(await page.locator('#world-director-receipts summary').filter({ hasText: 'npc_health_tick' }).count() > 0);
        await page.locator('[aria-label="NPC ID or name"]').fill('missing-npc');
        await page.locator('[aria-label="NPC ID or name"]').dispatchEvent('change');
        assert.equal(await page.locator('#world-director-receipts summary').filter({ hasText: 'npc_health_tick' }).count(), 0);
        await page.locator('[aria-label="NPC ID or name"]').fill('Mara');
        await page.locator('[aria-label="NPC ID or name"]').dispatchEvent('change');
        await page.screenshot({ path: path.join(artifacts, 'npc-debug-director.png'), fullPage: true });
        await page.locator('#world-director-receipts summary').filter({ hasText: 'npc_health_tick' }).first().click();
        await page.locator('#world-director-receipts summary').filter({ hasText: 'npc_health_tick' }).first().scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(artifacts, 'npc-debug-calculations.png') });
        await page.evaluate(() => {
            const create = URL.createObjectURL;
            URL.createObjectURL = function (blob) { window.__lastDebugExport = blob;
                return create.call(this, blob); };
        });
        await page.getByText('Export debug JSON', { exact: true }).click();
        const exported = await page.evaluate(async () => JSON.parse(await window.__lastDebugExport.text()));
        assert.ok(exported.flatMap(entry => entry.activities || []).every(item => item.data?.module === 'health'));
        assert.deepEqual(errors, []);
        fs.writeFileSync(path.join(artifacts, 'npc-debug-results.json'), JSON.stringify({
            worldId, sessionId: result.sessionId, npcId: result.npcId,
            kinds: activities.map(item => item.kind), exported: exported.length,
            health: result.afterInspect.healthState?.general, errors }, null, 2));
        console.log(JSON.stringify({ records: result.entries.length, kinds: activities.map(item => item.kind),
            exported: exported.length, health: result.afterInspect.healthState?.general, errors }));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
