/** Browser-level linked V3 turn: model transport, commit gate and reload. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { bind } = require('../worlds/turn-binding');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext();
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.pathname === '/worlds/bind-turn') {
                const { draft, context: turn, canonical } = route.request().postDataJSON();
                const turnId = 'turn_' + createHash('sha256').update(JSON.stringify([turn.worldId,
                    turn.sessionId, turn.version, turn.nonce, turn.input])).digest('hex').slice(0, 24);
                return route.fulfill({ json: bind(draft, { ...turn, turnId }, canonical),
                    headers: { 'Access-Control-Allow-Origin': '*' } });
            }
            if (url.hostname !== 'linked-turn.test') return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/'
                ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file)
                || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream',
                body: fs.readFileSync(file) });
        });
        const page = await context.newPage();
        const errors = [];
        const logs = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => { if (message.type() === 'error' || message.type() === 'warning')
            logs.push(message.text()); });
        await page.goto('https://linked-turn.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        const setup = await page.evaluate(async () => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            state.apiKey = 'offline';
            state.globalSettings.apiProvider = 'local';
            state.globalSettings.localBaseUrl = 'http://127.0.0.1:1234/v1';
            // This fixture exercises the DM transport even for exact commands.
            const world = { actionRules: { unified: false }, id: 'linked_fixture', name: 'Wardrobe', model: 'fixture/model',
                contextSize: 32768, maxTokens: 2048, dmPrompt: 'A coat lies on a chair.', intro: '',
                startLocationId: 'room', locations: [{ id: 'room', name: 'Room',
                    description: 'A desk and a chair.', exits: [] }],
                entities: [{ id: 'tenant', name: 'Alex', type: 'npc', startLocation: 'room',
                    persona: 'A patient tenant.' }],
                kernel: { enabled: true, memoryMode: 'ledger', sceneDrafts: true,
                    sceneDraftProtocol: 'scene_draft_v3', serverBindings: true },
                hudConfig: { startTimeHours: 8, startTimeMinutes: 0, timeStep: 5 } };
            state.worlds = [world];
            state.worldInstances = { [world.id]: { sessions: [], activeSessionId: null } };
            state.activeWorldId = world.id;
            const sess = prepareCurrentWorldSession();
            sess.setupComplete = true;
            sess.outfit = 'plain shirt';
            switchView('worldPlay');
            renderWorldPlayState();
            await saveWorldsState();
            return sess.id;
        });

        const run = async (input, steps, prose, storageFailure = false) => page.evaluate(async seed => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            state.apiKey = 'offline';
            state.globalSettings.apiProvider = 'local';
            state.globalSettings.localBaseUrl = 'http://127.0.0.1:1234/v1';
            state.activeWorldId = 'linked_fixture';
            const sess = getCurrentWorldSession();
            switchView('worldPlay');
            renderWorldPlayState();
            const before = { outfit: sess.outfit, receiptCount: sess.worldTurnReceipts?.length || 0,
                history: sess.history.length };
            const calls = [];
            const mirrorWrites = [];
            const realFetch = window.fetch;
            livingWorldFileService = true;
            window.fetch = async (url, options = {}) => {
                if (String(url).endsWith('/living-worlds/save')) {
                    const { world, timeline } = JSON.parse(options.body);
                    const saved = (await HordeDB.get('worldInstance:' + world.id)).sessions
                        .find(session => session.id === timeline.id);
                    mirrorWrites.push({ outfit: timeline.outfit, stateVersion: timeline.worldStateVersion,
                        transcript: timeline.history.at(-1)?.text, savedVersion: saved.worldStateVersion,
                        savedTranscript: saved.history.at(-1)?.text });
                    return Response.json({});
                }
                if (!String(url).includes('/chat/completions')) return realFetch(url, options);
                const outgoing = JSON.parse(options.body);
                const contract = outgoing.response_format?.json_schema;
                if (contract?.name === 'resolved_intent_v1') {
                    calls.push({ stage: 'intent', variants: contract.schema.properties.steps.items.anyOf
                        .map(variant => variant.required), outfit: sess.outfit,
                        history: sess.history.length });
                    return Response.json({ choices: [{ message: { content: JSON.stringify({
                        protocol: 'resolved_intent_v1', steps: seed.steps
                    }) } }] });
                }
                if (outgoing.tools?.some(tool => tool.function?.name === 'commit_world_turn')
                    || contract?.schema?.properties?.reactions) {
                    calls.push({ stage: 'dialogue', outfit: sess.outfit, history: sess.history.length });
                    const quote = seed.prose.match(/“([^”]+)”/)?.[1];
                    const draft = { protocol: 'scene_draft_v3', actions: seed.steps.map(step => ({
                        request: step.source_quote, kind: step.kind, status: 'resolved', effects: [],
                        response: [{ text: seed.prose, speech: [{ speaker: 'tenant', listeners: ['player'], quote }] }]
                    })), reactions: [] };
                    if (seed.steps[0].social_purpose==='action_request') {
                        draft.actions[0].response=[{text:'Alex sets down a book.'}];
                        draft.reactions.push({after_action_index:0,text:seed.prose,
                            speech:[{speaker:'tenant',listeners:['player'],quote}],
                            events:[{type:'quest',actor_id:'tenant',action:'accept',status:'completed'}],
                            effects:{npc_goal_set:[{actor_id:'tenant',goal:'Bring the Blue Mug from the Kitchen back to the Room.',
                                fetch_item_id:'mug',pickup_location_id:'kitchen'}]}});
                    }
                    const payload = { content: JSON.stringify(draft) };
                    return outgoing.stream ? new Response(
                        `data: ${JSON.stringify({ choices: [{ delta: payload, finish_reason: 'stop' }] })}\n\ndata: [DONE]\n\n`,
                        { headers: { 'Content-Type': 'text/event-stream' } })
                        : Response.json({ choices: [{ message: payload }] });
                }
                const evidence = JSON.parse(outgoing.messages.at(-1).content);
                calls.push({ stage: 'narration', evidence, outfit: sess.outfit, history: sess.history.length });
                return Response.json({ choices: [{ message: { content: seed.prose } }] });
            };
            const realSetMultiple = HordeDB.setMultiple;
            if (seed.storageFailure) HordeDB.setMultiple = async () => { throw new Error('simulated_storage_failure'); };
            document.getElementById('world-user-input').value = seed.input;
            try {
                await executeWorldTurn();
            } finally {
                HordeDB.setMultiple = realSetMultiple;
                window.fetch = realFetch;
            }
            const saved = (await HordeDB.get('worldInstance:linked_fixture')).sessions
                .find(session => session.id === sess.id);
            return { before, calls, mirrorWrites,
                after: { outfit: sess.outfit, history: sess.history.length,
                    receiptCount: sess.worldTurnReceipts?.length || 0 },
                saved: { outfit: saved.outfit, receiptCount: saved.worldTurnReceipts?.length || 0 },
                outcomes: sess.lastTurnAudit?.actions?.map(action => action.outcome),
                protocol: sess.lastTurnAudit?.protocol, text: sess.history.at(-1)?.text,
                visible: document.getElementById('world-messages-container').innerText,
                input: document.getElementById('world-user-input').value };
        }, { input, steps, prose, storageFailure });

        const appearance = (text, outfit) => [{ source_quote: text, kind: 'appearance', outfit }];
        const red = 'I put on the red coat.';
        const first = await run(red, appearance(red, 'red coat'), 'The red coat’s lining is warm.');
        assert.equal(first.after.outfit, 'red coat', JSON.stringify({ first, logs }));
        assert.equal(first.saved.outfit, 'red coat');
        assert.deepEqual(first.outcomes, ['succeeded']);
        assert.equal(first.protocol, 'scene_draft_v3');
        assert.match(first.text, /red coat/);
        assert(first.calls.every(call => call.outfit === 'plain shirt' && call.history === first.before.history));
        assert.deepEqual(first.mirrorWrites.map(write => write.outfit), ['red coat']);
        assert.equal(first.mirrorWrites[0].stateVersion, first.mirrorWrites[0].savedVersion);
        assert.equal(first.mirrorWrites[0].transcript, first.mirrorWrites[0].savedTranscript);
        const narration = first.calls.find(call => call.stage === 'narration')?.evidence;
        assert(narration?.confirmedEffects.some(effect => effect.type === 'outfit_set' && effect.result === 'changed'));

        const violet = 'I put on the violet cloak.';
        const failed = await run(violet, appearance(violet, 'violet cloak'), 'The violet cloak falls in loose folds.', true);
        assert.deepEqual(failed.after, failed.before);
        assert.equal(failed.saved.outfit, 'red coat');
        assert.equal(failed.mirrorWrites.length, 0);
        assert(!failed.visible.includes('The violet cloak falls in loose folds.'));

        await page.reload();
        await page.waitForFunction(id => state.worldInstances?.linked_fixture?.sessions
            ?.some(session => session.id === id && session.outfit === 'red coat'), setup);
        const green = 'I put on the green coat.';
        const continued = await run(green, appearance(green, 'green coat'), 'The green coat’s seams catch the light.');
        assert.equal(continued.after.outfit, 'green coat');
        assert.equal(continued.saved.outfit, 'green coat');
        assert.equal(continued.after.receiptCount, continued.before.receiptCount + 1);

        const speech = 'That is the wrong answer; do not forget your purpose.';
        const spoken = await run(speech, [{ source_quote: speech, kind: 'speech',
            utterance: speech, target_ids: ['tenant'] }], 'Alex says, “I hear you.”');
        assert.equal(spoken.after.receiptCount, spoken.before.receiptCount + 1, JSON.stringify(spoken));
        assert.equal(spoken.saved.receiptCount, spoken.after.receiptCount);
        assert.deepEqual(spoken.outcomes, ['succeeded']);
        assert.equal(spoken.input, '');

        const compoundInput = 'I tap the desk and wave.';
        const compound = await run(compoundInput, [
            { source_quote: 'I tap the desk', kind: 'gesture' },
            { source_quote: 'and wave.', kind: 'gesture' }
        ], 'Alex says, “Hi.”');
        const intentVariants = compound.calls.find(call => call.stage === 'intent')?.variants;
        assert(intentVariants?.every(required => required.includes('source_quote')));
        assert.deepEqual(compound.outcomes, ['succeeded', 'succeeded'], JSON.stringify(compound));
        assert.equal(compound.after.receiptCount, compound.before.receiptCount + 1);
        assert.equal(compound.saved.receiptCount, compound.after.receiptCount);
        assert.equal(compound.input, '');

        const quote = '"Well, really! What exactly is that supposed to mean, peculiar? Hmph. Ahem... Is there something we can help you with?"';
        const quoted = await run(quote, [{ source_quote: quote, kind: 'speech',
            utterance: quote.slice(1, -1), target_ids: ['tenant'] }], 'Alex says, “Could you repeat the question?”');
        assert.equal(quoted.after.receiptCount, quoted.before.receiptCount + 1, JSON.stringify(quoted));
        assert.equal(quoted.saved.receiptCount, quoted.after.receiptCount);
        assert.deepEqual(quoted.outcomes, ['succeeded']);
        assert.equal(quoted.input, '');
        assert.equal(quoted.after.outfit, 'green coat');
        await page.evaluate(()=>{
            const w=state.worlds.find(w=>w.id==='linked_fixture'),s=getCurrentWorldSession();
            w.actionRules={unified:true,minutes:1};
            w.gameRules={profileId:'adventure',modules:{inventory:true,livingWorld:true}};
            w.locations[0].exits=[{targetLocationId:'kitchen',travelTime:2,physicalDoor:false}];
            w.locations.push({id:'kitchen',name:'Kitchen',exits:[{targetLocationId:'room',travelTime:2,physicalDoor:false}]});
            w.entities.push({id:'mug',name:'Blue Mug',type:'item',locationId:'kitchen'});
            s.entityStates.mug={location:'kitchen'};
            s.entityStates.tenant.location='room';
            s.knownNpcNames={tenant:'Alex'};
            renderWorldPlayState();
        });
        const request='"Alex, could you bring me the Blue Mug from the Kitchen?"';
        const job=await run(request,[{source_quote:request,kind:'question',utterance:request.slice(1,-1),
            target_ids:['tenant'],social_purpose:'action_request'}],'Alex says, “I will bring it here.”');
        assert.equal(job.after.receiptCount,job.before.receiptCount+1,JSON.stringify([job.text,logs.slice(-2)]));
        assert.equal(job.input,'');
        assert.deepEqual(job.outcomes,['succeeded','succeeded']);
        const status=await page.evaluate(async ()=>{
            const s=getCurrentWorldSession();
            const saved=(await HordeDB.get('worldInstance:linked_fixture')).sessions.find(row=>row.id===s.id);
            return [s.entityStates.tenant.playerFavor?.itemName,saved.entityStates.tenant.playerFavor?.itemName];
        });
        assert.deepEqual(status,['Blue Mug','Blue Mug']);
        await page.reload();
        await page.waitForFunction(id => state.worldInstances?.linked_fixture?.sessions
            ?.some(session => session.id === id && session.entityStates.tenant.playerFavor), setup);
        const delivered = await page.evaluate(async () => {
            state.activeWorldId = 'linked_fixture';
            const s = getCurrentWorldSession();
            switchView('worldPlay');
            renderWorldPlayState();
            for (let n = 0; n < 4 && !s.entityStates.tenant.playerFavor.delivered; n++) {
                document.getElementById('world-user-input').value = 'wait 5 minutes';
                await executeWorldTurn();
            }
            const saved = (await HordeDB.get('worldInstance:linked_fixture')).sessions.find(row => row.id === s.id);
            const actor = saved.entityStates.tenant;
            return { delivered: actor.playerFavor.delivered, item: saved.inventory.some(i => i.id === 'mug'),
                status: actor.goalStatus, reason: actor.goalWaitStatus, active: actor.location };
        });
        assert(delivered.delivered && delivered.item && delivered.status === 'completed', JSON.stringify(delivered));
        assert.deepEqual(errors, []);
        console.log('PASS linked V3 intent and narration, save rollback, file mirror, reload, compound actions, quoted speech and a persisted NPC errand.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
