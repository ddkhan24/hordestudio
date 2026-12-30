'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('../../scratch/browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '../..');

(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'rollback.test') return route.abort();
            const target = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile())
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(target)] || 'application/octet-stream', body: fs.readFileSync(target) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://rollback.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        await page.evaluate(() => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            document.getElementById('modal-overlay').classList.add('hidden');
            document.getElementById('create-new-world-btn').click();
        });
        await page.locator('.world-studio-tab[data-tab="w-basics"]').click();
        await page.locator('#w-studio-name').fill('Rollback Browser Fixture');
        await page.locator('.world-studio-tab[data-tab="w-entities"]').click();
        await page.locator('#add-entity-btn').click();
        await page.locator('#world-record-body .ent-name').fill('Mara');
        const worldId = await page.evaluate(async () => { await saveWorld(); return state.editingWorld.id; });
        const baseline = await page.evaluate(async id => {
            enterWorld(id);
            document.getElementById('world-record-overlay').classList.add('hidden');
            document.getElementById('world-session-zero-overlay').classList.add('hidden');
            const world = state.worlds.find(item => item.id === id);
            const sess = getCurrentWorldSession();
            sess.setupComplete = true;
            const before = captureWorldTurnState(world, sess);
            addWorldMessage('user', 'Move together', { deferPersist: true }, sess, world);
            sess.playerLocation = 'room-b';
            sess.worldStateVersion += 1;
            sess.entityStates[world.entities.find(item => item.name === 'Mara').id].location = 'room-b';
            sess.objectStates ||= {}; sess.objectStates.gate = { locked: false };
            addWorldMessage('dm', 'Mara and you enter room B.', { turnSnapshot: before,
                debugTurnId: 'fixture-turn', deferPersist: true }, sess, world);
            await saveWorldsState({ worldId: id });
            renderWorldPlayState();
            return { session: before.session, world: before.world, sessionId: sess.id };
        }, worldId);
        const dm = page.locator('#world-messages-container .msg-dm').last();
        await dm.locator('.msg-edit-btn').click();
        await dm.locator('.msg-cancel-edit-btn').click();
        await dm.locator('.msg-edit-btn').click();
        await dm.locator('.msg-edit-btn').click();
        assert.equal(await page.evaluate(() => getCurrentWorldSession().playerLocation), 'room-b');
        await dm.locator('.msg-del-btn').click();
        await page.locator('#confirm-ok-btn').click();
        // The in-memory rollback precedes asynchronous persistence and rendering.
        await page.waitForFunction(() => getCurrentWorldSession().history.length === 0
            && !document.querySelector('#world-messages-container .msg[data-world-message-id]'));
        const actual = await page.evaluate(() => {
            const world = state.worlds.find(item => item.id === state.activeWorldId);
            const sess = getCurrentWorldSession();
            return { snapshot: captureWorldTurnState(world, sess), history: sess.history.map(m => m.id),
                visible: document.querySelectorAll('#world-messages-container .msg[data-world-message-id]').length,
                audits: sess.rollbackAudits, debug: worldTurnDebugRows(world, sess).filter(r => r.rollbackAudit).length };
        });
        assert.deepEqual(actual.snapshot.session, baseline.session);
        assert.deepEqual(actual.snapshot.world, baseline.world);
        assert.deepEqual(actual.history, []);
        assert.equal(actual.visible, 0);
        assert.equal(actual.debug, 1);
        assert.deepEqual(errors, []);
        await page.reload();
        await page.waitForFunction(id => state.worldInstances?.[id]?.sessions?.length, worldId);
        const persisted = await page.evaluate(({ id, sessionId }) => {
            const world = state.worlds.find(item => item.id === id);
            const sess = state.worldInstances[id].sessions.find(item => item.id === sessionId);
            return { snapshot: captureWorldTurnState(world, sess), history: sess.history.length,
                audits: sess.rollbackAudits?.length || 0 };
        }, { id: worldId, sessionId: baseline.sessionId });
        assert.deepEqual(persisted.snapshot.session, baseline.session);
        assert.deepEqual(persisted.snapshot.world, baseline.world);
        assert.equal(persisted.history, 0);
        assert.equal(persisted.audits, 1);
        console.log(JSON.stringify({ worldId, sessionId: baseline.sessionId, rollback: actual.audits[0], errors }));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
