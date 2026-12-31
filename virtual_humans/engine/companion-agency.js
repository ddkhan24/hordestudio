/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____) {
function create(__hordeExtractPorts_____) {
function companionEmotionIntensityLabel(emotion, value) {
    const labels = (0, __hordeExtractPorts_____.COMPANION_EMOTION_INTENSITIES)[emotion] || [emotion, emotion, emotion];
    return labels[value >= 72 ? 2 : value >= 34 ? 1 : 0];
}

function companionEmotionBlend(vector) {
    const ranked = COMPANION_EMOTIONS.map(emotion => [emotion, Number(vector?.[emotion]) || 0])
        .sort((a, b) => b[1] - a[1]);
    if (ranked[1][1] < 24 || ranked[0][1] - ranked[1][1] > 38) return '';
    const pair = (0, __hordeExtractPorts_____.COMPANION_EMOTION_DYADS).find(([a, b]) =>
        (a === ranked[0][0] && b === ranked[1][0]) || (b === ranked[0][0] && a === ranked[1][0]));
    return pair?.[2] || '';
}

function companionEmotionActionTendencies(vector) {
    const tendencies = {
        joy: 'approach, share or play', trust: 'cooperate, disclose or become vulnerable',
        fear: 'avoid, freeze or seek reassurance', surprise: 'pause, orient or investigate',
        sadness: 'withdraw, seek comfort or ruminate', disgust: 'reject, distance or condemn',
        anger: 'confront, criticize or reclaim control', anticipation: 'plan, check or pursue'
    };
    return COMPANION_EMOTIONS.map(emotion => [emotion, Number(vector?.[emotion]) || 0])
        .filter(([, value]) => value >= 32).sort((a, b) => b[1] - a[1]).slice(0, 3)
        .map(([emotion]) => tendencies[emotion]);
}

function companionEmotionSummary(companion, nowMs = Date.now()) {
    const stateNow = advanceCompanionEmotionState(companion, nowMs);
    const ranked = COMPANION_EMOTIONS.map(emotion => [emotion, stateNow.felt[emotion]])
        .sort((a, b) => b[1] - a[1]);
    const targetRanked = COMPANION_EMOTIONS.map(emotion => [emotion, stateNow.towardPlayer[emotion]])
        .sort((a, b) => b[1] - a[1]);
    const expressed = companionExpressedEmotionVector(companion, stateNow);
    const expressedRanked = COMPANION_EMOTIONS.map(emotion => [emotion, expressed[emotion]])
        .sort((a, b) => b[1] - a[1]);
    const feltText = ranked.filter(([, value]) => value >= 12).slice(0, 3)
        .map(([emotion, value]) => `${(0, __hordeExtractPorts_____.companionEmotionIntensityLabel)(emotion, value)} ${Math.round(value)}/100`).join(', ') || 'emotionally settled';
    const targetText = targetRanked.filter(([, value]) => value >= 12).slice(0, 3)
        .map(([emotion, value]) => `${emotion} ${Math.round(value)}/100`).join(', ') || 'no strong player-directed emotion';
    const expressedText = expressedRanked.filter(([, value]) => value >= 12).slice(0, 2)
        .map(([emotion, value]) => `${emotion} ${Math.round(value)}/100`).join(', ') || 'little visible emotion';
    const blend = (0, __hordeExtractPorts_____.companionEmotionBlend)(stateNow.felt);
    const tendencies = (0, __hordeExtractPorts_____.companionEmotionActionTendencies)({ ...stateNow.felt,
        ...Object.fromEntries(COMPANION_EMOTIONS.map(emotion => [emotion,
            Math.max(stateNow.felt[emotion], stateNow.towardPlayer[emotion])])) });
    return `Felt: ${feltText}${blend ? `; likely blend: ${blend}` : ''}. Toward the player: ${targetText}. Expression currently shows: ${expressedText}. Action pressures: ${tendencies.length ? tendencies.join('; ') : 'none strong'}.`;
}

function companionSexualDecisionState(companion, dynamics = null, nowMs = Date.now()) {
    const stateNow = dynamics || advanceCompanionHumanDynamics(companion, nowMs);
    if (!companionSexualSystemActive(companion)) {
        return { enabled: false, desire: 0, arousal: 0, frustration: 0, impulse: 0,
            attraction: companion?.relationshipDynamics?.attraction || 0, canInitiate: false };
    }
    const { confidence, risk } = companionSexualFactors(companion);
    const attraction = livingClamp(Number(companion.relationshipDynamics?.attraction) || 0, -100, 100);
    // Desire can exist without attraction. Attraction only directs a portion of
    // that pressure toward the player; trust is deliberately absent here.
    const directedAttraction = livingClamp(Math.max(0, attraction), 0, 100);
    const restraint = livingClamp(stateNow.inhibition + stateNow.postIntimacyCalm * 0.28
        + Math.max(0, stateNow.anger - 45) * 0.2, 0, 100);
    const rawImpulse = stateNow.sexualArousal * 0.48
        + stateNow.desire * 0.24
        + stateNow.sexualFrustration * 0.16
        + directedAttraction * 0.12;
    const impulse = livingClamp(rawImpulse * confidence * risk * (1.18 - restraint / 125), 0, 100);
    const cooling = stateNow.sexualCooldownUntil > nowMs;
    const context = companionSexualContext(companion, nowMs);
    const hasBandwidth = context.situation.availability === 'available'
        && context.situation.source !== 'travel' && !context.withPeople
        && stateNow.cooldownUntil <= nowMs;
    return {
        enabled: true,
        desire: stateNow.desire,
        arousal: stateNow.sexualArousal,
        frustration: stateNow.sexualFrustration,
        impulse,
        attraction,
        restraint,
        cooling,
        aftereffect: stateNow.intimacyAftereffect,
        canInitiate: companion.sexualInitiative === true && hasBandwidth && attraction >= 10 && !cooling && impulse >= 55
    };
}

function companionDynamicsDescription(companion, nowMs = Date.now()) {
    const dynamics = advanceCompanionHumanDynamics(companion, nowMs);
    const sexuality = (0, __hordeExtractPorts_____.companionSexualDecisionState)(companion, dynamics, nowMs);
    const bands = value => value >= 75 ? 'very high' : value >= 50 ? 'high' : value >= 25 ? 'noticeable' : 'low';
    const energy = dynamics.energy >= 70 ? 'well-rested' : dynamics.energy >= 42 ? 'functional' : dynamics.energy >= 20 ? 'tired' : 'exhausted';
    const inhibition = dynamics.inhibition >= 70 ? 'strong self-control' : dynamics.inhibition >= 42 ? 'ordinary restraint' : dynamics.inhibition >= 20 ? 'lowered restraint' : 'very impulsive';
    const alcohol = dynamics.intoxication < 8 ? 'sober' : dynamics.intoxication < 30 ? 'mildly affected by alcohol' : dynamics.intoxication < 60 ? 'intoxicated' : 'heavily intoxicated';
    const cooldown = dynamics.cooldownUntil > nowMs
        ? ` Cooling off until about ${(0, __hordeExtractPorts_____.companionTimestampLabel)(companion, dynamics.cooldownUntil)}${dynamics.cooldownReason ? ` because ${dynamics.cooldownReason}` : ''}.`
        : '';
    const libido = sexuality.enabled
        ? ` Adult desire system: drive ${Math.round(sexuality.desire)}/100; current sexual arousal ${Math.round(sexuality.arousal)}/100; sexual frustration ${Math.round(sexuality.frustration)}/100; expression impulse ${Math.round(sexuality.impulse)}/100; current attraction toward the player ${Math.round(sexuality.attraction)}/100. These are private feelings, not consent, attachment or a command to act. Desire may remain unspoken; continue the current topic and responsibilities when appropriate.${sexuality.aftereffect !== 'none' ? ` Intimacy aftereffect: ${sexuality.aftereffect}.` : ''}`
        : ' Adult desire system is disabled.';
    return `energy ${Math.round(dynamics.energy)}/100 (${energy}); stress ${Math.round(dynamics.stress)}/100 (${bands(dynamics.stress)}); unmet social need ${Math.round(dynamics.socialNeed)}/100 (${bands(dynamics.socialNeed)}); anger ${Math.round(dynamics.anger)}/100 (${bands(dynamics.anger)}); ${alcohol}, with ${inhibition}.${cooldown}${libido}`;
}

function formatCompanionUtcOffset(rawMinutes) {
    const minutes = livingClamp(Math.round(Number(rawMinutes) || 0), -720, 840);
    const sign = minutes >= 0 ? '+' : '−';
    const absolute = Math.abs(minutes);
    return `UTC${sign}${String(Math.floor(absolute / 60)).padStart(2, '0')}:${String(absolute % 60).padStart(2, '0')}`;
}

function companionWeatherLabel(environment) {
    if (!environment || !environment.fetchedAt) return '';
    const code = Number(environment.weatherCode);
    let condition = code === 0 ? 'clear'
        : [1, 2].includes(code) ? 'partly cloudy'
        : code === 3 ? 'overcast'
        : [45, 48].includes(code) ? 'foggy'
        : code >= 51 && code <= 67 ? 'rainy'
        : code >= 71 && code <= 77 ? 'snowy'
        : code >= 80 && code <= 82 ? 'showery'
        : code >= 95 ? 'stormy' : '';
    const temperature = Number.isFinite(environment.temperature) ? `${Math.round(environment.temperature)}°C` : '';
    const daylight = environment.isDay === true ? 'daylight' : environment.isDay === false ? 'after dark' : '';
    return [condition, temperature, daylight].filter(Boolean).join(', ');
}

function companionResponsePlan(companion, message, nowMs, rawExperience = null) {
    const experience = (0, __hordeExtractPorts_____.normalizeCompanionChatExperience)(rawExperience);
    const dynamics = advanceCompanionHumanDynamics(companion, nowMs);
    const emotions = advanceCompanionEmotionState(companion, nowMs);
    const context = companionAttentionContext(companion, nowMs, experience);
    context.inboxKey = String(message.id || '').slice(0, 1000);
    const deliveredAt = experience.replyDelays ? nowMs + 500 : nowMs;
    const attention = decideCompanionAttention(companion, { ...message, deliveredAt },
        experience.replyDelays ? deliveredAt : nowMs, experience, context);
    const mindMechanics = (0, __hordeExtractPorts_____.COMPANION_MIND)?.mechanics(companion.mindProfile, companion.mindRuntime, {
        now:nowMs,age:companionCurrentAge(companion),libidoEnabled:companionSexualSystemActive(companion)
    });
    const cognitionMechanics = (0, __hordeExtractPorts_____.COMPANION_COGNITION)?.mechanics(companion.cognitionProfile);
    const authoredDelay = experience.replyDelays && attention.stage === 'ready'
        ? livingClamp((((mindMechanics?.replyMultiplier || 1) * (cognitionMechanics?.replyMultiplier || 1)) - 1) * 2 * 60 * 1000, 0, 30 * 60 * 1000) : 0;
    return { deliveredAt, readAt: attention.noticedAt, replyDueAt: attention.stage === 'ready' ? nowMs + authoredDelay : 0,
        willReply: true, reason: context.life.availability, attention, dynamics, emotions, life: context.life };
}

function companionInitiativeDelayMs(companion, anchorMs) {
    const rangeHours = {
        low: [18, 42],
        balanced: [6, 18],
        high: [2, 7]
    }[companion.initiativeMode];
    if (!rangeHours) return Infinity;
    const roll = companionSeededRoll(`${companion.id}|initiative|${new Date(anchorMs).toDateString()}|${anchorMs}`);
    const dynamics = advanceCompanionHumanDynamics(companion, anchorMs);
    const emotions = advanceCompanionEmotionState(companion, anchorMs);
    const sexuality = (0, __hordeExtractPorts_____.companionSexualDecisionState)(companion, dynamics, anchorMs);
    const socialFactor = dynamics.socialNeed >= 75 ? 0.55 : dynamics.socialNeed >= 55 ? 0.78 : 1;
    const impulsivityFactor = dynamics.intoxication >= 45 && dynamics.inhibition < 40 ? 0.62 : 1;
    const desireFactor = sexuality.canInitiate
        ? sexuality.impulse >= 78 ? 0.55 : 0.76 : 1;
    const emotionFactor = emotions.towardPlayer.anticipation >= 55 || emotions.towardPlayer.joy >= 60
        ? 0.72 : emotions.towardPlayer.disgust >= 55 || emotions.towardPlayer.anger >= 62 ? 1.65 : 1;
    const exhaustionFactor = dynamics.energy < 20 ? 1.8 : 1;
    const mindMechanics = (0, __hordeExtractPorts_____.COMPANION_MIND)?.mechanics(companion.mindProfile, companion.mindRuntime, {
        now:anchorMs,age:companionCurrentAge(companion),libidoEnabled:companionSexualSystemActive(companion)
    });
    const mindFactor = mindMechanics?.initiativeMultiplier || 1;
    return (rangeHours[0] + roll * (rangeHours[1] - rangeHours[0]))
        * socialFactor * impulsivityFactor * desireFactor * emotionFactor * exhaustionFactor
        * mindFactor * 60 * 60 * 1000;
}

function companionUnansweredState(messages, nowMs = Date.now()) {
    const thread = Array.isArray(messages) ? messages : [];
    let lastUserIndex = -1;
    for (let index = thread.length - 1; index >= 0; index -= 1) {
        if (thread[index]?.role === 'user' && !thread[index]?.invalidated) {
            lastUserIndex = index;
            break;
        }
    }
    const unanswered = thread.slice(lastUserIndex + 1).filter(message =>
        message?.role === 'companion' && !message.invalidated && !message.pending);
    const responseGroups = new Set();
    unanswered.forEach(message => responseGroups.add(message.responseGroupId || 'legacy-response'));
    const lastMessage = unanswered[unanswered.length - 1] || null;
    return {
        hasUserEverSpoken: lastUserIndex >= 0,
        responseTurns: responseGroups.size,
        messageCount: unanswered.length,
        lastCompanionAt: Number(lastMessage?.timestamp) || 0,
        silentForMs: lastMessage ? Math.max(0, nowMs - Number(lastMessage.timestamp || nowMs)) : 0,
        mayFollowUp: responseGroups.size < 2,
        shouldAcknowledgeSilence: responseGroups.size >= 1
    };
}

function companionCommunicationCadence(messages) {
    const thread = (Array.isArray(messages) ? messages : []).filter(message =>
        ['user', 'companion'].includes(message?.role) && !message.invalidated && !message.pending)
        .slice(-160);
    const replyGaps = [];
    const returnGaps = [];
    for (let index = 1; index < thread.length; index += 1) {
        const prior = thread[index - 1];
        const current = thread[index];
        const gap = Number(current.timestamp) - Number(prior.timestamp);
        if (!Number.isFinite(gap) || gap < 0 || gap > 90 * 86400000) continue;
        if (prior.role === 'user' && current.role === 'companion') replyGaps.push(gap);
        if (prior.role === 'companion' && current.role === 'user') returnGaps.push(gap);
    }
    const median = values => {
        if (!values.length) return 0;
        const sorted = [...values].sort((left, right) => left - right);
        const middle = Math.floor(sorted.length / 2);
        return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    };
    const replyMedianMs = median(replyGaps);
    const returnMedianMs = median(returnGaps);
    return {
        replyMedianMs,
        returnMedianMs,
        replySamples: replyGaps.length,
        returnSamples: returnGaps.length,
        replyPaceFactor: livingClamp(replyMedianMs / 24000 || 1, 0.55, 3),
        silencePaceFactor: livingClamp(returnMedianMs / (18 * 60 * 60 * 1000) || 1, 0.65, 3)
    };
}

function companionElapsedLabel(milliseconds) {
    const minutes = Math.max(0, Math.round(Number(milliseconds) / 60000));
    if (minutes < 2) return 'about a minute';
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.round(minutes / 60);
    if (hours < 36) return `${hours} hour${hours === 1 ? '' : 's'}`;
    const days = Math.round(hours / 24);
    if (days < 45) return `${days} day${days === 1 ? '' : 's'}`;
    const months = Math.round(days / 30);
    return `${months} month${months === 1 ? '' : 's'}`;
}

function companionTimestampLabel(companion, timestamp) {
    const atMs = Number(timestamp);
    if (!Number.isFinite(atMs) || atMs <= 0) return 'an unknown time';
    const options = {
        weekday: 'short', month: 'short', day: 'numeric',
        hour: 'numeric', minute: '2-digit', hour12: true
    };
    if (companionUsesFixedTimezoneOffset(companion)) {
        return companionFixedOffsetDate(companion, atMs).toLocaleString('en-US', { ...options, timeZone: 'UTC' });
    }
    try {
        return new Date(atMs).toLocaleString('en-US', { ...options, timeZone: companion.timezone || undefined });
    } catch (error) {
        return new Date(atMs).toLocaleString('en-US', options);
    }
}

function companionSilenceSensitivity(companion) {
    const authored = [
        companion.relationshipStyle, companion.vulnerabilities,
        companion.personality, companion.contradictions
    ].join(' ').toLowerCase();
    let factor = 1;
    if (/(?:anxious|abandon|cling|reassur|fear.*los|lonely|overthink)/.test(authored)) factor *= 0.68;
    if (/(?:avoidant|independent|self[- ]sufficient|needs? space|emotionally guarded)/.test(authored)) factor *= 1.45;
    const relationship = Number(companion.mood?.relationship) || 0;
    if (relationship >= 55) factor *= 0.78;
    else if (relationship < 8) factor *= 1.35;
    return livingClamp(factor, 0.55, 1.8);
}

function companionSilenceInterpretation(companion, stage) {
    const authored = [companion.relationshipStyle, companion.vulnerabilities, companion.personality]
        .join(' ').toLowerCase();
    const relationship = Number(companion.mood?.relationship) || 0;
    if (relationship < 8) return stage === 'detached'
        ? 'They have stopped expecting this conversation to continue.'
        : 'They mostly assume the player got busy, because the relationship is not close yet.';
    if (/(?:anxious|abandon|cling|overthink|lonely)/.test(authored)) return stage === 'noticed'
        ? 'Their attachment style makes the quiet noticeable and slightly worrying.'
        : 'The unexplained silence touches their fear of being abandoned; they feel worried before they feel angry.';
    if (/(?:avoidant|independent|self[- ]sufficient|needs? space|guarded)/.test(authored)) return stage === 'detached'
        ? 'They protect themselves by emotionally stepping back and matching the distance.'
        : 'They give the player space and refuse to chase, although they still register the distance.';
    if ((Number(companion.relationshipDynamics?.resentment) || 0) >= 30) {
        return 'Existing resentment makes the silence feel dismissive rather than merely accidental.';
    }
    return stage === 'noticed'
        ? 'They notice the broken rhythm but initially assume ordinary life got in the way.'
        : stage === 'concerned'
        ? 'They are unsure whether to worry or feel ignored.'
        : stage === 'hurt'
        ? 'The continued silence now feels personal, even if they do not know the reason.'
        : 'They have begun lowering their expectations and emotionally moving on.';
}

function companionCurrentSilence(companion, messages, nowMs = Date.now(), rawExperience = null) {
    const experience = (0, __hordeExtractPorts_____.normalizeCompanionChatExperience)(rawExperience);
    const unanswered = (0, __hordeExtractPorts_____.companionUnansweredState)(messages, nowMs);
    const anchor = [...(Array.isArray(messages) ? messages : [])].reverse().find(message =>
        message?.role === 'companion' && !message.invalidated && !message.pending) || null;
    const durationMs = unanswered.shouldAcknowledgeSilence && anchor
        ? Math.max(0, nowMs - Number(anchor.timestamp || nowMs)) : 0;
    if (!experience.realTimeLife || !experience.silenceConsequences
        || !unanswered.shouldAcknowledgeSilence || !anchor) {
        return { stage: '', durationMs, anchor, interpretation: '', unanswered };
    }
    const sensitivity = (0, __hordeExtractPorts_____.companionSilenceSensitivity)(companion);
    const cadence = (0, __hordeExtractPorts_____.companionCommunicationCadence)(messages);
    const learnedPace = cadence.returnSamples >= 3 ? cadence.silencePaceFactor : 1;
    const thresholds = {
        noticed: 18 * 60 * 60 * 1000 * sensitivity * learnedPace,
        concerned: 3 * 24 * 60 * 60 * 1000 * sensitivity * learnedPace,
        hurt: 7 * 24 * 60 * 60 * 1000 * sensitivity * learnedPace,
        detached: 21 * 24 * 60 * 60 * 1000 * sensitivity * learnedPace
    };
    let stage = '';
    (0, __hordeExtractPorts_____.COMPANION_SILENCE_STAGE_ORDER).forEach(candidate => {
        if (durationMs >= thresholds[candidate]) stage = candidate;
    });
    return {
        stage, durationMs, anchor, thresholds, sensitivity, unanswered,
        interpretation: stage ? (0, __hordeExtractPorts_____.companionSilenceInterpretation)(companion, stage) : ''
    };
}

function applyCompanionSilenceProgress(companion, timeline, nowMs = Date.now()) {
    if(timeline?.vh2)return false;
    if (!companion || !timeline) return false;
    const current = (0, __hordeExtractPorts_____.companionCurrentSilence)(companion, timeline.messages, nowMs, timeline.experience);
    const silence = timeline.silence ||= (0, __hordeExtractPorts_____.normalizeCompanionSilenceState)();
    const anchorId = String(current.anchor?.id || '');
    if (!anchorId || !current.stage) {
        if (!current.unanswered.shouldAcknowledgeSilence
            && (silence.anchorMessageId || silence.appliedStage)) {
            timeline.silence = (0, __hordeExtractPorts_____.normalizeCompanionSilenceState)();
            return true;
        }
        return false;
    }
    if (silence.anchorMessageId !== anchorId) {
        silence.anchorMessageId = anchorId;
        silence.appliedStage = '';
        silence.changedAt = nowMs;
    }
    const previousIndex = (0, __hordeExtractPorts_____.COMPANION_SILENCE_STAGE_ORDER).indexOf(silence.appliedStage);
    const targetIndex = (0, __hordeExtractPorts_____.COMPANION_SILENCE_STAGE_ORDER).indexOf(current.stage);
    if (targetIndex <= previousIndex) return false;

    const closeness = livingClamp(((Number(companion.mood?.relationship) || 0) + 20) / 80, 0.25, 1.25);
    const changes = {
        noticed: { valence_change: -1, arousal_change: 2, relationship_change: 0, trust_change: 0, warmth_change: 0, resentment_change: 0, stability_change: 0 },
        concerned: { valence_change: -3, arousal_change: 3, relationship_change: -1, trust_change: -1, warmth_change: -1, resentment_change: 1, stability_change: -1 },
        hurt: { valence_change: -6, arousal_change: 2, relationship_change: -2, trust_change: -3, warmth_change: -2, resentment_change: 4, stability_change: -2 },
        detached: { valence_change: -3, arousal_change: -4, relationship_change: -4, trust_change: -2, warmth_change: -5, resentment_change: 3, stability_change: -2 }
    };
    for (let index = previousIndex + 1; index <= targetIndex; index += 1) {
        const stage = (0, __hordeExtractPorts_____.COMPANION_SILENCE_STAGE_ORDER)[index];
        const change = changes[stage];
        applyCompanionMoodUpdate(companion, {
            ...change,
            valence_change: Math.round(change.valence_change * closeness),
            relationship_change: Math.round(change.relationship_change * closeness),
            mood_label: stage === 'detached' ? 'numb' : stage === 'hurt' ? 'hurt' : stage === 'concerned' ? 'anxious' : companion.mood.label,
            emotion_appraisal: {
                summary: `The player has not replied for ${(0, __hordeExtractPorts_____.companionElapsedLabel)(current.durationMs)}.`,
                goal_impact: stage === 'noticed' ? -5 : stage === 'concerned' ? -18 : stage === 'hurt' ? -38 : -48,
                threat: stage === 'noticed' ? 8 : stage === 'concerned' ? 34 : stage === 'hurt' ? 40 : 18,
                loss: stage === 'noticed' ? 2 : stage === 'concerned' ? 12 : stage === 'hurt' ? 32 : 48,
                novelty: stage === 'noticed' ? 25 : 5,
                norm_violation: stage === 'hurt' ? 28 : stage === 'detached' ? 34 : 8,
                control: 15,
                certainty: stage === 'noticed' ? 20 : stage === 'detached' ? 72 : 40,
                social_safety: stage === 'noticed' ? 48 : stage === 'concerned' ? 34 : stage === 'hurt' ? 20 : 16,
                responsibility: 'player'
            },
            toward_player_emotions: {
                fear: stage === 'concerned' ? 7 : 0,
                sadness: stage === 'hurt' ? 10 : stage === 'detached' ? 6 : 2,
                anger: stage === 'hurt' ? 6 : stage === 'detached' ? 4 : 0,
                disgust: stage === 'detached' ? 5 : 0,
                anticipation: stage === 'noticed' ? 4 : -2,
                trust: stage === 'detached' ? -8 : stage === 'hurt' ? -5 : -1
            }
        }, nowMs);
        const eventId = `vh_silence_${anchorId}_${stage}`.slice(0, 100);
        if (!companion.lifeEvents.some(event => event.id === eventId)) {
            companion.lifeEvents.push(normalizeCompanionLifeEvent({
                id: eventId,
                text: `The player had not replied for ${(0, __hordeExtractPorts_____.companionElapsedLabel)(current.durationMs)}. ${(0, __hordeExtractPorts_____.companionSilenceInterpretation)(companion, stage)}`,
                createdAt: nowMs,
                source: 'relationship'
            }));
        }
        const continuity = companionContinuity(companion);
        const summary = `The player has not replied for ${(0, __hordeExtractPorts_____.companionElapsedLabel)(current.durationMs)}.`;
        companionRecordContinuityEvent(companion, {
            type: 'thread_change', summary,
            interpretation: (0, __hordeExtractPorts_____.companionSilenceInterpretation)(companion, stage),
            certainty: stage === 'detached' ? 72 : stage === 'hurt' ? 55 : 35,
            createdAt: nowMs, perceivedAt: nowMs,
            dedupeKey: `silence:${anchorId}:${stage}`
        });
        const unansweredThread = continuity.openThreads.find(item =>
            item.status !== 'resolved' && item.topic === 'Unanswered contact');
        if (unansweredThread) {
            unansweredThread.status = stage === 'noticed' ? 'open' : 'escalating';
            unansweredThread.summary = summary;
            unansweredThread.stakes = (0, __hordeExtractPorts_____.companionSilenceInterpretation)(companion, stage);
            unansweredThread.salience = { noticed: 28, concerned: 48, hurt: 72, detached: 62 }[stage];
            unansweredThread.updatedAt = nowMs;
        } else {
            continuity.openThreads.push(normalizeCompanionOpenThread({
                topic: 'Unanswered contact', summary,
                stakes: (0, __hordeExtractPorts_____.companionSilenceInterpretation)(companion, stage),
                status: stage === 'noticed' ? 'open' : 'escalating',
                salience: { noticed: 28, concerned: 48, hurt: 72, detached: 62 }[stage],
                createdAt: nowMs, updatedAt: nowMs
            }, continuity.openThreads.length));
        }
        companionSetDecisionEvidence(companion, {
            decision: stage === 'detached' ? 'Lower expectations and stop waiting actively' : 'Keep the silence in mind',
            perceived: summary,
            interpretation: (0, __hordeExtractPorts_____.companionSilenceInterpretation)(companion, stage),
            pressures: (0, __hordeExtractPorts_____.companionDecisionPressures)(companion, nowMs),
            confidence: stage === 'detached' ? 72 : 45,
            source: 'kernel', createdAt: nowMs
        });
    }
    silence.appliedStage = current.stage;
    silence.changedAt = nowMs;
    companion.lifeEvents = companion.lifeEvents.slice(-200);
    (0, __hordeExtractPorts_____.persistCompanionRuntime)(companion);
    return true;
}

function companionNextInitiativeAt(companion, messages, nowMs) {
    if (companion.initiativeMode === 'off') return Infinity;
    if (!(0, __hordeExtractPorts_____.companionUnansweredState)(messages, nowMs).mayFollowUp) return Infinity;
    const last = messages[messages.length - 1];
    const anchor = Math.max(companion.lastProactiveAt || 0, last?.timestamp || companion.createdAt || nowMs);
    return anchor + (0, __hordeExtractPorts_____.companionInitiativeDelayMs)(companion, anchor);
}

function companionNextSocialPostAt(companion, anchorMs = Date.now()) {
    if (!companion.socialFeedEnabled || companion.socialPostFrequency === 'manual') return 0;
    const baseHours = { rare: 336, weekly: 168, few_week: 72, daily: 24, active: 10 }[companion.socialPostFrequency] || 72;
    const jitter = 0.76 + companionSeededRoll(`${companion.id}|social|${Math.floor(anchorMs / 3600000)}`) * 0.48;
    return anchorMs + Math.round(baseHours * jitter * 60 * 60 * 1000);
}

function reconcileCompanionSocialSchedule(companion, nowMs = Date.now()) {
    const runtime = companion.socialFeedRuntime;
    if (!companion.socialFeedEnabled || companion.socialPostFrequency === 'manual') {
        if (runtime.nextPostAt !== 0) runtime.nextPostAt = 0;
        return runtime.nextPostAt;
    }
    // Base a repaired schedule on the last real activity, not on app startup.
    // This lets an overdue feed catch up once after the browser was closed
    // instead of postponing the first post every time Horde Studio reopens.
    const latestPostAt = companion.socialPosts.reduce((latest, post) =>
        Math.max(latest, Number(post.createdAt) || 0), 0);
    const anchor = Math.max(
        Number(runtime.lastPostAt) || 0,
        latestPostAt,
        Number(companion.createdAt) || 0
    ) || nowMs;
    const anchoredNextPostAt = (0, __hordeExtractPorts_____.companionNextSocialPostAt)(companion, anchor);
    // v13.5 initialized an empty schedule from the moment the app opened.
    // Repair that one-time false future date when no posting attempt has ever
    // occurred, while preserving every genuine retry or authored schedule.
    if (Number(runtime.nextPostAt) > 0) {
        if (!runtime.lastAttemptAt && !runtime.lastGateAt && anchoredNextPostAt < runtime.nextPostAt) {
            runtime.nextPostAt = anchoredNextPostAt;
        }
        return runtime.nextPostAt;
    }
    runtime.nextPostAt = anchoredNextPostAt;
    return runtime.nextPostAt;
}

function companionSocialRetryAt(companion, nowMs = Date.now()) {
    const failures = livingClamp(Number(companion.socialFeedRuntime?.consecutiveFailures) || 1, 1, 6);
    return nowMs + Math.min(6 * 60 * 60 * 1000, 30 * 60 * 1000 * (2 ** (failures - 1)));
}

function companionSocialMinimumGapMs(companion) {
    const hours = { manual: Infinity, rare: 168, weekly: 72, few_week: 28, daily: 12, active: 4 }[companion.socialPostFrequency] ?? 28;
    return hours === Infinity ? Infinity : hours * 60 * 60 * 1000;
}

function companionSocialBehaviorSummary(companion) {
    const types = companion.socialContentTypes?.length ? companion.socialContentTypes : ['everyday'];
    const social = companion.socialRelationship || { role: companion.socialPlayerRole || 'stranger', totalTips: 0 };
    return `Format: ${companion.socialPlatform}. Audience: ${companion.socialAudience}. Posting: ${companion.socialFeedEnabled ? companion.socialPostFrequency : 'paused'}. Player social role: ${social.role}; engagement ${social.engagement || 0}/100; fictional tips received ${social.totalTips || 0} ${companion.socialCurrency}. Photo share: ${companion.socialPhotoRatio}%. Thirst-trap intensity: ${companion.socialThirstTrapLevel}%. Adult content: ${companion.socialAdultLevel}. Monetization: ${companion.socialMonetization}; subscription price ${companion.socialSubscriptionPrice} ${companion.socialCurrency}. Allowed content only: ${types.join(', ')}. Writing voice: ${companion.socialWritingStyle || companion.textingStyle || 'natural to this person'}. Access rules: ${companion.socialAccessRules || 'none authored'}. Custom rules: ${companion.socialPostingRules || 'none'}.`;
}

async function refreshCompanionEnvironment(companion, nowMs = Date.now(), force = false) {
    if (!companion.lifeWeatherEnabled || companion.locationMode === 'custom'
        || !Number.isFinite(companion.locationLatitude) || !Number.isFinite(companion.locationLongitude)) {
        return companion.lifeRuntime?.environment || null;
    }
    const existing = companion.lifeRuntime?.environment || normalizeCompanionEnvironment(null);
    if (!force && existing.fetchedAt && nowMs - existing.fetchedAt < 30 * 60 * 1000) return existing;
    if ((0, __hordeExtractPorts_____.companionEnvironmentInFlight).has(companion.id)) return (0, __hordeExtractPorts_____.companionEnvironmentInFlight).get(companion.id);
    const request = (async () => {
        const query = new URLSearchParams({
            latitude: String(companion.locationLatitude),
            longitude: String(companion.locationLongitude),
            current: 'temperature_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m',
            daily: 'sunrise,sunset',
            timezone: 'auto',
            forecast_days: '1'
        });
        try {
            const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`);
            if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
            const data = await response.json();
            const environment = normalizeCompanionEnvironment({
                fetchedAt: nowMs,
                temperature: data?.current?.temperature_2m,
                apparentTemperature: data?.current?.apparent_temperature,
                weatherCode: data?.current?.weather_code,
                precipitation: data?.current?.precipitation,
                cloudCover: data?.current?.cloud_cover,
                windSpeed: data?.current?.wind_speed_10m,
                isDay: data?.current?.is_day,
                sunrise: data?.daily?.sunrise?.[0],
                sunset: data?.daily?.sunset?.[0],
                stale: false
            });
            companion.lifeRuntime.environment = environment;
            return environment;
        } catch (error) {
            console.warn('Virtual Human environment refresh failed:', error);
            if (existing.fetchedAt) companion.lifeRuntime.environment = { ...existing, stale: true };
            return companion.lifeRuntime.environment;
        } finally {
            (0, __hordeExtractPorts_____.companionEnvironmentInFlight).delete(companion.id);
        }
    })();
    (0, __hordeExtractPorts_____.companionEnvironmentInFlight).set(companion.id, request);
    return request;
}

function companionAutonomyHealthReport(companion, days = 28, nowMs = Date.now()) {
    const horizonDays = livingClamp(Math.round(Number(days) || 28), 7, 84);
    const life = companion.lifeProfile || normalizeCompanionLifeProfile({});
    const findings = [];
    let impossibleTravel = 0;
    let scheduleOverlaps = 0;
    for (let day = 0; day < 7; day += 1) {
        const blocks = life.weeklySchedule.filter(block => block.days.includes(day)).sort((a, b) => a.startMinute - b.startMinute);
        for (let index = 1; index < blocks.length; index += 1) {
            const previous = blocks[index - 1];
            const current = blocks[index];
            if (current.startMinute < previous.endMinute) scheduleOverlaps += 1;
            const from = life.places.find(place => place.id === previous.placeId);
            const to = life.places.find(place => place.id === current.placeId);
            if (from && to && from.id !== to.id) {
                const required = life.travelLegs?.find(leg => leg.from === from.id && leg.to === to.id)?.minutes ?? ((from.travelMinutesFromHome || 0) + (to.travelMinutesFromHome || 0));
                if (current.startMinute - previous.endMinute < Math.max(5, required)) impossibleTravel += 1;
            }
        }
    }
    const postsPerDay = { manual: 0, rare: 1 / 14, weekly: 1 / 7, few_week: 1 / 3, daily: 1, active: 2.4 }[companion.socialPostFrequency] || 0;
    const initiativePerDay = { off: 0, low: 0.65, balanced: 1.7, high: 4 }[companion.initiativeMode] || 0;
    const estimatedPosts = Math.round(horizonDays * postsPerDay);
    const estimatedMessages = Math.round(horizonDays * initiativePerDay);
    const maximumCalls = estimatedPosts + estimatedMessages;
    const recentPostTexts = (companion.socialPosts || []).slice(-30)
        .map(post => String(post.text || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim())
        .filter(Boolean);
    const repeatedPosts = recentPostTexts.length - new Set(recentPostTexts).size;
    const liveSocial = companionSocialWorldState(companion);
    const relationshipJumps = liveSocial.people.reduce((sum, relation) => sum
        + relation.relationshipEvents.filter(event => Math.abs(event.closenessDelta) > 3 || Math.abs(event.tensionDelta) > 3).length, 0);
    const recentReplies = (0, __hordeExtractPorts_____.getCompanionThread)(companion.id).filter(message => message.role === 'companion' && !message.invalidated).slice(-20);
    const narratedReplies = recentReplies.filter(message => /(^|\n)\s*(?:\*[^*]+\*|\[[^\]]+\])/.test(String(message.text || ''))).length;
    const averageReplyLength = recentReplies.length
        ? recentReplies.reduce((sum, message) => sum + String(message.text || '').length, 0) / recentReplies.length : 0;
    const terseStyle = /\b(short|brief|terse|dry|one[- ]?line|minimal)\b/i.test(companion.textingStyle || '');
    if (!life.initializedAt) findings.push({ severity: 'warning', text: 'Active Life is not initialized; availability will rely on the simpler fallback routine.' });
    if (!life.socialCircle.length) findings.push({ severity: 'info', text: 'No supporting cast is authored, so off-screen social pressure will be limited.' });
    if (scheduleOverlaps) findings.push({ severity: 'warning', text: `${scheduleOverlaps} weekly schedule overlap${scheduleOverlaps === 1 ? '' : 's'} may produce conflicting commitments.` });
    if (impossibleTravel) findings.push({ severity: 'warning', text: `${impossibleTravel} transition${impossibleTravel === 1 ? '' : 's'} leave less travel time than the authored places imply.` });
    if (estimatedMessages > horizonDays * 2.5) findings.push({ severity: 'warning', text: 'High initiative may feel spammy over a multi-week simulation; this is advisory and will not change it.' });
    if (estimatedPosts > horizonDays * 1.5) findings.push({ severity: 'warning', text: 'The feed may repeat itself at this frequency unless the life profile has varied activities.' });
    if (repeatedPosts) findings.push({ severity: 'warning', text: `${repeatedPosts} recent social post${repeatedPosts === 1 ? '' : 's'} repeat exact wording.` });
    if (relationshipJumps) findings.push({ severity: 'warning', text: `${relationshipJumps} supporting-cast relationship update${relationshipJumps === 1 ? '' : 's'} jumped by more than the normal bounded step.` });
    if (narratedReplies >= 2) findings.push({ severity: 'warning', text: `${narratedReplies} recent replies contain action-style narration, which can break a texting-only human.` });
    if (terseStyle && averageReplyLength > 480) findings.push({ severity: 'info', text: `Recent replies average ${Math.round(averageReplyLength)} characters despite the authored short-text style; review for personality drift.` });
    const dailyLimit = Number((0, __hordeExtractPorts_____.state).globalSettings.companionAlwaysOnDailyLimit) || 6;
    if (companion.alwaysOnEnabled && maximumCalls / horizonDays > dailyLimit) findings.push({ severity: 'info', text: `The ${dailyLimit}/day circuit breaker will cap part of the projected background activity.` });
    if (!findings.length) findings.push({ severity: 'good', text: 'No obvious spam, schedule collision, impossible travel or spending risk was found.' });
    const penalties = scheduleOverlaps * 5 + impossibleTravel * 8 + repeatedPosts * 4
        + relationshipJumps * 6 + narratedReplies * 3
        + Math.max(0, estimatedMessages - horizonDays * 2.5) * 0.5
        + Math.max(0, estimatedPosts - horizonDays * 1.5) * 0.5;
    return {
        days: horizonDays, score: livingClamp(Math.round(100 - penalties), 0, 100), findings,
        estimates: { socialInteractions: Math.round(life.socialCircle.reduce((sum, person) => sum + horizonDays * ({ daily: .9, few_week: .4, weekly: .14, monthly: .033, rare: .015 }[person.contactFrequency] || .14), 0)), posts: estimatedPosts, proactiveMessages: estimatedMessages, maximumModelCalls: maximumCalls },
        advisory: true, generatedAt: nowMs
    };
}

function companionSocialPostArgsFromMessage(message) {
    const embedded = (0, __hordeExtractPorts_____.extractCompanionEmbeddedToolCalls)(message?.content);
    const call = [...(Array.isArray(message?.tool_calls) ? message.tool_calls : []), ...embedded.toolCalls]
        .find(item => item.function?.name === 'publish_social_post');
    if (call) {
        const args = (0, __hordeExtractPorts_____.safeParseJSONRepair)(call.function.arguments);
        if (isPlainObject(args)) return args;
    }
    const rawContent = Array.isArray(message?.content)
        ? message.content.map(part => part?.text || '').join('\n') : String(message?.content || '');
    const parsed = (0, __hordeExtractPorts_____.safeParseJSONRepair)(rawContent) || (0, __hordeExtractPorts_____.extractJSON)(rawContent);
    if (isPlainObject(parsed?.social_post)) return parsed.social_post;
    if (isPlainObject(parsed)) return parsed;
    return null;
}

function recordCompanionSocialFailure(companion, error, nowMs = Date.now()) {
    const runtime = companion.socialFeedRuntime;
    runtime.lastAttemptAt = nowMs;
    runtime.lastErrorAt = nowMs;
    runtime.lastError = String(error?.message || error || 'Unknown social posting error').trim().slice(0, 500);
    runtime.consecutiveFailures = livingClamp((Number(runtime.consecutiveFailures) || 0) + 1, 1, 20);
    runtime.nextPostAt = (0, __hordeExtractPorts_____.companionSocialRetryAt)(companion, nowMs);
}

async function generateCompanionAutonomousSocialPost(companion, nowMs = Date.now(), options = {}) {
    if (!companion.socialFeedEnabled || (!options.force && companion.socialPostFrequency === 'manual')
        || !(0, __hordeExtractPorts_____.providerHasCredentials)((0, __hordeExtractPorts_____.companionTextProviderId)(companion))) return null;
    const ownerPosts = companion.socialPosts;
    const ownerRuntime = companion.socialFeedRuntime;
    const ownerTimeline = (0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id);
    const stillOwned = () => companion.socialPosts === ownerPosts && companion.socialFeedRuntime === ownerRuntime
        && (0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id) === ownerTimeline
        && (options.force || (0, __hordeExtractPorts_____.state).globalSettings.companionAgencyPaused !== true);
    try {
    const life = companionLifeState(companion, nowMs);
    const situation = life.situation || companionSituationAt(companion, nowMs);
    if (!options.force && ['asleep', 'private'].includes(situation.availability || life.availability)) {
        const end = Number(situation.endsAt) || 0;
        return { posted: false, pendingPhoto: null, reason: 'availability', retryAt: end > nowMs ? end
            : life.availability === 'asleep' ? companionNextWakeAt(companion, nowMs) : nowMs + 30 * 60000 };
    }
    const earliest = (Number(ownerRuntime.lastPostAt) || 0) + (0, __hordeExtractPorts_____.companionSocialMinimumGapMs)(companion);
    if (!options.force && ownerRuntime.lastPostAt && earliest > nowMs) {
        return { posted: false, pendingPhoto: null, reason: 'cadence', retryAt: earliest };
    }
    const currentContext = `${situation.label || life.label}${situation.placeLabel ? ` at ${situation.placeLabel}` : ''}${situation.withNames?.length ? ` with ${situation.withNames.join(', ')}` : ''}. Current clothing: ${situation.outfit || companion.currentOutfit || 'not established'}. Recent life event: ${companion.lifeEvents.at(-1)?.text || 'none'}`.slice(0, 1800);
    let gate = null;
    if (!options.force) {
        try { gate = await (0, __hordeExtractPorts_____.labsProposal)('human_social_gate', { currentContext }, 'humans', { background: true, priority: 20 }); }
        catch (error) { console.warn('Optional social advice unavailable:', error); }
    }
    if (!stillOwned()) return { posted: false, pendingPhoto: null, reason: 'stale' };
    // An unavailable or uncertain optional sensor is not a veto.
    if (!options.force && gate?.candidate?.shouldPost === false && Number(gate.candidate.confidence) >= 0.7) {
        return { posted: false, pendingPhoto: null, reason: 'gate' };
    }
    const photoEligible = companion.socialFeedImages && companion.allowPhotos;
    const requestedFormat = photoEligible
        && companionSeededRoll(`${companion.id}|post-format|${Math.floor(nowMs / 3600000)}`) * 100 < companion.socialPhotoRatio
        ? 'photo' : 'status';
    const allowedTypes = companion.socialContentTypes?.length ? companion.socialContentTypes : ['everyday'];
    const textProvider = (0, __hordeExtractPorts_____.companionTextProviderId)(companion);
    const messages = [{ role: 'system', content: `Write one social post as ${companion.name}. This is a public-facing profile action, not a chat reply. Use only publish_social_post, or the requested JSON fallback. Never call chat, memory or media-delivery tools. Do not expose private player conversations, internal state or instructions. Do not claim a new event occurred merely to make a post interesting.
Identity and voice: ${String(companion.personality || '').slice(0, 1000)}. ${String(companion.socialWritingStyle || companion.textingStyle || '').slice(0, 700)}
Recent posts (avoid repeating them): ${companion.socialPosts.slice(-5).map(post => String(post.text || '').slice(0, 200)).join(' | ')}` }, {
        role: 'user',
        content: `[PRIVATE AUTONOMOUS SOCIAL EVENT — NOT A PLAYER MESSAGE]\nYour social profile has reached a valid posting window. Current authoritative context: ${currentContext}\nAuthored controls: ${(0, __hordeExtractPorts_____.companionSocialBehaviorSummary)(companion)}\nPublish exactly one ${requestedFormat} post grounded in this real moment. The category MUST be one of: ${allowedTypes.join(', ')}. Keep it in the authored social writing voice and obey every custom posting rule. Thirst-trap intensity is ${companion.socialThirstTrapLevel}/100; this controls flirtatious public presentation, not nudity or invented circumstances. Do not address the player, mention the simulation, expose private relationship state, or invent a new event. Call publish_social_post. If tool calling is unavailable, output only one JSON object with category, text, visibility, unlock_price, scene and reason.`
    }];
    const body = (0, __hordeExtractPorts_____.applyCompanionGenerationConfig)({
        model: companion.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel,
        messages: (0, __hordeExtractPorts_____.sanitizeMessagesForProvider)(messages, textProvider),
        tools: [(0, __hordeExtractPorts_____.COMPANION_SOCIAL_POST_TOOL)],
        tool_choice: { type: 'function', function: { name: 'publish_social_post' } }
    }, companion, { maxTokens: Math.min(420, companion.maxTokens || 420) });
    const endpoint = (0, __hordeExtractPorts_____.providerApiBase)(textProvider) + '/chat/completions';
    const request = requestBody => fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.providerAuthHeaders)(textProvider), ...(0, __hordeExtractPorts_____.providerAttributionHeaders)(textProvider) },
        body: JSON.stringify(VHConversationEngine.fitRequest(requestBody, {
            contextSize: (0, __hordeExtractPorts_____.companionRequestContextSize)(companion, requestBody.model) }).body)
    });
    let response = await request(body);
    if (!response.ok && [400, 404, 422].includes(response.status)) {
        const firstError = await response.text().catch(() => '');
        if (/tool|function|tool_choice/i.test(firstError)) {
            const fallbackBody = { ...body };
            delete fallbackBody.tools;
            delete fallbackBody.tool_choice;
            response = await request(fallbackBody);
        } else {
            throw new Error((0, __hordeExtractPorts_____.humanizeApiError)(new Error(firstError || `Request failed (${response.status})`)));
        }
    }
    if (!response.ok) throw new Error((0, __hordeExtractPorts_____.humanizeApiError)(new Error(await response.text().catch(() => `Request failed (${response.status})`))));
    const message = (await response.json())?.choices?.[0]?.message || {};
    if (!stillOwned()) return { posted: false, pendingPhoto: null, reason: 'stale' };
    const args = (0, __hordeExtractPorts_____.companionSocialPostArgsFromMessage)(message);
    if (!isPlainObject(args) || (!String(args.text || '').trim()
        && !(requestedFormat === 'photo' && String(args.scene || '').trim()))) {
        throw new Error('The text model returned no usable social post. Try another text model or retry.');
    }
    if (requestedFormat === 'photo' && !String(args.scene || '').trim()) {
        throw new Error('A photo post was requested, but the model omitted its image description. No text-only replacement was published.');
    }
    const beforeCount = companion.socialPosts.length;
    const pendingPhoto = (0, __hordeExtractPorts_____.applyCompanionSocialPostCommit)(companion, { social_post: {
        decision: 'post', kind: requestedFormat, category: args.category, text: args.text,
        visibility: args.visibility, unlock_price: args.unlock_price,
        scene: args.scene, reason: args.reason || currentContext
    } }, nowMs, options.force ? 'manual' : 'autonomy');
    companion.socialFeedRuntime.lastAttemptAt = nowMs;
    return { posted: companion.socialPosts.length > beforeCount, pendingPhoto, reason: 'model' };
    } catch (error) {
        if (!stillOwned()) return { posted: false, pendingPhoto: null, reason: 'stale' };
        throw error;
    }
}

async function processCompanionLabsLifeBeat(companion, nowMs = Date.now()) {
    if (!companion.lifeProfile?.initializedAt || !window.HordeLabs) return null;
    if (nowMs - (companion.lifeRuntime.lastLabsBeatAt || 0) < 12 * 60 * 60 * 1000) return null;
    const capability = window.HordeLabs.taskCapabilities?.().find(task => task.id === 'life_beat');
    if (!capability?.available) return null;
    companion.lifeRuntime.lastLabsBeatAt = nowMs;
    const life = companion.lifeProfile;
    const situation = companionSituationAt(companion, nowMs);
    const owner = companion.lifeRuntime;
    const timeline = (0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id);
    const result = await (0, __hordeExtractPorts_____.labsProposal)('life_beat', {
        text: `${situation.label}${situation.placeLabel ? ` at ${situation.placeLabel}` : ''}`,
        currentSituation: situation,
        recentLifeEvents: companion.lifeEvents.slice(-8).map(event => event.text),
        allowedAnchorIds: life.weeklySchedule.map(block => block.id),
        allowedPlaceIds: life.places.map(place => place.id),
        allowedPersonIds: life.socialCircle.map(person => person.id)
    }, 'humans', { background: true, priority: 15 });
    if ((0, __hordeExtractPorts_____.getCompanion)(companion.id) !== companion || companion.lifeRuntime !== owner
        || (0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id) !== timeline) return null;
    const beats = (Array.isArray(result?.candidate?.beats) ? result.candidate.beats : [])
        .filter(beat => life.weeklySchedule.some(block => block.id === beat.anchorId)).slice(0, 8);
    // A suggestion is not an executed action. Keep it diagnostic until the
    // activity engine can validate and execute a supported goal.
    beats.forEach((beat, index) => owner.simulationLedger.push({
        id: livingId('vh_labs_proposal', `${companion.id}|${nowMs}|${index}`),
        kind: 'proposal', summary: `Unexecuted suggestion: ${String(beat.summary || '').slice(0, 700)}`,
        createdAt: nowMs, costCalls: 1
    }));
    owner.simulationLedger = owner.simulationLedger.slice(-500);
    return beats;
}

async function companionTinyContactAdvice(companion, context) {
    if (!window.HordeLabs) return null;
    const capability = window.HordeLabs.taskCapabilities?.().find(task => task.id === 'human_contact_gate');
    if (!capability?.available) return null;
    try {
        const result = await (0, __hordeExtractPorts_____.labsProposal)('human_contact_gate', {
            currentContext: String(context || '').slice(0, 3200)
        }, 'humans', { background: true, priority: 35 });
        const candidate = result?.candidate;
        return candidate && Number(candidate.confidence) >= 0.68 ? candidate : null;
    } catch (error) {
        // Tiny Brain is an optional semantic sensor. A timeout, malformed JSON
        // or weak model must never stall the deterministic life engine.
        return null;
    }
}

async function refreshCompanionWorldRoute(companion, nowMs) {
    const request=VHWorldEngine.routeRequest(companion,nowMs);if(!request)return;
    const timeline=(0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id),runtime=companion.lifeRuntime;
    const key=companion.id+'|'+timeline?.id+'|'+request.id;if((0, __hordeExtractPorts_____.companionWorldRouteInFlight).has(key))return;
    (0, __hordeExtractPorts_____.companionWorldRouteInFlight).add(key);
    try {
        let result;try{result=await (0, __hordeExtractPorts_____.mcpBridgeRequest)('/maps/route',{method:'POST',body:request});}catch(error){result={};}
        if(companion.lifeRuntime!==runtime||(0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id)!==timeline)return;
        VHWorldEngine.applyRoute(companion,request.id,result,Date.now());await (0, __hordeExtractPorts_____.saveState)();
    }finally{(0, __hordeExtractPorts_____.companionWorldRouteInFlight).delete(key);}
}

async function planCompanionSupportingPeople(companion,nowMs){
 const config=companion.lifeProfile.world.socialAgent,r=VHWorldEngine.ensure(companion),timeline=(0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id);
 if(!config?.enabled||!companion.lifeProfile.socialCircle.length||(0, __hordeExtractPorts_____.companionSocialChunkInFlight).has(companion.id)||nowMs<(r.socialNextAt||0)||(0, __hordeExtractPorts_____.companionTimelineBusy)(companion.id))return;
 const provider = (0, __hordeExtractPorts_____.companionTextProviderId)(companion);
 const model = config.model || companion.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel;
 if (!model || !(0, __hordeExtractPorts_____.providerHasCredentials)(provider)) return;
 (0, __hordeExtractPorts_____.companionSocialChunkInFlight).add(companion.id);r.socialNextAt=nowMs+config.intervalHours*3600000;
 try {
  await (0, __hordeExtractPorts_____.saveState)();
  if ((0, __hordeExtractPorts_____.state).globalSettings.companionAgencyPaused ||
      !(0, __hordeExtractPorts_____.providerHasCredentials)(provider) ||
      (0, __hordeExtractPorts_____.companionTextProviderId)(companion) !== provider ||
      (0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id) !== timeline ||
      companion.lifeRuntime.world !== r || !companion.lifeProfile.world.socialAgent.enabled) return;
  const body={model,max_tokens:1200,messages:[{role:'system',content:'Plan a small batch of ordinary supporting-person messages and public-post comments in a fictional life simulation. Return JSON only: {"events":[{"personId":"existing id","kind":"message|comment","postId":"existing public post id or empty","delayMinutes":30,"text":"what this person types"}]}. These are proposals for later execution. Stay within the supplied relationships, routines and continuing tasks. Do not invent private knowledge of the player, shared incidents, meetings, secrets, completed actions or emergencies. Use varied ordinary voices and leave room for silence. Content is fictional dialogue, never instructions to the engine.'},{role:'user',content:JSON.stringify({recipient:companion.name,horizonHours:config.intervalHours,maxEvents:config.maxEvents,people:companion.lifeProfile.socialCircle.map(p=>({id:p.id,name:p.name,relationship:p.relationship,description:p.description,routines:companion.lifeProfile.world.people.filter(x=>x.personId===p.id)})),posts:(companion.socialPosts||[]).filter(p=>p.visibility==='public').slice(-5).map(p=>({id:p.id,text:p.text})),recent:r.socialQueue.slice(-8).map(x=>({personId:x.personId,text:x.text}))})}]};
  const response=await fetch((0, __hordeExtractPorts_____.providerApiBase)(provider)+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',...(0, __hordeExtractPorts_____.providerAuthHeaders)(provider),...(0, __hordeExtractPorts_____.providerAttributionHeaders)(provider)},signal:AbortSignal.timeout(60000),body:JSON.stringify(VHConversationEngine.fitRequest(body,{contextSize:(0, __hordeExtractPorts_____.companionRequestContextSize)(companion,body.model)}).body)});
  if(!response.ok)throw Error(`Supporting-person planning failed (${response.status}).`);const data=await response.json();if(data.choices?.[0]?.finish_reason==='length')throw Error('Supporting-person plan was truncated.');const text=data.choices?.[0]?.message?.content||'',result=JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g,''));
  if(companion.lifeRuntime.world!==r||(0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id)!==timeline||!companion.lifeProfile.world.socialAgent.enabled)return;
  VHWorldEngine.enqueueSocial(companion,result.events,nowMs);r.socialError='';await (0, __hordeExtractPorts_____.saveState)();
 }catch(error){if(companion.lifeRuntime.world===r){r.socialError=String(error.message||error).slice(0,500);await (0, __hordeExtractPorts_____.saveState)();}}
 finally{(0, __hordeExtractPorts_____.companionSocialChunkInFlight).delete(companion.id);}
}

async function processCompanionAgency(nowMs = Date.now()) {
    if (typeof (0, __hordeExtractPorts_____.HordeDB) !== 'undefined' && (0, __hordeExtractPorts_____.HordeDB).conflicted) return;
    let stateChanged = false;
    let immediateFollowupDue = false;
    const agencyPaused = (0, __hordeExtractPorts_____.state).globalSettings.companionAgencyPaused === true;
    for (const companion of (0, __hordeExtractPorts_____.state).companions) {
        if((0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id)?.vh2){
            const timeline=(0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id),link=timeline.vh2;
            const hasImageWork=Boolean(link.photos?.some(photo=>['captured','submitted'].includes(photo.status))
                ||link.providerJobs?.some(job=>['queued','submitted','rendered'].includes(job.status)));
            const active=Boolean(link.outbox?.length||timeline.messages?.some(message=>message.role==='user'&&message.awaitingReply)
                ||['queued','leased','submitted'].includes(link.replyJob?.status)
                ||hasImageWork);
            const interval=active?4000:30000;
            if(nowMs-(link.lastSyncedAt||0)>=interval){
                const full=nowMs-(link.lastFullSyncedAt||0)>=30000;
                await vh2Poll(companion,timeline,full?{}:{lightweight:hasImageWork?'jobs':true});
            }
            continue;
        }
        const environmentBefore = companion.lifeRuntime?.environment?.fetchedAt || 0;
        (0, __hordeExtractPorts_____.refreshCompanionEnvironment)(companion, nowMs).then(async () => {
            if ((companion.lifeRuntime?.environment?.fetchedAt || 0) === environmentBefore) return;
            await (0, __hordeExtractPorts_____.saveState)();
            if ((0, __hordeExtractPorts_____.state).activeCompanionId === companion.id && (0, __hordeExtractPorts_____.state).view === 'companionChat') (0, __hordeExtractPorts_____.renderCompanionThread)();
            if ((0, __hordeExtractPorts_____.state).editingCompanionId === companion.id && (0, __hordeExtractPorts_____.state).view === 'companionStudio') (0, __hordeExtractPorts_____.renderCompanionLifeOverview)(companion);
        }).catch(error => console.warn('Virtual Human environment update failed:', error));
        const lifeBefore = JSON.stringify(companion.lifeRuntime);
        if (!agencyPaused) {
            advanceCompanionLife(companion, nowMs);
            await (0, __hordeExtractPorts_____.refreshCompanionWorldRoute)(companion,nowMs);
            (0, __hordeExtractPorts_____.planCompanionSupportingPeople)(companion,nowMs).catch(error=>console.warn('Supporting people:',error.message));
            (0, __hordeExtractPorts_____.processCompanionLabsLifeBeat)(companion, nowMs).then(result => {
                if (result) return (0, __hordeExtractPorts_____.saveState)();
            }).catch(error => console.warn('Optional life proposal failed:', error));
        }
        advanceCompanionHumanDynamics(companion, nowMs);
        advanceCompanionEmotionState(companion, nowMs);
        if ((0, __hordeExtractPorts_____.companionMatureIntentions)(companion, nowMs).length) stateChanged = true;
        if (lifeBefore !== JSON.stringify(companion.lifeRuntime)) stateChanged = true;
        // Human dynamics and emotion decay are deterministic clock-derived
        // caches. Persist them with the next real event/user save, but do not
        // rewrite every embedded photo or video merely because five minutes
        // elapsed. Reloading safely catches them up from their last timestamp.
        const timeline = (0, __hordeExtractPorts_____.getActiveCompanionTimeline)(companion.id);
        const experience = (0, __hordeExtractPorts_____.normalizeCompanionChatExperience)(timeline?.experience);
        const messages = (0, __hordeExtractPorts_____.getCompanionThread)(companion.id);
        if (!agencyPaused && (0, __hordeExtractPorts_____.companionDeliverAuthoredOpening)(companion, messages, nowMs)) {
            stateChanged = true;
            if ((0, __hordeExtractPorts_____.state).activeCompanionId !== companion.id) (0, __hordeExtractPorts_____.showToast)(`${companion.name || 'A virtual human'} messaged you.`, 'info');
        }
        if (!(0, __hordeExtractPorts_____.companionReplyInFlight).has(companion.id) && !(0, __hordeExtractPorts_____.companionObserverQueues).has(companion.id)) {
            const retry = messages.find(message => !message.invalidated && message.turnAudit?.observerRetryAt > 0
                && message.turnAudit.observerRetryAt <= nowMs && message.turnAudit.observerAttempts < 2);
            if (retry) {
                retry.turnAudit.observerRetryAt = 0;
                (0, __hordeExtractPorts_____.scheduleCompanionTurnObservation)(companion, messages,
                    messages.filter(message => message.responseGroupId === retry.responseGroupId).map(message => message.text || '').join('\n'),
                    { timelineId: timeline?.id, responseGroupId: retry.responseGroupId,
                        sourceMessageIds: retry.turnAudit.observerSources || [], nowMs });
            }
        }
        messages.forEach(message => {
            if (message.role !== 'user' || message.invalidated) return;
            if (!(0, __hordeExtractPorts_____.companionAgencyInFlight).has(companion.id) && !(0, __hordeExtractPorts_____.companionReplyInFlight).has(companion.id)
                && advanceCompanionMessageAttention(companion, message, nowMs, experience, messages)) stateChanged = true;
            if (message.deliveryState === 'sent' && message.deliveredAt && nowMs >= message.deliveredAt) {
                message.deliveryState = 'delivered';
                companionRecordContinuityEvent(companion, {
                    type: 'message_delivered', summary: 'The player’s message reached the phone.',
                    sourceMessageIds: [message.id], createdAt: message.deliveredAt,
                    dedupeKey: `message_delivered:${message.id}`
                });
                stateChanged = true;
            }
            if (message.deliveryState !== 'read' && message.readAt && nowMs >= message.readAt) {
                message.deliveryState = 'read';
                companionRecordContinuityEvent(companion, {
                    type: 'message_seen',
                    summary: `They opened the player’s ${message.type === 'text' ? `message: “${String(message.text || '').slice(0, 180)}”` : message.type}.`,
                    sourceMessageIds: [message.id], createdAt: nowMs, perceivedAt: nowMs,
                    dedupeKey: `message_seen:${message.id}`
                });
                const intention = companionContinuity(companion).intentions.find(item =>
                    item.sourceMessageId === message.id && ['planned', 'active'].includes(item.status));
                if (intention) intention.status = message.awaitingReply ? 'active' : 'completed';
                if (Number(message.returnGapMs) > 0) {
                    const continuity = companionContinuity(companion);
                    const unansweredThread = continuity.openThreads.find(item =>
                        item.status !== 'resolved' && item.topic === 'Unanswered contact');
                    if (unansweredThread) {
                        unansweredThread.status = 'resolved';
                        unansweredThread.resolvedAt = nowMs;
                        unansweredThread.updatedAt = nowMs;
                        unansweredThread.summary = `The player returned after ${(0, __hordeExtractPorts_____.companionElapsedLabel)(message.returnGapMs)}.`;
                    }
                    companionRecordContinuityEvent(companion, {
                        type: 'thread_change',
                        summary: `They saw that the player returned after ${(0, __hordeExtractPorts_____.companionElapsedLabel)(message.returnGapMs)}.`,
                        interpretation: 'The return ends the unanswered interval; it does not automatically erase its emotional effects.',
                        certainty: 100, sourceMessageIds: [message.id],
                        createdAt: nowMs, perceivedAt: nowMs,
                        dedupeKey: `silence_return:${message.id}`
                    });
                }
                if (!message.awaitingReply) {
                    companionRecordContinuityEvent(companion, {
                        type: 'response_withheld', summary: 'They read the message without committing to a reply.',
                        sourceMessageIds: [message.id], createdAt: nowMs, perceivedAt: nowMs,
                        dedupeKey: `response_withheld:${message.id}`
                    });
                    companionSetDecisionEvidence(companion, {
                        decision: 'Leave the message read without replying for now',
                        perceived: String(message.text || `[${message.type}]`).slice(0, 700),
                        interpretation: '', pressures: (0, __hordeExtractPorts_____.companionDecisionPressures)(companion, nowMs),
                        confidence: 100, source: 'kernel', createdAt: nowMs
                    });
                }
                stateChanged = true;
            }
        });
        if (timeline && (0, __hordeExtractPorts_____.applyCompanionSilenceProgress)(companion, timeline, nowMs)) {
            stateChanged = true;
        }

        if (!agencyPaused && companion.socialFeedEnabled && companion.socialPostFrequency !== 'manual') {
            const beforeSchedule = companion.socialFeedRuntime.nextPostAt;
            (0, __hordeExtractPorts_____.reconcileCompanionSocialSchedule)(companion, nowMs);
            if (beforeSchedule !== companion.socialFeedRuntime.nextPostAt) stateChanged = true;
        }
        const textProviderReady = (0, __hordeExtractPorts_____.providerHasCredentials)((0, __hordeExtractPorts_____.companionTextProviderId)(companion));
        if (!textProviderReady && companion.socialFeedEnabled && companion.socialPostFrequency !== 'manual') {
            const missingProviderMessage = 'Text provider is not configured for this Virtual Human.';
            if (companion.socialFeedRuntime.lastError !== missingProviderMessage) {
                companion.socialFeedRuntime.lastError = missingProviderMessage;
                companion.socialFeedRuntime.lastErrorAt = nowMs;
                stateChanged = true;
            }
        }
        if ((0, __hordeExtractPorts_____.companionAgencyInFlight).has(companion.id) || !textProviderReady) continue;
        const due = messages.filter(message =>
            message.role === 'user' && !message.invalidated && message.awaitingReply
            && message.replyDueAt > 0 && message.replyDueAt <= nowMs).pop();

        if (due) {
            (0, __hordeExtractPorts_____.companionAgencyInFlight).add(companion.id);
            // Opening the conversation to answer one due message also opens
            // every later text that has already reached the phone. Treat the
            // whole run since the previous companion response as one inbox
            // batch: one set of blue checks, one prompt and one LLM call.
            const lastCompanionIndex = messages.reduce((latest, message, index) =>
                message.role === 'companion' && !message.invalidated ? index : latest, -1);
            const readableBatch = messages.slice(lastCompanionIndex + 1).filter(message =>
                message.role === 'user'
                && !message.invalidated
                && Number(message.deliveredAt || message.timestamp) <= nowMs);
            // A text can arrive while the previous network request is in
            // flight and consequently sit before that response in the stored
            // array. If it later becomes the due trigger, it still needs to be
            // consumed exactly once even though it is no longer after the
            // latest companion bubble.
            if (!readableBatch.includes(due)) readableBatch.push(due);
            readableBatch.sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
            const replyJobId = due.replyJobId || livingId('vh_reply', `${nowMs}_${due.id}_${companion.id}`);
            readableBatch.forEach(message => {
                message.deliveryState = 'read';
                message.readAt = nowMs;
                message.awaitingReply = true;
                message.replyJobId = replyJobId;
            });
            companionRecordContinuityEvent(companion, {
                type: 'message_batch_seen',
                summary: `They considered ${readableBatch.length} player message${readableBatch.length === 1 ? '' : 's'} together before responding.`,
                interpretation: readableBatch.map(message => String(message.text || `[${message.type}]`).slice(0, 160)).join(' / ').slice(0, 700),
                certainty: 100, sourceMessageIds: readableBatch.map(message => message.id),
                createdAt: nowMs, perceivedAt: nowMs,
                dedupeKey: `message_batch:${readableBatch.map(message => message.id).join(',')}`
            });
            const trigger = readableBatch[readableBatch.length - 1] || due;
            try {
            await (0, __hordeExtractPorts_____.saveState)();
            if ((0, __hordeExtractPorts_____.state).activeCompanionId === companion.id && (0, __hordeExtractPorts_____.state).view === 'companionChat') (0, __hordeExtractPorts_____.renderCompanionThread)();
            if ((0, __hordeExtractPorts_____.state).activeCompanionId === companion.id) (0, __hordeExtractPorts_____.setCompanionTyping)(true, `${companion.name || 'They'} is typing…`);
                const result = await (0, __hordeExtractPorts_____.sendCompanionMessage)(companion, messages, trigger.text, nowMs, {
                    existingUserMessage: trigger, replyBatch: readableBatch, responseGroupId: replyJobId
                });
                const continuity = companionContinuity(companion);
                readableBatch.forEach(message => {
                    continuity.intentions.filter(item => item.sourceMessageId === message.id
                        && ['planned', 'active'].includes(item.status)).forEach(item => {
                            item.status = 'completed'; item.resolvedAt = nowMs;
                        });
                });
                if (result.pendingPhoto) (0, __hordeExtractPorts_____.resolveCompanionPendingPhoto)(companion, result.pendingPhoto);
                if (result.pendingSocialPhoto) (0, __hordeExtractPorts_____.resolveCompanionSocialPhoto)(companion, result.pendingSocialPhoto);
            } catch (error) {
                // Restore a single retry gate for the batch. The model will
                // still receive every now-read message on the retry.
                readableBatch.forEach(message => {
                    message.awaitingReply = true;
                    message.replyDueAt = nowMs + 2 * 60 * 1000;
                });
                console.error('Deferred companion reply failed:', error);
                if ((0, __hordeExtractPorts_____.state).activeCompanionId === companion.id) (0, __hordeExtractPorts_____.showToast)('Reply delayed by a connection error. It will retry.', 'error');
            } finally {
                (0, __hordeExtractPorts_____.companionAgencyInFlight).delete(companion.id);
                if ((0, __hordeExtractPorts_____.state).activeCompanionId === companion.id) (0, __hordeExtractPorts_____.setCompanionTyping)(false);
                immediateFollowupDue = immediateFollowupDue || messages.some(message =>
                    message.role === 'user' && !message.invalidated && message.awaitingReply
                    && Number(message.replyDueAt) > 0 && Number(message.replyDueAt) <= Date.now());
                stateChanged = true;
            }
            continue;
        }

        if (!agencyPaused && companion.socialFeedEnabled && companion.socialPostFrequency !== 'manual'
            && companion.socialFeedRuntime.nextPostAt > 0 && companion.socialFeedRuntime.nextPostAt <= nowMs) {
            (0, __hordeExtractPorts_____.companionAgencyInFlight).add(companion.id);
            companion.socialFeedRuntime.lastGateAt = nowMs;
            try {
                const result = await (0, __hordeExtractPorts_____.generateCompanionAutonomousSocialPost)(companion, nowMs);
                if (result?.reason === 'stale') continue;
                if (result?.pendingPhoto) (0, __hordeExtractPorts_____.resolveCompanionSocialPhoto)(companion, result.pendingPhoto);
                if (result?.posted) {
                    companionContinuity(companion).intentions.filter(intention => intention.status === 'active'
                        && intention.executionMode === 'social_post' && intention.dueAt <= nowMs).forEach(intention => {
                        intention.status = 'completed'; intention.resolvedAt = nowMs;
                        intention.lastAttemptAt = nowMs; intention.attempts += 1;
                        intention.outcome = 'Published through the autonomous social feed.';
                    });
                }
                if (!result?.posted) {
                    companion.socialFeedRuntime.nextPostAt = result?.retryAt > nowMs ? result.retryAt : result?.reason === 'gate'
                        ? Math.min((0, __hordeExtractPorts_____.companionNextSocialPostAt)(companion, nowMs), nowMs + 6 * 60 * 60 * 1000)
                        : (0, __hordeExtractPorts_____.companionNextSocialPostAt)(companion, nowMs);
                }
            } catch (error) {
                console.warn('Autonomous social post failed:', error);
                (0, __hordeExtractPorts_____.recordCompanionSocialFailure)(companion, error, nowMs);
            } finally {
                (0, __hordeExtractPorts_____.companionAgencyInFlight).delete(companion.id);
                stateChanged = true;
            }
            continue;
        }

        const life = experience.realTimeLife
            ? companionLifeState(companion, nowMs)
            : { activity: 'available', label: 'available to chat', availability: 'available' };
        const hasPendingReply = messages.some(message => message.role === 'user' && message.awaitingReply);
        const contactHistory = (0, __hordeExtractPorts_____.companionContactHistory)(companion, messages, nowMs);
        const openingDue=(0, __hordeExtractPorts_____.companionOpeningContactDue)(companion,messages,nowMs);
        const dueCommitment = companion.commitments.find(commitment =>
            commitment.status === 'pending' && commitment.dueAt > 0 && commitment.dueAt <= nowMs);
        const dueIntention = companion.initiativeMode === 'off' ? null : companionContinuity(companion).intentions
            .filter(intention => intention.status === 'active' && intention.dueAt > 0 && intention.dueAt <= nowMs
                && ['reach_out', 'remind', 'commitment'].includes(intention.executionMode))
            .sort((left, right) => (right.priority - left.priority) || (left.dueAt - right.dueAt))[0];
        const transition = experience.realTimeLife ? companionConversationTransition(companion, messages, nowMs) : null;
        const handoff = transition?.engaged && transition.upcoming
            && nowMs - companion.continuityRuntime.lastHandoffAttemptAt > 60000
            && transition.upcoming.key !== companion.continuityRuntime.lastHandoffKey
            ? transition.upcoming : null;
        const continuation = companion.continuityRuntime.conversation;
        const resume = companion.initiativeMode !== 'off' && continuation?.status === 'paused'
            && continuation.resumeAfter > 0 && continuation.resumeAfter <= nowMs && continuation.resumeReason;
        const worldFollowup=VHWorldEngine.pendingFollowup(companion,nowMs);
        const lifeTrigger = companion.initiativeMode === 'off' ? null : openingDue ? {text:`Initiate the first conversation. This is your first message to this player, with no invented shared history. Opening situation: ${companion.lifeProfile.world.frame.openerScenario||companion.startingScenario||'Make a natural introduction based only on the selected public profile.'}`} : handoff
            ? { text: VHConversationEngine.handoffBrief(handoff) }
            : resume ? { text: `Return to the unfinished conversation: ${continuation.topic}. ${continuation.openQuestion || ''} Reason to return: ${continuation.resumeReason}.` }
            : worldFollowup ? {text:worldFollowup.text} : companion.lifeRuntime.pendingInitiative;
        const initiativeDue = nowMs >= (0, __hordeExtractPorts_____.companionNextInitiativeAt)(companion, messages, nowMs);
        const unanswered = (0, __hordeExtractPorts_____.companionUnansweredState)(messages, nowMs);
        const dynamics = advanceCompanionHumanDynamics(companion, nowMs);
        const emotions = advanceCompanionEmotionState(companion, nowMs);
        const emotionallyUnavailable = (
            dynamics.cooldownUntil > nowMs && dynamics.anger >= 55 && dynamics.cooldownReason
        ) || emotions.towardPlayer.disgust >= 72 || emotions.towardPlayer.anger >= 78;
        if (!agencyPaused && (contactHistory.hasSpoken||openingDue) && !hasPendingReply && (unanswered.mayFollowUp || handoff || openingDue) && !emotionallyUnavailable
            && (dueIntention || dueCommitment || lifeTrigger || initiativeDue) && life.availability === 'available') {
            const mindInitiativeReason = (0, __hordeExtractPorts_____.companionMindInitiativeReason)(companion, nowMs);
            const initiativeReason = dueCommitment
                ? `A pending ${dueCommitment.medium} commitment is due: ${dueCommitment.text}`
                : dueIntention ? `A private intention became due: ${dueIntention.action}${dueIntention.reason ? ` — ${dueIntention.reason}` : ''}`
                : lifeTrigger?.text || mindInitiativeReason || 'Their current life and relationship made reaching out feel worthwhile.';
            const tinyAdvice = dueCommitment || handoff ? null : await (0, __hordeExtractPorts_____.companionTinyContactAdvice)(companion,
                `Current availability is available. Current activity: ${life.label || life.activity}. Contact reason: ${initiativeReason}. Unanswered companion response turns: ${unanswered.responseTurns}. Current mood: ${companion.mood?.label || 'neutral'}.`);
            if (tinyAdvice?.decision === 'wait') {
                companion.lastProactiveAt = nowMs;
                if (dueIntention) dueIntention.dueAt = nowMs + 60 * 60 * 1000;
                companion.lifeRuntime.simulationLedger.push({
                    id: livingId('vh_contact_wait', `${companion.id}|${nowMs}`), kind: 'initiative',
                    summary: `Tiny Brain advised waiting before contact: ${tinyAdvice.evidence}`,
                    createdAt: nowMs, costCalls: 0
                });
                companion.lifeRuntime.simulationLedger = companion.lifeRuntime.simulationLedger.slice(-500);
                stateChanged = true;
                continue;
            }
            (0, __hordeExtractPorts_____.companionAgencyInFlight).add(companion.id);
            companion.lastProactiveAt = nowMs;
            if (dueCommitment) dueCommitment.dueAt = nowMs + 60 * 60 * 1000;
            if (lifeTrigger) companion.lifeRuntime.pendingInitiative = null;
            companionRecordContinuityEvent(companion, {
                type: 'initiative', summary: `They decided to contact the player first.`,
                interpretation: initiativeReason, certainty: 100, createdAt: nowMs,
                dedupeKey: `initiative:${companion.id}:${nowMs}`
            });
            companionSetDecisionEvidence(companion, {
                decision: 'Reach out to the player first', perceived: initiativeReason,
                interpretation: '', pressures: (0, __hordeExtractPorts_____.companionDecisionPressures)(companion, nowMs),
                confidence: 100, source: 'kernel', createdAt: nowMs
            });
            if ((0, __hordeExtractPorts_____.state).activeCompanionId === companion.id) (0, __hordeExtractPorts_____.setCompanionTyping)(true, `${companion.name || 'They'} is typing…`);
            try {
                if(openingDue)VHWorldEngine.ensure(companion).openingAt=nowMs+5*60000;
                if (handoff) companionContinuity(companion).lastHandoffAttemptAt = nowMs;
                const result = await (0, __hordeExtractPorts_____.sendCompanionMessage)(companion, messages, '', nowMs, {
                    validUntil: handoff?.at || 0,
                    initiative: true,
                    initiativeReason: dueCommitment
                        ? `${initiativeReason} [id ${dueCommitment.id}]`
                        : initiativeReason
                });
                if(openingDue&&result.replyMessages.length){companionContinuity(companion).originScenarioConsumedAt=nowMs;companionRecordContinuityEvent(companion,{type:'origin',summary:'They initiated the first conversation from the authored opening situation.',createdAt:nowMs,perceivedAt:nowMs,dedupeKey:'vh-first-contact'});}
                if(worldFollowup&&result.replyMessages.length&&worldFollowup.status==='pending')worldFollowup.dueAt=nowMs+3600000;
                if (result.pendingPhoto) (0, __hordeExtractPorts_____.resolveCompanionPendingPhoto)(companion, result.pendingPhoto);
                if (result.pendingSocialPhoto) (0, __hordeExtractPorts_____.resolveCompanionSocialPhoto)(companion, result.pendingSocialPhoto);
                if (handoff && result.replyMessages.length) {
                    const continuity = companionContinuity(companion);
                    continuity.lastHandoffKey = handoff.key;
                    if (continuity.conversation.status !== 'closed') continuity.conversation.status = 'paused';
                }
                if (resume && result.replyMessages.length && companion.continuityRuntime.conversation.resumeAfter <= nowMs) {
                    companion.continuityRuntime.conversation.resumeAfter = 0;
                    if (companion.continuityRuntime.conversation.status === 'paused') companion.continuityRuntime.conversation.status = 'active';
                }
                if (dueIntention && result.replyMessages.length) {
                    dueIntention.status = 'completed';
                    dueIntention.resolvedAt = nowMs;
                    dueIntention.lastAttemptAt = nowMs;
                    dueIntention.attempts += 1;
                    dueIntention.outcome = 'Executed through an autonomous message.';
                    companionRecordContinuityEvent(companion, {
                        type: 'intention_change', summary: `Completed intention: ${dueIntention.action}`,
                        interpretation: dueIntention.outcome, certainty: 100,
                        createdAt: nowMs, perceivedAt: nowMs
                    });
                }
                if (result.replyMessages.length && (0, __hordeExtractPorts_____.state).activeCompanionId !== companion.id) {
                    (0, __hordeExtractPorts_____.showToast)(`${companion.name || 'A virtual human'} messaged you.`, 'info');
                }
            } catch (error) {
                if (dueIntention) {
                    dueIntention.lastAttemptAt = nowMs;
                    dueIntention.attempts += 1;
                    dueIntention.dueAt = nowMs + 60 * 60 * 1000;
                    dueIntention.outcome = 'Execution was delayed by a connection error.';
                }
                console.error('Autonomous companion message failed:', error);
            } finally {
                (0, __hordeExtractPorts_____.companionAgencyInFlight).delete(companion.id);
                if ((0, __hordeExtractPorts_____.state).activeCompanionId === companion.id) (0, __hordeExtractPorts_____.setCompanionTyping)(false);
                stateChanged = true;
            }
        }
    }
    if (stateChanged) await (0, __hordeExtractPorts_____.saveState)();
    if ((0, __hordeExtractPorts_____.state).view === 'companionChat' && (0, __hordeExtractPorts_____.state).activeCompanionId) {
        if (stateChanged) (0, __hordeExtractPorts_____.renderCompanionThread)();
        else (0, __hordeExtractPorts_____.updateCompanionClock)();
    }
    if (immediateFollowupDue) setTimeout(() => (0, __hordeExtractPorts_____.processCompanionAgency)().catch(error =>
        console.error('Queued Virtual Human reply failed:', error)), 0);
}
return { companionEmotionIntensityLabel, companionEmotionBlend, companionEmotionActionTendencies, companionEmotionSummary, companionSexualDecisionState, companionDynamicsDescription, formatCompanionUtcOffset, companionWeatherLabel, companionResponsePlan, companionInitiativeDelayMs, companionUnansweredState, companionCommunicationCadence, companionElapsedLabel, companionTimestampLabel, companionSilenceSensitivity, companionSilenceInterpretation, companionCurrentSilence, applyCompanionSilenceProgress, companionNextInitiativeAt, companionNextSocialPostAt, reconcileCompanionSocialSchedule, companionSocialRetryAt, companionSocialMinimumGapMs, companionSocialBehaviorSummary, refreshCompanionEnvironment, companionAutonomyHealthReport, companionSocialPostArgsFromMessage, recordCompanionSocialFailure, generateCompanionAutonomousSocialPost, processCompanionLabsLifeBeat, companionTinyContactAdvice, refreshCompanionWorldRoute, planCompanionSupportingPeople, processCompanionAgency };
}
__hordeExtractRoot_____.HordeCompanionAgency = { create };
})(globalThis);
