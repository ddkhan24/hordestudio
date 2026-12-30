const assert = require('node:assert/strict');
const poi = require('../worlds/player-view.js');

const passage = target => ({ target });
const world = { locations: [
    { id: 'square', name: 'Square', description: 'Public square.', exits: [passage('alley'), { target: 'cellar', hidden: true }] },
    { id: 'alley', name: 'Alley', description: 'A private detail.', exits: [passage('square'), passage('reading-room')] },
    { id: 'cellar', name: 'Cellar', hidden: true, exits: [] },
    { id: 'reading-room', name: 'Reading Room', exits: [] }
], entities: [
    { id: 'clerk', type: 'npc', name: 'Mara Vale', playerLabel: 'a clerk with a red pencil', playerDescription: 'Red ink on one thumb.' },
    { id: 'spy', type: 'npc', name: 'Del Voss', playerLabel: 'a stranger', hidden: true },
    { id: 'anchor', type: 'npc', name: 'Mina Moss', knownToPlayer: true },
    { id: 'visitor', type: 'npc', name: 'Avery Cole', sessionOrigin: 'someone_else' }
] };
const session = {
    id: 'timeline', playerLocation: 'square', turnCount: 1,
    entityStates: {
        clerk: { location: 'square', status: 'alive', activity: 'Sharpening the pencil', goal: 'A private goal',
            observations: [{ text: 'A private observation' }] },
        spy: { location: 'square', status: 'alive' },
        anchor: { location: 'alley', status: 'alive' }, visitor: { location: 'square' }
    },
    history: [
        { id: 'a', role: 'user', location: 'square', text: 'Is that Mara Vale?' },
        { id: 'b', role: 'dm', location: 'square', witnesses: ['clerk', 'spy'], text: 'Mara Vale taps her pencil.' }
    ], turnEvents: [
        { type: 'dialogue', actor_id: 'clerk', known_name: 'Mara Vale', witnessed_by: ['clerk'], committed: true, status: 'completed' },
        { type: 'observation', actor_id: 'clerk', evidence: 'Rejected private evidence', witnessed_by: ['player'], committed: false, status: 'attempted' }
    ]
};

const original = structuredClone(session);
let view = poi.project(world, session);
assert.deepEqual(session, original, 'projection is read-only');
assert.deepEqual(view.people.map(p => p.name), ['a clerk with a red pencil', 'Mina Moss']);
assert.deepEqual(poi.scene(world, session).people.map(p => p.id), ['clerk']);
assert.ok(!JSON.stringify(view.people).includes('private'));
assert.match(poi.redactNarration(world, view, 'Mara Vale frowns.'), /^A clerk with a red pencil/);
assert.equal(poi.redactNarration(world, view, '“Is that Mara Vale?”'), '“Is that Mara Vale?”');
assert.equal(poi.audibleNarration('The clerk whispers, “Del Voss has the map.”', [
    { speaker: 'clerk', statement: 'Del Voss has the map.', listeners: ['spy'] }
]), 'The clerk whispers, “…”');

const resolveExit = (source, exit) => source.locations.find(place => place.id === exit.target);
assert.deepEqual(poi.allowedExits(world, session, world.locations[0], resolveExit).map(out => out.index), [0]);
let map = poi.map(world, session, resolveExit);
assert.deepEqual(map.locations.map(place => place.id), ['square', 'alley']);
assert.equal(map.locations[1].description, 'You have not visited this place.');
assert.equal(map.locations[1].exits.length, 0);

const greeting = { id: 'greeting', role: 'dm', location: 'square', witnesses: ['clerk'],
    text: '“I’m Mara,” says the clerk.', speechAttributions: [{ speaker: 'clerk', statement: 'I’m Mara', listeners: ['player'] }] };
session.history.push(greeting);
assert.equal(poi.person(world, session, 'clerk').name, 'Mara');
assert.equal(poi.project(world, session, { beforeMessage: greeting }).names.get('clerk'), undefined);
session.turnEvents.push({ type: 'dialogue', actor_id: 'clerk', known_name: 'Mara Vale',
    evidence: 'My name is Mara Vale.', location_id: 'square', witnessed_by: ['player'], committed: true, status: 'completed', turn: 1 });
poi.remember(world, session, greeting);
session.history = [];
session.turnEvents = [{ type: 'movement', actor_id: 'player', from_location_id: 'square', to_location_id: 'alley',
    witnessed_by: ['player'], committed: true, status: 'completed', turn: 2 }];
session.playerLocation = 'alley';
session.entityStates.clerk.location = 'cellar';
poi.remember(world, session, { id: 'arrival', role: 'system' });
const restored = JSON.parse(JSON.stringify(session));
restored.turnEvents = [];
assert.equal(poi.person(world, restored, 'clerk').name, 'Mara Vale');
assert.equal(poi.person(world, restored, 'clerk').locationName, 'Square');
assert.equal(poi.person(world, restored, 'clerk').lastSeenMessageId, 'greeting');
assert.deepEqual(poi.person(world, restored, 'clerk').evidence, ['My name is Mara Vale.']);
map = poi.map(world, restored, resolveExit);
assert.deepEqual(map.locations.map(place => place.id), ['square', 'alley', 'reading-room']);
console.log('Player POV verified across narration, identities, map discovery, private evidence, and reload.');
