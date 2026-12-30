'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname,
    'fixtures/worlds2-rpg-live.horde_world'), 'utf8'));

(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext();
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'npc-activity-persistence.test') return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/'
                ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file)
                || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream',
                body: fs.readFileSync(file) });
        });
        let page = await context.newPage();
        await page.goto('https://npc-activity-persistence.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined'
            && !!companionAgencyTimer, { timeout: 30000 });
        const first = await page.evaluate(async source => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            const world = structuredClone(source);
            world.id = 'npc_activity_persistence_fixture';
            world.gameRules.modules.schedules = true;
            world.hudConfig.enableSchedules = true;
            world.entities.find(entity => entity.id === 'iven').schedule = [
                { time: '00:00', locationId: 'square', activity: 'Watching the well' }];
            state.worlds = [world];
            state.worldInstances = { [world.id]: { sessions: [], activeSessionId: null } };
            state.activeWorldId = world.id;
            const sess = prepareCurrentWorldSession();
            sess.setupComplete = true;
            sess.playerLocation = 'square';
            syncNPCSchedules(world, sess);
            const scheduled = sess.entityStates.iven.currentActivity;
            applyWorldEntityPatches(world, sess, [{ entity_id: 'iven',
                activity: 'Speaking with a traveler' }]);
            syncNPCSchedules(world, sess);
            const receipt = sess.entityStates.iven.currentActivity;
            const until = sess.entityStates.iven.currentActivityUntilTurn;
            sess.turnCount = until + 1;
            syncNPCSchedules(world, sess);
            const resumed = sess.entityStates.iven.currentActivity;
            applyWorldEntityPatches(world, sess, [{ entity_id: 'iven',
                activity: 'Reading a notice' }]);
            const second = structuredClone(sess);
            second.id = 'other_timeline';
            second.entityStates.iven.currentActivity = 'Watching the well';
            second.entityStates.iven.currentActivitySource = 'schedule';
            state.worldInstances[world.id].sessions.push(second);
            await saveWorldsState();
            return { scheduled, receipt, resumed,
                first: sess.entityStates.iven.currentActivity,
                second: second.entityStates.iven.currentActivity };
        }, fixture);
        assert.deepEqual(first, { scheduled: 'Watching the well',
            receipt: 'Speaking with a traveler', resumed: 'Watching the well',
            first: 'Reading a notice', second: 'Watching the well' });
        await page.reload();
        await page.waitForFunction(() => state.worldInstances?.npc_activity_persistence_fixture
            ?.sessions?.length === 2, { timeout: 30000 });
        const reloaded = await page.evaluate(() => state.worldInstances
            .npc_activity_persistence_fixture.sessions.map(sess =>
                [sess.id, sess.entityStates.iven.currentActivity,
                    sess.entityStates.iven.currentActivitySource]));
        assert.equal(reloaded[0][1], 'Reading a notice');
        assert.equal(reloaded[0][2], 'receipt');
        assert.equal(reloaded[1][1], 'Watching the well');
        await page.close();
        page = await context.newPage();
        await page.goto('https://npc-activity-persistence.test/');
        await page.waitForFunction(() => state.worldInstances?.npc_activity_persistence_fixture
            ?.sessions?.length === 2, { timeout: 30000 });
        const restarted = await page.evaluate(() => state.worldInstances
            .npc_activity_persistence_fixture.sessions.map(sess =>
                sess.entityStates.iven.currentActivity));
        assert.deepEqual(restarted, ['Reading a notice', 'Watching the well']);
        const legacy = await page.evaluate(() => {
            const world = state.worlds.find(item => item.id === 'npc_activity_persistence_fixture');
            const sess = state.worldInstances[world.id].sessions[0];
            const mara = world.entities.find(entity => entity.id === 'mara');
            mara.goal = 'Open the secret hatch';
            mara.goalSteps = ['Opened the secret hatch'];
            mara.goalActionSteps = [];
            Object.assign(sess.entityStates.mara, { goal: mara.goal, goalSteps: mara.goalSteps,
                goalProgress: 99, goalDifficulty: 0, goalAutonomy: 'high', goalStatus: 'active',
                goalStepIndex: 0, goalStepReported: -1 });
            const startMinute = getWorldTimeData(world, sess).currentTotalMinutes;
            for (let index = 1; index <= 2; index++) {
                sess.turnCount++;
                sess.worldClock = { absoluteMinutes: startMinute + index * 10,
                    turnCount: sess.turnCount };
                runLivingWorldTick(world, sess);
            }
            return { status: sess.entityStates.mara.goalStatus,
                progress: sess.entityStates.mara.goalProgress,
                lastNpcSimulationMinute: sess.lastNpcSimulationMinute,
                clock: getWorldTimeData(world, sess).currentTotalMinutes,
                blocked: sess.entityStates.mara.goalBlockedReason,
                news: (sess.worldNews || []).filter(item => item.type === 'npc_goal'
                    && item.text.includes('Mara Venn')).map(item => item.text) };
        });
        assert.equal(legacy.status, 'active', JSON.stringify(legacy));
        assert.equal(legacy.blocked, 'awaiting_goal_decision');
        assert(legacy.news.every(text => !text.includes('Opened the secret hatch')));
        await context.close();
        console.log('PASS NPC activity: arbitration, IndexedDB reload, new page, timelines, unconfirmed legacy goal news');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
