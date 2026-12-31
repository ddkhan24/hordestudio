/** Production Worlds deadlines and restore behavior with compressed fixture timers. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();

const root = path.resolve(__dirname, '..');
const host = 'world-hosted-deadline.test';

(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext();
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== host) return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
                return route.fulfill({ status: 404, body: '' });
            }
            const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/octet-stream';
            return route.fulfill({ contentType: mime, body: fs.readFileSync(file) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(`https://${host}/`);
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer, { timeout: 30000 });
        const result = await page.evaluate(async () => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            await Promise.all([saveStateInFlight, worldSaveInFlight].filter(Boolean));
            const world = {
                // Exercise hosted requests, including inputs a local action can handle.
                actionRules: { unified: false },
                id: 'hosted_deadline_fixture', name: 'Hosted Deadline Fixture',
                model: 'fixture/model', contextSize: 32768, maxTokens: 1024,
                dmPrompt: 'A quiet hall.', intro: '', startLocationId: 'hall',
                locations: [{ id: 'hall', name: 'Hall', description: 'A quiet hall.', exits: [] }],
                entities: [], kernel: { enabled: true, memoryMode: 'ledger', repairMode: 'adaptive' },
                hudConfig: { showClock: false, showQuests: false, showLedger: false, stats: [] },
                gameRules: { profileId: 'adventure', modules: {
                    stats: false, health: false, conditions: false, inventory: false,
                    checks: false, commerce: false, quests: false, relationships: false,
                    schedules: false, livingWorld: false
                } }
            };
            state.worlds = [world];
            state.worldInstances = { [world.id]: { sessions: [], activeSessionId: null } };
            state.activeWorldId = world.id;
            state.apiKey = 'offline-fixture';
            const sess = prepareCurrentWorldSession();
            sess.setupComplete = true;
            sess.history.push({ id: 'opening', role: 'dm', text: 'The hall is quiet.', location: 'hall' });
            switchView('worldPlay');
            renderWorldPlayState();
            const realFetch = window.fetch;
            const realSetTimeout = window.setTimeout;
            const realClearTimeout = window.clearTimeout;
            const hostedIdleMs = 45000;
            const localIdleMs = 20000;
            const timers = new Map();
            let current;
            window.setTimeout = (callback, ms, ...args) => {
                const kind = ms === WORLD_TURN_MAX_DURATION_MS ? 'cap'
                    : ms === hostedIdleMs || ms === localIdleMs ? 'idle' : null;
                if (!current || !kind) return realSetTimeout(callback, ms, ...args);
                const record = { kind, ms, fired: false, cleared: false };
                const id = realSetTimeout(() => { record.fired = true; callback(...args); },
                    kind === 'cap' ? 420 : 110);
                timers.set(id, record);
                current.timers.push(record);
                return id;
            };
            window.clearTimeout = id => {
                const record = timers.get(id);
                if (record) {
                    record.cleared = true;
                    timers.delete(id);
                }
                return realClearTimeout(id);
            };
            window.fetch = async (url, options = {}) => {
                if (!String(url).includes('/chat/completions')) return realFetch(url, options);
                const body = JSON.parse(options.body || '{}');
                const scenario = current;
                scenario?.calls.push(body.stream ? 'stream' : 'json');
                if (!body.stream) throw new Error('A stopped stream must not spawn a repair request.');
                let interval;
                const cancel = () => clearInterval(interval);
                const stream = new ReadableStream({
                    start(controller) {
                        const encoder = new TextEncoder();
                        const send = chunk => {
                            if (options.signal?.aborted) return;
                            scenario.chunks++;
                            controller.enqueue(encoder.encode(chunk));
                        };
                        const delta = content => 'data: ' + JSON.stringify({ choices: [{ delta: content }] }) + '\n\n';
                        if (scenario.name === 'progress') {
                            const tick = () => send(delta({ reasoning: 'Still considering the room. ' }));
                            tick();
                            interval = setInterval(tick, 15);
                        } else if (scenario.name === 'keepalive') {
                            const tick = () => send(': keepalive\n\n');
                            tick();
                            interval = setInterval(tick, 15);
                        } else if (scenario.name === 'body_stall') {
                            send(delta({ content: 'An unverified figure runs into the hall.' }));
                        }
                        options.signal?.addEventListener('abort', cancel, { once: true });
                    },
                    cancel
                });
                if (scenario.name === 'local_stop') realSetTimeout(() => worldGenController?.abort(), 30);
                return new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } });
            };
            const sessionState = session => ({
                history: session.history.map(({ id, role, text }) => ({ id, role, text })),
                location: session.playerLocation, turn: session.turnCount, clock: JSON.stringify(session.worldClock),
                inventory: JSON.stringify(session.inventory)
            });
            const run = async (name, provider, input, idle = 0) => {
                current = { name, timers: [], calls: [], chunks: 0 };
                state.globalSettings.apiProvider = provider;
                state.globalSettings.localBaseUrl = 'http://127.0.0.1:1234/v1';
                state.globalSettings.localGenerationTimeoutSeconds = idle;
                document.getElementById('world-user-input').value = input;
                getWorldTimeData(world, sess);
                const before = sessionState(sess);
                const started = performance.now();
                let watchdog;
                try {
                    await Promise.race([executeWorldTurn(), new Promise((_, reject) => {
                        watchdog = realSetTimeout(() => reject(new Error(`${name} did not release the World turn`)), 2500);
                    })]);
                } finally { realClearTimeout(watchdog); }
                const elapsed = performance.now() - started;
                const saved = await HordeDB.get('worldInstance:' + world.id);
                const savedSession = saved?.sessions.find(item => item.id === sess.id);
                const restored = document.getElementById('world-user-input').value;
                const send = document.getElementById('world-send-btn');
                return {
                    ...current, elapsed, before, after: sessionState(sess),
                    onDisk: savedSession ? sessionState(savedSession) : null,
                    input, restored,
                    busy: worldTurnInProgress || !!worldGenController,
                    stopButton: send.classList.contains('stop') || send.getAttribute('aria-label') !== 'Send message',
                    pending: !!document.querySelector('[data-world-pending-status]') || !!worldPendingTurnUI,
                    transcript: document.getElementById('world-messages-container').innerText,
                    toast: document.querySelector('#toast-container .toast:last-child')?.textContent || '',
                    error: document.getElementById('world-turn-error-text')?.textContent || '',
                    errorVisible: !document.getElementById('world-turn-error')?.classList.contains('hidden')
                };
            };
            try {
                return {
                    progress: await run('progress', 'openrouter', 'I listen in the hall.'),
                    keepalive: await run('keepalive', 'openrouter', 'I inspect the walls.'),
                    bodyStall: await run('body_stall', 'openrouter', 'I peer into the mist.'),
                    localIdle: await run('local_idle', 'local', 'I listen to the local storyteller.', 20),
                    localStop: await run('local_stop', 'local', 'I consider the local tale.'),
                    localCap: await run('local_cap', 'local', 'I consider the empty hall.')
                };
            } finally {
                window.fetch = realFetch;
                window.setTimeout = realSetTimeout;
                window.clearTimeout = realClearTimeout;
            }
        });
        for (const [name, outcome] of Object.entries(result)) {
            assert(outcome.elapsed < 2300, `${name} took ${outcome.elapsed}ms`);
            assert.deepEqual(outcome.after, outcome.before, `${name} committed unverified timeline changes`);
            assert.deepEqual(outcome.onDisk, outcome.before, `${name} saved unverified timeline changes`);
            assert.equal(outcome.restored, outcome.input, `${name} lost the player action`);
            assert.equal(outcome.busy, false, `${name} left the composer busy`);
            assert.equal(outcome.stopButton, false, `${name} left a Stop button`);
            assert.equal(outcome.pending, false, `${name} left a provisional transcript entry`);
            assert.deepEqual(outcome.calls, ['stream'], `${name} requested a follow-up after abort`);
            assert.doesNotMatch(outcome.transcript, /unverified figure runs into the hall/i);
            const caps = outcome.timers.filter(timer => timer.kind === 'cap');
            assert.equal(caps.length, 1, `${name} must start exactly one overall turn timer`);
            assert.equal(caps[0].ms, 300000);
            assert(caps[0].cleared, `${name} did not clear the overall turn timer`);
        }
        const fired = outcome => outcome.timers.filter(timer => timer.fired).map(timer => [timer.kind, timer.ms]);
        assert(result.progress.chunks > 3);
        assert(result.progress.timers.filter(timer => timer.kind === 'idle').length > 3, 'Actual reasoning resets idle');
        assert.deepEqual(fired(result.progress), [['cap', 300000]], 'Ongoing progress cannot extend the overall cap');
        assert.deepEqual(fired(result.localCap), [['cap', 300000]], 'Disabling local idle preserves the overall cap');
        for (const outcome of [result.progress, result.localCap]) {
            assert(outcome.errorVisible, 'The overall timeout must stay visible');
            assert.match(outcome.error, /World turn reached its time limit/i);
        }
        assert(result.keepalive.chunks > 2);
        assert.equal(result.keepalive.timers.filter(timer => timer.kind === 'idle').length, 1,
            'SSE comments do not rearm idle');
        assert.equal(result.bodyStall.chunks, 1);
        assert.equal(result.bodyStall.timers.filter(timer => timer.kind === 'idle').length, 2,
            'The first content delta rearms idle before the body stalls');
        for (const outcome of [result.keepalive, result.bodyStall]) {
            assert.deepEqual(fired(outcome), [['idle', 45000]]);
            assert(outcome.errorVisible, 'Hosted idle timeout must stay visible');
            assert.match(outcome.error, /Hosted model sent no data for 45s/i);
            assert.doesNotMatch(outcome.error, /local timeout/i);
        }
        assert.deepEqual(fired(result.localIdle), [['idle', 20000]]);
        assert(result.localIdle.errorVisible);
        assert.match(result.localIdle.error, /no data for 20s.*local timeout in Settings/i);
        assert.equal(result.localStop.timers.filter(timer => timer.kind === 'idle').length, 0);
        assert.deepEqual(fired(result.localStop), []);
        assert.equal(result.localStop.errorVisible, false);
        assert.match(result.localStop.toast, /Generation stopped/i);
        assert.deepEqual(errors, []);
        console.log('PASS: shared turn cap, hosted and local idle, user Stop, prompt restoration, and unchanged saved state');
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
