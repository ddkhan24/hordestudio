/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot______________________) {
function create(__hordeExtractPorts______________________) {
async function handleCompanionSend() {
    const input = document.getElementById('companion-composer-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    input.style.height = 'auto';
    await (0, __hordeExtractPorts______________________.queueCompanionUserMessage)({ type: 'text', text });
}

function companionAudioFormatFromFile(file) {
    const type = String(file?.type || '').toLowerCase();
    const name = String(file?.name || '').toLowerCase();
    if (/wav/.test(type + name)) return 'wav';
    if (/mpeg|mp3/.test(type + name)) return 'mp3';
    if (/flac/.test(type + name)) return 'flac';
    if (/ogg|opus/.test(type + name)) return 'ogg';
    if (/aac/.test(type + name)) return 'aac';
    if (/mp4|m4a/.test(type + name)) return 'm4a';
    return 'webm';
}

function stopCompanionPlayerRecording() {
    if ((0, __hordeExtractPorts______________________.companionPlayerRecorder)?.state === 'recording') (0, __hordeExtractPorts______________________.companionPlayerRecorder).stop();
}

function setupCompanionComposer() {
    const input = document.getElementById('companion-composer-input');
    const sendBtn = document.getElementById('companion-send-btn');
    const emojiBtn = document.getElementById('companion-emoji-btn');
    const photoRequestBtn = document.getElementById('companion-photo-request-btn');
    const voiceRequestBtn = document.getElementById('companion-voice-request-btn');
    const emojiPicker = document.getElementById('companion-emoji-picker');
    const photoInput = document.getElementById('companion-player-photo-input');
    const voiceInput = document.getElementById('companion-player-voice-input');

    input.addEventListener('input', () => {
        input.style.height = 'auto';
        input.style.height = Math.min(120, input.scrollHeight) + 'px';
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (0, __hordeExtractPorts______________________.handleCompanionSend)(); }
    });
    sendBtn.onclick = (0, __hordeExtractPorts______________________.handleCompanionSend);
    photoRequestBtn.onclick = () => {
        const companion = (0, __hordeExtractPorts______________________.getCompanion)((0, __hordeExtractPorts______________________.state).activeCompanionId);
        if (!(0, __hordeExtractPorts______________________.companionInputSupports)(companion, 'image')) return (0, __hordeExtractPorts______________________.showToast)((0, __hordeExtractPorts______________________.companionPlayerPhotoCapabilityMessage)(companion), 'info');
        photoInput?.click();
    };
    voiceRequestBtn.onclick = async () => {
        const companion = (0, __hordeExtractPorts______________________.getCompanion)((0, __hordeExtractPorts______________________.state).activeCompanionId);
        if (!(0, __hordeExtractPorts______________________.companionInputSupports)(companion, 'audio')) return (0, __hordeExtractPorts______________________.showToast)('The selected conversation model does not advertise audio input. Choose an audio-capable text model.', 'info');
        if ((0, __hordeExtractPorts______________________.companionPlayerRecorder)?.state === 'recording') {
            (0, __hordeExtractPorts______________________.stopCompanionPlayerRecording)();
            return;
        }
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
            voiceInput?.click();
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const preferredMime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm']
                .find(type => !MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(type));
            const recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
            const chunks = [];
            __hordeExtractPorts______________________.companionPlayerRecorder = recorder;
            __hordeExtractPorts______________________.companionPlayerRecordingStream = stream;
            recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
            recorder.onerror = event => (0, __hordeExtractPorts______________________.showToast)('Voice recording failed: ' + (event.error?.message || 'unknown recorder error'), 'error');
            recorder.onstop = async () => {
                clearTimeout((0, __hordeExtractPorts______________________.companionPlayerRecordingTimer));
                __hordeExtractPorts______________________.companionPlayerRecordingTimer = null;
                (0, __hordeExtractPorts______________________.companionPlayerRecordingStream)?.getTracks().forEach(track => track.stop());
                __hordeExtractPorts______________________.companionPlayerRecordingStream = null;
                __hordeExtractPorts______________________.companionPlayerRecorder = null;
                voiceRequestBtn.classList.remove('recording');
                voiceRequestBtn.textContent = '🎙';
                voiceRequestBtn.title = 'Send a voice note';
                if (!chunks.length) return;
                try {
                    const audioBlob = new Blob(chunks, { type: recorder.mimeType || preferredMime || 'audio/webm' });
                    const audio = await (0, __hordeExtractPorts______________________.fileAsDataUrl)(audioBlob, 12 * 1024 * 1024);
                    const caption = input.value.trim();
                    input.value = '';
                    input.style.height = 'auto';
                    await (0, __hordeExtractPorts______________________.queueCompanionUserMessage)({
                        type: 'voice', text: caption, audio,
                        audioFormat: (0, __hordeExtractPorts______________________.companionAudioFormatFromFile)(audioBlob)
                    });
                } catch (error) {
                    (0, __hordeExtractPorts______________________.showToast)('Could not send voice note: ' + error.message, 'error');
                }
            };
            recorder.start(250);
            voiceRequestBtn.classList.add('recording');
            voiceRequestBtn.textContent = '■';
            voiceRequestBtn.title = 'Stop and send voice note';
            (0, __hordeExtractPorts______________________.showToast)('Recording voice note… tap the stop button when finished.', 'info');
            __hordeExtractPorts______________________.companionPlayerRecordingTimer = setTimeout((0, __hordeExtractPorts______________________.stopCompanionPlayerRecording), 5 * 60 * 1000);
        } catch (error) {
            console.warn('Microphone capture unavailable; opening audio picker instead:', error);
            voiceInput?.click();
        }
    };
    if (photoInput) photoInput.onchange = async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const photo = await (0, __hordeExtractPorts______________________.normalizeUploadedImage)(file, 1536, 0.86);
            const caption = input.value.trim();
            input.value = '';
            input.style.height = 'auto';
            await (0, __hordeExtractPorts______________________.queueCompanionUserMessage)({ type: 'photo', text: caption, photo });
        } catch (error) {
            (0, __hordeExtractPorts______________________.showToast)('Could not send photo: ' + error.message, 'error');
        }
    };
    if (voiceInput) voiceInput.onchange = async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const audio = await (0, __hordeExtractPorts______________________.fileAsDataUrl)(file, 12 * 1024 * 1024);
            const caption = input.value.trim();
            input.value = '';
            input.style.height = 'auto';
            await (0, __hordeExtractPorts______________________.queueCompanionUserMessage)({ type: 'voice', text: caption, audio, audioFormat: (0, __hordeExtractPorts______________________.companionAudioFormatFromFile)(file) });
        } catch (error) {
            (0, __hordeExtractPorts______________________.showToast)('Could not send voice note: ' + error.message, 'error');
        }
    };

    emojiPicker.innerHTML = (0, __hordeExtractPorts______________________.COMPANION_EMOJI).map(e => `<button type="button">${e}</button>`).join('');
    emojiBtn.onclick = () => emojiPicker.classList.toggle('hidden');
    emojiPicker.querySelectorAll('button').forEach(button => {
        button.onclick = () => {
            input.value += button.textContent;
            input.focus();
            emojiPicker.classList.add('hidden');
        };
    });
}
return { handleCompanionSend, companionAudioFormatFromFile, stopCompanionPlayerRecording, setupCompanionComposer };
}
__hordeExtractRoot______________________.HordeCompanionComposer = { create };
})(globalThis);
