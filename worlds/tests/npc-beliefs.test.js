'use strict';
const assert = require('node:assert/strict');
const model = require('../npc-beliefs');
const heard = (text, speaker = 'player', id = text) => ({ text, sourceType: 'told', sourceNpcId: speaker, id });
const first = heard('The Flood Ledger is in Dispatch House.');
const correction = heard('I was wrong. The Flood Ledger is in the Registry Room.');
const where = 'Where is the Flood Ledger?';
for (const s of ['Is the ledger in Dispatch House?', 'I wish the ledger was there.',
    'Suppose the ledger is in Dispatch House.', 'It is not in the registry.', 'Take that ledger.']) {
    assert.equal(model.assertion(s), null);
}
const local = [first, correction];
assert.deepEqual(model.project(local).active, [correction]);
assert.equal(model.recall(local, where).corrected, true);
assert.equal(model.recall(JSON.parse(JSON.stringify(local)), where).value, 'in the Registry Room');
assert.equal(model.recall([first], where).basis, 'the player told me');
assert.equal(model.recall([], where), null);
assert.equal(model.recall([{...first, allowedToShare:false}], where), null);
assert.equal(model.recall([{...first, msgId:'transcript'}], where), null);
assert.equal(model.recall([{...first, contradicted:true}], where), null);
assert.equal(model.recall([heard('I think the flood ledger is in Dispatch House.')], where).tentative, true);
const w = {entities:[{id:'book',name:'Flood Ledger'},{id:'desk',name:'desk'}]};
const seen = { text:'put down',sourceType:'witnessed',id:'sight',belief:model.physical(w,
    {type:'inventory',status:'completed',item_id:'book',anchor_id:'desk',relation:'on'}) };
assert.equal(model.recall([...local,seen],where).value,'on desk');
assert.equal(model.recall([seen,first],where).tentative,true);
assert.equal(model.recall([seen,first],where).basis,'last witnessed');
const relay = {...heard(first.text,'friend','relay'), originNpcId:'player',originObservationId:first.id};
assert.deepEqual(model.project([...local,relay]).active,[correction]);
assert.equal(model.recall([relay],where).basis,'second-hand report');
assert.equal(model.recall([heard('The door is locked.')],where),null);
for (const state of [{canHear:false},{deaf:true},{status:'asleep'},{journey:{}},{senses:{hearing:false}}]) {
    assert.equal(model.canSense({},state,'hearing'),false);
}
assert.equal(model.canSense({}, {}, 'hearing'),true);
assert.equal(model.canSense({properties:{blind:true}}, {}, 'sight'),false);
const perception = require('../perception');
const crowd = {entities:['present','sleeping','away','blind','moving'].map(id => ({id,type:'npc'}))};
const scene = {entityStates:{present:{location:'hall'},sleeping:{location:'hall',asleep:true},
    away:{location:'office'},blind:{location:'hall',canSee:false},moving:{location:'hall',journey:{}}}};
const act = {actor_id:'player',type:'inventory',status:'completed',location_id:'hall'};
assert.deepEqual(perception.localWitnesses(crowd,scene,act),['present']);
assert.deepEqual(perception.localWitnesses(crowd,{...scene,playerState:{hidden:true}},act),[]);
assert.deepEqual(model.project([{text:'old conversation',sourceType:'unknown'}]).active,[]);
assert.equal(model.canSense({}, {status:'sleeping'}, 'speech'),false);
const prior={...first,turn:2};
const short={...heard("No, wait — I was wrong. It's in the Registry Room."),turn:4};
short.belief=model.deliveredClaim(short,[prior]);
assert.equal(model.recall([prior,short],where).value,'in the Registry Room');
assert.equal(model.deliveredClaim({...short,turn:8},[prior]),null);
for (const row of [{...prior,sourceNpcId:'someone'}, {...prior,contradicted:true},
    {...prior,allowed_to_share:false}, {...prior,sourceObservationId:'second-hand'}])
    assert.equal(model.deliveredClaim(short,[row]),null);
const other={...heard('The ticket is at the pier.'),turn:3};
assert.equal(model.deliveredClaim(short,[prior,other]),null);
for (const text of ["I was mistaken. The Flood Ledger's in the Registry Room.",
    "The Flood Ledger isn’t in Dispatch House. It’s in the Registry Room.",
    'Actually, the Flood Ledger is in the Registry Room, not Dispatch House.'])
    assert.equal(model.assertion(text)?.value, 'in the Registry Room');
for (const text of ['No ledger is in Dispatch House.', 'It is in the Registry Room.',
    'The Flood Ledger is not in Dispatch House.', 'Maybe the ledger is at the wharf.'])
    assert.equal(model.assertion(text), null);
assert.equal(model.recall([prior,short],'Where’s the ledger?').value,short.belief.value);
assert.equal(model.recall([prior,heard('The bell ledger is missing.')],'Where is the ledger?'),null);
const exchange=[{role:'player',text:where},{role:'self',text:'You told me.'}];
assert.equal(model.recall(local,'How do you know?',exchange).basis,'the player told me');
assert.equal(model.recall(local,'How do you know?',[]),null);
assert.equal(model.recall(local,'How do you know?',[...exchange,{role:'other',text:where}]),null);
assert.equal(model.canSense({properties:{mute:true}}, {}, 'speech'),false);
require('../memory/episodic');
const episodic=globalThis.HordeWorldEpisodicMemory.create({getCurrentWorldSession:()=>({entityStates:{a:{observations:local}}})});
assert.deepEqual(episodic.getObservationWindow('a'),[correction]);
const narration=require('../narration');
const listener={id:'a',name:'Anna',nameKnown:true,knowledge:[],topics:[],recollection:model.recall(local,where)};
for(const quote of ['You said it’s not in the Registry Room.', 'You told me. I saw it in the Registry Room.']){
    const answer=narration.dialogueLine({quote},listener,where,'en');
    assert.notEqual(answer,quote);
    assert.match(answer,/Registry Room/);
}
const hearing={...crowd,entities:[...crowd.entities,{type:'npc',id:'foreign',sessionOrigin:'elsewhere'}],
    locations:[{id:'hall'}],perception:{channels:{hearing:{enabled:true}}},
    perceptionRules:[{on:{type:'inventory'},stimuli:[{channel:'hearing',strength:2,
        text:'The player rang the bell.',identifiesActor:true,hiddenText:'The bell rang.'}]}]};
const arrivals=perception.perceiveConfirmedEvent(hearing,{...scene,id:'here',playerState:{hidden:true},
    entityStates:{...scene.entityStates,foreign:{location:'hall'}}},{...act,id:'checked'});
assert.deepEqual(arrivals.map(row=>row.npcId),['present','blind']);
assert(arrivals.every(row=>row.observation.text==='The bell rang.'));
const signal = {text:'A single bell rings.',channel:'hearing',sourceType:'witnessed',
    belief:{subject:'the bell',value:'a warning',guess:true}};
const ringing='What did the bell mean?';
const uncertain=narration.dialogueLine({quote:'I saw Tessa. She rang it.'},
    {...listener,recollection:model.recall([signal],ringing)},ringing,'en');
assert.doesNotMatch(uncertain,/Tessa/);
assert.match(uncertain,/guess/);
assert.equal(model.recall([prior,{...heard('The second ledger is missing.'),allowedToShare:false}],
    'Where is the ledger?'),null);
const context=require('../turn-context');
const proposal={action_results:[{action_id:'one',outcome:'succeeded'}],confirmed_effects:[],
    events:[{action_id:'one',type:'observation',source_type:'told',source_npc_id:'player',
        actor_id:'listener',status:'completed',observation:first.text}],
    speech_attributions:[{speaker:'player',listeners:[],action_id:'one',statement:first.text}]};
assert(!context.sceneMemory(proposal,'test','hall',1).records.some(row=>row.actor==='listener'));
proposal.speech_attributions[0].listeners.push('listener');
assert(context.sceneMemory(proposal,'test','hall',1).records.some(row=>row.actor==='listener'));
console.log('Passed personal belief revision, attribution, recall, and sensory boundaries.');
