/* Living Worlds: calibration. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function estimateWorldPromptTokens(world, preset) {
    const parts = [world.dmPrompt, world.authorNote, world.intro, world.description];
    (world.locations || []).forEach(location => {
        parts.push(location.description, location.hiddenDetails);
        (location.secrets || []).forEach(secret => parts.push(secret.label, secret.hint, secret.truth));
    });
    (world.entities || []).forEach(entity => parts.push(entity.description, entity.persona));
    (world.lorebook || []).forEach(entry => parts.push(entry.keyword, entry.text));
    // Authored society reaches the prompt too, so it has to be counted or the
    // recommended context size comes out short on a world with a lot of it.
    (world.locations || []).forEach(location => {
        (location.shop || []).forEach(stock => parts.push(stock.item));
        (location.conditions || []).forEach(condition => parts.push(String(condition?.label ?? condition ?? '')));
    });
    (world.factions || []).forEach(faction => parts.push(faction.name, faction.description, faction.goal));
    (world.relationships || []).forEach(relation => parts.push(relation.label, relation.reason));
    if (preset?.data?.prompts) {
        const overrides = (!world.presetOverridesFor || world.presetOverridesFor === preset.id)
            ? (world.presetOverrides || {}) : {};
        (0, ports.getOrderedPresetPrompts)(preset, false, true).forEach(prompt => {
            const index = preset.data.prompts.indexOf(prompt);
            const override = overrides[index] || {};
            if (!(0, ports.isPresetPromptEnabled)(preset, prompt, override) || skipFreakyWorldMechanic(preset, prompt)) return;
            parts.push(override.prompt !== undefined ? override.prompt : (prompt.content || prompt.prompt || ''));
        });
    }
    const characters = parts.filter(Boolean).join(' ').length;
    return Math.ceil(characters / 3.2);
}

function worldDirectoryHealth(world) {
    const locations = Array.isArray(world?.locations) ? world.locations : [];
    const regions = Array.isArray(world?.regions) ? world.regions : [];
    const people = (world?.entities || []).filter(entity => entity?.type === 'npc');
    const items = (world?.entities || []).filter(entity => entity?.type === 'item');
    const groups = Array.isArray(world?.groups) ? world.groups : [];
    const issues = [];
    const count = (list, test) => list.filter(test).length;
    const thinRegions = count(regions, region => !String(region.description || '').trim() || !(region.tags || []).length);
    const thinLocations = count(locations, location => !String(location.description || '').trim() || !(location.tags || []).length);
    const unstructuredLocations = count(locations, location => !location.regionId || !location.mapType);
    const thinPeople = count(people, person => !String(person.description || '').trim() || !String(person.persona || '').trim());
    const unplacedPeople = count(people, person => !person.startLocation || !person.homeLocation);
    const unsimulatedPeople = count(people, person => !(person.schedule || []).length || !String(person.goal || '').trim());
    const ungroupedPeople = count(people, person => !(person.groupIds || []).length && !person.householdId);
    const thinItems = count(items, item => !String(item.description || '').trim() || !item.startLocation);
    const thinGroups = count(groups, group => !String(group.description || '').trim() || !(group.tags || []).length);
    const emptyRegions = count(regions, region => !locations.some(location => location.regionId === region.id));
    const buildingLikeRegions = count(regions, region =>
        /\b(?:house|shop|store|inn|tavern|keep|castle|tower|office|school|hospital|station|temple|church|building)\b/i.test(region.name || '')
        && locations.filter(location => location.regionId === region.id).some(location => ['room', 'area'].includes(location.mapType)));
    const invalidContainment = count(locations, location => {
        if (!location.parentLocationId) return false;
        const parent = (0, ports.getLocationRef)(world, location.parentLocationId);
        return !parent || parent.id === location.id || (parent.regionId && location.regionId && parent.regionId !== location.regionId);
    });
    const incompleteTravel = locations.reduce((total, location) => total + (location.exits || []).filter(exit => {
        const target = (0, ports.getLocationRef)(world, exit?.targetLocationId || (0, ports.getExitTargetName)(exit));
        return !target || !String(exit?.mode || '').trim() || !(Number(exit?.travelTime) > 0);
    }).length, 0);
    const isolatedRegions = regions.length > 1 ? count(regions, region => {
        const hasLocations = locations.some(location => location.regionId === region.id);
        return hasLocations && (0, ports.worldRegionTravelLinks)(world, region.id).length === 0;
    }) : 0;
    if (thinRegions) issues.push({ area: 'Regions', count: thinRegions, detail: 'missing a regional description or search tags', pass: 'Structure' });
    if (thinLocations) issues.push({ area: 'Locations', count: thinLocations, detail: 'missing a player-facing description or search tags', pass: 'Structure' });
    if (unstructuredLocations) issues.push({ area: 'Map', count: unstructuredLocations, detail: 'still rely on inferred region or map roles', pass: 'Structure' });
    if (thinPeople) issues.push({ area: 'People', count: thinPeople, detail: 'missing a public impression or persona', pass: 'People' });
    if (unplacedPeople) issues.push({ area: 'People', count: unplacedPeople, detail: 'missing a starting place or home', pass: 'People' });
    if (unsimulatedPeople) issues.push({ area: 'Living world', count: unsimulatedPeople, detail: 'missing a schedule or off-screen agenda', pass: 'People' });
    if (ungroupedPeople) issues.push({ area: 'Households', count: ungroupedPeople, detail: 'not linked to a household, family or organization', pass: 'People' });
    if (thinItems) issues.push({ area: 'Items', count: thinItems, detail: 'missing a description or starting location', pass: 'Items' });
    if (thinGroups) issues.push({ area: 'Groups', count: thinGroups, detail: 'missing a description or classification tags', pass: 'People' });
    if (emptyRegions) issues.push({ area: 'Regions', count: emptyRegions, detail: 'contain no playable locations', pass: 'Structure' });
    if (buildingLikeRegions) issues.push({ area: 'Hierarchy', count: buildingLikeRegions, detail: 'look like buildings modeled as regions; keep the geographic region and make rooms child locations instead', pass: 'Structure' });
    if (invalidContainment) issues.push({ area: 'Hierarchy', count: invalidContainment, detail: 'have a missing, self-referential or cross-region parent location', pass: 'Structure' });
    if (isolatedRegions) issues.push({ area: 'Travel', count: isolatedRegions, detail: 'cannot be reached from another region through a canonical location link', pass: 'Structure' });
    if (incompleteTravel) issues.push({ area: 'Travel', count: incompleteTravel, detail: 'connections lack a valid target, mode or positive travel time', pass: 'Structure' });
    const possible = Math.max(1, locations.length * 3 + regions.length * 3 + people.length * 4 + items.length * 2 + groups.length * 2);
    const missing = thinRegions + thinLocations + unstructuredLocations + thinPeople + unplacedPeople + unsimulatedPeople + ungroupedPeople + thinItems + thinGroups + emptyRegions + buildingLikeRegions + invalidContainment + isolatedRegions + incompleteTravel;
    return { score: Math.max(0, Math.round((1 - missing / possible) * 100)), issues, counts: { regions: regions.length, locations: locations.length, people: people.length, items: items.length, groups: groups.length } };
}

function calibrateStructuralFindings(world, preset) {
    const findings = [];
    const locations = Array.isArray(world.locations) ? world.locations : [];
    const add = finding => findings.push({ tier: 'structure', ...finding });
    // Missing lockState uses the runtime's ordinary unlocked default. Only an
    // explicit "unknown" value needs a reviewable decision here.
    const lockWords = /\b(?:locked|sealed|barred|bolted)\b/i;
    const negatedLockWords = /\b(?:unlocked|not\s+locked|never\s+locked|not\s+sealed|never\s+sealed)\b/i;
    locations.forEach(location => {
        (Array.isArray(location.exits) ? location.exits : []).forEach((exit, exitIndex) => {
            const targetName = (0, ports.getExitTargetName)(exit);
            const target = locations.find(item => item.id === targetName
                || String(item.name || '').trim().toLowerCase() === String(targetName || '').trim().toLowerCase());
            const state = exit && typeof exit === 'object' ? exit.lockState : '';
            if (state !== 'unknown' || exit?.requiredItem || exit?.allowCheckUnlock) return;
            // Only the route's own authored label is evidence about this door.
            // A target room may mention some other locked object; that should
            // not silently make this route appear locked.
            const sourceText = String(typeof exit === 'string' ? exit : exit?.text || '');
            if (lockWords.test(sourceText) && !negatedLockWords.test(sourceText)) return;
            add({ id: `exit_open_${location.id}_${exitIndex}`, type: 'set_exit_lock_state', severity: 'suggestion',
                title: `Start the route ${location.name || location.id} → ${target?.name || targetName || 'destination'} unlocked`,
                detail: 'No lock or key is described for this route. Sets the initial state to unlocked; review before applying.',
                patch: { locationId: location.id, exitIndex, lockState: 'unlocked' } });
        });
    });

    // A character who starts, lives, or has an authored schedule in a place
    // necessarily knows that place exists. Resolve only this direct conflict;
    // other NPC/faction awareness remains an author decision.
    const placeByRef = new Map();
    [...(world.regions || []), ...locations].forEach(place => {
        placeByRef.set(String(place.id || '').toLowerCase(), place);
        if (place.name) placeByRef.set(String(place.name).trim().toLowerCase(), place);
    });
    (world.entities || []).filter(entity => entity?.type === 'npc').forEach(entity => {
        const familiarRefs = [entity.startLocation, entity.homeLocation,
            ...(Array.isArray(entity.schedule) ? entity.schedule.map(block => block?.locationId || block?.location) : [])]
            .filter(Boolean);
        const familiarIds = new Set(familiarRefs.map(ref => placeByRef.get(String(ref).trim().toLowerCase())?.id).filter(Boolean));
        familiarIds.forEach(placeId => {
            const place = placeByRef.get(String(placeId).toLowerCase());
            if (!place) return;
            const awareness = globalThis.HordeWorldLore?.placeAwareness?.(world, entity.id, place.id);
            if (awareness ? awareness.known : place.placeAwareness?.npcs?.[entity.id] !== 'unknown') return;
            add({ id: `schedule_awareness_${placeId}_${entity.id}`, type: 'set_place_awareness', severity: 'warning',
                title: `${entity.name || entity.id} knows ${place.name || placeId} exists`,
                detail: 'This is their start, home, or scheduled place, so an explicit unknown rule makes the authored placement impossible.',
                patch: { placeId, npcId: entity.id, decision: 'know' } });
        });

        // An NPC can have a valid schedule destination yet fail its journey
        // because the route passes through a place an explicit area rule hides
        // from them. Offer individual knowledge for only those intermediate
        // places on a real, currently open map path; this leaves faction rules
        // intact and never invents an alternate connection or grants access.
        const stops = [entity.startLocation || entity.homeLocation,
            ...(Array.isArray(entity.schedule) ? entity.schedule.map(block => block?.locationId || block?.location) : [])]
            .map(ref => placeByRef.get(String(ref || '').trim().toLowerCase())?.id).filter(Boolean);
        for (let index = 1; index < stops.length; index++) {
            const fromId = stops[index - 1], toId = stops[index];
            if (fromId === toId) continue;
            const path = (0, ports.findWorldTravelPath)(world, fromId, toId);
            if (!path || path.length < 3) continue;
            path.slice(1, -1).forEach(placeId => {
                const place = placeByRef.get(String(placeId).toLowerCase());
                if (!place) return;
                const awareness = globalThis.HordeWorldLore?.placeAwareness?.(world, entity.id, place.id);
                if (awareness ? awareness.known : place.placeAwareness?.npcs?.[entity.id] !== 'unknown') return;
                const findingId = `route_awareness_${place.id}_${entity.id}`;
                if (findings.some(finding => finding.id === findingId)) return;
                add({ id: findingId, type: 'set_place_awareness', severity: 'warning',
                    title: `${entity.name || entity.id} knows the route through ${place.name || place.id}`,
                    detail: `Their authored schedule connects ${fromId} to ${toId} through this currently open place. Adds an individual knowledge exception without changing faction rules or entry rights.`,
                    patch: { placeId: place.id, npcId: entity.id, decision: 'know' } });
            });
        }
    });
    for (const place of [...(world.regions || []), ...(world.locations || [])]) {
        for (const [bucket, source] of [['npcs', (world.entities || []).filter(entity => entity.type !== 'item')], ['factions', world.factions || []]]) {
            for (const id of Object.keys(place.placeAwareness?.[bucket] || {})) {
                if (source.some(item => item.id === id)) continue;
                add({ id: `awareness_${place.id}_${bucket}_${id}`, type: 'remove_missing_awareness_ref', severity: 'warning',
                    title: 'Place knowledge points to a missing record',
                    detail: `${place.name || place.id}: ${bucket === 'npcs' ? 'person' : 'faction'} ${id} no longer exists. Remove this unused rule; other knowledge stays unchanged.`,
                    patch: { placeId: place.id, bucket, id } });
            }
        }
    }
    const byKey = new Map();
    locations.forEach(location => {
        if (location.id) byKey.set(String(location.id).toLowerCase(), location);
        if (location.name) byKey.set(String(location.name).trim().toLowerCase(), location);
    });

    // 1. A start location, so play does not begin wherever the list happens to start.
    if (!world.startLocationId || !locations.some(l => l.id === world.startLocationId)) {
        const first = locations[0];
        if (first) {
            add({
                id: 'start_location', type: 'set_start_location', severity: 'warning',
                title: 'No starting location is set',
                detail: `Play would begin at "${first.name || first.id}" only because it is first in the list. Setting it explicitly makes that a decision rather than an accident.`,
                patch: { startLocationId: first.id }
            });
        }
    }

    // 2. Context large enough for the preset plus the world's own text.
    const needed = estimateWorldPromptTokens(world, preset) + (parseInt(world.maxTokens) || 4096) + 2048;
    const recommended = Math.max(8192, Math.ceil(needed / 1024) * 1024);
    const current = parseInt(world.contextSize) || 0;
    if (current < recommended) {
        add({
            id: 'context_size', type: 'raise_context_size', severity: current ? 'warning' : 'critical',
            title: current ? `Context size ${current} is too small` : 'No context size set',
            detail: `This world's text plus its preset needs about ${recommended} tokens. Below that the engine drops history mid-scene and the DM forgets what just happened.`,
            patch: { contextSize: recommended }
        });
    }

    // 3. Exits that only exist on one side. The Studio writes the return exit
    //    when you edit one by hand, but nothing else does — so imported, built
    //    or AI-introduced rooms become one-way traps.
    locations.forEach(location => {
        (Array.isArray(location.exits) ? location.exits : []).forEach(exit => {
            if (exit && typeof exit === 'object' && exit.isOneWay) return;
            const targetName = (0, ports.getExitTargetName)(exit);
            const target = byKey.get(String(targetName || '').trim().toLowerCase());
            if (!target || target.id === location.id) return;
            const hasReturn = (Array.isArray(target.exits) ? target.exits : []).some(back => {
                const backTarget = String((0, ports.getExitTargetName)(back) || '').trim().toLowerCase();
                return backTarget === String(location.id || '').toLowerCase()
                    || backTarget === String(location.name || '').trim().toLowerCase();
            });
            const containedByTarget = [location.parentLocationId, location.region]
                .some(ref => String(ref || '').trim().toLowerCase() === String(target.id || '').toLowerCase()
                    || String(ref || '').trim().toLowerCase() === String(target.name || '').trim().toLowerCase());
            if (hasReturn || containedByTarget) return;
            const direction = (0, ports.getExitDirection)(exit);
            const back = direction ? `${(0, ports.getOppositeDirection)(direction)} to ${location.name}` : `to ${location.name}`;
            add({
                id: `reciprocal_${target.id}_${location.id}`, type: 'add_reciprocal_exit', severity: 'critical',
                title: `"${target.name || target.id}" has no way back to "${location.name || location.id}"`,
                detail: `You can walk in and never walk out. Adds the return exit "${back}".`,
                patch: { locationId: target.id, exitText: back,
                         travelTime: (exit && typeof exit === 'object' && exit.travelTime) || 0 }
            });
        });
    });

    // 4. Places nothing leads to. Connecting them needs judgement, so this is
    //    reported for the structure pass to resolve rather than guessed at.
    const startId = world.startLocationId || locations[0]?.id;
    if (startId && locations.length > 1) {
        const adjacency = new Map(locations.map(l => [l.id, []]));
        locations.forEach(location => {
            (location.exits || []).forEach(exit => {
                const target = byKey.get(String((0, ports.getExitTargetName)(exit) || '').trim().toLowerCase());
                if (target) adjacency.get(location.id)?.push(target.id);
            });
            const parentRef = String(location.parentLocationId || location.region || '').trim().toLowerCase();
            const parent = parentRef ? byKey.get(parentRef) : null;
            if (parent && parent.id !== location.id) {
                adjacency.get(location.id)?.push(parent.id);
                adjacency.get(parent.id)?.push(location.id);
            }
        });
        const seen = new Set([startId]);
        const queue = [startId];
        while (queue.length) {
            (adjacency.get(queue.shift()) || []).forEach(next => {
                if (!seen.has(next)) { seen.add(next); queue.push(next); }
            });
        }
        locations.filter(location => !seen.has(location.id)).forEach(location => {
            add({
                id: `orphan_${location.id}`, type: 'report_orphan', severity: 'critical',
                title: `"${location.name || location.id}" cannot be reached`,
                detail: 'No chain of exits or containment leads here from the start. The structure pass will propose how it connects.',
                patch: { locationId: location.id }
            });
        });
    }

    // 5. Names that collide, because references resolve by name.
    const nameCounts = {};
    locations.forEach(location => {
        const key = String(location.name || '').trim().toLowerCase();
        if (key) nameCounts[key] = (nameCounts[key] || 0) + 1;
    });
    Object.entries(nameCounts).filter(([, count]) => count > 1).forEach(([name, count]) => {
        add({
            id: `dupname_${name}`, type: 'report_duplicate_name', severity: 'warning',
            title: `${count} locations are called "${name}"`,
            detail: 'Exits and NPC placements resolve by name, so these will send people to the wrong one. Rename all but one.',
            patch: { name }
        });
    });

    // 6. Authored society that will not do what the author thinks it does.
    // None of these are repairable automatically — each is a judgement the
    // author has to make — so they report rather than carry a patch.
    const factions = Array.isArray(world.factions) ? world.factions : [];
    const npcs = (world.entities || []).filter(entity => entity?.type === 'npc');

    factions.forEach(faction => {
        const members = npcs.filter(entity => entity.factionId === faction.id).length;
        const holdings = (faction.territory || []).length;
        if (!members && !holdings) {
            add({
                id: `faction_inert_${faction.id}`, type: 'report_faction_inert', severity: 'suggestion',
                title: `"${faction.name}" has no members and holds no ground`,
                detail: 'It can still be named in narration, but nothing anchors it to the world: no one acts for it and it loses nothing when a rival takes a place. Give it territory, or someone who serves it.'
            });
        }
    });

    if (factions.length > 1) {
        const stated = factions.filter(faction => (faction.relations || []).length).length;
        if (!stated) {
            add({
                id: 'factions_no_relations', type: 'report_faction_relations', severity: 'suggestion',
                title: `${factions.length} factions, none of whom have a stated view of each other`,
                detail: 'They will all start neutral and only drift apart by chance. Setting standing on the Factions tab is what makes them allies or enemies from turn one.'
            });
        }
    }

    // A shop with nothing priced is a shop the player cannot buy from.
    locations.forEach(location => {
        const freeItems = (location.shop || []).filter(stock => !Number(stock.price));
        if (freeItems.length) {
            add({
                id: `shop_free_${location.id}`, type: 'report_shop_price', severity: 'suggestion',
                title: `${location.name}: ${freeItems.length} item${freeItems.length === 1 ? ' is' : 's are'} priced at zero`,
                detail: `${freeItems.map(stock => stock.item).slice(0, 3).join(', ')} — the player can take these for nothing. Set a price, or that is what will happen.`
            });
        }
        const outOfStock = (location.shop || []).filter(stock =>
            !Number(stock.quantity) && !Number(stock.regenPerTurn));
        if (outOfStock.length) {
            add({
                id: `shop_empty_${location.id}`, type: 'report_shop_stock', severity: 'suggestion',
                title: `${location.name}: ${outOfStock.length} item${outOfStock.length === 1 ? '' : 's'} can never be bought`,
                detail: `${outOfStock.map(stock => stock.item).slice(0, 3).join(', ')} — no stock and no restock, so every purchase fails.`
            });
        }
    });

    // A vendor nobody can reach, and a shop nobody tends.
    const shopLocations = locations.filter(location => (location.shop || []).length);
    shopLocations.forEach(location => {
        if (!npcs.some(entity => entity.vendorFor === location.id)) {
            add({
                id: `shop_unattended_${location.id}`, type: 'report_shop_vendor', severity: 'suggestion',
                title: `${location.name} sells things but nobody trades there`,
                detail: 'Buying still works, but the DM has no one to sell it to the player. Set an NPC as the vendor on their card.'
            });
        }
    });

    // Older worlds load safely, but safe defaults are not the same thing as a
    // fully authored directory. Report those semantic gaps in useful batches
    // instead of creating hundreds of noisy one-record warnings.
    const directoryHealth = worldDirectoryHealth(world);
    const directoryNouns = { Regions: 'region', Locations: 'location', Map: 'location', Travel: 'connection', People: 'person', 'Living world': 'person', Households: 'person', Items: 'item', Groups: 'group' };
    directoryHealth.issues.forEach((issue, index) => add({
        id: `directory_gap_${index}_${issue.area.toLowerCase().replace(/\W+/g, '_')}`,
        type: 'report_directory_gap',
        severity: issue.count > 20 ? 'warning' : 'suggestion',
        title: `${issue.count} ${directoryNouns[issue.area] || 'directory record'}${issue.count === 1 ? '' : 's'} need enrichment`,
        detail: `${issue.detail}. Run the ${issue.pass} pass to propose missing details, then review them before applying.`
    }));

    return findings;
}

function applyCalibrationFinding(world, finding) {
    if (!world || !finding) return false;
    const locations = Array.isArray(world.locations) ? world.locations : [];
    switch (finding.type) {
        case 'remove_missing_awareness_ref': {
            const place = [...(world.regions || []), ...locations].find(item => item.id === finding.patch.placeId);
            const bucket = place?.placeAwareness?.[finding.patch.bucket];
            if (!bucket || !Object.prototype.hasOwnProperty.call(bucket, finding.patch.id)) return false;
            const exists = finding.patch.bucket === 'npcs'
                ? (world.entities || []).some(item => item.type !== 'item' && item.id === finding.patch.id)
                : (world.factions || []).some(item => item.id === finding.patch.id);
            if (exists) return false;
            delete bucket[finding.patch.id];
            return true;
        }
        case 'set_place_awareness': {
            const place = [...(world.regions || []), ...locations].find(item => item.id === finding.patch.placeId);
            const npc = (world.entities || []).find(item => item.type === 'npc' && item.id === finding.patch.npcId);
            if (!place || !npc || finding.patch.decision !== 'know'
                || place.placeAwareness?.npcs?.[npc.id] === 'know') return false;
            place.placeAwareness = place.placeAwareness && typeof place.placeAwareness === 'object'
                ? place.placeAwareness : { includeChildren: false, npcs: {}, factions: {} };
            place.placeAwareness.npcs = place.placeAwareness.npcs && typeof place.placeAwareness.npcs === 'object'
                ? place.placeAwareness.npcs : {};
            place.placeAwareness.npcs[npc.id] = finding.patch.decision;
            return true;
        }
        case 'set_start_location':
            world.startLocationId = finding.patch.startLocationId;
            return true;
        case 'raise_context_size':
            world.contextSize = finding.patch.contextSize;
            return true;
        case 'add_reciprocal_exit': {
            const target = locations.find(l => l.id === finding.patch.locationId);
            if (!target) return false;
            target.exits = Array.isArray(target.exits) ? target.exits : [];
            const already = target.exits.some(exit =>
                String((0, ports.getExitTargetName)(exit) || '').trim().toLowerCase()
                === String((0, ports.getExitTargetName)(finding.patch.exitText) || '').trim().toLowerCase());
            if (already) return false;
            target.exits.push({ text: finding.patch.exitText, travelTime: finding.patch.travelTime || 0, isOneWay: false });
            return true;
        }
        case 'set_map_type': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            if (!location || location.mapType) return false;   // never overwrite an authored role
            location.mapType = finding.patch.mapType;
            return true;
        }
        case 'set_containment': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            if (!location || location.parentLocationId) return false;
            if (location.id === finding.patch.parentLocationId) return false;
            // Refuse to build a containment loop: a place cannot end up inside
            // something that is already inside it.
            const seen = new Set([location.id]);
            let cursor = locations.find(l => l.id === finding.patch.parentLocationId);
            while (cursor) {
                if (seen.has(cursor.id)) return false;
                seen.add(cursor.id);
                const ref = String(cursor.parentLocationId || cursor.region || '').trim().toLowerCase();
                cursor = ref
                    ? locations.find(l => String(l.id).toLowerCase() === ref
                        || String(l.name || '').trim().toLowerCase() === ref)
                    : null;
            }
            location.parentLocationId = finding.patch.parentLocationId;
            return true;
        }
        case 'set_floor': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            if (!location || location.mapFloor) return false;
            location.mapFloor = finding.patch.mapFloor;
            return true;
        }
        case 'connect_location': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            const target = locations.find(l => l.id === finding.patch.targetId);
            if (!location || !target) return false;
            location.exits = Array.isArray(location.exits) ? location.exits : [];
            target.exits = Array.isArray(target.exits) ? target.exits : [];
            const links = (from, toName) => from.exits.some(exit =>
                String((0, ports.getExitTargetName)(exit) || '').trim().toLowerCase() === String(toName).trim().toLowerCase());
            let changed = false;
            if (!links(location, target.name)) {
                location.exits.push({ text: `to ${target.name}`, travelTime: 0, isOneWay: false });
                changed = true;
            }
            // Connect both ways, or we would simply create a new one-way trap.
            if (!links(target, location.name)) {
                target.exits.push({ text: `to ${location.name}`, travelTime: 0, isOneWay: false });
                changed = true;
            }
            return changed;
        }
        case 'set_travel_time': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            const exits = location && Array.isArray(location.exits) ? location.exits : null;
            const exit = exits ? exits[finding.patch.exitIndex] : null;
            if (!exit) return false;
            if (typeof exit === 'object' && exit.travelTime) return false;   // already stated
            exits[finding.patch.exitIndex] = typeof exit === 'string'
                ? { text: exit, travelTime: finding.patch.minutes, isOneWay: false }
                : { ...exit, travelTime: finding.patch.minutes };
            return true;
        }
        case 'set_exit_lock_state': {
            const location = locations.find(item => item.id === finding.patch.locationId);
            const exit = location?.exits?.[finding.patch.exitIndex];
            if (!exit || !['locked', 'unlocked'].includes(finding.patch.lockState)
                || exit?.requiredItem || exit?.allowCheckUnlock
                || ['locked', 'unlocked'].includes(exit?.lockState)) return false;
            location.exits[finding.patch.exitIndex] = typeof exit === 'string'
                ? { text: exit, lockState: finding.patch.lockState }
                : { ...exit, lockState: finding.patch.lockState };
            return true;
        }
        case 'set_entity_location':
        case 'set_entity_home': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity) return false;
            const field = finding.type === 'set_entity_home' ? 'homeLocation' : 'startLocation';
            if (entity[field]) return false;              // the author already placed them
            entity[field] = finding.patch.locationId;
            return true;
        }
        case 'set_persona': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || String(entity.persona || '').trim()) return false;
            entity.persona = finding.patch.persona;
            return true;
        }
        case 'set_entity_tags': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || (entity.tags || []).length) return false;
            entity.tags = [...new Set((finding.patch.tags || []).map(tag => String(tag).trim()).filter(Boolean))].slice(0, 30);
            return entity.tags.length > 0;
        }
        case 'set_entity_depth': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || !ports.WORLD_DIRECTORY_DEPTHS.includes(finding.patch.simulationDepth)) return false;
            const legacyDefault = !entity.simulationDepth
                || (entity.simulationDepth === 'background' && !entity.isMajor);
            if (!legacyDefault) return false;
            entity.simulationDepth = finding.patch.simulationDepth;
            entity.isMajor = entity.simulationDepth === 'core';
            return true;
        }
        case 'set_entity_group': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || !finding.patch.name) return false;
            if (!Array.isArray(world.groups)) world.groups = [];
            const name = String(finding.patch.name).trim().slice(0, 120);
            let group = world.groups.find(item => String(item.name || '').trim().toLowerCase() === name.toLowerCase());
            if (!group) {
                const base = `grp_${(0, ports.worldDirectorySlug)(name, 'group')}`;
                let id = base;
                let suffix = 2;
                while (world.groups.some(item => item.id === id)) id = `${base}_${suffix++}`;
                group = {
                    id, name,
                    type: ['household', 'family', 'organization', 'crew', 'other'].includes(finding.patch.groupType)
                        ? finding.patch.groupType : 'other',
                    description: String(finding.patch.description || '').trim().slice(0, 1200),
                    homeLocationId: (0, ports.getLocationRef)(world, finding.patch.homeLocationId)?.id || '',
                    tags: [...new Set((finding.patch.tags || []).map(String).map(tag => tag.trim()).filter(Boolean))].slice(0, 30)
                };
                world.groups.push(group);
            }
            entity.groupIds = Array.isArray(entity.groupIds) ? entity.groupIds : [];
            if (entity.groupIds.includes(group.id)) return false;
            entity.groupIds.push(group.id);
            if (group.type === 'household' && !entity.householdId) entity.householdId = group.id;
            return true;
        }
        case 'set_location_tags': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            if (!location || (location.tags || []).length) return false;
            location.tags = [...new Set((finding.patch.tags || []).map(String).map(tag => tag.trim()).filter(Boolean))].slice(0, 30);
            return location.tags.length > 0;
        }
        case 'set_location_description': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            if (!location || String(location.description || '').trim()) return false;
            location.description = String(finding.patch.description || '').trim().slice(0, 4000);
            return Boolean(location.description);
        }
        case 'set_region_description': {
            const region = (world.regions || []).find(item => item.id === finding.patch.regionId);
            if (!region || String(region.description || '').trim()) return false;
            region.description = String(finding.patch.description || '').trim().slice(0, 4000);
            return Boolean(region.description);
        }
        case 'set_location_region': {
            const location = locations.find(l => l.id === finding.patch.locationId);
            if (!location || location.regionId || !finding.patch.name) return false;
            if (!Array.isArray(world.regions)) world.regions = [];
            const name = String(finding.patch.name).trim().slice(0, 120);
            let region = world.regions.find(item => item.id === finding.patch.regionId
                || String(item.name || '').trim().toLowerCase() === name.toLowerCase());
            if (!region) {
                const base = `reg_${(0, ports.worldDirectorySlug)(name, 'region')}`;
                let id = base;
                let suffix = 2;
                while (world.regions.some(item => item.id === id)) id = `${base}_${suffix++}`;
                region = { id, name, description: '', tags: [] };
                world.regions.push(region);
            }
            location.regionId = region.id;
            location.region = region.name;
            return true;
        }
        case 'set_item_description': {
            const item = (world.entities || []).find(e => e.id === finding.patch.entityId && e.type === 'item');
            if (!item || String(item.description || '').trim()) return false;
            item.description = String(finding.patch.description || '').trim().slice(0, 4000);
            return Boolean(item.description);
        }
        case 'set_schedule': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || (entity.schedule || []).length) return false;
            entity.schedule = (0, ports.safeJsonClone)(finding.patch.schedule);
            return true;
        }
        case 'set_agenda': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || String(entity.goal || '').trim()) return false;
            entity.goal = finding.patch.goal;
            if (finding.patch.beats?.length) entity.goalSteps = [...finding.patch.beats];
            if (finding.patch.pool?.length && !entity.goalPool?.length) entity.goalPool = [...finding.patch.pool];
            if (finding.patch.autonomy) entity.goalAutonomy = finding.patch.autonomy;
            if (finding.patch.difficulty != null) entity.goalDifficulty = finding.patch.difficulty;
            return true;
        }
        case 'set_beats': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || (entity.goalSteps || []).length) return false;
            entity.goalSteps = [...finding.patch.beats];
            if (finding.patch.pool?.length && !(entity.goalPool || []).length) {
                entity.goalPool = [...finding.patch.pool];
            }
            return true;
        }
        case 'set_relationship': {
            const entities = world.entities || [];
            const { a, b, label, score, reason } = finding.patch;
            if (!entities.some(e => e.id === a) || !entities.some(e => e.id === b)) return false;
            if (!Array.isArray(world.relationships)) world.relationships = [];
            const key = (0, ports.relationshipKey)(a, b);
            // The author's standing for a pair is never overwritten.
            if (world.relationships.some(rel => (0, ports.relationshipKey)(rel.a, rel.b) === key)) return false;
            world.relationships.push({ a, b, label, score, reason });
            return true;
        }
        case 'add_faction': {
            if (!Array.isArray(world.factions)) world.factions = [];
            const { id, name } = finding.patch;
            if (world.factions.some(faction => faction.id === id
                || String(faction.name || '').trim().toLowerCase() === name.trim().toLowerCase())) {
                return false;
            }
            world.factions.push((0, ports.normalizeWorldFaction)(finding.patch, world.factions.length));
            return true;
        }
        case 'set_faction_membership': {
            const entity = (world.entities || []).find(e => e.id === finding.patch.entityId);
            if (!entity || entity.factionId) return false;
            // The faction may have been proposed alongside this and declined.
            if (!(world.factions || []).some(faction => faction.id === finding.patch.factionId)) return false;
            entity.factionId = finding.patch.factionId;
            return true;
        }
        default:
            return false;   // informational findings carry no automatic repair
    }
}

function structuredCapabilityBand(model) {
    let band = 0;
    if (model.maxOutput >= 16000) band += 2;
    else if (model.maxOutput >= 8000) band += 1;
    if (model.context >= 128000) band += 1;
    // Free and near-free models are the small ones. Still offered — just not
    // recommended ahead of something that will finish the work.
    if (model.price >= 0.05) band += 1;
    if (model.price >= 0.20) band += 1;
    return band;
}

function structuredModelPricePerMillion(model) {
    const prompt = parseFloat(model?.pricing?.prompt);
    const completion = parseFloat(model?.pricing?.completion);
    if (!Number.isFinite(prompt) || !Number.isFinite(completion)) return null;
    // Structured passes read a lot and write a little, so weight accordingly.
    return ((prompt * 3 + completion) / 4) * 1_000_000;
}

function rankStructuredModels(models, limit = 12) {
    return (Array.isArray(models) ? models : [])
        .map(model => {
            const params = Array.isArray(model?.supported_parameters) ? model.supported_parameters : [];
            const outputs = model?.architecture?.output_modalities;
            const price = structuredModelPricePerMillion(model);
            return {
                id: typeof model?.id === 'string' ? model.id : '',
                name: model?.name || model?.id || '',
                context: Number(model?.context_length) || 0,
                // What a pass can actually WRITE, which is the ceiling that was
                // silently truncating replies — not the context window.
                maxOutput: Number(model?.top_provider?.max_completion_tokens) || 0,
                price,
                created: Number(model?.created) || 0,
                expirationDate: String(model?.expiration_date || ''),
                json: ports.STRUCTURED_PARAM_FLAGS.some(flag => params.includes(flag)),
                reasoning: ports.REASONING_PARAM_FLAGS.some(flag => params.includes(flag)),
                // Sorting by price alone put two music-generation models at the
                // top: they are cheap and report response_format, but a model
                // that answers in audio cannot return a calibration object.
                textOnly: Array.isArray(outputs)
                    ? outputs.length === 1 && outputs[0] === 'text'
                    : true,                    // no modality reported: assume text
                free: price === 0
            };
        })
        // Batch-only slugs are not suitable for this synchronous, resumable UI.
        .filter(model => model.id && !/:batch$/i.test(model.id) && model.json && model.textOnly
            && model.context >= 32000          // a world digest has to fit
            // The reply has to fit too. A model that can only write 4k tokens
            // will truncate a batch however cheap it is — this is the exact
            // ceiling that was failing, so it is now a hard requirement.
            && (model.maxOutput === 0 || model.maxOutput >= ports.STRUCTURED_MIN_OUTPUT_TOKENS)
            && model.price != null
            && (!model.expirationDate || Date.parse(model.expirationDate) > Date.now()))
        // Cheapest first was the wrong order: it put 4-billion-parameter models
        // at the top, and small models are exactly the ones that lose the
        // thread of a long structured answer. Sort by capability band first,
        // then by price inside the band, so the default is something that can
        // actually finish the job.
        .sort((left, right) =>
            structuredCapabilityBand(right) - structuredCapabilityBand(left)
            || right.created - left.created
            || left.price - right.price)
        .slice(0, limit)
        .map(model => {
            const price = model.free
                ? 'free'
                : '$' + (model.price < 1 ? model.price.toFixed(3) : model.price.toFixed(2)) + '/M';
            const out = model.maxOutput ? `${Math.round(model.maxOutput / 1000)}k out` : 'output unstated';
            const added = model.created ? ` · added ${new Date(model.created * 1000).getFullYear()}` : '';
            return { ...model, note: `${price} · ${Math.round(model.context / 1000)}k ctx · ${out}${added}${model.reasoning ? ' · reasoning-capable' : ''}` };
        });
}

function structuredModelFor(world) {
    const chosen = String(ports.state.globalSettings?.structuredModel || '').trim();
    if (chosen) return chosen;
    const agent = world ? (0, ports.normalizeWorldAgentConfig)(world).model : '';
    return agent || world?.model || ports.state.globalSettings.defaultModel;
}

async function generateAgendaBeats(entity, button) {
    const world = ports.state.editingWorld;
    if (!world || !entity) return;
    if (!(0, ports.hasApiCredentials)()) return (0, ports.showToast)('API Key missing (Settings).', 'error');
    if (!String(entity.goal || '').trim()) {
        return (0, ports.showToast)('Give them an agenda first — the beats are the steps toward it.', 'info');
    }
    const original = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = '⏳'; }
    try {
        const { response, data: beatPayload } = await HordeWorldModelClient.json({
            url: (0, ports.apiBase)() + '/chat/completions',
            init: { method: 'POST', headers: { 'Content-Type': 'application/json', ...(0, ports.authHeaders)(), ...(0, ports.attributionHeaders)() } },
            body: {
                model: structuredModelFor(world),
                max_tokens: 1200,
                response_format: { type: 'json_object' },
                messages: [
                    { role: 'system', content: `You write the concrete steps a character takes toward a private goal, for a roleplay world engine.

Return 4 or 5 beats in order, escalating. Each is ONE specific observable action, written in past tense, as a bystander would report it — "asked the mason about the old seal", "was seen carrying a lantern down to the cellar long after closing". Never vague ("made progress", "worked on her plan"), never internal ("decided to"), never a whole scene.

Also suggest one follow-up aim they would take up once this one resolves.

Reply with only this JSON: {"beats":["...","..."],"next_goal":"..."}` },
                    { role: 'user', content: `WORLD: ${world.name}\n${world.description ? `PREMISE: ${String(world.description).slice(0, 300)}\n` : ''}CHARACTER: ${entity.name}\n${entity.description ? `ABOUT: ${String(entity.description).slice(0, 600)}\n` : ''}${entity.persona ? `MANNER: ${String(entity.persona).slice(0, 600)}\n` : ''}THEIR GOAL: ${entity.goal}\n\nWrite their beats.` }
                ]
            }
        });
        if (!response.ok) {
            throw new Error(beatPayload?.error?.message || response.statusText);
        }
        const message = beatPayload?.choices?.[0]?.message || {};
        let text = message.content || '';
        if (Array.isArray(text)) text = text.map(part => part?.text || '').join(' ');
        if (!String(text).trim() && message.reasoning) text = String(message.reasoning);
        text = String(text).replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, ' ');

        let parsed = null;
        for (let start = text.indexOf('{'); start >= 0 && !parsed; start = text.indexOf('{', start + 1)) {
            const end = text.indexOf('}', start);
            if (end < 0) break;
            try {
                const candidate = JSON.parse(text.slice(start, text.lastIndexOf('}') + 1));
                if (Array.isArray(candidate?.beats)) parsed = candidate;
            } catch (error) { /* keep scanning */ }
        }
        if (!parsed) throw new Error('The model did not return beats. Try a smaller, non-reasoning model above.');

        const beats = parsed.beats.map(beat => String(beat || '').trim()).filter(Boolean).slice(0, 20);
        if (!beats.length) throw new Error('The model returned no usable beats.');
        entity.goalSteps = beats;
        const next = String(parsed.next_goal || '').trim();
        if (next && !(entity.goalPool || []).length) entity.goalPool = [next.slice(0, 240)];
        (0, ports.renderWorldEntities)();
        (0, ports.showToast)(`${beats.length} beats written for ${entity.name} — edit freely, then Save World.`, 'success');
    } catch (error) {
        console.error('Beat generation failed', error);
        (0, ports.showToast)(error.message || 'Could not write beats.', 'error');
    } finally {
        if (button) { button.disabled = false; button.textContent = original || '✨ Generate'; }
    }
}

function calibrationPairCandidates(world) {
    const npcs = (world?.entities || []).filter(entity => entity?.type === 'npc' && entity.id);
    const nameOf = entity => String(entity.name || '').trim();
    const scored = new Map();
    const consider = (a, b, weight, why) => {
        if (a.id === b.id) return;
        const key = (0, ports.relationshipKey)(a.id, b.id);
        const existing = scored.get(key);
        if (existing) {
            existing.weight += weight;
            if (!existing.reasons.includes(why)) existing.reasons.push(why);
            return;
        }
        scored.set(key, { a, b, weight, reasons: [why] });
    };

    // Named in each other's text — the strongest signal a world can give.
    npcs.forEach(entity => {
        const haystack = `${entity.description || ''} ${entity.persona || ''} ${entity.goal || ''}`.toLowerCase();
        if (!haystack.trim()) return;
        npcs.forEach(other => {
            const name = nameOf(other).toLowerCase();
            if (!name || other.id === entity.id || name.length < 3) return;
            if (haystack.includes(name)) consider(entity, other, 100, 'named in their description');
        });
    });

    // Under one roof: households, families, the people a life is actually lived with.
    const byHome = new Map();
    npcs.forEach(entity => {
        const home = String(entity.homeLocation || '').trim().toLowerCase();
        if (!home) return;
        if (!byHome.has(home)) byHome.set(home, []);
        byHome.get(home).push(entity);
    });
    byHome.forEach(group => {
        if (group.length > 8) return;         // a barracks is not a household
        group.forEach((a, i) => group.slice(i + 1).forEach(b => consider(a, b, 60, 'share a home')));
    });

    // Sworn to the same power.
    const byFaction = new Map();
    npcs.forEach(entity => {
        const faction = String(entity.factionId || '').trim();
        if (!faction) return;
        if (!byFaction.has(faction)) byFaction.set(faction, []);
        byFaction.get(faction).push(entity);
    });
    byFaction.forEach(group => {
        if (group.length > 8) return;
        group.forEach((a, i) => group.slice(i + 1).forEach(b => consider(a, b, 40, 'serve the same faction')));
    });

    // Standing in the same place when play begins.
    const byStart = new Map();
    npcs.forEach(entity => {
        const start = String(entity.startLocation || '').trim().toLowerCase();
        if (!start) return;
        if (!byStart.has(start)) byStart.set(start, []);
        byStart.get(start).push(entity);
    });
    byStart.forEach(group => {
        if (group.length > 8) return;
        group.forEach((a, i) => group.slice(i + 1).forEach(b => consider(a, b, 30, 'begin play together')));
    });

    // The cast the player will actually deal with.
    const majors = npcs.filter(entity => entity.isMajor);
    majors.forEach((a, i) => majors.slice(i + 1).forEach(b => consider(a, b, 20, 'both central to the story')));

    // A hand-written world often states none of the above — no homes, no
    // factions, nobody flagged major — and would then get no proposals at all,
    // which is the opposite of the point. When the cast is small enough that
    // every pair fits inside the cap anyway, ask about all of them; the O(n²)
    // concern only bites on a large cast, and a large cast has the signals.
    if (npcs.length <= ports.SOCIETY_SMALL_CAST) {
        npcs.forEach((a, i) => npcs.slice(i + 1).forEach(b =>
            consider(a, b, 5, 'both live in this world')));
    }

    // Anything the world already states is not worth a question.
    const stated = new Set((0, ports.readWorldRelationships)(world).map(relation => (0, ports.relationshipKey)(relation.a, relation.b)));
    return [...scored.entries()]
        .filter(([key]) => !stated.has(key))
        .sort((left, right) => right[1].weight - left[1].weight)
        .slice(0, ports.SOCIETY_PAIR_CAP)
        .map(([, pair]) => pair);
}

function calibrationWorkUnits(world, pass) {
    if (pass === 'structure') return (world?.locations || []).slice();
    if (pass === 'people') return (world?.entities || []).filter(entity => entity?.type === 'npc');
    if (pass === 'items') return (world?.entities || []).filter(entity => entity?.type === 'item');
    if (pass === 'society') {
        // Pairs and unaffiliated people share the pass so each call carries
        // a bounded slice of the work. Whoever has no faction is a unit too: they
        // were previously listed in full in EVERY batch, which asked the same
        // question six times over and paid for six sets of duplicate answers.
        const pairs = calibrationPairCandidates(world);
        const unaffiliated = (world?.entities || [])
            .filter(entity => entity?.type === 'npc' && !entity.factionId);
        return [...pairs.map(pair => ({ kind: 'pair', pair })),
                ...unaffiliated.map(entity => ({ kind: 'member', entity }))];
    }
    return [];
}

function calibrationBatches(world, pass) {
    const units = calibrationWorkUnits(world, pass);
    const size = ports.CALIBRATION_BATCH_SIZES[pass] || 20;
    const batches = [];
    for (let index = 0; index < units.length; index += size) {
        batches.push(units.slice(index, index + size));
    }
    return batches;
}

function calibrationSocietyDigest(world, batch) {
    const about = entity => String(entity.description || entity.persona || '')
        .replace(/\s+/g, ' ').slice(0, 160);
    const units = batch || calibrationWorkUnits(world, 'society');
    const pairs = units.filter(unit => unit.kind === 'pair').map((unit, index) => {
        const pair = unit.pair;
        return `${index + 1}. [${pair.a.id}] "${pair.a.name}" ↔ [${pair.b.id}] "${pair.b.name}" (${pair.reasons.join(', ')})
   ${pair.a.name}: ${about(pair.a) || 'nothing written'}
   ${pair.b.name}: ${about(pair.b) || 'nothing written'}`;
    }).join('\n');

    const factions = (world.factions || []).length
        ? (world.factions || []).map(faction =>
            `- [${faction.id}] "${faction.name}"${faction.goal ? ` — seeks ${faction.goal}` : ''}`).join('\n')
        : '(none — propose any the fiction clearly implies)';

    // Only the people this batch is responsible for. Sending the whole roster
    // every time is what produced the same proposal over and over.
    const unaffiliated = units.filter(unit => unit.kind === 'member').map(unit => {
        const entity = unit.entity;
        return `- [${entity.id}] "${entity.name}"${entity.description ? ` — ${String(entity.description).replace(/\s+/g, ' ').slice(0, 120)}` : ''}`;
    }).join('\n');

    return { pairs, factions, unaffiliated };
}

function calibrationLocationDigest(world, batch) {
    return (batch || world.locations || []).map(location => {
        const exits = (location.exits || []).map(exit => {
            const target = (0, ports.getExitTargetName)(exit);
            const minutes = (exit && typeof exit === 'object' && exit.travelTime) || 0;
            return `${target}${minutes ? ` (${minutes}m)` : ' (no travel time)'}`;
        }).join('; ') || 'none';
        const bits = [`- [${location.id}] "${location.name}"`];
        if (location.mapType) bits.push(`role=${location.mapType}`);
        if (location.parentLocationId || location.region) bits.push(`inside=${location.parentLocationId || location.region}`);
        if (location.mapFloor) bits.push(`floor=${location.mapFloor}`);
        bits.push(`exits: ${exits}`);
        const description = String(location.description || '').replace(/\s+/g, ' ').slice(0, 220);
        if (description) bits.push(`— ${description}`);
        return bits.join(' | ');
    }).join('\n');
}

function calibrationScheduleRouteGaps(world, batch) {
    const locations = Array.isArray(world?.locations) ? world.locations : [];
    const byKey = new Map();
    locations.forEach(location => {
        byKey.set(String(location.id || '').toLowerCase(), location);
        if (location.name) byKey.set(String(location.name).trim().toLowerCase(), location);
    });
    const included = new Set((batch || locations).map(location => location.id));
    const seen = new Set();
    const gaps = [];
    (world?.entities || []).filter(entity => entity?.type === 'npc').forEach(entity => {
        const stops = [entity.startLocation || entity.homeLocation,
            ...(Array.isArray(entity.schedule) ? entity.schedule.map(block => block?.locationId || block?.location) : [])]
            .map(ref => byKey.get(String(ref || '').trim().toLowerCase())?.id).filter(Boolean);
        for (let index = 1; index < stops.length; index++) {
            const fromId = stops[index - 1], toId = stops[index];
            if (fromId === toId || (!included.has(fromId) && !included.has(toId))) continue;
            // Report only missing physical topology. A mapped route blocked by
            // permission, knowledge or a locked door must be fixed at that
            // rule, not hidden by inventing a second route.
            if ((0, ports.findWorldTravelPath)(world, fromId, toId, { ignoreRequirements: true })?.length) continue;
            const key = `${fromId}>${toId}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const from = byKey.get(fromId.toLowerCase()), to = byKey.get(toId.toLowerCase());
            if (from && to) gaps.push({ from, to, npc: entity.name || entity.id });
        }
    });
    return gaps;
}

function calibrationPeopleDigest(world, batch) {
    const npcs = batch || (world.entities || []).filter(entity => entity.type === 'npc');
    return npcs.map(entity => {
        const has = [];
        if (entity.startLocation) has.push(`starts=${entity.startLocation}`);
        if (entity.homeLocation) has.push(`home=${entity.homeLocation}`);
        if (entity.persona) has.push('persona=written');
        if ((entity.schedule || []).length) has.push(`schedule=${entity.schedule.length} blocks`);
        if (entity.goal) has.push('agenda=written');
        if ((entity.goalSteps || []).length) has.push(`beats=${entity.goalSteps.length}`);
        if ((entity.groupIds || []).length) has.push(`groups=${entity.groupIds.join(',')}`);
        if ((entity.tags || []).length) has.push(`tags=${entity.tags.join(',')}`);
        const bits = [`- [${entity.id}] "${entity.name}" | depth=${entity.simulationDepth || (entity.isMajor ? 'core' : 'unset')}`];
        bits.push(has.length ? `already has: ${has.join(', ')}` : 'has nothing set');
        const about = String(entity.description || '').replace(/\s+/g, ' ').slice(0, 300);
        if (about) bits.push(`— ${about}`);
        return bits.join(' | ');
    }).join('\n');
}

function calibrationItemDigest(world, batch) {
    return (batch || (world.entities || []).filter(entity => entity.type === 'item')).map(item => {
        const has = [];
        if (item.description) has.push('description=written');
        if (item.startLocation) has.push(`placed=${item.startLocation}`);
        if ((item.tags || []).length) has.push(`tags=${item.tags.join(',')}`);
        return `- [${item.id}] "${item.name}" | ${has.length ? `already has: ${has.join(', ')}` : 'has nothing set'}`;
    }).join('\n');
}

function buildCalibrationPrompt(world, pass, batch) {
    if (pass === 'society') {
        const { pairs, factions, unaffiliated } = calibrationSocietyDigest(world, batch);
        if (!pairs && !unaffiliated) return '';
        // Only ask for the work this batch actually carries. Asking every
        // section every time is what made six calls answer the same question
        // about factions six times over.
        const sections = [];
        if (pairs) sections.push(`1. RELATIONSHIPS. For each numbered pair, judge their standing from what is written about them. Give:
   - label: what they are to each other in the world's own words — "wife", "estranged brother", "rival", "old debt", "mentor". Never "acquaintance" for people who share a home or a history; a marriage is a marriage and a feud is a feud.
   - score: -100 (would see them dead) to 100 (would die for them). Family and love sit high, rivalry low, indifference near zero. A bond can be close AND bitter — score how they FEEL, and let the label carry the rest.
   - reason: one short clause naming what the standing rests on.
   Skip any pair the text gives you no basis for. A guess is worse than a gap.`);
        if (unaffiliated) sections.push(`3. FACTIONS AND WHO SERVES THEM. For each character listed under CHARACTERS BELONGING TO NOBODY, decide whether they plainly serve one of the powers above, and say so with a membership. An innkeeper, a hedge-witch or a farmer usually serves nobody — leave them out rather than forcing everyone into a box.
   Where the fiction clearly implies an organised power that is NOT already listed — a guild those characters belong to, a watch, an order, a cartel — propose it too: name, one-line goal, influence 0-100, reputation -100..100. You may then give it members by name. Propose none if the world does not call for them; an invented faction is worse than no faction.`);
        return `You are settling the society of a roleplay world before play begins: who stands in what relation to whom and which powers exist.

${sections.join('\n\n')}

OUTPUT FORMAT — this is strict:
Your entire reply is one JSON object and nothing else. The first character you write must be {. Do not restate the task or reason in the open; put justification in each item's own field.

{"relationships":[{"a":"<id>","b":"<id>","label":"<text>","score":<int>,"reason":"<short>"}],
 "factions":[{"name":"<text>","goal":"<text>","influence":<int>,"reputation":<int>,"why":"<short>"}],
 "memberships":[{"entity":"<id>","faction":"<faction id or the name of one you proposed>","why":"<short>"}]}

Omit any array you are not using. Never use an id that is not listed above.

WORLD: ${world.name}
${world.description ? `PREMISE: ${String(world.description).slice(0, 400)}\n` : ''}
EXISTING FACTIONS:
${factions}
${pairs ? `\nPAIRS TO JUDGE:\n${pairs}` : ''}${unaffiliated ? `\nCHARACTERS BELONGING TO NOBODY:\n${unaffiliated}` : ''}`;
    }
    if (pass === 'people') {
        const places = (world.locations || [])
            .map(location => `- [${location.id}] "${location.name}"${location.description ? ` — ${String(location.description).replace(/\s+/g, ' ').slice(0, 120)}` : ''}`)
            .join('\n');
        return `You are settling the cast of a roleplay world into it, so its engine can run them when the player is not watching.

For each character, supply ONLY what is missing — anything listed under "already has" is the author's and must not be replaced:
- start: the location id where they are when play begins
- home: the location id they belong to and return to (often the same)
- persona: how they speak, behave and carry themselves. Give every person one: 2-3 sentences for core/recurring cast, one sharp sentence for background cast. Second person absent.
- depth: background | recurring | core — how much simulation/context attention they deserve
- tags: 2-6 short search terms that describe role, occupation, temperament or story function
- group: where the fiction clearly implies a reusable household, family, organization or crew, give {name,type,description,tags}. Omit it for genuinely unaffiliated people.
- schedule: 2-5 blocks of {time "HH:MM" (24h), location id, short activity}. A believable day, in order, using places that exist.
- goal: one private aim they pursue off-screen, drawn from who they are
- beats: 4-5 concrete steps toward it, in order, each ONE observable past-tense action a bystander could report ("asked the mason about the old seal", "was seen carrying a lantern down to the cellar"). Never vague, never internal.
- next_goals: one or two aims they would take up after that one resolves
- autonomy: paused | low | medium | high — how hard they push
- difficulty: 0-100, higher is slower going

Draw everything from the description you are given. Do not invent a different character. Do not use any location id that is not listed.

OUTPUT FORMAT — this is strict:
Your entire reply is one JSON object and nothing else. The first character you write must be {. Do not restate the task or reason in the open; put justification in each item's "why" field.

{"people":[{"id":"<id>","start":"<loc id>","home":"<loc id>","persona":"<text>","depth":"recurring","tags":["<tag>"],"group":{"name":"<text>","type":"household|family|organization|crew|other","description":"<short>","tags":["<tag>"]},"schedule":[{"time":"HH:MM","location":"<loc id>","activity":"<short>"}],"goal":"<text>","beats":["<text>"],"next_goals":["<text>"],"autonomy":"medium","difficulty":50,"why":"<short>"}]}

Omit any field you have no opinion on.

WORLD: ${world.name}
${world.description ? `PREMISE: ${String(world.description).slice(0, 400)}\n` : ''}
PLACES:
${places}

CHARACTERS:
${calibrationPeopleDigest(world, batch)}`;
    }
    if (pass === 'items') {
        const places = (world.locations || [])
            .map(location => `- [${location.id}] "${location.name}"`)
            .join('\n');
        return `You are enriching the object directory of a roleplay world. Items are objects, not people: do not give them personas, schedules, homes, emotions or relationships.

For every listed item, supply ONLY what is missing:
- description: one concrete player-facing sentence explaining what it looks like and why it matters
- location: the id of the place where it begins, but only when the fiction supports a placement
- tags: 2-6 short search terms covering kind, use, owner or story relevance

OUTPUT FORMAT — strict JSON only. The first character must be {.
{"items":[{"id":"<id>","description":"<text>","location":"<loc id>","tags":["<tag>"],"why":"<short>"}]}

Omit fields the world already has or that the fiction cannot support. Never invent an item or location id.

WORLD: ${world.name}
${world.description ? `PREMISE: ${String(world.description).slice(0, 400)}\n` : ''}
PLACES:
${places}

ITEMS:
${calibrationItemDigest(world, batch)}`;
    }
    if (pass !== 'structure') return '';
    return `You are laying out the map of a roleplay world so its engine can run it.

For each location decide, ONLY where the world has not already said:
- description: one concise player-facing sentence for a blank location
- region: an existing region id, or a short reusable region name when none exists
- role: one of region, route, building, outdoor, room, area
- inside: the id of the place that physically contains it (a bathroom is inside a house; a house is not inside anything). Omit for top-level places.
- floor: a storey number when a building has more than one ("2", "-1" for a cellar). Omit otherwise.
- connect_to: for a disconnected place or a listed NPC schedule pair with no physical path, the id of a plausible existing location it should connect to, judged from the fiction and route index below. Propose a new connection only when the supplied descriptions support that physical route. Never invent a connection to work around a locked door, unknown area or denied access.
- tags: 2-6 short search terms for the place, its function and atmosphere

For each listed region with no description, also supply one concise description in regions[]. Do not rewrite an existing region description.

Also estimate walking time in whole minutes for each connection that has none. Be realistic and modest: a door between two rooms of one house is 0-1 minutes; crossing a village 5-15; travelling between settlements 30-240. Never propose a time for a connection that already has one.

OUTPUT FORMAT — this is strict:
Your entire reply is one JSON object and nothing else. The first character you write must be {. Do not restate the task, do not reason in the open, do not add commentary before or after. If you want to justify a decision, put it in that item's "why" field — that is what it is for.

{"locations":[{"id":"<id>","description":"<text>","region":"<region id or name>","role":"<role>","inside":"<id or omit>","floor":"<string or omit>","connect_to":"<id or omit>","tags":["<tag>"],"why":"<short>"}],
 "regions":[{"id":"<existing region id>","description":"<text>"}],
 "travel":[{"from":"<id>","to":"<id>","minutes":<integer>}]}

Omit any array you are not using, and omit any field you have no opinion on. Never invent locations that are not listed.

WORLD: ${world.name}
${world.description ? `PREMISE: ${String(world.description).slice(0, 400)}\n` : ''}
LOCATIONS:
${calibrationLocationDigest(world, batch)}

CURRENT ROUTE INDEX (exact IDs; containment edges also count as routes):
${(world.locations || []).map(location => `[${location.id}] -> ${(location.exits || []).map(exit => {
        const targetName = String((0, ports.getExitTargetName)(exit) || '').trim().toLowerCase();
        const target = (world.locations || []).find(item => item.id === targetName
            || String(item.name || '').trim().toLowerCase() === targetName);
        return target?.id || '';
    }).filter(Boolean).join(',') || '-'}${location.parentLocationId ? `; inside=${location.parentLocationId}` : ''}`).join('\n')}

NPC SCHEDULE ROUTE GAPS (physical topology only; do not change access, place knowledge or lock rules):
${calibrationScheduleRouteGaps(world, batch).map(gap => `- ${gap.npc}: [${gap.from.id}] ${gap.from.name} → [${gap.to.id}] ${gap.to.name}`).join('\n') || '(none in this batch)'}

EXISTING REGIONS:
 ${(world.regions || []).length ? world.regions.map(region => `- [${region.id}] "${region.name}"${region.description ? ` — already described: ${String(region.description).replace(/\s+/g, ' ').slice(0, 180)}` : ' — description missing'}`).join('\n') : '(none — create only broad reusable regions the listed places clearly imply)'}`;
}

function calibrationFindingsFromStructure(world, payload) {
    const findings = [];
    const byId = new Map((world.locations || []).map(l => [String(l.id), l]));
    const seen = new Set();

    (Array.isArray(payload?.locations) ? payload.locations : []).forEach(entry => {
        const location = byId.get(String(entry?.id || ''));
        if (!location) return;
        const why = String(entry?.why || '').slice(0, 200);

        const description = String(entry?.description || '').trim();
        if (description && !String(location.description || '').trim()) {
            findings.push({
                tier: 'structure', id: `description_${location.id}`, type: 'set_location_description', severity: 'suggestion',
                title: `Describe "${location.name}"`, detail: description.slice(0, 240),
                patch: { locationId: location.id, description }
            });
        }

        const regionRef = String(entry?.region || '').trim();
        if (regionRef && !location.regionId) {
            const existingRegion = (world.regions || []).find(region => region.id === regionRef
                || String(region.name || '').trim().toLowerCase() === regionRef.toLowerCase());
            findings.push({
                tier: 'structure', id: `region_${location.id}`, type: 'set_location_region', severity: 'suggestion',
                title: `Group "${location.name}" under ${existingRegion?.name || regionRef}`,
                detail: why || 'Regions keep large location directories browsable and reusable.',
                patch: { locationId: location.id, regionId: existingRegion?.id || '', name: existingRegion?.name || regionRef }
            });
        }

        const tags = [...new Set((Array.isArray(entry?.tags) ? entry.tags : [])
            .map(tag => String(tag || '').trim()).filter(Boolean))].slice(0, 30);
        if (tags.length && !(location.tags || []).length) {
            findings.push({
                tier: 'structure', id: `tags_${location.id}`, type: 'set_location_tags', severity: 'suggestion',
                title: `Make "${location.name}" searchable`,
                detail: tags.join(' · '),
                patch: { locationId: location.id, tags }
            });
        }

        const role = String(entry?.role || '').trim().toLowerCase();
        if (role && ports.WORLD_MAP_TYPES.has(role) && !location.mapType) {
            findings.push({
                tier: 'structure', id: `role_${location.id}`, type: 'set_map_type', severity: 'suggestion',
                title: `"${location.name}" is a ${(0, ports.formatWorldMapType)(role)}`,
                detail: why || 'Sets how this place is drawn on the map and how containment reads.',
                patch: { locationId: location.id, mapType: role }
            });
        }

        const insideId = String(entry?.inside || '').trim();
        const parent = byId.get(insideId);
        if (parent && parent.id !== location.id
            && !location.parentLocationId
            && String(location.region || '').trim().toLowerCase() !== String(parent.id).toLowerCase()
            && String(location.region || '').trim().toLowerCase() !== String(parent.name || '').trim().toLowerCase()) {
            findings.push({
                tier: 'structure', id: `inside_${location.id}`, type: 'set_containment', severity: 'warning',
                title: `"${location.name}" is inside "${parent.name}"`,
                detail: why || 'Containment lets the player walk in and out without an explicit exit on both sides.',
                patch: { locationId: location.id, parentLocationId: parent.id }
            });
        }

        const floor = String(entry?.floor || '').trim();
        if (floor && !location.mapFloor) {
            findings.push({
                tier: 'structure', id: `floor_${location.id}`, type: 'set_floor', severity: 'suggestion',
                title: `"${location.name}" is on floor ${floor}`,
                detail: why || 'Used when drawing a multi-storey building.',
                patch: { locationId: location.id, mapFloor: floor }
            });
        }

        const connectId = String(entry?.connect_to || '').trim();
        const connectTo = byId.get(connectId);
        const hasPath = targetId => {
            const seenPlaces = new Set([location.id]);
            const queue = [location.id];
            while (queue.length) {
                const currentId = queue.shift();
                if (currentId === targetId) return true;
                const current = byId.get(currentId);
                const neighbors = [];
                (current?.exits || []).forEach(exit => {
                    const ref = String((0, ports.getExitTargetName)(exit) || '').trim().toLowerCase();
                    const target = byId.get(ref) || [...byId.values()].find(item => String(item.name || '').trim().toLowerCase() === ref);
                    if (target) neighbors.push(target.id);
                });
                const parentRef = String(current?.parentLocationId || current?.region || '').trim().toLowerCase();
                const parent = byId.get(parentRef) || [...byId.values()].find(item => String(item.name || '').trim().toLowerCase() === parentRef);
                if (parent) neighbors.push(parent.id);
                byId.forEach(candidate => {
                    const ref = String(candidate.parentLocationId || candidate.region || '').trim().toLowerCase();
                    if (ref === currentId || ref === String(current?.name || '').trim().toLowerCase()) neighbors.push(candidate.id);
                });
                neighbors.forEach(id => { if (!seenPlaces.has(id)) { seenPlaces.add(id); queue.push(id); } });
            }
            return false;
        };
        if (connectTo && connectTo.id !== location.id && !hasPath(connectTo.id)) {
            findings.push({
                tier: 'structure', id: `connect_${location.id}`, type: 'connect_location', severity: 'critical',
                title: `Connect "${location.name}" to "${connectTo.name}"`,
                detail: why || 'Nothing currently leads here, so the player can never arrive.',
                patch: { locationId: location.id, targetId: connectTo.id, targetName: connectTo.name,
                         sourceName: location.name }
            });
        }
    });

    const regionsById = new Map((world.regions || []).map(region => [String(region.id), region]));
    (Array.isArray(payload?.regions) ? payload.regions : []).forEach(entry => {
        const region = regionsById.get(String(entry?.id || ''));
        const description = String(entry?.description || '').trim();
        if (!region || String(region.description || '').trim() || !description) return;
        findings.push({ tier: 'structure', id: `region_description_${region.id}`, type: 'set_region_description',
            severity: 'suggestion', title: `Describe region "${region.name || region.id}"`,
            detail: description.slice(0, 240), patch: { regionId: region.id, description } });
    });

    (Array.isArray(payload?.travel) ? payload.travel : []).forEach(entry => {
        const from = byId.get(String(entry?.from || ''));
        const to = byId.get(String(entry?.to || ''));
        const minutes = Math.max(0, Math.min(1440, parseInt(entry?.minutes) || 0));
        if (!from || !to || !minutes) return;
        const key = `${from.id}>${to.id}`;
        if (seen.has(key)) return;
        const exitIndex = (from.exits || []).findIndex(exit =>
            String((0, ports.getExitTargetName)(exit) || '').trim().toLowerCase() === String(to.name || '').trim().toLowerCase()
            || String((0, ports.getExitTargetName)(exit) || '').trim().toLowerCase() === String(to.id).toLowerCase());
        if (exitIndex < 0) return;
        const existing = from.exits[exitIndex];
        if (existing && typeof existing === 'object' && existing.travelTime) return;   // already stated
        seen.add(key);
        findings.push({
            tier: 'structure', id: `travel_${from.id}_${to.id}`, type: 'set_travel_time', severity: 'suggestion',
            title: `${from.name} → ${to.name}: ${minutes} min`,
            detail: 'Travel time drives the world clock, so journeys cost real time and schedules stay in step.',
            patch: { locationId: from.id, exitIndex, minutes }
        });
    });

    return findings;
}

function calibrationFindingsFromPeople(world, payload) {
    const findings = [];
    const byId = new Map((world.entities || []).map(entity => [String(entity.id), entity]));
    const locations = new Map();
    (world.locations || []).forEach(location => {
        locations.set(String(location.id).toLowerCase(), location);
        if (location.name) locations.set(String(location.name).trim().toLowerCase(), location);
    });
    const resolveLocation = ref => locations.get(String(ref || '').trim().toLowerCase()) || null;

    (Array.isArray(payload?.people) ? payload.people : []).forEach(entry => {
        const entity = byId.get(String(entry?.id || ''));
        if (!entity || entity.type !== 'npc') return;
        const why = String(entry?.why || '').slice(0, 200);
        const push = (type, id, severity, title, detail, patch) =>
            findings.push({ tier: 'people', id: `${id}_${entity.id}`, type, severity, title, detail, patch });

        const start = resolveLocation(entry?.start);
        if (start && !entity.startLocation) {
            push('set_entity_location', 'start', 'warning',
                `${entity.name} starts at ${start.name}`,
                why || 'Without this they begin wherever the location list happens to start.',
                { entityId: entity.id, locationId: start.id });
        }
        const home = resolveLocation(entry?.home);
        if (home && !entity.homeLocation) {
            push('set_entity_home', 'home', 'suggestion',
                `${entity.name} belongs to ${home.name}`,
                why || 'Home decides where they can be found when nothing else is driving them.',
                { entityId: entity.id, locationId: home.id });
        }

        const persona = String(entry?.persona || '').trim();
        if (persona && !String(entity.persona || '').trim()) {
            push('set_persona', 'persona', 'suggestion',
                `Give ${entity.name} a voice`,
                persona.slice(0, 180) + (persona.length > 180 ? '…' : ''),
                { entityId: entity.id, persona: persona.slice(0, 4000) });
        }

        const depth = String(entry?.depth || '').trim().toLowerCase();
        if (ports.WORLD_DIRECTORY_DEPTHS.includes(depth)
            && (!entity.simulationDepth || (entity.simulationDepth === 'background' && !entity.isMajor))) {
            push('set_entity_depth', 'depth', 'suggestion',
                `${entity.name}: ${depth} cast`,
                'Controls simulation and context priority; it does not gate persona editing.',
                { entityId: entity.id, simulationDepth: depth });
        }

        const tags = [...new Set((Array.isArray(entry?.tags) ? entry.tags : [])
            .map(tag => String(tag || '').trim()).filter(Boolean))].slice(0, 30);
        if (tags.length && !(entity.tags || []).length) {
            push('set_entity_tags', 'tags', 'suggestion',
                `Tag ${entity.name} for search`, tags.join(' · '), { entityId: entity.id, tags });
        }

        const proposedGroup = isPlainObject(entry?.group) ? entry.group : null;
        if (proposedGroup && !(entity.groupIds || []).length) {
            const groupName = String(proposedGroup.name || '').trim();
            const groupType = String(proposedGroup.type || '').trim().toLowerCase();
            if (groupName && ['household', 'family', 'organization', 'crew', 'other'].includes(groupType)) {
                push('set_entity_group', 'group', 'suggestion',
                    `${entity.name} belongs to ${groupName}`,
                    String(proposedGroup.description || why || 'A reusable cast group inferred from the fiction.').slice(0, 240),
                    {
                        entityId: entity.id, name: groupName, groupType,
                        description: String(proposedGroup.description || '').trim(),
                        homeLocationId: home?.id || '',
                        tags: Array.isArray(proposedGroup.tags) ? proposedGroup.tags : []
                    });
            }
        }

        // Schedules only count if every block is usable — a half-valid routine
        // would leave the character stranded at an impossible time.
        const blocks = (Array.isArray(entry?.schedule) ? entry.schedule : [])
            .map(block => {
                const location = resolveLocation(block?.location ?? block?.location_id);
                const time = String(block?.time || '').trim();
                if (!location || !(0, ports.isValidScheduleTime)(time)) return null;
                const days = (Array.isArray(block?.days) ? block.days : (block?.day ? [block.day] : []))
                    .map(day => String(day || '').trim()).filter(Boolean).slice(0, 7);
                return { time, locationId: location.id, activity: String(block?.activity || '').slice(0, 160), ...(days.length ? { days } : {}) };
            })
            .filter(Boolean)
            .sort((a, b) => a.time.localeCompare(b.time))
            .slice(0, 20);
        if (blocks.length && !(entity.schedule || []).length) {
            push('set_schedule', 'schedule', 'warning',
                `${entity.name}: a daily routine (${blocks.length} blocks)`,
                blocks.map(block => `${block.time} ${locations.get(block.locationId.toLowerCase())?.name || block.locationId}${block.activity ? ` — ${block.activity}` : ''}`).join(' · '),
                { entityId: entity.id, schedule: blocks });
        }

        // The agenda is proposed as one unit: a goal with no beats is the vague
        // state we were trying to escape, and beats without a goal go nowhere.
        const goal = String(entry?.goal || '').trim();
        const beats = (Array.isArray(entry?.beats) ? entry.beats : [])
            .map(beat => String(beat || '').trim()).filter(Boolean).slice(0, 20);
        const pool = (Array.isArray(entry?.next_goals) ? entry.next_goals : [])
            .map(item => String(item || '').trim()).filter(Boolean).slice(0, 20);
        const autonomy = ['paused', 'low', 'medium', 'high'].includes(entry?.autonomy) ? entry.autonomy : '';
        const difficulty = Number.isFinite(Number(entry?.difficulty))
            ? Math.max(0, Math.min(100, Math.round(Number(entry.difficulty)))) : null;

        if (goal && !String(entity.goal || '').trim()) {
            push('set_agenda', 'agenda', 'warning',
                `${entity.name} wants: ${goal.slice(0, 90)}${goal.length > 90 ? '…' : ''}`,
                beats.length
                    ? `${beats.length} beats — ${beats.slice(0, 2).join('; ')}${beats.length > 2 ? '…' : ''}`
                    : (why || 'A private aim they pursue off-screen.'),
                { entityId: entity.id, goal: goal.slice(0, 200), beats, pool, autonomy, difficulty });
        } else if (beats.length && String(entity.goal || '').trim() && !(entity.goalSteps || []).length) {
            // They already have an aim but no concrete steps toward it.
            push('set_beats', 'beats', 'suggestion',
                `${entity.name}: ${beats.length} beats for their existing agenda`,
                beats.slice(0, 2).join('; ') + (beats.length > 2 ? '…' : ''),
                { entityId: entity.id, beats, pool });
        }
    });
    return findings;
}

function calibrationFindingsFromItems(world, payload) {
    const findings = [];
    const items = new Map((world.entities || [])
        .filter(entity => entity?.type === 'item').map(entity => [String(entity.id), entity]));
    const locations = new Map();
    (world.locations || []).forEach(location => {
        locations.set(String(location.id).toLowerCase(), location);
        if (location.name) locations.set(String(location.name).trim().toLowerCase(), location);
    });
    (Array.isArray(payload?.items) ? payload.items : []).forEach(entry => {
        const item = items.get(String(entry?.id || ''));
        if (!item) return;
        const description = String(entry?.description || '').trim();
        const why = String(entry?.why || '').trim().slice(0, 240);
        if (description && !String(item.description || '').trim()) {
            findings.push({
                tier: 'items', id: `item_description_${item.id}`, type: 'set_item_description', severity: 'suggestion',
                title: `Describe ${item.name}`, detail: description.slice(0, 240),
                patch: { entityId: item.id, description }
            });
        }
        const location = locations.get(String(entry?.location || '').trim().toLowerCase());
        if (location && !item.startLocation) {
            findings.push({
                tier: 'items', id: `item_location_${item.id}`, type: 'set_entity_location', severity: 'warning',
                title: `Place ${item.name} at ${location.name}`,
                detail: why || 'An unplaced item exists in the directory but cannot enter a scene.',
                patch: { entityId: item.id, locationId: location.id }
            });
        }
        const tags = [...new Set((Array.isArray(entry?.tags) ? entry.tags : [])
            .map(tag => String(tag || '').trim()).filter(Boolean))].slice(0, 30);
        if (tags.length && !(item.tags || []).length) {
            findings.push({
                tier: 'items', id: `item_tags_${item.id}`, type: 'set_entity_tags', severity: 'suggestion',
                title: `Tag ${item.name} for search`, detail: tags.join(' · '),
                patch: { entityId: item.id, tags }
            });
        }
    });
    return findings;
}

function calibrationFindingsFromSociety(world, payload, carriedFactions, batch) {
    const findings = [];
    const npcs = new Map((world.entities || [])
        .filter(entity => entity?.type === 'npc').map(entity => [String(entity.id), entity]));
    const allowedPairs = batch && new Set(batch.filter(unit => unit.kind === 'pair')
        .map(({ pair }) => (0, ports.relationshipKey)(pair.a.id, pair.b.id)));
    const allowedMembers = batch && new Set(batch.filter(unit => unit.kind === 'member')
        .map(({ entity }) => entity.id));
    const stated = new Set((0, ports.readWorldRelationships)(world).map(relation => (0, ports.relationshipKey)(relation.a, relation.b)));
    const proposedPairs = new Set();

    (Array.isArray(payload?.relationships) ? payload.relationships : []).forEach(entry => {
        const a = npcs.get(String(entry?.a || ''));
        const b = npcs.get(String(entry?.b || ''));
        if (!a || !b || a.id === b.id) return;
        const key = (0, ports.relationshipKey)(a.id, b.id);
        if (stated.has(key) || proposedPairs.has(key) || allowedPairs && !allowedPairs.has(key)) return;
        const label = String(entry?.label || '').trim().slice(0, 80);
        if (!label) return;                 // a bare number says nothing an author can review
        proposedPairs.add(key);
        const score = livingClamp(Number(entry?.score) || 0, -100, 100);
        const reason = String(entry?.reason || '').trim().slice(0, 240);
        findings.push({
            tier: 'society', id: `rel_${key}`, type: 'set_relationship',
            severity: Math.abs(score) >= 50 ? 'warning' : 'suggestion',
            title: `${a.name} & ${b.name}: ${label}`,
            detail: `${score > 0 ? '+' : ''}${score}${reason ? ` — ${reason}` : ''}`,
            patch: { a: a.id, b: b.id, label, score, reason }
        });
    });

    // A faction is proposed by name, since the model has no id to give.
    const existingNames = new Set((world.factions || []).map(faction =>
        String(faction.name || '').trim().toLowerCase()));
    // Factions proposed in an earlier batch of the same run. Without these, a
    // member found in batch 6 could not be joined to a guild proposed in
    // batch 5, because nothing is applied to the world until the author says so.
    const proposedFactions = carriedFactions instanceof Map
        || (carriedFactions && typeof carriedFactions.get === 'function'
            && typeof carriedFactions.set === 'function' && typeof carriedFactions.has === 'function')
        ? carriedFactions : new Map();
    (Array.isArray(payload?.factions) ? payload.factions : []).forEach(entry => {
        if (allowedMembers?.size === 0) return;
        const name = String(entry?.name || '').trim().slice(0, 120);
        if (!name || existingNames.has(name.toLowerCase())) return;
        if (proposedFactions.has(name.toLowerCase())) return;
        const id = livingId('faction', name);
        proposedFactions.set(name.toLowerCase(), id);
        findings.push({
            tier: 'society', id: `faction_${id}`, type: 'add_faction', severity: 'suggestion',
            title: `New faction: ${name}`,
            detail: [String(entry?.goal || '').trim(), String(entry?.why || '').trim()]
                .filter(Boolean).join(' — ') || 'An organised power the fiction implies.',
            patch: {
                id, name,
                goal: String(entry?.goal || '').trim().slice(0, 240),
                influence: livingClamp(Number(entry?.influence) ?? 50, 0, 100),
                reputation: livingClamp(Number(entry?.reputation) || 0, -100, 100)
            }
        });
    });

    (Array.isArray(payload?.memberships) ? payload.memberships : []).forEach(entry => {
        const entity = npcs.get(String(entry?.entity || ''));
        if (!entity || entity.factionId || allowedMembers && !allowedMembers.has(entity.id)) return;
        const ref = String(entry?.faction || '').trim();
        if (!ref) return;
        // The model may name a faction that exists, or one it has just proposed.
        const existing = (world.factions || []).find(faction =>
            faction.id === ref || String(faction.name || '').trim().toLowerCase() === ref.toLowerCase());
        const factionId = existing ? existing.id : proposedFactions.get(ref.toLowerCase());
        if (!factionId) return;
        findings.push({
            tier: 'society', id: `member_${entity.id}`, type: 'set_faction_membership', severity: 'suggestion',
            title: `${entity.name} serves ${existing ? existing.name : ref}`,
            detail: String(entry?.why || '').trim()
                || 'Membership is how a faction reaches a scene through the people in it.',
            // Applying a membership before its faction exists would dangle, so
            // the apply step re-checks that the faction is actually there.
            patch: { entityId: entity.id, factionId }
        });
    });

    return findings;
}

async function runCalibrationPass(world, pass, onProgress) {
    if (!ports.CALIBRATION_PASSES[pass]) throw new Error(`Unknown calibration pass: ${pass}`);
    const batches = calibrationBatches(world, pass);
    if (!batches.length || !buildCalibrationPrompt(world, pass, batches[0])) {
        // A pass with nothing to ask about is a finished world, not a broken
        // one — saying "unknown pass" here sent the author looking for a bug.
        throw new Error(`Nothing left for the ${ports.CALIBRATION_PASSES[pass].label} pass to settle — this world already states everything it looks at.`);
    }

    const findings = pass === 'structure'
        ? calibrateStructuralFindings(world, (0, ports.getAllPresets)().find(preset => preset.id === world.activePresetId))
            .filter(finding => ['set_exit_lock_state', 'set_place_awareness'].includes(finding.type))
        : [];
    const failures = [];
    let cutShort = 0;
    // Carried across batches so a member found late can join a power that an
    // earlier batch proposed but the author has not applied yet.
    const carriedFactions = new Map();
    for (let index = 0; index < batches.length; index++) {
        if (typeof onProgress === 'function') onProgress(index, batches.length);
        try {
            const result = await runCalibrationBatch(world, pass, batches[index], carriedFactions);
            // Two batches can land on the same proposal — most obviously a
            // faction the fiction implies to both of them. The author should
            // review it once, not once per call.
            result.findings.forEach(finding => {
                if (findings.some(seen => seen.id === finding.id)) return;
                findings.push(finding);
            });
            if (result.truncated) cutShort++;
        } catch (error) {
            failures.push(error.message);
            console.warn(`Calibration ${pass} batch ${index + 1}/${batches.length} failed:`, error);
        }
    }
    // Every batch failed: there is nothing to show and a real problem to report.
    if (!findings.length && failures.length) throw new Error(failures[0]);
    return {
        findings,
        batches: batches.length,
        failed: failures.length,
        cutShort,
        // The caller says this out loud rather than silently returning less.
        note: [
            failures.length ? `${failures.length} of ${batches.length} batches failed` : '',
            cutShort ? `${cutShort} reply(s) were cut short and only their complete entries were kept` : ''
        ].filter(Boolean).join('; ')
    };
}

async function runCalibrationBatch(world, pass, batch, carriedFactions) {
    const prompt = buildCalibrationPrompt(world, pass, batch);
    if (!prompt) return { findings: [], truncated: false };
    const model = structuredModelFor(world);

    // Mirrors the shape the Deep Audit already proves works against real
    // providers: a system role AND a user turn (a system-only conversation
    // returns nothing on many models), a budget generous enough that reasoning
    // models still have room to emit visible output, and one strict retry.
    let truncated = false;
    const callPass = async (extraNudge, useJsonMode) => {
        const messages = [
            { role: 'system', content: prompt },
            { role: 'user', content: 'Calibrate the world above. Output the JSON object and nothing else — your first character must be {. Do not think out loud, restate the task, or explain your choices; put any reasoning in the per-item "why" fields.' }
        ];
        if (extraNudge) messages.push({ role: 'user', content: extraNudge });
        const body = {
            // Room for the whole batch's answer plus any prose a model insists
            // on. Most models in the picker report a 16k-32k output ceiling, so
            // this is well inside what they will actually allow — and batching
            // is what keeps a real answer under it.
            model,
            max_tokens: 16000,
            messages
        };
        // Constrained decoding where the provider supports it — the single most
        // reliable way to stop a model narrating its way past the token limit.
        if (useJsonMode) body.response_format = { type: 'json_object' };

        const { response, data: calibrationPayload } = await HordeWorldModelClient.json({
            url: (0, ports.apiBase)() + '/chat/completions', body,
            init: { method: 'POST', headers: { 'Content-Type': 'application/json', ...(0, ports.authHeaders)(), ...(0, ports.attributionHeaders)() } }
        });
        if (!response.ok) {
            const errorText = calibrationPayload?.error?.message || response.statusText;
            // Not every model accepts json_object; fall back rather than fail.
            if (useJsonMode && /response_format|json_object|json mode|not support/i.test(String(errorText))) {
                console.warn('Horde Engine: model rejected JSON mode, retrying without it.');
                return callPass(extraNudge, false);
            }
            throw new Error(errorText);
        }
        const choice = calibrationPayload?.choices?.[0] || {};
        const message = choice.message || {};
        if (choice.finish_reason === 'length') truncated = true;
        let text = message.content || '';
        if (Array.isArray(text)) text = text.map(part => part?.text || '').join(' ');
        // Some providers put everything in `reasoning` and leave content empty.
        if (!String(text).trim() && message.reasoning) text = String(message.reasoning);
        return String(text);
    };

    let raw = await callPass(null, true);
    let payload = parseCalibrationPayload(raw);
    if (!payload) {
        console.warn('Horde Engine: calibration reply unparseable, retrying strict. Raw reply was:\n', raw.slice(0, 2000));
        raw = await callPass('[SYSTEM: Your previous reply was prose, not JSON. Do not restate the task or reason in the open. Reply NOW with ONLY the JSON object — no commentary, no markdown fences. Your very first character must be {.]', true);
        payload = parseCalibrationPayload(raw);
    }
    if (!payload) {
        console.error('Horde Engine: calibration failed. Full raw reply:\n', raw);
        const preview = raw.replace(/\s+/g, ' ').trim().slice(0, 200);
        // Distinguish the two failures honestly. A reply that STARTED as JSON
        // and ran out of room is our fault for asking too much — telling the
        // author to change model sent them chasing something that was working.
        if (truncated && /^\s*[{[]/.test(raw)) {
            throw new Error(`The reply was cut off before a single complete entry (it began: "${preview}…"). This world needs smaller batches — please report it, because the batch size should already have prevented this.`);
        }
        if (truncated) {
            throw new Error(`The model spent its whole budget on prose and never reached the JSON${preview ? ` (it began: "${preview}…")` : ''}. Pick a non-reasoning model in the list above.`);
        }
        throw new Error(preview
            ? `The model replied but not with JSON. It said: "${preview}${raw.length > 200 ? '…' : ''}"`
            : 'The model returned an empty reply (its budget was probably consumed by hidden reasoning).');
    }
    const wasCutShort = payload.__truncated === true;
    delete payload.__truncated;
    const findings = pass === 'people' ? calibrationFindingsFromPeople(world, payload)
        : pass === 'items' ? calibrationFindingsFromItems(world, payload)
        : pass === 'society' ? calibrationFindingsFromSociety(world, payload, carriedFactions, batch)
        : calibrationFindingsFromStructure(world, payload);
    return { findings, truncated: wasCutShort };
}

function parseCalibrationPayload(raw) {
    let text = String(raw || '').trim();
    if (!text) return null;
    // Visible chain-of-thought wrappers first: the JSON we want is after them,
    // and braces inside the thinking would otherwise capture the scan.
    text = text.replace(/<(think|thinking|reasoning|analysis)>[\s\S]*?<\/\1>/gi, ' ').trim();

    // Every key any pass can return. The Society pass answers with
    // relationships/places/factions/memberships, none of which were listed
    // here — so a complete, perfectly valid Society reply was rejected as
    // unusable and reported as a model failure. It could never have worked.
    const PAYLOAD_KEYS = ['locations', 'regions', 'travel', 'people', 'items',
        'relationships', 'places', 'factions', 'memberships'];
    const usable = value => value && typeof value === 'object' && !Array.isArray(value)
        && PAYLOAD_KEYS.some(key => Array.isArray(value[key]));
    const tryParse = candidate => {
        try {
            const parsed = JSON.parse(candidate);
            return usable(parsed) ? parsed : null;
        } catch (error) { return null; }
    };

    const tagged = text.match(/<calibration_json>\s*([\s\S]*?)\s*<\/calibration_json>/i);
    if (tagged) {
        const hit = tryParse(tagged[1]);
        if (hit) return hit;
    }
    for (const fence of text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) {
        const hit = tryParse(fence[1]);
        if (hit) return hit;
    }
    // Scan every balanced object in the reply, string-aware, so prose with
    // braces before or after the payload cannot derail it.
    for (let start = text.indexOf('{'); start >= 0; start = text.indexOf('{', start + 1)) {
        let depth = 0;
        let quote = null;
        let escaped = false;
        for (let i = start; i < text.length; i++) {
            const char = text[i];
            if (quote) {
                if (escaped) escaped = false;
                else if (char === '\\') escaped = true;
                else if (char === quote) quote = null;
                continue;
            }
            if (char === '"') { quote = char; continue; }
            if (char === '{') depth++;
            else if (char === '}' && --depth === 0) {
                const hit = tryParse(text.slice(start, i + 1));
                if (hit) return hit;
                break;
            }
        }
    }
    // Nothing closed: the reply was cut off mid-object. Everything the model
    // finished is still good work — throwing it away and reporting a failure
    // wastes a paid call and tells the author their model is broken when it
    // was answering correctly right up to the cut.
    return salvageTruncatedPayload(text, usable);
}

function salvageTruncatedPayload(text, usable) {
    const start = text.indexOf('{');
    if (start < 0) return null;
    const stack = [];
    let quote = null;
    let escaped = false;
    let lastGood = -1;

    for (let i = start; i < text.length; i++) {
        const char = text[i];
        if (quote) {
            if (escaped) escaped = false;
            else if (char === '\\') escaped = true;
            else if (char === quote) quote = null;
            continue;
        }
        if (char === '"') { quote = char; continue; }
        if (char === '{' || char === '[') { stack.push(char); continue; }
        if (char === '}' || char === ']') {
            stack.pop();
            // An element of an array just closed: everything up to here is
            // whole, so this is a safe place to cut.
            if (stack[stack.length - 1] === '[') lastGood = i;
            continue;
        }
        // A comma directly inside an array also marks a clean boundary.
        if (char === ',' && stack[stack.length - 1] === '[') lastGood = i - 1;
    }
    if (lastGood < 0) return null;

    // Rebuild the closers for whatever was still open at the cut.
    const head = text.slice(start, lastGood + 1);
    const open = [];
    let q = null, esc = false;
    for (let i = 0; i < head.length; i++) {
        const char = head[i];
        if (q) {
            if (esc) esc = false;
            else if (char === '\\') esc = true;
            else if (char === q) q = null;
            continue;
        }
        if (char === '"') { q = char; continue; }
        if (char === '{' || char === '[') open.push(char);
        else if (char === '}' || char === ']') open.pop();
    }
    const closed = head + open.reverse().map(char => (char === '[' ? ']' : '}')).join('');
    try {
        const parsed = JSON.parse(closed);
        if (!usable(parsed)) return null;
        parsed.__truncated = true;   // so the caller can say so honestly
        return parsed;
    } catch (error) {
        return null;
    }
}

function simulateWorldAutonomyHealth(world, days = 7) {
    const horizon = Math.max(1, Math.min(30, parseInt(days) || 7));
    const findings = [];
    const npcIds = new Set((world.entities || []).filter(entity => entity.type === 'npc').map(entity => entity.id));
    const locationIds = new Set((world.locations || []).map(location => location.id));
    let evaluatedMoves = 0;
    let impossibleMoves = 0;
    let repeatedBeats = 0;
    let missingKnowledge = 0;
    let eventCollisions = 0;

    (world.entities || []).filter(entity => entity.type === 'npc').forEach(npc => {
        const schedule = (Array.isArray(npc.schedule) ? npc.schedule : [])
            .map(block => ({ ...block, locationId: (0, ports.getLocationRef)(world, block.locationId || block.location)?.id || '' }))
            .filter(block => block.locationId).sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
        for (let day = 0; day < horizon; day++) {
            for (let index = 1; index < schedule.length; index++) {
                evaluatedMoves++;
                const from = schedule[index - 1];
                const to = schedule[index];
                if (from.locationId === to.locationId) continue;
                const path = (0, ports.findWorldTravelPath)(world, from.locationId, to.locationId);
                if (!path?.length) impossibleMoves++;
            }
        }
        const beats = (npc.goalSteps || []).map(step => String(step || '').trim().toLowerCase()).filter(Boolean);
        repeatedBeats += beats.length - new Set(beats).size;
        if (!(npc.persona || npc.description)) missingKnowledge++;
    });

    const scheduled = (world.scheduledEvents || []).map(event => `${event.dueTurn ?? ''}|${event.dueMinute ?? ''}|${event.locationId || ''}|${event.title || ''}`);
    eventCollisions = scheduled.length - new Set(scheduled).size;
    if (impossibleMoves) findings.push({ severity: 'critical', text: `${impossibleMoves} of ${evaluatedMoves} simulated schedule transitions have no travel path.` });
    if (repeatedBeats) findings.push({ severity: 'warning', text: `${repeatedBeats} repeated NPC agenda beats may create echoing off-screen updates.` });
    if (missingKnowledge) findings.push({ severity: 'warning', text: `${missingKnowledge} NPCs lack enough authored identity for stable behavior.` });
    if (eventCollisions) findings.push({ severity: 'warning', text: `${eventCollisions} scheduled events are exact duplicates.` });
    const directory = worldDirectoryHealth(world);
    directory.issues.slice(0, 8).forEach(issue => findings.push({
        severity: issue.area === 'Travel' || issue.area === 'Hierarchy' ? 'critical' : 'warning',
        text: `${issue.count} ${issue.area.toLowerCase()} record(s) ${issue.detail}.`
    }));
    const score = Math.max(0, Math.min(100, 100
        - impossibleMoves * 8 - repeatedBeats * 3 - missingKnowledge * 2 - eventCollisions * 4
        - Math.max(0, 100 - directory.score) * 0.35));
    return {
        days: horizon,
        score: Math.round(score),
        findings,
        stats: {
            npcs: npcIds.size,
            locations: locationIds.size,
            scheduleTransitions: evaluatedMoves,
            providerCalls: 0,
            impossibleMoves
        }
    };
}

function buildWorldLintReport(world) {
    const findings = [];
    if (globalThis.HordeWorldLore) {
        globalThis.HordeWorldLore.health(world).forEach(issue => findings.push({ sev: issue.severity, area: 'World Structure', msg: `${issue.source}: ${issue.message}` }));
    }
    const locs = world.locations || [];
    const push = (sev, area, msg) => findings.push({ sev, area, msg });

    // Duplicate location names (references resolve by name — collisions misroute)
    const nameCount = {};
    locs.forEach(l => { const n = (l.name || '').trim().toLowerCase(); if (n) nameCount[n] = (nameCount[n] || 0) + 1; });
    Object.entries(nameCount).filter(([, c]) => c > 1).forEach(([n, c]) =>
        push('warning', 'Locations', `Location name "${n}" is used ${c}× — exits and NPC references may resolve to the wrong one.`));

    const locByKey = {};
    locs.forEach(l => { if (l.id) locByKey[l.id.toLowerCase()] = l; if (l.name) locByKey[l.name.trim().toLowerCase()] = l; });

    // Per-location checks + exit graph
    const adj = {};
    locs.forEach(l => {
        adj[l.id] = [];
        const exits = Array.isArray(l.exits) ? l.exits : [];
        // A room attached to a parent is never a dead end: containment is a real
        // route back out, so only genuinely unattached places are trapped.
        const attachedTo = String(l.parentLocationId || l.region || '').trim().toLowerCase();
        const hasContainer = !!attachedTo && !!locByKey[attachedTo] && locByKey[attachedTo].id !== l.id;
        if (exits.length === 0 && !hasContainer) push('warning', 'Locations', `"${l.name || l.id}" has no exits — a dead end the player can never leave (or unreachable scenery).`);
        if (!l.description || !l.description.trim()) push('warning', 'Locations', `"${l.name || l.id}" has an empty visible description.`);
        exits.forEach(ex => {
            const target = ((0, ports.getExitTargetName)(ex) || '').trim().toLowerCase();
            const t = locByKey[target];
            if (t) adj[l.id].push(t.id);
            const description = typeof ex === 'string' ? ex
                : [ex?.text, ex?.description].filter(Boolean).join(' ');
            if (/\b(?:locked|padlocked|barred|sealed|requires? (?:a|the) key)\b/i.test(description)
                && !String(ex?.requiredItem || '').trim() && ex?.allowCheckUnlock !== true) {
                push('warning', 'Exits', `"${l.name || l.id}" has an exit described as locked, but no required item or check unlock is set. It remains traversable. Configure the exit gate in Locations.`);
            }
        });
        // An exit the author drew as two-way but which only exists on one side.
        // The Studio creates the reciprocal exit when you edit it by hand, but a
        // room from the AI Builder, an import, or location_introduced never gets
        // one — and the connection silently works in one direction only.
        exits.forEach(ex => {
            if (ex && typeof ex === 'object' && ex.isOneWay) return;   // deliberate
            const target = ((0, ports.getExitTargetName)(ex) || '').trim().toLowerCase();
            const t = locByKey[target];
            if (!t || t.id === l.id) return;
            const backReferences = (Array.isArray(t.exits) ? t.exits : []).some(back => {
                const backTarget = ((0, ports.getExitTargetName)(back) || '').trim().toLowerCase();
                return backTarget === (l.id || '').toLowerCase()
                    || backTarget === (l.name || '').trim().toLowerCase();
            });
            const contains = String(l.parentLocationId || l.region || '').trim().toLowerCase();
            const isChildOfTarget = contains === (t.id || '').toLowerCase()
                || contains === (t.name || '').trim().toLowerCase();
            if (!backReferences && !isChildOfTarget) {
                push('warning', 'Locations',
                    `"${l.name || l.id}" leads to "${t.name || t.id}", but "${t.name || t.id}" has no way back — the connection works in one direction only. Add the return exit, or tick 1-Way if that is intended.`);
            }
        });

        (l.secrets || []).forEach(s => {
            if (!s.label) push('warning', 'Secrets', `A secret in "${l.name}" has no label — it can never be revealed.`);
            if (s.label && !s.hint) push('warning', 'Secrets', `Secret "${s.label}" (${l.name}) has no hint — the DM has nothing to foreshadow with.`);
            if (s.label && !s.truth) push('critical', 'Secrets', `Secret "${s.label}" (${l.name}) has no truth — investigating reveals nothing.`);
        });
    });

    // Reachability sweep from the start location. Containment counts as a route
    // in both directions here for the same reason it does in pathfinding — a
    // room inside a building is reachable from it — otherwise the audit reports
    // every authored sub-room as unreachable when the engine can walk there fine.
    locs.forEach(l => {
        const parentRef = String(l.parentLocationId || l.region || '').trim().toLowerCase();
        if (!parentRef) return;
        const parent = locByKey[parentRef];
        if (!parent || parent.id === l.id) return;
        adj[l.id] = adj[l.id] || [];
        adj[parent.id] = adj[parent.id] || [];
        if (!adj[l.id].includes(parent.id)) adj[l.id].push(parent.id);
        if (!adj[parent.id].includes(l.id)) adj[parent.id].push(l.id);
    });

    const startId = world.startLocationId || locs[0]?.id;
    (world.startingLives || []).forEach(life => {
        if (!life.name) push('warning', 'Starting Lives', 'A starting life has no player-facing name.');
        if (!locs.some(location => location.id === life.startLocationId)) {
            push('critical', 'Starting Lives', `"${life.name || life.id}" has no valid starting location.`);
        }
        if (life.factionId && !(world.factions || []).some(faction => faction.id === life.factionId)) {
            push('warning', 'Starting Lives', `"${life.name || life.id}" points to a missing faction.`);
        }
        Object.keys(life.statOverrides || {}).forEach(statId => {
            if (!(world.hudConfig?.stats || []).some(stat => stat.id === statId)) {
                push('warning', 'Starting Lives', `"${life.name || life.id}" overrides unknown stat "${statId}".`);
            }
        });
    });
    if (startId && locs.length > 1) {
        const seen = new Set([startId]);
        const q = [startId];
        while (q.length) {
            const cur = q.shift();
            (adj[cur] || []).forEach(n => { if (!seen.has(n)) { seen.add(n); q.push(n); } });
        }
        locs.filter(l => !seen.has(l.id)).forEach(l =>
            push('warning', 'Map', `"${l.name || l.id}" is unreachable — no chain of exits leads there from the start location.`));
    }

    // NPCs
    const impossibleNpcRoutes = [];
    (world.entities || []).forEach(e => {
        if (e.type !== 'npc') return;
        if (!e.description && !e.persona) push('suggestion', 'NPCs', `"${e.name}" has no description or persona — they will play as a cardboard extra.`);
        if (e.isMajor && !e.persona) push('warning', 'NPCs', `"${e.name}" has priority in crowded scenes but no authored persona for dialogue.`);
        (e.secrets || []).forEach(s => {
            if (s.label && !s.hint) push('warning', 'Secrets', `Secret "${s.label}" (${e.name}) has no hint.`);
            if (s.label && !s.truth) push('critical', 'Secrets', `Secret "${s.label}" (${e.name}) has no truth.`);
        });
        const stops = [e.startLocation || e.homeLocation, ...(Array.isArray(e.schedule) ? e.schedule.map(block => block.locationId || block.location) : [])]
            .map(ref => (0, ports.getLocationRef)(world, ref)?.id).filter(Boolean);
        for (let index = 1; index < stops.length; index++) {
            if (stops[index] === stops[index - 1]) continue;
            if (!(0, ports.findWorldTravelPath)(world, stops[index - 1], stops[index], { npcId: e.id })) {
                impossibleNpcRoutes.push(`${e.name || e.id}: ${stops[index - 1]} → ${stops[index]}`);
            }
        }
    });
    if (impossibleNpcRoutes.length) push('warning', 'World Structure',
        `${impossibleNpcRoutes.length} NPC schedule route(s) cannot be completed under current connections, access, place knowledge and locks. Examples: ${impossibleNpcRoutes.slice(0, 5).join('; ')}.`);

    // Lorebook
    (world.lorebook || []).forEach((l, i) => {
        if (!l.keyword || !l.keyword.trim()) push('critical', 'Lorebook', `Lore entry #${i + 1} has no keyword — it can never trigger.`);
        else if (!l.text || !l.text.trim()) push('warning', 'Lorebook', `Lore entry "${l.keyword}" has no text.`);
    });

    // Colliding secret labels across the whole world
    const labels = {};
    [...locs, ...(world.entities || [])].forEach(o => (o.secrets || []).forEach(s => { if (s.label) labels[s.label] = (labels[s.label] || 0) + 1; }));
    Object.entries(labels).filter(([, c]) => c > 1).forEach(([lab, c]) =>
        push('warning', 'Secrets', `Secret label "${lab}" is used ${c}× — reveals will collide.`));

    return findings;
}

function validateWorldReferences(world) {
    const report = { broken: [], suggestions: {} };
    if (!world) return report;

    const locIds = world.locations.map(l => l.id ? l.id.toLowerCase() : '').filter(Boolean);
    const locNames = world.locations.map(l => l.name ? l.name.toLowerCase() : "").filter(Boolean);

    const check = (ref, source) => {
        if (!ref) return;
        const clean = ref.toLowerCase().trim();
        if (!locIds.includes(clean) && !locNames.includes(clean)) {
            report.broken.push({ ref, source });
            const best = world.locations.find(l => l.name && (l.name.toLowerCase().includes(clean) || clean.includes(l.name.toLowerCase())));
            if (best) report.suggestions[ref] = best.id;
        }
    };

    world.entities.forEach(ent => {
        check(ent.startLocation, `NPC ${ent.name} Start`);
        check(ent.homeLocation, `NPC ${ent.name} Home`);
        (ent.schedule || []).forEach(s => check(s.locationId, `NPC ${ent.name} Schedule @ ${s.time}`));
    });

    world.locations.forEach(loc => {
        (loc.exits || []).forEach(ex => {
            const target = (0, ports.getExitTargetName)(ex);
            if (target) {
                check(target, `Location ${loc.name} Exit`);
            }
        });
    });

    return report;
}
return {
    estimateWorldPromptTokens,
    worldDirectoryHealth,
    calibrateStructuralFindings,
    applyCalibrationFinding,
    structuredCapabilityBand,
    structuredModelPricePerMillion,
    rankStructuredModels,
    structuredModelFor,
    generateAgendaBeats,
    calibrationPairCandidates,
    calibrationWorkUnits,
    calibrationBatches,
    calibrationSocietyDigest,
    calibrationLocationDigest,
    calibrationScheduleRouteGaps,
    calibrationPeopleDigest,
    calibrationItemDigest,
    buildCalibrationPrompt,
    calibrationFindingsFromStructure,
    calibrationFindingsFromPeople,
    calibrationFindingsFromItems,
    calibrationFindingsFromSociety,
    runCalibrationPass,
    runCalibrationBatch,
    parseCalibrationPayload,
    salvageTruncatedPayload,
    simulateWorldAutonomyHealth,
    buildWorldLintReport,
    validateWorldReferences
};
}
const api = Object.freeze({ create });
root.HordeWorldCalibration = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
