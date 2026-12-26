/* Living Worlds basic needs. Dynamic values belong to each timeline's entity state. */
(function (root) {
    'use strict';
    const definitions = Object.freeze({
        sustenance: { start: 25, rate: 0.6, causes: ['hunger', 'thirst'] },
        rest: { start: 20, rate: 0.45, causes: ['fatigue', 'physicalExhaustion', 'mentalExhaustion'] },
        comfort: { start: 15, rate: 0.2, causes: ['cold', 'heat', 'hygiene', 'bodilyNeeds', 'pain'] },
        safety: { start: 10, rate: 0, causes: ['environmentalDanger', 'threats', 'insecurity'] },
        social: { start: 30, rate: 0.3, causes: ['loneliness', 'lackOfAffection', 'lackOfBelonging', 'lackOfPrivacy'] },
        engagement: { start: 35, rate: 0.4, causes: ['boredom', 'lackOfStimulation', 'unfulfilledInterests'] }
    });
    const clamp = value => Math.max(0, Math.min(100, Number.isFinite(Number(value)) ? Number(value) : 0));
    const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    function defaultProfile(enabled = true) {
        return { enabled, needs: Object.fromEntries(Object.entries(definitions).map(([key, spec]) =>
            [key, { enabled: true, start: spec.start, rate: spec.rate, sensitivity: 1,
                causes: Object.fromEntries(spec.causes.map(name => [name, { enabled: true, weight: 1 }])) }])) };
    }
    function normalizeProfile(raw, worldEnabled = false) {
        const source = object(raw);
        const profile = { enabled: source.enabled == null ? worldEnabled : source.enabled === true, needs: {} };
        for (const [key, spec] of Object.entries(definitions)) {
            const input = object(object(source.needs)[key]);
            const causes = object(input.causes);
            profile.needs[key] = {
                enabled: input.enabled !== false,
                start: clamp(input.start == null ? spec.start : input.start),
                rate: Math.max(0, Number.isFinite(Number(input.rate)) ? Number(input.rate) : spec.rate),
                sensitivity: Math.max(0, Number.isFinite(Number(input.sensitivity)) ? Number(input.sensitivity) : 1),
                causes: {}
            };
            for (const name of new Set([...spec.causes, ...Object.keys(causes)])) {
                const entry = object(causes[name]);
                profile.needs[key].causes[name] = {
                    enabled: entry.enabled !== false,
                    weight: Math.max(0, Number.isFinite(Number(entry.weight)) ? Number(entry.weight) : 1),
                    start: entry.start == null ? null : clamp(entry.start),
                    rate: entry.rate == null ? null : Math.max(0, Number(entry.rate) || 0)
                };
            }
        }
        return profile;
    }
    function totals(profile, causes) {
        const values = {};
        for (const [key, setting] of Object.entries(profile.needs)) {
            const entries = Object.entries(setting.causes).filter(([, cause]) => cause.enabled && cause.weight > 0);
            const weight = entries.reduce((sum, [, cause]) => sum + cause.weight, 0);
            values[key] = weight ? clamp(entries.reduce((sum, [name, cause]) =>
                sum + clamp(object(causes[key])[name]) * cause.weight, 0) / weight) : 0;
        }
        return values;
    }
    function updatedTotals(profile, causes, previous = {}) {
        const values = totals(profile, causes);
        for (const [key, setting] of Object.entries(profile.needs))
            if (!setting.enabled && previous[key] != null) values[key] = previous[key];
        return values;
    }
    function ensure(world, session, npc, minute) {
        if (!npc || npc.type !== 'npc' || npc.id === session.playerEntityId || npc.id === session.playerId) return null;
        const state = session.entityStates?.[npc.id];
        if (!state || state.status === 'dead' || state.status === 'gone') return null;
        const profile = normalizeProfile(npc.needProfile, world?.settings?.npcNeedsEnabled === true);
        if (!profile.enabled) return null;
        const newCauses = new Set();
        if (!state.needState) {
            const legacy = { ...object(npc.needs), ...object(state.needs) };
            const causes = {};
            for (const [key, setting] of Object.entries(profile.needs)) {
                causes[key] = {};
                for (const [name, cause] of Object.entries(setting.causes))
                    causes[key][name] = cause.start == null ? clamp(legacy[key] ?? setting.start) : cause.start;
            }
            state.needState = { causes, lastMinute: minute, lastDelta: {}, lastCause: 'initialized', influences: [] };
            state.needs = { ...legacy, ...updatedTotals(profile, causes, legacy) };
        } else {
            state.needState.causes = object(state.needState.causes);
            for (const [key, setting] of Object.entries(profile.needs)) {
                const values = state.needState.causes[key] = object(state.needState.causes[key]);
                for (const [name, cause] of Object.entries(setting.causes)) {
                    if (Number.isFinite(Number(values[name]))) continue;
                    values[name] = cause.start == null ? clamp(state.needs?.[key] ?? setting.start) : cause.start;
                    newCauses.add(`${key}:${name}`);
                }
            }
            if (!state.needs) state.needs = totals(profile, state.needState.causes);
        }
        return { state, profile, data: state.needState, newCauses };
    }
    const influences = new Map();
    function registerInfluence(id, provider) {
        if (typeof id !== 'string' || typeof provider !== 'function') throw new TypeError('Invalid needs influence');
        influences.set(id, provider);
        return () => influences.delete(id);
    }
    function tick(world, session, npcs, minute, debug = null) {
        const now = Number(minute);
        if (!Number.isFinite(now)) {
            debug?.emit?.('warning', { reason: 'invalid_world_minute', minute });
            return 0;
        }
        const population = Array.isArray(npcs) ? npcs : [];
        const locations = new Map((world.locations || []).map(location => [location.id, location]));
        const occupants = new Map();
        for (const actor of population) {
            const place = session.entityStates?.[actor.id]?.location;
            if (place) occupants.set(place, (occupants.get(place) || 0) + 1);
        }
        let updated = 0;
        for (const npc of population) {
            const item = ensure(world, session, npc, now);
            if (!item) {
                if (debug?.detailed) debug.emit('skipped', { npcId: npc?.id, npcName: npc?.name,
                    timelineId: session?.id, reason: npc?.playable || npc?.id === session?.playerEntityId
                        ? 'playable_character' : !session?.entityStates?.[npc?.id]
                            ? 'missing_entity_state' : 'disabled_or_inactive' });
                continue;
            }
            const { state, profile, data, newCauses } = item;
            const elapsed = Math.max(0, now - (Number.isFinite(Number(data.lastMinute)) ? Number(data.lastMinute) : now));
            if (!elapsed) {
                if (debug?.detailed) debug.emit('skipped', { npcId: npc.id, npcName: npc.name,
                    timelineId: session?.id, reason: 'same_world_minute', minute: now });
                continue;
            }
            const before = { ...state.needs };
            const beforeCauses = debug?.detailed ? structuredClone(data.causes) : null;
            const active = [];
            for (const [key, setting] of Object.entries(profile.needs)) {
                if (!setting.enabled) continue;
                for (const [name, cause] of Object.entries(setting.causes)) {
                    if (!cause.enabled) continue;
                    if (newCauses.has(`${key}:${name}`)) continue;
                    const rate = cause.rate == null ? setting.rate : cause.rate;
                    data.causes[key][name] = clamp(data.causes[key][name] + elapsed / 60 * rate * setting.sensitivity);
                }
            }
            const context = { world, session, npc, state, profile, elapsedMinutes: elapsed,
                presentCount: Math.max(0, (occupants.get(state.location) || 0) - 1
                    + (session.playerLocation === state.location ? 1 : 0)),
                location: locations.get(state.location),
                locationState: session.locationStates?.[state.location] };
            if (context.presentCount && profile.needs.social.enabled
                && profile.needs.social.causes.loneliness?.enabled) {
                data.causes.social.loneliness = clamp(data.causes.social.loneliness
                    - elapsed / 60 * Math.min(0.24, context.presentCount * 0.08));
                active.push('presence');
            }
            for (const [id, provider] of influences) {
                try {
                    const changes = provider(context);
                    for (const change of Array.isArray(changes) ? changes : []) {
                        if (!profile.needs[change.need]?.enabled || !profile.needs[change.need].causes[change.cause]?.enabled) continue;
                        const amount = Number(change.delta);
                        if (!Number.isFinite(amount)) continue;
                        const beforeCause = data.causes[change.need][change.cause];
                        data.causes[change.need][change.cause] = clamp(beforeCause + amount);
                        if (id === 'health') {
                            data.healthFeedback ||= {};
                            const key = `${change.need}.${change.cause}`;
                            data.healthFeedback[key] = (data.healthFeedback[key] || 0)
                                + data.causes[change.need][change.cause] - beforeCause;
                        }
                        if (!active.includes(id)) active.push(id);
                    }
                } catch (_) { /* Optional modules cannot stop the world tick. */ }
            }
            state.needs = { ...state.needs, ...updatedTotals(profile, data.causes, before) };
            data.lastDelta = Object.fromEntries(Object.keys(definitions).map(key => [key, state.needs[key] - before[key]]));
            data.lastMinute = now;
            data.lastCause = active.length ? active.join(', ') : 'elapsed_world_time';
            data.influences = active;
            if (debug?.emit) debug.emit('tick', { npcId: npc.id, npcName: npc.name,
                timelineId: session?.id, elapsedMinutes: elapsed, minute: now,
                before, after: { ...state.needs }, influences: active,
                ...(debug.detailed ? { beforeCauses, afterCauses: structuredClone(data.causes),
                    profile: { needs: profile.needs }, feedbackModifiers: { ...data.healthFeedback } } : {}) });
            updated++;
        }
        return updated;
    }
    function applyConfirmed(world, session, npc, changes, proof, debug = null) {
        if (!proof?.committed || !proof.id) {
            debug?.emit?.('rejected', { npcId: npc?.id, timelineId: session?.id,
                reason: 'uncommitted_or_missing_proof', proofId: proof?.id || null });
            return false;
        }
        const minute = root.HordeWorldTime?.getWorldTimeData(world, session).currentTotalMinutes;
        const item = ensure(world, session, npc, minute);
        if (!item || item.data.appliedProofIds?.includes(proof.id)) {
            debug?.emit?.('rejected', { npcId: npc?.id, timelineId: session?.id,
                reason: !item ? 'disabled_or_inactive' : 'duplicate_proof', proofId: proof.id });
            return false;
        }
        tick(world, session, [npc], minute);
        const before = { ...item.state.needs };
        for (const change of changes || []) {
            if (!item.profile.needs[change.need]?.enabled || !item.profile.needs[change.need].causes[change.cause]?.enabled) continue;
            const amount = Number(change.delta);
            if (Number.isFinite(amount)) {
                item.data.causes[change.need][change.cause] = clamp(item.data.causes[change.need][change.cause] + amount);
                const key = `${change.need}.${change.cause}`;
                if (amount < 0 && item.data.healthFeedback?.[key] != null)
                    item.data.healthFeedback[key] = Math.min(item.data.healthFeedback[key],
                        item.data.causes[change.need][change.cause]);
            }
        }
        item.state.needs = { ...item.state.needs, ...updatedTotals(item.profile, item.data.causes, before) };
        item.data.lastDelta = Object.fromEntries(Object.keys(definitions).map(key => [key, item.state.needs[key] - before[key]]));
        item.data.lastCause = proof.id;
        item.data.appliedProofIds = [...(item.data.appliedProofIds || []), proof.id].slice(-200);
        debug?.emit?.('confirmed_effect', { npcId: npc.id, npcName: npc.name,
            timelineId: session?.id, proofId: proof.id, source: proof.source || null,
            changes, before, after: { ...item.state.needs } });
        return true;
    }
    const api = Object.freeze({ definitions, defaultProfile, normalizeProfile, ensure, tick, applyConfirmed, registerInfluence });
    root.HordeNpcNeeds = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
