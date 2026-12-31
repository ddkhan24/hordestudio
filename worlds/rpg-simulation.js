/* Physical state is owned by the World's existing entity states and inventories.
 * Rebuild this index after each commit. Nothing here is a second save format. */
(function (root) {
'use strict';

const present = (row, sessionId) => row && (!row.sessionOrigin || row.sessionOrigin === sessionId);
const position = ({ definition: d, state: s }) => Object.hasOwn(s || {}, 'location') ? s.location
    : d?.locationId || d?.location || d?.startLocation || '';
const field = ({ definition, state }, key) => Object.hasOwn(state || {}, key) ? state[key]
    : definition?.properties?.[key] || '';
const open = new Set(['open', 'removed', 'cleared', 'broken']);

// Works on both a saved room and the intermediate state of a multi-action turn.
// Follow supports as well as barriers. A table needn't open, a box around it must.
function reachable(id, room, get, sessionId, forbidden = '') {
    const visiting = new Set(), done = new Set();
    function visit(key, needsOpen) {
        if (key === forbidden || !key || typeof key !== 'string' || visiting.has(key)
            || visiting.size >= 64 || ['__proto__', 'constructor', 'prototype'].includes(key)) return false;
        const pair = get(key);
        const d = pair?.definition, s = pair?.state || {};
        if (!present(d, sessionId) || position(pair) !== room || s.expired
            || d.type === 'item' && !(Number(s.quantity ?? d.quantity ?? 1) > 0)
            || needsOpen && !open.has(s.interactableState || d.interactable?.initialState)) return false;
        if (done.has(key)) return true;
        if ([d, d.properties || {}, s].some(entry => entry.visible === false || entry.invisible
            || entry.hidden === true || entry.secret === true || entry.reachable === false)) return false;
        visiting.add(key);
        for (const link of ['containerId', 'blockedBy', 'anchorId']) {
            const parent = field(pair, link);
            if (parent && !visit(parent, link !== 'anchorId')) return false;
        }
        visiting.delete(key);
        done.add(key);
        return true;
    }
    return !!room && visit(id, false);
}

function ledger(world, session) {
    const pairs = new Map(), names = new Map(), owners = new Map(), items = new Map();
    const issues = [];
    for (const definition of world.entities || []) {
        if (!present(definition, session.id) || definition.type === 'npc'
            && (session.playerEntityId === definition.id || session.originId
                && definition.playerOriginIds?.includes(session.originId))) continue;
        const id = definition.id;
        pairs.set(id, { definition, state: session.entityStates?.[id] });
        if (definition.type === 'item') names.set(definition.name, names.has(definition.name) ? null : id);
    }
    function held(actor, inventory) {
        if (!Array.isArray(inventory)) return;
        for (const entry of inventory) {
            const id = typeof entry === 'string' ? (pairs.has(entry) ? entry : names.get(entry)) : entry?.id;
            if (pairs.get(id)?.definition.type !== 'item' || Number(entry?.quantity ?? 1) <= 0) continue;
            if (owners.has(id)) issues.push({ id, reason: 'multiple_holders' });
            else owners.set(id, { ownerId: actor, quantity: Number(entry.quantity ?? 1) });
        }
    }
    held('player', session.inventory);
    for (const [id, pair] of pairs) if (pair.definition.type === 'npc') held(id, pair.state?.inventory);
    const get = id => owners.has(id) ? null : pairs.get(id);
    const accessible = (id, room) => reachable(id, room, get, session.id);
    for (const [id, pair] of pairs) {
        const { definition, state } = pair;
        if (definition.type !== 'item') continue;
        const owner = owners.get(id);
        const count = Number(state?.quantity ?? definition.quantity ?? 1);
        if (owner && state?.location && count > 0) issues.push({ id, reason: 'held_and_placed' });
        const locationId = !owner && count > 0 && !state?.expired ? position(pair) || '' : '';
        const ownerId = owner?.ownerId || '';
        const roomId = !owner ? locationId : ownerId === 'player' ? session.playerLocation
            : pairs.get(ownerId)?.state?.location || null;
        const anchorId = locationId && field(pair, 'anchorId');
        const containerId = locationId && field(pair, 'containerId');
        items.set(id, Object.freeze({ id, name: definition.name, ownerId, locationId, roomId,
            quantity: owner?.quantity ?? (locationId ? count : 0), anchorId, containerId,
            relation: containerId ? 'in' : anchorId ? field(pair, 'spatialRelation') || 'on' : '',
            reachable: !!locationId && accessible(id, locationId) }));
    }
    return { items, issues, accessible };
}

// A player can recall a transfer they made even if nobody witnessed the next one.
// Never expose a remote holder, an unseen transfer, or the contents of a closed box.
function notebook(world, session, index = ledger(world, session)) {
    const places = new Map((world.locations || []).map(place => [place.id, place.name]));
    const objects = new Map((world.entities || []).filter(d => present(d, session.id)).map(d => [d.id, d]));
    const last = new Map();
    for (const event of session.turnEvents || []) {
        if (!event.committed || event.status !== 'completed' || event.type !== 'inventory'
            || event.actor_id !== 'player') continue;
        const id = event.item_id || event.target_id;
        if (id) last.set(id, event);
    }
    const rows = [];
    for (const item of index.items.values()) {
        const event = last.get(item.id);
        const visible = item.reachable && item.roomId === session.playerLocation;
        const at = (target, relation) => target && objects.get(target)?.name
            ? relation + ' ' + objects.get(target).name : '';
        let detail;
        if (item.ownerId === 'player') detail = 'In your pack';
        else if (visible) detail = at(item.containerId || item.anchorId, item.relation) || 'Here';
        else if (event && places.has(event.to_id)) {
            const where = at(event.container_id || event.anchor_id, event.container_id ? 'in' : event.relation || 'on');
            detail = ['You left it', where, 'at ' + places.get(event.to_id) + '. Current location unknown.']
                .filter(Boolean).join(' ');
        }
        if (detail) rows.push({ id: item.id, name: item.name, detail });
    }
    return rows;
}

// Match only a unique public label that the player already has. Private
// names and the whereabouts of an absent resident are never returned.
function addressee(world, session, input) {
    const source = input.trim().replace(/^(?:I\s+)?(?:hold up|raise|show) [^,!?;."“”\n]{1,80}?\s+and\s+(?=(?:I\s+)?ask )/iu, '');
    const match = /^(?:I\s+)?(?:ask|tell|say to)\s+([^,:"“”?!\n]{1,96}?)[,:]?\s*["“][^"“”\n]+["”][.!?]?$/iu.exec(source);
    if (!match || !root.HordeWorldPlayerView) return null;
    const key = name => name.trim().toLowerCase().replace(/^(?:an?|the)\s+/, '');
    const view = root.HordeWorldPlayerView.project(world, session);
    const ids = new Set(view.people.filter(person => key(person.name) === key(match[1])
        || person.knownName && key(person.knownName).split(' ')[0] === key(match[1])).map(person => person.id));
    if (ids.size !== 1) return null;
    const [id] = ids;
    return { id, here: view.people.some(person => person.id === id && person.present && person.reachable) };
}

// Include only a deliberate showing of one identified, held prop. A claim
// about owning a key or another person's belongings conveys no authority.
function displayedItem(world, session, input) {
    const match = /^(?:I\s+)?(?:hold up|raise|show)\s+(?:the |my |a )?([^.,;!?"“”\n]{1,80}?)\s*(?:(?:,\s*|\s+)(?:and\s+)?(?:I\s+)?(?:ask|say|tell)\b|[.!]?$)/iu.exec(input.trim());
    if (!match) return null;
    const name = match[1].trim().toLowerCase();
    const items = [...ledger(world, session).items.values()].filter(item => item.ownerId === 'player'
        && item.name?.toLowerCase() === name);
    if (items.length !== 1) return null;
    const entity = world.entities.find(row => row.id === items[0].id);
    return { id: items[0].id, name: items[0].name, detail: String(entity.properties?.visibleDescription || '').slice(0, 240) };
}

// An exact held-object gesture plus a quoted information question has no
// unresolved physical effect. Keep original spans and let the usual intent
// and scene validators check both steps before the speaker gets a turn.
function shownQuestion(world, session, input) {
    if (!world.actionRules?.unified || typeof input !== 'string') return null;
    const match = /^(I (?:hold up|raise|show) [^,!?;."“”\n]{1,80}?(?:,\s*|\s+)and)\s+((?:I )?ask [^"“”\n]{1,96}["“]((?:does|did|is|was|where|what|why) [^"“”?!\n]{1,350}\?)["”][.]?)$/iu.exec(input.trim());
    if (!match) return null;
    const shown = displayedItem(world, session, input);
    if (!shown || !match[1].toLowerCase().endsWith(shown.name.toLowerCase() + ' and')) return null;
    const listener = addressee(world, session, match[2]);
    if (!listener?.here) return null;
    const npc = world.entities.find(row => row.id === listener.id);
    if (!npc || root.HordeWorldPerception && !root.HordeWorldPerception.canSeeHere(world, session, npc)) return null;
    return { protocol: 'resolved_intent_v1', steps: [
        { kind: 'gesture', actor_id: 'player', source_quote: match[1] },
        { kind: 'question', source_quote: match[2], target_ids: [listener.id],
            utterance: match[3], social_purpose: 'conversation' }
    ] };
}

// Read a document already in hand from its authored text. Only accept a
// single, explicit reading and optional question about the writing itself.
// Requests to sign, give, alter, infer motives or address someone stay freeform.
function heldReading(world, session, input, index) {
    if (!world.actionRules?.unified || !index || typeof input !== 'string') return null;
    const match = /^(?:I )?(?:hold up|raise|hold) (?:the |my |a )?([^,;.!?:"“”\n]{1,100}?) to (?:read|inspect|examine) it(?:\.?\s+(?:what does it say|what(?:['’]s| is) written (?:on it|there)|who signed it|has (?:anyone|someone) signed it|is it signed)\?)?\.?$/iu.exec(input.trim());
    if (!match) return null;
    const candidates = world.entities.filter(d => d.type === 'item' && d.properties?.readable === true
        && d.name?.toLowerCase() === match[1].toLowerCase() && index.items.get(d.id)?.ownerId === 'player');
    if (candidates.length !== 1) return null;
    return { protocol: 'resolved_intent_v1', steps: [
        { kind: 'observation', source_quote: input.trim(), target_id: candidates[0].id }
    ] };
}

// Use the latest *known* transfer for the subject, even after a journey
// pushes it out of the general-purpose recollection window. Never query
// the current remote position to decide what somebody remembers.
function objectMemory(world, session, npc, input, index) {
    const words = value => String(value || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    const mentioned = new Set(words(input));
    const candidates = [...index.items.values()].filter(item => mentioned.has(words(item.name).at(-1)));
    const exact = candidates.filter(item => words(item.name).every(word => mentioned.has(word)));
    const matches = exact.length ? exact : candidates;
    if (matches.length !== 1) return null;
    const [item] = matches;
    if (item.ownerId === npc.id) return { name: item.name, holding: true };
    const event = (session.turnEvents || []).findLast(event => event.committed && event.status === 'completed'
        && event.type === 'inventory' && (event.item_id || event.target_id) === item.id
        && (event.actor_id === npc.id || event.witnessed_by?.includes(npc.id)));
    if (event?.actor_id !== npc.id || !['place', 'drop', 'move'].includes(event.action)) return null;
    const place = world.locations.find(row => row.id === event.to_id);
    const support = world.entities.find(row => row.id === (event.anchor_id || event.container_id));
    if (!place || !support || !present(support, session.id)
        || [place, support, support.properties].some(value => value?.hidden || value?.secret || value?.visible === false)) return null;
    return { name: item.name, lastPlaced: support.name, at: place.name,
        relation: event.container_id ? 'in' : event.relation || 'on' };
}

// A player can identify the pickup room without knowing whether the
// object is still there. Do not consult remote ownership to plan a trip.
function acceptedErrand(working, context, value, goal) {
    const words = text => ' ' + String(text || '').normalize('NFKC').toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu,' ').trim() + ' ';
    const input = words(context.playerInput);
    const objective = words(goal);
    if (!context.playerInput || !/\b(?:fetch|bring|retrieve|get me|pick up|collect|deliver)\b/u.test(input)
        || /\b(?:not|never|don t|if|instead|unless|or|without|before|after)\b/u.test(input)
        || !/\b(?:bring|deliver|return|fetch|retrieve|get)\b/u.test(objective)) return null;
    const match = (rows, id) => {
        const named = rows.filter(row => row?.name && present(row,context.sessionId)
            && words(row.name).trim() && input.includes(words(row.name)) && objective.includes(words(row.name)));
        if (named.length !== 1 || id && named[0].id !== id) return null;
        return named[0];
    };
    const item = match(working.entityIds().map(id => working.getEntity(id).definition)
        .filter(e => e?.type === 'item'), value.fetch_item_id);
    const room = match(working.locationIds().map(id => working.getLocation(id).definition), value.pickup_location_id);
    const hidden = e => !e || e.hidden || e.secret || e.visible === false || e.properties?.hidden || e.properties?.secret;
    if (hidden(item) || hidden(room) || item.questItem || item.properties?.access || item.properties?.questItem
        || working.getWorld('gameRules')?.modules?.inventory === false) return null;
    return { itemId:item.id, itemName:item.name, pickup:room.id, home:working.getSession('playerLocation'),
        start:working.getSession('worldClock')?.absoluteMinutes ?? 0, phase:'outbound' };
}

// Decide one operation at a time. A lost item, a closed door or a missing
// recipient never turns into an implicit remote transfer or a new target.
function errandStep(world, session, npc, minute, ports) {
    const state = session.entityStates[npc.id], job = state.errand, here = state.location;
    const stop = reason => {
        state.goalBlockedReason = reason;
        state.goalWaitStatus = reason;
        return null;
    };
    if (!here || !job || state.followingPlayer || state.asleep || state.unconscious
        || ['sleeping','asleep','departed','unconscious'].includes(state.status)
        || session.playerEntityId === npc.id || session.playerId === npc.id
        || session.encounter?.status === 'active' && session.encounter.npcId === npc.id
        || ports.pinned || !ports.inventory) return stop('errand_paused');
    const item = world.entities.find(e => e.type === 'item' && e.id === job.itemId && present(e,session.id));
    if (!item || item.questItem || item.properties?.access || item.properties?.questItem) return stop('errand_item_unavailable');
    const held = (state.inventory || []).some(e => (typeof e === 'string' ? e : e?.id) === job.itemId);
    const path = ports.path;
    const destination = held ? job.home : job.pickup;
    const route = path(here,destination);
    if (!route) return stop('errand_no_route');
    if (job.phase === 'returning' && !held) return stop('errand_item_lost');
    if (ports.appointment) {
        const back = held ? [job.home] : path(job.pickup,job.home);
        const onward = path(job.home,ports.appointment.locationId);
        if (!back || !onward || minute + ports.cost(route) + ports.cost(back) + ports.cost(onward)
            + (held ? 0 : 1) > ports.appointment.at) return stop('appointment_due');
    }
    const step = (type,payload,label) => ({ label,effect:{type,payload:{actor_id:npc.id,...payload}} });
    if (route.length > 1) {
        const to = world.locations.find(room => room.id===route[1]);
        if (!to) return stop('errand_no_route');
        return step('actor_move',{to_location_id:to.id},'walked to '+to.name+'.');
    }
    if (held) {
        if (session.playerLocation !== job.home || ports.travelling) return stop('waiting_for_player');
        return step('item_transfer',{item_id:item.id,from_id:npc.id,to_id:'player'},'handed you the '+item.name+'.');
    }
    const stock = ledger(world,session).items.get(job.itemId);
    if (item.hidden || item.secret || item.visible === false || item.properties?.hidden || item.properties?.secret
        || stock?.ownerId || stock?.containerId || !stock?.reachable || stock.locationId !== here || stock.quantity !== 1
        || root.HordeWorldPerception && !root.HordeWorldPerception.canSeeHere(world,session,npc,here))
        return stop('errand_item_unavailable');
    return step('item_transfer',{item_id:item.id,from_id:here,to_id:npc.id},'picked up the '+item.name+'.');
}

// Infer only the rooms of this NPC's own mapped home. An ambiguous
// bedroom or a kitchen across town must not become a private destination.
function household(world,session,npc) {
    if (!npc.homeLocation || !(npc.needProfile?.enabled ?? world.settings?.npcNeedsEnabled)
        || Object.hasOwn(world.actionRules?.residents || {},npc.id)
        || (session.npcScheduleOverrides?.[npc.id] ?? npc.schedule)?.length
        || npc.id===session.playerEntityId || npc.id===session.playerId) return null;
    const rooms = (world.locations || []).filter(r => present(r,session.id) && !r.hidden && !r.secret);
    const home = rooms.find(r=>r.id===npc.homeLocation);
    if (!home) return null;
    const belongs = room => room===home || room.parentLocationId===home.id
        || home.parentLocationId && room.parentLocationId===home.parentLocationId
            && /^(?:bedroom|bedchamber)$/i.test(home.roomType || home.name);
    const unique = pattern => {
        const found=rooms.filter(r=>belongs(r) && (pattern.test(r.roomType) || pattern.test(r.name)));
        return found.length===1 ? found[0].id : '';
    };
    const bedroom=/^(bedroom|bedchamber|sleeping quarters)$/i.test(home.roomType || home.name) ? home.id : unique(/^(bedroom|bedchamber|sleeping quarters)$/i);
    const kitchen=unique(/^(kitchen|dining room)$/i);
    if (!bedroom && !kitchen) return null;
    return { homeId:home.id, household:true, kitchen, useSupplies:true,
        breaks:bedroom?[{need:'rest',threshold:70,minutes:240,locationId:bedroom,activity:'sleeping',sleep:true}]:[] };
}

// Resident profiles describe priorities. Each stop requires a new decision.
function profile(world, id) {
    const residents = world.actionRules?.residents;
    return residents && Object.hasOwn(residents, id) && residents[id]?.enabled !== false
        ? residents[id] : null;
}
// Validate only configured profiles. Existing Worlds need no schema change.
function validate(world) {
    const plans = world.actionRules?.residents;
    if (plans === undefined) return;
    const plain = value => !!value && typeof value === 'object' && !Array.isArray(value);
    if (!plain(plans)) throw Error('Resident routines must be an object.');
    const entities = new Map(world.entities.filter(d => !d.sessionOrigin).map(d => [d.id, d]));
    const places = new Set(world.locations.filter(d => !d.sessionOrigin).map(d => d.id));
    const clock = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    const surface = id => entities.get(id)?.properties?.supportsItems === true;
    for (const [id, plan] of Object.entries(plans)) {
        const npc = entities.get(id);
        const invalid = detail => { throw Error((npc?.name || id) + ' needs a valid ' + detail + ' in Independent routines.'); };
        if (npc?.type !== 'npc' || !plain(plan) || plan.enabled != null && typeof plan.enabled !== 'boolean')
            invalid('resident');
        if (plan.enabled === false) continue;
        if (plan.homeId && !places.has(plan.homeId)) invalid('home');
        for (const field of ['shifts', 'breaks', 'returns']) {
            const rows = plan[field] ?? [];
            if (!Array.isArray(rows) || rows.length > 16) invalid(field + ' list (up to 16 entries)');
            for (const row of rows) {
                if (!plain(row) || row.activity != null && (typeof row.activity !== 'string'
                    || row.activity.length > 180)) invalid('activity');
                if (field !== 'returns' && !places.has(row.locationId)) invalid('destination');
                if ((field === 'shifts' || row.start || row.end) && !(clock(row.start) && clock(row.end))) invalid('time range');
                if (field === 'breaks' && (!Object.hasOwn(root.HordeNpcNeeds?.definitions || {}, row.need)
                    || !Number.isInteger(row.threshold) || row.threshold < 1 || row.threshold > 100
                    || !Number.isInteger(row.minutes) || row.minutes < 1 || row.minutes > 240)) invalid('break');
                if (field === 'returns' && (entities.get(row.itemId)?.type !== 'item'
                    || !surface(row.surfaceId) || row.fromId && !surface(row.fromId)
                    || row.roomId && !places.has(row.roomId) || row.fromId === row.surfaceId
                    || row.surfaceId === row.itemId || row.fromId === row.itemId)) invalid('item and return surface');
            }
        }
    }
}
const list = value => Array.isArray(value) ? value.slice(0, 16).filter(row => row && typeof row === 'object') : [];
const activeAt = (row, minute) => {
    const parse = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
        ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : null;
    const now = minute % 1440, start = parse(row.start), end = parse(row.end);
    return start == null && end == null || start != null && end != null
        && (start < end ? now >= start && now < end : now >= start || now < end);
};
function choose(world, session, npc, minute, path, inventoryEnabled = true, routine = null) {
    const state = session.entityStates[npc.id], here = state.location;
    const plan = routine || profile(world, npc.id);
    if (!plan || !here) return null;
    const needsEnabled = npc.needProfile?.enabled ?? world.settings?.npcNeedsEnabled;
    const choices = [], add = (score, kind, locationId, row, item) =>
        choices.push({ score, kind, locationId, row, item });
    for (const row of list(plan.shifts)) if (activeAt(row, minute))
        add(10, 'shift', row.locationId, row);
    for (const row of list(plan.breaks)) {
        const pressure = state.needs?.[row.need];
        if (!needsEnabled || !Object.hasOwn(root.HordeNpcNeeds?.definitions || {}, row.need)
            || !Number.isFinite(pressure) || pressure < (row.threshold ?? 70)
            || !state.needState || npc.needProfile?.needs?.[row.need]?.enabled === false) continue;
        add(pressure >= 90 ? 120 : 20 + pressure, 'break', row.locationId, row);
    }
    if (inventoryEnabled && plan.kitchen && state.needs?.sustenance >= 65
        && npc.needProfile?.needs?.sustenance?.enabled !== false
        && (state.rpgLife?.tryKitchenAt ?? 0) <= minute)
        add(state.needs.sustenance, 'meal', plan.kitchen, {activity:'looking for food'});
    if (plan.homeId) add(1, 'home', plan.homeId, { activity: 'at home' });
    const canSee = !root.HordeWorldPerception || root.HordeWorldPerception.canSeeHere(world, session, npc, here);
    if (inventoryEnabled && (plan.returns?.length || plan.useSupplies)) {
        const index = ledger(world, session);
        // A resident can eat only accessible, explicitly consumable stock.
        // Taking the last portion changes the options for the next actor.
        if (needsEnabled && plan.useSupplies && state.needState) for (const d of world.entities) {
            const item = index.items.get(d.id);
            if (!item || d.properties?.npcConsumable !== true || d.questItem || d.properties.access
                || d.properties.unique || d.unique || d.properties.supportsItems
                || item.ownerId !== npc.id && (!canSee || !item.reachable || item.locationId !== here)) continue;
            for (const effect of list(d.properties.needEffects)) {
                const pressure = state.needs?.[effect.need];
                if (effect.delta < 0 && pressure >= 65 && npc.needProfile?.needs?.[effect.need]?.enabled !== false
                    && state.needState.causes?.[effect.need]?.[effect.cause] > 0)
                    add(pressure + (item.ownerId ? 40 : 30), item.ownerId ? 'consume' : 'supply', here, {}, item);
            }
        }
        for (const row of list(plan.returns)) {
            const item = index.items.get(row.itemId);
            const support = world.entities.find(d => d.id === row.surfaceId && present(d, session.id));
            if (!item || item.quantity !== 1 || !support?.properties?.supportsItems) continue;
            // The resident knows the authored drop-off, not the remote
            // position of furniture another actor may have moved.
            const destination = position({ definition: support });
            if (!destination || destination === here && !index.accessible(support.id, here)) continue;
            if (item.ownerId === npc.id) add(110, 'deliver', destination, row, item);
            else if (canSee && item.reachable && item.locationId === here && item.anchorId !== support.id
                && !item.containerId && (!row.fromId || row.fromId === item.anchorId)
                && (!row.roomId || here === row.roomId) && activeAt(row, minute))
                add(85, 'collect', destination, row, item);
        }
    }
    let blocked = '';
    for (const choice of choices.sort((a, b) => b.score - a.score)) {
        const { locationId, kind, row, item } = choice;
        if (!locationId) continue;
        const route = here === locationId ? [here] : path(here, locationId);
        if (!route || route[0] !== here || route.at(-1) !== locationId) {
            blocked ||= locationId;
            continue;
        }
        const action = (type, payload, label) => ({ effect: { type, payload: { actor_id: npc.id, ...payload } }, label });
        let step;
        if (kind === 'consume') step = action('item_consume', { item_id: item.id,
            quantity: 1 }, 'used the ' + item.name + '.');
        else if (kind === 'collect' || kind === 'supply') step = action('item_transfer', { item_id: item.id,
            from_id: here, to_id: npc.id }, 'picked up the ' + item.name + '.');
        else if (route.length > 1) {
            const next = world.locations.find(p => p.id === route[1]);
            if (!next) continue;
            step = action('actor_move', { to_location_id: next.id }, 'walked to ' + next.name + '.');
        } else if (kind === 'deliver') {
            const shelf = world.entities.find(d => d.id === row.surfaceId);
            step = action('item_transfer', { item_id: item.id, from_id: npc.id, to_id: here,
                anchor_id: shelf.id, relation: 'on' }, 'left the ' + item.name + ' on the ' + shelf.name
                    + ' at ' + world.locations.find(p => p.id === here)?.name + '.');
        }
        return { kind, locationId, blocked, step, row, itemId: item?.id };
    }
    return { kind: 'idle', blocked, row: {} };
}

function advance(world, session, npc, minute, path, inventoryEnabled, routine = null) {
    const state = session.entityStates[npc.id];
    const life = state.rpgLife ||= {};
    if (life.minute === minute) return null;
    life.minute = minute;
    if (life.rest && life.rest.locationId === state.location) {
        if (minute < life.rest.until) return null;
        const { need, until } = life.rest;
        const causes = root.HordeNpcNeeds?.definitions[need]?.causes || [];
        if (causes.length) root.HordeNpcNeeds.applyConfirmed(world, session, npc,
            causes.map(cause => ({ need, cause, delta: -55 })),
            { committed: true, id: 'rpg_break_' + npc.id + '_' + until, source: 'rpg_break' });
    }
    delete life.rest;
    const choice = choose(world, session, npc, minute, path, inventoryEnabled, routine);
    if (!choice) return null;
    const { kind, row, locationId, step, blocked, itemId } = choice;
    life.kind = kind;
    life.destination = locationId || '';
    life.itemId = itemId || '';
    life.blocked = blocked ? 'no_route' : '';
    // No visible edible stock. Keep hunger and avoid repeatedly
    // walking between two empty rooms every minute.
    if (kind === 'meal' && !step) life.tryKitchenAt = minute + 60;
    if (kind === 'break' && !step) life.rest = { need: row.need, locationId,
        ...(row.sleep ? {sleep:true} : {}),
        until: minute + Math.min(240, Math.max(1, Math.trunc(Number(row.minutes)) || 10)) };
    if (life.rest?.sleep) state.asleep = true;
    state.currentActivity = step ? '' : String(row.activity || '').slice(0, 180);
    state.currentActivitySource = 'rpg';
    return step;
}
function counterStaff(world,session,placeId) {
    return (world.entities||[]).filter(person=>{
        if(person.type!=='npc'||person.vendorFor!==placeId||person.id===session.playerEntityId
            ||person.sessionOrigin&&person.sessionOrigin!==session.id)return false;
        const state=session.entityStates?.[person.id];
        return state?.location===placeId&&!state.journey&&!state.asleep
            && !['dead','gone','departed','sleeping','asleep','unconscious'].includes(state.status)
            && [person,state].every(v=>v.hidden!==true&&v.secret!==true&&v.visible!==false&&v.reachable!==false);
    });
}
const api = Object.freeze({ counterStaff, household, acceptedErrand, errandStep, reachable, ledger, notebook, objectMemory, displayedItem, addressee, shownQuestion, heldReading, profile, validate, choose, advance });
root.HordeRpgSimulation = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
