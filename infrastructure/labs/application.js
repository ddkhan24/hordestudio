/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___) {
function create(__hordeExtractPorts___) {
function recordLabsDiagnostic(record) {
    if (!record || typeof record !== 'object') return;
    (0, __hordeExtractPorts___.state).labsDiagnostics = [...((0, __hordeExtractPorts___.state).labsDiagnostics || []), record].slice(-100);
    // The ledger deliberately lives outside story state and shared exports.
    (0, __hordeExtractPorts___.HordeDB).set('labsDiagnostics', (0, __hordeExtractPorts___.state).labsDiagnostics).catch(() => {});
    window.HordeLabsUI?.renderDiagnostics?.();
}

function setupHordeLabs() {
    if (!window.HordeLabs || !window.HordeLabsUI) return;
    (0, __hordeExtractPorts___.state).globalSettings.labs = window.HordeLabs.normalizeConfig((0, __hordeExtractPorts___.state).globalSettings.labs);
    window.HordeLabs.configure((0, __hordeExtractPorts___.state).globalSettings.labs, { onDiagnostic: (0, __hordeExtractPorts___.recordLabsDiagnostic) });
    window.HordeLabsUI.mount({
        getConfig: () => (0, __hordeExtractPorts___.state).globalSettings.labs,
        getDiagnostics: () => (0, __hordeExtractPorts___.state).labsDiagnostics || [],
        clearDiagnostics: async () => {
            (0, __hordeExtractPorts___.state).labsDiagnostics = [];
            await (0, __hordeExtractPorts___.HordeDB).set('labsDiagnostics', []);
        },
        setConfig: async next => {
            (0, __hordeExtractPorts___.state).globalSettings.labs = window.HordeLabs.normalizeConfig(next);
            window.HordeLabs.configure((0, __hordeExtractPorts___.state).globalSettings.labs, { onDiagnostic: (0, __hordeExtractPorts___.recordLabsDiagnostic) });
            await (0, __hordeExtractPorts___.saveState)();
            (0, __hordeExtractPorts___.showToast)((0, __hordeExtractPorts___.state).globalSettings.labs.enabled
                ? next.runtime === 'tinybrain3' ? 'TinyBrain 3 settings saved.' : 'Horde Labs saved. Start in Shadow to calibrate your local model.'
                : 'Horde Labs is off. Normal engine behavior is unchanged.', 'success');
        },
        toast: (0, __hordeExtractPorts___.showToast),
        navigate: destination => {
            if (destination === 'labs') return window.HordeLabsUI?.open?.();
            const modalButtons = {
                personas: 'personas-modal-btn',
                customize: 'customize-modal-btn',
                settings: 'global-settings-btn'
            };
            if (modalButtons[destination]) {
                document.getElementById(modalButtons[destination])?.click();
                return;
            }
            const view = { chat: 'library', humans: 'companions', worlds: 'worlds', pip: 'pip' }[destination];
            if (view) (0, __hordeExtractPorts___.switchView)(view);
        }
    });
    document.getElementById('labs-modal-btn').onclick = () => window.HordeLabsUI.open();
    window.HordeManualNavigate = () => (0, __hordeExtractPorts___.switchView)('manual');
    window.HordeManual?.mount();
    window.HordePip?.mount({
        getConfig: () => (0, __hordeExtractPorts___.state).globalSettings.pip,
        setConfig: async config => { const previous = (0, __hordeExtractPorts___.state).globalSettings.pip; (0, __hordeExtractPorts___.state).globalSettings.pip = config; try { await (0, __hordeExtractPorts___.persistGlobalSettingsOnly)(); } catch (error) { (0, __hordeExtractPorts___.state).globalSettings.pip = previous; throw error; } },
        navigate: () => (0, __hordeExtractPorts___.switchView)('pip'),
        connections: () => { document.getElementById('global-settings-btn').click(); document.querySelector('[data-settings-target="accounts"]')?.click(); },
        models: async (provider, force) => (0, __hordeExtractPorts___.rankCompanionTextModels)(await (0, __hordeExtractPorts___.getCompanionOutputModels)('text', force, provider)),
        embeddingSettings: () => { (0, __hordeExtractPorts___.showGlobalSettings)(); (0, __hordeExtractPorts___.activateSettingsSection)('memory'); },
        embeddingIdentity: () => (0, __hordeExtractPorts___.hasEmbeddingCredentials)() && String((0, __hordeExtractPorts___.state).globalSettings.embeddingModel || '').trim()
            ? (0, __hordeExtractPorts___.embeddingApiBase)() + '|' + (0, __hordeExtractPorts___.state).globalSettings.embeddingModel.trim() : '',
        loadIndex: () => (0, __hordeExtractPorts___.HordeDB).get('pipKnowledgeEmbeddings'),
        saveIndex: index => (0, __hordeExtractPorts___.HordeDB).set('pipKnowledgeEmbeddings', index),
        embed: async (input, signal) => {
            if (!(0, __hordeExtractPorts___.hasEmbeddingCredentials)() || !(0, __hordeExtractPorts___.state).globalSettings.embeddingModel) throw new Error('Configure an embedding model in Settings → Memory.');
            const controller = new AbortController();
            const forward = () => controller.abort();
            if (signal.aborted) forward(); else signal.addEventListener('abort', forward, { once: true });
            const timeout = setTimeout(() => controller.abort(), 30000);
            try {
                const response = await fetch((0, __hordeExtractPorts___.embeddingApiBase)() + '/embeddings', {
                    method: 'POST', signal: controller.signal,
                    headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts___.embeddingAuthHeaders)() },
                    body: JSON.stringify({ model: (0, __hordeExtractPorts___.state).globalSettings.embeddingModel, input })
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok || data.error) throw new Error(data.error?.message || `Embedding request failed (${response.status})`);
                if (!Array.isArray(data.data) || data.data.length !== input.length) throw new Error('Embedding provider returned an incomplete batch.');
                const ordered = data.data.map((item, position) => ({ ...item, index: item.index ?? position })).sort((a, b) => a.index - b.index);
                if (!ordered.every((item, position) => item.index === position)) throw new Error('Embedding provider returned invalid batch indices.');
                return ordered.map(item => item.embedding);
            } finally { clearTimeout(timeout); signal.removeEventListener('abort', forward); }
        },
        complete: async (provider, body, signal) => {
            const response = await fetch((0, __hordeExtractPorts___.providerApiBase)(provider) + '/chat/completions', {
                method: 'POST', signal,
                headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts___.providerAuthHeaders)(provider), ...(0, __hordeExtractPorts___.providerAttributionHeaders)(provider) },
                body: JSON.stringify(body)
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(`${(0, __hordeExtractPorts___.providerDisplayName)(provider)} (${response.status}): ${String(data.error?.message || data.message || response.statusText).slice(0, 350)}`);
            const content = data.choices?.[0]?.message?.content;
            return typeof content === 'string' ? content : Array.isArray(content) ? content.map(part => part.text || '').join('\n') : '';
        }
    });
}

async function labsProposal(task, envelope, mode, options = {}) {
    if (!window.HordeLabs) return null;
    const policy = window.HordeLabs.policyFor(mode);
    if (policy === 'off') return null;
    if (policy === 'shadow') {
        void window.HordeLabs.propose(task, envelope, { mode, ...options }).catch(() => {});
        return null;
    }
    try {
        const result = await window.HordeLabs.propose(task, envelope, { mode, ...options });
        return result?.accepted ? result : null;
    } catch (error) {
        return null;
    }
}

function labsSocialContext(result) {
    const candidate = result?.candidate;
    if (!candidate || Number(candidate.confidence) < 0.55) return '';
    const signals = candidate.signals || {};
    const notable = Object.entries(signals).filter(([, value]) => Math.abs(Number(value)) >= 2)
        .map(([key, value]) => `${key} ${Number(value) > 0 ? '+' : ''}${value}`).slice(0, 3);
    return `[PRIVATE LOCAL COGNITION — validated message classification, not canon]\nMessage kind: ${candidate.messageKind || 'other'}${notable.length ? `; notable signals: ${notable.join(', ')}` : ''}${candidate.evidence ? `; exact evidence: “${candidate.evidence}”` : ''}. Use this only as a subtle reading aid. Do not mention scores, classification, Labs, or infer facts beyond the actual message.`;
}
return { recordLabsDiagnostic, setupHordeLabs, labsProposal, labsSocialContext };
}
__hordeExtractRoot___.HordeLabsApplication = { create };
})(globalThis);
