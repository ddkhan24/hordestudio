/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
function chatInteractionKey() {
    return (0, __hordeExtractPorts__.getCurrentSession)()?.id || (0, __hordeExtractPorts__.state).activeRoomId || (0, __hordeExtractPorts__.state).activeCharId || '';
}

function chatModelInputModalities(character, catalogModel = null) {
    const live = Array.isArray(catalogModel?.architecture?.input_modalities)
        ? catalogModel.architecture.input_modalities : [];
    const stored = Array.isArray(character?.modelInputModalities) ? character.modelInputModalities : [];
    return [...new Set((live.length ? live : stored).map(value => String(value).toLowerCase()).filter(Boolean))];
}

function chatImageGenerationProvider(character) {
    const capability = (0, __hordeExtractPorts__.normalizeChatCreatorCapabilities)(character?.chatCapabilities);
    return capability.imageProvider === 'inherit' ? (0, __hordeExtractPorts__.normalizedProviderId)() : capability.imageProvider;
}

function chatRuntimeCapabilities(character) {
    const creator = (0, __hordeExtractPorts__.normalizeChatCreatorCapabilities)(character?.chatCapabilities);
    const modelId = character?.model || (0, __hordeExtractPorts__.state).globalSettings.defaultModel || '';
    const model = (0, __hordeExtractPorts__.openRouterModels).find(item => item.id === modelId) || null;
    const inputs = new Set((0, __hordeExtractPorts__.chatModelInputModalities)(character, model));
    const provider = (0, __hordeExtractPorts__.normalizedProviderId)();
    const imageProvider = (0, __hordeExtractPorts__.chatImageGenerationProvider)(character);
    return {
        creator, provider, modelId, inputs,
        image: creator.imageUpload && inputs.has('image'),
        pdf: creator.pdfUpload && (provider === 'openrouter' || inputs.has('file') || inputs.has('pdf')),
        audio: creator.audioUpload && inputs.has('audio'),
        video: creator.videoUpload && inputs.has('video'),
        web: creator.webSearch && provider === 'openrouter',
        imageGeneration: creator.imageGeneration && (0, __hordeExtractPorts__.providerHasCredentials)(imageProvider),
        imageProvider
    };
}

function chatPendingForCurrentSession() {
    const key = (0, __hordeExtractPorts__.chatInteractionKey)();
    if (!(0, __hordeExtractPorts__.chatPendingAttachments).has(key)) (0, __hordeExtractPorts__.chatPendingAttachments).set(key, []);
    return (0, __hordeExtractPorts__.chatPendingAttachments).get(key);
}

function humanFileSize(bytes) {
    const value = Math.max(0, Number(bytes) || 0);
    if (value < 1024) return `${value} B`;
    if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function chatAttachmentIcon(kind) {
    return ({ image: '🖼️', pdf: '📄', audio: '🎙️', video: '🎬' })[kind] || '📎';
}

function chatAttachmentLimit(kind) {
    return ({ image: 25, pdf: 25, audio: 30, video: 75 })[kind] * 1024 * 1024;
}

function renderPendingChatAttachments() {
    const tray = document.getElementById('chat-attachment-tray');
    if (!tray) return;
    const pending = (0, __hordeExtractPorts__.chatPendingForCurrentSession)();
    tray.classList.toggle('hidden', pending.length === 0);
    tray.innerHTML = '';
    pending.forEach((item, index) => {
        const chip = document.createElement('div');
        chip.className = 'chat-attachment-chip';
        const preview = item.kind === 'image'
            ? `<img src="${(0, __hordeExtractPorts__.escapeHTML)(item.previewUrl)}" alt="">`
            : `<span class="chat-attachment-icon" aria-hidden="true">${(0, __hordeExtractPorts__.chatAttachmentIcon)(item.kind)}</span>`;
        chip.innerHTML = `${preview}<span><strong title="${(0, __hordeExtractPorts__.escapeHTML)(item.file.name)}">${(0, __hordeExtractPorts__.escapeHTML)(item.file.name)}</strong><small>${(0, __hordeExtractPorts__.humanFileSize)(item.file.size)}</small></span><button class="chat-attachment-remove" type="button" aria-label="Remove ${(0, __hordeExtractPorts__.escapeHTML)(item.file.name)}">×</button>`;
        chip.querySelector('button').onclick = () => {
            if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
            pending.splice(index, 1);
            (0, __hordeExtractPorts__.renderPendingChatAttachments)();
            (0, __hordeExtractPorts__.updateChatSendButton)();
        };
        tray.appendChild(chip);
    });
}

function updateChatSendButton() {
    const button = document.getElementById('send-btn');
    const input = document.getElementById('user-input');
    if (!button || (0, __hordeExtractPorts__.generationController)) return;
    const hasDestination = !!((0, __hordeExtractPorts__.state).activeCharId || (0, __hordeExtractPorts__.state).activeRoomId);
    const hasInput = !!input?.value.trim() || (0, __hordeExtractPorts__.chatPendingForCurrentSession)().length > 0;
    button.disabled = !hasDestination || !hasInput;
}

function renderChatCapabilityBar() {
    const bar = document.getElementById('chat-capability-bar');
    if (!bar) return;
    const character = !(0, __hordeExtractPorts__.state).activeRoomId ? (0, __hordeExtractPorts__.state).characters.find(item => item.id === (0, __hordeExtractPorts__.state).activeCharId) : null;
    if (!character) {
        bar.classList.add('hidden');
        document.getElementById('chat-attachment-tray')?.classList.add('hidden');
        return;
    }
    const runtime = (0, __hordeExtractPorts__.chatRuntimeCapabilities)(character);
    const attachKinds = ['image', 'pdf', 'audio', 'video'].filter(kind => runtime[kind]);
    const attach = document.getElementById('chat-attach-btn');
    const web = document.getElementById('chat-web-btn');
    const imageMode = document.getElementById('chat-image-mode-btn');
    const note = document.getElementById('chat-capability-note');
    const key = (0, __hordeExtractPorts__.chatInteractionKey)();
    const any = attachKinds.length || runtime.web || runtime.imageGeneration;
    bar.classList.toggle('hidden', !any);
    attach?.classList.toggle('hidden', attachKinds.length === 0);
    web?.classList.toggle('hidden', !runtime.web);
    imageMode?.classList.toggle('hidden', !runtime.imageGeneration);
    if (web) {
        const active = runtime.web && (0, __hordeExtractPorts__.chatWebSearchBySession).get(key) === true;
        web.classList.toggle('active', active);
        web.setAttribute('aria-pressed', String(active));
    }
    if (imageMode) {
        const active = runtime.imageGeneration && (0, __hordeExtractPorts__.chatImageModeBySession).get(key) === true;
        imageMode.classList.toggle('active', active);
        imageMode.setAttribute('aria-pressed', String(active));
        document.querySelector('#chat-view .input-wrap')?.classList.toggle('chat-image-mode', active);
        const input = document.getElementById('user-input');
        const recipient = document.getElementById('chat-char-name')?.textContent;
        if (input) input.placeholder = active ? 'Describe the image to create…'
            : recipient && recipient !== 'Select a character' ? 'Message ' + recipient + '…' : 'Type your message...';
    }
    document.querySelectorAll('#chat-attach-menu [data-chat-attachment]').forEach(button => {
        button.disabled = !attachKinds.includes(button.dataset.chatAttachment);
        button.classList.toggle('hidden', button.disabled);
    });
    if (note) note.textContent = runtime.web && (0, __hordeExtractPorts__.chatWebSearchBySession).get(key) ? 'Live search may add cost' : '';
    (0, __hordeExtractPorts__.renderPendingChatAttachments)();
    (0, __hordeExtractPorts__.updateChatSendButton)();

    if (!(0, __hordeExtractPorts__.openRouterModels).length) (0, __hordeExtractPorts__.getOpenRouterModels)().then(() => {
        if ((0, __hordeExtractPorts__.state).activeCharId === character.id) (0, __hordeExtractPorts__.renderChatCapabilityBar)();
    }).catch(() => {});
}

function addPendingChatFiles(kind, files) {
    const character = (0, __hordeExtractPorts__.state).characters.find(item => item.id === (0, __hordeExtractPorts__.state).activeCharId);
    const runtime = character ? (0, __hordeExtractPorts__.chatRuntimeCapabilities)(character) : null;
    if (!runtime?.[kind]) return (0, __hordeExtractPorts__.showToast)(`The creator and selected model have not enabled ${kind} input.`, 'info');
    const pending = (0, __hordeExtractPorts__.chatPendingForCurrentSession)();
    for (const file of Array.from(files || []).slice(0, 8)) {
        if (file.size > (0, __hordeExtractPorts__.chatAttachmentLimit)(kind)) {
            (0, __hordeExtractPorts__.showToast)(`${file.name} is too large. ${kind} attachments are limited to ${(0, __hordeExtractPorts__.humanFileSize)((0, __hordeExtractPorts__.chatAttachmentLimit)(kind))}.`, 'error');
            continue;
        }
        if (pending.reduce((sum, item) => sum + item.file.size, 0) + file.size > 100 * 1024 * 1024) {
            (0, __hordeExtractPorts__.showToast)('This message exceeds the 100 MB attachment limit.', 'error');
            break;
        }
        pending.push({ kind, file, previewUrl: kind === 'image' ? URL.createObjectURL(file) : '' });
    }
    (0, __hordeExtractPorts__.renderPendingChatAttachments)();
    (0, __hordeExtractPorts__.updateChatSendButton)();
}

function setupChatCapabilityControls() {
    const attach = document.getElementById('chat-attach-btn');
    if (!attach || attach.dataset.bound === 'true') return;
    attach.dataset.bound = 'true';
    const menu = document.getElementById('chat-attach-menu');
    attach.onclick = () => {
        const open = menu.classList.toggle('hidden') === false;
        attach.setAttribute('aria-expanded', String(open));
    };
    document.querySelectorAll('#chat-attach-menu [data-chat-attachment]').forEach(button => {
        button.onclick = () => {
            menu.classList.add('hidden');
            attach.setAttribute('aria-expanded', 'false');
            document.getElementById(`chat-${button.dataset.chatAttachment}-input`)?.click();
        };
    });
    ['image', 'pdf', 'audio', 'video'].forEach(kind => {
        const input = document.getElementById(`chat-${kind}-input`);
        if (input) input.onchange = () => {
            (0, __hordeExtractPorts__.addPendingChatFiles)(kind, input.files);
            input.value = '';
        };
    });
    document.getElementById('chat-web-btn').onclick = () => {
        const key = (0, __hordeExtractPorts__.chatInteractionKey)();
        (0, __hordeExtractPorts__.chatWebSearchBySession).set(key, (0, __hordeExtractPorts__.chatWebSearchBySession).get(key) !== true);
        (0, __hordeExtractPorts__.renderChatCapabilityBar)();
    };
    document.getElementById('chat-image-mode-btn').onclick = () => {
        const key = (0, __hordeExtractPorts__.chatInteractionKey)();
        (0, __hordeExtractPorts__.chatImageModeBySession).set(key, (0, __hordeExtractPorts__.chatImageModeBySession).get(key) !== true);
        (0, __hordeExtractPorts__.renderChatCapabilityBar)();
        document.getElementById('user-input')?.focus();
    };
}

async function deleteChatMessageAssets(message) {
    for (const attachment of Array.isArray(message?.attachments) ? message.attachments : []) {
        if (!attachment?.id) continue;
        await (0, __hordeExtractPorts__.HordeDB).delete(`chatAsset:${attachment.id}`).catch(() => {});
        const url = (0, __hordeExtractPorts__.chatAssetObjectUrls).get(attachment.id);
        if (url) URL.revokeObjectURL(url);
        (0, __hordeExtractPorts__.chatAssetObjectUrls).delete(attachment.id);
    }
}

async function chatAttachmentBlob(attachment) {
    return attachment?.id ? (0, __hordeExtractPorts__.HordeDB).get(`chatAsset:${attachment.id}`).catch(() => null) : null;
}

async function chatAttachmentObjectUrl(attachment) {
    if (!attachment?.id) {
        const remote = String(attachment?.url || '');
        return /^(?:https:\/\/|data:image\/)/i.test(remote) ? remote : '';
    }
    if ((0, __hordeExtractPorts__.chatAssetObjectUrls).has(attachment.id)) return (0, __hordeExtractPorts__.chatAssetObjectUrls).get(attachment.id);
    const blob = await (0, __hordeExtractPorts__.chatAttachmentBlob)(attachment);
    if (!blob) return '';
    const url = URL.createObjectURL(blob);
    (0, __hordeExtractPorts__.chatAssetObjectUrls).set(attachment.id, url);
    return url;
}

function audioFormatFromMime(mime) {
    if (/wav/i.test(mime)) return 'wav';
    if (/webm/i.test(mime)) return 'webm';
    if (/ogg/i.test(mime)) return 'ogg';
    if (/mp4|m4a/i.test(mime)) return 'mp4';
    return 'mp3';
}

function normalizeChatCitations(values) {
    const list = Array.isArray(values) ? values : [];
    const byUrl = new Map();
    list.forEach(value => {
        const citation = value?.url_citation || value;
        const url = String(citation?.url || '').trim();
        if (!/^https?:\/\//i.test(url)) return;
        byUrl.set(url, { url, title: String(citation.title || new URL(url).hostname).slice(0, 240) });
    });
    return [...byUrl.values()].slice(0, 30);
}
return { chatInteractionKey, chatModelInputModalities, chatImageGenerationProvider, chatRuntimeCapabilities, chatPendingForCurrentSession, humanFileSize, chatAttachmentIcon, chatAttachmentLimit, renderPendingChatAttachments, updateChatSendButton, renderChatCapabilityBar, addPendingChatFiles, setupChatCapabilityControls, deleteChatMessageAssets, chatAttachmentBlob, chatAttachmentObjectUrl, audioFormatFromMime, normalizeChatCitations };
}
(function (root, api) {
    root.HordeChatCapabilities = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot__, { create });
})(globalThis);
