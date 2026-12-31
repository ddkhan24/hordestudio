/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeChatAttachmentTransferInstanceCache;

function getHordeChatAttachmentTransferInstance() {
    if (!getHordeChatAttachmentTransferInstanceCache) getHordeChatAttachmentTransferInstanceCache = HordeChatAttachmentTransfer.create({
        get audioFormatFromMime() { return audioFormatFromMime; },
        get blobToDataUrl() { return blobToDataUrl; },
        get chatAttachmentBlob() { return chatAttachmentBlob; },
        get dataUrlToBlob() { return dataUrlToBlob; },
        get HordeDB() { return HordeDB; },
        get newChatMemoryId() { return newChatMemoryId; },
        get normalizeUploadedImage() { return normalizeUploadedImage; },
    });
    return getHordeChatAttachmentTransferInstanceCache;
}

let getHordeAiBuilderInstanceCache;

function getHordeAiBuilderInstance() {
    if (!getHordeAiBuilderInstanceCache) getHordeAiBuilderInstanceCache = HordeAiBuilder.create({
        get apiBase() { return apiBase; },
        get attributionHeaders() { return attributionHeaders; },
        get authHeaders() { return authHeaders; },
        get autoSaveStudioChanges() { return autoSaveStudioChanges; },
        get cloudProviderName() { return cloudProviderName; },
        get createBuilderSseParser() { return createBuilderSseParser; },
        get displayJSONErrorDiagnostic() { return displayJSONErrorDiagnostic; },
        get escapeHTML() { return escapeHTML; },
        get extractJSON() { return extractJSON; },
        get hasApiCredentials() { return hasApiCredentials; },
        get loadStudioData() { return loadStudioData; },
        get openRouterModels() { return openRouterModels; },
        get setBuilderStep() { return setBuilderStep; },
        get setupConfigSearchableDropdown() { return setupConfigSearchableDropdown; },
        get setupSearchableDropdown() { return setupSearchableDropdown; },
        get setupWorldBuilderActions() { return setupWorldBuilderActions; },
        get setupWorldBuilderModelControl() { return setupWorldBuilderModelControl; },
        get setupWorldBuilderRecovery() { return setupWorldBuilderRecovery; },
        get showToast() { return showToast; },
        get state() { return state; },
        get validateCharacterData() { return validateCharacterData; },
    });
    return getHordeAiBuilderInstanceCache;
}

let getHordeChatNarrationInstanceCache;

function getHordeChatNarrationInstance() {
    if (!getHordeChatNarrationInstanceCache) getHordeChatNarrationInstanceCache = HordeChatNarration.create({
        get SLOP_SUBSTITUTIONS() { return SLOP_SUBSTITUTIONS; },
    });
    return getHordeChatNarrationInstanceCache;
}

let getHordeChatHudInstanceCache;

function getHordeChatHudInstance() {
    if (!getHordeChatHudInstanceCache) getHordeChatHudInstanceCache = HordeChatHud.create({
        get chatTurnInProgress() { return chatTurnInProgress; },
        get generationController() { return generationController; },
        get showToast() { return showToast; },
        get applyChatHudUpdate() { return applyChatHudUpdate; },
        get chatHudId() { return chatHudId; },
        get cssColor() { return cssColor; },
        get ensureChatHudState() { return ensureChatHudState; },
        get escapeHTML() { return escapeHTML; },
        get groundChatHudProposal() { return groundChatHudProposal; },
        get normalizeChatHudConfig() { return normalizeChatHudConfig; },
        get renderChatHud() { return renderChatHud; },
        get renderChatHudEditor() { return renderChatHudEditor; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get saveState() { return saveState; },
        get state() { return state; },
    });
    return getHordeChatHudInstanceCache;
}

let getHordeChatContinuityInstanceCache;

function getHordeChatContinuityInstance() {
    if (!getHordeChatContinuityInstanceCache) getHordeChatContinuityInstanceCache = HordeChatContinuity.create({
        get canonicalMsgText() { return canonicalMsgText; },
        get CHAT_MEMORY_STATUSES() { return CHAT_MEMORY_STATUSES; },
        get CHAT_MEMORY_TYPES() { return CHAT_MEMORY_TYPES; },
        get CHAT_MEMORY_VERSION() { return CHAT_MEMORY_VERSION; },
        get chatMemoryMigrationDirty() { return chatMemoryMigrationDirty; },
        set chatMemoryMigrationDirty(__hordeExtractValue____________) { chatMemoryMigrationDirty = __hordeExtractValue____________; },
        get chatOwnerId() { return chatOwnerId; },
        get chatPersona() { return chatPersona; },
        get continuityIdFor() { return continuityIdFor; },
        get ensureChatContinuity() { return ensureChatContinuity; },
        get ensureChatMessageIds() { return ensureChatMessageIds; },
        get getRoomCharacters() { return getRoomCharacters; },
        get HordeDB() { return HordeDB; },
        get HordeVectorMemory() { return HordeVectorMemory; },
        get hydrateChatMemoryEmbedding() { return hydrateChatMemoryEmbedding; },
        get memoryDedupeKey() { return memoryDedupeKey; },
        get newChatMemoryId() { return newChatMemoryId; },
        get normalizeChatMemoryRecord() { return normalizeChatMemoryRecord; },
        get normalizeMemoryStringList() { return normalizeMemoryStringList; },
        get safeJsonClone() { return safeJsonClone; },
        get state() { return state; },
        get trimToLastSentence() { return trimToLastSentence; },
        get upsertContinuityMemoryRecords() { return upsertContinuityMemoryRecords; },
    });
    return getHordeChatContinuityInstanceCache;
}

let getHordeChatCapabilitiesInstanceCache;

function getHordeChatCapabilitiesInstance() {
    if (!getHordeChatCapabilitiesInstanceCache) getHordeChatCapabilitiesInstanceCache = HordeChatCapabilities.create({
        get addPendingChatFiles() { return addPendingChatFiles; },
        get chatAssetObjectUrls() { return chatAssetObjectUrls; },
        get chatAttachmentBlob() { return chatAttachmentBlob; },
        get chatAttachmentIcon() { return chatAttachmentIcon; },
        get chatAttachmentLimit() { return chatAttachmentLimit; },
        get chatImageGenerationProvider() { return chatImageGenerationProvider; },
        get chatImageModeBySession() { return chatImageModeBySession; },
        get chatInteractionKey() { return chatInteractionKey; },
        get chatModelInputModalities() { return chatModelInputModalities; },
        get chatPendingAttachments() { return chatPendingAttachments; },
        get chatPendingForCurrentSession() { return chatPendingForCurrentSession; },
        get chatRuntimeCapabilities() { return chatRuntimeCapabilities; },
        get chatWebSearchBySession() { return chatWebSearchBySession; },
        get escapeHTML() { return escapeHTML; },
        get generationController() { return generationController; },
        get getCurrentSession() { return getCurrentSession; },
        get getOpenRouterModels() { return getOpenRouterModels; },
        get HordeDB() { return HordeDB; },
        get humanFileSize() { return humanFileSize; },
        get normalizeChatCreatorCapabilities() { return normalizeChatCreatorCapabilities; },
        get normalizedProviderId() { return normalizedProviderId; },
        get openRouterModels() { return openRouterModels; },
        get providerHasCredentials() { return providerHasCredentials; },
        get renderChatCapabilityBar() { return renderChatCapabilityBar; },
        get renderPendingChatAttachments() { return renderPendingChatAttachments; },
        get showToast() { return showToast; },
        get state() { return state; },
        get updateChatSendButton() { return updateChatSendButton; },
    });
    return getHordeChatCapabilitiesInstanceCache;
}

let getHordeChatThreadUiInstanceCache;

function getHordeChatThreadUiInstance() {
    if (!getHordeChatThreadUiInstanceCache) getHordeChatThreadUiInstanceCache = HordeChatThreadUi.create({
        get appendMessageUI() { return appendMessageUI; },
        get appendWorldLedgerEntry() { return appendWorldLedgerEntry; },
        get chatAttachmentObjectUrl() { return chatAttachmentObjectUrl; },
        get chatTurnInProgress() { return chatTurnInProgress; },
        get chatPersona() { return chatPersona; },
        get createNewSession() { return createNewSession; },
        get cssUrl() { return cssUrl; },
        get deleteChatMessageAssets() { return deleteChatMessageAssets; },
        get deleteChatSession() { return deleteChatSession; },
        get displayInitials() { return displayInitials; },
        get escapeHTML() { return escapeHTML; },
        get exportChatTranscript() { return exportChatTranscript; },
        get formatMessageContent() { return formatMessageContent; },
        get generationController() { return generationController; },
        get getCurrentSession() { return getCurrentSession; },
        get handleChat() { return handleChat; },
        get hydrateChatMessageMedia() { return hydrateChatMessageMedia; },
        get impersonateUser() { return impersonateUser; },
        get invalidateEpisodicFrom() { return invalidateEpisodicFrom; },
        get recordImmediateChatMemory() { return recordImmediateChatMemory; },
        get newChatMemoryId() { return newChatMemoryId; },
        get normalizeChatCitations() { return normalizeChatCitations; },
        get renameCurrentSession() { return renameCurrentSession; },
        get renderChat() { return renderChat; },
        get renderChatCapabilityBar() { return renderChatCapabilityBar; },
        get renderChatCitationLinks() { return renderChatCitationLinks; },
        get renderChatHud() { return renderChatHud; },
        get saveState() { return saveState; },
        get setupChatCapabilityControls() { return setupChatCapabilityControls; },
        get showConfirmModal() { return showConfirmModal; },
        get showToast() { return showToast; },
        get state() { return state; },
        get stripChatLedgerEntry() { return stripChatLedgerEntry; },
        get summarizeStory() { return summarizeStory; },
        get updateChatSendButton() { return updateChatSendButton; },
        get updateContextMeter() { return updateContextMeter; },
    });
    return getHordeChatThreadUiInstanceCache;
}

let getHordeChatMacrosRegexInstanceCache;

function getHordeChatMacrosRegexInstance() {
    if (!getHordeChatMacrosRegexInstanceCache) getHordeChatMacrosRegexInstanceCache = HordeChatMacrosRegex.create({
        get chatPersona() { return chatPersona; },
        get escapeHTML() { return escapeHTML; },
        get getCurrentSession() { return getCurrentSession; },
        get personaPromptText() { return personaPromptText; },
        get renderRegexList() { return renderRegexList; },
        get state() { return state; },
    });
    return getHordeChatMacrosRegexInstanceCache;
}

let getHordeChatEpisodicInstanceCache;

function getHordeChatEpisodicInstance() {
    if (!getHordeChatEpisodicInstanceCache) getHordeChatEpisodicInstanceCache = HordeChatEpisodic.create({
        get apiBase() { return apiBase; },
        get authHeaders() { return authHeaders; },
        get bumpMemoryEpoch() { return bumpMemoryEpoch; },
        get canonicalMsgText() { return canonicalMsgText; },
        get CHAT_MEMORY_TYPES() { return CHAT_MEMORY_TYPES; },
        get chatOwnerId() { return chatOwnerId; },
        get consolidateSessionEpisodicMemoryRun() { return consolidateSessionEpisodicMemoryRun; },
        get ensureChatContinuity() { return ensureChatContinuity; },
        get ensureChatMessageIds() { return ensureChatMessageIds; },
        get fetchWorldObservedJSON() { return fetchWorldObservedJSON; },
        get hasApiCredentials() { return hasApiCredentials; },
        get HordeDB() { return HordeDB; },
        get HordeVectorMemory() { return HordeVectorMemory; },
        get hydrateChatMemoryEmbedding() { return hydrateChatMemoryEmbedding; },
        get isLocalProvider() { return isLocalProvider; },
        get memoryConsolidationJobs() { return memoryConsolidationJobs; },
        get memorySessionPersonaId() { return memorySessionPersonaId; },
        get parseStructuredChatMemory() { return parseStructuredChatMemory; },
        get recordWorldEmbeddingAttempt() { return recordWorldEmbeddingAttempt; },
        get restoreSupersededMemories() { return restoreSupersededMemories; },
        get saveState() { return saveState; },
        get saveWorldsState() { return saveWorldsState; },
        get showToast() { return showToast; },
        get state() { return state; },
        get trimToLastSentence() { return trimToLastSentence; },
        get upsertContinuityMemoryRecords() { return upsertContinuityMemoryRecords; },
        get worldLedgerEntryKey() { return worldLedgerEntryKey; },
    });
    return getHordeChatEpisodicInstanceCache;
}

let getHordeChatImpersonationInstanceCache;

function getHordeChatImpersonationInstance() {
    if (!getHordeChatImpersonationInstanceCache) getHordeChatImpersonationInstanceCache = HordeChatImpersonation.create({
        get apiBase() { return apiBase; },
        get authHeaders() { return authHeaders; },
        get chatPersona() { return chatPersona; },
        get fillChatDraft() { return getHordeChatThreadUiInstance().fillChatDraft; },
        get generationController() { return generationController; },
        get getCurrentSession() { return getCurrentSession; },
        get hasApiCredentials() { return hasApiCredentials; },
        get personaPromptText() { return personaPromptText; },
        get showToast() { return showToast; },
        get state() { return state; },
    });
    return getHordeChatImpersonationInstanceCache;
}

function getAllPresets() {
    return HordeChatPresets.create({ state, DEFAULT_SYSTEM_PRESETS, FREAKY_FRANKENSTEIN_5_4_ID }).getAllPresets();
}

function applyPresetSampling(requestBody, presetId, addParam) {
    return HordeChatPresets.create({ state, DEFAULT_SYSTEM_PRESETS, FREAKY_FRANKENSTEIN_5_4_ID }).applyPresetSampling(requestBody, presetId, addParam);
}

function getPresetPromptDefaultEnabled(preset, prompt) {
    return HordeChatPresets.create({ state, DEFAULT_SYSTEM_PRESETS, FREAKY_FRANKENSTEIN_5_4_ID }).getPresetPromptDefaultEnabled(preset, prompt);
}

function isPresetPromptEnabled(preset, prompt, override) {
    return HordeChatPresets.create({ state, DEFAULT_SYSTEM_PRESETS, FREAKY_FRANKENSTEIN_5_4_ID }).isPresetPromptEnabled(preset, prompt, override);
}

function getOrderedPresetPrompts(preset, includeMarkers = false, includeDisabled = false) {
    return HordeChatPresets.create({ state, DEFAULT_SYSTEM_PRESETS, FREAKY_FRANKENSTEIN_5_4_ID }).getOrderedPresetPrompts(preset, includeMarkers, includeDisabled);
}

function createBuilderSseParser(arg0) { return getHordeAiBuilderInstance().createBuilderSseParser.apply(this, arguments); }

function validateCharacterData(value, label = 'Character') {
    return HordeChatTransferValidation.create(HordeValueShapes).validateCharacterData(value, label);
}

function validatePresetData(value, label = 'Preset') {
    return HordeChatTransferValidation.create(HordeValueShapes).validatePresetData(value, label);
}

function validateRoomData(value, label = 'Room') {
    return HordeChatTransferValidation.create(HordeValueShapes).validateRoomData(value, label);
}

function setBuilderStep(arg0, arg1) { return getHordeAiBuilderInstance().setBuilderStep.apply(this, arguments); }

function displayJSONErrorDiagnostic(arg0, arg1, arg2) { return getHordeAiBuilderInstance().displayJSONErrorDiagnostic.apply(this, arguments); }

async function setupAIBuilderLogic() { return getHordeAiBuilderInstance().setupAIBuilderLogic.apply(this, arguments); }

function setupLibraryFilters() {
    return HordeChatLibrary.create({ state, charGrid, renderRooms, document, saveState, switchView, escapeHTML, cssUrl, displayInitials, normalizeChatCreatorCapabilities, editCharacter }).setupLibraryFilters();
}

function renderLibrary() {
    return HordeChatLibrary.create({ state, charGrid, renderRooms, document, saveState, switchView, escapeHTML, cssUrl, displayInitials, normalizeChatCreatorCapabilities, editCharacter }).renderLibrary();
}

function chatHudId(arg0) { return getHordeChatHudInstance().chatHudId.apply(this, arguments); }

function normalizeChatHudConfig(arg0) { return getHordeChatHudInstance().normalizeChatHudConfig.apply(this, arguments); }

function ensureChatHudState(arg0, arg1) { return getHordeChatHudInstance().ensureChatHudState.apply(this, arguments); }

function applyChatHudUpdate(arg0, arg1, arg2, arg3) { return getHordeChatHudInstance().applyChatHudUpdate.apply(this, arguments); }

function extractChatHudDirective(arg0) { return getHordeChatHudInstance().extractChatHudDirective.apply(this, arguments); }

function chatHudPrompt(arg0, arg1) { return getHordeChatHudInstance().chatHudPrompt.apply(this, arguments); }

function groundChatHudProposal(arg0, arg1, arg2, arg3) { return getHordeChatHudInstance().groundChatHudProposal.apply(this, arguments); }

async function updateChatHudFromTurn(arg0, arg1, arg2, arg3) { return getHordeChatHudInstance().updateChatHudFromTurn.apply(this, arguments); }

function renderChatHudEditor() { return getHordeChatHudInstance().renderChatHudEditor.apply(this, arguments); }

function charEditorPorts() {
    return {
        state,
        saveState,
        showToast,
        escapeHTML,
        isPlainObject,
        normalizeUploadedImage,
        showConfirmModal,
        switchView,
        saveWorld,
        validatePresetData,
        getAllPresets,
        isPresetPromptEnabled,
        skipFreakyWorldMechanic,
        openRouterModels: () => openRouterModels,
        chatModelInputModalities,
        getOpenRouterModels,
        HordeVectorMemory,
        getEmbedding,
        normalizeChatMemoryRecord,
        setupVectorMemoryViewerEvents,
        normalizeChatHudConfig,
        renderChatHudEditor,
        configureContextSliderForModel,
        updateContextSliderUI,
        updatePresetCompatibilityHint,
        summarizeStory,
        exportNexus,
        importNexus,
        openRoomStudio,
        chatTurnInProgress: () => chatTurnInProgress,
        generationController: () => generationController,
    };
}

function charEditorUI() {
    return HordeCharEditorUI.create(charEditorPorts());
}

function setupStudioTabs() {
    return charEditorUI().setupStudioTabs(...arguments);
}

function setupStudioLogic() {
    return charEditorUI().setupStudioLogic(...arguments);
}

function updateTokenCount() {
    return charEditorUI().updateTokenCount(...arguments);
}

async function fetchModelData(modelId, prefix, targetObj) {
    return charEditorUI().fetchModelData(...arguments);
}

async function fetchModelSettings() {
    return charEditorUI().fetchModelSettings(...arguments);
}

async function fetchRoomModelSettings() {
    return charEditorUI().fetchRoomModelSettings(...arguments);
}

function getModelInfoElements(prefix) {
    return charEditorUI().getModelInfoElements(...arguments);
}

function populateModelInfoCard(model, prefix = '') {
    return charEditorUI().populateModelInfoCard(...arguments);
}

function updateReasoningVisibility(supportedParams, modelId = '', forceShow = false, prefix = '') {
    return charEditorUI().updateReasoningVisibility(...arguments);
}

function normalizeChatCreatorCapabilities(raw) {
    return charEditorUI().normalizeChatCreatorCapabilities(...arguments);
}

function loadChatCreatorCapabilityControls(character) {
    return charEditorUI().loadChatCreatorCapabilityControls(...arguments);
}

function chatCreatorCapabilityValuesFromControls() {
    return charEditorUI().chatCreatorCapabilityValuesFromControls(...arguments);
}

function readChatCreatorCapabilityControls(character) {
    return charEditorUI().readChatCreatorCapabilityControls(...arguments);
}

function updateChatCreatorCapabilityStatus(character) {
    return charEditorUI().updateChatCreatorCapabilityStatus(...arguments);
}

function createNewCharacter() {
    return charEditorUI().createNewCharacter(...arguments);
}

function editCharacter(id) {
    return charEditorUI().editCharacter(...arguments);
}

async function autoSaveStudioChanges() {
    return charEditorUI().autoSaveStudioChanges(...arguments);
}

function loadStudioData() {
    return charEditorUI().loadStudioData(...arguments);
}

function renderLoreList() {
    return charEditorUI().renderLoreList(...arguments);
}

async function addLoreEntry() {
    return charEditorUI().addLoreEntry(...arguments);
}

async function addMemoryBlock() {
    return charEditorUI().addMemoryBlock(...arguments);
}

function renderMemoryList() {
    return charEditorUI().renderMemoryList(...arguments);
}

async function saveStudioCharacter() {
    return charEditorUI().saveStudioCharacter(...arguments);
}

function newChatMemoryId() { return getHordeChatContinuityInstance().newChatMemoryId.apply(this, arguments); }

function normalizeMemoryStringList(arg0) { return getHordeChatContinuityInstance().normalizeMemoryStringList.apply(this, arguments); }

function normalizeChatMemoryRecord(arg0) { return getHordeChatContinuityInstance().normalizeChatMemoryRecord.apply(this, arguments); }

function chatOwnerId() { return getHordeChatContinuityInstance().chatOwnerId.apply(this, arguments); }

function continuityIdFor(arg0) { return getHordeChatContinuityInstance().continuityIdFor.apply(this, arguments); }

function ensureChatMessageIds(arg0) { return getHordeChatContinuityInstance().ensureChatMessageIds.apply(this, arguments); }

function ensureChatContinuity(arg0) { return getHordeChatContinuityInstance().ensureChatContinuity.apply(this, arguments); }

function repairChatMemoryState() { return getHordeChatContinuityInstance().repairChatMemoryState.apply(this, arguments); }

function forgetSessionMemories(session) { return getHordeChatContinuityInstance().forgetSessionMemories(session); }

function restoreSupersededMemories(continuity) { return getHordeChatContinuityInstance().restoreSupersededMemories(continuity); }

function getSessionForOwner(arg0) { return getHordeChatContinuityInstance().getSessionForOwner.apply(this, arguments); }

function cloneChatContinuity(arg0, arg1) { return getHordeChatContinuityInstance().cloneChatContinuity.apply(this, arguments); }

function upsertContinuityMemoryRecords(arg0, arg1) { return getHordeChatContinuityInstance().upsertContinuityMemoryRecords.apply(this, arguments); }

async function hydrateChatMemoryEmbedding(arg0) { return getHordeChatContinuityInstance().hydrateChatMemoryEmbedding.apply(this, arguments); }

function invalidateMemoryEmbeddingsForNamespaceChange(arg0) { return getHordeChatContinuityInstance().invalidateMemoryEmbeddingsForNamespaceChange.apply(this, arguments); }

function chatMemoryVisibleTo(arg0, arg1, arg2) { return getHordeChatContinuityInstance().chatMemoryVisibleTo.apply(this, arguments); }

function chatMemoryQuery(arg0, arg1, arg2, arg3) { return getHordeChatContinuityInstance().chatMemoryQuery.apply(this, arguments); }

function memoryTextWithinBudget(arg0, arg1) { return getHordeChatContinuityInstance().memoryTextWithinBudget.apply(this, arguments); }

function recordImmediateChatMemory(arg0, arg1, arg2, arg3) { return getHordeChatContinuityInstance().recordImmediateChatMemory.apply(this, arguments); }

function chatInteractionKey() { return getHordeChatCapabilitiesInstance().chatInteractionKey.apply(this, arguments); }

function chatModelInputModalities(arg0) { return getHordeChatCapabilitiesInstance().chatModelInputModalities.apply(this, arguments); }

function chatImageGenerationProvider(arg0) { return getHordeChatCapabilitiesInstance().chatImageGenerationProvider.apply(this, arguments); }

function chatRuntimeCapabilities(arg0) { return getHordeChatCapabilitiesInstance().chatRuntimeCapabilities.apply(this, arguments); }

function chatPendingForCurrentSession() { return getHordeChatCapabilitiesInstance().chatPendingForCurrentSession.apply(this, arguments); }

function humanFileSize(arg0) { return getHordeChatCapabilitiesInstance().humanFileSize.apply(this, arguments); }

function chatAttachmentIcon(arg0) { return getHordeChatCapabilitiesInstance().chatAttachmentIcon.apply(this, arguments); }

function chatAttachmentLimit(arg0) { return getHordeChatCapabilitiesInstance().chatAttachmentLimit.apply(this, arguments); }

function renderPendingChatAttachments() { return getHordeChatCapabilitiesInstance().renderPendingChatAttachments.apply(this, arguments); }

function updateChatSendButton() { return getHordeChatCapabilitiesInstance().updateChatSendButton.apply(this, arguments); }

function renderChatCapabilityBar() { return getHordeChatCapabilitiesInstance().renderChatCapabilityBar.apply(this, arguments); }

function addPendingChatFiles(arg0, arg1) { return getHordeChatCapabilitiesInstance().addPendingChatFiles.apply(this, arguments); }

function setupChatCapabilityControls() { return getHordeChatCapabilitiesInstance().setupChatCapabilityControls.apply(this, arguments); }

async function persistChatAttachment(arg0) { return getHordeChatAttachmentTransferInstance().persistChatAttachment.apply(this, arguments); }

async function deleteChatMessageAssets(arg0) { return getHordeChatCapabilitiesInstance().deleteChatMessageAssets.apply(this, arguments); }

async function chatAttachmentBlob(arg0) { return getHordeChatCapabilitiesInstance().chatAttachmentBlob.apply(this, arguments); }

async function chatAttachmentObjectUrl(arg0) { return getHordeChatCapabilitiesInstance().chatAttachmentObjectUrl.apply(this, arguments); }

function audioFormatFromMime(arg0) { return getHordeChatCapabilitiesInstance().audioFormatFromMime.apply(this, arguments); }

async function chatProviderContent(arg0, arg1) { return getHordeChatAttachmentTransferInstance().chatProviderContent.apply(this, arguments); }

function normalizeChatCitations(arg0) { return getHordeChatCapabilitiesInstance().normalizeChatCitations.apply(this, arguments); }

function chatRuntime() {
    return HordeChatRuntime.create({
        showToast,
        chatRuntimeCapabilities,
        chatPendingForCurrentSession,
        chatInteractionKey,
        getCurrentSession,
        normalizeChatCreatorCapabilities,
        companionImageModelFallback,
        persistChatAttachment,
        newChatMemoryId,
        chatPendingAttachments,
        saveState,
        renderChat,
        appendMessageUI,
        chatAttachmentBlob,
        blobToDataUrl,
        requestCompanionPhoto,
        stabilizeGeneratedImageSource,
        loadGeneratedImage,
        dataUrlToBlob,
        HordeDB,
        chatImageModeBySession,
        deleteChatMessageAssets,
        humanizeApiError,
        updateChatSendButton,
        state,
        replaceMacros,
        chatMemoryQuery,
        labsProposal,
        canonicalMsgText,
        parseLoreKeywords,
        loreKeywordMatches,
        HordeVectorMemory,
        memoryTextWithinBudget,
        ensureChatContinuity,
        normalizeChatMemoryRecord,
        chatMemoryVisibleTo,
        chatPersona,
        labsSocialContext,
        chatHudPrompt,
        retrieveWorldLedgerArchive,
        getRoomCharacters,
        getAllPresets,
        isFreakyFrankenstein5Preset: (...args) => isFreakyFrankenstein5Preset(...args),
        createFreakyPresetMacroState: (...args) => createFreakyPresetMacroState(...args),
        getOrderedPresetPrompts,
        isPresetPromptEnabled,
        expandFreakyPresetMacros: (...args) => expandFreakyPresetMacros(...args),
        HORDE_NARRATIVE_RULES,
        HORDE_IMMERSION_DIRECTIVE,
        isPlainObject: (...args) => isPlainObject(...args),
        livingClamp: (...args) => livingClamp(...args),
        applyRegexScripts,
        prepareFreakyPresetHistory: (...args) => prepareFreakyPresetHistory(...args),
        redactPrivateWhispers,
        chatProviderContent,
        normalizeChatCitations,
        HordeWorldModelClient,
        normalizedProviderId,
        getTextModelCatalogEntry,
        apiBase,
        authHeaders,
        attributionHeaders,
        invalidateEpisodicFrom,
        safeJsonClone,
        stripChatLedgerEntry,
        chatWebSearchBySession,
        ensureChatHudState,
        updateContextMeter,
        sanitizeMessagesForProvider,
        COMPANION_WEB_SEARCH_TOOL,
        applyPresetSampling,
        requestHordeCompletion,
        parseHordeMarkdown,
        formatMessageContent,
        appendWorldLedgerEntry,
        extractChatHudDirective,
        scrubNarrativeArtifacts,
        stripSlop,
        updateChatHudFromTurn,
        recordImmediateChatMemory,
        consolidateSessionEpisodicMemory,
        get generationController() { return generationController; },
        set generationController(value) { generationController = value; },
        get chatTurnInProgress() { return chatTurnInProgress; },
        set chatTurnInProgress(value) { chatTurnInProgress = value; },
    });
}

async function handleChatImageGeneration(character, session) {
    return chatRuntime().handleChatImageGeneration(...arguments);
}

function setupChatLogic() { return getHordeChatThreadUiInstance().setupChatLogic.apply(this, arguments); }

function chatSessions() {
    return HordeChatSessions.create({ state, document, CHAT_MEMORY_VERSION, getSessionForOwner, continuityIdFor,
        ensureChatContinuity, cloneChatContinuity, ensureChatMessageIds, newChatMemoryId, chatPersona,
        forgetSessionMemories, saveState, renderChat, showToast, prompt: typeof prompt === 'function' ? prompt : undefined });
}

function getCurrentSession() { return chatSessions().getCurrentSession(); }

async function createNewSession(requestedMode = '') {
    return chatSessions().createNewSession(requestedMode);
}

function characterGreetingMessage(char) {
    return chatSessions().characterGreetingMessage(char);
}

async function renameCurrentSession() {
    return chatSessions().renameCurrentSession();
}

async function deleteChatSession(ownerId, session) { return chatSessions().deleteChatSession(ownerId, session); }

function renderChatHud(arg0, arg1) { return getHordeChatHudInstance().renderChatHud.apply(this, arguments); }

function renderChat() { return getHordeChatThreadUiInstance().renderChat.apply(this, arguments); }

function parseHordeMarkdown(text) { return HordeChatMarkdown.parseHordeMarkdown(text); }

function extractDirectorNotes(text) { return HordeChatMarkdown.extractDirectorNotes(text); }

function formatMessageContent(content, role, isStreaming = false) {
    return HordeChatMarkdown.formatMessageContent(content, role, isStreaming, {
        getActiveCharacter: () => state.characters.find(c => c.id === state.activeCharId),
        freakyPresetId: FREAKY_FRANKENSTEIN_5_4_ID,
        renderFreakyPresetMessage
    });
}

async function hydrateChatMessageMedia(arg0, arg1) { return getHordeChatThreadUiInstance().hydrateChatMessageMedia.apply(this, arguments); }

function renderChatCitationLinks(arg0, arg1) { return getHordeChatThreadUiInstance().renderChatCitationLinks.apply(this, arguments); }

function appendMessageUI(arg0, arg1) { return getHordeChatThreadUiInstance().appendMessageUI.apply(this, arguments); }

function updateContextMeter() { return getHordeChatThreadUiInstance().updateContextMeter.apply(this, arguments); }

function replaceMacros(arg0, arg1) { return getHordeChatMacrosRegexInstance().replaceMacros.apply(this, arguments); }

function updateRegexCount() { return getHordeChatMacrosRegexInstance().updateRegexCount.apply(this, arguments); }

function openRegexManager() { return getHordeChatMacrosRegexInstance().openRegexManager.apply(this, arguments); }

function renderRegexList() { return getHordeChatMacrosRegexInstance().renderRegexList.apply(this, arguments); }

function applyRegexScripts(arg0, arg1) { return getHordeChatMacrosRegexInstance().applyRegexScripts.apply(this, arguments); }

function stripSlop(arg0) { return getHordeChatNarrationInstance().stripSlop.apply(this, arguments); }

function parseLoreKeywords(arg0) { return getHordeChatNarrationInstance().parseLoreKeywords.apply(this, arguments); }

function loreKeywordMatches(arg0, arg1) { return getHordeChatNarrationInstance().loreKeywordMatches.apply(this, arguments); }

async function buildContext(config, targetChar, messages, userText, origin = {}) {
    return chatRuntime().buildContext(...arguments);
}

async function readChatProviderReply(response, signal, onUpdate) {
    return chatRuntime().readChatProviderReply(...arguments);
}

async function handleChat(isReroll = false, specificCharId = null) {
    return chatRuntime().handleChat(...arguments);
}

async function impersonateUser() { return getHordeChatImpersonationInstance().impersonateUser.apply(this, arguments); }

function chatTransferArchive() {
    return HordeChatTransferArchive.create({
        state,
        showToast,
        saveState,
        switchView,
        renderLibrary,
        validateCharacterData,
        optimizeImage,
        isPlainObject: (...args) => isPlainObject(...args),
        safeJsonClone,
        livingClamp: (...args) => livingClamp(...args),
        getCurrentSession,
    });
}

function exportChatTranscript() {
    return chatTransferArchive().exportChatTranscript(...arguments);
}

function exportNexus() {
    return chatTransferArchive().exportNexus(...arguments);
}

function importNexus(e) {
    return chatTransferArchive().importNexus(...arguments);
}

function setupPresetImport() {
    return charEditorUI().setupPresetImport(...arguments);
}

function setupPresetEditor() {
    return charEditorUI().setupPresetEditor(...arguments);
}

function renderPresetEditor(mode = 'char') {
    return charEditorUI().renderPresetEditor(...arguments);
}

function mapTavernDataToNexus(charData) {
    return chatTransferArchive().mapTavernDataToNexus(...arguments);
}

async function importTavernPNG(file) {
    return chatTransferArchive().importTavernPNG(...arguments);
}

function summaryToMemoryRecords(arg0) { return getHordeChatEpisodicInstance().summaryToMemoryRecords.apply(this, arguments); }

function normalizePersona(persona = {}) {
    return HordePersonas.normalizePersona(persona);
}

function personaPromptText(persona) {
    return HordePersonas.personaPromptText(persona);
}

function chatPersonas() {
    return HordePersonas.create({ state, document, saveState, showToast, normalizeUploadedImage,
        get showConfirmModal() { return showConfirmModal; },
        cssColor, cssUrl, escapeHTML, getSessionForOwner, renderChat });
}

function chatPersona(session) { return chatPersonas().chatPersona(session); }

function memorySessionPersonaId(session) {
    return (Array.isArray(session?.history) ? getTimelinePersona(session) : chatPersona(session))?.id || '';
}

function setupPersonasLogic() {
    return chatPersonas().setupPersonasLogic();
}

function renderPersonasList() {
    return chatPersonas().renderPersonasList();
}

function selectPersona(id) {
    return chatPersonas().selectPersona(id);
}

function setupRoomsLogic() {
    return HordeRooms.create({ state, document, fetchRoomModelSettings, saveState, showToast, showConfirmModal, configureContextSliderForModel, updateContextSliderUI, cssUrl, escapeHTML, switchView, isChatBusy: () => chatTurnInProgress || generationController }).setupRoomsLogic();
}

function openRoomStudio(roomId = null) {
    return HordeRooms.create({ state, document, fetchRoomModelSettings, saveState, showToast, showConfirmModal, configureContextSliderForModel, updateContextSliderUI, cssUrl, escapeHTML, switchView, isChatBusy: () => chatTurnInProgress || generationController }).openRoomStudio(roomId);
}

function renderRoomLoreList() {
    return HordeRooms.create({ state, document, fetchRoomModelSettings, saveState, showToast, showConfirmModal, configureContextSliderForModel, updateContextSliderUI, cssUrl, escapeHTML, switchView, isChatBusy: () => chatTurnInProgress || generationController }).renderRoomLoreList();
}

function renderRooms() {
    return HordeRooms.create({ state, document, fetchRoomModelSettings, saveState, showToast, showConfirmModal, configureContextSliderForModel, updateContextSliderUI, cssUrl, escapeHTML, switchView, isChatBusy: () => chatTurnInProgress || generationController }).renderRooms();
}

function redactPrivateWhispers(arg0, arg1, arg2) { return getHordeChatMacrosRegexInstance().redactPrivateWhispers.apply(this, arguments); }

function unlinkChatMemoryNote(record, sessions) { return getHordeChatEpisodicInstance().unlinkChatMemoryNote(record, sessions); }

function stripChatLedgerEntry(arg0, arg1) { return getHordeChatEpisodicInstance().stripChatLedgerEntry.apply(this, arguments); }

function invalidateEpisodicFrom(arg0, arg1) { return getHordeChatEpisodicInstance().invalidateEpisodicFrom.apply(this, arguments); }

function trimToLastSentence(arg0) { return getHordeChatEpisodicInstance().trimToLastSentence.apply(this, arguments); }

async function consolidateSessionEpisodicMemory(arg0, arg1) { return getHordeChatEpisodicInstance().consolidateSessionEpisodicMemory.apply(this, arguments); }

function parseStructuredChatMemory(arg0) { return getHordeChatEpisodicInstance().parseStructuredChatMemory.apply(this, arguments); }

async function consolidateSessionEpisodicMemoryRun(arg0, arg1) { return getHordeChatEpisodicInstance().consolidateSessionEpisodicMemoryRun.apply(this, arguments); }
