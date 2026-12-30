'use strict';
const assert = require('node:assert/strict');
const { createBellwether2005World, applyPlayerLabels } = require('../worlds/bundled/bellwether-2005');

const introIds = new Set(['bw_core_librarian', 'bw_core_reporter']);
const world = createBellwether2005World();
const labels = new Map(world.entities.filter(entity => !introIds.has(entity.id)).map(entity => [entity.id, entity.playerLabel]));
assert.equal(labels.size, 294);
assert.equal(new Set(labels.values()).size, labels.size);
assert.ok([...labels.values()].every(label => typeof label === 'string' && label.length > 10 && label.length <= 75));
assert.ok(world.entities.filter(entity => introIds.has(entity.id)).every(entity => !Object.hasOwn(entity, 'playerLabel')));
assert.equal(applyPlayerLabels(world), false);

const imported = structuredClone(world);
imported.entities.reverse().forEach(entity => { delete entity.playerLabel; });
const [custom, blank, description] = imported.entities.filter(entity => !introIds.has(entity.id));
custom.playerLabel = 'the person with burgundy cuffs';
blank.playerLabel = '';
description.playerDescription = 'Two cuffs are folded back.';
imported.entities.push({ type: 'npc', id: 'bw_worker_99' }, { type: 'npc', id: 'bw_worker_36', sessionOrigin: 'another-timeline' });
assert.equal(applyPlayerLabels(imported), true);
assert.equal(applyPlayerLabels(imported), false);
assert.equal(custom.playerLabel, 'the person with burgundy cuffs');
assert.equal(blank.playerLabel, '');
assert.equal(description.playerDescription, 'Two cuffs are folded back.');
assert.equal(description.playerLabel, undefined);
for (const entity of imported.entities) {
    if ([custom, blank, description].includes(entity) || introIds.has(entity.id)) continue;
    assert.equal(entity.playerLabel, entity.sessionOrigin ? undefined : labels.get(entity.id), entity.id);
    if (entity.name && entity.playerLabel) assert.ok(!entity.playerLabel.toLowerCase().includes(entity.name.toLowerCase()));
}
assert.equal(applyPlayerLabels({ id: 'another_world', entities: world.entities }), false);
const content = require('../assets/worlds/bundled-content');
const older = structuredClone(world);
older.bundledContentRevision = 2;
delete older.bundledCastLabelRevision;
const resident = older.entities.find(entity => labels.has(entity.id));
delete resident.playerLabel;
assert.equal(content.update(older).changed, true);
assert.equal(resident.playerLabel, labels.get(resident.id));
delete resident.playerLabel;
assert.equal(content.update(older).changed, false);
assert.equal(resident.playerLabel, undefined, 'a user deletion after migration must survive');
console.log('Bellwether gives 294 residents stable, distinct labels and preserves custom and authored introductions.');
