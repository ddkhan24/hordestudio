'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const controls = require('../ui/context-controls.js');
const root = path.resolve(__dirname, '..');

const models = [
    { id: 'fixture/small', context_length: 8192 },
    { id: 'fixture/large', context_length: 1000000 }
];
const slider = { min: '2048', max: '102400', value: '8192', dataset: {} };
const badge = { style: {} };
const value = {};
const elements = new Map([['slider', slider], ['value', value], ['badge', badge]]);
const document = { getElementById: id => elements.get(id) };

controls.configureContextSliderForModel('slider', 'fixture/small', models, document, 26731);
assert.equal(slider.value, '26731');
assert.equal(slider.dataset.modelContextLimit, '8192');
assert.equal(slider.max, '26731');
controls.updateContextSliderUI('slider', 'value', 'badge', document);
assert.match(badge.textContent, /Model window .*8.192.*caps this request budget/);

controls.configureContextSliderForModel('slider', 'fixture/large', models, document);
assert.equal(slider.value, '26731');
assert.equal(slider.max, '1000000');
assert.equal(slider.step, 'any');
controls.configureContextSliderForModel('slider', 'fixture/custom', models, document);
assert.equal(slider.value, '26731');
controls.updateContextSliderUI('slider', 'value', 'badge', document);
assert.match(badge.textContent, /Model window unknown/);

const catalogContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'infrastructure/providers/catalog.js'), 'utf8'), catalogContext);
const catalog = catalogContext.HordeProviderCatalog.create({
    apiBase: () => 'https://provider.test/v1', modelCatalogSource: 'https://provider.test/v1', openRouterModels: models
});
assert.equal(catalog.getTextModelCatalogEntry('fixture/small'), models[0]);
assert.equal(catalog.getTextModelCatalogEntry('fixture/small', 'https://different.test/v1'), null);
assert.equal(catalog.getTextModelCatalogEntry('fixture/custom'), null);

console.log('PASS provider-scoped model capacities and exact independent context budgets');
