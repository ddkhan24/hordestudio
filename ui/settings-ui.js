/* Global Settings UI, relocated from app.js (Phase 4.10). */
(function (root) {
'use strict';
function create(ports) {
    const {
        state,
        HORDE_MCP_BRIDGE_DEFAULT,
        HORDE_MCP_PROVIDERS,
        HordeVectorMemory,
        TEXT_PROVIDER_IDS,
        apiBase,
        applyGlobalStyles,
        applyNanoGPTApiKeyForSession,
        authHeaders,
        captureActiveComfyWorkflowForm,
        companionAlwaysOnClientId,
        cssColor,
        escapeHTML,
        exportEmergencyMemoryBackup,
        exportFullBackup,
        humanizeApiError,
        importFullBackup,
        invalidateMemoryEmbeddingsForNamespaceChange,
        isPlainObject,
        livingClamp,
        mcpBridgeRequest,
        normalizeLoopbackUrl,
        normalizeMcpBridgeUrl,
        normalizeNanoGPTApiKey,
        normalizeOpenAICompatibleBase,
        normalizeRemoteApiBase,
        normalizedBedrockRegion,
        openRegexManager,
        persistGlobalSettingsOnly,
        purgeAllData,
        renderComfyWorkflowProfileControls,
        renderCompanionAlwaysOnStatus,
        renderRegexList,
        renderWorldEntities,
        saveState,
        setupComfyWorkflowProfileControls,
        showConfirmModal,
        showToast,
        stopWorldSpeech,
        syncCompanionAlwaysOnRuntime,
        updateRegexCount,
        vhMapsSetup,
        setGlobalSetting,
        setSettingsStateField,
        setOpenRouterModels,
        setModelCatalogSource,
        setLocalTTSModelCache,
        getCompanionActiveAudio,
        deleteStoredTtsProfiles,
        appendSettingsRegexRule,
    } = ports;
const SETTINGS_SECTION_LABELS = Object.freeze({
    models: 'AI & Models',
    accounts: 'Connections',
    images: 'Images & Workflows',
    behavior: 'Behavior & Output',
    memory: 'Memory',
    appearance: 'Editor Appearance',
    runtime: 'Local Runtime',
    data: 'Data & Backup'
});
let activeSettingsSection = 'models';

function activateSettingsSection(sectionId, options = {}) {
    const content = document.getElementById('settings-content');
    const search = document.getElementById('settings-search-input');
    const validId = SETTINGS_SECTION_LABELS[sectionId] ? sectionId : 'models';
    activeSettingsSection = validId;
    const picker = document.getElementById('settings-section-picker');
    if (picker) {
        picker.querySelector('option[value="search"]')?.remove();
        picker.value = validId;
    }
    document.getElementById('settings-jumps')?.replaceChildren();
    if (options.clearSearch !== false && search) search.value = '';
    if (content) content.classList.remove('is-searching');
    document.querySelectorAll('[data-settings-section]').forEach(section => {
        section.classList.toggle('active', section.dataset.settingsSection === validId);
        section.classList.remove('search-match');
    });
    document.querySelectorAll('[data-settings-target]').forEach(button => {
        const selected = button.dataset.settingsTarget === validId;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-current', selected ? 'page' : 'false');
    });
    document.getElementById('settings-search-empty')?.classList.add('hidden');
    const footer = document.getElementById('settings-footer-context');
    if (footer) footer.textContent = SETTINGS_SECTION_LABELS[validId];
    if (options.scroll !== false && content) content.scrollTop = 0;
}

function jumpToSetting(target) {
    if (!target) return;
    activateSettingsSection(target.closest('[data-settings-section]')?.dataset.settingsSection);
    for (let parent = target.parentElement; parent; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
    }
    target.scrollIntoView({ block: 'center' });
    target.focus({ preventScroll: true });
}

function searchSettings(query) {
    const content = document.getElementById('settings-content');
    if (!content) return;
    const normalized = String(query || '').trim().toLowerCase();
    if (!normalized) {
        activateSettingsSection(activeSettingsSection, { clearSearch: false });
        return;
    }
    content.classList.add('is-searching');
    const picker = document.getElementById('settings-section-picker');
    if (picker) {
        if (!picker.querySelector('option[value="search"]')) {
            const option = new Option('Search results', 'search');
            option.disabled = true;
            picker.prepend(option);
        }
        picker.value = 'search';
    }
    document.querySelectorAll('[data-settings-target]').forEach(button => button.classList.remove('active'));
    const jumps = document.getElementById('settings-jumps');
    jumps?.replaceChildren();
    let matches = 0;
    document.querySelectorAll('[data-settings-section]').forEach(section => {
        const fieldWords = [...section.querySelectorAll('input, select, textarea, button')]
            .map(field => `${field.getAttribute('placeholder') || ''} ${field.getAttribute('aria-label') || ''} ${field.name || ''}`)
            .join(' ');
        const haystack = `${section.dataset.settingsKeywords || ''} ${section.textContent || ''} ${fieldWords}`.toLowerCase();
        const match = normalized.split(/\s+/).every(term => haystack.includes(term));
        section.classList.toggle('search-match', match);
        section.classList.remove('active');
        if (!match) return;
        matches += 1;
        if (!jumps) return;
        // Only use static labels here. Never index passwords or the player's form values.
        for (const label of section.querySelectorAll('label.form-label')) {
            if (jumps.childElementCount >= 6) break;
            const provider = label.closest('.settings-provider-card')?.querySelector('summary strong')?.textContent;
            const title = (provider ? provider + ' · ' : '') + label.textContent.trim();
            if (!normalized.split(/\s+/).every(word => title.toLowerCase().includes(word))) continue;
            const next = label.nextElementSibling;
            const field = label.control || (next?.matches('input, textarea, select') ? next : next?.querySelector('input, textarea, select'));
            if (!field || field.disabled || field.closest('.hidden,[hidden]') ||
                (!field.getClientRects().length && !field.closest('details:not([open])'))) continue;
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = SETTINGS_SECTION_LABELS[section.dataset.settingsSection] + ' · ' + title;
            button.onclick = () => jumpToSetting(field);
            jumps.append(button);
        }
    });
    document.getElementById('settings-search-empty')?.classList.toggle('hidden', matches > 0);
    const footer = document.getElementById('settings-footer-context');
    if (footer) footer.textContent = matches ? `${matches} matching section${matches === 1 ? '' : 's'}` : 'No matches';
    content.scrollTop = 0;
}

function setupSettingsNavigation() {
    const picker = document.getElementById('settings-section-picker');
    if (picker) {
        picker.replaceChildren(...Object.entries(SETTINGS_SECTION_LABELS).map(([id, label]) => new Option(label, id)));
        picker.onchange = () => activateSettingsSection(picker.value);
    }
    const connect = document.getElementById('settings-connect');
    if (connect) connect.onclick = () => {
        const provider = document.getElementById('global-api-provider').value;
        const target = { openrouter: 'api-key', custom: 'custom-base-url', local: 'local-url' }[provider] || provider + '-key';
        jumpToSetting(document.getElementById('global-' + target));
    };
    document.querySelectorAll('[data-settings-target]').forEach(button => {
        button.onclick = () => activateSettingsSection(button.dataset.settingsTarget);
    });
    const search = document.getElementById('settings-search-input');
    if (search) search.oninput = event => searchSettings(event.target.value);
    const cancel = document.getElementById('cancel-global-settings');
    if (cancel) cancel.onclick = hideGlobalSettings;
    document.addEventListener('keydown', event => {
        const modal = document.getElementById('modal-overlay');
        if (!modal || modal.classList.contains('hidden') || event.defaultPrevented) return;
        if (document.querySelector('dialog[open]') || window.HordeAccessibility?.getVisibleDialog(document) !== modal) return;
        if (modal.classList.contains('show-welcome') && event.key !== 'Escape') return;
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            search?.focus();
            search?.select();
        } else if (event.key === 'Escape' && !document.getElementById('regex-modal-overlay')?.classList.contains('hidden')) {
            return;
        } else if (event.key === 'Escape') {
            event.preventDefault();
            hideGlobalSettings();
        }
    });
}

function refreshSettingsProviderCards(activeProvider = state.globalSettings.apiProvider) {
    // A value in the form is not proof that a provider accepted it.
    const hasValue = id => !!document.getElementById(id)?.value?.trim();
    const connectButton = document.getElementById('settings-connect');
    if (connectButton) connectButton.textContent = activeProvider === 'local' ? 'Server settings'
        : activeProvider === 'horde' ? 'Optional key' : 'Connection details';
    document.querySelectorAll('.settings-provider-card[data-provider]').forEach(card => {
        const providerId = card.dataset.provider;
        const configured = providerId === 'custom' ? hasValue('global-custom-base-url')
            : hasValue(providerId === 'openrouter' ? 'global-api-key' : 'global-' + providerId + '-key');
        const selected = providerId === activeProvider;
        card.classList.toggle('has-key', configured);
        card.classList.toggle('is-active', selected);
        if (selected) card.open = true;
        const status = card.querySelector('.settings-provider-state');
        const kind = providerId === 'custom' ? 'URL' : 'Key';
        if (status) status.textContent = configured ? (selected ? 'Selected' : kind + ' entered')
            : selected ? kind + ' needed' : 'Configure';
        if (selected && connectButton && !configured) {
            connectButton.textContent = providerId === 'custom' ? 'Add server URL' : 'Add API key';
        }
    });
}

async function refreshMcpSettingsStatus(options = {}) {
    const badge = document.getElementById('mcp-bridge-badge');
    const result = document.getElementById('mcp-settings-result');
    const bridgeInput = document.getElementById('global-mcp-bridge-url');
    if (bridgeInput?.value.trim()) {
        setGlobalSetting('mcpBridgeUrl', normalizeMcpBridgeUrl(bridgeInput.value));
        bridgeInput.value = state.globalSettings.mcpBridgeUrl;
    }
    try {
        await mcpBridgeRequest('/health', { timeoutMs: 4000 });
        if (badge) {
            badge.textContent = 'Bridge online';
            badge.classList.add('online');
        }
        const data = await mcpBridgeRequest('/providers', { timeoutMs: 6000 });
        (Array.isArray(data.providers) ? data.providers : []).forEach(provider => {
            const card = document.querySelector(`[data-mcp-provider-card="${provider.id}"]`);
            const status = document.getElementById(`mcp-${provider.id}-status`);
            const button = document.querySelector(`[data-mcp-connect="${provider.id}"]`);
            card?.classList.toggle('connected', provider.connected === true);
            if (status) status.textContent = provider.connected ? 'Connected securely' : 'Not connected';
            if (button) {
                button.textContent = provider.connected ? 'Disconnect' : 'Connect';
                button.dataset.connected = provider.connected ? 'true' : 'false';
            }
        });
        if (result && options.announce) result.textContent = 'Local MCP bridge is online.';
        return data;
    } catch (error) {
        if (badge) {
            badge.textContent = 'Bridge offline';
            badge.classList.remove('online');
        }
        if (result) result.textContent = error.message;
        document.querySelectorAll('[data-mcp-provider-card]').forEach(card => card.classList.remove('connected'));
        document.querySelectorAll('[data-mcp-connect]').forEach(button => {
            button.textContent = 'Connect';
            button.dataset.connected = 'false';
        });
        return null;
    }
}

async function connectMcpProvider(providerId, button) {
    const provider = HORDE_MCP_PROVIDERS[providerId];
    const result = document.getElementById('mcp-settings-result');
    if (!provider || !button) return;
    if (button.dataset.connected === 'true') {
        button.disabled = true;
        try {
            await mcpBridgeRequest(`/providers/${providerId}/disconnect`, { method: 'POST', body: {} });
            if (result) result.textContent = `${provider.label} disconnected.`;
            await refreshMcpSettingsStatus();
        } catch (error) {
            if (result) result.textContent = error.message;
        } finally {
            button.disabled = false;
        }
        return;
    }
    const authWindow = window.open('about:blank', `horde-mcp-${providerId}`, 'width=720,height=820');
    button.disabled = true;
    if (result) result.textContent = `Preparing ${provider.label} authorization…`;
    try {
        const response = await mcpBridgeRequest(`/providers/${providerId}/connect`, {
            method: 'POST', body: {}, timeoutMs: 30000
        });
        if (response.connected) {
            authWindow?.close();
            if (result) result.textContent = `${provider.label} is connected · ${response.toolCount || 0} tools discovered.`;
            await refreshMcpSettingsStatus();
            return;
        }
        if (!response.authUrl) throw new Error('The bridge did not return an authorization URL.');
        if (authWindow) authWindow.location.href = response.authUrl;
        else window.open(response.authUrl, '_blank', 'noopener');
        if (result) result.textContent = `Finish signing in to ${provider.label} in the authorization window.`;
        const started = Date.now();
        const poll = setInterval(async () => {
            if (Date.now() - started > 120000) {
                clearInterval(poll);
                button.disabled = false;
                if (result) result.textContent = `${provider.label} authorization is still pending. Click Connect to check again.`;
                return;
            }
            try {
                const status = await mcpBridgeRequest(`/providers/${providerId}/status`, { timeoutMs: 4000 });
                if (!status.connected) return;
                clearInterval(poll);
                button.disabled = false;
                if (result) result.textContent = `${provider.label} connected. Its image tools are now available in Virtual Human Studio.`;
                await refreshMcpSettingsStatus();
            } catch (error) {
                // The authorization window may still be open; keep polling.
            }
        }, 2000);
    } catch (error) {
        authWindow?.close();
        button.disabled = false;
        if (result) result.textContent = `${provider.label} connection failed: ${error.message}`;
    }
}

function setupGlobalSettings() {
    document.getElementById('global-settings-btn').onclick = showGlobalSettings;
    document.getElementById('close-modal-btn').onclick = hideGlobalSettings;
    setupSettingsNavigation();
    document.getElementById('stop-horde-server-btn').onclick = () => {
        showConfirmModal(
            'Stop Horde Studio server?',
            'This stops the local server, bridge integrations and Always-on Virtual Humans. Your current browser tab may remain visible, but its local services will be offline. Saves, settings and downloaded model cache are not deleted. Run the launcher again whenever you want to restart it.',
            async () => {
                const button = document.getElementById('stop-horde-server-btn');
                const status = document.getElementById('stop-horde-server-status');
                button.disabled = true;
                button.textContent = 'Stopping…';
                try {
                    await mcpBridgeRequest('/shutdown', { method: 'POST', body: {}, timeoutMs: 5000 });
                    status.textContent = 'Server stopped. Run the Horde Studio launcher to start it again.';
                    showToast('Horde Studio server stopped. Your data is safe.', 'success');
                } catch (error) {
                    button.disabled = false;
                    button.textContent = 'Stop Horde Studio server';
                    status.textContent = `Could not stop this server: ${error.message}`;
                    showToast(status.textContent, 'error');
                }
            },
            'Stop server',
            'Keep running'
        );
    };
    document.getElementById('save-global-settings').onclick = async () => {
        const previousEmbeddingNamespace = HordeVectorMemory.namespace();
        setSettingsStateField('apiKey', document.getElementById('global-api-key').value.trim());
        if (state.apiKey) sessionStorage.setItem('horde_api_key', state.apiKey);
        else sessionStorage.removeItem('horde_api_key');
        setSettingsStateField('gptprotoApiKey', document.getElementById('global-gptproto-key').value.trim());
        if (state.gptprotoApiKey) sessionStorage.setItem('horde_gptproto_api_key', state.gptprotoApiKey);
        else sessionStorage.removeItem('horde_gptproto_api_key');
        setSettingsStateField('evolinkApiKey', document.getElementById('global-evolink-key')?.value.trim() || '');
        if (state.evolinkApiKey) sessionStorage.setItem('horde_evolink_api_key', state.evolinkApiKey);
        else sessionStorage.removeItem('horde_evolink_api_key');
        setSettingsStateField('wavespeedApiKey', document.getElementById('global-wavespeed-key')?.value.trim() || '');
        if (state.wavespeedApiKey) sessionStorage.setItem('horde_wavespeed_api_key', state.wavespeedApiKey);
        else sessionStorage.removeItem('horde_wavespeed_api_key');
        setSettingsStateField('falApiKey', document.getElementById('global-fal-key')?.value.trim() || '');
        if (state.falApiKey) sessionStorage.setItem('horde_fal_api_key', state.falApiKey);
        else sessionStorage.removeItem('horde_fal_api_key');
        setSettingsStateField('hotapiApiKey', document.getElementById('global-hotapi-key')?.value.trim() || '');
        if (state.hotapiApiKey) sessionStorage.setItem('horde_hotapi_api_key', state.hotapiApiKey);
        else sessionStorage.removeItem('horde_hotapi_api_key');
        applyNanoGPTApiKeyForSession(document.getElementById('global-nanogpt-key').value);
        setSettingsStateField('nvidiaApiKey', document.getElementById('global-nvidia-key').value.trim());
        if (state.nvidiaApiKey) sessionStorage.setItem('horde_nvidia_api_key', state.nvidiaApiKey);
        else sessionStorage.removeItem('horde_nvidia_api_key');
        setSettingsStateField('bedrockApiKey', document.getElementById('global-bedrock-key').value.trim());
        if (state.bedrockApiKey) sessionStorage.setItem('horde_bedrock_api_key', state.bedrockApiKey);
        else sessionStorage.removeItem('horde_bedrock_api_key');
        setSettingsStateField('hordeApiKey', document.getElementById('global-horde-key')?.value.trim() || '');
        if (state.hordeApiKey) sessionStorage.setItem('horde_horde_api_key', state.hordeApiKey);
        else sessionStorage.removeItem('horde_horde_api_key');
        setSettingsStateField('customApiKey', document.getElementById('global-custom-api-key').value.trim());
        if (state.customApiKey) sessionStorage.setItem('horde_custom_api_key', state.customApiKey);
        else sessionStorage.removeItem('horde_custom_api_key');
        setGlobalSetting('defaultModel', document.getElementById('global-default-model').value.trim().slice(0, 500));
        setGlobalSetting('editFontSize', Math.max(10, Math.min(32, parseInt(document.getElementById('edit-font-size').value) || 15)));
        setGlobalSetting('editFontColor', cssColor(document.getElementById('edit-font-color').value, '#ffffff'));
        setGlobalSetting('editBgColor', cssColor(document.getElementById('edit-bg-color').value, '#2b2b36'));
        const threshold = Number(document.getElementById('global-memory-threshold').value);
        setGlobalSetting('memoryThreshold', Number.isFinite(threshold) ? Math.max(0, Math.min(1, threshold)) : 0.35);
        setGlobalSetting('memoryTopK', Math.max(1, Math.min(100, parseInt(document.getElementById('global-memory-topk').value) || 8)));
        setGlobalSetting('consolidationModel', document.getElementById('global-consolidation-model').value.trim() || 'google/gemini-flash-1.5-8b');
        setGlobalSetting('rememberApiKey', document.getElementById('remember-api-key').checked);
        setGlobalSetting('slopStripper', document.getElementById('global-slop-stripper').checked);
        setGlobalSetting('immersionMode', document.getElementById('global-immersion-mode').checked);
        const selectedProvider = document.getElementById('global-api-provider').value;
        setGlobalSetting('apiProvider', TEXT_PROVIDER_IDS.includes(selectedProvider)
            ? selectedProvider : 'openrouter');
        setGlobalSetting('bedrockRegion', normalizedBedrockRegion(
            document.getElementById('global-bedrock-region').value
        ));
        const rawBedrockBase = document.getElementById('global-bedrock-base-url').value.trim();
        if (rawBedrockBase && !normalizeRemoteApiBase(rawBedrockBase)) {
            return showToast('AWS Mantle Base URL must use HTTPS (or localhost HTTP).', 'error');
        }
        setGlobalSetting('bedrockBaseUrl', normalizeRemoteApiBase(rawBedrockBase));
        setGlobalSetting('customProviderName', document.getElementById('global-custom-provider-name').value.trim().slice(0, 80) || 'Custom API');
        const rawCustomBase = document.getElementById('global-custom-base-url').value.trim();
        if (selectedProvider === 'custom' && !normalizeRemoteApiBase(rawCustomBase)) {
            return showToast('Enter a valid HTTPS custom provider Base URL.', 'error');
        }
        setGlobalSetting('customBaseUrl', normalizeRemoteApiBase(rawCustomBase));
        setGlobalSetting('evolinkBaseUrl', normalizeRemoteApiBase(document.getElementById('global-evolink-url')?.value)
            || 'https://api.evolink.ai/v1');
        setGlobalSetting('wavespeedBaseUrl', normalizeRemoteApiBase(document.getElementById('global-wavespeed-url')?.value)
            || 'https://api.wavespeed.ai/api/v3');
        setGlobalSetting('falRate480', Math.max(0, Math.min(100,
            Number(document.getElementById('global-fal-rate-480')?.value) || 0.05)));
        setGlobalSetting('falRate768', Math.max(0, Math.min(100,
            Number(document.getElementById('global-fal-rate-768')?.value) || 0.08)));
        setGlobalSetting('falPricingVersion', 2);
        setGlobalSetting('falSafetyChecker', document.getElementById('global-fal-safety-checker')?.checked !== false);
        const rawCustomHeaders = document.getElementById('global-custom-headers').value.trim();
        if (rawCustomHeaders) {
            try {
                const parsed = JSON.parse(rawCustomHeaders);
                if (!isPlainObject(parsed) || Object.values(parsed).some(value => typeof value !== 'string')) throw new Error();
            } catch (error) {
                return showToast('Additional headers must be a JSON object with string values.', 'error');
            }
        }
        setSettingsStateField('customHeaders', rawCustomHeaders);
        if (state.customHeaders) sessionStorage.setItem('horde_custom_headers', state.customHeaders);
        else sessionStorage.removeItem('horde_custom_headers');
        setGlobalSetting('localBaseUrl', document.getElementById('global-local-url').value.trim().slice(0, 500));
        setGlobalSetting('localApiKey', document.getElementById('global-local-key').value.trim().slice(0, 500));
        setGlobalSetting('localGenerationTimeoutSeconds', Math.max(0, Math.min(3600,
            parseInt(document.getElementById('global-local-generation-timeout').value) || 0)));
        setGlobalSetting('embeddingBaseUrl', normalizeOpenAICompatibleBase(
            document.getElementById('global-embedding-url').value));
        setGlobalSetting('embeddingApiKey', document.getElementById('global-embedding-key').value.trim().slice(0, 500));
        setGlobalSetting('embeddingModel', document.getElementById('global-embedding-model').value.trim().slice(0, 200));
        const invalidatedEmbeddings = invalidateMemoryEmbeddingsForNamespaceChange(previousEmbeddingNamespace);
        if (invalidatedEmbeddings) {
            showToast(`Embedding model changed · ${invalidatedEmbeddings} memories will re-index safely`, 'info');
        }
        setGlobalSetting('localTtsBaseUrl', normalizeOpenAICompatibleBase(
            document.getElementById('global-local-tts-url').value, 'http://127.0.0.1:8000/v1'));
        setGlobalSetting('localTtsApiKey', document.getElementById('global-local-tts-key').value.trim().slice(0, 500));
        setGlobalSetting('mcpBridgeUrl', normalizeMcpBridgeUrl(
            document.getElementById('global-mcp-bridge-url').value
        ));
        setGlobalSetting('companionAlwaysOnEnabled', document.getElementById('global-companion-always-on').checked);
        setGlobalSetting('companionAlwaysOnMessages', document.getElementById('global-always-on-messages').checked);
        setGlobalSetting('companionAlwaysOnSocial', document.getElementById('global-always-on-social').checked);
        setGlobalSetting('companionAlwaysOnDailyLimit', livingClamp(parseInt(document.getElementById('global-always-on-daily-limit').value) || 6, 1, 1000));
        setGlobalSetting('companionAlwaysOnMinimumMinutes', livingClamp(parseInt(document.getElementById('global-always-on-minimum-minutes').value) || 120, 15, 1440));
        if (state.globalSettings.companionAlwaysOnEnabled) companionAlwaysOnClientId();
        setGlobalSetting('localImageBaseUrl', normalizeLoopbackUrl(
            document.getElementById('global-local-image-url').value, 'http://127.0.0.1:7860/v1'));
        setGlobalSetting('localImagePath', '/' + document.getElementById('global-local-image-path')
            .value.trim().replace(/^\/+/, '').slice(0, 200));
        setGlobalSetting('localImageApiKey', document.getElementById('global-local-image-key').value.trim().slice(0, 500));
        setGlobalSetting('comfyUiBaseUrl', normalizeLoopbackUrl(
            document.getElementById('global-comfy-url').value, 'http://127.0.0.1:8188'));
        try {
            captureActiveComfyWorkflowForm();
        } catch (error) {
            return showToast('ComfyUI workflow is not valid JSON. Export it in API format and try again.', 'error');
        }
        // Settings get their own small transaction. A huge World image, chat
        // archive or unrelated quota problem must never prevent preferences
        // from surviving the next browser session.
        try {
            await persistGlobalSettingsOnly();
        } catch (error) {
            console.error('Dedicated Settings save failed:', error);
            showToast(error?.code === 'STATE_CONFLICT'
                ? 'Another Horde Studio tab saved newer Settings. Reload this tab before saving again.'
                : 'The local database could not save Settings. Basic non-secret preferences were kept in recovery storage, but API keys and ComfyUI workflow JSON were not saved.', 'error');
            return;
        }
        setOpenRouterModels([]);
        setModelCatalogSource(null);
        applyGlobalStyles();
        hideGlobalSettings();
        if (state.view === 'companionStudio') document.getElementById('human-guide')?.refresh?.();
        syncCompanionAlwaysOnRuntime({ announce: true }).catch(() => {});
        const enteredCloudKey = !!(state.apiKey || state.gptprotoApiKey || state.nanogptApiKey
            || state.nvidiaApiKey || state.bedrockApiKey || state.customApiKey
            || state.hordeApiKey || state.evolinkApiKey || state.wavespeedApiKey || state.falApiKey || state.hotapiApiKey);
        showToast(enteredCloudKey && !state.globalSettings.rememberApiKey
            ? 'Settings saved. API keys remain in this tab only. Enable “Remember API keys” to keep them after closing the browser.'
            : 'Settings saved for future sessions.', 'success');
    };
    
    // Sync color pickers with text inputs
    document.getElementById('edit-font-color').addEventListener('input', e => document.getElementById('edit-font-color-text').value = e.target.value);
    document.getElementById('edit-font-color-text').addEventListener('input', e => document.getElementById('edit-font-color').value = e.target.value);
    document.getElementById('edit-bg-color').addEventListener('input', e => document.getElementById('edit-bg-color-text').value = e.target.value);
    document.getElementById('edit-bg-color-text').addEventListener('input', e => document.getElementById('edit-bg-color').value = e.target.value);
    
    // Sync memory sliders dynamically
    const thresholdInput = document.getElementById('global-memory-threshold');
    const thresholdVal = document.getElementById('global-memory-threshold-val');
    if (thresholdInput && thresholdVal) {
        thresholdInput.addEventListener('input', e => {
            thresholdVal.textContent = parseFloat(e.target.value).toFixed(2);
        });
    }

    const topKInput = document.getElementById('global-memory-topk');
    const topKVal = document.getElementById('global-memory-topk-val');
    if (topKInput && topKVal) {
        topKInput.addEventListener('input', e => {
            topKVal.textContent = e.target.value;
        });
    }

    const purgeBtn = document.getElementById('purge-data-btn');
    if (purgeBtn) purgeBtn.onclick = purgeAllData;

    // Regex scripts manager
    const openRegexBtn = document.getElementById('open-regex-btn');
    if (openRegexBtn) openRegexBtn.onclick = openRegexManager;
    const closeRegexBtn = document.getElementById('close-regex-btn');
    if (closeRegexBtn) closeRegexBtn.onclick = () => document.getElementById('regex-modal-overlay').classList.add('hidden');
    const addRegexBtn = document.getElementById('add-regex-btn');
    if (addRegexBtn) addRegexBtn.onclick = () => {
        appendSettingsRegexRule({ id: 'rx_' + Date.now(), name: 'New Rule', find: '', replace: '', flags: 'gi', target: 'ai', enabled: true });
        renderRegexList();
    };
    const saveRegexBtn = document.getElementById('save-regex-btn');
    if (saveRegexBtn) saveRegexBtn.onclick = async () => {
        await saveState();
        updateRegexCount();
        document.getElementById('regex-modal-overlay').classList.add('hidden');
        showToast('Regex scripts saved', 'success');
    };
    updateRegexCount();

    setupComfyWorkflowProfileControls();

    // Default text-provider switch: local fields change, cloud credentials stay independently available.
    const providerSel = document.getElementById('global-api-provider');
    if (providerSel) {
        providerSel.onchange = () => {
            const local = providerSel.value === 'local';
            const horde = providerSel.value === 'horde';
            refreshSettingsProviderCards(providerSel.value);
            document.getElementById('local-provider-fields').style.display = local ? 'block' : 'none';
            document.getElementById('horde-provider-fields').style.display = horde ? 'block' : 'none';
            document.getElementById('openrouter-key-block').style.display = 'block';
            document.getElementById('gptproto-key-block').style.display = 'block';
            document.getElementById('nanogpt-key-block').style.display = 'block';
            document.getElementById('nvidia-key-block').style.display = 'block';
            document.getElementById('bedrock-key-block').style.display = 'block';
            document.getElementById('custom-provider-block').style.display = 'block';
            document.getElementById('cloud-key-storage-block').style.display = 'block';
            const fpWarn = document.getElementById('file-protocol-warning');
            if (fpWarn) fpWarn.style.display = (local && location.protocol === 'file:') ? 'block' : 'none';
        };
    }
    ['global-api-key', 'global-gptproto-key', 'global-fal-key', 'global-hotapi-key', 'global-nanogpt-key', 'global-nvidia-key',
        'global-bedrock-key', 'global-horde-key', 'global-custom-api-key', 'global-evolink-key', 'global-wavespeed-key',
        'global-custom-base-url'].forEach(inputId => {
        document.getElementById(inputId)?.addEventListener('input', () => refreshSettingsProviderCards(providerSel?.value));
    });

    const testGPTProtoBtn = document.getElementById('test-gptproto-conn-btn');
    if (testGPTProtoBtn) testGPTProtoBtn.onclick = async () => {
        const result = document.getElementById('gptproto-conn-result');
        const key = document.getElementById('global-gptproto-key').value.trim();
        if (!key) {
            if (result) result.textContent = 'Enter a GPTProto API key first.';
            return;
        }
        testGPTProtoBtn.disabled = true;
        if (result) result.textContent = 'Checking the GPTProto model catalog…';
        try {
            const response = await fetch('https://gptproto.com/v1/models', {
                headers: { Authorization: `Bearer ${key}` }
            });
            const text = await response.text();
            let data = {};
            try { data = text ? JSON.parse(text) : {}; } catch (error) { data = {}; }
            if (!response.ok) {
                throw new Error(data?.error?.message || data?.message || `Connection failed (${response.status})`);
            }
            const count = Array.isArray(data?.data) ? data.data.length : 0;
            if (result) result.textContent = `Connected to GPTProto${count ? ` · ${count} models visible` : ''}.`;
        } catch (error) {
            if (result) result.textContent = `GPTProto connection failed: ${humanizeApiError(error)}`;
        } finally {
            testGPTProtoBtn.disabled = false;
        }
    };
    const testNanoGPTBtn = document.getElementById('test-nanogpt-conn-btn');
    if (testNanoGPTBtn) testNanoGPTBtn.onclick = async () => {
        const result = document.getElementById('nanogpt-conn-result');
        const keyField = document.getElementById('global-nanogpt-key');
        const key = normalizeNanoGPTApiKey(keyField.value);
        if (!key) {
            if (result) result.textContent = 'Enter a NanoGPT API key first.';
            return;
        }
        testNanoGPTBtn.disabled = true;
        if (result) result.textContent = 'Running a tiny authenticated NanoGPT generation…';
        try {
            // /models is intentionally public and returns 200 even for a bogus
            // key. Only a generation proves that the credential real calls use
            // is valid, so this probe deliberately follows the production path.
            const catalogResponse = await fetch('https://nano-gpt.com/api/v1/models', {
                credentials: 'omit',
                headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }
            });
            const catalogText = await catalogResponse.text();
            let catalogData = {};
            try { catalogData = catalogText ? JSON.parse(catalogText) : {}; } catch (error) { catalogData = {}; }
            if (!catalogResponse.ok) {
                throw new Error(catalogData?.error?.message || catalogData?.message || `Catalog failed (${catalogResponse.status})`);
            }
            const models = Array.isArray(catalogData?.data) ? catalogData.data : [];
            const modelIds = new Set(models.map(model => String(model?.id || '')).filter(Boolean));
            const configuredModel = document.getElementById('global-default-model')?.value.trim();
            const probeModel = (configuredModel && modelIds.has(configuredModel))
                ? configuredModel
                : modelIds.has('auto-model-basic') ? 'auto-model-basic'
                    : modelIds.has('openai/gpt-4o-mini') ? 'openai/gpt-4o-mini'
                        : models.find(model => typeof model?.id === 'string')?.id;
            if (!probeModel) throw new Error('NanoGPT returned no usable text models.');

            const response = await fetch('https://nano-gpt.com/api/v1/chat/completions', {
                method: 'POST',
                credentials: 'omit',
                headers: {
                    Authorization: `Bearer ${key}`,
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                body: JSON.stringify({
                    model: probeModel,
                    messages: [{ role: 'user', content: 'Reply with OK.' }],
                    max_tokens: 2,
                    temperature: 0,
                    stream: false
                })
            });
            const text = await response.text();
            let data = {};
            try { data = text ? JSON.parse(text) : {}; } catch (error) { data = {}; }
            if (!response.ok || data?.error) {
                const requestId = response.headers.get('x-request-id');
                const message = data?.error?.message || data?.message || text || `Generation failed (${response.status})`;
                throw new Error(`${message}${requestId ? ` · request ${requestId}` : ''}`);
            }
            if (!Array.isArray(data?.choices)) throw new Error('NanoGPT returned an unexpected completion response.');

            applyNanoGPTApiKeyForSession(key);
            keyField.value = key;
            const count = models.length;
            if (result) result.textContent = `NanoGPT generation verified with ${probeModel}${count ? ` · ${count} models visible` : ''}. This key is active for this browser session; press Save Settings to keep the selection.`;
        } catch (error) {
            if (result) result.textContent = `NanoGPT generation test failed: ${humanizeApiError(error, 'nanogpt')}`;
        } finally {
            testNanoGPTBtn.disabled = false;
        }
    };
    const testFalBtn = document.getElementById('test-fal-conn-btn');
    if (testFalBtn) testFalBtn.onclick = async () => {
        const result = document.getElementById('fal-conn-result');
        const key = document.getElementById('global-fal-key')?.value.trim() || '';
        if (!key) {
            if (result) result.textContent = 'Enter a Fal API key first.';
            return;
        }
        testFalBtn.disabled = true;
        if (result) result.textContent = 'Checking Fal authentication without generating or charging…';
        try {
            const response = await mcpBridgeRequest('/fal/video/test', {
                method: 'POST', body: { apiKey: key }, timeoutMs: 30000
            });
            setSettingsStateField('falApiKey', key);
            sessionStorage.setItem('horde_fal_api_key', key);
            refreshSettingsProviderCards(document.getElementById('global-api-provider')?.value);
            if (result) result.textContent = `Connected to Fal${response.modelsVisible ? ` · ${response.modelsVisible} models returned by the catalog probe` : ''}. The key is active for this browser session; Save changes to keep your settings.`;
        } catch (error) {
            const oldBridge = /Unknown MCP provider|Unknown bridge endpoint|request failed \(404\)/i.test(error.message || '');
            if (result) result.textContent = oldBridge
                ? 'Fal test unavailable because an older local bridge is still running. Restart Horde Studio once, reopen Settings, and test again.'
                : `Fal connection failed: ${humanizeApiError(error)}`;
        } finally {
            testFalBtn.disabled = false;
        }
    };
    const testHotApiBtn = document.getElementById('test-hotapi-conn-btn');
    if (testHotApiBtn) testHotApiBtn.onclick = async () => {
        const result = document.getElementById('hotapi-conn-result');
        const key = document.getElementById('global-hotapi-key')?.value.trim() || '';
        if (!key) {
            if (result) result.textContent = 'Enter a HotAPI key first.';
            return;
        }
        testHotApiBtn.disabled = true;
        if (result) result.textContent = 'Checking HotAPI authentication without generating or charging…';
        try {
            const response = await mcpBridgeRequest('/hotapi/video/test', {
                method: 'POST', body: { apiKey: key }, timeoutMs: 30000
            });
            setSettingsStateField('hotapiApiKey', key);
            sessionStorage.setItem('horde_hotapi_api_key', key);
            refreshSettingsProviderCards(document.getElementById('global-api-provider')?.value);
            if (result) result.textContent = `Connected to HotAPI${response.modelsVisible ? ` · ${response.modelsVisible} models visible` : ''}. The key is active for this browser session; Save changes to keep it.`;
        } catch (error) {
            const oldBridge = /Unknown MCP provider|Unknown bridge endpoint|request failed \(404\)/i.test(error.message || '');
            if (result) result.textContent = oldBridge
                ? 'HotAPI support needs the current local bridge. Restart Horde Studio once, reopen Settings, and test again.'
                : `HotAPI connection failed: ${humanizeApiError(error)}`;
        } finally {
            testHotApiBtn.disabled = false;
        }
    };
    const setupOpenAICompatibleCloudTest = ({ buttonId, resultId, keyId, label, baseUrl }) => {
        const button = document.getElementById(buttonId);
        if (!button) return;
        button.onclick = async () => {
            const result = document.getElementById(resultId);
            const key = document.getElementById(keyId).value.trim();
            if (!key) {
                if (result) result.textContent = `Enter a ${label} API key first.`;
                return;
            }
            button.disabled = true;
            if (result) result.textContent = `Checking the ${label} model catalog…`;
            try {
                const response = await fetch(baseUrl() + '/models', {
                    headers: { Authorization: `Bearer ${key}` }
                });
                const responseText = await response.text();
                let data = {};
                try { data = responseText ? JSON.parse(responseText) : {}; } catch (error) { data = {}; }
                if (!response.ok) throw new Error(data?.error?.message || data?.message || `Connection failed (${response.status})`);
                const count = Array.isArray(data?.data) ? data.data.length : 0;
                if (result) result.textContent = `Connected to ${label}${count ? ` · ${count} models visible` : ''}.`;
            } catch (error) {
                if (result) result.textContent = `${label} connection failed: ${humanizeApiError(error)}`;
            } finally {
                button.disabled = false;
            }
        };
    };
    setupOpenAICompatibleCloudTest({
        buttonId: 'test-nvidia-conn-btn', resultId: 'nvidia-conn-result', keyId: 'global-nvidia-key',
        label: 'NVIDIA NIM', baseUrl: () => 'https://integrate.api.nvidia.com/v1'
    });
    setupOpenAICompatibleCloudTest({
        buttonId: 'test-bedrock-conn-btn', resultId: 'bedrock-conn-result', keyId: 'global-bedrock-key',
        label: 'AWS Bedrock', baseUrl: () => normalizeRemoteApiBase(document.getElementById('global-bedrock-base-url').value)
            || `https://bedrock-mantle.${normalizedBedrockRegion(document.getElementById('global-bedrock-region').value)}.api.aws/v1`
    });
    const customTest = document.getElementById('test-custom-conn-btn');
    if (customTest) customTest.onclick = async () => {
        const result = document.getElementById('custom-conn-result');
        const base = normalizeRemoteApiBase(document.getElementById('global-custom-base-url').value);
        if (!base) {
            if (result) result.textContent = 'Enter a valid HTTPS Base URL first.';
            return;
        }
        const key = document.getElementById('global-custom-api-key').value.trim();
        let extraHeaders = {};
        try {
            const raw = document.getElementById('global-custom-headers').value.trim();
            extraHeaders = raw ? JSON.parse(raw) : {};
            if (!isPlainObject(extraHeaders) || Object.values(extraHeaders).some(value => typeof value !== 'string')) throw new Error();
        } catch (error) {
            if (result) result.textContent = 'Additional headers must be a JSON object with string values.';
            return;
        }
        customTest.disabled = true;
        if (result) result.textContent = 'Checking BASE_URL/models…';
        try {
            const response = await fetch(base + '/models', {
                headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...extraHeaders }
            });
            const responseText = await response.text();
            let data = {};
            try { data = responseText ? JSON.parse(responseText) : {}; } catch (error) { data = {}; }
            if (!response.ok) throw new Error(data?.error?.message || data?.message || `Connection failed (${response.status})`);
            const count = Array.isArray(data?.data) ? data.data.length : Array.isArray(data?.models) ? data.models.length : 0;
            if (result) result.textContent = `Connected${count ? ` · ${count} models visible` : ' · endpoint responded (type a model ID if no catalog is exposed)'}.`;
        } catch (error) {
            if (result) result.textContent = `Custom provider failed: ${humanizeApiError(error)}`;
        } finally { customTest.disabled = false; }
    };
    const testEmbedding = document.getElementById('test-embedding-conn-btn');
    if (testEmbedding) testEmbedding.onclick = async () => {
        const result = document.getElementById('embedding-conn-result');
        const explicitBase = document.getElementById('global-embedding-url')?.value.trim() || '';
        const base = explicitBase
            ? normalizeOpenAICompatibleBase(explicitBase)
            : apiBase();
        const key = explicitBase
            ? (document.getElementById('global-embedding-key')?.value.trim() || '')
            : '';
        const model = document.getElementById('global-embedding-model')?.value.trim()
            || state.globalSettings.embeddingModel || 'openai/text-embedding-3-small';
        if (!base) {
            if (result) result.textContent = 'Enter a valid embedding server URL or configure the active text provider.';
            return;
        }
        testEmbedding.disabled = true;
        if (result) result.textContent = `Testing ${model} with a real embedding request…`;
        try {
            const response = await fetch(base.replace(/\/+$/, '') + '/embeddings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(explicitBase ? (key ? { Authorization: `Bearer ${key}` } : {}) : authHeaders())
                },
                body: JSON.stringify({ model, input: 'Horde Studio embedding connection test' })
            });
            const raw = await response.text();
            let data = {};
            try { data = raw ? JSON.parse(raw) : {}; } catch (error) { data = {}; }
            if (!response.ok) throw new Error(data?.error?.message || data?.message || raw || `Embedding failed (${response.status})`);
            const dimensions = data?.data?.[0]?.embedding?.length || 0;
            if (!dimensions) throw new Error('The server responded without an embedding vector.');
            if (result) result.textContent = `Embedding server verified · ${dimensions} dimensions from ${model}.`;
        } catch (error) {
            if (result) result.textContent = `Embedding test failed: ${humanizeApiError(error, explicitBase ? 'local' : state.globalSettings.apiProvider)}`;
        } finally {
            testEmbedding.disabled = false;
        }
    };
    const testLocalTTS = document.getElementById('test-local-tts-btn');
    if (testLocalTTS) testLocalTTS.onclick = async () => {
        const result = document.getElementById('local-tts-result');
        const base = normalizeOpenAICompatibleBase(
            document.getElementById('global-local-tts-url')?.value.trim() || '',
            'http://127.0.0.1:8000/v1');
        const key = document.getElementById('global-local-tts-key')?.value.trim() || '';
        testLocalTTS.disabled = true;
        if (result) result.textContent = 'Checking the local speech model catalog…';
        try {
            const response = await fetch(base + '/models', {
                headers: key ? { Authorization: `Bearer ${key}` } : {}
            });
            const raw = await response.text();
            let data = {};
            try { data = raw ? JSON.parse(raw) : {}; } catch (error) { data = {}; }
            if (!response.ok) throw new Error(data?.error?.message || data?.message || raw || `Server returned ${response.status}`);
            const models = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
            setLocalTTSModelCache(null);
            if (result) result.textContent = `Local TTS connected${models.length ? ` · ${models.length} models visible` : ' · use a custom model ID if this server does not expose /models'}. Generate a preview in Virtual Human Studio to verify audio.`;
        } catch (error) {
            if (result) result.textContent = `Local TTS test failed: ${humanizeApiError(error, 'local')}`;
        } finally {
            testLocalTTS.disabled = false;
        }
    };
    const kokoroDevice = document.getElementById('kokoro-device');
    const testKokoro = document.getElementById('test-kokoro-btn');
    const kokoroStatus = document.getElementById('kokoro-status');
    if (kokoroDevice) {
        try { kokoroDevice.value = localStorage.getItem('horde_kokoro_device') === 'gpu' ? 'gpu' : 'cpu'; }
        catch { kokoroDevice.value = 'cpu'; }
        kokoroDevice.onchange = () => {
            localStorage.setItem('horde_kokoro_device', kokoroDevice.value);
            if (kokoroStatus) kokoroStatus.style.color = '';
            if (kokoroStatus) kokoroStatus.textContent = kokoroDevice.value === 'gpu'
                ? 'GPU selected. Check the status and voice preview.' : 'CPU selected.';
        };
    }
    if (testKokoro) testKokoro.onclick = async () => {
        testKokoro.disabled = true;
        if (kokoroStatus) kokoroStatus.textContent = 'Checking Kokoro model and ONNX providers…';
        try {
            const response = await fetch('/api/tts/kokoro/voices');
            const info = await response.json();
            if (!response.ok || !info.available) throw new Error(info.error || 'Model not found');
            const cuda = info.gpu_available === true;
            if (kokoroStatus) kokoroStatus.style.color = kokoroDevice?.value === 'gpu' && !cuda ? '#dc3545' : '#28a745';
            if (kokoroStatus) kokoroStatus.textContent = `Kokoro ready · ${info.voices.length} voices · CPU${cuda ? ' + CUDA' : ''}${kokoroDevice?.value === 'gpu' && !cuda ? ` · GPU unavailable: ${info.gpu_error || 'CUDA could not start'}` : ''}`;
        } catch (error) {
            if (kokoroStatus) kokoroStatus.style.color = '#dc3545';
            if (kokoroStatus) kokoroStatus.textContent = `Kokoro unavailable: ${error.message}`;
        } finally { testKokoro.disabled = false; }
    };
    const ttsProviderSelect = document.getElementById('tts-provider');
    const mingModelSelect = document.getElementById('ming-model');
    const providerStatus = document.getElementById('tts-provider-status');
    const mingStatus = document.getElementById('ming-install-status');
    const localSpeechUrl = document.getElementById('global-local-tts-url');
    const localSpeechKey = document.getElementById('global-local-tts-key');
    const updateLocalSpeechConnection = () => {
        setGlobalSetting('localTtsBaseUrl', normalizeOpenAICompatibleBase(
            localSpeechUrl.value.trim(), 'http://127.0.0.1:8000/v1'));
        setGlobalSetting('localTtsApiKey', localSpeechKey.value.trim().slice(0,500));
    };
    localSpeechUrl.oninput = updateLocalSpeechConnection;
    localSpeechKey.oninput = updateLocalSpeechConnection;
    localSpeechUrl.onchange = async () => { updateLocalSpeechConnection(); await saveState(); };
    localSpeechKey.onchange = async () => { updateLocalSpeechConnection(); await saveState(); };
    const ttsRequest = async (path, body) => {
        const response = await fetch(path, body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {});
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
        return data;
    };
    const drawTtsStatus = info => {
        const provider = state.globalSettings.ttsProvider;
        document.getElementById('kokoro-provider-settings').hidden = provider !== 'kokoro';
        document.getElementById('ming-provider-settings').hidden = provider !== 'ming';
        document.getElementById('local-provider-tts-settings').hidden = provider !== 'local';
        ttsProviderSelect.value = provider;
        mingModelSelect.value = state.globalSettings.mingModel;
        const kokoroInstalled = info?.kokoro?.installed === true;
        document.getElementById('install-kokoro-btn').hidden = kokoroInstalled;
        document.getElementById('uninstall-kokoro-btn').hidden = info?.kokoro?.managed !== true;
        kokoroStatus.textContent = info?.kokoro?.job?.state === 'installing'
            ? `${info.kokoro.job.step} · ${info.kokoro.job.progress || 0}%`
            : info?.kokoro?.job?.error || (kokoroInstalled
                ? info?.kokoro?.managed ? 'Managed Kokoro is installed.' : 'Existing external Kokoro installation detected and preserved.'
                : 'Kokoro is not installed.');
        const modelInfo = info?.ming?.models?.[state.globalSettings.mingModel] || {};
        document.getElementById('install-ming-btn').hidden = modelInfo.installed === true;
        document.getElementById('uninstall-ming-btn').hidden = modelInfo.installed !== true;
        const selectedJob = provider === 'kokoro' ? info?.kokoro?.job : modelInfo;
        const selectedInstalled = provider === 'kokoro' ? kokoroInstalled : modelInfo.installed === true;
        const stateLabel = selectedJob?.state === 'installing' ? 'Installation running'
            : selectedJob?.state === 'uninstalling' ? 'Uninstallation running'
            : selectedJob?.state === 'error' && !selectedInstalled ? 'Error'
            : selectedInstalled ? info?.ming?.synthesis_running && provider === 'ming' ? 'Starting / generating' : 'Ready'
            : 'Not installed';
        providerStatus.textContent = provider === 'none' ? 'Speech disabled. Installed models are retained.'
            : provider === 'local' ? 'Local Neural TTS selected · connect and test your external speech server below.'
            : `${provider === 'kokoro' ? 'Kokoro' : `Ming ${state.globalSettings.mingModel}`} selected · ${stateLabel}`;
        mingStatus.textContent = modelInfo.state === 'installing'
            ? `${modelInfo.step} · ${modelInfo.progress || 0}%${modelInfo.download_bytes
                ? ` · ${Math.round(modelInfo.downloaded_bytes / 1048576)} / ${Math.round(modelInfo.download_bytes / 1048576)} MiB` : ''}`
            : modelInfo.error || modelInfo.step || (modelInfo.installed ? 'Installed and tested' : 'Not installed. The 0.5B checkpoint requires about 3 GB plus dependencies.');
        return modelInfo.state === 'installing' || info?.kokoro?.job?.state === 'installing';
    };
    const refreshTtsStatus = async () => {
        try {
            const info = await ttsRequest('/api/tts/status');
            setGlobalSetting('ttsProvider', info.provider);
            if (info.model === '0.5b' || info.model === 'tiny') setGlobalSetting('mingModel', info.model);
            const installing = drawTtsStatus(info);
            if (installing) setTimeout(refreshTtsStatus, 1500);
        } catch (error) { providerStatus.textContent = `TTS status unavailable: ${error.message}`; }
    };
    ttsProviderSelect.onchange = async () => {
        const previous = state.globalSettings.ttsProvider;
        try {
            const result = await ttsRequest('/api/tts/select', {provider:ttsProviderSelect.value,
                model:state.globalSettings.mingModel});
            setGlobalSetting('ttsProvider', result.provider);
            stopWorldSpeech();
            if ('speechSynthesis' in window) speechSynthesis.cancel();
            getCompanionActiveAudio()?.pause();
            await saveState();
            await refreshTtsStatus();
            if (state.editingWorld) renderWorldEntities();
        } catch (error) { ttsProviderSelect.value = previous; providerStatus.textContent = error.message; }
    };
    mingModelSelect.onchange = async () => {
        const previous = state.globalSettings.mingModel;
        try {
            const result = await ttsRequest('/api/tts/select', {provider:state.globalSettings.ttsProvider,
                model:mingModelSelect.value});
            setGlobalSetting('mingModel', result.model);
            stopWorldSpeech();
            await saveState();
            await refreshTtsStatus();
            if (state.editingWorld) renderWorldEntities();
        } catch (error) {
            mingModelSelect.value = previous;
            mingStatus.textContent = error.message;
        }
    };
    document.getElementById('install-ming-btn').onclick = async () => {
        if (!confirm(`Install Ming 3.0 ${mingModelSelect.value}? The 0.5B model downloads about 3 GB of weights plus dependencies.`)) return;
        try { await ttsRequest('/api/tts/install',{provider:'ming',model:mingModelSelect.value}); await refreshTtsStatus(); }
        catch (error) { mingStatus.textContent = error.message; }
    };
    document.getElementById('uninstall-ming-btn').onclick = async () => {
        if (!confirm(`Uninstall the managed Ming ${mingModelSelect.value} model? Saved NPC voice profiles are retained.`)) return;
        const deleteProfiles = document.getElementById('delete-ming-profiles').checked;
        if (deleteProfiles && !confirm('Also permanently delete all saved Ming NPC profiles and local reference WAV recordings?')) return;
        try {
            await ttsRequest('/api/tts/uninstall',{provider:'ming',model:mingModelSelect.value});
            if (deleteProfiles) {
                await ttsRequest('/api/tts/ming/purge-references',{});
                await deleteStoredTtsProfiles('ming');
                document.getElementById('delete-ming-profiles').checked = false;
            }
            await refreshTtsStatus();
        }
        catch (error) { mingStatus.textContent = error.message; }
    };
    document.getElementById('install-kokoro-btn').onclick = async () => {
        if (!confirm('Install Kokoro ONNX? This downloads about 355 MB of model files plus isolated dependencies.')) return;
        try { await ttsRequest('/api/tts/install',{provider:'kokoro'}); await refreshTtsStatus(); }
        catch (error) { kokoroStatus.textContent = error.message; }
    };
    document.getElementById('uninstall-kokoro-btn').onclick = async () => {
        if (!confirm('Uninstall only the Kokoro files managed by Horde Studio? External Kokoro installations and saved profiles will be kept.')) return;
        const deleteProfiles = document.getElementById('delete-kokoro-profiles').checked;
        if (deleteProfiles && !confirm('Also permanently delete all saved Kokoro NPC and world voice profiles?')) return;
        try {
            await ttsRequest('/api/tts/uninstall',{provider:'kokoro'});
            if (deleteProfiles) {
                await deleteStoredTtsProfiles('kokoro');
                document.getElementById('delete-kokoro-profiles').checked = false;
            }
            await refreshTtsStatus();
        }
        catch (error) { kokoroStatus.textContent = error.message; }
    };
    void refreshTtsStatus();
    const testLocalImages = document.getElementById('test-local-image-engines-btn');
    if (testLocalImages) testLocalImages.onclick = async () => {
        const result = document.getElementById('local-image-engines-result');
        testLocalImages.disabled = true;
        if (result) result.textContent = 'Checking ComfyUI and the OpenAI-compatible image server through the local bridge…';
        try {
            const status = await mcpBridgeRequest('/local-image/status', {
                method: 'POST',
                body: {
                    comfyBaseUrl: document.getElementById('global-comfy-url').value,
                    imageBaseUrl: document.getElementById('global-local-image-url').value,
                    imageApiKey: document.getElementById('global-local-image-key').value
                },
                timeoutMs: 20000
            });
            if (result) result.textContent =
                `ComfyUI: ${status.comfy ? 'online' : 'not running or unreachable'} · OpenAI-compatible image server: ${status.openaiImage ? 'online' : 'not running or unreachable'}`;
        } catch (error) {
            if (result) result.textContent = error.message;
        } finally {
            testLocalImages.disabled = false;
        }
    };

    document.getElementById('open-maps-setup').onclick=()=>vhMapsSetup();

    const testMcpBridgeBtn = document.getElementById('test-mcp-bridge-btn');
    if (testMcpBridgeBtn) testMcpBridgeBtn.onclick = async () => {
        testMcpBridgeBtn.disabled = true;
        await refreshMcpSettingsStatus({ announce: true });
        testMcpBridgeBtn.disabled = false;
    };
    document.querySelectorAll('[data-mcp-connect]').forEach(button => {
        button.onclick = () => connectMcpProvider(button.dataset.mcpConnect, button);
    });

    // 🔌 Local connection tester — distinguishes "server down" from "CORS blocked"
    const testBtn = document.getElementById('test-local-conn-btn');
    if (testBtn) testBtn.onclick = async () => {
        const res = document.getElementById('local-conn-result');
        let base = (document.getElementById('global-local-url').value.trim() || 'http://localhost:11434/v1').replace(/\/+$/, '');
        if (/^https?:\/\/[^\/]+$/.test(base)) base += '/v1';
        res.innerHTML = `Testing <code>${escapeHTML(base)}</code> ...`;
        testBtn.disabled = true;
        // Non-loopback host? The app's CSP allowlist only covers localhost/127.0.0.1/::1.
        const hostPart = base.replace(/^https?:\/\//, '').split(/[:/]/)[0];
        const isLoopback = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostPart);
        if (!isLoopback) {
            res.innerHTML = `⚠️ <b>${escapeHTML(hostPart)}</b> is not a loopback address. The app's security policy (CSP) only permits <code>localhost</code> / <code>127.0.0.1</code> by default — a model on another machine is blocked at the browser level.<br>Run the model on this machine, or add <code>http://${escapeHTML(hostPart)}:*</code> to the <code>connect-src</code> in index.html. Testing anyway...`;
        }
        try {
            // Mirror real requests: omit Authorization entirely when no key, so
            // the test reproduces the actual chat request's CORS behavior.
            const key = document.getElementById('global-local-key').value.trim();
            const r = await fetch(base + '/models', { headers: key ? { 'Authorization': `Bearer ${key}` } : {} });
            if (!r.ok) {
                res.innerHTML = `⚠️ Server reachable but responded HTTP ${r.status}. Check the URL — it should be the OpenAI-compatible base ending in <code>/v1</code>.`;
                return;
            }
            const data = await r.json().catch(() => null);
            const models = data && Array.isArray(data.data) ? data.data.map(m => m.id) : [];
            res.innerHTML = models.length
                ? `✅ <b>Connected.</b> ${models.length} model${models.length === 1 ? '' : 's'}: ${escapeHTML(models.slice(0, 3).join(', '))}${models.length > 3 ? '…' : ''}<br>Set one of these as your Default Model.`
                : `✅ Connected, but the server lists no models — load one in your server app first.`;
        } catch (e) {
            // The decisive probe: a no-cors request succeeds (opaquely) when the
            // server is up but refuses cross-origin — i.e. the CORS case.
            let verdict;
            try {
                await fetch(base + '/models', { mode: 'no-cors' });
                verdict = `🚫 <b>Server is running but blocks browser requests (CORS).</b><br>
                    · LM Studio: Developer → Server → enable <b>CORS</b><br>
                    · Ollama: start with <code>OLLAMA_ORIGINS="*"</code><br>
                    · llama.cpp: add <code>--cors</code> equivalent flags`;
            } catch (e2) {
                if (location.protocol === 'file:') {
                    // Not the server's fault: browsers block requests from
                    // file:// pages (origin "null" = insecure context) into the
                    // private network — Private Network Access rules. CORS
                    // settings on the server cannot fix this.
                    verdict = `🛑 <b>Your browser is blocking this page from talking to localhost.</b><br>
                        Horde Studio is open as a <code>file://</code> page — Chrome/Edge treat that as an insecure origin and refuse it access to local servers (Private Network Access), no matter what CORS settings the server has. <b>LM Studio / Ollama are fine.</b><br><br>
                        <b>Fix (one command):</b> serve the app over http instead of opening the file:<br>
                        <code id="serve-cmd">cd "path/to/horde-studio" && python3 -m http.server 8000</code>
                        <button id="copy-serve-cmd" class="tool-btn" style="font-size:0.7rem; margin-left:6px;">📋 Copy</button><br>
                        …then open <code>http://localhost:8000</code> and everything local will connect.`;
                } else {
                    verdict = `❌ <b>Cannot reach the server.</b> Is it running at <code>${escapeHTML(base)}</code>? Check the port, and that the server hasn't stopped.`;
                }
            }
            res.innerHTML = verdict;
            const copyBtn = document.getElementById('copy-serve-cmd');
            if (copyBtn) copyBtn.onclick = () => {
                navigator.clipboard.writeText('python3 -m http.server 8000').then(() => showToast('Command copied — run it in the app folder', 'success'));
            };
        } finally {
            testBtn.disabled = false;
        }
    };

    // --- Full Backup / Restore ---
    const backupBtn = document.getElementById('backup-all-btn');
    if (backupBtn) backupBtn.onclick = () => exportFullBackup().catch(error => showToast(error.message, 'error'));
    const backupMemoryBtn = document.getElementById('backup-memory-btn');
    if (backupMemoryBtn) backupMemoryBtn.onclick = () => exportEmergencyMemoryBackup().catch(error => showToast(error.message, 'error'));

    const restoreBtn = document.getElementById('restore-all-btn');
    const restoreInput = document.getElementById('restore-all-input');
    if (restoreBtn && restoreInput) {
        restoreBtn.onclick = () => restoreInput.click();
        restoreInput.onchange = (e) => {
            const file = e.target.files[0];
            if (file) importFullBackup(file);
            restoreInput.value = '';
        };
    }
}

function showGlobalSettings() {
    const modal = document.getElementById('modal-overlay');
    modal?.classList.remove('show-welcome');
    modal?.setAttribute('aria-labelledby', 'settings-modal-title');
    const welcome = document.getElementById('welcome');
    if (welcome) welcome.hidden = true;
    if (modal) {
        modal.classList.remove('hidden');
        const settingsSearch = document.getElementById('settings-search-input');
        if (settingsSearch) settingsSearch.value = '';
        const settingsShortcut = document.getElementById('settings-search-shortcut');
        if (settingsShortcut) settingsShortcut.textContent = /mac/i.test(navigator.platform || '') ? '⌘ K' : 'Ctrl K';
        activateSettingsSection(activeSettingsSection, { clearSearch: false, scroll: false });
        document.getElementById('global-api-key').value = state.apiKey;
        document.getElementById('global-gptproto-key').value = state.gptprotoApiKey;
        document.getElementById('global-evolink-key').value = state.evolinkApiKey;
        document.getElementById('global-wavespeed-key').value = state.wavespeedApiKey;
        document.getElementById('global-fal-key').value = state.falApiKey;
        document.getElementById('global-hotapi-key').value = state.hotapiApiKey;
        document.getElementById('global-fal-rate-480').value = String(state.globalSettings.falRate480 ?? 0.05);
        document.getElementById('global-fal-rate-768').value = String(state.globalSettings.falRate768 ?? 0.08);
        document.getElementById('global-fal-safety-checker').checked = state.globalSettings.falSafetyChecker !== false;
        document.getElementById('global-evolink-url').value = state.globalSettings.evolinkBaseUrl || 'https://api.evolink.ai/v1';
        document.getElementById('global-wavespeed-url').value = state.globalSettings.wavespeedBaseUrl || 'https://api.wavespeed.ai/api/v3';
        document.getElementById('global-nanogpt-key').value = state.nanogptApiKey;
        document.getElementById('global-nvidia-key').value = state.nvidiaApiKey;
        document.getElementById('global-bedrock-key').value = state.bedrockApiKey;
        document.getElementById('global-horde-key').value = state.hordeApiKey || '';
        document.getElementById('global-custom-api-key').value = state.customApiKey;
        document.getElementById('global-bedrock-region').value = normalizedBedrockRegion(state.globalSettings.bedrockRegion);
        document.getElementById('global-bedrock-base-url').value = state.globalSettings.bedrockBaseUrl || '';
        document.getElementById('global-custom-provider-name').value = state.globalSettings.customProviderName || 'Custom API';
        document.getElementById('global-custom-base-url').value = state.globalSettings.customBaseUrl || '';
        document.getElementById('global-custom-headers').value = state.customHeaders || '';
        document.getElementById('remember-api-key').checked = !!state.globalSettings.rememberApiKey;
        document.getElementById('global-slop-stripper').checked = !!state.globalSettings.slopStripper;
        document.getElementById('global-immersion-mode').checked = state.globalSettings.immersionMode !== false;
        document.getElementById('global-default-model').value = state.globalSettings.defaultModel;
        const provider = TEXT_PROVIDER_IDS.includes(state.globalSettings.apiProvider)
            ? state.globalSettings.apiProvider : 'openrouter';
        document.getElementById('global-api-provider').value = provider;
        refreshSettingsProviderCards(provider);
        document.getElementById('horde-provider-fields').style.display = provider === 'horde' ? 'block' : 'none';
        document.getElementById('global-local-url').value = state.globalSettings.localBaseUrl || '';
        document.getElementById('global-local-key').value = state.globalSettings.localApiKey || '';
        document.getElementById('global-local-generation-timeout').value = String(
            state.globalSettings.localGenerationTimeoutSeconds ?? 300);
        document.getElementById('global-embedding-url').value = state.globalSettings.embeddingBaseUrl || '';
        document.getElementById('global-embedding-key').value = state.globalSettings.embeddingApiKey || '';
        document.getElementById('global-embedding-model').value = state.globalSettings.embeddingModel || '';
        document.getElementById('global-local-tts-url').value = state.globalSettings.localTtsBaseUrl || 'http://127.0.0.1:8000/v1';
        document.getElementById('global-local-tts-key').value = state.globalSettings.localTtsApiKey || '';
        document.getElementById('global-mcp-bridge-url').value = state.globalSettings.mcpBridgeUrl || HORDE_MCP_BRIDGE_DEFAULT;
        document.getElementById('global-companion-always-on').checked = state.globalSettings.companionAlwaysOnEnabled === true;
        document.getElementById('global-always-on-messages').checked = state.globalSettings.companionAlwaysOnMessages !== false;
        document.getElementById('global-always-on-social').checked = state.globalSettings.companionAlwaysOnSocial !== false;
        document.getElementById('global-always-on-daily-limit').value = state.globalSettings.companionAlwaysOnDailyLimit || 6;
        document.getElementById('global-always-on-minimum-minutes').value = state.globalSettings.companionAlwaysOnMinimumMinutes || 120;
        renderCompanionAlwaysOnStatus();
        document.getElementById('global-local-image-url').value = state.globalSettings.localImageBaseUrl || 'http://127.0.0.1:7860/v1';
        document.getElementById('global-local-image-path').value = state.globalSettings.localImagePath || '/images/generations';
        document.getElementById('global-local-image-key').value = state.globalSettings.localImageApiKey || '';
        document.getElementById('global-comfy-url').value = state.globalSettings.comfyUiBaseUrl || 'http://127.0.0.1:8188';
        renderComfyWorkflowProfileControls();
        const platformBadge = document.getElementById('launcher-platform-badge');
        const launcherCommand = document.getElementById('launcher-command');
        const platform = String(navigator.userAgentData?.platform || navigator.platform || '').toLowerCase();
        if (platformBadge) platformBadge.textContent = /win/.test(platform)
            ? 'Windows' : /mac/.test(platform) ? 'macOS' : /linux|cros/.test(platform) ? 'Linux / Chromebook' : 'Universal Python';
        if (launcherCommand) launcherCommand.textContent = /win/.test(platform)
            ? 'Start Horde Studio.bat'
            : /mac/.test(platform)
                ? 'Start Horde Studio.command'
                : './start-horde-studio.sh';
        const isLocal = provider === 'local';
        document.getElementById('local-provider-fields').style.display = isLocal ? 'block' : 'none';
        document.getElementById('openrouter-key-block').style.display = 'block';
        document.getElementById('gptproto-key-block').style.display = 'block';
        document.getElementById('nanogpt-key-block').style.display = 'block';
        document.getElementById('nvidia-key-block').style.display = 'block';
        document.getElementById('bedrock-key-block').style.display = 'block';
        document.getElementById('custom-provider-block').style.display = 'block';
        document.getElementById('cloud-key-storage-block').style.display = 'block';
        // file:// pages can't reach localhost in Chromium (Private Network
        // Access) — warn before the user wastes time on server-side CORS
        const fpWarn = document.getElementById('file-protocol-warning');
        if (fpWarn) fpWarn.style.display = (isLocal && location.protocol === 'file:') ? 'block' : 'none';
        
        document.getElementById('edit-font-size').value = state.globalSettings.editFontSize || 15;
        document.getElementById('edit-font-color').value = state.globalSettings.editFontColor || '#ffffff';
        document.getElementById('edit-font-color-text').value = state.globalSettings.editFontColor || '#ffffff';
        document.getElementById('edit-bg-color').value = state.globalSettings.editBgColor || '#2b2b36';
        document.getElementById('edit-bg-color-text').value = state.globalSettings.editBgColor || '#2b2b36';

        // Load memory sensitivity defaults/current values
        const thresh = state.globalSettings.memoryThreshold !== undefined ? state.globalSettings.memoryThreshold : 0.35;
        const topk = state.globalSettings.memoryTopK !== undefined ? state.globalSettings.memoryTopK : 8;
        
        document.getElementById('global-memory-threshold').value = thresh;
        document.getElementById('global-memory-threshold-val').textContent = parseFloat(thresh).toFixed(2);
        document.getElementById('global-memory-topk').value = topk;
        document.getElementById('global-memory-topk-val').textContent = topk;
        document.getElementById('global-consolidation-model').value = state.globalSettings.consolidationModel || 'google/gemini-flash-1.5-8b';
        refreshMcpSettingsStatus();
    }
}

function hideGlobalSettings() {
    const modal = document.getElementById('modal-overlay');
    if (modal) modal.classList.add('hidden');
}

    return Object.freeze({
        activateSettingsSection,
        searchSettings,
        setupSettingsNavigation,
        refreshSettingsProviderCards,
        refreshMcpSettingsStatus,
        connectMcpProvider,
        setupGlobalSettings,
        showGlobalSettings,
        hideGlobalSettings,
    });
}
const api = Object.freeze({ create });
root.HordeSettingsUI = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
