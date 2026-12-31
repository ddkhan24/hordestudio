/* Living Worlds personality interpretation and timeline-specific emotion and motivation. */
(function (root) {
'use strict';
const categories = Object.freeze(['values', 'beliefs', 'interests', 'preferences', 'dislikes', 'traits', 'tendencies', 'sensitivities']);
const categoryValueKeys = Object.freeze({ values: 'value', beliefs: 'belief', interests: 'interest',
    preferences: 'preference', dislikes: 'dislike', traits: 'trait',
    tendencies: 'tendency', sensitivities: 'sensitivity' });
const defaultEmotions = Object.freeze(['happiness', 'sadness', 'fear', 'anger', 'frustration', 'anxiety', 'excitement', 'affection', 'gratitude', 'shame', 'disappointment', 'satisfaction']);
const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const words = value => new Set(String(value || '').normalize('NFKC').toLocaleLowerCase()
    .match(/[\p{L}\p{N}]{4,}/gu) || []);
const sharedWords = (left, right) => [...words(left)].some(word => words(right).has(word));
const knownObservation = entry => entry && typeof entry === 'object'
    && (entry.sourceType === 'witnessed' || entry.source === 'witnessed'
        || entry.source === 'reported_news' || entry.sourceType === 'reported_news');
function canonicalCandidate(category, item, sourceFields = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    const source = String(item.source || '');
    const matchingFields = !sourceFields[source] ? Object.entries(sourceFields)
        .filter(([, text]) => text === source).map(([field]) => field) : [];
    return { ...item, value: item.value || item[categoryValueKeys[category]],
        source: matchingFields.length === 1 ? matchingFields[0] : source };
}
function attachVerification(candidates, verdicts) {
    if (!Array.isArray(candidates) || !Array.isArray(verdicts)
        || candidates.length !== verdicts.length) return false;
    const byId = new Map(verdicts.map(verdict => [verdict?.candidateId, verdict]));
    if (byId.size !== candidates.length || candidates.some(({ candidateId, category, item }) => {
        const verdict = byId.get(candidateId);
        return !item || typeof item !== 'object' || Array.isArray(item)
            || !verdict || verdict.category !== category || verdict.value !== item.value
            || typeof verdict.supported !== 'boolean';
    })) return false;
    candidates.forEach(({ candidateId, item }) => { item.verification = byId.get(candidateId); });
    return true;
}
function sources(npc) {
    return Object.fromEntries(Object.entries({ personality: npc.persona, background: npc.background,
        description: npc.description, occupation: npc.occupation, goal: npc.goal,
        shortTermGoals: npc.shortTermGoals, longTermGoals: npc.longTermGoals,
        preferences: npc.preferences, dislikes: npc.dislikes })
        .map(([key, value]) => [key, Array.isArray(value) ? value.join('\n') : String(value || '').trim()])
        .filter(([, value]) => value));
}
function fingerprint(npc) {
    const text = JSON.stringify(sources(npc));
    let hash = 2166136261;
    for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
    return hash.toString(36);
}
function validate(npc, proposal) {
    const source = sources(npc), accepted = {}, rejected = [];
    for (const category of categories) {
        accepted[category] = [];
        for (const raw of (Array.isArray(proposal?.[category]) ? proposal[category] : []).slice(0, 30)) {
            const item = canonicalCandidate(category, raw, source);
            const value = String(item?.value || '').trim().slice(0, 120);
            const field = String(item?.source || '');
            const quote = String(item?.quote || '').trim().slice(0, 240);
            const terms = value.toLocaleLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [];
            const supportedMeaning = terms.some(term => quote.toLocaleLowerCase().includes(term));
            const verification = object(item?.verification);
            const verifiedInference = verification.supported === true
                && String(verification.reason || '').trim().length >= 12;
            if (!value || !source[field] || quote.length < 3
                || !source[field].toLocaleLowerCase().includes(quote.toLocaleLowerCase())
                || verification.supported === false || !(supportedMeaning || verifiedInference)) {
                rejected.push({ category, value, source: field, reason: 'missing_exact_source_quote' });
                continue;
            }
            if (!accepted[category].some(existing => existing.value.toLowerCase() === value.toLowerCase()))
                accepted[category].push({ value, source: field, quote,
                    provenance: supportedMeaning ? 'explicit' : 'semantic_inference',
                    ...(verifiedInference ? { reason: String(verification.reason).trim().slice(0, 240),
                        confidence: Math.max(0, Math.min(1, Number(verification.confidence) || 0)) } : {}) });
        }
    }
    return { fingerprint: fingerprint(npc), status: rejected.length ? 'validated_with_rejections' : 'validated',
        categories: accepted, rejected: rejected.slice(0, 30) };
}
function semantic(npc) {
    const cache = object(npc.semanticProfile);
    const valid = cache.fingerprint === fingerprint(npc) && cache.categories &&
        ['validated', 'validated_with_rejections'].includes(cache.status);
    const overrides = object(npc.semanticOverrides);
    return { status: valid ? cache.status : cache.fingerprint ? 'stale' : 'not_analyzed',
        categories: Object.fromEntries(categories.map(key => [key,
            [...(Array.isArray(overrides[key]) ? overrides[key].map(value =>
                ({ value: String(typeof value === 'string' ? value : value?.value || '').trim(),
                    source: 'author_override', provenance: 'author_override' })) : []),
                ...(valid && Array.isArray(cache.categories[key]) ? cache.categories[key] : [])]
                .filter((item, index, all) => item.value && all.findIndex(other =>
                    other.value.toLocaleLowerCase() === item.value.toLocaleLowerCase()) === index)])),
        rejected: cache.rejected || [] };
}
function config(world, npc) {
    const defaults = object(world?.settings?.npcPersonality);
    const individual = object(npc.personalitySettings);
    const number = (key, fallback, low = 0, high = 100) => Math.max(low, Math.min(high,
        Number.isFinite(Number(individual[key] ?? defaults[key])) ? Number(individual[key] ?? defaults[key]) : fallback));
    return { enabled: individual.enabled == null ? defaults.enabled === true : individual.enabled === true,
        playable: individual.playable === true, development: individual.development == null
            ? defaults.development === true : individual.development === true,
        decayPerHour: number('decayPerHour', 3), reassessMinutes: number('reassessMinutes', 30, 0, 10080),
        commitmentMinutes: number('commitmentMinutes', 60, 0, 10080),
        switchMargin: number('switchMargin', 10),
        weights: Object.fromEntries(Object.entries({ needs: 1, health: 1, emotion: 0.3,
            authored: 1, risk: 0.3, ...object(defaults.weights), ...object(individual.weights) })
            .map(([key, value]) => [key, Math.max(0, Math.min(10, Number(value) || 0))])) };
}
function eligible(world, session, npc) {
    const settings = config(world, npc);
    return settings.enabled && (!npc.playable || settings.playable)
        && npc.id !== session.playerEntityId && npc.id !== session.playerId;
}
function ensure(world, session, npc, minute) {
    if (!eligible(world, session, npc)) return null;
    const state = session.entityStates?.[npc.id];
    if (!state || ['dead', 'gone'].includes(state.status)) return null;
    state.personalityState ||= { emotions: {}, motivations: [], development: [], lastMinute: minute,
        appliedEventIds: [] };
    const data = state.personalityState;
    data.emotions ||= {}; data.motivations ||= []; data.development ||= [];
    data.appliedEventIds ||= [];
    return { state, data, settings: config(world, npc) };
}
function emotionDelta(world, session, npc, emotion, delta, proof, minute) {
    if (!proof?.committed || !proof.id) return false;
    const item = ensure(world, session, npc, minute);
    if (!item || item.data.appliedEventIds.includes(proof.id)) return false;
    const name = String(emotion || '').trim().toLowerCase();
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(name)) return false;
    const sensitivity = Math.max(0, Math.min(5, Number(npc.emotionalSensitivities?.[name] ?? 1) || 0));
    const before = clamp(item.data.emotions[name]?.intensity);
    const after = clamp(before + Number(delta) * sensitivity);
    item.data.emotions[name] = { intensity: after, changedMinute: minute,
        lastTrigger: proof.id, durationMinutes: Math.max(0, Number(proof.durationMinutes) || 0) };
    item.data.appliedEventIds = [...item.data.appliedEventIds, proof.id].slice(-200);
    item.data.evaluatedMinute = null;
    item.data.recentChanges = [...(item.data.recentChanges || []),
        { emotion: name, before, after, minute, eventId: proof.id }].slice(-20);
    return true;
}
function recordExperience(world, session, npc, change, proof, minute) {
    if (!proof?.committed || !proof.id || !config(world, npc).development) return false;
    const item = ensure(world, session, npc, minute);
    if (!item || item.data.development.some(entry => entry.eventId === proof.id)) return false;
    const category = String(change?.category || '');
    const value = String(change?.value || '').trim().slice(0, 120);
    if (!['values', 'interests', 'preferences', 'dislikes', 'goals'].includes(category)
        || !value || !Number.isFinite(Number(change?.delta))) return false;
    const delta = Math.max(-10, Math.min(10, Number(change.delta)));
    const developed = item.data.developed ||= {};
    developed[category] ||= {};
    const before = clamp(developed[category][value]);
    const after = clamp(before + delta);
    developed[category][value] = after;
    item.data.development = [...item.data.development,
        { category, value, before, after, minute, eventId: proof.id }].slice(-100);
    item.data.evaluatedMinute = null;
    return true;
}
function confirmedExperience(world, session, npc, event, minute) {
    if (event?.committed !== true || event.status !== 'completed' || !event.id) return false;
    const state = session.entityStates?.[npc.id];
    if (!state) return false;
    const known = event.actor_id === npc.id || event.target_id === npc.id
        || (Array.isArray(event.participants) && event.participants.includes(npc.id))
        || (Array.isArray(event.witnessed_by) && event.witnessed_by.includes(npc.id))
        || (state.observations || []).some(entry => knownObservation(entry) && entry.eventId === event.id);
    if (!known) return false;
    const relation = event.type === 'relationship' &&
        (event.actor_id === npc.id || event.target_id === npc.id);
    const change = Number(event.change);
    const positiveRelation = relation && Number.isFinite(change) && change > 0;
    const negativeRelation = relation && Number.isFinite(change) && change < 0;
    const affected = event.actor_id === npc.id || event.target_id === npc.id;
    const participant = Array.isArray(event.participants) && event.participants.includes(npc.id);
    const action = String(event.action || '').toLowerCase();
    let response = null;
    if (event.type === 'condition' && affected)
        response = action === 'remove' ? ['satisfaction', 8] : ['anxiety', 12];
    else if (event.type === 'relationship' && relation && (positiveRelation || negativeRelation))
        response = positiveRelation ? ['affection', Math.min(20, 5 + change)]
            : ['sadness', Math.min(20, 5 - change)];
    else if (event.type === 'status' && affected)
        response = ['dead', 'gone'].includes(String(event.next_status || event.value || '').toLowerCase())
            ? ['fear', 20] : ['anxiety', 8];
    else if (event.type === 'status' && ['dead', 'gone'].includes(
        String(event.next_status || event.value || '').toLowerCase())) {
        const relation = Object.entries(object(session.npcRelationships)).find(([key]) =>
            key.split('|').includes(npc.id) && key.split('|').includes(event.actor_id))?.[1];
        const standing = typeof relation === 'number' ? relation : Number(relation?.score) || 0;
        if (standing >= 20) response = ['sadness', Math.min(25, 8 + standing * 0.2)];
    }
    else if ((['threat', 'attack', 'combat'].includes(event.type)
        || event.type === 'interaction' && ['threaten', 'attack', 'intimidate'].includes(action)) && known)
        response = [event.actor_id === npc.id ? 'anger' : 'fear', affected ? 20 : 10];
    else if (['failure', 'loss'].includes(event.type) && affected)
        response = [event.type === 'loss' ? 'sadness' : 'disappointment', 15];
    else if (event.type === 'inventory' && affected && ['remove', 'lose'].includes(action))
        response = ['disappointment', 8];
    else if (['success', 'achievement'].includes(event.type) && affected)
        response = ['satisfaction', 14];
    else if (event.type === 'quest' && affected && ['completed', 'complete', 'succeeded'].includes(action))
        response = ['satisfaction', 14];
    else if (event.type === 'quest' && affected && ['failed', 'fail'].includes(action))
        response = ['disappointment', 15];
    else if (state.goalCompletionProof?.eventId === event.id)
        response = ['satisfaction', 16];
    else if (event.type === 'discovery' && affected)
        response = ['excitement', 8];
    else if (['dialogue', 'interaction'].includes(event.type) && (affected || participant)) {
        if (['help', 'support', 'comfort', 'thank', 'greet'].includes(action))
            response = ['affection', 6];
        if (['insult', 'betray', 'reject', 'attack'].includes(action))
            response = ['anger', 10];
    }
    if (!response) return false;
    const proof = { committed: true, id: event.id };
    const applied = emotionDelta(world, session, npc, response[0], response[1], proof, minute);
    if (!applied || !config(world, npc).development) return applied;
    const profile = semantic(npc);
    const evidence = String(event.evidence || event.cause || event.description || '').trim();
    const relevant = [...profile.categories.values, ...profile.categories.interests,
        ...profile.categories.preferences, ...profile.categories.dislikes]
        .find(entry => sharedWords(entry.value, evidence));
    const goal = [npc.goal, ...(Array.isArray(npc.shortTermGoals) ? npc.shortTermGoals : []),
        ...(Array.isArray(npc.longTermGoals) ? npc.longTermGoals : []),
        ...(Array.isArray(npc.goalPool) ? npc.goalPool : [])
            .map(entry => typeof entry === 'string' ? entry : entry?.goal)]
        .find(value => typeof value === 'string' && sharedWords(value, evidence));
    const significant = Math.abs(change) >= 15 || ['loss', 'achievement', 'failure', 'success'].includes(event.type)
        || event.type === 'quest' && ['completed', 'complete', 'succeeded', 'failed', 'fail'].includes(action)
        || !!relevant || !!goal;
    if (significant && evidence) {
        const negative = ['sadness', 'disappointment', 'anger', 'anxiety'].includes(response[0]);
        const category = relevant && ['values', 'interests', 'preferences', 'dislikes']
            .find(key => profile.categories[key].includes(relevant));
        const otherId = event.actor_id === npc.id ? event.target_id : event.actor_id;
        const other = relation && (world.entities || []).find(entity => entity.id === otherId
            && entity.type === 'npc');
        const change = relevant ? { category, value: relevant.value,
            delta: category === 'dislikes' ? (negative ? 3 : -3) : (negative ? -3 : 3) }
            : goal ? { category: 'goals', value: goal,
                delta: ['loss', 'failure'].includes(event.type) ? -4 : 4 }
                : other ? { category: 'preferences', value: other.name || other.id,
                    delta: positiveRelation ? 3 : -3 } : null;
        if (change) recordExperience(world, session, npc, change, proof, minute);
    }
    return applied;
}
function tick(world, session, npcs, minute, debug) {
    let updated = 0;
    for (const npc of npcs || []) {
        const item = ensure(world, session, npc, minute);
        if (!item) continue;
        const { state, data, settings } = item;
        const previousMinute = Number.isFinite(Number(data.lastMinute)) ? Number(data.lastMinute) : minute;
        const elapsed = Math.max(0, minute - previousMinute);
        if (!elapsed) continue;
        const before = debug?.emit ? structuredClone(data.emotions) : null;
        for (const [name, emotion] of Object.entries(data.emotions)) {
            const changedMinute = Number.isFinite(Number(emotion.changedMinute))
                ? Number(emotion.changedMinute) : minute;
            const age = Math.max(0, minute - changedMinute
                - (Number(emotion.durationMinutes) || 0));
            const previousAge = Math.max(0, age - elapsed);
            emotion.intensity = clamp(emotion.intensity - settings.decayPerHour * (age - previousAge) / 60);
            if (emotion.intensity === 0) delete data.emotions[name];
        }
        data.lastMinute = minute;
        evaluate(world, session, npc, minute, debug);
        debug?.emit?.('emotions_tick', { npcId: npc.id, timelineId: session.id, worldMinute: minute,
            elapsedMinutes: elapsed, before, after: structuredClone(data.emotions),
            decayPerHour: settings.decayPerHour });
        updated++;
    }
    return updated;
}
function evaluate(world, session, npc, minute, debug, context = {}) {
    const item = ensure(world, session, npc, minute);
    if (!item) return [];
    const { state, data, settings } = item;
    const observations = Array.isArray(state.observations) ? state.observations : [];
    const news = Array.isArray(session.worldNews) ? session.worldNews : [];
    const evidenceKey = JSON.stringify([state.location, state.inventory, observations.length,
        observations.at(-1)?.id, news.length, news.at(-1)?.id,
        session.placeDiscoveries?.[npc.id], session.worldStateVersion]);
    if (data.evaluatedMinute != null && minute >= data.evaluatedMinute
        && minute - data.evaluatedMinute < settings.reassessMinutes
        && data.evaluationEvidenceKey === evidenceKey)
        return data.motivations;
    const candidates = [];
    const add = (id, goal, urgency, factors) => candidates.push({ id, goal,
        score: clamp(urgency), factors });
    const causes = object(state.needState?.causes);
    for (const [cause, goal, group] of [
        ['hunger', 'Obtain food', 'sustenance'], ['thirst', 'Obtain a drink', 'sustenance'],
        ['cold', 'Seek warmth', 'comfort'], ['fatigue', 'Rest', 'rest'],
        ['environmentalDanger', 'Seek safety', 'safety'], ['threats', 'Seek safety', 'safety']]) {
        const pressure = Number(object(causes[group])[cause] ?? state.needs?.[group]);
        if (Number.isFinite(pressure) && pressure > 0) add(`need:${cause}`, goal,
            pressure * Number(settings.weights.needs || 0), { pressure, weight: settings.weights.needs });
    }
    const health = object(state.healthState);
    const conditions = Object.values(object(health.conditions));
    const severity = Math.max(0, ...conditions.map(condition => Number(condition.severity) || 0));
    if (severity) add('health:treatment', 'Seek treatment', severity * Number(settings.weights.health || 0),
        { severity, weight: settings.weights.health, conditions: conditions.map(condition => condition.id) });
    const fear = clamp(data.emotions.fear?.intensity);
    if (fear > 0) add('emotion:fear', 'Seek safety', fear * Number(settings.weights.emotion || 0),
        { emotion: 'fear', intensity: fear, weight: settings.weights.emotion });
    const profile = semantic(npc);
    const developedGoals = Object.entries(object(data.developed?.goals))
        .filter(([, strength]) => Number(strength) > 0).map(([goal]) => goal);
    const authored = [npc.goal, ...(Array.isArray(npc.shortTermGoals) ? npc.shortTermGoals : []),
        ...(Array.isArray(npc.longTermGoals) ? npc.longTermGoals : []),
        ...(Array.isArray(npc.goalPool) ? npc.goalPool : [])
            .map(entry => typeof entry === 'string' ? entry : entry?.goal),
        ...(Array.isArray(state.goalPool) ? state.goalPool : [])
            .map(entry => typeof entry === 'string' ? entry : entry?.goal),
        ...developedGoals]
        .filter(value => typeof value === 'string' && value.trim())
        .filter((value, index, all) => all.indexOf(value) === index);
    const knowsPlace = context.knowsPlace || ((actorId, placeId) => {
        // Lore has already evaluated discoveries, explicit denials and routines in order.
        const awareness = root.HordeWorldLore?.placeAwareness?.(world, actorId, placeId, session);
        if (awareness) return awareness.known === true;
        return (session.placeDiscoveries?.[actorId] || []).includes(placeId)
            || [npc.startLocation, npc.homeLocation, npc.locationId,
                ...(npc.schedule || []).map(block => block.locationId || block.location)]
                .includes(placeId);
    });
    const options = root.HordeNpcGoalActions?.npcGoalOptions?.(npc, world, session,
        { ...context, knowsPlace }) || [];
    const current = root.HordeNpcBeliefs?.project(observations).active || observations;
    for (const goal of authored) {
        const overlaps = text => sharedWords(goal, text);
        const matches = [...profile.categories.values, ...profile.categories.interests,
            ...profile.categories.preferences, ...profile.categories.traits].filter(entry =>
            overlaps(entry.value));
        const aversions = profile.categories.dislikes.filter(entry => overlaps(entry.value));
        const observations = current.slice(-40)
            .filter(knownObservation)
            .filter(entry => overlaps(entry.text)).slice(-3);
        const knownNews = (session.worldNews || []).slice(-40)
            .filter(entry => Array.isArray(entry?.knownBy) && entry.knownBy.includes(npc.id))
            .filter(entry => overlaps(entry.text)).slice(-3);
        const opportunities = options.filter(option => {
            const target = (world.entities || []).find(entry => entry.id === option.targetId)
                || (world.locations || []).find(entry => entry.id === option.targetId);
            return target?.name && overlaps(target.name) && option.effect?.payload?.actor_id === npc.id;
        }).filter((entry, index, all) => all.findIndex(other =>
            other.targetId === entry.targetId) === index).slice(0, 3);
        const related = (world.entities || []).filter(entry => entry?.type === 'npc'
            && entry.id !== npc.id && entry.name && goal.toLowerCase().includes(entry.name.toLowerCase()))
            .map(entry => {
                const relation = Object.entries(object(session.npcRelationships))
                    .find(([key]) => key.split('|').includes(npc.id) && key.split('|').includes(entry.id))?.[1];
                const score = typeof relation === 'number' ? relation : relation?.score;
                return { id: entry.id, score: Number(score) || 0 };
            }).filter(entry => entry.score).slice(0, 3);
        const obligation = (npc.obligations || []).some(entry => overlaps(typeof entry === 'string'
            ? entry : entry?.description || entry?.goal || ''));
        const schedule = overlaps(state.currentActivity || state.activity);
        const development = Number(data.developed?.goals?.[goal]) || 0;
        const remembered = observations.reduce((total, entry) => {
            const relevance = Math.max(0, Math.min(1, Number(entry.confidence ?? 1)));
            const significance = Math.max(0, Math.min(1, Number(entry.personalSignificance ?? entry.importance ?? 0.5)));
            const personal = [...profile.categories.values, ...profile.categories.interests,
                ...profile.categories.dislikes].some(value => sharedWords(value.value, entry.text));
            return total + 6 * relevance * significance * (personal ? 1.5 : 1);
        }, 0);
        const experienced = (data.development || []).slice(-30).filter(entry =>
            overlaps(entry.value) && entry.eventId).slice(-3);
        const experienceContribution = experienced.reduce((sum, entry) =>
            sum + Math.max(-4, Math.min(4, (Number(entry.after) - Number(entry.before)) * 0.4)), 0);
        add(`goal:${goal}`, goal, 40 * Number(settings.weights.authored || 0) + matches.length * 8
            - aversions.length * 8 + development * 0.5 + remembered + experienceContribution
            + knownNews.length * 2 + opportunities.length * 8
            + related.reduce((sum, entry) => sum + entry.score * 0.05, 0)
            + (obligation ? 5 : 0) + (schedule ? 3 : 0),
            { authored: !developedGoals.includes(goal), semanticMatches: matches.map(entry => entry.value),
                aversions: aversions.map(entry => entry.value), development,
                memoryContribution: remembered, experienceContribution,
                observationIds: observations.map(entry => entry.eventId || entry.id),
                knownNewsIds: knownNews.map(entry => entry.id),
                localTargetIds: opportunities.map(entry => entry.targetId),
                opportunityActions: opportunities.map(entry => entry.effect.type),
                relationships: related, obligation, schedule, weight: settings.weights.authored });
    }
    const ranked = candidates.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 20);
    data.motivations = ranked;
    data.conflicts = ranked.slice(1).filter(entry => entry.score >= (ranked[0]?.score || 0) - 15)
        .map(entry => entry.id);
    data.evaluatedMinute = minute;
    data.evaluationEvidenceKey = evidenceKey;
    debug?.emit?.('motivation_evaluation', { npcId: npc.id, timelineId: session.id,
        worldMinute: minute, candidates: ranked, conflicts: data.conflicts,
        selected: ranked[0]?.id || null, semanticStatus: profile.status });
    return ranked;
}
const api = Object.freeze({ categories, defaultEmotions, sources, fingerprint,
    canonicalCandidate, attachVerification, validate, semantic,
    config, eligible, ensure, emotionDelta, recordExperience, confirmedExperience, tick, evaluate });
root.HordeNpcPersonality = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
