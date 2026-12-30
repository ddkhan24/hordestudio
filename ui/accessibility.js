/* Shared DOM accessibility enhancement and document lifecycle. */
(function (root) {
'use strict';
const bindings = new WeakMap();

function enhanceAccessibility(rootElement = root.document, document = rootElement.ownerDocument || rootElement) {
    const scope = rootElement.nodeType === Node.ELEMENT_NODE ? rootElement : document;
    const includeRoot = (selector) => scope.nodeType === Node.ELEMENT_NODE && scope.matches(selector) ? [scope] : [];
    const controlSelector = 'input, select, textarea';
    const assignLabel = (label, control) => {
        if (!label || !control) return;
        if (!control.id) control.id = `labeled-control-${Math.random().toString(36).slice(2, 10)}`;
        if (label.tagName === 'LABEL') {
            label.htmlFor = control.id;
            return;
        }
        // Legacy studio markup often uses a visual .form-label div. The htmlFor
        // property has no accessibility meaning on a div, so connect it with
        // aria-labelledby instead of leaving the control unnamed.
        if (!label.id) label.id = `${control.id}-label`;
        if (!control.getAttribute('aria-label') && !control.getAttribute('aria-labelledby')) {
            control.setAttribute('aria-labelledby', label.id);
        }
    };

    [...includeRoot('label'), ...(scope.querySelectorAll?.('label') || [])].forEach(label => {
        const nestedControl = label.querySelector(controlSelector);
        if (nestedControl) {
            assignLabel(label, nestedControl);
            return;
        }

        // Most studio fields use a visual label immediately followed by one control.
        // Associate those explicitly, but avoid broad section headings that precede
        // a grid containing several unrelated controls.
        const next = label.nextElementSibling;
        if (!next) return;
        const candidates = next.matches(controlSelector)
            ? [next]
            : [...next.querySelectorAll(controlSelector)];
        if (candidates.length === 1) assignLabel(label, candidates[0]);
    });

    [...includeRoot(controlSelector), ...(scope.querySelectorAll?.(controlSelector) || [])].forEach(control => {
        if (control.getAttribute('aria-label') || control.getAttribute('aria-labelledby')) return;
        if (control.id && document.querySelector(`label[for="${CSS.escape(control.id)}"]`)) return;
        const precedingLabel = control.previousElementSibling?.matches('label, .form-label')
            ? control.previousElementSibling
            : null;
        if (precedingLabel) {
            assignLabel(precedingLabel, control);
            return;
        }
        const sectionLabel = control.closest('.form-section, .form-col, .form-row > div')?.querySelector('.form-label, label');
        const readableId = (control.id || control.name || '').replace(/[-_]+/g, ' ').trim();
        control.setAttribute('aria-label', (sectionLabel?.textContent || control.placeholder || readableId || 'Input').trim());
    });

    [...includeRoot('.modal-bg, .modal-overlay'), ...(scope.querySelectorAll?.('.modal-bg, .modal-overlay') || [])].forEach(overlay => {
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        const title = overlay.querySelector('h1, h2, h3, .modal-title-sm');
        if (title) {
            if (!title.id) title.id = `${overlay.id || 'dialog'}-title`;
            overlay.setAttribute('aria-labelledby', title.id);
        } else {
            overlay.setAttribute('aria-label', 'Dialog');
        }
    });

    [...includeRoot('.char-card, .tag-pill, .persona-list-item, .reroll-nav-btn'), ...(scope.querySelectorAll?.('.char-card, .tag-pill, .persona-list-item, .reroll-nav-btn') || [])].forEach(element => {
        if (element.matches('button, a, input, select, textarea')) return;
        element.setAttribute('role', 'button');
        element.tabIndex = 0;
    });
}

function getVisibleDialog(document = root.document) {
    return [...document.querySelectorAll('.modal-bg, .modal-overlay')]
        .reverse()
        .find(dialog => !dialog.classList.contains('hidden') && getComputedStyle(dialog).display !== 'none');
}

function setupAccessibility(document = root.document) {
    enhanceAccessibility(document);
    if (bindings.has(document)) return;

    const binding = { observer: null, focusBeforeModal: null, timers: new Set(), onClick: null, onKeydown: null };
    binding.observer = new root.MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) enhanceAccessibility(node);
        }));
    });
    binding.observer.observe(document.body, { childList: true, subtree: true });

    binding.onClick = () => {
        const timer = root.setTimeout(() => {
            binding.timers.delete(timer);
            const dialog = getVisibleDialog(document);
            if (!dialog || dialog.contains(document.activeElement)) return;
            binding.focusBeforeModal = document.activeElement;
            const first = dialog.querySelector('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]');
            first?.focus();
        }, 0);
        binding.timers.add(timer);
    };
    document.addEventListener('click', binding.onClick, true);

    binding.onKeydown = event => {
        if (event.defaultPrevented) return;
        const interactive = event.target.closest?.('[role="button"]');
        if (typeof interactive?.click === 'function' && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            interactive.click();
            return;
        }

        const dialog = getVisibleDialog(document);
        if (!dialog) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            const close = dialog.querySelector('.modal-close, [id^="close-"], [id^="cancel-"]');
            if (close) close.click(); else dialog.classList.add('hidden');
            binding.focusBeforeModal?.focus?.();
            return;
        }
        if (event.key !== 'Tab') return;
        const focusable = [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')]
            .filter(element => getComputedStyle(element).display !== 'none');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', binding.onKeydown);
    bindings.set(document, binding);
}

function dispose(document = root.document) {
    const binding = bindings.get(document);
    if (!binding) return;
    binding.observer.disconnect();
    document.removeEventListener('click', binding.onClick, true);
    document.removeEventListener('keydown', binding.onKeydown);
    for (const timer of binding.timers) root.clearTimeout(timer);
    binding.timers.clear();
    bindings.delete(document);
}

const api = Object.freeze({ enhanceAccessibility, getVisibleDialog, setupAccessibility, dispose });
root.HordeAccessibility = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
