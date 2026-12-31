/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___) {
function create(__hordeExtractPorts___) {
function applyWorldEntityPatches(world, sess, patches) {
    const applied = [];
    patches.forEach(patch => {
        if (patch.entity_id === 'player') {
            if (patch.outfit) sess.outfit = patch.outfit;
            if (patch.activity) sess.playerActivity = patch.activity;
            if (patch.has_conditions) sess.playerSceneConditions = [...patch.conditions];
            applied.push(patch.entity_id);
            return;
        }
        const entState = sess.entityStates?.[patch.entity_id];
        if (!entState) return;
        if (patch.activity) {
            entState.currentActivity = patch.activity;
            entState.currentActivitySource = 'receipt';
            entState.currentActivityUntilTurn = (sess.turnCount || 1) + 2;
        }
        if (patch.interacting_with?.length || Array.isArray(patch.interacting_with)) {
            entState.interactingWith = [...patch.interacting_with];
        }
        if (patch.outfit) entState.outfit = patch.outfit;
        if (patch.hasFollowingPlayer) {
            entState.followingPlayer = patch.followingPlayer === true;
            if (entState.followingPlayer) {
                entState.pinnedUntilTurn = Math.max(Number(entState.pinnedUntilTurn) || 0,
                    (sess.turnCount || 1) + 6);
            }
        }
        if (patch.has_conditions) entState.conditions = [...patch.conditions];
        applied.push(patch.entity_id);
    });
    return applied;
}

function recordWorldTurnCommit(world, sess, validation, actionResult, source = 'tool_call') {
    if (!Array.isArray(sess.turnEvents)) sess.turnEvents = [];
    if (!Array.isArray(sess.worldTurnReceipts)) sess.worldTurnReceipts = [];
    if (!Array.isArray(sess.playerKnownEvents)) sess.playerKnownEvents = [];
    sess.worldStateVersion = Math.max(0, parseInt(sess.worldStateVersion) || 0) + 1;
    const turn = Math.max(1, parseInt(sess.turnCount) || 1);
    const clock = (0, __hordeExtractPorts___.getWorldTimeData)(world, sess);
    const worldTime = {
        day: clock.days,
        hour: clock.hours24,
        minute: clock.mins,
        absolute_minute: clock.currentTotalMinutes
    };
    const eventLocationId = event => {
        if (event.type === 'movement') return event.to_location_id || event.from_location_id || '';
        if (event.location_id && (0, __hordeExtractPorts___.getLocationRef)(world, event.location_id)) {
            return (0, __hordeExtractPorts___.getLocationRef)(world, event.location_id).id;
        }
        if (event.actor_id === 'player') return String(sess.playerLocation || '');
        return String(sess.entityStates?.[event.actor_id]?.location || sess.playerLocation || '');
    };
    const committedEvents = validation.acceptedEvents.map((event, index) => ({
        ...event,
        id: event.id || `evt_${turn}_${index + 1}`,
        turn,
        location_id: eventLocationId(event),
        world_time: { ...worldTime },
        world_state_version: sess.worldStateVersion,
        committed: true
    }));
    const informationalEvents = validation.informationalEvents.map((event, index) => ({
        ...event,
        id: event.id || `evt_${turn}_info_${index + 1}`,
        turn,
        location_id: eventLocationId(event),
        world_time: { ...worldTime },
        world_state_version: sess.worldStateVersion,
        committed: false
    }));
    // Keep the witness list used by later recall consistent with delivery.
    // Engine room actions have already resolved their audience at action time.
    if (source !== 'engine_room_action' && globalThis.HordeWorldPerception) {
        for (const event of committedEvents) {
            if (!Array.isArray(event.witnessed_by) || ['observation', 'dialogue'].includes(event.type)) continue;
            const local = globalThis.HordeWorldPerception.localWitnesses(world, sess, event);
            event.witnessed_by = event.witnessed_by.filter(id => id === 'player' || id === event.actor_id || local.includes(id));
        }
    }
    sess.turnEvents.push(...committedEvents, ...informationalEvents);
    sess.turnEvents = sess.turnEvents.slice(-1200);
    if (!Array.isArray(sess.playerKnownEvents)) sess.playerKnownEvents = [];
    committedEvents.forEach(event => {
        // The V2 observation was already written by processStructuredActions
        // with its told/believed provenance. Do not re-record it as witnessed.
        if (event.type === 'observation') return;
        const fact = String(event.evidence || '').trim();
        if (!fact) return;
        HordeWorldTurnContext.eventAudience(event).forEach(witnessId => {
            if (witnessId === 'player') {
                if (!sess.playerKnownEvents.includes(event.id)) sess.playerKnownEvents.push(event.id);
                return;
            }
            const entState = sess.entityStates?.[witnessId];
            if (!entState || event.type === 'dialogue') return;
            if (source !== 'engine_room_action' && witnessId !== event.actor_id && !globalThis.HordeWorldPerception) return;
            (0, __hordeExtractPorts___.addNpcKnowledge)(world, sess, witnessId, {
                id: `obs_${event.id}`,
                eventId: event.id,
                text: fact.slice(0, 400),
                belief: globalThis.HordeNpcBeliefs?.physical(world, event),
                ...(source === 'engine_room_action' && event.actor_id === 'player'
                    && ['inventory', 'environment'].includes(event.type) ? {
                        kind: 'physical_' + event.action, channel: 'sight', sourceLocationId: event.location_id
                    } : {}),
                sourceType: 'witnessed',
                evidenceMode: 'direct',
                confidence: 1,
                visibility: 'private',
                turn,
                absoluteMinute: worldTime.absolute_minute
            });
        });
        // Ownership is already durable in inventory and the event ledger. A
        // routine pickup is not an unresolved story consequence that should
        // keep resurfacing in the DM's context. A genuinely consequential find
        // can still carry a separate, explicit discovery/status event.
        if (['condition', 'relationship', 'status', 'discovery'].includes(event.type)) {
            const severity = event.type === 'condition' ? 65 : event.type === 'relationship' ? 45 : 35;
            (0, __hordeExtractPorts___.createWorldConsequence)(world, sess, {
                type: event.type,
                title: fact.slice(0, 160),
                detail: fact,
                sourceEventId: event.id,
                locationId: eventLocationId(event),
                actorIds: [event.actor_id, ...(event.target_ids || [])].filter(Boolean),
                severity,
                escalateAfterTurns: severity >= 50 ? 4 : 0,
                decayAfterTurns: severity < 50 ? 8 : 0,
                evidence: String(event.evidence || ''),
                visibility: event.witnessed_by.includes('player') ? 'public' : 'private'
            });
        }
    });
    sess.playerKnownEvents = sess.playerKnownEvents.slice(-800);

    const resultingFrame = (0, __hordeExtractPorts___.buildWorldSceneFrame)(world, sess);
    const assertedCast = validation.sceneAssertion.present_character_ids
        .map(ref => (0, __hordeExtractPorts___.resolveWorldActorId)(world, sess, ref))
        .filter(id => id && id !== 'player').sort();
    const actualCast = resultingFrame.present_character_ids;
    const castMismatch = assertedCast.length !== actualCast.length
        || assertedCast.some((id, index) => id !== actualCast[index]);
    if (castMismatch) {
        validation.rejectedEvents.push({
            index: -1, type: 'scene', reason: 'present_cast_checksum_mismatch', actor_id: '',
            detail: `asserted [${assertedCast.join(', ')}], actual [${actualCast.join(', ')}]`
        });
    }
    const audit = {
        turn,
        receipt_id: validation.receipt.turn_id,
        source,
        world_state_version: sess.worldStateVersion,
        accepted: committedEvents.length,
        informational: informationalEvents.length,
        rejected: validation.rejectedEvents,
        applied_fields: Object.keys(validation.legacyArgs),
        entity_patches: validation.entityPatches.map(patch => patch.entity_id),
        presence_recoveries: validation.recoveredPresence || [],
        departure_recoveries: validation.recoveredDepartures || [],
        scene: resultingFrame,
        cast_checksum_match: !castMismatch,
        movement: actionResult?.movementResult || null,
        deadline_corrections: validation.deadlineCorrections || [],
        timestamp: Date.now()
    };
    sess.lastTurnAudit = audit;
    sess.worldTurnReceipts.push({
        turn,
        receipt: validation.receipt,
        audit
    });
    sess.worldTurnReceipts = sess.worldTurnReceipts.slice(-120);
    sess.playerKnownEvents = sess.playerKnownEvents.map(id => String(id || '')).filter(Boolean).slice(-800);
    return audit;
}

function attachObservedWorldDeadlineOutcome(world, sess, validation) {
    // A reported warning is a prediction, not proof of its threatened harm.
    // Show an observed action only when the warned speaker is identified and
    // has exactly one reached warning this turn. A later resolution needs a
    // specifically linked, accepted event; free text cannot clear the HUD.
    const updates = (Array.isArray(validation.legacyArgs?.world_events) ? validation.legacyArgs.world_events : [])
        .filter(update => update?.status === 'cancelled');
    const observedNow = (sess.scheduledEvents || []).filter(event => event.reportedWarning
        && event.lastTriggeredTurn === (sess.turnCount || 1)
        && !updates.some(update => String(update.id || '') === event.id))
        .map(event => ({ id: event.id, status: 'observed' }));
    [...updates, ...observedNow].forEach(update => {
            const id = String(update.id || '');
            const warning = (sess.scheduledEvents || []).find(event => event.id === id
                && event.reportedWarning && event.lastTriggeredTurn > 0);
            if (!warning) return;
            const consequence = (sess.consequences || []).find(item => item.type === 'deadline'
                && item.state !== 'resolved' && String(item.sourceEventId || '').startsWith(`deadline_${id}_`));
            if (!consequence) return;
            const speaker = String(warning.reportedWarningSpeaker || '').trim().toLowerCase();
            const speakerMatches = (0, __hordeExtractPorts___.sessionNpcs)(world, sess).filter(npc =>
                String(npc.name || '').trim().toLowerCase() === speaker);
            const speakerId = speakerMatches.length === 1 ? speakerMatches[0].id : '';
            if (warning.lastTriggeredTurn !== (sess.turnCount || 1)) {
                const resolution = String(update.resolution || '').trim().slice(0, 300);
                const evidenceId = String(update.resolution_event_id || '').trim();
                const proof = evidenceId && validation.acceptedEvents.find(event => event.id === evidenceId
                    && event.status === 'completed' && String(event.evidence || '').trim().length >= 12
                    && (!speakerId || event.actor_id === speakerId));
                if (!proof || resolution.length < 12) return;
                const speakerWords = new Set(speaker.match(/[a-z]{5,}/g) || []);
                const contentWords = value => new Set((String(value || '').toLowerCase().match(/[a-z]{5,}/g) || [])
                    .filter(word => !speakerWords.has(word)
                        && !['about', 'after', 'before', 'their', 'there', 'where', 'which', 'would', 'could', 'should'].includes(word)));
                const observedWords = contentWords(proof.evidence);
                if ([...contentWords(resolution)].filter(word => observedWords.has(word)).length < 2) return;
                consequence.state = 'resolved';
                consequence.updatedTurn = sess.turnCount || 1;
                consequence.resolvedTurn = sess.turnCount || 1;
                consequence.detail = `Observed resolution — ${resolution}`;
                consequence.evidence = String(proof.evidence).slice(0, 300);
                consequence.actorIds = proof.actor_id ? [proof.actor_id] : [];
                return;
            }
            if (!speakerId || (sess.scheduledEvents || []).filter(event => event.reportedWarning
                && event.lastTriggeredTurn === warning.lastTriggeredTurn
                && String(event.reportedWarningSpeaker || '').trim().toLowerCase() === speaker).length !== 1) return;
            const actionPattern = /\b(?:dispatch|send|signal|blow|report|warn|order|mobiliz|call|close|block|open|rescu|evacuat|search|march|depart|travel|lead)\w*\b/i;
            const patchedActivity = String(validation.entityPatches.find(patch => patch.entity_id === speakerId
                && patch.activity)?.activity || '').trim();
            const observed = validation.acceptedEvents.find(event =>
                event.status === 'completed' && event.actor_id === speakerId
                && ['activity', 'interaction'].includes(event.type)
                && actionPattern.test(String(event.activity || event.evidence || '')));
            const observedMove = validation.acceptedEvents.find(event => event.type === 'movement'
                && event.status === 'completed' && event.actor_id === speakerId
                && event.from_location_id === sess.playerLocation && event.to_location_id !== sess.playerLocation
                && /\b(?:march|depart|travel|leav|head)\w*\b/i.test(String(event.evidence || '')));
            const destination = observedMove && (0, __hordeExtractPorts___.getLocationRef)(world, observedMove.to_location_id)?.name;
            const activity = (actionPattern.test(patchedActivity) ? patchedActivity
                : String(observed?.activity || observed?.evidence || (destination && `departed for ${destination}`) || '').trim()).slice(0, 160);
            if (!actionPattern.test(activity)) return;
            const actor = speakerMatches[0];
            consequence.detail = `At the deadline, observed ${actor.name}: ${activity}. The wider warned harm is not yet confirmed.`.slice(0, 500);
            consequence.evidence = String(observed?.evidence || observedMove?.evidence || activity).slice(0, 300);
            consequence.actorIds = [speakerId];
        });

}

function commitWorldTurnReceipt(world, sess, rawReceipt, context = {}, source = 'tool_call') {
    const validation = (0, __hordeExtractPorts___.validateWorldTurnReceipt)(world, sess, rawReceipt, context);
    validation.deadlineCorrections = context.engineScene ? [] : (0, __hordeExtractPorts___.reconcileNarratedWorldDeadlines)(world, sess,
        validation.receipt, validation.legacyArgs, context.narrativeText, context.playerInput);
    const hasConditionalCheck = Array.isArray(validation.legacyArgs?.checks) && validation.legacyArgs.checks.length > 0;
    if (hasConditionalCheck) {
        // An unresolved check cannot coexist with already-completed event or
        // entity assertions for its outcome. Preserve attempts as
        // informational, reject completed mutations, and let the selected
        // on_success/on_failure branch own the canonical consequence.
        const independentEvents = context.engineScene ? validation.acceptedEvents.filter(event =>
            ['dialogue','observation'].includes(event.type)) : [];
        validation.acceptedEvents.filter(event => !independentEvents.includes(event)).forEach((event, index) => {
            validation.rejectedEvents.push({
                index,
                type: event.type || 'event',
                reason: 'completed_event_beside_unresolved_check',
                actor_id: event.actor_id || '',
                detail: 'Move the persistent consequence into checks[0].on_success or on_failure.'
            });
        });
        validation.acceptedEvents = independentEvents;
        if (validation.entityPatches.length) {
            validation.rejectedEvents.push({
                index: -1, type: 'entity_update', reason: 'entity_patch_beside_unresolved_check', actor_id: '',
                detail: 'Ending entity changes must be supplied by the resolved outcome.'
            });
            validation.entityPatches = [];
        }
    }
    const previousLocation = sess.playerLocation;
    const actionResult = (0, __hordeExtractPorts___.processStructuredActions)(validation.legacyArgs, world, sess, {
        deferFeedback: context.deferFeedback === true,
        relationshipEvents: validation.acceptedEvents.filter(event => event.type === 'relationship'),
        completedNpcMoves: validation.acceptedEvents.filter(event => event.type === 'movement'
            && event.actor_id !== 'player').map(event => event.actor_id),
        teleportNpcMoves: validation.acceptedEvents.filter(event => event.type === 'movement'
            && event.movement_mode === 'teleport').map(event => event.actor_id)
    });
    (0, __hordeExtractPorts___.applyWorldEntityPatches)(world, sess, validation.entityPatches);
    validation.acceptedEvents.filter(event => event.type === 'observation' && event.place_id && event.actor_id !== 'player')
        .forEach(event => globalThis.HordeWorldLore?.rememberPlace(sess, event.actor_id, event.place_id));
    // Recover an omitted NPC movement only when two independent channels
    // agree: the structured ending checksum names the NPC and the visible
    // prose explicitly places that same named person in the player's scene.
    // Either signal alone remains non-authoritative.
    const assertedCast = new Set((validation.sceneAssertion?.present_character_ids || [])
        .map(ref => (0, __hordeExtractPorts___.resolveWorldActorId)(world, sess, ref)).filter(Boolean));
    const recoverablePresence = !context.engineScene && context.narrativeText
        // A prior-turn pin is older evidence. When this turn's prose and ending
        // checksum independently agree on a new arrival, the newer transaction
        // is allowed to supersede it.
        ? (0, __hordeExtractPorts___.detectNarratedPresence)(world, sess, context.narrativeText, { includePinned: true })
        : [];
    const recoveredPresence = [];
    recoverablePresence.forEach(hit => {
        if (!assertedCast.has(hit.id)) return;
        const entState = sess.entityStates?.[hit.id];
        if (!entState || entState.journey) return;
        const from = (0, __hordeExtractPorts___.getLocationRef)(world, entState.location);
        const to = (0, __hordeExtractPorts___.getLocationRef)(world, sess.playerLocation);
        const sessionWorld = typeof (0, __hordeExtractPorts___.worldForSession) === 'function' ? (0, __hordeExtractPorts___.worldForSession)(world, sess) : world;
        if (!to || (from && from.id !== to.id && !(0, __hordeExtractPorts___.findWorldTravelPath)(sessionWorld, from.id, to.id))) return;
        if (!(0, __hordeExtractPorts___.worldNpcCanMove)(world, sess, hit.id, to.id)) return;
        entState.location = to.id;
        entState.pinnedUntilTurn = (sess.turnCount || 1) + 6;
        recoveredPresence.push(hit.id);
        const witnesses = ['player', ...(0, __hordeExtractPorts___.buildWorldSceneFrame)(world, sess).present_character_ids];
        validation.acceptedEvents.push({
            id: `${validation.receipt.turn_id}_recovered_arrival_${hit.id}`,
            type: 'movement', actor_id: hit.id, status: 'completed',
            from_location_id: from?.id || '', to_location_id: to.id,
            movement_mode: 'voluntary', caused_by_actor_id: null,
            participants: [], witnessed_by: witnesses, evidence: hit.evidence,
            cause: 'Recovered from matching narrative and ending-scene checksum.'
        });
    });
    validation.recoveredPresence = recoveredPresence;

    // Missing movement events must be repaired through the canonical receipt.
    // A cast omission and prose from the same model are not independent proof
    // that an actor departed, nor a reason to set their location to null.
    validation.recoveredDepartures = [];
    if (sess.playerLocation !== previousLocation) (0, __hordeExtractPorts___.rollForScenePopulation)(sess.playerLocation, false);
    if (hasConditionalCheck && actionResult.checkResults.some(result => !result.pending && !result.reason)) {
        const resolvedFrame = (0, __hordeExtractPorts___.buildWorldSceneFrame)(world, sess);
        validation.sceneAssertion = {
            player_location_id: resolvedFrame.player_location_id,
            player_location_changed: resolvedFrame.player_location_id !== previousLocation,
            present_character_ids: resolvedFrame.present_character_ids
        };
    }
    if (source === 'engine_wait_fallback') {
        // Clock catch-up can change the scheduled cast during an explicit
        // player wait. This is an engine-owned receipt, so assert the actual
        // post-wait frame rather than the pre-wait frame used for validation.
        const settledFrame = (0, __hordeExtractPorts___.buildWorldSceneFrame)(world, sess);
        validation.sceneAssertion = {
            player_location_id: settledFrame.player_location_id,
            player_location_changed: settledFrame.player_location_id !== previousLocation,
            present_character_ids: settledFrame.present_character_ids
        };
        validation.receipt.scene = validation.sceneAssertion;
    }
    if (context.engineScene) {
        const frame = (0, __hordeExtractPorts___.buildWorldSceneFrame)(world, sess);
        validation.sceneAssertion = { ...frame,
            player_location_changed: frame.player_location_id !== context.playerStartLocationId };
        validation.receipt.scene = validation.sceneAssertion;
        for (const commitment of context.commitments || []) {
            const event = sess.scheduledEvents.find(item => item.id === commitment.id);
            if (event) {
                event.dueMinute = commitment.dueMinute;
                event.dueTurn = null;
                event.sourceReceiptId = validation.receipt.turn_id;
                if (commitment.reschedule) {
                    event.sceneResolution = '';
                    event.resolutionReceiptId = '';
                }
            }
        }
        for (const resolution of context.resolutions || []) {
            const event = sess.scheduledEvents.find(item => item.id === resolution.id);
            if (!event) continue;
            event.sceneResolution = resolution.response;
            event.resolutionReceiptId = validation.receipt.turn_id;
            for (const consequence of sess.consequences || []) {
                if (consequence.type === 'deadline'
                    && String(consequence.sourceEventId || '').startsWith(`deadline_${event.id}_`)) {
                    consequence.state = 'resolved';
                    consequence.detail = resolution.response;
                    consequence.updatedTurn = sess.turnCount || 1;
                    consequence.resolvedTurn = sess.turnCount || 1;
                }
            }
        }
    } else (0, __hordeExtractPorts___.attachObservedWorldDeadlineOutcome)(world, sess, validation);
    const audit = (0, __hordeExtractPorts___.recordWorldTurnCommit)(world, sess, validation, actionResult, source);
    return { validation, actionResult, audit };
}

function commitEngineWorldNoOp(world, sess, source = 'engine', summary = 'Engine-authored scene frame.') {
    const frame = (0, __hordeExtractPorts___.buildWorldSceneFrame)(world, sess);
    return (0, __hordeExtractPorts___.commitWorldTurnReceipt)(world, sess, {
        summary,
        scene: {
            player_location_id: frame.player_location_id,
            player_location_changed: false,
            present_character_ids: frame.present_character_ids
        },
        events: [],
        entity_updates: Object.entries(frame.activities).map(([entity_id, details]) => ({
            entity_id,
            location_id: frame.player_location_id,
            activity: details.activity || '',
            interacting_with: details.interacting_with || []
        })),
        state_updates: {}
    }, { playerStartLocationId: sess.playerLocation }, source);
}

function commitEngineWorldWait(world, sess, minutes) {
    const elapsed = Math.max(0, Math.min(1440, parseInt(minutes) || 0));
    if (!elapsed) return null;
    const frame = (0, __hordeExtractPorts___.buildWorldSceneFrame)(world, sess);
    const attempt = (0, __hordeExtractPorts___.attemptWorldStateMutation)(world, sess, () => (0, __hordeExtractPorts___.commitWorldTurnReceipt)(world, sess, {
        summary: `Player explicitly waited ${elapsed} minutes; the DM account was unverified.`,
        scene: {
            player_location_id: frame.player_location_id,
            player_location_changed: false,
            present_character_ids: frame.present_character_ids
        },
        events: [{ type: 'time', actor_id: 'player', status: 'completed',
            minutes_elapsed: elapsed, witnessed_by: ['player'],
            evidence: `Player explicitly waited ${elapsed} minutes.` }],
        entity_updates: [], state_updates: {}
    }, { playerStartLocationId: frame.player_location_id, narrativeText: '', deferFeedback: true },
    'engine_wait_fallback'), result => (result?.audit?.rejected || []).length === 0);
    if (!attempt.accepted) return null;
    attempt.commit();
    return attempt.result;
}

function worldCheckStateProjection(sess, world) {
    const keys = ['inventory','equipment','playerStats','playerState','playerLocation',
        'locationStates','unlockedExits','quests','entityStates','factions','economy',
        'playerIdentity','npcRelationships','npcScheduleOverrides','scheduledEvents','bonusTimeMinutes',
        'outfit','removedGarments','legalStanding','playstyle','playerActivity','playerSceneConditions','dynamicExits',
        'worldNews','consequences','threads','revealedSecrets'];
    const projection = Object.fromEntries(keys.map(key => [key, (0, __hordeExtractPorts___.safeJsonClone)(sess[key] ?? null)]));
    projection.locations = Object.fromEntries((world?.locations || []).map(location =>
        [location.id,{name:location.name,exits:(0, __hordeExtractPorts___.safeJsonClone)(location.exits || [])}]));
    projection.introducedActors = Object.fromEntries((world?.entities || [])
        .filter(actor => actor.sessionOrigin === sess.id).map(actor => [actor.id,{name:actor.name}]));
    return projection;
}

function settleWorldCheckStateOutcome(sess, result, before, world) {
    const after = (0, __hordeExtractPorts___.worldCheckStateProjection)(sess, world);
    const changes = [];
    const compare = (prior, next, field) => {
        if (JSON.stringify(prior) === JSON.stringify(next)) return;
        if (isPlainObject(prior) && isPlainObject(next)) {
            for (const key of new Set([...Object.keys(prior), ...Object.keys(next)]))
                compare(prior[key] ?? null, next[key] ?? null, `${field}.${key}`);
        } else changes.push({field,before:prior ?? null,after:next ?? null});
    };
    for (const key of Object.keys(after)) compare(before[key], after[key], key);
    result.outcomeContract = 'state_delta_v1';
    result.stateConsequences = changes;
    result.narrativeOutcome = result.success ? 'Your attempt succeeds.' : 'Your attempt fails.';
    // Persist the same authoritative description used by immediate narration.
    const saved = [...(sess.checkHistory || [])].reverse().find(check => check.id === result.id);
    if (saved) Object.assign(saved, {outcomeContract:result.outcomeContract,
        stateConsequences:(0, __hordeExtractPorts___.safeJsonClone)(changes),narrativeOutcome:result.narrativeOutcome});
}
return { applyWorldEntityPatches, recordWorldTurnCommit, attachObservedWorldDeadlineOutcome, commitWorldTurnReceipt, commitEngineWorldNoOp, commitEngineWorldWait, worldCheckStateProjection, settleWorldCheckStateOutcome };
}
__hordeExtractRoot___.HordeWorldTurnCommit = { create };
})(globalThis);
