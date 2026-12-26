/* Chat Studio preset selection, ordering and request sampling. */
(function (root) {
'use strict';
function create(ports) {
    const { state, DEFAULT_SYSTEM_PRESETS, FREAKY_FRANKENSTEIN_5_4_ID } = ports;
function getAllPresets() {
    const builtIn = [...DEFAULT_SYSTEM_PRESETS].sort((a, b) =>
        Number(b.id === FREAKY_FRANKENSTEIN_5_4_ID) - Number(a.id === FREAKY_FRANKENSTEIN_5_4_ID));
    return [...builtIn, ...(state.systemPresets || [])];
}

/**
 * Resolve a SillyTavern-style preset's prompts into the exact SEQUENCE and
 * ENABLEMENT its prompt_order specifies (not raw file order). Returns an array
 * of the active prompt objects, in order, markers filtered out. Falls back to
 * file order for presets that have no prompt_order.
 */
/**
 * Apply a preset's own sampling parameters (SillyTavern chat-completion presets
 * carry these at the top level) onto the request. Only sets values the preset
 * actually defines; skips unset ones so character/default values remain.
 */
function applyPresetSampling(requestBody, presetId, addParam) {
    if (!presetId) return;
    const preset = getAllPresets().find(p => p.id === presetId);
    const d = preset && preset.data;
    if (!d) return;
    const num = v => (typeof v === 'number' && isFinite(v)) ? v : undefined;
    const map = {
        temperature: num(d.temperature),
        top_p: num(d.top_p),
        top_k: num(d.top_k),
        frequency_penalty: num(d.frequency_penalty),
        presence_penalty: num(d.presence_penalty),
        min_p: num(d.min_p),
        repetition_penalty: num(d.repetition_penalty ?? d.rep_pen)
    };
    Object.entries(map).forEach(([k, v]) => { if (v !== undefined) addParam(k, v); });
}

function getPresetPromptDefaultEnabled(preset, prompt) {
    if (!prompt) return false;
    const orderList = preset?.data?.prompt_order?.[0]?.order || preset?.data?.prompt_order?.order;
    if (Array.isArray(orderList) && prompt.identifier) {
        const orderEntry = orderList.find(item => item?.identifier === prompt.identifier);
        if (orderEntry) return orderEntry.enabled !== false && prompt.enabled !== false;
    }
    return prompt.enabled !== false;
}

function isPresetPromptEnabled(preset, prompt, override) {
    return override?.enabled !== undefined
        ? override.enabled === true
        : getPresetPromptDefaultEnabled(preset, prompt);
}

function getOrderedPresetPrompts(preset, includeMarkers = false, includeDisabled = false) {
    const prompts = preset?.data?.prompts;
    if (!Array.isArray(prompts)) return [];
    const orderList = preset.data.prompt_order?.[0]?.order || preset.data.prompt_order?.order;
    if (!Array.isArray(orderList)) {
        return prompts.filter(p => p && (includeDisabled || getPresetPromptDefaultEnabled(preset, p)) && (includeMarkers || !p.marker));
    }
    const byId = {};
    prompts.forEach(p => { if (p && p.identifier) byId[p.identifier] = p; });
    const out = [];
    orderList.forEach(o => {
        if (!o) return;
        const p = byId[o.identifier];
        if (p && (includeMarkers || !p.marker) && (includeDisabled || getPresetPromptDefaultEnabled(preset, p))) out.push(p);
    });
    return out;
}
    return Object.freeze({ getAllPresets, applyPresetSampling, getPresetPromptDefaultEnabled, isPresetPromptEnabled, getOrderedPresetPrompts });
}
const api = Object.freeze({ create });
root.HordeChatPresets = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
