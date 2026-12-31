/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeWorldPersistenceInstanceCache;

function getHordeWorldPersistenceInstance() {
    if (!getHordeWorldPersistenceInstanceCache) getHordeWorldPersistenceInstanceCache = HordeWorldPersistence.create({
        get commitWorldMigrationAware() { return commitWorldMigrationAware; },
        get cssColor() { return cssColor; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get getExitTargetName() { return getExitTargetName; },
        get HordeDB() { return HordeDB; },
        get lastPersistedWorldManifests() { return lastPersistedWorldManifests; },
        set lastPersistedWorldManifests(__hordeExtractValue_________________________) { lastPersistedWorldManifests = __hordeExtractValue_________________________; },
        get livingWorldFileCheckedAt() { return livingWorldFileCheckedAt; },
        set livingWorldFileCheckedAt(__hordeExtractValue_________________________) { livingWorldFileCheckedAt = __hordeExtractValue_________________________; },
        get livingWorldFileRequest() { return livingWorldFileRequest; },
        get livingWorldFileService() { return livingWorldFileService; },
        set livingWorldFileService(__hordeExtractValue_________________________) { livingWorldFileService = __hordeExtractValue_________________________; },
        get livingWorldFileServiceAvailable() { return livingWorldFileServiceAvailable; },
        get livingWorldFileWarningAt() { return livingWorldFileWarningAt; },
        set livingWorldFileWarningAt(__hordeExtractValue_________________________) { livingWorldFileWarningAt = __hordeExtractValue_________________________; },
        get livingWorldFileWorld() { return livingWorldFileWorld; },
        get livingWorldFileWrites() { return livingWorldFileWrites; },
        get pendingWorldSnapshotBackups() { return pendingWorldSnapshotBackups; },
        get persistedWorldInstanceIds() { return persistedWorldInstanceIds; },
        set persistedWorldInstanceIds(__hordeExtractValue_________________________) { persistedWorldInstanceIds = __hordeExtractValue_________________________; },
        get persistWorldStateSnapshot() { return persistWorldStateSnapshot; },
        get safeJsonClone() { return safeJsonClone; },
        get saveStateInFlight() { return saveStateInFlight; },
        get showToast() { return showToast; },
        get state() { return state; },
        get WORLD_MEDIA_ASSET_LIMIT() { return WORLD_MEDIA_ASSET_LIMIT; },
        get WORLD_SCHEMA_VERSION() { return WORLD_SCHEMA_VERSION; },
        get WORLD_SHARD_FORMAT() { return WORLD_SHARD_FORMAT; },
        get worldMediaDirty() { return worldMediaDirty; },
        set worldMediaDirty(__hordeExtractValue_________________________) { worldMediaDirty = __hordeExtractValue_________________________; },
        get worldMigrationDeferred() { return worldMigrationDeferred; },
        set worldMigrationDeferred(__hordeExtractValue_________________________) { worldMigrationDeferred = __hordeExtractValue_________________________; },
        get worldMigrationNoticeShown() { return worldMigrationNoticeShown; },
        set worldMigrationNoticeShown(__hordeExtractValue_________________________) { worldMigrationNoticeShown = __hordeExtractValue_________________________; },
        get worldPersistenceManifest() { return worldPersistenceManifest; },
        get worldRecordsForPersistence() { return worldRecordsForPersistence; },
        get worldSaveActiveRequested() { return worldSaveActiveRequested; },
        set worldSaveActiveRequested(__hordeExtractValue_________________________) { worldSaveActiveRequested = __hordeExtractValue_________________________; },
        get worldSaveInFlight() { return worldSaveInFlight; },
        set worldSaveInFlight(__hordeExtractValue_________________________) { worldSaveInFlight = __hordeExtractValue_________________________; },
        get worldSaveQueued() { return worldSaveQueued; },
        set worldSaveQueued(__hordeExtractValue_________________________) { worldSaveQueued = __hordeExtractValue_________________________; },
        get worldSaveRequestedIds() { return worldSaveRequestedIds; },
        set worldSaveRequestedIds(__hordeExtractValue_________________________) { worldSaveRequestedIds = __hordeExtractValue_________________________; },
        get worldSchemaVersion() { return worldSchemaVersion; },
        get worldTurnPersistenceFence() { return worldTurnPersistenceFence; },
        get writeLivingWorldFile() { return writeLivingWorldFile; },
    });
    return getHordeWorldPersistenceInstanceCache;
}

let getHordeWorldPlayUiInstanceCache;

function getHordeWorldPlayUiInstance() {
    if (!getHordeWorldPlayUiInstanceCache) getHordeWorldPlayUiInstanceCache = HordeWorldPlayUi.create({
        get executeCommerceTransactions() { return executeCommerceTransactions; },
        get narrateRoomAction() { return getHordeWorldTurnControllerInstance().narrateRoomAction; },
        get worldGameRulesForDisplay() { return worldGameRulesForDisplay; },
        get rollSecureDie() { return rollSecureDie; },
        get getExitDirection() { return getExitDirection; },
        get movePlayerAlongWorldPath() { return movePlayerAlongWorldPath; },
        get rollForScenePopulation() { return rollForScenePopulation; },
        get recordEngineWorldTravel() { return recordEngineWorldTravel; },
        get addWorldMessage() { return addWorldMessage; },
        get applyPlayerStatChanges() { return applyPlayerStatChanges; },
        get applyQuestUpdates() { return applyQuestUpdates; },
        get bumpMemoryEpoch() { return bumpMemoryEpoch; },
        get bumpWorldEpoch() { return bumpWorldEpoch; },
        get closeWorldCheckModal() { return closeWorldCheckModal; },
        get commitWorldPlayerStateChange() { return commitWorldPlayerStateChange; },
        get buildWorldSceneFrame() { return buildWorldSceneFrame; },
        get recordWorldTurnCommit() { return recordWorldTurnCommit; },
        get worldExitLegacySealed() { return worldExitLegacySealed; },
        get worldActorEntryPermission() { return worldActorEntryPermission; },
        get commitWorldTurnReceipt() { return commitWorldTurnReceipt; },
        get runLivingWorldTick() { return runLivingWorldTick; },
        get syncNPCSchedules() { return syncNPCSchedules; },
        get compactWorldHistorySnapshots() { return compactWorldHistorySnapshots; },
        get createNewWorldSession() { return createNewWorldSession; },
        get cssColor() { return cssColor; },
        get cssUrl() { return cssUrl; },
        get describeWorldEventDeadline() { return describeWorldEventDeadline; },
        get effectiveWorldStatValue() { return effectiveWorldStatValue; },
        get escapeHTML() { return escapeHTML; },
        get evaluateQuestProgress() { return evaluateQuestProgress; },
        get executeWorldTurn() { return executeWorldTurn; },
        get exportActiveLivingWorldFile() { return exportActiveLivingWorldFile; },
        get findSessionQuest() { return findSessionQuest; },
        get formatByteSize() { return formatByteSize; },
        get formatQuestRewardSummary() { return formatQuestRewardSummary; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getLocalSocietySettlement() { return getLocalSocietySettlement; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get getWorldWeather() { return getWorldWeather; },
        get getWorldWeekday() { return getWorldWeekday; },
        get hardResetActiveWorldTimeline() { return hardResetActiveWorldTimeline; },
        get HordeDB() { return HordeDB; },
        get isNpcActive() { return isNpcActive; },
        get livingWorldFileRequest() { return livingWorldFileRequest; },
        get livingWorldFileServiceAvailable() { return livingWorldFileServiceAvailable; },
        get loadLivingWorldFile() { return loadLivingWorldFile; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeQuestState() { return normalizeQuestState; },
        get normalizeWorldDiceConfig() { return normalizeWorldDiceConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldPresentation() { return normalizeWorldPresentation; },
        get openNpcDossier() { return openNpcDossier; },
        get getTextModelCatalogEntry() { return getTextModelCatalogEntry; },
        get openSessionZero() { return openSessionZero; },
        get openWorldCheckModal() { return openWorldCheckModal; },
        get openWorldLoreDebug() { return openWorldLoreDebug; },
        get openWorldQuestManager() { return openWorldQuestManager; },
        get openWorldStateCorrection() { return openWorldStateCorrection; },
        get openWorldStudio() { return openWorldStudio; },
        get pendingWorldSnapshotBackups() { return pendingWorldSnapshotBackups; },
        get persistGlobalSettingsOnly() { return persistGlobalSettingsOnly; },
        get playWorldLocationBgm() { return playWorldLocationBgm; },
        get prepareCurrentWorldSession() { return prepareCurrentWorldSession; },
        get reconcileWorldMessages() { return reconcileWorldMessages; },
        get removeWorldTimelineOwnedContent() { return removeWorldTimelineOwnedContent; },
        get renderSemanticWorldMap() { return renderSemanticWorldMap; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getWorldPathTravelTime() { return getWorldPathTravelTime; },
        get renderWorldCheckPreview() { return renderWorldCheckPreview; },
        get renderWorldDirectorPanel() { return renderWorldDirectorPanel; },
        get renderWorldHistoryDirectory() { return renderWorldHistoryDirectory; },
        get renderWorldMap() { return renderWorldMap; },
        get renderWorldNpcDebugger() { return renderWorldNpcDebugger; },
        get renderWorldPeopleDirectory() { return renderWorldPeopleDirectory; },
        get renderWorldPlayState() { return renderWorldPlayState; },
        get renderWorldTurnDebug() { return renderWorldTurnDebug; },
        get replaceWorldLedger() { return replaceWorldLedger; },
        get resetWorldInsightFilters() { return resetWorldInsightFilters; },
        get resolveWorldCheckFromModal() { return resolveWorldCheckFromModal; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get safeJsonClone() { return safeJsonClone; },
        get saveActiveLivingWorldFile() { return saveActiveLivingWorldFile; },
        get saveWorldsState() { return saveWorldsState; },
        get sessionNpcs() { return sessionNpcs; },
        get tickNpcVitals() { return tickNpcVitals; },
        get setWorldStatusTab() { return setWorldStatusTab; },
        get showConfirmModal() { return showConfirmModal; },
        get showToast() { return showToast; },
        get state() { return state; },
        get stopWorldSpeech() { return stopWorldSpeech; },
        get summarizeStory() { return summarizeStory; },
        get switchView() { return switchView; },
        get toggleWorldOptionalRpg() { return toggleWorldOptionalRpg; },
        get travelThroughWorldExit() { return travelThroughWorldExit; },
        get WORLD_WEATHER_TYPES() { return WORLD_WEATHER_TYPES; },
        get worldEventMinutesRemaining() { return worldEventMinutesRemaining; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldForSession() { return worldForSession; },
        get worldGenController() { return worldGenController; },
        get worldHistoryPage() { return worldHistoryPage; },
        set worldHistoryPage(__hordeExtractValue) { worldHistoryPage = __hordeExtractValue; },
        get worldLocationTravelBlock() { return worldLocationTravelBlock; },
        get worldMediaSource() { return worldMediaSource; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        set worldMutationInProgress(value) { worldMutationInProgress = value; },
        get worldOptionalRpgEnabled() { return worldOptionalRpgEnabled; },
        get worldPersistenceManifest() { return worldPersistenceManifest; },
        get worldPlayReadProjection() { return worldPlayReadProjection; },
        get worldPresentationForDisplay() { return worldPresentationForDisplay; },
        get worldSpeechRun() { return worldSpeechRun; },
        get worldStatusTab() { return worldStatusTab; },
        get worldTurnInProgress() { return worldTurnInProgress; },
    });
    return getHordeWorldPlayUiInstanceCache;
}

let getHordeWorldDirectorUiInstanceCache;

function getHordeWorldDirectorUiInstance() {
    if (!getHordeWorldDirectorUiInstanceCache) getHordeWorldDirectorUiInstanceCache = HordeWorldDirectorUi.create({
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get jumpToWorldMessage() { return jumpToWorldMessage; },
        get materializeWorldTurnSnapshot() { return materializeWorldTurnSnapshot; },
        get openNpcDossier() { return openNpcDossier; },
        get reconcileWorldMessages() { return reconcileWorldMessages; },
        get renderWorldDirectorPanel() { return renderWorldDirectorPanel; },
        get renderWorldNpcDebugger() { return renderWorldNpcDebugger; },
        get renderWorldTurnDebug() { return renderWorldTurnDebug; },
        get saveWorldDebugRecords() { return saveWorldDebugRecords; },
        get scrubNarrativeArtifacts() { return scrubNarrativeArtifacts; },
        get sessionNpcs() { return sessionNpcs; },
        get state() { return state; },
        get WORLD_DEBUG_ACTIVITY_BYTES() { return WORLD_DEBUG_ACTIVITY_BYTES; },
        get WORLD_DEBUG_ACTIVITY_LIMIT() { return WORLD_DEBUG_ACTIVITY_LIMIT; },
        get WORLD_DEBUG_ENABLED_KEY() { return WORLD_DEBUG_ENABLED_KEY; },
        get WORLD_DEBUG_LIMIT() { return WORLD_DEBUG_LIMIT; },
        get WORLD_HISTORY_PAGE_SIZE() { return WORLD_HISTORY_PAGE_SIZE; },
        get WORLD_MESSAGE_WINDOW_SIZE() { return WORLD_MESSAGE_WINDOW_SIZE; },
        get worldDebugActiveTrace() { return worldDebugActiveTrace; },
        get worldDebugEnabled() { return worldDebugEnabled; },
        get worldDebugEntries() { return worldDebugEntries; },
        get worldDebugKey() { return worldDebugKey; },
        get worldDebugSelectedNpcId() { return worldDebugSelectedNpcId; },
        set worldDebugSelectedNpcId(__hordeExtractValue_) { worldDebugSelectedNpcId = __hordeExtractValue_; },
        get worldDebugSelectedTurnKey() { return worldDebugSelectedTurnKey; },
        set worldDebugSelectedTurnKey(__hordeExtractValue_) { worldDebugSelectedTurnKey = __hordeExtractValue_; },
        get worldGameRulesForDisplay() { return worldGameRulesForDisplay; },
        get worldHistoryPage() { return worldHistoryPage; },
        set worldHistoryPage(__hordeExtractValue_) { worldHistoryPage = __hordeExtractValue_; },
        get worldMessageWindow() { return worldMessageWindow; },
        set worldMessageWindow(__hordeExtractValue_) { worldMessageWindow = __hordeExtractValue_; },
        get worldPlayerMessageForReply() { return worldPlayerMessageForReply; },
        get worldPresentationForDisplay() { return worldPresentationForDisplay; },
        get worldRelationshipEvidenceLabels() { return worldRelationshipEvidenceLabels; },
        get worldStatusTab() { return worldStatusTab; },
        set worldStatusTab(__hordeExtractValue_) { worldStatusTab = __hordeExtractValue_; },
        get worldTurnDebugRows() { return worldTurnDebugRows; },
        get worldVisibleTurnChanges() { return worldVisibleTurnChanges; },
    });
    return getHordeWorldDirectorUiInstanceCache;
}

let getHordeWorldSessionControllerInstanceCache;

function getHordeWorldSessionControllerInstance() {
    if (!getHordeWorldSessionControllerInstanceCache) getHordeWorldSessionControllerInstanceCache = HordeWorldSessionController.create({
        get executeSceneAction() { return getHordeWorldPlayUiInstance().executeSceneAction; },
        get addWorldMessage() { return addWorldMessage; },
        get adoptWorldPerson() { return adoptWorldPerson; },
        get applyStartingLifeToSession() { return applyStartingLifeToSession; },
        get attemptWorldStateMutation() { return attemptWorldStateMutation; },
        get authoredStartingRelationshipSeeds() { return authoredStartingRelationshipSeeds; },
        get buildWorldDeterministicMoveDraft() { return buildWorldDeterministicMoveDraft; },
        get buildWorldSceneFrame() { return buildWorldSceneFrame; },
        get bumpMemoryEpoch() { return bumpMemoryEpoch; },
        get bumpWorldEpoch() { return bumpWorldEpoch; },
        get captureWorldTurnState() { return captureWorldTurnState; },
        get correctWorldState() { return correctWorldState; },
        get escapeHTML() { return escapeHTML; },
        get evaluateQuestProgress() { return evaluateQuestProgress; },
        get executeWorldTurn() { return executeWorldTurn; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get movePlayerAlongWorldPath() { return movePlayerAlongWorldPath; },
        get jumpToWorldMessage() { return jumpToWorldMessage; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizePersona() { return normalizePersona; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeWorldCapabilities() { return normalizeWorldCapabilities; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldSandboxConfig() { return normalizeWorldSandboxConfig; },
        get normalizeWorldSocietyState() { return normalizeWorldSocietyState; },
        get openNpcDossier() { return openNpcDossier; },
        get openSessionZero() { return openSessionZero; },
        get personaPromptText() { return personaPromptText; },
        get playWorldLocationBgm() { return playWorldLocationBgm; },
        get prepareCurrentWorldSession() { return prepareCurrentWorldSession; },
        get readWorldRelationships() { return readWorldRelationships; },
        get recordEngineWorldTravel() { return recordEngineWorldTravel; },
        get recordWorldTurnCommit() { return recordWorldTurnCommit; },
        get renderSessionRoleSetup() { return renderSessionRoleSetup; },
        get renderWorldPlayState() { return renderWorldPlayState; },
        get resetWorldInsightFilters() { return resetWorldInsightFilters; },
        get resetWorldTimeline() { return resetWorldTimeline; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get resolveWorldStructuredExitIntentP0() { return resolveWorldStructuredExitIntentP0; },
        get worldActorEntryPermission() { return worldActorEntryPermission; },
        get restoreWorldTurnState() { return restoreWorldTurnState; },
        get rollForScenePopulation() { return rollForScenePopulation; },
        get runWorldBackgroundCatchUp() { return runWorldBackgroundCatchUp; },
        get safeJsonClone() { return safeJsonClone; },
        get saveWorldsState() { return saveWorldsState; },
        get seedAuthoredItemStates() { return seedAuthoredItemStates; },
        get seedFactionsFromWorld() { return seedFactionsFromWorld; },
        get seedLocationStatesFromWorld() { return seedLocationStatesFromWorld; },
        get seedMarketsFromWorld() { return seedMarketsFromWorld; },
        get seedRelationshipsFromWorld() { return seedRelationshipsFromWorld; },
        get seedWorldStartingQuests() { return seedWorldStartingQuests; },
        get sessionNpcs() { return sessionNpcs; },
        get tickNpcVitals() { return tickNpcVitals; },
        get sessionRoleSelections() { return sessionRoleSelections; },
        get setWorldStatusTab() { return setWorldStatusTab; },
        get showToast() { return showToast; },
        get state() { return state; },
        get switchView() { return switchView; },
        get syncNPCSchedules() { return syncNPCSchedules; },
        get worldForSession() { return worldForSession; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        set worldMutationInProgress(__hordeExtractValue___) { worldMutationInProgress = __hordeExtractValue___; },
        get worldPersonPersona() { return worldPersonPersona; },
        get worldStatRollConfig() { return worldStatRollConfig; },
        get worldTurnInProgress() { return worldTurnInProgress; },
    });
    return getHordeWorldSessionControllerInstanceCache;
}

let getHordeWorldMessagesUiInstanceCache;

function getHordeWorldMessagesUiInstance() {
    if (!getHordeWorldMessagesUiInstanceCache) getHordeWorldMessagesUiInstanceCache = HordeWorldMessagesUi.create({
        get appendWorldMessageUI() { return appendWorldMessageUI; },
        get applyWorldTakeMetadata() { return applyWorldTakeMetadata; },
        get captureWorldTakeMetadata() { return captureWorldTakeMetadata; },
        get captureWorldTurnState() { return captureWorldTurnState; },
        get cssColor() { return cssColor; },
        get cssUrl() { return cssUrl; },
        get escapeHTML() { return escapeHTML; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getTimelinePersona() { return getTimelinePersona; },
        get HordeVectorMemory() { return HordeVectorMemory; },
        get invalidateEpisodicFrom() { return invalidateEpisodicFrom; },
        get maskWorldQuotedText() { return maskWorldQuotedText; },
        get normalizeWorldKernelConfig() { return normalizeWorldKernelConfig; },
        get parseHordeMarkdown() { return parseHordeMarkdown; },
        get playWorldSpeechParts() { return playWorldSpeechParts; },
        get reconcileWorldMessages() { return reconcileWorldMessages; },
        get recordWorldEmbeddingAttempt() { return recordWorldEmbeddingAttempt; },
        get renderWorldDialogueCard() { return renderWorldDialogueCard; },
        get rollbackWorldTimeline() { return rollbackWorldTimeline; },
        get executeWorldTurn() { return executeWorldTurn; },
        get renderWorldNarrativeHtml() { return renderWorldNarrativeHtml; },
        get renderWorldPlayerMessageHtml() { return renderWorldPlayerMessageHtml; },
        get renderWorldPlayState() { return renderWorldPlayState; },
        get renderWorldTurnDebug() { return renderWorldTurnDebug; },
        get restoreWorldTurnState() { return restoreWorldTurnState; },
        get saveWorldsState() { return saveWorldsState; },
        get sessionNpcs() { return sessionNpcs; },
        get setWorldStatusTab() { return setWorldStatusTab; },
        get showConfirmModal() { return showConfirmModal; },
        get showToast() { return showToast; },
        get state() { return state; },
        get WORLD_MESSAGE_WINDOW_MAX() { return WORLD_MESSAGE_WINDOW_MAX; },
        get WORLD_MESSAGE_WINDOW_SIZE() { return WORLD_MESSAGE_WINDOW_SIZE; },
        get WORLD_SPEECH_VERBS() { return WORLD_SPEECH_VERBS; },
        get worldDebugSelectedTurnKey() { return worldDebugSelectedTurnKey; },
        set worldDebugSelectedTurnKey(__hordeExtractValue_____) { worldDebugSelectedTurnKey = __hordeExtractValue_____; },
        get worldDialogueSpeaker() { return worldDialogueSpeaker; },
        get worldForSession() { return worldForSession; },
        get worldMediaSource() { return worldMediaSource; },
        get worldMessageRenderSignature() { return worldMessageRenderSignature; },
        get worldMessageWindow() { return worldMessageWindow; },
        set worldMessageWindow(__hordeExtractValue_____) { worldMessageWindow = __hordeExtractValue_____; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        set worldMutationInProgress(value) { worldMutationInProgress = value; },
        get worldNarrativeFocus() { return worldNarrativeFocus; },
        get worldNarrativeSegments() { return worldNarrativeSegments; },
        get worldNpcMentions() { return worldNpcMentions; },
        get worldPendingTurnUI() { return worldPendingTurnUI; },
        get worldPresentationForDisplay() { return worldPresentationForDisplay; },
        get worldSpeakerAliases() { return worldSpeakerAliases; },
        get worldTurnDebugRows() { return worldTurnDebugRows; },
        get worldTurnInProgress() { return worldTurnInProgress; },
        get worldTurnSpeechParts() { return worldTurnSpeechParts; },
    });
    return getHordeWorldMessagesUiInstanceCache;
}

let getHordeWorldSpeechUiInstanceCache;

function getHordeWorldSpeechUiInstance() {
    if (!getHordeWorldSpeechUiInstanceCache) getHordeWorldSpeechUiInstanceCache = HordeWorldSpeechUi.create({
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getTimelinePersona() { return getTimelinePersona; },
        get showToast() { return showToast; },
        get state() { return state; },
        get stopWorldSpeech() { return stopWorldSpeech; },
        get worldLocalTTS() { return worldLocalTTS; },
        get worldMingEmotion() { return worldMingEmotion; },
        get worldNarrativeSegments() { return worldNarrativeSegments; },
        get worldPlayerMessageForReply() { return worldPlayerMessageForReply; },
        get worldPlayerSpeechParts() { return worldPlayerSpeechParts; },
        get worldSpeechChunks() { return worldSpeechChunks; },
        get worldSpeechParts() { return worldSpeechParts; },
        get worldSpeechPlainText() { return worldSpeechPlainText; },
        get worldSpeechRun() { return worldSpeechRun; },
        set worldSpeechRun(__hordeExtractValue______) { worldSpeechRun = __hordeExtractValue______; },
    });
    return getHordeWorldSpeechUiInstanceCache;
}

let getHordeWorldHistoryInstanceCache;

function getHordeWorldHistoryInstance() {
    if (!getHordeWorldHistoryInstanceCache) getHordeWorldHistoryInstanceCache = HordeWorldHistory.create({
        get bumpMemoryEpoch() { return bumpMemoryEpoch; },
        get bumpWorldEpoch() { return bumpWorldEpoch; },
        get captureWorldTurnState() { return captureWorldTurnState; },
        get materializeWorldTurnSnapshot() { return materializeWorldTurnSnapshot; },
        get pendingWorldSnapshotBackups() { return pendingWorldSnapshotBackups; },
        get restoreWorldTurnState() { return restoreWorldTurnState; },
        get safeJsonClone() { return safeJsonClone; },
        get WORLD_SNAPSHOT_CHECKPOINT_INTERVAL() { return WORLD_SNAPSHOT_CHECKPOINT_INTERVAL; },
        get WORLD_TAKE_METADATA_FIELDS() { return WORLD_TAKE_METADATA_FIELDS; },
        get worldPersistenceManifest() { return worldPersistenceManifest; },
        get worldRelationshipEvidenceLabels() { return worldRelationshipEvidenceLabels; },
        get worldSnapshotApply() { return worldSnapshotApply; },
        get worldSnapshotDiff() { return worldSnapshotDiff; },
        get worldSnapshotMaterializationCache() { return worldSnapshotMaterializationCache; },
        get worldVisibleTurnChanges() { return worldVisibleTurnChanges; },
        get worldWitnessedRelationshipEventsForMessage() { return worldWitnessedRelationshipEventsForMessage; },
    });
    return getHordeWorldHistoryInstanceCache;
}

let getHordeWorldLedgerInstanceCache;

function getHordeWorldLedgerInstance() {
    if (!getHordeWorldLedgerInstanceCache) getHordeWorldLedgerInstanceCache = HordeWorldLedger.create({
        get apiBase() { return apiBase; },
        get attributionHeaders() { return attributionHeaders; },
        get authHeaders() { return authHeaders; },
        get compactWorldLedger() { return compactWorldLedger; },
        get extractWorldLedgerEntry() { return extractWorldLedgerEntry; },
        get findSessionQuest() { return findSessionQuest; },
        get getLocationRef() { return getLocationRef; },
        get normalizeWorldLedgerEntry() { return normalizeWorldLedgerEntry; },
        get resolveNpcId() { return resolveNpcId; },
        get safeJsonClone() { return safeJsonClone; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get stripSpokenDialogue() { return stripSpokenDialogue; },
        get stripWorldLedgerDirective() { return stripWorldLedgerDirective; },
        get syncCurrentWorldSnapshotLedger() { return syncCurrentWorldSnapshotLedger; },
        get WORLD_LEDGER_HOT_CHARS() { return WORLD_LEDGER_HOT_CHARS; },
        get WORLD_LEDGER_HOT_LINES() { return WORLD_LEDGER_HOT_LINES; },
        get worldLedgerEntryKey() { return worldLedgerEntryKey; },
    });
    return getHordeWorldLedgerInstanceCache;
}

let getHordeWorldMediaInstanceCache;

function getHordeWorldMediaInstance() {
    if (!getHordeWorldMediaInstanceCache) getHordeWorldMediaInstanceCache = HordeWorldMedia.create({
        get addWorldMediaAsset() { return addWorldMediaAsset; },
        get applyCompanionImageParameters() { return applyCompanionImageParameters; },
        get blobAsDataUrl() { return blobAsDataUrl; },
        get chooseCompanionImageEndpoint() { return chooseCompanionImageEndpoint; },
        get companionImageCapabilities() { return companionImageCapabilities; },
        get companionImageModelCatalog() { return companionImageModelCatalog; },
        set companionImageModelCatalog(__hordeExtractValue_________) { companionImageModelCatalog = __hordeExtractValue_________; },
        get companionImageModelFallback() { return companionImageModelFallback; },
        get companionImageModelInfo() { return companionImageModelInfo; },
        get generateWorldVisual() { return generateWorldVisual; },
        get getCompanionImageEndpoints() { return getCompanionImageEndpoints; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get makeWorldVisualPortable() { return makeWorldVisualPortable; },
        get normalizedProviderId() { return normalizedProviderId; },
        get normalizeGeneratedImageSource() { return normalizeGeneratedImageSource; },
        get normalizeWorldPresentation() { return normalizeWorldPresentation; },
        get optimizeImage() { return optimizeImage; },
        get providerDisplayName() { return providerDisplayName; },
        get providerHasCredentials() { return providerHasCredentials; },
        get rankCompanionImageModels() { return rankCompanionImageModels; },
        get requestCompanionPhoto() { return requestCompanionPhoto; },
        get stabilizeGeneratedImageSource() { return stabilizeGeneratedImageSource; },
        get state() { return state; },
        get WORLD_MEDIA_ASSET_BYTES_LIMIT() { return WORLD_MEDIA_ASSET_BYTES_LIMIT; },
        get WORLD_MEDIA_ASSET_LIMIT() { return WORLD_MEDIA_ASSET_LIMIT; },
        get worldMediaAsset() { return worldMediaAsset; },
        get worldMediaDirty() { return worldMediaDirty; },
        set worldMediaDirty(__hordeExtractValue_________) { worldMediaDirty = __hordeExtractValue_________; },
        get worldMediaHash() { return worldMediaHash; },
        get worldMediaReferenceIds() { return worldMediaReferenceIds; },
        get worldVisualModel() { return worldVisualModel; },
        get worldVisualProvider() { return worldVisualProvider; },
        get worldVisualStylePrompt() { return worldVisualStylePrompt; },
    });
    return getHordeWorldMediaInstanceCache;
}

let getHordeWorldEpisodicMemoryInstanceCache;

function getHordeWorldEpisodicMemoryInstance() {
    if (!getHordeWorldEpisodicMemoryInstanceCache) getHordeWorldEpisodicMemoryInstanceCache = HordeWorldEpisodicMemory.create({
        get canonicalMsgText() { return canonicalMsgText; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get HordeVectorMemory() { return HordeVectorMemory; },
        get isNpcActive() { return isNpcActive; },
        get normalizeWorldKernelConfig() { return normalizeWorldKernelConfig; },
        get recordWorldEmbeddingAttempt() { return recordWorldEmbeddingAttempt; },
        get sessionNpcs() { return sessionNpcs; },
        get state() { return state; },
        get worldOutputLanguage() { return worldOutputLanguage; },
    });
    return getHordeWorldEpisodicMemoryInstanceCache;
}

let getHordeWorldSessionStateInstanceCache;

function getHordeWorldSessionStateInstance() {
    if (!getHordeWorldSessionStateInstanceCache) getHordeWorldSessionStateInstanceCache = HordeWorldSessionState.create({
        get addNpcKnowledge() { return addNpcKnowledge; },
        get addSessionDynamicExit() { return addSessionDynamicExit; },
        get adjustFactionRelation() { return adjustFactionRelation; },
        get appendWorldLedgerEntry() { return appendWorldLedgerEntry; },
        get applyPlayerConditionUpdates() { return applyPlayerConditionUpdates; },
        get applyPlayerStatChanges() { return applyPlayerStatChanges; },
        get applyQuestUpdates() { return applyQuestUpdates; },
        get applyWorldCapabilityProgress() { return applyWorldCapabilityProgress; },
        get applyWorldExitUnlocks() { return applyWorldExitUnlocks; },
        get buildStructuredLedgerFallback() { return buildStructuredLedgerFallback; },
        get bumpMemoryEpoch() { return bumpMemoryEpoch; },
        get bumpWorldEpoch() { return bumpWorldEpoch; },
        get CHECK_GUARDED_ACTION_FIELDS() { return CHECK_GUARDED_ACTION_FIELDS; },
        get ensureWorldDoorIds() { return ensureWorldDoorIds; },
        get executeCommerceTransactions() { return executeCommerceTransactions; },
        get findFuzzyLocation() { return findFuzzyLocation; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get flushWorldActionFeedback() { return flushWorldActionFeedback; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getExitTargetName() { return getExitTargetName; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get isNpcActive() { return isNpcActive; },
        get isVisibleToSession() { return isVisibleToSession; },
        get movePlayerAlongWorldPath() { return movePlayerAlongWorldPath; },
        get NAME_TITLES() { return NAME_TITLES; },
        get normalizedNpcNameParts() { return normalizedNpcNameParts; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeQuestState() { return normalizeQuestState; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldSocietyState() { return normalizeWorldSocietyState; },
        get npcReferenceVariants() { return npcReferenceVariants; },
        get performAuthoritativeChecks() { return performAuthoritativeChecks; },
        get processStructuredActions() { return processStructuredActions; },
        get relationshipKey() { return relationshipKey; },
        get removeWorldTimelineOwnedContent() { return removeWorldTimelineOwnedContent; },
        get renderWorldEntities() { return renderWorldEntities; },
        get renderWorldLocations() { return renderWorldLocations; },
        get resolveNpcId() { return resolveNpcId; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get rotatingWorldWindow() { return rotatingWorldWindow; },
        get runLivingWorldTick() { return runLivingWorldTick; },
        get safeJsonClone() { return safeJsonClone; },
        get sanitizeCheckOutcomeActions() { return sanitizeCheckOutcomeActions; },
        get seedAuthoredItemStates() { return seedAuthoredItemStates; },
        get seedFactionsFromWorld() { return seedFactionsFromWorld; },
        get seedLocationStatesFromWorld() { return seedLocationStatesFromWorld; },
        get seedMarketsFromWorld() { return seedMarketsFromWorld; },
        get seedRelationshipsFromWorld() { return seedRelationshipsFromWorld; },
        get sessionLocations() { return sessionLocations; },
        get sessionNpcs() { return sessionNpcs; },
        get tickNpcVitals() { return tickNpcVitals; },
        get settleWorldCheckStateOutcome() { return settleWorldCheckStateOutcome; },
        get showToast() { return showToast; },
        get startNpcJourney() { return startNpcJourney; },
        get state() { return state; },
        get syncNPCSchedules() { return syncNPCSchedules; },
        get WORLD_ENGINE_DEADLINE_META() { return WORLD_ENGINE_DEADLINE_META; },
        get worldCheckStateProjection() { return worldCheckStateProjection; },
        get worldExitDoorKeys() { return worldExitDoorKeys; },
        get worldForSession() { return worldForSession; },
        get worldNpcAccess() { return worldNpcAccess; },
        get worldNpcCanMove() { return worldNpcCanMove; },
        get worldOutputLanguage() { return worldOutputLanguage; },
    });
    return getHordeWorldSessionStateInstanceCache;
}

let getHordeWorldStateProjectionInstanceCache;

function getHordeWorldStateProjectionInstance() {
    if (!getHordeWorldStateProjectionInstanceCache) getHordeWorldStateProjectionInstanceCache = HordeWorldStateProjection.create({
        get getWorldTimeData() { return getWorldTimeData; },
        get getWorldWeekday() { return getWorldWeekday; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get parseWorldSpokenClockHour() { return parseWorldSpokenClockHour; },
        get safeJsonClone() { return safeJsonClone; },
        get scrubNarrativeArtifacts() { return scrubNarrativeArtifacts; },
        get sessionNpcs() { return sessionNpcs; },
        get stripWorldLedgerDirective() { return stripWorldLedgerDirective; },
        get WORLD_ENGINE_DEADLINE_META() { return WORLD_ENGINE_DEADLINE_META; },
        get WORLD_WEEKDAYS() { return WORLD_WEEKDAYS; },
        get worldClockClaimIsHistorical() { return worldClockClaimIsHistorical; },
        get worldConditionalSearchPromise() { return worldConditionalSearchPromise; },
        get worldDeadlineNarrativeSourceKey() { return worldDeadlineNarrativeSourceKey; },
    });
    return getHordeWorldStateProjectionInstanceCache;
}

let getHordeWorldSocietyInstanceCache;

function getHordeWorldSocietyInstance() {
    if (!getHordeWorldSocietyInstanceCache) getHordeWorldSocietyInstanceCache = HordeWorldSociety.create({
        get addNpcKnowledge() { return addNpcKnowledge; },
        get addSessionDynamicExit() { return addSessionDynamicExit; },
        get addWorldNews() { return addWorldNews; },
        get apiBase() { return apiBase; },
        get appendWorldLedgerEntry() { return appendWorldLedgerEntry; },
        get applyTimelineLifePlan() { return applyTimelineLifePlan; },
        get attributionHeaders() { return attributionHeaders; },
        get authHeaders() { return authHeaders; },
        get authoredLocationState() { return authoredLocationState; },
        get authoredStartingRelationshipSeeds() { return authoredStartingRelationshipSeeds; },
        get chooseTimelineHome() { return chooseTimelineHome; },
        get extractJSON() { return extractJSON; },
        get FACTION_WAR_AT() { return FACTION_WAR_AT; },
        get fallbackTimelineLifePlan() { return fallbackTimelineLifePlan; },
        get getLocalSocietySettlement() { return getLocalSocietySettlement; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get hasApiCredentials() { return hasApiCredentials; },
        get isLocalProvider() { return isLocalProvider; },
        get isNpcActive() { return isNpcActive; },
        get isValidScheduleTime() { return isValidScheduleTime; },
        get isVisibleToSession() { return isVisibleToSession; },
        get lifeSeedSlug() { return lifeSeedSlug; },
        get LIVING_GOSSIP_ITEMS() { return LIVING_GOSSIP_ITEMS; },
        get LIVING_GOSSIP_ROOMS() { return LIVING_GOSSIP_ROOMS; },
        get LIVING_ROOM_CAP() { return LIVING_ROOM_CAP; },
        get minimalTimelineOriginPlan() { return minimalTimelineOriginPlan; },
        get normalizeAuthoredWorld() { return normalizeAuthoredWorld; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizeNpcKnowledgeEntry() { return normalizeNpcKnowledgeEntry; },
        get normalizePersona() { return normalizePersona; },
        get normalizeWorldAgentConfig() { return normalizeWorldAgentConfig; },
        get normalizeWorldConsequences() { return normalizeWorldConsequences; },
        get normalizeWorldDirectoryData() { return normalizeWorldDirectoryData; },
        get normalizeWorldFactions() { return normalizeWorldFactions; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldKernelConfig() { return normalizeWorldKernelConfig; },
        get normalizeWorldPresentation() { return normalizeWorldPresentation; },
        get normalizeWorldRelationship() { return normalizeWorldRelationship; },
        get normalizeWorldRelationships() { return normalizeWorldRelationships; },
        get normalizeWorldSandboxConfig() { return normalizeWorldSandboxConfig; },
        get normalizeWorldShops() { return normalizeWorldShops; },
        get normalizeWorldSocietyState() { return normalizeWorldSocietyState; },
        get normalizeWorldStartingQuests() { return normalizeWorldStartingQuests; },
        get openRouterModels() { return openRouterModels; },
        get readWorldFactions() { return readWorldFactions; },
        get readWorldRelationships() { return readWorldRelationships; },
        get RELATIONSHIP_CAP() { return RELATIONSHIP_CAP; },
        get relationshipKey() { return relationshipKey; },
        get requestTimelineLifePlan() { return requestTimelineLifePlan; },
        get resolveNpcId() { return resolveNpcId; },
        get rotatingWorldWindow() { return rotatingWorldWindow; },
        get safeJsonClone() { return safeJsonClone; },
        get seedFactionsFromWorld() { return seedFactionsFromWorld; },
        get seedLocationStatesFromWorld() { return seedLocationStatesFromWorld; },
        get seedWorldSocietyState() { return seedWorldSocietyState; },
        get sessionNpcs() { return sessionNpcs; },
        get showToast() { return showToast; },
        get stableWorldRoll() { return stableWorldRoll; },
        get state() { return state; },
        get STRUCTURED_PARAM_FLAGS() { return STRUCTURED_PARAM_FLAGS; },
        get structuredModelFor() { return structuredModelFor; },
        get syncFactionsWithWorld() { return syncFactionsWithWorld; },
        get syncLocationStatesWithWorld() { return syncLocationStatesWithWorld; },
        get syncMarketsWithWorldShops() { return syncMarketsWithWorldShops; },
        get syncRelationshipsWithWorld() { return syncRelationshipsWithWorld; },
        get WORLD_CONSEQUENCE_STATES() { return WORLD_CONSEQUENCE_STATES; },
        get WORLD_KNOWLEDGE_SOURCES() { return WORLD_KNOWLEDGE_SOURCES; },
        get worldDebugActiveTrace() { return worldDebugActiveTrace; },
        get worldDebugActivity() { return worldDebugActivity; },
        get worldDebugEnabled() { return worldDebugEnabled; },
        get worldPersonPersona() { return worldPersonPersona; },
    });
    return getHordeWorldSocietyInstanceCache;
}

let getHordeWorldNpcSimulationInstanceCache;

function getHordeWorldNpcSimulationInstance() {
    if (!getHordeWorldNpcSimulationInstanceCache) getHordeWorldNpcSimulationInstanceCache = HordeWorldNpcSimulation.create({
        get addNpcKnowledge() { return addNpcKnowledge; },
        get addWorldNews() { return addWorldNews; },
        get adjustFactionRelation() { return adjustFactionRelation; },
        get advanceWorldConsequences() { return advanceWorldConsequences; },
        get buildNpcLocationIndex() { return buildNpcLocationIndex; },
        get createWorldConsequence() { return createWorldConsequence; },
        get describeWorldEventDeadline() { return describeWorldEventDeadline; },
        get driftFactionRelations() { return driftFactionRelations; },
        get FACTION_ALLY_AT() { return FACTION_ALLY_AT; },
        get FACTION_AMBIENT_FLOOR() { return FACTION_AMBIENT_FLOOR; },
        get FACTION_HOSTILE_AT() { return FACTION_HOSTILE_AT; },
        get FACTION_PAIR_CAP() { return FACTION_PAIR_CAP; },
        get FACTION_WAR_AT() { return FACTION_WAR_AT; },
        get factionRelationScore() { return factionRelationScore; },
        get factionStanding() { return factionStanding; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getWorldPathTravelTime() { return getWorldPathTravelTime; },
        get isScheduleBlockForWorldDay() { return isScheduleBlockForWorldDay; },
        get isValidScheduleTime() { return isValidScheduleTime; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get isNpcActive() { return isNpcActive; },
        get isNpcPinned() { return isNpcPinned; },
        get nextFactionAim() { return nextFactionAim; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get queueEngineEvent() { return queueEngineEvent; },
        get relationshipKey() { return relationshipKey; },
        get resolveFactionVictory() { return resolveFactionVictory; },
        get rotatingWorldWindow() { return rotatingWorldWindow; },
        get runSocietySimulationTick() { return runSocietySimulationTick; },
        get sessionNpcs() { return sessionNpcs; },
        get spreadWorldKnowledge() { return spreadWorldKnowledge; },
        get stableWorldRoll() { return stableWorldRoll; },
        get witnessesAt() { return witnessesAt; },
        get worldDebugActivity() { return worldDebugActivity; },
        get worldDebugModuleEnabled() { return worldDebugModuleEnabled; },
        get worldEventMinutesRemaining() { return worldEventMinutesRemaining; },
        get worldExitLegacySealed() { return worldExitLegacySealed; },
        get worldForSession() { return worldForSession; },
        get worldLinkedMovementVerdict() { return worldLinkedMovementVerdict; },
    });
    return getHordeWorldNpcSimulationInstanceCache;
}

let getHordeWorldAgentInstanceCache;

function getHordeWorldAgentInstance() {
    if (!getHordeWorldAgentInstanceCache) getHordeWorldAgentInstanceCache = HordeWorldAgent.create({
        get getWorldWeather() { return getWorldWeather; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get addWorldNews() { return addWorldNews; },
        get advanceNpcJourney() { return advanceNpcJourney; },
        get applyWorldAgentProposals() { return applyWorldAgentProposals; },
        get attemptWorldStateMutation() { return attemptWorldStateMutation; },
        get authHeaders() { return authHeaders; },
        get buildWorldAgentDigest() { return buildWorldAgentDigest; },
        get captureWorldTurnState() { return captureWorldTurnState; },
        get fetchWorldObservedJSON() { return fetchWorldObservedJSON; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get flushWorldActionFeedback() { return flushWorldActionFeedback; },
        get getLocationRef() { return getLocationRef; },
        get getWorldPathTravelTime() { return getWorldPathTravelTime; },
        get getWorldTimeData() { return getWorldTimeData; },
        get getWorldTravelLeg() { return getWorldTravelLeg; },
        get isLocalProvider() { return isLocalProvider; },
        get isNpcActive() { return isNpcActive; },
        get isNpcPinned() { return isNpcPinned; },
        get isScheduleBlockForWorldDay() { return isScheduleBlockForWorldDay; },
        get isValidScheduleTime() { return isValidScheduleTime; },
        get isVisibleToSession() { return isVisibleToSession; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeWorldAgentConfig() { return normalizeWorldAgentConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get parseWorldAgentPayload() { return parseWorldAgentPayload; },
        get processStructuredActions() { return processStructuredActions; },
        get providerApiBase() { return providerApiBase; },
        get queueEngineEvent() { return queueEngineEvent; },
        get rotatingWorldWindow() { return rotatingWorldWindow; },
        get runLivingWorldTick() { return runLivingWorldTick; },
        get safeJsonClone() { return safeJsonClone; },
        get sanitizeWorldAgentActions() { return sanitizeWorldAgentActions; },
        get saveWorldsState() { return saveWorldsState; },
        get sessionNpcs() { return sessionNpcs; },
        get startNpcJourney() { return startNpcJourney; },
        get state() { return state; },
        get structuredModelFor() { return structuredModelFor; },
        get WORLD_AGENT_FIELDS() { return WORLD_AGENT_FIELDS; },
        get worldActorEntryPermission() { return worldActorEntryPermission; },
        get worldActorTravelLeg() { return worldActorTravelLeg; },
        get worldAgentEffectState() { return worldAgentEffectState; },
        get worldAgentLocalObjectEvidenceAllowed() { return worldAgentLocalObjectEvidenceAllowed; },
        get worldDebugActivity() { return worldDebugActivity; },
        get worldExitLegacySealed() { return worldExitLegacySealed; },
        get worldExitLockConfig() { return worldExitLockConfig; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldForSession() { return worldForSession; },
        get worldLocationTravelBlock() { return worldLocationTravelBlock; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        set worldMutationInProgress(__hordeExtractValue__) { worldMutationInProgress = __hordeExtractValue__; },
        get worldNpcCanMove() { return worldNpcCanMove; },
        get worldNpcJourneyEdge() { return worldNpcJourneyEdge; },
        get worldStructuredActionFailures() { return worldStructuredActionFailures; },
        get worldTurnInProgress() { return worldTurnInProgress; },
    });
    return getHordeWorldAgentInstanceCache;
}

let getHordeWorldTravelInstanceCache;

function getHordeWorldTravelInstance() {
    if (!getHordeWorldTravelInstanceCache) getHordeWorldTravelInstanceCache = HordeWorldTravel.create({
        get applyPlayerTravelDoorStates() { return applyPlayerTravelDoorStates; },
        get findFuzzyLocation() { return findFuzzyLocation; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get findWorldTravelPathCore() { return findWorldTravelPathCore; },
        get formatWorldTravelMode() { return formatWorldTravelMode; },
        get getExitDirection() { return getExitDirection; },
        get getExitTargetName() { return getExitTargetName; },
        get getExitTravelTime() { return getExitTravelTime; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTravelLeg() { return getWorldTravelLeg; },
        get isImplicitWorldContainmentEdge() { return isImplicitWorldContainmentEdge; },
        get isNpcActive() { return isNpcActive; },
        get normalizeLocationSearchText() { return normalizeLocationSearchText; },
        get normalizeWorldTravelMode() { return normalizeWorldTravelMode; },
        get questTextKey() { return questTextKey; },
        get resolveWorldContainmentParent() { return resolveWorldContainmentParent; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get resolveWorldMovementTarget() { return resolveWorldMovementTarget; },
        get sessionNpcs() { return sessionNpcs; },
        get showToast() { return showToast; },
        get worldDoorPassagePreference() { return worldDoorPassagePreference; },
        get worldActorEntryPermission() { return worldActorEntryPermission; },
        get worldExitDoorKeys() { return worldExitDoorKeys; },
        get worldExitLegacySealed() { return worldExitLegacySealed; },
        get worldExitLockConfig() { return worldExitLockConfig; },
        get worldExitPhysicalDoor() { return worldExitPhysicalDoor; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldExitUnlockKey() { return worldExitUnlockKey; },
        get worldForSession() { return worldForSession; },
        get worldLocationTravelBlock() { return worldLocationTravelBlock; },
        get worldPlayerHoldsExitItem() { return worldPlayerHoldsExitItem; },
    });
    return getHordeWorldTravelInstanceCache;
}

let getHordeWorldWeatherInstanceCache;

function getHordeWorldWeatherInstance() {
    if (!getHordeWorldWeatherInstanceCache) getHordeWorldWeatherInstanceCache = HordeWorldWeather.create({
        get getWorldTimeData() { return getWorldTimeData; },
        get WORLD_WEATHER_TYPES() { return WORLD_WEATHER_TYPES; },
    });
    return getHordeWorldWeatherInstanceCache;
}

let getHordeWorldEconomyInstanceCache;

function getHordeWorldEconomyInstance() {
    if (!getHordeWorldEconomyInstanceCache) getHordeWorldEconomyInstanceCache = HordeWorldEconomy.create({
        get FACTION_STATUSES() { return FACTION_STATUSES; },
        get getLocationRef() { return getLocationRef; },
        get livingFactionFromWorld() { return livingFactionFromWorld; },
        get normalizeShopStock() { return normalizeShopStock; },
        get normalizeWorldFaction() { return normalizeWorldFaction; },
        get questTextKey() { return questTextKey; },
        get readWorldFactions() { return readWorldFactions; },
        get readWorldShop() { return readWorldShop; },
        get shopStockKey() { return shopStockKey; },
    });
    return getHordeWorldEconomyInstanceCache;
}

let getHordeWorldQuestsInstanceCache;

function getHordeWorldQuestsInstance() {
    if (!getHordeWorldQuestsInstanceCache) getHordeWorldQuestsInstanceCache = HordeWorldQuests.create({
        get applyPlayerStatChanges() { return applyPlayerStatChanges; },
        get evaluateQuestObjective() { return evaluateQuestObjective; },
        get evaluateQuestProgress() { return evaluateQuestProgress; },
        get findSessionQuest() { return findSessionQuest; },
        get formatQuestRewardSummary() { return formatQuestRewardSummary; },
        get getLocationRef() { return getLocationRef; },
        get grantQuestRewards() { return grantQuestRewards; },
        get makeQuestId() { return makeQuestId; },
        get normalizeQuestObjective() { return normalizeQuestObjective; },
        get normalizeQuestRewards() { return normalizeQuestRewards; },
        get normalizeQuestState() { return normalizeQuestState; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldStartingQuests() { return normalizeWorldStartingQuests; },
        get QUEST_OBJECTIVE_TYPES() { return QUEST_OBJECTIVE_TYPES; },
        get QUEST_STATUSES() { return QUEST_STATUSES; },
        get questTextKey() { return questTextKey; },
        get resolveNpcId() { return resolveNpcId; },
        get safeJsonClone() { return safeJsonClone; },
        get showToast() { return showToast; },
    });
    return getHordeWorldQuestsInstanceCache;
}

async function compressWorldShard(arg0) { return getHordeWorldPersistenceInstance().compressWorldShard.apply(this, arguments); }

async function decodeWorldShard(arg0) { return getHordeWorldPersistenceInstance().decodeWorldShard.apply(this, arguments); }

function worldPersistenceManifest(arg0) { return getHordeWorldPersistenceInstance().worldPersistenceManifest.apply(this, arguments); }

async function verifyWorldPersisted(arg0) { return getHordeWorldPersistenceInstance().verifyWorldPersisted.apply(this, arguments); }

async function livingWorldFileServiceAvailable() { return getHordeWorldPersistenceInstance().livingWorldFileServiceAvailable.apply(this, arguments); }

async function livingWorldFileRequest(arg0) { return getHordeWorldPersistenceInstance().livingWorldFileRequest.apply(this, arguments); }

function livingWorldFileWorld(arg0, arg1) { return getHordeWorldPersistenceInstance().livingWorldFileWorld.apply(this, arguments); }

async function writeLivingWorldFile(arg0, arg1) { return getHordeWorldPersistenceInstance().writeLivingWorldFile.apply(this, arguments); }

async function migrateMissingLivingWorldFiles() { return getHordeWorldPersistenceInstance().migrateMissingLivingWorldFiles.apply(this, arguments); }

function worldRecordsForPersistence(arg0) { return getHordeWorldPersistenceInstance().worldRecordsForPersistence.apply(this, arguments); }

async function loadPersistedWorldInstances() { return getHordeWorldPersistenceInstance().loadPersistedWorldInstances.apply(this, arguments); }

async function commitWorldMigrationAware(arg0) { return getHordeWorldPersistenceInstance().commitWorldMigrationAware.apply(this, arguments); }

async function persistWorldStateSnapshot() { return getHordeWorldPersistenceInstance().persistWorldStateSnapshot.apply(this, arguments); }

async function persistPreparedWorldTurn(arg0, arg1, arg2) { return getHordeWorldPersistenceInstance().persistPreparedWorldTurn.apply(this, arguments); }

async function saveWorldsState() { return getHordeWorldPersistenceInstance().saveWorldsState.apply(this, arguments); }

function createThronefallSandboxWorld() {
    return HordeVaeloraWorld.createThronefallSandboxWorld();
}

function createBellwether2005World() {
    return HordeBellwetherWorld.createBellwether2005World();
}

function normalizeWorldPresentation(arg0) { return getHordeWorldPersistenceInstance().normalizeWorldPresentation.apply(this, arguments); }

function worldPresentationForDisplay(arg0) { return getHordeWorldMediaInstance().worldPresentationForDisplay.apply(this, arguments); }

function worldMediaAsset(arg0, arg1) { return getHordeWorldMediaInstance().worldMediaAsset.apply(this, arguments); }

function worldMediaSource(arg0, arg1) { return getHordeWorldMediaInstance().worldMediaSource.apply(this, arguments); }

function worldMediaHash(arg0) { return getHordeWorldMediaInstance().worldMediaHash.apply(this, arguments); }

function addWorldMediaAsset(arg0, arg1, arg2) { return getHordeWorldMediaInstance().addWorldMediaAsset.apply(this, arguments); }

function worldMediaReferenceIds(arg0) { return getHordeWorldMediaInstance().worldMediaReferenceIds.apply(this, arguments); }

function pruneWorldMediaAssets(arg0) { return getHordeWorldMediaInstance().pruneWorldMediaAssets.apply(this, arguments); }

function worldMediaSummary(arg0) { return getHordeWorldMediaInstance().worldMediaSummary.apply(this, arguments); }

function normalizeWorldLedgerEntry(arg0) { return getHordeWorldLedgerInstance().normalizeWorldLedgerEntry.apply(this, arguments); }

function worldLedgerEntryKey(arg0) { return getHordeWorldLedgerInstance().worldLedgerEntryKey.apply(this, arguments); }

function appendWorldLedgerEntry(arg0, arg1) { return getHordeWorldLedgerInstance().appendWorldLedgerEntry.apply(this, arguments); }

function compactWorldLedger(arg0) { return getHordeWorldLedgerInstance().compactWorldLedger.apply(this, arguments); }

function retrieveWorldLedgerArchive(arg0, arg1) { return getHordeWorldLedgerInstance().retrieveWorldLedgerArchive.apply(this, arguments); }

function syncCurrentWorldSnapshotLedger(arg0) { return getHordeWorldLedgerInstance().syncCurrentWorldSnapshotLedger.apply(this, arguments); }

function replaceWorldLedger(arg0, arg1) { return getHordeWorldLedgerInstance().replaceWorldLedger.apply(this, arguments); }

function extractWorldLedgerEntry(arg0) { return getHordeWorldLedgerInstance().extractWorldLedgerEntry.apply(this, arguments); }

function stripWorldLedgerDirective(arg0) { return getHordeWorldLedgerInstance().stripWorldLedgerDirective.apply(this, arguments); }

function buildStructuredLedgerFallback(arg0, arg1) { return getHordeWorldLedgerInstance().buildStructuredLedgerFallback.apply(this, arguments); }

function buildLocalNarrativeLedgerFallback(arg0, arg1) { return getHordeWorldLedgerInstance().buildLocalNarrativeLedgerFallback.apply(this, arguments); }

async function recoverWorldLedgerEntry(arg0, arg1, arg2, arg3) { return getHordeWorldLedgerInstance().recoverWorldLedgerEntry.apply(this, arguments); }

function buildWorldSummary(arg0, arg1) { return getHordeWorldEpisodicMemoryInstance().buildWorldSummary.apply(this, arguments); }

function getExitTargetName(arg0) { return getHordeWorldTravelInstance().getExitTargetName.apply(this, arguments); }

function getExitDirection(arg0) { return getHordeWorldTravelInstance().getExitDirection.apply(this, arguments); }

function normalizeLocationSearchText(arg0) { return getHordeWorldTravelInstance().normalizeLocationSearchText.apply(this, arguments); }

function findFuzzyLocation(arg0, arg1) { return getHordeWorldTravelInstance().findFuzzyLocation.apply(this, arguments); }

function canTravelDirectly(arg0, arg1, arg2) { return getHordeWorldTravelInstance().canTravelDirectly.apply(this, arguments); }

function resolveWorldExitTarget(arg0, arg1) { return getHordeWorldTravelInstance().resolveWorldExitTarget.apply(this, arguments); }

function worldExitUnlockKey(arg0, arg1) { return getHordeWorldTravelInstance().worldExitUnlockKey.apply(this, arguments); }

function ensureWorldDoorIds(arg0) { return getHordeWorldTravelInstance().ensureWorldDoorIds.apply(this, arguments); }

function worldPlayerHoldsExitItem(arg0, arg1) { return getHordeWorldTravelInstance().worldPlayerHoldsExitItem.apply(this, arguments); }

function worldExitDoorKeys(arg0, arg1, arg2, arg3) { return getHordeWorldTravelInstance().worldExitDoorKeys.apply(this, arguments); }

function worldExitLockConfig(arg0) { return getHordeWorldTravelInstance().worldExitLockConfig.apply(this, arguments); }

function worldExitLegacySealed(arg0, arg1, arg2) { return getHordeWorldTravelInstance().worldExitLegacySealed.apply(this, arguments); }

function worldExitPhysicalDoor(arg0) { return getHordeWorldTravelInstance().worldExitPhysicalDoor.apply(this, arguments); }

function worldDoorPassagePreference(arg0) { return getHordeWorldTravelInstance().worldDoorPassagePreference.apply(this, arguments); }

function worldExitRequirement(arg0, arg1) { return getHordeWorldTravelInstance().worldExitRequirement.apply(this, arguments); }

function worldLocationTravelBlock(arg0, arg1) { return getHordeWorldTravelInstance().worldLocationTravelBlock.apply(this, arguments); }

function resolveWorldContainmentParent(arg0, arg1) { return getHordeWorldTravelInstance().resolveWorldContainmentParent.apply(this, arguments); }

function isImplicitWorldContainmentEdge(arg0, arg1, arg2) { return getHordeWorldTravelInstance().isImplicitWorldContainmentEdge.apply(this, arguments); }

function findWorldTravelPath(arg0, arg1, arg2) { return getHordeWorldTravelInstance().findWorldTravelPath.apply(this, arguments); }

function findWorldTravelPathCore(arg0, arg1, arg2) { return getHordeWorldTravelInstance().findWorldTravelPathCore.apply(this, arguments); }

function resolveWorldMovementTarget(arg0, arg1, arg2) { return getHordeWorldTravelInstance().resolveWorldMovementTarget.apply(this, arguments); }

async function correctWorldState(arg0, arg1, arg2) { return getHordeWorldSessionControllerInstance().correctWorldState.apply(this, arguments); }

function openWorldStateCorrection() { return getHordeWorldSessionControllerInstance().openWorldStateCorrection.apply(this, arguments); }

async function hardResetActiveWorldTimeline() { return getHordeWorldSessionControllerInstance().hardResetActiveWorldTimeline.apply(this, arguments); }

function resetWorldInsightFilters() { return getHordeWorldDirectorUiInstance().resetWorldInsightFilters.apply(this, arguments); }

function setWorldStatusTab(arg0) { return getHordeWorldDirectorUiInstance().setWorldStatusTab.apply(this, arguments); }

function jumpToWorldMessage(arg0) { return getHordeWorldDirectorUiInstance().jumpToWorldMessage.apply(this, arguments); }

function renderWorldPeopleDirectory(arg0, arg1, arg2) { return getHordeWorldDirectorUiInstance().renderWorldPeopleDirectory.apply(this, arguments); }

function worldWitnessedRelationshipEventsForMessage(arg0, arg1) { return getHordeWorldDirectorUiInstance().worldWitnessedRelationshipEventsForMessage.apply(this, arguments); }

function worldRelationshipEvidenceLabels(arg0, arg1) { return getHordeWorldDirectorUiInstance().worldRelationshipEvidenceLabels.apply(this, arguments); }

function worldVisibleTurnChanges(arg0, arg1) { return getHordeWorldDirectorUiInstance().worldVisibleTurnChanges.apply(this, arguments); }

function renderWorldHistoryDirectory(arg0, arg1) { return getHordeWorldDirectorUiInstance().renderWorldHistoryDirectory.apply(this, arguments); }

function renderWorldNpcDebugger(arg0, arg1) { return getHordeWorldDirectorUiInstance().renderWorldNpcDebugger.apply(this, arguments); }

function worldDebugEnabled() { return getHordeWorldDirectorUiInstance().worldDebugEnabled.apply(this, arguments); }
function worldDebugModuleEnabled(arg0) { return getHordeWorldDirectorUiInstance().worldDebugModuleEnabled.apply(this, arguments); }

function worldDebugKey(arg0, arg1) { return getHordeWorldDirectorUiInstance().worldDebugKey.apply(this, arguments); }

function worldDebugEntries(arg0, arg1) { return getHordeWorldDirectorUiInstance().worldDebugEntries.apply(this, arguments); }

function saveWorldDebugRecords(arg0, arg1, arg2) { return getHordeWorldDirectorUiInstance().saveWorldDebugRecords.apply(this, arguments); }

function worldDebugActivity(arg0, arg1, arg2) { return getHordeWorldDirectorUiInstance().worldDebugActivity.apply(this, arguments); }

function recordWorldDebugTurn(arg0, arg1, arg2) { return getHordeWorldDirectorUiInstance().recordWorldDebugTurn.apply(this, arguments); }

function worldTurnDebugRows(arg0, arg1) { return getHordeWorldDirectorUiInstance().worldTurnDebugRows.apply(this, arguments); }

function renderWorldTurnDebug(arg0, arg1) { return getHordeWorldDirectorUiInstance().renderWorldTurnDebug.apply(this, arguments); }

function renderWorldDirectorPanel(arg0, arg1) { return getHordeWorldDirectorUiInstance().renderWorldDirectorPanel.apply(this, arguments); }

function setupWorldPlayLogic() { return getHordeWorldPlayUiInstance().setupWorldPlayLogic.apply(this, arguments); }

function removeWorldTimelineOwnedContent(arg0, arg1) { return getHordeWorldSessionStateInstance().removeWorldTimelineOwnedContent.apply(this, arguments); }

function seedAuthoredItemStates(arg0, arg1) { return getHordeWorldSessionStateInstance().seedAuthoredItemStates.apply(this, arguments); }

function resetWorldTimeline(arg0, arg1) { return getHordeWorldSessionStateInstance().resetWorldTimeline.apply(this, arguments); }

function getCurrentWorldSession() { return getHordeWorldSessionStateInstance().getCurrentWorldSession.apply(this, arguments); }

function prepareCurrentWorldSession() { return getHordeWorldSessionStateInstance().prepareCurrentWorldSession.apply(this, arguments); }

function questTextKey(arg0) { return getHordeWorldQuestsInstance().questTextKey.apply(this, arguments); }

function makeQuestId(arg0) { return getHordeWorldQuestsInstance().makeQuestId.apply(this, arguments); }

function normalizeQuestRewards(arg0) { return getHordeWorldQuestsInstance().normalizeQuestRewards.apply(this, arguments); }

function normalizeQuestObjective(arg0) { return getHordeWorldQuestsInstance().normalizeQuestObjective.apply(this, arguments); }

function normalizeWorldStartingQuests(arg0) { return getHordeWorldQuestsInstance().normalizeWorldStartingQuests.apply(this, arguments); }

function seedWorldStartingQuests(arg0, arg1) { return getHordeWorldQuestsInstance().seedWorldStartingQuests.apply(this, arguments); }

function normalizeQuestState(arg0, arg1) { return getHordeWorldQuestsInstance().normalizeQuestState.apply(this, arguments); }

function findSessionQuest(arg0, arg1) { return getHordeWorldQuestsInstance().findSessionQuest.apply(this, arguments); }

function formatQuestRewardSummary(arg0) { return getHordeWorldQuestsInstance().formatQuestRewardSummary.apply(this, arguments); }

function grantQuestRewards(arg0, arg1, arg2) { return getHordeWorldQuestsInstance().grantQuestRewards.apply(this, arguments); }

function evaluateQuestObjective(arg0, arg1, arg2) { return getHordeWorldQuestsInstance().evaluateQuestObjective.apply(this, arguments); }

function evaluateQuestProgress(arg0, arg1) { return getHordeWorldQuestsInstance().evaluateQuestProgress.apply(this, arguments); }

function applyQuestUpdates(arg0, arg1, arg2) { return getHordeWorldQuestsInstance().applyQuestUpdates.apply(this, arguments); }

function getQuestPrompt(arg0, arg1) { return getHordeWorldQuestsInstance().getQuestPrompt.apply(this, arguments); }

function extractQuestUpdateDirective(arg0) { return getHordeWorldQuestsInstance().extractQuestUpdateDirective.apply(this, arguments); }

function openWorldQuestManager() { return getHordeWorldPlayUiInstance().openWorldQuestManager.apply(this, arguments); }

async function createNewWorldSession() { return getHordeWorldSessionControllerInstance().createNewWorldSession.apply(this, arguments); }

function sessionRoleSelections(arg0, arg1) { return getHordeWorldSessionControllerInstance().sessionRoleSelections.apply(this, arguments); }

function renderSessionRoleSetup(arg0, arg1, arg2) { return getHordeWorldSessionControllerInstance().renderSessionRoleSetup.apply(this, arguments); }

function openSessionZero(arg0) { return getHordeWorldSessionControllerInstance().openSessionZero.apply(this, arguments); }

function openNpcDossier(arg0) { return getHordeWorldSessionControllerInstance().openNpcDossier.apply(this, arguments); }

async function runWorldBackgroundCatchUp(arg0, arg1) { return getHordeWorldSessionControllerInstance().runWorldBackgroundCatchUp.apply(this, arguments); }

function enterWorld(arg0) { return getHordeWorldSessionControllerInstance().enterWorld.apply(this, arguments); }

async function travelThroughWorldExit(arg0, arg1, arg2) { return getHordeWorldSessionControllerInstance().travelThroughWorldExit.apply(this, arguments); }

function recordEngineWorldTravel(arg0, arg1, arg2) { return getHordeWorldSessionControllerInstance().recordEngineWorldTravel.apply(this, arguments); }

async function commitWorldPlayerStateChange(arg0, arg1, arg2) { return getHordeWorldSessionControllerInstance().commitWorldPlayerStateChange.apply(this, arguments); }

function worldPlayReadProjection(arg0, arg1) { return getHordeWorldPlayUiInstance().worldPlayReadProjection.apply(this, arguments); }

function playWorldLocationBgm(arg0, arg1) { return getHordeWorldPlayUiInstance().playWorldLocationBgm.apply(this, arguments); }

function renderWorldPlayState() { return getHordeWorldPlayUiInstance().renderWorldPlayState.apply(this, arguments); }

function worldSpeakerAliases(arg0) { return getHordeWorldMessagesUiInstance().worldSpeakerAliases.apply(this, arguments); }

function maskWorldQuotedText(arg0) { return getHordeWorldMessagesUiInstance().maskWorldQuotedText.apply(this, arguments); }

function worldNpcMentions(arg0, arg1) { return getHordeWorldMessagesUiInstance().worldNpcMentions.apply(this, arguments); }

function worldNarrativeFocus(arg0, arg1) { return getHordeWorldMessagesUiInstance().worldNarrativeFocus.apply(this, arguments); }

function worldDialogueSpeaker(arg0, arg1, arg2, arg3) { return getHordeWorldMessagesUiInstance().worldDialogueSpeaker.apply(this, arguments); }

function renderWorldDialogueCard(arg0, arg1, arg2) { return getHordeWorldMessagesUiInstance().renderWorldDialogueCard.apply(this, arguments); }

function worldNarrativeSegments(arg0, arg1) { return getHordeWorldMessagesUiInstance().worldNarrativeSegments.apply(this, arguments); }

function renderWorldNarrativeHtml(arg0, arg1) { return getHordeWorldMessagesUiInstance().renderWorldNarrativeHtml.apply(this, arguments); }

function stopWorldSpeech() { return getHordeWorldSpeechUiInstance().stopWorldSpeech.apply(this, arguments); }

function worldSpeechPlainText(arg0) { return getHordeWorldSpeechUiInstance().worldSpeechPlainText.apply(this, arguments); }

function worldSpeechChunks(arg0) { return getHordeWorldSpeechUiInstance().worldSpeechChunks.apply(this, arguments); }

function worldMingEmotion(arg0, arg1) { return getHordeWorldSpeechUiInstance().worldMingEmotion.apply(this, arguments); }

function worldSpeechParts(arg0, arg1) { return getHordeWorldSpeechUiInstance().worldSpeechParts.apply(this, arguments); }

function worldPlayerMessageForReply(arg0, arg1) { return getHordeWorldMessagesUiInstance().worldPlayerMessageForReply.apply(this, arguments); }

function worldPlayerSpeechParts(arg0, arg1, arg2) { return getHordeWorldSpeechUiInstance().worldPlayerSpeechParts.apply(this, arguments); }

function worldTurnSpeechParts(arg0, arg1, arg2, arg3) { return getHordeWorldSpeechUiInstance().worldTurnSpeechParts.apply(this, arguments); }

async function playWorldSpeechParts(arg0, arg1, arg2) { return getHordeWorldSpeechUiInstance().playWorldSpeechParts.apply(this, arguments); }

function renderWorldPlayerMessageHtml(arg0, arg1) { return getHordeWorldMessagesUiInstance().renderWorldPlayerMessageHtml.apply(this, arguments); }

function worldMessageRenderSignature(arg0, arg1) { return getHordeWorldMessagesUiInstance().worldMessageRenderSignature.apply(this, arguments); }

function reconcileWorldMessages(arg0, arg1, arg2) { return getHordeWorldMessagesUiInstance().reconcileWorldMessages.apply(this, arguments); }

function appendWorldMessageUI(arg0) { return getHordeWorldMessagesUiInstance().appendWorldMessageUI.apply(this, arguments); }

function captureWorldTurnState(arg0, arg1) { return getHordeWorldHistoryInstance().captureWorldTurnState.apply(this, arguments); }

function worldSnapshotDiff(arg0, arg1) { return getHordeWorldHistoryInstance().worldSnapshotDiff.apply(this, arguments); }

function worldSnapshotApply(arg0, arg1) { return getHordeWorldHistoryInstance().worldSnapshotApply.apply(this, arguments); }

function materializeWorldTurnSnapshot(arg0, arg1) { return getHordeWorldHistoryInstance().materializeWorldTurnSnapshot.apply(this, arguments); }

function compactWorldHistorySnapshots(arg0, arg1) { return getHordeWorldHistoryInstance().compactWorldHistorySnapshots.apply(this, arguments); }

function ensureWorldRerollBaseSnapshot(arg0, arg1) { return getHordeWorldHistoryInstance().ensureWorldRerollBaseSnapshot.apply(this, arguments); }

function restoreWorldTurnState(arg0, arg1, arg2) { return getHordeWorldHistoryInstance().restoreWorldTurnState.apply(this, arguments); }

function rollbackWorldTimeline(arg0, arg1, arg2, arg3) { return getHordeWorldHistoryInstance().rollbackWorldTimeline.apply(this, arguments); }

function attemptWorldStateMutation(arg0, arg1, arg2) { return getHordeWorldHistoryInstance().attemptWorldStateMutation.apply(this, arguments); }

function captureWorldTakeMetadata(arg0) { return getHordeWorldHistoryInstance().captureWorldTakeMetadata.apply(this, arguments); }

function applyWorldTakeMetadata(arg0, arg1) { return getHordeWorldHistoryInstance().applyWorldTakeMetadata.apply(this, arguments); }

function addWorldMessage(arg0, arg1) { return getHordeWorldMessagesUiInstance().addWorldMessage.apply(this, arguments); }

async function getMemoryMatrixContext(arg0, arg1, arg2) { return getHordeWorldEpisodicMemoryInstance().getMemoryMatrixContext.apply(this, arguments); }

function getObservationWindow(arg0) { return getHordeWorldEpisodicMemoryInstance().getObservationWindow.apply(this, arguments); }

function selectWorldNpcKnowledge(arg0, arg1) { return getHordeWorldEpisodicMemoryInstance().selectWorldNpcKnowledge.apply(this, arguments); }

function isVisibleToSession(arg0, arg1) { return getHordeWorldSessionStateInstance().isVisibleToSession.apply(this, arguments); }

function sessionNpcs(arg0, arg1) { return getHordeWorldSessionStateInstance().sessionNpcs.apply(this, arguments); }

function worldNpcMovementNarration(arg0, arg1, arg2) { return getHordeWorldSessionStateInstance().worldNpcMovementNarration.apply(this, arguments); }

function sessionLocations(arg0, arg1) { return getHordeWorldSessionStateInstance().sessionLocations.apply(this, arguments); }

function worldForSession(arg0, arg1) { return getHordeWorldSessionStateInstance().worldForSession.apply(this, arguments); }

function flushWorldActionFeedback(arg0) { return getHordeWorldSessionStateInstance().flushWorldActionFeedback.apply(this, arguments); }

function addSessionDynamicExit(arg0, arg1, arg2) { return getHordeWorldSessionStateInstance().addSessionDynamicExit.apply(this, arguments); }

function rotatingWorldWindow(arg0, arg1) { return getHordeWorldSessionStateInstance().rotatingWorldWindow.apply(this, arguments); }

function selectForegroundNpcs(arg0, arg1, arg2, arg3) { return getHordeWorldSessionStateInstance().selectForegroundNpcs.apply(this, arguments); }

function normalizedNpcNameParts(arg0) { return getHordeWorldSessionStateInstance().normalizedNpcNameParts.apply(this, arguments); }

function npcReferenceVariants(arg0) { return getHordeWorldSessionStateInstance().npcReferenceVariants.apply(this, arguments); }

function findReferencedWorldNpcs(arg0, arg1, arg2) { return getHordeWorldSessionStateInstance().findReferencedWorldNpcs.apply(this, arguments); }

function isNpcActive(arg0) { return getHordeWorldSessionStateInstance().isNpcActive.apply(this, arguments); }

function resolveNpcId(arg0, arg1) { return getHordeWorldSessionStateInstance().resolveNpcId.apply(this, arguments); }

function applyWorldExitUnlocks(arg0, arg1, arg2) { return getHordeWorldSessionStateInstance().applyWorldExitUnlocks.apply(this, arguments); }

function sanitizeCheckOutcomeActions(arg0) { return getHordeWorldSessionStateInstance().sanitizeCheckOutcomeActions.apply(this, arguments); }

function processStructuredActions(arg0) { return getHordeWorldSessionStateInstance().processStructuredActions.apply(this, arguments); }

async function renderWorldMap() { return getHordeWorldPlayUiInstance().renderWorldMap.apply(this, arguments); }

function getLocationRef(arg0, arg1) { return getHordeWorldStateProjectionInstance().getLocationRef.apply(this, arguments); }

function getWorldTimeData(world, sess) {
    return globalThis.HordeWorldTime.getWorldTimeData(world, sess);
}

function describeWorldEventDeadline(arg0, arg1, arg2) { return getHordeWorldStateProjectionInstance().describeWorldEventDeadline.apply(this, arguments); }

function worldEventMinutesRemaining(arg0, arg1, arg2) { return getHordeWorldStateProjectionInstance().worldEventMinutesRemaining.apply(this, arguments); }

function parseWorldSpokenClockHour(arg0, arg1) { return getHordeWorldStateProjectionInstance().parseWorldSpokenClockHour.apply(this, arguments); }

function worldConditionalSearchPromise(arg0, arg1, arg2, arg3) { return getHordeWorldStateProjectionInstance().worldConditionalSearchPromise.apply(this, arguments); }

function worldDeadlineNarrativeSourceKey(arg0, arg1) { return getHordeWorldStateProjectionInstance().worldDeadlineNarrativeSourceKey.apply(this, arguments); }

function reconcileNarratedWorldDeadlines(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldStateProjectionInstance().reconcileNarratedWorldDeadlines.apply(this, arguments); }

function recoverNarratedUrgentDeadline(arg0, arg1, arg2) { return getHordeWorldStateProjectionInstance().recoverNarratedUrgentDeadline.apply(this, arguments); }

function getWorldWeekday(arg0, arg1) { return getHordeWorldStateProjectionInstance().getWorldWeekday.apply(this, arguments); }

function isScheduleBlockForWorldDay(arg0, arg1, arg2) { return getHordeWorldStateProjectionInstance().isScheduleBlockForWorldDay.apply(this, arguments); }

function getWorldWeather(arg0, arg1) { return getHordeWorldWeatherInstance().getWorldWeather.apply(this, arguments); }

function getExitTravelTime(arg0, arg1, arg2) { return getHordeWorldTravelInstance().getExitTravelTime.apply(this, arguments); }

function getWorldTravelLeg(arg0, arg1, arg2) { return getHordeWorldTravelInstance().getWorldTravelLeg.apply(this, arguments); }

function describeWorldTravelLeg(arg0) { return getHordeWorldTravelInstance().describeWorldTravelLeg.apply(this, arguments); }

function applyTravelTime(arg0, arg1, arg2, arg3) { return getHordeWorldTravelInstance().applyTravelTime.apply(this, arguments); }

function getWorldPathTravelTime(arg0, arg1) { return getHordeWorldTravelInstance().getWorldPathTravelTime.apply(this, arguments); }

function applyPlayerTravelDoorStates(arg0, arg1, arg2) { return getHordeWorldTravelInstance().applyPlayerTravelDoorStates.apply(this, arguments); }

function movePlayerAlongWorldPath(arg0, arg1, arg2) { return getHordeWorldTravelInstance().movePlayerAlongWorldPath.apply(this, arguments); }

function isNpcPinned(arg0, arg1) { return getHordeWorldNpcSimulationInstance().isNpcPinned.apply(this, arguments); }

function queueEngineEvent(arg0, arg1) { return getHordeWorldNpcSimulationInstance().queueEngineEvent.apply(this, arguments); }

function isValidScheduleTime(arg0) { return getHordeWorldNpcSimulationInstance().isValidScheduleTime.apply(this, arguments); }

function normalizeShopStock(arg0, arg1) { return getHordeWorldEconomyInstance().normalizeShopStock.apply(this, arguments); }

function normalizeWorldShops(arg0) { return getHordeWorldEconomyInstance().normalizeWorldShops.apply(this, arguments); }

function readWorldShop(arg0) { return getHordeWorldEconomyInstance().readWorldShop.apply(this, arguments); }

function shopStockKey(arg0) { return getHordeWorldEconomyInstance().shopStockKey.apply(this, arguments); }

function seedMarketsFromWorld(arg0) { return getHordeWorldEconomyInstance().seedMarketsFromWorld.apply(this, arguments); }

function syncMarketsWithWorldShops(arg0, arg1) { return getHordeWorldEconomyInstance().syncMarketsWithWorldShops.apply(this, arguments); }

function normalizeWorldFaction(arg0, arg1) { return getHordeWorldEconomyInstance().normalizeWorldFaction.apply(this, arguments); }

function normalizeWorldFactions(arg0) { return getHordeWorldEconomyInstance().normalizeWorldFactions.apply(this, arguments); }

function readWorldFactions(arg0) { return getHordeWorldEconomyInstance().readWorldFactions.apply(this, arguments); }

function livingFactionFromWorld(arg0) { return getHordeWorldEconomyInstance().livingFactionFromWorld.apply(this, arguments); }

function seedFactionsFromWorld(arg0) { return getHordeWorldEconomyInstance().seedFactionsFromWorld.apply(this, arguments); }

function syncFactionsWithWorld(arg0, arg1) { return getHordeWorldEconomyInstance().syncFactionsWithWorld.apply(this, arguments); }

function normalizeWorldRelationship(arg0) { return getHordeWorldSocietyInstance().normalizeWorldRelationship.apply(this, arguments); }

function normalizeWorldRelationships(arg0) { return getHordeWorldSocietyInstance().normalizeWorldRelationships.apply(this, arguments); }

function readWorldRelationships(arg0) { return getHordeWorldSocietyInstance().readWorldRelationships.apply(this, arguments); }

function seedRelationshipsFromWorld(arg0) { return getHordeWorldSocietyInstance().seedRelationshipsFromWorld.apply(this, arguments); }

function syncRelationshipsWithWorld(arg0, arg1) { return getHordeWorldSocietyInstance().syncRelationshipsWithWorld.apply(this, arguments); }

function authoredLocationState(arg0) { return getHordeWorldSocietyInstance().authoredLocationState.apply(this, arguments); }

function seedLocationStatesFromWorld(arg0) { return getHordeWorldSocietyInstance().seedLocationStatesFromWorld.apply(this, arguments); }

function syncLocationStatesWithWorld(arg0, arg1) { return getHordeWorldSocietyInstance().syncLocationStatesWithWorld.apply(this, arguments); }

function normalizeWorldSandboxConfig(arg0) { return getHordeWorldSocietyInstance().normalizeWorldSandboxConfig.apply(this, arguments); }

function seedWorldSocietyState(arg0) { return getHordeWorldSocietyInstance().seedWorldSocietyState.apply(this, arguments); }

function normalizeWorldSocietyState(arg0, arg1) { return getHordeWorldSocietyInstance().normalizeWorldSocietyState.apply(this, arguments); }

function normalizeAuthoredWorld(arg0) { return getHordeWorldSocietyInstance().normalizeAuthoredWorld.apply(this, arguments); }

function normalizeNpcKnowledgeEntry(arg0) { return getHordeWorldSocietyInstance().normalizeNpcKnowledgeEntry.apply(this, arguments); }

function addNpcKnowledge(arg0, arg1, arg2, arg3) { return getHordeWorldSocietyInstance().addNpcKnowledge.apply(this, arguments); }

function normalizeWorldConsequences(arg0, arg1) { return getHordeWorldSocietyInstance().normalizeWorldConsequences.apply(this, arguments); }

function createWorldConsequence(arg0, arg1, arg2) { return getHordeWorldSocietyInstance().createWorldConsequence.apply(this, arguments); }

function advanceWorldConsequences(arg0, arg1, arg2) { return getHordeWorldSocietyInstance().advanceWorldConsequences.apply(this, arguments); }

function normalizeLivingWorldState(arg0, arg1) { return getHordeWorldSocietyInstance().normalizeLivingWorldState.apply(this, arguments); }

function stableWorldRoll(arg0) { return getHordeWorldSocietyInstance().stableWorldRoll.apply(this, arguments); }

function getTimelinePersona(arg0) { return getHordeWorldSocietyInstance().getTimelinePersona.apply(this, arguments); }

function worldPersonPersona(arg0) { return getHordeWorldSocietyInstance().worldPersonPersona.apply(this, arguments); }

function adoptWorldPerson(arg0, arg1, arg2) { return getHordeWorldSocietyInstance().adoptWorldPerson.apply(this, arguments); }

function lifeSeedSlug(arg0) { return getHordeWorldSocietyInstance().lifeSeedSlug.apply(this, arguments); }

function chooseTimelineHome(arg0, arg1) { return getHordeWorldSocietyInstance().chooseTimelineHome.apply(this, arguments); }

function authoredStartingRelationshipSeeds(arg0, arg1) { return getHordeWorldSocietyInstance().authoredStartingRelationshipSeeds.apply(this, arguments); }

function fallbackTimelineLifePlan(arg0, arg1, arg2, arg3) { return getHordeWorldSocietyInstance().fallbackTimelineLifePlan.apply(this, arguments); }

async function requestTimelineLifePlan(arg0, arg1, arg2, arg3) { return getHordeWorldSocietyInstance().requestTimelineLifePlan.apply(this, arguments); }

function applyTimelineLifePlan(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldSocietyInstance().applyTimelineLifePlan.apply(this, arguments); }

function minimalTimelineOriginPlan(arg0, arg1, arg2, arg3) { return getHordeWorldSocietyInstance().minimalTimelineOriginPlan.apply(this, arguments); }

async function initializeTimelineLife(arg0, arg1, arg2) { return getHordeWorldSocietyInstance().initializeTimelineLife.apply(this, arguments); }

function applyStartingLifeToSession(arg0, arg1, arg2) { return getHordeWorldSocietyInstance().applyStartingLifeToSession.apply(this, arguments); }

function runSocietySimulationTick(arg0, arg1, arg2) { return getHordeWorldSocietyInstance().runSocietySimulationTick.apply(this, arguments); }

function getLocalSocietySettlement(arg0, arg1) { return getHordeWorldSocietyInstance().getLocalSocietySettlement.apply(this, arguments); }

function getWorldSocietyPrompt(arg0, arg1) { return getHordeWorldSocietyInstance().getWorldSocietyPrompt.apply(this, arguments); }

function addWorldNews(arg0, arg1) { return getHordeWorldSocietyInstance().addWorldNews.apply(this, arguments); }

function buildNpcLocationIndex(arg0, arg1) { return getHordeWorldSocietyInstance().buildNpcLocationIndex.apply(this, arguments); }

function witnessesAt(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldSocietyInstance().witnessesAt.apply(this, arguments); }

function spreadWorldKnowledge(arg0, arg1, arg2, arg3) { return getHordeWorldSocietyInstance().spreadWorldKnowledge.apply(this, arguments); }

function updatePlaystyleProfile(arg0, arg1) { return getHordeWorldSocietyInstance().updatePlaystyleProfile.apply(this, arguments); }

function relationshipKey(arg0, arg1) { return getHordeWorldSocietyInstance().relationshipKey.apply(this, arguments); }

function nextFactionAim(arg0, arg1) { return getHordeWorldNpcSimulationInstance().nextFactionAim.apply(this, arguments); }

function livingFactionById(arg0, arg1) { return getHordeWorldNpcSimulationInstance().livingFactionById.apply(this, arguments); }

function factionRelationScore(arg0, arg1) { return getHordeWorldNpcSimulationInstance().factionRelationScore.apply(this, arguments); }

function adjustFactionRelation(arg0, arg1, arg2, arg3) { return getHordeWorldNpcSimulationInstance().adjustFactionRelation.apply(this, arguments); }

function factionStanding(arg0, arg1) { return getHordeWorldNpcSimulationInstance().factionStanding.apply(this, arguments); }

function resolveFactionVictory(arg0, arg1, arg2, arg3) { return getHordeWorldNpcSimulationInstance().resolveFactionVictory.apply(this, arguments); }

function driftFactionRelations(arg0, arg1, arg2) { return getHordeWorldNpcSimulationInstance().driftFactionRelations.apply(this, arguments); }

function runLivingWorldTick(arg0, arg1) { return getHordeWorldNpcSimulationInstance().runLivingWorldTick.apply(this, arguments); }
function tickNpcVitals(arg0, arg1, arg2, arg3) { return getHordeWorldNpcSimulationInstance().tickNpcVitals.apply(this, arguments); }

function getLivingWorldPrompt(arg0, arg1) { return getHordeWorldNpcSimulationInstance().getLivingWorldPrompt.apply(this, arguments); }

function normalizeWorldAgentConfig(arg0) { return getHordeWorldAgentInstance().normalizeWorldAgentConfig.apply(this, arguments); }

function shouldRunWorldAgent(arg0, arg1) { return getHordeWorldAgentInstance().shouldRunWorldAgent.apply(this, arguments); }

function worldAgentLocalObjectEvidenceAllowed() { return getHordeWorldAgentInstance().worldAgentLocalObjectEvidenceAllowed.apply(this, arguments); }

function buildWorldAgentDigest(arg0, arg1) { return getHordeWorldAgentInstance().buildWorldAgentDigest.apply(this, arguments); }

function bumpWorldEpoch(arg0) { return getHordeWorldAgentInstance().bumpWorldEpoch.apply(this, arguments); }

function sanitizeWorldAgentActions(arg0) { return getHordeWorldAgentInstance().sanitizeWorldAgentActions.apply(this, arguments); }

function worldAgentEffectState(arg0, arg1) { return getHordeWorldAgentInstance().worldAgentEffectState.apply(this, arguments); }

function worldStructuredActionFailures(arg0) { return getHordeWorldAgentInstance().worldStructuredActionFailures.apply(this, arguments); }

function applyWorldAgentProposals(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldAgentInstance().applyWorldAgentProposals.apply(this, arguments); }

async function runWorldAgent(arg0, arg1) { return getHordeWorldAgentInstance().runWorldAgent.apply(this, arguments); }

function parseWorldAgentPayload(arg0) { return getHordeWorldAgentInstance().parseWorldAgentPayload.apply(this, arguments); }

function worldNpcJourneyEdge(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldAgentInstance().worldNpcJourneyEdge.apply(this, arguments); }

function worldActorTravelLeg(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldAgentInstance().worldActorTravelLeg.apply(this, arguments); }

function worldLinkedTravelPreflight(arg0, arg1, arg2) { return getHordeWorldAgentInstance().worldLinkedTravelPreflight.apply(this, arguments); }

function worldLinkedMovementVerdict(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldAgentInstance().worldLinkedMovementVerdict.apply(this, arguments); }

function startLinkedNpcJourney(arg0, arg1, arg2) { return getHordeWorldAgentInstance().startLinkedNpcJourney.apply(this, arguments); }

function advanceNpcJourney(arg0, arg1, arg2, arg3) { return getHordeWorldAgentInstance().advanceNpcJourney.apply(this, arguments); }

function startNpcJourney(arg0, arg1, arg2, arg3, arg4, arg5) { return getHordeWorldAgentInstance().startNpcJourney.apply(this, arguments); }

function syncNPCSchedules(arg0, arg1) { return getHordeWorldAgentInstance().syncNPCSchedules.apply(this, arguments); }

function worldVisualProvider(arg0) { return getHordeWorldMediaInstance().worldVisualProvider.apply(this, arguments); }

function worldVisualModel(arg0, arg1) { return getHordeWorldMediaInstance().worldVisualModel.apply(this, arguments); }

async function makeWorldVisualPortable(arg0, arg1, arg2) { return getHordeWorldMediaInstance().makeWorldVisualPortable.apply(this, arguments); }

async function generateWorldVisual(arg0, arg1) { return getHordeWorldMediaInstance().generateWorldVisual.apply(this, arguments); }

function worldVisualStylePrompt(arg0) { return getHordeWorldMediaInstance().worldVisualStylePrompt.apply(this, arguments); }

async function generateWorldLocationBackground(arg0, arg1) { return getHordeWorldMediaInstance().generateWorldLocationBackground.apply(this, arguments); }

async function generateWorldNpcPortrait(arg0, arg1) { return getHordeWorldMediaInstance().generateWorldNpcPortrait.apply(this, arguments); }

async function generateWorldMapSkin(arg0) { return getHordeWorldMediaInstance().generateWorldMapSkin.apply(this, arguments); }
