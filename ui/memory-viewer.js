/* Memory inspector for the current chat or World timeline. */
(function (root) {
'use strict';
function create(ports) {
    const el = id => document.getElementById(id);
    const archives = new WeakSet();
    const batchSize = 8;
    let active = null;
    let revision = 0;
    let pinnedOnly = false;
    let recalledOnly = false;

    function current(ctx) {
        if (!ctx || ctx !== active || el('vector-memory-modal-overlay').classList.contains('hidden')) return false;
        if (ctx.world) return ports.state.view === 'worldPlay' && ports.state.activeWorldId === ctx.owner
            && ports.getCurrentWorldSession() === ctx.session;
        return ports.state.view === 'chat' && ports.chatOwnerId() === ctx.owner
            && ports.getCurrentSession() === ctx.session && ctx.session.continuityId === ctx.continuity.id
            && ports.state.chatContinuities[ctx.session.continuityId] === ctx.continuity;
    }

    function close() {
        active = null;
        revision++;
        el('vector-memory-modal-overlay').classList.add('hidden');
        el('vector-memory-list').replaceChildren();
        el('vector-test-query').value = '';
        compose(false);
        document.dispatchEvent(new Event('horde-memory-close'));
    }

    function open(world) {
        close();
        const { state } = ports;
        const room = !world && !!state.activeRoomId;
        const owner = world ? state.activeWorldId : ports.chatOwnerId();
        const session = world ? ports.getCurrentWorldSession() : ports.getCurrentSession();
        const config = (world ? state.worlds : room ? state.rooms : state.characters).find(c => c.id === owner);
        if (!session || !config) return ports.showToast('Open a conversation or timeline first.', 'info');
        const continuity = world ? null : ports.ensureChatContinuity(session, owner);
        active = { world, room, owner, session, config, continuity };
        ports.currentVectorTab = 'episodic';
        pinnedOnly = recalledOnly = false;
        el('vector-memory-modal-overlay').classList.remove('hidden');
        el('memory-title').textContent = world ? 'World memory' : room ? 'Room memory' : 'Chat memory';
        updateVectorTabUI();
        renderVectorMemoryList();
    }

    function compose(show) {
        el('memory-compose').classList.toggle('hidden', !show);
        el('memory-add').setAttribute('aria-expanded', String(show));
        el('memory-add').textContent = show ? 'Cancel' : '+ Add';
        if (show) el('memory-note').focus();
        else el('memory-compose').reset();
    }

    function updateVectorTabUI() {
        const episodes = ports.currentVectorTab === 'episodic';
        el('vector-tab-episodic').setAttribute('aria-pressed', String(episodes));
        el('vector-tab-biography').setAttribute('aria-pressed', String(!episodes));
        el('memory-add').classList.toggle('hidden', !episodes || active?.world || active?.room);
        el('memory-pins').classList.toggle('hidden', !episodes);
        el('force-archive-now-btn').parentElement.classList.toggle('hidden', !episodes);
    }

    function sharedCount(ctx) {
        if (ctx.world) return 0;
        return ports.state.chats[ctx.owner].filter(s => s.continuityId === ctx.continuity.id).length;
    }

    function updateScope(ctx) {
        const { world, session, continuity } = ctx;
        const shared = sharedCount(ctx);
        const scope = ports.currentVectorTab === 'biography'
            ? world ? 'Author view · may reveal hidden details' : 'Character background · applies across chats'
            : world ? 'This timeline' : shared > 1 ? 'Shared by ' + shared + ' chats'
            : continuity.forkedFrom ? 'Independent copy' : 'This chat only';
        el('memory-scope').textContent = (session.name || ctx.config.name) + ' · ' + scope;
        el('memory-scope').title = shared > 1 ? ports.state.chats[ctx.owner]
            .filter(chat => chat.continuityId === continuity.id).map(chat => chat.name || 'Untitled').join(' · ') : '';
        el('memory-compose-hint').textContent = (shared > 1 ? 'Adds this note to all linked chats. ' : 'Saved in this chat. ')
            + 'Pinning raises recall priority within the context limit.';
        const count = Math.max(0, (world ? session.history : session.messages).length - (session.lastConsolidatedIndex || 0));
        el('memory-archive-count').textContent = count < batchSize ? count + ' of 8 messages ready'
            : count + ' messages · batches of 8';
        const btn = el('force-archive-now-btn');
        btn.textContent = archives.has(session) ? 'Archiving…' : 'Archive messages';
        btn.disabled = archives.has(session);
        btn.title = 'Uses the memory model for each complete batch of eight messages.';
    }

    async function archive() {
        const ctx = active;
        if (!current(ctx) || archives.has(ctx.session)) return;
        const { session, config } = ctx;
        const count = (ctx.world ? session.history : session.messages).length;
        updateScope(ctx);
        if (count - (session.lastConsolidatedIndex || 0) < batchSize)
            return ports.showToast('Archiving needs eight new messages. Shorter conversations stay in the transcript.', 'info');
        archives.add(session);
        updateScope(ctx);
        try {
            while (current(ctx) && count - (session.lastConsolidatedIndex || 0) >= batchSize) {
                const before = session.lastConsolidatedIndex || 0;
                await ports.consolidateSessionEpisodicMemory(session, config);
                if ((session.lastConsolidatedIndex || 0) <= before)
                    throw new Error('The memory model did not save the next batch. Check its connection.');
            }
        } catch (error) {
            if (current(ctx)) ports.showToast('Archive failed. ' + error.message, 'error');
        } finally {
            archives.delete(session);
            if (active?.session === session && current(active)) {
                updateScope(active);
                if (active === ctx && !el('vector-memory-list').querySelector('.is-editing')) refresh();
            }
        }
    }

    function refresh(findRelated = false) {
        return renderVectorMemoryList(el('vector-test-query').value.trim(), findRelated);
    }

    function setupVectorMemoryViewerEvents() {
        el('open-vector-memory-btn').onclick = () => open(false);
        el('world-open-vector-memory-btn').onclick = () => open(true);
        el('close-vector-memory-btn').onclick = el('close-vector-memory-ft-btn').onclick = close;
        el('force-archive-now-btn').onclick = archive;
        for (const tab of ['episodic', 'biography']) el('vector-tab-' + tab).onclick = () => {
            if (tab === ports.currentVectorTab) return;
            ports.currentVectorTab = tab;
            pinnedOnly = recalledOnly = false;
            compose(false);
            updateVectorTabUI();
            refresh();
        };
        el('memory-pins').onclick = () => {
            pinnedOnly = !pinnedOnly;
            refresh();
        };
        el('memory-recalled').onclick = () => {
            recalledOnly = !recalledOnly;
            refresh();
        };
        el('memory-add').onclick = () => compose(el('memory-compose').classList.contains('hidden'));
        el('memory-compose').onsubmit = async event => {
            event.preventDefault();
            const ctx = active;
            if (!current(ctx) || ctx.room || ctx.world || ports.currentVectorTab !== 'episodic') return;
            const text = el('memory-note').value.trim();
            if (!text) return el('memory-note').focus();
            const type = el('memory-kind').value;
            const [record] = ports.upsertContinuityMemoryRecords(ctx.continuity, [{
                text, type, scope: type === 'relationship' ? 'relationship' : 'timeline',
                pinned: el('memory-priority').checked, importance: 0.75,
                characterIds: [ctx.owner], witnessedBy: [ctx.owner]
            }], { sourceSessionId: ctx.session.id, personaId: ports.memorySessionPersonaId(ctx.session) });
            if (!record) return ports.showToast('This memory is already saved.', 'info');
            compose(false);
            pinnedOnly = recalledOnly = false;
            el('vector-test-query').value = '';
            await persist(ctx, 'Memory added');
        };
        const query = el('vector-test-query');
        query.oninput = () => refresh();
        query.onkeydown = event => {
            if (event.key === 'Enter') { event.preventDefault(); refresh(); }
        };
        el('vector-test-search-btn').onclick = () => {
            if (!query.value.trim()) return query.focus();
            refresh(true);
        };
    }

    function background(ctx) {
        const results = [];
        const add = (label, value) => {
            const text = String(value?.text || (typeof value === 'string' ? value : '')).trim();
            if (text) results.push({ label, text, embedding: value.embedding, embeddingNamespace: value.embeddingNamespace });
        };
        const { config, session } = ctx;
        if (ctx.world) {
            const here = session.playerLocation;
            const room = config.locations?.find(location => location.id === here);
            if (room) add(room.name, room.description);
            for (const npc of ports.sessionNpcs(config, session)) {
                const state = session.entityStates?.[npc.id];
                if (state?.location !== here || !ports.isNpcActive(state)) continue;
                add(npc.name + ' · prompt', npc.prompt);
                if (Array.isArray(npc.memory)) npc.memory.forEach(value => add(npc.name + ' · memory', value));
            }
        } else {
            if (ctx.room) add('Room scenario', config.scenario);
            const cast = ctx.room ? ports.state.characters.filter(person => config.characterIds?.includes(person.id)) : [config];
            for (const person of cast) {
                add(person.name + ' · description', person.desc);
                add(person.name + ' · prompt', person.prompt);
                if (Array.isArray(person.memory)) person.memory.forEach(value => add(person.name + ' · memory', value));
            }
        }
        return results;
    }

    function store(ctx) {
        return (ctx.world ? ctx.session.episodicMemories : ctx.continuity.records) || [];
    }

    function detachNote(ctx, ref) {
        if (ctx.world) return;
        const sessions = ports.state.chats[ctx.owner];
        ports.unlinkChatMemoryNote(ref, sessions);
        for (const session of sessions) {
            const recall = session.lastMemoryRecall;
            if (session.continuityId === ctx.continuity.id && Array.isArray(recall?.notes))
                recall.notes = recall.notes.filter(note => note.id !== ref.id);
        }
    }

    async function persist(ctx, message) {
        const change = revision;
        if (!ctx.world) ctx.continuity.updatedAt = Date.now();
        try {
            if (ctx.world) await ports.saveWorldsState({ worldId: ctx.owner });
            else await ports.saveState();
            if (current(ctx) && message) ports.showToast(message, 'success');
        } catch (error) {
            ports.showToast('The memory change is still in this window. Saving failed. ' + error.message, 'error');
        }
        if (change === revision && current(ctx)) refresh();
    }

    function cardFor(ctx, item, valid) {
        const { ref, text } = item;
        const card = document.createElement('article');
        card.className = 'memory-card';
        const labels = [item.label];
        if (ref) {
            if (ref.status && ref.status !== 'active') labels.push(ref.status);
            if (ref.scope === 'relationship' && ref.personaId && ref.personaId !== ports.memorySessionPersonaId(ctx.session))
                labels.push('Other persona');
            if (Number.isInteger(ref.startIndex) && Number.isInteger(ref.endIndex))
                labels.push('Messages ' + (ref.startIndex + 1) + '–' + ref.endIndex);
            if (item.source) labels.push('From ' + item.source);
            if (item.recall) labels.push(item.recall.partial ? 'Part sent for last reply' : 'Sent for last reply');
        }
        if (item.match) labels.push(item.match);
        const label = document.createElement('small');
        label.textContent = labels.join(' · ');
        const content = document.createElement('div');
        content.className = 'epi-text';
        content.textContent = text;
        card.append(label, content);
        if (!ref) return card;

        const box = document.createElement('textarea');
        box.className = 'form-textarea epi-edit-box hidden';
        box.setAttribute('aria-label', 'Edit memory');
        box.value = text;
        box.rows = 4;
        box.maxLength = 12000;
        const actions = document.createElement('div');
        actions.className = 'memory-options';
        card.append(box, actions);
        const button = (name, cls, click) => {
            const control = document.createElement('button');
            control.type = 'button';
            control.className = 'tool-btn ' + cls;
            control.textContent = name;
            control.onclick = () => {
                if (!valid() || !store(ctx).includes(ref)) return;
                click();
            };
            actions.appendChild(control);
            return control;
        };
        const pin = button(ref.pinned ? 'Pinned' : 'Pin', 'epi-pin-btn', () => {
            ref.pinned = !ref.pinned;
            ref.updatedAt = Date.now();
            persist(ctx);
        });
        pin.setAttribute('aria-pressed', String(!!ref.pinned));
        pin.title = 'Give this memory priority during recall';
        const edit = button('Edit', 'epi-edit-btn', () => {
            if (box.classList.contains('hidden')) {
                card.classList.add('is-editing');
                box.classList.remove('hidden');
                content.classList.add('hidden');
                cancel.classList.remove('hidden');
                remove.classList.add('hidden');
                pin.disabled = true;
                edit.textContent = 'Save';
                box.focus();
                return;
            }
            const next = box.value.trim();
            if (!next) return ports.showToast('Enter some memory text.', 'error');
            if (next !== text) {
                detachNote(ctx, ref);
                ref.text = next;
                delete ref.embedding;
                delete ref.embeddingNamespace;
                ref.updatedAt = Date.now();
            }
            edit.disabled = true;
            persist(ctx, 'Memory updated');
        });
        const cancel = button('Cancel', 'epi-cancel-btn hidden', () => refresh());
        const remove = button('Delete', 'epi-del-btn tool-btn-danger', () => {
            const linked = sharedCount(ctx);
            const warning = linked > 1 ? 'This removes it from all ' + linked + ' linked chats.' : 'The transcript will stay intact.';
            ports.showConfirmModal('Delete this memory?', warning, () => {
                if (!valid()) return;
                const records = store(ctx);
                const index = records.indexOf(ref);
                if (index < 0) return;
                detachNote(ctx, ref);
                records.splice(index, 1);
                if (!ctx.world && ref.key && ref.status !== 'superseded') ports.restoreSupersededMemories(ctx.continuity);
                persist(ctx, 'Memory deleted');
            }, 'Delete memory');
        });
        return card;
    }

    async function renderVectorMemoryList(filterQuery = '', semanticSearch = false) {
        const ctx = active;
        if (!current(ctx)) return;
        const tab = ports.currentVectorTab;
        const turn = ++revision;
        const valid = () => turn === revision && tab === ports.currentVectorTab && current(ctx);
        const listing = el('vector-memory-list');
        const count = el('memory-result-count');
        updateScope(ctx);
        el('memory-pins').setAttribute('aria-pressed', String(pinnedOnly));
        const names = new Map((ports.state.chats[ctx.owner] || []).map(chat => [chat.id, chat.name]));
        const last = ctx.session.messages?.at(-1);
        const recall = ctx.session.lastMemoryRecall;
        const canInspect = !ctx.world && tab === 'episodic' && last?.role === 'assistant' && last.id &&
            recall?.messageId === last.id && recall.version === (last.currentVersion || 0) && Array.isArray(recall.notes);
        el('memory-recalled').classList.toggle('hidden', !canInspect);
        if (!canInspect) recalledOnly = false;
        el('memory-recalled').setAttribute('aria-pressed', String(recalledOnly));
        const recalled = new Map(canInspect ? recall.notes.filter(note => note?.id).map(note => [note.id, note]) : []);
        const items = tab === 'biography' ? background(ctx) : store(ctx)
            .filter(record => record?.text && (!pinnedOnly || record.pinned))
            .map(ref => ({ ref, text: String(ref.text), embedding: ref.embedding, embeddingNamespace: ref.embeddingNamespace,
                label: (ref.type || 'episode').replaceAll('_', ' '), source: names.get(ref.sourceSessionId) }))
            .filter(item => {
                const note = recalled.get(item.ref.id);
                if (note && note.fingerprint === ports.HordeVectorMemory.hashText(item.text)) item.recall = note;
                return !recalledOnly || !!item.recall;
            })
            .reverse();
        const phrase = filterQuery.toLocaleLowerCase();
        let method = phrase ? 'Text search' : '';
        let rows = items.filter(item => item.text.toLocaleLowerCase().includes(phrase));
        if (semanticSearch && phrase && items.length) {
            count.textContent = 'Looking for related memories…';
            listing.replaceChildren();
            const memory = ports.HordeVectorMemory;
            const namespace = memory.namespace();
            let vector;
            try {
                vector = await memory.getCachedEmbedding(filterQuery, ctx.world ? diagnostic =>
                    ports.recordWorldEmbeddingAttempt(ctx.config, ctx.session, 'inspectorSearch', diagnostic) : null);
            } catch { /* Local search remains available during a provider outage. */ }
            if (!valid()) return;
            if (vector && memory.namespace() === namespace) {
                const related = [];
                for (const item of items) {
                    if (item.text.toLocaleLowerCase().includes(phrase)) {
                        item.match = 'Text match';
                        continue;
                    }
                    const embedding = item.embedding && (!item.embeddingNamespace || item.embeddingNamespace === namespace)
                        ? item.embedding : memory.cache.get(namespace + '|' + memory.hashText(item.text));
                    if (!embedding || vector.length !== embedding.length) continue;
                    const score = ports.cosineSimilarity(vector, embedding);
                    if (score >= (ports.state.globalSettings.memoryThreshold ?? 0.35))
                        related.push({ ...item, score, match: 'Related · similarity ' + score.toFixed(2) });
                }
                rows.push(...related.sort((a, b) => b.score - a.score));
                method = 'Text and indexed memories';
            } else method = 'Related search unavailable · text only';
        }
        if (!valid()) return;
        count.textContent = [method, rows.length + (rows.length === 1 ? ' result' : ' results')].filter(Boolean).join(' · ');
        const fragment = document.createDocumentFragment();
        if (!rows.length) {
            const note = document.createElement('p');
            note.className = 'memory-empty';
            note.textContent = phrase ? 'No matches. Try a shorter phrase or clear the search.'
                : pinnedOnly ? 'No pinned memories. Turn off Pinned only to see everything.'
                : recalledOnly ? 'No unchanged saved notes matched the last reply’s prompt. The transcript and character background are separate.'
                : tab === 'biography' ? 'No background information for this scene.'
                : ctx.world || ctx.room ? 'No saved memories yet. Archive a batch after eight messages.'
                : 'No saved memories yet. Add a fact to remember, or archive a batch after eight messages.';
            fragment.appendChild(note);
        }
        for (const item of rows) fragment.appendChild(cardFor(ctx, item, valid));
        listing.replaceChildren(fragment);
        listing.scrollTop = 0;
    }

    return { setupVectorMemoryViewerEvents, updateVectorTabUI, renderVectorMemoryList };
}
const api = Object.freeze({ create });
root.HordeMemoryViewer = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
