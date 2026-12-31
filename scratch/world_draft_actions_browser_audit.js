/** Exercise a draft, its direct actions and real storage boundaries without a provider. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext({ viewport: { width: 1330, height: 900 } });
        const calls = [];
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.pathname.endsWith('/chat/completions') || url.pathname.endsWith('/living-worlds/save'))
                calls.push(url.pathname);
            if (url.hostname !== 'world-draft.test') return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/'
                ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file)
                || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
            const mime = { '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' }[path.extname(file)]
                || 'application/octet-stream';
            return route.fulfill({ contentType: mime, body: fs.readFileSync(file) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => { console.error(error); errors.push(error.message); });
        if (process.env.HORDE_WORLD_MOBILE_DEBUG) page.on('console', msg => console.log(msg.text()));
        await page.goto('https://world-draft.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined'
            && !!companionAgencyTimer, { timeout: 30000 });
        page.setDefaultTimeout(7000);
        await page.evaluate(() => hideGlobalSettings());
        await page.locator('button.nav-item[data-view="manual"]').click();
        for (const [query, topic, snippet, image] of [
            ['Cedar Station room actions', 'cedar-station-room-actions', 'put Blue Mug on Worktable', true],
            ['Linnet Reach Flood Ledger', 'linnet-reach', 'Key Drawer', true],
            ['practice bouts initiative', 'world-practice-bouts', 'Guard', false]
        ]) {
            await page.locator('#manual-search').fill(query);
            await page.locator('#manual-toc [data-topic="' + topic + '"]').click();
            const article = page.locator('#manual-article');
            assert((await article.innerText()).includes(snippet), query);
            if (image) {
                await article.locator('img').scrollIntoViewIfNeeded();
                await article.locator('img').evaluate(img => img.decode());
                assert(await article.locator('img').evaluate(img => img.naturalWidth >= 320));
            }
        }
        await page.locator('#nav-worlds-btn').click();
        const original = await page.evaluate(async () => {
            hideGlobalSettings();
            const world = state.worlds.find(world => world.id === 'cedar_station');
            state.activeWorldId = world.id;
            state.worldInstances[world.id] = { sessions: [], activeSessionId: null };
            const session = prepareCurrentWorldSession();
            session.setupComplete = true;
            session.history.push({ role: 'dm', text: 'The live timeline is safe.' });
            await saveState();
            openWorldStudio(world.id);
            return { name: world.name, session: session.id };
        });
        await page.locator('.world-studio-tab[data-tab="w-basics"]').click();
        await page.locator('#w-studio-name').fill('Draft with its own clock');
        await page.locator('#w-studio-intro').fill('It is raining on the platform in this draft.');
        const play = page.locator('#playtest-world-btn');
        await page.setViewportSize({ width: 320, height: 568 });
        const picker = page.locator('#world-studio-section');
        assert.equal(await picker.inputValue(), 'w-basics');
        await picker.selectOption('w-note');
        const style = 'Let the platform sounds interrupt the dialogue.';
        await page.locator('#w-narration-style').fill(style);
        await picker.selectOption('w-hud');
        assert(await page.locator('#w-direct-actions').isChecked());
        await page.locator('#w-hud-show-clock').check();
        await picker.selectOption('w-basics');
        const rail = page.locator('#world-studio-view .studio-nav');
        const bounds = await rail.evaluate(nav => [nav.offsetHeight, nav.scrollWidth, nav.clientWidth]);
        assert(bounds[0] <= 120 && bounds[1] <= bounds[2] + 1, 'Studio navigation ' + JSON.stringify(bounds));
        await page.locator('#world-studio-tools summary').click();
        assert(await page.locator('#export-world-campaign-btn').isVisible());
        await page.keyboard.press('Escape');
        assert(!(await page.locator('#delete-world-btn').isVisible()));
        const screenshot = async suffix => {
            if (process.env.HORDE_WORLD_MOBILE_SCREENSHOT_PREFIX)
                await page.screenshot({ path: process.env.HORDE_WORLD_MOBILE_SCREENSHOT_PREFIX + '-' + suffix + '.png' });
        };
        await screenshot('studio');
        await play.click();
        const feedback = page.locator('#world-room-action-feedback');
        const act = async (text, expected) => {
            await page.locator('#world-user-input').fill(text);
            await page.locator('#world-user-input').press('Enter');
            await feedback.filter({ hasText: expected }).waitFor({state:'attached'});
            const latest = page.locator('#world-messages-container .world-room-result').last();
            const duplicate = await feedback.getAttribute('data-duplicate');
            await (duplicate ? latest : feedback).filter({hasText:expected}).waitFor();
            if (duplicate) assert(!await feedback.isVisible(), 'Receipt repeated above composer');
            await page.waitForFunction(() => !worldMutationInProgress && !worldTurnInProgress);
        };
        const current = () => page.evaluate(() => {
            const session = getCurrentWorldSession();
            return [session.playerLocation, session.turnCount, session.worldStateVersion,
                session.worldClock?.absoluteMinutes, session.history.length];
        });
        await page.waitForFunction(() => state.view === 'worldPlay' && state.worldPlaytest,
            null, { timeout: 7000 }).catch(async e => {
            console.error(await page.locator('#toast-container').innerText(), errors);
            throw e;
        });
        const id = await page.evaluate(() => state.worldPlaytest.id);
        assert(await page.locator('#world-dm-name').innerText().then(text => text.includes('Draft with its own clock')));
        assert.match(await page.locator('#world-messages-container').innerText(), /raining on the platform/);
        assert.equal(await page.locator('#world-mobile-clock').innerText(), '5:00 PM');
        assert(!(await page.locator('#world-timeline-btn').isVisible()));
        assert.equal(await page.evaluate(id => state.worlds.find(w => w.id === id)?.narrationStyle, id), style);
        assert(await page.evaluate(id => state.worlds.find(w => w.id === id).entities
            .find(person => person.id === 'cs_samira').speechStyle === HordeBundledWriting.lookup('cedar_station', 'cs_samira'), id));
        const start = await current();
        await act('I look around.', 'Rain Platform');
        assert.deepEqual(await current(), start);
        await act('go to Studio', 'no direct exit');
        assert.deepEqual(await current(), start);
        await page.evaluate(() => {
            const persist = saveWorldsState;
            saveWorldsState = async () => {
                saveWorldsState = persist;
                throw new Error('Simulated failed write');
            };
        });
        await act('go to Lobby', 'previous state has been restored');
        assert.deepEqual(await current(), start, 'Failed travel rolls back the clock, position, history and version');
        assert.equal(await page.locator('#world-user-input').inputValue(), 'go to Lobby');
        await act('go to the Lobby', 'You move to Lobby.');
        assert.equal(await page.locator('#world-mobile-clock').innerText(), '5:02 PM');
        assert(!await page.locator('#world-action-dismiss').isVisible());
        if (process.env.HORDE_WORLD_MOBILE_SCREENSHOT_PREFIX)
            await page.locator('#toast-container').getByText(/your change was not saved/i).first().waitFor({ state: 'hidden' });
        await screenshot('lobby');
        await page.locator('#world-room-quick-actions').getByText('Room actions').click();
        await page.locator('#world-room-object-list').getByText('Open Cabinet', { exact: true }).waitFor();
        await screenshot('actions');
        await page.locator('#world-panel-close').click();
        assert.equal(await page.locator('#world-status-panel').isVisible(), false);
        await page.setViewportSize({ width: 1330, height: 900 });
        await page.locator('#world-status-panel').waitFor({state:'visible'});
        const lobby = await current();
        assert.equal(lobby[3] - start[3], 2);
        await act('Take the Studio Key', 'not within reach');
        assert.deepEqual(await current(), lobby);
        await page.locator('#world-action-dismiss').click();
        await act('open the cabinet', 'You open Cabinet.');
        await act('pick up Studio Key', 'You take Studio Key.');
        await act('take Blue Mug', 'You take Blue Mug.');
        await act('put the Blue Mug on the Worktable', 'You put Blue Mug on Worktable.');
        await page.locator('#world-room-objects').getByText('on Worktable', { exact: true }).waitFor();
        await act('walk up the stairs', 'You move to Landing.');
        await act('Lock the door', 'You lock door to Studio.');
        await act('wait five minutes', 'You wait 5 minutes.');
        assert.equal((await current())[3], 17 * 60 + 9);
        const check = await page.evaluate(async () => {
            const { id } = state.worldPlaytest;
            const world = state.worlds.find(item => item.id === id);
            const session = getCurrentWorldSession();
            const view = worldForSession(world, session);
            const work = HordeWorkingState.createWorkingState(world, session);
            await persistPreparedWorldTurn(world, session, work);
            await saveState();
            const all = await HordeDB.get('worlds');
            const disk = await HordeDB.get('worldInstance:cedar_station');
            const backup = inMemoryBackupPayload();
            return { name: all.find(item => item.id === 'cedar_station').name,
                onDisk: !!(await HordeDB.get('worldInstance:' + id)) || all.some(item => item.id === id)
                    || (await HordeDB.get('worldInstanceIndex')).includes(id),
                inBackup: !!backup.worldInstances[id] || backup.worlds.some(item => item.id === id),
                prior: await HordeDB.get('activeWorldId'), door: session.unlockedExits.cs_studio_door,
                sessionId: disk.activeSessionId, text: disk.sessions[0].history.at(-1).text,
                noProvider: ['“Open the door”', 'I go to Studio and then take a seat.', 'go to Studio?', 'I ask about the weather.',
                    'I look at her', 'I put my hand on the railing', 'I read his expression', 'I set my watch to local time']
                    .every(input => !HordeWorldSceneControls.parse({
                        worldForSession: () => view, getLocationRef, resolveWorldExitTarget, worldGameRulesForDisplay, getExitDirection
                    }, world, session, input)) };
        });
        assert.deepEqual(check, { name: original.name, onDisk: false, inBackup: false, prior: 'cedar_station',
            door: 'locked', sessionId: original.session, text: 'The live timeline is safe.', noProvider: true });
        await page.locator('#world-exit-btn').click();
        await play.waitFor();
        assert.equal(await page.locator('#w-studio-name').inputValue(), 'Draft with its own clock');
        assert.equal(await page.locator('#w-narration-style').inputValue(), style);
        assert(await page.evaluate(id => !state.worldInstances[id] && !state.worlds.some(w => w.id === id)
            && state.activeWorldId === 'cedar_station' && !state.worldPlaytest, id));
        await play.click();
        await page.waitForFunction(() => !!state.worldPlaytest);
        assert.deepEqual(await current(), start);
        await page.locator('#world-exit-btn').click();
        await page.reload();
        await page.waitForFunction(() => !!companionAgencyTimer && !!state.worldInstances.cedar_station);
        assert.equal(await page.evaluate(() => state.worlds.some(w => w.id.startsWith('preview_'))), false);
        assert.deepEqual(calls, []);
        assert.deepEqual(errors, []);
        console.log('PASS draft playtest, typed commands, object/door state, timing, live timeline, backups, reload.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
