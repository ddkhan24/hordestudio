/* Shared context slider presentation; the caller owns model metadata. */
(function (root) {
'use strict';
function updateContextSliderUI(sliderId, valId, badgeId, document) {
    const slider = document.getElementById(sliderId);
    const valSpan = document.getElementById(valId);
    const badgeSpan = document.getElementById(badgeId);
    if (!slider || !valSpan || !badgeSpan) return;

    const val = parseInt(slider.value);
    valSpan.textContent = val.toLocaleString();

    const limit = Number(slider.dataset.modelContextLimit);
    const effective = limit ? Math.min(val, limit) : val;
    const maxVal = limit || parseInt(slider.max) || 102400;

    let badgeText = '';
    let badgeColor = '';
    if (effective <= 8192) {
        badgeText = '♻️ Eco / Cost Saver';
        badgeColor = 'var(--success)';
    } else if (effective <= Math.max(16384, Math.round(maxVal * 0.15))) {
        badgeText = '⚖️ Balanced (Recommended)';
        badgeColor = 'var(--chat-italic-color, #FF8C42)';
    } else if (effective <= Math.max(32768, Math.round(maxVal * 0.5))) {
        badgeText = '📖 Deep Narrative';
        badgeColor = '#60A5FA';
    } else {
        badgeText = '🧠 Maximum Context (Expensive)';
        badgeColor = 'var(--red)';
    }
    const capacity = limit ? `Model window ${limit.toLocaleString()} tokens` : 'Model window unknown';
    const ceilingNote = limit && val > limit ? ' · caps this request budget' : '';
    badgeSpan.textContent = `${badgeText} · ${capacity}${ceilingNote}`;
    badgeSpan.style.color = badgeColor;
}

function setContextBudget(slider, requestedBudget, modelWindow, fallbackMax = 102400) {
    const budget = Number(requestedBudget) || Number(slider.value);
    const limit = Number(modelWindow) || 0;
    slider.dataset.modelContextLimit = limit ? String(limit) : '';
    // The range edits the preferred budget. A small model only caps requests.
    // Avoid rebasing HTML range values onto a coarser grid during a model switch.
    slider.max = String(Math.max(Number(slider.min), budget, limit || fallbackMax));
    slider.step = 'any';
    slider.value = String(budget);
}

function configureContextSliderForModel(sliderId, modelId, models, document, requestedBudget) {
    const slider = document.getElementById(sliderId);
    if (!slider) return;
    const model = models?.find(item => item.id === modelId);
    setContextBudget(slider, requestedBudget, model?.context_length);
}

const bindings = new WeakMap();
const sliderIds = [
    ['studio-context-size', 'studio-context-size-val', 'studio-context-size-badge'],
    ['room-context-size', 'room-context-size-val', 'room-context-size-badge'],
    ['w-studio-context-size', 'w-studio-context-size-val', 'w-studio-context-size-badge']
];
function bindContextSliderListeners(document) {
    for (const [sliderId, valId, badgeId] of sliderIds) {
        const slider = document.getElementById(sliderId);
        if (!slider || bindings.has(slider)) continue;
        const listener = () => updateContextSliderUI(sliderId, valId, badgeId, document);
        slider.addEventListener('input', listener);
        bindings.set(slider, listener);
    }
}
function unbindContextSliderListeners(document) {
    for (const [sliderId] of sliderIds) {
        const slider = document.getElementById(sliderId);
        const listener = slider && bindings.get(slider);
        if (!listener) continue;
        slider.removeEventListener('input', listener);
        bindings.delete(slider);
    }
}
const api = Object.freeze({ updateContextSliderUI, setContextBudget, configureContextSliderForModel, bindContextSliderListeners, unbindContextSliderListeners });
root.HordeContextControls = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
