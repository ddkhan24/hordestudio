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
    const directory = mkdtempSync(join(tmpdir(), 'horde-tb3-audit-'));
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
        page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
        await page.route('**/*', route => {
            if (route.request().url().includes('/chat/completions')) {
                modelCalls++;
                return route.fulfill({ status: 503, body: 'fixture' });
            }
            return route.request().url().startsWith(base + '/') ? route.continue() : route.abort();
        });
        await page.goto(base);
        await page.waitForFunction(() => !!companionAgencyTimer && state.worlds.some(world => world.id === 'cedar_station'));
        await page.evaluate(() => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            state.globalSettings.companionAgencyPaused = true;
            hideGlobalSettings();
        });
        await page.locator('#nav-worlds-btn').click();
        await page.locator('#world-grid .char-card').filter({ hasText: 'Cedar Station' }).getByRole('button', { name: /Enter World/ }).click();
        await page.locator('#sz-begin-btn').click();
        await page.waitForFunction(() => getCurrentWorldSession()?.setupComplete
            && getCurrentWorldSession().history.some(entry => entry.role === 'dm')
            && !worldTurnInProgress && !worldMutationInProgress);

        const enabled = async policy => {
            await page.evaluate(() => HordeLabsUI.open());
            await page.locator('input[name="labs-runtime"][value="tinybrain3"]').check({force:true});
            await page.locator('#labs-enabled').check({force:true});
            await page.locator('#tb3-policy').selectOption(policy);
            await page.locator('#labs-save-btn').click();
            await page.waitForFunction(p => HordeTinyBrain3.snapshot().policy === p, policy);
        };
        let loads = 0;
        page.on('request', req => { if (req.url().includes('tinybrain/model.bin')) loads++; });
        assert.equal(await page.evaluate(() => HordeTinyBrain3.snapshot().status), 'idle');
        assert.equal(await page.evaluate(() => HordeTinyBrain3.snapshot().policy), 'assist');
        assert.equal(await page.evaluate(() => HordeTinyBrain3.enabled('chat')), false);
        await page.locator('#world-brain-mode').click();
        assert.equal(await page.locator('#tb3-policy').inputValue(),'assist');
        await page.locator('#labs-enabled').uncheck({force:true});
        await page.locator('#labs-save-btn').click();
        await page.waitForFunction(() => HordeTinyBrain3.snapshot().status === 'off');
        assert.match(await page.locator('#world-brain-mode').innerText(), /off/i);
        await enabled('review');
        await page.evaluate(async () => {
            const s = getCurrentWorldSession();
            const w = state.worlds.find(w=>w.id==='cedar_station');
            Object.assign(w,{actionRules:{unified:true,minutes:1}});
            w.gameRules.modules.quests = true;
            s.quests = [{ id:'find_mug',title:'Find the mug',status:'active',
                objectives:[{type:'inventory',target:'Blue Mug',required:1}],
                rewards:{items:['Collector pin']} }];
            normalizeQuestState(w,s);
            s.outfit='white shirt, jeans and boots';
            s.storyPrefs={...s.storyPrefs,narrateActions:false};
            await saveWorldsState({worldId:w.id});
            window.originalSave=saveWorldsState;
            window.saves=0;
            window.saveWorldsState = async (...args)=>{
                window.saves++;
                if (window.failSave) throw Error('Fixture storage unavailable');
                return window.originalSave(...args);
            };
            window.inspectState = () => {
                const s = getCurrentWorldSession();
                const w = state.worlds.find(w=>w.id==='cedar_station');
                return JSON.parse(JSON.stringify({
                    at:s.playerLocation, minute:getWorldTimeData(w,s).currentTotalMinutes,
                    turn:s.turnCount,version:s.worldStateVersion,
                    outfit:s.outfit,removed:s.removedGarments||[],equipment:s.equipment,inv:s.inventory,
                    exits:s.unlockedExits,quests:s.quests,entities:s.entityStates,
                    events:s.turnEvents,receipts:s.worldTurnReceipts,log:s.history.map(m=>[m.id,m.text]),
                    dynamic:w.entities.filter(e=>e.sessionOrigin===s.id).map(e=>e.id)
                }));
            };
        });
        const input = page.locator('#world-user-input');
        const review = page.locator('#world-brain-review');
        const stateOf = () => page.evaluate(()=>window.inspectState());
        const send = async text => {
            await input.fill(text);
            await page.click('#world-send-btn');
            await page.waitForFunction(()=>!worldMutationInProgress && !worldTurnInProgress
                && !HordeTinyBrain3.snapshot().pending && !document.querySelector('#world-user-input[aria-busy="true"]'));
            return page.evaluate(()=>HordeTinyBrain3.snapshot().records[0]);
        };
        const initial = await stateOf();
        const first = 'I take off my shirt and walk into the Lobby.';
        const temporal=await page.evaluate(()=>{
            const parse=text=>HordeWorldActionBinding.commandText(text,{routes:[{target:{name:'Lobby'}}]});
            return [parse('I take off my shirt after I walk into the Lobby.'),
                parse('I take off my shirt before I walk into the Lobby.'),
                parse('I take off my shirt after I walk into the Lobby or the Yard.')];
        });
        assert.deepEqual(temporal,['I walk into the Lobby and take off my shirt.',first,
            'I take off my shirt after I walk into the Lobby or the Yard.']);
        assert.equal((await send(first)).outcome,'review');
        assert.match(await review.innerText(),/Try 2 steps/);
        assert.deepEqual(await stateOf(),initial);
        await input.fill('I changed my mind.');
        assert(!await review.isVisible());
        await enabled('assist');
        for (const text of ['I head to the Lobby or the Service Yard.','I go east to the Lobby.',
            'I head there.', 'I go to the Lobby and then change my mind.',
            'I hit the stairs going up, or down if someone calls.',
            'I take off my shirt, enter the Lobby, go upstairs, then look around.']) {
            await send(text);
            assert(await review.isVisible(),text);
            assert.deepEqual(await stateOf(),initial,text);
        }
        const late = await page.evaluate(async text=>{
            const input=document.querySelector('#world-user-input');
            input.value=text;
            const turn=executeWorldTurn();
            input.value='Wait.';
            input.dispatchEvent(new Event('input'));
            // Re-typing the same words still cancels the earlier request.
            input.value=text;
            input.dispatchEvent(new Event('input'));
            return (await turn)?.reason;
        },first);
        assert.equal(late,'stale_timeline');
        assert.deepEqual(await stateOf(),initial);
        await page.evaluate(()=>{window.failSave=true;});
        assert.equal((await send(first)).outcome,'blocked');
        assert.equal(await page.evaluate(()=>window.saves),1);
        assert.match(await review.innerText(), /No steps were saved/);
        assert.deepEqual(await stateOf(),initial);
        assert.equal(await input.inputValue(),first);
        await page.evaluate(()=>{window.failSave=false;});
        const both = await page.evaluate(async text=>{
            document.querySelector('#world-user-input').value=text;
            const [a,b]=await Promise.all([executeWorldTurn(),executeWorldTurn()]);
            return [a?.steps,b?.reason];
        },first);
        assert.deepEqual(both,[2,'busy']);
        assert.equal(await page.evaluate(()=>window.saves),2);
        const entered=await stateOf();
        assert.equal(entered.at,'cs_lobby');
        assert.equal(entered.minute,initial.minute+3);
        assert.deepEqual(entered.removed,['white shirt']);
        assert.equal(entered.log.length,initial.log.length+2);
        assert.equal(await input.inputValue(),'');
        // Step one can pick the mug up. The real cabinet is closed for step two.
        await send('I take the blue mug and put it in the cabinet.');
        assert.match(await review.innerText(),/Step 2 of 2/);
        assert.deepEqual(await stateOf(),entered);
        assert.equal(await page.evaluate(()=>window.saves),2);
        await page.evaluate(()=>{window.failSave=true;});
        const place='I pick up the blue mug and put it on the worktable.';
        assert.equal((await send(place)).outcome,'blocked');
        assert.deepEqual(await stateOf(),entered);
        const notices = page.locator('#toast-container');
        assert.doesNotMatch(await notices.innerText(), /Quest completed|Quest rewards/);
        await page.evaluate(()=>{window.failSave=false;});
        assert.equal((await send(place)).outcome,'applied');
        const onTable=await stateOf();
        assert.equal(onTable.quests[0].status,'completed');
        assert.equal(onTable.inv.filter(i=>(i.name || i)==='Collector pin').length,1);
        assert.match(await notices.innerText(), /Quest completed/);
        assert.match(await notices.innerText(), /Quest rewards/);
        assert.equal(onTable.entities.cs_mug.anchorId,'cs_table');
        assert.equal(onTable.inv.filter(i=>i.id==='cs_mug').length,0);
        assert.equal(onTable.minute,entered.minute+2);
        assert.equal(await page.evaluate(()=>window.saves),4);
        const travel='I take the stairs up then step into the Studio.';
        assert.equal((await send(travel)).outcome,'applied');
        const studio=await stateOf();
        assert.equal(studio.at,'cs_studio');
        assert.equal(studio.log.length,onTable.log.length+2);
        assert.equal(studio.entities.cs_mug.anchorId,'cs_table');
        assert.equal(await page.locator('#world-loc-name').innerText(),'Studio');
        assert.equal(await page.locator('#world-mobile-loc-name').textContent(),'Studio');
        assert.equal(await page.evaluate(()=>window.saves),5);
        assert.equal(loads,2);
        assert.equal(modelCalls,0);
        await page.reload();
        await page.waitForFunction(()=>state.worldInstances.cedar_station?.sessions.length);
        const reloaded = await page.evaluate(()=>{
            const s=state.worldInstances.cedar_station.sessions[0];
            return [s.playerLocation,s.outfit,s.entityStates.cs_mug.anchorId,s.history.length,s.turnCount,s.worldStateVersion];
        });
        assert.deepEqual(reloaded,[studio.at,studio.outfit,'cs_table',studio.log.length,studio.turn,studio.version]);
        assert.deepEqual(errors,[]);
        console.log('PASS automatic sequences, target conflict, draft cancellation, rollback, bounded saves, time and reload');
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
