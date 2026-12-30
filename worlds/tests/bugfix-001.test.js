const test = require('node:test');
const assert = require('node:assert/strict');
require('../app/turn/intent-direct.js');
require('../app/turn/resolved-intent-drafts.js');

const ports = { sessionNpcs: () => [{ id: 'mara', name: 'Mara', type: 'npc' }],
    safeJsonClone: value => structuredClone(value),
    getLocationRef: (_, id) => ({ id, name: id }),
    worldOutputLanguage: () => 'de' };
Object.assign(ports, globalThis.HordeWorldDirectIntent.create(ports));
const drafts = globalThis.HordeWorldResolvedIntentDrafts.create(ports);
const world = {}, session = { playerLocation: 'foyer', entityStates: { mara: { location: 'foyer' } } };
const input = 'Du packst Mara und zerrst sie mit in den Archivraum';
function compiled() {
    return { actions: [
        { response: [{ text: 'Du interagierst mit Mara.' }], effects: {} },
        { response: [{ text: 'Du erreichst den Vorraum.' }], effects: {
            actor_move: [{ actor_id: 'player', to_location_id: 'hall' }] } },
        { response: [{ text: 'Du erreichst den Archivraum.' }], effects: {
            actor_move: [{ actor_id: 'player', to_location_id: 'archive' }] } }
    ] };
}
test('coordinated German transport keeps NPC identity across action boundaries and travel legs', () => {
    assert.deepEqual(ports.worldDraggedCompanionIntent(input), {
        index: 0, person: 'Mara', target: 'den Archivraum' });
    const model = { actions: [
        { status: 'succeeded', response: [{ text: 'Du packst Mara und zerrst sie mit.' }], effects: {} },
        { status: 'succeeded', response: [{ text: 'Ihr erreicht den Archivraum.' }], effects: {
            actor_move: [{ actor_id: 'player', to_location_id: 'archive' }] } }
    ] };
    const original = compiled();
    const result = drafts.worldComposeForcedTravelDraft(model, input, original, world, session);
    assert.ok(result);
    assert.equal(result.npcId, 'mara');
    assert.deepEqual(result.draft.actions.slice(1).map(action =>
        action.effects.actor_move[0].companion_ids), [['mara'], ['mara']]);
    assert.deepEqual(result.draft.actions.slice(1).map(action =>
        action.response[0].events[0].from_location_id), ['foyer', 'hall']);
    assert.ok(result.draft.actions.slice(1).every(action => action.response[0].text.includes('Mara')));
    assert.ok(!JSON.stringify(result.draft).includes('undefined'));
    assert.deepEqual(original.actions[1].effects.actor_move[0].companion_ids, undefined);
});
test('resistance does not produce a companion movement', () => {
    const model = { actions: [
        { status: 'failed', response: [{ text: 'Mara weigert sich.' }], effects: {} },
        { status: 'succeeded', response: [{ text: 'Du erreichst den Archivraum.' }], effects: {
            actor_move: [{ actor_id: 'player', to_location_id: 'archive' }] } }
    ] };
    assert.equal(drafts.worldComposeForcedTravelDraft(model, input, compiled(), world, session), null);
    model.actions[0].status = 'succeeded';
    model.actions[0].response[0].text = 'Du zerrst Mara, aber sie weigert sich.';
    assert.equal(drafts.worldComposeForcedTravelDraft(model, input, compiled(), world, session), null);
});
