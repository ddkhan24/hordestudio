/* Chat Studio Persona data, editor, selection and presentation. */
(function (root) {
'use strict';
function normalizePersona(persona = {}) {
    return {
        ...persona,
        id: String(persona.id || `persona_${Date.now()}`).slice(0, 100),
        name: String(persona.name || 'Unnamed Persona').slice(0, 120),
        text: String(persona.text || '').slice(0, 12000),
        age: String(persona.age || '').slice(0, 40),
        pronouns: String(persona.pronouns || '').slice(0, 80),
        appearance: String(persona.appearance || '').slice(0, 2000),
        publicIdentity: String(persona.publicIdentity || '').slice(0, 2000),
        reputation: String(persona.reputation || '').slice(0, 2000),
        color: /^#[0-9a-f]{6}$/i.test(String(persona.color || ''))
            ? String(persona.color).toUpperCase() : '#4A90E2'
    };
}

function personaPromptText(persona) {
    if (!persona) return '';
    const p = normalizePersona(persona);
    return [
        `Name: ${p.name}`,
        p.age ? `Age: ${p.age}` : '',
        p.pronouns ? `Pronouns: ${p.pronouns}` : '',
        p.appearance ? `Visible appearance: ${p.appearance}` : '',
        p.publicIdentity ? `Public identity: ${p.publicIdentity}` : '',
        p.reputation ? `Reputation and what others may have heard: ${p.reputation}` : '',
        p.text ? `Additional roleplay notes: ${p.text}` : ''
    ].filter(Boolean).join('\n');
}

function create(ports) {
    const { state, document, saveState, showToast, normalizeUploadedImage, cssColor, cssUrl, escapeHTML, getSessionForOwner, renderChat } = ports;
    function chatPersona(session = getSessionForOwner?.(state.activeRoomId || state.activeCharId)) {
        const id = session?.personaId ?? state.activePersonaId;
        return state.personas.find(persona => persona.id === id) || null;
    }

    function usePersona(id) {
        for (const sessions of Object.values(state.chats || {})) {
            if (!Array.isArray(sessions)) continue;
            for (const session of sessions) {
                if (session?.id && !session.role && session.personaId === undefined)
                    session.personaId = state.activePersonaId || '';
            }
        }
        const session = state.view === 'chat' ? getSessionForOwner?.(state.activeRoomId || state.activeCharId) : null;
        if (session) session.personaId = id;
        else state.activePersonaId = id;
        return !!session;
    }

function setupPersonasLogic() {
    const btn = document.getElementById('personas-modal-btn');
    const overlay = document.getElementById('personas-modal-overlay');
    const closeBtn = document.getElementById('close-personas-btn');
    const nameInput = document.getElementById('persona-name');
    const descInput = document.getElementById('persona-desc');
    const colorInput = document.getElementById('persona-color');
    const structuredInputs = {
        age: document.getElementById('persona-age'),
        pronouns: document.getElementById('persona-pronouns'),
        appearance: document.getElementById('persona-appearance'),
        publicIdentity: document.getElementById('persona-public-identity'),
        reputation: document.getElementById('persona-reputation')
    };
    
    if (btn) btn.onclick = () => {
        renderPersonasList();
        overlay.classList.remove('hidden');
    };
    if (closeBtn) closeBtn.onclick = () => overlay.classList.add('hidden');

    document.getElementById('add-persona-btn').onclick = async () => {
        const p = normalizePersona({ id: 'persona_' + Date.now(), name: 'New Persona', text: '', color: '#4A90E2' });
        state.personas.push(p);
        const inChat = usePersona(p.id);
        await saveState();
        renderPersonasList();
        selectPersona(p.id);
        if (inChat) renderChat();
    };

    nameInput.oninput = () => {
        const p = state.personas.find(x => x.id === (document.getElementById('persona-edit-pane').dataset.id));
        if (p) p.name = nameInput.value;
    };
    nameInput.onblur = renderPersonasList;

    descInput.oninput = () => {
        const p = state.personas.find(x => x.id === (document.getElementById('persona-edit-pane').dataset.id));
        if (p) p.text = descInput.value;
    };
    colorInput.oninput = () => {
        const p = state.personas.find(x => x.id === document.getElementById('persona-edit-pane').dataset.id);
        if (p) p.color = /^#[0-9a-f]{6}$/i.test(colorInput.value) ? colorInput.value.toUpperCase() : '#4A90E2';
    };
    Object.entries(structuredInputs).forEach(([field, input]) => {
        if (!input) return;
        input.oninput = () => {
            const p = state.personas.find(x => x.id === document.getElementById('persona-edit-pane').dataset.id);
            if (p) p[field] = input.value.slice(0, field === 'age' ? 40 : field === 'pronouns' ? 80 : 2000);
        };
    });

    document.getElementById('save-persona-btn').onclick = async () => {
        await saveState();
        renderPersonasList();
        showToast('Persona saved', 'success');
    };

    document.getElementById('set-active-persona-btn').onclick = async () => {
        const id = document.getElementById('persona-edit-pane').dataset.id;
        const inChat = usePersona(id);
        await saveState();
        renderPersonasList();
        if (inChat) renderChat();
        showToast(inChat ? 'Persona set for this chat' : 'Persona set for new chats', 'success');
    };

    const pUpload = document.getElementById('persona-upload-area');
    const pInput = document.getElementById('persona-input');
    if (pUpload && pInput) {
        pUpload.onclick = () => pInput.click();
        pInput.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
                const optimized = await normalizeUploadedImage(file, 256, 0.8);
                const p = state.personas.find(x => x.id === document.getElementById('persona-edit-pane').dataset.id);
                if (p) {
                    p.avatar = optimized;
                    document.getElementById('persona-preview').innerHTML = `<img src="${optimized}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`;
                }
            } catch (error) {
                showToast(`Image upload failed: ${error.message}`, 'error');
            } finally { e.target.value = ''; }
        };
    }

    document.getElementById('delete-persona-btn').onclick = () => {
        const id = document.getElementById('persona-edit-pane').dataset.id;
        ports.showConfirmModal('Delete Persona', 'Delete this persona and reassign its chats?', async () => {
            state.personas = state.personas.filter(p => p.id !== id);
            if (state.activePersonaId === id) state.activePersonaId = state.personas[0]?.id || null;
            for (const sessions of Object.values(state.chats || {})) {
                if (!Array.isArray(sessions)) continue;
                for (const session of sessions) {
                    if (session?.personaId === id) session.personaId = state.activePersonaId || state.personas[0]?.id || '';
                }
            }
            await saveState();
            renderPersonasList();
            if (state.view === 'chat') renderChat();
        });
    };
}

function renderPersonasList() {
    const list = document.getElementById('personas-list');
    list.innerHTML = '';
    
    const editPane = document.getElementById('persona-edit-pane');
    const emptyPane = document.getElementById('persona-empty-pane');
    
    if (state.personas.length === 0) {
        editPane.style.display = 'none';
        emptyPane.style.display = 'flex';
        return;
    }

    const inChat = state.view === 'chat' && !!(state.activeRoomId || state.activeCharId);
    const activeId = inChat ? chatPersona()?.id : state.activePersonaId;
    document.getElementById('set-active-persona-btn').textContent = inChat ? 'Use in this chat' : 'Use for new chats';
    state.personas.forEach(p => {
        const div = document.createElement('div');
        div.className = `persona-list-item`;
        div.dataset.id = p.id;
        const isActive = p.id === activeId;
        if (isActive) div.style.borderLeft = `3px solid ${cssColor(p.color || '#4A90E2', '#4A90E2')}`;
        
        const avatarHtml = p.avatar
            ? `<div style="width:32px;height:32px;border-radius:50%;background-image:url('${cssUrl(p.avatar)}');background-size:cover;background-position:center;flex-shrink:0;border:1px solid var(--border2);"></div>`
            : `<div style="width:32px;height:32px;border-radius:50%;background:var(--surface3);flex-shrink:0;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:0.75rem;color:var(--text-3);">👤</div>`;

        div.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;width:100%;">
                ${avatarHtml}
                <div style="flex:1;min-width:0;">
                    <div class="persona-list-item-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML(p.name || 'Unnamed Persona')}</div>
                    ${isActive ? '<div class="persona-list-item-badge">Active</div>' : ''}
                </div>
            </div>
        `;
        div.onclick = () => selectPersona(p.id);
        list.appendChild(div);
    });

    const selectedId = state.personas.some(persona => persona.id === editPane.dataset.id)
        ? editPane.dataset.id : activeId || state.personas[0].id;
    selectPersona(selectedId);
}

function selectPersona(id) {
    const p = state.personas.find(x => x.id === id);
    if (!p) return;
    const editPane = document.getElementById('persona-edit-pane');
    const emptyPane = document.getElementById('persona-empty-pane');
    
    editPane.style.display = 'flex';
    emptyPane.style.display = 'none';
    editPane.dataset.id = id;
    
    const nameInput = document.getElementById('persona-name');
    const descInput = document.getElementById('persona-desc');
    const colorInput = document.getElementById('persona-color');
    if (document.activeElement !== nameInput) nameInput.value = p.name;
    if (document.activeElement !== descInput) descInput.value = p.text;
    if (colorInput) colorInput.value = /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#4A90E2';
    const structuredInputs = {
        age: document.getElementById('persona-age'),
        pronouns: document.getElementById('persona-pronouns'),
        appearance: document.getElementById('persona-appearance'),
        publicIdentity: document.getElementById('persona-public-identity'),
        reputation: document.getElementById('persona-reputation')
    };
    Object.entries(structuredInputs).forEach(([field, input]) => {
        if (input && document.activeElement !== input) input.value = p[field] || '';
    });
    
    const preview = document.getElementById('persona-preview');
    if (preview) {
        if (p.avatar) {
            preview.innerHTML = `<img src="${escapeHTML(p.avatar)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`;
        } else {
            preview.innerHTML = '<span>Upload</span>';
        }
    }
    
    // update list highlighting
    Array.from(document.getElementById('personas-list').children).forEach(child => {
        child.classList.remove('active');
        if (child.dataset.id === p.id) {
            child.classList.add('active');
        }
    });
}
    return Object.freeze({ normalizePersona, personaPromptText, setupPersonasLogic, renderPersonasList, selectPersona, chatPersona });
}
const api = Object.freeze({ create, normalizePersona, personaPromptText });
root.HordePersonas = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
