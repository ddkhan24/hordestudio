/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_______________) {
function create(__hordeExtractPorts_______________) {
function companionCallPlan(companion, nowMs = Date.now(), rawExperience = null) {
    const experience = (0, __hordeExtractPorts_______________.normalizeCompanionChatExperience)(rawExperience);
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
    const textProvider = (0, __hordeExtractPorts_______________.companionTextProviderId)(companion);
    const prompt = (0, __hordeExtractPorts_______________.buildCompanionSystemPrompt)(companion, chatMessages, nowMs, {
        channel: 'call',
        experience: (0, __hordeExtractPorts_______________.companionChatExperience)(companion.id)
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
    const response = await fetch((0, __hordeExtractPorts_______________.providerApiBase)(textProvider) + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts_______________.providerAuthHeaders)(textProvider), ...(0, __hordeExtractPorts_______________.providerAttributionHeaders)(textProvider) },
        body: JSON.stringify((0, __hordeExtractPorts_______________.applyCompanionGenerationConfig)({
            model: companion.model || (0, __hordeExtractPorts_______________.state).globalSettings.defaultModel,
            messages: (0, __hordeExtractPorts_______________.sanitizeMessagesForProvider)(
                [{ role: 'system', content: prompt }, ...callMessages], textProvider),
            tools: [(0, __hordeExtractPorts_______________.COMPANION_TURN_COMMIT_TOOL), (0, __hordeExtractPorts_______________.COMPANION_STATE_TOOL)],
            tool_choice: 'auto'
        }, companion, { maxTokens: companion.reasoning ? Math.max(600, companion.maxTokens) : Math.min(600, companion.maxTokens) }))
    });
    if (!response.ok) throw new Error(`Call failed (${response.status})`);
    const choice = (await response.json())?.choices?.[0] || {};
    const embeddedTools = (0, __hordeExtractPorts_______________.extractCompanionEmbeddedToolCalls)(choice.message?.content);
    const actions = (0, __hordeExtractPorts_______________.extractCompanionToolCalls)([
        ...(Array.isArray(choice.message?.tool_calls) ? choice.message.tool_calls : []),
        ...embeddedTools.toolCalls
    ]);
    if (actions.state) applyCompanionMoodUpdate(companion, actions.state, nowMs);
    const line = (0, __hordeExtractPorts_______________.sanitizeCompanionTextReply)(embeddedTools.visibleText, companion.name).slice(0, 600);
    if (!line) throw new Error('The call model returned no spoken reply.');
    return line;
}

function appendCompanionCallLine(speaker, line, companion) {
    const transcript = document.getElementById('call-transcript');
    const row = document.createElement('div');
    row.className = speaker === 'companion' ? 'call-line-companion' : 'call-line-player';
    row.innerHTML = `<span>${speaker === 'companion' ? (0, __hordeExtractPorts_______________.escapeHTML)(companion.name || 'Them') : 'You'}</span><p>${(0, __hordeExtractPorts_______________.escapeHTML)(line)}</p>`;
    transcript.appendChild(row);
    transcript.scrollTop = transcript.scrollHeight;
}

function setCompanionCallControls(enabled) {
    const input = document.getElementById('call-user-input');
    const button = document.getElementById('call-user-send-btn');
    if (input) input.disabled = !enabled;
    if (button) button.disabled = !enabled;
    if (enabled) input?.focus();
}

function updateCompanionCallStatus(label = 'Connected') {
    if (!(0, __hordeExtractPorts_______________.activeCompanionCall)?.startedAt) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - (0, __hordeExtractPorts_______________.activeCompanionCall).startedAt) / 1000));
    const minutes = Math.floor(elapsed / 60);
    const seconds = String(elapsed % 60).padStart(2, '0');
    document.getElementById('call-status').textContent = `${label} · ${minutes}:${seconds}`;
}

function setupCompanionCall() {
    document.getElementById('companion-call-btn').onclick = (0, __hordeExtractPorts_______________.startCompanionCall);
    document.getElementById('companion-call-hangup-btn').onclick = (0, __hordeExtractPorts_______________.endCompanionCall);
    
    const liveSendBtn = document.getElementById('call-user-send-btn');
    const liveInput = document.getElementById('call-user-input');
    if (liveSendBtn && liveInput) {
        const sendLiveTurn = () => {
            const lineText = liveInput.value.trim();
            if (!lineText || !(0, __hordeExtractPorts_______________.activeCompanionCall) || (0, __hordeExtractPorts_______________.activeCompanionCall).inFlight) return;
            liveInput.value = '';
            const companion = (0, __hordeExtractPorts_______________.getCompanion)((0, __hordeExtractPorts_______________.activeCompanionCall).companionId);
            if (!companion) return;
            (0, __hordeExtractPorts_______________.activeCompanionCall).transcript.push({ speaker: 'player', line: lineText, timestamp: Date.now() });
            (0, __hordeExtractPorts_______________.appendCompanionCallLine)('player', lineText, companion);
            (0, __hordeExtractPorts_______________.fetchCompanionLiveCallReply)(companion);
        };
        liveSendBtn.onclick = sendLiveTurn;
        liveInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); sendLiveTurn(); }
        });
    }
}

async function fetchCompanionLiveCallReply(companion) {
    if (!(0, __hordeExtractPorts_______________.activeCompanionCall) || (0, __hordeExtractPorts_______________.activeCompanionCall).companionId !== companion.id) return;
    const statusEl = document.getElementById('call-status');
    (0, __hordeExtractPorts_______________.activeCompanionCall).inFlight = true;
    (0, __hordeExtractPorts_______________.setCompanionCallControls)(false);
    if (statusEl) statusEl.textContent = `${companion.name} is thinking…`;
    try {
        const chatMessages = (0, __hordeExtractPorts_______________.getCompanionThread)(companion.id);
        const call=(0, __hordeExtractPorts_______________.activeCompanionCall);
        const replyText = vh2Linked(companion) ? await vh2CallExchange(companion,call,call.transcript.at(-1).line) : await (0, __hordeExtractPorts_______________.requestCompanionCallTurn)(
            companion, chatMessages, call.transcript, Date.now(), false);
        if((0, __hordeExtractPorts_______________.activeCompanionCall)!==call)return;
        if (!(0, __hordeExtractPorts_______________.activeCompanionCall)) return;
        (0, __hordeExtractPorts_______________.activeCompanionCall).transcript.push({ speaker: 'companion', line: replyText, timestamp: Date.now() });
        (0, __hordeExtractPorts_______________.appendCompanionCallLine)('companion', replyText, companion);
        (0, __hordeExtractPorts_______________.updateCompanionCallStatus)(`${companion.name} is speaking`);
        __hordeExtractPorts_______________._activeCallUtterance = (0, __hordeExtractPorts_______________.speakCompanionLine)(companion, replyText, () => {
            if (!(0, __hordeExtractPorts_______________.activeCompanionCall)) return;
            (0, __hordeExtractPorts_______________.activeCompanionCall).inFlight = false;
            (0, __hordeExtractPorts_______________.updateCompanionCallStatus)();
            (0, __hordeExtractPorts_______________.setCompanionCallControls)(true);
        });
        await (0, __hordeExtractPorts_______________.saveState)();
    } catch (err) {
        if ((0, __hordeExtractPorts_______________.activeCompanionCall)) {
            (0, __hordeExtractPorts_______________.activeCompanionCall).inFlight = false;
            (0, __hordeExtractPorts_______________.updateCompanionCallStatus)(err.message||'Connection hiccup');
            (0, __hordeExtractPorts_______________.setCompanionCallControls)(true);
        }
        console.error('Live call turn error:', err);
    }
}

async function startCompanionCall() {
    const companion = (0, __hordeExtractPorts_______________.getCompanion)((0, __hordeExtractPorts_______________.state).activeCompanionId);
    if (!companion) return;
    if(!VHWorldEngine.connected(companion))return (0, __hordeExtractPorts_______________.showToast)('Connect before calling.','info');
    if (!(0, __hordeExtractPorts_______________.providerHasCredentials)((0, __hordeExtractPorts_______________.companionTextProviderId)(companion))) {
        return (0, __hordeExtractPorts_______________.showToast)(`${(0, __hordeExtractPorts_______________.providerDisplayName)((0, __hordeExtractPorts_______________.companionTextProviderId)(companion))} API key missing (Settings).`, 'error');
    }

    const overlay = document.getElementById('companion-call-overlay');
    const avatar = document.getElementById('call-avatar');
    avatar.setAttribute('style', (0, __hordeExtractPorts_______________.companionAvatarStyle)(companion));
    avatar.textContent = companion.profilePhoto ? '' : (0, __hordeExtractPorts_______________.companionInitials)(companion.name);
    document.getElementById('call-name').textContent = companion.name;
    document.getElementById('call-status').textContent = 'Ringing…';
    document.getElementById('call-transcript').innerHTML = '';
    document.getElementById('call-user-input').value = '';
    overlay.classList.remove('hidden');
    (0, __hordeExtractPorts_______________.setCompanionCallControls)(false);
    __hordeExtractPorts_______________.activeCompanionCall = {
        companionId: companion.id,
        transcript: [],
        startedAt: 0,
        inFlight: true,
        runtimeBeforeCall: (0, __hordeExtractPorts_______________.captureCompanionRuntime)(companion)
    };

    try {
        const plan = vh2Linked(companion) ? {picksUp:true} : (0, __hordeExtractPorts_______________.companionCallPlan)(companion, Date.now(), (0, __hordeExtractPorts_______________.companionChatExperience)(companion.id));
        if (!plan.picksUp) {
            (0, __hordeExtractPorts_______________.activeCompanionCall).inFlight = false;
            document.getElementById('call-status').textContent = plan.reason;
            return;
        }
        const messages = (0, __hordeExtractPorts_______________.getCompanionThread)(companion.id);
        const call=(0, __hordeExtractPorts_______________.activeCompanionCall);
        const greeting = vh2Linked(companion) ? await vh2CallExchange(companion,call) : await (0, __hordeExtractPorts_______________.requestCompanionCallTurn)(companion, messages, [], Date.now(), true);
        if((0, __hordeExtractPorts_______________.activeCompanionCall)!==call)return;
        if (!(0, __hordeExtractPorts_______________.activeCompanionCall)) return;
        (0, __hordeExtractPorts_______________.activeCompanionCall).startedAt = Date.now();
        (0, __hordeExtractPorts_______________.activeCompanionCall).transcript.push({ speaker: 'companion', line: greeting, timestamp: Date.now() });
        (0, __hordeExtractPorts_______________.activeCompanionCall).inFlight = false;
        (0, __hordeExtractPorts_______________.appendCompanionCallLine)('companion', greeting, companion);
        (0, __hordeExtractPorts_______________.updateCompanionCallStatus)(`${companion.name} answered`);
        clearInterval((0, __hordeExtractPorts_______________.companionCallTimer));
        __hordeExtractPorts_______________.companionCallTimer = setInterval(() => (0, __hordeExtractPorts_______________.updateCompanionCallStatus)(), 1000);
        __hordeExtractPorts_______________._activeCallUtterance = (0, __hordeExtractPorts_______________.speakCompanionLine)(companion, greeting, () => {
            if ((0, __hordeExtractPorts_______________.activeCompanionCall)) (0, __hordeExtractPorts_______________.setCompanionCallControls)(true);
        });
        await (0, __hordeExtractPorts_______________.saveState)();
    } catch (error) {
        if ((0, __hordeExtractPorts_______________.activeCompanionCall)) (0, __hordeExtractPorts_______________.activeCompanionCall).inFlight = false;
        document.getElementById('call-status').textContent = 'Call failed: ' + error.message;
    }
}

function endCompanionCall() {
    const completedCall = (0, __hordeExtractPorts_______________.activeCompanionCall);
    const companion = completedCall && (0, __hordeExtractPorts_______________.getCompanion)(completedCall.companionId);
    speechSynthesis.cancel();
    if ((0, __hordeExtractPorts_______________.companionActiveAudio)) {
        (0, __hordeExtractPorts_______________.companionActiveAudio).pause();
        __hordeExtractPorts_______________.companionActiveAudio = null;
    }
    clearInterval((0, __hordeExtractPorts_______________.companionCallTimer));
    __hordeExtractPorts_______________.companionCallTimer = null;
    __hordeExtractPorts_______________.activeCompanionCall = null;
    __hordeExtractPorts_______________._activeCallUtterance = null;
    document.getElementById('companion-call-overlay').classList.add('hidden');
    if(companion&&completedCall.serviceCallId){
        vhUiCommand((0, __hordeExtractPorts_______________.getActiveCompanionTimeline)(companion.id),'end_call',{callId:completedCall.serviceCallId}).catch(error=>(0, __hordeExtractPorts_______________.showToast)('Hang-up receipt unconfirmed: '+error.message,'error'));
        return; // The service already owns every delivered turn.
    }
    if (companion && completedCall.transcript.length) {
        const messages = (0, __hordeExtractPorts_______________.getCompanionThread)(companion.id);
        const startedAt = completedCall.startedAt || completedCall.transcript[0]?.timestamp || Date.now();
        messages.push((0, __hordeExtractPorts_______________.normalizeCompanionMessage)({
            role: 'system', type: 'system', text: 'Phone call',
            timestamp: startedAt, channel: 'call'
        }));
        completedCall.transcript.forEach((turn, index) => {
            messages.push((0, __hordeExtractPorts_______________.normalizeCompanionMessage)({
                role: turn.speaker === 'companion' ? 'companion' : 'user',
                type: 'text', channel: 'call', text: turn.line,
                timestamp: turn.timestamp || startedAt + (index + 1) * 1000
            }));
        });
        (0, __hordeExtractPorts_______________.consolidateCompanionMemory)(companion, messages);
        companion.usage.callsCompleted += 1;
        (0, __hordeExtractPorts_______________.saveState)().then(() => {
            if ((0, __hordeExtractPorts_______________.state).activeCompanionId === companion.id) (0, __hordeExtractPorts_______________.renderCompanionThread)();
        }).catch(error => console.error('Could not save call transcript:', error));
    }
}
return { companionCallPlan, requestCompanionCallTurn, appendCompanionCallLine, setCompanionCallControls, updateCompanionCallStatus, setupCompanionCall, fetchCompanionLiveCallReply, startCompanionCall, endCompanionCall };
}
__hordeExtractRoot_______________.HordeCompanionCalls = { create };
})(globalThis);
