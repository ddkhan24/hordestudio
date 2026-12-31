'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const fixtureServer = `
from pathlib import Path
import horde_mcp_bridge as bridge
from http.server import ThreadingHTTPServer
from living_world_storage import LivingWorldStore

bridge.LIVING_WORLD_STORE = LivingWorldStore(Path(bridge.CONFIG_DIR) / 'worlds')
server = ThreadingHTTPServer(('127.0.0.1', 0), bridge.BridgeHandler)
print(server.server_port, flush=True)
server.serve_forever()
`;

(async () => {
    const directory = mkdtempSync(join(tmpdir(), 'horde-social-audit-'));
    const server = spawn(process.env.HORDE_PYTHON_EXECUTABLE || 'python3', ['-c', fixtureServer], {
        cwd: resolve(__dirname, '..'), env: { ...process.env, HORDE_CONFIG_DIR: directory },
        stdio: ['ignore', 'pipe', 'inherit']
    });
    let browser;
    try {
        const port = await new Promise((accept, reject) => {
            server.stdout.once('data', chunk => accept(Number(String(chunk).trim())));
            server.once('error', reject);
            server.once('exit', code => reject(Error('fixture bridge exited: ' + code)));
        });
        browser = await chromium.launch(launchOptions);
        const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
        page.setDefaultTimeout(12000);
        const base = 'http://127.0.0.1:' + port;
        const errors = [];
        let modelCalls = 0;
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('resource')) console.error(msg.text().slice(0, 250)); });
        await page.route('**/*', route => {
            if (route.request().url().includes('/chat/completions')) {
                const messages = route.request().postDataJSON()?.messages;
                // Other features may start background work on a fresh profile.
                if (!messages?.[0]?.content?.startsWith('Plan a small batch of ordinary supporting-person')) modelCalls++;
                return route.fulfill({ status: 503, body: 'fixture' });
            }
            return route.request().url().startsWith(base + '/') ? route.continue() : route.abort();
        });
        async function boot(id, initial) {
            await page.goto(base);
            await page.waitForFunction(() => !!companionAgencyTimer && state.worlds.some(w => w.id === 'linnet_reach'));
            await page.evaluate(({id,initial}) => {
                clearInterval(companionAgencyTimer);
                clearInterval(companionAlwaysOnTimer);
                state.globalSettings.companionAgencyPaused = true;
                hideGlobalSettings();
                state.activeWorldId = id;
                const w = state.worlds.find(w => w.id === id);
                if (initial) state.worldInstances[id] = { sessions: [], activeSessionId: null };
                const s = prepareCurrentWorldSession();
                if (initial) {
                    s.setupComplete = true;
                    s.playerLocation = w.socialRules.disputes[0].room;
                }
                switchView('worldPlay');
                renderWorldPlayState();
            }, { id,initial });
        }
        const snapshot = () => page.evaluate(() => {
            const w = state.worlds.find(w => w.id === state.activeWorldId);
            const s = getCurrentWorldSession(), d = w.socialRules.disputes[0];
            const index = HordeRpgSimulation.ledger(w, s);
            const key = d.bids.map(b => b.id).sort().join('|');
            const view = HordeWorldPlayerView.scene(w,s);
            const cast = d.bids.map(b => {
                const a = s.entityStates[b.id];
                return { id:b.id, here:a.location, state:a.goalStatus, life:a.socialLife,
                    visible:view.people.find(n=>n.id===b.id)?.name };
            });
            const input = 'I ask ' + cast[0].visible + ', “What happened with the ' + index.items.get(d.itemId).name + '?”';
            const planned = HordeNpcSocial.question(w,s,input);
            return { minute:getWorldTimeData(w,s).currentTotalMinutes, cast, bond:s.npcRelationships[key],
                stands:d.bids.map(b=>b.stand),item:index.items.get(d.itemId), issues:index.issues, asked:planned?.steps[0].target_ids[0],
                feedback:document.querySelector('#world-room-action-feedback').innerText,
                last:s.history.at(-1)?.text?.slice(-300), total:Object.keys(s.npcRelationships).length };
        });
        async function send(text) {
            await page.locator('#world-user-input').fill(text);
            await page.locator('#world-send-btn').click();
            await page.waitForFunction(() => !worldTurnInProgress && !worldMutationInProgress);
            return snapshot();
        }
        await page.goto(base);
        await page.waitForFunction(() => !!companionAgencyTimer && state.worlds.some(w => w.id === 'linnet_reach'));
        const ids = await page.evaluate(()=>state.worlds.filter(w=>w.socialRules).map(w=>w.id));
        assert.equal(ids.length,8);
        for (const id of ids) {
            await boot(id,true);
            const before = await snapshot();
            assert(!before.cast.some(row => row.life),id);
            if (id === 'world_bellwether_2005') assert(before.total >= 120);
            const first = await send('wait 1 minute');
            assert.equal(first.minute,before.minute + 1,id);
            assert.notEqual(first.bond.score,before.bond.score,id);
            assert.equal(first.bond.label,before.bond.label,id);
            const winner = first.cast.findIndex(row => row.life?.plan?.type === 'collect');
            assert(winner >= 0,id + ' no physical plan');
            assert((first.last.match(/Got a minute/g)||[]).length <= 1,id);
            assert(first.last.includes(first.item.name), id + ' no local evidence');
            assert(!first.last.includes(first.bond.reason),id + ' private relationship disclosed');
            assert.equal(first.asked, first.cast[0].id);
            const questions = page.locator('#world-room-object-list button.world-social-question');
            assert.equal(await questions.count(),2,id);
            const compose = page.locator('#world-user-input');
            await questions.first().evaluate(button => button.click());
            assert((await compose.inputValue()).includes(first.item.name),id);
            assert.equal((await snapshot()).minute,first.minute);
            await compose.fill('keep this draft');
            await questions.last().evaluate(button => button.click());
            assert.equal(await compose.inputValue(),'keep this draft');
            const second = await send('wait 1 minute');
            assert.equal(second.item.ownerId,second.cast[winner].id,id);
            assert.equal(second.cast[winner].life.plan.type,'deliver');
            await boot(id,false);
            const pending = await snapshot();
            assert.deepEqual(pending.cast,second.cast,id + ' changed on reload');
            const last = await send('wait 1 minute');
            assert.equal(last.item.ownerId,'');
            assert.equal(last.item.anchorId,before.stands[winner],id);
            assert.equal(last.cast[winner].life.memories.at(-1).kind,'delivered');
            const peer = last.cast[1-winner].life;
            assert.equal(peer.memories.filter(m => m.itemId === before.item.id).length,1);
            if (id === 'world_policy_panic_bramble_pike') {
                assert.equal(peer.memories.at(-1).kind,'helped');
                assert.equal(peer.memories.at(-1).other,'npc_eli');
            }
            assert.deepEqual(last.issues,[]);
            await boot(id,false);
            const reload = await snapshot();
            for (const field of ['minute','bond','cast','item','issues','asked'])
                assert.deepEqual(reload[field],last[field],id + ' reload ' + field);
            console.log('PASS',id,'contest, distinct memories, physical custody, reload');
        }
        // Take the object before a claim is acted upon. The loser cannot
        // learn that the player did it without witnessing the actual pickup.
        const cedar = 'cedar_station';
        await boot(cedar,true);
        await send('wait 1 minute');
        const held = await send('take the canvas rain cover');
        assert.equal(held.item.ownerId,'player');
        const interrupted = await send('wait 1 minute');
        assert.equal(interrupted.item.ownerId,'player');
        assert.equal(interrupted.cast[0].life.lastFailure.reason,'unavailable');
        assert(!interrupted.cast[0].life.memories.some(m => m.kind === 'collected'));
        await boot(cedar,true);
        const setDoor = locked => page.evaluate(locked => {
            const w = state.worlds.find(w => w.id === state.activeWorldId);
            const s = getCurrentWorldSession();
            const exit = w.locations.find(l => l.id === 'cs_yard').exits[0];
            Object.assign(exit, { physicalDoor:true, doorId:'test_yard_gate', travelTime:2 });
            (s.unlockedExits ||= {}).test_yard_gate = locked ? 'locked' : 'open';
        },locked);
        await setDoor(false);
        for (let i = 0; i < 4; i++) await send('wait 1 minute');
        const walking = await send('wait 1 minute');
        assert.equal(walking.cast[1].life.plan.type,'seek_ally');
        assert.equal(walking.cast[1].here,null);
        assert.equal(walking.cast[1].life.visit.other,'cs_samira');
        await boot(cedar,false);
        assert.equal((await snapshot()).cast[1].here,null);
        await setDoor(true);
        const closed = await send('wait 1 minute');
        assert.equal(closed.cast[1].here,'cs_yard');
        assert(closed.cast[1].life.lastFailure);
        await boot(cedar,true);
        await setDoor(false);
        for (let i=0;i<9;i++) {
            const step = await send('wait 1 minute');
            if (i === 5) assert.equal(step.cast[1].here,'cs_platform');
            if (i === 7) assert.equal(step.cast[1].here,'cs_lobby');
        }
        const met = (await snapshot()).cast[1].life;
        assert(met.memories.some(m => m.kind === 'helped' && m.other === 'cs_samira'));
        await boot(cedar,false);
        assert.deepEqual((await snapshot()).cast[1].life,met);
        await boot(cedar,true);
        await page.evaluate(() => { getCurrentWorldSession().playerLocation = 'cs_platform'; renderWorldPlayState(); });
        const away = await send('wait 3 minutes');
        assert.equal(away.item.anchorId,away.stands[0]);
        assert(!away.last.includes('Canvas Rain Cover'));
        assert.equal(await page.locator('button.world-social-question').count(),0);
        await boot(cedar,true);
        await page.evaluate(() => { getCurrentWorldSession().playerLocation = 'cs_platform'; renderWorldPlayState(); });
        const walkingIn = await send('east');
        assert.equal(await page.evaluate(()=>getCurrentWorldSession().playerLocation),'cs_yard');
        assert.equal(walkingIn.cast[0].life.memories[0].kind,'contested');
        assert.equal(await page.locator('button.world-social-question').count(),0);
        console.log('PASS player intervention, private encounters, help, visits and travel interruption');
        assert.deepEqual(errors, []);
        assert.equal(modelCalls, 0);
    } finally {
        try { await browser?.close(); }
        finally {
            if (server.exitCode === null && server.signalCode === null && server.pid) {
                const exited = new Promise(accept => server.once('exit', accept));
                server.kill();
                await exited;
            }
            rmSync(directory, { recursive: true, force: true });
        }
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
