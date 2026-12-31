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
    const directory = mkdtempSync(join(tmpdir(), 'horde-interface-audit-'));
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
        const choose = mode => page.locator('input[name="theme-mode"][value="'+mode+'"]').check();
        const palette = () => page.evaluate(()=>document.documentElement.dataset.palette);
        const original = await palette();
        const open = () => page.locator('#customize-modal-btn').click();
        await open();
        await choose(original==='dark'?'light':'dark');
        assert.notEqual(await palette(),original);
        await page.keyboard.press('Escape');
        assert.equal(await palette(),original);
        await open();
        await choose('custom');
        await page.fill('#c-bg-text','#141527');
        await page.fill('#c-font-size','40');
        await page.click('#save-customize-btn');
        await page.locator('#customize-modal-overlay').waitFor({state:'hidden'});
        await page.reload();
        await page.waitForFunction(()=>!!companionAgencyTimer && state.theme.chatFontSize===40);
        assert.deepEqual(await page.evaluate(()=>[state.theme.mode,state.theme.appBg]),['custom','#141527']);
        await page.evaluate(()=>{
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            hideGlobalSettings();
        });
        await open();
        await choose('system');
        for(const colorScheme of ['dark','light']){
            await page.emulateMedia({colorScheme});
            await page.waitForFunction(mode=>document.documentElement.dataset.palette===mode,colorScheme);
        }
        await page.fill('#c-font-size','18');
        await page.click('#save-customize-btn');
        await page.locator('#customize-modal-overlay').waitFor({state:'hidden'});
        assert.equal(await page.evaluate(()=>state.theme.appBg),'#141527');
        await page.evaluate(async()=>{
            const sheets=new Set();
            for(const item of HordeStudioUI.places) {
                const tile=document.createElement('span');
                HordeStudioUI.paintPlace(tile,item);
                sheets.add(tile.dataset.placeSheet+' '+tile.style.getPropertyValue('--tile-x')+' '+tile.style.getPropertyValue('--tile-y'));
            }
            if (sheets.size!==54) throw Error('Missing location illustration');
            for(const name of ['places','places-2','places-3','travellers']){
                const image=new Image();
                image.src='ui/art/'+name+'.webp';
                await image.decode();
            }
            for(const [name,id] of [['School gym','gym'],['College dorm','dorm'],['Reading room','library'],
                ['Living room','lounge'],['Science classroom','science'],['University library','stacks']]) {
                if (HordeStudioUI.placeArt({name})?.id!==id) throw Error('Art mismatch in '+name);
            }
            if(HordeStudioUI.placeArt({name:'Bedroom',visuals:{illustration:'none'}}))throw Error('Illustration opt-out lost');
        });

        await page.locator('#nav-worlds-btn').click();
        await page.locator('#world-grid .char-card').filter({ hasText: 'Cedar Station' }).getByRole('button', { name: /Enter World/ }).click();
        await page.locator('#sz-begin-btn').click();
        await page.waitForFunction(() => getCurrentWorldSession()?.setupComplete
            && getCurrentWorldSession().history.some(entry => entry.role === 'dm')
            && !worldTurnInProgress && !worldMutationInProgress);

        const checkMap = await page.evaluate(()=>{
            const w=state.worlds.find(w=>w.id===state.activeWorldId);
            const s=getCurrentWorldSession();
            const here=w.locations.find(p=>p.id===s.playerLocation);
            const secret={id:'hidden_beach',name:'Hidden marsh',mapType:'outdoor',hidden:true,exits:[]};
            const passage={text:'Unknown',targetLocationId:secret.id,lockState:'locked',allowCheckUnlock:true};
            const copy={...w,locations:[{...here,exits:[passage]},secret]};
            if(worldManualCheckExitUnlock(copy,s,'pick a locked door')) throw Error('Secret door was a candidate');
            w.locations.push(secret);
            here.exits.push(passage);
            w.gameRules.modules.checks=w.gameRules.modules.inventory=w.gameRules.modules.quests=true;
            w.hudConfig.showInventory=w.hudConfig.showQuests=true;
            w.gameRules.dice={sides:6,defaultDifficulty:4,modifierMode:'none',criticals:true,visibility:'visible'};
            s.inventory=Array.from({length:9},(_,i)=>({id:'test_'+i,name:'Compass '+i,quantity:1}));
            s.quests=[{id:'test_goal',title:'Inspect the landing',status:'active',objectives:[]}];
            const snapshot=JSON.stringify(s);
            renderWorldPlayState();
            if (JSON.stringify(s)!==snapshot) throw Error('Map rendering modified session');
            return [s.playerLocation,document.getElementById('world-nearby-map').innerHTML];
        });
        assert(!checkMap[1].includes('Hidden marsh'));
        assert.equal(await page.locator('#world-nearby-map [data-you]').count(),1);
        await page.click('#world-nearby-map');
        await page.locator('#map-modal').waitFor();
        assert(!await page.locator('#map-container').innerText().then(t=>t.includes('Hidden marsh')));
        await page.click('#close-map-modal');
        assert(await page.locator('#world-nearby-map').evaluate(b=>document.activeElement===b));
        await page.fill('#world-user-input','An unfinished thought');
        await page.click('#world-objective');
        assert.equal(await page.getAttribute('#world-status-panel','data-tab'),'threads');
        await page.click('[data-world-status-tab="inventory"]');
        await page.fill('#world-item-search','Compass 7');
        assert.equal(await page.locator('.inv-chip:visible').count(),1);
        await page.evaluate(()=>renderWorldPlayState());
        assert.equal(await page.locator('.inv-chip:visible').count(),1);
        assert.equal(await page.inputValue('#world-user-input'),'An unfinished thought');
        await page.click('#world-roll-btn');
        await page.fill('#world-check-label','Scan the horizon');
        await page.fill('#world-check-modifier','1');
        assert.match(await page.innerText('#world-check-preview'),/4 of 6 faces succeed/);
        await page.fill('#world-check-modifier','');
        await page.click('#confirm-world-check');
        assert(await page.isVisible('#world-check-modal'));
        await page.click('#cancel-world-check');
        await page.evaluate(()=>{
            const w=state.worlds.find(w=>w.id===state.activeWorldId);
            w.gameRules.dice.visibility='hidden';
            const s=getCurrentWorldSession();
            s.pendingChecks=[{id:'secret',label:'Listen',difficulty:6,modifier:2}];
            renderWorldPlayState();
        });
        await page.click('#world-pending-roll');
        assert(!await page.isVisible('#world-check-difficulty'));
        assert(!await page.isVisible('#world-check-modifier'));
        assert.doesNotMatch(await page.innerText('#world-check-preview'),/succeed|vs 6/);
        await page.click('#cancel-world-check');
        await page.evaluate(()=>{
            const s=getCurrentWorldSession();
            s.pendingChecks=[];
            s.pendingCheck=null;
            renderWorldPlayState();
            setWorldStatusTab('now');
        });
        await page.setViewportSize({width:320,height:568});
        await page.waitForFunction(()=>document.getElementById('world-status-panel').classList.contains('is-collapsed'));
        await page.click('#world-hud-toggle');
        await page.click('[data-world-status-tab="now"]');
        await page.click('#world-nearby-map');
        await page.click('#close-map-modal');
        await page.click('#world-panel-close');
        assert(await page.isVisible('#world-send-btn'));
        assert.equal(await page.inputValue('#world-user-input'),'An unfinished thought');
        assert.equal(modelCalls,0);
        assert.deepEqual(errors,[]);
        console.log('PASS saved colours, text size, 54 tiles, private map, draft, journal, inventory, rolls and mobile return');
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
