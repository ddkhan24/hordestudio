'use strict';
const assert = require('node:assert/strict');
const { reach } = require('../worlds/perception');
require('../worlds/player-view');
require('../worlds/encounters');
require('../worlds/app/scene-controls');
const { roomContents, parse } = globalThis.HordeWorldSceneControls;
const door = { targetLocationId: 'office', doorId: 'latch', sight: true, doorInitialState: 'closed' };
const session = { playerLocation: 'lobby', id: 'example', inventory: [], entityStates: {}, unlockedExits: {} };
const object = (id, type, properties = {}) => ({ id, name: id, locationId: 'lobby', type, properties });
const container = (id, parent, initialState) => ({
    ...object(id, 'interactable', { containerId: parent }), interactable: { initialState }
});
const world = { actionRules: { unified: true }, locations: [
    { id: 'lobby', name: 'Lobby', exits: [door, { targetLocationId: 'roof', direction: 'up' },
        { targetLocationId: 'cellar', hidden: true, direction: 'down' }] },
    { id: 'office', name: 'Office' }, { id: 'roof', name: 'Roof' }, { id: 'cellar', name: 'Cellar' }
], entities: [
    container('cupboard', '', 'closed'), container('box', 'cupboard', 'open'),
    object('ring', 'item', { containerId: 'box' }), object('secret', 'item', { hidden: true }),
    object('unreachable', 'item', { reachable: false }), object('nearby', 'item'),
    object('remote', 'item'), container('cycle1', 'cycle2', 'open'), container('cycle2', 'cycle1', 'open'),
    object('chain', 'item', { containerId: 'cycle1' }),
    { ...object('spoon', 'item'), aliases: ['utensil'] }, { ...object('fork', 'item'), aliases: ['utensil'] }
] };
session.entityStates.remote = { location: 'office' };
const ports = {
    getLocationRef: (w, id) => w.locations.find(item => item.id === id),
    worldGameRulesForDisplay: () => ({ modules: { inventory: true } }),
    getExitDirection: exit => exit.direction || '',
    resolveWorldExitTarget: (w, exit) => ports.getLocationRef(w, exit.targetLocationId),
    worldForSession: w => w
};
const command = line => parse(ports, world, session, line);
const before = JSON.stringify({ session, world });
assert.deepEqual([...roomContents(world, session).objects.keys()], ['cupboard', 'nearby', 'spoon', 'fork']);
for (const text of ['take secret', 'take unreachable', 'take ring', 'take remote', 'take utensil', 'go to Cellar', 'downstairs'])
    assert.equal(command(text)?.kind, 'blocked', text);
for (const text of ['I put my arm on the rail.', 'I set the clock to midnight.', '“open the cupboard”', 'I go up and look around.',
    'look at her', 'if I go upstairs', 'take the spoon then go up', 'read his expression', 'I wait for a reply'])
    assert.equal(command(text), null, text);
assert.equal(command('take the fork.').id, 'fork');
for (const text of ['upstairs', 'go up', 'walk up the stairs', 'enter the roof'])
    assert.deepEqual(command(text), { kind: 'travel', source: 'lobby', locationId: 'roof', exitIndex: 1 });
assert.equal(command('open door to office').to, 'open');
assert.equal(JSON.stringify({ session, world }), before, 'Command planning leaves the timeline and definition untouched');
session.entityStates.cupboard = { interactableState: 'open' };
assert.equal(command('take ring').kind, 'take');
session.entityStates.box = { hidden: true };
assert.equal(command('take ring').kind, 'blocked');
world.actionRules.unified = false;
assert.equal(command('go to office'), null);
world.actionRules.unified = true;

const reaches = channel => reach(world, session, 'lobby', channel, 2, {}).has('office');
assert(!reaches('sight') && !reaches('hearing'));
session.unlockedExits.latch = true;
assert(reaches('sight') && reaches('hearing'));
for (const state of ['locked', 'closed', 'sealed']) {
    session.unlockedExits.latch = state;
    assert(!reaches('sight') && !reaches('hearing'));
}
assert.equal(command('unlock and open the door to office').to, 'open');
door.sightWhenClosed = true;
assert(reach(world, session, 'lobby', 'sight', 3, {}).has('office') && !reaches('hearing'));
console.log('PASS direct command routing, nested containers, hidden items, ambiguous names, doors and perception.');
const person = { ...object('guide', 'npc'), name: 'Lou Lane', playerLabel: 'a guide' };
const intro = { role: 'system', roomAction: 'ask', location: 'lobby', speechAttributions: [
    { speaker: 'guide', listeners: ['player'], statement: 'My name is Lou Lane.' }
] };
const next = { role: 'dm', text: 'Lou Lane nods.', location: 'lobby' };
const savedSession = { ...session, history: [intro, next], playerKnowledge: { evidence: { guide: ['first'] } },
    turnEvents: [{ type: 'dialogue', actor_id: 'guide', evidence: 'second', committed: true, status: 'completed', witnessed_by: ['player'] }] };
world.entities.push(person);
const pov = globalThis.HordeWorldPlayerView;
assert(!pov.project(world, savedSession, { beforeMessage: intro }).names.has('guide'));
assert.equal(pov.project(world, savedSession, { beforeMessage: next }).names.get('guide'), 'Lou Lane');
pov.project(world, savedSession);
assert.deepEqual(savedSession.playerKnowledge.evidence.guide, ['first'], 'Reading the view does not modify stored evidence');
