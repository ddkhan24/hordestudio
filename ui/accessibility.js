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
        const title = overlay.id === 'modal-overlay' && !overlay.classList.contains('show-welcome')
            ? overlay.querySelector('#settings-modal-title')
            : overlay.querySelector('h1, h2, h3, .modal-title-sm');
        if (title) {
            if (!title.id) title.id = `${overlay.id || 'dialog'}-title`;
            overlay.setAttribute('aria-labelledby', title.id);
        } else {
            overlay.setAttribute('aria-label', 'Dialog');
        }
    });

    [...includeRoot('.char-card, .tag-pill, .persona-list-item, .reroll-nav-btn'), ...(scope.querySelectorAll?.('.char-card, .tag-pill, .persona-list-item, .reroll-nav-btn') || [])].forEach(element => {
        if (element.matches('button, a, input, select, textarea') ||
            (element.matches('.char-card') && !element.onclick)) return;
        element.setAttribute('role', 'button');
        element.tabIndex = 0;
    });
}

function getVisibleDialog(document = root.document) {
    return [...document.querySelectorAll('.modal-bg, .modal-overlay')]
        .reverse()
        .filter(dialog => !dialog.classList.contains('hidden') && dialog.getClientRects().length)
        .sort((a, b) => (parseInt(getComputedStyle(b).zIndex) || 0) - (parseInt(getComputedStyle(a).zIndex) || 0))[0];
}

function visibleControls(dialog) {
    return [...dialog.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex]')]
        .filter(element => element.tabIndex >= 0 && !element.matches(':disabled')
            && !element.closest('[inert]') && element.getClientRects().length
            && getComputedStyle(element).visibility === 'visible');
}

// Catalog, location and timezone pickers share the same interaction contract.
// Keep the text field focused so exact IDs and normal editing remain available.
function setupPickers(document) {
    const lifetime = new AbortController();
    const signal = lifetime.signal;
    const observers = [];
    for (const list of document.querySelectorAll('.searchable-dropdown-results')) {
        const input = list.previousElementSibling;
        if (!input?.matches('input') || !list.id) continue;
        input.setAttribute('role','combobox');
        input.setAttribute('aria-controls',list.id);
        input.setAttribute('aria-autocomplete','list');
        list.setAttribute('role','listbox');
        let dismissed = false, active = -1, options = [];
        const reset = () => {
            options[active]?.setAttribute('aria-selected','false');
            active = -1;
            input.removeAttribute('aria-activedescendant');
        };
        const close = () => {
            dismissed = true;
            reset();
            list.classList.add('hidden');
            input.setAttribute('aria-expanded','false');
        };
        const sync = () => {
            reset();
            if (list.classList.contains('hidden')) {
                input.setAttribute('aria-expanded','false');
                return;
            }
            if (dismissed || document.activeElement !== input && !list.contains(document.activeElement)) {
                close();
                return;
            }
            options = Array.from(list.querySelectorAll('.searchable-dropdown-item:not(:disabled)'));
            options.forEach((o,i) => {
                o.id = list.id+'-choice-'+i;
                o.tabIndex = -1;
                o.setAttribute('role','option');
                o.setAttribute('aria-selected','false');
            });
            input.setAttribute('aria-expanded','true');
            const box = input.getBoundingClientRect();
            const below = document.documentElement.clientHeight-box.bottom;
            const above = box.top;
            const up = below < 210 && above > below;
            list.dataset.side = up ? 'above' : 'below';
            list.style.setProperty('--list-space',Math.max(72,Math.min(288,(up?above:below)-16))+'px');
            list.scrollTop = 0;
        };
        const observer = new root.MutationObserver(sync);
        observer.observe(list,{attributes:true,attributeFilter:['class'],childList:true});
        observers.push(observer);
        input.setAttribute('aria-expanded','false');
        input.addEventListener('focus',()=>{ dismissed=false; },{signal});
        input.addEventListener('input',()=>{
            dismissed=false;
            reset();
            options=[];
            list.classList.add('hidden');
            input.setAttribute('aria-expanded','false');
        },{signal,capture:true});
        input.addEventListener('blur',e=>{ if (!list.contains(e.relatedTarget)) close(); },{signal});
        input.addEventListener('click',()=>{
            if (dismissed && document.activeElement===input) input.dispatchEvent(new FocusEvent('focus'));
        },{signal});
        list.addEventListener('mousedown',e=>{ if (e.target.closest('.searchable-dropdown-item')) e.preventDefault(); },{signal});
        list.addEventListener('click',close,{signal});
        input.addEventListener('keydown',event=>{
            if (event.isComposing || event.ctrlKey || event.metaKey) return;
            const open = !list.classList.contains('hidden');
            if (event.key === 'Tab') { close(); return; }
            if (event.key === 'Escape' && (open || !dismissed)) {
                event.preventDefault();
                event.stopImmediatePropagation();
                close();
                return;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                if (!open) {
                    dismissed=false;
                    input.dispatchEvent(new FocusEvent('focus'));
                    event.preventDefault();
                    return;
                }
                if (!options.length) return;
                event.preventDefault();
                options[active]?.setAttribute('aria-selected','false');
                active = event.key === 'ArrowDown' ? (active+1)%options.length
                    : active<=0 ? options.length-1 : active-1;
                const option = options[active];
                option.setAttribute('aria-selected','true');
                input.setAttribute('aria-activedescendant',option.id);
                option.scrollIntoView({block:'nearest'});
            } else if (event.key === 'Enter' && open && active>=0 && options[active]?.isConnected) {
                event.preventDefault();
                event.stopImmediatePropagation();
                options[active].click();
            }
        },{capture:true,signal});
    }
    return () => { lifetime.abort(); observers.forEach(o=>o.disconnect()); };
}

function setupAccessibility(document = root.document) {
    enhanceAccessibility(document);
    if (bindings.has(document)) return;

    const binding = { observer: null, openers: new WeakMap(), timers: new Set(), onClick: null, onKeydown: null };
    binding.disposePickers = setupPickers(document);
    binding.observer = new root.MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) enhanceAccessibility(node);
        }));
    });
    binding.observer.observe(document.body, { childList: true, subtree: true });

    binding.onClick = event => {
        const previous = getVisibleDialog(document);
        const opener = event.target.closest?.('button, a[href], summary, [tabindex]') || document.activeElement;
        const timer = root.setTimeout(() => {
            binding.timers.delete(timer);
            const dialog = getVisibleDialog(document);
            if (previous && previous !== dialog && !previous.getClientRects().length) {
                const restore = binding.openers.get(previous);
                if (restore?.isConnected && (!dialog || dialog.contains(restore))) restore.focus();
                binding.openers.delete(previous);
            }
            if (!dialog) return;
            if (dialog !== previous && !dialog.contains(opener)) binding.openers.set(dialog, opener);
            if (!dialog.contains(document.activeElement)) visibleControls(dialog)[0]?.focus();
        }, 0);
        binding.timers.add(timer);
    };
    document.addEventListener('click', binding.onClick, true);

    binding.onKeydown = event => {
        if (event.defaultPrevented || event.target.closest?.('dialog[open]')) return;
        // Native controls inside a clickable card own their own keystrokes.
        const interactive = event.target.matches?.('[role="button"]:not(button, input, a, summary)')
            ? event.target : null;
        if (typeof interactive?.click === 'function' && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            interactive.click();
            return;
        }

        const dialog = getVisibleDialog(document);
        if (!dialog) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            const close = visibleControls(dialog).find(control =>
                control.matches('.modal-close, .labs-close-btn, [id^="close-"], [id^="cancel-"], #confirm-cancel-btn, #labs-close-btn'));
            if (close) close.click();
            else {
                dialog.classList.add('hidden');
                binding.openers.get(dialog)?.focus?.();
            }
            return;
        }
        if (event.key !== 'Tab') return;
        const focusable = visibleControls(dialog);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!dialog.contains(document.activeElement)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', binding.onKeydown);
    bindings.set(document, binding);
}

function dispose(document = root.document) {
    const binding = bindings.get(document);
    if (!binding) return;
    binding.disposePickers();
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
