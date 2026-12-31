/* Character and preset editor implementation, relocated from app.js (Phase 4.5b). */
(function (root) {
'use strict';
function create(ports) {
    const {
        state,
        saveState,
        showToast,
        escapeHTML,
        isPlainObject,
        normalizeUploadedImage,
        showConfirmModal,
        switchView,
        saveWorld,
        validatePresetData,
        getAllPresets,
        isPresetPromptEnabled,
        skipFreakyWorldMechanic,
        openRouterModels,
        chatModelInputModalities,
        getOpenRouterModels,
        HordeVectorMemory,
        getEmbedding,
        normalizeChatMemoryRecord,
        setupVectorMemoryViewerEvents,
        normalizeChatHudConfig,
        renderChatHudEditor,
        configureContextSliderForModel,
        updateContextSliderUI,
        updatePresetCompatibilityHint,
        summarizeStory,
        exportNexus,
        importNexus,
        openRoomStudio,
        chatTurnInProgress,
        generationController,
    } = ports;
function setupStudioTabs() {
    const tabs = document.querySelectorAll('#studio-view .studio-tab');
    const panels = document.querySelectorAll('#studio-view .studio-panel');
    const picker = document.getElementById('chat-studio-section');
    picker.replaceChildren(...Array.from(tabs, tab => new Option(tab.textContent.trim(), tab.dataset.tab)));
    picker.onchange = () => Array.from(tabs).find(tab => tab.dataset.tab === picker.value)?.click();

    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove('active'));
            panels.forEach(p => p.classList.add('hidden'));
            tab.classList.add('active');
            picker.value = tab.dataset.tab;
            const scroller = document.querySelector('#studio-view .studio-content-wrap');
            if (scroller) scroller.scrollTop = 0;
            const target = document.getElementById(`tab-${tab.dataset.tab}`);
            if (target) target.classList.remove('hidden');
        };
    });
    document.querySelectorAll('[data-chat-studio-target]').forEach(button => {
        button.onclick = () => document.querySelector(`#studio-view .studio-tab[data-tab="${button.dataset.chatStudioTarget}"]`)?.click();
    });
}

function setupStudioLogic() {
    const profileUpload = document.getElementById('profile-upload-area');
    const profileInput = document.getElementById('profile-input');
    const profilePreview = document.getElementById('profile-preview');

    profileUpload.onclick = () => profileInput.click();
    profileInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            const optimized = await normalizeUploadedImage(file, 512, 0.8);
            state.editingChar.avatar = optimized;
            profilePreview.innerHTML = `<img src="${optimized}">`;
        } catch (error) {
            showToast(`Image upload failed: ${error.message}`, 'error');
        } finally { e.target.value = ''; }
    };

    const bgInput = document.getElementById('bg-input');
    const bgStatus = document.getElementById('bg-file-status');
    bgInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (bgStatus) bgStatus.textContent = `Processing ${file.name}…`;
        try {
            const optimized = await normalizeUploadedImage(file, 1280, 0.7);
            state.editingChar.bg = optimized;
            if (bgStatus) bgStatus.textContent = `${file.name} · ready`;
            showToast('Background image normalized and ready.', 'success');
        } catch (error) {
            if (bgStatus) bgStatus.textContent = 'Upload failed — choose another image';
            showToast(`Image upload failed: ${error.message}`, 'error');
        } finally { e.target.value = ''; }
    };

    document.getElementById('studio-name').oninput = updateTokenCount;
    document.getElementById('studio-prompt').oninput = updateTokenCount;
    document.getElementById('studio-intro').oninput = updateTokenCount;
    document.getElementById('studio-system-prompt').oninput = updateTokenCount;
    document.getElementById('studio-personality').oninput = updateTokenCount;
    document.getElementById('studio-scenario').oninput = updateTokenCount;
    document.getElementById('studio-chat-hud-enabled').onchange = event => {
        state.editingChar.chatHud = normalizeChatHudConfig({ ...state.editingChar.chatHud, enabled: event.target.checked });
        renderChatHudEditor();
    };
    ['title', 'controller', 'brief'].forEach(field => {
        document.getElementById(`studio-chat-hud-${field}`).onchange = event => {
            state.editingChar.chatHud[field] = event.target.value;
        };
    });
    document.getElementById('studio-chat-hud-manual').onchange = event => { state.editingChar.chatHud.allowManual = event.target.checked; };
    const meterSets = [
        ['Relationship', [
            ['trust', 'Trust', 30, '#62CDAC', 'Keep a promise or share something at a personal cost to gain trust. Break a confidence to lose it.'],
            ['closeness', 'Closeness', 20, '#CF9CF7', 'Grow through time spent together and mutual support. Respect personal boundaries.'],
            ['tension', 'Tension', 10, '#FF9B78', 'Raise during conflict. Lower only when the disagreement eases or is addressed.']
        ]],
        ['Mystery', [
            ['suspicion', 'Suspicion', 15, '#E9B261', 'Raise when a contradiction is noticed. Lower after a credible explanation.'],
            ['evidence', 'Evidence', 0, '#68CDE5', 'Increase only when a clue is corroborated. Reduce if the evidence is disproved.']
        ]],
        ['Survival', [
            ['health', 'Health', 100, '#79D099', 'Change only for injuries, illness or actual recovery.'],
            ['stamina', 'Stamina', 80, '#78A8FF', 'Spend on sustained effort. Recover with food or rest.'],
            ['supplies', 'Supplies', 60, '#F5AC77', 'Count supplies acquired or used. Talking about them alone changes nothing.']
        ]]
    ];
    const starters = document.getElementById('chat-meter-presets');
    for (const [name, rows] of meterSets) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tool-btn';
        const label = document.createElement('strong');
        label.textContent = name;
        const detail = document.createElement('span');
        detail.textContent = rows.map(row => row[1]).join(' · ');
        button.append(label, detail);
        starters.appendChild(button);
        button.onclick = () => {
            const config = normalizeChatHudConfig(state.editingChar.chatHud);
            const additions = rows.filter(([id, title]) => !config.meters.some(m => m.id === id ||
                m.label.toLowerCase() === title.toLowerCase()));
            if (config.meters.length + additions.length > 8)
                return showToast('This set would exceed eight meters. Remove a meter first.', 'info');
            additions.forEach(([id, label, initial, color, guidance]) =>
                config.meters.push({ id, label, min: 0, max: 100, initial, color, guidance }));
            config.enabled = true;
            state.editingChar.chatHud = config;
            renderChatHudEditor();
            showToast(additions.length ? name + ' meters added to this draft.' : 'These meters are already in the draft.', 'info');
        };
    }
    document.getElementById('studio-add-chat-meter').onclick = () => {
        state.editingChar.chatHud = normalizeChatHudConfig(state.editingChar.chatHud);
        if (state.editingChar.chatHud.meters.length >= 8) return showToast('A chat HUD supports up to eight meters.', 'info');
        state.editingChar.chatHud.enabled = true;
        const index = state.editingChar.chatHud.meters.length + 1;
        state.editingChar.chatHud.meters.push({ id: `meter_${index}`, label: `Meter ${index}`, min: 0, max: 100, initial: 50, color: '#E63946', guidance: '' });
        renderChatHudEditor();
        document.querySelector('#studio-chat-hud-meter-list > :last-child [data-field="label"]')?.select();
    };

    document.querySelectorAll('input[name="studio_mode"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const isStructured = e.target.value === 'structured';
            document.getElementById('studio-advanced-mode').classList.toggle('hidden', isStructured);
            document.getElementById('studio-structured-mode').classList.toggle('hidden', !isStructured);
            if (state.editingChar) state.editingChar.studioMode = e.target.value;
            updateTokenCount();
        });
    });

    document.getElementById('fetch-model-btn').onclick = fetchModelSettings;
    document.getElementById('save-studio-btn').onclick = saveStudioCharacter;
    document.getElementById('save-chat-studio-btn').onclick = async () => {
        const saved = await saveStudioCharacter();
        if (!saved || !state.editingChar?.id) return;
        state.activeCharId = state.editingChar.id;
        state.activeRoomId = null;
        switchView('chat');
    };
    document.getElementById('close-chat-studio-btn').onclick = () => switchView('library');
    document.getElementById('delete-char-btn').onclick = () => {
        if (!state.editingChar) return;
        showConfirmModal('Delete Character', `Permanently delete ${state.editingChar.name}?`, async () => {
            if (chatTurnInProgress() || generationController()) return showToast('Wait for the current reply or stop it before changing chat history.', 'info');
            const idx = state.characters.findIndex(c => c.id === state.editingChar.id);
            if (idx !== -1) {
                state.characters.splice(idx, 1);
                delete state.chats[state.editingChar.id];
                await saveState();
                state.editingChar = null;
                state.activeCharId = null;
                switchView('library');
                showToast('Character Deleted', 'success');
            }
        });
    };
    document.getElementById('add-lore-btn').onclick = addLoreEntry;
    document.getElementById('add-memory-btn').onclick = addMemoryBlock;
    document.getElementById('summarize-memory-btn').onclick = summarizeStory;
    document.getElementById('export-nexus-btn').onclick = exportNexus;
    document.getElementById('import-nexus-btn').onclick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.nexus, .json, .png, image/png';
        input.onchange = importNexus;
        input.click();
    };

    document.getElementById('edit-chat-hud').onclick = () => {
        if (!state.activeCharId || state.activeRoomId) return;
        editCharacter(state.activeCharId);
        switchView('studio');
        document.querySelector('#studio-view .studio-tab[data-tab="hud"]').click();
        document.getElementById('studio-chat-hud-enabled').focus();
    };
    document.getElementById('open-in-studio-btn').onclick = () => {
        if (state.activeCharId) {
            editCharacter(state.activeCharId);
            switchView('studio');
        } else if (state.activeRoomId) {
            openRoomStudio(state.activeRoomId);
        }
    };

    const unlockBtn = document.getElementById('unlock-all-params-btn');
    if (unlockBtn) {
        unlockBtn.onclick = () => {
            updateReasoningVisibility([], '', true);
            showToast('All parameters unlocked for this session.', 'success');
        };
    }

    // Initialize Vector Memory Viewer Events
    setupVectorMemoryViewerEvents();
}

function updateTokenCount() {
    const name = document.getElementById('studio-name').value;
    const mode = state.editingChar?.studioMode || 'advanced';
    let prompt = '';
    if (mode === 'structured') {
        prompt = document.getElementById('studio-system-prompt').value + 
                 document.getElementById('studio-personality').value + 
                 document.getElementById('studio-scenario').value;
    } else {
        prompt = document.getElementById('studio-prompt').value;
    }
    const intro = document.getElementById('studio-intro').value;
    const lore = (state.editingChar?.lorebook || []).map(l => l.keyword + l.text).join('');
    
    const total = name.length + prompt.length + intro.length + lore.length;
    // Use the same chars/3.5 estimate as context truncation & world studio for consistency
    document.getElementById('studio-token-count').textContent = Math.ceil(total / 3.5).toLocaleString();
}

async function fetchModelData(modelId, prefix, targetObj) {
    if (!modelId) return showToast('Please enter a Model ID first.', 'error');
    
    const btn = document.getElementById(prefix + 'fetch-btn') || 
                document.getElementById('fetch-' + prefix + 'model-btn') ||
                document.getElementById(prefix === 'w-' ? 'w-fetch-model-btn' : 'fetch-model-btn');
                
    const oldText = btn ? btn.textContent : '';
    if (btn) {
        btn.textContent = 'Fetching...';
        btn.disabled = true;
    }

    const inputId = prefix === 'w-' ? 'w-studio-model' : `${prefix}model`;
    const editingObject = () => prefix === 'w-' ? state.editingWorld
        : prefix === 'room-' ? state.editingRoom : state.editingChar;
    const contextId = prefix === 'w-' ? 'w-studio-context-size' : `${prefix}context-size`;
    try {
        const models = await getOpenRouterModels();
        const matchingModel = models.find(m => m.id === modelId);
        if ((targetObj && editingObject() !== targetObj)
            || document.getElementById(inputId)?.value.trim() !== modelId) return null;
        configureContextSliderForModel(contextId, modelId);
        updateContextSliderUI(contextId, `${contextId}-val`, `${contextId}-badge`);
        if (matchingModel) {
            // Store supported parameters
            const supportedParams = matchingModel.supported_parameters || [];
            if (targetObj) {
                targetObj.supportedParams = supportedParams;
                targetObj.modelInputModalities = Array.isArray(matchingModel?.architecture?.input_modalities)
                    ? matchingModel.architecture.input_modalities.map(value => String(value).toLowerCase()) : ['text'];
                targetObj.modelOutputModalities = Array.isArray(matchingModel?.architecture?.output_modalities)
                    ? matchingModel.architecture.output_modalities.map(value => String(value).toLowerCase()) : ['text'];
            }

            // Update UI
            populateModelInfoCard(matchingModel, prefix);
            updateReasoningVisibility(supportedParams, modelId, false, prefix);
            if (targetObj === state.editingChar) updateChatCreatorCapabilityStatus(targetObj);

            showToast(`Model verified: ${matchingModel.name}`, 'success');
            return matchingModel;
        } else {
            showToast('This model is not listed by the selected provider. You can still save its exact ID.', 'info');
            const card = document.getElementById(prefix + 'model-info-card') || 
                         document.getElementById(prefix === 'w-' ? 'w-model-info-card' : 'model-info-card');
            if (card) card.classList.add('hidden');
            const reasoning = document.getElementById(prefix + 'reasoning-section') || 
                              document.getElementById(prefix === 'w-' ? 'w-reasoning-section' : 'reasoning-section');
            if (reasoning) reasoning.classList.add('hidden');
        }
    } catch (err) {
        showToast('Fetch failed: ' + err.message, 'error');
    } finally {
        if (btn) {
            btn.textContent = oldText;
            btn.disabled = false;
        }
    }
    return null;
}

async function fetchModelSettings() {
    const modelInput = document.getElementById('studio-model').value.trim();
    await fetchModelData(modelInput || state.globalSettings.defaultModel, 'studio-', state.editingChar);
}

async function fetchRoomModelSettings() {
    const modelInput = document.getElementById('room-model').value.trim();
    await fetchModelData(modelInput, 'room-', state.editingRoom);
}

function getModelInfoElements(prefix) {
    let card, nameEl, idEl, badge, detailsContext, detailsPrice, detailsTools, detailsJson, badges, paramsList;

    if (prefix === 'w-' || prefix === 'w-studio-') {
        card = document.getElementById('w-model-info-card');
        nameEl = document.getElementById('w-model-info-name');
        idEl = document.getElementById('w-model-info-id');
        badge = document.getElementById('w-model-verification-badge');
        detailsContext = document.getElementById('w-model-detail-context');
        detailsPrice = document.getElementById('w-model-detail-price');
        detailsTools = document.getElementById('w-model-detail-tools');
        detailsJson = document.getElementById('w-model-detail-json');
        badges = document.getElementById('w-model-info-badges');
        paramsList = document.getElementById('w-model-info-params-list');
    } else {
        card = document.getElementById('model-info-card');
        nameEl = document.getElementById('model-info-name');
        idEl = document.getElementById('model-info-id');
        badge = document.getElementById('model-verification-badge');
        detailsContext = document.getElementById('model-detail-context');
        detailsPrice = document.getElementById('model-detail-price');
        detailsTools = document.getElementById('model-detail-tools');
        detailsJson = document.getElementById('model-detail-json');
        badges = document.getElementById('model-info-badges');
        paramsList = document.getElementById('model-info-params-list');
    }

    return { card, nameEl, idEl, badge, detailsContext, detailsPrice, detailsTools, detailsJson, badges, paramsList };
}

function populateModelInfoCard(model, prefix = '') {
    const els = getModelInfoElements(prefix);
    if (!els.card) return;
    els.card.classList.remove('hidden');

    if (els.nameEl) els.nameEl.textContent = model.name || model.id;
    if (els.idEl) els.idEl.textContent = model.id;

    // Run dynamic verification layer
    if (els.badge) {
        const context = Number(model.context_length) || 0;
        const params = model.supported_parameters || [];
        const pricing = model.pricing || {};
        const promptPrice = Number.isFinite(parseFloat(pricing.prompt)) ? (parseFloat(pricing.prompt) * 1000000).toFixed(2) : '—';
        const completionPrice = Number.isFinite(parseFloat(pricing.completion)) ? (parseFloat(pricing.completion) * 1000000).toFixed(2) : '—';

        const hasTools = params.includes('tools') || params.includes('tool_choice');
        const hasJson = params.includes('response_format') || params.includes('structured_outputs');

        if (els.detailsContext) els.detailsContext.textContent = context
            ? `👁️ Context: ${Math.round(context / 1000)}k tokens` : '❓ Context: —';
        if (els.detailsPrice) els.detailsPrice.textContent = `💰 $${promptPrice} / $${completionPrice} (per M)`;

        if (els.detailsTools) {
            if (hasTools) {
                els.detailsTools.textContent = "✅ Tool Calling";
                els.detailsTools.className = "verification-detail-item supported";
            } else {
                els.detailsTools.textContent = "❌ Tool Calling";
                els.detailsTools.className = "verification-detail-item unsupported";
            }
        }

        if (els.detailsJson) {
            if (hasJson) {
                els.detailsJson.textContent = "✅ Structured JSON";
                els.detailsJson.className = "verification-detail-item supported";
            } else {
                els.detailsJson.textContent = "❌ Structured JSON";
                els.detailsJson.className = "verification-detail-item unsupported";
            }
        }

        // Tier Grade Styling
        els.card.classList.remove('tier-elite', 'tier-capable', 'tier-weak');
        if (hasTools && hasJson && context >= 32000) {
            els.badge.textContent = "Elite Agent (Class S)";
            els.badge.className = "verification-badge badge-elite";
            els.card.classList.add('tier-elite');
        } else if (hasTools || hasJson) {
            els.badge.textContent = "Capable (Class A)";
            els.badge.className = "verification-badge badge-capable";
            els.card.classList.add('tier-capable');
        } else {
            els.badge.textContent = "Not Recommended (Class C)";
            els.badge.className = "verification-badge badge-weak";
            els.card.classList.add('tier-weak');
        }
    }

    if (els.badges) {
        els.badges.innerHTML = '';
        const supportedParams = model.supported_parameters || [];
        if (supportedParams.includes('reasoning')) {
            els.badges.innerHTML += '<span class="model-badge model-badge-reasoning">🧠 Reasoning</span>';
        }
        if (model.architecture?.input_modalities?.includes('image')) {
            els.badges.innerHTML += '<span class="model-badge model-badge-vision">👁 Vision</span>';
        }
        if (model.top_provider?.is_moderated) {
            els.badges.innerHTML += '<span class="model-badge model-badge-moderated">Moderated</span>';
        } else {
            els.badges.innerHTML += '<span class="model-badge model-badge-unmoderated">Unmoderated</span>';
        }
    }

    if (els.paramsList) {
        els.paramsList.innerHTML = '';
        const supportedParams = model.supported_parameters || [];
        const relevantParams = ['temperature', 'top_p', 'top_k', 'min_p', 'frequency_penalty', 'presence_penalty', 'repetition_penalty', 'max_tokens', 'reasoning', 'reasoning_effort', 'include_reasoning', 'seed', 'stop'];
        relevantParams.forEach(p => {
            const tag = document.createElement('span');
            tag.className = 'model-param-tag' + (supportedParams.includes(p) ? ' active' : ' unsupported');
            tag.textContent = p;
            els.paramsList.appendChild(tag);
        });
    }
}

function updateReasoningVisibility(supportedParams, modelId = '', forceShow = false, prefix = '') {
    const reasoningSection = document.getElementById(prefix + 'reasoning-section');
    const effortRow = document.getElementById(prefix + 'reasoning-effort-row');
    if (!reasoningSection || !effortRow) return;

    if (forceShow) {
        reasoningSection.classList.remove('hidden');
        effortRow.classList.remove('hidden');
        effortRow.style.display = 'flex';
        return;
    }

    const lowerId = (modelId || '').toLowerCase();
    const reasoningKeywords = ['deepseek', 'r1', 'v3', 'v4', 'o1', 'o3', 'o4', 'aion', 'reason', 'think', 'thought', 'qwq', 'kimi', 'minimax'];
    
    const isReasoningModel = supportedParams.includes('reasoning') || 
                            supportedParams.includes('reasoning_effort') ||
                            reasoningKeywords.some(k => lowerId.includes(k));

    if (isReasoningModel) {
        reasoningSection.classList.remove('hidden');
    } else {
        reasoningSection.classList.add('hidden');
    }

    if (supportedParams.includes('reasoning_effort') || isReasoningModel) {
        effortRow.classList.remove('hidden');
        effortRow.style.display = 'flex';
    } else {
        effortRow.classList.add('hidden');
        effortRow.style.display = 'none';
    }
}

function normalizeChatCreatorCapabilities(raw) {
    const value = isPlainObject(raw) ? raw : {};
    return {
        imageUpload: value.imageUpload === true,
        pdfUpload: value.pdfUpload === true,
        audioUpload: value.audioUpload === true,
        videoUpload: value.videoUpload === true,
        webSearch: value.webSearch === true,
        imageGeneration: value.imageGeneration === true,
        imageProvider: ['inherit', 'openrouter', 'gptproto', 'nanogpt', 'horde', 'fal', 'local'].includes(value.imageProvider)
            ? value.imageProvider : 'inherit',
        imageModel: String(value.imageModel || '').trim().slice(0, 500)
    };
}

function loadChatCreatorCapabilityControls(character) {
    if (!character) return;
    const capability = normalizeChatCreatorCapabilities(character.chatCapabilities);
    character.chatCapabilities = capability;
    const fieldMap = {
        'studio-chat-image-upload': 'imageUpload',
        'studio-chat-pdf-upload': 'pdfUpload',
        'studio-chat-audio-upload': 'audioUpload',
        'studio-chat-video-upload': 'videoUpload',
        'studio-chat-web-search': 'webSearch',
        'studio-chat-image-generation': 'imageGeneration'
    };
    Object.entries(fieldMap).forEach(([id, key]) => {
        const input = document.getElementById(id);
        if (input) input.checked = capability[key];
    });
    const provider = document.getElementById('studio-chat-image-provider');
    const model = document.getElementById('studio-chat-image-model');
    if (provider) provider.value = capability.imageProvider;
    if (model) model.value = capability.imageModel;
    const settings = document.getElementById('studio-chat-image-generation-settings');
    settings?.classList.toggle('hidden', !capability.imageGeneration);
    const preview = () => {
        const draft = { ...character, chatCapabilities: chatCreatorCapabilityValuesFromControls() };
        settings?.classList.toggle('hidden', !draft.chatCapabilities.imageGeneration);
        updateChatCreatorCapabilityStatus(draft);
    };
    [...Object.keys(fieldMap), 'studio-chat-image-provider', 'studio-chat-image-model'].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.oninput = preview;
    });
    updateChatCreatorCapabilityStatus(character);
}

function chatCreatorCapabilityValuesFromControls() {
    const checked = id => document.getElementById(id)?.checked === true;
    return normalizeChatCreatorCapabilities({
        imageUpload: checked('studio-chat-image-upload'),
        pdfUpload: checked('studio-chat-pdf-upload'),
        audioUpload: checked('studio-chat-audio-upload'),
        videoUpload: checked('studio-chat-video-upload'),
        webSearch: checked('studio-chat-web-search'),
        imageGeneration: checked('studio-chat-image-generation'),
        imageProvider: document.getElementById('studio-chat-image-provider')?.value,
        imageModel: document.getElementById('studio-chat-image-model')?.value
    });
}

function readChatCreatorCapabilityControls(character) {
    character.chatCapabilities = chatCreatorCapabilityValuesFromControls();
}

function updateChatCreatorCapabilityStatus(character) {
    const status = document.getElementById('studio-chat-capability-status');
    const hint = document.getElementById('studio-chat-capability-hint');
    if (!status || !character) return;
    const capability = normalizeChatCreatorCapabilities(character.chatCapabilities);
    const enabled = Object.entries(capability).filter(([key, value]) =>
        !['imageProvider', 'imageModel'].includes(key) && value === true).map(([key]) => key);
    status.textContent = enabled.length ? `${enabled.length} enabled` : 'Text only';
    const model = openRouterModels().find(item => item.id === character.model);
    const modalities = chatModelInputModalities(character, model);
    if (hint) hint.textContent = modalities.length
        ? `Reported model inputs: ${modalities.join(', ')}. Creator permissions and runtime support must both agree.`
        : 'Model media support is unknown. Fetch model data above; unsupported player controls remain unavailable at runtime.';
}

function createNewCharacter() {
    state.editingChar = {
        id: 'char_' + Date.now(),
        name: '',
        desc: '',
        avatar: '',
        bg: '',
        model: state.globalSettings.defaultModel,
        temp: 0.9,
        maxTokens: 2048,
        topP: 1,
        topK: 0,
        freqPenalty: 0,
        presPenalty: 0,
        repPenalty: 1,
        minP: 0,
        contextSize: 8192,
        reasoning: false,
        includeReasoning: false,
        reasoningEffort: '',
        supportedParams: [],
        modelInputModalities: ['text'],
        modelOutputModalities: ['text'],
        chatCapabilities: normalizeChatCreatorCapabilities({}),
        prompt: '',
        studioMode: 'advanced',
        systemPrompt: '',
        personality: '',
        scenario: '',
        intro: '',
        hideTopLines: 0,
        hideBottomLines: 0,
        lorebook: [],
        memory: [],
        authorsNote: '',
        authorsNoteDepth: 4,
        authorsNoteFreq: 1,
        chatHud: normalizeChatHudConfig({})
    };
    loadStudioData();
    document.querySelector('#studio-view .studio-tab[data-tab="overview"]')?.click();
}

function editCharacter(id) {
    const char = state.characters.find(c => c.id === id);
    state.editingChar = JSON.parse(JSON.stringify(char)); // Deep clone
    loadStudioData();
    document.querySelector('#studio-view .studio-tab[data-tab="overview"]')?.click();
}

async function autoSaveStudioChanges() {
    if (!state.editingChar) return;
    const index = state.characters.findIndex(c => c.id === state.editingChar.id);
    if (index !== -1) {
        state.characters[index] = JSON.parse(JSON.stringify(state.editingChar));
        await saveState();
    }
    updateTokenCount();
}

function loadStudioData() {
    const c = state.editingChar;
    c.chatHud = normalizeChatHudConfig(c.chatHud);
    document.getElementById('studio-name').value = c.name;
    document.getElementById('studio-desc').value = c.desc;
    document.getElementById('studio-prompt').value = c.prompt;
    
    document.getElementById('studio-system-prompt').value = c.systemPrompt || '';
    document.getElementById('studio-personality').value = c.personality || '';
    document.getElementById('studio-scenario').value = c.scenario || '';
    
    const mode = c.studioMode || 'advanced';
    document.getElementById(`mode-${mode}`).checked = true;
    document.getElementById('studio-advanced-mode').classList.toggle('hidden', mode === 'structured');
    document.getElementById('studio-structured-mode').classList.toggle('hidden', mode !== 'structured');

    document.getElementById('studio-intro').value = c.intro;
    const modelField = document.getElementById('studio-model');
    modelField.value = c.model || '';
    modelField.placeholder = state.globalSettings.defaultModel ? 'Use default · ' + state.globalSettings.defaultModel : 'Model ID';
    loadChatCreatorCapabilityControls(c);
    document.getElementById('studio-tags').value = (c.tags || []).join(', ');
    
    document.getElementById('studio-temp').value = c.temp || 0.9;
    document.getElementById('studio-max-tokens').value = c.maxTokens || 2048;
    document.getElementById('studio-top-p').value = c.topP || 1.0;
    document.getElementById('studio-top-k').value = c.topK !== undefined ? c.topK : 0;
    document.getElementById('studio-freq-penalty').value = c.freqPenalty !== undefined ? c.freqPenalty : 0;
    document.getElementById('studio-pres-penalty').value = c.presPenalty !== undefined ? c.presPenalty : 0;
    document.getElementById('studio-rep-penalty').value = c.repPenalty !== undefined ? c.repPenalty : 1.0;
    document.getElementById('studio-min-p').value = c.minP !== undefined ? c.minP : 0.0;
    configureContextSliderForModel('studio-context-size', c.model, c.contextSize || 8192);
    updateContextSliderUI('studio-context-size', 'studio-context-size-val', 'studio-context-size-badge');
    
    // Reasoning controls
    document.getElementById('studio-reasoning').checked = !!c.reasoning;
    document.getElementById('studio-include-reasoning').checked = !!c.includeReasoning;
    document.getElementById('studio-reasoning-effort').value = c.reasoningEffort || '';
    
    // Show/hide reasoning section based on stored supported params + model ID
    const supportedParams = c.supportedParams || [];
    updateReasoningVisibility(supportedParams, c.model);
    
    // If we have stored model info, show/hide the info card
    if (supportedParams.length > 0) {
        // We don't have full model data cached, but at least show reasoning controls
    } else {
        document.getElementById('model-info-card').classList.add('hidden');
    }
    
    const hideTop = document.getElementById('studio-hide-top');
    const hideBottom = document.getElementById('studio-hide-bottom');
    if (hideTop) hideTop.value = c.hideTopLines || 0;
    if (hideBottom) hideBottom.value = c.hideBottomLines || 0;
    
    document.getElementById('profile-preview').innerHTML = c.avatar ? `<img src="${escapeHTML(c.avatar)}">` : 'Click to upload';
    const bgStatus = document.getElementById('bg-file-status');
    if (bgStatus) bgStatus.textContent = c.bg ? 'Background image ready' : 'No image selected';

    // Author's Note
    const anField = document.getElementById('studio-authors-note');
    const anDepth = document.getElementById('studio-authors-note-depth');
    const anFreq = document.getElementById('studio-authors-note-freq');
    if (anField) anField.value = c.authorsNote || '';
    if (anDepth) anDepth.value = c.authorsNoteDepth !== undefined ? c.authorsNoteDepth : 4;
    if (anFreq) anFreq.value = c.authorsNoteFreq !== undefined ? c.authorsNoteFreq : 1;
    renderChatHudEditor();
    
    // Populate Presets Dropdown
    const presetLabel = document.querySelector('label[for="studio-system-preset"]');
    if (presetLabel) {
        presetLabel.innerHTML = `System Preset ${c.activePresetId ? '<span style="color:var(--accent); font-size:0.7rem; margin-left:5px;">● ACTIVE</span>' : ''}`;
    }

    const presetSelect = document.getElementById('studio-system-preset');
    presetSelect.innerHTML = '<option value="">None (Custom Prompt Only)</option>';
    getAllPresets().forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        opt.selected = c.activePresetId === p.id;
        presetSelect.appendChild(opt);
    });
    updatePresetCompatibilityHint(c.activePresetId);
    
    const fineTuneBtn = document.getElementById('fine-tune-preset-btn');
    if (fineTuneBtn) {
        fineTuneBtn.style.display = c.activePresetId ? 'block' : 'none';
    }

    renderLoreList();
    renderMemoryList();
    updateTokenCount();

    const cachedCharacterModel = openRouterModels().find(model => model.id === c.model);
    if (cachedCharacterModel) {
        populateModelInfoCard(cachedCharacterModel, '');
        updateReasoningVisibility(cachedCharacterModel.supported_parameters || [], c.model, false, '');
    }
}

function renderLoreList() {
    const list = document.getElementById('lore-list');
    if (!list) return;
    list.innerHTML = '';
    const lorebook = state.editingChar?.lorebook || [];
    lorebook.forEach((entry, idx) => {
        const div = document.createElement('div');
        div.className = 'lore-entry';
        const display_text = entry.text && entry.text.length > 60 ? entry.text.substring(0, 60) + '...' : (entry.text || '');
        const weightClass = entry.weight === 'truth' ? 'truth' : 'knowledge';
        const weightLabel = entry.weight === 'truth' ? '🌍 World Truth' : '🧠 Knowledge';
        div.innerHTML = `
            <div class="lore-entry-text">
                <div class="lore-entry-kw">${escapeHTML(entry.keyword)}</div>
                <div class="lore-entry-preview">${escapeHTML(display_text)}</div>
            </div>
            <span class="lore-entry-weight ${weightClass}">${weightLabel}</span>
            <div class="lore-entry-actions">
                <button class="lore-action-btn edit" title="Edit">✏️</button>
                <button class="lore-action-btn delete" title="Delete">✕</button>
            </div>
        `;
        div.querySelector('.lore-action-btn.edit').onclick = () => window.editLore(idx);
        div.querySelector('.lore-action-btn.delete').onclick = () => window.deleteLore(idx);
        list.appendChild(div);
    });
}

function editLore(idx) {
    const entry = state.editingChar.lorebook[idx];
    document.getElementById('lore-keyword').value = entry.keyword;
    document.getElementById('lore-text').value = entry.text;
    document.getElementById('lore-weight').value = entry.weight || 'knowledge';
    document.getElementById('lore-constant').value = entry.constant ? 'true' : 'false';
    document.getElementById('lore-probability').value = entry.probability || 100;
    state.editingLoreIdx = idx;
    document.getElementById('add-lore-btn').textContent = 'Update Entry';
}

async function deleteLore(idx) {
    state.editingChar.lorebook.splice(idx, 1);
    if (state.editingLoreIdx === idx) {
        state.editingLoreIdx = null;
        document.getElementById('add-lore-btn').textContent = 'Add Entry';
    }
    await autoSaveStudioChanges();
    renderLoreList();
}

async function addLoreEntry() {
    const keyword = document.getElementById('lore-keyword').value.trim();
    const text = document.getElementById('lore-text').value.trim();
    const weight = document.getElementById('lore-weight').value;
    const constant = document.getElementById('lore-constant').value === 'true';
    const probability = Math.max(1, Math.min(100, parseInt(document.getElementById('lore-probability').value) || 100));
    if ((!keyword && !constant) || !text) return; // constant entries need no keyword

    const entry = { keyword, text, weight, constant, probability };

    if (state.editingLoreIdx !== null) {
        state.editingChar.lorebook[state.editingLoreIdx] = entry;
        state.editingLoreIdx = null;
        document.getElementById('add-lore-btn').textContent = 'Add Entry';
    } else {
        state.editingChar.lorebook.push(entry);
    }

    document.getElementById('lore-keyword').value = '';
    document.getElementById('lore-text').value = '';
    document.getElementById('lore-constant').value = 'false';
    document.getElementById('lore-probability').value = '100';
    document.getElementById('add-lore-btn').textContent = 'Add Entry';
    await autoSaveStudioChanges();
    renderLoreList();
}

async function addMemoryBlock() {
    const text = document.getElementById('memory-block-text').value.trim();
    if (!text) return;
    
    const btn = document.getElementById('add-memory-btn');
    btn.textContent = 'Embedding...';
    btn.disabled = true;

    const targetId = state.editingChar?.id;
    try {
        const embedding = await HordeVectorMemory.getCachedEmbedding(text);
        if (!embedding && !HordeVectorMemory.isFallbackActive) {
            throw new Error('Failed to generate vector embedding.');
        }
        if (state.editingChar && state.editingChar.id === targetId) {
            state.editingChar.memory.push(normalizeChatMemoryRecord({
                text, embedding, embeddingNamespace: embedding ? HordeVectorMemory.namespace() : '',
                type: 'biography', scope: 'character', characterIds: [targetId], importance: 0.7
            }));
            document.getElementById('memory-block-text').value = '';
            await autoSaveStudioChanges();
            renderMemoryList();
        }
    } catch (err) {
        showToast('Error generating embedding: ' + err.message, 'error');
    } finally {
        btn.textContent = 'Embed & Add';
        btn.disabled = false;
    }
}

function renderMemoryList() {
    const list = document.getElementById('memory-list');
    list.innerHTML = '';
    state.editingChar.memory.forEach((mem, idx) => {
        const div = document.createElement('div');
        div.className = 'lore-entry';
        div.style.alignItems = 'flex-start';
        const escaped = (mem.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        div.innerHTML = `
            <div class="lore-entry-text">
                <div class="memory-entry-full">${escaped}</div>
                <textarea class="form-textarea memory-edit-box" rows="6" style="display:none; margin-top:8px;">${escaped}</textarea>
            </div>
            <div class="lore-entry-actions">
                <button class="lore-action-btn edit" title="Edit">✎</button>
                <button class="lore-action-btn delete" title="Delete">✕</button>
            </div>
        `;
        const editButton = div.querySelector('.lore-action-btn.edit');
        editButton.onclick = () => window.toggleEditMemory(idx, editButton);
        div.querySelector('.lore-action-btn.delete').onclick = () => window.deleteMemory(idx);
        list.appendChild(div);
    });
}

async function toggleEditMemory(idx, btn) {
    const entry = btn.closest('.lore-entry');
    const full = entry.querySelector('.memory-entry-full');
    const box = entry.querySelector('.memory-edit-box');
    const editing = box.style.display !== 'none';

    if (!editing) {
        // Enter edit mode
        full.style.display = 'none';
        box.style.display = 'block';
        box.focus();
        btn.textContent = '✓';
        btn.title = 'Save';
    } else {
        // Save edit + re-embed so vector search stays accurate
        const newText = box.value.trim();
        if (!newText) return showToast('Memory text cannot be empty', 'error');
        state.editingChar.memory[idx].text = newText;
        try {
            state.editingChar.memory[idx].embedding = await getEmbedding(newText);
            state.editingChar.memory[idx].embeddingNamespace = HordeVectorMemory.namespace();
            state.editingChar.memory[idx].updatedAt = Date.now();
        } catch (e) {
            console.warn('Re-embed failed, keeping text only:', e);
            delete state.editingChar.memory[idx].embedding;
        }
        await autoSaveStudioChanges();
        renderMemoryList();
        showToast('Memory updated', 'success');
    }
}

async function deleteMemory(idx) {
    state.editingChar.memory.splice(idx, 1);
    await autoSaveStudioChanges();
    renderMemoryList();
}

function dismissFallbackBanner(bannerId) {
    const banner = document.getElementById(bannerId);
    if (banner) banner.classList.add('hidden');
}

async function saveStudioCharacter() {
    const c = state.editingChar;
    if (!c) {
        showToast('No active character to save', 'error');
        return false;
    }

    const name = document.getElementById('studio-name').value.trim();
    const model = document.getElementById('studio-model').value.trim();
    
    if (!name) { showToast('Character Name is required', 'error'); return false; }
    if (!model && !state.globalSettings.defaultModel) { showToast('Model ID is required', 'error'); return false; }

    c.name = name;
    c.desc = document.getElementById('studio-desc').value.trim();
    
    const mode = document.querySelector('input[name="studio_mode"]:checked').value;
    c.studioMode = mode;
    
    if (mode === 'structured') {
        c.systemPrompt = document.getElementById('studio-system-prompt').value.trim();
        c.personality = document.getElementById('studio-personality').value.trim();
        c.scenario = document.getElementById('studio-scenario').value.trim();
        
        let compiledParts = [];
        if (c.systemPrompt) compiledParts.push(`### SYSTEM RULES\n${c.systemPrompt}`);
        if (c.personality) compiledParts.push(`### PERSONALITY\n${c.personality}`);
        if (c.scenario) compiledParts.push(`### SCENARIO\n${c.scenario}`);
        c.prompt = compiledParts.join('\n\n');
        
        // Also update the advanced textarea so it reflects the compiled prompt if switched back
        document.getElementById('studio-prompt').value = c.prompt;
    } else {
        c.prompt = document.getElementById('studio-prompt').value.trim();
    }

    c.intro = document.getElementById('studio-intro').value.trim();
    c.model = model;
    c.tags = document.getElementById('studio-tags').value.split(',').map(t => t.trim()).filter(t => t);
    c.temp = parseFloat(document.getElementById('studio-temp').value) || 0.9;
    c.maxTokens = parseInt(document.getElementById('studio-max-tokens').value) || 2048;
    c.topP = parseFloat(document.getElementById('studio-top-p').value) || 1.0;
    c.topK = parseInt(document.getElementById('studio-top-k').value) || 0;
    c.freqPenalty = parseFloat(document.getElementById('studio-freq-penalty').value) || 0.0;
    c.presPenalty = parseFloat(document.getElementById('studio-pres-penalty').value) || 0.0;
    c.repPenalty = parseFloat(document.getElementById('studio-rep-penalty').value) || 1.0;
    c.minP = parseFloat(document.getElementById('studio-min-p').value) || 0.0;
    c.contextSize = parseInt(document.getElementById('studio-context-size').value) || 8192;
    
    // Reasoning settings
    c.reasoning = document.getElementById('studio-reasoning').checked;
    c.includeReasoning = document.getElementById('studio-include-reasoning').checked;
    c.reasoningEffort = document.getElementById('studio-reasoning-effort').value;
    readChatCreatorCapabilityControls(c);
    
    c.activePresetId = document.getElementById('studio-system-preset').value;
    
    // Ensure overrides object exists
    if (!c.presetOverrides) c.presetOverrides = {};

    const hideTop = document.getElementById('studio-hide-top');
    const hideBottom = document.getElementById('studio-hide-bottom');
    if (hideTop) c.hideTopLines = parseInt(hideTop.value) || 0;
    if (hideBottom) c.hideBottomLines = parseInt(hideBottom.value) || 0;

    const anField = document.getElementById('studio-authors-note');
    const anDepth = document.getElementById('studio-authors-note-depth');
    const anFreq = document.getElementById('studio-authors-note-freq');
    if (anField) c.authorsNote = anField.value.trim();
    if (anDepth) c.authorsNoteDepth = parseInt(anDepth.value) || 4;
    if (anFreq) c.authorsNoteFreq = parseInt(anFreq.value) || 1;
    c.chatHud = normalizeChatHudConfig({
        ...c.chatHud,
        enabled: document.getElementById('studio-chat-hud-enabled').checked,
        title: document.getElementById('studio-chat-hud-title').value,
        controller: document.getElementById('studio-chat-hud-controller').value,
        brief: document.getElementById('studio-chat-hud-brief').value,
        allowManual: document.getElementById('studio-chat-hud-manual').checked
    });

    const index = state.characters.findIndex(char => char.id === c.id);
    if (index !== -1) {
        state.characters[index] = JSON.parse(JSON.stringify(c));
    } else {
        state.characters.push(JSON.parse(JSON.stringify(c)));
        // Initialize chat history if intro exists
        if (c.intro) {
            state.chats[c.id] = [{ role: 'assistant', content: c.intro }];
        }
    }

    await saveState();
    showToast('Character Saved!', 'success');
    return true;
}

function setupPresetImport() {
    const importBtn = document.getElementById('import-preset-btn');
    const fileInput = document.getElementById('preset-file-input');
    
    if (importBtn && fileInput) {
        importBtn.onclick = () => fileInput.click();
        fileInput.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const json = validatePresetData(JSON.parse(event.target.result));
                    
                    const preset = {
                        id: 'preset_' + Date.now(),
                        name: json.name || file.name.replace('.json', ''),
                        data: json
                    };
                    
                    state.systemPresets.push(preset);
                    await saveState();
                    showToast('System Preset Imported!', 'success');
                    
                    // Update dropdown if in studio
                    if (state.view === 'studio' && state.editingChar) {
                        loadStudioData();
                    }
                } catch (err) {
                    showToast('Import failed: ' + err.message, 'error');
                }
            };
            reader.readAsText(file);
        };
    }
}

function setupPresetEditor() {
    const btn = document.getElementById('fine-tune-preset-btn');
    const overlay = document.getElementById('preset-editor-overlay');
    const closeBtn = document.getElementById('close-preset-editor-btn');
    const saveBtn = document.getElementById('save-preset-overrides-btn');

    if (btn) btn.onclick = () => {
        renderPresetEditor('char');
        overlay.classList.remove('hidden');
    };

    const wBtn = document.getElementById('w-fine-tune-preset-btn');
    if (wBtn) {
        wBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!state.editingWorld || !state.editingWorld.activePresetId) {
                showToast('Select a preset first!', 'warning');
                return;
            }
            renderPresetEditor('world');
            overlay.classList.remove('hidden');
        };
    }

    if (closeBtn) closeBtn.onclick = () => overlay.classList.add('hidden');

    if (saveBtn) saveBtn.onclick = async () => {
        const type = overlay.dataset.mode || 'char';
        const target = type === 'char' ? state.editingChar : state.editingWorld;
        if (!target) return;
        
        const blocks = document.querySelectorAll('.preset-block-editor');
        const overrides = {};
        
        blocks.forEach(block => {
            if (block.dataset.engineOwned === 'true') return;
            const index = block.dataset.index;
            const enabled = block.querySelector('.preset-block-toggle').checked;
            const prompt = block.querySelector('.preset-block-text').value;
            overrides[index] = { enabled, prompt };
        });
        
        target.presetOverrides = overrides;
        target.presetOverridesFor = target.activePresetId;
        
        if (type === 'char') {
            await autoSaveStudioChanges();
        } else {
            await saveWorld();
        }
        
        overlay.classList.add('hidden');
        showToast(`Preset overrides applied to ${type === 'char' ? 'character' : 'world'}!`, 'success');
    };

    const presetSelect = document.getElementById('studio-system-preset');
    if (presetSelect) {
        presetSelect.onchange = (e) => {
            const val = e.target.value;
            if (btn) btn.style.display = val ? 'block' : 'none';
            if (state.editingChar) {
                if (state.editingChar.activePresetId !== val) state.editingChar.presetOverrides = {};
                state.editingChar.activePresetId = val;
                state.editingChar.presetOverridesFor = val;
            }
            updatePresetCompatibilityHint(val);
            autoSaveStudioChanges();
        };
    }
}

function renderPresetEditor(mode = 'char') {
    const overlay = document.getElementById('preset-editor-overlay');
    overlay.dataset.mode = mode;
    const c = mode === 'char' ? state.editingChar : state.editingWorld;
    if (!c || !c.activePresetId) return;
    
    const preset = getAllPresets().find(p => p.id === c.activePresetId);
    if (!preset || !preset.data || !preset.data.prompts) {
        showToast('Preset data not found!', 'error');
        return;
    }
    
    document.getElementById('preset-editor-title').textContent = `Fine-Tune: ${preset.name} (${mode === 'char' ? 'Character' : 'World'})`;
    const container = document.getElementById('preset-blocks-container');
    container.innerHTML = '';
    
    const overrides = c.presetOverrides || {};
    
    preset.data.prompts.forEach((p, idx) => {
        const override = overrides[idx] || {};
        const isEnabled = isPresetPromptEnabled(preset, p, override);
        const promptText = override.prompt !== undefined ? override.prompt : (p.content || p.prompt || '');
        const engineOwned = mode === 'world' && skipFreakyWorldMechanic(preset, p);
        
        const div = document.createElement('div');
        div.className = 'preset-block-editor';
        div.dataset.index = idx;
        div.dataset.engineOwned = String(engineOwned);
        div.style.background = 'var(--surface)';
        div.style.border = '1px solid var(--border)';
        div.style.borderRadius = '12px';
        div.style.padding = '16px';
        div.style.display = 'flex';
        div.style.flexDirection = 'column';
        div.style.gap = '10px';
        
        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div style="display:flex; align-items:center; gap:10px;">
                    <input type="checkbox" class="preset-block-toggle" ${isEnabled ? 'checked' : ''} ${engineOwned ? 'disabled' : ''} aria-label="Enable prompt block" style="width:18px; height:18px; cursor:pointer;">
                    <span style="font-family:'Outfit',sans-serif; font-weight:500; color:var(--text);">${escapeHTML(p.name || 'Block ' + (idx + 1))}</span>
                </div>
                <div style="font-size:0.75rem; color:var(--text-3);">${engineOwned ? 'Excluded from World mode' : `Position: ${p.injection_position === 0 ? 'System' : 'History'} (Depth: ${p.injection_depth || 0})`}</div>
            </div>
            <textarea class="form-textarea preset-block-text" rows="3" aria-label="Prompt block text" ${engineOwned ? 'disabled' : ''} style="font-size:0.85rem; border-color:var(--border-dim);">${escapeHTML(promptText)}</textarea>
        `;
        
        container.appendChild(div);
    });
}

    return Object.freeze({
        setupStudioTabs,
        setupStudioLogic,
        updateTokenCount,
        fetchModelData,
        fetchModelSettings,
        fetchRoomModelSettings,
        getModelInfoElements,
        populateModelInfoCard,
        updateReasoningVisibility,
        normalizeChatCreatorCapabilities,
        loadChatCreatorCapabilityControls,
        chatCreatorCapabilityValuesFromControls,
        readChatCreatorCapabilityControls,
        updateChatCreatorCapabilityStatus,
        createNewCharacter,
        editCharacter,
        autoSaveStudioChanges,
        loadStudioData,
        renderLoreList,
        editLore,
        deleteLore,
        addLoreEntry,
        addMemoryBlock,
        renderMemoryList,
        toggleEditMemory,
        deleteMemory,
        dismissFallbackBanner,
        saveStudioCharacter,
        setupPresetImport,
        setupPresetEditor,
        renderPresetEditor,
    });
}
const api = Object.freeze({ create });
root.HordeCharEditorUI = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
