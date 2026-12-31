'use strict';
const assert = require('node:assert/strict');
const sim = require('../worlds/rpg-simulation');
require('../worlds/world-time');
require('../worlds/perception');
require('../worlds/player-view');
require('../worlds/npc-personality');
const social = require('../worlds/npc-social');
const writing = require('../worlds/narration');
const dialogue = require('../worlds/turn-context');
const bundles = require('../assets/worlds/bundled-content');
const { definitions } = require('./bundled_world_fixtures');
const worlds = definitions();
const key = (a,b) => [a,b].sort().join('|');
let people = 0, ties = 0;
assert.equal(worlds.length,8);
for (const world of worlds) {
    bundles.update(world);
    const saved = JSON.stringify(world);
    assert.equal(bundles.update(world).changed,false);
    assert.equal(JSON.stringify(world),saved);
    assert(social.enabled(world),world.id);
    const npcs = world.entities.filter(n => n.type === 'npc');
    const linked = new Set(world.relationships.flatMap(r => [r.a || r.sourceNpcId,r.b || r.targetNpcId]));
    for (const n of npcs) assert(linked.has(n.id),n.id);
    const ids = new Set(world.entities.map(n => n.id));
    assert.equal(ids.size,world.entities.length);
    for (const id of linked) assert(npcs.find(n => n.id === id),id);
    people += npcs.length;
    ties += world.relationships.length;
    const dispute = world.socialRules.disputes[0];
    const [a,b] = dispute.bids;
    const item = world.entities.find(n => n.id === dispute.itemId);
    assert.equal(item.startLocation,dispute.room);
    assert.notEqual(a.purpose,b.purpose);
    for (const bid of dispute.bids) assert(world.entities.some(n => n.id === bid.stand && n.properties?.supportsItems));
    // The lower priority actor can win by calling in a debt in any setting.
    const [high,low] = a.drive > b.drive ? [a,b] : [b,a];
    const session = { id:'other',playerLocation:'elsewhere',inventory:[],turnEvents:[],turnCount:1,
        entityStates:Object.fromEntries([a,b].map(x => [x.id,{location:dispute.room}])) };
    const cast = npcs.filter(n => n.id === a.id || n.id === b.id);
    const ordinary = structuredClone(session);
    social.tick(world,ordinary,1,cast);
    assert.equal(ordinary.entityStates[high.id].socialLife.plan.type,'collect');
    assert.equal(ordinary.turnEvents.length,0);
    const data = session.entityStates[high.id].socialLife = { memories:[], ties:[{id:low.id,owes:1}] };
    social.tick(world,session,1,cast.reverse());
    assert.equal(session.entityStates[low.id].socialLife.plan.type,'collect');
    assert.equal(data.ties[0].owes,0);
    assert.equal(data.memories[0].kind,'repaid');
    assert(!JSON.stringify(data.memories).includes(low.purpose));
    const before = JSON.stringify(session);
    social.tick(world,session,1,cast);
    assert.equal(JSON.stringify(session),before);
}
console.log('PASS',people,'residents and',ties,'authored ties, eight reversible claims and repeat-safe migration');
const old = definitions().find(w => w.id === 'world_bellwether_2005');
const edited = {a:'bw_resident_1_a',b:'bw_resident_1_y',score:-17,label:'My edit'};
old.relationships = [edited];
bundles.update(old);
assert.equal(old.relationships.filter(row => row.a?.startsWith('bw_resident_') && row.b?.startsWith('bw_resident_')).length,120);
assert.deepEqual(old.relationships[0],edited);
old.entities = old.entities.filter(n => n.id !== old.socialRules.disputes[0].itemId);
assert.equal(bundles.update(old).changed,false);

const cedar = worlds.find(w => w.id === 'cedar_station');
const d = cedar.socialRules.disputes[0];
const crew = d.bids.map(b => cedar.entities.find(n => n.id === b.id));
const [porter,cyclist] = crew;
const fresh = () => ({ id:'one',turnCount:1,playerLocation:d.room,inventory:[],turnEvents:[],
    entityStates:Object.fromEntries(crew.map(n => [n.id,{ location:d.room,disposition:54 }])),
    npcRelationships:{ [key(porter.id,cyclist.id)]:{score:-31,label:'old grudge'} } });
for (const patch of [{status:'dead'},{status:'sleeping'},{asleep:true},{journey:{}},{hidden:true},
    {location:'cs_lobby'},{followingPlayer:true},{goalAutonomy:'paused'},{pinnedUntilTurn:3}]) {
    const s = fresh();
    Object.assign(s.entityStates.cs_ren,patch);
    social.tick(cedar,s,1,crew);
    assert(!s.entityStates.cs_otis.socialLife,JSON.stringify(patch));
}
for (const patch of [{playerEntityId:'cs_ren'},{encounter:{npcId:'cs_ren',status:'active'}}]) {
    const s = Object.assign(fresh(),patch);
    social.tick(cedar,s,1,crew);
    assert(!s.entityStates.cs_otis.socialLife);
}
const watching = fresh();
const third = { ...cedar.entities.find(n => n.id === 'cs_samira'), goalActionSteps:[] };
watching.entityStates[third.id] = {location:d.room};
watching.npcRelationships['cs_ren|cs_samira'] = {score:30};
const asleep = structuredClone(watching);
asleep.entityStates.cs_samira.asleep = true;
social.tick(cedar,asleep,1,[...crew,third]);
assert(!asleep.entityStates.cs_samira.socialLife);
social.tick(cedar,watching,1,[...crew,third]);
const observing = watching.entityStates.cs_samira.socialLife;
assert.equal(observing.plan.type,'check_in');
const observation = social.recollection(cedar,watching,third,'What happened with the Canvas Rain Cover?');
assert(observation.observedOnly);
assert.equal(writing.dialogueLine({ quote: 'I saw who got the card. I bought coffee.',
    spare: 'They were squabbling over the cover. I had a coffee.' },
    { id:third.id, name:'Witness', knowledge:[], topics:[], socialMemory:observation },
    'What did you see?', 'en'), 'They were squabbling over the cover.');
assert(!/mail|cable/.test(JSON.stringify(observation)));
social.tick(cedar,watching,2,[...crew,third]);
assert.equal(observing.plan.type,'support');
watching.entityStates.cs_ren.location = 'cs_platform';
assert(!social.spendTime(cedar,watching,third,3));
const disabled = fresh();
social.tick({...cedar,gameRules:{modules:{relationships:false}}},disabled,1,crew);
assert.deepEqual(disabled,fresh());
const s = fresh();
social.tick(cedar,s,1,crew);
const one = s.entityStates.cs_otis.socialLife, two = s.entityStates.cs_ren.socialLife;
assert.equal(one.memories[0].kind,'contested');
assert(two.ties[0].opinion < one.ties[0].opinion);
assert.equal(s.npcRelationships['cs_otis|cs_ren'].label,'old grudge');
assert.equal(s.entityStates.cs_otis.disposition,54);
assert.equal(social.allowedToShare(s,porter.id,cyclist.id),false);
assert.equal(social.action(cedar,s,porter,1),null);
const proposal = social.action(cedar,s,porter,2);
assert.equal(proposal.effect.payload.from_id,d.room);
assert.equal(one.memories.length,1);
s.inventory = [{id:d.itemId}];
s.entityStates[d.itemId] = {location:null};
assert.equal(social.action(cedar,s,porter,2),null);
assert.equal(one.plan.type,'seek_ally');
assert.equal(one.memories.length,1);
assert.equal(sim.ledger(cedar,s).items.get(d.itemId).ownerId,'player');
assert.equal(social.recollection(cedar,fresh(),porter,'What happened?'),undefined);
assert.equal(social.recollection(cedar,s,porter,'Where is the Canvas Rain Cover now?'),undefined);
const memories = social.recollection(cedar,s,porter,'Why did you want the Canvas Rain Cover?');
assert(memories.facts[0].includes('cable reel'));
assert(!JSON.stringify(memories).includes('mail run'));
assert(!JSON.stringify(memories).includes(cyclist.name));
assert.equal(social.question(cedar,s,'I ask the porter with orange bootlaces, “Can you take the cover?”'),null);
assert.equal(social.recollection(cedar,s,porter,'Do you trust me?'),undefined);
assert.equal(social.recollection(cedar,s,porter,'How much is the Canvas Rain Cover?'),undefined);
assert.equal(social.question(cedar,s,'I ask the porter with orange bootlaces, “Where are the trains?”'),null);
const labels = new Map([['cs_samira','Samira'],['cs_ren','Ren']]);
assert.equal(social.recollection(cedar,s,porter,'Do you trust Samira?',labels),undefined);
assert.equal(social.recollection(cedar,s,porter,'Do you trust Ren?',labels).about,'Ren');
const person = { id:porter.id,name:porter.playerLabel,knowledge:[],topics:[],socialMemory:memories };
const reply = { npc_id:porter.id, quote:'You let me use the cover for my cable reel. We argued.',
    spare:'I wanted the cover for the cable reel. We argued.' };
assert.equal(writing.dialogueLine(reply,person,'Why?','en'),reply.spare);
const parsed = dialogue.dialogueParagraphs({replies:[reply,reply]},[person],'Why?','en');
assert.equal(parsed.length,1);
assert.equal(parsed[0].speech[0].speaker,porter.id);
assert(!parsed[0].text.includes('You let me'));
const misleading = {quote:'I used the cover for the cable reel. We argued over it.',spare:''};
assert.equal(writing.dialogueLine(misleading,person,'Why?','en'),memories.memoryLine);
const why = 'Why did you want the Canvas Rain Cover?';
const brief = { quote: 'I needed it to keep the cable reel dry.' };
assert.equal(writing.dialogueLine(brief,person,why,'en'),brief.quote);
assert.equal(writing.dialogueLine(brief,person,'Who went first?','en'),memories.memoryLine);
for (const quote of ['I wanted it to keep the cable reel dry and took it.',
    'I grabbed the cover for the cable reel.', 'I wanted the cable reel dry but they won.'])
    assert.equal(writing.dialogueLine({quote},person,why,'en'),memories.memoryLine);
const mixed = { quote:'Needed it to keep the cable reel dry. We argued, but they stood aside.' };
assert.equal(writing.dialogueLine(mixed,person,why,'en'),'Needed it to keep the cable reel dry.');
const aside = { quote: 'You sound nosy; I wanted it for the cable reel. We argued.' };
assert.equal(writing.dialogueLine(aside,person,why,'en'),'I wanted it for the cable reel. We argued.');
for (const tail of [', but I kept thinking about the weather.', ', and I still think about the rain.']) {
    const line = 'To keep the cable reel dry. We argued over first use';
    assert.equal(writing.dialogueLine({ quote: line + tail },person,'Why?','en'),line+'.');
}
console.log('PASS co-presence, pause, competing priorities, privacy, interruption and dialogue grounding');

// Free decisions continue after the authored conflict. Turn histories can
// be trimmed or cloned without forgetting an outstanding favor.
const plain = { ...cedar, socialRules:{enabled:true}, settings:{npcPersonality:{enabled:true}} };
const task = fresh();
const link = task.npcRelationships['cs_otis|cs_ren'];
link.score = 31;
const tick = (ss,m) => {
    const spent = new Set(crew.filter(n => social.spendTime(plain,ss,n,m)).map(n => n.id));
    social.tick(plain,ss,m,crew,{spent});
};
tick(task,10);
assert.equal(task.entityStates.cs_otis.socialLife.plan.type,'await_help');
assert.equal(task.entityStates.cs_ren.socialLife.plan.type,'support');
assert.equal(link.score,31);
const missed = structuredClone(task);
missed.entityStates.cs_ren.location = 'cs_platform';
tick(missed,32);
assert.equal(missed.entityStates.cs_otis.socialLife.memories.at(-1).kind,'missed');
assert(missed.npcRelationships['cs_otis|cs_ren'].score < 31);
assert(!missed.entityStates.cs_ren.socialLife.memories.some(m => m.kind === 'missed'));
tick(task,11);
assert.equal(task.entityStates.cs_otis.socialLife.ties[0].owes,1);
assert(task.entityStates.cs_otis.personalityState.emotions.gratitude.intensity > 0);
assert.equal(link.score,35);
assert(social.recollection(plain,task,porter,'Do you owe anyone a favor?',labels).iOweAFavor);
assert(social.recollection(plain,task,cyclist,'Who owes you a favor?',labels).theyOweMeAFavor);
const reloaded = JSON.parse(JSON.stringify(task));
reloaded.turnEvents = [];
tick(reloaded,1500);
assert.equal(reloaded.entityStates.cs_ren.socialLife.plan.type,'await_help');
tick(reloaded,1501);
assert.equal(reloaded.entityStates.cs_otis.socialLife.ties[0].owes,0);
assert.equal(reloaded.entityStates.cs_otis.socialLife.memories.at(-1).kind,'returned');
assert.equal(task.entityStates.cs_otis.socialLife.ties[0].owes,1);
const overworked = fresh();
overworked.npcRelationships['cs_otis|cs_ren'].score = 35;
overworked.entityStates.cs_ren.needs = {rest:93};
overworked.entityStates.cs_otis.goalStatus = 'active';
overworked.entityStates.cs_otis.socialLife = {memories:[],ties:[],plan:{type:'seek_ally',other:'absent',due:200,created:0}};
tick(overworked,15);
assert.equal(overworked.entityStates.cs_otis.socialLife.memories[0].kind,'refused');
assert.equal(overworked.entityStates.cs_otis.socialLife.plan.type,'seek_ally');
// No scripted contacts. After a refusal, seek the person who actually
// helped, at the last meeting place, even if they have moved elsewhere.
const lookup = structuredClone(task);
lookup.entityStates.cs_otis.location = 'cs_lobby';
lookup.entityStates.cs_otis.needs = {social:100};
lookup.entityStates.cs_ren.location = 'cs_platform';
lookup.entityStates.cs_samira = {location:'cs_lobby', needs:{rest:95}};
const station = cedar.entities.filter(n => n.type === 'npc');
social.tick(plain,lookup,200,station);
assert.equal(lookup.entityStates.cs_otis.socialLife.memories.at(-1).kind,'refused');
const visit = social.visit(plain,lookup,porter,211,(a,b) => [a,'cs_platform',b]);
assert.equal(visit.effect.payload.to_location_id,'cs_platform');
assert.equal(lookup.entityStates.cs_otis.socialLife.visit.other,'cs_ren');
assert.equal(lookup.entityStates.cs_otis.socialLife.visit.place,'cs_yard');
assert.equal(lookup.entityStates.cs_ren.location,'cs_platform');
// Meeting a trusted contact in transit pauses the routine. If they
// cannot help, continue the journey instead of repeating the first edge.
const traveller = lookup.entityStates.cs_otis;
traveller.location = 'cs_platform';
lookup.npcRelationships['cs_otis|cs_ren'].score = 90;
assert.equal(social.visit(plain,lookup,porter,212,(a,b) => [a,b]),null);
assert(social.visiting(traveller,212));
const afterPause = social.visit(plain,lookup,porter,217,(a,b) => [a,b]);
assert.equal(afterPause.effect.payload.to_location_id,'cs_yard');
traveller.location = 'cs_yard';
social.reached(traveller,218);
assert(social.visiting(traveller,220));
assert(!social.visiting(traveller,224));
traveller.needs.rest = 90;
assert(!social.visiting(traveller,220));
const retained = structuredClone(s);
retained.npcRelationships['cs_otis|cs_ren'].score = 80;
for (let day=1;day<50;day++) {
    tick(retained,day*1440);
    tick(retained,day*1440+1);
}
retained.turnEvents = [];
const long = retained.entityStates.cs_otis.socialLife;
assert.equal(long.memories.length,24);
assert.equal(long.memories[0].kind,'contested');
assert.deepEqual(social.recollection(plain,retained,porter,'What happened with the Canvas Rain Cover?').facts,memories.facts);
console.log('PASS trust, missed commitments, repayment, emotions, refusal and selective recall after 49 days');
