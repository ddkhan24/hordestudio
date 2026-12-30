/** The map, cast, receipt, and transcript agree after travel, reroll, and correction. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');

(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext();
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'scene-ledger.test') return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://scene-ledger.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);

        const result = await page.evaluate(async () => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            state.apiKey = 'offline';
            state.globalSettings.apiProvider = 'openrouter';
            const world = { id: 'ledger_fixture', name: 'Pool day', model: 'fixture/model',
                contextSize: 32768, maxTokens: 2048, dmPrompt: 'A quiet summer morning.', intro: '',
                startLocationId: 'room', locations: [
                    { id: 'room', name: 'Room', description: 'Sun through the broad windows.', exits: ['to Pool'] },
                    { id: 'pool', name: 'Pool', description: 'Water reflects the sunlight.', exits: ['to Room'] }
                ],
                entities: [
                    { id: 'maya', name: 'Maya', type: 'npc', startLocation: 'pool', persona: 'A guest.' },
                    { id: 'bea', name: 'Bea', type: 'npc', startLocation: 'room', persona: 'A guest.' }
                ],
                kernel: { enabled: true, memoryMode: 'ledger', sceneDrafts: true,
                    sceneDraftProtocol: 'scene_draft_v2' },
                hudConfig: { startTimeHours: 8, timeStep: 5 } };
            state.worlds = [world];
            state.worldInstances = { [world.id]: { sessions: [], activeSessionId: null } };
            state.activeWorldId = world.id;
            const sess = prepareCurrentWorldSession();
            sess.setupComplete = true;
            sess.history.push({ id: 'opening', role: 'dm', text: 'Sun warms the Room.', location: 'room' });
            switchView('worldPlay');
            renderWorldPlayState();

            let proposal;
            let observedSchema;
            let calls = 0;
            const realFetch = window.fetch;
            window.fetch = async (url, options = {}) => {
                if (!String(url).includes('/chat/completions')) return realFetch(url, options);
                calls++;
                const body = JSON.parse(options.body);
                const tool = body.tools?.find(tool => tool.function?.name === 'commit_world_turn');
                observedSchema ||= tool?.function?.parameters || body.response_format?.json_schema?.schema;
                const message = tool ? { tool_calls: [{ id: 'call_' + calls, index: 0, type: 'function',
                    function: { name: 'commit_world_turn', arguments: JSON.stringify(proposal) } }] }
                    : { content: JSON.stringify(proposal) };
                return body.stream ? new Response(
                    `data: ${JSON.stringify({ choices: [{ delta: message, finish_reason: tool ? 'tool_calls' : 'stop' }] })}\n\ndata: [DONE]\n\n`,
                    { headers: { 'Content-Type': 'text/event-stream' } })
                    : new Response(JSON.stringify({ choices: [{ message }] }), { headers: { 'Content-Type': 'application/json' } });
            };
            const step = (input, narrative, fields = {}) => ({ protocol: 'scene_draft_v2',
                narrative: [{ id: 'line', text: narrative }], actions: [{ request: input,
                    kind: 'speech', status: 'resolved', response_id: 'line' }],
                events: [], effects: {}, speech: [], commitments: [], ...fields });
            const inspect = () => ({ frame: buildWorldSceneFrame(world, sess),
                receipt: structuredClone(sess.worldTurnReceipts?.at(-1)),
                text: sess.history.at(-1)?.text, versions: sess.history.at(-1)?.versions,
                source: sess.lastTurnStateSource, inventory: structuredClone(sess.inventory),
                clock: getWorldTimeData(world, sess).currentTotalMinutes,
                history: sess.history.length, calls });
            const turn = async (input, narrative, fields) => {
                proposal = step(input, narrative, fields);
                document.getElementById('world-user-input').value = input;
                await executeWorldTurn();
                return inspect();
            };
            const travelled = await travelThroughWorldExit(world, sess, world.locations[0].exits[0], 0);
            const arrived = inspect();
            const input = 'I say hello.';
            const first = await turn(input, 'Maya smiles and says, “Hello.”');
            proposal = step(input, 'Maya answers, “Morning.”');
            await executeWorldTurn(true);
            const rerolled = inspect();
            const castRejected = await turn('Is Bea here?', 'Bea stands right beside you.');
            const sceneRejected = await turn('Where am I?', 'The sky is clear.', {
                ending_scene: { location_id: 'room', present_character_ids: ['bea'] }
            });
            const save = saveWorldsState;
            saveWorldsState = async () => { throw new Error('Injected correction storage failure'); };
            const correction = { actor: 'player', location: 'room',
                minute: getWorldTimeData(world, sess).currentTotalMinutes, reason: 'Correct the scene location.' };
            let correctionFailed = false;
            try {
                await correctWorldState(world, sess, correction);
            } catch (error) {
                correctionFailed = error.message.includes('storage failure');
            } finally {
                saveWorldsState = save;
            }
            const afterFailedCorrection = inspect();
            await correctWorldState(world, sess, correction);
            renderWorldPlayState();
            const corrected = inspect();
            return { travelled, arrived, first, rerolled, castRejected, sceneRejected,
                correctionFailed, afterFailedCorrection, corrected, observedSchema, sessionId: sess.id };
        });

        const { arrived, first, rerolled, castRejected, sceneRejected, afterFailedCorrection, corrected } = result;
        assert.equal(result.travelled.ok, true, JSON.stringify(result.travelled));
        assert.equal(arrived.calls, 0);
        assert.equal(arrived.frame.player_location_id, 'pool');
        assert.deepEqual(arrived.frame.present_character_ids, ['maya']);
        assert.deepEqual(arrived.receipt.audit.scene, arrived.frame);
        assert.match(first.text, /Hello/);
        assert.deepEqual(first.receipt.audit.scene, first.frame);
        assert.deepEqual(first.receipt.receipt.scene.present_character_ids, ['maya']);
        assert.equal(first.calls, 1);
        assert.match(rerolled.text, /Morning/);
        assert.equal(rerolled.versions.length, 2);
        assert.equal(rerolled.history, first.history);
        assert.deepEqual(rerolled.frame, first.frame);
        assert.equal(rerolled.clock, first.clock);
        for (const rejected of [castRejected, sceneRejected]) {
            assert.equal(rejected.source, 'frozen_no_receipt', JSON.stringify(rejected));
            assert.deepEqual(rejected.frame, arrived.frame);
            assert.deepEqual(rejected.inventory, arrived.inventory);
            assert.equal(rejected.clock, rerolled.clock);
        }
        assert.equal(result.observedSchema.properties.ending_scene, undefined);
        assert(result.correctionFailed);
        assert.deepEqual(afterFailedCorrection, sceneRejected);
        assert.equal(corrected.frame.player_location_id, 'room');
        assert.deepEqual(corrected.frame.present_character_ids, ['bea']);
        const savedScene = await page.evaluate(async id => {
            const read = (await HordeDB.get('worldInstance:ledger_fixture')).sessions.find(session => session.id === id);
            return { location: read.playerLocation, corrections: read.stateCorrections, clock: read.worldClock.absoluteMinutes };
        }, result.sessionId);
        assert.equal(savedScene.location, 'room');
        assert.equal(savedScene.corrections.at(-1).to, 'room');
        assert.equal(savedScene.clock, corrected.clock);
        await page.reload();
        await page.waitForFunction(id => state.worldInstances?.ledger_fixture?.sessions
            ?.some(session => session.id === id && session.playerLocation === 'room'), result.sessionId);
        assert.deepEqual(errors, []);
        console.log('PASS scene receipts, offline map travel, stationary dialogue, cast and location rejection, reroll, correction rollback, and reload.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
