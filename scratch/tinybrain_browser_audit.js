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
        await page.evaluate(()=>{
            const w = state.worlds.find(w=>w.id==='cedar_station'), s = getCurrentWorldSession();
            const testPeople = ['Kim','Lee','Pat'].map((name,i)=>({
                type:'npc',id:'stranger_fixture_'+i,name,persona:'Hidden courier',
                playerDescription:i===0?'A blue cap':''
            }));
            const oldCount = w.entities.length;
            for (const npc of testPeople) {
                w.entities.push(npc);
                s.entityStates[npc.id]={location:s.playerLocation};
            }
            try {
                renderWorldPlayState();
                const row = document.querySelector('#world-present-list');
                for (const label of ['The one in the blue cap','Stranger 1','Stranger 2'])
                    if (!row.textContent.includes(label)) throw Error('Missing public label '+label);
                if (/Hidden courier|Kim|Lee|Pat\b/.test(row.textContent)) throw Error('Private labels leaked');
                const input=document.getElementById('world-user-input');
                row.querySelector('[aria-label="Ask Stranger 1 for their name"]').click();
                if (!input.value.includes('Stranger 1')) throw Error('Missing introduction draft');
                input.value='Keep this draft';
                row.querySelector('[aria-label="Ask Stranger 2 for their name"]').click();
                if(input.value!=='Keep this draft') throw Error('Lost draft');
                input.value='';
                const scene=history=>HordeWorldPlayerView.scene(w,{...s,history}).people.find(p=>p.id===testPeople[1].id);
                const intro={role:'dm',speechAttributions:[{speaker:testPeople[1].id,statement:'I’m Lee.',listeners:['player']}]};
                if (scene([intro]).name!=='Lee'||scene([]).knownName) throw Error('Unreliable introduction');
            } finally {
                w.entities.length=oldCount;
                for(const npc of testPeople) delete s.entityStates[npc.id];
                renderWorldPlayState();
            }
        });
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
        await page.evaluate(() => HordeLabsUI.open());
        await page.locator('#tb3-recommended').click();
        assert(await page.locator('#labs-enabled').isChecked());
        assert(await page.locator('#tb3-world').isChecked());
        assert.equal(await page.locator('#tb3-policy').inputValue(),'assist');
        await page.locator('#labs-save-btn').click();
        await page.waitForFunction(()=>HordeTinyBrain3.enabled('world'));
        await enabled('review');
        assert.equal(loads, 0);
        await page.evaluate(() => {
            const world = state.worlds.find(w=>w.id==='cedar_station');
            world.actionRules = { unified:true, minutes:1 };
            const s = getCurrentWorldSession();
            world.gameRules.modules.equipment = true;
            world.gameRules.modules.inventory = true;
            s.outfit = 'blue shirt, jeans and boots';
            s.inventory.push({ id:'fixture_shirt', name:'Blue Shirt', slot:'body', equipped:true });
            s.equipment = { ...s.equipment, body:'fixture_shirt' };
            world.locations.find(l=>l.id==='cs_platform').name = 'Bedroom';
            const yard = world.locations.find(l=>l.id==='cs_lobby');
            Object.assign(yard,{name:'Front Yard',mapType:'outdoor'});
            const exit = world.locations.find(l=>l.id==='cs_platform').exits.find(e=>e.targetLocationId===yard.id);
            Object.assign(exit,{direction:'out',text:'outside to the Front Yard'});
            renderWorldPlayState();
        });
        const send = async text => {
            await page.fill('#world-user-input',text);
            await page.click('#world-send-btn');
            await page.waitForFunction(() => !HordeTinyBrain3.snapshot().pending && !worldMutationInProgress && !worldTurnInProgress);
        };
        const current = () => page.evaluate(() => {
            const s = getCurrentWorldSession();
            return [s.playerLocation, s.outfit, s.equipment.body, s.inventory.find(i=>i.id==='fixture_shirt')?.equipped];
        });
        const apply = async () => {
            await page.locator('#world-brain-review button').first().click();
            await page.waitForFunction(() => !worldMutationInProgress);
        };
        const original = ['cs_platform','blue shirt, jeans and boots','fixture_shirt',true];
        const removed = ['cs_platform','jeans, boots',null,false];
        assert.deepEqual(await current(),original);
        await send('I take off my shirt.');
        assert.deepEqual(await current(),original);
        assert.equal(loads,1);
        assert.match(await page.locator('#world-brain-review').textContent(), /Take off Blue Shirt/i);
        await page.fill('#world-user-input','I keep it on.');
        assert(!await page.locator('#world-brain-review').isVisible());
        await send('I take off my shirt.');
        await apply();
        assert.deepEqual(await current(),removed);
        assert.equal(await page.locator('#world-outfit-content').innerText(),'jeans, boots');
        assert.equal(await page.evaluate(()=>getCurrentWorldSession().turnEvents.at(-1).type),'outfit');
        await page.locator('[data-world-status-tab="inventory"]').click();
        const gear = page.locator('.inv-chip').filter({hasText:'Blue Shirt'}).locator('.inv-chip-equip');
        await gear.click();
        await page.locator('[data-world-status-tab="now"]').click();
        await page.waitForFunction(()=>!worldMutationInProgress);
        assert.deepEqual(await current(), ['cs_platform','jeans, boots, Blue Shirt','fixture_shirt',true]);
        await enabled('assist');
        await send('I put on a coat.');
        const review = page.locator('#world-brain-review');
        assert.match(await review.innerText(), /one available garment/);
        assert.equal(await review.locator('button').count(),2);
        await review.getByRole('button',{name:'Edit',exact:true}).click();
        await send('I wander into the bedroom.');
        assert.match(await review.innerText(), /single exit/);
        await review.getByRole('button',{name:'Edit',exact:true}).click();
        assert.deepEqual(await current(), ['cs_platform','jeans, boots, Blue Shirt','fixture_shirt',true]);
        // Two rapid submissions and an edit in flight must not cause even
        // one stale commit or silently submit the new prose to the provider.
        await page.evaluate(async () => {
            const input = document.getElementById('world-user-input');
            input.value = 'I pull my shirt off.';
            const one = executeWorldTurn(), two = executeWorldTurn();
            input.value = 'Hold on.';
            await Promise.all([one,two]);
        });
        assert.deepEqual(await current(), ['cs_platform','jeans, boots, Blue Shirt','fixture_shirt',true]);
        assert.equal(await page.inputValue('#world-user-input'),'Hold on.');
        await send('I pull my shirt off.');
        assert.deepEqual(await current(), removed);
        const requests = [];
        await page.route('**/chat/completions', async route => {
            requests.push(route.request().postDataJSON());
            if (requests.length===1) return route.fulfill({status:200,json:{choices:[{
                message:{role:'assistant',content:'You are still in the bedroom. The wardrobe rattles in the wind.'},finish_reason:'stop'
            }]}});
            if (requests.length===2) return route.fulfill({status:200,json:{choices:[{
                message:{role:'assistant',content:'The shirt settles across your shoulders. The clerk opens the Key Drawer.'},finish_reason:'stop'
            }]}});
            if (requests.at(-1).messages?.[1]?.content.includes('Landing')) return route.fulfill({status:200,json:{choices:[{
                message:{role:'assistant',content:'A strip of daylight cuts across the top stair.'},finish_reason:'stop'
            }]}});
            return route.fulfill({status:503, body:'offline'});
        });
        await page.evaluate(() => {
            Object.assign(state.globalSettings,{ apiProvider:'openrouter',defaultModel:'mock-model',rememberApiKey:false });
            state.apiKey = 'isolated-fixture';
            state.worlds.find(w=>w.id==='cedar_station').model = 'mock-model';
            getCurrentWorldSession().storyPrefs.narrateActions = true;
        });
        const checkNarration = async () => {
            await page.waitForFunction(()=>!document.querySelector('.world-room-impression[aria-busy="true"]'));
            const req = requests.at(-1);
            assert(req && !req.tools);
            return JSON.parse(req.messages[1].content);
        };
        await send('I step outside into the front yard.');
        const scene = await checkNarration();
        assert.equal(scene.place,'Front Yard');
        assert(!await page.locator('#world-messages-container').getByText(/still in the bedroom/).count());
        assert.equal(scene.currentOutfit,'jeans, boots');
        assert.equal((await current())[0], 'cs_lobby');
        assert.equal(await page.locator('#world-loc-name').innerText(), 'Front Yard');
        assert.equal(await page.locator('#world-mobile-loc-name').textContent(), 'Front Yard');
        await send('I put my shirt back on.');
        const clothing = await checkNarration();
        assert.equal(clothing.currentOutfit,'jeans, boots, Blue Shirt');
        assert.deepEqual(Object.keys(clothing).sort(),['clothingResult','currentOutfit','request']);
        assert.equal(clothing.request,'You put on your Blue Shirt.');
        const impression = await page.locator('#world-messages-container .world-room-impression').last().textContent();
        assert.equal(impression,'The shirt settles across your shoulders.');
        assert.deepEqual(await current(),['cs_lobby','jeans, boots, Blue Shirt','fixture_shirt',true]);
        await send('I take off my boots.');
        assert.equal((await checkNarration()).currentOutfit,'jeans, Blue Shirt');
        assert.deepEqual(await page.evaluate(()=>getCurrentWorldSession().removedGarments),['boots']);
        await send('I put on my boots.');
        await checkNarration();
        assert.deepEqual(await page.evaluate(()=>getCurrentWorldSession().removedGarments),[]);
        await send('I go up to the Landing.');
        assert.equal((await checkNarration()).place, 'Landing');
        const room = page.locator('#world-messages-container .world-room-details').last();
        const light = page.getByText('A strip of daylight cuts across the top stair.',{exact:true});
        for (let i=0; i<2; i++) {
            if (i) await page.evaluate(()=>renderWorldPlayState());
            assert(await light.isVisible());
            assert.equal(await room.locator('summary').innerText(), 'Landing · Room details');
            if (!await room.evaluate(node=>node.open)) await room.locator('summary').click();
            assert.match(await room.locator('.msg-text').innerText(),/You move to Landing\./);
            assert(!await page.evaluate(()=>JSON.stringify(getCurrentWorldSession().history).includes('cuts across the top stair')));
        }
        const final = await current();
        const notes = await page.evaluate(()=>HordeTinyBrain3.snapshot());
        assert(!JSON.stringify(notes).includes('shirt') && !JSON.stringify(notes).includes('yard'));
        assert(notes.records.some(r=>r.label==='travel' && r.outcome==='applied'));
        await page.reload();
        await page.waitForFunction(()=>state.worldInstances.cedar_station?.sessions.length);
        assert.deepEqual(await page.evaluate(()=>{
            const s = state.worldInstances.cedar_station.sessions[0];
            return [s.playerLocation,s.outfit,s.equipment.body,s.inventory.find(i=>i.id==='fixture_shirt').equipped];
        }), final);
        assert.equal(await page.evaluate(()=>HordeTinyBrain3.snapshot().policy),'assist');
        assert.equal(await page.evaluate(()=>HordeTinyBrain3.snapshot().records.length),0);
        const otherModes = await page.evaluate(async () => {
            const before = HordeLabs.currentConfig();
            if (HordeTinyBrain3.enabled('chat')) throw Error('Unexpected opt-in');
            HordeLabs.configure({...before, tinyBrain3:{...before.tinyBrain3,chat:true,help:true,editor:true,human:true}});
            const prompts = [['chat','Remember my favorite is tea.'],['human','Send a photo of your room'],
                ['help','Open the manual'],['editor','Add a new room called the Loggia.']];
            for (const [mode,text] of prompts) HordeTinyBrain3.observe(mode,text);
            const results = await new Promise(resolve => {
                const check = () => {
                    if (!HordeTinyBrain3.snapshot().pending) resolve(HordeTinyBrain3.snapshot().records);
                    else setTimeout(check,15);
                };
                check();
            });
            HordeLabs.configure(before);
            return results;
        });
        assert.deepEqual(otherModes.map(r=>r.label).sort(),['location','manual','photo','remember']);
        assert(!JSON.stringify(otherModes).includes('Loggia'));
        await page.route('**/tinybrain/model.bin*', route=>route.fulfill({status:200,body:'corrupt'}));
        const offline = await page.evaluate(async () => {
            const result = await HordeTinyBrain3.read('world','I take off my shirt.');
            return [result,HordeTinyBrain3.snapshot().status];
        });
        assert.deepEqual(offline,[null,'unavailable']);
        assert.deepEqual(errors, []);
        assert.equal(modelCalls,0);
        console.log('PASS TinyBrain 3 review, Assist, outfit, equipment, travel, narrator context, outage and reload');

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
