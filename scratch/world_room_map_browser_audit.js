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
        await page.setViewportSize({width:1380,height:910});
        await page.evaluate(() => {
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer);
            hideGlobalSettings();
            document.getElementById('modal-overlay').classList.add('hidden');
            createNewWorld();
            state.editingWorld.name='West Bank';
            document.querySelector('[data-tab="w-visual-map"]').click();
        });
        const room = page.locator('#world-visual-canvas');
        const button = (context,name) => context.getByRole('button',{name,exact:true});
        const click = async name => button(room,name).first().click();
        const generate=async(type,name)=>{
            await click('+ Build a place');
            const dialog=page.getByRole('dialog',{name:'Build a place'});
            await button(dialog,type).click();
            await dialog.getByLabel('Place name').fill(name);
            return dialog;
        };
        const original=await page.evaluate(()=>state.editingWorld.locations[0].id);
        const ship=await generate('Spaceship','Far Voyager');
        await shot('blueprint');
        await button(ship,'Build').click();
        const crew=await page.evaluate(()=>{
            const w=state.editingWorld;
            const [ship,deck,a,b]=w.locations;
            return [ship.id,w.locations.length,deck.name,a.roomType,b.roomType,
                findWorldTravelPath(w,a.id,b.id)?.join(),[a,deck,b].map(p=>p.id).join()];
        });
        assert.deepEqual(crew.slice(0,5),[original,4,'Main deck','bedroom','bedroom']);
        assert.equal(crew[5],crew[6]);
        await click('Undo');
        const campus=await generate('Boarding school','West Bank');
        await button(campus,'+ Floor').click();
        await button(campus,'+ Room').last().click();
        await campus.getByLabel('Room name',{exact:true}).last().fill('Music room');
        await campus.getByLabel('Copies').last().fill('3');
        await shot('school');
        await button(campus,'Build').click();
        assert.equal(await page.evaluate(()=>state.editingWorld.locations.filter(p=>p.mapFloor==='2').length),4);
        await click('Undo');
        await page.evaluate(()=>{state.editingWorld.hudConfig.stats=[{id:'gold',name:'Gold',value:20,min:0,max:100}];});
        for(const type of ['Pool','Lake','Sea','Forest','Field','Summer camp','Rural school','Commercial district','Highway']){
            const dialog=await generate(type,({'Lake':'Moon Lake','Summer camp':'Camp Heron','Rural school':'Hill Road','Commercial district':'Market Street'})[type]||type);
            if(type==='Rural school'){
                assert.equal(await dialog.getByLabel('Travel mode').inputValue(),'bus');
                await dialog.getByLabel('Route name (optional)').fill('Hill Road shuttle');
                await dialog.getByLabel('Fare currency').selectOption('gold');
                await dialog.getByLabel('Fare per leg').fill('0');
                assert(await button(dialog,'Build').isDisabled());
                await dialog.getByLabel('Fare per leg').fill('2');
                await shot('route');
            }
            await button(dialog,'Build').click();
            await shot(type.toLowerCase().replaceAll(' ','-'));
            const report=await page.evaluate(type=>{
                const w=structuredClone(state.editingWorld);
                validateWorldData(structuredClone(w));
                const place=name=>w.locations.find(p=>p.name===name);
                const check=(ok,msg)=>{if(!ok)throw Error(type+': '+msg);};
                const path=(from,to,s)=>findWorldTravelPath(w,from.id,to.id,{session:s||(type==='Rural school'?{playerStats:{gold:20}}:undefined)});
                const root=w.locations[0];
                for(const p of w.locations)check(path(root,p),'no route to '+p.name);
                if(type==='Lake')check(path(root,place('Far shore')).length===4,'crossed water');
                if(['Pool','Lake','Sea','Summer camp'].includes(type)){
                    const wet=w.locations.filter(p=>p.mapWater);
                    const bank=type==='Summer camp'?place('Swimming beach'):root;
                    check(wet.length===1 && wet[0].exits.length===1,'expected one swimming area and return route');
                    const water=wet[0];
                    check(water.exits[0].mode==='swim' && water.exits[0].travelTime===1 && path(water,bank).length===2,'return');
                    check(!findWorldTravelPath(w,bank.id,water.id,{onFoot:true}),'walking on water');
                    check(!findWorldTravelPath(w,bank.id,water.id,{npcId:'walker',explore:true}),'automatic swimmer');
                    const links=HordeMapEditor.connections(w);
                    const scene=HordeRoomPlan.layout(w.locations,links,bank.id,7);
                    check(scene.points.has(water.id)&&!scene.points.get(water.id).shore,'swim marker should be in water');
                    (window.swimFixtures||={})[type]=upgradeWorldSchemaData(w).world;
                }
                if(type==='Field')check(w.locations.length===1,'field split');
                if(type==='Highway')check(root.exits[0].mode==='car'&&root.exits[0].travelTime===15,'drive');
                if(type==='Summer camp'){
                    const mouth=place('Cave mouth'),hidden=place('Hidden grotto');
                    check(path(place('Cabin'),mouth).length>=6,'forest shortcut');
                    const s={playerLocation:mouth.id,history:[],id:'camp',entityStates:{}};
                    const visible=()=>HordeWorldPlayerView.map(w,s,resolveWorldExitTarget).locations.some(p=>p.id===hidden.id);
                    check(!visible()&&!path(mouth,hidden,s),'secret exposed');
                    s.discoveredPassages=[hidden.id];
                    check(visible()&&path(mouth,hidden,s)?.length===2,'not discoverable');
                    window.campFixture=w;
                }
                if(type==='Rural school'){
                    check(root.exits[0].fare.amount===2 && root.exits[0].routeName==='Hill Road shuttle','missing fare');
                    window.schoolFixture=upgradeWorldSchemaData(w).world;
                    const route=path(place('Dormitory'),place('Taproom')).map(id=>w.locations.find(p=>p.id===id).name);
                    check(route.includes('School gate')&&route.includes('Village green')&&route.includes('High Street'),route.join(' > '));
                    check(root.exits[0].mode==='bus'&&root.exits[0].travelTime===10,'bus not set');
                }
                if(type==='Commercial district'){
                    check(w.entities.filter(p=>p.vendorFor).length===7,'vendor count '+w.entities.length);
                    const shop=place('Shop floor'),person=w.entities.find(n=>n.vendorFor===shop.id);
                    w.gameRules={profileId:'custom',currencyStatId:'gold',modules:{stats:true,commerce:true,inventory:true}};
                    w.hudConfig.stats=[{id:'gold',name:'Gold',value:20,min:0,max:100}];
                    const s={id:'shopping',turnCount:1,playerLocation:shop.id,entityStates:{[person.id]:{location:root.id}},
                        playerStats:{gold:20},inventory:[],economy:{markets:seedMarketsFromWorld(w)}};
                    const buy=()=>executeCommerceTransactions(w,s,[{type:'buy',item:'Notebook',price:0,quantity:1}])[0];
                    const rejected=buy();
                    check(rejected.reason==='vendor_away'&&s.playerStats.gold===20&&!s.inventory.length,JSON.stringify(rejected));
                    s.entityStates[person.id].location=shop.id;
                    const sale=buy();
                    check(sale.success&&s.playerStats.gold===18&&s.inventory.length===1,JSON.stringify(sale));
                    check(Object.values(s.economy.markets[shop.id])[0].quantity===7,'stock did not change');
                    s.entityStates[person.id].asleep=true;
                    check(buy().reason==='vendor_away','sleeping vendor');
                }
                return [w.locations.length,w.entities.length];
            },type);
            console.log('PASS generated',type,report);
            if(type==='Field'){
                await room.getByLabel('Water type',{exact:true}).selectOption('Lake');
                await room.getByLabel('Travel minutes',{exact:true}).fill('3');
                await room.getByLabel('Name for the new place').fill('Hidden inlet');
                await click('+ Swimming area');
                assert.deepEqual(await page.evaluate(()=>{
                    const w=state.editingWorld, water=w.locations.at(-1);
                    return [water.mapWater,water.name,water.exits[0]?.mode,water.exits[0]?.travelTime,w.locations[0].exits.length];
                }),['Lake','Hidden inlet','swim',3,1]);
                const fieldPlan=await page.evaluate(()=>{
                    const w=state.editingWorld, [anchor,wet]=w.locations;
                    const points=HordeRoomPlan.layout(w.locations,HordeMapEditor.connections(w),anchor.id).points;
                    const a=points.get(anchor.id),b=points.get(wet.id);
                    return a&&b&&(Math.abs(a.x-b.x)>=170||Math.abs(a.y-b.y)>=96);
                });
                assert(fieldPlan,'swimmer obscured the shore');
                await click('Undo');
            }
            await click('Undo');
            assert.deepEqual(await page.evaluate(()=>[state.editingWorld.locations.length,state.editingWorld.entities.length]),[1,0]);
            if(type==='Commercial district'){
                await click('Redo');
                assert.equal(await page.evaluate(()=>state.editingWorld.entities.length),7);
                await click('Undo');
            }
        }
        const city=await generate('City block','Mica Street');
        await button(city,'Build').click();
        await shot('city');
        const checks=await page.evaluate(()=>{
            const w=state.editingWorld;
            const find=name=>w.locations.find(p=>p.name===name);
            validateWorldData(JSON.parse(JSON.stringify(w)));
            const path=findWorldTravelPath(w,find('Bedroom').id,find('Patient room').id);
            return {chain:path.map(id=>w.locations.find(p=>p.id===id).name),count:w.locations.length,park:!!find('Pond')};
        });
        assert(checks.park && checks.count>50 && checks.chain.includes('Mica Street') && checks.chain.includes('Hall')
            && checks.chain.includes('Reception') && checks.chain.includes('Ward corridor'),JSON.stringify(checks));
        console.log('Generated city',checks.count,'places',checks.chain.join(' > '));
        await click('Undo');
        await page.evaluate(()=>{
            Object.assign(state.editingWorld,{locations:[],startLocationId:''});
            renderWorldArchitectMap();
        });
        await click('+ House');
        assert.equal(await room.locator('.rm-place').count(),5);
        await click('Undo');
        assert.equal(await room.locator('.rm-place').count(),0);
        await click('Redo');
        await click('Hall');
        await room.getByLabel('Name for the new place').fill('Roof stairs');
        await room.getByLabel('Key item to lock door (optional)').fill('Brass key');
        await click('+ Room');
        const access = await page.evaluate(() => {
            const w=state.editingWorld,[house,hall,bed,kitchen,bath,roof]=w.locations;
            const locked=hall.exits.find(e=>e.targetLocationId===roof.id);
            const s={inventory:[],unlockedExits:{}};
            const blocked=findWorldTravelPath(w,house.id,roof.id,{session:s});
            s.inventory.push({id:'key',name:'Brass key',quantity:1});
            const saved=JSON.parse(JSON.stringify(w));
            validateWorldData(saved);
            return [locked.doorId===roof.exits[0].doorId,roof.exits[0].doorInitialState,
                blocked,findWorldTravelPath(saved,house.id,roof.id,{session:s})?.length,
                isImplicitWorldContainmentEdge(w,house,kitchen),
                findWorldTravelPath(saved,bed.id,bath.id,{session:s})?.length,roof.roomType];
        });
        assert.deepEqual(access,[true,'locked',null,3,false,3,'room']);
        await click('Hall');
        await shot('builder');
        await click('Undo');
        await click('Hall');
        await click('+ Living room');
        await room.getByLabel('Name for the new place').fill('Study');
        await click('+ Room');
        await click('+ Upstairs');
        await click('+ Bedroom');
        await click('+ Bathroom');
        await room.getByLabel('Name for the new place').fill('Reading nook');
        await click('+ Room');
        assert.equal(await page.evaluate(()=>state.editingWorld.locations.at(-1).mapFloor),'1');
        assert.equal(await room.locator('.rm-place').count(),4);
        await shot('upstairs');
        await click('Ground');
        assert.equal(await room.locator('.rm-place').count(),7);
        await shot('downstairs');
        await click('Up to Level 1');
        await click('Down to Ground');
        assert.equal(await room.locator('.rm-stair').count(),1);
        const nested=await page.evaluate(()=>{
            const w=structuredClone(state.editingWorld), [house,hall,bed,kitchen,bath,living,study,landing,bed2]=w.locations;
            const ids=findWorldTravelPath(w,kitchen.id,bed2.id);
            const town={name:'Town',id:'town',exits:[],mapType:'area'};
            const street={name:'Broadway',id:'road',parentLocationId:'town',exits:[],mapType:'route'};
            w.locations.push(town,street);
            house.parentLocationId=street.id;
            const s={playerLocation:bed2.id,entityStates:{},inventory:[],history:[],society:{settlements:{town:{name:'Test town'}}}};
            const chain=HordeWorldPlayerView.scene(w,s).address;
            const visited=target=>evaluateQuestObjective(w,s,{type:'location',target,required:1,status:'active'});
            const quests=[visited(town.id),visited(house.id),visited(bed.id)];
            const settlement=getLocalSocietySettlement(w,s)?.name;
            town.access={includeChildren:true,default:'restricted'};
            const denied=!findWorldTravelPath(w,kitchen.id,bed2.id,{session:s});
            street.hidden=true;
            const redacted=HordeWorldPlayerView.scene(w,s).address;
            street.hidden=false;town.parentLocationId=house.id;
            const cycle=HordeWorldLore.locationChain(w,bed2.id,s).length;
            return {ids:ids?.join(),correct:[kitchen,hall,landing,bed2].map(p=>p.id).join(),chain,quests,settlement,denied,redacted,cycle};
        });
        assert.equal(nested.ids,nested.correct);
        assert.deepEqual(nested.chain,['Town','Broadway','House','Level 1']);
        assert.deepEqual(nested.quests,[true,true,false]);
        assert.deepEqual(nested.redacted,['House','Level 1']);
        assert(nested.denied && nested.cycle===4 && nested.settlement==='Test town',JSON.stringify(nested));
        for(let i=0;i<6;i++)await click('Undo');
        await click('Hall');
        await click('Group');
        assert.equal(await page.evaluate(()=>state.editingWorld.locations[1].parentLocationId===state.editingWorld.locations.at(-1).id),true);
        await click('Undo');
        await room.getByLabel('Name for the new place').fill('North Walk');
        await click('+ Street');
        assert.equal(await page.evaluate(()=>state.editingWorld.locations.length),16);
        for(const name of ['Workshop','Library','Annex']) {
            await room.getByLabel('Name for the new place').fill(name);
            await click('+ Building');
        }
        await shot('street');
        assert.equal(await room.locator('.rm-lot').count(),6);
        await click('Straight');
        const top=await room.locator('.rm-lot').evaluateAll(lots=>lots.map(l=>l.getAttribute('transform')));
        await click('Curve');
        assert.notDeepEqual(await room.locator('.rm-lot').evaluateAll(lots=>lots.map(l=>l.getAttribute('transform'))),top);
        for(let i=0;i<6;i++)await click('Undo');
        assert.equal(await page.evaluate(()=>state.editingWorld.locations.length),5);
        await page.evaluate(() => {
            const draft = state.editingWorld;
            const w=JSON.parse(JSON.stringify(draft));
            const [house,hall,bed,kitchen,bath]=w.locations;
            Object.assign(w,{id:'room_fixture',name:'Breakwater',startLocationId:hall.id,
                actionRules:{unified:true,minutes:1},hudConfig:{timeStep:1,startTimeHours:17,enableSchedules:true},
                gameRules:{modules:{inventory:true,schedules:true,livingWorld:true}}});
            for (const p of w.locations) for(const e of p.exits) e.travelTime=4;
            w.locations.push({id:'secret',name:'Hidden annex',exits:[]});
            w.entities=[{type:'npc',name:'Oren Voss',id:'oren',startLocation:bed.id},
                {type:'npc',name:'Mina Vale',id:'mina',startLocation:kitchen.id},
                {type:'npc',name:'Kit Avery',id:'kit',startLocation:hall.id,unknownLabel:'visitor'}];
            w.locations.slice(0,5).forEach((p,i)=>p.name=['The Cottage','Hall','Bedroom','Kitchen','Bathroom'][i]);
            hall.description='The floorboard by the stairs gives a little under your heel.';
            state.worlds=[w];state.activeWorldId=w.id;state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
            const s=prepareCurrentWorldSession();
            s.playerLocation=hall.id;s.setupComplete=true;s.storyPrefs={narrateActions:false};
            s.history=[{id:'opening',role:'dm',text:'The front door clicks shut behind you.',location:hall.id}];
            for (const n of w.entities) s.entityStates[n.id]={location:n.startLocation,observations:[]};
            const minute=getWorldTimeData(w,s).currentTotalMinutes;
            startNpcJourney(w,s,w.entities[0],hall,'checking the door',minute);
            if (!s.entityStates.oren.journey) throw Error('Missing physical journey');
            window.saveWorldsState=async()=>true;
            switchView('worldPlay');
            renderWorldPlayState();
            renderWorldMap();
        });
        const map=page.locator('#map-container');
        const press=async name=>button(map,name).first().click();
        assert.doesNotMatch(await map.innerText(),/Oren|Hidden annex|Mina/);
        const shape=()=>map.locator('.rm-place').evaluateAll(nodes=>nodes.map(n=>[
            n.getAttribute('transform'),n.querySelector('[data-symbol]')?.dataset.symbol || 'hall']));
        const before=await shape();
        assert.equal(before.length,5);
        await shot('home');
        await page.evaluate(()=>{
            const w=state.worlds[0];
            w.name='Relay Nine';
            w.locations.slice(0,5).forEach((p,i)=>p.name=['Relay Nine','Junction','Sleep pod','Galley','Wash bay'][i]);
            w.locations[1].description='The deck ticks under your boots as the hull cools.';
            renderWorldMap(true);
        });
        assert.deepEqual(await shape(),before);
        await shot('ship');
        await press('Director · spoilers');
        const marker=()=>map.locator('.rm-moving').first().getAttribute('transform');
        const first=await marker();
        await press('Wait 1 min');
        await page.waitForFunction(()=>!worldMutationInProgress && document.querySelector('.rm-clock')?.textContent==='17:01');
        assert.notEqual(await marker(),first);
        assert.equal(await page.evaluate(()=>getCurrentWorldSession().entityStates.oren.location),null);
        await shot('director');
        await page.setViewportSize({width:390,height:844});
        await shot('mobile');
        await page.setViewportSize({width:320,height:568});
        await shot('compact');
        assert(await map.evaluate(n=>n.scrollWidth<=n.clientWidth+1 && n.querySelector('.rm-viewport').clientHeight>=100));
        for(let i=0;i<3;i++) {
            await press('Wait 1 min');
            await page.waitForFunction(m=>!worldMutationInProgress && document.querySelector('.rm-clock').textContent===m,'17:0'+(i+2));
        }
        assert(await page.evaluate(()=>getCurrentWorldSession().entityStates.oren.location===getCurrentWorldSession().playerLocation));
        await page.locator('#close-map-modal').click();
        await page.evaluate(()=>renderWorldMap());
        assert.equal(await button(map,'Player view').count(),0);
        assert.doesNotMatch(await map.innerText(),/Mina|Hidden annex/);
        await page.evaluate(()=>{
            document.getElementById('world-play-view').classList.add('multiplayer-guest-view');
            renderWorldMap(true);
        });
        assert.equal(await button(map,'Director · spoilers').count(),0);
        assert.equal(await button(map,'Wait 1 min').count(),0);
        const hidden=await page.evaluate(async()=>{
            document.getElementById('world-play-view').classList.remove('multiplayer-guest-view');
            document.getElementById('close-map-modal').click();
            const w=window.campFixture;
            state.worlds=[w];state.activeWorldId=w.id;state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
            const s=prepareCurrentWorldSession(),mouth=w.locations.find(p=>p.name==='Cave mouth');
            s.playerLocation=mouth.id;s.setupComplete=true;
            s.storyPrefs={narrateActions:false};
            const here=()=>HordeWorldPlayerView.allowedExits(w,s,mouth,resolveWorldExitTarget).map(row=>row.target.name);
            const before=here();
            const manifest=buildKernelLocationManifest(w,s,'What is here?');
            renderWorldPlayState();
            document.getElementById('world-user-input').value='I search here.';
            const r=await getHordeWorldPlayUiInstance().submitSceneAction();
            return {before,manifest,ok:r.ok,after:here()};
        });
        assert(!hidden.before.includes('Hidden grotto')&&!hidden.manifest.includes('Hidden grotto'));
        assert(hidden.ok&&hidden.after.includes('Hidden grotto'),JSON.stringify(hidden));
        await page.setViewportSize({width:1380,height:910});
        for(const type of ['Summer camp','Sea','Pool','Lake']) {
            const report=await page.evaluate(async type=>{
                const w=structuredClone(window.swimFixtures[type]);
                w.actionRules={...w.actionRules,unified:type==='Pool'||type==='Lake'};
                state.worlds=[w];state.activeWorldId=w.id;state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
                const s=prepareCurrentWorldSession();
                const water=w.locations.find(p=>p.mapWater), bank=resolveWorldExitTarget(w,water.exits[0]);
                s.playerLocation=bank.id;s.setupComplete=true;s.storyPrefs={narrateActions:false};
                w.entities.push({id:'onShore',name:'Kay',type:'npc',startLocation:bank.id,knownToPlayer:true});
                s.entityStates.onShore={location:bank.id,followingPlayer:true,observations:[]};
                s.inventory=[{id:'towel',name:'Dry towel',quantity:1}];
                s.outfit='Lifeguard uniform';
                const clock=()=>getWorldTimeData(w,s).currentTotalMinutes;
                const started=clock();
                const send=async line=>{
                    document.getElementById('world-user-input').value=line;
                    return getHordeWorldPlayUiInstance().submitSceneAction();
                };
                const check=(ok,msg)=>{if(!ok)throw Error(type+': '+msg);};
                const parse=line=>HordeWorldSceneControls.parse({worldForSession:w=>w,resolveWorldExitTarget,getExitDirection,getLocationRef,worldGameRulesForDisplay},w,s,line);
                for(const text of ['I might go swimming.','I do not swim.','“I go for a swim.”','I dive in and wave.','I swim to shore if it rains.'])
                    check(!parse(text),'ate dialogue '+text);
                for(const text of ['I take a dip.','I go for a swim in the water.','I go swimming.','I swim in the '+water.mapWater.toLowerCase()+'.'])
                    check(parse(text)?.locationId===water.id,'missed '+text);
                const hidden={...water,hidden:true};
                w.locations[w.locations.indexOf(water)]=hidden;
                check(!parse('I go for a swim.') && !HordeWorldPlayerView.map(w,s,resolveWorldExitTarget).locations.some(p=>p.id===water.id),'leaked a hidden area');
                w.locations[w.locations.indexOf(hidden)]=water;
                const alternate={...water,id:'second_pool',name:'Other water'};
                w.locations.push(alternate);
                bank.exits.push({...bank.exits.find(e=>e.mode==='swim'),targetLocationId:alternate.id});
                check(parse('Swim')?.kind==='blocked','ambiguous bank');
                bank.exits.pop();w.locations.pop();
                (s.locationStates||={})[water.id]={conditions:[{label:'Storm',blocksTravel:true}]};
                renderWorldPlayState();
                check(document.querySelector('#world-room-quick-actions button[aria-label^="Swim here"]')?.disabled,'storm enabled');
                check(!(await send('I go for a swim.'))?.ok&&clock()===started&&s.playerLocation===bank.id,'storm bypass');
                delete s.locationStates[water.id];
                renderWorldPlayState();
                if(w.actionRules.unified)check(!(await send('walk to '+water.name))?.ok && s.playerLocation===bank.id,'walked on water');
                const stale=document.querySelector('#world-room-quick-actions button[aria-label^="Swim here"]');
                const result=await send(type==='Sea'?'I dive into the sea.':type==='Pool'?'I jump in the pool.':'I go for a swim.');
                check(result?.ok && s.playerLocation===water.id && !s.vehicleTrip && clock()===started+1,'entry '+JSON.stringify(result));
                check((await stale.onclick())?.reason==='stale_timeline'&&clock()===started+1,'stale click');
                check((await send('I swim for 7 minutes.'))?.ok&&clock()===started+8&&s.playerLocation===water.id,'swimming time');
                check(s.entityStates.onShore.location===bank.id,'follower entered water');
                check(s.inventory[0]?.id==='towel'&&s.outfit==='Lifeguard uniform','belongings changed');
                const restored=JSON.parse(JSON.stringify(s));
                state.worldInstances[w.id].sessions=[restored];
                check(getCurrentWorldSession()===restored && restored.playerLocation===water.id,'session restore');
                renderWorldPlayState();
                (restored.locationStates||={})[water.id]={conditions:[{label:'Storm',blocksTravel:true}]};
                const leave=await send('I get out of the water.');
                delete restored.locationStates[water.id];
                check(leave?.ok && restored.playerLocation===bank.id&&getWorldTimeData(w,restored).currentTotalMinutes===started+9,'get out '+JSON.stringify(leave));
                renderWorldPlayState();
                return [type,water.name,bank.name];
            },type);
            console.log('PASS swimming',report);
        }
        await page.evaluate(()=>renderWorldMap());
        const swimTarget=map.locator('[data-water-target]');
        assert.equal(await swimTarget.count(),1);
        await swimTarget.evaluate(n=>n.dispatchEvent(new MouseEvent('click',{bubbles:true})));
        const swimButton=page.locator('#world-map-route-preview button');
        assert.match(await swimButton.innerText(),/^Swim/);
        await shot('swimming');
        await swimButton.click();
        await page.waitForFunction(()=>!worldMutationInProgress&&document.querySelector('#world-room-quick-actions button[aria-label^="Get out"]'));
        const quick=page.locator('#world-room-quick-actions');
        await button(quick,'Swim 5 min').click();
        await page.waitForFunction(()=>!worldMutationInProgress && document.getElementById('world-room-action-feedback').textContent.includes('swim for 5'));
        await shot('laps');
        await page.setViewportSize({width:320,height:568});
        await shot('laps-mobile');
        assert(await page.locator('#world-messages-container').evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<=2),'Lost latest action after mobile resize');
        assert(await quick.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
        await page.setViewportSize({width:1380,height:910});
        await quick.locator('button[aria-label^="Get out"]').click();
        await page.waitForFunction(()=>!worldMutationInProgress&&document.querySelector('#world-room-quick-actions button[aria-label^="Swim here"]'));
        await page.evaluate(()=>{
            const w=structuredClone(window.swimFixtures.Pool);
            const water=w.locations.find(p=>p.mapWater), bank=resolveWorldExitTarget(w,water.exits[0]);
            w.gameRules.modules.livingWorld=true;
            w.actionRules={unified:true,water:{depth:true,stamina:true,clothes:true,tides:true,npc:true}};
            const npc={id:'local',name:'Robin',type:'npc',startLocation:bank.id,swimsForLeisure:true};
            w.entities.push(npc);
            state.worlds=[w]; state.activeWorldId=w.id; state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
            const s=prepareCurrentWorldSession();
            s.playerLocation=bank.id; s.outfit='Shorts'; s.setupComplete=true;
            const a=s.entityStates.local={location:bank.id,observations:[]};
            const check=(ok,msg)=>{if(!ok)throw Error(msg+JSON.stringify(a).slice(0,400));};
            const tick=t=>{HordeWorldTime.setAbsoluteMinutes(w,s,t);syncNPCSchedules(w,s);};
            s.lastScheduleMinute=595;
            w.actionRules.water.npc=false;
            tick(596);check(!a.journey,'disabled departure');
            w.actionRules.water.npc=true;
            a.followingPlayer=true;tick(597);check(!a.journey,'follower departed');
            delete a.followingPlayer;
            (s.locationStates||={})[water.id]={conditions:[{label:'Closed',blocksTravel:true}]};
            tick(598);check(!a.journey,'entered closed water');
            delete s.locationStates[water.id];
            npc.schedule=[{locationId:bank.id,time:'09:00',activity:'On duty'}];
            tick(599);check(!a.journey,'scheduled departure');
            delete npc.schedule;
            tick(600);check(a.journey?.source==='swimming'&&!a.location,'no departure');
            tick(601);check(a.location===water.id,'no arrival');
            s.locationStates[bank.id]={conditions:[{label:'Closed',blocksTravel:true}]};
            tick(606);check(a.location===water.id&&!a.journey,'closed bank bypassed');
            delete s.locationStates[bank.id];
            tick(607);check(a.journey?.destinationId===bank.id,'no return journey');
            tick(608);check(a.location===bank.id&&!a.swimPlan,'no return');
            const parse=line=>HordeWorldSceneControls.parse({worldForSession:w=>w,resolveWorldExitTarget,getExitDirection,getLocationRef,worldGameRulesForDisplay},w,s,line);
            check(parse('I kick the sand off my feet, then wade into the pool for a swim.')?.locationId===water.id,'entry');
            HordeSwimming.transfer(w,s,bank,water,1);s.playerLocation=water.id;tick(609);
            check(parse('I tread water for three minutes.')?.minutes===3,'tread');
            check(parse('I swim back to shore and climb out.')?.locationId===bank.id,'exit');
            tick(623);check(!HordeSwimming.canSwim(w,s,water,2)&&HordeSwimming.canSwim(w,s,water,1),'endurance');
            HordeSwimming.transfer(w,s,water,bank,1);s.playerLocation=bank.id;tick(624);
            check(HordeSwimming.report(w,s).includes('Dry in 30'),'wet');
            tick(654);check(!HordeSwimming.report(w,s).includes('Dry in'),'dry');
            check(HordeSwimming.conditions(w,{mapWater:'Sea'},180).strong,'tide');
        });
        const ride=await page.evaluate(async()=>{
            const w=window.schoolFixture;
            state.worlds=[w];state.activeWorldId=w.id;state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
            const s=prepareCurrentWorldSession();
            s.playerStats.gold=20;
            s.playerLocation=w.locations.find(p=>p.name==='School gate').id;
            s.setupComplete=true;
            s.storyPrefs={narrateActions:false};
            const clock=()=>getWorldTimeData(w,s).currentTotalMinutes;
            const started=clock();
            renderWorldPlayState();
            const log=[];
            for(const text of ['I take the bus to Lower field.','finish the ride','stay aboard','finish the ride',
                'stay aboard to Village green','finish the ride','get out']){
                document.getElementById('world-user-input').value=text;
                const r=await getHordeWorldPlayUiInstance().submitSceneAction();
                if(s.vehicleTrip&&!s.vehicleTrip.atStop && text==='I take the bus to Lower field.'){
                    const cabin=s.playerLocation, before=clock();
                    document.getElementById('world-user-input').value='I swim in the lake.';
                    const attempt=await getHordeWorldPlayUiInstance().submitSceneAction();
                    if(attempt?.ok || s.playerLocation!==cabin || clock()!==before)throw Error('Swam mid-journey.');
                }
                log.push([text,r?.ok,r?.message,s.playerLocation,s.vehicleTrip?.to,clock()-started]);
                if(!r?.ok)break;
            }
            return {log,cash:s.playerStats.gold,name:w.locations.find(p=>p.id===s.playerLocation)?.name};
        });
        assert.equal(ride.name,'Village green',JSON.stringify(ride));
        assert.equal(ride.cash,14);
        assert.equal(new Set(ride.log.slice(0,6).map(row=>row[3])).size,1);
        assert.deepEqual(ride.log.map(row=>row[5]),[0,10,10,20,20,30,30]);
        assert.deepEqual(errors,[]);
        console.log('PASS Room builder, physical locks, round trip, reskin, time, Director, player & guest privacy, mobile');
    } finally {await browser.close();}
})().catch(error=>{ console.error(error);process.exitCode=1; });
