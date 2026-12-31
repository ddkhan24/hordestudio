'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const base = '../infrastructure/labs/tinybrain/';
const engine = require(base+'engine.js');
const service = require(base+'service.js');
const binding = require('../worlds/action-binding.js');
const bytes = fs.readFileSync(require.resolve(base+'model.bin'));
const digest = crypto.createHash('sha256').update(bytes).digest('hex');
assert(fs.readFileSync(require.resolve(base+'worker.js'),'utf8').includes(digest));
const model = engine.create(new Uint8Array(bytes).buffer);
const state = { playerLocation:'home', outfit:'Blue shirt, jeans and boots', inventory:[], equipment:{body:null} };
const route = (name,id,exitIndex,direction) => ({target:{name,id},exitIndex,direction});
const room = {
    routes:[route('Front Yard','yard',0,'out'),route('Dispatch House','office',1,'east'),
        route('Observatory','tower',2,'up'),route('Loading Bay','bay',3,'down')],
    items:[{id:'m1',name:'Red mug'},{id:'m2',name:'Blue mug'}],
    inventory:true,held:[{id:'m3',name:'Tea cup'}],fixtures:[{id:'support',name:'Kitchen Table'}],
    destinations:[{id:'support',relation:'on'}], transitions:[],doors:[],modules:{inventory:true,equipment:true}
};
const bind = (text, result) => binding.bind(room,state,result || model.classify('world',text),text);
const unchanged = JSON.stringify([state,room]);
// Natural phrasing observed during the Linnet Reach campaigns.
const streets = {...room,routes:[route('Dispatch House','office',0,'inside'),route('Market Passage','market',1,'north'),
    route('Steam & Salt','tea',2,'west'),route('Council Landing','stairs',3,'up')]};
for (const text of [
    'I take a breath, wondering how much she knows.',
    'I stand here. In my head I say, "Go east."',
    'I walk right past the turn for Market Passage and duck into Dispatch House.',
    'I look over at the clerk, trying to get a read on her.',
    'I take the stairs, or so I tell him. "We both know better."',
    'I open my mouth to say something, then think better of it.',
    'I go to the door but stop short of the threshold.'
]) {
    const prediction = model.classify('world',text);
    assert(binding.storyReason(prediction,text), text);
    assert(!binding.needsChoice(prediction,text), text);
}
for (const text of ['I go north or south.', 'I head there.', 'I walk east into Market Passage.', 'I go back.']) {
    const prediction = model.classify('world',text);
    assert(!binding.storyReason(prediction,text), text);
    assert(binding.needsChoice(prediction,text), text);
}
for (const [draft, normalized] of [
    ['I walk into the orchid room and check my surroundings.', 'I walk into the orchid room and look around.'],
    ['I slip off my windbreaker and put it on again.', 'I slip off my windbreaker and put it back on.']
]) {
    const command = binding.commandText(draft, streets);
    assert.equal(command, normalized);
    assert(binding.plan(model.classify('world',command), command)?.automatic);
    for (const guarded of ['“'+draft+'”', 'If it rains, '+draft, draft+' I hesitate.', draft.replace(' and ', ' or ')])
        assert.equal(binding.commandText(guarded, streets), guarded);
}
const assist = text => {
    const command = binding.commandText(text,streets);
    const result = model.classify('world',command);
    return binding.automaticStep({...result,text:command}) && binding.bind(streets,state,result,command);
};
assert.equal(assist("I'm not going into Dispatch House. I keep walking north into Market Passage, shoulders hunched against the rain.").locationId,'market');
assert.equal(assist('ok, i go inside dispatch house').locationId,'office');
assert.equal(assist('I walk west to Steam & Salt.').locationId,'tea');
assert.equal(assist('I run back up the stairs.').locationId,'stairs');
for (const ambiguous of [
    'I go back.', 'I walk east into Market Passage.', 'I go north or south.',
    'I walk toward Dispatch House but stop at the door.',
    'I take the stairs if nobody objects.', 'I run back up the stairs, then change my mind.',
    'I say, "I walk north to Market Passage."',
    "I'm not going into Dispatch House. I walk into Dispatch House.",
    'I go inside Dispatch House. ' + 'Hold on. '.repeat(70) + 'I never move.'
]) assert(!assist(ambiguous),ambiguous);
const stash = {id:'stash',name:'Travel Case',interactable:{initialState:'closed'}};
const cabinet = {...room,fixtures:[stash],transitions:[{object:stash,to:'open'}]};
const open = {label:'open',score:1,spans:{item:['travel case']}};
const unlock = () => binding.bind(cabinet,state,open,'I open the Travel Case.');
assert.equal(unlock().id,'stash');
for (const rule of [{explicitChoice:true},{requiredItem:'Key'},{check:true},{actionLabel:'Decide'},{cost:2}]) {
    cabinet.transitions = [{object:stash,to:'open',...rule}];
    assert(!unlock());
}

assert.equal(bind('I step into the front yard.').locationId,'yard');
assert.equal(bind('I make my way to Dispatch House.').locationId,'office');
assert.equal(bind('I go back downstairs to the loading bay.').locationId,'bay');
assert(!bind('I go up to the loading bay.',{label:'travel',score:1,spans:{place:['up','loading bay']}}));
assert(!bind('I wander into the bedroom.'));
assert(!bind('I brush the dust off my shirt.'));
assert(!bind('I walk past the observatory without going in.'));
assert(!bind('I smile, watching the moths.'));
assert(!bind('I tell Sam to go into the front yard.'));
assert(!bind('I hesitate and head into the front yard.'));
assert(!bind('I take off my shirt, then leave.'));
assert(!bind('I take the mug.'));
assert.equal(bind('I wait for 17 minutes.').minutes,17);
assert.equal(bind('I put the tea cup on the kitchen table.').destination,'support');
assert(!bind('I head outside.',{label:'travel',score:.999,spans:{place:['front yard']}}));
assert(!bind('I head into the front yard.',{label:'travel',score:.7,spans:{place:['front yard']}}));
assert(!bind('I take off my shirt ' + 'for now '.repeat(35) + 'but then stop.'));
assert(!bind('私はシャツを脱ぐ。'));
assert.equal(JSON.stringify([state,room]),unchanged);
// Even maximally confident suggestions must be safe under exit reordering,
// missing direction slots, conflicting words, and prices.
const travelPrediction = place => ({label:'travel',score:1,spans:{place:[place]}});
for (const routes of [room.routes, room.routes.slice().reverse()]) {
    for (const target of routes) {
        const name = target.target.name;
        const match = (text, options = routes) => binding.bind({...room,routes:options},state,travelPrediction(name),text);
        const text = 'I walk to the '+name+'.';
        assert.equal(match(text).locationId,target.target.id);
        for (const other of routes.filter(r=>r!==target)) {
            assert(!match('I go to '+other.target.name+' and '+name+'.'));
            const heading = ({up:'upstairs',down:'downstairs',out:'outside'})[other.direction] || other.direction;
            assert(!match('I head '+heading+' to the '+name+'.'));
        }
        assert(!match(text,[...routes,route(name,'different',4,'north')]));
        assert(!match(text,[...routes,{...target,exitIndex:5}]));
        assert(!match(text,[{...target,exit:{fare:{resourceId:'coin',amount:1}}}]));
        assert(!match(text,[{...target,exit:{cost:'one ticket'}}]));
    }
}
const misleading = {...room,routes:[route('West Pier','pier',0,'east')]};
assert(!binding.bind(misleading,state,travelPrediction('west pier'),'I head west to West Pier.'));
assert.equal(binding.bind(misleading,state,travelPrediction('west pier'),'I head east to West Pier.').locationId,'pier');
assert(binding.needsChoice({label:'clarify'},'I quickly go that way.'));
assert(binding.needsChoice({label:'none'},'I hit the stairs going up, or down if someone calls.'));
assert(!binding.needsChoice({label:'none'},'I ask, “Do we take the stairs up or down?”'));
const confident = travelPrediction('front yard');
for (const text of ['I head outside if it is safe.', 'I take Sam to the front yard.', 'I walk past the front yard.',
    'I go to the front yard instead of home.', 'I go to the front yard when Sam calls.',
    'I go to the front yard or the office.', 'Sam says “I walk to the front yard”.'])
    assert(!binding.automaticStep({...confident,text}),text);
assert(!binding.automaticStep({label:'wait',score:1,text:'I wait 24 hours.',spans:{time:['24 hours']}}));
assert(!binding.sameReferent({id:'new',name:'Copper cup'},{id:'old',name:'Copper cup'}));
const outfit = bind('I take off my shirt.');
assert(binding.applyClothing(state,room.modules,outfit));
assert.deepEqual(state.removedGarments,['Blue shirt']);
assert.equal(state.inventory.length,0);
assert(!binding.applyClothing(state,room.modules,outfit));
assert(!bind('I put on a coat.'));
assert(binding.applyClothing(state,room.modules,bind('I put my shirt back on.')));
assert.deepEqual(state.removedGarments,[]);
assert.equal(state.outfit,'jeans, boots, Blue shirt');
assert(!binding.clothing({...state,outfit:'red shirt and blue shirt'},room.modules,'remove','shirt'));
const garment = { id:'g', name:'Blue shirt',slot:'body',equipped:true };
state.inventory.push(garment);
state.equipment.body = 'g';
assert(binding.applyClothing(state,room.modules,bind('I take my shirt off.')));
assert.equal(garment.equipped,false);
assert.equal(state.equipment.body,null);
assert.equal(state.inventory.length,1);
assert.equal(state.removedGarments.length,0);
const duplicate = { ...garment, id:'g2' };
const wardrobe = { ...state, inventory:[garment,duplicate], equipment:{body:null} };
assert(!binding.clothing(wardrobe,room.modules,'wear','blue shirt'));
const choose = (kind, id) => binding.clothing(wardrobe,room.modules,kind,'Blue shirt',id);
assert(binding.applyClothing(wardrobe,room.modules,choose('wear','g2')));
assert.equal(wardrobe.equipment.body,'g2');
assert(!choose('remove','g'));
assert(binding.applyClothing(wardrobe,room.modules,choose('wear','g')));
assert.equal(wardrobe.equipment.body,'g');
assert(!duplicate.equipped);
assert.equal(wardrobe.outfit,'jeans, boots, Blue shirt');
assert(binding.applyClothing(wardrobe,room.modules,choose('remove','g')));
assert.equal(wardrobe.outfit,'jeans, boots');
assert(!choose('wear','missing'));
const layout = {locations:[{id:'home', name:'Bedroom'}, {id:'yard',name:'Front Yard'}]};
assert(binding.contradiction(layout,state,{},'You are in the front yard looking back.'));
assert(!binding.contradiction(layout,state,{},'You can hear a dog in the front yard.'));
assert(binding.contradiction(layout,state,outfit,'You are still wearing your shirt.'));
assert(!binding.contradiction(layout,state,outfit,'The shirt is folded in your hands.'));
for (const [mode,text,expected] of [
    ['chat','Remember my favorite is tea.','remember'],['help','Open the manual','manual'],
    ['human','Send a photo of your room','photo'], ['editor','Add a new room called the Loggia.','location']
]) assert.equal(model.classify(mode,text).label,expected,text);
(async()=>{
    let worker, terminated = false;
    const jobs = [];
    const brain = service.create({ createWorker() {
        return worker = { postMessage:m => jobs.push(m), terminate:()=>{ terminated=true; } };
    } });
    assert.equal(await brain.read('world','private'),null);
    const config = { enabled:true, runtime:'tinybrain3',tinyBrain3:{policy:'assist',world:true} };
    brain.configure(config);
    assert.equal(await brain.read('chat','disabled'),null);
    const old = brain.read('world','old session text');
    const late = worker;
    brain.clear();
    assert(terminated);
    assert.equal(await old,null);
    const fresh = brain.read('world','new session text');
    const result = { label:'travel', score:.995, spans:{place:['private name']} };
    late.onmessage({data:{id:jobs[0].id,result}});
    assert.equal(brain.snapshot().records.length,0);
    worker.onmessage({data:{id:jobs[1].id,result}});
    const answer = await fresh;
    assert(brain.current(answer));
    assert(!/session text|private name/.test(JSON.stringify(brain.snapshot())));
    const failed = brain.read('world','x');
    worker.onerror();
    assert.equal(await failed,null);
    assert.equal(brain.snapshot().status,'unavailable');
    assert(!brain.current(answer));
    brain.configure({});
    assert(!brain.enabled('world'));
    assert.deepEqual(brain.snapshot().records,[]);
    console.log('PASS local checkpoint, action grounding, state, failure, cancellation and privacy');
})().catch(e => {console.error(e); process.exitCode = 1;});
