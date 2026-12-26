/* Shared application CSS custom-property presentation. */
(function (root) {
'use strict';
function applyGlobalStyles(globalSettings, document = root.document) {
    const element = document.documentElement;
    element.style.setProperty('--edit-font-size', (globalSettings.editFontSize || 15) + 'px');
    element.style.setProperty('--edit-color', globalSettings.editFontColor || '#ffffff');
    element.style.setProperty('--edit-bg', globalSettings.editBgColor || '#2b2b36');
}

function applyTheme(theme, defaults, document = root.document) {
    const t = { ...defaults, ...(theme || {}) };
    const element = document.documentElement;
    element.style.setProperty('--chat-user-bg',       t.chatUserBg);
    element.style.setProperty('--chat-user-text',     t.chatUserText);
    element.style.setProperty('--chat-user-border',   t.chatUserBorder);
    element.style.setProperty('--chat-ai-bg',         t.chatAiBg);
    element.style.setProperty('--chat-ai-text',       t.chatAiText);
    element.style.setProperty('--chat-ai-border',     t.chatAiBorder);
    element.style.setProperty('--chat-italic-color',  t.chatItalic);
    element.style.setProperty('--chat-bold-color',    t.chatBold);
    element.style.setProperty('--chat-dialogue-color',t.chatDialogue);
    element.style.setProperty('--chat-narration-color',t.chatNarration);
    element.style.setProperty('--chat-accent',        t.chatAccent);
    element.style.setProperty('--bg',                 t.appBg);
    element.style.setProperty('--surface',            t.appSurface);
    element.style.setProperty('--surface2',           t.appSurface + 'CC');
    element.style.setProperty('--red',                t.appRed);
    element.style.setProperty('--red-dim',            t.appRed + '1F');
    element.style.setProperty('--red-glow',           t.appRed + '59');
    element.style.setProperty('--text',               t.appText);
    element.style.setProperty('--chat-font-size',     t.chatFontSize + 'px');
}

const api = Object.freeze({ applyGlobalStyles, applyTheme });
root.HordeTheme = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
