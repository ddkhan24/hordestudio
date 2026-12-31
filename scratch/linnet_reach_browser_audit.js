'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();

const fixtureServer = `
from pathlib import Path
import horde_mcp_bridge as bridge
from http.server import ThreadingHTTPServer
from living_world_storage import LivingWorldStore

bridge.LIVING_WORLD_STORE = LivingWorldStore(Path(bridge.CONFIG_DIR) / 'worlds')
server = ThreadingHTTPServer(('127.0.0.1', 0), bridge.BridgeHandler)
print(server.server_port, flush=True)
server.serve_forever()
`;

(async () => {
    const directory = mkdtempSync(join(tmpdir(), 'horde-linnet-audit-'));
    const server = spawn(process.env.HORDE_PYTHON_EXECUTABLE || 'python3', ['-c', fixtureServer], {
        cwd: resolve(__dirname, '..'), env: { ...process.env, HORDE_CONFIG_DIR: directory },
        stdio: ['ignore', 'pipe', 'inherit']
    });
    let browser;
    let page;
    const errors = [];
    try {
        const port = await new Promise((accept, reject) => {
            server.stdout.once('data', chunk => accept(Number(String(chunk).trim())));
            server.once('error', reject);
            server.once('exit', code => reject(Error('fixture bridge exited: ' + code)));
        });
        browser = await chromium.launch(launchOptions);
        page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
        page.setDefaultTimeout(9000);
        const base = 'http://127.0.0.1:' + port;
        const modelCalls = [];
        const responses = [];
        const captured = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => { if (message.type() === 'error' && message.text().includes('Bundled world')) errors.push(message.text()); });
        await page.route('**/*', route => {
            const url = route.request().url();
            if (url.includes('/chat/completions')) {
                const request = route.request().postDataJSON();
                modelCalls.push(request?.model);
                if (responses.length && request?.model === 'aion-labs/aion-2.0') {
                    captured.push(request);
                    const { content, finish_reason = 'stop' } = responses.shift();
                    return route.fulfill({ json: { choices: [{ finish_reason, message: {
                        content: typeof content === 'string' ? content : JSON.stringify(content) } }] } });
                }
                return route.fulfill({ status: 503, json: { error: { message: 'Unavailable in this fixture.' } } });
            }
            return url.startsWith(base + '/') ? route.continue() : route.abort();
        });
        const library = async () => {
            await page.waitForFunction(() => !!companionAgencyTimer && state.worlds.some(world => world.id === 'linnet_reach'));
            await page.evaluate(() => {
                // A companion background call can otherwise land between
                // the outage and the press action when we set a fixture key.
                clearInterval(companionAgencyTimer);
                clearInterval(companionAlwaysOnTimer);
                state.globalSettings.companionAgencyPaused = true; // also covers the one-shot startup tick
                hideGlobalSettings();
            });
            await page.locator('#nav-worlds-btn').click();
        };
        const enter = () => page.locator('#world-grid .char-card').filter({ hasText: 'Linnet Reach' })
            .getByRole('button', { name: /Enter World/ }).click();
        const begin = async () => {
            await page.locator('#sz-begin-btn').click();
            await page.waitForFunction(() => getCurrentWorldSession()?.setupComplete
                && getCurrentWorldSession().history.some(entry => entry.role === 'dm')
                && !worldTurnInProgress && !worldMutationInProgress);
        };
        const room = page.locator('#world-room-object-list');
        const feedback = page.locator('#world-room-action-feedback');
        const route = name => page.locator('#world-exits-list button').filter({ hasText: name });
        const see = async expected => {
            await feedback.filter({ hasText: expected }).waitFor({state:'attached'});
            const latest = page.locator('#world-messages-container .world-room-result').last();
            const duplicate = await feedback.getAttribute('data-duplicate');
            await (duplicate ? latest : feedback).filter({hasText:expected}).waitFor();
            if (duplicate) assert(!await feedback.isVisible(), 'Receipt repeated above composer');
            await page.waitForFunction(() => !worldTurnInProgress && !worldMutationInProgress
                && !document.querySelector('#world-user-input[aria-busy="true"]'));
        };
        const type = async (message, expected) => {
            await page.locator('#world-user-input').fill(message);
            await page.locator('#world-send-btn').click();
            await see(expected);
        };
        const click = async (name, expected) => {
            await room.getByRole('button', { name, exact: true }).click();
            await see(expected);
        };
        const go = async name => {
            await route(name).click();
            await see('You move to ' + name + '.');
        };
        const read = () => page.evaluate(() => {
            const session = getCurrentWorldSession();
            const world = state.worlds.find(world => world.id === 'linnet_reach');
            return {
                id: session.id, location: session.playerLocation, version: session.worldStateVersion,
                press: session.entityStates.lr_press?.interactableState ?? world.entities.find(entity => entity.id === 'lr_press').interactable.initialState,
                door: session.unlockedExits.lr_registry_door,
                quest: session.quests.find(quest => quest.id === 'lr_night_dispatch')?.status,
                clock: getWorldTimeData(world, session).currentTotalMinutes,
                ledger: session.entityStates.lr_flood_ledger,
                finished: session.history.filter(entry => /^(Public hearing posted|Protected review filed)\./.test(entry.text || ''))
                    .map(entry => entry.text),
                held: session.inventory.map(entry => entry?.id || entry),
                witnesses: Object.fromEntries(['lr_mara', 'lr_lena', 'lr_ivo'].map(id => [id, session.entityStates[id]?.observations || []])),
                actors: Object.fromEntries(['lr_dax', 'lr_ivo'].map(id => [id, session.entityStates[id]])),
                tide: session.scheduledEvents.find(event => event.id === 'lr_high_water')?.status
            };
        });
        const save = async snapshot => {
            await page.locator('#world-timeline-btn').click();
            const saved = page.waitForResponse(res => res.url().startsWith(base + '/living-worlds/save')
                && res.request().method() === 'POST');
            await page.locator('#world-save-file-btn').click();
            assert.equal((await saved).status(), 200);
            const data = await page.request.get(base + '/living-worlds/load?' + new URLSearchParams({
                worldId: 'linnet_reach', timelineId: snapshot.id
            }));
            assert.equal(data.status(), 200);
            const { timeline } = await data.json();
            assert.equal(timeline.entityStates.lr_press.interactableState, snapshot.press);
            assert.equal(timeline.quests.find(quest => quest.id === 'lr_night_dispatch').status, 'completed');
            assert.equal(timeline.playerLocation, 'lr_dispatch');
            if (await page.locator('#world-timeline-btn').getAttribute('aria-expanded') === 'true')
                await page.locator('#world-timeline-btn').click();
        };

        await page.goto(base);
        await library();
        await enter();
        await begin();
        const starting = await read();
        assert.equal(starting.location, 'lr_square');
        assert.equal(starting.press, 'ready');
        assert.equal(starting.quest, 'active');
        await page.locator('[data-world-status-tab="threads"]').click();
        await page.locator('#world-quest-list').getByRole('button', { name: /The Night Dispatch/ }).click();
        const journal = page.locator('#world-quest-modal-overlay');
        assert(await journal.getByLabel('Quest title').isDisabled());
        assert(await journal.getByLabel('Status', { exact: true }).isDisabled());
        assert.equal(await journal.getByRole('button', { name: 'Save Quest' }).count(), 0);
        await journal.getByText('Tracked from the object’s state', { exact: false }).waitFor();
        await journal.getByRole('button', { name: 'Close', exact: true }).click();
        await page.locator('#quest-manage-btn').click();
        assert(await journal.getByLabel('Quest title').isEnabled(), 'The player can still create a personal quest');
        await journal.getByRole('button', { name: 'Cancel', exact: true }).click();
        await page.locator('[data-world-status-tab="now"]').click();
        await type('look around', 'A rail hems in the tidal steps.');
        if (process.env.HORDE_LINNET_SCREENSHOT) {
            await page.mouse.move(2, 2);
            await page.screenshot({ path: process.env.HORDE_LINNET_SCREENSHOT });
        }
        assert.match(await feedback.innerText(), /a clerk with a red pencil/i);
        assert.doesNotMatch(await feedback.innerText(), /Mara Vale/);
        assert.equal((await read()).clock, starting.clock, 'Look leaves the district clock alone');
        await type('open Witness Cabinet', 'You cannot reach that from here.');
        await type('File a protected review', 'That choice is out of reach from here.');
        assert.equal((await read()).clock, starting.clock);
        await type('ask a clerk with a red pencil about your name', 'I’m Mara Vale.');
        await type('go to Dispatch House', 'You move to Dispatch House.');
        assert.equal((await read()).clock, starting.clock + 2);
        await click('Inspect Dispatch Press', 'The first notice printed');
        await click('Post a public hearing', 'Requires Flood Ledger.');
        assert.equal((await read()).press, 'ready');
        await go('Ferry Square');
        await go('Market Passage');
        await go('Transfer Court');
        await type('wait 5 min', 'You wait 5 minutes.');
        const delivered = await read();
        assert.equal(delivered.ledger?.containerId, 'lr_intake_case',
            `Dax and Ivo deliver the original to Intake: ${JSON.stringify(delivered)}`);
        assert.equal(delivered.actors.lr_ivo.location, 'lr_intake');
        assert(delivered.witnesses.lr_lena.some(obs => obs.kind === 'test_bell'
            && obs.channel === 'hearing' && obs.sourceLocationId === 'lr_pump' && !/Tessa/.test(obs.text)));
        assert(!delivered.witnesses.lr_mara.some(obs => obs.kind === 'test_bell'));
        assert(delivered.witnesses.lr_ivo.some(obs => obs.kind === 'ledger_delivery'
            && obs.channel === 'sight' && obs.sourceLocationId === 'lr_intake'));
        assert(!delivered.witnesses.lr_lena.some(obs => obs.kind === 'ledger_delivery'));
        await go('Intake Office');
        assert.equal(await room.getByRole('button', { name: 'Take Flood Ledger' }).count(), 0,
            'The delivered ledger is in a closed case');
        await type('Open Records Case', 'You open Records Case.');
        await click('Inspect Flood Ledger', 'The signed times do not match.');
        await click('Take Flood Ledger', 'You take Flood Ledger.');
        await type('inspect Flood Ledger', 'This original can authorize a public hearing.');
        await go('Linen Court');
        await go('Market Passage');
        await go('Ferry Square');
        await type('Wait 10 minutes', 'You wait 10 minutes.');
        const atHighWater = await read();
        assert.equal(atHighWater.tide, 'triggered');
        assert(await route('Lower Quay').isDisabled());
        assert.match(await route('Lower Quay').innerText(), /impassable at high water/i);
        await type('go Lower Quay', 'impassable at high water');
        assert.equal((await read()).location, 'lr_square');
        await go('Dispatch House');
        const beforePublication = modelCalls.length;
        await type('Set Dispatch Press to public hearing', 'Public hearing posted.');
        assert.equal(modelCalls.length, beforePublication);
        const published = await read();
        assert.equal(published.press, 'public hearing');
        assert.equal(published.quest, 'completed');
        assert.equal(published.finished.length, 1);
        await type('File a protected review', 'That choice is no longer available.');
        assert.equal((await read()).version, published.version);
        await save(published);

        await page.locator('#world-timeline-btn').click();
        await page.locator('#world-new-session-btn').click();
        await begin();
        const second = await read();
        assert.notEqual(second.id, published.id);
        assert.equal(second.press, 'ready');
        assert.equal(second.quest, 'active');
        await go('Dispatch House');
        await go('Council Landing');
        assert(await route('Registry Room').isDisabled());
        await type('Open door to Registry Room', 'Requires Registry Key.');
        await go('Dispatch House');
        const openDrawer = room.getByRole('button', { name: 'Open Key Drawer', exact: true });
        if (await openDrawer.count()) await click('Open Key Drawer', 'You open Key Drawer.');
        await type('Take Registry Key', 'You take Registry Key.');
        await go('Council Landing');
        await type('Open door to Registry Room', 'You open door to Registry Room.');
        await go('Registry Room');
        await click('Open Witness Cabinet', 'You open Witness Cabinet.');
        await click('Take Witness Slip', 'You take Witness Slip.');
        await type('Inspect Witness Slip', 'The witness says a gate order');
        await go('Council Landing');
        await go('Dispatch House');
        const beforeOutage = modelCalls.length;
        await page.evaluate(() => {
            state.apiKey = 'isolated-fixture-key';
            state.globalSettings.apiProvider = 'openrouter';
            state.globalSettings.defaultModel = 'fixture/linnet-outage';
        });
        await page.locator('#world-user-input').fill('I try to guess what song the ferryman is humming.');
        await page.locator('#world-send-btn').click();
        await page.waitForFunction(() => !worldTurnInProgress && !worldMutationInProgress
                && !document.querySelector('#world-user-input[aria-busy="true"]'));
        assert(modelCalls.length > beforeOutage, 'Freeform narration used the failing provider fixture');
        assert.equal((await read()).press, 'ready', 'Provider failure leaves the pending decision intact');
        const beforeReview = modelCalls.length;
        await click('File a protected review', 'Protected review filed.');
        assert.equal(modelCalls.length, beforeReview);
        const protectedReview = await read();
        assert.equal(protectedReview.press, 'protected review');
        await type('inspect Dispatch Press', 'No second notice can go out.');
        assert.equal(protectedReview.quest, 'completed');
        assert.equal(protectedReview.finished.length, 1);
        assert(protectedReview.held.includes('lr_witness_slip'));
        await type('Set Dispatch Press to public hearing', 'That change is unavailable');
        assert.equal((await read()).version, protectedReview.version);
        await save(protectedReview);

        await page.reload();
        await library();
        await enter();
        await page.waitForFunction(id => getCurrentWorldSession()?.id === id, protectedReview.id);
        for (const snapshot of [protectedReview, published]) {
            await page.locator('#world-session-select').selectOption(snapshot.id);
            await page.waitForFunction(id => getCurrentWorldSession()?.id === id, snapshot.id);
            const reloaded = await read();
            assert.deepEqual([reloaded.location, reloaded.press, reloaded.quest, reloaded.finished],
                [snapshot.location, snapshot.press, snapshot.quest, snapshot.finished]);
            assert.deepEqual(reloaded.held, snapshot.held);
            await click('Inspect Dispatch Press', snapshot.press);
            await page.evaluate(() => renderWorldPlayState());
            await see(snapshot.press);
            assert.equal(await room.getByRole('button', { name: 'Post a public hearing' }).count(), 0);
            assert.equal(await room.getByRole('button', { name: 'File a protected review' }).count(), 0);
        }
        // Use a third timeline for the optional practice rules. Preserve the
        // two completed campaigns and reload after spending a single AP.
        await page.locator('#world-timeline-btn').click();
        await page.locator('#world-new-session-btn').click();
        await begin();
        await type('wait five minutes', 'You wait 5 minutes.');
        const training = await read();
        assert.equal(training.location, 'lr_square');
        const beforeBout = modelCalls.length;
        // Win initiative to guarantee a second round even if every NPC roll hits.
        await page.evaluate(() => {
            const dice = [20, 1];
            const normal = rollSecureDie;
            rollSecureDie = sides => dice.shift() ?? normal(sides);
        });
        await type('spar with a ferryman checking a wet rope', 'Initiative');
        await type('go to Dispatch House', 'Withdraw');
        assert.equal((await read()).location, 'lr_square');
        await click('Guard', 'You raise a guard');
        const bout = () => page.evaluate(() => getCurrentWorldSession().encounter);
        const firstTurn = await bout();
        assert.equal(firstTurn.ap, 1);
        assert.equal(firstTurn.npcId, 'lr_sil');
        assert.equal((await read()).clock, training.clock);
        assert.doesNotMatch(firstTurn.name, /Sil Calder/);
        await page.reload();
        await library();
        await enter();
        await page.waitForFunction(id => getCurrentWorldSession()?.id === id, training.id);
        assert.deepEqual(await bout(), firstTurn, 'Initiative, guard, points, range and AP survive reload');
        await type('End turn', 'Round 2');
        assert.equal((await read()).clock, training.clock + 1);
        await click('Withdraw', 'You withdrew from the bout.');
        assert.equal((await bout()).status, 'withdrawn');
        await go('Dispatch House');
        assert.equal(modelCalls.length, beforeBout);
        // Get there just before collection. The custodian must not finish by
        // copying the player's ledger or reaching into a remote inventory.
        await page.locator('#world-timeline-btn').click();
        await page.locator('#world-new-session-btn').click();
        await begin();
        await go('Market Passage');
        await go('Transfer Court');
        await type('wait 1 minute', 'You wait 1 minute.');
        assert.equal((await read()).ledger?.anchorId, 'lr_transfer_table');
        await type('take Flood Ledger', 'You take Flood Ledger.');
        await go('Market Passage');
        await type('wait 5 minutes', 'You wait 5 minutes.');
        const intercepted = await read();
        assert.equal(intercepted.held.filter(id => id === 'lr_flood_ledger').length, 1);
        assert.notEqual(intercepted.ledger?.containerId, 'lr_intake_case');
        assert(!intercepted.witnesses.lr_ivo.some(obs => obs.kind === 'ledger_delivery'));
        await page.reload();
        await library();
        await enter();
        await page.waitForFunction(id => getCurrentWorldSession()?.id === id, intercepted.id);
        assert((await read()).held.includes('lr_flood_ledger'));
        await go('Transfer Court');
        await type('put Flood Ledger on Transfer Table', 'You put Flood Ledger on Transfer Table.');
        await type('wait 5 minutes', 'You wait 5 minutes.');
        const resumed = await read();
        assert(!resumed.held.includes('lr_flood_ledger'));
        assert.equal(resumed.ledger?.containerId, 'lr_intake_case');
        assert(resumed.witnesses.lr_ivo.some(obs => obs.kind === 'ledger_delivery'));
        const progress = resumed.actors.lr_ivo.goalActionProgress;
        assert.equal(progress.status, 'completed');
        assert.equal(progress.lastCheckedMinute, resumed.clock - 2);
        assert.equal(progress.lastCheckedTurn, await page.evaluate(() => getCurrentWorldSession().turnCount));
        assert.equal(resumed.press, 'ready');
        // The player can witness the entire exchange without pinning either
        // courier for several turns or learning what happened offstage.
        await page.locator('#world-timeline-btn').click();
        await page.locator('#world-new-session-btn').click();
        await begin();
        await go('Market Passage');
        await go('Transfer Court');
        await type('wait 5 minutes', 'You wait 5 minutes.');
        const delivery = await read();
        assert.equal(delivery.ledger?.containerId, 'lr_intake_case');
        assert.equal(delivery.actors.lr_ivo.goalActionProgress.status, 'completed');
        const account = await page.evaluate(() => getCurrentWorldSession().history.at(-1).text);
        assert.match(account, /sets down the Flood Ledger\..*picks up the Flood Ledger\./);
        assert.doesNotMatch(account, /Dax|Ormond|Ivo|Saye|Records Case|Intake Office/);
        // Replay two live provider edge cases through the host binder.
        // Aion returned a truncated observation and Flash called an open
        // door "unlocked". Neither may lose the action or grant free entry.
        await page.locator('#world-timeline-btn').click();
        await page.locator('#world-new-session-btn').click();
        await begin();
        await go('Dispatch House');
        await go('Council Landing');
        await go('Dispatch House');
        await type('inspect Key Drawer', 'Inside the Key Drawer you see Registry Key.');
        await type('take Registry Key', 'You take Registry Key.');
        await click('Inspect Key Drawer', 'You see nothing inside the Key Drawer.');
        await page.evaluate(() => {
            state.apiKey = 'isolated-fixture-key';
            const model = 'aion-labs/aion-2.0';
            Object.assign(state.globalSettings, { apiProvider: 'openrouter', defaultModel: model, structuredModel: model });
            state.worlds.find(w => w.id === 'linnet_reach').model = model;
        });
        const freeform = async input => {
            await page.locator('#world-user-input').fill(input);
            await page.locator('#world-send-btn').click();
            await page.waitForFunction(() => !worldTurnInProgress && !worldMutationInProgress
                && !document.querySelector('#world-user-input[aria-busy="true"]'));
            if (responses.length) assert.fail(JSON.stringify({ input, pending:responses.length,
                review:await page.locator('#world-brain-review').textContent(),
                latest:await page.evaluate(()=>HordeTinyBrain3.snapshot().records[0]) }));
            return page.evaluate(() => getCurrentWorldSession().history.at(-1).text);
        };
        responses.push({ content: { protocol: 'resolved_intent_v1', steps: [
            { kind: 'travel', source_quote: 'I climb to Council Landing', destination_id: 'lr_council_stairs' },
            { kind: 'interaction', source_quote: 'unlock the Registry Room door', target_id: 'lr_registry_door',
                operation: 'unlock', to_state: 'unlocked', depends_on: [0] },
            { kind: 'travel', source_quote: 'enter the Registry Room', destination_id: 'lr_registry', depends_on: [1] }
        ] } }, { content: 'You turn the key and step into the Registry Room.' });
        await freeform('I climb to Council Landing, unlock the Registry Room door, and enter the Registry Room.');
        assert.equal((await read()).location, 'lr_registry');
        assert.equal((await read()).door, 'locked');
        const evidence = JSON.parse(captured.at(-1).messages.at(-1).content);
        assert.doesNotMatch(JSON.stringify(evidence.currentInteractables), /envelope|Witness Slip/i);
        assert(!evidence.itemPositions.some(item => item.id === 'lr_witness_slip'));
        assert.doesNotMatch(JSON.stringify(evidence.itemPositions), /wrong gate corrected/);
        await type('open Witness Cabinet', 'You open Witness Cabinet.');
        await type('take Witness Slip', 'You take Witness Slip.');
        const original = (await read()).clock;
        const beforeReading = modelCalls.length;
        const observed = await freeform('I hold up the Witness Slip to read it. Has anyone signed it?');
        assert.match(observed, /The box for a name has been cut out/);
        assert.equal((await read()).clock, original + 1);
        assert.equal(modelCalls.length, beforeReading, 'A held document can be read without a provider call');
        assert.equal(captured.length, 2);
        // A broader observation still exercises the truncated intent retry.
        responses.push({ finish_reason: 'length', content: '{"protocol":"resolved_intent_v1","steps":[' },
            { content: { protocol: 'resolved_intent_v1', steps: [
                { kind: 'observation', source_quote: 'I study the Witness Slip in the window light.', target_id: 'lr_witness_slip' },
                { kind: 'question', source_quote: 'Has anyone signed it?', utterance: 'Has anyone signed it?',
                    social_purpose: 'conversation' }
            ] } });
        const studied = await freeform('I study the Witness Slip in the window light. Has anyone signed it?');
        assert.match(studied, /The box for a name has been cut out/);
        assert.equal((await read()).clock, original + 2);
        assert.equal(captured.length, 4);
        assert.equal(captured.at(-1).reasoning.effort, 'minimal');
        assert.deepEqual(captured.at(-1).messages.at(-1), captured.at(-2).messages.at(-1));
        const back = 'I go back down to Dispatch House by way of Council Landing.';
        responses.push({ content: { protocol: 'resolved_intent_v1', steps: [
            { kind: 'travel', source_quote: back, destination_id: 'lr_dispatch' }
        ] } }, { content: 'You descend the stairs into Dispatch House.' });
        const returned = await freeform(back);
        assert.equal((await read()).location, 'lr_dispatch');
        assert.equal((await read()).door, 'locked');
        assert.doesNotMatch(returned, /lock clicks shut behind you/);
        const office = JSON.parse(captured.at(-1).messages.at(-1).content);
        assert.deepEqual(office.earlierHere, []);
        assert.deepEqual(office.currentInteractables.find(entry => entry.id === 'lr_dispatch_drawer').visibleContents, []);
        responses.push({ content: { protocol: 'resolved_intent_v1', steps: [
            { kind: 'observation', source_quote: 'I look into the open key drawer', target_ids: ['lr_dispatch_drawer'] },
            { kind: 'question', source_quote: 'What have I left in it?', utterance: 'What have I left in it? Extraneous model commentary.' }
        ] } });
        assert.equal(await freeform('I look into the open key drawer. What have I left in it?'),
            'You see nothing inside the Key Drawer.');
        assert.deepEqual(errors, []);
        console.log('PASS Linnet Reach: intercepted and resumed delivery, perception, tide, locked registry, sparring, both endings, provider failure and timeline/file reload.');
    } catch (error) {
        if (page && !page.isClosed()) console.error(await page.evaluate(() => ({
            feedback: document.getElementById('world-room-action-feedback')?.textContent,
            toast: document.getElementById('toast-container')?.textContent,
            location: getCurrentWorldSession()?.playerLocation,
            exits: document.getElementById('world-exits-list')?.innerText,
            turnError: document.getElementById('world-turn-error-text')?.textContent
        })).catch(() => null), errors);
        throw error;
    } finally {
        try { await browser?.close(); }
        finally {
            if (server.exitCode === null && server.signalCode === null && server.pid) {
                const exited = new Promise(accept => server.once('exit', accept));
                server.kill();
                await exited;
            }
            rmSync(directory, { recursive: true, force: true });
        }
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
