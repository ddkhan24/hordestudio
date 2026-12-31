/* Shared, product-independent toast presentation. */
(function (root) {
'use strict';
const pending = new Map();

function showToast(msg, type = 'info', document = root.document) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    toast.setAttribute?.('role', type === 'error' ? 'alert' : 'status');
    for (const [prior, timeout] of pending) {
        if (prior.className !== toast.className || prior.textContent !== msg || prior.ownerDocument !== document) continue;
        root.clearTimeout(timeout);
        pending.delete(prior);
        prior.remove();
    }
    document.getElementById('toast-container').appendChild(toast);
    const timer = root.setTimeout(() => {
        pending.delete(toast);
        toast.remove();
    }, type === 'error' ? 8000 : 3000);
    pending.set(toast, timer);
}

function dispose() {
    for (const [toast, timer] of pending) {
        root.clearTimeout(timer);
        toast.remove();
    }
    pending.clear();
}

const api = Object.freeze({ showToast, dispose });
root.HordeNotifications = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
