/* Chat Studio Group Chat room configuration and library presentation. */
(function (root) {
'use strict';
function create(ports) {
    const { state, document, fetchRoomModelSettings, saveState, showToast, showConfirmModal, configureContextSliderForModel, updateContextSliderUI, cssUrl, escapeHTML, switchView, isChatBusy } = ports;
function setupRoomsLogic() {
    // Library Tabs
    const tabs = document.querySelectorAll('#library-view .tab');
    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const rooms = tab.dataset.tab === 'rooms';
            const search = document.getElementById('lib-search');
            search.placeholder = rooms ? 'Search rooms or members' : 'Search characters or tags';
            search.setAttribute('aria-label', search.placeholder);
            search.value = rooms ? state.libFilter.roomSearch || '' : state.libFilter.search || '';
            document.getElementById('lib-sort').classList.toggle('hidden', rooms);
            document.getElementById('lib-tags-list').classList.toggle('hidden', rooms);

            if (tab.dataset.tab === 'characters') {
                document.getElementById('lib-characters-pane').classList.remove('hidden');
                document.getElementById('lib-rooms-pane').classList.add('hidden');
                document.getElementById('create-new-char-btn').classList.remove('hidden');
                document.getElementById('create-new-room-btn').classList.add('hidden');
            } else {
                document.getElementById('lib-characters-pane').classList.add('hidden');
                document.getElementById('lib-rooms-pane').classList.remove('hidden');
                document.getElementById('create-new-char-btn').classList.add('hidden');
                document.getElementById('create-new-room-btn').classList.remove('hidden');
                renderRooms();
            }
        };
    });

    const roomOverlay = document.getElementById('room-studio-overlay');
    document.getElementById('create-new-room-btn').onclick = () => {
        state.editingRoom = {
            id: 'room_' + Date.now(),
            name: 'New Sequence',
            scenario: '',
            avatar: '',
            bg: '',
            lorebook: [],
            model: state.globalSettings.defaultModel,
            maxTokens: 2048,
            contextSize: 8192,
            temp: 0.9,
            topP: 1.0,
            topK: 0,
            repPenalty: 1.0,
            minP: 0.0,
            freqPenalty: 0.0,
            presPenalty: 0.0,
            reasoning: false,
            includeReasoning: false,
            reasoningEffort: '',
            characterIds: [],
            authorsNote: '',
            authorsNoteDepth: 4,
            authorsNoteFreq: 1
        };
        openRoomStudio();
    };

    document.getElementById('close-room-studio-btn').onclick = () => roomOverlay.classList.add('hidden');

    document.getElementById('add-room-lore-btn').onclick = () => {
        if (!state.editingRoom.lorebook) state.editingRoom.lorebook = [];
        state.editingRoom.lorebook.push({ keyword: 'New Keyword', text: 'description...', weight: 'knowledge' });
        renderRoomLoreList();
    };

    document.getElementById('fetch-room-model-btn').onclick = fetchRoomModelSettings;

    document.getElementById('save-room-btn').onclick = async () => {
        const r = state.editingRoom;
        if (!r) return;
        r.name = document.getElementById('room-name').value.trim() || 'Unnamed Room';
        r.scenario = document.getElementById('room-scenario').value.trim();
        r.avatar = document.getElementById('room-avatar').value.trim();
        r.bg = document.getElementById('room-bg').value.trim();
        r.model = document.getElementById('room-model').value.trim();
        r.contextSize = parseInt(document.getElementById('room-context-size').value) || 8192;
        r.maxTokens = parseInt(document.getElementById('room-max-tokens').value) || 2048;
        r.temp = parseFloat(document.getElementById('room-temp').value) || 0.9;
        r.topP = parseFloat(document.getElementById('room-top-p').value) || 1.0;
        r.topK = parseInt(document.getElementById('room-top-k').value) || 0;
        r.repPenalty = parseFloat(document.getElementById('room-rep-penalty').value) || 1.0;
        r.minP = parseFloat(document.getElementById('room-min-p').value) || 0;
        r.freqPenalty = parseFloat(document.getElementById('room-freq-penalty').value) || 0;
        r.presPenalty = parseFloat(document.getElementById('room-pres-penalty').value) || 0;

        r.reasoning = document.getElementById('room-reasoning').checked;
        r.includeReasoning = document.getElementById('room-include-reasoning').checked;
        r.reasoningEffort = document.getElementById('room-reasoning-effort').value;

        r.authorsNote = document.getElementById('room-authors-note').value.trim();
        r.authorsNoteDepth = parseInt(document.getElementById('room-authors-note-depth').value) || 4;
        r.authorsNoteFreq = parseInt(document.getElementById('room-authors-note-freq').value) || 1;

        // Find checked chars
        const charBoxes = document.querySelectorAll('.room-char-checkbox input');
        r.characterIds = Array.from(charBoxes).filter(b => b.checked).map(b => b.value);
        if (r.characterIds.length === 0) {
            showToast('Choose at least one character for this room.', 'error');
            return;
        }

        const index = state.rooms.findIndex(room => room.id === r.id);
        if (index !== -1) {
            state.rooms[index] = JSON.parse(JSON.stringify(r));
        } else {
            state.rooms.push(JSON.parse(JSON.stringify(r)));
        }
        await saveState();
        roomOverlay.classList.add('hidden');
        renderRooms();
        showToast('Room Saved!', 'success');
    };

    document.getElementById('delete-room-btn').onclick = () => {
        showConfirmModal('Delete Room', 'Permanently destroy this scenario?', async () => {
            if (isChatBusy()) return showToast('Wait for the current reply or stop it before changing chat history.', 'info');
            state.rooms = state.rooms.filter(room => room.id !== state.editingRoom.id);
            delete state.chats[state.editingRoom.id];
            await saveState();
            roomOverlay.classList.add('hidden');
            renderRooms();
        });
    };
}

function openRoomStudio(roomId = null) {
    if (roomId) {
        const room = state.rooms.find(r => r.id === roomId);
        if (!room) return;
        state.editingRoom = JSON.parse(JSON.stringify(room));
        document.getElementById('delete-room-btn').style.display = 'block';
    } else {
        document.getElementById('delete-room-btn').style.display = 'none';
    }

    const r = state.editingRoom;
    document.getElementById('room-name').value = r.name || '';
    document.getElementById('room-scenario').value = r.scenario || '';
    document.getElementById('room-avatar').value = r.avatar || '';
    document.getElementById('room-bg').value = r.bg || '';
    document.getElementById('room-model').value = r.model || '';
    configureContextSliderForModel('room-context-size', r.model, r.contextSize || 8192);
    updateContextSliderUI('room-context-size', 'room-context-size-val', 'room-context-size-badge');
    document.getElementById('room-max-tokens').value = r.maxTokens || 2048;
    document.getElementById('room-temp').value = r.temp || 0.9;
    document.getElementById('room-top-p').value = r.topP || 1.0;
    document.getElementById('room-top-k').value = r.topK || 0;
    document.getElementById('room-rep-penalty').value = r.repPenalty || 1.0;
    document.getElementById('room-min-p').value = r.minP || 0.0;
    document.getElementById('room-freq-penalty').value = r.freqPenalty || 0.0;
    document.getElementById('room-pres-penalty').value = r.presPenalty || 0.0;

    document.getElementById('room-reasoning').checked = !!r.reasoning;
    document.getElementById('room-include-reasoning').checked = !!r.includeReasoning;
    document.getElementById('room-reasoning-effort').value = r.reasoningEffort || '';

    document.getElementById('room-authors-note').value = r.authorsNote || '';
    document.getElementById('room-authors-note-depth').value = r.authorsNoteDepth !== undefined ? r.authorsNoteDepth : 4;
    document.getElementById('room-authors-note-freq').value = r.authorsNoteFreq !== undefined ? r.authorsNoteFreq : 1;

    renderRoomLoreList();

    const charSelect = document.getElementById('room-char-selection');
    charSelect.innerHTML = '';
    state.characters.forEach(c => {
        const label = document.createElement('label');
        label.className = `room-char-checkbox ${r.characterIds.includes(c.id) ? 'selected' : ''}`;
        label.innerHTML = `
            <div style="width:24px; height:24px; border-radius:6px; background:var(--surface3); background-size:cover; background-image:url('${cssUrl(c.avatar)}')"></div>
            <span>${escapeHTML(c.name)}</span>
            <input type="checkbox" value="${escapeHTML(c.id)}" ${r.characterIds.includes(c.id) ? 'checked' : ''}>
        `;
        label.querySelector('input').addEventListener('change', function() {
            if(this.checked) label.classList.add('selected');
            else label.classList.remove('selected');
        });
        charSelect.appendChild(label);
    });

    document.getElementById('room-studio-overlay').classList.remove('hidden');
}

function renderRoomLoreList() {
    const list = document.getElementById('room-lore-entries');
    if (!list) return;
    list.innerHTML = '';
    const lorebook = state.editingRoom?.lorebook || [];
    
    lorebook.forEach((entry, idx) => {
        const div = document.createElement('div');
        div.style.display = 'flex';
        div.style.flexDirection = 'column';
        div.style.gap = '8px';
        div.style.background = 'var(--surface2)';
        div.style.padding = '12px';
        div.style.borderRadius = '8px';
        div.style.border = '1px solid var(--border)';
        
        div.innerHTML = `
            <div style="display:flex; gap:8px;">
                <input type="text" class="form-input room-lore-kw" style="flex:1;" value="${escapeHTML(entry.keyword || '')}" placeholder="Keyword(s)">
                <select class="form-select room-lore-wt" style="width:120px;">
                    <option value="knowledge" ${entry.weight === 'knowledge' ? 'selected' : ''}>Knowledge</option>
                    <option value="truth" ${entry.weight === 'truth' ? 'selected' : ''}>Truth</option>
                </select>
                <button class="tool-btn tool-btn-danger room-lore-del">✕</button>
            </div>
            <textarea class="form-textarea room-lore-txt" rows="2" placeholder="Entry context...">${escapeHTML(entry.text || '')}</textarea>
        `;
        
        div.querySelector('.room-lore-kw').onchange = (e) => entry.keyword = e.target.value;
        div.querySelector('.room-lore-wt').onchange = (e) => entry.weight = e.target.value;
        div.querySelector('.room-lore-txt').onchange = (e) => entry.text = e.target.value;
        
        div.querySelector('.room-lore-del').onclick = () => {
            state.editingRoom.lorebook.splice(idx, 1);
            renderRoomLoreList();
        };
        list.appendChild(div);
    });
}

function renderRooms() {
    const grid = document.getElementById('room-grid');
    grid.innerHTML = '';
    const query = state.libFilter?.roomSearch?.trim().toLowerCase();
    const matching = query ? state.rooms.filter(room => [room.name, room.scenario,
        ...state.characters.filter(c => room.characterIds?.includes(c.id)).map(c => c.name)]
        .some(value => String(value || '').toLowerCase().includes(query))) : state.rooms;
    if (state.rooms.length && !matching.length)
        grid.innerHTML = '<p class="form-hint">No rooms match this search.</p>';
    matching.forEach(room => {
        const card = document.createElement('div');
        card.className = 'char-card';
        card.innerHTML = `
            <div class="char-card-banner" style="height: 80px; ${room.bg ? `background-image:url('${cssUrl(room.bg)}')` : ''}; ${room.avatar ? `display:flex; justify-content:center; align-items:flex-end; padding-bottom:10px;` : ''}">
                ${room.avatar ? `<div class="char-card-avatar" style="background-image:url('${cssUrl(room.avatar)}'); width:50px; height:50px; border-radius:50%; border:2px solid var(--surface2); background-size:cover; margin-top:20px;"></div>` : ''}
            </div>
            <div class="char-card-body">
                <div class="char-card-name">${escapeHTML(room.name)}</div>
                <div class="char-card-desc" style="font-style: italic;">${room.characterIds.length} members engaged</div>
                <div class="char-card-desc" style="white-space: pre-wrap; font-size: 0.8rem; height:40px; overflow:hidden;">${escapeHTML(room.scenario || 'No scenario')}</div>
                <div class="char-card-actions"><button class="btn btn-primary char-card-play enter-room-btn">Play</button><button class="btn btn-ghost edit-room-bottom-btn">Edit</button></div>
            </div>
        `;
        card.querySelector('.edit-room-bottom-btn').onclick = (e) => {
            e.stopPropagation();
            openRoomStudio(room.id);
        };
        card.querySelector('.enter-room-btn').onclick = () => {
            state.activeRoomId = room.id;
            state.activeCharId = null;
            switchView('chat');
        };
        grid.appendChild(card);
    });

    if (state.rooms.length === 0) {
        grid.innerHTML = '<div class="empty-state"><h3>No Rooms Yet</h3><p>Click "+ New Room" to start a multi-character simulation</p></div>';
    }
}
    return Object.freeze({ setupRoomsLogic, openRoomStudio, renderRoomLoreList, renderRooms });
}
const api = Object.freeze({ create });
root.HordeRooms = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
