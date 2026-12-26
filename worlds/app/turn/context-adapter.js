/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
function worldNpcAccess(world, npcId, locationId, sess = null) {
    if (sess?.placeAccessGrants?.[locationId]?.[npcId]) return { ok: true, reason: 'Durable access granted in this game' };
    return globalThis.HordeWorldLore?.access(world, npcId, locationId) || { ok: true };
}

function worldActorEntryPermission(world, sess, actorId, locationId) {
    if (world?.sandboxConfig?.doorAccess === false) return { allowed: true, disabled: true };
    if (sess?.placeAccessGrants?.[locationId]?.[actorId])
        return { allowed: true, source: 'game_grant' };
    if (actorId !== 'player') {
        const verdict = (0, __hordeExtractPorts.worldNpcAccess)(world, actorId, locationId, sess);
        return { allowed: verdict.ok !== false, source: verdict.source || null,
            reason: verdict.reason || '', known: null };
    }
    const lore = globalThis.HordeWorldLore;
    const place = lore?.get?.(world, 'location', locationId);
    const ruleRow = place && [place, ...(lore?.lineage?.(world, place) || [])]
        .find((row, depth) => row.data?.access
            && (!depth || row.data.access.includeChildren === true));
    const rule = ruleRow?.data?.access;
    if (!rule) return { allowed: true, source: null };
    const individual = rule.npcs?.player;
    const allowed = individual === 'allow' || individual !== 'deny'
        && ['open', 'everyone'].includes(rule.default);
    return { allowed, source: ruleRow.source,
        reason: individual || `Place default: ${rule.default || 'restricted'}`,
        known: null };
}

function worldNpcCanMove(world, sess, npcId, destinationId, teleport = false, explore = false) {
    const view = (0, __hordeExtractPorts.worldForSession)(world, sess);
    const origin = sess.entityStates?.[npcId]?.location || sess.entityStates?.[npcId]?.journey?.originId;
    if (origin === destinationId) return true;
    // Entry permissions are social rules; route and awareness still apply.
    if (globalThis.HordeWorldLore && !globalThis.HordeWorldLore.placeAwareness(view, npcId, destinationId, sess).known && !explore) return false;
    return teleport || (!!origin && !!(0, __hordeExtractPorts.findWorldTravelPath)(view, origin, destinationId, { npcId, session: sess, explore }));
}

function buildWorldMovementOptions(world, sess, presentNpcIds = [], userInput = '', useMovementParser = true) {
    if (!world || !sess || !globalThis.HordeWorldLore?.placeIndex) return [];
    const view = (0, __hordeExtractPorts.worldForSession)(world, sess);
    const build = () => {
        const actors = [{ id: 'player', from: String(sess.playerLocation || '') },
            ...[...new Set(presentNpcIds)].map(id => ({ id, from: String(sess.entityStates?.[id]?.location || '') }))]
            .filter(actor => actor.from);
        const playerTargetPhrase = useMovementParser ? (0, __hordeExtractPorts.extractUserMovementTarget)(userInput) : '';
        const playerTarget = playerTargetPhrase
            ? (0, __hordeExtractPorts.resolveWorldMovementTarget)(view, sess.playerLocation, playerTargetPhrase, true, sess) : null;
        const playerPath = playerTarget
            ? (0, __hordeExtractPorts.findWorldTravelPath)(view, sess.playerLocation, playerTarget.id, { session: sess }) : null;
        return actors.map(actor => {
            const origin = (0, __hordeExtractPorts.getLocationRef)(view, actor.from);
            if (!origin) return null;
            let edges = [];
            if (actor.id === 'player') {
                const routeIds = Array.isArray(playerPath) && playerPath.length > 1
                    ? new Set(playerPath.slice(1)) : null;
                edges = (origin.exits || []).map(exit => ({ exit, to: (0, __hordeExtractPorts.resolveWorldExitTarget)(view, exit) }))
                    .filter(({ exit, to }) => to && (!routeIds || routeIds.has(to.id))
                        && !(0, __hordeExtractPorts.worldLocationTravelBlock)(sess, to.id)
                        && (0, __hordeExtractPorts.worldExitRequirement)(sess, exit, origin.id, '', view).ok)
                    .map(({ exit, to }) => ({ to: to.id,
                        mode: String(exit?.mode || 'walk').slice(0, 32),
                        minutes: Math.max(0, Number(exit?.travelTime) || 0) }));
            } else {
                edges = (origin.exits || []).map(exit => ({ exit, to: (0, __hordeExtractPorts.resolveWorldExitTarget)(view, exit) }))
                    .filter(({ to }) => to && (0, __hordeExtractPorts.worldNpcJourneyEdge)(view, sess, actor.id, origin.id, to.id))
                    .map(({ exit, to }) => ({ to: to.id,
                        mode: String(exit?.mode || 'walk').slice(0, 32),
                        minutes: Math.max(0, Number(exit?.travelTime) || 0) }));
            }
            return { actor_id: actor.id, from: origin.id, allowed_next: edges.slice(0, 8) };
        }).filter(Boolean);
    };
    return globalThis.HordeWorldLore.withIndex
        ? globalThis.HordeWorldLore.withIndex(view, build) : build();
}

function buildLinkedSceneContext(world, sess, input = '') {
    const view = (0, __hordeExtractPorts.worldForSession)(world, sess);
    const current = (0, __hordeExtractPorts.getLocationRef)(view, sess.playerLocation);
    if (!current) return { current_location_id: sess.playerLocation, reachable: [] };
    const queue = [current];
    const routes = new Map([[current.id, { location: current, depth: 0, parent: '' }]]);
    while (queue.length && routes.size < 160) {
        const location = queue.shift();
        const depth = routes.get(location.id).depth;
        if (depth >= 8) continue;
        for (const exit of location.exits || []) {
            const target = (0, __hordeExtractPorts.resolveWorldExitTarget)(view, exit);
            if (!target || routes.has(target.id)) continue;
            routes.set(target.id, { location: target, depth: depth + 1, parent: location.id });
            queue.push(target);
        }
    }
    // Exact known names only select context. They never authorize a move or
    // classify the player's verb; every edge is still validated in the reducer.
    const request = String(input || '').normalize('NFKC').toLocaleLowerCase();
    const selected = new Set([current.id]);
    for (const [id, entry] of routes) {
        if (selected.size >= 24) break;
        const name = String(entry.location.name || '').normalize('NFKC').toLocaleLowerCase();
        if (!request.includes(id.toLocaleLowerCase()) && !(name.length >= 4 && request.includes(name)))
            continue;
        let cursor = id;
        while (cursor && !selected.has(cursor) && selected.size < 24) {
            selected.add(cursor);
            cursor = routes.get(cursor)?.parent;
        }
    }
    for (const id of routes.keys()) {
        if (selected.size >= 24) break;
        selected.add(id);
    }
    const reachable = [];
    for (const id of selected) {
        const { location, depth } = routes.get(id);
        const exits = (location.exits || []).map(exit => {
            const target = (0, __hordeExtractPorts.resolveWorldExitTarget)(view, exit);
            if (!target) return null;
            const requirement = (0, __hordeExtractPorts.worldExitRequirement)(sess, exit, location.id, '', view);
            return { to_location_id: target.id, door_id: String(exit?.doorId || ''),
                state: requirement.ok ? 'passable' : 'blocked',
                reason: requirement.reason || '', required_item: requirement.requiredItem || '' };
        }).filter(Boolean).slice(0, 10);
        const entities = (view.entities || []).filter(entity =>
            sess.entityStates?.[entity.id]?.location === location.id)
            .slice(0, 8).map(entity => ({ id: entity.id, name: entity.name,
                type: entity.type || 'npc', interactable: entity.interactable || null }));
        reachable.push({ id: location.id, name: location.name, depth,
            exits, entities });
    }
    return { current_location_id: current.id, inventory: sess.inventory || [],
        truncated: routes.size >= 160 || selected.size < routes.size, reachable };
}
return { worldNpcAccess, worldActorEntryPermission, worldNpcCanMove, buildWorldMovementOptions, buildLinkedSceneContext };
}
__hordeExtractRoot.HordeWorldTurnContextAdapter = { create };
})(globalThis);
