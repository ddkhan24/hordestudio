/** Preserve authored context budgets through real model selection controls. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();

const root = path.resolve(__dirname, '..');
const hostname = 'horde-context-budget.test';
const models = [
    { id: 'fixture/large', name: 'Large window', context_length: 1000000,
        top_provider: { max_completion_tokens: 16000 } },
    { id: 'fixture/small', name: 'Small window', context_length: 8192,
        top_provider: { max_completion_tokens: 1024 } }
];
const requested = 26731;

(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext();
        await context.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.hostname === 'openrouter.ai' && url.pathname.endsWith('/models')) {
                return route.fulfill({ json: { data: models } });
            }
            if (url.hostname !== hostname) return route.abort();
            const local = path.resolve(root, '.' + (url.pathname === '/'
                ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!local.startsWith(root + path.sep) || !fs.existsSync(local)
                || !fs.statSync(local).isFile()) return route.fulfill({ status: 404, body: '' });
            const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
            return route.fulfill({ path: local, contentType: mime[path.extname(local)] || 'application/octet-stream' });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(`https://${hostname}/`);
        page.setDefaultTimeout(12000);
        await page.waitForFunction(() => !!companionAgencyTimer, null, { timeout: 30000 });
        await page.evaluate(fixture => {
            clearInterval(companionAgencyTimer);
            clearInterval(companionAlwaysOnTimer);
            state.globalSettings.apiProvider = 'openrouter';
            state.globalSettings.defaultModel = 'fixture/large';
            openRouterModels = fixture;
            modelCatalogSource = apiBase();
            modelCatalogFetchedAt = Date.now();
            hideGlobalSettings();
        }, models);

        // Escape dismisses only the top layer, including a list inside Settings.
        await page.evaluate(() => showGlobalSettings());
        const picker = page.locator('#global-default-model');
        const choices = page.locator('#global-default-model-results');
        await picker.fill('fixture/');
        await choices.locator('[role=option]').first().waitFor({timeout: 5000});
        await picker.press('ArrowDown');
        assert(await picker.getAttribute('aria-activedescendant'));
        const selectedId = await choices.locator('[aria-selected=true] .model-display-id').innerText({timeout: 3000});
        await picker.press('Enter');
        assert.equal(await picker.inputValue(), selectedId);
        assert(!await choices.isVisible());
        await picker.fill('fixture');
        await choices.waitFor({timeout: 5000});
        await picker.press('Escape');
        assert(!await choices.isVisible());
        assert(await page.locator('.settings-modal').isVisible());
        await page.evaluate(() => showConfirmModal('Leave?', 'Test confirmation', () => {}));
        await page.keyboard.press('Escape');
        assert(!await page.locator('#confirm-modal-overlay').isVisible());
        assert(await page.locator('.settings-modal').isVisible());
        await page.locator('#close-modal-btn').click();

        const readBudget = async (id, value = requested) => {
            const input = page.locator(`#${id}`);
            assert.equal(await input.inputValue(), String(value), id);
        };
        const setBudget = async id => page.locator(`#${id}`).fill(String(requested));
        const checkModel = async (id, expected) => page.waitForFunction(({ id, expected }) =>
            Number(document.getElementById(id).dataset.modelContextLimit || 0) === expected, { id, expected });
        const chooseModel = async (input, value) => {
            await page.locator(`#${input}`).fill(value);
            await page.locator(`#${input}-results .searchable-dropdown-item`).filter({ hasText: value }).click();
        };
        const exercisePicker = async (input, budget, fetchButton) => {
            await setBudget(budget);
            await chooseModel(input, 'fixture/small');
            await checkModel(budget, 8192);
            await readBudget(budget);
            await chooseModel(input, 'fixture/large');
            await checkModel(budget, 1000000);
            await readBudget(budget);
            await page.locator(`#${input}`).fill('private/custom-model');
            await page.locator(`#${fetchButton}`).click();
            await checkModel(budget, 0);
            await readBudget(budget);
        };

        await page.evaluate(value => {
            const world = state.worlds.find(item => item.id === 'cedar_station');
            world.contextSize = value;
            openWorldStudio(world.id);
        }, requested);
        await page.locator('[data-tab="w-ai"]').click();
        await exercisePicker('w-studio-model', 'w-studio-context-size', 'w-fetch-model-btn');
        await page.locator('#save-world-btn').click();
        await page.waitForFunction(value => state.worlds.some(world => world.id === 'cedar_station'
            && world.model === 'private/custom-model' && world.contextSize === value), requested);
        await page.evaluate(() => openWorldStudio('cedar_station'));
        await readBudget('w-studio-context-size');

        await page.evaluate(() => switchView('library'));
        await page.locator('#create-new-char-btn').click();
        await page.locator('#studio-view [data-tab="basics"]').click();
        await page.locator('#studio-name').fill('Context budget fixture');
        await page.locator('#studio-view [data-tab="ai"]').click();
        await exercisePicker('studio-model', 'studio-context-size', 'fetch-model-btn');
        await page.locator('#save-studio-btn').click();
        await page.waitForFunction(value => state.characters.some(character =>
            character.model === 'private/custom-model' && character.contextSize === value), requested);

        await page.evaluate(() => switchView('library'));
        await page.locator('#library-view [data-tab="rooms"]').click();
        await page.locator('#create-new-room-btn').click();
        await page.locator('.room-char-checkbox').first().click();
        await setBudget('room-context-size');
        for (const [model, window] of [['fixture/small', 8192], ['fixture/large', 1000000], ['private/custom-model', 0]]) {
            await page.locator('#room-model').fill(model);
            await page.locator('#fetch-room-model-btn').click();
            await checkModel('room-context-size', window);
            await readBudget('room-context-size');
        }
        // A verification notification can overlap Save Room. It must let clicks through.
        const notification = await page.evaluate(() => {
            showToast('Model verified', 'success');
            return getComputedStyle(document.querySelector('#toast-container .toast:last-child')).pointerEvents;
        });
        assert.equal(notification, 'none');
        await page.locator('#save-room-btn').click();
        await page.waitForFunction(value => state.rooms.some(room =>
            room.model === 'private/custom-model' && room.contextSize === value), requested);

        await page.locator('#nav-companions-btn').click();
        await page.locator('#create-new-companion-btn').click();
        await page.locator('[data-tab="cs-models"]').click();
        await page.locator('.vh-model-advanced summary').click();
        await setBudget('cs-model-context-size');
        for (const [model, window] of [['fixture/small', 8192], ['fixture/large', 1000000]]) {
            await page.locator(`[data-companion-text-model="${model}"]`).click();
            await checkModel('cs-model-context-size', window);
            await readBudget('cs-model-context-size');
            assert.equal(await page.evaluate(() => getCompanion(state.editingCompanionId).contextSize), requested);
        }
        await page.locator('#cs-text-model-custom').fill('private/custom-model');
        await checkModel('cs-model-context-size', 0);
        await readBudget('cs-model-context-size');
        assert.deepEqual(errors, []);
        console.log('PASS: exact context budgets survive small, large and unlisted model selection in Worlds, Chat, Rooms and Virtual Humans.');
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
