/* Chat Studio session selection and lifecycle. */
(function (root) {
'use strict';
function create(ports) {
    const { state, document, CHAT_MEMORY_VERSION, getSessionForOwner, continuityIdFor, ensureChatContinuity, cloneChatContinuity, ensureChatMessageIds, newChatMemoryId, chatPersona, forgetSessionMemories, saveState, renderChat, showToast, prompt } = ports;
function getCurrentSession() {
    const id = state.activeRoomId || state.activeCharId;
    if (!id) return null;
    if (!state.chats[id]) state.chats[id] = [];

    // Migration/Setup: Ensure at least one session exists
    if (!Array.isArray(state.chats[id])) {
        // Fix for legacy data if needed
        state.chats[id] = [];
    }

    if (!state.chats[id].length || typeof state.chats[id][0] === 'string' || state.chats[id][0]?.role) {
        // This should have been handled by migration, but as a safeguard:
        const oldMsgs = state.chats[id][0]?.role ? state.chats[id] : [];

        state.chats[id] = [{ id: newChatMemoryId('session'), name: 'Default Session', messages: oldMsgs }];
        state.activeSessionId[id] = state.chats[id][0].id;
    }

    const sessionId = state.activeSessionId[id];
    let session = sessionId && state.chats[id].find(candidate => candidate?.id === sessionId);
    if (!session) {
        session = state.chats[id].find(candidate => candidate?.id);
        if (!session) return null;
        state.activeSessionId[id] = session.id;
    }
    if (!Array.isArray(session.messages)) session.messages = [];

    // Ensure intro message if history is empty and it's a character chat
    if (session && session.messages.length === 0 && state.activeCharId === id) {
        const char = state.characters.find(c => c.id === id);
        if (char && char.intro) {
            session.messages.push(characterGreetingMessage(char));
        }
    }

    if (session) {
        ensureChatMessageIds(session);
        ensureChatContinuity(session, id);
    }

    return session;
}

async function createNewSession(requestedMode = '') {
    const id = state.activeRoomId || state.activeCharId;
    if (!id) return;
    if (!Array.isArray(state.chats[id])) state.chats[id] = [];
    const previous = getSessionForOwner(id);
    const modeSelect = document.getElementById('new-session-continuity-mode');
    const selectedMode = requestedMode || modeSelect?.value;
    const mode = ['continue', 'fork', 'fresh'].includes(selectedMode) ? selectedMode : 'fresh';
    if (modeSelect) modeSelect.value = 'fresh';
    let continuityId = continuityIdFor(id);
    if (previous && mode === 'continue') {
        const continuity = ensureChatContinuity(previous, id);
        continuity.shared = true;
        continuityId = continuity.id;
    } else if (previous && mode === 'fork') {
        continuityId = cloneChatContinuity(ensureChatContinuity(previous, id), id).id;
    }
    const names = new Set(state.chats[id].map(session => session?.name));
    let number = state.chats[id].length + 1;
    while (names.has('New Session ' + number)) number++;
    const newSess = {
        id: newChatMemoryId('session'),
        name: 'New Session ' + number,
        personaId: chatPersona(previous)?.id || '',
        messages: [],
        continuityId,
        memoryVersion: CHAT_MEMORY_VERSION,
        lastConsolidatedIndex: 0
    };

    // If it's a character (not a room), add the intro message
    if (state.activeCharId) {
        const char = state.characters.find(c => c.id === state.activeCharId);
        if (char && char.intro) {
            newSess.messages.push(characterGreetingMessage(char));
        }
    }

    state.chats[id].push(newSess);
    ensureChatContinuity(newSess, id);
    state.activeSessionId[id] = newSess.id;
    renderChat();
    await saveState();
    const continuityLabel = mode === 'fresh' ? 'fresh memory' : mode === 'fork' ? 'copied memory' : 'shared memory';
    showToast(`New chat started · ${continuityLabel}`);
}

function characterGreetingMessage(char) {
    const seen = new Set();
    const versions = [char?.intro, ...(Array.isArray(char?.alternateGreetings) ? char.alternateGreetings : [])]
        .map(value => String(value || '').trim())
        .filter(value => value && !seen.has(value) && seen.add(value));
    const content = versions[0] || '';
    return {
        id: newChatMemoryId('message'),
        role: 'assistant',
        content,
        charId: char?.id,
        versions: versions.length > 1 ? versions : undefined,
        currentVersion: versions.length > 1 ? 0 : undefined
    };
}

async function renameCurrentSession() {
    const session = getCurrentSession();
    if (!session) return;
    
    const newName = prompt('Enter new session name:', session.name);
    if (newName && newName.trim()) {
        session.name = newName.trim();
        await saveState();
        renderChat();
    }
}
async function deleteChatSession(ownerId, session) {
    const sessions = state.chats[ownerId] || [];
    if (!sessions.includes(session)) return false;
    forgetSessionMemories(session);
    const remaining = sessions.filter(candidate => candidate !== session);
    state.chats[ownerId] = remaining;
    if (!remaining.length && (state.activeRoomId || state.activeCharId) === ownerId) {
        await createNewSession('fresh');
    } else {
        if (state.activeSessionId[ownerId] === session.id) {
            if (remaining.length) state.activeSessionId[ownerId] = remaining[0].id;
            else delete state.activeSessionId[ownerId];
        }
        renderChat();
        await saveState();
    }
    return true;
}
    return Object.freeze({ getCurrentSession, createNewSession, characterGreetingMessage, renameCurrentSession, deleteChatSession });
}
const api = Object.freeze({ create });
root.HordeChatSessions = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
