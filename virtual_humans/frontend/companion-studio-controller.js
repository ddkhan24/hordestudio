/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__________________) {
function create(__hordeExtractPorts__________________) {
function setupCompanionsLogic() {
    const exportOverlay = document.getElementById('companion-export-overlay');
    document.getElementById('close-companion-export-btn')?.addEventListener('click', (0, __hordeExtractPorts__________________.closeCompanionExportModal));
    document.getElementById('export-companion-template-btn')?.addEventListener('click', () => (0, __hordeExtractPorts__________________.downloadCompanionArchive)('character-template'));
    document.getElementById('export-companion-json-btn')?.addEventListener('click', () => (0, __hordeExtractPorts__________________.downloadCompanionArchive)('editable-json'));
    document.getElementById('export-companion-portable-btn')?.addEventListener('click', () => (0, __hordeExtractPorts__________________.downloadCompanionArchive)('portable-human'));
    exportOverlay?.addEventListener('click', event => {
        if (event.target === exportOverlay) (0, __hordeExtractPorts__________________.closeCompanionExportModal)();
    });
    const clipsBackdrop = document.getElementById('vh-clips-discovery-backdrop');
    document.getElementById('open-vh-clips-btn')?.addEventListener('click', (0, __hordeExtractPorts__________________.openCompanionDiscoveryClips));
    document.getElementById('close-vh-clips-btn')?.addEventListener('click', (0, __hordeExtractPorts__________________.closeCompanionDiscoveryClips));
    clipsBackdrop?.addEventListener('click', event => {
        if (event.target === clipsBackdrop) (0, __hordeExtractPorts__________________.closeCompanionDiscoveryClips)();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !clipsBackdrop?.classList.contains('hidden')) (0, __hordeExtractPorts__________________.closeCompanionDiscoveryClips)();
        if (event.key === 'Escape' && !exportOverlay?.classList.contains('hidden')) (0, __hordeExtractPorts__________________.closeCompanionExportModal)();
    });
    const companionImportButton = document.getElementById('import-companion-btn');
    const companionImportInput = document.getElementById('import-companion-input');
    companionImportButton.onclick = () => companionImportInput.click();
    companionImportInput.onchange = event => {
        const file = event.target.files[0];
        if (file) (0, __hordeExtractPorts__________________.importCompanionArchiveFile)(file);
        companionImportInput.value = '';
    };
    document.getElementById('create-new-companion-btn').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.createCompanion)();
        (0, __hordeExtractPorts__________________.switchView)('companionStudio');
        (0, __hordeExtractPorts__________________.openCompanionStudio)(companion.id);
        (0, __hordeExtractPorts__________________.resetNewCompanionStudioState)();
        (0, __hordeExtractPorts__________________.activateCompanionStudioTab)('cs-overview');
    };

    (0, __hordeExtractPorts__________________.setupCompanionStudioTabs)();
    (0, __hordeExtractPorts__________________.setupCompanionEmbodimentControls)();
    (0, __hordeExtractPorts__________________.setupCompanionCognitionControls)();
    (0, __hordeExtractPorts__________________.setupCompanionMindControls)();
    (0, __hordeExtractPorts__________________.setupCompanionSearchableFields)();
    document.getElementById('cs-name').addEventListener('input', event => {
        const label = document.getElementById('cs-studio-human-label');
        if (label) label.textContent = event.target.value.trim() || 'New human';
    });
    const photoUpload = document.getElementById('cs-photo-upload-area');
    const photoInput = document.getElementById('cs-photo-input');
    photoUpload.onclick = () => photoInput.click();
    photoInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        try {
            const optimized = await (0, __hordeExtractPorts__________________.normalizeUploadedImage)(file, 512, 0.84);
            companion.profilePhoto = optimized;
            document.getElementById('cs-photo-preview').innerHTML = `<img src="${(0, __hordeExtractPorts__________________.escapeHTML)(optimized)}" alt="">`;
            await (0, __hordeExtractPorts__________________.saveState)();
            (0, __hordeExtractPorts__________________.showToast)('Profile photo normalized and saved.', 'success');
        } catch (error) {
            (0, __hordeExtractPorts__________________.showToast)(`Image upload failed: ${error.message}`, 'error');
        } finally { e.target.value = ''; }
    };

    const referenceUpload = document.getElementById('cs-reference-upload-area');
    const referenceInput = document.getElementById('cs-reference-input');
    referenceUpload.onclick = () => referenceInput.click();
    referenceInput.onchange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        try {
            const optimized = await (0, __hordeExtractPorts__________________.normalizeUploadedImage)(file, 1024, 0.9);
            companion.basePhoto = optimized;
            document.getElementById('cs-reference-preview').innerHTML = `<img src="${(0, __hordeExtractPorts__________________.escapeHTML)(optimized)}" alt="">`;
            const testReference = document.getElementById('cs-photo-test-use-reference');
            if (testReference) {
                testReference.disabled = false;
                testReference.checked = true;
            }
            await (0, __hordeExtractPorts__________________.saveState)();
            if (!['higgsfield', 'magnific', 'comfyui', 'gemini'].includes(companion.imageSource)) (0, __hordeExtractPorts__________________.populateCompanionImageModelPicker)(companion);
            else (0, __hordeExtractPorts__________________.renderCompanionMcpToolSchema)(companion);
            (0, __hordeExtractPorts__________________.showToast)('Generation reference normalized and saved.', 'success');
        } catch (error) {
            (0, __hordeExtractPorts__________________.showToast)(`Image upload failed: ${error.message}`, 'error');
        } finally { event.target.value = ''; }
    };

    const search = document.getElementById('vh-search');
    if (search) search.oninput = (0, __hordeExtractPorts__________________.renderCompanionsGrid);

    const bindText = (id, field) => {
        document.getElementById(id).oninput = (e) => {
            const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
            if (companion) companion[field] = e.target.value;
        };
    };
    bindText('cs-name', 'name');
    bindText('cs-pronouns', 'pronouns');
    bindText('cs-appearance', 'appearance');
    bindText('cs-personality', 'personality');
    bindText('cs-backstory', 'backstory');
    bindText('cs-occupation', 'occupation');
    bindText('cs-social-world', 'socialWorld');
    bindText('cs-opening-message', 'openingMessage');
    document.getElementById('cs-opening-mode').onchange = event => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.openingMode = event.target.value === 'vh_first' ? 'vh_first' : 'player_first';
        document.getElementById('cs-opening-message-wrap')?.classList.toggle('hidden', event.target.value !== 'vh_first');
    };
    bindText('cs-location-label', 'locationLabel');
    bindText('cs-timezone', 'timezone');
    bindText('cs-texting-style', 'textingStyle');
    bindText('cs-conversation-style', 'conversationStyle');
    bindText('cs-chat-examples', 'chatExamples');
    bindText('cs-chat-avoid', 'chatAvoid');
    document.getElementById('cs-chat-length').onchange = event => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.chatLength = event.target.value;
    };
    bindText('cs-values', 'values');
    bindText('cs-contradictions', 'contradictions');
    bindText('cs-vulnerabilities', 'vulnerabilities');
    bindText('cs-relationship-style', 'relationshipStyle');
    bindText('cs-habits', 'habits');
    bindText('cs-routine', 'routine');
    bindText('cs-private-life', 'privateLife');
    bindText('cs-relationship-context', 'relationshipContext');
    bindText('cs-connection-role', 'connectionRole');
    bindText('cs-player-knowledge', 'playerKnowledge');
    bindText('cs-initial-motive', 'initialMotive');
    bindText('cs-starting-scenario', 'startingScenario');
    bindText('cs-intimacy-boundaries', 'intimacyBoundaries');

    document.getElementById('cs-age').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.age = e.target.value ? livingClamp(parseInt(e.target.value) || 18, 18, 120) : null;
            if (Number(companion.age) < 18) {
                companion.libidoEnabled = false;
                companion.sexualInitiative = false;
            }
            (0, __hordeExtractPorts__________________.updateCompanionLibidoControls)(companion);
            (0, __hordeExtractPorts__________________.renderCompanionMindStudio)(companion);
        }
    };
    document.getElementById('cs-relationship-start').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        const value = livingClamp(parseInt(e.target.value) || 0, -100, 100);
        companion.startingRelationship = value;
        const hasHistory = (0, __hordeExtractPorts__________________.getCompanionThread)(companion.id).length > 0;
        if (!hasHistory) companion.mood.relationship = value;
        document.getElementById('cs-relationship-start-label').textContent = `${value > 0 ? '+' : ''}${value}`;
        document.getElementById('cs-relationship-current').textContent =
            `Current relationship: ${(0, __hordeExtractPorts__________________.companionRelationshipDescription)(companion.mood.relationship)} (${companion.mood.relationship > 0 ? '+' : ''}${companion.mood.relationship})${hasHistory ? ' — preserved separately from the starting value.' : ' — begins here until conversation changes it.'}`;
    };
    document.getElementById('cs-connection-type').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.connectionType = e.target.value;
    };
    document.getElementById('cs-connection-authenticity').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.connectionAuthenticity = e.target.value;
    };
    document.getElementById('cs-vh2-photo-settings-save').onclick = saveCompanionVh2PhotoSettings;
    document.getElementById('cs-photo-direction').onchange=async e=>{const c=(0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);if(c){c.photoDirection=e.target.value.slice(0,4000);await (0, __hordeExtractPorts__________________.saveState)();}};
    document.getElementById('cs-photo-continuity-minutes').onchange=async e=>{const c=(0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);if(c){c.photoContinuityMinutes=livingClamp(Number(e.target.value)||0,0,360);await (0, __hordeExtractPorts__________________.saveState)();}};
    document.getElementById('cs-photo-large-breasts').onchange=async(e)=>{const companion=(0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);if(!companion)return;companion.photoLargeBreasts=e.target.checked;await (0, __hordeExtractPorts__________________.saveState)();};
    document.getElementById('cs-photo-style').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.photoStyle = (0, __hordeExtractPorts__________________.normalizeCompanionPhotoStyle)(e.target.value);
            (0, __hordeExtractPorts__________________.updateCompanionPhotoStyleDescription)(companion.photoStyle);
        }
    };
    document.getElementById('cs-photo-capture-policy').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.photoCapturePolicy = (0, __hordeExtractPorts__________________.normalizeCompanionPhotoCapturePolicy)(e.target.value);
            (0, __hordeExtractPorts__________________.updateCompanionPhotoCaptureDescription)(companion.photoCapturePolicy);
        }
    };
    document.getElementById('cs-photo-reference-fallback').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.photoReferenceFallback = e.target.checked;
    };
    document.getElementById('cs-text-model-search').oninput = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.renderCompanionTextModelResults)(companion);
    };
    document.getElementById('cs-text-model-custom').oninput = (event) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        const custom = event.target.value.trim();
        if (custom) {
            companion.model = custom;
            companion.supportedParams = [];
            companion.inputModalities = ['text'];
        }
        (0, __hordeExtractPorts__________________.renderCompanionTextModelResults)(companion);
        (0, __hordeExtractPorts__________________.updateCompanionTextModelStatus)(companion, (0, __hordeExtractPorts__________________.companionTextModelCatalog));
    };
    ['cs-model-input-image', 'cs-model-input-audio'].forEach(inputId => {
        document.getElementById(inputId).onchange = () => {
            const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
            const image = document.getElementById('cs-model-input-image');
            const audio = document.getElementById('cs-model-input-audio');
            if (!companion || image.disabled || audio.disabled) return;
            companion.inputModalities = ['text'];
            if (image.checked) companion.inputModalities.push('image');
            if (audio.checked) companion.inputModalities.push('audio');
            (0, __hordeExtractPorts__________________.updateCompanionTextModelPresentation)(companion, (0, __hordeExtractPorts__________________.companionTextModelCatalog));
        };
    });
    document.getElementById('cs-use-global-model').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.model = '';
        const globalModel = (0, __hordeExtractPorts__________________.companionTextModelCatalog).find(model => model.id === (0, __hordeExtractPorts__________________.state).globalSettings.defaultModel);
        companion.supportedParams = globalModel?.supportedParams || [];
        companion.inputModalities = globalModel?.inputModalities || ['text'];
        const custom = document.getElementById('cs-text-model-custom');
        if (custom) custom.value = '';
        (0, __hordeExtractPorts__________________.renderCompanionTextModelResults)(companion);
        (0, __hordeExtractPorts__________________.updateCompanionTextModelStatus)(companion, (0, __hordeExtractPorts__________________.companionTextModelCatalog));
    };
    document.getElementById('cs-refresh-text-models').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.populateCompanionTextModelPicker)(companion, true);
    };
    document.getElementById('cs-unlock-all-params').onclick = (event) => {
        __hordeExtractPorts__________________.companionAllParamsUnlocked = !(0, __hordeExtractPorts__________________.companionAllParamsUnlocked);
        event.currentTarget.textContent = (0, __hordeExtractPorts__________________.companionAllParamsUnlocked)
            ? '🔒 Use model-supported parameters'
            : '🔓 Unlock all parameters';
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.renderCompanionModelConfiguration)(companion);
    };
    document.getElementById('cs-model-preset').onchange = (event) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.applyCompanionModelPreset)(companion, event.target.value);
    };
    document.getElementById('cs-separated-cognition').onchange = (event) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.separatedCognition = event.target.checked;
        document.getElementById('cs-observer-model-row')?.classList.toggle('hidden', !event.target.checked);
    };
    document.getElementById('cs-observer-model').oninput = event => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.observerModel = event.target.value.trim();
        const selected = (0, __hordeExtractPorts__________________.companionTextModelCatalog).find(model => model.id === companion.observerModel);
        companion.observerInputModalities = selected?.inputModalities?.length
            ? [...selected.inputModalities] : ['text'];
    };
    Object.values((0, __hordeExtractPorts__________________.COMPANION_PARAMETER_FIELDS)).forEach(([inputId, field]) => {
        document.getElementById(inputId).oninput = (event) => {
            const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
            if (!companion) return;
            const numeric = Number(event.target.value);
            if (!Number.isFinite(numeric)) return;
            companion[field] = numeric;
            companion.modelPreset = 'custom';
            document.getElementById('cs-model-preset').value = 'custom';
        };
    });
    document.getElementById('cs-model-context-size').oninput = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.updateCompanionContextControl)(companion);
    };
    document.getElementById('cs-model-reasoning').onchange = (event) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.reasoning = event.target.checked;
        document.getElementById('cs-reasoning-effort-row')?.classList.toggle('hidden', !event.target.checked);
    };
    document.getElementById('cs-model-reasoning-effort').onchange = (event) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.reasoningEffort = event.target.value;
    };
    document.getElementById('cs-image-model-custom').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const selected = document.getElementById('cs-image-model')?.value
            || (0, __hordeExtractPorts__________________.companionImageModelFallback)((0, __hordeExtractPorts__________________.companionImageProviderId)(companion));
        if (companion) {
            const nextModel = e.target.value.trim() || selected;
            if (companion.imageModel !== nextModel) companion.imageProviderTag = '';
            companion.imageModel = nextModel;
        }
    };
    document.getElementById('cs-image-model-custom').onchange = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.renderCompanionImageCapabilities)(companion, true);
    };
    document.getElementById('cs-tts-model-custom').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const selected = document.getElementById('cs-tts-model')?.value || (0, __hordeExtractPorts__________________.companionTTSModelFallback)(companion?.ttsMode);
        if (companion) {
            companion.ttsModel = e.target.value.trim() || selected;
            (0, __hordeExtractPorts__________________.populateCompanionTTSVoicePicker)(companion, companion.ttsModel, true);
        }
    };

    document.getElementById('cs-sleep-archetype').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.sleepArchetype = e.target.value;
    };
    document.getElementById('cs-regulation-profile').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_REGULATION_PROFILES).includes(e.target.value)) companion.regulationProfile = e.target.value;
    };
    document.getElementById('cs-conflict-recovery').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_CONFLICT_RECOVERY).includes(e.target.value)) companion.conflictRecovery = e.target.value;
    };
    document.getElementById('cs-alcohol-pattern').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_ALCOHOL_PATTERNS).includes(e.target.value)) companion.alcoholPattern = e.target.value;
    };
    document.getElementById('cs-emotion-expression').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_EMOTION_EXPRESSION).includes(e.target.value)) companion.emotionExpression = e.target.value;
    };
    document.getElementById('cs-rumination-style').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_RUMINATION_STYLES).includes(e.target.value)) companion.ruminationStyle = e.target.value;
    };
    document.getElementById('cs-reaction-timing').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_REACTION_TIMING).includes(e.target.value)) companion.reactionTiming = e.target.value;
    };
    document.getElementById('cs-emotional-granularity').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_EMOTIONAL_GRANULARITY).includes(e.target.value)) companion.emotionalGranularity = e.target.value;
    };
    document.getElementById('cs-libido-enabled').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.libidoEnabled = e.target.checked && Number(companion.age) >= 18;
        if (!companion.libidoEnabled) {
            companion.sexualInitiative = false;
            companion.humanDynamics.desire = 0;
            companion.humanDynamics.sexualArousal = 0;
            companion.humanDynamics.sexualFrustration = 0;
        } else if (companion.humanDynamics.desire <= 20) {
            companion.humanDynamics.desire = companionSexualFactors(companion).baseline;
            companion.humanDynamics.lastUpdated = Date.now();
        }
        (0, __hordeExtractPorts__________________.updateCompanionLibidoControls)(companion);
        (0, __hordeExtractPorts__________________.renderCompanionMindStudio)(companion);
    };
    document.getElementById('cs-libido-baseline').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_LIBIDO_BASELINES).includes(e.target.value)) companion.libidoBaseline = e.target.value;
    };
    document.getElementById('cs-desire-pattern').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_DESIRE_PATTERNS).includes(e.target.value)) companion.desirePattern = e.target.value;
    };
    document.getElementById('cs-sexual-confidence').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_SEXUAL_CONFIDENCE).includes(e.target.value)) companion.sexualConfidence = e.target.value;
    };
    document.getElementById('cs-sexual-risk').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion && (0, __hordeExtractPorts__________________.COMPANION_SEXUAL_RISK).includes(e.target.value)) companion.sexualRiskAppetite = e.target.value;
    };
    document.getElementById('cs-sexual-initiative').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.sexualInitiative = e.target.checked && companionSexualSystemActive(companion);
    };
    document.getElementById('cs-initiative-mode').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.initiativeMode = e.target.value;
    };
    document.getElementById('cs-always-on-enabled').onchange = async (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.alwaysOnEnabled = e.target.checked;
        await (0, __hordeExtractPorts__________________.saveState)();
        (0, __hordeExtractPorts__________________.syncCompanionAlwaysOnRuntime)({ announce: true }).catch(() => {});
    };
    document.getElementById('cs-web-access').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.webAccess = e.target.checked;
    };
    document.getElementById('cs-life-weather').onchange = async (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.lifeWeatherEnabled = e.target.checked;
        if (e.target.checked) await (0, __hordeExtractPorts__________________.refreshCompanionEnvironment)(companion, Date.now(), true);
        (0, __hordeExtractPorts__________________.renderCompanionLifeOverview)(companion);
    if(typeof vhStudioLifeHome==='function')vhStudioLifeHome(companion);
        await (0, __hordeExtractPorts__________________.saveState)();
    };
    document.getElementById('cs-social-feed-enabled').onclick = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.socialFeedEnabled = !companion.socialFeedEnabled;
        e.currentTarget.setAttribute('aria-pressed', String(companion.socialFeedEnabled));
        e.currentTarget.classList.toggle('active', companion.socialFeedEnabled);
        document.getElementById('cs-social-feed-enabled-label').textContent = companion.socialFeedEnabled ? 'Feed active' : 'Feed paused';
        companion.socialFeedRuntime.nextPostAt = companion.socialFeedEnabled
            ? (0, __hordeExtractPorts__________________.companionNextSocialPostAt)(companion, Date.now()) : 0;
        const images = document.getElementById('cs-social-feed-images');
        if (images) images.disabled = !companion.socialFeedEnabled || !companion.allowPhotos;
    };
    document.getElementById('cs-social-feed-images').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.socialFeedImages = e.target.checked;
    };
    document.getElementById('cs-social-frequency').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.socialPostFrequency = e.target.value;
        companion.socialFeedRuntime.nextPostAt = 0;
        (0, __hordeExtractPorts__________________.reconcileCompanionSocialSchedule)(companion, Date.now());
    };
    document.getElementById('cs-social-platform').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.socialPlatform = e.target.value;
    };
    document.getElementById('cs-social-audience').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.socialAudience = e.target.value;
    };
    document.getElementById('cs-social-player-role').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.socialPlayerRole = e.target.value;
    };
    document.getElementById('cs-social-photo-ratio').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const value = livingClamp(Number(e.target.value), 0, 100);
        document.getElementById('cs-social-photo-ratio-label').textContent = `${value}%`;
        if (companion) companion.socialPhotoRatio = value;
    };
    document.getElementById('cs-social-thirst').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const value = livingClamp(Number(e.target.value), 0, 100);
        document.getElementById('cs-social-thirst-label').textContent = `${value}%`;
        if (companion) companion.socialThirstTrapLevel = value;
    };
    document.querySelectorAll('[data-social-content-type]').forEach(input => {
        input.onchange = () => {
            const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
            if (!companion) return;
            const selected = [...document.querySelectorAll('[data-social-content-type]:checked')].map(item => item.value);
            if (!selected.length) {
                input.checked = true;
                return (0, __hordeExtractPorts__________________.showToast)('Keep at least one social content category enabled.', 'info');
            }
            companion.socialContentTypes = selected;
        };
    });
    const socialBlueprints = {
        balanced: { platform: 'instagram', audience: 'public', frequency: 'few_week', photoRatio: 70, thirst: 20, monetization: 'none', adult: 'none', types: ['everyday', 'selfies', 'friends', 'work_school', 'fashion', 'food', 'travel', 'thoughts'] },
        everyday: { platform: 'facebook', audience: 'friends', frequency: 'weekly', photoRatio: 50, thirst: 0, monetization: 'none', adult: 'none', types: ['everyday', 'friends', 'work_school', 'food', 'pets', 'hobbies', 'thoughts'] },
        instagram_creator: { platform: 'instagram', audience: 'public', frequency: 'daily', photoRatio: 90, thirst: 35, monetization: 'tips', adult: 'suggestive', types: ['selfies', 'fashion', 'fitness', 'food', 'travel', 'thirst_traps', 'promotions'] },
        microblogger: { platform: 'microblog', audience: 'public', frequency: 'active', photoRatio: 25, thirst: 10, monetization: 'none', adult: 'none', types: ['everyday', 'thoughts', 'opinions', 'memes', 'music_media'] },
        facebook_social: { platform: 'facebook', audience: 'friends', frequency: 'weekly', photoRatio: 60, thirst: 0, monetization: 'none', adult: 'none', types: ['everyday', 'friends', 'parties', 'food', 'travel', 'pets', 'hobbies'] },
        thirst_traps: { platform: 'instagram', audience: 'public', frequency: 'few_week', photoRatio: 100, thirst: 90, monetization: 'tips', adult: 'suggestive', types: ['selfies', 'fashion', 'fitness', 'thirst_traps', 'swimwear'] },
        subscriber_creator: { platform: 'subscriber', audience: 'private', frequency: 'daily', photoRatio: 100, thirst: 90, monetization: 'tips_subscription', adult: 'mature', types: ['selfies', 'fashion', 'thirst_traps', 'swimwear', 'boudoir', 'locked_content'] }
    };
    document.getElementById('cs-social-apply-blueprint').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const select = document.getElementById('cs-social-blueprint');
        const blueprint = socialBlueprints[select.value];
        if (!companion || !blueprint) return (0, __hordeExtractPorts__________________.showToast)('Custom mode keeps your current settings.', 'info');
        companion.socialPlatform = blueprint.platform;
        companion.socialAudience = blueprint.audience;
        companion.socialPostFrequency = blueprint.frequency;
        companion.socialPhotoRatio = blueprint.photoRatio;
        companion.socialThirstTrapLevel = blueprint.thirst;
        companion.socialMonetization = blueprint.monetization;
        companion.socialAdultLevel = blueprint.adult;
        companion.socialContentTypes = blueprint.types.slice();
        companion.socialFeedImages = blueprint.photoRatio > 0 && companion.allowPhotos;
        (0, __hordeExtractPorts__________________.renderCompanionStudioForm)();
        (0, __hordeExtractPorts__________________.activateCompanionStudioTab)('cs-social');
        document.getElementById('cs-social-blueprint').value = select.value;
        (0, __hordeExtractPorts__________________.showToast)('Account blueprint applied. Every field remains editable.', 'success');
    };
    document.getElementById('cs-social-add-status').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        if (companion) (0, __hordeExtractPorts__________________.addCompanionStartingSocialPost)(companion, 'status');
    };
    document.getElementById('cs-social-add-photo').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        if (companion) (0, __hordeExtractPorts__________________.addCompanionStartingSocialPost)(companion, 'photo');
    };
    document.getElementById('cs-social-generate-seed').onclick = async () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        const button = document.getElementById('cs-social-generate-seed');
        const status = document.getElementById('cs-social-seed-status');
        if (!companion) return;
        button.disabled = true;
        button.textContent = 'Drafting profile…';
        if (status) status.textContent = 'The conversation model is drafting ten editable posts. No images are generated yet.';
        try {
            await (0, __hordeExtractPorts__________________.generateCompanionStartingSocialPosts)(companion);
            await (0, __hordeExtractPorts__________________.saveState)();
            (0, __hordeExtractPorts__________________.renderCompanionSocialStudio)(companion);
            if (status) status.textContent = 'Ten posts drafted. Review the writing and photo scenes, then generate or upload the images you want.';
        } catch (error) {
            if (status) status.textContent = error.message;
            (0, __hordeExtractPorts__________________.showToast)(`Social profile generation failed: ${error.message}`, 'error');
        } finally {
            button.disabled = false;
            button.textContent = '✦ Generate 10 posts';
        }
    };
    document.getElementById('cs-social-generate-photos').onclick = async () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        const button = document.getElementById('cs-social-generate-photos');
        const status = document.getElementById('cs-social-seed-status');
        if (!companion) return;
        const missing = companion.startingSocialPosts.filter(post => post.kind === 'photo' && post.scene && !post.photo);
        if (!missing.length) return (0, __hordeExtractPorts__________________.showToast)('There are no described starter photos to generate.', 'info');
        button.disabled = true;
        try {
            for (let index = 0; index < missing.length; index += 1) {
                const post = missing[index];
                if (status) status.textContent = `Generating starter photo ${index + 1} of ${missing.length}…`;
                post.pending = true;
                await (0, __hordeExtractPorts__________________.resolveCompanionSocialPhoto)(companion, post);
                (0, __hordeExtractPorts__________________.renderCompanionSocialStudio)(companion);
                if (post.generationError) throw new Error(post.generationError);
            }
            const imported = missing.filter(post => post.photo).length;
            if (status) status.textContent = `Finished: ${imported} of ${missing.length} photos imported. ${missing.length - imported} need attention.`;
        } catch (error) {
            if (status) status.textContent = `Stopped: ${error.message}. Imported photos are kept; retry only missing photos.`;
        } finally { button.disabled = false; }
    };
    document.getElementById('cs-social-apply-current').onclick = async () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        if (!companion) return;
        if (vh2Linked(companion)) {
            const button=document.getElementById('cs-social-apply-current');button.disabled=true;
            try { await vh2ImportStarterProfile(companion,document.getElementById('cs-social-seed-status')); }
            catch(error){(0, __hordeExtractPorts__________________.showToast)(error.message,'error');} finally {button.disabled=false;}
            return;
        }
        companion.socialPosts = (0, __hordeExtractPorts__________________.materializeCompanionStartingSocialPosts)(companion, Date.now());
        companion.socialFeedRuntime.lastPostAt = companion.socialPosts.length
            ? Math.max(...companion.socialPosts.map(post => post.createdAt)) : 0;
        companion.socialFeedRuntime.nextPostAt = (0, __hordeExtractPorts__________________.companionNextSocialPostAt)(companion, Date.now());
        companion.socialRelationship = {
            role: companion.socialPlayerRole,
            totalTips: 0,
            lastTipAt: 0,
            subscribedAt: ['subscriber', 'vip_subscriber'].includes(companion.socialPlayerRole) ? Date.now() : 0,
            engagement: 0
        };
        (0, __hordeExtractPorts__________________.persistCompanionRuntime)(companion);
        await (0, __hordeExtractPorts__________________.saveState)();
        (0, __hordeExtractPorts__________________.renderCompanionSocialStudio)(companion);
        (0, __hordeExtractPorts__________________.showToast)('Starter social profile applied to the current timeline.', 'success');
    };
    document.getElementById('cs-start-life-manual-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        const status = document.getElementById('cs-life-generator-status');
        if (!companion) return;
        const initializedAt = Date.now();
        (0, __hordeExtractPorts__________________.applyBuiltCompanionLife)(companion, buildProceduralCompanionLifeProfile(companion, initializedAt), initializedAt);
        await (0, __hordeExtractPorts__________________.saveState)();
        (0, __hordeExtractPorts__________________.renderCompanionLifeOverview)(companion);
    if(typeof vhStudioLifeHome==='function')vhStudioLifeHome(companion);
        vhBlueprintLifeSection(companion,'life');
        if (status) status.textContent = 'Editable starter life created locally. No model or provider was called.';
        (0, __hordeExtractPorts__________________.showToast)('Editable starter life created locally. No model was called.', 'success');
    };
    document.getElementById('cs-initialize-life-btn').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        if (companion) vhAIHelpers(companion, 'places');
    };
    document.getElementById('cs-allow-photos').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.allowPhotos = e.target.checked;
            const feedImages = document.getElementById('cs-social-feed-images');
            if (feedImages) feedImages.disabled = !companion.socialFeedEnabled || !e.target.checked;
        }
    };
    document.getElementById('cs-allow-voice-notes').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.allowVoiceNotes = e.target.checked;
    };
    document.getElementById('cs-voice-gender').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) companion.voiceGender = e.target.value;
    };
    document.getElementById('cs-tts-mode').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.ttsMode = e.target.value;
            if (e.target.value === 'kokoro' && companion.voice_profile?.engine !== 'kokoro') {
                companion.voice_profile = {engine:'kokoro',...window.KokoroTagDesigner.tags_to_formula([]),
                    character_id:String(companion.id),lang:'a'};
            }
            (0, __hordeExtractPorts__________________.updateTTSControlsVisibility)(e.target.value);
            if (e.target.value === 'openrouter' || e.target.value === 'local') {
                companion.ttsModel = '';
                companion.ttsVoice = '';
                (0, __hordeExtractPorts__________________.populateCompanionTTSModelPicker)(companion, true);
            }
        }
    };
    document.getElementById('cs-tts-model').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.ttsModel = e.target.value;
            const customInput = document.getElementById('cs-tts-model-custom');
            if (customInput) customInput.value = '';
            (0, __hordeExtractPorts__________________.populateCompanionTTSVoicePicker)(companion, e.target.value, true);
        }
    };
    document.getElementById('cs-tts-voice').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.ttsVoice = e.target.value;
            const custom = document.getElementById('cs-tts-voice-custom');
            if (custom) custom.value = '';
        }
    };
    document.getElementById('cs-tts-voice-custom').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const selected = document.getElementById('cs-tts-voice')?.value || 'alloy';
        if (companion) companion.ttsVoice = e.target.value.trim() || selected;
    };
    document.getElementById('cs-mood-baseline').oninput = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const val = livingClamp(parseInt(e.target.value) || 0, -100, 100);
        document.getElementById('cs-mood-baseline-out').textContent = val;
        if (companion) companion.moodBaseline.valence = val;
    };
    document.getElementById('cs-text-provider').onchange = (event) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.textProvider = (0, __hordeExtractPorts__________________.TEXT_PROVIDER_IDS).includes(event.target.value)
            ? event.target.value : 'provider';
        companion.model = '';
        companion.supportedParams = [];
        companion.inputModalities = ['text'];
        const custom = document.getElementById('cs-text-model-custom');
        if (custom) custom.value = '';
        (0, __hordeExtractPorts__________________.populateCompanionTextModelPicker)(companion, true);
    };
    document.getElementById('cs-image-source').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        companion.imageSource = ['openrouter', 'gptproto', 'nanogpt', 'horde', 'fal', 'local', 'local_image', 'comfyui', 'gemini', 'higgsfield', 'magnific'].includes(e.target.value)
            ? e.target.value : 'provider';
        companion.imageModel = '';
        companion.imageProviderTag = '';
        companion.imageParameters = {};
        companion.imageProviderOptions = {};
        companion.mcpImageTool = '';
        companion.mcpImageArguments = {};
        (0, __hordeExtractPorts__________________.updateCompanionImageSourceUI)(companion);
        if (['higgsfield', 'magnific'].includes(companion.imageSource)) (0, __hordeExtractPorts__________________.populateCompanionMcpTools)(companion);
        else if (!['comfyui','gemini'].includes(companion.imageSource)) (0, __hordeExtractPorts__________________.populateCompanionImageModelPicker)(companion, true);
    };
    document.getElementById('cs-mcp-tool-search').oninput = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.renderCompanionMcpToolResults)(companion);
    };
    document.getElementById('cs-refresh-mcp-tools').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.populateCompanionMcpTools)(companion, true);
    };
    document.getElementById('cs-image-model').onchange = (e) => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) {
            companion.imageModel = e.target.value;
            companion.imageProviderTag = '';
            const customImg = document.getElementById('cs-image-model-custom');
            if (customImg) customImg.value = '';
            (0, __hordeExtractPorts__________________.renderCompanionImageCapabilities)(companion);
        }
    };
    document.getElementById('cs-refresh-image-models').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (companion) (0, __hordeExtractPorts__________________.populateCompanionImageModelPicker)(companion, true);
    };
    const refreshTtsBtn = document.getElementById('cs-refresh-tts-models');
    if (refreshTtsBtn) {
        refreshTtsBtn.onclick = () => {
            const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
            if (companion) (0, __hordeExtractPorts__________________.populateCompanionTTSModelPicker)(companion, true);
        };
    }
    document.getElementById('cs-test-photo-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        const scene = document.getElementById('cs-photo-test-prompt').value.trim();
        const button = document.getElementById('cs-test-photo-btn');
        const status = document.getElementById('cs-photo-test-status');
        const result = document.getElementById('cs-photo-test-result');
        const image = document.getElementById('cs-photo-test-image');
        const includeReference = !!document.getElementById('cs-photo-test-use-reference')?.checked;
        if (!companion) return;
        if (!scene) {
            if (status) status.textContent = 'Describe the test photo first.';
            return (0, __hordeExtractPorts__________________.showToast)('Describe the test photo first.', 'info');
        }
        button.disabled = true;
        button.textContent = 'Generating test photo…';
        result.classList.add('hidden');
        image.removeAttribute('src');
        const capture = (0, __hordeExtractPorts__________________.companionPhotoCapturePlan)(companion, scene, Date.now());
        const imageTarget = ['higgsfield', 'magnific'].includes(companion.imageSource)
            ? `${(0, __hordeExtractPorts__________________.HORDE_MCP_PROVIDERS)[companion.imageSource].label} · ${companion.mcpImageTool || 'no tool selected'}`
            : companion.imageSource === 'comfyui'
                ? 'ComfyUI workflow'
                : companion.imageSource === 'local_image'
                    ? `Local image server · ${companion.imageModel || 'local-image'}`
                    : `${(0, __hordeExtractPorts__________________.providerDisplayName)((0, __hordeExtractPorts__________________.companionImageProviderId)(companion))} · ${companion.imageModel || (0, __hordeExtractPorts__________________.companionImageModelFallback)((0, __hordeExtractPorts__________________.companionImageProviderId)(companion))}`;
        if (status) {
            status.textContent = `${capture.label}: ${capture.reason} Sending the production photo request to ${imageTarget}${includeReference ? ' with the identity reference…' : ' without a reference…'}`;
        }
        let referenceFallbackUsed = false, referenceSelection = null;
        try {
            const photo = await (0, __hordeExtractPorts__________________.generateCompanionPhoto)(companion, scene, {
                includeReference,
                onReferenceSelection: selection => { referenceSelection=selection; },
                onReferenceFallback: () => {
                    referenceFallbackUsed = true;
                    if (status) status.textContent = 'The provider blocked the identity reference. Retrying safely from the written appearance…';
                }
            });
            await (0, __hordeExtractPorts__________________.loadGeneratedImage)(image, photo);
            result.classList.remove('hidden');
            if (status) status.textContent = referenceSelection?.omitted?.length
                ? `Success — ${capture.label}. ComfyUI attached ${referenceSelection.attached.join('; ')}. Not attached: ${referenceSelection.omitted.join('; ')}.`
                : referenceFallbackUsed
                ? `${capture.label}. Generated without the blocked reference. Chat photos will recover the same way, but identity fidelity may be lower.`
                : `Success — ${capture.label}. Chat photos use this exact situation-aware camera plan, model and reference-image path.`;
            (0, __hordeExtractPorts__________________.showToast)(referenceFallbackUsed
                ? 'Reference was blocked; generated from the written appearance instead.'
                : 'Test photo generated successfully.', referenceFallbackUsed ? 'info' : 'success');
        } catch (error) {
            console.warn('Test photo generation failed:', error);
            image.removeAttribute('src');
            result.classList.add('hidden');
            if (status) status.textContent = `Generation failed: ${error.message}`;
            (0, __hordeExtractPorts__________________.showToast)('Photo test failed: ' + error.message, 'error');
        } finally {
            button.disabled = false;
            button.textContent = 'Generate test photo';
        }
    };
    document.getElementById('cs-preview-voice-btn').onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        const button = document.getElementById('cs-preview-voice-btn');
        const status = document.getElementById('cs-voice-preview-status');
        const sampleInput = document.getElementById('cs-voice-sample-text');
        const sampleText = sampleInput?.value.trim() || `Hey, it's ${companion.name || 'me'}. This is what I sound like.`;
        button.disabled = true;
        button.textContent = '■ Playing…';
        if (status) status.textContent = ['openrouter', 'local'].includes(companion.ttsMode) ? 'Generating neural speech…' : 'Starting browser voice…';
        const finish = () => {
            button.disabled = false;
            button.textContent = '▶ Play Sample Line';
            if (status && /generating|starting|playing/i.test(status.textContent)) status.textContent = 'Preview finished.';
        };
        (0, __hordeExtractPorts__________________.speakCompanionLine)(companion, sampleText, finish);
    };

    const runCompanionStudioSave = async () => {
        const status = document.getElementById('vh-save-status');
        if (typeof vhSaveStudio === 'function') {
            try {
                return await vhSaveStudio();
            } catch (error) {
                console.error('Virtual Human save failed:', error);
                if (status) {
                    status.textContent = `Save failed: ${error.message || error}`;
                    status.setAttribute('data-error', 'true');
                }
                return false;
            }
        }
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        if (!companion) {
            if (status) status.textContent = 'No Virtual Human selected to save.';
            return false;
        }
        try {
            await (0, __hordeExtractPorts__________________.saveState)();
            (0, __hordeExtractPorts__________________.renderCompanionsGrid)();
            if (status) {
                status.removeAttribute('data-error');
                status.textContent = 'Saved to character template.';
            }
            return true;
        } catch (error) {
            console.error('Virtual Human template save failed:', error);
            if (status) {
                status.textContent = `Template save failed: ${error.message || error}`;
                status.setAttribute('data-error', 'true');
            }
            return false;
        }
    };

    const saveCompanionButton=document.getElementById('save-companion-btn');
    const closeCompanionStudioButton=document.getElementById('close-companion-studio-btn');
    const openCompanionChatButton=document.getElementById('open-companion-chat-btn');
    const exportCompanionButton=document.getElementById('export-companion-btn');
    const deleteCompanionButton=document.getElementById('delete-companion-btn');
    const companionChatBackButton=document.getElementById('companion-chat-back-btn');
    const companionChatEditButton=document.getElementById('companion-chat-edit-btn');
    const companionSimulationButton=document.getElementById('companion-simulation-btn');
    const closeSimulationButton=document.getElementById('close-companion-simulation-btn');
    if (saveCompanionButton) saveCompanionButton.onclick = () => { runCompanionStudioSave(); };
    if (closeCompanionStudioButton) closeCompanionStudioButton.onclick = async () => {
        if (!await runCompanionStudioSave()) return;
        (0, __hordeExtractPorts__________________.switchView)('companions');
    };
    if (openCompanionChatButton) openCompanionChatButton.onclick = async () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        if (!companion) return;
        const issues = (0, __hordeExtractPorts__________________.companionReadinessIssues)(companion);
        if (issues.length) {
            (0, __hordeExtractPorts__________________.showToast)(`Finish this human first: ${issues.join(' and ')}.`, 'info');
            (0, __hordeExtractPorts__________________.activateCompanionStudioTab)('cs-identity');
            return;
        }
        if (!await runCompanionStudioSave()) return;
        (0, __hordeExtractPorts__________________.state).activeCompanionId = companion.id;
        (0, __hordeExtractPorts__________________.switchView)('companionChat');
    };
    if (exportCompanionButton) exportCompanionButton.onclick = () => {
        const companion = (0, __hordeExtractPorts__________________.commitCompanionStudioForm)();
        if (!companion) return (0, __hordeExtractPorts__________________.showToast)('No Virtual Human selected to export.', 'error');
        (0, __hordeExtractPorts__________________.exportCompanionArchive)(companion.id);
    };
    if (deleteCompanionButton) deleteCompanionButton.onclick = async () => {
        const companion = (0, __hordeExtractPorts__________________.getCompanion)((0, __hordeExtractPorts__________________.state).editingCompanionId);
        if (!companion) return;
        if (!confirm(`Delete "${companion.name}"? This cannot be undone.`)) return;
        (0, __hordeExtractPorts__________________.deleteCompanion)(companion.id);
        await (0, __hordeExtractPorts__________________.saveState)();
        (0, __hordeExtractPorts__________________.showToast)('Virtual human deleted', 'success');
        (0, __hordeExtractPorts__________________.switchView)('companions');
    };
    if (companionChatBackButton) companionChatBackButton.onclick = () => (0, __hordeExtractPorts__________________.switchView)('companions');
    if (companionChatEditButton) companionChatEditButton.onclick = () => {
        if ((0, __hordeExtractPorts__________________.state).activeCompanionId) { (0, __hordeExtractPorts__________________.openCompanionStudio)((0, __hordeExtractPorts__________________.state).activeCompanionId); (0, __hordeExtractPorts__________________.switchView)('companionStudio'); }
    };
    if (companionSimulationButton) companionSimulationButton.onclick = (0, __hordeExtractPorts__________________.openCompanionSimulationDetails);
    if (closeSimulationButton) closeSimulationButton.onclick = () => {
        const simulationOverlay=document.getElementById('companion-simulation-overlay');
        if(simulationOverlay) simulationOverlay.classList.add('hidden');
    };

    (0, __hordeExtractPorts__________________.setupCompanionTimelineControls)();
    (0, __hordeExtractPorts__________________.setupCompanionComposer)();
    (0, __hordeExtractPorts__________________.setupCompanionSocialPanel)();
    (0, __hordeExtractPorts__________________.setupCompanionCall)();
}
return { setupCompanionsLogic };
}
__hordeExtractRoot__________________.HordeCompanionStudioController = { create };
})(globalThis);
