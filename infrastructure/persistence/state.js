/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_________) {
function create(__hordeExtractPorts_________) {
function repairLoadedState() {
    const loadedGlobalSettings = isPlainObject((0, __hordeExtractPorts_________.state).globalSettings) ? (0, __hordeExtractPorts_________.state).globalSettings : {};
    const migrateExpiredFalLaunchRates = Number(loadedGlobalSettings.falPricingVersion || 0) < 2
        && Number(loadedGlobalSettings.falRate480) === 0.025
        && Number(loadedGlobalSettings.falRate768) === 0.04;
    (0, __hordeExtractPorts_________.state).globalSettings = {
        defaultModel: 'deepseek/deepseek-v4-flash',
        worldAudioMuted: false,
        editFontSize: 15,
        editFontColor: '#ffffff',
        editBgColor: '#2b2b36',
        memoryThreshold: 0.35,
        memoryTopK: 8,
        localGenerationTimeoutSeconds: 300,
        embeddingBaseUrl: '',
        embeddingApiKey: '',
        localTtsBaseUrl: 'http://127.0.0.1:8000/v1',
        localTtsApiKey: '',
        falRate480: 0.05,
        falRate768: 0.08,
        falPricingVersion: 2,
        falSafetyChecker: true,
        mcpBridgeUrl: (0, __hordeExtractPorts_________.HORDE_MCP_BRIDGE_DEFAULT),
        vh2SelfHosts: {},
        localImageBaseUrl: 'http://127.0.0.1:7860/v1',
        localImagePath: '/images/generations',
        localImageApiKey: '',
        comfyUiBaseUrl: 'http://127.0.0.1:8188',
        comfyWorkflowProfiles: [],
        activeComfyWorkflowId: '',
        comfyWorkflow: {},
        comfyPromptNode: '',
        comfyPromptInput: 'text',
        comfyReferenceNode: '',
        companionAlwaysOnEnabled: false,
        companionAlwaysOnMessages: true,
        companionAlwaysOnSocial: true,
        companionAlwaysOnDailyLimit: 6,
        companionAlwaysOnMinimumMinutes: 120,
        companionAlwaysOnClientId: '',
        companionAgencyPaused: false,
        labs: window.HordeLabs ? window.HordeLabs.normalizeConfig({}) : { enabled: false, policies: { chat: 'off', worlds: 'off', humans: 'off' } },
        ...loadedGlobalSettings
    };
    if (migrateExpiredFalLaunchRates) {
        (0, __hordeExtractPorts_________.state).globalSettings.falRate480 = 0.05;
        (0, __hordeExtractPorts_________.state).globalSettings.falRate768 = 0.08;
    }
    (0, __hordeExtractPorts_________.state).globalSettings.falPricingVersion = 2;
    (0, __hordeExtractPorts_________.state).globalSettings.defaultModel = typeof (0, __hordeExtractPorts_________.state).globalSettings.defaultModel === 'string' ? (0, __hordeExtractPorts_________.state).globalSettings.defaultModel.slice(0, 500) : 'deepseek/deepseek-v4-flash';
    // Blank is meaningful here: it means "fall back to the world's own model".
    (0, __hordeExtractPorts_________.state).globalSettings.structuredModel = typeof (0, __hordeExtractPorts_________.state).globalSettings.structuredModel === 'string'
        ? (0, __hordeExtractPorts_________.state).globalSettings.structuredModel.trim().slice(0, 200) : '';
    (0, __hordeExtractPorts_________.state).globalSettings.consolidationModel = typeof (0, __hordeExtractPorts_________.state).globalSettings.consolidationModel === 'string' ? (0, __hordeExtractPorts_________.state).globalSettings.consolidationModel.slice(0, 500) : 'google/gemini-flash-1.5-8b';
    (0, __hordeExtractPorts_________.state).globalSettings.editFontSize = Math.max(10, Math.min(32, Number((0, __hordeExtractPorts_________.state).globalSettings.editFontSize) || 15));
    (0, __hordeExtractPorts_________.state).globalSettings.editFontColor = (0, __hordeExtractPorts_________.cssColor)((0, __hordeExtractPorts_________.state).globalSettings.editFontColor, '#ffffff');
    (0, __hordeExtractPorts_________.state).globalSettings.editBgColor = (0, __hordeExtractPorts_________.cssColor)((0, __hordeExtractPorts_________.state).globalSettings.editBgColor, '#2b2b36');
    (0, __hordeExtractPorts_________.state).globalSettings.memoryThreshold = Math.max(0, Math.min(1, Number((0, __hordeExtractPorts_________.state).globalSettings.memoryThreshold) || 0.35));
    (0, __hordeExtractPorts_________.state).globalSettings.memoryTopK = Math.max(1, Math.min(100, Math.round(Number((0, __hordeExtractPorts_________.state).globalSettings.memoryTopK) || 8)));
    const timeoutSeconds = Number((0, __hordeExtractPorts_________.state).globalSettings.localGenerationTimeoutSeconds);
    (0, __hordeExtractPorts_________.state).globalSettings.localGenerationTimeoutSeconds = Number.isFinite(timeoutSeconds)
        ? Math.max(0, Math.min(3600, Math.round(timeoutSeconds))) : 300;
    (0, __hordeExtractPorts_________.state).globalSettings.embeddingBaseUrl = (0, __hordeExtractPorts_________.normalizeOpenAICompatibleBase)((0, __hordeExtractPorts_________.state).globalSettings.embeddingBaseUrl);
    (0, __hordeExtractPorts_________.state).globalSettings.embeddingApiKey = String((0, __hordeExtractPorts_________.state).globalSettings.embeddingApiKey || '').slice(0, 500);
    (0, __hordeExtractPorts_________.state).globalSettings.localTtsBaseUrl = (0, __hordeExtractPorts_________.normalizeOpenAICompatibleBase)(
        (0, __hordeExtractPorts_________.state).globalSettings.localTtsBaseUrl, 'http://127.0.0.1:8000/v1');
    (0, __hordeExtractPorts_________.state).globalSettings.localTtsApiKey = String((0, __hordeExtractPorts_________.state).globalSettings.localTtsApiKey || '').slice(0, 500);
    (0, __hordeExtractPorts_________.state).globalSettings.ttsProvider = ['none', 'kokoro', 'ming', 'local'].includes((0, __hordeExtractPorts_________.state).globalSettings.ttsProvider)
        ? (0, __hordeExtractPorts_________.state).globalSettings.ttsProvider : 'kokoro';
    (0, __hordeExtractPorts_________.state).globalSettings.mingModel = ['0.5b', 'tiny'].includes((0, __hordeExtractPorts_________.state).globalSettings.mingModel)
        ? (0, __hordeExtractPorts_________.state).globalSettings.mingModel : '0.5b';
    (0, __hordeExtractPorts_________.state).globalSettings.falRate480 = Math.max(0, Math.min(100, Number((0, __hordeExtractPorts_________.state).globalSettings.falRate480) || 0.05));
    (0, __hordeExtractPorts_________.state).globalSettings.falRate768 = Math.max(0, Math.min(100, Number((0, __hordeExtractPorts_________.state).globalSettings.falRate768) || 0.08));
    (0, __hordeExtractPorts_________.state).globalSettings.falSafetyChecker = (0, __hordeExtractPorts_________.state).globalSettings.falSafetyChecker !== false;
    (0, __hordeExtractPorts_________.state).globalSettings.worldAudioMuted = (0, __hordeExtractPorts_________.state).globalSettings.worldAudioMuted === true;
    (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnEnabled = (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnEnabled === true;
    (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnMessages = (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnMessages !== false;
    (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnSocial = (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnSocial !== false;
    (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnDailyLimit = livingClamp(Math.round(Number((0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnDailyLimit) || 6), 1, 1000);
    (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnMinimumMinutes = livingClamp(Math.round(Number((0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnMinimumMinutes) || 120), 15, 1440);
    (0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnClientId = String((0, __hordeExtractPorts_________.state).globalSettings.companionAlwaysOnClientId || '').slice(0, 120);
    (0, __hordeExtractPorts_________.state).globalSettings.companionAgencyPaused = (0, __hordeExtractPorts_________.state).globalSettings.companionAgencyPaused === true;
    (0, __hordeExtractPorts_________.state).globalSettings.mcpBridgeUrl = (0, __hordeExtractPorts_________.normalizeMcpBridgeUrl)((0, __hordeExtractPorts_________.state).globalSettings.mcpBridgeUrl);
    (0, __hordeExtractPorts_________.state).globalSettings.vh2SelfHosts = Object.fromEntries(Object.entries(
        isPlainObject((0, __hordeExtractPorts_________.state).globalSettings.vh2SelfHosts) ? (0, __hordeExtractPorts_________.state).globalSettings.vh2SelfHosts : {}).slice(0, 20).flatMap(([id, host]) => {
        if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || !isPlainObject(host)) return [];
        let url = '';
        try {
            const parsed = new URL(String(host.baseUrl || '').trim());
            const local = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
            if (parsed.username || parsed.password || (!local && parsed.protocol !== 'https:') || (local && !['http:', 'https:'].includes(parsed.protocol))) return [];
            url = parsed.origin + parsed.pathname.replace(/\/+$/, '');
        } catch (_) { return []; }
        return [[id, {name:String(host.name||'Private VH2 host').slice(0,100),baseUrl:url,
            accessToken:String(host.accessToken||'').slice(0,500),createdAt:Number(host.createdAt)||0,
            detachedAt:Number(host.detachedAt)||0}]];
    }));
    (0, __hordeExtractPorts_________.state).globalSettings.localImageBaseUrl = (0, __hordeExtractPorts_________.normalizeLoopbackUrl)(
        (0, __hordeExtractPorts_________.state).globalSettings.localImageBaseUrl, 'http://127.0.0.1:7860/v1');
    (0, __hordeExtractPorts_________.state).globalSettings.localImagePath = '/' + String(
        (0, __hordeExtractPorts_________.state).globalSettings.localImagePath || 'images/generations').replace(/^\/+/, '').slice(0, 200);
    (0, __hordeExtractPorts_________.state).globalSettings.localImageApiKey = String((0, __hordeExtractPorts_________.state).globalSettings.localImageApiKey || '').slice(0, 500);
    (0, __hordeExtractPorts_________.state).globalSettings.comfyUiBaseUrl = (0, __hordeExtractPorts_________.normalizeLoopbackUrl)(
        (0, __hordeExtractPorts_________.state).globalSettings.comfyUiBaseUrl, 'http://127.0.0.1:8188');
    (0, __hordeExtractPorts_________.state).globalSettings.comfyWorkflow = isPlainObject((0, __hordeExtractPorts_________.state).globalSettings.comfyWorkflow)
        ? (0, __hordeExtractPorts_________.state).globalSettings.comfyWorkflow : {};
    ['comfyPromptNode', 'comfyPromptInput', 'comfyReferenceNode'].forEach(key => {
        (0, __hordeExtractPorts_________.state).globalSettings[key] = String((0, __hordeExtractPorts_________.state).globalSettings[key] || '').slice(0, 100);
    });
    (0, __hordeExtractPorts_________.ensureComfyWorkflowProfiles)((0, __hordeExtractPorts_________.state).globalSettings);
    if (window.HordeLabs) (0, __hordeExtractPorts_________.state).globalSettings.labs = window.HordeLabs.normalizeConfig((0, __hordeExtractPorts_________.state).globalSettings.labs);

    const loadedTheme = isPlainObject((0, __hordeExtractPorts_________.state).theme) ? (0, __hordeExtractPorts_________.state).theme : {};
    (0, __hordeExtractPorts_________.state).theme = Object.fromEntries(Object.entries((0, __hordeExtractPorts_________.THEME_DEFAULTS)).map(([key, fallback]) => {
        if (key === 'chatFontSize') return [key, Math.max(10, Math.min(40, Number(loadedTheme[key]) || fallback))];
        return [key, /^#[0-9A-Fa-f]{6}$/.test(loadedTheme[key] || '') ? loadedTheme[key] : fallback];
    }));
    // Older saves store only a flat colour palette. Preserve it when customised.
    const palette = __hordeExtractPorts_________.state.theme;
    const custom = Object.keys(palette).some(key => key !== 'chatFontSize'
        && palette[key].toLowerCase() !== __hordeExtractPorts_________.THEME_DEFAULTS[key].toLowerCase());
    palette.mode = ['system', 'light', 'dark', 'custom'].includes(loadedTheme.mode)
        ? loadedTheme.mode : custom ? 'custom' : 'dark';
    (0, __hordeExtractPorts_________.state).chats = isPlainObject((0, __hordeExtractPorts_________.state).chats) ? (0, __hordeExtractPorts_________.state).chats : {};
    (0, __hordeExtractPorts_________.state).chatContinuities = isPlainObject((0, __hordeExtractPorts_________.state).chatContinuities) ? (0, __hordeExtractPorts_________.state).chatContinuities : {};
    (0, __hordeExtractPorts_________.state).activeSessionId = isPlainObject((0, __hordeExtractPorts_________.state).activeSessionId) ? (0, __hordeExtractPorts_________.state).activeSessionId : {};
    (0, __hordeExtractPorts_________.state).worldInstances = isPlainObject((0, __hordeExtractPorts_________.state).worldInstances) ? (0, __hordeExtractPorts_________.state).worldInstances : {};
    (0, __hordeExtractPorts_________.state).videoWorlds = Array.isArray((0, __hordeExtractPorts_________.state).videoWorlds) ? (0, __hordeExtractPorts_________.state).videoWorlds.filter(isPlainObject) : [];
    (0, __hordeExtractPorts_________.state).videoWorldSessions = isPlainObject((0, __hordeExtractPorts_________.state).videoWorldSessions) ? (0, __hordeExtractPorts_________.state).videoWorldSessions : {};
    (0, __hordeExtractPorts_________.state).characters = Array.isArray((0, __hordeExtractPorts_________.state).characters) ? (0, __hordeExtractPorts_________.state).characters.filter(c => {
        try { (0, __hordeExtractPorts_________.validateCharacterData)(c); return true; } catch (err) { console.warn('Dropped invalid stored character:', err.message); return false; }
    }) : [];
    (0, __hordeExtractPorts_________.state).characters.forEach(character => {
        character.tags = character.tags || [];
        character.lorebook = character.lorebook || [];
        // Chat media/tools are creator permissions, so old characters migrate
        // conservatively to text-only instead of gaining features implicitly.
        character.chatCapabilities = (0, __hordeExtractPorts_________.normalizeChatCreatorCapabilities)(character.chatCapabilities);
        character.modelInputModalities = Array.isArray(character.modelInputModalities)
            ? [...new Set(character.modelInputModalities.map(value => String(value).toLowerCase()).filter(Boolean))]
            : ['text'];
        character.modelOutputModalities = Array.isArray(character.modelOutputModalities)
            ? [...new Set(character.modelOutputModalities.map(value => String(value).toLowerCase()).filter(Boolean))]
            : ['text'];
        character.memory = (character.memory || []).map((memory, index) => {
            const raw = typeof memory === 'string' ? { text: memory } : memory;
            if (!raw?.id || !raw?.createdAt) __hordeExtractPorts_________.chatMemoryMigrationDirty = true;
            return (0, __hordeExtractPorts_________.normalizeChatMemoryRecord)(raw, {
                id: `character_memory_${character.id}_${index}_${(0, __hordeExtractPorts_________.HordeVectorMemory).hashText(raw?.text || '')}`,
                createdAt: Number(character.createdAt) || Date.now(),
                type: 'biography', scope: 'character', characterIds: [character.id]
            });
        });
        character.chatHud = (0, __hordeExtractPorts_________.normalizeChatHudConfig)(character.chatHud);
    });
    (0, __hordeExtractPorts_________.state).personas = Array.isArray((0, __hordeExtractPorts_________.state).personas)
        ? (0, __hordeExtractPorts_________.state).personas.filter(p => isPlainObject(p) && typeof p.name === 'string').map((0, __hordeExtractPorts_________.normalizePersona))
        : [];
    (0, __hordeExtractPorts_________.state).rooms = Array.isArray((0, __hordeExtractPorts_________.state).rooms) ? (0, __hordeExtractPorts_________.state).rooms.filter(r => {
        try { (0, __hordeExtractPorts_________.validateRoomData)(r); return true; } catch (err) { console.warn('Dropped invalid stored room:', err.message); return false; }
    }) : [];
    (0, __hordeExtractPorts_________.state).rooms.forEach(room => {
        room.characterIds = room.characterIds || [];
        room.lorebook = room.lorebook || [];
    });
    (0, __hordeExtractPorts_________.repairChatMemoryState)();
    // Never silently discard authored worlds. Older releases filtered any
    // world that failed a newly tightened validator, then a later unrelated
    // save persisted the shortened array. Preserve the record, repair only the
    // minimum container shape required by the library/Studio, and surface a
    // warning instead. Import/export validation remains strict.
    (0, __hordeExtractPorts_________.worldLoadWarnings).clear();
    (0, __hordeExtractPorts_________.state).worlds = Array.isArray((0, __hordeExtractPorts_________.state).worlds) ? (0, __hordeExtractPorts_________.state).worlds.filter(isPlainObject) : [];
    (0, __hordeExtractPorts_________.state).worlds.forEach((world, index) => {
        if (typeof world.id !== 'string' || !world.id.trim()) world.id = `world_recovered_${Date.now()}_${index}`;
        if (typeof world.name !== 'string' || !world.name.trim()) world.name = `Recovered World ${index + 1}`;
        world.locations = Array.isArray(world.locations) ? world.locations.filter(isPlainObject) : [];
        world.entities = Array.isArray(world.entities) ? world.entities.filter(isPlainObject) : [];
        world.lorebook = Array.isArray(world.lorebook) ? world.lorebook.filter(isPlainObject) : [];
        globalThis.HordeWorldLore?.migrate(world);
        try { (0, __hordeExtractPorts_________.validateWorldData)(world); }
        catch (err) {
            (0, __hordeExtractPorts_________.worldLoadWarnings).set(world.id, err.message || 'This world needs repair.');
            console.warn(`Preserved stored world "${world.name}" despite validation warning:`, err.message);
        }
    });
    (0, __hordeExtractPorts_________.state).worlds.forEach(world => {
        world.hudConfig = {
            showClock: true,
            showQuests: true,
            showLedger: true,
            showInventory: true,
            timeStep: 5,
            startTimeHours: 8,
            startTimeMinutes: 0,
            showDays: false,
            enableSchedules: false,
            ...(isPlainObject(world.hudConfig) ? world.hudConfig : {})
        };
        world.hudConfig.stats = Array.isArray(world.hudConfig.stats) ? world.hudConfig.stats : [];
        (0, __hordeExtractPorts_________.normalizeWorldGameRules)(world);
        world.locations.forEach(location => { location.exits = location.exits || []; });
        world.entities.forEach(entity => {
            entity.secrets = entity.secrets || [];
            entity.schedule = entity.schedule || [];
        });
        // Legacy worlds remain byte-for-byte authored until the owner accepts
        // an upgrade. Normalizing here can turn a failed migration rollback
        // into a stored migration during a later unrelated save.
        if ((0, __hordeExtractPorts_________.worldSchemaVersion)(world) >= (0, __hordeExtractPorts_________.WORLD_SCHEMA_VERSION)) (0, __hordeExtractPorts_________.normalizeAuthoredWorld)(world);
    });
    (0, __hordeExtractPorts_________.state).systemPresets = Array.isArray((0, __hordeExtractPorts_________.state).systemPresets) ? (0, __hordeExtractPorts_________.state).systemPresets.filter(p => {
        try { (0, __hordeExtractPorts_________.requirePlainObject)(p, 'Preset'); (0, __hordeExtractPorts_________.requireSafeId)(p.id, 'Preset id'); (0, __hordeExtractPorts_________.requireString)(p.name, 'Preset name'); (0, __hordeExtractPorts_________.validatePresetData)(p.data); return true; }
        catch (err) { console.warn('Dropped invalid stored preset:', err.message); return false; }
    }) : [];
    const validPresetIds = new Set((0, __hordeExtractPorts_________.getAllPresets)().map(preset => preset.id));
    const fallbackPresetId = DEFAULT_SYSTEM_PRESETS[0]?.id || '';
    [...(0, __hordeExtractPorts_________.state).characters, ...(0, __hordeExtractPorts_________.state).worlds].forEach(config => {
        const isStarterWorld = config.id === 'world_citadel' || config.name === 'The Sunken Citadel';
        const starterNeedsPreset = isStarterWorld && !validPresetIds.has(config.activePresetId);
        if (starterNeedsPreset || (config.activePresetId && !validPresetIds.has(config.activePresetId))) {
            config.activePresetId = fallbackPresetId;
            config.presetOverrides = {};
        }
    });
}

async function loadState() {
    const started=performance.now();
    await (0, __hordeExtractPorts_________.HordeDB).init();
    await (0, __hordeExtractPorts_________.HordeDB).prefetch(['activeCompanionId', 'activePersonaId', 'activeSessionId', 'activeVideoWorldId', 'activeWorldId', 'apiKey', 'bedrockApiKey', 'characters', 'chatContinuities', 'chats', 'companionThreads', 'companionTimelines', 'companions', 'customApiKey', 'customHeaders', 'evolinkApiKey', 'falApiKey', 'globalSettings', 'gptprotoApiKey', 'hotapiApiKey', 'labsDiagnostics', 'nanogptApiKey', 'nvidiaApiKey', 'personas', 'regexScripts', 'rooms', 'systemPresets', 'theme', 'videoWorldSessions', 'videoWorlds', 'wavespeedApiKey', 'worldInstanceIndex', 'worldInstances', 'worldMediaAssets', 'worldRecoverySnapshots', 'worlds']);
    window.__hordeStartup={storageMs:performance.now()-started};
    // Shipped worlds are authored against the same schema users migrate to.
    // Do this at startup (after the whole script has initialized) rather than
    // baking a second, divergent compatibility format into starter content.
    (0, __hordeExtractPorts_________.STARTER_WORLDS).forEach((world, index) => {
        (0, __hordeExtractPorts_________.STARTER_WORLDS)[index] = (0, __hordeExtractPorts_________.upgradeBundledWorldDefinition)(world);
    });
    if (Array.isArray(globalThis.HORDE_INCLUDED_WORLDS)) {
        globalThis.HORDE_INCLUDED_WORLDS = globalThis.HORDE_INCLUDED_WORLDS
            .map((0, __hordeExtractPorts_________.upgradeBundledWorldDefinition));
    }
    let repairedCompanionIds = false;
    
    // Migration check
    const hasOldData = localStorage.getItem('horde_characters');
    if (hasOldData) {
        console.log('Migrating from localStorage to IndexedDB...');
        (0, __hordeExtractPorts_________.state).apiKey = localStorage.getItem('horde_api_key') || '';
        if ((0, __hordeExtractPorts_________.state).apiKey) sessionStorage.setItem('horde_api_key', (0, __hordeExtractPorts_________.state).apiKey);
        (0, __hordeExtractPorts_________.state).gptprotoApiKey = sessionStorage.getItem('horde_gptproto_api_key') || '';
        (0, __hordeExtractPorts_________.state).evolinkApiKey = sessionStorage.getItem('horde_evolink_api_key') || '';
        (0, __hordeExtractPorts_________.state).wavespeedApiKey = sessionStorage.getItem('horde_wavespeed_api_key') || '';
        (0, __hordeExtractPorts_________.state).falApiKey = sessionStorage.getItem('horde_fal_api_key') || '';
        (0, __hordeExtractPorts_________.state).hotapiApiKey = sessionStorage.getItem('horde_hotapi_api_key') || '';
        (0, __hordeExtractPorts_________.state).nanogptApiKey = sessionStorage.getItem('horde_nanogpt_api_key') || '';
        (0, __hordeExtractPorts_________.state).nvidiaApiKey = sessionStorage.getItem('horde_nvidia_api_key') || '';
        (0, __hordeExtractPorts_________.state).bedrockApiKey = sessionStorage.getItem('horde_bedrock_api_key') || '';
        (0, __hordeExtractPorts_________.state).hordeApiKey = sessionStorage.getItem('horde_horde_api_key') || '';
        (0, __hordeExtractPorts_________.state).customApiKey = sessionStorage.getItem('horde_custom_api_key') || '';
        (0, __hordeExtractPorts_________.state).customHeaders = sessionStorage.getItem('horde_custom_headers') || '';
        let oldSettings = {};
        try { oldSettings = JSON.parse(localStorage.getItem('horde_global_settings')) || {}; }
        catch (err) { console.warn('Ignoring corrupt legacy settings:', err); }
        (0, __hordeExtractPorts_________.state).globalSettings.defaultModel = oldSettings.defaultModel || (0, __hordeExtractPorts_________.state).globalSettings.defaultModel;
        if (oldSettings.userPersona) {
            (0, __hordeExtractPorts_________.state).personas.push({ id: 'persona_' + Date.now(), name: 'My Persona', text: oldSettings.userPersona });
            (0, __hordeExtractPorts_________.state).activePersonaId = (0, __hordeExtractPorts_________.state).personas[0].id;
        }
        
        try { (0, __hordeExtractPorts_________.state).characters = JSON.parse(localStorage.getItem('horde_characters')) || []; }
        catch (err) { console.warn('Ignoring corrupt legacy characters:', err); (0, __hordeExtractPorts_________.state).characters = []; }
        try { (0, __hordeExtractPorts_________.state).chats = JSON.parse(localStorage.getItem('horde_chats')) || {}; }
        catch (err) { console.warn('Ignoring corrupt legacy chats:', err); (0, __hordeExtractPorts_________.state).chats = {}; }
        
        // Never run a full-state save from the legacy migration path. At this
        // point Worlds and the other modern IndexedDB records have not been
        // loaded yet, so saveState() would replace them with the empty startup
        // defaults. Only migrate records that do not already exist, then enter
        // the normal loader after removing the legacy marker.
        const migratedRecords = {};
        const storedCharacters = await (0, __hordeExtractPorts_________.HordeDB).get('characters');
        const storedChats = await (0, __hordeExtractPorts_________.HordeDB).get('chats');
        const storedGlobalSettings = await (0, __hordeExtractPorts_________.HordeDB).get('globalSettings');
        const storedPersonas = await (0, __hordeExtractPorts_________.HordeDB).get('personas');
        if (!Array.isArray(storedCharacters) || storedCharacters.length === 0) migratedRecords.characters = (0, __hordeExtractPorts_________.state).characters;
        if (!storedChats || Object.keys(storedChats).length === 0) migratedRecords.chats = (0, __hordeExtractPorts_________.state).chats;
        if (!isPlainObject(storedGlobalSettings)) migratedRecords.globalSettings = (0, __hordeExtractPorts_________.state).globalSettings;
        if ((!Array.isArray(storedPersonas) || storedPersonas.length === 0) && (0, __hordeExtractPorts_________.state).personas.length) {
            migratedRecords.personas = (0, __hordeExtractPorts_________.state).personas;
            migratedRecords.activePersonaId = (0, __hordeExtractPorts_________.state).activePersonaId;
        }
        if (Object.keys(migratedRecords).length) await (0, __hordeExtractPorts_________.HordeDB).setMultiple(migratedRecords);
        
        // Clean up localStorage to free quota
        localStorage.removeItem('horde_api_key');
        localStorage.removeItem('horde_global_settings');
        localStorage.removeItem('horde_characters');
        localStorage.removeItem('horde_chats');
        console.log('Migration complete.');
        // Re-enter through the normal IndexedDB path. This is intentionally a
        // return: continuing with the startup defaults would make this tab look
        // reset until its next refresh even though the records survived.
        return (0, __hordeExtractPorts_________.loadState)();
    } else {
        const legacyStoredApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('apiKey') || '';
        const storedGPTProtoApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('gptprotoApiKey') || '';
        const storedEvolinkApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('evolinkApiKey') || '';
        const storedWaveSpeedApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('wavespeedApiKey') || '';
        const storedFalApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('falApiKey') || '';
        const storedHotApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('hotapiApiKey') || '';
        const storedNanoGPTApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('nanogptApiKey') || '';
        const storedNvidiaApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('nvidiaApiKey') || '';
        const storedBedrockApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('bedrockApiKey') || '';
        const storedCustomApiKey = await (0, __hordeExtractPorts_________.HordeDB).get('customApiKey') || '';
        const storedCustomHeaders = await (0, __hordeExtractPorts_________.HordeDB).get('customHeaders') || '';
        (0, __hordeExtractPorts_________.state).apiKey = sessionStorage.getItem('horde_api_key') || legacyStoredApiKey;
        if ((0, __hordeExtractPorts_________.state).apiKey) sessionStorage.setItem('horde_api_key', (0, __hordeExtractPorts_________.state).apiKey);
        (0, __hordeExtractPorts_________.state).gptprotoApiKey = sessionStorage.getItem('horde_gptproto_api_key') || storedGPTProtoApiKey;
        if ((0, __hordeExtractPorts_________.state).gptprotoApiKey) sessionStorage.setItem('horde_gptproto_api_key', (0, __hordeExtractPorts_________.state).gptprotoApiKey);
        (0, __hordeExtractPorts_________.state).evolinkApiKey = sessionStorage.getItem('horde_evolink_api_key') || storedEvolinkApiKey;
        if ((0, __hordeExtractPorts_________.state).evolinkApiKey) sessionStorage.setItem('horde_evolink_api_key', (0, __hordeExtractPorts_________.state).evolinkApiKey);
        (0, __hordeExtractPorts_________.state).wavespeedApiKey = sessionStorage.getItem('horde_wavespeed_api_key') || storedWaveSpeedApiKey;
        if ((0, __hordeExtractPorts_________.state).wavespeedApiKey) sessionStorage.setItem('horde_wavespeed_api_key', (0, __hordeExtractPorts_________.state).wavespeedApiKey);
        (0, __hordeExtractPorts_________.state).falApiKey = sessionStorage.getItem('horde_fal_api_key') || storedFalApiKey;
        if ((0, __hordeExtractPorts_________.state).falApiKey) sessionStorage.setItem('horde_fal_api_key', (0, __hordeExtractPorts_________.state).falApiKey);
        (0, __hordeExtractPorts_________.state).hotapiApiKey = sessionStorage.getItem('horde_hotapi_api_key') || storedHotApiKey;
        if ((0, __hordeExtractPorts_________.state).hotapiApiKey) sessionStorage.setItem('horde_hotapi_api_key', (0, __hordeExtractPorts_________.state).hotapiApiKey);
        (0, __hordeExtractPorts_________.state).nanogptApiKey = sessionStorage.getItem('horde_nanogpt_api_key') || storedNanoGPTApiKey;
        if ((0, __hordeExtractPorts_________.state).nanogptApiKey) sessionStorage.setItem('horde_nanogpt_api_key', (0, __hordeExtractPorts_________.state).nanogptApiKey);
        (0, __hordeExtractPorts_________.state).nvidiaApiKey = sessionStorage.getItem('horde_nvidia_api_key') || storedNvidiaApiKey;
        if ((0, __hordeExtractPorts_________.state).nvidiaApiKey) sessionStorage.setItem('horde_nvidia_api_key', (0, __hordeExtractPorts_________.state).nvidiaApiKey);
        (0, __hordeExtractPorts_________.state).bedrockApiKey = sessionStorage.getItem('horde_bedrock_api_key') || storedBedrockApiKey;
        (0, __hordeExtractPorts_________.state).hordeApiKey = sessionStorage.getItem('horde_horde_api_key') || '';
        if ((0, __hordeExtractPorts_________.state).bedrockApiKey) sessionStorage.setItem('horde_bedrock_api_key', (0, __hordeExtractPorts_________.state).bedrockApiKey);
        (0, __hordeExtractPorts_________.state).customApiKey = sessionStorage.getItem('horde_custom_api_key') || storedCustomApiKey;
        if ((0, __hordeExtractPorts_________.state).customApiKey) sessionStorage.setItem('horde_custom_api_key', (0, __hordeExtractPorts_________.state).customApiKey);
        (0, __hordeExtractPorts_________.state).customHeaders = sessionStorage.getItem('horde_custom_headers') || storedCustomHeaders;
        if ((0, __hordeExtractPorts_________.state).customHeaders) sessionStorage.setItem('horde_custom_headers', (0, __hordeExtractPorts_________.state).customHeaders);
        const storedGlobalSettings = await (0, __hordeExtractPorts_________.HordeDB).get('globalSettings');
        const mirroredGlobalSettings = (0, __hordeExtractPorts_________.readGlobalSettingsMirror)();
        const storedSettingsTime = Number(storedGlobalSettings?.settingsSavedAt) || 0;
        const mirroredSettingsTime = Number(mirroredGlobalSettings?.settingsSavedAt) || 0;
        if (isPlainObject(storedGlobalSettings)) {
            (0, __hordeExtractPorts_________.state).globalSettings = storedSettingsTime >= mirroredSettingsTime
                ? storedGlobalSettings
                : { ...storedGlobalSettings, ...mirroredGlobalSettings };
        } else if (mirroredGlobalSettings) {
            (0, __hordeExtractPorts_________.state).globalSettings = { ...(0, __hordeExtractPorts_________.state).globalSettings, ...mirroredGlobalSettings };
            console.warn('Recovered Settings from the local fallback snapshot.');
        }
        (0, __hordeExtractPorts_________.state).labsDiagnostics = await (0, __hordeExtractPorts_________.HordeDB).get('labsDiagnostics') || [];
        if ((0, __hordeExtractPorts_________.state).globalSettings.memoryThreshold === undefined) (0, __hordeExtractPorts_________.state).globalSettings.memoryThreshold = 0.35;
        if ((0, __hordeExtractPorts_________.state).globalSettings.memoryTopK === undefined) (0, __hordeExtractPorts_________.state).globalSettings.memoryTopK = 8;
        // Remember-key opt-in: default ON for users who already had a stored key
        // (preserves their existing behavior), OFF for everyone else.
        if ((0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey === undefined) (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey = !!legacyStoredApiKey;
        if ((0, __hordeExtractPorts_________.state).globalSettings.slopStripper === undefined) (0, __hordeExtractPorts_________.state).globalSettings.slopStripper = false;
        if ((0, __hordeExtractPorts_________.state).globalSettings.immersionMode === undefined) (0, __hordeExtractPorts_________.state).globalSettings.immersionMode = true;
        // API provider defaults (cloud unless the user opted into local)
        if ((0, __hordeExtractPorts_________.state).globalSettings.apiProvider === undefined) (0, __hordeExtractPorts_________.state).globalSettings.apiProvider = 'openrouter';
        if ((0, __hordeExtractPorts_________.state).globalSettings.bedrockRegion === undefined) (0, __hordeExtractPorts_________.state).globalSettings.bedrockRegion = 'us-east-1';
        if ((0, __hordeExtractPorts_________.state).globalSettings.bedrockBaseUrl === undefined) (0, __hordeExtractPorts_________.state).globalSettings.bedrockBaseUrl = '';
        if ((0, __hordeExtractPorts_________.state).globalSettings.customProviderName === undefined) (0, __hordeExtractPorts_________.state).globalSettings.customProviderName = 'Custom API';
        if ((0, __hordeExtractPorts_________.state).globalSettings.customBaseUrl === undefined) (0, __hordeExtractPorts_________.state).globalSettings.customBaseUrl = '';
        if ((0, __hordeExtractPorts_________.state).globalSettings.evolinkBaseUrl === undefined) (0, __hordeExtractPorts_________.state).globalSettings.evolinkBaseUrl = 'https://api.evolink.ai/v1';
        if ((0, __hordeExtractPorts_________.state).globalSettings.wavespeedBaseUrl === undefined) (0, __hordeExtractPorts_________.state).globalSettings.wavespeedBaseUrl = 'https://api.wavespeed.ai/api/v3';
        if ((0, __hordeExtractPorts_________.state).globalSettings.falRate480 === undefined) (0, __hordeExtractPorts_________.state).globalSettings.falRate480 = 0.05;
        if ((0, __hordeExtractPorts_________.state).globalSettings.falRate768 === undefined) (0, __hordeExtractPorts_________.state).globalSettings.falRate768 = 0.08;
        if ((0, __hordeExtractPorts_________.state).globalSettings.localBaseUrl === undefined) (0, __hordeExtractPorts_________.state).globalSettings.localBaseUrl = '';
        if ((0, __hordeExtractPorts_________.state).globalSettings.localApiKey === undefined) (0, __hordeExtractPorts_________.state).globalSettings.localApiKey = '';
        if ((0, __hordeExtractPorts_________.state).globalSettings.localGenerationTimeoutSeconds === undefined) (0, __hordeExtractPorts_________.state).globalSettings.localGenerationTimeoutSeconds = 300;
        if ((0, __hordeExtractPorts_________.state).globalSettings.embeddingBaseUrl === undefined) (0, __hordeExtractPorts_________.state).globalSettings.embeddingBaseUrl = '';
        if ((0, __hordeExtractPorts_________.state).globalSettings.embeddingApiKey === undefined) (0, __hordeExtractPorts_________.state).globalSettings.embeddingApiKey = '';
        if ((0, __hordeExtractPorts_________.state).globalSettings.localTtsBaseUrl === undefined) (0, __hordeExtractPorts_________.state).globalSettings.localTtsBaseUrl = 'http://127.0.0.1:8000/v1';
        if ((0, __hordeExtractPorts_________.state).globalSettings.localTtsApiKey === undefined) (0, __hordeExtractPorts_________.state).globalSettings.localTtsApiKey = '';
        if ((0, __hordeExtractPorts_________.state).globalSettings.embeddingModel === undefined) (0, __hordeExtractPorts_________.state).globalSettings.embeddingModel = '';
        (0, __hordeExtractPorts_________.state).characters = await (0, __hordeExtractPorts_________.HordeDB).get('characters') || [];
        (0, __hordeExtractPorts_________.state).chats = await (0, __hordeExtractPorts_________.HordeDB).get('chats') || {};
        (0, __hordeExtractPorts_________.state).chatContinuities = await (0, __hordeExtractPorts_________.HordeDB).get('chatContinuities') || {};
        (0, __hordeExtractPorts_________.state).activeSessionId = await (0, __hordeExtractPorts_________.HordeDB).get('activeSessionId') || {};
        (0, __hordeExtractPorts_________.state).personas = await (0, __hordeExtractPorts_________.HordeDB).get('personas') || [];
        (0, __hordeExtractPorts_________.state).activePersonaId = await (0, __hordeExtractPorts_________.HordeDB).get('activePersonaId') || null;
        (0, __hordeExtractPorts_________.state).rooms = await (0, __hordeExtractPorts_________.HordeDB).get('rooms') || [];
        (0, __hordeExtractPorts_________.state).theme = await (0, __hordeExtractPorts_________.HordeDB).get('theme') || (0, __hordeExtractPorts_________.state).theme;
        (0, __hordeExtractPorts_________.state).activeWorldId = await (0, __hordeExtractPorts_________.HordeDB).get('activeWorldId') || null;

        (0, __hordeExtractPorts_________.repairLoadedState)();
        (0, __hordeExtractPorts_________.state).systemPresets = await (0, __hordeExtractPorts_________.HordeDB).get('systemPresets') || [];
        (0, __hordeExtractPorts_________.state).regexScripts = await (0, __hordeExtractPorts_________.HordeDB).get('regexScripts') || [];
        (0, __hordeExtractPorts_________.state).worlds = await (0, __hordeExtractPorts_________.HordeDB).get('worlds') || [];
        // Check the library before installing starter content. This flag is never exported.
        const library = (0, __hordeExtractPorts_________.state);
        library.firstVisit = !storedGlobalSettings && !mirroredGlobalSettings &&
            !library.characters.length && !library.worlds.length && !Object.keys(library.chats).length;
        __hordeExtractPorts_________.lastPersistedWorldManifests = (0, __hordeExtractPorts_________.safeJsonClone)((0, __hordeExtractPorts_________.state).worlds);
        (0, __hordeExtractPorts_________.state).worldRecoverySnapshots = await (0, __hordeExtractPorts_________.HordeDB).get('worldRecoverySnapshots') || {};
        if (!isPlainObject((0, __hordeExtractPorts_________.state).worldRecoverySnapshots)) (0, __hordeExtractPorts_________.state).worldRecoverySnapshots = {};
        const storedWorldMedia = await (0, __hordeExtractPorts_________.HordeDB).get('worldMediaAssets') || {};
        (0, __hordeExtractPorts_________.state).worlds.forEach(world => {
            const separateAssets = Array.isArray(storedWorldMedia[world.id]) ? storedWorldMedia[world.id] : null;
            if (separateAssets) world.mediaAssets = separateAssets;
            else if ((world.mediaAssets || []).length) __hordeExtractPorts_________.worldMediaDirty = true; // migrate early embedded builds
        });
        (0, __hordeExtractPorts_________.state).worldInstances = await (0, __hordeExtractPorts_________.loadPersistedWorldInstances)();
        (0, __hordeExtractPorts_________.state).activeWorldId = await (0, __hordeExtractPorts_________.HordeDB).get('activeWorldId') || null;
        (0, __hordeExtractPorts_________.state).videoWorlds = await (0, __hordeExtractPorts_________.HordeDB).get('videoWorlds') || [];
        (0, __hordeExtractPorts_________.state).videoWorldSessions = await (0, __hordeExtractPorts_________.HordeDB).get('videoWorldSessions') || {};
        (0, __hordeExtractPorts_________.state).activeVideoWorldId = await (0, __hordeExtractPorts_________.HordeDB).get('activeVideoWorldId') || null;
        repairedCompanionIds = await (0, __hordeExtractPorts_________.loadCompanionsState)();
        
        // --- MIGRATION: Convert chats to sessions if needed ---
        let migrated = false;
        const { chats, activeSessionId } = __hordeExtractPorts_________.state;
        Object.keys(chats).forEach(id => {
            // Older saves could wrap a list of sessions in a single session.
            for (let i = 0; i < 5; i++) {
                const sessions = chats[id];
                const nested = sessions?.[0]?.messages;
                if (!Array.isArray(sessions) || sessions.length !== 1 ||
                    !Array.isArray(nested) || !nested.length ||
                    !nested.every(entry => entry?.id && !entry.role && Array.isArray(entry.messages))) break;
                chats[id] = nested;
                migrated = true;
            }

            // Preserve session IDs and memory links when reloading normal chats.
            const messages = chats[id];
            if (Array.isArray(messages) && (!messages.length || messages[0]?.role)) {
                chats[id] = [{
                    id: 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                    name: 'Default Session',
                    messages: messages
                }];
                activeSessionId[id] = chats[id][0].id;
                migrated = true;
            }
        });
        if (migrated) await (0, __hordeExtractPorts_________.saveState)();

        // Secondary migration check: if they have globalSettings.userPersona from old IndexedDB before this update
        if ((0, __hordeExtractPorts_________.state).globalSettings.userPersona) {
            (0, __hordeExtractPorts_________.state).personas.push({ id: 'persona_' + Date.now(), name: 'My Persona', text: (0, __hordeExtractPorts_________.state).globalSettings.userPersona });
            (0, __hordeExtractPorts_________.state).activePersonaId = (0, __hordeExtractPorts_________.state).personas[0].id;
            delete (0, __hordeExtractPorts_________.state).globalSettings.userPersona;
            await (0, __hordeExtractPorts_________.saveState)();
        }
    }

    // Apply the same shape checks after both IndexedDB loading and legacy migration.
    (0, __hordeExtractPorts_________.repairLoadedState)();
    if ((0, __hordeExtractPorts_________.chatMemoryMigrationDirty)) {
        await (0, __hordeExtractPorts_________.saveState)();
        __hordeExtractPorts_________.chatMemoryMigrationDirty = false;
    }
    
    // Duplicate IDs from the old "New Virtual Human" template caused two
    // cards to share timelines and made deleting either card remove both.
    // Persist the one-time repair only after the rest of state is loaded.
    if (repairedCompanionIds) await (0, __hordeExtractPorts_________.saveState)();

    if ((0, __hordeExtractPorts_________.state).characters.length === 0) {
        (0, __hordeExtractPorts_________.state).characters = JSON.parse(JSON.stringify((0, __hordeExtractPorts_________.STARTER_CHARACTERS)));
        await (0, __hordeExtractPorts_________.saveState)();
    }
    if ((0, __hordeExtractPorts_________.state).worlds.length === 0) {
        (0, __hordeExtractPorts_________.state).worlds = JSON.parse(JSON.stringify((0, __hordeExtractPorts_________.STARTER_WORLDS)));
        (0, __hordeExtractPorts_________.state).globalSettings.seededWorldIds = (0, __hordeExtractPorts_________.STARTER_WORLDS).map(w => w.id);
        await (0, __hordeExtractPorts_________.saveState)();
    } else {
        // Offer each starter world to existing installs exactly once. Installs
        // from before this flag existed treat their current worlds as already
        // offered, so a deleted starter never resurrects.
    const seeded = Array.isArray((0, __hordeExtractPorts_________.state).globalSettings.seededWorldIds)
            ? (0, __hordeExtractPorts_________.state).globalSettings.seededWorldIds
            : (0, __hordeExtractPorts_________.state).worlds.map(w => w.id);
        const fresh = (0, __hordeExtractPorts_________.STARTER_WORLDS).filter(starter =>
            !seeded.includes(starter.id) && !(0, __hordeExtractPorts_________.state).worlds.some(w => w.id === starter.id));
        if (fresh.length || !Array.isArray((0, __hordeExtractPorts_________.state).globalSettings.seededWorldIds)) {
            (0, __hordeExtractPorts_________.state).worlds.push(...JSON.parse(JSON.stringify(fresh)));
            (0, __hordeExtractPorts_________.state).globalSettings.seededWorldIds = [...new Set([...seeded, ...(0, __hordeExtractPorts_________.STARTER_WORLDS).map(w => w.id)])];
            await (0, __hordeExtractPorts_________.saveState)();
        }
    }

    // Early bundled Worlds accidentally pinned an OpenRouter model. That made
    // selecting GPTProto, NanoGPT, NIM, Bedrock, Custom API or local text fail
    // because the chosen provider received somebody else's model ID. Migrate
    // only the exact shipped values once; authored/custom model choices remain
    // untouched. A blank model is deliberate inheritance of the global model.
    if ((0, __hordeExtractPorts_________.migrateStarterModelInheritance)((0, __hordeExtractPorts_________.state).characters, (0, __hordeExtractPorts_________.state).worlds, (0, __hordeExtractPorts_________.state).globalSettings)) {
        await (0, __hordeExtractPorts_________.saveState)();
    }

    // Optional showcase worlds are shipped separately from STARTER_WORLDS so
    // their embedded artwork does not bloat the gameplay source or get cloned
    // on every ordinary state repair. Offer each bundle exactly once. The
    // receipt deliberately survives deletion: a user who removes a showcase
    // world has made a choice and should not have it resurrect on next launch.
    {
        const included = Array.isArray(globalThis.HORDE_INCLUDED_WORLDS)
            ? globalThis.HORDE_INCLUDED_WORLDS
            : [];
        const offered = Array.isArray((0, __hordeExtractPorts_________.state).globalSettings.includedWorldReceipts)
            ? (0, __hordeExtractPorts_________.state).globalSettings.includedWorldReceipts
            : [];
        let changed = !Array.isArray((0, __hordeExtractPorts_________.state).globalSettings.includedWorldReceipts);
        for (const candidate of included) {
            const bundleId = String(candidate?.bundledId || '').trim();
            if (!bundleId || offered.includes(bundleId)) continue;
            try {
                const installed = (0, __hordeExtractPorts_________.state).worlds.find(world => world?.id === candidate.id);
                // v1 accidentally stored cast standing on each NPC instead of
                // the canonical society graph. This targeted upgrade adds only
                // the missing relationships, preserving every authored/player
                // edit elsewhere in the bundled world.
                if (['policy-panic-v1', 'policy-panic-v2', 'policy-panic-v3'].includes(installed?.bundledId)
                    && bundleId === 'policy-panic-v4') {
                    if (!Array.isArray(installed.relationships)) {
                        installed.relationships = (0, __hordeExtractPorts_________.safeJsonClone)(candidate.relationships || []);
                    }
                    // New visual metadata is additive. Fill only missing NPC
                    // dialogue colours so creator customisations always win.
                    (candidate.entities || []).forEach(candidateEntity => {
                        const target = (installed.entities || []).find(entity => entity.id === candidateEntity.id);
                        const candidateColor = candidateEntity.visuals?.dialogueColor;
                        if (!target || target.visuals?.dialogueColor || !candidateColor) return;
                        target.visuals = isPlainObject(target.visuals) ? target.visuals : {};
                        target.visuals.dialogueColor = candidateColor;
                    });
                    installed.hudConfig = installed.hudConfig || {};
                    installed.hudConfig.startTimeHours = 8;
                    installed.hudConfig.startTimeMinutes = 57;
                    installed.hudConfig.startWeekday = 'Monday';
                    // Repair only the opening scene of an existing timeline.
                    // Later play is never rewritten by a bundled-world update.
                    const timelines = (0, __hordeExtractPorts_________.state).worldInstances?.[installed.id]?.sessions || [];
                    timelines.filter(timeline => (timeline.history || []).length <= 4
                        && timeline.playerLocation === 'loc_reception').forEach(timeline => {
                        const opening = (timeline.history || []).filter(entry => entry.role === 'dm')
                            .map(entry => entry.text || '').join('\n\n');
                        if (opening) (0, __hordeExtractPorts_________.applyNarratedPresence)(installed, timeline, opening);
                    });
                    installed.bundledId = bundleId;
                } else if (!(0, __hordeExtractPorts_________.state).worlds.some(world => world?.bundledId === bundleId || world?.id === candidate.id)) {
                    const world = (0, __hordeExtractPorts_________.validateWorldData)(candidate, `Included world ${bundleId}`);
                    world.locations.forEach((location, index) => {
                        if (!location.id) location.id = `loc_included_${Date.now()}_${index}`;
                        location.exits = Array.isArray(location.exits) ? location.exits : [];
                    });
                    world.entities = Array.isArray(world.entities) ? world.entities : [];
                    world.lorebook = Array.isArray(world.lorebook) ? world.lorebook : [];
                    (0, __hordeExtractPorts_________.normalizeAuthoredWorld)(world);
                    (0, __hordeExtractPorts_________.state).worlds.push(world);
                    __hordeExtractPorts_________.worldMediaDirty = true;
                }
                offered.push(bundleId);
                changed = true;
            } catch (error) {
                console.error(`Could not install included world ${bundleId}:`, error);
            }
        }
        if (changed) {
            (0, __hordeExtractPorts_________.state).globalSettings.includedWorldReceipts = [...new Set(offered)];
            // The one-time opening-scene repair above can touch an inactive
            // timeline; ordinary saves deliberately omit those large shards.
            await (0, __hordeExtractPorts_________.saveState)({ allWorldInstances: true });
        }
    }

    // Starter locations gained containment metadata (parentLocationId) after
    // some installs had already seeded; graft the missing fields onto stored
    // copies so "step outside" resolves there too. Authored values always win.
    {
        let backfilled = false;
        const backfillStarterAgendas = (0, __hordeExtractPorts_________.state).globalSettings.starterAgendaBackfillV1 !== true;
        for (const starter of (0, __hordeExtractPorts_________.STARTER_WORLDS)) {
            const installed = (0, __hordeExtractPorts_________.state).worlds.find(w => w.id === starter.id);
            if (!installed || !Array.isArray(installed.locations)) continue;
            for (const starterLoc of starter.locations || []) {
                if (!starterLoc.parentLocationId) continue;
                const stored = installed.locations.find(l => l && l.id === starterLoc.id);
                if (stored && !stored.parentLocationId) {
                    stored.parentLocationId = starterLoc.parentLocationId;
                    backfilled = true;
                }
            }
            if (backfillStarterAgendas && Array.isArray(installed.entities)) {
                for (const starterEntity of starter.entities || []) {
                    if (!starterEntity.goal) continue;
                    const storedEntity = installed.entities.find(entity => entity?.id === starterEntity.id);
                    if (!storedEntity || storedEntity.goal) continue;
                    storedEntity.goal = starterEntity.goal;
                    storedEntity.goalAutonomy = starterEntity.goalAutonomy || 'medium';
                    if (Array.isArray(starterEntity.goalSteps)) {
                        storedEntity.goalSteps = (0, __hordeExtractPorts_________.safeJsonClone)(starterEntity.goalSteps);
                    }
                    backfilled = true;
                }
            }
        }
        if (backfillStarterAgendas) {
            (0, __hordeExtractPorts_________.state).globalSettings.starterAgendaBackfillV1 = true;
            backfilled = true;
        }

        // Authored beats (goalSteps) arrived after the agenda backfill above had
        // already run, and that pass skips any entity that already has a goal —
        // so those installs hold agendas with no beats and would keep emitting
        // the vague "made progress" line. Graft the missing beats once.
        if ((0, __hordeExtractPorts_________.state).globalSettings.starterAgendaStepsBackfillV1 !== true) {
            for (const starter of (0, __hordeExtractPorts_________.STARTER_WORLDS)) {
                const installed = (0, __hordeExtractPorts_________.state).worlds.find(w => w.id === starter.id);
                if (!installed || !Array.isArray(installed.entities)) continue;
                for (const starterEntity of starter.entities || []) {
                    if (!Array.isArray(starterEntity.goalSteps) || !starterEntity.goalSteps.length) continue;
                    const storedEntity = installed.entities.find(entity => entity?.id === starterEntity.id);
                    if (!storedEntity || storedEntity.goal !== starterEntity.goal) continue;
                    if (Array.isArray(storedEntity.goalSteps) && storedEntity.goalSteps.length) continue;
                    storedEntity.goalSteps = (0, __hordeExtractPorts_________.safeJsonClone)(starterEntity.goalSteps);
                    backfilled = true;
                }
            }
            (0, __hordeExtractPorts_________.state).globalSettings.starterAgendaStepsBackfillV1 = true;
            backfilled = true;
        }

        // Follow-up agendas (goalPool) arrived later still; graft them onto
        // stored starter entities that have none, so lives keep unfolding after
        // a first goal resolves in already-seeded installs.
        if ((0, __hordeExtractPorts_________.state).globalSettings.starterGoalPoolBackfillV1 !== true) {
            for (const starter of (0, __hordeExtractPorts_________.STARTER_WORLDS)) {
                const installed = (0, __hordeExtractPorts_________.state).worlds.find(w => w.id === starter.id);
                if (!installed || !Array.isArray(installed.entities)) continue;
                for (const starterEntity of starter.entities || []) {
                    if (!Array.isArray(starterEntity.goalPool) || !starterEntity.goalPool.length) continue;
                    const storedEntity = installed.entities.find(entity => entity?.id === starterEntity.id);
                    if (!storedEntity || (Array.isArray(storedEntity.goalPool) && storedEntity.goalPool.length)) continue;
                    storedEntity.goalPool = (0, __hordeExtractPorts_________.safeJsonClone)(starterEntity.goalPool);
                    backfilled = true;
                }
            }
            (0, __hordeExtractPorts_________.state).globalSettings.starterGoalPoolBackfillV1 = true;
            backfilled = true;
        }
        if (backfilled) await (0, __hordeExtractPorts_________.saveState)();
    }

    // Built-in worlds are part of the product, so they should never ask the
    // user to run the legacy upgrader. Upgrade installed copies additively and
    // atomically; authored/custom worlds remain opt-in through World Audit.
    {
        const bundledIds = new Set([
            ...(0, __hordeExtractPorts_________.STARTER_WORLDS).map(world => world.id),
            ...(globalThis.HORDE_INCLUDED_WORLDS || []).map(world => world.id)
        ].filter(Boolean));
        let changed = false;
        (0, __hordeExtractPorts_________.state).worlds = (0, __hordeExtractPorts_________.state).worlds.map(world => {
            if (!bundledIds.has(world.id) || (0, __hordeExtractPorts_________.worldSchemaVersion)(world) >= (0, __hordeExtractPorts_________.WORLD_SCHEMA_VERSION)) return world;
            try {
                changed = true;
                return (0, __hordeExtractPorts_________.upgradeWorldSchemaData)(world, { source: 'bundled-install' }).world;
            } catch (error) {
                console.error(`Could not upgrade installed bundled world “${world.name || world.id}”:`, error);
                return world;
            }
        });
        if (changed) await (0, __hordeExtractPorts_________.saveState)();
    }
    // Apply official content revisions to definitions without altering any
    // saved timeline. An exact match on old values preserves author edits.
    if (globalThis.HordeBundledContent) {
        let changed = false;
        for (const world of __hordeExtractPorts_________.state.worlds) {
            const result = globalThis.HordeBundledContent.update(world);
            if (!result.changed) continue;
            __hordeExtractPorts_________.normalizeAuthoredWorld(world);
            changed = true;
            if (result.skipped.length) console.info('Preserved edited bundled World records', world.id, result.skipped);
        }
        if (changed) await __hordeExtractPorts_________.saveState();
    }
}

async function persistStateSnapshot({ allWorldInstances = false, replaceWorldLibrary = false, assetRecords = {} } = {}) {
    const savingWorldMedia = (0, __hordeExtractPorts_________.worldMediaDirty);
    try {
        ((0, __hordeExtractPorts_________.state).companions || []).forEach(companion => (0, __hordeExtractPorts_________.persistCompanionRuntime)(companion));
        // Ordinary chat, settings and VH saves must not clone years of World
        // history. Explicit World mutations can request a full shard flush.
        const worldSnapshot = (0, __hordeExtractPorts_________.worldRecordsForPersistence)(savingWorldMedia, {
            allInstances: allWorldInstances,
            includeActiveInstance: allWorldInstances,
            captureMissingWorlds: !replaceWorldLibrary
        });
        const records = {
            // Credentials are tab-session only unless the user opts in to
            // "Remember key on this device". Persisting '' erases stored copies.
            apiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).apiKey || '') : '',
            gptprotoApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).gptprotoApiKey || '') : '',
            evolinkApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).evolinkApiKey || '') : '',
            wavespeedApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).wavespeedApiKey || '') : '',
            falApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).falApiKey || '') : '',
            hotapiApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).hotapiApiKey || '') : '',
            nanogptApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).nanogptApiKey || '') : '',
            nvidiaApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).nvidiaApiKey || '') : '',
            bedrockApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).bedrockApiKey || '') : '',
            customApiKey: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).customApiKey || '') : '',
            customHeaders: (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey ? ((0, __hordeExtractPorts_________.state).customHeaders || '') : '',
            globalSettings: (0, __hordeExtractPorts_________.globalSettingsForDevicePersistence)((0, __hordeExtractPorts_________.state).globalSettings),
            characters: (0, __hordeExtractPorts_________.state).characters,
            chats: (0, __hordeExtractPorts_________.state).chats,
            chatContinuities: (0, __hordeExtractPorts_________.state).chatContinuities,
            activeSessionId: (0, __hordeExtractPorts_________.state).activeSessionId,
            personas: (0, __hordeExtractPorts_________.state).personas,
            activePersonaId: (0, __hordeExtractPorts_________.state).activePersonaId,
            rooms: (0, __hordeExtractPorts_________.state).rooms,
            theme: (0, __hordeExtractPorts_________.state).theme,
            systemPresets: (0, __hordeExtractPorts_________.state).systemPresets,
            regexScripts: (0, __hordeExtractPorts_________.state).regexScripts,
            ...worldSnapshot.records,
            videoWorlds: (0, __hordeExtractPorts_________.state).videoWorlds,
            videoWorldSessions: (0, __hordeExtractPorts_________.state).videoWorldSessions,
            activeVideoWorldId: (0, __hordeExtractPorts_________.state).activeVideoWorldId,
            companions: (0, __hordeExtractPorts_________.state).companions,
            companionThreads: (0, __hordeExtractPorts_________.state).companionThreads,
            companionTimelines: (0, __hordeExtractPorts_________.state).companionTimelines,
            activeCompanionId: (0, __hordeExtractPorts_________.state).activeCompanionId,
            labsDiagnostics: ((0, __hordeExtractPorts_________.state).labsDiagnostics || []).slice(-100)
        };
        // Full backup restore stages attachment blobs here so canonical state
        // and its referenced assets commit (or fail) in one IDB transaction.
        const migrated = await (0, __hordeExtractPorts_________.commitWorldMigrationAware)({ ...records, ...assetRecords });
        __hordeExtractPorts_________.lastPersistedWorldManifests = (0, __hordeExtractPorts_________.safeJsonClone)(worldSnapshot.storedWorlds);
        if (migrated) __hordeExtractPorts_________.persistedWorldInstanceIds = new Set(worldSnapshot.instanceIds);
        (0, __hordeExtractPorts_________.writeGlobalSettingsMirror)(records.globalSettings);
    } catch (err) {
        if (savingWorldMedia) __hordeExtractPorts_________.worldMediaDirty = true;
        const isQuota = err && (err.name === 'QuotaExceededError' || /quota/i.test(err.message || ''));
        if (err?.code === 'STATE_CONFLICT') {
            if (!(0, __hordeExtractPorts_________.HordeDB).conflictNotified) (0, __hordeExtractPorts_________.showToast)(err.message, 'error');
            (0, __hordeExtractPorts_________.HordeDB).conflictNotified = true;
        } else if (isQuota) {
            (0, __hordeExtractPorts_________.showToast)('⚠️ Storage FULL — changes are NOT being saved! Export a backup now (Settings → Export Full Backup), then remove large images/old sessions.', 'error');
        } else {
            (0, __hordeExtractPorts_________.showToast)('Storage Error: ' + (err.message || err), 'error');
        }
        console.error('saveState failed:', err);
        throw err;
    }
}

async function saveState({ allWorldInstances = false, replaceWorldLibrary = false, assetRecords = null } = {}) {
    if (allWorldInstances) __hordeExtractPorts_________.saveStateAllWorldInstancesQueued = true;
    if (replaceWorldLibrary) __hordeExtractPorts_________.saveStateReplaceWorldLibraryQueued = true;
    if (assetRecords) {
        for (const [key, value] of Object.entries(assetRecords)) {
            if (!/^(?:chatAsset:|companionVideoAsset:)/.test(key)) {
                throw new Error('Only backup attachment records can be staged with a full save.');
            }
            (0, __hordeExtractPorts_________.saveStateAssetRecordsQueued).set(key, value);
        }
    }
    __hordeExtractPorts_________.saveStateQueued = true;
    if ((0, __hordeExtractPorts_________.saveStateInFlight)) return (0, __hordeExtractPorts_________.saveStateInFlight);
    __hordeExtractPorts_________.saveStateInFlight = (async () => {
        do {
            __hordeExtractPorts_________.saveStateQueued = false;
            const flushWorldInstances = (0, __hordeExtractPorts_________.saveStateAllWorldInstancesQueued);
            __hordeExtractPorts_________.saveStateAllWorldInstancesQueued = false;
            const replacingWorldLibrary = (0, __hordeExtractPorts_________.saveStateReplaceWorldLibraryQueued);
            __hordeExtractPorts_________.saveStateReplaceWorldLibraryQueued = false;
            const flushAssetRecords = Object.fromEntries((0, __hordeExtractPorts_________.saveStateAssetRecordsQueued));
            __hordeExtractPorts_________.saveStateAssetRecordsQueued = new Map();
            try {
                await (0, __hordeExtractPorts_________.persistStateSnapshot)({
                    allWorldInstances: flushWorldInstances,
                    replaceWorldLibrary: replacingWorldLibrary,
                    assetRecords: flushAssetRecords
                });
            } catch (error) {
                __hordeExtractPorts_________.saveStateAllWorldInstancesQueued ||= flushWorldInstances;
                __hordeExtractPorts_________.saveStateReplaceWorldLibraryQueued ||= replacingWorldLibrary;
                for (const [key, value] of Object.entries(flushAssetRecords)) {
                    if (!(0, __hordeExtractPorts_________.saveStateAssetRecordsQueued).has(key)) (0, __hordeExtractPorts_________.saveStateAssetRecordsQueued).set(key, value);
                }
                __hordeExtractPorts_________.saveStateQueued = true;
                throw error;
            }
        } while ((0, __hordeExtractPorts_________.saveStateQueued));
    })();
    try {
        await (0, __hordeExtractPorts_________.saveStateInFlight);
    } finally {
        __hordeExtractPorts_________.saveStateInFlight = null;
    }
}

function globalSettingsForDevicePersistence(settings = (0, __hordeExtractPorts_________.state).globalSettings) {
    // Local/self-hosted configuration already lives inside globalSettings and
    // historically persists with it. The opt-in toggle applies to cloud keys,
    // which are stored as separate records below.
    return (0, __hordeExtractPorts_________.safeJsonClone)(isPlainObject(settings) ? settings : {});
}

function readGlobalSettingsMirror() {
    try {
        const parsed = JSON.parse(localStorage.getItem((0, __hordeExtractPorts_________.SETTINGS_MIRROR_KEY)) || 'null');
        return isPlainObject(parsed) ? parsed : null;
    } catch (error) {
        console.warn('Ignoring an invalid Settings recovery snapshot.', error);
        return null;
    }
}

function writeGlobalSettingsMirror(settings = (0, __hordeExtractPorts_________.state).globalSettings) {
    try {
        // The mirror is a small, credential-free recovery path for browsers
        // that evict or fail an IndexedDB transaction. IndexedDB remains the
        // authoritative store and retains opted-in keys.
        const mirror = (0, __hordeExtractPorts_________.redactGlobalSettingsCredentials)(settings);
        if (Array.isArray(mirror.comfyWorkflowProfiles)) {
            mirror.comfyWorkflowProfiles = mirror.comfyWorkflowProfiles.map(profile => ({
                ...profile,
                workflow: {}
            }));
        }
        mirror.comfyWorkflow = {};
        localStorage.setItem((0, __hordeExtractPorts_________.SETTINGS_MIRROR_KEY), JSON.stringify(mirror));
    } catch (error) {
        console.warn('Could not write the Settings recovery snapshot.', error);
    }
}

async function persistGlobalSettingsOnly() {
    (0, __hordeExtractPorts_________.state).globalSettings.settingsSavedAt = Date.now();
    const persistedSettings = (0, __hordeExtractPorts_________.globalSettingsForDevicePersistence)((0, __hordeExtractPorts_________.state).globalSettings);
    const remember = (0, __hordeExtractPorts_________.state).globalSettings.rememberApiKey === true;
    // Only publish the mirror after a revision-checked save, or as recovery
    // from an ordinary storage failure. A stale tab must not overwrite it.
    try {
    await (0, __hordeExtractPorts_________.HordeDB).setMultiple({
        globalSettings: persistedSettings,
        apiKey: remember ? ((0, __hordeExtractPorts_________.state).apiKey || '') : '',
        gptprotoApiKey: remember ? ((0, __hordeExtractPorts_________.state).gptprotoApiKey || '') : '',
        evolinkApiKey: remember ? ((0, __hordeExtractPorts_________.state).evolinkApiKey || '') : '',
        wavespeedApiKey: remember ? ((0, __hordeExtractPorts_________.state).wavespeedApiKey || '') : '',
        falApiKey: remember ? ((0, __hordeExtractPorts_________.state).falApiKey || '') : '',
        hotapiApiKey: remember ? ((0, __hordeExtractPorts_________.state).hotapiApiKey || '') : '',
        nanogptApiKey: remember ? ((0, __hordeExtractPorts_________.state).nanogptApiKey || '') : '',
        nvidiaApiKey: remember ? ((0, __hordeExtractPorts_________.state).nvidiaApiKey || '') : '',
        bedrockApiKey: remember ? ((0, __hordeExtractPorts_________.state).bedrockApiKey || '') : '',
        customApiKey: remember ? ((0, __hordeExtractPorts_________.state).customApiKey || '') : '',
        customHeaders: remember ? ((0, __hordeExtractPorts_________.state).customHeaders || '') : ''
    });
    } catch (error) {
        if (error?.code !== 'STATE_CONFLICT') (0, __hordeExtractPorts_________.writeGlobalSettingsMirror)(persistedSettings);
        throw error;
    }
    (0, __hordeExtractPorts_________.writeGlobalSettingsMirror)(persistedSettings);
}

function migrateStarterModelInheritance(characters, worlds, settings) {
    if (!isPlainObject(settings) || settings.starterModelInheritanceV2 === true) return false;
    (Array.isArray(characters) ? characters : []).forEach(character => {
        const legacyModel = (0, __hordeExtractPorts_________.LEGACY_PINNED_STARTER_CHARACTER_MODELS)[character?.id];
        if (legacyModel && character.model === legacyModel) character.model = '';
    });
    (Array.isArray(worlds) ? worlds : []).forEach(world => {
        const legacyModel = (0, __hordeExtractPorts_________.LEGACY_PINNED_STARTER_WORLD_MODELS)[world?.id];
        if (legacyModel && world.model === legacyModel) world.model = '';
    });
    settings.starterWorldModelInheritanceV1 = true;
    settings.starterModelInheritanceV2 = true;
    return true;
}
return { repairLoadedState, loadState, persistStateSnapshot, saveState, globalSettingsForDevicePersistence, readGlobalSettingsMirror, writeGlobalSettingsMirror, persistGlobalSettingsOnly, migrateStarterModelInheritance };
}
__hordeExtractRoot_________.HordeAppPersistence = { create };
})(globalThis);
