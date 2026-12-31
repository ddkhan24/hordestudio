/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____) {
function create(__hordeExtractPorts_____) {
function stripChatLedgerEntry(session, msg) {
    if (!session || !msg || !msg.ledgerEntry) return;
    const targetKey = (0, __hordeExtractPorts_____.worldLedgerEntryKey)(msg.ledgerEntry);
    const history = Array.isArray(session.messages) ? session.messages : (Array.isArray(session.history) ? session.history : []);
    const stillCanonicalElsewhere = history.some(other =>
        other !== msg && other?.ledgerEntry && (0, __hordeExtractPorts_____.worldLedgerEntryKey)(other.ledgerEntry) === targetKey);
    if (stillCanonicalElsewhere) return;
    for (const block of session.ledgerArchive || []) {
        if (Array.isArray(block.lines))
            block.lines = block.lines.filter(line => __hordeExtractPorts_____.worldLedgerEntryKey(line) !== targetKey);
    }
    session.ledger = String(session.ledger || '')
        .split('\n')
        .filter(line => (0, __hordeExtractPorts_____.worldLedgerEntryKey)(line) !== targetKey)
        .join('\n')
        .trim();
    session.ledgerRevision = (Number(session.ledgerRevision) || 0) + 1;
}

// The chronicle is a second prompt source. When an immediate note is corrected
// or forgotten, remove its stale mirror, including older takes of that reply.
// A copied continuity has no matching source session and must leave its parent alone.
function unlinkChatMemoryNote(record, sessions) {
    if (!record?.key?.startsWith('milestone:') || !record.sourceMessageIds?.length) return;
    const source = sessions.find(session => session.id === record.sourceSessionId &&
        session.continuityId === record.continuityId);
    if (!source) return;
    const key = __hordeExtractPorts_____.worldLedgerEntryKey(record.text);
    const matches = value => value && __hordeExtractPorts_____.worldLedgerEntryKey(value) === key;
    for (const message of source.messages || []) {
        if (matches(message.ledgerEntry)) {
            stripChatLedgerEntry(source, message);
            delete message.ledgerEntry;
        }
        if (Array.isArray(message.versionLedgerEntries))
            message.versionLedgerEntries = message.versionLedgerEntries.map(entry => matches(entry) ? null : entry);
    }
    stripChatLedgerEntry(source, { ledgerEntry: record.text });
}

function invalidateEpisodicFrom(session, msgIndex, rollback) {
    (0, __hordeExtractPorts_____.bumpMemoryEpoch)(session);
    if (!session) return false;

    const cursor = session.lastConsolidatedIndex || 0;
    const episodes = session.episodicMemories || [];
    let rewindTo = cursor;
    let droppedAny = false;
    const kept = [];

    for (const m of (session.episodicMemories || [])) {
        const start = (m.startIndex ?? 0);
        const end = (m.endIndex ?? Infinity); // exclusive
        // Memory is stale if its coverage includes msgIndex or extends past it.
        if (end > msgIndex) {
            rewindTo = Math.min(rewindTo, start);
            droppedAny = true;
        } else {
            kept.push(m);
        }
    }

    if (droppedAny) {
        session.episodicMemories = kept;
    }

    // Chat v2 memories live in the continuity store, outside the transcript.
    // Remove every derived record whose provenance touches the rewritten tail.
    const continuity = (0, __hordeExtractPorts_____.state).chatContinuities?.[session.continuityId];
    const original = continuity?.records;
    let restoredClaims;
    if (continuity && Array.isArray(continuity.records)) {
        const invalidMessageIds = new Set((session.messages || []).slice(msgIndex).map(message => message.id).filter(Boolean));
        const before = continuity.records.length;
        continuity.records = continuity.records.filter(memory => {
            if (memory.sourceSessionId !== session.id) return true;
            const coveredByIndex = Number.isFinite(Number(memory.endIndex)) && Number(memory.endIndex) > msgIndex;
            const coveredById = (memory.sourceMessageIds || []).some(id => invalidMessageIds.has(id));
            if (!coveredByIndex && !coveredById) return true;
            rewindTo = Math.min(rewindTo, Number(memory.startIndex) || 0);
            return false;
        });
        if (continuity.records.length !== before) {
            droppedAny = true;
            continuity.updatedAt = Date.now();
            // If the removed record had superseded a prior state, restore the
            // newest surviving value for that key.
            const inactive = rollback && continuity.records.filter(record => record.status === 'superseded');
            __hordeExtractPorts_____.restoreSupersededMemories(continuity);
            restoredClaims = inactive?.filter(record => record.status === 'active');
        }
    }

    if ((session.lastConsolidatedIndex || 0) > msgIndex || droppedAny) {
        session.lastConsolidatedIndex = Math.min(session.lastConsolidatedIndex || 0, rewindTo, msgIndex);
    }
    // Keep a short-lived undo operation for rerolls only. Never replace the
    // whole shared store, since other chats can add or remove notes meanwhile.
    if (rollback && droppedAny) {
        const keptRecords = new Set(continuity?.records);
        const removed = (original || []).flatMap((record, index) => keptRecords.has(record) ? [] : [{ record, index }]);
        const rewound = session.lastConsolidatedIndex;
        rollback.restore = () => {
            if (session.episodicMemories === kept) session.episodicMemories = episodes;
            if (session.lastConsolidatedIndex === rewound) session.lastConsolidatedIndex = cursor;
            if (!removed.length || __hordeExtractPorts_____.state.chatContinuities?.[session.continuityId] !== continuity) return;
            for (const { record, index } of removed) {
                if (!continuity.records.some(item => item.id === record.id)) continuity.records.splice(index, 0, record);
            }
            for (const claim of restoredClaims || []) if (claim.status === 'active') claim.status = 'superseded';
            continuity.updatedAt = Date.now();
        };
    }
    return droppedAny;
}

function trimToLastSentence(text) {
    if (!text) return text;
    const t = text.trim();
    const lastEnd = Math.max(t.lastIndexOf('. '), t.lastIndexOf('! '), t.lastIndexOf('? '),
        t.endsWith('.') || t.endsWith('!') || t.endsWith('?') ? t.length - 1 : -1);
    if (lastEnd > 40) return t.slice(0, lastEnd + 1).trim();
    const lastClause = Math.max(t.lastIndexOf('; '), t.lastIndexOf(', '), t.lastIndexOf('—'));
    if (lastClause > 40) return t.slice(0, lastClause).trim() + '…';
    return t + '…';
}

async function consolidateSessionEpisodicMemory(session, config, originPersonaId = __hordeExtractPorts_____.memorySessionPersonaId(session)) {
    if (!session) return;
    const existing = (0, __hordeExtractPorts_____.memoryConsolidationJobs).get(session);
    if (existing) return existing;
    const job = (0, __hordeExtractPorts_____.consolidateSessionEpisodicMemoryRun)(session, config, originPersonaId)
        .finally(() => (0, __hordeExtractPorts_____.memoryConsolidationJobs).delete(session));
    (0, __hordeExtractPorts_____.memoryConsolidationJobs).set(session, job);
    return job;
}

function parseStructuredChatMemory(rawText) {
    const raw = String(rawText || '').trim();
    const fenced = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const firstBrace = fenced.indexOf('{');
    const lastBrace = fenced.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
        try {
            const parsed = JSON.parse(fenced.slice(firstBrace, lastBrace + 1));
            const summary = String(parsed.summary || '').trim();
            const memories = (Array.isArray(parsed.memories) ? parsed.memories : []).slice(0, 16)
                .filter(isPlainObject).map(memory => ({
                    type: (0, __hordeExtractPorts_____.CHAT_MEMORY_TYPES).has(memory.type) ? memory.type : 'fact',
                    key: String(memory.key || '').slice(0, 240),
                    text: String(memory.text || '').slice(0, 4000),
                    importance: memory.importance,
                    confidence: memory.confidence,
                    status: memory.status,
                    scope: memory.scope,
                    characterIds: memory.characterIds,
                    witnessedBy: memory.witnessedBy
                })).filter(memory => memory.text.trim());
            if (summary || memories.length) return { summary, memories };
        } catch (error) {
            console.warn('Structured memory JSON was invalid; preserving it as an episode.', error);
        }
    }
    return { summary: raw.replace(/^\[EPISODIC ARCHIVE\]:?\s*/i, ''), memories: [] };
}

async function consolidateSessionEpisodicMemoryRun(session, config, originPersonaId = __hordeExtractPorts_____.memorySessionPersonaId(session)) {
    if (!session) return;
    // Race guard: remember the epoch at read time; if a reroll/edit/restore
    // rewrites history while our API calls are in flight, we must not commit.
    const startEpoch = session._memEpoch || 0;

    const messages = session.messages || session.history;
    if (!messages || messages.length < 2) return;
    
    const lastIdx = session.lastConsolidatedIndex || 0;
    const currentLen = messages.length;
    
    // Consolidate in rolling chunks of 8 messages
    const CONSOLIDATION_CHUNK_SIZE = 8;
    if (currentLen - lastIdx < CONSOLIDATION_CHUNK_SIZE) return;
    
    if (!(0, __hordeExtractPorts_____.hasApiCredentials)()) {
        console.warn('Consolidation: Skipping - API Key missing.');
        return;
    }
    
    // FIX 1: World sessions use config.title, not config.name
    const configName = config.name || config.title || 'Narrator';

    // Process the next sequential block of unconsolidated messages (up to 40 max)
    const MAX_SLICE = 40;
    const chunkEnd = Math.min(lastIdx + MAX_SLICE, currentLen);
    const slice = messages.slice(lastIdx, chunkEnd);
    const isChatMemory = Array.isArray(session.messages);
    if (isChatMemory) (0, __hordeExtractPorts_____.ensureChatMessageIds)(session);
    
    console.log(`Consolidation: Archiving messages ${lastIdx}–${chunkEnd} (${slice.length} msgs)`);

    const sliceText = slice.map(m => {
        if (m.role === 'system') return null; // skip injected system blocks
        let prefix = 'Participant';
        if (m.role === 'user') {
            prefix = 'User';
        } else if (m.role === 'assistant' || m.role === 'dm') {
            prefix = configName;
            if (m.charId) {
                const char = (0, __hordeExtractPorts_____.state).characters.find(c => c.id === m.charId);
                if (char) prefix = char.name;
            }
        }
        const content = ((0, __hordeExtractPorts_____.canonicalMsgText)(m)).trim();
        return content ? `${prefix}: ${content}` : null;
    }).filter(Boolean).join('\n\n');

    if (!sliceText) {
        session.lastConsolidatedIndex = chunkEnd;
        return;
    }
    
    try {
        // FIX 3: Use a dedicated fast model — never the character's full model
        // A flash-tier model is sufficient and avoids context limit / cost issues
        const consolidationModel = (0, __hordeExtractPorts_____.state).globalSettings?.consolidationModel
            || ((0, __hordeExtractPorts_____.isLocalProvider)() ? (0, __hordeExtractPorts_____.state).globalSettings.defaultModel : 'google/gemini-flash-1.5-8b');

        const consolidationBody = {
            model: consolidationModel,
            max_tokens: isChatMemory ? 1100 : 500,
            messages: [
                {
                    role: 'system',
                    content: isChatMemory ? `You are Horde Chronos, a precise long-term memory archivist for roleplay.
Return ONLY valid JSON with this shape:
{"summary":"2-4 factual sentences describing the scene","memories":[{"type":"fact|relationship|state|thread","key":"stable_subject:attribute","text":"one atomic durable fact","importance":0.0,"confidence":0.0,"status":"active|resolved|disputed","scope":"timeline|relationship|canon","characterIds":["names or ids"],"witnessedBy":["names or ids"]}]}
Record only durable changes: decisions, promises, relationships, discoveries, secrets, injuries, possessions, locations, goals, identities, and unresolved threads. Each memory must contain one fact. Use the same key when a newer fact replaces an older state. Mark concluded threads resolved. Distinguish narrator canon from what characters personally witnessed. Do not invent details and do not include ordinary banter or transient mood.`
                        : `You are "Horde Chronos" — a narrative memory archivist.
Summarize the roleplay segment below in AT MOST 3 short sentences (roughly 60 words). Capture only the key events, decisions, secrets revealed, and status changes. Third person, factual, no embellishment. Finish every sentence — never trail off.
Begin your response with: [EPISODIC ARCHIVE]:`
                },
                { role: 'user', content: `Roleplay segment:\n\n${sliceText}` }
            ]
        };
        const requestOptions = {
            method: 'POST',
            headers: {
                ...(0, __hordeExtractPorts_____.authHeaders)(),
                'Content-Type': 'application/json'
            }
        };
        const observed = isChatMemory ? null
            : await (0, __hordeExtractPorts_____.fetchWorldObservedJSON)(config, session, 'memoryConsolidation', consolidationBody, requestOptions);
        const response = observed?.response || await fetch((0, __hordeExtractPorts_____.apiBase)() + '/chat/completions', {
            ...requestOptions, body: JSON.stringify(consolidationBody)
        });

        if (!response.ok) {
            const errBody = observed ? JSON.stringify(observed.data || {}) : await response.text();
            throw new Error(`Consolidation API ${response.status}: ${errBody.slice(0, 200)}`);
        }

        const data = observed?.data || await response.json();
        let rawMemory = data.choices?.[0]?.message?.content?.trim();
        if (!rawMemory) {
            if (observed?.diagnostic()) observed.diagnostic().outcome = 'empty_output';
            throw new Error('Consolidation model returned empty content');
        }
        const extracted = isChatMemory ? (0, __hordeExtractPorts_____.parseStructuredChatMemory)(rawMemory) : { summary: rawMemory, memories: [] };
        let summary = extracted.summary || rawMemory;

        // Safety net: if the model still overran the budget, trim to the last
        // COMPLETE sentence so we never archive a mid-word fragment like "…while".
        if (data.choices?.[0]?.finish_reason === 'length') {
            summary = (0, __hordeExtractPorts_____.trimToLastSentence)(summary);
        }
        
        console.log(`Consolidation OK: ${summary.slice(0, 100)}...`);
        
        // Stamp the covered message range so this memory can be invalidated if
        // any of its source messages are later edited, rerolled, or deleted.
        // Commit gate: history was rewritten while we were summarizing —
        // this summary describes an abandoned take. Discard it.
        if ((session._memEpoch || 0) !== startEpoch) {
            console.warn('Consolidation aborted: history changed during archiving (reroll/edit) — summary discarded.');
            return;
        }

        let totalMemories = 0;
        let pendingEmbeddings = [];
        if (isChatMemory) {
            const continuity = (0, __hordeExtractPorts_____.ensureChatContinuity)(session, config?.id || (0, __hordeExtractPorts_____.chatOwnerId)());
            const sourceMessageIds = slice.map(message => message.id).filter(Boolean);
            const participantIds = [...new Set(slice.map(message => message.charId).filter(Boolean))];
            const records = [{
                type: 'episode', key: `scene:${session.id}:${lastIdx}:${chunkEnd}`, text: summary,
                importance: 0.62, confidence: 0.9, scope: 'timeline', characterIds: participantIds,
                witnessedBy: participantIds
            }, ...extracted.memories];
            const inserted = (0, __hordeExtractPorts_____.upsertContinuityMemoryRecords)(continuity, records, {
                sourceSessionId: session.id,
                sourceMessageIds,
                startIndex: lastIdx,
                endIndex: chunkEnd,
                personaId: originPersonaId || ''
            });
            pendingEmbeddings = inserted;
            totalMemories = continuity.records.filter(record => record.status !== 'superseded').length;
        } else {
            const embedding = await (0, __hordeExtractPorts_____.HordeVectorMemory).getCachedEmbedding(summary,
                diagnostic => (0, __hordeExtractPorts_____.recordWorldEmbeddingAttempt)(config, session, 'memoryEmbedding', diagnostic));
            session.episodicMemories = session.episodicMemories || [];
            session.episodicMemories.push({
                text: summary, embedding,
                embeddingNamespace: embedding ? (0, __hordeExtractPorts_____.HordeVectorMemory).namespace() : '',
                createdAt: Date.now(), startIndex: lastIdx, endIndex: chunkEnd
            });
            totalMemories = session.episodicMemories.length;
        }
        session.lastConsolidatedIndex = chunkEnd;

        // World instances use their own persistence path; saving only the
        // shared app shell would lose a background archive after reload.
        if (isChatMemory) await (0, __hordeExtractPorts_____.saveState)();
        else await (0, __hordeExtractPorts_____.saveWorldsState)({ worldId: config.id });

        // Raw structured records are already durable. Vector enrichment is a
        // second phase, so closing the app or losing the embedding provider can
        // never erase the memory itself.
        if (pendingEmbeddings.length) {
            for (const record of pendingEmbeddings) {
                try { await (0, __hordeExtractPorts_____.hydrateChatMemoryEmbedding)(record); }
                catch (error) { console.warn('Memory vector enrichment failed; hybrid text recall remains active.', error); }
            }
            await (0, __hordeExtractPorts_____.HordeDB).set('chatContinuities', (0, __hordeExtractPorts_____.state).chatContinuities);
        }

        // FIX 4: Visible feedback so you know it actually ran
        (0, __hordeExtractPorts_____.showToast)(`🧠 Memory archived (${totalMemories} active)`, 'info');
        console.log(`Consolidation saved. Total active memories: ${totalMemories}`);
    } catch (e) {
        // Do NOT update lastConsolidatedIndex on failure — will retry next turn
        console.warn(`Consolidation failed (will retry next turn):`, e.message);
    }
}

function summaryToMemoryRecords(summary) {
    const raw = String(summary || '').trim();
    const lines = raw.split('\n').map(line => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
        .filter(line => line && !/^#{1,6}\s/.test(line));
    const records = [{
        type: 'manual_summary', key: `manual:${(0, __hordeExtractPorts_____.HordeVectorMemory).hashText(raw)}`,
        text: raw.slice(0, 6000), importance: 0.78, confidence: 0.9, pinned: true
    }];
    lines.filter(line => line.length >= 25 && line.length <= 1200).slice(0, 12).forEach((line, index) => {
        records.push({
            type: /promise|goal|must|owe|unresolved|seek|plan/i.test(line) ? 'thread' : 'fact',
            key: `manual_detail:${(0, __hordeExtractPorts_____.HordeVectorMemory).hashText(line)}:${index}`,
            text: line, importance: 0.68, confidence: 0.85
        });
    });
    return records;
}
return { stripChatLedgerEntry, unlinkChatMemoryNote, invalidateEpisodicFrom, trimToLastSentence, consolidateSessionEpisodicMemory, parseStructuredChatMemory, consolidateSessionEpisodicMemoryRun, summaryToMemoryRecords };
}
(function (root, api) {
    root.HordeChatEpisodic = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot_____, { create });
})(globalThis);
