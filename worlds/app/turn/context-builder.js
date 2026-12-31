/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
function resolveWorldActorId(world, sess, actorRef) {
    const raw = String(actorRef || '').trim();
    if (!raw) return null;
    if (/^(?:player|user|pc|protagonist)$/i.test(raw)) return 'player';
    return (0, __hordeExtractPorts_.resolveNpcId)(world, raw, sess);
}

function prepareWorldIntroducedActors(world, sess, introductions, turnId) {
    const used = new Set(['player', 'user', 'pc', 'protagonist',
        ...(world.entities || []).map(entity => String(entity.id || '').toLowerCase())]);
    return (Array.isArray(introductions) ? introductions : []).slice(0, 20).map((raw, index) => {
        if (!isPlainObject(raw) || !String(raw.name || '').trim()) return null;
        const name = String(raw.name).trim().slice(0, 120);
        const requested = String(raw.id || '').trim();
        // A model may describe an already-authored NPC as newly introduced,
        // sometimes under a shortened name ("Gloria" for "Gloria Bell").
        // Never duplicate that actor or reinterpret their ID as a new person.
        if ((world.entities || []).some(entity => entity.type === 'npc'
            && (0, __hordeExtractPorts_.isVisibleToSession)(entity, sess) && entity.id.toLowerCase() === requested.toLowerCase())) return null;
        const existing = (world.entities || []).find(entity => entity.type === 'npc'
            && (0, __hordeExtractPorts_.isVisibleToSession)(entity, sess) && entity.name.toLowerCase() === name.toLowerCase());
        if (existing) return null;
        const slug = name.replace(/^(?:agent|officer|dr|doctor|mr|mrs|ms)\.?\s+/i, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 65);
        const base = /^[a-z][a-z0-9_-]{2,99}$/i.test(requested) && !used.has(requested.toLowerCase())
            ? requested : `npc_${slug || 'person'}`;
        let id = base;
        if (used.has(id.toLowerCase())) id = `${base}_${String(turnId || sess.turnCount || 1).replace(/[^a-z0-9]/gi, '_').slice(-20)}_${index + 1}`;
        used.add(id.toLowerCase());
        return { ...raw, name, id };
    }).filter(Boolean);
}

function buildWorldSceneFrame(world, sess) {
    const present = (0, __hordeExtractPorts_.sessionNpcs)(world, sess)
        .filter(npc => (0, __hordeExtractPorts_.isNpcActive)(sess.entityStates?.[npc.id])
            && sess.entityStates?.[npc.id]?.location === sess.playerLocation)
        .map(npc => npc.id)
        .sort();
    const activities = {
        player: {
            activity: String(sess.playerActivity || '').slice(0, 180),
            interacting_with: []
        }
    };
    present.forEach(id => {
        const entState = sess.entityStates?.[id] || {};
        activities[id] = {
            activity: String(entState.currentActivity || entState.activity || '').slice(0, 180),
            interacting_with: (Array.isArray(entState.interactingWith) ? entState.interactingWith : [])
                .map(ref => (0, __hordeExtractPorts_.resolveWorldActorId)(world, sess, ref)).filter(Boolean).slice(0, 12)
        };
    });
    return {
        player_location_id: String(sess.playerLocation || ''),
        present_character_ids: present,
        activities
    };
}

function buildKernelLocationManifest(world, sess, userInput, useMovementParser = true) {
    const view = typeof (0, __hordeExtractPorts_.worldForSession) === 'function' ? (0, __hordeExtractPorts_.worldForSession)(world, sess) : world;
    const disclosed=location=>location && (!location.discoveryFrom || location.id===sess?.playerLocation
        || sess?.discoveredPassages?.includes(location.id)) && (!location.vehicleLine || location.id===sess?.playerLocation);
    const locations = view.locations.filter(disclosed);
    const kernel = (0, __hordeExtractPorts_.normalizeWorldKernelConfig)(world);
    if (!kernel.enabled || locations.length <= kernel.sceneLocationLimit) {
        return locations.map(location => `  - "${location.name}" → id: "${location.id}"`).join('\n');
    }
    const selected = new Map();
    const add = (location, priority, reason) => {
        if (!location?.id || !disclosed(location)) return;
        const prior = selected.get(location.id);
        if (!prior || priority > prior.priority) selected.set(location.id, { location, priority, reason });
    };
    const current = (0, __hordeExtractPorts_.getLocationRef)(view, sess?.playerLocation);
    add(current, 1000, 'current');
    const chain = globalThis.HordeWorldLore?.locationChain?.(view,current?.id,sess) || [];
    for (const p of chain.slice(1,9)) if (p.kind==='location')
        add(locations.find(loc=>loc.id===p.id),830,'container');

    // Two-hop graph neighborhood: enough for sensible movement without shipping
    // a 300-place town bible on a conversation inside one kitchen.
    let frontier = current ? [current] : [];
    const visited = new Set(frontier.map(location => location.id));
    for (let depth = 1; depth <= 2; depth++) {
        const next = [];
        frontier.forEach(location => {
            (location.exits || []).forEach(exit => {
                const target = (0, __hordeExtractPorts_.resolveWorldExitTarget)(view, exit);
                if (!disclosed(target)) return;
                add(target, 850 - depth * 100, `hop_${depth}`);
                if (!visited.has(target.id)) { visited.add(target.id); next.push(target); }
            });
            const parent = (0, __hordeExtractPorts_.resolveWorldContainmentParent)(view, location);
            if (parent) add(parent, 820 - depth * 80, 'container');
            locations.filter(candidate => candidate.parentLocationId === location.id)
                .slice(0, 12).forEach(child => add(child, 760 - depth * 60, 'contained'));
        });
        frontier = next;
    }

    const input = (0, __hordeExtractPorts_.normalizeLocationSearchText)(userInput);
    if (input) {
        locations.forEach(location => {
            const name = (0, __hordeExtractPorts_.normalizeLocationSearchText)(location.name);
            const id = (0, __hordeExtractPorts_.normalizeLocationSearchText)(location.id);
            if ((name.length > 2 && ` ${input} `.includes(` ${name} `))
                || (id.length > 2 && ` ${input} `.includes(` ${id} `))) add(location, 980, 'player_reference');
        });
        const movementPhrase = useMovementParser ? (0, __hordeExtractPorts_.extractUserMovementTarget)(userInput) : '';
        const movementTarget = movementPhrase
            ? (0, __hordeExtractPorts_.resolveWorldMovementTarget)(typeof (0, __hordeExtractPorts_.worldForSession) === 'function' ? (0, __hordeExtractPorts_.worldForSession)(world, sess) : world, sess.playerLocation, movementPhrase, true, sess) : null;
        if (movementTarget) add(movementTarget, 990, 'movement_target');
    }

    (sess?.quests || []).filter(quest => quest.status === 'active').slice(0, 12).forEach(quest => {
        (quest.objectives || []).forEach(objective => {
            const target = (0, __hordeExtractPorts_.getLocationRef)(view, objective.target || objective.locationId || objective.location_id);
            if (target) add(target, 620, 'quest');
        });
    });
    (sess?.scheduledEvents || []).filter(event => event.status === 'scheduled').slice(0, 10).forEach(event => {
        const location = (0, __hordeExtractPorts_.getLocationRef)(view, event.locationId || event.location_id);
        if (location) add(location, 590, 'scheduled');
    });

    const chosen = [...selected.values()]
        .sort((a, b) => b.priority - a.priority || String(a.location.name).localeCompare(String(b.location.name)))
        .slice(0, kernel.sceneLocationLimit);
    const omitted = Math.max(0, locations.length - chosen.length);
    return chosen.map(({ location, reason }) => `  - "${location.name}" → id: "${location.id}" [${reason}]`).join('\n')
        + (omitted ? `\n  - … ${omitted} distant locations omitted by World Kernel; referenced places are loaded on demand.` : '');
}

function compactWorldToolContract(tools) {
    const strip = (value, path = []) => {
        if (Array.isArray(value)) return value.forEach((item, index) => strip(item, [...path, index]));
        if (!isPlainObject(value)) return;
        // Remove repetitive deep prose, not the field-level instructions that
        // distinguish a valid turn from an invented mutation. The old compact
        // mode erased even the descriptions for action_resolution, events and
        // state updates, leaving smaller models a large but opaque schema.
        const field = path[2];
        const keepDescription = path.length === 3
            || (['action_resolution', 'events', 'world_events', 'checks', 'location_state_updates']
                .includes(field) && path.length <= 6);
        if (keepDescription && typeof value.description === 'string') {
            value.description = value.description.slice(0, 260);
        } else delete value.description;
        delete value.examples;
        delete value.default;
        Object.entries(value).forEach(([key, child]) => strip(child, [...path, key]));
    };
    tools.forEach(tool => {
        const name = tool.function?.name;
        // The draft protocol's response excerpts, provenance and absolute
        // time fields need their instructions. Stripping them recreates the
        // opaque-schema failure this protocol replaces.
        if (tool.function?.parameters?.properties?.protocol?.enum?.some(value => ['scene_draft_v2', 'scene_draft_v3'].includes(value))) return;
        strip(tool.function?.parameters, ['parameters']);
        if (tool.function) tool.function.description = name === 'commit_world_turn'
            ? 'Commit the canonical ending scene and only completed durable changes.'
            : 'Reveal one gated secret that the player actually investigated.';
    });
    return tools;
}
return { resolveWorldActorId, prepareWorldIntroducedActors, buildWorldSceneFrame, buildKernelLocationManifest, compactWorldToolContract };
}
__hordeExtractRoot_.HordeWorldTurnContextBuilder = { create };
})(globalThis);
