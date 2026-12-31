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
    const directory = mkdtempSync(join(tmpdir(), 'horde-mechanics-audit-'));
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

        const checks = await page.evaluate(async () => {
            const w = state.worlds.find(world => world.id === 'cedar_station');
            const s = getCurrentWorldSession();
            const names = [];
            const check = (condition,name) => {
                if (!condition) throw Error(name);
                names.push(name);
            };
            const el = id => document.getElementById(id);
            const press = id => el(id).onclick();
            const time = () => getWorldTimeData(w,s).currentTotalMinutes;
            const npc = w.entities.find(e => e.id === 'cs_samira');
            const actor = () => s.entityStates[npc.id];
            w.hudConfig.stats = [
                {id:'hp', name:'Health', min:0, max:10, value:10},
                {id:'fame', name:'Renown', min:-20, max:0, value:0},
                {id:'notice', name:'Notice', min:2, max:8, value:3}
            ];
            Object.assign(w.gameRules.modules,{ stats:true,health:true,quests:true,relationships:true,livingWorld:true });
            w.gameRules.vitalStatId = 'hp';
            w.gameRules.zeroHpMode = 'lethal';
            w.hudConfig.showClock = true;
            w.settings ||= {};
            w.settings.npcNeedsEnabled = true;
            npc.needProfile = HordeNpcNeeds.defaultProfile(true);
            s.playerStats = {hp:12,fame:-13,notice:-5};
            normalizePlayerRulesState(w,s);
            check(s.playerStats.hp === 10 && s.playerStats.notice === 2, 'Imported meters respect both bounds');
            const bad = applyPlayerStatChanges(w,s,{hp:-10, HP:-1});
            check(!bad.success && s.playerStats.hp === 10 && s.playerState.status === 'active','Duplicate stat aliases fail atomically');
            check(!applyPlayerStatChanges(w,s,{hp:null},{absolute:true}).success && s.playerStats.hp === 10,'Blank health cannot kill');
            const preview = applyPlayerStatChanges(w,s,{hp:-10},{dryRun:true});
            check(preview.applied[0].value === 0 && s.playerStats.hp === 10,'Checking damage leaves the player alive');
            const copy = structuredClone(s);
            applyPlayerStatChanges(w,copy,{hp:-20},{showToast:false});
            check(copy.playerState.status === 'dead' && !applyPlayerStatChanges(w,copy,{hp:9}).success,'Ordinary healing respects lethal mode');
            const key = {requiredItem:'钥匙'};
            check(!worldPlayerHoldsExitItem({inventory:['苹果']},key)
                && !worldPlayerHoldsExitItem({inventory:[{name:'钥匙',quantity:0}]},key)
                && worldPlayerHoldsExitItem({inventory:['钥匙']},key),'Distinct Unicode door keys and empty stacks');
            check(!planWorldInventoryRemoval(['Monkey'],'Key').ok
                && !planWorldInventoryRemoval([{name:'Key',quantity:0}],'Key').ok
                && !planWorldInventoryRemoval(['Key'],'Key',0).ok,'No substring sales or phantom units');
            const bag = {inventory:[{id:'a',name:'Key',quantity:2},{id:'b',name:'Key',quantity:1}],equipment:{hand:'b'}};
            const plan = planWorldInventoryRemoval(bag.inventory,'b');
            check(plan.ok && applyWorldInventoryRemovalPlan(bag,plan).length === 1
                && !bag.equipment.hand && bag.inventory[0].quantity === 2,'Exact item identity survives a same-name stack');
            s.factions = [{id:'docks',name:'Dockhands',reputation:98,influence:20,resources:20,status:'active'}];
            s.quests = [{id:'tour',title:'Deliver the key',status:'active',objectives:[
                {id:'one',text:'Visit the lobby',type:'location',target:'cs_lobby'},
                {id:'two',text:'Visit the landing',type:'location',target:'cs_landing'},
                {id:'three',text:'Find key',type:'inventory',target:'Key'},
                {id:'four',text:'Pay attention',type:'stat',target:'Notice',required:2}
            ],rewards:{stats:{fame:5},factionReputation:[{factionId:'docks',change:10}]}}];
            s.playerLocation = 'cs_lobby';
            s.inventory = ['Monkey'];
            const tour = () => s.quests.find(q => q.id === 'tour');
            evaluateQuestProgress(w,s);
            check(tour().objectives[0].current === 1 && tour().objectives[2].current === 0
                && tour().objectives[3].current === 2,'Visit, inventory and named-stat objectives');
            applyQuestUpdates(w,s,[{id:'tour',status:'completed',rewards:{items:['Counterfeit']},
                objectives:[{id:'two',status:'completed',current:1}]}]);
            check(tour().status === 'active' && !tour().rewardsGranted,'Narration cannot finish a mechanical quest');
            s.playerLocation = 'cs_landing';
            s.inventory.push('Key');
            evaluateQuestProgress(w,s);
            evaluateQuestProgress(w,s);
            check(tour().status === 'completed' && s.playerStats.fame === -8 && s.factions[0].reputation === 100
                && tour().rewardReceipt.includes('+2'), 'Multi-room completion and clamped payout exactly once');
            s.playerLocation = 'cs_lobby';
            renderWorldPlayState();
            check(el('world-living-world-list').textContent.includes('reputation +100'),'Standing appears on faction card');
            check(el('world-stats-container').querySelectorAll('.world-stat-track').length === 2,'Unbounded attribute omits false progress bar');
            Object.assign(w.gameRules.modules,{commerce:true,checks:true,equipment:true});
            w.gameRules.currencyStatId='fame';
            s.playerStats.fame=10;
            const buy = raw => executeCommerceTransactions(w,s,[{type:'buy',item:'Rope',price:3,...raw}])[0];
            check(buy({location_id:'cs_landing'}).reason === 'market_out_of_reach' && !buy({quantity:0}).success
                && s.playerStats.fame===10, 'No remote purchase or silent quantity substitution');
            s.playerStats.fame=-8;
            w.gameRules.dice = {sides:20,modifierMode:'direct',resolution:'automatic'};
            w.gameRules.capabilities = {skills:[{id:'survey',name:'Survey',modifier:2}]};
            s.playerIdentity = {...s.playerIdentity,skills:['survey']};
            s.inventory.push({id:'glasses',name:'Reading glasses',quantity:1,equipped:true,modifiers:{checks:1}});
            s.pendingCheck = {id:'audit_roll',label:'Test vision',stat_id:'notice',capability_id:'survey',modifier:1,difficulty:15};
            renderWorldCheckPreview();
            const roll = performAuthoritativeChecks(w,s,[{...s.pendingCheck,provided_roll:9,force_resolve:true}],
                {allowProvidedRoll:true,silent:true})[0];
            check(roll.total === 15 && el('world-check-preview').textContent.includes('d20+6'),
                'Check preview includes the same attribute, skill, gear and situation as the recorded roll');
            s.pendingCheck = null;
            const original = saveWorldsState;
            let saves = 0, failing = true;
            window.saveWorldsState = async (...args) => {
                saves++;
                if (failing) throw Error('Fixture disk full');
                return original(...args);
            };
            const before = time();
            s.lastNpcSimulationMinute = before;
            delete actor().needState;
            el('m-clock-offset').value = '15';
            await press('apply-clock-offset-btn');
            check(time() === before && !actor().needState,'Storage failure rolls back time and NPCs');
            await press('edit-player-stats-btn');
            document.querySelector('.m-stat-input[data-id="hp"]').value = '5';
            await press('save-world-stats-btn');
            check(s.playerStats.hp === 10 && !el('world-stats-modal-overlay').classList.contains('hidden'),'Stat edit retained after rollback');
            await press('cancel-world-stats-btn');
            el('m-quest-id').value = '';
            el('m-quest-title').value = 'Extra errand';
            el('m-quest-status').value = 'active';
            await press('save-world-quest-btn');
            check(!s.quests.some(q=>q.title==='Extra errand'),'Quest edit rolls back');
            await toggleWorldOptionalRpg();
            check(w.gameRules.modules.stats && w.gameRules.modules.quests && saves === 4,'Rule profile rollback');
            failing = false;
            el('m-clock-offset').value = '12.5';
            await press('apply-clock-offset-btn');
            check(saves === 4 && time() === before,'Fractional offset rejected');
            const first = actor().needs?.sustenance ?? 25;
            el('m-clock-offset').value = '60';
            await press('apply-clock-offset-btn');
            check(time() === before + 60 && actor().needState.lastMinute === before + 60
                && actor().needs.sustenance > first,'First elapsed hour counts for needs');
            const after = actor().needs.sustenance;
            el('m-clock-day').value = '1';
            el('m-clock-hour').value = '12';
            el('m-clock-minute').value = '0';
            el('m-clock-ampm').value = 'AM';
            await press('save-world-clock-btn');
            check(time() === 0 && s.lastNpcSimulationMinute === 0 && actor().needState.lastMinute === 0
                && actor().needs.sustenance === after,'Midnight correction keeps history and rebases timers');
            el('m-clock-offset').value = '5';
            await press('apply-clock-offset-btn');
            check(time() === 5 && actor().needs.sustenance > after && el('world-mobile-clock').textContent === '12:05 AM'
                && el('world-clock-display').textContent.endsWith('12:05 AM'),'Needs resume and both clocks agree');
            await toggleWorldOptionalRpg();
            check(!w.gameRules.modules.stats && !w.gameRules.modules.quests && w.gameRules.modules.inventory,
                'Roleplay mode keeps physical inventory');
            await toggleWorldOptionalRpg();
            check(w.gameRules.modules.stats && w.gameRules.modules.health && w.gameRules.modules.quests
                && s.playerStats.fame === -8,'RPG mode resumes without duplicate payout');
            await press('edit-player-stats-btn');
            document.querySelector('.m-stat-input[data-id="hp"]').value = '7';
            await press('save-world-stats-btn');
            check(s.playerStats.hp === 7,'Stats correction commits after storage recovers');
            await press('save-world-quest-btn');
            check(s.quests.some(q=>q.title==='Extra errand'),'Quest edit commits after storage recovers');
            return names;
        });
        assert.equal(modelCalls,0);
        assert.deepEqual(errors,[]);
        console.log('PASS', checks.length, 'World rules, clock, inventory, journal and save checks');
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
