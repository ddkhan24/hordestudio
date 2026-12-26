/* Living Worlds: lore-ui. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
async function ensureWorldLoreModules() {
    if (globalThis.HordeWorldLore && globalThis.HordeWorldLoreUI) return;
    if (!ports.worldLoreLoading) ports.worldLoreLoading = (async () => {
        for (const [name, file] of [['HordeWorldLore', 'world-lore.js'], ['HordeWorldLoreUI', 'world-lore-ui.js']]) {
            if (globalThis[name]) continue;
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = `assets/worlds/${file}?v=20261012-shared-door-id`;
                const timeout = setTimeout(() => { script.remove(); reject(new Error('World Lore could not load. Reload the page and try again.')); }, 15000);
                script.onload = () => { clearTimeout(timeout); globalThis[name] ? resolve() : reject(new Error('World Lore did not initialize. Reload the page and try again.')); };
                script.onerror = () => { clearTimeout(timeout); script.remove(); reject(new Error('World Lore files could not be loaded from the local server. Reload the page and try again.')); };
                document.head.appendChild(script);
            });
        }
    })().finally(() => { ports.worldLoreLoading = null; });
    return ports.worldLoreLoading;
}

function renderWorldStructureStatus() {
    const world = ports.state.editingWorld;
    const saved = world && ports.state.worlds.find(candidate => candidate.id === world.id);
    // A previously saved generated index can be missing from an older editor
    // draft. Report the saved index as present until the user explicitly resets it.
    const statusWorld = world && !world.worldStructure && saved?.worldStructure
        ? { ...world, worldStructure: saved.worldStructure } : world;
    const status = statusWorld && globalThis.HordeWorldLore?.structureStatus(statusWorld);
    document.querySelectorAll('[data-world-structure-status]').forEach(el => {
        el.textContent = status?.message || 'Create your world records first.';
    });
    const hasStructure = !!(world?.worldStructure || saved?.worldStructure);
    document.querySelectorAll('[data-clear-world-structure]').forEach(button => {
        button.hidden = !hasStructure;
        button.disabled = !!ports.worldLoreGeneration;
    });
}

async function clearGeneratedWorldStructure() {
    const world = ports.state.editingWorld;
    if (!world) return;
    const saved = ports.state.worlds.find(candidate => candidate.id === world.id);
    if (!world.worldStructure && !saved?.worldStructure) return;
    const nodeCount = world.worldStructure?.nodes?.length || saved?.worldStructure?.nodes?.length || 0;
    ++ports.worldStructureSyncRevision; // Cancel an in-flight automatic refresh.
    delete world.worldStructure;
    delete world.worldStructureVersion;
    if (saved) { delete saved.worldStructure; delete saved.worldStructureVersion; }
    await (0, ports.saveState)();
    renderWorldStructureStatus();
    (0, ports.showToast)('Generated place index removed. Existing world data and lore were kept.', 'success');
}

function worldLoreModelTimeoutMs(model = worldLoreModel()) {
    // Respect the user's local-model deadline because cold starts can dominate
    // generation time. Larger hosted models also get a longer first-response
    // window; the app retries one timeout before surfacing an error.
    if ((0, ports.isLocalProvider)()) return (0, ports.localGenerationIdleTimeoutMs)();
    const parameterCount = Number(String(model || '').match(/(?:^|[^0-9])(\d{1,3})\s*b(?:[^a-z]|$)/i)?.[1]) || 0;
    return parameterCount >= 30 ? 300000 : 180000;
}

function worldLoreModel(world = ports.state.editingWorld) {
    const settings = world?.loreGeneration || { mode: 'none' };
    if (settings.mode === 'none') return '';
    const model = settings.mode === 'custom' ? settings.model : (document.getElementById('w-studio-model') ? document.getElementById('w-studio-model').value.trim() : world.model) || ports.state.globalSettings.defaultModel;
    if (!model) throw new Error('Choose a model for World Lore first.');
    return model;
}

function renderWorldLoreModelControls() {
    const world = ports.state.editingWorld;
    if (!world) return;
    const savedSettings = world.loreGeneration || {};
    const settings = { ...savedSettings, mode: ['none', 'world', 'custom'].includes(savedSettings.mode) ? savedSettings.mode : 'none' };
    document.querySelectorAll('[data-world-structure-mode-label]').forEach(label => {
        const modeLabel = settings.mode === 'custom' ? `AI: ${settings.model || 'choose model'}` : settings.mode === 'world' ? 'AI: world model' : 'Without AI';
        label.textContent = `${modeLabel} · options & status`;
    });
    document.querySelectorAll('[data-world-lore-model-controls]').forEach((host, index) => {
        host.replaceChildren();
        const label = document.createElement('label'); label.textContent = 'Structure generation';
        const mode = document.createElement('select'); mode.className = 'form-select'; mode.setAttribute('aria-label', 'Structure generation');
        for (const [value, text] of [['none', 'Without AI · existing data only'], ['world', 'Use world model'], ['custom', 'Choose another model']]) { const o = document.createElement('option'); o.value = value; o.textContent = text; mode.append(o); }
        mode.value = settings.mode; mode.disabled = !!ports.worldLoreGeneration;
        mode.onchange = () => { world.loreGeneration = { ...settings, mode: mode.value }; renderWorldLoreModelControls(); }; label.append(mode); host.append(label);
        if (settings.mode === 'custom') {
            const input = document.createElement('input'); input.className = 'form-input'; input.placeholder = 'Choose a provider model…'; input.setAttribute('aria-label', 'World Lore model'); input.value = settings.model || ''; input.disabled = !!ports.worldLoreGeneration;
            const list = document.createElement('datalist'); list.id = `world-lore-models-${index}`; input.setAttribute('list', list.id);
            input.onchange = () => { world.loreGeneration = { ...settings, model: input.value.trim() }; renderWorldLoreModelControls(); };
            const refresh = document.createElement('button'); refresh.type = 'button'; refresh.className = 'btn btn-ghost'; refresh.textContent = 'Load available models';
            refresh.onclick = async () => { refresh.disabled = true; try { const models = await (0, ports.getOpenRouterModels)(); list.replaceChildren(); models.forEach(model => { const o = document.createElement('option'); o.value = model.id; o.textContent = model.name || model.id; list.append(o); }); refresh.textContent = `${models.length} models available`; } catch (e) { refresh.textContent = 'Retry loading models'; (0, ports.showToast)(e.message, 'error'); } finally { refresh.disabled = false; } };
            host.append(input, list, refresh);
        }
        const hint = document.createElement('p'); hint.className = 'form-hint'; hint.textContent = settings.mode === 'none'
            ? 'Builds the place index from existing locations, connections, access rules and door states.'
            : 'AI checks existing places, people and factions for explicit entry, door and place-knowledge rules. Suggestions need your review; places and lore are never invented or overwritten. Provider usage may incur costs.'; host.append(hint);
        if (ports.worldLoreGeneration) { const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'btn btn-ghost'; cancel.textContent = 'Stop after current batch'; cancel.onclick = () => { ports.worldLoreGeneration.cancelled = true; cancel.disabled = true; }; host.append(cancel); }
    });
}

async function generateWorldStructure() {
    const world = ports.state.editingWorld;
    if (!world) return;
    const buttons = [...document.querySelectorAll('[data-generate-world-structure]')];
    if (ports.worldLoreGeneration || buttons.some(b => b.disabled)) return;
    let model;
    try { model = worldLoreModel(world); if (model && !(0, ports.hasApiCredentials)()) throw new Error('Configure model credentials in Settings first.'); } catch (e) { (0, ports.showToast)(e.message, 'error'); return; }
    const job = ports.worldLoreGeneration = { cancelled: false }; renderWorldLoreModelControls();
    buttons.forEach(b => { b.disabled = true; b.textContent = 'Generating World Structure…'; });
    try {
        await ensureWorldLoreModules();
        // Let both buttons paint their busy state before indexing larger worlds.
        await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
        // Build an additive index directly from the draft. Do not run general
        // normalization here: it can truncate existing prose or repair fields
        // unrelated to this action. Existing lore and explicit rules win.
        (0, ports.ensureWorldDoorIds)(world);
        const structure = globalThis.HordeWorldLore.generate(world);
        let proposalCount = 0, rejectedCount = 0;
        if (model) {
            const rows = globalThis.HordeWorldLore.records(world).filter(r => ['location', 'region'].includes(r.kind));
            const catalogSize = JSON.stringify(rows.map(r => ({ kind: r.kind, id: r.id, name: r.name }))).length;
            const batches = []; let batch = [], size = catalogSize;
            for (const row of rows) {
                const bytes = JSON.stringify({ kind: row.kind, id: row.id, data: row.data }).length + 2;
                if (bytes + catalogSize > 64000) throw new Error(`Entry ${row.name} exceeds the AI context limit. Shorten it or assign its rules manually.`);
                if (batch.length && (batch.length >= 12 || size + bytes > 64000)) { batches.push(batch); batch = []; size = catalogSize; }
                batch.push(row); size += bytes;
            }
            if (batch.length) batches.push(batch);
            for (let index = 0; index < batches.length && !job.cancelled; index++) {
                if (ports.state.editingWorld !== world) { job.cancelled = true; break; }
                buttons.forEach(b => { b.textContent = `Reading world · batch ${index + 1}/${batches.length}…`; });
                const result = await suggestWorldLoreBatch(world, batches[index], model);
                proposalCount += result.added; rejectedCount += result.errors.length;
            }
        }
        if (ports.state.editingWorld !== world) return;
        renderWorldLore();
        renderWorldStructureStatus();
        document.querySelectorAll('[data-world-structure-status]').forEach(el => {
            el.textContent += ` Existing lore preserved.${model ? ` ${proposalCount} AI proposals ready for review; ${rejectedCount} invalid suggestions skipped.${job.cancelled ? ' Stopped early.' : ''}` : ''} Use Save World to keep the additions; World Health Check reviews gaps and conflicts.`;
        });
        (0, ports.showToast)(`World structure generated: ${structure.nodes.length} records, ${structure.edges.length} relationships.`, 'success');
    } catch (error) { if (ports.state.editingWorld === world) renderWorldLore(); (0, ports.showToast)(`${error.message || 'Generation failed.'} Existing structure and completed proposals remain in the draft.`, 'error'); }
    finally { ports.worldLoreGeneration = null; renderWorldLoreModelControls(); buttons.forEach(b => { b.disabled = false; b.textContent = 'Generate World Structure'; }); }
}

async function suggestWorldLore(row) {
    await ensureWorldLoreModules();
    const world = ports.state.editingWorld;
    if (!world || !(0, ports.hasApiCredentials)()) throw new Error('Configure model credentials in Settings first.');
    const model = worldLoreModel(world);
    if (!model) throw new Error('Choose Use world model or another model in Structure generation to request AI suggestions.');
    return suggestWorldLoreBatch(world, [row], model);
}

async function suggestWorldLoreBatch(world, rows, model) {
    const source = JSON.stringify(rows.map(row => ({ kind: row.kind, id: row.id, data: row.data })));
    const catalog = globalThis.HordeWorldLore.records(world).filter(r => ['location', 'region'].includes(r.kind)).map(r => ({ kind: r.kind, id: r.id, name: r.name }));
    const people = globalThis.HordeWorldLore.records(world).filter(r => r.kind === 'npc' && r.data.type !== 'item').map(r => ({
        id: r.id, name: r.name, description: r.data.description || '', persona: r.data.persona || '',
        factionId: r.data.factionId || '', factionIds: Array.isArray(r.data.factionIds) ? r.data.factionIds : []
    }));
    const factions = globalThis.HordeWorldLore.records(world).filter(r => r.kind === 'faction').map(r => ({
        id: r.id, name: r.name, description: r.data.description || ''
    }));
    if (source.length + JSON.stringify(catalog).length + JSON.stringify(people).length + JSON.stringify(factions).length > 65000) throw new Error('This world exceeds the proposal context limit. Generate without AI or shorten authored descriptions.');
    const request = {
        url: (0, ports.apiBase)() + '/chat/completions',
        init: { method: 'POST', headers: { 'Content-Type': 'application/json', ...(0, ports.authHeaders)() } },
        body: { model, max_tokens: 6000,
            messages: [{ role: 'system', content: 'You are checking an existing place map. Return JSON only: {"proposals":[]}. Propose only explicit denials of entry, explicit knowledge or ignorance of a place for an existing person or faction, or a locked state for an existing mapped door. Default access is allowed for everyone; place knowledge is separate from access and must never be inferred from access, school rules, tone, secrecy, or a mere description of a place. A knowledge proposal needs exact source text saying a named person or faction knows or does not know that place or area. Never invent places, paths, people, factions, keys or objects, and never alter descriptions. Use exact IDs from the supplied catalog. A proposal has kind:"location" or "region", targetId, field:"access" or "placeAwareness" or "exits", value, reason, evidence:{kind,id,field,quote}. Quote an exact excerpt from the selected place, person or faction; evidence.field must name a real quoted text field such as description or persona. access must preserve the complete existing access object and only add an explicitly denied person as npcs[id]="deny"; use default:"open" when no access rule exists. placeAwareness must preserve every existing rule and only add explicit npcs[id] or factions[id] values "know" or "unknown". For an area rule, includeChildren may be true only when the source expressly applies to the whole area and its places. exits must be the complete existing exits array with only lockState changed; preserve route order, destination, time and mode. Only mark a door locked when exact source text explicitly calls that mapped door locked. Do not use requiredItem or keys. Omit uncertain suggestions. Every proposal is reviewed before it becomes canon.' },
                { role: 'user', content: JSON.stringify({ selected: JSON.parse(source), catalog, people, factions }) }] }
    };
    let response, data;
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            ({ response, data } = await HordeWorldModelClient.json({ ...request, timeoutMs: worldLoreModelTimeoutMs(model) }));
            break;
        } catch (error) {
            if (attempt === 0 && error?.code === 'WORLD_MODEL_TIMEOUT') {
                (0, ports.showToast)('The model is taking longer than usual. Retrying this World Lore batch once…', 'info');
                continue;
            }
            throw error;
        }
    }
    if (!response.ok) throw new Error(data?.error?.message || response.statusText);
    const parsed = (0, ports.extractJSON)(data?.choices?.[0]?.message?.content || '');
    if (!Array.isArray(parsed?.proposals)) throw new Error('Model returned no valid proposals array. Try another model.');
    const snapshots = JSON.parse(source);
    const proposals = parsed.proposals.filter(p => {
        const before = snapshots.find(row => p.kind === row.kind && p.targetId === row.id);
        const now = globalThis.HordeWorldLore.get(world, p.kind, p.targetId);
        return before && now && JSON.stringify(before.data[p.field]) === JSON.stringify(now.data[p.field]);
    });
    const result = globalThis.HordeWorldLore.stageProposals(world, proposals);
    result.errors.push(...parsed.proposals.filter(p => !proposals.includes(p)).map(() => 'Target changed during generation or was outside this batch.'));
    return result;
}

async function testWorldLoreModel(button, status) {
    const world = ports.state.editingWorld;
    if (!world || !button || !status) return;
    let model;
    try { model = worldLoreModel(world); }
    catch (error) { status.textContent = error.message; return; }
    if (!model) { status.textContent = 'World Lore is set to generate without AI. Choose an AI model in World Lore to test it.'; return; }
    if (!(0, ports.hasApiCredentials)()) { status.textContent = 'Set up provider credentials before testing this model.'; return; }
    button.disabled = true; status.textContent = `Checking ${model} against the active provider and sending a small JSON test…`;
    try {
        const catalog = await (0, ports.getOpenRouterModels)();
        const listed = catalog.some(entry => entry.id === model);
        const started = performance.now();
        const { response, data } = await HordeWorldModelClient.json({
            url: (0, ports.apiBase)() + '/chat/completions', timeoutMs: 30000,
            init: { method: 'POST', headers: { 'Content-Type': 'application/json', ...(0, ports.authHeaders)() } },
            body: { model, max_tokens: 64, temperature: 0, response_format: { type: 'json_object' },
                messages: [{ role: 'system', content: 'Return one valid JSON object only, with the boolean property ok set to true.' },
                    { role: 'user', content: 'This is a connectivity test. Do not analyze world data.' }] }
        });
        if (!response.ok) throw new Error(data?.error?.message || `Provider returned HTTP ${response.status}.`);
        const result = (0, ports.extractJSON)(data?.choices?.[0]?.message?.content || '');
        if (result?.ok !== true) throw new Error('The model responded, but did not return the expected JSON test result.');
        const elapsed = Math.round(performance.now() - started);
        status.textContent = `${listed ? 'Listed by the active provider' : 'Not listed in the active provider catalog, but it responded'} · valid JSON reply from ${model} in ${elapsed} ms.`;
        status.className = 'form-hint world-lore-model-check is-success';
    } catch (error) {
        status.textContent = `Model test failed: ${error.message || 'Unknown provider error.'}`;
        status.className = 'form-hint world-lore-model-check is-error';
    } finally { button.disabled = false; }
}

function wireWorldLoreModelCheck(container) {
    const button = container.querySelector('#test-world-lore-model-btn');
    const status = container.querySelector('#test-world-lore-model-status');
    if (button && status) button.onclick = () => testWorldLoreModel(button, status);
}

async function openWorldLoreDebug() {
    try { await ensureWorldLoreModules(); } catch (error) { (0, ports.showToast)(error.message, 'error'); return; }
    const world = ports.state.worlds.find(w => w.id === ports.state.activeWorldId);
    if (!world) return;
    const session = (0, ports.getCurrentWorldSession)();
    globalThis.HordeWorldLoreUI.debug((0, ports.worldForSession)(world, session), { session, lastContext: ports.worldLoreContextSnapshots.get(session?.id) });
}

function renderWorldLore() {
    renderWorldStructureStatus();
    renderWorldLoreModelControls();
    const browser = document.getElementById('w-lore-browser');
    if (browser && ports.state.editingWorld && globalThis.HordeWorldLoreUI) {
        globalThis.HordeWorldLoreUI.mount(browser, ports.state.editingWorld, { suggest: suggestWorldLore, onChange: renderWorldStructureStatus });
    }
    const container = document.getElementById('w-lore-list');
    if (!container) return;
    container.innerHTML = '';
    
    const entries = ports.state.editingWorld.lorebook || [];
    entries.forEach((entry, idx) => {
        const div = document.createElement('div');
        div.className = 'studio-card';
        div.style.padding = '12px';
        div.style.marginBottom = '12px';
        
        div.innerHTML = `
            <div style="display:flex; gap:8px; margin-bottom:8px;">
                <input type="text" class="form-input lore-key" style="flex:1" value="${(0, ports.escapeHTML)(entry.keyword)}" placeholder="Keywords...">
                <button class="tool-btn del-lore">✕</button>
            </div>
            <textarea class="form-textarea lore-text" rows="3" placeholder="Lore details...">${(0, ports.escapeHTML)(entry.text)}</textarea>
        `;

        div.querySelector('.lore-key').oninput = (e) => entry.keyword = e.target.value;
        div.querySelector('.lore-text').oninput = (e) => entry.text = e.target.value;
        div.querySelector('.del-lore').onclick = () => {
            ports.state.editingWorld.lorebook.splice(idx, 1);
            renderWorldLore();
        };

        container.appendChild(div);
    });
}
return {
    ensureWorldLoreModules,
    renderWorldStructureStatus,
    clearGeneratedWorldStructure,
    worldLoreModelTimeoutMs,
    worldLoreModel,
    renderWorldLoreModelControls,
    generateWorldStructure,
    suggestWorldLore,
    suggestWorldLoreBatch,
    testWorldLoreModel,
    wireWorldLoreModelCheck,
    openWorldLoreDebug,
    renderWorldLore
};
}
const api = Object.freeze({ create });
root.HordeWorldEditorLoreUi = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
