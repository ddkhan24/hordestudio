/** Optional paid test. Run with --live REPORT_DIRECTORY SCRIPT.json.
 * Pipe an OpenRouter key on stdin. Uses isolated storage, synthetic player
 * input, an explicit model allowlist and a shared per-directory cost limit.
 * For an offline replay, use --replay REPORT_DIRECTORY SCRIPT.json
 * with a traced run JSON array on stdin. Only successful, non-streaming
 * responses with matching scenario, turn, input and model are supported.
 * Keep the report directory outside the source tree. No actual key goes to
 * the page, file, request log or terminal. Never run in the offline gate.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const assert = require('node:assert/strict');
const root = path.resolve(process.env.HORDE_TEST_APP || path.resolve(__dirname, '..'));
const { spawn } = require('node:child_process');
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
// Keep the historical pair as the default. Scripts can opt into the other
// approved models without adding provider calls to existing tests.
const defaults = ['deepseek/deepseek-v4-flash', 'aion-labs/aion-2.0'];
const prices = { [defaults[0]]: [0.12, 0.25], [defaults[1]]: [1, 2],
    'deepseek/deepseek-v4.1-flash': [0.18, 0.65], 'google/gemma-4-31b-it': [0.15, 0.4] };
const [mode, directory, script] = process.argv.slice(2);
const replay = mode === '--replay';
if ((!replay && mode !== '--live') || !directory || !script || process.stdin.isTTY) throw Error('See instructions at top of file');
const job = JSON.parse(fs.readFileSync(script, 'utf8'));
assert(Array.isArray(job.runs) && job.runs.length > 0);
const selected = process.argv[5];
if (selected) {
    job.runs = job.runs.filter(run => run.name === selected);
    assert(job.runs.length, 'Unknown scenario');
}
const models = job.models ?? defaults;
assert(Array.isArray(models) && models.length > 0 && models.length <= 2
    && new Set(models).size === models.length && models.every(model => Object.hasOwn(prices,model)),
    'Choose one or two approved models');
const scenarios = job.runs.map(run => run.model ? [run] : models.map(model => ({
    ...run, name: run.name + '/' + model, model
})));
const reportDir = fs.realpathSync(directory);
for (const app of [root, path.resolve(__dirname, '..')])
    assert(!reportDir.startsWith(app + path.sep) && reportDir !== app);
const budgetFile = path.join(reportDir, 'usage.json');
const reportFile = path.join(reportDir, path.basename(script, '.json') + '-run.json');
assert(!fs.existsSync(reportFile));
const budget = fs.existsSync(budgetFile) ? JSON.parse(fs.readFileSync(budgetFile)) : { charged: 0, reserved: 0, calls: 0 };
assert(['charged', 'reserved', 'calls'].every(k => Number.isFinite(budget[k]) && budget[k] >= 0),
    'Invalid usage file');
const stdin = fs.readFileSync(0,'utf8').trim();
const recorded = replay ? JSON.parse(stdin) : [];
const key = replay ? '[offline replay]' : stdin;
// Child bridge and browser processes have no need for the credential.
delete process.env.OPENROUTER_API_KEY;
if (!replay) assert(/^sk-or-v1-[a-z0-9]+$/i.test(key), 'Expected an OpenRouter key');
const clean = val => JSON.stringify(val, null, 2).replaceAll(key,'[redacted]').replace(/sk-or-v1-[a-z0-9]+/ig,'[redacted]');
const save = (file, val) => fs.writeFileSync(file, clean(val), {mode:0o600});
const ledger = () => save(budgetFile,budget);
const runs = [];
const record = () => save(reportFile, runs);
const log = (...args) => console.log(...args.map(v=>String(v).replaceAll(key,'[redacted]')));
function capture(response, entry, pending) {
    const work = (async () => {
        entry.status = response.status();
        const source = (await response.body()).toString();
        const parts = source.trimStart().startsWith('{') ? [source] : source.split('\n')
            .filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trim()).filter(line=>line && line!=='[DONE]');
        let text = '', tool = '';
        for (const value of parts) {
            let data;
            try { data = JSON.parse(value); } catch { continue; }
            if (data.error) entry.error = String(data.error.message||'').slice(0,240);
            if (data.usage) {
                const {prompt_tokens,completion_tokens,cost} = data.usage;
                entry.usage = {prompt_tokens,completion_tokens,cost, reasoningTokens:data.usage.completion_tokens_details?.reasoning_tokens};
            }
            if (data.model) entry.returned = data.model;
            for (const choice of data.choices||[]) {
                const delta = choice.message || choice.delta;
                if (typeof delta?.content==='string') text += delta.content;
                for (const call of delta?.tool_calls||[]) tool += call.function?.arguments || '';
                if (choice.finish_reason) entry.finish = choice.finish_reason;
            }
        }
        entry.output = text || tool;
        const cost = entry.usage?.cost;
        if (Number.isFinite(cost) && cost >= 0) {
            budget.reserved = Math.max(0,budget.reserved-entry.reserve);
            budget.charged += cost;
            ledger();
        }
    })().catch(e=>{entry.readError=e.message.slice(0,100);}).finally(()=>{
        pending.delete(work);
        entry.ms=Date.now()-entry.at;
        record();
    });
    pending.add(work);
}
async function play(browser, scenario) {
    const config = fs.mkdtempSync(path.join(reportDir,'isolated-'));
    const server = spawn(process.env.HORDE_PYTHON_EXECUTABLE || 'python3',['-B','-c',fixtureServer],{
        cwd:root, env:{...process.env,HORDE_CONFIG_DIR:config,HORDE_NODE_EXECUTABLE:process.execPath},
        stdio:['ignore','pipe','ignore']
    });
    try {
        const port=await new Promise((resolve,reject)=>{
            server.stdout.once('data',v=>resolve(Number(v.toString().trim())));
            server.once('exit',()=>reject(Error('Fixture bridge exited')));
            server.once('error',reject);
        });
        assert(Number.isInteger(port) && port>0);
        return await visit(browser, scenario, 'http://127.0.0.1:'+port);
    } finally {
        if (server.pid && server.exitCode===null && !server.signalCode) {
            const closed=new Promise(resolve=>server.once('exit',resolve));
            server.kill();await closed;
        }
        fs.rmSync(config,{recursive:true,force:true});
    }
}
async function visit(browser, {model, steps, name, expect = {}, dialogue = {}, worldId, start, focus, narrateActions, confirmSteps = [], prose = {}}, origin) {
    assert(Object.hasOwn(prices,model) && Array.isArray(steps));
    const run = {model, name, turns:[], errors:[], replay};
    const prior = replay && recorded.find(item => item.name === name && item.model === model);
    if (replay) assert.equal(prior?.turns?.length, steps.length, 'Missing or incomplete replay');
    runs.push(run);record();
    const context = await browser.newContext({viewport:{width:1400,height:940},serviceWorkers:'block'});
    // Parallel models must never wait on one another’s response bodies.
    const pending = new Set();
    const calls = new Map();
    let current;
    await context.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin===origin) return route.continue();
        if (req.redirectedFrom() || url.href!=='https://openrouter.ai/api/v1/chat/completions' || !current || req.method()!=='POST') return route.abort();
        const raw = req.postData(), body = JSON.parse(raw);
        const system = body.messages?.[0]?.content || '';
        if (current.input === '@reload' || !/^(?:Interpret the player|The World |Assess one unresolved|Write brief, distinct|\[(?:SERVER-BOUND |LINKED )?SCENE DRAFT|\[WORLD SCENE (?:DRAFT )?CORRECTION|Return one JSON object matching this schema)/.test(system)) {
            (current.unrecognized ||= []).push(system.slice(0,54));
            return route.abort();
        }
        const [input,output] = prices[model];
        const limit=Number(body.max_tokens||body.max_completion_tokens);
        const reserve = (Buffer.byteLength(raw)*input+limit*output+1000*input)/1e6;
        const entry = {at:Date.now(),model:body.model,max:limit,stream:!!body.stream,reasoning:body.reasoning,reserve};
        current.calls.push(entry);
        if (body.model!==model || !Number.isSafeInteger(limit) || limit<1 || limit>12000
            || Buffer.byteLength(raw)>280000 || body.models || body.plugins || budget.calls>=250
            || budget.charged+budget.reserved+reserve>1.5) {
            entry.blocked = true;record();
            return route.fulfill({status:429,json:{error:{message:'Live test guard'}}});
        }
        if (replay) {
            const snapshot = prior.turns[run.turns.length - 1];
            const reply = snapshot.calls[current.calls.length - 1];
            // Both arrival prompts narrate a committed move. Require
            // the same original request AND visible destination across
            // those revisions. Other call types keep their prefix guard.
            const before = reply?.messages?.[0]?.content || '';
            const narration = /^The World Engine has (?:confirmed your arrival|already resolved this turn)\./u;
            const sameArrival = () => {
                if (!narration.test(before) || !narration.test(system) || !snapshot.audit?.confirmedArrival) return false;
                const oldFrame = JSON.parse(reply.messages.at(-1).content);
                const newFrame = JSON.parse(body.messages.at(-1).content);
                return !!oldFrame.playerRequest && oldFrame.playerRequest === newFrame.playerRequest
                    && (oldFrame.currentLocationName || oldFrame.place) === snapshot.place
                    && (newFrame.currentLocationName || newFrame.place) === snapshot.place;
            };
            if (snapshot.input !== current.input || !reply || reply.status !== 200
                || reply.model !== model || reply.stream || entry.stream || !reply.output
                || (narration.test(system) && snapshot.audit?.confirmedArrival
                    ? !sameArrival() : before.slice(0, 24) !== system.slice(0, 24))) {
                entry.blocked = true;
                run.errors.push('No matching recorded response');
                return route.abort();
            }
            calls.set(req, entry);
            entry.messages = body.messages;
            return route.fulfill({status:200, json:{model:reply.returned || model, choices:[{
                message:{role:'assistant', content:reply.output}, finish_reason:reply.finish
            }]}});
        }
        budget.reserved += reserve; budget.calls++;ledger();
        calls.set(req,entry);
        if (job.trace) entry.messages = body.messages;
        record();
        body.provider = {...body.provider, max_price:{prompt:input,completion:output}};
        return route.continue({postData:JSON.stringify(body),headers:{...req.headers(),authorization:'Bearer '+key}});
    });
    const page = await context.newPage();
    page.on('response',res=>{const entry=calls.get(res.request());if(entry)capture(res,entry,pending);});
    page.on('pageerror',error=>run.errors.push(error.message.slice(0,220)));
    page.on('console',msg=>{ if(current && ['warning','error'].includes(msg.type()) && !/resource|favicon|404/.test(msg.text()))
        (current.warnings ||= []).push(msg.text().slice(0,300)); });
    const boot=async initial=>{
        await page.goto(origin);
        await page.waitForFunction(()=>!!companionAgencyTimer && state.worlds.some(w=>w.id==='linnet_reach'));
        if (job.fixtureOutfit) await page.evaluate(outfit=>{window.fixtureOutfit=outfit;},job.fixtureOutfit);
        if (job.tinyBrain) await page.evaluate(policy => HordeLabs.configure({
            runtime:'tinybrain3', enabled:true, tinyBrain3:{ world:true, policy }
        }),job.tinyBrain);
        await page.evaluate(({model, worldId, start, focus, initial, narrateActions})=>{
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer); hideGlobalSettings();
            state.globalSettings.companionAgencyPaused = true;
            Object.assign(state.globalSettings,{apiProvider:'openrouter',defaultModel:model,structuredModel:model,rememberApiKey:false});
            state.apiKey='isolated-live-test';
            const w=state.worlds.find(w=>w.id===(worldId||'linnet_reach'));
            if (!w) throw Error('Unknown world '+worldId);
            Object.assign(w,{model,contextSize:worldId?65536:32768,maxTokens:4096});
            if (worldId) {
                state.activeWorldId=worldId;
                if(initial) state.worldInstances[worldId]={sessions:[],activeSessionId:null};
                const s=prepareCurrentWorldSession();
                if(initial) {
                    s.setupComplete=true;
                    if (window.fixtureOutfit) s.outfit=window.fixtureOutfit;
                    if (narrateActions) s.storyPrefs = { ...s.storyPrefs, narrateActions: true };
                    const room=start || (focus && s.entityStates[focus]?.location) || s.playerLocation;
                    if (!getLocationRef(w,room)) throw Error('Unknown start '+room);
                    s.playerLocation=room;
                }
                switchView('worldPlay');
                renderWorldPlayState();
            }
        },{model, worldId, start, focus, initial, narrateActions});
        if (worldId) {
            await page.waitForFunction(()=>getCurrentWorldSession()?.setupComplete && !worldTurnInProgress && !worldMutationInProgress);
            return;
        }
        await page.locator('#nav-worlds-btn').click();
        await page.locator('#world-grid .char-card').filter({hasText:'Linnet Reach'}).getByRole('button',{name:/Enter World/}).click();
        if (initial) {
            if (narrateActions) await page.locator('#sz-narrate-actions').check({force:true});
            await page.locator('#sz-begin-btn').click();
        }
        await page.waitForFunction(()=>getCurrentWorldSession()?.setupComplete && getCurrentWorldSession()?.history.some(m=>m.role==='dm') && !worldTurnInProgress && !worldMutationInProgress);
    };
    try {
        await boot(true);
        run.opening=await page.evaluate(()=>{
            const w=state.worlds.find(w=>w.id===state.activeWorldId),s=getCurrentWorldSession();
            return {location:s.playerLocation,kernel:w.kernel?.sceneDraftProtocol,unified:w.actionRules?.unified,
                cast:HordeWorldPlayerView.scene(w,s).people.map(({id,name,knownName})=>({id,name,knownName}))};
        });
        record();
        const label=run.opening.cast.find(n=>n.id===focus)?.name;
        if(steps.some(step=>step.includes('@speaker'))&&!label) throw Error('No visible speaker '+focus);
        for (const step of steps) {
            const input=step.replaceAll('@speaker', label && !run.opening.cast.find(n=>n.id===focus)?.knownName
                ? 'the '+label.replace(/^(?:a|an|the) /i,'').replace(/^./, c=>c.toLowerCase()) : String(label));
            current={input,calls:[]};run.turns.push(current);
            const start=Date.now();
            const count=await page.evaluate(()=>getCurrentWorldSession().history.length);
            if (input==='@reload') await boot(false);
            else {
                await page.locator('#world-user-input').fill(input);
                await page.locator('#world-send-btn').click();
                await page.waitForFunction(()=>!HordeTinyBrain3.snapshot().pending
                    && !document.querySelector('#world-user-input[aria-busy="true"]'));
                if ((job.acceptSuggestions || confirmSteps.includes(run.turns.length)) && await page.locator('#world-brain-review').isVisible()) {
                    const suggested = page.locator('#world-brain-review > button:first-child');
                    assert(await suggested.isVisible(), 'Unexpected clarification. Refusing automatic Send as story.');
                    current.confirmed = await suggested.innerText();
                    await suggested.click();
                }
                await page.waitForFunction(()=>!worldTurnInProgress && !worldMutationInProgress
                    && !document.querySelector('.world-room-impression[aria-busy="true"]'),null,{timeout:315000});
            }
            await Promise.allSettled([...pending]);
            Object.assign(current,await page.evaluate(async count=>{
                const s=getCurrentWorldSession(),w=state.worlds.find(w=>w.id===state.activeWorldId);
                const get=id=>{const el=document.getElementById(id);return el?.getClientRects().length ? el.innerText : '';};
                const view=HordeWorldPlayerView.project(w,s);
                const last=s.history.at(-1);
                const actorStates=Object.fromEntries(w.entities.filter(e=>e.type==='npc').map(e=>{
                    const a=s.entityStates[e.id]||{};
                    return [e.id,[a.location,a.goalActionIndex,a.goalStatus,a.goalBlockedReason]];
                }));
                const allowed=HordeWorldPlayerView.scene(w,s).people.map(e=>e.name);
                const physical=HordeRpgSimulation.ledger(w,s);
                const stock=Object.fromEntries([...physical.items].map(([id,item])=>[id,item.quantity]));
                const custody=Object.fromEntries([...physical.items].map(([id,item])=>[id,item.ownerId]));
                const lives=Object.fromEntries(Object.entries(s.entityStates)
                    .filter(([,state])=>state.rpgLife).map(([id,state])=>[id,state.rpgLife]));
                const placements=Object.fromEntries(w.entities.filter(e=>e.type==='item').map(e=>{
                    const a=s.entityStates[e.id]||{};
                    const field=key=>Object.hasOwn(a,key)?a[key]:e.properties?.[key];
                    return [e.id,[Object.hasOwn(a,'location')?a.location:e.locationId||e.startLocation||null,
                        field('anchorId')||'',field('containerId')||'',field('spatialRelation')||'']];
                }));
                const messages=[...document.querySelectorAll('#world-messages-container .msg-text')];
                const details = messages.at(-1)?.closest('.world-room-details');
                const handlers=(s.turnEvents||[]).filter(e=>e.committed&&e.actor_id==='player'&&e.type==='inventory'&&e.item_id);
                const witnesses=Object.fromEntries(handlers.map(e=>[e.item_id,e.witnessed_by||[]]));
                const authoritative = getLocationRef(w,s.playerLocation);
                const clock=getWorldTimeData(w,s);
                return {clockText:w.hudConfig?.showClock ? document.getElementById('world-clock-display')?.textContent : null,
                    mobileTime:document.getElementById('world-mobile-clock')?.textContent,
                    expectedTime:(clock.hours24%12||12)+':'+String(clock.mins).padStart(2,'0')+(clock.hours24>=12?' PM':' AM'),
                    locationName:authoritative?.name,mobilePlace:document.getElementById('world-mobile-loc-name')?.textContent,
                    draft:document.getElementById('world-user-input')?.value,reviewText:get('world-brain-review'),
                    at:s.playerLocation,place:get('world-loc-name'),outfit:s.outfit,removed:s.removedGarments || [],minute:getWorldTimeData(w,s).currentTotalMinutes,turn:s.turnCount,
                    beliefs:Object.fromEntries(Object.entries(s.entityStates).flatMap(([id,state])=>{
                        const values=HordeNpcBeliefs.project(state.observations).beliefs.map(row=>({
                            subject:row.subject,value:row.value,source:row.entry.sourceNpcId,changed:!!row.changed,
                            tentative:!!row.guess,direct:row.direct}));
                        return values.length ? [[id,Object.fromEntries(values.map(value=>[value.subject.toLowerCase().replace(/^(the|a|an) /,''),value]))]] : [];
                    })),
                    social:Object.fromEntries(Object.entries(s.entityStates).filter(([,state])=>state.socialLife)
                        .map(([id,state])=>[id,state.socialLife])),bonds:s.npcRelationships,
                    version:s.worldStateVersion,added:s.history.length-count,source:last?.roomAction||last?.stateSource||s.lastTurnStateSource,
                    impression:document.querySelector(s.history.length === count
                        ? '#world-room-action-feedback .world-room-impression'
                        : '#world-messages-container .msg:last-child .world-room-impression')?.textContent,
                    detailTitle:details?.querySelector('summary')?.textContent,detailText:details?.querySelector('.msg-text')?.textContent,
                    text:s.history.length>count?messages.at(-1)?.innerText||'':'',raw:last?.text,role:last?.role,speech:last?.speechAttributions,feedback:get('world-room-action-feedback'),
                    error:get('world-turn-error-text'),cast:allowed,names:Object.fromEntries(view.names),actorStates,placements,witnesses,
                    lives,custody,stock,issues:physical.issues,
                    inventory:s.inventory.map(item=>item.id||item.name||item),ledger:s.entityStates.lr_flood_ledger,press:s.entityStates.lr_press?.interactableState || 'ready',
                    door:s.unlockedExits?.lr_registry_door,quest:s.quests?.[0]?.status,exits:get('world-exits-list'),
                    audit:last?.callAudit,rejected:s.lastTurnAudit?.rejected,receipt:s.worldTurnReceipts?.at(-1)?.receipt,
                    lastEvents:s.turnEvents?.filter(e=>e.turn===s.turnCount).slice(-15)};
            },count));
            if (job.tinyBrain && input !== '@reload') {
                current.review = await page.locator('#world-brain-review').isVisible();
                current.brain = input.length>512 ? {mode:'world',outcome:'over_limit'} : await page.evaluate(()=>HordeTinyBrain3.snapshot().records[0]);
                if (!current.brain || current.brain.mode !== 'world') run.errors.push('Missing local classification');
            }
            current.ms=Date.now()-start;
            log(name,run.turns.length,current.at,current.minute,current.source,current.calls.map(c=>[c.status,c.finish,c.blocked?'guard':''].join('/')).join(','),current.error.slice(0,100),current.text.slice(0,105),budget.charged.toFixed(4));
            record();
            const fail = detail => run.errors.push('Turn ' + run.turns.length + ' failed. ' + detail);
            if (replay && prior.turns[run.turns.length - 1].calls.length !== current.calls.length)
                fail('Replay did not consume the expected calls.');
            if (job.freePlay && current.clockText !== null
                && (!current.clockText?.endsWith(current.expectedTime) || current.mobileTime !== current.expectedTime))
                fail('Desktop or mobile clock disagrees with saved time.');
            if (current.added && current.source === 'travel' && current.impression
                && (current.detailTitle !== current.place + ' · Room details' || !current.detailText?.includes(current.place)))
                fail('Optional travel prose hid the wrong arrival or lost the exact room result.');
            if (job.freePlay && current.issues?.length) fail('Physical ledger inconsistency.');
            if (job.freePlay && (!current.locationName || current.place !== current.locationName || current.mobilePlace !== current.locationName))
                fail('Desktop or mobile location disagrees with saved scene.');
            if (current.calls.some(c=>c.blocked)) {
                fail('Test runner guard stopped this request. Check the call limit, spend and request shape.');
                break;
            }
            if (job.tinyBrain === 'assist' && job.trace && input !== '@reload' && !job.acceptSuggestions
                && (!job.freePlay || current.brain?.outcome === 'applied')) {
                // One optional description follows a successful plan. A
                // rolled-back or unclear plan must never reach the provider.
                const applied = current.brain?.outcome === 'applied';
                if (current.calls.length !== Number(applied)) fail('Unexpected narration request count.');
                if (applied && current.calls.length) {
                    const call = current.calls[0];
                    const facts = JSON.parse(call.messages.at(-1).content);
                    if (call.status !== 200 || current.review || facts.currentOutfit !== current.outfit
                        || (!facts.clothingResult && facts.place !== current.place))
                        fail('Narration did not receive the committed scene.');
                }
            }
            if (current.error || /action was not saved|World turn was not saved/i.test(current.feedback)
                || current.source === 'frozen_no_receipt'
                || current.added > 0 && current.audit?.resolvedIntentFallback) {
                fail(current.error.slice(0, 200) || 'Invalid interpretation or frozen turn.');
                break;
            }
            if (current.calls.some(c=>[401,402,403].includes(c.status))
                || current.calls.length && !current.calls.some(c=>c.status===200) && !current.added) {
                fail('Provider unavailable or live test limit reached.');
                break;
            }
            if (input === '@reload' && run.turns.length > 1) {
                const prior = run.turns.at(-2);
                for (const field of ['at','outfit','removed','minute','turn','press','quest','door','inventory','names','actorStates','placements','witnesses','lives','social','beliefs','bonds','custody','stock','issues'])
                    try { assert.deepEqual(current[field],prior[field]); }
                    catch { fail('Reload changed ' + field); }
            }
            for (const [field,value] of Object.entries(expect[run.turns.length] || {}))
                try { assert.deepEqual(field.split('.').reduce((o,k)=>o?.[k],current),value); }
                catch { fail('Unexpected ' + field); }
            const writing = prose[run.turns.length];
            if (writing) {
                const shown = [current.text,current.impression].filter(Boolean).join(' ').toLowerCase();
                if (writing.contains?.some(phrase => !shown.includes(phrase.toLowerCase()))
                    || writing.excludes?.some(phrase => shown.includes(phrase.toLowerCase())))
                    fail('Displayed narrative disagrees with established facts.');
            }
            const check = dialogue[run.turns.length];
            if (check) {
                const line = current.speech?.find(row => row.speaker === check.speaker)?.statement?.toLowerCase() || '';
                if (!line || check.contains?.some(word => !line.includes(word.toLowerCase()))
                    || check.excludes?.some(word => line.includes(word.toLowerCase())))
                    fail('Dialogue did not match the observed facts.');
            }
            if (run.errors.length) break;
        }
        if (!run.turns.some(turn => turn.calls.some(call => call.status === 200)))
            run.errors.push('No successful model response observed.');
    } finally {await context.close();record();}
}
(async()=>{
    const browser=await chromium.launch(launchOptions);
    try {
        const batchSize = job.concurrentPairs === 2 ? 2 : 1;
        for (let i = 0; i < scenarios.length; i += batchSize) {
            const batch = scenarios.slice(i, i + batchSize).flat();
            await Promise.all(batch.map(run=>play(browser,run)));
            if (runs.some(run => run.turns.some(t => t.calls.some(c => c.blocked || [401,402,403].includes(c.status))))) break;
        }
        if (runs.some(run => run.errors.length)) process.exitCode = 1;
    }
    finally {await browser.close();log('Usage',JSON.stringify(budget));}
})().catch(e=>{log(e.message.slice(0,450));process.exitCode=1});
