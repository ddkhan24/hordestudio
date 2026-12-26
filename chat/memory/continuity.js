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
        if (!message.id) {
            message.id = `${session.id || 'session'}_message_${index}_${Date.now().toString(36)}`;
            __hordeExtractPorts_.chatMemoryMigrationDirty = true;
        }
    });
}

function ensureChatContinuity(session, ownerId = (0, __hordeExtractPorts_.chatOwnerId)()) {
    if (!session) return null;
    if (!isPlainObject((0, __hordeExtractPorts_.state).chatContinuities)) (0, __hordeExtractPorts_.state).chatContinuities = {};
    if (!session.continuityId) {
        session.continuityId = (0, __hordeExtractPorts_.continuityIdFor)(ownerId);
        __hordeExtractPorts_.chatMemoryMigrationDirty = true;
    }
    let continuity = (0, __hordeExtractPorts_.state).chatContinuities[session.continuityId];
    if (!isPlainObject(continuity)) {
        continuity = {
            id: session.continuityId,
            version: (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION),
            ownerId: String(ownerId || ''),
            personaId: String((0, __hordeExtractPorts_.state).activePersonaId || ''),
            createdAt: Date.now(),
            updatedAt: Date.now(),
            records: []
        };
        (0, __hordeExtractPorts_.state).chatContinuities[session.continuityId] = continuity;
        __hordeExtractPorts_.chatMemoryMigrationDirty = true;
    }
    continuity.version = (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION);
    continuity.ownerId = String(continuity.ownerId || ownerId || '');
    continuity.records = (Array.isArray(continuity.records) ? continuity.records : [])
        .map(record => (0, __hordeExtractPorts_.normalizeChatMemoryRecord)(record, { continuityId: continuity.id }))
        .filter(record => record.text);
    return continuity;
}

function repairChatMemoryState() {
    if (!isPlainObject((0, __hordeExtractPorts_.state).chatContinuities)) (0, __hordeExtractPorts_.state).chatContinuities = {};
    Object.entries((0, __hordeExtractPorts_.state).chats || {}).forEach(([ownerId, sessions]) => {
        if (!Array.isArray(sessions) || sessions.some(item => item?.role)) return;
        sessions.forEach(session => {
            if (!isPlainObject(session)) return;
            (0, __hordeExtractPorts_.ensureChatMessageIds)(session);
            const continuity = (0, __hordeExtractPorts_.ensureChatContinuity)(session, ownerId);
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
    const sessions = Array.isArray((0, __hordeExtractPorts_.state).chats?.[ownerId]) ? (0, __hordeExtractPorts_.state).chats[ownerId] : [];
    return sessions.find(session => session.id === (0, __hordeExtractPorts_.state).activeSessionId?.[ownerId]) || sessions[0] || null;
}

function cloneChatContinuity(source, ownerId) {
    const id = (0, __hordeExtractPorts_.continuityIdFor)(ownerId);
    const now = Date.now();
    const clone = {
        id,
        version: (0, __hordeExtractPorts_.CHAT_MEMORY_VERSION),
        ownerId: String(ownerId || source?.ownerId || ''),
        personaId: String((0, __hordeExtractPorts_.state).activePersonaId || source?.personaId || ''),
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
                && existing.startIndex === record.startIndex && existing.endIndex === record.endIndex
                && (0, __hordeExtractPorts_.memoryDedupeKey)(existing) === (0, __hordeExtractPorts_.memoryDedupeKey)(record)));
        if (duplicate) continue;

        if (record.key && ['fact', 'relationship', 'state', 'thread'].includes(record.type)) {
            continuity.records.forEach(existing => {
                if (existing.status === 'active' && existing.type === record.type && existing.key === record.key) {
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
    const embedding = await (0, __hordeExtractPorts_.HordeVectorMemory).getCachedEmbedding(record.text);
    if (embedding) {
        record.embedding = embedding;
        record.embeddingNamespace = (0, __hordeExtractPorts_.HordeVectorMemory).namespace();
        record.updatedAt = Date.now();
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

function chatMemoryVisibleTo(record, targetChar, isRoom, originPersonaId = (0, __hordeExtractPorts_.state).activePersonaId) {
    if (!record || record.status === 'superseded') return false;
    const personaId = String(originPersonaId || '');
    if (record.scope === 'relationship' && record.personaId && personaId && record.personaId !== personaId) return false;
    if (!isRoom || !targetChar) return true;
    const witnesses = (0, __hordeExtractPorts_.normalizeMemoryStringList)(record.witnessedBy);
    if (witnesses.length) {
        const name = String(targetChar.name || '').toLocaleLowerCase();
        return witnesses.some(value => value === targetChar.id || value.toLocaleLowerCase() === name);
    }
    if (record.type === 'episode') return String(record.text || '').toLocaleLowerCase().includes(String(targetChar.name || '').toLocaleLowerCase());
    return record.scope === 'canon';
}

function chatMemoryQuery(messages, userText, config, targetChar) {
    const recent = (messages || []).slice(-6).map(message => (0, __hordeExtractPorts_.canonicalMsgText)(message)).join('\n');
    const participants = (0, __hordeExtractPorts_.state).activeRoomId ? (0, __hordeExtractPorts_.getRoomCharacters)(config).map(character => character.name).join(', ') : targetChar?.name || '';
    return `${userText || ''}\n${recent}\nParticipants: ${participants}`.slice(-12000);
}

function memoryTextWithinBudget(records, tokenBudget) {
    let remainingChars = Math.max(0, Math.floor(tokenBudget * 3.5));
    const parts = [];
    for (const record of records || []) {
        const label = String(record.type || 'memory').replace('_', ' ').toUpperCase();
        const line = `[${label}${record.status === 'resolved' ? ' · RESOLVED' : ''}] ${String(record.text || '').trim()}`;
        if (!line.trim() || remainingChars < 40) break;
        const fitted = line.length <= remainingChars ? line : (0, __hordeExtractPorts_.trimToLastSentence)(line.slice(0, remainingChars));
        parts.push(fitted);
        remainingChars -= fitted.length + 2;
    }
    return parts.join('\n\n');
}

function recordImmediateChatMemory(session, config, text, targetChar, originPersonaId = (0, __hordeExtractPorts_.state).activePersonaId) {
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
return { newChatMemoryId, normalizeMemoryStringList, normalizeChatMemoryRecord, chatOwnerId, continuityIdFor, ensureChatMessageIds, ensureChatContinuity, repairChatMemoryState, getSessionForOwner, cloneChatContinuity, upsertContinuityMemoryRecords, hydrateChatMemoryEmbedding, invalidateMemoryEmbeddingsForNamespaceChange, chatMemoryVisibleTo, chatMemoryQuery, memoryTextWithinBudget, recordImmediateChatMemory };
}
(function (root, api) {
    root.HordeChatContinuity = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot_, { create });
})(globalThis);
