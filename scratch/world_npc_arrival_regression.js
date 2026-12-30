'use strict';
const assert = require('node:assert/strict');
require('../worlds/player-view');
require('../worlds/narration');
require('../worlds/app/turn/resolved-intent-drafts');
require('../worlds/app/turn/commit');

function runtime() {
    const ports = {
        worldForSession: world => world,
        sessionNpcs: world => world.entities.filter(entity => entity.type === 'npc'),
        getLocationRef: (world, id) => world.locations.find(location => location.id === id),
        selectWorldNpcKnowledge: () => [],
        isNpcActive: state => !['dead', 'gone'].includes(state?.status)
    };
    const drafts = globalThis.HordeWorldResolvedIntentDrafts.create(ports);
    ports.worldResolvedIntentPeople = drafts.worldResolvedIntentPeople;
    return { ...drafts, ...globalThis.HordeWorldTurnCommit.create(ports) };
}

// Independent of the contributor's local session. Use a real arrival frame and
// a witnessed name, so the renderer must respect both visibility and discovery.
const world = {
    locations: [{ id: 'hall', name: 'Hall' }, { id: 'study', name: 'Study' }],
    entities: [{ id: 'reader', type: 'npc', name: 'Alexis', playerLabel: 'The reader',
        goal: 'Hide the letter', persona: 'Afraid of being caught' }]
};
const before = { playerLocation: 'hall', history: [], entityStates: { reader: { location: 'study' } } };
const after = structuredClone(before);
after.playerLocation = 'study';
const ctx = runtime();
const frame = (session, engine = ctx) => engine.worldArrivalSceneFrame(world, before, session, 'Enter Study');
const narrate = text => ctx.worldNarrationWithArrivalPeople(world, before, after, 'Enter Study', text);
const arrival = frame(after);
assert.equal(arrival.locationName, 'Study');
assert.equal(arrival.presentPeople.length, 1);
const [person] = arrival.presentPeople;
assert.equal(person.name, 'The reader');
assert.equal(person.activity, null);
assert.equal(person.goal, '');
assert.doesNotMatch(JSON.stringify(arrival), /Alexis|Hide the letter|Afraid of being caught/);
assert.doesNotMatch(narrate('Alexis looks up.'), /Alexis/);
assert.equal(narrate('The floor creaks.'), 'The floor creaks.', 'no forced roll call on arrival');

after.playerKnowledge = { names: { reader: 'Alexis' } };
const reader = after.entityStates.reader;
reader.currentActivity = 'Reading by the wall';
assert.equal(frame(after).presentPeople[0].name, 'Alexis');
assert.equal(frame(after).presentPeople[0].activity, 'Reading by the wall');
assert.equal(narrate('Alexis looks up.'), 'Alexis looks up.');
reader.hidden = true;
assert.deepEqual(frame(after).presentPeople, []);
reader.hidden = false;
reader.activityPrivate = true;
assert.equal(frame(after).presentPeople[0].activity, null);
delete reader.activityPrivate;
ctx.applyWorldEntityPatches(world, after, [{ entity_id: 'reader', activity: 'Closing the book' }]);
assert.equal(reader.currentActivitySource, 'receipt');
const saved = JSON.parse(JSON.stringify(after));
const restarted = runtime();
assert.equal(frame(saved, restarted).presentPeople[0].activity, 'Closing the book');
const otherTimeline = structuredClone(before);
otherTimeline.playerLocation = 'study';
assert.equal(frame(otherTimeline, restarted).presentPeople[0].activity, null);
assert.equal(frame(otherTimeline, restarted).presentPeople[0].name, 'The reader');
otherTimeline.entityStates.reader.location = 'hall';
assert.deepEqual(frame(otherTimeline, restarted).presentPeople, []);
console.log('PASS NPC arrival: names, visible activity, private goals, hidden NPC, reload and timeline isolation');
