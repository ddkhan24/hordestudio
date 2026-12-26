/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__________) {
function create(__hordeExtractPorts__________) {
function normalizeProviderCatalogModel(model, textCatalog = false) {
    const capabilities = isPlainObject(model.capabilities) ? model.capabilities : {};
    const parameters = Array.isArray(model.supported_parameters) ? [...model.supported_parameters]
        : isPlainObject(model.supported_parameters) ? { ...model.supported_parameters } : [];
    if (Array.isArray(parameters) && capabilities.tool_calling && !parameters.includes('tools')) parameters.push('tools');
    if (Array.isArray(parameters) && capabilities.structured_output && !parameters.includes('response_format')) parameters.push('response_format');
    const pricing = { ...(model.pricing || {}) };
    if (pricing.unit === 'per_million_tokens') {
        for (const field of ['prompt', 'completion']) if (Number.isFinite(Number(pricing[field]))) pricing[field] = Number(pricing[field]) / 1000000;
        pricing.unit = 'per_token';
    }
    const architecture = { ...(model.architecture || {}) };
    if (textCatalog === true && !architecture.output_modalities) architecture.output_modalities = ['text'];
    if (!architecture.input_modalities && Object.keys(capabilities).length) architecture.input_modalities = ['text', ...(capabilities.vision ? ['image'] : []), ...(capabilities.audio_input ? ['audio'] : [])];
    return { ...model, name: typeof model.name === 'string' ? model.name : model.id, pricing, architecture, supported_parameters: parameters };
}

async function getOpenRouterModels(force = false) {
    const provider = (0, __hordeExtractPorts__________.normalizedProviderId)((0, __hordeExtractPorts__________.state).globalSettings.apiProvider);
    const source = (0, __hordeExtractPorts__________.providerApiBase)(provider);
    if (!force && (0, __hordeExtractPorts__________.openRouterModels).length && (0, __hordeExtractPorts__________.modelCatalogSource) === source && Date.now() - (0, __hordeExtractPorts__________.modelCatalogFetchedAt) < 300000) return (0, __hordeExtractPorts__________.openRouterModels);
    const models = await (0, __hordeExtractPorts__________.getCompanionOutputModels)('text', force, provider);
    // A provider switch during discovery must not poison the next catalog.
    if (provider === (0, __hordeExtractPorts__________.normalizedProviderId)((0, __hordeExtractPorts__________.state).globalSettings.apiProvider) && source === (0, __hordeExtractPorts__________.apiBase)()) {
        __hordeExtractPorts__________.openRouterModels = models;
        __hordeExtractPorts__________.modelCatalogSource = source;
        __hordeExtractPorts__________.modelCatalogFetchedAt = Date.now();
    }
    return models;
}

function verifyModelCapabilities(model, prefix) {
    const badge = document.getElementById(prefix + 'builder-verification-badge');
    const card = document.getElementById(prefix + 'builder-verification-card');
    const detailContext = document.getElementById(prefix + 'builder-detail-context');
    const detailPrice = document.getElementById(prefix + 'builder-detail-price');
    const detailTools = document.getElementById(prefix + 'builder-detail-tools');
    const detailJson = document.getElementById(prefix + 'builder-detail-json');

    if (!badge || !card || !detailContext || !detailPrice || !detailTools || !detailJson) return;

    if (!model) {
        badge.textContent = "Unknown";
        badge.className = "verification-badge badge-weak";
        card.className = "verification-card tier-weak";
        detailContext.textContent = "❓ Context: —";
        detailPrice.textContent = "❓ Price: —";
        detailTools.textContent = "❓ Tool Calling";
        detailTools.className = "verification-detail-item";
        detailJson.textContent = "❓ Structured JSON";
        detailJson.className = "verification-detail-item";
        return;
    }

    const context = model.context_length || 8192;
    const params = model.supported_parameters || [];
    const pricing = model.pricing || {};
    const promptPrice = Number.isFinite(parseFloat(pricing.prompt)) ? (parseFloat(pricing.prompt) * 1000000).toFixed(2) : '—';
    const completionPrice = Number.isFinite(parseFloat(pricing.completion)) ? (parseFloat(pricing.completion) * 1000000).toFixed(2) : '—';

    const hasTools = params.includes('tools') || params.includes('tool_choice');
    const hasJson = params.includes('response_format') || params.includes('structured_outputs');

    detailContext.textContent = `👁️ Context: ${Math.round(context / 1000)}k tokens`;
    detailPrice.textContent = `💰 $${promptPrice} / $${completionPrice} (per M)`;

    if (hasTools) {
        detailTools.textContent = "✅ Tool Calling";
        detailTools.className = "verification-detail-item supported";
    } else {
        detailTools.textContent = "❌ Tool Calling";
        detailTools.className = "verification-detail-item unsupported";
    }

    if (hasJson) {
        detailJson.textContent = "✅ Structured JSON";
        detailJson.className = "verification-detail-item supported";
    } else {
        detailJson.textContent = "❌ Structured JSON";
        detailJson.className = "verification-detail-item unsupported";
    }

    if (hasTools && hasJson && context >= 32000) {
        badge.textContent = "Elite Agent (Class S)";
        badge.className = "verification-badge badge-elite";
        card.className = "verification-card tier-elite";
    } else if (hasTools || hasJson) {
        badge.textContent = "Capable (Class A)";
        badge.className = "verification-badge badge-capable";
        card.className = "verification-card tier-capable";
    } else {
        badge.textContent = "Not Recommended (Class C)";
        badge.className = "verification-badge badge-weak";
        card.className = "verification-card tier-weak";
    }

    // Dynamically adjust the context limit slider max and stepping
    const sliderId = prefix === 'w-' ? 'w-studio-context-size' : 'studio-context-size';
    const slider = document.getElementById(sliderId);
    if (slider && model && model.context_length) {
        const physicalLimit = model.context_length;
        slider.max = physicalLimit;
        
        if (physicalLimit <= 32768) {
            slider.step = 1024;
        } else if (physicalLimit <= 131072) {
            slider.step = 2048;
        } else if (physicalLimit <= 524288) {
            slider.step = 8192;
        } else {
            slider.step = 16384;
        }

        // Clamp value if it exceeds new maximum context
        if (parseInt(slider.value) > physicalLimit) {
            slider.value = physicalLimit;
        }
        
        // Refresh slider badge & readout
        const valId = prefix === 'w-' ? 'w-studio-context-size-val' : 'studio-context-size-val';
        const badgeId = prefix === 'w-' ? 'w-studio-context-size-badge' : 'studio-context-size-badge';
        (0, __hordeExtractPorts__________.updateContextSliderUI)(sliderId, valId, badgeId);
    }
}

async function getSettingsProviderCatalog() {
    const provider = document.getElementById('global-api-provider')?.value || (0, __hordeExtractPorts__________.state).globalSettings.apiProvider;
    const value = id => document.getElementById(id)?.value.trim() || '';
    let base = '';
    let headers = {};
    if (provider === 'local') {
        base = (0, __hordeExtractPorts__________.normalizeRemoteApiBase)(value('global-local-url'), 'http://localhost:11434/v1');
        if (value('global-local-key')) headers.Authorization = `Bearer ${value('global-local-key')}`;
    } else if (provider === 'gptproto') {
        base = 'https://gptproto.com/v1'; headers.Authorization = `Bearer ${value('global-gptproto-key')}`;
    } else if (provider === 'nanogpt') {
        base = 'https://nano-gpt.com/api/v1'; headers.Authorization = `Bearer ${value('global-nanogpt-key')}`;
    } else if (provider === 'nvidia') {
        base = 'https://integrate.api.nvidia.com/v1'; headers.Authorization = `Bearer ${value('global-nvidia-key')}`;
    } else if (provider === 'bedrock') {
        base = (0, __hordeExtractPorts__________.normalizeRemoteApiBase)(value('global-bedrock-base-url'))
            || `https://bedrock-mantle.${(0, __hordeExtractPorts__________.normalizedBedrockRegion)(value('global-bedrock-region'))}.api.aws/v1`;
        headers.Authorization = `Bearer ${value('global-bedrock-key')}`;
    } else if (provider === 'custom') {
        base = (0, __hordeExtractPorts__________.normalizeRemoteApiBase)(value('global-custom-base-url'));
        if (!base) return [];
        if (value('global-custom-api-key')) headers.Authorization = `Bearer ${value('global-custom-api-key')}`;
        headers = { ...headers, ...(0, __hordeExtractPorts__________.parseCustomHeaders)(document.getElementById('global-custom-headers')?.value.trim()) };
    } else {
        base = 'https://openrouter.ai/api/v1';
        headers = { Authorization: `Bearer ${value('global-api-key')}`, 'HTTP-Referer': 'https://horde-studio.ai', 'X-Title': 'Horde Studio' };
    }
    const response = await fetch(base.replace(/\/+$/, '') + (provider === 'nanogpt' ? '/models?detailed=true' : '/models'), { headers });
    if (!response.ok) throw new Error(`Model catalog request failed (${response.status})`);
    const data = await response.json();
    const catalog = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
    return catalog.filter(model => isPlainObject(model) && typeof model.id === 'string')
        .map(model => (0, __hordeExtractPorts__________.normalizeProviderCatalogModel)(model, provider === 'nanogpt'));
}

async function getSettingsEmbeddingCatalog() {
    const explicitBase = (0, __hordeExtractPorts__________.normalizeOpenAICompatibleBase)(
        document.getElementById('global-embedding-url')?.value.trim() || '');
    if (!explicitBase) return (0, __hordeExtractPorts__________.getSettingsProviderCatalog)();
    const key = document.getElementById('global-embedding-key')?.value.trim() || '';
    const response = await fetch(explicitBase + '/models', {
        headers: key ? { Authorization: `Bearer ${key}` } : {}
    });
    if (!response.ok) throw new Error(`Embedding catalog request failed (${response.status})`);
    const data = await response.json();
    const catalog = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
    return catalog.filter(model => isPlainObject(model) && typeof model.id === 'string')
        .map((0, __hordeExtractPorts__________.normalizeProviderCatalogModel));
}

function setupCatalogModelSearchFields() {
    const definitions = [
        { inputId: 'w-agent-model', resultsId: 'w-agent-model-results', blankLabel: 'Use this world’s DM model', kind: 'text' },
        { inputId: 'video-world-director-model', resultsId: 'video-world-director-model-results', kind: 'text', providerAware: true },
        { inputId: 'global-default-model', resultsId: 'global-default-model-results', kind: 'text' },
        { inputId: 'global-consolidation-model', resultsId: 'global-consolidation-model-results', kind: 'text' },
        { inputId: 'global-embedding-model', resultsId: 'global-embedding-model-results', kind: 'embedding' },
        { inputId: 'room-model', resultsId: 'room-model-results', kind: 'text' }
    ];
    definitions.forEach(definition => {
        const input = document.getElementById(definition.inputId);
        const results = document.getElementById(definition.resultsId);
        if (!input || !results) return;
        let discoveryEpoch = 0;
        const render = async () => {
            const request = ++discoveryEpoch;
            let rawModels = [];
            try {
                rawModels = definition.inputId === 'global-default-model' || definition.providerAware
                    ? await (0, __hordeExtractPorts__________.getSettingsProviderCatalog)()
                    : definition.kind === 'embedding'
                        ? await (0, __hordeExtractPorts__________.getSettingsEmbeddingCatalog)()
                        : await (0, __hordeExtractPorts__________.getOpenRouterModels)();
            }
            catch (error) { console.warn(`Could not load models for ${definition.inputId}:`, error); }
            if (request !== discoveryEpoch) return;
            const models = definition.kind === 'embedding'
                ? rawModels.filter(model => {
                    const outputs = (0, __hordeExtractPorts__________.modelOutputModalities)(model);
                    return outputs.some(output => /embed/.test(output))
                        || /(?:^|[/._-])embed(?:ding)?(?:$|[/._-])/i.test(model.id);
                }).map(model => ({ id: model.id, name: model.name || model.id }))
                : (0, __hordeExtractPorts__________.rankCompanionTextModels)(rawModels);
            const query = input.value.trim().toLowerCase();
            const options = [
                ...(definition.blankLabel ? [{ value: '', label: definition.blankLabel, meta: 'Automatic' }] : []),
                ...models.map(model => ({
                    value: model.id,
                    label: model.name || model.id,
                    meta: model.id
                }))
            ].filter(option =>
                !query || `${option.label} ${option.meta}`.toLowerCase().includes(query)).slice(0, 60);
            (0, __hordeExtractPorts__________.renderCompanionSearchResults)(results, options, option => {
                input.value = option.value;
                (0, __hordeExtractPorts__________.setCompanionSearchOpen)(input, results, false);
            }, definition.kind === 'embedding'
                ? 'No embedding model matches. You can still enter an exact custom model ID.'
                : 'No text model matches. You can still enter an exact custom model ID.');
            input.setAttribute('aria-expanded', 'true');
        };
        input.addEventListener('focus', render);
        input.addEventListener('input', render);
        input.addEventListener('keydown', event => {
            if (event.key === 'Escape') (0, __hordeExtractPorts__________.setCompanionSearchOpen)(input, results, false);
        });
        document.addEventListener('click', event => {
            if (!input.contains(event.target) && !results.contains(event.target)) {
                (0, __hordeExtractPorts__________.setCompanionSearchOpen)(input, results, false);
            }
        });
    });
}
return { normalizeProviderCatalogModel, getOpenRouterModels, verifyModelCapabilities, getSettingsProviderCatalog, getSettingsEmbeddingCatalog, setupCatalogModelSearchFields };
}
__hordeExtractRoot__________.HordeProviderCatalog = { create };
})(globalThis);
