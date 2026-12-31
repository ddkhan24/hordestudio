/* Shared presentation only. The editors own their drafts and validation. */
(function (root) {
    const covers = new Map([
        ['world_vaelora_living_realm', 'castle'], ['world_bellwether_2005', 'street'],
        ['world_aldenmere', 'crown'], ['cedar_station', 'station'], ['linnet_reach', 'ferry'],
        ['heron_lake_water_rules', 'lake'], ['world_stillwater_last_summer_2006', 'camp']
    ]);
    // Automatic illustrations use public names and types only. This is display
    // data, never an input to the simulation, navigation or the storyteller.
    const places = [
        ['forest','Forest trail',/forest|woods|woodland|pines?|grove|trail/],
        ['lake','Lakeside',/lake|lakeside|dock|jetty|pond|fishing pier/],
        ['field','Countryside',/farm|meadow|country|field|pasture|farmland|orchard/],
        ['cave','Cave',/caves?|cavern|grotto|mines?/],
        ['mountain','Mountain pass',/mountain|mountains|peak|cliffs?|ridge|summit/],
        ['desert','Desert',/desert|dunes?|mesa|wasteland/],
        ['village','Village square',/village|hamlet|town square|plaza|square/],
        ['city','City street',/street|city|downtown|alley|road|avenue/],
        ['castle','Castle',/castle|courtyard|fortress|keep|palace/],
        ['library','Reading room',/library|books?|archives?|study|bookshop|reading room/],
        ['tavern','Tavern',/tavern|inn|pub|bar|saloon/],
        ['bedroom','Lamplit bedroom',/bedroom|bedchamber|guest room|chambers/],
        ['market','Market',/markets?|bazaar|stalls?|fair/],
        ['hallway','Hallway',/corridor|hallway|hall|lobby|foyer|landing|passage/],
        ['classroom','Old schoolroom',/schoolhouse|schoolroom/],
        ['station','Station',/platform|station|railway|railroad|depot/],
        ['warehouse','Warehouse',/warehouse|workshop|hangar|factory|storeroom|storehouse|mill/],
        ['ship','Spaceship',/spaceship|starship|cockpit|command deck|ship bridge|airlock|space station/],
        ['kitchen','Kitchen',/kitchen|galley|pantry/],
        ['lounge','Living room',/living room|parlou?r|lounge|sitting room|fireplace/],
        ['bath','Bathroom',/bathroom|washroom|toilets?|showers?|restroom|baths?/],
        ['shop','Shop',/shop|store|grocery|grocer|boutique|bakery/],
        ['cafe','Café',/coffee shop|cafe|café|restaurant|diner|bistro/],
        ['clinic','Hospital',/hospital|clinic|ward|infirmary|medbay/],
        ['school','School',/school|academy/],
        ['office','Office',/office|reception|desk|newsroom|study room/],
        ['lab','Laboratory',/lab|laboratory|research/],
        ['camp','Camp',/campsite|campground|campfire|tent|camp|summer camp|arrival circle/],
        ['beach','Beach',/beach|sea|seaside|coast|shore|ocean/],
        ['bridge','Footbridge',/bridge|footbridge|creek|stream|river|brook/],
        ['highway','Highway',/highway|freeway|motorway|gas station|service station|truck stop/],
        ['bus','Bus',/bus|coach|shuttle/],
        ['harbour','Harbour',/boat|ferry|harbou?r|wharf|port|marina|trawler|causeway/],
        ['neon','Neon skyline',/neon|cyberpunk|megacity|arcology/],
        ['planet','Alien landscape',/moon|planet|martian|alien|mars|exoplanet/],
        ['stairs','Stone stairs',/stairs|dungeon|cellar|basement|crypt|staircase|stairwell/],
        ['modern-room','Modern bedroom',/my room|modern bedroom|kids room|teen bedroom|personal room/],
        ['dorm','Dorm room',/college dorm|university dorm|school dorm|dorm room|dorm|dormitory|residence hall|student housing/],
        ['bunk','Bunk room',/cabin|bunks?|bunkhouse|barracks|quarters/],
        ['family','Family room',/family room|tv room|den|living area/],
        ['apartment','Apartment',/loft|penthouse|apartment|flat|condo/],
        ['dining','Dining room',/dining room|breakfast room/],
        ['lockers','School lockers',/lockers?|school hallway|school corridor/],
        ['lesson','Classroom',/classroom|class room|homeroom|class/],
        ['gym','Gym',/school gym|school gymnasium|college gym|gym|gymnasium|sports hall|basketball court/],
        ['college','College campus',/college|university|campus|quad|quadrangle/],
        ['lecture','Lecture hall',/lecture hall|lecture theatre|lecture theater|auditorium/],
        ['stacks','Campus library',/college library|university library|school library|reading area|stacks/],
        ['cafeteria','Cafeteria',/cafeteria|mess hall|canteen|dining hall|lunchroom/],
        ['common','Common room',/common room|rec room|student lounge|student union|game room/],
        ['science','Science classroom',/science lab|science class|science classroom|chemistry lab|biology lab/],
        ['sports','Sports field',/sports field|football field|soccer|stadium|playing field|pitch/],
        ['playground','Park',/park|playground|swings|play area/],
        ['home','House',/house|home|front yard|garden|porch|backyard|cottage/]
    ].map(([id,label,rule],index) => ({id,label,index,rule:new RegExp('(?:^|[^a-z])(' + rule.source + ')(?:$|[^a-z])','i')}));
    // Match distinct public landmarks before falling back to the room role.
    const landmarks = [
        ['home', /^\d+\s|\bmanor\b/i], ['tavern', /taproom|bent sheaf|snug/i],
        ['warehouse', /forge|shed|stockroom|auto & tire|motor pool|distribution center|components plant|pump walk/i],
        ['forest', /alderwood|whisperwood|trailhead|fern hollow|redwing clearing|north loop/i],
        ['harbour', /breakwater|quay|lakedocks/i], ['lake', /waterfront|boardwalk|buoy line/i],
        ['castle', /abbey|priory|cathedral|watchtower|throne|deepgate|chapel|frosthold|ruins|royal council/i],
        ['mountain', /wolfscar|headland|tower hill/i], ['bridge', /whitebridge/i],
        ['camp', /fire circle|rain pavilion|equipment checkout/i], ['field', /picnic|central green|village green/i],
        ['bath', /washhouse|wash house/i], ['beach', /pool deck|pool water|lido deck|tide pools|municipal pool/i],
        ['cafe', /daily grind|pizza|pretzels|wok express|polar scoop|food court/i],
        ['shop', /mall|supermarket|hardware|electronics|outfitters|jewelers|toys|shoes|rewind video|salon|wireless|game galaxy|cuts & curls|sound circuit|mode 21|mart\b/i],
        ['office', /registry room|council chamber|community bank|beacon|television|computer alcove/i],
        ['clinic', /emergency department|pharmacy/i], ['gym', /fitness|roller rink/i],
        ['station', /service yard|cab rank/i], ['dining', /long tables/i]
    ];
    const roomArt = { bathroom:'bath', lounge:'lounge', stairs:'stairs', hall:'hallway', bedroom:'bedroom', kitchen:'kitchen' };
    const generalArt = {route:'city', room:'common', building:'village', area:'village', region:'field', outdoor:'field'};
    function placeArt(location) {
        if (!location) return null;
        const choice = location.visuals?.illustration;
        if (choice === 'none') return null;
        const authored = places.find(p => p.id === choice);
        if (authored) return authored;
        if (location.mapWater==='Lake' || location.mapWater==='Sea')
            return places.find(p=>p.id===(location.mapWater==='Lake'?'lake':'beach'));
        if (location.roomType && Object.hasOwn(roomArt,location.roomType) && location.roomType!=='hall')
            return places.find(p=>p.id===roomArt[location.roomType]);
        const landmark = landmarks.find(([,pattern]) => pattern.test(location.name || ''));
        if (landmark) return places.find(p=>p.id===landmark[0]);
        for (const value of [location.name, location.mapType]) {
            let best = null, score = 0;
            const text = String(value || '').replace(/[_-]/g,' ');
            for (const place of places) {
                const match = text.match(place.rule);
                if (match && match[1].length > score) { best = place; score = match[1].length; }
            }
            if (best) return best;
        }
        const fallback = roomArt[location.roomType] || generalArt[location.mapType];
        return places.find(p => p.id === fallback) || null;
    }
    // Keep only requested sheets decoded when the player toggles a panel.
    // Otherwise Chromium can cancel a CSS request as its panel disappears.
    const activeSheets = new Map();
    function paintPlace(element, art) {
        if (!element) return;
        if (!art) { delete element.dataset.placeSheet; return; }
        const sheet = 1 + Math.floor(art.index / 18);
        if (typeof Image !== 'undefined' && !activeSheets.has(sheet)) {
            const image = new Image();
            activeSheets.set(sheet,image);
            image.onerror = () => activeSheets.delete(sheet);
            image.src = 'ui/art/places' + (sheet === 1 ? '' : '-' + sheet) + '.webp';
        }
        element.dataset.placeSheet = String(sheet);
        element.style.setProperty('--tile-x',String(art.index % 3));
        element.style.setProperty('--tile-y',String(Math.floor(art.index / 3) % 6));
        element.textContent = '';
    }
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
    root.HordeStudioUI = { placeArt, paintPlace, places, setup, field, steps, reveal, options, coverFor: id => covers.get(id), worldArt: id => covers.has(id) ? 'data-art="' + covers.get(id) + '"' : '' };
})(globalThis);
