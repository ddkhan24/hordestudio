/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
function chatHudId(value, fallback = 'meter') {
    const id = String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
    return id || fallback;
}

function normalizeChatHudConfig(raw) {
    const source = isPlainObject(raw) ? raw : {};
    const seen = new Set();
    const meters = (Array.isArray(source.meters) ? source.meters : []).slice(0, 8).map((rawMeter, index) => {
        const meter = isPlainObject(rawMeter) ? rawMeter : {};
        let id = (0, __hordeExtractPorts.chatHudId)(meter.id || meter.label, `meter_${index + 1}`);
        while (seen.has(id)) id = `${id}_${index + 1}`;
        seen.add(id);
        let min = Number.isFinite(Number(meter.min)) ? Number(meter.min) : 0;
        let max = Number.isFinite(Number(meter.max)) ? Number(meter.max) : 100;
        if (max <= min) max = min + 1;
        const initial = Math.max(min, Math.min(max, Number.isFinite(Number(meter.initial)) ? Number(meter.initial) : min));
        return { id, label: String(meter.label || `Meter ${index + 1}`).trim().slice(0, 60), min, max, initial,
            color: (0, __hordeExtractPorts.cssColor)(meter.color, '#E63946'), guidance: String(meter.guidance || '').trim().slice(0, 300) };
    });
    return {
        enabled: source.enabled === true,
        title: String(source.title || 'Status').trim().slice(0, 80) || 'Status',
        controller: ['manual', 'main', 'labs'].includes(source.controller) ? source.controller : 'manual',
        brief: String(source.brief || '').trim().slice(0, 1200),
        allowManual: source.allowManual !== false,
        meters
    };
}

function ensureChatHudState(character, session) {
    const config = (0, __hordeExtractPorts.normalizeChatHudConfig)(character?.chatHud);
    if (!session) return { config, state: null };
    const stored = isPlainObject(session.chatHudState) ? session.chatHudState : {};
    const previous = isPlainObject(stored.values) ? stored.values : {};
    session.chatHudState = {
        values: Object.fromEntries(config.meters.map(meter => [meter.id,
            Math.max(meter.min, Math.min(meter.max, Number.isFinite(Number(previous[meter.id])) ? Number(previous[meter.id]) : meter.initial))])),
        status: String(stored.status || '').slice(0, 280),
        updatedAt: Number(stored.updatedAt) || 0,
        source: ['manual', 'main', 'labs'].includes(stored.source) ? stored.source : 'manual'
    };
    return { config, state: session.chatHudState };
}

function applyChatHudUpdate(character, session, proposal, source) {
    const { config, state: hudState } = (0, __hordeExtractPorts.ensureChatHudState)(character, session);
    if (!hudState || !isPlainObject(proposal)) return false;
    let changed = false;
    const definitions = new Map(config.meters.map(meter => [meter.id, meter]));
    (Array.isArray(proposal.meters) ? proposal.meters : []).slice(0, 8).forEach(raw => {
        const definition = definitions.get(String(raw?.id || ''));
        if (!definition || !Number.isFinite(Number(raw.value))) return;
        const value = Math.max(definition.min, Math.min(definition.max, Number(raw.value)));
        if (hudState.values[definition.id] !== value) changed = true;
        hudState.values[definition.id] = value;
    });
    const status = String(proposal.status || '').trim().slice(0, 280);
    if (status && status !== hudState.status) { hudState.status = status; changed = true; }
    if (changed) { hudState.updatedAt = Date.now(); hudState.source = source; }
    return changed;
}

function extractChatHudDirective(text) {
    const source = String(text || '');
    let update = null;
    let cleaned = source.replace(/<horde_status>\s*([\s\S]*?)\s*<\/horde_status>/gi, (whole, payload) => {
        const parsed = (0, __hordeExtractPorts.safeParseJSONRepair)(payload);
        if (isPlainObject(parsed)) update = parsed;
        return '';
    }).replace(/\[\[HUD_UPDATE\]\]\s*([\s\S]*?)\s*\[\[\/HUD_UPDATE\]\]/gi, (whole, payload) => {
        const parsed = (0, __hordeExtractPorts.safeParseJSONRepair)(payload);
        if (isPlainObject(parsed)) update = parsed;
        return '';
    });
    // Quarantine incomplete or orphaned private protocol as well. It is safer
    // to lose a malformed footer than display engine JSON as character speech.
    cleaned = cleaned.replace(/<horde_status\b[^>]*>[\s\S]*$/i, '')
        .replace(/\[\[HUD_UPDATE\]\][\s\S]*$/i, '')
        .replace(/<\/?horde_status\b[^>]*>/gi, '')
        .replace(/\[\[\/?HUD_UPDATE\]\]/gi, '')
        .trim();
    return { text: cleaned, update };
}

function chatHudPrompt(character, session) {
    const { config, state: hudState } = (0, __hordeExtractPorts.ensureChatHudState)(character, session);
    if (!config.enabled || config.controller !== 'main' || !config.meters.length) return '';
    return `[OPTIONAL PRIVATE CHAT HUD — MANDATORY FOOTER]\nAfter the visible reply, output exactly one private footer: <horde_status>{"meters":[{"id":"exact_id","value":number,"evidence":"short exact excerpt from this exchange, required when changed"}],"status":"one short factual current-status sentence","statusEvidence":"short exact excerpt supporting the status"}</horde_status>. It is stripped before display. Preserve a value unless this exchange clearly changes it. Evidence must appear verbatim in the player message or your visible reply. Never invent off-screen facts or reveal hidden thoughts.\nStatus brief: ${config.brief || 'Summarize only the explicit current conversational situation.'}\nMeters: ${config.meters.map(meter => `${meter.label} [${meter.id}] ${meter.min}..${meter.max}, current ${hudState.values[meter.id]}${meter.guidance ? ` — ${meter.guidance}` : ''}`).join(' | ')}`;
}

function groundChatHudProposal(proposal, config, hudState, exchange) {
    if (!isPlainObject(proposal)) return {};
    const source = String(exchange || '').toLocaleLowerCase();
    const definitions = new Map(config.meters.map(meter => [meter.id, meter]));
    const meters = (Array.isArray(proposal.meters) ? proposal.meters : []).slice(0, 8).filter(raw => {
        const definition = definitions.get(String(raw?.id || ''));
        if (!definition || !Number.isFinite(Number(raw?.value))) return false;
        const value = Math.max(definition.min, Math.min(definition.max, Number(raw.value)));
        if (value === hudState.values[definition.id]) return true;
        const evidence = String(raw?.evidence || '').trim().toLocaleLowerCase();
        return !!evidence && source.includes(evidence);
    });
    const status = String(proposal.status || '').trim().slice(0, 280);
    const statusEvidence = String(proposal.statusEvidence || '').trim().toLocaleLowerCase();
    return {
        meters,
        status: status && statusEvidence && source.includes(statusEvidence) ? status : ''
    };
}

async function updateChatHudFromTurn(character, session, userText, replyText, embeddedUpdate = null) {
    const { config, state: hudState } = (0, __hordeExtractPorts.ensureChatHudState)(character, session);
    if (!config.enabled || !config.meters.length) return false;
    const exchange = `PLAYER: ${String(userText || '').slice(0, 1800)}\nREPLY: ${String(replyText || '').slice(0, 2600)}`;
    if (config.controller === 'main') {
        return (0, __hordeExtractPorts.applyChatHudUpdate)(character, session,
            (0, __hordeExtractPorts.groundChatHudProposal)(embeddedUpdate || {}, config, hudState, exchange), 'main');
    }
    if (config.controller !== 'labs' || !window.HordeLabs) return false;
    try {
        const result = await window.HordeLabs.propose('status_update', {
            text: exchange,
            message: exchange,
            brief: config.brief,
            meters: config.meters.map(meter => ({ ...meter, current: hudState.values[meter.id] }))
        }, { mode: 'chat', priority: 105 });
        return result?.accepted ? (0, __hordeExtractPorts.applyChatHudUpdate)(character, session, result.candidate, 'labs') : false;
    } catch (error) { return false; }
}

function renderChatHudEditor() {
    if (!(0, __hordeExtractPorts.state).editingChar) return;
    (0, __hordeExtractPorts.state).editingChar.chatHud = (0, __hordeExtractPorts.normalizeChatHudConfig)((0, __hordeExtractPorts.state).editingChar.chatHud);
    const config = (0, __hordeExtractPorts.state).editingChar.chatHud;
    document.getElementById('studio-chat-hud-enabled').checked = config.enabled;
    document.getElementById('studio-chat-hud-title').value = config.title;
    document.getElementById('studio-chat-hud-controller').value = config.controller;
    document.getElementById('studio-chat-hud-brief').value = config.brief;
    document.getElementById('studio-chat-hud-manual').checked = config.allowManual;
    document.getElementById('studio-chat-hud-settings').classList.toggle('chat-hud-settings-disabled', !config.enabled);
    const list = document.getElementById('studio-chat-hud-meter-list');
    list.innerHTML = config.meters.length ? config.meters.map((meter, index) => `
        <div class="chat-hud-meter-edit" data-index="${index}">
            <label>Name<input class="form-input" data-field="label" value="${(0, __hordeExtractPorts.escapeHTML)(meter.label)}"></label>
            <label>ID<input class="form-input" data-field="id" value="${(0, __hordeExtractPorts.escapeHTML)(meter.id)}"></label>
            <label>Min<input class="form-input" data-field="min" type="number" value="${meter.min}"></label>
            <label>Max<input class="form-input" data-field="max" type="number" value="${meter.max}"></label>
            <label>Start<input class="form-input" data-field="initial" type="number" value="${meter.initial}"></label>
            <label>Color<input data-field="color" type="color" value="${(0, __hordeExtractPorts.escapeHTML)(meter.color)}"></label>
            <button class="btn btn-ghost chat-hud-meter-remove" data-remove="${index}" type="button" title="Remove meter">✕</button>
            <label style="grid-column:1/-1">Update guidance<input class="form-input" data-field="guidance" value="${(0, __hordeExtractPorts.escapeHTML)(meter.guidance)}" placeholder="What causes this meter to change?"></label>
        </div>`).join('') : '<div class="labs-empty">No meters yet. Add one to build the sidebar.</div>';
    list.querySelectorAll('[data-field]').forEach(input => input.onchange = () => {
        const row = input.closest('[data-index]');
        const meter = (0, __hordeExtractPorts.state).editingChar.chatHud.meters[Number(row.dataset.index)];
        meter[input.dataset.field] = ['min', 'max', 'initial'].includes(input.dataset.field) ? Number(input.value) : input.value;
        (0, __hordeExtractPorts.state).editingChar.chatHud = (0, __hordeExtractPorts.normalizeChatHudConfig)((0, __hordeExtractPorts.state).editingChar.chatHud);
        (0, __hordeExtractPorts.renderChatHudEditor)();
    });
    list.querySelectorAll('[data-remove]').forEach(button => button.onclick = () => {
        (0, __hordeExtractPorts.state).editingChar.chatHud.meters.splice(Number(button.dataset.remove), 1); (0, __hordeExtractPorts.renderChatHudEditor)();
    });
}

function renderChatHud(character, session) {
    const aside = document.getElementById('chat-status-col');
    const toggle = document.getElementById('toggle-chat-hud-btn');
    const { config, state: hudState } = (0, __hordeExtractPorts.ensureChatHudState)(character, session);
    const visible = !!character && config.enabled && config.meters.length > 0;
    toggle.classList.toggle('hidden', !visible);
    aside.classList.toggle('hidden', !visible || session?.chatHudCollapsed === true);
    if (!visible) return;
    document.getElementById('chat-hud-title').textContent = config.title;
    document.getElementById('chat-hud-controller').textContent = ({ manual: 'Manual', main: 'Main model', labs: 'Labs' })[config.controller];
    const summary = document.getElementById('chat-hud-summary');
    summary.textContent = hudState.status;
    summary.classList.toggle('hidden', !hudState.status);
    document.getElementById('chat-hud-note').textContent = config.controller === 'labs'
        ? 'Local cognition proposes updates; validation and meter bounds remain deterministic.'
        : config.controller === 'main' ? 'The main chat model updates this private HUD after its reply.'
        : 'Values change only when you adjust them.';
    document.getElementById('chat-hud-meters').innerHTML = config.meters.map(meter => {
        const value = hudState.values[meter.id];
        const percent = Math.max(0, Math.min(100, (value - meter.min) / (meter.max - meter.min) * 100));
        return `<article class="chat-hud-meter" style="--hud-meter-color:${(0, __hordeExtractPorts.escapeHTML)(meter.color)};--hud-fill:${percent}%">
            <div class="chat-hud-meter-top"><span>${(0, __hordeExtractPorts.escapeHTML)(meter.label)}</span><span class="chat-hud-meter-value">${value} / ${meter.max}</span></div>
            <div class="chat-hud-track"><div class="chat-hud-fill"></div></div>
            ${config.allowManual ? `<div class="chat-hud-meter-controls"><button data-hud-adjust="${(0, __hordeExtractPorts.escapeHTML)(meter.id)}" data-delta="-1" type="button">−</button><button data-hud-adjust="${(0, __hordeExtractPorts.escapeHTML)(meter.id)}" data-delta="1" type="button">+</button></div>` : ''}
        </article>`;
    }).join('');
    aside.querySelectorAll('[data-hud-adjust]').forEach(button => button.onclick = async () => {
        const definition = config.meters.find(meter => meter.id === button.dataset.hudAdjust);
        if (!definition) return;
        const step = Math.max(1, Math.round((definition.max - definition.min) / 20));
        (0, __hordeExtractPorts.applyChatHudUpdate)(character, session, { meters: [{ id: definition.id, value: hudState.values[definition.id] + Number(button.dataset.delta) * step }] }, 'manual');
        await (0, __hordeExtractPorts.saveState)(); (0, __hordeExtractPorts.renderChatHud)(character, session);
    });
}
return { chatHudId, normalizeChatHudConfig, ensureChatHudState, applyChatHudUpdate, extractChatHudDirective, chatHudPrompt, groundChatHudProposal, updateChatHudFromTurn, renderChatHudEditor, renderChatHud };
}
(function (root, api) {
    root.HordeChatHud = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot, { create });
})(globalThis);
