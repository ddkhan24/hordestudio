/* Application composition: original compatibility declarations; classic-script shared global bindings. */
let getHordeComfySettingsInstanceCache;

function getHordeComfySettingsInstance() {
    if (!getHordeComfySettingsInstanceCache) getHordeComfySettingsInstanceCache = HordeComfySettings.create({
        get activeComfyWorkflowProfile() { return activeComfyWorkflowProfile; },
        get captureActiveComfyWorkflowForm() { return captureActiveComfyWorkflowForm; },
        get ensureComfyWorkflowProfiles() { return ensureComfyWorkflowProfiles; },
        get escapeHTML() { return escapeHTML; },
        get loadComfyWorkflowProfileForm() { return loadComfyWorkflowProfileForm; },
        get normalizeComfyWorkflowProfile() { return normalizeComfyWorkflowProfile; },
        get renderComfyWorkflowProfileControls() { return renderComfyWorkflowProfileControls; },
        get safeJsonClone() { return safeJsonClone; },
        get showToast() { return showToast; },
        get state() { return state; },
    });
    return getHordeComfySettingsInstanceCache;
}

let getHordeVideoProvidersInstanceCache;

function getHordeVideoProvidersInstance() {
    if (!getHordeVideoProvidersInstanceCache) getHordeVideoProvidersInstanceCache = HordeVideoProviders.create({
        get normalizedVideoProviderId() { return normalizedVideoProviderId; },
        get normalizeVideoModel() { return normalizeVideoModel; },
        get state() { return state; },
        get VIDEO_MODEL_FALLBACKS() { return VIDEO_MODEL_FALLBACKS; },
        get VIDEO_PROVIDER_IDS() { return VIDEO_PROVIDER_IDS; },
        get videoModelCatalogCache() { return videoModelCatalogCache; },
        get videoProviderApiBase() { return videoProviderApiBase; },
        get videoProviderApiKey() { return videoProviderApiKey; },
        get videoProviderHasCredentials() { return videoProviderHasCredentials; },
        get videoProviderHeaders() { return videoProviderHeaders; },
    });
    return getHordeVideoProvidersInstanceCache;
}

let getHordeImageProvidersInstanceCache;

function getHordeImageProvidersInstance() {
    if (!getHordeImageProvidersInstanceCache) getHordeImageProvidersInstanceCache = HordeImageProviders.create({
        get generatedImageMimeFromBase64() { return generatedImageMimeFromBase64; },
        get gptProtoImageFromResponse() { return gptProtoImageFromResponse; },
        get gptProtoImageReferenceProfile() { return gptProtoImageReferenceProfile; },
        get isRecognizableImageBase64() { return isRecognizableImageBase64; },
        get loadGeneratedImageOnce() { return loadGeneratedImageOnce; },
        get mcpBridgeRequest() { return mcpBridgeRequest; },
        get modelOutputModalities() { return modelOutputModalities; },
        get NANOGPT_MULTI_REFERENCE_MODELS() { return NANOGPT_MULTI_REFERENCE_MODELS; },
        get NANOGPT_SINGLE_REFERENCE_MODELS() { return NANOGPT_SINGLE_REFERENCE_MODELS; },
        get nanoGPTImageReferenceMode() { return nanoGPTImageReferenceMode; },
        get normalizeGeneratedImageSource() { return normalizeGeneratedImageSource; },
        get stabilizeGeneratedImageSource() { return stabilizeGeneratedImageSource; },
    });
    return getHordeImageProvidersInstanceCache;
}

let getHordeSpeechProvidersInstanceCache;

function getHordeSpeechProvidersInstance() {
    if (!getHordeSpeechProvidersInstanceCache) getHordeSpeechProvidersInstanceCache = HordeSpeechProviders.create({
        get apiBase() { return apiBase; },
        get companionOutputModelCache() { return companionOutputModelCache; },
        get authHeaders() { return authHeaders; },
        get buildCompanionTTSRequest() { return buildCompanionTTSRequest; },
        get cloudProviderName() { return cloudProviderName; },
        get companionTTSCapabilities() { return companionTTSCapabilities; },
        get companionTTSModelCatalog() { return companionTTSModelCatalog; },
        get companionTTSModelFallback() { return companionTTSModelFallback; },
        get fallbackTTSVoicesForModel() { return fallbackTTSVoicesForModel; },
        get hasApiCredentials() { return hasApiCredentials; },
        get humanizeApiError() { return humanizeApiError; },
        get isNanoGPTProvider() { return isNanoGPTProvider; },
        get LOCAL_TTS_MODEL_FALLBACK() { return LOCAL_TTS_MODEL_FALLBACK; },
        get localTTSApiBase() { return localTTSApiBase; },
        get localTTSAuthHeaders() { return localTTSAuthHeaders; },
        get localTTSModelCache() { return localTTSModelCache; },
        set localTTSModelCache(__hordeExtractValue_____________________________________) { localTTSModelCache = __hordeExtractValue_____________________________________; },
        get modelOutputModalities() { return modelOutputModalities; },
        get normalizedProviderId() { return normalizedProviderId; },
        get pcmToWavArrayBuffer() { return pcmToWavArrayBuffer; },
        get prepareTTSAudioBlob() { return prepareTTSAudioBlob; },
        get providerApiBase() { return providerApiBase; },
        get providerAttributionHeaders() { return providerAttributionHeaders; },
        get providerAuthHeaders() { return providerAuthHeaders; },
        get providerHasCredentials() { return providerHasCredentials; },
        get requiredTTSFormatFromError() { return requiredTTSFormatFromError; },
        get sniffTTSAudioFormat() { return sniffTTSAudioFormat; },
        get state() { return state; },
        get ttsErrorMessageFromText() { return ttsErrorMessageFromText; },
    });
    return getHordeSpeechProvidersInstanceCache;
}

let getHordeProviderCatalogInstanceCache;

function getHordeProviderCatalogInstance() {
    if (!getHordeProviderCatalogInstanceCache) getHordeProviderCatalogInstanceCache = HordeProviderCatalog.create({
        get apiBase() { return apiBase; },
        get configureContextSliderForModel() { return configureContextSliderForModel; },
        get getCompanionOutputModels() { return getCompanionOutputModels; },
        get getOpenRouterModels() { return getOpenRouterModels; },
        get getSettingsEmbeddingCatalog() { return getSettingsEmbeddingCatalog; },
        get getSettingsProviderCatalog() { return getSettingsProviderCatalog; },
        get modelCatalogFetchedAt() { return modelCatalogFetchedAt; },
        set modelCatalogFetchedAt(__hordeExtractValue______________________________________) { modelCatalogFetchedAt = __hordeExtractValue______________________________________; },
        get modelCatalogSource() { return modelCatalogSource; },
        set modelCatalogSource(__hordeExtractValue______________________________________) { modelCatalogSource = __hordeExtractValue______________________________________; },
        get modelOutputModalities() { return modelOutputModalities; },
        get normalizedBedrockRegion() { return normalizedBedrockRegion; },
        get normalizedProviderId() { return normalizedProviderId; },
        get normalizeOpenAICompatibleBase() { return normalizeOpenAICompatibleBase; },
        get normalizeProviderCatalogModel() { return normalizeProviderCatalogModel; },
        get normalizeRemoteApiBase() { return normalizeRemoteApiBase; },
        get openRouterModels() { return openRouterModels; },
        set openRouterModels(__hordeExtractValue______________________________________) { openRouterModels = __hordeExtractValue______________________________________; },
        get parseCustomHeaders() { return parseCustomHeaders; },
        get providerApiBase() { return providerApiBase; },
        get rankCompanionTextModels() { return rankCompanionTextModels; },
        get renderCompanionSearchResults() { return renderCompanionSearchResults; },
        get setCompanionSearchOpen() { return setCompanionSearchOpen; },
        get state() { return state; },
        get updateContextSliderUI() { return updateContextSliderUI; },
    });
    return getHordeProviderCatalogInstanceCache;
}

function normalizeComfyWorkflowProfile(arg0) { return getHordeComfySettingsInstance().normalizeComfyWorkflowProfile.apply(this, arguments); }

function ensureComfyWorkflowProfiles() { return getHordeComfySettingsInstance().ensureComfyWorkflowProfiles.apply(this, arguments); }

function activeComfyWorkflowProfile() { return getHordeComfySettingsInstance().activeComfyWorkflowProfile.apply(this, arguments); }

function loadComfyWorkflowProfileForm(arg0) { return getHordeComfySettingsInstance().loadComfyWorkflowProfileForm.apply(this, arguments); }

function captureActiveComfyWorkflowForm() { return getHordeComfySettingsInstance().captureActiveComfyWorkflowForm.apply(this, arguments); }

function renderComfyWorkflowProfileControls() { return getHordeComfySettingsInstance().renderComfyWorkflowProfileControls.apply(this, arguments); }

function setupComfyWorkflowProfileControls() { return getHordeComfySettingsInstance().setupComfyWorkflowProfileControls.apply(this, arguments); }

function normalizedVideoProviderId(arg0) { return getHordeVideoProvidersInstance().normalizedVideoProviderId.apply(this, arguments); }

function videoProviderDisplayName(arg0) { return getHordeVideoProvidersInstance().videoProviderDisplayName.apply(this, arguments); }

function videoProviderApiBase(arg0) { return getHordeVideoProvidersInstance().videoProviderApiBase.apply(this, arguments); }

function videoProviderApiKey(arg0) { return getHordeVideoProvidersInstance().videoProviderApiKey.apply(this, arguments); }

function videoProviderHasCredentials(arg0) { return getHordeVideoProvidersInstance().videoProviderHasCredentials.apply(this, arguments); }

function videoProviderHeaders(arg0) { return getHordeVideoProvidersInstance().videoProviderHeaders.apply(this, arguments); }

function hotapiVideoCapabilities(arg0) { return getHordeVideoProvidersInstance().hotapiVideoCapabilities.apply(this, arguments); }

function normalizeVideoModel(arg0, arg1) { return getHordeVideoProvidersInstance().normalizeVideoModel.apply(this, arguments); }

async function fetchVideoModels(arg0) { return getHordeVideoProvidersInstance().fetchVideoModels.apply(this, arguments); }

function videoOutputFromPayload(arg0) { return getHordeVideoProvidersInstance().videoOutputFromPayload.apply(this, arguments); }

function normalizeProviderCatalogModel(arg0) { return getHordeProviderCatalogInstance().normalizeProviderCatalogModel.apply(this, arguments); }

async function getOpenRouterModels() { return getHordeProviderCatalogInstance().getOpenRouterModels.apply(this, arguments); }
function getTextModelCatalogEntry(modelId, source) { return getHordeProviderCatalogInstance().getTextModelCatalogEntry(modelId, source); }

function verifyModelCapabilities(arg0, arg1) { return getHordeProviderCatalogInstance().verifyModelCapabilities.apply(this, arguments); }

async function requestKokoroVoiceTags(arg0, arg1) { return getHordeSpeechProvidersInstance().requestKokoroVoiceTags.apply(this, arguments); }

function gptProtoImageReferenceProfile(arg0) { return getHordeImageProvidersInstance().gptProtoImageReferenceProfile.apply(this, arguments); }

function enrichGptProtoImageModel(arg0) { return getHordeImageProvidersInstance().enrichGptProtoImageModel.apply(this, arguments); }

function gptProtoImageEndpoint(arg0) { return getHordeImageProvidersInstance().gptProtoImageEndpoint.apply(this, arguments); }

function nanoGPTImageReferenceMode(arg0) { return getHordeImageProvidersInstance().nanoGPTImageReferenceMode.apply(this, arguments); }

function enrichNanoGPTImageModel(arg0) { return getHordeImageProvidersInstance().enrichNanoGPTImageModel.apply(this, arguments); }

function imageCapabilityMap(arg0) { return getHordeImageProvidersInstance().imageCapabilityMap.apply(this, arguments); }

function imageParameterValueForDescriptor(arg0, arg1, arg2) { return getHordeImageProvidersInstance().imageParameterValueForDescriptor.apply(this, arguments); }

function modelOutputModalities(arg0) { return getHordeImageProvidersInstance().modelOutputModalities.apply(this, arguments); }

function isImageCapableModel(arg0) { return getHordeImageProvidersInstance().isImageCapableModel.apply(this, arguments); }

function modelSupportsImageReferences(arg0) { return getHordeImageProvidersInstance().modelSupportsImageReferences.apply(this, arguments); }

function generatedImageMimeFromBase64(arg0) { return getHordeImageProvidersInstance().generatedImageMimeFromBase64.apply(this, arguments); }

function isRecognizableImageBase64(arg0) { return getHordeImageProvidersInstance().isRecognizableImageBase64.apply(this, arguments); }

function normalizeGeneratedImageSource(arg0) { return getHordeImageProvidersInstance().normalizeGeneratedImageSource.apply(this, arguments); }

function gptProtoImageFromResponse(arg0) { return getHordeImageProvidersInstance().gptProtoImageFromResponse.apply(this, arguments); }

function loadGeneratedImageOnce(arg0, arg1) { return getHordeImageProvidersInstance().loadGeneratedImageOnce.apply(this, arguments); }

async function stabilizeGeneratedImageSource(arg0) { return getHordeImageProvidersInstance().stabilizeGeneratedImageSource.apply(this, arguments); }

async function loadGeneratedImage(arg0, arg1) { return getHordeImageProvidersInstance().loadGeneratedImage.apply(this, arguments); }

async function pollGptProtoImagePrediction(arg0, arg1, arg2, arg3) { return getHordeImageProvidersInstance().pollGptProtoImagePrediction.apply(this, arguments); }

async function getLocalTTSModels() { return getHordeSpeechProvidersInstance().getLocalTTSModels.apply(this, arguments); }

function isTTSCapableModel(arg0) { return getHordeSpeechProvidersInstance().isTTSCapableModel.apply(this, arguments); }

function fallbackTTSVoicesForModel(arg0) { return getHordeSpeechProvidersInstance().fallbackTTSVoicesForModel.apply(this, arguments); }

function normalizeTTSVoiceOptions(arg0, arg1) { return getHordeSpeechProvidersInstance().normalizeTTSVoiceOptions.apply(this, arguments); }

function ttsResponseFormatForModel(arg0) { return getHordeSpeechProvidersInstance().ttsResponseFormatForModel.apply(this, arguments); }

function pcmToWavArrayBuffer(arg0) { return getHordeSpeechProvidersInstance().pcmToWavArrayBuffer.apply(this, arguments); }

function pcm16ToWavArrayBuffer(arg0) { return getHordeSpeechProvidersInstance().pcm16ToWavArrayBuffer.apply(this, arguments); }

function sniffTTSAudioFormat(arg0) { return getHordeSpeechProvidersInstance().sniffTTSAudioFormat.apply(this, arguments); }

function prepareTTSAudioBlob(arg0) { return getHordeSpeechProvidersInstance().prepareTTSAudioBlob.apply(this, arguments); }

function ttsErrorMessageFromText(arg0, arg1) { return getHordeSpeechProvidersInstance().ttsErrorMessageFromText.apply(this, arguments); }

function requiredTTSFormatFromError(arg0) { return getHordeSpeechProvidersInstance().requiredTTSFormatFromError.apply(this, arguments); }

async function generateOpenRouterSpeech(arg0, arg1) { return getHordeSpeechProvidersInstance().generateOpenRouterSpeech.apply(this, arguments); }

function speakBrowserLine(arg0, arg1, arg2) { return getHordeSpeechProvidersInstance().speakBrowserLine.apply(this, arguments); }

async function getSettingsProviderCatalog() { return getHordeProviderCatalogInstance().getSettingsProviderCatalog.apply(this, arguments); }

async function getSettingsEmbeddingCatalog() { return getHordeProviderCatalogInstance().getSettingsEmbeddingCatalog.apply(this, arguments); }

function setupCatalogModelSearchFields() { return getHordeProviderCatalogInstance().setupCatalogModelSearchFields.apply(this, arguments); }
