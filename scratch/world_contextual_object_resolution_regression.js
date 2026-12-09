'use strict';
const assert = require('node:assert/strict');
const semantic = require('../worlds/contextual-object-resolution');
const { executeLinkedActions } = require('../worlds/linked-world-actions');

const world = (description = 'An ordinary village', limit = 1) => ({
    id: 'semantic_fixture', description,
    gameRules: { objectSemantics: { maxTechnologyLevel: limit,
        allowSupernatural: false, allowOrdinary: true,
        exceptions: [{ id: 'authored_relic', name: 'relic',
            aliases: ['strange relic'], locationId: 'kitchen' }],
        exclusions: [{ id: 'forbidden_trinket', name: 'forbidden trinket' }] } },
    locations: [{ id: 'kitchen', name: 'Kitchen',
        description: 'A household fixture stands by the sink.' }],
    entities: [{ id: 'old_lamp', name: 'Old lamp', aliases: ['house light'],
        type: 'interactable', locationId: 'kitchen',
        interactable: { initialState: 'off', transitions: [
            { from: 'off', to: 'on' }, { from: 'on', to: 'off' }] } }]
});
const session = () => ({ id: 'session', turnCount: 1, playerLocation: 'kitchen',
    entityStates: { old_lamp: { location: 'kitchen', interactableState: 'off' } },
    inventory: [], history: [], turnEvents: [] });
const proposal = (input, name, extras = {}) => ({ source_quote: input, name,
    concept_key: name, classification: 'ordinary', kind: 'item',
    place_fit: 'strong', technology_level: 0, supernatural: false,
    special: false, operation: 'search', desired_state: '',
    evidence_id: '', evidence_quote: '', evidence_relation: 'none',
    evidence_term: '', rule_id: '', response: '', ...extras });
const decide = (p, w = world(), s = session(), input = p.source_quote) =>
    semantic.resolve(p, { input, target: p.name, world: w, session: s,
        locationId: 'kitchen' });

assert.equal(decide(proposal('I inspect the house light.', 'house light', {
    existing_id: 'old_lamp', classification: 'existing', kind: 'interactable',
    operation: 'manipulate', desired_state: 'on' })).objectId, 'old_lamp');
const mundane = proposal('I search for a clay cup.', 'clay cup');
const first = decide(mundane), second = decide(mundane);
assert.deepEqual(first, second);
assert(['plausible', 'absent'].includes(first.status));
const failedDiscovery = session();
failedDiscovery.discoveryDecisions = {
    '["kitchen","clay cup"]': { success: false, objectId: null }
};
assert.equal(decide(mundane, world(), failedDiscovery).reason,
    'previous_discovery_not_found');
assert.equal(decide(proposal('I search for a quantum beacon.', 'quantum beacon', {
    technology_level: 5 })).status, 'excluded');
assert.equal(decide(proposal('I search for a strange relic.', 'strange relic', {
    classification: 'special', special: true, technology_level: 4,
    rule_id: 'authored_relic' })).status, 'plausible');
assert.equal(decide(proposal('I search for a different relic.', 'different relic', {
    classification: 'special', special: true, technology_level: 4,
    rule_id: 'authored_relic' })).status, 'excluded');
assert.equal(decide(proposal('I search for a forbidden trinket.', 'forbidden trinket')).status,
    'excluded');
assert.equal(decide(proposal('I search for an unclear thing.', 'unclear thing', {
    classification: 'ambiguous' })).status, 'ambiguous');
const crossSetting = proposal('I search for a resonant tile.', 'resonant tile', {
    technology_level: 4 });
assert(['plausible', 'absent'].includes(decide(crossSetting,
    world('A research station', 5)).status));
assert.equal(decide(crossSetting, world('A medieval village', 1)).status,
    'excluded');
const exceptionalWorld = world('A medieval village with one strange tile', 1);
exceptionalWorld.gameRules.objectSemantics.exceptions.push({
    id: 'tile_in_kitchen', name: 'resonant tile', locationId: 'kitchen' });
assert.equal(decide({ ...crossSetting, classification: 'special', special: true },
    exceptionalWorld).status, 'plausible');
assert.throws(() => semantic.validateRules({ exceptions: [{ id: 'bad' }] }));
const spokenSession = session();
spokenSession.history.push({ role: 'dm', location: 'kitchen',
    text: 'A visitor claims a hidden orb is in the cupboard.',
    speechAttributions: [{ speaker: 'visitor', statement: 'A hidden orb is in the cupboard.' }] });
assert.equal(semantic.evidence(world(), spokenSession, 'kitchen')
    .some(entry => entry.text.includes('hidden orb')), false);
const worldProse = world('The Kitchen holds a copper bell. The Attic holds a silver bell.', 2);
assert(semantic.evidence(worldProse, session(), 'kitchen')
    .some(entry => entry.id === 'author_world_kitchen'
        && entry.text.includes('copper bell')
        && !entry.text.includes('silver bell')));
const worldBell = proposal('Take the copper bell.', 'copper bell', {
    classification: 'established', operation: 'take',
    evidence_id: 'author_world_kitchen',
    evidence_quote: 'The Kitchen holds a copper bell.',
    evidence_relation: 'direct', evidence_term: 'copper bell' });
assert.equal(decide(worldBell, worldProse).status, 'established');

const w = world('A modern home', 4), s = session();
const input = 'I close the household fixture.';
const assessment = proposal(input, 'household fixture', {
    classification: 'established', kind: 'interactable', operation: 'manipulate',
    desired_state: 'closed', technology_level: 2,
    evidence_id: 'author_location_kitchen',
    evidence_quote: 'A household fixture stands by the sink.',
    evidence_relation: 'direct', evidence_term: 'household fixture',
    response: 'You close the household fixture.' });
const decision = decide(assessment, w, s);
assert.equal(decision.status, 'established');
assert.equal(decide({ ...assessment, classification: 'ordinary',
    place_fit: 'possible' }, w, s).status, 'established',
    'a verified author quotation takes precedence over an ordinary classification');
assert(['plausible', 'absent'].includes(decide(proposal(
    'I search for an unlisted household item.', 'household item', {
        evidence_id: 'author_location_kitchen',
        evidence_quote: 'A household fixture stands by the sink.',
        evidence_relation: 'context', evidence_term: 'household fixture'
    }), w, s).status), 'setting context must not prove an individual object');
const translatedWorld = world('A modern household', 4);
translatedWorld.locations[0].description = 'Ein Wasserhahn steht neben der Spüle.';
assert.equal(decide(proposal('I close the water tap.', 'water tap', {
    classification: 'ordinary', kind: 'interactable', operation: 'manipulate',
    desired_state: 'closed', technology_level: 2, place_fit: 'possible',
    evidence_id: 'author_location_kitchen',
    evidence_quote: 'Ein Wasserhahn steht neben der Spüle.',
    evidence_relation: 'direct', evidence_term: 'Wasserhahn' }),
translatedWorld).status, 'established');
assert.equal(decide({ ...assessment, evidence_id: 'npc_claim_1' }, w, s).status, 'unknown');
const actionId = 'act', passageId = 'passage';
const plan = { actions: [{ action_id: actionId, kind: 'physical',
    request: input, status: 'resolved', response_id: passageId,
    action_effects: { contextual_object_introduce: [{ id: decision.objectId,
        name: decision.name, location_id: 'kitchen', actor_id: 'player',
        kind: 'interactable', state_family: 'closure' }],
    interactable_transition: [{ target_id: decision.objectId,
        actor_id: 'player', to_state: 'closed' }] } }],
    narrative: [{ id: passageId, action_id: actionId,
        text: 'You close the household fixture.' }],
    events: [{ id: 'found', type: 'discovery', action_id: actionId,
        passage_id: passageId, actor_id: 'player', status: 'completed',
        target_id: decision.objectId, item: decision.name },
    { id: 'changed', type: 'environment', action_id: actionId,
        passage_id: passageId, actor_id: 'player', status: 'completed',
        target_id: decision.objectId, action: 'closed' }] };
const authorization = new Map([[decision.objectId, { proposal: assessment, input,
    target: assessment.name, locationId: 'kitchen' }]]);
const executed = executeLinkedActions(plan, w, s, {
    contextualObjectAuthorizations: authorization });
assert(executed.ok, JSON.stringify(executed.errors));
const prepared = executed.working.prepare();
assert.equal(prepared.world.entities.filter(item => item.id === decision.objectId).length, 1);
assert.equal(prepared.session.entityStates[decision.objectId].interactableState, 'closed');
assert.equal(prepared.world.entities.find(item => item.id === decision.objectId)
    .contextualOrigin.evidenceId, assessment.evidence_id);
assert.equal(s.entityStates[decision.objectId], undefined, 'canonical input remains detached');
const reloaded = JSON.parse(JSON.stringify(prepared));
assert.equal(reloaded.session.entityStates[decision.objectId].interactableState,
    'closed', 'relevant state survives serialization');
assert.equal(reloaded.world.entities.find(item => item.id === decision.objectId)
    .contextualOrigin.concept, decision.concept);
assert.equal(semantic.resolve({ ...assessment, existing_id: decision.objectId,
    classification: 'existing' }, { input, target: assessment.name,
    world: reloaded.world, session: reloaded.session,
    locationId: 'kitchen' }).objectId, decision.objectId);
assert.equal(semantic.resolve({ ...assessment, name: 'alternate fixture',
    existing_id: '' }, { input, target: 'alternate fixture',
    world: reloaded.world, session: reloaded.session,
    locationId: 'kitchen' }).status, 'ambiguous');
const duplicate = executeLinkedActions(plan, prepared.world, prepared.session, {
    contextualObjectAuthorizations: authorization });
assert(!duplicate.ok || duplicate.outcomes.get(actionId) !== 'succeeded');

const customWorld = world('An ordinary household', 1);
customWorld.locations[0].description = 'A ceramic cup sits on the shelf.';
const customSession = session();
const customInput = 'I chip the ceramic cup.';
const customAssessment = proposal(customInput, 'ceramic cup', {
    classification: 'established', kind: 'item', operation: 'manipulate',
    desired_state: 'chipped', evidence_id: 'author_location_kitchen',
    evidence_quote: 'A ceramic cup sits on the shelf.',
    evidence_relation: 'direct', evidence_term: 'ceramic cup' });
const customDecision = decide(customAssessment, customWorld, customSession);
assert.equal(customDecision.status, 'established');
const customPlan = JSON.parse(JSON.stringify(plan));
customPlan.actions[0].request = customInput;
customPlan.actions[0].action_effects.contextual_object_introduce[0] = {
    id: customDecision.objectId, name: customDecision.name,
    location_id: 'kitchen', actor_id: 'player', kind: 'item',
    state_family: 'custom' };
customPlan.actions[0].action_effects.interactable_transition[0].target_id
    = customDecision.objectId;
customPlan.actions[0].action_effects.interactable_transition[0].to_state
    = 'chipped';
customPlan.narrative[0].text = 'The ceramic cup is chipped.';
customPlan.events[0].target_id = customDecision.objectId;
customPlan.events[0].item = customDecision.name;
customPlan.events[1].target_id = customDecision.objectId;
customPlan.events[1].action = 'chipped';
const customResult = executeLinkedActions(customPlan, customWorld, customSession, {
    contextualObjectAuthorizations: new Map([[customDecision.objectId, {
        proposal: customAssessment, input: customInput,
        target: customAssessment.name, locationId: 'kitchen' }]]) });
assert(customResult.ok, JSON.stringify(customResult.errors));
assert.equal(customResult.working.prepare().session.entityStates[customDecision.objectId]
    .interactableState, 'chipped');

console.log('PASS contextual object resolution: existing ID, cross-world rules, evidence, persistent state, custom item state, duplicate guard');
