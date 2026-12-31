/* Chat Studio character library rendering, filters and selection. */
(function (root) {
'use strict';
function create(ports) {
    const { state, charGrid, document, saveState, switchView, escapeHTML, cssUrl, displayInitials, normalizeChatCreatorCapabilities, editCharacter } = ports;
function setupLibraryFilters() {
    const search = document.getElementById('lib-search');
    const sort = document.getElementById('lib-sort');

    search.oninput = () => {
        if (!document.getElementById('lib-rooms-pane').classList.contains('hidden')) {
            state.libFilter.roomSearch = search.value;
            ports.renderRooms();
            return;
        }
        state.libFilter.search = search.value.toLowerCase();
        renderLibrary();
    };

    sort.onchange = () => {
        state.libFilter.sort = sort.value;
        renderLibrary();
    };
}
function renderLibrary() {
    charGrid.innerHTML = '';
    if (!document.getElementById('lib-rooms-pane').classList.contains('hidden')) ports.renderRooms();

    // Generate filtered list
    let list = [...state.characters];

    // 1. Search
    if (state.libFilter.search) {
        list = list.filter(c => c.name.toLowerCase().includes(state.libFilter.search) || (c.tags && c.tags.some(t => t.toLowerCase().includes(state.libFilter.search))));
    }

    // 2. Tags
    if (state.libFilter.activeTag) {
        list = list.filter(c => c.tags && c.tags.includes(state.libFilter.activeTag));
    }

    // 3. Sort
    list.sort((a, b) => {
        if (state.libFilter.sort === 'name-asc') return a.name.localeCompare(b.name);
        if (state.libFilter.sort === 'name-desc') return b.name.localeCompare(a.name);
        if (state.libFilter.sort === 'favorites') {
            if (a.isFavorite && !b.isFavorite) return -1;
            if (!a.isFavorite && b.isFavorite) return 1;
            return a.name.localeCompare(b.name);
        }
        if (state.libFilter.sort === 'recent') {
            return (Number(b.lastUsedAt) || 0) - (Number(a.lastUsedAt) || 0) || a.name.localeCompare(b.name);
        }
        return 0;
    });
    const characterCount = document.getElementById('library-character-count');
    const roomCount = document.getElementById('library-room-count');
    if (characterCount) characterCount.textContent = state.characters.length;
    if (roomCount) roomCount.textContent = state.rooms?.length || 0;
    document.getElementById('library-character-unit').textContent = state.characters.length === 1 ? 'character' : 'characters';
    document.getElementById('library-room-unit').textContent = state.rooms?.length === 1 ? 'room' : 'rooms';

    list.forEach(char => {
        const card = document.createElement('div');
        card.className = 'char-card';
        const playCharacter = () => {
            char.lastUsedAt = Date.now();
            saveState().catch(() => {});
            state.activeCharId = char.id;
            state.activeRoomId = null; // Clear room state if present
            switchView('chat');
        };
        card.onclick = playCharacter;

        const isFav = !!char.isFavorite;
        const model = (char.model || state.globalSettings.defaultModel || 'Choose a model').split('/').pop();
        const tagsHtml = (char.tags || []).map(t => `<div class="mini-tag">${escapeHTML(t)}</div>`).join('');
        const capability = normalizeChatCreatorCapabilities(char.chatCapabilities);
        const capabilityLabels = [
            capability.imageUpload || capability.pdfUpload || capability.audioUpload || capability.videoUpload ? 'Attachments' : '',
            capability.webSearch ? 'Web' : '',
            capability.imageGeneration ? 'Image creation' : ''
        ].filter(Boolean);
        const capabilityHtml = capabilityLabels.length
            ? capabilityLabels.map(label => `<div class="mini-tag char-capability-tag">${escapeHTML(label)}</div>`).join('')
            : '<div class="mini-tag char-capability-tag muted">Text only</div>';
        const avatarInitials = displayInitials(char.name);

        card.innerHTML = `
            <div class="char-card-banner${char.bg ? '' : ' character-cover'}" ${!char.bg && char.id === 'char_aris_adv' ? 'data-art="aris"' : ''} style="${char.bg ? `background-image:url('${cssUrl(char.bg)}')` : ''}">
                <button class="char-card-fav-btn ${isFav ? 'active' : ''}" type="button" data-id="${escapeHTML(char.id)}" aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}" aria-pressed="${isFav}">${isFav ? '❤️' : '🤍'}</button>
                <div class="char-card-avatar-wrap">
                    <div class="char-card-avatar${char.avatar ? ' has-image' : ''}" style="${char.avatar ? `background-image:url('${cssUrl(char.avatar)}')` : ''}" aria-hidden="true">${char.avatar ? '' : escapeHTML(avatarInitials)}</div>
                </div>
            </div>
            <div class="char-card-body">
                <div class="char-card-name">${escapeHTML(char.name)}</div>
                <div class="char-card-desc">${escapeHTML(char.desc || 'No description provided.')}</div>
                <div class="char-card-tags">${tagsHtml}${capabilityHtml}</div>
                <div class="char-card-tag">${escapeHTML(model)}</div>
                <div class="char-card-actions">
                    <button class="btn btn-primary char-card-play" type="button">Play</button>
                    <button class="btn btn-ghost char-card-edit" type="button" title="Edit in Character Studio">Edit</button>
                </div>
            </div>
        `;
        
        card.querySelector('.char-card-fav-btn').onclick = async (e) => {
            e.stopPropagation();
            char.isFavorite = !char.isFavorite;
            const idx = state.characters.findIndex(c => c.id === char.id);
            if (idx !== -1) state.characters[idx].isFavorite = char.isFavorite;
            await saveState();
            renderLibrary();
        };
        card.querySelector('.char-card-play').onclick = (event) => {
            event.stopPropagation();
            playCharacter();
        };
        card.querySelector('.char-card-edit').onclick = (event) => {
            event.stopPropagation();
            editCharacter(char.id);
            switchView('studio');
        };

        charGrid.appendChild(card);
    });

    // Render Tags List in Filter Bar
    const allTags = new Set();
    state.characters.forEach(c => (c.tags || []).forEach(t => allTags.add(t)));
    const tagsContainer = document.getElementById('lib-tags-list');
    tagsContainer.innerHTML = '';
    
    if (allTags.size > 0) {
        const allBtn = document.createElement('div');
        allBtn.className = `tag-pill ${!state.libFilter.activeTag ? 'active' : ''}`;
        allBtn.textContent = 'All';
        allBtn.onclick = () => { state.libFilter.activeTag = null; renderLibrary(); };
        tagsContainer.appendChild(allBtn);
        
        Array.from(allTags).sort().forEach(tag => {
            const btn = document.createElement('div');
            btn.className = `tag-pill ${state.libFilter.activeTag === tag ? 'active' : ''}`;
            btn.textContent = tag;
            btn.onclick = () => {
                state.libFilter.activeTag = (state.libFilter.activeTag === tag) ? null : tag;
                renderLibrary();
            };
            tagsContainer.appendChild(btn);
        });
    }

    if (list.length === 0) {
        charGrid.innerHTML = '<div class="empty-state"><h3>No characters match your filter</h3><p>Try adjusting your search or tags</p></div>';
    }
}

    return Object.freeze({ setupLibraryFilters, renderLibrary });
}
const api = Object.freeze({ create });
root.HordeChatLibrary = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
