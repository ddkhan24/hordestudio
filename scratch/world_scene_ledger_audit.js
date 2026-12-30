'use strict';
const assert = require('node:assert/strict');
const { compile, schema } = require('../worlds/scene-draft');

const context = { input: 'Hello.', location: 'pool', playerStart: 'pool',
    present: ['maya'], locations: ['room', 'pool'], now: 480, commitments: [],
    effectKeys: ['checks', 'npc_introduced', 'location_introduced'] };
const draft = { protocol: 'scene_draft_v2',
    narrative: [{ id: 'reply', text: 'Maya smiles. “Hello.”' }],
    actions: [{ request: 'Hello.', kind: 'speech', status: 'resolved', response_id: 'reply' }],
    events: [], effects: {}, speech: [], commitments: [] };
const original = structuredClone(draft);
const result = compile(draft, context);
assert(result.ok, JSON.stringify(result.errors));
assert.deepEqual(draft, original, 'compilation leaves the proposal intact');
assert.equal(result.receipt.scene.player_location_id, 'pool');
assert.deepEqual(result.receipt.scene.present_character_ids, ['maya']);
assert.deepEqual(result.receipt.events, []);

const invalidScene = { ...draft, ending_scene: { location_id: 'room',
    present_character_ids: ['maya', 'bea'], groups: [{ id: 'guests', count: 3 }] } };
const rejectedScene = compile(invalidScene, context);
assert.equal(rejectedScene.ok, false);
assert(rejectedScene.errors.some(error => error.reason === 'unsupported_draft_field'
    && error.detail.startsWith('ending_scene')));
assert.equal(schema({ events: { type: 'array' }, checks: { type: 'array' } }).properties.ending_scene, undefined);

const observedSpeech = { ...draft, speech: [{ speaker: 'player',
    listeners: ['maya'], passage_id: 'reply' }] };
assert(compile(observedSpeech, context).ok);
for (const listener of ['bea', 'inactive', 'unknown']) {
    const unwitnessed = { ...observedSpeech, speech: [{ ...observedSpeech.speech[0],
        listeners: [listener] }] };
    const rejectedSpeech = compile(unwitnessed, context);
    assert.equal(rejectedSpeech.ok, false);
    assert(rejectedSpeech.errors.some(error => error.reason === 'invalid_witnessed_speech'));
}
console.log('PASS canonical scene is derived from state, and speech requires a present witness.');
