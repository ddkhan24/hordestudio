/* Each NPC's view is a projection of its own evidence. Never look up where
 * something really is when recalling it. The original account stays intact. */
(function (root) {
'use strict';
const clean = s => typeof s === 'string' ? s.trim().replace(/\s+/gu, ' ').slice(0, 100) : '';
const key = s => clean(s).normalize('NFKC').toLowerCase().replace(/^(?:the|a|an)\s+/u, '');
function claim(input) {
    const subject = clean(input?.subject);
    const value = clean(input?.value);
    if (!subject || !value || !key(subject) || !key(value)) return null;
    return { subject, value, ...(input.guess === true ? { guess: true } : {}) };
}
function question(text) {
    return /[?？]\s*["”’»]*$/u.test(String(text || '').trim());
}
// Resolve a short correction only against this listener's recent exchange
// with the same speaker. Never consult the player log or actual item position.
const beliefLocation = /^(?:in|at|on|by|inside|near|under|behind|with|outside|beside|above|below|beneath|next to|in front of)\s/iu;
const beliefCorrection = /^(?:(?:(?:no|wait)(?=\s*[,.:!…—–-])|sorry|actually|correction|scratch that|i was (?:wrong|mistaken)|my mistake|let me correct that|i meant)[,.:!…—–\s-]+)+/iu;
function assertion(text, priorSubject = '') {
    let s = String(text || '').trim().replace(/^["“]|[.!,"”]+$/gu, '').trim().replace(/[ \t]+/gu, ' ');
    if (s.length > 260 || /[?？;\n]/u.test(s)) return null;
    const explicit = beliefCorrection.test(s);
    s = s.replace(beliefCorrection, '');
    const hedge = /^i (?:think|heard|believe|reckon|guess)(?: that)? /iu;
    const guess = hedge.test(s);
    s = s.replace(hedge, '');
    // An explicit negative followed by a replacement is a single account.
    // A standalone denial never implies the opposite location.
    const reversal = /^(.{1,66}?) (?:is not|isn['’]t|was not|wasn['’]t) ([\p{L}\d '’-]{1,80})[.,!—–]\s*(?:it(?: is|['’]s| was) )?(.+)$/iu.exec(s);
    if (reversal && beliefLocation.test(reversal[2]) && beliefLocation.test(reversal[3]))
        s = reversal[1] + ' is ' + reversal[3];
    if (explicit && priorSubject) {
        const value = s.replace(/^it(?: is|['’]s| was) /iu, '');
        if (beliefLocation.test(value)) s = priorSubject + ' is ' + value;
    }
    s = s.replace(/[,—–]\s*not [\p{L}\d '’-]{1,90}$/iu, '');
    const contraction = /^(.{1,66}?)['’]s (.+)$/iu.exec(s);
    if (contraction && beliefLocation.test(contraction[2])) s = contraction[1] + ' is ' + contraction[2];
    if (/(?:^|\s)(?:i|you|they|it|we|he|she|who|what|where|why|here|there|maybe|if|unless|suppose|imagine|wish|would|could|should|wouldn't|not|never|or|and|but|no|probably|might|either|isn['’]t|wasn['’]t|perhaps|possibly|whether|think|heard|said|says)\b/iu.test(s)) return null;
    const hit = /^([\p{L}\d][\p{L}\d '’-]{0,65}?) (?:is|was|are|were) ([\p{L}\d][\p{L}\d '’-]{0,98})$/iu.exec(s);
    if (!hit || /\b(?:is|are|was|were)\b/iu.test(hit[2]) || /^(?:is|are|was|were|can|do|does|did)\b/iu.test(hit[1])) return null;
    return claim({ subject: hit[1], value: hit[2], guess });
}
function deliveredClaim(entry, observations) {
    if (!entry || entry.sourceType !== 'told') return null;
    const fact = assertion(entry.text);
    if (fact || !entry.sourceNpcId || entry.sourceObservationId || !beliefCorrection.test(String(entry.text || '').trim().replace(/^["“]/u, ''))) return fact;
    const turn = Number(entry.turn);
    if (!turn || !Array.isArray(observations)) return null;
    const recent = observations.slice(-24).filter(row => row?.sourceType === 'told'
        && row.sourceNpcId === entry.sourceNpcId && turn >= row.turn && turn - row.turn <= 3);
    const prior = recent.at(-1);
    if (!prior || prior.sourceObservationId || prior.msgId || prior.contradicted || prior.allowedToShare === false
        || prior.allowed_to_share === false) return null;
    if (!project(observations).active.includes(prior)) return null;
    const previous = claim(prior.belief) || assertion(prior.text);
    if (!previous || !beliefLocation.test(previous.value)) return null;
    for (const row of recent) {
        const other = claim(row.belief) || assertion(row.text);
        if (!other || key(other.subject) !== key(previous.subject)) return null;
    }
    return assertion(entry.text, previous.subject);
}
function physical(world, event) {
    if (event?.type !== 'inventory' || event.status !== 'completed') return null;
    const label = id => id && (world.entities?.find(e => e.id === id) || world.locations?.find(e => e.id === id))?.name;
    const subject = label(event.item_id || event.item || event.target_id);
    const anchor = label(event.anchor_id || event.container_id);
    const place = label(event.to_id);
    if (!subject) return null;
    const value = event.to_id === 'player' ? 'with you' : anchor
        ? (event.container_id ? 'in ' : ['on','under','near'].includes(event.relation) ? event.relation + ' ' : 'on ') + anchor
        : place && (world.locations?.some(e => e.id === event.to_id) ? 'in ' : 'with ') + place;
    return claim({ subject, value });
}
function canSense(npc, state, channel, config) {
    if (!state || state.journey || config === false || config?.enabled === false) return false;
    return [state, npc, npc?.properties].every(x => !x?.asleep && !x?.unconscious
        && !['dead','gone','departed','sleeping','unconscious','asleep'].includes(x?.status)
        && x?.senses?.[channel] !== false && x?.senses?.[channel]?.enabled !== false
        && (channel !== 'speech' || !(x?.mute || x?.canSpeak === false || x?.communicationBlocked))
        && (channel !== 'hearing' || !(x?.deaf || x?.canHear === false || x?.communicationBlocked))
        && (channel !== 'sight' || !(x?.blind || x?.canSee === false)));
}
function classify(entry) {
    if (entry?.contradicted || entry?.msgId || !entry?.text) return null;
    const source = entry.sourceType || entry.source;
    const report = source === 'told';
    const direct = source === 'witnessed' && entry.evidenceMode !== 'inference';
    const fact = claim(entry.belief) || (report && assertion(entry.text));
    if (!fact || !['witnessed','told','believed','suspected','public'].includes(source)) return null;
    const guess = fact.guess || source === 'suspected' || entry.evidenceMode === 'inference';
    const strength = direct && !guess ? 1 : Math.max(0, Math.min(guess ? 0.4 : 0.85,
        Number.isFinite(entry.confidence) ? entry.confidence : 0.65));
    return { ...fact, entry, direct: direct && !guess, strength, guess: !!guess };
}
function project(rows) {
    const bySubject = new Map();
    const seen = new Set();
    const inactive = new Set();
    if (!Array.isArray(rows)) rows = [];
    for (const item of rows) {
        if (item?.contradicted || item?.msgId || item?.sourceType === 'unknown') { inactive.add(item); continue; }
        const next = classify(item);
        if (!next) continue;
        const topic = key(next.subject);
        const origin = [topic, item.originNpcId || item.sourceNpcId, item.originObservationId || item.id].join('|');
        if (item.originObservationId && seen.has(origin)) { inactive.add(item); continue; }
        seen.add(origin);
        const old = bySubject.get(topic);
        if (!old) { bySubject.set(topic, next); continue; }
        const different = key(next.value) !== key(old.value);
        const sameSource = item.sourceNpcId && item.sourceNpcId === old.entry.sourceNpcId
            && (item.originNpcId || item.sourceNpcId) === (old.entry.originNpcId || old.entry.sourceNpcId);
        // A correction from the person who told me replaces their old story.
        // Other reports can cast doubt on a sighting but cannot become one.
        const replace = next.direct || !old.direct && (sameSource || next.strength >= old.strength);
        const winner = replace ? next : old;
        if (different) {
            winner.changed = replace || old.changed;
            winner.disputed = !next.direct && !sameSource;
        } else {
            winner.changed = old.changed;
            winner.disputed = !next.direct && old.disputed;
        }
        bySubject.set(topic, winner);
        inactive.add(replace ? old.entry : next.entry);
    }
    return { beliefs: [...bySubject.values()], active: (rows || []).filter(item => item && !inactive.has(item)) };
}
const beliefWords = s => ' ' + String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim() + ' ';
function recall(rows, input, conversation = []) {
    const eligible = project(rows).beliefs;
    const matches = text => {
        const q = beliefWords(text);
        const named = eligible.filter(row => q.includes(beliefWords(key(row.subject))));
        if (named.length) return named;
        // A shortened object name must still identify exactly one known subject.
        const noun = /\b(?:where (?:is|s|was)|seen|about|find|put|saw) (?:the )?([\p{L}\d]{3,})\b/u.exec(q)?.[1];
        return noun ? eligible.filter(row => beliefWords(row.subject).endsWith(' ' + noun + ' ')) : [];
    };
    let relevant = matches(input);
    if (!relevant.length && /\b(?:how do you know|did you see (?:it|that)|are you sure|where(?: is|['’]s| was) it)\b/iu.test(input)) {
        const prior = (Array.isArray(conversation) ? conversation : []).slice(-3).findLast(turn => turn.role !== 'self');
        if (prior?.role === 'player') relevant = matches(prior.text);
    }
    if (relevant.length !== 1) return null;
    const { subject, value, direct, guess, changed, disputed, entry } = relevant[0];
    if (entry.allowedToShare === false || entry.allowed_to_share === false) return null;
    return { subject, value, basis: direct ? 'last witnessed' : entry.sourceNpcId === 'player'
        ? 'the player told me' : entry.sourceType === 'told' ? 'second-hand report' : 'my interpretation',
        ...(guess && entry.sourceType === 'witnessed' ? { signal: clean(entry.text),
            ...(entry.channel === 'hearing' ? { heardOnly: true } : {}) } : {}),
        tentative: guess || !!disputed, corrected: !!changed };
}
const api = { claim, assertion, deliveredClaim, physical, canSense, project, recall, question };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.HordeNpcBeliefs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
