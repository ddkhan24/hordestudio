/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_______) {
function create(__hordeExtractPorts_______) {
function normalizedVideoProviderId(value) {
    return (0, __hordeExtractPorts_______.VIDEO_PROVIDER_IDS).includes(value) ? value : 'openrouter';
}

function videoProviderDisplayName(value) {
    return ({ openrouter: 'OpenRouter', evolink: 'EvoLink', wavespeed: 'WaveSpeed', fal: 'Fal', hotapi: 'HotAPI' })[(0, __hordeExtractPorts_______.normalizedVideoProviderId)(value)];
}

function videoProviderApiBase(value) {
    const provider = (0, __hordeExtractPorts_______.normalizedVideoProviderId)(value);
    if (provider === 'evolink') return String((0, __hordeExtractPorts_______.state).globalSettings.evolinkBaseUrl || 'https://api.evolink.ai/v1').replace(/\/+$/, '');
    if (provider === 'wavespeed') return String((0, __hordeExtractPorts_______.state).globalSettings.wavespeedBaseUrl || 'https://api.wavespeed.ai/api/v3').replace(/\/+$/, '');
    return 'https://openrouter.ai/api/v1';
}

function videoProviderApiKey(value) {
    const provider = (0, __hordeExtractPorts_______.normalizedVideoProviderId)(value);
    return provider === 'evolink' ? (0, __hordeExtractPorts_______.state).evolinkApiKey
        : provider === 'wavespeed' ? (0, __hordeExtractPorts_______.state).wavespeedApiKey
            : provider === 'fal' ? (0, __hordeExtractPorts_______.state).falApiKey : provider === 'hotapi' ? (0, __hordeExtractPorts_______.state).hotapiApiKey : (0, __hordeExtractPorts_______.state).apiKey;
}

function videoProviderHasCredentials(value) {
    return !!String((0, __hordeExtractPorts_______.videoProviderApiKey)(value) || '').trim();
}

function videoProviderHeaders(value) {
    const provider = (0, __hordeExtractPorts_______.normalizedVideoProviderId)(value);
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${String((0, __hordeExtractPorts_______.videoProviderApiKey)(provider) || '').trim()}`,
        ...(provider === 'openrouter' ? { 'HTTP-Referer': 'https://horde-studio.ai', 'X-Title': 'Horde Studio' } : {})
    };
}

function hotapiVideoCapabilities(model) {
    const berry=model.startsWith('berry-'),pro=berry&&model.includes('-pro-'),seedance=model.startsWith('seedance-');
    return {maxReferences:berry?10:seedance?(model==='seedance-2.5-spicy'?30:9):1,
        durations:model==='wan-2.2-spicy'?[5,8]:Array.from({length:(berry||model==='seedance-2.5-spicy'?30:15)-(berry||model==='wan-2.7-spicy'?2:seedance?4:5)+1},(_,i)=>i+(berry||model==='wan-2.7-spicy'?2:seedance?4:5)),
        resolutions:pro?['1080p','2k','4k']:model==='wan-2.7-spicy'?['720p','1080p']:berry||model==='seedance-2.0-spicy'||model==='minimax-h3-spicy'?['480p','720p','1080p']:['480p','720p']};
}

function normalizeVideoModel(raw, provider) {
    const model = isPlainObject(raw) ? raw : {};
    const capabilities = isPlainObject(model.capabilities) ? model.capabilities : {};
    const modalities = Array.isArray(model.input_modalities) ? model.input_modalities
        : Array.isArray(capabilities.input_modalities) ? capabilities.input_modalities : [];
    return {
        id: String(model.id || model.model || '').trim().slice(0, 300),
        name: String(model.name || model.display_name || model.id || '').trim().slice(0, 200),
        provider,
        reference: model.reference !== false && (model.reference === true || modalities.some(item => /image|video/i.test(String(item)))
            || capabilities.frame_images || capabilities.input_references || /image-to-video|seedance|hailuo|kling|veo/i.test(String(model.id || model.model || ''))),
        durations: Array.isArray(capabilities.durations) ? capabilities.durations : [],
        resolutions: Array.isArray(capabilities.resolutions) ? capabilities.resolutions : [],
        aspectRatios: Array.isArray(capabilities.aspect_ratios) ? capabilities.aspect_ratios : [],
        audio: model.audio === true || capabilities.audio === true || capabilities.supports_audio === true
    };
}

async function fetchVideoModels(providerValue, force = false) {
    const provider = (0, __hordeExtractPorts_______.normalizedVideoProviderId)(providerValue);
    const cached = (0, __hordeExtractPorts_______.videoModelCatalogCache).get(provider);
    if (!force && cached?.at > Date.now() - 10 * 60 * 1000) return cached.models;
    let models = [];
    if (['fal', 'hotapi'].includes(provider)) {
        models = (0, __hordeExtractPorts_______.VIDEO_MODEL_FALLBACKS)[provider].map(item => (0, __hordeExtractPorts_______.normalizeVideoModel)(item, provider));
        (0, __hordeExtractPorts_______.videoModelCatalogCache).set(provider, { at: Date.now(), models });
        return models;
    }
    if (provider === 'openrouter' && (0, __hordeExtractPorts_______.videoProviderHasCredentials)(provider)) {
        try {
            const response = await fetch(`${(0, __hordeExtractPorts_______.videoProviderApiBase)(provider)}/videos/models`, { headers: (0, __hordeExtractPorts_______.videoProviderHeaders)(provider) });
            if (!response.ok) throw new Error(await response.text());
            const payload = await response.json();
            models = (Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [])
                .map(item => (0, __hordeExtractPorts_______.normalizeVideoModel)(item, provider)).filter(item => item.id && item.reference);
        } catch (error) {
            console.warn('OpenRouter video model discovery failed; using the editable fallback catalog.', error);
        }
    }
    if (!models.length) models = ((0, __hordeExtractPorts_______.VIDEO_MODEL_FALLBACKS)[provider] || []).map(item => (0, __hordeExtractPorts_______.normalizeVideoModel)(item, provider));
    (0, __hordeExtractPorts_______.videoModelCatalogCache).set(provider, { at: Date.now(), models });
    return models;
}

function videoOutputFromPayload(payload) {
    const data = payload?.data || payload || {};
    const outputs = data.outputs || data.output || data.videos || data.video || payload?.outputs;
    if (typeof outputs === 'string') return outputs;
    if (Array.isArray(outputs)) {
        const first = outputs.find(Boolean);
        return typeof first === 'string' ? first : String(first?.url || first?.video_url || '');
    }
    return String(data.output_url || data.video_url || data.url || data.result?.url || '');
}
return { normalizedVideoProviderId, videoProviderDisplayName, videoProviderApiBase, videoProviderApiKey, videoProviderHasCredentials, videoProviderHeaders, hotapiVideoCapabilities, normalizeVideoModel, fetchVideoModels, videoOutputFromPayload };
}
__hordeExtractRoot_______.HordeVideoProviders = { create };
})(globalThis);
