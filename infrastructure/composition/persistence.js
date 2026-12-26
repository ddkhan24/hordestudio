/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeEmbeddingServiceInstanceCache;

function getHordeEmbeddingServiceInstance() {
    if (!getHordeEmbeddingServiceInstanceCache) getHordeEmbeddingServiceInstanceCache = HordeEmbeddingService.create({
        get embeddingApiBase() { return embeddingApiBase; },
        get embeddingAuthHeaders() { return embeddingAuthHeaders; },
        get hasEmbeddingCredentials() { return hasEmbeddingCredentials; },
        get state() { return state; },
    });
    return getHordeEmbeddingServiceInstanceCache;
}

let getHordeAppPersistenceInstanceCache;

function getHordeAppPersistenceInstance() {
    if (!getHordeAppPersistenceInstanceCache) getHordeAppPersistenceInstanceCache = HordeAppPersistence.create({
        get applyNarratedPresence() { return applyNarratedPresence; },
        get chatMemoryMigrationDirty() { return chatMemoryMigrationDirty; },
        set chatMemoryMigrationDirty(__hordeExtractValue___________________________) { chatMemoryMigrationDirty = __hordeExtractValue___________________________; },
        get commitWorldMigrationAware() { return commitWorldMigrationAware; },
        get cssColor() { return cssColor; },
        get ensureComfyWorkflowProfiles() { return ensureComfyWorkflowProfiles; },
        get getAllPresets() { return getAllPresets; },
        get globalSettingsForDevicePersistence() { return globalSettingsForDevicePersistence; },
        get HORDE_MCP_BRIDGE_DEFAULT() { return HORDE_MCP_BRIDGE_DEFAULT; },
        get HordeDB() { return HordeDB; },
        get HordeVectorMemory() { return HordeVectorMemory; },
        get lastPersistedWorldManifests() { return lastPersistedWorldManifests; },
        set lastPersistedWorldManifests(__hordeExtractValue___________________________) { lastPersistedWorldManifests = __hordeExtractValue___________________________; },
        get LEGACY_PINNED_STARTER_CHARACTER_MODELS() { return LEGACY_PINNED_STARTER_CHARACTER_MODELS; },
        get LEGACY_PINNED_STARTER_WORLD_MODELS() { return LEGACY_PINNED_STARTER_WORLD_MODELS; },
        get loadCompanionsState() { return loadCompanionsState; },
        get loadPersistedWorldInstances() { return loadPersistedWorldInstances; },
        get loadState() { return loadState; },
        get migrateStarterModelInheritance() { return migrateStarterModelInheritance; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get normalizeChatCreatorCapabilities() { return normalizeChatCreatorCapabilities; },
        get normalizeChatHudConfig() { return normalizeChatHudConfig; },
        get normalizeChatMemoryRecord() { return normalizeChatMemoryRecord; },
        get normalizeLoopbackUrl() { return normalizeLoopbackUrl; },
        get normalizeMcpBridgeUrl() { return normalizeMcpBridgeUrl; },
        get normalizeOpenAICompatibleBase() { return normalizeOpenAICompatibleBase; },
        get normalizePersona() { return normalizePersona; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get persistedWorldInstanceIds() { return persistedWorldInstanceIds; },
        set persistedWorldInstanceIds(__hordeExtractValue___________________________) { persistedWorldInstanceIds = __hordeExtractValue___________________________; },
        get persistStateSnapshot() { return persistStateSnapshot; },
        get readGlobalSettingsMirror() { return readGlobalSettingsMirror; },
        get redactGlobalSettingsCredentials() { return redactGlobalSettingsCredentials; },
        get repairChatMemoryState() { return repairChatMemoryState; },
        get repairLoadedState() { return repairLoadedState; },
        get requirePlainObject() { return requirePlainObject; },
        get requireSafeId() { return requireSafeId; },
        get requireString() { return requireString; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get saveStateAllWorldInstancesQueued() { return saveStateAllWorldInstancesQueued; },
        set saveStateAllWorldInstancesQueued(__hordeExtractValue___________________________) { saveStateAllWorldInstancesQueued = __hordeExtractValue___________________________; },
        get saveStateAssetRecordsQueued() { return saveStateAssetRecordsQueued; },
        set saveStateAssetRecordsQueued(__hordeExtractValue___________________________) { saveStateAssetRecordsQueued = __hordeExtractValue___________________________; },
        get saveStateInFlight() { return saveStateInFlight; },
        set saveStateInFlight(__hordeExtractValue___________________________) { saveStateInFlight = __hordeExtractValue___________________________; },
        get saveStateQueued() { return saveStateQueued; },
        set saveStateQueued(__hordeExtractValue___________________________) { saveStateQueued = __hordeExtractValue___________________________; },
        get saveStateReplaceWorldLibraryQueued() { return saveStateReplaceWorldLibraryQueued; },
        set saveStateReplaceWorldLibraryQueued(__hordeExtractValue___________________________) { saveStateReplaceWorldLibraryQueued = __hordeExtractValue___________________________; },
        get SETTINGS_MIRROR_KEY() { return SETTINGS_MIRROR_KEY; },
        get showToast() { return showToast; },
        get STARTER_CHARACTERS() { return STARTER_CHARACTERS; },
        get STARTER_WORLDS() { return STARTER_WORLDS; },
        get state() { return state; },
        get THEME_DEFAULTS() { return THEME_DEFAULTS; },
        get upgradeBundledWorldDefinition() { return upgradeBundledWorldDefinition; },
        get upgradeWorldSchemaData() { return upgradeWorldSchemaData; },
        get validateCharacterData() { return validateCharacterData; },
        get validatePresetData() { return validatePresetData; },
        get validateRoomData() { return validateRoomData; },
        get validateWorldData() { return validateWorldData; },
        get WORLD_SCHEMA_VERSION() { return WORLD_SCHEMA_VERSION; },
        get worldLoadWarnings() { return worldLoadWarnings; },
        get worldMediaDirty() { return worldMediaDirty; },
        set worldMediaDirty(__hordeExtractValue___________________________) { worldMediaDirty = __hordeExtractValue___________________________; },
        get worldRecordsForPersistence() { return worldRecordsForPersistence; },
        get worldSchemaVersion() { return worldSchemaVersion; },
        get writeGlobalSettingsMirror() { return writeGlobalSettingsMirror; },
    });
    return getHordeAppPersistenceInstanceCache;
}

let getHordeFullBackupInstanceCache;

function getHordeFullBackupInstance() {
    if (!getHordeFullBackupInstanceCache) getHordeFullBackupInstanceCache = HordeFullBackup.create({
        get assertBackupSourceRevision() { return assertBackupSourceRevision; },
        get chatTurnInProgress() { return chatTurnInProgress; },
        get clearStorageFailureBanner() { return clearStorageFailureBanner; },
        get DB_NAME() { return DB_NAME; },
        get formatByteSize() { return formatByteSize; },
        get generationController() { return generationController; },
        get hasUnsettledCompanionWork() { return hasUnsettledCompanionWork; },
        get HordeDB() { return HordeDB; },
        get inMemoryBackupPayload() { return inMemoryBackupPayload; },
        get mcpBridgeBase() { return mcpBridgeBase; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get portableCompanionTimelineState() { return portableCompanionTimelineState; },
        get redactGlobalSettingsCredentials() { return redactGlobalSettingsCredentials; },
        get requireArray() { return requireArray; },
        get requirePlainObject() { return requirePlainObject; },
        get requireSafeId() { return requireSafeId; },
        get requireString() { return requireString; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get saveStateInFlight() { return saveStateInFlight; },
        get showConfirmModal() { return showConfirmModal; },
        get showStorageFailureBanner() { return showStorageFailureBanner; },
        get showToast() { return showToast; },
        get state() { return state; },
        get validateBackupData() { return validateBackupData; },
        get validateCharacterData() { return validateCharacterData; },
        get validateCompanionData() { return validateCompanionData; },
        get validateCompanionTimelineStoreData() { return validateCompanionTimelineStoreData; },
        get validatePresetData() { return validatePresetData; },
        get validateRoomData() { return validateRoomData; },
        get validateWorldData() { return validateWorldData; },
        get VH2_FULL_BACKUP_CHECKPOINT_LIMIT() { return VH2_FULL_BACKUP_CHECKPOINT_LIMIT; },
        get VH2_FULL_BACKUP_CHECKPOINT_MIME() { return VH2_FULL_BACKUP_CHECKPOINT_MIME; },
        get virtualHumanSaveInFlight() { return virtualHumanSaveInFlight; },
        get worldMediaDirty() { return worldMediaDirty; },
        set worldMediaDirty(__hordeExtractValue_______________________________) { worldMediaDirty = __hordeExtractValue_______________________________; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        get worldSaveInFlight() { return worldSaveInFlight; },
        get worldTurnInProgress() { return worldTurnInProgress; },
    });
    return getHordeFullBackupInstanceCache;
}

let getHordeStorageRecoveryInstanceCache;

function getHordeStorageRecoveryInstance() {
    if (!getHordeStorageRecoveryInstanceCache) getHordeStorageRecoveryInstanceCache = HordeStorageRecovery.create({
        get clearStorageFailureBanner() { return clearStorageFailureBanner; },
        get exportEmergencyMemoryBackup() { return exportEmergencyMemoryBackup; },
        get HordeDB() { return HordeDB; },
        get importFullBackup() { return importFullBackup; },
        get retryPendingStorageWrites() { return retryPendingStorageWrites; },
        get saveState() { return saveState; },
        get saveStateInFlight() { return saveStateInFlight; },
        get saveStateQueued() { return saveStateQueued; },
        get saveVirtualHumansState() { return saveVirtualHumansState; },
        get saveWorldsState() { return saveWorldsState; },
        get showStorageFailureBanner() { return showStorageFailureBanner; },
        get showToast() { return showToast; },
        get virtualHumanSaveInFlight() { return virtualHumanSaveInFlight; },
        get virtualHumanSaveScope() { return virtualHumanSaveScope; },
        get warnAboutUnsavedStorage() { return warnAboutUnsavedStorage; },
        get worldSaveInFlight() { return worldSaveInFlight; },
        get worldSaveQueued() { return worldSaveQueued; },
    });
    return getHordeStorageRecoveryInstanceCache;
}

function memorySearchTerms(arg0) { return getHordeEmbeddingServiceInstance().memorySearchTerms.apply(this, arguments); }

function memoryLexicalScore(arg0, arg1) { return getHordeEmbeddingServiceInstance().memoryLexicalScore.apply(this, arguments); }

function memoryDedupeKey(arg0) { return getHordeEmbeddingServiceInstance().memoryDedupeKey.apply(this, arguments); }

function requirePlainObject(value, label) {
    return HordeShapeValidation.requirePlainObject(value, label, HordeValueShapes.isPlainObject);
}

function requireString(value, label, options) {
    return HordeShapeValidation.requireString(value, label, options);
}

function requireSafeId(value, label, options) {
    return HordeShapeValidation.requireSafeId(value, label, options);
}

function requireArray(value, label, options) {
    return HordeShapeValidation.requireArray(value, label, options);
}

function validateLorebook(value, label = 'Lorebook') {
    return HordeShapeValidation.validateLorebook(value, label, HordeValueShapes.isPlainObject);
}

function validateBackupData(arg0) { return getHordeFullBackupInstance().validateBackupData.apply(this, arguments); }

function repairLoadedState() { return getHordeAppPersistenceInstance().repairLoadedState.apply(this, arguments); }

async function loadState() { return getHordeAppPersistenceInstance().loadState.apply(this, arguments); }

async function persistStateSnapshot() { return getHordeAppPersistenceInstance().persistStateSnapshot.apply(this, arguments); }

async function saveState() { return getHordeAppPersistenceInstance().saveState.apply(this, arguments); }

function globalSettingsForDevicePersistence() { return getHordeAppPersistenceInstance().globalSettingsForDevicePersistence.apply(this, arguments); }

function readGlobalSettingsMirror() { return getHordeAppPersistenceInstance().readGlobalSettingsMirror.apply(this, arguments); }

function writeGlobalSettingsMirror() { return getHordeAppPersistenceInstance().writeGlobalSettingsMirror.apply(this, arguments); }

async function persistGlobalSettingsOnly() { return getHordeAppPersistenceInstance().persistGlobalSettingsOnly.apply(this, arguments); }

function migrateStarterModelInheritance(arg0, arg1, arg2) { return getHordeAppPersistenceInstance().migrateStarterModelInheritance.apply(this, arguments); }

async function getEmbedding(arg0) { return getHordeEmbeddingServiceInstance().getEmbedding.apply(this, arguments); }

function cosineSimilarity(arg0, arg1) { return getHordeEmbeddingServiceInstance().cosineSimilarity.apply(this, arguments); }

function redactGlobalSettingsCredentials(arg0) { return getHordeFullBackupInstance().redactGlobalSettingsCredentials.apply(this, arguments); }

async function assertBackupSourceRevision(arg0, arg1) { return getHordeFullBackupInstance().assertBackupSourceRevision.apply(this, arguments); }

function inMemoryBackupPayload() { return getHordeFullBackupInstance().inMemoryBackupPayload.apply(this, arguments); }

async function exportEmergencyMemoryBackup() { return getHordeFullBackupInstance().exportEmergencyMemoryBackup.apply(this, arguments); }

async function retryPendingStorageWrites() { return getHordeStorageRecoveryInstance().retryPendingStorageWrites.apply(this, arguments); }

function showStorageFailureBanner(arg0) { return getHordeStorageRecoveryInstance().showStorageFailureBanner.apply(this, arguments); }

function clearStorageFailureBanner() { return getHordeStorageRecoveryInstance().clearStorageFailureBanner.apply(this, arguments); }

function warnAboutUnsavedStorage(arg0) { return getHordeStorageRecoveryInstance().warnAboutUnsavedStorage.apply(this, arguments); }

async function exportFullBackup() { return getHordeFullBackupInstance().exportFullBackup.apply(this, arguments); }

async function importFullBackup(arg0) { return getHordeFullBackupInstance().importFullBackup.apply(this, arguments); }

function purgeAllData() { return getHordeFullBackupInstance().purgeAllData.apply(this, arguments); }

function showStartupStorageRecovery(arg0) { return getHordeStorageRecoveryInstance().showStartupStorageRecovery.apply(this, arguments); }

function bumpMemoryEpoch(arg0) { return getHordeEmbeddingServiceInstance().bumpMemoryEpoch.apply(this, arguments); }
