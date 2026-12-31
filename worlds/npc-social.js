/* Private social lives live on the timeline, alongside needs and routines.
 * Pair scores are shared. An opinion, a debt and a recollection have a POV.
 * No generated text can create a meeting, a promise or an inventory event. */
(function (root) {
'use strict';

const key = (a, b) => [a,b].sort().join('|');
const clamp = n => Math.min(100, Math.max(-100, Number(n) || 0));
const list = a => Array.isArray(a) ? a : [];
const clean = value => String(value || '').replace(/\s+/gu, ' ').trim().slice(0, 140);
const bond = (s, a, b) => s.npcRelationships?.[key(a,b)];
const enabled = w => w?.socialRules?.enabled === true
    && w.gameRules?.modules?.livingWorld !== false && w.gameRules?.modules?.relationships !== false;
const history = (state, other) => list(state?.socialLife?.ties).find(t => t?.id === other);
const trust = (s, a, b) => clamp((Number(bond(s,a,b)?.score) || 0)
    + (Number(history(s.entityStates[a],b)?.opinion) || 0));

function available(w, s, npc) {
    const state = s.entityStates?.[npc.id];
    return npc.type === 'npc' && (!npc.sessionOrigin || npc.sessionOrigin === s.id)
        && !(s.originId && npc.playerOriginIds?.includes(s.originId))
        && (!npc.playable || root.HordeNpcPersonality?.config(w,npc)?.playable)
        && !!state?.location && !state.journey && !state.followingPlayer
        && npc.id !== s.playerId && npc.id !== s.playerEntityId
        && !(s.encounter?.status === 'active' && s.encounter.npcId === npc.id)
        && (state.goalAutonomy ?? npc.goalAutonomy) !== 'paused'
        && !(state.pinnedUntilTurn > (s.turnCount || 1))
        && [state, npc].every(x => !x.asleep && !x.hidden && !x.secret && x.visible !== false
            && x.reachable !== false && !['dead','gone','sleeping','asleep','unconscious','departed'].includes(x.status))
        && (!root.HordeWorldPerception || root.HordeWorldPerception.canSeeHere(w,s,npc,state.location));
}

function life(state) {
    const data = state.socialLife;
    if (data && Array.isArray(data.memories) && Array.isArray(data.ties)) return data;
    return state.socialLife = { memories: [], ties: [] };
}
function remember(state, memory, important) {
    const data = life(state);
    if (data.memories.some(row => row?.id === memory.id)) return;
    data.memories.push({ ...memory, important });
    // Leave room for both defining events and everyday conversation.
    while (data.memories.length > 24) {
        const older = data.memories.slice(0,-8);
        let forget = older.findIndex(row => !row?.important);
        if (forget < 0) forget = older.findIndex(row => !row.itemId && row.kind !== 'missed');
        data.memories.splice(Math.max(0,forget),1);
    }
}
function updateTie(state, id, minute, opinion, owes = 0) {
    const data = life(state);
    const prior = history(state, id);
    const tie = { id, minute, opinion: clamp((prior?.opinion || 0) + opinion),
        owes: Math.max(0, Math.min(3, (prior?.owes || 0) + owes)) };
    data.ties = data.ties.filter(t => t?.id && t.id !== id);
    if (data.ties.length >= 16) {
        const free = data.ties.findIndex(t => !t.owes);
        data.ties.splice(Math.max(0,free),1);
    }
    data.ties.push(tie);
}
function changeBond(s, a, b, delta) {
    s.npcRelationships ||= {};
    const row = s.npcRelationships[key(a,b)] ||= { label: 'acquaintances', reason: '', score: 0, autoManaged: true };
    row.score = clamp((Number(row.score) || 0) + delta);
    row.lastChangedTurn = s.turnCount || 1;
    if (row.autoManaged) row.label = row.score < -15 ? 'strained' : row.score > 15 ? 'friendly' : 'acquaintances';
}
function allowedToShare(s, a, b) {
    return trust(s,a,b) > -25 || history(s.entityStates[a],b)?.owes > 0;
}

// Record only what participants actually said or did together. Goals and
// private judgments never become another person's memory or a public event.
function exchange(w, s, minute, a, b, kind, effect, playerPresent, detail = {}) {
    const location = s.entityStates[a].location;
    const id = 'social_' + minute + '_' + a + '_' + b;
    const shared = { id, minute, location, kind, ...detail };
    for (const [self, other, role] of [[a,b,'actor'],[b,a,'peer']]) {
        const state = s.entityStates[self];
        const personal = { ...shared, other, role };
        delete personal[role === 'actor' ? 'peerPurpose' : 'actorPurpose'];
        remember(state,personal,kind !== 'invited');
        const change = effect[role];
        updateTie(state,other,minute,change[0],change[1]);
        life(state).next = minute + 90;
        if (change[0] && root.HordeNpcPersonality && (state.personalityState || w.settings?.npcPersonality?.enabled)) {
            const npc = w.entities.find(n => n.id === self);
            if (npc) root.HordeNpcPersonality.emotionDelta(w,s,npc,
                change[0] > 0 ? 'gratitude' : 'frustration', Math.abs(change[0]), { committed:true, id }, minute);
        }
    }
    changeBond(s,a,b,effect.score);
    if (playerPresent && location === s.playerLocation && !s.playerState?.blind && !s.playerState?.asleep
        && !['sleeping','asleep','unconscious'].includes(s.playerState?.status)) {
        s.turnEvents ||= [];
        s.turnEvents.push({ id, action_id: 'npc_goal_' + id, committed: true, turn: s.turnCount || 1,
            status: 'completed', type: 'social', actor_id: a, target_id: b, action: kind,
            location_id: location, item: detail.itemId, witnessed_by: ['player'],
            world_time: { absolute_minute: minute } });
        s.turnEvents = s.turnEvents.slice(-1200);
    }
}

function disputes(w) {
    return list(w.socialRules?.disputes).slice(0,16).filter(d => d?.room && d.itemId
        && list(d.bids).length === 2 && d.bids.every(x => x?.stand && x.id && x.purpose)
        && d.bids[0].id !== d.bids[1].id);
}
function strain(state) {
    return Math.max(...['sustenance','rest','safety','comfort'].map(n => clamp(state.needs?.[n])),0);
}
function urgency(s, bid, other) {
    const state = s.entityStates[bid.id];
    const due = state.goalDeadlineTurn && state.goalDeadlineTurn <= (s.turnCount || 1) + 2;
    return clamp(bid.drive) + (due ? 15 : 0) - strain(state) / 4
        - Math.max(0,trust(s,bid.id,other)) / 6 - (history(state,other)?.owes || 0) * 24;
}
// A third person can see a quarrel and choose to check on a friend.
// Their evidence stops at the disagreement, before any possible transfer.
function witnesses(s,minute,here,used,a,b,item,location) {
    for (const [id,npc] of here) {
        const state = s.entityStates[id];
        if (id === a || id === b || state.location !== location) continue;
        remember(state,{ id: 'saw_' + minute + '_' + item.id, minute, location, kind: 'saw_dispute',
            itemId: item.id, item: item.name, participants: [a,b] },true);
        const data = life(state);
        if (used.has(id) || data.plan || data.next > minute || strain(state) >= 80
            || npc.goalActionSteps?.length && !['completed','failed','abandoned'].includes(state.goalStatus)
            || trust(s,id,b) < 15 || trust(s,id,b) <= trust(s,id,a)) continue;
        data.plan = { type: 'check_in', other: b, purpose: 'offer a friend time to talk',
            room: location, created: minute, due: minute + 10 };
        used.add(id);
    }
}
function contest(w,s,minute,here,used,playerPresent) {
    const choices = disputes(w).filter(d => d.bids.every(bid => here.has(bid.id)
        && s.entityStates[bid.id].location === d.room));
    if (!choices.length) return;
    const ledger = root.HordeRpgSimulation?.ledger(w,s);
    for (const d of choices) {
        const item = ledger?.items.get(d.itemId);
        if (!item?.reachable || item.quantity !== 1 || item.locationId !== d.room
            || ledger.issues.some(x => x.id === d.itemId)
            || d.bids.some(({id,stand}) => used.has(id) || life(s.entityStates[id]).plan
                || list(life(s.entityStates[id]).settled).includes(d.itemId)
                || !ledger.accessible(stand,d.room))) continue;
        // Both want the same thing. The more committed actor presses a
        // claim. The other can concede, call in a favor, or contest it.
        const [first,second] = d.bids;
        const [winner,other] = urgency(s,first,second.id) >= urgency(s,second,first.id)
            ? [first,second] : [second,first];
        const a = winner.id, b = other.id;
        const repay = history(s.entityStates[b],a)?.owes > 0;
        const yieldClaim = repay || trust(s,b,a) >= 15 || strain(s.entityStates[b]) >= 80;
        const kind = repay ? 'repaid' : yieldClaim ? 'conceded' : 'contested';
        const details = { itemId: d.itemId, item: item.name, actorPurpose: clean(winner.purpose),
            peerPurpose: clean(other.purpose) };
        exchange(w, s, minute, a, b, kind, repay ? { score: 4, actor: [6], peer: [1,-1] }
            : yieldClaim ? { score: 3, actor: [5,1], peer: [1] }
                : { score: -4, actor: [-1], peer: [-7] }, playerPresent, details);
        if (!yieldClaim) witnesses(s,minute,here,used,a,b,item,d.room);
        for (const bid of d.bids) {
            const data = life(s.entityStates[bid.id]);
            data.settled = [...list(data.settled),d.itemId].slice(-16);
            data.plan = { type: bid === winner ? 'collect' : yieldClaim ? 'ask_later' : 'seek_ally',
                other: bid === winner ? b : a, itemId: d.itemId, purpose: clean(bid.purpose),
                created: minute, due: minute + (bid === winner ? 30 : 120), room: d.room };
            if (!yieldClaim && bid === other) data.next = minute + 4;
            used.add(bid.id);
        }
    }
}

// Rebuild the proposed transfer from current definitions and real custody.
// The only executor is the same linked reducer that handles player actions.
function action(w,s,npc,minute) {
    const data = s.entityStates[npc.id]?.socialLife, plan = data?.plan;
    if (!['collect','deliver'].includes(plan?.type) || minute <= plan.created) return null;
    const d = disputes(w).find(x => x.itemId === plan.itemId && x.room === plan.room);
    const bid = d?.bids.find(row => row.id === npc.id);
    const physical = root.HordeRpgSimulation?.ledger(w,s);
    const item = physical?.items.get(plan.itemId);
    const collect = plan.type === 'collect';
    if (!bid || !item || item.quantity !== 1 || minute > plan.due || s.entityStates[npc.id].location !== d.room
        || !physical.accessible(bid.stand, d.room) || physical.issues.some(x => x.id === plan.itemId)
        || !(collect ? item.reachable && item.locationId === d.room : item.ownerId === npc.id)) {
        failed(s,npc.id,minute,'unavailable');
        return null;
    }
    if (!available(w,s,npc)) return null;
    const shelf = w.entities.find(e => e.id === bid.stand && e.properties?.supportsItems);
    if (!shelf) {
        failed(s,npc.id,minute,'unavailable');
        return null;
    }
    const move = collect ? { from_id: d.room, to_id: npc.id } :
        { from_id: npc.id, to_id: d.room, anchor_id: bid.stand, relation: 'on' };
    return { label: collect ? 'picked up the ' + item.name + '.' : 'put the ' + item.name + ' on the ' + shelf.name + '.',
        source: 'social', effect: { type: 'item_transfer', payload: { actor_id: npc.id, item_id: item.id, ...move } } };
}
function failed(s,id,minute,reason) {
    const data = life(s.entityStates[id]);
    data.lastFailure = { minute, reason, itemId: data.plan.itemId };
    data.next = minute + 1;
    data.plan = { ...data.plan, type: 'seek_ally', created: minute, due: minute + 30 };
}
function committed(w,s,id,minute,event) {
    const state = s.entityStates[id], data = life(state), plan = data.plan;
    const item = root.HordeRpgSimulation.ledger(w,s).items.get(plan.itemId);
    const bid = disputes(w).find(x => x.itemId === plan.itemId)?.bids.find(b => b.id === id);
    const collecting = plan.type === 'collect';
    if (!event?.id || !(collecting ? item?.ownerId === id : item?.anchorId === bid?.stand && item?.locationId === plan.room))
        return failed(s,id,minute,'unconfirmed');
    remember(state, { id: event.id, minute, location: plan.room, kind: collecting ? 'collected' : 'delivered',
        item: item.name, itemId: item.id, purpose: plan.purpose,
        ...(collecting ? {} : { stand: w.entities.find(row => row.id === bid.stand).name }) }, true);
    if (collecting) data.plan = { ...plan, type: 'deliver', created: minute };
    else delete data.plan;
    data.next = minute + 30;
}

// Pick a contact by remembered trust, not an oracle of where people are.
// A visit uses one checked edge at a time. Missing the person is possible.
function visit(w,s,npc,minute,path) {
    const state = s.entityStates[npc.id], data = state.socialLife, plan = data?.plan;
    if (plan?.type !== 'seek_ally' || plan.tried || minute < data.next
        || minute > plan.due || !available(w,s,npc) || strain(state) >= 80) return null;
    if (!data.visit) {
        // People can learn meeting places even with no authored contacts.
        // A rebuff can send someone back to an old friend for help. Look
        // only at their last successful meeting, never the friend's position.
        const known = new Map();
        for (const m of list(data.memories)) {
            if (!m?.other || !m.location || !['returned','helped','repaid','conceded'].includes(m.kind)) continue;
            known.set(m.other, { other: m.other, place: m.location, minute: m.minute });
        }
        for (const c of list(w.socialRules.contacts)) {
            if (c?.actor === npc.id && !known.has(c.other) && plan.itemId) known.set(c.other,c);
        }
        const contacts = [...known.values()].filter(c => c.other !== plan.other && c.other !== npc.id
            && c.other !== s.playerEntityId && c.other !== s.playerId && c.place !== state.location
            && s.entityStates[c.other] && trust(s,npc.id,c.other) > 5);
        contacts.sort((a,b) => trust(s,npc.id,b.other) - trust(s,npc.id,a.other)
            || (b.minute || 0) - (a.minute || 0));
        const target = contacts.find(c => path(state.location,c.place)?.length);
        if (!target) {
            plan.tried = true;
            if (contacts.length) data.lastFailure = { minute, reason: 'no_route', itemId: plan.itemId };
            return null;
        }
        data.visit = { other: target.other, place: target.place, until: plan.due };
    }
    if (state.location === data.visit.place) return null;
    const presentFriend = w.entities.some(n => n.id !== npc.id && n.id !== plan.other && n.type === 'npc'
        && s.entityStates[n.id]?.location === state.location && available(w,s,n) && trust(s,npc.id,n.id) > 15);
    // A chance encounter can pause a visit, but a busy friend must not
    // trap the traveller in this room until the whole plan expires.
    if (presentFriend && !data.visit.pausedAt) {
        data.visit.pausedAt = state.location;
        data.visit.resume = minute + 5;
    }
    if (presentFriend && state.location === data.visit.pausedAt && minute < data.visit.resume) return null;
    const next = path(state.location,data.visit.place)?.[1];
    if (!next) {
        stopVisit(state,minute,'route_closed');
        return null;
    }
    return walking(npc.id,next);
}
function walking(id,to) {
    return { label: 'walked to the next stop.', source: 'social_visit',
        effect: { type: 'actor_move', payload: { actor_id: id, to_location_id: to } } };
}
function stopVisit(state,minute,reason) {
    const data = life(state);
    if (data.plan) data.plan.tried = true;
    if (reason) data.lastFailure = { minute, reason, itemId: data.plan?.itemId };
    delete data.visit;
}
function reached(state,minute) {
    const data = life(state);
    if (!data.visit) return;
    if (data.visit.place === state.location) {
        data.visit.until = minute + 5;
        data.next = minute;
    }
}
function visiting(state,minute) {
    const data = state.socialLife;
    return strain(state) < 80 && (data?.visit?.until >= minute && data.plan?.type === 'seek_ally'
        && minute <= data.plan.due || data?.holdUntil >= minute && data?.plan?.type === 'await_help');
}


// Everyday decisions. A person can invest time helping someone else,
// keep it for a pressing job, decline, or try to repair an earlier refusal.
// An agreement reserves a future work period, never certifies the task itself.
function pressure(state) {
    return Math.max(strain(state), state.goalStatus === 'active' ? 42 : 20,
        state.goalDeadlineTurn && state.goalStatus === 'active' ? 60 : 0,
        clamp(state.needs?.social), clamp(state.personalityState?.emotions?.anxiety?.intensity));
}
function project(npc,state) {
    return clean(state.goal || npc.goal || state.currentActivity || 'get through the next shift');
}
function spendTime(w,s,npc,minute) {
    const state = s.entityStates[npc.id], plan = state?.socialLife?.plan;
    // Taking time to listen costs a free action. A scheduled trip, urgent
    // need or scripted duty still wins. No moving, pinning or teleporting.
    return plan?.type === 'support' && minute > plan.created && minute <= plan.due
        && s.entityStates[plan.other]?.location === state.location && strain(state) < 85
        && s.entityStates[plan.other]?.socialLife?.plan?.other === npc.id && available(w,s,npc);
}

function planConversation(s,a,b,minute,room,purpose) {
    const actor = life(s.entityStates[a]), peer = life(s.entityStates[b]);
    if (actor.visit) actor.holdUntil = minute + 5;
    delete actor.visit;
    delete peer.visit;
    const appointment = { created: minute, due: minute + 20, room };
    actor.plan = { type: 'await_help', other: b, purpose, ...appointment };
    peer.plan = { type: 'support', other: a, purpose: 'make time to listen', ...appointment };
}
function meetings(w,s,minute,here,used,spent,playerPresent) {
    const state = id => s.entityStates[id];
    const entries = [...here.keys()].sort();
    // Resolve promises before considering new partners. A missed appointment
    // is remembered as a no-show, with no claim to know why someone left.
    for (const a of entries) {
        const data = state(a).socialLife, p = data?.plan;
        if (!p || minute <= p.created || used.has(a)) continue;
        const b = p.other;
        if (p.type === 'support') {
            if (minute > p.due || state(b)?.socialLife?.plan?.other !== a) delete data.plan;
            continue;
        }
        if (p.type === 'check_in') {
            const friend = state(b)?.socialLife;
            if (minute > p.due || !here.has(b) || state(b).location !== p.room
                || state(a).location !== p.room || friend?.plan?.type !== 'seek_ally') {
                delete data.plan;
            } else if (!used.has(b) && strain(state(a)) < 80 && trust(s,b,a) > 5) {
                // The other person already decided to seek help. Both still
                // have to make time for this conversation on a later tick.
                const purpose = friend.plan.purpose;
                exchange(w,s,minute,b,a,'offered',{ score: 0, actor: [0], peer: [0] },playerPresent);
                planConversation(s,b,a,minute,p.room,purpose);
                used.add(a);
                used.add(b);
            }
            continue;
        }
        if (p.type !== 'await_help') continue;
        const other = state(b)?.socialLife;
        const together = here.has(b) && state(a).location === state(b).location
            && other?.plan?.type === 'support' && other.plan.other === a;
        if (together && spent.has(b) && minute <= p.due) {
            const returning = history(state(b),a)?.owes > 0;
            exchange(w,s,minute,a,b,returning ? 'returned' : 'helped',
                { score: 4, actor: [6,returning ? 0 : 1], peer: [2,returning ? -1 : 0] },playerPresent);
            for (const id of [a,b]) {
                used.add(id);
                delete state(id).socialLife.plan;
                delete state(id).socialLife.holdUntil;
                if (state(id).needState && root.HordeNpcNeeds)
                    root.HordeNpcNeeds.applyConfirmed(w,s,here.get(id),
                        [{ need: 'social', cause: 'loneliness', delta: -12 }],
                        { committed: true, id: 'support_' + minute + '_' + a + '_' + b });
            }
        } else if (minute > p.due) {
            if (state(a).location === p.room && !p.left) {
                remember(state(a),{ id: 'missed_' + p.created + '_' + a, minute, kind: 'missed',
                    location: p.room, other: b },true);
                updateTie(state(a),b,minute,-8);
                changeBond(s,a,b,-3);
            }
            data.plan = { ...p, type: 'seek_ally', created: minute, due: minute + 60 };
            data.next = minute + 1;
        } else if (state(a).location !== p.room) p.left = true;
    }

    // Prefer known allies and unpaid favors. Let close strangers form
    // relationships too. Sparse bids and a cooldown keep crowds playable.
    const rooms = new Map();
    for (const id of entries) {
        const room = state(id).location;
        if (!rooms.has(room)) rooms.set(room,[]);
        rooms.get(room).push(id);
    }
    const offers = [];
    for (const ids of rooms.values()) {
        if (ids.length < 2) continue;
        const willing = ids.filter(id => {
            const data = state(id).socialLife;
            if (used.has(id) || data?.next > minute) return false;
            return !data?.plan || ['seek_ally','ask_later'].includes(data.plan.type);
        });
        for (const a of willing) {
            const actor = state(a), p = actor.socialLife?.plan;
            let best;
            for (const b of willing) {
                if (a === b || p?.type === 'seek_ally' && p.other === b && minute <= p.due) continue;
                const prior = history(actor,b);
                if (prior?.minute + 180 > minute && !p) continue;
                const credit = (history(state(b),a)?.owes || 0) > 0;
                const sympathy = trust(s,a,b);
                const reconcile = sympathy < 0 && !!prior;
                if (sympathy < -35 && !reconcile && !credit) continue;
                const sought = actor.socialLife?.visit?.other === b;
                const score = (sought ? 65 : 0) + pressure(actor) + sympathy / 2 + (credit ? 50 : 0)
                    + (p ? 55 : 0) + (reconcile ? 20 : 0) + (bond(s,a,b) ? 15 : 0);
                if (!best || score > best.score) best = { a,b,score,credit,reconcile };
            }
            if (best) offers.push(best);
        }
    }
    offers.sort((a,b) => b.score - a.score);
    for (const {a,b,credit,reconcile} of offers) {
        if (used.has(a) || used.has(b)) continue;
        const actor = state(a), peer = state(b);
        const room = actor.location;
        const plan = life(actor).plan;
        const purpose = plan?.purpose || project(here.get(a),actor);
        const cost = pressure(peer) + (peer.socialLife?.plan ? 20 : 0);
        const gratitude = clamp(peer.personalityState?.emotions?.gratitude?.intensity);
        const irritation = clamp(peer.personalityState?.emotions?.frustration?.intensity);
        const accepts = strain(peer) < 85 && (gratitude - irritation) / 4 + trust(s,b,a) + (credit ? 55 : 0)
            + clamp(peer.needs?.social) / 3 + (reconcile ? 18 : 0) >= cost - 36;
        // The listener can turn down a request while pursuing their own plan.
        if (accepts) {
            exchange(w,s,minute,a,b,'invited',{ score: 0, actor: [0], peer: [0] },playerPresent);
            planConversation(s,a,b,minute,room,purpose);
        } else {
            delete actor.socialLife.visit;
            exchange(w,s,minute,a,b,'refused',{ score: -1, actor: [-4], peer: [0] },playerPresent);
            life(actor).plan = { type: 'seek_ally', other: b, purpose, created: minute, due: minute + 180, room };
            life(actor).next = minute + 10;
        }
        used.add(a);
        used.add(b);
    }
}

function tick(w,s,minute,npcs,{ inventory = true, spent = new Set(), playerPresent = true } = {}) {
    if (!enabled(w) || !(minute > (s.lastSocialMinute ?? -1))) return;
    s.lastSocialMinute = minute;
    const here = new Map(npcs.filter(n => available(w,s,n)).map(n => [n.id,n]));
    const used = new Set();
    for (const id of here.keys()) {
        const state = s.entityStates[id], data = state.socialLife;
        if (data?.visit && minute > data.visit.until) stopVisit(state,minute,'missed_connection');
        if (['ask_later','seek_ally'].includes(data?.plan?.type) && minute > data.plan.due)
            delete data.plan;
    }
    if (inventory) contest(w,s,minute,here,used,playerPresent);
    meetings(w,s,minute,here,used,spent,playerPresent);
}
function notes(w,s,id,otherLabel) {
    const data = s.entityStates?.[id]?.socialLife;
    const lines = [];
    if (data?.plan) lines.push('Plan · ' + String(data.plan.type || '').replaceAll('_',' ') + ' · '
        + otherLabel(data.plan.other) + ' · ' + data.plan.purpose);
    for (const t of list(data?.ties).filter(Boolean)) {
        lines.push(otherLabel(t.id) + ' · trust ' + trust(s,id,t.id)
            + ' · favors owed ' + t.owes + ' · ' + (bond(s,id,t.id)?.label || ''));
    }
    if (data?.visit) lines.push('Looking for ' + otherLabel(data.visit.other) + ' at '
        + (w.locations.find(row => row.id === data.visit.place)?.name || 'a familiar place'));
    if (data?.lastFailure) lines.push('Reconsidered · ' + data.lastFailure.reason);
    for (const m of list(data?.memories).filter(Boolean).slice(-8).reverse())
        lines.push('Minute ' + m.minute + ' · ' + describe(m,otherLabel(m.other)));
    return lines;
}
function describe(m, other = 'the other person') {
    const mine = m.role === 'actor';
    const claim = mine ? 'I asked for the ' + m.item + ' to ' + m.actorPurpose + '. '
        : 'I wanted the ' + m.item + ' to ' + m.peerPurpose + '. ';
    switch (m.kind) {
    case 'repaid': return claim + (mine ? other + ' paid back a favor by stepping aside.' : 'I stepped aside to pay back a favor.');
    case 'conceded': return claim + (mine ? other + ' stood aside for me.' : 'I let ' + other + ' go first.');
    case 'contested': return claim + 'I argued with ' + other + ' over who got first use.';
    case 'collected': return 'I picked up the ' + m.item + '.';
    case 'delivered': return 'I put the ' + m.item + ' on the ' + m.stand + '.';
    case 'saw_dispute': return 'I saw two people arguing over the ' + m.item + '.';
    case 'offered': return mine ? other + ' offered to listen.' : 'I offered to hear ' + other + ' out.';
    case 'invited': return mine ? other + ' agreed to help me.' : 'I offered to help ' + other + '.';
    case 'helped': return mine ? other + ' took time to hear me out.' : 'I stopped work to listen to ' + other + '.';
    case 'returned': return mine ? other + ' returned a favor by hearing me out.' : 'I returned a favor by hearing ' + other + ' out.';
    case 'refused': return mine ? other + ' turned me down when I asked for help.' : 'I turned down a request for help from ' + other + '.';
    case 'missed': return 'I waited for help from ' + other + '. It never came.';
    default: return '';
    }
}

// Private notes stay with the director. Only the speaker's personal
// evidence is offered to the dialogue writer, without the partner's agenda.
function publicLabels(view) {
    const labels = new Map(view?.names);
    for (const p of view?.people || []) if (p.name) labels.set(p.id,p.name);
    return labels;
}
function recollection(w,s,npc,input,labels) {
    const data = s.entityStates?.[npc.id]?.socialLife;
    if (!enabled(w) || !data?.memories?.length) return;
    const source = String(input || '');
    const words = (source.match(/["“]([^"“”\n]+)["”]\s*$/u)?.[1] || source).toLowerCase();
    const memories = list(data.memories).filter(Boolean);
    const match = memories.findLast(m => m.item && words.includes(String(m.item).toLowerCase()));
    // Leave navigation, commerce, action requests and the player's own
    // relationship to the appropriate interpreter. A mention is not a memory query.
    const physical = /\b(?:where|holding|placed|put|picked up|carrying|now)\b/iu.test(words);
    if (physical && !/\b(?:why|argue|disagree|trust|favou?r|owes?)\b/iu.test(words)) return;
    if (/\b(?:me|my|mine|we|us|our|i)\b/iu.test(words)) return;
    const relational = /\b(?:trust|favou?r|owes?|friends|rival|count on)\b/iu.test(words);
    const dispute = /\b(?:disagree|argument|arguing|argue|stood aside|back down|between you)\b/iu.test(words);
    const help = /\b(?:helped|refused|help you|you help|working with|heard you out)\b/iu.test(words);
    if (!relational && !dispute && !help && !/\b(?:remember|what happened|did you see|did you witness)\b/iu.test(words)
        && !(match && /\b(?:want|need|why|wanted|needed|use for)\b/iu.test(words))) return;
    // A player can refer to a partner by an introduced name or a public
    // description. Never resolve a guess against the private cast list.
    const cleanWords = ' ' + words.replace(/[^\p{L}\p{N}]+/gu,' ').trim() + ' ';
    const mentioned = [...(labels || [])].filter(([id,name]) => {
        if (!name || id === npc.id) return false;
        const label = name.toLowerCase().replace(/^(?:an?|the) /u,'');
        return label && cleanWords.includes(' ' + label.replace(/[^\p{L}\p{N}]+/gu,' ').trim() + ' ');
    });
    if (mentioned.length > 1) return;
    const peer = mentioned[0]?.[0];
    const observed = memories.findLast(m => m.kind === 'saw_dispute' && (!peer || m.participants?.includes(peer))
        && (!match || m.itemId === match.itemId));
    if (observed && !relational && !help && !/\b(?:why did you|did you want|you need)\b/iu.test(words) && (match || dispute || /\b(?:see|saw|witness|what happened)\b/iu.test(words))) {
        const memoryLine = describe(observed);
        return { facts: [memoryLine], observedOnly: true, subject: observed.item, memoryLine };
    }
    const candidates = memories.filter(m => m.other && (!peer || m.other === peer));
    if (!candidates.length) return;
    if (relational && !peer && !/\b(?:who|anyone|someone|anybody|any|them|they|each other|that person)\b/iu.test(words)) return;
    const mine = /\byou owe\b/iu.test(words);
    const theirs = /\bowes? you\b/iu.test(words);
    const owed = m => mine ? history(s.entityStates[npc.id],m.other)?.owes
        : history(s.entityStates[m.other],npc.id)?.owes;
    const witness = match ? candidates.findLast(m => m.itemId === match.itemId)
        : dispute ? candidates.findLast(m => m.itemId)
        : help ? candidates.findLast(m => ['helped','returned','refused','missed'].includes(m.kind))
        : (mine || theirs ? candidates.findLast(owed) : null) || candidates.at(-1);
    if (!witness) return;
    const selected = match || dispute ? memories.filter(m => m.itemId === witness.itemId)
        : candidates.filter(m => m.other === witness.other);
    const label = id => labels?.get(id) || 'the other person';
    const t = history(s.entityStates[npc.id],witness.other);
    const facts = selected.slice(-4).map(m => describe(m,label(m.other))).filter(Boolean);
    if (!facts.length) return;
    const feeling = trust(s,npc.id,witness.other);
    const claim = !relational && !help && witness?.item && (witness.role === 'actor' ? witness.actorPurpose : witness.peerPurpose);
    const disagreement = witness?.kind === 'contested';
    const priority = witness?.role === 'actor';
    const outcome = disagreement ? 'We argued over first use.' : priority ? 'They let me go first.' : 'I let them go first.';
    return { facts, ...(claim ? { item: witness.item, intention: claim, exchange: outcome,
        memoryLine: 'I wanted the ' + witness.item + ' to ' + claim + '. ' + outcome } : {}),
        ...(t ? { about: label(t.id), stance: feeling < -10 ? 'wary' : feeling > 15 ? 'warm' : 'undecided',
        iOweAFavor: t.owes > 0, theyOweMeAFavor: history(s.entityStates[t.id],npc.id)?.owes > 0 } : {}) };
}
// Keep the original question intact. Anything with a second command or an
// ambiguous / absent addressee goes through the normal intent interpreter.
function question(w,s,input) {
    if (!enabled(w) || !w.actionRules?.unified || !/^I ask /iu.test(input)) return null;
    const target = root.HordeRpgSimulation?.addressee(w,s,input);
    if (!target?.here || !s.entityStates[target.id]?.socialLife?.memories?.length) return null;
    const view = root.HordeWorldPlayerView.scene(w,s);
    const people = view.people.map(p => ({ ...p, visible: true, nameKnown: !!p.knownName }));
    const answer = root.HordeWorldNarration?.addressedQuestion(input,people);
    if (answer?.person.id !== target.id || !answer.words.endsWith('?')) return null;
    if (!recollection(w,s,target,answer.words,publicLabels(view))) return null;
    return { protocol: 'resolved_intent_v1', steps: [{ kind: 'question', source_quote: input.trim(),
        target_ids: [target.id], utterance: answer.words, social_purpose: 'conversation' }] };
}
const api = Object.freeze({ question, enabled, available, allowedToShare, tick, action, committed, failed,
    spendTime, notes, publicLabels, recollection, visit, walking, reached, stopVisit, visiting });
root.HordeNpcSocial = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
