'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),{buildContext}=require('./app_source');
const fs=require('node:fs'),path=require('node:path');
const api=require('../assets/worlds/bundled-content'),{definitions}=require('./bundled_world_fixtures');
const playerView=require('../worlds/player-view');
const old=require('./fixtures/bundled-worlds-before-content-v1.json');
const worlds=definitions().filter(world=>api.worldIds.includes(world.id));
const copy=v=>JSON.parse(JSON.stringify(v));
const castCounts={world_vaelora_living_realm:14,world_aldenmere:9,world_policy_panic_bramble_pike:5};
function graph(w){const ids=new Map(w.locations.map(l=>[l.id,l])),names=new Map(w.locations.map(l=>[l.name.toLowerCase(),l.id])),edges=new Map();
 for(const l of w.locations){assert.equal(ids.size,w.locations.length);const targets=[];for(const e of l.exits||[]){const text=typeof e==='string'?e:e.text;const id=e.targetLocationId||names.get(text.replace(/^.*?\bto\s+/i,'').toLowerCase());assert(ids.has(id),l.id+' -> '+text);targets.push(id);}edges.set(l.id,targets);if(l.parentLocationId)assert(ids.has(l.parentLocationId));}
 const reaches=start=>{const seen=new Set([start]),q=[start];while(q.length)for(const n of edges.get(q.shift())||[])if(!seen.has(n)){seen.add(n);q.push(n);}return seen;};
 assert.equal(reaches(w.startLocationId).size,w.locations.length,w.name+' reachable map');
 // Every authored origin can reach the same connected world, and get home.
 for(const l of w.startingLives||[])assert.equal(reaches(l.startLocationId).size,w.locations.length,l.id);
 for(const n of w.entities.filter(n=>n.type==='npc')){assert(ids.has(n.startLocation),n.id);for(const b of n.schedule||[]){assert(ids.has(b.locationId),n.id+' schedule');assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time));}for(let i=1;i<(n.schedule||[]).length;i++)assert(reaches(n.schedule[i-1].locationId).has(n.schedule[i].locationId),n.id+' commute');}
}
const scheduleContext={console};buildContext(vm,['isScheduleBlockForWorldDay'],scheduleContext);
assert.deepEqual(worlds.map(world=>world.id).sort(),api.worldIds.slice().sort());
let introductionCount=0;
for(const w of worlds){
 const update=api.update(w);assert.deepEqual(update.skipped,[],w.id);
 assert.equal(w.bundledContentRevision,api.revision);
 assert.deepEqual(w.actionRules,{unified:true,minutes:w.id==='cedar_station'?0:1});
 const plans=w.entities.filter(entity=>entity.goalActionSteps?.length);
 assert(plans.length,w.id+' executable agenda');
 if(Object.hasOwn(castCounts,w.id)){
  const cast=w.entities.filter(entity=>entity.type==='npc');
  const additional=cast.filter(entity=>!entity.goalActionSteps?.length);
  assert.equal(additional.length,castCounts[w.id]);
  assert.equal(new Set(cast.map(actor=>actor.playerLabel)).size,cast.length,w.id+' unique cast labels');
  for(const actor of additional){
   assert(actor.playerLabel?.trim(),actor.id+' observable label');
   assert(!cast.some(other=>actor.playerLabel.includes(other.name)),actor.id+' label reveals a name');
   assert.equal(actor.dialogueTopics,undefined);
   assert.equal(actor.playerDescription,undefined);
  }
 }
 for(const actor of plans){
   assert(actor.playerLabel && actor.playerDescription,actor.id);
   assert(!`${actor.playerLabel} ${actor.playerDescription}`.includes(actor.name),actor.id);
   assert.deepEqual(actor.dialogueTopics.map(topic=>topic.topic),['your name']);
   assert.equal(playerView.introducedName(actor,actor.dialogueTopics[0].reply),actor.name);
   for(const other of w.entities.filter(other=>other.type==='npc'&&other.id!==actor.id)){
    assert(!actor.dialogueTopics[0].reply.includes(other.name),`${actor.id} introduces ${other.id}`);
   }
   introductionCount++;
 }
 assert(plans.some(npc=>npc.goalActionSteps.some(step=>step.effect.type==='item_transfer')),w.id+' physical plan');
 assert(w.perceptionRules?.length,w.id+' observed consequences');
 const time=String(w.hudConfig.startTimeHours).padStart(2,'0')+':'+String(w.hudConfig.startTimeMinutes||0).padStart(2,'0');
 for(const npc of w.entities.filter(n=>n.type==='npc')){
  const blocks=(npc.schedule||[]).filter(b=>scheduleContext.isScheduleBlockForWorldDay(w,b,1)).sort((a,b)=>a.time.localeCompare(b.time));
  const active=blocks.filter(b=>b.time<=time).at(-1)||blocks.at(-1);if(active)assert.equal(npc.startLocation,active.locationId,npc.id+' opening schedule');
 }
 graph(w);const previous=old.find(v=>v.id===w.id);if(!previous)continue;
 const baseline=copy(previous);const result=api.update(baseline);assert(result.changed);assert.deepEqual(result.skipped,[],JSON.stringify(result.skipped));graph(baseline);assert.equal(api.update(baseline).changed,false);
}
assert.equal(introductionCount,11);
const bell=worlds.find(w=>w.id==='world_bellwether_2005');
assert.equal(bell.locations.filter(p=>!p.mapWater).length,299);
assert(bell.description.includes(bell.locations.length+' explorable places'));
assert.deepEqual(bell.locations.filter(p=>p.mapWater).map(p=>p.mapWater).sort(),['Lake','Pool']);
for (const water of bell.locations.filter(p=>p.mapWater)) {
 const bank=bell.locations.find(p=>p.id===water.parentLocationId);
 assert(water.explicitAccessOnly && water.exits.length===1 && bank);
 assert(water.exits[0].targetLocationId===bank.id && water.exits[0].mode==='swim');
 assert(bank.exits.some(e=>e.targetLocationId===water.id && e.mode==='swim' && e.travelTime===1));
 assert(!bell.entities.some(n=>n.schedule?.some(b=>b.locationId===water.id)));
}
assert.equal(bell.entities.filter(n=>n.type==='npc').length,296);
for(const n of bell.entities.filter(n=>n.type==='npc')){assert(n.homeLocation,n.id);assert(n.schedule.some(b=>b.time==='00:00'&&b.locationId===n.homeLocation)||n.id.startsWith('bw_resident_'));}
const edited=copy(old.find(w=>w.id==='world_policy_panic_bramble_pike'));
edited.intro='MY OPENING';edited.startingLives[0].intro='MY ROLE';edited.locations.find(l=>l.id==='loc_maplebridge').exits.push({text:'my custom path',targetLocationId:'loc_reception',travelTime:99});
const beforeEdited=copy(edited.locations.find(l=>l.id==='loc_maplebridge').exits);const r=api.update(edited);assert.equal(edited.intro,'MY OPENING');assert.equal(edited.startingLives[0].intro,'MY ROLE');assert.deepEqual(edited.locations.find(l=>l.id==='loc_maplebridge').exits,beforeEdited);assert(r.skipped.length>=3);
const deleted=copy(old[1]),newHome=bell.locations.find(l=>l.id.startsWith('bw_residence_')),anchor=newHome.parentLocationId;assert(deleted.locations.some(l=>l.id===anchor));deleted.locations=deleted.locations.filter(l=>l.id!==anchor);api.update(deleted);assert(!deleted.locations.some(l=>l.id===anchor));assert(!deleted.locations.some(l=>l.id===newHome.id));
const ctx={console};buildContext(vm,['isVisibleToSession'],ctx);const queen=worlds[0].entities.find(n=>n.id==='vs_queen');assert.equal(ctx.isVisibleToSession(queen,{id:'q',originId:'origin_queen'}),false);assert.equal(ctx.isVisibleToSession(queen,{id:'g',originId:'origin_guard'}),true);
const mayor=bell.entities.find(n=>n.id==='bw_core_mayor');assert.equal(ctx.isVisibleToSession(mayor,{id:'m',originId:'bw_origin_mayor'}),false);assert.equal(ctx.isVisibleToSession(mayor,{id:'r',originId:'bw_origin_reporter'}),true);

const custom=definitions().find(world=>world.id==='world_aldenmere');
const rowena=custom.entities.find(entity=>entity.id==='ent_rowena');
rowena.goalActionSteps=[{label:'Read my custom inventory',effect:{type:'custom',payload:{}}}];
custom.perception={channels:{sight:{maxHops:3}}};
custom.perceptionRules=[{id:'mine',on:{type:'custom'},stimuli:[]}];
custom.actionRules={unified:false,minutes:7};
custom.entities.push({id:'ald_forge_block',type:'interactable',name:'My Forge Bench',startLocation:'loc_forge'});
const customFields=()=>({plan:rowena.goalActionSteps,perception:custom.perception,rules:custom.perceptionRules,actions:custom.actionRules});
const beforeCustom=copy(customFields());
api.update(custom);
assert.deepEqual(customFields(),beforeCustom);
assert.equal(custom.entities.find(entity=>entity.id==='ald_forge_block').name,'My Forge Bench');
assert(!custom.entities.some(entity=>entity.id==='ald_ironvein_seal'));
assert(!custom.entities.find(entity=>entity.id==='ent_brannoc').goalActionSteps);
custom.entities=custom.entities.filter(entity=>entity.id!=='ald_rite_leaf');
assert.equal(api.update(custom).changed,false);
assert(!custom.entities.some(entity=>entity.id==='ald_rite_leaf'));

const cedar=definitions().find(world=>world.id==='cedar_station');
cedar.gameRules={profileId:'story',modules:{inventory:true,schedules:true,livingWorld:true}};
const samira=cedar.entities.find(entity=>entity.id==='cs_samira');
samira.goal='File the signal check before heading upstairs.';
delete cedar.hudConfig.showClock;
assert.deepEqual(api.update(cedar).skipped,[]);
assert.equal(samira.goalActionSteps.length,3);
assert.equal(samira.goalCompletion.targetId,'cs_shift_tray');
assert(cedar.perceptionRules.some(rule=>rule.on.actor_id===samira.id));
assert.equal(cedar.gameRules.profileId,'slice_of_life');
assert.equal(cedar.gameRules.modules.health,false);
assert.equal(cedar.gameRules.modules.inventory,true);
assert.equal(cedar.hudConfig.showClock,true);
assert.match(samira.playerLabel,/sound engineer in headphones/i);

const customizedCedar=definitions().find(world=>world.id==='cedar_station');
const customizedSamira=customizedCedar.entities.find(entity=>entity.id==='cs_samira');
customizedSamira.goal='Listen to the evening broadcast.';
assert(api.update(customizedCedar).skipped.includes('cs_samira.agenda'));
assert.equal(customizedSamira.goal,'Listen to the evening broadcast.');
assert.equal(customizedSamira.goalActionSteps,undefined);
assert.equal(customizedSamira.playerLabel,undefined);

const polishKeys=['playerLabel','playerDescription','dialogueTopics'];
function beforeIntroductions(world){
 const previous=copy(world);
 delete previous.bundledIntroductionRevision;
 for(const actor of previous.entities)for(const key of polishKeys)delete actor[key];
 return previous;
}
const prePolish=beforeIntroductions(cedar);
delete prePolish.hudConfig.showClock;
assert(api.update(prePolish).changed);
assert.deepEqual(prePolish.entities.find(entity=>entity.id===samira.id).dialogueTopics,samira.dialogueTopics);
assert.equal(prePolish.hudConfig.showClock,true);
assert(!api.update(prePolish).changed);

const changedIntroductions=beforeIntroductions(bell);
const eli=changedIntroductions.entities.find(entity=>entity.id==='bw_core_reporter');
const beth=changedIntroductions.entities.find(entity=>entity.id==='bw_core_librarian');
eli.name='Editor’s custom name';
beth.dialogueTopics=[{topic:'hours',reply:'We open at eight.'}];
api.update(changedIntroductions);
assert.equal(eli.dialogueTopics,undefined);
assert.equal(beth.playerLabel,undefined);
assert.deepEqual(beth.dialogueTopics,[{topic:'hours',reply:'We open at eight.'}]);

const customizedPlan=beforeIntroductions(cedar);
customizedPlan.hudConfig.showClock=false;
const customEngineer=customizedPlan.entities.find(entity=>entity.id===samira.id);
customEngineer.goalActionSteps[0].effect.payload.from_id='cs_platform';
api.update(customizedPlan);
assert.equal(customEngineer.playerDescription,undefined);
assert.equal(customizedPlan.hudConfig.showClock,false);

const vaelora=copy(worlds.find(world=>world.id==='world_vaelora_living_realm'));
delete vaelora.bundledCastLabelRevision;
const castActor=(world,id)=>world.entities.find(actor=>actor.id===id);
const reeve=castActor(vaelora,'vs_reeve');
const lady=castActor(vaelora,'vs_lady_mara');
const rook=castActor(vaelora,'vs_rook');
const ysabet=castActor(vaelora,'vs_ysabet');
const hester=castActor(vaelora,'vs_mother');
delete reeve.playerLabel;
reeve.name='Renamed reeve';
lady.playerLabel='The lady from my campaign';
rook.playerLabel='';
ysabet.playerLabel=null;
delete hester.playerLabel;
vaelora.entities=vaelora.entities.filter(actor=>actor.id!=='vs_chancellor');
assert(api.update(vaelora).changed);
assert(!Object.hasOwn(reeve,'playerLabel'));
assert.equal(lady.playerLabel,'The lady from my campaign');
assert.equal(rook.playerLabel,'');
assert.equal(ysabet.playerLabel,null);
assert.match(hester.playerLabel,/hawthorn staff/);
assert.equal(castActor(vaelora,'vs_chancellor'),undefined);
delete hester.playerLabel;
assert(!api.update(vaelora).changed);
assert(!Object.hasOwn(hester,'playerLabel'));

const bramble=definitions().find(world=>world.id==='world_policy_panic_bramble_pike');
const download=JSON.parse(fs.readFileSync(path.join(__dirname,'../Policy Panic at Bramble and Pike.horde_world'),'utf8'));
assert.deepEqual(download,bramble,'the downloadable Bramble template matches the built-in definition');
console.log('PASS five bundled Worlds, connected maps and origins, compatible schedules, playable plans and perception, legacy migration and author edits');
