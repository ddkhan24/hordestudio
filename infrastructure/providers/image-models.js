/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot________) {
function create(__hordeExtractPorts________) {
function gptProtoImageReferenceProfile(model) {
    const id = String(model?.id || model || '').toLowerCase();
    const evidence = [
        model?.description,
        model?.task,
        model?.type,
        ...(Array.isArray(model?.tasks) ? model.tasks : []),
        ...(Array.isArray(model?.capabilities) ? model.capabilities : [])
    ].map(value => String(value || '').toLowerCase()).join(' ');
    if (/^gpt-image-(?:1|2)(?:[.-]|$)/.test(id)) return { max: 16, transport: 'openai-edit' };
    if (/^gpt-4o-image(?:-vip)?$/.test(id)) return { max: 1, transport: 'openai-edit' };
    if (id === 'grok-imagine-image' || /grok.*imagine.*image/.test(id)) return { max: 1, transport: 'openai-generation' };
    if (/^wan-2\.5(?:-preview)?$/.test(id)) return { max: 1, transport: 'seedream-async', vendor: 'alibaba' };
    if (/dola-seedream-5-0-pro/.test(id)) return { max: 10, transport: 'seedream-async', vendor: 'doubao' };
    if (/(?:doubao-)?seedream-5-0/.test(id)) return { max: 10, transport: 'seedream-async', vendor: id.startsWith('doubao-')?'doubao':'bytedance' };
    if (/(?:doubao-)?seedream-(?:4|3)[-.]/.test(id) || /seededit/.test(id)) {
        return { max: 10, transport: 'seedream-v3' };
    }
    if (/gemini-3(?:\.1)?-.*image/.test(id)) return { max: 14, transport: 'gemini-native' };
    if (/gemini-2\.5-.*image/.test(id)) return { max: 3, transport: 'gemini-native' };
    if (/flux.*(?:kontext|fill|redux)/.test(id)) return { max: 1, transport: 'public-url-prompt' };
    if (/(?:image[-_ ]?edit|img2img|i2i)/.test(id)
        || /multi-reference|reference images?|image[- ]to[- ]image|image edit/.test(evidence)) {
        return { max: 1, transport: 'documented-edit' };
    }
    return null;
}

function enrichGptProtoImageModel(model) {
    const profile = (0, __hordeExtractPorts________.gptProtoImageReferenceProfile)(model);
    if (!profile) return model;
    const architecture = isPlainObject(model?.architecture) ? model.architecture : {};
    const inputs = Array.isArray(architecture.input_modalities)
        ? architecture.input_modalities.map(value => String(value).toLowerCase()) : ['text'];
    if (!inputs.includes('image')) inputs.push('image');
    const rawParameters = isPlainObject(model?.supported_parameters)
        ? model.supported_parameters : {};
    return {
        ...model,
        architecture: {
            ...architecture,
            input_modalities: inputs,
            output_modalities: Array.isArray(architecture.output_modalities)
                ? architecture.output_modalities : ['image']
        },
        supported_parameters: {
            ...rawParameters,
            input_references: { type: 'range', min: 0, max: profile.max }
        },
        gptproto_reference_profile: profile
    };
}

function gptProtoImageEndpoint(modelId, usedReference = false) {
    const profile = (0, __hordeExtractPorts________.gptProtoImageReferenceProfile)(modelId);
    if (profile?.transport === 'seedream-async') {
        return `https://gptproto.com/api/v3/${profile.vendor}/${encodeURIComponent(modelId)}/${usedReference ? 'image-edit' : 'text-to-image'}`;
    }
    if (profile?.transport === 'seedream-v3') return 'https://gptproto.com/api/v3/images/generations';
    if (profile?.transport === 'gemini-native') {
        return `https://gptproto.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
    }
    return '';
}

function nanoGPTImageReferenceMode(modelId) {
    const id = String(modelId || '').toLowerCase();
    if ((0, __hordeExtractPorts________.NANOGPT_MULTI_REFERENCE_MODELS).has(id)) return 'multiple';
    if ((0, __hordeExtractPorts________.NANOGPT_SINGLE_REFERENCE_MODELS).has(id)) return 'single';
    return '';
}

function enrichNanoGPTImageModel(model) {
    const raw = isPlainObject(model?.supported_parameters) ? model.supported_parameters : {};
    const resolutions = Array.isArray(raw.resolutions) ? raw.resolutions
        : Array.isArray(raw.size) ? raw.size : [];
    const evidence = JSON.stringify({ raw, capabilities: model?.capabilities, task: model?.task }).toLowerCase();
    const referenceMode = (0, __hordeExtractPorts________.nanoGPTImageReferenceMode)(model?.id);
    const supportsReference = !!referenceMode
        || /im(?:age)?2im(?:age)?|image[-_ ]to[-_ ]image|imageDataUrl|input.image|reference/i.test(evidence)
        || (Array.isArray(model?.architecture?.input_modalities)
            && model.architecture.input_modalities.map(value => String(value).toLowerCase()).includes('image'));
    return {
        ...model,
        architecture: {
            ...(isPlainObject(model?.architecture) ? model.architecture : {}),
            input_modalities: supportsReference ? ['text', 'image'] : ['text'],
            output_modalities: ['image']
        },
        supported_parameters: {
            ...(resolutions.length ? { size: { type: 'enum', values: resolutions } } : {}),
            ...(supportsReference ? { input_references: { type: 'range', min: 0, max: 1 } } : {}),
            seed: { type: 'range', min: 0, max: 2147483647 },
            ...(Array.isArray(raw.output_formats) ? { output_format: { type: 'enum', values: raw.output_formats } } : {})
        },
        nanogpt_reference_capable: supportsReference,
        nanogpt_reference_mode: referenceMode || (supportsReference ? 'single' : '')
    };
}

function imageCapabilityMap(raw) {
    if (!isPlainObject(raw)) return {};
    const out = {};
    Object.entries(raw).forEach(([key, descriptor]) => {
        if (!/^[a-zA-Z0-9_.-]{1,80}$/.test(key) || !isPlainObject(descriptor)) return;
        const type = ['enum', 'range', 'boolean'].includes(descriptor.type) ? descriptor.type : 'boolean';
        out[key] = {
            type,
            ...(Array.isArray(descriptor.values)
                ? { values: descriptor.values.filter(value => ['string', 'number', 'boolean'].includes(typeof value)).slice(0, 100) }
                : {}),
            ...(Number.isFinite(Number(descriptor.min)) ? { min: Number(descriptor.min) } : {}),
            ...(Number.isFinite(Number(descriptor.max)) ? { max: Number(descriptor.max) } : {})
        };
    });
    return out;
}

function imageParameterValueForDescriptor(key, value, descriptor) {
    if (value === '' || value == null || !descriptor) return undefined;
    if (descriptor.type === 'enum') {
        const match = (descriptor.values || []).find(option => String(option) === String(value));
        return match;
    }
    if (key === 'output_compression') {
        const number = Math.round(Number(value));
        if (!Number.isFinite(number)) return undefined;
        return livingClamp(number, descriptor.min ?? 0, descriptor.max ?? 100);
    }
    if (key === 'seed') {
        const number = Math.round(Number(value));
        return Number.isFinite(number) ? number : undefined;
    }
    if (descriptor.type === 'range') {
        const number = Number(value);
        if (!Number.isFinite(number)) return undefined;
        return livingClamp(number, descriptor.min ?? number, descriptor.max ?? number);
    }
    return ['string', 'number', 'boolean'].includes(typeof value) ? value : undefined;
}

function modelOutputModalities(model) {
    const architecture = isPlainObject(model?.architecture) ? model.architecture : {};
    if (Array.isArray(architecture.output_modalities)) {
        return architecture.output_modalities.map(value => String(value).toLowerCase());
    }
    const modality = String(architecture.modality || '').toLowerCase();
    const outputSide = modality.includes('->') ? modality.split('->').pop() : '';
    return outputSide ? outputSide.split(/[+,/]/).map(value => value.trim()).filter(Boolean) : [];
}

function isImageCapableModel(model) {
    if (!model || typeof model.id !== 'string') return false;
    const id = model.id.toLowerCase();
    const outputs = (0, __hordeExtractPorts________.modelOutputModalities)(model);
    if (outputs.length) return outputs.includes('image');
    const pricing = model.pricing || {};
    if (pricing.image_output || pricing.output_image) return true;
    return /seedream|flux(?:[.-]|$)|dall-e|gpt-(?:5-)?image|recraft|stable-diffusion|sdxl|imagen|ideogram|gemini-[^/]*-image/i.test(id);
}

function modelSupportsImageReferences(model) {
    const params = model?.supported_parameters;
    if (Array.isArray(params)) return params.includes('input_references');
    if (isPlainObject(params) && Object.prototype.hasOwnProperty.call(params, 'input_references')) {
        const descriptor = params.input_references;
        return !isPlainObject(descriptor) || descriptor.type !== 'range' || Number(descriptor.max) > 0;
    }
    const inputs = model?.architecture?.input_modalities;
    if (Array.isArray(inputs)) return inputs.map(value => String(value).toLowerCase()).includes('image');
    return null;
}

function generatedImageMimeFromBase64(encoded, fallback = 'image/png') {
    const value = String(encoded || '').replace(/\s+/g, '');
    if (value.startsWith('/9j/')) return 'image/jpeg';
    if (value.startsWith('iVBORw0KGgo')) return 'image/png';
    if (value.startsWith('UklGR')) return 'image/webp';
    if (value.startsWith('R0lGOD')) return 'image/gif';
    if (value.startsWith('PHN2Zy')) return 'image/svg+xml';
    return fallback;
}

function isRecognizableImageBase64(value) {
    const encoded = String(value || '').replace(/\s+/g, '');
    // JPEG is especially important here: its base64 signature begins with a
    // slash (`/9j/`). It must be identified before root-relative URL handling
    // or the browser will request a bogus https://gptproto.com/9j/... asset.
    return encoded.startsWith('/9j/')
        || encoded.startsWith('iVBORw0KGgo')
        || encoded.startsWith('UklGR')
        || encoded.startsWith('R0lGOD')
        || encoded.startsWith('PHN2Zy');
}

function normalizeGeneratedImageSource(value, requestedMediaType = 'image/png', depth = 0) {
    if (depth > 4 || value == null) return '';
    if (Array.isArray(value)) {
        for (const item of value) {
            const normalized = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(item, requestedMediaType, depth + 1);
            if (normalized) return normalized;
        }
        return '';
    }
    if (isPlainObject(value)) {
        const mime = value.media_type || value.mime_type || value.mimeType || requestedMediaType;
        // Prefer an inline result when the provider supplies both inline data
        // and a temporary URL. The embedded result cannot expire, reject a
        // file:// origin, or be blocked by a CDN hotlink policy.
        for (const key of ['b64_json', 'base64', 'base64_data']) {
            const encoded = String(value[key] || '').trim();
            if (!encoded) continue;
            const normalized = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(encoded, mime, depth + 1);
            if (normalized) return normalized;
            const compact = encoded.replace(/\s+/g, '');
            return `data:${(0, __hordeExtractPorts________.generatedImageMimeFromBase64)(compact, mime)};base64,${compact}`;
        }
        // Dedicated image endpoints commonly return data[].b64_json, while
        // multimodal/chat routes may nest images under message.images,
        // content parts, output arrays or inlineData. Walk all documented
        // containers before deciding that a paid generation returned nothing.
        for (const key of ['url', 'image_url', 'imageUrl', 'image', 'images',
            'output', 'outputs', 'content', 'parts', 'inlineData', 'inline_data']) {
            const normalized = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(value[key], mime, depth + 1);
            if (normalized) return normalized;
        }
        return '';
    }
    let source = String(value || '').trim();
    if (!source) return '';
    if ((source.startsWith('"') && source.endsWith('"')) || (source.startsWith('{') && source.endsWith('}'))) {
        try {
            const normalized = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(JSON.parse(source), requestedMediaType, depth + 1);
            if (normalized) return normalized;
        } catch (error) { /* continue with the literal */ }
    }
    if (/^data:image\/[a-z0-9.+-]+(?:;[^,]*)?,/i.test(source) || /^blob:/i.test(source)) return source;
    const compact = source.replace(/\s+/g, '');
    if ((0, __hordeExtractPorts________.isRecognizableImageBase64)(compact) && /^[a-z0-9+/]+={0,2}$/i.test(compact)) {
        const padded = compact.padEnd(Math.ceil(compact.length / 4) * 4, '=');
        return `data:${(0, __hordeExtractPorts________.generatedImageMimeFromBase64)(compact, requestedMediaType)};base64,${padded}`;
    }
    // Bundled showcase media is deliberately kept as small project assets
    // instead of duplicating megabytes of base64 in every installed record.
    if (/^(?:\.\/)?assets\/bundled\/[a-z0-9_./-]+$/i.test(source)) {
        return source.replace(/^(?:\.\/)?assets\/bundled\/ashlyn-social\//i, 'assets/bundled/ashlyn-media/');
    }
    if (/^\/\//.test(source)) return `https:${source}`;
    if (/^http:\/\//i.test(source)) {
        try{const url=new URL(source);if(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/vh2/photo-asset')return source;}catch(error){/* use the existing public-URL normalization */}
        return source.replace(/^http:/i, 'https:');
    }
    if (/^https:\/\//i.test(source)) return source;
    if (/^\//.test(source)) return `https://gptproto.com${source}`;
    if (/^[a-z0-9.-]+\.[a-z]{2,}\/\S+$/i.test(source)) return `https://${source}`;
    if (compact.length >= 64 && /^[a-z0-9+/]+={0,2}$/i.test(compact) && compact.length % 4 !== 1) {
        return `data:${(0, __hordeExtractPorts________.generatedImageMimeFromBase64)(compact, requestedMediaType)};base64,${compact.padEnd(Math.ceil(compact.length / 4) * 4, '=')}`;
    }
    return '';
}

function gptProtoImageFromResponse(data, requestedMediaType = 'image/png') {
    const direct = Array.isArray(data?.data) ? data.data[0] : data?.data;
    const output = Array.isArray(direct?.outputs) ? direct.outputs[0]
        : Array.isArray(data?.outputs) ? data.outputs[0] : '';
    const item = isPlainObject(direct) ? direct : {};
    const part = data?.candidates?.[0]?.content?.parts?.find(candidate =>
        candidate?.inlineData?.data || candidate?.inline_data?.data);
    const inline = part?.inlineData || part?.inline_data;
    const message = data?.choices?.[0]?.message;
    const markdown = String(message?.content || '')
        .match(/!\[[^\]]*\]\((data:image\/[^)]+|https?:\/\/[^)]+)\)/i)?.[1] || '';
    const normalized = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(
        [output, direct, item, message?.images, message?.content, data?.images,
            data?.output, data?.result, markdown], requestedMediaType);
    if (normalized) return normalized;
    if (inline?.data) return `data:${inline.mimeType || inline.mime_type || requestedMediaType};base64,${inline.data}`;
    return '';
}

function loadGeneratedImageOnce(image, source, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            cleanup();
            reject(new Error('The generated image URL timed out while the browser was loading it.'));
        }, timeoutMs);
        const cleanup = () => {
            clearTimeout(timeout);
            image.onload = null;
            image.onerror = null;
        };
        image.onload = () => {
            cleanup();
            if (image.naturalWidth > 0 && image.naturalHeight > 0) resolve(source);
            else reject(new Error('The provider returned an empty image.'));
        };
        image.onerror = () => {
            cleanup();
            reject(new Error('The image was generated, but its returned URL or base64 data could not be loaded by this browser.'));
        };
        image.src = source;
        if (image.complete && image.naturalWidth > 0) {
            cleanup();
            resolve(source);
        }
    });
}

async function stabilizeGeneratedImageSource(source) {
    const normalized = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(source);
    if (!normalized) throw new Error('The provider returned an invalid image value instead of a URL or base64 image.');
    if (!/^https:\/\//i.test(normalized)) return normalized;
    try {
        const result = await (0, __hordeExtractPorts________.mcpBridgeRequest)('/media/fetch', {
            method: 'POST', body: { url: normalized }, timeoutMs: 135000
        });
        const embedded = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(result.image);
        return embedded || normalized;
    } catch (error) {
        // The bridge is optional for cloud-only use. The caller still gets one
        // direct browser attempt; GPTProto is also asked for b64_json first.
        console.warn('Could not stabilize generated image through the local bridge:', error.message || error);
        return normalized;
    }
}

async function loadGeneratedImage(image, source, timeoutMs = 30000) {
    const normalized = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(source);
    if (!normalized) throw new Error('The provider returned an invalid image value instead of a URL or base64 image.');
    try {
        return await (0, __hordeExtractPorts________.loadGeneratedImageOnce)(image, normalized, timeoutMs);
    } catch (directError) {
        if (!/^https:\/\//i.test(normalized)) throw directError;
        const stable = await (0, __hordeExtractPorts________.stabilizeGeneratedImageSource)(normalized);
        if (stable === normalized) throw directError;
        return (0, __hordeExtractPorts________.loadGeneratedImageOnce)(image, stable, timeoutMs);
    }
}

async function pollGptProtoImagePrediction(data, headers, signal, requestedMediaType) {
    let current = data;
    for (let attempt = 0; attempt < 120; attempt++) {
        const image = (0, __hordeExtractPorts________.gptProtoImageFromResponse)(current, requestedMediaType);
        if (image) return image;
        const record = isPlainObject(current?.data) ? current.data : current;
        const status = String(record?.status || '').toLowerCase();
        if (['failed', 'error', 'cancelled', 'canceled'].includes(status)) {
            throw new Error(record?.error || 'GPTProto image task failed.');
        }
        const id = record?.id || record?.result_id || current?.result_id;
        const getUrl = typeof record?.urls?.get === 'string' ? record.urls.get : '';
        if (!id && !getUrl) return '';
        await new Promise(resolve => setTimeout(resolve, 1000));
        const response = await fetch(
            getUrl || `https://gptproto.com/api/v3/predictions/${encodeURIComponent(id)}/result`,
            { headers, signal }
        );
        const raw = await response.text();
        let next = {};
        try { next = raw ? JSON.parse(raw) : {}; } catch (error) { next = {}; }
        if (!response.ok) {
            throw new Error(next?.error?.message || next?.message || `GPTProto result polling failed (${response.status})`);
        }
        current = next;
    }
    throw new Error('GPTProto image generation timed out while waiting for the completed task.');
}
return { gptProtoImageReferenceProfile, enrichGptProtoImageModel, gptProtoImageEndpoint, nanoGPTImageReferenceMode, enrichNanoGPTImageModel, imageCapabilityMap, imageParameterValueForDescriptor, modelOutputModalities, isImageCapableModel, modelSupportsImageReferences, generatedImageMimeFromBase64, isRecognizableImageBase64, normalizeGeneratedImageSource, gptProtoImageFromResponse, loadGeneratedImageOnce, stabilizeGeneratedImageSource, loadGeneratedImage, pollGptProtoImagePrediction };
}
__hordeExtractRoot________.HordeImageProviders = { create };
})(globalThis);
