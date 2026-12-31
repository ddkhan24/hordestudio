/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
function rollSecureDie(sides) {
    const count = Math.min(2 ** 32, Math.max(2, parseInt(sides) || 20));
    if (globalThis.crypto?.getRandomValues) {
        const values = new Uint32Array(1);
        const ceiling = 2 ** 32 - (2 ** 32 % count);
        do { globalThis.crypto.getRandomValues(values); } while (values[0] >= ceiling);
        return 1 + (values[0] % count);
    }
    return 1 + Math.floor(Math.random() * count);
}

function normalizeWorldKernelConfig(world) {
    const raw = isPlainObject(world?.kernel) ? world.kernel : {};
    const sceneDraftProtocol = raw.sceneDraftProtocol === 'scene_draft_v3' ? 'scene_draft_v3' : 'scene_draft_v2';
    const config = {
        enabled: raw.enabled !== false,
        sceneLocationLimit: Math.max(8, Math.min(80, parseInt(raw.sceneLocationLimit) || 24)),
        memoryMode: ['ledger', 'semantic'].includes(raw.memoryMode) ? raw.memoryMode : 'ledger',
        repairMode: ['adaptive', 'always', 'never'].includes(raw.repairMode) ? raw.repairMode : 'adaptive',
        compactTools: raw.compactTools !== false,
        // V3 player turns need the same canonical intent and effect contract
        // even when an older saved world still carries resolveFirst:false.
        // Keep the compatibility switch only for the older turn protocols.
        resolveFirst: raw.sceneDrafts !== false && sceneDraftProtocol === 'scene_draft_v3'
            ? true : raw.resolveFirst !== false,
        sceneDrafts: raw.sceneDrafts !== false,
        sceneDraftProtocol,
        serverBindings: raw.serverBindings !== false,
        effectMode: raw.effectMode === 'effect_free' ? 'effect_free' : 'standard'
    };
    if (world) world.kernel = config;
    return config;
}

function worldReceiptRepairOutputLimit(configuredLimit, providerLimit = 0, contextLimit = 0, promptCharacters = 0) {
    const configured = Math.max(1024, parseInt(configuredLimit, 10) || 4096);
    const desired = Math.max(4096, Math.min(16384, configured * 2));
    const providerCap = Number(providerLimit) > 0 ? Number(providerLimit) : Infinity;
    const contextTokens = Number(contextLimit) > 0 ? Number(contextLimit) : Infinity;
    const promptTokens = Math.ceil(Math.max(0, Number(promptCharacters) || 0) / 3.2);
    const contextCap = Number.isFinite(contextTokens)
        ? Math.max(0, contextTokens - promptTokens - Math.max(1000, Math.ceil(contextTokens * 0.01)))
        : Infinity;
    return Math.max(1, Math.floor(Math.min(desired, providerCap, contextCap)));
}

function normalizeWorldDiceConfig(world) {
    if (world) world.gameRules = isPlainObject(world.gameRules) ? world.gameRules : {};
    const raw = isPlainObject(world?.gameRules?.dice) ? world.gameRules.dice : {};
    const sides = [6, 10, 12, 20].includes(parseInt(raw.sides)) ? parseInt(raw.sides) : 20;
    const requestedVisibility = ['visible', 'hidden', 'player_triggered'].includes(raw.visibility) ? raw.visibility
        : (raw.resolution === 'player' ? 'player_triggered' : 'visible');
    const config = {
        // Existing worlds historically resolved checks immediately. Preserve
        // that behavior until an author deliberately switches to player rolls.
        resolution: requestedVisibility === 'player_triggered' ? 'player'
            : (['player', 'automatic'].includes(raw.resolution) ? raw.resolution : 'automatic'),
        sides,
        // `per_stat` is the safe modern mode. Legacy global formulas remain
        // import-compatible, but new and edited worlds use each stat's own
        // roll configuration instead of turning HP, money, XP, etc. into +10.
        modifierMode: ['per_stat', 'direct', 'ability', 'none'].includes(raw.modifierMode) ? raw.modifierMode : 'per_stat',
        defaultDifficulty: Math.max(2, Math.min(sides + 10, parseInt(raw.defaultDifficulty) || Math.ceil(sides * 0.55))),
        visibility: requestedVisibility,
        criticals: raw.criticals !== false
    };
    if (world) world.gameRules.dice = config;
    return config;
}

function normalizeWorldCapabilityEntry(raw, index, kind) {
    const value = typeof raw === 'string' ? { name: raw } : (isPlainObject(raw) ? raw : {});
    const name = String(value.name || value.label || '').trim().slice(0, 100);
    if (!name) return null;
    const id = String(value.id || `${kind}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || index + 1}`)
        .replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    return {
        id,
        name,
        description: String(value.description || '').trim().slice(0, 300),
        cost: Math.max(0, Math.min(20, Number.isFinite(parseInt(value.cost)) ? parseInt(value.cost) : 1)),
        modifier: Math.max(-10, Math.min(10, value.modifier !== '' && value.modifier != null && Number.isFinite(Number(value.modifier))
            ? Math.trunc(Number(value.modifier)) : kind === 'flaw' ? -1 : kind === 'perk' ? 1 : 2))
    };
}

function parseWorldCapabilityLines(text, kind) {
    return String(text || '').split('\n').map((line, index) => {
        const [name, description = '', cost = '1', modifier = ''] = line.split('|').map(part => part.trim());
        return (0, __hordeExtractPorts__.normalizeWorldCapabilityEntry)({ name, description, cost, modifier }, index, kind);
    }).filter(Boolean).slice(0, 100);
}

function worldCapabilityLines(entries) {
    return (Array.isArray(entries) ? entries : []).map(entry => {
        const normalized = (0, __hordeExtractPorts__.normalizeWorldCapabilityEntry)(entry, 0, 'capability');
        return normalized ? `${normalized.name}${normalized.description ? ` | ${normalized.description}` : ''} | ${normalized.cost} | ${normalized.modifier}` : '';
    }).filter(Boolean).join('\n');
}

function resolveWorldCheckCapability(world, sess, requested) {
    const key = String(requested || '').trim().toLowerCase();
    if (!key) return null;
    const capabilities = (0, __hordeExtractPorts__.normalizeWorldCapabilities)(world);
    const all = [
        ...capabilities.skills.map(entry => ({ ...entry, kind: 'skill' })),
        ...capabilities.perks.map(entry => ({ ...entry, kind: 'perk' })),
        ...capabilities.flaws.map(entry => ({ ...entry, kind: 'flaw' }))
    ];
    const definition = all.find(entry => entry.id.toLowerCase() === key || entry.name.toLowerCase() === key);
    if (!definition) return null;
    const identity = isPlainObject(sess?.playerIdentity) ? sess.playerIdentity : {};
    const selected = definition.kind === 'skill' ? identity.skills
        : definition.kind === 'perk' ? identity.perks : identity.flaws;
    const owns = (Array.isArray(selected) ? selected : []).some(value => {
        const selectedKey = String(value || '').trim().toLowerCase();
        return selectedKey === definition.id.toLowerCase() || selectedKey === definition.name.toLowerCase();
    });
    const ranks = isPlainObject(identity.capabilityRanks) ? identity.capabilityRanks : {};
    const rank = owns ? Math.max(1, Math.min(10, parseInt(ranks[definition.id] ?? ranks[definition.name]) || 1)) : 0;
    return {
        ...definition,
        selected: owns,
        rank,
        appliedModifier: owns ? Math.max(-10, Math.min(10, definition.modifier + (rank - 1))) : 0
    };
}

function normalizeWorldCapabilities(world) {
    if (!world) return { customizable: true, startingPointBudget: 4, skills: [], perks: [], flaws: [], progression: { enabled: false, method: '' } };
    world.gameRules = isPlainObject(world.gameRules) ? world.gameRules : {};
    const raw = isPlainObject(world.gameRules.capabilities) ? world.gameRules.capabilities : {};
    const authoredSkills = Array.isArray(raw.skills) ? raw.skills : [];
    const authoredPerks = Array.isArray(raw.perks) ? raw.perks : [];
    const authoredFlaws = Array.isArray(raw.flaws) ? raw.flaws : [];
    const inferred = (field, source, kind) => {
        const entries = source.length ? source : [...new Set((world.startingLives || []).flatMap(life => life?.[field] || []))];
        const used = new Set();
        return entries.map((entry, index) => (0, __hordeExtractPorts__.normalizeWorldCapabilityEntry)(entry, index, kind)).filter(entry => {
            if (!entry || used.has(entry.id)) return false;
            used.add(entry.id);
            return true;
        }).slice(0, 100);
    };
    const inferredBudget = Math.max(4, ...(world.startingLives || []).map(life =>
        (life?.skills?.length || 0) + (life?.perks?.length || 0) - (life?.flaws?.length || 0)));
    const requestedBudget = raw.startingPointBudget == null ? inferredBudget : Number(raw.startingPointBudget);
    world.gameRules.capabilities = {
        customizable: raw.customizable !== false,
        startingPointBudget: Math.max(0, Math.min(100, Number.isFinite(requestedBudget) ? Math.trunc(requestedBudget) : inferredBudget)),
        skills: inferred('skills', authoredSkills, 'skill'),
        perks: inferred('perks', authoredPerks, 'perk'),
        flaws: inferred('flaws', authoredFlaws, 'flaw'),
        progression: {
            enabled: raw.progression?.enabled === true,
            method: String(raw.progression?.method || '').trim().slice(0, 240)
        }
    };
    return world.gameRules.capabilities;
}

function worldStatRollConfig(stat) {
    const raw = isPlainObject(stat?.roll) ? stat.roll : {};
    const resourceLike = /(?:hp|health|armor|armour|gold|coin|cash|money|xp|experience|level|stress|hunger|thirst|energy|stamina|mana|currency)/i
        .test(`${stat?.id || ''} ${stat?.name || ''}`);
    return {
        enabled: typeof raw.enabled === 'boolean' ? raw.enabled : !resourceLike,
        mode: ['normalized', 'ability', 'direct', 'fixed'].includes(raw.mode) ? raw.mode : 'normalized',
        direction: raw.direction === 'lower' ? 'lower' : 'higher',
        scale: Math.max(1, Math.min(1000, Number(raw.scale) || 10)),
        fixedModifier: Math.max(-10, Math.min(10, Math.trunc(Number(raw.fixedModifier) || 0)))
    };
}

function worldRuleProfileDescription(profileId) {
    if (profileId === 'custom') {
        return 'Choose each system independently. Existing saved data is preserved when a module is disabled.';
    }
    return (0, __hordeExtractPorts__.WORLD_RULE_PROFILES)[profileId]?.description || (0, __hordeExtractPorts__.WORLD_RULE_PROFILES).adventure.description;
}

function applyWorldRuleProfile(world, profileId) {
    if (!world || !(0, __hordeExtractPorts__.WORLD_RULE_PROFILES)[profileId]) return (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    world.gameRules = isPlainObject(world.gameRules) ? world.gameRules : {};
    world.gameRules.profileId = profileId;
    world.gameRules.modules = { ...(0, __hordeExtractPorts__.WORLD_RULE_PROFILES)[profileId].modules };
    world.hudConfig = isPlainObject(world.hudConfig) ? world.hudConfig : {};
    world.hudConfig.enableSchedules = !!world.gameRules.modules.schedules;
    world.hudConfig.showQuests = !!world.gameRules.modules.quests;
    world.hudConfig.showInventory = !!world.gameRules.modules.inventory;
    return (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
}

function worldGameRulesForDisplay(world) {
    if (!world) return (0, __hordeExtractPorts__.normalizeWorldGameRules)(null);
    return (0, __hordeExtractPorts__.normalizeWorldGameRules)({
        hudConfig: (0, __hordeExtractPorts__.safeJsonClone)(world.hudConfig || {}),
        gameRules: (0, __hordeExtractPorts__.safeJsonClone)(world.gameRules || {})
    });
}

function normalizeWorldGameRules(world) {
    if (!world) {
        return {
            profileId: 'custom',
            modules: Object.fromEntries((0, __hordeExtractPorts__.WORLD_RULE_MODULE_KEYS).map(key => [key, true])),
            vitalStatId: '',
            zeroHpMode: 'fail_forward',
            currencyStatId: '',
            currencyName: 'coin'
        };
    }
    world.hudConfig = isPlainObject(world.hudConfig) ? world.hudConfig : {};
    world.hudConfig.stats = Array.isArray(world.hudConfig.stats) ? world.hudConfig.stats : [];
    const usedIds = new Set();
    world.hudConfig.stats = world.hudConfig.stats.filter(stat => isPlainObject(stat)).map((stat, index) => {
        let id = String(stat.id || `stat_${index + 1}`).trim().slice(0, 80) || `stat_${index + 1}`;
        let suffix = 2;
        const baseId = id;
        while (usedIds.has(id.toLowerCase())) id = `${baseId.slice(0, 72)}_${suffix++}`;
        usedIds.add(id.toLowerCase());
        const min = Number.isFinite(Number(stat.min)) ? Number(stat.min) : 0;
        let max = Number.isFinite(Number(stat.max)) ? Math.max(0, Number(stat.max)) : 0;
        if (max > 0 && max < min) max = min;
        let value = Number.isFinite(Number(stat.value)) ? Number(stat.value) : 0;
        value = Math.max(min, max > 0 ? Math.min(max, value) : value);
        const hadRollConfig = isPlainObject(stat.roll);
        const roll = (0, __hordeExtractPorts__.worldStatRollConfig)({ ...stat, id });
        return {
            ...stat,
            id,
            name: String(stat.name || id).slice(0, 120),
            value,
            min,
            max,
            color: (0, __hordeExtractPorts__.cssColor)(stat.color, 'var(--accent)'),
            ...(hadRollConfig ? { roll } : {})
        };
    });

    const stats = world.hudConfig.stats;
    const raw = isPlainObject(world.gameRules) ? world.gameRules : {};
    const diceRaw = isPlainObject(raw.dice) ? { ...raw.dice } : {};
    const legacyModules = {
        stats: true,
        health: true,
        conditions: true,
        checks: true,
        inventory: true,
        equipment: true,
        commerce: true,
        quests: true,
        relationships: true,
        schedules: !!world.hudConfig.enableSchedules,
        livingWorld: true
    };
    const requestedProfileId = String(raw.profileId || '').trim();
    const profileId = requestedProfileId === 'custom' || (0, __hordeExtractPorts__.WORLD_RULE_PROFILES)[requestedProfileId]
        ? requestedProfileId : 'custom';
    const profileDefaults = profileId !== 'custom'
        ? (0, __hordeExtractPorts__.WORLD_RULE_PROFILES)[profileId].modules : legacyModules;
    const rawModules = isPlainObject(raw.modules) ? raw.modules : {};
    const modules = Object.fromEntries((0, __hordeExtractPorts__.WORLD_RULE_MODULE_KEYS).map(key => [
        key,
        typeof rawModules[key] === 'boolean' ? rawModules[key] : !!profileDefaults[key]
    ]));
    if (rawModules.inventory === false && world.hudConfig.showInventory === false)
        world.hudConfig.showInventory = true;
    if (!modules.stats) {
        modules.health = false;
        modules.commerce = false;
    }
    // The old inventory flag is a compatibility field. Basic physical object
    // operations are always available, including in imported narrative worlds.
    modules.inventory = true;
    const exactStatId = ref => {
        const key = String(ref || '').trim().toLowerCase();
        return stats.find(stat => stat.id.toLowerCase() === key)?.id || '';
    };
    const inferredVital = stats.find(stat => /^(hp|health|hitpoints?|vitality)$/i.test(stat.id)
        || /^(hp|health|hit points?|vitality)$/i.test(stat.name))?.id || '';
    // Currency is auto-detected so most worlds need no configuration, but the
    // old exact-match list missed almost everything a real author writes — a
    // stat displayed as "$$$", "Cash on hand" or "Wallet" silently left the
    // world with NO currency, and every purchase failed as currency_not_configured.
    const currencyWord = /(?:^|\b)(gold|money|monies|coin|coins|credit|credits|currency|cash|funds|wallet|purse|savings|allowance|dollars?|bucks|pounds|euros?|yen|gp|gil|caps|septims|bits|chips|scrip)(?:\b|$)/i;
    const currencySymbol = /^[$£€¥₽₹¢]{1,3}$/;
    const looksLikeCurrency = stat => {
        const id = String(stat.id || '').trim();
        const name = String(stat.name || '').trim();
        return currencySymbol.test(id) || currencySymbol.test(name)
            || currencyWord.test(id.replace(/[_-]+/g, ' '))
            || currencyWord.test(name.replace(/[_-]+/g, ' '));
    };
    const inferredCurrency = stats.find(looksLikeCurrency)?.id || '';
    const currencyStatId = exactStatId(raw.currencyStatId) || inferredCurrency;
    const currencyDefinition = stats.find(stat => stat.id === currencyStatId);
    const rpgMechanics = globalThis.HordeRpgMechanics;
    world.gameRules = {
        profileId,
        modules,
        vitalStatId: exactStatId(raw.vitalStatId) || inferredVital,
        zeroHpMode: raw.zeroHpMode === 'lethal' ? 'lethal' : 'fail_forward',
        currencyStatId,
        currencyName: String(raw.currencyName || currencyDefinition?.name || 'coin').trim().slice(0, 60) || 'coin',
        equipmentSlots: [...new Set((Array.isArray(raw.equipmentSlots) ? raw.equipmentSlots : ['head', 'body', 'main-hand', 'off-hand', 'accessory'])
            .map(slot => String(slot || '').trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean))].slice(0, 30),
        itemCatalog: rpgMechanics ? rpgMechanics.normalizeInventory(raw.itemCatalog) : (Array.isArray(raw.itemCatalog) ? raw.itemCatalog : []),
        pausedMechanicalModules: isPlainObject(raw.pausedMechanicalModules)
            ? Object.fromEntries((0, __hordeExtractPorts__.WORLD_OPTIONAL_RPG_MODULE_KEYS).map(key => [key, !!raw.pausedMechanicalModules[key]])) : null,
        dice: diceRaw,
        universalChecks: isPlainObject(raw.universalChecks)
            ? { enabled: raw.universalChecks.enabled === true,
                rules: Array.isArray(raw.universalChecks.rules) ? raw.universalChecks.rules : [] }
            : { enabled: false, rules: [] },
        dynamicObjectDiscovery: globalThis.HordeDynamicObjectDiscovery
            ? HordeDynamicObjectDiscovery.validateConfig(raw.dynamicObjectDiscovery)
            : { enabled: true, allowAmbientObjects: true, allowUncertainDiscoveries: true },
        ...(isPlainObject(raw.objectSemantics)
            ? { objectSemantics: raw.objectSemantics } : {}),
        capabilities: isPlainObject(raw.capabilities) ? raw.capabilities : {},
        consequences: {
            enabled: raw.consequences?.enabled !== false,
            maxActive: Math.max(10, Math.min(300, parseInt(raw.consequences?.maxActive) || 120)),
            escalationTurns: Math.max(0, Math.min(1000, parseInt(raw.consequences?.escalationTurns) || 4)),
            decayTurns: Math.max(0, Math.min(1000, parseInt(raw.consequences?.decayTurns) || 8))
        }
    };
    (0, __hordeExtractPorts__.normalizeWorldDiceConfig)(world);
    (0, __hordeExtractPorts__.normalizeWorldCapabilities)(world);
    world.hudConfig.enableSchedules = modules.schedules;
    return world.gameRules;
}

function normalizePlayerRulesState(world, sess) {
    if (!world || !sess) return null;
    const rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    if (!isPlainObject(sess.playerState)) sess.playerState = {};
    const playerState = sess.playerState;
    if (!isPlainObject(sess.playerStats)) sess.playerStats = {};
    for (const stat of world.hudConfig?.stats || []) {
        if (!Object.hasOwn(sess.playerStats,stat.id)) continue;
        const raw = sess.playerStats[stat.id];
        const value = (typeof raw === 'number' || typeof raw === 'string' && raw.trim()) && Number.isFinite(Number(raw))
            ? Number(raw) : Number(stat.value) || 0;
        sess.playerStats[stat.id] = Math.max(Number(stat.min) || 0, stat.max > 0 ? Math.min(stat.max,value) : value);
    }
    if (!['active', 'incapacitated', 'dead'].includes(playerState.status)) playerState.status = 'active';
    playerState.defeatCount = Math.max(0, parseInt(playerState.defeatCount) || 0);
    playerState.lastDefeatTurn = playerState.lastDefeatTurn == null ? null : Math.max(1, parseInt(playerState.lastDefeatTurn) || 1);
    playerState.lastDefeatCause = String(playerState.lastDefeatCause || '').slice(0, 240);
    playerState.conditions = [...new Set((Array.isArray(playerState.conditions) ? playerState.conditions : [])
        .map(condition => String(condition || '').trim().slice(0, 120))
        .filter(Boolean))].slice(0, 50);
    sess.checkHistory = (Array.isArray(sess.checkHistory) ? sess.checkHistory : []).slice(-100);
    if (globalThis.HordeRpgMechanics) {
        const catalog = rules.itemCatalog || [];
        const registeredHeldItems = (world.entities || []).filter(entity =>
            entity.type === 'item' && entity.id && entity.name
            && sess.entityStates?.[entity.id]
            && Number(sess.entityStates[entity.id].quantity) === 0
            && !sess.entityStates[entity.id].location
            && !(world.entities || []).some(npc => npc.type === 'npc'
                && (sess.entityStates?.[npc.id]?.inventory || []).some(item =>
                    (typeof item === 'string' ? item === entity.name
                        : item?.id === entity.id || item?.name === entity.name))));
        sess.inventory = globalThis.HordeRpgMechanics.normalizeInventory((sess.inventory || []).map(value => {
            if (typeof value !== 'string') return value;
            const key = value.normalize('NFKC').toLocaleLowerCase().trim();
            const matches = registeredHeldItems.filter(entity => [entity.name,
                ...(Array.isArray(entity.aliases) ? entity.aliases : [])]
                .some(name => typeof name === 'string'
                    && name.normalize('NFKC').toLocaleLowerCase().trim() === key));
            if (matches.length === 1) return { id: matches[0].id,
                name: matches[0].name, quantity: 1 };
            return globalThis.HordeRpgMechanics.findItem(catalog, value) || value;
        }));
    }
    sess.equipment = isPlainObject(sess.equipment) ? sess.equipment : {};
    rules.equipmentSlots.forEach(slot => { if (!(slot in sess.equipment)) sess.equipment[slot] = null; });
    const validItemIds = new Set((sess.inventory || []).map(item => item?.id).filter(Boolean));
    Object.keys(sess.equipment).forEach(slot => { if (sess.equipment[slot] && !validItemIds.has(sess.equipment[slot])) sess.equipment[slot] = null; });
    if (!isPlainObject(sess.pendingCheck)) sess.pendingCheck = null;

    const vitalDef = (world.hudConfig?.stats || []).find(stat => stat.id === rules.vitalStatId);
    const vitalValue = vitalDef ? Number(sess.playerStats?.[vitalDef.id] ?? vitalDef.value) : null;
    if (!rules.modules.health) {
        playerState.status = 'active';
        playerState.conditions = playerState.conditions.filter(condition => condition.toLowerCase() !== 'incapacitated');
    } else if (vitalDef && Number.isFinite(vitalValue) && vitalValue <= vitalDef.min && playerState.status === 'active') {
        playerState.status = rules.zeroHpMode === 'lethal' ? 'dead' : 'incapacitated';
        if (playerState.status === 'incapacitated' && !playerState.conditions.includes('Incapacitated')) {
            playerState.conditions.push('Incapacitated');
        }
    }
    if (sess.economy && typeof sess.economy === 'object') sess.economy.currency = rules.currencyName;
    return playerState;
}

function worldEquipmentModifiers(world, sess) {
    const rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    if (!rules.modules.equipment || !globalThis.HordeRpgMechanics) return globalThis.HordeRpgMechanics?.modifiers({}) || { stats: {}, skills: {}, checks: 0 };
    (0, __hordeExtractPorts__.normalizePlayerRulesState)(world, sess);
    const equippedIds = new Set(Object.values(sess.equipment || {}).filter(Boolean));
    return globalThis.HordeRpgMechanics.combinedModifiers((sess.inventory || []).filter(item => item?.equipped || equippedIds.has(item?.id)));
}

function worldOptionalRpgEnabled(world) {
    const modules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world).modules;
    return (0, __hordeExtractPorts__.WORLD_OPTIONAL_RPG_MODULE_KEYS).some(key => !!modules[key]);
}

async function toggleWorldOptionalRpg() {
    const world = (0, __hordeExtractPorts__.state).worlds.find(item => item.id === (0, __hordeExtractPorts__.state).activeWorldId);
    if (!world) return;
    const previous = world.gameRules;
    const session = (0, __hordeExtractPorts__.getCurrentWorldSession)();
    const enabled = (0, __hordeExtractPorts__.worldOptionalRpgEnabled)(world);
    const rules = structuredClone(world.gameRules);
    if (enabled) {
        rules.pausedMechanicalModules = Object.fromEntries((0, __hordeExtractPorts__.WORLD_OPTIONAL_RPG_MODULE_KEYS).map(key => [key, !!rules.modules[key]]));
        (0, __hordeExtractPorts__.WORLD_OPTIONAL_RPG_MODULE_KEYS).forEach(key => { rules.modules[key] = false; });
    } else {
        const restore = isPlainObject(rules.pausedMechanicalModules)
            ? rules.pausedMechanicalModules : (0, __hordeExtractPorts__.WORLD_RULE_PROFILES).adventure.modules;
        (0, __hordeExtractPorts__.WORLD_OPTIONAL_RPG_MODULE_KEYS).forEach(key => { rules.modules[key] = !!restore[key]; });
    }
    rules.profileId = 'custom';
    if (session) {
        const saved = await (0, __hordeExtractPorts__.commitWorldPlayerStateChange)(world,session,() => {
            world.gameRules = rules;
            return true;
        });
        if (!saved) {
            // Turn snapshots cover timeline state, not world settings.
            if (world.gameRules !== previous) {
                world.gameRules = previous;
                (0, __hordeExtractPorts__.renderWorldPlayState)();
            }
            return;
        }
    } else {
        world.gameRules = rules;
        try { await (0, __hordeExtractPorts__.saveWorldsState)(); }
        catch {
            world.gameRules = previous;
            (0, __hordeExtractPorts__.showToast)('Could not save RPG settings.', 'error');
            return;
        }
        (0, __hordeExtractPorts__.renderWorldPlayState)();
    }
    (0, __hordeExtractPorts__.showToast)(enabled
        ? 'RPG mechanics paused. Stats, builds and items remain saved.'
        : 'RPG mechanics restored for this world.', enabled ? 'info' : 'success');
}

function effectiveWorldStatValue(world, sess, stat) {
    const bonuses = (0, __hordeExtractPorts__.worldEquipmentModifiers)(world, sess);
    const base = Number(sess.playerStats?.[stat.id] ?? stat.value ?? 0);
    if (world.gameRules?.modules?.health && stat.id === world.gameRules.vitalStatId
        && base <= stat.min) return base;
    return base + Number(bonuses.stats?.[stat.id] || bonuses.stats?.[stat.name] || 0);
}

function applyPlayerStatChanges(world, sess, changes, options = {}) {
    const result = { success: false, applied: [], rejected: [], defeat: null, recovered: false };
    if (!world || !sess || !isPlainObject(changes)) {
        result.rejected.push({ reason: 'invalid_stat_changes' });
        return result;
    }
    const rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    if (!rules.modules.stats) {
        result.rejected.push({ reason: 'module_disabled', module: 'stats' });
        return result;
    }
    const playerState = (0, __hordeExtractPorts__.normalizePlayerRulesState)(world, sess);
    const definitions = world.hudConfig?.stats || [];
    const planned = [];
    if (Object.keys(changes).length > 100) {
        result.rejected.push({ reason:'too_many_stat_changes' });
        return result;
    }
    Object.entries(changes).forEach(([requestedId, rawAmount]) => {
        const key = String(requestedId || '').trim().toLowerCase();
        const definition = definitions.find(stat => stat.id.toLowerCase() === key);
        const amount = Number(rawAmount);
        if (!definition) {
            result.rejected.push({ statId: requestedId, reason: 'unknown_stat' });
            return;
        }
        if (planned.some(change => change.definition.id === definition.id)) {
            result.rejected.push({ statId:definition.id, reason:'duplicate_stat' });
            return;
        }
        if ((typeof rawAmount !== 'number' && !(typeof rawAmount === 'string' && rawAmount.trim()))
            || !Number.isFinite(amount) || Math.abs(amount) > 1e9) {
            result.rejected.push({ statId: definition.id, reason: 'invalid_amount' });
            return;
        }
        const current = Number(sess.playerStats?.[definition.id] ?? definition.value) || 0;
        let next = options.absolute ? amount : current + amount;
        next = Math.max(definition.min, definition.max > 0 ? Math.min(definition.max, next) : next);
        if (playerState?.status === 'dead' && definition.id === rules.vitalStatId
            && next > definition.min && !options.allowDeadRecovery) {
            result.rejected.push({ statId: definition.id, reason: 'timeline_ended' });
            return;
        }
        planned.push({ definition, amount, current, next });
    });
    if (result.rejected.length && options.atomic !== false) return result;
    if (options.dryRun) {
        result.applied = planned.map(change => ({
            statId: change.definition.id,
            previous: change.current,
            value: change.next,
            change: change.next - change.current
        }));
        result.success = result.applied.length > 0 && result.rejected.length === 0;
        return result;
    }
    if (!sess.playerStats || typeof sess.playerStats !== 'object') sess.playerStats = {};

    planned.forEach(change => {
        sess.playerStats[change.definition.id] = change.next;
        result.applied.push({
            statId: change.definition.id,
            previous: change.current,
            value: change.next,
            change: change.next - change.current
        });
        if (options.showToast !== false && change.next !== change.current) {
            const delta = change.next - change.current;
            (0, __hordeExtractPorts__.showToast)(`${change.definition.name} ${delta > 0 ? '+' : ''}${delta}`, delta > 0 ? 'success' : 'info');
        }
    });

    const vitalDef = definitions.find(stat => stat.id === rules.vitalStatId);
    const vitalChange = planned.find(change => change.definition.id === rules.vitalStatId);
    if (rules.modules.health && vitalDef && vitalChange) {
        if (vitalChange.next <= vitalDef.min && playerState.status === 'active') {
            const lethal = rules.zeroHpMode === 'lethal';
            playerState.status = lethal ? 'dead' : 'incapacitated';
            playerState.defeatCount++;
            playerState.lastDefeatTurn = sess.turnCount || 1;
            playerState.lastDefeatCause = String(options.cause || 'Health reached zero.').slice(0, 240);
            if (!lethal && !playerState.conditions.includes('Incapacitated')) playerState.conditions.push('Incapacitated');
            result.defeat = {
                mode: lethal ? 'game_over' : 'fail_forward',
                status: playerState.status,
                cause: playerState.lastDefeatCause
            };
            const eventText = lethal
                ? `The player has died. This timeline is over unless the turn is rerolled or a new timeline begins. Cause: ${playerState.lastDefeatCause}`
                : `The player is incapacitated at zero ${vitalDef.name}. Impose a serious fail-forward consequence—capture, rescue with debt, lasting injury, or lost resources—before recovery.`;
            (0, __hordeExtractPorts__.queueEngineEvent)(sess, eventText);
            (0, __hordeExtractPorts__.appendWorldLedgerEntry)(sess, lethal
                ? `The player died: ${playerState.lastDefeatCause}`
                : `The player was incapacitated after ${vitalDef.name} reached zero.`);
            if (options.showToast !== false) (0, __hordeExtractPorts__.showToast)(lethal ? '☠️ Game Over — this timeline has ended' : '⚠️ Incapacitated — the story will fail forward', lethal ? 'error' : 'info');
        } else if (vitalChange.next > vitalDef.min && playerState.status === 'incapacitated') {
            playerState.status = 'active';
            playerState.conditions = playerState.conditions.filter(condition => condition !== 'Incapacitated');
            result.recovered = true;
            if (options.showToast !== false) (0, __hordeExtractPorts__.showToast)('Recovered from incapacitation', 'success');
        } else if (vitalChange.next > vitalDef.min && playerState.status === 'dead' && options.allowDeadRecovery) {
            playerState.status = 'active';
            playerState.conditions = playerState.conditions.filter(condition => condition !== 'Incapacitated');
            result.recovered = true;
            if (options.showToast !== false) (0, __hordeExtractPorts__.showToast)('Timeline restored by manual correction', 'success');
        }
    }
    result.success = result.applied.length > 0 && result.rejected.length === 0;
    return result;
}

function planWorldInventoryRemoval(inventory, item, quantity = 1) {
    const itemName = value => globalThis.HordeRpgMechanics?.itemName(value) || String(value || '');
    const query = (0, __hordeExtractPorts__.questTextKey)(itemName(item));
    if (!query || !Array.isArray(inventory)) return { ok: false, reason: 'invalid_item', owned: 0, removals: [] };
    if (!Number.isSafeInteger(Number(quantity)) || Number(quantity) <= 0)
        return { ok:false, reason:'invalid_quantity', owned:0, removals:[] };
    const exact = [], byId = [], partial = [];
    const units = entry => {
        const amount = entry?.quantity === undefined ? 1 : Number(entry.quantity);
        return Number.isSafeInteger(amount) && amount > 0 ? amount : 0;
    };
    inventory.forEach((entry,index) => {
        if (!units(entry)) return;
        if (entry?.id && entry.id === (item?.id || item)) byId.push(index);
        const key = (0, __hordeExtractPorts__.questTextKey)(itemName(entry));
        if (key === query) exact.push(index);
        else if (key && (' '+key+' ').includes(' '+query+' ')) partial.push(index);
    });
    const matches = byId.length ? byId : item?.id ? [] : exact.length ? exact : partial;
    if (matches === partial && new Set(partial.map(index =>
        (0, __hordeExtractPorts__.questTextKey)(itemName(inventory[index])))).size > 1)
        return { ok:false, reason:'ambiguous_item', owned:0, removals:[] };
    const owned = matches.reduce((sum, index) => sum + units(inventory[index]), 0);
    let remaining = Number(quantity);
    const removals = [];
    matches.forEach(index => {
        if (!remaining) return;
        const take = Math.min(remaining, units(inventory[index]));
        removals.push({ index, quantity: take });
        remaining -= take;
    });
    return { ok: remaining === 0, reason: remaining ? 'item_not_owned' : '', owned, removals };
}

function applyWorldInventoryRemovalPlan(sess, plan) {
    const removedUnits = [];
    if (!plan?.ok) return removedUnits;
    [...(plan.removals || [])].sort((a, b) => b.index - a.index).forEach(({ index, quantity }) => {
        const entry = sess.inventory[index];
        if (entry === undefined) return;
        const amount = typeof entry === 'object' && entry !== null ? Number(entry.quantity) : 1;
        const available = Number.isFinite(amount) && amount > 0 ? Math.max(1, Math.trunc(amount)) : 1;
        const take = Math.min(quantity, available);
        for (let count = 0; count < take; count++) removedUnits.push(typeof entry === 'string'
            ? entry : { ...entry, quantity: 1 });
        if (take >= available) {
            sess.inventory.splice(index, 1);
            Object.keys(sess.equipment || {}).forEach(slot => {
                if (sess.equipment[slot] === entry?.id) sess.equipment[slot] = null;
            });
        } else {
            sess.inventory[index] = { ...entry, quantity: available - take };
        }
    });
    return removedUnits;
}

function executeCommerceTransactions(world, sess, transactions, options = {}) {
    (0, __hordeExtractPorts__.normalizeLivingWorldState)(world, sess);
    const rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    const results = [];
    if (!Array.isArray(transactions)) return results;
    if (!rules.modules.commerce) {
        return transactions.slice(0, 20).map((raw, index) => ({
            index,
            type: raw?.type || '',
            item: String(raw?.item || '').slice(0, 100),
            quantity: Math.max(1, Math.min(100, parseInt(raw?.quantity) || 1)),
            success: false,
            reason: 'module_disabled',
            module: 'commerce'
        }));
    }
    const currencyDef = (world.hudConfig?.stats || []).find(stat => stat.id === rules.currencyStatId);

    transactions.slice(0, 20).forEach((raw, index) => {
        const type = raw?.type === 'sell' ? 'sell' : raw?.type === 'buy' ? 'buy' : '';
        const quantity = Number(raw?.quantity === undefined ? 1 : raw.quantity);
        const location = (0, __hordeExtractPorts__.getLocationRef)(world, raw?.location_id || sess.playerLocation);
        const itemQuery = (0, __hordeExtractPorts__.questTextKey)(raw?.item);
        const base = { index, type, item: String(raw?.item || '').slice(0, 100), quantity, success: false };
        if (!type || !location || !itemQuery || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100)
            return results.push({ ...base, reason: 'invalid_transaction' });
        if (location.id !== sess.playerLocation) return results.push({ ...base,reason:'market_out_of_reach' });
        if (location.staffedCounter && !globalThis.HordeRpgSimulation?.counterStaff(world,sess,location.id).length)
            return results.push({ ...base, reason:'vendor_away' });
        if (type === 'buy' && (sess.inventory?.length || 0) + quantity > 500)
            return results.push({ ...base,reason:'inventory_full' });
        if (!currencyDef) return results.push({ ...base, reason: 'currency_not_configured' });
        const market = sess.economy.markets[location.id];
        // Most worlds never define a market — nobody sets up stock tables for a
        // corner shop or a friend selling you a bike. When the DM states a price,
        // honour the trade against the purse directly instead of failing
        // with no_market and leaving the money untouched while the fiction says
        // it was spent. A defined market still wins: it keeps stock authoritative.
        const statedPrice = Number(raw?.price ?? raw?.unit_price ?? raw?.cost);
        if (!market) {
            if (!Number.isFinite(statedPrice) || statedPrice < 0) {
                return results.push({ ...base, reason: 'no_market_and_no_price' });
            }
            const itemName = String(raw?.item || '').trim().slice(0, 100);
            const total = statedPrice * quantity;
            const funds = Number(sess.playerStats?.[currencyDef.id] ?? currencyDef.value) || 0;
            if (type === 'buy') {
                if (funds < total || funds - total < currencyDef.min) return results.push({ ...base, item: itemName, reason: 'cannot_afford', cost: total, funds });
                const statResult = (0, __hordeExtractPorts__.applyPlayerStatChanges)(world, sess, { [currencyDef.id]: -total },
                    { showToast: false, cause: `Purchased ${itemName}.` });
                if (!statResult.success && total > 0) return results.push({ ...base, item: itemName, reason: 'currency_update_failed' });
                if (rules.modules.inventory) for (let count = 0; count < quantity; count++) sess.inventory.push(itemName);
                if(!options.silent) (0, __hordeExtractPorts__.showToast)(`Bought ${quantity} × ${itemName} for ${total} ${rules.currencyName}`, 'success');
                return results.push({ ...base, item: itemName, success: true, unitPrice: statedPrice, total, openMarket: true, balance: Number(sess.playerStats[currencyDef.id]) || 0 });
            }
            const removal = (0, __hordeExtractPorts__.planWorldInventoryRemoval)(sess.inventory, itemName, quantity);
            if (rules.modules.inventory && !removal.ok) {
                return results.push({ ...base, item: itemName, reason: removal.reason, owned: removal.owned });
            }
            if (currencyDef.max > 0 && funds + total > currencyDef.max) {
                return results.push({ ...base, item: itemName, reason: 'currency_capacity', capacity: currencyDef.max });
            }
            const inventoryBefore = (0, __hordeExtractPorts__.safeJsonClone)(sess.inventory);
            const equipmentBefore = (0, __hordeExtractPorts__.safeJsonClone)(sess.equipment || {});
            if (rules.modules.inventory) (0, __hordeExtractPorts__.applyWorldInventoryRemovalPlan)(sess, removal);
            const statResult = (0, __hordeExtractPorts__.applyPlayerStatChanges)(world, sess, { [currencyDef.id]: total }, { showToast: false });
            if (!statResult.success && total > 0) {
                sess.inventory = inventoryBefore;
                sess.equipment = equipmentBefore;
                return results.push({ ...base, item: itemName, reason: 'currency_update_failed' });
            }
            if(!options.silent) (0, __hordeExtractPorts__.showToast)(`Sold ${quantity} × ${itemName} for ${total} ${rules.currencyName}`, 'success');
            return results.push({ ...base, item: itemName, success: true, unitPrice: statedPrice, total, openMarket: true, balance: Number(sess.playerStats[currencyDef.id]) || 0 });
        }
        const candidates = Object.entries(market).filter(([key, stock]) => {
            const stockKey = (0, __hordeExtractPorts__.questTextKey)(stock?.item || key);
            return !!stockKey && (' ' + stockKey + ' ').includes(' ' + itemQuery + ' ');
        });
        const exact = candidates.filter(([key, stock]) => (0, __hordeExtractPorts__.questTextKey)(stock?.item || key) === itemQuery);
        const selected = exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null;
        if (!selected) return results.push({ ...base, reason: candidates.length ? 'ambiguous_item' : 'item_not_sold_here' });
        const [stockKey, stock] = selected;
        const unitPrice = Math.max(0, Number(stock.price) || 0);
        const total = unitPrice * quantity;
        const funds = Number(sess.playerStats?.[currencyDef.id] ?? currencyDef.value) || 0;

        if (type === 'buy') {
            if (stock.quantity < quantity) return results.push({ ...base, item: stock.item, reason: 'insufficient_stock', available: stock.quantity });
            if (funds < total || funds - total < currencyDef.min) return results.push({ ...base, item: stock.item, reason: 'cannot_afford', cost: total, funds });
            const statResult = (0, __hordeExtractPorts__.applyPlayerStatChanges)(world, sess, { [currencyDef.id]: -total }, { showToast: false, cause: `Purchased ${stock.item}.` });
            if (!statResult.success && total > 0) return results.push({ ...base, item: stock.item, reason: 'currency_update_failed' });
            stock.quantity -= quantity;
            for (let count = 0; count < quantity; count++) sess.inventory.push(stock.item);
            results.push({ ...base, item: stock.item, success: true, unitPrice, total, balance: Number(sess.playerStats[currencyDef.id]) || 0, stock: stock.quantity });
            if(!options.silent) (0, __hordeExtractPorts__.showToast)(`Bought ${quantity} × ${stock.item} for ${total} ${rules.currencyName}`, 'success');
        } else {
            const removal = (0, __hordeExtractPorts__.planWorldInventoryRemoval)(sess.inventory, stock.item, quantity);
            if (!removal.ok) return results.push({ ...base, item: stock.item, reason: removal.reason, owned: removal.owned });
            if (stock.maxQuantity > 0 && stock.quantity + quantity > stock.maxQuantity) {
                return results.push({ ...base, item: stock.item, reason: 'merchant_stock_full' });
            }
            if (currencyDef.max > 0 && funds + total > currencyDef.max) {
                return results.push({ ...base, item: stock.item, reason: 'currency_capacity', capacity: currencyDef.max });
            }
            const inventoryBefore = (0, __hordeExtractPorts__.safeJsonClone)(sess.inventory);
            const equipmentBefore = (0, __hordeExtractPorts__.safeJsonClone)(sess.equipment || {});
            (0, __hordeExtractPorts__.applyWorldInventoryRemovalPlan)(sess, removal);
            stock.quantity += quantity;
            const statResult = (0, __hordeExtractPorts__.applyPlayerStatChanges)(world, sess, { [currencyDef.id]: total }, { showToast: false });
            if (!statResult.success && total > 0) {
                // Roll back the item side if an unexpected stat validation failure occurs.
                stock.quantity -= quantity;
                sess.inventory = inventoryBefore;
                sess.equipment = equipmentBefore;
                return results.push({ ...base, item: stock.item, reason: 'currency_update_failed' });
            }
            results.push({ ...base, item: stock.item, success: true, unitPrice, total, balance: Number(sess.playerStats[currencyDef.id]) || 0, stock: stock.quantity });
            if(!options.silent) (0, __hordeExtractPorts__.showToast)(`Sold ${quantity} × ${stock.item} for ${total} ${rules.currencyName}`, 'success');
        }
        market[stockKey] = stock;
    });
    return results;
}

// One modifier calculation for the roll preview, result and recorded total.
function worldCheckBonuses(world, sess, raw, rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world)) {
    const definitions = world.hudConfig?.stats || [];
    const statId = String(raw?.stat_id || '').trim();
    const definition = rules.modules.stats && definitions.find(stat => stat.id.toLowerCase() === statId.toLowerCase());
    const statModifier = rules.modules.stats
        ? (0, __hordeExtractPorts__.worldCheckModifier)(world, sess, definition?.id || '') : 0;
    const capability = (0, __hordeExtractPorts__.resolveWorldCheckCapability)(world, sess, raw?.capability_id);
    const capabilityModifier = capability?.appliedModifier || 0;
    const situationalModifier = Math.max(-5, Math.min(5, Math.trunc(Number(raw?.modifier) || 0)));
    let equipmentModifier = 0;
    if (rules.modules.equipment && globalThis.HordeRpgMechanics) {
        const equippedIds = new Set(Object.values(sess.equipment || {}).filter(Boolean));
        const equipped = (sess.inventory || []).filter(item => item?.equipped || equippedIds.has(item?.id));
        const bonuses = globalThis.HordeRpgMechanics.combinedModifiers(equipped);
        equipmentModifier = Number(bonuses.checks || 0)
            + Number(bonuses.stats?.[definition?.id] || bonuses.stats?.[definition?.name] || 0)
            + Number(bonuses.skills?.[capability?.id] || bonuses.skills?.[capability?.name] || 0);
    }
    return { definition, capability, statModifier, capabilityModifier, situationalModifier, equipmentModifier };
}

function performAuthoritativeChecks(world, sess, checks, options = {}) {
    const results = [];
    if (!Array.isArray(checks)) return results;
    const rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    if (!rules.modules.checks) {
        return checks.slice(0, 10).map((raw, index) => ({
            id: String(raw?.id || `check_${index + 1}`).slice(0, 80),
            label: String(raw?.label || `Check ${index + 1}`).slice(0, 120),
            success: false,
            reason: 'module_disabled',
            module: 'checks'
        }));
    }
    if (!Array.isArray(sess.checkHistory)) sess.checkHistory = [];
    const dice = (0, __hordeExtractPorts__.normalizeWorldDiceConfig)(world);
    checks.slice(0, 10).forEach((raw, index) => {
        const turn = sess.turnCount || 1;
        const label = String(raw?.label || `Check ${index + 1}`).trim().slice(0, 120);
        // Model wording and IDs may change on reroll; the mechanical slot does
        // not. Engine-authored IDs make a roll immutable for this turn/index.
        const authorizedProvidedRoll = options.allowProvidedRoll === true
            && raw?.provided_roll !== undefined && raw?.provided_roll !== null
            && Number.isFinite(Number(raw.provided_roll));
        const checkId = String(authorizedProvidedRoll && raw?.force_resolve === true && raw?.id
            ? raw.id : `check_${turn}_${index + 1}`).slice(0, 80);
        let existing = null;
        for (let historyIndex = sess.checkHistory.length - 1; historyIndex >= 0; historyIndex--) {
            const candidate = sess.checkHistory[historyIndex];
            if (candidate?.turn === turn && candidate?.id === checkId) {
                existing = candidate;
                break;
            }
        }
        if (existing) {
            const replay = { ...existing, replayed: true };
            results.push(replay);
            if (!options.silent && dice.visibility !== 'hidden') (0, __hordeExtractPorts__.showToast)(`↻ ${existing.label}: keeping ${existing.roll} → ${existing.total}`, 'info');
            return;
        }
        const { definition, capability, statModifier, capabilityModifier, situationalModifier, equipmentModifier } =
            worldCheckBonuses(world,sess,raw,rules);
        const difficulty = Math.max(2, Math.min(dice.sides + 10,
            Math.trunc(Number(raw?.difficulty) || dice.defaultDifficulty)));

        if (dice.resolution === 'player' && !authorizedProvidedRoll) {
            const pendingRequest = {
                id: checkId, label, stat_id: definition?.id || '', capability_id: capability?.id || '', modifier: situationalModifier,
                difficulty, failure_cost: isPlainObject(raw?.failure_cost)
                    ? JSON.parse(JSON.stringify(raw.failure_cost)) : null,
                on_success: isPlainObject(raw?.on_success) ? (0, __hordeExtractPorts__.safeJsonClone)(raw.on_success) : null,
                on_failure: isPlainObject(raw?.on_failure) ? (0, __hordeExtractPorts__.safeJsonClone)(raw.on_failure) : null,
                success_text: String(raw?.success_text || '').slice(0, 400),
                failure_text: String(raw?.failure_text || '').slice(0, 400),
                ...(raw?.outcome_contract === 'state_delta_v1' ? {outcome_contract:'state_delta_v1'} : {}),
                requestedTurn: turn, requestedAt: Date.now()
            };
            if (!Array.isArray(sess.pendingChecks)) sess.pendingChecks = [];
            if (!sess.pendingChecks.some(item => item.id === checkId)) sess.pendingChecks.push(pendingRequest);
            sess.pendingChecks = sess.pendingChecks.slice(0, 10);
            sess.pendingCheck = sess.pendingChecks[0] || pendingRequest;
            results.push({ id: checkId, label, statId: definition?.id || '', capabilityId: capability?.id || '', difficulty, pending: true, success: null });
            if (!options.silent) (0, __hordeExtractPorts__.showToast)(`🎲 Check requested: ${label} · roll d${dice.sides} vs ${difficulty}`, 'info');
            return;
        }

        const provided = authorizedProvidedRoll ? Number(raw.provided_roll) : NaN;
        const roll = Number.isFinite(provided)
            ? Math.max(1, Math.min(dice.sides, Math.trunc(provided)))
            : 1 + Math.floor((0, __hordeExtractPorts__.stableWorldRoll)(`${world.id}|${sess.id}|${turn}|${checkId}`) * dice.sides);
        const total = roll + statModifier + capabilityModifier + situationalModifier + equipmentModifier;
        const criticalSuccess = dice.criticals && roll === dice.sides;
        const criticalFailure = dice.criticals && roll === 1;
        const success = criticalSuccess || (!criticalFailure && total >= difficulty);
        const result = {
            id: checkId,
            label,
            statId: definition?.id || '',
            capabilityId: capability?.id || '',
            capabilityName: capability?.name || '',
            capabilitySelected: capability?.selected === true,
            roll,
            statModifier,
            capabilityModifier,
            situationalModifier,
            equipmentModifier,
            total,
            difficulty,
            success,
            narrativeOutcome: raw?.outcome_contract === 'state_delta_v1' ? ''
                : String(success ? raw?.success_text || '' : raw?.failure_text || '').slice(0, 400),
            sides: dice.sides,
            critical: criticalSuccess ? 'success' : criticalFailure ? 'failure' : ''
        };
        if (!success && isPlainObject(raw?.failure_cost)) {
            const cost = raw.failure_cost;
            const statPreview = isPlainObject(cost.stat_changes)
                ? (0, __hordeExtractPorts__.applyPlayerStatChanges)(world, sess, cost.stat_changes, { dryRun: true })
                : { success: true, rejected: [] };
            const requestedItems = (Array.isArray(cost.inventory_remove) ? cost.inventory_remove : []).slice(0, 20);
            const preview = {
                inventory: (0, __hordeExtractPorts__.safeJsonClone)(Array.isArray(sess.inventory) ? sess.inventory : []),
                equipment: (0, __hordeExtractPorts__.safeJsonClone)(sess.equipment || {})
            };
            const previewRemovedUnits = [];
            const unavailableItems = [];
            requestedItems.forEach(item => {
                const removal = (0, __hordeExtractPorts__.planWorldInventoryRemoval)(preview.inventory, item, 1);
                if (!removal.ok) unavailableItems.push(String(item));
                else previewRemovedUnits.push(...(0, __hordeExtractPorts__.applyWorldInventoryRemovalPlan)(preview, removal));
            });
            if (statPreview.rejected.length || unavailableItems.length) {
                result.failureCost = {
                    applied: false,
                    reason: statPreview.rejected.length ? 'invalid_stat_cost' : 'missing_item_cost',
                    rejectedStats: statPreview.rejected,
                    unavailableItems
                };
            } else {
                result.failureCost = { applied: true };
                if (isPlainObject(cost.stat_changes) && Object.keys(cost.stat_changes).length) {
                    result.failureCost.stats = (0, __hordeExtractPorts__.applyPlayerStatChanges)(world, sess, cost.stat_changes, {
                        cause: String(cost.cause || `Failed check: ${label}`).slice(0, 240),
                        showToast: !options.silent
                    });
                }
                sess.inventory = preview.inventory;
                sess.equipment = preview.equipment;
                result.failureCost.itemsRemoved = previewRemovedUnits;
                const time = Math.max(0, Math.min(14400, parseInt(cost.time_skip_minutes) || 0));
                if (time > 0) {
                    sess.bonusTimeMinutes = (sess.bonusTimeMinutes || 0) + time;
                    result.failureCost.timeSkipped = time;
                }
                const condition = String(cost.condition || '').trim().slice(0, 120);
                if (condition) {
                    const state = (0, __hordeExtractPorts__.normalizePlayerRulesState)(world, sess);
                    if (!state.conditions.includes(condition)) state.conditions.push(condition);
                    result.failureCost.condition = condition;
                }
            }
        }
        if (dice.visibility === 'hidden') result.hidden = true;
        sess.checkHistory.push({ ...result, turn });
        if (Array.isArray(sess.pendingChecks)) sess.pendingChecks = sess.pendingChecks.filter(item => item.id !== checkId);
        sess.pendingCheck = sess.pendingChecks?.[0] || null;
        results.push(result);
        if (!options.silent && dice.visibility !== 'hidden') {
            (0, __hordeExtractPorts__.showToast)(`${success ? '✓' : '×'} ${label}: ${roll}${total !== roll ? ` → ${total}` : ''} vs ${difficulty}`, success ? 'success' : 'info');
        }
    });
    if (sess.checkHistory.length > 100) sess.checkHistory.splice(0, sess.checkHistory.length - 100);
    return results;
}

function applyWorldCapabilityProgress(world, sess, updates) {
    const progression = (0, __hordeExtractPorts__.normalizeWorldCapabilities)(world).progression;
    const results = [];
    if (!Array.isArray(updates)) return results;
    if (!progression.enabled) return updates.slice(0, 20).map(raw => ({
        capabilityId: String(raw?.capability_id || '').slice(0, 80), success: false, reason: 'progression_disabled'
    }));
    sess.playerIdentity = isPlainObject(sess.playerIdentity) ? sess.playerIdentity : {};
    sess.playerIdentity.capabilityRanks = isPlainObject(sess.playerIdentity.capabilityRanks)
        ? sess.playerIdentity.capabilityRanks : {};
    updates.slice(0, 20).forEach(raw => {
        const capability = (0, __hordeExtractPorts__.resolveWorldCheckCapability)(world, sess, raw?.capability_id);
        if (!capability) return results.push({ capabilityId: String(raw?.capability_id || '').slice(0, 80), success: false, reason: 'unknown_capability' });
        if (!capability.selected) return results.push({ capabilityId: capability.id, success: false, reason: 'capability_not_selected' });
        const change = Math.max(-5, Math.min(5, Math.trunc(Number(raw?.change) || 0)));
        if (!change) return results.push({ capabilityId: capability.id, success: false, reason: 'zero_change' });
        const previous = capability.rank;
        const rank = Math.max(1, Math.min(10, previous + change));
        sess.playerIdentity.capabilityRanks[capability.id] = rank;
        results.push({ capabilityId: capability.id, name: capability.name, previous, rank, change: rank - previous,
            reason: String(raw?.reason || '').trim().slice(0, 240), success: rank !== previous });
    });
    return results;
}

function applyPlayerConditionUpdates(world, sess, updates) {
    const results = [];
    if (!Array.isArray(updates)) return results;
    const rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    if (!rules.modules.conditions) {
        return updates.slice(0, 50).map(raw => ({
            condition: String(raw?.condition || '').trim().slice(0, 120),
            action: raw?.action || '',
            success: false,
            reason: 'module_disabled',
            module: 'conditions'
        }));
    }
    const playerState = (0, __hordeExtractPorts__.normalizePlayerRulesState)(world, sess);
    const vitalDef = (world.hudConfig?.stats || []).find(stat => stat.id === rules.vitalStatId);
    const vitalValue = vitalDef ? Number(sess.playerStats?.[vitalDef.id] ?? vitalDef.value) : null;
    updates.slice(0, 50).forEach(raw => {
        const condition = String(raw?.condition || '').trim().slice(0, 120);
        const action = raw?.action === 'remove' ? 'remove' : raw?.action === 'add' ? 'add' : '';
        if (!condition || !action) return results.push({ condition, action, success: false, reason: 'invalid_condition_update' });
        if (action === 'remove' && condition.toLowerCase() === 'incapacitated'
            && vitalDef && Number.isFinite(vitalValue) && vitalValue <= vitalDef.min) {
            return results.push({ condition, action, success: false, reason: 'health_still_zero' });
        }
        if (action === 'add') {
            if (!playerState.conditions.some(existing => existing.toLowerCase() === condition.toLowerCase())) {
                playerState.conditions.push(condition);
            }
        } else {
            playerState.conditions = playerState.conditions.filter(existing =>
                existing.toLowerCase() !== condition.toLowerCase());
        }
        results.push({ condition, action, success: true });
    });
    return results;
}
return { rollSecureDie, normalizeWorldKernelConfig, worldReceiptRepairOutputLimit, normalizeWorldDiceConfig, normalizeWorldCapabilityEntry, parseWorldCapabilityLines, worldCapabilityLines, resolveWorldCheckCapability, normalizeWorldCapabilities, worldStatRollConfig, worldRuleProfileDescription, applyWorldRuleProfile, worldGameRulesForDisplay, normalizeWorldGameRules, normalizePlayerRulesState, worldEquipmentModifiers, worldOptionalRpgEnabled, toggleWorldOptionalRpg, effectiveWorldStatValue, applyPlayerStatChanges, planWorldInventoryRemoval, applyWorldInventoryRemovalPlan, executeCommerceTransactions, worldCheckBonuses, performAuthoritativeChecks, applyWorldCapabilityProgress, applyPlayerConditionUpdates };
}
__hordeExtractRoot__.HordeWorldRuntimeRules = { create };
})(globalThis);
