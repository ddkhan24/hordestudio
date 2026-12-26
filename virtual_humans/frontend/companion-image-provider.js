/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__________) {
function create(__hordeExtractPorts__________) {
function companionImageModelFallback(providerId = (0, __hordeExtractPorts__________.state).globalSettings.apiProvider) {
    if (String(providerId || '').toLowerCase() === 'fal') return 'fal-ai/flux/schnell';
    const provider = (0, __hordeExtractPorts__________.normalizedProviderId)(providerId);
    if (provider === 'gptproto') return (0, __hordeExtractPorts__________.GPTPROTO_IMAGE_MODELS)[0].id;
    if (provider === 'nanogpt') return 'hidream';
    if (provider === 'horde') return '';
    return (0, __hordeExtractPorts__________.COMPANION_IMAGE_MODEL_FALLBACK);
}

function normalizeCompanionImageParameters(raw) {
    const source = isPlainObject(raw) ? raw : {};
    const out = {};
    Object.keys((0, __hordeExtractPorts__________.COMPANION_IMAGE_PARAMETER_DEFS)).forEach(key => {
        const value = source[key];
        if (value === '' || value == null) return;
        if (['output_compression', 'seed'].includes(key)) {
            if (Number.isFinite(Number(value))) out[key] = Number(value);
            return;
        }
        if (['string', 'number', 'boolean'].includes(typeof value)) out[key] = value;
    });
    return out;
}

function normalizeCompanionImageProviderOptions(raw) {
    if (!isPlainObject(raw)) return {};
    const out = {};
    Object.entries(raw).slice(0, 40).forEach(([key, value]) => {
        if (!/^[a-zA-Z0-9_.-]{1,80}$/.test(key) || value === '' || value == null) return;
        const normalized = (0, __hordeExtractPorts__________.normalizeCompanionImageProviderOptionValue)(value);
        if (normalized !== undefined) out[key] = normalized;
    });
    return out;
}

function normalizeCompanionImageProviderOptionValue(value, depth = 0) {
    if (depth > 4 || value == null) return undefined;
    if (typeof value === 'string') return value.slice(0, 2000);
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value === 'boolean') return value;
    if (Array.isArray(value)) {
        return value.slice(0, 30)
            .map(item => (0, __hordeExtractPorts__________.normalizeCompanionImageProviderOptionValue)(item, depth + 1))
            .filter(item => item !== undefined);
    }
    if (isPlainObject(value)) {
        const out = {};
        Object.entries(value).slice(0, 30).forEach(([key, item]) => {
            if (!/^[a-zA-Z0-9_.-]{1,80}$/.test(key)) return;
            const normalized = (0, __hordeExtractPorts__________.normalizeCompanionImageProviderOptionValue)(item, depth + 1);
            if (normalized !== undefined) out[key] = normalized;
        });
        return out;
    }
    return undefined;
}

async function getCompanionOutputModels(modality, force = false, providerId = (0, __hordeExtractPorts__________.state).globalSettings.apiProvider) {
    const provider = String(providerId || '').toLowerCase() === 'fal' ? 'fal' : (0, __hordeExtractPorts__________.normalizedProviderId)(providerId);
    const base = provider === 'fal' ? 'fal://local-bridge' : (0, __hordeExtractPorts__________.providerApiBase)(provider);
    const key = `${base}|${modality}`;
    const fingerprint = JSON.stringify(provider === 'fal' ? {} : (0, __hordeExtractPorts__________.providerAuthHeaders)(provider));
    const cached = (0, __hordeExtractPorts__________.companionOutputModelCache).get(key);
    if (cached && (cached.fingerprint !== fingerprint || Date.now() - cached.at > 300000)) (0, __hordeExtractPorts__________.companionOutputModelCache).delete(key);
    if (force) (0, __hordeExtractPorts__________.companionOutputModelCache).delete(key);
    if ((0, __hordeExtractPorts__________.companionOutputModelCache).has(key)) return (0, __hordeExtractPorts__________.companionOutputModelCache).get(key).models;
    let models = [];
    if (provider === 'fal') {
        models = modality === 'image' ? (0, __hordeExtractPorts__________.FAL_IMAGE_MODELS).map(model => (0, __hordeExtractPorts__________.safeJsonClone)(model)) : [];
        (0, __hordeExtractPorts__________.companionOutputModelCache).set(key, { models, fingerprint, at: Date.now() });
        return models;
    }
    if (provider === 'horde') {
        if (!['text', 'image'].includes(modality) || !globalThis.HordeStudioHordeClient) return [];
        try { models = await globalThis.HordeStudioHordeClient.listModels({ apiKey: (0, __hordeExtractPorts__________.state).hordeApiKey, type: modality }); }
        catch (error) { console.warn('Could not load AI Horde models:', error); }
        if (models.length) (0, __hordeExtractPorts__________.companionOutputModelCache).set(key, { models, fingerprint, at: Date.now() });
        return models;
    }
    try {
        const queryModality = modality === 'audio' ? 'speech' : modality;
        const catalogPath = provider === 'nanogpt'
            ? (modality === 'text' ? '/models?detailed=true' : modality === 'image' ? '/image-models?detailed=true' : '/audio-models?detailed=true')
            : modality === 'text' ? '/models'
            : (modality === 'image' && provider === 'openrouter'
                ? '/images/models'
                : (provider === 'gptproto' ? '/models' : `/models?output_modalities=${encodeURIComponent(queryModality)}`));
        const response = await fetch(base + catalogPath, {
            headers: { ...(0, __hordeExtractPorts__________.providerAuthHeaders)(provider), ...(0, __hordeExtractPorts__________.providerAttributionHeaders)(provider) }
        });
        if (!response.ok) throw new Error(`Model catalog request failed (${response.status})`);
        const data = await response.json();
        const catalogEntries = Array.isArray(data) ? data
            : Array.isArray(data?.data) ? data.data
            : Array.isArray(data?.models) ? data.models : [];
        models = catalogEntries
            .filter(model => isPlainObject(model) && typeof model.id === 'string')
            .map(model => (0, __hordeExtractPorts__________.normalizeProviderCatalogModel)(model, provider === 'nanogpt' && modality === 'text'));
        if (provider === 'gptproto' && modality === 'image') {
            const byId = new Map(models.map(model => [model.id, model]));
            (0, __hordeExtractPorts__________.GPTPROTO_IMAGE_MODELS).forEach(curated => {
                const live = byId.get(curated.id) || {};
                byId.set(curated.id, {
                    ...curated,
                    ...live,
                    architecture: { ...(curated.architecture || {}), ...(live.architecture || {}) },
                    supported_parameters: {
                        ...(curated.supported_parameters || {}),
                        ...(isPlainObject(live.supported_parameters) ? live.supported_parameters : {})
                    }
                });
            });
            models = [...byId.values()].map((0, __hordeExtractPorts__________.enrichGptProtoImageModel));
        }
        if (provider === 'nanogpt' && modality === 'image') {
            models = models.map((0, __hordeExtractPorts__________.enrichNanoGPTImageModel));
        }
        if (provider === 'nanogpt' && modality === 'audio') {
            // Every entry came from NanoGPT's audio-only catalog. Normalize
            // the varied catalog shapes into the same descriptors used by the
            // voice picker instead of guessing from model-name substrings.
            models = models.filter(model => {
                const evidence = `${model.id || ''} ${model.name || ''} ${model.description || ''} ${model.task || ''}`.toLowerCase();
                return !/\b(?:music|transcrib|transcription|speech[-_ ]to[-_ ]text|stt|whisper)\b/.test(evidence);
            }).map(model => ({
                ...model,
                architecture: {
                    ...(isPlainObject(model.architecture) ? model.architecture : {}),
                    input_modalities: ['text'],
                    output_modalities: ['speech']
                },
                supported_voices: Array.isArray(model.supported_voices) ? model.supported_voices
                    : Array.isArray(model.voices) ? model.voices : [],
                supported_parameters: Array.isArray(model.supported_parameters) ? model.supported_parameters
                    : Object.keys(isPlainObject(model.supported_parameters) ? model.supported_parameters : {})
            }));
        }
        if (provider === 'gptproto' && modality === 'audio') {
            const existing = models.find(model => model.id === 'gpt-4o-mini-tts') || {};
            models = [{
                ...existing,
                id: 'gpt-4o-mini-tts',
                name: existing.name || 'GPT-4o Mini TTS',
                architecture: { input_modalities: ['text'], output_modalities: ['speech'] },
                supported_voices: ['alloy'],
                supported_parameters: ['voice']
            }];
        }
    } catch (error) {
        console.warn(`Could not load ${modality}-output models:`, error);
    }
    if (models.length) (0, __hordeExtractPorts__________.companionOutputModelCache).set(key, { models, fingerprint, at: Date.now() });
    return models;
}

function rankCompanionImageModels(models, providerId = (0, __hordeExtractPorts__________.state).globalSettings.apiProvider) {
    const provider = String(providerId || '').toLowerCase() === 'fal' ? 'fal' : (0, __hordeExtractPorts__________.normalizedProviderId)(providerId);
    const source = provider === 'gptproto'
        ? (Array.isArray(models) ? models : []).map((0, __hordeExtractPorts__________.enrichGptProtoImageModel))
        : provider === 'nanogpt'
            ? (Array.isArray(models) ? models : []).map((0, __hordeExtractPorts__________.enrichNanoGPTImageModel))
        : (Array.isArray(models) ? models : []);
    const list = source.filter((0, __hordeExtractPorts__________.isImageCapableModel));
    if (!list.length) {
        const fallbacks = provider === 'gptproto' ? (0, __hordeExtractPorts__________.GPTPROTO_IMAGE_MODELS)
            : provider === 'nanogpt'
                ? [{ id: 'hidream', name: 'HiDream', architecture: { output_modalities: ['image'] } }]
                : (0, __hordeExtractPorts__________.COMPANION_IMAGE_MODEL_FALLBACKS);
        fallbacks.forEach(fb =>
            list.push({ ...fb, architecture: fb.architecture || { output_modalities: ['image'] }, pricing: {} }));
    }
    return list.map(model => ({
        id: model.id,
        name: model.name || model.id,
        description: String(model.description || '').slice(0, 1200),
        supportsReference: (0, __hordeExtractPorts__________.modelSupportsImageReferences)(model),
        referenceTransport: model?.gptproto_reference_profile?.transport || '',
        supportedParameters: (0, __hordeExtractPorts__________.imageCapabilityMap)(model.supported_parameters),
        endpointsPath: typeof model.endpoints === 'string' ? model.endpoints : '',
        supportsStreaming: model.supports_streaming === true,
        price: Array.isArray(model.pricing)
            ? (Number(model.pricing.find(line => line?.billable === 'output_image' && line?.unit === 'image')?.cost_usd) || null)
            : null
    })).sort((a, b) =>
        Number(b.supportsReference === true) - Number(a.supportsReference === true)
        || (a.price ?? 999) - (b.price ?? 999));
}

function companionImageModelInfo(modelId) {
    return (0, __hordeExtractPorts__________.companionImageModelCatalog).find(model => model.id === modelId) || null;
}

async function getCompanionImageEndpoints(modelId, force = false, providerId = (0, __hordeExtractPorts__________.state).globalSettings.apiProvider) {
    if (String(providerId || '').toLowerCase() === 'fal') return [];
    const provider = (0, __hordeExtractPorts__________.normalizedProviderId)(providerId);
    const id = String(modelId || '').trim();
    if (!id || provider !== 'openrouter') return [];
    const base = (0, __hordeExtractPorts__________.providerApiBase)(provider);
    const key = `${base}|${id}`;
    if (force) (0, __hordeExtractPorts__________.companionImageEndpointCache).delete(key);
    if ((0, __hordeExtractPorts__________.companionImageEndpointCache).has(key)) return (0, __hordeExtractPorts__________.companionImageEndpointCache).get(key);
    const encodedId = id.split('/').map(encodeURIComponent).join('/');
    try {
        const response = await fetch(`${base}/images/models/${encodedId}/endpoints`, {
            headers: { ...(0, __hordeExtractPorts__________.providerAuthHeaders)(provider), ...(0, __hordeExtractPorts__________.providerAttributionHeaders)(provider) }
        });
        if (!response.ok) throw new Error(`Endpoint catalog request failed (${response.status})`);
        const data = await response.json();
        const endpoints = (Array.isArray(data?.endpoints) ? data.endpoints : []).map(endpoint => ({
            providerName: String(endpoint?.provider_name || endpoint?.provider_slug || 'Provider').slice(0, 120),
            providerSlug: String(endpoint?.provider_slug || '').slice(0, 120),
            providerTag: String(endpoint?.provider_tag || '').slice(0, 160),
            supportedParameters: (0, __hordeExtractPorts__________.imageCapabilityMap)(endpoint?.supported_parameters),
            allowedPassthroughParameters: (Array.isArray(endpoint?.allowed_passthrough_parameters)
                ? endpoint.allowed_passthrough_parameters : [])
                .map(value => String(value)).filter(value => /^[a-zA-Z0-9_.-]{1,80}$/.test(value)).slice(0, 40),
            supportsStreaming: endpoint?.supports_streaming === true,
            pricing: Array.isArray(endpoint?.pricing) ? endpoint.pricing : []
        }));
        (0, __hordeExtractPorts__________.companionImageEndpointCache).set(key, endpoints);
        return endpoints;
    } catch (error) {
        console.warn(`Could not load endpoints for ${id}:`, error);
        (0, __hordeExtractPorts__________.companionImageEndpointCache).set(key, []);
        return [];
    }
}

function chooseCompanionImageEndpoint(endpoints, companion, includeReference) {
    const list = Array.isArray(endpoints) ? endpoints : [];
    if (!list.length) return null;
    const preferred = list.find(endpoint =>
        companion.imageProviderTag
        && [endpoint.providerTag, endpoint.providerSlug].includes(companion.imageProviderTag));
    const referenceReady = endpoint => {
        if (!includeReference) return true;
        const descriptor = endpoint.supportedParameters?.input_references;
        return !!descriptor && (descriptor.type !== 'range' || Number(descriptor.max) > 0);
    };
    if (preferred && referenceReady(preferred)) return preferred;
    return list.find(referenceReady) || preferred || list[0];
}

function companionImageCapabilities(modelInfo, endpoint) {
    return isPlainObject(endpoint?.supportedParameters)
        ? endpoint.supportedParameters
        : (isPlainObject(modelInfo?.supportedParameters) ? modelInfo.supportedParameters : {});
}

function applyCompanionImageParameters(body, companion, capabilities, endpoint) {
    const configured = (0, __hordeExtractPorts__________.normalizeCompanionImageParameters)(companion.imageParameters);
    Object.entries(configured).forEach(([key, value]) => {
        const normalized = (0, __hordeExtractPorts__________.imageParameterValueForDescriptor)(key, value, capabilities[key]);
        if (normalized !== undefined) body[key] = normalized;
    });
    // OpenRouter rejects explicit pixel size combined with independent
    // resolution/aspect-ratio values because the concrete size is authoritative.
    if (body.size && /^\d+x\d+$/i.test(String(body.size))) {
        delete body.resolution;
        delete body.aspect_ratio;
    }
    // Alpha cannot exist in JPEG. Prefer a successful opaque JPEG to a
    // provider-side parameter-combination rejection.
    if (body.output_format === 'jpeg' && body.background === 'transparent') {
        body.background = 'opaque';
    }
    if (endpoint?.providerTag) {
        body.provider = { only: [endpoint.providerTag], allow_fallbacks: false };
        const allowed = new Set(endpoint.allowedPassthroughParameters || []);
        const passthrough = {};
        Object.entries((0, __hordeExtractPorts__________.normalizeCompanionImageProviderOptions)(companion.imageProviderOptions)).forEach(([key, value]) => {
            if (allowed.has(key)) passthrough[key] = value;
        });
        if (Object.keys(passthrough).length && endpoint.providerSlug) {
            body.provider.options = { [endpoint.providerSlug]: passthrough };
        }
    }
    return body;
}
return { companionImageModelFallback, normalizeCompanionImageParameters, normalizeCompanionImageProviderOptions, normalizeCompanionImageProviderOptionValue, getCompanionOutputModels, rankCompanionImageModels, companionImageModelInfo, getCompanionImageEndpoints, chooseCompanionImageEndpoint, companionImageCapabilities, applyCompanionImageParameters };
}
__hordeExtractRoot__________.HordeCompanionImageProvider = { create };
})(globalThis);
