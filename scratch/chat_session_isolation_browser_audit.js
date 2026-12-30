/** Chat session isolation and memory durability. Actual app + IndexedDB; scripted provider only. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
(async () => {
    const browser = await chromium.launch(launchOptions);
    const failures = []; let passed = 0;
    const ok = (condition, name, detail = '') => {
        if (condition) { passed++; console.log('PASS: ' + name); }
        else { failures.push(name); console.log('FAIL: ' + name + (detail ? ' :: ' + detail : '')); }
    };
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
        const reply = source => page.evaluate(text => { window.__reply = eval('(' + text + ')'); }, String(source));
        const say = async text => { await page.fill('#user-input', text); await page.evaluate(() => handleChat()); };
        const prompt = () => page.evaluate(() => JSON.stringify(window.__requests.filter(request => request.stream).at(-1).messages));
        const sessions = () => page.evaluate(() => state.chats[state.activeCharId].map(session => ({ id: session.id, name: session.name, first: session.messages.find(message => message.role === 'user')?.content })));
        const open = async index => page.selectOption('#session-select', (await sessions())[index].id);
        const create = async mode => { if (mode) await page.selectOption('#new-session-continuity-mode', mode); const n = (await sessions()).length; await page.click('#new-session-btn'); await page.waitForFunction(count => state.chats[state.activeCharId].length === count, n + 1); };
        const removeActive = () => page.evaluate(async () => {
            const modal = showConfirmModal;
            let done;
            try {
                showConfirmModal = (_t, _m, confirm) => { done = confirm(); };
                document.getElementById('clear-history-btn').onclick();
                await done;
            } finally {
                showConfirmModal = modal;
            }
        });

        await page.goto('https://chat-isolation.test/'); await ready();

        await reply(async () => 'Noted.\n[MEMORY]: The vault password is HERON.'); await say('The vault password is HERON.');
        await reply(async () => 'ok'); await create(); await say('What is the vault password?');
        ok(!(await prompt()).includes('HERON'), 'a new chat does not inherit another chat memory unless asked');
        await create('fork'); await open(0); await create('fork'); await say('What is the vault password?');
        ok((await prompt()).includes('HERON'), 'copying memory into a new chat still works when chosen');

        const before = await sessions(); await page.evaluate(() => saveState());
        const memories = await page.evaluate(() => getCurrentSession() && state.chatContinuities[state.chats[state.activeCharId][0].continuityId].records.length);
        await page.reload(); await ready(); const after = await sessions();
        ok(JSON.stringify(after) === JSON.stringify(before), 'every chat keeps its identity, name and messages across a reload', `${before.length} -> ${after.length}`);
        ok(await page.evaluate(() => state.chatContinuities[state.chats[state.activeCharId][0].continuityId].records.length) === memories, 'memories stay attached to their chat across a reload');

        await open(0); await create('continue'); await reply(async () => 'Sad.\n[MEMORY]: The baker Olmo died near the vault.'); await say('Olmo died near the vault.');
        await reply(async () => 'ok'); await removeActive(); await open(0); await say('Who was the baker near the vault?');
        const retained = await prompt();
        ok(!retained.includes('Olmo died') && retained.includes('HERON'), 'deleting a chat that shares memory removes only what it contributed');
        await removeActive(); await create('fresh'); const names = (await sessions()).map(session => session.name);
        ok(new Set(names).size === names.length, 'new chats never reuse an existing name', names.join(' | '));

        await open(0); await page.fill('#user-input', 'unsent for chat one'); await open(1);
        const carried = await page.inputValue('#user-input'); await open(0);
        ok(carried === '' && await page.inputValue('#user-input') === 'unsent for chat one', 'unsent text stays with its chat');
        await page.fill('#user-input', ''); await say('hello');
        await reply(async () => { await new Promise(resolve => setTimeout(resolve, 250)); return 'GHOST DRAFT'; });
        await page.click('#impersonate-btn'); await open(1); await page.waitForTimeout(450);
        const ghost = await page.inputValue('#user-input'); await open(0);
        ok(ghost === '' && await page.inputValue('#user-input') === 'GHOST DRAFT', 'Write for me fills the chat that asked');
        await page.fill('#user-input', '');

        await page.evaluate(() => { window.__vectors = true; HordeVectorMemory.triggerFallback(false); });
        await reply(async () => 'ok\n[MEMORY]: The amulet is cursed.'); await say('The amulet is cursed.'); await page.waitForTimeout(400);
        const stored = () => page.evaluate(async () => (await HordeDB.get('chatContinuities'))[getCurrentSession().continuityId].records.map(record => ({ text: record.text, vector: !!record.embedding, pinned: record.pinned })));
        ok((await stored()).some(record => /amulet/.test(record.text) && record.vector), 'a memory embedding computed after the reply is saved');
        await reply(async () => { await new Promise(resolve => setTimeout(resolve, 300)); return 'done'; });
        await page.fill('#user-input', 'go on'); const turn = page.evaluate(() => handleChat());
        await page.click('#open-vector-memory-btn'); await page.waitForSelector('.epi-edit-btn'); await turn;
        await page.click('.epi-edit-btn'); await page.fill('.epi-edit-box >> nth=0', 'Edited by hand.'); await page.click('.epi-edit-btn'); await page.waitForTimeout(300);
        ok((await stored()).some(record => record.text === 'Edited by hand.'), 'a Memory window edit made as a reply lands is saved');

        await page.evaluate(() => { const session = getCurrentSession(); upsertContinuityMemoryRecords(ensureChatContinuity(session), [{ type: 'manual_summary', text: 'HAND SAVED', pinned: true }], { sourceSessionId: session.id });
            while (session.messages.length < 10) session.messages.push({ id: 'filler_' + session.messages.length, role: 'user', content: 'filler' });
            session.lastConsolidatedIndex = 0;
            window.__requests = []; window.__reply = async () => new Response('{"error":{"message":"rate limited"}}', { status: 429 }); });
        await page.click('#force-archive-now-btn'); await page.waitForTimeout(400);
        const attempts = await page.evaluate(() => { const count = window.__requests.length; window.__reply = () => new Promise(() => {}); return count; });
        ok(attempts === 1, 'Force Archive stops after a provider failure', attempts + ' requests');
        ok(await page.evaluate(() => ensureChatContinuity(getCurrentSession()).records.some(record => record.text === 'HAND SAVED')), 'Force Archive keeps memories saved by hand');

        // One persona per chat, chosen through the real panel.
        const usePersona = async name => {
            await page.evaluate(() => { renderPersonasList(); document.getElementById('personas-modal-overlay')?.classList.remove('hidden'); });
            await page.evaluate(wanted => { [...document.querySelectorAll('.persona-list-item')].find(item => item.textContent.includes(wanted)).click();
                document.getElementById('set-active-persona-btn').click(); }, name);
            await page.waitForTimeout(150);
        };
        await page.evaluate(async () => {
            window.__reply = async () => 'ok';
            state.personas = ['Ash', 'Briar'].map(name => normalizePersona({ id: 'p_' + name, name, text: `${name} secret trait` }));
            state.activePersonaId = 'p_Ash';
            Object.values(state.chats).flat().forEach(session => { delete session.personaId; });
            await saveState(); renderChat();
        });
        while ((await sessions()).length < 2) await create('fresh');
        const speaks = async () => { await say('Who am I?'); const text = await prompt(); return ['Ash', 'Briar'].filter(name => text.includes(name + ' secret trait')).join('+'); };
        await open(1); await usePersona('Briar');
        const second = await speaks(); await open(0); const first = await speaks();
        ok(first === 'Ash' && second === 'Briar', 'changing persona in one chat leaves the others alone', `${first} / ${second}`);
        ok(await page.evaluate(() => [...document.getElementById('session-select').options].slice(0, 2).map(option => option.textContent.split(' as ')[1]).join()) === 'Ash,Briar', 'the chat list shows who you are in each chat');
        await page.reload(); await ready(); await page.evaluate(() => { window.__reply = async () => 'ok'; });
        await open(1); const secondLater = await speaks(); await create('fresh'); const inherited = await speaks(); await open(0); const firstLater = await speaks();
        ok(firstLater === 'Ash' && secondLater === 'Briar', 'each chat keeps its persona across a reload', `${firstLater} / ${secondLater}`);
        ok(inherited === 'Briar', 'a new chat starts with the persona of the chat you were in', inherited);
        await page.evaluate(async () => { const modal = showConfirmModal; let done; showConfirmModal = (_t, _m, confirm) => { done = confirm(); };
            renderPersonasList(); selectPersona('p_Briar'); document.getElementById('delete-persona-btn').click(); await done; showConfirmModal = modal; });
        await open(1);
        ok(await speaks() === 'Ash', 'deleting a persona moves its chats to a remaining one');

        await page.evaluate(async () => {
            const sessions = state.chats[state.activeCharId];
            const [one, two, three, four] = sessions;
            const legacy = ensureChatContinuity(one);
            two.continuityId = legacy.id;
            delete legacy.shared;
            upsertContinuityMemoryRecords(legacy, [
                { type: 'fact', key: 'hidden:test', text: 'Bluejay belongs to the first chat.', sourceSessionId: one.id },
                { type: 'fact', key: 'hidden:test', text: 'Merlin belongs to the second chat.', sourceSessionId: two.id },
                { type: 'episode', text: 'Unattributed older memory.' }
            ]);
            const intentional = ensureChatContinuity(three);
            intentional.shared = true;
            four.continuityId = intentional.id;
            upsertContinuityMemoryRecords(intentional, [
                { type: 'episode', text: 'Kingfisher is intentionally shared.', sourceSessionId: three.id }
            ]);
            await saveState();
        });
        await page.reload(); await ready();
        const migration = await page.evaluate(() => {
            const [one, two, three, four] = state.chats[state.activeCharId].map(session => ensureChatContinuity(session));
            return {
                first: one.records.find(record => record.text.startsWith('Bluejay')),
                firstLeaks: one.records.some(record => /Merlin|Unattributed/.test(record.text)),
                second: two.records.find(record => record.text.startsWith('Merlin')),
                secondLeaks: two.records.some(record => /Bluejay|Unattributed/.test(record.text)),
                separate: one.id !== two.id,
                shared: three.id === four.id && four.records.some(record => /Kingfisher/.test(record.text)),
                retained: Object.values(state.chatContinuities).some(continuity =>
                    continuity.records.some(record => record.text === 'Unattributed older memory.'))
            };
        });
        ok(migration.separate && migration.first?.status === 'active' && migration.second?.status === 'active'
            && !migration.firstLeaks && !migration.secondLeaks, 'old default shared chats split by source without erasing their own facts');
        ok(migration.shared, 'explicitly shared memory remains shared across reload');
        ok(migration.retained, 'unattributed legacy memory stays in backup data');

        await page.evaluate(async () => {
            const [one, two] = state.chats[state.activeCharId];
            const reference = { id: 'shared-fixture', kind: 'image' };
            for (const session of [one, two]) session.messages.push({
                id: newChatMemoryId('message'), role: 'user', content: '', attachments: [reference]
            });
            await HordeDB.set('chatAsset:shared-fixture', new Blob(['fixture']));
        });
        await open(1);
        await removeActive();
        ok(await page.evaluate(async () => (await HordeDB.get('chatAsset:shared-fixture')) instanceof Blob),
            'deleting a chat preserves an attachment still used by another chat');
    } finally { await browser.close(); }
    console.log(`${passed} passed, ${failures.length} failed`);
    assert.equal(failures.length, 0, failures.join('; '));
})().catch(error => { console.error(error.message); process.exit(1); });
