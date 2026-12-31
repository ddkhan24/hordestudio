/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getWorldEditorControllerInstance;

function getWorldEditorController() {
    if (!getWorldEditorControllerInstance) getWorldEditorControllerInstance = HordeWorldEditorController.create({
        get HordeDB() { return HordeDB; },
        get WORLD_MEDIA_SCHEMA_VERSION() { return WORLD_MEDIA_SCHEMA_VERSION; },
        get WORLD_WEEKDAYS() { return WORLD_WEEKDAYS; },
        get addWorldEntity() { return addWorldEntity; },
        get addWorldFaction() { return addWorldFaction; },
        get addWorldItem() { return addWorldItem; },
        get addWorldLocation() { return addWorldLocation; },
        get addWorldLore() { return addWorldLore; },
        get addWorldMediaAsset() { return addWorldMediaAsset; },
        get addWorldStartingLife() { return addWorldStartingLife; },
        get addWorldStartingQuest() { return addWorldStartingQuest; },
        get addWorldStat() { return addWorldStat; },
        get applyWorldRuleProfile() { return applyWorldRuleProfile; },
        get assertBackupSourceRevision() { return assertBackupSourceRevision; },
        get calibrationPassState() { return calibrationPassState; },
        set calibrationPassState(value) { calibrationPassState = value; },
        get clearGeneratedWorldStructure() { return clearGeneratedWorldStructure; },
        get companionImageModelFallback() { return companionImageModelFallback; },
        get configureContextSliderForModel() { return configureContextSliderForModel; },
        get cssUrl() { return cssUrl; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get ensureWorldLoreModules() { return ensureWorldLoreModules; },
        get enterWorld() { return enterWorld; },
        get escapeHTML() { return escapeHTML; },
        get fetchModelData() { return fetchModelData; },
        get formatByteSize() { return formatByteSize; },
        get formatWorldMapType() { return formatWorldMapType; },
        get generateNpcSchedule() { return generateNpcSchedule; },
        get generateWorldMapSkin() { return generateWorldMapSkin; },
        get generateWorldStructure() { return generateWorldStructure; },
        get getAllPresets() { return getAllPresets; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get inferWorldMapType() { return inferWorldMapType; },
        get lastPersistedWorldManifests() { return lastPersistedWorldManifests; },
        set lastPersistedWorldManifests(value) { lastPersistedWorldManifests = value; },
        get livingWorldFileRequest() { return livingWorldFileRequest; },
        get livingWorldFileServiceAvailable() { return livingWorldFileServiceAvailable; },
        get loadWorldGameRuleControls() { return loadWorldGameRuleControls; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizeMigratedWorldInstance() { return normalizeMigratedWorldInstance; },
        get normalizeUploadedImage() { return normalizeUploadedImage; },
        get normalizeWorldAgentConfig() { return normalizeWorldAgentConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldKernelConfig() { return normalizeWorldKernelConfig; },
        get normalizeWorldPresentation() { return normalizeWorldPresentation; },
        get normalizeWorldSandboxConfig() { return normalizeWorldSandboxConfig; },
        get normalizeWorldStartingQuests() { return normalizeWorldStartingQuests; },
        get openRouterModels() { return openRouterModels; },
        set openRouterModels(value) { openRouterModels = value; },
        get optimizeImage() { return optimizeImage; },
        get pendingWorldSnapshotBackups() { return pendingWorldSnapshotBackups; },
        get pendingWorldStructureSync() { return pendingWorldStructureSync; },
        set pendingWorldStructureSync(value) { pendingWorldStructureSync = value; },
        get pendingWorldStructureSyncWorld() { return pendingWorldStructureSyncWorld; },
        set pendingWorldStructureSyncWorld(value) { pendingWorldStructureSyncWorld = value; },
        get populateModelInfoCard() { return populateModelInfoCard; },
        get providerDisplayName() { return providerDisplayName; },
        get pruneWorldMediaAssets() { return pruneWorldMediaAssets; },
        get queueWorldStructureSync() { return queueWorldStructureSync; },
        get rankCompanionImageModels() { return rankCompanionImageModels; },
        get renderCompanionSearchResults() { return renderCompanionSearchResults; },
        get renderWorldArchitectAgent() { return renderWorldArchitectAgent; },
        get renderWorldArchitectMap() { return renderWorldArchitectMap; },
        get renderWorldAudit() { return renderWorldAudit; },
        get renderWorldEntities() { return renderWorldEntities; },
        get renderWorldFactions() { return renderWorldFactions; },
        get renderWorldItems() { return renderWorldItems; },
        get renderWorldLocations() { return renderWorldLocations; },
        get renderWorldLore() { return renderWorldLore; },
        get renderWorldLoreModelControls() { return renderWorldLoreModelControls; },
        get renderWorldRegionInspector() { return renderWorldRegionInspector; },
        get renderWorldSandboxStudio() { return renderWorldSandboxStudio; },
        get renderWorldScheduler() { return renderWorldScheduler; },
        get renderWorldStructureStatus() { return renderWorldStructureStatus; },
        get renderWorldStudioStartingQuests() { return renderWorldStudioStartingQuests; },
        get renderWorldStudioStats() { return renderWorldStudioStats; },
        get requestKokoroVoiceTags() { return requestKokoroVoiceTags; },
        get requireArray() { return requireArray; },
        get requirePlainObject() { return requirePlainObject; },
        get requireSafeId() { return requireSafeId; },
        get requireString() { return requireString; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get saveStateInFlight() { return saveStateInFlight; },
        set saveStateInFlight(value) { saveStateInFlight = value; },
        get saveWorldGameRuleControls() { return saveWorldGameRuleControls; },
        get saveWorldsState() { return saveWorldsState; },
        get setCompanionSearchOpen() { return setCompanionSearchOpen; },
        get setupWorldArchitectLogic() { return setupWorldArchitectLogic; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get stopWorldSpeech() { return stopWorldSpeech; },
        get switchView() { return switchView; },
        get syncEditedWorldStructure() { return syncEditedWorldStructure; },
        get syncWorldStudioStatsFromDOM() { return syncWorldStudioStatsFromDOM; },
        get updateContextSliderUI() { return updateContextSliderUI; },
        get updatePresetCompatibilityHint() { return updatePresetCompatibilityHint; },
        get updateReasoningVisibility() { return updateReasoningVisibility; },
        get updateWorldTokenCount() { return updateWorldTokenCount; },
        get upgradeWorldSchemaData() { return upgradeWorldSchemaData; },
        get validatePresetData() { return validatePresetData; },
        get validateWorldData() { return validateWorldData; },
        get validateWorldStartingQuestDrafts() { return validateWorldStartingQuestDrafts; },
        get verifyWorldPersisted() { return verifyWorldPersisted; },
        get worldDirectoryRecord() { return worldDirectoryRecord; },
        get worldLoadWarnings() { return worldLoadWarnings; },
        get worldLocationLineage() { return worldLocationLineage; },
        get worldMediaDirty() { return worldMediaDirty; },
        set worldMediaDirty(value) { worldMediaDirty = value; },
        get worldMediaSource() { return worldMediaSource; },
        get worldMediaSummary() { return worldMediaSummary; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        set worldMutationInProgress(value) { worldMutationInProgress = value; },
        get worldRecordInspector() { return worldRecordInspector; },
        get worldSaveInFlight() { return worldSaveInFlight; },
        set worldSaveInFlight(value) { worldSaveInFlight = value; },
        get worldSpeechRun() { return worldSpeechRun; },
        set worldSpeechRun(value) { worldSpeechRun = value; },
        get worldTurnInProgress() { return worldTurnInProgress; },
        set worldTurnInProgress(value) { worldTurnInProgress = value; },
        get worldVisualModelSearchRenderId() { return worldVisualModelSearchRenderId; },
        set worldVisualModelSearchRenderId(value) { worldVisualModelSearchRenderId = value; },
        get worldVisualProvider() { return worldVisualProvider; },
        get writeLivingWorldFile() { return writeLivingWorldFile; },
    });
    return getWorldEditorControllerInstance;
}

let getWorldEditorDefinitionInstance;

function getWorldEditorDefinition() {
    if (!getWorldEditorDefinitionInstance) getWorldEditorDefinitionInstance = HordeWorldEditorDefinition.create({
        get WORLD_DIRECTORY_DEPTHS() { return WORLD_DIRECTORY_DEPTHS; },
        get WORLD_MEDIA_ASSET_BYTES_LIMIT() { return WORLD_MEDIA_ASSET_BYTES_LIMIT; },
        get WORLD_MEDIA_ASSET_LIMIT() { return WORLD_MEDIA_ASSET_LIMIT; },
        get WORLD_RULE_MODULE_KEYS() { return WORLD_RULE_MODULE_KEYS; },
        get WORLD_RULE_PROFILES() { return WORLD_RULE_PROFILES; },
        get WORLD_SCHEMA_LABEL() { return WORLD_SCHEMA_LABEL; },
        get WORLD_SCHEMA_VERSION() { return WORLD_SCHEMA_VERSION; },
        get WORLD_TRAVEL_MODES() { return WORLD_TRAVEL_MODES; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get ensureWorldLoreModules() { return ensureWorldLoreModules; },
        get findFuzzyLocation() { return findFuzzyLocation; },
        get getExitTargetName() { return getExitTargetName; },
        get getLocationRef() { return getLocationRef; },
        get inferWorldMapType() { return inferWorldMapType; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get pendingWorldStructureSync() { return pendingWorldStructureSync; },
        set pendingWorldStructureSync(value) { pendingWorldStructureSync = value; },
        get pendingWorldStructureSyncWorld() { return pendingWorldStructureSyncWorld; },
        set pendingWorldStructureSyncWorld(value) { pendingWorldStructureSyncWorld = value; },
        get renderWorldStructureStatus() { return renderWorldStructureStatus; },
        get requireArray() { return requireArray; },
        get requirePlainObject() { return requirePlainObject; },
        get requireSafeId() { return requireSafeId; },
        get requireString() { return requireString; },
        get safeJsonClone() { return safeJsonClone; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get validateLorebook() { return validateLorebook; },
        get worldStructureSyncRevision() { return worldStructureSyncRevision; },
        set worldStructureSyncRevision(value) { worldStructureSyncRevision = value; },
    });
    return getWorldEditorDefinitionInstance;
}

let getWorldEditorLocationsUiInstance;

function getWorldEditorLocationsUi() {
    if (!getWorldEditorLocationsUiInstance) getWorldEditorLocationsUiInstance = HordeWorldEditorLocationsUi.create({
        get WORLD_STUDIO_PAGE_SIZE() { return WORLD_STUDIO_PAGE_SIZE; },
        get WORLD_TRAVEL_MODES() { return WORLD_TRAVEL_MODES; },
        get addWorldMediaAsset() { return addWorldMediaAsset; },
        get closeWorldRecordInspector() { return closeWorldRecordInspector; },
        get cssUrl() { return cssUrl; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get escapeHTML() { return escapeHTML; },
        get formatWorldMapType() { return formatWorldMapType; },
        get formatWorldTravelMode() { return formatWorldTravelMode; },
        get generateWorldLocationBackground() { return generateWorldLocationBackground; },
        get getExitDirection() { return getExitDirection; },
        get getExitTargetName() { return getExitTargetName; },
        get getLocationRef() { return getLocationRef; },
        get inferWorldMapType() { return inferWorldMapType; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get normalizeWorldDirectoryData() { return normalizeWorldDirectoryData; },
        get normalizeWorldTravelMode() { return normalizeWorldTravelMode; },
        get openWorldRecordInspector() { return openWorldRecordInspector; },
        get pruneWorldMediaAssets() { return pruneWorldMediaAssets; },
        get queueWorldStructureSync() { return queueWorldStructureSync; },
        get readImageFile() { return readImageFile; },
        get renderWorldArchitectMap() { return renderWorldArchitectMap; },
        get renderWorldEntities() { return renderWorldEntities; },
        get renderWorldFactions() { return renderWorldFactions; },
        get renderWorldSecrets() { return renderWorldSecrets; },
        get renderWorldStudio() { return renderWorldStudio; },
        get setWorldInspectorTab() { return setWorldInspectorTab; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get updateWorldTokenCount() { return updateWorldTokenCount; },
        get worldDirectoryRecord() { return worldDirectoryRecord; },
        get worldDirectorySlug() { return worldDirectorySlug; },
        get worldDirectoryUsedBy() { return worldDirectoryUsedBy; },
        get worldLocationDirectChildren() { return worldLocationDirectChildren; },
        get worldLocationLineage() { return worldLocationLineage; },
        get worldMediaSource() { return worldMediaSource; },
        get worldRecordInspector() { return worldRecordInspector; },
        get worldStudioListState() { return worldStudioListState; },
    });
    return getWorldEditorLocationsUiInstance;
}

let getWorldEditorEntitiesUiInstance;

function getWorldEditorEntitiesUi() {
    if (!getWorldEditorEntitiesUiInstance) getWorldEditorEntitiesUiInstance = HordeWorldEditorEntitiesUi.create({
        get WORLD_DIRECTORY_DEPTHS() { return WORLD_DIRECTORY_DEPTHS; },
        get apiBase() { return apiBase; },
        get authHeaders() { return authHeaders; },
        get extractJSON() { return extractJSON; },
        get hasApiCredentials() { return hasApiCredentials; },
        get addWorldMediaAsset() { return addWorldMediaAsset; },
        get closeWorldRecordInspector() { return closeWorldRecordInspector; },
        get cssUrl() { return cssUrl; },
        get ensureWorldDirectoryState() { return ensureWorldDirectoryState; },
        get escapeHTML() { return escapeHTML; },
        get generateAgendaBeats() { return generateAgendaBeats; },
        get generateNpcVoiceFromPersona() { return generateNpcVoiceFromPersona; },
        get generateWorldNpcPortrait() { return generateWorldNpcPortrait; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getLocationRef() { return getLocationRef; },
        get mergeWorldGroupRecords() { return mergeWorldGroupRecords; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get normalizeUploadedImage() { return normalizeUploadedImage; },
        get openWorldRecordInspector() { return openWorldRecordInspector; },
        get pruneWorldMediaAssets() { return pruneWorldMediaAssets; },
        get relationshipKey() { return relationshipKey; },
        get removeWorldGroupRecord() { return removeWorldGroupRecord; },
        get renderWorldFactions() { return renderWorldFactions; },
        get safeJsonClone() { return safeJsonClone; },
        get saveWorld() { return saveWorld; },
        get setWorldInspectorTab() { return setWorldInspectorTab; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get uniqueWorldRecordId() { return uniqueWorldRecordId; },
        get worldDirectorySlug() { return worldDirectorySlug; },
        get worldDirectoryUsedBy() { return worldDirectoryUsedBy; },
        get worldLocalTTS() { return worldLocalTTS; },
        get worldMediaSource() { return worldMediaSource; },
        get worldRecordInspector() { return worldRecordInspector; },
        get worldStudioListState() { return worldStudioListState; },
    });
    return getWorldEditorEntitiesUiInstance;
}

let getWorldEditorMapUiInstance;

function getWorldEditorMapUi() {
    if (!getWorldEditorMapUiInstance) getWorldEditorMapUiInstance = HordeWorldEditorMapUi.create({
        get WORLD_MAP_TYPES() { return WORLD_MAP_TYPES; },
        get openWorldRecordInspector() { return openWorldRecordInspector; },
        get createWorldLocationRecord() { return createWorldLocationRecord; },
        get cssUrl() { return cssUrl; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get getExitTargetName() { return getExitTargetName; },
        get queueWorldStructureSync() { return queueWorldStructureSync; },
        get renderWorldLocations() { return renderWorldLocations; },
        get state() { return state; },
        set state(value) { state = value; },
        get updateWorldTokenCount() { return updateWorldTokenCount; },
        get upsertWorldTravelConnection() { return upsertWorldTravelConnection; },
        get worldMediaSource() { return worldMediaSource; },
        get worldRecordInspector() { return worldRecordInspector; },
        get worldStudioListState() { return worldStudioListState; },
    });
    return getWorldEditorMapUiInstance;
}

let getWorldEditorSocietyUiInstance;

function getWorldEditorSocietyUi() {
    if (!getWorldEditorSocietyUiInstance) getWorldEditorSocietyUiInstance = HordeWorldEditorSocietyUi.create({
        get FACTION_ALLY_AT() { return FACTION_ALLY_AT; },
        get FACTION_HOSTILE_AT() { return FACTION_HOSTILE_AT; },
        get FACTION_STATUSES() { return FACTION_STATUSES; },
        get apiBase() { return apiBase; },
        get authHeaders() { return authHeaders; },
        get escapeHTML() { return escapeHTML; },
        get extractJSON() { return extractJSON; },
        get findFuzzyLocation() { return findFuzzyLocation; },
        get hasApiCredentials() { return hasApiCredentials; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get normalizeWorldFaction() { return normalizeWorldFaction; },
        get normalizeWorldSandboxConfig() { return normalizeWorldSandboxConfig; },
        get renderWorldEntities() { return renderWorldEntities; },
        get renderWorldLore() { return renderWorldLore; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get updateWorldTokenCount() { return updateWorldTokenCount; },
    });
    return getWorldEditorSocietyUiInstance;
}

let getWorldEditorLoreUiInstance;

function getWorldEditorLoreUi() {
    if (!getWorldEditorLoreUiInstance) getWorldEditorLoreUiInstance = HordeWorldEditorLoreUi.create({
        get apiBase() { return apiBase; },
        get authHeaders() { return authHeaders; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get escapeHTML() { return escapeHTML; },
        get extractJSON() { return extractJSON; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getOpenRouterModels() { return getOpenRouterModels; },
        get hasApiCredentials() { return hasApiCredentials; },
        get isLocalProvider() { return isLocalProvider; },
        get localGenerationIdleTimeoutMs() { return localGenerationIdleTimeoutMs; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get worldForSession() { return worldForSession; },
        get worldLoreContextSnapshots() { return worldLoreContextSnapshots; },
        get worldLoreGeneration() { return worldLoreGeneration; },
        set worldLoreGeneration(value) { worldLoreGeneration = value; },
        get worldLoreLoading() { return worldLoreLoading; },
        set worldLoreLoading(value) { worldLoreLoading = value; },
        get worldStructureSyncRevision() { return worldStructureSyncRevision; },
        set worldStructureSyncRevision(value) { worldStructureSyncRevision = value; },
    });
    return getWorldEditorLoreUiInstance;
}

let getWorldEditorRulesUiInstance;

function getWorldEditorRulesUi() {
    if (!getWorldEditorRulesUiInstance) getWorldEditorRulesUiInstance = HordeWorldEditorRulesUi.create({
        get QUEST_OBJECTIVE_TYPES() { return QUEST_OBJECTIVE_TYPES; },
        get WORLD_RULE_MODULE_KEYS() { return WORLD_RULE_MODULE_KEYS; },
        get WORLD_RULE_PROFILES() { return WORLD_RULE_PROFILES; },
        get escapeHTML() { return escapeHTML; },
        get normalizeWorldCapabilities() { return normalizeWorldCapabilities; },
        get normalizeWorldDiceConfig() { return normalizeWorldDiceConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get parseWorldCapabilityLines() { return parseWorldCapabilityLines; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get updateWorldTokenCount() { return updateWorldTokenCount; },
        get worldCapabilityLines() { return worldCapabilityLines; },
        get worldRuleProfileDescription() { return worldRuleProfileDescription; },
        get worldStatRollConfig() { return worldStatRollConfig; },
    });
    return getWorldEditorRulesUiInstance;
}

let getWorldArchitectInstance;

function getWorldArchitect() {
    if (!getWorldArchitectInstance) getWorldArchitectInstance = HordeWorldArchitect.create({
        get WORLD_ARCHITECT_EXACT_TYPES() { return WORLD_ARCHITECT_EXACT_TYPES; },
        get WORLD_ARCHITECT_MAP_TYPES() { return WORLD_ARCHITECT_MAP_TYPES; },
        get WORLD_ARCHITECT_OPERATION_TYPES() { return WORLD_ARCHITECT_OPERATION_TYPES; },
        get WORLD_ARCHITECT_POLICIES() { return WORLD_ARCHITECT_POLICIES; },
        get apiBase() { return apiBase; },
        get attributionHeaders() { return attributionHeaders; },
        get authHeaders() { return authHeaders; },
        get buildWorldLintReport() { return buildWorldLintReport; },
        get cloudProviderName() { return cloudProviderName; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get ensureWorldLoreModules() { return ensureWorldLoreModules; },
        get escapeHTML() { return escapeHTML; },
        get getExitTargetName() { return getExitTargetName; },
        get getLocationRef() { return getLocationRef; },
        get getOpenRouterModels() { return getOpenRouterModels; },
        get hasApiCredentials() { return hasApiCredentials; },
        get isLocalProvider() { return isLocalProvider; },
        get mergeWorldGroupRecords() { return mergeWorldGroupRecords; },
        get modelCatalogFetchedAt() { return modelCatalogFetchedAt; },
        set modelCatalogFetchedAt(value) { modelCatalogFetchedAt = value; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get openWorldStudio() { return openWorldStudio; },
        get rankStructuredModels() { return rankStructuredModels; },
        get removeWorldGroupRecord() { return removeWorldGroupRecord; },
        get safeJsonClone() { return safeJsonClone; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get structuredModelFor() { return structuredModelFor; },
        get upsertWorldTravelConnection() { return upsertWorldTravelConnection; },
        get validateWorldData() { return validateWorldData; },
        get validateWorldReferences() { return validateWorldReferences; },
        get verifyWorldPersisted() { return verifyWorldPersisted; },
        get worldDirectoryHealth() { return worldDirectoryHealth; },
        get worldDirectorySlug() { return worldDirectorySlug; },
    });
    return getWorldArchitectInstance;
}

let getWorldCalibrationInstance;

function getWorldCalibration() {
    if (!getWorldCalibrationInstance) getWorldCalibrationInstance = HordeWorldCalibration.create({
        get CALIBRATION_BATCH_SIZES() { return CALIBRATION_BATCH_SIZES; },
        get CALIBRATION_PASSES() { return CALIBRATION_PASSES; },
        get REASONING_PARAM_FLAGS() { return REASONING_PARAM_FLAGS; },
        get SOCIETY_PAIR_CAP() { return SOCIETY_PAIR_CAP; },
        get SOCIETY_SMALL_CAST() { return SOCIETY_SMALL_CAST; },
        get STRUCTURED_MIN_OUTPUT_TOKENS() { return STRUCTURED_MIN_OUTPUT_TOKENS; },
        get STRUCTURED_PARAM_FLAGS() { return STRUCTURED_PARAM_FLAGS; },
        get WORLD_DIRECTORY_DEPTHS() { return WORLD_DIRECTORY_DEPTHS; },
        get WORLD_MAP_TYPES() { return WORLD_MAP_TYPES; },
        get apiBase() { return apiBase; },
        get attributionHeaders() { return attributionHeaders; },
        get authHeaders() { return authHeaders; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get formatWorldMapType() { return formatWorldMapType; },
        get getAllPresets() { return getAllPresets; },
        get getExitDirection() { return getExitDirection; },
        get getExitTargetName() { return getExitTargetName; },
        get getLocationRef() { return getLocationRef; },
        get getOppositeDirection() { return getOppositeDirection; },
        get getOrderedPresetPrompts() { return getOrderedPresetPrompts; },
        get hasApiCredentials() { return hasApiCredentials; },
        get isPresetPromptEnabled() { return isPresetPromptEnabled; },
        get isValidScheduleTime() { return isValidScheduleTime; },
        get normalizeWorldAgentConfig() { return normalizeWorldAgentConfig; },
        get normalizeWorldFaction() { return normalizeWorldFaction; },
        get readWorldRelationships() { return readWorldRelationships; },
        get relationshipKey() { return relationshipKey; },
        get renderWorldEntities() { return renderWorldEntities; },
        get safeJsonClone() { return safeJsonClone; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get worldDirectorySlug() { return worldDirectorySlug; },
        get worldRegionTravelLinks() { return worldRegionTravelLinks; },
    });
    return getWorldCalibrationInstance;
}

let getWorldCalibrationUiInstance;

function getWorldCalibrationUi() {
    if (!getWorldCalibrationUiInstance) getWorldCalibrationUiInstance = HordeWorldCalibrationUi.create({
        get AI_AUDIT_FIELD_WHITELIST() { return AI_AUDIT_FIELD_WHITELIST; },
        get CALIBRATION_PASSES() { return CALIBRATION_PASSES; },
        get apiBase() { return apiBase; },
        get applyCalibrationFinding() { return applyCalibrationFinding; },
        get authHeaders() { return authHeaders; },
        get buildWorldLintReport() { return buildWorldLintReport; },
        get calibrateStructuralFindings() { return calibrateStructuralFindings; },
        get calibrationPassState() { return calibrationPassState; },
        set calibrationPassState(value) { calibrationPassState = value; },
        get cloudProviderName() { return cloudProviderName; },
        get escapeHTML() { return escapeHTML; },
        get extractJSON() { return extractJSON; },
        get findFuzzyLocation() { return findFuzzyLocation; },
        get getAllPresets() { return getAllPresets; },
        get getLocationRef() { return getLocationRef; },
        get getOpenRouterModels() { return getOpenRouterModels; },
        get hasApiCredentials() { return hasApiCredentials; },
        get isLocalProvider() { return isLocalProvider; },
        get modelCatalogSource() { return modelCatalogSource; },
        set modelCatalogSource(value) { modelCatalogSource = value; },
        get openRouterModels() { return openRouterModels; },
        set openRouterModels(value) { openRouterModels = value; },
        get openWorldStudio() { return openWorldStudio; },
        get rankStructuredModels() { return rankStructuredModels; },
        get renderWorldMigrationSection() { return renderWorldMigrationSection; },
        get renderWorldStudio() { return renderWorldStudio; },
        get resolveNpcId() { return resolveNpcId; },
        get runCalibrationPass() { return runCalibrationPass; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get simulateWorldAutonomyHealth() { return simulateWorldAutonomyHealth; },
        get state() { return state; },
        set state(value) { state = value; },
        get structuredModelFor() { return structuredModelFor; },
        get updateWorldTokenCount() { return updateWorldTokenCount; },
        get validateWorldReferences() { return validateWorldReferences; },
        get wireWorldLoreModelCheck() { return wireWorldLoreModelCheck; },
        get wireWorldMigrationControls() { return wireWorldMigrationControls; },
        get worldDirectoryHealth() { return worldDirectoryHealth; },
    });
    return getWorldCalibrationUiInstance;
}

let getWorldEditorMigrationUiInstance;

function getWorldEditorMigrationUi() {
    if (!getWorldEditorMigrationUiInstance) getWorldEditorMigrationUiInstance = HordeWorldEditorMigrationUi.create({
        get WORLD_SCHEMA_LABEL() { return WORLD_SCHEMA_LABEL; },
        get WORLD_SCHEMA_VERSION() { return WORLD_SCHEMA_VERSION; },
        get escapeHTML() { return escapeHTML; },
        get getLocationRef() { return getLocationRef; },
        get renderWorldAudit() { return renderWorldAudit; },
        get renderWorldStudio() { return renderWorldStudio; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get upgradeWorldSchemaData() { return upgradeWorldSchemaData; },
        get validateWorldData() { return validateWorldData; },
        get verifyWorldPersisted() { return verifyWorldPersisted; },
        get worldMediaDirty() { return worldMediaDirty; },
        set worldMediaDirty(value) { worldMediaDirty = value; },
        get worldMigrationPreviewState() { return worldMigrationPreviewState; },
        set worldMigrationPreviewState(value) { worldMigrationPreviewState = value; },
        get worldSchemaVersion() { return worldSchemaVersion; },
    });
    return getWorldEditorMigrationUiInstance;
}

let getWorldEditorBuilderUiInstance;

function getWorldEditorBuilderUi() {
    if (!getWorldEditorBuilderUiInstance) getWorldEditorBuilderUiInstance = HordeWorldEditorBuilderUi.create({
        get apiBase() { return apiBase; },
        get attributionHeaders() { return attributionHeaders; },
        get authHeaders() { return authHeaders; },
        get cloudProviderName() { return cloudProviderName; },
        get displayJSONErrorDiagnostic() { return displayJSONErrorDiagnostic; },
        get extractJSON() { return extractJSON; },
        get hasApiCredentials() { return hasApiCredentials; },
        get normalizeBuilderEntityLocations() { return normalizeBuilderEntityLocations; },
        get openRouterModels() { return openRouterModels; },
        set openRouterModels(value) { openRouterModels = value; },
        get openWorldStudio() { return openWorldStudio; },
        get safeJsonClone() { return safeJsonClone; },
        get saveWorld() { return saveWorld; },
        get setBuilderStep() { return setBuilderStep; },
        get showToast() { return showToast; },
        get state() { return state; },
        set state(value) { state = value; },
        get validateWorldData() { return validateWorldData; },
        get validateWorldPathways() { return validateWorldPathways; },
        get verifyModelCapabilities() { return verifyModelCapabilities; },
        get worldArchitectIndex() { return worldArchitectIndex; },
        get worldDirectorySlug() { return worldDirectorySlug; },
    });
    return getWorldEditorBuilderUiInstance;
}

function normalizeBuilderEntityLocations(generated) {
    return getWorldEditorDefinition().normalizeBuilderEntityLocations.apply(this, arguments);
}

function validateWorldData(value) {
    return getWorldEditorDefinition().validateWorldData.apply(this, arguments);
}

function validateWorldPathways(world) {
    return getWorldEditorDefinition().validateWorldPathways.apply(this, arguments);
}

function setupWorldsLogic() {
    return getWorldEditorController().setupWorldsLogic.apply(this, arguments);
}

function createNewWorld() {
    return getWorldEditorController().createNewWorld.apply(this, arguments);
}

function setupWorldStudioTabs() {
    return getWorldEditorController().setupWorldStudioTabs.apply(this, arguments);
}

function renderWorldStudioPanel(target) {
    return getWorldEditorController().renderWorldStudioPanel.apply(this, arguments);
}

function setupWorldStudioLogic() {
    return getWorldEditorController().setupWorldStudioLogic.apply(this, arguments);
}

function populateWorldPresetDropdown(activePresetId) {
    return getWorldEditorController().populateWorldPresetDropdown.apply(this, arguments);
}

async function importLivingWorldState(raw) {
    return getWorldEditorController().importLivingWorldState.apply(this, arguments);
}

async function saveActiveLivingWorldFile() {
    return getWorldEditorController().saveActiveLivingWorldFile.apply(this, arguments);
}

async function exportActiveLivingWorldFile() {
    return getWorldEditorController().exportActiveLivingWorldFile.apply(this, arguments);
}

async function loadLivingWorldFile() {
    return getWorldEditorController().loadLivingWorldFile.apply(this, arguments);
}

function setupWorldImport() {
    return getWorldEditorController().setupWorldImport.apply(this, arguments);
}

async function fetchWorldModelSettings() {
    return getWorldEditorController().fetchWorldModelSettings.apply(this, arguments);
}

async function generateNpcVoiceFromPersona(persona) {
    return getWorldEditorController().generateNpcVoiceFromPersona.apply(this, arguments);
}

function renderWorldVoiceSettings(world) {
    return getWorldEditorController().renderWorldVoiceSettings.apply(this, arguments);
}

function openWorldStudio() {
    return getWorldEditorController().openWorldStudio.apply(this, arguments);
}

async function saveWorld() {
    return getWorldEditorController().saveWorld.apply(this, arguments);
}

async function deleteWorld() {
    return getWorldEditorController().deleteWorld.apply(this, arguments);
}

function createWorldLocationRecord(world) {
    return getWorldEditorLocationsUi().createWorldLocationRecord.apply(this, arguments);
}

function addWorldLocation() {
    return getWorldEditorLocationsUi().addWorldLocation.apply(this, arguments);
}

function addWorldRegion() {
    return getWorldEditorLocationsUi().addWorldRegion.apply(this, arguments);
}

function isExitFormat(val) {
    return getWorldEditorLocationsUi().isExitFormat.apply(this, arguments);
}

function validateLocationRef(val) {
    return getWorldEditorLocationsUi().validateLocationRef.apply(this, arguments);
}

function checkExitTarget(exitStr) {
    return getWorldEditorLocationsUi().checkExitTarget.apply(this, arguments);
}

function updateExitAutocomplete(inputEl, loc) {
    return getWorldEditorLocationsUi().updateExitAutocomplete.apply(this, arguments);
}

function getOppositeDirection(dir) {
    return getWorldEditorLocationsUi().getOppositeDirection.apply(this, arguments);
}

function syncExitConnection(sourceLoc, exitText, isOneWay, travelTime) {
    return getWorldEditorLocationsUi().syncExitConnection.apply(this, arguments);
}

function renderWorldStudio() {
    return getWorldEditorController().renderWorldStudio.apply(this, arguments);
}

async function renderWorldVisualModelSearch(world) {
    return getWorldEditorController().renderWorldVisualModelSearch.apply(this, arguments);
}

function renderWorldVisuals() {
    return getWorldEditorController().renderWorldVisuals.apply(this, arguments);
}

function normalizeWorldTravelMode(value) {
    return getWorldEditorDefinition().normalizeWorldTravelMode.apply(this, arguments);
}

function formatWorldTravelMode(value) {
    return getWorldEditorDefinition().formatWorldTravelMode.apply(this, arguments);
}

function worldDirectorySlug(value) {
    return getWorldEditorDefinition().worldDirectorySlug.apply(this, arguments);
}

function worldSchemaVersion(world) {
    return getWorldEditorDefinition().worldSchemaVersion.apply(this, arguments);
}

function uniqueWorldRecordId(records, preferred, prefix, name) {
    return getWorldEditorDefinition().uniqueWorldRecordId.apply(this, arguments);
}

function upgradeWorldSchemaData(sourceWorld) {
    return getWorldEditorDefinition().upgradeWorldSchemaData.apply(this, arguments);
}

function upgradeBundledWorldDefinition(world) {
    return getWorldEditorDefinition().upgradeBundledWorldDefinition.apply(this, arguments);
}

function normalizeWorldDirectoryData(world) {
    return getWorldEditorDefinition().normalizeWorldDirectoryData.apply(this, arguments);
}

function worldDirectoryRecord(kind, id) {
    return getWorldEditorDefinition().worldDirectoryRecord.apply(this, arguments);
}

function worldLocationLineage(world, location) {
    return getWorldEditorDefinition().worldLocationLineage.apply(this, arguments);
}

function worldLocationDirectChildren(world, locationId) {
    return getWorldEditorDefinition().worldLocationDirectChildren.apply(this, arguments);
}

function worldDirectoryUsedBy(kind, id) {
    return getWorldEditorDefinition().worldDirectoryUsedBy.apply(this, arguments);
}

function setWorldInspectorTab(tab) {
    return getWorldEditorController().setWorldInspectorTab.apply(this, arguments);
}

function renderWorldInspectorTabs(kind, record) {
    return getWorldEditorController().renderWorldInspectorTabs.apply(this, arguments);
}

function openWorldRecordInspector(kind, id) {
    return getWorldEditorController().openWorldRecordInspector.apply(this, arguments);
}

function closeWorldRecordInspector() {
    return getWorldEditorController().closeWorldRecordInspector.apply(this, arguments);
}

function ensureWorldDirectoryState(world) {
    return getWorldEditorLocationsUi().ensureWorldDirectoryState.apply(this, arguments);
}

function getWorldStudioListPage(kind, items, searchText) {
    return getWorldEditorLocationsUi().getWorldStudioListPage.apply(this, arguments);
}

function appendWorldStudioListToolbar(container, kind, pageData, rerender, noun) {
    return getWorldEditorLocationsUi().appendWorldStudioListToolbar.apply(this, arguments);
}

function renameWorldLocationId(world, location, requestedId) {
    return getWorldEditorLocationsUi().renameWorldLocationId.apply(this, arguments);
}

function migrateWorldSessionLocationReferences(world, oldId) {
    return getWorldEditorLocationsUi().migrateWorldSessionLocationReferences.apply(this, arguments);
}

function removeWorldLocationRecord(world, locationId) {
    return getWorldEditorLocationsUi().removeWorldLocationRecord.apply(this, arguments);
}

function removeWorldGroupRecord(world, groupId) {
    return getWorldEditorLocationsUi().removeWorldGroupRecord.apply(this, arguments);
}

function mergeWorldGroupRecords(world, sourceId, targetId) {
    return getWorldEditorLocationsUi().mergeWorldGroupRecords.apply(this, arguments);
}

function worldRegionTravelLinks(world, regionId) {
    return getWorldEditorLocationsUi().worldRegionTravelLinks.apply(this, arguments);
}

function upsertWorldTravelConnection(world, origin, target) {
    return getWorldEditorLocationsUi().upsertWorldTravelConnection.apply(this, arguments);
}

function renderWorldRegionLocationTreeHTML(world, locations) {
    return getWorldEditorLocationsUi().renderWorldRegionLocationTreeHTML.apply(this, arguments);
}

function createWorldBgmPanel(record) {
    return getWorldEditorLocationsUi().createWorldBgmPanel.apply(this, arguments);
}

function renderWorldRegionInspector() {
    return getWorldEditorLocationsUi().renderWorldRegionInspector.apply(this, arguments);
}

function renderWorldLocationDirectory(world, container) {
    return getWorldEditorLocationsUi().renderWorldLocationDirectory.apply(this, arguments);
}

function renderWorldLocations() {
    return getWorldEditorLocationsUi().renderWorldLocations.apply(this, arguments);
}

function addWorldEntity() {
    return getWorldEditorEntitiesUi().addWorldEntity.apply(this, arguments);
}

function addWorldItem() {
    return getWorldEditorEntitiesUi().addWorldItem.apply(this, arguments);
}

function renderWorldSecrets(owner, container) {
    return getWorldEditorEntitiesUi().renderWorldSecrets.apply(this, arguments);
}

function updateWorldTokenCount() {
    return getWorldEditorEntitiesUi().updateWorldTokenCount.apply(this, arguments);
}

function formatWorldMapType(type) {
    return getWorldEditorMapUi().formatWorldMapType.apply(this, arguments);
}

function inferWorldMapType(location) {
    return getWorldEditorMapUi().inferWorldMapType.apply(this, arguments);
}

function inferWorldMapFloor(location) {
    return getWorldEditorMapUi().inferWorldMapFloor.apply(this, arguments);
}

function worldMapNameTokens(name) {
    return getWorldEditorMapUi().worldMapNameTokens.apply(this, arguments);
}

function getWorldMapContainerId(node, nodeById) {
    return getWorldEditorMapUi().getWorldMapContainerId.apply(this, arguments);
}

function buildSemanticWorldGraph(world) {
    return getWorldEditorMapUi().buildSemanticWorldGraph.apply(this, arguments);
}

function layoutSemanticWorldGraph(graph) {
    return getWorldEditorMapUi().layoutSemanticWorldGraph.apply(this, arguments);
}

function simplifySemanticMapPolyline(points) {
    return getWorldEditorMapUi().simplifySemanticMapPolyline.apply(this, arguments);
}

function semanticMapBoundaryPoint(position, toward) {
    return getWorldEditorMapUi().semanticMapBoundaryPoint.apply(this, arguments);
}

function semanticMapRoundedPath(points) {
    return getWorldEditorMapUi().semanticMapRoundedPath.apply(this, arguments);
}

function semanticMapSegmentIntersection(a, b, rect) {
    return getWorldEditorMapUi().semanticMapSegmentIntersection.apply(this, arguments);
}

function routeSemanticMapEdges(graph, layout) {
    return getWorldEditorMapUi().routeSemanticMapEdges.apply(this, arguments);
}

function wrapWorldMapLabel(label) {
    return getWorldEditorMapUi().wrapWorldMapLabel.apply(this, arguments);
}

function focusWorldLocationCard(locationId) {
    return getWorldEditorMapUi().focusWorldLocationCard.apply(this, arguments);
}

function renderSemanticWorldMap(container, world) {
    return getWorldEditorMapUi().renderSemanticWorldMap.apply(this, arguments);
}

function renderWorldArchitectMap() {
    return getWorldEditorMapUi().renderWorldArchitectMap.apply(this, arguments);
}

function worldStudioItemPlacement(world, entity) {
    return getWorldEditorEntitiesUi().worldStudioItemPlacement.apply(this, arguments);
}

function worldEntityDirectoryGroups(world, entities, groupBy) {
    return getWorldEditorEntitiesUi().worldEntityDirectoryGroups.apply(this, arguments);
}

function renderWorldGroupManager(world, container) {
    return getWorldEditorEntitiesUi().renderWorldGroupManager.apply(this, arguments);
}

function renderWorldEntityDirectory(world, container) {
    return getWorldEditorEntitiesUi().renderWorldEntityDirectory.apply(this, arguments);
}

function renderWorldItems() {
    return getWorldEditorEntitiesUi().renderWorldItems.apply(this, arguments);
}

function renderWorldEntities() {
    return getWorldEditorEntitiesUi().renderWorldEntities.apply(this, arguments);
}

function factionRelationLabel(score) {
    return getWorldEditorSocietyUi().factionRelationLabel.apply(this, arguments);
}

function addWorldFaction() {
    return getWorldEditorSocietyUi().addWorldFaction.apply(this, arguments);
}

function renderWorldFactions() {
    return getWorldEditorSocietyUi().renderWorldFactions.apply(this, arguments);
}

function addWorldStartingLife() {
    return getWorldEditorSocietyUi().addWorldStartingLife.apply(this, arguments);
}

function renderWorldSandboxStudio() {
    return getWorldEditorSocietyUi().renderWorldSandboxStudio.apply(this, arguments);
}

function addWorldLore() {
    return getWorldEditorSocietyUi().addWorldLore.apply(this, arguments);
}

async function ensureWorldLoreModules() {
    return getWorldEditorLoreUi().ensureWorldLoreModules.apply(this, arguments);
}

async function syncEditedWorldStructure(world) {
    return getWorldEditorDefinition().syncEditedWorldStructure.apply(this, arguments);
}

function queueWorldStructureSync(world) {
    return getWorldEditorDefinition().queueWorldStructureSync.apply(this, arguments);
}

function renderWorldStructureStatus() {
    return getWorldEditorLoreUi().renderWorldStructureStatus.apply(this, arguments);
}

async function clearGeneratedWorldStructure() {
    return getWorldEditorLoreUi().clearGeneratedWorldStructure.apply(this, arguments);
}

function worldLoreModelTimeoutMs() {
    return getWorldEditorLoreUi().worldLoreModelTimeoutMs.apply(this, arguments);
}

function worldLoreModel() {
    return getWorldEditorLoreUi().worldLoreModel.apply(this, arguments);
}

function renderWorldLoreModelControls() {
    return getWorldEditorLoreUi().renderWorldLoreModelControls.apply(this, arguments);
}

async function generateWorldStructure() {
    return getWorldEditorLoreUi().generateWorldStructure.apply(this, arguments);
}

async function suggestWorldLore(row) {
    return getWorldEditorLoreUi().suggestWorldLore.apply(this, arguments);
}

async function suggestWorldLoreBatch(world, rows, model) {
    return getWorldEditorLoreUi().suggestWorldLoreBatch.apply(this, arguments);
}

async function testWorldLoreModel(button, status) {
    return getWorldEditorLoreUi().testWorldLoreModel.apply(this, arguments);
}

function wireWorldLoreModelCheck(container) {
    return getWorldEditorLoreUi().wireWorldLoreModelCheck.apply(this, arguments);
}

async function openWorldLoreDebug() {
    return getWorldEditorLoreUi().openWorldLoreDebug.apply(this, arguments);
}

function renderWorldLore() {
    return getWorldEditorLoreUi().renderWorldLore.apply(this, arguments);
}

function addWorldStat() {
    return getWorldEditorRulesUi().addWorldStat.apply(this, arguments);
}

function parseWorldStartingQuestStatRewards(value) {
    return getWorldEditorRulesUi().parseWorldStartingQuestStatRewards.apply(this, arguments);
}

function validateWorldStartingQuestDrafts(world) {
    return getWorldEditorRulesUi().validateWorldStartingQuestDrafts.apply(this, arguments);
}

function addWorldStartingQuest() {
    return getWorldEditorRulesUi().addWorldStartingQuest.apply(this, arguments);
}

function renderWorldStudioStartingQuests() {
    return getWorldEditorRulesUi().renderWorldStudioStartingQuests.apply(this, arguments);
}

function worldItemModifierLines(item) {
    return getWorldEditorRulesUi().worldItemModifierLines.apply(this, arguments);
}

function parseWorldItemModifiers(value) {
    return getWorldEditorRulesUi().parseWorldItemModifiers.apply(this, arguments);
}

function renderWorldItemCatalogControls() {
    return getWorldEditorRulesUi().renderWorldItemCatalogControls.apply(this, arguments);
}

function openWorldItemEditor(world) {
    return getWorldEditorRulesUi().openWorldItemEditor.apply(this, arguments);
}

function loadWorldGameRuleControls(world) {
    return getWorldEditorRulesUi().loadWorldGameRuleControls.apply(this, arguments);
}

function saveWorldGameRuleControls(world) {
    return getWorldEditorRulesUi().saveWorldGameRuleControls.apply(this, arguments);
}

function syncWorldStudioStatsFromDOM(world) {
    return getWorldEditorRulesUi().syncWorldStudioStatsFromDOM.apply(this, arguments);
}

function worldStatColorHex(value) {
    return getWorldEditorRulesUi().worldStatColorHex.apply(this, arguments);
}

function renderWorldStudioStats() {
    return getWorldEditorRulesUi().renderWorldStudioStats.apply(this, arguments);
}

function renderWorlds() {
    return getWorldEditorController().renderWorlds.apply(this, arguments);
}

function validateWorldReferences(world) {
    return getWorldCalibration().validateWorldReferences.apply(this, arguments);
}

async function generateNpcSchedule(npc, world) {
    return getWorldEditorSocietyUi().generateNpcSchedule.apply(this, arguments);
}

function renderWorldScheduler() {
    return getWorldEditorSocietyUi().renderWorldScheduler.apply(this, arguments);
}

function buildWorldLintReport(world) {
    return getWorldCalibration().buildWorldLintReport.apply(this, arguments);
}

function worldArchitectSnapshot(world) {
    return getWorldArchitect().worldArchitectSnapshot.apply(this, arguments);
}

function worldArchitectFingerprint(world) {
    return getWorldArchitect().worldArchitectFingerprint.apply(this, arguments);
}

function worldArchitectRequestedCounts(request) {
    return getWorldArchitect().worldArchitectRequestedCounts.apply(this, arguments);
}

function worldArchitectCountRecords(world) {
    return getWorldArchitect().worldArchitectCountRecords.apply(this, arguments);
}

function defaultWorldArchitectPlan(world, request) {
    return getWorldArchitect().defaultWorldArchitectPlan.apply(this, arguments);
}

function normalizeWorldArchitectPlan(raw, fallback) {
    return getWorldArchitect().normalizeWorldArchitectPlan.apply(this, arguments);
}

function normalizeWorldArchitectOperation(raw) {
    return getWorldArchitect().normalizeWorldArchitectOperation.apply(this, arguments);
}

function worldArchitectOperationCounts(operations) {
    return getWorldArchitect().worldArchitectOperationCounts.apply(this, arguments);
}

function worldArchitectFind(records, ref) {
    return getWorldArchitect().worldArchitectFind.apply(this, arguments);
}

function worldArchitectApplyFields(target, fields, allowed, policy) {
    return getWorldArchitect().worldArchitectApplyFields.apply(this, arguments);
}

function applyWorldArchitectOperation(world, input) {
    return getWorldArchitect().applyWorldArchitectOperation.apply(this, arguments);
}

function stageWorldArchitectJob(world, job) {
    return getWorldArchitect().stageWorldArchitectJob.apply(this, arguments);
}

function worldArchitectIndex(world) {
    return getWorldArchitect().worldArchitectIndex.apply(this, arguments);
}

function worldArchitectExactBatchKind(batch) {
    return getWorldArchitect().worldArchitectExactBatchKind.apply(this, arguments);
}

function worldArchitectBatchIndex(world, batch) {
    return getWorldArchitect().worldArchitectBatchIndex.apply(this, arguments);
}

function worldArchitectExactBatchContract(kind, count) {
    return getWorldArchitect().worldArchitectExactBatchContract.apply(this, arguments);
}

function worldArchitectOperationArray(raw) {
    return getWorldArchitect().worldArchitectOperationArray.apply(this, arguments);
}

function parseWorldArchitectJSON(raw) {
    return getWorldArchitect().parseWorldArchitectJSON.apply(this, arguments);
}

function worldArchitectResponseCandidates(payload) {
    return getWorldArchitect().worldArchitectResponseCandidates.apply(this, arguments);
}

async function worldArchitectJSON(world, model, messages) {
    return getWorldArchitect().worldArchitectJSON.apply(this, arguments);
}

function worldArchitectSyncBasics(world) {
    return getWorldArchitect().worldArchitectSyncBasics.apply(this, arguments);
}

async function persistWorldArchitectCheckpoint(world) {
    return getWorldArchitect().persistWorldArchitectCheckpoint.apply(this, arguments);
}

async function populateWorldArchitectModels() {
    return getWorldArchitect().populateWorldArchitectModels.apply(this, arguments);
}

function worldArchitectOperationLabel(operation) {
    return getWorldArchitect().worldArchitectOperationLabel.apply(this, arguments);
}

function renderWorldArchitectAgent() {
    return getWorldArchitect().renderWorldArchitectAgent.apply(this, arguments);
}

async function planWorldArchitectJob() {
    return getWorldArchitect().planWorldArchitectJob.apply(this, arguments);
}

async function runWorldArchitectJob() {
    return getWorldArchitect().runWorldArchitectJob.apply(this, arguments);
}

async function handleWorldArchitectAction(action) {
    return getWorldArchitect().handleWorldArchitectAction.apply(this, arguments);
}

function setupWorldArchitectLogic() {
    return getWorldArchitect().setupWorldArchitectLogic.apply(this, arguments);
}

function estimateWorldPromptTokens(world, preset) {
    return getWorldCalibration().estimateWorldPromptTokens.apply(this, arguments);
}

function worldDirectoryHealth(world) {
    return getWorldCalibration().worldDirectoryHealth.apply(this, arguments);
}

function calibrateStructuralFindings(world, preset) {
    return getWorldCalibration().calibrateStructuralFindings.apply(this, arguments);
}

function applyCalibrationFinding(world, finding) {
    return getWorldCalibration().applyCalibrationFinding.apply(this, arguments);
}

function structuredCapabilityBand(model) {
    return getWorldCalibration().structuredCapabilityBand.apply(this, arguments);
}

function structuredModelPricePerMillion(model) {
    return getWorldCalibration().structuredModelPricePerMillion.apply(this, arguments);
}

function rankStructuredModels(models) {
    return getWorldCalibration().rankStructuredModels.apply(this, arguments);
}

function structuredModelFor(world) {
    return getWorldCalibration().structuredModelFor.apply(this, arguments);
}

async function generateAgendaBeats(entity, button) {
    return getWorldCalibration().generateAgendaBeats.apply(this, arguments);
}

function calibrationPairCandidates(world) {
    return getWorldCalibration().calibrationPairCandidates.apply(this, arguments);
}

function calibrationWorkUnits(world, pass) {
    return getWorldCalibration().calibrationWorkUnits.apply(this, arguments);
}

function calibrationBatches(world, pass) {
    return getWorldCalibration().calibrationBatches.apply(this, arguments);
}

function calibrationSocietyDigest(world, batch) {
    return getWorldCalibration().calibrationSocietyDigest.apply(this, arguments);
}

function calibrationLocationDigest(world, batch) {
    return getWorldCalibration().calibrationLocationDigest.apply(this, arguments);
}

function calibrationScheduleRouteGaps(world, batch) {
    return getWorldCalibration().calibrationScheduleRouteGaps.apply(this, arguments);
}

function calibrationPeopleDigest(world, batch) {
    return getWorldCalibration().calibrationPeopleDigest.apply(this, arguments);
}

function calibrationItemDigest(world, batch) {
    return getWorldCalibration().calibrationItemDigest.apply(this, arguments);
}

function buildCalibrationPrompt(world, pass, batch) {
    return getWorldCalibration().buildCalibrationPrompt.apply(this, arguments);
}

function calibrationFindingsFromStructure(world, payload) {
    return getWorldCalibration().calibrationFindingsFromStructure.apply(this, arguments);
}

function calibrationFindingsFromPeople(world, payload) {
    return getWorldCalibration().calibrationFindingsFromPeople.apply(this, arguments);
}

function calibrationFindingsFromItems(world, payload) {
    return getWorldCalibration().calibrationFindingsFromItems.apply(this, arguments);
}

function calibrationFindingsFromSociety(world, payload, carriedFactions) {
    return getWorldCalibration().calibrationFindingsFromSociety.apply(this, arguments);
}

async function runCalibrationPass(world, pass, onProgress) {
    return getWorldCalibration().runCalibrationPass.apply(this, arguments);
}

async function runCalibrationBatch(world, pass, batch, carriedFactions) {
    return getWorldCalibration().runCalibrationBatch.apply(this, arguments);
}

function parseCalibrationPayload(raw) {
    return getWorldCalibration().parseCalibrationPayload.apply(this, arguments);
}

function salvageTruncatedPayload(text, usable) {
    return getWorldCalibration().salvageTruncatedPayload.apply(this, arguments);
}

function downloadLegacyWorldBackup(world) {
    return getWorldEditorMigrationUi().downloadLegacyWorldBackup.apply(this, arguments);
}

function normalizeMigratedWorldInstance(world, instance) {
    return getWorldEditorMigrationUi().normalizeMigratedWorldInstance.apply(this, arguments);
}

function worldMigrationPreview(world) {
    return getWorldEditorMigrationUi().worldMigrationPreview.apply(this, arguments);
}

function renderWorldMigrationSection(world) {
    return getWorldEditorMigrationUi().renderWorldMigrationSection.apply(this, arguments);
}

function wireWorldMigrationControls(world) {
    return getWorldEditorMigrationUi().wireWorldMigrationControls.apply(this, arguments);
}

function wireCalibrationControls(world, calibration, container) {
    return getWorldCalibrationUi().wireCalibrationControls.apply(this, arguments);
}

function renderCalibrationPassFindings(world, host) {
    return getWorldCalibrationUi().renderCalibrationPassFindings.apply(this, arguments);
}

function simulateWorldAutonomyHealth(world) {
    return getWorldCalibration().simulateWorldAutonomyHealth.apply(this, arguments);
}

function renderWorldAutonomyHealthResult(world, host) {
    return getWorldCalibrationUi().renderWorldAutonomyHealthResult.apply(this, arguments);
}

function renderWorldAudit() {
    return getWorldCalibrationUi().renderWorldAudit.apply(this, arguments);
}

function serializeWorldForAudit(world) {
    return getWorldCalibrationUi().serializeWorldForAudit.apply(this, arguments);
}

function buildWorldAuditPayloads(world) {
    return getWorldCalibrationUi().buildWorldAuditPayloads.apply(this, arguments);
}

function parseAuditFindings(raw) {
    return getWorldCalibrationUi().parseAuditFindings.apply(this, arguments);
}

async function runAIWorldAudit() {
    return getWorldCalibrationUi().runAIWorldAudit.apply(this, arguments);
}

function applyAIWorldFix(world, f) {
    return getWorldCalibrationUi().applyAIWorldFix.apply(this, arguments);
}

function setupWorldBuilderModelControl() {
    return getWorldEditorBuilderUi().setupWorldBuilderModelControl.apply(this, arguments);
}

function setupWorldBuilderActions() {
    return getWorldEditorBuilderUi().setupWorldBuilderActions.apply(this, arguments);
}

function setupWorldBuilderRecovery() {
    return getWorldEditorBuilderUi().setupWorldBuilderRecovery.apply(this, arguments);
}
