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
// These checks only restrict automation. The classifier supplies the verb,
// arguments and clause boundaries. A strong score alone never selects a route.
const directions = { upstairs:'up', downstairs:'down', outside:'out', inside:'in' };
const direction = name => Object.hasOwn(directions,key(name)) ? directions[key(name)] : key(name);
const motion = /\b(?:north|south|east|west|northeast|northwest|southeast|southwest|upstairs|downstairs|up|down|outside|inside)\b/g;
const routeHint = 'I can’t match that to a single exit here. Choose an exit or edit the destination.';
// Only peel off limited conversational padding. An unknown clause, a
// quotation, a correction or a condition stays intact for the interpreter.
// Never trim the end of a long message to fit the classifier.
function commandText(text, options) {
    if (typeof text !== 'string' || text.length > 512 || /["“”?!;:\n]/.test(text)) return text;
    let line = text.trim().replace(/^(?:ok(?:ay)?|alright|right|well|fine)[ ,]+(?=i\s)/i,'');
    // Preserve both actions. Temporal order matters more than word order.
    const timed=/^i (take off|put on) my (shirt|coat|hat) (after|before) i (walk into|enter|go to) (?:the )?([\p{L} -]+)\.?$/iu.exec(line);
    if(timed && !/\b(?:not|or|and|unless|if|then|maybe)\b/i.test(line)
        && options?.routes?.filter(r=>sameName(r.target,key(timed[5]))).length===1){
        const clothing=timed[1].toLowerCase()+' my '+timed[2];
        const travel='walk into the '+timed[5];
        line='I '+(/^after$/i.test(timed[3])?travel+' and '+clothing:clothing+' and '+travel)+'.';
    }
    const rejected = /^i(?:'m|’m| am) not (?:going|heading|walking) (?:to|into|inside) (?:the )?([\p{L} ]+)\.\s+(?=i\s)/iu.exec(line);
    if (rejected) {
        // A contrast may only select a *different*, explicitly named exit.
        const following = line.slice(rejected[0].length);
        const refused = options?.routes.filter(r => sameName(r.target,key(rejected[1])));
        const named = options?.routes.filter(r => (' '+key(following)+' ').includes(' '+key(r.target.name)+' '));
        if (refused?.length !== 1 || named?.length !== 1 || named[0].target.id === refused[0].target.id
            || !/^i (?:keep (?:walking|going)|walk|go|head|step|enter|duck|slip)\b/i.test(following)
            || /\b(?:and|then|also)\b/i.test(following)) return text;
        line = following;
    }
    // Equivalent final clauses can otherwise mask a high-confidence first
    // step. Keep every target and the original draft for narration and review.
    // The model and the normal per-step safety checks still have to agree.
    if (/^i (?:walk|head|go|step|move|run|enter) [\p{L} -]+ and (?:i )?check my surroundings\.?$/iu.test(line))
        line = line.replace(/check my surroundings(?=\.?$)/i, 'look around');
    if (/^i (?:(?:take|slip|pull|peel) off|remove) (?:my|the) [\p{L} -]+ and (?:i )?put it on again\.?$/iu.test(line))
        line = line.replace(/put it on again(?=\.?$)/i, 'put it back on');
    return line.replace(/^i keep (?:walking|going) /i, 'I walk ')
        .replace(/,\s*(?:(?:my )?(?:shoulders hunched|head down|collar up)(?: against (?:the )?(?:rain|wind|cold))?|(?:quietly|carefully|quickly|slowly))\.?$/i,'.');
}
function travel(o, session, words, line, clarify) {
    const hold = () => { clarify(routeHint); return null; };
    const slots = words.map(key);
    if (!slots.length || slots.length > 3 || slots.some(x => !x || !line.includes(' '+x+' '))) return hold();
    // Longest literal wins for “Front Yard” vs “Yard”. Two unrelated
    // names or two routes to the same room still need disambiguation.
    const literals = o.routes.flatMap(r => [r.target.name,...(Array.isArray(r.target.aliases) ? r.target.aliases : [])]
        .map(key).filter(s => s && line.includes(' '+s+' ')));
    const titles = [...new Set(literals)].filter(s => !literals.some(t => s !== t && (' '+t+' ').includes(' '+s+' ')));
    if (titles.length > 1) return hold();
    const title = titles[0];
    if (slots.length > 2 && !title) return hold();
    const rest = title ? line.replace(' '+title+' ',' ') : line;
    const hints = [...new Set(rest.match(motion) || [])];
    const side = r => direction(r.direction);
    const matches = (r,s) => sameName(r.target,s) || side(r) === direction(s)
        || key(r.exit?.text) === s || (title && sameName(r.target,title) && (' '+title+' ').includes(' '+s+' '));
    const options = o.routes.filter(r => (!title || sameName(r.target,title))
        && slots.every(s => matches(r,s) || (title && hints.some(h => s === h+' '+title)))
        // An extra direction outside the name must describe the edge.
        // “West to West Pier” cannot take an eastbound route.
        && hints.every(s => side(r) === direction(s)));
    const picked = one(options);
    if (!picked || !picked.target.id || picked.target.id === session.playerLocation) return hold();
    if (picked.exit?.mode==='swim') {
        clarify('Choose Swim or Get out in Exits to cross the water.');
        return null;
    }
    if (picked.exit?.fare || String(picked.exit?.cost || '').trim()) {
        clarify('This route has a cost. Choose that exit separately to confirm it.');
        return null;
    }
    return { kind:'travel', locationId:picked.target.id, exitIndex:picked.exitIndex, source:session.playerLocation,
        description:'Go to ' + picked.target.name };
}
const uncertain = /\b(?:no|not|never|without|if|unless|but|or|before|after|instead|might|would|could|should|maybe|perhaps|almost|nearly|wish|wonder|think|consider|imagine|remember|want|plan|try|ask|say|tell|watch|see|pretend|yesterday|tomorrow|earlier|we|she|he|they|you|as|while|from|past|hope|begin|start|stop|decide|was|am|used|will|toward|towards|approach|hesitate|considering|dream|dreaming|suppose|about|rather|other|either|between|near|avoid|refuse|cancel|except|only|until|later|when|once|just before|first door)\b/i;
const speech = /["“”'‘’?!:\n()[\]{}<>*\/\\]/;
const stepVerbs = {
    travel:'go head walk step stride dash leave enter move return take climb run rush duck cross slip make sneak stroll hurry drift wander pass cut follow',
    open:'open',
    take:'take pick grab collect pocket retrieve lift scoop get',
    remove:'take remove pull slip slide shrug peel',
    wear:'put pull slip wear don',
    inspect:'inspect examine read study check look',
    place:'put set place lay rest',
    look:'look survey scan check'
};
const fillers = {
    travel:'to into onto through over the my back straight right out in inside outside stairs steps up down path way across for north south east west northeast northwest southeast southwest upstairs downstairs',
    open:'the door to', take:'the my up', wear:'on back the my', remove:'off the my', inspect:'at the my closely',
    place:'the my back down onto on into in', look:'around about my surroundings room the me'
};
function automaticStep(step) {
    const { label, spans, text } = step;
    if (!Object.hasOwn(stepVerbs,label) || typeof text !== 'string' || !spans || !Number.isFinite(step.score) || step.score < .99 || step.score>1
        || !/^i\s/i.test(text.trim()) || speech.test(text) || uncertain.test(text)
        || /[,;]|[.]\s*\S|\b(?:then|and)\b/i.test(text) || text.trim().split(/\s+/).length>14) return false;
    const clause = key(text).split(' ').slice(1);
    if (['slowly','quietly','quickly','carefully'].includes(clause[0])) clause.shift();
    const verb = clause.shift();
    if (!stepVerbs[label].split(' ').includes(verb)) return false;
    // For actions with inverse meanings, check polarity and placement.
    if (label === 'remove' && verb !== 'remove' && !clause.includes('off')) return false;
    if (label === 'wear' && !['wear','don'].includes(verb) && !clause.includes('on')) return false;
    if (label === 'travel' && verb === 'leave' && !clause.includes('for')) return false;
    if (label === 'travel' && verb === 'take' && !clause.some(w => ['stairs','steps'].includes(w))) return false;
    if (label === 'travel' && verb === 'make' && !clause.includes('way')) return false;
    if (label === 'look' && !clause.some(w=>['around','about','room','surroundings'].includes(w))) return false;
    if (label === 'place' && !clause.some(w=>['on','onto','in','into'].includes(w))) return false;
    if ((label === 'take' && clause.includes('off')) || (label === 'wear' && clause.includes('off'))) return false;
    // Unaccounted content can change intent (“brush the dust off my
    // shirt”) or distinguish similar names (“east lobby”, “blue mug”).
    let left = ' '+clause.join(' ')+' ';
    if (label === 'travel' && spans.place?.length) left = left.replace(/ through (?:the )?door (?:to|into) /u,' ');
    for (const [role,chunks] of Object.entries(spans)) {
        if (!(label === 'travel' ? role === 'place' : label === 'open' && role === 'place' || role === 'item' || label === 'place' && role === 'surface')) return false;
        if (!Array.isArray(chunks) || !chunks.length) return false;
        for (const chunk of chunks) {
            const s = key(chunk);
            if (!s || !left.includes(' '+s+' ')) return false;
            left = left.replace(' '+s+' ',' ');
        }
    }
    return left.trim().split(/\s+/).every(w => !w || fillers[label].split(' ').includes(w));
}

function sameReferent(action,subject) {
    return !!subject && action.id === subject.id && (!!action.id || action.name === subject.name);
}
function plan(result, text) {
    const actions = result?.steps;
    if (!Array.isArray(actions) || actions.length < 2 || actions.length > 3 || result.label !== 'sequence'
        || !Number.isFinite(result.score) || result.score < .88 || result.score>1 || speech.test(text) || uncertain.test(text)
        || !/^\s*i\s/i.test(text)) return null;
    let previous;
    for (const [index,step] of actions.entries()) {
        if (!step || typeof step.text!=='string' || !step.spans || !Number.isFinite(step.score) || step.score<.88 || step.score>1
            || !Object.hasOwn(stepVerbs,step.label) || uncertain.test(step.text)
            || (['inspect','look'].includes(step.label) && index!==actions.length-1)) return null;
        if (step.pronoun && !(previous==='take' && ['place','inspect'].includes(step.label)
            || previous==='remove' && step.label==='wear')) return null;
        if (step.label!=='travel') previous=step.label;
    }
    return { steps:actions, automatic:result.score>=.99 && actions.every(automaticStep) };
}
// Abstaining hands the original draft to the full scene interpreter.
// These are vetoes, never a way to authorize part of a longer message.
function storyReason(result, text) {
    const s = String(text || '').trim();
    if (!s || s.length > 512) return 'long';
    const speech = /["“”„«»]|(?:^|\s)['‘][^'’\n]+['’](?=\s|[.,!?]|$)/u.test(s);
    const directions = new Set((s.toLowerCase().match(motion) || []).map(direction));
    if (!speech && /\b(?:or|either|instead|unless|if)\b/i.test(s) && directions.size > 1) return '';
    if (/\b(?:tomorrow|next (?:week|month|year)|in my dreams|when the clock strikes)\b/iu.test(s)) return 'unperformed';
    // A lock change needs a key and a room-specific state transition.
    // Hand the entire trip to the World interpreter for a single decision.
    if (/\b(?:unlock|relock|lock)\b/i.test(s) && /\b(?:and|then)\b/i.test(s)
        && /\b(?:climb|enter|go|walk|head|step|move|leave|return)\b/i.test(s)
        && !/\b(?:or|either|if|unless|instead)\b/i.test(s)) return 'door_sequence';
    if (speech || /\b(?:say|ask|tell|whisper|mutter|murmur|reply|call out|shout|joke|laugh|confess|explain|answer|blurt|hiss|remark)\b/iu.test(s)) return 'dialogue';
    if (/\b(?:in theory|in my (?:head|mind|imagination|memory)|only if|as soon as|nowhere near|through the motions|stop myself|except I (?:actually )?don['’]?t|don['’]?t go (?:inside|in|through)|stop (?:just )?(?:short of|before)|walk (?:straight |right )?(?:past|by))\b|\?\s*no\b/iu.test(s)) return 'unperformed';
    // A classifier without an actionable prediction does not own the
    // composer. Keep short, genuinely underspecified commands for review.
    const narrative = /[.!?…]\s+\S|\n|\b(?:as if|like a|on the edge of|point to|at the thought|on (?:his|her|their|my) face)\b/iu.test(s)
        || /^(?:i\s+)?(?:take (?:a |another )?(?:deep )?(?:breath|moment|second|look at|sip|beat)|look (?:up at|over at|away|down at)|open my (?:mouth|eyes)|turn (?:my|to|toward|towards)|move my|put my (?:hands?|fingers?|weight|back|head)|step (?:aside|closer)|run (?:a|my) (?:hand|finger)|pull (?:a|my) face)\b/iu.test(s);
    if ((narrative && !plan(result,s)?.automatic) || result?.reason === 'unsupported') return 'narrative';
    return '';
}

function needsChoice(result,text) {
    if (storyReason(result,text)) return false;
    // A possessive name can contain an apostrophe. It cannot turn an
    // unresolved request into an authorized move. Let reported speech pass.
    text = text.trim().replace(/^i\s+(?:slowly|quietly|quickly|carefully)\s+/i, 'I ');
    if (/^i\s+/i.test(text) && !/["“”]|\b(?:say|said|ask|tell|wonder|imagine|remember|watch|hear|think|see|dream)\b/i.test(text)
        && /\b(?:or|instead|either|unless|if)\b/i.test(text)
        && new Set((text.toLowerCase().match(motion) || []).map(direction)).size > 1) return true;
    if (!/^\s*(?:i\s+)?(?:go|walk|move|head|step|enter|wander|run|take|pick|grab|put|pull|remove|wear|slip|make|return|travel|climb|open|close|turn|drop|inspect|place|choose|follow|pass|look|dash|rush|sneak|stride|stroll|cross|drift|duck|hurry|leave|collect|pocket|set|lay)\b/i.test(text)) return false;
    if (/\b(?:i (?:say|read|tell)|in my (?:imagination|memory|head|thoughts)|in a dream|in the (?:photo|picture)|walk (?:right )?by|(?:step|move) away from)\b/i.test(text)) return false;
    // A verb or punctuation alone is weak evidence. When the model
    // abstains or asks for clarification, interrupt only for a plausible
    // route, competing choices, an object command or linked operations.
    if (!result || ['none','clarify'].includes(result.label)) {
        const request = text.replace(/^i\s+/i,'');
        const route = /^(?:go|walk|move|head|step|enter|wander|run|climb|travel|return|dash|rush|sneak|stride|stroll|cross|drift|duck|hurry|leave|take)\b/i.test(request);
        if (route && (/\b(?:north|south|east|west|upstairs|downstairs|stairs|exit|entrance|doorway|inside|outside)\b/i.test(request)
            || /^\S+\s+(?:back|there|left|right|up|down|out|in|that way)(?:\s+where\b.*)?[.! ]*$/i.test(request)
            || /\b(?:into|towards?|through|to|for|between|over)\s+(?:the|a|an|my|that|this|either|whichever|there)\b/i.test(request)
                && !/\b(?:when|while|as if|stop|pretend)\b/i.test(request)
            || /^enter\s+(?:the|a|an|which|whichever)\b/i.test(request))) return true;
        if (/\b(?:or|either|instead|one of|other (?:one|door|exit)|which|whichever)\b/i.test(request)
            || route && /\b(?:other|that) way\b/i.test(request)) return true;
        if (/\b(?:then|and|unless|if)\s+(?:i\s+)?(?:go|walk|head|enter|move|step|grab|open|take|pick|put|wear|remove|leave|drop|place|set|slip|look|inspect|turn|climb|pull)\b/i.test(request)) return true;
        return /^(?:take|put|pull|slip|remove|wear|grab|pick|drop|open|close|set|place)\s+(?:off |on |up )?(?:the |my |a |an )?[\p{L}-]+(?: [\p{L}-]+){0,4}[.! ]*$/iu.test(request)
            && result?.label === 'clarify';
    }
    return result.label === 'sequence' || /\b(?:then|or|either|instead|other|there|which|that way|back|stairs|exit|one of|unless|if|but)\b|[,;]/i.test(text)
        || /\band\b/i.test(text) && !/^unlock and open\b/i.test(text)
        || /^(?:i\s+)?(?:go|walk|move|head|step|enter|wander|run|climb|travel|return|dash|rush|sneak|stride|stroll|cross|drift|duck|hurry)\b/i.test(text.trim());
}


function bind(o, session, prediction, text, clarify = () => {}) {
    if (!prediction || prediction.score < .88 || prediction.score > 1 || !Number.isFinite(prediction.score)) return null;
    const { label, spans } = prediction;
    if (!spans || Object.values(spans).some(chunks => !Array.isArray(chunks) || !chunks.length)) return null;
    if (Object.entries(spans).some(([role,chunks]) => chunks.length !== 1
        && !(label === 'travel' && role === 'place' && chunks.length <= 3))) return null;
    const source = session.playerLocation;
    const line = ' ' + key(text) + ' ';
    const part = role => {
        const noun = key(spans[role]?.[0]);
        return noun && line.includes(' ' + noun + ' ') ? noun : '';
    };
    // Single physical action only. Speculation, speech and compound turns
    // stay with the linked DM. These are vetoes, never action selectors.
    if (spans.link || spans.person || (spans.time && label !== 'wait') || /["“”?!;:\n]|[.]\s+\S/.test(text)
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
    if (label === 'travel' && !noun && !surface) {
        if (place) return travel(o,session,spans.place,line,clarify);
        // Some checkpoints tag the verb correctly but leave a bare stair
        // direction untagged. Require a complete, affirmative stair clause.
        const stairs = /^ i (?:go|head|run|walk|climb|step|rush) (?:back )?(up|down) (?:the )?(?:stairs|steps) $/u.exec(line);
        if (!spans.place && stairs) return travel(o,session,[stairs[1]],line,clarify);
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
        const relation = /\b(?:in|into)\b/i.test(text) ? 'in' : /\b(?:on|onto)\b/i.test(text) ? 'on' : '';
        const dest = target && relation && one(o.destinations.filter(d => d.id === target.id && d.relation === relation));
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
        if (label === 'open') {
            const state = target?.current ?? session.entityStates?.[target?.id]?.interactableState ?? target?.interactable?.initialState;
            if (state === 'open') {
                clarify(target.name + ' is already open.', 'already_open');
                return null;
            }
            if (state !== 'closed' || !step || step.requiredItem || step.check || step.actionLabel
                || step.resultText || target.check || step.cost || step.effects || step.requires) return null;
        }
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
const api = { commandText, storyReason, contradiction, bind, plan, sameReferent, needsChoice, automaticStep, changeEquipment, applyClothing, clothing, garment, setAside };
if (typeof module === 'object') module.exports = api;
root.HordeWorldActionBinding = api;
})(globalThis);
