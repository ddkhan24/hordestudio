// Score the shipped JS runtime, including quantization and abstentions.
const { readFileSync } = require('node:fs');
const { create } = require('../../infrastructure/labs/tinybrain/engine');
const tags = { go:'travel', down:'travel', give:'offer', request:'photo', plan:'call', diagnose:'provider', help:'movement', no:'none' };
const dev = require('./benchmark.json').map(([,domain,text,key]) => {
    const verb = key.split('_')[0];
    return [({pip:'help',human:'human',chat:'chat'})[domain] || 'world', text,
        ({open_settings:'settings',open_manual:'manual'})[key] || tags[verb] || verb];
});
const rows = (process.env.HELDOUT ? require('./heldout.json') : dev)
    .filter(([mode]) => !process.env.TB3_MODE || mode === process.env.TB3_MODE);
if (!rows.length || process.argv.length < 3) throw Error('Supply a valid TB3_MODE and at least one checkpoint path.');
for (const name of process.argv.slice(2)) {
    const m = create(new Uint8Array(readFileSync(name)).buffer);
    const stats = { correct:0, wrong:0, missed:0, unwanted:0, abstained:0, argumentMiss:0 };
    const times = [];
    for (const [mode,text,label,evidence] of rows) {
        const start = performance.now();
        const result = m.classify(mode,text);
        times.push(performance.now()-start);
        const same = label === result.label;
        const status = label === 'none' ? (same?'abstained':'unwanted')
            : same ? 'correct' : result.label === 'none' ? 'missed':'wrong';
        stats[status]++;
        const argMiss = same && evidence && Object.entries(evidence).some(([k,v]) =>
            result.spans[k]?.length !== 1 || result.spans[k][0] !== v);
        if (argMiss) stats.argumentMiss++;
        if (process.env.DETAIL && (!same || argMiss)) console.log(argMiss ? 'argument miss' : status, text, JSON.stringify(result));
    }
    times.sort((a,b)=>a-b);
    console.log(name, JSON.stringify(stats), 'p50/p95 ms', ...[.5,.95].map(q=>times[Math.floor(times.length*q)].toFixed(1)));
}
