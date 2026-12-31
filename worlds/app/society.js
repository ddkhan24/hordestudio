/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
function normalizeWorldRelationship(raw) {
    const a = String(raw?.a || raw?.from || raw?.sourceNpcId || '').trim().slice(0, 80);
    const b = String(raw?.b || raw?.to || raw?.targetNpcId || '').trim().slice(0, 80);
    return {
        a, b,
        label: String(raw?.label || '').trim().slice(0, 80),
        score: livingClamp(raw?.score == null ? 0 : raw.score, -100, 100),
        reason: String(raw?.reason || '').trim().slice(0, 240)
    };
}

function normalizeWorldRelationships(world) {
    if (!world) return world;
    if (!Array.isArray(world.relationships)) {
        if (world.relationships) delete world.relationships;
        if (!world.relationships) world.relationships = [];
    }
    const people = new Set((world.entities || []).map(entity => String(entity?.id || '')));
    const byPair = new Map();
    world.relationships.slice(0, (0, __hordeExtractPorts.RELATIONSHIP_CAP)).map((0, __hordeExtractPorts.normalizeWorldRelationship)).forEach(relation => {
        if (!relation.a || !relation.b || relation.a === relation.b) return;
        if (!people.has(relation.a) || !people.has(relation.b)) return;
        byPair.set((0, __hordeExtractPorts.relationshipKey)(relation.a, relation.b), relation);   // last write wins
    });
    world.relationships = [...byPair.values()];
    if (!world.relationships.length) delete world.relationships;
    return world;
}

function readWorldRelationships(world) {
    if (!Array.isArray(world?.relationships)) return [];
    const people = new Set((world.entities || []).map(entity => String(entity?.id || '')));
    const byPair = new Map();
    world.relationships.slice(0, (0, __hordeExtractPorts.RELATIONSHIP_CAP)).map((0, __hordeExtractPorts.normalizeWorldRelationship)).forEach(relation => {
        if (!relation.a || !relation.b || relation.a === relation.b) return;
        if (!people.has(relation.a) || !people.has(relation.b)) return;
        byPair.set((0, __hordeExtractPorts.relationshipKey)(relation.a, relation.b), relation);
    });
    return [...byPair.values()];
}

function seedRelationshipsFromWorld(world) {
    const seeded = {};
    (0, __hordeExtractPorts.readWorldRelationships)(world).forEach(relation => {
        seeded[(0, __hordeExtractPorts.relationshipKey)(relation.a, relation.b)] = {
            score: relation.score, label: relation.label, reason: relation.reason
        };
    });
    return seeded;
}

function syncRelationshipsWithWorld(world, sess) {
    if (!sess) return 0;
    if (!sess.npcRelationships || typeof sess.npcRelationships !== 'object' || Array.isArray(sess.npcRelationships)) {
        sess.npcRelationships = {};
    }
    let added = 0;
    (0, __hordeExtractPorts.readWorldRelationships)(world).forEach(relation => {
        const key = (0, __hordeExtractPorts.relationshipKey)(relation.a, relation.b);
        if (sess.npcRelationships[key]) return;
        sess.npcRelationships[key] = {
            score: relation.score, label: relation.label, reason: relation.reason
        };
        added++;
    });
    return added;
}

function authoredLocationState(location) {
    if (!location) return null;
    const conditions = (Array.isArray(location.conditions) ? location.conditions : [])
        .map(entry => String(typeof entry === 'string' ? entry : entry?.label || '').trim())
        .filter(Boolean).slice(0, 20);
    if (!conditions.length) return null;
    return {
        conditions: conditions.map((label, index) => ({
            id: livingId('condition', `${location.id}_${label || index}`),
            label: label.slice(0, 120),
            expiresTurn: null            // authored conditions stand until play changes them
        })),
        controlFactionId: '',
        resources: {}
    };
}

function seedLocationStatesFromWorld(world) {
    const states = {};
    (world?.locations || []).forEach(location => {
        const state = (0, __hordeExtractPorts.authoredLocationState)(location);
        if (state) states[location.id] = state;
    });
    // Territory is a claim on the ground, so a holding opens under its holder.
    (0, __hordeExtractPorts.readWorldFactions)(world).forEach(faction => {
        faction.territory.forEach(locId => {
            const state = states[locId] || (states[locId] = {
                conditions: [], controlFactionId: '', resources: {}
            });
            if (!state.controlFactionId) state.controlFactionId = faction.id;
        });
    });
    return states;
}

function syncLocationStatesWithWorld(world, sess) {
    if (!sess) return 0;
    if (!sess.locationStates || typeof sess.locationStates !== 'object' || Array.isArray(sess.locationStates)) {
        sess.locationStates = {};
    }
    let added = 0;
    Object.entries((0, __hordeExtractPorts.seedLocationStatesFromWorld)(world)).forEach(([locId, state]) => {
        if (sess.locationStates[locId]) return;
        sess.locationStates[locId] = state;
        added++;
    });
    return added;
}

function normalizeWorldSandboxConfig(world) {
    if (!world) return {};
    const raw = isPlainObject(world.sandboxConfig) ? world.sandboxConfig : {};
    world.sandboxConfig = {
        enabled: raw.enabled === true,
        // Existing worlds retain their prior door behavior until an author opts out.
        doorAccess: raw.doorAccess !== false,
        scale: ['local', 'regional', 'kingdom', 'continent'].includes(raw.scale) ? raw.scale : 'regional',
        calendar: String(raw.calendar || 'Four seasonal quarters').slice(0, 120),
        seasonDays: livingClamp(raw.seasonDays == null ? 30 : raw.seasonDays, 1, 365),
        politics: raw.politics !== false,
        conflict: raw.conflict !== false,
        law: raw.law !== false,
        seasons: raw.seasons !== false,
        growth: raw.growth !== false,
        principles: String(raw.principles || '').slice(0, 4000)
    };
    const locationIds = new Set((world.locations || []).map(location => location.id));
    const factionIds = new Set((world.factions || []).map(faction => faction.id));
    const npcIds = new Set((world.entities || []).filter(entity => entity.type === 'npc').map(entity => entity.id));
    const groupIds = new Set((world.groups || []).map(group => group.id));
    const householdIds = new Set((world.groups || []).filter(group => ['household', 'family'].includes(String(group.type || '').toLowerCase())).map(group => group.id));
    const used = new Set();
    world.startingLives = (Array.isArray(world.startingLives) ? world.startingLives : [])
        .filter(isPlainObject).slice(0, 40).map((life, index) => {
            let id = String(life.id || livingId('origin', life.name || index)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
            while (used.has(id)) id = `${id}_${index + 1}`;
            used.add(id);
            const startLocationId = locationIds.has(life.startLocationId)
                ? life.startLocationId : (world.startLocationId || world.locations?.[0]?.id || '');
            const homeLocationId = locationIds.has(life.homeLocationId) ? life.homeLocationId : '';
            const factionId = factionIds.has(life.factionId) ? life.factionId : '';
            const memberships = [...new Set((Array.isArray(life.groupIds) ? life.groupIds : [life.groupId])
                .map(value => String(value || '').trim()).filter(value => groupIds.has(value)))].slice(0, 20);
            const householdId = householdIds.has(life.householdId) ? life.householdId : '';
            if (householdId && !memberships.includes(householdId)) memberships.unshift(householdId);
            const startingRelationships = (Array.isArray(life.startingRelationships) ? life.startingRelationships : [])
                .filter(isPlainObject).map(relationship => ({
                    npcId: npcIds.has(relationship.npcId) ? relationship.npcId : '',
                    label: String(relationship.label || relationship.relationship || '').trim().slice(0, 100),
                    disposition: livingClamp(relationship.disposition == null ? 65 : relationship.disposition, 0, 100)
                })).filter(relationship => relationship.npcId && relationship.label).filter((relationship, relationshipIndex, all) =>
                    all.findIndex(candidate => candidate.npcId === relationship.npcId) === relationshipIndex).slice(0, 40);
            const statOverrides = {};
            if (isPlainObject(life.statOverrides)) {
                Object.entries(life.statOverrides).slice(0, 40).forEach(([key, value]) => {
                    if (Number.isFinite(Number(value))) statOverrides[String(key).slice(0, 80)] = Number(value);
                });
            }
            return {
                id,
                name: String(life.name || `Starting Life ${index + 1}`).slice(0, 100),
                icon: String(life.icon || '◈').slice(0, 8),
                role: String(life.role || life.name || 'wanderer').slice(0, 100),
                socialRank: String(life.socialRank || 'commoner').slice(0, 80),
                description: String(life.description || '').slice(0, 500),
                startLocationId,
                homeLocationId,
                householdId,
                groupIds: memberships,
                startingRelationships,
                factionId,
                factionReputation: livingClamp(life.factionReputation || 0, -100, 100),
                title: String(life.title || '').slice(0, 120),
                outfit: String(life.outfit || '').slice(0, 300),
                inventory: (Array.isArray(life.inventory) ? life.inventory : String(life.inventory || '').split(','))
                    .map(item => String(item || '').trim()).filter(Boolean).slice(0, 60),
                obligations: (Array.isArray(life.obligations) ? life.obligations : String(life.obligations || '').split('\n'))
                    .map(item => String(item || '').trim()).filter(Boolean).slice(0, 30),
                privileges: (Array.isArray(life.privileges) ? life.privileges : String(life.privileges || '').split('\n'))
                    .map(item => String(item || '').trim()).filter(Boolean).slice(0, 30),
                skills: (Array.isArray(life.skills) ? life.skills : String(life.skills || '').split('\n'))
                    .map(item => String(item || '').trim()).filter(Boolean).slice(0, 40),
                perks: (Array.isArray(life.perks) ? life.perks : String(life.perks || '').split('\n'))
                    .map(item => String(item || '').trim()).filter(Boolean).slice(0, 40),
                legalStatus: String(life.legalStatus || 'free').slice(0, 100),
                holdings: (Array.isArray(life.holdings) ? life.holdings : String(life.holdings || '').split(','))
                    .map(item => String(item || '').trim()).filter(Boolean).slice(0, 30),
                statOverrides,
                intro: String(life.intro || '').slice(0, 6000)
            };
        });
    return world.sandboxConfig;
}

function seedWorldSocietyState(world) {
    const config = (0, __hordeExtractPorts.normalizeWorldSandboxConfig)(world);
    const settlementTypes = new Set(['area', 'building', 'outdoor']);
    const settlements = {};
    (world.locations || []).forEach(location => {
        if (location.simulateSettlement === false) return;
        const isSettlement = location.simulateSettlement === true
            || settlementTypes.has(String(location.mapType || '').toLowerCase())
                && /(village|town|city|keep|castle|port|harbor|market|camp|fort|hold|court|abbey|farm|manor)/i.test(`${location.name} ${location.region || ''}`);
        if (!isSettlement) return;
        settlements[location.id] = {
            name: location.name,
            population: livingClamp(location.population == null ? ({ local: 120, regional: 500, kingdom: 1800, continent: 5000 }[config.scale] || 500) : location.population, 1, 10000000),
            food: livingClamp(location.food == null ? 60 : location.food, 0, 100),
            wealth: livingClamp(location.wealth ?? 50, 0, 100),
            security: livingClamp(location.security ?? 50, 0, 100),
            unrest: livingClamp(location.unrest ?? 10, 0, 100),
            growth: 0,
            controlFactionId: String(location.controlFactionId || '')
        };
    });
    return {
        version: 1,
        season: 'Spring',
        year: 1,
        settlements,
        conflicts: [],
        developments: [],
        lastTickTurn: 0
    };
}

function normalizeWorldSocietyState(world, sess) {
    const config = (0, __hordeExtractPorts.normalizeWorldSandboxConfig)(world);
    if (!config.enabled) return null;
    if (!isPlainObject(sess.society)) sess.society = (0, __hordeExtractPorts.seedWorldSocietyState)(world);
    const seeded = (0, __hordeExtractPorts.seedWorldSocietyState)(world);
    if (!isPlainObject(sess.society.settlements)) sess.society.settlements = {};
    Object.entries(seeded.settlements).forEach(([id, value]) => {
        if (!isPlainObject(sess.society.settlements[id])) sess.society.settlements[id] = value;
    });
    Object.keys(sess.society.settlements).forEach(id => {
        if (!world.locations.some(location => location.id === id)) {
            delete sess.society.settlements[id];
            return;
        }
        const settlement = sess.society.settlements[id];
        settlement.name = String(settlement.name || (0, __hordeExtractPorts.getLocationRef)(world, id)?.name || id).slice(0, 120);
        settlement.population = livingClamp(settlement.population || 1, 1, 10000000);
        ['food', 'wealth', 'security', 'unrest'].forEach(key => {
            settlement[key] = livingClamp(settlement[key] == null ? 50 : settlement[key], 0, 100);
        });
        settlement.growth = livingClamp(settlement.growth || 0, -100, 100);
        settlement.controlFactionId = String(settlement.controlFactionId || sess.locationStates?.[id]?.controlFactionId || '');
    });
    if (!Array.isArray(sess.society.conflicts)) sess.society.conflicts = [];
    if (!Array.isArray(sess.society.developments)) sess.society.developments = [];
    sess.society.conflicts = sess.society.conflicts.slice(-60);
    sess.society.developments = sess.society.developments.slice(-80);
    sess.society.lastTickTurn = Math.max(0, parseInt(sess.society.lastTickTurn) || 0);
    const time = (0, __hordeExtractPorts.getWorldTimeData)(world, sess);
    const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
    const seasonIndex = Math.floor(Math.max(0, time.days - 1) / config.seasonDays);
    sess.society.season = seasons[seasonIndex % seasons.length];
    sess.society.year = Math.floor(seasonIndex / seasons.length) + 1;
    if (!isPlainObject(sess.playerIdentity)) sess.playerIdentity = {};
    if (!isPlainObject(sess.legalStanding)) sess.legalStanding = {};
    return sess.society;
}

function normalizeAuthoredWorld(world) {
    if (!world) return world;
    globalThis.HordeWorldLore?.migrate(world);
    // A hand-edited or truncated file can carry holes in these arrays, and a
    // hole is not a place or a person — every pass below would throw on it.
    world.locations = (Array.isArray(world.locations) ? world.locations : []).filter(isPlainObject);
    world.entities = (Array.isArray(world.entities) ? world.entities : []).filter(isPlainObject);
    const residents = world.actionRules?.residents;
    if (isPlainObject(residents)) {
        const ids = new Set(world.entities.filter(actor => actor.type === 'npc').map(actor => actor.id));
        for (const id of Object.keys(residents)) if (!ids.has(id)) delete residents[id];
    }
    globalThis.HordeMapEditor?.normalize(world);
    (0, __hordeExtractPorts.normalizeWorldPresentation)(world);
    const validMediaIds = new Set(world.mediaAssets.map(asset => asset.id));
    if (world.presentation.mapSkinAssetId && !validMediaIds.has(world.presentation.mapSkinAssetId)) {
        world.presentation.mapSkinAssetId = '';
    }

    (0, __hordeExtractPorts.normalizeWorldShops)(world);
    world.locations.forEach(location => {
        if (!isPlainObject(location.visuals)) location.visuals = {};
        location.visuals.backgroundAssetId = String(location.visuals.backgroundAssetId || '').slice(0, 160);
        location.visuals.backgroundPosition = String(location.visuals.backgroundPosition || 'center').slice(0, 80);
        if (location.visuals.backgroundAssetId && !validMediaIds.has(location.visuals.backgroundAssetId)) {
            location.visuals.backgroundAssetId = '';
        }
        if (location.conditions !== undefined) {
            const conditions = (Array.isArray(location.conditions) ? location.conditions : [])
                .map(entry => String(typeof entry === 'string' ? entry : entry?.label || '').trim())
                .filter(Boolean).slice(0, 20);
            if (conditions.length) location.conditions = conditions;
            else delete location.conditions;
        }
    });
    world.entities.forEach(entity => {
        if (!isPlainObject(entity.visuals)) entity.visuals = {};
        entity.visuals.portraitAssetId = String(entity.visuals.portraitAssetId || '').slice(0, 160);
        entity.visuals.portraitPosition = String(entity.visuals.portraitPosition || 'center').slice(0, 80);
        entity.visuals.dialogueColor = /^#[0-9a-f]{6}$/i.test(String(entity.visuals.dialogueColor || ''))
            ? String(entity.visuals.dialogueColor).toUpperCase() : '';
        if (entity.visuals.portraitAssetId && !validMediaIds.has(entity.visuals.portraitAssetId)) {
            entity.visuals.portraitAssetId = '';
        }
        // A vendor bound to a location that no longer exists is not a vendor.
        if (entity.vendorFor && !world.locations.some(l => l.id === entity.vendorFor)) {
            delete entity.vendorFor;
        }
    });
    (0, __hordeExtractPorts.normalizeWorldDirectoryData)(world);
    // After locations and entities, so a membership, a standing or a claim on
    // ground that names something gone clears rather than reaching an export.
    (0, __hordeExtractPorts.normalizeWorldFactions)(world);
    const authoredFactionIds = new Set((world.factions || []).map(faction => faction.id));
    world.locations.forEach(location => {
        if (location.population != null) location.population = livingClamp(location.population, 1, 10000000);
        if (location.food != null) location.food = livingClamp(location.food, 0, 100);
        if (location.unrest != null) location.unrest = livingClamp(location.unrest, 0, 100);
        if (location.controlFactionId && !authoredFactionIds.has(location.controlFactionId)) {
            delete location.controlFactionId;
        }
    });
    (0, __hordeExtractPorts.normalizeWorldRelationships)(world);
    (0, __hordeExtractPorts.normalizeWorldSandboxConfig)(world);
    (0, __hordeExtractPorts.normalizeWorldGameRules)(world);
    (0, __hordeExtractPorts.normalizeWorldStartingQuests)(world);
    (0, __hordeExtractPorts.normalizeWorldKernelConfig)(world);
    world.worldAgent = (0, __hordeExtractPorts.normalizeWorldAgentConfig)(world);
    return world;
}

function normalizeNpcKnowledgeEntry(raw, defaults = {}) {
    const item = typeof raw === 'string' ? { text: raw } : (isPlainObject(raw) ? raw : {});
    const sourceType = (0, __hordeExtractPorts.WORLD_KNOWLEDGE_SOURCES).has(item.sourceType || item.source)
        ? (item.sourceType || item.source) : (defaults.sourceType || 'unknown');
    const confidence = livingClamp(item.confidence == null
        ? (sourceType === 'witnessed' ? 1 : sourceType === 'told' ? 0.72 : 0.55)
        : item.confidence, 0, 1);
    const turn = Math.max(0, parseInt(item.turn ?? defaults.turn) || 0);
    const text = String(item.text || item.observation || defaults.text || '').trim().slice(0, 500);
    if (!text) return null;
    return {
        id: String(item.id || defaults.id || livingId('obs', `${turn}_${text}`)).slice(0, 100),
        eventId: String(item.eventId || item.event_id || defaults.eventId || '').slice(0, 100),
        text,
        sourceType,
        source: sourceType,
        sourceNpcId: String(item.sourceNpcId || item.source_npc_id || defaults.sourceNpcId || '').slice(0, 100),
        sourceObservationId: String(item.sourceObservationId || '').slice(0, 100),
        originObservationId: String(item.originObservationId || '').slice(0, 100),
        originNpcId: String(item.originNpcId || '').slice(0, 100),
        reportedSourceType: String(item.reportedSourceType || '').slice(0, 40),
        deliveryActionId: String(item.deliveryActionId || '').slice(0, 100),
        deliveryEventId: String(item.deliveryEventId || '').slice(0, 100),
        deliveryLocationId: String(item.deliveryLocationId || '').slice(0, 100),
        evidenceMode: String(item.evidenceMode || item.evidence_mode || defaults.evidenceMode
            || (sourceType === 'witnessed' ? 'direct' : sourceType === 'told' ? 'hearsay' : 'inference')).slice(0, 40),
        confidence,
        visibility: ['public', 'private'].includes(item.visibility) ? item.visibility : (defaults.visibility || 'private'),
        contradicted: item.contradicted === true,
        allowedToShare: item.allowedToShare !== false && item.allowed_to_share !== false,
        learnedAt: {
            turn,
            absoluteMinute: Math.max(0, parseInt(item.learnedAt?.absoluteMinute ?? item.absoluteMinute ?? defaults.absoluteMinute) || 0)
        },
        ...(globalThis.HordeNpcBeliefs?.claim(item.belief) ? { belief: globalThis.HordeNpcBeliefs.claim(item.belief) } : {}),
        ...(item.channel ? { channel: String(item.channel).slice(0, 80) } : {}),
        ...(item.kind ? { kind: String(item.kind).slice(0, 80) } : {}),
        ...(item.sourceLocationId ? { sourceLocationId:
            String(item.sourceLocationId).slice(0, 100) } : {}),
        ...(Array.isArray(item.tags) ? { tags: item.tags.filter(tag =>
            typeof tag === 'string').slice(0, 8).map(tag => tag.slice(0, 80)) } : {}),
        turn
    };
}

function addNpcKnowledge(world, sess, npcRef, raw, defaults = {}) {
    const npcId = (0, __hordeExtractPorts.resolveNpcId)(world, npcRef, sess) || String(npcRef || '');
    const entState = sess?.entityStates?.[npcId];
    if (!npcId || !entState) return null;
    const entry = (0, __hordeExtractPorts.normalizeNpcKnowledgeEntry)(raw, defaults);
    if (!entry) return null;
    if (!Array.isArray(entState.observations)) entState.observations = [];
    if (entry.sourceType === 'told' && !entry.belief) {
        const fact = globalThis.HordeNpcBeliefs?.deliveredClaim(entry, entState.observations);
        if (fact) entry.belief = fact;
    }
    const duplicate = entState.observations.find(item => item.id === entry.id
        || (entry.sourceType === 'told' && item.sourceType === 'told'
            && entry.sourceNpcId && entry.sourceObservationId
            && item.sourceNpcId === entry.sourceNpcId
            && item.sourceObservationId === entry.sourceObservationId)
        || (entry.sourceType !== 'told' && item.sourceType === entry.sourceType
            && !item.sourceObservationId && !entry.sourceObservationId
            && ((entry.eventId && item.eventId === entry.eventId)
                || (!entry.eventId && !item.eventId && !entry.kind?.startsWith('physical_')
                    && String(item.text || '').toLowerCase() === entry.text.toLowerCase()))));
    if (duplicate) {
        if (entry.confidence > Number(duplicate.confidence || 0)) Object.assign(duplicate, entry);
        return duplicate;
    }
    entState.observations.push(entry);
    (0, __hordeExtractPorts.worldDebugActivity)(world, sess, 'knowledge_recorded', {
        recipientId: npcId, observationId: entry.id, sourceType: entry.sourceType,
        evidenceMode: entry.evidenceMode, content: entry.text,
        sourceNpcId: entry.sourceNpcId || null,
        sourceObservationId: entry.sourceObservationId || null,
        originObservationId: entry.originObservationId || null,
        eventId: entry.eventId || null, confidence: entry.confidence,
        locationId: entry.sourceLocationId || null,
        learnedAt: entry.learnedAt || null
    }, { turn: entry.learnedAt?.turn ?? entry.turn ?? sess.turnCount,
        worldMinute: entry.learnedAt?.absoluteMinute ?? entry.absoluteMinute });
    return entry;
}

function normalizeWorldConsequences(world, sess) {
    if (!Array.isArray(sess.consequences)) sess.consequences = [];
    const locationIds = new Set((world.locations || []).map(location => location.id));
    const entityIds = new Set((world.entities || []).map(entity => entity.id));
    sess.consequences = sess.consequences.slice(-300).map((raw, index) => {
        const item = isPlainObject(raw) ? raw : { detail: String(raw || '') };
        const state = (0, __hordeExtractPorts.WORLD_CONSEQUENCE_STATES).has(item.state) ? item.state : 'created';
        const createdTurn = Math.max(1, parseInt(item.createdTurn) || 1);
        return {
            id: String(item.id || livingId('consequence', `${createdTurn}_${index}_${item.title || item.detail}`)).slice(0, 100),
            type: String(item.type || 'world').slice(0, 60),
            title: String(item.title || item.detail || 'Unresolved consequence').slice(0, 160),
            detail: String(item.detail || item.title || '').slice(0, 600),
            state,
            createdTurn,
            updatedTurn: Math.max(createdTurn, parseInt(item.updatedTurn) || createdTurn),
            locationId: locationIds.has(item.locationId) ? item.locationId : '',
            actorIds: [...new Set((Array.isArray(item.actorIds) ? item.actorIds : [])
                .filter(id => id === 'player' || entityIds.has(id)))].slice(0, 20),
            sourceEventId: String(item.sourceEventId || '').slice(0, 100),
            severity: livingClamp(item.severity == null ? 35 : item.severity, 0, 100),
            escalateAfterTurns: Math.max(0, parseInt(item.escalateAfterTurns) || 0),
            decayAfterTurns: Math.max(0, parseInt(item.decayAfterTurns) || 0),
            resolvedTurn: item.resolvedTurn == null ? null : Math.max(createdTurn, parseInt(item.resolvedTurn) || createdTurn),
            evidence: String(item.evidence || '').slice(0, 400),
            visibility: ['public', 'private', 'hidden'].includes(item.visibility) ? item.visibility : 'private'
        };
    });
    return sess.consequences;
}

function createWorldConsequence(world, sess, raw) {
    const policy = (0, __hordeExtractPorts.normalizeWorldGameRules)(world).consequences;
    if (policy?.enabled === false) return null;
    (0, __hordeExtractPorts.normalizeWorldConsequences)(world, sess);
    const turn = Math.max(1, parseInt(sess.turnCount) || 1);
    const sourceEventId = String(raw?.sourceEventId || '').slice(0, 100);
    const existing = sourceEventId && sess.consequences.find(item => item.sourceEventId === sourceEventId);
    if (existing) return existing;
    const entry = {
        ...raw,
        state: raw?.state || 'created',
        createdTurn: turn,
        updatedTurn: turn,
        escalateAfterTurns: raw?.escalateAfterTurns == null ? policy.escalationTurns : raw.escalateAfterTurns,
        decayAfterTurns: raw?.decayAfterTurns == null ? policy.decayTurns : raw.decayAfterTurns
    };
    sess.consequences.push(entry);
    (0, __hordeExtractPorts.normalizeWorldConsequences)(world, sess);
    const maxActive = Math.max(10, parseInt(policy?.maxActive) || 120);
    const resolved = sess.consequences.filter(item => item.state === 'resolved');
    const active = sess.consequences.filter(item => item.state !== 'resolved');
    sess.consequences = [...resolved.slice(-100), ...active.slice(-maxActive)];
    return sess.consequences[sess.consequences.length - 1];
}

function advanceWorldConsequences(world, sess, turn) {
    const consequences = (0, __hordeExtractPorts.normalizeWorldConsequences)(world, sess);
    let changed = 0;
    consequences.forEach(item => {
        if (item.state === 'resolved') return;
        const age = turn - item.createdTurn;
        let next = item.state;
        if (item.state === 'created') next = 'active';
        if (item.escalateAfterTurns > 0 && age >= item.escalateAfterTurns && item.severity >= 50) next = 'escalating';
        if (item.decayAfterTurns > 0 && age >= item.decayAfterTurns && item.severity < 50) next = 'decaying';
        if (next === 'decaying' && age >= item.decayAfterTurns + 3) {
            next = 'resolved';
            item.resolvedTurn = turn;
        }
        if (next !== item.state) {
            item.state = next;
            item.updatedTurn = turn;
            changed++;
        }
    });
    return changed;
}

function normalizeLivingWorldState(world, sess) {
    if (!world || !sess) return sess;
    // This normalization resolves hundreds of references on every tick. Build
    // per-call indexes so mutable World definitions never leave a stale cache.
    // Match getLocationRef: canonical IDs win, and duplicate IDs/names fail.
    const locationIds = new Set();
    const locationById = new Map();
    const locationByName = new Map();
    for (const location of world.locations || []) {
        locationIds.add(location.id);
        for (const [index, value] of [[locationById, location.id], [locationByName, location.name]]) {
            const key = String(value || '').trim().toLowerCase();
            if (index.has(key)) index.set(key, null);
            else index.set(key, location);
        }
    }
    const resolveLocation = ref => {
        if (!ref) return null;
        const key = String(ref).trim().toLowerCase();
        return locationById.has(key) ? locationById.get(key) : locationByName.get(key) || null;
    };
    const npcIds = new Set((world.entities || []).filter(entity => entity.type === 'npc')
        .map(entity => entity.id));
    // Canonical immersion-engine state. Older timelines migrate lazily: the
    // first committed turn starts versioning without rewriting their history.
    if (!Array.isArray(sess.turnEvents)) sess.turnEvents = [];
    if (!Array.isArray(sess.worldTurnReceipts)) sess.worldTurnReceipts = [];
    sess.turnEvents = sess.turnEvents.slice(-1200);
    sess.worldTurnReceipts = sess.worldTurnReceipts.slice(-120);
    sess.worldStateVersion = Math.max(0, parseInt(sess.worldStateVersion) || 0);
    if (!Array.isArray(sess.pendingChecks)) {
        sess.pendingChecks = sess.pendingCheck ? [sess.pendingCheck] : [];
    }
    sess.pendingChecks = sess.pendingChecks
        .filter(item => item && typeof item === 'object' && !Array.isArray(item)).slice(0, 10);
    sess.pendingCheck = sess.pendingChecks[0] || null;
    if (!isPlainObject(sess.lastTurnAudit)) sess.lastTurnAudit = null;
    if (!Array.isArray(sess.playerSceneConditions)) sess.playerSceneConditions = [];
    if (typeof sess.playerActivity !== 'string') sess.playerActivity = '';
    // Shops, factions and society authored since this timeline began take effect
    // now. Each only ever adds what the timeline has never seen.
    (0, __hordeExtractPorts.syncMarketsWithWorldShops)(world, sess);
    (0, __hordeExtractPorts.syncFactionsWithWorld)(world, sess);
    (0, __hordeExtractPorts.syncRelationshipsWithWorld)(world, sess);
    (0, __hordeExtractPorts.syncLocationStatesWithWorld)(world, sess);
    if (!Array.isArray(sess.scheduledEvents)) sess.scheduledEvents = [];
    sess.playerMovementSerial = Math.max(0, parseInt(sess.playerMovementSerial) || 0);
    if (!sess.locationStates || typeof sess.locationStates !== 'object' || Array.isArray(sess.locationStates)) sess.locationStates = {};
    if (!sess.npcRelationships || typeof sess.npcRelationships !== 'object' || Array.isArray(sess.npcRelationships)) sess.npcRelationships = {};
    if (!sess.npcScheduleOverrides || typeof sess.npcScheduleOverrides !== 'object' || Array.isArray(sess.npcScheduleOverrides)) sess.npcScheduleOverrides = {};
    if (!isPlainObject(sess.dynamicExits)) sess.dynamicExits = {};
    if (!isPlainObject(sess.unlockedExits)) sess.unlockedExits = {};
    if (!Array.isArray(sess.factions)) sess.factions = [];
    if (!sess.economy || typeof sess.economy !== 'object' || Array.isArray(sess.economy)) sess.economy = {};
    if (!sess.economy.currency) sess.economy.currency = 'coin';
    if (!sess.economy.markets || typeof sess.economy.markets !== 'object' || Array.isArray(sess.economy.markets)) sess.economy.markets = {};
    if (!sess.playstyle || typeof sess.playstyle !== 'object' || Array.isArray(sess.playstyle)) sess.playstyle = {};
    if (!Number.isFinite(Number(sess.playstyle.turnsObserved))) sess.playstyle.turnsObserved = 0;
    if (!sess.playstyle.signals || typeof sess.playstyle.signals !== 'object' || Array.isArray(sess.playstyle.signals)) sess.playstyle.signals = {};
    if (!sess.playstyle.preferences || typeof sess.playstyle.preferences !== 'object' || Array.isArray(sess.playstyle.preferences)) sess.playstyle.preferences = {};
    if (!Array.isArray(sess.playstyle.dominant)) sess.playstyle.dominant = [];
    if (!sess.playstyle.summary) sess.playstyle.summary = 'No clear playstyle pattern yet.';
    if (!Array.isArray(sess.worldNews)) sess.worldNews = [];
    (0, __hordeExtractPorts.normalizeWorldConsequences)(world, sess);
    Object.values(sess.entityStates || {}).forEach(entState => {
        entState.observations = (Array.isArray(entState.observations) ? entState.observations : [])
            .map(item => (0, __hordeExtractPorts.normalizeNpcKnowledgeEntry)(item)).filter(Boolean);
    });
    (0, __hordeExtractPorts.normalizeWorldSocietyState)(world, sess);
    // Knowledge tracking arrived after some timelines were saved; items with no
    // record of who knows them are treated as already-circulating common talk
    // rather than retroactively hidden from characters who plausibly heard.
    sess.worldNews = sess.worldNews.slice(-80).map(item => {
        const entry = (item && typeof item === 'object' && !Array.isArray(item))
            ? item : { text: String(item || '') };
        entry.knownBy = Array.isArray(entry.knownBy)
            ? [...new Set(entry.knownBy.map(id => String(id || '')).filter(Boolean))].slice(0, 40)
            : null;
        entry.playerWitnessed = entry.playerWitnessed === true;
        entry.transmissions = (Array.isArray(entry.transmissions) ? entry.transmissions : []).slice(-80).map(record => ({
            from: String(record?.from || '').slice(0, 100),
            to: String(record?.to || '').slice(0, 100),
            turn: Math.max(0, parseInt(record?.turn) || 0),
            locationId: String(record?.locationId || '').slice(0, 100),
            confidence: livingClamp(record?.confidence == null ? 0.7 : record.confidence, 0, 1)
        }));
        return entry;
    });
    sess.lastLivingWorldTick = Math.max(0, parseInt(sess.lastLivingWorldTick) || 0);
    sess.lastLivingWorldMinute = Math.max(0, parseInt(sess.lastLivingWorldMinute) || 0);
    sess.lastNpcSimulationMinute = Math.max(0, parseInt(sess.lastNpcSimulationMinute) || 0);
    sess.lastWorldAgentTurn = Math.max(0, parseInt(sess.lastWorldAgentTurn) || 0);
    if (!sess.livingWorldActivity || typeof sess.livingWorldActivity !== 'object' || Array.isArray(sess.livingWorldActivity)) {
        sess.livingWorldActivity = {};
    }
    ['turn', 'events', 'goals', 'factions', 'markets', 'scheduleMoves', 'activeSchedules'].forEach(key => {
        sess.livingWorldActivity[key] = Math.max(0, parseInt(sess.livingWorldActivity[key]) || 0);
    });

    // A living-world session must have something concrete to simulate and
    // display even before the model creates factions or future events. Seed
    // the player's current place as a persistent local-state record. Other
    // locations are initialized lazily when visited or changed.
    const currentLocation = resolveLocation(sess.playerLocation);
    if (currentLocation && !sess.locationStates[currentLocation.id]) {
        sess.locationStates[currentLocation.id] = {
            conditions: [],
            controlFactionId: '',
            resources: {}
        };
    }

    const scheduledNpcIds = new Set((0, __hordeExtractPorts.sessionNpcs)(world, sess).map(npc => npc.id));
    sess.scheduledEvents = sess.scheduledEvents.slice(0, 500).map((event, index) => ({
        id: String(event?.id || `event_${index + 1}`).slice(0, 80),
        title: String(event?.title || 'Unnamed event').slice(0, 120),
        description: String(event?.description || event?.title || 'Something changes in the world.').slice(0, 500),
        status: ['scheduled', 'triggered', 'cancelled'].includes(event?.status) ? event.status : 'scheduled',
        urgent: event?.urgent === true,
        reportedWarning: event?.reportedWarning === true,
        reportedWarningSpeaker: String(event?.reportedWarningSpeaker || '').slice(0, 80),
        narratedWarningSourceKey: String(event?.narratedWarningSourceKey || '').slice(0, 500),
        sourceReceiptId: String(event?.sourceReceiptId || '').slice(0, 100),
        sceneResolution: String(event?.sceneResolution || '').slice(0, 1000),
        resolutionReceiptId: String(event?.resolutionReceiptId || '').slice(0, 100),
        playerAbsentCondition: event?.playerAbsentCondition?.type === 'player_absent_at_meeting_place'
            && resolveLocation(event.playerAbsentCondition.returnLocationId)
            && scheduledNpcIds.has(event.playerAbsentCondition.promisorId)
            ? { type: 'player_absent_at_meeting_place',
                returnLocationId: resolveLocation(event.playerAbsentCondition.returnLocationId).id,
                promisorId: String(event.playerAbsentCondition.promisorId).slice(0, 80),
                playerMovementSerial: Math.max(0, parseInt(event.playerAbsentCondition.playerMovementSerial) || 0),
                action: 'search_party' } : null,
        conditionResolution: event?.conditionResolution === 'player_present' ? 'player_present' : '',
        conditionResolvedTurn: Math.max(0, parseInt(event?.conditionResolvedTurn) || 0),
        dueTurn: event?.dueTurn == null ? null : Math.max(1, parseInt(event.dueTurn) || 1),
        dueMinute: event?.dueMinute == null ? null : Math.max(0, parseInt(event.dueMinute) || 0),
        repeatEveryTurns: Math.max(0, parseInt(event?.repeatEveryTurns) || 0),
        repeatEveryMinutes: Math.max(0, parseInt(event?.repeatEveryMinutes) || 0),
        locationId: resolveLocation(event?.locationId)?.id || null,
        conditionOnTrigger: event?.conditionOnTrigger ? String(event.conditionOnTrigger).slice(0, 120) : '',
        conditionDurationTurns: Math.max(0, parseInt(event?.conditionDurationTurns) || 0),
        factionId: event?.factionId ? String(event.factionId).slice(0, 80) : '',
        influenceChange: livingClamp(event?.influenceChange || 0, -20, 20),
        lastTriggeredTurn: Math.max(0, parseInt(event?.lastTriggeredTurn) || 0)
    }));

    Object.keys(sess.locationStates).forEach(locId => {
        if (!locationIds.has(locId)) {
            delete sess.locationStates[locId];
            return;
        }
        const state = sess.locationStates[locId] || {};
        state.conditions = (Array.isArray(state.conditions) ? state.conditions : []).slice(0, 50).map((condition, index) => {
            const item = typeof condition === 'string' ? { label: condition } : (condition || {});
            return {
                id: String(item.id || livingId('condition', item.label || index)).slice(0, 80),
                label: String(item.label || 'Changed').slice(0, 120),
                expiresTurn: item.expiresTurn == null ? null : Math.max(1, parseInt(item.expiresTurn) || 1),
                ...(item.blocksTravel === true ? { blocksTravel: true } : {})
            };
        });
        state.controlFactionId = state.controlFactionId ? String(state.controlFactionId).slice(0, 80) : '';
        // Historical location metrics are no longer part of the active timeline.
        delete state.danger;
        delete state.prosperity;
        if (!state.resources || typeof state.resources !== 'object' || Array.isArray(state.resources)) state.resources = {};
        Object.keys(state.resources).forEach(key => {
            state.resources[key] = livingClamp(state.resources[key], 0, 999999);
        });
        sess.locationStates[locId] = state;
    });

    sess.factions = sess.factions.slice(0, 200).map((faction, index) => ({
        id: String(faction?.id || livingId('faction', faction?.name || index)).slice(0, 80),
        name: String(faction?.name || `Faction ${index + 1}`).slice(0, 120),
        reputation: livingClamp(faction?.reputation == null ? 0 : faction.reputation, -100, 100),
        influence: livingClamp(faction?.influence == null ? 50 : faction.influence, 0, 100),
        resources: livingClamp(faction?.resources == null ? 50 : faction.resources, 0, 999999),
        goal: String(faction?.goal || '').slice(0, 240),
        goalProgress: livingClamp(faction?.goalProgress || 0, 0, 100),
        status: ['active', 'weakened', 'defeated', 'disbanded'].includes(faction?.status) ? faction.status : 'active',
        territory: [...new Set((Array.isArray(faction?.territory) ? faction.territory : [])
            .map(ref => resolveLocation(ref)?.id)
            .filter(Boolean))].slice(0, 500),
        relations: (Array.isArray(faction?.relations) ? faction.relations : []).slice(0, 200).map(relation => ({
            factionId: String(relation?.factionId || '').slice(0, 80),
            score: livingClamp(relation?.score || 0, -100, 100)
        })),
        // Aims already achieved, so a victorious faction is not left inert and
        // the DM can refer to what it has actually accomplished.
        achievements: (Array.isArray(faction?.achievements) ? faction.achievements : [])
            .map(item => String(item || '').slice(0, 240)).filter(Boolean).slice(-10),
        // Authored follow-up aims, mirroring an NPC's goalPool.
        goalPool: (Array.isArray(faction?.goalPool) ? faction.goalPool : [])
            .map(entry => String(typeof entry === 'string' ? entry : entry?.goal || '').trim().slice(0, 240))
            .filter(Boolean).slice(0, 20)
    }));

    // Factions can be deleted by the narrative; every reference to a faction
    // that no longer exists is dropped here, the same way state for deleted
    // locations and NPCs is. Dangling ids otherwise accumulate forever and
    // travel into exports.
    const factionIds = new Set(sess.factions.map(faction => faction.id));
    sess.factions.forEach(faction => {
        faction.relations = faction.relations.filter(relation =>
            relation.factionId && relation.factionId !== faction.id && factionIds.has(relation.factionId));
    });
    Object.values(sess.locationStates).forEach(locState => {
        if (locState.controlFactionId && !factionIds.has(locState.controlFactionId)) locState.controlFactionId = '';
    });
    sess.scheduledEvents.forEach(event => {
        if (event.factionId && !factionIds.has(event.factionId)) {
            event.factionId = '';
            event.influenceChange = 0;
        }
    });

    Object.keys(sess.npcRelationships).forEach(key => {
        const rel = sess.npcRelationships[key] || {};
        rel.score = livingClamp(rel.score == null ? 0 : rel.score, -100, 100);
        rel.label = String(rel.label || '').slice(0, 80);
        rel.reason = String(rel.reason || '').slice(0, 240);
        rel.lastChangedTurn = Math.max(0, parseInt(rel.lastChangedTurn) || 0);
        // true only for relationships drift itself created; those are the only
        // ones whose label/reason drift may keep rewriting.
        rel.autoManaged = rel.autoManaged === true;
        sess.npcRelationships[key] = rel;
    });

    Object.keys(sess.npcScheduleOverrides).forEach(npcId => {
        if (!npcIds.has(npcId)) {
            delete sess.npcScheduleOverrides[npcId];
            return;
        }
        sess.npcScheduleOverrides[npcId] = (Array.isArray(sess.npcScheduleOverrides[npcId]) ? sess.npcScheduleOverrides[npcId] : [])
            .map(block => {
                const location = resolveLocation(block?.locationId);
                const time = (0, __hordeExtractPorts.isValidScheduleTime)(block?.time) ? String(block.time) : '';
                if (!location || !time) return null;
                const days = (Array.isArray(block?.days) ? block.days : (block?.day ? [block.day] : []))
                    .map(day => String(day || '').trim()).filter(Boolean).slice(0, 7);
                return { time, locationId: location.id, activity: String(block?.activity || '').slice(0, 160), ...(days.length ? { days } : {}) };
            })
            .filter(Boolean)
            .sort((a, b) => a.time.localeCompare(b.time))
            .slice(0, 1000);
    });

    Object.keys(sess.economy.markets).forEach(locId => {
        if (!locationIds.has(locId)) {
            delete sess.economy.markets[locId];
            return;
        }
        const market = sess.economy.markets[locId];
        if (!market || typeof market !== 'object' || Array.isArray(market)) {
            delete sess.economy.markets[locId];
            return;
        }
        Object.keys(market).forEach(itemKey => {
            const stock = market[itemKey] || {};
            stock.item = String(stock.item || itemKey).slice(0, 100);
            stock.quantity = livingClamp(stock.quantity || 0, 0, 999999);
            stock.price = livingClamp(stock.price == null ? 1 : stock.price, 0, 999999);
            stock.regenPerTurn = livingClamp(stock.regenPerTurn || 0, 0, 9999);
            // The rate this good settles at when nothing is pressing on it.
            // Captured once so drift oscillates around a fixed anchor instead of
            // compounding away from its authored value.
            stock.basePrice = livingClamp(stock.basePrice == null ? stock.price : stock.basePrice, 0, 999999);
            stock.maxQuantity = livingClamp(stock.maxQuantity == null ? Math.max(stock.quantity, 100) : stock.maxQuantity, 0, 999999);
            market[itemKey] = stock;
        });
    });

    (0, __hordeExtractPorts.sessionNpcs)(world, sess).forEach(npc => {
        const entState = sess.entityStates?.[npc.id];
        if (!entState) return;
        // World authors/importers can provide a starting agenda directly on
        // an NPC. It becomes timeline state once and is then free to evolve.
        const authoredGoal = String(npc.goal || npc.agenda || '').trim();
        if (!entState.goal && authoredGoal) {
            entState.goal = authoredGoal;
            entState.goalProgress = 0;
            entState.goalDifficulty = livingClamp(npc.goalDifficulty == null ? 50 : npc.goalDifficulty, 0, 100);
            entState.goalAutonomy = ['paused', 'low', 'medium', 'high'].includes(npc.goalAutonomy)
                ? npc.goalAutonomy : 'medium';
            entState.goalStatus = 'active';
            if (npc.goalCompletion) entState.goalCompletion = structuredClone(npc.goalCompletion);
            entState.goalSteps = (Array.isArray(npc.goalSteps) ? npc.goalSteps : [])
                .map(step => String(step).slice(0, 160)).filter(Boolean).slice(0, 20);
            entState.goalStepIndex = 0;
            entState.goalStepReported = -1;   // no beat announced yet
        } else if (entState.goal && entState.goal === authoredGoal
            && !(Array.isArray(entState.goalSteps) && entState.goalSteps.length)
            && Array.isArray(npc.goalSteps) && npc.goalSteps.length) {
            // This timeline adopted the agenda before it had authored beats.
            // Take them on now, and treat the beats already covered by existing
            // progress as water under the bridge so the feed isn't flooded with
            // a retroactive dump of everything the NPC "did" off-screen.
            entState.goalSteps = npc.goalSteps.map(step => String(step).slice(0, 160)).filter(Boolean).slice(0, 20);
            const stepSize = 100 / entState.goalSteps.length;
            const reachedIndex = livingClamp(
                Math.floor(Math.max(0, (entState.goalProgress || 0) - 0.001) / stepSize),
                0, entState.goalSteps.length - 1);
            entState.goalStepIndex = reachedIndex;
            entState.goalStepReported = (entState.goalProgress || 0) > 0 ? reachedIndex : -1;
        }
        if (entState.goal) {
            entState.goalProgress = livingClamp(entState.goalProgress || 0, 0, 100);
            entState.goalDifficulty = livingClamp(entState.goalDifficulty == null ? 50 : entState.goalDifficulty, 0, 100);
            entState.goalAutonomy = ['paused', 'low', 'medium', 'high'].includes(entState.goalAutonomy) ? entState.goalAutonomy : 'medium';
            entState.goalStatus = ['active', 'waiting', 'completed', 'failed', 'blocked',
                'interrupted', 'abandoned'].includes(entState.goalStatus) ? entState.goalStatus : 'active';
            entState.goalSteps = (Array.isArray(entState.goalSteps) ? entState.goalSteps : []).map(step => String(step).slice(0, 160)).slice(0, 20);
            entState.goalStepIndex = livingClamp(entState.goalStepIndex || 0, 0, Math.max(0, entState.goalSteps.length - 1));
            // -1 means "nothing announced yet"; timelines saved before beats
            // existed adopt it so their opening beat still surfaces.
            entState.goalStepReported = Number.isFinite(entState.goalStepReported)
                ? livingClamp(entState.goalStepReported, -1, Math.max(0, entState.goalSteps.length - 1))
                : -1;
            if (entState.goalDeadlineTurn != null) entState.goalDeadlineTurn = Math.max(1, parseInt(entState.goalDeadlineTurn) || 1);
            entState.goalHistory = (Array.isArray(entState.goalHistory) ? entState.goalHistory : [])
                .map(item => String(item || '').trim().slice(0, 200)).filter(Boolean).slice(-10);
            if (Array.isArray(npc.goalActionSteps) && npc.goalActionSteps.length
                && entState.goal === authoredGoal) {
                if (entState.goalActionGoal !== authoredGoal) {
                    entState.goalActionGoal = authoredGoal;
                    entState.goalActionIndex = 0;
                }
                entState.goalActionIndex = livingClamp(entState.goalActionIndex || 0,
                    0, npc.goalActionSteps.length);
            }
            if (entState.goal === authoredGoal && npc.goalCompletion
                && !entState.goalCompletion)
                entState.goalCompletion = structuredClone(npc.goalCompletion);
            if (entState.goalResolvedTurn != null) {
                entState.goalResolvedTurn = Math.max(1, parseInt(entState.goalResolvedTurn) || 1);
            }
        }
    });

    return sess;
}

function stableWorldRoll(seed) {
    let hash = 2166136261;
    const text = String(seed || '');
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    hash += hash << 13;
    hash ^= hash >>> 7;
    hash += hash << 3;
    hash ^= hash >>> 17;
    hash += hash << 5;
    return (hash >>> 0) / 4294967296;
}

function getTimelinePersona(sess) {
    if (isPlainObject(sess?.personaSnapshot)) return sess.personaSnapshot;
    if (sess?.playerEntityId) {
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        const person = (world?.entities || []).find(item => item.id === sess.playerEntityId && item.type === 'npc');
        if (person) return (0, __hordeExtractPorts.worldPersonPersona)(person);
    }
    const selectedId = sess?.personaId !== undefined ? sess.personaId : (0, __hordeExtractPorts.state).activePersonaId;
    return (0, __hordeExtractPorts.state).personas.find(persona => persona.id === selectedId) || null;
}

function worldPersonPersona(person) {
    return (0, __hordeExtractPorts.normalizePersona)({
        id: `world_${person.id}`, name: person.name,
        text: [person.persona, person.backstory, person.background].filter(Boolean).join('\n'),
        appearance: person.description || person.appearance || '',
        publicIdentity: person.publicIdentity || person.role || '',
        reputation: person.reputation || ''
    });
}

function adoptWorldPerson(world, sess, person) {
    if (!person || person.type !== 'npc' || person.playable !== true) throw new Error('That world character is not playable.');
    sess.playerEntityId = person.id;
    sess.personaId = '';
    sess.originId = '';
    sess.playerLocation = (0, __hordeExtractPorts.getLocationRef)(world, person.startLocation || person.homeLocation)?.id
        || world.startLocationId || world.locations?.[0]?.id || '';
    const relationships = (0, __hordeExtractPorts.readWorldRelationships)(world).filter(item => item.a === person.id || item.b === person.id);
    const related = relationships.map(item => {
        const otherId = item.a === person.id ? item.b : item.a;
        const other = (world.entities || []).find(entity => entity.id === otherId && entity.type === 'npc');
        if (!other) return null;
        const entityState = sess.entityStates?.[other.id] || (sess.entityStates[other.id] = { location: other.startLocation || sess.playerLocation, observations: [] });
        entityState.relationshipToPlayer = item.label || item.reason || '';
        entityState.disposition = livingClamp(50 + Number(item.score || 0) / 2, 0, 100);
        return { npcId: other.id, label: item.label || item.reason || '' };
    }).filter(Boolean);
    sess.playerIdentity = {
        personaName: person.name || '', role: person.role || '',
        publicIdentity: person.publicIdentity || person.role || '',
        reputation: person.reputation || '', socialRank: person.socialRank || '',
        homeLocationId: (0, __hordeExtractPorts.getLocationRef)(world, person.homeLocation)?.id || '',
        householdId: person.householdId || '', groupIds: [...(person.groupIds || [])],
        factionId: person.factionId || '', factionIds: [...(person.factionIds || [])],
        legalStatus: person.legalStatus || '', holdings: [...(person.holdings || [])],
        privileges: [...(person.privileges || [])], obligations: [...(person.obligations || [])],
        skills: [...(person.skills || [])], perks: [...(person.perks || [])], flaws: [...(person.flaws || [])],
        goal: person.goal || '', agenda: person.agenda || '',
        authoredRelationships: related,
        capabilityRanks: (0, __hordeExtractPorts.safeJsonClone)(person.capabilityRanks || {})
    };
    sess.inventory = [...(person.inventory || [])];
    sess.outfit = person.outfit || '';
    sess.currentOutfit = person.outfit || '';
    sess.factions = (0, __hordeExtractPorts.seedFactionsFromWorld)(world);
    if (person.factionId && Number.isFinite(Number(person.factionReputation))) {
        const faction = sess.factions.find(item => item.id === person.factionId);
        if (faction) faction.reputation = livingClamp(Number(person.factionReputation), -100, 100);
    }
    if (person.factionId && person.legalStatus) {
        sess.legalStanding = isPlainObject(sess.legalStanding) ? sess.legalStanding : {};
        sess.legalStanding[person.factionId] = {
            status: person.legalStatus,
            heat: /outlaw|wanted|criminal/i.test(person.legalStatus) ? 55 : 0,
            crimes: [], lastChangedTurn: 0
        };
    }
    Object.entries(person.statOverrides || {}).forEach(([id, value]) => {
        if (Object.prototype.hasOwnProperty.call(sess.playerStats || {}, id)) sess.playerStats[id] = value;
    });
    sess.personaSnapshot = (0, __hordeExtractPorts.worldPersonPersona)(person);
}

function lifeSeedSlug(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 46) || 'person';
}

function chooseTimelineHome(world, sourceText) {
    const text = String(sourceText || '').toLowerCase();
    const named = (world.locations || []).find(location =>
        location.name && text.includes(location.name.toLowerCase()));
    if (named) return named;
    const homes = (world.locations || []).filter(location =>
        /house|home|apartment|flat|manor|estate|farm|cottage|quarters|keep|castle|palace|hall|residence/i
            .test(`${location.name || ''} ${location.description || ''}`)
        && !/school|store|shop|office|hospital|clinic|station|classroom/i.test(location.name || ''));
    const wantsWealth = /\b(rich|wealthy|affluent|upper[- ]class|privileged|luxury|estate)\b/i.test(text);
    const wantsStruggle = /\b(poor|working[- ]class|struggling|broke|tenement|peasant)\b/i.test(text);
    const described = homes.filter(location => {
        const description = String(location.description || '');
        return wantsWealth ? /\b(affluent|wealthy|rich|luxury|estate)\b/i.test(description)
            : wantsStruggle ? /\b(modest|poor|working[- ]class|tenement)\b/i.test(description)
            : false;
    });
    const candidates = described.length ? described : homes;
    return [...candidates].sort((a, b) =>
        (0, __hordeExtractPorts.stableWorldRoll)(`${world.id}|home|${a.id}`) - (0, __hordeExtractPorts.stableWorldRoll)(`${world.id}|home|${b.id}`))[0] || null;
}

function authoredStartingRelationshipSeeds(world, origin) {
    if (!origin) return [];
    const explicit = (Array.isArray(origin.startingRelationships) ? origin.startingRelationships : [])
        .map(relationship => {
            const npc = (world.entities || []).find(entity => entity.type === 'npc' && entity.id === relationship?.npcId);
            if (!npc) return null;
            return {
                npc,
                label: String(relationship.label || npc.relationshipToPlayer || 'acquaintance').slice(0, 100),
                disposition: livingClamp(relationship.disposition == null ? 65 : relationship.disposition, 0, 100),
                authored: true
            };
        }).filter(Boolean);
    const known = new Set(explicit.map(item => item.npc.id));
    if (origin.householdId) {
        (world.entities || []).filter(entity => entity.type === 'npc'
            && (entity.householdId === origin.householdId || (entity.groupIds || []).includes(origin.householdId)))
            .forEach(npc => {
                if (known.has(npc.id)) return;
                explicit.push({ npc, label: String(npc.relationshipToPlayer || 'household member').slice(0, 100), disposition: 75, authored: false });
                known.add(npc.id);
            });
    }
    return explicit.slice(0, 40);
}

function fallbackTimelineLifePlan(world, sess, persona, origin) {
    const source = `${persona?.name || ''} ${persona?.text || ''} ${origin?.name || ''} ${origin?.role || ''} ${origin?.socialRank || ''} ${origin?.description || ''}`;
    const student = /student|school|new kid|teen|child|pupil|apprentice/i.test(source);
    const doctorFamily = /parents?.{0,24}(?:doctors?|dcotors?|physicians?|medical)|(?:doctor|physician|medical) parents?/i.test(source);
    // A failed model request is not permission to invent an established local
    // network for an itinerant or newly arrived player. Authored ties are
    // merged back by applyTimelineLifePlan; leave everything else unclaimed.
    const itinerant = !student && /\b(?:itinerant|wanderer|wandering|travell?er|nomad|drifter|mercenary|ranger|outsider|stranger)\b/i.test(source);
    const authoredHome = (world.locations || []).find(location =>
        location.id === origin?.homeLocationId);
    const home = authoredHome || (itinerant ? null : (0, __hordeExtractPorts.chooseTimelineHome)(world, source));
    const school = (world.locations || []).find(location => /school|academy|college|classroom/i.test(`${location.name} ${location.description || ''}`));
    const hospital = (world.locations || []).find(location => /hospital|clinic|medical|infirmary|healer/i.test(`${location.name} ${location.description || ''}`));
    const adultWorkplace = (world.locations || []).find(location => location.id !== sess.playerLocation
        && /bullpen|workroom|workspace|workshop|staff room|market|shop|guild hall/i.test(location.name || ''));
    // Word boundaries matter: "small fantasy" contains "mall".
    const modern = /\b(?:20\d\d|suburb(?:an)?|schools?|phone|mall|doctors?|hospitals?)\b/i.test(`${world.name} ${world.description}`);
    const surnames = modern ? ['Mercer', 'Bennett', 'Shah', 'Morales', 'Sullivan', 'Chen'] : ['Vale', 'Mere', 'Ashford', 'Thorne', 'Reed', 'Hale'];
    const firsts = modern ? ['Morgan', 'Alex', 'Dana', 'Jordan', 'Casey', 'Taylor', 'Jamie', 'Riley'] : ['Mara', 'Tomas', 'Elin', 'Rowan', 'Anwen', 'Gareth', 'Ilya', 'Mira'];
    const pick = (values, salt) => values[Math.floor((0, __hordeExtractPorts.stableWorldRoll)(`${world.id}|${sess.id}|${salt}`) * values.length) % values.length];
    const surname = String(persona?.name || '').trim().split(/\s+/).slice(-1)[0] || pick(surnames, 'surname');
    const people = [];
    if (student) {
        ['parent one', 'parent two'].forEach((relation, index) => people.push({
            id: `family_${index + 1}`,
            name: `${pick(firsts, `parent_${index}`)} ${surname}`,
            relationship_to_player: relation,
            role: doctorFamily ? 'doctor' : (modern ? (index ? 'office manager' : 'civil engineer') : (index ? 'household steward' : 'craftsperson')),
            description: `The player's ${relation}, with a life and responsibilities beyond the player.`,
            persona: index ? 'Warm, observant, firm about promises, and carrying private work pressure.' : 'Practical, protective, dryly funny, and reluctant to discuss money worries.',
            home_location_id: home?.id || '', disposition: 86,
            day_location_id: doctorFamily ? (hospital?.id || '') : '',
            goal: 'Keep the household stable without controlling the player.',
            schedule: [
                { time: '06:30', locationId: '$HOME', activity: 'getting the household ready', days: ['weekday'] },
                ...(doctorFamily && hospital ? [{ time: index ? '08:00' : '07:00', locationId: hospital.id, activity: 'working a medical shift', days: ['weekday'] }] : []),
                { time: '19:00', locationId: '$HOME', activity: 'handling dinner and family life', days: ['weekday'] }
            ]
        }));
        ['classmate', 'potential friend', 'social rival'].forEach((relation, index) => people.push({
            id: `peer_${index + 1}`,
            name: `${pick(firsts, `peer_${index}`)} ${pick(surnames, `peer_s_${index}`)}`,
            relationship_to_player: relation,
            role: modern ? 'student' : 'young local',
            description: `A ${relation} in the player's daily orbit.`,
            persona: ['Open and funny but unreliable under pressure.', 'Quietly ambitious, kind one-on-one, cautious in groups.', 'Confident, competitive, and more complicated than first impressions.'][index],
            home_location_id: '', disposition: [58, 66, 40][index],
            day_location_id: school?.id || '',
            goal: ['Find a place in the local social scene.', 'Protect a friendship while pursuing a private ambition.', 'Stay socially influential without showing insecurity.'][index],
            schedule: school ? [{ time: '08:00', locationId: school.id, activity: 'attending school', days: ['weekday'] }] : []
        }));
    } else if (!itinerant) {
        ['trusted local contact', 'neighbor', 'work or community acquaintance'].forEach((relation, index) => people.push({
            id: `anchor_${index + 1}`, name: `${pick(firsts, `adult_${index}`)} ${pick(surnames, `adult_s_${index}`)}`,
            relationship_to_player: relation, role: modern ? ['friend', 'neighbor', 'coworker'][index] : ['confidant', 'neighbor', 'local associate'][index],
            description: `A persistent ${relation} connected to the player's ordinary life.`,
            persona: ['Loyal, candid, and willing to challenge bad decisions.', 'Helpful, nosy, and deeply informed about the area.', 'Capable, busy, and balancing friendship against personal ambition.'][index],
            home_location_id: '', disposition: [76, 61, 55][index],
            day_location_id: index === 2 ? (adultWorkplace?.id || '') : '',
            goal: 'Pursue a personal goal that occasionally intersects the player’s life.',
            schedule: []
        }));
    }
    // Stable random picks can collide. A social graph must not contain two
    // unrelated people with the same generated full name.
    const usedNames = new Set([persona?.name, ...(world.entities || []).map(entity => entity.name)]
        .map(name => String(name || '').trim().toLowerCase()).filter(Boolean));
    people.forEach((person, index) => {
        let candidate = person.name;
        if (usedNames.has(candidate.toLowerCase())) {
            const familyName = candidate.split(/\s+/).slice(-1)[0];
            candidate = firsts.map(first => `${first} ${familyName}`)
                .find(name => !usedNames.has(name.toLowerCase()))
                || firsts.flatMap(first => surnames.map(last => `${first} ${last}`))
                    .find(name => !usedNames.has(name.toLowerCase()))
                || `${candidate} ${index + 1}`;
        }
        person.name = candidate;
        usedNames.add(candidate.toLowerCase());
    });
    return {
        summary: itinerant
            ? 'No unverified home or local relationships were invented for this itinerant starting life.'
            : `${student ? 'Household and school circle' : 'Home and local social circle'} initialized from the selected identity.`,
        unfixed_home: itinerant && !home,
        home: home ? { location_id: home.id } : {
            ...(itinerant ? {} : {
                name: `${surname} Home`,
                description: 'A household home grounded in the player’s stated background and starting circumstances.',
                connects_to: origin?.startLocationId || sess.playerLocation
            })
        },
        people,
        relationships: student ? [{ a: 'family_1', b: 'family_2', label: 'co-parents', score: 72, reason: 'They share a household and responsibility for the player.' }] : []
    };
}

async function requestTimelineLifePlan(world, sess, persona, origin) {
    if (!(0, __hordeExtractPorts.hasApiCredentials)()) throw new Error('No configured model credentials');
    const locations = (world.locations || []).slice(0, 350).map(location =>
        `${location.id} | ${location.name} | ${location.region || '-'} | ${location.mapType || '-'}`).join('\n');
    const people = (world.entities || []).filter(entity => entity.type === 'npc' && !entity.sessionOrigin).slice(0, 240).map(entity =>
        `${entity.id} | ${entity.name} | ${String(entity.description || '').slice(0, 100)} | home ${entity.homeLocation || '-'} | at ${entity.startLocation || '-'}`).join('\n');
    const authoredRelationships = (0, __hordeExtractPorts.authoredStartingRelationshipSeeds)(world, origin);
    const authoredGroups = (origin?.groupIds || []).map(id => (world.groups || []).find(group => group.id === id)).filter(Boolean);
    const source = `PERSONA NAME: ${persona?.name || 'none'}\nPERSONA DETAILS:\n${persona?.text || 'none'}\n\nSTARTING LIFE: ${origin?.name || 'default'}\nROLE: ${origin?.role || 'unspecified'}\nSOCIAL RANK: ${origin?.socialRank || 'unspecified'}\nDETAILS: ${origin?.description || ''}\nOBLIGATIONS: ${(origin?.obligations || []).join('; ') || 'none stated'}\nPRIVILEGES: ${(origin?.privileges || []).join('; ') || 'none stated'}\nHOLDINGS: ${(origin?.holdings || []).join('; ') || 'none stated'}\nOUTFIT: ${origin?.outfit || 'unspecified'}\nOPENING: ${origin?.intro || 'world default'}\nSTART LOCATION: ${origin?.startLocationId || sess.playerLocation}\nAUTHOR-SELECTED HOME: ${origin?.homeLocationId || 'not fixed'}\nAUTHOR-SELECTED HOUSEHOLD: ${origin?.householdId || 'none'}\nAUTHOR-SELECTED GROUPS/COMPANIES: ${authoredGroups.map(group => `${group.id} (${group.name})`).join('; ') || 'none'}\nAUTHOR-SELECTED PLAYER RELATIONSHIPS:\n${authoredRelationships.map(item => `${item.npc.id} | ${item.npc.name} | ${item.label} | disposition ${item.disposition}`).join('\n') || 'none'}`;
    const body = {
        model: (0, __hordeExtractPorts.structuredModelFor)(world), max_tokens: 6500,
        messages: [
            { role: 'system', content: `You initialize a persistent life inside an existing sandbox world. Convert the player's Persona and Starting Life into concrete simulation state without contradicting either.

Reuse existing location_id and existing_npc_id whenever they genuinely fit. AUTHOR-SELECTED home, household, groups and player relationships in the user message are fixed canon: include every selected NPC with exactly the selected relationship and do not substitute, omit or weaken any of them. Fill only what the author left open. Create new people when the Persona states additional family or close relationships that do not already exist. A student should normally have a plausible household plus 3-6 school/social connections; an established local adult may have household/local/work anchors. An itinerant, outsider, stranger or newly arrived adult with no authored ties may have no prior local contacts and no fixed home: return people [] and unfixed_home true rather than inventing a neighbor, coworker or family house. Existing NPCs can be encountered through play without becoming retroactive friends. Every recurring person needs a role, relationship to the player, distinct personality, personal goal, home when knowable, and a weekly routine using ONLY location IDs in the manifest. If the Persona says the parents are doctors and the family is wealthy, those exact facts must become structured people, workplaces, schedules and an affluent home—not flavor text.

Return only JSON:
{"summary":"...","unfixed_home":false,"home":{"location_id":"existing id or blank","name":"new home name only if needed","description":"...","connects_to":"existing id","parent_location_id":"existing id"},"people":[{"id":"temporary stable key","existing_npc_id":"optional existing id","name":"...","relationship_to_player":"mother/father/sibling/friend/classmate/rival/coworker/etc","role":"...","description":"...","persona":"...","home_location_id":"existing id or $HOME","day_location_id":"existing school/work id","goal":"...","disposition":0,"schedule":[{"time":"07:00","locationId":"existing id or $HOME","activity":"...","days":["weekday"]}]}],"relationships":[{"a":"temporary person id","b":"temporary person id","label":"...","score":0,"reason":"..."}]}

Disposition and relationship scores are -100..100. Generate 4-10 people only if established ties support them; zero is valid for a true outsider. Never an anonymous crowd. Do not create a new town or duplicate an existing suitable house, school, hospital or workplace.` },
            { role: 'user', content: `${source}\n\nWORLD: ${world.name}\n${world.description || ''}\n\nLOCATIONS:\n${locations}\n\nEXISTING PEOPLE AVAILABLE FOR REAL CONNECTIONS:\n${people || 'none'}` }
        ]
    };
    const modelInfo = (0, __hordeExtractPorts.openRouterModels).find(model => model.id === body.model);
    if (!(0, __hordeExtractPorts.isLocalProvider)() && modelInfo?.supported_parameters?.some(parameter => (0, __hordeExtractPorts.STRUCTURED_PARAM_FLAGS).includes(parameter))) {
        body.response_format = { type: 'json_object' };
    }
    // Life setup must not hold the first-run screen open indefinitely when a
    // provider stalls. The deterministic initializer preserves the selected
    // life and is preferable to an unplayable timeline.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    let response;
    let payload;
    try {
        ({ response, data: payload } = await HordeWorldModelClient.json({
            url: (0, __hordeExtractPorts.apiBase)() + '/chat/completions', body,
            init: { method: 'POST', headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts.authHeaders)(), ...(0, __hordeExtractPorts.attributionHeaders)() },
                signal: controller.signal }
        }));
    } finally {
        clearTimeout(timeout);
    }
    if (!response.ok) throw new Error(payload?.error?.message || response.statusText);
    const message = payload?.choices?.[0]?.message || {};
    const content = Array.isArray(message.content) ? message.content.map(part => part?.text || '').join(' ') : (message.content || message.reasoning || '');
    const plan = (0, __hordeExtractPorts.extractJSON)(String(content));
    if (!plan || !Array.isArray(plan.people)) throw new Error('Model returned no valid people array');
    return plan;
}

function applyTimelineLifePlan(world, sess, persona, origin, rawPlan, source = 'model') {
    const plan = isPlainObject(rawPlan) ? rawPlan : {};
    const sourceText = `${persona?.text || ''} ${origin?.description || ''}`;
    const authoredHome = (0, __hordeExtractPorts.getLocationRef)(world, origin?.homeLocationId);
    const unfixedHome = plan.unfixed_home === true && !authoredHome;
    let home = authoredHome || (0, __hordeExtractPorts.getLocationRef)(world, plan.home?.location_id || plan.home?.name)
        || (unfixedHome ? null : (0, __hordeExtractPorts.chooseTimelineHome)(world, sourceText));
    const createdLocationIds = [];
    if (!home && plan.home?.name) {
        const anchor = (0, __hordeExtractPorts.getLocationRef)(world, plan.home.connects_to || plan.home.parent_location_id || origin?.startLocationId || sess.playerLocation);
        home = {
            id: `loc_life_${(0, __hordeExtractPorts.lifeSeedSlug)(plan.home.name)}_${String(sess.id).slice(-6)}`,
            name: String(plan.home.name).slice(0, 120), region: String(plan.home.region || anchor?.region || '').slice(0, 120),
            mapType: 'building', parentLocationId: (0, __hordeExtractPorts.getLocationRef)(world, plan.home.parent_location_id)?.id || '',
            description: String(plan.home.description || 'The player’s home and the center of their household life.').slice(0, 700),
            hiddenDescription: '', exits: anchor ? [`to ${anchor.name}`] : [], secrets: [], sessionOrigin: sess.id
        };
        if (anchor) {
            (0, __hordeExtractPorts.addSessionDynamicExit)(sess, anchor.id, home.name);
        }
        world.locations.push(home);
        createdLocationIds.push(home.id);
    }
    home = home || (unfixedHome ? null : (0, __hordeExtractPorts.getLocationRef)(world, origin?.startLocationId || sess.playerLocation));
    const idMap = new Map();
    const seededPeople = [];
    const rawPeople = (Array.isArray(plan.people) ? plan.people : []).filter(isPlainObject).slice(0, 16)
        .map(person => ({ ...person }));
    // The model is an assistant, not the authority. Reinsert every relationship
    // selected by the World author and overwrite any conflicting model label.
    (0, __hordeExtractPorts.authoredStartingRelationshipSeeds)(world, origin).forEach((seed, index) => {
        let person = rawPeople.find(candidate => candidate.existing_npc_id === seed.npc.id
            || String(candidate.name || '').trim().toLowerCase() === String(seed.npc.name || '').trim().toLowerCase());
        if (!person) {
            person = {
                id: `authored_${index + 1}`,
                existing_npc_id: seed.npc.id,
                name: seed.npc.name,
                role: seed.npc.role || '',
                description: seed.npc.description || '',
                persona: seed.npc.persona || '',
                home_location_id: seed.npc.homeLocation || '',
                day_location_id: seed.npc.startLocation || '',
                goal: seed.npc.goal || '',
                schedule: seed.npc.schedule || []
            };
            rawPeople.push(person);
        }
        person.existing_npc_id = seed.npc.id;
        person.relationship_to_player = seed.label;
        person.disposition = seed.disposition;
    });
    rawPeople.splice(40);
    const seenExistingPeople = new Set();
    rawPeople.filter(raw => {
        if (!raw.existing_npc_id) return true;
        if (seenExistingPeople.has(raw.existing_npc_id)) return false;
        seenExistingPeople.add(raw.existing_npc_id);
        return true;
    }).forEach((raw, index) => {
        const existing = raw.existing_npc_id ? world.entities.find(entity => entity.id === raw.existing_npc_id && entity.type === 'npc' && (0, __hordeExtractPorts.isVisibleToSession)(entity, sess)) : null;
        const key = String(raw.id || `person_${index + 1}`);
        let npc = existing;
        if (!npc) {
            const baseId = `ent_life_${(0, __hordeExtractPorts.lifeSeedSlug)(raw.name || key)}_${String(sess.id).slice(-6)}`;
            let id = baseId;
            let suffix = 2;
            while (world.entities.some(entity => entity.id === id)) id = `${baseId}_${suffix++}`;
            const relationship = String(raw.relationship_to_player || 'acquaintance');
            const sharesPlayerHome = /parent|guardian|spouse|sibling|child|roommate|household|family/i.test(relationship);
            const rawHome = raw.home_location_id === '$HOME' ? home : (0, __hordeExtractPorts.getLocationRef)(world, raw.home_location_id);
            const defaultHome = sharesPlayerHome ? home : null;
            const rawDay = (0, __hordeExtractPorts.getLocationRef)(world, raw.day_location_id);
            const resolveBlockLocation = ref => ref === '$HOME' ? home : (0, __hordeExtractPorts.getLocationRef)(world, ref);
            const schedule = (Array.isArray(raw.schedule) ? raw.schedule : []).map(block => {
                const location = resolveBlockLocation(block?.locationId || block?.location_id);
                if (!location || !(0, __hordeExtractPorts.isValidScheduleTime)(block?.time)) return null;
                const days = (Array.isArray(block.days) ? block.days : []).map(day => String(day).slice(0, 20)).filter(Boolean).slice(0, 7);
                return { time: String(block.time), locationId: location.id, activity: String(block.activity || raw.role || '').slice(0, 160), ...(days.length ? { days } : {}) };
            }).filter(Boolean).sort((a, b) => a.time.localeCompare(b.time)).slice(0, 16);
            npc = {
                id, type: 'npc', name: String(raw.name || `New Person ${index + 1}`).slice(0, 120),
                role: String(raw.role || '').slice(0, 120), relationshipToPlayer: relationship.slice(0, 100),
                aliases: [relationship, ...(/\bmother\b/i.test(relationship) ? ['mom', 'mum'] : []), ...(/\bfather\b/i.test(relationship) ? ['dad'] : [])]
                    .map(alias => String(alias).trim().slice(0, 80)).filter(Boolean),
                description: String(raw.description || `A persistent ${raw.relationship_to_player || 'person'} in the player's life.`).slice(0, 700),
                persona: String(raw.persona || '').slice(0, 1200), isMajor: true,
                homeLocation: (rawHome || defaultHome)?.id || '', startLocation: (rawDay || rawHome || defaultHome)?.id || '',
                goal: String(raw.goal || 'Maintain their own life while responding honestly to the player.').slice(0, 240), goalAutonomy: 'medium',
                goalSteps: [], schedule, secrets: [], sessionOrigin: sess.id
            };
            world.entities.push(npc);
        }
        idMap.set(key, npc.id);
        const seededHome = raw.home_location_id === '$HOME' ? home : (0, __hordeExtractPorts.getLocationRef)(world, raw.home_location_id);
        const seededDay = (0, __hordeExtractPorts.getLocationRef)(world, raw.day_location_id);
        const relationship = String(raw.relationship_to_player || npc.relationshipToPlayer || 'acquaintance').slice(0, 100);
        // Unlocated acquaintances begin offstage. Placing every unspecified
        // friend and neighbor in the player's opening room invented a crowd.
        const location = seededDay || seededHome || (0, __hordeExtractPorts.getLocationRef)(world, npc.startLocation || npc.homeLocation)
            || (/parent|guardian|spouse|sibling|child|roommate|household|family/i.test(relationship) ? home : null);
        const disposition = livingClamp(raw.disposition == null ? (/parent|guardian|spouse|sibling|close friend/i.test(relationship) ? 82 : 58) : raw.disposition, 0, 100);
        sess.entityStates[npc.id] = {
            ...(sess.entityStates[npc.id] || {}), location: location?.id || '',
            offstage: !location,
            disposition, relationshipToPlayer: relationship,
            observations: [{ id: `obs_seed_${npc.id}`, text: `Has an established ${relationship} relationship with the player from before this timeline began.`, source: 'life_seed', confidence: 1, turn: 0 }]
        };
        if (existing && Array.isArray(raw.schedule)) {
            const overrides = raw.schedule.map(block => {
                const scheduleLocation = (block?.locationId || block?.location_id) === '$HOME'
                    ? home : (0, __hordeExtractPorts.getLocationRef)(world, block?.locationId || block?.location_id);
                if (!scheduleLocation || !(0, __hordeExtractPorts.isValidScheduleTime)(block?.time)) return null;
                const days = (Array.isArray(block.days) ? block.days : []).map(day => String(day).slice(0, 20)).filter(Boolean).slice(0, 7);
                return { time: String(block.time), locationId: scheduleLocation.id, activity: String(block.activity || raw.role || '').slice(0, 160), ...(days.length ? { days } : {}) };
            }).filter(Boolean).sort((a, b) => a.time.localeCompare(b.time)).slice(0, 16);
            if (overrides.length) sess.npcScheduleOverrides[npc.id] = overrides;
        }
        seededPeople.push({ id: npc.id, name: npc.name, relationship, role: npc.role || raw.role || '', homeLocationId: seededHome?.id || npc.homeLocation || '', disposition });
    });
    (Array.isArray(plan.relationships) ? plan.relationships : []).slice(0, 60).forEach(raw => {
        const a = idMap.get(String(raw?.a || ''));
        const b = idMap.get(String(raw?.b || ''));
        if (!a || !b || a === b) return;
        sess.npcRelationships[(0, __hordeExtractPorts.relationshipKey)(a, b)] = {
            score: livingClamp(raw.score || 0, -100, 100), label: String(raw.label || '').slice(0, 80),
            reason: String(raw.reason || '').slice(0, 240), lastChangedTurn: 0
        };
    });
    const authoredHousehold = origin?.householdId || '';
    const household = seededPeople.filter(person => /parent|guardian|spouse|sibling|child|roommate|household|family/i.test(person.relationship)
        || (authoredHousehold && (world.entities.find(entity => entity.id === person.id)?.groupIds || []).includes(authoredHousehold)));
    for (let a = 0; a < household.length; a++) for (let b = a + 1; b < household.length; b++) {
        const key = (0, __hordeExtractPorts.relationshipKey)(household[a].id, household[b].id);
        if (!sess.npcRelationships[key]) sess.npcRelationships[key] = { score: 65, label: 'household family', reason: 'They share a home and history.', lastChangedTurn: 0 };
    }
    sess.playerIdentity = isPlainObject(sess.playerIdentity) ? sess.playerIdentity : {};
    sess.playerIdentity.homeLocationId = home?.id || '';
    sess.playerIdentity.householdId = authoredHousehold;
    sess.playerIdentity.groupIds = [...(origin?.groupIds || [])];
    sess.playerIdentity.authoredRelationships = (0, __hordeExtractPorts.safeJsonClone)(origin?.startingRelationships || []);
    sess.playerIdentity.householdNpcIds = household.map(person => person.id);
    sess.playerIdentity.socialNpcIds = seededPeople.map(person => person.id);
    sess.personaId = persona?.id || '';
    sess.lifeSeed = {
        version: 1, initialized: true, source, personaId: persona?.id || '', originId: origin?.id || sess.originId || '',
        homeLocationId: home?.id || '', people: seededPeople, locationIds: createdLocationIds,
        householdId: authoredHousehold, groupIds: [...(origin?.groupIds || [])],
        summary: String(plan.summary || `${seededPeople.length} persistent people and a home were connected to this life.`).slice(0, 500),
        generatedAt: Date.now()
    };
    const line = `Active life initialized: ${sess.lifeSeed.summary}`;
    (0, __hordeExtractPorts.appendWorldLedgerEntry)(sess, line);
    (0, __hordeExtractPorts.normalizeAuthoredWorld)(world);
    (0, __hordeExtractPorts.normalizeLivingWorldState)(world, sess);
    return sess.lifeSeed;
}

function minimalTimelineOriginPlan(world, sess, persona, origin) {
    const hasAuthoredTies = !!(origin?.homeLocationId || origin?.householdId
        || origin?.groupIds?.length || origin?.startingRelationships?.length);
    // An unconnected outsider with no Persona has no prior household or
    // social graph to generate. Do not spend provider credits on a large JSON
    // request that can only fabricate a past or time out during first-run.
    if (persona || hasAuthoredTies) return null;
    const plan = (0, __hordeExtractPorts.fallbackTimelineLifePlan)(world, sess, persona, origin);
    return plan.unfixed_home && plan.people.length === 0 ? plan : null;
}

async function initializeTimelineLife(world, sess, persona) {
    const origin = (world.startingLives || []).find(life => life.id === sess.originId) || null;
    let plan;
    let source = 'model';
    const minimalPlan = (0, __hordeExtractPorts.minimalTimelineOriginPlan)(world, sess, persona, origin);
    if (minimalPlan) {
        plan = minimalPlan;
        source = 'deterministic_origin';
    } else {
        try {
            plan = await (0, __hordeExtractPorts.requestTimelineLifePlan)(world, sess, persona, origin);
        } catch (error) {
            console.warn('Timeline life model generation failed; using deterministic initializer:', error.message);
            plan = minimalPlan || (0, __hordeExtractPorts.fallbackTimelineLifePlan)(world, sess, persona, origin);
            source = 'deterministic_fallback';
        }
    }
    const result = (0, __hordeExtractPorts.applyTimelineLifePlan)(world, sess, persona, origin, plan, source);
    (0, __hordeExtractPorts.showToast)(`Active life initialized · ${result.people.length} persistent people`, 'success');
    return result;
}

function applyStartingLifeToSession(world, sess, originId) {
    (0, __hordeExtractPorts.normalizeWorldSandboxConfig)(world);
    const life = world.startingLives.find(item => item.id === originId);
    if (!life || !sess) return null;
    sess.entityStates = isPlainObject(sess.entityStates) ? sess.entityStates : {};
    (sess.originRelationshipNpcIds || []).forEach(npcId => {
        const entityState = sess.entityStates?.[npcId];
        if (!entityState || entityState.relationshipSource !== 'starting_life') return;
        delete entityState.relationshipToPlayer;
        delete entityState.disposition;
        delete entityState.relationshipSource;
        entityState.observations = (entityState.observations || []).filter(observation => observation?.source !== 'starting_life');
    });
    sess.originId = life.id;
    sess.playerIdentity = {
        originId: life.id,
        role: life.role,
        socialRank: life.socialRank,
        title: life.title,
        factionId: life.factionId,
        homeLocationId: life.homeLocationId || '',
        householdId: life.householdId || '',
        groupIds: [...(life.groupIds || [])],
        authoredRelationships: (0, __hordeExtractPorts.safeJsonClone)(life.startingRelationships || []),
        legalStatus: life.legalStatus,
        privileges: [...life.privileges],
        obligations: [...life.obligations],
        skills: [...life.skills],
        perks: [...life.perks],
        holdings: [...life.holdings]
    };
    if ((0, __hordeExtractPorts.getLocationRef)(world, life.startLocationId)) sess.playerLocation = life.startLocationId;
    const authoredRelationships = (0, __hordeExtractPorts.authoredStartingRelationshipSeeds)(world, life);
    sess.originRelationshipNpcIds = authoredRelationships.map(seed => seed.npc.id);
    authoredRelationships.forEach(seed => {
        const entityState = sess.entityStates?.[seed.npc.id] || (sess.entityStates[seed.npc.id] = { location: seed.npc.startLocation || life.startLocationId, observations: [] });
        entityState.relationshipToPlayer = seed.label;
        entityState.disposition = seed.disposition;
        entityState.relationshipSource = 'starting_life';
        entityState.observations = (entityState.observations || []).filter(observation => observation?.source !== 'starting_life');
        entityState.observations.push({ id: `obs_origin_${life.id}_${seed.npc.id}`, text: `Has an established ${seed.label} relationship with the player from before this timeline began.`, source: 'starting_life', confidence: 1, turn: 0 });
    });
    sess.inventory = [...life.inventory];
    (world.hudConfig?.stats || []).forEach(stat => {
        sess.playerStats[stat.id] = stat.value;
    });
    // Browsing New Session Setup cards must not accumulate reputation or stat
    // overrides from every life previewed before the player presses Begin.
    sess.factions = (0, __hordeExtractPorts.seedFactionsFromWorld)(world);
    sess.outfit = life.outfit || '';
    sess.currentOutfit = life.outfit || '';
    Object.entries(life.statOverrides).forEach(([statId, value]) => {
        if (sess.playerStats[statId] !== undefined || (world.hudConfig?.stats || []).some(stat => stat.id === statId)) {
            sess.playerStats[statId] = value;
        }
    });
    if (life.factionId) {
        const faction = sess.factions.find(item => item.id === life.factionId);
        if (faction) faction.reputation = life.factionReputation;
    }
    sess.legalStanding = {};
    if (life.factionId) {
        sess.legalStanding[life.factionId] = {
            status: life.legalStatus,
            heat: /outlaw|wanted|criminal/i.test(life.legalStatus) ? 55 : 0,
            crimes: [],
            lastChangedTurn: 0
        };
    }
    if (life.intro) sess.pendingOriginIntro = life.intro;
    else delete sess.pendingOriginIntro;
    const label = life.title ? `${life.title}, ${life.role}` : life.role;
    sess.ledger = `Began this life as ${label}${life.factionId ? `, aligned with ${sess.factions.find(f => f.id === life.factionId)?.name || life.factionId}` : ''}.`;
    return life;
}

function runSocietySimulationTick(world, sess, turn) {
    const config = (0, __hordeExtractPorts.normalizeWorldSandboxConfig)(world);
    const society = (0, __hordeExtractPorts.normalizeWorldSocietyState)(world, sess);
    if (!config.enabled || !society || society.lastTickTurn >= turn) return { changed: 0 };
    society.lastTickTurn = turn;
    let changed = 0;
    const seasonPressure = { Spring: 1, Summer: 2, Autumn: 4, Winter: -5 }[society.season] || 0;
    Object.entries(society.settlements).forEach(([locationId, settlement]) => {
        const contested = sess.factions.filter(faction => faction.territory?.includes(locationId)).length > 1;
        const harvestRoll = (0, __hordeExtractPorts.stableWorldRoll)(`${world.id}|${sess.id}|settlement|${locationId}|${turn}`);
        const foodDelta = config.seasons && turn % 3 === 0
            ? seasonPressure + (harvestRoll > .82 ? 3 : harvestRoll < .12 ? -4 : 0) : 0;
        const securityDelta = contested ? -2 : 0;
        const wealthDelta = settlement.food < 25 ? -2 : settlement.security > 65 && settlement.food > 55 ? 1 : 0;
        const unrestDelta = settlement.food < 25 || settlement.security < 25 ? 2
            : settlement.food > 55 && settlement.security > 55 ? -1 : 0;
        [['food', foodDelta], ['security', securityDelta], ['wealth', wealthDelta], ['unrest', unrestDelta]]
            .forEach(([key, delta]) => {
                if (!delta) return;
                const before = settlement[key];
                settlement[key] = livingClamp(before + delta, 0, 100);
                if (settlement[key] !== before) changed++;
            });
        settlement.growth = livingClamp(Math.round((settlement.food + settlement.wealth + settlement.security - settlement.unrest - 140) / 6), -100, 100);
        if (turn % 12 === 0 && settlement.growth !== 0) {
            const before = settlement.population;
            settlement.population = livingClamp(Math.round(before * (1 + settlement.growth / 10000)), 1, 10000000);
            if (settlement.population !== before) changed++;
        }
    });

    if (config.conflict && turn % 6 === 0) {
        const active = sess.factions.filter(faction => faction.status === 'active');
        for (let i = 0; i < active.length; i++) {
            const enemy = (active[i].relations || []).find(relation => relation.score <= (0, __hordeExtractPorts.FACTION_WAR_AT));
            if (!enemy) continue;
            const other = active.find(item => item.id === enemy.factionId);
            if (!other) continue;
            const conflictId = [active[i].id, other.id].sort().join('|');
            let conflict = society.conflicts.find(item => item.id === conflictId);
            if (!conflict) {
                conflict = { id: conflictId, sides: [active[i].id, other.id], status: 'war', intensity: 20, warScore: 0, startedTurn: turn };
                society.conflicts.push(conflict);
                (0, __hordeExtractPorts.addWorldNews)(sess, `Open conflict has begun between ${active[i].name} and ${other.name}.`, {
                    id: `news_war_${livingId('', conflictId)}_${turn}`, type: 'faction', playerVisible: false,
                    knownBy: []
                });
                changed++;
            } else if (conflict.status === 'war') {
                const swing = (0, __hordeExtractPorts.stableWorldRoll)(`${conflictId}|${turn}`) < .5 ? -2 : 2;
                conflict.warScore = livingClamp((conflict.warScore || 0) + swing, -100, 100);
                conflict.intensity = livingClamp((conflict.intensity || 20) + (Math.abs(swing) ? 1 : -1), 0, 100);
                changed++;
            }
        }
    }

    if (config.growth && turn % 10 === 0) {
        const candidates = Object.entries(society.settlements)
            .filter(([, settlement]) => Math.abs(settlement.growth) >= 4)
            .sort((a, b) => Math.abs(b[1].growth) - Math.abs(a[1].growth));
        if (candidates.length) {
            const [locationId, settlement] = candidates[0];
            const positive = settlement.growth > 0;
            const options = positive
                ? ['A new workshop has opened', 'A market quarter is expanding', 'New households have arrived', 'Road repairs have begun']
                : ['Families are leaving', 'A workshop has shuttered', 'Food queues have lengthened', 'Road maintenance has stopped'];
            const detail = options[Math.floor((0, __hordeExtractPorts.stableWorldRoll)(`${locationId}|development|${turn}`) * options.length)];
            const development = {
                id: `development_${turn}_${locationId}`, turn, locationId,
                text: `${detail} in ${settlement.name}.`, direction: positive ? 'growth' : 'decline'
            };
            society.developments.push(development);
            (0, __hordeExtractPorts.addWorldNews)(sess, development.text, {
                id: development.id, locationId, type: 'society', playerVisible: false, knownBy: []
            });
            changed++;
        }
    }
    // Long-running sandboxes can cover years. Keep the structural record
    // useful and bounded just like worldNews; the newest developments retain
    // the current shape while the ledger/history preserve player-facing canon.
    society.developments = society.developments.slice(-80);
    society.conflicts = society.conflicts.slice(-60);
    return { changed, season: society.season, conflicts: society.conflicts.filter(item => item.status === 'war').length };
}

function getLocalSocietySettlement(world, sess) {
    const settlements = sess?.society?.settlements || {};
    if (settlements[sess?.playerLocation]) return settlements[sess.playerLocation];
    const location = (0, __hordeExtractPorts.getLocationRef)(world, sess?.playerLocation);
    if (!location) return null;
    const chain = globalThis.HordeWorldLore?.locationChain?.(world,location.id,sess);
    for (const ancestor of chain?.slice(1) || []) {
        if (ancestor.kind === 'location' && Object.hasOwn(settlements,ancestor.id)) return settlements[ancestor.id];
    }
    if (!location.region && !location.regionId) return null;
    const sameRegion = (world.locations || []).find(candidate =>
        candidate.id !== location.id && (location.regionId ? candidate.regionId === location.regionId
            : candidate.region === location.region) && settlements[candidate.id]);
    return sameRegion ? settlements[sameRegion.id] : null;
}

function getWorldSocietyPrompt(world, sess) {
    const config = (0, __hordeExtractPorts.normalizeWorldSandboxConfig)(world);
    const society = (0, __hordeExtractPorts.normalizeWorldSocietyState)(world, sess);
    if (!config.enabled || !society) return '';
    const identity = sess.playerIdentity || {};
    const lines = ['[LIVING SOCIETY — causal macro-simulation; do not expose hidden numbers as UI]'];
    if (identity.role) {
        lines.push(`Player identity: ${identity.title ? `${identity.title}; ` : ''}${identity.role}; rank ${identity.socialRank || 'unspecified'}; legal status ${identity.legalStatus || 'free'}.`);
        if (identity.factionId) lines.push(`Player allegiance: ${sess.factions.find(item => item.id === identity.factionId)?.name || identity.factionId}.`);
        if (identity.privileges?.length) lines.push(`Privileges: ${identity.privileges.join('; ')}.`);
        if (identity.obligations?.length) lines.push(`Obligations: ${identity.obligations.join('; ')}. These are pressures and choices, not forced player actions.`);
        if (identity.holdings?.length) lines.push(`Holdings: ${identity.holdings.join('; ')}.`);
    }
    lines.push(`Calendar: ${society.season}, Year ${society.year} (${config.calendar}); scale: ${config.scale}.`);
    const local = (0, __hordeExtractPorts.getLocalSocietySettlement)(world, sess);
    if (local) {
        lines.push(`Local society: population about ${local.population}; food ${local.food}/100; wealth ${local.wealth}/100; security ${local.security}/100; unrest ${local.unrest}/100; trend ${local.growth > 3 ? 'growing' : local.growth < -3 ? 'declining' : 'stable'}.`);
    }
    const wars = society.conflicts.filter(item => item.status === 'war').slice(0, 6).map(conflict => {
        const names = conflict.sides.map(id => sess.factions.find(faction => faction.id === id)?.name || id);
        return `${names.join(' vs ')} (intensity ${conflict.intensity}, balance ${conflict.warScore})`;
    });
    if (wars.length) lines.push(`Active conflicts: ${wars.join(' | ')}.`);
    const developments = society.developments.slice(-5).map(item => item.text);
    if (developments.length) lines.push(`Recent structural developments: ${developments.join(' | ')}.`);
    if (config.principles) lines.push(`Author's society principles: ${config.principles}`);
    lines.push('Status is real but not destiny. The player may rise, fall, abdicate, desert, inherit, conquer, build, reform, commit crimes, seek pardon, or leave it all. Never railroad them back into their starting role.');
    return `\n${lines.join('\n')}\n`;
}

function addWorldNews(sess, text, metadata = {}) {
    const clean = String(text || '').trim();
    if (!sess || !clean) return null;
    sess.worldNews = Array.isArray(sess.worldNews) ? sess.worldNews : [];
    const duplicate = sess.worldNews.find(item => item.text === clean && item.turn === (sess.turnCount || 1));
    if (duplicate) return duplicate;
    const item = {
        id: metadata.id || livingId('news', `${sess.turnCount || 1}_${clean}`),
        text: clean.slice(0, 400),
        turn: sess.turnCount || 1,
        locationId: metadata.locationId || null,
        factionId: metadata.factionId || null,
        type: metadata.type || 'world',
        playerVisible: metadata.playerVisible !== false,
        // Who currently carries this fact. Information reaches the player only
        // through a character who knows it (or by witnessing it firsthand), so
        // "don't reveal remote facts" becomes a mechanic instead of a request.
        knownBy: [...new Set((Array.isArray(metadata.knownBy) ? metadata.knownBy : [])
            .map(id => String(id || '')).filter(Boolean))].slice(0, 40),
        playerWitnessed: metadata.playerWitnessed === true,
        // New records start canonical so re-entering the same turn is a true
        // no-op instead of lazily adding this field on the second tick.
        transmissions: []
    };
    sess.worldNews.push(item);
    if (sess.worldNews.length > 80) sess.worldNews.splice(0, sess.worldNews.length - 80);
    if ((0, __hordeExtractPorts.worldDebugEnabled)()) {
        const debugWorld = (0, __hordeExtractPorts.worldDebugActiveTrace)?.sessionId === sess.id
            ? { id: (0, __hordeExtractPorts.worldDebugActiveTrace).worldId }
            : (0, __hordeExtractPorts.state).worlds.find(world => (0, __hordeExtractPorts.state).worldInstances?.[world.id]?.sessions?.includes(sess));
        if (debugWorld) (0, __hordeExtractPorts.worldDebugActivity)(debugWorld, sess, 'generated_news', {
            newsId: item.id, content: item.text, type: item.type,
            locationId: item.locationId, knownBy: item.knownBy,
            playerWitnessed: item.playerWitnessed, spokenText: null,
            spokenTextStatus: 'not_applicable_generated_news'
        }, { turn: item.turn });
    }
    return item;
}

function buildNpcLocationIndex(world, sess) {
    const index = new Map();
    (0, __hordeExtractPorts.sessionNpcs)(world, sess).forEach(npc => {
        const entState = sess.entityStates?.[npc.id];
        if (!entState?.location || !(0, __hordeExtractPorts.isNpcActive)(entState)) return;
        let group = index.get(entState.location);
        if (!group) index.set(entState.location, group = []);
        group.push(npc.id);
    });
    index.forEach((group, locationId) => {
        if (group.length > (0, __hordeExtractPorts.LIVING_ROOM_CAP)) {
            index.set(locationId, (0, __hordeExtractPorts.rotatingWorldWindow)(group, (0, __hordeExtractPorts.LIVING_ROOM_CAP),
                (sess.turnCount || 0) + Math.floor((0, __hordeExtractPorts.stableWorldRoll)(locationId) * group.length)));
        }
    });
    return index;
}

function witnessesAt(npcIndex, sess, locationId, actorId, turn, chance = 0.35) {
    const known = actorId ? [actorId] : [];
    if (!locationId) return known;
    (npcIndex.get(locationId) || []).forEach(npcId => {
        if (npcId === actorId) return;
        if (chance >= 1 || (0, __hordeExtractPorts.stableWorldRoll)(`${sess.id}|witness|${locationId}|${actorId}|${npcId}|${turn}`) < chance) {
            known.push(npcId);
        }
    });
    return known;
}

function spreadWorldKnowledge(world, npcIndex, sess, turn) {
    // Backward-compatible direct calls from older extensions/tests used
    // (npcIndex, session, turn). The canonical tick supplies the world so a
    // transmission can also become provenance-backed NPC knowledge.
    if (world instanceof Map) {
        turn = sess;
        sess = npcIndex;
        npcIndex = world;
        world = null;
    }
    if (!Array.isArray(sess.worldNews) || !sess.worldNews.length) return 0;
    const circulating = sess.worldNews.slice(-(0, __hordeExtractPorts.LIVING_GOSSIP_ITEMS))
        .filter(item => Array.isArray(item.knownBy) && item.knownBy.length > 0 && item.knownBy.length < 40);
    if (!circulating.length) return 0;

    const rooms = [];
    npcIndex.forEach((npcIds, locationId) => {
        if (npcIds.length >= 2) rooms.push([locationId, npcIds]);
    });
    if (!rooms.length) return 0;
    const window = rooms.length <= (0, __hordeExtractPorts.LIVING_GOSSIP_ROOMS)
        ? rooms
        : Array.from({ length: (0, __hordeExtractPorts.LIVING_GOSSIP_ROOMS) },
            (_, offset) => rooms[(turn * (0, __hordeExtractPorts.LIVING_GOSSIP_ROOMS) + offset) % rooms.length]);

    const social = globalThis.HordeNpcSocial?.enabled(world) && globalThis.HordeNpcSocial;
    const eligible = social && new Set(world.entities.filter(n => social.available(world,sess,n)).map(n => n.id));
    let spread = 0;
    for (const [locationId, npcIds] of window) {
        for (const item of circulating) {
            const knows = new Set(item.knownBy);
            if (!npcIds.some(id => knows.has(id))) continue;   // nobody here can tell it
            for (const listenerId of npcIds) {
                const beliefs = globalThis.HordeNpcBeliefs;
                if (beliefs && !beliefs.canSense(world?.entities?.find(n => n.id === listenerId),
                    sess.entityStates?.[listenerId], 'hearing', world?.perception?.channels?.hearing)) continue;
                if (knows.has(listenerId) || item.knownBy.length >= 40) continue;
                if ((0, __hordeExtractPorts.stableWorldRoll)(`${sess.id}|gossip|${item.id}|${listenerId}|${locationId}|${turn}`) < 0.4) {
                    const speakerId = npcIds.find(id => knows.has(id)
                        && (!beliefs || beliefs.canSense(world?.entities?.find(n => n.id === id),
                            sess.entityStates?.[id], 'speech'))
                        && (!social || eligible.has(id) && eligible.has(listenerId)
                            && social.allowedToShare(sess,id,listenerId)));
                    if (!speakerId) continue;
                    const sources = sess.entityStates?.[speakerId]?.observations || [];
                    const prior = sources.find(o => o.eventId && (o.eventId === item.eventId || o.eventId === item.id));
                    if (prior && (prior.allowedToShare === false || prior.allowed_to_share === false || prior.contradicted
                        || beliefs && !beliefs.project(sources).active.includes(prior))) continue;
                    item.knownBy.push(listenerId);
                    knows.add(listenerId);
                    if (!Array.isArray(item.transmissions)) item.transmissions = [];
                    const priorConfidence = Number(sess.entityStates?.[speakerId]?.observations
                        ?.find(observation => observation.eventId === item.eventId || observation.eventId === item.id)?.confidence || 0.8);
                    const confidence = livingClamp(priorConfidence * 0.82, 0.2, 0.95);
                    item.transmissions.push({ from: speakerId, to: listenerId, turn, locationId, confidence });
                    item.transmissions = item.transmissions.slice(-80);
                    if (world) (0, __hordeExtractPorts.worldDebugActivity)(world, sess, 'knowledge_transmission', {
                        newsId: item.id, sourceEventId: item.eventId || null,
                        content: item.text, senderId: speakerId, recipientId: listenerId,
                        locationId, confidence, channel: 'simulated_gossip',
                        spokenText: null, spokenTextStatus: 'not_recorded'
                    }, { turn });
                    if (world) (0, __hordeExtractPorts.addNpcKnowledge)(world, sess, listenerId, {
                        id: `obs_gossip_${item.id}_${listenerId}`,
                        eventId: item.eventId || item.id,
                        text: item.text,
                        sourceType: 'told',
                        sourceNpcId: speakerId,
                        sourceObservationId: prior?.id,
                        originObservationId: prior?.originObservationId || prior?.id || item.id,
                        originNpcId: prior?.originNpcId || speakerId,
                        belief: prior?.belief,
                        evidenceMode: 'hearsay',
                        confidence,
                        visibility: 'private',
                        allowedToShare: true,
                        turn
                    });
                    spread++;
                }
            }
        }
    }
    return spread;
}

function updatePlaystyleProfile(sess, input) {
    const text = String(input || '').toLowerCase();
    if (!sess || !text.trim()) return;
    const categories = {
        combat: /\b(attack|fight|shoot|stab|punch|kill|weapon|spell|ambush)\b/,
        social: /\b(talk|ask|tell|persuade|convince|negotiate|apologize|joke|comfort)\b/,
        exploration: /\b(explore|travel|go to|enter|climb|cross|map|look around|search the area)\b/,
        investigation: /\b(investigate|inspect|examine|clue|deduce|question|evidence|search for)\b/,
        stealth: /\b(sneak|hide|stealth|quietly|pickpocket|disguise|avoid notice)\b/,
        crafting: /\b(craft|build|repair|cook|brew|forge|make|harvest)\b/,
        romance: /\b(flirt|kiss|romance|embrace|date|seduce|hold hands)\b/,
        mercy: /\b(spare|forgive|mercy|help|heal|rescue|release)\b/,
        aggression: /\b(threaten|intimidate|torture|execute|betray|burn|destroy)\b/
    };
    sess.playstyle = sess.playstyle || { turnsObserved: 0, signals: {}, preferences: {}, dominant: [] };
    sess.playstyle.signals = sess.playstyle.signals || {};
    sess.playstyle.turnsObserved = (parseInt(sess.playstyle.turnsObserved) || 0) + 1;
    Object.entries(categories).forEach(([key, pattern]) => {
        if (pattern.test(text)) sess.playstyle.signals[key] = (parseInt(sess.playstyle.signals[key]) || 0) + 1;
    });
    sess.playstyle.dominant = Object.entries(sess.playstyle.signals)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 3)
        .map(([key]) => key);
    sess.playstyle.summary = sess.playstyle.dominant.length
        ? `Observed lean: ${sess.playstyle.dominant.join(', ')}. Treat this as a soft signal, not a restriction.`
        : 'No clear playstyle pattern yet.';
}

function relationshipKey(a, b) {
    return [String(a || ''), String(b || '')].sort().join('|');
}
return { normalizeWorldRelationship, normalizeWorldRelationships, readWorldRelationships, seedRelationshipsFromWorld, syncRelationshipsWithWorld, authoredLocationState, seedLocationStatesFromWorld, syncLocationStatesWithWorld, normalizeWorldSandboxConfig, seedWorldSocietyState, normalizeWorldSocietyState, normalizeAuthoredWorld, normalizeNpcKnowledgeEntry, addNpcKnowledge, normalizeWorldConsequences, createWorldConsequence, advanceWorldConsequences, normalizeLivingWorldState, stableWorldRoll, getTimelinePersona, worldPersonPersona, adoptWorldPerson, lifeSeedSlug, chooseTimelineHome, authoredStartingRelationshipSeeds, fallbackTimelineLifePlan, requestTimelineLifePlan, applyTimelineLifePlan, minimalTimelineOriginPlan, initializeTimelineLife, applyStartingLifeToSession, runSocietySimulationTick, getLocalSocietySettlement, getWorldSocietyPrompt, addWorldNews, buildNpcLocationIndex, witnessesAt, spreadWorldKnowledge, updatePlaystyleProfile, relationshipKey };
}
__hordeExtractRoot.HordeWorldSociety = { create };
})(globalThis);
