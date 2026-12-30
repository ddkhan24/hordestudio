'use strict';
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const goals = require('../worlds/npc-goal-actions');
const world = { locations: [{ id: 'room', name: 'Room', exits: [] }],
    entities: [{ id: 'ration', name: 'Ration', type: 'item',
        properties: { npcConsumable: true } }] };
const npc = { id: 'actor', goal: 'Primary', goalPriority: 50,
    goalActionSteps: [{ effect: { type: 'item_transfer', payload: {
        actor_id: 'actor', item_id: 'ration', from_id: 'room', to_id: 'actor' } } }],
    goalPool: [{ goal: 'Other', priority: 50 }, { goal: 'Urgent', priority: 90,
        priorityRules: [{ source: 'need', key: 'rest', atLeast: 70,
            weight: 5 }] }] };
const session = { entityStates: { actor: { goal: 'Primary',
    goalStatus: 'active', goalAutonomy: 'medium', location: 'room',
    inventory: ['ration'], needs: { rest: 80 }, goalActionIndex: 1 } },
worldClock: { absoluteMinutes: 600 }, locationStates: { room: { conditions: [] } } };
assert(goals.npcGoalOptions(npc, world, session).some(option =>
    option.effect.type === 'item_consume'));
assert.equal(goals.selectNpcGoal(npc, world, session, 1).goal, 'Urgent');
const legacyMetricNpc = { id: 'legacy_metric', goal: 'Stay safe', goalPriority: 40,
    goalPool: [{ goal: 'React to old danger score', priority: 40,
        priorityRules: [{ source: 'local_danger', atLeast: 0, weight: 50 }] }] };
const legacyMetricSession = { entityStates: { legacy_metric: {
    goal: 'Stay safe', goalStatus: 'active', location: 'room' } },
    worldClock: { absoluteMinutes: 600 },
    locationStates: { room: { danger: 100 } } };
goals.selectNpcGoal(legacyMetricNpc, world, legacyMetricSession, 1);
const oldRule = legacyMetricSession.entityStates.legacy_metric.goalSelection.candidates
    .find(candidate => candidate.goal === 'React to old danger score');
assert.equal(oldRule.factors.ruleScore, 0);
assert.deepEqual(oldRule.factors.unsupportedRules,
    [{ source: 'local_danger', reason: 'legacy_location_metric_removed' }]);
assert.equal(session.entityStates.actor.goalStates.Primary.goalActionIndex, 1);
session.entityStates.actor.goalStatus = 'completed';
npc.goalPool[1].priority = 10;
assert.equal(goals.selectNpcGoal(npc, world, session, 2).goal, 'Primary');
assert.equal(session.entityStates.actor.goalActionIndex, 1);
for (let turn = 3; turn < 20; turn++) {
    goals.selectNpcGoal(npc, world, session, turn);
    assert.equal(session.entityStates.actor.goal, 'Primary');
}
session.entityStates.actor.goalStatus = 'blocked';
session.entityStates.actor.goalActionProgress = { effect: npc.goalActionSteps[0].effect,
    key: goals.goalStepKey(npc, npc.goalActionSteps[0], world, session) };
assert.equal(goals.selectNpcGoal(npc, world, session, 20).goal, 'Other');

const many = Array.from({ length: 40 }, (_, index) => ({ id: `npc${index}`,
    goal: `Primary ${index}`, goalPriority: 50,
    goalPool: Array.from({ length: 9 }, (_, slot) =>
        ({ goal: `Other ${index}/${slot}`, priority: 30 + slot })) }));
const states = Object.fromEntries(many.map(actor => [actor.id,
    { goal: actor.goal, goalStatus: 'active', goalAutonomy: 'medium',
        location: 'room', inventory: [] }]));
const benchmarkSession = { entityStates: states, worldClock: { absoluteMinutes: 600 } };
const sharedPrefix = 'A carefully described long-term goal '.repeat(7);
const longGoalNpc = { id: 'long_goals', goal: `${sharedPrefix}first`,
    goalPool: [{ goal: `${sharedPrefix}second`, priority: 60 }] };
const longGoalSession = { entityStates: { long_goals: {
    goal: longGoalNpc.goal, goalStatus: 'active', location: 'room' } } };
goals.selectNpcGoal(longGoalNpc, world, longGoalSession, 1);
assert.equal(longGoalSession.entityStates.long_goals.goalSelection.candidates.length, 2);
assert.notEqual(...longGoalSession.entityStates.long_goals.goalSelection.candidates
    .map(candidate => candidate.goal));
const legacyGoalNpc = { id: 'legacy_goal', goal: `${sharedPrefix}unique` };
const shortened = legacyGoalNpc.goal.slice(0, 200);
const legacyGoalSession = { entityStates: { legacy_goal: {
    goal: shortened, goalStatus: 'blocked', goalProgress: 37,
    goalActionGoal: shortened,
    goalActionProgress: { goal: shortened, status: 'blocked', key: 'old-key' },
    goalStates: { [shortened]: { goal: shortened, goalProgress: 37 } },
    location: 'room' } } };
goals.selectNpcGoal(legacyGoalNpc, world, legacyGoalSession, 1);
assert.equal(legacyGoalSession.entityStates.legacy_goal.goal, legacyGoalNpc.goal);
assert.equal(legacyGoalSession.entityStates.legacy_goal.goalSelection.candidates.length, 1);
assert.equal(legacyGoalSession.entityStates.legacy_goal.goalStates[legacyGoalNpc.goal].goalProgress, 37);
assert.equal(legacyGoalSession.entityStates.legacy_goal.goalActionProgress.goal,
    legacyGoalNpc.goal);
const ambiguousLegacyNpc = { id: 'ambiguous_goal', goal: `${sharedPrefix}first`,
    goalPool: [{ goal: `${sharedPrefix}second` }] };
const ambiguousLegacySession = { entityStates: { ambiguous_goal: {
    goal: ambiguousLegacyNpc.goal.slice(0, 200), location: 'room' } } };
goals.selectNpcGoal(ambiguousLegacyNpc, world, ambiguousLegacySession, 1);
assert(Object.hasOwn(ambiguousLegacySession.entityStates.ambiguous_goal.goalStates,
    ambiguousLegacyNpc.goal.slice(0, 200)), 'ambiguous legacy goal must remain intact');
const start = performance.now();
for (let turn = 1; turn <= 50; turn++) for (const actor of many)
    goals.selectNpcGoal(actor, world, benchmarkSession, turn);
const elapsed = performance.now() - start;
assert(elapsed < 5000, `goal scoring exceeded bounded audit: ${elapsed.toFixed(1)}ms`);
console.log(`PASS goal priority: rules, interruption, resume, blocked alternative, stable ties, item consume; 40 NPC x 10 goals x 50 ticks in ${elapsed.toFixed(1)}ms`);
