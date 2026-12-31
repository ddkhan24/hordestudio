/* Real browser and IndexedDB. All requests are served from a disposable origin. */
'use strict';
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
    '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2' };

async function check(browser, width, height) {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 600 });
    const errors = [], calls = [];
    await ctx.route('**/*', r => {
        const url = new URL(r.request().url());
        if (/chat\/completions|\/generations/.test(url.pathname)) calls.push(url.pathname);
        if (url.hostname !== 'studio.test') return r.abort();
        const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
        if (file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
            return r.fulfill({ contentType: mime[path.extname(file)] || 'application/octet-stream', path: file });
        }
        return r.fulfill({ status: 404, body: '{}' });
    });
    const p = await ctx.newPage();
    const get = selector => p.locator(selector);
    const click = selector => get(selector).click();
    const choose = (selector, text) => get(selector).getByRole('button', { name: text }).click();
    const ready = async () => {
        await p.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer &&
            window.__hordeStartup?.background?.bundledHumans != null, null, { timeout: 40000 });
        await p.evaluate(() => { clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer); });
    };
    const checkWidth = async selector => {
        const outside = await get(selector).evaluate(host => [...host.querySelectorAll('input,textarea,select,button')]
            .filter(field => {
                const r = field.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && (r.left < -1 || r.right > innerWidth + 1);
            }).map(field => field.id || field.textContent.slice(0, 50)));
        assert.deepEqual(outside, [], selector + ' controls outside viewport');
    };
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errors.push(e.message));
    try {
        await p.goto('https://studio.test/');
        await ready();
        await checkWidth('#welcome');
        await get('.hs-party img').evaluate(img => img.decode());
        assert(await get('.hs-party img').isVisible());
        const capture = process.env.HORDE_TEST_ARTIFACT_DIR;
        if (capture) {
            fs.mkdirSync(capture, { recursive: true });
            await p.screenshot({path:path.join(capture, 'welcome-' + width + '.png')});
        }
        await p.emulateMedia({ reducedMotion: 'reduce' });
        assert.equal(await get('.hs-party').evaluate(el => el.getAnimations({subtree:true}).length), 0);
        await click('[data-start=play]');
        assert(await get('#world-grid').isVisible());
        await click('.nav-item[data-view=library]');
        await click('[data-tab=rooms]');
        await click('#welcome-open');
        await get('[data-start=chat]').press('Enter');
        assert(await get('#character-grid').isVisible());
        await click('#welcome-open');
        assert(await p.evaluate(() => state.companions.filter(c => c.bundledId).every(c =>
            !c.alwaysOnEnabled && c.initiativeMode === 'off' && c.socialPostFrequency === 'manual' &&
            !c.lifeProfile?.world?.socialAgent?.enabled)));
        await click('[data-start=model]');
        assert.equal(await get('#settings-connect').innerText(), 'Add API key');
        const settingsPage = async id => {
            if (width < 600) await get('#settings-section-picker').selectOption(id);
            else await click('[data-settings-target="' + id + '"]');
        };
        for (const [provider, id] of Object.entries({
            openrouter: 'api-key', nanogpt: 'nanogpt-key', bedrock: 'bedrock-key', nvidia: 'nvidia-key',
            gptproto: 'gptproto-key', custom: 'custom-base-url', local: 'local-url', horde: 'horde-key'
        })) {
            await settingsPage('models');
            await get('#global-api-provider').selectOption(provider);
            await click('#settings-connect');
            assert.equal(await p.evaluate(() => document.activeElement.id), 'global-' + id);
        }
        await settingsPage('models');
        await get('#global-api-provider').selectOption('openrouter');
        await settingsPage('memory');
        assert(await get('[data-settings-section=memory]').isVisible());
        await get('#settings-search-input').fill('default text model');
        await click('#settings-jumps button:first-child');
        assert.equal(await p.evaluate(() => document.activeElement.id), 'global-default-model');
        await click('#close-modal-btn');
        await p.reload();
        await ready();
        assert(!(await get('#modal-overlay').isVisible()));
        await click('#welcome-open');
        await p.keyboard.press('Escape');
        assert(!(await get('#modal-overlay').isVisible()));
        await click('#welcome-open');
        await click('[data-start=human]');
        await checkWidth('#human-guide');
        await choose('#human-guide', /Next/);
        assert.match(await get('#human-guide [role=status]').innerText(), /name/);
        await choose('#human-guide', /Try an example/);
        await get('#quick-cs-name').fill('Morgan Reed');
        await get('#quick-cs-age').fill('17');
        await choose('#human-guide', /Next/);
        assert.match(await get('#human-guide [role=status]').innerText(), /18/);
        await get('#quick-cs-age').fill('29');
        await choose('#human-guide', /Skip to opening/);
        assert(await get('#quick-cs-opening-mode').isVisible());
        await choose('#human-guide', /Identity/);
        await choose('#human-guide', /Next/);
        await get('#quick-cs-texting-style').fill('Small precise questions and no punctuation.');
        await choose('#human-guide', /Next/);
        await get('#quick-cs-opening-mode').selectOption('vh_first');
        await get('#quick-cs-opening-message').fill('');
        await choose('#human-guide', 'Save & open chat');
        assert.match(await get('#human-guide [role=status]').innerText(), /first message/);
        await get('#quick-cs-opening-message').fill('Did the radio cut out for you too?');
        await checkWidth('#human-guide');
        await click('[data-page-authoring]');
        assert.equal(await get('#cs-name').inputValue(), 'Morgan Reed');
        await get('#cs-name').fill('Morgan Lee');
        if (width < 600) await get('#vh-studio-section').selectOption('cs-overview');
        else await click('.companion-studio-tab[data-tab="cs-overview"]');
        await choose('#human-guide', /Identity/);
        assert.equal(await get('#quick-cs-name').inputValue(), 'Morgan Lee');
        await choose('#human-guide', /Opening/);
        await choose('#human-guide', 'Save & open chat');
        await p.waitForFunction(() => state.view === 'companionChat');
        await p.reload();
        await ready();
        const person = await p.evaluate(() => state.companions.find(c => c.name === 'Morgan Lee'));
        assert.equal(person.age, 29);
        assert.equal(person.openingMode, 'vh_first');
        assert.equal(person.openingMessage, 'Did the radio cut out for you too?');
        assert.match(person.textingStyle, /precise questions/);
        await click('#welcome-open');
        await click('[data-start=world]');
        await checkWidth('#world-guide');
        await choose('#world-guide', /The Last Signal/);
        await choose('#world-guide', 'Try this story');
        await p.waitForFunction(() => state.view === 'worldPlay' && state.worldPlaytest);
        await click('#world-exit-btn');
        await p.waitForFunction(() => !state.worldPlaytest && state.view === 'worldStudio');
        await get('#quick-w-studio-name').fill('Test platform');
        assert.equal(await get('#quick-w-rules-profile').inputValue(), 'mystery');
        await choose('#world-guide', /Next/);
        await get('#world-guide input').last().fill('North Platform');
        await choose('#world-guide', /Next/);
        assert.match(await get('#world-guide [role=status]').innerText(), /different name/);
        await get('#world-guide input').last().fill('Signal Tower');
        await choose('#world-guide', /Next/);
        await get('#world-guide textarea').last().fill('Find the missing passenger.');
        await choose('#world-guide', /Next/);
        await checkWidth('#world-guide');
        await choose('#world-guide', 'Playtest');
        await p.waitForFunction(() => state.view === 'worldPlay' && state.worldPlaytest);
        const world = await p.evaluate(() => state.worlds.find(w => w.id === state.worldPlaytest.id));
        assert.equal(world.locations.length, 2);
        const [a,b] = world.locations;
        assert.equal(a.exits[0].targetLocationId, b.id);
        assert.equal(b.exits[0].targetLocationId, a.id);
        assert.equal(a.exits[0].text, 'to Signal Tower');
        assert.equal(world.entities[0].startLocation, a.id);
        assert.equal(world.entities[0].goal, 'Find the missing passenger.');
        assert.match(world.entities[0].speechStyle, /platform numbers/);
        for (const place of [b,a]) {
            await get('#world-user-input').fill('go to ' + place.name);
            await get('#world-user-input').press('Enter');
            await p.waitForFunction(id => getCurrentWorldSession().playerLocation === id &&
                !worldTurnInProgress && !worldMutationInProgress, place.id);
            assert.match(await get('#world-room-action-feedback').innerText(), new RegExp(place.name));
        }
        await click('#world-exit-btn');
        await p.waitForFunction(() => !state.worldPlaytest && state.view === 'worldStudio');
        await click('#save-world-btn');
        await p.waitForFunction(() => document.querySelector('#toast-container').textContent.includes('World Saved'));
        await p.reload();
        await ready();
        const saved = await p.evaluate(() => state.worlds.filter(w => w.name === 'Test platform' || w.id.startsWith('preview_')));
        assert.equal(saved.length, 1);
        assert.equal(saved[0].locations[1].name, 'Signal Tower');
        assert(!saved[0].id.startsWith('preview_'));
        await p.evaluate(id => openWorldStudio(id), saved[0].id);
        assert(await get('#world-guide').evaluate(el => el.hidden));
        if (width === 1366) {
            for (const [story, rules] of [['Side B', 'slice_of_life'], ['The Borrowed Gate', 'adventure'], ['Write my own', 'adventure']]) {
                await click('#close-world-studio-btn');
                await click('#create-new-world-btn');
                await choose('#world-guide', story);
                assert.equal(await get('#quick-w-rules-profile').inputValue(), rules);
                if (story === 'Write my own') await get('#quick-w-studio-name').fill('My own story');
                await choose('#world-guide', /Next/);
                if (story === 'Write my own') await choose('#world-guide', /Add a connected/);
                await choose('#world-guide', /Next/);
                if (story === 'Write my own') await choose('#world-guide', /Add a character/);
                await choose('#world-guide', /Next/);
                await choose('#world-guide', 'Playtest');
                await p.waitForFunction(() => state.view === 'worldPlay' && state.worldPlaytest);
                assert.deepEqual(await p.evaluate(() => {
                    const w = state.worlds.find(w => w.id === state.worldPlaytest.id);
                    return [w.locations.length, w.entities.length, w.gameRules.profileId];
                }), [2, 1, rules]);
                await click('#world-exit-btn');
                await p.waitForFunction(() => !state.worldPlaytest && state.view === 'worldStudio');
            }
        }
        if (width === 390) {
            await click('#close-world-studio-btn');
            await click('#create-new-world-btn');
            await get('#world-studio-section').selectOption('w-hud');
            await choose('#tab-w-hud .hs-jump', 'Clock');
            assert.equal(await p.evaluate(() => document.activeElement.id), 'w-hud-start-time');
            await get('#w-hud-start-date').fill('2006-07-02');
            assert.equal(await get('#w-hud-start-weekday').inputValue(),'Sunday');
            assert(await get('#w-hud-start-weekday').isDisabled());
            await get('#w-hud-start-date').fill('');
            assert(await get('#w-hud-start-weekday').isEnabled());
            await get('#world-studio-section').selectOption('w-overview');
            assert.equal(await get('#world-studio-view .studio-content-wrap').evaluate(node => node.scrollTop), 0);
        }
        assert.deepEqual(errors, []);
        assert.deepEqual(calls, []);
        console.log('PASS guided studio', width, height);
    } catch (e) {
        console.error(width, errors, await p.evaluate(() => [state.view, document.querySelector('#toast-container').innerText,
            document.querySelector('.hs-guide:not([hidden]) h2')?.innerText, document.activeElement?.id]));
        throw e;
    } finally {
        await ctx.close();
    }
}
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        for (const [w,h] of [[1366,850],[390,844],[320,568]]) await check(browser,w,h);
    } finally {
        await browser.close();
    }
})().catch(e => { console.error(e); process.exitCode = 1; });
