// Writing contracts exercised by both scene protocols. No provider or saved data.
'use strict';
const assert = require('node:assert/strict');
const bundled = require('../assets/worlds/bundled-content');
const notes = require('../worlds/bundled/writing');
require('../worlds/resolved-intent');
const writing = require('../worlds/narration');
const pov = require('../worlds/player-view');
const turns = require('../worlds/turn-context');
require('../worlds/app/scene-controls');

const styles = new Set(), voices = new Set();
for (const world of require('./bundled_world_fixtures').definitions()) {
    bundled.update(world);
    styles.add(writing.style(world));
    for (const person of world.entities.filter(entity => entity.type === 'npc')) {
        const voice = writing.voice(world, person);
        assert(voice && voice === writing.voice(world, { ...person }));
        if (notes.lookup(world.id, person.id)) voices.add(voice);
    }
}
assert(!styles.has('') && styles.size >= 6 && voices.size >= 65);
const npc = { type: 'npc', id: 'priest', name: 'Sister Rowena', playerLabel: 'a priestess',
    playerDescription: 'Gold thread glints at one cuff.', speechStyle: 'Slow, deliberate vowels.' };
const room = { id: 'room', name: 'Chapel', description: 'Rain beads on the glass.' };
const world = { id: 'custom', dmPrompt: 'Secret killer.\nWriting style: Plain language.',
    authorNote: 'The priestess is lying.', locations: [room], entities: [
        npc, { id: 'box', type: 'object', name: 'Box', location: 'room', interactable: { initialState: 'closed' } },
        { id: 'key', type: 'item', name: 'Hidden key', properties: { containerId: 'box' }, location: 'room' },
        { id: 'card', type: 'item', name: 'Blue card', properties: { anchorId: 'box', spatialRelation: 'on' }, location: 'room' }
    ] };
const session = { playerLocation: 'room', entityStates: { priest: { location: 'room' } }, history: [],
    storyPrefs: { pacing: 'slow' } };
assert.equal(writing.style(world), 'Plain language.');
world.narrationStyle = 'Cut the pleasantries.';
assert.equal(writing.style(world, session), 'Cut the pleasantries. pacing — slow');
assert.equal(writing.voice(world, npc), npc.speechStyle);
assert.equal(writing.voice({ id: 'cedar_station' }, { ...npc, id: 'cs_samira' }), npc.speechStyle);
assert.equal(writing.voice(world, { id: 'a' }), writing.voice(world, { id: 'a', name: 'Different' }));
const view = pov.scene(world, session);
assert.equal(pov.redactNarration(world, view, 'The priestess — Rowena, though you don’t know that yet — waits.').includes('Rowena'), false);
assert.doesNotMatch(pov.redactNarration(world, view, 'Sister Rowena nods. Rowena waits.'), /Rowena/);
assert.equal(pov.redactNarration(world, view, '“I’m Sister Rowena.”'), '“I’m Sister Rowena.”');
const person = { ...view.people[0], visible: true, privateCharacterName: npc.name, nameKnown: false,
    persona: 'Sister Rowena speaks slowly.', goal: 'Steal the key.',
    topics: [{ topic: 'your name', reply: 'I’m Sister Rowena.' }],
    knowledge: [{ text: 'Sister Rowena put the card on the box.', sourceType: 'witnessed' },
        { text: 'Do not reveal.', sourceType: 'witnessed', allowedToShare: false },
        { text: 'Unproven.', sourceType: 'unknown' }, { text: 'Contradicted.', sourceType: 'heard', contradicted: true }] };
const acting = writing.speaker(person, 'What happened?');
assert.deepEqual(acting.knowledge, [{ text: 'I put the card on the box.', source: 'my_action' }]);
assert.doesNotMatch(JSON.stringify(acting), /Rowena|Steal|Do not reveal|Unproven|Contradicted/);
assert.equal(writing.speaker(person, 'What should I call you?').introductionName, npc.name);
const rows = [{ speaker: 'player', listeners: ['priest'], statement: 'Hello.' },
    { speaker: 'priest', listeners: ['player'], statement: 'Welcome.' },
    { speaker: 'other', listeners: ['stranger'], statement: 'Confidential.' }];
const history = [{ role: 'user', text: 'Hello.', witnesses: ['priest','other'] },
    { role: 'dm', id: 'before', witnesses: ['other'], speechAttributions: rows },
    { role: 'dm', id: 'abandoned', text: 'Wrong.', witnesses: ['priest'] },
    { role: 'dm', text: 'Frozen.', stateSource: 'frozen_no_receipt', witnesses: ['priest'] }];
assert.deepEqual(writing.conversation(history, 'priest', 'abandoned'),
    [{ role: 'player', text: 'Hello.' }, { role: 'self', text: 'Welcome.' }]);
assert.deepEqual(writing.conversation(history, 'other'), []);
// Presence alone is not a licence to read the player's mind. Empty
// speechAttributions is an authoritative silent turn, even on a reload.
const thought = {role:'user', witnesses:['priest'],text:'I almost say, "Look behind you."'};
const silent = {role:'dm',witnesses:['priest'],text:'It is raining.',speechAttributions:[]};
assert.deepEqual(writing.conversation([thought,silent], 'priest'),[]);
assert.deepEqual(writing.conversation([thought,{role:'dm',text:'Yes.'}], 'priest'),[]);
const cast = [person, { id: 'other', name: 'a merchant', visible: true, reachable: true }];
const question = 'I ask the priestess, “What happened?”';
const target = writing.addressedQuestion(question, cast);
assert.equal(target.person.id, 'priest');
assert.equal(writing.addressedQuestion('I ask the priestess, what happened?', cast).person.id, 'priest');
assert.equal(writing.addressedQuestion('“How do you know?”', cast, rows).person.id, 'priest');
for (const text of ['“Hello.”', '“Hit him. What now?”', '“Will you open the box?”',
    'I ask Sister Rowena, “What happened?”', 'I walk over and ask the priestess, “What happened?”',
    'I ask the priestess, “What happened?” I take the key.']) {
    assert.equal(writing.addressedQuestion(text, [person]), null, text);
}
assert.equal(writing.addressedQuestion(question, [{ ...person, reachable: false }]), null);
assert.equal(writing.addressedQuestion(question, [person, { ...person, id: 'twin' }]), null);
const say = beat => turns.dialogueParagraphs({ replies: [{ npc_id: 'priest', quote: 'I heard it.', beat }] }, [person], question, 'en')[0];
assert.equal(writing.displayReply(say('Her voice drops.')).text, 'Her voice drops.\n\n“I heard it.”');
assert.equal(writing.displayReply(say('She picks up the card.')).beat, '');
assert.equal(writing.displayReply(say('She knows you are lying.')).beat, '');
const draft = writing.dialogueDraft(question, target, say(''));
assert.deepEqual(draft.effects, {});
assert.deepEqual(draft.events, []);
assert.deepEqual(draft.speech.map(s => [s.speaker,s.listeners]), [['player',['priest']],['priest',['player']]]);
const look = 'I hang back in silence. What catches my eye from here?';
assert(writing.quietLook(look));
assert(writing.quietLook('I take a moment. What catches my eye?'));
assert(!writing.quietLook('I wait for someone to arrive. What catches my eye?'));
assert(!writing.quietLook('I look around and take the key.'));
const facts = pov.narrationContext(world, session, () => null, []);
const evidence = writing.sensoryRequest('model', 'English', look, world, session, view, facts).messages.at(-1).content;
assert.doesNotMatch(evidence, /Hidden key|Rowena|Secret killer|lying/);
assert.match(evidence, /on Box/);
const closeUp = action => JSON.parse(writing.sensoryRequest('model', 'English', look, world, session, view, facts, action)
    .messages.at(-1).content);
for (const action of ['look', 'travel']) {
    const evidence = closeUp(action);
    assert.equal(evidence.focus.name, 'Blue card');
    assert.equal(evidence.focus.position, 'on Box');
    assert(writing.matchesPosition('The card lies on the box.', evidence.focus));
    assert(!writing.matchesPosition('A card peeks out from under the box.', evidence.focus));
    assert.doesNotMatch(JSON.stringify(evidence), /Rowena|Hidden key|Secret killer/);
}
const pickup = { item:'Green Cup', action:'pickup' };
assert(writing.matchesHandling('The keeper holds the green cup.', pickup));
const cracked = { ...pickup,detail:'A hairline crack under the handle.' };
assert(writing.matchesHandling('A keeper holds a green cup with a crack under the handle.',cracked));
assert(!writing.matchesHandling('The keeper lifts the cup from under the counter.',cracked));
assert(!writing.matchesHandling('A keeper holds a green cup from the counter with a crack under the handle.',cracked));
assert(!writing.matchesHandling('The keeper lifts the green cup from the counter.', pickup));
const placed = { ...pickup, action:'place', position:'on Washstand' };
assert(writing.matchesHandling('The cup settles onto the washstand.',placed));
assert(writing.matchesHandling('A green cup sits on a washstand.',placed));
assert(!writing.matchesHandling('A cup lies on the washstand shelf.',{...placed,position:'under Washstand'}));
assert(!writing.matchesHandling('A cup sits on the washstandish box.',placed));
assert(!writing.matchesHandling('A cup sits on the shelf.',placed));
assert(writing.matchesHandling('The cup settles into a tin.',{...placed,position:'in Tin'}));
const finding = { ...person, nearby: [{ name: 'Blue card', position: 'on the ground', witnessedPlacement: false },
    { name: 'Box' }], conversation: [{ role: 'player', text: 'Where did I put the card?' }] };
const where = 'Where did I put the card?';
const query = writing.speaker(finding, where);
assert.equal(query.answerPosition, 'on the ground');
assert.equal(query.nearby.length, 1);
assert.equal(writing.speaker(finding, 'Did you see me put it there?').nearby[0].witnessedPlacement, false);
assert.equal(writing.speaker(finding, 'Where is the card from?').answerPosition, undefined);
assert.equal(writing.speaker({ ...finding, nearby: [...finding.nearby, { name: 'Red card' }] }, where).answerPosition, undefined);
const hallucination = { quote: 'On the floor by the kick drum case.', spare: 'I watched you put it on the ground.' };
assert.equal(writing.dialogueLine(hallucination, finding, where, 'en'), 'On the ground. I missed you putting it there.');
assert.equal(writing.dialogueLine({ ...hallucination, spare: 'On the floor. Mind your step.' }, finding, where, 'en'), 'On the floor. Mind your step.');
assert.equal(writing.dialogueLine({ quote: 'Sur le sol.' }, finding, where, 'fr'), 'Sur le sol.');
const excuse = { quote: 'No. Heard it fall.', spare: 'I was checking levels.' };
assert.equal(writing.dialogueLine(excuse, finding, 'Did you see me put it there?', 'en'), 'No.');
const witness = { ...finding, nearby: [{ ...finding.nearby[0], witnessedPlacement: true }] };
assert.equal(writing.dialogueLine(excuse, witness, 'How do you know?', 'en'), 'I saw you set it down.');
const clerk = { ...person, topics: [{ topic: 'notice', reply: 'I struck out WEATHER. The space is blank.' }] };
const responsible = writing.speaker({...clerk, nearby:[{name:'Brass Press'}]},
    'I glance at the press. "If I put the name up, who gets blamed? What should I call you?"');
assert.equal(responsible.topics[0].reply,clerk.topics[0].reply);
assert.equal(responsible.introductionName,npc.name);
const invented = { basis: 'I struck out WEATHER.', quote: 'I read the original.', spare: 'I signed the order.' };
assert.equal(writing.dialogueLine(invented, clerk, 'How do you know?', 'en'), 'I struck out WEATHER. That much I know.');
const detail = 'Three bulbs hum over the brass press.';
assert.equal(writing.arrivalPassage('A door clicks shut. '+detail+' It closes behind you.', detail),detail);
assert.equal(writing.arrivalPassage('The latch snaps open. They come closer.', detail),'');
const vote = {...clerk, topics:[{topic:'risk', reply:'A protected review keeps the witness unnamed.'}]};
const correct = 'A protected review keeps the witness unnamed.';
assert.equal(writing.dialogueLine({quote:correct,spare:'It keeps you unnamed.'}, vote, 'Who is named?', 'en'), correct);
const observe = value => writing.observation(value, world, view);
assert.equal(observe('Light on the glass. The lid clicks shut.'), 'Light on the glass.');
assert.equal(observe('She secretly hopes you leave.'), room.description);
assert.equal(observe('“Want to see the key?”'), room.description);
assert.equal(observe('I need to write a short paragraph.'), room.description);
console.log('PASS World writing, visible evidence, voice, speaker identity, conversation, observation and style overrides');
