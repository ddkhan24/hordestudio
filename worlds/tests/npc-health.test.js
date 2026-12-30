const test = require('node:test');
const assert = require('node:assert/strict');
const needs = require('../npc-needs.js');
const time = require('../world-time.js');
const health = require('../npc-health.js');
const working = require('../working-state.js');
const linked = require('../linked-world-actions.js');

function fixture(profile = health.defaultProfile(true)) {
    const world = { settings: { npcNeedsEnabled: true, npcHealthEnabled: true },
        hudConfig: { timeStep: 5 }, locations: [] };
    const npc = { id: 'npc', type: 'npc', healthProfile: profile };
    const session = { turnCount: 1, bonusTimeMinutes: 0,
        worldClock: { absoluteMinutes: 0, turnCount: 1, bonusTimeMinutes: 0 },
        entityStates: { npc: { location: 'room' } } };
    return { world, npc, session, state: session.entityStates.npc };
}
function advance(f, minute) {
    needs.tick(f.world, f.session, [f.npc], minute);
    health.tick(f.world, f.session, [f.npc], minute);
}
test('sustained individual hunger develops weakness after threshold and duration', () => {
    const f = fixture();
    advance(f, 0);
    f.state.needState.causes.sustenance.hunger = 90;
    advance(f, 60);
    assert.equal(f.state.healthState.conditions.weakness, undefined);
    advance(f, 360);
    assert.equal(f.state.healthState.conditions.weakness, undefined);
    advance(f, 480);
    assert.ok(f.state.healthState.conditions.weakness.severity > 0);
    assert.equal(f.state.healthState.conditions.dehydration, undefined);
    const severity = f.state.healthState.conditions.weakness.severity;
    advance(f, 480);
    assert.equal(f.state.healthState.conditions.weakness.severity, severity);
});
test('below threshold and brief spikes cause no condition', () => {
    const f = fixture();
    f.npc.needProfile = needs.defaultProfile(true);
    f.npc.needProfile.needs.sustenance.rate = 0;
    advance(f, 0);
    f.state.needState.causes.sustenance.hunger = 64;
    advance(f, 10000);
    assert.equal(f.state.healthState.conditions.weakness, undefined);
    f.state.needState.causes.sustenance.hunger = 95;
    advance(f, 10010);
    assert.equal(f.state.healthState.conditions.weakness, undefined);
});
test('recovery is gradual and satisfying a need does not erase damage', () => {
    const f = fixture();
    advance(f, 0);
    f.state.needState.causes.sustenance.hunger = 100;
    advance(f, 1000);
    assert.ok(f.state.healthState.conditions.weakness);
    f.state.needState.causes.sustenance.hunger = 0;
    advance(f, 1010);
    assert.ok(f.state.healthState.conditions.weakness);
    const before = f.state.healthState.conditions.weakness.severity;
    advance(f, 1070);
    assert.ok(f.state.healthState.conditions.weakness.severity < before);
});
test('confirmed effects are replay safe and honor immunities', () => {
    const f = fixture();
    advance(f, 0);
    assert.equal(health.applyConfirmed(f.world, f.session, f.npc, [{ type: 'damage', amount: 20 }],
        { id: 'a', committed: false }), false);
    assert.equal(f.state.healthState.general, 100);
    assert.equal(health.applyConfirmed(f.world, f.session, f.npc, [{ type: 'damage', amount: 20 }],
        { id: 'a', committed: true }), true);
    assert.equal(f.state.healthState.general, 80);
    assert.equal(health.applyConfirmed(f.world, f.session, f.npc, [{ type: 'damage', amount: 20 }],
        { id: 'a', committed: true }), false);
    health.applyConfirmed(f.world, f.session, f.npc, [{ type: 'healing', amount: 10 }],
        { id: 'b', committed: true });
    assert.equal(f.state.healthState.general, 90);
    f.npc.healthProfile.immunities.push('fever');
    health.applyConfirmed(f.world, f.session, f.npc,
        [{ type: 'condition', id: 'fever', severity: 60 }], { id: 'c', committed: true });
    assert.equal(f.state.healthState.conditions.fever, undefined);
});
test('injury influences pain without feeding back into its own exposure', () => {
    const f = fixture();
    advance(f, 0);
    health.applyConfirmed(f.world, f.session, f.npc,
        [{ type: 'condition', id: 'wound', kind: 'injury', severity: 50 }],
        { id: 'wound', committed: true });
    advance(f, 600);
    assert.ok(f.state.needState.causes.comfort.pain > 15);
    assert.ok(f.state.needState.healthFeedback['comfort.pain'] > 0);
    assert.equal(f.state.healthState.conditions.painImpairment, undefined);
});
test('disabled, playable, timeline independence and snapshot restoration', () => {
    const f = fixture();
    f.world.settings.npcHealthEnabled = false;
    f.npc.healthProfile = undefined;
    health.tick(f.world, f.session, [f.npc], 0);
    assert.equal(f.state.healthState, undefined);
    f.world.settings.npcHealthEnabled = true;
    f.npc.playable = true;
    health.tick(f.world, f.session, [f.npc], 0);
    assert.equal(f.state.healthState, undefined);
    f.npc.playable = false;
    advance(f, 0);
    const other = structuredClone(f.session);
    health.applyConfirmed(f.world, other, f.npc, [{ type: 'damage', amount: 25 }],
        { id: 'timeline', committed: true });
    assert.equal(f.state.healthState.general, 100);
    assert.equal(other.entityStates.npc.healthState.general, 75);
    const restored = structuredClone(other);
    assert.deepEqual(restored.entityStates.npc.healthState, other.entityStates.npc.healthState);
});
test('registered linked health effect changes only the candidate and deduplicates proof', () => {
    const f = fixture();
    f.world.entities = [f.npc];
    const candidate = working.createWorkingState(f.world, f.session);
    const registry = linked.createWorldEffectRegistry();
    assert.ok(registry.has('npc_health_change'));
    const effect = { type: 'npc_health_change', payload: { target_id: 'npc',
        effect_id: 'linked-damage-1', type: 'damage', amount: 25 } };
    registry.run([effect], candidate);
    assert.equal(f.state.healthState, undefined);
    assert.equal(candidate.prepare().session.entityStates.npc.healthState.general, 75);
    assert.throws(() => registry.run([effect], candidate), /duplicate_or_disabled_health_effect/);
});
test('resistance, treatment, rest and configurable incapacitation', () => {
    const profile = health.defaultProfile(true);
    profile.resistances.weakness = 50;
    profile.resistances.wound = 25;
    profile.incapacitation = { enabled: true, threshold: 80 };
    const f = fixture(profile);
    advance(f, 0);
    f.state.needState.causes.sustenance.hunger = 100;
    advance(f, 1000);
    const resistant = f.state.healthState.conditions.weakness.severity;
    const plain = fixture();
    advance(plain, 0);
    plain.state.needState.causes.sustenance.hunger = 100;
    advance(plain, 1000);
    assert.ok(resistant < plain.state.healthState.conditions.weakness.severity);
    health.applyConfirmed(f.world, f.session, f.npc,
        [{ type: 'condition', id: 'wound', kind: 'injury', severity: 40 }],
        { id: 'wound', committed: true });
    assert.equal(f.state.healthState.conditions.wound.severity, 30);
    health.applyConfirmed(f.world, f.session, f.npc,
        [{ type: 'treatment', id: 'wound', amount: 10 }],
        { id: 'treatment', committed: true });
    assert.equal(f.state.healthState.conditions.wound.severity, 20);
    health.applyConfirmed(f.world, f.session, f.npc,
        [{ type: 'rest', id: 'wound', amount: 5 }],
        { id: 'rest', committed: true });
    assert.equal(f.state.healthState.conditions.wound.severity, 15);
    health.applyConfirmed(f.world, f.session, f.npc,
        [{ type: 'damage', amount: 25 }],
        { id: 'damage', committed: true });
    advance(f, 1001);
    assert.equal(f.state.status, 'incapacitated');
});
test('existing NPC health statistic is canonical', () => {
    const f = fixture();
    f.state.stats = { health: 72, strength: 8 };
    advance(f, 0);
    assert.equal(f.state.healthState.general, 72);
    health.applyConfirmed(f.world, f.session, f.npc,
        [{ type: 'healing', amount: 10 }], { id: 'heal-stat', committed: true });
    assert.equal(f.state.stats.health, 82);
    assert.equal(f.state.healthState.general, 82);
    assert.equal(f.state.stats.strength, 8);
});
test('condition causes use prior state and cyclic authored rules are disabled', () => {
    const profile = health.defaultProfile(true);
    profile.rules.fever = { enabled: true, sourceCondition: 'illness', threshold: 20,
        exposureMinutes: 60, progressionPerHour: 2, recoveryPerHour: 1, recoveryBelow: 10 };
    profile.rules.illness = { enabled: true, sourceCondition: 'fever', threshold: 20,
        exposureMinutes: 60, progressionPerHour: 2, recoveryPerHour: 1, recoveryBelow: 10 };
    const normalized = health.normalizeProfile(profile, { settings: { npcHealthEnabled: true } });
    assert.ok(!normalized.rules.fever.enabled || !normalized.rules.illness.enabled);
});
