/** Meter, memory and mobile Chat regressions. Actual app + IndexedDB; scripted provider only. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'chat-isolation.test') return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '{}' });
            return route.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
        });
        const page = await context.newPage();
        page.setDefaultTimeout(8000);
        const ready = async () => {
            await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer
                && ['bundledHumans', 'vectorMemory', 'companionAgency', 'alwaysOn'].every(name => typeof window.__hordeStartup?.background?.[name] === 'number')
                && !saveStateInFlight && !worldSaveInFlight && !virtualHumanSaveInFlight, null, { timeout: 45000 });
            await page.evaluate(() => {
                clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
                document.getElementById('modal-overlay')?.classList.add('hidden');
                state.globalSettings.apiProvider = 'openrouter'; state.apiKey = 'offline';
                labsProposal = async () => null;
                window.__requests = []; window.__reply = async () => 'ok'; window.__vectors = false;
                const realFetch = window.fetch;
                window.fetch = async (url, options = {}) => {
                    if (String(url).includes('/embeddings')) {
                        await new Promise(resolve => setTimeout(resolve, 60));
                        return window.__vectors ? new Response(JSON.stringify({ data: [{ embedding: [1, 0, 0] }] })) : new Response('{}', { status: 503 });
                    }
                    if (!String(url).includes('/chat/completions')) return realFetch(url, options);
                    const body = JSON.parse(options.body); window.__requests.push(body);
                    const content = await window.__reply(body);
                    return content instanceof Response ? content : new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }] }), { headers: { 'Content-Type': 'application/json' } });
                };
                state.activeCharId = state.characters[0].id; state.activeRoomId = null; switchView('chat');
            });
        };
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const click = selector => page.locator(selector).first().click();
        const visible = selector => page.locator(selector).first().waitFor({state:'visible'});
        const hidden = selector => page.locator(selector).first().waitFor({state:'hidden'});
        const trust = () => page.evaluate(() => getCurrentSession().chatHudState.values.trust);
        const records = () => page.evaluate(() => ensureChatContinuity(getCurrentSession()).records.map(record => record.text));
        const reply = async (score, note, reroll = false) => {
            await page.evaluate(async ({ score, note, reroll }) => {
                const footer = '<horde_status>' + JSON.stringify({meters: [
                    {id:'trust', value:score, evidence:'promise kept'},
                    {id:'tension', value:85, evidence:'invented excerpt'}
                ]}) + '</horde_status>';
                const fact = '[MEMORY]: ' + note;
                window.__reply = () => 'A promise kept.\n' + (reroll ? footer + '\n' + fact : fact + '\n' + footer);
                await handleChat(reroll);
            }, { score, note, reroll });
        };
        await page.goto('https://chat-isolation.test/');
        await ready();
        await page.evaluate(() => {
            state.characters[0].model = '';
            state.globalSettings.defaultModel = 'test/model';
            switchView('library');
        });
        await page.locator('.char-card-edit').first().press('Enter');
        await visible('#studio-view');
        await click('#close-chat-studio-btn');
        await click('.char-card-play');
        await click('#toggle-chat-hud-btn');
        const pack = page.locator('#chat-meter-presets button').filter({hasText:'Relationship'});
        await pack.click();
        await pack.click();
        assert.equal(await page.evaluate(() => state.editingChar.chatHud.meters.length), 3);
        assert.equal(await page.inputValue('#studio-chat-hud-controller'), 'manual');
        await page.selectOption('#studio-chat-hud-controller','main');
        await click('#save-chat-studio-btn');
        await visible('#chat-view');
        assert.equal(await trust(), 30);
        assert.equal(await page.evaluate(() => state.characters[0].model), '');
        console.log('PASS keyboard edit, duplicate-safe starter set and inherited model');
        await page.fill('#user-input', 'I returned your compass.');
        await reply(45, 'The chalk is blue.');
        assert.equal(await trust(), 45);
        assert.equal(await page.evaluate(() => getCurrentSession().chatHudState.values.tension), 10);
        assert.doesNotMatch(await page.innerText('#messages-container'), /MEMORY|horde_status/);
        assert.match(await page.evaluate(() => JSON.stringify(window.__requests.find(body => body.stream)?.messages)), /horde_status/);
        assert.deepEqual(await records(), ['The chalk is blue.']);
        await click('.chat-hud-evidence summary');
        assert.match(await page.innerText('.chat-hud-evidence'), /promise kept/);
        await reply(65, 'The chalk is green.', true);
        assert.equal(await trust(), 65);
        assert.deepEqual(await records(), ['The chalk is green.']);
        await click('.ver-prev');
        await page.waitForFunction(() => getCurrentSession().chatHudState.values.trust === 45);
        assert.deepEqual(await records(), ['The chalk is blue.']);
        await click('.ver-next');
        await page.waitForFunction(() => getCurrentSession().chatHudState.values.trust === 65);
        await click('[data-hud-adjust="trust"][data-delta="1"]');
        assert.equal(await trust(), 70);
        await page.evaluate(async () => {
            window.__reply = () => new Response('{"error":{"message":"bad request"}}', {status:400});
            await handleChat(true);
        });
        assert.equal(await trust(), 70);
        assert.deepEqual(await records(), ['The chalk is green.']);
        console.log('PASS evidence check, both footer orders, take switching, manual adjustment and failed reroll recovery');
        await page.setViewportSize({width:320,height:568});
        await page.waitForFunction(() => document.getElementById('messages-container').clientHeight > 200);
        assert.ok(await page.evaluate(() => document.getElementById('send-btn').getBoundingClientRect().bottom <= innerHeight));
        await page.evaluate(() => renderChat());
        await hidden('#chat-status-col');
        await click('#toggle-chat-hud-btn');
        await visible('#chat-status-col');
        assert.equal(await page.evaluate(() => document.querySelector('#user-input').closest('[inert]') !== null), true);
        await page.keyboard.press('Escape');
        await hidden('#chat-status-col');
        assert.equal(await page.evaluate(() => document.querySelector('#user-input').closest('[inert]') !== null), false);
        await click('#open-vector-memory-btn');
        await click('.epi-edit-btn');
        await page.fill('.epi-edit-box', 'A corrected clue.');
        await click('.epi-edit-btn');
        await page.getByText('A corrected clue.', {exact:true}).waitFor();
        assert.doesNotMatch(await page.evaluate(() => {
            const s = getCurrentSession();
            return JSON.stringify([s.ledger, s.ledgerArchive, s.messages.at(-1).versionLedgerEntries]);
        }), /chalk is green/);
        await click('#memory-add');
        await page.fill('#memory-note', 'Keep the brass key.');
        await click('#memory-compose button[type=submit]');
        await page.getByText('Keep the brass key.', {exact:true}).waitFor();
        await click('#memory-pins');
        assert.equal(await page.locator('.memory-card').count(), 1);
        await click('.epi-del-btn');
        await click('#confirm-cancel-btn');
        await visible('#vector-memory-modal-overlay');
        assert.equal((await records()).length, 2);
        await click('#memory-pins');
        await page.fill('#vector-test-query','corrected');
        assert.equal(await page.locator('.memory-card').count(), 1);
        await click('.epi-del-btn');
        await click('#confirm-ok-btn');
        await hidden('.memory-card');
        assert.deepEqual(await records(), ['Keep the brass key.']);
        console.log('PASS mobile meter controls, editing, pin filter, local search, nested confirmation and chronicle cleanup');
        await page.evaluate(() => {
            HordeVectorMemory.getCachedEmbedding = () => new Promise(resolve => { window.finishEmbedding = resolve; });
        });
        await page.fill('#vector-test-query','key');
        await click('#vector-test-search-btn');
        await page.waitForFunction(() => !!window.finishEmbedding);
        await click('#close-vector-memory-btn');
        const start = async mode => {
            const prior = await page.inputValue('#session-select');
            await click('#chat-more-tools summary');
            await page.selectOption('#new-session-continuity-mode', mode);
            await click('#new-session-btn');
            await page.waitForFunction(id => getCurrentSession().id !== id, prior);
            await click('#open-vector-memory-btn');
        };
        const source = await page.inputValue('#session-select');
        await start('fresh');
        await page.evaluate(async () => { window.finishEmbedding([1,0]); await new Promise(requestAnimationFrame); });
        assert.equal(await page.locator('.memory-card').count(), 0);
        assert.equal(await trust(), 30);
        await click('#close-vector-memory-btn');
        await page.selectOption('#session-select',source);
        await start('fork');
        assert.match(await page.innerText('#memory-scope'), /Independent copy/);
        assert.deepEqual(await records(), ['Keep the brass key.']);
        await click('.epi-del-btn');
        await click('#confirm-ok-btn');
        await hidden('.memory-card');
        await click('#close-vector-memory-btn');
        await page.selectOption('#session-select',source);
        assert.equal(await trust(), 70);
        await start('continue');
        assert.match(await page.innerText('#memory-scope'), /Shared by 2 chats/);
        assert.deepEqual(await records(), ['Keep the brass key.']);
        assert.equal(await trust(), 30);
        await click('#close-vector-memory-btn');
        await click('#more-navigation');
        await click('#pip-sidebar-btn');
        await visible('#pip-view');
        assert.equal(await page.getAttribute('#more-navigation','aria-expanded'), 'false');
        await click('#more-navigation');
        await click('#nav-multiplayer-btn');
        await click('#multiplayer-jump-join');
        assert.match(await page.evaluate(() => document.activeElement.id), /^multiplayer-hub-(name|invite)$/);
        await click('#nav-worlds-btn');
        await page.fill('#world-search', 'missing title 901');
        await visible('#world-grid .clear-world-search-btn');
        await click('#world-grid .clear-world-search-btn');
        assert.equal(await page.inputValue('#world-search'), '');
        await page.fill('#world-search', 'Linnet');
        await page.waitForFunction(() => document.getElementById('world-grid').innerText.includes('Linnet'));
        await page.evaluate(() => {
            state.rooms = [
                {id:'one', name:'Ferry', characterIds:[state.characters[0].id], scenario:'Dockside'},
                {id:'two', name:'Tower', characterIds:[], scenario:'A quiet watch'}
            ];
        });
        await click('.sidebar [data-view="library"]');
        await page.fill('#lib-search','mage');
        await click('#library-view [data-tab="rooms"]');
        assert.equal(await page.inputValue('#lib-search'), '');
        await page.fill('#lib-search','aris');
        assert.deepEqual(await page.locator('#room-grid .char-card-name').allTextContents(), ['Ferry']);
        await page.fill('#lib-search','quiet watch');
        assert.deepEqual(await page.locator('#room-grid .char-card-name').allTextContents(), ['Tower']);
        await click('#library-view [data-tab="characters"]');
        assert.equal(await page.inputValue('#lib-search'), 'mage');
        await page.fill('#lib-search','');
        await click('.char-card-play');
        await page.fill('#user-input','I have a question.');
        await page.evaluate(async () => {
            window.__reply = () => 'Of course.';
            await handleChat();
        });
        const sent = await page.evaluate(() => JSON.stringify(window.__requests.filter(request => request.stream).at(-1).messages));
        assert.match(sent, /Keep the brass key/);
        assert.doesNotMatch(sent, /chalk is green|corrected clue/);
        await click('#open-vector-memory-btn');
        await click('#memory-recalled');
        assert.match(await page.innerText('#vector-memory-list'), /Sent for last reply/);
        await click('.epi-edit-btn');
        await page.fill('.epi-edit-box', 'Keep the silver key.');
        await click('.epi-edit-btn');
        await hidden('.memory-card');
        await click('#memory-recalled');
        assert.match(await page.innerText('#vector-memory-list'), /silver key/);
        assert.doesNotMatch(await page.innerText('#vector-memory-list'), /Sent for last reply/);
        await page.evaluate(() => {
            showToast('Saved test', 'success');
            showToast('Saved test', 'success');
            showToast('Updated test', 'info');
        });
        assert.equal(await page.locator('#toast-container .toast').filter({hasText:'Saved test'}).count(), 1);
        assert.equal(await page.locator('#toast-container .toast:not(.error):visible').count(), 1);
        assert.deepEqual(errors, []);
        console.log('PASS stale search protection, fresh, copy and shared memory scopes with independent meters, mobile navigation, library search and prompt recall');
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
