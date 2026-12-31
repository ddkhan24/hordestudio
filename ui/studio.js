/* Shared presentation only. The editors own their drafts and validation. */
(function (root) {
    const covers = new Map([
        ['world_vaelora_living_realm', 'castle'], ['world_bellwether_2005', 'street'],
        ['world_aldenmere', 'crown'], ['cedar_station', 'station'], ['linnet_reach', 'ferry']
    ]);
    const paths = {
        models: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
        accounts: 'm10 14 4-4m-6 1-3 3a4 4 0 0 0 6 6l3-3m2-4 3-3a4 4 0 0 0-6-6l-3 3',
        images: 'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M16 8h1',
        behavior: 'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M8 4v4h4V4zM13 10v4h4v-4zM6 16v4h4v-4z',
        memory: 'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
        appearance: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 3v18M12 7h7m-7 5h9m-9 5h7',
        runtime: 'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',
        data: 'M3 4h18v5H3zM5 9v11h14V9m-9 4h4'
    };
    const byId = id => document.getElementById(id);

    function addEditorNavigation() {
        const sections = {
            basics: { 'studio-name': 'Profile', 'mode-advanced': 'Writing mode', 'studio-intro': 'First message' },
            ai: { 'studio-model': 'Model', 'studio-system-preset': 'Preset', 'studio-chat-image-upload': 'Capabilities', 'studio-context-size': 'Context', 'studio-temp': 'Sampling' },
            'w-basics': { 'w-studio-name': 'Identity', 'w-studio-dm-prompt': 'Narrator', 'w-studio-intro': 'Opening' },
            'w-ai': { 'w-studio-model': 'Model', 'w-kernel-scene-protocol': 'Turns', 'w-agent-enabled': 'Agent', 'w-studio-system-preset': 'Preset', 'w-studio-context-size': 'Context', 'w-studio-temp': 'Sampling' },
            'w-hud': { 'w-hud-show-clock': 'Display', 'w-hud-start-time': 'Clock', 'add-world-stat-btn': 'Stats', 'add-world-starting-quest-btn': 'Quests', 'w-rules-profile': 'Rules', 'w-dice-resolution': 'Dice' },
            'cs-social': { 'cs-social-feed-enabled': 'Feed', 'cs-social-platform': 'Posting', 'cs-social-monetization': 'Access', 'cs-social-writing-style': 'Style', 'cs-social-add-status': 'Starter posts' },
            'cs-models': { 'cs-text-provider': 'Provider', 'cs-separated-cognition': 'Observer', 'cs-model-preset': 'Responses', 'cs-model-context-size': 'Context', 'cs-model-temperature': 'Sampling' },
            'cs-voice': { 'cs-photo-style': 'Look', 'cs-image-source': 'Images', 'cs-vh2-photo-daily-limit': 'Limits', 'cs-call-voice': 'Calls', 'cs-voice-sample-text': 'Sample' }
        };
        sections.video = { 'video-world-premise': 'Premise', 'video-world-style': 'Visuals', 'video-world-player-description': 'Player',
            'video-world-add-character': 'Cast', 'video-world-opening': 'Opening', 'video-world-director-model': 'Director' };
        for (const [key, links] of Object.entries(sections)) {
            const panel = key === 'video' ? byId('video-world-studio-view') : byId('tab-' + key);
            const header = panel?.querySelector('.panel-header, .video-world-studio-header');
            if (!header || panel.querySelector('.hs-jump')) continue;
            const nav = document.createElement('nav');
            nav.className = 'hs-jump';
            nav.setAttribute('aria-label', 'Jump to section');
            for (const [id, title] of Object.entries(links)) {
                const target = byId(id);
                if (!target || !panel.contains(target)) continue;
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = title;
                button.onclick = () => {
                    for (let node = target.parentElement; node && node !== panel; node = node.parentElement) {
                        if (node.tagName === 'DETAILS') node.open = true;
                    }
                    const visible = target.getClientRects().length && !target.disabled ? target :
                        target.closest('.form-section, .form-field, section, label');
                    if (!visible?.getClientRects().length) return;
                    visible.scrollIntoView({ block: 'center' });
                    if (visible !== target) visible.tabIndex = -1;
                    visible.focus({ preventScroll: true });
                };
                nav.append(button);
            }
            header.after(nav);
        }
    }

    function setup({ firstVisit, settings }) {
        addEditorNavigation();
        const modal = byId('modal-overlay'), welcome = byId('welcome');
        if (!modal || !welcome) return;
        for (const icon of modal.querySelectorAll('.settings-nav-icon')) {
            const path = paths[icon.closest('button').dataset.settingsTarget];
            if (path) icon.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" width="20" height="20"><path d="' + path + '"/></svg>';
        }
        const seen = 'horde.welcome.seen.v1';
        function open() {
            const art = welcome.querySelector('.hs-party img');
            if (!art.hasAttribute('src')) art.src = art.dataset.src;
            welcome.hidden = false;
            modal.classList.add('show-welcome');
            modal.classList.remove('hidden');
            modal.setAttribute('aria-labelledby', 'welcome-title');
            welcome.scrollTop = 0;
            byId('welcome-title').focus({ preventScroll: true });
            try { localStorage.setItem(seen, '1'); } catch { /* Storage can be disabled. */ }
        }
        byId('welcome-open').onclick = open;
        welcome.onclick = event => {
            const button = event.target.closest('button');
            if (!button) return;
            modal.classList.add('hidden');
            const target = button.dataset.start;
            welcome.hidden = true;
            modal.classList.remove('show-welcome');
            if (target === 'model') {
                settings();
                modal.querySelector('[data-settings-target="models"]').click();
                byId('global-api-provider').focus();
            } else if (target === 'human') byId('create-new-companion-btn').click();
            else if (target === 'world') byId('create-new-world-btn').click();
            else if (target === 'play') byId('nav-worlds-btn').click();
            else if (target === 'chat') {
                const characters = document.querySelector('.library-tabs [data-tab="characters"]');
                characters.click();
                characters.focus();
            } else byId('welcome-open').focus();
        };
        if (!firstVisit) return;
        try { if (localStorage.getItem(seen)) return; } catch { /* First visit is also checked against the library. */ }
        open();
    }

    // The guide controls proxy the native form, including its input and change listeners.
    function field(id, label, hint = '') {
        const source = byId(id);
        const wrapper = document.createElement('label');
        wrapper.className = 'hs-field';
        wrapper.textContent = label;
        const input = source.cloneNode(source.tagName === 'SELECT');
        input.id = 'quick-' + id;
        input.removeAttribute('name');
        input.removeAttribute('style');
        input.removeAttribute('aria-labelledby');
        input.removeAttribute('aria-describedby');
        input.removeAttribute('aria-label');
        input.value = source.value;
        if (input.tagName === 'TEXTAREA') input.rows = 3;
        wrapper.append(input);
        if (hint) {
            const help = document.createElement('small');
            help.textContent = hint;
            wrapper.append(help);
        }
        for (const event of ['input', 'change']) input.addEventListener(event, () => {
            source.value = input.value;
            source.dispatchEvent(new Event(event, { bubbles: true }));
        });
        return wrapper;
    }

    function steps(host, labels, selected, navigate) {
        host.replaceChildren();
        for (const [index, title] of labels.entries()) {
            const button = document.createElement('button');
            button.type = 'button';
            button.innerHTML = '<span>' + (index + 1) + '</span>' + title;
            if (index === selected) button.setAttribute('aria-current', 'step');
            button.onclick = () => navigate(index);
            host.append(button);
        }
    }

    // Only the overview's secondary configuration is folded. The original
    // form and all expert actions stay mounted and keep their live values.
    function options(host, label) {
        const panel = host.parentElement;
        if (!panel || panel.querySelector(':scope > .hs-options')) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-ghost hs-options';
        button.setAttribute('aria-expanded','false');
        button.textContent = label;
        button.addEventListener('click', () => {
            const expanded = button.getAttribute('aria-expanded') !== 'true';
            button.setAttribute('aria-expanded',String(expanded));
            button.textContent = expanded ? 'Hide advanced options' : label;
            if (expanded) button.scrollIntoView({block:'nearest'});
        });
        host.after(button);
    }

    function reveal(host) {
        const scroller = host.closest('.form-body');
        if (scroller) scroller.scrollTop = 0;
        const heading = host.querySelector('h2');
        heading?.focus({ preventScroll: true });
        host.scrollIntoView({ block: 'nearest' });
        if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' });
    }
    root.HordeStudioUI = { setup, field, steps, reveal, options, worldArt: id => covers.has(id) ? 'data-art="' + covers.get(id) + '"' : '' };
})(globalThis);
