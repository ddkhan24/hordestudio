/* A shorter path through the same Virtual Human authoring form. */
(function (root) {
    const steps = new WeakMap();
    const el = id => document.getElementById(id);
    const example = {
        name: 'Mina Park', age: '28', pronouns: 'she/her',
        personality: 'A night-shift radio producer who remembers every caller’s voice. She jokes when she feels cornered and never lets a friend walk home alone.',
        'texting-style': 'Short lowercase messages. Asks one precise question, then waits. Sends a song title instead of saying sorry.',
        'starting-scenario': 'You called the station last night. Mina saved the last few seconds of your message because she heard another voice.',
        'opening-message': 'hey, it’s mina from the station. were you alone when you called?'
    };

    function mount(panel, companion, { draft, ready, issues }) {
        if (!draft && !steps.has(companion)) return;
        if (!steps.has(companion)) steps.set(companion, 0);
        const ui = root.HordeStudioUI;
        const get = key => el('cs-' + key);
        const value = key => get(key).value.trim();
        const guide = document.createElement('section');
        guide.id = 'human-guide';
        guide.className = 'hs-guide';
        panel.querySelector('.form-body').prepend(guide);
        ui.options(guide,'Life, photos and advanced options');

        function render(index, focus = true) {
            steps.set(companion, index);
            guide.innerHTML = '<header><div><span class="hs-kicker">Virtual Human · Quick setup</span><h2 tabindex="-1"></h2></div><span class="hs-mascot" aria-hidden="true"></span></header>' +
                '<nav class="hs-steps" aria-label="Human setup"></nav><div class="hs-fields"></div>' +
                '<p class="hs-feedback" role="status"></p><footer class="hs-actions"></footer>';
            const title = guide.querySelector('h2');
            title.textContent = ['Who are you meeting?', 'How do they sound?', 'Start a conversation'][index];
            const body = guide.querySelector('.hs-fields');
            const status = guide.querySelector('[role=status]');
            const actions = guide.querySelector('footer');
            const button = (label, fn, primary = false) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = primary ? 'btn btn-primary' : 'btn btn-ghost';
                b.textContent = label;
                b.onclick = fn;
                actions.append(b);
            };
            const field = (key, name, hint) => ui.field('cs-' + key, name, hint);
            const problems = () => issues({ ...companion, name: value('name'), age: value('age'), personality: value('personality') });
            function valid() {
                const errors = problems();
                const key = !value('name') || value('name') === 'New Virtual Human' ? 'name'
                    : !value('age') || !get('age').checkValidity() ? 'age' : errors.length ? 'personality' : '';
                if (!key) return true;
                status.textContent = { name: 'Give this person a name.', age: 'Enter a whole number from 18 to 120.',
                    personality: 'Write at least 20 characters about this person, or fill in their background in Identity.' }[key];
                el('quick-cs-' + key)?.focus();
                return false;
            }
            const go = next => { if (next <= index || index > 0 || valid()) render(next); };
            ui.steps(guide.querySelector('nav'), ['Identity', 'Voice', 'Opening'], index, go);
            if (index) button('Back', () => go(index - 1));
            if (index === 0) {
                const row = document.createElement('div');
                row.className = 'hs-trio';
                row.append(field('name', 'Name'), field('age', 'Age · 18+'), field('pronouns', 'Pronouns · optional'));
                body.append(row, field('personality', 'Personality', 'Give them a habit and a contradiction. A sentence of 20 characters or more is enough.'));
                if (!value('name') && !value('personality')) button('Try an example', () => {
                    for (const [key, text] of Object.entries(example)) {
                        if (value(key)) continue;
                        get(key).value = text;
                        get(key).dispatchEvent(new Event('input', { bubbles: true }));
                    }
                    render(index);
                    guide.querySelector('[role=status]').textContent = 'Added Mina’s details to empty fields. Edit anything you like.';
                });
                const review = document.createElement('button');
                review.type = 'button';
                review.className = 'btn btn-ghost hs-review';
                review.textContent = 'Skip to opening';
                review.onclick = () => go(2);
                actions.append(review);
                const refresh = () => {
                    review.hidden = !!problems().length || !value('age') || !get('age').checkValidity();
                    const sample = [...actions.children].find(b => b.textContent === 'Try an example');
                    if (sample) sample.hidden = !review.hidden;
                };
                body.addEventListener('input',refresh);
                refresh();
            } else if (index === 1) {
                body.append(field('texting-style', 'Writing style · optional', 'How long are their messages? What would give them away without a name?'),
                    field('starting-scenario', 'How do you know each other? · optional', 'Give your first conversation a reason to happen. You can add a full history later.'));
            } else {
                const mode = field('opening-mode', 'Who starts a new conversation?');
                const message = field('opening-message', 'First message', 'This exact message appears once when they start a new conversation.');
                const update = () => { message.hidden = value('opening-mode') !== 'vh_first'; };
                mode.addEventListener('change', update);
                update();
                const preview = document.createElement('p');
                preview.className = 'hs-summary';
                preview.textContent = [value('name'), value('age'), value('pronouns')].filter(Boolean).join(' · ');
                body.append(preview, mode, message);
                status.textContent = ready() ? 'A text model is configured. Photos, speech and background life are optional.'
                    : 'You can save now. Set up a text model for AI replies. Photos, speech and background life are optional.';
                if (!ready()) button('Set up a model', () => {
                    el('global-settings-btn').click();
                    document.querySelector('[data-settings-target="models"]').click();
                });
                button('Save human', () => save('save-companion-btn'));
            }
            if (index < 2) button(index ? 'Next · Opening' : 'Next · Voice', () => go(index + 1), true);
            else button('Save & open chat', () => save('open-companion-chat-btn'), true);
            function save(id) {
                if (problems().length) return render(0);
                if (value('opening-mode') === 'vh_first' && !value('opening-message')) {
                    status.textContent = 'Write the first message or choose to start the conversation yourself.';
                    el('quick-cs-opening-message').focus();
                    return;
                }
                el(id).click();
            }
            if (focus) ui.reveal(guide);
        }
        guide.refresh = () => render(steps.get(companion), false);
        guide.refresh();
    }
    root.HordeHumanGuide = { mount };
})(globalThis);
