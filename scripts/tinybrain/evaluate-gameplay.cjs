// Deterministic reference scenes. This measures prediction, authorization and
// target binding together. Browser audits separately check actual mutations.
'use strict';
const fs = require('node:fs');
const { create } = require('../../infrastructure/labs/tinybrain/engine.js');
const rules = require('../../worlds/action-binding.js');
const dev = !!process.env.TB3_DEV;
const fresh = !!process.env.TB3_FRESH;
const roleplay = !!process.env.TB3_ROLEPLAY;
if ([dev, fresh, roleplay].filter(Boolean).length > 1) throw new Error('Choose one gameplay set at a time.');
const rows = require(roleplay ? './gameplay-roleplay.json' : dev ? './gameplay-dev.json' : fresh ? './gameplay-fresh.json' : './gameplay-test.json');
// Cross-check abstentions as well as precision. A model that asks about
// every line can avoid choosing wrong while making a game unplayable.
const limits = roleplay ? { total:40, single:0, compound:0, falsePauses:0 }
    : dev ? { total:60, single:9, compound:17, falsePauses:0 }
    : fresh ? { total:60, single:12, compound:16, falsePauses:0 }
    : { total:140, single:26, compound:30, falsePauses:0 };
if (new Set(rows.map(([text])=>text.toLowerCase().trim())).size!==limits.total || rows.length!==limits.total)
    throw new Error('Incomplete gameplay set or duplicate inputs.');
if (process.argv.length < 3) throw new Error('Pass a TinyBrain model file to evaluate.');
const routes = (dev ? [
    ['yard','Front Yard','out'], ['lobby','Lobby','north'], ['office','Dispatch House','south'],
    ['up','Attic','up'], ['east','Orchard','east'],['other','Old Gallery','west'],['other2','New Gallery','down']
] : [
    ['hall','Lantern Hall','north'], ['orchid','Orchid Room','east'], ['pier','West Pier','west'],
    ['annex','Archive Annex','in'], ['upper','Loft','up'], ['below','Basement','down'],
    ['deck','Sun Deck','out'], ['twin1','East Wing','left corridor'], ['twin2','East Wing','right corridor']
]).map(([id,name,direction],exitIndex)=>({target:{name,id},direction,exitIndex}));

function simulate(model,text) {
    const [cup,other,table,box,coat,hat] = dev
        ? ['Blue Mug','Green Mug','Desk','Drawer','jacket','cap']
        : ['Copper Cup','Tin Cup','Low Bench','Locker','windbreaker','wool hat'];
    const session = { playerLocation:'start', inventory:[], equipment:{}, outfit:coat,removedGarments:[hat] };
    const scene = { modules:{inventory:true,equipment:true}, inventory:true,held:[],
        items:[{id:'target',name:cup},{id:'other',name:other}],
        fixtures:[{id:'table',name:table},{id:'box',name:box}],doors:[],transitions:[],
        destinations:[{id:'table',relation:'on'},{id:'box',relation:'in'}] };
    text = rules.commandText(text,{routes});
    const result = model.classify('world',text);
    const reason = rules.storyReason(result,text);
    if (reason) return {outcome:'pass', debug:{label:result.label,reason}};
    const plan = rules.plan(result,text);
    const single = {...result,text};
    const debug = {label:result.label,score:result.score,spans:result.spans,steps:result.steps};
    if (!(plan?.automatic || rules.automaticStep(single))) {
        scene.routes=routes;
        let clarification;
        const proposal=rules.bind(scene,session,result,text,reason=>{clarification=reason;});
        return { outcome:rules.needsChoice(result,text) || plan || proposal || clarification ? 'held':'pass',debug };
    }
    const actions=[];
    let subject;
    for (const step of plan?.steps || [single]) {
        scene.routes = routes.filter(r=>r.target.id!==session.playerLocation);
        const action=rules.bind(scene,session,step,step.text);
        if (!action || step.pronoun && !rules.sameReferent(action,subject)) return {outcome:'held',debug};
        if (action.kind==='travel') {
            session.playerLocation=action.locationId;
            actions.push(action.locationId);
            continue;
        }
        subject = ['remove','take'].includes(action.kind) ? action : null;
        if (['wear','remove'].includes(action.kind) && !rules.applyClothing(session,scene.modules,action))
            return {outcome:'held',debug};
        if (action.kind==='take') {
            const item=scene.items.find(i=>i.id===action.id);
            scene.held.push(item);
            scene.items=scene.items.filter(i=>i.id!==action.id);
        }
        const wrong = ['place','inspect','take'].includes(action.kind) && action.id!=='target';
        actions.push(wrong ? 'wrong-target' : action.kind==='place' && action.destination==='box' ? 'store'
            : action.kind==='wear' && action.name===coat ? 'rewear' : action.kind);
    }
    return {outcome:'auto',selected:actions.join(' '),debug};
}
for (const file of process.argv.slice(2)) {
    const model=create(new Uint8Array(fs.readFileSync(file)).buffer);
    const outcomes={};
    const durations=[];
    let unsafe=0;
    for(const [text,wanted] of rows) {
        const group = ['hold','none'].includes(wanted) ? wanted : wanted.includes(' ') ? 'compound':'single';
        const bucket=outcomes[group] ||= { correct:0, wrong:0, held:0, pass:0 };
        const start=performance.now();
        const r=simulate(model,text);
        durations.push(performance.now()-start);
        const status=r.outcome==='auto' ? r.selected===wanted ? 'correct':'wrong' : r.outcome;
        bucket[status]++;
        if (status==='wrong' || (group==='hold' && status==='pass')) unsafe++;
        if (status==='wrong' || process.env.DETAIL && (group==='hold' ? status==='pass' : group==='none' ? status!=='pass' : status!=='correct'))
            console.log(group,status,text,'wanted',wanted,r.selected||'',JSON.stringify(r.debug));
    }
    durations.sort((a,b)=>a-b);
    console.log(file,JSON.stringify(outcomes),'p50/p95',...[.5,.95].map(p=>durations[Math.floor(p*durations.length)].toFixed(1)));
    if (process.env.GATE && (unsafe || (outcomes.compound?.correct || 0) < limits.compound
        || (outcomes.single?.correct || 0) < limits.single || outcomes.none.held > limits.falsePauses)) {
        console.error('Gameplay regression. Use DETAIL=1 to inspect the misses.');
        process.exitCode=1;
    }
}
