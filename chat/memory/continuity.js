/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
function newChatMemoryId(prefix = 'memory') {
    const uuid = globalThis.crypto?.randomUUID?.();
    return uuid ? `${prefix}_${uuid}` : `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeMemoryStringList(value, max = 100) {
    return [...new Set((Array.isArray(value) ? value : [])
        .map(item => String(item || '').trim()).filter(Boolean))].slice(0, max);
}

function normalizeChatMemoryRecord(raw, defaults = {}) {
    const source = isPlainObject(raw) ? raw : { text: String(raw || '') };
    const text = String(source.text || source.summary || defaults.text || '').trim().slice(0, 12000);
    const type = (0, __hordeExtractPorts_.CHAT_MEMORY_TYPES).has(source.type) ? source.type
        : (0, __hordeExtractPorts_.CHAT_MEMORY_TYPES).has(defaults.type) ? defaults.type : 'episode';
    const status = (0, __hordeExtractPorts_.CHAT_MEMORY_STATUSES).has(source.status) ? source.status : 'active';
    const createdAt = Math.max(0, Number(source.createdAt) || Number(defaults.createdAt) || Date.now());
    const record = {
        id: String(source.id || defaults.id || (0, __hordeExtractPorts_.newChatMemoryId)('memory')).slice(0, 180),
        type,
        key: String(source.key || defaults.key || '').trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}:._-]+/gu, '_').slice(0, 240),
        text,
        scope: ['timeline', 'relationship', 'character', 'canon'].includes(source.scope)
            ? source.scope : (defaults.scope || 'timeline'),
        status,
        importance: Math.max(0, Math.min(1, Number(source.importance ?? defaults.importance ?? 0.55))),
        confidence: Math.max(0, Math.min(1, Number(source.confidence ?? defaults.confidence ?? 0.85))),
        pinned: source.pinned === true,
        continuityId: String(source.continuityId || defaults.continuityId || '').slice(0, 180),
        personaId: String(source.personaId || defaults.personaId || '').slice(0, 180),
        characterIds: (0, __hordeExtractPorts_.normalizeMemoryStringList)(source.characterIds || defaults.characterIds),
        witnessedBy: (0, __hordeExtractPorts_.normalizeMemoryStringList)(source.witnessedBy || defaults.witnessedBy),
        sourceSessionId: String(source.sourceSessionId || defaults.sourceSessionId || '').slice(0, 180),
        sourceMessageIds: (0, __hordeExtractPorts_.normalizeMemoryStringList)(source.sourceMessageIds || defaults.sourceMessageIds, 500),
        startIndex: Number.isFinite(Number(source.startIndex)) ? Math.max(0, Number(source.startIndex)) : defaults.startIndex,
        endIndex: Number.isFinite(Number(source.endIndex)) ? Math.max(0, Number(source.endIndex)) : defaults.endIndex,
        createdAt,
        updatedAt: Math.max(createdAt, Number(source.updatedAt) || createdAt)
    };
    if (Array.isArray(source.embedding) && source.embedding.length) {
        record.embedding = source.embedding;
        record.embeddingNamespace = String(source.embeddingNamespace || defaults.embeddingNamespace || (0, __hordeExtractPorts_.HordeVectorMemory).namespace());
    }
    return record;
}

function chatOwnerId() {
    return (0, __hordeExtractPorts_.state).activeRoomId || (0, __hordeExtractPorts_.state).activeCharId || '';
}

function continuityIdFor(ownerId) {
    return (0, __hordeExtractPorts_.newChatMemoryId)(`continuity_${String(ownerId || 'chat').replace(/[^A-Za-z0-9_-]/g, '_')}`);
}

function ensureChatMessageIds(session) {
    if (!session || !Array.isArray(session.messages)) return;
    session.messages.forEach((message, index) => {
        if (isPlainObject(message) && !message.id) {
            message.id = `${session.id || 'session'}_message_${index}_${Date.now().toString(36)}`;
            __hordeExtractPorts_.chatMemoryMigrationDirty = true;
        }
    });
}

function ensureChatContinuity(session, ownerId = (0, __hordeExtractPorts_.chatOwnerId)()) {
    if (!session) return null;
    const state = __hordeExtractPorts_.state;
    if (!isPlainObject(state.chatContinuities)) state.chatContinuities = {};
    if (session.personaId === undefined) {
        session.personaId = state.activePersonaId || '';
        __hordeExtractPorts_.chatMemoryMigrationDirty = true;
    }
    let continuity = Object.hasOwn(state.chatContinuities, session.continuityId)
        ? state.chatContinuities[session.continuityId] : null;
    if (!session.continuityId || (continuity?.ownerId && ownerId && continuity.ownerId !== ownerId)) {
        session.continuityId = (0, __hordeExtractPorts_.continuityIdFor)(ownerId);
        continuity = null;
        __hordeExtractPorts_.chatMemoryMigrationDirty = true;
    }
    if (!isPlainObject(continuity)) {
        continuity = {
            id: session.continuityId,
            version: (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION),
            ownerId: String(ownerId || ''),
            personaId: String(session.personaId || ''),
            createdAt: Date.now(),
            updatedAt: Date.now(),
            records: []
        };
        (0, __hordeExtractPorts_.state).chatContinuities[session.continuityId] = continuity;
        __hordeExtractPorts_.chatMemoryMigrationDirty = true;
    }
    continuity.version = (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION);
    continuity.ownerId = String(continuity.ownerId || ownerId || '');
    if (!Array.isArray(continuity.records)) continuity.records = [];
    return continuity;
}

function restoreSupersededMemories(continuity) {
    const seen = new Set();
    for (let index = continuity.records.length - 1; index >= 0; index--) {
        const record = continuity.records[index];
        if (!record.key || !['fact', 'relationship', 'state', 'thread'].includes(record.type)) continue;
        const key = chatMemoryClaimKey(record);
        if (seen.has(key)) continue;
        seen.add(key);
        if (record.status === 'superseded') record.status = 'active';
    }
}

function chatMemoryClaimKey(record) {
    return JSON.stringify([record.type, record.key,
        record.scope === 'relationship' ? record.personaId || '' : null]);
}

function isolateLegacySharedMemories() {
    const { chats, chatContinuities } = __hordeExtractPorts_.state;
    const groups = new Map();
    for (const [ownerId, sessions] of Object.entries(chats || {})) {
        if (!Array.isArray(sessions)) continue;
        for (const session of sessions) {
            if (!isPlainObject(session) || !session.continuityId || session.role) continue;
            if (!groups.has(session.continuityId)) groups.set(session.continuityId, []);
            groups.get(session.continuityId).push({ ownerId, session });
        }
    }
    for (const [id, members] of groups) {
        if (members.length < 2 || !Object.hasOwn(chatContinuities, id)) continue;
        const source = chatContinuities[id];
        if (!isPlainObject(source)) continue;
        if (source.shared === true && members.every(member => member.ownerId === members[0].ownerId)) continue;
        const records = Array.isArray(source.records) ? source.records : [];
        const memberships = new Map();
        for (const { session } of members) memberships.set(session.id, (memberships.get(session.id) || 0) + 1);
        // Keep the old group in storage for backup and recovery. Only memories
        // with an unambiguous source go into active chats.
        members.forEach(({ ownerId, session }) => {
            const newId = __hordeExtractPorts_.continuityIdFor(ownerId);
            session.continuityId = newId;
            const isolated = {
                ...source, id: newId, ownerId, shared: false,
                records: records.filter(record => record?.sourceSessionId === session.id && memberships.get(session.id) === 1)
                    .map(record => ({ ...__hordeExtractPorts_.normalizeChatMemoryRecord(record), continuityId: newId }))
                    .filter(record => record.text)
            };
            restoreSupersededMemories(isolated);
            chatContinuities[newId] = isolated;
        });
        __hordeExtractPorts_.chatMemoryMigrationDirty = true;
    }
}

function repairChatMemoryState() {
    if (!isPlainObject((0, __hordeExtractPorts_.state).chatContinuities)) (0, __hordeExtractPorts_.state).chatContinuities = {};
    isolateLegacySharedMemories();
    const normalized = new Set();
    Object.entries((0, __hordeExtractPorts_.state).chats || {}).forEach(([ownerId, sessions]) => {
        if (!Array.isArray(sessions) || sessions.some(item => item?.role)) return;
        sessions.forEach(session => {
            if (!isPlainObject(session)) return;
            (0, __hordeExtractPorts_.ensureChatMessageIds)(session);
            const continuity = (0, __hordeExtractPorts_.ensureChatContinuity)(session, ownerId);
            if (!normalized.has(continuity)) {
                const records = continuity.records
                    .map(record => __hordeExtractPorts_.normalizeChatMemoryRecord(record, { continuityId: continuity.id }))
                    .filter(record => record.text);
                if (JSON.stringify(continuity.records) !== JSON.stringify(records)) {
                    continuity.records = records;
                    __hordeExtractPorts_.chatMemoryMigrationDirty = true;
                }
                normalized.add(continuity);
            }
            const legacy = Array.isArray(session.episodicMemories) ? session.episodicMemories : [];
            legacy.forEach((memory, index) => {
                const text = String(memory?.text || memory || '').trim();
                if (!text) return;
                const record = (0, __hordeExtractPorts_.normalizeChatMemoryRecord)(memory, {
                    id: `legacy_${(0, __hordeExtractPorts_.HordeVectorMemory).hashText(text)}_${memory?.startIndex ?? index}`,
                    type: 'episode',
                    continuityId: continuity.id,
                    sourceSessionId: session.id,
                    startIndex: memory?.startIndex,
                    endIndex: memory?.endIndex
                });
                if (!continuity.records.some(existing => existing.id === record.id)) continuity.records.push(record);
            });
            // The continuity record is now authoritative. Do not keep a second
            // copy of every high-dimensional vector inside the transcript key.
            if (legacy.length) {
                session.episodicMemories = [];
                __hordeExtractPorts_.chatMemoryMigrationDirty = true;
            }
            if (session.memoryVersion !== (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION)) {
                session.memoryVersion = (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION);
                __hordeExtractPorts_.chatMemoryMigrationDirty = true;
            }
        });
    });
}

function getSessionForOwner(ownerId) {
    const { chats, activeSessionId } = __hordeExtractPorts_.state;
    const sessions = chats?.[ownerId];
    if (!Array.isArray(sessions)) return null;
    const id = activeSessionId?.[ownerId];
    return (id && sessions.find(session => session?.id === id && !session.role))
        || sessions.find(session => session?.id && !session.role) || null;
}

function forgetSessionMemories(session) {
    const { chats, chatContinuities } = __hordeExtractPorts_.state;
    session._memEpoch = (session._memEpoch || 0) + 1;
    const continuity = chatContinuities?.[session.continuityId];
    if (!continuity) return;
    const remaining = Object.values(chats || {}).some(sessions => Array.isArray(sessions)
        && sessions.some(candidate => candidate !== session && candidate?.continuityId === continuity.id));
    if (!remaining) {
        delete chatContinuities[continuity.id];
        return;
    }
    continuity.records = continuity.records.filter(record => record.sourceSessionId !== session.id);
    restoreSupersededMemories(continuity);
    continuity.updatedAt = Date.now();
}

function cloneChatContinuity(source, ownerId) {
    const id = (0, __hordeExtractPorts_.continuityIdFor)(ownerId);
    const now = Date.now();
    const clone = {
        id,
        version: (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION),
        ownerId: String(ownerId || source?.ownerId || ''),
        personaId: String(source?.personaId || (0, __hordeExtractPorts_.state).activePersonaId || ''),
        createdAt: now,
        updatedAt: now,
        forkedFrom: String(source?.id || ''),
        records: (source?.records || []).filter(record => record.status !== 'superseded').map(record => ({
            ...(0, __hordeExtractPorts_.safeJsonClone)(record), id: (0, __hordeExtractPorts_.newChatMemoryId)('memory'), continuityId: id, updatedAt: now
        }))
    };
    (0, __hordeExtractPorts_.state).chatContinuities[id] = clone;
    return clone;
}

function upsertContinuityMemoryRecords(continuity, inputs, defaults = {}) {
    if (!continuity) return [];
    const inserted = [];
    continuity.records = Array.isArray(continuity.records) ? continuity.records : [];
    for (const input of inputs || []) {
        const record = (0, __hordeExtractPorts_.normalizeChatMemoryRecord)(input, { ...defaults, continuityId: continuity.id });
        if (!record.text) continue;
        const duplicate = continuity.records.find(existing =>
            existing.id === record.id
            || (existing.sourceSessionId === record.sourceSessionId
                && existing.personaId === record.personaId
                && existing.startIndex === record.startIndex && existing.endIndex === record.endIndex
                && (0, __hordeExtractPorts_.memoryDedupeKey)(existing) === (0, __hordeExtractPorts_.memoryDedupeKey)(record)));
        if (duplicate) continue;

        if (record.key && ['fact', 'relationship', 'state', 'thread'].includes(record.type)) {
            const claim = chatMemoryClaimKey(record);
            continuity.records.forEach(existing => {
                if (existing.status === 'active' && chatMemoryClaimKey(existing) === claim) {
                    existing.status = 'superseded';
                    existing.updatedAt = record.updatedAt;
                }
            });
        }
        continuity.records.push(record);
        inserted.push(record);
    }
    continuity.updatedAt = Date.now();
    return inserted;
}

async function hydrateChatMemoryEmbedding(record) {
    if (!record?.text) return record;
    const memory = __hordeExtractPorts_.HordeVectorMemory;
    const text = record.text;
    const namespace = memory.namespace();
    const embedding = await memory.getCachedEmbedding(text);
    if (embedding && record.text === text && memory.namespace() === namespace) {
        record.embedding = embedding;
        record.embeddingNamespace = namespace;
    }
    return record;
}

function invalidateMemoryEmbeddingsForNamespaceChange(previousNamespace) {
    const nextNamespace = (0, __hordeExtractPorts_.HordeVectorMemory).namespace();
    if (!previousNamespace || previousNamespace === nextNamespace) return 0;
    let cleared = 0;
    const clearRecord = record => {
        if (!record || !record.embedding) return;
        delete record.embedding;
        delete record.embeddingNamespace;
        cleared++;
    };
    ((0, __hordeExtractPorts_.state).characters || []).forEach(character => (character.memory || []).forEach(clearRecord));
    Object.values((0, __hordeExtractPorts_.state).chatContinuities || {}).forEach(continuity => (continuity.records || []).forEach(clearRecord));
    Object.values((0, __hordeExtractPorts_.state).worldInstances || {}).forEach(instance =>
        (instance.sessions || []).forEach(session => (session.episodicMemories || []).forEach(clearRecord)));
    (0, __hordeExtractPorts_.HordeVectorMemory).cache.clear();
    (0, __hordeExtractPorts_.HordeVectorMemory).discardStoredCache = true;
    (0, __hordeExtractPorts_.HordeVectorMemory).scheduleCacheSave();
    return cleared;
}

function chatMemoryVisibleTo(record, targetChar, isRoom, originPersonaId = __hordeExtractPorts_.chatPersona()?.id) {
    if (!record || record.status === 'superseded') return false;
    const personaId = String(originPersonaId || '');
    if (record.scope === 'relationship' && record.personaId && record.personaId !== personaId) return false;
    if (!isRoom || !targetChar) return true;
    const witnesses = (0, __hordeExtractPorts_.normalizeMemoryStringList)(record.witnessedBy);
    if (witnesses.length) {
        const name = String(targetChar.name || '').toLocaleLowerCase();
        return witnesses.some(value => value === targetChar.id || value.toLocaleLowerCase() === name);
    }
    if (record.type === 'episode') return String(record.text || '').toLocaleLowerCase().includes(String(targetChar.name || '').toLocaleLowerCase());
    return record.scope === 'canon';
}

function chatMemoryQuery(messages, userText, config, targetChar, isRoom = !!__hordeExtractPorts_.state.activeRoomId) {
    const recent = (messages || []).slice(-6).map(message => (0, __hordeExtractPorts_.canonicalMsgText)(message)).join('\n');
    const participants = isRoom ? (0, __hordeExtractPorts_.getRoomCharacters)(config).map(character => character.name).join(', ') : targetChar?.name || '';
    return `${userText || ''}\n${recent}\nParticipants: ${participants}`.slice(-12000);
}

function memoryTextWithinBudget(records, tokenBudget, onInclude) {
    let remainingChars = Math.max(0, Math.floor(tokenBudget * 3.5));
    const parts = [];
    for (const record of records || []) {
        const label = String(record.type || 'memory').replace('_', ' ').toUpperCase();
        const line = `[${label}${record.status === 'resolved' ? ' · RESOLVED' : ''}] ${String(record.text || '').trim()}`;
        if (!line.trim() || remainingChars < 40) break;
        const fitted = line.length <= remainingChars ? line : (0, __hordeExtractPorts_.trimToLastSentence)(line.slice(0, remainingChars));
        if (fitted) onInclude?.(record, fitted, fitted !== line);
        parts.push(fitted);
        remainingChars -= fitted.length + 2;
    }
    return parts.join('\n\n');
}

function recordImmediateChatMemory(session, config, text, targetChar, originPersonaId = __hordeExtractPorts_.chatPersona(session)?.id) {
    if (!session?.messages || !text) return null;
    const continuity = (0, __hordeExtractPorts_.ensureChatContinuity)(session, config?.id || (0, __hordeExtractPorts_.chatOwnerId)());
    const source = session.messages.slice(-2);
    const [record] = (0, __hordeExtractPorts_.upsertContinuityMemoryRecords)(continuity, [{
        type: 'episode',
        key: `milestone:${(0, __hordeExtractPorts_.HordeVectorMemory).hashText(text)}`,
        text,
        importance: 0.82,
        scope: 'timeline',
        characterIds: targetChar?.id ? [targetChar.id] : [],
        witnessedBy: targetChar?.id ? [targetChar.id] : [],
        sourceSessionId: session.id,
        sourceMessageIds: source.map(message => message.id).filter(Boolean)
    }], { personaId: originPersonaId || '' });
    if (record) (0, __hordeExtractPorts_.hydrateChatMemoryEmbedding)(record)
        .then(() => (0, __hordeExtractPorts_.HordeDB).set('chatContinuities', (0, __hordeExtractPorts_.state).chatContinuities))
        .catch(error => console.warn('Immediate memory embedding failed:', error));
    return record || null;
}
return { newChatMemoryId, normalizeMemoryStringList, normalizeChatMemoryRecord, chatOwnerId, continuityIdFor, ensureChatMessageIds, ensureChatContinuity, repairChatMemoryState, restoreSupersededMemories, forgetSessionMemories, getSessionForOwner, cloneChatContinuity, upsertContinuityMemoryRecords, hydrateChatMemoryEmbedding, invalidateMemoryEmbeddingsForNamespaceChange, chatMemoryVisibleTo, chatMemoryQuery, memoryTextWithinBudget, recordImmediateChatMemory };
}
(function (root, api) {
    root.HordeChatContinuity = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot_, { create });
})(globalThis);
