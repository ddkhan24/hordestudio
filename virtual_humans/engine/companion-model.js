/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
function companionTextProviderId(companion) {
    return (0, __hordeExtractPorts_.normalizedProviderId)(companion?.textProvider);
}

function companionImageProviderId(companion) {
    if (companion?.imageSource === 'fal') return 'fal';
    const requested = ['openrouter', 'gptproto', 'nanogpt', 'horde', 'local'].includes(companion?.imageSource)
        ? companion.imageSource : (0, __hordeExtractPorts_.normalizedProviderId)();
    return ['openrouter', 'gptproto', 'nanogpt', 'horde', 'local'].includes(requested) ? requested : 'openrouter';
}

function normalizeCompanionEmbodimentProfile(raw) {
    return (0, __hordeExtractPorts_.COMPANION_BODY) ? (0, __hordeExtractPorts_.COMPANION_BODY).normalizeProfile(raw) : {version:1,enabled:false,modules:[],details:{identity:'',capabilities:'',accessNeeds:'',communication:'',variability:'',care:''}};
}

function companionEmbodimentPrompt(companion) {
    return (0, __hordeExtractPorts_.COMPANION_BODY) ? (0, __hordeExtractPorts_.COMPANION_BODY).prompt(companion?.embodimentProfile, companion?.lifeProfile) : '';
}

function normalizeCompanionCognitionProfile(raw) {
    return (0, __hordeExtractPorts_.COMPANION_COGNITION) ? (0, __hordeExtractPorts_.COMPANION_COGNITION).normalizeProfile(raw) : {version:1,enabled:false,iq:100,axes:{},details:{expertise:'',gaps:'',learning:'',blindSpots:'',adaptiveSkills:''}};
}

function companionCognitionPrompt(companion) {
    return (0, __hordeExtractPorts_.COMPANION_COGNITION) ? (0, __hordeExtractPorts_.COMPANION_COGNITION).prompt(companion?.cognitionProfile) : '';
}

function normalizeCompanionMindProfile(raw) {
    return (0, __hordeExtractPorts_.COMPANION_MIND) ? (0, __hordeExtractPorts_.COMPANION_MIND).normalizeProfile(raw) : {version:1,enabled:false,presetMix:[],axes:{},triggers:[]};
}

function normalizeCompanionMindRuntime(raw, nowMs = Date.now()) {
    return (0, __hordeExtractPorts_.COMPANION_MIND) ? (0, __hordeExtractPorts_.COMPANION_MIND).normalizeRuntime(raw, nowMs) : {version:1,cooldowns:{},activePressures:[],lastEvaluatedAt:0,lastInputId:''};
}

function companionMindPrompt(companion, nowMs = Date.now()) {
    return (0, __hordeExtractPorts_.COMPANION_MIND) ? (0, __hordeExtractPorts_.COMPANION_MIND).prompt(companion?.mindProfile, companion?.mindRuntime, {
        now:nowMs,age:companionCurrentAge(companion),libidoEnabled:companionSexualSystemActive(companion)
    }) : '';
}

function companionApplyMindCues(companion, message, nowMs = Date.now()) {
    if (!(0, __hordeExtractPorts_.COMPANION_MIND) || !companion || !message) return [];
    const result = (0, __hordeExtractPorts_.COMPANION_MIND).evaluate(companion.mindProfile, companion.mindRuntime, message.text, {
        now: nowMs, inputId: message.id, age: companionCurrentAge(companion), libidoEnabled: companionSexualSystemActive(companion)
    });
    companion.mindProfile = result.profile;
    companion.mindRuntime = result.runtime;
    if (result.deltas.anger) companion.humanDynamics.anger = livingClamp(companion.humanDynamics.anger + result.deltas.anger, 0, 100);
    if (result.deltas.stress) companion.humanDynamics.stress = livingClamp(companion.humanDynamics.stress + result.deltas.stress, 0, 100);
    if (result.deltas.inhibition) companion.humanDynamics.inhibition = livingClamp(companion.humanDynamics.inhibition + result.deltas.inhibition, 0, 100);
    if (result.deltas.sexualArousal && companionSexualSystemActive(companion)) {
        companion.humanDynamics.sexualArousal = livingClamp(companion.humanDynamics.sexualArousal + result.deltas.sexualArousal, 0, 100);
        companion.humanDynamics.desire = livingClamp(companion.humanDynamics.desire + result.deltas.sexualArousal * .2, 0, 100);
    }
    return result.matched;
}

function normalizeCompanionPhotoStyle(value) {
    return Object.prototype.hasOwnProperty.call((0, __hordeExtractPorts_.COMPANION_PHOTO_STYLES), value) ? value : 'realistic';
}

function normalizeCompanionPhotoCapturePolicy(value) {
    return Object.prototype.hasOwnProperty.call((0, __hordeExtractPorts_.COMPANION_PHOTO_CAPTURE_POLICIES), value) ? value : 'auto';
}

function normalizeCompanionMemoryEntry(raw) {
    const text = String(raw?.text || '').trim().slice(0, 500);
    const semanticKey = String(raw?.semanticKey || text).toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);
    return {
        id: String(raw?.id || livingId('mem', text)).slice(0, 80),
        text,
        kind: ['fact', 'claim', 'observation', 'inference', 'trauma', 'preference', 'milestone'].includes(raw?.kind)
            ? raw.kind : 'fact',
        weight: livingClamp(raw?.weight == null ? 50 : raw.weight, 0, 100),
        certainty: livingClamp(Number.isFinite(Number(raw?.certainty)) ? Number(raw.certainty) : 100, 0, 100),
        subject: String(raw?.subject || 'player').trim().slice(0, 100),
        source: ['player_statement', 'observed_behavior', 'companion_statement', 'media', 'observed_media', 'social', 'manual', 'author_correction', 'legacy']
            .includes(raw?.source) ? raw.source : 'legacy',
        sourceMessageIds: (Array.isArray(raw?.sourceMessageIds) ? raw.sourceMessageIds : [])
            .map(value => String(value).slice(0, 100)).filter(Boolean).slice(-20),
        semanticKey,
        status: ['active', 'superseded', 'forgotten'].includes(raw?.status) ? raw.status : 'active',
        supersedes: String(raw?.supersedes || '').slice(0, 80),
        createdAt: Number.isFinite(raw?.createdAt) ? raw.createdAt : Date.now(),
        updatedAt: Number.isFinite(raw?.updatedAt) ? raw.updatedAt
            : (Number.isFinite(raw?.createdAt) ? raw.createdAt : Date.now()),
        lastRecalledAt: Number.isFinite(raw?.lastRecalledAt) ? raw.lastRecalledAt : 0,
        recallCount: Math.max(0, Math.round(Number(raw?.recallCount) || 0))
    };
}

function normalizeCompanionCommitment(raw) {
    return {
        id: String(raw?.id || livingId('vh_commitment', raw?.text || Date.now())).slice(0, 100),
        text: String(raw?.text || '').trim().slice(0, 400),
        medium: ['text', 'photo', 'voice', 'call', 'link'].includes(raw?.medium) ? raw.medium : 'text',
        dueAt: Number.isFinite(raw?.dueAt) ? raw.dueAt : 0,
        status: ['pending', 'fulfilled', 'cancelled', 'missed'].includes(raw?.status) ? raw.status : 'pending',
        createdAt: Number.isFinite(raw?.createdAt) ? raw.createdAt : Date.now(),
        resolvedAt: Number.isFinite(raw?.resolvedAt) ? raw.resolvedAt : 0
    };
}

function companionApplyPlayerModelUpdate(companion, raw, nowMs = Date.now(), sourceEventId = '') {
    if (!isPlainObject(raw)) return null;
    const runtime = companionContinuity(companion);
    const operation = ['add', 'upsert', 'reinforce', 'weaken', 'revise', 'discard'].includes(raw.operation)
        ? raw.operation : 'upsert';
    const candidate = normalizeCompanionPlayerModelEntry({
        ...raw,
        personaId:(0, __hordeExtractPorts_.companionActivePersona)(companion)?.id||'__none__',
        evidence: [...(Array.isArray(raw.evidence) ? raw.evidence : []), sourceEventId].filter(Boolean),
        createdAt: nowMs,
        updatedAt: nowMs
    }, runtime.playerModel.length);
    if (!candidate.statement) return null;
    if (candidate.kind === 'public_claim') candidate.source = 'persona';
    if (candidate.kind === 'stated_fact' && !['player_statement', 'social_interaction'].includes(candidate.source)) {
        candidate.source = 'player_statement';
    }
    if (candidate.kind === 'demonstrated_pattern') {
        candidate.source = 'observed_behavior';
        if (!candidate.evidence.length) return null;
    }
    if (['inferred_motive', 'perceived_player_view'].includes(candidate.kind) && !raw.id) {
        candidate.source = 'inference';
        candidate.confidence = Math.min(75, candidate.confidence);
    }
    let existing = runtime.playerModel.find(item => item.id === raw.id&&item.personaId===candidate.personaId)
        || runtime.playerModel.find(item => item.status === 'active' && item.personaId===candidate.personaId && item.kind === candidate.kind
            && item.statement.toLowerCase() === candidate.statement.toLowerCase());
    if (!existing && ['add', 'upsert', 'reinforce'].includes(operation)) {
        runtime.playerModel.push(candidate);
        existing = candidate;
    } else if (existing && operation === 'upsert') {
        existing.confidence = Math.max(existing.confidence, candidate.confidence);
        existing.evidence = [...new Set([...existing.evidence, ...candidate.evidence])].slice(-12);
        existing.updatedAt = nowMs;
    } else if (existing && operation === 'reinforce') {
        const strength = livingClamp(Number(raw.confidence) || 50, 0, 100);
        existing.confidence = livingClamp(existing.confidence + (100 - existing.confidence) * strength / 250, 0, 100);
        existing.evidence = [...new Set([...existing.evidence, ...candidate.evidence])].slice(-12);
        existing.updatedAt = nowMs;
    } else if (existing && operation === 'weaken') {
        existing.confidence = livingClamp(existing.confidence - livingClamp(Number(raw.confidence) || 35, 0, 100) * 0.45, 0, 100);
        existing.evidence = [...new Set([...existing.evidence, ...candidate.evidence])].slice(-12);
        existing.updatedAt = nowMs;
        if (existing.confidence <= 10) existing.status = 'discarded';
    } else if (existing && operation === 'revise') {
        existing.status = 'revised';
        existing.updatedAt = nowMs;
        candidate.id = livingId('vh_player_model', `${candidate.kind}|${candidate.statement}|${nowMs}`);
        runtime.playerModel.push(candidate);
        existing = candidate;
    } else if (existing && operation === 'discard') {
        existing.status = 'discarded';
        existing.updatedAt = nowMs;
    }
    runtime.playerModel = runtime.playerModel.slice(-160);
    return existing;
}

function companionApplyBoundaryUpdate(companion, raw, nowMs = Date.now()) {
    if (!isPlainObject(raw)) return null;
    const runtime = companionContinuity(companion);
    const operation = ['create', 'update', 'test', 'respect', 'violate', 'retire'].includes(raw.operation)
        ? raw.operation : 'update';
    let boundary = runtime.boundaries.find(item => item.id === raw.id)
        || runtime.boundaries.find(item => item.status === 'active'
            && item.topic.toLowerCase() === String(raw.topic || '').trim().toLowerCase());
    if (!boundary && operation === 'create') {
        const candidate = normalizeCompanionBoundary({ ...raw, createdAt: nowMs, updatedAt: nowMs }, runtime.boundaries.length);
        if (!candidate.topic || !candidate.rule) return null;
        runtime.boundaries.push(candidate);
        boundary = candidate;
    } else if (boundary) {
        if (operation === 'update') {
            boundary.rule = String(raw.rule || boundary.rule).trim().slice(0, 600);
            if (['preference', 'soft', 'firm', 'hard'].includes(raw.strength)) boundary.strength = raw.strength;
        } else if (operation === 'test') boundary.tests += 1;
        else if (operation === 'respect') boundary.respected += 1;
        else if (operation === 'violate') {
            boundary.violated += 1;
            boundary.sensitivity = livingClamp(boundary.sensitivity + 8, 0, 100);
        } else if (operation === 'retire') boundary.status = 'retired';
        boundary.updatedAt = nowMs;
    }
    runtime.boundaries = runtime.boundaries.slice(-100);
    return boundary;
}

function companionApplyTruthUpdate(companion, raw, nowMs = Date.now()) {
    if (!isPlainObject(raw)) return null;
    const runtime = companionContinuity(companion);
    const operation = ['create', 'update', 'tell', 'disclose', 'discover'].includes(raw.operation)
        ? raw.operation : 'update';
    let entry = runtime.truthLedger.find(item => item.id === raw.id)
        || runtime.truthLedger.find(item => item.truth.toLowerCase() === String(raw.truth || '').trim().toLowerCase());
    if (!entry && operation === 'create') {
        const candidate = normalizeCompanionTruthEntry({ ...raw, createdAt: nowMs, updatedAt: nowMs }, runtime.truthLedger.length);
        if (!candidate.truth) return null;
        runtime.truthLedger.push(candidate);
        entry = candidate;
    } else if (entry) {
        if (String(raw.truth || '').trim()) entry.truth = String(raw.truth).trim().slice(0, 700);
        if (String(raw.told_player || '').trim()) entry.toldPlayer = String(raw.told_player).trim().slice(0, 700);
        if (String(raw.cover_story || '').trim()) entry.coverStory = String(raw.cover_story).trim().slice(0, 700);
        if (operation === 'tell') entry.disclosure = 'partial';
        if (operation === 'disclose') entry.disclosure = 'disclosed';
        if (operation === 'discover') entry.disclosure = 'discovered';
        entry.discoveryRisk = livingClamp(Number.isFinite(Number(raw.discovery_risk)) ? Number(raw.discovery_risk) : entry.discoveryRisk, 0, 100);
        entry.emotionalCost = livingClamp(Number.isFinite(Number(raw.emotional_cost)) ? Number(raw.emotional_cost) : entry.emotionalCost, 0, 100);
        entry.updatedAt = nowMs;
    }
    runtime.truthLedger = runtime.truthLedger.slice(-100);
    return entry;
}

function companionRecordMilestone(companion, raw, nowMs = Date.now()) {
    if (!isPlainObject(raw)) return null;
    const runtime = companionContinuity(companion);
    const candidate = normalizeCompanionMilestone({ ...raw, createdAt: raw.createdAt || nowMs }, runtime.milestones.length);
    if (!candidate.summary) return null;
    const oneTime = candidate.type.startsWith('first_');
    const existing = runtime.milestones.find(item => oneTime ? item.type === candidate.type
        : item.type === candidate.type && item.summary.toLowerCase() === candidate.summary.toLowerCase());
    if (existing) return existing;
    runtime.milestones.push(candidate);
    runtime.milestones = runtime.milestones.slice(-120);
    return candidate;
}

function companionApplyBeliefUpdate(companion, raw, nowMs = Date.now(), sourceEventId = '') {
    if (!isPlainObject(raw)) return null;
    const runtime = companionContinuity(companion);
    const operation = ['add', 'reinforce', 'weaken', 'revise', 'discard'].includes(raw.action) ? raw.action : 'add';
    const proposition = String(raw.proposition || '').trim();
    let existing = runtime.beliefs.find(item => item.id === raw.id)
        || runtime.beliefs.find(item => item.status === 'active'
            && item.subject.toLowerCase() === String(raw.subject || 'player').toLowerCase()
            && item.proposition.toLowerCase() === proposition.toLowerCase());
    const evidenceSummary = String(raw.basis || '').trim();
    const evidence = evidenceSummary ? {
        summary: evidenceSummary, stance: operation === 'weaken' ? 'contradicts' : 'supports',
        strength: livingClamp(Number.isFinite(Number(raw.evidence_strength)) ? Number(raw.evidence_strength) : 50, 0, 100),
        sourceEventId, createdAt: nowMs
    } : null;
    if (!existing && proposition && ['add', 'reinforce'].includes(operation)) {
        existing = normalizeCompanionBelief({ ...raw, status: 'active', sourceEventId, createdAt: nowMs, updatedAt: nowMs,
            evidence: evidence ? [evidence] : [] }, runtime.beliefs.length);
        runtime.beliefs.push(existing);
    } else if (existing && operation === 'reinforce') {
        const strength = evidence?.strength || 50;
        existing.confidence = livingClamp(existing.confidence + (100 - existing.confidence) * strength / 200, 0, 100);
        if (evidence) existing.evidence = [...existing.evidence, evidence].slice(-20);
        existing.basis = evidenceSummary || existing.basis;
        existing.updatedAt = nowMs;
    } else if (existing && operation === 'weaken') {
        const strength = evidence?.strength || 50;
        existing.confidence = livingClamp(existing.confidence - strength * 0.5, 0, 100);
        if (evidence) existing.evidence = [...existing.evidence, evidence].slice(-20);
        existing.basis = evidenceSummary || existing.basis;
        existing.updatedAt = nowMs;
        if (existing.confidence <= 10) existing.status = 'discarded';
    } else if (existing && operation === 'revise' && proposition) {
        existing.status = 'revised'; existing.updatedAt = nowMs; existing.revisionCount += 1;
        const replacement = normalizeCompanionBelief({ ...raw, id: '', status: 'active', sourceEventId,
            createdAt: nowMs, updatedAt: nowMs, evidence: evidence ? [evidence] : [] }, runtime.beliefs.length);
        existing.supersededBy = replacement.id;
        runtime.beliefs.push(replacement);
        existing = replacement;
    } else if (existing && operation === 'discard') {
        existing.status = 'discarded'; existing.updatedAt = nowMs;
    }
    runtime.beliefs = runtime.beliefs.slice(-120);
    if (existing) companionRecordContinuityEvent(companion, {
        type: 'belief_revision', summary: `${operation}: ${existing.proposition}`,
        interpretation: evidenceSummary, certainty: existing.confidence,
        createdAt: nowMs, perceivedAt: nowMs
    });
    return existing;
}

function companionApplyIntentionUpdate(companion, raw, nowMs = Date.now(), sourceEventId = '') {
    if (!isPlainObject(raw)) return null;
    const runtime = companionContinuity(companion);
    let intention = runtime.intentions.find(item => item.id === raw.id);
    if (raw.operation === 'create' && String(raw.action || '').trim()) {
        intention = normalizeCompanionIntention({ ...raw, status: 'planned', sourceEventId, createdAt: nowMs,
            executionMode: raw.execution_mode,
            dueAt: Number(raw.due_in_minutes) > 0 ? nowMs + livingClamp(Number(raw.due_in_minutes), 1, 60 * 24 * 90) * 60000 : 0
        }, runtime.intentions.length);
        runtime.intentions.push(intention);
    } else if (intention && ['complete', 'abandon', 'block'].includes(raw.operation)) {
        intention.status = raw.operation === 'complete' ? 'completed' : raw.operation === 'block' ? 'blocked' : 'abandoned';
        intention.outcome = String(raw.outcome || raw.reason || '').trim().slice(0, 500);
        intention.resolvedAt = nowMs;
    }
    runtime.intentions = runtime.intentions.slice(-100);
    if (intention) companionRecordContinuityEvent(companion, {
        type: 'intention_change', summary: `${intention.status}: ${intention.action}`,
        interpretation: intention.reason, certainty: 100, createdAt: nowMs, perceivedAt: nowMs
    });
    return intention;
}

function companionMatureIntentions(companion, nowMs = Date.now()) {
    const runtime = companionContinuity(companion);
    const matured = [];
    runtime.intentions.forEach(intention => {
        if (intention.status !== 'planned' || !intention.dueAt || intention.dueAt > nowMs) return;
        intention.status = 'active';
        matured.push(intention);
        if (intention.executionMode === 'social_post' && companion.socialFeedEnabled
            && companion.socialPostFrequency !== 'manual' && companion.socialFeedRuntime) {
            companion.socialFeedRuntime.nextPostAt = nowMs;
        }
        companionRecordContinuityEvent(companion, {
            type: 'intention_change', summary: `Intention became due: ${intention.action}`,
            interpretation: intention.reason, certainty: 100, createdAt: nowMs, perceivedAt: nowMs,
            dedupeKey: `intention_due:${intention.id}`
        });
    });
    return matured;
}

function companionDecisionPressures(companion, nowMs = Date.now()) {
    const pressures = [];
    const dynamics = companion.humanDynamics || {};
    const relationship = companion.relationshipDynamics || {};
    const life = companionLifeState(companion, nowMs);
    if (life.availability === 'asleep') pressures.push('asleep and unable to check the phone');
    else if (life.availability === 'busy') pressures.push(`occupied with ${life.label || 'a current obligation'}`);
    const mindRuntime = (0, __hordeExtractPorts_.normalizeCompanionMindRuntime)(companion.mindRuntime, nowMs);
    mindRuntime.activePressures
        .sort((left, right) => right.activation - left.activation)
        .slice(0, 2)
        .forEach(item => pressures.push(`${item.label} creates pressure toward ${item.urge}`));
    const mindMechanics = (0, __hordeExtractPorts_.COMPANION_MIND)?.mechanics(companion.mindProfile, mindRuntime, {
        now:nowMs,age:companionCurrentAge(companion),libidoEnabled:companionSexualSystemActive(companion)
    });
    if (mindMechanics?.notes[0]) pressures.push(mindMechanics.notes[0]);
    if (Number(dynamics.anger) >= 45) pressures.push(`anger ${Math.round(dynamics.anger)}/100 favors distance`);
    if (Number(dynamics.stress) >= 60) pressures.push(`stress ${Math.round(dynamics.stress)}/100 narrows attention`);
    if (Number(dynamics.energy) <= 35) pressures.push(`energy ${Math.round(dynamics.energy)}/100 favors a short or delayed response`);
    if (Number(dynamics.socialNeed) >= 58) pressures.push(`social need ${Math.round(dynamics.socialNeed)}/100 favors connection`);
    if (Number(relationship.resentment) >= 35) pressures.push(`resentment ${Math.round(relationship.resentment)}/100 resists warmth`);
    if (Number(relationship.warmth) >= 45) pressures.push(`warmth ${Math.round(relationship.warmth)}/100 favors engagement`);
    if (Number(dynamics.inhibition) >= 70) pressures.push(`restraint ${Math.round(dynamics.inhibition)}/100 favors caution`);
    if (Number(dynamics.intoxication) >= 35) pressures.push(`intoxication ${Math.round(dynamics.intoxication)}/100 lowers restraint`);
    return pressures.slice(0, 8);
}

function companionMindInitiativeReason(companion, nowMs = Date.now()) {
    const approachEffects = new Set(['fixation', 'jealousy', 'anxiety', 'compulsion', 'suspicion', 'affection']);
    const pressure = (0, __hordeExtractPorts_.normalizeCompanionMindRuntime)(companion.mindRuntime, nowMs).activePressures
        .filter(item => approachEffects.has(item.effect))
        .sort((left, right) => right.activation - left.activation)[0];
    return pressure
        ? `A recent ${pressure.label.toLowerCase()} reaction keeps this urge salient: ${pressure.urge}. Acting on it is still a choice.`
        : '';
}

function companionRecordResponsePlan(companion, message, plan, nowMs = Date.now()) {
    const runtime = companionContinuity(companion);
    companionRecordContinuityEvent(companion, {
        type: 'message_sent',
        summary: `A ${message.type === 'text' ? 'message' : message.type} notification arrived from the player; its contents are still unread.`,
        sourceMessageIds: [message.id], createdAt: nowMs,
        dedupeKey: `message_sent:${message.id}`
    });
    const existing = runtime.intentions.find(item => item.sourceMessageId === message.id && ['planned', 'active'].includes(item.status));
    if (!existing) runtime.intentions.push(normalizeCompanionIntention({
        kind: plan.willReply ? 'reply' : 'avoidance',
        action: plan.willReply ? 'Read the message and decide how to answer.' : 'Read the message without promising a reply.',
        reason: plan.reason === 'asleep' ? 'Currently asleep.' : plan.reason === 'busy' ? `Currently ${plan.life?.label || 'busy'}.`
            : plan.willReply ? 'A response is currently intended.' : 'Current mood and pressures favor silence.',
        status: 'planned', priority: plan.willReply ? 65 : 48,
        sourceMessageId: message.id, createdAt: nowMs,
        dueAt: plan.attention?.nextCheckAt || (plan.willReply ? plan.replyDueAt : plan.readAt)
    }, runtime.intentions.length));
    companionSetDecisionEvidence(companion, {
        decision: plan.attention?.reason || (plan.willReply ? 'Consider a response after checking the message' : 'Do not commit to an answer'),
        perceived: 'A notification arrived; its contents are not perceived until the conversation is opened.',
        interpretation: '', pressures: (0, __hordeExtractPorts_.companionDecisionPressures)(companion, nowMs),
        confidence: 100, source: 'kernel', createdAt: nowMs
    });
}

function normalizeCompanionSocialContentTypes(value) {
    const source = Array.isArray(value) ? value : [
        'everyday', 'selfies', 'friends', 'work_school', 'fashion', 'food', 'travel', 'thoughts'
    ];
    const expanded = source.flatMap(item => String(item) === 'food_travel' ? ['food', 'travel'] : [String(item)]);
    const selected = expanded.filter(item => (0, __hordeExtractPorts_.COMPANION_SOCIAL_CONTENT_TYPES).includes(item));
    return selected.length ? [...new Set(selected)] : ['everyday'];
}

function normalizeCompanionSocialPost(raw) {
    const post = isPlainObject(raw) ? raw : {};
    return {
        id: String(post.id || livingId('vh_post', `${post.createdAt || Date.now()}|${post.text || Math.random()}`)).slice(0, 100),
        text: String(post.text || '').trim().slice(0, 1200),
        kind: ['status', 'photo'].includes(post.kind) ? post.kind : (post.photo || post.scene ? 'photo' : 'status'),
        category: (0, __hordeExtractPorts_.COMPANION_SOCIAL_CONTENT_TYPES).includes(post.category) ? post.category : '',
        visibility: ['public', 'followers', 'subscribers', 'paid'].includes(post.visibility) ? post.visibility : 'public',
        unlockPrice: livingClamp(Number.isFinite(Number(post.unlockPrice)) ? Number(post.unlockPrice) : 0, 0, 1000000),
        tipsFromPlayer: livingClamp(Number.isFinite(Number(post.tipsFromPlayer)) ? Number(post.tipsFromPlayer) : 0, 0, 100000000),
        lastTipAt: Number.isFinite(post.lastTipAt) ? post.lastTipAt : 0,
        unlockedByPlayer: post.unlockedByPlayer === true,
        photo: (0, __hordeExtractPorts_.normalizeGeneratedImageSource)(post.photo),
        scene: String(post.scene || '').trim().slice(0, 500),
        pending: post.pending === true && !post.photo,
        generationError: String(post.generationError || '').slice(0, 1000),
        createdAt: Number.isFinite(post.createdAt) ? post.createdAt : Date.now(),
        seedAgeDays: livingClamp(Number.isFinite(Number(post.seedAgeDays)) ? Number(post.seedAgeDays) : 0, 0, 3650),
        likedByPlayer: post.likedByPlayer === true,
        likedAt: Number.isFinite(post.likedAt) ? post.likedAt : 0,
        comments: (Array.isArray(post.comments) ? post.comments : []).map(comment => ({
            authorId:String(comment?.authorId||'').slice(0,80),authorName:String(comment?.authorName||'').slice(0,100),
            id: String(comment?.id || livingId('vh_social_comment', `${comment?.createdAt || Date.now()}|${comment?.text || Math.random()}`)).slice(0, 100),
            text: String(comment?.text || '').trim().slice(0, 500),
            createdAt: Number.isFinite(comment?.createdAt) ? comment.createdAt : Date.now()
        })).filter(comment => comment.text).slice(-50),
        lifeAnchor: String(post.lifeAnchor || '').trim().slice(0, 300),
        source: ['autonomy', 'turn', 'manual'].includes(post.source) ? post.source : 'autonomy'
    };
}

function normalizeCompanionSocialPosts(value, limit = 200, keepDrafts = false) {
    const seen = new Set();
    return (Array.isArray(value) ? value : []).map((0, __hordeExtractPorts_.normalizeCompanionSocialPost))
        .filter(post => keepDrafts || post.text || post.photo || post.scene)
        .map((post, index) => {
            let id = post.id;
            if (seen.has(id)) {
                const original = id;
                id = livingId('vh_post', `repair_${index}_${post.createdAt}_${original}`);
                let collision = 1;
                while (seen.has(id)) {
                    id = livingId('vh_post', `repair_${index}_${collision++}_${post.createdAt}_${original}`);
                }
                post.id = id;
            }
            seen.add(id);
            return post;
        }).slice(-limit);
}

function normalizeCompanion(raw) {
    const c = isPlainObject(raw) ? raw : {};
    const now = Date.now();
    const moodBaseline = isPlainObject(c.moodBaseline) ? c.moodBaseline : {};
    const mood = isPlainObject(c.mood) ? c.mood : {};
    const memory = isPlainObject(c.memory) ? c.memory : {};
    const dynamics = isPlainObject(c.relationshipDynamics) ? c.relationshipDynamics : {};
    const usage = isPlainObject(c.usage) ? c.usage : {};
    const startingRelationship = Number.isFinite(Number(c.startingRelationship))
        ? livingClamp(Math.round(Number(c.startingRelationship)), -100, 100)
        : (Number.isFinite(Number(mood.relationship))
            ? livingClamp(Math.round(Number(mood.relationship)), -100, 100)
            : 0);
    const storedTtsModel = typeof c.ttsModel === 'string' ? c.ttsModel : '';
    const socialPlayerRole = ['stranger', 'follower', 'mutual', 'friend', 'subscriber', 'vip_subscriber']
        .includes(c.socialPlayerRole) ? c.socialPlayerRole : 'stranger';
    const storedSocialRelationship = isPlainObject(c.socialRelationship) ? c.socialRelationship : {};
    const lifeProfile = normalizeCompanionLifeProfile(c.lifeProfile);
    const openingMode = c.openingMode === 'vh_first' || (!c.openingMode && lifeProfile.world?.frame?.openerMode === 'vh_first')
        ? 'vh_first' : 'player_first';
    const openingMessage = String(c.openingMessage || lifeProfile.world?.frame?.openingMessage || '').trim();
    lifeProfile.world.frame.openerMode = openingMode;
    lifeProfile.world.frame.openingMessage = openingMessage;
    for (const legacy of (c.photoLocations || [])) {
        if (!legacy.photo) continue;
        const existing=lifeProfile.places.find(p=>p.id===legacy.id);
        if(existing?.referenceDisabled)continue;
        if(existing&&!existing.photo){existing.photo=legacy.photo;existing.referenceDescription=legacy.description||'';continue;}
        if(existing?.photo===legacy.photo)continue;
        const id=existing?`${String(legacy.id).slice(0,65)}_reference`:legacy.id;
        if(lifeProfile.places.some(p=>p.id===id&&p.photo===legacy.photo))continue;
        if(lifeProfile.places.length<48)lifeProfile.places.push(normalizeCompanionLifePlace({id,label:legacy.label||'Saved place',photo:legacy.photo,referenceDescription:legacy.description}));
    }
    const ttsModelMigrations = {
        'openai/gpt-4o-audio-preview': 'mistralai/voxtral-mini-tts-2603',
        'openai/gpt-4o-mini-audio-preview': 'mistralai/voxtral-mini-tts-2603',
        'openai/gpt-4o-audio-preview:free': 'mistralai/voxtral-mini-tts-2603',
        'hexgrad/kokoro': 'hexgrad/kokoro-82m'
    };
    return {
        id: String(c.id || livingId('companion', c.name || now)).slice(0, 80),
        // Built-in humans carry a stable receipt identity that is separate
        // from their per-install companion id. It lets Horde offer a person
        // once without resurrecting them after the user deliberately deletes
        // their local copy.
        bundledId: String(c.bundledId || '').trim().slice(0, 100),
        name: String(c.name === 'New Contact' ? 'New Virtual Human' : (c.name || '')).trim().slice(0, 100),
        age: Number.isFinite(Number(c.age)) ? livingClamp(Math.round(Number(c.age)), 18, 120) : null,
        pronouns: String(c.pronouns || '').trim().slice(0, 80),
        createdAt: Number.isFinite(c.createdAt) ? c.createdAt : now,
        // profilePhoto is display-only. basePhoto is the separate image-model
        // identity reference retained for backwards-compatible stored records.
        profilePhoto: typeof c.profilePhoto === 'string'
            ? c.profilePhoto
            : (typeof c.basePhoto === 'string' ? c.basePhoto : ''),
        basePhoto: typeof c.basePhoto === 'string' ? c.basePhoto : '',
        photoLocations: (Array.isArray(c.photoLocations) ? c.photoLocations : []).filter(p=>!lifeProfile.places.some(place=>(place.id===p.id||place.id===`${String(p.id).slice(0,65)}_reference`)&&place.photo===p.photo)).slice(0,12).map((place,index) => ({id:String(place.id || `place-${index}`),label:String(place.label || '').slice(0,100),description:String(place.description || '').slice(0,1500),photo:typeof place.photo === 'string' ? place.photo : ''})),
        // Authored text is durable data. Request budgets and import validation
        // must reject oversized input explicitly, never shorten it on reload.
        appearance: String(c.appearance || '').trim(),
        personality: Array.from(String(c.personality || '').trim()).slice(0, 60000).join(''),
        behaviorExamples: String(c.behaviorExamples || '').trim(),
        backstory: String(c.backstory || '').trim(),
        occupation: String(c.occupation || '').trim(),
        socialWorld: String(c.socialWorld || '').trim(),
        locationLabel: String(c.locationLabel || '').trim().slice(0, 200),
        locationMode: c.locationMode === 'custom' ? 'custom' : 'real',
        locationLatitude: Number.isFinite(Number(c.locationLatitude))
            ? livingClamp(Number(c.locationLatitude), -90, 90) : null,
        locationLongitude: Number.isFinite(Number(c.locationLongitude))
            ? livingClamp(Number(c.locationLongitude), -180, 180) : null,
        locationCountryCode: String(c.locationCountryCode || '').trim().toUpperCase().slice(0, 2),
        timezone: String(c.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').trim().slice(0, 100),
        timezoneOffsetMinutes: Number.isFinite(Number(c.timezoneOffsetMinutes))
            ? livingClamp(Math.round(Number(c.timezoneOffsetMinutes)), -720, 840) : 0,
        textingStyle: String(c.textingStyle || '').trim(),
        conversationStyle: String(c.conversationStyle || '').trim(),
        chatExamples: String(c.chatExamples || '').trim(),
        chatAvoid: String(c.chatAvoid || '').trim(),
        chatLength: ['adaptive', 'brief', 'expansive'].includes(c.chatLength) ? c.chatLength : 'adaptive',
        values: String(c.values || '').trim(),
        contradictions: String(c.contradictions || '').trim(),
        vulnerabilities: String(c.vulnerabilities || '').trim(),
        relationshipStyle: String(c.relationshipStyle || '').trim(),
        habits: String(c.habits || '').trim(),
        routine: String(c.routine || '').trim(),
        privateLife: String(c.privateLife || '').trim(),
        lifeWeatherEnabled: c.lifeWeatherEnabled !== false,
        ...(isPlainObject(c.lifeSetupPolicies)?{lifeSetupPolicies:(0, __hordeExtractPorts_.safeJsonClone)(c.lifeSetupPolicies)}:{}),
        ...(Array.isArray(c.lifeStyleProfiles)?{lifeStyleProfiles:(0, __hordeExtractPorts_.safeJsonClone)(c.lifeStyleProfiles)}:{}),
        lifeBuilderModel: typeof c.lifeBuilderModel === 'string' ? c.lifeBuilderModel.trim().slice(0, 300) : '',
        observerModel: typeof c.observerModel === 'string' ? c.observerModel.trim().slice(0, 300) : '',
        observerInputModalities: Array.isArray(c.observerInputModalities)
            ? [...new Set(c.observerInputModalities.map(value => String(value).toLowerCase()))]
                .filter(value => ['text', 'image', 'audio'].includes(value))
            : ['text'],
        separatedCognition: c.separatedCognition !== false,
        lifeProfile,
        lifeRuntime: normalizeCompanionLifeRuntime(c.lifeRuntime, lifeProfile.socialCircle),
        continuityRuntime: normalizeCompanionContinuityRuntime(c.continuityRuntime, now),
        startingRelationship,
        priorContact: c.priorContact === 'spoken_before' ? 'spoken_before' : 'never_spoken',
        knownBeforeDays: livingClamp(Number.isFinite(Number(c.knownBeforeDays)) ? Math.round(Number(c.knownBeforeDays)) : 0, 0, 36500),
        relationshipContext: String(c.relationshipContext || '').trim(),
        connectionType: ['stranger', 'dating_match', 'friend', 'close_friend', 'coworker', 'classmate',
            'neighbor', 'customer', 'creator_follower', 'subscriber', 'partner', 'ex', 'family', 'rival', 'custom']
            .includes(c.connectionType) ? c.connectionType : 'stranger',
        connectionRole: String(c.connectionRole || '').trim(),
        playerKnowledge: String(c.playerKnowledge || '').trim(),
        initialMotive: String(c.initialMotive || '').trim(),
        connectionAuthenticity: ['genuine', 'mixed', 'performative', 'instrumental', 'deceptive']
            .includes(c.connectionAuthenticity) ? c.connectionAuthenticity : 'genuine',
        startingScenario: String(c.startingScenario || '').trim(),
        openingMode,
        openingMessage,
        voiceGender: ['female', 'male', 'neutral'].includes(c.voiceGender) ? c.voiceGender : 'neutral',
        ttsVoiceURI: typeof c.ttsVoiceURI === 'string' ? c.ttsVoiceURI : '',
        ttsMode: ['openrouter', 'local', 'kokoro', 'browser'].includes(c.ttsMode) ? c.ttsMode : 'browser',
        voice_profile: isPlainObject(c.voice_profile) ? (0, __hordeExtractPorts_.safeJsonClone)(c.voice_profile) : null,
        ttsModel: ttsModelMigrations[storedTtsModel] || storedTtsModel,
        ttsVoice: typeof c.ttsVoice === 'string' ? c.ttsVoice : 'alloy',
        ttsResponseFormat: ['auto', 'mp3', 'pcm', 'wav', 'ogg', 'opus', 'aac', 'flac'].includes(c.ttsResponseFormat)
            ? c.ttsResponseFormat : 'auto',
        ttsSpeed: Number.isFinite(Number(c.ttsSpeed)) ? livingClamp(Number(c.ttsSpeed), 0.5, 2) : 1,
        ttsProviderOptions: (0, __hordeExtractPorts_.normalizeCompanionTTSProviderOptions)(c.ttsProviderOptions),
        sleepArchetype: (0, __hordeExtractPorts_.COMPANION_SLEEP_ARCHETYPES).includes(c.sleepArchetype) ? c.sleepArchetype : 'normal',
        regulationProfile: (0, __hordeExtractPorts_.COMPANION_REGULATION_PROFILES).includes(c.regulationProfile)
            ? c.regulationProfile : 'typical',
        conflictRecovery: (0, __hordeExtractPorts_.COMPANION_CONFLICT_RECOVERY).includes(c.conflictRecovery)
            ? c.conflictRecovery : 'normal',
        emotionExpression: (0, __hordeExtractPorts_.COMPANION_EMOTION_EXPRESSION).includes(c.emotionExpression)
            ? c.emotionExpression : 'guarded',
        ruminationStyle: (0, __hordeExtractPorts_.COMPANION_RUMINATION_STYLES).includes(c.ruminationStyle)
            ? c.ruminationStyle : 'normal',
        reactionTiming: (0, __hordeExtractPorts_.COMPANION_REACTION_TIMING).includes(c.reactionTiming)
            ? c.reactionTiming : 'mixed',
        emotionalGranularity: (0, __hordeExtractPorts_.COMPANION_EMOTIONAL_GRANULARITY).includes(c.emotionalGranularity)
            ? c.emotionalGranularity : 'nuanced',
        alcoholPattern: (0, __hordeExtractPorts_.COMPANION_ALCOHOL_PATTERNS).includes(c.alcoholPattern)
            ? c.alcoholPattern : 'rare',
        libidoEnabled: c.libidoEnabled === true && Number(c.age) >= 18,
        libidoBaseline: (0, __hordeExtractPorts_.COMPANION_LIBIDO_BASELINES).includes(c.libidoBaseline)
            ? c.libidoBaseline : 'moderate',
        desirePattern: (0, __hordeExtractPorts_.COMPANION_DESIRE_PATTERNS).includes(c.desirePattern)
            ? c.desirePattern : 'mixed',
        sexualConfidence: (0, __hordeExtractPorts_.COMPANION_SEXUAL_CONFIDENCE).includes(c.sexualConfidence)
            ? c.sexualConfidence : 'natural',
        sexualRiskAppetite: (0, __hordeExtractPorts_.COMPANION_SEXUAL_RISK).includes(c.sexualRiskAppetite)
            ? c.sexualRiskAppetite : 'moderate',
        sexualInitiative: c.sexualInitiative === true,
        intimacyBoundaries: String(c.intimacyBoundaries || '').trim(),
        embodimentProfile: (0, __hordeExtractPorts_.normalizeCompanionEmbodimentProfile)(c.embodimentProfile),
        cognitionProfile: (0, __hordeExtractPorts_.normalizeCompanionCognitionProfile)(c.cognitionProfile),
        mindProfile: (0, __hordeExtractPorts_.normalizeCompanionMindProfile)(c.mindProfile),
        textProvider: ['provider', ...(0, __hordeExtractPorts_.TEXT_PROVIDER_IDS)].includes(c.textProvider)
            ? c.textProvider : 'provider',
        imageSource: ['provider', 'openrouter', 'gptproto', 'nanogpt', 'horde', 'fal', 'local', 'local_image', 'comfyui', 'gemini', 'higgsfield', 'magnific'].includes(c.imageSource)
            ? c.imageSource : 'provider',
        imageModel: typeof c.imageModel === 'string' ? c.imageModel : '',
        referenceImageSource: ['provider','openrouter','gptproto','nanogpt','horde','fal','local','local_image','comfyui','gemini','higgsfield','magnific'].includes(c.referenceImageSource) ? c.referenceImageSource : '',
        referenceImageModel: typeof c.referenceImageModel === 'string' ? c.referenceImageModel.slice(0,500) : '',
        mcpImageTool: typeof c.mcpImageTool === 'string' ? c.mcpImageTool.trim().slice(0, 300) : '',
        mcpImageArguments: isPlainObject(c.mcpImageArguments) ? (0, __hordeExtractPorts_.safeJsonClone)(c.mcpImageArguments) : {},
        imageProviderTag: typeof c.imageProviderTag === 'string' ? c.imageProviderTag : '',
        imageParameters: (0, __hordeExtractPorts_.normalizeCompanionImageParameters)(c.imageParameters),
        imageProviderOptions: (0, __hordeExtractPorts_.normalizeCompanionImageProviderOptions)(c.imageProviderOptions),
        photoStyle: (0, __hordeExtractPorts_.normalizeCompanionPhotoStyle)(c.photoStyle),
        photoLargeBreasts: c.photoLargeBreasts === true,
        photoDirection: String(c.photoDirection||''),
        photoContinuityMinutes: livingClamp(Number(c.photoContinuityMinutes??90),0,360),
        photoCapturePolicy: (0, __hordeExtractPorts_.normalizeCompanionPhotoCapturePolicy)(c.photoCapturePolicy),
        photoReferenceFallback: c.photoReferenceFallback !== false,
        allowPhotos: c.allowPhotos !== false,
        photoBehaviorMode: ['natural', 'request_only', 'photo_friendly'].includes(c.photoBehaviorMode) ? c.photoBehaviorMode : 'natural',
        allowVoiceNotes: c.allowVoiceNotes !== false,
        allowVideoClips: c.allowVideoClips === true,
        videoProvider: (0, __hordeExtractPorts_.normalizedVideoProviderId)(c.videoProvider),
        videoModel: String(c.videoModel || '').trim().slice(0, 300),
        videoFallbackModel: String(c.videoFallbackModel || '').trim().slice(0, 300),
        videoFallbackModel2: String(c.videoFallbackModel2 || '').trim().slice(0, 300),
        videoResolution: ['480p', '720p', '1080p', '2k', '4k'].includes(c.videoResolution) ? c.videoResolution : '480p',
        videoDuration: livingClamp(Number(c.videoDuration) || 5, 2, 30),
        videoAudio: c.videoAudio !== false,
        videoReferencePolicy: ['profile', 'generation', 'gallery', 'auto'].includes(c.videoReferencePolicy)
            ? c.videoReferencePolicy : 'auto',
        videoStyleRules: String(c.videoStyleRules || '').trim(),
        startingVideoClips: (Array.isArray(c.startingVideoClips) ? c.startingVideoClips : [])
            .map((0, __hordeExtractPorts_.normalizeCompanionVideoJob))
            // Exports replace a source with archiveMediaId; hydration then
            // replaces that with a local assetId. Preserve both transitions.
            .filter(job => job.status === 'ready' && (job.bundledSrc || job.assetId || job.outputUrl || job.archiveMediaId))
            .slice(-24),
        startingGallery:(0, __hordeExtractPorts_.normalizeCompanionSocialPosts)(c.startingGallery, 200, true).filter(p=>p.photo),
        startingReferences:(Array.isArray(c.startingReferences)?c.startingReferences:[]).filter(r=>isPlainObject(r)&&['identity','place','zone','person','garment','prop','pose'].includes(r.role)&&typeof r.image==='string'&&(r.image.startsWith('data:image/')||/^assets\/bundled\/[a-z0-9_./-]+$/i.test(r.image))).slice(0,300).map(r=>({id:String(r.id||'').slice(0,100),role:r.role,entityId:String(r.entityId||'').slice(0,100),label:String(r.label||'Reference').slice(0,200),tags:(Array.isArray(r.tags)?r.tags:[]).filter(t=>typeof t==='string').slice(0,20),status:r.status==='approved'?'approved':'pending',image:r.image})),
        videoJobs: (Array.isArray(c.videoJobs) ? c.videoJobs : []).map((0, __hordeExtractPorts_.normalizeCompanionVideoJob)).slice(-100),
        inputModalities: (Array.isArray(c.inputModalities) ? c.inputModalities : ['text'])
            .map(value => String(value).toLowerCase()).filter(value => ['text', 'image', 'audio'].includes(value)),
        personaVisualMemory: isPlainObject(c.personaVisualMemory) ? {
            personaId: String(c.personaVisualMemory.personaId || '').slice(0, 100),
            avatarFingerprint: String(c.personaVisualMemory.avatarFingerprint || '').slice(0, 120),
            description: String(c.personaVisualMemory.description || '').trim().slice(0, 600),
            seenAt: Number.isFinite(c.personaVisualMemory.seenAt) ? c.personaVisualMemory.seenAt : 0
        } : { personaId: '', avatarFingerprint: '', description: '', seenAt: 0 },
        socialFeedEnabled: c.socialFeedEnabled === true,
        socialFeedImages: c.socialFeedImages !== false,
        socialPlatform: ['instagram', 'microblog', 'facebook', 'subscriber', 'custom'].includes(c.socialPlatform)
            ? c.socialPlatform : 'instagram',
        socialPlayerRole,
        socialPostFrequency: ['manual', 'rare', 'weekly', 'few_week', 'daily', 'active'].includes(c.socialPostFrequency)
            ? c.socialPostFrequency : 'few_week',
        socialAudience: ['public', 'friends', 'private'].includes(c.socialAudience) ? c.socialAudience : 'public',
        socialPhotoRatio: livingClamp(Number.isFinite(Number(c.socialPhotoRatio)) ? Number(c.socialPhotoRatio) : 70, 0, 100),
        socialThirstTrapLevel: livingClamp(Number.isFinite(Number(c.socialThirstTrapLevel)) ? Number(c.socialThirstTrapLevel) : 20, 0, 100),
        socialContentTypes: (0, __hordeExtractPorts_.normalizeCompanionSocialContentTypes)(c.socialContentTypes),
        socialWritingStyle: String(c.socialWritingStyle || '').trim(),
        socialPostingRules: String(c.socialPostingRules || '').trim(),
        socialMonetization: ['none', 'tips', 'subscription', 'tips_subscription'].includes(c.socialMonetization)
            ? c.socialMonetization : 'none',
        socialCurrency: String(c.socialCurrency || 'credits').trim().slice(0, 24) || 'credits',
        socialSubscriptionPrice: livingClamp(Number.isFinite(Number(c.socialSubscriptionPrice)) ? Number(c.socialSubscriptionPrice) : 10, 0, 1000000),
        socialAdultLevel: ['none', 'suggestive', 'mature', 'explicit'].includes(c.socialAdultLevel)
            ? c.socialAdultLevel : 'none',
        socialAccessRules: String(c.socialAccessRules || '').trim(),
        startingSocialPosts: (0, __hordeExtractPorts_.normalizeCompanionSocialPosts)(c.startingSocialPosts, 100, true),
        socialPosts: (0, __hordeExtractPorts_.normalizeCompanionSocialPosts)(c.socialPosts, 200),
        socialFeedRuntime: isPlainObject(c.socialFeedRuntime) ? {
            lastPostAt: Number.isFinite(c.socialFeedRuntime.lastPostAt) ? c.socialFeedRuntime.lastPostAt : 0,
            nextPostAt: Number.isFinite(c.socialFeedRuntime.nextPostAt) ? c.socialFeedRuntime.nextPostAt : 0,
            lastGateAt: Number.isFinite(c.socialFeedRuntime.lastGateAt) ? c.socialFeedRuntime.lastGateAt : 0,
            lastAttemptAt: Number.isFinite(c.socialFeedRuntime.lastAttemptAt) ? c.socialFeedRuntime.lastAttemptAt : 0,
            lastErrorAt: Number.isFinite(c.socialFeedRuntime.lastErrorAt) ? c.socialFeedRuntime.lastErrorAt : 0,
            lastError: String(c.socialFeedRuntime.lastError || '').trim().slice(0, 500),
            consecutiveFailures: livingClamp(Number(c.socialFeedRuntime.consecutiveFailures) || 0, 0, 20)
        } : { lastPostAt: 0, nextPostAt: 0, lastGateAt: 0, lastAttemptAt: 0, lastErrorAt: 0, lastError: '', consecutiveFailures: 0 },
        socialRelationship: {
            role: ['stranger', 'follower', 'mutual', 'friend', 'subscriber', 'vip_subscriber'].includes(storedSocialRelationship.role)
                ? storedSocialRelationship.role : socialPlayerRole,
            totalTips: livingClamp(Number.isFinite(Number(storedSocialRelationship.totalTips)) ? Number(storedSocialRelationship.totalTips) : 0, 0, 100000000),
            lastTipAt: Number.isFinite(storedSocialRelationship.lastTipAt) ? storedSocialRelationship.lastTipAt : 0,
            subscribedAt: Number.isFinite(storedSocialRelationship.subscribedAt) ? storedSocialRelationship.subscribedAt : 0,
            engagement: livingClamp(Number.isFinite(Number(storedSocialRelationship.engagement)) ? Number(storedSocialRelationship.engagement) : 0, 0, 100)
        },
        alwaysOnEnabled: c.alwaysOnEnabled === true,
        initiativeMode: ['off', 'low', 'balanced', 'high'].includes(c.initiativeMode) ? c.initiativeMode : 'off',
        webAccess: c.webAccess === true,
        lastProactiveAt: Number.isFinite(c.lastProactiveAt) ? c.lastProactiveAt : 0,
        model: typeof c.model === 'string' ? c.model : '',
        temp: Number.isFinite(Number(c.temp)) ? livingClamp(Number(c.temp), 0, 2) : 0.75,
        topP: Number.isFinite(Number(c.topP)) ? livingClamp(Number(c.topP), 0, 1) : 1,
        minP: Number.isFinite(Number(c.minP)) ? livingClamp(Number(c.minP), 0, 1) : 0,
        topK: Number.isFinite(Number(c.topK)) ? livingClamp(Math.round(Number(c.topK)), 0, 500) : 0,
        freqPenalty: Number.isFinite(Number(c.freqPenalty)) ? livingClamp(Number(c.freqPenalty), -2, 2) : 0,
        presPenalty: Number.isFinite(Number(c.presPenalty)) ? livingClamp(Number(c.presPenalty), -2, 2) : 0,
        repPenalty: Number.isFinite(Number(c.repPenalty)) ? livingClamp(Number(c.repPenalty), 0, 2) : 1,
        maxTokens: Number.isFinite(Number(c.maxTokens)) ? livingClamp(Math.round(Number(c.maxTokens)), 128, 32768) : 1000,
        contextSize: Number.isFinite(Number(c.contextSize)) ? livingClamp(Math.round(Number(c.contextSize)), 2048, 2000000) : 8192,
        reasoning: c.reasoning === true,
        reasoningEffort: ['auto', 'low', 'medium', 'high'].includes(c.reasoningEffort) ? c.reasoningEffort : 'auto',
        supportedParams: (Array.isArray(c.supportedParams) ? c.supportedParams : [])
            .map(value => String(value)).filter(Boolean).slice(0, 100),
        modelPreset: ['natural', 'consistent', 'expressive', 'precise', 'custom'].includes(c.modelPreset)
            ? c.modelPreset : 'natural',
        moodBaseline: {
            valence: livingClamp(moodBaseline.valence == null ? 20 : moodBaseline.valence, -100, 100),
            arousal: livingClamp(moodBaseline.arousal == null ? 0 : moodBaseline.arousal, -100, 100)
        },
        mood: {
            valence: livingClamp(mood.valence == null ? (isPlainObject(c.moodBaseline) ? moodBaseline.valence : 20) : mood.valence, -100, 100),
            arousal: livingClamp(mood.arousal == null ? 0 : mood.arousal, -100, 100),
            label: COMPANION_MOOD_LABELS.includes(mood.label) ? mood.label : 'content',
            relationship: livingClamp(mood.relationship == null ? startingRelationship : mood.relationship, -100, 100),
            lastUpdated: Number.isFinite(mood.lastUpdated) ? mood.lastUpdated : now
        },
        humanDynamics: normalizeCompanionHumanDynamics(c.humanDynamics, now),
        emotionState: normalizeCompanionEmotionState(c.emotionState, mood, now),
        mindRuntime: (0, __hordeExtractPorts_.normalizeCompanionMindRuntime)(c.mindRuntime, now),
        relationshipDynamics: normalizeCompanionRelationshipDimensions(dynamics, startingRelationship, c.knownBeforeDays),
        lifeEvents: (Array.isArray(c.lifeEvents) ? c.lifeEvents : []).map(normalizeCompanionLifeEvent)
            .filter(event => event.text).slice(-200),
        commitments: (Array.isArray(c.commitments) ? c.commitments : []).map((0, __hordeExtractPorts_.normalizeCompanionCommitment))
            .filter(commitment => commitment.text).slice(-100),
        currentOutfit: String(c.currentOutfit || '').trim().slice(0, 400),
        currentLocationDetail: String(c.currentLocationDetail || '').trim().slice(0, 300),
        usage: {
            textTurns: Math.max(0, parseInt(usage.textTurns) || 0),
            photosGenerated: Math.max(0, parseInt(usage.photosGenerated) || 0),
            voiceNotesGenerated: Math.max(0, parseInt(usage.voiceNotesGenerated) || 0),
            callsCompleted: Math.max(0, parseInt(usage.callsCompleted) || 0),
            videosGenerated: Math.max(0, parseInt(usage.videosGenerated) || 0)
        },
        trauma: (Array.isArray(c.trauma) ? c.trauma : []).map(normalizeCompanionTrauma)
            .filter(t => t.label).slice(-20),
        memory: {
            longTerm: (Array.isArray(memory.longTerm) ? memory.longTerm : []).map((0, __hordeExtractPorts_.normalizeCompanionMemoryEntry))
                .filter(m => m.text).slice(-200),
            consolidatedThroughIndex: Number.isFinite(memory.consolidatedThroughIndex) ? memory.consolidatedThroughIndex : 0
        }
    };
}

function freshCompanionMessageId() {
    return `cmsg_${globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`}`;
}

function repairCompanionMessageIds(messages) {
    const seen = new Set();
    for (const message of messages) {
        if (seen.has(message.id)) {
            do { message.id = (0, __hordeExtractPorts_.freshCompanionMessageId)(); } while (seen.has(message.id));
        }
        seen.add(message.id);
    }
    return messages;
}

function normalizeCompanionMessage(raw) {
    const m = isPlainObject(raw) ? raw : {};
    const timestamp = Number.isFinite(m.timestamp) ? m.timestamp : Date.now();
    const deliveryState = ['sent', 'delivered', 'read', 'failed'].includes(m.deliveryState)
        ? m.deliveryState
        : (m.role === 'companion' ? '' : 'read');
    return {
        photoContext: isPlainObject(raw?.photoContext)?JSON.parse(JSON.stringify(raw.photoContext)):null,
        playerPersonaId: String(raw?.playerPersonaId||'').slice(0,100),
        id: String(m.id || (0, __hordeExtractPorts_.freshCompanionMessageId)()).slice(0, 80),
        role: m.role === 'companion' ? 'companion' : m.role === 'system' ? 'system' : 'user',
        type: ['text', 'photo', 'voice', 'clip_request', 'system'].includes(m.type) ? m.type : 'text',
        channel: ['text', 'call'].includes(m.channel) ? m.channel : 'text',
        text: String(m.text || '').slice(0, 4000),
        photo: (0, __hordeExtractPorts_.normalizeGeneratedImageSource)(m.photo),
        audio: typeof m.audio === 'string' ? m.audio : '',
        audioFormat: String(m.audioFormat || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12),
        mediaDescription: String(m.mediaDescription || '').trim().slice(0, 600),
        videoRequestId: String(m.videoRequestId || '').trim().slice(0, 100),
        clipType: ['selfie', 'dance', 'outfit', 'storytime', 'day_in_life', 'comedy', 'trend', 'custom'].includes(m.clipType)
            ? m.clipType : 'custom',
        cameraRig: ['selfie', 'handheld', 'fixed'].includes(m.cameraRig) ? m.cameraRig : 'selfie',
        // A photo that was still generating when the tab closed is not lost —
        // it survives a reload as a scene description the author can retry.
        scene: typeof m.scene === 'string' ? m.scene.slice(0, 400) : '',
        captureType: ['auto', 'front_camera_selfie', 'mirror_selfie', 'group_selfie', 'timer_or_propped', 'taken_by_someone']
            .includes(m.captureType) ? m.captureType : 'auto',
        photographer: typeof m.photographer === 'string' ? m.photographer.trim().slice(0, 120) : '',
        pending: m.pending === true && !m.photo,
        timestamp,
        moodLabel: COMPANION_MOOD_LABELS.includes(m.moodLabel) ? m.moodLabel : '',
        deliveryState,
        deliveredAt: Number.isFinite(m.deliveredAt) ? m.deliveredAt : (deliveryState && deliveryState !== 'failed' ? timestamp : 0),
        readAt: Number.isFinite(m.readAt) ? m.readAt : (deliveryState === 'read' ? timestamp : 0),
        replyDueAt: Number.isFinite(m.replyDueAt) ? m.replyDueAt : 0,
        awaitingReply: m.awaitingReply === true,
        replyJobId: String(m.replyJobId || '').slice(0, 100),
        attention: normalizeCompanionAttention(m.attention),
        deferredReason: ['asleep', 'busy', 'mood', 'available'].includes(m.deferredReason) ? m.deferredReason : '',
        responseGroupId: String(m.responseGroupId || '').slice(0, 100),
        sourceMessageIds: (Array.isArray(m.sourceMessageIds) ? m.sourceMessageIds : [])
            .map(value => String(value).slice(0, 100)).filter(Boolean).slice(-100),
        origin: String(m.origin || '').slice(0, 80),
        turnSnapshot: isPlainObject(m.turnSnapshot) ? (0, __hordeExtractPorts_.safeJsonClone)(m.turnSnapshot) : null,
        turnAudit: isPlainObject(m.turnAudit) ? (0, __hordeExtractPorts_.safeJsonClone)(m.turnAudit) : null,
        generationError: String(m.generationError || '').slice(0, 1000),
        protocolLeak: m.protocolLeak === true,
        invalidated: m.invalidated === true,
        autonomous: m.autonomous === true,
        returnGapMs: Number.isFinite(m.returnGapMs)
            ? livingClamp(Math.round(m.returnGapMs), 0, 1000 * 60 * 60 * 24 * 365 * 10) : 0,
        returnSilenceStage: ['noticed', 'concerned', 'hurt', 'detached'].includes(m.returnSilenceStage)
            ? m.returnSilenceStage : '',
        returnAnchorAt: Number.isFinite(m.returnAnchorAt) ? m.returnAnchorAt : 0,
        links: (Array.isArray(m.links) ? m.links : []).filter(link =>
            isPlainObject(link) && /^https?:\/\//i.test(String(link.url || '')))
            .map(link => ({
                url: String(link.url).slice(0, 2000),
                title: String(link.title || '').slice(0, 200),
                mediaType: ['link', 'meme', 'video', 'article'].includes(link.mediaType) ? link.mediaType : 'link'
            })).slice(0, 4)
    };
}

function normalizeCompanionAndThread(rawCompanion, rawMessages) {
    return {
        companion: (0, __hordeExtractPorts_.normalizeCompanion)(rawCompanion),
        messages: (0, __hordeExtractPorts_.repairCompanionMessageIds)((Array.isArray(rawMessages) ? rawMessages : []).map((0, __hordeExtractPorts_.normalizeCompanionMessage)).slice(-2000))
    };
}
return { companionTextProviderId, companionImageProviderId, normalizeCompanionEmbodimentProfile, companionEmbodimentPrompt, normalizeCompanionCognitionProfile, companionCognitionPrompt, normalizeCompanionMindProfile, normalizeCompanionMindRuntime, companionMindPrompt, companionApplyMindCues, normalizeCompanionPhotoStyle, normalizeCompanionPhotoCapturePolicy, normalizeCompanionMemoryEntry, normalizeCompanionCommitment, companionApplyPlayerModelUpdate, companionApplyBoundaryUpdate, companionApplyTruthUpdate, companionRecordMilestone, companionApplyBeliefUpdate, companionApplyIntentionUpdate, companionMatureIntentions, companionDecisionPressures, companionMindInitiativeReason, companionRecordResponsePlan, normalizeCompanionSocialContentTypes, normalizeCompanionSocialPost, normalizeCompanionSocialPosts, normalizeCompanion, freshCompanionMessageId, repairCompanionMessageIds, normalizeCompanionMessage, normalizeCompanionAndThread };
}
__hordeExtractRoot_.HordeCompanionModel = { create };
})(globalThis);
