'use strict';
const assert = require('node:assert/strict');
const { act, options, start, summary } = require('../worlds/encounters');

const partner = { npcId: 'npc_spar', name: 'a trainer in a slate vest', locationId: 'training_yard' };
const dice = (...results) => sides => {
    assert.equal(sides, 20);
    assert(results.length, 'Unexpected d20 roll');
    return results.shift();
};
const begin = (...rolls) => {
    const answer = start(partner, dice(...rolls));
    assert.equal(answer.ok, true, answer.message);
    return answer.state;
};
const advance = (old, verb, ...rolls) => {
    const before = structuredClone(old);
    const answer = act(Object.freeze(old), verb, dice(...rolls));
    assert.equal(answer.ok, true, answer.message);
    assert.deepEqual(old, before, 'Actions must leave the supplied state unchanged');
    return answer;
};

const opening = begin(19, 4);
assert.equal(opening.npcId, partner.npcId);
assert.equal(opening.name, partner.name);
assert.equal(opening.locationId, partner.locationId);
assert.equal(opening.ap, 2);
assert.equal(opening.range, 'far');
assert.equal(opening.round, 1);
assert.deepEqual(options(opening).map(action => action.verb), ['advance', 'guard', 'wait', 'withdraw']);
assert.match(summary(opening), /Round 1.*Out of striking range.*Initiative 19–4 \(you first\).*2\/2 AP/);
assert.equal(act(opening, 'attack', dice()).ok, false);

const closed = advance(opening, 'advance').state;
assert.equal(closed.ap, 1);
assert.equal(closed.range, 'near');
assert(options(closed).some(action => action.verb === 'retreat'));
const firstStrike = advance(closed, 'attack', 20, 2, 4);
assert.equal(firstStrike.state.playerPoints, 1);
assert.equal(firstStrike.state.npcPoints, 0);
assert.equal(firstStrike.state.round, 2);
assert.equal(firstStrike.state.ap, 2);
assert.match(firstStrike.text, /You score \(20 vs 11\).*A trainer in a slate vest misses/);
assert.doesNotMatch(firstStrike.text, /npc_spar/);
assert.equal(firstStrike.state.playerInitiative, 19);
assert.equal(firstStrike.state.npcInitiative, 4);
const secondStrike = advance(firstStrike.state, 'attack', 11).state;
const winner = advance(secondStrike, 'attack', 11);
assert.equal(winner.state.status, 'won');
assert.equal(winner.state.playerPoints, 3);
assert.match(winner.text, /You win the bout/);
assert.deepEqual(options(winner.state), []);
assert.equal(act(winner.state, 'attack', dice()).ok, false);

const guarding = advance(closed, 'guard', 13, 14);
assert.equal(guarding.state.npcPoints, 0);
assert.equal(guarding.state.playerGuard, false, 'Guard expires when the next player turn begins');
assert.match(guarding.text, /misses \(13 vs 15\)/);
const alreadyGuarding = advance(opening, 'guard').state;
assert(!options(alreadyGuarding).some(action => action.verb === 'guard'));
assert(!act(alreadyGuarding, 'guard', dice()).ok);
const retreat = advance(closed, 'retreat', 8);
assert.equal(retreat.state.round, 2);
assert.match(retreat.text, /You step out of striking range.*moves into striking range.*misses \(8 vs 11\)/);

const opponentFirst = begin(3, 18, 13);
assert.equal(opponentFirst.npcPoints, 1, 'The opponent starts immediately when they win initiative');
assert.equal(opponentFirst.range, 'near');
assert.match(summary(opponentFirst), /a trainer in a slate vest first/);
const guardBeforeOpponent = advance(opponentFirst, 'guard').state;
const opponentDefends = advance(guardBeforeOpponent, 'wait', 15).state;
assert.equal(opponentDefends.npcGuard, true, 'The opponent guards its lead');
assert.match(summary(opponentDefends), /Guarding: a trainer in a slate vest/);
assert.equal(opponentDefends.npcPoints, 2);
assert.equal(opponentDefends.round, 2);
const guardedStrike = advance(opponentDefends, 'attack', 13);
assert.match(guardedStrike.text, /You miss \(13 vs 15\)/);
const loss = advance(guardedStrike.state, 'wait', 20);
assert.equal(loss.state.status, 'lost');
assert.match(loss.text, /You lose the bout/);

const persisted = JSON.parse(JSON.stringify(advance(opening, 'guard').state));
const withdrawn = advance(persisted, 'withdraw');
assert.equal(withdrawn.state.status, 'withdrawn');
assert.equal(withdrawn.state.ap, 0);
assert.match(summary(withdrawn.state), /You withdrew from the bout/);
assert.deepEqual(options(withdrawn.state), []);

let exhausted = begin(9, 9);
for (let round = 1; round <= 8; round++) {
    exhausted = advance(exhausted, 'wait', 1, 1).state;
}
assert.equal(exhausted.status, 'won', 'Player wins tied initiative and its unresolved score tiebreak');
assert.equal(exhausted.round, 8);
assert.equal(exhausted.playerPoints, 0);
assert.equal(exhausted.npcPoints, 0);

assert.equal(start(null, dice()).ok, false);
assert.equal(start(partner, dice(0, 17)).ok, false);
assert.equal(act(closed, 'attack', dice(20, 21)).ok, false, 'A later invalid roll cannot leave a partially applied action');
assert.equal(closed.playerPoints, 0);
assert.equal(closed.ap, 1);
assert.deepEqual(options({ ...closed, npcPoints: -1 }), []);
assert.equal(summary({ ...closed, round: 0 }), '');

console.log('PASS encounter initiative, AP, range, guard, NPC tactics, victory, loss, withdrawal, save/reload and atomic action failure');
