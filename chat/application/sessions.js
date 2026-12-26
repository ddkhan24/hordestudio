/* Chat Studio session selection and lifecycle. */
(function (root) {
'use strict';
function create(ports) {
    const { state, document, CHAT_MEMORY_VERSION, getSessionForOwner, continuityIdFor, ensureChatContinuity, cloneChatContinuity, ensureChatMessageIds, newChatMemoryId, saveState, renderChat, showToast, prompt } = ports;
function getCurrentSession() {
    const id = state.activeRoomId || state.activeCharId;
    if (!id) return null;
    if (!state.chats[id]) state.chats[id] = [];

    // Migration/Setup: Ensure at least one session exists
    if (!Array.isArray(state.chats[id])) {
        // Fix for legacy data if needed
        state.chats[id] = [];
    }

    if (state.chats[id].length === 0 || typeof state.chats[id][0] === 'string' || state.chats[id][0].role) {
        // This should have been handled by migration, but as a safeguard:
        let oldMsgs = Array.isArray(state.chats[id]) && state.chats[id][0]?.role ? state.chats[id] : [];

        state.chats[id] = [{ id: 'session_' + Date.now(), name: 'Default Session', messages: oldMsgs }];
        state.activeSessionId[id] = state.chats[id][0].id;
    }

    const sessionId = state.activeSessionId[id];
    let session = state.chats[id].find(s => s.id === sessionId);
    if (!session) {
        session = state.chats[id][0];
        state.activeSessionId[id] = session.id;
    }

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
    const mode = ['continue', 'fork', 'fresh'].includes(requestedMode)
        ? requestedMode : (modeSelect?.value || 'continue');
    let continuityId = continuityIdFor(id);
    if (previous && mode === 'continue') {
        continuityId = ensureChatContinuity(previous, id).id;
    } else if (previous && mode === 'fork') {
        continuityId = cloneChatContinuity(ensureChatContinuity(previous, id), id).id;
    }
    const newSess = {
        id: 'session_' + Date.now(),
        name: 'New Session ' + (state.chats[id].length + 1),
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
    await saveState();
    renderChat();
    const continuityLabel = mode === 'fresh' ? 'fresh continuity' : mode === 'fork' ? 'forked continuity' : 'shared continuity';
    showToast(`New session started · ${continuityLabel}`);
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
    return Object.freeze({ getCurrentSession, createNewSession, characterGreetingMessage, renameCurrentSession });
}
const api = Object.freeze({ create });
root.HordeChatSessions = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
