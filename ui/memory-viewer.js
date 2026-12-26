/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____________) {
function create(__hordeExtractPorts____________) {
function setupVectorMemoryViewerEvents() {
    const openBtn = document.getElementById('open-vector-memory-btn');
    const worldOpenBtn = document.getElementById('world-open-vector-memory-btn');
    const closeBtn = document.getElementById('close-vector-memory-btn');
    const closeFtBtn = document.getElementById('close-vector-memory-ft-btn');
    const overlay = document.getElementById('vector-memory-modal-overlay');

    const tabEpisodic = document.getElementById('vector-tab-episodic');
    const tabBiography = document.getElementById('vector-tab-biography');

    const searchBtn = document.getElementById('vector-test-search-btn');
    const queryInput = document.getElementById('vector-test-query');

    if (openBtn) {
        openBtn.onclick = () => {
            __hordeExtractPorts____________.currentVectorTab = 'episodic';
            overlay.classList.remove('hidden');
            (0, __hordeExtractPorts____________.updateVectorTabUI)();
            (0, __hordeExtractPorts____________.renderVectorMemoryList)();
        };
    }

    if (worldOpenBtn) {
        worldOpenBtn.onclick = () => {
            __hordeExtractPorts____________.currentVectorTab = 'episodic';
            overlay.classList.remove('hidden');
            (0, __hordeExtractPorts____________.updateVectorTabUI)();
            (0, __hordeExtractPorts____________.renderVectorMemoryList)();
        };
    }

    const closeModal = () => {
        overlay.classList.add('hidden');
        if (queryInput) queryInput.value = '';
    };

    if (closeBtn) closeBtn.onclick = closeModal;
    if (closeFtBtn) closeFtBtn.onclick = closeModal;

    if (tabEpisodic) {
        tabEpisodic.onclick = () => {
            __hordeExtractPorts____________.currentVectorTab = 'episodic';
            (0, __hordeExtractPorts____________.updateVectorTabUI)();
            (0, __hordeExtractPorts____________.renderVectorMemoryList)();
        };
    }

    if (tabBiography) {
        tabBiography.onclick = () => {
            __hordeExtractPorts____________.currentVectorTab = 'biography';
            (0, __hordeExtractPorts____________.updateVectorTabUI)();
            (0, __hordeExtractPorts____________.renderVectorMemoryList)();
        };
    }

    if (searchBtn && queryInput) {
        searchBtn.onclick = () => {
            const val = queryInput.value.trim();
            (0, __hordeExtractPorts____________.renderVectorMemoryList)(val);
        };

        queryInput.onkeydown = (e) => {
            if (e.key === 'Enter') {
                const val = queryInput.value.trim();
                (0, __hordeExtractPorts____________.renderVectorMemoryList)(val);
            }
        };
    }

    // Force Archive Now — bypass 8-turn wait and immediately consolidate all history
    const forceArchiveBtn = document.getElementById('force-archive-now-btn');
    if (forceArchiveBtn) {
        forceArchiveBtn.onclick = async () => {
            forceArchiveBtn.disabled = true;
            forceArchiveBtn.textContent = '⏳ Archiving...';

            const isWorld = !document.getElementById('world-play-view').classList.contains('hidden');
            try {
                if (isWorld) {
                    const world = (0, __hordeExtractPorts____________.state).worlds.find(w => w.id === (0, __hordeExtractPorts____________.state).activeWorldId);
                    const sess = (0, __hordeExtractPorts____________.getCurrentWorldSession)();
                    if (!sess || !world) throw new Error('No active world session');
                    // Full rebuild: clear stale memories and re-consolidate from scratch
                    // (otherwise we'd duplicate the entire archive on top of old entries).
                    sess.episodicMemories = [];
                    sess.lastConsolidatedIndex = 0;
                    while (sess.history.length - (sess.lastConsolidatedIndex || 0) >= 8) {
                        await (0, __hordeExtractPorts____________.consolidateSessionEpisodicMemory)(sess, world);
                    }
                } else {
                    const session = (0, __hordeExtractPorts____________.getCurrentSession)();
                    const config = (0, __hordeExtractPorts____________.state).characters.find(c => c.id === (0, __hordeExtractPorts____________.state).activeCharId)
                                || (0, __hordeExtractPorts____________.state).rooms.find(r => r.id === (0, __hordeExtractPorts____________.state).activeRoomId);
                    if (!session || !config) throw new Error('No active chat session');
                    // Full rebuild: clear stale memories and re-consolidate from scratch
                    // (otherwise we'd duplicate the entire archive on top of old entries).
                    session.episodicMemories = [];
                    const continuity = (0, __hordeExtractPorts____________.ensureChatContinuity)(session, config.id);
                    continuity.records = continuity.records.filter(memory => memory.sourceSessionId !== session.id);
                    session.lastConsolidatedIndex = 0;
                    while (session.messages.length - (session.lastConsolidatedIndex || 0) >= 8) {
                        await (0, __hordeExtractPorts____________.consolidateSessionEpisodicMemory)(session, config);
                    }
                }
                // Refresh the list
                (0, __hordeExtractPorts____________.renderVectorMemoryList)();
            } catch (e) {
                (0, __hordeExtractPorts____________.showToast)('Force archive failed: ' + e.message, 'error');
            } finally {
                forceArchiveBtn.disabled = false;
                forceArchiveBtn.textContent = '⚡ Force Archive Now';
            }
        };
    }
}

function updateVectorTabUI() {
    const tabEpisodic = document.getElementById('vector-tab-episodic');
    const tabBiography = document.getElementById('vector-tab-biography');

    if ((0, __hordeExtractPorts____________.currentVectorTab) === 'episodic') {
        if (tabEpisodic) {
            tabEpisodic.style.color = 'var(--accent)';
            tabEpisodic.style.fontWeight = 'bold';
            tabEpisodic.style.borderBottom = '2px solid var(--accent)';
        }
        if (tabBiography) {
            tabBiography.style.color = 'var(--text-3)';
            tabBiography.style.fontWeight = 'normal';
            tabBiography.style.borderBottom = 'none';
        }
    } else {
        if (tabEpisodic) {
            tabEpisodic.style.color = 'var(--text-3)';
            tabEpisodic.style.fontWeight = 'normal';
            tabEpisodic.style.borderBottom = 'none';
        }
        if (tabBiography) {
            tabBiography.style.color = 'var(--accent)';
            tabBiography.style.fontWeight = 'bold';
            tabBiography.style.borderBottom = '2px solid var(--accent)';
        }
    }
}

async function renderVectorMemoryList(filterQuery = "") {
    const listContainer = document.getElementById('vector-memory-list');
    if (!listContainer) return;

    listContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-3);">Loading memories...</div>`;
    
    const isWorld = !document.getElementById('world-play-view').classList.contains('hidden');
    let candidates = [];
    
    // Track the live array backing the episodic tab so cards can edit/delete entries
    __hordeExtractPorts____________.currentEpisodicStore = null;
    if ((0, __hordeExtractPorts____________.currentVectorTab) === 'episodic') {
        // Retrieve rolling episodic summaries
        if (isWorld) {
            const sess = (0, __hordeExtractPorts____________.getCurrentWorldSession)();
            if (sess && sess.episodicMemories) {
                __hordeExtractPorts____________.currentEpisodicStore = sess.episodicMemories;
                candidates = sess.episodicMemories.map(m => ({ text: m.text, embedding: m.embedding, source: 'episodic', ref: m }));
            }
        } else {
            const session = (0, __hordeExtractPorts____________.getCurrentSession)();
            if (session) {
                const continuity = (0, __hordeExtractPorts____________.ensureChatContinuity)(session, (0, __hordeExtractPorts____________.chatOwnerId)());
                __hordeExtractPorts____________.currentEpisodicStore = continuity.records;
                candidates = continuity.records.map(m => ({ ...m, source: 'continuity', ref: m }));
            }
        }
    } else {
        // Retrieve Biography & Lore memories
        if (isWorld) {
            const world = (0, __hordeExtractPorts____________.state).worlds.find(w => w.id === (0, __hordeExtractPorts____________.state).activeWorldId);
            const sess = (0, __hordeExtractPorts____________.getCurrentWorldSession)();
            if (world && sess) {
                // Return all entities in current location
                const currentLocationId = sess.playerLocation;
                const loc = world.locations.find(l => l.id === currentLocationId);
                const npcs = (0, __hordeExtractPorts____________.sessionNpcs)(world, sess).filter(e =>
                    sess.entityStates[e.id]?.location === currentLocationId && (0, __hordeExtractPorts____________.isNpcActive)(sess.entityStates[e.id]));
                
                // Add loc and npcs as lore/bio sources
                if (loc && loc.description) {
                    candidates.push({ text: `[LOCATION: ${loc.name}] ${loc.description}`, source: 'biography' });
                }
                npcs.forEach(n => {
                    if (n.prompt) {
                        candidates.push({ text: `[NPC: ${n.name}] ${n.prompt}`, source: 'biography' });
                    }
                    if (n.memory) {
                        const memArray = Array.isArray(n.memory) ? n.memory : [];
                        memArray.forEach(m => {
                            candidates.push({ text: `[NPC MEMORY: ${n.name}] ${m.text || m}`, embedding: m.embedding, source: 'biography' });
                        });
                    }
                });
            }
        } else {
            const session = (0, __hordeExtractPorts____________.getCurrentSession)();
            if (session) {
                const config = (0, __hordeExtractPorts____________.state).characters.find(c => c.id === (0, __hordeExtractPorts____________.state).activeCharId) || 
                               (0, __hordeExtractPorts____________.state).rooms.find(r => r.id === (0, __hordeExtractPorts____________.state).activeRoomId);
                if (config) {
                    if ((0, __hordeExtractPorts____________.state).activeRoomId) {
                        // Room Scenario Context
                        if (config.scenario) {
                            candidates.push({ text: `[ROOM SCENARIO] ${config.scenario}`, source: 'biography' });
                        }
                        // Room: collect all participant memories and bios
                        (config.characterIds || []).forEach(cid => {
                            const tc = (0, __hordeExtractPorts____________.state).characters.find(c => c.id === cid);
                            if (tc) {
                                if (tc.desc) {
                                    candidates.push({ text: `[${tc.name} DESCRIPTION] ${tc.desc}`, source: 'biography' });
                                }
                                if (tc.prompt) {
                                    candidates.push({ text: `[${tc.name} PROMPT] ${tc.prompt}`, source: 'biography' });
                                }
                                const memArray = Array.isArray(tc.memory) ? tc.memory : [];
                                memArray.forEach(m => {
                                    candidates.push({ text: `[${tc.name} MEMORY] ${m.text || m}`, embedding: m.embedding, source: 'biography' });
                                });
                            }
                        });
                    } else {
                        // Solo Character Description & Prompt Context
                        if (config.desc) {
                            candidates.push({ text: `[CHARACTER DESCRIPTION] ${config.desc}`, source: 'biography' });
                        }
                        if (config.prompt) {
                            candidates.push({ text: `[CHARACTER PROMPT] ${config.prompt}`, source: 'biography' });
                        }
                        // Solo: collect character memory
                        const memArray = Array.isArray(config.memory) ? config.memory : [];
                        memArray.forEach(m => {
                            candidates.push({ text: m.text || m, embedding: m.embedding, source: 'biography' });
                        });
                    }
                }
            }
        }
    }
    
    if (candidates.length === 0) {
        listContainer.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-3); font-style:italic;">No vector memories indexed in this category yet. Summarize the chat or proceed with roleplay to generate them!</div>`;
        return;
    }
    
    let displayList = [];
    
    // If user typed a query, perform a similarity match or keyword fallback match!
    if (filterQuery) {
        listContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-3);">Calculating cosine similarity scores...</div>`;
        
        try {
            // Check cache for candidates missing embeddings to be fast
            for (const cand of candidates) {
                if (!cand.embedding) {
                    const key = `${(0, __hordeExtractPorts____________.HordeVectorMemory).namespace()}|${(0, __hordeExtractPorts____________.HordeVectorMemory).hashText(cand.text)}`;
                    if ((0, __hordeExtractPorts____________.HordeVectorMemory).cache.has(key)) {
                        cand.embedding = (0, __hordeExtractPorts____________.HordeVectorMemory).cache.get(key);
                    }
                }
            }
            
            const queryVec = await (0, __hordeExtractPorts____________.HordeVectorMemory).getCachedEmbedding(filterQuery,
                isWorld ? diagnostic => (0, __hordeExtractPorts____________.recordWorldEmbeddingAttempt)(
                    (0, __hordeExtractPorts____________.state).worlds.find(item => item.id === (0, __hordeExtractPorts____________.state).activeWorldId), (0, __hordeExtractPorts____________.getCurrentWorldSession)(),
                    'inspectorSearch', diagnostic) : null);
            if (queryVec && !(0, __hordeExtractPorts____________.HordeVectorMemory).isFallbackActive) {
                displayList = candidates.map(cand => {
                    let score = 0;
                    if (Array.isArray(cand.embedding) && cand.embedding.length > 0
                        && (!cand.embeddingNamespace || cand.embeddingNamespace === (0, __hordeExtractPorts____________.HordeVectorMemory).namespace())) {
                        score = (0, __hordeExtractPorts____________.cosineSimilarity)(queryVec, cand.embedding);
                    }
                    return {
                        text: cand.text,
                        score: score,
                        cached: !!cand.embedding,
                        ref: cand.ref,
                        type: cand.type,
                        status: cand.status,
                        importance: cand.importance,
                        sourceSessionId: cand.sourceSessionId,
                        pinned: cand.pinned
                    };
                });
                displayList.sort((a, b) => b.score - a.score);
            } else {
                // Fallback concept matching
                const cLower = filterQuery.toLowerCase();
                displayList = candidates.map(cand => {
                    const score = cand.text.toLowerCase().includes(cLower) ? 0.99 : 0.0;
                    return { ...cand, text: cand.text, score, cached: false, ref: cand.ref };
                });
                displayList.sort((a, b) => b.score - a.score);
            }
        } catch (e) {
            console.warn("Inspector search failed, falling back to keyword scoring:", e);
            const cLower = filterQuery.toLowerCase();
            displayList = candidates.map(cand => {
                const score = cand.text.toLowerCase().includes(cLower) ? 0.99 : 0.0;
                return { ...cand, text: cand.text, score, cached: false, ref: cand.ref };
            });
            displayList.sort((a, b) => b.score - a.score);
        }
    } else {
        displayList = candidates.map(c => ({
            text: c.text,
            score: null,
            cached: !!c.embedding,
            ref: c.ref,
            type: c.type,
            status: c.status,
            importance: c.importance,
            sourceSessionId: c.sourceSessionId,
            pinned: c.pinned
        }));
    }
    
    listContainer.innerHTML = "";
    displayList.forEach(item => {
        const card = document.createElement('div');
        card.style.background = 'var(--surface)';
        card.style.border = '1px solid var(--border)';
        card.style.borderRadius = '8px';
        card.style.padding = '12px 16px';
        card.style.display = 'flex';
        card.style.flexDirection = 'column';
        card.style.gap = '8px';
        card.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
        card.style.transition = 'transform 0.2s, border-color 0.2s';
        
        // Dynamic hover effects
        card.onmouseenter = () => {
            card.style.borderColor = 'var(--accent)';
            card.style.transform = 'translateY(-1px)';
        };
        card.onmouseleave = () => {
            card.style.borderColor = 'var(--border)';
            card.style.transform = 'none';
        };
        
        // HSL Tag styling for score
        let scoreTag = "";
        if (item.score !== null) {
            const pct = Math.round(item.score * 100);
            let color = 'var(--red)';
            if (pct >= 70) color = 'var(--success)';
            else if (pct >= 40) color = 'var(--warning)';
            
            scoreTag = `<span style="font-size:0.7rem; font-weight:800; font-family:monospace; background:rgba(0,0,0,0.2); color:${color}; padding:2px 8px; border-radius:10px; border:1px solid ${color};">MATCH ${pct}%</span>`;
        }
        
        const cacheTag = item.cached
            ? `<span style="font-size:0.6rem; font-weight:800; text-transform:uppercase; color:var(--success); opacity:0.85;">⚡ EMBEDDED</span>`
            : `<span style="font-size:0.6rem; font-weight:800; text-transform:uppercase; color:var(--text-3); opacity:0.6;">⏳ RAW TEXT</span>`;

        // Editable only for episodic memories (which we have a live ref to)
        const editable = (0, __hordeExtractPorts____________.currentVectorTab) === 'episodic' && item.ref && (0, __hordeExtractPorts____________.currentEpisodicStore);
        const escaped = (item.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

        const actionBtns = editable ? `
            <div style="display:flex; gap:6px;">
                <button class="tool-btn epi-pin-btn" title="Keep this memory in recall" style="font-size:11px; padding:2px 8px;">${item.ref?.pinned ? '★ Pinned' : '☆ Pin'}</button>
                <button class="tool-btn epi-edit-btn" title="Edit memory" style="font-size:11px; padding:2px 8px;">✎ Edit</button>
                <button class="tool-btn tool-btn-danger epi-del-btn" title="Delete memory" style="font-size:11px; padding:2px 8px;">✕</button>
            </div>` : '';

        const metadata = item.ref ? [
            String(item.ref.type || 'episode').replace('_', ' '),
            item.ref.status || 'active',
            `importance ${Math.round((Number(item.ref.importance) || 0.5) * 100)}%`,
            item.ref.sourceSessionId ? `source ${item.ref.sourceSessionId}` : '',
            Number.isFinite(Number(item.ref.startIndex)) ? `messages ${item.ref.startIndex}–${item.ref.endIndex ?? '?'}` : ''
        ].filter(Boolean).join(' · ') : '';

        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border2); padding-bottom:6px;">
                <div style="display:flex; gap:8px; align-items:center;">${cacheTag}${scoreTag}</div>
                ${actionBtns}
            </div>
            ${metadata ? `<div style="font-size:0.68rem; color:var(--text-3); text-transform:uppercase; letter-spacing:.04em;">${(0, __hordeExtractPorts____________.escapeHTML)(metadata)}</div>` : ''}
            <div class="epi-text" style="font-size:0.9rem; line-height:1.5; color:var(--text); white-space:pre-wrap;">${escaped}</div>
            ${editable ? `<textarea class="form-textarea epi-edit-box" rows="6" style="display:none;">${escaped}</textarea>` : ''}
        `;

        if (editable) {
            const ref = item.ref;
            const textDiv = card.querySelector('.epi-text');
            const box = card.querySelector('.epi-edit-box');
            const editBtn = card.querySelector('.epi-edit-btn');
            const delBtn = card.querySelector('.epi-del-btn');
            const pinBtn = card.querySelector('.epi-pin-btn');

            pinBtn.onclick = async () => {
                ref.pinned = !ref.pinned;
                ref.updatedAt = Date.now();
                await (0, __hordeExtractPorts____________.saveState)();
                (0, __hordeExtractPorts____________.renderVectorMemoryList)(filterQuery);
            };

            delBtn.onclick = async () => {
                const i = (0, __hordeExtractPorts____________.currentEpisodicStore).indexOf(ref);
                if (i === -1) return;
                (0, __hordeExtractPorts____________.currentEpisodicStore).splice(i, 1);
                await (0, __hordeExtractPorts____________.saveState)();
                (0, __hordeExtractPorts____________.renderVectorMemoryList)(filterQuery);
                (0, __hordeExtractPorts____________.showToast)('Memory deleted', 'success');
            };

            editBtn.onclick = async () => {
                const editing = box.style.display !== 'none';
                if (!editing) {
                    textDiv.style.display = 'none';
                    box.style.display = 'block';
                    box.focus();
                    editBtn.textContent = '✓ Save';
                } else {
                    const newText = box.value.trim();
                    if (!newText) return (0, __hordeExtractPorts____________.showToast)('Memory text cannot be empty', 'error');
                    ref.text = newText;
                    try {
                        ref.embedding = await (0, __hordeExtractPorts____________.getEmbedding)(newText,
                            isWorld ? diagnostic => (0, __hordeExtractPorts____________.recordWorldEmbeddingAttempt)(
                                (0, __hordeExtractPorts____________.state).worlds.find(item => item.id === (0, __hordeExtractPorts____________.state).activeWorldId), (0, __hordeExtractPorts____________.getCurrentWorldSession)(),
                                'memoryEditEmbedding', diagnostic) : null);
                        ref.embeddingNamespace = (0, __hordeExtractPorts____________.HordeVectorMemory).namespace();
                        ref.updatedAt = Date.now();
                    } catch (e) {
                        console.warn('Re-embed failed, keeping text only:', e);
                        delete ref.embedding;
                    }
                    await (0, __hordeExtractPorts____________.saveState)();
                    (0, __hordeExtractPorts____________.renderVectorMemoryList)(filterQuery);
                    (0, __hordeExtractPorts____________.showToast)('Memory updated', 'success');
                }
            };
        }

        listContainer.appendChild(card);
    });
}
return { setupVectorMemoryViewerEvents, updateVectorTabUI, renderVectorMemoryList };
}
(function (root, api) {
    root.HordeMemoryViewer = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot____________, { create });
})(globalThis);
