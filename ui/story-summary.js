/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____) {
function create(__hordeExtractPorts_____) {
async function summarizeStory() {
    // World context path
    if ((0, __hordeExtractPorts_____.state).view === 'worldPlay') {
        const world = (0, __hordeExtractPorts_____.state).worlds.find(w => w.id === (0, __hordeExtractPorts_____.state).activeWorldId);
        const sess = (0, __hordeExtractPorts_____.getCurrentWorldSession)();
        if (!world || !sess) return (0, __hordeExtractPorts_____.showToast)('No active world session', 'error');
        if (!sess.history || sess.history.length < 2) return (0, __hordeExtractPorts_____.showToast)('Not enough history to summarize', 'info');

        // A World summary is a projection of this timeline's saved evidence.
        // Model prose cannot supply missing history or establish current facts.
        (0, __hordeExtractPorts_____.showConfirmModal)('World Summary', (0, __hordeExtractPorts_____.buildWorldSummary)(world, sess), null,
            'Close', 'Dismiss');
        return;
    }

    // Regular chat path
    const invokedFromStudio = (0, __hordeExtractPorts_____.state).view === 'studio' && !!(0, __hordeExtractPorts_____.state).editingChar?.id;
    const isRoom = !invokedFromStudio && !!(0, __hordeExtractPorts_____.state).activeRoomId;
    const sessionId = invokedFromStudio ? (0, __hordeExtractPorts_____.state).editingChar.id : (isRoom ? (0, __hordeExtractPorts_____.state).activeRoomId : (0, __hordeExtractPorts_____.state).activeCharId);
    const session = (0, __hordeExtractPorts_____.getSessionForOwner)(sessionId);
    const personaId = __hordeExtractPorts_____.chatPersona(session)?.id || '';

    if (!session || !session.messages || session.messages.length < 2) {
        return (0, __hordeExtractPorts_____.showToast)('Not enough history to summarize', 'info');
    }

    const config = isRoom ? (0, __hordeExtractPorts_____.state).rooms.find(r => r.id === sessionId) : (0, __hordeExtractPorts_____.state).characters.find(c => c.id === sessionId);
    if (!config) return (0, __hordeExtractPorts_____.showToast)('Context config missing', 'error');

    // --- SAFE TRUNCATION: respect model context limits ---
    // Budget: 80k tokens max for history (leaves ~80k for system + output on a 163k model)
    // Use 3 chars/token as a conservative estimate
    const MAX_HISTORY_CHARS = 80_000 * 3; // ~240,000 characters

    const allMessages = session.messages || [];
    // Walk backwards from newest, accumulating until we hit the budget
    let usedChars = 0;
    let startIdx = allMessages.length;
    for (let i = allMessages.length - 1; i >= 0; i--) {
        const line = `${allMessages[i].role === 'user' ? 'User' : config.name}: ${allMessages[i].content}`;
        usedChars += line.length + 2; // +2 for \n\n
        if (usedChars > MAX_HISTORY_CHARS) break;
        startIdx = i;
    }

    const trimmedMessages = allMessages.slice(startIdx);
    const includedCount = trimmedMessages.length;
    const totalCount = allMessages.length;
    const wasTruncated = startIdx > 0;

    const history = trimmedMessages
        .map(m => `${m.role === 'user' ? 'User' : config.name}: ${m.content}`)
        .join('\n\n');
    
    if (!history) return (0, __hordeExtractPorts_____.showToast)('No history to summarize', 'info');

    if (wasTruncated) {
        (0, __hordeExtractPorts_____.showToast)(`Summarizing last ${includedCount} of ${totalCount} messages (context limit)...`, 'info');
    } else {
        (0, __hordeExtractPorts_____.showToast)('Generating summary...', 'info');
    }

    try {
        const response = await fetch((0, __hordeExtractPorts_____.apiBase)() + '/chat/completions', {
            method: 'POST',
            headers: {
                ...(0, __hordeExtractPorts_____.authHeaders)(),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: config.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel,
                max_tokens: 900,
                messages: [
                    { 
                        role: 'system', 
                        content: `You are the "Horde Chronos" - the ultimate story summarizer. 
                        Analyze the roleplay history and provide a high-fidelity, professional summary.
                        
                        Structure your response as follows:
                        ### 📜 THE STORY SO FAR
                        [A gripping 2-3 sentence narrative overview of the current plot arc]
                        
                        ### 🔑 KEY DEVELOPMENTS
                        - [A bullet point list of the 3 most important world or character changes]
                        
                        ### 🎭 CHARACTER STATUS
                        - **${config.name}**: [Current mood, goals, and position]
                        
                        Maintain the tone of the roleplay. Be concise, dramatic, and elite.` 
                    },
                    { role: 'user', content: `Summarize the following journey:\n\n${history}` }
                ]
            })
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error?.message || 'API error during summary');
        }

        const data = await response.json();
        const summary = data.choices[0].message.content;
        
        // Show in a modal first (reusing confirm modal with different behavior)
        const description = invokedFromStudio
            ? `Saving this summary to ${config.name}'s character memory makes it available in every chat with this character.\n\n`
            : '';
        (0, __hordeExtractPorts_____.showConfirmModal)('Story Summary', description + summary, async () => {
            // "Confirm" in this context will save to memory
            (0, __hordeExtractPorts_____.showToast)('Embedding summary...', 'info');
            try {
                const blocks = (0, __hordeExtractPorts_____.summaryToMemoryRecords)(summary);
                if (invokedFromStudio) {
                    const index = (0, __hordeExtractPorts_____.state).characters.findIndex(character => character.id === config.id);
                    if (index === -1) throw new Error('The character being edited no longer exists');
                    const additions = [];
                    for (const block of blocks) {
                        const record = (0, __hordeExtractPorts_____.normalizeChatMemoryRecord)(block, {
                            type: 'biography', scope: 'character', characterIds: [config.id], importance: 0.72
                        });
                        await (0, __hordeExtractPorts_____.hydrateChatMemoryEmbedding)(record);
                        additions.push(record);
                    }
                    (0, __hordeExtractPorts_____.state).characters[index].memory = [...((0, __hordeExtractPorts_____.state).characters[index].memory || []), ...additions];
                    if ((0, __hordeExtractPorts_____.state).editingChar?.id === config.id) (0, __hordeExtractPorts_____.state).editingChar.memory = (0, __hordeExtractPorts_____.safeJsonClone)((0, __hordeExtractPorts_____.state).characters[index].memory);
                } else {
                    if (!__hordeExtractPorts_____.state.chats[sessionId]?.includes(session)) {
                        throw new Error('The source chat was deleted.');
                    }
                    const continuity = (0, __hordeExtractPorts_____.ensureChatContinuity)(session, config.id);
                    const inserted = (0, __hordeExtractPorts_____.upsertContinuityMemoryRecords)(continuity, blocks, {
                        type: 'manual_summary', scope: 'timeline', sourceSessionId: session.id,
                        sourceMessageIds: trimmedMessages.map(message => message.id).filter(Boolean),
                        startIndex: startIdx, endIndex: allMessages.length,
                        personaId
                    });
                    for (const record of inserted) await (0, __hordeExtractPorts_____.hydrateChatMemoryEmbedding)(record);
                }
                await (0, __hordeExtractPorts_____.saveState)();
                (0, __hordeExtractPorts_____.showToast)('Summary added to memory!', 'success');
                if ((0, __hordeExtractPorts_____.state).view === 'studio') (0, __hordeExtractPorts_____.renderMemoryList)();
            } catch (err) {
                (0, __hordeExtractPorts_____.showToast)('Failed to save summary: ' + err.message, 'error');
            }
        }, invokedFromStudio ? 'Add to character memory' : 'Add to chat memory', 'Close');

    } catch (err) {
        (0, __hordeExtractPorts_____.showToast)('Summarization failed: ' + err.message, 'error');
    }
}
return { summarizeStory };
}
(function (root, api) {
    root.HordeStorySummary = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot_____, { create });
})(globalThis);
