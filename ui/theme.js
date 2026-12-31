/* Shared application CSS custom-property presentation. */
(function (root) {
'use strict';
function applyGlobalStyles(globalSettings, document = root.document) {
    const element = document.documentElement;
    element.style.setProperty('--edit-font-size', (globalSettings.editFontSize || 15) + 'px');
    element.style.setProperty('--edit-color', globalSettings.editFontColor || '#ffffff');
    element.style.setProperty('--edit-bg', globalSettings.editBgColor || '#2b2b36');
}

const palettes = {
    dark: {
        appBg: '#171c1e', appSurface: '#202629', appRed: '#f58971', appText: '#f6eddd',
        chatUserBg: '#32453f', chatUserText: '#fff3de', chatUserBorder: '#486258',
        chatAiBg: '#171c1e', chatAiText: '#f7ecdd', chatAiBorder: '#171c1e',
        chatItalic: '#d6c2a8', chatBold: '#fff2dc', chatNarration: '#f7ecdd',
        chatDialogue: '#ffbc93', chatAccent: '#f59575'
    },
    light: {
        appBg: '#f5ecdd', appSurface: '#fff9ee', appRed: '#ab3325', appText: '#262520',
        chatUserBg: '#30413d', chatUserText: '#fff6e5', chatUserBorder: '#364842',
        chatAiBg: '#f5ecdd', chatAiText: '#28241f', chatAiBorder: '#f5ecdd',
        chatItalic: '#6a5545', chatBold: '#211d19', chatNarration: '#28241f',
        chatDialogue: '#7c341e', chatAccent: '#aa3423'
    }
};
function applyTheme(theme, defaults, document = root.document) {
    const mode = theme?.mode === 'system'
        ? (root.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light')
        : theme?.mode;
    const preset = mode === 'light' || mode === 'dark';
    const t = { ...defaults, ...(theme || {}), ...(preset ? palettes[mode] : {}) };
    const element = document.documentElement;
    if (element.dataset) element.dataset.palette = preset ? mode : 'custom';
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

// Keep the user's palette independent of the light and dark presets.
// The dialog previews CSS only. Closing it never touches a saved record.
function setup({ getTheme, defaults, save, notify }, document = root.document) {
    const byId = id => document.getElementById(id);
    const overlay = byId('customize-modal-overlay');
    const size = byId('c-font-size');
    const error = byId('theme-error');
    const modes = [...overlay.querySelectorAll('input[name=theme-mode]')];
    const names = {
        'user-bg':'chatUserBg', 'user-text':'chatUserText', 'user-border':'chatUserBorder',
        'ai-bg':'chatAiBg', 'ai-text':'chatAiText', 'ai-border':'chatAiBorder',
        italic:'chatItalic', bold:'chatBold', dialogue:'chatDialogue', narration:'chatNarration',
        accent:'chatAccent', bg:'appBg', surface:'appSurface', red:'appRed', text:'appText'
    };
    const fields = Object.entries(names).map(([id,key]) => ({
        key, picker: byId('c-' + id), text: byId('c-' + id + '-text')
    }));
    let draft = null;
    let opener = null;
    let saving = false;
    function preview() {
        if (!draft) return;
        error.hidden = true;
        byId('theme-custom').hidden = draft.mode !== 'custom';
        applyTheme(draft, defaults, document);
    }
    function fillColours() {
        for (const { key, picker, text } of fields) {
            text.value = picker.value = draft[key];
        }
    }
    for (const { key, picker, text } of fields) {
        const label = picker.closest('div').previousElementSibling;
        if (label) {
            picker.setAttribute('aria-label', label.textContent);
            text.setAttribute('aria-label', label.textContent + ' hex colour');
        }
        text.pattern = '#[0-9a-fA-F]{6}';
        text.required = true;
        picker.oninput = () => { draft[key] = text.value = picker.value; preview(); };
        text.oninput = () => {
            if (text.validity.valid) { draft[key] = picker.value = text.value; preview(); }
        };
    }
    modes.forEach(input => input.onchange = () => {
        if (input.checked) { draft.mode = input.value; preview(); }
    });
    size.oninput = () => {
        if (size.validity.valid) { draft.chatFontSize = size.valueAsNumber; preview(); }
    };
    function open() {
        if (saving) return;
        opener = document.activeElement;
        draft = { ...defaults, ...getTheme() };
        const selected = modes.find(input => input.value === draft.mode) || modes.at(-1);
        selected.checked = true;
        size.value = draft.chatFontSize;
        fillColours();
        preview();
        overlay.classList.remove('hidden');
        overlay.querySelector('.modal-body').scrollTop = 0;
        selected.focus({ preventScroll:true });
    }
    function close() {
        if (saving) return;
        draft = null;
        overlay.classList.add('hidden');
        applyTheme(getTheme(), defaults, document);
        if (opener?.isConnected) opener.focus({preventScroll:true});
        opener = null;
    }
    overlay.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || overlay.classList.contains('hidden')) return;
        event.preventDefault();
        event.stopPropagation();
        close();
    });
    for (const id of ['customize-modal-btn','settings-theme-btn','world-appearance-btn']) byId(id).onclick = open;
    byId('close-customize-btn').onclick = byId('cancel-customize-btn').onclick = close;
    byId('reset-customize-btn').onclick = () => {
        draft = { ...defaults, mode:'custom', chatFontSize:draft.chatFontSize };
        fillColours();
        preview();
    };
    byId('save-customize-btn').onclick = async () => {
        if (!draft || saving || !size.reportValidity()) return;
        if (draft.mode === 'custom' && fields.some(field => !field.text.reportValidity())) return;
        const next = { ...draft };
        saving = true;
        overlay.querySelector('.modal').inert = true;
        try {
            await save(next);
        } catch (failure) {
            error.textContent = 'Appearance could not be saved. Check browser storage or other open Studio tabs and try again.';
            error.hidden = false;
            error.scrollIntoView({ block:'nearest' });
            return;
        } finally {
            saving = false;
            overlay.querySelector('.modal').inert = false;
        }
        close();
        notify('Appearance saved', 'success');
    };
    root.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => {
        const active = draft || getTheme();
        if (active?.mode === 'system') applyTheme(active, defaults, document);
    });
}
const api = Object.freeze({ applyGlobalStyles, applyTheme, setup });
root.HordeTheme = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
