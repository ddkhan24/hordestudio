/* Timeline-owned NPC health. All rules are authored data, not species assumptions. */
(function (root) {
'use strict';
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, number(value)));
const defaultRules = Object.freeze({
    weakness: { need: 'sustenance', cause: 'hunger', threshold: 65, exposureMinutes: 360, progressionPerHour: 1, recoveryPerHour: 2, recoveryBelow: 45, kind: 'physical' },
    malnutrition: { need: 'sustenance', cause: 'hunger', threshold: 85, exposureMinutes: 2880, progressionPerHour: 0.3, recoveryPerHour: 0.4, recoveryBelow: 40, kind: 'illness' },
    dehydration: { need: 'sustenance', cause: 'thirst', threshold: 70, exposureMinutes: 240, progressionPerHour: 1.5, recoveryPerHour: 2, recoveryBelow: 40, kind: 'physical' },
    hypothermia: { need: 'comfort', cause: 'cold', threshold: 70, exposureMinutes: 240, progressionPerHour: 1, recoveryPerHour: 2, recoveryBelow: 45, kind: 'physical' },
    frostbite: { need: 'comfort', cause: 'cold', threshold: 90, exposureMinutes: 720, progressionPerHour: 0.5, recoveryPerHour: 0.15, recoveryBelow: 35, kind: 'injury' },
    overheating: { need: 'comfort', cause: 'heat', threshold: 70, exposureMinutes: 240, progressionPerHour: 1, recoveryPerHour: 2, recoveryBelow: 45, kind: 'physical' },
    exhaustion: { need: 'rest', cause: 'fatigue', threshold: 75, exposureMinutes: 360, progressionPerHour: 1, recoveryPerHour: 2, recoveryBelow: 40, kind: 'physical' },
    physicalStrain: { need: 'rest', cause: 'physicalExhaustion', threshold: 75, exposureMinutes: 240, progressionPerHour: 1, recoveryPerHour: 1, recoveryBelow: 40, kind: 'injury' },
    illnessRisk: { need: 'comfort', cause: 'hygiene', threshold: 80, exposureMinutes: 1440, progressionPerHour: 0.4, recoveryPerHour: 1, recoveryBelow: 40, kind: 'risk' },
    painImpairment: { need: 'comfort', cause: 'pain', threshold: 70, exposureMinutes: 180, progressionPerHour: 1, recoveryPerHour: 1, recoveryBelow: 40, kind: 'physical' }
});
const defaultInfluences = Object.freeze({ illness: { need: 'rest', cause: 'fatigue', perSeverityHour: 0.02 },
    injury: { need: 'comfort', cause: 'pain', perSeverityHour: 0.02 },
    fever: { need: 'sustenance', cause: 'thirst', perSeverityHour: 0.03 },
    physical: { need: 'rest', cause: 'physicalExhaustion', perSeverityHour: 0.01 } });
function defaultProfile(enabled = true) {
    return { enabled, initialHealth: 100, recoveryMultiplier: 1, sensitivity: 1, resistances: {}, immunities: [],
        disabledConditions: [], initialConditions: [], mortality: { enabled: false, threshold: 0 },
        incapacitation: { enabled: false, threshold: 10 }, environmentalTolerances: {},
        rules: structuredClone(defaultRules), influences: structuredClone(defaultInfluences) };
}
function normalizeProfile(raw, world = {}) {
    const defaults = defaultProfile(world.settings?.npcHealthEnabled === true);
    const source = { ...object(world.settings?.npcHealthProfile), ...object(raw) };
    const rules = { ...defaults.rules, ...object(world.settings?.npcHealthProfile?.rules), ...object(raw?.rules) };
    const profile = {
        ...defaults, enabled: source.enabled == null ? defaults.enabled : source.enabled === true,
        initialHealth: clamp(source.initialHealth == null ? 100 : source.initialHealth),
        sensitivity: Math.max(0, number(source.sensitivity, 1)),
        recoveryMultiplier: Math.max(0, number(source.recoveryMultiplier, 1)),
        resistances: object(source.resistances), immunities: Array.isArray(source.immunities) ? source.immunities : [],
        disabledConditions: Array.isArray(source.disabledConditions) ? source.disabledConditions : [],
        initialConditions: Array.isArray(source.initialConditions) ? source.initialConditions : [],
        mortality: { ...defaults.mortality, ...object(source.mortality) },
        incapacitation: { ...defaults.incapacitation, ...object(source.incapacitation) },
        environmentalTolerances: object(source.environmentalTolerances),
        influences: { ...defaults.influences, ...object(source.influences) },
        rules: Object.fromEntries(Object.entries(rules).map(([id, value]) => [id, {
            ...object(defaultRules[id]), ...object(value), threshold: clamp(value?.threshold ?? defaultRules[id]?.threshold ?? 70),
            exposureMinutes: Math.max(0, number(value?.exposureMinutes, 60)),
            progressionPerHour: Math.max(0, number(value?.progressionPerHour, 1)),
            recoveryPerHour: Math.max(0, number(value?.recoveryPerHour, 1)),
            damagePerHour: Math.max(0, number(value?.damagePerHour, 0.5)),
            impairmentPerSeverity: Math.max(0, number(value?.impairmentPerSeverity, 1)),
            recoveryBelow: clamp(value?.recoveryBelow ?? 40)
        }]))
    };
    const visiting = new Set(), visited = new Set();
    const hasCycle = id => {
        if (visiting.has(id)) return true;
        if (visited.has(id)) return false;
        visiting.add(id);
        const parent = profile.rules[id]?.sourceCondition;
        const cycle = !!parent && !!profile.rules[parent] && hasCycle(parent);
        visiting.delete(id);
        visited.add(id);
        return cycle;
    };
    for (const id of Object.keys(profile.rules)) if (hasCycle(id)) profile.rules[id].enabled = false;
    return profile;
}
function ensure(world, session, npc, minute) {
    if (!npc || npc.type !== 'npc' || npc.id === session?.playerEntityId || npc.id === session?.playerId
        || npc.playable === true) return null;
    const state = session?.entityStates?.[npc.id];
    if (!state || state.status === 'dead' || state.status === 'gone') return null;
    const profile = normalizeProfile(npc.healthProfile, world);
    if (!profile.enabled) return null;
    if (!state.healthState) state.healthState = {
        general: clamp(state.stats?.health ?? state.resources?.health ?? profile.initialHealth),
        conditions: Object.fromEntries(profile.initialConditions.filter(item => item?.id).map(item => [item.id,
            { id: item.id, kind: item.kind || 'physical', severity: clamp(item.severity),
                startedMinute: minute, lastMinute: minute, cause: item.cause || 'initial' }])),
        exposures: {}, lastMinute: minute, recentChanges: [], appliedProofIds: []
    };
    if (!state.healthState.impairments) updateImpairments(state.healthState, profile);
    return { state, data: state.healthState, profile };
}
function healthValue(state, data) { return clamp(state.stats?.health ?? state.resources?.health ?? data.general); }
function setHealth(state, data, value) {
    const result = clamp(value);
    if (Number.isFinite(Number(state.stats?.health))) state.stats.health = result;
    else if (Number.isFinite(Number(state.resources?.health))) state.resources.health = result;
    else data.general = result;
    data.general = result;
}
function record(data, minute, id, type, before, after, cause) {
    if (before === after) return;
    data.recentChanges = [...(data.recentChanges || []), { minute, id, type, before, after, cause }].slice(-30);
}
function updateVitalStatus(state, data, profile) {
    const value = healthValue(state, data);
    if (profile.mortality.enabled && value <= number(profile.mortality.threshold)) state.status = 'dead';
    else if (profile.incapacitation.enabled && value <= number(profile.incapacitation.threshold))
        state.status = 'incapacitated';
    else if (state.status === 'incapacitated') delete state.status;
}
function updateImpairments(data, profile) {
    data.impairments = Object.fromEntries(Object.entries(data.conditions || {})
        .map(([id, condition]) => [id, clamp(condition.severity
            * number(profile.rules[id]?.impairmentPerSeverity, 1))]));
}
function tick(world, session, npcs, minute, debug = null) {
    const now = Number(minute);
    if (!Number.isFinite(now)) {
        debug?.emit?.('warning', { reason: 'invalid_world_minute', minute });
        return 0;
    }
    let updated = 0;
    for (const npc of Array.isArray(npcs) ? npcs : []) {
        const item = ensure(world, session, npc, now);
        if (!item) {
            if (debug?.detailed) debug.emit('skipped', { npcId: npc?.id,
                npcName: npc?.name, timelineId: session?.id,
                reason: npc?.playable || npc?.id === session?.playerEntityId
                    ? 'playable_character' : !session?.entityStates?.[npc?.id]
                        ? 'missing_entity_state' : 'disabled_or_inactive' });
            continue;
        }
        const { state, data, profile } = item;
        const previousMinute = number(data.lastMinute, now);
        const elapsed = Math.max(0, now - previousMinute);
        if (!elapsed) {
            if (debug?.detailed) debug.emit('skipped', { npcId: npc.id,
                npcName: npc.name, timelineId: session?.id, reason: 'same_world_minute', minute: now });
            continue;
        }
        const before = debug?.emit ? { general: healthValue(state, data),
            conditions: structuredClone(data.conditions || {}) } : null;
        const beforeExposures = debug?.detailed ? structuredClone(data.exposures || {}) : null;
        data.exposures ||= {};
        data.conditions ||= {};
        const priorConditions = structuredClone(data.conditions);
        for (const [id, rule] of Object.entries(profile.rules)) {
            if (rule.enabled === false || profile.disabledConditions.includes(id) || profile.immunities.includes(id)) continue;
            const pressure = rule.sourceCondition
                ? clamp(priorConditions[rule.sourceCondition]?.severity || 0)
                : clamp(number(state.needState?.causes?.[rule.need]?.[rule.cause])
                    - number(state.needState?.healthFeedback?.[`${rule.need}.${rule.cause}`]));
            if (debug?.emit && !rule.sourceCondition
                && state.needState?.causes?.[rule.need]?.[rule.cause] != null
                && !Number.isFinite(Number(state.needState.causes[rule.need][rule.cause])))
                debug.emit('warning', { npcId: npc.id, npcName: npc.name,
                    timelineId: session?.id, reason: 'invalid_need_pressure', conditionId: id });
            const exposure = data.exposures[id] ||= { qualifiedMinutes: 0, lastPressure: pressure, totalMinutes: 0 };
            const prior = clamp(exposure.lastPressure);
            const threshold = clamp(rule.threshold + number(profile.environmentalTolerances[rule.cause], 0));
            let overMinutes = 0;
            if (prior >= threshold && pressure >= threshold) overMinutes = elapsed;
            else if (prior < threshold && pressure > threshold && pressure !== prior)
                overMinutes = elapsed * (pressure - threshold) / (pressure - prior);
            else if (prior > threshold && pressure < threshold && pressure !== prior)
                overMinutes = elapsed * (prior - threshold) / (prior - pressure);
            const resistance = clamp(profile.resistances[id] ?? 0) / 100;
            const priorQualified = exposure.qualifiedMinutes;
            exposure.qualifiedMinutes = overMinutes ? priorQualified + overMinutes : 0;
            exposure.totalMinutes += overMinutes;
            exposure.lastPressure = pressure;
            exposure.lastMinute = now;
            const activeMinutes = Math.max(0, exposure.qualifiedMinutes - Math.max(priorQualified, rule.exposureMinutes));
            let condition = data.conditions[id];
            if (activeMinutes > 0) {
                if (!condition) condition = data.conditions[id] = { id, kind: rule.kind || 'physical',
                    severity: 0, startedMinute: now - activeMinutes,
                    cause: rule.sourceCondition || `${rule.need}.${rule.cause}` };
                const before = condition.severity;
                const averageExcess = (Math.max(0, prior - threshold) + Math.max(0, pressure - threshold)) / 2;
                const pressureFactor = Math.max(0.1, averageExcess / Math.max(1, 100 - threshold));
                condition.severity = clamp(before + activeMinutes / 60 * rule.progressionPerHour
                    * profile.sensitivity * (1 - resistance) * pressureFactor);
                condition.lastMinute = now;
                record(data, now, id, 'progression', before, condition.severity, condition.cause);
                if (rule.damagePerHour > 0) {
                    const priorHealth = healthValue(state, data);
                    setHealth(state, data, priorHealth - activeMinutes / 60 * rule.damagePerHour
                        * (before + condition.severity) / 200 * (1 - resistance));
                    record(data, now, 'general', 'exposure_damage', priorHealth,
                        healthValue(state, data), condition.cause);
                }
            } else if (condition && pressure <= rule.recoveryBelow) {
                const before = condition.severity;
                condition.severity = clamp(before - elapsed / 60 * rule.recoveryPerHour * profile.recoveryMultiplier);
                condition.lastMinute = now;
                record(data, now, id, 'recovery', before, condition.severity,
                    rule.sourceCondition || `${rule.need}.${rule.cause}`);
                if (condition.severity === 0) delete data.conditions[id];
            }
        }
        data.lastMinute = now;
        data.influences = Object.entries(data.conditions).flatMap(([id, condition]) => {
            const effect = profile.influences[id] || profile.influences[condition.kind];
            return effect ? [{ condition: id, ...effect, severity: condition.severity }] : [];
        });
        updateImpairments(data, profile);
        updateVitalStatus(state, data, profile);
        if (debug?.emit) debug.emit('tick', { npcId: npc.id, npcName: npc.name,
            timelineId: session?.id, elapsedMinutes: elapsed, minute: now,
            before, after: { general: healthValue(state, data),
                conditions: structuredClone(data.conditions) },
            ...(debug.detailed ? { beforeExposures,
                afterExposures: structuredClone(data.exposures),
                recentChanges: (data.recentChanges || []).slice(-10),
                thresholds: Object.fromEntries(Object.entries(profile.rules).map(([id, rule]) => [id, {
                    need: rule.need, cause: rule.cause, sourceCondition: rule.sourceCondition || null,
                    threshold: rule.threshold, exposureMinutes: rule.exposureMinutes,
                    progressionPerHour: rule.progressionPerHour, damagePerHour: rule.damagePerHour,
                    recoveryPerHour: rule.recoveryPerHour, recoveryBelow: rule.recoveryBelow,
                    resistance: profile.resistances[id] || 0,
                    immune: profile.immunities.includes(id) }])),
                feedbackModifiers: structuredClone(data.influences || []) } : {}) });
        updated++;
    }
    return updated;
}
function applyConfirmed(world, session, npc, effects, proof, debug = null) {
    if (proof?.committed !== true || !proof.id) {
        debug?.emit?.('rejected', { npcId: npc?.id, timelineId: session?.id,
            reason: 'uncommitted_or_missing_proof', proofId: proof?.id || null });
        return false;
    }
    const minute = root.HordeWorldTime?.getWorldTimeData(world, session)?.currentTotalMinutes;
    const item = ensure(world, session, npc, number(minute));
    if (!item || item.data.appliedProofIds?.includes(proof.id)) {
        debug?.emit?.('rejected', { npcId: npc?.id, timelineId: session?.id,
            reason: !item ? 'disabled_or_inactive' : 'duplicate_proof', proofId: proof.id });
        return false;
    }
    tick(world, session, [npc], number(minute));
    const { state, data, profile } = item;
    const beforeValue = debug?.emit ? { general: healthValue(state, data),
        conditions: structuredClone(data.conditions || {}) } : null;
    for (const effect of Array.isArray(effects) ? effects : []) {
        if (effect.amount != null && !Number.isFinite(Number(effect.amount)))
            debug?.emit?.('warning', { npcId: npc.id, timelineId: session?.id,
                reason: 'invalid_effect_amount', proofId: proof.id, effectType: effect.type });
        const amount = Math.max(0, number(effect.amount));
        if (effect.type === 'damage' || effect.type === 'healing') {
            const before = healthValue(state, data);
            setHealth(state, data, before + (effect.type === 'damage' ? -amount : amount));
            record(data, minute, 'general', effect.type, before, healthValue(state, data), proof.id);
        } else if (effect.type === 'condition' && effect.id && !profile.immunities.includes(effect.id)
            && !profile.disabledConditions.includes(effect.id)) {
            const before = data.conditions[effect.id]?.severity || 0;
            const severity = clamp((effect.severity ?? amount)
                * (1 - clamp(profile.resistances[effect.id] ?? 0) / 100));
            data.conditions[effect.id] = { id: effect.id, kind: effect.kind || 'physical', severity,
                startedMinute: data.conditions[effect.id]?.startedMinute ?? minute, lastMinute: minute,
                cause: effect.cause || proof.id };
            record(data, minute, effect.id, 'condition', before, severity, proof.id);
        } else if ((effect.type === 'treatment' || effect.type === 'rest') && effect.id) {
            const condition = data.conditions[effect.id];
            if (!condition) continue;
            const before = condition.severity;
            condition.severity = clamp(before - amount);
            record(data, minute, effect.id, effect.type, before, condition.severity, proof.id);
            if (condition.severity === 0) delete data.conditions[effect.id];
        }
    }
    data.appliedProofIds = [...(data.appliedProofIds || []), proof.id];
    updateImpairments(data, profile);
    updateVitalStatus(state, data, profile);
    debug?.emit?.('confirmed_effect', { npcId: npc.id, npcName: npc.name,
        timelineId: session?.id, proofId: proof.id, source: proof.source || null,
        effects, before: beforeValue, after: { general: healthValue(state, data),
            conditions: structuredClone(data.conditions) }, replayProtected: true });
    return true;
}
const api = Object.freeze({ defaultRules, defaultProfile, normalizeProfile, ensure, tick, applyConfirmed });
root.HordeNpcHealth = api;
root.HordeNpcNeeds?.registerInfluence('health', ({ world, npc, state, elapsedMinutes }) => {
    const data = state.healthState;
    if (!data?.conditions) return [];
    const profile = normalizeProfile(npc.healthProfile, world);
    if (!profile.enabled) return [];
    return Object.entries(data.conditions).flatMap(([id, condition]) => {
        const influence = profile.influences[id] || profile.influences[condition.kind];
        if (!influence?.need || !influence?.cause) return [];
        const rate = Math.min(20, Math.max(-20, number(influence.perSeverityHour)) * clamp(condition.severity));
        return [{ need: influence.need, cause: influence.cause, delta: rate * elapsedMinutes / 60 }];
    });
});
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
