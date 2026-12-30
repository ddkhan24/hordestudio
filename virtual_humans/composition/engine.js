/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeCompanionModelInstanceCache;

function getHordeCompanionModelInstance() {
    if (!getHordeCompanionModelInstanceCache) getHordeCompanionModelInstanceCache = HordeCompanionModel.create({
        get COMPANION_ALCOHOL_PATTERNS() { return COMPANION_ALCOHOL_PATTERNS; },
        get COMPANION_BODY() { return COMPANION_BODY; },
        get COMPANION_COGNITION() { return COMPANION_COGNITION; },
        get COMPANION_CONFLICT_RECOVERY() { return COMPANION_CONFLICT_RECOVERY; },
        get COMPANION_DESIRE_PATTERNS() { return COMPANION_DESIRE_PATTERNS; },
        get COMPANION_EMOTION_EXPRESSION() { return COMPANION_EMOTION_EXPRESSION; },
        get COMPANION_EMOTIONAL_GRANULARITY() { return COMPANION_EMOTIONAL_GRANULARITY; },
        get COMPANION_LIBIDO_BASELINES() { return COMPANION_LIBIDO_BASELINES; },
        get COMPANION_MIND() { return COMPANION_MIND; },
        get COMPANION_PHOTO_CAPTURE_POLICIES() { return COMPANION_PHOTO_CAPTURE_POLICIES; },
        get COMPANION_PHOTO_STYLES() { return COMPANION_PHOTO_STYLES; },
        get COMPANION_REACTION_TIMING() { return COMPANION_REACTION_TIMING; },
        get COMPANION_REGULATION_PROFILES() { return COMPANION_REGULATION_PROFILES; },
        get COMPANION_RUMINATION_STYLES() { return COMPANION_RUMINATION_STYLES; },
        get COMPANION_SEXUAL_CONFIDENCE() { return COMPANION_SEXUAL_CONFIDENCE; },
        get COMPANION_SEXUAL_RISK() { return COMPANION_SEXUAL_RISK; },
        get COMPANION_SLEEP_ARCHETYPES() { return COMPANION_SLEEP_ARCHETYPES; },
        get COMPANION_SOCIAL_CONTENT_TYPES() { return COMPANION_SOCIAL_CONTENT_TYPES; },
        get companionActivePersona() { return companionActivePersona; },
        get companionDecisionPressures() { return companionDecisionPressures; },
        get freshCompanionMessageId() { return freshCompanionMessageId; },
        get normalizeCompanion() { return normalizeCompanion; },
        get normalizeCompanionCognitionProfile() { return normalizeCompanionCognitionProfile; },
        get normalizeCompanionCommitment() { return normalizeCompanionCommitment; },
        get normalizeCompanionEmbodimentProfile() { return normalizeCompanionEmbodimentProfile; },
        get normalizeCompanionImageParameters() { return normalizeCompanionImageParameters; },
        get normalizeCompanionImageProviderOptions() { return normalizeCompanionImageProviderOptions; },
        get normalizeCompanionMemoryEntry() { return normalizeCompanionMemoryEntry; },
        get normalizeCompanionMessage() { return normalizeCompanionMessage; },
        get normalizeCompanionMindProfile() { return normalizeCompanionMindProfile; },
        get normalizeCompanionMindRuntime() { return normalizeCompanionMindRuntime; },
        get normalizeCompanionPhotoCapturePolicy() { return normalizeCompanionPhotoCapturePolicy; },
        get normalizeCompanionPhotoStyle() { return normalizeCompanionPhotoStyle; },
        get normalizeCompanionSocialContentTypes() { return normalizeCompanionSocialContentTypes; },
        get normalizeCompanionSocialPost() { return normalizeCompanionSocialPost; },
        get normalizeCompanionSocialPosts() { return normalizeCompanionSocialPosts; },
        get normalizeCompanionTTSProviderOptions() { return normalizeCompanionTTSProviderOptions; },
        get normalizeCompanionVideoJob() { return normalizeCompanionVideoJob; },
        get normalizedProviderId() { return normalizedProviderId; },
        get normalizedVideoProviderId() { return normalizedVideoProviderId; },
        get normalizeGeneratedImageSource() { return normalizeGeneratedImageSource; },
        get repairCompanionMessageIds() { return repairCompanionMessageIds; },
        get safeJsonClone() { return safeJsonClone; },
        get TEXT_PROVIDER_IDS() { return TEXT_PROVIDER_IDS; },
    });
    return getHordeCompanionModelInstanceCache;
}

let getHordeCompanionContextInstanceCache;

function getHordeCompanionContextInstance() {
    if (!getHordeCompanionContextInstanceCache) getHordeCompanionContextInstanceCache = HordeCompanionContext.create({
        get buildCompanionContextPacket() { return buildCompanionContextPacket; },
        get buildCompanionPerformancePrompt() { return buildCompanionPerformancePrompt; },
        get buildCompanionSystemPrompt() { return buildCompanionSystemPrompt; },
        get COMPANION_CONNECTION_LABELS() { return COMPANION_CONNECTION_LABELS; },
        get COMPANION_PHOTO_CAPTURE_POLICIES() { return COMPANION_PHOTO_CAPTURE_POLICIES; },
        get COMPANION_SHORT_TERM_LIMIT() { return COMPANION_SHORT_TERM_LIMIT; },
        get companionActivePersona() { return companionActivePersona; },
        get companionApplyPlayerModelUpdate() { return companionApplyPlayerModelUpdate; },
        get companionBehaviorSignature() { return companionBehaviorSignature; },
        get companionChatStyleDescription() { return companionChatStyleDescription; },
        get companionClockParts() { return companionClockParts; },
        get companionCognitionPrompt() { return companionCognitionPrompt; },
        get companionConnectionPrompt() { return companionConnectionPrompt; },
        get companionContactHistory() { return companionContactHistory; },
        get companionContextPacketText() { return companionContextPacketText; },
        get companionContinuityPrompt() { return companionContinuityPrompt; },
        get companionCurrentSilence() { return companionCurrentSilence; },
        get companionDynamicsDescription() { return companionDynamicsDescription; },
        get companionElapsedLabel() { return companionElapsedLabel; },
        get companionEmbodimentPrompt() { return companionEmbodimentPrompt; },
        get companionEmotionSummary() { return companionEmotionSummary; },
        get companionInputSupports() { return companionInputSupports; },
        get companionMediaFingerprint() { return companionMediaFingerprint; },
        get companionMemoryTerms() { return companionMemoryTerms; },
        get companionMindPrompt() { return companionMindPrompt; },
        get companionMoodDescription() { return companionMoodDescription; },
        get companionPendingPersonaVision() { return companionPendingPersonaVision; },
        get companionRelationshipDescription() { return companionRelationshipDescription; },
        get companionRelevantMemories() { return companionRelevantMemories; },
        get companionSilenceInterpretation() { return companionSilenceInterpretation; },
        get companionSocialBehaviorSummary() { return companionSocialBehaviorSummary; },
        get companionTextModelCatalog() { return companionTextModelCatalog; },
        get companionTextModelCatalogProvider() { return companionTextModelCatalogProvider; },
        get companionTextProviderId() { return companionTextProviderId; },
        get companionTimestampLabel() { return companionTimestampLabel; },
        get companionWeatherLabel() { return companionWeatherLabel; },
        get formatCompanionUtcOffset() { return formatCompanionUtcOffset; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get getTextModelCatalogEntry() { return getTextModelCatalogEntry; },
        get labsSocialContext() { return labsSocialContext; },
        get normalizeCompanionChatExperience() { return normalizeCompanionChatExperience; },
        get providerApiBase() { return providerApiBase; },
        get normalizeCompanionPhotoCapturePolicy() { return normalizeCompanionPhotoCapturePolicy; },
        get rankCompanionTextModels() { return rankCompanionTextModels; },
        get safeJsonClone() { return safeJsonClone; },
        get state() { return state; },
    });
    return getHordeCompanionContextInstanceCache;
}

let getHordeCompanionAgencyInstanceCache;

function getHordeCompanionAgencyInstance() {
    if (!getHordeCompanionAgencyInstanceCache) getHordeCompanionAgencyInstanceCache = HordeCompanionAgency.create({
        get applyCompanionGenerationConfig() { return applyCompanionGenerationConfig; },
        get applyCompanionSilenceProgress() { return applyCompanionSilenceProgress; },
        get applyCompanionSocialPostCommit() { return applyCompanionSocialPostCommit; },
        get COMPANION_COGNITION() { return COMPANION_COGNITION; },
        get COMPANION_EMOTION_DYADS() { return COMPANION_EMOTION_DYADS; },
        get COMPANION_EMOTION_INTENSITIES() { return COMPANION_EMOTION_INTENSITIES; },
        get COMPANION_MIND() { return COMPANION_MIND; },
        get COMPANION_SILENCE_STAGE_ORDER() { return COMPANION_SILENCE_STAGE_ORDER; },
        get COMPANION_SOCIAL_POST_TOOL() { return COMPANION_SOCIAL_POST_TOOL; },
        get companionAgencyInFlight() { return companionAgencyInFlight; },
        get companionCommunicationCadence() { return companionCommunicationCadence; },
        get companionContactHistory() { return companionContactHistory; },
        get companionCurrentSilence() { return companionCurrentSilence; },
        get companionDecisionPressures() { return companionDecisionPressures; },
        get companionDeliverAuthoredOpening() { return companionDeliverAuthoredOpening; },
        get companionElapsedLabel() { return companionElapsedLabel; },
        get companionEmotionActionTendencies() { return companionEmotionActionTendencies; },
        get companionEmotionBlend() { return companionEmotionBlend; },
        get companionEmotionIntensityLabel() { return companionEmotionIntensityLabel; },
        get companionEnvironmentInFlight() { return companionEnvironmentInFlight; },
        get companionInitiativeDelayMs() { return companionInitiativeDelayMs; },
        get companionMatureIntentions() { return companionMatureIntentions; },
        get companionMindInitiativeReason() { return companionMindInitiativeReason; },
        get companionNextInitiativeAt() { return companionNextInitiativeAt; },
        get companionNextSocialPostAt() { return companionNextSocialPostAt; },
        get companionObserverQueues() { return companionObserverQueues; },
        get companionOpeningContactDue() { return companionOpeningContactDue; },
        get companionReplyInFlight() { return companionReplyInFlight; },
        get companionRequestContextSize() { return companionRequestContextSize; },
        get companionSexualDecisionState() { return companionSexualDecisionState; },
        get companionSilenceInterpretation() { return companionSilenceInterpretation; },
        get companionSilenceSensitivity() { return companionSilenceSensitivity; },
        get companionSocialBehaviorSummary() { return companionSocialBehaviorSummary; },
        get companionSocialChunkInFlight() { return companionSocialChunkInFlight; },
        get companionSocialMinimumGapMs() { return companionSocialMinimumGapMs; },
        get companionSocialPostArgsFromMessage() { return companionSocialPostArgsFromMessage; },
        get companionSocialRetryAt() { return companionSocialRetryAt; },
        get companionTextProviderId() { return companionTextProviderId; },
        get companionTimelineBusy() { return companionTimelineBusy; },
        get companionTimestampLabel() { return companionTimestampLabel; },
        get companionTinyContactAdvice() { return companionTinyContactAdvice; },
        get companionUnansweredState() { return companionUnansweredState; },
        get companionWorldRouteInFlight() { return companionWorldRouteInFlight; },
        get extractCompanionEmbeddedToolCalls() { return extractCompanionEmbeddedToolCalls; },
        get extractJSON() { return extractJSON; },
        get generateCompanionAutonomousSocialPost() { return generateCompanionAutonomousSocialPost; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get getCompanionThread() { return getCompanionThread; },
        get HordeDB() { return HordeDB; },
        get humanizeApiError() { return humanizeApiError; },
        get labsProposal() { return labsProposal; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get normalizeCompanionChatExperience() { return normalizeCompanionChatExperience; },
        get normalizeCompanionSilenceState() { return normalizeCompanionSilenceState; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get planCompanionSupportingPeople() { return planCompanionSupportingPeople; },
        get processCompanionAgency() { return processCompanionAgency; },
        get processCompanionLabsLifeBeat() { return processCompanionLabsLifeBeat; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerHasCredentials() { return providerHasCredentials; },
        get reconcileCompanionSocialSchedule() { return reconcileCompanionSocialSchedule; },
        get recordCompanionSocialFailure() { return recordCompanionSocialFailure; },
        get refreshCompanionEnvironment() { return refreshCompanionEnvironment; },
        get refreshCompanionWorldRoute() { return refreshCompanionWorldRoute; },
        get renderCompanionLifeOverview() { return renderCompanionLifeOverview; },
        get renderCompanionThread() { return renderCompanionThread; },
        get resolveCompanionPendingPhoto() { return resolveCompanionPendingPhoto; },
        get resolveCompanionSocialPhoto() { return resolveCompanionSocialPhoto; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get saveState() { return saveState; },
        get scheduleCompanionTurnObservation() { return scheduleCompanionTurnObservation; },
        get sendCompanionMessage() { return sendCompanionMessage; },
        get setCompanionTyping() { return setCompanionTyping; },
        get showToast() { return showToast; },
        get state() { return state; },
        get updateCompanionClock() { return updateCompanionClock; },
    });
    return getHordeCompanionAgencyInstanceCache;
}

let getHordeCompanionMemoryInstanceCache;

function getHordeCompanionMemoryInstance() {
    if (!getHordeCompanionMemoryInstanceCache) getHordeCompanionMemoryInstanceCache = HordeCompanionMemory.create({
        get COMPANION_CONSOLIDATE_CHUNK() { return COMPANION_CONSOLIDATE_CHUNK; },
        get COMPANION_SHORT_TERM_LIMIT() { return COMPANION_SHORT_TERM_LIMIT; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get labsProposal() { return labsProposal; },
        get normalizeCompanionMemoryEntry() { return normalizeCompanionMemoryEntry; },
        get upsertCompanionMemory() { return upsertCompanionMemory; },
    });
    return getHordeCompanionMemoryInstanceCache;
}

let getHordeCompanionToolContractInstanceCache;

function getHordeCompanionToolContractInstance() {
    if (!getHordeCompanionToolContractInstanceCache) getHordeCompanionToolContractInstanceCache = HordeCompanionToolContract.create({
        get COMPANION_TOOLS() { return COMPANION_TOOLS; },
        get COMPANION_WEB_SEARCH_TOOL() { return COMPANION_WEB_SEARCH_TOOL; },
        get companionRequestTimeoutMs() { return companionRequestTimeoutMs; },
        get companionStructuredProtocolPayload() { return companionStructuredProtocolPayload; },
        get companionStructuredVisibleReply() { return companionStructuredVisibleReply; },
        get companionTextModelCatalog() { return companionTextModelCatalog; },
        get normalizeCompanionEmbeddedToolValue() { return normalizeCompanionEmbeddedToolValue; },
        get quarantineCompanionProtocolText() { return quarantineCompanionProtocolText; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get state() { return state; },
    });
    return getHordeCompanionToolContractInstanceCache;
}

let getHordeCompanionConversationInstanceCache;

function getHordeCompanionConversationInstance() {
    if (!getHordeCompanionConversationInstanceCache) getHordeCompanionConversationInstanceCache = HordeCompanionConversation.create({
        get applyCompanionGenerationConfig() { return applyCompanionGenerationConfig; },
        get applyCompanionLabsMemoryGate() { return applyCompanionLabsMemoryGate; },
        get applyCompanionRuntime() { return applyCompanionRuntime; },
        get applyCompanionSilenceProgress() { return applyCompanionSilenceProgress; },
        get applyCompanionSocialPostCommit() { return applyCompanionSocialPostCommit; },
        get applyCompanionTurnCommit() { return applyCompanionTurnCommit; },
        get assertCompanionReplyTarget() { return assertCompanionReplyTarget; },
        get buildCompanionContextPacket() { return buildCompanionContextPacket; },
        get buildCompanionMessages() { return buildCompanionMessages; },
        get captureCompanionRuntime() { return captureCompanionRuntime; },
        get COMPANION_OBSERVER_COMMIT_TOOL() { return COMPANION_OBSERVER_COMMIT_TOOL; },
        get COMPANION_TURN_COMMIT_TOOL() { return COMPANION_TURN_COMMIT_TOOL; },
        get companionApplyMindCues() { return companionApplyMindCues; },
        get companionChatExperience() { return companionChatExperience; },
        get companionCompactPrompt() { return companionCompactPrompt; },
        get companionCompletionFailure() { return companionCompletionFailure; },
        get companionConsumeStartingScenario() { return companionConsumeStartingScenario; },
        get companionContextPacketText() { return companionContextPacketText; },
        get companionCurrentSilence() { return companionCurrentSilence; },
        get companionDecisionPressures() { return companionDecisionPressures; },
        get companionHasDeliverableReply() { return companionHasDeliverableReply; },
        get companionObserverInputSupports() { return companionObserverInputSupports; },
        get companionObserverPrompt() { return companionObserverPrompt; },
        get companionObserverQueues() { return companionObserverQueues; },
        get companionPendingPersonaVision() { return companionPendingPersonaVision; },
        get companionPhotoSnapshot() { return companionPhotoSnapshot; },
        get companionProtocolLeakDetected() { return companionProtocolLeakDetected; },
        get companionProviderOutputBudget() { return companionProviderOutputBudget; },
        get companionRecordResponsePlan() { return companionRecordResponsePlan; },
        get companionRelevantMemories() { return companionRelevantMemories; },
        get companionReplyInFlight() { return companionReplyInFlight; },
        get companionReplyJobsInFlight() { return companionReplyJobsInFlight; },
        get companionRequestContextSize() { return companionRequestContextSize; },
        get companionResponsePlan() { return companionResponsePlan; },
        get companionTextProviderId() { return companionTextProviderId; },
        get companionTimelineBusy() { return companionTimelineBusy; },
        get companionToolsFor() { return companionToolsFor; },
        get companionVisibleReplyLimit() { return companionVisibleReplyLimit; },
        get consolidateCompanionMemory() { return consolidateCompanionMemory; },
        get extractCompanionEmbeddedToolCalls() { return extractCompanionEmbeddedToolCalls; },
        get extractCompanionToolCalls() { return extractCompanionToolCalls; },
        get fetchCompanionCompletion() { return fetchCompanionCompletion; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get getCompanionThread() { return getCompanionThread; },
        get humanizeApiError() { return humanizeApiError; },
        get labsProposal() { return labsProposal; },
        get normalizeCompanionChatExperience() { return normalizeCompanionChatExperience; },
        get normalizeCompanionMessage() { return normalizeCompanionMessage; },
        get normalizeOpenAICompatibleBase() { return normalizeOpenAICompatibleBase; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get processCompanionAgency() { return processCompanionAgency; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerDisplayName() { return providerDisplayName; },
        get providerHasCredentials() { return providerHasCredentials; },
        get quarantineCompanionProtocolText() { return quarantineCompanionProtocolText; },
        get refreshCompanionObserverCapabilities() { return refreshCompanionObserverCapabilities; },
        get renderCompanionThread() { return renderCompanionThread; },
        get repairCompanionTurnCommit() { return repairCompanionTurnCommit; },
        get rerollLastCompanionReply() { return rerollLastCompanionReply; },
        get resolveCompanionPendingPhoto() { return resolveCompanionPendingPhoto; },
        get resolveCompanionSocialPhoto() { return resolveCompanionSocialPhoto; },
        get safeJsonClone() { return safeJsonClone; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get sanitizeCompanionObserverCommit() { return sanitizeCompanionObserverCommit; },
        get sanitizeCompanionTextReply() { return sanitizeCompanionTextReply; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get saveState() { return saveState; },
        get scheduleCompanionTurnObservation() { return scheduleCompanionTurnObservation; },
        get sendCompanionMessage() { return sendCompanionMessage; },
        get setCompanionTyping() { return setCompanionTyping; },
        get showToast() { return showToast; },
        get splitCompanionReplyIntoBubbles() { return splitCompanionReplyIntoBubbles; },
        get state() { return state; },
    });
    return getHordeCompanionConversationInstanceCache;
}

let getHordeCompanionTurnInstanceCache;

function getHordeCompanionTurnInstance() {
    if (!getHordeCompanionTurnInstanceCache) getHordeCompanionTurnInstanceCache = HordeCompanionTurn.create({
        get applyCompanionAgencyCommit() { return applyCompanionAgencyCommit; },
        get companionActivePersona() { return companionActivePersona; },
        get companionApplyBeliefUpdate() { return companionApplyBeliefUpdate; },
        get companionApplyBoundaryUpdate() { return companionApplyBoundaryUpdate; },
        get companionApplyIntentionUpdate() { return companionApplyIntentionUpdate; },
        get companionApplyPlayerModelUpdate() { return companionApplyPlayerModelUpdate; },
        get companionApplyTruthUpdate() { return companionApplyTruthUpdate; },
        get companionDecisionPressures() { return companionDecisionPressures; },
        get companionMediaFingerprint() { return companionMediaFingerprint; },
        get companionNextSocialPostAt() { return companionNextSocialPostAt; },
        get companionRecordMilestone() { return companionRecordMilestone; },
        get companionSocialMinimumGapMs() { return companionSocialMinimumGapMs; },
        get getCompanionThread() { return getCompanionThread; },
        get normalizeCompanionCommitment() { return normalizeCompanionCommitment; },
        get normalizeCompanionSocialPost() { return normalizeCompanionSocialPost; },
        get upsertCompanionMemory() { return upsertCompanionMemory; },
    });
    return getHordeCompanionTurnInstanceCache;
}

function companionTextProviderId(arg0) { return getHordeCompanionModelInstance().companionTextProviderId.apply(this, arguments); }

function companionImageProviderId(arg0) { return getHordeCompanionModelInstance().companionImageProviderId.apply(this, arguments); }

function normalizeCompanionEmbodimentProfile(arg0) { return getHordeCompanionModelInstance().normalizeCompanionEmbodimentProfile.apply(this, arguments); }

function companionEmbodimentPrompt(arg0) { return getHordeCompanionModelInstance().companionEmbodimentPrompt.apply(this, arguments); }

function normalizeCompanionCognitionProfile(arg0) { return getHordeCompanionModelInstance().normalizeCompanionCognitionProfile.apply(this, arguments); }

function companionCognitionPrompt(arg0) { return getHordeCompanionModelInstance().companionCognitionPrompt.apply(this, arguments); }

function normalizeCompanionMindProfile(arg0) { return getHordeCompanionModelInstance().normalizeCompanionMindProfile.apply(this, arguments); }

function normalizeCompanionMindRuntime(arg0) { return getHordeCompanionModelInstance().normalizeCompanionMindRuntime.apply(this, arguments); }

function companionMindPrompt(arg0) { return getHordeCompanionModelInstance().companionMindPrompt.apply(this, arguments); }

function companionApplyMindCues(arg0, arg1) { return getHordeCompanionModelInstance().companionApplyMindCues.apply(this, arguments); }

function normalizeCompanionPhotoStyle(arg0) { return getHordeCompanionModelInstance().normalizeCompanionPhotoStyle.apply(this, arguments); }

function normalizeCompanionPhotoCapturePolicy(arg0) { return getHordeCompanionModelInstance().normalizeCompanionPhotoCapturePolicy.apply(this, arguments); }

function normalizeCompanionMemoryEntry(arg0) { return getHordeCompanionModelInstance().normalizeCompanionMemoryEntry.apply(this, arguments); }

function normalizeCompanionCommitment(arg0) { return getHordeCompanionModelInstance().normalizeCompanionCommitment.apply(this, arguments); }

function companionApplyPlayerModelUpdate(arg0, arg1) { return getHordeCompanionModelInstance().companionApplyPlayerModelUpdate.apply(this, arguments); }

function companionApplyBoundaryUpdate(arg0, arg1) { return getHordeCompanionModelInstance().companionApplyBoundaryUpdate.apply(this, arguments); }

function companionApplyTruthUpdate(arg0, arg1) { return getHordeCompanionModelInstance().companionApplyTruthUpdate.apply(this, arguments); }

function companionRecordMilestone(arg0, arg1) { return getHordeCompanionModelInstance().companionRecordMilestone.apply(this, arguments); }

function companionApplyBeliefUpdate(arg0, arg1) { return getHordeCompanionModelInstance().companionApplyBeliefUpdate.apply(this, arguments); }

function companionApplyIntentionUpdate(arg0, arg1) { return getHordeCompanionModelInstance().companionApplyIntentionUpdate.apply(this, arguments); }

function companionMatureIntentions(arg0) { return getHordeCompanionModelInstance().companionMatureIntentions.apply(this, arguments); }

function companionDecisionPressures(arg0) { return getHordeCompanionModelInstance().companionDecisionPressures.apply(this, arguments); }

function companionMindInitiativeReason(arg0) { return getHordeCompanionModelInstance().companionMindInitiativeReason.apply(this, arguments); }

function companionRecordResponsePlan(arg0, arg1, arg2) { return getHordeCompanionModelInstance().companionRecordResponsePlan.apply(this, arguments); }

function normalizeCompanionSocialContentTypes(arg0) { return getHordeCompanionModelInstance().normalizeCompanionSocialContentTypes.apply(this, arguments); }

function normalizeCompanionSocialPost(arg0) { return getHordeCompanionModelInstance().normalizeCompanionSocialPost.apply(this, arguments); }

function normalizeCompanionSocialPosts(arg0) { return getHordeCompanionModelInstance().normalizeCompanionSocialPosts.apply(this, arguments); }

function normalizeCompanion(arg0) { return getHordeCompanionModelInstance().normalizeCompanion.apply(this, arguments); }

function freshCompanionMessageId() { return getHordeCompanionModelInstance().freshCompanionMessageId.apply(this, arguments); }

function repairCompanionMessageIds(arg0) { return getHordeCompanionModelInstance().repairCompanionMessageIds.apply(this, arguments); }

function normalizeCompanionMessage(arg0) { return getHordeCompanionModelInstance().normalizeCompanionMessage.apply(this, arguments); }

function normalizeCompanionAndThread(arg0, arg1) { return getHordeCompanionModelInstance().normalizeCompanionAndThread.apply(this, arguments); }

function companionMediaFingerprint(arg0) { return getHordeCompanionContextInstance().companionMediaFingerprint.apply(this, arguments); }

function companionInputSupports(arg0, arg1) { return getHordeCompanionContextInstance().companionInputSupports.apply(this, arguments); }

function companionObserverInputSupports(arg0, arg1) { return getHordeCompanionContextInstance().companionObserverInputSupports.apply(this, arguments); }

async function refreshCompanionObserverCapabilities(arg0) { return getHordeCompanionContextInstance().refreshCompanionObserverCapabilities.apply(this, arguments); }

function companionPendingPersonaVision(arg0) { return getHordeCompanionContextInstance().companionPendingPersonaVision.apply(this, arguments); }

function companionEmotionIntensityLabel(arg0, arg1) { return getHordeCompanionAgencyInstance().companionEmotionIntensityLabel.apply(this, arguments); }

function companionEmotionBlend(arg0) { return getHordeCompanionAgencyInstance().companionEmotionBlend.apply(this, arguments); }

function companionEmotionActionTendencies(arg0) { return getHordeCompanionAgencyInstance().companionEmotionActionTendencies.apply(this, arguments); }

function companionEmotionSummary(arg0) { return getHordeCompanionAgencyInstance().companionEmotionSummary.apply(this, arguments); }

function companionSexualDecisionState(arg0) { return getHordeCompanionAgencyInstance().companionSexualDecisionState.apply(this, arguments); }

function companionDynamicsDescription(arg0) { return getHordeCompanionAgencyInstance().companionDynamicsDescription.apply(this, arguments); }

function formatCompanionUtcOffset(arg0) { return getHordeCompanionAgencyInstance().formatCompanionUtcOffset.apply(this, arguments); }

function companionWeatherLabel(arg0) { return getHordeCompanionAgencyInstance().companionWeatherLabel.apply(this, arguments); }

function companionResponsePlan(arg0, arg1, arg2) { return getHordeCompanionAgencyInstance().companionResponsePlan.apply(this, arguments); }

function companionInitiativeDelayMs(arg0, arg1) { return getHordeCompanionAgencyInstance().companionInitiativeDelayMs.apply(this, arguments); }

function companionUnansweredState(arg0) { return getHordeCompanionAgencyInstance().companionUnansweredState.apply(this, arguments); }

function companionCommunicationCadence(arg0) { return getHordeCompanionAgencyInstance().companionCommunicationCadence.apply(this, arguments); }

function companionElapsedLabel(arg0) { return getHordeCompanionAgencyInstance().companionElapsedLabel.apply(this, arguments); }

function companionTimestampLabel(arg0, arg1) { return getHordeCompanionAgencyInstance().companionTimestampLabel.apply(this, arguments); }

function companionSilenceSensitivity(arg0) { return getHordeCompanionAgencyInstance().companionSilenceSensitivity.apply(this, arguments); }

function companionSilenceInterpretation(arg0, arg1) { return getHordeCompanionAgencyInstance().companionSilenceInterpretation.apply(this, arguments); }

function companionCurrentSilence(arg0, arg1) { return getHordeCompanionAgencyInstance().companionCurrentSilence.apply(this, arguments); }

function applyCompanionSilenceProgress(arg0, arg1) { return getHordeCompanionAgencyInstance().applyCompanionSilenceProgress.apply(this, arguments); }

function companionNextInitiativeAt(arg0, arg1, arg2) { return getHordeCompanionAgencyInstance().companionNextInitiativeAt.apply(this, arguments); }

function companionNextSocialPostAt(arg0) { return getHordeCompanionAgencyInstance().companionNextSocialPostAt.apply(this, arguments); }

function reconcileCompanionSocialSchedule(arg0) { return getHordeCompanionAgencyInstance().reconcileCompanionSocialSchedule.apply(this, arguments); }

function companionSocialRetryAt(arg0) { return getHordeCompanionAgencyInstance().companionSocialRetryAt.apply(this, arguments); }

function companionSocialMinimumGapMs(arg0) { return getHordeCompanionAgencyInstance().companionSocialMinimumGapMs.apply(this, arguments); }

function companionSocialBehaviorSummary(arg0) { return getHordeCompanionAgencyInstance().companionSocialBehaviorSummary.apply(this, arguments); }

function upsertCompanionMemory(arg0, arg1) { return getHordeCompanionMemoryInstance().upsertCompanionMemory.apply(this, arguments); }

function consolidateCompanionMemory(arg0, arg1) { return getHordeCompanionMemoryInstance().consolidateCompanionMemory.apply(this, arguments); }

async function applyCompanionLabsMemoryGate(arg0, arg1, arg2) { return getHordeCompanionMemoryInstance().applyCompanionLabsMemoryGate.apply(this, arguments); }

function companionMoodDescription(arg0) { return getHordeCompanionContextInstance().companionMoodDescription.apply(this, arguments); }

function companionRelationshipDescription(arg0) { return getHordeCompanionContextInstance().companionRelationshipDescription.apply(this, arguments); }

function companionRelationshipShortLabel(arg0) { return getHordeCompanionContextInstance().companionRelationshipShortLabel.apply(this, arguments); }

function companionContactHistory(arg0, arg1) { return getHordeCompanionContextInstance().companionContactHistory.apply(this, arguments); }

function companionConnectionPrompt(arg0) { return getHordeCompanionContextInstance().companionConnectionPrompt.apply(this, arguments); }

function companionConsumeStartingScenario(arg0, arg1) { return getHordeCompanionContextInstance().companionConsumeStartingScenario.apply(this, arguments); }

function companionContinuityPrompt(arg0) { return getHordeCompanionContextInstance().companionContinuityPrompt.apply(this, arguments); }

function companionMemoryTerms(arg0) { return getHordeCompanionContextInstance().companionMemoryTerms.apply(this, arguments); }

function companionRelevantMemories(arg0) { return getHordeCompanionContextInstance().companionRelevantMemories.apply(this, arguments); }

function companionChatStyleDescription(arg0) { return getHordeCompanionContextInstance().companionChatStyleDescription.apply(this, arguments); }

function companionBehaviorSignature(arg0) { return getHordeCompanionContextInstance().companionBehaviorSignature.apply(this, arguments); }

function buildCompanionContextPacket(arg0, arg1) { return getHordeCompanionContextInstance().buildCompanionContextPacket.apply(this, arguments); }

function companionContextPacketText(arg0) { return getHordeCompanionContextInstance().companionContextPacketText.apply(this, arguments); }

function buildCompanionPerformancePrompt(arg0, arg1) { return getHordeCompanionContextInstance().buildCompanionPerformancePrompt.apply(this, arguments); }

function buildCompanionSystemPrompt(arg0, arg1, arg2) { return getHordeCompanionContextInstance().buildCompanionSystemPrompt.apply(this, arguments); }

function companionRequestContextSize(arg0) { return getHordeCompanionContextInstance().companionRequestContextSize.apply(this, arguments); }

function companionCompactPrompt(arg0, arg1, arg2) { return getHordeCompanionContextInstance().companionCompactPrompt.apply(this, arguments); }

function buildCompanionMessages(arg0, arg1, arg2) { return getHordeCompanionContextInstance().buildCompanionMessages.apply(this, arguments); }

function applyCompanionGenerationConfig(arg0, arg1) { return getHordeCompanionContextInstance().applyCompanionGenerationConfig.apply(this, arguments); }

function companionToolsFor(arg0) { return getHordeCompanionToolContractInstance().companionToolsFor.apply(this, arguments); }

function normalizeCompanionEmbeddedToolValue(arg0) { return getHordeCompanionToolContractInstance().normalizeCompanionEmbeddedToolValue.apply(this, arguments); }

function extractCompanionEmbeddedToolCalls(arg0) { return getHordeCompanionToolContractInstance().extractCompanionEmbeddedToolCalls.apply(this, arguments); }

function companionProtocolLeakDetected(arg0) { return getHordeCompanionToolContractInstance().companionProtocolLeakDetected.apply(this, arguments); }

function companionStructuredProtocolPayload(arg0) { return getHordeCompanionToolContractInstance().companionStructuredProtocolPayload.apply(this, arguments); }

function companionStructuredVisibleReply(arg0) { return getHordeCompanionToolContractInstance().companionStructuredVisibleReply.apply(this, arguments); }

function quarantineCompanionProtocolText(arg0) { return getHordeCompanionToolContractInstance().quarantineCompanionProtocolText.apply(this, arguments); }

function companionVisibleReplyLimit(arg0, arg1) { return getHordeCompanionToolContractInstance().companionVisibleReplyLimit.apply(this, arguments); }

function companionProviderOutputBudget(arg0) { return getHordeCompanionToolContractInstance().companionProviderOutputBudget.apply(this, arguments); }

function companionRequestTimeoutMs(arg0) { return getHordeCompanionToolContractInstance().companionRequestTimeoutMs.apply(this, arguments); }

async function fetchCompanionCompletion(arg0, arg1, arg2) { return getHordeCompanionToolContractInstance().fetchCompanionCompletion.apply(this, arguments); }

function extractCompanionToolCalls(arg0) { return getHordeCompanionToolContractInstance().extractCompanionToolCalls.apply(this, arguments); }

function companionHasDeliverableReply(arg0, arg1, arg2) { return getHordeCompanionToolContractInstance().companionHasDeliverableReply.apply(this, arguments); }

function splitCompanionReplyIntoBubbles(arg0) { return getHordeCompanionConversationInstance().splitCompanionReplyIntoBubbles.apply(this, arguments); }

function sanitizeCompanionTextReply(arg0) { return getHordeCompanionConversationInstance().sanitizeCompanionTextReply.apply(this, arguments); }

function repairCompanionProtocolLeaks(arg0) { return getHordeCompanionConversationInstance().repairCompanionProtocolLeaks.apply(this, arguments); }

async function companionCompletionFailure(arg0) { return getHordeCompanionConversationInstance().companionCompletionFailure.apply(this, arguments); }

async function repairCompanionTurnCommit(arg0, arg1, arg2) { return getHordeCompanionConversationInstance().repairCompanionTurnCommit.apply(this, arguments); }

function companionObserverPrompt(arg0, arg1, arg2, arg3, arg4, arg5) { return getHordeCompanionConversationInstance().companionObserverPrompt.apply(this, arguments); }

function sanitizeCompanionObserverCommit(arg0, arg1, arg2) { return getHordeCompanionConversationInstance().sanitizeCompanionObserverCommit.apply(this, arguments); }

function scheduleCompanionTurnObservation(arg0, arg1, arg2) { return getHordeCompanionConversationInstance().scheduleCompanionTurnObservation.apply(this, arguments); }

function applyCompanionAgencyCommit(arg0, arg1, arg2) { return getHordeCompanionTurnInstance().applyCompanionAgencyCommit.apply(this, arguments); }

function applyCompanionTurnCommit(arg0, arg1, arg2) { return getHordeCompanionTurnInstance().applyCompanionTurnCommit.apply(this, arguments); }

function applyCompanionSocialPostCommit(arg0, arg1, arg2) { return getHordeCompanionTurnInstance().applyCompanionSocialPostCommit.apply(this, arguments); }

async function sendCompanionMessage(arg0, arg1, arg2) { return getHordeCompanionConversationInstance().sendCompanionMessage.apply(this, arguments); }

function companionGarmentVisionRequest(arg0, arg1, arg2, arg3) { return getHordeCompanionConversationInstance().companionGarmentVisionRequest.apply(this, arguments); }

function companionOpeningContactDue(arg0, arg1, arg2) { return getHordeCompanionConversationInstance().companionOpeningContactDue.apply(this, arguments); }

function companionDeliverAuthoredOpening(arg0, arg1) { return getHordeCompanionConversationInstance().companionDeliverAuthoredOpening.apply(this, arguments); }

async function refreshCompanionEnvironment(arg0) { return getHordeCompanionAgencyInstance().refreshCompanionEnvironment.apply(this, arguments); }

function companionAutonomyHealthReport(arg0) { return getHordeCompanionAgencyInstance().companionAutonomyHealthReport.apply(this, arguments); }

function companionSocialPostArgsFromMessage(arg0) { return getHordeCompanionAgencyInstance().companionSocialPostArgsFromMessage.apply(this, arguments); }

function recordCompanionSocialFailure(arg0, arg1) { return getHordeCompanionAgencyInstance().recordCompanionSocialFailure.apply(this, arguments); }

async function generateCompanionAutonomousSocialPost(arg0) { return getHordeCompanionAgencyInstance().generateCompanionAutonomousSocialPost.apply(this, arguments); }

async function processCompanionLabsLifeBeat(arg0) { return getHordeCompanionAgencyInstance().processCompanionLabsLifeBeat.apply(this, arguments); }

async function companionTinyContactAdvice(arg0, arg1) { return getHordeCompanionAgencyInstance().companionTinyContactAdvice.apply(this, arguments); }

async function refreshCompanionWorldRoute(arg0, arg1) { return getHordeCompanionAgencyInstance().refreshCompanionWorldRoute.apply(this, arguments); }

async function planCompanionSupportingPeople(arg0, arg1) { return getHordeCompanionAgencyInstance().planCompanionSupportingPeople.apply(this, arguments); }

async function processCompanionAgency() { return getHordeCompanionAgencyInstance().processCompanionAgency.apply(this, arguments); }

async function rerollLastCompanionReply() { return getHordeCompanionConversationInstance().rerollLastCompanionReply.apply(this, arguments); }

async function rerollCompanionReplyFromMessage(arg0) { return getHordeCompanionConversationInstance().rerollCompanionReplyFromMessage.apply(this, arguments); }

async function queueCompanionUserMessage(arg0) { return getHordeCompanionConversationInstance().queueCompanionUserMessage.apply(this, arguments); }
