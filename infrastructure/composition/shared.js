/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeLabsApplicationInstanceCache;

function getHordeLabsApplicationInstance() {
    if (!getHordeLabsApplicationInstanceCache) getHordeLabsApplicationInstanceCache = HordeLabsApplication.create({
        get activateSettingsSection() { return activateSettingsSection; },
        get embeddingApiBase() { return embeddingApiBase; },
        get embeddingAuthHeaders() { return embeddingAuthHeaders; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get hasEmbeddingCredentials() { return hasEmbeddingCredentials; },
        get HordeDB() { return HordeDB; },
        get persistGlobalSettingsOnly() { return persistGlobalSettingsOnly; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerDisplayName() { return providerDisplayName; },
        get rankCompanionTextModels() { return rankCompanionTextModels; },
        get recordLabsDiagnostic() { return recordLabsDiagnostic; },
        get saveState() { return saveState; },
        get showGlobalSettings() { return showGlobalSettings; },
        get showToast() { return showToast; },
        get state() { return state; },
        get switchView() { return switchView; },
    });
    return getHordeLabsApplicationInstanceCache;
}

let getHordeStorySummaryInstanceCache;

function getHordeStorySummaryInstance() {
    if (!getHordeStorySummaryInstanceCache) getHordeStorySummaryInstanceCache = HordeStorySummary.create({
        get apiBase() { return apiBase; },
        get authHeaders() { return authHeaders; },
        get buildWorldSummary() { return buildWorldSummary; },
        get chatPersona() { return chatPersona; },
        get ensureChatContinuity() { return ensureChatContinuity; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getSessionForOwner() { return getSessionForOwner; },
        get hydrateChatMemoryEmbedding() { return hydrateChatMemoryEmbedding; },
        get normalizeChatMemoryRecord() { return normalizeChatMemoryRecord; },
        get renderMemoryList() { return renderMemoryList; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get showConfirmModal() { return showConfirmModal; },
        get showToast() { return showToast; },
        get state() { return state; },
        get summaryToMemoryRecords() { return summaryToMemoryRecords; },
        get upsertContinuityMemoryRecords() { return upsertContinuityMemoryRecords; },
    });
    return getHordeStorySummaryInstanceCache;
}

let getHordeMultiplayerApplicationInstanceCache;

function getHordeMultiplayerApplicationInstance() {
    if (!getHordeMultiplayerApplicationInstanceCache) getHordeMultiplayerApplicationInstanceCache = HordeMultiplayerApplication.create({
        get buildChatMultiplayerSnapshot() { return buildChatMultiplayerSnapshot; },
        get buildWorldMultiplayerSnapshot() { return buildWorldMultiplayerSnapshot; },
        get canonicalMsgText() { return canonicalMsgText; },
        get cssColor() { return cssColor; },
        get cssUrl() { return cssUrl; },
        get displayInitials() { return displayInitials; },
        get effectiveWorldStatValue() { return effectiveWorldStatValue; },
        get escapeHTML() { return escapeHTML; },
        get extractJSON() { return extractJSON; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getLocationRef() { return getLocationRef; },
        get getTimelinePersona() { return getTimelinePersona; },
        get getWorldTimeData() { return getWorldTimeData; },
        get getWorldWeather() { return getWorldWeather; },
        get getWorldWeekday() { return getWorldWeekday; },
        get humanizeApiError() { return humanizeApiError; },
        get isNpcActive() { return isNpcActive; },
        get multiplayerCurrentSession() { return multiplayerCurrentSession; },
        get multiplayerHubTransport() { return multiplayerHubTransport; },
        set multiplayerHubTransport(__hordeExtractValue____________________) { multiplayerHubTransport = __hordeExtractValue____________________; },
        get multiplayerHubType() { return multiplayerHubType; },
        set multiplayerHubType(__hordeExtractValue____________________) { multiplayerHubType = __hordeExtractValue____________________; },
        get multiplayerMessageText() { return multiplayerMessageText; },
        get multiplayerSources() { return multiplayerSources; },
        get normalizedProviderId() { return normalizedProviderId; },
        get normalizePersona() { return normalizePersona; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get parseHordeMarkdown() { return parseHordeMarkdown; },
        get parseMultiplayerReceipt() { return parseMultiplayerReceipt; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerDisplayName() { return providerDisplayName; },
        get providerHasCredentials() { return providerHasCredentials; },
        get renderMultiplayerHub() { return renderMultiplayerHub; },
        get renderRemoteMultiplayerHistory() { return renderRemoteMultiplayerHistory; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get sessionNpcs() { return sessionNpcs; },
        get setWorldStatusTab() { return setWorldStatusTab; },
        get showToast() { return showToast; },
        get state() { return state; },
        get switchView() { return switchView; },
    });
    return getHordeMultiplayerApplicationInstanceCache;
}

let getHordeMemoryViewerInstanceCache;

function getHordeMemoryViewerInstance() {
    if (!getHordeMemoryViewerInstanceCache) getHordeMemoryViewerInstanceCache = HordeMemoryViewer.create({
        get chatOwnerId() { return chatOwnerId; },
        get consolidateSessionEpisodicMemory() { return consolidateSessionEpisodicMemory; },
        get cosineSimilarity() { return cosineSimilarity; },
        get memorySessionPersonaId() { return memorySessionPersonaId; },
        get upsertContinuityMemoryRecords() { return upsertContinuityMemoryRecords; },
        get restoreSupersededMemories() { return restoreSupersededMemories; },
        get unlinkChatMemoryNote() { return unlinkChatMemoryNote; },
        get saveWorldsState() { return saveWorldsState; },
        get showConfirmModal() { return showConfirmModal; },
        get currentVectorTab() { return currentVectorTab; },
        set currentVectorTab(__hordeExtractValue_________________________________) { currentVectorTab = __hordeExtractValue_________________________________; },
        get ensureChatContinuity() { return ensureChatContinuity; },
        get escapeHTML() { return escapeHTML; },
        get getCurrentSession() { return getCurrentSession; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get HordeVectorMemory() { return HordeVectorMemory; },
        get isNpcActive() { return isNpcActive; },
        get recordWorldEmbeddingAttempt() { return recordWorldEmbeddingAttempt; },
        get renderVectorMemoryList() { return renderVectorMemoryList; },
        get saveState() { return saveState; },
        get sessionNpcs() { return sessionNpcs; },
        get showToast() { return showToast; },
        get state() { return state; },
        get updateVectorTabUI() { return updateVectorTabUI; },
    });
    return getHordeMemoryViewerInstanceCache;
}

function safeJsonClone(value) {
    return HordeValueShapes.safeJsonClone(value);
}

function recordLabsDiagnostic(arg0) { return getHordeLabsApplicationInstance().recordLabsDiagnostic.apply(this, arguments); }

function setupHordeLabs() { return getHordeLabsApplicationInstance().setupHordeLabs.apply(this, arguments); }

async function labsProposal(arg0, arg1, arg2) { return getHordeLabsApplicationInstance().labsProposal.apply(this, arguments); }

function labsSocialContext(arg0) { return getHordeLabsApplicationInstance().labsSocialContext.apply(this, arguments); }

function updateContextSliderUI(sliderId, valId, badgeId) {
    return HordeContextControls.updateContextSliderUI(sliderId, valId, badgeId, document);
}

function configureContextSliderForModel(sliderId, modelId, requestedBudget) {
    const effectiveModel = modelId || state.globalSettings.defaultModel;
    const model = getTextModelCatalogEntry(effectiveModel);
    return HordeContextControls.configureContextSliderForModel(sliderId, effectiveModel,
        model ? [model] : [], document, requestedBudget);
}

function applyGlobalStyles() {
    return HordeTheme.applyGlobalStyles(state.globalSettings, document);
}

function applyTheme() {
    return HordeTheme.applyTheme(state.theme, THEME_DEFAULTS, document);
}

function escapeHTML(str) { return HordeFormatting.escapeHTML(str); }

function cssUrl(url) { return HordeFormatting.cssUrl(url); }

function cssColor(value, fallback = 'var(--accent)') { return HordeFormatting.cssColor(value, fallback); }

function displayInitials(name, fallback = '?') { return HordeFormatting.displayInitials(name, fallback); }

function enhanceAccessibility(root = document) { return HordeAccessibility.enhanceAccessibility(root); }

function getVisibleDialog() { return HordeAccessibility.getVisibleDialog(document); }

function setupAccessibility() { return HordeAccessibility.setupAccessibility(document); }

let settingsUIInstance = null;

function settingsUI() {
    if (!settingsUIInstance) {
        settingsUIInstance = HordeSettingsUI.create({
            state,
            HORDE_MCP_BRIDGE_DEFAULT,
            HORDE_MCP_PROVIDERS,
            HordeVectorMemory,
            TEXT_PROVIDER_IDS,
            apiBase,
            applyGlobalStyles,
            applyNanoGPTApiKeyForSession,
            authHeaders,
            captureActiveComfyWorkflowForm,
            companionAlwaysOnClientId,
            cssColor,
            escapeHTML,
            exportEmergencyMemoryBackup,
            exportFullBackup,
            humanizeApiError,
            importFullBackup,
            invalidateMemoryEmbeddingsForNamespaceChange,
            isPlainObject: (...args) => isPlainObject(...args),
            livingClamp: (...args) => livingClamp(...args),
            mcpBridgeRequest,
            normalizeLoopbackUrl,
            normalizeMcpBridgeUrl,
            normalizeNanoGPTApiKey,
            normalizeOpenAICompatibleBase,
            normalizeRemoteApiBase,
            normalizedBedrockRegion,
            openRegexManager,
            persistGlobalSettingsOnly,
            purgeAllData,
            renderComfyWorkflowProfileControls,
            renderCompanionAlwaysOnStatus,
            renderRegexList,
            renderWorldEntities,
            saveState,
            setupComfyWorkflowProfileControls,
            showConfirmModal,
            showToast,
            stopWorldSpeech,
            syncCompanionAlwaysOnRuntime,
            updateRegexCount,
            vhMapsSetup: (...args) => vhMapsSetup(...args),
            setGlobalSetting: (key, value) => (state.globalSettings[key] = value),
            setSettingsStateField: (key, value) => (state[key] = value),
            setOpenRouterModels: value => (openRouterModels = value),
            setModelCatalogSource: value => (modelCatalogSource = value),
            setLocalTTSModelCache: value => (localTTSModelCache = value),
            getCompanionActiveAudio: () => companionActiveAudio,
            deleteStoredTtsProfiles: deleteStoredTtsProfilesFromSettings,
            appendSettingsRegexRule: rule => state.regexScripts.push(rule),
        });
    }
    return settingsUIInstance;
}

function activateSettingsSection(sectionId, options = {}) {
    return settingsUI().activateSettingsSection(...arguments);
}

function searchSettings(query) {
    return settingsUI().searchSettings(...arguments);
}

function setupSettingsNavigation() {
    return settingsUI().setupSettingsNavigation(...arguments);
}

function refreshSettingsProviderCards(activeProvider = state.globalSettings.apiProvider) {
    return settingsUI().refreshSettingsProviderCards(...arguments);
}

async function refreshMcpSettingsStatus(options = {}) {
    return settingsUI().refreshMcpSettingsStatus(...arguments);
}

async function connectMcpProvider(providerId, button) {
    return settingsUI().connectMcpProvider(...arguments);
}

function setupGlobalSettings() {
    return settingsUI().setupGlobalSettings(...arguments);
}

function showGlobalSettings() {
    return settingsUI().showGlobalSettings(...arguments);
}

function hideGlobalSettings() {
    return settingsUI().hideGlobalSettings(...arguments);
}

function showToast(msg, type = 'info') {
    return HordeNotifications.showToast(msg, type, document);
}

async function summarizeStory() { return getHordeStorySummaryInstance().summarizeStory.apply(this, arguments); }

function showConfirmModal(title, msg, onConfirm, okText = 'Confirm', cancelText = 'Cancel') {
    return HordeDialogs.showConfirmModal(title, msg, onConfirm, okText, cancelText, document);
}

function multiplayerSources() { return getHordeMultiplayerApplicationInstance().multiplayerSources.apply(this, arguments); }

function renderMultiplayerHub() { return getHordeMultiplayerApplicationInstance().renderMultiplayerHub.apply(this, arguments); }

function setupMultiplayerHub() { return getHordeMultiplayerApplicationInstance().setupMultiplayerHub.apply(this, arguments); }

function currentMultiplayerPersona() { return getHordeMultiplayerApplicationInstance().currentMultiplayerPersona.apply(this, arguments); }

function currentMultiplayerContext() { return getHordeMultiplayerApplicationInstance().currentMultiplayerContext.apply(this, arguments); }

function multiplayerCurrentSession(arg0) { return getHordeMultiplayerApplicationInstance().multiplayerCurrentSession.apply(this, arguments); }

function buildChatMultiplayerSnapshot(arg0) { return getHordeMultiplayerApplicationInstance().buildChatMultiplayerSnapshot.apply(this, arguments); }

function buildMultiplayerSnapshot(arg0) { return getHordeMultiplayerApplicationInstance().buildMultiplayerSnapshot.apply(this, arguments); }

function buildMultiplayerCampaignTemplate(arg0) { return getHordeMultiplayerApplicationInstance().buildMultiplayerCampaignTemplate.apply(this, arguments); }

function multiplayerMessageText(arg0) { return getHordeMultiplayerApplicationInstance().multiplayerMessageText.apply(this, arguments); }

function parseMultiplayerReceipt(arg0) { return getHordeMultiplayerApplicationInstance().parseMultiplayerReceipt.apply(this, arguments); }

async function executeIsolatedMultiplayerTurn(arg0, arg1) { return getHordeMultiplayerApplicationInstance().executeIsolatedMultiplayerTurn.apply(this, arguments); }

function buildWorldMultiplayerSnapshot(arg0) { return getHordeMultiplayerApplicationInstance().buildWorldMultiplayerSnapshot.apply(this, arguments); }

function renderRemoteMultiplayerHistory(arg0, arg1, arg2) { return getHordeMultiplayerApplicationInstance().renderRemoteMultiplayerHistory.apply(this, arguments); }

function applyMultiplayerSnapshot(arg0, arg1, arg2) { return getHordeMultiplayerApplicationInstance().applyMultiplayerSnapshot.apply(this, arguments); }

function leaveMultiplayerExperience() { return getHordeMultiplayerApplicationInstance().leaveMultiplayerExperience.apply(this, arguments); }

function setupVectorMemoryViewerEvents() { return getHordeMemoryViewerInstance().setupVectorMemoryViewerEvents.apply(this, arguments); }

function updateVectorTabUI() { return getHordeMemoryViewerInstance().updateVectorTabUI.apply(this, arguments); }

async function renderVectorMemoryList() { return getHordeMemoryViewerInstance().renderVectorMemoryList.apply(this, arguments); }
