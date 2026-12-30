'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('../../scratch/browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '../..');
const artifacts = process.env.HORDE_HEALTH_ARTIFACT_DIR || require('../../scratch/browser_runtime').artifactDirectory('npc-health');
fs.mkdirSync(artifacts, { recursive: true });
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'npc-health.test') return route.abort();
            const target = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile())
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(target)] || 'application/octet-stream', body: fs.readFileSync(target) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://npc-health.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        await page.evaluate(() => { clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            document.getElementById('modal-overlay').classList.add('hidden');
            document.getElementById('create-new-world-btn').click(); });
        await page.locator('.world-studio-tab[data-tab="w-basics"]').click();
        await page.locator('#w-studio-name').fill('NPC Health Browser Verification');
        await page.locator('.world-studio-tab[data-tab="w-entities"]').click();
        assert.equal(await page.locator('.world-health-enable').isChecked(), true);
        await page.locator('.world-health-defaults summary').click();
        await page.locator('[data-world-health-rule="weakness"][data-world-health-key="threshold"]').fill('60');
        await page.locator('[data-world-health-rule="weakness"][data-world-health-key="threshold"]').dispatchEvent('change');
        await page.locator('#add-entity-btn').click();
        await page.locator('#world-record-body .ent-name').fill('Aster');
        await page.locator('#world-record-tabs [data-tab="simulation"]').click();
        assert.equal(await page.locator('#world-record-body h3').filter({ hasText: 'NPC Health' }).count(), 1);
        await page.locator('#world-record-body .health-rule').first().locator('summary').click();
        await page.locator('#world-record-body [data-health-rule="weakness"][data-health-key="exposureMinutes"]').fill('120');
        await page.locator('#world-record-body [data-health-rule="weakness"][data-health-key="exposureMinutes"]').dispatchEvent('change');
        const editor = await page.evaluate(() => structuredClone(state.editingWorld.entities.find(e => e.name === 'Aster').healthProfile));
        assert.equal(editor.rules.weakness.exposureMinutes, 120);
        assert.equal(editor.rules.weakness.threshold, 60);
        await page.screenshot({ path: path.join(artifacts, 'health-editor.png'), fullPage: true });
        const worldId = await page.evaluate(async () => { await saveWorld(); return state.editingWorld.id; });
        await page.reload();
        await page.waitForFunction(id => state.worlds.some(w => w.id === id), worldId);
        const persisted = await page.evaluate(id => {
            const world = state.worlds.find(w => w.id === id);
            return { profile: world.entities.find(e => e.name === 'Aster').healthProfile.rules.weakness.exposureMinutes,
                worldThreshold: world.settings.npcHealthProfile.rules.weakness.threshold };
        }, worldId);
        assert.equal(persisted.profile, 120);
        assert.equal(persisted.worldThreshold, 60);
        const result = await page.evaluate(async id => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            enterWorld(id);
            document.getElementById('world-session-zero-overlay').classList.add('hidden');
            const world = state.worlds.find(w => w.id === id);
            const session = getCurrentWorldSession();
            session.setupComplete = true;
            const npc = world.entities.find(e => e.name === 'Aster');
            let actor = session.entityStates[npc.id];
            const startMinute = HordeWorldTime.getWorldTimeData(world, session).currentTotalMinutes;
            HordeNpcNeeds.tick(world, session, [npc], startMinute);
            HordeNpcHealth.tick(world, session, [npc], startMinute);
            actor.needState.causes.sustenance.hunger = 100;
            HordeWorldTime.advanceMinutes(world, session, 240);
            runLivingWorldTick(world, session);
            actor = session.entityStates[npc.id];
            const after = structuredClone(actor.healthState);
            actor.needState.causes.sustenance.hunger = 0;
            HordeWorldTime.advanceMinutes(world, session, 10);
            runLivingWorldTick(world, session);
            actor = session.entityStates[npc.id];
            const afterNeed = structuredClone(actor.healthState);
            HordeWorldTime.advanceMinutes(world, session, 60);
            runLivingWorldTick(world, session);
            actor = session.entityStates[npc.id];
            const afterRecovery = structuredClone(actor.healthState);
            const applied = HordeNpcHealth.applyConfirmed(world, session, npc,
                [{ type: 'damage', amount: 20 }, { type: 'condition', id: 'wound', kind: 'injury', severity: 25 }],
                { id: 'browser-damage', committed: true });
            const duplicate = HordeNpcHealth.applyConfirmed(world, session, npc,
                [{ type: 'damage', amount: 20 }], { id: 'browser-damage', committed: true });
            const afterEffect = structuredClone(actor.healthState);
            worldDebugSelectedNpcId = npc.id;
            setWorldStatusTab('debug');
            renderWorldNpcDebugger(world, session);
            await saveWorldsState({ worldId: id });
            return { startMinute, after, afterNeed, afterRecovery, afterEffect, applied, duplicate, sessionId: session.id };
        }, worldId);
        assert.ok(result.after.conditions.weakness.severity > 0);
        assert.ok(result.afterNeed.conditions.weakness);
        assert.ok(result.afterRecovery.conditions.weakness.severity < result.afterNeed.conditions.weakness.severity);
        assert.equal(result.applied, true);
        assert.equal(result.duplicate, false);
        assert.ok(Math.abs(result.afterEffect.general - (result.afterRecovery.general - 20)) < 0.0001);
        const director = await page.locator('#world-debug-inspector').innerText();
        assert.ok(director.includes('NPC Health'));
        assert.ok(director.includes('weakness'));
        assert.ok(!director.includes('79.98932709931597'));
        await page.evaluate(() => {
            document.getElementById('modal-overlay').classList.add('hidden');
            document.getElementById('world-session-zero-overlay').classList.add('hidden');
        });
        await page.locator('#world-debug-inspector').getByText('NPC Health', { exact: true }).scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(artifacts, 'health-director.png'), fullPage: true });
        const preservedAfterEdit = await page.evaluate(async id => {
            const world = state.worlds.find(w => w.id === id);
            const npc = world.entities.find(e => e.name === 'Aster');
            const instance = state.worldInstances[id];
            const active = instance.sessions.find(s => s.id === instance.activeSessionId);
            const before = structuredClone(active.entityStates[npc.id].healthState);
            openWorldStudio(id);
            openWorldRecordInspector('entity', npc.id, 'simulation', 'people');
            const input = document.querySelector('#world-record-body [data-health-field="recoveryMultiplier"]');
            input.value = '3';
            input.dispatchEvent(new Event('change', { bubbles: true }));
            await saveWorld();
            return { before, after: structuredClone(active.entityStates[npc.id].healthState),
                profile: state.worlds.find(w => w.id === id).entities.find(e => e.id === npc.id).healthProfile.recoveryMultiplier };
        }, worldId);
        assert.deepEqual(preservedAfterEdit.after, preservedAfterEdit.before);
        assert.equal(preservedAfterEdit.profile, 3);
        await page.reload();
        await page.waitForFunction(id => state.worldInstances?.[id]?.sessions?.length, worldId);
        const restored = await page.evaluate(id => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            enterWorld(id);
            const world = state.worlds.find(w => w.id === id);
            const npc = world.entities.find(e => e.name === 'Aster');
            return structuredClone(getCurrentWorldSession().entityStates[npc.id].healthState);
        }, worldId);
        assert.equal(restored.general, result.afterEffect.general);
        assert.ok(restored.conditions.wound);
        const timelines = await page.evaluate(async ({ id, originalId }) => {
            await createNewWorldSession();
            document.getElementById('world-session-zero-overlay').classList.add('hidden');
            const world = state.worlds.find(w => w.id === id);
            const npc = world.entities.find(e => e.name === 'Aster');
            const instance = state.worldInstances[id];
            const alternate = getCurrentWorldSession();
            const minute = HordeWorldTime.getWorldTimeData(world, alternate).currentTotalMinutes;
            HordeNpcHealth.tick(world, alternate, [npc], minute);
            const alternateHealth = alternate.entityStates[npc.id].healthState.general;
            const originalHealth = instance.sessions.find(s => s.id === originalId).entityStates[npc.id].healthState.general;
            await saveWorldsState({ worldId: id });
            return { alternateId: alternate.id, alternateHealth, originalHealth };
        }, { id: worldId, originalId: result.sessionId });
        assert.equal(timelines.alternateHealth, 100);
        assert.equal(timelines.originalHealth, result.afterEffect.general);
        assert.deepEqual(errors, []);
        fs.writeFileSync(path.join(artifacts, 'health-browser-results.json'), JSON.stringify({ editor, persisted, result, restored, timelines, preservedAfterEdit, director, errors }, null, 2));
        console.log(JSON.stringify({ persisted, before: 100, after: result.afterEffect.general,
            weakness: result.after.conditions.weakness.severity, recovered: result.afterRecovery.conditions.weakness.severity,
            restored: restored.general, errors }, null, 2));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
