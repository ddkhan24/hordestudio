/* Shared confirmation dialog presentation; callers own the command callback. */
(function (root) {
'use strict';
const handlers = new WeakMap();

function showConfirmModal(title, msg, onConfirm, okText = 'Confirm', cancelText = 'Cancel', document = root.document) {
    const overlay = document.getElementById('confirm-modal-overlay');
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-msg').textContent = msg;

    const okBtn = document.getElementById('confirm-ok-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');
    okBtn.textContent = okText;
    cancelBtn.textContent = cancelText;

    const modalEl = overlay.querySelector('.modal');
    if (modalEl) modalEl.classList.toggle('modal-confirm-wide', (msg || '').length > 280);
    overlay.classList.remove('hidden');

    const ok = () => {
        overlay.classList.add('hidden');
        if (onConfirm) onConfirm();
    };
    const cancel = () => {
        overlay.classList.add('hidden');
    };
    okBtn.onclick = ok;
    cancelBtn.onclick = cancel;
    handlers.set(document, { okBtn, cancelBtn, ok, cancel });
}

function dispose(document = root.document) {
    const owned = handlers.get(document);
    if (!owned) return;
    if (owned.okBtn.onclick === owned.ok) owned.okBtn.onclick = null;
    if (owned.cancelBtn.onclick === owned.cancel) owned.cancelBtn.onclick = null;
    handlers.delete(document);
}

const api = Object.freeze({ showConfirmModal, dispose });
root.HordeDialogs = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
