/* Deterministic local sight and authored perception of confirmed World events. Rules belong to
 * the World definition; observations stay in the existing NPC entity state. */
(function (root) {
'use strict';
const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const channels = new Set(['hearing', 'sight', 'smell']);
function eventLocation(event, session) {
    return event.location_id || event.from_location_id || event.to_location_id
        || (event.actor_id === 'player' ? session.playerLocation
            : session.entityStates?.[event.actor_id]?.location) || '';
}
function connected(world, session, from, channel, settings) {
    const location = (world.locations || []).find(item => item.id === from);
    const edges = [];
    for (const exit of location?.exits || []) {
        const target = typeof exit === 'string' ? exit : exit?.targetLocationId || exit?.to;
        if (!target || !(world.locations || []).some(item => item.id === target)) continue;
        const door = exit?.doorId && exit.physicalDoor !== false;
        const saved = door && session.unlockedExits?.[exit.doorId];
        const closed = door && (saved !== undefined
            ? ['closed', 'locked', 'sealed'].includes(saved)
            : ['locked', 'sealed'].includes(exit.lockState)
                || ['closed', 'locked', 'sealed'].includes(exit.doorInitialState)
                || (!exit.doorInitialState && !!(exit.requiredItem || exit.lockKeyItem || exit.allowCheckUnlock)));
        if (channel === 'sight' && exit?.sight !== true) continue;
        if (channel === 'sight' && closed && exit?.sightWhenClosed !== true) continue;
        const attenuation = finite(exit?.perception?.[channel]?.attenuation,
            closed ? finite(settings.closedDoorAttenuation, 2) : finite(settings.edgeAttenuation, 1));
        edges.push({ target, cost: Math.max(0.01, attenuation) });
    }
    return edges;
}
function reach(world, session, origin, channel, strength, settings) {
    const best = new Map([[origin, strength]]);
    const pending = [[origin, strength]];
    const maxHops = Math.max(0, Math.min(32, Math.floor(finite(settings.maxHops,
        channel === 'sight' ? 1 : 8))));
    for (let index = 0; index < pending.length && index < 512; index++) {
        const [from, remaining, hops = 0] = pending[index];
        if (hops >= maxHops || remaining < best.get(from)) continue;
        for (const edge of connected(world, session, from, channel, settings)) {
            const next = remaining - edge.cost;
            if (next <= 0 || next <= (best.get(edge.target) || 0)) continue;
            best.set(edge.target, next);
            pending.push([edge.target, next, hops + 1]);
        }
    }
    return best;
}
function matchingRule(world, event) {
    return (world.perceptionRules || []).find(rule => rule?.on
        && Object.entries(rule.on).every(([key, value]) => event[key] === value));
}
// Ordinary handling is visible in the room. Never use this shortcut for
// another room, an actor in transit or the contents of a closed container.
function visible(entry) {
    return entry?.visible !== false && !entry?.hidden && !entry?.secret && !entry?.invisible;
}
function canSeeHere(world, session, npc, locationId = session.playerLocation) {
    const state = session.entityStates?.[npc.id];
    const config = world.perception?.channels?.sight;
    return (!root.HordeNpcBeliefs || root.HordeNpcBeliefs.canSense(npc, state, 'sight', config))
        && !!locationId && npc.type === 'npc' && state?.location === locationId
        && !state.journey && config?.enabled !== false && config !== false
        && [npc, npc.properties, state].every(entry => visible(entry) && !entry?.blind
            && !entry?.asleep && !['dead', 'gone', 'departed', 'unconscious', 'sleeping', 'asleep'].includes(entry?.status)
            && entry?.senses?.sight !== false && entry?.senses?.sight?.enabled !== false)
        && finite(state.senses?.sight?.threshold ?? npc.senses?.sight?.threshold, finite(config?.threshold, 0)) <= 2;
}
function inSession(npc, session) {
    return npc.id !== session.playerEntityId && (!npc.sessionOrigin || npc.sessionOrigin === session.id)
        && !(session.originId && npc.playerOriginIds?.includes(session.originId));
}
function actorVisible(world, session, event) {
    const actor = event.actor_id === 'player' ? session.playerState
        : (world.entities || []).find(entity => entity.id === event.actor_id);
    return [actor, actor?.properties, session.entityStates?.[event.actor_id]].every(visible);
}
function localWitnesses(world, session, event) {
    if (event.status !== 'completed' || !event.location_id || matchingRule(world, event)
        || !actorVisible(world, session, event)) return [];
    return world.entities.filter(npc => npc.id !== event.actor_id && inSession(npc, session)
        && canSeeHere(world, session, npc, event.location_id)).map(npc => npc.id);
}
// Derive only the public, physical part of a confirmed action. Never use
// the actor's intention, a proposal, or a whole model passage as evidence.
function observableAction(world, session, event) {
    const name = id => {
        const object = id && world.entities.find(entity => entity.id === id);
        return object && [object, object.properties, session.entityStates?.[id]].every(visible) ? object.name : '';
    };
    if (event.type === 'environment') {
        const verb = ({ open: 'opened', closed: 'closed', locked: 'locked' })[event.action];
        const object = name(event.target_id);
        return verb && object ? verb + ' the ' + object + '.' : '';
    }
    if (event.type !== 'inventory') return '';
    const item = name(event.item_id || event.item);
    if (!item) return '';
    if (['pickup', 'add', 'take'].includes(event.action)) return 'picked up the ' + item + '.';
    if (!['drop', 'place', 'move'].includes(event.action)) return '';
    const parent = event.container_id || event.anchor_id;
    const relation = event.container_id ? 'in' : ['on', 'under', 'near'].includes(event.relation) ? event.relation : 'on';
    if (parent && !name(parent)) return '';
    return 'put the ' + item + ' ' + (parent ? relation + ' the ' + name(parent) : 'on the ground') + '.';
}
// Bind a linked inventory event at the instant its matching transfer ran.
// A later step may leave the room, take the item back or close a container.
function transferRecord(world, session, event, payload, itemId) {
    if (event?.type !== 'inventory' || event.actor_id !== 'player'
        || event.status !== 'completed' || !itemId || !session.playerLocation) return;
    const from = payload.from_id, to = payload.to_id, room = session.playerLocation;
    if (!(from === room && to === 'player' || from === 'player' && to === room
        || from === room && to === room && payload.anchor_id)) return;
    const transfer = { ...event, location_id: room, item_id: itemId, from_id: from, to_id: to,
        ...(payload.anchor_id ? { anchor_id: payload.anchor_id, relation: payload.relation || 'on' } : {}),
        ...(payload.container_id ? { container_id: payload.container_id } : {}) };
    const action = to === 'player' ? 'take' : from === room ? 'move' : 'drop';
    const fact = observableAction(world, session, { ...transfer, action });
    if (!fact || matchingRule(world, transfer)) return;
    transfer.witnessed_by = ['player', ...localWitnesses(world, session, transfer)];
    transfer.evidence = 'The player ' + fact;
    return transfer;
}
function perceiveConfirmedEvent(world, session, event, options = {}) {
    if (event?.status !== 'completed' || !event.id) return [];
    const rule = matchingRule(world, event);
    if (!rule || !Array.isArray(rule.stimuli)) return [];
    const origin = eventLocation(event, session);
    if (!(world.locations || []).some(item => item.id === origin)) return [];
    const turn = Math.max(0, Number(session.turnCount) || 0);
    const absoluteMinute = Math.max(0, Number(session.worldClock?.absoluteMinutes) || 0);
    const settings = world.perception || {};
    const saved = [];
    for (const [index, stimulus] of rule.stimuli.slice(0, 8).entries()) {
        const channel = String(stimulus?.channel || '');
        const config = settings.channels?.[channel];
        if (!channels.has(channel) && !config || !stimulus?.text || !config?.enabled) continue;
        const strength = Math.max(0, Math.min(32, finite(stimulus.strength, 0)));
        if (!strength) continue;
        const reached = reach(world, session, origin, channel, strength, config);
        const actorHidden = stimulus.identifiesActor === true && !actorVisible(world, session, event);
        for (const npc of (world.entities || []).filter(item => item.type === 'npc' && inSession(item, session))) {
            const state = session.entityStates?.[npc.id];
            const place = state?.location;
            if (!place || !reached.has(place) || state.status === 'dead' || state.status === 'gone') continue;
            if (root.HordeNpcBeliefs && !root.HordeNpcBeliefs.canSense(npc, state, channel, config)) continue;
            if (state.senses?.[channel] === false || npc.senses?.[channel] === false) continue;
            const threshold = Math.max(0, finite(state.senses?.[channel]?.threshold
                ?? npc.senses?.[channel]?.threshold, finite(config.threshold, 0)));
            if (reached.get(place) < threshold) continue;
            if (channel === 'sight' && ![npc, npc.properties, state].every(visible)) continue;
            // Remote observers never inherit the local description implicitly.
            // An author must supply what that channel reveals at a distance.
            const text = String(actorHidden ? stimulus.hiddenText || ''
                : place === origin ? stimulus.text : stimulus.remoteText || '').trim().slice(0, 500);
            if (!text) continue;
            const id = `obs_${event.id}_${npc.id}_${index}`.slice(0, 100);
            state.observations ||= [];
            if (state.observations.some(item => item.id === id)) continue;
            const entry = { id, eventId: event.id, text, channel, sourceType: 'witnessed',
                source: 'witnessed', evidenceMode: 'direct', confidence: 1,
                visibility: 'private', allowedToShare: stimulus.allowedToShare !== false,
                turn, learnedAt: { turn, absoluteMinute }, sourceLocationId: origin,
                kind: String(stimulus.kind || '').slice(0, 80),
                tags: (Array.isArray(stimulus.tags) ? stimulus.tags : [])
                    .filter(tag => typeof tag === 'string').slice(0, 8)
                    .map(tag => tag.slice(0, 80)) };
            // An optional interpretation is an opinion about this particular
            // signal. A remote listener never inherits a local visual clue.
            const guess = !actorHidden && root.HordeNpcBeliefs?.claim(place === origin
                ? stimulus.interpretation : stimulus.remoteInterpretation);
            if (guess) entry.belief = { ...guess, guess: true };
            state.observations.push(entry);
            saved.push({ npcId: npc.id, observation: entry });
        }
    }
    return saved;
}
const api = { perceiveConfirmedEvent, matchingRule, reach, canSeeHere, localWitnesses, observableAction, transferRecord };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.HordeWorldPerception = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
