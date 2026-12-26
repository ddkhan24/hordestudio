/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___) {
function create(__hordeExtractPorts___) {
function validateCompanionTimelineStoreData(value, label = 'Virtual Human timelines') {
    (0, __hordeExtractPorts___.requirePlainObject)(value, label);
    (0, __hordeExtractPorts___.requireString)(value.activeSessionId, `${label} active timeline`, { optional: true, max: 160 });
    (0, __hordeExtractPorts___.requireArray)(value.sessions, `${label} sessions`, { optional: true, max: 200 });
    (value.sessions || []).forEach((session, sessionIndex) => {
        const sessionLabel = `${label} session ${sessionIndex + 1}`;
        (0, __hordeExtractPorts___.requirePlainObject)(session, sessionLabel);
        (0, __hordeExtractPorts___.requireString)(session.id, `${sessionLabel} id`, { optional: true, max: 160 });
        (0, __hordeExtractPorts___.requireString)(session.name, `${sessionLabel} name`, { optional: true, max: 300 });
        if (session.experience !== undefined) (0, __hordeExtractPorts___.requirePlainObject)(session.experience, `${sessionLabel} immersion settings`);
        if (session.runtime !== undefined) (0, __hordeExtractPorts___.requirePlainObject)(session.runtime, `${sessionLabel} runtime`);
        (0, __hordeExtractPorts___.requireArray)(session.messages, `${sessionLabel} messages`, { optional: true, max: 5000 });
        (session.messages || []).forEach((message, messageIndex) => {
            const messageLabel = `${sessionLabel} message ${messageIndex + 1}`;
            (0, __hordeExtractPorts___.requirePlainObject)(message, messageLabel);
            ['id', 'role', 'type', 'channel', 'text', 'scene', 'generationError'].forEach(key =>
                (0, __hordeExtractPorts___.requireString)(message[key], `${messageLabel} ${key}`, { optional: true, max: key === 'text' ? 100_000 : 10_000 }));
            ['photo', 'audio'].forEach(key =>
                (0, __hordeExtractPorts___.requireString)(message[key], `${messageLabel} ${key}`, { optional: true, max: 30_000_000 }));
        });
    });
    return (0, __hordeExtractPorts___.safeJsonClone)(value);
}

async function saveVirtualHumansState(options = {}) {
    __hordeExtractPorts___.virtualHumanSaveScope = Math.max((0, __hordeExtractPorts___.virtualHumanSaveScope), options.templateOnly ? 1 : 2);
    if ((0, __hordeExtractPorts___.virtualHumanSaveInFlight)) return (0, __hordeExtractPorts___.virtualHumanSaveInFlight);
    __hordeExtractPorts___.virtualHumanSaveInFlight = (async () => {
        do {
            const scope = (0, __hordeExtractPorts___.virtualHumanSaveScope);
            __hordeExtractPorts___.virtualHumanSaveScope = 0;
            try {
                // Avoid making a second large clone while an older full snapshot is
                // still committing. IndexedDB revision checks remain authoritative.
                if ((0, __hordeExtractPorts___.saveStateInFlight)) await (0, __hordeExtractPorts___.saveStateInFlight);
                if (scope > 1) ((0, __hordeExtractPorts___.state).companions || []).forEach(companion => (0, __hordeExtractPorts___.persistCompanionRuntime)(companion));
                const records = {
                    companions: (0, __hordeExtractPorts___.state).companions,
                    activeCompanionId: (0, __hordeExtractPorts___.state).activeCompanionId
                };
                if (scope > 1) {
                    records.companionThreads = (0, __hordeExtractPorts___.state).companionThreads;
                    records.companionTimelines = (0, __hordeExtractPorts___.state).companionTimelines;
                }
                await (0, __hordeExtractPorts___.HordeDB).setMultiple(records, { managedRetry: true });
            } catch (error) {
                __hordeExtractPorts___.virtualHumanSaveScope = Math.max((0, __hordeExtractPorts___.virtualHumanSaveScope), scope);
                throw error;
            }
        } while ((0, __hordeExtractPorts___.virtualHumanSaveScope));
    })();
    try {
        await (0, __hordeExtractPorts___.virtualHumanSaveInFlight);
    } finally {
        __hordeExtractPorts___.virtualHumanSaveInFlight = null;
    }
}

function saveCompanionTemplatesState() {
    return (0, __hordeExtractPorts___.saveVirtualHumansState)({ templateOnly: true });
}

function hasUnsettledCompanionWork() {
    return (0, __hordeExtractPorts___.companionReplyInFlight).size > 0 || (0, __hordeExtractPorts___.companionAgencyInFlight).size > 0;
}

function captureCompanionRuntime(companion) {
    return (0, __hordeExtractPorts___.safeJsonClone)({
        mood: companion.mood,
        humanDynamics: companion.humanDynamics,
        emotionState: companion.emotionState,
        mindRuntime: companion.mindRuntime,
        relationshipDynamics: companion.relationshipDynamics,
        lifeEvents: companion.lifeEvents,
        commitments: companion.commitments,
        lifeRuntime: companion.lifeRuntime,
        continuityRuntime: companion.continuityRuntime,
        currentOutfit: companion.currentOutfit,
        currentLocationDetail: companion.currentLocationDetail,
        usage: companion.usage,
        trauma: companion.trauma,
        memory: companion.memory,
        personaVisualMemory: companion.personaVisualMemory,
        socialPosts: companion.socialPosts,
        socialFeedRuntime: companion.socialFeedRuntime,
        socialRelationship: companion.socialRelationship,
        videoJobs: companion.videoJobs,
        lastProactiveAt: companion.lastProactiveAt || 0
    });
}

function materializeCompanionStartingSocialPosts(companion, nowMs = Date.now()) {
    const seeds = Array.isArray(companion?.startingSocialPosts) ? companion.startingSocialPosts : [];
    return seeds.filter(seed => seed.text || seed.photo || seed.scene).map((seed, index) => (0, __hordeExtractPorts___.normalizeCompanionSocialPost)({
        ...(0, __hordeExtractPorts___.safeJsonClone)(seed),
        // Put the unique seed identity before the companion identity. livingId
        // intentionally caps slugs, so a long companion ID must never be able
        // to trim off the only distinguishing part of a post ID.
        id: livingId('vh_post', `seed_${seed.id || index}_${index}_${nowMs}_${companion.id}`),
        createdAt: nowMs - (Number(seed.seedAgeDays) || (seeds.length - index)) * 86400000
            - ((index * 73) % 600) * 60000,
        pending: false,
        generationError: '',
        likedByPlayer: false,
        likedAt: 0,
        source: 'manual'
    }));
}

function materializeCompanionStartingVideoClip(companion, seed, index, nowMs = Date.now()) {
    return (0, __hordeExtractPorts___.normalizeCompanionVideoJob)({
        ...(0, __hordeExtractPorts___.safeJsonClone)(seed),
        id: String(seed.id || livingId('vh_clip', `seed_${index}_${companion.id}`)).slice(0, 100),
        status: 'ready',
        progress: 100,
        createdAt: nowMs - (Number(seed.seedAgeDays) || index + 1) * 86400000,
        updatedAt: nowMs - (Number(seed.seedAgeDays) || index + 1) * 86400000,
        error: ''
    });
}

function freshCompanionRuntime(companion, nowMs = Date.now()) {
    const startingSocialPosts = (0, __hordeExtractPorts___.materializeCompanionStartingSocialPosts)(companion, nowMs);
    const startingVideoClips = (companion.startingVideoClips || [])
        .map((clip, index) => (0, __hordeExtractPorts___.materializeCompanionStartingVideoClip)(companion, clip, index, nowMs));
    return {
        mood: {
            valence: companion.moodBaseline.valence,
            arousal: companion.moodBaseline.arousal,
            label: 'content',
            relationship: companion.startingRelationship,
            lastUpdated: nowMs
        },
        humanDynamics: normalizeCompanionHumanDynamics({
            desire: companionSexualSystemActive(companion) ? companionSexualFactors(companion).baseline : 0,
            lastUpdated: nowMs
        }, nowMs),
        emotionState: normalizeCompanionEmotionState({}, {
            label: 'content', valence: companion.moodBaseline.valence,
            arousal: companion.moodBaseline.arousal
        }, nowMs),
        mindRuntime: (0, __hordeExtractPorts___.normalizeCompanionMindRuntime)({}, nowMs),
        relationshipDynamics: {
            trust: Math.max(0, companion.startingRelationship),
            warmth: companion.startingRelationship,
            attraction: 0,
            resentment: Math.max(0, -companion.startingRelationship),
            stability: 50,
            familiarity: Math.min(100, Number(companion.knownBeforeDays || 0) * 2),
            respect: Math.max(0, companion.startingRelationship * 0.35),
            comfort: Math.max(0, companion.startingRelationship * 0.4),
            dependence: 0,
            fear: Math.max(0, -companion.startingRelationship * 0.2),
            obligation: 0,
            powerImbalance: 0,
            compatibility: 0
        },
        lifeEvents: [],
        commitments: [],
        lifeRuntime: normalizeCompanionLifeRuntime({ lastSimulatedAt: nowMs }, companion.lifeProfile?.socialCircle),
        continuityRuntime: normalizeCompanionContinuityRuntime({ lastAdvancedAt: nowMs }, nowMs),
        currentOutfit: '',
        currentLocationDetail: '',
        usage: { textTurns: 0, photosGenerated: 0, voiceNotesGenerated: 0, callsCompleted: 0, videosGenerated: 0 },
        trauma: [],
        memory: { longTerm: [], consolidatedThroughIndex: 0 },
        personaVisualMemory: { personaId: '', avatarFingerprint: '', description: '', seenAt: 0 },
        socialPosts: startingSocialPosts,
        socialFeedRuntime: {
            lastPostAt: startingSocialPosts.length ? Math.max(...startingSocialPosts.map(post => post.createdAt)) : 0,
            nextPostAt: 0,
            lastGateAt: 0
        },
        socialRelationship: {
            role: companion.socialPlayerRole || 'stranger',
            totalTips: 0,
            lastTipAt: 0,
            subscribedAt: ['subscriber', 'vip_subscriber'].includes(companion.socialPlayerRole) ? nowMs : 0,
            engagement: 0
        },
        videoJobs: startingVideoClips,
        lastProactiveAt: 0
    };
}

function normalizeCompanionRuntime(raw, companion) {
    const source = isPlainObject(raw) ? raw : (0, __hordeExtractPorts___.captureCompanionRuntime)(companion);
    const repaired = (0, __hordeExtractPorts___.normalizeCompanion)({
        ...companion,
        mood: source.mood,
        humanDynamics: source.humanDynamics,
        emotionState: source.emotionState,
        mindRuntime: source.mindRuntime,
        relationshipDynamics: source.relationshipDynamics,
        lifeEvents: source.lifeEvents,
        commitments: source.commitments,
        lifeRuntime: source.lifeRuntime,
        continuityRuntime: source.continuityRuntime,
        currentOutfit: source.currentOutfit,
        currentLocationDetail: source.currentLocationDetail,
        usage: source.usage,
        trauma: source.trauma,
        memory: source.memory,
        personaVisualMemory: source.personaVisualMemory,
        socialPosts: source.socialPosts,
        socialFeedRuntime: source.socialFeedRuntime,
        socialRelationship: source.socialRelationship,
        videoJobs: source.videoJobs,
        lastProactiveAt: source.lastProactiveAt
    });
    return (0, __hordeExtractPorts___.captureCompanionRuntime)(repaired);
}

function applyCompanionRuntime(companion, rawRuntime) {
    const runtime = (0, __hordeExtractPorts___.normalizeCompanionRuntime)(rawRuntime, companion);
    companion.mood = runtime.mood;
    companion.humanDynamics = runtime.humanDynamics;
    companion.emotionState = runtime.emotionState;
    companion.mindRuntime = runtime.mindRuntime;
    companion.relationshipDynamics = runtime.relationshipDynamics;
    companion.lifeEvents = runtime.lifeEvents;
    companion.commitments = runtime.commitments;
    companion.lifeRuntime = runtime.lifeRuntime;
    companion.continuityRuntime = runtime.continuityRuntime;
    companion.currentOutfit = runtime.currentOutfit;
    companion.currentLocationDetail = runtime.currentLocationDetail;
    companion.usage = runtime.usage;
    companion.trauma = runtime.trauma;
    companion.memory = runtime.memory;
    companion.personaVisualMemory = runtime.personaVisualMemory;
    companion.socialPosts = runtime.socialPosts;
    companion.socialFeedRuntime = runtime.socialFeedRuntime;
    companion.socialRelationship = runtime.socialRelationship;
    companion.videoJobs = runtime.videoJobs;
    companion.lastProactiveAt = runtime.lastProactiveAt;
    return runtime;
}

function normalizeCompanionChatExperience(raw) {
    const source = isPlainObject(raw) ? raw : {};
    return {
        realTimeLife: source.realTimeLife !== false,
        replyDelays: source.replyDelays !== false,
        allowNoReply: source.allowNoReply !== false,
        silenceConsequences: source.silenceConsequences !== false,
        replyBursts: source.replyBursts !== false
    };
}

function normalizeCompanionSilenceState(raw) {
    const source = isPlainObject(raw) ? raw : {};
    return {
        anchorMessageId: String(source.anchorMessageId || '').slice(0, 100),
        appliedStage: ['noticed', 'concerned', 'hurt', 'detached'].includes(source.appliedStage)
            ? source.appliedStage : '',
        changedAt: Number.isFinite(source.changedAt) ? source.changedAt : 0
    };
}

function companionChatExperience(companionId = (0, __hordeExtractPorts___.state).activeCompanionId) {
    const timeline = (0, __hordeExtractPorts___.getActiveCompanionTimeline)(companionId);
    return (0, __hordeExtractPorts___.normalizeCompanionChatExperience)(timeline?.experience);
}

function companionExperienceLevel(experience) {
    const value = (0, __hordeExtractPorts___.normalizeCompanionChatExperience)(experience);
    if (value.realTimeLife && value.replyDelays && value.allowNoReply && value.silenceConsequences && value.replyBursts) return 'Full';
    if (!value.realTimeLife && !value.replyDelays && !value.allowNoReply && !value.silenceConsequences && !value.replyBursts) return 'Instant';
    if (!value.replyDelays && !value.allowNoReply) return 'Responsive';
    return 'Custom';
}

function normalizeCompanionTimeline(raw, companion, fallbackMessages = []) {
    const source = isPlainObject(raw) ? raw : {};
    const createdAt = Number.isFinite(source.createdAt) ? source.createdAt : Date.now();
    const timeline = {
        id: String(source.id || 'vh_timeline_'+crypto.randomUUID()).slice(0, 100),
        name: String(source.name || 'Main Timeline').trim().slice(0, 100) || 'Main Timeline',
        createdAt,
        updatedAt: Number.isFinite(source.updatedAt) ? source.updatedAt : createdAt,
        lastViewedAt: Number.isFinite(source.lastViewedAt) ? source.lastViewedAt : 0,
        personaId: String(source.personaPinned?source.personaId||'':source.personaId||(0, __hordeExtractPorts___.state).activePersonaId||'').slice(0,100),
        personaPinned: true,
        vh2: isPlainObject(source.vh2) ? (0, __hordeExtractPorts___.safeJsonClone)(source.vh2) : null,
        profileOverrides: Object.fromEntries(Object.entries(isPlainObject(source.profileOverrides)?source.profileOverrides:{}).slice(0,100).map(([k,v])=>[k,String(v).slice(0,6000)])),
        experience: (0, __hordeExtractPorts___.normalizeCompanionChatExperience)(source.experience),
        silence: (0, __hordeExtractPorts___.normalizeCompanionSilenceState)(source.silence),
        messages: (Array.isArray(source.messages) ? source.messages : fallbackMessages)
            .map(message=>{const normalized=(0, __hordeExtractPorts___.normalizeCompanionMessage)(message);if(source.vh2)normalized.text=String(message.text||'').slice(0,8000);return normalized;}).slice(-5000),
        runtime: (0, __hordeExtractPorts___.normalizeCompanionRuntime)(source.runtime, companion)
    };
    if (!timeline.vh2) (0, __hordeExtractPorts___.repairCompanionMessageIds)(timeline.messages);
    // Keep this runtime-only marker out of IndexedDB while avoiding repeated
    // normalization that would replace live message objects during async media work.
    Object.defineProperty(timeline, '__companionTimelineNormalized', {
        value: true,
        enumerable: false,
        configurable: true
    });
    return timeline;
}

function ensureCompanionTimelineStore(companionId) {
    const companion = (0, __hordeExtractPorts___.getCompanion)(companionId);
    if (!companion) return null;
    let store = (0, __hordeExtractPorts___.state).companionTimelines[companionId];
    if (!isPlainObject(store)) store = { activeSessionId: '', sessions: [] };
    store.sessions = (Array.isArray(store.sessions) ? store.sessions : [])
        .map(session => session?.__companionTimelineNormalized
            ? session
            : (0, __hordeExtractPorts___.normalizeCompanionTimeline)(session, companion))
        .slice(0, 200);
    // Older IDs truncated a shared character prefix before the unique suffix.
    // Keep the first (the previously reachable chat), repair only collisions,
    // and retain every later chat and its history.
    const sessionIds=new Set();
    for(const session of store.sessions){
        if(sessionIds.has(session.id)){
            do{session.id='vh_timeline_'+crypto.randomUUID();}while(sessionIds.has(session.id));
        }
        sessionIds.add(session.id);
    }
    // Repair the short-lived v18 creation bug that could seed two identical,
    // empty "Main Timeline" records a few milliseconds apart.
    let emptyMain = null;
    store.sessions = store.sessions.filter(session => {
        if (session.name !== 'Main Timeline' || session.messages.length) return true;
        if (!emptyMain) {
            emptyMain = session;
            return true;
        }
        const createdTogether = Math.abs(session.createdAt - emptyMain.createdAt) < 10000;
        return !createdTogether;
    });
    if (!store.sessions.length) {
        store.sessions.push((0, __hordeExtractPorts___.normalizeCompanionTimeline)({
            name: 'Main Timeline',
            messages: (0, __hordeExtractPorts___.state).companionThreads[companionId] || [],
            runtime: (0, __hordeExtractPorts___.captureCompanionRuntime)(companion)
        }, companion));
    }
    if (!store.sessions.some(session => session.id === store.activeSessionId)) {
        store.activeSessionId = store.sessions[0].id;
    }
    (0, __hordeExtractPorts___.state).companionTimelines[companionId] = store;
    const linked=store.sessions.find(t=>t.id===store.activeSessionId)?.vh2;
    Object.defineProperty(companion,'__vh2View',{value:!!linked,writable:true,configurable:true});
    Object.defineProperty(companion,'__vh2Present',{value:linked?.present||null,writable:true,configurable:true});
    return store;
}

function getActiveCompanionTimeline(companionId = (0, __hordeExtractPorts___.state).activeCompanionId) {
    const store = (0, __hordeExtractPorts___.ensureCompanionTimelineStore)(companionId);
    return store?.sessions.find(session => session.id === store.activeSessionId) || store?.sessions[0] || null;
}

function persistCompanionRuntime(companion) {
    if (!companion) return;
    const timeline = (0, __hordeExtractPorts___.getActiveCompanionTimeline)(companion.id);
    if (!timeline) return;
    if(timeline.vh2)return;
    timeline.runtime = (0, __hordeExtractPorts___.captureCompanionRuntime)(companion);
    timeline.updatedAt = Date.now();
}

function companionTimelineBusy(companion) {
    if (!companion || (!(0, __hordeExtractPorts___.companionReplyInFlight).has(companion.id)
        && !(0, __hordeExtractPorts___.companionAgencyInFlight).has(companion.id))) return false;
    (0, __hordeExtractPorts___.showToast)('Wait for the current reply or background action before changing this timeline.', 'info');
    return true;
}

function assertCompanionReplyTarget(companion, timeline, messages) {
    if ((0, __hordeExtractPorts___.getCompanion)(companion.id) !== companion
        || (0, __hordeExtractPorts___.getActiveCompanionTimeline)(companion.id) !== timeline
        || timeline?.messages !== messages) {
        const error = new Error('The reply belongs to a timeline that has changed. Its messages remain queued.');
        error.code = 'STALE_COMPANION_REPLY';
        throw error;
    }
}

function activateCompanionTimeline(companionId, timelineId) {
    const companion = (0, __hordeExtractPorts___.getCompanion)(companionId);
    const store = (0, __hordeExtractPorts___.ensureCompanionTimelineStore)(companionId);
    const timeline = store?.sessions.find(session => session.id === timelineId);
    if (!companion || !store || !timeline || (0, __hordeExtractPorts___.companionTimelineBusy)(companion)) return null;
    (0, __hordeExtractPorts___.persistCompanionRuntime)(companion);
    store.activeSessionId = timeline.id;
    (0, __hordeExtractPorts___.applyCompanionRuntime)(companion, timeline.runtime);
    (0, __hordeExtractPorts___.state).companionThreads[companionId] = timeline.messages;
    return timeline;
}

function getCompanionThread(companionId = (0, __hordeExtractPorts___.state).activeCompanionId) {
    const timeline = (0, __hordeExtractPorts___.getActiveCompanionTimeline)(companionId);
    if (!timeline) return [];
    (0, __hordeExtractPorts___.state).companionThreads[companionId] = timeline.messages;
    return timeline.messages;
}

function createCompanionTimeline(companion, options = {}) {
    if ((0, __hordeExtractPorts___.companionTimelineBusy)(companion)) return null;
    const store = (0, __hordeExtractPorts___.ensureCompanionTimelineStore)(companion.id);
    if (!store) return null;
    (0, __hordeExtractPorts___.persistCompanionRuntime)(companion);
    const current = (0, __hordeExtractPorts___.getActiveCompanionTimeline)(companion.id);
    if(current?.vh2?.worldId){throw Error('This person already has a life. Use New chat to choose another persona.');}
    if(options.fork&&current?.vh2){(0, __hordeExtractPorts___.showToast)('VH2 timeline forks are not supported yet. Start a fresh timeline instead.','info');return null;}
    const fork = options.fork === true && current;
    const runtime = fork ? (0, __hordeExtractPorts___.captureCompanionRuntime)(companion) : (0, __hordeExtractPorts___.freshCompanionRuntime)(companion);
    const timeline = (0, __hordeExtractPorts___.normalizeCompanionTimeline)({
        name: options.name || (fork ? `Fork of ${current.name}` : `Timeline ${store.sessions.length + 1}`),
        messages: fork ? (0, __hordeExtractPorts___.safeJsonClone)(current.messages) : [],
        experience: fork ? current.experience : options.experience,
        runtime
    }, companion);
    store.sessions.unshift(timeline);
    store.activeSessionId = timeline.id;
    (0, __hordeExtractPorts___.applyCompanionRuntime)(companion, timeline.runtime);
    (0, __hordeExtractPorts___.state).companionThreads[companion.id] = timeline.messages;
    return timeline;
}

function freshCompanionId(reservedIds = null) {
    const occupied = reservedIds instanceof Set
        ? reservedIds
        : new Set(((0, __hordeExtractPorts___.state).companions || []).map(companion => String(companion?.id || '')));
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const uuid = typeof globalThis.crypto?.randomUUID === 'function'
            ? globalThis.crypto.randomUUID().replace(/-/g, '')
            : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}${attempt.toString(36)}`;
        const id = `companion_${uuid}`.slice(0, 80);
        if (!occupied.has(id)) return id;
    }
    return `companion_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`.slice(0, 80);
}

async function loadCompanionsState() {
    const rawCompanions = await (0, __hordeExtractPorts___.HordeDB).get('companions') || [];
    const rawThreads = await (0, __hordeExtractPorts___.HordeDB).get('companionThreads') || {};
    const rawTimelines = await (0, __hordeExtractPorts___.HordeDB).get('companionTimelines') || {};
    const occupiedIds = new Set();
    let repairedDuplicateIds = false;
    const loadRecords = rawCompanions.map(raw => {
        const companion = (0, __hordeExtractPorts___.normalizeCompanion)(raw);
        const sourceId = companion.id;
        const duplicate = occupiedIds.has(sourceId);
        if (duplicate) {
            companion.id = (0, __hordeExtractPorts___.freshCompanionId)(occupiedIds);
            repairedDuplicateIds = true;
        }
        occupiedIds.add(companion.id);
        return { companion, sourceId, duplicate };
    });
    (0, __hordeExtractPorts___.state).companions = loadRecords.map(record => record.companion);
    (0, __hordeExtractPorts___.state).companionThreads = {};
    (0, __hordeExtractPorts___.state).companionTimelines = {};
    loadRecords.forEach(({ companion, sourceId, duplicate }) => {
        // A duplicate record becomes a genuinely independent human. Copying
        // the shared old timeline would preserve the very coupling this repair
        // is meant to remove, so only the first owner keeps that history.
        const stored = !duplicate && isPlainObject(rawTimelines[sourceId]) ? rawTimelines[sourceId] : {};
        const legacyMessages = (!duplicate && Array.isArray(rawThreads[sourceId]) ? rawThreads[sourceId] : [])
            .map((0, __hordeExtractPorts___.normalizeCompanionMessage)).slice(-5000);
        const sessions = (Array.isArray(stored.sessions) ? stored.sessions : []).map(session =>
            (0, __hordeExtractPorts___.normalizeCompanionTimeline)(session, companion));
        if (!sessions.length) {
            sessions.push((0, __hordeExtractPorts___.normalizeCompanionTimeline)({
                name: 'Main Timeline',
                messages: legacyMessages,
                runtime: (0, __hordeExtractPorts___.captureCompanionRuntime)(companion)
            }, companion));
        }
        sessions.forEach(session => {
            session.messages = (0, __hordeExtractPorts___.repairCompanionProtocolLeaks)(session.messages, companion.name);
            // Older builds could fire initiative immediately after installing a
            // never-met human. Remove only that unmistakable cold-open shape:
            // no player turn at all, and every conversational reply marked as
            // autonomous. Authored intros and real conversations are untouched.
            const conversational = session.messages.filter(message =>
                message.type !== 'system' && ['user', 'companion'].includes(message.role));
            if (companion.priorContact !== 'spoken_before'
                && !conversational.some(message => message.role === 'user')
                && conversational.length
                && !conversational.some(message => message.origin === 'authored_opening'
                    || message.responseGroupId.startsWith('authored-opening:'))
                && conversational.every(message => message.role === 'companion' && message.autonomous)) {
                const removedIds = new Set(conversational.map(message => message.id));
                session.messages = session.messages.filter(message => !removedIds.has(message.id));
            }
            session.messages.forEach(message => {
                if (message.type !== 'photo' || !message.pending || message.photo) return;
                message.pending = false;
                message.generationError = message.generationError
                    || 'Photo generation was interrupted before it completed. Retry the photo.';
            });
        });
        const activeSessionId = sessions.some(session => session.id === stored.activeSessionId)
            ? stored.activeSessionId : sessions[0].id;
        (0, __hordeExtractPorts___.state).companionTimelines[companion.id] = { activeSessionId, sessions };
        const active = sessions.find(session => session.id === activeSessionId) || sessions[0];
        (0, __hordeExtractPorts___.applyCompanionRuntime)(companion, active.runtime);
        (0, __hordeExtractPorts___.state).companionThreads[companion.id] = active.messages;
    });
    (0, __hordeExtractPorts___.state).activeCompanionId = await (0, __hordeExtractPorts___.HordeDB).get('activeCompanionId') || null;
    if ((0, __hordeExtractPorts___.state).activeCompanionId && !(0, __hordeExtractPorts___.state).companions.some(companion => companion.id === (0, __hordeExtractPorts___.state).activeCompanionId)) {
        (0, __hordeExtractPorts___.state).activeCompanionId = null;
        repairedDuplicateIds = true;
    }
    return repairedDuplicateIds;
}

function createCompanion() {
    const companion = (0, __hordeExtractPorts___.normalizeCompanion)({
        id: (0, __hordeExtractPorts___.freshCompanionId)(),
        name: 'New Virtual Human'
    });
    (0, __hordeExtractPorts___.state).companions.unshift(companion);
    (0, __hordeExtractPorts___.state).companionTimelines[companion.id] = { activeSessionId: '', sessions: [] };
    (0, __hordeExtractPorts___.ensureCompanionTimelineStore)(companion.id);
    (0, __hordeExtractPorts___.state).editingCompanionId = companion.id;
    return companion;
}

function deleteCompanion(id) {
    (0, __hordeExtractPorts___.state).companions = (0, __hordeExtractPorts___.state).companions.filter(c => c.id !== id);
    delete (0, __hordeExtractPorts___.state).companionThreads[id];
    delete (0, __hordeExtractPorts___.state).companionTimelines[id];
    if ((0, __hordeExtractPorts___.state).activeCompanionId === id) (0, __hordeExtractPorts___.state).activeCompanionId = null;
    if ((0, __hordeExtractPorts___.state).editingCompanionId === id) (0, __hordeExtractPorts___.state).editingCompanionId = null;
}

function getCompanion(id) {
    return (0, __hordeExtractPorts___.state).companions.find(c => c.id === id) || null;
}
return { validateCompanionTimelineStoreData, saveVirtualHumansState, saveCompanionTemplatesState, hasUnsettledCompanionWork, captureCompanionRuntime, materializeCompanionStartingSocialPosts, materializeCompanionStartingVideoClip, freshCompanionRuntime, normalizeCompanionRuntime, applyCompanionRuntime, normalizeCompanionChatExperience, normalizeCompanionSilenceState, companionChatExperience, companionExperienceLevel, normalizeCompanionTimeline, ensureCompanionTimelineStore, getActiveCompanionTimeline, persistCompanionRuntime, companionTimelineBusy, assertCompanionReplyTarget, activateCompanionTimeline, getCompanionThread, createCompanionTimeline, freshCompanionId, loadCompanionsState, createCompanion, deleteCompanion, getCompanion };
}
__hordeExtractRoot___.HordeCompanionStorage = { create };
})(globalThis);
