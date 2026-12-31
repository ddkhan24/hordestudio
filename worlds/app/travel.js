/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
function getExitTargetName(exit) {
    let text = "";
    if (typeof exit === 'string') {
        text = exit;
    } else if (exit && typeof exit === 'object') {
        if (exit.targetLocationId) return String(exit.targetLocationId).trim();
        text = typeof exit.text === 'string' ? exit.text : (exit.text !== undefined && exit.text !== null ? String(exit.text) : "");
    }
    const cleanStr = text.trim();
    if (cleanStr.toLowerCase().startsWith('to ')) {
        return cleanStr.substring(3).trim();
    } else if (cleanStr.toLowerCase().includes(' to ')) {
        const parts = cleanStr.split(/\s+[tT][oO]\s+/);
        if (parts.length > 1) {
            // Only the first "to" separates direction from destination.
            // Names such as "The Road to Ruin" and "Gate to Hell" must remain
            // intact or movement, validation, and map links resolve differently.
            return parts.slice(1).join(' to ').trim();
        }
    }
    return cleanStr;
}

function getExitDirection(exit) {
    if (exit && typeof exit === 'object' && exit.direction) return String(exit.direction).trim();
    const text = typeof exit === 'string' ? exit : String(exit?.text || '');
    const clean = text.trim();
    if (!clean || /^to\s+/i.test(clean)) return '';
    const splitIndex = clean.search(/\s+to\s+/i);
    return splitIndex > 0 ? clean.slice(0, splitIndex).trim() : '';
}

function normalizeLocationSearchText(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[’']/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .replace(/^(?:the|a|an|den|die|das|dem|der|einen|eine|ein)\s+/, '')
        .trim();
}

function findFuzzyLocation(query, locations) {
    if (!query || !Array.isArray(locations)) return null;
    const raw = String(query).trim().toLowerCase();
    const q = (0, __hordeExtractPorts.normalizeLocationSearchText)(query);
    if (!q) return null;

    // IDs are authoritative and may be less human-readable than names.
    const idMatches = locations.filter(location =>
        String(location?.id || '').trim().toLowerCase() === raw);
    if (idMatches.length === 1) return idMatches[0];

    // A duplicate exact name is genuinely ambiguous. Returning the first one
    // made imported worlds appear to move the player at random.
    const exactNameMatches = locations.filter(location =>
        (0, __hordeExtractPorts.normalizeLocationSearchText)(location?.name) === q);
    if (exactNameMatches.length === 1) return exactNameMatches[0];
    if (exactNameMatches.length > 1) return null;

    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'of', 'for', 'with', 'area', 'room', 'zone', 'place', 'location']);
    const getKeywords = value => String(value || '').toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter(w => w && !stopWords.has(w));
    const queryKeywords = getKeywords(q);
    const scored = locations.map(location => {
        const name = (0, __hordeExtractPorts.normalizeLocationSearchText)(location?.name);
        const id = (0, __hordeExtractPorts.normalizeLocationSearchText)(location?.id);
        if (!name && !id) return { location, score: 0 };
        let score = 0;
        const paddedQuery = ` ${q} `;
        if (name && paddedQuery.includes(` ${name} `)) score = Math.max(score, 800 + name.length);
        if (id && paddedQuery.includes(` ${id} `)) score = Math.max(score, 760 + id.length);
        // Partial lookup must begin at a word boundary. Arbitrary interior
        // substrings made ordinary pronouns dangerous: "her" matched the
        // middle of "Sheriff's office" and could become a destination.
        const prefixMatch = value => q.length >= 4 && (value.startsWith(q)
            || value.split(/\s+/).some(word => word.startsWith(q)));
        if (name && prefixMatch(name)) score = Math.max(score, 520 + q.length);
        if (id && prefixMatch(id)) score = Math.max(score, 500 + q.length);
        const locationKeywords = getKeywords(name);
        const overlap = queryKeywords.filter(word => locationKeywords.includes(word)).length;
        const coverage = overlap / Math.max(1, Math.min(queryKeywords.length, locationKeywords.length));
        if (overlap && coverage >= 0.6) score = Math.max(score, 300 + overlap * 20 + Math.round(coverage * 10));
        return { location, score };
    }).filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score || String(a.location.id).localeCompare(String(b.location.id)));

    if (!scored.length) return null;
    if (scored[1] && scored[1].score === scored[0].score) return null;
    return scored[0].location;
}

function canTravelDirectly(world, fromLocationId, toLocation) {
    if (!world || !toLocation) return false;
    if (fromLocationId === toLocation.id) return true;
    const from = world.locations.find(location => location.id === fromLocationId);
    if (!from) return false;
    if ((0, __hordeExtractPorts.isImplicitWorldContainmentEdge)(world, from, toLocation)) return true;
    return (from.exits || []).some(exit => {
        const target = (0, __hordeExtractPorts.getExitTargetName)(exit);
        if (!target) return false;
        const normalized = target.trim().toLowerCase();
        return normalized === String(toLocation.id || '').toLowerCase()
            || normalized === String(toLocation.name || '').trim().toLowerCase();
    });
}

function resolveWorldExitTarget(world, exit) {
    if (!world || !Array.isArray(world.locations)) return null;
    const target = (0, __hordeExtractPorts.getExitTargetName)(exit);
    if (!target) return null;
    const normalized = String(target).trim().toLowerCase();
    const idMatches = world.locations.filter(location =>
        String(location.id || '').trim().toLowerCase() === normalized);
    if (idMatches.length === 1) return idMatches[0];
    if (idMatches.length > 1) return null;
    const nameMatches = world.locations.filter(location =>
        String(location.name || '').trim().toLowerCase() === normalized);
    if (nameMatches.length === 1) return nameMatches[0];
    // Saved graph edges must never guess. Fuzzy matching is reserved for
    // interpreting user language before a canonical destination id is chosen.
    return null;
}

function worldExitUnlockKey(fromLocationId, toLocationId) {
    const from = String(fromLocationId || '').trim().toLowerCase();
    const to = String(toLocationId || '').trim().toLowerCase();
    return from && to ? `${from}::${to}` : '';
}

function ensureWorldDoorIds(world, sess = null) {
    const locations = Array.isArray(world?.locations) ? world.locations : [];
    const byId = new Map();
    const byName = new Map();
    locations.forEach(location => {
        const id = String(location.id || '').trim().toLowerCase();
        if (id) byId.set(id, byId.has(id) ? null : location);
        const name = String(location.name || '').trim().toLowerCase();
        if (name) byName.set(name, byName.has(name) ? null : location);
    });
    const edges = new Map();
    const targetOf = exit => {
        const ref = String((0, __hordeExtractPorts.getExitTargetName)(exit) || '').trim().toLowerCase();
        return byId.has(ref) ? byId.get(ref) : byName.get(ref) || null;
    };
    locations.forEach(from => (from.exits || []).forEach((entry, index) => {
        const to = targetOf(entry);
        if (!to || to.id === from.id) return;
        const exit = typeof entry === 'string' ? (from.exits[index] = { text: entry }) : entry;
        if (!exit || typeof exit !== 'object') return;
        const key = `${from.id}\u0000${to.id}`;
        if (!edges.has(key)) edges.set(key, []);
        edges.get(key).push({ from, to, exit, index });
    }));
    const handled = new Set();
    for (const group of edges.values()) for (const edge of group) {
        if (handled.has(edge.exit)) continue;
        const reverse = edges.get(`${edge.to.id}\u0000${edge.from.id}`) || [];
        // Directional travel metadata does not make two reciprocal records
        // separate physical locks. Only an absent or ambiguous reverse edge
        // prevents pairing; route permissions remain checked independently.
        const paired = group.length === 1 && reverse.length === 1 ? reverse[0] : null;
        const sortedIds = [edge.from.id, edge.to.id].sort();
        const baseId = `door:${sortedIds.map(encodeURIComponent).join('::')}`;
        const previousIds = [edge.exit.doorId, paired?.exit.doorId]
            .map(value => String(value || '').trim()).filter(Boolean);
        const physicalDoor = (0, __hordeExtractPorts.worldExitPhysicalDoor)(edge.exit)
            || !!(paired && (0, __hordeExtractPorts.worldExitPhysicalDoor)(paired.exit));
        const id = previousIds[0]
            || (paired ? baseId : `${baseId}:${encodeURIComponent(edge.from.id)}:${edge.index}`);
        edge.exit.doorId = id;
        edge.exit.physicalDoor = physicalDoor;
        handled.add(edge.exit);
        if (paired) {
            paired.exit.doorId = id;
            paired.exit.physicalDoor = physicalDoor;
            handled.add(paired.exit);
            const initialState = edge.exit.doorInitialState || paired.exit.doorInitialState;
            if (['open', 'closed', 'locked', 'sealed'].includes(initialState)) {
                edge.exit.doorInitialState = initialState === 'sealed' ? 'locked' : initialState;
                paired.exit.doorInitialState = edge.exit.doorInitialState;
            }
            const key = String(edge.exit.requiredItem || paired.exit.requiredItem || '').trim();
            if (key) {
                if (!String(edge.exit.requiredItem || '').trim()) edge.exit.requiredItem = key;
                if (!String(paired.exit.requiredItem || '').trim()) paired.exit.requiredItem = key;
            }
            if (['locked', 'sealed'].includes(edge.exit.lockState)
                || ['locked', 'sealed'].includes(paired.exit.lockState)) {
                edge.exit.lockState = 'locked';
                paired.exit.lockState = 'locked';
            }
            if (edge.exit.allowCheckUnlock === true && paired.exit.allowCheckUnlock == null) paired.exit.allowCheckUnlock = true;
            if (paired.exit.allowCheckUnlock === true && edge.exit.allowCheckUnlock == null) edge.exit.allowCheckUnlock = true;
        }
        if (sess && isPlainObject(sess.unlockedExits)) {
            const legacy = [
                (0, __hordeExtractPorts.worldExitUnlockKey)(edge.from.id, edge.to.id),
                (0, __hordeExtractPorts.worldExitUnlockKey)(edge.from.id, edge.exit.targetLocationId || (0, __hordeExtractPorts.getExitTargetName)(edge.exit)),
                ...(paired ? [
                    (0, __hordeExtractPorts.worldExitUnlockKey)(edge.to.id, edge.from.id),
                    (0, __hordeExtractPorts.worldExitUnlockKey)(edge.to.id, paired.exit.targetLocationId || (0, __hordeExtractPorts.getExitTargetName)(paired.exit))
                ] : [])
            ].filter(Boolean);
            const oldKeys = [...new Set([...legacy, ...previousIds])].filter(key => key !== id);
            const oldState = oldKeys.map(key => sess.unlockedExits[key])
                .find(value => [true, 'closed', 'locked', 'sealed'].includes(value));
            if (oldState === 'sealed' || sess.unlockedExits[id] === 'sealed') {
                edge.exit.physicalDoor = true;
                if (paired) paired.exit.physicalDoor = true;
            }
            if (oldState !== undefined && sess.unlockedExits[id] === undefined)
                sess.unlockedExits[id] = oldState === 'sealed' ? 'locked' : oldState;
            if (sess.unlockedExits[id] === 'sealed') sess.unlockedExits[id] = 'locked';
            oldKeys.forEach(key => { delete sess.unlockedExits[key]; });
        }
    }
}

function worldPlayerHoldsExitItem(sess, exit) {
    const requiredItem = (0, __hordeExtractPorts.worldExitLockConfig)(exit).requiredItem;
    if (!requiredItem) return false;
    const key = (0, __hordeExtractPorts.questTextKey)(requiredItem);
    return Array.isArray(sess?.inventory) && sess.inventory.some(item => {
        const name = typeof item === 'string' ? item : item?.name;
        const quantity = Number(item?.quantity === undefined ? 1 : item.quantity);
        return !!key && (item?.id === requiredItem || (0, __hordeExtractPorts.questTextKey)(name) === key)
            && Number.isSafeInteger(quantity) && quantity > 0;
    });
}

function worldExitDoorKeys(world, from, to, exit) {
    if (String(exit?.doorId || '').trim()) return [String(exit.doorId).trim()];
    const reverse = (to.exits || []).find(candidate => candidate && typeof candidate === 'object'
        && (0, __hordeExtractPorts.resolveWorldExitTarget)(world, candidate)?.id === from.id
        && String(candidate.requiredItem || '').trim() === String(exit.requiredItem || '').trim());
    const directions = [{ from: from.id, to: to.id, exit }];
    if (reverse) directions.push({ from: to.id, to: from.id, exit: reverse });
    return [...new Set(directions.flatMap(direction => [
        (0, __hordeExtractPorts.worldExitUnlockKey)(direction.from, direction.to),
        (0, __hordeExtractPorts.worldExitUnlockKey)(direction.from,
            direction.exit.targetLocationId || (0, __hordeExtractPorts.getExitTargetName)(direction.exit))
    ]))].filter(Boolean);
}

function worldExitLockConfig(exit) {
    const configuredLock = exit?.lockable === true;
    return {
        requiredItem: String(exit?.requiredItem || (configuredLock ? exit.lockKeyItem : '') || '').trim().slice(0, 160),
        allowCheckUnlock: exit?.allowCheckUnlock === true || (configuredLock && exit.lockAllowCheckUnlock === true)
    };
}

function worldExitLegacySealed(sess, exit, world) {
    const target = world && (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit);
    const turn = Math.max(1, Number(sess?.turnCount) || 1);
    return !!(target && (sess?.locationStates?.[target.id]?.conditions || []).some(condition => {
        const item = typeof condition === 'string' ? { label: condition } : condition;
        return /^sealed$/i.test(String(item?.label || '').trim())
            && (item.expiresTurn == null || Number(item.expiresTurn) > turn);
    }));
}

function worldExitPhysicalDoor(exit) {
    if (!exit || typeof exit !== 'object') return false;
    if (typeof exit.physicalDoor === 'boolean') return exit.physicalDoor;
    return !!(exit.doorInitialState || exit.requiredItem || exit.allowCheckUnlock
        || exit.lockState === 'locked' || exit.lockable === true
        || exit.doorId && !String(exit.doorId).startsWith('door:'));
}

function worldDoorPassagePreference(input) {
    const text = String(input || '').normalize('NFKC').toLocaleLowerCase();
    if (/\b(?:leave|keep)\b[^.!?]{0,60}\b(?:door|gate|it)\b[^.!?]{0,25}\bopen\b|\bwithout\s+closing\b|\b(?:lasse|lassen|lass|halte|halten)\b[^.!?]{0,60}\boffen\b|\bohne\b[^.!?]{0,40}\bzu\s+schlie(?:ß|ss)en\b|\bnicht\s+schlie(?:ß|ss)en\b/i.test(text)) return 'open';
    if (/\b(?:leave|keep)\b[^.!?]{0,60}\b(?:door|gate|it)\b[^.!?]{0,25}\bunlocked\b|\bwithout\s+locking\b|\b(?:lasse|lassen|lass|halte|halten)\b[^.!?]{0,60}\b(?:unverschlossen|unverriegelt)\b|\bohne\b[^.!?]{0,40}\b(?:abzuschlie(?:ß|ss)en|zu\s+verriegeln)\b|\bnicht\s+(?:abschlie(?:ß|ss)en|verriegeln)\b/i.test(text)) return 'closed';
    return 'locked';
}

function worldExitRequirement(sess, exit, fromLocationId = '', npcId = '', world = null) {
    if (world?.sandboxConfig?.doorAccess === false)
        return { ok: true, requiredItem: '', allowCheckUnlock: false, disabled: true };
    const legacySealed = (0, __hordeExtractPorts.worldExitLegacySealed)(sess, exit, world);
    if (exit?.physicalDoor === false && !legacySealed
        && sess?.unlockedExits?.[exit?.doorId] !== 'sealed')
        return { ok: true, requiredItem: '', allowCheckUnlock: false, passage: true };
    const { requiredItem, allowCheckUnlock } = (0, __hordeExtractPorts.worldExitLockConfig)(exit);
    const unlockKey = (0, __hordeExtractPorts.worldExitUnlockKey)(fromLocationId,
        typeof exit === 'object' ? (exit?.targetLocationId || (0, __hordeExtractPorts.getExitTargetName)(exit)) : (0, __hordeExtractPorts.getExitTargetName)(exit));
    const doorId = String(exit?.doorId || '').trim();
    const rawState = doorId ? sess?.unlockedExits?.[doorId] : undefined;
    const savedState = rawState === 'sealed' ? 'locked' : rawState;
    const initialLocked = ['locked', 'sealed'].includes(exit?.doorInitialState)
        || ['locked', 'sealed'].includes(exit?.lockState)
        || legacySealed && savedState === undefined;
    if (savedState === true || savedState === undefined
        && exit?.doorInitialState === 'open' && !initialLocked)
        return { ok: true, requiredItem: '', allowCheckUnlock: false,
            open: true, unlocked: true };
    if (savedState === 'closed' || savedState === undefined
        && exit?.doorInitialState === 'closed' && !initialLocked)
        return { ok: true, requiredItem: '', allowCheckUnlock: false,
            closed: true, canOpen: true, unlocked: false };
    const unlocked = !!((requiredItem || allowCheckUnlock || initialLocked)
        && ((doorId && sess?.unlockedExits?.[doorId] === true)
            || (unlockKey && sess?.unlockedExits?.[unlockKey] === true)));
    if (unlocked) return { ok: true, requiredItem, allowCheckUnlock, unlocked: true };
    if (savedState !== 'locked' && !initialLocked
        && !requiredItem && !allowCheckUnlock)
        return { ok: true, requiredItem: '', allowCheckUnlock: false };
    const key = (0, __hordeExtractPorts.questTextKey)(requiredItem);
    const carried = npcId ? sess?.entityStates?.[npcId]?.inventory : sess?.inventory;
    const held = !!requiredItem && Array.isArray(carried) && carried.some(item => {
        const name = typeof item === 'string' ? item : item?.name;
        const quantity = Number(item?.quantity === undefined ? 1 : item.quantity);
        return !!key && (item?.id === requiredItem || (0, __hordeExtractPorts.questTextKey)(name) === key)
            && Number.isSafeInteger(quantity) && quantity > 0;
    });
    // A held matching key authorizes opening as part of a confirmed passage.
    // The passage executor records the shared door state in that same turn.
    return { ok: held, requiredItem, allowCheckUnlock, unlocked: false, legacySealed,
        canUnlock: held,
        reason: held ? '' : requiredItem ? 'required_item' : 'locked_exit' };
}

function worldLocationTravelBlock(sess, locationId) {
    const turn = Math.max(1, Number(sess?.turnCount) || 1);
    return (sess?.locationStates?.[locationId]?.conditions || []).find(condition => {
        const item = typeof condition === 'string' ? { label: condition } : condition;
        if (!item || (item.expiresTurn != null && Number(item.expiresTurn) <= turn)) return false;
        const label = String(item.label || '').trim();
        if (/^sealed$/i.test(label)) return false;
        if (item.blocksTravel === true) return true;
        if (/\bimpassable\b/i.test(label)) return true;
        if (/^(?:washed[ -]?out|cut[ -]?off)$/i.test(label)) return true;
        const passage = '(?:route|road|path|trail|bridge|causeway|passage|gate|entrance|exit|crossing|way)';
        const closure = '(?:blocked|closed|sealed|washed[ -]?out|cut[ -]?off|severed|gone|vanished|obliterated|destroyed|collapsed|(?:just[ -]?)?stops?[ -]?(?:in|at)[ -]?(?:the[ -]?)?water)';
        return new RegExp(`\\b${passage}\\b[^.!?]{0,30}\\b${closure}\\b|\\b${closure}\\b[^.!?]{0,30}\\b${passage}\\b`, 'i').test(label);
    }) || null;
}

function resolveWorldContainmentParent(world, location) {
    if (!world || !location || !Array.isArray(world.locations)) return null;
    const resolveExact = ref => {
        const key = String(ref || '').trim().toLowerCase();
        if (!key) return null;
        const idMatches = world.locations.filter(candidate =>
            String(candidate?.id || '').trim().toLowerCase() === key);
        if (idMatches.length === 1) return idMatches[0];
        const nameMatches = world.locations.filter(candidate =>
            String(candidate?.name || '').trim().toLowerCase() === key);
        return nameMatches.length === 1 ? nameMatches[0] : null;
    };

    // parentLocationId is the authoritative "inside / attached to" field.
    // Older worlds commonly stored the containing building in `region`, so
    // retain that exact-reference fallback without fuzzy global guessing.
    for (const ref of [location.parentLocationId, location.region]) {
        const parent = resolveExact(ref);
        if (parent && parent.id !== location.id) return parent;
    }
    return null;
}

function isImplicitWorldContainmentEdge(world, from, to) {
    if (!from || !to || from.id === to.id) return false;
    if (world?.kernel?.sceneDraftProtocol === 'scene_draft_v3') return false;
    // A plan's parent groups rooms for display. It never grants entry.
    const related = (!from.explicitAccessOnly && (0, __hordeExtractPorts.resolveWorldContainmentParent)(world, from)?.id === to.id)
        || (!to.explicitAccessOnly && (0, __hordeExtractPorts.resolveWorldContainmentParent)(world, to)?.id === from.id);
    if (!related) return false;
    // An authored door or one-way exit owns this connection. An implicit
    // containment edge must never bypass its lock, fare or direction.
    return !(from.exits || []).some(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit)?.id === to.id)
        && !(to.exits || []).some(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit)?.id === from.id);
}

function findWorldTravelPath(world, fromLocationId, toLocationId, options = {}) {
    return world && options.npcId && globalThis.HordeWorldLore?.withIndex
        ? globalThis.HordeWorldLore.withIndex(world, () => (0, __hordeExtractPorts.findWorldTravelPathCore)(world, fromLocationId, toLocationId, options))
        : (0, __hordeExtractPorts.findWorldTravelPathCore)(world, fromLocationId, toLocationId, options);
}

function travelTopology(world, explicitOnly) {
    const locationById = new Map();
    const locationsByName = new Map();
    world.locations.forEach(location => {
        const id = String(location.id || '').trim().toLowerCase();
        if (id) {
            if (!locationById.has(id)) locationById.set(id, location);
            else locationById.set(id, null);
        }
        const name = String(location.name || '').trim().toLowerCase();
        if (!name) return;
        if (!locationsByName.has(name)) locationsByName.set(name, location);
        else locationsByName.set(name, null);
    });
    const containmentNeighbors = new Map();
    if (!explicitOnly && world.kernel?.sceneDraftProtocol !== 'scene_draft_v3') world.locations.forEach(location => {
        if (location.explicitAccessOnly) return;
        const parent = (0, __hordeExtractPorts.resolveWorldContainmentParent)(world, location);
        if (!parent || !(0, __hordeExtractPorts.isImplicitWorldContainmentEdge)(world, location, parent)) return;
        if (!containmentNeighbors.has(location.id)) containmentNeighbors.set(location.id, []);
        if (!containmentNeighbors.has(parent.id)) containmentNeighbors.set(parent.id, []);
        containmentNeighbors.get(location.id).push(parent);
        containmentNeighbors.get(parent.id).push(location);
    });
    return {locationById, locationsByName, containmentNeighbors};
}

function findWorldTravelPathCore(world, fromLocationId, toLocationId, options = {}) {
    if (!world || !Array.isArray(world.locations)) return null;
    if (options.session && world.locations.some(location => location.sessionOrigin
        && location.sessionOrigin !== options.session.id)) {
        world = { ...world, locations: world.locations.filter(location =>
            !location.sessionOrigin || location.sessionOrigin === options.session.id) };
    }
    const batch = options.scheduleBatch?.view === world && !options.explicitOnly ? options.scheduleBatch : null;
    const {locationById, locationsByName, containmentNeighbors} = batch
        ? (batch.topology ||= travelTopology(world, false)) : travelTopology(world, options.explicitOnly);
    // Paths are state transitions, so their endpoints must be canonical exact
    // references. Fuzzy matching belongs at the user-language boundary, not in
    // the graph walker where a typo could select a different saved location.
    const from = (0, __hordeExtractPorts.getLocationRef)(world, fromLocationId);
    const to = (0, __hordeExtractPorts.getLocationRef)(world, toLocationId);
    if (!from || !to) return null;
    if (from.id === to.id) return [from.id];

    // Prefer fewer paid legs, then travel time, then hops for zero-time legacy
    // links. A heap keeps large, sparse worlds responsive on the main thread.
    let sequence = 0;
    const heap = [];
    const less = (a, b) => a.paidEdges < b.paidEdges
        || (a.paidEdges === b.paidEdges && (a.minutes < b.minutes
            || (a.minutes === b.minutes && (a.hops < b.hops
                || (a.hops === b.hops && a.order < b.order)))));
    const push = entry => {
        heap.push(entry);
        let index = heap.length - 1;
        while (index > 0) {
            const parent = (index - 1) >> 1;
            if (!less(heap[index], heap[parent])) break;
            [heap[index], heap[parent]] = [heap[parent], heap[index]];
            index = parent;
        }
    };
    const pop = () => {
        const first = heap[0];
        const last = heap.pop();
        if (heap.length) {
            heap[0] = last;
            let index = 0;
            while (index * 2 + 1 < heap.length) {
                let child = index * 2 + 1;
                if (child + 1 < heap.length && less(heap[child + 1], heap[child])) child++;
                if (!less(heap[child], heap[index])) break;
                [heap[index], heap[child]] = [heap[child], heap[index]];
                index = child;
            }
        }
        return first;
    };
    // A slower way to a junction can leave enough money for the last
    // crossing. Keep separate arrival labels when neither dominates.
    const origin = { id:from.id, paidEdges:0, minutes:0, hops:0, spent:null, order:sequence++ };
    const best = new Map([[from.id, [origin]]]);
    const dominates = (a,b) => (a.paidEdges < b.paidEdges
        || a.paidEdges === b.paidEdges && (a.minutes < b.minutes
            || a.minutes === b.minutes && a.hops <= b.hops))
        && (!a.spent || Object.keys(a.spent).every(key => a.spent[key] <= (b.spent?.[key] || 0)));
    push(origin);
    while (heap.length) {
        const step = pop();
        if (!best.get(step.id).includes(step)) continue;
        if (step.id === to.id) {
            const path = [];
            for (let label = step; label; label = label.previous) path.push(label.id);
            return path.reverse();
        }
        const current = locationById.get(String(step.id).trim().toLowerCase());
        if (!current) continue;
        const neighbors = new Map();
        for (const exit of current.exits || []) {
            if (exit?.mode==='swim' && (options.onFoot || options.npcId)) continue;
            if (options.onFoot && globalThis.HordeWorldTransport?.mode(exit)) continue;
            if (options.session && !options.npcId && !options.ignoreRequirements
                && locationById.get(String(exit?.targetLocationId||'').toLowerCase())?.discoveryFrom
                && !options.session.discoveredPassages?.includes(exit.targetLocationId)) continue;
            if (!options.ignoreRequirements && !(0, __hordeExtractPorts.worldExitRequirement)(options.session, exit, current.id, options.npcId, world).ok) continue;
            if (!options.ignoreRequirements && String(exit?.cost || '').trim()) continue;
            if (!options.ignoreRequirements && exit?.fare) {
                const fare = exit.fare;
                // Autonomous moves have no authorized fare transaction.
                const balance = options.session?.playerStats?.[fare.resourceId];
                if (options.npcId || !/^[a-zA-Z][a-zA-Z0-9_-]{0,119}$/.test(fare.resourceId || '')
                    || !Number.isSafeInteger(fare.amount) || fare.amount <= 0
                    || !Number.isFinite(balance) || balance < fare.amount) continue;
            }
            const key = String((0, __hordeExtractPorts.getExitTargetName)(exit) || '').trim().toLowerCase();
            const target = locationById.has(key) ? locationById.get(key) : locationsByName.get(key);
            if (!target) continue;
            const minutes = typeof exit === 'object' ? Math.max(0, Number(exit?.travelTime) || 0) : 0;
            const paidEdges = exit?.fare ? 1 : 0;
            const previousEdge = neighbors.get(target.id);
            if (!previousEdge || paidEdges < previousEdge.paidEdges
                || paidEdges === previousEdge.paidEdges && minutes < previousEdge.minutes) {
                neighbors.set(target.id, { target, minutes, paidEdges, fare:exit?.fare });
            }
        }
        for (const target of containmentNeighbors.get(current.id) || []) {
            if (!neighbors.has(target.id)) neighbors.set(target.id, { target, minutes: 0, paidEdges: 0 });
        }
        for (const { target, minutes, paidEdges, fare } of neighbors.values()) {
            if (!options.ignoreRequirements && typeof __hordeExtractPorts.worldActorEntryPermission === 'function'
                && !__hordeExtractPorts.worldActorEntryPermission(world, options.session, options.npcId || 'player', target.id).allowed) continue;
            if (options.npcId && globalThis.HordeWorldLore
                && !globalThis.HordeWorldLore.placeAwareness(world, options.npcId, target.id, options.session).known
                && !(options.explore === true && current.id === from.id && target.id === to.id)) continue;
            if (!options.ignoreRequirements && (0, __hordeExtractPorts.worldLocationTravelBlock)(options.session, target.id)) continue;
            let spent = step.spent;
            if (fare && !options.ignoreRequirements) {
                const key = fare.resourceId;
                const total = (spent && Object.hasOwn(spent,key) ? spent[key] : 0) + fare.amount;
                if (total > options.session.playerStats[key]) continue;
                spent = { ...spent, [key]:total };
            }
            const candidate = { id:target.id, paidEdges:step.paidEdges + paidEdges,
                minutes:step.minutes + minutes, hops:step.hops + 1, previous:step, spent, order:sequence++ };
            const labels = best.get(target.id) || [];
            if (labels.some(old => dominates(old, candidate))) continue;
            const retained = labels.filter(old => !dominates(candidate, old));
            retained.push(candidate);
            best.set(target.id, retained);
            push(candidate);
        }
    }
    return null;
}

function resolveWorldMovementTarget(world, fromLocationId, targetPhrase, allowPrefixRetry = true, session = null) {
    if (!world || !targetPhrase) return null;
    const fromKey = String(fromLocationId || '').trim().toLowerCase();
    const from = world.locations.find(location =>
        String(location?.id || '').trim().toLowerCase() === fromKey)
        || (0, __hordeExtractPorts.findFuzzyLocation)(fromLocationId, world.locations);
    if (!from) return null;
    const query = (0, __hordeExtractPorts.normalizeLocationSearchText)(targetPhrase);
    if (!query) return null;
    // Proper authored names always beat semantic category inference. Without
    // this, "Karsholm Keep" was reduced to the generic word "keep" and became
    // ambiguous with whichever buildings happened to be nearby.
    const isPureDirection = /^(?:north|south|east|west|northeast|northwest|southeast|southwest|up|down|upstairs|downstairs|inside|outside|in|out|enter|exit|leave)$/.test(query);
    if (!isPureDirection) {
        const namedPlaces = world.locations.filter(location =>
            String(location.id || '').toLowerCase() === String(targetPhrase).trim().toLowerCase()
            || (0, __hordeExtractPorts.normalizeLocationSearchText)(location.name) === query);
        if (namedPlaces.length === 1 && namedPlaces[0].id !== from.id) {
            const namedPlace = namedPlaces[0];
            return (0, __hordeExtractPorts.findWorldTravelPath)(world, from.id, namedPlace.id, { session })
                ? namedPlace : null;
        }
        const authoredDirectTarget = (0, __hordeExtractPorts.findFuzzyLocation)(targetPhrase, (from.exits || [])
            .filter(exit => (0, __hordeExtractPorts.worldExitRequirement)(session, exit, from.id, '', world).ok)
            .map(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit)).filter(target => target
                && (typeof __hordeExtractPorts.worldActorEntryPermission !== 'function'
                    || __hordeExtractPorts.worldActorEntryPermission(world, session, 'player', target.id).allowed)));
        if (authoredDirectTarget) return authoredDirectTarget;
        const authoredGlobalTarget = (0, __hordeExtractPorts.findFuzzyLocation)(targetPhrase, world.locations);
        if (authoredGlobalTarget && authoredGlobalTarget.id !== from.id
            && (0, __hordeExtractPorts.findWorldTravelPath)(world, from.id, authoredGlobalTarget.id, { session })) {
            return authoredGlobalTarget;
        }
    }

    // Natural movement often names a kind of place rather than its authored
    // proper name: "I walk into the building", "step inside", "go through the
    // door". Resolve those phrases against the *local scene graph*. This is
    // intentionally conservative: one locally plausible destination is smart;
    // choosing between two buildings is a hallucination.
    const contextualTargets = (() => {
        const candidates = [];
        const add = location => {
            if (location && location.id !== from.id && !candidates.some(item => item.id === location.id)) {
                candidates.push(location);
            }
        };
        (from.exits || []).filter(exit => (0, __hordeExtractPorts.worldExitRequirement)(session, exit, from.id, '', world).ok)
            .forEach(exit => add((0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit)));
        (world.locations || []).forEach(location => {
            const parent = (0, __hordeExtractPorts.resolveWorldContainmentParent)(world, location);
            if (parent?.id === from.id
                && (0, __hordeExtractPorts.findWorldTravelPath)(world, from.id, location.id, { session })) add(location);
        });
        return candidates;
    })();
    const genericWords = new Set(query.split(/\s+/).filter(Boolean));
    const wantsInside = /\b(?:in|inside|indoors?|enter|through (?:the )?(?:door|doorway|entrance|gate))\b/.test(query);
    const requestedKinds = [
        ['building', /\b(?:building|house|home|inn|tavern|shop|store|forge|chapel|temple|keep|tower|hall|library|school|office|warehouse|barn)\b/],
        ['room', /\b(?:room|chamber|bedroom|bathroom|kitchen|cellar|basement|hallway|office)\b/],
        ['outdoor', /\b(?:outside|outdoors?|street|road|square|garden|yard|courtyard|field|forest|woods|park)\b/]
    ].filter(([, pattern]) => pattern.test(query)).map(([kind]) => kind);
    if (wantsInside && requestedKinds.length === 0) requestedKinds.push('building', 'room');

    if (requestedKinds.length || /^(?:the |a |an )?(?:door|doorway|entrance|way in|inside|indoors?)$/.test(query)) {
        const kindMatches = contextualTargets.filter(location => {
            const haystack = (0, __hordeExtractPorts.normalizeLocationSearchText)([
                location.name, location.mapType, location.description, location.region
            ].filter(Boolean).join(' '));
            const mapType = (0, __hordeExtractPorts.normalizeLocationSearchText)(location.mapType);
            return requestedKinds.some(kind => {
                if (kind === 'building') {
                    return mapType === 'building'
                        || /\b(?:building|house|home|inn|tavern|shop|store|forge|chapel|temple|keep|tower|library|school|office|warehouse|barn)\b/.test(haystack);
                }
                if (kind === 'room') {
                    return mapType === 'room'
                        || /\b(?:room|chamber|bedroom|bathroom|kitchen|cellar|basement|hallway|office)\b/.test(haystack);
                }
                return mapType === 'outdoor'
                    || /\b(?:street|road|square|garden|yard|courtyard|field|forest|woods|park|outside|outdoor)\b/.test(haystack);
            });
        });
        if (kindMatches.length === 1) return kindMatches[0];
        if (kindMatches.length > 1) {
            // A generic noun plus one distinguishing authored word ("the old
            // stone building") can still select a unique local destination.
            const noise = new Set(['the', 'a', 'an', 'into', 'inside', 'in', 'through', 'door', 'doorway',
                'entrance', 'building', 'room', 'place', 'nearby', 'next']);
            const clues = [...genericWords].filter(word => word.length > 2 && !noise.has(word));
            const scored = kindMatches.map(location => ({
                location,
                score: clues.filter(word => (0, __hordeExtractPorts.normalizeLocationSearchText)(`${location.name} ${location.description || ''}`).includes(word)).length
            })).sort((a, b) => b.score - a.score);
            if (scored[0]?.score > 0 && scored[0].score > (scored[1]?.score || 0)) return scored[0].location;
            return null;
        }
        // "through the door" with one local continuation is deterministic even
        // when an older world has no mapType metadata.
        if (contextualTargets.length === 1
            && /\b(?:inside|indoors?|door|doorway|entrance|way in)\b/.test(query)) {
            return contextualTargets[0];
        }
    }

    // Direction-only movement ("go north", "head outside") must resolve from
    // the current exits, never by globally guessing a location.
    const directionAliases = new Set([
        'north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest',
        'up', 'down', 'upstairs', 'downstairs', 'inside', 'outside', 'in', 'out', 'enter', 'exit', 'leave'
    ]);
    if (directionAliases.has(query)) {
        const outwardAliases = new Set(['out', 'outside', 'exit', 'leave']);
        const isOutwardQuery = outwardAliases.has(query);
        const matches = (from.exits || []).filter(exit => {
            const direction = (0, __hordeExtractPorts.normalizeLocationSearchText)((0, __hordeExtractPorts.getExitDirection)(exit));
            if (direction === query) return true;
            if (query === 'upstairs') return direction === 'up';
            if (query === 'downstairs') return direction === 'down';
            if (isOutwardQuery) return outwardAliases.has(direction);
            return false;
        }).filter(exit => (0, __hordeExtractPorts.worldExitRequirement)(session, exit, from.id, '', world).ok)
            .map(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit)).filter(Boolean);
        if (matches.length === 1) return matches[0];
        if (matches.length > 1) return null;

        if (isOutwardQuery) {
            const parent = (0, __hordeExtractPorts.resolveWorldContainmentParent)(world, from);
            if (parent) return parent;

            // Legacy rooms often have one plain "to Hallway" exit with no
            // direction or hierarchy metadata. A sole valid exit is safe and
            // deterministic; multiple exits remain intentionally ambiguous.
            const soleTargets = [...new Map((from.exits || [])
                .filter(exit => (0, __hordeExtractPorts.worldExitRequirement)(session, exit, from.id, '', world).ok)
                .map(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit))
                .filter(Boolean)
                .map(location => [location.id, location])).values()];
            if (soleTargets.length === 1) return soleTargets[0];
        }
        return null;
    }

    // Prefer direct neighbors for short/partial descriptions, then allow a
    // unique reachable destination elsewhere in the graph.
    const directTargets = [...new Map((from.exits || [])
        .filter(exit => (0, __hordeExtractPorts.worldExitRequirement)(session, exit, from.id, '', world).ok)
        .map(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit))
        .filter(Boolean)
        .map(location => [location.id, location])).values()];
    const direct = (0, __hordeExtractPorts.findFuzzyLocation)(targetPhrase, directTargets);
    if (direct) return direct;
    const directionalMatches = (from.exits || []).filter(exit => {
        const direction = (0, __hordeExtractPorts.normalizeLocationSearchText)((0, __hordeExtractPorts.getExitDirection)(exit));
        if (!direction || !query.startsWith(`${direction} `)) return false;
        const rest = query.slice(direction.length).trim();
        return /^(?:and|then|door|exit|way|path|passage|stairs)\b/.test(rest);
    }).filter(exit => (0, __hordeExtractPorts.worldExitRequirement)(session, exit, from.id, '', world).ok)
        .map(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit)).filter(Boolean);
    if (directionalMatches.length === 1) return directionalMatches[0];
    const global = (0, __hordeExtractPorts.findFuzzyLocation)(targetPhrase, world.locations);
    // "I leave the taproom" names the place being LEFT, not a destination:
    // when the phrase resolves to where the player already stands, treat it
    // as outward intent instead of a zero-step trip.
    if (global && global.id === from.id) {
        const parent = (0, __hordeExtractPorts.resolveWorldContainmentParent)(world, from);
        if (parent) return parent;
        const soleTargets = [...new Map((from.exits || [])
            .filter(exit => (0, __hordeExtractPorts.worldExitRequirement)(session, exit, from.id, '', world).ok)
            .map(exit => (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit))
            .filter(Boolean)
            .map(location => [location.id, location])).values()];
        return soleTargets.length === 1 ? soleTargets[0] : null;
    }
    if (global && (0, __hordeExtractPorts.findWorldTravelPath)(world, from.id, global.id, { session })) return global;

    // Trailing words the trimmer could not know were noise ("the bathroom on
    // the left", "the hall past the stairs"). Fall back to the longest leading
    // phrase that names somewhere real, rather than failing on the whole blob.
    if (allowPrefixRetry) {
        // Bounded: a destination is a short noun phrase, so only the leading
        // words can name one. Retrying every prefix of a pasted paragraph cost
        // seconds of blocked UI for a match that could never be there.
        const words = query.split(' ').filter(Boolean).slice(0, 12);
        for (let length = words.length - 1; length >= 1; length--) {
            const candidate = (0, __hordeExtractPorts.resolveWorldMovementTarget)(world, fromLocationId, words.slice(0, length).join(' '), false, session);
            if (candidate) return candidate;
        }
    }
    return null;
}

function getExitTravelTime(world, fromId, toId) {
    return (0, __hordeExtractPorts.getWorldTravelLeg)(world, fromId, toId)?.travelTime || 0;
}

function getWorldTravelLeg(world, fromId, toId, session = null, npcId = '', options = {}) {
    const from = (0, __hordeExtractPorts.getLocationRef)(world, fromId);
    const to = (0, __hordeExtractPorts.getLocationRef)(world, toId);
    if (!from || !to || session && [from, to].some(place =>
        place.sessionOrigin && place.sessionOrigin !== session.id)) return null;
    const candidates = Number.isInteger(options.exitIndex)
        ? [from.exits?.[options.exitIndex]].filter(Boolean) : from.exits || [];
    const affordable = exit => !session || !exit?.fare || !npcId
        && Number.isFinite(session.playerStats?.[exit.fare.resourceId])
        && session.playerStats[exit.fare.resourceId] >= exit.fare.amount;
    const exit = candidates.filter(candidate => {
        if(candidate?.mode==='swim' && (options.onFoot || npcId && !options.swimming))return false;
        if(options.swimming && candidate?.mode!=='swim')return false;
        if(options.onFoot && globalThis.HordeWorldTransport?.mode(candidate))return false;
        const target = (0, __hordeExtractPorts.resolveWorldExitTarget)(world, candidate);
        if (target?.id !== to.id || !(0, __hordeExtractPorts.worldExitRequirement)(session, candidate, from.id, npcId, world).ok) return false;
        if (String(candidate?.cost || '').trim()) return false;
        if (candidate?.fare) {
            const fare = candidate.fare;
            if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,119}$/.test(fare.resourceId || '')
                || !Number.isSafeInteger(fare.amount) || fare.amount <= 0) return false;
        }
        return true;
    }).sort((a, b) => Number(affordable(b)) - Number(affordable(a))
        || Number(!!String(a?.cost || '').trim() || !!a?.fare)
        - Number(!!String(b?.cost || '').trim() || !!b?.fare)
        || Math.max(0, Number(a?.travelTime) || 0)
            - Math.max(0, Number(b?.travelTime) || 0))[0];
    if (!exit) {
        if (!(0, __hordeExtractPorts.isImplicitWorldContainmentEdge)(world, from, to)) return null;
        return { from, to, exit: null, mode: (0, __hordeExtractPorts.normalizeWorldTravelMode)('walk'),
            travelTime: 0, routeName: '', cost: '', fare: null };
    }
    const details = typeof exit === 'object' ? exit : {};
    return {
        from, to, exit,
        mode: (0, __hordeExtractPorts.normalizeWorldTravelMode)(details.mode),
        travelTime: Math.max(0, Number(details.travelTime) || 0),
        routeName: String(details.routeName || '').trim(),
        cost: String(details.cost || '').trim(),
        fare: details.fare ? { resourceId: details.fare.resourceId, amount: details.fare.amount } : null
    };
}

function describeWorldTravelLeg(leg) {
    if (!leg) return '';
    const mode = (0, __hordeExtractPorts.formatWorldTravelMode)(leg.mode);
    const fareLabel = leg.fare ? `${leg.fare.amount} ${leg.fare.resourceId}` : leg.cost ? leg.cost : '';
    const details = [mode, leg.routeName, leg.travelTime ? `${leg.travelTime} min` : '', fareLabel ? `fare ${fareLabel}` : ''].filter(Boolean);
    return `${leg.from.name} → ${leg.to.name}${details.length ? ` (${details.join(' · ')})` : ''}`;
}

function applyTravelTime(world, sess, fromId, toId) {
    const t = (0, __hordeExtractPorts.getExitTravelTime)(world, fromId, toId);
    if (t > 0) {
        sess.bonusTimeMinutes = (sess.bonusTimeMinutes || 0) + t;
        (0, __hordeExtractPorts.showToast)(`🕒 Travel time: +${t}m`, 'info');
    }
    return t;
}

function getWorldPathTravelTime(world, path, session = null, npcId = '') {
    if (!Array.isArray(path) || path.length < 2) return 0;
    let total = 0;
    for (let index = 1; index < path.length; index++) {
        total += (0, __hordeExtractPorts.getWorldTravelLeg)(world, path[index - 1], path[index], session, npcId)?.travelTime || 0;
    }
    return total;
}

function applyPlayerTravelDoorStates(world, sess, path, options = {}) {
    const changes = [];
    const afterPassage = [];
    const relockRequested = options.relockLastDoor === true;
    let relocked = false;
    if (!Array.isArray(path) || path.length < 2) return { changes, afterPassage, relockRequested, relocked };
    if (!isPlainObject(sess.unlockedExits)) sess.unlockedExits = {};
    for (let index = 1; index < path.length; index++) {
        const from = (0, __hordeExtractPorts.getLocationRef)(world, path[index - 1]);
        const to = (0, __hordeExtractPorts.getLocationRef)(world, path[index]);
        if (!from || !to) continue;
        const candidates = (from.exits || []).filter(exit =>
            (0, __hordeExtractPorts.resolveWorldExitTarget)(world, exit)?.id === to.id
            && (0, __hordeExtractPorts.worldExitRequirement)(sess, exit, from.id, '', world).ok);
        const exit = index === 1 && options.exit && candidates.includes(options.exit)
            ? options.exit : candidates.sort((a, b) =>
                (Number(a?.travelTime) || 0) - (Number(b?.travelTime) || 0))[0];
        if (!exit || typeof exit !== 'object'
            || !(0, __hordeExtractPorts.worldExitPhysicalDoor)(exit) && !(0, __hordeExtractPorts.worldExitLegacySealed)(sess, exit, world)) continue;
        // A confirmed passage with the carried key opens the shared door.
        const keys = (0, __hordeExtractPorts.worldExitDoorKeys)(world, from, to, exit);
        const wasLocked = keys.some(key => ['locked', 'sealed'].includes(sess.unlockedExits[key]))
            || keys.every(key => sess.unlockedExits[key] === undefined)
                && (['locked', 'sealed'].includes(exit.doorInitialState)
                    || (0, __hordeExtractPorts.worldExitLegacySealed)(sess, exit, world)
                    || !exit.doorInitialState
                    && (['locked', 'sealed'].includes(exit.lockState) || !!exit.requiredItem));
        const fullyUnlocked = keys.every(key => sess.unlockedExits[key] === true);
        if (!fullyUnlocked) {
            keys.forEach(key => { sess.unlockedExits[key] = true; });
            changes.push({ action: 'unlocked', from_location_id: from.id, to_location_id: to.id });
        }
        if (wasLocked || relockRequested && index === path.length - 1
            && exit.lockable === true && (0, __hordeExtractPorts.worldPlayerHoldsExitItem)(sess, exit))
            afterPassage.push({ keys, state: relockRequested ? 'locked'
                : index === path.length - 1
                    ? (0, __hordeExtractPorts.worldDoorPassagePreference)(options.playerInput || options.input) : 'locked',
                from_location_id: from.id, to_location_id: to.id });
    }
    return { changes, afterPassage, relockRequested, relocked };
}

function movePlayerAlongWorldPath(world, sess, targetLocation, options = {}) {
    if (!world || !sess || !targetLocation) return { ok: false, moved: false, reason: 'unknown_destination', path: [] };
    if (sess.pendingChecks?.length || sess.pendingCheck) {
        return { ok: false, moved: false, reason: 'pending_check', path: [] };
    }
    const travelWorld = typeof (0, __hordeExtractPorts.worldForSession) === 'function' ? (0, __hordeExtractPorts.worldForSession)(world, sess) : world;
    const selectedExit = Object.prototype.hasOwnProperty.call(options, 'exit');
    const transport=globalThis.HordeWorldTransport;
    const through=options.continueRide;
    if (through) {
        const next=transport?.continuations(__hordeExtractPorts,world,sess).find(({action})=>
            action.stopId===through.stopId && action.source===through.source && action.locationId===targetLocation.id
            && action.exitIndex===through.exitIndex && JSON.stringify(action.exit)===JSON.stringify(options.exit));
        if(!next || !selectedExit || options.board!==true)
            return {ok:false,moved:false,reason:'invalid_exit',path:[]};
    }
    const origin = (0, __hordeExtractPorts.getLocationRef)(travelWorld, through ? through.stopId : sess.playerLocation);
    // The selected exit normally retains its identity across session views.
    // Also accept an exact authored copy, but reject stale or fabricated exits.
    const chosenExit = selectedExit ? (origin?.exits || []).find(exit =>
        exit === options.exit || JSON.stringify(exit) === JSON.stringify(options.exit)) : null;
    if (selectedExit && (!chosenExit
        || (0, __hordeExtractPorts.resolveWorldExitTarget)(travelWorld, chosenExit)?.id !== targetLocation.id)) {
        return { ok: false, moved: false, reason: 'invalid_exit', path: [] };
    }
    const destinationBlock = (0, __hordeExtractPorts.worldLocationTravelBlock)(sess, targetLocation.id);
    if (destinationBlock && sess.playerLocation !== targetLocation.id) {
        return { ok: false, moved: false, reason: 'impassable_destination',
            blockedLocationName: targetLocation.name, blockedLabel: destinationBlock.label,
            path: [] };
    }
    if (selectedExit) {
        if (targetLocation.id !== origin.id && typeof __hordeExtractPorts.worldActorEntryPermission === 'function'
            && !__hordeExtractPorts.worldActorEntryPermission(travelWorld, sess, 'player', targetLocation.id).allowed) {
            return { ok: false, moved: false, reason: 'access_denied', path: [] };
        }
        const requirement = (0, __hordeExtractPorts.worldExitRequirement)(sess, chosenExit, origin.id, '', travelWorld);
        if (!requirement.ok) return { ok: false, moved: false,
            reason: requirement.reason, requiredItem: requirement.requiredItem,
            allowCheckUnlock: requirement.allowCheckUnlock, path: [] };
    }
    if(!origin)return {ok:false,moved:false,reason:'unknown_origin',path:[]};
    const path = selectedExit
        ? (origin.id === targetLocation.id ? [origin.id] : [origin.id, targetLocation.id])
        : (0, __hordeExtractPorts.findWorldTravelPath)(travelWorld, sess.playerLocation, targetLocation.id, { session: sess, onFoot:true });
    if (!path) {
        const alternative=(0, __hordeExtractPorts.findWorldTravelPath)(travelWorld, sess.playerLocation, targetLocation.id, {session:sess});
        if(alternative){
            const swim=alternative.slice(1).some((id,i)=>
                (0, __hordeExtractPorts.getWorldTravelLeg)(travelWorld,alternative[i],id,sess)?.mode==='swim');
            return {ok:false,moved:false,reason:swim?'swim_required':'boarding_required',path:[]};
        }
        const guardedPath = (0, __hordeExtractPorts.findWorldTravelPath)(travelWorld, sess.playerLocation,
            targetLocation.id, { ignoreRequirements: true });
        const blockedId = guardedPath?.slice(1).find(id => (0, __hordeExtractPorts.worldLocationTravelBlock)(sess, id));
        if (blockedId) {
            const blockedLocation = (0, __hordeExtractPorts.getLocationRef)(travelWorld, blockedId);
            const block = (0, __hordeExtractPorts.worldLocationTravelBlock)(sess, blockedId);
            return { ok: false, moved: false, reason: 'impassable_destination',
                blockedLocationName: blockedLocation?.name || blockedId,
                blockedLabel: block?.label || 'impassable', path: [] };
        }
        const blockingExit = guardedPath?.slice(1).map((id, index) => {
            const from = (0, __hordeExtractPorts.getLocationRef)(travelWorld, guardedPath[index]);
            const exit = (from?.exits || []).find(exit =>
                (0, __hordeExtractPorts.resolveWorldExitTarget)(travelWorld, exit)?.id === id
                && !(0, __hordeExtractPorts.worldExitRequirement)(sess, exit, from.id, '', travelWorld).ok);
            return exit ? { exit, fromId: from.id } : null;
        }).find(Boolean);
        const requirement = (0, __hordeExtractPorts.worldExitRequirement)(sess, blockingExit?.exit, blockingExit?.fromId, '', travelWorld);
        const accessDenied = guardedPath?.slice(1).some(locationId =>
            typeof __hordeExtractPorts.worldActorEntryPermission === 'function'
            && !__hordeExtractPorts.worldActorEntryPermission(travelWorld, sess, 'player', locationId).allowed);
        return { ok: false, moved: false, reason: !requirement.ok ? requirement.reason : accessDenied ? 'access_denied' : 'unreachable',
            requiredItem: requirement.requiredItem, allowCheckUnlock: requirement.allowCheckUnlock, path: [] };
    }
    if (path.length === 1) return { ok: true, moved: false, reason: 'already_there', path };

    const previousLocation = sess.playerLocation;
    const explicitCompanions = [...new Set(Array.isArray(options.companionIds) ? options.companionIds : [])]
        .filter(id => typeof id === 'string');
    // The player opens the mapped route with their own key. A named, present
    // companion may use that same open door and learn the route while being
    // guided; they need not carry a second copy of the key or know the room
    // beforehand. This is one accompanied journey, not a durable access grant.
    const hasPathAccess = actorId => path.slice(1).every(locationId =>
        typeof __hordeExtractPorts.worldActorEntryPermission !== 'function'
        || __hordeExtractPorts.worldActorEntryPermission(travelWorld, sess, actorId, locationId).allowed);
    const blockedCompanion = explicitCompanions.find(id => {
        const npcState = sess.entityStates?.[id];
        return !npcState || npcState.location !== previousLocation || npcState.journey
            || !(0, __hordeExtractPorts.isNpcActive)(npcState) || !hasPathAccess(id);
    });
    if (blockedCompanion) return { ok: false, moved: false,
        reason: 'companion_unavailable', blockedCompanion,
        blockedLocationName: targetLocation.name, path: [] };
    const travelLegs = path.slice(1).map((toId, index) => (0, __hordeExtractPorts.getWorldTravelLeg)(travelWorld, path[index], toId, sess, '', {onFoot:!selectedExit})).filter(Boolean);
    if (travelLegs.length!==path.length-1)return {ok:false,moved:false,reason:'invalid_exit',path:[]};
    if (selectedExit && travelLegs[0]) {
        const details = typeof chosenExit === 'object' ? chosenExit : {};
        Object.assign(travelLegs[0], {
            mode: (0, __hordeExtractPorts.normalizeWorldTravelMode)(details.mode),
            travelTime: Math.max(0, Number(details.travelTime) || 0),
            routeName: String(details.routeName || '').trim(), cost: String(details.cost || '').trim(),
            fare: details.fare ? { resourceId: details.fare.resourceId, amount: details.fare.amount } : null
        });
    }
    if (origin?.vehicleLine || targetLocation.vehicleLine)
        return {ok:false,moved:false,reason:'aboard',path:[]};
    if(travelWorld.locations.some(p=>p.discoveryFrom && p.id!==origin.id && path.includes(p.id)
        && !sess.discoveredPassages?.includes(p.id)))
        return {ok:false,moved:false,reason:'unknown_destination',path:[]};
    const vehicle=transport && travelLegs.find(leg=>transport.mode(leg));
    if(through && !vehicle)return {ok:false,moved:false,reason:'invalid_exit',path:[]};
    // Never fast-forward over a vehicle as part of an inferred walking route.
    if(vehicle&&(!selectedExit || options.board!==true || travelLegs.length!==1))
        return {ok:false,moved:false,reason:'boarding_required',path:[]};
    if (travelLegs.some(leg => leg.cost)) return { ok: false, moved: false,
        reason: 'unpriced_route_cost', path: [] };
    const fareTotals = new Map();
    for (const leg of travelLegs) if (leg.fare) {
        const { resourceId, amount } = leg.fare;
        if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,119}$/.test(resourceId || '')
            || !Number.isSafeInteger(amount) || amount <= 0)
            return { ok: false, moved: false, reason: 'invalid_route_fare', path: [] };
        fareTotals.set(resourceId, (fareTotals.get(resourceId) || 0) + amount);
    }
    for (const [resourceId, amount] of fareTotals)
        if (!Number.isFinite(sess.playerStats?.[resourceId])
            || sess.playerStats[resourceId] < amount)
            return { ok: false, moved: false, reason: 'insufficient_resource', path: [] };
    const travelMinutes = travelLegs.reduce((total, leg) => total + leg.travelTime, 0);
    // Entering a swimming area does not order the whole party into the water.
    const swimming=travelLegs.some(leg=>leg.mode==='swim');
    const followersMoved = (0, __hordeExtractPorts.sessionNpcs)(travelWorld, sess)
        .filter(npc => {
            const npcState = sess.entityStates?.[npc.id];
            return ((!swimming && npcState?.followingPlayer === true) || explicitCompanions.includes(npc.id))
                && npcState.location === previousLocation
                && !npcState.journey && (0, __hordeExtractPorts.isNpcActive)(npcState)
                && hasPathAccess(npc.id);
        }).map(npc => npc.id);
    const transactions = [...fareTotals].map(([resourceId, amount]) => [resourceId, amount,
        JSON.stringify([world.id, sess.id, sess.turnCount || 1, previousLocation,
            targetLocation.id, resourceId, amount])]);
    if (transactions.some(([, , transactionId]) =>
        (sess.resourceCostLedger || []).includes(transactionId)))
        return { ok: false, moved: false, reason: 'duplicate_route_fare', path: [] };
    const boarding=vehicle && transport.prepare(world,sess,vehicle,through);
    if(boarding?.error)return {ok:false,moved:false,reason:boarding.error,path:[]};
    const doorState = (0, __hordeExtractPorts.applyPlayerTravelDoorStates)(travelWorld, sess, path,
        selectedExit ? { ...options, exit: chosenExit } : options);
    if (fareTotals.size) {
        if (!Array.isArray(sess.resourceCostLedger)) sess.resourceCostLedger = [];
        for (const [resourceId, amount, transactionId] of transactions) {
            sess.playerStats[resourceId] -= amount;
            sess.resourceCostLedger.push(transactionId);
        }
    }
    for (const door of doorState.afterPassage) {
        const state = door.state === 'open' ? true : door.state;
        door.keys.forEach(key => { sess.unlockedExits[key] = state; });
        doorState.changes.push({ action: state === true ? 'left_open'
            : state === 'closed' ? 'left_unlocked' : 'relocked',
            from_location_id: door.from_location_id, to_location_id: door.to_location_id });
        if (state === 'locked') doorState.relocked = true;
    }
    if(through) {
        sess.vehicleTrip=boarding.trip;
        return {ok:true,moved:false,continuing:true,doorChanges:doorState.changes};
    }
    if(boarding) {
        const result=transport.board(world,sess,boarding,followersMoved);
        result.doorChanges=doorState.changes;
        result.explicitCompanionsMoved=explicitCompanions;
        return result;
    }
    if(swimming)globalThis.HordeSwimming?.transfer(world,sess,origin,targetLocation,travelMinutes);
    sess.playerLocation = targetLocation.id;
    // A monotonic marker lets short-lived conditional promises distinguish
    // "the player never left" from "the player went away and quietly returned".
    // Direct travel and receipt-driven travel both pass through this reducer.
    sess.playerMovementSerial = Math.max(0, parseInt(sess.playerMovementSerial) || 0) + 1;
    followersMoved.forEach(id => {
        const npcState = sess.entityStates[id];
        npcState.lastKnownLocation = previousLocation;
        npcState.location = targetLocation.id;
        path.slice(1).forEach(placeId => globalThis.HordeWorldLore?.rememberPlace(sess, id, placeId));
        npcState.currentActivity = 'Travelling with the player.';
        npcState.pinnedUntilTurn = Math.max(Number(npcState.pinnedUntilTurn) || 0, (sess.turnCount || 1) + 6);
    });
    if (travelMinutes > 0) {
        sess.bonusTimeMinutes = (sess.bonusTimeMinutes || 0) + travelMinutes;
        if (options.showTravelToast !== false) (0, __hordeExtractPorts.showToast)(`🕒 Travel time: +${travelMinutes}m`, 'info');
    }
    return {
        ok: true,
        moved: true,
        reason: '',
        previousLocation,
        destination: targetLocation.id,
        path,
        travelMinutes,
        travelLegs,
        doorChanges: doorState.changes,
        relockRequested: doorState.relockRequested,
        relocked: doorState.relocked,
        followersMoved,
        explicitCompanionsMoved: followersMoved.filter(id => explicitCompanions.includes(id))
    };
}
return { getExitTargetName, getExitDirection, normalizeLocationSearchText, findFuzzyLocation, canTravelDirectly, resolveWorldExitTarget, worldExitUnlockKey, ensureWorldDoorIds, worldPlayerHoldsExitItem, worldExitDoorKeys, worldExitLockConfig, worldExitLegacySealed, worldExitPhysicalDoor, worldDoorPassagePreference, worldExitRequirement, worldLocationTravelBlock, resolveWorldContainmentParent, isImplicitWorldContainmentEdge, findWorldTravelPath, findWorldTravelPathCore, resolveWorldMovementTarget, getExitTravelTime, getWorldTravelLeg, describeWorldTravelLeg, applyTravelTime, getWorldPathTravelTime, applyPlayerTravelDoorStates, movePlayerAlongWorldPath };
}
__hordeExtractRoot.HordeWorldTravel = { create };
})(globalThis);
