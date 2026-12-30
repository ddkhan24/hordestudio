/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____________) {
function create(__hordeExtractPorts_____________) {
function companionTTSModelFallback(mode = '') {
    if (mode === 'local') return (0, __hordeExtractPorts_____________.LOCAL_TTS_MODEL_FALLBACK).id;
    if ((0, __hordeExtractPorts_____________.isGPTProtoProvider)()) return (0, __hordeExtractPorts_____________.GPTPROTO_TTS_MODEL_FALLBACK).id;
    if ((0, __hordeExtractPorts_____________.isNanoGPTProvider)()) return (0, __hordeExtractPorts_____________.NANOGPT_TTS_MODEL_FALLBACK).id;
    return (0, __hordeExtractPorts_____________.COMPANION_TTS_MODEL_FALLBACK);
}

function rankCompanionTTSModels(models) {
    const list = (Array.isArray(models) ? models : []).filter((0, __hordeExtractPorts_____________.isTTSCapableModel));
    if (!list.length) {
        const fallbacks = (0, __hordeExtractPorts_____________.isGPTProtoProvider)() ? [(0, __hordeExtractPorts_____________.GPTPROTO_TTS_MODEL_FALLBACK)]
            : (0, __hordeExtractPorts_____________.isNanoGPTProvider)() ? [(0, __hordeExtractPorts_____________.NANOGPT_TTS_MODEL_FALLBACK)]
            : (0, __hordeExtractPorts_____________.COMPANION_TTS_MODEL_FALLBACKS);
        fallbacks.forEach(fb =>
            list.push({ ...fb, architecture: fb.architecture || { output_modalities: ['speech'] } }));
    }
    return list.map(model => ({
        id: model.id,
        name: model.name || model.id,
        description: String(model.description || '').slice(0, 2000),
        supportedVoices: Array.isArray(model.supported_voices) ? model.supported_voices : [],
        supportedParameters: Array.isArray(model.supported_parameters)
            ? model.supported_parameters.map(value => String(value)) : [],
        pricing: isPlainObject(model.pricing) ? model.pricing : {}
    }));
}

function normalizeCompanionTTSProviderOptions(raw) {
    if (!isPlainObject(raw)) return {};
    const out = {};
    Object.entries(raw).slice(0, 20).forEach(([key, value]) => {
        if (!/^[a-zA-Z0-9_.-]{1,80}$/.test(key) || value == null || value === '') return;
        if (typeof value === 'string') out[key] = value.slice(0, 1000);
        else if (typeof value === 'boolean') out[key] = value;
        else if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
    });
    return out;
}

function companionTTSCapabilities(modelId, modelInfo = null, ttsMode = '') {
    const id = String(modelId || '').toLowerCase();
    const description = String(modelInfo?.description || '').toLowerCase();
    const supportedParameters = new Set(modelInfo?.supportedParameters || []);
    const gptprotoSpeech = (0, __hordeExtractPorts_____________.isGPTProtoProvider)();
    const nanoGPTSpeech = (0, __hordeExtractPorts_____________.isNanoGPTProvider)();
    const googlePCMOnly = id.startsWith('google/') && /tts|speech/.test(id);
    const localSpeech = ttsMode === 'local';
    const formats = localSpeech ? ['mp3', 'wav', 'pcm', 'ogg', 'opus', 'aac', 'flac']
        : gptprotoSpeech ? ['mp3']
        : nanoGPTSpeech ? ['mp3', 'wav', 'ogg', 'opus', 'aac', 'flac']
        : (googlePCMOnly ? ['pcm'] : ['mp3', 'pcm']);
    let providerSlug = '';
    if (id.startsWith('openai/')) providerSlug = 'openai';
    else if (id.startsWith('microsoft/')) providerSlug = 'azure';
    else if (id.startsWith('x-ai/')) providerSlug = 'x-ai';
    else if (id.startsWith('mistralai/')) providerSlug = 'mistral';
    else if (id.startsWith('hexgrad/')) providerSlug = 'deepinfra';
    else if (id.startsWith('google/')) providerSlug = 'google';
    const supportsSpeed = !gptprotoSpeech && (localSpeech || nanoGPTSpeech || supportedParameters.has('speed')
        || id.startsWith('openai/')
        || id.startsWith('microsoft/')
        || /\bspeed (?:control|multiplier)\b/.test(description));
    return {
        formats,
        preferredFormat: googlePCMOnly ? 'pcm' : 'mp3',
        sendsResponseFormat: !gptprotoSpeech,
        sampleRate: /\b48\s*khz\b/.test(description) ? 48000 : 24000,
        channels: 1,
        pcmEncoding: id.startsWith('mistralai/') ? 'float32le' : 's16le',
        supportsSpeed,
        providerSlug,
        providerOptionDefs: (0, __hordeExtractPorts_____________.COMPANION_TTS_PROVIDER_OPTION_DEFS)[providerSlug] || {}
    };
}

function populateCompanionTTSVoicePicker(companion, modelId, resetVoice = false) {
    const select = document.getElementById('cs-tts-voice');
    const custom = document.getElementById('cs-tts-voice-custom');
    const status = document.getElementById('cs-tts-voice-status');
    if (!select) return;
    const model = (0, __hordeExtractPorts_____________.companionTTSModelCatalog).find(item => item.id === modelId);
    const voices = (0, __hordeExtractPorts_____________.normalizeTTSVoiceOptions)(model?.supportedVoices, modelId);
    const current = resetVoice ? '' : String(companion?.ttsVoice || '');
    const selected = voices.some(voice => voice.value === current) ? current : (voices[0]?.value || '');
    select.innerHTML = voices.map(voice =>
        `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(voice.value)}" ${voice.value === selected ? 'selected' : ''}>${(0, __hordeExtractPorts_____________.escapeHTML)(voice.label)}</option>`
    ).join('') || '<option value="">Enter a custom voice ID below</option>';
    if (companion && selected) companion.ttsVoice = selected;
    if (custom) custom.value = current && !voices.some(voice => voice.value === current) ? current : '';
    if (status) {
        const modelName = model?.name || modelId || 'custom model';
        const voiceSummary = model?.supportedVoices?.length
            ? `${voices.length} voices advertised by ${modelName}.`
            : `${modelName} does not advertise a voice catalog; using the portable default. You can enter a provider voice ID below.`;
        const capabilities = (0, __hordeExtractPorts_____________.companionTTSCapabilities)(modelId, model, companion?.ttsMode);
        const format = companion.ttsResponseFormat === 'auto'
            ? capabilities.preferredFormat : companion.ttsResponseFormat;
        status.textContent = `${voiceSummary} Preferred audio: ${format === 'pcm' ? `PCM ${capabilities.sampleRate / 1000} kHz → WAV` : 'MP3'}.`;
    }
    (0, __hordeExtractPorts_____________.renderCompanionTTSAudioControls)(companion, modelId);
}

function buildCompanionTTSRequest(companion, text, modelInfo = null, formatOverride = '') {
    const model = companion.ttsModel || (0, __hordeExtractPorts_____________.companionTTSModelFallback)(companion.ttsMode);
    const capabilities = (0, __hordeExtractPorts_____________.companionTTSCapabilities)(model, modelInfo, companion.ttsMode);
    const requested = formatOverride
        || (companion.ttsResponseFormat && companion.ttsResponseFormat !== 'auto'
            ? companion.ttsResponseFormat : capabilities.preferredFormat);
    const responseFormat = capabilities.formats.includes(requested)
        ? requested : capabilities.preferredFormat;
    const body = {
        model,
        input: String(text || ''),
        voice: String(companion.ttsVoice || '').trim()
    };
    if (capabilities.sendsResponseFormat) body.response_format = responseFormat;
    if (capabilities.supportsSpeed) {
        body.speed = livingClamp(Number(companion.ttsSpeed) || 1, 0.5, 2);
    }
    const allowedOptions = capabilities.providerOptionDefs || {};
    const providerOptions = {};
    Object.entries((0, __hordeExtractPorts_____________.normalizeCompanionTTSProviderOptions)(companion.ttsProviderOptions)).forEach(([key, value]) => {
        if (allowedOptions[key]) providerOptions[key] = value;
    });
    if (capabilities.providerSlug && Object.keys(providerOptions).length) {
        body.provider = { options: { [capabilities.providerSlug]: providerOptions } };
    }
    return { body, capabilities, responseFormat };
}

function updateCompanionTTSRequestPreview(companion, modelInfo = null) {
    const preview = document.getElementById('cs-tts-request-preview');
    if (!preview) return;
    const { body } = (0, __hordeExtractPorts_____________.buildCompanionTTSRequest)(companion, '(sample text)', modelInfo);
    const visible = Object.entries(body)
        .filter(([key]) => key !== 'input')
        .map(([key, value]) => `${key}=${typeof value === 'object' ? JSON.stringify(value) : value}`);
    preview.textContent = `Request: ${visible.join(' · ')} · input`;
}

function renderCompanionTTSAudioControls(companion, modelId) {
    const formatSelect = document.getElementById('cs-tts-response-format');
    const speedInput = document.getElementById('cs-tts-speed');
    const speedWrap = document.getElementById('cs-tts-speed-wrap');
    const speedValue = document.getElementById('cs-tts-speed-value');
    const providerOptions = document.getElementById('cs-tts-provider-options');
    if (!formatSelect || !speedInput || !speedWrap || !providerOptions) return;
    const model = (0, __hordeExtractPorts_____________.companionTTSModelCatalog).find(item => item.id === modelId) || null;
    const capabilities = (0, __hordeExtractPorts_____________.companionTTSCapabilities)(modelId, model, companion?.ttsMode);
    const selectedFormat = capabilities.formats.includes(companion.ttsResponseFormat)
        ? companion.ttsResponseFormat : 'auto';
    formatSelect.innerHTML = [
        `<option value="auto" ${selectedFormat === 'auto' ? 'selected' : ''}>Automatic (${capabilities.preferredFormat.toUpperCase()})</option>`,
        ...capabilities.formats.map(format =>
            `<option value="${format}" ${selectedFormat === format ? 'selected' : ''}>${format === 'pcm' ? `PCM ${capabilities.sampleRate / 1000} kHz → WAV` : format.toUpperCase()}</option>`)
    ].join('');
    speedWrap.classList.toggle('hidden', !capabilities.supportsSpeed);
    speedInput.value = String(companion.ttsSpeed || 1);
    if (speedValue) speedValue.textContent = `${Number(companion.ttsSpeed || 1).toFixed(2)}×`;

    const optionDefs = capabilities.providerOptionDefs || {};
    providerOptions.classList.toggle('hidden', !Object.keys(optionDefs).length);
    providerOptions.innerHTML = Object.entries(optionDefs).length
        ? `<div class="vh-image-provider-heading">${(0, __hordeExtractPorts_____________.escapeHTML)(capabilities.providerSlug)} voice controls</div>`
            + Object.entries(optionDefs).map(([key, definition]) => `<div class="vh-image-parameter-field">
                <label class="form-label" for="cs-tts-provider-${(0, __hordeExtractPorts_____________.escapeHTML)(key)}">${(0, __hordeExtractPorts_____________.escapeHTML)(definition.label)}<small>provider-specific</small></label>
                <input id="cs-tts-provider-${(0, __hordeExtractPorts_____________.escapeHTML)(key)}" class="form-input"
                    data-tts-provider-option="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}"
                    type="${definition.kind === 'number' ? 'number' : 'text'}"
                    ${definition.min != null ? `min="${definition.min}"` : ''}
                    ${definition.max != null ? `max="${definition.max}"` : ''}
                    ${definition.step != null ? `step="${definition.step}"` : ''}
                    value="${companion.ttsProviderOptions[key] == null ? '' : (0, __hordeExtractPorts_____________.escapeHTML)(String(companion.ttsProviderOptions[key]))}"
                    placeholder="${(0, __hordeExtractPorts_____________.escapeHTML)(definition.placeholder || 'Provider default')}">
            </div>`).join('')
        : '';

    formatSelect.onchange = () => {
        companion.ttsResponseFormat = formatSelect.value;
        (0, __hordeExtractPorts_____________.updateCompanionTTSRequestPreview)(companion, model);
        (0, __hordeExtractPorts_____________.populateCompanionTTSVoicePicker)(companion, modelId);
    };
    speedInput.oninput = () => {
        companion.ttsSpeed = livingClamp(Number(speedInput.value) || 1, 0.5, 2);
        if (speedValue) speedValue.textContent = `${companion.ttsSpeed.toFixed(2)}×`;
        (0, __hordeExtractPorts_____________.updateCompanionTTSRequestPreview)(companion, model);
    };
    providerOptions.querySelectorAll('[data-tts-provider-option]').forEach(input => {
        input.oninput = () => {
            const key = input.dataset.ttsProviderOption;
            const definition = optionDefs[key];
            let value = input.value.trim();
            if (definition?.kind === 'number') {
                const number = Number(value);
                value = Number.isFinite(number)
                    ? livingClamp(number, definition.min ?? number, definition.max ?? number)
                    : '';
            }
            if (value === '') delete companion.ttsProviderOptions[key];
            else companion.ttsProviderOptions[key] = value;
            (0, __hordeExtractPorts_____________.updateCompanionTTSRequestPreview)(companion, model);
        };
    });
    (0, __hordeExtractPorts_____________.updateCompanionTTSRequestPreview)(companion, model);
}

function companionModelSupportsReasoning(model) {
    const params = Array.isArray(model?.supportedParams) ? model.supportedParams : [];
    return params.includes('reasoning') || params.includes('reasoning_effort')
        || params.includes('include_reasoning')
        || /(?:deepseek|[/_-]r1|[/_-]o[134](?:[/_.-]|$)|reason|think|qwq|kimi|minimax|aion)/i.test(model?.id || '');
}

function renderCompanionModelConfiguration(companion) {
    const effective = String(companion?.model || (0, __hordeExtractPorts_____________.state).globalSettings.defaultModel || '').trim();
    const model = (0, __hordeExtractPorts_____________.companionTextModelCatalog).find(item => item.id === effective);
    const knownParams = Array.isArray(model?.supportedParams) ? model.supportedParams : companion.supportedParams;
    const hasKnownParams = Array.isArray(knownParams) && knownParams.length > 0;
    const supported = new Set(knownParams || []);
    // A native tool receipt still has to fit beside the authored visible
    // message. Do not let the reply slider consume the model's entire output
    // window or otherwise-valid turns will be cut off halfway through state.
    const receiptReserve = companion.reasoning ? 3200 : 1800;
    const maximumVisible = model?.maxOutput
        ? Math.max(128, Number(model.maxOutput) - Math.min(receiptReserve, Math.floor(Number(model.maxOutput) * 0.65)))
        : 32768;
    let visibleCount = 0;
    Object.entries((0, __hordeExtractPorts_____________.COMPANION_PARAMETER_FIELDS)).forEach(([apiName, [inputId, field]]) => {
        const input = document.getElementById(inputId);
        if (input) input.value = companion[field];
        const wrapper = document.querySelector(`[data-cs-param="${apiName}"]`);
        const visible = (0, __hordeExtractPorts_____________.companionAllParamsUnlocked) || !hasKnownParams || supported.has(apiName);
        wrapper?.classList.toggle('unsupported', !visible);
        if (visible) visibleCount += 1;
    });

    const preset = document.getElementById('cs-model-preset');
    if (preset) preset.value = companion.modelPreset || 'natural';
    const reasoning = document.getElementById('cs-model-reasoning');
    const effort = document.getElementById('cs-model-reasoning-effort');
    if (reasoning) reasoning.checked = !!companion.reasoning;
    if (effort) effort.value = companion.reasoningEffort || 'auto';
    const reasoningSupported = (0, __hordeExtractPorts_____________.companionAllParamsUnlocked) || (0, __hordeExtractPorts_____________.companionModelSupportsReasoning)(model || { id: effective, supportedParams: knownParams });
    document.getElementById('cs-reasoning-section')?.classList.toggle('hidden', !reasoningSupported);
    document.getElementById('cs-reasoning-effort-row')?.classList.toggle('hidden', !companion.reasoning);

    const context = document.getElementById('cs-model-context-size');
    if (context) globalThis.HordeContextControls.setContextBudget(context, companion.contextSize || 8192,
        model?.contextLength, 131072);
    (0, __hordeExtractPorts_____________.updateCompanionContextControl)(companion, false);

    const maxTokens = document.getElementById('cs-model-max-tokens');
    if (maxTokens) {
        maxTokens.max = String(Math.max(maximumVisible, Number(companion.maxTokens) || 0));
        maxTokens.value = String(companion.maxTokens);
        maxTokens.title = model?.maxOutput ? `Model output window ${Number(model.maxOutput).toLocaleString()} tokens, including private engine output.` : 'Model output window unknown.';
    }
    const summary = document.getElementById('cs-param-support-summary');
    if (summary) {
        summary.textContent = (0, __hordeExtractPorts_____________.companionAllParamsUnlocked)
            ? 'All parameters unlocked'
            : hasKnownParams
                ? `${visibleCount} supported controls`
                : 'Support metadata unavailable';
    }
}

function updateCompanionContextControl(companion, savePreference = true) {
    const input = document.getElementById('cs-model-context-size');
    const value = document.getElementById('cs-model-context-size-value');
    const note = document.getElementById('cs-model-context-note');
    if (!input) return;
    const contextSize = livingClamp(parseInt(input.value) || 8192, 2048, parseInt(input.max) || 2000000);
    if (savePreference) companion.contextSize = contextSize;
    if (value) value.textContent = contextSize.toLocaleString();
    const physicalLimit = Number(input.dataset.modelContextLimit);
    const capacity = physicalLimit ? ` Model window ${physicalLimit.toLocaleString()} tokens${contextSize > physicalLimit ? ' caps requests at that size' : ''}.`
        : ' Model window unknown.';
    const advice = contextSize < 8192
        ? 'Short window — older conversation falls out sooner.'
        : contextSize < 32768
            ? 'Balanced for long-running personal conversations.'
            : 'Large window — more history, latency, and input-token cost.';
    if (note) note.textContent = advice + capacity;
}

function applyCompanionModelPreset(companion, presetId) {
    const values = (0, __hordeExtractPorts_____________.COMPANION_MODEL_PRESETS)[presetId];
    if (!values) {
        companion.modelPreset = 'custom';
        return;
    }
    Object.assign(companion, values, { modelPreset: presetId });
    (0, __hordeExtractPorts_____________.renderCompanionModelConfiguration)(companion);
}

function isCompanionTextCapableModel(model) {
    if (!model || typeof model.id !== 'string') return false;
    const outputs = (0, __hordeExtractPorts_____________.modelOutputModalities)(model);
    if (outputs.length) return outputs.includes('text');
    const id = model.id.toLowerCase();
    return !/(?:^|[/._-])(?:embedding|embed|rerank|moderation|whisper|transcrib|tts|speech|voice|image|video)(?:$|[/._-])/i.test(id);
}

function rankCompanionTextModels(models) {
    return (Array.isArray(models) ? models : [])
        .filter((0, __hordeExtractPorts_____________.isCompanionTextCapableModel))
        .map(model => {
            const parameters = Array.isArray(model.supported_parameters)
                ? model.supported_parameters.map(value => String(value)) : [];
            const tools = parameters.includes('tools') || parameters.includes('tool_choice');
            const json = parameters.includes('response_format') || parameters.includes('structured_outputs');
            const promptPrice = Number(model?.pricing?.prompt);
            const inputModalities = Array.isArray(model?.architecture?.input_modalities)
                ? model.architecture.input_modalities.map(value => String(value).toLowerCase())
                : ['text'];
            return {
                id: model.id,
                name: model.name || model.id,
                contextLength: Number(model.context_length) || 0,
                supportsTools: tools,
                supportsJSON: json,
                capabilitiesKnown: parameters.length > 0,
                supportedParams: parameters,
                inputModalities,
                promptPrice: Number.isFinite(promptPrice) && promptPrice >= 0 ? promptPrice : null,
                description: String(model.description || ''),
                maxOutput: Number(model?.top_provider?.max_completion_tokens || model.max_output_tokens) || 0
            };
        })
        .sort((a, b) =>
            Number(b.supportsTools) - Number(a.supportsTools)
            || Number(b.supportsJSON) - Number(a.supportsJSON)
            || (a.promptPrice ?? Number.POSITIVE_INFINITY) - (b.promptPrice ?? Number.POSITIVE_INFINITY)
            || a.name.localeCompare(b.name));
}

function rankCompanionObserverModels(models) {
    return [...(Array.isArray(models) ? models : [])].sort((left, right) => {
        const structuredLeft = Number(left.supportsTools) + Number(left.supportsJSON);
        const structuredRight = Number(right.supportsTools) + Number(right.supportsJSON);
        const size = model => {
            const match = `${model.id} ${model.name}`.match(/(?:^|[^\d])(\d+(?:\.\d+)?)\s*[bB](?:[^\w]|$)/);
            return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
        };
        return structuredRight - structuredLeft
            || (left.promptPrice ?? Number.POSITIVE_INFINITY) - (right.promptPrice ?? Number.POSITIVE_INFINITY)
            || size(left) - size(right)
            || left.name.localeCompare(right.name);
    });
}

function updateCompanionObserverModelOptions(companion, catalog = (0, __hordeExtractPorts_____________.companionTextModelCatalog)) {
    const list = document.getElementById('cs-observer-model-options');
    const input = document.getElementById('cs-observer-model');
    const hint = document.getElementById('cs-observer-model-hint');
    if (!list || !input || !hint) return;
    const ranked = (0, __hordeExtractPorts_____________.rankCompanionObserverModels)(catalog);
    const recommended = ranked.find(model => model.supportsTools || model.supportsJSON) || ranked[0] || null;
    list.innerHTML = ranked.slice(0, 80).map(model => {
        const traits = [model.supportsTools ? 'Tools' : '', model.supportsJSON ? 'JSON' : '',
            model.inputModalities.includes('image') ? 'Vision' : '', (0, __hordeExtractPorts_____________.companionTextModelPriceLabel)(model.promptPrice)]
            .filter(Boolean).join(' · ');
        return `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(model.id)}" label="${(0, __hordeExtractPorts_____________.escapeHTML)(`${model.name}${traits ? ` · ${traits}` : ''}`)}"></option>`;
    }).join('');
    if (!companion.observerModel && recommended) input.placeholder = `Recommended: ${recommended.id}`;
    hint.textContent = recommended
        ? `Recommended for private state: ${recommended.name}. Structured-output models are ranked first, then lower input cost and size. Blank inherits the Life Architect or conversation model.`
        : 'Use a small, fast model with reliable tool/JSON output. Blank inherits the Life Architect or conversation model.';
}

function companionTextModelPriceLabel(price) {
    if (!Number.isFinite(price)) return '';
    const perMillion = price * 1000000;
    if (perMillion === 0) return 'Free input';
    return `$${perMillion < 0.01 ? perMillion.toFixed(4) : perMillion.toFixed(2)}/M input`;
}

function updateCompanionInputCapabilityControls(companion, catalog = (0, __hordeExtractPorts_____________.companionTextModelCatalog)) {
    const image = document.getElementById('cs-model-input-image');
    const audio = document.getElementById('cs-model-input-audio');
    const hint = document.getElementById('cs-model-input-hint');
    if (!image || !audio) return;
    const effective = String(companion?.model || (0, __hordeExtractPorts_____________.state).globalSettings.defaultModel || '').trim();
    const info = catalog.find(model => model.id === effective);
    const modalities = info?.inputModalities || companion?.inputModalities || ['text'];
    image.checked = modalities.includes('image');
    audio.checked = modalities.includes('audio');
    image.disabled = !!info;
    audio.disabled = !!info;
    if (hint) hint.textContent = info
        ? `Locked to capabilities reported by ${info.name || info.id}.`
        : 'This model is not in the live catalog. Declare its media inputs manually only when its API supports them.';
}

function updateCompanionTextModelPresentation(companion, catalog = (0, __hordeExtractPorts_____________.companionTextModelCatalog)) {
    const textProvider = (0, __hordeExtractPorts_____________.companionTextProviderId)(companion);
    const configured = String(companion?.model || '').trim();
    const effective = configured || (0, __hordeExtractPorts_____________.state).globalSettings.defaultModel || '';
    const info = catalog.find(model => model.id === effective);
    const activeName = document.getElementById('cs-model-active-name');
    const activeId = document.getElementById('cs-model-active-id');
    const badges = document.getElementById('cs-model-active-badges');
    const hidden = document.getElementById('cs-text-model');
    const provider = document.getElementById('cs-model-provider-badge');
    if (activeName) activeName.textContent = info?.name || (configured ? configured : 'Global default');
    if (activeId) activeId.textContent = effective || 'No global model configured';
    if (hidden) hidden.value = configured;
    if (provider) provider.textContent = (0, __hordeExtractPorts_____________.providerDisplayName)(textProvider);
    if (badges) {
        const items = [
            !configured ? '<span class="vh-model-badge">Global default</span>' : '',
            info?.supportsTools
                ? '<span class="vh-model-badge good">Tools supported</span>'
                : (info?.capabilitiesKnown ? '<span class="vh-model-badge warn">No tool support listed</span>' : ''),
            info?.supportsJSON ? '<span class="vh-model-badge good">Structured output</span>' : '',
            info?.inputModalities?.includes('image') ? '<span class="vh-model-badge good">Player photos</span>' : '',
            info?.inputModalities?.includes('audio') ? '<span class="vh-model-badge good">Player voice notes</span>' : '',
            info?.contextLength ? `<span class="vh-model-badge">${Math.round(info.contextLength / 1000)}k context</span>` : '',
            (0, __hordeExtractPorts_____________.companionTextModelPriceLabel)(info?.promptPrice)
                ? `<span class="vh-model-badge">${(0, __hordeExtractPorts_____________.escapeHTML)((0, __hordeExtractPorts_____________.companionTextModelPriceLabel)(info.promptPrice))}</span>` : ''
        ].filter(Boolean);
        badges.innerHTML = items.join('');
    }
    (0, __hordeExtractPorts_____________.updateCompanionInputCapabilityControls)(companion, catalog);
}

function updateCompanionTextModelStatus(companion, catalog = []) {
    const status = document.getElementById('cs-text-model-status');
    if (!status) return;
    const selected = String(companion?.model || '').trim();
    const effective = selected || (0, __hordeExtractPorts_____________.state).globalSettings.defaultModel || '(not configured)';
    const info = catalog.find(model => model.id === effective);
    const capability = info
        ? (info.supportsTools
            ? ' · tool calling advertised'
            : (info.capabilitiesKnown
                ? ' · tool support not advertised; Virtual Human actions may be unavailable'
                : ' · provider catalog does not report tool capabilities'))
        : '';
    status.textContent = `${catalog.length} text models from ${(0, __hordeExtractPorts_____________.providerDisplayName)((0, __hordeExtractPorts_____________.companionTextProviderId)(companion))} · effective model: ${effective}${capability}`;
    (0, __hordeExtractPorts_____________.updateCompanionTextModelPresentation)(companion, catalog);
    (0, __hordeExtractPorts_____________.renderCompanionModelConfiguration)(companion);
}

function renderCompanionTextModelResults(companion) {
    const results = document.getElementById('cs-text-model-results');
    const search = document.getElementById('cs-text-model-search');
    if (!results) return;
    const query = String(search?.value || '').trim().toLowerCase();
    const matches = (0, __hordeExtractPorts_____________.companionTextModelCatalog).filter(model =>
        !query || `${model.name} ${model.id} ${model.description}`.toLowerCase().includes(query)
    );
    const visible = matches.slice(0, 100);
    if (!visible.length) {
        results.innerHTML = '<div class="vh-model-empty">No catalog match. Enter an exact ID in the custom model field. NanoGPT visibility may be restricted by your account’s Models settings.</div>';
    } else {
        results.innerHTML = visible.map(model => {
            const selected = String(companion.model || '').trim() === model.id;
            const price = (0, __hordeExtractPorts_____________.companionTextModelPriceLabel)(model.promptPrice);
            return `<button class="vh-model-option${selected ? ' selected' : ''}" type="button" role="option" aria-selected="${selected}" data-companion-text-model="${(0, __hordeExtractPorts_____________.escapeHTML)(model.id)}">
                <span class="vh-model-option-head">
                    <strong title="${(0, __hordeExtractPorts_____________.escapeHTML)(model.name)}">${(0, __hordeExtractPorts_____________.escapeHTML)(model.name)}</strong>
                    <span class="vh-model-check" aria-hidden="true">✓</span>
                </span>
                <code title="${(0, __hordeExtractPorts_____________.escapeHTML)(model.id)}">${(0, __hordeExtractPorts_____________.escapeHTML)(model.id)}</code>
                <span class="vh-model-option-meta">
                    ${model.supportsTools ? '<span>Tools</span>' : ''}
                    ${model.supportsJSON ? '<span>JSON</span>' : ''}
                    ${model.inputModalities.includes('image') ? '<span>Vision</span>' : ''}
                    ${model.inputModalities.includes('audio') ? '<span>Audio input</span>' : ''}
                    ${model.contextLength ? `<span>${Math.round(model.contextLength / 1000)}k context</span>` : ''}
                    ${price ? `<span>${(0, __hordeExtractPorts_____________.escapeHTML)(price)}</span>` : ''}
                </span>
            </button>`;
        }).join('');
        results.querySelectorAll('[data-companion-text-model]').forEach(button => {
            button.onclick = () => {
                const liveCompanion = (0, __hordeExtractPorts_____________.getCompanion)((0, __hordeExtractPorts_____________.state).editingCompanionId);
                if (!liveCompanion) return;
                const selectedModel = (0, __hordeExtractPorts_____________.companionTextModelCatalog).find(model => model.id === button.dataset.companionTextModel);
                liveCompanion.model = selectedModel?.id || button.dataset.companionTextModel || '';
                liveCompanion.supportedParams = selectedModel?.supportedParams || [];
                liveCompanion.inputModalities = selectedModel?.inputModalities || ['text'];
                const custom = document.getElementById('cs-text-model-custom');
                if (custom) custom.value = '';
                (0, __hordeExtractPorts_____________.renderCompanionTextModelResults)(liveCompanion);
                (0, __hordeExtractPorts_____________.updateCompanionTextModelStatus)(liveCompanion, (0, __hordeExtractPorts_____________.companionTextModelCatalog));
            };
        });
    }
    const status = document.getElementById('cs-text-model-status');
    if (status && query) {
        status.textContent = `${matches.length} of ${(0, __hordeExtractPorts_____________.companionTextModelCatalog).length} text models match “${query}”.`;
    }
    (0, __hordeExtractPorts_____________.updateCompanionObserverModelOptions)(companion, (0, __hordeExtractPorts_____________.companionTextModelCatalog));
}

async function populateCompanionTextModelPicker(companion, force = false) {
    const textProvider = (0, __hordeExtractPorts_____________.companionTextProviderId)(companion);
    const selectedInput = document.getElementById('cs-text-model');
    const custom = document.getElementById('cs-text-model-custom');
    const status = document.getElementById('cs-text-model-status');
    const search = document.getElementById('cs-text-model-search');
    if (!selectedInput || !custom || !status) return;
    status.textContent = `Loading text models from ${(0, __hordeExtractPorts_____________.providerDisplayName)(textProvider)}…`;
    let ranked = [];
    try {
        ranked = (0, __hordeExtractPorts_____________.rankCompanionTextModels)(
            await (0, __hordeExtractPorts_____________.getCompanionOutputModels)('text', force, textProvider));
    }
    catch (error) { console.warn('Could not load Virtual Human text models:', error); }
    if ((0, __hordeExtractPorts_____________.state).editingCompanionId !== companion.id || (0, __hordeExtractPorts_____________.companionTextProviderId)(companion) !== textProvider) return;
    __hordeExtractPorts_____________.companionTextModelCatalog = ranked;
    __hordeExtractPorts_____________.companionTextModelCatalogProvider = textProvider;

    let chosen = String(companion.model || '').trim();
    if (!chosen && companion.textProvider !== 'provider' && ranked[0]) {
        chosen = ranked[0].id;
        companion.model = chosen;
    }
    const catalogChoice = ranked.some(model => model.id === chosen);
    const effectiveCatalogModel = ranked.find(model => model.id === (chosen || (0, __hordeExtractPorts_____________.state).globalSettings.defaultModel));
    if (effectiveCatalogModel) {
        companion.supportedParams = effectiveCatalogModel.supportedParams || [];
        companion.inputModalities = effectiveCatalogModel.inputModalities || ['text'];
    }
    selectedInput.value = catalogChoice ? chosen : '';
    custom.value = chosen && !catalogChoice ? chosen : '';
    if (search) search.value = '';
    (0, __hordeExtractPorts_____________.renderCompanionTextModelResults)(companion);
    (0, __hordeExtractPorts_____________.updateCompanionTextModelStatus)(companion, ranked);
}

async function refreshCompanionInputCapabilities(companion, force = false) {
    if (!companion?.id) return false;
    const provider = (0, __hordeExtractPorts_____________.companionTextProviderId)(companion);
    const effectiveModel = String(companion.model || (0, __hordeExtractPorts_____________.state).globalSettings.defaultModel || '').trim();
    if (!effectiveModel) return false;
    const refreshKey = `${provider}|${effectiveModel}|${force ? 'force' : 'cached'}`;
    if ((0, __hordeExtractPorts_____________.companionCapabilityRefreshes).has(refreshKey)) {
        return (0, __hordeExtractPorts_____________.companionCapabilityRefreshes).get(refreshKey);
    }
    const request = (async () => {
        try {
            const catalog = (0, __hordeExtractPorts_____________.rankCompanionTextModels)(await (0, __hordeExtractPorts_____________.getCompanionOutputModels)('text', force, provider));
            const match = catalog.find(model => model.id === effectiveModel);
            if (!match) return false;
            const nextModalities = Array.isArray(match.inputModalities) && match.inputModalities.length
                ? [...new Set(match.inputModalities)] : ['text'];
            const changed = JSON.stringify(nextModalities) !== JSON.stringify(companion.inputModalities || ['text'])
                || JSON.stringify(match.supportedParams || []) !== JSON.stringify(companion.supportedParams || []);
            companion.inputModalities = nextModalities;
            companion.supportedParams = match.supportedParams || [];
            if (changed) await (0, __hordeExtractPorts_____________.saveState)();
            return changed;
        } catch (error) {
            console.warn('Could not refresh Virtual Human input capabilities:', error);
            return false;
        } finally {
            (0, __hordeExtractPorts_____________.companionCapabilityRefreshes).delete(refreshKey);
        }
    })();
    (0, __hordeExtractPorts_____________.companionCapabilityRefreshes).set(refreshKey, request);
    return request;
}

function companionMcpSchema(tool) {
    const root = tool?.inputSchema || {};
    const nested = root.properties?.params;
    return nested?.properties ? { schema: nested, wrapper: 'params' } : { schema: root, wrapper: '' };
}

function companionMcpReferenceValue(value, descriptor, key) {
    if (key === 'medias') {
        if (!/^(?:https:\/\/|data:image\/)/i.test(value)) throw new Error('This tool needs an image reference.');
        return [{ role: 'image', value }];
    }
    const item = descriptor.type === 'array' ? descriptor.items || {} : descriptor;
    if (key === 'references' && item.properties?.identifier && item.properties?.type?.enum?.includes('image')) return [{ type: 'image', identifier: value }];
    let mapped = value;
    if (item.type === 'object' || item.properties) {
        const field = ['url', 'image_url', 'imageUrl', 'uri'].find(name => item.properties?.[name]);
        if (!field) throw new Error(`Reference field ${key} has an unsupported object schema. No generation was submitted.`);
        mapped = { [field]: value };
        for (const required of item.required || []) {
            if (required === field) continue;
            if (item.properties?.[required]?.default !== undefined) mapped[required] = item.properties[required].default;
            else throw new Error(`Reference ${key} requires ${required}; automatic mapping is unavailable.`);
        }
    }
    return descriptor.type === 'array' ? [mapped] : mapped;
}

function companionMcpImageToolScore(tool) {
    // Descriptions mention other tools and modalities; never classify by them.
    const name = String(tool?.name || '').replace(/[_-]/g, ' ').toLowerCase();
    if (/\b(video|audio|svg|batch|estimate|list|search|show|library|design|crop|resize|upscale|retouch|expand|remove)\b/.test(name)) return 0;
    const properties = (0, __hordeExtractPorts_____________.companionMcpSchema)(tool).schema.properties || {};
    return /\b(image|images|photo|portrait)\b/.test(name)
        && /\b(generate|create|render|variations)\b/.test(name)
        && (0, __hordeExtractPorts_____________.COMPANION_MCP_PROMPT_KEYS).some(key => properties[key]) ? 20 : 0;
}

function companionMcpImageTools(tools) {
    return (Array.isArray(tools) ? tools : [])
        .map(tool => ({ ...tool, _imageScore: (0, __hordeExtractPorts_____________.companionMcpImageToolScore)(tool) }))
        .filter(tool => tool._imageScore > 0 && typeof tool.name === 'string')
        .sort((a, b) => b._imageScore - a._imageScore || a.name.localeCompare(b.name));
}

function companionMcpTool(companion) {
    const catalog = (0, __hordeExtractPorts_____________.companionMcpToolCatalog)[companion.imageSource] || [];
    const original = catalog.find(tool => tool.name === companion.mcpImageTool);
    if (!original) return null;
    const tool = (0, __hordeExtractPorts_____________.safeJsonClone)(original);
    const { schema, wrapper } = (0, __hordeExtractPorts_____________.companionMcpSchema)(tool);
    const modelKey = ['model', 'model_id', 'modelId', 'mode'].find(key => schema.properties?.[key]);
    if (modelKey && tool._models?.length) {
        const saved = companion.mcpImageArguments || {};
        const selected = (wrapper ? saved[wrapper]?.[modelKey] : '') || saved[modelKey];
        schema.properties[modelKey].enum = [...new Set([...tool._models.map(model => model.id), ...(selected ? [selected] : [])])];
        const model = tool._models.find(model => model.id === selected);
        if (model) {
            for (const [key, values] of Object.entries({aspectRatio:model.aspectRatios, resolution:model.resolutions, quality:model.qualities})) {
                if (schema.properties[key] && values?.length) schema.properties[key].enum = values;
            }
            for (const parameter of model.parameters || []) {
                if (!parameter.name || schema.properties[parameter.name]) continue;
                schema.properties[parameter.name] = {
                    type: ({bool:'boolean', string_array:'array'})[parameter.type] || parameter.type || 'string',
                    ...(parameter.options ? {enum:parameter.options} : {}),
                    ...(parameter.default !== undefined ? {default:parameter.default} : {}),
                    minimum:parameter.min, maximum:parameter.max, description:parameter.description
                };
                if (parameter.required === 'required') schema.required = [...new Set([...(schema.required || []), parameter.name])];
            }
            if (model.aspect_ratios?.length && schema.properties.aspect_ratio) schema.properties.aspect_ratio.enum = model.aspect_ratios;
        }
    }
    return tool;
}

function companionMcpResultData(result) {
    if (isPlainObject(result?.structuredContent)) return result.structuredContent;
    for (const item of result?.content || []) {
        if (item.type !== 'text') continue;
        try { const data = JSON.parse(item.text); if (isPlainObject(data)) return data; } catch (_) { /* Non-JSON tool commentary. */ }
    }
    return result || {};
}

function companionMagnificModels(result) {
    const text = (result?.content || []).filter(item => item.type === 'text').map(item => item.text).join('\n');
    const header = /^models\[(\d+)\]:\s*$/m.exec(text);
    if (!header) throw new Error('Magnific returned an unrecognized model catalog.');
    const models = [];
    let current;
    const scalar = value => { try { return JSON.parse(value); } catch (_) { return value; } };
    for (const line of text.split('\n')) {
        const start = /^  - slug: (.+)$/.exec(line);
        if (start) { current = {id:scalar(start[1])}; models.push(current); continue; }
        if (!current) continue;
        const field = /^    (name|supportsReferences|referenceTypes|aspectRatios|resolutions|qualities)(?:\[(\d+)\])?: (.*)$/.exec(line);
        if (!field) continue;
        const values = field[3].match(/"(?:[^"\\]|\\.)*"|[^,]+/g) || [];
        current[field[1]] = field[2] !== undefined ? values.map(value => scalar(value.trim())) : scalar(field[3]);
        if (field[2] !== undefined && current[field[1]].length !== Number(field[2])) throw new Error('Magnific returned a malformed model parameter list.');
    }
    if (models.length !== Number(header[1])) throw new Error('Magnific model catalog was incomplete. Refresh tools.');
    return models;
}

async function companionMcpDiscoverModels(provider, tools) {
    const entry = tools.find(tool => /^(?:higgsfield_)?(?:images_)?models_list$/.test(tool.name));
    if (!entry) return [];
    const { schema, wrapper } = (0, __hordeExtractPorts_____________.companionMcpSchema)(entry);
    const properties = schema.properties || {};
    const models = [];
    const seen = new Set();
    let cursor = '';
    for (let page = 0; page < 50; page++) {
        const args = {};
        if (properties.type) args.type = 'image';
        if (properties.limit) args.limit = 50;
        const cursorKey = ['after', 'cursor', 'page_token'].find(key => properties[key]);
        if (cursor && cursorKey) args[cursorKey] = cursor;
        const response = await (0, __hordeExtractPorts_____________.mcpBridgeRequest)(`/providers/${provider}/call`, {
            method:'POST', body:{tool:entry.name, arguments:wrapper ? {[wrapper]:args} : args}, timeoutMs:45000
        });
        const data = (0, __hordeExtractPorts_____________.companionMcpResultData)(response.result);
        if (provider === 'magnific' && !data.items && !data.models && !data.error) return (0, __hordeExtractPorts_____________.companionMagnificModels)(response.result);
        if (data.error) throw new Error(String(data.error));
        const items = data.items || data.models || [];
        if (!Array.isArray(items)) throw new Error('The provider returned an unsupported model catalog.');
        for (const item of items) if (item?.id && (!item.output_type || item.output_type === 'image')) models.push(item);
        cursor = data.next_page_token || data.nextCursor || data.next_cursor || '';
        if (!cursor) return models;
        if (!cursorKey || seen.has(cursor)) throw new Error('The provider model catalog could not be fully paginated.');
        seen.add(cursor);
    }
    throw new Error('The provider model catalog exceeded its page limit.');
}

function updateCompanionImageSourceUI(companion) {
    const source = ['provider', 'openrouter', 'gptproto', 'nanogpt', 'fal', 'local', 'local_image', 'comfyui', 'gemini', 'higgsfield', 'magnific'].includes(companion.imageSource)
        ? companion.imageSource : 'provider';
    const isMcp = ['higgsfield', 'magnific'].includes(source);
    const isComfy = source === 'comfyui';
    const select = document.getElementById('cs-image-source');
    const description = document.getElementById('cs-image-source-description');
    const providerControls = document.getElementById('cs-provider-image-controls');
    const mcpControls = document.getElementById('cs-mcp-image-controls');
    if (select) select.value = source;
    providerControls?.classList.toggle('hidden', isMcp || isComfy || source==='gemini');
    let google=document.getElementById('cs-google-image-controls');
    if(!google){google=document.createElement('div');google.id='cs-google-image-controls';google.className='form-group';select?.parentElement?.append(google);}
    google.classList.toggle('hidden',source!=='gemini');
    if(source==='gemini'){
        google.innerHTML='<label>Google image model<input class="form-input" data-model placeholder="gemini-2.5-flash-image"></label><label>Google AI Studio API key<input class="form-input" data-key type="password" autocomplete="off" placeholder="Blank keeps the saved key"></label><button type="button" class="tool-btn">Save Google image connection</button><p role="status"></p>';
        const model=google.querySelector('[data-model]'),key=google.querySelector('[data-key]'),button=google.querySelector('button'),status=google.querySelector('[role=status]');
        model.value=companion.imageModel||'gemini-2.5-flash-image';model.oninput=()=>{companion.imageModel=model.value.trim();};
        button.onclick=async()=>{button.disabled=true;status.textContent='Saving…';try{const timeline=(0, __hordeExtractPorts_____________.getActiveCompanionTimeline)(companion.id),call=(path,options)=>timeline?.vh2&&typeof vh2Request==='function'?vh2Request(timeline,path,options):(0, __hordeExtractPorts_____________.mcpBridgeRequest)(path,options);const saved=await call('/vh2/image-provider?scope='+encodeURIComponent('horde:'+companion.id));await call('/vh2/image-provider',{method:'POST',body:{scope:'horde:'+companion.id,provider:'gemini',model:model.value.trim(),apiKey:key.value,enabled:saved.provider==='gemini'&&saved.enabled===true,dailyLimit:saved.dailyLimit??100,explicitDailyLimit:saved.explicitDailyLimit??100,maxReferences:/gemini-2\.5/.test(model.value)?3:14}});companion.imageModel=model.value.trim();key.value='';await (0, __hordeExtractPorts_____________.saveState)();status.textContent=timeline?.vh2?.hostId?'Google image connection saved on the private host.':'Google image connection saved.';}catch(error){status.textContent=error.message;}finally{button.disabled=false;}};
    }
    mcpControls?.classList.toggle('hidden', !isMcp);
    const textProvider = (0, __hordeExtractPorts_____________.providerDisplayName)((0, __hordeExtractPorts_____________.companionTextProviderId)(companion));
    const photoProvider = source === 'provider'
        ? (0, __hordeExtractPorts_____________.providerDisplayName)((0, __hordeExtractPorts_____________.companionImageProviderId)(companion))
        : source === 'openrouter' ? 'OpenRouter'
        : source === 'gptproto' ? 'GPTProto'
        : source === 'nanogpt' ? 'NanoGPT'
        : source === 'fal' ? 'Fal'
        : source === 'local' ? (0, __hordeExtractPorts_____________.providerDisplayName)((0, __hordeExtractPorts_____________.companionImageProviderId)(companion))
        : source === 'local_image' ? 'local image server'
        : source === 'comfyui' ? `ComfyUI · ${(0, __hordeExtractPorts_____________.activeComfyWorkflowProfile)()?.name || 'active workflow'}`
        : (0, __hordeExtractPorts_____________.HORDE_MCP_PROVIDERS)[source]?.label || source;
    if (description) description.textContent = source === 'comfyui'
        ? `Text: ${textProvider} · Photos: ${photoProvider}, through the localhost bridge.`
        : source === 'local_image'
            ? `Text: ${textProvider} · Photos: the separate OpenAI-compatible local image endpoint.`
        : !isMcp
            ? `Text: ${textProvider} · Photos: ${photoProvider}. These routes are independent.`
        : `Text: ${textProvider} · Photos: ${photoProvider} through the localhost MCP bridge.`;
    const label = document.getElementById('cs-mcp-image-provider-label');
    if (label && isMcp) {
        label.textContent = `${(0, __hordeExtractPorts_____________.HORDE_MCP_PROVIDERS)[source].label} · tool schemas are discovered live from the connected account.`;
    }
}

function companionMcpArgumentValue(raw, schema) {
    const text = String(raw ?? '').trim();
    if (!text) return undefined;
    if (schema?.type === 'integer') return Math.round(Number(text));
    if (schema?.type === 'number') return Number(text);
    if (schema?.type === 'boolean') return text === 'true';
    if (schema?.type === 'array' || schema?.type === 'object') {
        try { return JSON.parse(text); } catch (error) { return undefined; }
    }
    return text.slice(0, 10000);
}

function renderCompanionMcpToolSchema(companion) {
    const tool = (0, __hordeExtractPorts_____________.companionMcpTool)(companion);
    const controls = document.getElementById('cs-mcp-schema-controls');
    const description = document.getElementById('cs-mcp-tool-description');
    const preview = document.getElementById('cs-mcp-request-preview');
    if (!controls || !description || !preview) return;
    if (!tool) {
        controls.innerHTML = '';
        description.textContent = companion.mcpImageTool
            ? 'The selected tool is no longer advertised by this provider. Refresh and choose another.'
            : 'Choose an image tool. Horde Studio will map the scene prompt and generation reference automatically.';
        preview.textContent = 'No MCP tool selected.';
        return;
    }
    description.textContent = `${tool.title || tool.name}. Choose the model and output settings below. Reference mapping is shown in the request summary.`;
    const { schema, wrapper } = (0, __hordeExtractPorts_____________.companionMcpSchema)(tool);
    const properties = isPlainObject(schema.properties) ? schema.properties : {};
    const required = new Set(Array.isArray(schema.required) ? schema.required : []);
    const automatic = new Set([...(0, __hordeExtractPorts_____________.COMPANION_MCP_PROMPT_KEYS), ...(0, __hordeExtractPorts_____________.COMPANION_MCP_REFERENCE_KEYS)]);
    controls.innerHTML = Object.entries(properties)
        .filter(([key]) => !automatic.has(key))
        .sort(([a], [b]) => (['model', 'model_id', 'modelId', 'mode'].includes(b) ? 1 : 0) - (['model', 'model_id', 'modelId', 'mode'].includes(a) ? 1 : 0) || (required.has(b) ? 1 : 0) - (required.has(a) ? 1 : 0))
        .map(([key, rawDescriptor]) => {
            const descriptor = isPlainObject(rawDescriptor) ? rawDescriptor : {};
            const id = `cs-mcp-arg-${key.replace(/[^a-z0-9_-]/gi, '-')}`;
            const label = descriptor.title || key.replace(/[_-]+/g, ' ');
            const selected = (wrapper ? companion.mcpImageArguments?.[wrapper]?.[key] : undefined) ?? companion.mcpImageArguments?.[key];
            const note = required.has(key) ? 'required' : 'optional';
            if (['model', 'model_id', 'modelId', 'mode'].includes(key) && Array.isArray(descriptor.enum)) {
                return `<div class="vh-mcp-schema-field wide"><label class="form-label" for="${id}">Generation model <small>${note}</small></label>
                    <input id="${id}" class="form-input" list="${id}-options" data-mcp-argument="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}" value="${(0, __hordeExtractPorts_____________.escapeHTML)(String(selected ?? descriptor.default ?? ''))}" placeholder="Search by model name or ID…">
                    <datalist id="${id}-options">${descriptor.enum.map(value => `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(String(value))}">${(0, __hordeExtractPorts_____________.escapeHTML)(tool._models?.find(model => model.id === value)?.name || String(value))}</option>`).join('')}</datalist></div>`;
            }
            if (Array.isArray(descriptor.enum)) {
                return `<div class="vh-mcp-schema-field">
                    <label class="form-label" for="${id}">${(0, __hordeExtractPorts_____________.escapeHTML)(label)} <small>${note}</small></label>
                    <select id="${id}" class="form-select" data-mcp-argument="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}">
                        <option value="">${required.has(key) ? 'Choose a value' : 'Provider default'}</option>
                        ${descriptor.enum.map(value => `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(String(value))}" ${String(selected ?? descriptor.default ?? '') === String(value) ? 'selected' : ''}>${(0, __hordeExtractPorts_____________.escapeHTML)(tool._models?.find(model => model.id === value)?.name || String(value))}</option>`).join('')}
                    </select>
                </div>`;
            }
            if (descriptor.type === 'boolean') {
                return `<div class="vh-mcp-schema-field">
                    <label class="form-label" for="${id}">${(0, __hordeExtractPorts_____________.escapeHTML)(label)} <small>${note}</small></label>
                    <select id="${id}" class="form-select" data-mcp-argument="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}">
                        <option value="">${required.has(key) ? 'Choose a value' : 'Provider default'}</option>
                        <option value="true" ${selected === true || (selected == null && descriptor.default === true) ? 'selected' : ''}>Enabled</option>
                        <option value="false" ${selected === false || (selected == null && descriptor.default === false) ? 'selected' : ''}>Disabled</option>
                    </select>
                </div>`;
            }
            const complex = descriptor.type === 'array' || descriptor.type === 'object';
            const value = selected == null ? (descriptor.default == null ? '' : descriptor.default) : selected;
            return `<div class="vh-mcp-schema-field${complex ? ' wide' : ''}">
                <label class="form-label" for="${id}">${(0, __hordeExtractPorts_____________.escapeHTML)(label)} <small>${note}</small></label>
                ${complex
                    ? `<textarea id="${id}" class="form-textarea" rows="2" data-mcp-argument="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}" data-mcp-type="${(0, __hordeExtractPorts_____________.escapeHTML)(descriptor.type)}" placeholder='${descriptor.type === 'array' ? '[]' : '{}'}'>${(0, __hordeExtractPorts_____________.escapeHTML)(value === '' ? '' : JSON.stringify(value))}</textarea>`
                    : `<input id="${id}" class="form-input" data-mcp-argument="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}" data-mcp-type="${(0, __hordeExtractPorts_____________.escapeHTML)(descriptor.type || 'string')}"
                        type="${['number', 'integer'].includes(descriptor.type) ? 'number' : 'text'}"
                        ${Number.isFinite(descriptor.minimum) ? `min="${descriptor.minimum}"` : ''}
                        ${Number.isFinite(descriptor.maximum) ? `max="${descriptor.maximum}"` : ''}
                        value="${(0, __hordeExtractPorts_____________.escapeHTML)(String(value))}" placeholder="${required.has(key) ? 'Required by provider' : 'Provider default'}">`}
                ${descriptor.description ? `<span class="form-hint">${(0, __hordeExtractPorts_____________.escapeHTML)(String(descriptor.description).slice(0, 300))}</span>` : ''}
            </div>`;
        }).join('') || '<p class="form-hint">This tool has no additional configurable fields.</p>';
    const advanced = document.createElement('details');
    advanced.className = 'wide';
    const summary = document.createElement('summary');
    summary.textContent = 'Advanced tool options';
    advanced.appendChild(summary);
    const basic = new Set(['model', 'model_id', 'modelId', 'mode', 'aspect_ratio', 'aspectRatio', 'ratio', 'resolution', 'quality', 'size', 'count', 'n']);
    Array.from(controls.children).forEach(field => {
        const key = field.querySelector('[data-mcp-argument]')?.dataset.mcpArgument;
        if (key && !required.has(key) && !basic.has(key)) advanced.appendChild(field);
    });
    if (advanced.children.length > 1) controls.appendChild(advanced);
    controls.querySelectorAll('[data-mcp-argument]').forEach(input => {
        const event = input.tagName === 'SELECT' || ['model', 'model_id', 'modelId', 'mode'].includes(input.dataset.mcpArgument) ? 'change' : 'input';
        input.addEventListener(event, () => {
            const live = (0, __hordeExtractPorts_____________.getCompanion)((0, __hordeExtractPorts_____________.state).editingCompanionId);
            if (!live) return;
            const key = input.dataset.mcpArgument;
            const descriptor = properties[key] || { type: input.dataset.mcpType };
            const value = (0, __hordeExtractPorts_____________.companionMcpArgumentValue)(input.value, descriptor);
            if (input.value.trim() && value === undefined) { input.setCustomValidity('Enter valid JSON for this field.'); input.reportValidity(); return; }
            input.setCustomValidity('');
            live.mcpImageArguments = isPlainObject(live.mcpImageArguments) ? live.mcpImageArguments : {};
            if (wrapper && isPlainObject(live.mcpImageArguments[wrapper])) live.mcpImageArguments = { ...live.mcpImageArguments[wrapper] };
            if (value === undefined || (typeof value === 'number' && !Number.isFinite(value))) delete live.mcpImageArguments[key];
            else live.mcpImageArguments[key] = value;
            if (['model', 'model_id', 'modelId', 'mode'].includes(key)) (0, __hordeExtractPorts_____________.renderCompanionMcpToolSchema)(live);
            else (0, __hordeExtractPorts_____________.updateCompanionMcpRequestPreview)(live, tool);
        });
    });
    (0, __hordeExtractPorts_____________.updateCompanionMcpRequestPreview)(companion, tool);
}

function updateCompanionMcpRequestPreview(companion, tool = (0, __hordeExtractPorts_____________.companionMcpTool)(companion)) {
    const preview = document.getElementById('cs-mcp-request-preview');
    if (!preview) return;
    if (!tool) return void (preview.textContent = 'No MCP tool selected.');
    const properties = (0, __hordeExtractPorts_____________.companionMcpSchema)(tool).schema.properties || {};
    const promptKey = (0, __hordeExtractPorts_____________.COMPANION_MCP_PROMPT_KEYS).find(key => properties[key]) || 'prompt';
    const referenceKey = (0, __hordeExtractPorts_____________.COMPANION_MCP_REFERENCE_KEYS).find(key => properties[key]);
    const configured = Object.keys(companion.mcpImageArguments || {});
    preview.textContent = `Tool: ${tool.name} · prompt→${promptKey}${referenceKey ? ` · reference→${referenceKey}` : ' · reference input not advertised'}${configured.length ? ` · configured: ${configured.join(', ')}` : ''}`;
}

function renderCompanionMcpToolResults(companion) {
    const results = document.getElementById('cs-mcp-tool-results');
    const search = document.getElementById('cs-mcp-tool-search');
    const hidden = document.getElementById('cs-mcp-image-tool');
    if (!results || !search || !hidden) return;
    const catalog = (0, __hordeExtractPorts_____________.companionMcpToolCatalog)[companion.imageSource] || [];
    const query = search.value.trim().toLowerCase();
    const matches = catalog.filter(tool =>
        !query || `${tool.name} ${tool.title || ''} ${tool.description || ''}`.toLowerCase().includes(query));
    results.innerHTML = matches.slice(0, 60).map(tool => {
        const selected = tool.name === companion.mcpImageTool;
        return `<button class="vh-model-option${selected ? ' selected' : ''}" type="button" role="option"
            aria-selected="${selected}" data-mcp-image-tool="${(0, __hordeExtractPorts_____________.escapeHTML)(tool.name)}">
            <span class="vh-model-option-head"><strong>${(0, __hordeExtractPorts_____________.escapeHTML)(tool.title || tool.name)}</strong><span class="vh-model-check">✓</span></span>
            <code>${(0, __hordeExtractPorts_____________.escapeHTML)(tool.name)}</code>
            <span class="vh-model-option-meta"><span>${(0, __hordeExtractPorts_____________.COMPANION_MCP_REFERENCE_KEYS).some(key => (0, __hordeExtractPorts_____________.companionMcpSchema)(tool).schema.properties?.[key]) ? 'Reference input advertised' : 'Text to image'}</span></span>
        </button>`;
    }).join('') || '<div class="vh-model-empty">No image tools match this search.</div>';
    hidden.value = companion.mcpImageTool || '';
    results.querySelectorAll('[data-mcp-image-tool]').forEach(button => {
        button.onclick = () => {
            const live = (0, __hordeExtractPorts_____________.getCompanion)((0, __hordeExtractPorts_____________.state).editingCompanionId);
            if (!live) return;
            live.mcpImageTool = button.dataset.mcpImageTool;
            live.mcpImageArguments = {};
            search.value = '';
            (0, __hordeExtractPorts_____________.renderCompanionMcpToolResults)(live);
            (0, __hordeExtractPorts_____________.renderCompanionMcpToolSchema)(live);
        };
    });
}

async function populateCompanionMcpTools(companion, force = false) {
    if (!['higgsfield', 'magnific'].includes(companion.imageSource)) return;
    const provider = companion.imageSource;
    const results = document.getElementById('cs-mcp-tool-results');
    const description = document.getElementById('cs-mcp-tool-description');
    if (results) results.innerHTML = '<div class="vh-model-empty">Discovering provider tools…</div>';
    if (description) description.textContent = `Contacting ${(0, __hordeExtractPorts_____________.HORDE_MCP_PROVIDERS)[companion.imageSource].label} through the local bridge…`;
    try {
        if (force) (0, __hordeExtractPorts_____________.companionMcpToolCatalog)[companion.imageSource] = [];
        const data = await (0, __hordeExtractPorts_____________.mcpBridgeRequest)(`/providers/${companion.imageSource}/tools`, { timeoutMs: 45000 });
        if ((0, __hordeExtractPorts_____________.state).editingCompanionId !== companion.id || companion.imageSource !== provider) return;
        const tools = (0, __hordeExtractPorts_____________.companionMcpImageTools)(data.tools);
        let modelError = '';
        try {
            const models = await (0, __hordeExtractPorts_____________.companionMcpDiscoverModels)(provider, data.tools || []);
            tools.forEach(tool => { tool._models = models; });
        } catch (error) { modelError = error.message; }
        if ((0, __hordeExtractPorts_____________.state).editingCompanionId !== companion.id || companion.imageSource !== provider) return;
        (0, __hordeExtractPorts_____________.companionMcpToolCatalog)[companion.imageSource] = tools;
        if (!companion.mcpImageTool) {
            companion.mcpImageTool = tools[0]?.name || '';
            companion.mcpImageArguments = {};
        }
        const search = document.getElementById('cs-mcp-tool-search');
        if (search) search.value = '';
        (0, __hordeExtractPorts_____________.renderCompanionMcpToolResults)(companion);
        (0, __hordeExtractPorts_____________.renderCompanionMcpToolSchema)(companion);
        if (description && modelError) description.textContent += ` Model discovery failed: ${modelError}`;
        if (description && !tools.length) description.textContent = 'The connected MCP server advertised no image-generation tools.';
    } catch (error) {
        if ((0, __hordeExtractPorts_____________.state).editingCompanionId !== companion.id || companion.imageSource !== provider) return;
        if (results) results.innerHTML = '<div class="vh-model-empty">No tools available.</div>';
        if (description) description.textContent = `${error.message} Connect this provider under Settings → MCP image generation.`;
    }
}

async function populateCompanionImageModelPicker(companion, force) {
    if (companion.imageSource === 'local_image') {
        const select = document.getElementById('cs-image-model');
        const custom = document.getElementById('cs-image-model-custom');
        const status = document.getElementById('cs-image-model-status');
        const capabilities = document.getElementById('cs-image-capabilities');
        const chosen = companion.imageModel || 'local-image';
        if (select) select.innerHTML = `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(chosen)}">${(0, __hordeExtractPorts_____________.escapeHTML)(chosen)}</option>`;
        if (custom) custom.value = companion.imageModel || '';
        if (status) status.textContent = `Requests go to ${(0, __hordeExtractPorts_____________.state).globalSettings.localImageBaseUrl}${(0, __hordeExtractPorts_____________.state).globalSettings.localImagePath}. Enter the model ID expected by that server.`;
        capabilities?.classList.add('hidden');
        return;
    }
    document.getElementById('cs-image-capabilities')?.classList.remove('hidden');
    const imageProvider = (0, __hordeExtractPorts_____________.companionImageProviderId)(companion);
    const select = document.getElementById('cs-image-model');
    const status = document.getElementById('cs-image-model-status');
    if (!select) return;
    if (status) status.textContent = 'Checking which models can generate images…';
    let ranked = [];
    try {
        ranked = (0, __hordeExtractPorts_____________.rankCompanionImageModels)(
            await (0, __hordeExtractPorts_____________.getCompanionOutputModels)('image', force, imageProvider), imageProvider);
    }
    catch (error) { console.error('Could not read the model catalog', error); }
    __hordeExtractPorts_____________.companionImageModelCatalog = ranked;
    let chosen = companion.imageModel || (0, __hordeExtractPorts_____________.companionImageModelFallback)(imageProvider);
    if (imageProvider === 'gptproto' && chosen.includes('/') && !ranked.some(model => model.id === chosen)) {
        chosen = ranked[0]?.id || (0, __hordeExtractPorts_____________.companionImageModelFallback)(imageProvider);
        companion.imageModel = chosen;
        companion.imageProviderTag = '';
    }
    select.innerHTML = ranked.map(model =>
        `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(model.id)}" ${chosen === model.id ? 'selected' : ''}>${(0, __hordeExtractPorts_____________.escapeHTML)(model.name)}${model.supportsReference === true ? ' · reference capable' : ''}${model.price != null ? ` — $${model.price.toFixed(5)}/image` : ''}</option>`).join('')
        || `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)((0, __hordeExtractPorts_____________.companionImageModelFallback)(imageProvider))}">${(0, __hordeExtractPorts_____________.escapeHTML)((0, __hordeExtractPorts_____________.companionImageModelFallback)(imageProvider))} (default)</option>`;
    const custom = document.getElementById('cs-image-model-custom');
    const isCatalogChoice = ranked.some(model => model.id === chosen);
    if (custom) custom.value = isCatalogChoice ? '' : (companion.imageModel || '');
    if (status) {
        const referenceReady = ranked.filter(model => model.supportsReference === true).length;
        status.textContent = ranked.length
            ? `${ranked.length} image models found · ${referenceReady} have documented or advertised identity-reference support. Profile photos are never sent.`
            : `Could not reach the ${(0, __hordeExtractPorts_____________.providerDisplayName)(imageProvider)} catalog — using the provider-safe default list.`;
    }
    await (0, __hordeExtractPorts_____________.renderCompanionImageCapabilities)(companion, force);
}

function companionImageEndpointPrice(endpoint) {
    const lines = Array.isArray(endpoint?.pricing) ? endpoint.pricing : [];
    const line = lines.find(item => item?.billable === 'output_image' && item?.unit === 'image');
    const price = Number(line?.cost_usd);
    return Number.isFinite(price) ? price : null;
}

function companionImageParameterControlHTML(key, descriptor, selectedValue) {
    const definition = (0, __hordeExtractPorts_____________.COMPANION_IMAGE_PARAMETER_DEFS)[key];
    if (!definition) return '';
    const id = `cs-image-param-${key}`;
    const rangeNote = descriptor.type === 'range'
        ? `${descriptor.min ?? '…'}–${descriptor.max ?? '…'}` : '';
    if (descriptor.type === 'enum') {
        return `<div class="vh-image-parameter-field">
            <label class="form-label" for="${id}">${(0, __hordeExtractPorts_____________.escapeHTML)(definition.label)}<small>${(0, __hordeExtractPorts_____________.escapeHTML)(rangeNote)}</small></label>
            <select id="${id}" class="form-select" data-image-param="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}">
                <option value="">Provider default</option>
                ${(descriptor.values || []).map(value =>
                    `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(String(value))}" ${String(selectedValue ?? '') === String(value) ? 'selected' : ''}>${(0, __hordeExtractPorts_____________.escapeHTML)(String(value))}</option>`
                ).join('')}
            </select>
        </div>`;
    }
    const isSeed = key === 'seed';
    const min = isSeed ? '' : (descriptor.min ?? '');
    const max = isSeed ? '' : (descriptor.max ?? '');
    return `<div class="vh-image-parameter-field">
        <label class="form-label" for="${id}">${(0, __hordeExtractPorts_____________.escapeHTML)(definition.label)}<small>${(0, __hordeExtractPorts_____________.escapeHTML)(rangeNote)}</small></label>
        <input id="${id}" class="form-input" data-image-param="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}"
            type="${definition.kind === 'number' ? 'number' : 'text'}"
            ${min !== '' ? `min="${(0, __hordeExtractPorts_____________.escapeHTML)(String(min))}"` : ''}
            ${max !== '' ? `max="${(0, __hordeExtractPorts_____________.escapeHTML)(String(max))}"` : ''}
            value="${selectedValue == null ? '' : (0, __hordeExtractPorts_____________.escapeHTML)(String(selectedValue))}"
            placeholder="Provider default">
    </div>`;
}

function parseCompanionProviderOption(value) {
    const text = String(value || '').trim();
    if (!text) return undefined;
    if (text === 'true') return true;
    if (text === 'false') return false;
    if (/^-?\d+(?:\.\d+)?$/.test(text)) return Number(text);
    if (/^[{[]/.test(text)) {
        try { return (0, __hordeExtractPorts_____________.normalizeCompanionImageProviderOptionValue)(JSON.parse(text)); }
        catch (error) { return text.slice(0, 2000); }
    }
    return text.slice(0, 500);
}

function updateCompanionImageRequestPreview(companion, capabilities, endpoint) {
    const preview = document.getElementById('cs-image-request-preview');
    if (!preview) return;
    const body = (0, __hordeExtractPorts_____________.buildCompanionImageRequest)(companion, '(test scene)', {
        includeReference: !!companion.basePhoto,
        capabilities,
        endpoint,
        providerId: (0, __hordeExtractPorts_____________.companionImageProviderId)(companion)
    });
    const visible = Object.entries(body)
        .filter(([key]) => !['prompt', 'input_references', 'image'].includes(key))
        .map(([key, value]) => `${key}=${typeof value === 'object' ? JSON.stringify(value) : value}`);
    if (body.input_references) visible.push('input_references=1');
    if (body.image) visible.push('image=1');
    preview.textContent = `Request: ${visible.join(' · ')} · prompt`;
}

async function renderCompanionImageCapabilities(companion, force = false) {
    const renderId = ++__hordeExtractPorts_____________.companionImageCapabilityRenderId;
    const imageProvider = (0, __hordeExtractPorts_____________.companionImageProviderId)(companion);
    const modelId = companion.imageModel || (0, __hordeExtractPorts_____________.companionImageModelFallback)(imageProvider);
    const summary = document.getElementById('cs-image-capability-summary');
    const providerWrap = document.getElementById('cs-image-provider-wrap');
    const providerSelect = document.getElementById('cs-image-provider');
    const controls = document.getElementById('cs-image-parameter-controls');
    const providerOptions = document.getElementById('cs-image-provider-options');
    if (!summary || !providerWrap || !providerSelect || !controls || !providerOptions) return;
    summary.textContent = 'Loading endpoint capabilities…';
    controls.innerHTML = '';
    providerOptions.innerHTML = '';

    const modelInfo = (0, __hordeExtractPorts_____________.companionImageModelInfo)(modelId);
    const endpoints = await (0, __hordeExtractPorts_____________.getCompanionImageEndpoints)(modelId, force, imageProvider);
    if (renderId !== (0, __hordeExtractPorts_____________.companionImageCapabilityRenderId) || (0, __hordeExtractPorts_____________.state).editingCompanionId !== companion.id) return;
    const selectedEndpoint = (0, __hordeExtractPorts_____________.chooseCompanionImageEndpoint)(endpoints, companion, !!companion.basePhoto);
    const capabilities = (0, __hordeExtractPorts_____________.companionImageCapabilities)(modelInfo, selectedEndpoint);
    const parameterKeys = Object.keys(capabilities);

    if (endpoints.length) {
        providerWrap.classList.remove('hidden');
        providerSelect.innerHTML = endpoints.map(endpoint => {
            const tag = endpoint.providerTag || endpoint.providerSlug;
            const price = (0, __hordeExtractPorts_____________.companionImageEndpointPrice)(endpoint);
            const referenceReady = Object.prototype.hasOwnProperty.call(endpoint.supportedParameters, 'input_references');
            return `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(tag)}" ${endpoint === selectedEndpoint ? 'selected' : ''}>${(0, __hordeExtractPorts_____________.escapeHTML)(endpoint.providerName)}${referenceReady ? ' · references' : ''}${price != null ? ` · $${price.toFixed(4)}/image` : ''}</option>`;
        }).join('');
        if (selectedEndpoint && !companion.imageProviderTag) {
            companion.imageProviderTag = selectedEndpoint.providerTag || selectedEndpoint.providerSlug;
        }
    } else {
        providerWrap.classList.add('hidden');
        providerSelect.innerHTML = '';
    }

    const configurableKeys = Object.keys((0, __hordeExtractPorts_____________.COMPANION_IMAGE_PARAMETER_DEFS))
        .filter(key => Object.prototype.hasOwnProperty.call(capabilities, key));
    controls.innerHTML = configurableKeys.map(key =>
        (0, __hordeExtractPorts_____________.companionImageParameterControlHTML)(key, capabilities[key], companion.imageParameters[key])
    ).join('') || `<div class="form-hint">This endpoint advertises no optional generation controls. Horde Studio will send only the model, prompt${companion.basePhoto ? ' and identity reference' : ''}.</div>`;

    const referenceDescriptor = capabilities.input_references;
    const transportNote = modelInfo?.referenceTransport === 'public-url-prompt'
        ? ' · public URL required'
        : modelInfo?.referenceTransport === 'documented-edit'
            ? ' · provider route not discoverable'
            : '';
    const referenceText = referenceDescriptor
        ? `references ${referenceDescriptor.type === 'range' ? `${referenceDescriptor.min ?? 0}–${referenceDescriptor.max ?? '?'}` : 'supported'}`
        : (modelInfo?.supportsReference === true ? 'references supported' : 'no reference input');
    const hiddenManaged = parameterKeys.filter(key =>
        !configurableKeys.includes(key) && !['input_references', 'n', 'stream'].includes(key));
    summary.textContent = `${selectedEndpoint?.providerName || modelInfo?.name || modelId} · ${referenceText}${transportNote}`
        + (capabilities.n ? ' · one image per message' : '')
        + (hiddenManaged.length ? ` · ${hiddenManaged.length} provider-managed option${hiddenManaged.length === 1 ? '' : 's'}` : '');

    controls.querySelectorAll('[data-image-param]').forEach(input => {
        const update = () => {
            const key = input.dataset.imageParam;
            const normalized = (0, __hordeExtractPorts_____________.imageParameterValueForDescriptor)(key, input.value, capabilities[key]);
            if (normalized === undefined) delete companion.imageParameters[key];
            else companion.imageParameters[key] = normalized;
            (0, __hordeExtractPorts_____________.updateCompanionImageRequestPreview)(companion, capabilities, selectedEndpoint);
        };
        input.onchange = update;
        input.oninput = input.tagName === 'INPUT' ? update : null;
    });

    const passthrough = selectedEndpoint?.allowedPassthroughParameters || [];
    providerOptions.innerHTML = passthrough.length
        ? `<div class="vh-image-provider-heading">${(0, __hordeExtractPorts_____________.escapeHTML)(selectedEndpoint.providerName)} advanced options</div>`
            + passthrough.map(key => `<div class="vh-image-parameter-field">
                <label class="form-label" for="cs-image-provider-option-${(0, __hordeExtractPorts_____________.escapeHTML)(key)}">${(0, __hordeExtractPorts_____________.escapeHTML)(key)}<small>provider-specific</small></label>
                <input id="cs-image-provider-option-${(0, __hordeExtractPorts_____________.escapeHTML)(key)}" class="form-input"
                    data-image-provider-option="${(0, __hordeExtractPorts_____________.escapeHTML)(key)}"
                    value="${companion.imageProviderOptions[key] == null ? '' : (0, __hordeExtractPorts_____________.escapeHTML)(typeof companion.imageProviderOptions[key] === 'object' ? JSON.stringify(companion.imageProviderOptions[key]) : String(companion.imageProviderOptions[key]))}"
                    placeholder="Omit or enter JSON">
            </div>`).join('')
        : '';
    providerOptions.querySelectorAll('[data-image-provider-option]').forEach(input => {
        input.oninput = () => {
            const key = input.dataset.imageProviderOption;
            const value = (0, __hordeExtractPorts_____________.parseCompanionProviderOption)(input.value);
            if (value === undefined) delete companion.imageProviderOptions[key];
            else companion.imageProviderOptions[key] = value;
            (0, __hordeExtractPorts_____________.updateCompanionImageRequestPreview)(companion, capabilities, selectedEndpoint);
        };
    });
    (0, __hordeExtractPorts_____________.updateCompanionImageRequestPreview)(companion, capabilities, selectedEndpoint);

    providerSelect.onchange = async () => {
        companion.imageProviderTag = providerSelect.value;
        await (0, __hordeExtractPorts_____________.renderCompanionImageCapabilities)(companion);
    };
}

async function populateCompanionTTSModelPicker(companion, force) {
    if (companion.ttsMode === 'kokoro') return;
    const select = document.getElementById('cs-tts-model');
    if (!select) return;
    let ranked = [];
    try {
        ranked = (0, __hordeExtractPorts_____________.rankCompanionTTSModels)(companion.ttsMode === 'local'
            ? await (0, __hordeExtractPorts_____________.getLocalTTSModels)(force)
            : await (0, __hordeExtractPorts_____________.getCompanionOutputModels)('audio', force));
    }
    catch (error) { console.error('Could not read TTS models from catalog', error); }
    __hordeExtractPorts_____________.companionTTSModelCatalog = ranked;
    let chosen = companion.ttsModel || (0, __hordeExtractPorts_____________.companionTTSModelFallback)(companion.ttsMode);
    if ((companion.ttsMode === 'local' || (0, __hordeExtractPorts_____________.isGPTProtoProvider)() || (0, __hordeExtractPorts_____________.isNanoGPTProvider)()) && !ranked.some(model => model.id === chosen)) {
        chosen = ranked[0]?.id || (0, __hordeExtractPorts_____________.companionTTSModelFallback)(companion.ttsMode);
        companion.ttsModel = chosen;
        companion.ttsVoice = (0, __hordeExtractPorts_____________.fallbackTTSVoicesForModel)(chosen)[0] || 'alloy';
    }
    select.innerHTML = ranked.map(model =>
        `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)(model.id)}" ${chosen === model.id ? 'selected' : ''}>${(0, __hordeExtractPorts_____________.escapeHTML)(model.name)}</option>`).join('')
        || `<option value="${(0, __hordeExtractPorts_____________.escapeHTML)((0, __hordeExtractPorts_____________.companionTTSModelFallback)(companion.ttsMode))}">${(0, __hordeExtractPorts_____________.escapeHTML)((0, __hordeExtractPorts_____________.companionTTSModelFallback)(companion.ttsMode))} (default)</option>`;
    const custom = document.getElementById('cs-tts-model-custom');
    const isCatalogChoice = ranked.some(model => model.id === chosen);
    if (custom) custom.value = isCatalogChoice ? '' : (companion.ttsModel || '');
    (0, __hordeExtractPorts_____________.populateCompanionTTSVoicePicker)(companion, chosen);
}
return { companionTTSModelFallback, rankCompanionTTSModels, normalizeCompanionTTSProviderOptions, companionTTSCapabilities, populateCompanionTTSVoicePicker, buildCompanionTTSRequest, updateCompanionTTSRequestPreview, renderCompanionTTSAudioControls, companionModelSupportsReasoning, renderCompanionModelConfiguration, updateCompanionContextControl, applyCompanionModelPreset, isCompanionTextCapableModel, rankCompanionTextModels, rankCompanionObserverModels, updateCompanionObserverModelOptions, companionTextModelPriceLabel, updateCompanionInputCapabilityControls, updateCompanionTextModelPresentation, updateCompanionTextModelStatus, renderCompanionTextModelResults, populateCompanionTextModelPicker, refreshCompanionInputCapabilities, companionMcpSchema, companionMcpReferenceValue, companionMcpImageToolScore, companionMcpImageTools, companionMcpTool, companionMcpResultData, companionMagnificModels, companionMcpDiscoverModels, updateCompanionImageSourceUI, companionMcpArgumentValue, renderCompanionMcpToolSchema, updateCompanionMcpRequestPreview, renderCompanionMcpToolResults, populateCompanionMcpTools, populateCompanionImageModelPicker, companionImageEndpointPrice, companionImageParameterControlHTML, parseCompanionProviderOption, updateCompanionImageRequestPreview, renderCompanionImageCapabilities, populateCompanionTTSModelPicker };
}
__hordeExtractRoot_____________.HordeCompanionModelSettings = { create };
})(globalThis);
