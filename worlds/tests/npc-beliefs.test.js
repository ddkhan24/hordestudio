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
console.log('Passed personal belief revision, attribution, recall, and sensory boundaries.');
