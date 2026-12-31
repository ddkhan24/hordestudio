/* Living Worlds: definition. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function normalizeWorldTravelMode(value, fallback = 'walk') {
    const mode = String(value || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    return mode || fallback;
}

function formatWorldTravelMode(value) {
    const mode = normalizeWorldTravelMode(value);
    return ports.WORLD_TRAVEL_MODES[mode] || mode.replace(/(^|[\s_-])\S/g, match => match.toUpperCase());
}

function worldDirectorySlug(value, fallback = 'record') {
    return String(value || fallback).trim().toLowerCase()
        .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 70) || fallback;
}

function worldSchemaVersion(world) {
    const value = Number(world?.schemaVersion || world?.directoryVersion || 0);
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function uniqueWorldRecordId(records, preferred, prefix, name, reserved = new Set()) {
    const source = String(preferred || '').trim().slice(0, 100);
    const base = source || `${prefix}_${worldDirectorySlug(name, prefix)}`;
    let id = base;
    let suffix = 2;
    while (reserved.has(id)) id = `${base}_${suffix++}`.slice(0, 100);
    reserved.add(id);
    return id;
}

function upgradeWorldSchemaData(sourceWorld, { source = 'manual' } = {}) {
    const before = (0, ports.safeJsonClone)(sourceWorld || {});
    const world = (0, ports.safeJsonClone)(sourceWorld || {});
    const fromVersion = worldSchemaVersion(world);
    const changes = [];
    const warnings = [];
    const idMaps = { regions: {}, locations: {}, entities: {}, groups: {} };
    const note = (area, detail, count = 1) => changes.push({ area, detail, count });
    const warn = (area, detail) => warnings.push({ area, detail });

    // Older exports sometimes used parallel people/items/places collections.
    // Fold them into the canonical arrays without discarding the source fields
    // until the replacement has validated successfully.
    const legacyPlaces = Array.isArray(world.places) ? world.places.filter(isPlainObject) : [];
    world.locations = (Array.isArray(world.locations) ? world.locations : []).filter(isPlainObject);
    if (legacyPlaces.length) {
        world.locations.push(...legacyPlaces.map(place => ({ ...place })));
        note('Locations', `Moved ${legacyPlaces.length} legacy place${legacyPlaces.length === 1 ? '' : 's'} into the location directory.`, legacyPlaces.length);
    }
    const legacyPeople = [
        ...(Array.isArray(world.people) ? world.people : []),
        ...(Array.isArray(world.npcs) ? world.npcs : [])
    ].filter(isPlainObject).map(person => ({ ...person, type: 'npc' }));
    const legacyItems = (Array.isArray(world.items) ? world.items : [])
        .filter(isPlainObject).map(item => ({ ...item, type: 'item' }));
    world.entities = (Array.isArray(world.entities) ? world.entities : []).filter(isPlainObject);
    if (legacyPeople.length || legacyItems.length) {
        world.entities.push(...legacyPeople, ...legacyItems);
        if (legacyPeople.length) note('People', `Moved ${legacyPeople.length} legacy character${legacyPeople.length === 1 ? '' : 's'} into People.`, legacyPeople.length);
        if (legacyItems.length) note('Items', `Moved ${legacyItems.length} legacy object${legacyItems.length === 1 ? '' : 's'} into Items.`, legacyItems.length);
    }

    const legacyGroups = [
        ...(Array.isArray(world.groups) ? world.groups : []),
        ...(Array.isArray(world.households) ? world.households.map(group => ({ ...group, type: 'household' })) : []),
        ...(Array.isArray(world.families) ? world.families.map(group => ({ ...group, type: 'family' })) : [])
    ].filter(isPlainObject);
    world.groups = legacyGroups;

    // IDs are stable links. Keep the first valid occurrence and give missing or
    // duplicate records deterministic new IDs. Existing references continue to
    // resolve to the first record instead of being unpredictably redirected.
    const assignIds = (records, prefix, mapName) => {
        const used = new Set();
        let repaired = 0;
        records.forEach(record => {
            const oldId = String(record.id || '').trim();
            const id = uniqueWorldRecordId(records, oldId, prefix, record.name, used);
            record.id = id;
            if (oldId && !idMaps[mapName][oldId]) idMaps[mapName][oldId] = id;
            if (!oldId || oldId !== id) {
                repaired++;
                if (oldId && oldId !== id) warn('Canonical IDs', `Duplicate ID “${oldId}” was retained by the first record; “${record.name || id}” received “${id}”. Review references if both records were intentional.`);
            }
        });
        if (repaired) note('Canonical IDs', `Assigned ${repaired} missing or duplicate ${mapName} ID${repaired === 1 ? '' : 's'}.`, repaired);
    };
    assignIds(world.locations, 'loc', 'locations');
    assignIds(world.entities, 'ent', 'entities');
    assignIds(world.groups, 'grp', 'groups');

    // Build first-class geography from every legacy region label.
    world.regions = (Array.isArray(world.regions) ? world.regions : []).filter(isPlainObject);
    assignIds(world.regions, 'reg', 'regions');
    const regionByName = new Map(world.regions.map(region => [String(region.name || '').trim().toLowerCase(), region]));
    let createdRegions = 0;
    world.locations.forEach(location => {
        const legacyRegion = String(location.region || location.area || '').trim();
        let region = world.regions.find(entry => entry.id === location.regionId)
            || regionByName.get(legacyRegion.toLowerCase());
        if (!region && legacyRegion) {
            const used = new Set(world.regions.map(entry => entry.id));
            region = {
                id: uniqueWorldRecordId(world.regions, '', 'reg', legacyRegion, used),
                name: legacyRegion,
                description: '',
                tags: []
            };
            world.regions.push(region);
            regionByName.set(legacyRegion.toLowerCase(), region);
            createdRegions++;
        }
        location.regionId = region?.id || '';
        location.region = region?.name || legacyRegion;
    });
    if (createdRegions) note('Regions', `Created ${createdRegions} first-class region${createdRegions === 1 ? '' : 's'} from legacy location labels.`, createdRegions);

    const resolveLocation = value => {
        const raw = String(value || '').trim();
        if (!raw) return null;
        const mapped = idMaps.locations[raw] || raw;
        return world.locations.find(location => location.id === mapped)
            || (0, ports.findFuzzyLocation)(raw, world.locations);
    };
    let mapRoles = 0;
    let containment = 0;
    let canonicalExits = 0;
    world.locations.forEach(location => {
        if (!location.mapType) {
            location.mapType = (0, ports.inferWorldMapType)(location);
            mapRoles++;
        }
        const legacyParent = location.parentLocationId || location.insideLocationId
            || location.inside || location.parentId || location.parent || location.buildingId || location.attachedTo;
        const parent = resolveLocation(legacyParent);
        if (!location.parentLocationId && parent && parent.id !== location.id) {
            location.parentLocationId = parent.id;
            containment++;
        }
        // A room whose old “region” was actually the exact name of a building
        // can be upgraded safely. Anything less exact remains a review warning.
        if (!location.parentLocationId && location.mapType === 'room') {
            const exactBuilding = world.locations.find(candidate => candidate.id !== location.id
                && ['building', 'area'].includes(candidate.mapType || (0, ports.inferWorldMapType)(candidate))
                && String(candidate.name || '').trim().toLowerCase() === String(location.region || '').trim().toLowerCase());
            if (exactBuilding) {
                location.parentLocationId = exactBuilding.id;
                location.regionId = exactBuilding.regionId || location.regionId;
                location.region = world.regions.find(region => region.id === location.regionId)?.name || location.region;
                containment++;
            }
        }
        if (location.parentLocationId) {
            const canonicalParent = resolveLocation(location.parentLocationId);
            if (!canonicalParent || canonicalParent.id === location.id) {
                warn('Containment', `“${location.name || location.id}” has an invalid parent and needs a manual containment choice.`);
                location.parentLocationId = '';
            } else {
                location.parentLocationId = canonicalParent.id;
                if (canonicalParent.regionId) {
                    location.regionId = canonicalParent.regionId;
                    location.region = world.regions.find(region => region.id === canonicalParent.regionId)?.name || location.region;
                }
            }
        }
        location.exits = (Array.isArray(location.exits) ? location.exits : []).map(exit => {
            const record = typeof exit === 'string' ? { text: exit } : { ...(exit || {}) };
            const unresolvedTarget = String(record.targetLocationId || record.target || (0, ports.getExitTargetName)(record) || '').trim();
            const target = resolveLocation(unresolvedTarget);
            if (target) {
                if (record.targetLocationId !== target.id) canonicalExits++;
                record.targetLocationId = target.id;
                if (!record.text) record.text = `${record.direction ? `${record.direction} ` : ''}to ${target.name}`;
            } else if (unresolvedTarget) {
                // Keep the route usable and visible even when its legacy target
                // cannot be linked automatically. The audit warning lets the
                // creator repair it without a blank label failing migration.
                if (!record.text) record.text = `${record.direction ? `${record.direction} ` : ''}to ${unresolvedTarget}`;
                warn('Travel', `Exit from “${location.name || location.id}” to “${unresolvedTarget}” could not be linked to a location.`);
            } else if (!String(record.text || '').trim()) {
                record.text = 'Unlinked exit';
                warn('Travel', `A blank exit on “${location.name || location.id}” was preserved as “Unlinked exit” and needs a destination.`);
            }
            record.mode = normalizeWorldTravelMode(record.mode || record.transport || record.travelMode);
            record.travelTime = Math.max(0, Math.min(100000, Number(record.travelTime ?? record.minutes ?? record.duration) || 0));
            record.routeName = String(record.routeName || record.route || '').slice(0, 160);
            // Preserve the typed fare. Only legacy scalar prices belong in cost.
            if(typeof record.fare==='string'||typeof record.fare==='number'){
                record.cost=record.cost || String(record.fare);
                delete record.fare;
            }
            record.cost = String(record.cost || '').slice(0, 120);
            record.requiredItem = String(record.requiredItem || '').trim().slice(0, 160);
            record.allowCheckUnlock = record.allowCheckUnlock === true;
            record.isOneWay = record.isOneWay === true || record.oneWay === true;
            return record;
        });
    });
    if (mapRoles) note('Locations', `Assigned map roles to ${mapRoles} location${mapRoles === 1 ? '' : 's'}.`, mapRoles);
    if (containment) note('Containment', `Linked ${containment} room or attached place${containment === 1 ? '' : 's'} to a parent location.`, containment);
    if (canonicalExits) note('Travel', `Converted ${canonicalExits} exit${canonicalExits === 1 ? '' : 's'} to canonical location links while preserving custom transport.`, canonicalExits);

    let canonicalEntityRefs = 0;
    world.entities.forEach(entity => {
        const type = String(entity.type || '').trim().toLowerCase();
        entity.type = ['item', 'object', 'prop'].includes(type) ? 'item'
            : type === 'interactable' ? 'interactable' : 'npc';
        ['startLocation', 'homeLocation', 'vendorFor'].forEach(field => {
            const target = resolveLocation(entity[field]);
            if (target && entity[field] !== target.id) {
                entity[field] = target.id;
                canonicalEntityRefs++;
            }
        });
        (Array.isArray(entity.schedule) ? entity.schedule : []).forEach(block => {
            const target = resolveLocation(block.locationId || block.location);
            if (target && block.locationId !== target.id) {
                block.locationId = target.id;
                canonicalEntityRefs++;
            }
        });
    });
    (world.groups || []).forEach(group => {
        group.type = ['household', 'family', 'organization', 'crew', 'other'].includes(group.type) ? group.type : 'other';
        const home = resolveLocation(group.homeLocationId || group.homeLocation);
        if (home) group.homeLocationId = home.id;
    });
    if (canonicalEntityRefs) note('People & items', `Re-linked ${canonicalEntityRefs} homes, placements, vendors or schedule stops to canonical location IDs.`, canonicalEntityRefs);

    const previousRules = JSON.stringify(world.gameRules || {});
    (0, ports.normalizeWorldGameRules)(world);
    if (JSON.stringify(world.gameRules || {}) !== previousRules) {
        note('Rules & player role', 'Normalized world-defined checks, role capabilities, progression and roll visibility without changing authored values.');
    }
    world.gameRules.consequences = {
        enabled: world.gameRules?.consequences?.enabled !== false,
        maxActive: Math.max(10, Math.min(300, parseInt(world.gameRules?.consequences?.maxActive) || 120)),
        escalationTurns: Math.max(0, Math.min(1000, parseInt(world.gameRules?.consequences?.escalationTurns) || 4)),
        decayTurns: Math.max(0, Math.min(1000, parseInt(world.gameRules?.consequences?.decayTurns) || 8))
    };

    // These collections have now been copied into their canonical homes.
    ['places', 'people', 'npcs', 'items', 'households', 'families'].forEach(key => { delete world[key]; });
    world.schemaVersion = ports.WORLD_SCHEMA_VERSION;
    world.directoryVersion = ports.WORLD_SCHEMA_VERSION;
    world.schemaLabel = ports.WORLD_SCHEMA_LABEL;
    world.migrationHistory = (Array.isArray(world.migrationHistory) ? world.migrationHistory : []).slice(-9);
    if (fromVersion < ports.WORLD_SCHEMA_VERSION) {
        world.migrationHistory.push({
            from: fromVersion,
            to: ports.WORLD_SCHEMA_VERSION,
            source: String(source || 'manual').slice(0, 40),
            migratedAt: new Date().toISOString()
        });
    }
    (0, ports.normalizeAuthoredWorld)(world);

    // Validation is the commit gate. Callers may show the error, but the source
    // object remains byte-for-byte untouched.
    validateWorldData(world, `Upgraded world “${world.name || 'Untitled'}”`);
    return { world, before, fromVersion, toVersion: ports.WORLD_SCHEMA_VERSION, changes, warnings, idMaps };
}

function upgradeBundledWorldDefinition(world) {
    try {
        const authored = ports.safeJsonClone(world);
        globalThis.HordeBundledContent?.update(authored);
        const bundled = upgradeWorldSchemaData(authored, { source: 'bundled' }).world;
        (bundled.locations || []).forEach(location => {
            delete location.danger;
            delete location.prosperity;
            delete location.simulateDanger;
            delete location.simulateProsperity;
        });
        return bundled;
    } catch (error) {
        console.error(`Bundled world “${world?.name || 'Untitled'}” could not be upgraded:`, error);
        return world;
    }
}

function normalizeWorldDirectoryData(world) {
    if (!world) return world;
    world.regions = (Array.isArray(world.regions) ? world.regions : [])
        .filter(isPlainObject).map((region, index) => ({
            ...region,
            id: String(region.id || `reg_${worldDirectorySlug(region.name, String(index + 1))}`).slice(0, 100),
            name: String(region.name || 'Unnamed region').slice(0, 120),
            description: String(region.description || '').slice(0, 1200),
            tags: (Array.isArray(region.tags) ? region.tags : []).map(String).filter(Boolean).slice(0, 30)
        }));
    const regionByName = new Map(world.regions.map(region => [region.name.trim().toLowerCase(), region]));
    (world.locations || []).forEach(location => {
        const legacyName = String(location.region || '').trim();
        let region = world.regions.find(item => item.id === location.regionId)
            || regionByName.get(legacyName.toLowerCase());
        if (!region && legacyName) {
            const base = `reg_${worldDirectorySlug(legacyName, 'region')}`;
            let id = base;
            let suffix = 2;
            while (world.regions.some(item => item.id === id)) id = `${base}_${suffix++}`;
            region = { id, name: legacyName.slice(0, 120), description: '', tags: [] };
            world.regions.push(region);
            regionByName.set(legacyName.toLowerCase(), region);
        }
        location.regionId = region?.id || '';
        location.region = region?.name || legacyName;
        location.tags = (Array.isArray(location.tags) ? location.tags : []).map(String).filter(Boolean).slice(0, 30);
        location.exits = (Array.isArray(location.exits) ? location.exits : []).map(exit => {
            const record = typeof exit === 'string' ? { text: exit } : { ...(exit || {}) };
            const target = (0, ports.getLocationRef)(world, record.targetLocationId || (0, ports.getExitTargetName)(record));
            if (target) record.targetLocationId = target.id;
            if (!record.text && target) record.text = `${record.direction ? `${record.direction} ` : ''}to ${target.name}`;
            record.mode = normalizeWorldTravelMode(record.mode);
            record.travelTime = Math.max(0, Math.min(100000, Number(record.travelTime) || 0));
            record.routeName = String(record.routeName || '').slice(0, 160);
            record.cost = String(record.cost || '').slice(0, 120);
            record.requiredItem = String(record.requiredItem || '').trim().slice(0, 160);
            record.allowCheckUnlock = record.allowCheckUnlock === true;
            record.isOneWay = record.isOneWay === true;
            return record;
        });
    });
    (0, ports.ensureWorldDoorIds)(world);

    world.groups = (Array.isArray(world.groups) ? world.groups : [])
        .filter(isPlainObject).map((group, index) => ({
            id: String(group.id || `grp_${worldDirectorySlug(group.name, String(index + 1))}`).slice(0, 100),
            name: String(group.name || 'Unnamed group').slice(0, 120),
            type: ['household', 'family', 'organization', 'crew', 'other'].includes(group.type) ? group.type : 'household',
            description: String(group.description || '').slice(0, 1200),
            homeLocationId: (0, ports.getLocationRef)(world, group.homeLocationId)?.id || '',
            tags: (Array.isArray(group.tags) ? group.tags : []).map(String).filter(Boolean).slice(0, 30)
        }));
    const groupIds = new Set(world.groups.map(group => group.id));
    (world.entities || []).forEach(entity => {
        // Repair malformed legacy records, including the v16 New Person click
        // regression where a PointerEvent was serialized into `type`.
        const authoredType = typeof entity.type === 'string' ? entity.type.trim().toLowerCase() : '';
        entity.type = ['item', 'object', 'prop'].includes(authoredType) ? 'item'
            : authoredType === 'interactable' ? 'interactable' : 'npc';
        entity.persona = String(entity.persona || '').slice(0, 6000);
        // Older worlds did not have this opt-in. Never infer playability from
        // importance, a persona, or the simulation tier.
        entity.playable = entity.type === 'npc' && entity.playable === true;
        const inferredDepth = entity.isMajor ? 'core'
            : (entity.persona || entity.goal || (entity.schedule || []).length ? 'recurring' : 'background');
        entity.simulationDepth = ports.WORLD_DIRECTORY_DEPTHS.includes(entity.simulationDepth)
            ? entity.simulationDepth : inferredDepth;
        // Keep the old engine flag as a compatibility projection. Persona is no
        // longer gated by it; the tier only controls context priority.
        entity.isMajor = entity.simulationDepth === 'core';
        entity.groupIds = [...new Set((Array.isArray(entity.groupIds) ? entity.groupIds : [])
            .map(String).filter(id => groupIds.has(id)))].slice(0, 30);
        if (entity.householdId && groupIds.has(entity.householdId) && !entity.groupIds.includes(entity.householdId)) {
            entity.groupIds.unshift(entity.householdId);
        }
        entity.householdId = entity.groupIds.find(id => world.groups.find(group => group.id === id)?.type === 'household') || '';
        entity.tags = (Array.isArray(entity.tags) ? entity.tags : []).map(String).filter(Boolean).slice(0, 30);
    });
    return world;
}

function worldDirectoryRecord(kind, id) {
    const world = ports.state.editingWorld;
    if (kind === 'region') return (world?.regions || []).find(item => item.id === id);
    if (kind === 'location') return (world?.locations || []).find(item => item.id === id);
    return (world?.entities || []).find(item => item.id === id);
}

function worldLocationLineage(world, location) {
    const path = [];
    const seen = new Set([location?.id]);
    let cursor = location;
    while (cursor?.parentLocationId) {
        const parent = (0, ports.getLocationRef)(world, cursor.parentLocationId);
        if (!parent || seen.has(parent.id)) break;
        path.unshift(parent);
        seen.add(parent.id);
        cursor = parent;
    }
    return path;
}

function worldLocationDirectChildren(world, locationId) {
    return (world?.locations || []).filter(location => location.parentLocationId === locationId)
        .sort((a, b) => String(a.mapFloor || '').localeCompare(String(b.mapFloor || ''), undefined, { numeric: true })
            || String(a.name || '').localeCompare(String(b.name || '')));
}

function worldDirectoryUsedBy(kind, id) {
    const world = ports.state.editingWorld;
    if (!world || !id) return [];
    const found = [];
    if (kind === 'region') {
        (world.locations || []).forEach(location => {
            if (location.regionId === id) found.push(`Contains ${location.name || location.id}`);
        });
    } else if (kind === 'location') {
        (world.locations || []).forEach(location => {
            if (location.id !== id && location.parentLocationId === id) found.push(`Contains ${location.name}`);
            if ((location.exits || []).some(exit => (0, ports.getLocationRef)(world, exit?.targetLocationId || (0, ports.getExitTargetName)(exit))?.id === id)) found.push(`Exit from ${location.name}`);
        });
        (world.entities || []).forEach(entity => {
            if (entity.homeLocation === id) found.push(`Home of ${entity.name}`);
            if (entity.startLocation === id) found.push(`Starting place of ${entity.name}`);
            if ((entity.schedule || []).some(block => block.locationId === id)) found.push(`Schedule for ${entity.name}`);
        });
        (world.startingLives || []).forEach(life => { if (life.startLocationId === id) found.push(`Starting life: ${life.name}`); });
    } else {
        (world.relationships || []).forEach(relation => {
            if (relation.a === id || relation.b === id) {
                const otherId = relation.a === id ? relation.b : relation.a;
                found.push(`Relationship with ${(world.entities || []).find(entity => entity.id === otherId)?.name || otherId}`);
            }
        });
    }
    return [...new Set(found)];
}

async function syncEditedWorldStructure(world) {
    if (!world || ports.state.editingWorld !== world) return;
    await (0, ports.ensureWorldLoreModules)();
    if (ports.state.editingWorld !== world) return;
    const lore = globalThis.HordeWorldLore;
    if (world.worldStructure) {
        if (lore.structureStatus(world).state !== 'current') queueWorldStructureSync(world);
        return;
    }
    const saved = ports.state.worlds.find(candidate => candidate.id === world.id);
    if (!saved) return void queueWorldStructureSync(world);
    const comparableSaved = (0, ports.safeJsonClone)(saved);
    lore.migrate(comparableSaved);
    (0, ports.normalizeAuthoredWorld)(comparableSaved);
    (0, ports.ensureWorldDoorIds)(comparableSaved);
    if (lore.fingerprint(world) !== lore.fingerprint(comparableSaved)) queueWorldStructureSync(world);
}

function queueWorldStructureSync(world) {
    const revision = ++ports.worldStructureSyncRevision;
    ports.pendingWorldStructureSyncWorld = world;
    ports.pendingWorldStructureSync = (async () => {
        await (0, ports.ensureWorldLoreModules)();
        if (ports.state.editingWorld !== world || revision !== ports.worldStructureSyncRevision) return;
        // This index contains generated place data only. Authored locations,
        // manual lore and AI proposals remain untouched.
        (0, ports.ensureWorldDoorIds)(world);
        globalThis.HordeWorldLore.generate(world);
        (0, ports.renderWorldStructureStatus)();
    })();
    ports.pendingWorldStructureSync.catch(error => (0, ports.showToast)(`World structure could not be updated: ${error.message || error}`, 'error'));
    return ports.pendingWorldStructureSync;
}

function validateWorldPathways(world) {
    const warnings = [];
    if (!world.locations || world.locations.length === 0) return warnings;

    const key = value => String(value || '').trim().toLowerCase();
    const refs = new Map();
    const edges = new Map();
    for (const place of world.locations) {
        for (const ref of [key(place.name), key(place.id)].filter(Boolean)) {
            if (refs.has(ref) && refs.get(ref) !== place) warnings.push('Ambiguous place reference “' + ref + '”. Use unique names and IDs.');
            else refs.set(ref, place);
        }
        edges.set(place, new Set());
    }
    const missing = world.locations.filter(place => !String(place.description || '').trim());
    if (missing.length) warnings.push('Add room descriptions (' + missing.length + ') — ' + missing.slice(0,6).map(p=>p.name).join(', '));
    const pairs = [];
    for (const place of world.locations) {
        const parent = refs.get(key(place.parentLocationId));
        if (place.parentLocationId && !parent) warnings.push(place.name + ' has a missing parent location.');
        const chain = new Set([place]);
        for (let node = parent; node; node = refs.get(key(node.parentLocationId))) {
            if (chain.has(node)) {
                warnings.push('Circular location hierarchy at ' + place.name);
                break;
            }
            chain.add(node);
        }
        for (const exit of place.exits || []) {
            const target = ports.getExitTargetName(exit);
            const dest = refs.get(key(target));
            if (!dest) warnings.push(place.name + ' has an unresolved exit to ' + (target || 'an unnamed place') + '.');
            else {
                edges.get(place).add(dest);
                if (!exit?.isOneWay) pairs.push([place,dest]);
            }
        }
    }
    for (const [source,dest] of pairs) {
        if (!edges.get(dest).has(source)) warnings.push(source.name + ' → ' + dest.name + ' has no direct return. Add an exit or mark it one-way.');
    }
    const start = world.startLocationId ? refs.get(key(world.startLocationId)) : world.locations[0];
    if (!start) warnings.push('Choose a valid starting location.');
    else {
        const seen = new Set([start]);
        for (const node of seen) for (const target of edges.get(node)) seen.add(target);
        const isolated = world.locations.filter(p=>!seen.has(p));
        if (isolated.length) warnings.push('No explicit route from ' + start.name + ' (' + isolated.length + ') — ' + isolated.slice(0,8).map(p=>p.name).join(', '));
    }
    for (const npc of world.entities || []) {
        if (npc.type !== 'npc') continue;
        for (const stop of [npc.startLocation, ...(Array.isArray(npc.schedule) ? npc.schedule.map(b=>b?.locationId || b?.location) : [])]) {
            if (stop && !refs.has(key(stop))) warnings.push(npc.name + ' has an unknown stop — ' + stop);
        }
    }
    return warnings;
}

function validateWorldData(value, label = 'World', { clone = true } = {}) {
    (0, ports.requirePlainObject)(value, label);
    globalThis.HordeWorldLore?.validateShape(value);
    if (value.actionRules !== undefined) {
        ports.requirePlainObject(value.actionRules, `${label} action rules`);
        const { unified, minutes, minutePlans, water } = value.actionRules;
        if (water !== undefined) {
            ports.requirePlainObject(water, label + ' swimming rules');
            for (const name of ['depth','tides','stamina','clothes','npc'])
                if (water[name] !== undefined && typeof water[name] !== 'boolean')
                    throw new Error(label + ' swimming rule ' + name + ' must be true or false');
        }
        if (minutePlans !== undefined && typeof minutePlans !== 'boolean')
            throw new Error(`${label} minute plan resolution must be true or false`);
        if (unified !== undefined && typeof unified !== 'boolean')
            throw new Error(`${label} local command setting must be true or false`);
        if (minutes !== undefined && (!Number.isInteger(minutes) || minutes < 0 || minutes > 60))
            throw new Error(`${label} action time must be 0–60 whole minutes`);
    }
    (0, ports.requireString)(value.name, `${label} name`, { max: 300 });
    (0, ports.requireSafeId)(value.id, `${label} id`, { optional: true });
    ['description', 'dmPrompt', 'intro', 'model', 'authorNote', 'narrationStyle'].forEach(key =>
        (0, ports.requireString)(value[key], `${label} ${key}`, { optional: true }));
    (0, ports.requireString)(value.banner, `${label} banner`, { optional: true, max: 2_000_000 });
    (0, ports.requireArray)(value.locations, `${label} locations`, { max: 2000 });
    if (Array.isArray(value.entities) && value.actionRules?.residents !== undefined)
        globalThis.HordeRpgSimulation?.validate(value);
    if (!value.locations.length) throw new Error(`${label} needs at least one location`);
    value.locations.forEach((loc, index) => {
        (0, ports.requirePlainObject)(loc, `${label} location ${index + 1}`);
        (0, ports.requireString)(loc.name, `${label} location ${index + 1} name`, { max: 300 });
        (0, ports.requireSafeId)(loc.id, `${label} location ${index + 1} id`, { optional: true });
        ['description', 'region', 'mapType', 'parentLocationId', 'mapFloor', 'mapWater'].forEach(key =>
            (0, ports.requireString)(loc[key], `${label} location ${index + 1} ${key}`, { optional: true }));
        if (loc.visuals !== undefined) {
            (0, ports.requirePlainObject)(loc.visuals, `${label} location ${index + 1} visuals`);
            ['backgroundAssetId', 'backgroundPosition', 'illustration', 'terrain'].forEach(key =>
                (0, ports.requireString)(loc.visuals[key], `${label} location ${index + 1} visuals ${key}`, { optional: true, max: 200 }));
        }
        (0, ports.requireArray)(loc.exits, `${label} location ${index + 1} exits`, { optional: true, max: 500 });
        (loc.exits || []).forEach((exit, exitIndex) => {
            if (typeof exit === 'string') return (0, ports.requireString)(exit, `${label} location ${index + 1} exit ${exitIndex + 1}`, { max: 1000 });
            (0, ports.requirePlainObject)(exit, `${label} location ${index + 1} exit ${exitIndex + 1}`);
            (0, ports.requireString)(exit.text, `${label} location ${index + 1} exit ${exitIndex + 1} text`, { max: 1000 });
            if (exit.travelTime !== undefined && (!Number.isFinite(Number(exit.travelTime)) || Number(exit.travelTime) < 0)) {
                throw new Error(`${label} location ${index + 1} exit ${exitIndex + 1} travel time is invalid`);
            }
            if (exit.fare !== undefined) {
                (0, ports.requirePlainObject)(exit.fare, `${label} location ${index + 1} exit ${exitIndex + 1} fare`);
                (0, ports.requireString)(exit.fare.resourceId, `${label} location ${index + 1} exit ${exitIndex + 1} fare resourceId`, { max: 120 });
                if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,119}$/.test(exit.fare.resourceId)
                    || !Number.isSafeInteger(exit.fare.amount) || exit.fare.amount <= 0
                    || Object.keys(exit.fare).some(key => !['resourceId', 'amount'].includes(key)))
                    throw new Error(`${label} location ${index + 1} exit ${exitIndex + 1} fare is invalid`);
                if (String(exit.cost || '').trim())
                    throw new Error(`${label} location ${index + 1} exit ${exitIndex + 1} cannot combine a typed fare with legacy cost text`);
            }
        });
    });
    (0, ports.requireArray)(value.entities, `${label} entities`, { optional: true, max: 5000 });
    (0, ports.requireArray)(value.reactionRules, `${label} reaction rules`, { optional: true, max: 32 });
    (value.reactionRules || []).forEach((rule, index) => {
        const name = `${label} reaction rule ${index + 1}`;
        (0, ports.requirePlainObject)(rule, name);
        (0, ports.requireString)(rule.id, `${name} id`, { optional: true, max: 100 });
        (0, ports.requirePlainObject)(rule.on, `${name} on`);
        if (!Object.keys(rule.on).length || Object.keys(rule.on).some(key =>
            !['channel', 'kind', 'tag'].includes(key)))
            throw new Error(`${name} has invalid observation match`);
        Object.entries(rule.on).forEach(([key, entry]) =>
            (0, ports.requireString)(entry, `${name} on ${key}`, { max: 80 }));
        (0, ports.requireArray)(rule.when, `${name} when`, { optional: true, max: 12 });
        (rule.when || []).forEach((predicate, predicateIndex) => {
            (0, ports.requirePlainObject)(predicate, `${name} predicate ${predicateIndex + 1}`);
            if (!['need', 'personality', 'relationship', 'obligation',
                'motivation', 'local_danger', 'known_news', 'time_window']
                .includes(predicate.source))
                throw new Error(`${name} has invalid predicate source`);
            if (predicate.key !== undefined)
                (0, ports.requireString)(predicate.key, `${name} predicate key`, { max: 120 });
        });
        const goal = typeof rule.goal === 'string' ? { goal: rule.goal } : rule.goal;
        (0, ports.requirePlainObject)(goal, `${name} goal`);
        (0, ports.requireString)(goal.goal, `${name} goal text`, { max: 200 });
        for (const field of ['priority', 'urgency'])
            if (goal[field] !== undefined && (!Number.isFinite(goal[field])
                || goal[field] < 0 || goal[field] > 100))
                throw new Error(`${name} ${field} is invalid`);
        if (goal.completion !== undefined)
            (0, ports.requirePlainObject)(goal.completion, `${name} completion`);
        if (rule.expiresAfterTurns !== undefined && (!Number.isInteger(rule.expiresAfterTurns)
            || rule.expiresAfterTurns < 1 || rule.expiresAfterTurns > 10000))
            throw new Error(`${name} expiry is invalid`);
    });
    (value.entities || []).forEach((entity, index) => {
        (0, ports.requirePlainObject)(entity, `${label} entity ${index + 1}`);
        (0, ports.requireString)(entity.name, `${label} entity ${index + 1} name`, { max: 300 });
        (0, ports.requireSafeId)(entity.id, `${label} entity ${index + 1} id`, { optional: true });
        const actor = `${label} entity ${index + 1}`;
        ports.requireString(entity.playerLabel, `${actor} visible label`, { optional: true, max: 120 });
        ports.requireString(entity.playerDescription, `${actor} visible description`, { optional: true, max: 1000 });
        ports.requireString(entity.speechStyle, `${actor} dialogue style`, { optional: true });
        for (const field of ['knownToPlayer', 'sparringPartner'])
            if (entity[field] !== undefined && typeof entity[field] !== 'boolean')
                throw new Error(`${actor} ${field} must be true or false`);
        ports.requireArray(entity.dialogueTopics, `${actor} conversation topics`, { optional: true, max: 50 });
        (entity.dialogueTopics || []).forEach((entry, i) => {
            const topic = `${actor} conversation topic ${i + 1}`;
            ports.requirePlainObject(entry, topic);
            ports.requireString(entry.topic, `${topic} label`, { max: 120 });
            ports.requireString(entry.reply, `${topic} reply`, { max: 2000 });
        });
        ['description', 'persona', 'type', 'startLocation', 'homeLocation', 'goal', 'agenda', 'goalAutonomy'].forEach(key =>
            (0, ports.requireString)(entity[key], `${label} entity ${index + 1} ${key}`, { optional: true }));
        if (Array.isArray(entity.interactable?.transitions)) {
            entity.interactable.transitions.forEach((transition, stepIndex) => {
                const name = `${label} entity ${index + 1} transition ${stepIndex + 1}`;
                (0, ports.requireString)(transition?.actionLabel, `${name} action label`, { optional: true, max: 120 });
                (0, ports.requireString)(transition?.resultText, `${name} result text`, { optional: true, max: 800 });
                if (transition?.explicitChoice !== undefined && typeof transition.explicitChoice !== 'boolean')
                    throw new Error(`${name} explicit choice must be true or false`);
            });
        }
        if (entity.visuals !== undefined) {
            (0, ports.requirePlainObject)(entity.visuals, `${label} entity ${index + 1} visuals`);
            ['portraitAssetId', 'portraitPosition', 'dialogueColor'].forEach(key =>
                (0, ports.requireString)(entity.visuals[key], `${label} entity ${index + 1} visuals ${key}`, { optional: true, max: 200 }));
        }
        (0, ports.requireArray)(entity.goalSteps, `${label} entity ${index + 1} goal steps`, { optional: true, max: 20 });
        (entity.goalSteps || []).forEach((step, stepIndex) =>
            (0, ports.requireString)(step, `${label} entity ${index + 1} goal step ${stepIndex + 1}`, { max: 1000 }));
        const validateGoalActions = (steps, name) => {
            (0, ports.requireArray)(steps, name, { optional: true, max: 20 });
            (steps || []).forEach((step, stepIndex) => {
                const stepLabel = `${name} ${stepIndex + 1}`;
                (0, ports.requirePlainObject)(step, stepLabel);
                (0, ports.requireString)(step.label, `${stepLabel} label`, { max: 160 });
                (0, ports.requirePlainObject)(step.effect, `${stepLabel} effect`);
                if (!['item_transfer', 'interactable_transition', 'actor_move'].includes(step.effect.type)
                    && !globalThis.HordeEffectRegistry?.technicalEffects
                        ?.get(step.effect.type)?.npcAction)
                    throw new Error(`${stepLabel} has an unsupported effect`);
                (0, ports.requirePlainObject)(step.effect.payload, `${stepLabel} payload`);
            });
        };
        validateGoalActions(entity.goalActionSteps, `${label} entity ${index + 1} goal actions`);
        for (const field of ['goalPriority', 'goalUrgency'])
            if (entity[field] !== undefined && (!Number.isFinite(entity[field])
                || entity[field] < 0 || entity[field] > 100))
                throw new Error(`${label} entity ${index + 1} ${field} is invalid`);
        if (entity.goalCompletion !== undefined)
            (0, ports.requirePlainObject)(entity.goalCompletion, `${label} entity ${index + 1} goal completion`);
        (0, ports.requireArray)(entity.goalPool, `${label} entity ${index + 1} goal pool`, { optional: true, max: 20 });
        (entity.goalPool || []).forEach((entry, poolIndex) => {
            const poolLabel = `${label} entity ${index + 1} goal pool ${poolIndex + 1}`;
            if (typeof entry === 'string') return (0, ports.requireString)(entry, poolLabel, { max: 200 });
            (0, ports.requirePlainObject)(entry, poolLabel);
            (0, ports.requireString)(entry.goal, `${poolLabel} goal`, { max: 200 });
            for (const field of ['priority', 'urgency', 'difficulty'])
                if (entry[field] !== undefined && (!Number.isFinite(entry[field])
                    || entry[field] < 0 || entry[field] > 100))
                    throw new Error(`${poolLabel} ${field} is invalid`);
            validateGoalActions(entry.actionSteps, `${poolLabel} actions`);
            if (entry.completion !== undefined)
                (0, ports.requirePlainObject)(entry.completion, `${poolLabel} completion`);
            (0, ports.requireArray)(entry.priorityRules, `${poolLabel} priority rules`, { optional: true, max: 12 });
            (entry.priorityRules || []).forEach((rule, ruleIndex) => {
                const ruleLabel = `${poolLabel} priority rule ${ruleIndex + 1}`;
                (0, ports.requirePlainObject)(rule, ruleLabel);
                if (!['need', 'personality', 'relationship', 'obligation',
                    'motivation', 'local_danger', 'known_news', 'time_window']
                    .includes(rule.source) || !Number.isFinite(rule.weight)
                    || Math.abs(rule.weight) > 50)
                    throw new Error(`${ruleLabel} is invalid`);
                if (rule.key !== undefined)
                    (0, ports.requireString)(rule.key, `${ruleLabel} key`, { max: 120 });
            });
        });
        (0, ports.requireArray)(entity.secrets, `${label} entity ${index + 1} secrets`, { optional: true, max: 1000 });
        (entity.secrets || []).forEach((secret, secretIndex) => {
            (0, ports.requirePlainObject)(secret, `${label} entity ${index + 1} secret ${secretIndex + 1}`);
            ['label', 'hint', 'truth'].forEach(key => (0, ports.requireString)(secret[key], `${label} entity ${index + 1} secret ${secretIndex + 1} ${key}`, { optional: true }));
        });
        (0, ports.requireArray)(entity.schedule, `${label} entity ${index + 1} schedule`, { optional: true, max: 1000 });
        (entity.schedule || []).forEach((block, blockIndex) => {
            (0, ports.requirePlainObject)(block, `${label} entity ${index + 1} schedule ${blockIndex + 1}`);
            ['time', 'locationId', 'activity'].forEach(key => (0, ports.requireString)(block[key], `${label} entity ${index + 1} schedule ${blockIndex + 1} ${key}`, { optional: true, max: 1000 }));
        });
    });
    if (value.presentation !== undefined) {
        (0, ports.requirePlainObject)(value.presentation, `${label} presentation`);
        ['mode', 'artStyle', 'artDirection', 'accent', 'mapSkinAssetId', 'imageProvider', 'imageModel'].forEach(key =>
            (0, ports.requireString)(value.presentation[key], `${label} presentation ${key}`, { optional: true, max: key === 'artDirection' ? 4000 : 500 }));
        if (value.presentation.enabled !== undefined && typeof value.presentation.enabled !== 'boolean') {
            throw new Error(`${label} presentation enabled setting is invalid`);
        }
    }
    (0, ports.requireArray)(value.mediaAssets, `${label} media assets`, { optional: true, max: ports.WORLD_MEDIA_ASSET_LIMIT });
    let mediaBytes = 0;
    (value.mediaAssets || []).forEach((asset, index) => {
        (0, ports.requirePlainObject)(asset, `${label} media asset ${index + 1}`);
        (0, ports.requireSafeId)(asset.id, `${label} media asset ${index + 1} id`);
        ['kind', 'label', 'hash', 'model', 'prompt'].forEach(key =>
            (0, ports.requireString)(asset[key], `${label} media asset ${index + 1} ${key}`, { optional: true, max: key === 'prompt' ? 8000 : 500 }));
        (0, ports.requireString)(asset.data, `${label} media asset ${index + 1} image data`, { max: ports.WORLD_MEDIA_ASSET_BYTES_LIMIT });
        if (!/^data:image\/[a-z0-9.+-]+(?:;[^,]*)?,/i.test(asset.data)) {
            throw new Error(`${label} media asset ${index + 1} is not an embedded image`);
        }
        mediaBytes += asset.data.length;
        if (mediaBytes > 512_000_000) throw new Error(`${label} embedded media is larger than 512 MB`);
    });
    (0, ports.validateLorebook)(value.lorebook, `${label} lorebook`);
    if (value.hudConfig !== undefined) {
        (0, ports.requirePlainObject)(value.hudConfig, `${label} HUD settings`);
        (0, ports.requireArray)(value.hudConfig.stats, `${label} HUD stats`, { optional: true, max: 500 });
        (value.hudConfig.stats || []).forEach((stat, index) => {
            (0, ports.requirePlainObject)(stat, `${label} HUD stat ${index + 1}`);
            (0, ports.requireSafeId)(stat.id, `${label} HUD stat ${index + 1} id`);
            (0, ports.requireString)(stat.name, `${label} HUD stat ${index + 1} name`, { max: 300 });
            (0, ports.requireString)(stat.color, `${label} HUD stat ${index + 1} color`, { optional: true, max: 100 });
            ['value', 'min', 'max'].forEach(key => {
                if (stat[key] !== undefined && (!Number.isFinite(Number(stat[key])) || Math.abs(Number(stat[key])) > 1e12)) {
                    throw new Error(`${label} HUD stat ${index + 1} ${key} is invalid`);
                }
            });
        });
    }
    if (value.gameRules !== undefined) {
        (0, ports.requirePlainObject)(value.gameRules, `${label} game rules`);
        ['profileId', 'vitalStatId', 'currencyStatId', 'currencyName', 'zeroHpMode'].forEach(key =>
            (0, ports.requireString)(value.gameRules[key], `${label} game rules ${key}`, { optional: true, max: 100 }));
        if (value.gameRules.profileId !== undefined
            && value.gameRules.profileId !== 'custom'
            && !Object.prototype.hasOwnProperty.call(ports.WORLD_RULE_PROFILES, value.gameRules.profileId)) {
            throw new Error(`${label} game rules profile is invalid`);
        }
        if (value.gameRules.modules !== undefined) {
            (0, ports.requirePlainObject)(value.gameRules.modules, `${label} game rule modules`);
            Object.entries(value.gameRules.modules).forEach(([key, enabled]) => {
                if (!ports.WORLD_RULE_MODULE_KEYS.includes(key) || typeof enabled !== 'boolean') {
                    throw new Error(`${label} game rule module ${key} is invalid`);
                }
            });
        }
        globalThis.HordeUniversalChecks?.validateRules(value.gameRules.universalChecks);
        globalThis.HordeDynamicObjectDiscovery?.validateConfig(value.gameRules.dynamicObjectDiscovery);
        if (value.gameRules.objectSemantics !== undefined)
            globalThis.HordeContextualObjectResolution?.validateRules(value.gameRules.objectSemantics);
        if (value.gameRules.zeroHpMode !== undefined && !['fail_forward', 'lethal'].includes(value.gameRules.zeroHpMode)) {
            throw new Error(`${label} game rules zero HP mode is invalid`);
        }
    }
    return clone ? (0, ports.safeJsonClone)(value) : value;
}

function normalizeBuilderEntityLocations(generated, existingWorld = null) {
    const world = (0, ports.safeJsonClone)(generated);
    const locations = [...(existingWorld?.locations || []), ...(world.locations || [])];
    const valid = reference => locations.some(location => location.id === reference
        || location.name === reference);
    for (const entity of world.entities || []) {
        if (entity.type === 'npc' && entity.locationId && !entity.startLocation)
            entity.startLocation = entity.locationId;
        for (const field of entity.type === 'npc'
            ? ['startLocation', 'homeLocation', 'locationId'] : ['startLocation', 'locationId']) {
            if (entity[field] && !valid(entity[field]))
                throw new Error(`Entity ${entity.name || entity.id || 'unnamed'} has an unknown ${field}: ${entity[field]}`);
        }
    }
    return world;
}
return {
    normalizeWorldTravelMode,
    formatWorldTravelMode,
    worldDirectorySlug,
    worldSchemaVersion,
    uniqueWorldRecordId,
    upgradeWorldSchemaData,
    upgradeBundledWorldDefinition,
    normalizeWorldDirectoryData,
    worldDirectoryRecord,
    worldLocationLineage,
    worldLocationDirectChildren,
    worldDirectoryUsedBy,
    syncEditedWorldStructure,
    queueWorldStructureSync,
    validateWorldPathways,
    validateWorldData,
    normalizeBuilderEntityLocations
};
}
const api = Object.freeze({ create });
root.HordeWorldEditorDefinition = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
