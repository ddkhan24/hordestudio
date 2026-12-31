// Reduced from live OpenRouter playthroughs. No network or credentials.
'use strict';
const assert = require('node:assert/strict');
const intent = require('../worlds/resolved-intent');
const pov = require('../worlds/player-view');
const turns = require('../worlds/turn-context');
require('../worlds/app/scene-controls');
require('../worlds/model-client');
const { worldRequestSettings, compactIntentRetry } = globalThis.HordeWorldModelClient;
const { createLinnetReachWorld } = require('../worlds/bundled/linnet-reach');
const controls = globalThis.HordeWorldSceneControls;
const world = createLinnetReachWorld();
const resolveExit = (w, exit) => w.locations.find(place => place.id === exit.targetLocationId);
const session = { id: 'test', playerLocation: 'lr_dispatch', turnCount: 4,
    entityStates: {}, unlockedExits: {}, history: [] };
const references = [...world.locations, ...world.entities];
const settings = { kind: 'resolvedIntent', provider: 'openrouter',
    contextLimit: 32768, outputLimit: 8192, worldLimit: 4096 };
const flash = { model: 'deepseek/deepseek-v4-flash', max_tokens: 900 };
const aion = { model: 'aion-labs/aion-2.0', max_tokens: 900 };
assert.equal(worldRequestSettings(flash, settings).reasoning.effort, 'none');
for (const suffix of ['', '-1017', '-1214', ':nitro']) {
    const v41 = { model: 'deepseek/deepseek-v4.1-flash' + suffix, max_tokens: 830 };
    assert.equal(worldRequestSettings(v41, { ...settings, kind:'dialogueReply' }).reasoning.effort,'none');
    assert.equal(worldRequestSettings(v41, { ...settings, provider:'custom' }),v41);
    assert.equal(worldRequestSettings(v41, { ...settings, reasoning:true, kind:'main' }),v41);
    const explicit = { ...v41, reasoning: { effort: 'high' } };
    assert.equal(worldRequestSettings(explicit, settings),explicit);
}
const pro = { model:'deepseek/deepseek-v4.1-pro', max_tokens:830 };
assert.equal(worldRequestSettings(pro, settings),pro);
assert.equal(worldRequestSettings(aion, settings).reasoning.effort, 'minimal');
assert.equal(worldRequestSettings(aion, settings).max_tokens, 4096);
assert.equal(worldRequestSettings(aion, { ...settings, outputLimit: 1024 }).max_tokens, 1024);
assert.equal(worldRequestSettings(aion, { ...settings, contextLimit: 1250 }).max_tokens, 900);
assert.equal(worldRequestSettings(aion, { ...settings, provider: 'custom' }), aion);
assert.equal(worldRequestSettings(flash, { ...settings, reasoning: true, kind: 'main' }), flash);
const explicit = { ...flash, reasoning: { effort: 'high' } };
assert.equal(worldRequestSettings(explicit, settings), explicit);
const truncated = { choices: [{ finish_reason: 'length', message: { content: 'partial' } }] };
const prompt = { ...aion, messages: [{ role: 'system', content: 'original instructions' },
    { role: 'user', content: 'WORLD REFERENCES + PLAYER MESSAGE' }] };
const retry = compactIntentRetry(prompt, 'openrouter', truncated);
assert.deepEqual(retry.messages.at(-1), prompt.messages.at(-1));
assert(!JSON.stringify(retry).includes('partial'));
assert.equal(compactIntentRetry(prompt, 'openrouter', { choices: [{ finish_reason: 'stop' }] }), null);
assert.equal(compactIntentRetry({ ...prompt, ...flash }, 'openrouter', truncated), null);
assert.equal(compactIntentRetry(prompt, 'local', truncated), null);
const gemmaRetry = compactIntentRetry({...prompt,model:'google/gemma-4-31b-it'},'openrouter',truncated);
assert.deepEqual(gemmaRetry.messages.at(-1),prompt.messages.at(-1));
assert(!JSON.stringify(gemmaRetry).includes('partial'));
const proposal = (steps, input) => intent.normalizeProposal({ protocol: 'resolved_intent_v1', steps },
    { input, references, activeAddresseeIds: ['lr_mara'] });
const travel = { source_quote: 'I slip through the doorway into Dispatch House', kind: 'travel',
    destination_id: 'lr_dispatch' };
const gesture = { kind: 'gesture', source_quote: 'shaking rain off my sleeves' };
const input = travel.source_quote + ', ' + gesture.source_quote + '.';
const moving = proposal([travel, gesture], input);
assert.deepEqual(moving.steps.map(step => step.kind), ['travel', 'gesture']);
assert.equal(moving.steps[1].target_ids, undefined);
const utterance = "I'm sorry, I didn't catch your name. What do people call you?";
const speech = { source_quote: '“' + utterance + '” I ask the clerk.', kind: 'question', utterance,
    target_ids: ['lr_mara'], social_purpose: 'conversation' };
assert.equal(proposal([speech], speech.source_quote).steps[0].utterance, utterance);
const walk = { kind: 'travel', destination_id: 'lr_council_stairs', source_quote: 'I climb to Council Landing' };
const unlock = { kind: 'interaction', operation: 'unlock', source_quote: 'unlock the Registry Room door',
    target_id: 'door', to_state: 'unlocked', depends_on: [0] };
const stairs = walk.source_quote + ' and ' + unlock.source_quote;
const path = proposal([walk, unlock], stairs);
controls.groundDoors(path.steps, world, session, resolveExit);
assert.equal(path.steps[1].target_id, 'lr_registry_door');
assert.equal(path.steps[1].to_state, 'open');
const stand = { ...session, playerLocation: 'lr_council_stairs' };
const landing = pov.narrationContext(world, stand, resolveExit, []);
const blocked = [{ outcome: 'succeeded' }, { outcome: 'blocked', reason: 'required_item' }];
assert.match(pov.blockedDoor(path, blocked, landing, { locationName: 'Council Landing', scene: 'Rain.' }),
    /You reach Council Landing.*Rain.[\s\S]+locked.*Registry Key/);
assert.equal(pov.blockedDoor(path, [{ outcome: 'succeeded' }, { outcome: 'succeeded' }], landing, {}), '');
assert.match(pov.readRecord({ steps: [{ kind: 'observation' }] }, 'I listen at the door.', world, landing, []),
    /Nothing you can make out/);
assert.equal(pov.quietPassage('The light shifts.\n\n“New in, or renewing?”'), 'The light shifts.');
assert.equal(pov.quietPassage('The handle reads “WITNESSES”.'), 'The handle reads “WITNESSES”.');
const revisited = pov.narrationContext(world, session, resolveExit, [
    { id: 'a', role: 'dm', text: 'An earlier visitor.', location: 'lr_dispatch' },
    { id: 'b', role: 'dm', text: 'Outside.', location: 'lr_square' },
    { id: 'c', role: 'dm', text: 'The counter.', location: 'lr_dispatch' }
]);
assert.deepEqual(revisited.previous, ['The counter.']);
assert.deepEqual(path.steps[1].depends_on, [{ step_index: 0, outcome: 'succeeded' }]);
const cyclic = proposal([walk, { ...unlock, depends_on: [1] }], stairs);
assert(intent.validate(cyclic, { input: stairs, references }).errors.some(e => e.reason === 'invalid_intent_dependency'));
assert.deepEqual(turns.actionAffordances(world, session, 'lr_dispatch').doors, []);
session.unlockedExits.lr_registry_door = 'locked';
assert.equal(turns.actionAffordances(world, session, 'lr_council_stairs').doors[0].lock_state, 'locked');
session.unlockedExits.lr_registry_door = true;
assert.equal(turns.actionAffordances(world, session, 'lr_council_stairs').doors[0].lock_state, 'open');
const clerk = { id: 'lr_mara', name: 'a clerk with a red pencil', visible: true, reachable: true,
    privateCharacterName: 'Mara Vale', topics: [{ topic: 'your name', reply: 'I’m Mara Vale.' }] };
const draft = { actions: [{ kind: 'question', response: [{ speech: [{ speaker: 'player' }] }] }] };
assert(turns.conversationTarget({ steps: [speech] }, draft, [clerk]));
assert.equal(turns.conversationTarget({ steps: [speech] }, draft, [{ ...clerk, reachable: false }]), null);
assert.equal(turns.conversationTarget({ steps: [speech, walk] }, draft, [clerk]), null);
assert.equal(turns.conversationTarget({ steps: [{ ...speech, social_purpose: 'action_request' }] }, draft, [clerk]), null);
const observation = { steps: [{ kind: 'observation', source_quote: 'I glance back.' },
    { kind: 'observation', source_quote: 'Who’s actually here with me?' }] };
const glance = 'I glance back. Who’s actually here with me?';
assert.match(pov.visibleCompany(observation, glance, [clerk]), /the clerk with a red pencil/);
assert.doesNotMatch(pov.visibleCompany(observation, glance, [clerk]), /Mara|Vale/);
assert.match(pov.visibleCompany(observation, glance, [{ ...clerk, visible: false }]), /can’t see anyone/);
assert.equal(pov.visibleCompany({ steps: [speech] }, glance, [clerk]), '');
const compare = { steps: [{ kind: 'context', source_quote: 'I keep hold of the Flood Ledger' },
    { kind: 'observation', source_quote: 'compare the entries. What stands out?' }] };
const comparison = 'I keep hold of the Flood Ledger and compare the entries. What stands out?';
assert(turns.coversObservation(compare, comparison));
assert(!turns.coversObservation(compare, comparison.replace('and', 'and drop the key then')));
assert(!turns.coversObservation(compare, comparison + ' I walk away.'));
assert(!turns.coversObservation(moving, input));
const reply = { npc_id: 'lr_mara', quote: 'Mara Vale. I check the notices.' };
const say = (replies, question = utterance) => turns.dialogueParagraphs({ replies }, [clerk], question, 'en');
assert.equal(say([reply])[0].speech[0].quote, 'I’m ' + reply.quote);
assert.equal(say([reply], 'Who signed the card?')[0].speech[0].quote, reply.quote);
assert.equal(pov.introducedName({ name: 'Mara Vale' }, reply.quote), '');
assert.deepEqual(say([reply, reply]), []);
assert.deepEqual(say([{ ...reply, npc_id: 'lr_ivo' }]), []);
assert.deepEqual(say([{ ...reply, quote: '<world_turn_receipt>' }]), []);
const facts = () => pov.narrationContext(world, session, resolveExit, session.history);
const read = (question, items = [], steps = [{ kind: 'observation' }]) =>
    pov.readRecord({ steps }, question, world, facts(), items);
assert(!facts().room.items.some(item => item.id === 'lr_registry_key'));
const checkDrawer = 'I look into the open key drawer. What have I left in it?';
const drawerSteps = proposal([
    { kind: 'observation', source_quote: 'I look into the open key drawer', target_ids: ['lr_dispatch_drawer'] }
], checkDrawer);
assert.equal(drawerSteps.steps[0].target_id, 'lr_dispatch_drawer');
assert.equal(drawerSteps.steps[0].target_ids, undefined);
assert.match(read(checkDrawer), /closed.*can’t see inside/);
session.entityStates.lr_dispatch_drawer = { interactableState: 'open' };
assert.match(read(checkDrawer), /Registry Key/);
session.entityStates.lr_registry_key = { location: null, containerId: null };
assert.match(read(checkDrawer), /nothing inside/);
assert.doesNotMatch(read(checkDrawer), /paperclip/);
assert.match(read('I check the dispatch slot again.'), /signed Flood Ledger/);
const registry = pov.narrationContext(world, { ...session, playerLocation: 'lr_registry' }, resolveExit, []);
assert(!registry.room.items.some(item => item.id === 'lr_witness_slip'));
assert.doesNotMatch(JSON.stringify(registry.currentInteractables), /envelope|Witness Slip|certified/i);
session.entityStates.lr_press = { interactableState: 'protected review' };
assert.match(read('I check the dispatch slot again.'), /sealed receipt.*No second notice/);
assert.equal(read('I check the press and leave.', [], [{ kind: 'observation' }, walk]), '');
const pronoun = [
    { kind:'context', source_quote:'I keep my hands off the press.' },
    { kind:'question', source_quote:'The slot already took the slip, right?' },
    { kind:'observation', source_quote:'I lean closer to read it again.', target_id:'lr_press' }
];
const rereadPress = owner_id => read(pronoun.map(step=>step.source_quote).join(' '),
    [{id:'lr_witness_slip',owner_id}], pronoun);
assert.match(rereadPress('player'),/sealed receipt.*still have the Witness Slip/);
assert.doesNotMatch(rereadPress('lr_ivo'),/Witness Slip|still have/);
assert.equal(pov.readRecord({steps:pronoun},'I read it again.',world,registry,[]),'');
const follow = 'I check the dispatch slot again. Could a second notice go out?';
for (const blank of ['', '   ']) {
    const reread = proposal([
        { kind:'observation', source_quote:'I check the dispatch slot again.', target_id:'lr_press' },
        { kind:'observation', source_quote:'Could a second notice go out?', target_id:blank }
    ], follow);
    assert.equal(reread.steps[0].target_id,'lr_press');
    assert(!Object.hasOwn(reread.steps[1],'target_id'));
    assert.deepEqual(intent.validate(reread,{ input:follow, references }).errors,[]);
    assert.match(read(follow,[],reread.steps),/sealed receipt.*No second notice/);
    const open = 'I open it.';
    const invalid = proposal([{kind:'interaction', operation:'open', target_id:blank, source_quote: open}],open);
    assert(intent.validate(invalid,{input:open, references}).errors.length);
}
const held = [{ id: 'lr_flood_ledger', owner_id: 'player' }];
// A live interpreter assigned a silent reading question to a bystander.
const readAlone = "I read the Flood Ledger entries side by side. I can’t even say what the problem is.";
const privateQuery = 'Am I missing something or do those times not match?';
const readWith = (suffix, question=privateQuery) => intent.normalizeProposal({ protocol:'resolved_intent_v1', steps:[
    {kind:'observation',target_id:held[0].id,source_quote:readAlone},
    {kind:'question',target_ids:['lr_ivo'],source_quote:question,utterance:question,social_purpose:'conversation'}
]}, {input:readAlone+' '+suffix,references:[{id:held[0].id,type:'item'},{id:'lr_ivo',type:'npc'}]}).steps;
const silently = readWith(privateQuery);
assert.equal(silently[1].kind,'observation');
assert.match(read(readAlone+' '+privateQuery,held,silently),/Closed before warning/i);
assert.equal(readWith('I ask him, “'+privateQuery+'”')[1].kind,'question');
assert.equal(readWith('I ask him '+privateQuery)[1].kind,'question');
assert.equal(readWith('What do you think?', 'What do you think?')[1].kind,'question');
assert.match(read('I compare the signed Flood Ledger entries.', held), /signed times do not match/);
assert.doesNotMatch(read('I compare the signed Flood Ledger entries.', []), /signed times do not match/);
assert.doesNotMatch(read('I read the Witness Slip.'), /certified/i);
const event = { action_id: 'npc_goal_lr_ivo_4', turn: 4, committed: true, actor_id: 'lr_ivo',
    type: 'inventory', status: 'completed', location_id: 'lr_dispatch', item: 'lr_flood_ledger', action: 'pickup' };
session.turnEvents = [{ ...event, location_id: 'lr_intake' }, { ...event, committed: false },
    { ...event, turn: 3 }, { ...event, status: 'blocked' }, event];
const witnessed = pov.waitNotes(world, session);
assert.equal(witnessed.length, 1);
assert.match(witnessed[0], /ink-stained cuff picks up the Flood Ledger/);
assert.doesNotMatch(witnessed[0], /Ivo|Saye/);
const timed = { ...event, world_time:{absolute_minute:42} };
const leave = { ...event, type:'movement',from_location_id:'lr_dispatch',to_location_id:'lr_intake',
    world_time:{absolute_minute:43} };
session.turnEvents = [{...timed,action:'place'}, timed, leave];
const watch = pov.waitNotes(world, session).join(' ');
assert.match(watch,/ink-stained cuff sets down the Flood Ledger. Before leaving, the man picks up the Flood Ledger\./);
assert.doesNotMatch(watch,/Ivo|Saye|Intake/);
const twin = { type:'npc',id:'other',playerLabel:'a man with a blue hat' };
assert.match(pov.waitNotes({...world,entities:[...world.entities,twin]},session).join(' '),
    /Before leaving, the man with an ink-stained cuff/);
session.turnEvents = [timed,{...leave,world_time:{absolute_minute:68}}];
assert.equal(pov.waitNotes(world,session).length,2);
session.entityStates.lr_ivo = { hidden: true };
assert.deepEqual(pov.waitNotes(world, session), []);
// Patch an older seeded definition in place, preserving custom records
// and the entire saved timeline. Subsequent app starts must be no-ops.
const narrative = require('../worlds/narration');
const arrivalStep = { kind:'travel', destination_id:'lr_dispatch' };
const entry = { type:'movement', actor_id:'player', action_id:'walk', status:'completed',
    from_location_id:'lr_square', to_location_id:'lr_dispatch' };
const arrived = (steps, result = 'succeeded', moves = [entry]) => pov.confirmedArrival({ steps },
    { events:moves, outcomes:new Map([['walk',result],['aside','succeeded']]) }, 'lr_square',
    { locationId:'lr_dispatch',locationName:'Dispatch House' },'en');
const wipedFeet = [arrivalStep, {kind:'gesture'}];
assert.equal(arrived(wipedFeet),'You arrive at Dispatch House.');
assert.equal(arrived([{kind:'activity'},arrivalStep]),'You arrive at Dispatch House.');
assert.equal(arrived([{kind:'observation'},arrivalStep]),'You arrive at Dispatch House.');
assert.equal(arrived([{kind:'observation',target_id:'lr_press'},arrivalStep]),'');
assert.equal(arrived(wipedFeet,'blocked'),'');
assert.equal(arrived(wipedFeet,'succeeded',[{...entry,actor_id:'lr_ivo'}]),'');
assert.equal(arrived(wipedFeet,'succeeded',[{...entry,to_location_id:'lr_market'}]),'');
assert.equal(arrived([arrivalStep,{kind:'transfer'}]),'');
assert.equal(arrived([arrivalStep,{kind:'activity'}]),'');
assert.equal(arrived([arrivalStep,arrivalStep]),'');
// Run the same host binder used by /worlds/bind-turn. In a compiled
// turn context and an action can share a source span. Only the typed leg
// may change room, and a breath must not create a dynamic inventory item.
{
    const binding = require('../worlds/turn-binding');
    const eventFields = ['type','actor_id','status','from_location_id','to_location_id'];
    const contract = require('../worlds/scene-draft').schema({
        events:{type:'array',items:{type:'object',required:[],
            properties:Object.fromEntries(eventFields.map(k=>[k,{type:'string'}]))}}
    }, 'scene_draft_v3');
    const host = { turnId:'turn_attempt',prepareCertainEffects:true,resolvedActions:true,playerLocation:'lr_square',
        outputLanguage:'en',presentActorIds:['lr_mara'],dynamicDiscovery:{enabled:true},
        references:world.locations.map(({id,name})=>({id,name,type:'location'})) };
    const bind = (...actions) => {
        const result = binding.bind({protocol:'scene_draft_v3',actions},
            {...host,input:actions.map(a=>a.request).join(' ')},contract);
        assert(result.ok,JSON.stringify(result.errors));
        return result.draft;
    };
    const physical = request => ({kind:'physical',request,status:'resolved',response:[{text:'A pause.'}],effects:{}});
    const past = 'I walk right past the turn for Market Passage.';
    const enter = 'I duck into Dispatch House.';
    const typed = { ...physical(enter),kind:'travel',effects:{actor_move:[{actor_id:'player',to_location_id:'lr_dispatch'}]} };
    const result = bind(physical(past),typed);
    assert.deepEqual(result.actions.map(a=>a.action_effects),[{},typed.effects]);
    assert.deepEqual(result.events.map(e=>[e.from_location_id,e.to_location_id]),[['lr_square','lr_dispatch']]);
    assert.deepEqual(bind(physical('I take a breath.')).actions[0].action_effects,{});
    const recall = 'I can almost hear my brother saying, "Go west."';
    assert.deepEqual(bind(physical(recall)).speech,[]);
    assert.deepEqual(bind(physical(recall+' I say, "East."')).speech.map(s=>s.quote),['East.']);
    const reading = 'I read the Witness Slip.';
    const omitted = proposal([{kind:'context',source_quote:recall.split('"')[0].trim()},
        {kind:'observation',source_quote:reading,target_id:'lr_witness_slip'}],recall+' '+reading);
    assert.equal(omitted.steps[0].source_quote,recall);
    assert(!intent.recoverDialogue(recall,references));
    const second = 'What does it say?';
    const inspect = target => proposal([{kind:'observation',target_id:'lr_witness_slip',source_quote:reading},
        {kind:'question',target_ids:[target],source_quote:second,utterance:second}],reading+' '+second);
    assert.equal(inspect('lr_witness_slip').steps[1].kind,'observation');
    assert.equal(inspect('lr_mara').steps[1].kind,'question');
    const sequence = source => proposal([{kind:'other',source_quote:source},
        {kind:'travel',destination_id:'lr_dispatch',source_quote:enter}], source+' '+enter);
    for (const description of [past,'My sleeves are sticking to my wrists.','I take a breath.'])
        assert.equal(sequence(description).steps[0].kind,'context',description);
    for (const action of ['I walk past the turn and open the gate.','My sleeves are wet. I drop my key.'])
        assert.notEqual(sequence(action).steps[0].kind,'context',action);
    const watch = 'I watch the table for five minutes.';
    const forecast = 'I want to see who brings the ledger.';
    const waiting = [{kind:'wait',source_quote:watch}];
    const timed = proposal(waiting,watch+' '+forecast);
    assert.equal(timed.steps[0].minutes,5);
    assert.equal(timed.steps[1].source_quote,forecast);
    for (const other of ['I go east.', 'I open the door.', 'Unless she comes back.'])
        assert.equal(proposal(waiting,watch+' '+other).steps[0].minutes,undefined);
}
const aside = 'I lower my voice.';
const words = "Hey, sorry. Who gets hurt if I put the names up? And what's your name?";
const line = aside + ' "' + words + '"';
const repaired = intent.normalizeProposal({protocol:'resolved_intent_v1',steps:[
    {kind:'activity',source_quote:aside,activity:'lowering voice'},
    {kind:'question',source_quote:"'"+words+"'",target_ids:['lr_mara'],utterance:"who','social_purpose:conversation"}
]}, {input:line});
assert.equal(repaired.steps[0].kind,'gesture');
assert.equal(repaired.steps[1].utterance,words);
assert.equal(repaired.steps[1].source_quote,'"'+words+'"');
assert.equal(intent.isDialogueAside('I hold up the witness slip.'),false);
assert.equal(narrative.asideQuestion(world,session,'I nod. "Would you open the case?"'),null);
const longRead = {steps:[
    {kind:'wait',source_quote:'I wait for a minute.'},
    {kind:'context',source_quote:'I worry about the press.'},
    {kind:'observation',source_quote:'I read the Witness Slip again.',target_ids:['lr_witness_slip']},
    {kind:'question',source_quote:'What does it say about the warning bell?'}
]};
const thought = 'It sounds like posting the names would be the fastest way to get an answer, and I can see why somebody would want to do it. But the witness probably had a reason for cutting out the name, and I really do not fancy getting them in trouble.';
const mixed = value => proposal([{kind:'activity',source_quote:value,activity:'considering a choice'},
    longRead.steps[2]],value+' '+longRead.steps[2].source_quote);
assert.equal(mixed(thought).steps[0].kind,'context');
assert.equal(mixed(thought+' Then I walk away.').steps[0].kind,'activity');
const readingText = longRead.steps.map(step=>step.source_quote).join(' ');
const readSlip = positions => pov.readRecord(longRead, readingText,world,
    {describe:item=>item.description,currentInteractables:[]},positions);
assert.match(readSlip([{id:'lr_witness_slip',owner_id:'player'}]),/relayed before the warning bell/);
assert.doesNotMatch(readSlip([{id:'lr_witness_slip',owner_id:'lr_mara'}]),/relayed before/);
assert.doesNotMatch(readSlip([]),/relayed before/);
const bundled = require('../assets/worlds/bundled-content');
const v4 = createLinnetReachWorld();
v4.linnetReachRevision=4;
const oldItem = id => v4.entities.find(e=>e.id===id);
delete oldItem('lr_flood_ledger').properties.visibleDescription;
oldItem('lr_registry_key').properties.visibleDescription = 'Player edit.';
assert(bundled.update(v4).changed);
assert(oldItem('lr_flood_ledger').properties.visibleDescription);
assert.equal(oldItem('lr_registry_key').properties.visibleDescription,'Player edit.');
assert.equal(bundled.update(v4).changed,false);
const installed = createLinnetReachWorld();
delete installed.linnetReachRevision;
installed.hudConfig.timeStep = 2;
const cabinet = installed.entities.find(item => item.id === 'lr_witness_cabinet');
const slip = installed.entities.find(item => item.id === 'lr_witness_slip');
cabinet.description = 'A linen-lined box with one unmarked envelope.';
slip.description = 'Edited by player.';
installed.sessions = [{ inventory: ['lr_registry_key'], playerLocation: 'lr_registry', history: [{ text: 'Private' }] }];
const before = JSON.stringify(installed.sessions);
const result = bundled.update(installed);
assert(result.changed && result.skipped.includes('lr_witness_slip.description'));
assert.equal(installed.hudConfig.timeStep, 1);
assert.equal(slip.description, 'Edited by player.');
assert.doesNotMatch(cabinet.description, /envelope/);
assert.equal(JSON.stringify(installed.sessions), before);
assert.equal(bundled.update(installed).changed, false);
const prior = createLinnetReachWorld();
prior.linnetReachRevision = 2;
const teaKeeper = prior.entities.find(row => row.id === 'lr_jun');
teaKeeper.playerDescription = 'A tea keeper knocks flour from his apron before he touches the handle of a cup.';
teaKeeper.description = 'Custom character.';
assert(bundled.update(prior).changed);
assert.doesNotMatch(teaKeeper.playerDescription, /handle of a cup/);
assert.equal(teaKeeper.description, 'Custom character.');
assert.equal(bundled.update(prior).changed, false);
console.log('PASS Linnet Reach model routing, movement, dialogue, limited knowledge and witnessed delivery');
