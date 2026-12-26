/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot______) {
function create(__hordeExtractPorts______) {
async function impersonateUser() {
    if ((0, __hordeExtractPorts______.generationController)) return (0, __hordeExtractPorts______.showToast)('Please wait for current generation to finish.', 'info');
    if (!(0, __hordeExtractPorts______.hasApiCredentials)()) return (0, __hordeExtractPorts______.showToast)('API Key missing (Settings).', 'error');

    const isRoom = !!(0, __hordeExtractPorts______.state).activeRoomId;
    const session = (0, __hordeExtractPorts______.getCurrentSession)();
    if (!session || !session.messages || !session.messages.length) return (0, __hordeExtractPorts______.showToast)('No history to write from.', 'info');

    const config = isRoom
        ? (0, __hordeExtractPorts______.state).rooms.find(r => r.id === (0, __hordeExtractPorts______.state).activeRoomId)
        : (0, __hordeExtractPorts______.state).characters.find(c => c.id === (0, __hordeExtractPorts______.state).activeCharId);
    if (!config) return;

    const persona = (0, __hordeExtractPorts______.state).personas.find(p => p.id === (0, __hordeExtractPorts______.state).activePersonaId);
    const personaDesc = persona ? (0, __hordeExtractPorts______.personaPromptText)(persona) : 'An engaged roleplayer.';

    const history = session.messages.slice(-20)
        .map(m => `${m.role === 'user' ? 'PLAYER' : 'CHARACTER'}: ${m.content}`)
        .join('\n\n');

    const btn = document.getElementById('impersonate-btn');
    const inputEl = document.getElementById('user-input');
    btn.disabled = true;
    btn.textContent = '⏳ Writing...';

    try {
        const response = await fetch((0, __hordeExtractPorts______.apiBase)() + '/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts______.authHeaders)() },
            body: JSON.stringify({
                model: config.model || (0, __hordeExtractPorts______.state).globalSettings.defaultModel,
                max_tokens: 400,
                messages: [
                    { role: 'system', content: `You are ghost-writing the PLAYER's next message in a roleplay. Write ONLY the player's reply — in first person, matching their voice and the scene's tone. No quotation wrappers, no meta-commentary, no character (non-player) dialogue.\n\nPLAYER PERSONA:\n${personaDesc}` },
                    { role: 'user', content: `Recent roleplay:\n\n${history}\n\nWrite the player's next message:` }
                ]
            })
        });
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error?.message || response.statusText);
        const draft = (await response.json()).choices?.[0]?.message?.content?.trim();
        if (!draft) throw new Error('Model returned an empty draft');

        inputEl.value = draft;
        inputEl.style.height = 'auto';
        inputEl.style.height = inputEl.scrollHeight + 'px';
        inputEl.dispatchEvent(new Event('input')); // enable send button
        inputEl.focus();
        (0, __hordeExtractPorts______.showToast)('Draft ready — edit or send.', 'success');
    } catch (err) {
        (0, __hordeExtractPorts______.showToast)('Impersonate failed: ' + err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = '✍️ Write for me';
    }
}
return { impersonateUser };
}
(function (root, api) {
    root.HordeChatImpersonation = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot______, { create });
})(globalThis);
