/* Direct interaction with authored objects, using the same effects as model turns. */
(function (root) {
'use strict';

const stateOf = (entity, session) => session.entityStates?.[entity.id] || {};
const positionOf = (entity, session) => {
    const state = stateOf(entity, session);
    return Object.prototype.hasOwnProperty.call(state, 'location') ? state.location
        : entity.locationId ?? entity.location ?? entity.startLocation;
};
const relationOf = (entity, session, field) => {
    const state = stateOf(entity, session);
    return Object.hasOwn(state, field) ? state[field] : entity.properties?.[field];
};
const currentState = (entity, session) => stateOf(entity, session).interactableState
    || entity.interactable?.initialState;
const openStates = new Set(['open', 'removed', 'cleared', 'broken']);
const positionLabel = { on: 'on', under: 'under', near: 'near' };

// The narrator, typed inspection and Inspect button all use visible,
// directly contained items. Nested objects stay with their own container.
function visibleContents(fixture, room, session) {
    if (currentState(fixture, session) !== 'open') return undefined;
    return room.items.filter(item => relationOf(item, session, 'containerId') === fixture.id)
        .map(item => item.name);
}

function roomContents(world, session) {
    const index = root.HordeRpgSimulation?.ledger(world, session);
    const nearby = (world.entities || []).filter(entity => (!entity.sessionOrigin || entity.sessionOrigin === session.id)
        && positionOf(entity, session) === session.playerLocation
        && [entity, entity.properties || {}, stateOf(entity, session)].every(entry => entry.visible !== false
            && entry.invisible !== true && entry.hidden !== true && entry.secret !== true && entry.reachable !== false));
    const available = new Map(nearby.map(entity => [entity.id, entity]));
    // Check the entire container chain. A visible open box inside a closed
    // cupboard and cyclic or missing containers must not expose their contents.
    const reachable = new Set();
    function accessible(entity, visited = new Set()) {
        if (!entity || visited.has(entity.id) || visited.size >= 64) return false;
        if (reachable.has(entity.id)) return true;
        visited.add(entity.id);
        for (const field of ['containerId', 'blockedBy']) {
            const id = relationOf(entity, session, field);
            if (!id) continue;
            const barrier = available.get(id);
            if (!barrier || !openStates.has(currentState(barrier, session)) || !accessible(barrier, visited)) return false;
        }
        visited.delete(entity.id);
        reachable.add(entity.id);
        return true;
    }
    const here = nearby.filter(entity => index
        ? index.accessible(entity.id, session.playerLocation) : accessible(entity));
    const objects = new Map(here.map(entity => [entity.id, entity]));
    const items = here.filter(entity => entity.type === 'item' && Number(stateOf(entity, session).quantity ?? entity.quantity ?? 1) > 0);
    const fixtures = here.filter(entity => entity.type !== 'npc' &&
        (entity.interactable || entity.type === 'object' || entity.properties?.supportsItems === true));
    return { items, fixtures, objects, index };
}

// Also used for a later step in a typed move + interaction. A route can
// have an internal identifier without there being a door to manipulate.
function physicalDoors(world, session, location, resolveExit, visited) {
    const doors = [];
    for (const { exit, target } of root.HordeWorldPlayerView.allowedExits(
        world, session, location, resolveExit, visited)) {
        if (!exit?.doorId || exit.physicalDoor === false || doors.some(d => d.id === exit.doorId)) continue;
        const saved = session.unlockedExits?.[exit.doorId];
        const current = saved === true ? 'open' : saved || (['sealed', 'locked'].includes(exit.lockState)
            ? 'locked' : exit.doorInitialState)
            || (exit.requiredItem || exit.lockKeyItem || exit.allowCheckUnlock ? 'locked' : 'open');
        doors.push({ id: exit.doorId, name: 'door to ' + target.name, current,
            ...(exit.closedListenText && ['locked', 'closed', 'sealed'].includes(current)
                ? { closedListenText: String(exit.closedListenText).slice(0, 480) } : {}),
            aliases: ['door', target.name + ' door'], requiredItem: exit.requiredItem || exit.lockKeyItem,
            check: !!(exit.lockAllowCheckUnlock || exit.allowCheckUnlock) });
    }
    return doors;
}

function groundDoors(steps, world, session, resolveExit) {
    let location = session.playerLocation;
    const places = new Map(world.locations.map(place => [place.id, place]));
    const seen = root.HordeWorldPlayerView.project(world, session).visited;
    const norm = value => String(value || '').normalize('NFKC').trim().toLowerCase();
    for (const step of steps) {
        if (step.kind === 'travel') location = step.destination_id;
        if (!['interaction', 'observation'].includes(step.kind) || !places.has(location)) continue;
        if (step.kind === 'interaction' && !['open', 'close', 'lock', 'unlock'].includes(step.operation)) continue;
        const target = norm(step.target_id);
        // Never redirect a registered container or switch to a nearby door.
        if (target && world.entities.some(entity => [entity.id, entity.name].some(label => norm(label) === target))) continue;
        const source = norm(step.source_quote);
        const doors = physicalDoors(world, session, places.get(location), resolveExit, seen);
        const matches = doors.filter(door => [door.name, door.aliases[1]].some(name =>
            norm(name) === target || source.includes(norm(name))));
        if (matches.length === 1) step.target_id = matches[0].id;
        else if (!matches.length && doors.length === 1 && /\bdoor\b/u.test(source)
            && (!target || target === 'door' || target === 'the door')) step.target_id = doors[0].id;
        // Model synonyms are only valid for a real door reached by this
        // step. Use the very same target states as the room action buttons.
        if (step.kind === 'interaction' && doors.some(door => door.id === step.target_id)) {
            step.to_state = { open: 'open', unlock: 'open', close: 'closed', lock: 'locked' }[step.operation];
        }
    }
}

function applyEffect(world, session, type, payload, modules, isLegacySealedExit, reservedIds) {
    const working = root.HordeWorkingState.createWorkingState(world, session);
    try {
        const effect = root.HordeLinkedWorldActions.createWorldEffectRegistry();
        const result = effect.run([{ type, payload }], working, { worldModules: modules, isLegacySealedExit, explicitPlayerChoice: true, sessionId: session.id, reservedIds });
        if (!result.changes[0]) return null;
        const candidate = working.prepare();
        root.HordeWorkingState.assertWorldModelInvariants(world, session, candidate);
        return candidate;
    } finally {
        working.rollback();
    }
}

// Build commands only from this timeline's visible room and held objects.
// A click carries IDs, never executable text or effects from the DOM.
function optionsFor(ports, world, session) {
    const { items, fixtures, objects } = roomContents(world, session);
    const location = ports.getLocationRef(world, session.playerLocation);
    const modules = ports.worldGameRulesForDisplay(world).modules;
    const inventory = modules.inventory;
    const held = inventory ? (session.inventory || []).flatMap(entry => {
        if (!entry?.id || entry.equipped || Object.values(session.equipment || {}).includes(entry.id)) return [];
        return (world.entities || []).filter(item => item.id === entry.id && item.type === 'item');
    }) : [];
    const routes = [], transitions = [], topics = [], partners = [];
    const scene = root.HordeWorldPlayerView.scene(world, session);
    for (const person of scene.people) {
        const npc = objects.get(person.id);
        if (!npc || !person.reachable) continue;
        if (world.actionRules?.unified && npc.sparringPartner === true) partners.push(person);
        if (!Array.isArray(npc.dialogueTopics)) continue;
        for (const entry of npc.dialogueTopics) {
            if (entry?.topic && entry.reply) topics.push({ ...entry, person, npc });
        }
    }
    for (const { index: exitIndex, exit, target } of root.HordeWorldPlayerView.allowedExits(
        world, session, location, ports.resolveWorldExitTarget, scene.visited)) {
        routes.push({ exit, exitIndex, target });
    }
    const doors = physicalDoors(world, session, location, ports.resolveWorldExitTarget, scene.visited);
    for (const door of doors) {
        const { current, requiredItem } = door;
        if (current === 'open') transitions.push({ object: door, to: 'closed', verb: 'close', label: 'Close' });
        else {
            transitions.push({ object: door, to: 'open', verb: 'open',
                label: current === 'closed' ? 'Open' : 'Unlock and open',
                requiredItem: current === 'closed' ? '' : requiredItem });
            if (current === 'closed' && (requiredItem || door.check)) {
                transitions.push({ object: door, to: 'locked', verb: 'lock', label: 'Lock', requiredItem });
            }
        }
    }
    for (const object of fixtures) {
        for (const step of object.interactable?.transitions || []) {
            if (step.from !== currentState(object, session)) continue;
            const verb = { open: 'open', closed: 'close', locked: 'lock' }[step.to];
            const label = step.actionLabel || (verb ? verb[0].toUpperCase() + verb.slice(1) + ' ' + object.name
                : 'Set ' + object.name + ' to ' + step.to);
            transitions.push({ ...step, object, label, verb });
        }
    }
    const destinations = [{ id: '', relation: '', label: 'On the ground' }];
    for (const object of fixtures) {
        if (object.properties?.supportsItems)
            destinations.push({ id: object.id, relation: 'on', label: 'On ' + object.name });
        if (object.interactable && openStates.has(currentState(object, session)))
            destinations.push({ id: object.id, relation: 'in', label: 'In ' + object.name });
    }
    return { items, fixtures, objects, held, location, routes, doors, transitions, topics, partners, destinations, modules, inventory, scene };
}

const activeBout = session => session?.encounter?.status === 'active'
    && root.HordeWorldEncounters.options(session.encounter).length > 0;
const partnerPresent = (o, bout) => o.location?.id === bout.locationId
    && o.partners.some(person => person.id === bout.npcId);
const boutHint = 'Finish the practice bout or choose Withdraw in Room actions first.';
const key = value => String(value || '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ').replace(/^(?:the|a|an) /, '');
const matches = (object, text) => [object.name, object.id, ...Array.isArray(object.aliases) ? object.aliases : []]
    .some(alias => key(alias) && key(alias) === key(text));
// Only shorten names inside the available set. Two mugs still need a
// choice, and the name of an unseen object cannot select a nearby one.
function namedHere(entries, text, object = entry => entry) {
    const exact = entries.filter(entry => matches({ ...object(entry), id: '' }, text));
    const noun = key(text);
    if (exact.length) return exact;
    const short = noun.length < 3 ? [] : entries.filter(entry => key(object(entry).name).endsWith(' ' + noun));
    return short.length ? short : entries.filter(entry => key(object(entry).id) === noun);
}
const blocked = message => ({ kind: 'blocked', message });
const transitionAction = step => ({ kind: 'transition', id: step.object.id, to: step.to });
const topicAction = entry => ({ kind: 'ask', id: entry.person.id, topic: entry.topic });

// Only an authored, visible swimming route can turn a short command into
// movement. Scenery, dialogue and the names of distant places cannot.
function swimAction(ports, world, session, text) {
    if (!session || activeBout(session)) return null;
    // Only collapse incidental gestures and redundant descriptions of the same
    // crossing. Leave speech, decisions and additional actions to roleplay.
    const line=String(text).trim().replace(/^I\s+/i,'').replace(/[.!]$/,'').trim()
        .replace(/^(?:kick (?:the )?sand off my feet|take a deep breath|hold my breath|brace myself),? (?:and |then )(?:I )?(?=(?:wade|dive|jump|step|swim)\b)/i,'')
        .replace(/^((?:step|wade|get|jump|dive) into (?:the )?(?:lake|pool|water|sea|ocean)) for a (?:swim|dip)$/i,'$1')
        .replace(/^(swim (?:back )?to (?:the )?(?:shore|beach|deck|bank)) and (?:climb|get|step) out$/i,'$1');
    if (!/^(?:tread|swim|go|take|jump|dive|wade|get|climb|step|return|head|leave)\b/i.test(line)
        || line.length>140 || /[\n?!;"“”*]|\b(?:and|then|while|unless|if|or|before|after)\b/i.test(line)) return null;
    const leave=/^(?:(?:get|climb|step|swim|wade) out(?: of (?:the )?(water|lake|pool|sea|ocean))?|leave (?:the )?(water|lake|pool|sea|ocean)|(?:return|head|swim|wade)(?: back)? to (?:the )?(?:shore|beach|deck|bank)|swim (?:back|ashore))$/i.exec(line);
    const entry=line.replace(/^(?:(?:go for|take) a (?:swim|dip)|go swimming)(?= in |$)/i,'swim');
    const enter=/^(?:swim(?: laps)?|(?:jump|dive|wade) in|(?:swim|go|jump|dive|wade|get|step) (?:in|into) (?:the )?(water|lake|pool|sea|ocean))$/i.exec(entry);
    const named=/^swim (?:back )?to (.+)$/i.exec(line);
    const timed=/^(?:swim(?: laps)?|tread water)(?: for)? (\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten) ?(?:m|mins?|minutes?)$/i.exec(line);
    if(!leave && !enter && !named && !timed)return null;
    if(session.vehicleTrip)return /\b(?:swim|swimming|water|pool|sea|lake|ocean)\b/i.test(line) ?
        blocked('Get out at a stop first. Choose a swimming area from shore.') : null;
    const source=session.playerLocation;
    const view=ports.worldForSession(world,session);
    const here=view.locations.find(p=>p.id===source);
    const wet=here?.mapWater;
    if(!wet && (!here?.exits?.some(exit=>exit?.mode==='swim') || leave))return null;
    const routes=root.HordeWorldPlayerView.allowedExits(view,session,here,ports.resolveWorldExitTarget)
        .filter(r=>r.exit?.mode==='swim');
    if(!routes.length&&!wet)return null;
    const kind=key(enter?.[1] || leave?.[1] || leave?.[2]).replace(/^ocean$/,'sea');
    const accepts=value=>!kind || kind==='water' || key(value)===kind;
    if(wet && !accepts(wet))return blocked('Check the current swimming area in Exits.');
    if(!wet && timed)return blocked('Enter the water first. Choose a swimming area in Exits.');
    if(wet && (timed||enter)){
        if(enter && /^(?:jump|dive|wade|get|step) /i.test(line))return blocked('You are already in the water.');
        const duration=key(timed?.[1]);
        return {kind:'wait',minutes:!duration?5:Number(duration)||'zero one two three four five six seven eight nine ten'.split(' ').indexOf(duration),swimming:true,source};
    }
    const choices=leave ? routes.filter(r=>!r.target.mapWater)
        : named ? routes.filter(r=>matches(r.target,named[1]))
        : routes.filter(r=>r.target.mapWater && accepts(r.target.mapWater));
    if(choices.length!==1)return blocked(choices.length?'Choose a swimming route in Exits.':'There is no swimming route that way. Check Exits.');
    const {target,index,exit}=choices[0];
    return {kind:'travel',source,locationId:target.id,exitIndex:index,exit};
}

function parse(ports, world, session, text) {
    if (!session || !text) return null;
    if(!activeBout(session)) {
        const transport=root.HordeWorldTransport?.parse(ports,world,session,text)
            || root.HordeWorldTransport?.withSpeech(ports,world,session,text);
        if(transport)return transport;
        const swim=swimAction(ports,world,session,text);
        if(swim)return swim;
    }
    const line = String(text).trim().replace(/^I\s+/i, '').replace(/[.!]$/, '').trim();
    if(!activeBout(session)&&/^(?:buy|sell) /i.test(line)&&!/[\n?!;"“”*]/.test(line)){
        const [verb,...words]=line.split(' ');
        const stock=world.locations.find(p=>p.id===session.playerLocation)?.shop||[];
        const matches=stock.filter(x=>key(x.item)===key(words.join(' ')));
        if(matches.length===1)return {kind:'trade',source:session.playerLocation,verb:verb.toLowerCase(),item:matches[0].item};
    }
    if (!world?.actionRules?.unified && !activeBout(session) && !session.vehicleTrip
        && !world?.locations?.some(p=>p.discoveryFrom===session.playerLocation)) return null;
    if (/^(?:ask|tell|say to|hold up|raise|show)\s+/iu.test(line)) {
        const target = root.HordeRpgSimulation?.addressee(world, session, line);
        if (target && !target.here) return blocked('You can’t speak to that person here. Look around or wait for them.');
    }
    const recall = /^where (?:is|did I (?:leave|put)) (.{1,100}?)\??$/i.exec(line);
    if (recall && !/[\n?!;"“”*]/.test(recall[1]) && root.HordeRpgSimulation) {
        const records = root.HordeRpgSimulation.notebook(world, session);
        const rows = namedHere(records, recall[1]);
        if (rows.length) return { kind: 'recall', query: recall[1], source: session.playerLocation };
    }
    if (!line || line.length > 200 || /[\n?!;"“”*]|\b(?:then|while|unless|if)\b/i.test(line)) return null;
    const source = session.playerLocation;
    if (/^(?:look(?: around)?|l)$/i.test(line)) return { kind: 'look', source };
    if (activeBout(session)) {
        const option = root.HordeWorldEncounters.options(session.encounter)
            .find(item => item.verb === key(line) || key(item.label) === key(line));
        if (option) return { kind: 'bout', verb: option.verb, source };
        if (!/^(inspect|examine|read|look at) /i.test(line)) return blocked(boutHint);
    }
    if (/^(?:search|search here|search the cave|look for a passage|search for (?:a )?(?:hidden |secret )?passage)$/i.test(line)
        && world.locations.some(p=>p.discoveryFrom===source && (!p.sessionOrigin||p.sessionOrigin===session.id)))
        return {kind:'search',source};
    let m = /^wait(?: for)?(?: (\d+|five)(?: ?(?:m|mins?|minutes?))?)?$/i.exec(line);
    if (m) return { kind: 'wait', minutes: !m[1] || /^five$/i.test(m[1]) ? 5 : Number(m[1]), source };
    const view = ports.worldForSession(world, session);
    const o = optionsFor(ports, view, session);
    const choose = (list, make, miss) => list.length > 1
        ? blocked('That could mean more than one thing. Choose the specific action in World info.')
        : list.length === 1 ? { ...make(list[0]), source } : miss ? blocked(miss) : null;
    const authoredItem = name => view.entities.some(e => e.type === 'item' && matches(e, name));
    const spar = /^spar with (.+)$/i.exec(line);
    if (spar) return choose(o.partners.filter(person => key(person.name) === key(spar[1])),
        person => ({ kind: 'spar', id: person.id }), 'Choose an available practice partner in this room.');
    const verbatim = o.transitions.filter(step => step.actionLabel && key(step.label) === key(line));
    if (verbatim.length) return choose(verbatim, transitionAction);
    // Quoted, compound, speculative and conversational input belongs to the DM.
    if (/\band (?:I |we |you |take |go |walk |ask |close |open |put |look |say |wait )/i.test(line.replace(/^unlock and open /i, 'open '))) return null;
    m = /^(?:(?:go|move|walk|travel|head|enter)(?: to| into)? (.+)|(north|east|south|west|up|down|upstairs|downstairs))$/i.exec(line);
    if (m) {
        const query = key(m[1] || m[2]).replace(/^(up|down)(?: the | )?stairs$/, '$1');
        const routes = o.routes.filter(({ exit, target }) => matches(target, query)
            || key(exit.text || exit) === query || key(ports.getExitDirection(exit)) === query);
        const mapped = view.locations.some(place => matches(place, query));
        const walking=/^walk /i.test(line);
        const paths=walking ? routes.filter(r=>r.exit?.mode!=='swim' && !root.HordeWorldTransport?.mode(r.exit)) : routes;
        return choose(paths.length?paths:routes, r => ({kind:'travel', locationId:r.target.id, exitIndex:r.exitIndex,
            ...(walking && !paths.length ? {onFoot:true} : {})}),
            mapped || /^(north|east|south|west|up|down)$/.test(query) ? 'There is no direct exit that way. Choose a connected route.' : '');
    }
    m = /^(?:inspect|examine|read|look at) (.+)$/i.exec(line);
    if (m) return choose(namedHere([...new Set([...o.items, ...o.fixtures, ...o.held])], m[1]),
        item => ({ kind: 'inspect', id: item.id }), authoredItem(m[1]) ? 'You cannot see that here or in your pack.' : '');
    m = /^ask (.+?) about (.+)$/i.exec(line);
    if (m) return choose(o.topics.filter(entry => key(entry.person.name) === key(m[1]) && key(entry.topic) === key(m[2])), topicAction);
    m = /^(open|close|lock|unlock and open|unlock) (.+)$/i.exec(line);
    if (m) {
        const to = { close: 'closed', lock: 'locked' }[key(m[1])] || 'open';
        return choose(o.transitions.filter(step => matches(step.object, m[2]) && step.to === to),
            transitionAction, [...o.doors, ...o.fixtures].some(object => matches(object, m[2]))
                ? 'That change is unavailable in the current state.'
                : view.entities.some(object => object.interactable && matches(object, m[2]))
                    ? 'You cannot reach that from here.' : '');
    }
    m = /^set (.+?) to (.+)$/i.exec(line);
    if (m) return choose(o.transitions.filter(step => matches(step.object, m[1]) && key(step.to) === key(m[2])),
        transitionAction, o.fixtures.some(object => matches(object, m[1])) ? 'That change is unavailable in the current state.' : '');
    // Completed decisions must not fall through to a storyteller on a repeat.
    if (o.fixtures.some(object => object.interactable?.transitions?.some(step => key(step.actionLabel) === key(line))))
        return blocked('That choice is no longer available.');
    if (view.entities.some(object => object.interactable?.transitions?.some(step =>
        step.explicitChoice && key(step.actionLabel) === key(line))))
        return blocked('That choice is out of reach from here.');
    if (!o.inventory) return null;
    m = /^(?:take|pick up|get) (.+)$/i.exec(line);
    if (m) return choose(namedHere(o.items, m[1]), item => ({ kind: 'take', id: item.id }),
        authoredItem(m[1]) ? 'That item is not within reach.' : '');
    m = /^(?:put|place|drop) (.+?) (on|in|into) (.+)$|^drop (.+)$/i.exec(line);
    if (m) {
        const held = namedHere(o.held, m[1] || m[4]);
        if (!held.length && !authoredItem(m[1] || m[4])) return null;
        const item = choose(held,
            entry => ({ kind: 'place', id: entry.id }), 'You need to be carrying that item.');
        if (item.kind === 'blocked') return item;
        if (!m[2] || key(m[2]) === 'on' && /^(ground|floor)$/.test(key(m[3]))) return item;
        const relation = key(m[2]) === 'on' ? 'on' : 'in';
        return choose(namedHere(o.destinations.filter(d => d.relation === relation), m[3], d => o.objects.get(d.id)),
            d => ({ ...item, relation, destination: d.id }), 'Choose an available surface or an open container.');
    }
    return null;
}

function placement(item, room, session) {
    const anchor = room.objects.get(relationOf(item, session, 'anchorId'));
    const container = room.objects.get(relationOf(item, session, 'containerId'));
    if (anchor) return (positionLabel[relationOf(item, session, 'spatialRelation')] || 'on') + ' ' + anchor.name;
    if (container) return 'in ' + container.name;
    // An unanchored prop in the definition has no specified position.
    // Transfers to the ground explicitly clear both parent fields.
    const state = stateOf(item, session);
    return item.type === 'item' && state.location === session.playerLocation
        && state.anchorId === '' && state.containerId === '' ? 'on the ground' : '';
}

// A speaker sees the public arrangement now, independently of which
// moves they witnessed. Exclude the player's pack and all private prose.
function visibleObjects(world, session, scene, input) {
    const room = roomContents(world, session);
    const words = new Set(key(input).split(/[^\p{L}\p{N}]+/u).filter(word => word.length >= 3));
    const redact = value => root.HordeWorldPlayerView.redactNarration(world, scene, String(value || '')).slice(0, 140);
    const latest = new Map();
    for (const event of session.turnEvents || []) {
        if (!event?.committed || event.type !== 'inventory' || event.status !== 'completed') continue;
        latest.set(event.item_id || event.target_id || event.item, event);
    }
    const visible = [...new Set([...room.items, ...room.fixtures])].map(item => {
        const event = latest.get(item.id);
        const anchor = relationOf(item, session, 'anchorId') || '';
        const container = relationOf(item, session, 'containerId') || '';
        // Moving a prop manually in Studio can invalidate the old receipt.
        const samePlace = (event?.anchor_id || '') === anchor && (event?.container_id || '') === container
            && (!anchor || (event?.relation || 'on') === (relationOf(item, session, 'spatialRelation') || 'on'));
        return {
            lastTransfer: samePlace ? event : undefined,
            name: redact(item.name),
            position: redact(placement(item, room, session)) || undefined,
            state: redact(currentState(item, session)) || undefined
        };
    });
    const relevant = item => key(item.name).split(/[^\p{L}\p{N}]+/u).some(word => words.has(word));
    return visible.filter(relevant).concat(visible.filter(item => !relevant(item))).slice(0, 12);
}

function speakerObjects(objects, npc, session) {
    return objects.map(({ lastTransfer: event, ...item }) => {
        if (!event || !item.position) return item;
        const witnessedPlacement = event.actor_id === 'player' && ['drop', 'place', 'move'].includes(event.action)
            && event.to_id === session.playerLocation && event.witnessed_by?.includes(npc.id) === true;
        return { ...item, witnessedPlacement };
    });
}

function look(o, world, session, includeName = true) {
    const people = o.scene.people;
    const company = includeName || people.length <= 3
        ? people.map(person => person.name).join(', ') : people.length + ' people in view';
    const text = [includeName && o.scene.locationName, o.scene.description,
        company ? 'Here: ' + company + '.' : '',
        [...o.items, ...o.fixtures].map(item => {
            const detail = placement(item, o, session) || currentState(item, session);
            return item.name + (detail ? ' (' + detail + ')' : '');
        }).join(' · ')].filter(Boolean).join('\n');
    return root.HordeWorldPlayerView.redactNarration(world, o.scene, text);
}

function reason(result, requiredItem) {
    if (result.requiredItem || requiredItem && result.reason === 'required_item')
        return 'Requires ' + (result.requiredItem || requiredItem) + '.';
    if (result.blockedLabel) return 'Route closed: ' + result.blockedLabel;
    return { no_driver:'There is no available driver for this vehicle.', car_elsewhere:'Your car is parked elsewhere.', world_full:'This World has no room for a vehicle interior.',
        swim_required:'Choose the swimming route in Exits.', boarding_required:'Choose the transport route in Exits.', aboard:'Get out at the stop first.',
        access_denied: 'Access restricted.', insufficient_resource: 'You cannot afford the fare.',
        unpriced_route_cost: 'This fare has no payment rule.', locked_exit: 'This exit is locked.',
        door_locked: 'The door is locked.', actor_cannot_manipulate_items: 'You cannot handle items right now.',
        item_support_in_use: 'Move the objects on or inside it first.',
        container_closed: 'Open the container first.', item_expired: 'This item has expired.' }[result.reason]
        || 'That action is no longer available here.';
}

let pendingNarration;
const lastDescription = new WeakMap();
// A successful impression belongs to this exact in-memory message only.
// Keep the full room description one click away, including every object
// and witness. Never put generated flavor into the turn or the save.
const impressions = new WeakMap();
function presentImpression(target, message, node, place) {
    const result = target?.querySelector(':scope > .msg-text');
    if (!result || !message?.roomAction) return;
    if (!node.isConnected) target.prepend(node);
    // A single inventory receipt can be tucked under its close-up.
    // Never hide a second event, a bystander's action or a choice.
    const handling = ['take','place'].includes(message.roomAction) && !/[\r\n]/u.test(message.text);
    if (!handling && (message.roomAction !== 'travel' || !place)) return;
    const details = document.createElement('details');
    details.className = 'world-room-details';
    const summary = document.createElement('summary');
    summary.textContent = handling ? 'Inventory change' : place + ' · Room details';
    result.before(details);
    details.append(summary,result);
}
function restoreImpression(row, session, message) {
    const saved = impressions.get(message);
    if (!saved || !session?.storyPrefs?.narrateActions || saved.session !== session
        || saved.text !== message.text || saved.location !== message.location) return;
    const node = document.createElement('span');
    node.className = 'world-room-impression';
    node.textContent = saved.prose;
    presentImpression(row.querySelector('.msg-bubble'),message,node,saved.place);
}
function stopNarrating() {
    if (!pendingNarration) return;
    pendingNarration.controller.abort();
    pendingNarration.node.remove();
    pendingNarration = null;
}

// Optional, transient writing. Keep it outside the transcript data used by
// saves, memories, rollback and future model calls, even on a provider error.
async function describeRoomResult(ports, world, session, action, text) {
    if ((!world.actionRules?.unified && !action.description) || !session.storyPrefs?.narrateActions || !ports.narrateRoomAction
        || !['look', 'inspect', 'take', 'place', 'transition', 'travel', 'wait', 'wear', 'remove'].includes(action.kind)
        || ports.getCurrentWorldSession() !== session || ports.state.activeWorldId !== world.id) return;
    const inspection = action.kind === 'look' || action.kind === 'inspect';
    const message = session.history?.at(-1);
    const log = document.getElementById('world-messages-container');
    const target = inspection ? document.getElementById('world-room-action-feedback')
        : [...(log?.children || [])].find(row => row.dataset.worldMessageId === message?.id
            && row.classList.contains('world-room-result'))?.querySelector('.msg-bubble');
    if (!target) return;
    const version = session._worldEpoch;
    const place = session.playerLocation;
    const controller = new AbortController();
    const node = document.createElement('span');
    node.className = 'world-room-impression';
    node.setAttribute('aria-live', 'polite');
    node.setAttribute('aria-busy', 'true');
    node.textContent = 'Writing…';
    target.prepend(node);
    const request = pendingNarration = { controller, node };
    const timer = setTimeout(() => { if (pendingNarration === request) stopNarrating(); }, 45000);
    try {
        const previous = lastDescription.get(session);
        const prose = await ports.narrateRoomAction(world, session, action, text, controller.signal,
            previous && (previous.place === place || action.kind === 'travel') ? previous.text : '');
        if (!prose || controller.signal.aborted || pendingNarration !== request || !node.isConnected
            || ports.getCurrentWorldSession() !== session || ports.state.activeWorldId !== world.id
            || session._worldEpoch !== version || session.playerLocation !== place
            || session.history?.at(-1) !== message || !session.storyPrefs?.narrateActions) return;
        lastDescription.set(session, { place, text: prose });
        const follow = !inspection && log.scrollHeight - log.clientHeight - log.scrollTop < 48;
        node.textContent = prose;
        node.setAttribute('aria-busy', 'false');
        if (!inspection) {
            const title = action.kind === 'travel'
                ? root.HordeWorldPlayerView.scene(ports.worldForSession(world,session),session).locationName : '';
            impressions.set(message,{ session, prose, text:message.text, location:message.location, place:title });
            presentImpression(target,message,node,title);
        }
        if (follow) log.scrollTop = log.scrollHeight;
    } catch {
        // The local result remains playable with an unavailable narrator.
    } finally {
        clearTimeout(timer);
        if (pendingNarration === request) pendingNarration = null;
        if (node.getAttribute('aria-busy') === 'true') node.remove();
    }
}

function inspectHere(view, o, session, action) {
    const item = [...o.items, ...o.fixtures, ...o.held].find(item => item.id === action.id);
    if (action.kind === 'inspect' && !item) return '';
    const state = item && currentState(item, session);
    const outcome = item?.interactable?.transitions?.find(step => step.explicitChoice && step.to === state);
    const contents = item && visibleContents(item, o, session);
    const position = item && (o.held.some(held => held.id === item.id) ? 'carried' : placement(item, o, session));
    return item ? root.HordeWorldPlayerView.redactNarration(view, o.scene, [item.name, position, outcome?.resultText || item.playerDescription || item.description || item.properties?.visibleDescription, state,
        contents && root.HordeWorldPlayerView.describeContents(item.name, contents)].filter(Boolean).join(' · '))
        : look(o, view, session);
}

function applyRoomAction(ports, world, session, view, o, action, stop) {
    let message, movement;
    const withdrawing = action.kind === 'bout' && action.verb === 'withdraw';
    const before = ports.getWorldTimeData(world, session).currentTotalMinutes;
    let minutes = world.actionRules?.unified ? Math.max(0, Math.min(60, Math.trunc(Number(world.actionRules.minutes ?? 1) || 0))) : 0;
    const event = { id: 'direct_' + ((Number(session.worldStateVersion) || 0) + 1),
        actor_id: 'player', status: 'completed', witnessed_by: ['player'], location_id: session.playerLocation };
    let source = 'engine_room_action';
    if (action.kind === 'spar' || action.kind === 'bout') {
        const existing = session.encounter;
        const starting = action.kind === 'spar';
        const partner = o.partners.find(person => person.id === action.id);
        if (starting && !partner) return stop('That practice partner is unavailable.');
        if (!starting && !activeBout(session)) return stop('There is no active practice bout.');
        if (!starting && !withdrawing && !partnerPresent(o, existing))
            return stop('Your partner is no longer available. Choose Withdraw to finish.');
        const encounter = root.HordeWorldEncounters;
        const outcome = starting ? encounter.start({ npcId: partner.id, name: partner.name,
            locationId: session.playerLocation }, ports.rollSecureDie)
            : encounter.act(existing, action.verb, ports.rollSecureDie);
        if (!outcome.ok) return stop(outcome.message);
        session.encounter = outcome.state;
        minutes = !starting && !withdrawing && (outcome.state.round > existing.round || outcome.state.status !== 'active') ? 1 : 0;
        source = 'engine_sparring';
        message = outcome.text;
        Object.assign(event, { type: 'sparring', action: starting ? 'start' : action.verb,
            target_id: outcome.state.npcId, round: outcome.state.round, outcome: outcome.state.status });
    } else if (action.kind==='continueRide') {
        const target=view.locations.find(p=>p.id===action.locationId);
        const result=ports.movePlayerAlongWorldPath(world,session,target,
            {exit:action.exit,board:true,continueRide:action,showTravelToast:false});
        if(!result.ok||!result.continuing)return stop(reason(result),result.reason);
        minutes=0;
        message=(session.vehicleTrip.mode==='car'?'You drive on. ':'You stay aboard. ')+root.HordeWorldTransport.status(world,session).direction;
        Object.assign(event,{type:'time',minutes_elapsed:0});
    } else if (action.kind==='disembark'||action.kind==='returnTrip') {
        const result=root.HordeWorldTransport.disembark(ports,world,session,action.kind==='returnTrip');
        if(result.error)return stop(result.error,'not_at_stop');
        minutes=0;
        if(result.returning){
            message='You stay aboard for the return trip. '+root.HordeWorldTransport.status(world,session).direction;
            Object.assign(event,{type:'time',minutes_elapsed:0});
        }else{
            movement=result;
            ports.rollForScenePopulation(session.playerLocation,false);
            message='You get out at '+ports.getLocationRef(world,session.playerLocation).name+'.';
        }
    } else if (action.kind === 'trade') {
        if(!o.location?.shop?.some(stock=>stock.item===action.item))return stop('Check what this counter sells.');
        const sale=ports.executeCommerceTransactions(world,session,[{type:action.verb,item:action.item,quantity:1}],{silent:true})[0];
        if(!sale?.success)return stop(({cannot_afford:'You cannot afford that.',vendor_away:'The counter is unattended.',
            module_disabled:'Commerce is off in this World.',currency_not_configured:'Choose a currency in World Studio.',
            insufficient_stock:'Sold out.',inventory_full:'Your pack is full.',merchant_stock_full:'The shop has enough of that.'})[sale?.reason]
            || 'The trade could not be completed.',sale?.reason);
        source='engine_trade';
        message='You '+action.verb+' '+sale.item+' for '+sale.total+' '+ports.worldGameRulesForDisplay(world).currencyName+'.';
        Object.assign(event,{type:'inventory',action:action.verb==='buy'?'add':'remove',item:sale.item,quantity:1,evidence:message});
    } else if (action.kind === 'search') {
        const found=view.locations.filter(p=>p.discoveryFrom===session.playerLocation && p.hidden
            && !session.discoveredPassages?.includes(p.id)
            && o.location.exits.some(e=>ports.resolveWorldExitTarget(view,e)?.id===p.id));
        if(!found.length)return stop('No new passage here.');
        (session.discoveredPassages ||= []).push(...found.map(p=>p.id));
        message='You find a passage to '+found.map(p=>p.name).join(', ')+'.';
        Object.assign(event,{type:'environment',action:'discover',evidence:message});
    } else if (action.kind === 'travel') {
        const routes = o.routes.filter(route => route.target.id === action.locationId
            && (action.exitIndex == null || route.exitIndex === action.exitIndex)
            && (action.exit == null || JSON.stringify(action.exit) === JSON.stringify(route.exit)));
        if (routes.length !== 1) return stop('Choose a single connected exit.', 'invalid_exit');
        if (routes[0].exit?.mode==='swim' && action.onFoot)
            return stop('Swimming is required here. Choose the swimming route in Exits.', 'swim_required');
        if (root.HordeWorldTransport?.mode(routes[0].exit)&&action.onFoot)
            return stop('This route requires transport. Choose it in Exits to board.', 'boarding_required');
        const { target, exit } = routes[0];
        movement = ports.movePlayerAlongWorldPath(world, session, target, { exit, board:true, showTravelToast: false });
        if (!movement.ok || !movement.moved) return stop(reason(movement), movement.reason);
        minutes = movement.travelMinutes;
        if(movement.boarding){
            const trip=session.vehicleTrip;
            message=(trip.mode==='car'?'You start driving toward ':'You board the '+trip.mode+' for ')+trip.to+'.';
        }
        else {
            ports.rollForScenePopulation(target.id, false);
            message = exit?.mode==='swim'
                ? (target.mapWater ? 'You swim into ' : 'You climb out at ') + target.name + '.'
                : 'You move to ' + target.name + '.';
        }
    } else if (action.kind === 'wear' || action.kind === 'remove') {
        if (!root.HordeWorldActionBinding.applyClothing(session, o.modules, action))
            return stop('Your outfit or equipment changed. Check it before trying again.');
        message = 'You ' + (action.kind === 'wear' ? 'put on ' : 'take off ')
            + (/^(the|a|an|your|my) /i.test(action.name) ? '' : 'your ') + action.name + '.';
        source = 'engine_outfit';
        Object.assign(event, { type:'outfit', outfit:session.outfit, action:action.kind,
            item:action.name, ...(action.id ? { item_id:action.id } : {}) });
    } else if (action.kind === 'wait') {
        minutes = action.minutes;
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
            return stop('Wait between 1 and 1,440 minutes.');
        if(action.swimming && !o.location?.mapWater)return stop('Enter the water first.');
        if(action.swimming && root.HordeSwimming && !root.HordeSwimming.canSwim(world,session,o.location,minutes))
            return stop('Too tired for that swim. Try fewer minutes or get out and rest on shore.', 'swim_exhausted');
        message = (action.swimming ? 'You swim for ' : 'You wait ') + minutes + (minutes === 1 ? ' minute.' : ' minutes.');
        source = 'engine_wait';
        Object.assign(event, { type: 'time', minutes_elapsed: minutes, ...(action.swimming?{action:'swim'}:{}) });
    } else if (action.kind === 'ask') {
        const entry = o.topics.find(t => t.person.id === action.id && t.topic === action.topic);
        if (!entry) return stop('That conversation is no longer available.');
        message = entry.person.name + ' — “' + entry.reply + '”';
        const learned = root.HordeWorldPlayerView.introducedName(entry.npc, entry.reply);
        Object.assign(event, { type: 'dialogue', actor_id: entry.person.id, evidence: entry.reply,
            ...(learned ? { known_name: learned } : {}) });
    } else {
        let type, payload, required;
        if (action.kind === 'transition') {
            const step = o.transitions.find(t => t.object.id === action.id && t.to === action.to);
            if (!step) return stop('That choice is no longer available.');
            type = 'interactable_transition';
            payload = { target_id: step.object.id, to_state: step.to };
            required = step.requiredItem;
            message = step.resultText || (step.verb ? 'You ' + step.verb + ' ' + step.object.name + '.'
                : 'You set ' + step.object.name + ' to ' + step.to + '.');
            Object.assign(event, { type: 'environment', target_id: step.object.id, action: step.to });
            if (step.verb && ['open', 'closed', 'locked'].includes(step.to))
                event.evidence = 'The player ' + ({ open: 'opened', closed: 'closed', locked: 'locked' })[step.to]
                    + ' the ' + step.object.name + '.';
        } else {
            const take = action.kind === 'take';
            const item = (take ? o.items : o.held).find(item => item.id === action.id);
            if (!o.inventory || !item || (!take && action.kind !== 'place')) return stop('That item is out of reach.');
            const destination = o.destinations.find(d => d.id === (action.destination || '') && d.relation === (action.relation || ''));
            if (!destination || take && destination.id) return stop('Choose an open container or a surface.');
            type = 'item_transfer';
            payload = { item_id: item.id, from_id: take ? session.playerLocation : 'player',
                to_id: take ? 'player' : session.playerLocation };
            if (destination.relation === 'in') payload.container_id = destination.id;
            if (destination.relation === 'on') Object.assign(payload, { anchor_id: destination.id, relation: 'on' });
            message = take ? 'You take ' + item.name + '.' : 'You put ' + item.name + ' '
                + (destination.id ? destination.relation + ' ' + o.objects.get(destination.id).name : 'on the ground') + '.';
            Object.assign(event, { type: 'inventory', action: take ? 'add' : 'drop', item: item.name, target_id: item.id,
                ...payload });
            const detail = root.HordeWorldPerception?.observableAction(view, session, event);
            if (detail) event.evidence = 'The player ' + detail;
        }
        let candidate;
        try {
            candidate = applyEffect(view, session, type, payload, o.modules,
                (w, s, exit) => ports.worldExitLegacySealed(s, exit, w), new Set(world.entities.map(entity => entity.id)));
        } catch (error) {
            if (error.name !== 'BlockedAction') throw error;
            const needed = view.entities.find(e => e.id === required)?.name || required;
            return stop(reason(error, needed), error.reason);
        }
        if (!candidate) return stop('That action made no change.');
        if (event.type === 'inventory' && event.action === 'add') {
            const split = candidate.session.inventory.at(-1);
            if (split?.id && candidate.world.entities.some(item => item.id === split.id && item.splitFromId === event.item_id))
                event.item_id = split.id;
        }
        for (const field of ['entityStates', 'inventory', 'unlockedExits']) session[field] = candidate.session[field];
        const existing = new Set(world.entities.map(entity => entity.id));
        world.entities.push(...candidate.world.entities.filter(entity => !existing.has(entity.id)));
    }
    if (minutes || movement) {
        session.turnCount++;
        root.HordeWorldTime.setAbsoluteMinutes(world, session, before + minutes);
    }
    if (!movement) {
        if (event.evidence && ['inventory', 'environment'].includes(event.type)) {
            // Capture before the clock tick. New arrivals only see the result.
            event.witnessed_by.push(...(root.HordeWorldPerception?.localWitnesses(view, session, event) || []));
        }
        event.evidence ||= message;
        root.HordeWorldPerception?.perceiveConfirmedEvent(view, session, event);
    }
    if (minutes || movement) {
        const prior = new Set((session.turnEvents || []).map(event => event.id));
        ports.runLivingWorldTick(world, session, { fromMinute: before, travelling: !!movement });
        ports.syncNPCSchedules(world, session);
        if (!movement && source !== 'engine_sparring') {
            const notes = root.HordeWorldPlayerView.waitNotes(view, session, prior, o.scene);
            if (notes.length) message += '\n' + notes.join(' ');
        }
    }
    if (minutes && session.vehicleTrip && before < session.vehicleTrip.arrival && before+minutes >= session.vehicleTrip.arrival)
        message+=' The '+session.vehicleTrip.mode+' stops at '+session.vehicleTrip.to+'.';
    if (source === 'engine_sparring') {
        if (minutes && activeBout(session)
            && !partnerPresent(optionsFor(ports, ports.worldForSession(world, session), session), session.encounter)) {
            session.encounter = root.HordeWorldEncounters.act(session.encounter, 'withdraw', ports.rollSecureDie).state;
            event.outcome = 'withdrawn';
            message += ' Your partner leaves and the bout ends.';
        }
        message += '\n' + root.HordeWorldEncounters.summary(session.encounter);
        event.evidence = message;
    }
    if (movement) {
        ports.recordEngineWorldTravel(world, session, movement);
        const after = optionsFor(ports, ports.worldForSession(world, session), session);
        if(!movement.boarding) message += '\n' + look(after, view, session, false);
    } else {
        const scene = { ...ports.buildWorldSceneFrame(world, session), player_location_changed: false };
        const receipt = { version: 1, turn_id: 'engine_room_' + event.id, summary: message, scene,
            events: [event], entity_updates: [], state_updates: {} };
        ports.recordWorldTurnCommit(world, session, { receipt, acceptedEvents: [event], informationalEvents: [],
            rejectedEvents: [], entityPatches: [], legacyArgs: {}, sceneAssertion: scene }, {}, source);
    }
    // Perception above owns NPC observations. Never copy the player's view
    // into every bystander's memory, especially after a timed movement.
    ports.addWorldMessage('system', message, { roomAction: action.kind, location: session.playerLocation, witnesses: [],
        ...(action.kind === 'ask' ? { speechAttributions: [
            { speaker: event.actor_id, listeners: ['player'], statement: event.evidence }
        ] } : {}),
        deferPersist: true, deferEmbedding: true }, session, world);
    return { message, movement, event };
}

// All verbs use the same synchronous mutation code, whether the source
// was a button, a single command or one step of a grounded sequence.
// The outer transaction owns the save, rollback and any narration.
function restriction(session, action) {
    const withdrawing = action.kind === 'bout' && action.verb === 'withdraw';
    if (activeBout(session) && action.kind !== 'bout') return { message:boutHint };
    if (!withdrawing && (session.pendingCheck || session.pendingChecks?.length))
        return { message:'Resolve the pending check first.', reason:'pending_check' };
    if (!withdrawing && (session.playerState?.status || 'active') !== 'active')
        return { message:'You cannot act right now.' };
    return null;
}

async function executeSequence(ports,world,session,plan) {
    stopNarrating();
    const report = text => {
        const box = document.getElementById('world-room-action-feedback');
        if (box && ports.getCurrentWorldSession() === session) {
            box.removeAttribute('data-duplicate');
            box.textContent = text;
        }
    };
    let failure, last, moved = false, subject;
    const saved = await ports.commitWorldPlayerStateChange(world,session,questOptions => {
        for (const [index,step] of plan.steps.entries()) {
            const stop = (message, reason = 'blocked') => {
                failure = { ok:false, reason, message:'Step '+(index+1)+' of '+plan.steps.length+' — '+message+' No steps were saved.' };
                return false;
            };
            // Resolve after each tick. The preceding command may have moved
            // the player, split a stack or allowed an NPC to take the item.
            const view = ports.worldForSession(world,session);
            const o = actionOptions(ports,view,session);
            let hint, code;
            const action = root.HordeWorldActionBinding.bind(o,session,step,step.text,(message,reason) => { hint=message; code=reason; });
            // An NPC may already have opened the named cabinet. Continue
            // without charging a second action or fabricating an event.
            if (!action && code === 'already_open' && index < plan.steps.length-1) continue;
            if (!action) return stop(hint || 'Choose one reachable target for that action.', 'unbound');
            if (step.pronoun && !root.HordeWorldActionBinding.sameReferent(action,subject)) return stop('Name the item instead of “it”.','unbound');
            const issue = restriction(session,action);
            if (issue) return stop(issue.message,issue.reason);
            if (action.kind === 'look' || action.kind === 'inspect') {
                if (index!==plan.steps.length-1 || !last) return stop('Put the inspection last.');
                const text = inspectHere(view,o,session,action);
                if (!text) return stop('You cannot see that here.');
                last = { action, message:text };
                continue;
            }
            const applied = applyRoomAction(ports,world,session,view,o,action,stop);
            if (!applied) return false;
            last = { ...applied, action };
            if (applied.movement) moved = true;
            if (action.kind === 'take') subject = { id:applied.event.item_id };
            else if (action.kind === 'remove') subject = action;
            else if (!applied.movement) subject = null;
            // Keep intermediate discoveries and pickup objectives even if
            // the final action leaves the room or sets the item back down.
            if (index < plan.steps.length-1) ports.evaluateQuestProgress(world,session,questOptions);
        }
        return !!last;
    });
    if (!saved) {
        const result = failure || { ok:false, reason:'save_failed', message:'Could not save the sequence. No steps were saved.' };
        report(result.message);
        return result;
    }
    if (moved && ports.getCurrentWorldSession() === session) ports.playWorldLocationBgm(ports.worldForSession(world,session),session);
    const inspection = ['look','inspect'].includes(last.action.kind);
    report(inspection ? last.message : last.message.split('\n')[0]);
    if (!inspection) document.getElementById('world-room-action-feedback')?.setAttribute('data-duplicate','true');
    void describeRoomResult(ports,world,session,last.action,last.message);
    return { ok:true, linkedTurn:true, text:last.message, steps:plan.steps.length };
}


// Retain a read-only inspection across a repaint of the same timeline and turn.
let inspectionView = null;
async function execute(ports, world, session, action) {
    inspectionView = null;
    const feedback = document.getElementById('world-room-action-feedback');
    const report = text => {
        if (ports.getCurrentWorldSession() === session && feedback) {
            feedback.removeAttribute('data-duplicate');
            feedback.textContent = text;
        }
    };
    const fail = (message, reason = 'blocked') => {
        report(message);
        return { ok: false, reason, message };
    };
    if (!session || !world || ports.getCurrentWorldSession() !== session || ports.state.activeWorldId !== world.id
        || (action.source && action.source !== session.playerLocation)
        || document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view'))
        return fail('This scene has changed. Reopen the room.', 'stale_timeline');
    if (ports.worldTurnInProgress || ports.worldMutationInProgress) return fail('Finish the current action first.', 'busy');
    stopNarrating();
    if (action.kind === 'blocked') return fail(action.message);
    const view = ports.worldForSession(world, session);
    const o = optionsFor(ports, view, session);
    if (action.kind === 'recall') {
        const rows = namedHere(root.HordeRpgSimulation.notebook(view, session), action.query);
        const text = rows.map(row => row.name + ' · ' + row.detail).join('\n');
        if (!text) return fail('You have no record of that item.');
        report(text);
        return { ok: true, text };
    }
    if (action.kind === 'look' || action.kind === 'inspect') {
        const text = inspectHere(view,o,session,action);
        if (!text) return fail('You cannot see that here.');
        report(text);
        inspectionView = { session, worldId:world.id, place:session.playerLocation,
            epoch:session._worldEpoch, turn:session.turnCount, last:session.history?.at(-1), text };
        void describeRoomResult(ports, world, session, action, text);
        return { ok: true, text };
    }
    const issue = restriction(session,action);
    if (issue) return fail(issue.message,issue.reason);
    let message, movement, failure;
    const saved = await ports.commitWorldPlayerStateChange(world, session, () => {
        const applied = applyRoomAction(ports,world,session,view,o,action,(text,code) => {
            failure = fail(text,code);
            return false;
        });
        if (!applied) return false;
        ({ message, movement } = applied);
        return true;
    });
    if (!saved) return failure || fail('The action was not saved. Your previous state has been restored.', 'save_failed');
    if (ports.getCurrentWorldSession() === session && movement) ports.playWorldLocationBgm(ports.worldForSession(world, session), session);
    // Keep the complete result in the transcript. The composer only needs a
    // short confirmation on travel, even on a very crowded platform.
    report(['spar', 'bout'].includes(action.kind) ? message : message.split('\n')[0]);
    if (ports.getCurrentWorldSession() === session && session.history?.at(-1)?.text === message)
        feedback?.setAttribute('data-duplicate','true');
    if(!action.speech)void describeRoomResult(ports, world, session, action, message);
    return { ...movement, ok: true, linkedTurn: true, text: message };
}

function render(ports, sourceWorld, sourceSession, world, session, routeControls) {
    clearReview();
    const section = document.getElementById('world-room-objects');
    const list = document.getElementById('world-room-object-list');
    const quick = document.getElementById('world-room-quick-actions');
    const o = optionsFor(ports, world, session);
    const trip=root.HordeWorldTransport?.status(world,session);
    const banner=document.getElementById('world-ride');
    if(banner){
        banner.hidden=!trip;
        banner.textContent=trip ? (trip.mode==='car'?'Driving':trip.mode)+' · '+trip.heading : '';
    }
    list.replaceChildren();
    quick.replaceChildren();
    const notice = document.getElementById('world-room-action-feedback');
    const stamp = inspectionView;
    if (!stamp || stamp.session !== sourceSession || stamp.worldId !== sourceWorld.id
        || stamp.place !== sourceSession.playerLocation || stamp.turn !== sourceSession.turnCount
        || stamp.epoch !== sourceSession._worldEpoch || stamp.last !== sourceSession.history?.at(-1)
        || !notice.textContent.startsWith(stamp.text)) {
        inspectionView = null;
        notice.textContent = '';
    }
    const canAct = !session.pendingCheck && !session.pendingChecks?.length
        && ports.normalizePlayerRulesState(world, session).status === 'active';
    const fighting = activeBout(session);
    const button = (group, label, action) => {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = 'tool-btn';
        control.textContent = label;
        if (group === quick && action.kind) control.dataset.action = action.kind;
        control.disabled = (!canAct || fighting && action.kind !== 'bout')
            && !['inspect', 'look'].includes(action.kind) && action.verb !== 'withdraw';
        control.onclick = () => execute(ports, sourceWorld, sourceSession,
            { source: o.location.id, ...(typeof action === 'function' ? action() : action) });
        group.append(control);
        return control;
    };
    button(quick, 'Look around', { kind: 'look' });
    if(!fighting && world.locations.some(p=>p.discoveryFrom===session.playerLocation&&!session.discoveredPassages?.includes(p.id)))
        button(quick,'Search here',{kind:'search'});
    if (fighting) button(quick, 'Withdraw', { kind: 'bout', verb: 'withdraw' });
    else if(trip) {
        if(trip.atStop){
            const t=session.vehicleTrip;
            const stop=root.HordeWorldTransport.stopAccess(ports,world,session);
            if(stop.open(t.toId)){
                button(quick,'Get out',{kind:'disembark'});
                for(const {target,action,exit} of root.HordeWorldTransport.continuations(ports,world,session)){
                    const fare=exit.fare?' · '+exit.fare.amount+' '+exit.fare.resourceId:'';
                    button(quick,(t.mode==='car'?'Drive on':'Stay aboard')+' · '+target.name+' · '+Math.ceil(exit.travelTime)+' min'+fare,action);
                }
            }
            else{
                if(banner)banner.textContent='Stop closed · '+t.to;
                if(stop.open(t.fromId))button(quick,'Return to '+t.from,{kind:'returnTrip'});
                button(quick,'Wait 5 min',{kind:'wait',minutes:5});
            }
        } else {
            button(quick,'+1 min',{kind:'wait',minutes:1});
            if(trip.remaining>1)button(quick,trip.remaining>1440?'Ride 24 hours':'To stop · '+trip.remaining+' min',
                {kind:'wait',minutes:Math.min(1440,trip.remaining)});
        }
    }else {
        const swimming=o.routes.filter(r=>r.exit?.mode==='swim');
        if(swimming.length===1){
            const {target,exit,exitIndex}=swimming[0];
            const label=(target.mapWater?'Swim here':'Get out')+(exit.travelTime?' · '+exit.travelTime+' min':'');
            const control=button(quick,label,{kind:'travel',locationId:target.id,exitIndex,exit});
            const option=routeControls?.get(exitIndex);
            control.disabled ||= !!option?.disabled;
            control.title=option?.title||target.name;
            control.setAttribute('aria-label',label+' · '+target.name);
        }
        if(o.location?.mapWater){
            const duration=root.HordeSwimming?.canSwim(world,session,o.location,5)===false ? 1 : 5;
            const laps=button(quick,'Swim '+duration+' min',{kind:'wait',minutes:duration,swimming:true});
            laps.disabled ||= root.HordeSwimming?.canSwim(world,session,o.location,duration)===false;
        }
        button(quick, 'Wait 5 min', { kind: 'wait', minutes: 5 });
    }
    const row = (title, detail = '') => {
        const element = document.createElement('div');
        element.className = 'world-room-object';
        const name = document.createElement('strong');
        name.textContent = title;
        element.append(name);
        if (detail) {
            const description = document.createElement('span');
            description.textContent = detail;
            element.append(description);
        }
        list.append(element);
        return element;
    };
    if(!fighting&&o.location?.shop?.length&&o.modules.commerce){
        const available=!o.location.staffedCounter || root.HordeRpgSimulation.counterStaff(world,session,o.location.id).length;
        if(!available)row('Counter','Unattended');
        else {
            const market=session.economy?.markets?.[o.location.id];
            for(const stock of o.location.shop){
                const offer=Object.values(market||{}).find(item=>item.item===stock.item)||stock;
                const group=row(offer.item,offer.price+' '+ports.worldGameRulesForDisplay(world).currencyName+' · '+offer.quantity+' left');
                const buy=button(group,'Buy '+offer.item,{kind:'trade',verb:'buy',item:offer.item});
                if(!offer.quantity)buy.disabled=true;
            }
        }
    }
    if (fighting) {
        const bout = session.encounter;
        const group = row('Practice with ' + bout.name, root.HordeWorldEncounters.summary(bout));
        if (partnerPresent(o, bout)) {
            for (const { verb, label } of root.HordeWorldEncounters.options(bout))
                button(group, label, { kind: 'bout', verb });
        } else {
            group.append('Your partner is no longer available.');
            button(group, 'Withdraw', { kind: 'bout', verb: 'withdraw' });
        }
    }
    for (const item of o.items) {
        const group = row(item.name, placement(item, o, session));
        if (o.inventory) button(group, 'Take ' + item.name, { kind: 'take', id: item.id });
        if (item.description || item.playerDescription || item.properties?.visibleDescription)
            button(group, 'Inspect ' + item.name, { kind: 'inspect', id: item.id });
    }
    for (const object of [...o.fixtures, ...o.doors]) {
        const group = row(object.name, object.current || currentState(object, session));
        if (object.description) button(group, 'Inspect ' + object.name, { kind: 'inspect', id: object.id });
        for (const step of o.transitions.filter(t => t.object === object)) {
            const control = button(group, step.label, transitionAction(step));
            if (step.requiredItem) {
                const hint = document.createElement('span');
                hint.textContent = 'Requires ' + (world.entities.find(e => e.id === step.requiredItem)?.name || step.requiredItem);
                group.append(hint);
                control.title = hint.textContent;
            }
        }
    }
    for (const person of o.scene.people) {
        const topics = o.topics.filter(t => t.person === person);
        const spar = !fighting && o.partners.includes(person);
        if (!topics.length && !spar) continue;
        const group = row(person.name);
        for (const entry of topics) button(group, 'Ask about ' + entry.topic, topicAction(entry));
        if (spar) button(group, 'Spar with ' + person.name, { kind: 'spar', id: person.id });
    }
    if (root.HordeNpcSocial?.enabled(world) && !fighting) {
        // Offer a question only after a witnessed exchange. The suggestion
        // contains the player's label and fills the composer without sending.
        const seen = new Set();
        const events = (session.turnEvents || []).filter(e => e?.type === 'social'
            && e.location_id === o.location.id && e.status === 'completed' && e.committed === true
            && e.item && e.witnessed_by?.includes('player')).slice(-6).reverse();
        for (const event of events) {
            const item = world.entities.find(n => n.id === event.item && n.type === 'item');
            if (!item || seen.has(item.id) || !item.name || item.hidden || item.secret || item.visible === false) continue;
            const people = o.scene.people.filter(person => person.reachable
                && [event.actor_id,event.target_id].includes(person.id));
            if (!people.length) continue;
            seen.add(item.id);
            const group = row(item.name, event.action === 'contested'
                ? 'You saw a disagreement over this.' : 'You saw someone step aside.');
            for (const person of people) {
                const who = person.knownName || 'the ' + person.name.replace(/^(?:an?|the) /iu,'')
                    .replace(/^./u,c => c.toLowerCase());
                const prompt = 'I ask ' + who + ', “Why did you want the ' + item.name + '?”';
                if (root.HordeRpgSimulation?.addressee(world,session,prompt)?.id !== person.id) continue;
                const ask = document.createElement('button');
                ask.type = 'button';
                ask.className = 'tool-btn';
                ask.textContent = 'Ask ' + who;
                ask.classList.add('world-social-question');
                ask.title = 'Draft a question about ' + item.name;
                ask.disabled = !canAct;
                ask.onclick = () => {
                    const input = document.getElementById('world-user-input');
                    if (!input.value.trim()) {
                        input.value = prompt;
                        input.dispatchEvent(new Event('input',{ bubbles:true }));
                    }
                    input.focus();
                };
                group.append(ask);
            }
        }
    }
    if (o.held.length) {
        const group = row('Place a carried item');
        const choose = (label, choices) => {
            const select = document.createElement('select');
            select.className = 'tool-select';
            select.setAttribute('aria-label', label);
            for (const [value, title] of choices) select.add(new Option(title, value));
            select.disabled = !canAct;
            group.append(select);
            return select;
        };
        const item = choose('Carried item', o.held.map(entry => [entry.id, entry.name]));
        button(group, 'Inspect item', () => ({ kind: 'inspect', id: item.value }));
        const destination = choose('Place to put item', o.destinations.map(d => [d.id ? d.relation + ':' + d.id : '', d.label]));
        button(group, 'Place item', () => {
            const chosen = o.destinations[destination.selectedIndex];
            return { kind: 'place', id: item.value, relation: chosen.relation, destination: chosen.id };
        });
    }
    if (world.actionRules?.unified && root.HordeRpgSimulation) {
        const records = root.HordeRpgSimulation.notebook(world, session);
        if (records.length) {
            const details = document.createElement('details');
            const title = document.createElement('summary');
            title.textContent = 'Object notes (' + records.length + ')';
            details.append(title);
            for (const record of records) {
                const text = document.createElement('p');
                text.textContent = record.name + ' · ' + record.detail;
                details.append(text);
            }
            list.append(details);
        }
    }
    section.hidden = !list.childElementCount;
    if (!section.hidden) {
        const actions = document.createElement('button');
        actions.type = 'button';
        actions.className = 'tool-btn';
        actions.textContent = 'Room actions';
        actions.onclick = () => {
            const panel = document.getElementById('world-status-panel');
            if (panel.classList.contains('is-collapsed')) document.getElementById('world-hud-toggle').click();
            ports.setWorldStatusTab('now');
            section.scrollIntoView({ block: 'start' });
            section.querySelector('button, select')?.focus({ preventScroll: true });
        };
        quick.append(actions);
    }
    if (root.HordeLabsUI?.worldControl) {
        const mode = document.createElement('button');
        mode.type = 'button';
        mode.id = 'world-brain-mode';
        if (!allowsLocalReading(world)) mode.dataset.dmOnly = 'true';
        mode.className = 'tool-btn';
        quick.append(mode);
        root.HordeLabsUI.worldControl();
    }
}

let reading = null;
function actionOptions(ports,view,session) {
    const o = optionsFor(ports,view,session);
    o.routes = o.routes.map(route => ({ ...route, direction: ports.getExitDirection(route.exit) }));
    return o;
}
function ground(ports, world, session, result, text, clarify) {
    const o = actionOptions(ports,ports.worldForSession(world,session),session);
    return root.HordeWorldActionBinding.bind(o, session, result, text, clarify);
}
function sameAction(a,b) {
    return !!a && !!b && ['kind','id','locationId','exitIndex','to','destination','relation','name','minutes']
        .every(key => a[key] === b[key]);
}
function clearReview() {
    const box = document.getElementById('world-brain-review');
    if (box) { box.hidden = true; box.replaceChildren(); }
}
async function interpret(ports,world,session,input,text,brain) {
    const start = { epoch:session._worldEpoch, version:session.worldStateVersion, source:session.playerLocation };
    let edited = false;
    const cancel = () => { edited = true; };
    const current = () => !edited && ports.getCurrentWorldSession() === session && ports.state.activeWorldId === world.id
        && ports.state.worlds.find(entry => entry.id === world.id) === world && input.value === text
        && session._worldEpoch === start.epoch && session.worldStateVersion === start.version
        && session.playerLocation === start.source && !ports.worldTurnInProgress && !ports.worldMutationInProgress
        && !document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view')
        && !document.getElementById('world-play-view')?.classList.contains('hidden');
    const next = { continueTurn:true };
    const stale = { ok:false, reason:'stale_timeline' };
    const generation = brain.snapshot().generation;
    input.addEventListener('input', cancel, { once:true });
    const binding = root.HordeWorldActionBinding;
    const command = binding.commandText(text, actionOptions(ports,ports.worldForSession(world,session),session));
    let result;
    try { result = await brain.read('world',command); }
    finally { input.removeEventListener('input', cancel); }
    if (generation !== brain.snapshot().generation && brain.snapshot().status !== 'unavailable') return stale;
    if (!current()) { result?.mark('stale'); return stale; }
    if (!result) return next;
    if (!brain.current(result)) return stale;
    if (binding.storyReason(result,command)) {
        result?.mark('abstained');
        return next;
    }
    const sequence = binding.plan(result,command);
    let action, clarification;
    if (result && !['none','sequence','clarify'].includes(result.label)) {
        try { action = ground(ports,world,session,result,command, reason => { clarification = reason; }); }
        catch { clarification = 'Check the current room before trying that action.'; }
    }
    if (!sequence && !action) {
        if (!clarification && !binding.needsChoice(result,command) && !binding.automaticStep({ ...result,text:command })) return next;
        result?.mark('unbound');
        clarification ||= 'Choose a specific exit or item, edit the steps, or send this as story.';
    }
    const apply = async () => {
        clearReview();
        if (!current() || !brain.current(result) || (!sequence && !sameAction(action,ground(ports,world,session,result,command)))) {
            result.mark('stale');
            return stale;
        }
        const outcome = sequence ? await executeSequence(ports,world,session,sequence)
            : await execute(ports,world,session,action);
        result.mark(outcome.ok ? 'applied' : outcome.reason === 'unbound' ? 'unbound' : 'blocked');
        if (outcome.ok && ports.getCurrentWorldSession() === session && input.value === text) {
            input.value = '';
            input.style.height = '';
        }
        // A rolled-back transaction increments the epoch. Only offer
        // editing, never send the failed plan down a second execution path.
        if (sequence && !outcome.ok && ports.getCurrentWorldSession() === session
            && ports.state.activeWorldId === world.id && input.value === text && brain.current(result))
            showReview(null,outcome.message,true);
        return outcome;
    };
    function showReview(proposal,reason,editOnly = false) {
        const box = document.getElementById('world-brain-review');
        if (!box) return { ok:false, reason:'unavailable' };
        const button = (label, run) => {
            const control = document.createElement('button');
            control.type = 'button';
            control.className = 'tool-btn';
            control.textContent = label;
            control.onclick = run;
            return control;
        };
        const first = proposal ? button(proposal,apply) : document.createElement('span');
        if (!proposal) first.textContent = reason;
        box.replaceChildren(first);
        if (!editOnly) box.append(button('Send as story', () => {
            clearReview();
            if (current()) return ports.executeWorldTurn({ type:'unassisted_story' });
        }));
        box.append(button('Edit', () => { clearReview(); input.focus(); }));
        box.hidden = false;
        input.addEventListener('input', clearReview, { once:true });
        if (proposal) result.mark('review');
        return { ok:false, reason:'review' };
    }
    if (result?.policy === 'assist' && (sequence?.automatic || action && binding.automaticStep({ ...result,text:command })))
        return apply();
    const proposed = sequence ? 'Try '+sequence.steps.length+' steps · '+sequence.steps.map(s=>s.text.replace(/^i /,'')).join(' → ')
        : action?.description;
    return showReview(proposed,clarification);
}
// Older action-capable Worlds predate the checkbox. Respect an explicit
// opt-out and preserve freeform play in purely narrative Worlds.
function allowsLocalReading(world) {
    return world.actionRules?.unified ?? (world.gameRules?.profileId !== 'pure_narrative');
}
function submit(ports) {
    const world = ports.state.worlds.find(entry => entry.id === ports.state.activeWorldId);
    const session = ports.getCurrentWorldSession();
    if (!world || !session?.setupComplete
        || document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view')) return false;
    const input = document.getElementById('world-user-input');
    const text = input?.value;
    if (!text?.trim()) return false;
    const brain = root.HordeTinyBrain3;
    const active = allowsLocalReading(world) && brain?.enabled('world') && root.HordeWorldActionBinding && !activeBout(session);
    const action = parse(ports, world, session, text) || (activeBout(session) ? blocked(boutHint) : null);
    if (!active && !action) return false;
    if (reading?.session === session && reading.text === text) return Promise.resolve({ ok:false, reason:'busy' });
    clearReview();
    if (active && !action && brain.snapshot().policy !== 'shadow') {
        const request = reading = { session,text };
        input.setAttribute('aria-busy','true');
        return interpret(ports,world,session,input,text,brain).finally(() => {
            if (reading === request) {
                reading = null;
                input.removeAttribute('aria-busy');
            }
        });
    }
    if (active) observeAction(ports,world,session,action,brain,text);
    if (!action) return false;
    return execute(ports, world, session, action).then(result => {
        if (result.ok && input.value === text && ports.getCurrentWorldSession() === session) {
            // Boarding is already durable. Retry only the dialogue on a provider failure.
            if (action.speech && ports.state.activeWorldId===world.id) {
                input.value=action.speech;
                return {continueTurn:true};
            }
            input.value = '';
            input.style.height = '';
        }
        return result;
    });
}

function observeAction(ports,world,session,action,brain,text) {
    try {
        // Snapshot only publicly selectable choices before the original action
        // can mutate the live session. Nothing is applied in the callback.
        const o = actionOptions(ports,ports.worldForSession(world,session),session);
        const before = { playerLocation:session.playerLocation, outfit:session.outfit,
            removedGarments:session.removedGarments, equipment:{...session.equipment},
            inventory:(session.inventory || []).map(item => typeof item === 'string' ? item : {...item}) };
        text = root.HordeWorldActionBinding.commandText(text,o);
        void brain.read('world',text).then(result => {
            if (!result || !brain.current(result) || result.label === 'none') return;
            if (result.label === 'sequence' || result.label === 'clarify') {
                if (!root.HordeWorldActionBinding.plan(result,text)) result.mark('unbound');
                return;
            }
            const bound = root.HordeWorldActionBinding.bind(o,before,result,text);
            result.mark(!bound ? 'unbound' : !action ? 'grounded' : sameAction(bound,action) ? 'matched' : 'different');
        }).catch(() => {});
    } catch { /* Optional observation must never prevent the original turn. */ }
}

root.HordeWorldSceneControls = { render, restoreImpression, clearReview, roomContents, placement, visibleContents, visibleObjects, speakerObjects, physicalDoors, groundDoors, parse, execute, submit, stopNarrating, activeBout, boutHint };
})(globalThis);
