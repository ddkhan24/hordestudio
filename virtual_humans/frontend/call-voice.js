/* Call-only preferences stay on this device. No credentials enter the human or a timeline. */
(function (root) {
'use strict';
const $ = id => document.getElementById('cv-' + id);
const preference = id => 'horde.callVoice.v1.' + id;
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id);
const models = ['eleven_flash_v2_5', 'eleven_multilingual_v2', 'eleven_v3'];

function selected(id) {
    try {
        const choice = JSON.parse(localStorage.getItem(preference(id)));
        if (validId(choice?.voiceId) && models.includes(choice.model)) return choice;
    } catch { /* Storage can be disabled. The normal engine is always available. */ }
    return null;
}

async function request(action, data, signal) {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
        throw Error('Open Horde Studio through its local launcher to use ElevenLabs.');
    }
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal.aborted) abort();
    signal.addEventListener('abort', abort, {once: true});
    const timer = setTimeout(abort, action === 'speech' ? 45000 : 85000);
    try {
        const response = await fetch('/api/tts/elevenlabs', {
            method: 'POST', mode: 'same-origin', redirect: 'error', cache: 'no-store',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({action, ...data}), signal: controller.signal
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw Error(error.error || 'Check the local bridge and your ElevenLabs settings.');
        }
        if (action !== 'speech') return await response.json();
        if (!response.headers.get('content-type')?.startsWith('audio/mpeg')) {
            throw Error('The local bridge returned no call audio.');
        }
        return await response.blob();
    } catch (error) {
        if (controller.signal.aborted || error instanceof TypeError || error instanceof SyntaxError) {
            throw Error('Voice request interrupted. Check the local bridge and your account before retrying.');
        }
        throw error;
    } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
    }
}

function clearAudio(player) {
    player.pause();
    if (player.src.startsWith('blob:')) URL.revokeObjectURL(player.src);
    player.removeAttribute('src');
    player.load();
    player.hidden = true;
}

function create(ports) {
    const muted = () => ports.state.globalSettings.ttsProvider === 'none';

    function setup() {
        const dialog = $('dialog');
        if (!dialog) return;
        document.getElementById('companion-call-voice-btn').onclick = () => open(ports.state.activeCompanionId);
        document.getElementById('cs-call-voice').onclick = () => open(ports.state.editingCompanionId);
    }

    function open(id) {
        const person = ports.getCompanion(id);
        if (!person) return ports.showToast('Save this human before choosing a call voice.', 'info');
        const dialog = $('dialog');
        if (dialog.open) return;
        const saved = selected(id);
        const lifetime = new AbortController();
        const {signal} = lifetime;
        const library = new Map();
        let next = null, busy = false, designDescription = '', source = '';
        const note = (text, error = false) => {
            $('status').textContent = text;
            $('status').classList.toggle('cv-error', error);
        };
        const run = async (message, fn) => {
            if (busy || signal.aborted) return;
            busy = true;
            note(message);
            dialog.setAttribute('aria-busy', 'true');
            const controls = [...dialog.querySelectorAll('button:not(#cv-close), input, textarea, select')];
            controls.forEach(el => el.disabled = true);
            try { await fn(); }
            catch (error) { if (!signal.aborted) note(error.message, true); }
            finally {
                if (!signal.aborted) {
                    controls.forEach(el => el.disabled = false);
                    dialog.removeAttribute('aria-busy');
                    busy = false;
                }
            }
        };
        function clearDesign() {
            $('choices').hidden = true;
            $('previews').querySelectorAll('audio').forEach(clearAudio);
            $('previews').replaceChildren();
            designDescription = '';
        }
        function clearSample() { clearAudio($('player')); }
        function showVoice(voiceId) {
            clearSample();
            $('id').value = voiceId;
            const manual = !library.has(voiceId);
            $('voices').value = manual ? '' : voiceId;
            $('id-label').hidden = $('id').hidden = !manual;
        }
        function updateList(voiceId = $('id').value.trim()) {
            const select = $('voices');
            select.replaceChildren(new Option('Enter a voice ID…', ''));
            for (const [key, label] of library) select.add(new Option(label, key));
            $('load').textContent = next ? 'Load more' : library.size ? 'Refresh' : 'Load voices';
            showVoice(voiceId);
        }
        function account(action) {
            const key = $('key').value.trim();
            if (action === 'saveKey' && !key) return note('Enter an ElevenLabs API key.', true);
            $('key').value = '';
            run('Checking local settings…', async () => {
                const result = await request(action, action === 'saveKey' ? {apiKey: key} : {}, signal);
                if (signal.aborted) return;
                source = result.source;
                $('source').textContent = {none:'not configured', device:'saved on device', environment:'environment'}[source];
                $('forget').hidden = source !== 'device';
                $('account').open = source === 'none';
                if (action !== 'status') {
                    next = null;
                    library.clear();
                    clearDesign();
                    updateList();
                }
                note(source === 'none' ? 'Add a key to enable ElevenLabs.' : 'Load your library, paste an ID or design a voice.');
            });
        }
        function changeMode() {
            const cloud = $('mode').value === 'elevenlabs';
            $('cloud').hidden = !cloud;
            clearSample();
            $('previews').querySelectorAll('audio').forEach(el => el.pause());
            note(cloud ? 'Choose a voice for this human.' : 'Calls will follow this human’s speech settings.');
            if (cloud && !source) account('status');
        }
        $('person').textContent = person.name;
        $('mode').value = saved ? 'elevenlabs' : 'default';
        $('model').value = saved?.model || models[0];
        $('muted').hidden = !muted();
        $('source').textContent = 'checking…';
        $('account').open = $('designer').open = false;
        $('sample').value = $('sample').defaultValue;
        if (saved?.name) library.set(saved.voiceId, saved.name);
        updateList(saved?.voiceId || '');
        $('mode').onchange = changeMode;
        $('close').onclick = () => dialog.close();
        $('save-key').onclick = () => account('saveKey');
        $('forget').onclick = () => account('forgetKey');
        $('voices').onchange = () => showVoice($('voices').value);
        $('model').onchange = $('id').oninput = $('sample').oninput = clearSample;
        $('description').oninput = $('script').oninput = clearDesign;
        $('load').onclick = () => run('Loading voices…', async () => {
            const data = await request('voices', {next}, signal);
            if (signal.aborted) return;
            if (!next) library.clear();
            for (const voice of data.voices) library.set(voice.id, voice.name);
            next = data.next;
            updateList();
            note(library.size ? 'Choose a voice from the list.' : 'No voices found. Enter an ID or design a voice.');
        });
        $('design').onclick = () => run('Designing voice previews…', async () => {
            const description = $('description').value.trim(), script = $('script').value.trim();
            if (description.length < 20) throw Error('Describe the voice in at least 20 characters.');
            if (script && script.length < 100) throw Error('Enter at least 100 characters or leave the sample blank.');
            const data = await request('design', {description, script}, signal);
            if (signal.aborted) return;
            clearDesign();
            clearSample();
            designDescription = description;
            data.previews.forEach((preview, i) => {
                const row = document.createElement('div'), label = document.createElement('label');
                const radio = document.createElement('input'), audio = document.createElement('audio');
                row.className = 'cv-row';
                radio.type = 'radio';
                radio.name = 'cv-pick';
                radio.value = preview.id;
                radio.checked = i === 0;
                label.append(radio, ' Voice ' + (i + 1));
                audio.setAttribute('aria-label', 'Preview ' + (i + 1));
                audio.controls = true;
                audio.src = 'data:audio/mpeg;base64,' + preview.audio;
                audio.onplay = () => radio.checked = true;
                row.append(label, audio);
                $('previews').append(row);
            });
            $('choices').hidden = false;
            $('choices').scrollIntoView({block: 'nearest'});
            note('Listen to each preview. Select one and give it a name.');
        });
        $('create').onclick = () => run('Creating voice in ElevenLabs…', async () => {
            const name = $('name').value.trim();
            const previewId = $('previews').querySelector(':checked')?.value;
            if (!previewId || !name) throw Error('Choose a preview and give the voice a name.');
            const voice = await request('create', {name, previewId, description: designDescription}, signal);
            if (signal.aborted) return;
            library.set(voice.id, voice.name);
            clearDesign();
            updateList(voice.id);
            $('designer').open = false;
            note('Created in ElevenLabs. Save call voice to use it for ' + person.name + '.');
        });
        $('test').onclick = () => run('Generating the sample…', async () => {
            clearSample();
            const voiceId = $('id').value.trim(), text = $('sample').value.trim();
            if (!validId(voiceId) || !text) throw Error('Choose a voice and enter sample text.');
            const blob = await request('speech', {voiceId, model: $('model').value, text}, signal);
            if (signal.aborted) return;
            const player = $('player');
            player.src = URL.createObjectURL(blob);
            player.hidden = false;
            note('Sample ready. Press play to listen again.');
            player.play().catch(() => {
                if (!signal.aborted) note('Press play to listen to your sample.');
            });
        });
        $('apply').onclick = () => {
            try {
                if ($('mode').value === 'default') localStorage.removeItem(preference(id));
                else {
                    const voiceId = $('id').value.trim();
                    if (!source || source === 'none' || $('key').value.trim()) return note('Save the ElevenLabs key first.', true);
                    if (!validId(voiceId)) return note('Choose a voice or enter a valid ID.', true);
                    localStorage.setItem(preference(id), JSON.stringify({voiceId, name: library.get(voiceId), model: $('model').value}));
                }
            } catch { return note('Could not save the voice. Check browser storage permissions.', true); }
            dialog.close();
            ports.showToast('Call voice saved for ' + person.name + '.', 'success');
        };
        dialog.addEventListener('play', e => {
            dialog.querySelectorAll('audio').forEach(el => { if (el !== e.target) el.pause(); });
        }, {capture: true, signal});
        dialog.onclose = () => {
            lifetime.abort();
            clearDesign();
            clearSample();
            library.clear();
            updateList('');
            for (const key of ['key', 'name', 'description', 'script', 'sample']) $(key).value = '';
            dialog.querySelectorAll('button, input, textarea, select').forEach(el => el.disabled = false);
            dialog.removeAttribute('aria-busy');
        };
        dialog.showModal();
        dialog.querySelector('.cv-body').scrollTop = 0;
        changeMode();
    }

    function speak(call, choice, text, done) {
        const player = document.getElementById('call-audio');
        const controls = document.getElementById('call-audio-controls');
        const status = document.getElementById('call-audio-status');
        const skip = document.getElementById('call-skip');
        const controller = new AbortController();
        const {signal} = controller;
        const label = 'ElevenLabs · ' + (choice.name || choice.voiceId);
        function finish(message, hangup = false) {
            if (signal.aborted) return;
            controller.abort();
            skip.onclick = null;
            player.onended = player.onerror = null;
            clearAudio(player);
            controls.hidden = true;
            call.stopSpeech = null;
            if (hangup) return;
            status.textContent = message;
            done();
        }
        call.stopSpeech = () => finish('', true);
        controls.hidden = false;
        skip.onclick = () => finish(label);
        status.textContent = 'Generating audio · ' + label;
        request('speech', {voiceId: choice.voiceId, model: choice.model, text}, signal).then(blob => {
            if (signal.aborted) return;
            player.src = URL.createObjectURL(blob);
            player.onended = () => finish(label);
            player.onerror = () => finish('Audio unavailable. You can keep typing.');
            player.hidden = false;
            status.textContent = label;
            player.play().catch(() => {
                if (!signal.aborted) status.textContent = 'Press play to listen, or skip audio to reply.';
            });
        }).catch(error => {
            if (!signal.aborted) finish(error.message + ' You can keep typing.');
        });
    }
    // Request a microphone only on a click. Stopping keeps the clip local.
    // A second, explicit action sends it to Scribe and fills an editable draft.
    function prepareMic(call, controls) {
        const mic = document.getElementById('call-mic');
        const panel = document.getElementById('call-recording');
        const note = document.getElementById('call-recording-note');
        const transcribe = document.getElementById('call-transcribe');
        const discard = document.getElementById('call-discard');
        const input = document.getElementById('call-user-input');
        const status = document.getElementById('call-audio-status');
        const type = call.voice && navigator.mediaDevices?.getUserMedia && root.MediaRecorder?.isTypeSupported &&
            ['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t => MediaRecorder.isTypeSupported(t));
        mic.hidden = !type || muted();
        if (mic.hidden) return;
        let stop = null;
        call.stopMic = () => {
            stop?.();
            mic.onclick = discard.onclick = transcribe.onclick = null;
            mic.hidden = true;
        };
        mic.onclick = async () => {
            if (call.inFlight || call.ended) return;
            call.inFlight = true;
            controls(false);
            panel.hidden = false;
            transcribe.hidden = true;
            note.textContent = 'Waiting for microphone access…';
            const job = new AbortController();
            let recorder, stream, timer;
            const chunks = [];
            const release = () => {
                clearTimeout(timer);
                stream?.getTracks().forEach(track => track.stop());
            };
            function reset(message) {
                if (job.signal.aborted) return;
                job.abort();
                release();
                if (recorder && recorder.state !== 'inactive') recorder.stop();
                stop = null;
                chunks.length = 0;
                discard.onclick = transcribe.onclick = null;
                mic.textContent = 'Record';
                mic.setAttribute('aria-pressed', 'false');
                panel.hidden = true;
                transcribe.disabled = false;
                discard.textContent = 'Discard';
                if (message) status.textContent = message;
                if (call.ended) return;
                call.inFlight = false;
                controls(true);
            }
            discard.onclick = stop = () => reset();
            try {
                stream = await navigator.mediaDevices.getUserMedia({audio: true});
                if (job.signal.aborted) return release();
                recorder = new MediaRecorder(stream, {mimeType: type, audioBitsPerSecond: 64000});
                const finish = () => {
                    if (job.signal.aborted || recorder.state === 'inactive') return;
                    recorder.stop();
                    release();
                };
                recorder.ondataavailable = e => { if (!job.signal.aborted && e.data.size) chunks.push(e.data); };
                recorder.onerror = () => reset('Recording failed. You can type your reply.');
                recorder.onstop = () => {
                    release();
                    if (job.signal.aborted) return;
                    mic.disabled = true;
                    mic.setAttribute('aria-pressed', 'false');
                    mic.textContent = 'Record';
                    const clip = new Blob(chunks, {type});
                    if (!clip.size || clip.size > 2097152) return reset('Record a shorter line, up to 2 MB.');
                    note.textContent = 'Transcribe sends this clip to ElevenLabs and may use credits. Review the text before sending.';
                    transcribe.hidden = false;
                    transcribe.onclick = async () => {
                        transcribe.disabled = true;
                        discard.textContent = 'Cancel';
                        note.textContent = 'Transcribing with ElevenLabs…';
                        try {
                            const audio = await new Promise((resolve, reject) => {
                                const reader = new FileReader();
                                reader.onload = () => resolve(reader.result.split(',')[1]);
                                reader.onerror = () => reject(Error('Could not read recording.'));
                                reader.readAsDataURL(clip);
                            });
                            if (job.signal.aborted) return;
                            const data = await request('transcribe', {audio}, job.signal);
                            if (job.signal.aborted) return;
                            const draft = [input.value.trim(), data.text].filter(Boolean).join(' ');
                            if (draft.length > input.maxLength) return reset('Reply too long. Send your draft before recording more.');
                            input.value = draft;
                            reset('Check the transcript, then press Send.');
                        } catch (error) { reset(error.message + ' You can type your reply.'); }
                    };
                };
                recorder.start();
                timer = setTimeout(finish, 60000);
                mic.textContent = 'Stop';
                mic.setAttribute('aria-pressed', 'true');
                mic.disabled = false;
                const start = mic.onclick;
                mic.onclick = finish;
                job.signal.addEventListener('abort', () => { mic.onclick = start; }, {once:true});
                note.textContent = 'Recording on this device · 60 seconds maximum';
            } catch { reset('Microphone unavailable. Check browser permissions or type your reply.'); }
        };
    }
    return {setup, selected, speak, prepareMic};
}
root.HordeCallVoice = {create};
})(globalThis);
