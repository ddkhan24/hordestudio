/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot______________) {
function create(__hordeExtractPorts______________) {
function pickCompanionVoice(companion) {
    if (companion.ttsVoiceURI) {
        const remembered = speechSynthesis.getVoices().find(v => v.voiceURI === companion.ttsVoiceURI);
        if (remembered) return remembered;
    }
    const voices = speechSynthesis.getVoices();
    if (!voices.length) return null;
    const byGender = voices.filter(v => {
        if (companion.voiceGender === 'neutral') return true;
        const name = v.name.toLowerCase();
        return companion.voiceGender === 'female' ? /female|samantha|victoria|karen|zira|allison/.test(name)
            : /male|daniel|fred|alex|david/.test(name);
    });
    const pool = byGender.length ? byGender : voices;
    return pool[Math.floor(companionSeededRoll(companion.id + '|voice') * pool.length)];
}

function speakCompanionLine(companion, text, onEnd, call = null) {
    if ((0, __hordeExtractPorts______________.state).globalSettings.ttsProvider === 'none') { if (onEnd) onEnd(); return null; }
    // Read live UI settings directly when previewing in Virtual Human Studio
    const modeEl = document.getElementById('cs-tts-mode');
    const modelEl = document.getElementById('cs-tts-model');
    const customModelEl = document.getElementById('cs-tts-model-custom');
    const voiceEl = document.getElementById('cs-tts-voice');
    const customVoiceEl = document.getElementById('cs-tts-voice-custom');

    const studioVisible = !call && !!(modeEl && modeEl.offsetParent !== null);
    const effectiveMode = studioVisible ? modeEl.value : (companion?.ttsMode || 'browser');
    const effectiveModel = (studioVisible && customModelEl && customModelEl.value.trim())
        ? customModelEl.value.trim()
        : ((studioVisible && modelEl?.value) ? modelEl.value : (companion?.ttsModel || (0, __hordeExtractPorts______________.companionTTSModelFallback)(effectiveMode)));
    const effectiveVoice = (studioVisible && customVoiceEl?.value.trim())
        ? customVoiceEl.value.trim()
        : ((studioVisible && voiceEl?.value) ? voiceEl.value : (companion?.ttsVoice || 'alloy'));

    const activeCompanion = {
        ...companion,
        ttsMode: effectiveMode,
        ttsModel: effectiveModel,
        ttsVoice: effectiveVoice
    };

    if (effectiveMode === 'openrouter' || effectiveMode === 'local' || effectiveMode === 'kokoro') {
        const useLocalTTS = effectiveMode === 'local';
        const speechProvider = effectiveMode === 'kokoro' ? 'Kokoro' : useLocalTTS ? 'Local TTS' : (0, __hordeExtractPorts______________.cloudProviderName)();
        if (effectiveMode === 'openrouter' && !(0, __hordeExtractPorts______________.hasApiCredentials)()) {
            (0, __hordeExtractPorts______________.showToast)(`API Key missing in Settings. ${(0, __hordeExtractPorts______________.cloudProviderName)()} neural speech requires an API Key.`, 'error');
            const status = document.getElementById('cs-voice-preview-status');
            if (studioVisible && status) status.textContent = `${(0, __hordeExtractPorts______________.cloudProviderName)()} API key missing. Add it in Settings.`;
            if (onEnd) onEnd();
            return null;
        }

        (0, __hordeExtractPorts______________.showToast)(`Generating ${speechProvider} Neural Speech...`, 'info');

        (0, __hordeExtractPorts______________.generateOpenRouterSpeech)(activeCompanion, text).then(audioResult => {
            const audioSrc = audioResult.url;
            if (call?.ended) {
                if (audioSrc.startsWith('blob:')) URL.revokeObjectURL(audioSrc);
                return;
            }
            const previewPlayer = studioVisible ? document.getElementById('cs-voice-preview-player') : null;
            const audio = previewPlayer || new Audio();
            let playbackSettled = false;
            if (!previewPlayer) __hordeExtractPorts______________.companionActiveAudio = audio;
            if (previewPlayer?.src?.startsWith('blob:')) URL.revokeObjectURL(previewPlayer.src);
            audio.src = audioSrc;
            if (previewPlayer) previewPlayer.classList.remove('hidden');
            audio.onended = () => {
                playbackSettled = true;
                if ((0, __hordeExtractPorts______________.companionActiveAudio) === audio) __hordeExtractPorts______________.companionActiveAudio = null;
                if (!previewPlayer) URL.revokeObjectURL(audioSrc);
                if (onEnd) onEnd();
            };
            audio.onerror = () => {
                if (playbackSettled) return;
                playbackSettled = true;
                if ((0, __hordeExtractPorts______________.companionActiveAudio) === audio) __hordeExtractPorts______________.companionActiveAudio = null;
                if (!previewPlayer) URL.revokeObjectURL(audioSrc);
                const status = document.getElementById('cs-voice-preview-status');
                const detail = `${audioResult.format} · ${audioResult.mime} · ${Math.round(audioResult.byteLength / 1024)} KB`;
                if (studioVisible && status) status.textContent = `Playback failed after validating ${detail}. Try PCM/WAV or another model.`;
                (0, __hordeExtractPorts______________.showToast)(`Voice playback failed (${audioResult.format}). Try PCM/WAV or another model.`, 'error');
                if (onEnd) onEnd();
            };
            audio.play().then(() => {
                const status = document.getElementById('cs-voice-preview-status');
                const conversion = audioResult.converted ? ' · converted to browser-ready WAV' : '';
                if (studioVisible && status) {
                    status.textContent = `Playing ${audioResult.format.toUpperCase()} · ${Math.round(audioResult.byteLength / 1024)} KB${conversion}.`;
                }
                (0, __hordeExtractPorts______________.showToast)(`Playing ${speechProvider} Neural Speech`, 'success');
            }).catch(err => {
                if (playbackSettled) return;
                console.warn('Audio autoplay was blocked:', err);
                const status = document.getElementById('cs-voice-preview-status');
                if (err?.name === 'NotSupportedError') {
                    playbackSettled = true;
                    if (studioVisible && status) status.textContent = `Browser rejected validated ${audioResult.format} audio. Select PCM/WAV or another model.`;
                    (0, __hordeExtractPorts______________.showToast)(`Browser rejected ${audioResult.format} audio. Try PCM/WAV.`, 'error');
                } else {
                    if (studioVisible && status) status.textContent = `Voice generated as ${audioResult.format}. Press play in the audio player.`;
                    (0, __hordeExtractPorts______________.showToast)('Voice generated — press play in the audio player.', 'info');
                }
                if (onEnd) onEnd();
            });
        }).catch(err => {
            if (call?.ended) return;
            console.warn(`${speechProvider} error:`, err);
            const status = document.getElementById('cs-voice-preview-status');
            if (studioVisible && status) status.textContent = `Generation failed: ${err.message}`;
            (0, __hordeExtractPorts______________.showToast)(`${speechProvider} Error: ` + err.message, 'error');
            if (onEnd) onEnd();
        });
        return null;
    }
    return (0, __hordeExtractPorts______________.speakBrowserLine)(activeCompanion, text, onEnd);
}

async function playCompanionVoiceMessage(companion, message) {
    if (!companion || !message) return;
    if (message.audio) {
        if ((0, __hordeExtractPorts______________.companionActiveAudio)) (0, __hordeExtractPorts______________.companionActiveAudio).pause();
        const audio = new Audio(message.audio);
        __hordeExtractPorts______________.companionActiveAudio = audio;
        audio.onended = () => { if ((0, __hordeExtractPorts______________.companionActiveAudio) === audio) __hordeExtractPorts______________.companionActiveAudio = null; };
        audio.onerror = () => (0, __hordeExtractPorts______________.showToast)('The saved voice note could not be decoded by this browser.', 'error');
        await audio.play().catch(error => {
            (0, __hordeExtractPorts______________.showToast)('Voice playback was blocked: ' + error.message, 'error');
        });
        return;
    }
    if (!['openrouter', 'local', 'kokoro'].includes(companion.ttsMode)) {
        (0, __hordeExtractPorts______________.speakCompanionLine)(companion, message.text);
        return;
    }
    try {
        const speechProvider = companion.ttsMode === 'kokoro' ? 'Kokoro' : companion.ttsMode === 'local' ? 'Local TTS' : (0, __hordeExtractPorts______________.cloudProviderName)();
        (0, __hordeExtractPorts______________.showToast)(`Generating ${speechProvider} voice note once…`, 'info');
        const result = await (0, __hordeExtractPorts______________.generateOpenRouterSpeech)(companion, message.text, { persist: true });
        if (result.persistentDataUrl) {
            message.audio = result.persistentDataUrl;
            companion.usage.voiceNotesGenerated += 1;
            await (0, __hordeExtractPorts______________.saveState)();
        }
        const audio = new Audio(result.url);
        __hordeExtractPorts______________.companionActiveAudio = audio;
        audio.onended = () => {
            if ((0, __hordeExtractPorts______________.companionActiveAudio) === audio) __hordeExtractPorts______________.companionActiveAudio = null;
            if (!result.persistentDataUrl && result.url.startsWith('blob:')) URL.revokeObjectURL(result.url);
        };
        await audio.play();
    } catch (error) {
        (0, __hordeExtractPorts______________.showToast)(`${companion.ttsMode === 'kokoro' ? 'Kokoro' : companion.ttsMode === 'local' ? 'Local TTS' : (0, __hordeExtractPorts______________.cloudProviderName)()} Error: ${error.message}`, 'error');
    }
}
return { pickCompanionVoice, speakCompanionLine, playCompanionVoiceMessage };
}
__hordeExtractRoot______________.HordeCompanionAudio = { create };
})(globalThis);
