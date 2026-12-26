/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_________) {
function create(__hordeExtractPorts_________) {
async function requestKokoroVoiceTags(text, systemPrompt) {
    const provider = (0, __hordeExtractPorts_________.normalizedProviderId)((0, __hordeExtractPorts_________.state).globalSettings.apiProvider);
    if (!(0, __hordeExtractPorts_________.providerHasCredentials)(provider)) throw new Error('Configure the default text provider in AI & Models first.');
    const model = String((0, __hordeExtractPorts_________.state).globalSettings.defaultModel || '').trim();
    if (!model) throw new Error('Choose a default text model in AI & Models first.');
    const body = {
        model, temperature: 0, max_tokens: 320,
        response_format: {type: 'json_object'},
        messages: [
            {role: 'system', content: systemPrompt},
            {role: 'user', content: text}
        ]
    };
    const request = () => HordeWorldModelClient.json({
        url: (0, __hordeExtractPorts_________.providerApiBase)(provider) + '/chat/completions', body,
        init: {method: 'POST', headers: {'Content-Type': 'application/json',
            ...(0, __hordeExtractPorts_________.providerAuthHeaders)(provider), ...(0, __hordeExtractPorts_________.providerAttributionHeaders)(provider)}},
        timeoutMs: 45000
    });
    let {response, data} = await request();
    if (!response.ok && [400, 404, 422].includes(response.status)) {
        delete body.response_format;
        ({response, data} = await request());
    }
    if (!response.ok) throw new Error(data?.error?.message || `Text model request failed (${response.status}).`);
    const content = data?.choices?.[0]?.message?.content;
    const raw = Array.isArray(content) ? content.map(part => part?.text || '').join(' ') : String(content || '');
    const start = raw.indexOf('{'), end = raw.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('The text model returned no voice tags.');
    try { return JSON.parse(raw.slice(start, end + 1)); }
    catch { throw new Error('The text model returned invalid voice-tag JSON.'); }
}

async function getLocalTTSModels(force = false) {
    if (force) __hordeExtractPorts_________.localTTSModelCache = null;
    if ((0, __hordeExtractPorts_________.localTTSModelCache)) return (0, __hordeExtractPorts_________.localTTSModelCache);
    const response = await fetch((0, __hordeExtractPorts_________.localTTSApiBase)() + '/models', { headers: (0, __hordeExtractPorts_________.localTTSAuthHeaders)() });
    if (!response.ok) throw new Error(`Local TTS model catalog failed (${response.status})`);
    const data = await response.json();
    const catalog = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
    __hordeExtractPorts_________.localTTSModelCache = catalog.filter(model => isPlainObject(model) && typeof model.id === 'string')
        .map(model => ({
            ...model,
            name: typeof model.name === 'string' ? model.name : model.id,
            architecture: isPlainObject(model.architecture)
                ? { ...model.architecture, output_modalities: ['speech'] }
                : { input_modalities: ['text'], output_modalities: ['speech'] }
        }));
    if (!(0, __hordeExtractPorts_________.localTTSModelCache).length) __hordeExtractPorts_________.localTTSModelCache = [(0, __hordeExtractPorts_________.LOCAL_TTS_MODEL_FALLBACK)];
    return (0, __hordeExtractPorts_________.localTTSModelCache);
}

function isTTSCapableModel(model) {
    if (!model || typeof model.id !== 'string') return false;
    const id = model.id.toLowerCase();
    const outputs = (0, __hordeExtractPorts_________.modelOutputModalities)(model);
    if (outputs.includes('speech')) return true;
    if (outputs.includes('audio')) return /(?:^|[/.-])tts(?:$|[/.-])|voice(?:$|[/.-])|speech(?:$|[/.-])/i.test(id);
    if (outputs.length) return false;
    return /(?:^|[/.-])tts(?:$|[/.-])|voxtral[^/]*tts|mai-voice/i.test(id);
}

function fallbackTTSVoicesForModel(modelId) {
    const id = String(modelId || '').toLowerCase();
    if ((0, __hordeExtractPorts_________.isNanoGPTProvider)() && id === 'kokoro-82m') return ['af_bella'];
    if ((0, __hordeExtractPorts_________.isNanoGPTProvider)() && ['tts-1', 'tts-1-hd', 'gpt-4o-mini-tts'].includes(id)) {
        return ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer'];
    }
    if (id.startsWith('x-ai/')) return ['eve', 'ara', 'rex', 'sal', 'leo'];
    if (id.startsWith('microsoft/mai-voice')) return ['en-US-Harper:MAI-Voice-2'];
    if (id.startsWith('google/') && /tts|speech/.test(id)) {
        return [
            'Kore', 'Puck', 'Charon', 'Aoede', 'Leda', 'Fenrir', 'Orus', 'Zephyr',
            'Callirrhoe', 'Autonoe', 'Enceladus', 'Iapetus', 'Umbriel', 'Algieba',
            'Despina', 'Erinome', 'Algenib', 'Rasalgethi', 'Laomedeia', 'Achernar',
            'Alnilam', 'Schedar', 'Gacrux', 'Pulcherrima', 'Achird',
            'Zubenelgenubi', 'Vindemiatrix', 'Sadachbia', 'Sadaltager', 'Sulafat'
        ];
    }
    if (id === 'gpt-4o-mini-tts') return ['alloy'];
    if (id.startsWith('openai/')) {
        return ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer'];
    }
    // OpenRouter's TTS contract uses `alloy` as its portable baseline, and
    // model metadata replaces this fallback whenever it advertises voices.
    return ['alloy'];
}

function normalizeTTSVoiceOptions(rawVoices, modelId) {
    const source = Array.isArray(rawVoices) && rawVoices.length
        ? rawVoices
        : (0, __hordeExtractPorts_________.fallbackTTSVoicesForModel)(modelId);
    const seen = new Set();
    return source.map(raw => {
        const value = typeof raw === 'string'
            ? raw
            : String(raw?.id || raw?.voice || raw?.value || raw?.name || '').trim();
        const label = typeof raw === 'string'
            ? raw.replace(/[-_]/g, ' ').replace(/\b\w/g, char => char.toUpperCase())
            : String(raw?.label || raw?.name || value);
        return { value, label };
    }).filter(voice => voice.value && !seen.has(voice.value) && seen.add(voice.value));
}

function ttsResponseFormatForModel(modelId) {
    return (0, __hordeExtractPorts_________.companionTTSCapabilities)(modelId,
        (0, __hordeExtractPorts_________.companionTTSModelCatalog).find(model => model.id === modelId)).preferredFormat;
}

function pcmToWavArrayBuffer(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16, audioFormat = 1) {
    const pcm = pcmBuffer instanceof Uint8Array ? pcmBuffer : new Uint8Array(pcmBuffer);
    if (pcm.length >= 12
        && String.fromCharCode(...pcm.slice(0, 4)) === 'RIFF'
        && String.fromCharCode(...pcm.slice(8, 12)) === 'WAVE') {
        return pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength);
    }
    const headerSize = 44;
    const output = new ArrayBuffer(headerSize + pcm.byteLength);
    const view = new DataView(output);
    const bytes = new Uint8Array(output);
    const writeASCII = (offset, value) => {
        for (let i = 0; i < value.length; i++) bytes[offset + i] = value.charCodeAt(i);
    };
    const blockAlign = channels * bitsPerSample / 8;
    writeASCII(0, 'RIFF');
    view.setUint32(4, 36 + pcm.byteLength, true);
    writeASCII(8, 'WAVE');
    writeASCII(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, audioFormat, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeASCII(36, 'data');
    view.setUint32(40, pcm.byteLength, true);
    bytes.set(pcm, headerSize);
    return output;
}

function pcm16ToWavArrayBuffer(pcmBuffer, sampleRate = 24000, channels = 1) {
    return (0, __hordeExtractPorts_________.pcmToWavArrayBuffer)(pcmBuffer, sampleRate, channels, 16, 1);
}

function sniffTTSAudioFormat(audioBuffer, contentType = '', requestedFormat = '') {
    const bytes = audioBuffer instanceof Uint8Array ? audioBuffer : new Uint8Array(audioBuffer);
    const ascii = (start, length) => String.fromCharCode(...bytes.slice(start, start + length));
    if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE') {
        return { format: 'wav', mime: 'audio/wav', container: true };
    }
    if (bytes.length >= 12 && ascii(0, 4) === 'FORM' && ['AIFF', 'AIFC'].includes(ascii(8, 4))) {
        return { format: 'aiff', mime: 'audio/aiff', container: true };
    }
    if (bytes.length >= 4 && ascii(0, 4) === 'OggS') {
        return { format: 'ogg', mime: 'audio/ogg', container: true };
    }
    if (bytes.length >= 4 && ascii(0, 4) === 'fLaC') {
        return { format: 'flac', mime: 'audio/flac', container: true };
    }
    if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
        return { format: 'webm', mime: 'audio/webm', container: true };
    }
    if (bytes.length >= 12 && ascii(4, 4) === 'ftyp') {
        return { format: 'mp4', mime: 'audio/mp4', container: true };
    }
    if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0) {
        return { format: 'aac', mime: 'audio/aac', container: true };
    }
    if (bytes.length >= 3 && ascii(0, 3) === 'ID3') {
        return { format: 'mp3', mime: 'audio/mpeg', container: true };
    }
    if (requestedFormat === 'mp3' || /audio\/(?:mpeg|mp3)/i.test(String(contentType))) {
        for (let offset = 0; offset < Math.min(bytes.length - 1, 4096); offset++) {
            if (bytes[offset] === 0xff && (bytes[offset + 1] & 0xe0) === 0xe0) {
                return { format: 'mp3', mime: 'audio/mpeg', container: true };
            }
        }
    }
    const trimmedStart = ascii(0, Math.min(bytes.length, 80)).trimStart();
    if (/^[{[]/.test(trimmedStart)) return { format: 'json', mime: 'application/json', container: false };
    if (/^<!doctype|^<html/i.test(trimmedStart)) return { format: 'html', mime: 'text/html', container: false };
    if (/\bpcm\b|audio\/(l16|l24|raw)/i.test(String(contentType))) {
        return { format: 'pcm', mime: 'audio/pcm', container: false };
    }
    return { format: 'unknown', mime: String(contentType || '').split(';')[0] || 'application/octet-stream', container: false };
}

function prepareTTSAudioBlob(audioBuffer, options = {}) {
    const bytes = audioBuffer instanceof Uint8Array ? audioBuffer : new Uint8Array(audioBuffer);
    const detected = (0, __hordeExtractPorts_________.sniffTTSAudioFormat)(bytes, options.contentType, options.requestedFormat);
    if (['json', 'html'].includes(detected.format)) {
        const text = new TextDecoder().decode(bytes).slice(0, 2000);
        throw new Error((0, __hordeExtractPorts_________.ttsErrorMessageFromText)(text, options.status || 200));
    }
    if (detected.container) {
        return {
            blob: new Blob([bytes], { type: detected.mime }),
            format: detected.format,
            mime: detected.mime,
            converted: false
        };
    }
    const treatAsPCM = detected.format === 'pcm'
        || options.requestedFormat === 'pcm'
        || options.allowUnknownPCM === true;
    if (!treatAsPCM) {
        const head = Array.from(bytes.slice(0, 12), byte => byte.toString(16).padStart(2, '0')).join(' ');
        throw new Error(`The provider returned ${bytes.length} bytes that are not a recognizable ${String(options.requestedFormat || 'audio').toUpperCase()} stream (Content-Type: ${options.contentType || 'missing'}, header: ${head || 'empty'}).`);
    }
    const profile = options.capabilities || { sampleRate: 24000, channels: 1, pcmEncoding: 's16le' };
    const floatPCM = profile.pcmEncoding === 'float32le';
    const wav = (0, __hordeExtractPorts_________.pcmToWavArrayBuffer)(
        bytes, profile.sampleRate || 24000, profile.channels || 1,
        floatPCM ? 32 : 16, floatPCM ? 3 : 1);
    return {
        blob: new Blob([wav], { type: 'audio/wav' }),
        format: floatPCM ? 'pcm-f32le→wav' : 'pcm-s16le→wav',
        mime: 'audio/wav',
        converted: true
    };
}

function ttsErrorMessageFromText(raw, status) {
    const text = String(raw || '').trim();
    if (text) {
        try {
            const data = JSON.parse(text);
            return data?.error?.message || data?.message || text;
        } catch (error) {
            return text;
        }
    }
    return `TTS request failed (${status})`;
}

function requiredTTSFormatFromError(message) {
    const match = String(message || '').match(/(?:only supports?\s+(?:response_format\s*=\s*)?|accepted:\s*)["']?(mp3|pcm)["']?/i);
    return match ? match[1].toLowerCase() : '';
}

async function generateOpenRouterSpeech(companion, text, options = {}) {
    if ((0, __hordeExtractPorts_________.state).globalSettings.ttsProvider === 'none') throw new Error('TTS is disabled in Settings.');
    if (((0, __hordeExtractPorts_________.state).globalSettings.ttsProvider === 'local' && companion.ttsMode !== 'local') ||
        ((0, __hordeExtractPorts_________.state).globalSettings.ttsProvider === 'kokoro' && companion.ttsMode !== 'kokoro') ||
        !['local', 'kokoro'].includes((0, __hordeExtractPorts_________.state).globalSettings.ttsProvider))
        throw new Error('Select a voice for the active TTS system in Settings.');
    if (companion.ttsMode === 'kokoro') {
        if (companion.voice_profile?.engine !== 'kokoro') {
            throw new Error('Choose a Kokoro voice profile under Voice first.');
        }
        const blob = await window.HordeKokoro.synthesize(text, companion.voice_profile);
        let persistentDataUrl = '';
        if (options.persist === true && blob.size <= 6 * 1024 * 1024) {
            persistentDataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result || ''));
                reader.onerror = () => reject(reader.error || new Error('Kokoro audio could not be saved.'));
                reader.readAsDataURL(blob);
            });
        }
        return {url:persistentDataUrl || URL.createObjectURL(blob),persistentDataUrl,
            format:'wav',mime:'audio/wav',converted:false,byteLength:blob.size};
    }
    const useLocalTTS = companion.ttsMode === 'local';
    if (!useLocalTTS && !(0, __hordeExtractPorts_________.hasApiCredentials)()) {
        throw new Error(`${(0, __hordeExtractPorts_________.cloudProviderName)()} API Key is missing. Please enter it in Settings.`);
    }
    const model = companion.ttsModel || (0, __hordeExtractPorts_________.companionTTSModelFallback)(companion.ttsMode);
    const voice = String(companion.ttsVoice || '').trim();
    if (!voice) throw new Error('Choose a neural voice before generating a preview.');
    const modelInfo = (0, __hordeExtractPorts_________.companionTTSModelCatalog).find(item => item.id === model) || null;
    const initial = (0, __hordeExtractPorts_________.buildCompanionTTSRequest)(companion, text, modelInfo, options.responseFormat || '');
    const attempts = [initial.responseFormat, ...initial.capabilities.formats.filter(format => format !== initial.responseFormat)];
    const attempted = new Set();
    let lastError = null;
    while (attempts.length) {
        const responseFormat = attempts.shift();
        if (attempted.has(responseFormat)) continue;
        attempted.add(responseFormat);
        const request = (0, __hordeExtractPorts_________.buildCompanionTTSRequest)(companion, text, modelInfo, responseFormat);
        const response = await fetch((useLocalTTS ? (0, __hordeExtractPorts_________.localTTSApiBase)() : (0, __hordeExtractPorts_________.apiBase)()) + '/audio/speech', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(useLocalTTS ? (0, __hordeExtractPorts_________.localTTSAuthHeaders)() : (0, __hordeExtractPorts_________.authHeaders)()),
                ...(useLocalTTS ? {} : (0, __hordeExtractPorts_________.providerAttributionHeaders)((0, __hordeExtractPorts_________.state).globalSettings.apiProvider))
            },
            body: JSON.stringify(request.body)
        });
        if (!response.ok) {
            const rawError = await response.text().catch(() => '');
            const message = (0, __hordeExtractPorts_________.ttsErrorMessageFromText)(rawError, response.status);
            const requiredFormat = (0, __hordeExtractPorts_________.requiredTTSFormatFromError)(message);
            if (requiredFormat && !attempted.has(requiredFormat)) {
                attempts.unshift(requiredFormat);
                lastError = new Error(message);
                continue;
            }
            throw new Error((0, __hordeExtractPorts_________.humanizeApiError)(new Error(message), useLocalTTS ? 'local' : (0, __hordeExtractPorts_________.state).globalSettings.apiProvider));
        }
        const contentType = String(response.headers.get('content-type') || '');
        const audioBytes = await response.arrayBuffer();
        if (!audioBytes.byteLength) {
            lastError = new Error(`The model (${model}) returned an empty audio file.`);
            continue;
        }
        try {
            const prepared = (0, __hordeExtractPorts_________.prepareTTSAudioBlob)(audioBytes, {
                contentType,
                requestedFormat: responseFormat,
                capabilities: request.capabilities,
                status: response.status
            });
            if (!prepared.blob?.size) throw new Error(`The model (${model}) returned an empty audio file.`);
            let persistentDataUrl = '';
            if (options.persist === true && prepared.blob.size <= 6 * 1024 * 1024) {
                persistentDataUrl = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result || ''));
                    reader.onerror = () => reject(reader.error || new Error('Could not cache voice note audio.'));
                    reader.readAsDataURL(prepared.blob);
                });
            }
            return {
                url: persistentDataUrl || URL.createObjectURL(prepared.blob),
                persistentDataUrl,
                format: prepared.format,
                mime: prepared.mime,
                converted: prepared.converted,
                requestedFormat: responseFormat,
                contentType: contentType || '(missing)',
                byteLength: audioBytes.byteLength,
                generationId: String(response.headers.get('x-generation-id') || '')
            };
        } catch (error) {
            lastError = error;
            if (/not a recognizable/i.test(error.message) && attempts.length) continue;
            throw error;
        }
    }
    throw lastError || new Error(`The model (${model}) did not return playable audio.`);
}

function speakBrowserLine(companion, text, onEnd) {
    if (onEnd) onEnd();
    return null;
}
return { requestKokoroVoiceTags, getLocalTTSModels, isTTSCapableModel, fallbackTTSVoicesForModel, normalizeTTSVoiceOptions, ttsResponseFormatForModel, pcmToWavArrayBuffer, pcm16ToWavArrayBuffer, sniffTTSAudioFormat, prepareTTSAudioBlob, ttsErrorMessageFromText, requiredTTSFormatFromError, generateOpenRouterSpeech, speakBrowserLine };
}
__hordeExtractRoot_________.HordeSpeechProviders = { create };
})(globalThis);
