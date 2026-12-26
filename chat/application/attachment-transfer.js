/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
async function persistChatAttachment(item) {
    const id = (0, __hordeExtractPorts.newChatMemoryId)('asset');
    let blob = item.file;
    if (item.kind === 'image') {
        const normalized = await (0, __hordeExtractPorts.normalizeUploadedImage)(item.file, 1800, 0.88);
        blob = (0, __hordeExtractPorts.dataUrlToBlob)(normalized);
    }
    await (0, __hordeExtractPorts.HordeDB).set(`chatAsset:${id}`, blob);
    return { id, kind: item.kind, name: String(item.file.name || item.kind).slice(0, 240),
        mime: String(blob.type || item.file.type || '').slice(0, 120), size: blob.size };
}

async function chatProviderContent(message, text) {
    const attachments = Array.isArray(message?.attachments) ? message.attachments : [];
    if (!attachments.length || message.role !== 'user') return text;
    const parts = [{ type: 'text', text: text || 'Please consider the attached media.' }];
    for (const attachment of attachments) {
        const blob = await (0, __hordeExtractPorts.chatAttachmentBlob)(attachment);
        if (!blob) continue;
        const dataUrl = await (0, __hordeExtractPorts.blobToDataUrl)(blob);
        if (attachment.kind === 'image') parts.push({ type: 'image_url', image_url: { url: dataUrl } });
        else if (attachment.kind === 'video') parts.push({ type: 'video_url', video_url: { url: dataUrl } });
        else if (attachment.kind === 'pdf') parts.push({ type: 'file', file: { filename: attachment.name, file_data: dataUrl } });
        else if (attachment.kind === 'audio') parts.push({ type: 'input_audio', input_audio: {
            data: dataUrl.replace(/^data:[^,]+,/, ''), format: (0, __hordeExtractPorts.audioFormatFromMime)(attachment.mime) } });
    }
    return parts;
}
return { persistChatAttachment, chatProviderContent };
}
(function (root, api) {
    root.HordeChatAttachmentTransfer = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot, { create });
})(globalThis);
