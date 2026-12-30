/* Optional, nonlethal room encounter. The caller checks consent, presence and
 * timeline ownership, rolls dice, and saves the returned state. */
(function (root) {
'use strict';

const ACTIONS_PER_TURN = 2;
const TARGET_POINTS = 3;
const ROUND_LIMIT = 8;
const actions = {
    advance: 'Close distance',
    retreat: 'Step back',
    guard: 'Guard',
    attack: 'Practice strike',
    wait: 'End turn',
    withdraw: 'Withdraw'
};
const statusLabels = { won: 'You win the bout.', lost: 'You lose the bout.', withdrawn: 'You withdrew from the bout.' };
const isScore = value => Number.isInteger(value) && value >= 0 && value <= TARGET_POINTS;
const isD20 = value => Number.isInteger(value) && value >= 1 && value <= 20;
const failure = message => ({ ok: false, message });

function validState(state) {
    return !!state && state.version === 1 && typeof state.npcId === 'string' && !!state.npcId
        && typeof state.name === 'string' && !!state.name && typeof state.locationId === 'string' && !!state.locationId
        && Number.isInteger(state.round) && state.round >= 1 && state.round <= ROUND_LIMIT
        && Number.isInteger(state.ap) && state.ap >= 0 && state.ap <= ACTIONS_PER_TURN
        && (state.status === 'active' ? state.ap > 0 && state.playerPoints < TARGET_POINTS && state.npcPoints < TARGET_POINTS
            : Object.hasOwn(statusLabels, state.status) && state.ap === 0)
        && ['near', 'far'].includes(state.range)
        && isScore(state.playerPoints) && isScore(state.npcPoints)
        && typeof state.playerGuard === 'boolean' && typeof state.npcGuard === 'boolean'
        && isD20(state.playerInitiative) && isD20(state.npcInitiative);
}

function options(state) {
    if (!validState(state) || state.status !== 'active') return [];
    const verbs = [state.range === 'near' ? 'attack' : 'advance'];
    if (state.range === 'near') verbs.push('retreat');
    if (!state.playerGuard) verbs.push('guard');
    verbs.push('wait', 'withdraw');
    return verbs.map(verb => ({ verb, label: actions[verb] }));
}

function playerFirst(state) {
    return state.playerInitiative >= state.npcInitiative;
}

function opponent(state) {
    return state.name.charAt(0).toUpperCase() + state.name.slice(1);
}

function summary(state) {
    if (!validState(state)) return '';
    const initiative = playerFirst(state) ? 'you first' : state.name + ' first';
    const progress = `Round ${state.round}/${ROUND_LIMIT} · ${state.range === 'near' ? 'In striking range' : 'Out of striking range'} · ${state.playerPoints}–${state.npcPoints} points, first to ${TARGET_POINTS}`;
    const guarded = [state.playerGuard ? 'you' : '', state.npcGuard ? state.name : ''].filter(Boolean);
    const defense = guarded.length ? ` · Guarding: ${guarded.join(' and ')}` : '';
    const turn = state.status === 'active' ? `${state.ap}/${ACTIONS_PER_TURN} AP${defense}`
        : statusLabels[state.status];
    return `${progress} · Initiative ${state.playerInitiative}–${state.npcInitiative} (${initiative}) · ${turn}`;
}

function strike(state, actor, roll, text) {
    const player = actor === 'player';
    const defending = player ? state.npcGuard : state.playerGuard;
    const scored = player ? 'playerPoints' : 'npcPoints';
    const target = defending ? 15 : 11;
    const die = roll(20);
    if (!isD20(die)) return false;
    const didScore = die >= target;
    if (didScore) state[scored]++;
    const result = didScore ? 'score' : 'miss';
    text.push(`${player ? 'You ' + result : opponent(state) + (didScore ? ' scores' : ' misses')} (${die} vs ${target}).`);
    if (state[scored] >= TARGET_POINTS) finish(state, player ? 'won' : 'lost', text);
    return true;
}

function finish(state, status, text) {
    state.status = status;
    state.ap = 0;
    text.push(statusLabels[status]);
}

function npcTurn(state, roll, text) {
    state.npcGuard = false;
    for (let action = 0; action < ACTIONS_PER_TURN && state.status === 'active'; action++) {
        if (state.range === 'far') {
            state.range = 'near';
            text.push(`${opponent(state)} moves into striking range.`);
        } else if (state.npcPoints > state.playerPoints && !state.npcGuard) {
            state.npcGuard = true;
            text.push(`${opponent(state)} raises a guard.`);
        } else if (!strike(state, 'npc', roll, text)) {
            return false;
        }
    }
    return true;
}

function endRound(state, roll, text) {
    const first = playerFirst(state);
    if (first && !npcTurn(state, roll, text)) return false;
    if (state.status !== 'active') return true;
    if (state.round === ROUND_LIMIT) {
        const status = state.playerPoints === state.npcPoints
            ? first ? 'won' : 'lost' : state.playerPoints > state.npcPoints ? 'won' : 'lost';
        text.push(state.playerPoints === state.npcPoints
            ? 'The bout reaches its round limit. Initiative breaks the tie.'
            : 'The bout reaches its round limit. The score decides it.');
        finish(state, status, text);
        return true;
    }
    state.round++;
    text.push(`Round ${state.round}.`);
    if (!first && !npcTurn(state, roll, text)) return false;
    if (state.status === 'active') {
        state.ap = ACTIONS_PER_TURN;
        state.playerGuard = false;
    }
    return true;
}

function start(partner, roll) {
    const { npcId, name, locationId } = partner || {};
    if (typeof npcId !== 'string' || !npcId.trim() || typeof name !== 'string' || !name.trim()
        || typeof locationId !== 'string' || !locationId.trim() || typeof roll !== 'function')
        return failure('Choose a consenting sparring partner in this room.');
    const playerInitiative = roll(20);
    const npcInitiative = roll(20);
    if (!isD20(playerInitiative) || !isD20(npcInitiative)) return failure('Unable to roll initiative.');
    const state = {
        version: 1, npcId, name: name.trim(), locationId, round: 1, ap: ACTIONS_PER_TURN, status: 'active',
        range: 'far', playerPoints: 0, npcPoints: 0, playerGuard: false, npcGuard: false,
        playerInitiative, npcInitiative
    };
    const text = [`You square up with ${state.name} for practice. First to ${TARGET_POINTS} points, or ${ROUND_LIMIT} rounds.`,
        `Initiative ${playerInitiative}–${npcInitiative}. ${playerFirst(state) ? 'You go first.' : opponent(state) + ' goes first.'}`];
    if (!playerFirst(state) && !npcTurn(state, roll, text)) return failure('Unable to roll a strike.');
    return { ok: true, state, text: text.join(' ') };
}

function act(state, verb, roll) {
    if (!validState(state) || state.status !== 'active') return failure('There is no active sparring bout.');
    if (!options(state).some(action => action.verb === verb)) return failure('That sparring action is unavailable.');
    if (typeof roll !== 'function') return failure('Unable to roll a strike.');
    const next = { ...state };
    const text = [];
    if (verb === 'withdraw') {
        finish(next, 'withdrawn', text);
        return { ok: true, state: next, text: text.join(' ') };
    }
    if (verb === 'advance' || verb === 'retreat') {
        next.range = verb === 'advance' ? 'near' : 'far';
        text.push(verb === 'advance' ? 'You move into striking range.' : 'You step out of striking range.');
    } else if (verb === 'guard') {
        next.playerGuard = true;
        text.push('You raise a guard.');
    } else if (verb === 'attack') {
        if (!strike(next, 'player', roll, text)) return failure('Unable to roll a strike.');
    } else {
        text.push('You yield the remaining action points this round.');
    }
    if (next.status === 'active') {
        next.ap = verb === 'wait' ? 0 : next.ap - 1;
        if (!next.ap && !endRound(next, roll, text)) return failure('Unable to roll a strike.');
    }
    return { ok: true, state: next, text: text.join(' ') };
}

const api = { start, act, options, summary };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.HordeWorldEncounters = api;
})(globalThis);
