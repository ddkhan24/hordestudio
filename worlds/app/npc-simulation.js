/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
function isNpcPinned(sess, entState) {
    return !!(entState && entState.pinnedUntilTurn && (sess.turnCount || 1) < entState.pinnedUntilTurn);
}

function queueEngineEvent(sess, text) {
    if (!sess || !text) return;
    sess.engineEvents = sess.engineEvents || [];
    if (!sess.engineEvents.includes(text)) sess.engineEvents.push(text);
}

function isValidScheduleTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value ?? ''));
}

function nextFactionAim(sess, faction) {
    const standing = (0, __hordeExtractPorts_.factionStanding)(sess, faction);
    if (standing.contested) return 'secure its contested holdings';
    if (standing.enemies.length) return `gain the upper hand over ${standing.enemies[0].name}`;
    if (standing.allies.length) return `deepen its understanding with ${standing.allies[0].name}`;
    return 'extend its influence';
}

function livingFactionById(sess, id) {
    return (sess.factions || []).find(faction => faction.id === id) || null;
}

function factionRelationScore(faction, otherId) {
    const relation = (faction.relations || []).find(item => item.factionId === otherId);
    return relation ? (Number(relation.score) || 0) : 0;
}

function adjustFactionRelation(sess, a, b, delta) {
    if (!a || !b || a.id === b.id) return 0;
    let moved = 0;
    [[a, b], [b, a]].forEach(([from, to]) => {
        from.relations = Array.isArray(from.relations) ? from.relations : [];
        let relation = from.relations.find(item => item.factionId === to.id);
        if (!relation) {
            relation = { factionId: to.id, score: 0 };
            from.relations.push(relation);
        }
        const before = relation.score;
        relation.score = livingClamp(relation.score + delta, -100, 100);
        if (relation.score !== before) moved++;
    });
    return moved;
}

function factionStanding(sess, faction) {
    const others = (sess.factions || []).filter(item =>
        item.id !== faction.id && !['defeated', 'disbanded'].includes(item.status));
    const allies = others.filter(item => (0, __hordeExtractPorts_.factionRelationScore)(faction, item.id) >= (0, __hordeExtractPorts_.FACTION_ALLY_AT));
    const enemies = others.filter(item => (0, __hordeExtractPorts_.factionRelationScore)(faction, item.id) <= (0, __hordeExtractPorts_.FACTION_HOSTILE_AT));
    const territory = Array.isArray(faction.territory) ? faction.territory : [];
    const contested = enemies.reduce((total, enemy) =>
        total + (enemy.territory || []).filter(id => territory.includes(id)).length, 0);
    // Friends lend weight; enemies obstruct; ground you must hold against someone
    // slows everything down.
    const momentum = (allies.length * 0.04) - (enemies.length * 0.05) - (contested * 0.03);
    return { allies, enemies, contested, momentum };
}

function resolveFactionVictory(world, sess, faction, turn) {
    let changes = 0;
    const locName = id => world.locations.find(item => item.id === id)?.name || id;
    faction.influence = livingClamp(faction.influence + 8, 0, 100);
    (0, __hordeExtractPorts_.addWorldNews)(sess, `${faction.name} achieved its objective: ${faction.goal}.`, {
        id: `news_faction_${faction.id}_${turn}`, factionId: faction.id, type: 'faction'
    });
    changes++;

    const { enemies } = (0, __hordeExtractPorts_.factionStanding)(sess, faction);
    const rival = [...enemies].sort((a, b) => b.influence - a.influence)[0] || null;
    if (rival) {
        // Winning takes something from someone. Prefer ground they were both
        // standing on, otherwise the rival's most prized holding.
        const territory = Array.isArray(faction.territory) ? faction.territory : (faction.territory = []);
        const rivalTerritory = Array.isArray(rival.territory) ? rival.territory : (rival.territory = []);
        const seized = rivalTerritory.find(id => territory.includes(id)) || rivalTerritory[0] || '';
        if (seized) {
            rival.territory = rivalTerritory.filter(id => id !== seized);
            if (!territory.includes(seized)) territory.push(seized);
            const locState = sess.locationStates?.[seized];
            if (locState) locState.controlFactionId = faction.id;
            (0, __hordeExtractPorts_.addWorldNews)(sess, `${faction.name} has taken ${locName(seized)} from ${rival.name}.`, {
                id: `news_faction_seize_${faction.id}_${turn}`, locationId: seized,
                factionId: faction.id, type: 'faction'
            });
            changes++;
        }
        rival.influence = livingClamp(rival.influence - 6, 0, 100);
        if (rival.influence <= 15 && rival.status === 'active') {
            rival.status = 'weakened';
            (0, __hordeExtractPorts_.addWorldNews)(sess, `${rival.name} is visibly weakened.`, {
                id: `news_faction_weak_${rival.id}_${turn}`, factionId: rival.id, type: 'faction'
            });
        }
        changes += (0, __hordeExtractPorts_.adjustFactionRelation)(sess, faction, rival, -15);

        // The loser answers. A consequence the player can later run into.
        if ((sess.scheduledEvents || []).length < 500) {
            const eventId = livingId('event', `${rival.id}_answer_${turn}`);
            if (!sess.scheduledEvents.some(event => event.id === eventId)) {
                sess.scheduledEvents.push({
                    id: eventId,
                    title: `${rival.name} answers ${faction.name}`,
                    description: `Having lost ground to ${faction.name}, ${rival.name} moves to recover it.`,
                    status: 'scheduled',
                    dueTurn: turn + 3 + Math.floor((0, __hordeExtractPorts_.stableWorldRoll)(`${rival.id}|answer|${turn}`) * 6),
                    dueMinute: null, repeatEveryTurns: 0, repeatEveryMinutes: 0,
                    locationId: seized || null,
                    conditionOnTrigger: seized ? 'Contested' : '',
                    conditionDurationTurns: seized ? 12 : 0,
                    factionId: rival.id, influenceChange: 4, lastTriggeredTurn: 0
                });
                changes++;
            }
        }
    }

    // An achieved aim must not leave the faction inert forever. Record it and
    // free the slot so a new goal can be taken up.
    faction.achievements = [...(Array.isArray(faction.achievements) ? faction.achievements : []), faction.goal]
        .filter(Boolean).slice(-10);
    const done = new Set(faction.achievements);
    // An authored continuation first; otherwise the stance its situation implies.
    const pooled = (Array.isArray(faction.goalPool) ? faction.goalPool : [])
        .map(entry => String(typeof entry === 'string' ? entry : entry?.goal || '').trim())
        .find(goal => goal && !done.has(goal));
    faction.goal = (pooled || (0, __hordeExtractPorts_.nextFactionAim)(sess, faction)).slice(0, 240);
    faction.goalProgress = 0;
    return changes;
}

function driftFactionRelations(world, sess, turn) {
    const activePool = (sess.factions || [])
        .filter(faction => !['defeated', 'disbanded'].includes(faction.status));
    const active = typeof (0, __hordeExtractPorts_.rotatingWorldWindow) === 'function'
        ? (0, __hordeExtractPorts_.rotatingWorldWindow)(activePool, (0, __hordeExtractPorts_.FACTION_PAIR_CAP), turn)
        : activePool.slice(0, (0, __hordeExtractPorts_.FACTION_PAIR_CAP));
    let changes = 0;
    for (let i = 0; i < active.length - 1; i++) {
        for (let j = i + 1; j < active.length; j++) {
            const a = active[i];
            const b = active[j];
            if ((0, __hordeExtractPorts_.stableWorldRoll)(`${sess.id}|frel|${a.id}|${b.id}|${turn}`) >= 0.12) continue;
            const before = (0, __hordeExtractPorts_.factionRelationScore)(a, b.id);

            const aTerritory = Array.isArray(a.territory) ? a.territory : [];
            const bTerritory = Array.isArray(b.territory) ? b.territory : [];
            const overlap = bTerritory.filter(id => aTerritory.includes(id)).length;
            // A common enemy is the oldest reason on earth to become friends.
            const sharedEnemies = active.filter(other =>
                other.id !== a.id && other.id !== b.id
                && (0, __hordeExtractPorts_.factionRelationScore)(a, other.id) <= (0, __hordeExtractPorts_.FACTION_HOSTILE_AT)
                && (0, __hordeExtractPorts_.factionRelationScore)(b, other.id) <= (0, __hordeExtractPorts_.FACTION_HOSTILE_AT)).length;

            let delta = 0;
            // Ambient friction takes a shared border as far as real hostility but
            // no further — open war should be caused by something happening (a
            // seizure, a betrayal), not by two powers merely coexisting long
            // enough. Without this floor, every campaign drifts into war on a
            // long enough timeline regardless of events.
            if (overlap > 0 && before > (0, __hordeExtractPorts_.FACTION_AMBIENT_FLOOR)) delta -= 1 + Math.min(2, overlap);
            if (sharedEnemies > 0) delta += 1;
            if (!delta) continue;
            changes += (0, __hordeExtractPorts_.adjustFactionRelation)(sess, a, b, delta);

            const after = (0, __hordeExtractPorts_.factionRelationScore)(a, b.id);
            // Only announce the moments that change the nature of the thing.
            const crossed = (mark) => (before > mark && after <= mark) || (before < mark && after >= mark);
            if (crossed((0, __hordeExtractPorts_.FACTION_WAR_AT))) {
                (0, __hordeExtractPorts_.addWorldNews)(sess, after <= (0, __hordeExtractPorts_.FACTION_WAR_AT)
                    ? `${a.name} and ${b.name} are now openly hostile.`
                    : `${a.name} and ${b.name} have pulled back from open hostility.`, {
                    id: `news_frel_war_${a.id}_${b.id}_${turn}`, factionId: a.id, type: 'faction'
                });
            } else if (crossed((0, __hordeExtractPorts_.FACTION_ALLY_AT))) {
                (0, __hordeExtractPorts_.addWorldNews)(sess, after >= (0, __hordeExtractPorts_.FACTION_ALLY_AT)
                    ? `${a.name} and ${b.name} have found common cause.`
                    : `The understanding between ${a.name} and ${b.name} has cooled.`, {
                    id: `news_frel_ally_${a.id}_${b.id}_${turn}`, factionId: a.id, type: 'faction'
                });
            }
        }
    }
    return changes;
}

function npcSimulationDebug(world, sess, module, minute) {
    if (typeof __hordeExtractPorts_.worldDebugModuleEnabled !== 'function'
        || !(0, __hordeExtractPorts_.worldDebugModuleEnabled)(module)) return null;
    return { detailed: (0, __hordeExtractPorts_.worldDebugModuleEnabled)('details'),
        emit: (type, data) => (0, __hordeExtractPorts_.worldDebugActivity)(world, sess,
            `npc_${module}_${type}`, { module, ...data }, { worldMinute: minute }) };
}

function tickNpcVitals(world, sess, npcs, minute) {
    globalThis.HordeNpcNeeds?.tick(world, sess, npcs, minute,
        npcSimulationDebug(world, sess, 'needs', minute));
    globalThis.HordeNpcHealth?.tick(world, sess, npcs, minute,
        npcSimulationDebug(world, sess, 'health', minute));
    globalThis.HordeNpcPersonality?.tick(world, sess, npcs, minute,
        npcSimulationDebug(world, sess, 'emotions', minute));
    for (const npc of npcs) {
        const state = sess.entityStates?.[npc.id];
        if (!state || !globalThis.HordeNpcPersonality?.eligible(world, sess, npc)) continue;
        for (const event of (sess.turnEvents || []).slice(-120)) {
            const changed = globalThis.HordeNpcPersonality.confirmedExperience(world, sess,
                npc, event, minute);
            if (changed) npcSimulationDebug(world, sess, 'emotions', minute)?.emit('confirmed_event', {
                npcId: npc.id, eventId: event.id, eventType: event.type });
        }
    }
    for (const npc of npcs) globalThis.HordeNpcPersonality?.evaluate(world, sess, npc, minute,
        npcSimulationDebug(world, sess, 'motivation', minute));
}

function runLivingWorldTick(world, sess, options = {}) {
    const modules = (0, __hordeExtractPorts_.normalizeWorldGameRules)(world).modules;
    if (!modules.livingWorld) {
        for (const state of Object.values(sess?.entityStates || {})) {
            if (state?.rpgLife?.rest?.sleep) {
                delete state.asleep;
                delete state.rpgLife.rest;
            }
        }
        return { advanced: false, disabled: true, turn: Math.max(1, parseInt(sess?.turnCount) || 1), events: 0, goals: 0, factions: 0, markets: 0 };
    }
    (0, __hordeExtractPorts_.normalizeLivingWorldState)(world, sess);
    const turn = Math.max(1, parseInt(sess.turnCount) || 1);
    const time = (0, __hordeExtractPorts_.getWorldTimeData)(world, sess);
    const rpg = globalThis.HordeRpgSimulation;
    const social = modules.relationships && globalThis.HordeNpcSocial?.enabled(world) ? globalThis.HordeNpcSocial : null;
    const population = (0, __hordeExtractPorts_.sessionNpcs)(world, sess);
    const routines = new Map();
    if (rpg) for (const npc of population) {
        const plan = rpg.profile(world,npc.id) || rpg.household?.(world,sess,npc);
        if (plan) routines.set(npc.id,plan);
    }
    const residents = population.filter(npc => routines.has(npc.id));
    // Zero also occurs in older saves as an uninitialized sentinel. At
    // midnight it is a real instant only with a prior tick or explicit span.
    const start = Number(sess.lastNpcSimulationMinute) || Number(options.fromMinute
        ?? (sess.lastLivingWorldTick > 0 && sess.lastLivingWorldMinute === 0 ? 0 : time.currentTotalMinutes));
    // Seed every enabled system at the start of the first interval.
    // Initializing on arrival loses the whole first wait for non-residents.
    if (time.currentTotalMinutes > start) for (const npc of population) {
        const state = sess.entityStates?.[npc.id];
        if (!state?.needState) globalThis.HordeNpcNeeds?.ensure?.(world,sess,npc,start);
        if (!state?.healthState) globalThis.HordeNpcHealth?.ensure?.(world,sess,npc,start);
        if (!state?.personalityState) globalThis.HordeNpcPersonality?.ensure?.(world,sess,npc,start);
    }
    const pendingErrands = population.some(npc => sess.entityStates?.[npc.id]?.errand);
    const simulateNeeds = residents.length && time.currentTotalMinutes > start;
    // Advance needs with the actor, before each choice during a long wait.
    if (simulateNeeds) {
        tickNpcVitals(world, sess, population.filter(npc => !routines.has(npc.id)), time.currentTotalMinutes);
    } else tickNpcVitals(world, sess, population, time.currentTotalMinutes);
    // The turn-based simulation advances exactly once per turn. The world clock,
    // however, can jump mid-turn when the DM applies time_skip_minutes (sleep,
    // waiting, long travel). Re-entering after such a jump runs a clock-only
    // catch-up so events scheduled inside the skipped window fire during that
    // turn instead of surfacing one action late.
    const alreadyAdvanced = sess.lastLivingWorldTick >= turn;
    const clockAdvanced = time.currentTotalMinutes > (Number(sess.lastLivingWorldMinute) || 0);
    if ((alreadyAdvanced || options.clockOnly === true) && !clockAdvanced) {
        return {
            advanced: false,
            turn,
            events: sess.livingWorldActivity.events || 0,
            goals: sess.livingWorldActivity.goals || 0,
            factions: sess.livingWorldActivity.factions || 0,
            markets: sess.livingWorldActivity.markets || 0
        };
    }
    const clockCatchUpOnly = alreadyAdvanced || options.clockOnly === true;
    if (!clockCatchUpOnly) sess.lastLivingWorldTick = turn;
    sess.lastLivingWorldMinute = time.currentTotalMinutes;
    let eventCount = 0;
    let goalCount = 0;
    let factionCount = 0;
    let marketCount = 0;
    // Built once: witnessing and rumour both need to know who is standing where.
    let npcIndex = (0, __hordeExtractPorts_.buildNpcLocationIndex)(world, sess);

    if (!clockCatchUpOnly) {
        Object.values(sess.locationStates).forEach(locState => {
            locState.conditions = (locState.conditions || []).filter(condition =>
                condition.expiresTurn == null || condition.expiresTurn > turn);
        });
    }

    sess.scheduledEvents.forEach(event => {
        if (event.status !== 'scheduled') return;
        const turnDue = !clockCatchUpOnly && event.dueTurn != null && turn >= event.dueTurn;
        const minuteDue = event.dueMinute != null && time.currentTotalMinutes >= event.dueMinute;
        if (!turnDue && !minuteDue) return;
        const absence = event.playerAbsentCondition;
        if (absence?.type === 'player_absent_at_meeting_place'
            && sess.playerLocation === absence.returnLocationId
            && Math.max(0, parseInt(sess.playerMovementSerial) || 0) === absence.playerMovementSerial) {
            // The player demonstrably never left the meeting place. This
            // condition cannot become true merely because a long wait crossed
            // the clock deadline. Do not publish a search, create a deadline
            // consequence, or ask the DM to narrate one.
            event.status = 'cancelled';
            event.conditionResolution = 'player_present';
            event.conditionResolvedTurn = turn;
            const place = (0, __hordeExtractPorts_.getLocationRef)(world, absence.returnLocationId)?.name || 'the meeting place';
            (0, __hordeExtractPorts_.queueEngineEvent)(sess, `The player remained at ${place} through ${event.title}; the conditional search promise did not activate.`);
            return;
        }
        event.lastTriggeredTurn = turn;
        eventCount++;
        const location = world.locations.find(item => item.id === event.locationId);
        const where = location ? ` at ${location.name}` : '';
        const newsText = event.reportedWarning
            ? `${event.title}: the warned time has passed; the outcome is unverified.`
            : `${event.title}${where}: ${event.description}`;
        // Anyone standing where it happened knows it happened. A worldwide event
        // (no location) is public by nature and needs no carrier to travel.
        const atPlayer = !event.locationId || event.locationId === sess.playerLocation;
        (0, __hordeExtractPorts_.addWorldNews)(sess, newsText, {
            id: `news_${event.id}_${turn}`, locationId: event.locationId,
            factionId: event.factionId, type: 'event',
            knownBy: event.locationId ? (0, __hordeExtractPorts_.witnessesAt)(npcIndex, sess, event.locationId, '', turn, 1) : [],
            playerWitnessed: atPlayer,
            playerVisible: atPlayer
        });

        if (event.urgent) {
            (0, __hordeExtractPorts_.createWorldConsequence)(world, sess, {
                type: 'deadline',
                title: `Deadline reached: ${event.title}`,
                detail: event.reportedWarning
                    ? 'The warned time passed. The predicted outcome has not been verified.'
                    : atPlayer
                    ? (event.conditionOnTrigger
                        ? `${event.conditionOnTrigger} at ${location?.name || 'this place'}.`
                        : 'The deadline passed. What changed must be shown in the scene.')
                    : 'The deadline passed. The outcome elsewhere is not yet known.',
                locationId: event.locationId || '',
                sourceEventId: `deadline_${event.id}_${turn}`,
                severity: 70,
                escalateAfterTurns: 0,
                decayAfterTurns: 0,
                visibility: 'private'
            });
        }

        if (!event.reportedWarning && event.conditionOnTrigger && event.locationId) {
            const locState = sess.locationStates[event.locationId] || {
                conditions: [], controlFactionId: '', resources: {}
            };
            const conditionId = livingId('condition', `${event.id}_${event.conditionOnTrigger}`);
            const existing = locState.conditions.find(condition => condition.id === conditionId);
            const expiresTurn = event.conditionDurationTurns > 0 ? turn + event.conditionDurationTurns : null;
            if (existing) existing.expiresTurn = expiresTurn;
            else locState.conditions.push({ id: conditionId, label: event.conditionOnTrigger, expiresTurn });
            sess.locationStates[event.locationId] = locState;
        }
        if (event.factionId && event.influenceChange) {
            const faction = sess.factions.find(item => item.id === event.factionId);
            if (faction) faction.influence = livingClamp(faction.influence + event.influenceChange, 0, 100);
        }
        if (!event.locationId || event.locationId === sess.playerLocation) {
            (0, __hordeExtractPorts_.queueEngineEvent)(sess, event.reportedWarning
                ? `${newsText} Check what can actually be observed or learned now; do not invent the warned harm as fact.`
                : `${newsText} Narrate its immediate, observable consequences.`);
        }

        if (event.repeatEveryTurns > 0 || event.repeatEveryMinutes > 0) {
            if (event.repeatEveryTurns > 0) event.dueTurn = turn + event.repeatEveryTurns;
            else event.dueTurn = null;
            event.dueMinute = globalThis.HordeWorldTime.nextOccurrence(
                event.dueMinute, event.repeatEveryMinutes, time.currentTotalMinutes);
        } else {
            event.status = 'triggered';
        }
    });

    const advanceNpcGoals = (simulationMinute, simulationStep, intervalStart) => {
        if (simulateNeeds) tickNpcVitals(world, sess, residents, simulationMinute);
        const npcIndex = (0, __hordeExtractPorts_.buildNpcLocationIndex)(world, sess);
        const spent = new Set();
        const advanceNpc = (npc, view) => {
        const entState = sess.entityStates?.[npc.id];
        if (!entState || !(0, __hordeExtractPorts_.isNpcActive)(entState)) return;
        if (entState.swimPlan || sess.vehicleTrip && entState.location===sess.vehicleTrip.cabinId) return;
        const sleep = entState.rpgLife?.rest;
        if (sleep?.sleep) {
            if (sleep.locationId === entState.location && simulationMinute < sleep.until && routines.has(npc.id)) return;
            delete entState.asleep;
            if (sleep.locationId !== entState.location || !routines.has(npc.id)) delete entState.rpgLife.rest;
        }
        // A planned walk uses the ordinary journey slot. At the threshold
        // the linked movement reducer rechecks locks, fares and access. Until
        // then the traveller may neither interact nor witness either room.
        const trip = entState.journey;
        let arrival = null;
        if (trip) {
            if (trip.source !== 'goal_leg') return;
            if (entState.location != null) {
                delete entState.journey;
                return;
            }
            if (simulationMinute < trip.arrivalMinute) return;
            entState.location = trip.originId;
            delete entState.journey;
            arrival = trip;
        }
        // A companion stays with the party. Accepting a separate errand
        // suspends following until a confirmed handoff at the meeting place.
        if (entState.followingPlayer && !arrival) return;
        if (npc.playable === true && !globalThis.HordeNpcPersonality?.config(world, npc).playable) return;
        const decisionContext = { knowsPlace: (actorId, placeId) =>
            globalThis.HordeWorldLore?.placeAwareness(view, actorId, placeId, sess).known === true };
        const previousGoal = entState.goal;
        const previousDecisionMinute = entState.goalSelection?.turn;
        globalThis.HordeNpcGoalActions?.evaluateObservationReactions(npc, view, sess, turn);
        globalThis.HordeNpcPersonality?.evaluate(world, sess, npc, simulationMinute,
            npcSimulationDebug(world, sess, 'motivation', simulationMinute));
        if (!arrival) globalThis.HordeNpcGoalActions?.selectNpcGoal(npc, view, sess, turn, decisionContext);
        if (entState.goal !== previousGoal || entState.goalSelection?.turn !== previousDecisionMinute)
            (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_selected', {
                module: 'goal', npcId: npc.id, previousGoal: previousGoal || null,
                goal: entState.goal || null, selection: entState.goalSelection || null,
                status: entState.goalStatus || null
            }, { turn, worldMinute: simulationMinute });
        // Scripted jobs retain priority and their completion proof. Free time
        // never advances a scripted index or certifies a different goal.
        const resident = routines.get(npc.id);
        function actRoutine() {
            if ((entState.goalAutonomy ?? npc.goalAutonomy) === 'paused' || entState.followingPlayer
                || entState.asleep || ['departed', 'unconscious', 'sleeping', 'asleep'].includes(entState.status)
                || sess.encounter?.status === 'active' && sess.encounter.npcId === npc.id
                || npc.id === sess.playerEntityId || npc.id === sess.playerId
                || (0, __hordeExtractPorts_.isNpcPinned)(sess, entState)
                || options.deferNpcDepartureIds?.has(npc.id) && entState.location === sess.playerLocation) return;
            if (arrival) {
                // Reconstruct the one pending walk. Never replay an arbitrary
                // saved effect or choose a second action on the arrival tick.
                if (!entState.rpgLife || !arrival.destinationId) return;
                const step = { label: 'finished walking.', effect: { type: 'actor_move',
                    payload: { actor_id: npc.id, to_location_id: arrival.destinationId } } };
                return executeStep(step, 0, false, true);
            }
            const path = (from, to) => (0, __hordeExtractPorts_.findWorldTravelPath)(
                view, from, to, { npcId: npc.id, session: sess });
            const step = rpg.advance(view, sess, npc, simulationMinute, path, modules.inventory !== false, resident);
            return executeStep(step, 0, false, true);
        }
        if (arrival?.socialVisit) {
            if (social && entState.socialLife?.visit && arrival.destinationId && social.available(view, sess, npc))
                return executeStep(social.walking(npc.id,arrival.destinationId), 0, false, true);
            return;
        }
        if (social && !arrival && !entState.errand && entState.socialLife?.plan
            && !(npc.goalActionSteps?.length && !['completed', 'failed', 'abandoned'].includes(entState.goalStatus))
            && !options.deferNpcDepartureIds?.has(npc.id)) {
            const proposal = modules.inventory !== false && social.action(view, sess, npc, simulationMinute);
            if (proposal) return executeStep(proposal, 0, false, true);
            const visit = social.visit(view, sess, npc, simulationMinute, (from, to) =>
                (0, __hordeExtractPorts_.findWorldTravelPath)(view, from, to, { npcId: npc.id, session: sess }));
            if (visit) return executeStep(visit, 0, false, true);
            if (social.spendTime(world, sess, npc, simulationMinute)) {
                spent.add(npc.id);
                return;
            }
            // Waiting for a contact is itself the routine for this minute.
            // Otherwise the resident walks home, then retries the same edge.
            if (social.visiting(entState, simulationMinute)) return;
        }
        if (arrival?.routineStep) return resident ? actRoutine() : undefined;
        if (!arrival && resident && (!entState.goal
            || ['completed', 'abandoned', 'failed'].includes(entState.goalStatus)
            || entState.goalStatus === 'blocked' && entState.goalBlockedReason === 'awaiting_goal_decision')) return actRoutine();
        if (!entState.goal) return;
        if (entState.goalAutonomy === 'paused' && entState.goalStatus === 'active') {
            entState.goalStatus = 'interrupted';
            if (entState.goalActionProgress) {
                entState.goalActionProgress.resumeStatus = entState.goalActionProgress.status;
                entState.goalActionProgress.status = 'interrupted';
            }
            (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_interrupted', {
                npcId: npc.id, goal: entState.goal,
                reason: 'autonomy_paused'
            }, { turn, worldMinute: simulationMinute });
            return;
        }
        if (entState.goalStatus === 'interrupted' && entState.goalAutonomy !== 'paused') {
            entState.goalStatus = 'active';
            if (entState.goalActionProgress?.status === 'interrupted') {
                entState.goalActionProgress.status = entState.goalActionProgress.resumeStatus || 'proposed';
                delete entState.goalActionProgress.resumeStatus;
            }
        }
        if (entState.goalStatus === 'waiting') entState.goalStatus = 'active';
        if (entState.goalStatus === 'blocked' && entState.goalActionProgress?.effect) {
            const pendingStep = { effect: entState.goalActionProgress.effect };
            if (globalThis.HordeNpcGoalActions?.goalStepKey(npc, pendingStep, view, sess)
                !== entState.goalActionProgress.key)
                entState.goalStatus = 'active';
        }
        const goalDefinition = globalThis.HordeNpcGoalActions
            ?.goalDefinition(npc, entState.goal, entState) || {};
        if (entState.errand && entState.goalAutonomy === 'paused') return;
        if (entState.errand && !['completed','failed','abandoned'].includes(entState.goalStatus)) {
            // A request never grants knowledge of remote stock or the player's
            // new position. Replan one edge on each actual arrival.
            if (arrival && arrival.goal !== entState.goal) return;
            const path = (from,to) => __hordeExtractPorts_.findWorldTravelPath(view,from,to,{session:sess,npcId:npc.id});
            const cost = route => Math.max(route.length-1,
                __hordeExtractPorts_.getWorldPathTravelTime(view,route,sess,npc.id));
            const override = Object.hasOwn(sess.npcScheduleOverrides || {},npc.id);
            const schedule = !modules.schedules ? [] : override ? sess.npcScheduleOverrides[npc.id]
                : world.hudConfig?.enableSchedules ? npc.schedule : [];
            const promise = entState.errand;
            const appointments = [];
            const day = Math.floor(intervalStart/1440)+1;
            for (const block of Array.isArray(schedule) ? schedule : []) {
                if (!__hordeExtractPorts_.isValidScheduleTime(block?.time)
                    || !view.locations.some(room => room.id === block.locationId)) continue;
                const [h,m] = block.time.split(':').map(Number);
                for (const d of [day-1,day,day+1]) {
                    const at = (d-1)*1440 + 60*h + m;
                    if (d>0 && __hordeExtractPorts_.isScheduleBlockForWorldDay(world,block,d))
                        appointments.push({at,locationId:block.locationId});
                }
            }
            appointments.sort((a,b)=>a.at-b.at);
            // Duty lasts until the next same-day block. A final block has
            // no end time, so allow another attempt after an hour.
            const duty = appointments.find(a=>a.at===promise.dutyAt && a.locationId===promise.dutyRoom);
            if (!arrival && duty && intervalStart < promise.deferUntil) {
                entState.goalStatus = 'waiting';
                entState.goalWaitStatus = 'appointment_due';
                return;
            }
            const appointment = appointments.find(a=>a.at>=intervalStart
                && !(duty && a.at===promise.deferUntil && a.locationId===duty.locationId));
            delete promise.dutyAt;
            delete promise.dutyRoom;
            delete promise.deferUntil;
            const step = rpg.errandStep(view,sess,npc,simulationMinute,{
                path,cost,appointment:arrival ? null : appointment,
                pinned:__hordeExtractPorts_.isNpcPinned(sess,entState) || options.deferNpcDepartureIds?.has(npc.id),
                travelling:options.travelling && simulationMinute < time.currentTotalMinutes,
                inventory:modules.inventory !== false
            });
            if (!step) {
                entState.goalStatus = 'waiting';
                if (entState.goalWaitStatus === 'appointment_due' && appointment) {
                    const next = appointments.find(a=>a.at>appointment.at);
                    promise.dutyAt = appointment.at;
                    promise.deferUntil = next && Math.floor(next.at/1440) === Math.floor(appointment.at/1440)
                        ? next.at : appointment.at + 60;
                    promise.dutyRoom = appointment.locationId;
                }
                return;
            }
            entState.goalStatus = 'active';
            return executeStep(step,0,false,false);
        }
        const actionSteps = Array.isArray(goalDefinition.actionSteps)
            ? goalDefinition.actionSteps : [];
        const authoredActions = actionSteps.length > 0;
        const freeStep = !authoredActions && globalThis.HordeNpcGoalActions
            ?.decideNpcGoalStep(npc, view, sess, decisionContext);
        const executableGoal = authoredActions || !!freeStep;
        if (resident && !arrival && !executableGoal) return actRoutine();
        if (entState.goalDerivedFromMotivation && !executableGoal) {
            entState.goalStatus = 'blocked';
            entState.goalBlockedReason = 'awaiting_validated_action';
            return;
        }
        if (entState.location === sess.playerLocation && !executableGoal) return;

        // Goal selection above advances to an unfinished pool entry, retaining
        // each entry's own status and plan snapshot across switches and reloads.
        if (['completed', 'failed', 'abandoned'].includes(entState.goalStatus)) return;
        if (entState.goalStatus !== 'active' || entState.goalAutonomy === 'paused') return;
        if (entState.goalDeadlineTurn && turn > entState.goalDeadlineTurn) {
            entState.goalStatus = 'failed';
            entState.goalResolvedTurn = turn;
            (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_failed', {
                npcId: npc.id, goal: entState.goal,
                reason: 'deadline_expired', deadlineTurn: entState.goalDeadlineTurn
            }, { turn, worldMinute: simulationMinute });
            (0, __hordeExtractPorts_.addWorldNews)(sess, `${npc.name}'s effort to ${entState.goal} failed when time ran out.`, {
                id: `news_goal_failed_${npc.id}_${turn}`, locationId: entState.location, type: 'npc_goal', playerVisible: false
            });
            goalCount++;
            return;
        }
        // A goal with authored actions uses the same linked reducer as a player
        // turn. Progress and rumour follow the committed effect, never the roll.
        if (executableGoal) {
            let index = authoredActions
                ? livingClamp(entState.goalActionIndex || 0, 0, actionSteps.length) : 0;
            while (authoredActions && index < actionSteps.length - 1
                && globalThis.HordeNpcGoalActions?.npcGoalStepSatisfied(npc,
                    actionSteps[index], world, sess)) {
                index++;
                entState.goalActionIndex = index;
                entState.goalProgress = Math.round(100 * index / actionSteps.length);
            }
            return executeStep(authoredActions ? actionSteps[index] : freeStep, index, authoredActions, false);
        }
        function executeStep(step, index, authoredActions, routine) {
            if (!step) return;
            if (!routine && arrival && (arrival.goal !== entState.goal || arrival.destinationId !== step.effect?.payload?.to_location_id)) return;
            (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_step_planned', {
                npcId: npc.id, goal: entState.goal, stepIndex: index,
                step: { label: step.label || null, effect: step.effect || null,
                    source: step.source || (authoredActions ? 'authored' : null),
                    reason: step.reason || null },
                completionCondition: entState.goalCompletion || npc.goalCompletion || null
            }, { turn, worldMinute: simulationMinute });
            if (step.effect?.type === 'actor_move'
                && ((0, __hordeExtractPorts_.isNpcPinned)(sess, entState)
                    || options.deferNpcDepartureIds?.has(npc.id)
                        && entState.location === sess.playerLocation)) {
                (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_step_deferred', {
                    npcId: npc.id, goal: entState.goal, stepIndex: index,
                    reason: (0, __hordeExtractPorts_.isNpcPinned)(sess, entState)
                        ? 'npc_pinned' : 'addressed_by_player'
                }, { turn, worldMinute: simulationMinute });
                return;
            }
            const inspection = routine ? { ok: true } : globalThis.HordeNpcGoalActions?.inspectNpcGoalStep(
                npc, step, view, sess, simulationStep, decisionContext);
            if (!inspection?.ok) {
                if (inspection?.reason === 'stale_goal_proposal') {
                    entState.goalActionProposal = null;
                    entState.goalBlockedReason = 'awaiting_goal_decision';
                }
                if (inspection?.reason === 'unchanged_blockage')
                    entState.goalStatus = 'blocked';
                (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_step_blocked', {
                    npcId: npc.id, goal: entState.goal, stepIndex: index,
                    reason: inspection?.reason || 'inspection_unavailable',
                    step: step.effect || null
                }, { turn, worldMinute: simulationMinute });
                return;
            }
            if (!routine) entState.goalActionProgress = {
                ...entState.goalActionProgress, npcId: npc.id, goal: entState.goal,
                index, effect: step.effect, actorId: npc.id,
                targetId: step.targetId || step.effect?.payload?.target_id
                    || step.effect?.payload?.item_id
                    || step.effect?.payload?.to_location_id || '',
                status: 'executable', key: inspection.key
            };
            const originLocation = entState.location;
            const startMinute = arrival?.departureMinute ?? intervalStart;
            if (step.effect?.type === 'actor_move' && !arrival) {
                const destinationId = step.effect.payload.to_location_id;
                const route = (0, __hordeExtractPorts_.worldLinkedMovementVerdict)(world, sess,
                    npc.id, originLocation, destinationId, { explore: step.effect.payload.explore }, startMinute);
                if (route.ok && route.travelTime > simulationMinute - startMinute) {
                    entState.journey = { originId: originLocation, destinationId, source: 'goal_leg',
                        ...(step.source === 'social_visit' ? { socialVisit: true }
                            : routine ? { routineStep: true } : { goal: entState.goal }), path: [originLocation, destinationId], progressIndex: 0,
                        legTravelMinutes: [route.travelTime], departureMinute: startMinute,
                        arrivalMinute: startMinute + route.travelTime };
                    entState.lastKnownLocation = originLocation;
                    entState.location = null;
                    if (!routine) entState.goalActionProgress.status = 'travelling';
                    (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_movement_started', {
                        npcId: npc.id, ...entState.journey, goalStepIndex: index
                    }, { turn, worldMinute: startMinute });
                    return;
                }
            }
            const result = globalThis.HordeNpcGoalActions?.executeNpcGoalStep(
                npc, step, world, sess, {
                    simulationMinute,
                    canMove: (candidateWorld, candidateSession, actorId, fromId, toId, moveOptions) =>
                        (0, __hordeExtractPorts_.worldLinkedMovementVerdict)(candidateWorld, candidateSession,
                            actorId, fromId, toId, moveOptions, startMinute),
                    // A location seal blocks passage, not a local door's own
                    // confirmed opening or unlocking transition.
                    canTransition: () => ({ ok: true }),
                    isLegacySealedExit: (candidateWorld, candidateSession, exit) =>
                        (0, __hordeExtractPorts_.worldExitLegacySealed)(candidateSession, exit, candidateWorld)
                });
            if (!result?.ok) {
                if (step.source === 'social_visit')
                    return social.stopVisit(entState, simulationMinute, result?.reason || 'route_closed');
                if (step.source === 'social')
                    return social.failed(sess, npc.id, simulationMinute, result?.reason || 'action_unavailable');
                if (routine) {
                    entState.rpgLife.blocked = result?.reason || 'action_unavailable';
                    return;
                }
                if (result?.reason === 'discovery_not_found' && result.candidate) {
                    Object.assign(world, result.candidate.world);
                    Object.assign(sess, result.candidate.session);
                }
                entState.goalStatus = 'blocked';
                entState.goalBlockedReason = result?.reason || 'goal_action_unavailable';
                globalThis.HordeNpcGoalActions?.recordNpcGoalStep(npc, step, sess,
                    simulationStep, inspection, { ok: false, reason: entState.goalBlockedReason });
                (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_step_blocked', {
                    npcId: npc.id, goal: entState.goal, stepIndex: index,
                    reason: entState.goalBlockedReason, step: step.effect || null
                }, { turn, worldMinute: simulationMinute });
                return;
            }
            Object.assign(world, result.candidate.world);
            Object.assign(sess, result.candidate.session);
            const state = sess.entityStates[npc.id];
            if (step.effect?.type === 'item_consume') {
                const consumed = (world.entities || []).find(item => item.id === step.effect.payload?.item_id);
                const effects = consumed?.properties?.needEffects;
                if (Array.isArray(effects) && effects.length) globalThis.HordeNpcNeeds?.applyConfirmed(
                    world, sess, npc, effects, { committed: true, id: result.event?.id,
                        source: 'item_consume' }, npcSimulationDebug(world, sess, 'needs', simulationMinute));
                const healthEffects = consumed?.properties?.healthEffects;
                if (Array.isArray(healthEffects) && healthEffects.length) globalThis.HordeNpcHealth?.applyConfirmed(
                    world, sess, npc, healthEffects, { committed: true, id: result.event?.id,
                        source: 'item_consume' }, npcSimulationDebug(world, sess, 'health', simulationMinute));
            }
            let completion;
            if (step.source === 'social_visit') {
                social.reached(state,simulationMinute);
            } else if (step.source === 'social') {
                social.committed(world, sess, npc.id, simulationMinute, result.event);
            } else if (routine) {
                state.rpgLife.lastEvent = result.event?.id;
                state.rpgLife.minute = simulationMinute;
                state.rpgLife.blocked = '';
            } else {
                // A confirmed goal effect supersedes a timetable description for
                // this turn; the next schedule sync may resume the authored block.
                if (state.currentActivitySource === 'schedule'
                    && result.events?.length) {
                    state.currentActivity = '';
                    state.currentActivitySource = 'goal';
                    state.currentActivityUntilTurn = turn;
                }
                if (authoredActions) state.goalActionIndex = index + 1;
                else {
                    state.goalActionProposal = null;
                    state.goalLastAction = { goal: state.goal, turn,
                        effect: step.effect, source: step.source, reason: step.reason || '' };
                }
                state.goalProgress = authoredActions
                    ? Math.round(100 * state.goalActionIndex / actionSteps.length)
                    : state.goalProgress || 0;
                state.goalBlockedReason = '';
                delete state.goalWaitStatus;
                globalThis.HordeNpcGoalActions?.recordNpcGoalStep(npc, step, sess,
                    simulationStep, inspection, result);
                completion = globalThis.HordeNpcGoalActions?.goalCompletionProof(
                    npc, step, world, sess, result.event);
                if (state.errand && step.effect.type === 'item_transfer' && step.effect.payload.to_id === npc.id) {
                    state.errand.phase = 'returning';
                    state.goalProgress = 50;
                }
                if (completion) {
                    if (state.errand && completion.condition.type === 'deliver_to_player') {
                        if (state.playerFavor) state.playerFavor.delivered = true;
                        if (state.errand.rejoinParty) state.followingPlayer = true;
                        delete state.errand;
                    }
                    state.goalStatus = 'completed';
                    state.goalProgress = 100;
                    state.goalResolvedTurn = turn;
                    state.goalCompletionProof = completion;
                    state.goalActionProgress.status = 'completed';
                }
            }
            (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_step_executed', {
                npcId: npc.id, goal: state.goal, stepIndex: index,
                effect: step.effect || null, result: 'confirmed',
                eventIds: (result.events || [result.event]).map(event => event?.id).filter(Boolean),
                completionCondition: state.goalCompletion || npc.goalCompletion || null,
                completionProof: completion || null, routine
            }, { turn, worldMinute: simulationMinute });
            sess.turnEvents = Array.isArray(sess.turnEvents) ? sess.turnEvents : [];
            for (const confirmed of result.events || [result.event]) {
                const event = { ...confirmed, turn, location_id: originLocation,
                    ...(confirmed.type === 'inventory' ? { witnessed_by: globalThis.HordeWorldPerception?.localWitnesses(
                        view, sess, { ...confirmed, location_id: originLocation }) || [] } : {}),
                    ...(arrival && confirmed.type === 'movement' ? { departure_minute: arrival.departureMinute } : {}),
                    world_time: { absolute_minute: (0, __hordeExtractPorts_.getWorldTimeData)(world, sess).currentTotalMinutes },
                    world_state_version: sess.worldStateVersion || 0, committed: true };
                sess.turnEvents.push(event);
                (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'confirmed_npc_event', {
                    eventId: event.id || null, event
                }, { turn, worldMinute: simulationMinute });
            }
            sess.turnEvents = sess.turnEvents.slice(-1200);
            for (const confirmed of result.events || [result.event]) {
                if (confirmed?.type !== 'movement' || confirmed.actor_id !== npc.id
                    || confirmed.from_location_id === confirmed.to_location_id) continue;
                if (!arrival) (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_movement_started', {
                    npcId: npc.id, originId: confirmed.from_location_id,
                    destinationId: confirmed.to_location_id,
                    eventId: confirmed.id, actionId: confirmed.action_id,
                    goal: state.goal, goalStepIndex: index,
                    instantaneous: simulationMinute === startMinute
                }, { turn, worldMinute: startMinute });
                (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_movement_completed', {
                    npcId: npc.id, originId: confirmed.from_location_id,
                    destinationId: confirmed.to_location_id,
                    eventId: confirmed.id, actionId: confirmed.action_id,
                    goal: state.goal, goalStepIndex: index
                }, { turn, worldMinute: simulationMinute });
                const from = (0, __hordeExtractPorts_.getLocationRef)(world, confirmed.from_location_id)?.name
                    || confirmed.from_location_id;
                const to = (0, __hordeExtractPorts_.getLocationRef)(world, confirmed.to_location_id)?.name
                    || confirmed.to_location_id;
                if (!arrival && confirmed.from_location_id === sess.playerLocation)
                    (0, __hordeExtractPorts_.queueEngineEvent)(sess, `${npc.name} left ${from} for ${to} during this turn — narrate the departure.`);
                else if (confirmed.to_location_id === sess.playerLocation) {
                    // An arrival pin spans player turns. Applying one during
                    // a minute-by-minute wait freezes the courier in the room
                    // for the rest of the wait. Keep explicit escort/dialogue
                    // pins and the ordinary cadence of legacy campaigns.
                    if (!routine && !state.errand && !world.actionRules?.minutePlans)
                        state.pinnedUntilTurn = Math.max(Number(state.pinnedUntilTurn) || 0,
                            (sess.turnCount || 1) + 2);
                    (0, __hordeExtractPorts_.queueEngineEvent)(sess, `${npc.name} arrived here from ${from} during this turn — narrate the arrival.`);
                }
            }
            for (const confirmed of result.events || [result.event]) {
                const local = { ...confirmed, location_id: originLocation };
                const perception = globalThis.HordeWorldPerception;
                perception?.perceiveConfirmedEvent(world, sess, local);
                // A plan label may explain WHY the actor did something. Only
                // the actor gets that memory. Others see the physical result.
                const fact = String(step.label || '').trim();
                const remember = (id, text, locationId) => (0, __hordeExtractPorts_.addNpcKnowledge)(world, sess, id, {
                    id: 'obs_npc_action_' + confirmed.id + '_' + id,
                    eventId: confirmed.id, text,
                    ...(routine && confirmed.type === 'movement' ? {kind:'routine_movement'} : {}),
                    belief: globalThis.HordeNpcBeliefs?.physical(view, confirmed), sourceType: 'witnessed', evidenceMode: 'direct',
                    confidence: 1, sourceLocationId: locationId, allowedToShare: true,
                    turn, absoluteMinute: simulationMinute });
                if (fact) remember(npc.id, npc.name + ' ' + fact, originLocation);
                if (!perception?.localWitnesses) continue;
                const share = (place, action) => {
                    const witnesses = perception.localWitnesses(view, sess, { ...local, location_id: place });
                    for (const id of witnesses) remember(id, npc.name + ' ' + action, place);
                };
                if (confirmed.type === 'movement') {
                    if (!arrival) share(originLocation, 'left.');
                    share(confirmed.to_location_id, 'arrived.');
                } else {
                    const action = perception.observableAction(view, sess, local);
                    if (action) share(originLocation, action);
                }
            }
            // Keep the authored report available for the existing rumour
            // system. The actor can tell it later. Never give the whole plan
            // label to everyone at either end of a journey.
            if (!routine && step.effect?.type !== 'knowledge_share' && step.label
                && !globalThis.HordeWorldPerception?.matchingRule(world, result.event))
                (0, __hordeExtractPorts_.addWorldNews)(sess, npc.name + ': ' + step.label, {
                    id: 'news_goal_action_' + npc.id + '_' + index + '_' + simulationStep,
                    locationId: originLocation, type: 'npc_goal', knownBy: [npc.id],
                    playerVisible: false, playerWitnessed: false
                });
            goalCount++;
            return;
        }
        // A free goal without a grounded action remains open. Narrative beats
        // cannot certify a physical outcome or complete an agenda.
        if (!authoredActions) {
            entState.goalBlockedReason = 'awaiting_goal_decision';
            entState.goalWaitStatus = 'awaiting_decision';
            (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_step_blocked', {
                npcId: npc.id, goal: entState.goal, reason: 'awaiting_goal_decision'
            }, { turn, worldMinute: simulationMinute });
            return;
        }
        const autonomyRate = { low: 0.28, medium: 0.52, high: 0.78 }[entState.goalAutonomy] || 0.52;
        const difficultyPenalty = (entState.goalDifficulty || 50) / 250;
        const roll = (0, __hordeExtractPorts_.stableWorldRoll)(`${world.id}|${sess.id}|${npc.id}|goal|${turn}`);
        if (roll > Math.max(0.08, autonomyRate - difficultyPenalty)) return;
        const gain = 1 + Math.floor((0, __hordeExtractPorts_.stableWorldRoll)(`${npc.id}|gain|${turn}`) * (entState.goalAutonomy === 'high' ? 5 : 3));
        const previous = entState.goalProgress || 0;
        entState.goalProgress = livingClamp(previous + gain, 0, 100);
        goalCount++;
        (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_progress', {
            npcId: npc.id, goal: entState.goal, previousProgress: previous,
            progress: entState.goalProgress, source: 'legacy_goal_progress',
            completionProof: null
        }, { turn, worldMinute: simulationMinute });

        // Legacy progress has no confirmed effect. Keep authored steps as
        // intentions only; they cannot become witnessed facts or world news.
        if (entState.goalSteps.length > 0) {
            const stepSize = 100 / entState.goalSteps.length;
            entState.goalStepIndex = livingClamp(Math.floor(Math.max(0, entState.goalProgress - 0.001) / stepSize), 0, entState.goalSteps.length - 1);
        }
        const crossedMilestone = Math.floor(previous / 25) < Math.floor(entState.goalProgress / 25);
        const stepLocation = world.locations.find(item => item.id === entState.location);
        const whereabouts = stepLocation ? ` at ${stepLocation.name}` : '';
        const finalIndex = entState.goalSteps.length - 1;
        const completing = entState.goalProgress >= 100;

        const beatWitnesses = (0, __hordeExtractPorts_.witnessesAt)(npcIndex, sess, entState.location, npc.id, turn);
        if (entState.goalSteps.length > 0) {
            entState.goalStepReported = completing ? finalIndex : entState.goalStepIndex;
        }

        if (completing) {
            entState.goalStatus = 'completed';
            entState.goalResolvedTurn = turn;
            (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_goal_completed', {
                npcId: npc.id, goal: entState.goal,
                completionCondition: entState.goalCompletion || npc.goalCompletion || null,
                completionProof: entState.goalCompletionProof || null,
                source: 'legacy_progress_completion'
            }, { turn, worldMinute: simulationMinute });
            (0, __hordeExtractPorts_.addWorldNews)(sess, `${npc.name}${whereabouts} has concluded their pursuit of: ${entState.goal}. No specific action was confirmed.`, {
                id: `news_goal_complete_${npc.id}_${turn}`, locationId: entState.location, type: 'npc_goal', playerVisible: false,
                knownBy: beatWitnesses
            });
        } else if (crossedMilestone && entState.goalSteps.length === 0) {
            // Only agendas with no authored beats fall back to the vague line.
            (0, __hordeExtractPorts_.addWorldNews)(sess, `${npc.name} made significant off-screen progress toward: ${entState.goal}.`, {
                id: `news_goal_${npc.id}_${turn}`, locationId: entState.location, type: 'npc_goal', playerVisible: false,
                knownBy: beatWitnesses
            });
        }
        };
        const npcs = (0, __hordeExtractPorts_.sessionNpcs)(world, sess);
        let index = 0;
        while (index < npcs.length) {
            const { locations, entities } = world;
            const dynamicExits = sess.dynamicExits;
            const view = (0, __hordeExtractPorts_.worldForSession)(world, sess);
            const advanceUnchangedWorld = () => {
                do {
                    advanceNpc(npcs[index++], view);
                    // Linked actions replace the definition and can add an
                    // object or change a route. Refresh before the next actor.
                } while (index < npcs.length && world.locations === locations
                    && world.entities === entities && sess.dynamicExits === dynamicExits);
            };
            if (globalThis.HordeWorldLore?.withIndex)
                globalThis.HordeWorldLore.withIndex(view, advanceUnchangedWorld);
            else advanceUnchangedWorld();
        }
        const conversations = (0, __hordeExtractPorts_.buildNpcLocationIndex)(world, sess);
        let conversationSpeakers = new Map((0, __hordeExtractPorts_.sessionNpcs)(world, sess).map(npc => [npc.id, npc]));
        for (const [place, occupants] of conversations) {
            if (place === sess.playerLocation || occupants.length < 2) continue;
            let delivered = false;
            for (const speakerId of occupants) {
                const speaker = conversationSpeakers.get(speakerId);
                if (!speaker) continue;
                const options = globalThis.HordeNpcGoalActions?.npcGoalOptions(speaker,
                    (0, __hordeExtractPorts_.worldForSession)(world, sess), sess) || [];
                for (const option of options.filter(item => item.effect.type === 'knowledge_share')) {
                    const listener = sess.entityStates?.[option.effect.payload.recipient_id];
                    const source = sess.entityStates?.[speakerId]?.observations?.find(item =>
                        item.id === option.effect.payload.observation_id);
                    if (social) {
                        const peer = conversationSpeakers.get(option.effect.payload.recipient_id);
                        if (!peer || !social.allowedToShare(sess,speakerId,peer.id)
                            || !social.available(world,sess,speaker) || !social.available(world,sess,peer)) continue;
                    }
                    // Keep ordinary foot traffic available for recall and
                    // explicit questions without broadcasting each footstep.
                    if (!source || source.kind === 'routine_movement' || (listener?.observations || []).some(item =>
                        item.originObservationId === (source.originObservationId || source.id)
                        || item.sourceObservationId === source.id || item.id === source.id)) continue;
                    const result = globalThis.HordeNpcGoalActions.executeNpcGoalStep(speaker,
                        option, world, sess, { simulationMinute,
                            canMove: () => ({ ok: false, reason: 'conversation_only' }) });
                    if (!result?.ok) continue;
                    Object.assign(world, result.candidate.world);
                    Object.assign(sess, result.candidate.session);
                    // A committed action replaces definitions; subsequent
                    // conversations must use those new records, not stale ones.
                    conversationSpeakers = new Map((0, __hordeExtractPorts_.sessionNpcs)(world, sess).map(npc => [npc.id, npc]));
                    sess.turnEvents ||= [];
                    for (const confirmed of result.events || [result.event]) {
                        const event = { ...confirmed, turn, location_id: place,
                            committed: true,
                            world_time: { absolute_minute: simulationMinute } };
                        sess.turnEvents.push(event);
                        (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'confirmed_npc_event', {
                            eventId: event.id || null, event
                        }, { turn, worldMinute: simulationMinute });
                    }
                    sess.turnEvents = sess.turnEvents.slice(-1200);
                    const recipientId = option.effect.payload.recipient_id;
                    const deliveredObservation = sess.entityStates?.[recipientId]?.observations?.find(item =>
                        item.deliveryActionId === result.event?.action_id
                        || item.sourceObservationId === source.id && item.sourceNpcId === speakerId);
                    (0, __hordeExtractPorts_.worldDebugActivity)(world, sess, 'npc_dialogue', {
                        speakerId, listenerIds: [recipientId], locationId: place,
                        actionId: result.event?.action_id || null,
                        eventIds: (result.events || [result.event]).map(event => event?.id).filter(Boolean),
                        occurred: true, spokenText: null,
                        spokenTextStatus: 'not_generated_by_autonomous_knowledge_share',
                        transferredInformation: source.text,
                        sourceType: source.sourceType || null,
                        sourceObservationId: source.id,
                        originalObservationId: source.originObservationId || source.id,
                        recipientObservationId: deliveredObservation?.id || null,
                        confidence: deliveredObservation?.confidence ?? null,
                        goal: sess.entityStates?.[speakerId]?.goal || null
                    }, { turn, worldMinute: simulationMinute });
                    (0, __hordeExtractPorts_.addWorldNews)(sess, `${speaker.name} spoke with ${
                        world.entities.find(item => item.id === option.effect.payload.recipient_id)?.name
                        || option.effect.payload.recipient_id}.`, {
                        id: `news_npc_conversation_${speakerId}_${simulationMinute}`,
                        locationId: place, type: 'npc_goal', playerVisible: false,
                        knownBy: [speakerId, option.effect.payload.recipient_id] });
                    delivered = true;
                    break;
                }
                if (delivered) break;
            }
        }
        social?.tick(world, sess, simulationMinute, [...conversationSpeakers.values()],
            { spent, inventory: modules.inventory !== false,
                playerPresent: !options.travelling || simulationMinute === time.currentTotalMinutes });
    };
    // A handoff in a busy district can take several distinct actions during
    // one short wait. Bound the extra work for overnight jumps and keep the
    // established ten-minute cadence in ordinary campaigns.
    const fineSteps = world.actionRules?.minutePlans === true;
    const previousNpcMinute = Number(sess.lastNpcSimulationMinute) || Number(options.fromMinute) || 0;
    const hasNpcMinute = previousNpcMinute > 0 || start === 0;
    const targetNpcMinute = time.currentTotalMinutes;
    if (targetNpcMinute > previousNpcMinute) {
        const savedClock = structuredClone(sess.worldClock);
        const fineUntil = previousNpcMinute + (residents.length || pendingErrands ? 120 : fineSteps ? 10 : social && !sess.lastSocialMinute ? 3 : 0);
        // Keep short waits minute-accurate. Large calendar edits still
        // account for the entire interval, with bounded planning work.
        const coarseStep = Math.max(10, Math.ceil((targetNpcMinute - fineUntil) / 288));
        const nextMinute = minute => Math.min(targetNpcMinute, minute + (minute < fineUntil ? 1 : coarseStep));
        const firstMinute = hasNpcMinute ? nextMinute(previousNpcMinute) : targetNpcMinute;
        let intervalStart = previousNpcMinute || (hasNpcMinute ? 0 : Math.max(0,
            targetNpcMinute - Math.max(0, Number(world.hudConfig?.timeStep ?? 5))));
        try {
            for (let minute = firstMinute; minute <= targetNpcMinute; minute = nextMinute(minute)) {
                sess.worldClock = { absoluteMinutes: minute, turnCount: sess.turnCount,
                    bonusTimeMinutes: sess.bonusTimeMinutes || 0 };
                advanceNpcGoals(minute, minute, intervalStart);
                intervalStart = minute;
                sess.lastNpcSimulationMinute = minute;
                if (minute === targetNpcMinute) break;
            }
        } finally { sess.worldClock = savedClock; }
        // A departure or arrival during this tick changes who can meet or exchange news.
        npcIndex = (0, __hordeExtractPorts_.buildNpcLocationIndex)(world, sess);
    }

    // Relationship drift: people who share a room do not come out of fifty
    // turns together unchanged. Familiarity mostly warms, friction sometimes
    // cools, and standing hostility festers. The DM's authored labels are never
    // overwritten — drift only owns relationships it created (autoManaged).
    // Rooms containing the player are skipped: on-screen bonds are played out,
    // not simulated.
    let relationshipCount = social ? Object.values(sess.npcRelationships || {})
        .filter(row => row.lastChangedTurn === turn).length : 0;
    if (!clockCatchUpOnly && modules.relationships && !social) {
        npcIndex.forEach((npcIds, locationId) => {
            if (npcIds.length < 2 || locationId === sess.playerLocation) return;
            for (let a = 0; a < npcIds.length - 1; a++) {
                for (let b = a + 1; b < npcIds.length; b++) {
                    const key = (0, __hordeExtractPorts_.relationshipKey)(npcIds[a], npcIds[b]);
                    if ((0, __hordeExtractPorts_.stableWorldRoll)(`${sess.id}|drift|${key}|${turn}`) >= 0.1) continue;
                    const rel = sess.npcRelationships[key]
                        || (sess.npcRelationships[key] = {
                            score: 0, label: '', reason: '', lastChangedTurn: 0, autoManaged: true
                        });
                    const previousScore = rel.score || 0;
                    const warm = (0, __hordeExtractPorts_.stableWorldRoll)(`${sess.id}|driftdir|${key}|${turn}`) < 0.75;
                    // Hostile pairs read every gesture badly: their drift inverts.
                    const delta = previousScore <= -15 ? (warm ? -1 : 1) : (warm ? 1 : -1);
                    rel.score = livingClamp(previousScore + delta, -100, 100);
                    rel.lastChangedTurn = turn;
                    relationshipCount++;
                    if (rel.autoManaged) {
                        rel.label = rel.score >= 50 ? 'close' : rel.score >= 20 ? 'friendly'
                            : rel.score <= -50 ? 'bitter enemies' : rel.score <= -20 ? 'strained'
                            : 'acquaintances';
                        if (!rel.reason) {
                            const room = world.locations.find(item => item.id === locationId);
                            rel.reason = `time shared at ${room ? room.name : 'the same place'}`;
                        }
                    }
                    if (Math.floor(previousScore / 25) !== Math.floor(rel.score / 25)) {
                        const nameA = world.entities.find(item => item.id === npcIds[a])?.name || npcIds[a];
                        const nameB = world.entities.find(item => item.id === npcIds[b])?.name || npcIds[b];
                        (0, __hordeExtractPorts_.addWorldNews)(sess, rel.score > previousScore
                            ? `${nameA} and ${nameB} have grown noticeably closer.`
                            : `Relations between ${nameA} and ${nameB} have soured.`, {
                            id: `news_rel_${key}_${turn}`, locationId, type: 'npc_goal', playerVisible: false,
                            knownBy: [npcIds[a], npcIds[b]]
                        });
                    }
                }
            }
        });
    }

    sess.factions.forEach(faction => {
        if (clockCatchUpOnly) return;   // faction drift is per turn, not per clock jump
        if (faction.status !== 'active' || !faction.goal || faction.goalProgress >= 100) return;

        // A faction does not pursue its aims in a vacuum. Allies lend weight,
        // enemies obstruct, and a power stretched across contested ground makes
        // slower progress than one working unopposed.
        const standing = (0, __hordeExtractPorts_.factionStanding)(sess, faction);
        const chance = livingClamp(0.18 + (faction.influence / 250) + standing.momentum, 0.03, 0.9);
        if ((0, __hordeExtractPorts_.stableWorldRoll)(`${world.id}|${sess.id}|${faction.id}|faction|${turn}`) > chance) return;
        const previous = faction.goalProgress;
        faction.goalProgress = livingClamp(previous + 1 + Math.floor((0, __hordeExtractPorts_.stableWorldRoll)(`${faction.id}|gain|${turn}`) * 3), 0, 100);
        factionCount++;

        if (faction.goalProgress >= 100) {
            // Achieving an aim is a CAUSE, not just a headline. It takes ground,
            // shifts the balance of power, and provokes whoever it was aimed at.
            factionCount += (0, __hordeExtractPorts_.resolveFactionVictory)(world, sess, faction, turn);
        }
    });

    // Powers with a shared border and no shared cause drift apart; powers with a
    // common enemy drift together. This is what eventually produces alliances
    // and open hostility without anyone scripting them.
    if (!clockCatchUpOnly && sess.factions.length > 1) {
        factionCount += (0, __hordeExtractPorts_.driftFactionRelations)(world, sess, turn);
    }

    const societyResult = clockCatchUpOnly ? { changed: 0, conflicts: 0 }
        : (0, __hordeExtractPorts_.runSocietySimulationTick)(world, sess, turn);

    if (modules.commerce && !clockCatchUpOnly) {
        Object.entries(sess.economy.markets).forEach(([locationId, market]) => {
            Object.values(market).forEach(stock => {
                if (stock.regenPerTurn > 0 && stock.quantity < stock.maxQuantity) {
                    const previousQuantity = stock.quantity;
                    const regen = stock.regenPerTurn;
                    stock.quantity = livingClamp(stock.quantity + regen, 0, stock.maxQuantity);
                    if (stock.quantity !== previousQuantity) marketCount++;
                }
            });
        });
    }

    // Word travels between characters who share a room. This is the step that
    // eventually carries a remote fact within earshot of the player.
    const rumoursSpread = clockCatchUpOnly ? 0 : (0, __hordeExtractPorts_.spreadWorldKnowledge)(world, npcIndex, sess, turn);
    const consequenceChanges = clockCatchUpOnly ? 0 : (0, __hordeExtractPorts_.advanceWorldConsequences)(world, sess, turn);

    // A catch-up pass only adds events; it must not erase the turn's tallies.
    Object.assign(sess.livingWorldActivity, clockCatchUpOnly ? {
        turn,
        events: (sess.livingWorldActivity.events || 0) + eventCount,
        ...(social ? { relationships: relationshipCount } : {})
    } : {
        turn,
        events: eventCount,
        goals: goalCount,
        factions: factionCount,
        markets: marketCount,
        rumours: rumoursSpread,
        relationships: relationshipCount,
        society: societyResult.changed || 0,
        conflicts: societyResult.conflicts || 0,
        consequences: consequenceChanges
    });
    return {
        advanced: true,
        clockCatchUpOnly,
        turn,
        events: eventCount,
        goals: goalCount,
        factions: factionCount,
        markets: marketCount,
        rumours: rumoursSpread,
        relationships: relationshipCount,
        society: societyResult.changed || 0,
        conflicts: societyResult.conflicts || 0,
        consequences: consequenceChanges
    };
}

function getLivingWorldPrompt(world, sess, presentNPCs = []) {
    const modules = (0, __hordeExtractPorts_.normalizeWorldGameRules)(world).modules;
    if (!modules.livingWorld) return '';
    (0, __hordeExtractPorts_.normalizeLivingWorldState)(world, sess);
    const lines = ['[LIVING WORLD — persistent simulation; DM-only knowledge unless plausibly observed or learned]'];
    const locState = sess.locationStates[sess.playerLocation];
    if (locState) {
        const faction = sess.factions.find(item => item.id === locState.controlFactionId);
        const conditions = (locState.conditions || []).map(item => item.label).join(', ');
        if (faction || conditions) lines.push(`Current location state: ${[faction ? `controlled by ${faction.name}` : '', conditions ? `conditions: ${conditions}` : ''].filter(Boolean).join('; ')}.`);
        const resources = Object.entries(locState.resources || {}).slice(0, 8).map(([key, value]) => `${key} ${value}`).join(', ');
        if (resources) lines.push(`Local resources: ${resources}.`);
    }
    const market = modules.commerce ? sess.economy.markets[sess.playerLocation] : null;
    if (market) {
        const stock = Object.values(market).slice(0, 10).map(item => `${item.item} x${item.quantity} @ ${item.price} ${sess.economy.currency}`).join(', ');
        if (stock) {
            // Name the trader when there is one, so buying happens through a
            // person rather than from thin air.
            const staff = globalThis.HordeRpgSimulation?.counterStaff(world,sess,sess.playerLocation) || [];
            const visitors = staff.length ? globalThis.HordeWorldPlayerView?.scene(world,sess)?.people || [] : [];
            const vendors = staff.map(person=>visitors.find(row=>row.id===person.id)?.name || 'the vendor');
            if (!staff.length && world.locations.find(p=>p.id===sess.playerLocation)?.staffedCounter)
                lines.push('The counter is unattended. No purchases or sales are possible here right now.');
            else
                lines.push(`Local market: ${stock}.${vendors.length ? ` Traded by ${vendors.join(', ')}.` : ''} Record any purchase or sale with the transactions field so the money and goods actually move.`);
        }
    }
    const upcoming = sess.scheduledEvents.filter(event => event.status === 'scheduled')
        .sort((a, b) => (0, __hordeExtractPorts_.worldEventMinutesRemaining)(world, sess, a)
            - (0, __hordeExtractPorts_.worldEventMinutesRemaining)(world, sess, b))
        .slice(0, 6);
    if (upcoming.length) lines.push(`Future events: ${upcoming.map(event =>
        `${event.urgent ? 'PLAYER-KNOWN URGENT: ' : ''}${event.title} [id ${event.id}] (${(0, __hordeExtractPorts_.describeWorldEventDeadline)(world, sess, event)})${event.reportedWarning ? ` — reported claim only: ${event.description}` : ''}${event.playerAbsentCondition?.action === 'search_party' ? ` — CONDITIONAL: search only if the player is absent from ${(0, __hordeExtractPorts_.getLocationRef)(world, event.playerAbsentCondition.returnLocationId)?.name || 'the meeting place'} at the deadline; if they remain there, the promise does not activate. Do not call them missing while they are in the scene.` : ''}`
    ).join('; ')}. Resolve or revise a player-known deadline by updating its existing id; do not silently reset it.`);
    const activeConsequences = (sess.consequences || [])
        .filter(item => item.state !== 'resolved' && item.visibility !== 'hidden').slice(-8);
    if (activeConsequences.length) {
        lines.push(`Active consequences: ${activeConsequences.map(item =>
            `${item.title} [${item.state}, severity ${item.severity}/100]${item.detail && item.detail !== item.title ? ` — ${item.detail}` : ''}`
        ).join(' | ')}. Do not silently erase these; escalate, decay or resolve them only through causally relevant play.`);
    }
    const activeFactions = sess.factions.filter(faction => !['defeated', 'disbanded'].includes(faction.status)).slice(0, 8);
    if (activeFactions.length) {
        // Who stands with whom matters to how scenes play, so state it rather
        // than leaving the DM to guess from a number it never sees.
        const factionLine = faction => {
            const standing = (0, __hordeExtractPorts_.factionStanding)(sess, faction);
            const nameOfFaction = id => sess.factions.find(item => item.id === id)?.name || id;
            const parts = [`${faction.name} [influence ${faction.influence}, reputation ${faction.reputation}]`];
            if (faction.goal) parts.push(`seeks "${faction.goal}" (${faction.goalProgress}%)`);
            if (standing.allies.length) parts.push(`allied with ${standing.allies.map(a => nameOfFaction(a.id)).slice(0, 3).join(', ')}`);
            if (standing.enemies.length) {
                const atWar = standing.enemies.filter(e => (0, __hordeExtractPorts_.factionRelationScore)(faction, e.id) <= (0, __hordeExtractPorts_.FACTION_WAR_AT));
                parts.push(`${atWar.length ? 'openly hostile to' : 'at odds with'} ${(atWar.length ? atWar : standing.enemies).map(e => nameOfFaction(e.id)).slice(0, 3).join(', ')}`);
            }
            if (standing.contested) parts.push(`${standing.contested} contested holding(s)`);
            if (faction.achievements?.length) parts.push(`has already achieved: ${faction.achievements.slice(-2).join('; ')}`);
            return parts.join(' — ');
        };
        lines.push(`Factions: ${activeFactions.map(factionLine).join(' | ')}.`);
        // A faction only reaches the scene through the people in it. Without
        // this the DM knows two powers are at war and still has no idea that
        // the man pouring the drinks is sworn to one of them.
        const affiliated = presentNPCs
            .map(npc => {
                const entity = world.entities.find(item => item.id === npc.id) || npc;
                const faction = entity.factionId && activeFactions.find(item => item.id === entity.factionId);
                return faction ? `${npc.name} of ${faction.name}` : null;
            })
            .filter(Boolean).slice(0, 8);
        if (affiliated.length) {
            lines.push(`Affiliations present: ${affiliated.join('; ')}. They act for their faction's interests, and what they see here can reach it.`);
        }
    }
    const presentIds = new Set(presentNPCs.map(npc => npc.id));
    const relevantRelationships = (modules.relationships && !globalThis.HordeNpcSocial?.enabled(world) ? Object.entries(sess.npcRelationships) : []).filter(([key]) =>
        key.split('|').some(id => presentIds.has(id))).slice(0, 8);
    if (relevantRelationships.length) {
        lines.push(`Relevant NPC relationships: ${relevantRelationships.map(([key, rel]) => {
            const names = key.split('|').map(id => world.entities.find(npc => npc.id === id)?.name || id).join(' ↔ ');
            return `${names}: ${rel.score}${rel.label ? ` (${rel.label})` : ''}${rel.reason ? ` — ${rel.reason}` : ''}`;
        }).join('; ')}.`);
    }
    if (sess.playstyle?.summary) lines.push(`Playstyle adaptation: ${sess.playstyle.summary} Offer compatible opportunities, but keep challenge, surprise, and player freedom.`);
    const explicitPreferences = Object.entries(sess.playstyle?.preferences || {}).slice(0, 10);
    if (explicitPreferences.length) {
        lines.push(`Recorded player preferences: ${explicitPreferences.map(([key, pref]) => `${key}=${pref.value} (confidence ${pref.confidence})`).join('; ')}.`);
    }
    // Information reaching the player is now a mechanic, not an honour system.
    // A development is tellable only through someone in the scene who actually
    // knows it (or because the player was there). Everything else is background
    // the DM may shape the world with, but may not speak aloud.
    const recentNews = sess.worldNews.slice(-16);
    const nameOf = id => world.entities.find(npc => npc.id === id)?.name || id;
    const tellable = [];
    const dark = [];
    recentNews.forEach(item => {
        if (item.visibility === 'public' && item.knownBy === null) {
            tellable.push(item.text + ' (public)');
            return;
        }
        const carriers = (item.knownBy || []).filter(id => presentIds.has(id));
        if (carriers.length) {
            tellable.push(`${item.text} — known here by ${carriers.slice(0, 3).map(nameOf).join(', ')}`);
        } else {
            dark.push(item.text);
        }
    });
    if (tellable.length) {
        lines.push(`Developments reachable in this scene — someone present knows each of these and may reveal it if the conversation earns it (in their own voice, with their own slant; they need not volunteer it): ${tellable.slice(-8).join(' | ')}.`);
    }
    if (dark.length) {
        lines.push('Other developments are unknown here. Never invent offstage reports.');
    }
    return lines.length > 1 ? `\n${lines.join('\n')}` : '';
}
return { isNpcPinned, queueEngineEvent, isValidScheduleTime, nextFactionAim, livingFactionById, factionRelationScore, adjustFactionRelation, factionStanding, resolveFactionVictory, driftFactionRelations, tickNpcVitals, runLivingWorldTick, getLivingWorldPrompt };
}
__hordeExtractRoot_.HordeWorldNpcSimulation = { create };
})(globalThis);
