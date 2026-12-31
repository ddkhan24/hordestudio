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
        ...(isPlainObject(stored.evidence) ? { evidence: Object.fromEntries(config.meters
            .filter(meter => typeof stored.evidence[meter.id] === 'string')
            .map(meter => [meter.id, stored.evidence[meter.id].slice(0, 180)])) } : {}),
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
        if (!definition || raw.value == null || typeof raw.value === 'boolean' || !String(raw.value).trim() || !Number.isFinite(Number(raw.value))) return;
        const value = Math.max(definition.min, Math.min(definition.max, Number(raw.value)));
        if (hudState.values[definition.id] !== value) {
            changed = true;
            if (source === 'main' && raw.evidence) {
                hudState.evidence ||= {};
                hudState.evidence[definition.id] = String(raw.evidence).trim().slice(0, 180);
            } else if (hudState.evidence) delete hudState.evidence[definition.id];
        }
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
        if (!definition || raw.value == null || typeof raw.value === 'boolean' || !String(raw.value).trim() || !Number.isFinite(Number(raw.value))) return false;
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
    document.getElementById('studio-chat-hud-settings').classList.toggle('hidden', !config.enabled);
    document.getElementById('studio-add-chat-meter').disabled = config.meters.length >= 8;
    const list = document.getElementById('studio-chat-hud-meter-list');
    list.innerHTML = config.meters.length ? config.meters.map((meter, index) => `
        <div class="chat-hud-meter-edit" data-index="${index}">
            <label>Name<input class="form-input" data-field="label" value="${(0, __hordeExtractPorts.escapeHTML)(meter.label)}"></label>
            <label>ID<input class="form-input" data-field="id" value="${(0, __hordeExtractPorts.escapeHTML)(meter.id)}"></label>
            <label>Min<input class="form-input" data-field="min" type="number" step="any" value="${meter.min}"></label>
            <label>Max<input class="form-input" data-field="max" type="number" step="any" value="${meter.max}"></label>
            <label>Start<input class="form-input" data-field="initial" type="number" step="any" value="${meter.initial}"></label>
            <label>Color<input data-field="color" type="color" value="${(0, __hordeExtractPorts.escapeHTML)(meter.color)}"></label>
            <button class="btn btn-ghost chat-hud-meter-remove" data-remove="${index}" type="button" aria-label="Remove ${(0, __hordeExtractPorts.escapeHTML)(meter.label)}" title="Remove meter">✕</button>
            <label style="grid-column:1/-1">Update guidance<input class="form-input" data-field="guidance" value="${(0, __hordeExtractPorts.escapeHTML)(meter.guidance)}" placeholder="What causes this meter to change?"></label>
        </div>`).join('') : '<div class="labs-empty">Use a starting set or add a custom meter.</div>';
    // Update in place so a blur never replaces the next input under the pointer.
    list.querySelectorAll('[data-field]').forEach(input => input.onchange = () => {
        const row = input.closest('[data-index]');
        const index = Number(row.dataset.index);
        const meter = config.meters[index];
        const field = input.dataset.field;
        if (input.type !== 'number' || Number.isFinite(input.valueAsNumber)) {
            meter[field] = input.type === 'number' ? input.valueAsNumber : input.value;
        }
        const normalized = normalizeChatHudConfig(config);
        config.meters = normalized.meters;
        list.querySelectorAll('[data-field]').forEach(control => {
            const updated = config.meters[Number(control.closest('[data-index]').dataset.index)];
            if (control.value !== String(updated[control.dataset.field])) control.value = updated[control.dataset.field];
        });
        row.querySelector('[data-remove]').setAttribute('aria-label', 'Remove ' + config.meters[index].label);
    });
    list.querySelectorAll('[data-remove]').forEach(button => button.onclick = () => {
        (0, __hordeExtractPorts.state).editingChar.chatHud.meters.splice(Number(button.dataset.remove), 1); (0, __hordeExtractPorts.renderChatHudEditor)();
    });
}

function renderChatHud(character, session) {
    const aside = document.getElementById('chat-status-col');
    const toggle = document.getElementById('toggle-chat-hud-btn');
    const { config, state: hudState } = (0, __hordeExtractPorts.ensureChatHudState)(character, session);
    const visible = !!character && !!session && config.enabled && config.meters.length > 0;
    toggle.classList.toggle('hidden', !character || !session);
    toggle.textContent = 'Meters';
    toggle.title = visible ? 'Show or hide chat meters' : 'Set up meters for this character';
    toggle.dataset.setup = String(!visible);
    const compact = window.matchMedia('(max-width: 1050px)').matches;
    const collapsed = compact ? aside.dataset.session !== session?.id : session?.chatHudCollapsed === true;
    const expanded = visible && !collapsed;
    const transcript = document.querySelector('#chat-view .chat-wrap');
    if (transcript) transcript.inert = compact && expanded;
    aside.classList.toggle('hidden', !expanded);
    toggle.setAttribute('aria-expanded', String(expanded));
    if (!expanded) return;
    document.getElementById('chat-hud-title').textContent = config.title;
    document.getElementById('chat-hud-controller').textContent = ({ manual: 'Manual', main: 'Main model', labs: 'Labs' })[config.controller];
    const summary = document.getElementById('chat-hud-summary');
    summary.textContent = hudState.status;
    summary.classList.toggle('hidden', !hudState.status);
    document.getElementById('chat-hud-note').textContent = config.controller === 'labs'
        ? 'A compatible Labs model can update these values after a reply.'
        : config.controller === 'main' ? 'Your chat model can update these values using evidence from the conversation.'
        : 'Only your adjustments change these values.';
    document.getElementById('chat-hud-meters').innerHTML = config.meters.map(meter => {
        const value = hudState.values[meter.id];
        const percent = Math.max(0, Math.min(100, (value - meter.min) / (meter.max - meter.min) * 100));
        const name = __hordeExtractPorts.escapeHTML(meter.label);
        const step = Math.min(meter.max - meter.min, Math.max(1, Math.round((meter.max - meter.min) / 20)));
        const previous = session.messages?.at(-1);
        const before = previous?.hudBefore?.values?.[meter.id];
        const delta = previous?.hudAfter?.values?.[meter.id] === value && Number.isFinite(before) ? value - before : 0;
        const evidence = delta && previous.hudAfter.source === 'main' ? previous.hudAfter.evidence?.[meter.id] : '';
        return `<article class="chat-hud-meter" style="--hud-meter-color:${(0, __hordeExtractPorts.escapeHTML)(meter.color)};--hud-fill:${percent}%">
            <div class="chat-hud-meter-top"><span>${name}</span><span class="chat-hud-meter-value">${value} / ${meter.max}</span></div>
            <div class="chat-hud-track" role="meter" aria-label="${name}" aria-valuenow="${value}" aria-valuemin="${meter.min}" aria-valuemax="${meter.max}"><div class="chat-hud-fill"></div></div>
            <div class="chat-hud-range"><span>${meter.min} to ${meter.max}</span>${delta ? `<span>Last reply ${delta > 0 ? '+' : ''}${Number(delta.toFixed(3))}</span>` : ''}</div>
            ${evidence ? `<details class="chat-hud-evidence"><summary>Why it changed</summary>“${__hordeExtractPorts.escapeHTML(evidence)}”</details>` : ''}
            ${meter.guidance ? `<details><summary>When it changes</summary>${__hordeExtractPorts.escapeHTML(meter.guidance)}</details>` : ''}
            ${config.allowManual ? `<div class="chat-hud-meter-controls">${[-1, 1].map(direction => `<button data-hud-adjust="${meter.id}" data-delta="${direction}" type="button" aria-label="${direction < 0 ? 'Decrease' : 'Increase'} ${name} by ${step}" ${(direction < 0 ? value <= meter.min : value >= meter.max) ? 'disabled' : ''}>${direction < 0 ? '−' : '+'}${step}</button>`).join('')}</div>` : ''}
        </article>`;
    }).join('');
    aside.querySelectorAll('[data-hud-adjust]').forEach(button => button.onclick = async () => {
        const definition = config.meters.find(meter => meter.id === button.dataset.hudAdjust);
        if (!definition) return;
        if (__hordeExtractPorts.chatTurnInProgress || __hordeExtractPorts.generationController)
            return __hordeExtractPorts.showToast('Wait for this reply to finish before adjusting meters.', 'info');
        const step = Math.min(definition.max - definition.min, Math.max(1, Math.round((definition.max - definition.min) / 20)));
        (0, __hordeExtractPorts.applyChatHudUpdate)(character, session, { meters: [{ id: definition.id, value: hudState.values[definition.id] + Number(button.dataset.delta) * step }] }, 'manual');
        const scroll = aside.scrollTop;
        const open = [...aside.querySelectorAll('details')].map(detail => detail.open);
        renderChatHud(character, session);
        aside.querySelectorAll('details').forEach((detail, i) => detail.open = open[i]);
        const controls = [...aside.querySelectorAll('[data-hud-adjust]')].filter(control =>
            control.dataset.hudAdjust === definition.id && !control.disabled);
        (controls.find(control => control.dataset.delta === button.dataset.delta) || controls[0])?.focus({ preventScroll: true });
        aside.scrollTop = scroll;
        await __hordeExtractPorts.saveState();
    });
}
return { chatHudId, normalizeChatHudConfig, ensureChatHudState, applyChatHudUpdate, extractChatHudDirective, chatHudPrompt, groundChatHudProposal, updateChatHudFromTurn, renderChatHudEditor, renderChatHud };
}
(function (root, api) {
    root.HordeChatHud = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot, { create });
})(globalThis);
