/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____________) {
function create(__hordeExtractPorts_____________) {
function clearWorldTurnError() {
    document.getElementById('world-turn-error')?.classList.add('hidden');
    const debug = document.getElementById('world-turn-error-debug');
    if (debug) debug.hidden = true;
}

function showWorldTurnError(message, attemptId = null) {
    const alert = document.getElementById('world-turn-error');
    const text = document.getElementById('world-turn-error-text');
    if (!alert || !text) return (0, __hordeExtractPorts_____________.showToast)(message, 'error');
    text.textContent = message;
    alert.classList.remove('hidden');
    const debug = document.getElementById('world-turn-error-debug');
    if (debug) {
        debug.hidden = !attemptId;
        debug.onclick = () => {
            (0, __hordeExtractPorts_____________.setWorldStatusTab)('debug');
            const world = (0, __hordeExtractPorts_____________.state).worlds.find(item => item.id === (0, __hordeExtractPorts_____________.state).activeWorldId);
            const sess = (0, __hordeExtractPorts_____________.getCurrentWorldSession)();
            if (!world || !sess) return;
            const match = (0, __hordeExtractPorts_____________.worldTurnDebugRows)(world, sess).find(item => item.attemptId === attemptId);
            if (match) __hordeExtractPorts_____________.worldDebugSelectedTurnKey = match.key;
            (0, __hordeExtractPorts_____________.renderWorldTurnDebug)(world, sess);
        };
    }
    const dismiss = document.getElementById('world-turn-error-dismiss');
    if (dismiss) dismiss.onclick = (0, __hordeExtractPorts_____________.clearWorldTurnError);
}
return { clearWorldTurnError, showWorldTurnError };
}
__hordeExtractRoot_____________.HordeWorldTurnErrorUi = { create };
})(globalThis);
