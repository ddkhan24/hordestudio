'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('../../scratch/browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '../..');
const artifactDir = process.env.HORDE_NEEDS_ARTIFACT_DIR || require('../../scratch/browser_runtime').artifactDirectory('npc-needs');
fs.mkdirSync(artifactDir, { recursive: true });
const file = name => path.join(artifactDir, name);
const round = value => Math.round(value * 10000) / 10000;

(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'npc-needs.test') return route.abort();
            const target = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile())
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css' }[path.extname(target)] || 'application/octet-stream', body: fs.readFileSync(target) });
        });
        const page = await context.newPage();
        const errors = [], consoleErrors = [], resourceFailures = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
        page.on('requestfailed', request => resourceFailures.push({ url: request.url(), error: request.failure()?.errorText }));
        page.on('response', response => { if (response.status() >= 400) resourceFailures.push({ url: response.url(), status: response.status() }); });
        await page.goto('https://npc-needs.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        await page.evaluate(() => { clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            document.getElementById('modal-overlay').classList.add('hidden'); });
        await page.evaluate(() => document.getElementById('create-new-world-btn').click());
        await page.locator('.world-studio-tab[data-tab="w-basics"]').click();
        await page.locator('#w-studio-name').fill('NPC Needs Browser Verification');
        await page.locator('.world-studio-tab[data-tab="w-entities"]').click();
        assert.equal(await page.locator('.world-needs-enable').isChecked(), true);
        await page.locator('#add-entity-btn').click();
        await page.locator('#world-record-body .ent-name').fill('Aster');
        await page.locator('#world-record-tabs [data-tab="simulation"]').click();
        assert.equal(await page.locator('#world-record-body h3').filter({ hasText: 'NPC Basic Needs' }).count(), 1);
        const asterProfile = await page.evaluate(() => {
            const body = document.getElementById('world-record-body');
            const section = body.querySelector('.need-enable').closest('.world-inspector-section');
            const change = (selector, value) => {
                const input = section.querySelector(selector);
                if (!input) throw Error(`Missing input ${selector}`);
                if (input.type === 'checkbox') input.checked = value; else input.value = String(value);
                input.dispatchEvent(new Event('change', { bubbles: true }));
            };
            change('[data-need="sustenance"][data-field="start"]', 25);
            change('[data-need="sustenance"][data-field="rate"]', 0.6);
            change('[data-need="sustenance"][data-cause="hunger"][data-field="rate"]', 2);
            change('[data-need="rest"][data-field="rate"]', 0.8);
            change('[data-need="safety"][data-field="enabled"]', false);
            change('[data-need="social"][data-field="start"]', 30);
            const engagementGroup = section.querySelector('.need-add-cause[data-need="engagement"]').closest('.need-group');
            engagementGroup.querySelector('.need-new-cause').value = 'spark';
            engagementGroup.querySelector('.need-add-cause').click();
            const custom = body.querySelector('[data-need="engagement"][data-cause="spark"][data-field="enabled"]');
            custom.checked = false; custom.dispatchEvent(new Event('change', { bubbles: true }));
            return structuredClone(state.editingWorld.entities.find(entity => entity.name === 'Aster').needProfile);
        });
        assert.equal(asterProfile.needs.sustenance.causes.hunger.rate, 2);
        assert.equal(asterProfile.needs.safety.enabled, false);
        assert.deepEqual(Object.keys(asterProfile.needs), ['sustenance', 'rest', 'comfort',
            'safety', 'social', 'engagement']);
        assert.equal(Object.keys(asterProfile.needs.comfort.causes).length, 5);
        assert.equal(asterProfile.needs.engagement.causes.spark.enabled, false);
        await page.evaluate(() => document.querySelectorAll('#world-record-body .need-group').forEach(group => group.open = true));
        await page.screenshot({ path: file('needs-editor.png'), fullPage: true });
        await page.evaluate(() => closeWorldRecordInspector());
        await page.locator('#add-entity-btn').click();
        await page.locator('#world-record-body .ent-name').fill('Bram');
        await page.locator('#world-record-tabs [data-tab="simulation"]').click();
        await page.evaluate(() => {
            const body = document.getElementById('world-record-body');
            const input = body.querySelector('[data-need="sustenance"][data-field="rate"]');
            input.value = '3'; input.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await page.evaluate(() => closeWorldRecordInspector());
        const id = await page.evaluate(async () => { await saveWorld(); return state.editingWorld.id; });
        await page.reload();
        await page.waitForFunction(worldId => state.worlds.some(world => world.id === worldId), id);
        await page.evaluate(worldId => { clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            openWorldStudio(worldId); document.querySelector('.world-studio-tab[data-tab="w-entities"]').click(); }, id);
        const persistedProfiles = await page.evaluate(() => state.editingWorld.entities
            .filter(entity => entity.type === 'npc').map(entity => ({ name: entity.name, profile: entity.needProfile })));
        assert.equal(persistedProfiles.find(item => item.name === 'Aster').profile.needs.safety.enabled, false);
        assert.equal(persistedProfiles.find(item => item.name === 'Aster').profile.needs.engagement.causes.spark.enabled, false);
        assert.equal(persistedProfiles.find(item => item.name === 'Bram').profile.needs.sustenance.rate, 3);
        await page.evaluate(worldId => enterWorld(worldId), id);
        await page.evaluate(() => document.getElementById('world-session-zero-overlay').classList.add('hidden'));
        const result = await page.evaluate(async worldId => {
            const world = state.worlds.find(item => item.id === worldId);
            const session = getCurrentWorldSession();
            session.setupComplete = true;
            const aster = world.entities.find(item => item.name === 'Aster');
            const bram = world.entities.find(item => item.name === 'Bram');
            const read = npc => ({ ...session.entityStates[npc.id].needs,
                causes: structuredClone(session.entityStates[npc.id].needState?.causes || {}) });
            const minute = () => HordeWorldTime.getWorldTimeData(world, session).currentTotalMinutes;
            const initialMinute = minute();
            HordeNpcNeeds.tick(world, session, [aster, bram], initialMinute);
            const initial = { aster: read(aster), bram: read(bram), minute: initialMinute };
            HordeWorldTime.advanceMinutes(world, session, 60);
            runLivingWorldTick(world, session);
            const afterHour = { aster: read(aster), bram: read(bram), minute: minute() };
            const repeatBefore = JSON.stringify(session.entityStates[aster.id].needState);
            runLivingWorldTick(world, session);
            const repeated = repeatBefore === JSON.stringify(session.entityStates[aster.id].needState);
            session.locationStates[session.entityStates[aster.id].location].environmentProfile =
                { temperature: 'cold', safety: 10, cleanliness: 10 };
            bram.playable = true;
            session.playerEntityId = bram.id;
            HordeWorldTime.advanceMinutes(world, session, 60);
            runLivingWorldTick(world, session);
            const environmental = { aster: read(aster), bram: read(bram), minute: minute() };
            session.playerEntityId = null;
            bram.playable = false;
            const beforeEat = read(aster);
            const eatApplied = HordeNpcNeeds.applyConfirmed(world, session, aster,
                [{ need: 'sustenance', cause: 'hunger', delta: -10 }],
                { id: 'confirmed_meal_1', committed: true });
            const afterEat = read(aster);
            const beforeEdit = read(aster);
            await saveWorldsState({ worldId: world.id });
            return { ids: { aster: aster.id, bram: bram.id }, initial, afterHour, repeated,
                environmental, beforeEat, eatApplied, afterEat, beforeEdit,
                lastMinute: minute(), sessionId: session.id };
        }, id);
        assert.equal(result.afterHour.minute - result.initial.minute, 60);
        assert.equal(round(result.afterHour.aster.sustenance - result.initial.aster.sustenance), 1.3);
        assert.equal(round(result.afterHour.bram.sustenance - result.initial.bram.sustenance), 3);
        assert.equal(result.afterHour.aster.safety, result.initial.aster.safety);
        assert(result.repeated);
        assert.equal(round(result.environmental.aster.causes.comfort.cold - result.afterHour.aster.causes.comfort.cold), 2.2);
        assert.equal(round(result.environmental.aster.causes.safety.environmentalDanger - result.afterHour.aster.causes.safety.environmentalDanger), 0);
        assert.deepEqual(result.environmental.bram, result.afterHour.bram);
        assert(result.afterHour.aster.causes.social.loneliness < result.afterHour.aster.causes.social.lackOfAffection);
        assert(result.eatApplied);
        assert.equal(round(result.afterEat.causes.sustenance.hunger - result.beforeEat.causes.sustenance.hunger), -10);
        assert.equal(result.afterEat.causes.sustenance.thirst, result.beforeEat.causes.sustenance.thirst);
        await page.evaluate(({ worldId, npcId }) => {
            openWorldStudio(worldId);
            openWorldRecordInspector('entity', npcId, 'simulation', 'people');
        }, { worldId: id, npcId: result.ids.aster });
        await page.locator('#world-record-body .need-group').first().locator('summary').click();
        await page.locator('#world-record-body [data-need="sustenance"][data-field="rate"]:not([data-cause])').fill('4');
        await page.locator('#world-record-body [data-need="sustenance"][data-field="rate"]:not([data-cause])').dispatchEvent('change');
        await page.screenshot({ path: file('needs-editor-edited.png'), fullPage: true });
        await page.evaluate(async () => { await saveWorld(); closeWorldRecordInspector(); });
        await page.evaluate(() => document.getElementById('world-session-zero-overlay').classList.add('hidden'));
        const afterEdit = await page.evaluate(worldId => {
            enterWorld(worldId);
            const world = state.worlds.find(item => item.id === worldId);
            const session = getCurrentWorldSession();
            const npc = world.entities.find(item => item.name === 'Aster');
            const before = structuredClone(session.entityStates[npc.id].needs);
            HordeWorldTime.advanceMinutes(world, session, 60);
            runLivingWorldTick(world, session);
            const entity = session.entityStates[npc.id];
            return { before, values: { ...entity.needs, causes: structuredClone(entity.needState.causes) },
                minute: HordeWorldTime.getWorldTimeData(world, session).currentTotalMinutes };
        }, id);
        result.afterEdit = afterEdit.values;
        assert.equal(afterEdit.before.sustenance, result.beforeEdit.sustenance);
        assert.equal(round(result.afterEdit.causes.sustenance.thirst - result.beforeEdit.causes.sustenance.thirst), 4);
        await page.evaluate(async worldId => saveWorldsState({ worldId }), id);
        await page.evaluate(worldId => {
            const world = state.worlds.find(item => item.id === worldId);
            const session = getCurrentWorldSession();
            worldDebugSelectedNpcId = world.entities.find(item => item.name === 'Aster').id;
            setWorldStatusTab('debug');
            renderWorldNpcDebugger(world, session);
            document.getElementById('world-session-zero-overlay').classList.add('hidden');
            document.getElementById('modal-overlay').classList.add('hidden');
        }, id);
        const inspectorText = await page.locator('#world-debug-inspector').innerText();
        await page.locator('#world-debug-inspector').evaluate(element => element.scrollIntoView({ block: 'start' }));
        await page.screenshot({ path: file('needs-director.png'), fullPage: true });
        assert(inspectorText.includes('NPC Basic Needs'));
        assert(inspectorText.includes(String(result.afterEdit.sustenance)));
        assert(!inspectorText.includes('30.8000000000'));
        await page.reload();
        await page.waitForFunction(worldId => state.worlds.some(item => item.id === worldId)
            && state.worldInstances?.[worldId]?.sessions?.length, id);
        const restored = await page.evaluate(worldId => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            enterWorld(worldId);
            const world = state.worlds.find(item => item.id === worldId);
            const session = getCurrentWorldSession();
            const aster = world.entities.find(item => item.name === 'Aster');
            if (!session.entityStates?.[aster.id]?.needState) throw Error(JSON.stringify({
                sessionId: session.id, activeSessionId: state.worldInstances?.[worldId]?.activeSessionId,
                sessionIds: state.worldInstances?.[worldId]?.sessions?.map(item => item.id),
                asterState: session.entityStates?.[aster.id], worldId }));
            return { sessionId: session.id, needs: session.entityStates[aster.id].needs,
                causes: session.entityStates[aster.id].needState.causes,
                rate: aster.needProfile.needs.sustenance.rate };
        }, id);
        assert.equal(restored.sessionId, result.sessionId);
        assert.equal(restored.needs.sustenance, result.afterEdit.sustenance);
        assert.equal(restored.causes.sustenance.hunger, result.afterEdit.causes.sustenance.hunger);
        assert.equal(restored.rate, 4);
        const timelines = await page.evaluate(async ({ worldId, originalId }) => {
            await createNewWorldSession();
            document.getElementById('world-session-zero-overlay').classList.add('hidden');
            const world = state.worlds.find(item => item.id === worldId);
            const instance = state.worldInstances[worldId];
            const alternate = getCurrentWorldSession();
            alternate.setupComplete = true;
            const npc = world.entities.find(item => item.name === 'Aster');
            const alternateStart = alternate.entityStates[npc.id].needs?.sustenance;
            HordeWorldTime.advanceMinutes(world, alternate, 60);
            runLivingWorldTick(world, alternate);
            const alternateAfter = alternate.entityStates[npc.id].needs.sustenance;
            await saveWorldsState({ worldId });
            instance.activeSessionId = originalId;
            const original = getCurrentWorldSession().entityStates[npc.id].needs.sustenance;
            await saveWorldsState({ worldId });
            return { alternateId: alternate.id, alternateStart, alternateAfter, original };
        }, { worldId: id, originalId: result.sessionId });
        assert.equal(timelines.alternateStart, 25);
        assert.equal(timelines.alternateAfter, 28);
        assert.equal(timelines.original, result.afterEdit.sustenance);
        await page.reload();
        await page.waitForFunction(worldId => state.worldInstances?.[worldId]?.sessions?.length === 2, id);
        const restoredTimelines = await page.evaluate(({ worldId, originalId, alternateId }) => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            enterWorld(worldId);
            const world = state.worlds.find(item => item.id === worldId);
            const npc = world.entities.find(item => item.name === 'Aster');
            const instance = state.worldInstances[worldId];
            return { original: instance.sessions.find(item => item.id === originalId).entityStates[npc.id].needs.sustenance,
                alternate: instance.sessions.find(item => item.id === alternateId).entityStates[npc.id].needs.sustenance,
                active: instance.activeSessionId };
        }, { worldId: id, originalId: result.sessionId, alternateId: timelines.alternateId });
        assert.equal(restoredTimelines.original, result.afterEdit.sustenance);
        assert.equal(restoredTimelines.alternate, timelines.alternateAfter);
        assert.equal(restoredTimelines.active, result.sessionId);
        const linkedMeal = await page.evaluate(worldId => {
            const world = state.worlds.find(item => item.id === worldId);
            const session = getCurrentWorldSession();
            const npc = world.entities.find(item => item.name === 'Aster');
            const ration = { id: 'needs_test_ration', type: 'item', name: 'Ration',
                properties: { npcConsumable: true, needEffects: [
                    { need: 'sustenance', cause: 'hunger', delta: -5 }] } };
            world.entities.push(ration);
            session.entityStates[ration.id] = { location: null };
            const actor = session.entityStates[npc.id];
            actor.inventory = [ration.id];
            npc.goal = 'Eat ration';
            npc.goalActionSteps = [{ label: 'eat ration', effect: { type: 'item_consume',
                payload: { actor_id: npc.id, item_id: ration.id, quantity: 1 } } }];
            actor.goal = npc.goal;
            actor.goalStatus = 'active';
            actor.goalActionIndex = 0;
            actor.goalAutonomy = 'medium';
            const before = structuredClone(actor.needState.causes.sustenance);
            HordeWorldTime.advanceMinutes(world, session, 5);
            runLivingWorldTick(world, session);
            const after = structuredClone(session.entityStates[npc.id].needState.causes.sustenance);
            return { before, after, inventory: session.entityStates[npc.id].inventory,
                goalStatus: session.entityStates[npc.id].goalStatus,
                blocked: session.entityStates[npc.id].goalBlockedReason,
                events: session.turnEvents?.filter(event => event.actor_id === npc.id).slice(-3) };
        }, id);
        assert.equal(round(linkedMeal.after.hunger - linkedMeal.before.hunger), round(2 * 5 / 60 - 5));
        assert.equal(round(linkedMeal.after.thirst - linkedMeal.before.thirst), round(4 * 5 / 60));
        assert.deepEqual(errors, []);
        fs.writeFileSync(file('needs-browser-results.json'), JSON.stringify({ result, restored,
            timelines, restoredTimelines, linkedMeal, inspectorText, errors, consoleErrors, resourceFailures }, null, 2));
        console.log(JSON.stringify({ result, restored, timelines, restoredTimelines, linkedMeal, errors, consoleErrors, resourceFailures,
            screenshots: ['needs-editor.png', 'needs-director.png'] }, null, 2));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
