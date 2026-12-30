/* Living Worlds: architect. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function worldArchitectSnapshot(world) {
    const copy = (0, ports.safeJsonClone)(world || {});
    delete copy.architectJob;
    delete copy.architectUndo;
    return copy;
}

function worldArchitectFingerprint(world) {
    const text = JSON.stringify(worldArchitectSnapshot(world));
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
}

function worldArchitectRequestedCounts(request) {
    const out = { regions: 0, locations: 0, rooms: 0, people: 0, items: 0, groups: 0, factions: 0, lore: 0 };
    const aliases = [
        ['rooms', /(?:add|create|make|build|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?rooms?\b/gi],
        ['locations', /(?:add|create|make|build|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?(?:locations?|places?)\b/gi],
        ['people', /(?:add|create|make|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?(?:characters?|npcs?|people|persons?)\b/gi],
        ['items', /(?:add|create|make|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?(?:items?|objects?)\b/gi],
        ['regions', /(?:add|create|make|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?regions?\b/gi],
        ['groups', /(?:add|create|make|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?(?:groups?|households?|organizations?)\b/gi],
        ['factions', /(?:add|create|make|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?factions?\b/gi],
        ['lore', /(?:add|create|make|include|generate)?\s*(\d{1,4})\s+(?:new\s+)?(?:lore entries|lorebooks?|lore)\b/gi]
    ];
    aliases.forEach(([key, pattern]) => {
        for (const match of String(request || '').matchAll(pattern)) out[key] += Math.min(2000, Number(match[1]) || 0);
    });
    return out;
}

function worldArchitectCountRecords(world) {
    const locations = Array.isArray(world?.locations) ? world.locations : [];
    const entities = Array.isArray(world?.entities) ? world.entities : [];
    return {
        regions: (world?.regions || []).length,
        // Rooms are tracked separately so “10 locations and 100 rooms” has a
        // meaningful, satisfiable exact-count contract rather than counting
        // every room twice.
        locations: locations.filter(item => item.mapType !== 'room').length,
        rooms: locations.filter(item => item.mapType === 'room').length,
        people: entities.filter(item => item.type === 'npc').length,
        items: entities.filter(item => item.type === 'item').length,
        groups: (world?.groups || []).length,
        factions: (world?.factions || []).length,
        lore: (world?.lorebook || []).length
    };
}

function defaultWorldArchitectPlan(world, request, options = {}) {
    const counts = worldArchitectRequestedCounts(request);
    const batchSize = Math.max(4, Math.min(25, Number(options.batchSize) || 12));
    const units = [];
    Object.entries(counts).forEach(([kind, count]) => {
        for (let offset = 0; offset < count; offset += batchSize) {
            const amount = Math.min(batchSize, count - offset);
            units.push({ kind, amount, offset });
        }
    });
    if (!units.length) units.push({ kind: options.scope || 'whole', amount: 0, offset: 0 });
    const batches = units.map((unit, index) => ({
        id: `batch_${index + 1}`,
        label: unit.amount ? `${unit.amount} ${unit.kind} (${unit.offset + 1}–${unit.offset + unit.amount})` : 'Requested world changes',
        instruction: unit.amount
            ? `Create exactly ${unit.amount} new ${unit.kind}. This batch covers requested records ${unit.offset + 1} through ${unit.offset + unit.amount}.`
            : String(request || '').trim(),
        expectedCounts: { regions: 0, locations: 0, rooms: 0, people: 0, items: 0, groups: 0, factions: 0, lore: 0, ...(unit.amount ? { [unit.kind]: unit.amount } : {}) }
    }));
    return {
        title: 'World expansion plan',
        summary: String(request || '').trim(),
        assumptions: ['Existing authored canon is preserved.', 'Every proposed change is staged and validated before apply.'],
        requestedCounts: counts,
        batches,
        estimatedCalls: batches.length
    };
}

function normalizeWorldArchitectPlan(raw, fallback) {
    const source = isPlainObject(raw) ? raw : {};
    const batches = Array.isArray(source.batches) ? source.batches.slice(0, 200).map((batch, index) => ({
        id: `batch_${index + 1}`,
        label: String(batch?.label || fallback.batches[index]?.label || `Batch ${index + 1}`).slice(0, 160),
        instruction: String(batch?.instruction || fallback.batches[index]?.instruction || fallback.summary).slice(0, 2000),
        expectedCounts: { ...(fallback.batches[index]?.expectedCounts || {}), ...(isPlainObject(batch?.expectedCounts) ? batch.expectedCounts : {}) }
    })) : [];
    // The deterministic plan owns explicit numeric promises. A planner may add
    // useful sequencing, but it may not silently shrink “100 rooms” to 12.
    const hasExactCounts = Object.values(fallback.requestedCounts).some(Boolean);
    // Exact-count work keeps deterministic, type-specific batches. Previously
    // an LLM could rename the “7 people” batch to “establish family structure”
    // while inheriting expectedCounts.people=7 by array position. It then quite
    // reasonably emitted groups and relationships, and our validator blamed
    // the model for producing zero characters. The planner may describe the
    // overall approach, but numeric batching is engine-owned.
    const planned = hasExactCounts ? fallback.batches : (batches.length ? batches : fallback.batches);
    return {
        title: String(source.title || fallback.title).slice(0, 160),
        summary: String(source.summary || fallback.summary).slice(0, 2000),
        assumptions: (Array.isArray(source.assumptions) ? source.assumptions : fallback.assumptions).map(item => String(item).slice(0, 300)).slice(0, 12),
        requestedCounts: fallback.requestedCounts,
        batches: planned,
        estimatedCalls: planned.length
    };
}

function normalizeWorldArchitectOperation(raw, index = 0) {
    if (!isPlainObject(raw)) return null;
    const token = value => String(value || '').trim().toLowerCase().replace(/[\s.-]+/g, '_');
    const aliases = {
        create_region: 'add_region', edit_region: 'update_region', modify_region: 'update_region',
        create_location: 'add_location', create_place: 'add_location', add_place: 'add_location',
        create_room: 'add_location', add_room: 'add_location', edit_location: 'update_location',
        update_place: 'update_location', edit_place: 'update_location', modify_location: 'update_location',
        link_locations: 'connect_locations', connect_location: 'connect_locations', add_connection: 'connect_locations',
        create_character: 'add_character', create_person: 'add_character', create_npc: 'add_character',
        add_npc: 'add_character', add_person: 'add_character', update_npc: 'update_character',
        update_person: 'update_character', edit_npc: 'update_character', edit_character: 'update_character',
        create_item: 'add_item', create_object: 'add_item', add_object: 'add_item', edit_item: 'update_item',
        create_group: 'add_group', create_household: 'add_group', create_family: 'add_group',
        add_household: 'add_group', add_family: 'add_group', add_organization: 'add_group',
        update_household: 'update_group', update_family: 'update_group', update_organization: 'update_group',
        edit_group: 'update_group', edit_household: 'update_group', edit_family: 'update_group',
        merge_households: 'merge_groups', merge_families: 'merge_groups',
        delete_household: 'delete_group', delete_family: 'delete_group',
        create_faction: 'add_faction', edit_faction: 'update_faction', modify_faction: 'update_faction',
        create_relationship: 'add_relationship', link_characters: 'add_relationship',
        create_lore: 'add_lore', add_lore_entry: 'add_lore', create_lore_entry: 'add_lore', edit_lore: 'update_lore'
    };
    const suppliedType = token(raw.type || raw.operation || raw.operationType || raw.op);
    let inferredSubject = token(raw.entityType || raw.entity_type || raw.resource || raw.kind || raw.subject || suppliedType);
    let type = aliases[suppliedType] || suppliedType;
    if (!ports.WORLD_ARCHITECT_OPERATION_TYPES.has(type)) {
        const actionAliases = { create: 'add', insert: 'add', new: 'add', edit: 'update', modify: 'update', set: 'update', remove: 'delete', link: 'add' };
        const subjectAliases = {
            npc: 'character', person: 'character', people: 'character', characters: 'character',
            place: 'location', room: 'room', object: 'item', household: 'group', family: 'group',
            organization: 'group', lore_entry: 'lore', connection: 'connection'
        };
        const action = actionAliases[token(raw.action || raw.verb)] || token(raw.action || raw.verb);
        const subject = subjectAliases[inferredSubject] || inferredSubject;
        const combined = subject === 'connection' && ['add', 'create', 'link'].includes(action)
            ? 'connect_locations'
            : `${action}_${subject}`;
        type = aliases[combined] || combined;
    }
    if (!ports.WORLD_ARCHITECT_OPERATION_TYPES.has(type)) return null;
    const nestedRecord = [raw.record, raw.character, raw.person, raw.npc, raw.entity, raw.location, raw.place,
        raw.room, raw.item, raw.group, raw.household, raw.family, raw.faction, raw.relationship, raw.lore,
        raw.data, raw.payload, raw.value, raw.details].find(isPlainObject);
    const flattened = (0, ports.safeJsonClone)(raw);
    ['type', 'operation', 'operationType', 'op', 'action', 'verb', 'entityType', 'entity_type', 'resource', 'kind', 'subject',
        'operationId', 'targetId', 'target', 'fields', 'changes', 'updates', 'reason'].forEach(key => delete flattened[key]);
    const nestedFields = [raw.fields, raw.changes, raw.updates].find(isPlainObject);
    const recordFields = nestedRecord && [nestedRecord.fields, nestedRecord.changes, nestedRecord.updates].find(isPlainObject);
    // Models commonly split an add operation into {record:{id},fields:{name}}
    // or wrap it as {character:{...}}. Merge those equivalent shapes here so
    // a valid record is not shown in review and then rejected during staging.
    const record = {
        ...flattened,
        ...(nestedFields ? (0, ports.safeJsonClone)(nestedFields) : {}),
        ...(nestedRecord ? (0, ports.safeJsonClone)(nestedRecord) : {}),
        ...(recordFields ? (0, ports.safeJsonClone)(recordFields) : {})
    };
    ['fields', 'changes', 'updates'].forEach(key => delete record[key]);
    if (!record.name) record.name = String(record.displayName || record.display_name || record.title || '').trim();
    const addTypesNeedingName = new Set(['add_region', 'add_location', 'add_character', 'add_item', 'add_group', 'add_faction']);
    if (addTypesNeedingName.has(type) && !record.name) {
        const meaningfulId = String(record.id || raw.id || '').trim()
            .replace(/^(?:ent|npc|char|person|item|loc|location|reg|region|grp|group|fac|faction)_+/i, '')
            .replace(/[_-]+/g, ' ').trim();
        if (meaningfulId && !/^\d+$/.test(meaningfulId)) {
            record.name = meaningfulId.replace(/\b\p{L}/gu, letter => letter.toUpperCase());
        }
    }
    if ([suppliedType, inferredSubject].some(value => value === 'room' || value === 'add_room' || value === 'create_room') && !record.mapType) record.mapType = 'room';
    if (type === 'add_group' && !record.type) {
        if ([suppliedType, inferredSubject].some(value => value.includes('household'))) record.type = 'household';
        else if ([suppliedType, inferredSubject].some(value => value.includes('family'))) record.type = 'family';
        else if ([suppliedType, inferredSubject].some(value => value.includes('organization'))) record.type = 'organization';
    }
    const clean = {
        type, operationId: String(raw.operationId || `op_${index + 1}`).slice(0, 100),
        id: String(raw.id || record.id || '').trim().slice(0, 100),
        targetId: String(raw.targetId || raw.target || '').trim().slice(0, 100),
        record,
        fields: nestedFields ? (0, ports.safeJsonClone)(nestedFields) : (type.startsWith('update_') ? (0, ports.safeJsonClone)(record) : {}),
        from: String(raw.from || '').trim().slice(0, 100), to: String(raw.to || '').trim().slice(0, 100),
        a: String(raw.a || '').trim().slice(0, 100), b: String(raw.b || '').trim().slice(0, 100),
        mode: String(raw.mode || '').trim().slice(0, 80), minutes: Number(raw.minutes ?? raw.travelTime) || 0,
        oneWay: raw.oneWay === true || raw.isOneWay === true,
        lockState: ['locked', 'unlocked', 'unknown'].includes(raw.lockState || record.lockState) ? (raw.lockState || record.lockState) : '',
        label: String(raw.label || '').trim().slice(0, 100), reason: String(raw.reason || '').trim().slice(0, 300),
        score: Number(raw.score) || 0, keyword: String(raw.keyword || '').trim().slice(0, 160),
        text: String(raw.text || '').trim().slice(0, 10000)
    };
    return clean;
}

function worldArchitectOperationCounts(operations) {
    const counts = { regions: 0, locations: 0, rooms: 0, people: 0, items: 0, groups: 0, factions: 0, lore: 0 };
    (operations || []).forEach(operation => {
        const op = normalizeWorldArchitectOperation(operation);
        if (!op) return;
        if (op.type === 'add_region') counts.regions++;
        if (op.type === 'add_location') counts[op.record.mapType === 'room' ? 'rooms' : 'locations']++;
        if (op.type === 'add_character') counts.people++;
        if (op.type === 'add_item') counts.items++;
        if (op.type === 'add_group') counts.groups++;
        if (op.type === 'add_faction') counts.factions++;
        if (op.type === 'add_lore') counts.lore++;
    });
    return counts;
}

function worldArchitectFind(records, ref) {
    const key = String(ref || '').trim().toLowerCase();
    return (records || []).find(record => String(record.id || '').toLowerCase() === key || String(record.name || '').trim().toLowerCase() === key);
}

function worldArchitectApplyFields(target, fields, allowed, policy) {
    if (policy === 'add_only') return 0;
    let changed = 0;
    allowed.forEach(key => {
        if (!(key in fields)) return;
        const old = target[key];
        const blank = old == null || old === '' || (Array.isArray(old) && !old.length);
        if (policy === 'fill_gaps' && !blank) return;
        target[key] = (0, ports.safeJsonClone)(fields[key]);
        changed++;
    });
    return changed;
}

function applyWorldArchitectOperation(world, input, policy = 'fill_gaps') {
    const op = normalizeWorldArchitectOperation(input);
    if (!op) return { applied: false, reason: 'Unsupported or malformed operation.' };
    const records = op.record;
    const strings = value => (Array.isArray(value) ? value : (typeof value === 'string' ? value.split(',') : []))
        .map(item => String(item || '').trim()).filter(Boolean);
    const idFor = (list, prefix, name) => op.id || records.id || `${prefix}_${(0, ports.worldDirectorySlug)(name, prefix)}`;
    const addRecord = (list, record, prefix) => {
        const existing = worldArchitectFind(list, record.id) || worldArchitectFind(list, record.name);
        if (existing) return { applied: true, idempotent: true, summary: `${record.name || record.id} already exists.` };
        if (!record.name) return { applied: false, reason: `${op.type} needs a name.` };
        list.push(record);
        return { applied: true, summary: `Added ${record.name}.` };
    };
    world.locations ||= []; world.entities ||= []; world.regions ||= []; world.groups ||= []; world.factions ||= []; world.lorebook ||= [];
    if (op.type === 'add_region') {
        const name = String(records.name || '').trim().slice(0, 300);
        return addRecord(world.regions, { id: idFor(world.regions, 'reg', name), name, description: String(records.description || '').slice(0, 4000), tags: strings(records.tags).slice(0, 30), ...(isPlainObject(records.access) ? { access: (0, ports.safeJsonClone)(records.access) } : {}) }, 'reg');
    }
    if (op.type === 'add_location') {
        const name = String(records.name || '').trim().slice(0, 300);
        const region = worldArchitectFind(world.regions, records.regionId || records.region);
        const parent = worldArchitectFind(world.locations, records.parentLocationId || records.parent);
        if ((records.regionId || records.region) && !region) return { applied: false, reason: `Missing region: ${records.regionId || records.region}` };
        if ((records.parentLocationId || records.parent) && !parent) return { applied: false, reason: `Missing parent location: ${records.parentLocationId || records.parent}` };
        const mapType = ports.WORLD_ARCHITECT_MAP_TYPES.has(records.mapType) ? records.mapType : (parent ? 'room' : 'area');
        const location = {
            id: idFor(world.locations, 'loc', name), name, description: String(records.description || '').slice(0, 6000),
            regionId: region?.id || parent?.regionId || '', region: region?.name || '', parentLocationId: parent?.id || '', mapType,
            tags: strings(records.tags).slice(0, 30), exits: []
        };
        for (const field of ['appearance', 'visualDescription', 'access']) if (records[field] !== undefined) location[field] = (0, ports.safeJsonClone)(records[field]);
        if (records.items !== undefined || records.contents !== undefined) location.items = strings(records.items || records.contents).slice(0, 100);
        return addRecord(world.locations, location, 'loc');
    }
    if (op.type === 'connect_locations') {
        const from = worldArchitectFind(world.locations, op.from || records.from);
        const to = worldArchitectFind(world.locations, op.to || records.to);
        if (!from || !to || from.id === to.id) return { applied: false, reason: 'Connection needs two existing, different locations.' };
        (0, ports.upsertWorldTravelConnection)(world, from, to, { mode: op.mode || records.mode || 'walk', travelTime: op.minutes || records.minutes || 1, isOneWay: op.oneWay || records.oneWay, routeName: records.routeName || '' });
        if (op.lockState) {
            const setLock = (origin, target) => {
                const exit = (origin.exits || []).find(item => (0, ports.getLocationRef)(world, item?.targetLocationId || (0, ports.getExitTargetName)(item))?.id === target.id);
                if (exit && typeof exit === 'object') exit.lockState = op.lockState;
            };
            setLock(from, to);
            if (!op.oneWay) setLock(to, from);
        }
        return { applied: true, summary: `Connected ${from.name} and ${to.name}.` };
    }
    if (op.type === 'add_character' || op.type === 'add_item') {
        const isItem = op.type === 'add_item';
        const name = String(records.name || '').trim().slice(0, 300);
        const place = worldArchitectFind(world.locations, records.startLocation || records.locationId);
        const home = worldArchitectFind(world.locations, records.homeLocation || records.homeLocationId) || place;
        if ((records.startLocation || records.locationId) && !place) return { applied: false, reason: `Missing location: ${records.startLocation || records.locationId}` };
        const record = {
            id: idFor(world.entities, isItem ? 'item' : 'npc', name), type: isItem ? 'item' : 'npc', name,
            description: String(records.description || '').slice(0, 6000), startLocation: place?.id || world.startLocationId || world.locations[0]?.id || '',
            tags: strings(records.tags).slice(0, 30)
        };
        if (!isItem) Object.assign(record, {
            persona: String(records.persona || '').slice(0, 6000), homeLocation: home?.id || record.startLocation,
            goal: String(records.goal || '').slice(0, 1000), goalSteps: strings(records.goalSteps).slice(0, 20),
            groupIds: strings(records.groupIds || records.groups).map(ref => worldArchitectFind(world.groups, ref)?.id).filter(Boolean).slice(0, 20),
            schedule: (Array.isArray(records.schedule) ? records.schedule : []).map(block => {
                const location = worldArchitectFind(world.locations, block?.locationId || block?.location);
                return location ? { ...(0, ports.safeJsonClone)(block), locationId: location.id } : null;
            }).filter(Boolean).slice(0, 30),
            simulationDepth: ['background', 'recurring', 'core'].includes(records.simulationDepth) ? records.simulationDepth : 'recurring'
        });
        if (!isItem) {
            const household = worldArchitectFind(world.groups, records.householdId || records.household);
            record.householdId = household?.id || record.groupIds.find(id => world.groups.some(group => group.id === id && group.type === 'household')) || '';
            if (record.householdId && !record.groupIds.includes(record.householdId)) record.groupIds.unshift(record.householdId);
        }
        return addRecord(world.entities, record, isItem ? 'item' : 'npc');
    }
    if (op.type === 'add_group' || op.type === 'add_faction') {
        const list = op.type === 'add_group' ? world.groups : world.factions;
        const prefix = op.type === 'add_group' ? 'grp' : 'fac';
        const name = String(records.name || '').trim().slice(0, 300);
        const home = op.type === 'add_group' && records.homeLocationId
            ? worldArchitectFind(world.locations, records.homeLocationId) : null;
        if (op.type === 'add_group' && records.homeLocationId && !home) return { applied: false, reason: `Missing group home location: ${records.homeLocationId}` };
        return addRecord(list, {
            id: idFor(list, prefix, name), name,
            type: String(records.type || (op.type === 'add_group' ? 'organization' : '')).slice(0, 80),
            description: String(records.description || '').slice(0, 5000), goal: String(records.goal || '').slice(0, 1000),
            tags: strings(records.tags).slice(0, 30), ...(op.type === 'add_group' ? { homeLocationId: home?.id || '' } : {})
        }, prefix);
    }
    if (op.type === 'update_group') {
        const target = worldArchitectFind(world.groups, op.targetId || op.id || records.id || records.name);
        if (!target) return { applied: false, reason: `Group update target not found: ${op.targetId || op.id || records.name}` };
        const fields = { ...records, ...op.fields };
        if ('homeLocationId' in fields && fields.homeLocationId && !worldArchitectFind(world.locations, fields.homeLocationId)) {
            return { applied: false, reason: `Missing group home location: ${fields.homeLocationId}` };
        }
        if ('type' in fields && !['household', 'family', 'organization', 'crew', 'other'].includes(fields.type)) fields.type = 'other';
        const changed = worldArchitectApplyFields(target, fields, ['name', 'type', 'description', 'homeLocationId', 'tags', 'secrets'], policy);
        if (changed && target.type !== 'household') {
            (world.entities || []).forEach(person => {
                if (person.householdId === target.id) person.householdId = (person.groupIds || []).find(id => world.groups.some(group => group.id === id && group.type === 'household')) || '';
            });
        }
        return changed ? { applied: true, summary: `Updated ${target.name}.` } : { applied: true, idempotent: true, summary: `No permitted gaps in ${target.name}.` };
    }
    if (op.type === 'merge_groups') {
        if (policy !== 'allow_edits') return { applied: false, reason: 'Merging groups requires the Allow safe edits policy.' };
        const source = worldArchitectFind(world.groups, op.from || records.from || records.sourceId);
        const target = worldArchitectFind(world.groups, op.to || records.to || records.targetId);
        if (!source || !target || source.id === target.id) return { applied: false, reason: 'Group merge needs two existing, different groups.' };
        const sourceName = source.name;
        (0, ports.mergeWorldGroupRecords)(world, source.id, target.id);
        return { applied: true, summary: `Merged ${sourceName} into ${target.name}.` };
    }
    if (op.type === 'delete_group') {
        if (policy !== 'allow_edits') return { applied: false, reason: 'Deleting a group requires the Allow safe edits policy.' };
        const target = worldArchitectFind(world.groups, op.targetId || op.id || records.id || records.name);
        if (!target) return { applied: false, reason: 'Group delete target not found.' };
        const name = target.name;
        (0, ports.removeWorldGroupRecord)(world, target.id);
        return { applied: true, summary: `Deleted ${name}; its characters were kept.` };
    }
    if (op.type === 'add_relationship') {
        const a = worldArchitectFind(world.entities, op.a || records.a);
        const b = worldArchitectFind(world.entities, op.b || records.b);
        if (!a || !b || a.id === b.id || a.type !== 'npc' || b.type !== 'npc') return { applied: false, reason: 'Relationship needs two existing characters.' };
        world.relationships ||= [];
        const existing = world.relationships.find(item => new Set([item.a, item.b]).has(a.id) && new Set([item.a, item.b]).has(b.id));
        if (existing) return { applied: true, idempotent: true, summary: 'Relationship already exists.' };
        world.relationships.push({ a: a.id, b: b.id, label: op.label || records.label || '', score: livingClamp(op.score || records.score || 0, -100, 100), reason: op.reason || records.reason || '' });
        return { applied: true, summary: `Linked ${a.name} and ${b.name}.` };
    }
    if (op.type === 'add_lore') {
        const keyword = op.keyword || records.keyword;
        const text = op.text || records.text;
        const existing = world.lorebook.find(item => String(item.keyword || '').trim().toLowerCase() === String(keyword || '').trim().toLowerCase());
        if (existing) return { applied: true, idempotent: true, summary: `Lore “${keyword}” already exists.` };
        if (!keyword || !text) return { applied: false, reason: 'Lore needs a keyword and text.' };
        const entry = { keyword, text };
        if (isPlainObject(records.knowledge)) entry.knowledge = (0, ports.safeJsonClone)(records.knowledge);
        if (Array.isArray(records.about)) entry.about = (0, ports.safeJsonClone)(records.about);
        if (globalThis.HordeWorldLore) {
            try { globalThis.HordeWorldLore.validateShape({ lorebook: [entry] }); }
            catch (error) { return { applied: false, reason: `Invalid lore structure: ${error.message}` }; }
        }
        world.lorebook.push(entry);
        return { applied: true, summary: `Added lore: ${keyword}.` };
    }
    const updateLists = {
        update_region: [world.regions, ['name', 'description', 'tags', 'access', 'placeAwareness', 'secrets']],
        update_location: [world.locations, ['name', 'description', 'appearance', 'visualDescription', 'hiddenDescription', 'visuals', 'tags', 'mapType', 'parentLocationId', 'regionId', 'access', 'placeAwareness', 'exits', 'items', 'contents', 'secrets']],
        update_character: [world.entities, ['name', 'description', 'persona', 'startLocation', 'homeLocation', 'goal', 'goalSteps', 'goalPool', 'goalAutonomy', 'agenda', 'groupIds', 'factionId', 'factionIds', 'schedule', 'simulationDepth', 'tags', 'secrets', 'knowledge', 'visuals', 'inventory', 'outfit', 'privileges', 'obligations', 'legalStatus']],
        update_item: [world.entities, ['name', 'description', 'startLocation', 'locationId', 'location', 'homeLocation', 'tags', 'visuals', 'itemType', 'quantity', 'properties']],
        update_faction: [world.factions, ['name', 'description', 'goal', 'tags', 'access', 'secrets', 'rules', 'members']]
    };
    if (updateLists[op.type]) {
        const [list, allowed] = updateLists[op.type];
        const target = worldArchitectFind(list, op.targetId || op.id || records.id || records.name);
        if (!target) return { applied: false, reason: `Update target not found: ${op.targetId || op.id || records.name}` };
        if (op.type === 'update_character' && target.type !== 'npc') return { applied: false, reason: 'Character update target is not a character.' };
        if (op.type === 'update_item' && target.type !== 'item') return { applied: false, reason: 'Item update target is not an item.' };
        if (op.type === 'update_faction' && !world.factions.includes(target)) return { applied: false, reason: 'Faction update target not found.' };
        const fields = { ...records, ...op.fields };
        if (op.type === 'update_location' || op.type === 'update_region') {
            if ('placeAwareness' in fields && globalThis.HordeWorldLore) {
                try { globalThis.HordeWorldLore.validateShape({
                    entities: world.entities, factions: world.factions,
                    [op.type === 'update_location' ? 'locations' : 'regions']: [{ ...target, placeAwareness: fields.placeAwareness }]
                }); } catch (error) { return { applied: false, reason: `Invalid place knowledge: ${error.message}` }; }
            }
            for (const bucket of ['access']) if (bucket in fields) {
                const access = fields[bucket];
                if (!isPlainObject(access) || !['open', 'restricted'].includes(access.default || 'open')) return { applied: false, reason: `Invalid ${bucket} rules.` };
                for (const [kind, key] of [['npcs', 'entities'], ['factions', 'factions']]) {
                    if (access[kind] !== undefined && (!isPlainObject(access[kind]) || Object.entries(access[kind]).some(([id, decision]) =>
                        !(world[key] || []).some(item => item.id === id && (key !== 'entities' || item.type !== 'item')) || !['allow', 'deny'].includes(decision)))) {
                        return { applied: false, reason: `The ${bucket} rule contains an unknown ${kind === 'npcs' ? 'person' : 'faction'} or invalid decision.` };
                    }
                }
            }
            if (op.type === 'update_location' && 'exits' in fields) {
                if (!Array.isArray(fields.exits)) return { applied: false, reason: 'Location exits must be a list.' };
                for (const exit of fields.exits) {
                    const targetId = typeof exit === 'string' ? (0, ports.getExitTargetName)(exit) : exit?.targetLocationId || (0, ports.getExitTargetName)(exit);
                    if (!targetId || !worldArchitectFind(world.locations, targetId)) return { applied: false, reason: `An exit points to a missing location: ${targetId || '(empty)'}.` };
                    if (typeof exit !== 'string' && exit?.lockState !== undefined && !['locked', 'unlocked', 'unknown'].includes(exit.lockState)) return { applied: false, reason: 'An exit has an invalid door state.' };
                }
            }
        }
        const changed = worldArchitectApplyFields(target, fields, allowed, policy);
        return changed ? { applied: true, summary: `Updated ${target.name}.` } : { applied: true, idempotent: true, summary: `No permitted gaps in ${target.name}.` };
    }
    if (op.type === 'update_lore') {
        const target = world.lorebook.find(item => String(item.keyword || '').toLowerCase() === String(op.keyword || op.targetId || records.keyword || '').toLowerCase());
        if (!target) return { applied: false, reason: 'Lore update target not found.' };
        const fields = { ...(isPlainObject(records) ? records : {}), ...(isPlainObject(op.fields) ? op.fields : {}), keyword: records.keyword || target.keyword };
        if (op.text || records.text) fields.text = op.text || records.text;
        for (const field of ['knowledge', 'about']) if (field in fields && globalThis.HordeWorldLore) {
            try { globalThis.HordeWorldLore.validateShape({ lorebook: [{ ...target, [field]: fields[field] }] }); }
            catch (error) { return { applied: false, reason: `Invalid lore ${field}: ${error.message}` }; }
        }
        const changed = worldArchitectApplyFields(target, fields, ['keyword', 'text', 'knowledge', 'about'], policy);
        return changed ? { applied: true, summary: `Updated lore: ${target.keyword}.` } : { applied: true, idempotent: true, summary: 'No permitted lore gaps.' };
    }
    return { applied: false, reason: 'Operation was not handled.' };
}

function stageWorldArchitectJob(world, job) {
    const staged = worldArchitectSnapshot(world);
    const before = worldArchitectCountRecords(staged);
    const dismissed = new Set((job?.dismissed || []).map(Number));
    const results = [];
    const priority = operation => ({
        add_region: 10, add_location: 20, add_group: 30, add_faction: 30,
        add_character: 40, add_item: 40, update_region: 50, update_location: 50,
        update_group: 50, update_faction: 50, update_character: 50, update_item: 50, update_lore: 50,
        connect_locations: 60, add_relationship: 70, merge_groups: 80, delete_group: 80
    })[normalizeWorldArchitectOperation(operation)?.type] ?? 55;
    let pending = (job?.operations || []).map((operation, index) => ({ operation, index }))
        .filter(item => !dismissed.has(item.index))
        .sort((left, right) => priority(left.operation) - priority(right.operation) || left.index - right.index);
    // References may point to records created later in the same batch (a room
    // to its new parent, a relationship to its new characters). Retry only
    // failed atomic operations after each successful pass; successful ones are
    // never replayed.
    while (pending.length) {
        const retry = [];
        let progress = false;
        pending.forEach(item => {
            let outcome;
            try { outcome = applyWorldArchitectOperation(staged, item.operation, job?.options?.policy || 'fill_gaps'); }
            catch (error) { outcome = { applied: false, reason: error.message || String(error) }; }
            if (outcome.applied) {
                results.push({ index: item.index, ...outcome });
                progress = true;
            } else retry.push({ ...item, outcome });
        });
        if (!progress) {
            retry.forEach(item => results.push({ index: item.index, ...item.outcome }));
            break;
        }
        pending = retry;
    }
    results.sort((left, right) => left.index - right.index);
    (0, ports.normalizeAuthoredWorld)(staged);
    const after = worldArchitectCountRecords(staged);
    const deltas = Object.fromEntries(Object.keys(after).map(key => [key, after[key] - (before[key] || 0)]));
    const blockers = results.filter(result => !result.applied).map(result => `Operation ${result.index + 1}: ${result.reason}`);
    // A migration must be judged by what it introduces, not by unrelated
    // damage that was already present in an imported or hand-authored world.
    // The old implementation reran a whole-world audit and disabled Apply for
    // defects such as a pre-existing missing exit—even when the staged batch
    // only added characters.
    const validationFor = candidate => {
        const blocking = [];
        const warnings = [];
        try { (0, ports.validateWorldData)(candidate); }
        catch (error) {
            const text = String(error.message || error).trim();
            if (text) blocking.push({ key: `schema:${text.toLowerCase()}`, text });
        }
        (0, ports.validateWorldReferences)(candidate).broken.forEach(item => {
            const source = String(item.source || 'World reference').trim();
            const ref = String(item.ref || '').trim();
            blocking.push({ key: `reference:${source.toLowerCase()}|${ref.toLowerCase()}`, text: `${source}: missing “${ref}”.` });
        });
        (0, ports.buildWorldLintReport)(candidate).forEach(item => {
            // buildWorldLintReport uses sev/area/msg. Reading the unrelated
            // severity/detail property names previously produced the empty
            // yellow bullet visible in the broken review UI.
            const text = [item.area, item.msg].filter(Boolean).join(': ').trim();
            if (!text) return;
            const entry = { key: `lint:${String(item.area || '').toLowerCase()}|${String(item.msg || '').toLowerCase()}`, text };
            if (item.sev === 'critical') blocking.push(entry);
            else warnings.push(entry);
        });
        return { blocking, warnings };
    };
    const baselineValidation = validationFor(worldArchitectSnapshot(world));
    const stagedValidation = validationFor(staged);
    const baselineBlockers = new Set(baselineValidation.blocking.map(item => item.key));
    const baselineWarnings = new Set(baselineValidation.warnings.map(item => item.key));
    const existingIssues = stagedValidation.blocking
        .filter(item => baselineBlockers.has(item.key)).map(item => item.text);
    stagedValidation.blocking
        .filter(item => !baselineBlockers.has(item.key)).forEach(item => blockers.push(item.text));
    Object.entries(job?.plan?.requestedCounts || {}).forEach(([key, expected]) => {
        if (expected && deltas[key] !== expected) blockers.push(`Requested exactly ${expected} ${key}; selected operations produce ${deltas[key] || 0}.`);
    });
    const warnings = stagedValidation.warnings
        .filter(item => !baselineWarnings.has(item.key)).map(item => item.text);
    return {
        world: staged, results,
        blockers: [...new Set(blockers.filter(Boolean))],
        warnings: [...new Set(warnings.filter(Boolean))],
        existingIssues: [...new Set(existingIssues.filter(Boolean))],
        deltas, health: (0, ports.worldDirectoryHealth)(staged)
    };
}

function worldArchitectIndex(world) {
    const clip = (value, max = 360) => String(value || '').slice(0, max);
    const compact = {
        name: world?.name, premise: world?.description, startLocationId: world?.startLocationId,
        dmPrompt: clip(world?.dmPrompt, 1600), authorNote: clip(world?.authorNote, 700),
        regions: (world?.regions || []).map(item => ({ id: item.id, name: item.name, description: clip(item.description), access: item.access || null, placeAwareness: item.placeAwareness || null, tags: item.tags, visuals: item.visuals,
            secrets: (item.secrets || []).map(secret => ({ label: secret.label, hint: clip(secret.hint, 180), truth: clip(secret.truth, 320) })) })),
        locations: (world?.locations || []).map(item => ({ id: item.id, name: item.name, regionId: item.regionId, parentLocationId: item.parentLocationId,
            mapType: item.mapType, description: clip(item.description), appearance: clip(item.appearance || item.visualDescription), visuals: item.visuals, tags: item.tags,
            hiddenDescription: clip(item.hiddenDescription, 360), access: item.access || { default: 'open' }, placeAwareness: item.placeAwareness || null, status: item.status,
            contents: [...(Array.isArray(item.items) ? item.items : Array.isArray(item.contents) ? item.contents : []), ...(world?.entities || []).filter(object => object.type === 'item'
                && (object.locationId || object.location || object.startLocation || object.homeLocation) === item.id).map(object => ({ id: object.id, name: object.name }))],
            secrets: (item.secrets || []).map(secret => ({ label: secret.label, hint: clip(secret.hint, 180), truth: clip(secret.truth, 320) })),
            exits: (item.exits || []).map(exit => typeof exit === 'string' ? { text: exit }
                : ({ targetLocationId: exit.targetLocationId, text: exit.text, travelTime: exit.travelTime, mode: exit.mode, isOneWay: exit.isOneWay, lockState: exit.lockState })) })),
        people: (world?.entities || []).filter(item => item.type === 'npc').map(item => ({ id: item.id, name: item.name, description: clip(item.description), persona: clip(item.persona, 320), visuals: item.visuals,
            homeLocation: item.homeLocation, startLocation: item.startLocation, groupIds: item.groupIds, factionId: item.factionId, factionIds: item.factionIds,
            inventory: item.inventory, outfit: item.outfit, obligations: item.obligations, privileges: item.privileges, legalStatus: item.legalStatus, knowledge: item.knowledge,
            secrets: (item.secrets || []).map(secret => ({ label: secret.label, hint: clip(secret.hint, 180), truth: clip(secret.truth, 320) })) })),
        items: (world?.entities || []).filter(item => item.type === 'item').map(item => ({ id: item.id, name: item.name, description: clip(item.description), locationId: item.locationId || item.location || item.startLocation || item.homeLocation, visuals: item.visuals, properties: item.properties, tags: item.tags })),
        groups: (world?.groups || []).map(item => ({ id: item.id, name: item.name, type: item.type, description: clip(item.description), homeLocationId: item.homeLocationId, tags: item.tags, secrets: item.secrets })),
        factions: (world?.factions || []).map(item => ({ id: item.id, name: item.name, description: clip(item.description), goal: clip(item.goal), access: item.access, rules: item.rules, members: item.members, secrets: item.secrets })),
        relationships: (world?.relationships || []).map(item => ({ a: item.a, b: item.b, label: item.label, score: item.score, reason: clip(item.reason) })),
        lorebook: (world?.lorebook || []).map(item => ({ keyword: item.keyword, text: clip(item.text, 700), knowledge: item.knowledge, about: item.about }))
    };
    const text = JSON.stringify(compact);
    return text.length > 90000 ? text.slice(0, 90000) + '…' : text;
}

function worldArchitectExactBatchKind(batch) {
    const requested = Object.entries(batch?.expectedCounts || {})
        .filter(([kind, count]) => ports.WORLD_ARCHITECT_EXACT_TYPES[kind] && Number(count) > 0);
    return requested.length === 1 ? requested[0][0] : '';
}

function worldArchitectBatchIndex(world, batch, request = '') {
    const kind = worldArchitectExactBatchKind(batch);
    if (!kind) return worldArchitectIndex(world);
    const clip = (value, max) => String(value || '').slice(0, max);
    const words = [...new Set(`${request} ${batch.instruction || ''}`.toLowerCase()
        .match(/[\p{L}\p{N}]{4,}/gu) || [])]
        .filter(word => !['create', 'exactly', 'batch', 'items', 'rooms', 'people', 'initial', 'generate'].includes(word));
    const select = (records, limit, compact) => {
        const all = Array.isArray(records) ? records : [];
        return all.map((record, index) => ({ record, index,
            score: words.reduce((score, word) => score + (`${record?.name || ''} ${record?.description || ''}`
                .toLowerCase().includes(word) ? 1 : 0), 0)
                + (record?.id === world?.startLocationId ? 2 : 0) }))
            .sort((a, b) => b.score - a.score || a.index - b.index)
            .slice(0, limit).map(({ record }) => compact(record));
    };
    const places = select(world?.locations, kind === 'items' ? 65 : 75, item => ({
        id: item.id, name: clip(item.name, 80), kind: item.mapType,
        parent: item.parentLocationId || undefined, region: item.regionId || undefined
    }));
    const entities = Array.isArray(world?.entities) ? world.entities : [];
    const summary = {
        world: { name: clip(world?.name, 120), premise: clip(world?.description, 450),
            startLocationId: world?.startLocationId },
        counts: worldArchitectCountRecords(world),
        regions: select(world?.regions, 40, item => ({ id: item.id, name: clip(item.name, 80) })),
        places,
        existingItems: select(entities.filter(item => item.type === 'item'), kind === 'items' ? 75 : 25,
            item => ({ id: item.id, name: clip(item.name, 80), locationId: item.locationId || item.startLocation || undefined })),
        people: ['people', 'groups', 'factions'].includes(kind)
            ? select(entities.filter(item => item.type === 'npc'), 65,
                item => ({ id: item.id, name: clip(item.name, 80), locationId: item.startLocation || undefined })) : [],
        groups: ['people', 'groups'].includes(kind)
            ? select(world?.groups, 35, item => ({ id: item.id, name: clip(item.name, 80) })) : [],
        factions: ['people', 'factions'].includes(kind)
            ? select(world?.factions, 35, item => ({ id: item.id, name: clip(item.name, 80) })) : []
    };
    const arrays = ['places', 'existingItems', 'people', 'regions', 'groups', 'factions'];
    const characterBudget = kind === 'items' ? 6500 : 10000;
    while (JSON.stringify(summary).length > characterBudget) {
        const largest = arrays.filter(key => summary[key].length > (key === 'places' ? 12 : 0))
            .sort((a, b) => JSON.stringify(summary[b]).length - JSON.stringify(summary[a]).length)[0];
        if (!largest) break;
        summary[largest].pop();
    }
    return JSON.stringify(summary);
}

function worldArchitectExactBatchContract(kind, count) {
    const type = ports.WORLD_ARCHITECT_EXACT_TYPES[kind];
    if (!type || count < 1) return '';
    const room = kind === 'rooms';
    const example = kind === 'lore'
        ? { type, keyword: 'Unique topic', text: 'Relevant lore text' }
        : { type, record: { id: `${kind === 'people' ? 'npc' : kind === 'rooms' || kind === 'locations' ? 'loc' : kind === 'regions' ? 'reg' : kind === 'factions' ? 'fac' : kind === 'groups' ? 'grp' : 'item'}_unique_id`,
            name: 'Unique name', description: 'Specific description', ...(room ? { mapType: 'room' } : {}) } };
    return `Return JSON only: {"operations":[...]}. This call must contain exactly ${count} operations. Every operation must have type "${type}"${room ? ' and record.mapType "room"' : kind === 'locations' ? ' and record.mapType other than "room"' : ''}. Example shape: ${JSON.stringify(example)}. Put each new record in its own operation; do not put items in a location update or nested items list. Use unique IDs and names. Reference only listed existing place IDs; omit a location reference when none is specified. Do not return a plan, empty array, explanation or unrelated operation.`;
}

function worldArchitectOperationArray(raw) {
    if (Array.isArray(raw)) return raw;
    if (!isPlainObject(raw)) return [];
    let empty = null;
    for (const key of ['operations', 'changes', 'actions', 'edits', 'proposals']) {
        if (Array.isArray(raw[key])) {
            if (raw[key].length) return raw[key];
            empty ||= raw[key];
        }
    }
    const domainTypes = {
        regions: 'add_region', locations: 'add_location', places: 'add_location', rooms: 'add_room',
        characters: 'add_character', people: 'add_character', npcs: 'add_character', items: 'add_item',
        groups: 'add_group', households: 'add_household', families: 'add_family', factions: 'add_faction',
        relationships: 'add_relationship', lore: 'add_lore', lorebook: 'add_lore'
    };
    const domainOperations = Object.entries(domainTypes).flatMap(([key, type]) =>
        Array.isArray(raw[key]) ? raw[key].filter(isPlainObject).map(record => ({ type, record })) : []);
    return domainOperations.length ? domainOperations : empty || [];
}

function parseWorldArchitectJSON(raw, expectedKey = '') {
    if (isPlainObject(raw)) {
        if (!expectedKey || Array.isArray(raw[expectedKey])
            && (expectedKey !== 'operations' || raw[expectedKey].length)) return raw;
        if (expectedKey === 'operations') {
            const operations = worldArchitectOperationArray(raw);
            if (operations.length) return { ...raw, operations };
        }
        if (Array.isArray(raw[expectedKey])) return raw;
        for (const key of ['result', 'output', 'data', 'response', 'arguments']) {
            if (raw[key] != null) {
                const nested = parseWorldArchitectJSON(raw[key], expectedKey);
                if (nested) return nested;
            }
        }
    }
    if (Array.isArray(raw)) return expectedKey ? { [expectedKey]: raw } : null;
    const source = String(raw || '').trim();
    if (!source) return null;
    const candidates = [source];
    for (const match of source.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) candidates.push(match[1]);
    const anchor = expectedKey ? source.indexOf(`"${expectedKey}"`) : -1;
    if (anchor >= 0) candidates.push(source.slice(Math.max(0, source.lastIndexOf('{', anchor)), source.length));

    // Models often surround the payload with reasoning or emit several JSON
    // objects. Scan balanced blocks instead of taking the first and last brace,
    // which accidentally joins unrelated objects into invalid JSON.
    const balancedBlocks = (text, open, close) => {
        const blocks = [];
        for (let start = text.indexOf(open); start >= 0; start = text.indexOf(open, start + 1)) {
            let depth = 0, quote = '', escaped = false;
            for (let index = start; index < text.length; index++) {
                const char = text[index];
                if (quote) {
                    if (escaped) escaped = false;
                    else if (char === '\\') escaped = true;
                    else if (char === quote) quote = '';
                    continue;
                }
                if (char === '"' || char === "'") { quote = char; continue; }
                if (char === open) depth++;
                else if (char === close && --depth === 0) { blocks.push(text.slice(start, index + 1)); break; }
            }
        }
        return blocks;
    };
    candidates.push(...balancedBlocks(source, '{', '}'));
    if (expectedKey) candidates.push(...balancedBlocks(source, '[', ']'));
    for (const candidate of candidates) {
        let parsed = null;
        try { parsed = JSON.parse(String(candidate).trim()); }
        catch (_) { parsed = (0, ports.safeParseJSONRepair)(candidate); }
        if (isPlainObject(parsed)) {
            if (!expectedKey || Array.isArray(parsed[expectedKey])) return parsed;
            if (expectedKey === 'operations') {
                const operations = worldArchitectOperationArray(parsed);
                if (operations.length) return { ...parsed, operations };
            }
            for (const key of ['result', 'output', 'data', 'response', 'arguments']) {
                if (parsed[key] != null) {
                    const nested = parseWorldArchitectJSON(parsed[key], expectedKey);
                    if (nested) return nested;
                }
            }
        }
        if (Array.isArray(parsed) && expectedKey) return { [expectedKey]: parsed };
    }
    return null;
}

function worldArchitectResponseCandidates(payload) {
    const message = payload?.choices?.[0]?.message || {};
    const content = Array.isArray(message.content)
        ? message.content.map(part => typeof part === 'string' ? part : part?.text || part?.content || '').join('')
        : message.content;
    return [
        content, payload?.choices?.[0]?.text, payload?.output_text,
        ...(message.tool_calls || []).map(call => call?.function?.arguments),
        message.function_call?.arguments, message.reasoning_content, message.reasoning
    ].filter(value => value != null && String(value).trim());
}

async function worldArchitectJSON(world, model, messages, maxTokens = 8000, expectedKey = '') {
    let lastError = null;
    let previousRaw = '';
    let outputTruncated = false;
    let useResponseFormat = true;
    for (let attempt = 0; attempt < 2; attempt++) {
        const retryMessages = attempt === 0 ? messages : [
            ...messages,
            ...(previousRaw && !outputTruncated ? [{ role: 'assistant', content: previousRaw.slice(-6000) }] : []),
            { role: 'user', content: `Your previous reply was not valid structured output. Return ONLY one JSON object with a top-level "${expectedKey || 'result'}" field. No reasoning, prose or markdown fences.` }
        ];
        const outputBudget = attempt && outputTruncated ? Math.min(maxTokens * 2, 16000) : maxTokens;
        const requestBody = {
            model, max_tokens: outputBudget, temperature: attempt ? 0 : 0.2,
            messages: (0, ports.sanitizeMessagesForProvider)(retryMessages, model)
        };
        // Ollama's Qwen3 defaults to thinking. With a bounded JSON reply the
        // model can spend its entire completion budget on reasoning and leave
        // message.content empty. Its OpenAI-compatible endpoint accepts "none".
        if ((0, ports.isLocalProvider)() && /^qwen3(?:[.\/:_-]|$)/i.test(model)) requestBody.reasoning_effort = 'none';
        if (useResponseFormat) requestBody.response_format = { type: 'json_object' };
        const { response, data: payload } = await HordeWorldModelClient.json({
            url: (0, ports.apiBase)() + '/chat/completions', body: requestBody,
            init: { method: 'POST', headers: { 'Content-Type': 'application/json', ...(0, ports.authHeaders)(), ...(0, ports.attributionHeaders)() } }
        });
        if (!response.ok) {
            lastError = new Error(payload?.error?.message || `Director request failed (${response.status}).`);
            // Some otherwise capable OpenAI-compatible servers reject the
            // response_format parameter itself. Retry once with prompt-only JSON.
            if (attempt === 0 && [400, 404, 422].includes(response.status)
                && /response.?format|json.?object|unsupported|unknown/i.test(lastError.message)) {
                useResponseFormat = false;
                continue;
            }
            throw lastError;
        }
        const candidates = worldArchitectResponseCandidates(payload);
        previousRaw = candidates.map(String).join('\n');
        let emptyParsed = null;
        for (const candidate of candidates) {
            const parsed = parseWorldArchitectJSON(candidate, expectedKey);
            if (!parsed) continue;
            if (expectedKey === 'operations' && !worldArchitectOperationArray(parsed).length) {
                emptyParsed ||= parsed;
                continue;
            }
            return parsed;
        }
        const choice = payload?.choices?.[0] || {};
        outputTruncated = choice.finish_reason === 'length';
        if (emptyParsed && !outputTruncated) return emptyParsed;
        const reasoningOnly = !String(choice.message?.content || '').trim()
            && !!String(choice.message?.reasoning_content || choice.message?.reasoning || '').trim();
        lastError = new Error(outputTruncated
            ? `The model reached its ${outputBudget}-token output limit before completing the ${expectedKey || 'JSON'} object.`
            : reasoningOnly
                ? `The model returned only reasoning and no ${expectedKey || 'JSON'} object.`
                : `The model returned no usable ${expectedKey || 'JSON'} object.`);
    }
    throw new Error(`${lastError?.message || 'Invalid structured response'} A strict repair retry also failed.`);
}

function worldArchitectSyncBasics(world) {
    const fields = [['w-studio-name', 'name'], ['w-studio-desc', 'description'], ['w-studio-dm-prompt', 'dmPrompt'], ['w-studio-intro', 'intro'], ['w-studio-note', 'authorNote'], ['w-narration-style', 'narrationStyle']];
    fields.forEach(([id, key]) => { const input = document.getElementById(id); if (input) world[key] = input.value; });
}

async function persistWorldArchitectCheckpoint(world, clear = false) {
    const index = ports.state.worlds.findIndex(candidate => candidate.id === world?.id);
    if (index < 0) return;
    if (clear || !world.architectJob) delete ports.state.worlds[index].architectJob;
    else ports.state.worlds[index].architectJob = (0, ports.safeJsonClone)(world.architectJob);
    await (0, ports.saveState)();
}

async function populateWorldArchitectModels(force = false) {
    const input = document.getElementById('w-architect-model');
    const list = document.getElementById('w-architect-model-options');
    const status = document.getElementById('w-architect-model-status');
    if (!input || !list) return;
    try {
        const catalog = await (0, ports.getOpenRouterModels)(force);
        const models = [...new Map(catalog
            .filter(model => typeof model?.id === 'string' && model.id.trim())
            .map(model => [model.id, model])).values()]
            .sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
        list.innerHTML = models.map(model => `<option value="${(0, ports.escapeHTML)(model.id)}">${(0, ports.escapeHTML)(model.name || model.id)}</option>`).join('');
        // Do not make an expensive frontier model the silent default merely
        // because it tops the capability ranking. Choose the first strong,
        // current option at or below $5/M. The picker still shows every model.
        const ranked = (0, ports.rankStructuredModels)(catalog, 60);
        const automatic = ranked.find(model => model.price > 0 && model.price <= 5) || ranked[0];
        input.dataset.recommendedModel = automatic?.id || '';
        const fetched = ports.modelCatalogFetchedAt ? new Date(ports.modelCatalogFetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'now';
        status.textContent = models.length
            ? `${models.length} models from the live ${(0, ports.isLocalProvider)() ? 'local server' : (0, ports.cloudProviderName)()} /models catalog, fetched ${fetched}.${automatic ? ` Blank auto-selects ${automatic.id} for structured work.` : ' Blank uses the configured structured-model fallback.'}`
            : `The live ${(0, ports.isLocalProvider)() ? 'local server' : (0, ports.cloudProviderName)()} /models endpoint returned no models. You may type an exact model ID.`;
    } catch (error) { status.textContent = `Catalog unavailable: ${error.message}. You may type an exact model ID.`; }
}

function worldArchitectOperationLabel(operation) {
    const op = normalizeWorldArchitectOperation(operation) || {};
    return op.record?.name || op.keyword || op.label || op.targetId || op.id || `${op.from || ''}${op.to ? ` → ${op.to}` : ''}` || 'change';
}

function renderWorldArchitectAgent() {
    const world = ports.state.editingWorld;
    const host = document.getElementById('w-architect-job');
    if (!world || !host) return;
    const job = world.architectJob;
    if (!job) {
        host.innerHTML = '<div class="world-architect-empty"><strong>No staged job</strong><p>Describe an expansion or repair. Horde will show assumptions, batches and expected calls before generating anything.</p></div>';
        return;
    }
    // Jobs saved by the first Architect build treated a perfectly usable
    // deterministic fallback as a red error. Repair that presentation in place
    // so users do not have to discard and recreate an already-valid plan.
    if (job.plan && String(job.error || '').startsWith('Planner fallback used:')) {
        job.notice = `Horde used its safe deterministic plan because the Director's planning reply was not structured. You can continue normally.`;
        job.error = '';
    }
    const completed = (job.completedBatchIds || []).length;
    const total = job.plan?.batches?.length || 0;
    const stage = job.status === 'review' && job.operations?.length ? stageWorldArchitectJob(world, job) : null;
    const reviewDeltas = stage?.deltas || job.appliedDeltas || {};
    const counts = job.plan?.requestedCounts || {};
    host.innerHTML = `<div class="world-architect-job-head"><div><span class="world-architect-kicker">${(0, ports.escapeHTML)(job.options?.policy || 'fill gaps')} · ${(0, ports.escapeHTML)(job.model || '')}</span><h3>${(0, ports.escapeHTML)(job.plan?.title || 'Planning changes')}</h3><small>${(0, ports.escapeHTML)(job.request || '')}</small></div><span class="world-architect-status">${(0, ports.escapeHTML)(job.status || 'draft')}</span></div>
        ${job.error ? `<p class="world-architect-error">${(0, ports.escapeHTML)(job.error)}</p>` : ''}
        ${job.notice ? `<p class="world-architect-warning">${(0, ports.escapeHTML)(job.notice)}</p>` : ''}
        ${job.plan ? `<div class="world-architect-plan-summary"><p>${(0, ports.escapeHTML)(job.plan.summary || '')}</p><div class="world-architect-counts">${Object.entries(counts).filter(([, value]) => value).map(([key, value]) => `<span>${value} ${(0, ports.escapeHTML)(key)}</span>`).join('') || '<span>No exact numeric target</span>'}<span>${job.plan.estimatedCalls || job.plan.batches.length} Director call${(job.plan.estimatedCalls || job.plan.batches.length) === 1 ? '' : 's'}</span></div>${(job.plan.assumptions || []).map(item => `<small>• ${(0, ports.escapeHTML)(item)}</small>`).join('<br>')}</div>` : '<p>Asking the Director to structure the work…</p>'}
        ${job.status === 'planned' ? `<div class="world-architect-batches">${job.plan.batches.map((batch, index) => `<div class="world-architect-batch"><strong>${index + 1}</strong><div><strong>${(0, ports.escapeHTML)(batch.label)}</strong><small>${(0, ports.escapeHTML)(batch.instruction)}</small></div></div>`).join('')}</div>` : ''}
        ${['running', 'failed', 'cancelled'].includes(job.status) ? `<div class="world-architect-progress"><span style="width:${total ? Math.round(completed / total * 100) : 0}%"></span></div><p>${completed} of ${total} batches complete · ${job.operations?.length || 0} proposed operations</p>` : ''}
        ${job.status === 'review' || job.status === 'applied' ? `<div class="world-architect-counts">${Object.entries(reviewDeltas).filter(([, value]) => value).map(([key, value]) => `<span>+${value} ${(0, ports.escapeHTML)(key)}</span>`).join('') || '<span>No net additions</span>'}<span>Health ${stage?.health?.score ?? job.appliedHealth ?? '—'}%</span></div>
            ${stage?.blockers?.length ? `<div class="world-architect-validation is-blocking"><strong>${stage.blockers.length} proposed-change blocker${stage.blockers.length === 1 ? '' : 's'}</strong>${stage.blockers.slice(0, 8).map(item => `<p class="world-architect-error">⚠ ${(0, ports.escapeHTML)(item)}</p>`).join('')}</div>` : ''}
            ${stage?.existingIssues?.length ? `<details class="world-architect-validation is-existing"><summary>${stage.existingIssues.length} pre-existing world issue${stage.existingIssues.length === 1 ? '' : 's'} — does not block this batch</summary>${stage.existingIssues.slice(0, 12).map(item => `<p class="world-architect-warning">• ${(0, ports.escapeHTML)(item)}</p>`).join('')}</details>` : ''}
            ${(stage?.warnings || []).slice(0, 5).map(item => `<p class="world-architect-warning">• ${(0, ports.escapeHTML)(item)}</p>`).join('')}
            ${job.status === 'review' ? `<div class="world-architect-operations">${(job.operations || []).map((operation, index) => `<label class="world-architect-operation ${(job.dismissed || []).includes(index) ? 'is-dismissed' : ''}"><input type="checkbox" data-world-architect-operation="${index}" ${(job.dismissed || []).includes(index) ? '' : 'checked'}><div><strong>${(0, ports.escapeHTML)(String(operation.type || '').replaceAll('_', ' '))}: ${(0, ports.escapeHTML)(worldArchitectOperationLabel(operation))}</strong><small>${(0, ports.escapeHTML)(operation.reason || operation.record?.description || '')}</small></div></label>`).join('')}</div>` : '<p>Changes are in the draft. Use Undo below or Save World to keep them.</p>'}` : ''}
        <div class="world-architect-actions">
            ${job.status === 'planned' ? '<button class="btn btn-primary" data-world-architect-action="generate">Approve plan &amp; generate</button>' : ''}
            ${job.status === 'running' ? '<button class="btn btn-ghost" data-world-architect-action="cancel">Pause after this batch</button>' : ''}
            ${['failed', 'cancelled'].includes(job.status) ? '<button class="btn btn-primary" data-world-architect-action="generate">Resume remaining batches</button>' : ''}
            ${job.status === 'review' ? `<button class="btn ${stage?.blockers?.length ? 'btn-ghost' : 'btn-primary'}" data-world-architect-action="apply">${stage?.blockers?.length ? `Review ${stage.blockers.length} blocker${stage.blockers.length === 1 ? '' : 's'}` : `Apply ${job.operations.length - (job.dismissed || []).length} changes &amp; save`}</button>` : ''}
            ${world.architectUndo ? '<button class="btn btn-ghost" data-world-architect-action="undo">Undo last apply</button>' : ''}
            ${job.status !== 'running' ? '<button class="btn btn-ghost" data-world-architect-action="discard">Discard job</button>' : ''}
        </div>`;
    host.querySelectorAll('[data-world-architect-operation]').forEach(input => input.onchange = () => {
        const index = Number(input.dataset.worldArchitectOperation);
        job.dismissed ||= [];
        job.dismissed = input.checked ? job.dismissed.filter(item => item !== index) : [...new Set([...job.dismissed, index])];
        void persistWorldArchitectCheckpoint(world);
        renderWorldArchitectAgent();
    });
    host.querySelectorAll('[data-world-architect-action]').forEach(button => button.onclick = () => handleWorldArchitectAction(button.dataset.worldArchitectAction));
}

async function planWorldArchitectJob() {
    const world = ports.state.editingWorld;
    const request = document.getElementById('w-architect-request')?.value.trim();
    if (!world || !request) return (0, ports.showToast)('Describe what the Architect should change.', 'info');
    if (!(0, ports.hasApiCredentials)()) return (0, ports.showToast)('Configure a text provider first.', 'error');
    worldArchitectSyncBasics(world);
    const options = {
        scope: document.getElementById('w-architect-scope')?.value || 'whole',
        policy: ports.WORLD_ARCHITECT_POLICIES.has(document.getElementById('w-architect-policy')?.value) ? document.getElementById('w-architect-policy').value : 'fill_gaps',
        detail: document.getElementById('w-architect-detail')?.value || 'standard',
        batchSize: Number(document.getElementById('w-architect-batch-size')?.value) || 12
    };
    const modelInput = document.getElementById('w-architect-model');
    const model = modelInput?.value.trim() || modelInput?.dataset.recommendedModel || (0, ports.structuredModelFor)(world);
    const fallback = defaultWorldArchitectPlan(world, request, options);
    const job = world.architectJob = {
        id: `architect_${Date.now()}`, request, options, model, status: 'planning', plan: null, operations: [], dismissed: [],
        completedBatchIds: [], baseRevision: Number(world.authoringRevision) || 0, baseFingerprint: worldArchitectFingerprint(world), createdAt: Date.now(), updatedAt: Date.now()
    };
    renderWorldArchitectAgent();
    await persistWorldArchitectCheckpoint(world);
    const hasExactCounts = Object.values(fallback.requestedCounts).some(Boolean);
    try {
        // Numeric requests already have a safer engine-owned plan. Asking a
        // model to repeat “7 people in one batch” only adds latency and a JSON
        // failure point, while normalizeWorldArchitectPlan must ignore its
        // re-batching anyway.
        if (hasExactCounts) {
            job.plan = fallback;
            job.notice = 'Exact quantities use Horde’s deterministic resumable batching; the Director will write the records after approval.';
        } else {
            const raw = await worldArchitectJSON(world, model, [
                { role: 'system', content: 'You plan safe, incremental edits to an existing roleplay world. Return only JSON. Never reduce an explicit requested count. Plan small resumable batches; do not write the records yet.' },
                { role: 'user', content: `REQUEST: ${request}\nOPTIONS: ${JSON.stringify(options)}\nEXACT COUNTS: ${JSON.stringify(fallback.requestedCounts)}\nCURRENT WORLD INDEX: ${worldArchitectIndex(world)}\nReturn {"title":"","summary":"","assumptions":[],"batches":[{"label":"","instruction":"","expectedCounts":{"rooms":0,"locations":0,"people":0,"items":0,"regions":0,"groups":0,"factions":0,"lore":0}}]}.` }
            ], 3000, 'batches');
            job.plan = normalizeWorldArchitectPlan(raw, fallback);
        }
    } catch (error) {
        job.plan = fallback;
        job.notice = `The Director's planning reply was not structured, so Horde used its safe one-batch plan. You can continue normally. (${error.message})`;
    }
    job.status = 'planned'; job.updatedAt = Date.now();
    await persistWorldArchitectCheckpoint(world);
    renderWorldArchitectAgent();
}

async function runWorldArchitectJob() {
    const world = ports.state.editingWorld;
    const job = world?.architectJob;
    if (!world || !job?.plan) return;
    worldArchitectSyncBasics(world);
    // Repair plans created by the earlier positional merge bug in place. This
    // lets an already-failed job Resume without forcing the author to discard
    // completed, valid batches.
    job.plan = normalizeWorldArchitectPlan(job.plan, defaultWorldArchitectPlan(world, job.request, job.options));
    if (worldArchitectFingerprint(world) !== job.baseFingerprint || (Number(world.authoringRevision) || 0) !== job.baseRevision) {
        job.status = 'failed'; job.error = 'The world changed after this plan was created. Discard it and make a fresh plan.'; renderWorldArchitectAgent(); return;
    }
    job.status = 'running'; job.error = ''; job.cancelRequested = false; renderWorldArchitectAgent();
    for (const batch of job.plan.batches) {
        if ((job.completedBatchIds || []).includes(batch.id)) continue;
        if (job.cancelRequested) {
            job.status = 'cancelled'; job.updatedAt = Date.now();
            await persistWorldArchitectCheckpoint(world);
            renderWorldArchitectAgent(); return;
        }
        try {
            const exactKind = worldArchitectExactBatchKind(batch);
            const targetCount = exactKind ? Number(batch.expectedCounts[exactKind]) : 0;
            let completedCount = exactKind
                ? worldArchitectOperationCounts(job.operations.filter(operation => operation.batchId === batch.id))[exactKind] : 0;
            if (completedCount > targetCount) throw new Error(`Saved partial batch already exceeds its ${targetCount} ${exactKind} target.`);
            do {
                if (job.cancelRequested) {
                    job.status = 'cancelled'; job.updatedAt = Date.now();
                    await persistWorldArchitectCheckpoint(world);
                    renderWorldArchitectAgent(); return;
                }
                const chunkCount = exactKind ? Math.min(4, targetCount - completedCount) : 0;
                if (exactKind && !chunkCount) break;
                const current = stageWorldArchitectJob(world, { ...job, plan: { requestedCounts: {} } }).world;
                const chunkBatch = exactKind ? { ...batch,
                    instruction: `${batch.instruction} Create records ${completedCount + 1}–${completedCount + chunkCount} of ${targetCount} in this batch.`,
                    expectedCounts: { [exactKind]: chunkCount } } : batch;
                const batchMessages = exactKind ? [
                    { role: 'system', content: `You are the World Architect for an existing roleplay world. Preserve its authored records. ${worldArchitectExactBatchContract(exactKind, chunkCount)}` },
                    { role: 'user', content: `ORIGINAL REQUEST: ${job.request}\nPOLICY: ${job.options.policy}; DETAIL: ${job.options.detail}\nBATCH: ${chunkBatch.instruction}\nCURRENT WORLD INDEX (valid JSON): ${worldArchitectBatchIndex(current, chunkBatch, job.request)}` }
                ] : [
                    { role: 'system', content: `You are a roleplay World Architect and World Lore editor. Return JSON only: {"operations":[]}. Allowed operation types: ${[...ports.WORLD_ARCHITECT_OPERATION_TYPES].join(', ')}. Never delete locations, people, items, factions or lore. delete_group and merge_groups are permitted only when the user's request explicitly asks for that and the change policy allows edits. You may fully revise existing World Lore when requested: places and regions, routes/travel times/locked state, access rules, appearance/room contents, people and their knowledge/secrets, items, groups, factions, relationships and lorebook entries. Use existing IDs exactly. New records need stable snake_case IDs. Put new data inside "record". A location operation is {"type":"add_location","record":{"id":"loc_example","name":"Example","description":"...","appearance":"...","items":[],"regionId":"existing_region_id","parentLocationId":"","mapType":"room","access":{"default":"open","npcs":{},"factions":{}},"tags":[]}}. A character uses record {id,name,description,persona,startLocation,homeLocation,goal,goalSteps,groupIds,factionId,factionIds,schedule,secrets,knowledge,tags}; a group uses {id,name,type,description,homeLocationId,secrets,tags}; factions can use add_faction or update_faction; connections use {type:"connect_locations",from,to,mode,minutes,oneWay,lockState}. To revise existing records, use update_region, update_location, update_character, update_item, update_group, update_faction or update_lore with exact targetId/keyword and values for changed fields. Locations may change name, description, appearance, hiddenDescription, visuals, items/contents, mapType, parentLocationId, regionId, access, exits and secrets. Characters may change persona, goals, schedule, group/faction membership, knowledge, inventory, privileges, secrets and visuals. Lore entries may change text, keyword, knowledge and about. For access use {default:"open"|"restricted",npcs:{existingPersonId:"allow"|"deny"},factions:{existingFactionId:"allow"|"deny"}}; default is everyone allowed, and individual permission overrides faction rules. For exits preserve exact existing destinations, direction, travel time and one-way behavior unless requested. Never invent keys or required items. Keep each change atomic, give a reason, preserve unrelated fields, and remember the user reviews every proposal before apply.` },
                    { role: 'system', content: 'Place existence knowledge is separate from entry access. To edit it on a location or region, use placeAwareness:{includeChildren:boolean,npcs:{existingPersonId:"know"|"unknown"},factions:{existingFactionId:"know"|"unknown"}}. Only change it when the author requests that knowledge. Do not infer it from lore prose.' },
                    { role: 'user', content: `ORIGINAL REQUEST: ${job.request}\nPOLICY: ${job.options.policy}; DETAIL: ${job.options.detail}\nTHIS BATCH: ${batch.instruction}\nEXACT BATCH COUNTS: ${JSON.stringify(batch.expectedCounts)}\nCURRENT STAGED WORLD AND WORLD LORE INDEX: ${worldArchitectIndex(current)}\nGenerate only this batch. Respect exact counts. Treat this index as canon: reuse existing IDs and update the matching records when the request asks for edits. Do not alter unrelated existing data. A user request to change access, routes, secrets or lore authorizes precisely those requested edits.` }
                ];
                const maxTokens = exactKind ? (exactKind === 'items' ? Math.max(3200, chunkCount * 700) : Math.max(2400, chunkCount * 650))
                    : Math.max(6000, Math.min(24000, (job.options.batchSize || 12) * 900));
                const decode = raw => worldArchitectOperationArray(raw)
                    .map((operation, index) => normalizeWorldArchitectOperation(operation, job.operations.length + index)).filter(Boolean);
                const issue = operations => {
                    const counts = worldArchitectOperationCounts(operations);
                    const mismatch = Object.entries(chunkBatch.expectedCounts || {})
                        .find(([key, expected]) => Number(expected) > 0 && counts[key] !== Number(expected));
                    if (mismatch) return `Expected ${mismatch[1]} ${mismatch[0]}, received ${counts[mismatch[0]] || 0}`;
                    if (exactKind && operations.some(operation => operation.type !== ports.WORLD_ARCHITECT_EXACT_TYPES[exactKind]
                        || exactKind === 'rooms' && operation.record.mapType !== 'room'
                        || exactKind === 'locations' && operation.record.mapType === 'room'))
                        return `Expected only ${ports.WORLD_ARCHITECT_EXACT_TYPES[exactKind]} operations for ${exactKind}`;
                    return operations.length ? '' : 'No supported operations';
                };
                let raw = await worldArchitectJSON(world, job.model, batchMessages, maxTokens, 'operations');
                let operations = decode(raw);
                if (issue(operations)) {
                    const firstIssue = issue(operations);
                    raw = await worldArchitectJSON(world, job.model, [
                        ...batchMessages,
                        { role: 'assistant', content: JSON.stringify(raw).slice(0, 5000) },
                        { role: 'user', content: `Your answer did not satisfy this batch: ${firstIssue}. ${exactKind ? worldArchitectExactBatchContract(exactKind, chunkCount) : `Rewrite the requested changes with supported types: ${[...ports.WORLD_ARCHITECT_OPERATION_TYPES].join(', ')}.`} Return only corrected JSON.` }
                    ], maxTokens, 'operations');
                    operations = decode(raw);
                }
                const remainingIssue = issue(operations);
                if (remainingIssue) {
                    const types = [...new Set(worldArchitectOperationArray(raw).map(operation =>
                        String(operation?.type || operation?.operation || operation?.action || 'unknown')))].slice(0, 6);
                    const modelReason = String(raw?.error || raw?.refusal || raw?.reason || raw?.message || '').slice(0, 180);
                    throw new Error(`${remainingIssue}. Returned operation types: ${types.join(', ') || 'none'}.${modelReason ? ` Model response: ${modelReason}` : ''} Resume will retry only missing records; successful parts remain saved.`);
                }
                operations.forEach(operation => { operation.batchId = batch.id; });
                job.operations.push(...operations);
                completedCount += exactKind ? chunkCount : 0;
                job.updatedAt = Date.now();
                await persistWorldArchitectCheckpoint(world);
                renderWorldArchitectAgent();
            } while (exactKind && completedCount < targetCount);
            job.completedBatchIds.push(batch.id);
            job.updatedAt = Date.now();
            await persistWorldArchitectCheckpoint(world);
            renderWorldArchitectAgent();
        } catch (error) {
            job.status = 'failed'; job.error = `Stopped at ${batch.label}: ${error.message}`; job.updatedAt = Date.now();
            await persistWorldArchitectCheckpoint(world);
            renderWorldArchitectAgent(); return;
        }
    }
    job.status = 'review'; job.updatedAt = Date.now();
    await persistWorldArchitectCheckpoint(world);
    renderWorldArchitectAgent();
}

async function handleWorldArchitectAction(action) {
    const world = ports.state.editingWorld;
    const job = world?.architectJob;
    if (!world || !job) return;
    if (action === 'generate') return runWorldArchitectJob();
    if (action === 'cancel') { job.cancelRequested = true; (0, ports.showToast)('The Architect will pause after the current request.', 'info'); return; }
    if (action === 'discard') {
        delete world.architectJob;
        await persistWorldArchitectCheckpoint(world, true);
        renderWorldArchitectAgent(); return;
    }
    if (action === 'undo' && world.architectUndo?.snapshot) {
        ports.state.editingWorld = (0, ports.safeJsonClone)(world.architectUndo.snapshot);
        const index = ports.state.worlds.findIndex(candidate => candidate.id === ports.state.editingWorld.id);
        if (index >= 0) ports.state.worlds[index] = (0, ports.safeJsonClone)(ports.state.editingWorld);
        await (0, ports.saveState)();
        await (0, ports.verifyWorldPersisted)(ports.state.editingWorld);
        (0, ports.openWorldStudio)();
        document.querySelector('.world-studio-tab[data-tab="w-architect-agent"]')?.click();
        (0, ports.showToast)('Architect changes undone and saved.', 'success');
        return;
    }
    if (action === 'apply') {
        worldArchitectSyncBasics(world);
        if (worldArchitectFingerprint(world) !== job.baseFingerprint || (Number(world.authoringRevision) || 0) !== job.baseRevision) {
            job.error = 'The world changed after this plan was created. Discard it and make a fresh plan.';
            (0, ports.showToast)(job.error, 'error'); renderWorldArchitectAgent(); return;
        }
        const staged = stageWorldArchitectJob(world, job);
        if (staged.blockers.length) {
            job.error = `Cannot apply yet: ${staged.blockers[0]}`;
            (0, ports.showToast)(job.error, 'error'); renderWorldArchitectAgent(); return;
        }
        const before = worldArchitectSnapshot(world);
        // World Structure is a derived place index. Refresh it in the staged
        // draft after an approved map/access/lore edit while retaining the
        // world's authored lorebook and place records.
        await (0, ports.ensureWorldLoreModules)();
        (0, ports.ensureWorldDoorIds)(staged.world);
        if (!staged.world.worldStructure || globalThis.HordeWorldLore.structureStatus(staged.world).state !== 'current') {
            globalThis.HordeWorldLore.generate(staged.world);
        }
        staged.world.authoringRevision = job.baseRevision + 1;
        staged.world.architectUndo = { jobId: job.id, createdAt: Date.now(), snapshot: before };
        staged.world.architectJob = { ...job, status: 'applied', appliedDeltas: staged.deltas, appliedHealth: staged.health.score, updatedAt: Date.now() };
        const index = ports.state.worlds.findIndex(candidate => candidate.id === staged.world.id);
        const previousStoredWorld = index >= 0 ? (0, ports.safeJsonClone)(ports.state.worlds[index]) : null;
        ports.state.editingWorld = staged.world;
        if (index >= 0) ports.state.worlds[index] = (0, ports.safeJsonClone)(staged.world);
        try {
            await (0, ports.saveState)();
            await (0, ports.verifyWorldPersisted)(staged.world);
        } catch (error) {
            // Do not strand the editor on an in-memory revision that was not
            // durably committed. Keep the review intact so Apply can be retried.
            ports.state.editingWorld = world;
            if (index >= 0 && previousStoredWorld) ports.state.worlds[index] = previousStoredWorld;
            job.status = 'review';
            job.error = `The changes were valid, but could not be saved: ${error.message}`;
            (0, ports.showToast)(job.error, 'error');
            renderWorldArchitectAgent();
            return;
        }
        (0, ports.openWorldStudio)();
        document.querySelector('.world-studio-tab[data-tab="w-architect-agent"]')?.click();
        (0, ports.showToast)('Architect changes applied and saved.', 'success');
    }
}

function setupWorldArchitectLogic() {
    const plan = document.getElementById('w-architect-plan-btn');
    if (!plan || plan.dataset.ready) return;
    plan.dataset.ready = '1';
    plan.onclick = () => void planWorldArchitectJob();
    document.getElementById('w-architect-refresh-models').onclick = () => void populateWorldArchitectModels(true);
    document.querySelectorAll('[data-world-architect-quick]').forEach(button => button.onclick = () => {
        const input = document.getElementById('w-architect-request');
        input.value = [input.value.trim(), button.dataset.worldArchitectQuick].filter(Boolean).join('\n');
        input.focus();
    });
    void populateWorldArchitectModels();
}
return {
    worldArchitectSnapshot,
    worldArchitectFingerprint,
    worldArchitectRequestedCounts,
    worldArchitectCountRecords,
    defaultWorldArchitectPlan,
    normalizeWorldArchitectPlan,
    normalizeWorldArchitectOperation,
    worldArchitectOperationCounts,
    worldArchitectFind,
    worldArchitectApplyFields,
    applyWorldArchitectOperation,
    stageWorldArchitectJob,
    worldArchitectIndex,
    worldArchitectExactBatchKind,
    worldArchitectBatchIndex,
    worldArchitectExactBatchContract,
    worldArchitectOperationArray,
    parseWorldArchitectJSON,
    worldArchitectResponseCandidates,
    worldArchitectJSON,
    worldArchitectSyncBasics,
    persistWorldArchitectCheckpoint,
    populateWorldArchitectModels,
    worldArchitectOperationLabel,
    renderWorldArchitectAgent,
    planWorldArchitectJob,
    runWorldArchitectJob,
    handleWorldArchitectAction,
    setupWorldArchitectLogic
};
}
const api = Object.freeze({ create });
root.HordeWorldArchitect = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
