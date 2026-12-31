'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,launchOptions}=require('./browser_runtime').browserRuntime();const root=path.resolve(__dirname,'..');
(async()=>{const browser=await chromium.launch(launchOptions);try{
 const context=await browser.newContext();await context.route('**/*',route=>{
  const u=new URL(route.request().url());if(u.hostname!=='bundled-content.test')return route.abort();
  const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
  return route.fulfill({body:fs.readFileSync(file),contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':'text/css'});
 });const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('https://bundled-content.test');await page.waitForFunction(()=>typeof companionAgencyTimer!=='undefined'&&!!companionAgencyTimer);
 const result=await page.evaluate(async baseline=>{
  clearInterval(companionAgencyTimer);clearInterval(companionAlwaysOnTimer);
  state.apiKey='offline';state.globalSettings.apiProvider='openrouter';state.globalSettings.defaultModel='fixture/model';state.globalSettings.companionAlwaysOnEnabled=false;
  const migrations=[];
  for(const raw of baseline){
   const old=upgradeWorldSchemaData(raw,{source:'audit-baseline'}).world;
   const session={playerLocation:raw.startLocationId,history:[{role:'dm',text:'A saved scene.'}],entityStates:{custom:{location:'saved-place'}},bonusTimeMinutes:81,inventory:['saved key']};
   const before=JSON.stringify(session);const report=HordeBundledContent.update(old);normalizeAuthoredWorld(old);
   migrations.push({id:old.id,skipped:report.skipped,sessionUnchanged:JSON.stringify(session)===before});
  }
  const templates=[...STARTER_WORLDS,...(window.HORDE_INCLUDED_WORLDS || [])]
   .map(world=>safeJsonClone(world));const results=[];
  for(const authored of templates){
   for(const origin of [null,...(authored.startingLives||[])]){
    const world=safeJsonClone(authored);HordeBundledContent.update(world);normalizeAuthoredWorld(world);world.model='fixture/model';world.contextSize=65536;
    state.worlds=[world];state.worldInstances={[world.id]:{sessions:[],activeSessionId:null}};state.activeWorldId=world.id;
    const sess=prepareCurrentWorldSession();if(origin)applyStartingLifeToSession(world,sess,origin.id);sess.setupComplete=true;
    const start=sess.playerLocation,opening=sess.pendingOriginIntro||world.intro||'';let calls=0,roleHint=false;
    window.fetch=async(url,options={})=>{
     if(!String(url).includes('/chat/completions'))return new Response('{}',{headers:{'Content-Type':'application/json'}});
     calls++;const body=JSON.parse(options.body);roleHint=body.messages.some(m=>String(m.content).includes('Role embodiment:'));const name=getLocationRef(worldForSession(world,sess),sess.playerLocation).name;
     const draft={protocol:'scene_draft_v2',narrative:[{id:'scene',text:`You remain at ${name}. There is time to decide what to do next.`}],actions:[],events:[],effects:{},speech:[],commitments:[]};
     const message={tool_calls:[{id:'world-scene',index:0,type:'function',function:{name:'commit_world_turn',arguments:JSON.stringify(draft)}}]};
     return body.stream?new Response(`data: ${JSON.stringify({choices:[{delta:message,finish_reason:'tool_calls'}]})}\n\ndata: [DONE]\n\n`,{headers:{'Content-Type':'text/event-stream'}}):new Response(JSON.stringify({choices:[{message}]}),{headers:{'Content-Type':'application/json'}});
    };
    switchView('worldPlay');renderWorldPlayState();
    if(opening)await executeWorldTurn('init');
    const introLocation=sess.playerLocation,frame=buildWorldSceneFrame(world,sess);
    await executeWorldTurn('look');
    results.push({world:world.id,origin:origin?.id||'default',start,introLocation,after:sess.playerLocation,source:sess.lastTurnStateSource,rejections:sess.lastTurnAudit?.rejected||[],calls,
      roleHint,cast:frame.present_character_ids,queenVisible:sessionNpcs(world,sess).some(n=>n.id==='vs_queen'),mayorVisible:sessionNpcs(world,sess).some(n=>n.id==='bw_core_mayor')});
   }
  }
  return{migrations,results,originCount:templates.reduce((sum,world)=>sum+1+(world.startingLives||[]).length,0)};
 },JSON.parse(fs.readFileSync(path.join(root,'scratch/fixtures/bundled-worlds-before-content-v1.json'),'utf8')));
 if(process.env.HORDE_BUNDLED_CONTENT_REPORT){const report=path.resolve(process.env.HORDE_BUNDLED_CONTENT_REPORT);fs.mkdirSync(path.dirname(report),{recursive:true});fs.writeFileSync(report,JSON.stringify(result,null,2));}
 for(const m of result.migrations){assert.deepEqual(m.skipped,[],m.id+' normalized migration');assert(m.sessionUnchanged);}
 for(const r of result.results){assert.equal(r.introLocation,r.start,JSON.stringify(r));assert.equal(r.after,r.start,JSON.stringify(r));assert.equal(r.source,'tool_call',JSON.stringify(r));assert.deepEqual(r.rejections,[],JSON.stringify(r));assert.equal(r.calls,1,JSON.stringify(r));if(r.world==='world_aldenmere'){assert(r.cast.includes('ent_rowena'));assert(r.cast.includes('ent_quill'));}if(r.origin==='origin_queen'){assert(!r.queenVisible);assert(r.roleHint);}if(r.origin==='bw_origin_mayor'){assert(!r.mayorVisible);assert(r.roleHint);}}
 assert.equal(result.results.length,result.originCount);
 assert(result.results.length >= 38);

 const introduction=await page.evaluate(async()=>{
    const world=safeJsonClone(STARTER_WORLDS.find(entry=>entry.id==='cedar_station'));
    const saved={worlds:state.worlds,worldInstances:state.worldInstances,activeWorldId:state.activeWorldId};
    const fetch=window.fetch;
    try {
        Object.assign(state,{worlds:[world],worldInstances:{[world.id]:{sessions:[],activeSessionId:null}},activeWorldId:world.id});
        const session=prepareCurrentWorldSession();
        session.setupComplete=true;
        session.playerLocation='cs_lobby';
        switchView('worldPlay');
        renderWorldPlayState();
        const person=()=>HordeWorldPlayerView.scene(world,session).people.find(entry=>entry.id==='cs_samira');
        const before=person();
        let modelCalls=0;
        window.fetch=async(...args)=>{
            if(String(args[0]).includes('/chat/completions'))modelCalls++;
            return fetch(...args);
        };
        document.getElementById('world-user-input').value='ask sound engineer in headphones about your name';
        await executeWorldTurn();
        return {before,after:person(),modelCalls,clock:world.hudConfig.showClock};
    } finally {
        window.fetch=fetch;
        Object.assign(state,saved);
    }
 });
 assert.equal(introduction.before?.name,'Sound engineer in headphones');
 assert.match(introduction.before?.description,/headphones/);
 assert.equal(introduction.after?.name,'Samira Vale');
 assert.equal(introduction.modelCalls,0);
 assert.equal(introduction.clock,true);

 const plans = [
    { worldId: 'world_vaelora_living_realm', actor: 'vs_brother', item: 'vs_survey_roll',
      destination: 'vs_grant_desk', field: 'anchorId', offsets: [1, 2, 3] },
    { worldId: 'world_bellwether_2005', actor: 'bw_core_reporter', item: 'bw_reporter_permit_copy',
      destination: 'bw_reporter_file_desk', field: 'anchorId', offsets: [1, 60, 105, 106, 107, 108, 125, 126, 127] },
    { worldId: 'world_aldenmere', actor: 'ent_rowena', item: 'ald_rite_leaf',
      destination: 'ald_alms_ledge', field: 'anchorId', offsets: [1, 2, 3] },
    { worldId: 'cedar_station', actor: 'cs_samira', item: 'cs_signal_slip',
      destination: 'cs_shift_tray', field: 'containerId', offsets: [1, 2, 3] },
    { worldId: 'world_policy_panic_bramble_pike', actor: 'npc_mara', item: 'bp_rainmaker_storm_sheet',
      destination: 'bp_claims_evidence_desk', field: 'anchorId', offsets: [1, 2, 3, 4, 5, 6] },
    { worldId: 'linnet_reach', actor: 'lr_ivo', item: 'lr_flood_ledger',
      destination: 'lr_intake_case', field: 'containerId', offsets: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }
 ];
 const simulated = await page.evaluate(cases => {
    const templates = [...STARTER_WORLDS, ...(window.HORDE_INCLUDED_WORLDS || [])];
    const savedState = { activeWorldId: state.activeWorldId, worlds: state.worlds, worldInstances: state.worldInstances };
    try {
        return cases.map(test => {
            const world = safeJsonClone(templates.find(entry => entry.id === test.worldId));
            const npc = world.entities.find(entity => entity.id === test.actor);
            const item = world.entities.find(entity => entity.id === test.item);
            const instance = { sessions: [], activeSessionId: null };
            Object.assign(state, { activeWorldId: world.id, worlds: [world], worldInstances: { [world.id]: instance } });
            const session = prepareCurrentWorldSession();
            session.setupComplete = true;
            const independent = safeJsonClone(session);
            independent.id += '_independent';
            instance.sessions.push(independent);
            const independentBefore = JSON.stringify(independent);
            const start = getWorldTimeData(world, session).currentTotalMinutes;
            const ticks = [];
            const started = performance.now();
            for (const offset of test.offsets) {
                session.turnCount++;
                HordeWorldTime.setAbsoluteMinutes(world, session, start + offset);
                runLivingWorldTick(world, session);
                syncNPCSchedules(world, session);
                const actor = session.entityStates[npc.id];
                ticks.push({ offset, runtime: performance.now() - started, location: actor.location, index: actor.goalActionIndex,
                    reason: actor.goalBlockedReason || actor.scheduleBlockedReason,
                    travel: actor.journey?.destinationId });
            }
            const actor = session.entityStates[npc.id];
            const saved = actor.goalStates?.[npc.goal] || actor;
            const proof = [actor, saved].find(entry => entry.goalCompletionProof)?.goalCompletionProof;
            const events = session.turnEvents.filter(event => event.actor_id === test.actor);
            const expectedLocation = world.entities.find(entity => entity.id === test.destination).startLocation;
            const completions = world.entities.filter(e => e.type === 'npc' && e.goalActionSteps?.length).map(e => {
                const runtime = session.entityStates[e.id];
                const plan = runtime.goal === e.goal ? runtime : runtime.goalStates?.[e.goal];
                const eventId = plan?.goalCompletionProof?.eventId;
                const complete = !!eventId && session.turnEvents.some(event => event.id === eventId
                    && event.actor_id === e.id && event.committed);
                return complete ? { id: e.id, complete } : { id: e.id, complete, index: plan?.goalActionIndex,
                    reason: plan?.goalBlockedReason, location: runtime.location, goal: runtime.goal, status: plan?.goalStatus };
            });
            return { ...test, completions, ticks, runtime: performance.now() - started, proof,
                foundProof: events.some(event => event.id === proof?.eventId && event.committed),
                journey: ticks.some(tick => tick.travel === expectedLocation)
                    && ticks.at(-1).location === expectedLocation,
                observations: actor.observations?.filter(entry => entry.channel).map(entry => entry.channel),
                item: session.entityStates[item.id], sameDefinitionLocation: item.startLocation === world.entities.find(entity => entity.id === item.id).startLocation,
                unchangedTimeline: independentBefore === JSON.stringify(independent) };
        });
    } finally {
        Object.assign(state, savedState);
    }
 }, plans);
 if(process.env.HORDE_BUNDLED_CONTENT_REPORT){
    fs.writeFileSync(path.resolve(process.env.HORDE_BUNDLED_CONTENT_REPORT), JSON.stringify({ ...result, simulated }, null, 2));
 }
 for (const test of simulated) {
    const incomplete = test.completions.filter(plan => !plan.complete);
    assert.deepEqual(incomplete, [], test.worldId + ' plans left unfinished: ' + JSON.stringify(incomplete));
    assert(test.foundProof, JSON.stringify(test));
    assert.equal(test.item?.[test.field], test.destination, JSON.stringify(test));
    assert(test.observations?.includes('sight'), JSON.stringify(test));
    assert(test.sameDefinitionLocation && test.unchangedTimeline, JSON.stringify(test));
    if (test.worldId === 'world_bellwether_2005') assert(test.journey, JSON.stringify(test));
 }
 assert.equal(simulated.flatMap(test => test.completions).length, 19, 'all six templates exercise their authored NPC plans');
 const preserved=await page.evaluate(async raw=>{
  const world=safeJsonClone(HORDE_INCLUDED_WORLDS.find(w=>w.id===raw.id));
  normalizeAuthoredWorld(world); state.worlds=[world]; state.activeWorldId=world.id;
  state.worldInstances={[world.id]:{sessions:[],activeSessionId:null}};
  const sess=prepareCurrentWorldSession();sess.setupComplete=true;
  // Reproduce the old one-time agenda pass on an installed Cedar definition.
  const legacyCedar=HordeCedarStationWorld.createCedarStationWorld();
  legacyCedar.gameRules={profileId:'story',modules:{inventory:true,schedules:true,livingWorld:true}};
  delete legacyCedar.hudConfig.showClock;
  state.worlds.push(legacyCedar);
  state.globalSettings.starterAgendaBackfillV1=false;
  world.intro=raw.intro;world.description=raw.description;delete world.bundledContentRevision;
  for(const place of world.locations){const old=raw.locations.find(p=>p.id===place.id);if(old)place.exits=safeJsonClone(old.exits);}
  for(const life of world.startingLives){const old=raw.startingLives.find(p=>p.id===life.id);if(old){life.intro=old.intro;life.description=old.description;}}
  sess.turnCount=23;sess.bonusTimeMinutes=81;sess.playerLocation='loc_break';sess.inventory=[{name:'kept-key',quantity:1}];
  sess.entityStates.npc_eli.location='loc_break';sess.entityStates.npc_eli.pinnedUntilTurn=99;sess.entityStates.npc_eli.pinnedLocation='loc_break';
  sess.history.push({id:'preserved-history',role:'dm',text:'This saved story must survive the content update.',location:'loc_break'});
  const minute=getWorldTimeData(world,sess).currentTotalMinutes;
  await saveState({allWorldInstances:true});
  return{worldId:world.id,sessionId:sess.id,minute,turn:sess.turnCount,bonus:sess.bonusTimeMinutes,inventory:safeJsonClone(sess.inventory)};
 },JSON.parse(fs.readFileSync(path.join(root,'scratch/fixtures/bundled-worlds-before-content-v1.json'),'utf8')).find(w=>w.id==='world_policy_panic_bramble_pike'));
 await page.reload();await page.waitForFunction(()=>typeof companionAgencyTimer!=='undefined'&&!!companionAgencyTimer);
 const reloaded=await page.evaluate(({worldId,sessionId})=>{
  clearInterval(companionAgencyTimer);clearInterval(companionAlwaysOnTimer);
  const world=state.worlds.find(w=>w.id===worldId),sess=state.worldInstances[worldId].sessions.find(s=>s.id===sessionId);
  const cedar=state.worlds.find(w=>w.id==='cedar_station');
  const samira=cedar.entities.find(entity=>entity.id==='cs_samira');
  return{revision:world.bundledContentRevision,location:sess.playerLocation,npcLocation:sess.entityStates.npc_eli.location,minute:getWorldTimeData(world,sess).currentTotalMinutes,turn:sess.turnCount,bonus:sess.bonusTimeMinutes,inventory:sess.inventory,history:sess.history.at(-1)?.text,homeReachable:!!findWorldTravelPath(world,'loc_maplebridge','loc_gloria_home'),
      cedar:{revision:cedar.bundledContentRevision,profile:cedar.gameRules.profileId,
          plan:samira.goalActionSteps?.length,backfillDone:state.globalSettings.starterAgendaBackfillV1,
          label:samira.playerLabel,clock:cedar.hudConfig.showClock}};
 },preserved);
 assert.equal(reloaded.revision,2);assert.equal(reloaded.location,'loc_break');assert.equal(reloaded.npcLocation,'loc_break');assert.equal(reloaded.minute,preserved.minute);assert.equal(reloaded.turn,preserved.turn);assert.equal(reloaded.bonus,preserved.bonus);assert.deepEqual(reloaded.inventory,preserved.inventory);assert.equal(reloaded.history,'This saved story must survive the content update.');assert(reloaded.homeReachable);
 assert.deepEqual(reloaded.cedar,{revision:2,profile:'slice_of_life',plan:3,backfillDone:true,
    label:'Sound engineer in headphones',clock:true});
 assert.deepEqual(errors,[]);console.log(`PASS ${result.originCount} bundled openings and first looks, 19 completed NPC plans across six Worlds, independent timelines and saved game migration`);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
