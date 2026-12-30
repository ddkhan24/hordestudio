/* TinyBrain 3. CPU inference for our two-head BERT checkpoints, in a dedicated worker. */
(function (root) {
'use strict';
const cutoff = 0.88;
const skip = reason => ({ label: 'none', score: 0, spans: {}, reason });

function tokenize(text, mode, config, vocab) {
    if (typeof text !== 'string' || text.length > 512 || !Object.hasOwn(config.modes, mode)) return null;
    const words = text.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '')
        .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').match(/[a-z0-9]+|[^\s]/gu);
    if (!words || !/[a-z]/i.test(text) || /\p{L}/u.test(words.join('').replace(/[a-z]/g,''))) return null;
    const ids = [101, vocab.get(config.prefix[mode]), 102];
    const offsets = [];
    for (const word of words) {
        const first = ids.length;
        if (word.length > 60) return null;
        for (let start = 0; start < word.length;) {
            let end = word.length, id;
            for (; end > start; end--) {
                id = vocab.get((start ? '##' : '') + word.slice(start, end));
                if (id !== undefined) break;
            }
            if (end === start) {
                ids.length = first;
                ids.push(100);
                break;
            }
            ids.push(id);
            start = end;
        }
        if (ids.length >= config.limit) return null; // Never drop a late negation.
        offsets.push([first, ids.length]);
    }
    ids.push(102);
    return { words, ids, offsets };
}

function readModel(buffer) {
    const size = new DataView(buffer).getUint32(0, true);
    if (size > 1000000 || size % 4) throw Error('Invalid model header');
    const config = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
    if (config.version !== 1 || config.limit !== 48 || ![128,384].includes(config.width)
        || config.layers > 6 || config.vocab?.length !== 30522) throw Error('Unknown checkpoint');
    const tensors = Object.create(null);
    for (const [key, [offset, rows, cols]] of Object.entries(config.tensors)) {
        const start = size + 4 + offset;
        const floats = new Float32Array(buffer, start, rows);
        if (!cols) { tensors[key] = floats; continue; }
        const bytes = new Int8Array(buffer, start + 4 * rows, rows * cols);
        if (key === 'embeddings.word_embeddings.weight') {
            // Look up only the rows needed for each line.
            tensors[key] = { bytes, scales: floats };
        } else {
            const values = new Float32Array(bytes.length);
            for (let i = 0; i < bytes.length; i++) values[i] = bytes[i] * floats[Math.floor(i / cols)];
            tensors[key] = values;
        }
    }
    return { config, tensors };
}

function normalize(x, weights, bias, residual) {
    if (residual) for (let i = 0; i < x.length; i++) x[i] += residual[i];
    let mean = 0, variance = 0;
    for (const v of x) mean += v;
    mean /= x.length;
    for (const v of x) variance += (v - mean) ** 2;
    const scale = 1 / Math.sqrt(variance / x.length + 1e-12);
    for (let i = 0; i < x.length; i++) x[i] = (x[i] - mean) * scale * weights[i] + bias[i];
    return x;
}
function softmax(x) {
    const max = Math.max(...x);
    let sum = 0;
    for (let i = 0; i < x.length; i++) sum += x[i] = Math.exp(x[i] - max);
    for (let i = 0; i < x.length; i++) x[i] /= sum;
    return x;
}
function attention(q, k, v, heads, width) {
    const d = width / heads;
    const prob = new Float32Array(q.length);
    return q.map(row => {
        const y = new Float32Array(width);
        for (let h = 0; h < width; h += d) {
            for (let j = 0; j < k.length; j++) {
                let sum = 0;
                for (let i = h; i < h + d; i++) sum += row[i] * k[j][i];
                prob[j] = sum / Math.sqrt(d);
            }
            softmax(prob);
            for (let j = 0; j < k.length; j++)
                for (let i = h; i < h + d; i++) y[i] += prob[j] * v[j][i];
        }
        return y;
    });
}
function create(buffer) {
    const { config, tensors: p } = readModel(buffer);
    const vocab = new Map(config.vocab.map((word, i) => [word, i]));
    const { width, layers, heads, roles, labels } = config;
    const norm = (x, key, residual) => normalize(x, p[key+'.weight'], p[key+'.bias'], residual);
    function linear(x, key, gelu = false) {
        const w = p[key+'.weight'], bias = p[key+'.bias'];
        const out = new Float32Array(bias.length);
        for (let i = 0, offset = 0; i < bias.length; i++) {
            let a = bias[i];
            for (let j = 0; j < x.length; j++) a += w[offset++] * x[j];
            out[i] = gelu ? 0.5 * a * (1 + Math.tanh(0.79788456 * (a + 0.044715 * a ** 3))) : a;
        }
        return out;
    }
    function encode(ids) {
        const { bytes, scales } = p['embeddings.word_embeddings.weight'];
        const pos = p['embeddings.position_embeddings.weight'], type = p['embeddings.token_type_embeddings.weight'];
        let rows = ids.map((id, j) => {
            const x = new Float32Array(width);
            for (let i = 0; i < width; i++)
                x[i] = bytes[id*width+i] * scales[id] + pos[j*width+i] + type[i];
            return norm(x, 'embeddings.LayerNorm');
        });
        for (let layer = 0; layer < layers; layer++) {
            const base = 'encoder.layer.' + layer + '.';
            const [q,k,v] = ['query','key','value'].map(key => rows.map(x => linear(x, base+'attention.self.'+key)));
            rows = attention(q,k,v,heads,width).map((row,i) => {
                const h = norm(linear(row,base+'attention.output.dense'),base+'attention.output.LayerNorm',rows[i]);
                const z = linear(h,base+'intermediate.dense',true);
                return norm(linear(z,base+'output.dense'),base+'output.LayerNorm',h);
            });
        }
        return rows;
    }
    function predict(mode, text, split = false) {
        const input = tokenize(text,mode,config,vocab);
        if (!input) return skip('unsupported');
        const rows = encode(input.ids);
        const probs = softmax(linear(rows[0], 'intent'));
        const score = Math.max(...probs);
        const label = labels[probs.indexOf(score)];
        if (!(score >= cutoff) || (label !== 'none' && !config.modes[mode].includes(label)))
            return skip('uncertain');
        const spans = {}, links = [];
        if (label !== 'none') {
            let last = '';
            input.offsets.forEach(([first,end], i) => {
                const logits = new Float32Array(roles.length);
                for (let j = first; j < end; j++) {
                    const scores = linear(rows[j], 'slot');
                    for (let n = 0; n < roles.length; n++) logits[n] += scores[n];
                }
                const role = roles[logits.indexOf(Math.max(...logits))];
                if (role === 'link') {
                    if (last === 'link') links.at(-1)[1] = i + 1;
                    else links.push([i, i+1]);
                }
                if (role && role !== 'outside') {
                    const chunks = spans[role] ||= [];
                    if (last === role) chunks[chunks.length-1] += ' ' + input.words[i];
                    else chunks.push(input.words[i]);
                }
                last = role;
            });
        }
        if (label !== 'sequence' || !split) return { label, score, spans };
        // The predicted offsets partition the original tokens. Never ask a
        // text generator to rewrite the line or fill in missing commands.
        const unclear = { label:'clarify', score, spans:{} };
        if (mode !== 'world' || links.length < 1 || links.length > 2) return unclear;
        const words = input.words;
        const clauses = [];
        let cursor = 0;
        for (const [first,end] of links) {
            if (!/^(?:,|;|(?:[,.;] )?(?:and|and then|then))$/.test(words.slice(first,end).join(' '))) return unclear;
            clauses.push(words.slice(cursor,first));
            cursor = end;
        }
        clauses.push(words.slice(cursor));
        if (clauses.some(part => !part.length || part.length > 17 ||
            part.some((w,i) => ['and','then','or',',',';'].includes(w) || w === '.' && i !== part.length-1))) return unclear;

        let referent = '';
        const steps = [];
        for (const clause of clauses) {
            // Only an explicitly introduced object in this same line can
            // supply "it". The World also checks the concrete bound item.
            const pronoun = clause.includes('it');
            if (pronoun && (!referent || clause.filter(w => w === 'it').length !== 1)) return unclear;
            const part = clause.map(w => w === 'it' ? referent : w).join(' ');
            const line = /^i /u.test(part) ? part : 'i ' + part;
            const result = predict(mode,line);
            if (['none','clarify','sequence'].includes(result.label) || result.spans.link) return unclear;
            const item = result.spans.item;
            if (pronoun && (!['place','inspect','wear'].includes(result.label) ||
                item?.length !== 1 || item[0] !== referent)) return unclear;
            if (['take','remove'].includes(result.label)) referent = item?.length === 1 ? item[0] : '';
            else if (result.label !== 'travel') referent = '';
            steps.push({ ...result, text:line, pronoun });
        }
        return { label, spans:{}, steps, score:Math.min(score,...steps.map(step => step.score)) };
    }
    return { classify(mode,text) { return predict(mode,text,true); } };
}

const engine = { create, cutoff };
if (typeof module === 'object') module.exports = engine;
else root.TinyBrainEngine = engine;
})(globalThis);
