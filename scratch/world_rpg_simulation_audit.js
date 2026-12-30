'use strict';
const assert = require('node:assert/strict');
const sim = require('../worlds/rpg-simulation');
require('../worlds/world-time');
require('../worlds/npc-needs');
require('../worlds/perception');
require('../worlds/player-view');
const narration = require('../worlds/narration');
const actions = require('../worlds/linked-world-actions');
const working = require('../worlds/working-state');
const { createLinnetReachWorld, updateInstalled } = require('../worlds/bundled/linnet-reach');

const npc = id => ({ type: 'npc', id, name: id, playerLabel: 'the keeper', needProfile: { enabled: true } });
const item = (id, properties = {}) => ({ type: 'item', id, name: id, locationId: 'shop', properties });
const fixture = (id, properties = {}) => ({ type: 'interactable', id, name: id, locationId: 'shop',
    properties, interactable: { initialState: 'open', transitions: [{ from: 'open', to: 'closed' }] } });
const world = { id: 'block', locations: [{ id: 'shop', name: 'Shop', items: [{ name: 'loaf', quantity: 3 }] },
    { id: 'home', name: 'House' }], entities: [npc('Ann'), npc('Bert'), item('cup', { anchorId: 'tray' }),
    item('tray', { containerId: 'box', supportsItems: true }), fixture('box', { containerId: 'safe' }),
    fixture('safe'), { ...item('other'), sessionOrigin: 'other' },
    { ...fixture('shelf', { supportsItems: true }), locationId: 'home' }], actionRules: { unified: true, residents: {} } };
const session = { id: 'a', playerLocation: 'shop', inventory: [], turnCount: 1, turnEvents: [],
    entityStates: { Ann: { location: 'shop' }, Bert: { location: 'shop' }, cup: { location: 'shop' },
        safe: { location: 'shop', interactableState: 'closed' } } };
const transfer = (item_id, from_id = 'shop', to_id = 'player', extra = {}) => ({
    type: 'item_transfer', payload: { item_id, from_id, to_id, ...extra } });
function apply(...operations) {
    const draft = working.createWorkingState(world, session);
    try {
        actions.createWorldEffectRegistry().run(operations, draft, { sessionId: session.id, worldModules: { inventory: true } });
        const result = draft.prepare();
        working.assertWorldModelInvariants(world, session, result);
        Object.assign(session, result.session);
        Object.assign(world, result.world);
    } finally { draft.rollback(); }
}
const entry = id => sim.ledger(world, session).items.get(id);
assert.equal(entry('cup').reachable, false);
assert.equal(entry('other'), undefined);
assert.throws(() => apply(transfer('other')), /item_out_of_reach/);
assert.throws(() => apply(transfer('cup')), /item_out_of_reach/);
assert.throws(() => apply(transfer('cup', 'shop', 'Ann', { actor_id: 'Ann' })), /item_out_of_reach/);
assert.throws(() => apply({ type: 'interactable_transition', payload: { target_id: 'box', to_state: 'closed' } }),
    /interactable_out_of_reach/);
session.entityStates.safe.interactableState = 'open';
assert.equal(entry('cup').reachable, true);
assert.throws(() => apply(transfer('tray')), /item_support_in_use/);
session.entityStates.tray = { location: 'home' };
assert.equal(entry('cup').reachable, false);
session.entityStates.tray = { location: 'shop', anchorId: 'cup' };
assert.equal(entry('cup').reachable, false);
session.entityStates.tray.anchorId = 'absent';
assert.equal(entry('cup').reachable, false);
delete session.entityStates.tray;
assert.throws(() => apply({ type: 'interactable_transition', payload: { target_id: 'safe', to_state: 'closed' } },
    transfer('cup')), /item_out_of_reach/);
assert.equal(entry('cup').reachable, true, 'a failed composite turn rolled back');
world.locations[1].items = [{ name: 'loaf', quantity: 2 }];
actions.initializeRoomStock(world, session);
actions.initializeRoomStock(world, session);
assert.equal(entry('scene_home_loaf').quantity, 2);
assert.equal(entry('scene_shop_loaf').quantity, 3);
apply(transfer('scene_shop_loaf'));
assert.equal(entry('scene_shop_loaf').quantity, 2);
assert.equal(entry('scene_shop_loaf_2').ownerId, 'player');
const other = { id: 'b', playerLocation: 'shop', entityStates: {}, inventory: [] };
actions.initializeRoomStock(world, other);
assert.equal([...sim.ledger(world, other).items.values()].filter(row => row.name === 'loaf').length, 2);
assert.equal(sim.ledger(world, other).items.has('scene_shop_loaf_2'), false);
assert.equal([...sim.ledger(world, other).items.values()].find(row => row.name === 'loaf').quantity, 3);
assert(!JSON.stringify(sim.notebook(world, other)).includes('pack'));

// A partial drop and a handoff from a carried stack each leave the
// remaining units with their original holder and create one physical unit.
world.entities.push({ ...item('rolls'), quantity: 3, sceneOrigin: 'shop' });
apply(transfer('rolls', 'shop', 'player', { quantity: 3 }));
apply(transfer('rolls', 'player', 'shop', { anchor_id: 'tray', relation: 'on' }));
assert.equal(entry('rolls').quantity, 2);
assert.equal(entry('rolls_2').anchorId, 'tray');
apply(transfer('rolls', 'player', 'Ann'));
assert.equal(entry('rolls').quantity, 1);
assert.equal(entry('rolls_3').ownerId, 'Ann');
assert.equal(entry('rolls_2').ownerId, '');
assert.deepEqual(sim.ledger(world, session).issues, []);
assert(!sim.ledger(world, other).items.has('rolls_3'));
const filtered = { ...world, entities: world.entities.filter(d => !d.sessionOrigin || d.sessionOrigin === other.id) };
const second = working.createWorkingState(filtered, other);
try {
    actions.createWorldEffectRegistry().run([transfer('rolls')], second, { sessionId: other.id,
        worldModules: { inventory: true }, reservedIds: new Set(world.entities.map(d => d.id)) });
    const copy = second.prepare();
    assert.equal(sim.ledger(copy.world, copy.session).items.get('rolls_4').ownerId, 'player');
} finally { second.rollback(); }

const plan = { homeId: 'home', shifts: [{ start: '21:00', end: '05:00', locationId: 'shop' }],
    returns: [{ itemId: 'cup', fromId: 'tray', surfaceId: 'shelf' }],
    breaks: [{ need: 'rest', locationId: 'home', threshold: 70, minutes: 7 }] };
world.actionRules.residents = { Ann: plan, Bert: structuredClone(plan) };
sim.validate(world);
const choose = (id, route = (a, b) => [a, b]) => sim.choose(world, session, world.entities.find(d => d.id === id), 20, route);
const ann = session.entityStates.Ann;
assert.equal(choose('Ann').kind, 'collect');
assert.equal(choose('Ann', () => null).kind, 'shift', 'no route, fall back to night duty');
ann.blind = true;
assert.equal(choose('Ann').kind, 'shift');
ann.blind = false;
ann.needs = { rest: 96 };
ann.needState = {};
assert.equal(choose('Ann').kind, 'break');
ann.needs.rest = 20;
const first = choose('Ann');
apply(first.step.effect);
assert.equal(choose('Ann').kind, 'deliver');
assert.equal(choose('Bert').kind, 'shift');
assert.throws(() => apply({ ...first.step.effect, payload: { ...first.step.effect.payload,
    actor_id: 'Bert', to_id: 'Bert' } }));
assert.equal(entry('cup').ownerId, 'Ann');
assert.deepEqual(sim.ledger(world, session).issues, []);
assert.equal(sim.displayedItem(world, session, 'I hold up the cup'), null);
session.entityStates.Ann.location = 'home';
const drop = choose('Ann').step.effect;
apply(drop);
session.turnEvents.push({ ...drop.payload, type: 'inventory', status: 'completed', committed: true, action: 'place' });
assert.equal(entry('cup').roomId, 'home');
assert.equal(entry('cup').ownerId, '');
const recall = id => sim.objectMemory(world, session, { id }, 'Where is the cup?', sim.ledger(world, session));
assert.equal(recall('Bert'), null);
assert.equal(recall('Ann').lastPlaced, 'shelf');
assert(!sim.notebook(world, session).some(row => row.id === 'cup'));
const answer = narration.dialogueLine({ quote: 'You left it on your desk.', spare: 'Never touched it.' },
    { name: 'Ann', objectMemory: recall('Ann') }, 'Where is the cup?', 'en');
assert.match(answer, /I left the cup on the shelf at House/);
session.turnEvents.push({ type: 'inventory', item_id: 'cup', actor_id: 'player',
    status: 'completed', committed: true, action: 'add', witnessed_by: ['Ann'] });
assert.equal(recall('Ann'), null, 'a witnessed pickup supersedes an older placement');

const displayed = { name: 'the keeper', displayedByPlayer: { name: 'Green Cup', detail: 'a hairline crack' } };
const debt = narration.dialogueLine({ quote: "That's from last winter's frost. Half the shelf cracked. You owe me for the tea.",
    spare: 'No charge for the cup.' }, displayed, 'Do I owe you?', 'en');
assert.equal(debt, 'No charge for the cup.');
assert.equal(narration.dialogueLine({quote:'Not for a hairline like that. It was here last winter.'},
    displayed, 'Does that crack mean I owe you?', 'en'),'Not for a hairline like that.');
assert.notEqual(narration.dialogueLine({quote:'Not for a dent like that.'},
    displayed, 'Do I owe you?', 'en'),'Not for a dent like that.');
assert.equal(narration.dialogueLine({ quote: "You don't owe me for a kiln flaw." }, displayed, 'Do I owe you?', 'en'),
    "You don't owe me.");
assert.equal(narration.dialogueLine({ quote: "No, that's nothing. These cups take a knock in the damp." },
    displayed, 'Do I owe you?', 'en'), "No, that's nothing.");
const fresh = createLinnetReachWorld();
sim.validate(fresh);
const question = 'I hold up the green cup and ask the tea keeper in a flour-dusted apron, “Does that crack mean I owe you for it?”';
const display = { id: 'new', playerLocation: 'lr_tea', inventory: [{ id: 'lr_green_cup', name: 'Green Cup' }],
    entityStates: { lr_jun: { location: 'lr_tea' } } };
const direct = sim.shownQuestion(fresh, display, question);
assert.deepEqual(direct.steps.map(step => step.kind), ['gesture', 'question']);
assert.deepEqual(direct.steps[1].target_ids, ['lr_jun']);
assert.deepEqual(require('../worlds/resolved-intent').validate(direct,
    { input: question, references: fresh.entities }).errors, []);
assert.equal(sim.shownQuestion(fresh, display, question.replace('hold up', 'give away')), null);
assert.equal(sim.shownQuestion(fresh, display, question.replace('Does that crack', 'Can you')), null);
assert.equal(sim.shownQuestion(fresh, { ...display, inventory: [] }, question), null);
display.entityStates.lr_jun.blind = true;
assert.equal(sim.shownQuestion(fresh, display, question), null);
display.entityStates.lr_jun.location = 'lr_linen';
assert.equal(sim.shownQuestion(fresh, display, question), null);
const reading = 'I hold up the Witness Slip to read it. Has anyone signed it?';
const inspect = (value, s = display) => sim.heldReading(fresh, s, value, sim.ledger(fresh, s));
assert.equal(inspect(reading), null);
display.inventory = [{ id: 'lr_witness_slip', name: 'Witness Slip' }];
assert.equal(inspect(reading).steps[0].target_id, 'lr_witness_slip');
assert.equal(inspect(reading.replace('anyone signed it?', 'anyone signed it? I drop it.')), null);
assert.equal(inspect(reading.replace('to read', 'to sign')), null);
const installed = structuredClone(fresh);
installed.linnetReachRevision = 3;
delete installed.actionRules.residents;
installed.entities = installed.entities.filter(d => !['lr_washstand', 'lr_bun'].includes(d.id));
for (const d of installed.entities) delete d.needProfile;
const saved = installed.sessions = [{ entityStates: { lr_green_cup: { location: 'lr_market' } } }];
assert(updateInstalled(installed).changed);
assert.deepEqual(installed.actionRules.residents, fresh.actionRules.residents);
assert.equal(installed.sessions, saved);
assert(!updateInstalled(installed).changed);
sim.validate(installed);
installed.actionRules.residents.lr_jun.returns[0].surfaceId = 'missing';
assert.throws(() => sim.validate(installed), /return surface/);
console.log('PASS physical stock, chained barriers, rollback, custody, competition, night duty, private memory and upgrades');
