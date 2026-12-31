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
// Only index plain assertions. Preserve all other delivered speech verbatim
// as attributed conversation, without manufacturing a fact from it.
function assertion(text) {
    let s = String(text || '').trim().replace(/^["“]|[.!,"”]+$/gu, '').trim();
    if (s.length > 220) return null;
    s = s.replace(/^(?:i was (?:wrong|mistaken)|actually|correction|sorry)[.,:! ]+/iu, '');
    const hedge = /^i (?:think|heard|believe|reckon|guess)(?: that)? /iu;
    const guess = hedge.test(s);
    s = s.replace(hedge, '');
    if (/[?;:\n]|(?:^|\s)(?:i|you|they|it|we|he|she|who|what|where|why|here|there|maybe|if|unless|suppose|imagine|wish|would|could|should|wouldn't|not|never|or|and|but|no|probably|might|either)\b/iu.test(s)) return null;
    const hit = /^([\p{L}\d][\p{L}\d '’-]{0,65}?) (?:is|was|are|were) (?:(?:in|at|on|by|inside|near|under|behind) )?([\p{L}\d][\p{L}\d '’-]{0,95})$/iu.exec(s);
    if (!hit || /\b(?:is|are|was|were)\b/iu.test(hit[2])) return null;
    // Retain the actual spatial relation. “Under” is different from “on”.
    const relation = s.slice(hit[1].length, s.length - hit[2].length).trim().split(' ')[1];
    return claim({ subject: hit[1], value: (relation ? relation + ' ' : '') + hit[2], guess });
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
    for (const item of rows || []) {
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
        const sameSource = item.sourceNpcId && item.sourceNpcId === old.entry.sourceNpcId;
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
function recall(rows, input) {
    const q = ' ' + String(input || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ') + ' ';
    const relevant = project(rows).beliefs.filter(row => row.entry.allowedToShare !== false
        && row.entry.allowed_to_share !== false
        && q.includes(' ' + key(row.subject).replace(/[^\p{L}\d]+/gu, ' ') + ' '));
    if (relevant.length !== 1) return null;
    const { subject, value, direct, guess, changed, disputed, entry } = relevant[0];
    return { subject, value, basis: direct ? 'last witnessed' : entry.sourceNpcId === 'player'
        ? 'the player told me' : entry.sourceType === 'told' ? 'second-hand report' : 'my interpretation',
        ...(guess && entry.sourceType === 'witnessed' ? { signal: clean(entry.text) } : {}),
        tentative: guess || !!disputed, corrected: !!changed };
}
const api = { claim, assertion, physical, canSense, project, recall, question };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.HordeNpcBeliefs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
