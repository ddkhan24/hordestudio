/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeWorldTurnErrorUiInstanceCache;

function getHordeWorldTurnErrorUiInstance() {
    if (!getHordeWorldTurnErrorUiInstanceCache) getHordeWorldTurnErrorUiInstanceCache = HordeWorldTurnErrorUi.create({
        get clearWorldTurnError() { return clearWorldTurnError; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get renderWorldTurnDebug() { return renderWorldTurnDebug; },
        get setWorldStatusTab() { return setWorldStatusTab; },
        get showToast() { return showToast; },
        get state() { return state; },
        get worldDebugSelectedTurnKey() { return worldDebugSelectedTurnKey; },
        set worldDebugSelectedTurnKey(__hordeExtractValue__________________________________) { worldDebugSelectedTurnKey = __hordeExtractValue__________________________________; },
        get worldTurnDebugRows() { return worldTurnDebugRows; },
    });
    return getHordeWorldTurnErrorUiInstanceCache;
}

let getHordeWorldModelTransportInstanceCache;

function getHordeWorldModelTransportInstance() {
    if (!getHordeWorldModelTransportInstanceCache) getHordeWorldModelTransportInstanceCache = HordeWorldModelTransport.create({
        get apiBase() { return apiBase; },
        get ENGINE_STATE_KEYS() { return ENGINE_STATE_KEYS; },
        get normalizedProviderId() { return normalizedProviderId; },
        get recordWorldModelAttempt() { return recordWorldModelAttempt; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get saveWorldsState() { return saveWorldsState; },
        get state() { return state; },
        get WORLD_MODEL_ATTEMPT_LIMIT() { return WORLD_MODEL_ATTEMPT_LIMIT; },
        get worldControlWithoutCurrentAction() { return worldControlWithoutCurrentAction; },
        get worldPlayerEchoPrefix() { return worldPlayerEchoPrefix; },
        get worldReportedModelUsage() { return worldReportedModelUsage; },
    });
    return getHordeWorldModelTransportInstanceCache;
}

let getHordeWorldTurnContextBuilderInstanceCache;

function getHordeWorldTurnContextBuilderInstance() {
    if (!getHordeWorldTurnContextBuilderInstanceCache) getHordeWorldTurnContextBuilderInstanceCache = HordeWorldTurnContextBuilder.create({
        get extractUserMovementTarget() { return extractUserMovementTarget; },
        get getLocationRef() { return getLocationRef; },
        get isNpcActive() { return isNpcActive; },
        get isVisibleToSession() { return isVisibleToSession; },
        get normalizeLocationSearchText() { return normalizeLocationSearchText; },
        get normalizeWorldKernelConfig() { return normalizeWorldKernelConfig; },
        get resolveNpcId() { return resolveNpcId; },
        get resolveWorldActorId() { return resolveWorldActorId; },
        get resolveWorldContainmentParent() { return resolveWorldContainmentParent; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get resolveWorldMovementTarget() { return resolveWorldMovementTarget; },
        get sessionNpcs() { return sessionNpcs; },
        get worldForSession() { return worldForSession; },
    });
    return getHordeWorldTurnContextBuilderInstanceCache;
}

let getHordeWorldReceiptValidationInstanceCache;

function getHordeWorldReceiptValidationInstance() {
    if (!getHordeWorldReceiptValidationInstanceCache) getHordeWorldReceiptValidationInstanceCache = HordeWorldReceiptValidation.create({
        get buildWorldSceneFrame() { return buildWorldSceneFrame; },
        get ENGINE_STATE_KEYS() { return ENGINE_STATE_KEYS; },
        get extractInlineWorldStatePayload() { return extractInlineWorldStatePayload; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getLocationRef() { return getLocationRef; },
        get getWorldPathTravelTime() { return getWorldPathTravelTime; },
        get getWorldTimeData() { return getWorldTimeData; },
        get isNpcActive() { return isNpcActive; },
        get normalizeWorldDiceConfig() { return normalizeWorldDiceConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldKernelConfig() { return normalizeWorldKernelConfig; },
        get normalizeWorldTurnReceipt() { return normalizeWorldTurnReceipt; },
        get parseExplicitWorldWaitMinutes() { return parseExplicitWorldWaitMinutes; },
        get prepareWorldIntroducedActors() { return prepareWorldIntroducedActors; },
        get recoverActorScopedWorldAttempt() { return recoverActorScopedWorldAttempt; },
        get recoverActorScopedWorldPickup() { return recoverActorScopedWorldPickup; },
        get recoverWorldEscortHandoff() { return recoverWorldEscortHandoff; },
        get recoverWorldRestraintRelease() { return recoverWorldRestraintRelease; },
        get resolveWorldActorId() { return resolveWorldActorId; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get safeJsonClone() { return safeJsonClone; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get sessionNpcs() { return sessionNpcs; },
        get unwrapWorldTurnReceipt() { return unwrapWorldTurnReceipt; },
        get WORLD_TURN_EVENT_TYPES() { return WORLD_TURN_EVENT_TYPES; },
        get worldCompletedPlayerInventoryGain() { return worldCompletedPlayerInventoryGain; },
        get worldCompletedPlayerPickupSentence() { return worldCompletedPlayerPickupSentence; },
        get worldConsumptionClauses() { return worldConsumptionClauses; },
        get worldConsumptionMentionsItem() { return worldConsumptionMentionsItem; },
        get worldForSession() { return worldForSession; },
        get worldItemReferenceMatches() { return worldItemReferenceMatches; },
        get worldNarrativeSentences() { return worldNarrativeSentences; },
        get worldNegatedActionClaim() { return worldNegatedActionClaim; },
        get worldNpcCanMove() { return worldNpcCanMove; },
        get worldPickupIntentObjectWord() { return worldPickupIntentObjectWord; },
        get worldPickupIntentWord() { return worldPickupIntentWord; },
        get worldPickupItemCorroborated() { return worldPickupItemCorroborated; },
        get worldPlayerConsumptionClaim() { return worldPlayerConsumptionClaim; },
        get worldPlayerInjuryClaim() { return worldPlayerInjuryClaim; },
        get worldPlayerRefusedItem() { return worldPlayerRefusedItem; },
    });
    return getHordeWorldReceiptValidationInstanceCache;
}

let getHordeWorldTurnCommitInstanceCache;

function getHordeWorldTurnCommitInstance() {
    if (!getHordeWorldTurnCommitInstanceCache) getHordeWorldTurnCommitInstanceCache = HordeWorldTurnCommit.create({
        get addNpcKnowledge() { return addNpcKnowledge; },
        get applyWorldEntityPatches() { return applyWorldEntityPatches; },
        get attachObservedWorldDeadlineOutcome() { return attachObservedWorldDeadlineOutcome; },
        get attemptWorldStateMutation() { return attemptWorldStateMutation; },
        get buildWorldSceneFrame() { return buildWorldSceneFrame; },
        get commitWorldTurnReceipt() { return commitWorldTurnReceipt; },
        get createWorldConsequence() { return createWorldConsequence; },
        get detectNarratedPresence() { return detectNarratedPresence; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get processStructuredActions() { return processStructuredActions; },
        get reconcileNarratedWorldDeadlines() { return reconcileNarratedWorldDeadlines; },
        get recordWorldTurnCommit() { return recordWorldTurnCommit; },
        get resolveWorldActorId() { return resolveWorldActorId; },
        get rollForScenePopulation() { return rollForScenePopulation; },
        get safeJsonClone() { return safeJsonClone; },
        get sessionNpcs() { return sessionNpcs; },
        get validateWorldTurnReceipt() { return validateWorldTurnReceipt; },
        get worldCheckStateProjection() { return worldCheckStateProjection; },
        get worldForSession() { return worldForSession; },
        get worldNpcCanMove() { return worldNpcCanMove; },
    });
    return getHordeWorldTurnCommitInstanceCache;
}

let getHordeWorldNarrationGuardInstanceCache;

function getHordeWorldNarrationGuardInstance() {
    if (!getHordeWorldNarrationGuardInstanceCache) getHordeWorldNarrationGuardInstanceCache = HordeWorldNarrationGuard.create({
        get worldPhysicalTransportCandidates() { return worldPhysicalTransportCandidates; },
        get canonicalMsgText() { return canonicalMsgText; },
        get detectNarratedDepartures() { return detectNarratedDepartures; },
        get detectNarratedPresence() { return detectNarratedPresence; },
        get ENGINE_STATE_KEYS() { return ENGINE_STATE_KEYS; },
        get findFuzzyLocation() { return findFuzzyLocation; },
        get findReferencedWorldNpcs() { return findReferencedWorldNpcs; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get narratedNpcNameVariants() { return narratedNpcNameVariants; },
        get normalizeLocationSearchText() { return normalizeLocationSearchText; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get npcReferenceVariants() { return npcReferenceVariants; },
        get parseExplicitWorldWaitMinutes() { return parseExplicitWorldWaitMinutes; },
        get resolveNpcId() { return resolveNpcId; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get safeJsonClone() { return safeJsonClone; },
        get scrubNarrativeArtifacts() { return scrubNarrativeArtifacts; },
        get sessionLocations() { return sessionLocations; },
        get sessionNpcs() { return sessionNpcs; },
        get stripSpokenDialogue() { return stripSpokenDialogue; },
        get stripWorldLedgerDirective() { return stripWorldLedgerDirective; },
        get unwrapWorldTurnReceipt() { return unwrapWorldTurnReceipt; },
        get worldAbsentLocationAliases() { return worldAbsentLocationAliases; },
        get worldAbsentNpcIsSearchFocus() { return worldAbsentNpcIsSearchFocus; },
        get worldAbsentPersonRefs() { return worldAbsentPersonRefs; },
        get worldAttributedNpcQuotes() { return worldAttributedNpcQuotes; },
        get worldCheckScaffoldStart() { return worldCheckScaffoldStart; },
        get worldClockClaimIsHistorical() { return worldClockClaimIsHistorical; },
        get worldConsumptionMentionsItem() { return worldConsumptionMentionsItem; },
        get worldDialogueSpeaker() { return worldDialogueSpeaker; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldForSession() { return worldForSession; },
        get worldImperativeCheckRequestStart() { return worldImperativeCheckRequestStart; },
        get worldInventoryUnits() { return worldInventoryUnits; },
        get worldItemReferenceMatches() { return worldItemReferenceMatches; },
        get worldLocationTravelBlock() { return worldLocationTravelBlock; },
        get worldLockedExitClaimConflict() { return worldLockedExitClaimConflict; },
        get worldMovementFallback() { return worldMovementFallback; },
        get worldNarratedNpcLocationConflicts() { return worldNarratedNpcLocationConflicts; },
        get worldNarratedUncommittedRouteClosures() { return worldNarratedUncommittedRouteClosures; },
        get worldNarratedUrgentClockClaim() { return worldNarratedUrgentClockClaim; },
        get worldNarrativeCompletesExplicitWait() { return worldNarrativeCompletesExplicitWait; },
        get worldNarrativeFocus() { return worldNarrativeFocus; },
        get worldNarrativeSentences() { return worldNarrativeSentences; },
        get worldNegatedActionClaim() { return worldNegatedActionClaim; },
        get worldNpcHasWhereaboutsEvidence() { return worldNpcHasWhereaboutsEvidence; },
        get worldPassagePresenceConflicts() { return worldPassagePresenceConflicts; },
        get worldPickupIntentWord() { return worldPickupIntentWord; },
        get worldPlayerConsumptionClaim() { return worldPlayerConsumptionClaim; },
        get worldPlayerInjuryClaim() { return worldPlayerInjuryClaim; },
        get worldSpeakerAliases() { return worldSpeakerAliases; },
        get worldUnmetConditionalSearchClaims() { return worldUnmetConditionalSearchClaims; },
        get worldUnprovenNpcWhereaboutsClaims() { return worldUnprovenNpcWhereaboutsClaims; },
    });
    return getHordeWorldNarrationGuardInstanceCache;
}

let getHordeWorldTurnControllerInstanceCache;

function getHordeWorldTurnControllerInstance() {
    if (!getHordeWorldTurnControllerInstanceCache) getHordeWorldTurnControllerInstanceCache = HordeWorldTurnController.create({
        get submitSceneAction() { return getHordeWorldPlayUiInstance().submitSceneAction; },
        get accumulateWorldToolCall() { return accumulateWorldToolCall; },
        get addNpcKnowledge() { return addNpcKnowledge; },
        get addWorldMessage() { return addWorldMessage; },
        get addWorldNews() { return addWorldNews; },
        get apiBase() { return apiBase; },
        get appendWorldLedgerEntry() { return appendWorldLedgerEntry; },
        get appendWorldMessageUI() { return appendWorldMessageUI; },
        get applyNarratedPresence() { return applyNarratedPresence; },
        get applyPlayerKeyDoorAction() { return applyPlayerKeyDoorAction; },
        get applyPlayerOutfitIntent() { return applyPlayerOutfitIntent; },
        get applyRegexScripts() { return applyRegexScripts; },
        get applyUserDirectedMovement() { return applyUserDirectedMovement; },
        get attemptWorldStateMutation() { return attemptWorldStateMutation; },
        get attributionHeaders() { return attributionHeaders; },
        get authHeaders() { return authHeaders; },
        get buildKernelLocationManifest() { return buildKernelLocationManifest; },
        get buildLinkedSceneContext() { return buildLinkedSceneContext; },
        get buildLocalNarrativeLedgerFallback() { return buildLocalNarrativeLedgerFallback; },
        get buildSafeCheckOnlyWorldReceipt() { return buildSafeCheckOnlyWorldReceipt; },
        get buildWorldDeterministicMoveDraft() { return buildWorldDeterministicMoveDraft; },
        get buildWorldMovementOptions() { return buildWorldMovementOptions; },
        get buildWorldResolvedIntentDraft() { return buildWorldResolvedIntentDraft; },
        get buildWorldResolvedIntentFailureDraft() { return buildWorldResolvedIntentFailureDraft; },
        get buildWorldSceneFrame() { return buildWorldSceneFrame; },
        get bumpWorldEpoch() { return bumpWorldEpoch; },
        get canonicalizeWorldCheckNarrativeOutcomes() { return canonicalizeWorldCheckNarrativeOutcomes; },
        get canonicalMsgText() { return canonicalMsgText; },
        get captureWorldTakeMetadata() { return captureWorldTakeMetadata; },
        get captureWorldTurnState() { return captureWorldTurnState; },
        get classifyWorldArrivalPacing() { return classifyWorldArrivalPacing; },
        get clearWorldTurnError() { return clearWorldTurnError; },
        get commitEngineWorldNoOp() { return commitEngineWorldNoOp; },
        get commitEngineWorldWait() { return commitEngineWorldWait; },
        get commitWorldTurnReceipt() { return commitWorldTurnReceipt; },
        get compactWorldHistorySnapshots() { return compactWorldHistorySnapshots; },
        get compactWorldToolContract() { return compactWorldToolContract; },
        get consolidateSessionEpisodicMemory() { return consolidateSessionEpisodicMemory; },
        get detectNarratedDepartures() { return detectNarratedDepartures; },
        get detectNarratedLocation() { return detectNarratedLocation; },
        get detectNarratedOutfit() { return detectNarratedOutfit; },
        get detectNarratedPresence() { return detectNarratedPresence; },
        get detectPlayerOutfitIntent() { return detectPlayerOutfitIntent; },
        get effectiveWorldStatValue() { return effectiveWorldStatValue; },
        get ENGINE_STATE_KEYS() { return ENGINE_STATE_KEYS; },
        get ensureWorldRerollBaseSnapshot() { return ensureWorldRerollBaseSnapshot; },
        get evaluateQuestProgress() { return evaluateQuestProgress; },
        get extractDirectorNotes() { return extractDirectorNotes; },
        get extractInlineWorldTurnReceipt() { return extractInlineWorldTurnReceipt; },
        get extractQuestUpdateDirective() { return extractQuestUpdateDirective; },
        get extractUserMovementTarget() { return extractUserMovementTarget; },
        get extractWorldLedgerEntry() { return extractWorldLedgerEntry; },
        get findReferencedWorldNpcs() { return findReferencedWorldNpcs; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get flushWorldActionFeedback() { return flushWorldActionFeedback; },
        get formatWorldTravelMode() { return formatWorldTravelMode; },
        get getAllPresets() { return getAllPresets; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getExitDirection() { return getExitDirection; },
        get getExitTargetName() { return getExitTargetName; },
        get getLivingWorldPrompt() { return getLivingWorldPrompt; },
        get getLocationRef() { return getLocationRef; },
        get getMemoryMatrixContext() { return getMemoryMatrixContext; },
        get getObservationWindow() { return getObservationWindow; },
        get getOrderedPresetPrompts() { return getOrderedPresetPrompts; },
        get getQuestPrompt() { return getQuestPrompt; },
        get getTimelinePersona() { return getTimelinePersona; },
        get getWorldPathTravelTime() { return getWorldPathTravelTime; },
        get getWorldSocietyPrompt() { return getWorldSocietyPrompt; },
        get getWorldTimeData() { return getWorldTimeData; },
        get getWorldTravelLeg() { return getWorldTravelLeg; },
        get getWorldWeather() { return getWorldWeather; },
        get getWorldWeekday() { return getWorldWeekday; },
        get hasApiCredentials() { return hasApiCredentials; },
        get hasReadableWorldNarrative() { return hasReadableWorldNarrative; },
        get HORDE_IMMERSION_DIRECTIVE() { return HORDE_IMMERSION_DIRECTIVE; },
        get HORDE_NARRATIVE_RULES() { return HORDE_NARRATIVE_RULES; },
        get humanizeApiError() { return humanizeApiError; },
        get isLocalProvider() { return isLocalProvider; },
        get isNpcActive() { return isNpcActive; },
        get isPresetPromptEnabled() { return isPresetPromptEnabled; },
        get isVisibleToSession() { return isVisibleToSession; },
        get localGenerationIdleTimeoutMs() { return localGenerationIdleTimeoutMs; },
        get loreKeywordMatches() { return loreKeywordMatches; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get movePlayerAlongWorldPath() { return movePlayerAlongWorldPath; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizeLocationSearchText() { return normalizeLocationSearchText; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeUnambiguousWorldEventTypes() { return normalizeUnambiguousWorldEventTypes; },
        get normalizeWorldCapabilities() { return normalizeWorldCapabilities; },
        get normalizeWorldDiceConfig() { return normalizeWorldDiceConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get normalizeWorldKernelConfig() { return normalizeWorldKernelConfig; },
        get normalizeWorldPlayerDoorCommand() { return normalizeWorldPlayerDoorCommand; },
        get normalizeWorldTurnReceipt() { return normalizeWorldTurnReceipt; },
        get omitUnnamedWorldRepairCrowd() { return omitUnnamedWorldRepairCrowd; },
        get getTextModelCatalogEntry() { return getTextModelCatalogEntry; },
        get parseExplicitWorldWaitMinutes() { return parseExplicitWorldWaitMinutes; },
        get parseHordeMarkdown() { return parseHordeMarkdown; },
        get parseLoreKeywords() { return parseLoreKeywords; },
        get parseWorldToolArguments() { return parseWorldToolArguments; },
        get persistPreparedWorldTurn() { return persistPreparedWorldTurn; },
        get personaPromptText() { return personaPromptText; },
        get playWorldLocationBgm() { return playWorldLocationBgm; },
        get processStructuredActions() { return processStructuredActions; },
        get recordWorldDebugTurn() { return recordWorldDebugTurn; },
        get recordWorldLabsResult() { return recordWorldLabsResult; },
        get recordWorldModelAttempt() { return recordWorldModelAttempt; },
        get recoverNarratedUrgentDeadline() { return recoverNarratedUrgentDeadline; },
        get recoverWorldLedgerEntry() { return recoverWorldLedgerEntry; },
        get renderWorldPlayState() { return renderWorldPlayState; },
        get repairWorldSingletonCheckReceipt() { return repairWorldSingletonCheckReceipt; },
        get replaceMacros() { return replaceMacros; },
        get requestedWorldTravelCompanionIds() { return requestedWorldTravelCompanionIds; },
        get requestHordeCompletion() { return requestHordeCompletion; },
        get requestWorldMicroFrame() { return requestWorldMicroFrame; },
        get resolveWorldActorId() { return resolveWorldActorId; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get resolveWorldMovementTarget() { return resolveWorldMovementTarget; },
        get resolveWorldStructuredExitIntentP0() { return resolveWorldStructuredExitIntentP0; },
        get restoreExplicitWorldWaitOnReceiptRepair() { return restoreExplicitWorldWaitOnReceiptRepair; },
        get restoreWorldTurnState() { return restoreWorldTurnState; },
        get retrieveWorldLedgerArchive() { return retrieveWorldLedgerArchive; },
        get runLivingWorldTick() { return runLivingWorldTick; },
        get runWorldAgent() { return runWorldAgent; },
        get safeJsonClone() { return safeJsonClone; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get saveWorldsState() { return saveWorldsState; },
        get scrubNarrativeArtifacts() { return scrubNarrativeArtifacts; },
        get selectForegroundNpcs() { return selectForegroundNpcs; },
        get selectWorldNpcKnowledge() { return selectWorldNpcKnowledge; },
        get sessionNpcs() { return sessionNpcs; },
        get shouldAuditNarratedWorldLocation() { return shouldAuditNarratedWorldLocation; },
        get shouldRepairMissingWorldReceipt() { return shouldRepairMissingWorldReceipt; },
        get shouldRunWorldAgent() { return shouldRunWorldAgent; },
        get showToast() { return showToast; },
        get showWorldTurnError() { return showWorldTurnError; },
        get writeLivingWorldFile() { return writeLivingWorldFile; },
        get startLinkedNpcJourney() { return startLinkedNpcJourney; },
        get state() { return state; },
        get stopWorldSpeech() { return stopWorldSpeech; },
        get stripSlop() { return stripSlop; },
        get stripWorldCheckScaffolding() { return stripWorldCheckScaffolding; },
        get stripWorldLedgerDirective() { return stripWorldLedgerDirective; },
        get stripWorldPlayerEchoPrefix() { return stripWorldPlayerEchoPrefix; },
        get structuredModelFor() { return structuredModelFor; },
        get syncNPCSchedules() { return syncNPCSchedules; },
        get trimDanglingWorldDialogue() { return trimDanglingWorldDialogue; },
        get unwrapWorldTurnReceipt() { return unwrapWorldTurnReceipt; },
        get updatePlaystyleProfile() { return updatePlaystyleProfile; },
        get userRequestsWorldDoorRelock() { return userRequestsWorldDoorRelock; },
        get WORLD_DIRECTORY_DEPTHS() { return WORLD_DIRECTORY_DEPTHS; },
        get WORLD_MESSAGE_WINDOW_SIZE() { return WORLD_MESSAGE_WINDOW_SIZE; },
        get WORLD_PLAYER_INPUT_FIDELITY() { return WORLD_PLAYER_INPUT_FIDELITY; },
        get WORLD_PLAYER_INPUT_NOTATION() { return WORLD_PLAYER_INPUT_NOTATION; },
        get WORLD_RESTRAINT_REPAIR_RULE() { return WORLD_RESTRAINT_REPAIR_RULE; },
        get WORLD_RULE_MODULE_KEYS() { return WORLD_RULE_MODULE_KEYS; },
        get WORLD_TURN_MAX_DURATION_MS() { return WORLD_TURN_MAX_DURATION_MS; },
        get worldAbsentNpcIsSearchFocus() { return worldAbsentNpcIsSearchFocus; },
        get worldActionOutcome() { return worldActionOutcome; },
        get worldActionResolutionFailures() { return worldActionResolutionFailures; },
        get worldArrivalSceneFrame() { return worldArrivalSceneFrame; },
        get worldChecksDisabledNotice() { return worldChecksDisabledNotice; },
        get worldComposeForcedTravelDraft() { return worldComposeForcedTravelDraft; },
        get worldComposeNpcTravelDraft() { return worldComposeNpcTravelDraft; },
        get worldConfirmedMovementNarrativeConflicts() { return worldConfirmedMovementNarrativeConflicts; },
        get worldConflictingNarrativeNotice() { return worldConflictingNarrativeNotice; },
        get worldContinuationMessages() { return worldContinuationMessages; },
        get worldControlWithoutCurrentAction() { return worldControlWithoutCurrentAction; },
        get worldDebugActiveTrace() { return worldDebugActiveTrace; },
        set worldDebugActiveTrace(__hordeExtractValue________________) { worldDebugActiveTrace = __hordeExtractValue________________; },
        get worldDebugActivity() { return worldDebugActivity; },
        get worldDebugEnabled() { return worldDebugEnabled; },
        get worldDebugModuleEnabled() { return worldDebugModuleEnabled; },
        get worldDebugModuleEnabled() { return worldDebugModuleEnabled; },
        get worldDoorOpeningContext() { return worldDoorOpeningContext; },
        get worldDoorPassagePreference() { return worldDoorPassagePreference; },
        get worldDraggedCompanionIntent() { return worldDraggedCompanionIntent; },
        get worldExitLegacySealed() { return worldExitLegacySealed; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldFallbackSourceSteps() { return worldFallbackSourceSteps; },
        get worldFinalNarrativeConflicts() { return worldFinalNarrativeConflicts; },
        get worldForSession() { return worldForSession; },
        get worldGenController() { return worldGenController; },
        set worldGenController(__hordeExtractValue________________) { worldGenController = __hordeExtractValue________________; },
        get worldLinkedMovementVerdict() { return worldLinkedMovementVerdict; },
        get worldLinkedTravelPreflight() { return worldLinkedTravelPreflight; },
        get worldLockedExitClaimConflict() { return worldLockedExitClaimConflict; },
        get worldLoreContextSnapshots() { return worldLoreContextSnapshots; },
        get worldMessageWindow() { return worldMessageWindow; },
        get worldMissingCheckNotice() { return worldMissingCheckNotice; },
        get worldMovementFallback() { return worldMovementFallback; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        get worldNarratedUncommittedRouteClosures() { return worldNarratedUncommittedRouteClosures; },
        get worldNarrationWithArrivalPeople() { return worldNarrationWithArrivalPeople; },
        get worldNarrativeClaimsEmptyAnswer() { return worldNarrativeClaimsEmptyAnswer; },
        get worldNarrativeCompletesExplicitWait() { return worldNarrativeCompletesExplicitWait; },
        get worldConversationDraft() { return worldConversationDraft; },
        get worldNarrativeRequestsCheck() { return worldNarrativeRequestsCheck; },
        get worldNpcDialogueEvidence() { return worldNpcDialogueEvidence; },
        get worldNpcHasWhereaboutsEvidence() { return worldNpcHasWhereaboutsEvidence; },
        get worldNpcJourneyEdge() { return worldNpcJourneyEdge; },
        get worldNpcMovementNarration() { return worldNpcMovementNarration; },
        get worldOutputLanguage() { return worldOutputLanguage; },
        get worldOutputLanguageInstruction() { return worldOutputLanguageInstruction; },
        get worldPendingTurnUI() { return worldPendingTurnUI; },
        set worldPendingTurnUI(__hordeExtractValue________________) { worldPendingTurnUI = __hordeExtractValue________________; },
        get worldPersistenceManifest() { return worldPersistenceManifest; },
        get worldPhysicalTransportCandidates() { return worldPhysicalTransportCandidates; },
        get worldPlayerEchoPrefix() { return worldPlayerEchoPrefix; },
        get worldPlayerEchoProbePending() { return worldPlayerEchoProbePending; },
        get worldReceiptRepairOutputLimit() { return worldReceiptRepairOutputLimit; },
        get worldRedactUnprovenNpcWhereabouts() { return worldRedactUnprovenNpcWhereabouts; },
        get worldRelationshipEvidenceLabels() { return worldRelationshipEvidenceLabels; },
        get worldRequestedDoorTargetName() { return worldRequestedDoorTargetName; },
        get worldResolvedCheckNotice() { return worldResolvedCheckNotice; },
        get worldResolvedIntentPeople() { return worldResolvedIntentPeople; },
        get worldRouteClosureReceiptRepairInstruction() { return worldRouteClosureReceiptRepairInstruction; },
        get worldSpeechFallback() { return worldSpeechFallback; },
        get worldStreamingPlayerEcho() { return worldStreamingPlayerEcho; },
        get worldStructuredActionFailures() { return worldStructuredActionFailures; },
        get worldTurnInProgress() { return worldTurnInProgress; },
        set worldTurnInProgress(__hordeExtractValue________________) { worldTurnInProgress = __hordeExtractValue________________; },
        get worldTurnPersistenceFence() { return worldTurnPersistenceFence; },
        set worldTurnPersistenceFence(__hordeExtractValue________________) { worldTurnPersistenceFence = __hordeExtractValue________________; },
        get worldUnmetConditionalSearchClaims() { return worldUnmetConditionalSearchClaims; },
        get worldUnverifiedTurnNotice() { return worldUnverifiedTurnNotice; },
        get worldUnverifiedWaitNotice() { return worldUnverifiedWaitNotice; },
        get worldWaitNarrativeContradictsPlayerPresence() { return worldWaitNarrativeContradictsPlayerPresence; },
        get worldWaitReceiptRepairInstruction() { return worldWaitReceiptRepairInstruction; },
        get worldWithoutUnprovenNpcObservations() { return worldWithoutUnprovenNpcObservations; },
        get worldWitnessedRelationshipEventsForMessage() { return worldWitnessedRelationshipEventsForMessage; },
    });
    return getHordeWorldTurnControllerInstanceCache;
}

let getHordeWorldCheckUiInstanceCache;

function getHordeWorldCheckUiInstance() {
    if (!getHordeWorldCheckUiInstanceCache) getHordeWorldCheckUiInstanceCache = HordeWorldCheckUi.create({
        get worldPlayReadProjection() { return worldPlayReadProjection; },
        get worldCheckBonuses() { return worldCheckBonuses; },
        get addWorldMessage() { return addWorldMessage; },
        get attemptWorldStateMutation() { return attemptWorldStateMutation; },
        get CHECK_GUARDED_ACTION_FIELDS() { return CHECK_GUARDED_ACTION_FIELDS; },
        get closeWorldCheckModal() { return closeWorldCheckModal; },
        get commitEngineWorldNoOp() { return commitEngineWorldNoOp; },
        get escapeHTML() { return escapeHTML; },
        get executeWorldTurn() { return executeWorldTurn; },
        get flushWorldActionFeedback() { return flushWorldActionFeedback; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getLocationRef() { return getLocationRef; },
        get linkedWorldHeldCheckRolls() { return linkedWorldHeldCheckRolls; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeWorldDiceConfig() { return normalizeWorldDiceConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get performAuthoritativeChecks() { return performAuthoritativeChecks; },
        get persistPreparedWorldTurn() { return persistPreparedWorldTurn; },
        get processStructuredActions() { return processStructuredActions; },
        get renderWorldCheckPreview() { return renderWorldCheckPreview; },
        get renderWorldPlayState() { return renderWorldPlayState; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get rollSecureDie() { return rollSecureDie; },
        get safeJsonClone() { return safeJsonClone; },
        get sanitizeCheckOutcomeActions() { return sanitizeCheckOutcomeActions; },
        get saveWorldsState() { return saveWorldsState; },
        get settleWorldCheckStateOutcome() { return settleWorldCheckStateOutcome; },
        get showToast() { return showToast; },
        get state() { return state; },
        get worldCheckLooksLikeExitUnlock() { return worldCheckLooksLikeExitUnlock; },
        get worldCheckModifier() { return worldCheckModifier; },
        get worldCheckStateProjection() { return worldCheckStateProjection; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldForSession() { return worldForSession; },
        get worldManualCheckExitUnlock() { return worldManualCheckExitUnlock; },
        get worldMutationInProgress() { return worldMutationInProgress; },
        set worldMutationInProgress(__hordeExtractValue____) { worldMutationInProgress = __hordeExtractValue____; },
        get worldStatRollConfig() { return worldStatRollConfig; },
        get worldTurnInProgress() { return worldTurnInProgress; },
    });
    return getHordeWorldCheckUiInstanceCache;
}

let getHordeWorldTurnContextAdapterInstanceCache;

function getHordeWorldTurnContextAdapterInstance() {
    if (!getHordeWorldTurnContextAdapterInstanceCache) getHordeWorldTurnContextAdapterInstanceCache = HordeWorldTurnContextAdapter.create({
        get extractUserMovementTarget() { return extractUserMovementTarget; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getLocationRef() { return getLocationRef; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get resolveWorldMovementTarget() { return resolveWorldMovementTarget; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldForSession() { return worldForSession; },
        get worldLocationTravelBlock() { return worldLocationTravelBlock; },
        get worldNpcAccess() { return worldNpcAccess; },
        get worldNpcJourneyEdge() { return worldNpcJourneyEdge; },
    });
    return getHordeWorldTurnContextAdapterInstanceCache;
}

let getHordeWorldDirectIntentInstanceCache;

function getHordeWorldDirectIntentInstance() {
    if (!getHordeWorldDirectIntentInstanceCache) getHordeWorldDirectIntentInstanceCache = HordeWorldDirectIntent.create({
        get applyPlayerKeyDoorLocking() { return applyPlayerKeyDoorLocking; },
        get applyPlayerKeyDoorOpening() { return applyPlayerKeyDoorOpening; },
        get buildWorldMicroFrameEnvelope() { return buildWorldMicroFrameEnvelope; },
        get candidateEvidenceMovementPhrase() { return candidateEvidenceMovementPhrase; },
        get describeWorldTravelLeg() { return describeWorldTravelLeg; },
        get extractUserMovementTarget() { return extractUserMovementTarget; },
        get findFuzzyLocation() { return findFuzzyLocation; },
        get findReferencedWorldNpcs() { return findReferencedWorldNpcs; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getExitTargetName() { return getExitTargetName; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTravelLeg() { return getWorldTravelLeg; },
        get movePlayerAlongWorldPath() { return movePlayerAlongWorldPath; },
        get normalizedNpcNameParts() { return normalizedNpcNameParts; },
        get normalizeLocationSearchText() { return normalizeLocationSearchText; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeWorldPlayerCommandPronoun() { return normalizeWorldPlayerCommandPronoun; },
        get normalizeWorldPlayerDoorCommand() { return normalizeWorldPlayerDoorCommand; },
        get npcReferenceVariants() { return npcReferenceVariants; },
        get questTextKey() { return questTextKey; },
        get recordWorldLabsResult() { return recordWorldLabsResult; },
        get requestedWorldTravelCompanionIds() { return requestedWorldTravelCompanionIds; },
        get resolveWorldContainmentParent() { return resolveWorldContainmentParent; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get resolveWorldMovementTarget() { return resolveWorldMovementTarget; },
        get rollForScenePopulation() { return rollForScenePopulation; },
        get sessionNpcs() { return sessionNpcs; },
        get showToast() { return showToast; },
        get trustedWorldMicroMove() { return trustedWorldMicroMove; },
        get userRequestsWorldDoorRelock() { return userRequestsWorldDoorRelock; },
        get WORLD_ACTION_OUTCOME_STATUSES() { return WORLD_ACTION_OUTCOME_STATUSES; },
        get worldDraggedCompanionIntent() { return worldDraggedCompanionIntent; },
        get worldExitDoorKeys() { return worldExitDoorKeys; },
        get worldExitLockConfig() { return worldExitLockConfig; },
        get worldExitRequirement() { return worldExitRequirement; },
        get worldForSession() { return worldForSession; },
        get worldLocationTravelBlock() { return worldLocationTravelBlock; },
        get worldNamedDoorKey() { return worldNamedDoorKey; },
        get worldOutputLanguage() { return worldOutputLanguage; },
        get worldPhysicalTransportCandidates() { return worldPhysicalTransportCandidates; },
        get worldPlayerHoldsExitItem() { return worldPlayerHoldsExitItem; },
        get worldPlayerWithCompanionIntent() { return worldPlayerWithCompanionIntent; },
        get worldRequestedDoorTargetName() { return worldRequestedDoorTargetName; },
    });
    return getHordeWorldDirectIntentInstanceCache;
}

let getHordeWorldResolvedIntentDraftsInstanceCache;

function getHordeWorldResolvedIntentDraftsInstance() {
    if (!getHordeWorldResolvedIntentDraftsInstanceCache) getHordeWorldResolvedIntentDraftsInstanceCache = HordeWorldResolvedIntentDrafts.create({
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get isNpcActive() { return isNpcActive; },
        get safeJsonClone() { return safeJsonClone; },
        get selectWorldNpcKnowledge() { return selectWorldNpcKnowledge; },
        get sessionNpcs() { return sessionNpcs; },
        get stripSpokenDialogue() { return stripSpokenDialogue; },
        get worldActorTravelLeg() { return worldActorTravelLeg; },
        get worldArrivalSceneFrame() { return worldArrivalSceneFrame; },
        get worldDraggedCompanionIntent() { return worldDraggedCompanionIntent; },
        get worldFallbackSourceSteps() { return worldFallbackSourceSteps; },
        get worldFinalNarrativeConflicts() { return worldFinalNarrativeConflicts; },
        get worldForSession() { return worldForSession; },
        get worldLinkedMovementVerdict() { return worldLinkedMovementVerdict; },
        get worldMovementFallback() { return worldMovementFallback; },
        get worldOutputLanguage() { return worldOutputLanguage; },
        get worldPhysicalTransportCandidates() { return worldPhysicalTransportCandidates; },
        get worldResolvedIntentPeople() { return worldResolvedIntentPeople; },
        get worldSpeechFallback() { return worldSpeechFallback; },
    });
    return getHordeWorldResolvedIntentDraftsInstanceCache;
}

let getHordeWorldPerceptionAdapterInstanceCache;

function getHordeWorldPerceptionAdapterInstance() {
    if (!getHordeWorldPerceptionAdapterInstanceCache) getHordeWorldPerceptionAdapterInstanceCache = HordeWorldPerceptionAdapter.create({
        get detectNarratedLocation() { return detectNarratedLocation; },
        get detectNarratedOutfit() { return detectNarratedOutfit; },
        get detectNarratedPresence() { return detectNarratedPresence; },
        get detectPlayerOutfitIntent() { return detectPlayerOutfitIntent; },
        get ELSEWHERE_MARKERS() { return ELSEWHERE_MARKERS; },
        get findWorldTravelPath() { return findWorldTravelPath; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get getLocationRef() { return getLocationRef; },
        get getWorldTimeData() { return getWorldTimeData; },
        get isNpcActive() { return isNpcActive; },
        get isNpcPinned() { return isNpcPinned; },
        get isVisibleToSession() { return isVisibleToSession; },
        get NAME_TITLES() { return NAME_TITLES; },
        get narratedNpcNameVariants() { return narratedNpcNameVariants; },
        get normalizeOutfitItem() { return normalizeOutfitItem; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get OUTFIT_CHANGE_PATTERNS() { return OUTFIT_CHANGE_PATTERNS; },
        get OUTFIT_CLAUSE_START() { return OUTFIT_CLAUSE_START; },
        get OUTFIT_NEXT_ACTION() { return OUTFIT_NEXT_ACTION; },
        get OUTFIT_REMOVAL_PATTERN() { return OUTFIT_REMOVAL_PATTERN; },
        get PERSON_ATTRIBUTES() { return PERSON_ATTRIBUTES; },
        get PRESENCE_VERBS() { return PRESENCE_VERBS; },
        get queueEngineEvent() { return queueEngineEvent; },
        get resolveWorldExitTarget() { return resolveWorldExitTarget; },
        get resolveWorldMovementTarget() { return resolveWorldMovementTarget; },
        get saveWorldsState() { return saveWorldsState; },
        get sessionNpcs() { return sessionNpcs; },
        get stableWorldRoll() { return stableWorldRoll; },
        get state() { return state; },
        get stripSpokenDialogue() { return stripSpokenDialogue; },
        get trimOutfitPhrase() { return trimOutfitPhrase; },
        get worldForSession() { return worldForSession; },
        get worldNpcAccess() { return worldNpcAccess; },
        get worldNpcCanMove() { return worldNpcCanMove; },
    });
    return getHordeWorldPerceptionAdapterInstanceCache;
}

let getHordeWorldRuntimeRulesInstanceCache;

function getHordeWorldRuntimeRulesInstance() {
    if (!getHordeWorldRuntimeRulesInstanceCache) getHordeWorldRuntimeRulesInstanceCache = HordeWorldRuntimeRules.create({
        get commitWorldPlayerStateChange() { return commitWorldPlayerStateChange; },
        get getCurrentWorldSession() { return getCurrentWorldSession; },
        get appendWorldLedgerEntry() { return appendWorldLedgerEntry; },
        get applyPlayerStatChanges() { return applyPlayerStatChanges; },
        get applyWorldInventoryRemovalPlan() { return applyWorldInventoryRemovalPlan; },
        get cssColor() { return cssColor; },
        get getLocationRef() { return getLocationRef; },
        get normalizeLivingWorldState() { return normalizeLivingWorldState; },
        get normalizePlayerRulesState() { return normalizePlayerRulesState; },
        get normalizeWorldCapabilities() { return normalizeWorldCapabilities; },
        get normalizeWorldCapabilityEntry() { return normalizeWorldCapabilityEntry; },
        get normalizeWorldDiceConfig() { return normalizeWorldDiceConfig; },
        get normalizeWorldGameRules() { return normalizeWorldGameRules; },
        get planWorldInventoryRemoval() { return planWorldInventoryRemoval; },
        get questTextKey() { return questTextKey; },
        get queueEngineEvent() { return queueEngineEvent; },
        get renderWorldPlayState() { return renderWorldPlayState; },
        get resolveWorldCheckCapability() { return resolveWorldCheckCapability; },
        get safeJsonClone() { return safeJsonClone; },
        get saveWorldsState() { return saveWorldsState; },
        get showToast() { return showToast; },
        get stableWorldRoll() { return stableWorldRoll; },
        get state() { return state; },
        get WORLD_OPTIONAL_RPG_MODULE_KEYS() { return WORLD_OPTIONAL_RPG_MODULE_KEYS; },
        get WORLD_RULE_MODULE_KEYS() { return WORLD_RULE_MODULE_KEYS; },
        get WORLD_RULE_PROFILES() { return WORLD_RULE_PROFILES; },
        get worldCheckModifier() { return worldCheckModifier; },
        get worldEquipmentModifiers() { return worldEquipmentModifiers; },
        get worldOptionalRpgEnabled() { return worldOptionalRpgEnabled; },
        get worldStatRollConfig() { return worldStatRollConfig; },
    });
    return getHordeWorldRuntimeRulesInstanceCache;
}

function worldContinuationMessages(arg0, arg1) { return getHordeWorldModelTransportInstance().worldContinuationMessages.apply(this, arguments); }

function worldControlWithoutCurrentAction(arg0, arg1) { return getHordeWorldModelTransportInstance().worldControlWithoutCurrentAction.apply(this, arguments); }

function worldPlayerEchoPrefix(arg0, arg1) { return getHordeWorldModelTransportInstance().worldPlayerEchoPrefix.apply(this, arguments); }

function stripWorldPlayerEchoPrefix(arg0, arg1) { return getHordeWorldModelTransportInstance().stripWorldPlayerEchoPrefix.apply(this, arguments); }

function worldStreamingPlayerEcho(arg0, arg1) { return getHordeWorldModelTransportInstance().worldStreamingPlayerEcho.apply(this, arguments); }

function worldPlayerEchoProbePending(arg0, arg1) { return getHordeWorldModelTransportInstance().worldPlayerEchoProbePending.apply(this, arguments); }

function extractInlineWorldStatePayload(arg0) { return getHordeWorldModelTransportInstance().extractInlineWorldStatePayload.apply(this, arguments); }

function accumulateWorldToolCall(arg0, arg1) { return getHordeWorldModelTransportInstance().accumulateWorldToolCall.apply(this, arguments); }

function parseWorldToolArguments(arg0) { return getHordeWorldModelTransportInstance().parseWorldToolArguments.apply(this, arguments); }

function resolveWorldActorId(arg0, arg1, arg2) { return getHordeWorldTurnContextBuilderInstance().resolveWorldActorId.apply(this, arguments); }

function prepareWorldIntroducedActors(arg0, arg1, arg2, arg3) { return getHordeWorldTurnContextBuilderInstance().prepareWorldIntroducedActors.apply(this, arguments); }

function buildWorldSceneFrame(arg0, arg1) { return getHordeWorldTurnContextBuilderInstance().buildWorldSceneFrame.apply(this, arguments); }

function buildKernelLocationManifest(arg0, arg1, arg2) { return getHordeWorldTurnContextBuilderInstance().buildKernelLocationManifest.apply(this, arguments); }

function compactWorldToolContract(arg0) { return getHordeWorldTurnContextBuilderInstance().compactWorldToolContract.apply(this, arguments); }

function normalizeUnambiguousWorldEventTypes(arg0) { return getHordeWorldReceiptValidationInstance().normalizeUnambiguousWorldEventTypes.apply(this, arguments); }

function normalizeWorldTurnReceipt(arg0, arg1, arg2) { return getHordeWorldReceiptValidationInstance().normalizeWorldTurnReceipt.apply(this, arguments); }

function recoverActorScopedWorldAttempt(arg0) { return getHordeWorldReceiptValidationInstance().recoverActorScopedWorldAttempt.apply(this, arguments); }

function worldActionResolutionFailures(arg0, arg1) { return getHordeWorldReceiptValidationInstance().worldActionResolutionFailures.apply(this, arguments); }

function canonicalizeWorldCheckNarrativeOutcomes(arg0) { return getHordeWorldReceiptValidationInstance().canonicalizeWorldCheckNarrativeOutcomes.apply(this, arguments); }

function buildSafeCheckOnlyWorldReceipt(arg0, arg1, arg2) { return getHordeWorldReceiptValidationInstance().buildSafeCheckOnlyWorldReceipt.apply(this, arguments); }

function repairWorldSingletonCheckReceipt(arg0, arg1, arg2) { return getHordeWorldReceiptValidationInstance().repairWorldSingletonCheckReceipt.apply(this, arguments); }

function worldNarrativeSentences(arg0) { return getHordeWorldReceiptValidationInstance().worldNarrativeSentences.apply(this, arguments); }

function worldNegatedActionClaim(arg0) { return getHordeWorldReceiptValidationInstance().worldNegatedActionClaim.apply(this, arguments); }

function worldConsumptionClauses(arg0) { return getHordeWorldReceiptValidationInstance().worldConsumptionClauses.apply(this, arguments); }

function worldPlayerConsumptionClaim(arg0) { return getHordeWorldReceiptValidationInstance().worldPlayerConsumptionClaim.apply(this, arguments); }

function worldItemReferenceMatches(arg0, arg1) { return getHordeWorldReceiptValidationInstance().worldItemReferenceMatches.apply(this, arguments); }

function worldConsumptionMentionsItem(arg0, arg1) { return getHordeWorldReceiptValidationInstance().worldConsumptionMentionsItem.apply(this, arguments); }

function worldPlayerInjuryClaim(arg0) { return getHordeWorldReceiptValidationInstance().worldPlayerInjuryClaim.apply(this, arguments); }

function worldPickupIntentWord(arg0, arg1, arg2) { return getHordeWorldReceiptValidationInstance().worldPickupIntentWord.apply(this, arguments); }

function worldPickupIntentObjectWord(arg0, arg1, arg2) { return getHordeWorldReceiptValidationInstance().worldPickupIntentObjectWord.apply(this, arguments); }

function worldCompletedPlayerPickupSentence(arg0) { return getHordeWorldReceiptValidationInstance().worldCompletedPlayerPickupSentence.apply(this, arguments); }

function worldCompletedPlayerInventoryGain(arg0, arg1) { return getHordeWorldReceiptValidationInstance().worldCompletedPlayerInventoryGain.apply(this, arguments); }

function worldPlayerRefusedItem(arg0, arg1) { return getHordeWorldReceiptValidationInstance().worldPlayerRefusedItem.apply(this, arguments); }

function worldPickupItemCorroborated(arg0, arg1, arg2, arg3) { return getHordeWorldReceiptValidationInstance().worldPickupItemCorroborated.apply(this, arguments); }

function recoverActorScopedWorldPickup(arg0, arg1, arg2, arg3) { return getHordeWorldReceiptValidationInstance().recoverActorScopedWorldPickup.apply(this, arguments); }

function recoverWorldRestraintRelease(arg0, arg1, arg2, arg3) { return getHordeWorldReceiptValidationInstance().recoverWorldRestraintRelease.apply(this, arguments); }

function recoverWorldEscortHandoff(arg0, arg1, arg2, arg3) { return getHordeWorldReceiptValidationInstance().recoverWorldEscortHandoff.apply(this, arguments); }

function validateWorldTurnReceipt(arg0, arg1, arg2) { return getHordeWorldReceiptValidationInstance().validateWorldTurnReceipt.apply(this, arguments); }

function applyWorldEntityPatches(arg0, arg1, arg2) { return getHordeWorldTurnCommitInstance().applyWorldEntityPatches.apply(this, arguments); }

function recordWorldTurnCommit(arg0, arg1, arg2, arg3) { return getHordeWorldTurnCommitInstance().recordWorldTurnCommit.apply(this, arguments); }

function attachObservedWorldDeadlineOutcome(arg0, arg1, arg2) { return getHordeWorldTurnCommitInstance().attachObservedWorldDeadlineOutcome.apply(this, arguments); }

function commitWorldTurnReceipt(arg0, arg1, arg2) { return getHordeWorldTurnCommitInstance().commitWorldTurnReceipt.apply(this, arguments); }

function commitEngineWorldNoOp(arg0, arg1) { return getHordeWorldTurnCommitInstance().commitEngineWorldNoOp.apply(this, arguments); }

function commitEngineWorldWait(arg0, arg1, arg2) { return getHordeWorldTurnCommitInstance().commitEngineWorldWait.apply(this, arguments); }

function extractInlineWorldTurnReceipt(arg0) { return getHordeWorldReceiptValidationInstance().extractInlineWorldTurnReceipt.apply(this, arguments); }

function unwrapWorldTurnReceipt(arg0) { return getHordeWorldReceiptValidationInstance().unwrapWorldTurnReceipt.apply(this, arguments); }

function scrubNarrativeArtifacts(arg0) { return getHordeWorldNarrationGuardInstance().scrubNarrativeArtifacts.apply(this, arguments); }

function trimDanglingWorldDialogue(arg0) { return getHordeWorldNarrationGuardInstance().trimDanglingWorldDialogue.apply(this, arguments); }

function hasReadableWorldNarrative(arg0) { return getHordeWorldNarrationGuardInstance().hasReadableWorldNarrative.apply(this, arguments); }

function worldCheckScaffoldStart(arg0) { return getHordeWorldNarrationGuardInstance().worldCheckScaffoldStart.apply(this, arguments); }

function worldImperativeCheckRequestStart(arg0) { return getHordeWorldNarrationGuardInstance().worldImperativeCheckRequestStart.apply(this, arguments); }

function worldNarrativeRequestsCheck(arg0) { return getHordeWorldNarrationGuardInstance().worldNarrativeRequestsCheck.apply(this, arguments); }

function worldConversationDraft(...args) { return getHordeWorldNarrationGuardInstance().worldConversationDraft(...args); }
function stripWorldCheckScaffolding(arg0) { return getHordeWorldNarrationGuardInstance().stripWorldCheckScaffolding.apply(this, arguments); }

function worldUnverifiedTurnNotice(arg0) { return getHordeWorldNarrationGuardInstance().worldUnverifiedTurnNotice.apply(this, arguments); }

function parseExplicitWorldWaitMinutes(arg0) { return getHordeWorldNarrationGuardInstance().parseExplicitWorldWaitMinutes.apply(this, arguments); }

function worldNarrativeCompletesExplicitWait(arg0) { return getHordeWorldNarrationGuardInstance().worldNarrativeCompletesExplicitWait.apply(this, arguments); }

function worldWaitNarrativeContradictsPlayerPresence(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldNarrationGuardInstance().worldWaitNarrativeContradictsPlayerPresence.apply(this, arguments); }

function worldUnmetConditionalSearchClaims(arg0, arg1, arg2, arg3) { return getHordeWorldNarrationGuardInstance().worldUnmetConditionalSearchClaims.apply(this, arguments); }

function worldNarratedUncommittedRouteClosures(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldNarratedUncommittedRouteClosures.apply(this, arguments); }

function worldRouteClosureReceiptRepairInstruction(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldRouteClosureReceiptRepairInstruction.apply(this, arguments); }

function worldWaitReceiptRepairInstruction(arg0, arg1) { return getHordeWorldNarrationGuardInstance().worldWaitReceiptRepairInstruction.apply(this, arguments); }

function restoreExplicitWorldWaitOnReceiptRepair(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().restoreExplicitWorldWaitOnReceiptRepair.apply(this, arguments); }

function omitUnnamedWorldRepairCrowd(arg0, arg1) { return getHordeWorldNarrationGuardInstance().omitUnnamedWorldRepairCrowd.apply(this, arguments); }

function worldUnverifiedWaitNotice(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldUnverifiedWaitNotice.apply(this, arguments); }

function worldMissingCheckNotice() { return getHordeWorldNarrationGuardInstance().worldMissingCheckNotice.apply(this, arguments); }

function worldChecksDisabledNotice() { return getHordeWorldNarrationGuardInstance().worldChecksDisabledNotice.apply(this, arguments); }

function worldResolvedCheckNotice(arg0) { return getHordeWorldNarrationGuardInstance().worldResolvedCheckNotice.apply(this, arguments); }

function worldCheckStateProjection(arg0, arg1) { return getHordeWorldTurnCommitInstance().worldCheckStateProjection.apply(this, arguments); }

function settleWorldCheckStateOutcome(arg0, arg1, arg2, arg3) { return getHordeWorldTurnCommitInstance().settleWorldCheckStateOutcome.apply(this, arguments); }

function worldConflictingNarrativeNotice(arg0) { return getHordeWorldNarrationGuardInstance().worldConflictingNarrativeNotice.apply(this, arguments); }

function worldInventoryUnits(arg0, arg1) { return getHordeWorldNarrationGuardInstance().worldInventoryUnits.apply(this, arguments); }

function worldLockedExitClaimConflict(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldLockedExitClaimConflict.apply(this, arguments); }

function worldAbsentLocationAliases(arg0, arg1) { return getHordeWorldNarrationGuardInstance().worldAbsentLocationAliases.apply(this, arguments); }

function worldAbsentPersonRefs(arg0) { return getHordeWorldNarrationGuardInstance().worldAbsentPersonRefs.apply(this, arguments); }

function worldAbsentNpcIsSearchFocus(arg0, arg1) { return getHordeWorldNarrationGuardInstance().worldAbsentNpcIsSearchFocus.apply(this, arguments); }

function worldNpcHasWhereaboutsEvidence(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldNarrationGuardInstance().worldNpcHasWhereaboutsEvidence.apply(this, arguments); }

function worldAttributedNpcQuotes(arg0, arg1) { return getHordeWorldNarrationGuardInstance().worldAttributedNpcQuotes.apply(this, arguments); }

function worldUnprovenNpcWhereaboutsClaims(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldUnprovenNpcWhereaboutsClaims.apply(this, arguments); }

function worldRedactUnprovenNpcWhereabouts(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldRedactUnprovenNpcWhereabouts.apply(this, arguments); }

function worldWithoutUnprovenNpcObservations(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldWithoutUnprovenNpcObservations.apply(this, arguments); }

function worldClockClaimIsHistorical(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldClockClaimIsHistorical.apply(this, arguments); }

function worldNarratedUrgentClockClaim(arg0) { return getHordeWorldNarrationGuardInstance().worldNarratedUrgentClockClaim.apply(this, arguments); }

function worldPassagePresenceConflicts(arg0, arg1, arg2) { return getHordeWorldNarrationGuardInstance().worldPassagePresenceConflicts.apply(this, arguments); }

function worldFinalNarrativeConflicts(arg0, arg1, arg2, arg3) { return getHordeWorldNarrationGuardInstance().worldFinalNarrativeConflicts.apply(this, arguments); }

function shouldRepairMissingWorldReceipt(arg0, arg1, arg2, arg3) { return getHordeWorldReceiptValidationInstance().shouldRepairMissingWorldReceipt.apply(this, arguments); }

function clearWorldTurnError() { return getHordeWorldTurnErrorUiInstance().clearWorldTurnError.apply(this, arguments); }

function showWorldTurnError(arg0) { return getHordeWorldTurnErrorUiInstance().showWorldTurnError.apply(this, arguments); }

function worldNpcAccess(arg0, arg1, arg2) { return getHordeWorldTurnContextAdapterInstance().worldNpcAccess.apply(this, arguments); }

function worldActorEntryPermission(arg0, arg1, arg2, arg3) { return getHordeWorldTurnContextAdapterInstance().worldActorEntryPermission.apply(this, arguments); }

function worldNpcCanMove(arg0, arg1, arg2, arg3) { return getHordeWorldTurnContextAdapterInstance().worldNpcCanMove.apply(this, arguments); }

function buildWorldMovementOptions(arg0, arg1) { return getHordeWorldTurnContextAdapterInstance().buildWorldMovementOptions.apply(this, arguments); }

function buildLinkedSceneContext(arg0, arg1) { return getHordeWorldTurnContextAdapterInstance().buildLinkedSceneContext.apply(this, arguments); }

function rollSecureDie(arg0) { return getHordeWorldRuntimeRulesInstance().rollSecureDie.apply(this, arguments); }

function openWorldCheckModal() { return getHordeWorldCheckUiInstance().openWorldCheckModal.apply(this, arguments); }

function closeWorldCheckModal() { return getHordeWorldCheckUiInstance().closeWorldCheckModal.apply(this, arguments); }

function worldCheckModifier(arg0, arg1, arg2) { return getHordeWorldCheckUiInstance().worldCheckModifier.apply(this, arguments); }

function worldCheckLooksLikeExitUnlock(arg0) { return getHordeWorldCheckUiInstance().worldCheckLooksLikeExitUnlock.apply(this, arguments); }

function worldManualCheckExitUnlock(arg0, arg1, arg2) { return getHordeWorldCheckUiInstance().worldManualCheckExitUnlock.apply(this, arguments); }

function renderWorldCheckPreview() { return getHordeWorldCheckUiInstance().renderWorldCheckPreview.apply(this, arguments); }

async function resolveWorldCheckFromModal() { return getHordeWorldCheckUiInstance().resolveWorldCheckFromModal.apply(this, arguments); }

function worldReportedModelUsage(arg0) { return getHordeWorldModelTransportInstance().worldReportedModelUsage.apply(this, arguments); }

function recordWorldModelAttempt(arg0, arg1, arg2) { return getHordeWorldModelTransportInstance().recordWorldModelAttempt.apply(this, arguments); }

function recordWorldEmbeddingAttempt(arg0, arg1, arg2, arg3) { return getHordeWorldModelTransportInstance().recordWorldEmbeddingAttempt.apply(this, arguments); }

function recordWorldLabsResult(arg0, arg1, arg2, arg3) { return getHordeWorldModelTransportInstance().recordWorldLabsResult.apply(this, arguments); }

async function fetchWorldObservedJSON(arg0, arg1, arg2, arg3) { return getHordeWorldModelTransportInstance().fetchWorldObservedJSON.apply(this, arguments); }

function normalizeWorldKernelConfig(arg0) { return getHordeWorldRuntimeRulesInstance().normalizeWorldKernelConfig.apply(this, arguments); }

function worldReceiptRepairOutputLimit(arg0) { return getHordeWorldRuntimeRulesInstance().worldReceiptRepairOutputLimit.apply(this, arguments); }

function normalizeWorldDiceConfig(arg0) { return getHordeWorldRuntimeRulesInstance().normalizeWorldDiceConfig.apply(this, arguments); }

function normalizeWorldCapabilityEntry(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().normalizeWorldCapabilityEntry.apply(this, arguments); }

function parseWorldCapabilityLines(arg0, arg1) { return getHordeWorldRuntimeRulesInstance().parseWorldCapabilityLines.apply(this, arguments); }

function worldCapabilityLines(arg0) { return getHordeWorldRuntimeRulesInstance().worldCapabilityLines.apply(this, arguments); }

function resolveWorldCheckCapability(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().resolveWorldCheckCapability.apply(this, arguments); }

function normalizeWorldCapabilities(arg0) { return getHordeWorldRuntimeRulesInstance().normalizeWorldCapabilities.apply(this, arguments); }

function worldStatRollConfig(arg0) { return getHordeWorldRuntimeRulesInstance().worldStatRollConfig.apply(this, arguments); }

function worldRuleProfileDescription(arg0) { return getHordeWorldRuntimeRulesInstance().worldRuleProfileDescription.apply(this, arguments); }

function applyWorldRuleProfile(arg0, arg1) { return getHordeWorldRuntimeRulesInstance().applyWorldRuleProfile.apply(this, arguments); }

function worldGameRulesForDisplay(arg0) { return getHordeWorldRuntimeRulesInstance().worldGameRulesForDisplay.apply(this, arguments); }

function normalizeWorldGameRules(arg0) { return getHordeWorldRuntimeRulesInstance().normalizeWorldGameRules.apply(this, arguments); }

function normalizePlayerRulesState(arg0, arg1) { return getHordeWorldRuntimeRulesInstance().normalizePlayerRulesState.apply(this, arguments); }

function worldCheckBonuses(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().worldCheckBonuses.apply(this, arguments); }

function worldEquipmentModifiers(arg0, arg1) { return getHordeWorldRuntimeRulesInstance().worldEquipmentModifiers.apply(this, arguments); }

function worldOptionalRpgEnabled(arg0) { return getHordeWorldRuntimeRulesInstance().worldOptionalRpgEnabled.apply(this, arguments); }

async function toggleWorldOptionalRpg() { return getHordeWorldRuntimeRulesInstance().toggleWorldOptionalRpg.apply(this, arguments); }

function effectiveWorldStatValue(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().effectiveWorldStatValue.apply(this, arguments); }

function applyPlayerStatChanges(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().applyPlayerStatChanges.apply(this, arguments); }

function planWorldInventoryRemoval(arg0, arg1) { return getHordeWorldRuntimeRulesInstance().planWorldInventoryRemoval.apply(this, arguments); }

function applyWorldInventoryRemovalPlan(arg0, arg1) { return getHordeWorldRuntimeRulesInstance().applyWorldInventoryRemovalPlan.apply(this, arguments); }

function executeCommerceTransactions(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().executeCommerceTransactions.apply(this, arguments); }

function performAuthoritativeChecks(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().performAuthoritativeChecks.apply(this, arguments); }

function applyWorldCapabilityProgress(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().applyWorldCapabilityProgress.apply(this, arguments); }

function applyPlayerConditionUpdates(arg0, arg1, arg2) { return getHordeWorldRuntimeRulesInstance().applyPlayerConditionUpdates.apply(this, arguments); }

function normalizeWorldPlayerCommandPronoun(arg0) { return getHordeWorldDirectIntentInstance().normalizeWorldPlayerCommandPronoun.apply(this, arguments); }

function extractUserMovementTarget(arg0) { return getHordeWorldDirectIntentInstance().extractUserMovementTarget.apply(this, arguments); }

function worldDraggedCompanionIntent(arg0) { return getHordeWorldDirectIntentInstance().worldDraggedCompanionIntent.apply(this, arguments); }

function worldPhysicalTransportCandidates(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().worldPhysicalTransportCandidates.apply(this, arguments); }

function worldPlayerWithCompanionIntent(arg0) { return getHordeWorldDirectIntentInstance().worldPlayerWithCompanionIntent.apply(this, arguments); }

function requestedWorldTravelCompanionIds(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().requestedWorldTravelCompanionIds.apply(this, arguments); }

function userRequestsWorldDoorRelock(arg0) { return getHordeWorldDirectIntentInstance().userRequestsWorldDoorRelock.apply(this, arguments); }

function worldRequestedDoorTargetName(arg0) { return getHordeWorldDirectIntentInstance().worldRequestedDoorTargetName.apply(this, arguments); }

function worldNamedDoorKey(arg0) { return getHordeWorldDirectIntentInstance().worldNamedDoorKey.apply(this, arguments); }

function normalizeWorldPlayerDoorCommand(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().normalizeWorldPlayerDoorCommand.apply(this, arguments); }

function applyPlayerKeyDoorOpening(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().applyPlayerKeyDoorOpening.apply(this, arguments); }

function applyPlayerKeyDoorLocking(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().applyPlayerKeyDoorLocking.apply(this, arguments); }

function applyPlayerKeyDoorAction(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().applyPlayerKeyDoorAction.apply(this, arguments); }

function worldDoorOpeningContext(arg0) { return getHordeWorldDirectIntentInstance().worldDoorOpeningContext.apply(this, arguments); }

function buildWorldMicroFrameEnvelope(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().buildWorldMicroFrameEnvelope.apply(this, arguments); }

async function requestWorldMicroFrame(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().requestWorldMicroFrame.apply(this, arguments); }

function trustedWorldMicroMove(arg0, arg1, arg2, arg3) { return getHordeWorldDirectIntentInstance().trustedWorldMicroMove.apply(this, arguments); }

function applyUserDirectedMovement(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().applyUserDirectedMovement.apply(this, arguments); }

function classifyWorldArrivalPacing(arg0, arg1, arg2, arg3, arg4, arg5) { return getHordeWorldDirectIntentInstance().classifyWorldArrivalPacing.apply(this, arguments); }

function candidateEvidenceMovementPhrase(arg0) { return getHordeWorldDirectIntentInstance().candidateEvidenceMovementPhrase.apply(this, arguments); }

function worldOutputLanguage(arg0) { return getHordeWorldDirectIntentInstance().worldOutputLanguage.apply(this, arguments); }

function worldMovementFallback(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().worldMovementFallback.apply(this, arguments); }

function worldSpeechFallback(arg0, arg1) { return getHordeWorldDirectIntentInstance().worldSpeechFallback.apply(this, arguments); }

function worldOutputLanguageInstruction(arg0) { return getHordeWorldDirectIntentInstance().worldOutputLanguageInstruction.apply(this, arguments); }

function resolveWorldStructuredExitIntentP0(arg0, arg1, arg2) { return getHordeWorldDirectIntentInstance().resolveWorldStructuredExitIntentP0.apply(this, arguments); }

function worldActionOutcome(arg0) { return getHordeWorldDirectIntentInstance().worldActionOutcome.apply(this, arguments); }

function worldConfirmedMovementNarrativeConflicts(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldResolvedIntentDraftsInstance().worldConfirmedMovementNarrativeConflicts.apply(this, arguments); }

function buildWorldDeterministicMoveDraft(arg0, arg1, arg2, arg3) { return getHordeWorldResolvedIntentDraftsInstance().buildWorldDeterministicMoveDraft.apply(this, arguments); }

function buildWorldResolvedIntentDraft(arg0, arg1, arg2, arg3) { return getHordeWorldResolvedIntentDraftsInstance().buildWorldResolvedIntentDraft.apply(this, arguments); }

function worldResolvedIntentPeople(arg0, arg1, arg2, arg3) { return getHordeWorldResolvedIntentDraftsInstance().worldResolvedIntentPeople.apply(this, arguments); }

function worldArrivalSceneFrame(arg0, arg1, arg2, arg3) { return getHordeWorldResolvedIntentDraftsInstance().worldArrivalSceneFrame.apply(this, arguments); }

function worldNarrationWithArrivalPeople(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldResolvedIntentDraftsInstance().worldNarrationWithArrivalPeople.apply(this, arguments); }

function worldComposeNpcTravelDraft(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldResolvedIntentDraftsInstance().worldComposeNpcTravelDraft.apply(this, arguments); }

function worldComposeForcedTravelDraft(arg0, arg1, arg2, arg3, arg4) { return getHordeWorldResolvedIntentDraftsInstance().worldComposeForcedTravelDraft.apply(this, arguments); }

function worldNpcDialogueEvidence(arg0, arg1, arg2) { return getHordeWorldResolvedIntentDraftsInstance().worldNpcDialogueEvidence.apply(this, arguments); }

function worldNarrativeClaimsEmptyAnswer(arg0, arg1) { return getHordeWorldResolvedIntentDraftsInstance().worldNarrativeClaimsEmptyAnswer.apply(this, arguments); }

function worldFallbackSourceSteps(arg0, arg1) { return getHordeWorldResolvedIntentDraftsInstance().worldFallbackSourceSteps.apply(this, arguments); }

function buildWorldResolvedIntentFailureDraft(arg0, arg1) { return getHordeWorldResolvedIntentDraftsInstance().buildWorldResolvedIntentFailureDraft.apply(this, arguments); }

async function executeWorldTurn() { return getHordeWorldTurnControllerInstance().executeWorldTurn.apply(this, arguments); }

function stripSpokenDialogue(arg0) { return getHordeWorldPerceptionAdapterInstance().stripSpokenDialogue.apply(this, arguments); }

function narratedNpcNameVariants(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().narratedNpcNameVariants.apply(this, arguments); }

function worldNarratedNpcLocationConflicts(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().worldNarratedNpcLocationConflicts.apply(this, arguments); }

function detectNarratedPresence(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().detectNarratedPresence.apply(this, arguments); }

function detectNarratedDepartures(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().detectNarratedDepartures.apply(this, arguments); }

function shouldAuditNarratedWorldLocation(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().shouldAuditNarratedWorldLocation.apply(this, arguments); }

function detectNarratedLocation(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().detectNarratedLocation.apply(this, arguments); }

function applyNarratedLocation(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().applyNarratedLocation.apply(this, arguments); }

function trimOutfitPhrase(arg0) { return getHordeWorldPerceptionAdapterInstance().trimOutfitPhrase.apply(this, arguments); }

function normalizeOutfitItem(arg0) { return getHordeWorldPerceptionAdapterInstance().normalizeOutfitItem.apply(this, arguments); }

function detectPlayerOutfitIntent(arg0) { return getHordeWorldPerceptionAdapterInstance().detectPlayerOutfitIntent.apply(this, arguments); }

function applyPlayerOutfitIntent(arg0, arg1) { return getHordeWorldPerceptionAdapterInstance().applyPlayerOutfitIntent.apply(this, arguments); }

function detectNarratedOutfit(arg0) { return getHordeWorldPerceptionAdapterInstance().detectNarratedOutfit.apply(this, arguments); }

function applyNarratedOutfit(arg0, arg1) { return getHordeWorldPerceptionAdapterInstance().applyNarratedOutfit.apply(this, arguments); }

function applyNarratedPresence(arg0, arg1, arg2) { return getHordeWorldPerceptionAdapterInstance().applyNarratedPresence.apply(this, arguments); }

function rollForScenePopulation(arg0) { return getHordeWorldPerceptionAdapterInstance().rollForScenePopulation.apply(this, arguments); }
