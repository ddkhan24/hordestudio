(function (root) {
'use strict';
const beliefs = typeof module !== 'undefined' && module.exports
    ? require('./npc-beliefs') : root.HordeNpcBeliefs;
const linked = typeof module !== 'undefined' && module.exports
    ? require('./linked-world-actions') : root.HordeLinkedWorldActions;
const registry = typeof module !== 'undefined' && module.exports
    ? require('./effect-registry') : root.HordeEffectRegistry;
const contextual = typeof module !== 'undefined' && module.exports
    ? require('./contextual-object-resolution') : root.HordeContextualObjectResolution;
const lore = typeof module !== 'undefined' && module.exports
    ? require('../assets/worlds/world-lore') : root.HordeWorldLore;

const GOAL_FIELDS = ['goal', 'goalStatus', 'goalProgress', 'goalDifficulty',
    'goalAutonomy', 'goalMotivation', 'goalSteps', 'goalStepIndex',
    'goalStepReported', 'goalActionIndex', 'goalActionGoal',
    'goalActionProposal', 'goalActionProgress', 'goalBlockedReason',
    'goalWaitStatus',
    'goalCompletion', 'goalCompletionProof', 'goalDeadlineTurn',
    'goalResolvedTurn', 'goalLastAction', 'errand'];
const copy = value => value === undefined ? undefined : structuredClone(value);
const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const objectKey = value => String(value || '').normalize('NFKC').toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const stableHash = value => {
    let result = 2166136261;
    for (const char of String(value)) result = Math.imul(result ^ char.charCodeAt(0), 16777619) >>> 0;
    return result.toString(36);
};
// Select only evidence about this goal at the NPC's current place. Authored
// room prose is visible there; committed events require a direct observation.
// This is an evidence view for the existing resolver, not another resolver.
function npcObjectEvidence(npc, world, session) {
    const state = session.entityStates?.[npc?.id];
    const locationId = state?.location;
    if (!locationId || !state?.goal
        || state.blind === true || state.unconscious === true) return [];
    const common = new Set(['the', 'and', 'for', 'with', 'from', 'this',
        'that', 'are', 'der', 'die', 'das', 'den', 'dem', 'des', 'ein',
        'eine', 'und', 'mit', 'von', 'auf', 'ist']);
    const words = value => new Set(String(value || '').normalize('NFKC')
        .toLocaleLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(word =>
            !common.has(word)) || []);
    const goalWords = words(state.goal);
    const place = (world.locations || []).find(entry => entry.id === locationId);
    const placeKnowledge = place?.knowledge;
    if (placeKnowledge?.visibility === 'narrator'
        || placeKnowledge?.visibility === 'assigned'
            && !lore?.knowledge(world, npc.id)?.some(fact =>
                fact.source === `location:${locationId}`
                && fact.field === 'description')) return [];
    const witnessed = new Set(beliefs.project(state.observations).active.filter(observation =>
        observation?.sourceType === 'witnessed'
        && observation.evidenceMode === 'direct' && observation.eventId)
        .map(observation => String(observation.eventId)));
    const concealedNames = (world.entities || []).filter(entity =>
        entity?.properties?.hidden === true || session.entityStates?.[entity.id]?.hidden === true)
        .map(entity => objectKey(entity.name)).filter(Boolean);
    const candidates = [];
    for (const source of contextual.evidence(world, session, locationId)) {
        if (source.id.startsWith('author_world_')
            && world.knowledge?.visibility !== 'public') continue;
        if (source.source === 'event'
            && !witnessed.has(String(source.id).replace(/^committed_event_/, '')))
            continue;
        // A scene seen by the player is not automatically witnessed by an NPC.
        if (source.source === 'scene') continue;
        let excerpts;
        if (source.source === 'event') {
            let event;
            try { event = JSON.parse(source.text); } catch { continue; }
            const label = typeof event.item === 'string' ? event.item : '';
            const excerpt = label ? `"item":${JSON.stringify(label)}` : '';
            excerpts = excerpt && source.text.includes(excerpt) ? [excerpt] : [];
        } else excerpts = source.text.split(/(?<=[.!?…])\s+|\n+/u);
        for (const excerpt of excerpts) {
            const text = excerpt.trim();
            if (!text || text.length > 420) continue;
            const normalized = objectKey(text);
            if (concealedNames.some(name => normalized.includes(name))) continue;
            const overlap = [...words(text)].filter(word => goalWords.has(word)).length;
            if (!overlap) continue;
            candidates.push({ id: source.id, source: source.source, text,
                score: overlap * 100 - text.length / 20 });
        }
    }
    return candidates.sort((a, b) => b.score - a.score)
        .slice(0, 3).map(({ id, source, text }) => ({ id, source, text }));
}
function priorityRuleScore(rules, npc, state, world, session) {
    const now = session.worldClock?.absoluteMinutes;
    const minute = Number.isFinite(now) ? ((now % 1440) + 1440) % 1440 : null;
    let score = 0;
    const matched = [];
    const unsupported = [];
    for (const rule of (Array.isArray(rules) ? rules : []).slice(0, 12)) {
        if (rule?.source === 'local_danger') {
            unsupported.push({ source: 'local_danger', reason: 'legacy_location_metric_removed' });
            continue;
        }
        const key = String(rule?.key || '').slice(0, 120);
        const weight = Math.max(-50, Math.min(50, Number(rule?.weight) || 0));
        let value;
        if (rule?.source === 'need') value = (state.needs || npc.needs || {})[key];
        if (rule?.source === 'personality') value = npc.personalityTraits?.[key];
        if (rule?.source === 'relationship') {
            const relation = Object.entries(session.npcRelationships || {})
                .find(([pair]) => pair.split('|').includes(npc.id)
                    && pair.split('|').includes(key))?.[1];
            value = typeof relation === 'number' ? relation : relation?.score;
        }
        if (rule?.source === 'obligation') value = (npc.obligations || [])
            .some(item => (typeof item === 'string' ? item : item?.id) === key);
        if (rule?.source === 'motivation') value = (npc.motivations || {})[key];
        if (rule?.source === 'known_news') value = (session.worldNews || [])
            .slice(-80).some(item => item.id === key
                && (item.knownBy == null || item.knownBy.includes(npc.id)));
        if (rule?.source === 'time_window' && minute !== null) {
            const start = Number(rule.fromMinute), end = Number(rule.toMinute);
            value = Number.isFinite(start) && Number.isFinite(end)
                && (start <= end ? minute >= start && minute <= end
                    : minute >= start || minute <= end);
        }
        const threshold = Number(rule?.atLeast);
        const yes = typeof value === 'boolean' ? value
            : Number.isFinite(Number(value)) && Number(value) >=
                (Number.isFinite(threshold) ? threshold : 1);
        if (yes) { score += weight; matched.push({ source: rule.source, key, weight }); }
    }
    return { score, matched, unsupported };
}
// Reaction rules use the same structured predicates as goal priority rules.
// Observation prose and the underlying event are deliberately not inputs.
function evaluateObservationReactions(npc, world, session, turn) {
    const state = session.entityStates?.[npc?.id];
    if (!state || !Array.isArray(world.reactionRules) || !world.reactionRules.length)
        return { evaluated: 0, added: 0 };
    const seen = new Set(state.reactionProcessedObservationIds || []);
    let evaluated = 0, added = 0;
    for (const observation of beliefs.project(state.observations).active.filter(item =>
        item?.id && (item.eventId || item.deliveryEventId)
        && (item.sourceType === 'witnessed' && item.evidenceMode === 'direct'
            || item.sourceType === 'told' && item.evidenceMode === 'hearsay')
        && Number(item.turn) < turn
        && !seen.has(item.id)).slice(0, 16)) {
        seen.add(observation.id);
        evaluated++;
        for (const rule of world.reactionRules.slice(0, 32)) {
            const on = rule?.on;
            if (!on || typeof on !== 'object' || Array.isArray(on)
                || !Object.keys(on).length || !Object.entries(on).every(([key, value]) =>
                    key === 'tag' ? observation.tags?.includes(value)
                        : ['channel', 'kind', 'sourceType', 'evidenceMode'].includes(key)
                            && observation[key] === value)
                || observation.sourceType === 'told' && on.sourceType !== 'told') continue;
            const when = Array.isArray(rule.when) ? rule.when : [];
            if (when.length > 12 || priorityRuleScore(when, npc, state, world,
                session).matched.length !== when.length) continue;
            const template = typeof rule.goal === 'string'
                ? { goal: rule.goal } : rule.goal;
            const name = String(template?.goal || '').trim().slice(0, 200);
            if (!name || name === state.goal) continue;
            state.goalPool ||= [];
            const existing = state.goalPool.find(entry =>
                (typeof entry === 'string' ? entry : entry?.goal) === name);
            if (existing || (npc.goalPool || []).some(entry =>
                (typeof entry === 'string' ? entry : entry?.goal) === name)
                || name === String(npc.goal || npc.agenda || '').trim()
                || state.goalPool.length >= 20) continue;
            const definition = { goal: name,
                priority: clamp(template.priority ?? 40),
                urgency: clamp(template.urgency ?? 0),
                priorityRules: Array.isArray(template.priorityRules)
                    ? copy(template.priorityRules.slice(0, 12)) : [],
                completion: copy(template.completion),
                sourceObservationId: observation.id,
                sourceEventId: observation.eventId,
                reactionRuleId: String(rule.id || '').slice(0, 100),
                createdTurn: turn };
            const expires = Number(rule.expiresAfterTurns);
            if (Number.isInteger(expires) && expires > 0)
                definition.deadlineTurn = turn + Math.min(expires, 10000);
            state.goalPool.push(definition);
            added++;
        }
    }
    if (evaluated) state.reactionProcessedObservationIds = [...seen];
    return { evaluated, added };
}
const goalDefinition = (npc, goal, state = null) => {
    const primary = String(npc.goal || npc.agenda || '').trim();
    if (goal === primary) return { goal, priority: npc.goalPriority ?? 50,
        urgency: npc.goalUrgency, motivation: npc.goalMotivation,
        priorityRules: npc.goalPriorityRules,
        actionSteps: npc.goalActionSteps, completion: npc.goalCompletion };
    return [...(npc.goalPool || []), ...(state?.goalPool || [])]
        .map(entry => typeof entry === 'string' ? { goal: entry } : entry)
        .find(entry => String(entry?.goal || '').trim() === goal);
};
function snapshotGoal(state) {
    const snapshot = {};
    for (const field of GOAL_FIELDS) if (state[field] !== undefined)
        snapshot[field] = copy(state[field]);
    return snapshot;
}
function rememberNpcGoal(state) {
    if (!state?.goal) return;
    state.goalStates = Object.assign(Object.create(null), state.goalStates || {});
    state.goalStates[state.goal] = snapshotGoal(state);
}
function selectNpcGoal(npc, world, session, turn, context = {}) {
    const state = session.entityStates?.[npc?.id];
    if (!state || state.goalAutonomy === 'paused') return null;
    if (npc.playable === true && !root.HordeNpcPersonality?.config(world, npc).playable) return null;
    const primary = String(npc.goal || npc.agenda || '').trim();
    const personality = root.HordeNpcPersonality;
    const personalityActive = personality?.eligible(world, session, npc);
    const motivations = personalityActive ? personality.evaluate(world, session, npc,
        Number(session.worldClock?.absoluteMinutes) || turn, null, context) : [];
    const personalGoals = personalityActive ? [
        ...(Array.isArray(npc.shortTermGoals) ? npc.shortTermGoals : []).map(goal => ({ goal, priority: 55 })),
        ...(Array.isArray(npc.longTermGoals) ? npc.longTermGoals : []).map(goal => ({ goal, priority: 45 })),
        ...Object.entries(state.personalityState?.developed?.goals || {})
            .filter(([, strength]) => Number(strength) > 0)
            .map(([goal, strength]) => ({ goal, priority: 40 + Math.min(20, Number(strength)) }))] : [];
    const derivedGoals = personalityActive ? motivations.filter(entry =>
        (entry.id.startsWith('need:') || entry.id.startsWith('health:')) && entry.score >= 40)
        .map(entry => ({ goal: entry.goal, priority: 35, motivationDerived: true })) : [];
    const definitions = [{ goal: primary }, ...(npc.goalPool || []), ...(state.goalPool || []),
        ...personalGoals, ...derivedGoals].map(entry => typeof entry === 'string'
        ? { goal: entry } : entry).filter(entry => entry?.goal)
        .filter((entry, index, all) => all.findIndex(other =>
            String(other.goal).trim() === String(entry.goal).trim()) === index);
    // Older timelines stored the first 200 characters of an authored goal.
    // Restore it only when that prefix identifies exactly one full definition.
    const oldGoal = String(state.goal || '').trim();
    if (oldGoal.length === 200) {
        const matches = definitions.filter(entry =>
            String(entry.goal).trim().startsWith(oldGoal));
        if (matches.length === 1 && String(matches[0].goal).trim() !== oldGoal) {
            const fullGoal = String(matches[0].goal).trim();
            state.goalStates = Object.assign(Object.create(null), state.goalStates || {});
            // A second saved record may contain different progress. In that
            // case keep both instead of guessing which history is authoritative.
            if (!Object.hasOwn(state.goalStates, fullGoal)) {
                const saved = copy(state.goalStates[oldGoal] || snapshotGoal(state));
                saved.goal = fullGoal;
                if (saved.goalActionGoal === oldGoal) saved.goalActionGoal = fullGoal;
                if (saved.goalActionProgress?.goal === oldGoal)
                    saved.goalActionProgress.goal = fullGoal;
                state.goalStates[fullGoal] = saved;
                delete state.goalStates[oldGoal];
                state.goal = fullGoal;
                if (state.goalActionGoal === oldGoal) state.goalActionGoal = fullGoal;
                if (state.goalActionProgress?.goal === oldGoal)
                    state.goalActionProgress.goal = fullGoal;
            }
        }
    }
    if (state.goal && !definitions.some(entry => String(entry.goal).trim() === state.goal))
        definitions.unshift({ goal: state.goal });
    rememberNpcGoal(state);
    state.goalStates ||= Object.create(null);
    const options = npcGoalOptions(npc, world, session, context);
    const knownEvents = new Map((session.turnEvents || []).filter(event =>
        event?.id && event.committed === true).map(event => [event.id, event]));
    const adverseEvent = event => !!event && (
        ['threat', 'attack', 'combat', 'loss'].includes(event.type)
        || event.type === 'interaction' && ['threaten', 'attack', 'intimidate'].includes(event.action)
        || event.type === 'quest' && ['failed', 'fail'].includes(event.action)
        || event.type === 'condition' && event.action === 'add'
        || event.type === 'inventory' && ['remove', 'lose'].includes(event.action)
        || event.type === 'status' && ['dead', 'gone'].includes(event.next_status || event.value));
    const profile = personalityActive ? personality.semantic(npc) : null;
    const traits = (profile?.categories?.traits || []).map(entry => entry.value.toLocaleLowerCase());
    const riskDisposition = traits.some(value => /cautious|risk.averse|vorsichtig/.test(value)) ? 1.5
        : traits.some(value => /bold|adventurous|mutig|abenteuerlustig/.test(value)) ? 0.7 : 1;
    const ranks = definitions.slice(0, 20).map((raw, order) => {
        // Keep the full authored identity for scoring and diagnostics. Truncating
        // here made distinct goals with a shared prefix appear as duplicates.
        const goal = String(raw.goal).trim();
        const definition = { ...goalDefinition(npc, goal, state), ...raw };
        const saved = state.goalStates[goal] || {};
        const status = saved.goalStatus || 'active';
        if (['completed', 'failed', 'abandoned'].includes(status)) return null;
        if (definition.deadlineTurn && turn > definition.deadlineTurn) {
            state.goalStates[goal] = { ...saved, goal, goalStatus: 'failed',
                goalResolvedTurn: turn };
            return null;
        }
        const progress = clamp(saved.goalProgress);
        const urgency = clamp(definition.urgency ?? definition.priorityUrgency);
        const priority = clamp(definition.priority ?? (goal === primary ? 50 : 40));
        const deadline = Number(saved.goalDeadlineTurn ?? definition.deadlineTurn);
        const deadlineBoost = Number.isFinite(deadline) && deadline > 0
            ? Math.max(0, 25 - Math.max(0, deadline - turn) * 3) : 0;
        const actionSteps = definition.actionSteps || [];
        const next = actionSteps[saved.goalActionIndex || 0];
        const named = options.some(option => {
            const target = world.locations?.find(item => item.id === option.targetId)
                || world.entities?.find(item => item.id === option.targetId);
            return target?.name?.length >= 3 && goal.toLocaleLowerCase()
                .includes(target.name.toLocaleLowerCase());
        });
        const executable = !!next || named || !!saved.errand || !!saved.goalActionProposal;
        const rules = priorityRuleScore(definition.priorityRules, npc,
            { ...state, ...saved }, world, session);
        const blocked = status === 'blocked' && (!saved.goalActionProgress?.effect ||
            goalStepKey(npc, { effect: saved.goalActionProgress.effect }, world,
                { ...session, entityStates: { ...session.entityStates,
                    [npc.id]: { ...state, ...saved } } }) === saved.goalActionProgress.key);
        const motivation = motivations.find(entry => entry.goal.toLowerCase() === goal.toLowerCase());
        const motivationBoost = motivation ? motivation.score * 0.5 : 0;
        const fear = clamp(state.personalityState?.emotions?.fear?.intensity);
        const riskWeight = personalityActive ? personality.config(world, npc).weights.risk : 0;
        const injury = Math.max(0, ...Object.values(state.healthState?.conditions || {})
            .map(condition => clamp(condition?.severity)));
        const difficulty = clamp(definition.difficulty ?? (goal === primary ? npc.goalDifficulty : null) ?? 0);
        const namedOptions = options.filter(option => {
            const target = world.locations?.find(item => item.id === option.targetId)
                || world.entities?.find(item => item.id === option.targetId);
            return target?.name?.length >= 3 && goal.toLocaleLowerCase()
                .includes(target.name.toLocaleLowerCase());
        });
        const riskMemories = beliefs.project(state.observations).active.filter(entry =>
            entry && (entry.sourceType === 'witnessed' || entry.source === 'witnessed'
                || entry.sourceType === 'reported_news' || entry.source === 'reported_news')
            && namedOptions.some(option => {
                const target = world.locations?.find(item => item.id === option.targetId)
                    || world.entities?.find(item => item.id === option.targetId);
                const event = knownEvents.get(entry.eventId);
                return target?.name && (String(entry.text || '').toLocaleLowerCase()
                    .includes(target.name.toLocaleLowerCase())
                    || event?.location_id === option.targetId || event?.target_id === option.targetId);
            }) && ([entry.kind, ...(entry.tags || [])].some(tag =>
                /^(danger|threat|injury|loss|dangerous|bedrohung|gefahr|verletzung|verlust)$/i.test(String(tag)))
                || adverseEvent(knownEvents.get(entry.eventId))))
            .slice(-3);
        const knownRisk = riskMemories.reduce((highest, entry) => Math.max(highest,
            70 * Math.max(0, Math.min(1, Number(entry.confidence ?? 1)))), 0);
        const riskPenalty = Math.max(fear, injury, knownRisk) * difficulty / 100
            * riskWeight * riskDisposition;
        const score = priority + urgency * 0.6 + deadlineBoost + rules.score + motivationBoost
            + progress * 0.04 + (goal === state.goal ? 8 : 0)
            - riskPenalty - (blocked ? 120 : 0) - (!executable ? 12 : 0);
        return { goal, definition, saved, status, score, order, blocked,
            factors: { priority, urgency, deadlineBoost, progress,
                ruleScore: rules.score, matchedRules: rules.matched,
                unsupportedRules: rules.unsupported,
                currentBonus: goal === state.goal ? 8 : 0, executable, blocked,
                motivationBoost, motivation: motivation || null,
                riskPenalty, fear, injury, knownRisk,
                riskMemoryIds: riskMemories.map(entry => entry.eventId || entry.id),
                difficulty, riskWeight, riskDisposition } };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.order - b.order);
    const winner = ranks[0];
    state.goalSelection = { turn, selectedGoal: winner?.goal || '',
        candidates: ranks.slice(0, 5).map(entry => ({ goal: entry.goal,
            score: entry.score, factors: entry.factors })) };
    if (!winner || winner.goal === state.goal) return winner || null;
    const current = ranks.find(entry => entry.goal === state.goal);
    const personalitySettings = personalityActive ? personality.config(world, npc) : null;
    const commitmentUntil = Number(state.personalityState?.goalCommitmentUntil) || 0;
    if (current && (winner.score < current.score + (personalitySettings?.switchMargin ?? 4)
        || Number(session.worldClock?.absoluteMinutes) < commitmentUntil)) {
        state.goalSelection.selectedGoal = current.goal;
        return current;
    }
    if (personalityActive) state.personalityState.goalCommitmentUntil =
        (Number(session.worldClock?.absoluteMinutes) || 0) + personalitySettings.commitmentMinutes;
    if (state.goal && state.goalStates[state.goal]?.goalStatus === 'active') {
        state.goalStates[state.goal].goalStatus = 'interrupted';
        const progressState = state.goalStates[state.goal].goalActionProgress;
        if (progressState && progressState.status !== 'interrupted') {
            progressState.resumeStatus = progressState.status;
            progressState.status = 'interrupted';
        }
    }
    for (const field of GOAL_FIELDS) delete state[field];
    Object.assign(state, copy(winner.saved));
    state.goal = winner.goal;
    state.goalDerivedFromMotivation = winner.definition.motivationDerived === true;
    state.goalStatus = ['interrupted', 'blocked'].includes(state.goalStatus)
        ? 'active' : (state.goalStatus || 'active');
    if (state.goalActionProgress?.status === 'interrupted') {
        state.goalActionProgress.status = state.goalActionProgress.resumeStatus || 'proposed';
        delete state.goalActionProgress.resumeStatus;
    }
    state.goalProgress ??= 0;
    state.goalDifficulty ??= clamp(winner.definition.difficulty ?? 50);
    state.goalAutonomy ||= winner.definition.autonomy || 'medium';
    state.goalMotivation ||= winner.definition.motivation || '';
    state.goalSteps ||= (winner.definition.steps || []).slice(0, 20);
    state.goalStepIndex ??= 0;
    state.goalStepReported ??= -1;
    state.goalActionIndex ??= 0;
    state.goalCompletion ||= copy(winner.definition.completion);
    state.goalDeadlineTurn ??= winner.definition.deadlineTurn;
    return winner;
}

// Shared doors can change after an agent has proposed a route. A closed,
// unlocked door permits passage. The movement executor checks keys and access.
function npcRouteLocked(exit, world, session, fromId, toId) {
    if (!exit?.doorId || world.sandboxConfig?.doorAccess === false) return false;
    const saved = session.unlockedExits?.[exit.doorId];
    if (saved === 'sealed') return true;
    if (exit.physicalDoor === false || saved === true || saved === 'closed') return false;
    if (saved === 'locked') return true;
    if (['locked', 'sealed'].includes(exit.doorInitialState) || exit.lockState === 'sealed') return true;
    if (exit.lockState !== 'locked' && ['closed', 'open'].includes(exit.doorInitialState)) return false;
    return lore.exitLock(exit, session, fromId, toId).currentState === 'locked';
}

// A decision is an ordinary goal step plus its provenance. The catalogue is
// deliberately limited to facts available at the actor's current place.
function npcGoalOptions(npc, world, session, context = {}) {
    const actor = npc?.id, state = session.entityStates?.[actor];
    const place = state?.location;
    if (!actor || !place) return [];
    const options = [];
    const add = (label, type, payload, targetId, prerequisites = []) => options.push({
        label, effect: { type, payload }, targetId, prerequisites,
        source: 'npc_local_state', goal: state.goal, actorId: actor
    });
    const current = world.locations?.find(item => item.id === place);
    for (const exit of current?.exits || []) {
        const target = world.locations?.find(item => item.id ===
            (typeof exit === 'string' ? exit : exit.targetLocationId || exit.to));
        if (!target || context.knowsPlace?.(actor, target.id) === false) continue;
        const closedDoor = npcRouteLocked(exit, world, session, place, target.id);
        if (!closedDoor) add(`go to ${target.name || target.id}`, 'actor_move',
            { actor_id: actor, to_location_id: target.id }, target.id,
            ['known_route', 'access', 'travel_time']);
        if (closedDoor)
            add(`open ${exit.doorId}`, 'interactable_transition',
                { actor_id: actor, target_id: exit.doorId, to_state: 'open' },
                exit.doorId, ['adjacent_door', 'required_item', 'access']);
    }
    const held = (state.inventory || []).map(entry => {
        const key = typeof entry === 'string' ? entry : entry?.id || entry?.name;
        return (world.entities || []).find(item => item.type === 'item'
            && (item.id === key || item.name === key));
    }).filter(Boolean).filter((item, index, all) => all.findIndex(other =>
        other.id === item.id) === index);
    const localAnchors = (world.entities || []).filter(item => item.type !== 'item'
        && item.type !== 'npc' && item.id && (session.entityStates?.[item.id]?.location
            || item.locationId || item.location || item.startLocation) === place
        && session.entityStates?.[item.id]?.reachable !== false
        && item.properties?.reachable !== false).slice(0, 4);
    const presentActors = (world.entities || []).filter(item => item.type === 'npc'
        && item.id !== actor && session.entityStates?.[item.id]?.location === place)
        .slice(0, 4);
    if (session.playerLocation === place) presentActors.push({ id: 'player', name: 'player' });
    for (const item of held.slice(0, 4)) {
        add(`put down ${item.name || item.id}`, 'item_transfer',
            { actor_id: actor, item_id: item.id, from_id: actor, to_id: place },
            item.id, ['owned', 'reachable']);
        for (const anchor of localAnchors)
            add(`place ${item.name || item.id} on ${anchor.name || anchor.id}`,
                'item_transfer', { actor_id: actor, item_id: item.id,
                    from_id: actor, to_id: place, anchor_id: anchor.id,
                    relation: 'on' }, anchor.id, ['owned', 'local_anchor']);
        for (const recipient of presentActors)
            add(`give ${item.name || item.id} to ${recipient.name || recipient.id}`,
                'item_transfer', { actor_id: actor, item_id: item.id,
                    from_id: actor, to_id: recipient.id }, recipient.id,
                ['owned', 'recipient_present']);
    }
    for (const item of world.entities || []) {
        if (item.type !== 'item') continue;
        const itemState = session.entityStates?.[item.id];
        const location = itemState?.location ?? item.locationId ?? item.location;
        const opened = id => !id || (() => {
            const barrier = world.entities?.find(candidate => candidate.id === id);
            return !!barrier && ['open', 'removed', 'cleared', 'broken'].includes(
                session.entityStates?.[id]?.interactableState
                || barrier.interactable?.initialState);
        })();
        if (location !== place || itemState?.expired
            || !opened(itemState?.containerId || item.properties?.containerId)
            || !opened(itemState?.blockedBy || item.properties?.blockedBy)
            || itemState?.reachable === false
            || itemState?.hidden === true || item.properties?.hidden === true
            || item.properties?.reachable === false) continue;
        add(`take ${item.name || item.id}`, 'item_transfer',
            { actor_id: actor, item_id: item.id, from_id: place, to_id: actor },
            item.id, ['observed_local_item', 'reachable', 'unowned']);
        for (const anchor of localAnchors) if (anchor.id !== (itemState?.anchorId
            || item.properties?.anchorId))
            add(`move ${item.name || item.id} onto ${anchor.name || anchor.id}`,
                'item_transfer', { actor_id: actor, item_id: item.id,
                    from_id: place, to_id: place, anchor_id: anchor.id,
                    relation: 'on' }, anchor.id, ['observed_local_item', 'local_anchor']);
    }
    for (const entity of (world.entities || []).filter(entry =>
        entry.type === 'interactable' && entry.id
        && (session.entityStates?.[entry.id]?.location
            ?? entry.locationId ?? entry.startLocation) === place
        && session.entityStates?.[entry.id]?.hidden !== true
        && entry.properties?.hidden !== true
        && session.entityStates?.[entry.id]?.reachable !== false
        && entry.properties?.reachable !== false).slice(0, 8)) {
        const currentState = session.entityStates?.[entity.id]?.interactableState
            || entity.interactable?.initialState || 'unknown';
        for (const transition of (entity.interactable?.transitions || []).filter(entry =>
            entry.from === currentState).slice(0, 4))
            add(`set ${entity.name || entity.id} to ${transition.to}`,
                'interactable_transition', { actor_id: actor,
                    target_id: entity.id, to_state: transition.to }, entity.id,
                ['observed_local_object', 'reachable', 'allowed_transition']);
    }
    // Optional NPC metadata belongs to the registered effect. A provider must
    // supply local candidates and a matching event witness; the linked reducer
    // remains the final authority for permissions and resource use.
    for (const descriptor of registry.technicalEffects.values()) {
        if (!descriptor.npcAction || typeof descriptor.npcAction.options !== 'function') continue;
        const candidates = descriptor.npcAction.options({ npc, world, session,
            locationId: place, context }) || [];
        for (const candidate of candidates.slice(0, 16)) {
            if (!candidate?.payload || candidate.payload.actor_id !== actor) continue;
            add(String(candidate.label || descriptor.name), descriptor.name,
                candidate.payload, candidate.targetId || '',
                candidate.prerequisites || []);
        }
    }
    return options;
}

function decideNpcGoalStep(npc, world, session, context = {}) {
    const state = session.entityStates?.[npc?.id];
    if (!state?.goal || state.goalStatus !== 'active') return null;
    const options = npcGoalOptions(npc, world, session, context);
    const pending = state.goalActionProposal;
    if (pending?.goal === state.goal) {
        if (pending.contextualAuthorization || pending.discoveryRequest)
            return { label: pending.label, effect: pending.effect,
                targetId: pending.effect.payload.item_id
                    || pending.effect.payload.target_id || pending.effect.payload.id,
                source: pending.source || 'world_agent',
                contextualAuthorization: pending.contextualAuthorization,
                discoveryRequest: pending.discoveryRequest };
        const selected = options.find(option => option.effect.type === pending.effect?.type
            && JSON.stringify(option.effect.payload) === JSON.stringify(pending.effect?.payload));
        if (selected) return { ...selected,
            source: pending.source || 'world_agent', reason: pending.reason || '' };
    }
    if (state.goalLastAction?.goal === state.goal
        && state.goalLastAction.effect?.type === 'item_transfer'
        && npcGoalStepSatisfied(npc, { effect: state.goalLastAction.effect },
            world, session)) return null;
    // Exact named targets offer a deterministic choice without interpreting
    // arbitrary language as a promise of success. Ambiguity waits for the agent.
    const goal = state.goal.normalize('NFKC').toLocaleLowerCase();
    const matches = options.filter(option => {
        const target = world.locations?.find(item => item.id === option.targetId)
            || world.entities?.find(item => item.id === option.targetId);
        const name = String(target?.name || '').normalize('NFKC').toLocaleLowerCase();
        return name.length >= 3 && goal.includes(name);
    }).filter(option => option.effect.type !== 'interactable_transition');
    if (matches.length === 1) return { ...matches[0], source: 'exact_named_target' };
    // The noun identifies the object; the verb identifies the operation on it.
    // Never choose a different operation merely because it names the same item.
    const verb = goal.match(/^(consume|eat|drink|take|pick up|drop|put down|give|move|go to)\b/u)?.[1];
    const action = verb === 'eat' || verb === 'drink' ? 'consume' : verb === 'drop' ? 'put down' : verb;
    const intended = action && matches.filter(option => option.label.toLocaleLowerCase().startsWith(`${action} `));
    return intended?.length === 1 ? { ...intended[0], source: 'exact_named_target' } : null;
}

function acceptNpcGoalProposal(npc, proposal, world, session, context = {}) {
    const state = session.entityStates?.[npc?.id];
    if (!state?.goal || !['active', 'waiting'].includes(state.goalStatus)
        || proposal?.goal !== state.goal || proposal?.npc_id !== npc.id) return false;
    let selected = npcGoalOptions(npc, world, session, context).find(option =>
        option.effect.type === proposal.effect?.type
        && JSON.stringify(option.effect.payload) === JSON.stringify(proposal.effect?.payload));
    const locationId = state.location;
    if (!selected && proposal.object_assessment
        && context.allowObjectEvidence !== false
        && ['item_transfer', 'interactable_transition'].includes(proposal.effect?.type)) {
        const assessment = proposal.object_assessment;
        const allowedEvidence = npcObjectEvidence(npc, world, session);
        const decision = contextual.resolve(assessment, { input: state.goal,
            target: assessment.name, world, session, locationId,
            allowedEvidence });
        if (decision.status === 'existing') {
            selected = npcGoalOptions(npc, world, session, context).find(option =>
                option.effect.type === proposal.effect.type
                && (proposal.effect.type === 'item_transfer'
                    ? option.effect.payload.item_id === decision.objectId
                        && option.effect.payload.to_id === npc.id
                    : option.effect.payload.target_id === decision.objectId
                        && option.effect.payload.to_state === assessment.desired_state));
        } else if (decision.kind === 'item' && decision.status === 'established'
            && proposal.effect.type === 'item_transfer'
            && assessment.operation === 'take' && !assessment.desired_state) {
            selected = { label: String(proposal.label || state.goal).slice(0, 160),
                effect: { type: 'item_transfer', payload: { actor_id: npc.id,
                    item_id: decision.objectId, from_id: locationId, to_id: npc.id } },
                targetId: decision.objectId,
                contextualAuthorization: { proposal: assessment, input: state.goal,
                    target: assessment.name, locationId } };
        } else if (decision.kind === 'interactable' && decision.status === 'established'
            && proposal.effect.type === 'interactable_transition'
            && assessment.operation === 'manipulate' && decision.desiredState) {
            selected = { label: String(proposal.label || state.goal).slice(0, 160),
                effect: { type: 'interactable_transition', payload: {
                    actor_id: npc.id, target_id: decision.objectId,
                    to_state: decision.desiredState } },
                targetId: decision.objectId,
                contextualAuthorization: { proposal: assessment, input: state.goal,
                    target: assessment.name, locationId } };
        }
    }
    if (!selected && proposal.discovery_request && proposal.effect?.type === 'item_introduce') {
        const request = proposal.discovery_request;
        const name = String(request.name || '').trim().slice(0, 160);
        const containerId = String(request.container_id || '');
        const container = containerId && world.entities?.find(item => item.id === containerId);
        const local = container && (session.entityStates?.[containerId]?.location
            ?? container.locationId ?? container.startLocation) === locationId;
        if (name && name.length >= 2
            && objectKey(state.goal).includes(objectKey(name))
            && (!containerId || local)) {
            const slug = name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '').slice(0, 40) || 'object';
            const id = `discovery_${stableHash(`${world.id}|${session.id}|${locationId}|${objectKey(name)}|${containerId}`)}_${slug}`
                .slice(0, 119);
            selected = { label: String(proposal.label || state.goal).slice(0, 160),
                effect: { type: 'item_introduce', payload: { id, name,
                    actor_id: npc.id, location_id: locationId, cause: 'discovery',
                    ...(containerId ? { container_id: containerId } : {}) } },
                targetId: id, discoveryRequest: { name, containerId } };
        }
    }
    if (!selected) return false;
    const old = state.goalActionProgress;
    if (old?.status === 'blocked'
        && old.key === goalStepKey(npc, selected, world, session)
        && JSON.stringify(old.effect) === JSON.stringify(selected.effect)) return false;
    state.goalActionProposal = { goal: state.goal, effect: selected.effect,
        label: selected.label,
        source: 'world_agent', reason: String(proposal.reason || '').slice(0, 200),
        ...(selected.contextualAuthorization
            ? { contextualAuthorization: selected.contextualAuthorization } : {}),
        ...(selected.discoveryRequest ? { discoveryRequest: selected.discoveryRequest } : {}) };
    state.goalActionProgress = { npcId: npc.id, goal: state.goal,
        effect: selected.effect, actorId: npc.id, targetId: selected.targetId,
        status: 'proposed', key: goalStepKey(npc, selected, world, session) };
    state.goalBlockedReason = '';
    delete state.goalWaitStatus;
    state.goalStatus = 'active';
    return true;
}

// Only facts that can invalidate this actor's next step belong in the retry
// key. It is saved with the goal, so a blocked action stays quiet across reloads
// and becomes eligible again when the local world actually changes.
function goalStepKey(npc, step, world, session) {
    const actor = npc?.id, state = session.entityStates?.[actor] || {};
    const effect = step?.effect || {}, payload = effect.payload || {};
    const place = world.locations?.find(item => item.id === state.location);
    const target = session.entityStates?.[payload.item_id || payload.target_id
        || payload.container_id] || {};
    const exit = (place?.exits || []).find(item => typeof item === 'object'
        && ((payload.target_id && item.doorId === payload.target_id)
            || (payload.to_location_id && (item.targetLocationId || item.to) === payload.to_location_id)));
    return JSON.stringify({ goal: state.goal, effect, location: state.location,
        inventory: state.inventory, target, exit,
        doorState: exit?.doorId ? session.unlockedExits?.[exit.doorId] ?? null : null });
}

function npcGoalStepSatisfied(npc, step, world, session) {
    const state = session.entityStates?.[npc?.id], effect = step?.effect;
    const payload = effect?.payload || {};
    if (!state || payload.actor_id !== npc.id) return false;
    if (effect.type === 'actor_move')
        return state.location === payload.to_location_id;
    if (effect.type === 'interactable_transition')
        return session.entityStates?.[payload.target_id]?.interactableState
            === payload.to_state || payload.to_state === 'open'
            && session.unlockedExits?.[payload.target_id] === true;
    if (effect.type === 'item_transfer' && payload.to_id === npc.id) {
        const item = world.entities?.find(entry => entry.id === payload.item_id);
        return (state.inventory || []).some(entry => [
            typeof entry === 'string' ? entry : entry.id,
            typeof entry === 'string' ? entry : entry.name
        ].includes(payload.item_id) || !!item && [
            typeof entry === 'string' ? entry : entry.name
        ].includes(item.name));
    }
    if (effect.type === 'item_transfer') {
        const itemState = session.entityStates?.[payload.item_id];
        if (world.locations?.some(place => place.id === payload.to_id))
            return itemState?.location === payload.to_id
                && Number(itemState.quantity ?? 1) > 0
                && (!payload.container_id || itemState.containerId === payload.container_id)
                && (!payload.anchor_id || itemState.anchorId === payload.anchor_id
                    && (itemState.spatialRelation || 'on') === (payload.relation || 'on'));
        const destination = payload.to_id === 'player'
            ? session.inventory : session.entityStates?.[payload.to_id]?.inventory;
        return Array.isArray(destination) && destination.some(entry =>
            (typeof entry === 'string' ? entry : entry.id) === payload.item_id);
    }
    const satisfied = registry.technicalEffects.get(effect.type)?.npcAction?.satisfied;
    if (typeof satisfied === 'function') return !!satisfied({ npc, step, world, session });
    return false;
}

function inspectNpcGoalStep(npc, step, world, session, simulationMinute, context = {}) {
    const state = session.entityStates?.[npc?.id];
    if (!state?.goal || !step) return { ok: false, reason: 'missing_goal_step' };
    const previous = state.goalActionProgress;
    if (previous?.goal === state.goal && previous.lastCheckedMinute === simulationMinute)
        return { ok: false, reason: 'already_checked_this_minute' };
    const key = goalStepKey(npc, step, world, session);
    if (previous?.goal === state.goal && previous.status === 'blocked'
        && previous.key === key && JSON.stringify(previous.effect) === JSON.stringify(step.effect))
        return { ok: false, reason: 'unchanged_blockage', key };
    if (step.source && !step.contextualAuthorization && !step.discoveryRequest
        && !npcGoalOptions(npc, world, session, context).some(option =>
        option.effect.type === step.effect?.type
        && JSON.stringify(option.effect.payload) === JSON.stringify(step.effect?.payload)))
        return { ok: false, reason: 'stale_goal_proposal', key };
    return { ok: true, key };
}

function recordNpcGoalStep(npc, step, session, simulationMinute, inspection, result) {
    const state = session.entityStates?.[npc.id];
    if (!state) return;
    state.goalActionProgress = { npcId: npc.id, goal: state.goal,
        index: state.goalActionIndex || 0, effect: step.effect,
        actorId: npc.id, targetId: step.targetId || step.effect?.payload?.target_id
            || step.effect?.payload?.item_id || step.effect?.payload?.to_location_id || '',
        status: result.ok ? 'executed' : 'blocked',
        lastResult: result.ok ? 'confirmed' : result.reason,
        blockedReason: result.ok ? '' : result.reason,
        lastCheckedTurn: session.turnCount, lastCheckedMinute: simulationMinute, key: inspection.key,
        eventId: result.ok ? result.event?.id || '' : '' };
}

function relevantNpcMemories(state, news, npcId, options = [], limit = 3) {
    const common = new Set(['the', 'and', 'for', 'with', 'from', 'this',
        'that', 'was', 'are', 'ist', 'und', 'der', 'die', 'das', 'ein', 'eine',
        'den', 'dem', 'des', 'von', 'mit', 'auf']);
    const words = value => new Set(String(value || '').normalize('NFKC')
        .toLocaleLowerCase().match(/[\p{L}\p{N}_]{3,}/gu)?.filter(word =>
            !common.has(word)) || []);
    const topic = words([state.goal, state.goalMotivation,
        ...options.map(option => `${option.label} ${option.targetId || ''}`)].join(' '));
    const observations = beliefs.project(state.observations).active.slice(-80).map((item, index) => ({
        item, source: 'observation', order: index + 80,
        text: typeof item === 'string' ? item : item.text || '' }));
    const knownNews = (news || []).filter(item => Array.isArray(item.knownBy)
        && item.knownBy.includes(npcId)).slice(-80).map((item, index) => ({
        item, source: 'report', order: index + 80, text: item.text || '' }));
    const rank = entries => entries.map(entry => {
        const overlap = [...words(entry.text)].filter(word => topic.has(word)).length;
        const confidence = Number(entry.item?.confidence);
        return { ...entry, score: overlap * 10 + entry.order / 1000
            + (Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0) };
    }).sort((a, b) => b.score - a.score || b.order - a.order)
        .slice(0, limit).map(({ item, source, text }) => ({
            ...(item && typeof item === 'object' ? item : {}), text,
            source: source === 'report' ? 'reported_news'
                : item?.source || 'observation' }));
    return { observations: rank(observations), knownNews: rank(knownNews) };
}

function goalCompletionProof(npc, step, world, session, event) {
    const state = session.entityStates?.[npc.id];
    const rule = state?.goalCompletion || (state?.goal === String(npc.goal || npc.agenda || '').trim()
        ? npc.goalCompletion : null);
    if (!state?.goal || !event?.id || event.actor_id !== npc.id) return null;
    // Rules describe verified state or a witnessed event. They cannot apply an
    // effect; callers evaluate them only after the linked executor commits.
    const matches = condition => {
        if (!condition || typeof condition !== 'object') return false;
        if (Array.isArray(condition.all)) return condition.all.length > 0
            && condition.all.every(matches);
        if (Array.isArray(condition.any)) return condition.any.length > 0
            && condition.any.some(matches);
        if (condition.type === 'deliver_to_player')
            return event.type === 'inventory' && event.action === 'give' && event.from_id === npc.id
                && event.item_id === condition.itemId && event.to_id === 'player'
                && session.playerLocation === condition.room && state.location === condition.room
                && npcGoalStepSatisfied(npc,step,world,session);
        if (condition.type === 'actor_location')
            return state.location === condition.locationId;
        if (condition.type === 'inventory_contains')
            return (state.inventory || []).some(item => {
                const wanted = world.entities?.find(entity => entity.id === condition.itemId);
                return [typeof item === 'string' ? item : item.id,
                    typeof item === 'string' ? item : item.name]
                    .includes(condition.itemId)
                    || !!wanted && [typeof item === 'string' ? item : item.name]
                        .includes(wanted.name);
            });
        if (condition.type === 'exit_open')
            return session.unlockedExits?.[condition.doorId] === true;
        if (condition.type === 'confirmed_event')
            return event.type === condition.eventType
                && (!condition.targetId || event.target_id === condition.targetId
                    || event.item === condition.targetId);
        return false;
    };
    if (rule && matches(rule)) return { eventId: event.id, condition: rule };
    if (rule) return null;
    // Legacy authored sequences retain their final confirmed action as proof.
    const authoredSteps = goalDefinition(npc, state.goal, state)?.actionSteps;
    if (authoredSteps?.length
        && state.goalActionIndex === authoredSteps.length)
        return { eventId: event.id, condition: { type: 'authored_final_step' } };
    const target = world.locations?.find(place => place.id === state.location);
    if (step.effect?.type === 'actor_move' && target?.name?.length >= 3
        && state.goal.toLocaleLowerCase().includes(target.name.toLocaleLowerCase()))
        return { eventId: event.id, condition:
            { type: 'actor_location', locationId: state.location } };
    return null;
}

// Authored NPC plans contain only ordinary, state-changing linked operations.
// Each tick attempts one step against the current world; a blocked step stays pending.
function executeNpcGoalStep(npc, step, world, session, context = {}) {
    const actor = npc?.id;
    const effect = step?.effect;
    const payload = effect?.payload;
    const location = session.entityStates?.[actor]?.location;
    if (!actor || !location || !payload || typeof payload !== 'object'
        || Array.isArray(payload) || payload.actor_id !== actor
        || !(['item_transfer', 'item_introduce', 'interactable_transition', 'actor_move'].includes(effect.type)
            || !!registry.technicalEffects.get(effect.type)?.npcAction?.event))
        return { ok: false, reason: 'invalid_goal_action' };
    if (effect.type === 'item_introduce' && (!step.discoveryRequest
        || payload.cause !== 'discovery' || payload.location_id !== location
        || payload.id !== step.targetId))
        return { ok: false, reason: 'invalid_goal_discovery' };
    if (effect.type === 'item_transfer'
        && payload.from_id !== location && payload.from_id !== actor)
        return { ok: false, reason: 'invalid_goal_transfer' };
    if (effect.type === 'actor_move'
        && (payload.mode || payload.companion_ids?.length || !payload.to_location_id))
        return { ok: false, reason: 'invalid_goal_move' };
    if (effect.type === 'interactable_transition'
        && (!payload.target_id || !payload.to_state))
        return { ok: false, reason: 'invalid_goal_transition' };
    const actionId = `npc_goal_${actor}_${context.simulationMinute ?? session.turnCount ?? 1}_${
        session.entityStates?.[actor]?.goalActionIndex || 0}`;
    const passageId = `${actionId}_passage`;
    const event = { id: `${actionId}_event`, action_id: actionId,
        passage_id: passageId, actor_id: actor, status: 'completed' };
    if (effect.type === 'item_transfer') Object.assign(event,
        { type: 'inventory', action: payload.to_id === actor ? 'pickup'
            : payload.to_id === location ? 'place' : 'give', item: payload.item_id,
            item_id: payload.item_id, from_id: payload.from_id, to_id: payload.to_id,
            ...(payload.anchor_id ? { anchor_id: payload.anchor_id, relation: payload.relation || 'on' } : {}),
            ...(payload.container_id ? { container_id: payload.container_id } : {}) });
    if (effect.type === 'item_introduce') Object.assign(event,
        { type: 'discovery', target_id: payload.id, item: payload.name });
    if (effect.type === 'interactable_transition') Object.assign(event,
        { type: 'environment', target_id: payload.target_id, action: payload.to_state });
    if (effect.type === 'actor_move') Object.assign(event,
        { type: 'movement', from_location_id: location,
            to_location_id: payload.to_location_id });
    const extension = registry.technicalEffects.get(effect.type)?.npcAction;
    if (extension) Object.assign(event, extension.event({ npc, step, world,
        session, locationId: location }) || {});
    // Extension metadata may add witness fields, but cannot change provenance.
    Object.assign(event, { id: `${actionId}_event`, action_id: actionId,
        passage_id: passageId, actor_id: actor, status: 'completed' });
    const authorization = step.contextualAuthorization;
    const evidence = authorization ? npcObjectEvidence(npc, world, session) : null;
    if (authorization && (authorization.locationId !== location
        || !evidence.some(source => source.id === authorization.proposal.evidence_id
            && source.text.includes(authorization.proposal.evidence_quote))))
        return { ok: false, reason: 'npc_object_evidence_changed' };
    const introduction = authorization && ['item_transfer', 'interactable_transition']
        .includes(effect.type)
        ? { id: payload.item_id || payload.target_id, name: authorization.proposal.name,
            location_id: location, actor_id: actor,
            kind: effect.type === 'item_transfer' ? 'item' : 'interactable',
            state_family: effect.type === 'item_transfer' ? 'none'
                : ['open', 'closed'].includes(payload.to_state) ? 'closure'
                    : ['on', 'off'].includes(payload.to_state) ? 'power' : 'custom' }
        : null;
    const introductionEvent = introduction ? { id: `${actionId}_discovery`,
        action_id: actionId, passage_id: passageId, actor_id: actor,
        status: 'completed', type: 'discovery', target_id: introduction.id,
        item: introduction.name } : null;
    const plan = { actions: [{ action_id: actionId, kind: 'physical',
        status: 'resolved', request: String(step.label || effect.type),
        response_id: passageId, action_effects: { [effect.type]: [payload],
            ...(introduction ? { contextual_object_introduce: [introduction] } : {}) } }],
    events: [...(introductionEvent ? [introductionEvent] : []), event],
    narrative: [{ id: passageId, action_id: actionId,
        text: String(step.label || effect.type) }] };
    const result = linked.executeLinkedActions(plan, world, session,
        { ...context, requireEffectWitnesses: true,
            ...(introduction ? { contextualObjectAuthorizations: new Map([
                [introduction.id, { ...authorization, allowedEvidence: evidence }]]) } : {}) });
    if (effect.type === 'item_introduce' && result.ok
        && result.outcomes.get(actionId) === 'failed')
        return { ok: false, reason: 'discovery_not_found',
            candidate: result.working.prepare() };
    if (!result.ok || result.outcomes.get(actionId) !== 'succeeded'
        || result.verifiedEffects.length !== 1
        || result.verifiedEffects[0].effects?.length !== (introduction ? 2 : 1)
        || !result.verifiedEvents.some(proof => proof.id === event.id))
        return { ok: false, reason: result.outcomes?.get(actionId) === 'blocked'
            ? 'goal_action_blocked' : result.errors?.[0]?.reason || 'goal_action_blocked',
            detail: result.blockedReasons?.get(actionId)
                || result.actionFailures?.find(item => item.action_id === actionId)?.reason
                || result.errors?.[0]?.reason || '' };
    // Keep the authored stock reference for goal completion, but record the
    // actual unit in the event history used for custody and eyewitnesses.
    const split = result.confirmedEffects?.find(effect => effect.action_id === actionId
        && effect.type === 'item_transfer')?.split_instances?.[0];
    const events = split ? result.verifiedEvents.map(proof => proof.id === event.id
        ? { ...proof, item_id: split.id, item: split.id } : proof) : result.verifiedEvents;
    return { ok: true, candidate: result.working.prepare(), event, events };
}
const api = { executeNpcGoalStep, npcGoalOptions, decideNpcGoalStep,
    selectNpcGoal, rememberNpcGoal, goalDefinition, evaluateObservationReactions,
    acceptNpcGoalProposal, goalStepKey, inspectNpcGoalStep, recordNpcGoalStep,
    relevantNpcMemories, npcObjectEvidence, goalCompletionProof,
    npcGoalStepSatisfied };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.HordeNpcGoalActions = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
