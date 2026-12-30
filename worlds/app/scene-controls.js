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
    const nearby = (world.entities || []).filter(entity => positionOf(entity, session) === session.playerLocation
        && [entity, entity.properties || {}, stateOf(entity, session)].every(entry => entry.visible !== false
            && entry.hidden !== true && entry.secret !== true && entry.reachable !== false));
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
    const here = nearby.filter(entity => accessible(entity));
    const objects = new Map(here.map(entity => [entity.id, entity]));
    const items = here.filter(entity => entity.type === 'item' && Number(stateOf(entity, session).quantity ?? entity.quantity ?? 1) > 0);
    const fixtures = here.filter(entity => entity.type !== 'npc' &&
        (entity.interactable || entity.type === 'object' || entity.properties?.supportsItems === true));
    return { items, fixtures, objects };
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

function applyEffect(world, session, type, payload, modules, isLegacySealedExit) {
    const working = root.HordeWorkingState.createWorkingState(world, session);
    try {
        const effect = root.HordeLinkedWorldActions.createWorldEffectRegistry();
        const result = effect.run([{ type, payload }], working, { worldModules: modules, isLegacySealedExit, explicitPlayerChoice: true, sessionId: session.id });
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
const blocked = message => ({ kind: 'blocked', message });
const transitionAction = step => ({ kind: 'transition', id: step.object.id, to: step.to });
const topicAction = entry => ({ kind: 'ask', id: entry.person.id, topic: entry.topic });

function parse(ports, world, session, text) {
    if (!session || (!world?.actionRules?.unified && !activeBout(session)) || !text) return null;
    const line = String(text).trim().replace(/^I\s+/i, '').replace(/[.!]$/, '').trim();
    if (!line || line.length > 200 || /[\n?!;"“”*]|\b(?:then|while|unless|if)\b/i.test(line)) return null;
    const source = session.playerLocation;
    if (/^(?:look(?: around)?|l)$/i.test(line)) return { kind: 'look', source };
    if (activeBout(session)) {
        const option = root.HordeWorldEncounters.options(session.encounter)
            .find(item => item.verb === key(line) || key(item.label) === key(line));
        if (option) return { kind: 'bout', verb: option.verb, source };
        if (!/^(inspect|examine|read|look at) /i.test(line)) return blocked(boutHint);
    }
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
        return choose(routes, r => ({ kind: 'travel', locationId: r.target.id, exitIndex: r.exitIndex }),
            mapped || /^(north|east|south|west|up|down)$/.test(query) ? 'There is no direct exit that way. Choose a connected route.' : '');
    }
    m = /^(?:inspect|examine|read|look at) (.+)$/i.exec(line);
    if (m) return choose([...new Set([...o.items, ...o.fixtures, ...o.held])].filter(item => matches(item, m[1])),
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
    if (m) return choose(o.items.filter(item => matches(item, m[1])), item => ({ kind: 'take', id: item.id }),
        authoredItem(m[1]) ? 'That item is not within reach.' : '');
    m = /^(?:put|place|drop) (.+?) (on|in|into) (.+)$|^drop (.+)$/i.exec(line);
    if (m) {
        if (!authoredItem(m[1] || m[4])) return null;
        const item = choose(o.held.filter(entry => matches(entry, m[1] || m[4])),
            entry => ({ kind: 'place', id: entry.id }), 'You need to be carrying that item.');
        if (item.kind === 'blocked') return item;
        if (!m[2] || key(m[2]) === 'on' && /^(ground|floor)$/.test(key(m[3]))) return item;
        const relation = key(m[2]) === 'on' ? 'on' : 'in';
        return choose(o.destinations.filter(d => d.relation === relation && matches(o.objects.get(d.id), m[3])),
            d => ({ ...item, relation, destination: d.id }), 'Choose an available surface or an open container.');
    }
    return null;
}

function placement(item, room, session) {
    const anchor = room.objects.get(relationOf(item, session, 'anchorId'));
    const container = room.objects.get(relationOf(item, session, 'containerId'));
    if (anchor) return (positionLabel[relationOf(item, session, 'spatialRelation')] || 'on') + ' ' + anchor.name;
    return container ? 'in ' + container.name : '';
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
    return { access_denied: 'Access restricted.', insufficient_resource: 'You cannot afford the fare.',
        unpriced_route_cost: 'This fare has no payment rule.', locked_exit: 'This exit is locked.',
        door_locked: 'The door is locked.', actor_cannot_manipulate_items: 'You cannot handle items right now.',
        container_closed: 'Open the container first.', item_expired: 'This item has expired.' }[result.reason]
        || 'That action is no longer available here.';
}

async function execute(ports, world, session, action) {
    const feedback = document.getElementById('world-room-action-feedback');
    const report = text => {
        if (ports.getCurrentWorldSession() === session && feedback) feedback.textContent = text;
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
    if (action.kind === 'blocked') return fail(action.message);
    const view = ports.worldForSession(world, session);
    const o = optionsFor(ports, view, session);
    if (action.kind === 'look' || action.kind === 'inspect') {
        const item = [...o.items, ...o.fixtures, ...o.held].find(item => item.id === action.id);
        if (action.kind === 'inspect' && !item) return fail('You cannot see that here.');
        const state = item && currentState(item, session);
        const outcome = item?.interactable?.transitions?.find(step => step.explicitChoice && step.to === state);
        const contents = item && visibleContents(item, o, session);
        const text = item ? root.HordeWorldPlayerView.redactNarration(view, o.scene, [item.name, outcome?.resultText || item.playerDescription || item.description, state,
            contents && root.HordeWorldPlayerView.describeContents(item.name, contents)].filter(Boolean).join(' · '))
            : look(o, view, session);
        report(text);
        return { ok: true, text };
    }
    const withdrawing = action.kind === 'bout' && action.verb === 'withdraw';
    if (activeBout(session) && action.kind !== 'bout') return fail(boutHint);
    if (!withdrawing && (session.pendingCheck || session.pendingChecks?.length)) return fail('Resolve the pending check first.', 'pending_check');
    if (!withdrawing && (session.playerState?.status || 'active') !== 'active') return fail('You cannot act right now.');
    let message, movement, failure;
    const saved = await ports.commitWorldPlayerStateChange(world, session, () => {
        const stop = (text, code) => { failure = fail(text, code); return false; };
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
        } else if (action.kind === 'travel') {
            const routes = o.routes.filter(route => route.target.id === action.locationId
                && (action.exitIndex == null || route.exitIndex === action.exitIndex)
                && (action.exit == null || JSON.stringify(action.exit) === JSON.stringify(route.exit)));
            if (routes.length !== 1) return stop('Choose a single connected exit.', 'invalid_exit');
            const { target, exit } = routes[0];
            movement = ports.movePlayerAlongWorldPath(world, session, target, { exit, showTravelToast: false });
            if (!movement.ok || !movement.moved) return stop(reason(movement), movement.reason);
            minutes = movement.travelMinutes;
            ports.rollForScenePopulation(target.id, false);
            message = 'You move to ' + target.name + '.';
        } else if (action.kind === 'wait') {
            minutes = action.minutes;
            if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
                return stop('Wait between 1 and 1,440 minutes.');
            message = 'You wait ' + minutes + (minutes === 1 ? ' minute.' : ' minutes.');
            source = 'engine_wait';
            Object.assign(event, { type: 'time', minutes_elapsed: minutes });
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
                Object.assign(event, { type: 'inventory', action: take ? 'add' : 'drop', item: item.name, target_id: item.id });
            }
            let candidate;
            try {
                candidate = applyEffect(view, session, type, payload, o.modules,
                    (w, s, exit) => ports.worldExitLegacySealed(s, exit, w));
            } catch (error) {
                if (error.name !== 'BlockedAction') throw error;
                const needed = view.entities.find(e => e.id === required)?.name || required;
                return stop(reason(error, needed), error.reason);
            }
            if (!candidate) return stop('That action made no change.');
            for (const field of ['entityStates', 'inventory', 'unlockedExits']) session[field] = candidate.session[field];
            const existing = new Set(world.entities.map(entity => entity.id));
            world.entities.push(...candidate.world.entities.filter(entity => !existing.has(entity.id)));
        }
        if (minutes || movement) {
            session.turnCount++;
            root.HordeWorldTime.setAbsoluteMinutes(world, session, before + minutes);
        }
        if (!movement) {
            event.evidence ||= message;
            root.HordeWorldPerception?.perceiveConfirmedEvent(view, session, event);
        }
        if (minutes || movement) {
            ports.runLivingWorldTick(world, session, { fromMinute: before });
            ports.syncNPCSchedules(world, session);
            if (action.kind === 'wait' && world.actionRules?.minutePlans) {
                const notes = root.HordeWorldPlayerView.waitNotes(view, session);
                if (notes.length) message += '\n' + notes.join(' ');
            }
        }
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
            message += '\n' + look(after, view, session, false);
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
        return true;
    });
    if (!saved) return failure || fail('The action was not saved. Your previous state has been restored.', 'save_failed');
    if (ports.getCurrentWorldSession() === session && movement) ports.playWorldLocationBgm(ports.worldForSession(world, session), session);
    // Keep the complete result in the transcript. The composer only needs a
    // short confirmation on travel, even on a very crowded platform.
    report(movement || action.kind === 'wait' ? message.split('\n')[0] : message);
    return { ...movement, ok: true, linkedTurn: true, text: message };
}

function render(ports, sourceWorld, sourceSession, world, session) {
    const section = document.getElementById('world-room-objects');
    const list = document.getElementById('world-room-object-list');
    const quick = document.getElementById('world-room-quick-actions');
    const o = optionsFor(ports, world, session);
    list.replaceChildren();
    quick.replaceChildren();
    document.getElementById('world-room-action-feedback').textContent = '';
    const canAct = !session.pendingCheck && !session.pendingChecks?.length
        && ports.normalizePlayerRulesState(world, session).status === 'active';
    const fighting = activeBout(session);
    const button = (group, label, action) => {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = 'tool-btn';
        control.textContent = label;
        control.disabled = (!canAct || fighting && action.kind !== 'bout')
            && !['inspect', 'look'].includes(action.kind) && action.verb !== 'withdraw';
        control.onclick = () => execute(ports, sourceWorld, sourceSession,
            { source: o.location.id, ...(typeof action === 'function' ? action() : action) });
        group.append(control);
        return control;
    };
    button(quick, 'Look around', { kind: 'look' });
    if (fighting) button(quick, 'Withdraw', { kind: 'bout', verb: 'withdraw' });
    else button(quick, 'Wait 5 min', { kind: 'wait', minutes: 5 });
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
        const anchor = o.objects.get(relationOf(item, session, 'anchorId'));
        const container = o.objects.get(relationOf(item, session, 'containerId'));
        const relation = positionLabel[relationOf(item, session, 'spatialRelation')] || 'on';
        const group = row(item.name, anchor ? relation + ' ' + anchor.name : container ? 'in ' + container.name : '');
        if (o.inventory) button(group, 'Take ' + item.name, { kind: 'take', id: item.id });
        if (item.description) button(group, 'Inspect ' + item.name, { kind: 'inspect', id: item.id });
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
}

function submit(ports) {
    const world = ports.state.worlds.find(entry => entry.id === ports.state.activeWorldId);
    const session = ports.getCurrentWorldSession();
    if ((!world?.actionRules?.unified && !activeBout(session)) || !session?.setupComplete
        || document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view')) return false;
    const input = document.getElementById('world-user-input');
    const text = input?.value;
    const action = parse(ports, world, session, text) || (activeBout(session) ? blocked(boutHint) : null);
    if (!action) return false;
    return execute(ports, world, session, action).then(result => {
        if (result.ok && input.value === text && ports.getCurrentWorldSession() === session) {
            input.value = '';
            input.style.height = '';
        }
        return result;
    });
}

root.HordeWorldSceneControls = { render, roomContents, placement, visibleContents, physicalDoors, groundDoors, parse, execute, submit, activeBout, boutHint };
})(globalThis);
