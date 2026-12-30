/* Bind evidence to the current player's visible choices. Never run model-generated code or IDs. */
(function (root) {
'use strict';
const key = value => String(value || '').toLowerCase().normalize('NFD').replace(/\p{Mn}/gu,'')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(?:the|a|an|my) /,'');
const one = rows => rows.length === 1 ? rows[0] : null;
const nameOf = item => typeof item === 'string' ? item : item?.name || '';
const worn = (session,item) => item?.equipped === true || !!item?.id && Object.values(session.equipment || {}).includes(item.id);
const sameName = (object, name) => [nameOf(object), ...Array.isArray(object?.aliases) ? object.aliases : []]
    .some(alias => key(alias) === name);
function names(rows, name) {
    if (!name) return [];
    const exact = rows.filter(row => sameName(row,name));
    return exact.length ? exact : rows.filter(row => key(nameOf(row)).endsWith(' ' + name));
}
const parts = value => String(value || '').split(/\s*(?:,|;|\band\b)\s*/iu)
    .map(s => s.trim().replace(/\.$/, '')).filter(Boolean);
const clothes = s => parts(s.outfit).filter(v => !['undressed','no garments recorded'].includes(key(v)));
const setAside = s => Array.isArray(s.removedGarments)
    ? s.removedGarments.filter(v => typeof v === 'string' && v.length <= 90 && !names(clothes(s),key(v)).length).slice(0,48) : [];
const garment = name => /(?:^| )(?:shirts?|t shirts?|blouses?|coats?|jacket|trousers|pants|shorts|dress|skirt|vest|top|hoodie|sweater|sweatshirt|pullover|jersey|tunic|uniform|cloak|robe|apron|jeans|scarf|belt|hat|cap|gloves|boots|socks|sandals|shoes|mask|tie|overcoat|raincoat|helmet|armor|armour)$/.test(key(name));

function clothing(session, modules, kind, noun, selectedId) {
    noun = key(noun);
    if (!['wear','remove'].includes(kind)) return null;
    const takingOff = kind === 'remove';
    // A clicked chip supplies an exact inventory ID. Typed commands must
    // resolve a unique name before any ID is attached.
    const entries = names(session.inventory || [], noun).filter(item => !selectedId || item.id === selectedId);
    if (selectedId && entries.length !== 1) return null;
    const existing = names(clothes(session), noun);
    const loose = names(setAside(session), noun);
    if (!noun || entries.length > 1 || existing.length > 1 || loose.length > 1) return null;
    const piece = entries[0];
    if (piece && (!modules.inventory || !piece.id || (piece.slot && !modules.equipment))) return null;
    if (existing.length && piece && !sameName(piece,key(existing[0]))) {
        // A blue shirt in a bag does not identify the red one being worn.
        if (key(existing[0]) !== noun || !worn(session,piece)) return null;
    }
    if (piece && (loose.length || (piece.equipped && !piece.slot))) return null;
    if (piece && piece.slot && worn(session,piece) !== takingOff) return null;
    const prior = selectedId && piece?.slot && session.inventory.find(item => item.id === session.equipment?.[piece.slot]);
    const sameSlotReplacement = prior && prior.id !== selectedId && sameName(prior,noun);
    if (takingOff ? (!existing.length && !worn(session,piece))
        : ((existing.length && !sameSlotReplacement) || (!piece && !loose.length))) return null;
    const name = nameOf(piece) || existing[0] || loose[0];
    if (!name || name.length > 90 || (!existing.length && !loose.length && !garment(name))) return null;
    return { kind, name, id: piece?.id, noun, ...(selectedId ? { selectedId } : {}) };
}

// Both equipment chips and language commands use this operation inside the
// canonical World transaction. Unequipping retains the exact inventory item.
function changeEquipment(session, entry, equip) {
    if (!entry?.slot || !entry.id || !session.inventory?.includes(entry)
        || !session.equipment || ['__proto__','constructor','prototype'].includes(entry.slot)) return false;
    const current = session.equipment[entry.slot];
    if (!equip && current && current !== entry.id) return false;
    const prior = session.inventory.find(item => current && item?.id === current);
    if (prior) prior.equipped = false;
    entry.equipped = equip;
    session.equipment[entry.slot] = equip ? entry.id : null;
    return true;
}
function applyClothing(session, modules, action) {
    const checked = clothing(session, modules, action.kind, action.noun, action.selectedId);
    if (!checked || checked.id !== action.id || checked.name !== action.name) return false;
    const equip = action.kind === 'wear';
    const item = action.id && session.inventory.find(row => row?.id === action.id);
    const prior = item?.slot && session.inventory.find(row => row?.id && row.id === session.equipment?.[item.slot]);
    const remove = equip ? key(nameOf(prior)) : action.noun;
    const pieces = clothes(session);
    const replace = names(pieces,remove);
    if (replace.length > 1) return false;
    const next = pieces.filter(piece => !replace.includes(piece));
    if (equip) next.push(action.name);
    const outfit = next.join(', ') || 'No garments recorded.';
    if (outfit.length > 240) return false;

    // Text-only clothing stays separate from real items and cannot create
    // inventory entries, grant modifiers or be used to pay a cost.
    const loose = setAside(session).filter(name => key(name) !== key(action.name));
    if (!equip && !item) loose.push(action.name);
    if (loose.length > 48) return false;
    if (item?.slot && !changeEquipment(session,item,equip)) return false;
    session.removedGarments = loose;
    session.outfit = outfit;
    return true;
}
function bind(o, session, prediction, text, clarify = () => {}) {
    if (!prediction || prediction.score < .88 || !Number.isFinite(prediction.score)) return null;
    const { label, spans } = prediction;
    if (!spans || Object.values(spans).some(chunks => !Array.isArray(chunks) || !chunks.length)) return null;
    if (label === 'travel' && spans.place?.length === 2) {
        // An explicit direction and place may describe one exit. Never
        // discard a conflicting direction or select one of two routes.
        const [a,b] = spans.place.map(word => bind(o,session,{ ...prediction, spans:{...spans,place:[word]} },text));
        return a && b && a.exitIndex === b.exitIndex && a.locationId === b.locationId ? a : null;
    }
    if (Object.values(spans).some(chunks => chunks.length !== 1)) return null;
    const source = session.playerLocation;
    const line = ' ' + key(text) + ' ';
    const part = role => {
        const noun = key(spans[role]?.[0]);
        return noun && line.includes(' ' + noun + ' ') ? noun : '';
    };
    // Single physical action only. Speculation, speech and compound turns
    // stay with the linked DM. These are vetoes, never action selectors.
    if (spans.person || (spans.time && label !== 'wait') || /["“”?!;:\n]|[.]\s+\S/.test(text)
        || /\b(?:no|not|never|don['’]?t|didn['’]?t|won['’]?t|can['’]?t|cannot|without|if|unless|but|and|then|or|before|after|instead|might|would|could|should|maybe|almost|wish|wonder|think|consider|imagine|remember|want|plan|try|ask|say|tell|watch|see|pretend|yesterday|tomorrow|earlier|we|she|he|they|you)\b/i.test(text)) return null;
    const place = part('place'), noun = part('item'), surface = part('surface');
    if (label === 'look' && !place && !noun && !surface && /\b(?:look|see|survey|scan|observe|glance|around|surroundings)\b/i.test(text)) return { kind:'look', source, description:'Look around' };
    if (label === 'wait' && !place && !noun && !surface && !/\d[.,:]\d/.test(text)) {
        const duration = part('time').split(' ');
        const count = Number(duration[0]) || ({one:1, two:2, five:5, ten:10, fifteen:15, thirty:30, an:1})[duration[0]];
        const units = ({min:1, mins:1, minute:1, minutes:1, hour:60, hours:60})[duration[1]];
        const minutes = count * units;
        if (duration.length === 2 && Number.isInteger(minutes) && minutes > 0 && minutes <= 1440)
            return { kind:'wait', minutes, source, description:'Wait ' + minutes + ' min' };
        return null;
    }
    if (label === 'travel' && place && !noun && !surface) {
        const direction = place === 'upstairs' ? 'up' : place === 'downstairs' ? 'down' : place;
        // A model can tag only the head noun in a multiword name. Recover
        // the full label only when it is literally present and adjacent.
        const literals = o.routes.filter(r => {
            const title = key(r.target.name);
            return title && line.includes(' ' + title + ' ');
        });
        if (literals.length > 1) return null;
        const picked = one(o.routes.filter(r => sameName(r.target,place) || key(r.direction) === direction
            || key(r.exit?.text) === place || (r === literals[0]
                && (' ' + key(r.target.name) + ' ').includes(' ' + place + ' '))));
        if (!picked || (literals.length && picked !== literals[0])) {
            clarify('I can’t match that to a single exit here. Choose an exit, edit the destination or send it as story.');
            return null;
        }
        return { kind:label, locationId:picked.target.id, exitIndex:picked.exitIndex, source, description:'Go to ' + picked.target.name };
    }
    if (['wear','remove'].includes(label) && noun && !place && !surface) {
        const result = clothing(session,o.modules,label,noun);
        if (result) return { ...result, source, description:(label === 'wear' ? 'Put on ' : 'Take off ') + result.name };
        if (garment(noun)) clarify('I can’t identify one available garment. Check Outfit, choose an inventory item or send it as story.');
    }
    if (['take','place','inspect'].includes(label) && noun && !place) {
        const options = label === 'take' ? o.items : label === 'place' ? o.held : [...o.items,...o.held,...o.fixtures];
        const possible = names(options,noun);
        if (possible.length > 1) clarify('Several items match. Choose a specific one or give its full name.');
        const item = one(possible);
        if (!item || (!o.inventory && label !== 'inspect')) return null;
        if (label !== 'place') {
            if (surface) return null;
            return { kind:label, source, id:item.id, description:(label === 'take' ? 'Take ' : 'Inspect ') + item.name };
        }
        if (!surface) return null;
        const target = one(names(o.fixtures,surface));
        const dest = target && one(o.destinations.filter(d => d.id === target.id));
        if (!dest) return null;
        return { kind:label, source, id:item.id, destination:dest.id, relation:dest.relation,
            description:'Put ' + item.name + ' ' + dest.relation + ' ' + target.name };
    }
    if (['open','close','lock','unlock'].includes(label) && !surface) {
        const namedDoor = place && (!noun || noun === 'door') && line.includes(' door to ');
        if (!namedDoor && (!noun || place)) return null;
        const target = one(names([...o.doors, ...o.fixtures], namedDoor ? 'door to ' + place : noun));
        const to = ({open:'open', close:'closed', lock:'locked', unlock:'open'})[label];
        const step = target && one(o.transitions.filter(s => s.object === target && s.to === to && !s.explicitChoice));
        if (step) return { kind:'transition', id:target.id, to, source, description:step.label + ' · ' + target.name };
    }
    return null;
}

// This is a veto on optional English flavor text only. It can never turn
// a generated sentence into a movement or an equipment operation.
function contradiction(view, session, action, prose) {
    const current = view.locations.find(loc => loc.id === session.playerLocation);
    const claim = /\byou(?:['’]re| are| stand| remain| find yourself| arrive)?(?: now| still| back| standing)* (?:in|inside|at|on|outside in) (?:the |your )?([^.!?;,\n]+)/ig;
    for (const [,phrase] of prose.matchAll(claim)) {
        const framed = ' ' + key(phrase) + ' ';
        const contains = name => key(name).length >= 3 && framed.startsWith(' ' + key(name) + ' ');
        if (!contains(current?.name) && view.locations.some(l => l.id !== session.playerLocation && contains(l.name))) return true;
    }
    if (['wear','remove'].includes(action.kind)) {
        const noun = key(action.name).split(' ').at(-1);
        const line = ' ' + key(prose) + ' ';
        if (!line.includes(' ' + noun + ' ')) return false;
        return action.kind === 'remove' ? /\byou(?: are|['’]re)?(?: still)? (?:wear|wearing|put on|pull on|slip on)\b/i.test(prose)
            : /\byou (?:remove|take off|pull off|slip off)\b/i.test(prose);
    }
    return false;
}
const api = { contradiction, bind, changeEquipment, applyClothing, clothing, garment, setAside };
if (typeof module === 'object') module.exports = api;
root.HordeWorldActionBinding = api;
})(globalThis);
