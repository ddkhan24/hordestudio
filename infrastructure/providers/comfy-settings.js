/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot______) {
function create(__hordeExtractPorts______) {
function normalizeComfyWorkflowProfile(raw, index = 0) {
    const source = isPlainObject(raw) ? raw : {};
    return {
        id: String(source.id || `comfy_profile_${index + 1}`).replace(/[^a-z0-9_-]/gi, '_').slice(0, 80),
        name: String(source.name || `Workflow ${index + 1}`).trim().slice(0, 100) || `Workflow ${index + 1}`,
        workflow: isPlainObject(source.workflow) ? source.workflow : {},
        promptNode: String(source.promptNode || '').slice(0, 100),
        promptInput: String(source.promptInput || 'text').slice(0, 100) || 'text',
        referenceNode: String(source.referenceNode || '').slice(0, 100),
        referenceMode: source.referenceMode === 'all' ? 'all' : 'fit'
    };
}

function ensureComfyWorkflowProfiles(settings = (0, __hordeExtractPorts______.state).globalSettings) {
    let profiles = (Array.isArray(settings.comfyWorkflowProfiles) ? settings.comfyWorkflowProfiles : [])
        .map((0, __hordeExtractPorts______.normalizeComfyWorkflowProfile)).slice(0, 50);
    if (!profiles.length) {
        profiles = [(0, __hordeExtractPorts______.normalizeComfyWorkflowProfile)({
            id: 'comfy_default', name: 'Default workflow', workflow: settings.comfyWorkflow,
            promptNode: settings.comfyPromptNode, promptInput: settings.comfyPromptInput,
            referenceNode: settings.comfyReferenceNode
        })];
    }
    const ids = new Set();
    profiles.forEach((profile, index) => {
        if (!profile.id || ids.has(profile.id)) profile.id = `comfy_profile_${index + 1}_${Date.now().toString(36)}`;
        ids.add(profile.id);
    });
    settings.comfyWorkflowProfiles = profiles;
    if (!profiles.some(profile => profile.id === settings.activeComfyWorkflowId)) {
        settings.activeComfyWorkflowId = profiles[0].id;
    }
    const active = profiles.find(profile => profile.id === settings.activeComfyWorkflowId) || profiles[0];
    settings.comfyWorkflow = active.workflow;
    settings.comfyPromptNode = active.promptNode;
    settings.comfyPromptInput = active.promptInput;
    settings.comfyReferenceNode = active.referenceNode;
    return profiles;
}

function activeComfyWorkflowProfile(settings = (0, __hordeExtractPorts______.state).globalSettings) {
    const profiles = (0, __hordeExtractPorts______.ensureComfyWorkflowProfiles)(settings);
    return profiles.find(profile => profile.id === settings.activeComfyWorkflowId) || profiles[0];
}

function loadComfyWorkflowProfileForm(profile) {
    const value = (0, __hordeExtractPorts______.normalizeComfyWorkflowProfile)(profile || {});
    const workflow = document.getElementById('global-comfy-workflow');
    if (workflow) workflow.value = Object.keys(value.workflow).length
        ? JSON.stringify(value.workflow, null, 2) : '';
    const promptNode = document.getElementById('global-comfy-prompt-node');
    const promptInput = document.getElementById('global-comfy-prompt-input');
    const referenceNode = document.getElementById('global-comfy-reference-node');
    const referenceMode = document.getElementById('global-comfy-reference-mode');
    if (promptNode) promptNode.value = value.promptNode;
    if (promptInput) promptInput.value = value.promptInput || 'text';
    if (referenceNode) referenceNode.value = value.referenceNode;
    if (referenceMode) referenceMode.value = value.referenceMode;
}

function captureActiveComfyWorkflowForm() {
    const settings = (0, __hordeExtractPorts______.state).globalSettings;
    const profile = (0, __hordeExtractPorts______.activeComfyWorkflowProfile)(settings);
    const rawWorkflow = document.getElementById('global-comfy-workflow')?.value.trim() || '';
    let workflow = {};
    if (rawWorkflow) {
        workflow = JSON.parse(rawWorkflow);
        if (!isPlainObject(workflow)) throw new Error('ComfyUI workflow must be a JSON object.');
    }
    profile.workflow = workflow;
    profile.promptNode = String(document.getElementById('global-comfy-prompt-node')?.value || '').trim().slice(0, 100);
    profile.promptInput = String(document.getElementById('global-comfy-prompt-input')?.value || 'text').trim().slice(0, 100) || 'text';
    profile.referenceNode = String(document.getElementById('global-comfy-reference-node')?.value || '').trim().slice(0, 100);
    profile.referenceMode = document.getElementById('global-comfy-reference-mode')?.value === 'all' ? 'all' : 'fit';
    settings.comfyWorkflow = profile.workflow;
    settings.comfyPromptNode = profile.promptNode;
    settings.comfyPromptInput = profile.promptInput;
    settings.comfyReferenceNode = profile.referenceNode;
    return profile;
}

function renderComfyWorkflowProfileControls() {
    const settings = (0, __hordeExtractPorts______.state).globalSettings;
    const profiles = (0, __hordeExtractPorts______.ensureComfyWorkflowProfiles)(settings);
    const select = document.getElementById('global-comfy-profile');
    if (!select) return;
    select.innerHTML = profiles.map(profile =>
        `<option value="${(0, __hordeExtractPorts______.escapeHTML)(profile.id)}"${profile.id === settings.activeComfyWorkflowId ? ' selected' : ''}>${(0, __hordeExtractPorts______.escapeHTML)(profile.name)}</option>`
    ).join('');
    document.getElementById('global-comfy-delete-profile').disabled = profiles.length <= 1;
    (0, __hordeExtractPorts______.loadComfyWorkflowProfileForm)((0, __hordeExtractPorts______.activeComfyWorkflowProfile)(settings));
}

function setupComfyWorkflowProfileControls() {
    const select = document.getElementById('global-comfy-profile');
    if (!select || select.dataset.ready === 'true') return;
    select.dataset.ready = 'true';
    const changeProfile = nextId => {
        try { (0, __hordeExtractPorts______.captureActiveComfyWorkflowForm)(); }
        catch (error) {
            select.value = (0, __hordeExtractPorts______.state).globalSettings.activeComfyWorkflowId;
            (0, __hordeExtractPorts______.showToast)('Fix the current workflow JSON before switching profiles.', 'error');
            return false;
        }
        if ((0, __hordeExtractPorts______.ensureComfyWorkflowProfiles)().some(profile => profile.id === nextId)) {
            (0, __hordeExtractPorts______.state).globalSettings.activeComfyWorkflowId = nextId;
        }
        (0, __hordeExtractPorts______.renderComfyWorkflowProfileControls)();
        return true;
    };
    select.onchange = event => changeProfile(event.target.value);
    document.getElementById('global-comfy-new-profile').onclick = () => {
        try { (0, __hordeExtractPorts______.captureActiveComfyWorkflowForm)(); }
        catch (error) { return (0, __hordeExtractPorts______.showToast)('Fix the current workflow JSON before adding a profile.', 'error'); }
        const name = prompt('Name this ComfyUI workflow:', `Workflow ${(0, __hordeExtractPorts______.ensureComfyWorkflowProfiles)().length + 1}`);
        if (name === null) return;
        const profile = (0, __hordeExtractPorts______.normalizeComfyWorkflowProfile)({
            id: `comfy_${Date.now().toString(36)}`, name: name.trim() || 'Untitled workflow'
        });
        (0, __hordeExtractPorts______.state).globalSettings.comfyWorkflowProfiles.push(profile);
        (0, __hordeExtractPorts______.state).globalSettings.activeComfyWorkflowId = profile.id;
        (0, __hordeExtractPorts______.renderComfyWorkflowProfileControls)();
    };
    document.getElementById('global-comfy-duplicate-profile').onclick = () => {
        let source;
        try { source = (0, __hordeExtractPorts______.captureActiveComfyWorkflowForm)(); }
        catch (error) { return (0, __hordeExtractPorts______.showToast)('Fix the current workflow JSON before duplicating it.', 'error'); }
        const name = prompt('Name this workflow copy:', `${source.name} copy`);
        if (name === null) return;
        const profile = (0, __hordeExtractPorts______.normalizeComfyWorkflowProfile)({
            ...(0, __hordeExtractPorts______.safeJsonClone)(source), id: `comfy_${Date.now().toString(36)}`,
            name: name.trim() || `${source.name} copy`
        });
        (0, __hordeExtractPorts______.state).globalSettings.comfyWorkflowProfiles.push(profile);
        (0, __hordeExtractPorts______.state).globalSettings.activeComfyWorkflowId = profile.id;
        (0, __hordeExtractPorts______.renderComfyWorkflowProfileControls)();
    };
    document.getElementById('global-comfy-delete-profile').onclick = () => {
        const profiles = (0, __hordeExtractPorts______.ensureComfyWorkflowProfiles)();
        const active = (0, __hordeExtractPorts______.activeComfyWorkflowProfile)();
        if (profiles.length <= 1) return (0, __hordeExtractPorts______.showToast)('Keep at least one ComfyUI workflow profile.', 'error');
        if (!confirm(`Delete the ComfyUI workflow “${active.name}”?`)) return;
        (0, __hordeExtractPorts______.state).globalSettings.comfyWorkflowProfiles = profiles.filter(profile => profile.id !== active.id);
        (0, __hordeExtractPorts______.state).globalSettings.activeComfyWorkflowId = (0, __hordeExtractPorts______.state).globalSettings.comfyWorkflowProfiles[0].id;
        (0, __hordeExtractPorts______.renderComfyWorkflowProfileControls)();
    };
}
return { normalizeComfyWorkflowProfile, ensureComfyWorkflowProfiles, activeComfyWorkflowProfile, loadComfyWorkflowProfileForm, captureActiveComfyWorkflowForm, renderComfyWorkflowProfileControls, setupComfyWorkflowProfileControls };
}
__hordeExtractRoot______.HordeComfySettings = { create };
})(globalThis);
