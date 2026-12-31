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
        cwd:resolve(__dirname, '..'), env: { ...process.env, HORDE_CONFIG_DIR: directory },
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
        let proposal,aboard=false;
        const riderCalls=[];
        const requests=[];
        page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
        await page.route('**/*', route => {
            if (route.request().url().includes('/chat/completions')) {
                const body=JSON.parse(route.request().postData());
                const system=body.messages?.[0]?.content||'';
                if(aboard){
                    riderCalls.push(JSON.stringify(body.messages));
                    const step={...proposal.steps[0],source_quote:proposal.steps[0].source_quote.replace(/^I board the bus and /,'')}, quote='The other side of the bridge.';
                    const prose='Samira says, “'+quote+'”';
                    const draft={protocol:'scene_draft_v3',actions:[{request:step.source_quote,kind:'speech',status:'resolved',effects:[],
                        response:[{text:prose,speech:[{speaker:'cs_samira',listeners:['player'],quote}]}]}],reactions:[]};
                    const contract=body.response_format?.json_schema;
                    const content=system.startsWith('Interpret the player')||contract?.name==='resolved_intent_v1'
                        ?JSON.stringify({...proposal,steps:[step]}):body.tools?.some(t=>t.function?.name==='commit_world_turn')||contract?.schema?.properties?.reactions
                            ?JSON.stringify(draft):prose;
                    const data={choices:[{[body.stream?'delta':'message']:{role:'assistant',content},finish_reason:'stop'}]};
                    return route.fulfill(body.stream?{contentType:'text/event-stream',body:'data: '+JSON.stringify(data)+'\n\ndata: [DONE]\n\n'}:{json:data});
                }
                if(system.startsWith('The World Engine has already'))requests.push(JSON.parse(body.messages.at(-1).content));
                const content=system.startsWith("Interpret the player")?JSON.stringify(proposal):'You pause for a moment.';
                return route.fulfill({status:200,json:{model:body.model,choices:[{message:{role:'assistant',content},finish_reason:'stop'}]}});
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
        const setup=async (locked=false, tiny=false, protocol='scene_draft_v2',reset=true)=>{
            await page.evaluate(async ({locked,tiny,protocol,reset})=>{
                const model='mock-dialogue';
                Object.assign(state.globalSettings,{apiProvider:'openrouter',defaultModel:model,structuredModel:model,rememberApiKey:false});
                state.apiKey='isolated';
                const w=state.worlds.find(w=>w.id==='cedar_station');
                Object.assign(w,{model,contextSize:65536,maxTokens:4096,actionRules:{unified:true,minutes:1}});
                state.activeWorldId=w.id;
                if(reset)state.worldInstances[w.id]={sessions:[],activeSessionId:null};
                const s=prepareCurrentWorldSession();
                if(reset){
                    w.kernel.sceneDraftProtocol=protocol;
                    Object.assign(w.hudConfig,{startDate:'2024-02-28',startWeekday:'Tuesday',showDays:true,timeStep:5});
                    s.setupComplete=true;s.outfit='white shirt, jeans and boots';s.storyPrefs={...s.storyPrefs,narrateActions:false};
                    s.playerLocation='cs_yard';
                    s.unlockedExits={cs_studio_door:!locked};
                    s.weatherOverride='rain';
                    HordeWorldTime.setAbsoluteMinutes(w,s,1438);
                    await saveWorldsState({worldId:w.id});
                }
                await HordeLabs.configure({runtime:'tinybrain3',enabled:tiny,tinyBrain3:{world:true,policy:'assist'}});
                switchView('worldPlay');renderWorldPlayState();
                window.runView=()=>{
                   const s=getCurrentWorldSession(), w=state.worlds.find(x=>x.id===s?.worldId)||state.worlds.find(x=>x.id==='cedar_station');
                   const get=id=>document.getElementById(id)?.textContent;
                   return {at:s.playerLocation,outfit:s.outfit,protocol:w.kernel.sceneDraftProtocol,minute:getWorldTimeData(w,s).currentTotalMinutes,
                       clock:get('world-clock-display'),mobile:get('world-mobile-clock'),period:get('world-time-period'),weather:get('world-weather-display'),
                       travel:s.turnEvents?.filter(e=>e.type==='movement'&&e.actor_id==='player'&&e.committed).map(e=>e.to_location_id),
                       ui:get('world-loc-name'),mobileLoc:get('world-mobile-loc-name'),date:w.hudConfig.startDate,
                       door:s.unlockedExits?.cs_studio_door,review:!!document.querySelector('#world-brain-review')?.getClientRects()?.length,
                       error:get('world-turn-error-text'),brain:HordeTinyBrain3.snapshot().records[0]?.outcome,
                       path:findWorldTravelPath(w,s.playerLocation,'cs_studio',{session:s}),
                       text:s.history.at(-1)?.text?.slice(-125),feedback:get('world-room-action-feedback')?.slice(-100)};
                };
            },{locked,tiny,protocol,reset});
        };
        const send=async steps=>{
            proposal={protocol:'resolved_intent_v1',steps};
            const sentence=steps.map(x=>x.source_quote).join(' ');
            await page.locator('#world-user-input').fill(sentence);
            await page.locator('#world-send-btn').click();
            await page.waitForFunction(()=>!worldMutationInProgress&&!worldTurnInProgress&&!HordeTinyBrain3.snapshot().pending
                &&!document.querySelector('#world-user-input[aria-busy="true"]'));
            return page.evaluate(()=>runView());
        };
        const walk={kind:'travel',source_quote:'I walk all the way across the building into the Studio.',destination_id:'cs_studio'};
        const change={kind:'appearance',actor_id:'player',outfit:'navy coveralls',source_quote:'Once inside I change into navy coveralls.'};
        for(const protocol of ['scene_draft_v2','scene_draft_v3'])for(const tiny of [false,true])for(const locked of [true,false]){
            await setup(locked,tiny,protocol);
            const initial=await page.evaluate(()=>runView());
            assert.match(initial.clock,/2024-02-28.*Wednesday.*11:58 PM/);
            const route=['cs_platform','cs_lobby','cs_landing','cs_studio'];
            assert.deepEqual(initial.path,locked?null:['cs_yard',...route]);
            requests.length=0;
            const end=await send([walk,change]);
            assert.equal(end.protocol,protocol,'one compound request changed the saved protocol');
            assert.equal(end.at,locked?'cs_yard':'cs_studio',JSON.stringify(end));
            assert.equal(end.outfit,locked?initial.outfit:'navy coveralls');
            assert.deepEqual(end.travel||[],locked?[]:route);
            assert.equal(end.minute,locked?1443:1446);
            assert.match(end.clock,/2024-02-29.*Thursday.*Day 2/);
            assert.equal(end.period,'Deep Night');
            assert(end.clock.endsWith(end.mobile));
            assert.equal(end.ui,end.mobileLoc);
            assert.match(end.weather,/steady rain/);
            if(!locked){
                const clock=requests.at(-1)?.clock;
                assert.equal(clock?.date,'2024-02-29');
                assert.equal(clock.localTime,'00:06');
                assert.equal(clock.period,end.period);
                assert.equal(clock.weather,'steady rain');
            }
            assert(!/discarded|could not be verified/iu.test(end.text));
            console.log('PASS',protocol,tiny?'assisted':'ordinary',locked?'locked':'open',end.at,end.outfit,end.clock);
        }
        await page.reload();
        await page.waitForFunction(()=>!!state.worldInstances.cedar_station?.sessions.length);
        await setup(false,true,'scene_draft_v3',false);
        const saved=await page.evaluate(()=>runView());
        assert.equal(saved.at,'cs_studio');
        assert.equal(saved.minute,1446);
        assert.equal(saved.outfit,'navy coveralls');
        assert.match(saved.clock,/2024-02-29/);
        assert.match(saved.weather,/steady rain/);
        await page.setViewportSize({width:320,height:568});
        assert(await page.locator('#world-mobile-clock').isVisible());
        assert.equal(await page.locator('#world-mobile-clock').getAttribute('datetime'),'2024-02-29T00:06');
        const tests=await page.evaluate(()=>{
            const w=structuredClone(state.worlds.find(w=>w.id==='cedar_station'));
            const s=structuredClone(getCurrentWorldSession());
            const check=(v,why)=>{if(!v)throw Error(why);};
            // Compare weighted shortest paths against all-pairs relaxation.
            let seed=480131,lookups=0;
            const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
            for(let trial=0;trial<12;trial++){
                const graph={...w,entities:[],locations:Array.from({length:14},(_,i)=>({id:'room'+i,name:'Room '+i,exits:[]}))};
                const n=graph.locations.length;
                const dist=graph.locations.map((_,i)=>graph.locations.map((_,j)=>i===j?0:Infinity));
                for(let i=0;i<n;i++)for(let j=0;j<n;j++){
                    if(i===j||random()>.17)continue;
                    const cost=Math.floor(random()*8);
                    graph.locations[i].exits.push({targetLocationId:'room'+j,travelTime:cost,physicalDoor:false});
                    dist[i][j]=cost;
                }
                for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)dist[i][j]=Math.min(dist[i][j],dist[i][k]+dist[k][j]);
                for(let i=0;i<n;i++)for(let j=0;j<n;j++){
                    const path=findWorldTravelPath(graph,'room'+i,'room'+j,{session:s});
                    const cost=path?getWorldPathTravelTime(graph,path,s):Infinity;
                    check(cost===dist[i][j],JSON.stringify({path,i,j,cost,expected:dist[i][j]}));lookups++;
                }
            }
            // Two affordable tickets are not necessarily affordable together.
            const toll=(id,minutes,amount)=>({targetLocationId:id,travelTime:minutes,physicalDoor:false,
                ...(amount?{fare:{resourceId:'coins',amount}}:{})});
            const roads={...w,entities:[],locations:[
                {id:'a',exits:[toll('b',1,4),toll('c',3,2)]},
                {id:'b',exits:[toll('d',1,3)]},
                {id:'c',exits:[toll('b',2)]},{id:'d',exits:[]}]};
            const funds={...s,playerStats:{coins:5}};
            const route=()=>findWorldTravelPath(roads,'a','d',{session:funds})?.join('');
            check(route()==='acbd','did not preserve the affordable detour');
            funds.playerStats.coins=4;
            check(!route(),'overspent on two tickets');
            funds.playerStats.coins=7;
            check(route()==='abd','missed faster affordable route');
            roads.locations[0].exits.unshift(toll('b',0,9));
            check(getWorldTravelLeg(roads,'a','b',funds).fare.amount===4,'picked unaffordable parallel fare');
            const hidden={id:'below',name:'Basement',sessionOrigin:'sibling',exits:[]};
            w.locations.push(hidden);
            w.locations.find(x=>x.id==='cs_lobby').exits.push({targetLocationId:hidden.id});
            check(!findWorldTravelPath(w,'cs_lobby',hidden.id,{session:s}),'foreign room');
            const npc=w.entities.find(x=>x.id==='cs_samira');
            const actor=s.entityStates[npc.id];
            s.playerLocation='cs_yard';
            actor.location='cs_lobby';delete actor.journey;delete actor.pinnedUntilTurn;
            s.unlockedExits.cs_studio_door=true;
            check(startNpcJourney(w,s,npc,w.locations.find(l=>l.id==='cs_studio'),'testing',1446),'start journey');
            check(actor.location==null&&actor.journey.path.length===3,'traveller in two places');
            advanceNpcJourney(w,s,npc,1447);
            check(actor.location==null,'early arrival');
            s.unlockedExits.cs_studio_door='locked';
            advanceNpcJourney(w,s,npc,1451);
            check(actor.location==='cs_landing'&&!actor.journey,'walked through relocked door');
            s.unlockedExits.cs_studio_door=true;
            check(startNpcJourney(w,s,npc,w.locations.find(l=>l.id==='cs_studio'),'testing',1451),'restart journey');
            const resumed=JSON.parse(JSON.stringify(s));
            advanceNpcJourney(w,resumed,npc,1453);
            check(resumed.entityStates[npc.id].location==='cs_studio','failed to resume journey');
            npc.schedule=[{time:'10:00',days:['Thursday'],locationId:'cs_studio',activity:'broadcast'}];
            actor.location='cs_lobby';delete actor.journey;
            s.lastNpcSimulationMinute=1455;s.lastLivingWorldMinute=1455;
            HordeWorldTime.setAbsoluteMinutes(w,s,1455);
            syncNPCSchedules(w,s);
            check(actor.location==='cs_lobby'&&!actor.journey,'future weekday appointment ran early');
            const jump=structuredClone(s);
            HordeWorldTime.setAbsoluteMinutes(w,jump,2048);
            syncNPCSchedules(w,jump);
            check(jump.entityStates[npc.id].location==='cs_studio','appointment delayed to end of wait');
            HordeWorldTime.setAbsoluteMinutes(w,s,2040);
            syncNPCSchedules(w,s);
            check(actor.journey?.destinationId==='cs_studio','appointment did not dispatch actor');
            for(const minute of [2041,2042,2043,2044,2048]){
                HordeWorldTime.setAbsoluteMinutes(w,s,minute);
                syncNPCSchedules(w,s);
            }
            check(s.entityStates[npc.id].location===jump.entityStates[npc.id].location,'wait length changed arrival');
            const skies=new Set();
            delete s.weatherOverride;
            for(let m=0;m<1440*7;m+=180){
                HordeWorldTime.setAbsoluteMinutes(w,s,m);
                const first=getWorldWeather(w,s).id;
                skies.add(first);
                HordeWorldTime.advanceMinutes(w,s,179);
                check(getWorldWeather(w,s).id===first&&getWorldWeather(w,structuredClone(s)).id===first,'weather drift');
            }
            check(skies.size>1,'static weather');
            w.sandboxConfig={enabled:true,seasonDays:30};
            for(const [day,season,year] of [[1,'Spring',1],[31,'Summer',1],[61,'Autumn',1],[91,'Winter',1],[121,'Spring',2]]){
                HordeWorldTime.setAbsoluteMinutes(w,s,(day-1)*1440);
                const society=normalizeWorldSocietyState(w,s);
                check(society.season===season && society.year===year,'season/year drift on day '+day);
            }
            return {lookups,skies:skies.size};
        });
        assert.deepEqual(errors,[]);
        await page.evaluate(async()=>{
            const adjust=async(day,hour,minute,ampm)=>{
                for(const [key,value] of Object.entries({day,hour,minute,ampm}))
                    document.getElementById('m-clock-'+key).value=value;
                await document.getElementById('save-world-clock-btn').onclick();
            };
            await adjust(1,12,0,'AM');
            if(runView().minute!==0 || getCurrentWorldSession().lastNpcSimulationMinute!==0)throw Error('rewind to midnight');
            await adjust(1,12,0,'PM');
            if(runView().minute!==720 || getCurrentWorldSession().lastNpcSimulationMinute!==720)throw Error('advance to noon');
            for(const id of ['','rain']){
                document.getElementById('world-weather-display').click();
                const picker=document.querySelector('#world-weather-display select');
                picker.value=id;
                await picker.onchange();
                if(getCurrentWorldSession().weatherOverride!==(id||null))throw Error('weather picker');
            }
        });
        await page.setViewportSize({width:1280,height:850});
        await setup(false,false,'scene_draft_v3');
        const ride=await page.evaluate(async()=>{
            const w=state.worlds.find(w=>w.id==='cedar_station'),s=getCurrentWorldSession();
            const yard=w.locations.find(l=>l.id==='cs_yard');
            yard.exits.push({targetLocationId:'cs_studio',text:'to Studio',mode:'bus',travelTime:30,physicalDoor:false});
            w.locations.find(p=>p.id==='cs_studio').exits.push({targetLocationId:'cs_yard',text:'to Yard',mode:'bus',travelTime:30,physicalDoor:false});
            Object.assign(s.entityStates.cs_samira,{location:yard.id,followingPlayer:true});
            delete s.entityStates.cs_samira.journey;
            w.entities.find(e=>e.id==='cs_samira').knownToPlayer=true;
            await saveWorldsState({worldId:w.id});
            renderWorldPlayState();
            const cur=state.worlds.find(w=>w.id==='cedar_station');
            if(!window.HordeWorldTransport) throw Error('Transport did not load');
            if(!cur.locations.find(p=>p.id==='cs_yard').exits.some(e=>e.mode==='bus'))throw Error('lost route after save');
            document.getElementById('world-user-input').value='I board the bus.';
            const result=await executeWorldTurn();
            return {...runView(),trip:getCurrentWorldSession().vehicleTrip,result:result?.reason,setup:s.setupComplete,source:s.playerLocation};
        });
        assert.equal(ride.trip?.mode,'bus',JSON.stringify(ride));
        aboard=true;
        const line='I think I left my keys on the other side of the bridge.';
        const spoken=await send([{kind:'speech',source_quote:line,utterance:line,target_ids:['cs_samira']}]);
        assert.equal(spoken.at,ride.at,JSON.stringify(spoken));
        assert.match(spoken.text,/bridge/i,JSON.stringify(spoken));
        assert(!/discarded|could not be verified/iu.test(spoken.text));
        assert(riderCalls.some(v=>v.includes('Only the occupants are present')),JSON.stringify(spoken));
        await page.reload();
        await page.waitForFunction(()=>!!state.worldInstances.cedar_station?.sessions.length);
        await setup(false,false,'scene_draft_v3',false);
        const resumed=await page.evaluate(()=>{
            const s=getCurrentWorldSession(),w=state.worlds.find(w=>w.id==='cedar_station');
            return {...runView(),trip:HordeWorldTransport.status(w,s),aboard:s.entityStates.cs_samira.location};
        });
        assert.equal(resumed.at,ride.at,JSON.stringify(resumed));
        assert.equal(resumed.aboard,resumed.at);
        assert.equal(resumed.ui,'Bus');
        assert.equal(resumed.trip.remaining,ride.minute+30-spoken.minute);
        console.log('PASS persisted vehicle scene and conversation',spoken.text,resumed.trip.remaining);
        const next=await page.evaluate(async()=>{
            const s=getCurrentWorldSession();
            document.getElementById('world-user-input').value='finish the ride';
            await executeWorldTurn();
            document.getElementById('world-user-input').value='get out';
            await executeWorldTurn();
            return {at:s.playerLocation,minute:runView().minute};
        });
        assert.equal(next.at,'cs_studio');
        const boardAndTalk=[{kind:'speech',source_quote:'I board the bus and say “I left my keys on the other side of the bridge.”',utterance:line,target_ids:['cs_samira']}];
        const callsBefore=riderCalls.length;
        const flood=await send(boardAndTalk);
        assert.equal(flood.at,'cs_studio');
        assert.match(flood.feedback,/flood/i);
        assert.equal(riderCalls.length,callsBefore,'speech ran despite failed boarding');
        await page.evaluate(()=>{
            const s=getCurrentWorldSession();
            s.locationStates.cs_yard.conditions=s.locationStates.cs_yard.conditions.filter(c=>!/flood/i.test(c.label||c));
            renderWorldPlayState();
        });
        const combined=await send(boardAndTalk);
        assert.equal(combined.at,ride.at,JSON.stringify(combined));
        assert.match(combined.text,/bridge/i,JSON.stringify(combined));
        assert(!/discarded|could not be verified/iu.test(combined.text));
        assert.equal(await page.evaluate(()=>state.worlds.find(w=>w.id==='cedar_station').entities.filter(n=>n.vehicleCrew).length),1);
        console.log('PASS clock adjustments, weather picker and all four seasons');
        console.log('PASS routes, one-way cycles, cross-timeline isolation, NPC movement, weekly shifts, weather and reload',tests);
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
