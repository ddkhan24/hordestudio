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

    const maxVal = parseInt(slider.max) || 102400;

    let badgeText = '';
    let badgeColor = '';
    if (val <= 8192) {
        badgeText = '♻️ Eco / Cost Saver';
        badgeColor = 'var(--success)';
    } else if (val <= Math.max(16384, Math.round(maxVal * 0.15))) {
        badgeText = '⚖️ Balanced (Recommended)';
        badgeColor = 'var(--chat-italic-color, #FF8C42)';
    } else if (val <= Math.max(32768, Math.round(maxVal * 0.5))) {
        badgeText = '📖 Deep Narrative';
        badgeColor = '#60A5FA';
    } else {
        badgeText = '🧠 Maximum Context (Expensive)';
        badgeColor = 'var(--red)';
    }
    badgeSpan.textContent = badgeText;
    badgeSpan.style.color = badgeColor;
}

function configureContextSliderForModel(sliderId, modelId, openRouterModels, document) {
    const slider = document.getElementById(sliderId);
    if (!slider) return;

    let physicalLimit = 102400; // Default fallback context limit if model is unknown
    if (openRouterModels && openRouterModels.length > 0 && modelId) {
        const matched = openRouterModels.find(m => m.id === modelId);
        if (matched && matched.context_length) {
            physicalLimit = matched.context_length;
        }
    }

    slider.max = physicalLimit;

    // Adjust slider stepping so it's smooth and highly responsive
    if (physicalLimit <= 32768) {
        slider.step = 1024;
    } else if (physicalLimit <= 131072) {
        slider.step = 2048;
    } else if (physicalLimit <= 524288) {
        slider.step = 8192;
    } else {
        slider.step = 16384;
    }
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
const api = Object.freeze({ updateContextSliderUI, configureContextSliderForModel, bindContextSliderListeners, unbindContextSliderListeners });
root.HordeContextControls = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
