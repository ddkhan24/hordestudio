'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../npc-personality');
const goals = require('../npc-goal-actions');

const world = { settings: { npcPersonality: { enabled: true } } };
function fixture(npc = {}) {
    const actor = { id: 'npc', type: 'npc', persona: 'Values honesty and enjoys gardening.',
        goal: 'Grow a garden', ...npc };
    const session = { id: 'timeline_a', entityStates: { npc: {} }, worldClock: { absoluteMinutes: 100 } };
    return { actor, session };
}
test('semantic validation requires an exact source and supported meaning; cache invalidates', () => {
    const { actor } = fixture();
    actor.semanticProfile = api.validate(actor, { values: [
        { value: 'honesty', source: 'personality', quote: 'Values honesty' },
        { value: 'cruelty', source: 'personality', quote: 'Values honesty' },
        { value: 'wealth', source: 'background', quote: 'wealth' }] });
    assert.equal(api.semantic(actor).categories.values.length, 1);
    assert.equal(actor.semanticProfile.rejected.length, 2);
    actor.persona = 'Values honesty and music.';
    assert.equal(api.semantic(actor).status, 'stale');
    actor.semanticOverrides = { interests: ['music'] };
    assert.equal(api.semantic(actor).categories.interests[0].value, 'music');
});
test('provider candidates normalize documented field aliases and bind verdicts by identity', () => {
    const { actor } = fixture({ persona: "Aster's core value is honesty. Aster's interest is gardening." });
    const source = api.sources(actor);
    const candidates = [
        { candidateId: 0, category: 'values', item: api.canonicalCandidate('values',
            { value: 'honesty', source: source.personality, quote: "Aster's core value is honesty." }, source) },
        { candidateId: 1, category: 'interests', item: api.canonicalCandidate('interests',
            { interest: 'gardening', source: 'personality', quote: "Aster's interest is gardening." }, source) }
    ];
    assert.equal(api.attachVerification(candidates, [
        { candidateId: 1, category: 'interests', value: 'gardening', supported: true,
            reason: 'Gardening is explicitly named as an interest.' },
        { candidateId: 0, category: 'values', value: 'honesty', supported: true,
            reason: 'Honesty is explicitly named as a core value.' }
    ]), true);
    const profile = api.validate(actor, { values: [candidates[0].item], interests: [candidates[1].item] });
    assert.equal(profile.categories.values[0].value, 'honesty');
    assert.equal(profile.categories.interests[0].value, 'gardening');
    assert.equal(api.attachVerification(candidates, [
        { candidateId: 0, category: 'traits', value: 'honesty', supported: true },
        { candidateId: 1, category: 'interests', value: 'gardening', supported: true }
    ]), false);
});
test('needs and health rank motivations without modifying their source state', () => {
    const { actor, session } = fixture();
    const state = session.entityStates.npc;
    state.needState = { causes: { sustenance: { hunger: 80, thirst: 20 }, rest: { fatigue: 10 } } };
    state.healthState = { conditions: { injury: { id: 'injury', severity: 70 } } };
    const before = structuredClone({ needs: state.needState, health: state.healthState });
    const ranked = api.evaluate(world, session, actor, 100);
    assert.equal(ranked[0].id, 'need:hunger');
    assert.ok(ranked.some(item => item.id === 'health:treatment'));
    assert.deepEqual({ needs: state.needState, health: state.healthState }, before);
    assert.ok(state.personalityState.conflicts.length);
});
test('confirmed events accumulate emotion, decay over elapsed game time and replay safely', () => {
    const { actor, session } = fixture();
    assert.equal(api.emotionDelta(world, session, actor, 'fear', 20, { id: 'rumour' }, 100), false);
    assert.equal(api.emotionDelta(world, session, actor, 'fear', 20, { id: 'event_1', committed: true }, 100), true);
    assert.equal(api.emotionDelta(world, session, actor, 'fear', 20, { id: 'event_1', committed: true }, 100), false);
    assert.equal(session.entityStates.npc.personalityState.emotions.fear.intensity, 20);
    api.tick(world, session, [actor], 160);
    assert.equal(session.entityStates.npc.personalityState.emotions.fear.intensity, 17);
    const branch = structuredClone(session);
    api.tick(world, branch, [actor], 220);
    assert.equal(branch.entityStates.npc.personalityState.emotions.fear.intensity, 14);
    assert.equal(session.entityStates.npc.personalityState.emotions.fear.intensity, 17);
    api.tick(world, session, [actor], 160);
    assert.equal(session.entityStates.npc.personalityState.emotions.fear.intensity, 17);
});
test('playable NPCs remain excluded unless explicitly enabled', () => {
    const { actor, session } = fixture({ playable: true });
    assert.deepEqual(api.evaluate(world, session, actor, 100), []);
    assert.equal(session.entityStates.npc.personalityState, undefined);
    actor.personalitySettings = { playable: true };
    assert.ok(api.evaluate(world, session, actor, 100).length);
});
test('confirmed development is gradual, replay safe and timeline specific', () => {
    const { actor, session } = fixture({ personalitySettings: { development: true } });
    const branch = structuredClone(session);
    assert.equal(api.recordExperience(world, session, actor,
        { category: 'goals', value: 'Visit the market', delta: 50 },
        { id: 'experience_1', committed: true }, 100), true);
    assert.equal(session.entityStates.npc.personalityState.developed.goals['Visit the market'], 10);
    assert.equal(api.recordExperience(world, session, actor,
        { category: 'goals', value: 'Visit the market', delta: 50 },
        { id: 'experience_1', committed: true }, 100), false);
    assert.equal(branch.entityStates.npc.personalityState, undefined);
    assert.equal(actor.goal, 'Grow a garden');
});
test('high need enters the existing goal selector with an explained score', () => {
    const { actor, session } = fixture({ goal: 'Write a poem' });
    const localWorld = { ...world, entities: [actor], locations: [{ id: 'room', name: 'Room', exits: [] }] };
    session.entityStates.npc.location = 'room';
    session.entityStates.npc.needState = { causes: { sustenance: { hunger: 90 } } };
    const winner = goals.selectNpcGoal(actor, localWorld, session, 100);
    assert.equal(winner.goal, 'Obtain food');
    assert.equal(session.entityStates.npc.goalDerivedFromMotivation, true);
    assert.equal(session.entityStates.npc.goalSelection.candidates[0].factors.motivationBoost, 45);
});
test('goal evidence is limited to witnessed or known information and visible local targets', () => {
    const { actor, session } = fixture({ goal: 'Find the copper key' });
    const localWorld = { ...world, entities: [actor,
        { id: 'key', type: 'item', name: 'Copper key', locationId: 'room' }],
        locations: [{ id: 'room', name: 'Room', exits: [] }] };
    const state = session.entityStates.npc;
    state.location = 'room';
    state.observations = [
        { id: 'rumour', text: 'Copper key in the cellar', sourceType: 'narration' },
        { id: 'seen', text: 'Copper key on the table', sourceType: 'witnessed' }];
    session.worldNews = [{ id: 'secret', text: 'Copper key found', knownBy: ['other'] },
        { id: 'public', text: 'Copper key found', knownBy: ['npc'] }];
    const result = api.evaluate(localWorld, session, actor, 100)
        .find(entry => entry.id === 'goal:Find the copper key');
    assert.deepEqual(result.factors.observationIds, ['seen']);
    assert.deepEqual(result.factors.knownNewsIds, ['public']);
    assert.deepEqual(result.factors.localTargetIds, ['key']);
    assert.deepEqual(result.factors.opportunityActions, ['item_transfer']);
});
test('confirmed personal events change emotion and development only for informed actors', () => {
    const { actor, session } = fixture({ personalitySettings: { development: true },
        shortTermGoals: ['Protect the garden'] });
    const event = { id: 'attack_1', type: 'interaction', action: 'threaten',
        status: 'completed', committed: true,
        actor_id: 'stranger', target_id: 'npc', evidence: 'The garden was threatened.' };
    assert.equal(api.confirmedExperience(world, session, actor, event, 100), true);
    assert.equal(session.entityStates.npc.personalityState.emotions.fear.intensity, 20);
    assert.equal(session.entityStates.npc.personalityState.developed.goals['Grow a garden'], 4);
    assert.equal(api.confirmedExperience(world, session, actor, event, 100), false);
    const branch = structuredClone(session);
    assert.equal(api.confirmedExperience(world, branch, actor,
        { ...event, id: 'unseen', target_id: 'other' }, 100), false);
    assert.equal(actor.goal, 'Grow a garden');
});
test('social, relationship, quest and loss receipts drive distinct emotions', () => {
    const cases = [
        [{ type: 'interaction', action: 'help', actor_id: 'player', participants: ['npc'] }, 'affection'],
        [{ type: 'relationship', actor_id: 'npc', target_id: 'bram', change: -20 }, 'sadness'],
        [{ type: 'quest', action: 'completed', actor_id: 'npc' }, 'satisfaction'],
        [{ type: 'quest', action: 'failed', actor_id: 'npc' }, 'disappointment'],
        [{ type: 'inventory', action: 'remove', actor_id: 'npc' }, 'disappointment']
    ];
    for (const [receipt, emotion] of cases) {
        const { actor, session } = fixture();
        const event = { id: `receipt_${emotion}_${receipt.type}`, status: 'completed',
            committed: true, evidence: 'A confirmed event.', ...receipt };
        assert.equal(api.confirmedExperience(world, session, actor, event, 100), true);
        assert.ok(session.entityStates.npc.personalityState.emotions[emotion]?.intensity > 0);
        assert.equal(api.confirmedExperience(world, session, actor,
            { ...event, id: 'uncommitted', committed: false }, 100), false);
    }
});
test('fear and per-NPC risk weight change goal priority without changing goal state', () => {
    const { actor, session } = fixture({ goal: 'Cross the ravine', goalDifficulty: 100 });
    const localWorld = { ...world, entities: [actor], locations: [{ id: 'room', name: 'Room', exits: [] }] };
    session.entityStates.npc.location = 'room';
    api.emotionDelta(localWorld, session, actor, 'fear', 80,
        { id: 'confirmed_threat', committed: true }, 100);
    actor.personalitySettings = { weights: { risk: 1 } };
    goals.selectNpcGoal(actor, localWorld, session, 100);
    const candidate = session.entityStates.npc.goalSelection.candidates
        .find(item => item.goal === 'Cross the ravine');
    assert.equal(candidate.factors.riskPenalty, 80);
    assert.equal(actor.goal, 'Cross the ravine');
});
test('semantic inference needs a verified reason and author override wins', () => {
    const { actor } = fixture({ persona: 'She returns lost coins to their owners.' });
    actor.semanticProfile = api.validate(actor, { values: [
        { value: 'honesty', source: 'personality', quote: 'returns lost coins to their owners',
            verification: { supported: true, reason: 'Returning lost property supports honesty.', confidence: 0.8 } },
        { value: 'wealth', source: 'personality', quote: 'returns lost coins to their owners' }] });
    assert.equal(actor.semanticProfile.rejected.length, 1);
    assert.equal(api.semantic(actor).categories.values[0].provenance, 'semantic_inference');
    actor.semanticOverrides = { values: ['honesty'] };
    assert.equal(api.semantic(actor).categories.values.length, 1);
    assert.equal(api.semantic(actor).categories.values[0].provenance, 'author_override');
});
test('unknown world news is excluded and significant witnessed memories carry more weight', () => {
    const { actor, session } = fixture({ goal: 'Find the copper key' });
    session.worldNews = [{ id: 'secret', text: 'Copper key found' }];
    const first = api.evaluate(world, session, actor, 100).find(entry => entry.id === 'goal:Find the copper key');
    assert.deepEqual(first.factors.knownNewsIds, []);
    session.entityStates.npc.observations = [{ id: 'seen', text: 'Copper key found',
        sourceType: 'witnessed', personalSignificance: 1 }];
    session.entityStates.npc.personalityState.evaluatedMinute = null;
    const second = api.evaluate(world, session, actor, 100).find(entry => entry.id === 'goal:Find the copper key');
    assert.ok(second.score > first.score);
    const recalled = goals.relevantNpcMemories(session.entityStates.npc,
        [{ id: 'secret', text: 'Copper key found' },
            { id: 'known', text: 'Copper key found', knownBy: ['npc'] }],
        'npc', [], 3);
    assert.deepEqual(recalled.knownNews.map(entry => entry.id), ['known']);
});
test('a destination becomes an opportunity only after the NPC learns the place', () => {
    const { actor, session } = fixture({ goal: 'Go to Garden' });
    const localWorld = { ...world, kernel: { sceneDraftProtocol: 'scene_draft_v3' }, entities: [actor], locations: [
        { id: 'room', name: 'Room', exits: [{ targetLocationId: 'garden' }] },
        { id: 'garden', name: 'Garden', exits: [] }] };
    session.entityStates.npc.location = 'room';
    // A legacy map without awareness rules keeps its existing routes.
    const legacy = api.evaluate({ ...localWorld, kernel: {} }, structuredClone(session), actor, 100)[0];
    assert.deepEqual(legacy.factors.localTargetIds, ['garden']);
    const unknown = api.evaluate(localWorld, session, actor, 100)[0];
    assert.deepEqual(unknown.factors.localTargetIds, []);
    session.placeDiscoveries = { npc: ['garden'] };
    const known = api.evaluate(localWorld, session, actor, 100)[0];
    assert.deepEqual(known.factors.localTargetIds, ['garden']);
    assert.ok(known.score > unknown.score);
});
test('injury raises subjective risk in the existing selector', () => {
    const { actor, session } = fixture({ goal: 'Cross the ravine', goalDifficulty: 100,
        personalitySettings: { weights: { risk: 1 } } });
    const localWorld = { ...world, entities: [actor], locations: [{ id: 'room', name: 'Room', exits: [] }] };
    session.entityStates.npc.location = 'room';
    session.entityStates.npc.healthState = { conditions: { wound: { severity: 70 } } };
    goals.selectNpcGoal(actor, localWorld, session, 100);
    assert.equal(session.entityStates.npc.goalSelection.candidates
        .find(item => item.goal === 'Cross the ravine').factors.riskPenalty, 70);
});
test('known interests and opportunity change the selected and executed action; known danger reverses it', () => {
    const { actor, session } = fixture({ goal: 'Go to Market',
        goalPool: [{ goal: 'Go to Garden', priority: 52, difficulty: 100 }],
        semanticOverrides: { values: ['Garden'], interests: ['Garden'], preferences: ['Garden'] },
        personalitySettings: { switchMargin: 0, commitmentMinutes: 0, weights: { risk: 1 } } });
    const localWorld = { ...world, id: 'choices', entities: [actor], locations: [
        { id: 'room', name: 'Room', exits: [{ targetLocationId: 'garden' }, { targetLocationId: 'market' }] },
        { id: 'garden', name: 'Garden', exits: [] },
        { id: 'market', name: 'Market', exits: [] }] };
    Object.assign(session, { playerLocation: 'market', inventory: [], unlockedExits: {},
        locationStates: {}, npcRelationships: {}, turnCount: 1,
        placeDiscoveries: { npc: ['garden', 'market'] } });
    Object.assign(session.entityStates.npc, { location: 'room', inventory: [],
        goal: 'Go to Market', goalStatus: 'active' });
    assert.equal(goals.selectNpcGoal(actor, localWorld, session, 100).goal, 'Go to Garden',
        JSON.stringify(session.entityStates.npc.goalSelection));
    const step = goals.decideNpcGoalStep(actor, localWorld, session);
    assert.equal(step?.effect?.payload?.to_location_id, 'garden');
    const action = goals.executeNpcGoalStep(actor, step, localWorld, session, {
        simulationMinute: 100, canMove: () => ({ ok: true }) });
    assert.equal(action.ok, true, action.reason);
    assert.equal(action.candidate.session.entityStates.npc.location, 'garden');
    session.entityStates.npc.observations = [{ id: 'danger_1', eventId: 'danger_1',
        text: 'Danger at Garden', sourceType: 'witnessed', tags: ['danger'], confidence: 1 }];
    session.entityStates.npc.personalityState.evaluatedMinute = null;
    assert.equal(goals.selectNpcGoal(actor, localWorld, session, 101).goal, 'Go to Market');
    assert.equal(goals.decideNpcGoalStep(actor, localWorld, session)?.effect?.payload?.to_location_id,
        'market');
});
test('confirmed experiences change a later goal and its linked action', () => {
    const { actor, session } = fixture({ goal: 'Go to Market',
        goalPool: [{ goal: 'Go to Garden', priority: 54 }],
        personalitySettings: { development: true, switchMargin: 0, commitmentMinutes: 0 } });
    const localWorld = { ...world, id: 'experience_choice', entities: [actor], locations: [
        { id: 'room', name: 'Room', exits: [{ targetLocationId: 'garden' }, { targetLocationId: 'market' }] },
        { id: 'garden', name: 'Garden', exits: [] },
        { id: 'market', name: 'Market', exits: [] }] };
    Object.assign(session, { playerLocation: 'market', inventory: [], unlockedExits: {},
        locationStates: {}, npcRelationships: {}, turnCount: 1,
        placeDiscoveries: { npc: ['garden', 'market'] } });
    Object.assign(session.entityStates.npc, { location: 'room', inventory: [],
        goal: 'Go to Market', goalStatus: 'active' });
    assert.equal(goals.selectNpcGoal(actor, localWorld, session, 100).goal, 'Go to Market');
    for (let index = 0; index < 3; index++) assert.equal(api.confirmedExperience(localWorld,
        session, actor, { id: `garden_success_${index}`, type: 'quest', action: 'completed',
            status: 'completed', committed: true, actor_id: 'npc',
            evidence: 'The Garden was restored.' }, 100 + index), true);
    assert.equal(session.entityStates.npc.personalityState.developed.goals['Go to Garden'], 12);
    assert.equal(goals.selectNpcGoal(actor, localWorld, session, 103).goal, 'Go to Garden',
        JSON.stringify(session.entityStates.npc.goalSelection));
    const step = goals.decideNpcGoalStep(actor, localWorld, session);
    assert.equal(step.effect.payload.to_location_id, 'garden');
    assert.equal(goals.executeNpcGoalStep(actor, step, localWorld, session,
        { simulationMinute: 103, canMove: () => ({ ok: true }) }).candidate.session.entityStates.npc.location,
        'garden');
    assert.equal(actor.goal, 'Go to Market');
});

test('an explicit unknown place outranks the routine until an NPC discovers it', () => {
    const { actor, session } = fixture({ goal: 'Go to Garden', schedule: [{ locationId: 'garden' }] });
    const local = { ...world, entities: [actor], locations: [
        { id: 'room', name: 'Room', exits: ['garden'] },
        { id: 'garden', name: 'Garden', placeAwareness: { npcs: { npc: 'unknown' } } }
    ] };
    session.entityStates.npc.location = 'room';
    const targets = () => api.evaluate(local, session, actor, 100)[0].factors.localTargetIds;
    assert.deepEqual(targets(), []);
    session.placeDiscoveries = { npc: ['garden'] };
    assert.deepEqual(targets(), ['garden']);
});
