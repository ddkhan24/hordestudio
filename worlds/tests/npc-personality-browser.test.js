'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('../../scratch/browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '../..');
const artifacts = process.env.HORDE_PERSONALITY_ARTIFACT_DIR || require('../../scratch/browser_runtime').artifactDirectory('npc-personality');
fs.mkdirSync(artifacts, { recursive: true });
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'npc-personality.test') return route.abort();
            const target = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile())
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(target)] || 'application/octet-stream', body: fs.readFileSync(target) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://npc-personality.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        await page.evaluate(() => { clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            document.getElementById('modal-overlay').classList.add('hidden');
            document.getElementById('create-new-world-btn').click(); });
        await page.locator('.world-studio-tab[data-tab="w-basics"]').click();
        await page.locator('#w-studio-name').fill('Personality Browser Verification');
        await page.locator('.world-studio-tab[data-tab="w-entities"]').click();
        await page.locator('#add-entity-btn').click();
        await page.locator('#world-record-body .ent-name').fill('Aster');
        await page.locator('#world-record-tabs [data-tab="persona"]').click();
        await page.locator('#world-record-body .ent-persona').fill('Values honesty and enjoys gardening.');
        await page.locator('#world-record-tabs [data-tab="simulation"]').click();
        assert.equal(await page.locator('.npc-personality-editor').count(), 1);
        await page.locator('.npc-personality-editor [data-personality-field="background"]').fill('A village gardener.');
        await page.locator('.npc-personality-editor [data-personality-field="background"]').dispatchEvent('change');
        await page.locator('.npc-personality-editor [data-personality-list="shortTermGoals"]').fill('Grow a garden');
        await page.locator('.npc-personality-editor [data-personality-list="shortTermGoals"]').dispatchEvent('change');
        assert.equal(await page.locator('.npc-personality-editor .personality-status').textContent(), 'not_analyzed');
        let semanticRequests = 0;
        await page.route('https://npc-personality.test/v1/chat/completions', route => {
            semanticRequests++;
            const content = semanticRequests === 1
                ? { values: [{ value: 'honesty', source: 'personality', quote: 'Values honesty' }],
                    interests: [{ interest: 'gardening',
                        source: 'Values honesty and enjoys gardening.', quote: 'enjoys gardening' }] }
                : { verdicts: [
                    { candidateId: 1, category: 'interests', value: 'gardening', supported: true,
                        reason: 'Gardening is explicitly described as an interest.', confidence: 1 },
                    { candidateId: 0, category: 'values', value: 'honesty', supported: true,
                        reason: 'Honesty is explicitly stated as a value.', confidence: 1 }
                ] };
            route.fulfill({ contentType: 'application/json',
                body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }) });
        });
        await page.evaluate(() => {
            state.globalSettings.apiProvider = 'local';
            state.globalSettings.localBaseUrl = 'https://npc-personality.test/v1';
            state.editingWorld.model = 'fixture';
        });
        await page.locator('.npc-personality-editor .personality-regenerate').click();
        await page.waitForFunction(() => document.querySelector('.npc-personality-editor .personality-status')?.textContent === 'validated');
        assert.equal(semanticRequests, 2);
        const editorProfile = await page.evaluate(() => {
            const npc = state.editingWorld.entities.find(entry => entry.name === 'Aster');
            return npc.semanticProfile;
        });
        assert.equal(editorProfile.categories.values[0].value, 'honesty');
        assert.equal(editorProfile.categories.interests[0].value, 'gardening');
        assert.equal(editorProfile.categories.interests[0].source, 'personality');
        await page.screenshot({ path: path.join(artifacts, 'personality-editor.png'), fullPage: true });
        const result = await page.evaluate(() => {
            const world = state.editingWorld;
            const npc = world.entities.find(entry => entry.name === 'Aster');
            npc.semanticProfile = HordeNpcPersonality.validate(npc, { values: [
                { value: 'honesty', source: 'personality', quote: 'Values honesty' }] });
            const session = { id: 'browser_timeline', worldClock: { absoluteMinutes: 100 },
                entityStates: { [npc.id]: { needState: { causes: { sustenance: { hunger: 70 } } } } } };
            const motivations = HordeNpcPersonality.evaluate(world, session, npc, 100);
            HordeNpcPersonality.emotionDelta(world, session, npc, 'gratitude', 25,
                { committed: true, id: 'confirmed_browser_event' }, 100);
            return { worldId: world.id, npcId: npc.id, semantic: HordeNpcPersonality.semantic(npc).status,
                motivations: motivations.length, emotion: session.entityStates[npc.id].personalityState.emotions.gratitude.intensity };
        });
        assert.equal(result.semantic, 'validated');
        assert.ok(result.motivations > 0);
        assert.equal(result.emotion, 25);
        const director = await page.evaluate(async npcId => {
            await saveWorld();
            document.getElementById('world-record-close')?.click();
            const world = state.worlds.find(entry => entry.id === state.editingWorld.id);
            enterWorld(world.id);
            document.getElementById('world-session-zero-overlay')?.classList.add('hidden');
            const session = getCurrentWorldSession();
            session.setupComplete = true;
            const npc = world.entities.find(entry => entry.id === npcId);
            const minute = HordeWorldTime.getWorldTimeData(world, session).currentTotalMinutes;
            session.entityStates[npc.id].needState = { causes: { sustenance: { hunger: 70 } } };
            HordeNpcPersonality.evaluate(world, session, npc, minute);
            HordeNpcPersonality.emotionDelta(world, session, npc, 'gratitude', 25,
                { committed: true, id: 'confirmed_director_event' }, minute);
            setWorldStatusTab('director');
            renderWorldDirectorPanel(world, session);
            return document.getElementById('world-director-minds')?.textContent || '';
        }, result.npcId);
        assert.match(director, /Obtain food/);
        assert.match(director, /gratitude 25/);
        await page.screenshot({ path: path.join(artifacts, 'personality-director.png'), fullPage: true });
        const debug = await page.evaluate(() => {
            const world = state.worlds.find(entry => entry.id === state.editingWorld.id);
            const session = getCurrentWorldSession();
            localStorage.setItem(WORLD_DEBUG_ENABLED_KEY, 'true');
            localStorage.setItem('horde_world_debug_npc_motivation', 'true');
            worldDebugActivity(world, session, 'npc_motivation_evaluation',
                { module: 'motivation', npcId: world.entities.find(entry => entry.name === 'Aster').id,
                    candidates: session.entityStates[world.entities.find(entry => entry.name === 'Aster').id].personalityState.motivations },
                { worldMinute: session.worldClock.absoluteMinutes });
            setWorldStatusTab('debug');
            renderWorldDirectorPanel(world, session);
            return { options: [...document.querySelectorAll('.world-debug-npc-filters select option')]
                    .map(option => option.textContent),
                records: worldDebugEntries(world, session).flatMap(entry => entry.activities || [])
                    .filter(item => item.kind === 'npc_motivation_evaluation').length };
        });
        assert.ok(debug.records > 0);
        assert.ok(debug.options.some(option => option.includes('Motivation')));
        await page.screenshot({ path: path.join(artifacts, 'personality-debug.png'), fullPage: true });
        const gameplay = await page.evaluate(async npcId => {
            const world = state.worlds.find(entry => entry.id === state.editingWorld.id);
            const session = getCurrentWorldSession();
            const npc = world.entities.find(entry => entry.id === npcId);
            const actor = session.entityStates[npcId];
            const origin = actor.location;
            const destination = 'personality_garden';
            world.locations.push({ id: destination, name: 'Garden', exits: [] });
            world.locations.find(entry => entry.id === origin).exits.push({ targetLocationId: destination });
            npc.goal = 'Go to Garden';
            npc.personalitySettings = { enabled: true, development: true,
                switchMargin: 0, commitmentMinutes: 0 };
            npc.semanticOverrides = { interests: ['Garden'] };
            session.placeDiscoveries ||= {};
            session.placeDiscoveries[npcId] = [destination];
            actor.needState.causes.sustenance.hunger = 0;
            const before = captureWorldTurnState(world, session);
            session.turnEvents ||= [];
            session.turnEvents.push({ id: 'personal_garden_threat', type: 'interaction', action: 'threaten',
                status: 'completed', committed: true, actor_id: 'player',
                target_id: npcId, evidence: 'The Garden was threatened.' });
            session.turnCount += 1;
            HordeWorldTime.advanceMinutes(world, session, 10);
            const tickStarted = performance.now();
            runLivingWorldTick(world, session);
            const fullTickMs = performance.now() - tickStarted;
            const after = { location: session.entityStates[npcId].location,
                emotion: session.entityStates[npcId].personalityState?.emotions?.fear?.intensity,
                development: session.entityStates[npcId].personalityState?.developed?.interests?.Garden,
                goal: session.entityStates[npcId].goal,
                action: session.entityStates[npcId].goalActionProgress?.status };
            await saveWorldsState({ worldId: world.id });
            return { after, before, fullTickMs, origin, destination, worldId: world.id,
                sessionId: session.id, persona: npc.persona };
        }, result.npcId);
        assert.equal(gameplay.after.emotion, 20);
        assert.equal(gameplay.after.development, 3);
        assert.equal(gameplay.after.goal, 'Go to Garden');
        assert.equal(gameplay.after.location, gameplay.destination);
        assert.equal(gameplay.after.action, 'completed');
        assert.ok(Number.isFinite(gameplay.fullTickMs) && gameplay.fullTickMs >= 0);
        await page.reload();
        await page.waitForFunction(id => state.worldInstances?.[id]?.sessions?.length, gameplay.worldId);
        const persistence = await page.evaluate(async data => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            enterWorld(data.worldId);
            const world = state.worlds.find(entry => entry.id === data.worldId);
            const original = getCurrentWorldSession();
            const persisted = { location: original.entityStates[data.npcId].location,
                emotion: original.entityStates[data.npcId].personalityState?.emotions?.fear?.intensity,
                development: original.entityStates[data.npcId].personalityState?.developed?.interests?.Garden,
                persona: world.entities.find(entry => entry.id === data.npcId).persona };
            const rollbacks = {};
            for (const action of ['delete', 'edit', 'undo']) {
                const branchWorld = structuredClone(world);
                const branch = structuredClone(original);
                branch.history = [{ id: `user_${action}`, role: 'user', text: 'Act' },
                    { id: `dm_${action}`, role: 'dm', text: 'Result',
                        turnSnapshot: data.before }];
                const outcome = rollbackWorldTimeline(branchWorld, branch, `user_${action}`, action);
                rollbacks[action] = { consistency: outcome.audit.consistency,
                    location: branch.entityStates[data.npcId].location,
                    emotion: branch.entityStates[data.npcId].personalityState?.emotions?.fear?.intensity || 0,
                    development: branch.entityStates[data.npcId].personalityState?.developed?.interests?.Garden || 0 };
            }
            const restored = restoreWorldTurnState(world, original, data.before);
            const rewind = { location: original.entityStates[data.npcId].location,
                personality: structuredClone(original.entityStates[data.npcId].personalityState || null),
                event: original.turnEvents?.some(event => event.id === 'personal_garden_threat') };
            await saveWorldsState({ worldId: data.worldId });
            await createNewWorldSession();
            const alternate = getCurrentWorldSession();
            return { persisted, rollbacks, restored, rewind,
                alternate: structuredClone(alternate.entityStates[data.npcId].personalityState || null),
                originalId: original.id, alternateId: alternate.id };
        }, { ...gameplay, npcId: result.npcId });
        assert.equal(persistence.persisted.location, gameplay.destination);
        assert.equal(persistence.persisted.emotion, 20);
        assert.equal(persistence.persisted.development, 3);
        assert.equal(persistence.persisted.persona, gameplay.persona);
        assert.equal(persistence.restored, true);
        assert.equal(persistence.rewind.location, gameplay.origin);
        assert.equal(persistence.rewind.event, false);
        for (const action of ['delete', 'edit', 'undo']) {
            assert.equal(persistence.rollbacks[action].consistency, 'restored');
            assert.equal(persistence.rollbacks[action].location, gameplay.origin);
            assert.equal(persistence.rollbacks[action].emotion, 0);
            assert.equal(persistence.rollbacks[action].development, 0);
        }
        assert.notEqual(persistence.originalId, persistence.alternateId);
        assert.deepEqual(persistence.alternate.emotions, {});
        assert.deepEqual(persistence.alternate.development, []);
        assert.deepEqual(persistence.alternate.appliedEventIds, []);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ result, director: director.slice(0, 300), debug,
            gameplay: { after: gameplay.after, fullTickMs: gameplay.fullTickMs },
            persistence, errors }));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
