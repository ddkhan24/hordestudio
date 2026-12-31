/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___) {
function create(__hordeExtractPorts___) {
const drafts = new WeakMap();
let draftSession;

function swapChatDraft(session) {
    if (session === draftSession) return;
    const mode = document.getElementById('new-session-continuity-mode');
    if (mode) mode.value = 'fresh';
    delete document.getElementById('chat-status-col').dataset.session;
    const input = document.getElementById('user-input');
    if (draftSession) {
        drafts.set(draftSession, input.value);
        input.value = (session && drafts.get(session)) || '';
    }
    draftSession = session;
    input.dispatchEvent(new Event('input'));
}

function fillChatDraft(session, draft, previous) {
    if (!session) return false;
    if (__hordeExtractPorts___.state.view !== 'chat'
        || __hordeExtractPorts___.getCurrentSession() !== session || draftSession !== session) {
        if ((drafts.get(session) || '') !== previous) return false;
        drafts.set(session, draft);
        return true;
    }
    const input = document.getElementById('user-input');
    if (input.value !== previous) return false;
    input.value = draft;
    input.dispatchEvent(new Event('input'));
    return true;
}

function setupChatLogic() {
    (0, __hordeExtractPorts___.setupChatCapabilityControls)();
    const tools = document.getElementById('chat-more-tools');
    const extra = document.getElementById('chat-extra-actions');
    const header = tools.parentElement;
    const narrow = window.matchMedia('(max-width: 1050px)');
    const small = window.matchMedia('(max-width: 760px)');
    const panel = document.getElementById('chat-status-col');
    const toggleHud = document.getElementById('toggle-chat-hud-btn');
    const active = () => __hordeExtractPorts___.state.view === 'chat';
    document.addEventListener('horde-memory-close', () => {
        if (active()) renderChatPin(__hordeExtractPorts___.getCurrentSession());
    });
    const reader = document.getElementById('chat-reader');
    const profile = document.getElementById('chat-reader-toggle');
    profile.onclick = () => {
        reader.hidden = !reader.hidden;
        profile.setAttribute('aria-pressed', String(!reader.hidden));
    };
    reader.querySelectorAll('[data-reader-tool]').forEach(button => {
        button.onclick = () => document.getElementById(button.dataset.readerTool)?.click();
    });
    const layout = () => {
        tools.open = false;
        const memory = document.getElementById('open-vector-memory-btn');
        const actions = ['chat-session-tools', 'continue-chat-btn', 'reroll-chat-btn', 'impersonate-btn'];
        for (const id of actions) {
            const control = document.getElementById(id);
            if (small.matches || (id === 'chat-session-tools' && narrow.matches)) extra.appendChild(control);
            else if (id === 'chat-session-tools') header.insertBefore(control, memory);
            else document.getElementById('chat-writing-tools').appendChild(control);
        }
    };
    layout();
    small.addEventListener('change', layout);
    narrow.addEventListener('change', () => {
        layout();
        delete panel.dataset.session;
        if (active()) __hordeExtractPorts___.renderChat();
    });
    for (const details of [tools, document.getElementById('chat-studio-more')]) {
        document.addEventListener('click', event => {
            if (details.open && (!details.contains(event.target) || event.target.closest('button'))) details.open = false;
        });
        document.addEventListener('focusin', event => {
            if (!details.contains(event.target)) details.open = false;
        });
        details.onkeydown = event => {
            if (event.key === 'Escape' && details.open) {
                event.preventDefault();
                details.open = false;
                details.querySelector('summary').focus();
            }
        };
    }
    document.getElementById('close-chat-hud').onclick = () => toggleHud.click();
    document.addEventListener('keydown', event => {
        if (event.defaultPrevented || !active() || event.key !== 'Escape' || !narrow.matches ||
            panel.classList.contains('hidden') || document.querySelector('.modal-bg:not(.hidden), .modal-overlay:not(.hidden), dialog[open]')) return;
        event.preventDefault();
        toggleHud.click();
    });
    const sendBtn = document.getElementById('send-btn');
    const userInput = document.getElementById('user-input');

    userInput.oninput = () => {
        userInput.style.height = 'auto';
        userInput.style.height = userInput.scrollHeight + 'px';
        (0, __hordeExtractPorts___.updateChatSendButton)();
    };

    sendBtn.onclick = () => {
        if ((0, __hordeExtractPorts___.generationController)) {
            (0, __hordeExtractPorts___.generationController).abort();
        } else {
            (0, __hordeExtractPorts___.handleChat)();
        }
    };

    document.getElementById('reroll-chat-btn').onclick = () => {
        if ((0, __hordeExtractPorts___.generationController)) return (0, __hordeExtractPorts___.showToast)('Please wait for current generation to finish or stop it.', 'info');
        (0, __hordeExtractPorts___.handleChat)(true);
    };

    // ⏩ Continue: AI writes the next message with no user turn in between.
    document.getElementById('continue-chat-btn').onclick = async () => {
        if ((0, __hordeExtractPorts___.generationController)) return (0, __hordeExtractPorts___.showToast)('Please wait for current generation to finish or stop it.', 'info');
        const session = (0, __hordeExtractPorts___.getCurrentSession)();
        if (!session || !session.messages || !session.messages.length) return (0, __hordeExtractPorts___.showToast)('Nothing to continue yet.', 'info');
        // In rooms, continue as the character who spoke last
        let contCharId = null;
        if ((0, __hordeExtractPorts___.state).activeRoomId) {
            const lastAi = [...session.messages].reverse().find(m => m.role === 'assistant' && m.charId);
            if (!lastAi) return (0, __hordeExtractPorts___.showToast)('Pick a character to speak first.', 'info');
            contCharId = lastAi.charId;
        }
        // Stash any half-typed draft so handleChat's empty-input path is used
        const stash = userInput.value;
        userInput.value = '';
        await (0, __hordeExtractPorts___.handleChat)(false, contCharId);
        if (stash) fillChatDraft(session, stash, '');
    };

    // ✍️ Impersonate: AI drafts the USER's next message into the input box.
    document.getElementById('impersonate-btn').onclick = (0, __hordeExtractPorts___.impersonateUser);

    userInput.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if ((0, __hordeExtractPorts___.generationController)) return;
            (0, __hordeExtractPorts___.handleChat)();
        }
    };

    document.getElementById('clear-history-btn').onclick = () => {
        const state = __hordeExtractPorts___.state;
        const ownerId = state.activeRoomId || state.activeCharId;
        const session = __hordeExtractPorts___.getCurrentSession();
        if (!session) return;
        (0, __hordeExtractPorts___.showConfirmModal)('Delete Chat', 'Delete this chat, its messages and the memories it contributed?', async () => {
            if ((0, __hordeExtractPorts___.chatTurnInProgress) || (0, __hordeExtractPorts___.generationController)) return (0, __hordeExtractPorts___.showToast)('Wait for the current reply or stop it before changing chat history.', 'info');
            if (!await __hordeExtractPorts___.deleteChatSession(ownerId, session)) return;
            const retainedAssets = new Set();
            for (const sessions of Object.values(state.chats)) {
                if (!Array.isArray(sessions)) continue;
                for (const chat of sessions) {
                    for (const message of chat?.messages || []) {
                        for (const attachment of message?.attachments || []) {
                            if (attachment?.id) retainedAssets.add(attachment.id);
                        }
                    }
                }
            }
            for (const message of session.messages || []) {
                const attachments = (message?.attachments || []).filter(attachment => !retainedAssets.has(attachment?.id));
                if (attachments.length) await __hordeExtractPorts___.deleteChatMessageAssets({ attachments });
            }
            __hordeExtractPorts___.showToast('Chat deleted', 'info');
        });
    };

    document.getElementById('roll-dice-btn').onclick = async () => {
            if ((0, __hordeExtractPorts___.chatTurnInProgress) || (0, __hordeExtractPorts___.generationController)) return (0, __hordeExtractPorts___.showToast)('Wait for the current reply or stop it before changing chat history.', 'info');
        const session = (0, __hordeExtractPorts___.getCurrentSession)();
        if (!session) return;
        const roll = Math.floor(Math.random() * 6) + 1;
        const rollMsg = `*You rolled a ${roll} on a six-sided die.*`;
        const message = { id: __hordeExtractPorts___.newChatMemoryId('message'), role: 'user', content: rollMsg };
        session.messages.push(message);
        try {
            await __hordeExtractPorts___.saveState();
        } catch (error) {
            const index = session.messages.indexOf(message);
            if (index !== -1) session.messages.splice(index, 1);
            __hordeExtractPorts___.showToast('Could not save the roll. ' + error.message, 'error');
        }
        if (active() && __hordeExtractPorts___.getCurrentSession() === session) __hordeExtractPorts___.renderChat();
    };
    
    document.getElementById('download-chat-btn').onclick = () => (0, __hordeExtractPorts___.exportChatTranscript)();

    document.getElementById('summarize-chat-btn').onclick = (0, __hordeExtractPorts___.summarizeStory);
    // (summarize-memory-btn is wired in setupStudioLogic — it lives in the Studio memory tab)
    document.getElementById('new-session-btn').onclick = () => (0, __hordeExtractPorts___.createNewSession)();
    document.getElementById('rename-session-btn').onclick = (0, __hordeExtractPorts___.renameCurrentSession);
    document.getElementById('session-select').onchange = async (e) => {
        const id = (0, __hordeExtractPorts___.state).activeRoomId || (0, __hordeExtractPorts___.state).activeCharId;
        (0, __hordeExtractPorts___.state).activeSessionId[id] = e.target.value;
        const modeSelect = document.getElementById('new-session-continuity-mode');
        if (modeSelect) modeSelect.value = 'fresh';
        __hordeExtractPorts___.renderChat();
        await __hordeExtractPorts___.saveState();
    };

    const toggleBtn = document.getElementById('toggle-headers-btn');
    if (toggleBtn) {
        toggleBtn.onclick = () => {
            const msgCont = document.getElementById('messages-container');
            if (msgCont) msgCont.classList.toggle('show-headers');
        };
    }
    toggleHud.onclick = async () => {
        const session = __hordeExtractPorts___.getCurrentSession();
        if (!session) return;
        if (toggleHud.dataset.setup === 'true') return document.getElementById('edit-chat-hud').click();
        const opening = panel.classList.contains('hidden');
        if (narrow.matches) {
            if (opening) panel.dataset.session = session.id;
            else delete panel.dataset.session;
        } else session.chatHudCollapsed = !opening;
        __hordeExtractPorts___.renderChat();
        if (opening && narrow.matches) document.getElementById('close-chat-hud').focus();
        else toggleHud.focus();
        if (!narrow.matches) await __hordeExtractPorts___.saveState();
    };
}

// This is a view of an existing pin. Never create, merge or search another
// continuity to fill an empty profile, including while switching rooms.
function renderChatPin(session) {
    const pin = document.getElementById('reader-pin');
    const state = __hordeExtractPorts___.state;
    const owner = state.activeRoomId || state.activeCharId;
    const book = session?.continuityId && state.chatContinuities?.[session.continuityId];
    const persona = session?.personaId ?? state.activePersonaId;
    const valid = book && book.ownerId === owner && book.id === session.continuityId &&
        state.chats[owner]?.includes(session) && Array.isArray(book.records);
    const record = valid && book.records.slice().reverse().find(item =>
        item?.pinned && item.text && item.status === 'active' && item.continuityId === book.id &&
        (item.scope !== 'relationship' || !item.personaId || item.personaId === persona) &&
        (book.shared === true || !item.sourceSessionId || item.sourceSessionId === session.id));
    pin.hidden = !record;
    pin.querySelector('p').textContent = record ? record.text : '';
}

function renderChat() {
    const sessionId = (0, __hordeExtractPorts___.state).activeRoomId || (0, __hordeExtractPorts___.state).activeCharId;
    let description = '';
    let name = '';
    let modelName = '';
    let avatar = '';
    let bg = '';
    
    const routingBar = document.getElementById('chat-routing-bar');
    routingBar.innerHTML = '';
    
    if ((0, __hordeExtractPorts___.state).activeRoomId) {
        const room = (0, __hordeExtractPorts___.state).rooms.find(r => r.id === (0, __hordeExtractPorts___.state).activeRoomId);
        if (!room) return;
        name = room.name;
        modelName = (room.model || __hordeExtractPorts___.state.globalSettings.defaultModel || 'Choose a model').split('/').pop();
        avatar = room.avatar || '';
        bg = room.bg || '';
        
        document.getElementById('open-in-studio-btn').textContent = 'Edit room';

        
        routingBar.style.display = 'flex';
        room.characterIds.forEach(cid => {
            const c = (0, __hordeExtractPorts___.state).characters.find(x => x.id === cid);
            if(!c) return;
            const btn = document.createElement('button');
            btn.className = 'routing-btn';
            btn.innerHTML = `<div class="routing-btn-avatar" style="background-image:url('${(0, __hordeExtractPorts___.cssUrl)(c.avatar)}')"></div>${(0, __hordeExtractPorts___.escapeHTML)(c.name)}`;
            btn.onclick = () => (0, __hordeExtractPorts___.handleChat)(false, c.id);
            routingBar.appendChild(btn);
        });
    } else {
        const char = (0, __hordeExtractPorts___.state).characters.find(c => c.id === (0, __hordeExtractPorts___.state).activeCharId);
        if (!char) return;
        name = char.name;
        description = typeof char.desc === 'string' ? char.desc.trim() : '';
        modelName = (char.model || __hordeExtractPorts___.state.globalSettings.defaultModel || 'Choose a model').split('/').pop();
        avatar = char.avatar;
        bg = char.bg;
        routingBar.style.display = 'none';
        
        document.getElementById('open-in-studio-btn').textContent = 'Character Studio';
    }

    const chatAvatar = document.getElementById('chat-avatar');
    chatAvatar.style.backgroundImage = avatar ? `url('${(0, __hordeExtractPorts___.cssUrl)(avatar)}')` : 'none';
    chatAvatar.textContent = avatar ? '' : (0, __hordeExtractPorts___.displayInitials)(name);
    chatAvatar.classList.toggle('has-image', !!avatar);
    chatAvatar.style.display = 'grid';
    document.getElementById('chat-char-name').textContent = name;
    document.getElementById('chat-char-model').textContent = modelName;
    (0, __hordeExtractPorts___.renderChatCapabilityBar)();
    
    document.getElementById('chat-view').style.backgroundImage = bg ? `linear-gradient(rgba(10,10,15,0.8), rgba(10,10,15,0.8)), url('${(0, __hordeExtractPorts___.cssUrl)(bg)}')` : 'none';
    document.getElementById('chat-view').style.backgroundSize = 'cover';

    const msgContainer = document.getElementById('messages-container');
    const wasAtBottom = msgContainer.scrollHeight - msgContainer.scrollTop <= msgContainer.clientHeight + 50;
    const oldScrollTop = msgContainer.scrollTop;

    msgContainer.innerHTML = '';
    
    const session = (0, __hordeExtractPorts___.getCurrentSession)();
    swapChatDraft(session);
    const reader = document.getElementById('chat-reader');
    const profile = document.getElementById('chat-reader-toggle');
    reader.hidden = profile.getAttribute('aria-pressed') !== 'true';
    const portrait = document.getElementById('reader-portrait');
    const illustrated = !avatar && sessionId === 'char_aris_adv';
    portrait.classList.toggle('hs-art', illustrated);
    if (illustrated) portrait.dataset.art = 'aris';
    else delete portrait.dataset.art;
    portrait.style.backgroundImage = chatAvatar.style.backgroundImage;
    portrait.textContent = illustrated ? '' : chatAvatar.textContent;
    reader.querySelector('figcaption').textContent = name;
    document.getElementById('reader-kind').textContent = __hordeExtractPorts___.state.activeRoomId ? 'Group room' : 'Character';
    const summary = document.getElementById('reader-summary');
    summary.textContent = description;
    summary.hidden = !description;
    renderChatPin(session);
    document.getElementById('messages-container').dataset.sessionTitle = session?.name || '';
    document.getElementById('reader-name').textContent = session?.name || 'New session';
    const persona = __hordeExtractPorts___.chatPersona(session);
    document.getElementById('reader-persona').textContent = 'Playing as ' + (persona?.name || 'yourself');
    const count = session?.continuityId && (__hordeExtractPorts___.state.chats[sessionId] || [])
        .filter(item => item.continuityId === session.continuityId).length;
    document.getElementById('reader-scope').textContent = count > 1 ? count + ' linked sessions' : 'This session';
    const studio = reader.querySelector('[data-reader-tool="open-in-studio-btn"]');
    studio.firstChild.textContent = document.getElementById('open-in-studio-btn').textContent + ' ';
    reader.querySelector('[data-reader-tool="toggle-chat-hud-btn"]').hidden = !!__hordeExtractPorts___.state.activeRoomId;
    document.getElementById('chat-view').classList.toggle('chat-has-backdrop', !!bg);
    const messages = session ? session.messages : [];
    (0, __hordeExtractPorts___.renderChatHud)((0, __hordeExtractPorts___.state).activeRoomId ? null : (0, __hordeExtractPorts___.state).characters.find(c => c.id === (0, __hordeExtractPorts___.state).activeCharId), session);
    
    // Update Session Selector
    const sessSelect = document.getElementById('session-select');
    sessSelect.innerHTML = '';
    ((0, __hordeExtractPorts___.state).chats[sessionId] || []).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        const persona = __hordeExtractPorts___.state.personas.length > 1 ? __hordeExtractPorts___.chatPersona(s) : null;
        opt.textContent = persona ? s.name + ' · as ' + persona.name : s.name;
        opt.selected = s.id === (session ? session.id : null);
        sessSelect.appendChild(opt);
    });

    if (Array.isArray(messages)) {
        messages.forEach((msg, idx) => {
            if (msg && msg.role && msg.content !== undefined) {
                (0, __hordeExtractPorts___.appendMessageUI)(msg.role === 'assistant' ? 'ai' : msg.role, msg.content, idx, msg.charId);
            }
        });
    }
    
    if (wasAtBottom) {
        msgContainer.scrollTop = msgContainer.scrollHeight;
    } else {
        msgContainer.scrollTop = oldScrollTop;
    }
}

async function hydrateChatMessageMedia(container, message) {
    if (!container || !message) return;
    const attachments = Array.isArray(message.attachments) ? message.attachments : [];
    for (const attachment of attachments) {
        const url = await (0, __hordeExtractPorts___.chatAttachmentObjectUrl)(attachment);
        if (!url || !container.isConnected) continue;
        let element;
        if (attachment.kind === 'image') {
            element = document.createElement('img');
            element.src = url;
            element.alt = attachment.name || 'Chat image';
            element.loading = 'lazy';
        } else if (attachment.kind === 'video') {
            element = document.createElement('video');
            element.src = url;
            element.controls = true;
            element.preload = 'metadata';
        } else if (attachment.kind === 'audio') {
            element = document.createElement('audio');
            element.src = url;
            element.controls = true;
            element.preload = 'metadata';
        } else {
            element = document.createElement('a');
            element.className = 'chat-file-card';
            element.href = url;
            element.download = attachment.name || 'attachment.pdf';
            element.textContent = `📄 ${attachment.name || 'Attached PDF'}`;
        }
        container.appendChild(element);
    }
}

function renderChatCitationLinks(container, citations) {
    if (!container) return;
    const normalized = (0, __hordeExtractPorts___.normalizeChatCitations)(citations);
    if (!normalized.length) return;
    normalized.forEach((citation, index) => {
        const link = document.createElement('a');
        link.className = 'chat-citation';
        link.href = citation.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = `${index + 1}. ${citation.title}`;
        container.appendChild(link);
    });
}

function appendMessageUI(role, content, index = null, charId = null, isStreaming = false) {
    const msgContainer = document.getElementById('messages-container');
    const div = document.createElement('div');
    div.className = `message ${role}`;
    
    let avatarUrl = '';
    let avatarName = role === 'user' ? 'You' : 'AI';
    if (role === 'user') {
        const persona = __hordeExtractPorts___.chatPersona();
        if (persona?.name) avatarName = persona.name;
        if (persona && persona.avatar) avatarUrl = persona.avatar;
    } else {
        const cId = charId || (0, __hordeExtractPorts___.state).activeCharId;
        const char = (0, __hordeExtractPorts___.state).characters.find(c => c.id === cId);
        if (char?.name) avatarName = char.name;
        if (char && char.avatar) avatarUrl = char.avatar;
    }
    
    // Reroll version navigation (parity with world mode)
    const sessionRef = index !== null ? (0, __hordeExtractPorts___.getCurrentSession)() : null;
    const msgRef = sessionRef ? sessionRef.messages[index] : null;
    const hasVersions = msgRef && Array.isArray(msgRef.versions) && msgRef.versions.length > 1;
    const verIdx = hasVersions ? (msgRef.currentVersion ?? msgRef.versions.length - 1) : 0;

    div.innerHTML = `
        <div class="message-avatar${avatarUrl ? ' has-image' : ''}" style="${avatarUrl ? `background-image:url('${(0, __hordeExtractPorts___.cssUrl)(avatarUrl)}')` : ''}" aria-hidden="true">${avatarUrl ? '' : (0, __hordeExtractPorts___.escapeHTML)((0, __hordeExtractPorts___.displayInitials)(avatarName))}</div>
        <div class="message-body">
            <span class="chat-speaker">${__hordeExtractPorts___.escapeHTML(avatarName)}</span>
            <div class="message-content">${(0, __hordeExtractPorts___.formatMessageContent)(content, role, isStreaming)}</div>
            <div class="chat-message-media"></div>
            <div class="chat-citations"></div>
            <textarea class="message-edit-area hidden"></textarea>
            <div class="message-actions">
                ${hasVersions ? `
                <button class="msg-action-btn ver-prev" title="Previous take">←</button>
                <span class="msg-action-btn" style="cursor:default; opacity:0.7;">${verIdx + 1}/${msgRef.versions.length}</span>
                <button class="msg-action-btn ver-next" title="Next take">→</button>
                ` : ''}
                ${index !== null ? `
                <button type="button" class="msg-action-btn msg-options" aria-label="More message actions" aria-expanded="false">•••</button>
                <button class="msg-action-btn edit-msg" title="Edit text">Edit</button>
                <button class="msg-action-btn del-msg" title="Delete message">Delete</button>
                ` : ''}
            </div>
        </div>
    `;

    if (msgRef) {
        void (0, __hordeExtractPorts___.hydrateChatMessageMedia)(div.querySelector('.chat-message-media'), msgRef);
        (0, __hordeExtractPorts___.renderChatCitationLinks)(div.querySelector('.chat-citations'), msgRef.citations);
    }

    if (hasVersions) {
        const setVersion = async (i) => {
            if ((0, __hordeExtractPorts___.chatTurnInProgress) || (0, __hordeExtractPorts___.generationController)) return (0, __hordeExtractPorts___.showToast)('Wait for the current reply or stop it before changing chat history.', 'info');
            const clamped = Math.max(0, Math.min(msgRef.versions.length - 1, i));
            if (clamped === verIdx || __hordeExtractPorts___.getCurrentSession() !== sessionRef || sessionRef.messages[index] !== msgRef) return;
            // Only the latest reply owns the live HUD. Older takes must not rewind later turns.
            const snapshot = msgRef.versionHudAfter?.[clamped];
            if (snapshot && msgRef.hudBefore) {
                msgRef.hudAfter = structuredClone(snapshot);
                if (sessionRef.messages.at(-1) === msgRef) sessionRef.chatHudState = structuredClone(snapshot);
            }
            msgRef.currentVersion = clamped;
            msgRef.content = msgRef.versions[clamped]; // keep canonical content in sync for context building
            // Swap the chronicle entry to the take being viewed — the ledger
            // must always describe the canonical timeline, not the last take
            if (Array.isArray(msgRef.versionLedgerEntries)) {
                (0, __hordeExtractPorts___.stripChatLedgerEntry)(sessionRef, msgRef);
                const entry = msgRef.versionLedgerEntries[clamped] || null;
                if (entry) {
                    (0, __hordeExtractPorts___.appendWorldLedgerEntry)(sessionRef, entry);
                    msgRef.ledgerEntry = entry;
                } else {
                    delete msgRef.ledgerEntry;
                }
            }
            (0, __hordeExtractPorts___.invalidateEpisodicFrom)(sessionRef, index);
            if (msgRef.ledgerEntry && sessionRef.messages.at(-1) === msgRef) {
                const state = __hordeExtractPorts___.state;
                const owner = state.activeRoomId || state.activeCharId;
                const speaker = state.characters.find(char => char.id === (msgRef.charId || state.activeCharId));
                if (speaker) __hordeExtractPorts___.recordImmediateChatMemory(sessionRef, { id: owner }, msgRef.ledgerEntry, speaker);
            }
            await (0, __hordeExtractPorts___.saveState)();
            (0, __hordeExtractPorts___.renderChat)();
        };
        div.querySelector('.ver-prev').onclick = () => setVersion(verIdx - 1);
        div.querySelector('.ver-next').onclick = () => setVersion(verIdx + 1);
    }

    if (index !== null) {
        const editBtn = div.querySelector('.edit-msg');
        const delBtn = div.querySelector('.del-msg');
        const editArea = div.querySelector('.message-edit-area');
        const options = div.querySelector('.msg-options');
        const collapse = () => options.setAttribute('aria-expanded', 'false');
        options.onclick = () => {
            const open = options.getAttribute('aria-expanded') === 'true';
            for (const other of div.parentElement?.querySelectorAll('.msg-options[aria-expanded=true]') || [])
                other.setAttribute('aria-expanded', 'false');
            options.setAttribute('aria-expanded', String(!open));
        };
        div.addEventListener('keydown', event => {
            if (event.key === 'Escape' && options.getAttribute('aria-expanded') === 'true') {
                collapse();
                options.focus();
            }
        });
        
        delBtn.onclick = () => {
            (0, __hordeExtractPorts___.showConfirmModal)('Delete Message', 'Permanently delete this message?', async () => {
            if ((0, __hordeExtractPorts___.chatTurnInProgress) || (0, __hordeExtractPorts___.generationController)) return (0, __hordeExtractPorts___.showToast)('Wait for the current reply or stop it before changing chat history.', 'info');
                const session = (0, __hordeExtractPorts___.getCurrentSession)();
                if (session === sessionRef && msgRef && session?.messages[index] === msgRef) {
                    if (session.messages.at(-1) === msgRef && msgRef.hudBefore && session.chatHudState?.source !== 'manual')
                        session.chatHudState = structuredClone(msgRef.hudBefore);
                    (0, __hordeExtractPorts___.invalidateEpisodicFrom)(session, index);
                    (0, __hordeExtractPorts___.stripChatLedgerEntry)(session, session.messages[index]);
                    await (0, __hordeExtractPorts___.deleteChatMessageAssets)(session.messages[index]);
                    session.messages.splice(index, 1);
                    await (0, __hordeExtractPorts___.saveState)();
                    (0, __hordeExtractPorts___.renderChat)();
                }
            });
        };

        let isEditing = false;
        const originalDel = delBtn.onclick;

        editBtn.onclick = async () => {
            if ((0, __hordeExtractPorts___.chatTurnInProgress) || (0, __hordeExtractPorts___.generationController)) return (0, __hordeExtractPorts___.showToast)('Wait for the current reply or stop it before changing chat history.', 'info');
            if (!isEditing) {
                const session = (0, __hordeExtractPorts___.getCurrentSession)();
                if (!session || !session.messages[index]) return;

                isEditing = true;
                collapse();
                div.classList.add('editing');
                editArea.classList.remove('hidden');
                editArea.value = session.messages[index].content;
                editBtn.textContent = 'Save';
                delBtn.textContent = 'Cancel';
                delBtn.onclick = () => {
                    isEditing = false;
                    div.classList.remove('editing');
                    editArea.classList.add('hidden');
                    editBtn.textContent = 'Edit';
                    delBtn.textContent = 'Delete';
                    delBtn.onclick = originalDel;
                };
            } else {
                const newText = editArea.value.trim();
                if (!newText) {
                    // Revert to original state if empty
                    isEditing = false;
                    div.classList.remove('editing');
                    editArea.classList.add('hidden');
                    editBtn.textContent = 'Edit';
                    delBtn.textContent = 'Delete';
                    delBtn.onclick = originalDel;
                    return;
                }
                const session = (0, __hordeExtractPorts___.getCurrentSession)();
                if (session === sessionRef && msgRef && session?.messages[index] === msgRef) {
                    const m = session.messages[index];
                    if (m.content === newText) return __hordeExtractPorts___.renderChat();
                    if (m.ledgerEntry) {
                        __hordeExtractPorts___.stripChatLedgerEntry(session, m);
                        delete m.ledgerEntry;
                        if (m.versionLedgerEntries) m.versionLedgerEntries[m.currentVersion ?? m.versions.length - 1] = null;
                    }
                    // An edited turn no longer supports the previous quotation.
                    if (m.hudAfter) delete m.hudAfter.evidence;
                    const take = m.versionHudAfter?.[m.currentVersion ?? m.versionHudAfter.length - 1];
                    if (take) delete take.evidence;
                    if (session.lastMemoryRecall?.messageId === m.id) delete session.lastMemoryRecall;
                    m.content = newText;
                    // Keep the active reroll version in sync with the edit
                    if (Array.isArray(m.versions) && m.versions.length) {
                        m.versions[m.currentVersion ?? m.versions.length - 1] = newText;
                    }
                    (0, __hordeExtractPorts___.invalidateEpisodicFrom)(session, index);
                    await (0, __hordeExtractPorts___.saveState)();
                    (0, __hordeExtractPorts___.renderChat)();
                }
            }
        };
    }
    
    if (role === 'ai' && index !== null && window.HordeKokoro
        && (0, __hordeExtractPorts___.state).globalSettings.ttsProvider === 'kokoro') {
        const character = (0, __hordeExtractPorts___.state).characters.find(item => item.id === (charId || (0, __hordeExtractPorts___.state).activeCharId));
        window.HordeKokoro.attachButton(div.querySelector('.message-actions') || div,
            {text:content}, character, null, null);
    }
    msgContainer.appendChild(div);
    msgContainer.scrollTop = msgContainer.scrollHeight;
    (0, __hordeExtractPorts___.updateContextMeter)();
    return div.querySelector('.message-content');
}

function updateContextMeter() {
    const isRoom = !!(0, __hordeExtractPorts___.state).activeRoomId;
    const sessionId = isRoom ? (0, __hordeExtractPorts___.state).activeRoomId : (0, __hordeExtractPorts___.state).activeCharId;
    if (!sessionId) return;
    
    const config = isRoom ? (0, __hordeExtractPorts___.state).rooms.find(r => r.id === sessionId) : (0, __hordeExtractPorts___.state).characters.find(c => c.id === sessionId);
    if (!config) return;

    const session = (0, __hordeExtractPorts___.getCurrentSession)();
    const historyText = (session ? session.messages : []).map(m => m.content).join('');
    const loreText = (config.lorebook || []).map(l => l.text).join('');
    const systemPromptBase = isRoom ? config.scenario : config.prompt || '';
    
    // Audit: Consistent token estimation (chars / 3.5)
    const totalChars = historyText.length + loreText.length + systemPromptBase.length;
    const totalTokens = Math.ceil(totalChars / 3.5);
    
    // Conflation Fix: Prioritize contextSize (window), fallback to 8k if maxTokens is small (generation limit)
    let maxTokens = config.contextSize;
    if (!maxTokens) {
        maxTokens = (config.maxTokens > 4096) ? config.maxTokens : 8192;
    }
    const percent = Math.min((totalTokens / maxTokens) * 100, 100);
    
    const meter = document.getElementById('context-meter');
    if (meter) {
        meter.style.width = percent + '%';
        if (percent > 85) meter.style.background = '#E63946';
        else if (percent > 65) meter.style.background = '#FF8C42';
        else meter.style.background = '#00CC66';
    }
}
return { setupChatLogic, renderChat, hydrateChatMessageMedia, renderChatCitationLinks, appendMessageUI, updateContextMeter, fillChatDraft };
}
(function (root, api) {
    root.HordeChatThreadUi = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot___, { create });
})(globalThis);
