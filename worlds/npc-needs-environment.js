/* Optional semantic environment input for Living Worlds needs. */
(function (root) {
    'use strict';
    const fields = ['safety', 'privacy', 'restfulness', 'socialStimulation', 'intellectualStimulation',
        'cleanliness', 'lighting', 'noise', 'shelter', 'waterAccess', 'foodAccess'];
    const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    function validate(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        const source = object(raw), result = {};
        if (Object.keys(source).some(key => key !== 'temperature' && !fields.includes(key))) return null;
        for (const key of fields) {
            if (source[key] == null) continue;
            if (typeof source[key] !== 'number' || !Number.isFinite(source[key]) || source[key] < 0 || source[key] > 100)
                return null;
            result[key] = source[key];
        }
        if (source.temperature != null) {
            if (!['cold', 'neutral', 'hot'].includes(source.temperature)) return null;
            result.temperature = source.temperature;
        }
        return Object.keys(result).length ? result : null;
    }
    function signature(location, state) {
        return JSON.stringify([location?.description || '', location?.hiddenDescription || '',
            state?.description || '',
            (state?.conditions || []).map(item => [item.id, item.label, item.expiresTurn])]);
    }
    function acceptSemanticResult(location, state, modelOutput) {
        if (!state || !location) return false;
        const value = validate(modelOutput);
        if (!value) return false;
        state.needEnvironmentCache = { signature: signature(location, state), value };
        return true;
    }
    function resolve(location, state) {
        const cache = state?.needEnvironmentCache;
        const semantic = cache?.signature === signature(location, state) ? cache.value : {};
        // Confirmed location state wins over authored structure and cached analysis.
        return { ...object(semantic), ...object(location?.environmentProfile),
            ...object(state?.environmentProfile) };
    }
    function influence({ location, locationState, elapsedMinutes }) {
        const env = validate(resolve(location, locationState));
        if (!env) return [];
        const hours = elapsedMinutes / 60;
        const changes = [];
        if (env.temperature === 'cold') changes.push({ need: 'comfort', cause: 'cold', delta: hours * 2 });
        if (env.temperature === 'hot') changes.push({ need: 'comfort', cause: 'heat', delta: hours * 2 });
        if (env.cleanliness != null && env.cleanliness < 30)
            changes.push({ need: 'comfort', cause: 'hygiene', delta: hours * (30 - env.cleanliness) / 30 });
        if (env.noise != null && env.noise > 70)
            changes.push({ need: 'rest', cause: 'mentalExhaustion', delta: hours * (env.noise - 70) / 15 });
        if (env.safety != null && env.safety < 50)
            changes.push({ need: 'safety', cause: 'environmentalDanger', delta: hours * (50 - env.safety) / 25 });
        if (env.privacy != null && env.privacy < 30)
            changes.push({ need: 'social', cause: 'lackOfPrivacy', delta: hours * (30 - env.privacy) / 30 });
        if (env.socialStimulation != null && env.socialStimulation < 30)
            changes.push({ need: 'social', cause: 'loneliness', delta: hours * (30 - env.socialStimulation) / 30 });
        if (env.intellectualStimulation != null && env.intellectualStimulation < 30)
            changes.push({ need: 'engagement', cause: 'lackOfStimulation', delta: hours * (30 - env.intellectualStimulation) / 30 });
        if (env.restfulness != null && env.restfulness > 70)
            changes.push({ need: 'rest', cause: 'fatigue', delta: -hours * (env.restfulness - 70) / 15 });
        return changes;
    }
    root.HordeNpcNeedsEnvironment = Object.freeze({ validate, signature, acceptSemanticResult, resolve, influence });
    root.HordeNpcNeeds?.registerInfluence('environment', influence);
    if (typeof module !== 'undefined' && module.exports) module.exports = root.HordeNpcNeedsEnvironment;
})(typeof globalThis !== 'undefined' ? globalThis : this);
