/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___________) {
function create(__hordeExtractPorts___________) {
async function retryPendingStorageWrites() {
    // A rejected in-flight promise must settle before its coalescing guard is
    // cleared. Failed batches restore their dirty flags for this retry.
    for (let pass = 0; pass < 5; pass++) {
        await Promise.all([(0, __hordeExtractPorts___________.saveStateInFlight), (0, __hordeExtractPorts___________.worldSaveInFlight), (0, __hordeExtractPorts___________.virtualHumanSaveInFlight)]
            .filter(Boolean).map(pending => pending.catch(() => {})));
        if (!(0, __hordeExtractPorts___________.saveStateQueued) && !(0, __hordeExtractPorts___________.worldSaveQueued) && !(0, __hordeExtractPorts___________.virtualHumanSaveScope)) return;
        if ((0, __hordeExtractPorts___________.saveStateQueued)) await (0, __hordeExtractPorts___________.saveState)();
        if ((0, __hordeExtractPorts___________.worldSaveQueued)) await (0, __hordeExtractPorts___________.saveWorldsState)();
        if ((0, __hordeExtractPorts___________.virtualHumanSaveScope)) await (0, __hordeExtractPorts___________.saveVirtualHumansState)();
    }
    throw Error('New changes kept arriving while storage recovered. Keep this tab open and retry saving.');
}

function showStorageFailureBanner(error) {
    if (!document.body) return;
    window.addEventListener('beforeunload', (0, __hordeExtractPorts___________.warnAboutUnsavedStorage));
    let banner = document.getElementById('storage-failure-banner');
    if (!banner) {
        banner = document.createElement('section');
        banner.id = 'storage-failure-banner';
        banner.setAttribute('role', 'alert');
        banner.innerHTML = '<strong>Saving is paused — keep this tab open</strong><p></p><div class="storage-failure-actions"><button type="button" data-action="retry" class="btn btn-secondary">Retry saving</button><button type="button" data-action="export" class="btn btn-primary">Export emergency memory copy</button></div><small>This copy may omit separately stored media and Virtual Human service lives. Do not close this tab until you have a verified backup.</small>';
        document.body.append(banner);
        banner.querySelector('[data-action="export"]').onclick = () => {
            (0, __hordeExtractPorts___________.exportEmergencyMemoryBackup)().catch(failure => {
                banner.querySelector('p').textContent = `Emergency export failed: ${failure.message || failure}`;
            });
        };
        banner.querySelector('[data-action="retry"]').onclick = async () => {
            const retry = banner.querySelector('[data-action="retry"]');
            retry.disabled = true;
            try {
                await (0, __hordeExtractPorts___________.HordeDB).verifyConnection();
                await (0, __hordeExtractPorts___________.retryPendingStorageWrites)();
                if ((0, __hordeExtractPorts___________.HordeDB).unresolvedWriteFailure) {
                    (0, __hordeExtractPorts___________.showStorageFailureBanner)(Error('The connection is open, but a previous write failed and may not have been retried. Export an emergency memory copy, then verify and re-save the affected work before closing this tab.'));
                } else {
                    (0, __hordeExtractPorts___________.clearStorageFailureBanner)();
                    (0, __hordeExtractPorts___________.showToast)('Storage reconnected and pending changes saved.', 'success');
                }
            } catch (failure) {
                (0, __hordeExtractPorts___________.showStorageFailureBanner)(failure);
            } finally { if (retry.isConnected) retry.disabled = false; }
        };
    }
    banner.querySelector('strong').textContent = (0, __hordeExtractPorts___________.HordeDB).db && (0, __hordeExtractPorts___________.HordeDB).unresolvedWriteFailure && !(0, __hordeExtractPorts___________.HordeDB).conflicted
        ? 'Some work may not be saved'
        : 'Saving is paused — keep this tab open';
    banner.querySelector('p').textContent = String(error?.message || error || 'The local database could not be reached.');
    banner.querySelector('[data-action="retry"]').hidden = (0, __hordeExtractPorts___________.HordeDB).conflicted || (0, __hordeExtractPorts___________.HordeDB).closedIntentionally;
}

function clearStorageFailureBanner() {
    document.getElementById('storage-failure-banner')?.remove();
    window.removeEventListener('beforeunload', (0, __hordeExtractPorts___________.warnAboutUnsavedStorage));
}

function warnAboutUnsavedStorage(event) {
    event.preventDefault();
    event.returnValue = '';
}

function showStartupStorageRecovery(error) {
    if (!(0, __hordeExtractPorts___________.HordeDB).db || document.getElementById('startup-recovery-screen')) return;
    const screen = document.createElement('section');
    screen.id = 'startup-recovery-screen';
    screen.setAttribute('role', 'alertdialog');
    screen.setAttribute('aria-modal', 'true');
    screen.setAttribute('aria-labelledby', 'startup-recovery-title');
    const card = document.createElement('div');
    card.className = 'startup-recovery-card';
    const title = document.createElement('h1');
    title.id = 'startup-recovery-title';
    title.textContent = 'Saved data needs recovery';
    const explanation = document.createElement('p');
    explanation.textContent = 'Horde Studio could not read part of your saved library. It has stopped normal startup rather than writing over that data.';
    const detail = document.createElement('p');
    detail.className = 'startup-recovery-detail';
    detail.textContent = String(error?.message || error || 'Unknown storage error');
    const guidance = document.createElement('p');
    guidance.textContent = 'You can restore a full backup here. If it contains Virtual Human lives already present in your local service, restore them on a clean service profile; existing lives are never silently overwritten.';
    const actions = document.createElement('div');
    actions.className = 'startup-recovery-actions';
    const choose = document.createElement('button');
    choose.type = 'button';
    choose.className = 'btn-primary';
    choose.textContent = 'Choose full backup to restore';
    const reload = document.createElement('button');
    reload.type = 'button';
    reload.className = 'btn-secondary';
    reload.textContent = 'Try loading again';
    reload.onclick = () => window.location.reload();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.hordebackup,.json';
    input.hidden = true;
    choose.onclick = () => input.click();
    input.onchange = async () => {
        const file = input.files?.[0];
        input.value = '';
        if (file) await (0, __hordeExtractPorts___________.importFullBackup)(file);
    };
    actions.append(choose, reload, input);
    card.append(title, explanation, detail, guidance, actions);
    screen.append(card);
    document.body.classList.add('startup-recovery-mode');
    document.body.append(screen);
    choose.focus();
}
return { retryPendingStorageWrites, showStorageFailureBanner, clearStorageFailureBanner, warnAboutUnsavedStorage, showStartupStorageRecovery };
}
(function (root, api) {
    root.HordeStorageRecovery = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot___________, { create });
})(globalThis);
