'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext();
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'npc-goal.test') return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file))
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://npc-goal.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        const result = await page.evaluate(() => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            const check=(value,message)=>{if(!value)throw Error(message);};
            const exit=(targetLocationId,travelTime,doorId)=>({targetLocationId,travelTime,
                ...(doorId?{doorId,physicalDoor:true,doorInitialState:'open'}:{physicalDoor:false})});
            const example={id:'errands',name:'Quay',startLocationId:'home',
                hudConfig:{timeStep:1,startTimeHours:17,enableSchedules:true},
                gameRules:{modules:{inventory:true,schedules:true,livingWorld:true}},
                locations:[
                    {id:'home',name:'House',exits:[exit('hall',2)]},
                    {id:'hall',name:'Hall',exits:[exit('home',2),exit('kitchen',1,'latch'),exit('road',8)]},
                    {id:'kitchen',name:'Kitchen',exits:[exit('hall',1,'latch')]},
                    {id:'road',name:'High Street',exits:[exit('hall',8),exit('wharf',7)]},
                    {id:'wharf',name:'West Wharf',exits:[exit('road',7)]}
                ],entities:[
                    {id:'friend',name:'Kit',type:'npc',startLocation:'home'},
                    {id:'runner',name:'Ivy',type:'npc',startLocation:'home'},
                    {id:'mug',name:'Blue Mug',type:'item',locationId:'kitchen'},
                    {id:'parcel',name:'Red Parcel',type:'item',locationId:'wharf'}
                ]};
            function make() {
                const w=structuredClone(example);
                state.worlds=[w];state.activeWorldId=w.id;state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
                const s=prepareCurrentWorldSession();
                s.setupComplete=true;
                s.unlockedExits={latch:true};
                for(const e of w.entities) s.entityStates[e.id]={location:e.startLocation || e.locationId,observations:[]};
                const actor=(id='runner')=>s.entityStates[id];
                const start=getWorldTimeData(w,s).currentTotalMinutes;
                const tick=offset=>{
                    const fromMinute=getWorldTimeData(w,s).currentTotalMinutes;
                    HordeWorldTime.setAbsoluteMinutes(w,s,start+offset);
                    syncNPCSchedules(w,s,{fromMinute});
                    const issues=HordeRpgSimulation.ledger(w,s).issues;
                    check(!issues.length,JSON.stringify(issues));
                    check(!actor().journey || !actor().location,'two places');
                };
                const accept=(id='runner',itemId='mug',room='kitchen',yes=true)=>{
                    const item=w.entities.find(e=>e.id===itemId), place=w.locations.find(l=>l.id===room);
                    const goal='Bring the '+item.name+' from the '+place.name+' back to me.';
                    const answer=typeof yes==='string'?yes:'I will bring it here.';
                    const input='Could you bring me the '+item.name+' from the '+place.name+'?';
                    const compiled=HordeWorldSceneDraft.compile({protocol:'scene_draft_v3',effects:{},commitments:[],
                        actions:[{action_id:'agree',kind:'question',request:input,response_id:'yes',status:'resolved',action_effects:{
                            npc_goal_set:[{actor_id:id,goal,fetch_item_id:itemId,pickup_location_id:room}]}}],
                        events:[{id:'accepted',action_id:'agree',passage_id:'yes',type:'quest',actor_id:id,
                            status:'completed',action:'accept',evidence:answer}],
                        speech:yes?[{speaker:id,action_id:'agree',passage_id:'yes',quote:answer,listeners:['player']}]:[],
                        narrative:[{id:'yes',action_id:'agree',text:answer}]
                    },{input,linkedRequired:true,inventory:[],locations:w.locations.map(row=>row.id),
                        present:[id],effectKeys:[],commitments:[],now:start});
                    check(compiled.ok,'goal compilation: '+JSON.stringify(compiled.errors||[]).slice(0,360));
                    const result=HordeLinkedWorldActions.executeLinkedActions(compiled.linkedPlan,
                        w,s,{playerInput:input,requireEffectWitnesses:true});
                    check(result.ok && result.working?.getEntity(id).state?.errand,
                        'acceptance rejected: '+JSON.stringify([result.errors,result.outcomes,result.rejected]).slice(0,480));
                    Object.assign(s,result.working.prepare().session);
                    check(actor(id).errand?.itemId===itemId,'missing accepted errand');
                };
                const join=(id,line='I will come with you.')=>{
                    const result=HordeLinkedWorldActions.executeLinkedActions({
                        actions:[{action_id:'join',status:'resolved',action_effects:{
                            npc_follow:[{actor_id:id,following:true}]}}],
                        events:[{id:'joined',action_id:'join',passage_id:'yes',type:'escort',actor_id:id,
                            target_id:'player',status:'completed',action:'join',evidence:line}],
                        speech:[{speaker:id,action_id:'join',statement:line,listeners:['player']}],
                        narrative:[{id:'yes',action_id:'join',text:line}]
                    },w,s,{playerInput:'Will you come with me?',requireEffectWitnesses:true});
                    check(result.ok&&result.working.getEntity(id).state.followingPlayer,'could not join');
                    Object.assign(s,result.working.prepare().session);
                };
                return {s,w,tick,actor,accept,join,owner:id=>HordeRpgSimulation.ledger(w,s).items.get(id).ownerId,
                    reload:()=>Object.assign(s,JSON.parse(JSON.stringify(s)))};
            }
            const idle=make();
            idle.tick(90);
            check(idle.actor().location==='home'&&!idle.actor().journey,'unmotivated travel');
            let refused=false;
            try {idle.accept('runner','mug','kitchen',false);}catch{refused=true;}
            check(refused&&!idle.actor().goal,'invented agreement');
            for (const answer of ["I won't do it.",'Maybe later.','Sure, if you pay me.','I refuse.']) {
                let declined=false;
                try {idle.accept('runner','mug','kitchen',answer);}catch{declined=true;}
                check(declined&&!idle.actor().goal,'ignored refusal: '+answer);
            }
            const stranger=make();
            stranger.w.kernel={sceneDraftProtocol:'scene_draft_v3'};
            stranger.accept('runner','parcel','wharf');stranger.tick(2);
            check(stranger.actor().goalWaitStatus==='errand_no_route'&&stranger.actor().location==='home',
                'learnt the street layout by hearing a pickup name');
            check(!HordeWorldLore.placeAwareness(stranger.w,'friend','wharf',stranger.s).known,'shared the errand with another NPC');
            HordeWorldLore.rememberPlace(stranger.s,'runner','hall');
            HordeWorldLore.rememberPlace(stranger.s,'runner','road');
            stranger.tick(38);check(stranger.owner('parcel')==='player','could not resume on learning route');
            const a=make();a.accept();a.tick(1);
            check(a.actor().journey?.destinationId==='hall','no departure '+JSON.stringify(a.actor()).slice(0,650));
            a.reload();a.tick(3);
            check(a.actor().location==='kitchen'&&!a.owner('mug'),'early pickup '+JSON.stringify(a.actor()).slice(0,550));
            a.tick(4);check(a.owner('mug')==='runner','no pickup '+a.actor().goalBlockedReason);
            a.reload();a.tick(7);
            check(a.actor().location==='home'&&a.owner('mug')==='runner'&&!a.actor().playerFavor.delivered,'premature delivery');
            a.tick(8);a.tick(9);
            check(a.owner('mug')==='player' && a.actor().goalStatus==='completed' && a.actor().playerFavor.delivered,
                'missed handoff '+JSON.stringify([a.owner('mug'),a.actor().goalStatus,a.actor().goalBlockedReason,a.actor().playerFavor,a.actor().goalActionProgress,a.actor().pinnedUntilTurn]));
            check(a.s.turnEvents.filter(e=>e.type==='inventory' && e.item_id==='mug').length===2,'wrong transfer count');
            const b=make();b.accept('runner','parcel','wharf');b.tick(12);
            check(b.actor().journey?.destinationId==='wharf'&&!b.owner('parcel'),'across town too fast');
            b.reload();b.tick(18);check(b.owner('parcel')==='runner','wharf pickup');
            b.s.playerLocation='kitchen';b.tick(37);
            check(b.actor().location==='home' && b.owner('parcel')==='runner'
                && b.actor().goalWaitStatus==='waiting_for_player','remote delivery');
            b.s.playerLocation='home';b.tick(38);check(b.owner('parcel')==='player','missed rendezvous');
            const c=make();c.accept();c.tick(2);c.s.unlockedExits.latch='locked';c.tick(8);
            check(c.actor().location==='hall'&&!c.owner('mug') && c.actor().goalBlockedReason==='errand_no_route','bypassed latch');
            c.s.unlockedExits.latch=true;c.tick(15);check(c.owner('mug')==='player','did not resume');
            const d=make();d.accept();d.tick(1);d.s.entityStates.mug.location='road';d.tick(8);
            check(d.actor().location==='kitchen' && d.actor().goalWaitStatus==='errand_item_unavailable' && !d.owner('mug'),'tracked a remote item');
            const e=make();e.w.entities[1].schedule=[{time:'17:00',locationId:'home',activity:'at home'},
                {time:'17:05',locationId:'hall',activity:'on duty'},{time:'17:12',locationId:'hall',activity:'free'}];
            e.accept('runner','parcel','wharf');e.tick(4);
            check(e.actor().goalWaitStatus==='appointment_due' && e.actor().location==='home','ignored appointment '+JSON.stringify([e.actor().goalWaitStatus,e.actor().location,e.actor().errand,e.w.gameRules.modules,e.w.entities[1].schedule]));
            e.tick(8);check(e.actor().location==='hall'&&!e.owner('parcel'),'skipped shift '+JSON.stringify(e.actor()).slice(0,460));
            e.reload();e.tick(11);
            check(!e.actor().journey&&e.actor().location==='hall','left before end of shift');
            e.tick(13);check(e.actor().journey?.destinationId==='road','did not leave after shift '+JSON.stringify([e.actor().goalWaitStatus,e.actor().journey,e.actor().errand]));
            e.tick(49);check(e.owner('parcel')==='player','did not deliver after shift');
            const changed=make();changed.w.entities[1].schedule=structuredClone(e.w.entities[1].schedule);
            changed.accept('runner','parcel','wharf');changed.tick(3);
            changed.s.npcScheduleOverrides={runner:[]};
            changed.tick(5);check(changed.actor().location==='hall','removed shift stranded courier');
            const unwilling=make();
            let refusedParty=false;
            try {unwilling.join('runner', "I can't come along.");} catch {refusedParty=true;}
            check(refusedParty&&!unwilling.actor().followingPlayer,'refusal created a party member');
            const party=make();party.join('runner');party.accept();party.tick(2);party.reload();
            check(!party.actor().followingPlayer && party.actor().location==='hall','party errand did not split');
            party.tick(8);check(party.actor().followingPlayer && party.owner('mug')==='player','did not rejoin party after handoff');
            const f=make();f.join('friend');
            f.accept('runner','parcel','wharf');f.tick(1);
            const walked=movePlayerAlongWorldPath(f.w,f.s,f.w.locations[1],{showTravelToast:false});
            check(walked.moved&&f.actor('friend').location==='hall'&&f.actor().location===null,'party dragged a travelling NPC');
            const g=make();g.accept();g.accept('friend','parcel','wharf');g.tick(9);
            check(g.owner('mug')==='player' && g.actor('friend').journey && !g.owner('parcel'),'individual goals interfered');
            g.tick(37);check(g.owner('parcel')==='player','second quest');
            const h=make();
            h.w.kernel={sceneDraftProtocol:'scene_draft_v3'};
            h.w.locations[1].parentLocationId='home';
            check(!HordeWorldLore.placeAwareness(h.w,'runner','hall',h.s).known,'unknown corridor before moving in');
            h.w.locations.push({id:'bed',name:'Bedroom',parentLocationId:'home',exits:[exit('hall',2)]});
            h.w.locations[1].exits.push(exit('bed',2));
            h.w.locations[2].parentLocationId='home';
            h.w.entities[1].homeLocation='home';
            h.w.entities[1].needProfile={enabled:true,needs:{rest:{start:85},sustenance:{start:80}}};
            h.w.entities.push({id:'loaf',type:'item',name:'Loaf',locationId:'kitchen',properties:{
                npcConsumable:true,needEffects:[{need:'sustenance',cause:'hunger',delta:-65}]}});
            h.s.entityStates.loaf={location:'kitchen'};
            h.w.locations[2].placeAwareness={npcs:{runner:'unknown'}};
            check(!HordeWorldLore.placeAwareness(h.w,'runner','kitchen',h.s).known,'secret room revealed by home');
            delete h.w.locations[2].placeAwareness;
            check(!HordeWorldLore.placeAwareness(h.w,'runner','road',h.s).known,'home revealed town');
            h.tick(6);
            check(h.actor().asleep && h.actor().location==='bed','did not reach bed '+JSON.stringify([h.actor().location,h.actor().needs,h.actor().rpgLife]));
            check(!HordeNpcBeliefs.canSense(h.w.entities[1],h.actor(),'hearing'),'asleep witness');
            const wake=h.actor().rpgLife.rest.until-1020;h.reload();h.tick(100);h.tick(200);h.tick(wake-1);
            check(h.actor().asleep,'woke early '+JSON.stringify([wake,h.actor().rpgLife]));
            h.tick(wake+7);
            check(!h.actor().asleep && h.actor().needs.rest<60 && h.actor().needs.sustenance<65,
                'did not sleep and eat '+JSON.stringify([h.actor().location,h.actor().needs,h.actor().rpgLife,h.s.entityStates.loaf]));
            check(h.s.turnEvents.some(ev=>ev.actor_id==='runner' && ev.item_id==='loaf' && ev.location_id==='kitchen'),'no witnessed stock use');
            check(!HordeRpgSimulation.ledger(h.w,h.s).items.get('loaf')?.quantity,'duplicated bread');
            return {near:a.s.turnEvents.filter(e=>e.actor_id==='runner').length,far:b.s.turnEvents.length};
        });
        assert.deepEqual(errors,[]);
        console.log('PASS accepted errands, individual travel times, reload, party, missed meeting, competition and physical handoff',result);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
