/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_________) {
function create(__hordeExtractPorts_________) {
function buildWorldSummary(world, sess) {
    const german = (0, __hordeExtractPorts_________.worldOutputLanguage)(world) === 'de';
    const label = german
        ? { story: 'Bisheriger Verlauf', developments: 'Wichtige Entwicklungen',
            state: 'Aktueller Zustand', location: 'Ort', quests: 'Aktive Quests',
            people: 'NPCs', none: 'Keine aufgezeichnet', travelling: 'unterwegs' }
        : { story: 'Story so far', developments: 'Key developments',
            state: 'Current state', location: 'Location', quests: 'Active quests',
            people: 'NPCs', none: 'None recorded', travelling: 'travelling' };
    const places = new Map((world.locations || []).map(place =>
        [place.id, place.name || place.id]));
    const place = id => places.get(id) || id || '?';
    const history = (sess.history || []).filter(message => ['user', 'dm'].includes(message.role)
        && typeof (message.text ?? message.content) === 'string')
        .map(message => `${message.role === 'user'
            ? (german ? 'Spielereingabe' : 'Player input')
            : (german ? 'Erzählung' : 'Narrative')}: ${String(message.text ?? message.content).trim()}`)
        .filter(Boolean);
    const excerpts = [...new Set([...history.slice(0, 2), ...history.slice(-6)])]
        .map(text => text.slice(0, 550));
    const developments = (sess.turnEvents || []).filter(event => event?.committed === true)
        .map(event => String(event.evidence || event.summary || '').trim())
        .filter(Boolean).slice(-5);
    const activeQuests = (sess.quests || []).filter(quest =>
        !['completed', 'failed', 'abandoned'].includes(quest.status))
        .map(quest => String(quest.title || quest.name || '').trim()).filter(Boolean);
    const people = (0, __hordeExtractPorts_________.sessionNpcs)(world, sess).map(npc => {
        const actor = sess.entityStates?.[npc.id] || {};
        const journey = actor.journey;
        const position = journey
            ? `${place(journey.path?.[journey.progressIndex] || journey.originId)} → ${place(journey.destinationId)} (${label.travelling})`
            : place(actor.location);
        return `${npc.name || npc.id}: ${position}`;
    });
    return [`${label.story}\n${excerpts.join('\n\n') || label.none}`,
        `${label.developments}\n${developments.map(item => `• ${item}`).join('\n') || label.none}`,
        `${label.state}\n${label.location}: ${place(sess.playerLocation)}\n${label.quests}: ${activeQuests.join(', ') || label.none}\n${label.people}: ${people.join('; ') || label.none}`]
        .join('\n\n');
}

async function getMemoryMatrixContext(world, sess, userInput) {
    if (!sess || !sess.history || sess.history.length < 5) return "";
    
    const currentLocationId = sess.playerLocation;
    const loc = world.locations.find(l => l.id === currentLocationId);
    const npcs = (0, __hordeExtractPorts_________.sessionNpcs)(world, sess).filter(e =>
        sess.entityStates[e.id]?.location === currentLocationId && (0, __hordeExtractPorts_________.isNpcActive)(sess.entityStates[e.id]));
    
    // 1. Prepare candidates from history (filter local/global and skip most recent 10 messages)
    const candidateHistory = sess.history
        .slice(0, Math.max(0, sess.history.length - 10))
        .filter(msg => {
            if (!msg || (0, __hordeExtractPorts_________.canonicalMsgText)(msg).length <= 30) return false;
            const isLocal = msg.location === currentLocationId;
            const isGlobal = msg.location === 'global' || !msg.location;
            return isLocal || isGlobal;
        });

    // Treat ledger lines as candidates if they exist
    const candidateLedger = [];
    if (sess.ledger) {
        sess.ledger.split('\n')
            .filter(l => l.trim().length > 10)
            .forEach((line, idx) => {
                candidateLedger.push({
                    text: line,
                    id: `ledger_${idx}`,
                    isLedger: true
                });
            });
    }

    // Combine all spatial candidates
    const allCandidates = [
        ...candidateHistory.map(h => ({ text: (0, __hordeExtractPorts_________.canonicalMsgText)(h), embedding: h.embedding, source: 'history' })),
        ...candidateLedger.map(l => ({ text: l.text, source: 'ledger' }))
    ];

    if (allCandidates.length === 0) return "";

    // 2. Perform hybrid search
    const thresh = (0, __hordeExtractPorts_________.state).globalSettings.memoryThreshold !== undefined ? (0, __hordeExtractPorts_________.state).globalSettings.memoryThreshold : 0.35;
    const topk = (0, __hordeExtractPorts_________.state).globalSettings.memoryTopK !== undefined ? (0, __hordeExtractPorts_________.state).globalSettings.memoryTopK : 8;
    
    let retrieved = [];
    const kernelMemoryMode = (0, __hordeExtractPorts_________.normalizeWorldKernelConfig)(world).memoryMode;
    const useSemanticMemory = !(0, __hordeExtractPorts_________.normalizeWorldKernelConfig)(world).enabled || kernelMemoryMode === 'semantic';
    if (useSemanticMemory && userInput && allCandidates.length > 0) {
        try {
            // Check cache for ledger lines or other missing embeddings to be fast
            for (const cand of allCandidates) {
                if (!cand.embedding) {
                    const key = (0, __hordeExtractPorts_________.HordeVectorMemory).hashText(cand.text);
                    if ((0, __hordeExtractPorts_________.HordeVectorMemory).cache.has(key)) {
                        cand.embedding = (0, __hordeExtractPorts_________.HordeVectorMemory).cache.get(key);
                    }
                }
            }

            retrieved = await (0, __hordeExtractPorts_________.HordeVectorMemory).search(allCandidates, userInput, topk, thresh,
                diagnostic => (0, __hordeExtractPorts_________.recordWorldEmbeddingAttempt)(world, sess, 'semanticSearch', diagnostic), 2);
        } catch (e) {
            console.warn("World mode hybrid search failed:", e);
        }
    }

    // 3. Fallback to keyword scan if vector search yielded nothing
    if (retrieved.length === 0 && allCandidates.length > 0) {
        console.log("World Mode: Falling back to legacy keyword concept search");
        const concepts = [
            ...(loc ? [loc.name] : []),
            ...npcs.map(n => n.name),
            ...(userInput ? userInput.split(' ').filter(w => w.length > 4) : [])
        ].map(c => c.toLowerCase());

        if (concepts.length > 0) {
            const scored = allCandidates.map(cand => {
                const textLower = cand.text.toLowerCase();
                let matches = 0;
                concepts.forEach(c => {
                    if (textLower.includes(c)) matches++;
                });
                return { block: cand, score: matches };
            }).filter(res => res.score > 0);

            scored.sort((a, b) => b.score - a.score);
            retrieved = scored.slice(0, topk).map(res => res.block);
        }
    }

    // 4. Perform vector search over episodic memories
    let retrievedEpisodic = [];
    if (useSemanticMemory && sess.episodicMemories && sess.episodicMemories.length > 0 && userInput) {
        try {
            retrievedEpisodic = await (0, __hordeExtractPorts_________.HordeVectorMemory).search(sess.episodicMemories, userInput, topk, thresh,
                diagnostic => (0, __hordeExtractPorts_________.recordWorldEmbeddingAttempt)(world, sess, 'semanticSearch', diagnostic), 2);
        } catch (e) {
            console.warn("World mode episodic search failed:", e);
        }
    }

    let result = "";
    if (retrieved.length > 0) {
        const formattedMemories = retrieved.map(m => {
            if (m.source === 'ledger') {
                return `[WORLD HISTORY]: ${m.text}`;
            } else {
                return `[LOCAL MEMORY]: "...${m.text.substring(0, 150)}..."`;
            }
        });
        result += `\n\n[MEMORY MATRIX: CONTEXTUAL FRAGMENTS]\nThese are relevant historical fragments observed by participants in ${loc ? loc.name : 'this area'}:\n${formattedMemories.join('\n')}`;
    }

    if (retrievedEpisodic.length > 0) {
        const formattedEpisodic = retrievedEpisodic.map(m => `[RECALLED HISTORY]: ${m.text}`);
        result += `\n\n[MEMORY MATRIX: RECALLED CONVERSATION EVENTS]\nThese are highly relevant past developments and actions from your shared history. Retain absolute narrative continuity for these facts:\n${formattedEpisodic.join('\n')}`;
    }

    return result;
}

function getObservationWindow(npcId) {
    const sess = (0, __hordeExtractPorts_________.getCurrentWorldSession)();
    const entState = sess ? sess.entityStates[npcId] : null;
    if (!entState) return [];
    // Normalize: old sessions may hold raw strings (pre-fix tool handler)
    const active = globalThis.HordeNpcBeliefs?.project(entState.observations).active || entState.observations || [];
    return active.map(o => typeof o === 'string' ? { text: o } : o);
}

function selectWorldNpcKnowledge(observations, query, limit = 10) {
    const records = (observations || []).filter(item => String(item?.text || '').trim());
    if (records.length <= limit) return records;
    const words = value => new Set(String(value || '').toLocaleLowerCase()
        .match(/[\p{L}\p{N}]{3,}/gu) || []);
    const queryWords = words(query);
    const frequency = new Map();
    records.forEach(item => words(item.text).forEach(word =>
        frequency.set(word, (frequency.get(word) || 0) + 1)));
    const selected = new Set();
    const add = index => { if (index >= 0 && index < records.length && selected.size < limit) selected.add(index); };
    // Keep the earliest shared episode and the current conversation even when
    // the player's next wording has no lexical overlap with either one.
    add(0);
    for (let index = records.length - 1; index >= Math.max(0, records.length - 4); index--) add(index);
    const relevant = records.map((item, index) => ({ index,
        score: [...words(item.text)].reduce((score, word) => score +
            (queryWords.has(word) ? 1 / Math.sqrt(frequency.get(word) || 1) : 0), 0) }))
        .sort((a, b) => b.score - a.score || b.index - a.index);
    relevant.filter(item => item.score > 0).slice(0, 4).forEach(item => add(item.index));
    // Spend any remaining slots across the older history instead of treating
    // every later small-talk turn as more important than an established fact.
    for (let slot = 1; selected.size < limit && slot <= limit; slot++)
        add(Math.floor((records.length - 1) * slot / (limit + 1)));
    return [...selected].sort((a, b) => a - b).map(index => records[index]);
}
return { buildWorldSummary, getMemoryMatrixContext, getObservationWindow, selectWorldNpcKnowledge };
}
__hordeExtractRoot_________.HordeWorldEpisodicMemory = { create };
})(globalThis);
