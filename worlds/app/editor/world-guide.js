/* Small, editable starting scenes. Only a newly created draft can receive a starter. */
(function (root) {
    const stories = [
        { art: 'train', profile: 'mystery', name: 'The Last Signal',
          premise: 'An empty train arrives at a station cut off by a landslide. Someone is calling from the sealed signal box.',
          start: 'North Platform', here: 'Rain rattles the canopy. Beyond a stopped clock, a short iron stair climbs to the signal box.',
          end: 'Signal Box', there: 'A warm tea glass stands beside a telephone with its cord neatly cut.',
          npc: 'Jo Bell', role: 'Station porter in a patched blue coat.', voice: 'Speaks in platform numbers and exact times. Never says “late”.',
          goal: 'Find the missing conductor before anyone reports the train.',
          intro: 'The train glides in with its lights off. Every carriage is empty.\n\nThe porter holds up a hand. “Platform two. Eleven sixteen. Remember that, if they ask.”\n\nA phone rings above you, inside the signal box. The porter’s hand stays up.',
          style: 'Close second person. Let ordinary railway details turn unsettling. Leave motives out of the narration.' },
        { art: 'street', profile: 'slice_of_life', name: 'Side B',
          premise: 'Tonight is the last show at a neighborhood record shop. Your old band has put your name on the bill.',
          start: 'Record Shop', here: 'A stack of unsold singles props the back door open. The patio is just outside.',
          end: 'Back Patio', there: 'A tiny stage, folding chairs and a borrowed amp held together with tape.',
          npc: 'Ren Cole', role: 'A drummer with chipped black nail polish.', voice: 'Speaks in half-sentences, tapping out the rest on the counter.',
          goal: 'Convince the band to play one last song without admitting the shop is closing.',
          intro: 'Someone has fixed the missing letter on the shop sign with duct tape. Inside, a drummer taps a beat on the counter with two pencils.\n\n“Hey. You still know the bridge?”\n\nOn the poster behind the counter, your name is in red.',
          style: 'Intimate second person. Short, funny exchanges with room for awkward silence. Let the player choose what they remember.' },
        { art: 'castle', profile: 'adventure', name: 'The Borrowed Gate',
          premise: 'A gate in a cliff opens to a different city each dawn. The toll keeper has been waiting a year for this one.',
          start: 'Cliff Gate', here: 'A bronze arch straddles the mountain path. A narrow walkway runs to a lantern tower.',
          end: 'Lantern Tower', there: 'Maps paper the circular stair. A brass lever rests in a socket worn smooth.',
          npc: 'Sera Vale', role: 'A toll keeper with ink on both sleeves.', voice: 'Quotes regulations, then whispers how to break them.',
          goal: 'Keep the gate open long enough for her brother to come home.',
          intro: 'Dawn spills through the arch. On the far side, the sea climbs a flight of steps, one stair at a time.\n\n“Crossing closes at sunrise,” the toll keeper recites. Then, very quietly, “How fast can you get to that tower?”',
          style: 'Physical, spare fantasy in second person. Show the impossible through ordinary details. Keep the next move open.' }
    ];

    function create(ports) {
        const drafts = new WeakMap();
        const el = id => document.getElementById(id);
        const ui = root.HordeStudioUI;
        function begin(world) {
            drafts.set(world, { step: 0, start: world.locations[0].id });
        }
        function show(world, focus = false) {
            const host = el('world-guide');
            if (!host) return;
            const draft = drafts.get(world);
            host.hidden = !draft;
            host.replaceChildren();
            if (!draft) return;
            const { step } = draft;
            const start = world.locations.find(loc => loc.id === draft.start);
            const end = draft.end && world.locations.find(loc => loc.id === draft.end);
            const npc = draft.npc && world.entities.find(person => person.id === draft.npc);
            const hasMap = start && (!draft.end || end);
            const value = id => el(id).value.trim();
            const fresh = !draft.started && !ports.state.worlds.some(saved => saved.id === world.id) && world.locations.length === 1 && !world.entities.length &&
                start?.name === 'The Void' && !start.exits?.length && start.description === 'A blank canvas waiting for your creation.' &&
                value('w-studio-name') === 'New World' && value('w-studio-desc') === 'A new persistent realm...' &&
                value('w-rules-profile') === 'adventure' && !value('w-narration-style') && !value('w-studio-intro');
            const update = () => {
                ports.queueWorldStructureSync(world);
                ports.updateWorldTokenCount();
            };
            function change(id, text) {
                const input = el(id);
                input.value = text;
                input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
            }
            function addPlace(name, description) {
                const place = { id: 'loc_next_' + Date.now(), name, description, exits: [], secrets: [] };
                const exit = to => ({ text: 'to ' + to.name, targetLocationId: to.id, travelTime: 2, mode: 'walk', physicalDoor: false });
                start.exits.push(exit(place));
                place.exits.push(exit(start));
                world.locations.push(place);
                draft.end = place.id;
            }
            function addPerson(name, description, goal, speechStyle = '') {
                draft.npc = 'ent_guide_' + Date.now();
                world.entities.push({ id: draft.npc, name, description, goal, speechStyle, type: 'npc', isMajor: false, playable: false,
                    persona: '', simulationDepth: 'recurring', goalAutonomy: 'medium', secrets: [], schedule: [],
                    startLocation: start.id, homeLocation: start.id });
            }
            function choose(story) {
                draft.started = true;
                draft.art = story?.art;
                change('w-studio-name', story?.name || '');
                change('w-studio-desc', story?.premise || '');
                world.startLocationId = start.id;
                if (story) {
                    change('w-studio-intro', story.intro);
                    change('w-narration-style', story.style);
                    change('w-rules-profile', story.profile);
                    start.name = story.start;
                    start.description = story.here;
                    addPlace(story.end, story.there);
                    addPerson(story.npc, story.role, story.goal, story.voice);
                } else {
                    start.name = 'Starting room';
                    start.description = '';
                }
                update();
                show(world, true);
            }
            host.className = 'hs-guide';
            ui.options(host, 'Advanced world options');
            host.classList.toggle('hs-picking',fresh);
            host.innerHTML = '<header><div><span class="hs-kicker">World Studio · Guided setup</span><h2 tabindex="-1"></h2></div></header>' +
                '<nav class="hs-steps" aria-label="World setup"></nav><div class="hs-fields"></div>' +
                '<p class="hs-feedback" role="status"></p><footer class="hs-actions"></footer>';
            host.querySelector('h2').textContent = fresh ? 'Choose a starting point' :
                ['Set the premise', 'Connect two places', 'Give someone a goal', 'Write the first moment'][step];
            if (draft.art) {
                const art = document.createElement('span');
                art.className = 'hs-art';
                art.dataset.art = draft.art;
                host.querySelector('header').append(art);
            }
            const body = host.querySelector('.hs-fields');
            const status = host.querySelector('[role=status]');
            const actions = host.querySelector('footer');
            function button(label, fn, primary = false) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = primary ? 'btn btn-primary' : 'btn btn-ghost';
                b.textContent = label;
                b.onclick = fn;
                actions.append(b);
                return b;
            }
            function go(next) {
                if (next > 0 && (!value('w-studio-name') || fresh)) {
                    status.textContent = fresh ? 'Pick a starter or choose to write your own.' : 'Give your world a name first.';
                    el('quick-w-studio-name')?.focus();
                    return;
                }
                if (next > step && step === 1 && hasMap) {
                    const places = [start, end].filter(Boolean);
                    const bad = places.findIndex(place => !place.name.trim() ||
                        world.locations.some(other => other !== place && other.name?.trim().toLowerCase() === place.name.trim().toLowerCase()));
                    if (bad !== -1) {
                        status.textContent = 'Give each place a different name so travel commands have a clear destination.';
                        body.querySelectorAll('input')[bad]?.focus();
                        return;
                    }
                }
                if (next > step && step === 2 && npc && !npc.name.trim()) {
                    status.textContent = 'Name the character or remove them in the cast editor.';
                    body.querySelector('input')?.focus();
                    return;
                }
                draft.step = next;
                show(world, true);
            }
            host.querySelector('nav').hidden = fresh;
            ui.steps(host.querySelector('nav'), ['Story', 'Places', 'Cast', 'Play'], step, go);
            const open = tab => document.querySelector('.world-studio-tab[data-tab="' + tab + '"]').click();
            function record(item, key, label, other) {
                const row = document.createElement('label');
                row.className = 'hs-field';
                row.textContent = label;
                const name = key === 'name';
                const input = document.createElement(name ? 'input' : 'textarea');
                input.className = name ? 'form-input' : 'form-textarea';
                if (!name) input.rows = 2;
                if (key === 'speechStyle') input.maxLength = 320;
                input.value = item[key] || '';
                input.oninput = () => {
                    // Only change generated route captions. Authors may have supplied their own.
                    if (other) for (const exit of other.exits || []) {
                        if (exit.targetLocationId === item.id && exit.text === 'to ' + item.name) exit.text = 'to ' + input.value;
                    }
                    item[key] = input.value;
                    update();
                };
                row.append(input);
                body.append(row);
            }
            if (step) button('Back', () => go(step - 1));
            if (fresh) {
                body.classList.add('hs-starters');
                for (const story of stories) {
                    const b = button(story.name, () => choose(story));
                    b.innerHTML = '<span class="hs-art" data-art="' + story.art + '"></span><b>' + story.name +
                        '</b><small>' + story.premise + '</small><em>' + story.profile.replaceAll('_', ' ') + ' →</em>';
                    body.append(b);
                }
                status.textContent = 'Each story starts with two connected places and someone to meet. Try it before you save.';
                button('Write my own', () => choose(null), true);
            } else if (step === 0) {
                body.append(ui.field('w-studio-name', 'World name'), ui.field('w-studio-desc', 'Premise'),
                    ui.field('w-rules-profile', 'Rules', 'Pure Narrative keeps rules light. Full RPG adds stats, health and inventory. Customize individual rules in the editor.'));
                if (draft.art) {
                    status.textContent = 'The opening is ready. Try a temporary session or edit the places and cast first.';
                    button('Try this story', () => {
                        if (!value('w-studio-name')) return go(1);
                        el('playtest-world-btn').click();
                    });
                }
            } else if (step === 1) {
                if (hasMap) {
                    record(start, 'name', world.startLocationId === start.id ? 'Starting place' : 'First place', end);
                    record(start, 'description', 'What can the player see here?');
                    if (end) {
                        record(end, 'name', 'Second place', start);
                        record(end, 'description', 'What is different there?');
                        const linked = (a,b) => a.exits?.some(exit => exit.targetLocationId === b.id);
                        status.textContent = linked(start, end) && linked(end, start) ? 'A route connects these places in both directions.' : 'Check route directions in Locations.';
                    } else if (world.locations.length === 1 && !start.exits.length) {
                        button('Add a connected place', () => { addPlace('Next room', ''); update(); show(world, true); });
                    }
                } else status.textContent = 'The map has changed. Open Locations to choose places and routes.';
                button('Locations', () => open('w-locations'));
            } else if (step === 2) {
                if (npc) {
                    record(npc, 'name', 'Character name');
                    record(npc, 'description', 'First impression');
                    record(npc, 'speechStyle', 'How do they speak?');
                    record(npc, 'goal', 'What do they want right now?');
                    const where = world.locations.find(place => place.id === npc.startLocation);
                    if (where) status.textContent = 'Starts in ' + where.name + '. Add schedules or secrets in the cast editor.';
                } else if (start && !draft.npc && !world.entities.some(e => e.type === 'npc')) {
                    status.textContent = 'A character is optional. Give them a reason to act before the player arrives.';
                    button('Add a character', () => { addPerson('New character', '', ''); update(); show(world, true); });
                } else status.textContent = 'Manage your current characters in the cast editor.';
                button('Cast editor', () => open('w-entities'));
            } else {
                body.append(ui.field('w-studio-intro', 'Opening scene', 'Start with something the player can act on. Leave their reaction open.'),
                    ui.field('w-narration-style', 'Narrator voice · optional'));
                const route = end && start && start.exits?.some(exit => exit.targetLocationId === end.id) &&
                    world.startLocationId === start.id ? 'Try “go to ' + end.name + '”. ' : '';
                status.textContent = route + 'Playtest uses a temporary copy. Exit to return to this draft. AI turns use your configured model.';
                button('Save world', () => el('save-world-btn').click());
                button('Playtest', () => el('playtest-world-btn').click(), true);
            }
            if (!fresh && step < 3) button('Next · ' + ['Places', 'Cast', 'Play'][step], () => go(step + 1), true);
            if (focus) ui.reveal(host);
        }
        return { begin, show };
    }
    root.HordeWorldGuide = { create };
})(globalThis);
