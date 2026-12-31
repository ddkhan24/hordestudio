/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeCompanionArchiveMediaInstanceCache;

function getHordeCompanionArchiveMediaInstance() {
    if (!getHordeCompanionArchiveMediaInstanceCache) getHordeCompanionArchiveMediaInstanceCache = HordeCompanionArchiveMedia.create({
        get applyCompanionRuntime() { return applyCompanionRuntime; },
        get blobToDataUrl() { return blobToDataUrl; },
        get buildCompanionShareData() { return buildCompanionShareData; },
        get companionArchiveLifeSetup() { return companionArchiveLifeSetup; },
        get dataUrlToBlob() { return dataUrlToBlob; },
        get embedCompanionArchiveMedia() { return embedCompanionArchiveMedia; },
        get ensureCompanionTimelineStore() { return ensureCompanionTimelineStore; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get HordeDB() { return HordeDB; },
        get mcpBridgeBase() { return mcpBridgeBase; },
        get normalizeCompanion() { return normalizeCompanion; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get portableCompanionTimelineState() { return portableCompanionTimelineState; },
        get portableMediaSource() { return portableMediaSource; },
        get safeJsonClone() { return safeJsonClone; },
        get state() { return state; },
    });
    return getHordeCompanionArchiveMediaInstanceCache;
}

let getHordeCompanionVideoInstanceCache;

function getHordeCompanionVideoInstance() {
    if (!getHordeCompanionVideoInstanceCache) getHordeCompanionVideoInstanceCache = HordeCompanionVideo.create({
        get companionClipRequestFeedback() { return companionClipRequestFeedback; },
        get companionSocialPanelKey() { return companionSocialPanelKey; },
        get companionSocialPanelVisibility() { return companionSocialPanelVisibility; },
        get companionSocialTab() { return companionSocialTab; },
        set companionSocialTab(__hordeExtractValue_______) { companionSocialTab = __hordeExtractValue_______; },
        get companionVideoAssetUrl() { return companionVideoAssetUrl; },
        get companionVideoInputs() { return companionVideoInputs; },
        get companionVideoObjectUrls() { return companionVideoObjectUrls; },
        get companionVideoPrompt() { return companionVideoPrompt; },
        get companionVideoReference() { return companionVideoReference; },
        get companionVideoReferencePlan() { return companionVideoReferencePlan; },
        get completeCompanionVideoJob() { return completeCompanionVideoJob; },
        get completeCompanionVideoJobFromResponse() { return completeCompanionVideoJobFromResponse; },
        get escapeHTML() { return escapeHTML; },
        get fetchVideoModels() { return fetchVideoModels; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get HordeDB() { return HordeDB; },
        get hotapiVideoCapabilities() { return hotapiVideoCapabilities; },
        get mcpBridgeBase() { return mcpBridgeBase; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get normalizeCompanionVideoJob() { return normalizeCompanionVideoJob; },
        get normalizedVideoProviderId() { return normalizedVideoProviderId; },
        get normalizeGeneratedImageSource() { return normalizeGeneratedImageSource; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get persistCompanionVideoAsset() { return persistCompanionVideoAsset; },
        get persistCompanionVideoBlob() { return persistCompanionVideoBlob; },
        get persistVh2ClipReceipt() { return persistVh2ClipReceipt; },
        get pollCompanionFalVideoJob() { return pollCompanionFalVideoJob; },
        get pollCompanionVideoJob() { return pollCompanionVideoJob; },
        get renderCompanionSocialPanel() { return renderCompanionSocialPanel; },
        get runCompanionVideoJob() { return runCompanionVideoJob; },
        get saveState() { return saveState; },
        get showCompanionClipRequestModal() { return showCompanionClipRequestModal; },
        get showToast() { return showToast; },
        get state() { return state; },
        get submitCompanionVideoJob() { return submitCompanionVideoJob; },
        get VIDEO_MODEL_FALLBACKS() { return VIDEO_MODEL_FALLBACKS; },
        get videoOutputFromPayload() { return videoOutputFromPayload; },
        get videoProviderApiBase() { return videoProviderApiBase; },
        get videoProviderApiKey() { return videoProviderApiKey; },
        get videoProviderDisplayName() { return videoProviderDisplayName; },
        get videoProviderHasCredentials() { return videoProviderHasCredentials; },
        get videoProviderHeaders() { return videoProviderHeaders; },
    });
    return getHordeCompanionVideoInstanceCache;
}

let getHordeCompanionTransferInstanceCache;

function getHordeCompanionTransferInstance() {
    if (!getHordeCompanionTransferInstanceCache) getHordeCompanionTransferInstanceCache = HordeCompanionTransfer.create({
        get applyCompanionRuntime() { return applyCompanionRuntime; },
        get buildCompanionArchivePayload() { return buildCompanionArchivePayload; },
        get captureCompanionRuntime() { return captureCompanionRuntime; },
        get closeCompanionExportModal() { return closeCompanionExportModal; },
        get companionArchiveFileName() { return companionArchiveFileName; },
        get companionExportTargetId() { return companionExportTargetId; },
        set companionExportTargetId(__hordeExtractValue__________) { companionExportTargetId = __hordeExtractValue__________; },
        get deleteCompanion() { return deleteCompanion; },
        get freshCompanionId() { return freshCompanionId; },
        get freshCompanionRuntime() { return freshCompanionRuntime; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get HordeDB() { return HordeDB; },
        get humanArchiveFingerprint() { return humanArchiveFingerprint; },
        get hydrateCompanionArchiveMedia() { return hydrateCompanionArchiveMedia; },
        get importCompanionArchiveData() { return importCompanionArchiveData; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get normalizeCompanion() { return normalizeCompanion; },
        get normalizeCompanionTimeline() { return normalizeCompanionTimeline; },
        get openCompanionStudio() { return openCompanionStudio; },
        get renderCompanionsGrid() { return renderCompanionsGrid; },
        get requireArray() { return requireArray; },
        get requirePlainObject() { return requirePlainObject; },
        get requireSafeId() { return requireSafeId; },
        get requireString() { return requireString; },
        get restoreCompanionArchive() { return restoreCompanionArchive; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get state() { return state; },
        get switchView() { return switchView; },
        get validateCompanionArchiveData() { return validateCompanionArchiveData; },
        get validateCompanionData() { return validateCompanionData; },
        get validateCompanionTimelineStoreData() { return validateCompanionTimelineStoreData; },
    });
    return getHordeCompanionTransferInstanceCache;
}

let getHordeCompanionStorageInstanceCache;

function getHordeCompanionStorageInstance() {
    if (!getHordeCompanionStorageInstanceCache) getHordeCompanionStorageInstanceCache = HordeCompanionStorage.create({
        get applyCompanionRuntime() { return applyCompanionRuntime; },
        get captureCompanionRuntime() { return captureCompanionRuntime; },
        get companionAgencyInFlight() { return companionAgencyInFlight; },
        get companionReplyInFlight() { return companionReplyInFlight; },
        get companionTimelineBusy() { return companionTimelineBusy; },
        get ensureCompanionTimelineStore() { return ensureCompanionTimelineStore; },
        get freshCompanionId() { return freshCompanionId; },
        get freshCompanionRuntime() { return freshCompanionRuntime; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get HordeDB() { return HordeDB; },
        get materializeCompanionStartingSocialPosts() { return materializeCompanionStartingSocialPosts; },
        get materializeCompanionStartingVideoClip() { return materializeCompanionStartingVideoClip; },
        get normalizeCompanion() { return normalizeCompanion; },
        get normalizeCompanionChatExperience() { return normalizeCompanionChatExperience; },
        get normalizeCompanionMessage() { return normalizeCompanionMessage; },
        get normalizeCompanionMindRuntime() { return normalizeCompanionMindRuntime; },
        get normalizeCompanionRuntime() { return normalizeCompanionRuntime; },
        get normalizeCompanionSilenceState() { return normalizeCompanionSilenceState; },
        get normalizeCompanionSocialPost() { return normalizeCompanionSocialPost; },
        get normalizeCompanionTimeline() { return normalizeCompanionTimeline; },
        get normalizeCompanionVideoJob() { return normalizeCompanionVideoJob; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get repairCompanionMessageIds() { return repairCompanionMessageIds; },
        get repairCompanionProtocolLeaks() { return repairCompanionProtocolLeaks; },
        get requireArray() { return requireArray; },
        get requirePlainObject() { return requirePlainObject; },
        get requireString() { return requireString; },
        get safeJsonClone() { return safeJsonClone; },
        get saveStateInFlight() { return saveStateInFlight; },
        get saveVirtualHumansState() { return saveVirtualHumansState; },
        get showToast() { return showToast; },
        get state() { return state; },
        get virtualHumanSaveInFlight() { return virtualHumanSaveInFlight; },
        set virtualHumanSaveInFlight(__hordeExtractValue___________) { virtualHumanSaveInFlight = __hordeExtractValue___________; },
        get virtualHumanSaveScope() { return virtualHumanSaveScope; },
        set virtualHumanSaveScope(__hordeExtractValue___________) { virtualHumanSaveScope = __hordeExtractValue___________; },
    });
    return getHordeCompanionStorageInstanceCache;
}

let getHordeCompanionImageProviderInstanceCache;

function getHordeCompanionImageProviderInstance() {
    if (!getHordeCompanionImageProviderInstanceCache) getHordeCompanionImageProviderInstanceCache = HordeCompanionImageProvider.create({
        get COMPANION_IMAGE_MODEL_FALLBACK() { return COMPANION_IMAGE_MODEL_FALLBACK; },
        get COMPANION_IMAGE_MODEL_FALLBACKS() { return COMPANION_IMAGE_MODEL_FALLBACKS; },
        get COMPANION_IMAGE_PARAMETER_DEFS() { return COMPANION_IMAGE_PARAMETER_DEFS; },
        get companionImageEndpointCache() { return companionImageEndpointCache; },
        get companionImageModelCatalog() { return companionImageModelCatalog; },
        get companionOutputModelCache() { return companionOutputModelCache; },
        get enrichGptProtoImageModel() { return enrichGptProtoImageModel; },
        get enrichNanoGPTImageModel() { return enrichNanoGPTImageModel; },
        get FAL_IMAGE_MODELS() { return FAL_IMAGE_MODELS; },
        get GPTPROTO_IMAGE_MODELS() { return GPTPROTO_IMAGE_MODELS; },
        get imageCapabilityMap() { return imageCapabilityMap; },
        get imageParameterValueForDescriptor() { return imageParameterValueForDescriptor; },
        get isImageCapableModel() { return isImageCapableModel; },
        get modelSupportsImageReferences() { return modelSupportsImageReferences; },
        get normalizeCompanionImageParameters() { return normalizeCompanionImageParameters; },
        get normalizeCompanionImageProviderOptions() { return normalizeCompanionImageProviderOptions; },
        get normalizeCompanionImageProviderOptionValue() { return normalizeCompanionImageProviderOptionValue; },
        get normalizedProviderId() { return normalizedProviderId; },
        get normalizeProviderCatalogModel() { return normalizeProviderCatalogModel; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get safeJsonClone() { return safeJsonClone; },
        get state() { return state; },
    });
    return getHordeCompanionImageProviderInstanceCache;
}

let getHordeCompanionPhotoServiceInstanceCache;

function getHordeCompanionPhotoServiceInstance() {
    if (!getHordeCompanionPhotoServiceInstanceCache) getHordeCompanionPhotoServiceInstanceCache = HordeCompanionPhotoService.create({
        get activeComfyWorkflowProfile() { return activeComfyWorkflowProfile; },
        get applyCompanionImageParameters() { return applyCompanionImageParameters; },
        get buildCompanionImageRequest() { return buildCompanionImageRequest; },
        get buildCompanionPhotoPrompt() { return buildCompanionPhotoPrompt; },
        get chooseCompanionImageEndpoint() { return chooseCompanionImageEndpoint; },
        get COMPANION_MCP_PROMPT_KEYS() { return COMPANION_MCP_PROMPT_KEYS; },
        get COMPANION_MCP_REFERENCE_KEYS() { return COMPANION_MCP_REFERENCE_KEYS; },
        get COMPANION_PHOTO_CAPTURE_TYPES() { return COMPANION_PHOTO_CAPTURE_TYPES; },
        get COMPANION_PHOTO_STYLES() { return COMPANION_PHOTO_STYLES; },
        get companionComfyReferencePlan() { return companionComfyReferencePlan; },
        get companionImageCapabilities() { return companionImageCapabilities; },
        get companionImageErrorMessage() { return companionImageErrorMessage; },
        get companionImageModelCatalog() { return companionImageModelCatalog; },
        set companionImageModelCatalog(__hordeExtractValue___________________) { companionImageModelCatalog = __hordeExtractValue___________________; },
        get companionImageModelFallback() { return companionImageModelFallback; },
        get companionImageModelInfo() { return companionImageModelInfo; },
        get companionImageProviderId() { return companionImageProviderId; },
        get companionMcpDiscoverModels() { return companionMcpDiscoverModels; },
        get companionMcpGenerationArguments() { return companionMcpGenerationArguments; },
        get companionMcpImageTools() { return companionMcpImageTools; },
        get companionMcpReferenceValue() { return companionMcpReferenceValue; },
        get companionMcpSchema() { return companionMcpSchema; },
        get companionMcpTool() { return companionMcpTool; },
        get companionMcpToolCatalog() { return companionMcpToolCatalog; },
        get companionPhotoCapturePlan() { return companionPhotoCapturePlan; },
        get companionPhotoInFlight() { return companionPhotoInFlight; },
        get companionPhotoLocationReference() { return companionPhotoLocationReference; },
        get companionPhotoPrevious() { return companionPhotoPrevious; },
        get companionPhotoQueues() { return companionPhotoQueues; },
        get companionPhotoReferenceGuide() { return companionPhotoReferenceGuide; },
        get companionPhotoReferences() { return companionPhotoReferences; },
        get companionPhotoReferenceSources() { return companionPhotoReferenceSources; },
        get companionPhotoSnapshot() { return companionPhotoSnapshot; },
        get companionSocialPhotoInFlight() { return companionSocialPhotoInFlight; },
        get companionWeatherLabel() { return companionWeatherLabel; },
        get generateCompanionLocalPhoto() { return generateCompanionLocalPhoto; },
        get generateCompanionMcpPhoto() { return generateCompanionMcpPhoto; },
        get generateCompanionPhoto() { return generateCompanionPhoto; },
        get getCompanionImageEndpoints() { return getCompanionImageEndpoints; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get getCompanionThread() { return getCompanionThread; },
        get gptProtoImageEndpoint() { return gptProtoImageEndpoint; },
        get gptProtoImageFromResponse() { return gptProtoImageFromResponse; },
        get gptProtoImageReferenceProfile() { return gptProtoImageReferenceProfile; },
        get HORDE_MCP_PROVIDERS() { return HORDE_MCP_PROVIDERS; },
        get humanizeApiError() { return humanizeApiError; },
        get isCompanionReferencePrivacyError() { return isCompanionReferencePrivacyError; },
        get loadGeneratedImage() { return loadGeneratedImage; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get nanoGPTImageReferenceMode() { return nanoGPTImageReferenceMode; },
        get normalizeCompanionImageParameters() { return normalizeCompanionImageParameters; },
        get normalizeCompanionPhotoCapturePolicy() { return normalizeCompanionPhotoCapturePolicy; },
        get normalizeCompanionPhotoStyle() { return normalizeCompanionPhotoStyle; },
        get normalizedProviderId() { return normalizedProviderId; },
        get normalizeGeneratedImageSource() { return normalizeGeneratedImageSource; },
        get performCompanionPendingPhoto() { return performCompanionPendingPhoto; },
        get pollGptProtoImagePrediction() { return pollGptProtoImagePrediction; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerDisplayName() { return providerDisplayName; },
        get providerHasCredentials() { return providerHasCredentials; },
        get rankCompanionImageModels() { return rankCompanionImageModels; },
        get renderCompanionSocialPanel() { return renderCompanionSocialPanel; },
        get renderCompanionThread() { return renderCompanionThread; },
        get requestCompanionPhoto() { return requestCompanionPhoto; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get stabilizeGeneratedImageSource() { return stabilizeGeneratedImageSource; },
        get state() { return state; },
    });
    return getHordeCompanionPhotoServiceInstanceCache;
}

let getHordeCompanionStudioInstanceCache;

function getHordeCompanionStudioInstance() {
    if (!getHordeCompanionStudioInstanceCache) getHordeCompanionStudioInstanceCache = HordeCompanionStudio.create({
        get activateCompanionStudioTab() { return activateCompanionStudioTab; },
        get commitCompanionStudioForm() { return commitCompanionStudioForm; },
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
        get companionBodyCategoryLabel() { return companionBodyCategoryLabel; },
        get companionDynamicsDescription() { return companionDynamicsDescription; },
        get companionImageProviderId() { return companionImageProviderId; },
        get companionMindCategoryLabel() { return companionMindCategoryLabel; },
        get companionMoodDescription() { return companionMoodDescription; },
        get companionRelationshipDescription() { return companionRelationshipDescription; },
        get companionTTSModelFallback() { return companionTTSModelFallback; },
        get escapeHTML() { return escapeHTML; },
        get fetchVideoModels() { return fetchVideoModels; },
        get generateCompanionPhoto() { return generateCompanionPhoto; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get getCompanionThread() { return getCompanionThread; },
        get HORDE_MCP_PROVIDERS() { return HORDE_MCP_PROVIDERS; },
        get hotapiVideoCapabilities() { return hotapiVideoCapabilities; },
        get loadGeneratedImage() { return loadGeneratedImage; },
        get normalizeCompanionPhotoCapturePolicy() { return normalizeCompanionPhotoCapturePolicy; },
        get normalizeCompanionPhotoStyle() { return normalizeCompanionPhotoStyle; },
        get normalizedVideoProviderId() { return normalizedVideoProviderId; },
        get normalizeUploadedImage() { return normalizeUploadedImage; },
        get populateCompanionImageModelPicker() { return populateCompanionImageModelPicker; },
        get populateCompanionMcpTools() { return populateCompanionMcpTools; },
        get populateCompanionTextModelPicker() { return populateCompanionTextModelPicker; },
        get populateCompanionTTSModelPicker() { return populateCompanionTTSModelPicker; },
        get providerDisplayName() { return providerDisplayName; },
        get renderActiveCompanionStudioTab() { return renderActiveCompanionStudioTab; },
        get renderCompanionCognitionStudio() { return renderCompanionCognitionStudio; },
        get renderCompanionEmbodimentStudio() { return renderCompanionEmbodimentStudio; },
        get renderCompanionLifeActions() { return renderCompanionLifeActions; },
        get renderCompanionLifeOverview() { return renderCompanionLifeOverview; },
        get renderCompanionMemoriesList() { return renderCompanionMemoriesList; },
        get renderCompanionMindStudio() { return renderCompanionMindStudio; },
        get renderCompanionModelConfiguration() { return renderCompanionModelConfiguration; },
        get renderCompanionPhotoLocations() { return renderCompanionPhotoLocations; },
        get renderCompanionSocialStudio() { return renderCompanionSocialStudio; },
        get renderCompanionStarterClips() { return renderCompanionStarterClips; },
        get renderCompanionStudioForm() { return renderCompanionStudioForm; },
        get renderCompanionVideoStudio() { return renderCompanionVideoStudio; },
        get renderCompanionVoiceBuilder() { return renderCompanionVoiceBuilder; },
        get renderCompanionWorldSystems() { return renderCompanionWorldSystems; },
        get saveCompanionTemplatesState() { return saveCompanionTemplatesState; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get state() { return state; },
        get updateCompanionImageSourceUI() { return updateCompanionImageSourceUI; },
        get updateCompanionLibidoControls() { return updateCompanionLibidoControls; },
        get updateCompanionLifeBuilderModelStatus() { return updateCompanionLifeBuilderModelStatus; },
        get updateCompanionPhotoCaptureDescription() { return updateCompanionPhotoCaptureDescription; },
        get updateCompanionPhotoStyleDescription() { return updateCompanionPhotoStyleDescription; },
        get updateCompanionTimezoneFieldStatus() { return updateCompanionTimezoneFieldStatus; },
        get updateTTSControlsVisibility() { return updateTTSControlsVisibility; },
        get upsertCompanionMemory() { return upsertCompanionMemory; },
        get videoProviderDisplayName() { return videoProviderDisplayName; },
        get videoProviderHasCredentials() { return videoProviderHasCredentials; },
    });
    return getHordeCompanionStudioInstanceCache;
}

let getHordeCompanionModelSettingsInstanceCache;

function getHordeCompanionModelSettingsInstance() {
    if (!getHordeCompanionModelSettingsInstanceCache) getHordeCompanionModelSettingsInstanceCache = HordeCompanionModelSettings.create({
        get activeComfyWorkflowProfile() { return activeComfyWorkflowProfile; },
        get buildCompanionImageRequest() { return buildCompanionImageRequest; },
        get buildCompanionTTSRequest() { return buildCompanionTTSRequest; },
        get chooseCompanionImageEndpoint() { return chooseCompanionImageEndpoint; },
        get COMPANION_IMAGE_PARAMETER_DEFS() { return COMPANION_IMAGE_PARAMETER_DEFS; },
        get COMPANION_MCP_PROMPT_KEYS() { return COMPANION_MCP_PROMPT_KEYS; },
        get COMPANION_MCP_REFERENCE_KEYS() { return COMPANION_MCP_REFERENCE_KEYS; },
        get COMPANION_MODEL_PRESETS() { return COMPANION_MODEL_PRESETS; },
        get COMPANION_PARAMETER_FIELDS() { return COMPANION_PARAMETER_FIELDS; },
        get COMPANION_TTS_MODEL_FALLBACK() { return COMPANION_TTS_MODEL_FALLBACK; },
        get COMPANION_TTS_MODEL_FALLBACKS() { return COMPANION_TTS_MODEL_FALLBACKS; },
        get COMPANION_TTS_PROVIDER_OPTION_DEFS() { return COMPANION_TTS_PROVIDER_OPTION_DEFS; },
        get companionAllParamsUnlocked() { return companionAllParamsUnlocked; },
        get companionCapabilityRefreshes() { return companionCapabilityRefreshes; },
        get companionImageCapabilities() { return companionImageCapabilities; },
        get companionImageCapabilityRenderId() { return companionImageCapabilityRenderId; },
        set companionImageCapabilityRenderId(__hordeExtractValue_____________________) { companionImageCapabilityRenderId = __hordeExtractValue_____________________; },
        get companionImageEndpointPrice() { return companionImageEndpointPrice; },
        get companionImageModelCatalog() { return companionImageModelCatalog; },
        set companionImageModelCatalog(__hordeExtractValue_____________________) { companionImageModelCatalog = __hordeExtractValue_____________________; },
        get companionImageModelFallback() { return companionImageModelFallback; },
        get companionImageModelInfo() { return companionImageModelInfo; },
        get companionImageParameterControlHTML() { return companionImageParameterControlHTML; },
        get companionImageProviderId() { return companionImageProviderId; },
        get companionMagnificModels() { return companionMagnificModels; },
        get companionMcpArgumentValue() { return companionMcpArgumentValue; },
        get companionMcpDiscoverModels() { return companionMcpDiscoverModels; },
        get companionMcpImageTools() { return companionMcpImageTools; },
        get companionMcpImageToolScore() { return companionMcpImageToolScore; },
        get companionMcpResultData() { return companionMcpResultData; },
        get companionMcpSchema() { return companionMcpSchema; },
        get companionMcpTool() { return companionMcpTool; },
        get companionMcpToolCatalog() { return companionMcpToolCatalog; },
        get companionModelSupportsReasoning() { return companionModelSupportsReasoning; },
        get companionTextModelCatalog() { return companionTextModelCatalog; },
        set companionTextModelCatalog(__hordeExtractValue_____________________) { companionTextModelCatalog = __hordeExtractValue_____________________; },
        set companionTextModelCatalogProvider(value) { companionTextModelCatalogProvider = value; },
        get companionTextModelPriceLabel() { return companionTextModelPriceLabel; },
        get companionTextProviderId() { return companionTextProviderId; },
        get companionTTSCapabilities() { return companionTTSCapabilities; },
        get companionTTSModelCatalog() { return companionTTSModelCatalog; },
        set companionTTSModelCatalog(__hordeExtractValue_____________________) { companionTTSModelCatalog = __hordeExtractValue_____________________; },
        get companionTTSModelFallback() { return companionTTSModelFallback; },
        get escapeHTML() { return escapeHTML; },
        get fallbackTTSVoicesForModel() { return fallbackTTSVoicesForModel; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get getCompanionImageEndpoints() { return getCompanionImageEndpoints; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get getLocalTTSModels() { return getLocalTTSModels; },
        get GPTPROTO_TTS_MODEL_FALLBACK() { return GPTPROTO_TTS_MODEL_FALLBACK; },
        get HORDE_MCP_PROVIDERS() { return HORDE_MCP_PROVIDERS; },
        get imageParameterValueForDescriptor() { return imageParameterValueForDescriptor; },
        get isCompanionTextCapableModel() { return isCompanionTextCapableModel; },
        get isGPTProtoProvider() { return isGPTProtoProvider; },
        get isNanoGPTProvider() { return isNanoGPTProvider; },
        get isTTSCapableModel() { return isTTSCapableModel; },
        get LOCAL_TTS_MODEL_FALLBACK() { return LOCAL_TTS_MODEL_FALLBACK; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get modelOutputModalities() { return modelOutputModalities; },
        get NANOGPT_TTS_MODEL_FALLBACK() { return NANOGPT_TTS_MODEL_FALLBACK; },
        get normalizeCompanionImageProviderOptionValue() { return normalizeCompanionImageProviderOptionValue; },
        get normalizeCompanionTTSProviderOptions() { return normalizeCompanionTTSProviderOptions; },
        get normalizeTTSVoiceOptions() { return normalizeTTSVoiceOptions; },
        get parseCompanionProviderOption() { return parseCompanionProviderOption; },
        get populateCompanionTTSVoicePicker() { return populateCompanionTTSVoicePicker; },
        get providerDisplayName() { return providerDisplayName; },
        get rankCompanionImageModels() { return rankCompanionImageModels; },
        get rankCompanionObserverModels() { return rankCompanionObserverModels; },
        get rankCompanionTextModels() { return rankCompanionTextModels; },
        get rankCompanionTTSModels() { return rankCompanionTTSModels; },
        get renderCompanionImageCapabilities() { return renderCompanionImageCapabilities; },
        get renderCompanionMcpToolResults() { return renderCompanionMcpToolResults; },
        get renderCompanionMcpToolSchema() { return renderCompanionMcpToolSchema; },
        get renderCompanionModelConfiguration() { return renderCompanionModelConfiguration; },
        get renderCompanionTextModelResults() { return renderCompanionTextModelResults; },
        get renderCompanionTTSAudioControls() { return renderCompanionTTSAudioControls; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get state() { return state; },
        get updateCompanionContextControl() { return updateCompanionContextControl; },
        get updateCompanionImageRequestPreview() { return updateCompanionImageRequestPreview; },
        get updateCompanionInputCapabilityControls() { return updateCompanionInputCapabilityControls; },
        get updateCompanionMcpRequestPreview() { return updateCompanionMcpRequestPreview; },
        get updateCompanionObserverModelOptions() { return updateCompanionObserverModelOptions; },
        get updateCompanionTextModelPresentation() { return updateCompanionTextModelPresentation; },
        get updateCompanionTextModelStatus() { return updateCompanionTextModelStatus; },
        get updateCompanionTTSRequestPreview() { return updateCompanionTTSRequestPreview; },
    });
    return getHordeCompanionModelSettingsInstanceCache;
}

let getHordeCompanionAudioInstanceCache;

function getHordeCompanionAudioInstance() {
    if (!getHordeCompanionAudioInstanceCache) getHordeCompanionAudioInstanceCache = HordeCompanionAudio.create({
        get cloudProviderName() { return cloudProviderName; },
        get companionActiveAudio() { return companionActiveAudio; },
        set companionActiveAudio(__hordeExtractValue______________________) { companionActiveAudio = __hordeExtractValue______________________; },
        get companionTTSModelFallback() { return companionTTSModelFallback; },
        get generateOpenRouterSpeech() { return generateOpenRouterSpeech; },
        get hasApiCredentials() { return hasApiCredentials; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get speakBrowserLine() { return speakBrowserLine; },
        get speakCompanionLine() { return speakCompanionLine; },
        get state() { return state; },
    });
    return getHordeCompanionAudioInstanceCache;
}

let getHordeCompanionCallsInstanceCache;

function getHordeCompanionCallsInstance() {
    if (!getHordeCompanionCallsInstanceCache) getHordeCompanionCallsInstanceCache = HordeCompanionCalls.create({
        callVoice: HordeCallVoice.create({
            get state() { return state; },
            get getCompanion() { return getCompanion; },
            get showToast() { return showToast; }
        }),
        get _activeCallUtterance() { return _activeCallUtterance; },
        set _activeCallUtterance(__hordeExtractValue_______________________) { _activeCallUtterance = __hordeExtractValue_______________________; },
        get activeCompanionCall() { return activeCompanionCall; },
        set activeCompanionCall(__hordeExtractValue_______________________) { activeCompanionCall = __hordeExtractValue_______________________; },
        get appendCompanionCallLine() { return appendCompanionCallLine; },
        get applyCompanionGenerationConfig() { return applyCompanionGenerationConfig; },
        get buildCompanionSystemPrompt() { return buildCompanionSystemPrompt; },
        get captureCompanionRuntime() { return captureCompanionRuntime; },
        get COMPANION_STATE_TOOL() { return COMPANION_STATE_TOOL; },
        get COMPANION_TURN_COMMIT_TOOL() { return COMPANION_TURN_COMMIT_TOOL; },
        get companionActiveAudio() { return companionActiveAudio; },
        set companionActiveAudio(__hordeExtractValue_______________________) { companionActiveAudio = __hordeExtractValue_______________________; },
        get companionAvatarStyle() { return companionAvatarStyle; },
        get companionCallPlan() { return companionCallPlan; },
        get companionCallTimer() { return companionCallTimer; },
        set companionCallTimer(__hordeExtractValue_______________________) { companionCallTimer = __hordeExtractValue_______________________; },
        get companionChatExperience() { return companionChatExperience; },
        get companionInitials() { return companionInitials; },
        get companionTextProviderId() { return companionTextProviderId; },
        get consolidateCompanionMemory() { return consolidateCompanionMemory; },
        get endCompanionCall() { return endCompanionCall; },
        get escapeHTML() { return escapeHTML; },
        get extractCompanionEmbeddedToolCalls() { return extractCompanionEmbeddedToolCalls; },
        get extractCompanionToolCalls() { return extractCompanionToolCalls; },
        get fetchCompanionLiveCallReply() { return fetchCompanionLiveCallReply; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get getCompanionThread() { return getCompanionThread; },
        get normalizeCompanionChatExperience() { return normalizeCompanionChatExperience; },
        get normalizeCompanionMessage() { return normalizeCompanionMessage; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerDisplayName() { return providerDisplayName; },
        get providerHasCredentials() { return providerHasCredentials; },
        get renderCompanionThread() { return renderCompanionThread; },
        get requestCompanionCallTurn() { return requestCompanionCallTurn; },
        get sanitizeCompanionTextReply() { return sanitizeCompanionTextReply; },
        get sanitizeMessagesForProvider() { return sanitizeMessagesForProvider; },
        get saveState() { return saveState; },
        get setCompanionCallControls() { return setCompanionCallControls; },
        get showToast() { return showToast; },
        get speakCompanionLine() { return speakCompanionLine; },
        get startCompanionCall() { return startCompanionCall; },
        get state() { return state; },
        get updateCompanionCallStatus() { return updateCompanionCallStatus; },
    });
    return getHordeCompanionCallsInstanceCache;
}

let getHordeCompanionLibraryInstanceCache;

function getHordeCompanionLibraryInstance() {
    if (!getHordeCompanionLibraryInstanceCache) getHordeCompanionLibraryInstanceCache = HordeCompanionLibrary.create({
        get activateCompanionStudioTab() { return activateCompanionStudioTab; },
        get bindCompanionDiscoveryClipViewer() { return bindCompanionDiscoveryClipViewer; },
        get closeCompanionDiscoveryClips() { return closeCompanionDiscoveryClips; },
        get companionAvatarStyle() { return companionAvatarStyle; },
        get companionClipCountLabel() { return companionClipCountLabel; },
        get companionEffectiveLifeBuilderModel() { return companionEffectiveLifeBuilderModel; },
        get companionGeocodingUrl() { return companionGeocodingUrl; },
        get companionInitials() { return companionInitials; },
        get companionLocationOptions() { return companionLocationOptions; },
        get companionReadinessIssues() { return companionReadinessIssues; },
        get companionTextModelCatalog() { return companionTextModelCatalog; },
        set companionTextModelCatalog(__hordeExtractValue________________________) { companionTextModelCatalog = __hordeExtractValue________________________; },
        get companionTextModelCatalogProvider() { return companionTextModelCatalogProvider; },
        set companionTextModelCatalogProvider(__hordeExtractValue________________________) { companionTextModelCatalogProvider = __hordeExtractValue________________________; },
        get companionTextProviderId() { return companionTextProviderId; },
        get companionTimeZoneOptions() { return companionTimeZoneOptions; },
        get companionUnansweredState() { return companionUnansweredState; },
        get companionVideoJobSource() { return companionVideoJobSource; },
        get cssUrl() { return cssUrl; },
        get deleteCompanion() { return deleteCompanion; },
        get escapeHTML() { return escapeHTML; },
        get exportCompanionArchive() { return exportCompanionArchive; },
        get formatCompanionUtcOffset() { return formatCompanionUtcOffset; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get getCompanionThread() { return getCompanionThread; },
        get isValidCompanionTimeZone() { return isValidCompanionTimeZone; },
        get openCompanionStudio() { return openCompanionStudio; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get rankCompanionTextModels() { return rankCompanionTextModels; },
        get recordCompanionSocialInteraction() { return recordCompanionSocialInteraction; },
        get renderCompanionDiscoveryClips() { return renderCompanionDiscoveryClips; },
        get renderCompanionSearchResults() { return renderCompanionSearchResults; },
        get renderCompanionsGrid() { return renderCompanionsGrid; },
        get saveState() { return saveState; },
        get saveVirtualHumansState() { return saveVirtualHumansState; },
        get searchCompanionRealLocations() { return searchCompanionRealLocations; },
        get setCompanionSearchOpen() { return setCompanionSearchOpen; },
        get showToast() { return showToast; },
        get shuffledCompanionClips() { return shuffledCompanionClips; },
        get state() { return state; },
        get switchView() { return switchView; },
        get updateCompanionLifeBuilderModelStatus() { return updateCompanionLifeBuilderModelStatus; },
        get updateCompanionTimezoneFieldStatus() { return updateCompanionTimezoneFieldStatus; },
    });
    return getHordeCompanionLibraryInstanceCache;
}

let getHordeCompanionBuilderInstanceCache;

function getHordeCompanionBuilderInstance() {
    if (!getHordeCompanionBuilderInstanceCache) getHordeCompanionBuilderInstanceCache = HordeCompanionBuilder.create({
        get buildCompanionFromNotes() { return buildCompanionFromNotes; },
        get COMPANION_BODY() { return COMPANION_BODY; },
        get COMPANION_BUILDER_FIELDS() { return COMPANION_BUILDER_FIELDS; },
        get COMPANION_MIND() { return COMPANION_MIND; },
        get companionBalancedJSONObjectBlocks() { return companionBalancedJSONObjectBlocks; },
        get companionBuilderSystemPrompt() { return companionBuilderSystemPrompt; },
        get companionEffectiveLifeBuilderModel() { return companionEffectiveLifeBuilderModel; },
        get companionFocusedLifePrompt() { return companionFocusedLifePrompt; },
        get companionLifeBuilderSystemPrompt() { return companionLifeBuilderSystemPrompt; },
        get companionLifePolicyProblem() { return companionLifePolicyProblem; },
        get companionLifeSectionNeedsGeneration() { return companionLifeSectionNeedsGeneration; },
        get companionTextProviderId() { return companionTextProviderId; },
        get companionWholeLifeMissing() { return companionWholeLifeMissing; },
        get completeCompanionLifeDraftSections() { return completeCompanionLifeDraftSections; },
        get DEFAULT_DRAFT_COMPLETION_SECTIONS() { return DEFAULT_DRAFT_COMPLETION_SECTIONS; },
        get dirtyJSONRepair() { return dirtyJSONRepair; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanionThread() { return getCompanionThread; },
        get getLifeCompletionSections() { return getLifeCompletionSections; },
        get humanizeApiError() { return humanizeApiError; },
        get normalizeCompanion() { return normalizeCompanion; },
        get openRouterModels() { return openRouterModels; },
        get parseCompanionBuilderObject() { return parseCompanionBuilderObject; },
        get parseCompanionLifeJSONCandidate() { return parseCompanionLifeJSONCandidate; },
        get parseCompanionLifeResponsePayload() { return parseCompanionLifeResponsePayload; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerDisplayName() { return providerDisplayName; },
        get providerHasCredentials() { return providerHasCredentials; },
        get safeJsonClone() { return safeJsonClone; },
        get sanitizeLifeDraftForPrompt() { return sanitizeLifeDraftForPrompt; },
        get state() { return state; },
        get unwrapCompanionLifeObject() { return unwrapCompanionLifeObject; },
        get VH_DRAFT_COMPLETION_SECTIONS() { return VH_DRAFT_COMPLETION_SECTIONS; },
    });
    return getHordeCompanionBuilderInstanceCache;
}

let getHordeCompanionStudioControllerInstanceCache;

function getHordeCompanionStudioControllerInstance() {
    if (!getHordeCompanionStudioControllerInstanceCache) getHordeCompanionStudioControllerInstanceCache = HordeCompanionStudioController.create({
        get activateCompanionStudioTab() { return activateCompanionStudioTab; },
        get addCompanionStartingSocialPost() { return addCompanionStartingSocialPost; },
        get applyBuiltCompanionLife() { return applyBuiltCompanionLife; },
        get applyCompanionModelPreset() { return applyCompanionModelPreset; },
        get closeCompanionDiscoveryClips() { return closeCompanionDiscoveryClips; },
        get closeCompanionExportModal() { return closeCompanionExportModal; },
        get commitCompanionStudioForm() { return commitCompanionStudioForm; },
        get COMPANION_ALCOHOL_PATTERNS() { return COMPANION_ALCOHOL_PATTERNS; },
        get COMPANION_CONFLICT_RECOVERY() { return COMPANION_CONFLICT_RECOVERY; },
        get COMPANION_DESIRE_PATTERNS() { return COMPANION_DESIRE_PATTERNS; },
        get COMPANION_EMOTION_EXPRESSION() { return COMPANION_EMOTION_EXPRESSION; },
        get COMPANION_EMOTIONAL_GRANULARITY() { return COMPANION_EMOTIONAL_GRANULARITY; },
        get COMPANION_LIBIDO_BASELINES() { return COMPANION_LIBIDO_BASELINES; },
        get COMPANION_PARAMETER_FIELDS() { return COMPANION_PARAMETER_FIELDS; },
        get COMPANION_REACTION_TIMING() { return COMPANION_REACTION_TIMING; },
        get COMPANION_REGULATION_PROFILES() { return COMPANION_REGULATION_PROFILES; },
        get COMPANION_RUMINATION_STYLES() { return COMPANION_RUMINATION_STYLES; },
        get COMPANION_SEXUAL_CONFIDENCE() { return COMPANION_SEXUAL_CONFIDENCE; },
        get COMPANION_SEXUAL_RISK() { return COMPANION_SEXUAL_RISK; },
        get companionAllParamsUnlocked() { return companionAllParamsUnlocked; },
        set companionAllParamsUnlocked(__hordeExtractValue__________________________) { companionAllParamsUnlocked = __hordeExtractValue__________________________; },
        get companionImageModelFallback() { return companionImageModelFallback; },
        get companionImageProviderId() { return companionImageProviderId; },
        get companionNextSocialPostAt() { return companionNextSocialPostAt; },
        get companionPhotoCapturePlan() { return companionPhotoCapturePlan; },
        get companionReadinessIssues() { return companionReadinessIssues; },
        get companionRelationshipDescription() { return companionRelationshipDescription; },
        get companionTextModelCatalog() { return companionTextModelCatalog; },
        get companionTTSModelFallback() { return companionTTSModelFallback; },
        get createCompanion() { return createCompanion; },
        get deleteCompanion() { return deleteCompanion; },
        get downloadCompanionArchive() { return downloadCompanionArchive; },
        get escapeHTML() { return escapeHTML; },
        get exportCompanionArchive() { return exportCompanionArchive; },
        get generateCompanionPhoto() { return generateCompanionPhoto; },
        get generateCompanionStartingSocialPosts() { return generateCompanionStartingSocialPosts; },
        get getCompanion() { return getCompanion; },
        get getCompanionThread() { return getCompanionThread; },
        get HORDE_MCP_PROVIDERS() { return HORDE_MCP_PROVIDERS; },
        get importCompanionArchiveFile() { return importCompanionArchiveFile; },
        get loadGeneratedImage() { return loadGeneratedImage; },
        get materializeCompanionStartingSocialPosts() { return materializeCompanionStartingSocialPosts; },
        get normalizeCompanionPhotoCapturePolicy() { return normalizeCompanionPhotoCapturePolicy; },
        get normalizeCompanionPhotoStyle() { return normalizeCompanionPhotoStyle; },
        get normalizeUploadedImage() { return normalizeUploadedImage; },
        get openCompanionDiscoveryClips() { return openCompanionDiscoveryClips; },
        get openCompanionSimulationDetails() { return openCompanionSimulationDetails; },
        get openCompanionStudio() { return openCompanionStudio; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get populateCompanionImageModelPicker() { return populateCompanionImageModelPicker; },
        get populateCompanionMcpTools() { return populateCompanionMcpTools; },
        get populateCompanionTextModelPicker() { return populateCompanionTextModelPicker; },
        get populateCompanionTTSModelPicker() { return populateCompanionTTSModelPicker; },
        get populateCompanionTTSVoicePicker() { return populateCompanionTTSVoicePicker; },
        get providerDisplayName() { return providerDisplayName; },
        get reconcileCompanionSocialSchedule() { return reconcileCompanionSocialSchedule; },
        get refreshCompanionEnvironment() { return refreshCompanionEnvironment; },
        get renderCompanionImageCapabilities() { return renderCompanionImageCapabilities; },
        get renderCompanionLifeOverview() { return renderCompanionLifeOverview; },
        get renderCompanionMcpToolResults() { return renderCompanionMcpToolResults; },
        get renderCompanionMcpToolSchema() { return renderCompanionMcpToolSchema; },
        get renderCompanionMindStudio() { return renderCompanionMindStudio; },
        get renderCompanionModelConfiguration() { return renderCompanionModelConfiguration; },
        get renderCompanionsGrid() { return renderCompanionsGrid; },
        get renderCompanionSocialStudio() { return renderCompanionSocialStudio; },
        get renderCompanionStudioForm() { return renderCompanionStudioForm; },
        get renderCompanionTextModelResults() { return renderCompanionTextModelResults; },
        get resetNewCompanionStudioState() { return resetNewCompanionStudioState; },
        get resolveCompanionSocialPhoto() { return resolveCompanionSocialPhoto; },
        get saveState() { return saveState; },
        get setupCompanionCall() { return setupCompanionCall; },
        get setupCompanionCognitionControls() { return setupCompanionCognitionControls; },
        get setupCompanionComposer() { return setupCompanionComposer; },
        get setupCompanionEmbodimentControls() { return setupCompanionEmbodimentControls; },
        get setupCompanionMindControls() { return setupCompanionMindControls; },
        get setupCompanionSearchableFields() { return setupCompanionSearchableFields; },
        get setupCompanionSocialPanel() { return setupCompanionSocialPanel; },
        get setupCompanionStudioTabs() { return setupCompanionStudioTabs; },
        get setupCompanionTimelineControls() { return setupCompanionTimelineControls; },
        get showToast() { return showToast; },
        get speakCompanionLine() { return speakCompanionLine; },
        get state() { return state; },
        get switchView() { return switchView; },
        get syncCompanionAlwaysOnRuntime() { return syncCompanionAlwaysOnRuntime; },
        get TEXT_PROVIDER_IDS() { return TEXT_PROVIDER_IDS; },
        get updateCompanionContextControl() { return updateCompanionContextControl; },
        get updateCompanionImageSourceUI() { return updateCompanionImageSourceUI; },
        get updateCompanionLibidoControls() { return updateCompanionLibidoControls; },
        get updateCompanionPhotoCaptureDescription() { return updateCompanionPhotoCaptureDescription; },
        get updateCompanionPhotoStyleDescription() { return updateCompanionPhotoStyleDescription; },
        get updateCompanionTextModelPresentation() { return updateCompanionTextModelPresentation; },
        get updateCompanionTextModelStatus() { return updateCompanionTextModelStatus; },
        get updateTTSControlsVisibility() { return updateTTSControlsVisibility; },
    });
    return getHordeCompanionStudioControllerInstanceCache;
}

let getHordeCompanionThreadInstanceCache;

function getHordeCompanionThreadInstance() {
    if (!getHordeCompanionThreadInstanceCache) getHordeCompanionThreadInstanceCache = HordeCompanionThread.create({
        get bindCompanionDiscoveryClipViewer() { return bindCompanionDiscoveryClipViewer; },
        get activateCompanionTimeline() { return activateCompanionTimeline; },
        get applyCompanionRuntime() { return applyCompanionRuntime; },
        get closeCompanionThreadMenu() { return closeCompanionThreadMenu; },
        get COMPANION_BODY() { return COMPANION_BODY; },
        get COMPANION_COGNITION() { return COMPANION_COGNITION; },
        get COMPANION_MIND() { return COMPANION_MIND; },
        get companionActivePersona() { return companionActivePersona; },
        get companionAvatarStyle() { return companionAvatarStyle; },
        get companionBubbleHTML() { return companionBubbleHTML; },
        get companionChatExperience() { return companionChatExperience; },
        get companionClipCountLabel() { return companionClipCountLabel; },
        get companionClockParts() { return companionClockParts; },
        get companionContactHistory() { return companionContactHistory; },
        get companionCurrentSilence() { return companionCurrentSilence; },
        get companionDeliverAuthoredOpening() { return companionDeliverAuthoredOpening; },
        get companionDeliveryHTML() { return companionDeliveryHTML; },
        get companionElapsedLabel() { return companionElapsedLabel; },
        get companionEmotionIntensityLabel() { return companionEmotionIntensityLabel; },
        get companionEmotionSummary() { return companionEmotionSummary; },
        get companionExperienceLevel() { return companionExperienceLevel; },
        get companionExperiencePreset() { return companionExperiencePreset; },
        get companionInitials() { return companionInitials; },
        get companionInputSupports() { return companionInputSupports; },
        get companionLinksHTML() { return companionLinksHTML; },
        get companionPlayerPhotoCapabilityMessage() { return companionPlayerPhotoCapabilityMessage; },
        get companionRelationshipDescription() { return companionRelationshipDescription; },
        get companionRelationshipShortLabel() { return companionRelationshipShortLabel; },
        get companionReplyJobsInFlight() { return companionReplyJobsInFlight; },
        get companionSexualDecisionState() { return companionSexualDecisionState; },
        get companionThreadRenderHash() { return companionThreadRenderHash; },
        get companionTimelineBusy() { return companionTimelineBusy; },
        get companionTimestampLabel() { return companionTimestampLabel; },
        get createCompanionTimeline() { return createCompanionTimeline; },
        get ensureCompanionTimelineStore() { return ensureCompanionTimelineStore; },
        get escapeHTML() { return escapeHTML; },
        get freshCompanionRuntime() { return freshCompanionRuntime; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get getCompanionThread() { return getCompanionThread; },
        get normalizeCompanionChatExperience() { return normalizeCompanionChatExperience; },
        get openCompanionSimulationDetails() { return openCompanionSimulationDetails; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get playCompanionVoiceMessage() { return playCompanionVoiceMessage; },
        get processCompanionAgency() { return processCompanionAgency; },
        get reconcileCompanionExperienceMessages() { return reconcileCompanionExperienceMessages; },
        get reconcileCompanionThreadEntries() { return reconcileCompanionThreadEntries; },
        get recordCompanionSocialInteraction() { return recordCompanionSocialInteraction; },
        get renderCompanionLifeActions() { return renderCompanionLifeActions; },
        get renderCompanionPersonaSelector() { return renderCompanionPersonaSelector; },
        get renderCompanionSocialPanel() { return renderCompanionSocialPanel; },
        get renderCompanionThread() { return renderCompanionThread; },
        get renderCompanionTimelineControls() { return renderCompanionTimelineControls; },
        get rerollCompanionReplyFromMessage() { return rerollCompanionReplyFromMessage; },
        get rerollLastCompanionReply() { return rerollLastCompanionReply; },
        get resolveCompanionPendingPhoto() { return resolveCompanionPendingPhoto; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get state() { return state; },
    });
    return getHordeCompanionThreadInstanceCache;
}

let getHordeCompanionSocialInstanceCache;

function getHordeCompanionSocialInstance() {
    if (!getHordeCompanionSocialInstanceCache) getHordeCompanionSocialInstanceCache = HordeCompanionSocial.create({
        get addCompanionSocialComment() { return addCompanionSocialComment; },
        get addCompanionStarterClip() { return addCompanionStarterClip; },
        get bindCompanionClipViewer() { return bindCompanionClipViewer; },
        get bindCompanionSocialCommentForms() { return bindCompanionSocialCommentForms; },
        get bindCompanionSocialImageOpeners() { return bindCompanionSocialImageOpeners; },
        get bindCompanionSocialQuickControls() { return bindCompanionSocialQuickControls; },
        get bindCompanionSocialRelationshipControls() { return bindCompanionSocialRelationshipControls; },
        get closeCompanionSocialDrawer() { return closeCompanionSocialDrawer; },
        get COMPANION_SOCIAL_CONTENT_TYPES() { return COMPANION_SOCIAL_CONTENT_TYPES; },
        get companionAgencyInFlight() { return companionAgencyInFlight; },
        get companionClipCountLabel() { return companionClipCountLabel; },
        get companionClipRequestFeedback() { return companionClipRequestFeedback; },
        get companionClipStatus() { return companionClipStatus; },
        get companionDecisionPressures() { return companionDecisionPressures; },
        get companionElapsedLabel() { return companionElapsedLabel; },
        get companionInitials() { return companionInitials; },
        get companionNextSocialPostAt() { return companionNextSocialPostAt; },
        get companionSocialBehaviorSummary() { return companionSocialBehaviorSummary; },
        get companionSocialCommentsHTML() { return companionSocialCommentsHTML; },
        get companionSocialPanelKey() { return companionSocialPanelKey; },
        get companionSocialPanelVisibility() { return companionSocialPanelVisibility; },
        get companionSocialPlatformName() { return companionSocialPlatformName; },
        get companionSocialPostAccessible() { return companionSocialPostAccessible; },
        get companionSocialQuickControlsHTML() { return companionSocialQuickControlsHTML; },
        get companionSocialRelationshipHTML() { return companionSocialRelationshipHTML; },
        get companionSocialTab() { return companionSocialTab; },
        set companionSocialTab(__hordeExtractValue____________________________) { companionSocialTab = __hordeExtractValue____________________________; },
        get companionTextProviderId() { return companionTextProviderId; },
        get companionTimestampLabel() { return companionTimestampLabel; },
        get companionVideoJobSource() { return companionVideoJobSource; },
        get deleteCompanionClip() { return deleteCompanionClip; },
        get editCompanionClipCaption() { return editCompanionClipCaption; },
        get escapeHTML() { return escapeHTML; },
        get extractJSON() { return extractJSON; },
        get generateCompanionAutonomousSocialPost() { return generateCompanionAutonomousSocialPost; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get HordeDB() { return HordeDB; },
        get humanizeApiError() { return humanizeApiError; },
        get normalizeCompanionSocialPost() { return normalizeCompanionSocialPost; },
        get normalizeCompanionVideoJob() { return normalizeCompanionVideoJob; },
        get normalizeUploadedImage() { return normalizeUploadedImage; },
        get openCompanionSocialImage() { return openCompanionSocialImage; },
        get openRouterModels() { return openRouterModels; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerDisplayName() { return providerDisplayName; },
        get providerHasCredentials() { return providerHasCredentials; },
        get recordCompanionSocialFailure() { return recordCompanionSocialFailure; },
        get recordCompanionSocialInteraction() { return recordCompanionSocialInteraction; },
        get renderCompanionSocialPanel() { return renderCompanionSocialPanel; },
        get renderCompanionSocialStudio() { return renderCompanionSocialStudio; },
        get renderCompanionStarterClips() { return renderCompanionStarterClips; },
        get requestCompanionClip() { return requestCompanionClip; },
        get resolveCompanionSocialPhoto() { return resolveCompanionSocialPhoto; },
        get runCompanionVideoJob() { return runCompanionVideoJob; },
        get safeParseJSONRepair() { return safeParseJSONRepair; },
        get saveState() { return saveState; },
        get showToast() { return showToast; },
        get state() { return state; },
        get syncCompanionSocialDrawer() { return syncCompanionSocialDrawer; },
        get videoProviderDisplayName() { return videoProviderDisplayName; },
    });
    return getHordeCompanionSocialInstanceCache;
}

let getHordeCompanionAlwaysOnInstanceCache;

function getHordeCompanionAlwaysOnInstance() {
    if (!getHordeCompanionAlwaysOnInstanceCache) getHordeCompanionAlwaysOnInstanceCache = HordeCompanionAlwaysOn.create({
        get companionRequestContextSize() { return companionRequestContextSize; },
        get applyCompanionRuntime() { return applyCompanionRuntime; },
        get buildCompanionContextPacket() { return buildCompanionContextPacket; },
        get captureCompanionRuntime() { return captureCompanionRuntime; },
        get companionAgencyTimer() { return companionAgencyTimer; },
        set companionAgencyTimer(__hordeExtractValue_____________________________) { companionAgencyTimer = __hordeExtractValue_____________________________; },
        get companionAlwaysOnClientId() { return companionAlwaysOnClientId; },
        get companionAlwaysOnContext() { return companionAlwaysOnContext; },
        get companionAlwaysOnManifest() { return companionAlwaysOnManifest; },
        get companionAlwaysOnSnapshot() { return companionAlwaysOnSnapshot; },
        get companionAlwaysOnTimer() { return companionAlwaysOnTimer; },
        set companionAlwaysOnTimer(__hordeExtractValue_____________________________) { companionAlwaysOnTimer = __hordeExtractValue_____________________________; },
        get companionContextPacketText() { return companionContextPacketText; },
        get companionMindInitiativeReason() { return companionMindInitiativeReason; },
        get companionNextInitiativeAt() { return companionNextInitiativeAt; },
        get companionNextSocialPostAt() { return companionNextSocialPostAt; },
        get companionTextProviderId() { return companionTextProviderId; },
        get ensureCompanionTimelineStore() { return ensureCompanionTimelineStore; },
        get getActiveCompanionTimeline() { return getActiveCompanionTimeline; },
        get getCompanion() { return getCompanion; },
        get importCompanionAlwaysOnEvents() { return importCompanionAlwaysOnEvents; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get normalizeCompanionMessage() { return normalizeCompanionMessage; },
        get normalizeCompanionRuntime() { return normalizeCompanionRuntime; },
        get normalizeCompanionSocialPost() { return normalizeCompanionSocialPost; },
        get normalizeCompanionSocialPosts() { return normalizeCompanionSocialPosts; },
        get persistCompanionRuntime() { return persistCompanionRuntime; },
        get persistGlobalSettingsOnly() { return persistGlobalSettingsOnly; },
        get processCompanionAgency() { return processCompanionAgency; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerHasCredentials() { return providerHasCredentials; },
        get renderCompanionAlwaysOnStatus() { return renderCompanionAlwaysOnStatus; },
        get renderCompanionThread() { return renderCompanionThread; },
        get safeJsonClone() { return safeJsonClone; },
        get saveState() { return saveState; },
        get scheduleCompanionTurnObservation() { return scheduleCompanionTurnObservation; },
        get schedulePostStartupWork() { return schedulePostStartupWork; },
        get showToast() { return showToast; },
        get state() { return state; },
        get syncCompanionAlwaysOnRuntime() { return syncCompanionAlwaysOnRuntime; },
    });
    return getHordeCompanionAlwaysOnInstanceCache;
}

let getHordeCompanionComposerInstanceCache;

function getHordeCompanionComposerInstance() {
    if (!getHordeCompanionComposerInstanceCache) getHordeCompanionComposerInstanceCache = HordeCompanionComposer.create({
        get COMPANION_EMOJI() { return COMPANION_EMOJI; },
        get companionAudioFormatFromFile() { return companionAudioFormatFromFile; },
        get companionInputSupports() { return companionInputSupports; },
        get companionPlayerPhotoCapabilityMessage() { return companionPlayerPhotoCapabilityMessage; },
        get companionPlayerRecorder() { return companionPlayerRecorder; },
        set companionPlayerRecorder(__hordeExtractValue______________________________) { companionPlayerRecorder = __hordeExtractValue______________________________; },
        get companionPlayerRecordingStream() { return companionPlayerRecordingStream; },
        set companionPlayerRecordingStream(__hordeExtractValue______________________________) { companionPlayerRecordingStream = __hordeExtractValue______________________________; },
        get companionPlayerRecordingTimer() { return companionPlayerRecordingTimer; },
        set companionPlayerRecordingTimer(__hordeExtractValue______________________________) { companionPlayerRecordingTimer = __hordeExtractValue______________________________; },
        get fileAsDataUrl() { return fileAsDataUrl; },
        get getCompanion() { return getCompanion; },
        get handleCompanionSend() { return handleCompanionSend; },
        get normalizeUploadedImage() { return normalizeUploadedImage; },
        get queueCompanionUserMessage() { return queueCompanionUserMessage; },
        get showToast() { return showToast; },
        get state() { return state; },
        get stopCompanionPlayerRecording() { return stopCompanionPlayerRecording; },
    });
    return getHordeCompanionComposerInstanceCache;
}

function normalizeCompanionVideoJob(arg0) { return getHordeCompanionVideoInstance().normalizeCompanionVideoJob.apply(this, arguments); }

async function companionVideoAssetUrl(arg0) { return getHordeCompanionVideoInstance().companionVideoAssetUrl.apply(this, arguments); }

async function companionVideoJobSource(arg0) { return getHordeCompanionVideoInstance().companionVideoJobSource.apply(this, arguments); }

async function persistCompanionVideoAsset(arg0, arg1) { return getHordeCompanionVideoInstance().persistCompanionVideoAsset.apply(this, arguments); }

async function persistCompanionVideoBlob(arg0, arg1) { return getHordeCompanionVideoInstance().persistCompanionVideoBlob.apply(this, arguments); }

function validateCompanionData(arg0) { return getHordeCompanionTransferInstance().validateCompanionData.apply(this, arguments); }

function validateCompanionTimelineStoreData(arg0) { return getHordeCompanionStorageInstance().validateCompanionTimelineStoreData.apply(this, arguments); }

function validateCompanionArchiveData(arg0) { return getHordeCompanionTransferInstance().validateCompanionArchiveData.apply(this, arguments); }

async function saveVirtualHumansState() { return getHordeCompanionStorageInstance().saveVirtualHumansState.apply(this, arguments); }

function saveCompanionTemplatesState() { return getHordeCompanionStorageInstance().saveCompanionTemplatesState.apply(this, arguments); }

function portableCompanionTimelineState(arg0) { return getHordeCompanionTransferInstance().portableCompanionTimelineState.apply(this, arguments); }

function hasUnsettledCompanionWork() { return getHordeCompanionStorageInstance().hasUnsettledCompanionWork.apply(this, arguments); }

function captureCompanionRuntime(arg0) { return getHordeCompanionStorageInstance().captureCompanionRuntime.apply(this, arguments); }

function materializeCompanionStartingSocialPosts(arg0) { return getHordeCompanionStorageInstance().materializeCompanionStartingSocialPosts.apply(this, arguments); }

function materializeCompanionStartingVideoClip(arg0, arg1, arg2) { return getHordeCompanionStorageInstance().materializeCompanionStartingVideoClip.apply(this, arguments); }

function freshCompanionRuntime(arg0) { return getHordeCompanionStorageInstance().freshCompanionRuntime.apply(this, arguments); }

function normalizeCompanionRuntime(arg0, arg1) { return getHordeCompanionStorageInstance().normalizeCompanionRuntime.apply(this, arguments); }

function applyCompanionRuntime(arg0, arg1) { return getHordeCompanionStorageInstance().applyCompanionRuntime.apply(this, arguments); }

function normalizeCompanionChatExperience(arg0) { return getHordeCompanionStorageInstance().normalizeCompanionChatExperience.apply(this, arguments); }

function normalizeCompanionSilenceState(arg0) { return getHordeCompanionStorageInstance().normalizeCompanionSilenceState.apply(this, arguments); }

function companionChatExperience() { return getHordeCompanionStorageInstance().companionChatExperience.apply(this, arguments); }

function companionExperienceLevel(arg0) { return getHordeCompanionStorageInstance().companionExperienceLevel.apply(this, arguments); }

function normalizeCompanionTimeline(arg0, arg1) { return getHordeCompanionStorageInstance().normalizeCompanionTimeline.apply(this, arguments); }

function ensureCompanionTimelineStore(arg0) { return getHordeCompanionStorageInstance().ensureCompanionTimelineStore.apply(this, arguments); }

function getActiveCompanionTimeline() { return getHordeCompanionStorageInstance().getActiveCompanionTimeline.apply(this, arguments); }

function persistCompanionRuntime(arg0) { return getHordeCompanionStorageInstance().persistCompanionRuntime.apply(this, arguments); }

function companionTimelineBusy(arg0) { return getHordeCompanionStorageInstance().companionTimelineBusy.apply(this, arguments); }

function assertCompanionReplyTarget(arg0, arg1, arg2) { return getHordeCompanionStorageInstance().assertCompanionReplyTarget.apply(this, arguments); }

function activateCompanionTimeline(arg0, arg1) { return getHordeCompanionStorageInstance().activateCompanionTimeline.apply(this, arguments); }

function getCompanionThread() { return getHordeCompanionStorageInstance().getCompanionThread.apply(this, arguments); }

function createCompanionTimeline(arg0) { return getHordeCompanionStorageInstance().createCompanionTimeline.apply(this, arguments); }

function freshCompanionId() { return getHordeCompanionStorageInstance().freshCompanionId.apply(this, arguments); }

async function loadCompanionsState() { return getHordeCompanionStorageInstance().loadCompanionsState.apply(this, arguments); }

function createCompanion() { return getHordeCompanionStorageInstance().createCompanion.apply(this, arguments); }

function deleteCompanion(arg0) { return getHordeCompanionStorageInstance().deleteCompanion.apply(this, arguments); }

function getCompanion(arg0) { return getHordeCompanionStorageInstance().getCompanion.apply(this, arguments); }

function buildCompanionShareData(arg0) { return getHordeCompanionTransferInstance().buildCompanionShareData.apply(this, arguments); }

async function portableMediaSource(arg0, arg1, arg2) { return getHordeCompanionArchiveMediaInstance().portableMediaSource.apply(this, arguments); }

async function embedCompanionArchiveMedia(arg0, arg1) { return getHordeCompanionArchiveMediaInstance().embedCompanionArchiveMedia.apply(this, arguments); }

function companionArchiveLifeSetup(arg0) { return getHordeCompanionTransferInstance().companionArchiveLifeSetup.apply(this, arguments); }

async function buildCompanionArchivePayload(arg0) { return getHordeCompanionArchiveMediaInstance().buildCompanionArchivePayload.apply(this, arguments); }

function companionArchiveFileName(arg0) { return getHordeCompanionTransferInstance().companionArchiveFileName.apply(this, arguments); }

function closeCompanionExportModal() { return getHordeCompanionTransferInstance().closeCompanionExportModal.apply(this, arguments); }

function exportCompanionArchive() { return getHordeCompanionTransferInstance().exportCompanionArchive.apply(this, arguments); }

async function downloadCompanionArchive(arg0) { return getHordeCompanionTransferInstance().downloadCompanionArchive.apply(this, arguments); }

function restoreCompanionArchive(arg0) { return getHordeCompanionTransferInstance().restoreCompanionArchive.apply(this, arguments); }

async function hydrateCompanionArchiveMedia(arg0, arg1) { return getHordeCompanionArchiveMediaInstance().hydrateCompanionArchiveMedia.apply(this, arguments); }

async function importCompanionArchiveData(arg0) { return getHordeCompanionTransferInstance().importCompanionArchiveData.apply(this, arguments); }

async function humanArchiveFingerprint(arg0) { return getHordeCompanionTransferInstance().humanArchiveFingerprint.apply(this, arguments); }

async function importCompanionArchiveFile(arg0) { return getHordeCompanionTransferInstance().importCompanionArchiveFile.apply(this, arguments); }

function companionVideoReference(arg0) { return getHordeCompanionVideoInstance().companionVideoReference.apply(this, arguments); }

function companionVideoReferencePlan(arg0, arg1) { return getHordeCompanionVideoInstance().companionVideoReferencePlan.apply(this, arguments); }

function companionVideoPrompt(arg0, arg1) { return getHordeCompanionVideoInstance().companionVideoPrompt.apply(this, arguments); }

async function companionVideoInputs(arg0, arg1) { return getHordeCompanionVideoInstance().companionVideoInputs.apply(this, arguments); }

async function persistVh2ClipReceipt(arg0, arg1, arg2) { return getHordeCompanionVideoInstance().persistVh2ClipReceipt.apply(this, arguments); }

async function submitCompanionVideoJob(arg0, arg1) { return getHordeCompanionVideoInstance().submitCompanionVideoJob.apply(this, arguments); }

async function pollCompanionFalVideoJob(arg0, arg1) { return getHordeCompanionVideoInstance().pollCompanionFalVideoJob.apply(this, arguments); }

async function completeCompanionVideoJob(arg0, arg1, arg2) { return getHordeCompanionVideoInstance().completeCompanionVideoJob.apply(this, arguments); }

async function completeCompanionVideoJobFromResponse(arg0, arg1, arg2) { return getHordeCompanionVideoInstance().completeCompanionVideoJobFromResponse.apply(this, arguments); }

async function pollCompanionVideoJob(arg0, arg1) { return getHordeCompanionVideoInstance().pollCompanionVideoJob.apply(this, arguments); }

async function runCompanionVideoJob(arg0, arg1) { return getHordeCompanionVideoInstance().runCompanionVideoJob.apply(this, arguments); }

async function requestCompanionClip(arg0) { return getHordeCompanionVideoInstance().requestCompanionClip.apply(this, arguments); }

function editCompanionClipCaption(arg0, arg1) { return getHordeCompanionVideoInstance().editCompanionClipCaption.apply(this, arguments); }

async function deleteCompanionClip(arg0, arg1, arg2) { return getHordeCompanionVideoInstance().deleteCompanionClip.apply(this, arguments); }

function companionClipStatus(arg0, arg1) { return getHordeCompanionVideoInstance().companionClipStatus.apply(this, arguments); }

function showCompanionClipRequestModal(arg0) { return getHordeCompanionVideoInstance().showCompanionClipRequestModal.apply(this, arguments); }

function companionImageModelFallback() { return getHordeCompanionImageProviderInstance().companionImageModelFallback.apply(this, arguments); }

function normalizeCompanionImageParameters(arg0) { return getHordeCompanionImageProviderInstance().normalizeCompanionImageParameters.apply(this, arguments); }

function normalizeCompanionImageProviderOptions(arg0) { return getHordeCompanionImageProviderInstance().normalizeCompanionImageProviderOptions.apply(this, arguments); }

function normalizeCompanionImageProviderOptionValue(arg0) { return getHordeCompanionImageProviderInstance().normalizeCompanionImageProviderOptionValue.apply(this, arguments); }

async function getCompanionOutputModels(arg0) { return getHordeCompanionImageProviderInstance().getCompanionOutputModels.apply(this, arguments); }

function rankCompanionImageModels(arg0) { return getHordeCompanionImageProviderInstance().rankCompanionImageModels.apply(this, arguments); }

function companionImageModelInfo(arg0) { return getHordeCompanionImageProviderInstance().companionImageModelInfo.apply(this, arguments); }

async function getCompanionImageEndpoints(arg0) { return getHordeCompanionImageProviderInstance().getCompanionImageEndpoints.apply(this, arguments); }

function chooseCompanionImageEndpoint(arg0, arg1, arg2) { return getHordeCompanionImageProviderInstance().chooseCompanionImageEndpoint.apply(this, arguments); }

function companionImageCapabilities(arg0, arg1) { return getHordeCompanionImageProviderInstance().companionImageCapabilities.apply(this, arguments); }

function applyCompanionImageParameters(arg0, arg1, arg2, arg3) { return getHordeCompanionImageProviderInstance().applyCompanionImageParameters.apply(this, arguments); }

function companionPhotoCapturePlan(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionPhotoCapturePlan.apply(this, arguments); }

function companionPhotoSceneOverrides(scene) {
    return getHordeCompanionPhotoServiceInstance().companionPhotoSceneOverrides(scene);
}

function companionPhotoLocationReference(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionPhotoLocationReference.apply(this, arguments); }

function companionPhotoSnapshot(arg0, arg1, arg2) { return getHordeCompanionPhotoServiceInstance().companionPhotoSnapshot.apply(this, arguments); }

function companionPhotoPrevious(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionPhotoPrevious.apply(this, arguments); }

function companionPhotoReferences(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionPhotoReferences.apply(this, arguments); }

function companionPhotoReferenceSources(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionPhotoReferenceSources.apply(this, arguments); }

function companionComfyReferencePlan(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionComfyReferencePlan.apply(this, arguments); }

function renderCompanionWorldSystems(arg0) { return getHordeCompanionStudioInstance().renderCompanionWorldSystems.apply(this, arguments); }

function renderCompanionVoiceBuilder(arg0) { return getHordeCompanionStudioInstance().renderCompanionVoiceBuilder.apply(this, arguments); }

function renderCompanionLifeActions(arg0) { return getHordeCompanionStudioInstance().renderCompanionLifeActions.apply(this, arguments); }

function renderCompanionPhotoLocations(arg0) { return getHordeCompanionStudioInstance().renderCompanionPhotoLocations.apply(this, arguments); }

function companionPhotoReferenceGuide(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionPhotoReferenceGuide.apply(this, arguments); }

function buildCompanionPhotoPrompt(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().buildCompanionPhotoPrompt.apply(this, arguments); }

function buildCompanionImageRequest(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().buildCompanionImageRequest.apply(this, arguments); }

function companionImageErrorMessage(arg0, arg1, arg2) { return getHordeCompanionPhotoServiceInstance().companionImageErrorMessage.apply(this, arguments); }

function isCompanionReferencePrivacyError(arg0) { return getHordeCompanionPhotoServiceInstance().isCompanionReferencePrivacyError.apply(this, arguments); }

async function requestCompanionPhoto(arg0) { return getHordeCompanionPhotoServiceInstance().requestCompanionPhoto.apply(this, arguments); }

function companionMcpGenerationArguments(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().companionMcpGenerationArguments.apply(this, arguments); }

async function generateCompanionMcpPhoto(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().generateCompanionMcpPhoto.apply(this, arguments); }

async function generateCompanionLocalPhoto(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().generateCompanionLocalPhoto.apply(this, arguments); }

async function generateCompanionPhoto(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().generateCompanionPhoto.apply(this, arguments); }

function companionTTSModelFallback() { return getHordeCompanionModelSettingsInstance().companionTTSModelFallback.apply(this, arguments); }

function rankCompanionTTSModels(arg0) { return getHordeCompanionModelSettingsInstance().rankCompanionTTSModels.apply(this, arguments); }

function normalizeCompanionTTSProviderOptions(arg0) { return getHordeCompanionModelSettingsInstance().normalizeCompanionTTSProviderOptions.apply(this, arguments); }

function companionTTSCapabilities(arg0) { return getHordeCompanionModelSettingsInstance().companionTTSCapabilities.apply(this, arguments); }

function populateCompanionTTSVoicePicker(arg0, arg1) { return getHordeCompanionModelSettingsInstance().populateCompanionTTSVoicePicker.apply(this, arguments); }

function buildCompanionTTSRequest(arg0, arg1) { return getHordeCompanionModelSettingsInstance().buildCompanionTTSRequest.apply(this, arguments); }

function updateCompanionTTSRequestPreview(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionTTSRequestPreview.apply(this, arguments); }

function renderCompanionTTSAudioControls(arg0, arg1) { return getHordeCompanionModelSettingsInstance().renderCompanionTTSAudioControls.apply(this, arguments); }

function pickCompanionVoice(arg0) { return getHordeCompanionAudioInstance().pickCompanionVoice.apply(this, arguments); }

function speakCompanionLine(arg0, arg1, arg2) { return getHordeCompanionAudioInstance().speakCompanionLine.apply(this, arguments); }

async function playCompanionVoiceMessage(arg0, arg1) { return getHordeCompanionAudioInstance().playCompanionVoiceMessage.apply(this, arguments); }

function companionCallPlan(arg0) { return getHordeCompanionCallsInstance().companionCallPlan.apply(this, arguments); }

async function requestCompanionCallTurn(arg0, arg1, arg2) { return getHordeCompanionCallsInstance().requestCompanionCallTurn.apply(this, arguments); }

function companionInitials(arg0) { return getHordeCompanionLibraryInstance().companionInitials.apply(this, arguments); }

function companionAvatarStyle(arg0) { return getHordeCompanionLibraryInstance().companionAvatarStyle.apply(this, arguments); }

function companionReadinessIssues(arg0) { return getHordeCompanionLibraryInstance().companionReadinessIssues.apply(this, arguments); }

function companionLocationOptions() { return getHordeCompanionLibraryInstance().companionLocationOptions.apply(this, arguments); }

function companionGeocodingUrl(arg0) { return getHordeCompanionLibraryInstance().companionGeocodingUrl.apply(this, arguments); }

async function searchCompanionRealLocations(arg0) { return getHordeCompanionLibraryInstance().searchCompanionRealLocations.apply(this, arguments); }

function companionTimeZoneOptions() { return getHordeCompanionLibraryInstance().companionTimeZoneOptions.apply(this, arguments); }

function isValidCompanionTimeZone(arg0) { return getHordeCompanionLibraryInstance().isValidCompanionTimeZone.apply(this, arguments); }

function shuffledCompanionClips() { return getHordeCompanionLibraryInstance().shuffledCompanionClips.apply(this, arguments); }

function closeCompanionDiscoveryClips() { return getHordeCompanionLibraryInstance().closeCompanionDiscoveryClips.apply(this, arguments); }

function bindCompanionDiscoveryClipViewer(arg0, arg1) { return getHordeCompanionLibraryInstance().bindCompanionDiscoveryClipViewer.apply(this, arguments); }

function renderCompanionDiscoveryClips() { return getHordeCompanionLibraryInstance().renderCompanionDiscoveryClips.apply(this, arguments); }

function openCompanionDiscoveryClips() { return getHordeCompanionLibraryInstance().openCompanionDiscoveryClips.apply(this, arguments); }

function renderCompanionSearchResults(arg0, arg1, arg2, arg3) { return getHordeCompanionLibraryInstance().renderCompanionSearchResults.apply(this, arguments); }

function setCompanionSearchOpen(arg0, arg1, arg2) { return getHordeCompanionLibraryInstance().setCompanionSearchOpen.apply(this, arguments); }

function companionEffectiveLifeBuilderModel(arg0) { return getHordeCompanionLibraryInstance().companionEffectiveLifeBuilderModel.apply(this, arguments); }

function updateCompanionLifeBuilderModelStatus(arg0) { return getHordeCompanionLibraryInstance().updateCompanionLifeBuilderModelStatus.apply(this, arguments); }

function updateCompanionTimezoneFieldStatus() { return getHordeCompanionLibraryInstance().updateCompanionTimezoneFieldStatus.apply(this, arguments); }

function setupCompanionSearchableFields() { return getHordeCompanionLibraryInstance().setupCompanionSearchableFields.apply(this, arguments); }

function renderCompanionsGrid() { return getHordeCompanionLibraryInstance().renderCompanionsGrid.apply(this, arguments); }

function openCompanionStudio(arg0) { return getHordeCompanionStudioInstance().openCompanionStudio.apply(this, arguments); }

function resetNewCompanionStudioState() { return getHordeCompanionStudioInstance().resetNewCompanionStudioState.apply(this, arguments); }

function setupCompanionStudioTabs() { return getHordeCompanionStudioInstance().setupCompanionStudioTabs.apply(this, arguments); }

function activateCompanionStudioTab(arg0) { return getHordeCompanionStudioInstance().activateCompanionStudioTab.apply(this, arguments); }

function renderActiveCompanionStudioTab(arg0, arg1) { return getHordeCompanionStudioInstance().renderActiveCompanionStudioTab.apply(this, arguments); }

async function renderCompanionVideoStudio(arg0) { return getHordeCompanionStudioInstance().renderCompanionVideoStudio.apply(this, arguments); }

function updateCompanionPhotoStyleDescription(arg0) { return getHordeCompanionStudioInstance().updateCompanionPhotoStyleDescription.apply(this, arguments); }

function updateCompanionPhotoCaptureDescription(arg0) { return getHordeCompanionStudioInstance().updateCompanionPhotoCaptureDescription.apply(this, arguments); }

function formatCompanionScheduleMinute(arg0) { return getHordeCompanionStudioInstance().formatCompanionScheduleMinute.apply(this, arguments); }

function renderCompanionLifeOverview(arg0) { return getHordeCompanionStudioInstance().renderCompanionLifeOverview.apply(this, arguments); }

function updateCompanionLibidoControls(arg0) { return getHordeCompanionStudioInstance().updateCompanionLibidoControls.apply(this, arguments); }

function companionBodyCategoryLabel(arg0) { return getHordeCompanionStudioInstance().companionBodyCategoryLabel.apply(this, arguments); }

function renderCompanionEmbodimentStudio(arg0) { return getHordeCompanionStudioInstance().renderCompanionEmbodimentStudio.apply(this, arguments); }

function setupCompanionEmbodimentControls() { return getHordeCompanionStudioInstance().setupCompanionEmbodimentControls.apply(this, arguments); }

function renderCompanionCognitionStudio(arg0) { return getHordeCompanionStudioInstance().renderCompanionCognitionStudio.apply(this, arguments); }

function setupCompanionCognitionControls() { return getHordeCompanionStudioInstance().setupCompanionCognitionControls.apply(this, arguments); }

function companionMindCategoryLabel(arg0) { return getHordeCompanionStudioInstance().companionMindCategoryLabel.apply(this, arguments); }

function renderCompanionMindStudio(arg0) { return getHordeCompanionStudioInstance().renderCompanionMindStudio.apply(this, arguments); }

function setupCompanionMindControls() { return getHordeCompanionStudioInstance().setupCompanionMindControls.apply(this, arguments); }

function commitCompanionStudioForm() { return getHordeCompanionStudioInstance().commitCompanionStudioForm.apply(this, arguments); }

function renderCompanionStudioForm() { return getHordeCompanionStudioInstance().renderCompanionStudioForm.apply(this, arguments); }

function updateTTSControlsVisibility(arg0) { return getHordeCompanionStudioInstance().updateTTSControlsVisibility.apply(this, arguments); }

function renderCompanionMemoriesList(arg0) { return getHordeCompanionStudioInstance().renderCompanionMemoriesList.apply(this, arguments); }

function companionModelSupportsReasoning(arg0) { return getHordeCompanionModelSettingsInstance().companionModelSupportsReasoning.apply(this, arguments); }

function renderCompanionModelConfiguration(arg0) { return getHordeCompanionModelSettingsInstance().renderCompanionModelConfiguration.apply(this, arguments); }

function updateCompanionContextControl(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionContextControl.apply(this, arguments); }

function applyCompanionModelPreset(arg0, arg1) { return getHordeCompanionModelSettingsInstance().applyCompanionModelPreset.apply(this, arguments); }

function isCompanionTextCapableModel(arg0) { return getHordeCompanionModelSettingsInstance().isCompanionTextCapableModel.apply(this, arguments); }

function rankCompanionTextModels(arg0) { return getHordeCompanionModelSettingsInstance().rankCompanionTextModels.apply(this, arguments); }

function rankCompanionObserverModels(arg0) { return getHordeCompanionModelSettingsInstance().rankCompanionObserverModels.apply(this, arguments); }

function updateCompanionObserverModelOptions(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionObserverModelOptions.apply(this, arguments); }

function companionTextModelPriceLabel(arg0) { return getHordeCompanionModelSettingsInstance().companionTextModelPriceLabel.apply(this, arguments); }

function updateCompanionInputCapabilityControls(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionInputCapabilityControls.apply(this, arguments); }

function updateCompanionTextModelPresentation(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionTextModelPresentation.apply(this, arguments); }

function updateCompanionTextModelStatus(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionTextModelStatus.apply(this, arguments); }

function renderCompanionTextModelResults(arg0) { return getHordeCompanionModelSettingsInstance().renderCompanionTextModelResults.apply(this, arguments); }

async function populateCompanionTextModelPicker(arg0) { return getHordeCompanionModelSettingsInstance().populateCompanionTextModelPicker.apply(this, arguments); }

async function refreshCompanionInputCapabilities(arg0) { return getHordeCompanionModelSettingsInstance().refreshCompanionInputCapabilities.apply(this, arguments); }

function companionMcpSchema(arg0) { return getHordeCompanionModelSettingsInstance().companionMcpSchema.apply(this, arguments); }

function companionMcpReferenceValue(arg0, arg1, arg2) { return getHordeCompanionModelSettingsInstance().companionMcpReferenceValue.apply(this, arguments); }

function companionMcpImageToolScore(arg0) { return getHordeCompanionModelSettingsInstance().companionMcpImageToolScore.apply(this, arguments); }

function companionMcpImageTools(arg0) { return getHordeCompanionModelSettingsInstance().companionMcpImageTools.apply(this, arguments); }

function companionMcpTool(arg0) { return getHordeCompanionModelSettingsInstance().companionMcpTool.apply(this, arguments); }

function companionMcpResultData(arg0) { return getHordeCompanionModelSettingsInstance().companionMcpResultData.apply(this, arguments); }

function companionMagnificModels(arg0) { return getHordeCompanionModelSettingsInstance().companionMagnificModels.apply(this, arguments); }

async function companionMcpDiscoverModels(arg0, arg1) { return getHordeCompanionModelSettingsInstance().companionMcpDiscoverModels.apply(this, arguments); }

function updateCompanionImageSourceUI(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionImageSourceUI.apply(this, arguments); }

function companionMcpArgumentValue(arg0, arg1) { return getHordeCompanionModelSettingsInstance().companionMcpArgumentValue.apply(this, arguments); }

function renderCompanionMcpToolSchema(arg0) { return getHordeCompanionModelSettingsInstance().renderCompanionMcpToolSchema.apply(this, arguments); }

function updateCompanionMcpRequestPreview(arg0) { return getHordeCompanionModelSettingsInstance().updateCompanionMcpRequestPreview.apply(this, arguments); }

function renderCompanionMcpToolResults(arg0) { return getHordeCompanionModelSettingsInstance().renderCompanionMcpToolResults.apply(this, arguments); }

async function populateCompanionMcpTools(arg0) { return getHordeCompanionModelSettingsInstance().populateCompanionMcpTools.apply(this, arguments); }

async function populateCompanionImageModelPicker(arg0, arg1) { return getHordeCompanionModelSettingsInstance().populateCompanionImageModelPicker.apply(this, arguments); }

function companionImageEndpointPrice(arg0) { return getHordeCompanionModelSettingsInstance().companionImageEndpointPrice.apply(this, arguments); }

function companionImageParameterControlHTML(arg0, arg1, arg2) { return getHordeCompanionModelSettingsInstance().companionImageParameterControlHTML.apply(this, arguments); }

function parseCompanionProviderOption(arg0) { return getHordeCompanionModelSettingsInstance().parseCompanionProviderOption.apply(this, arguments); }

function updateCompanionImageRequestPreview(arg0, arg1, arg2) { return getHordeCompanionModelSettingsInstance().updateCompanionImageRequestPreview.apply(this, arguments); }

async function renderCompanionImageCapabilities(arg0) { return getHordeCompanionModelSettingsInstance().renderCompanionImageCapabilities.apply(this, arguments); }

async function populateCompanionTTSModelPicker(arg0, arg1) { return getHordeCompanionModelSettingsInstance().populateCompanionTTSModelPicker.apply(this, arguments); }

function companionBuilderSystemPrompt(arg0) { return getHordeCompanionBuilderInstance().companionBuilderSystemPrompt.apply(this, arguments); }

async function buildCompanionFromNotes(arg0) { return getHordeCompanionBuilderInstance().buildCompanionFromNotes.apply(this, arguments); }

function parseCompanionBuilderObject(arg0) { return getHordeCompanionBuilderInstance().parseCompanionBuilderObject.apply(this, arguments); }

function applyBuiltCompanionProfile(arg0, arg1) { return getHordeCompanionBuilderInstance().applyBuiltCompanionProfile.apply(this, arguments); }

function companionLifeBuilderSystemPrompt() { return getHordeCompanionBuilderInstance().companionLifeBuilderSystemPrompt.apply(this, arguments); }

function companionBalancedJSONObjectBlocks(arg0) { return getHordeCompanionBuilderInstance().companionBalancedJSONObjectBlocks.apply(this, arguments); }

function parseCompanionLifeJSONCandidate(arg0) { return getHordeCompanionBuilderInstance().parseCompanionLifeJSONCandidate.apply(this, arguments); }

function unwrapCompanionLifeObject(arg0) { return getHordeCompanionBuilderInstance().unwrapCompanionLifeObject.apply(this, arguments); }

function parseCompanionLifeResponsePayload(arg0) { return getHordeCompanionBuilderInstance().parseCompanionLifeResponsePayload.apply(this, arguments); }

function companionLifePolicyProblem(arg0, arg1) { return getHordeCompanionBuilderInstance().companionLifePolicyProblem.apply(this, arguments); }

function companionLifeSectionNeedsGeneration(arg0, arg1) { return getHordeCompanionBuilderInstance().companionLifeSectionNeedsGeneration.apply(this, arguments); }

function getLifeCompletionSections(arg0, arg1) { return getHordeCompanionBuilderInstance().getLifeCompletionSections.apply(this, arguments); }

function sanitizeLifeDraftForPrompt(arg0) { return getHordeCompanionBuilderInstance().sanitizeLifeDraftForPrompt.apply(this, arguments); }

function companionWholeLifeMissing(arg0, arg1) { return getHordeCompanionBuilderInstance().companionWholeLifeMissing.apply(this, arguments); }

function companionFocusedLifePrompt(arg0) { return getHordeCompanionBuilderInstance().companionFocusedLifePrompt.apply(this, arguments); }

async function completeCompanionLifeDraftSections(arg0, arg1) { return getHordeCompanionBuilderInstance().completeCompanionLifeDraftSections.apply(this, arguments); }

async function reviewCompanionLifeCoherence(arg0, arg1) { return getHordeCompanionBuilderInstance().reviewCompanionLifeCoherence.apply(this, arguments); }

async function buildCompanionLifeWithAI(arg0) { return getHordeCompanionBuilderInstance().buildCompanionLifeWithAI.apply(this, arguments); }

function applyBuiltCompanionLife(arg0, arg1) { return getHordeCompanionBuilderInstance().applyBuiltCompanionLife.apply(this, arguments); }

function setupCompanionsLogic() { return getHordeCompanionStudioControllerInstance().setupCompanionsLogic.apply(this, arguments); }

function companionExperiencePreset(arg0) { return getHordeCompanionThreadInstance().companionExperiencePreset.apply(this, arguments); }

function reconcileCompanionExperienceMessages(arg0, arg1, arg2) { return getHordeCompanionThreadInstance().reconcileCompanionExperienceMessages.apply(this, arguments); }

function renderCompanionTimelineControls(arg0) { return getHordeCompanionThreadInstance().renderCompanionTimelineControls.apply(this, arguments); }

function openCompanionSimulationDetails() { return getHordeCompanionThreadInstance().openCompanionSimulationDetails.apply(this, arguments); }

function closeCompanionThreadMenu() { return getHordeCompanionThreadInstance().closeCompanionThreadMenu.apply(this, arguments); }

function setupCompanionTimelineControls() { return getHordeCompanionThreadInstance().setupCompanionTimelineControls.apply(this, arguments); }

function companionClockParts(arg0) { return getHordeCompanionThreadInstance().companionClockParts.apply(this, arguments); }

function companionLinksHTML(arg0) { return getHordeCompanionThreadInstance().companionLinksHTML.apply(this, arguments); }

function companionBubbleHTML(arg0, arg1) { return getHordeCompanionThreadInstance().companionBubbleHTML.apply(this, arguments); }

function companionClipCountLabel(arg0) { return getHordeCompanionThreadInstance().companionClipCountLabel.apply(this, arguments); }

function bindCompanionClipViewer(arg0, arg1, arg2) { return getHordeCompanionThreadInstance().bindCompanionClipViewer.apply(this, arguments); }

function companionSocialPanelKey(arg0) { return getHordeCompanionSocialInstance().companionSocialPanelKey.apply(this, arguments); }

function renderCompanionSocialStudio(arg0) { return getHordeCompanionSocialInstance().renderCompanionSocialStudio.apply(this, arguments); }

async function addCompanionStarterClip(arg0, arg1) { return getHordeCompanionSocialInstance().addCompanionStarterClip.apply(this, arguments); }

function renderCompanionStarterClips(arg0) { return getHordeCompanionSocialInstance().renderCompanionStarterClips.apply(this, arguments); }

function addCompanionStartingSocialPost(arg0) { return getHordeCompanionSocialInstance().addCompanionStartingSocialPost.apply(this, arguments); }

async function generateCompanionStartingSocialPosts(arg0) { return getHordeCompanionSocialInstance().generateCompanionStartingSocialPosts.apply(this, arguments); }

function companionSocialQuickControlsHTML(arg0) { return getHordeCompanionSocialInstance().companionSocialQuickControlsHTML.apply(this, arguments); }

function bindCompanionSocialQuickControls(arg0, arg1) { return getHordeCompanionSocialInstance().bindCompanionSocialQuickControls.apply(this, arguments); }

function companionSocialPlatformName(arg0) { return getHordeCompanionSocialInstance().companionSocialPlatformName.apply(this, arguments); }

function companionSocialRelationshipHTML(arg0) { return getHordeCompanionSocialInstance().companionSocialRelationshipHTML.apply(this, arguments); }

function bindCompanionSocialRelationshipControls(arg0, arg1) { return getHordeCompanionSocialInstance().bindCompanionSocialRelationshipControls.apply(this, arguments); }

function companionSocialPostAccessible(arg0, arg1) { return getHordeCompanionSocialInstance().companionSocialPostAccessible.apply(this, arguments); }

function companionSocialCommentsHTML(arg0) { return getHordeCompanionSocialInstance().companionSocialCommentsHTML.apply(this, arguments); }

function recordCompanionSocialInteraction(arg0, arg1, arg2) { return getHordeCompanionSocialInstance().recordCompanionSocialInteraction.apply(this, arguments); }

async function addCompanionSocialComment(arg0, arg1, arg2) { return getHordeCompanionSocialInstance().addCompanionSocialComment.apply(this, arguments); }

function bindCompanionSocialCommentForms(arg0, arg1) { return getHordeCompanionSocialInstance().bindCompanionSocialCommentForms.apply(this, arguments); }

function openCompanionSocialImage(arg0, arg1) { return getHordeCompanionSocialInstance().openCompanionSocialImage.apply(this, arguments); }

function bindCompanionSocialImageOpeners(arg0, arg1) { return getHordeCompanionSocialInstance().bindCompanionSocialImageOpeners.apply(this, arguments); }

function closeCompanionSocialDrawer() { return getHordeCompanionSocialInstance().closeCompanionSocialDrawer.apply(this, arguments); }

function syncCompanionSocialDrawer(arg0, arg1) { return getHordeCompanionSocialInstance().syncCompanionSocialDrawer.apply(this, arguments); }

function renderCompanionSocialPanel(arg0) { return getHordeCompanionSocialInstance().renderCompanionSocialPanel.apply(this, arguments); }

function setupCompanionSocialPanel() { return getHordeCompanionSocialInstance().setupCompanionSocialPanel.apply(this, arguments); }

function companionDeliveryHTML(arg0, arg1) { return getHordeCompanionThreadInstance().companionDeliveryHTML.apply(this, arguments); }

function companionPlayerPhotoCapabilityMessage(arg0) { return getHordeCompanionThreadInstance().companionPlayerPhotoCapabilityMessage.apply(this, arguments); }

function companionActivePersona(arg0) { return getHordeCompanionThreadInstance().companionActivePersona.apply(this, arguments); }

function renderCompanionPersonaSelector(arg0) { return getHordeCompanionThreadInstance().renderCompanionPersonaSelector.apply(this, arguments); }

function companionThreadRenderHash(arg0) { return getHordeCompanionThreadInstance().companionThreadRenderHash.apply(this, arguments); }

function reconcileCompanionThreadEntries(arg0, arg1, arg2) { return getHordeCompanionThreadInstance().reconcileCompanionThreadEntries.apply(this, arguments); }

function renderCompanionThread() { return getHordeCompanionThreadInstance().renderCompanionThread.apply(this, arguments); }

function setCompanionTyping(arg0) { return getHordeCompanionThreadInstance().setCompanionTyping.apply(this, arguments); }

function updateCompanionClock() { return getHordeCompanionThreadInstance().updateCompanionClock.apply(this, arguments); }

function companionAlwaysOnClientId() { return getHordeCompanionAlwaysOnInstance().companionAlwaysOnClientId.apply(this, arguments); }

function companionAlwaysOnContext(arg0, arg1, arg2) { return getHordeCompanionAlwaysOnInstance().companionAlwaysOnContext.apply(this, arguments); }

function companionAlwaysOnSnapshot(arg0, arg1) { return getHordeCompanionAlwaysOnInstance().companionAlwaysOnSnapshot.apply(this, arguments); }

function companionAlwaysOnManifest(arg0) { return getHordeCompanionAlwaysOnInstance().companionAlwaysOnManifest.apply(this, arguments); }

function renderCompanionAlwaysOnStatus() { return getHordeCompanionAlwaysOnInstance().renderCompanionAlwaysOnStatus.apply(this, arguments); }

async function importCompanionAlwaysOnEvents() { return getHordeCompanionAlwaysOnInstance().importCompanionAlwaysOnEvents.apply(this, arguments); }

async function syncCompanionAlwaysOnRuntime() { return getHordeCompanionAlwaysOnInstance().syncCompanionAlwaysOnRuntime.apply(this, arguments); }

function setupCompanionAlwaysOnRuntime() { return getHordeCompanionAlwaysOnInstance().setupCompanionAlwaysOnRuntime.apply(this, arguments); }

function startCompanionAgencyEngine() { return getHordeCompanionAlwaysOnInstance().startCompanionAgencyEngine.apply(this, arguments); }

async function resolveCompanionSocialPhoto(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().resolveCompanionSocialPhoto.apply(this, arguments); }

function resolveCompanionPendingPhoto(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().resolveCompanionPendingPhoto.apply(this, arguments); }

async function performCompanionPendingPhoto(arg0, arg1) { return getHordeCompanionPhotoServiceInstance().performCompanionPendingPhoto.apply(this, arguments); }

async function handleCompanionSend() { return getHordeCompanionComposerInstance().handleCompanionSend.apply(this, arguments); }

function companionAudioFormatFromFile(arg0) { return getHordeCompanionComposerInstance().companionAudioFormatFromFile.apply(this, arguments); }

function stopCompanionPlayerRecording() { return getHordeCompanionComposerInstance().stopCompanionPlayerRecording.apply(this, arguments); }

function setupCompanionComposer() { return getHordeCompanionComposerInstance().setupCompanionComposer.apply(this, arguments); }

function appendCompanionCallLine(arg0, arg1, arg2) { return getHordeCompanionCallsInstance().appendCompanionCallLine.apply(this, arguments); }

function setCompanionCallControls(arg0) { return getHordeCompanionCallsInstance().setCompanionCallControls.apply(this, arguments); }

function updateCompanionCallStatus() { return getHordeCompanionCallsInstance().updateCompanionCallStatus.apply(this, arguments); }

function setupCompanionCall() { return getHordeCompanionCallsInstance().setupCompanionCall.apply(this, arguments); }

async function fetchCompanionLiveCallReply(arg0) { return getHordeCompanionCallsInstance().fetchCompanionLiveCallReply.apply(this, arguments); }

async function startCompanionCall() { return getHordeCompanionCallsInstance().startCompanionCall.apply(this, arguments); }

function endCompanionCall() { return getHordeCompanionCallsInstance().endCompanionCall.apply(this, arguments); }
