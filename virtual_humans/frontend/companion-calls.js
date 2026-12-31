/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_______________) {
function create(ports) {
function companionCallPlan(companion, nowMs = Date.now(), rawExperience = null) {
    const experience = ports.normalizeCompanionChatExperience(rawExperience);
    const dynamics = advanceCompanionHumanDynamics(companion, nowMs);
    const emotions = advanceCompanionEmotionState(companion, nowMs);
    const life = experience.realTimeLife
        ? companionLifeState(companion, nowMs)
        : { activity: 'available', label: 'available to chat', availability: 'available' };
    if (!experience.allowNoReply) return { picksUp: true, reason: '', life };
    if (life.availability === 'asleep') {
        return { picksUp: false, reason: `${companion.name} is asleep right now.`, life };
    }
    const window = Math.floor(nowMs / (5 * 60 * 1000));
    const roll = companionSeededRoll(`${companion.id}|call|${window}`);
    const refusalChance = life.availability === 'busy' ? 0.48 : 0.06;
    const moodPenalty = {
        angry: 0.48, hurt: 0.35, numb: 0.3, overwhelmed: 0.32,
        sad: 0.14, tired: 0.1
    }[companion.mood.label] || 0;
    const regulationPenalty = dynamics.anger * 0.005
        + emotions.towardPlayer.disgust * 0.0035
        + emotions.towardPlayer.anger * 0.0025
        + Math.max(0, emotions.felt.fear - 75) * 0.002
        + Math.max(0, dynamics.stress - 70) * 0.003
        + (dynamics.cooldownUntil > nowMs ? 0.2 : 0);
    const picksUp = roll >= Math.min(0.94, refusalChance + moodPenalty + regulationPenalty);
    return {
        picksUp,
        reason: picksUp ? '' : `${companion.name} didn’t answer${life.availability === 'busy' ? ` — ${life.label}` : ''}.`,
        life
    };
}

async function requestCompanionCallTurn(companion, chatMessages, callTranscript, nowMs = Date.now(), answering = false) {
    if(!VHWorldEngine.connected(companion)) throw new Error('Connect before calling.');
    const textProvider = ports.companionTextProviderId(companion);
    const prompt = ports.buildCompanionSystemPrompt(companion, chatMessages, nowMs, {
        channel: 'call',
        experience: ports.companionChatExperience(companion.id)
    }) +
        `\n\nCALL STATE:
This is an active, synchronous phone call. You hear the caller in real time and they hear your generated voice. The transcript below contains only turns that actually happened. Never invent, summarize or perform the caller's lines. Reply with 1–3 short spoken sentences and no narration.${answering ? ' You have just chosen to answer; say the first thing you naturally say when picking up.' : ''}`;
    const callMessages = (Array.isArray(callTranscript) ? callTranscript : []).map(turn => ({
        role: turn.speaker === 'companion' ? 'assistant' : 'user',
        content: turn.line
    }));
    if (answering && !callMessages.length) {
        callMessages.push({ role: 'user', content: '[The phone is ringing. You answer the live call now.]' });
    }
    const response = await fetch(ports.providerApiBase(textProvider) + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...ports.providerAuthHeaders(textProvider), ...ports.providerAttributionHeaders(textProvider) },
        body: JSON.stringify(ports.applyCompanionGenerationConfig({
            model: companion.model || ports.state.globalSettings.defaultModel,
            messages: ports.sanitizeMessagesForProvider(
                [{ role: 'system', content: prompt }, ...callMessages], textProvider),
            tools: [ports.COMPANION_TURN_COMMIT_TOOL, ports.COMPANION_STATE_TOOL],
            tool_choice: 'auto'
        }, companion, { maxTokens: companion.reasoning ? Math.max(600, companion.maxTokens) : Math.min(600, companion.maxTokens) }))
    });
    if (!response.ok) throw new Error(`Call failed (${response.status})`);
    const choice = (await response.json())?.choices?.[0] || {};
    const embeddedTools = ports.extractCompanionEmbeddedToolCalls(choice.message?.content);
    const actions = ports.extractCompanionToolCalls([
        ...(Array.isArray(choice.message?.tool_calls) ? choice.message.tool_calls : []),
        ...embeddedTools.toolCalls
    ]);
    if (actions.state) applyCompanionMoodUpdate(companion, actions.state, nowMs);
    const line = ports.sanitizeCompanionTextReply(embeddedTools.visibleText, companion.name).slice(0, 600);
    if (!line) throw new Error('The call model returned no spoken reply.');
    return line;
}

function appendCompanionCallLine(speaker, line, companion) {
    const transcript = document.getElementById('call-transcript');
    const row = document.createElement('div');
    row.className = speaker === 'companion' ? 'call-line-companion' : 'call-line-player';
    row.innerHTML = `<span>${speaker === 'companion' ? ports.escapeHTML(companion.name || 'Them') : 'You'}</span><p>${ports.escapeHTML(line)}</p>`;
    transcript.appendChild(row);
    transcript.scrollTop = transcript.scrollHeight;
}

function setCompanionCallControls(enabled) {
    const input = document.getElementById('call-user-input');
    const button = document.getElementById('call-user-send-btn');
    if (input) input.disabled = !enabled;
    if (button) button.disabled = !enabled;
    document.getElementById("call-mic").disabled = !enabled;
    if (enabled && !window.matchMedia?.('(pointer: coarse)').matches) input?.focus();
}

function updateCompanionCallStatus(label) {
    if (!ports.activeCompanionCall?.startedAt) return;
    if (label) ports.activeCompanionCall.status = label;
    label = ports.activeCompanionCall.status || "Connected";
    const elapsed = Math.max(0, Math.floor((Date.now() - ports.activeCompanionCall.startedAt) / 1000));
    const minutes = Math.floor(elapsed / 60);
    const seconds = String(elapsed % 60).padStart(2, '0');
    document.getElementById('call-status').textContent = `${label} · ${minutes}:${seconds}`;
}

function setupCompanionCall() {
    ports.callVoice.setup();
    window.addEventListener('pagehide', () => {
        if (ports.activeCompanionCall) endCompanionCall();
    });
    document.getElementById('companion-call-btn').onclick = ports.startCompanionCall;
    document.getElementById('companion-call-hangup-btn').onclick = ports.endCompanionCall;
    
    const liveSendBtn = document.getElementById('call-user-send-btn');
    const liveInput = document.getElementById('call-user-input');
    if (liveSendBtn && liveInput) {
        const sendLiveTurn = () => {
            const lineText = liveInput.value.trim();
            if (liveInput.disabled || !lineText || !ports.activeCompanionCall || ports.activeCompanionCall.inFlight) return;
            const companion = ports.getCompanion(ports.activeCompanionCall.companionId);
            if (!companion) return;
            if (ports.state.activeCompanionId !== companion.id ||
                ports.getActiveCompanionTimeline(companion.id)?.id !== ports.activeCompanionCall.sessionId) {
                updateCompanionCallStatus('Conversation changed. End this call before sending.');
                return;
            }
            liveInput.value = '';
            ports.activeCompanionCall.transcript.push({ speaker: 'player', line: lineText, timestamp: Date.now() });
            ports.appendCompanionCallLine('player', lineText, companion);
            ports.fetchCompanionLiveCallReply(companion);
        };
        liveSendBtn.onclick = sendLiveTurn;
        liveInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); sendLiveTurn(); }
        });
    }
}

function playCallReply(companion, call, text) {
    const status = document.getElementById('call-audio-status');
    function ready() {
        if (ports.activeCompanionCall !== call) return;
        call.inFlight = false;
        updateCompanionCallStatus('Connected');
        setCompanionCallControls(true);
    }
    updateCompanionCallStatus(companion.name + ' is speaking');
    if (ports.state.globalSettings.ttsProvider === 'none') {
        status.textContent = 'Audio is off in Settings. You can keep typing.';
        return ready();
    }
    if (call.voice) return ports.callVoice.speak(call, call.voice, text, ready);
    try {
        ports._activeCallUtterance = ports.speakCompanionLine(companion, text, ready, call);
    } catch {
        status.textContent = 'Audio unavailable. You can keep typing.';
        ready();
    }
}

async function fetchCompanionLiveCallReply(companion) {
    const call = ports.activeCompanionCall;
    if (!call || call.companionId !== companion.id || call.inFlight) return;
    call.inFlight = true;
    setCompanionCallControls(false);
    updateCompanionCallStatus(companion.name + ' is thinking…');
    try {
        const reply = call.timeline
            ? await vh2CallExchange(companion, call, call.transcript.at(-1).line)
            : await requestCompanionCallTurn(companion, ports.getCompanionThread(companion.id), call.transcript);
        if (ports.activeCompanionCall !== call) return;
        call.transcript.push({ speaker: 'companion', line: reply, timestamp: Date.now() });
        appendCompanionCallLine('companion', reply, companion);
        playCallReply(companion, call, reply);
        if (!call.timeline) await ports.saveState();
    } catch (err) {
        if (ports.activeCompanionCall !== call) return;
        call.inFlight = false;
        updateCompanionCallStatus(err.message || 'Connection interrupted');
        setCompanionCallControls(true);
    }
}

async function startCompanionCall() {
    const companion = ports.getCompanion(ports.state.activeCompanionId);
    if (!companion || ports.activeCompanionCall) return;
    if (!VHWorldEngine.connected(companion)) return ports.showToast('Connect before calling.', 'info');
    const provider = ports.companionTextProviderId(companion);
    if (!ports.providerHasCredentials(provider)) {
        return ports.showToast(ports.providerDisplayName(provider) + ' API key missing (Settings).', 'error');
    }
    const call = ports.activeCompanionCall = {
        companionId: companion.id,
        sessionId: ports.getActiveCompanionTimeline(companion.id)?.id,
        timeline: vh2Linked(companion) ? ports.getActiveCompanionTimeline(companion.id) : null,
        voice: ports.callVoice.selected(companion.id),
        transcript: [], startedAt: 0, inFlight: true
    };
    ports.callVoice.prepareMic(call, setCompanionCallControls);
    const avatar = document.getElementById('call-avatar');
    avatar.setAttribute('style', ports.companionAvatarStyle(companion));
    avatar.textContent = companion.profilePhoto ? '' : ports.companionInitials(companion.name);
    document.getElementById('call-name').textContent = companion.name;
    document.getElementById('call-status').textContent = 'Ringing…';
    document.getElementById('call-audio-status').textContent = '';
    document.getElementById('call-transcript').replaceChildren();
    document.getElementById('call-user-input').value = '';
    document.getElementById('companion-call-overlay').classList.remove('hidden');
    setCompanionCallControls(false);
    try {
        if (!call.timeline) {
            const plan = companionCallPlan(companion, Date.now(), ports.companionChatExperience(companion.id));
            if (!plan.picksUp) {
                document.getElementById('call-status').textContent = plan.reason;
                return;
            }
        }
        const greeting = call.timeline ? await vh2CallExchange(companion, call)
            : await requestCompanionCallTurn(companion, ports.getCompanionThread(companion.id), [], Date.now(), true);
        if (ports.activeCompanionCall !== call) return;
        call.startedAt = Date.now();
        call.transcript.push({ speaker: 'companion', line: greeting, timestamp: call.startedAt });
        appendCompanionCallLine('companion', greeting, companion);
        clearInterval(ports.companionCallTimer);
        ports.companionCallTimer = setInterval(() => updateCompanionCallStatus(), 1000);
        playCallReply(companion, call, greeting);
        if (!call.timeline) await ports.saveState();
    } catch (error) {
        if (ports.activeCompanionCall !== call) return;
        document.getElementById('call-status').textContent = 'Call failed. ' + error.message;
    }
}

function endCompanionCall() {
    const completedCall = ports.activeCompanionCall;
    if (!completedCall) return;
    const companion = ports.getCompanion(completedCall.companionId);
    ports.activeCompanionCall = null;
    completedCall.ended = true;
    completedCall.stopMic?.();
    completedCall.stopSpeech?.();
    globalThis.speechSynthesis?.cancel();
    if (ports.companionActiveAudio) {
        const audio = ports.companionActiveAudio;
        audio.pause();
        if (audio.src.startsWith('blob:')) URL.revokeObjectURL(audio.src);
        ports.companionActiveAudio = null;
    }
    clearInterval(ports.companionCallTimer);
    ports.companionCallTimer = null;
    ports._activeCallUtterance = null;
    document.getElementById('companion-call-overlay').classList.add('hidden');
    if (completedCall.timeline) {
        if (completedCall.serviceCallId) {
            vhUiCommand(completedCall.timeline, 'end_call', {callId: completedCall.serviceCallId})
                .catch(error => ports.showToast('Hang-up unconfirmed. ' + error.message, 'error'));
        }
        return;
    }
    if (companion && completedCall.transcript.length) {
        if (ports.getActiveCompanionTimeline(companion.id)?.id !== completedCall.sessionId)
            return ports.showToast('The original conversation changed. This call was not added to the new chat.', 'info');
        const messages = ports.getCompanionThread(companion.id);
        const startedAt = completedCall.startedAt || completedCall.transcript[0]?.timestamp || Date.now();
        messages.push(ports.normalizeCompanionMessage({
            role: 'system', type: 'system', text: 'Phone call',
            timestamp: startedAt, channel: 'call'
        }));
        completedCall.transcript.forEach((turn, index) => {
            messages.push(ports.normalizeCompanionMessage({
                role: turn.speaker === 'companion' ? 'companion' : 'user',
                type: 'text', channel: 'call', text: turn.line,
                timestamp: turn.timestamp || startedAt + (index + 1) * 1000
            }));
        });
        ports.consolidateCompanionMemory(companion, messages);
        companion.usage.callsCompleted += 1;
        ports.saveState().then(() => {
            if (ports.state.activeCompanionId === companion.id) ports.renderCompanionThread();
        }).catch(error => console.error('Could not save call transcript:', error));
    }
}
return { companionCallPlan, requestCompanionCallTurn, appendCompanionCallLine, setCompanionCallControls, updateCompanionCallStatus, setupCompanionCall, fetchCompanionLiveCallReply, startCompanionCall, endCompanionCall };
}
__hordeExtractRoot_______________.HordeCompanionCalls = { create };
})(globalThis);
