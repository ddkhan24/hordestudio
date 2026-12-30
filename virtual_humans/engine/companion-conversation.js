/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot________) {
function create(__hordeExtractPorts________) {
function splitCompanionReplyIntoBubbles(text, enabled = true) {
    const normalized = String(text || '').trim();
    if (!normalized) return [];
    if (!enabled) return [normalized.replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').trim()];
    const paragraphs = normalized.split(/\n{2,}/).map(p => p.replace(/\n+/g, ' ').trim()).filter(Boolean);
    const bubbles = [];
    paragraphs.forEach(paragraph => {
        if (paragraph.length <= 340) {
            const previous = bubbles[bubbles.length - 1];
            if (previous && previous.length > 100 && paragraph.length < 25 && previous.length + paragraph.length < 340) {
                bubbles[bubbles.length - 1] = `${previous}\n\n${paragraph}`;
            } else bubbles.push(paragraph);
            return;
        }
        // Split at boundaries rather than matching sentence contents: matching
        // can skip unmatched prefixes (URLs, ellipses, emoji, adjacent marks).
        const sentences = paragraph.split(/(?<=[.!?])(?=\s)/);
        let current = '';
        sentences.forEach(sentence => {
            if ((current + sentence).length > 340 && current) { bubbles.push(current.trim()); current = ''; }
            current += sentence;
        });
        if (current.trim()) bubbles.push(current.trim());
    });
    return bubbles;
}

function sanitizeCompanionTextReply(text, companionName = '') {
    const actionCue = /^(?:smiles?|grins?|laughs?|giggles?|sighs?|nods?|shrugs?|blushes?|frowns?|cries?|weeps?|gasps?|pauses?|hesitates?|looks?|stares?|walks?|steps?|moves?|leans?|reaches?|touches?|hugs?|kisses?|waves?|sits?|stands?|turns?|rolls? (?:my|their|his|her) eyes|[a-z]+ing\b)/i;
    const escapedName = String(companionName || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let cleaned = VHConversationEngine.stripPrivateChannels(text)
        // Remove explicit RP actions while retaining ordinary emphasis:
        // "*really*?" becomes "really?", but "*smiles*" disappears.
        .replace(/\*([^*\n]{1,140})\*/g, (match, inner) =>
            actionCue.test(inner.trim()) ? '' : inner)
        .replace(/_([^_\n]{1,140})_/g, (match, inner) =>
            actionCue.test(inner.trim()) ? '' : inner)
        .split('\n')
        .map(line => {
            const trimmed = line.trim();
            if (!trimmed) return '';
            const bracketed = trimmed.match(/^[[(]([^)\]]{1,140})[\])]$/);
            if (bracketed && actionCue.test(bracketed[1].trim())) return '';
            const narrator = new RegExp(`^(?:she|he|they${escapedName ? `|${escapedName}` : ''})\\s+(.+)$`, 'i').exec(trimmed);
            if (narrator && actionCue.test(narrator[1])) return '';
            const dialogueTag = /^(?:she|he|they)\s+(?:says?|texts?|replies?)[,:]?\s*["“]([\s\S]+?)["”]$/i.exec(trimmed);
            return dialogueTag ? dialogueTag[1] : trimmed;
        })
        .filter(Boolean)
        .join('\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
    return cleaned;
}

function repairCompanionProtocolLeaks(messages, companionName = '') {
    const source = Array.isArray(messages) ? messages : [];
    const groups = new Map();
    source.forEach((message, index) => {
        if (message?.role !== 'companion' || message.type !== 'text') return;
        const key = message.responseGroupId || `single:${index}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ message, index });
    });
    const replacements = new Map();
    groups.forEach(entries => {
        const combined = entries.map(entry => String(entry.message.text || '')).join('\n');
        if (!(0, __hordeExtractPorts________.companionProtocolLeakDetected)(combined)) return;
        const embedded = (0, __hordeExtractPorts________.extractCompanionEmbeddedToolCalls)(combined);
        const cleaned = (0, __hordeExtractPorts________.sanitizeCompanionTextReply)((0, __hordeExtractPorts________.quarantineCompanionProtocolText)(embedded.visibleText), companionName);
        const bubbles = (0, __hordeExtractPorts________.splitCompanionReplyIntoBubbles)(cleaned);
        const base = entries[0].message;
        const repaired = bubbles.map((text, bubbleIndex) => (0, __hordeExtractPorts________.normalizeCompanionMessage)({
            ...base,
            id: bubbleIndex ? livingId('vh_message', `${base.id}|protocol-repair|${bubbleIndex}`) : base.id,
            text,
            generationError: '',
            protocolLeak: false,
            timestamp: base.timestamp + bubbleIndex * 400,
            links: bubbleIndex ? [] : base.links,
            turnSnapshot: bubbleIndex ? null : base.turnSnapshot,
            turnAudit: bubbleIndex ? null : base.turnAudit
        }));
        // Retain the pre-turn snapshot when the response was private protocol
        // only. That makes the failed turn directly regenerable from the UI.
        if (!repaired.length) repaired.push((0, __hordeExtractPorts________.normalizeCompanionMessage)({
            ...base,
            text: '', links: [], pending: false,
            generationError: 'Private model protocol was blocked before it reached the conversation.',
            protocolLeak: true
        }));
        replacements.set(entries[0].index, repaired);
        entries.slice(1).forEach(entry => replacements.set(entry.index, []));
    });
    return source.flatMap((message, index) => replacements.has(index) ? replacements.get(index) : [message]);
}

async function companionCompletionFailure(response, stage = 'request') {
    const status = Number(response?.status) || 0;
    const statusLabel = status ? `HTTP ${status}` : 'network failure';
    let detail = '';
    try { detail = String(await response.text()).trim(); } catch (error) { /* response body unavailable */ }
    if (detail) {
        try {
            const parsed = JSON.parse(detail);
            detail = String(parsed?.error?.message || parsed?.message || detail);
        } catch (error) { /* retain the provider's plain-text diagnostic */ }
    }
    return `${stage}: ${statusLabel}${detail ? ` — ${detail.slice(0, 500)}` : ''}`;
}

async function repairCompanionTurnCommit(companion, promptMessages, visibleReply, options = {}) {
    const failures = [];
    try {
        const textProvider = (0, __hordeExtractPorts________.companionTextProviderId)(companion);
        const recoverVisibleOnly = options.recoverVisible === true && options.preserveCommit === true;
        const commitTool = options.observer ? (0, __hordeExtractPorts________.COMPANION_OBSERVER_COMMIT_TOOL) : (0, __hordeExtractPorts________.COMPANION_TURN_COMMIT_TOOL);
        const repairMessages = [
            ...promptMessages,
            { role: 'assistant', content: visibleReply || '[No visible text; the response may consist only of media.]' },
            {
                role: 'user',
                content: recoverVisibleOnly
                    ? `[VISIBLE REPLY RECOVERY — PRIVATE INSTRUCTION, NOT A PLAYER MESSAGE]
The private commit_human_turn receipt was recorded successfully, but the completion contained no player-visible reply or deliverable media. Return only one clean, natural reply to the player's latest actual message. Do not call tools, output JSON, mention this recovery, add timing headers, or expose engine language.`
                    : options.observer
                        ? `[PRIVATE STATE OBSERVATION — DO NOT WRITE A VISIBLE MESSAGE]
Call commit_human_turn once for the exchange above. Record only the smallest evidence-backed changes. Routine conversation should normally create no durable memory, event, belief, intention, boundary or relationship jump. Claims are not facts and plans are not completed events.`
                        : `[PRIVATE SIMULATION RECEIPT REPAIR — DO NOT WRITE ANOTHER VISIBLE MESSAGE]
Call commit_human_turn once for the response immediately above. Preserve what it actually did. Explicitly decide photo, voice_note and video_clip; use video_clip=none unless the player explicitly sent a [CLIP REQUEST id]. Report the emotional state change. Do not invent media that the visible response did not agree to send. Choose one conversation_goal. Keep profile claims, direct statements and observed patterns distinct. Add no unsupported relationship jump, secret, boundary event or milestone.`
            }
        ];
        let body = (0, __hordeExtractPorts________.applyCompanionGenerationConfig)({
            model: options.model || companion.observerModel || companion.model || (0, __hordeExtractPorts________.state).globalSettings.defaultModel,
            messages: (0, __hordeExtractPorts________.sanitizeMessagesForProvider)(repairMessages, textProvider),
            ...(recoverVisibleOnly ? {} : {
                tools: [commitTool],
                // With one private tool, `required` is both unambiguous and
                // accepted by LM Studio's OpenAI-compatible endpoint. Its
                // explicit-function object form is not supported uniformly.
                tool_choice: 'required'
            })
        }, companion, { maxTokens: Math.min(2400, (0, __hordeExtractPorts________.companionProviderOutputBudget)(companion)) });
        body = VHConversationEngine.fitRequest(body, { contextSize: (0, __hordeExtractPorts________.companionRequestContextSize)(companion, body.model), tailMessages: 3 }).body;
        let response = await (0, __hordeExtractPorts________.fetchCompanionCompletion)((0, __hordeExtractPorts________.providerApiBase)(textProvider) + '/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts________.providerAuthHeaders)(textProvider), ...(0, __hordeExtractPorts________.providerAttributionHeaders)(textProvider) },
            body: JSON.stringify(body)
        }, companion, true);
        // Some otherwise-useful local servers implement JSON mode but reject
        // OpenAI tool_choice. Retry the private observer as schema-guided JSON;
        // this never changes or delays the already-visible human reply.
        if (!response.ok && options.observer && !recoverVisibleOnly) {
            failures.push(await (0, __hordeExtractPorts________.companionCompletionFailure)(response, 'forced-tool request'));
            const jsonMessages = [...repairMessages, {
                role: 'user',
                content: `Return only one JSON object matching this schema:\n${JSON.stringify(commitTool.function.parameters)}`
            }];
            let jsonBody = (0, __hordeExtractPorts________.applyCompanionGenerationConfig)({
                model: options.model || companion.observerModel || companion.model || (0, __hordeExtractPorts________.state).globalSettings.defaultModel,
                messages: (0, __hordeExtractPorts________.sanitizeMessagesForProvider)(jsonMessages, textProvider),
                response_format: {
                    type: 'json_schema',
                    json_schema: {
                        name: 'commit_human_turn',
                        schema: commitTool.function.parameters
                    }
                }
            }, companion, { maxTokens: Math.min(2400, (0, __hordeExtractPorts________.companionProviderOutputBudget)(companion)) });
            jsonBody = VHConversationEngine.fitRequest(jsonBody, { contextSize: (0, __hordeExtractPorts________.companionRequestContextSize)(companion, jsonBody.model), tailMessages: 4 }).body;
            response = await (0, __hordeExtractPorts________.fetchCompanionCompletion)((0, __hordeExtractPorts________.providerApiBase)(textProvider) + '/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts________.providerAuthHeaders)(textProvider), ...(0, __hordeExtractPorts________.providerAttributionHeaders)(textProvider) },
                body: JSON.stringify(jsonBody)
            }, companion, true);
        }
        if (!response.ok) {
            failures.push(await (0, __hordeExtractPorts________.companionCompletionFailure)(response,
                options.observer ? 'structured-output request' : 'receipt-repair request'));
            const error = new Error(`${options.observer ? 'State Observer' : 'Turn receipt repair'} request failed. ${failures.join(' | ')}`);
            error.code = 'COMPANION_OBSERVER_HTTP_ERROR';
            throw error;
        }
        const message = (await response.json())?.choices?.[0]?.message || {};
        const embedded = (0, __hordeExtractPorts________.extractCompanionEmbeddedToolCalls)(message.content);
        const repaired = (0, __hordeExtractPorts________.extractCompanionToolCalls)([
            ...(Array.isArray(message.tool_calls) ? message.tool_calls : []),
            ...embedded.toolCalls
        ]);
        const recoveredVisible = (0, __hordeExtractPorts________.companionVisibleReplyLimit)((0, __hordeExtractPorts________.sanitizeCompanionTextReply)(
            (0, __hordeExtractPorts________.quarantineCompanionProtocolText)(embedded.visibleText), companion.name), companion);
        if (recoverVisibleOnly) return recoveredVisible ? { visibleReply: recoveredVisible } : null;
        if (repaired.commit) return { ...repaired, visibleReply: recoveredVisible };
        const parsed = (0, __hordeExtractPorts________.safeParseJSONRepair)(embedded.visibleText);
        return isPlainObject(parsed) ? { ...(0, __hordeExtractPorts________.extractCompanionToolCalls)([{
            function: { name: 'commit_human_turn', arguments: JSON.stringify(parsed) }
        }]), visibleReply: recoveredVisible } : null;
    } catch (error) {
        console.warn('Virtual Human receipt repair failed:', error);
        if (options.observer) throw error;
        return null;
    }
}

function companionObserverPrompt(companion, messages, nowMs, sourceMessageIds, responseGroupId, relevantMemoryIds) {
    const packet = (0, __hordeExtractPorts________.buildCompanionContextPacket)(companion, messages, nowMs, {
        experience: (0, __hordeExtractPorts________.companionChatExperience)(companion.id),
        query: messages.filter(message => sourceMessageIds.includes(message.id))
            .map(message => message.text || message.mediaDescription || '').join('\n'),
        relevantMemoryIds
    });
    const observed = messages.filter(message => sourceMessageIds.includes(message.id)).map(message => {
        let content = `[player message ${message.id}] ${message.text || ''}`;
        if (message.type === 'photo') {
            const parts = [{ type: 'text', text: `[player image ${message.id}] ${message.text || message.mediaDescription || 'Inspect the attached image.'}` }];
            if (message.photo && (0, __hordeExtractPorts________.companionObserverInputSupports)(companion, 'image')) {
                parts.push({ type: 'image_url', image_url: { url: message.photo } });
            }
            content = parts;
        } else if (message.type === 'voice') {
            const parts = [{ type: 'text', text: `[player voice note ${message.id}] ${message.text || message.mediaDescription || 'Listen to the attached voice note.'}` }];
            const match = String(message.audio || '').match(/^data:audio\/[^;]+;base64,(.+)$/);
            if (match && (0, __hordeExtractPorts________.companionObserverInputSupports)(companion, 'audio')) {
                parts.push({ type: 'input_audio', input_audio: { data: match[1], format: message.audioFormat || 'webm' } });
            }
            content = parts;
        }
        return { role: 'user', content };
    });
    return [{
        role: 'system',
        content: `You are the private State Observer for a persistent simulated person. You never speak to the player. Inspect only the supplied exchange and propose the smallest evidence-backed state transaction. Transient feelings and durable memories are different: ordinary conversation can change warmth, amusement, irritation, activation or attraction without earning a lasting memory. Assess the actual meaning, relationship, preferences and boundaries; a zero reaction is valid when warranted. Never reward flattery automatically. If immediate affect is already committed, preserve it and enrich only durable understanding. Claims stay claims; an inference is never promoted to fact. Do not manufacture secrets, trauma, milestones, life events or intentions for narrative interest. A plan is not a completed event. Every update must be attributable to the supplied source messages and response group ${responseGroupId}.\n\nSTATE BEFORE EXCHANGE (revision ${packet.stateRevision}):\n${(0, __hordeExtractPorts________.companionContextPacketText)(packet)}`
    }, ...observed];
}

function sanitizeCompanionObserverCommit(companion, commit, nowMs) {
    if (!isPlainObject(commit)) return null;
    const cleaned = (0, __hordeExtractPorts________.safeJsonClone)(commit);
    cleaned.photo = { decision: 'none' };
    cleaned.voice_note = { decision: 'none' };
    cleaned.video_clip = { decision: 'none' };
    cleaned.social_post = { decision: 'none' };
    // Observing a conversation does not execute travel or rewrite the schedule.
    delete cleaned.life_state;
    delete cleaned.life_event;
    if (!isPlainObject(cleaned.state)) { delete cleaned.state; return cleaned; }
    if (!companionSexualSystemActive(companion)) {
        ['desire_change', 'sexual_arousal_change', 'sexual_frustration_change', 'sexual_cooldown_minutes']
            .forEach(field => { cleaned.state[field] = 0; });
        cleaned.state.intimacy_outcome = 'none';
    }
    if (Number(cleaned.state.intoxication_change) > 0 && !companionAlcoholContext(companion, nowMs)) {
        cleaned.state.intoxication_change = 0;
    }
    return cleaned;
}

function scheduleCompanionTurnObservation(companion, messages, visibleReply, details = {}) {
    if (!companion?.separatedCognition) return Promise.resolve(null);
    const companionId = companion.id;
    const responseGroupId = String(details.responseGroupId || '');
    const sourceMessageIds = (details.sourceMessageIds || []).map(String).slice(-20);
    const observationMessageIds = new Set((details.observationMessageIds || []).map(String));
    const prior = (0, __hordeExtractPorts________.companionObserverQueues).get(companionId) || Promise.resolve();
    const task = prior.catch(() => null).then(async () => {
        const liveCompanion = (0, __hordeExtractPorts________.getCompanion)(companionId);
        const timeline = liveCompanion && (0, __hordeExtractPorts________.getActiveCompanionTimeline)(companionId);
        if (!liveCompanion || !timeline || timeline.id !== details.timelineId) return null;
        const liveMessages = timeline.messages || messages;
        if (!liveMessages.some(message => message.responseGroupId === responseGroupId && !message.invalidated)) return null;
        const first = liveMessages.find(message => message.responseGroupId === responseGroupId && !message.invalidated);
        if (first?.turnAudit?.observerStatus === 'committed') return null;
        if (first?.turnAudit) first.turnAudit.observerAttempts = (Number(first.turnAudit.observerAttempts) || 0) + 1;
        const ownerRuntime = liveCompanion.continuityRuntime;
        const baseRevision = companionContinuity(liveCompanion).revision || 0;
        // Ownership is scoped to this exchange. A new player message may be
        // queued while observation runs; that must neither contaminate this
        // turn nor invalidate an otherwise sound state transaction.
        const ownedTranscript = () => JSON.stringify(liveMessages
            .filter(message => sourceMessageIds.includes(message.id) || message.responseGroupId === responseGroupId)
            .map(message => [message.id, message.text, message.invalidated, message.responseGroupId]));
        const transcript = ownedTranscript();
        const stillOwned = () => (0, __hordeExtractPorts________.getCompanion)(companionId) === liveCompanion
            && (0, __hordeExtractPorts________.getActiveCompanionTimeline)(companionId) === timeline
            && timeline.messages === liveMessages
            && liveCompanion.continuityRuntime === ownerRuntime
            && (companionContinuity(liveCompanion).revision || 0) === baseRevision
            && ownedTranscript() === transcript;
        const rejectStale = async () => {
            if (first?.turnAudit) {
                first.turnAudit.observerStatus = 'rejected_stale';
                first.turnAudit.observerRetryAt = !first.invalidated && (0, __hordeExtractPorts________.getActiveCompanionTimeline)(companionId) === timeline
                    && first.turnAudit.observerAttempts < 2 ? Date.now() + 15000 : 0;
                first.turnAudit.observerSources = sourceMessageIds;
            }
            await (0, __hordeExtractPorts________.saveState)();
            return null;
        };
        await (0, __hordeExtractPorts________.refreshCompanionObserverCapabilities)(liveCompanion);
        if (!stillOwned()) return rejectStale();
        const observerMessages = observationMessageIds.size
            ? liveMessages.filter(message => observationMessageIds.has(String(message.id)))
            : liveMessages.filter(message => sourceMessageIds.includes(message.id)
                || message.responseGroupId === responseGroupId);
        const prompt = (0, __hordeExtractPorts________.companionObserverPrompt)(liveCompanion, observerMessages, details.nowMs || Date.now(),
            sourceMessageIds, responseGroupId, details.relevantMemoryIds);
        if (first?.turnAudit?.affectStatus === 'committed') prompt.push({ role: 'system',
            content: 'Immediate emotional state was already committed with this reply. Return zero state deltas; enrich only evidence-backed memory and conversational understanding.' });
        const observed = await (0, __hordeExtractPorts________.repairCompanionTurnCommit)(liveCompanion, prompt, visibleReply, {
            // An unset observer follows the proven conversation model. The
            // life-builder is a separate workload and may point elsewhere.
            model: liveCompanion.observerModel || liveCompanion.model || liveCompanion.lifeBuilderModel,
            observer: true
        });
        if (!observed?.commit) throw new Error('State Observer returned no valid transaction.');
        if (!stillOwned()) return rejectStale();
        const committedAt = Math.max(Date.now(), details.nowMs || 0);
        const commit = (0, __hordeExtractPorts________.sanitizeCompanionObserverCommit)(liveCompanion, observed.commit, details.nowMs || Date.now());
        if (!commit) return null;
        // The foreground receipt owns affect. The observer must not count it twice.
        const newerReply = liveMessages.some(message => message.role === 'companion' && !message.invalidated
            && message.responseGroupId !== responseGroupId && Number(message.timestamp) > Number(first?.timestamp));
        if (first?.turnAudit?.affectStatus === 'committed' || newerReply) delete commit.state;
        const observerHasAffect = !!commit.state && VHConversationEngine.hasAffect(observed.commit.state);
        if (observerHasAffect) applyCompanionMoodUpdate(liveCompanion, commit.state, committedAt);
        if (commit.state?.conversation) {
            const runtime = companionContinuity(liveCompanion);
            runtime.conversation = VHConversationEngine.receive(runtime.conversation, commit.state.conversation,
                liveMessages.filter(message => sourceMessageIds.includes(message.id)), committedAt);
            VHWorldEngine.acknowledge(liveCompanion,commit.state.conversation.followThrough,visibleReply,committedAt);
            VHWorldEngine.consent(liveCompanion,commit.state.conversation.giftConsent,liveMessages.filter(message=>sourceMessageIds.includes(message.id)),committedAt);
            VHConversationEngine.enactChoice(liveCompanion, commit.state.conversation.choice, liveMessages.filter(message=>sourceMessageIds.includes(message.id)), committedAt, companionSituationAt(liveCompanion,committedAt), VHActivityEngine);
        }
        (0, __hordeExtractPorts________.applyCompanionTurnCommit)(liveCompanion, commit, committedAt,
            details.initiative ? 'autonomy' : 'observer', sourceMessageIds, responseGroupId);
        const continuity = companionContinuity(liveCompanion);
        continuity.revision = Math.max(0, Number(continuity.revision) || 0) + 1;
        if (first?.turnAudit) {
            if (observerHasAffect) first.turnAudit.affectStatus = 'committed';
            else if (first.turnAudit.affectStatus !== 'committed') first.turnAudit.affectStatus = 'unavailable';
            first.turnAudit.observerStatus = 'committed';
            first.turnAudit.observerRetryAt = 0;
            first.turnAudit.observerModel = liveCompanion.observerModel || liveCompanion.model || liveCompanion.lifeBuilderModel || '';
            first.turnAudit.observerBaseRevision = baseRevision;
            first.turnAudit.observerCommittedRevision = continuity.revision;
        }
        (0, __hordeExtractPorts________.persistCompanionRuntime)(liveCompanion);
        await (0, __hordeExtractPorts________.saveState)();
        if ((0, __hordeExtractPorts________.state).activeCompanionId === companionId && (0, __hordeExtractPorts________.state).view === 'companionChat') (0, __hordeExtractPorts________.renderCompanionThread)();
        // Further async enrichment must have its own transaction ownership; it
        // cannot mutate this live runtime after the observer has released it.
        return commit;
    }).catch(async error => {
        const liveCompanion = (0, __hordeExtractPorts________.getCompanion)(companionId);
        const liveMessages = liveCompanion && (0, __hordeExtractPorts________.getActiveCompanionTimeline)(companionId)?.id === details.timelineId
            ? (0, __hordeExtractPorts________.getCompanionThread)(companionId) : [];
        const first = liveMessages.find(message => message.responseGroupId === responseGroupId);
        if (first?.turnAudit) {
            first.turnAudit.observerStatus = 'failed';
            first.turnAudit.observerError = String(error?.message || error).slice(0, 300);
        }
        console.warn('Virtual Human State Observer failed:', error);
        try { await (0, __hordeExtractPorts________.saveState)(); } catch (saveError) { /* foreground reply remains valid */ }
        return null;
    }).finally(() => {
        if ((0, __hordeExtractPorts________.companionObserverQueues).get(companionId) === task) (0, __hordeExtractPorts________.companionObserverQueues).delete(companionId);
    });
    (0, __hordeExtractPorts________.companionObserverQueues).set(companionId, task);
    return task;
}

async function sendCompanionMessage(companion, messages, userText, nowMs = Date.now(), options = {}) {
    if (!VHWorldEngine.connected(companion)) throw new Error('Messaging unlocks after the connection request is accepted.');
    if ((0, __hordeExtractPorts________.companionReplyInFlight).has(companion.id)) throw new Error('A reply is already being generated for this human.');
    const replyTimeline = (0, __hordeExtractPorts________.getActiveCompanionTimeline)(companion.id);
    (0, __hordeExtractPorts________.assertCompanionReplyTarget)(companion, replyTimeline, messages);
    // A durable response may already exist if a later observer/UI step failed.
    // Reuse its response group instead of charging for and publishing a duplicate.
    const completedGroup = options.responseGroupId ? messages.filter(message =>
        message.role === 'companion' && !message.invalidated
        && message.responseGroupId === options.responseGroupId) : [];
    if (completedGroup.length) {
        (options.replyBatch || []).forEach(message => { message.awaitingReply = false; message.replyDueAt = 0;
            if (message.attention) message.attention.stage = 'answered'; });
        return { replyMessages: completedGroup,
            pendingPhoto: completedGroup.find(message => message.type === 'photo' && message.pending) || null };
    }
    (0, __hordeExtractPorts________.companionReplyInFlight).add(companion.id);
    try {
    const textProvider = (0, __hordeExtractPorts________.companionTextProviderId)(companion);
    const experience = (0, __hordeExtractPorts________.normalizeCompanionChatExperience)(options.experience || (0, __hordeExtractPorts________.companionChatExperience)(companion.id));
    const userMessage = options.initiative
        ? null
        : (options.existingUserMessage || (0, __hordeExtractPorts________.normalizeCompanionMessage)({
            role: 'user', type: 'text', text: userText, timestamp: nowMs
        }));
    if (userMessage && !messages.includes(userMessage)) messages.push(userMessage);
    if (userMessage) (0, __hordeExtractPorts________.companionApplyMindCues)(companion, userMessage, nowMs);
    // Freeze the exact transcript and inbox batch before any classifier or
    // provider await. A later send belongs to the next turn even when it is
    // appended to the same live timeline while this request is running.
    const requestMessages = messages.slice();
    const requestedBatch = Array.isArray(options.replyBatch) && options.replyBatch.length
        ? options.replyBatch.filter(message => requestMessages.includes(message))
        : (userMessage ? [userMessage] : []);
    const requestLastCompanionAt = requestMessages.reduce((latest, message) =>
        message.role === 'companion' && !message.invalidated
            ? Math.max(latest, Number(message.timestamp) || 0) : latest, 0);
    const sourceMessageIds = options.initiative ? [] : (requestedBatch.length
        ? requestedBatch
        : requestMessages.filter(message => message.role === 'user' && !message.invalidated
            && Number(message.timestamp) >= requestLastCompanionAt
            && (!experience.realTimeLife || (Number(message.readAt || 0) > 0 && Number(message.readAt) <= nowMs))))
        .map(message => String(message.id)).filter(Boolean).slice(-20);
    const turnSnapshot = isPlainObject(options.turnSnapshot) ? (0, __hordeExtractPorts________.safeJsonClone)(options.turnSnapshot) : {
        runtime: (0, __hordeExtractPorts________.captureCompanionRuntime)(companion),
        messageCount: requestMessages.length,
        initiative: options.initiative === true
    };
    const responseGroupId = String(options.responseGroupId
        || livingId('vh_response', `${companion.id}|${nowMs}|${requestMessages.length}|${Math.random()}`));
    (0, __hordeExtractPorts________.companionReplyJobsInFlight).set(companion.id, { responseGroupId, sourceMessageIds: [...sourceMessageIds] });
    // OpenRouter's native web-search tool is not part of the OpenAI-compatible
    // contract used by GPTProto or local servers. All ordinary function tools
    // remain available everywhere.
    const separatedCognition = companion.separatedCognition !== false;
    const tools = (0, __hordeExtractPorts________.companionToolsFor)(companion, textProvider !== 'openrouter', separatedCognition);
    const pendingPersonaVision = !options.initiative ? (0, __hordeExtractPorts________.companionPendingPersonaVision)(companion) : null;
    const startingScenarioThisTurn = !options.initiative
        ? (0, __hordeExtractPorts________.companionConsumeStartingScenario)(companion, userMessage, nowMs) : '';
    const cognitionRuntime = companionContinuity(companion);
    // The separated pipeline keeps the foreground path to one model call.
    // Optional classifiers belong after the visible response; waiting for
    // them here recreated the sluggishness this architecture is meant to fix.
    const labsSocial = !separatedCognition && !options.initiative && userText ? await (0, __hordeExtractPorts________.labsProposal)('social_signal', {
        message: String(userText).slice(0, 1800),
        text: String(userText).slice(0, 1800),
        relationshipContext: `Virtual Human: ${companion.name}; relationship ${companion.mood?.relationship ?? 'unspecified'}; mood ${companion.mood?.label || 'unspecified'}; channel ${options.channel || 'text'}; connection ${companion.connectionType || 'stranger'}; motive ${companion.initialMotive || 'unspecified'}`,
        relationshipDimensions: (0, __hordeExtractPorts________.safeJsonClone)(companion.relationshipDynamics),
        activeBoundaries: cognitionRuntime.boundaries.filter(item => item.status === 'active').slice(-8)
            .map(item => ({ topic: item.topic, rule: item.rule, strength: item.strength, violated: item.violated })),
        playerModel: cognitionRuntime.playerModel.filter(item => item.status === 'active').slice(-10)
            .map(item => ({ kind: item.kind, statement: item.statement, source: item.source, confidence: item.confidence })),
        priorGoal: cognitionRuntime.conversationGoal
    }, 'humans', { priority: 120 }) : null;
    let relevantMemoryIds;
    if (companion.memory.longTerm.length > 8) {
        const memoryQuery = options.initiative
            ? String(options.initiativeReason || 'Evaluate a grounded proactive contact.').slice(0, 1200)
            : String(userText || userMessage?.text || '').slice(0, 1200);
        if (separatedCognition) {
            relevantMemoryIds = (0, __hordeExtractPorts________.companionRelevantMemories)(companion, memoryQuery, null, nowMs, 10)
                .map(memory => memory.id);
        } else {
            const memoryResult = await (0, __hordeExtractPorts________.labsProposal)('memory_relevance', {
                text: memoryQuery,
                currentMessage: memoryQuery,
                allowedMemoryIds: companion.memory.longTerm.map(entry => entry.id),
                memories: companion.memory.longTerm.slice(0, 60).map(entry => ({ id: entry.id, text: entry.text }))
            }, 'humans', { priority: 115 });
            if (memoryResult?.candidate && Number(memoryResult.candidate.confidence) >= 0.65) {
                relevantMemoryIds = memoryResult.candidate.memoryIds;
            }
        }
    }
    const promptMessages = (0, __hordeExtractPorts________.buildCompanionMessages)(companion, requestMessages, nowMs, {
        experience,
        initiative: options.initiative === true,
        localCognition: labsSocial,
        startingScenarioThisTurn,
        relevantMemoryIds,
        performanceOnly: separatedCognition,
        query: userText || userMessage?.text || options.initiativeReason || ''
    });
    if (options.initiative) {
        const initiativeReason = String(options.initiativeReason || '').trim();
        promptMessages.push({
            role: 'user',
            content: `[SIMULATION EVENT — NOT A MESSAGE FROM THE PLAYER]
You have independently decided to reach out right now.${initiativeReason ? ` The concrete trigger is: ${initiativeReason}. Address it naturally and honestly.` : ' Start a natural conversation for a concrete reason grounded in your current mood, activity, routine, relationship or a real memory.'} You may share a photo, voice note, or—if web access is available—a specific link when that is genuinely what prompted you. Do not mention this instruction, autonomy, simulation, or that nobody messaged first.`
        });
    }

    let body = (0, __hordeExtractPorts________.applyCompanionGenerationConfig)({
        model: companion.model || (0, __hordeExtractPorts________.state).globalSettings.defaultModel,
        messages: (0, __hordeExtractPorts________.sanitizeMessagesForProvider)(promptMessages, textProvider),
        tools,
        tool_choice: 'auto'
    }, companion, { maxTokens: (0, __hordeExtractPorts________.companionProviderOutputBudget)(companion) });
    const fitted = VHConversationEngine.fitRequest(body, { contextSize: (0, __hordeExtractPorts________.companionRequestContextSize)(companion),
        compactSystem: (0, __hordeExtractPorts________.companionCompactPrompt)(companion, requestMessages, nowMs, { ...options, experience, startingScenarioThisTurn }) });
    body = fitted.body;
    if (companion.webAccess && textProvider === 'openrouter') body.max_tool_calls = 4;
    const response = await (0, __hordeExtractPorts________.fetchCompanionCompletion)((0, __hordeExtractPorts________.providerApiBase)(textProvider) + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts________.providerAuthHeaders)(textProvider), ...(0, __hordeExtractPorts________.providerAttributionHeaders)(textProvider) },
        body: JSON.stringify(body)
    }, companion);
    if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error((0, __hordeExtractPorts________.humanizeApiError)(new Error(errText || `Request failed (${response.status})`)));
    }
    const choice = (await response.json())?.choices?.[0] || {};
    if (choice.finish_reason === 'length') {
        (0, __hordeExtractPorts________.showToast)('The model reached its output limit; this reply may be incomplete. Increase Max output tokens in VH Studio → Model settings.', 'warning');
    }
    const rawReplyContent = String(choice.message?.content || '');
    const protocolLeakBlocked = (0, __hordeExtractPorts________.companionProtocolLeakDetected)(rawReplyContent);
    const embeddedTools = (0, __hordeExtractPorts________.extractCompanionEmbeddedToolCalls)(rawReplyContent);
    let replyText = (0, __hordeExtractPorts________.companionVisibleReplyLimit)((0, __hordeExtractPorts________.sanitizeCompanionTextReply)(
        (0, __hordeExtractPorts________.quarantineCompanionProtocolText)(embeddedTools.visibleText), companion.name), companion);
    let actions = (0, __hordeExtractPorts________.extractCompanionToolCalls)([
        ...(Array.isArray(choice.message?.tool_calls) ? choice.message.tool_calls : []),
        ...embeddedTools.toolCalls
    ]);
    let foregroundAffect = VHConversationEngine.hasAffect(actions.state) || VHConversationEngine.hasAffect(actions.commit?.state);
    let commitSource = actions.commit ? 'commit_human_turn' : '';
    if (!actions.commit && (actions.state || actions.photo || actions.voice)) {
        actions.commit = {
            state: actions.state || {
                valence_change: 0, arousal_change: 0,
                mood_label: companion.mood.label, relationship_change: 0
            },
            photo: actions.photo ? { decision: 'send', ...actions.photo } : { decision: 'none' },
            voice_note: actions.voice ? { decision: 'send', ...actions.voice } : { decision: 'none' },
            video_clip: { decision: 'none' }
        };
        commitSource = 'legacy_tools';
    }
    if (!actions.commit && !separatedCognition) {
        const repaired = await (0, __hordeExtractPorts________.repairCompanionTurnCommit)(companion, promptMessages, replyText);
        if (repaired?.commit) {
            actions = repaired;
            foregroundAffect = VHConversationEngine.hasAffect(actions.state) || VHConversationEngine.hasAffect(actions.commit?.state);
            if (!replyText && repaired.visibleReply) replyText = repaired.visibleReply;
            commitSource = 'repair';
        }
    }
    if (!actions.commit) {
        actions.commit = {
            state: {
                valence_change: 0, arousal_change: 0,
                mood_label: companion.mood.label, relationship_change: 0
            },
            photo: { decision: 'none' },
            voice_note: { decision: 'none' },
            video_clip: { decision: 'none' }
        };
        actions.state = actions.commit.state;
        commitSource = separatedCognition ? 'observer_pending' : 'frozen_no_receipt';
    }
    const annotationCanDeliver = (Array.isArray(choice.message?.annotations) ? choice.message.annotations : [])
        .some(annotation => annotation?.type === 'url_citation'
            && /^https?:\/\//i.test(String(annotation.url_citation?.url || '')));
    if (!(0, __hordeExtractPorts________.companionHasDeliverableReply)(replyText, actions, companion,
        annotationCanDeliver ? [{ mediaType: 'link' }] : [])) {
        const recovered = await (0, __hordeExtractPorts________.repairCompanionTurnCommit)(companion, promptMessages, '', {
            recoverVisible: true,
            preserveCommit: true
        });
        if (recovered?.visibleReply) replyText = recovered.visibleReply;
    }
    if (actions.photo) actions.commit.photo = { ...actions.commit.photo, ...actions.photo, decision: 'send' };
    if (actions.voice) actions.commit.voice_note = { ...actions.commit.voice_note, ...actions.voice, decision: 'send' };
    const rejectedActions = [];
    if (!isPlainObject(actions.commit.video_clip)) actions.commit.video_clip = { decision: 'none' };
    const pendingClipRequest = [...(companion.videoJobs || [])].reverse().find(job => job.status === 'requested');
    if (actions.commit.video_clip.decision !== 'none') {
        if (!companion.allowVideoClips || !pendingClipRequest) {
            rejectedActions.push(!companion.allowVideoClips ? 'video_permission_disabled' : 'video_request_missing');
            actions.commit.video_clip = { decision: 'none', reason: 'No permitted explicit player clip request is pending.' };
        } else if (!actions.commit.video_clip.request_id) {
            actions.commit.video_clip.request_id = pendingClipRequest.id;
        }
    }
    if (actions.commit.photo?.decision === 'send'
        && (!companion.allowPhotos || !String(actions.commit.photo.scene || '').trim())) {
        rejectedActions.push(!companion.allowPhotos ? 'photo_permission_disabled' : 'photo_scene_missing');
        actions.photo = null;
        actions.commit.photo = {
            decision: 'none',
            reason: !companion.allowPhotos ? 'Photos are disabled by the user.' : 'No generatable scene was supplied.'
        };
    }
    if (actions.commit.voice_note?.decision === 'send'
        && (!companion.allowVoiceNotes || !String(actions.commit.voice_note.text || '').trim())) {
        rejectedActions.push(!companion.allowVoiceNotes ? 'voice_permission_disabled' : 'voice_text_missing');
        actions.voice = null;
        actions.commit.voice_note = {
            decision: 'none',
            reason: !companion.allowVoiceNotes ? 'Voice notes are disabled by the user.' : 'No spoken text was supplied.'
        };
    }
    const alcoholEstablished = companionAlcoholContext(companion, nowMs)
        || /\b(?:drank|drinking|having (?:a )?(?:beer|wine|cocktail|drink)|at (?:a |the )?(?:bar|pub|club|party)|tipsy|drunk)\b/i
            .test(`${replyText} ${actions.commit?.life_event || ''}`);
    if (Number(actions.state?.intoxication_change) > 0
        && (companion.alcoholPattern === 'none' || !alcoholEstablished)) {
        actions.state.intoxication_change = 0;
        rejectedActions.push(companion.alcoholPattern === 'none'
            ? 'alcohol_pattern_none' : 'intoxication_not_established');
    }
    if (actions.state && !companionSexualSystemActive(companion)) {
        const attemptedDesireUpdate = ['desire_change', 'sexual_arousal_change', 'sexual_frustration_change', 'sexual_cooldown_minutes']
            .some(field => Number(actions.state[field]) !== 0)
            || (actions.state.intimacy_outcome && actions.state.intimacy_outcome !== 'none');
        ['desire_change', 'sexual_arousal_change', 'sexual_frustration_change', 'sexual_cooldown_minutes']
            .forEach(field => { actions.state[field] = 0; });
        actions.state.intimacy_outcome = 'none';
        if (attemptedDesireUpdate) rejectedActions.push('adult_desire_system_disabled');
    }
    const annotationLinks = (Array.isArray(choice.message?.annotations) ? choice.message.annotations : [])
        .filter(annotation => annotation?.type === 'url_citation' && /^https?:\/\//i.test(String(annotation.url_citation?.url || '')))
        .map(annotation => ({
            url: String(annotation.url_citation.url).slice(0, 2000),
            title: String(annotation.url_citation.title || '').slice(0, 200),
            mediaType: 'link'
        })).slice(0, 3);
    const sharedLink = actions.link && /^https?:\/\//i.test(String(actions.link.url || ''))
        ? [{
            url: String(actions.link.url).slice(0, 2000),
            title: String(actions.link.title || 'Shared link').slice(0, 200),
            mediaType: ['link', 'meme', 'video', 'article'].includes(actions.link.media_type)
                ? actions.link.media_type : 'link'
        }]
        : [];
    const links = sharedLink.length ? sharedLink : annotationLinks;

    if (!(0, __hordeExtractPorts________.companionHasDeliverableReply)(replyText, actions, companion, links)) {
        // Throw before applying the receipt. Deferred replies already restore a
        // retry gate in their caller, so a provider cannot silently consume the
        // inbox batch as answered when it returned no usable content.
        throw new Error('The conversation model returned no visible reply or deliverable media.');
    }

    (0, __hordeExtractPorts________.assertCompanionReplyTarget)(companion, replyTimeline, messages);
    if (options.validUntil && Date.now() >= options.validUntil) {
        throw new Error('This departure message is no longer timely; the activity has already changed.');
    }
    if (actions.state?.conversation_goal) actions.commit.agency = {
        conversation_goal: actions.state.conversation_goal, decision: 'Continue the conversation', confidence: 100
    };
    if (Array.isArray(actions.state?.commitments)) actions.commit.commitments = actions.state.commitments;
    if (!isPlainObject(actions.commit.agency)) {
        const perceivedMessages = requestMessages.filter(message => sourceMessageIds.includes(String(message.id)));
        actions.commit.agency = {
            perceived_event: options.initiative
                ? String(options.initiativeReason || 'A private reason prompted independent contact.').slice(0, 700)
                : perceivedMessages.map(message => message.text || message.mediaDescription || `[${message.type}]`).join(' / ').slice(0, 700),
            interpretation: '',
            confidence: 100,
            decision: replyText ? 'Reply now' : actions.photo ? 'Send a photo' : actions.voice ? 'Send a voice note' : 'No visible response',
            pressures: (0, __hordeExtractPorts________.companionDecisionPressures)(companion, nowMs),
            conversation_goal: {
                type: 'respond',
                objective: replyText ? 'Respond to the player’s actual message.' : 'Make the selected media decision honestly.',
                reason: 'The provider did not return a complete structured agency receipt.'
            }
        };
    }
    if (actions.state && (!separatedCognition || foregroundAffect)) applyCompanionMoodUpdate(companion, actions.state, nowMs);
    // Media actions must be committed immediately so a photo/voice/clip request
    // can enter its pending UI state. Deeper cognition is observed after the
    // visible reply and never blocks it.
    const immediateCommit = separatedCognition ? {
        photo: actions.commit.photo || { decision: 'none' },
        voice_note: actions.commit.voice_note || { decision: 'none' },
        video_clip: actions.commit.video_clip || { decision: 'none' },
        commitments: actions.commit.commitments || [],
        ...(actions.state?.conversation_goal ? { agency: actions.commit.agency } : {})
    } : actions.commit;
    (0, __hordeExtractPorts________.applyCompanionTurnCommit)(companion, immediateCommit, nowMs,
        options.initiative ? 'autonomy' : 'turn', sourceMessageIds, responseGroupId);
    if (pendingPersonaVision && companion.personaVisualMemory?.avatarFingerprint !== pendingPersonaVision.fingerprint) {
        companion.personaVisualMemory = {
            personaId: pendingPersonaVision.persona.id,
            avatarFingerprint: pendingPersonaVision.fingerprint,
            description: 'Their current profile picture was shared and seen; no reliable visual summary was returned.',
            seenAt: nowMs
        };
    }
    const pendingSocialPhoto = (0, __hordeExtractPorts________.applyCompanionSocialPostCommit)(
        companion, actions.commit, nowMs, options.initiative ? 'autonomy' : 'turn');
    if (userMessage && ['photo', 'voice'].includes(userMessage.type)) {
        userMessage.mediaDescription = String(actions.commit?.player_media_memory || '').trim().slice(0, 600)
            || (userMessage.type === 'photo' ? 'A photo the player shared.' : 'A voice note the player shared.');
    }
    if (foregroundAffect && actions.state?.activity_goal && companion.lifeRuntime?.activities) {
        VHActivityEngine.addGoal(companion.lifeRuntime.activities, actions.state.activity_goal.kind,
            `turn-goal:${responseGroupId}`, nowMs, String(actions.state.activity_goal.label || '').slice(0, 150));
    }
    if (actions.state?.conversation) {
        const continuity = companionContinuity(companion);
        continuity.conversation = VHConversationEngine.receive(continuity.conversation, actions.state.conversation,
            messages.filter(message => sourceMessageIds.includes(message.id)), nowMs);
        VHWorldEngine.acknowledge(companion,actions.state.conversation.followThrough,replyText,nowMs);
        VHWorldEngine.consent(companion,actions.state.conversation.giftConsent,messages.filter(message=>sourceMessageIds.includes(message.id)),nowMs);
        VHConversationEngine.enactChoice(companion, actions.state.conversation.choice, messages.filter(message=>sourceMessageIds.includes(message.id)), nowMs, companionSituationAt(companion,nowMs), VHActivityEngine);
    }
    const turnAudit = {
        contextBudget: fitted.audit,
        finishReason: String(choice.finish_reason || 'unknown'),
        outputTruncated: choice.finish_reason === 'length',
        dialogueQuality: VHConversationEngine.assessDialogue(replyText, requestMessages, nowMs),
        source: commitSource,
        protocolLeakBlocked,
        photoDecision: actions.commit?.photo?.decision || (actions.photo ? 'send' : 'none'),
        photoReason: String(actions.commit?.photo?.reason || '').slice(0, 240),
        voiceDecision: actions.commit?.voice_note?.decision || (actions.voice ? 'send' : 'none'),
        voiceReason: String(actions.commit?.voice_note?.reason || '').slice(0, 240),
        videoDecision: actions.commit?.video_clip?.decision || 'none',
        videoReason: String(actions.commit?.video_clip?.reason || '').slice(0, 240),
        decision: companion.continuityRuntime?.lastDecision?.decision || '',
        interpretation: companion.continuityRuntime?.lastDecision?.interpretation || '',
        pressures: companion.continuityRuntime?.lastDecision?.pressures || [],
        rejectedActions,
        committedAt: nowMs
    };
    turnAudit.affectStatus = foregroundAffect ? 'committed' : 'pending';
    if (separatedCognition) turnAudit.observerStatus = 'pending';

    const newMessages = (0, __hordeExtractPorts________.splitCompanionReplyIntoBubbles)(replyText, experience.replyBursts).map((bubble, index) =>
        (0, __hordeExtractPorts________.normalizeCompanionMessage)({
            role: 'companion', type: 'text', text: bubble,
            timestamp: nowMs + (index + 1) * 400, moodLabel: companion.mood.label,
            links: index === 0 ? links : [],
            responseGroupId, turnAudit: index === 0 ? turnAudit : null,
            turnSnapshot: index === 0 ? turnSnapshot : null,
            autonomous: options.initiative === true
        }));
    if (!newMessages.length && links.length) {
        newMessages.push((0, __hordeExtractPorts________.normalizeCompanionMessage)({
            role: 'companion', type: 'text', text: '',
            timestamp: nowMs + 400, moodLabel: companion.mood.label, links,
            responseGroupId, turnSnapshot, turnAudit,
            autonomous: options.initiative === true
        }));
    }

    // A voice note is its own bubble, spoken content rather than typed text.
    if (actions.voice && String(actions.voice.text || '').trim()) {
        newMessages.push((0, __hordeExtractPorts________.normalizeCompanionMessage)({
            role: 'companion', type: 'voice', text: String(actions.voice.text).trim(),
            timestamp: nowMs + (newMessages.length + 1) * 400, moodLabel: companion.mood.label,
            responseGroupId, turnSnapshot: newMessages.length ? null : turnSnapshot,
            turnAudit: newMessages.length ? null : turnAudit,
            autonomous: options.initiative === true
        }));
    }

    // A photo starts as a pending placeholder — the caller generates the
    // actual image afterward and fills it in, so the thread does not stall
    // waiting on a second, slower network call before showing anything.
    let pendingPhoto = null;
    if (actions.photo && String(actions.photo.scene || '').trim()) {
        pendingPhoto = (0, __hordeExtractPorts________.normalizeCompanionMessage)({
            role: 'companion', type: 'photo', text: String(actions.photo.caption || '').trim(),
            scene: String(actions.photo.scene).trim(), pending: true,
            photoContext:(0, __hordeExtractPorts________.companionPhotoSnapshot)(companion,String(actions.photo.scene),nowMs+(newMessages.length+1)*400),
            captureType: String(actions.photo.capture_type || 'auto'),
            photographer: String(actions.photo.photographer || '').trim(),
            timestamp: nowMs + (newMessages.length + 1) * 400, moodLabel: companion.mood.label,
            responseGroupId, turnSnapshot: newMessages.length ? null : turnSnapshot,
            turnAudit: newMessages.length ? null : turnAudit,
            autonomous: options.initiative === true
        });
        newMessages.push(pendingPhoto);
    }

    newMessages.forEach(m => messages.push(m));
    // Complete the durable inbox claim together with the visible response.
    // Any snapshot before this point retains a retryable pending message.
    (options.replyBatch || (userMessage ? [userMessage] : [])).forEach(message => {
        message.awaitingReply = false;
        message.replyDueAt = 0;
        if (message.attention) message.attention.stage = 'answered';
    });
    companionContinuity(companion).lastExchangeAt = nowMs;
    companionContinuity(companion).revision += 1;
    companion.usage.textTurns += 1;
    (0, __hordeExtractPorts________.consolidateCompanionMemory)(companion, messages);
    (0, __hordeExtractPorts________.persistCompanionRuntime)(companion);
    if ((0, __hordeExtractPorts________.state).activeCompanionId === companion.id && (0, __hordeExtractPorts________.state).view === 'companionChat') (0, __hordeExtractPorts________.renderCompanionThread)();
    const timeline = (0, __hordeExtractPorts________.getActiveCompanionTimeline)(companion.id);
    const observation = separatedCognition
        ? (0, __hordeExtractPorts________.scheduleCompanionTurnObservation)(companion, messages, replyText, {
            timelineId: timeline?.id || '', responseGroupId, sourceMessageIds,
            observationMessageIds: [...requestMessages.map(message => String(message.id)),
                ...newMessages.map(message => String(message.id))],
            relevantMemoryIds, nowMs, initiative: options.initiative === true,
            baseRevision: companionContinuity(companion).revision || 0
        })
        : (0, __hordeExtractPorts________.applyCompanionLabsMemoryGate)(companion, userMessage, newMessages, nowMs);
    return { userMessage, replyMessages: newMessages, mood: companion.mood, pendingPhoto, pendingSocialPhoto, observation };
    } finally {
        (0, __hordeExtractPorts________.companionReplyJobsInFlight).delete(companion.id);
        (0, __hordeExtractPorts________.companionReplyInFlight).delete(companion.id);
    }
}

function companionGarmentVisionRequest(vision,photo,settings,openrouterKey){
    const remote=vision.provider==='openrouter',model=String((remote?vision.openrouterModel:vision.localModel)||'').trim();
    if(!photo)throw Error('Upload an item photo first.');
    if(!model)throw Error('Choose or enter a vision-capable model first.');
    const base=remote?'https://openrouter.ai/api/v1':(0, __hordeExtractPorts________.normalizeOpenAICompatibleBase)(settings.localBaseUrl,'http://127.0.0.1:11434/v1');
    if(!remote&&!['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname))throw Error('Local vision tagging requires a localhost endpoint.');
    const key=remote?String(openrouterKey||'').trim():settings.localApiKey;
    if(remote&&!key)throw Error('Add your OpenRouter API key in Settings first.');
    return {url:base+'/chat/completions',options:{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:`Bearer ${key}`}:{})},body:JSON.stringify({model,max_tokens:400,messages:[{role:'user',content:[{type:'text',text:'Classify only this garment. Return JSON with category (top,bottom,dress,outerwear,underwear,shoes,accessory), tags (array of everyday use/style tags), warmth (0-5). No prose.'},{type:'image_url',image_url:{url:photo}}]}]})}};
}

function companionOpeningContactDue(companion,messages,now){
 const frame=companion.lifeProfile?.world?.frame;if(frame?.openerMode!=='vh_first'||companion.initiativeMode==='off'||!VHWorldEngine.connected(companion)||companion.continuityRuntime?.originScenarioConsumedAt||messages.some(m=>!m.invalidated&&['user','companion'].includes(m.role)))return false;
 const r=VHWorldEngine.ensure(companion);if(!r.openingAt)r.openingAt=now+(frame.openingDelayMinutes??1)*60000;return now>=r.openingAt;
}

function companionDeliverAuthoredOpening(companion,messages,now=Date.now()){
 const timeline=(0, __hordeExtractPorts________.getActiveCompanionTimeline)(companion.id),text=String(companion.openingMessage||companion.lifeProfile?.world?.frame?.openingMessage||'');
 if(timeline?.vh2||companion.openingMode!=='vh_first'||!text.trim()||companion.continuityRuntime?.originScenarioConsumedAt||messages.some(message=>!message.invalidated&&['user','companion'].includes(message.role)))return false;
 messages.push((0, __hordeExtractPorts________.normalizeCompanionMessage)({
  id:livingId('vh_authored_opening',`${companion.id}|${timeline?.id||'default'}|${text}`),role:'companion',type:'text',text,
  timestamp:now,deliveredAt:now,deliveryState:'delivered',autonomous:true,origin:'authored_opening',responseGroupId:`authored-opening:${timeline?.id||'default'}`
 }));
 const continuity=companionContinuity(companion);continuity.originScenarioConsumedAt=now;continuity.lastExchangeAt=now;
 companionRecordContinuityEvent(companion,{type:'origin',summary:companion.startingScenario?`They opened the conversation from the authored situation: ${companion.startingScenario}`:'They sent the authored first message.',interpretation:'This exact opening message is a one-time event, not a repeating script.',certainty:100,createdAt:now,perceivedAt:now,dedupeKey:`authored-opening:${timeline?.id||'default'}`});
 (0, __hordeExtractPorts________.persistCompanionRuntime)(companion);return true;
}

async function rerollLastCompanionReply() {
    const companion = (0, __hordeExtractPorts________.getCompanion)((0, __hordeExtractPorts________.state).activeCompanionId);
    if ((0, __hordeExtractPorts________.companionTimelineBusy)(companion)) return;
    const messages = companion && (0, __hordeExtractPorts________.getCompanionThread)(companion.id);
    const hasTextCredentials = !!companion && (0, __hordeExtractPorts________.providerHasCredentials)((0, __hordeExtractPorts________.companionTextProviderId)(companion));
    if (!companion || !messages?.length || !hasTextCredentials) {
        return (0, __hordeExtractPorts________.showToast)(!hasTextCredentials ? 'Conversation provider API key missing (Settings).' : 'Nothing to reroll.', 'info');
    }
    // A model reply can intentionally be split into several texting bubbles.
    // Reroll the latest explicit response group, using its first bubble as the
    // boundary, instead of trusting a historical message-count snapshot that
    // could also remove an earlier user message or response group.
    const latestReply = [...messages].reverse().find(message => message.role === 'companion' && !message.pending);
    if (!latestReply) return (0, __hordeExtractPorts________.showToast)('There is no completed reply to reroll.', 'info');
    const groupId = String(latestReply.responseGroupId || '');
    const groupIndexes = messages.map((message, index) => ({ message, index }))
        .filter(item => item.message.role === 'companion'
            && (groupId ? item.message.responseGroupId === groupId : item.message === latestReply));
    const snapshotMessage = groupIndexes.map(item => item.message)
        .find(message => isPlainObject(message.turnSnapshot));
    if (!snapshotMessage) return (0, __hordeExtractPorts________.showToast)('This reply predates reversible Virtual Human turns.', 'info');
    const lastGroupIndex = groupIndexes[groupIndexes.length - 1].index;
    if (messages.slice(lastGroupIndex + 1).some(message => message.role === 'user')) {
        return (0, __hordeExtractPorts________.showToast)('The latest human reply already has a newer player message after it. Wait for that message to resolve before rerolling.', 'info');
    }
    const snapshot = (0, __hordeExtractPorts________.safeJsonClone)(snapshotMessage.turnSnapshot);
    const cutAt = groupIndexes[0].index;
    const backupMessages = (0, __hordeExtractPorts________.safeJsonClone)(messages);
    const removed = messages.slice(cutAt);
    removed.forEach(message => { message.invalidated = true; });
    const backupRuntime = (0, __hordeExtractPorts________.captureCompanionRuntime)(companion);
    (0, __hordeExtractPorts________.applyCompanionRuntime)(companion, snapshot.runtime);
    messages.splice(cutAt);
    const trigger = snapshot.initiative ? null : [...messages].reverse().find(message => message.role === 'user');
    (0, __hordeExtractPorts________.setCompanionTyping)(true, `${companion.name || 'They'} is rewriting…`);
    (0, __hordeExtractPorts________.renderCompanionThread)();
    try {
        const result = await (0, __hordeExtractPorts________.sendCompanionMessage)(companion, messages, trigger?.text || '', Date.now(), {
            existingUserMessage: trigger || undefined,
            initiative: snapshot.initiative === true,
            turnSnapshot: snapshot
        });
        if (result.pendingPhoto) (0, __hordeExtractPorts________.resolveCompanionPendingPhoto)(companion, result.pendingPhoto);
        if (result.pendingSocialPhoto) (0, __hordeExtractPorts________.resolveCompanionSocialPhoto)(companion, result.pendingSocialPhoto);
        await (0, __hordeExtractPorts________.saveState)();
        (0, __hordeExtractPorts________.renderCompanionThread)();
        (0, __hordeExtractPorts________.showToast)(`Reply regenerated (${removed.length} bubble${removed.length === 1 ? '' : 's'} replaced); only that reply's consequences were rolled back.`, 'success');
    } catch (error) {
        messages.splice(0, messages.length, ...backupMessages.map((0, __hordeExtractPorts________.normalizeCompanionMessage)));
        (0, __hordeExtractPorts________.applyCompanionRuntime)(companion, backupRuntime);
        await (0, __hordeExtractPorts________.saveState)();
        (0, __hordeExtractPorts________.renderCompanionThread)();
        (0, __hordeExtractPorts________.showToast)('Reroll failed; the previous reply was restored. ' + error.message, 'error');
    } finally {
        (0, __hordeExtractPorts________.setCompanionTyping)(false);
    }
}

async function rerollCompanionReplyFromMessage(messageId) {
    const companion = (0, __hordeExtractPorts________.getCompanion)((0, __hordeExtractPorts________.state).activeCompanionId);
    const messages = companion && (0, __hordeExtractPorts________.getCompanionThread)(companion.id);
    const target = messages?.find(message => message.id === messageId && message.protocolLeak);
    if (!target) return (0, __hordeExtractPorts________.showToast)('That broken reply is no longer present.', 'info');
    const latestReply = [...messages].reverse().find(message => message.role === 'companion' && !message.pending);
    if (latestReply !== target) {
        return (0, __hordeExtractPorts________.showToast)('Only the latest reply can be regenerated safely; later turns depend on older state.', 'info');
    }
    if (!target.turnSnapshot) {
        return (0, __hordeExtractPorts________.showToast)('This older broken reply predates reversible Virtual Human turns. Start a new timeline or remove the conversation.', 'info');
    }
    await (0, __hordeExtractPorts________.rerollLastCompanionReply)();
}

async function queueCompanionUserMessage(payload) {
    const companion = (0, __hordeExtractPorts________.getCompanion)((0, __hordeExtractPorts________.state).activeCompanionId);
    const text = String(payload?.text || '').trim();
    const type = ['text', 'photo', 'voice', 'clip_request'].includes(payload?.type) ? payload.type : 'text';
    if (!companion || (!text && type === 'text')) return;
    if((0, __hordeExtractPorts________.getActiveCompanionTimeline)(companion.id)?.vh2?.conversationDeleted)return vh2NewConversationDialog(companion);
    if((0, __hordeExtractPorts________.getActiveCompanionTimeline)(companion.id)?.vh2){
        const timeline=(0, __hordeExtractPorts________.getActiveCompanionTimeline)(companion.id);await vh2Enqueue(timeline,'receive_message',{text:text||(type==='photo'?'[Photo attached]':type==='voice'?'[Voice note attached]':'[Clip request]'),messageType:type,...(type==='photo'?{attachment:payload.photo}:type==='voice'?{attachment:payload.audio}:{})});
        // The durable outbox owns retry. Let command delivery and generation
        // continue without keeping the composer handler open for a full status
        // sweep and whole-state reconciliation.
        vh2Poll(companion,timeline,{lightweight:true}).catch(error=>console.error('VH2 message delivery:',error));return;
    }
    if (!VHWorldEngine.connected(companion)) return (0, __hordeExtractPorts________.showToast)('Send a connection request and wait for acceptance before messaging.','info');
    if (!(0, __hordeExtractPorts________.providerHasCredentials)((0, __hordeExtractPorts________.companionTextProviderId)(companion))) {
        return (0, __hordeExtractPorts________.showToast)(`${(0, __hordeExtractPorts________.providerDisplayName)((0, __hordeExtractPorts________.companionTextProviderId)(companion))} API key missing (Settings).`, 'error');
    }
    const messages = (0, __hordeExtractPorts________.getCompanionThread)(companion.id);
    const activeTimeline = (0, __hordeExtractPorts________.getActiveCompanionTimeline)(companion.id);
    if (activeTimeline) (0, __hordeExtractPorts________.applyCompanionSilenceProgress)(companion, activeTimeline, Date.now());
    const experience = (0, __hordeExtractPorts________.companionChatExperience)(companion.id);
    const returnSilence = (0, __hordeExtractPorts________.companionCurrentSilence)(companion, messages, Date.now(), experience);

    const optimisticUser = (0, __hordeExtractPorts________.normalizeCompanionMessage)({
        role: 'user', type, text, photo: payload?.photo || '', audio: payload?.audio || '',
        audioFormat: payload?.audioFormat || '', timestamp: Date.now(),
        videoRequestId: payload?.videoRequestId || '', clipType: payload?.clipType || 'custom',
        cameraRig: payload?.cameraRig || 'selfie',
        deliveryState: 'sent', awaitingReply: true,
        returnGapMs: returnSilence.unanswered.shouldAcknowledgeSilence ? returnSilence.durationMs : 0,
        returnSilenceStage: returnSilence.stage,
        returnAnchorAt: Number(returnSilence.anchor?.timestamp) || 0
    });
    const plan = (0, __hordeExtractPorts________.companionResponsePlan)(companion, optimisticUser, optimisticUser.timestamp, experience);
    optimisticUser.deliveredAt = plan.deliveredAt;
    optimisticUser.readAt = plan.readAt;
    optimisticUser.replyDueAt = plan.replyDueAt;
    optimisticUser.awaitingReply = plan.willReply;
    optimisticUser.deferredReason = plan.reason;
    optimisticUser.attention = plan.attention;
    messages.push(optimisticUser);
    globalThis.HordeTinyBrain3?.observe('human', optimisticUser.text);
    (0, __hordeExtractPorts________.companionRecordResponsePlan)(companion, optimisticUser, plan, optimisticUser.timestamp);
    (0, __hordeExtractPorts________.persistCompanionRuntime)(companion);
    // The sent bubble is immediate UI state. Durability still completes before
    // a reply job can claim it, but a large persisted transcript cannot make
    // the composer look frozen.
    (0, __hordeExtractPorts________.renderCompanionThread)();
    await (0, __hordeExtractPorts________.saveState)();

    if (experience.replyDelays && plan.life.availability === 'asleep') {
        (0, __hordeExtractPorts________.showToast)(`${companion.name || 'They'} is asleep. The message will be seen after they wake.`, 'info');
    } else if (experience.replyDelays && plan.life.availability === 'busy') {
        (0, __hordeExtractPorts________.showToast)(`${companion.name || 'They'} is ${plan.life.label}; your message may sit for a while.`, 'info');
    } else if (!plan.willReply) {
        (0, __hordeExtractPorts________.showToast)(plan.dynamics?.cooldownUntil > optimisticUser.timestamp
            ? `${companion.name || 'They'} is still cooling off and may read this without answering.`
            : `${companion.name || 'They'} may read this without answering.`, 'info');
    }
    (0, __hordeExtractPorts________.processCompanionAgency)().catch(error => console.error('Could not advance message delivery:', error));
}
return { splitCompanionReplyIntoBubbles, sanitizeCompanionTextReply, repairCompanionProtocolLeaks, companionCompletionFailure, repairCompanionTurnCommit, companionObserverPrompt, sanitizeCompanionObserverCommit, scheduleCompanionTurnObservation, sendCompanionMessage, companionGarmentVisionRequest, companionOpeningContactDue, companionDeliverAuthoredOpening, rerollLastCompanionReply, rerollCompanionReplyFromMessage, queueCompanionUserMessage };
}
__hordeExtractRoot________.HordeCompanionConversation = { create };
})(globalThis);
