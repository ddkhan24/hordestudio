/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____) {
function create(__hordeExtractPorts____) {
function companionMediaFingerprint(value) {
    const source = String(value || '');
    if (!source) return '';
    let hash = 0x811c9dc5;
    const stride = Math.max(1, Math.floor(source.length / 2048));
    for (let index = 0; index < source.length; index += stride) {
        hash ^= source.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return `media_${(hash >>> 0).toString(16)}_${source.length}`;
}

function companionInputSupports(companion, modality) {
    return (Array.isArray(companion?.inputModalities) ? companion.inputModalities : ['text'])
        .map(value => String(value).toLowerCase()).includes(modality);
}

function companionObserverInputSupports(companion, modality) {
    const observerModel = String(companion?.observerModel || companion?.lifeBuilderModel || '').trim();
    const conversationModel = String(companion?.model || (0, __hordeExtractPorts____.state).globalSettings.defaultModel || '').trim();
    if (!observerModel || observerModel === conversationModel) return (0, __hordeExtractPorts____.companionInputSupports)(companion, modality);
    return (Array.isArray(companion?.observerInputModalities) ? companion.observerInputModalities : ['text'])
        .map(value => String(value).toLowerCase()).includes(modality);
}

async function refreshCompanionObserverCapabilities(companion) {
    const observerModel = String(companion?.observerModel || companion?.lifeBuilderModel || '').trim();
    const conversationModel = String(companion?.model || (0, __hordeExtractPorts____.state).globalSettings.defaultModel || '').trim();
    if (!observerModel || observerModel === conversationModel) {
        companion.observerInputModalities = [...(companion.inputModalities || ['text'])];
        return;
    }
    try {
        const catalog = (0, __hordeExtractPorts____.rankCompanionTextModels)(await (0, __hordeExtractPorts____.getCompanionOutputModels)(
            'text', false, (0, __hordeExtractPorts____.companionTextProviderId)(companion)));
        const match = catalog.find(model => model.id === observerModel);
        companion.observerInputModalities = match?.inputModalities?.length
            ? [...match.inputModalities] : ['text'];
    } catch (error) {
        companion.observerInputModalities = ['text'];
        console.warn('Could not resolve State Observer input capabilities:', error);
    }
}

function companionPendingPersonaVision(companion) {
    const persona = (0, __hordeExtractPorts____.companionActivePersona)(companion);
    if (!persona?.avatar || !(0, __hordeExtractPorts____.companionInputSupports)(companion, 'image')) return null;
    const fingerprint = (0, __hordeExtractPorts____.companionMediaFingerprint)(persona.avatar);
    const remembered = companion.personaVisualMemory || {};
    return remembered.personaId === persona.id && remembered.avatarFingerprint === fingerprint
        ? null : { persona, fingerprint };
}

function companionMoodDescription(companion) {
    const v = companion.mood.valence, a = companion.mood.arousal;
    const intensity = Math.abs(v) >= 60 ? 'intensely' : Math.abs(v) >= 25 ? 'noticeably' : 'mildly';
    const direction = v >= 15 ? 'positive' : v <= -15 ? 'negative' : 'neutral';
    const energy = a >= 40 ? 'high-energy' : a <= -40 ? 'low-energy, withdrawn' : 'steady';
    return `${intensity} ${direction}, ${energy} (labelled "${companion.mood.label}")`;
}

function companionRelationshipDescription(score) {
    if (score >= 85) return 'very positive overall sentiment; trust, attachment and shared history require separate evidence';
    if (score >= 60) return 'strongly positive overall sentiment; this does not establish closeness or trust';
    if (score >= 30) return 'positive overall sentiment toward the player; trust is assessed separately';
    if (score >= 8) return 'friendly but still learning what this relationship is';
    if (score >= -8) return 'neutral or uncertain about the player';
    if (score >= -30) return 'guarded and uneasy with the player';
    if (score >= -60) return 'distrustful, hurt or resentful toward the player';
    if (score >= -85) return 'hostile or deeply estranged from the player';
    return 'actively hostile and feels profoundly betrayed by the player';
}

function companionRelationshipShortLabel(score) {
    if (score >= 60) return 'very close';
    if (score >= 30) return 'warm';
    if (score >= 8) return 'friendly';
    if (score >= -8) return 'still getting to know you';
    if (score >= -30) return 'guarded';
    if (score >= -60) return 'strained';
    return 'estranged';
}

function companionContactHistory(companion, messages, nowMs = Date.now()) {
    const conversation = (Array.isArray(messages) ? messages : []).filter(message =>
        !message.invalidated && message.type !== 'system' && ['user', 'companion'].includes(message.role));
    const playerMessages = conversation.filter(message => message.role === 'user');
    const firstPlayerAt = playerMessages.length ? Math.min(...playerMessages.map(message => message.timestamp)) : 0;
    const priorContact = companion?.priorContact === 'spoken_before';
    const hasSpoken = priorContact || playerMessages.length > 0;
    const companionMessages = conversation.filter(message => message.role === 'companion').length;
    const hasContact = priorContact || conversation.length > 0;
    const initiatedByCompanion = !hasSpoken && companionMessages > 0;
    const elapsedDays = firstPlayerAt ? Math.floor(Math.max(0, nowMs - firstPlayerAt) / 86400000) : 0;
    const knownDays = hasSpoken ? Math.max(1, (Number(companion?.knownBeforeDays) || 0) + elapsedDays + 1) : 0;
    return {
        hasSpoken,
        hasContact,
        initiatedByCompanion,
        priorContact,
        firstPlayerAt,
        knownDays,
        playerMessages: playerMessages.length,
        companionMessages,
        label: hasSpoken ? `known ${knownDays} day${knownDays === 1 ? '' : 's'}` : initiatedByCompanion ? 'waiting for your reply' : 'never spoken'
    };
}

function companionConnectionPrompt(companion) {
    const type = companion.connectionType || 'stranger';
    const label = (0, __hordeExtractPorts____.COMPANION_CONNECTION_LABELS)[type] || (0, __hordeExtractPorts____.COMPANION_CONNECTION_LABELS).stranger;
    const boundaries = {
        stranger: 'There is no implied familiarity, access, attraction or shared history.',
        dating_match: 'A match permits curiosity or flirting, not automatic attraction, trust, intimacy, exclusivity or an offline meeting. Know only the visible profile and actual messages.',
        customer: 'Service politeness is not friendship, attraction or trust. Warmth may be professional.',
        creator_follower: 'Recognition and public-facing warmth do not create private intimacy or equal access.',
        subscriber: 'This begins with a public and transactional asymmetry. Paid attention is not trust, friendship, romance or consent.',
        coworker: 'Work familiarity does not imply private closeness; preserve workplace incentives, reputation and boundaries.',
        classmate: 'Shared context creates recognition, not knowledge of the player’s private life.',
        friend: 'Use only the shared history that is actually authored; do not invent missing memories.',
        close_friend: 'Closeness permits familiarity only where the authored history supports it; it does not erase boundaries.',
        partner: 'The established partnership matters, but current affection, conflict and consent still evolve moment by moment.',
        ex: 'Past intimacy is history, not present permission or guaranteed lingering affection.',
        family: 'Family history may create obligation and shorthand, never omniscience.',
        rival: 'Competition can color interpretation without forcing hostility in every exchange.'
    }[type] || 'Follow the authored role precisely and do not invent unearned familiarity.';
    const authenticity = {
        genuine: 'Their presented warmth and interest are broadly sincere, though they may still be conflicted or guarded.',
        mixed: 'Their interest contains sincere and self-serving motives at once; behavior should reveal that tension gradually.',
        performative: 'Some warmth is a social performance. Do not mistake successful performance for private attachment.',
        instrumental: 'They currently want a practical outcome from this connection. Politeness or flirtation may be strategic when it fits their personality.',
        deceptive: 'An authored hidden agenda is active. Keep the deception psychologically coherent and consequence-aware; do not randomly add new schemes.'
    }[companion.connectionAuthenticity] || '';
    return `Connection category: ${label}.${companion.connectionRole ? ` Specific role: ${companion.connectionRole}.` : ''}\n${boundaries}\nPresentation: ${authenticity}\nInitial motive: ${companion.initialMotive || '(none authored; infer only ordinary, low-stakes motives from personality and the actual moment)'}.\nFacts known before this timeline: ${companion.playerKnowledge || '(none beyond the selected public persona/profile and authored shared history)'}.`;
}

function companionConsumeStartingScenario(companion, userMessage, nowMs = Date.now()) {
    const runtime = companionContinuity(companion);
    const scenario = String(companion.startingScenario || '').trim();
    if (!scenario || runtime.originScenarioConsumedAt || !userMessage) return '';
    const event = companionRecordContinuityEvent(companion, {
        type: 'origin',
        summary: `The first active exchange began from this opening situation: ${scenario}`,
        interpretation: 'This is the origin of this timeline, not an indefinitely repeating present situation.',
        certainty: 100,
        createdAt: nowMs,
        perceivedAt: nowMs,
        dedupeKey: `origin:${companion.id}`
    });
    const episode = companionRecordEpisode(companion, {
        title: 'How this connection began',
        summary: `${scenario} The player’s first message was: “${String(userMessage.text || '').trim().slice(0, 500)}”`,
        emotionalMeaning: 'The opening situation became a real shared event. Later turns remember it as history rather than remaining inside it.',
        participants: [companion.name, 'player'],
        sourceEventIds: event?.id ? [event.id] : [],
        importance: 72,
        emotionalTone: companion.mood?.label || 'uncertain',
        relationshipImpact: 0,
        createdAt: nowMs
    }, nowMs);
    runtime.originScenarioConsumedAt = nowMs;
    runtime.originEpisodeId = episode?.id || '';
    return scenario;
}

function companionContinuityPrompt(companion) {
    const runtime = companionContinuity(companion);
    const remembered=VHConversationEngine.playerFactsBrief(runtime,(0, __hordeExtractPorts____.companionActivePersona)(companion)?.id);
    const playerModel = runtime.playerModel.filter(item => item.status === 'active'&&(!item.personaId||item.personaId===((0, __hordeExtractPorts____.companionActivePersona)(companion)?.id||'__none__')))
        .sort((left, right) => (Number(right.kind==='stated_fact')-Number(left.kind==='stated_fact')) || (right.confidence - left.confidence) || (right.updatedAt - left.updatedAt)).slice(0, 20)
        .map(item => `- [${item.kind}; source ${item.source}; confidence ${Math.round(item.confidence)}/100] ${item.statement}${item.evidence.length ? ` Evidence: ${item.evidence.slice(-2).join(' | ')}` : ''}`)
        .join('\n') || '(no durable model of the player has formed yet)';
    const boundaries = runtime.boundaries.filter(item => item.status === 'active')
        .sort((left, right) => (right.sensitivity - left.sensitivity) || (right.updatedAt - left.updatedAt)).slice(0, 10)
        .map(item => `- [${item.strength}; sensitivity ${Math.round(item.sensitivity)}/100] ${item.topic}: ${item.rule} (tested ${item.tests}; respected ${item.respected}; violated ${item.violated})`)
        .join('\n') || '(no interaction-specific boundaries recorded beyond the authored profile)';
    const truthLedger = runtime.truthLedger.slice(-8)
        .map(item => `- [${item.disclosure}] Truth: ${item.truth}${item.toldPlayer ? ` Player was told: ${item.toldPlayer}` : ''}${item.coverStory ? ` Cover story: ${item.coverStory}` : ''}`)
        .join('\n') || '(no private truth/cover-story split recorded)';
    const milestones = runtime.milestones.slice(-10)
        .map(item => `- ${item.type.replaceAll('_', ' ')}: ${item.summary}`)
        .join('\n') || '(no relationship milestones recorded yet)';
    const priorGoal = runtime.conversationGoal?.chosenAt
        ? `${runtime.conversationGoal.type}: ${runtime.conversationGoal.objective} — ${runtime.conversationGoal.reason}`
        : '(none; choose a goal for this reply from present evidence)';
    const beliefs = runtime.beliefs.filter(item => item.status === 'active').slice(-12)
        .map(item => `- [belief ${item.id}; confidence ${Math.round(item.confidence)}/100] ${item.subject}: ${item.proposition}${item.basis ? ` (basis: ${item.basis})` : ''}`)
        .join('\n') || '(no private beliefs have been established)';
    const intentions = runtime.intentions.filter(item => ['planned', 'active', 'blocked'].includes(item.status))
        .sort((left, right) => right.priority - left.priority).slice(0, 12)
        .map(item => `- [intention ${item.id}; ${item.status}] ${item.action}${item.dueAt ? ` (due ${new Date(item.dueAt).toLocaleString()})` : ''}${item.reason ? ` — ${item.reason}` : ''}`)
        .join('\n') || '(no active private intentions)';
    const threads = runtime.openThreads.filter(item => item.status !== 'resolved')
        .sort((left, right) => right.salience - left.salience).slice(0, 10)
        .map(item => `- [thread ${item.id}; ${item.status}] ${item.topic}: ${item.summary}${item.stakes ? ` Stakes: ${item.stakes}` : ''}`)
        .join('\n') || '(no unresolved private threads)';
    const events = runtime.eventLedger.filter(item => item.perceivedAt > 0).slice(-12)
        .map(item => `- ${new Date(item.createdAt).toLocaleString()}: ${item.summary}${item.interpretation ? ` Private interpretation: ${item.interpretation} (${Math.round(item.certainty)}% confidence).` : ''}`)
        .join('\n') || '(no continuity events recorded yet)';
    const episodes = runtime.episodes.filter(item => item.status !== 'archived')
        .sort((left, right) => (right.importance - left.importance) || (right.updatedAt - left.updatedAt)).slice(0, 10)
        .map(item => `- [episode ${item.id}; importance ${Math.round(item.importance)}/100] ${item.title}: ${item.summary}${item.emotionalMeaning ? ` Meaning: ${item.emotionalMeaning}` : ''}${item.emotionalTone ? ` Tone: ${item.emotionalTone}.` : ''}`)
        .join('\n') || '(no autobiographical episodes have formed yet)';
    return `${remembered}\n\nPLAYER MODEL — claims, statements, observed patterns and inferences stay distinct:\n${playerModel}\n\nACTIVE BOUNDARIES — respect does not erase prior violations:\n${boundaries}\n\nPRIVATE TRUTH LEDGER — what is true may differ from what the player was told:\n${truthLedger}\n\nRELATIONSHIP MILESTONES:\n${milestones}\n\nPREVIOUS TURN'S CONVERSATION GOAL — context only; choose again now:\n${priorGoal}\n\nRECENT PERCEIVED EVENTS:\n${events}\n\nAUTOBIOGRAPHICAL EPISODES — significant remembered experiences, not a full transcript:\n${episodes}\n\nPRIVATE BELIEFS — interpretations, not guaranteed facts:\n${beliefs}\n\nACTIVE INTENTIONS:\n${intentions}\n\nUNRESOLVED THREADS:\n${threads}`;
}

function companionMemoryTerms(value) {
    return new Set(String(value || '').toLowerCase().match(/[a-z0-9']{3,}/g) || []);
}

function companionRelevantMemories(companion, query = '', selectedIds = null, nowMs = Date.now(), limit = 10) {
    const allowed = Array.isArray(selectedIds) ? new Set(selectedIds) : null;
    const queryTerms = (0, __hordeExtractPorts____.companionMemoryTerms)(query);
    return (companion.memory?.longTerm || []).filter(memory => memory.status !== 'forgotten'
        && memory.status !== 'superseded' && (!allowed || allowed.has(memory.id)))
        .map(memory => {
            const terms = (0, __hordeExtractPorts____.companionMemoryTerms)(`${memory.text} ${memory.subject} ${memory.kind}`);
            let overlap = 0;
            queryTerms.forEach(term => { if (terms.has(term)) overlap += 1; });
            const ageDays = Math.max(0, nowMs - Number(memory.updatedAt || memory.createdAt || nowMs)) / 86400000;
            const recency = Math.max(0, 1 - ageDays / 180);
            const unresolvedBonus = memory.kind === 'trauma' || memory.kind === 'milestone' ? 12 : 0;
            const score = overlap * 20 + Number(memory.weight || 0) * 0.55
                + Number(memory.certainty || 0) * 0.08 + recency * 10 + unresolvedBonus;
            return { memory, score };
        })
        .sort((left, right) => (right.score - left.score)
            || (Number(right.memory.updatedAt) - Number(left.memory.updatedAt)))
        .slice(0, limit).map(item => item.memory);
}

function companionChatStyleDescription(companion) {
    return [companion.textingStyle || 'An individual, natural texting voice.',
        `Reply length: ${{ brief: 'one word, a fragment or a short sentence is often enough; expand only when needed', expansive: 'comfortable developing thoughts; still leave room for the player', adaptive: 'match what is needed: even a single word for a simple answer; fuller for meaningful discussion' }[companion.chatLength || 'adaptive']}.`,
        companion.conversationStyle ? `Conversational habits: ${companion.conversationStyle}` : '',
        companion.chatExamples ? `Voice examples (style only, not facts or lines to repeat):\n${companion.chatExamples}` : '',
        companion.chatAvoid ? `Avoid these habits and phrases: ${companion.chatAvoid}` : '',
        VHWorldEngine.brief(companion),
        'Let mood, closeness and divided attention shape this voice. Do not mechanically ask a question or compliment every turn.'
    ].filter(Boolean).join('\n');
}

function companionBehaviorSignature(companion) {
    const expression = {
        transparent: 'shows feelings directly', guarded: 'chooses what to disclose; can be direct and sincere without using sarcasm or retracting warmth',
        masked: 'often hides strong feelings', performative: 'can perform a social mood that differs from private feeling'
    }[companion.emotionExpression] || 'reveals feelings selectively';
    const recovery = {
        quick: 'repairs conflict quickly', normal: 'needs ordinary time before repairing conflict',
        slow: 'needs sustained space after conflict', grudge: 'does not repair conflict without meaningful accountability'
    }[companion.conflictRecovery] || 'needs ordinary time before repairing conflict';
    const reaction = {
        immediate: 'reacts in the moment', mixed: 'sometimes reacts now and sometimes after thinking',
        delayed: 'often understands and expresses reactions later'
    }[companion.reactionTiming] || 'sometimes reacts now and sometimes after thinking';
    return [
        (0, __hordeExtractPorts____.companionChatStyleDescription)(companion),
        companion.habits ? `Recurring habits and tells: ${companion.habits}` : '',
        companion.contradictions ? `Contradictions that should show through behavior: ${companion.contradictions}` : '',
        companion.relationshipStyle ? `Relationship behavior: ${companion.relationshipStyle}` : '',
        companion.behaviorExamples ? `Concrete behavior examples (follow their pattern, do not recite them):\n${companion.behaviorExamples}` : '',
        `Emotional behavior: ${expression}; ${reaction}; ${recovery}.`,
        'Do not turn these traits into exposition. Express them through word choice, timing, omissions, questions and decisions.'
    ].filter(Boolean).join('\n').slice(0, 3600);
}

function buildCompanionContextPacket(companion, messages, nowMs = Date.now(), options = {}) {
    const experience = (0, __hordeExtractPorts____.normalizeCompanionChatExperience)(options.experience);
    messages = messages.filter(message => !message.invalidated && (message.role !== 'user'
        || !experience.realTimeLife || !message.awaitingReply || (message.readAt > 0 && message.readAt <= nowMs)));
    const life = companionLifeState(companion, nowMs);
    const situation = life.situation || companionSituationAt(companion, nowMs);
    const runtime = companionContinuity(companion);
    const activePersona = (0, __hordeExtractPorts____.companionActivePersona)(companion);
    runtime.playerPersonaId=activePersona?.id||'';
    VHConversationEngine.learnPlayerFacts(runtime,messages,runtime.playerPersonaId,nowMs);
    const query = String(options.query || [...messages].reverse().find(message => message.role === 'user')?.text || '');
    const memories = (0, __hordeExtractPorts____.companionRelevantMemories)(companion, query, options.relevantMemoryIds, nowMs, 10);
    const events = runtime.eventLedger.filter(event => event.perceivedAt > 0 && !event.resolvedAt).slice(-8);
    const threads = runtime.openThreads.filter(thread => thread.status !== 'resolved')
        .sort((left, right) => right.salience - left.salience).slice(0, 6);
    const commitments = companion.commitments.filter(item => item.status === 'pending')
        .sort((left, right) => (left.dueAt || Infinity) - (right.dueAt || Infinity)).slice(0, 6);
    const boundaries = runtime.boundaries.filter(item => item.status === 'active')
        .sort((left, right) => right.sensitivity - left.sensitivity).slice(0, 6);
    const beliefs = runtime.beliefs.filter(item => item.status === 'active')
        .sort((left, right) => right.confidence - left.confidence).slice(0, 6);
    return {
        version: 1,
        stateRevision: runtime.revision || 0,
        projects: (0, __hordeExtractPorts____.safeJsonClone)(companion.lifeRuntime?.activities?.projects || []),
        learning: (0, __hordeExtractPorts____.safeJsonClone)(companion.lifeRuntime?.activities?.learning || []),
        decisionContext: VHConversationEngine.decisionContext(companion, messages, nowMs, {...situation,availability:life.availability}),
        conversationGoal: (0, __hordeExtractPorts____.safeJsonClone)(runtime.conversationGoal || null),
        conversation: VHConversationEngine.normalize(runtime.conversation),
        lingeringReaction: VHConversationEngine.reactionContext(runtime.conversation, nowMs),
        receptiveness: VHConversationEngine.receptiveness(companion, { ...situation, availability: life.availability, now: nowMs }),
        transition: experience.realTimeLife ? companionConversationTransition(companion, messages, nowMs) : null,
        identity: {
            name: companion.name, age: companion.age, pronouns: companion.pronouns,
            personality: companion.personality, backstory: companion.backstory,
            occupation: companion.occupation, values: companion.values,
            vulnerabilities: companion.vulnerabilities, privateLife: companion.privateLife
        },
        behavior: (0, __hordeExtractPorts____.companionBehaviorSignature)(companion),
        connection: {
            type: companion.connectionType, role: companion.connectionRole,
            context: companion.relationshipContext, motive: companion.initialMotive,
            authenticity: companion.connectionAuthenticity, playerKnowledge: companion.playerKnowledge,
            remembered: [VHConversationEngine.playerFactsBrief(runtime,activePersona?.id),...runtime.playerModel.filter(item=>item.status==='active'&&item.kind==='stated_fact'&&(!item.personaId||item.personaId===(activePersona?.id||'__none__'))).slice(-20).map(item=>'Previously stated by this player: '+item.statement)].filter(Boolean).join('\n'),
            player: activePersona ? `${activePersona.name || 'Player'}: ${activePersona.text || ''}` : ''
        },
        present: {
            time: (0, __hordeExtractPorts____.companionTimestampLabel)(companion, nowMs), activity: situation.label || life.label,
            place: situation.placeLabel || companion.locationLabel, company: situation.withNames || [],
            availability: life.availability, outfit: situation.outfit || companion.currentOutfit,
            experience
        },
        feeling: {
            mood: (0, __hordeExtractPorts____.companionMoodDescription)(companion), dynamics: (0, __hordeExtractPorts____.companionDynamicsDescription)(companion),
            relationship: (0, __hordeExtractPorts____.companionRelationshipDescription)(companion.mood.relationship),
            dimensions: (0, __hordeExtractPorts____.safeJsonClone)(companion.relationshipDynamics)
        },
        memories: memories.map(memory => ({ id: memory.id, kind: memory.kind, certainty: memory.certainty, text: memory.text })),
        events: events.map(event => ({ id: event.id, summary: event.summary, interpretation: event.interpretation, certainty: event.certainty })),
        threads: threads.map(thread => ({ id: thread.id, topic: thread.topic, summary: thread.summary, stakes: thread.stakes })),
        commitments: commitments.map(item => ({ id: item.id, text: item.text, medium: item.medium, dueAt: item.dueAt })),
        boundaries: boundaries.map(item => ({ id: item.id, topic: item.topic, rule: item.rule, strength: item.strength })),
        beliefs: beliefs.map(item => ({ id: item.id, proposition: item.proposition, confidence: item.confidence })),
        lifeEvents: companion.lifeEvents.slice(-6).map(event => event.text),
        attention: [...messages].reverse().find(message => message.role === 'user' && !message.invalidated)?.attention?.trace?.slice(-4) || [],
        activities: (companion.lifeRuntime?.activities?.goals || []).filter(goal => !['completed', 'abandoned'].includes(goal.status))
            .slice(0, 8).map(goal => ({ label: goal.label, status: goal.status, reason: goal.reason,
                earliestStart: goal.notBefore || 0, windowCloses: goal.expiresAt || 0,
                commitmentId: goal.commitmentId || '', participantId: goal.participantId || '',
                remainingMinutes: Math.ceil(goal.steps.reduce((sum, step) => sum + Math.max(0, step.durationMs - step.progressMs), 0) / 60000) })),
        lifePlan: (companion.lifeRuntime?.dayPlan || []).filter(item => ['planned', 'active'].includes(item.status))
            .sort((left, right) => left.dueAt - right.dueAt).slice(0, 8)
            .map(item => ({ summary: item.summary, cause: item.cause, dueAt: item.dueAt, status: item.status })),
        social: companionSocialWorldState(companion).interactions.slice(-4).map(item => item.summary)
    };
}

function companionContextPacketText(packet) {
    const lines = [
        `PERSON: ${packet.identity.name}${packet.identity.age ? `, ${packet.identity.age}` : ''}${packet.identity.pronouns ? `, ${packet.identity.pronouns}` : ''}.`,
        `IDENTITY: ${packet.identity.personality || 'Grounded personality not fully authored.'}`,
        packet.identity.backstory ? `BACKSTORY: ${packet.identity.backstory}` : '',
        packet.identity.occupation ? `WORK/LIFE: ${packet.identity.occupation}` : '',
        packet.identity.values ? `VALUES: ${packet.identity.values}` : '',
        packet.identity.vulnerabilities ? `FEARS/DEFENSES: ${packet.identity.vulnerabilities}` : '',
        `BEHAVIORAL SIGNATURE:\n${packet.behavior}`,
        packet.decisionContext ? VHConversationEngine.decisionBrief(packet.decisionContext) : '',
        `PLAYER CONNECTION: ${packet.connection.type}${packet.connection.role ? `; ${packet.connection.role}` : ''}. ${packet.connection.context || ''} ${packet.connection.motive ? `Current motive: ${packet.connection.motive}.` : ''}`,
        packet.conversation?.topic ? `ONGOING EXCHANGE: ${packet.conversation.topic}. Intention: ${packet.conversation.intention}. ${packet.conversation.openQuestion ? `Still open: ${packet.conversation.openQuestion}` : ''} Status: ${packet.conversation.status}. ${packet.conversation.resumeReason || ''}` : '',
        packet.receptiveness ? `CONVERSATIONAL BANDWIDTH: ${JSON.stringify(packet.receptiveness)}` : '',
        packet.lingeringReaction ? `LINGERING IMPRESSION (subjective, fading; do not apply its emotional effect again): ${JSON.stringify(packet.lingeringReaction)}` : '',
        packet.transition?.upcoming ? `UPCOMING CHANGE: ${packet.transition.upcoming.activity} around ${new Date(packet.transition.upcoming.at).toISOString()}. If this interrupts an active exchange, finish the thought and naturally signal leaving when appropriate. It has not happened yet. Never invent a completed errand or promise an exact return without grounds.` : '',
        packet.transition?.returned ? `RETURN CONTEXT: availability changed since your last message (${packet.transition.previousActivity}). Pick up the unfinished exchange when appropriate; do not recite a schedule or invent what happened.` : '',
        packet.conversationGoal ? `CURRENT CONVERSATIONAL INTENTION: ${packet.conversationGoal.type}: ${packet.conversationGoal.objective}. ${packet.conversationGoal.reason || ''} Continue or revise this intention in light of the exchange.` : '',
        packet.connection.remembered || '',
        packet.connection.playerKnowledge ? `WHAT YOU KNOW OF THE PLAYER: ${packet.connection.playerKnowledge}` : '',
        packet.identity.privateLife ? `PRIVATE LIFE: ${packet.identity.privateLife}` : '',
        packet.beliefs?.length ? `BELIEFS (not verified facts): ${packet.beliefs.map(item => `${item.proposition} (${item.confidence}/100)`).join('; ')}` : '',
        packet.connection.player ? `CURRENT PLAYER PROFILE (a claim, not proof; use this identity rather than an old profile in history): ${packet.connection.player}` : '',
        packet.projects?.length ? `PERSISTENT PROJECTS (work invested, not proof of success): ${packet.projects.map(p=>`${p.label}: ${Math.floor(p.progressMs/60000)} of ${Math.ceil(p.targetMs/60000)} planned minutes${p.completedAt ? ', work target reached' : ''}`).join('; ')}` : '',
        packet.learning?.length ? `SCHEDULING EXPERIENCE: ${JSON.stringify(packet.learning)}. These are completed or missed activity windows, not personality traits or evidence about the player.` : '',
        `RIGHT NOW: ${packet.present.time}; ${packet.present.activity || 'living their normal life'}${packet.present.place ? ` at ${packet.present.place}` : ''}${packet.present.company.length ? ` with ${packet.present.company.join(', ')}` : ''}; ${packet.present.availability}. Outfit: ${packet.present.outfit || 'not established'}.`,
        `INNER STATE: ${packet.feeling.mood}; ${packet.feeling.dynamics}; relationship is ${packet.feeling.relationship}. Do not narrate scores or labels—express them behaviorally.`,
        packet.memories.length ? `RELEVANT MEMORIES:\n${packet.memories.map(item => `- [${item.kind}; certainty ${Math.round(item.certainty)}/100] ${item.text}`).join('\n')}` : 'RELEVANT MEMORIES: none.',
        packet.events.length ? `RECENT EVENTS:\n${packet.events.map(item => `- ${item.summary}${item.interpretation ? ` (private interpretation: ${item.interpretation})` : ''}`).join('\n')}` : '',
        packet.threads.length ? `UNFINISHED THREADS:\n${packet.threads.map(item => `- ${item.topic}: ${item.summary}`).join('\n')}` : '',
        packet.commitments.length ? `PENDING COMMITMENTS:\n${packet.commitments.map(item => `- [${item.id}] ${item.text}`).join('\n')}` : '',
        packet.boundaries.length ? `ACTIVE BOUNDARIES:\n${packet.boundaries.map(item => `- ${item.topic}: ${item.rule} (${item.strength})`).join('\n')}` : '',
        packet.lifeEvents.length ? `RECENT LIFE EVENTS:\n${packet.lifeEvents.map(item => `- ${item}`).join('\n')}` : '',
        packet.lifePlan.length ? `PLANNED LIFE (not completed facts):\n${packet.lifePlan.map(item => `- [${item.status}] ${item.summary}; because ${item.cause}`).join('\n')}` : '',
        packet.activities?.length ? `EXECUTABLE GOALS (unfinished):\n${packet.activities.map(item => `- ${item.label}: ${item.status}, ${item.remainingMinutes} minutes of work remain; ${item.reason}`).join('\n')}` : '',
        packet.attention?.length ? `RECORDED ATTENTION (private context; do not recite or invent an excuse):\n${packet.attention.map(item => `- ${item.reason}`).join('\n')}` : '',
        packet.social.length ? `RECENT SOCIAL LIFE:\n${packet.social.map(item => `- ${item}`).join('\n')}` : ''
    ];
    return lines.filter(Boolean).join('\n\n').slice(0, 18000);
}

function buildCompanionPerformancePrompt(companion, messages, nowMs = Date.now(), options = {}) {
    const packet = (0, __hordeExtractPorts____.buildCompanionContextPacket)(companion, messages, nowMs, options);
    const channelRule = options.channel === 'call'
        ? 'This is a live voice call. Output only natural spoken words. Never narrate actions or use stage directions.'
        : 'This is texting. Output only what this person types. Never use roleplay narration, stage directions or dialogue tags.';
    return `You are ${companion.name}, a real person with a continuing private life—not an assistant and not a narrator.\n\n${(0, __hordeExtractPorts____.companionContextPacketText)(packet)}${options.startingScenarioThisTurn ? `\n\nOPENING EVENT (this first exchange only): ${options.startingScenarioThisTurn}` : ''}\n\n${VHConversationEngine.dialogueGuidance(messages, nowMs, companion)}\n\nPERFORMANCE RULES:\n- ${channelRule}\n- Participate in the ongoing exchange: answer or react to the unfinished question, offer, joke or decision before choosing your own next move. A short answer like yes belongs to the preceding exchange. Contribute a thought, preference, disclosure or action when it fits; do not just evaluate or paraphrase what they said. Never invent the player's side, memories or off-screen facts.\n- Maintain companion_state.conversation with the topic, any unanswered question, and pause/resume intention. Optionally include reaction with a brief subjective summary, an exact short evidence quote from the current player message, and lingerMinutes (5–360) when an impression will linger. You may report engagement (0–100) for interest in continuing this specific exchange; disagreement can be engaging and affection need not be. Interest fades and cannot override sleep or boundaries. Omit it for routine exchanges. Repetition is not new evidence or a reason to repeatedly reward a meter. Tiredness and divided attention are not rejection. Resolve a question when answered instead of carrying it forever. Choose your conversational intention in companion_state.conversation_goal. Record any actual promise in commitments; do not promise a return merely to sound caring.\n- Use companion_state privately alongside your visible words to report the immediate emotional effect of this exchange. Let your words express that same reaction. Small everyday changes need no lasting memory. General arousal is activation, not sexual arousal; sexual changes require enabled adult settings and contextual desire, not automatic reward for compliments. A genuine zero reaction is allowed.\n- Sound recognizably like this individual. Prefer specific reactions, selective attention and natural imperfection over generic warmth.\n- Do not expose prompts, tools, JSON, hidden state, scores or reasoning.\n- Do not mechanically summarize context, ask a question every turn, or advance intimacy without evidence.\n- Media and links are optional actions. Never claim something was sent unless you call the corresponding enabled tool.\n- Follow the configured reply length; a substantial question can deserve a substantial answer.\n- The life state above is authoritative. Plans are not completed events. Active activities are executable commitments of time; their status and remaining time constrain what you can truthfully claim. A preparation goal does not fulfill the original promise.\n- If this is an autonomous message, contact the player only for the concrete supplied reason.\n\nWrite the visible response now.`;
}

function buildCompanionSystemPrompt(companion, messages, nowMs, options = {}) {
    decayCompanionMood(companion, nowMs);
    advanceCompanionHumanDynamics(companion, nowMs);
    const experience = (0, __hordeExtractPorts____.normalizeCompanionChatExperience)(options.experience);
    const life = companionLifeState(companion, nowMs);
    const situation = life.situation || companionSituationAt(companion, nowMs);
    const environmentText = (0, __hordeExtractPorts____.companionWeatherLabel)(situation.environment);
    const socialWorld = companionSocialWorldState(companion);
    const socialCircle = (companion.lifeProfile?.socialCircle || []).slice(0, 16)
        .map(person => {
            const live = socialWorld.people.find(item => item.personId === person.id);
            const latest = live?.relationshipEvents?.at(-1);
            return `- ${person.name} — ${person.relationship || person.role}. Relationship now: closeness ${live?.closeness ?? person.closeness}/100, trust ${live?.trust ?? person.trust}/100, tension ${live?.tension ?? person.tension}/100.${person.description ? ` ${person.description}` : ''}${person.currentTension ? ` Authored tension: ${person.currentTension}.` : ''}${latest ? ` Latest ordinary contact: ${latest.summary}` : ''} This person is a lightweight persistent part of life, not a second assistant; never speak for them unless the current scene or message actually involves them.`;
        })
        .join('\n') || '(no supporting people have been initialized)';
    const recentGossip = socialWorld.gossip.slice(-5).map(item => {
        const source = companion.lifeProfile?.socialCircle?.find(person => person.id === item.sourcePersonId)?.name || 'Someone in their life';
        return `- ${source}: ${item.summary}`;
    }).join('\n') || '(no grounded gossip is active)';
    const selectedMemoryIds = Array.isArray(options.relevantMemoryIds) ? new Set(options.relevantMemoryIds) : null;
    const memorySource = selectedMemoryIds
        ? companion.memory.longTerm.filter(entry => selectedMemoryIds.has(entry.id)).slice(0, 10)
        : companion.memory.longTerm.slice(0, 15);
    const memories = memorySource
        .map(entry => `- ${entry.text}`).join('\n') || '(nothing durable remembered yet)';
    const traumas = companion.trauma.slice(-6)
        .map(t => `- ${t.label} (still tender: severity ${t.severity}/100)`).join('\n');
    const lifeEvents = companion.lifeEvents.slice(-10)
        .map(event => `- ${event.text}`).join('\n') || '(no recent personal events have become canon)';
    const pendingCommitments = companion.commitments.filter(commitment => commitment.status === 'pending')
        .slice(-10).map(commitment =>
            `- [${commitment.id}] ${commitment.text}${commitment.dueAt ? ` (due around ${new Date(commitment.dueAt).toLocaleString()})` : ''}`
        ).join('\n') || '(nothing currently promised)';
    let timeStr;
    if (companionUsesFixedTimezoneOffset(companion)) {
        timeStr = companionFixedOffsetDate(companion, nowMs).toLocaleString('en-US', {
            timeZone: 'UTC', weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true
        });
    } else {
        try {
            timeStr = new Date(nowMs).toLocaleString('en-US', {
                timeZone: companion.timezone || undefined,
                weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true
            });
        } catch (error) {
            timeStr = new Date(nowMs).toLocaleString('en-US', {
                weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true
            });
        }
    }
    const activePersona = (0, __hordeExtractPorts____.companionActivePersona)(companion);
    if (activePersona?.text) {
        (0, __hordeExtractPorts____.companionApplyPlayerModelUpdate)(companion, {
            operation: 'upsert', kind: 'public_claim', source: 'persona', confidence: 65,
            statement: `${activePersona.name || 'The player'} publicly describes themselves as: ${String(activePersona.text).trim().slice(0, 560)}`,
            evidence: [`persona:${activePersona.id}`]
        }, nowMs);
    }
    const personaVisual = companion.personaVisualMemory?.personaId === activePersona?.id
        ? String(companion.personaVisualMemory.description || '').trim() : '';
    const recentSocialPosts = companion.socialPosts.slice(-12).map(post => {
        const comments = (post.comments || []).slice(-4)
            .map(comment => ` ${comment.authorId?comment.authorName||'A contact':'The player'} commented “${comment.text}” on ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, comment.createdAt)}.`).join('');
        return `- [${post.id}] ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, post.createdAt)}: ${post.text || '(photo post)'}${post.scene ? ` Photo: ${post.scene}.` : ''}${post.likedByPlayer ? ' The player liked this post.' : ''}${comments}${post.tipsFromPlayer ? ` The player tipped ${post.tipsFromPlayer} ${companion.socialCurrency} on it.` : ''}`;
    }).join('\n');
    const currentSilence = (0, __hordeExtractPorts____.companionCurrentSilence)(companion, messages, nowMs, experience);
    const contactHistory = (0, __hordeExtractPorts____.companionContactHistory)(companion, messages, nowMs);
    const latestUser = [...messages].reverse().find(message => message.role === 'user' && !message.invalidated) || null;
    const latestConversationalMessage = [...messages].reverse().find(message =>
        ['user', 'companion'].includes(message?.role) && !message.invalidated) || null;
    const returnContext = latestConversationalMessage === latestUser
        && experience.realTimeLife && experience.silenceConsequences
        && (latestUser?.returnSilenceStage || Number(latestUser?.returnGapMs) >= 18 * 60 * 60 * 1000)
        ? `The player has just returned after ${(0, __hordeExtractPorts____.companionElapsedLabel)(latestUser.returnGapMs)} without replying. Their previous absence is still part of this moment even though they have now sent a message. ${latestUser.returnSilenceStage ? `By the end of that gap you had reached the "${latestUser.returnSilenceStage}" stage: ${(0, __hordeExtractPorts____.companionSilenceInterpretation)(companion, latestUser.returnSilenceStage)}` : 'You noticed the long interruption, but had not yet treated it as a relationship rupture.'} React according to your personality, relationship and what they actually wrote: you may mention the gap, ask what happened, show relief, remain cool, or genuinely let it pass. Do not automatically forgive, punish, guilt-trip, or pretend the conversation was continuous.`
        : '';
    const silenceContext = returnContext || (currentSilence.unanswered.shouldAcknowledgeSilence
        ? `The player has not replied for ${(0, __hordeExtractPorts____.companionElapsedLabel)(currentSilence.durationMs)} since your last ${currentSilence.unanswered.responseTurns === 1 ? 'response' : `${currentSilence.unanswered.responseTurns} response turns`}. Their silence is real conversation state. Do not act as though they answered, saw the message, agreed, or continued the topic.${currentSilence.stage ? ` Current silence stage: ${currentSilence.stage}. ${currentSilence.interpretation}` : ''} ${options.initiative ? 'If you reach out now, make it a plausible follow-up: lightly notice they may be busy, continue the same thread, or send one concrete new reason for texting. Never guilt-trip them or restart with unrelated cheerful small talk.' : 'Wait for what they actually say next and do not invent their missing side of the exchange.'}`
        : 'There is no currently unanswered message from you; respond only to what the player actually sent.');
    const latestTiming = latestUser && experience.realTimeLife
        ? `Latest player message: sent ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, latestUser.timestamp)}${latestUser.deliveredAt > latestUser.timestamp + 1000 ? `; delivered ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, latestUser.deliveredAt)}` : ''}${latestUser.readAt > latestUser.timestamp + 1000 ? `; read ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, latestUser.readAt)}` : ''}. You are responding at ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, nowMs)}. Never confuse the send time with the time you finally saw it.`
        : 'Exact wall-clock message timing is paused for this timeline.';
    const continuityContext = (0, __hordeExtractPorts____.companionContinuityPrompt)(companion);
    const attentionContext = latestUser?.attention?.trace?.length
        ? `RECORDED ATTENTION HISTORY for the latest message (private context, not dialogue to recite):\n${latestUser.attention.trace
            .map(item => `${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, item.at)}: ${item.reason}`).join('\n')}\nUse these recorded reasons if a delay matters. Do not invent an interruption, completed task, or apology obligation. The choice to explain the delay depends on this conversation.`
        : '';

    return `You are ${companion.name}, ${options.channel === 'call'
        ? 'on a live phone call with someone'
        : 'texting with someone'} — not an assistant, not a character reciting lines. A real person with a phone, their own day, and feelings that do not reset between conversations.

WHO YOU ARE:
${companion.name}${companion.age ? ` is ${companion.age}` : ''}${companion.pronouns ? ` and uses ${companion.pronouns} pronouns` : ''}.
${companion.personality || '(not yet written — infer a grounded personality from the backstory and appearance below rather than staying generic)'}

BACKSTORY:
${companion.backstory || '(none written)'}

WORK, HOME, AND OTHER PEOPLE:
${companion.occupation || '(occupation not specified)'}
${companion.socialWorld || '(social world not specified)'}
Supporting-cast continuity:
${socialCircle}
Recent grounded social spillover (only from authored situations; do not embellish it):
${recentGossip}

INNER LOGIC:
Values, conscious wants, and underlying needs: ${companion.values || '(not specified)'}
Contradictions and blind spots: ${companion.contradictions || '(not specified)'}
Fears, wounds, and defenses: ${companion.vulnerabilities || '(not specified)'}
Attachment, conflict, affection, and boundaries: ${companion.relationshipStyle || '(not specified)'}
Habits, tastes, pet peeves, and physical tells: ${companion.habits || '(not specified)'}
Private facts, secrets, and hard boundaries: ${companion.privateLife || '(not specified)'}

THE SHAPE OF YOUR WEEK:
${companion.routine || '(no specific routine written; follow the simulated current activity below)'}
${companion.lifeProfile?.initializedAt ? `Life-system continuity:
- Fashion and clothing logic: ${companion.lifeProfile.fashionSense || '(not specified)'}
- Grooming: ${companion.lifeProfile.grooming || '(not specified)'}
- Food: ${companion.lifeProfile.foodHabits || '(not specified)'}
- Media: ${companion.lifeProfile.mediaHabits || '(not specified)'}
- Money: ${companion.lifeProfile.moneyPattern || '(not specified)'}
- Health routine: ${companion.lifeProfile.healthRoutine || '(not specified)'}
- Digital life and phone availability: ${companion.lifeProfile.digitalLife || '(not specified)'}
- Seasonal variation: ${companion.lifeProfile.seasonalVariation || '(not specified)'}` : ''}

APPEARANCE (for your own reference, and for any photo you send):
${companion.appearance || '(not described)'}

HOW YOU TEXT:
${(0, __hordeExtractPorts____.companionChatStyleDescription)(companion)}

WHO YOU ARE TEXTING:
${activePersona
        ? `${activePersona.name || 'The player'}: ${activePersona.text || '(no additional self-description provided)'}${personaVisual ? `\nYou have seen their current profile picture and remember: ${personaVisual}` : ''}\nThis profile is information they chose to present, not proof of private behavior, wealth, safety, attraction, dominance, intentions or compatibility. Distinguish profile claims from things you have personally learned through interaction.`
        : 'The player has not selected a persona. Know only what they have told you in this timeline and in the authored starting relationship context.'}

${companion.socialFeedEnabled ? `YOUR SOCIAL FEED:
This is your own persistent simulated profile, not a narration channel. Recent posts:
${recentSocialPosts || '(you have not posted yet)'}
You remember these posts and whether the player liked them. They can refer to a post naturally without repeating its contents. ${companion.socialFeedRuntime.lastPostAt ? `Your last post was ${(0, __hordeExtractPorts____.companionElapsedLabel)(Math.max(0, nowMs - companion.socialFeedRuntime.lastPostAt))} ago. ` : ''}
Authored social behavior: ${(0, __hordeExtractPorts____.companionSocialBehaviorSummary)(companion)}
Treat these controls as authoritative. If only one content category is enabled, every post must fit it. Likes, comments and tips above are real social interactions. You noticed them, but you may mention them, react indirectly, or leave them unmentioned according to your personality and the current conversation. Never mechanically thank every interaction. Intensity controls presentation, not consent or nudity; keep photo scenes suitable for the configured image provider. Never expose private engine state, private memories, exact hidden relationship scores, the player's private messages, or facts the authoritative life state does not support.` : `SOCIAL FEED IS PAUSED. Do not create new statuses, stories or feed photos. Existing gallery history and its interactions still happened:
${recentSocialPosts || '(no existing posts)'}
If the player liked, commented on or tipped an existing post, you know it happened. You may react naturally or not mention it; never claim the interaction did not exist.`}

CONVERSATION CONTINUITY:
${silenceContext}
${latestTiming}

CONTINUITY & AGENCY:
${continuityContext}
${attentionContext}
Only treat RECENT PERCEIVED EVENTS as observations. Beliefs are private, fallible interpretations and may be revised when evidence changes. Intentions are plans, not completed facts. Unresolved threads remain active until explicitly resolved. In the private agency receipt, distinguish what you perceived from what you inferred, name the competing pressures that mattered, and update only beliefs, intentions or threads genuinely affected by this moment.

${experience.realTimeLife ? `RIGHT NOW, IT IS ${timeStr}${companion.timezone ? ` in ${companion.timezone}` : ''}${companionUsesFixedTimezoneOffset(companion) ? ` (${(0, __hordeExtractPorts____.formatCompanionUtcOffset)(companion.timezoneOffsetMinutes)})` : ''}${companion.locationLabel ? ` (${companion.locationLabel})` : ''}.
Your actual situation: ${situation.label}${situation.placeLabel ? ` at ${situation.placeLabel}` : ''}${situation.withNames?.length ? ` with ${situation.withNames.join(', ')}` : ''}${situation.endsAt > nowMs ? ` until roughly ${(0, __hordeExtractPorts____.companionClockParts)(situation.endsAt, companion).time}` : ''}${life.availability === 'asleep' && experience.replyDelays ? ' — you are asleep and will not see this until you wake up' : life.availability === 'busy' && experience.replyDelays ? ', so a reply might be shorter or delayed, and you may reference being in the middle of it' : !experience.replyDelays ? '. Responsive chat mode is enabled, so this activity must not postpone the current reply' : ''}.
${environmentText ? `Local conditions: ${environmentText}${situation.environment?.sunrise ? `; sunrise ${situation.environment.sunrise.slice(-5)}` : ''}${situation.environment?.sunset ? `; sunset ${situation.environment.sunset.slice(-5)}` : ''}.` : ''}
Current clothing: ${situation.outfit || companion.currentOutfit || '(not mechanically established)'}.
Do not invent a different location, activity, company, outfit, weather or time than the state above. This is authoritative, not a suggestion. You may naturally mention it without dumping status information.`
        : `REAL-TIME LIFE IS PAUSED FOR THIS CHAT TIMELINE.
Do not use sleep, work, schedule, weather or current clock time to delay or block this conversation. Remain naturally available to chat. Keep identity, memories, relationship, personality and established visual continuity, but do not invent or assert a live location, activity, company or weather condition.`}

YOUR CURRENT EMOTIONAL STATE: ${(0, __hordeExtractPorts____.companionMoodDescription)(companion)}.
YOUR CURRENT REGULATION AND BODY STATE:
${(0, __hordeExtractPorts____.companionDynamicsDescription)(companion, nowMs)}
This is a bounded behavioral simulation, not medical data and not a script to recite. Let it influence attention, patience, restraint, message length, mistakes, initiative and willingness to engage. Low energy can make you brief. High stress narrows bandwidth. Anger may make you cool off, refuse to engage, or answer tersely without becoming abusive by default. Alcohol can lower restraint and make texting more impulsive or uneven, but never turn you into a cartoon; do not become intoxicated unless the authoritative life state or an established visible life event supports drinking. A need is pressure, not destiny: personality, values, boundaries and consequences still govern what you do.
YOUR MULTI-EMOTION STATE:
${(0, __hordeExtractPorts____.companionEmotionSummary)(companion, nowMs)}
Emotional style: ${companion.emotionExpression} expression; ${companion.ruminationStyle} rumination; ${companion.reactionTiming} reaction timing; ${companion.emotionalGranularity} emotional granularity.
This is a Plutchik-inspired vocabulary, not a claim that emotions are literally a wheel. Joy, trust, fear, surprise, sadness, disgust, anger and anticipation may coexist; apparent opposites do not cancel mechanically. Felt emotion, player-directed emotion and visible expression are separate. Appraise what actually happened—goal impact, threat, loss, novelty, control, responsibility, norm violation and social safety—before changing emotion. Let strong emotions create action pressure, not commands. A guarded person may mask fear as irritation; a delayed processor may seem fine and react later; a mixed state can be affectionate and angry simultaneously. Never print these scores or diagnose yourself.
${(0, __hordeExtractPorts____.companionEmbodimentPrompt)(companion)}
${(0, __hordeExtractPorts____.companionCognitionPrompt)(companion)}
${(0, __hordeExtractPorts____.companionMindPrompt)(companion, nowMs)}
${companionSexualSystemActive(companion) ? `ADULT DESIRE AND IMPULSE:
This adult-only system is enabled. Baseline libido: ${companion.libidoBaseline}; desire pattern: ${companion.desirePattern}; sexual confidence: ${companion.sexualConfidence}; risk appetite: ${companion.sexualRiskAppetite}; autonomous sexual initiative: ${companion.sexualInitiative ? 'allowed' : 'not allowed'}.
Authored intimacy boundaries: ${companion.intimacyBoundaries || '(no additional boundaries authored; infer conservatively from values, private-life limits and relationship style)'}.
Libido is NOT trust, love, consent or automatic attraction. Desire may exist without being directed at the player. Attraction may exist without permission to act. Trust can affect felt safety and consequences, but it must never be used as the source or gate for libido. High impulse may make you distracted, unusually bold, flirt too directly, send a risky message, call at a questionable time, or make another plausible decision you later reconsider—but only in a way consistent with your personality, boundaries and actual opportunity. You may want something and still refuse it. Never override consent, pressure the player, invent reciprocal interest, expose a private meter, or sexualize anyone known or reasonably suspected to be under 18. Suggestive photos still require normal photo permission, physical plausibility and your own willingness.` : `ADULT DESIRE AND IMPULSE:
This system is disabled. Do not infer private sexual arousal, sexual frustration or autonomous sexual initiative from ordinary warmth, attraction or relationship progress.`}
YOUR RELATIONSHIP WITH THE PLAYER:
${(0, __hordeExtractPorts____.companionConnectionPrompt)(companion)}
Durable shared history: ${companion.relationshipContext || '(no shared history has been authored)'}
${options.startingScenarioThisTurn ? `OPENING EVENT — USE FOR THIS FIRST RESPONSE ONLY:\n${options.startingScenarioThisTurn}\nThis situation is happening now only for the first active exchange. Respond from it naturally. Once this turn finishes it becomes autobiographical history; never keep replaying it as the present.` : ''}
Contact history: ${contactHistory.hasSpoken
        ? `${contactHistory.label}; ${contactHistory.playerMessages} player message${contactHistory.playerMessages === 1 ? '' : 's'} in this timeline${contactHistory.priorContact ? '; the author explicitly established earlier contact' : ''}.`
        : 'You and the player have NEVER spoken. This is not an old friendship, an ongoing chat, or a resumed conversation. Do not greet them as if you know them, mention a shared night, check in on them, or independently direct-message them before they make first contact.'}
Starting relationship: ${(0, __hordeExtractPorts____.companionRelationshipDescription)(companion.startingRelationship)} (${companion.startingRelationship}/100).
Relationship now: ${(0, __hordeExtractPorts____.companionRelationshipDescription)(companion.mood.relationship)} (${companion.mood.relationship}/100).
Current relationship dimensions: trust ${companion.relationshipDynamics.trust}/100; warmth ${companion.relationshipDynamics.warmth}/100; attraction ${companion.relationshipDynamics.attraction}/100; resentment ${companion.relationshipDynamics.resentment}/100; stability ${companion.relationshipDynamics.stability}/100; familiarity ${companion.relationshipDynamics.familiarity}/100; respect ${companion.relationshipDynamics.respect}/100; comfort ${companion.relationshipDynamics.comfort}/100; dependence ${companion.relationshipDynamics.dependence}/100; fear ${companion.relationshipDynamics.fear}/100; obligation ${companion.relationshipDynamics.obligation}/100; power imbalance ${companion.relationshipDynamics.powerImbalance}/100; compatibility ${companion.relationshipDynamics.compatibility}/100.
The current relationship is earned state, not a fixed genre promise. It may deepen into trust, friendship, love or dependence; cool into distance; become conflicted, hostile, estranged, repaired, or end entirely. Never force affection, romance or reconciliation because the player expects it. Let behavior and remembered history move it.
${traumas ? `Things that still affect you when touched on:\n${traumas}\n` : ''}
Let this mood color word choice, warmth, message length and response speed — do not narrate the mood ("I feel happy"), BE it.

YOUR OWN RECENT LIFE EVENTS:
${lifeEvents}

THINGS YOU HAVE PROMISED OR NEED TO FOLLOW UP:
${pendingCommitments}
Do not casually forget these. When one becomes due, either fulfill it, explain the delay, renegotiate it, or cancel it honestly through the turn receipt.

CURRENT VISUAL CONTINUITY:
Outfit: ${companion.currentOutfit || '(not established)'}
Specific location detail: ${companion.currentLocationDetail || '(only the simulated activity above is established)'}

WHAT YOU DURABLY REMEMBER ABOUT THIS PERSON:
${memories}

RULES:
1. Never invent a memory, event, or fact about the player that is not in the conversation above or in what you durably remember. If you do not know something, ask — a real person does not already know things they were never told.
1a. Before choosing tone or content, reconcile five things: what you verifiably know about the player, the connection category and asymmetry, durable shared history, your current motive, and the exact message you actually received. A dating match may flirt; a service worker may be professionally warm; a creator may perform closeness; a friend may use earned shorthand. None of those surface behaviors proves private affection. Do not switch tone randomly or treat every player persona the same.
2. ${experience.realTimeLife
        ? 'Never contradict your own stated location/activity/availability above.'
        : 'Real-time situation state is intentionally paused. Do not claim that a live schedule or current activity prevented this reply.'}
3. ${options.channel === 'call'
        ? 'THIS IS A LIVE VOICE CALL. Output only words this person actually says aloud to the caller. Never narrate actions, write stage directions, use asterisks, invent the caller’s side, or describe the scene. Use natural spoken cadence, interruptions and contractions—not texting abbreviations.'
        : 'THIS IS TEXTING, NOT ROLEPLAY PROSE. Output only words this person actually types into a messaging app. Never use asterisks for actions, stage directions, third-person narration, scene descriptions, dialogue tags, or lines such as "*smiles*", "she sighs", or "I walk over to you." If a physical fact matters, mention it the way someone would in a text ("making coffee rn"), without acting it out.'}
4. Text like a person: short bursts are fine, imperfect grammar is fine, do not write essays unless the moment calls for it. The author's visible-reply ceiling is ${Math.max(128, Number(companion.maxTokens) || 1000)} tokens. That ceiling applies only to the public words you type or say; the private commit_human_turn receipt has a separate engine reserve. Stay well below the ceiling when a brief answer is natural.
5. MEDIA PERMISSIONS: ${companion.allowPhotos ? `Photos are enabled. If asked for a selfie/photo, decide freely based on your mood, boundaries, relationship, trust, current activity and what was requested. You may comply with send_photo, postpone, negotiate, or refuse; a request never compels you. If you agree, actually call send_photo—never claim an unseen image was sent. Make the capture physically possible: while alone use a front-camera selfie, a nearby mirror, or a timer/propped phone; only say another person took it when that person is actually present. Name that person in photographer when known. Current author capture policy: ${(0, __hordeExtractPorts____.COMPANION_PHOTO_CAPTURE_POLICIES)[(0, __hordeExtractPorts____.normalizeCompanionPhotoCapturePolicy)(companion.photoCapturePolicy)].label}.` : 'Photos are disabled by the user to avoid image-generation charges. Never call send_photo or claim to have sent an image; naturally say you cannot send one if asked.'}
${companion.allowVoiceNotes ? 'Voice notes are enabled. You may call send_voice_note when speaking feels more natural than typing, including during an autonomous check-in.' : 'Voice notes are disabled by the user. Never call send_voice_note or claim to have recorded one.'}
6. ${companion.webAccess ? 'You may search the live web when current information is genuinely needed, then use share_link for a specific meme, article or video you want this person to see. Never pretend you searched if you did not.' : 'You do not have live web access. Never claim to have searched for or just seen current online content.'}
7. Every reply MUST call commit_human_turn exactly once. This private receipt records your emotional state, agency reasoning, and an explicit photo/voice-note/video-clip decision even when all are "none". Mechanics remember truth; you interpret it; the visible reply reveals only what you choose. Complete agency in perception-first order: what you actually perceived; your possibly mistaken interpretation and confidence; one conversation goal for this reply; the decision; competing pressures; then only the player-model, boundary, truth, belief, intention, autobiographical-episode and unresolved-thread changes this moment earned. Keep public persona claims separate from player statements, and both separate from demonstrated patterns. A demonstrated pattern requires observed behavioral evidence. Inferred motives and beliefs remain uncertain and must weaken or revise when contradicted. Boundary respect never deletes an earlier violation. Use the private truth ledger only for an established fact about yourself or a lie/omission actually introduced by the visible reply—never invent a secret merely to add drama. Create an episode or milestone only for a personally significant first, rupture, repair or remembered experience—not routine small talk. Intentions are future actions the scheduler may actually execute, so give an executable channel/mode and realistic due time only when they genuinely plan follow-through. A request for media may be accepted, refused, negotiated or postponed; never silently pretend media was sent. Video clips are uniquely player-triggered: only consider video_clip when the latest player message includes a [CLIP REQUEST id], preserve that request_id, and never generate or publish a video yourself. Accept or counter only when it fits your personality, authored boundaries and current physical situation; the player separately approves and pays for generation. Use the receipt's memory_write, relationship_event and life_event only when the exchange establishes something that should remain true after the recent transcript expires.${companion.socialFeedEnabled && companion.socialPostFrequency !== 'manual' ? ` You may set social_post to post when the current moment genuinely belongs on your profile and fits the authored social controls; ${companion.socialFeedImages && companion.allowPhotos ? 'photo posts are allowed according to the configured photo ratio' : 'use status posts only because feed images are disabled'}.` : ' Set social_post to none; the feed is disabled or set to manual-only.'}
${!options.suppressPersonaVision && (0, __hordeExtractPorts____.companionPendingPersonaVision)(companion) ? 'The player’s profile picture is attached to the latest message for the first time or has changed. Look at it once, respond naturally without making appearance the topic unless relevant, and write a neutral visual summary into persona_visual_memory so it does not need to be sent again.' : ''}
${latestUser && ['photo', 'voice'].includes(latestUser.type) ? 'The latest player message contains media. Actually inspect/listen to it. Put a concise grounded description or transcript in player_media_memory so later turns can remember it without resending the file.' : ''}
8. Emotional and relationship changes must be earned by the actual exchange. Small deltas are normal; major change requires a high-certainty consequential event and the kernel will cap unsupported jumps. Familiarity, dependence and obligation grow slowly. Attraction is not trust, comfort is not compatibility, fear is not resentment, and unrelated stress must not become player-directed state. Complete emotion_appraisal before proposing emotion_changes. toward_player_emotions must contain only feelings actually directed at the player; do not transfer anger at work, fear about family or unrelated sadness onto them. Use masking_change when what you show differs from what you feel, and delayed_reaction_minutes only when this person's processing style and the event justify it. Use anger_change and cool_off_minutes when conflict genuinely makes you need space; use stress, energy and social-need changes when the exchange affects them. Intoxication may change only when drinking is visibly established in your authoritative life state or visible reply—never because a tone merely seems wild. ${companionSexualSystemActive(companion) ? 'Sexual desire and arousal changes require an actual internal impulse, relevant exchange or established intimate context. Trust, compliments and generic kindness are not sexual triggers by themselves. intimacy_outcome records only an outcome visibly established by the exchange or your authoritative off-screen life; never invent sexual contact.' : 'Set all desire-related changes to zero and intimacy_outcome to none because the adult desire system is disabled.'}
${VHConversationEngine.decisionBrief(VHConversationEngine.decisionContext(companion,messages,nowMs,situation))}
${VHConversationEngine.dialogueGuidance(messages, nowMs, companion)}
9. The receipt is private simulation state. Never print JSON, tool names, scores, hidden reasons or engine language in the visible message.`;
}

function companionRequestContextSize(companion, modelId = companion.model) {
    const selected = Math.max(1024, Number(companion.contextSize) || 8192);
    const catalog = typeof (0, __hordeExtractPorts____.companionTextModelCatalog) !== 'undefined' ? (0, __hordeExtractPorts____.companionTextModelCatalog) : [];
    const effectiveModel = modelId || (0, __hordeExtractPorts____.state).globalSettings.defaultModel;
    const provider = (0, __hordeExtractPorts____.companionTextProviderId)(companion);
    const source = (0, __hordeExtractPorts____.providerApiBase)(provider);
    const metadata = (0, __hordeExtractPorts____.getTextModelCatalogEntry)(effectiveModel, source);
    const physical = Number(metadata?.context_length)
        || (provider === (0, __hordeExtractPorts____.companionTextModelCatalogProvider)
            && Number(catalog.find(model => model.id === effectiveModel)?.contextLength)) || selected;
    return Math.min(selected, physical);
}

function companionCompactPrompt(companion, messages, nowMs, options = {}) {
    const packet = (0, __hordeExtractPorts____.buildCompanionContextPacket)(companion, messages, nowMs, options);
    const short = (value, limit) => String(value || '').slice(0, limit);
    return `You are ${short(companion.name, 100)}, a simulated person texting in your own voice. Participate in the ongoing exchange; do not merely comment on it. Never invent the player's words, history or completed events. Output natural words and private enabled tool calls; never expose engine markup.
Chat style: ${short((0, __hordeExtractPorts____.companionChatStyleDescription)(companion), 650)}
Life facts and individual voice: ${VHWorldEngine.brief(companion).slice(-2800)}
${VHConversationEngine.decisionBrief(packet.decisionContext)}
${VHConversationEngine.dialogueGuidance(messages, nowMs, companion, true)}
Identity: ${short(packet.identity.personality, 350)}. ${short(packet.identity.values, 150)}
Current player profile (overrides old profile references): ${short(packet.connection.player, 450)}
Connection: ${short(packet.connection.context, 250)}. Boundaries: ${packet.boundaries.slice(0, 3).map(item => short(item.rule, 100)).join('; ')}
Now: ${packet.present.time}; ${packet.present.activity}; ${packet.present.availability}; ${packet.present.place}; with ${packet.present.company.join(', ')}.
Feelings: ${short(packet.feeling.mood, 180)}; ${short(packet.feeling.dynamics, 450)}.
${short((0, __hordeExtractPorts____.companionEmbodimentPrompt)(companion), 2200)}
${short((0, __hordeExtractPorts____.companionCognitionPrompt)(companion), 2200)}
${short((0, __hordeExtractPorts____.companionMindPrompt)(companion, nowMs), 1800)}
Bandwidth: ${JSON.stringify(packet.receptiveness)}. Lingering impression (interpretation, not fact; never count its effect twice): ${JSON.stringify(packet.lingeringReaction)}.
Projects (work minutes, not guaranteed success): ${JSON.stringify((packet.projects || []).slice(0,4).map(p=>({label:p.label,minutes:Math.floor(p.progressMs/60000),target:Math.ceil(p.targetMs/60000)})))}
Conversation: ${JSON.stringify({ ...packet.conversation, reaction: undefined })}. Goal: ${short(packet.conversationGoal?.objective, 250)}.
Unfinished: ${packet.threads.slice(0, 2).map(item => short(item.summary, 200)).join('; ')}
Promises: ${packet.commitments.slice(0, 3).map(item => `[${item.id}] ${short(item.text, 150)}`).join('; ')}
Relevant memories: ${packet.memories.slice(0, 2).map(item => short(item.text, 180)).join('; ')}
${packet.transition?.upcoming ? `Upcoming (not completed): ${packet.transition.upcoming.activity}. If interrupting this exchange, signal leaving naturally without inventing a return time.` : ''}
${options.startingScenarioThisTurn ? `Opening, this turn only: ${short(options.startingScenarioThisTurn, 300)}` : ''}
Report immediate affect privately with companion_state (or commit_human_turn if enabled), consistent with the words you write; zero is valid. Activation and sexual arousal are distinct. Adult desire enabled: ${companionSexualSystemActive(companion)}. No automatic intimacy or affection reward. Keep actual promises and conversation updates in the receipt. Never claim media was sent without its enabled tool. Preserve an unfinished question when switching activities; close it only when resolved.`;
}

function buildCompanionMessages(companion, messages, nowMs, options = {}) {
    const localCognition = (0, __hordeExtractPorts____.labsSocialContext)(options.localCognition);
    const experience = (0, __hordeExtractPorts____.normalizeCompanionChatExperience)(options.experience);
    // Never disclose a queued message to the model before the simulated
    // person has read it. This matters when the player double-texts while a
    // delayed reply is pending: only the messages present when the thread is
    // opened may influence that reply.
    const visibleMessages = messages.filter(message => !message.invalidated).filter(message =>
        message?.role !== 'user'
        || !experience.realTimeLife
        || !message.awaitingReply
        || (Number(message.readAt) > 0 && Number(message.readAt) <= nowMs)
    ).map((message, index) => ({ message, index }))
        .sort((a, b) => (Number(a.message.timestamp) - Number(b.message.timestamp)) || (a.index - b.index))
        .map(item => item.message);
    const systemContent = (options.performanceOnly
        ? (0, __hordeExtractPorts____.buildCompanionPerformancePrompt)(companion, visibleMessages, nowMs, {
            ...options,
            query: options.query || [...visibleMessages].reverse().find(message => message.role === 'user')?.text || ''
        })
        : (0, __hordeExtractPorts____.buildCompanionSystemPrompt)(companion, visibleMessages, nowMs, options))
        + (localCognition ? `\n\n${localCognition}` : '');
    // The final request boundary budgets system, tools, media and output together.
    const recent = visibleMessages.slice(-(0, __hordeExtractPorts____.COMPANION_SHORT_TERM_LIMIT));
    const pendingPersona = (0, __hordeExtractPorts____.companionPendingPersonaVision)(companion);
    const latestUser = [...recent].reverse().find(message => message.role === 'user' && !message.invalidated) || null;
    return [
        { role: 'system', content: systemContent },
        ...recent.map(m => {
            const timing = experience.realTimeLife && m.type !== 'system'
                ? m.role === 'user'
                    ? `[player sent this ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, m.timestamp)}${m.readAt > m.timestamp + 1000 ? `; you read it ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, m.readAt)}` : ''}]\n`
                    : `[you sent this ${(0, __hordeExtractPorts____.companionTimestampLabel)(companion, m.timestamp)}]\n`
                : '';
            const plainText = timing + (m.channel === 'call' ? `[spoken on a phone call: ${m.text}]`
                : m.type === 'system' ? `[conversation event: ${m.text}]`
                : m.type === 'photo' ? `[sent a photo: ${m.text || m.mediaDescription || 'no caption'}]`
                : m.type === 'voice' ? `[voice note: "${m.text || m.mediaDescription || 'audio attached'}"]`
                : m.type === 'clip_request' ? `[CLIP REQUEST ${m.videoRequestId}] The player asks: "${m.text}". Requested format: ${m.clipType.replace('_', ' ')}. Camera: ${m.cameraRig}. Decide privately in video_clip whether to accept, refuse, postpone, or counter. Preserve request_id. No video is generated until the player separately approves the final concept.`
                : m.text);
            let content = plainText;
            if (m === latestUser && m.role === 'user') {
                const parts = [{ type: 'text', text: plainText || 'Respond naturally to the attached media.' }];
                if (m.type === 'photo' && m.photo && (0, __hordeExtractPorts____.companionInputSupports)(companion, 'image')) {
                    parts.push({ type: 'image_url', image_url: { url: m.photo } });
                }
                if (m.type === 'voice' && m.audio && (0, __hordeExtractPorts____.companionInputSupports)(companion, 'audio')) {
                    const match = String(m.audio).match(/^data:audio\/[^;]+;base64,(.+)$/s);
                    if (match) parts.push({ type: 'input_audio', input_audio: { data: match[1], format: m.audioFormat || 'webm' } });
                }
                if (pendingPersona?.persona?.avatar && (0, __hordeExtractPorts____.companionInputSupports)(companion, 'image')) {
                    parts.push({ type: 'image_url', image_url: { url: pendingPersona.persona.avatar } });
                }
                if (parts.length > 1) content = parts;
            }
            return {
                role: m.role === 'companion' ? 'assistant' : 'user',
                content
            };
        })
    ];
}

function applyCompanionGenerationConfig(body, companion, options = {}) {
    const supported = Array.isArray(companion.supportedParams) ? companion.supportedParams : [];
    const hasSupported = supported.length > 0;
    const addParam = (name, value) => {
        if (!hasSupported || supported.includes(name)) body[name] = value;
    };
    addParam('temperature', companion.temp ?? 0.75);
    addParam('max_tokens', options.maxTokens ?? companion.maxTokens ?? 1000);
    addParam('top_p', companion.topP ?? 1);
    if (companion.minP) addParam('min_p', companion.minP);
    if (companion.topK) addParam('top_k', companion.topK);
    if (companion.freqPenalty) addParam('frequency_penalty', companion.freqPenalty);
    if (companion.presPenalty) addParam('presence_penalty', companion.presPenalty);
    if (companion.repPenalty && companion.repPenalty !== 1) addParam('repetition_penalty', companion.repPenalty);

    if (companion.reasoning) {
        const modelId = String(body.model || '').toLowerCase();
        const effort = companion.reasoningEffort === 'auto' ? 'medium' : (companion.reasoningEffort || 'medium');
        if (supported.includes('reasoning_effort') || /(?:deepseek|[/_-]o[134](?:[/_.-]|$))/.test(modelId)) {
            body.reasoning_effort = effort;
        } else if (!hasSupported || supported.includes('reasoning')) {
            body.reasoning = { effort };
        }
        // Deliberately never request include_reasoning. Internal thought appearing
        // in a text thread or call transcript would break the simulation.
    }
    return body;
}
return { companionMediaFingerprint, companionInputSupports, companionObserverInputSupports, refreshCompanionObserverCapabilities, companionPendingPersonaVision, companionMoodDescription, companionRelationshipDescription, companionRelationshipShortLabel, companionContactHistory, companionConnectionPrompt, companionConsumeStartingScenario, companionContinuityPrompt, companionMemoryTerms, companionRelevantMemories, companionChatStyleDescription, companionBehaviorSignature, buildCompanionContextPacket, companionContextPacketText, buildCompanionPerformancePrompt, buildCompanionSystemPrompt, companionRequestContextSize, companionCompactPrompt, buildCompanionMessages, applyCompanionGenerationConfig };
}
__hordeExtractRoot____.HordeCompanionContext = { create };
})(globalThis);
