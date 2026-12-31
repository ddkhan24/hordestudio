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
        const output = process.env.HORDE_TEST_ARTIFACT_DIR;
        const shot = async name => {
            if (!output) return;
            fs.mkdirSync(output,{recursive:true});
            await page.mouse.move(3,3);
            await page.waitForTimeout(250);
            await page.screenshot({path:path.join(output,'rooms-'+name+'.png')});
        };
        page.setDefaultTimeout(6000);
        await page.setViewportSize({width:1330,height:865});
        page.on('console',m=>{if(m.type()==='error' && !m.text().includes('resource'))console.log(m.text().slice(-230));});
        await page.evaluate(()=>{
            clearInterval(companionAgencyTimer);clearInterval(companionAlwaysOnTimer);
            hideGlobalSettings();
            document.getElementById('modal-overlay').classList.add('hidden');
            window.saveWorldsState=async()=>true;
            createNewWorld();
            const template=JSON.stringify(state.editingWorld);
            window.setupVehicle=(mode='bus',unified=true)=>{
                const w=JSON.parse(template);
                const stop=(id,name,to)=>({id,name,mapType:'outdoor',exits:[{mode,travelTime:12,targetLocationId:to,
                    text:'to '+(to==='gate'?'School gate':'Village green'),fare:{resourceId:'gold',amount:3},physicalDoor:false}]});
                Object.assign(w,{id:'ride_fixture',name:'The last bus',startLocationId:'gate',
                    actionRules:{unified,minutes:1},hudConfig:{startTimeHours:23,startTimeMinutes:55,timeStep:5,
                        enableSchedules:true,stats:[{id:'gold',name:'Gold',value:20,min:0,max:100}]},
                    locations:[stop('gate','School gate','green'),stop('green','Village green','gate')],
                    entities:[{type:'npc',name:'Oren Voss',id:'oren',startLocation:'gate',knownToPlayer:true,
                        schedule:[{time:'00:00',locationId:'gate',activity:'locking up'}]},
                        {type:'npc',name:'Mina Vale',id:'mina',startLocation:'gate'},
                        {type:'npc',name:'Kit Avery',id:'kit',startLocation:'green'}]});
                state.worlds=[w];state.activeWorldId=w.id;state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
                const s=prepareCurrentWorldSession();
                Object.assign(s,{playerLocation:'gate',setupComplete:true,storyPrefs:{narrateActions:false},playerStats:{gold:20},
                    history:[{id:'opening',role:'dm',text:'The last bus is waiting by the school gate. Oren folds his timetable twice and tucks it under his arm.',location:'gate'}]});
                for(const n of w.entities)s.entityStates[n.id]={location:n.startLocation,observations:[],followingPlayer:n.id==='oren'};
                HordeWorldTime.setAbsoluteMinutes(w,s,1435);
                switchView('worldPlay');renderWorldPlayState();
            };
            window.ride=()=>{
                const s=getCurrentWorldSession(),w=state.worlds[0],view=worldForSession(w,s);
                const scene=HordeWorldPlayerView.scene(view,s);
                return {at:s.playerLocation,location:document.querySelector('#world-loc-name').textContent,
                    banner:document.querySelector('#world-ride').textContent,people:scene.people.map(p=>p.id),
                    cash:s.playerStats.gold,minute:getWorldTimeData(w,s).currentTotalMinutes,description:scene.description,
                    trip:HordeWorldTransport.status(w,s),last:s.history.at(-1)?.text,
                    controls:document.querySelector('#world-room-quick-actions').innerText,
                    feedback:document.querySelector('#world-room-action-feedback').textContent};
            };
            window.submitRide=async text=>{
                const el=document.getElementById('world-user-input');
                el.value=text;
                const result=await getHordeWorldPlayUiInstance().submitSceneAction();
                return {ok:!!result?.ok,reason:result?.reason, ...ride()};
            };
            setupVehicle();
        });
        const run=text=>page.evaluate(text=>submitRide(text),text);
        const get=()=>page.evaluate(()=>ride());
        const act=async name=>{
            await page.locator('#world-room-quick-actions').getByRole('button',{name,exact:true}).click();
            await page.waitForFunction(()=>!worldMutationInProgress);
        };
        const bypass=await page.evaluate(()=>{
            const w=state.worlds[0],s=getCurrentWorldSession();
            const receipt=validateWorldTurnReceipt(w,s,{
                scene:{player_location_id:'green',player_location_changed:true,present_character_ids:[]},
                events:[{type:'movement',actor_id:'player',status:'completed',from_location_id:'gate',to_location_id:'green',
                    movement_mode:'voluntary',evidence:'You walk to Village green.'}],
                entity_updates:[],state_updates:{}},
                {playerStartLocationId:'gate',playerMovementAuthorized:true,authorizedPlayerDestinationId:'green'});
            return [receipt.acceptedEvents.some(event=>event.type==='movement'),receipt.legacyArgs.location_id||'',
                worldLinkedMovementVerdict(w,s,'player','gate','green').ok];
        });
        assert.deepEqual(bypass,[false,'',false]);
        const walk=await run('I walk to Village green.');
        assert.equal(walk.reason,'boarding_required');
        assert.equal(walk.cash,20);
        const start=await run('I take the bus to the Village green.');
        console.log('Boarded',start);
        assert(start.ok && start.at.startsWith('cabin_') && start.minute===1435 && start.cash===17);
        assert.deepEqual(start.people,['oren','driver_'+start.at]);
        assert.equal(await page.evaluate(()=>HordeRpgSimulation.addressee(state.worlds[0],getCurrentWorldSession(),
            'I ask the driver, “How far is it?”').here),true);
        assert.match(start.banner,/12 min/);
        assert.equal((await run('get off the bus')).reason,'not_at_stop');
        await act('+1 min');
        assert.equal((await get()).trip.remaining,11);
        const isolation=await page.evaluate(()=>{
            const w=state.worlds[0],s=getCurrentWorldSession();
            const other=worldForSession(w,{...s,id:'other',playerLocation:'gate'});
            const scene=HordeWorldPlayerView.scene(w,s);
            const facts=HordeWorldPlayerView.narrationContext(w,s,resolveWorldExitTarget,s.history);
            const prompt=JSON.stringify(HordeWorldNarration.roomRequest('stub','English','Look',w,s,scene,facts,'look').request);
            const bypass=worldLinkedMovementVerdict(w,s,'player',s.playerLocation,'green');
            const copy=JSON.parse(JSON.stringify({world:w,inst:state.worldInstances[w.id]}));
            state.worlds=[copy.world];state.worldInstances[w.id]=copy.inst;
            prepareCurrentWorldSession();
            renderWorldPlayState();
            return {other:other.locations.length,contains:prompt.includes('11 min until'),bypass:bypass.ok};
        });
        assert.deepEqual(isolation,{other:2,contains:true,bypass:false});
        assert.equal((await get()).trip.remaining,11);
        assert.equal((await run('wait 6 minutes')).minute,1442);
        await shot('bus');
        await page.evaluate(()=>renderWorldMap());
        const mark=page.locator('#map-container .rm-vehicle');
        assert.equal(await mark.count(),1);
        const beforeMark=await mark.getAttribute('transform');
        await shot('journey');
        await page.locator('#close-map-modal').click();
        await page.setViewportSize({width:360,height:650});
        await shot('bus-mobile');
        await act('To stop · 5 min');
        assert.equal((await get()).at,start.at);
        await page.evaluate(()=>renderWorldMap());
        assert.notEqual(await mark.getAttribute('transform'),beforeMark);
        await page.locator('#close-map-modal').click();
        assert.equal((await get()).minute,1447);
        assert.deepEqual((await get()).people,start.people);
        await act('Get out');
        const end=await get();
        console.log('After stop',end);
        assert.equal(end.at,'green');
        assert.equal(await page.evaluate(()=>getCurrentWorldSession().entityStates['driver_cabin_0'].location),start.at);
        assert.equal(end.minute,1447);
        assert.equal(end.cash,17);
        assert.deepEqual(end.people.sort(),['kit','oren']);
        await page.setViewportSize({width:1330,height:865});
        for(const mode of ['taxi','car','ferry','train']){
            await page.evaluate(m=>setupVehicle(m,false),mode);
            if (mode==='taxi'){
                await page.evaluate(()=>document.querySelector('#world-exits-list button').click());
                await page.waitForFunction(()=>!worldMutationInProgress);
            } else assert((await run(mode==='car'?'I drive to Village green.':'board the '+mode)).ok);
            assert.equal((await get()).trip.mode,mode);
            await run('finish the ride');
            if(mode==='train'){
                await page.evaluate(()=>{
                    const s=getCurrentWorldSession();
                    (s.locationStates ||= {}).green={conditions:[{label:'Flood',blocksTravel:true}]};
                    renderWorldPlayState();
                });
                assert.equal((await run('get out')).reason,'not_at_stop');
                await act('Return to School gate');
                await run('finish the ride');
            }
            const finish=await run('get out');
            assert.equal(finish.at,mode==='train'?'gate':'green');
            assert.equal(finish.minute,mode==='train'?1459:1447);
            assert.equal(finish.cash,17);
            if(mode==='car'){
                await page.evaluate(()=>{getCurrentWorldSession().playerLocation='gate';});
                assert.equal((await run('drive to Village green')).reason,'car_elsewhere');
            }
        }
        await page.evaluate(()=>{
            setupVehicle();
            const w=state.worlds[0];
            w.locations.push({id:'terminal',name:'Terminal',exits:[]});
            w.locations[1].exits.push({mode:'bus',travelTime:4,targetLocationId:'terminal',routeName:'Express',
                text:'to Terminal',fare:{resourceId:'gold',amount:2},physicalDoor:false});
        });
        const boarding=await run('catch the bus');
        await run('finish the ride');
        assert.equal((await run('stay aboard')).ok,false,'cannot change to a different line in the same cabin');
        await page.evaluate(()=>{
            const w=state.worlds[0],s=getCurrentWorldSession(),exit=w.locations[1].exits[1];
            exit.routeName='';
            s.playerStats.gold=1;
            renderWorldPlayState();
        });
        const poor=await run('stay aboard');
        assert.equal(poor.reason,'insufficient_resource');
        assert.equal(poor.cash,1);
        assert.equal(poor.at,boarding.at);
        await page.evaluate(()=>{
            getCurrentWorldSession().playerStats.gold=17;
            renderWorldPlayState();
            state.worlds[0].locations[1].exits[1].fare.amount=4;
        });
        await act('Stay aboard · Terminal · 4 min · 2 gold');
        assert.equal((await get()).cash,17,'stale fare charged');
        assert((await get()).trip.atStop);
        await page.evaluate(()=>renderWorldPlayState());
        await act('Stay aboard · Terminal · 4 min · 4 gold');
        const onward=await get();
        assert.equal(onward.at,boarding.at);
        assert.equal(onward.cash,13);
        assert.deepEqual(onward.people,boarding.people);
        assert.equal(onward.trip.remaining,4);
        await run('finish the ride');
        assert.equal((await run('get off')).at,'terminal');
        await page.evaluate(()=>{setupVehicle();getCurrentWorldSession().playerStats.gold=1;});
        const broke=await run('I board the bus.');
        assert.equal(broke.reason,'insufficient_resource');
        assert.equal(broke.at,'gate');
        await page.evaluate(()=>{setupVehicle();window.saveWorldsState=async()=>{throw Error('isolated refusal');};});
        const failed=await run('board the bus');
        assert.equal(failed.reason,'save_failed');
        assert.equal(failed.at,'gate');
        assert.equal(failed.cash,20);
        assert.equal(await page.evaluate(()=>state.worlds[0].locations.length),2);
        assert.equal(await page.evaluate(()=>state.worlds[0].entities.length),3);
        await page.evaluate(()=>{
            setupVehicle();
            window.saveWorldsState=async()=>true;
            const w=state.worlds[0],s=getCurrentWorldSession(),gate=w.locations[0];
            w.gameRules.modules.commerce=true;
            w.gameRules.currencyStatId='gold';
            gate.shop=[{item:'Ticket',quantity:2,maxQuantity:2,price:2}];
            gate.staffedCounter=true;
            w.entities[1].vendorFor=gate.id;
            s.economy.markets=seedMarketsFromWorld(w);
            renderWorldPlayState();
        });
        const ticket=await run('buy a Ticket');
        assert.equal(ticket.cash,18,JSON.stringify(ticket));
        console.log('Counter',await page.evaluate(()=>[ride(),document.querySelector('#world-room-object-list').textContent]));
        await page.getByRole('button',{name:'Room actions',exact:true}).first().click();
        await shot('counter');
        await page.getByRole('button',{name:'Buy Ticket',exact:true}).first().click();
        await page.waitForFunction(()=>!worldMutationInProgress);
        assert.equal((await get()).cash,16);
        assert.equal((await run('buy a Ticket')).reason,'insufficient_stock');
        await page.evaluate(()=>{
            const w=state.worlds[0],s=getCurrentWorldSession();
            s.entityStates.mina.location='green';
            renderWorldPlayState();
        });
        assert.equal((await run('sell Ticket')).reason,'vendor_away');
        assert.equal((await get()).cash,16);
        assert.deepEqual(errors,[]);
        console.log('PASS bus, train, car, ferry, taxi, clock, failed save, passengers, closed stops, fares and timeline isolation.');
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
