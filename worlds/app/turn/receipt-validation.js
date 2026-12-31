/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
function normalizeUnambiguousWorldEventTypes(rawReceipt) {
    if (!isPlainObject(rawReceipt) || !Array.isArray(rawReceipt.events)) return rawReceipt;
    let changed = false;
    const events = rawReceipt.events.map(event => {
        if (!isPlainObject(event)) return event;
        // Local models sometimes use the inventory verb as the event type.
        // Salvage only a clearly actor-scoped player item gain; the normal
        // inventory reducer still verifies completion, refusal, and rules.
        if (['gain', 'take'].includes(event.type)
            && /^(?:player|user|pc|protagonist)$/i.test(String(event.actor_id || '').trim())
            && typeof event.item === 'string' && event.item.trim()
            && (!event.action || ['add', 'gain', 'take'].includes(String(event.action).toLowerCase()))) {
            changed = true;
            return { ...event, type: 'inventory', action: event.action || (event.type === 'take' ? 'take' : 'add') };
        }
        // Some OpenAI-compatible local models abbreviate the canonical type.
        // Normalize only when the actor and destination are explicit; the
        // ordinary route, permission, door and time checks still decide canon.
        if (event.type === 'move' && event.actor_id
            && (event.to_location_id || event.to || event.location_id)) {
            changed = true;
            return { ...event, type: 'movement' };
        }
        // A completed, explicitly described pose is the actor's current
        // activity. Preserve its wording; never infer one from scene prose or
        // discard additional proposed state from an ambiguous event.
        if (event.type === 'posture' && typeof event.actor_id === 'string'
            && event.actor_id.trim() && event.status === 'completed'
            && Object.keys(event).every(key => [
                'id', 'type', 'actor_id', 'status', 'activity', 'posture', 'action',
                'evidence', 'passage_id', 'participants', 'witnessed_by', 'visibility'
            ].includes(key))) {
            const descriptions = [event.activity, event.posture, event.action]
                .filter(value => typeof value === 'string' && value.trim())
                .map(value => value.trim());
            if (descriptions.length === 1) {
                changed = true;
                return { ...event, type: 'activity', activity: descriptions[0] };
            }
        }
        // A status event without next_status/value has no lifecycle change to
        // apply. Keep an actor-scoped, non-mutating annotation only when it has
        // no other mechanical payload or claim of death/departure. Anything
        // ambiguous still reaches the strict validator as invalid_status.
        if (event.type === 'status' && !String(event.next_status ?? '').trim()
            && !String(event.value ?? '').trim()
            && event.actor_id && Object.keys(event).every(key => [
                'id', 'type', 'actor_id', 'status', 'next_status', 'value', 'action', 'evidence', 'passage_id',
                'cause', 'reason', 'participants', 'witnessed_by', 'visibility'
            ].includes(key))
            && !/\b(?:die|dies|died|dying|dead|death|kill(?:ed|s)?|slain|resurrect(?:ed)?|gone|depart(?:ed|s)?|leave(?:s)? permanently)\b/i
                .test([event.action, event.evidence, event.cause, event.reason].join(' '))) {
            changed = true;
            return { ...event, type: 'other' };
        }
        if (event.type) return event;
        const movement = !!(event.actor_id && event.from_location_id && event.to_location_id);
        const inventory = !!(event.actor_id && event.item && ['add', 'remove'].includes(event.action));
        if (movement === inventory) return event;
        changed = true;
        return { ...event, type: movement ? 'movement' : 'inventory' };
    });
    return changed ? { ...rawReceipt, events } : rawReceipt;
}

function normalizeWorldTurnReceipt(world, sess, rawReceipt) {
    const source = isPlainObject(rawReceipt?.receipt) ? rawReceipt.receipt
        : isPlainObject(rawReceipt) ? rawReceipt : {};
    const sceneSource = isPlainObject(source.scene) ? source.scene : {};
    const stateUpdates = isPlainObject(source.state_updates) ? { ...source.state_updates } : {};
    // Older providers may still return the established state fields at the
    // receipt root. Preserve those as proposals, but movement is validated
    // through actor-scoped events below and never trusted as a naked field.
    (0, __hordeExtractPorts__.ENGINE_STATE_KEYS).forEach(key => {
        if (key !== 'location_id' && source[key] !== undefined && stateUpdates[key] === undefined) {
            stateUpdates[key] = source[key];
        }
    });
    // Model-provided IDs are diagnostic labels, not authority. A seed/arrival
    // receipt and the next player turn can otherwise both become "turn_1"
    // because the session count increments after commit. Keep every active
    // receipt addressable even when a provider repeats its own turn_id.
    const usedIds = new Set((Array.isArray(sess.worldTurnReceipts) ? sess.worldTurnReceipts : [])
        .map(entry => String(entry?.receipt?.turn_id || '')).filter(Boolean));
    const proposedId = String(source.turn_id || `turn_${Math.max(1, parseInt(sess.turnCount) || 1)}`)
        .trim().slice(0, 100) || 'turn_1';
    let uniqueId = proposedId;
    if (usedIds.has(uniqueId)) {
        const stem = proposedId.slice(0, 80);
        let ordinal = Math.max(2, (parseInt(sess.worldStateVersion) || 0) + 1);
        while (usedIds.has(`${stem}_${ordinal}`)) ordinal++;
        uniqueId = `${stem}_${ordinal}`;
    }
    return {
        version: 1,
        turn_id: uniqueId,
        summary: String(source.summary || source.turn_summary || '').slice(0, 300),
        // The answer to the player's current action is part of the receipt,
        // not a claim inferred later from free-form narration. Older saved
        // receipts remain readable; only new player turns enforce this field.
        action_resolution: isPlainObject(source.action_resolution) ? {
            kind: String(source.action_resolution.kind || '').slice(0, 32),
            status: String(source.action_resolution.status || '').slice(0, 32),
            outcome: String(source.action_resolution.outcome || '').trim().slice(0, 500)
        } : null,
        scene: {
            player_location_id: String(sceneSource.player_location_id || sceneSource.location_id || '').slice(0, 120),
            player_location_changed: sceneSource.player_location_changed === true,
            present_character_ids: (Array.isArray(sceneSource.present_character_ids)
                ? sceneSource.present_character_ids : []).map(id => String(id || '').slice(0, 120))
                .filter(id => id && !/^(?:player|user|pc|protagonist)$/i.test(id)).slice(0, 80)
        },
        events: (Array.isArray(source.events) ? source.events : []).slice(0, 100),
        entity_updates: (Array.isArray(source.entity_updates) ? source.entity_updates : []).slice(0, 100),
        state_updates: stateUpdates
    };
}

function recoverActorScopedWorldAttempt(receipt, context = {}) {
    const resolution = receipt?.action_resolution;
    if (resolution?.kind !== 'physical' || resolution.status !== 'attempted'
        || !String(context.playerInput || '').trim()
        || !String(context.narrativeText || '').trim()
        || !Array.isArray(receipt.events)
        || receipt.events.some(event => String(event?.actor_id || '').toLowerCase() === 'player'
            && ['attempted', 'in_progress', 'failed'].includes(event.status))
        || Array.isArray(receipt.state_updates?.checks) && receipt.state_updates.checks.length) return false;
    const compact = value => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const outcome = compact(resolution.outcome);
    if (outcome.length < 12 || !compact(context.narrativeText).includes(outcome)) return false;
    // The model already marked this as an attempt and the exact outcome is in
    // its narrative. Record only that actor-scoped attempt, never a success or
    // a lasting state change.
    receipt.events.push({ type: 'interaction', actor_id: 'player', status: 'attempted',
        action: String(context.playerInput).slice(0, 180), evidence: String(resolution.outcome).slice(0, 400) });
    return true;
}

function worldActionResolutionFailures(receipt, playerInput, context = {}) {
    if (!String(playerInput || '').trim() || context.specialCommand) return [];
    const resolution = receipt?.action_resolution;
    const fail = (reason, detail) => [{ index: -1, type: 'action_resolution',
        reason, actor_id: 'player', detail,
        ...(Number.isInteger(context.actionIndex) ? { actionIndex: context.actionIndex,
            actionRequest: String(playerInput).slice(0, 180) } : {}),
        ...(context.proofStatus ? { proofStatus: context.proofStatus } : {}) }];
    if (!isPlainObject(resolution)) return fail('missing_action_resolution',
        'The receipt did not say how the current player action was handled.');
    const kinds = new Set(['physical', 'speech', 'question', 'observation', 'travel', 'wait', 'other']);
    const statuses = new Set(['resolved', 'answered', 'attempted', 'pending_check',
        'blocked', 'needs_clarification']);
    if (!kinds.has(resolution.kind) || !statuses.has(resolution.status))
        return fail('invalid_action_resolution', 'Use a supported action kind and disposition.');
    if (resolution.outcome.length < 12 || resolution.outcome === String(playerInput || '').trim())
        return fail('empty_action_outcome', 'Name the actual response to this action, not just the attempt.');
    if (/[{}<>]/.test(resolution.outcome))
        return fail('invalid_action_outcome', 'The player-facing outcome must be prose, not tool syntax.');
    // One aggregate kind is not enough for a compound turn. In particular,
    // recording the act of *asking* for a deadline is not an answer to the
    // question. Require the authoritative disposition to either state the
    // answer or explicitly say that the NPC declined/deferred it. The final
    // prose must not get to make up a clock commitment on its own.
    const asksForDeadline = /\b(?:ask|asked|request|requested|inquire|inquired|demand|demanded)\b[^.!?]{0,140}\b(?:deadline|due\s+(?:date|time)|what\s+time|when\s+(?:is|are|will|must))\b/i
        .test(String(playerInput || ''))
        || /\b(?:what|when)\b[^.!?]{0,100}\b(?:deadline|due|due\s+date)\b/i.test(String(playerInput || ''));
    // The linked response passage can be a short lead-in to the NPC's answer.
    // Judge this scene-wide question against the complete proposed scene, not
    // just that lead-in. No state is extracted from it; a concrete deadline
    // still requires a validated commitment below.
    const deadlineAnswer = context.sceneDraft ? context.narrativeText || resolution.outcome : resolution.outcome;
    const linkedDeadline = context.sceneDraft && (context.commitments || []).some(item =>
        item.status === 'scheduled' && item.evidence === resolution.outcome);
    if (asksForDeadline && !linkedDeadline && !/\b(?:deadline|due|no\s+answer|not\s+answer|hasn['’]?t\s+answered|won['’]?t\s+say|declin\w*|refus\w*|defer\w*|later|by\s+(?:\d|noon|midnight|dawn|tomorrow))\b/i
        .test(deadlineAnswer))
        return fail('unanswered_deadline_question',
            'The player asked for a deadline. In action_resolution.outcome, give the concrete answer and schedule any urgent deadline with state_updates.world_events, or explicitly say the character did not answer. Merely recording that the player asked is incomplete.');
    const concreteDeadline = asksForDeadline && /\b(?:due|deadline\s+(?:is|at)|by|before)\s+(?:today\s+|tomorrow\s+)?(?:\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)|noon|midnight|dawn|tomorrow|\d+\s*(?:minutes?|hours?))\b/i
        .test(deadlineAnswer);
    if (concreteDeadline && !(receipt.state_updates?.world_events || []).some(event =>
        event?.status === 'scheduled' && event?.urgent === true))
        return fail('uncommitted_answered_deadline',
            'The answer gives the player a concrete deadline. Register one scheduled urgent state_updates.world_events entry with its due time in this same receipt.');
    // In a scene draft the compiler associates the one check with its pending
    // action. Other actions in the same turn still need their own evidence;
    // they neither inherit its completion nor have to claim they are pending.
    const checks = context.sceneDraft && resolution.status !== 'pending_check' ? []
        : Array.isArray(receipt.state_updates?.checks) ? receipt.state_updates.checks : [];
    const playerEvents = (receipt.events || []).filter(event =>
        isPlainObject(event) && String(event.actor_id || '').toLowerCase() === 'player');
    if (resolution.status === 'pending_check' && checks.length !== 1)
        return fail('uncommitted_action_check', 'A pending check needs exactly one structured check.');
    if (checks.length && resolution.status !== 'pending_check')
        return fail('unacknowledged_action_check', 'A proposed check has no result until the engine resolves it.');
    if (resolution.kind === 'physical' && resolution.status === 'resolved'
        && !checks.length && !playerEvents.some(event => event.status === 'completed')
        && !context.precommittedAction && !context.verifiedLocalInteraction)
        return fail('uncommitted_player_action', context.proofStatus === 'invalid'
            ? 'A proposed player event did not pass validation or did not match this action passage; no valid completed proof remains.'
            : 'No completed player event or check was supplied for this action.');
    if (resolution.kind === 'physical' && resolution.status === 'attempted'
        && !checks.length && !playerEvents.some(event =>
            ['attempted', 'in_progress', 'failed'].includes(event.status)))
        return fail('untracked_player_attempt', 'An attempted physical action needs an actor-scoped attempt event.');
    if (resolution.kind === 'travel' && resolution.status === 'resolved'
        && !context.precommittedAction && !playerEvents.some(event =>
            event.type === 'movement' && event.status === 'completed'))
        return fail('uncommitted_player_travel', 'Completed travel needs a completed player movement event.');
    if (resolution.kind === 'wait' && resolution.status === 'resolved'
        && (!context.sceneDraft || (0, __hordeExtractPorts__.parseExplicitWorldWaitMinutes)(playerInput, context.currentTotalMinutes))
        && !context.precommittedAction && !playerEvents.some(event =>
            event.type === 'time' && event.status === 'completed')
        && !(Number(receipt.state_updates?.time_skip_minutes) > 0))
        return fail('uncommitted_player_wait', 'A completed wait needs a committed time change.');
    return [];
}

function canonicalizeWorldCheckNarrativeOutcomes(rawReceipt) {
    if (!isPlainObject(rawReceipt)) return rawReceipt;
    const source = isPlainObject(rawReceipt.receipt) ? rawReceipt.receipt : rawReceipt;
    const checks = Array.isArray(source.checks) ? source.checks : source.state_updates?.checks;
    if (!Array.isArray(checks) || !checks.some(check =>
        isPlainObject(check) && ['on_success', 'on_failure'].some(branch =>
            isPlainObject(check[branch]) && typeof check[branch].summary === 'string'))) return rawReceipt;
    const copy = structuredClone(rawReceipt);
    const target = isPlainObject(copy.receipt) ? copy.receipt : copy;
    const targetChecks = Array.isArray(target.checks) ? target.checks : target.state_updates.checks;
    targetChecks.forEach(check => {
        if (!isPlainObject(check)) return;
        [['on_success', 'success_text'], ['on_failure', 'failure_text']].forEach(([branch, field]) => {
            if (!isPlainObject(check[branch]) || typeof check[branch].summary !== 'string') return;
            const summary = check[branch].summary.trim();
            if (summary.length < 12 || summary.length > 400 || /[{}<>]/.test(summary)) return;
            if (!check[field]) check[field] = summary;
            delete check[branch].summary;
        });
    });
    return copy;
}

function buildSafeCheckOnlyWorldReceipt(world, sess, rawReceipt, context = {}) {
    const source = isPlainObject(rawReceipt?.receipt) ? rawReceipt.receipt : rawReceipt;
    if (!isPlainObject(source) || Object.keys(source).some(key => !new Set([
        'version', 'turn_id', 'turn_summary', 'summary', 'scene', 'events',
        'entity_updates', 'state_updates', 'checks', 'action_resolution'
    ]).has(key))) return null;
    const receipt = (0, __hordeExtractPorts__.normalizeWorldTurnReceipt)(world, sess, source);
    if (Object.keys(receipt.state_updates).some(key => key !== 'checks')
        || !Array.isArray(receipt.state_updates.checks)
        || receipt.state_updates.checks.length !== 1) return null;
    const check = receipt.state_updates.checks[0];
    if (!isPlainObject(check) || !String(check.label || '').trim()
        || !Number.isFinite(Number(check.difficulty))
        || check.provided_roll !== undefined || check.force_resolve !== undefined) return null;
    if (String(context.playerStartLocationId || sess.playerLocation) !== String(sess.playerLocation)
        || receipt.scene.player_location_id !== sess.playerLocation
        || receipt.scene.player_location_changed) return null;
    const frame = (0, __hordeExtractPorts__.buildWorldSceneFrame)(world, sess);
    const assertedCast = [...receipt.scene.present_character_ids].sort();
    const actualCast = [...frame.present_character_ids].sort();
    if (assertedCast.length !== actualCast.length
        || assertedCast.some((id, index) => id !== actualCast[index])) return null;
    if (receipt.events.length > 3 || receipt.events.some(event => !isPlainObject(event)
        || event.actor_id !== 'player'
        || !['intended', 'attempted', 'in_progress'].includes(event.status))) return null;
    if (receipt.entity_updates.length > 1 || receipt.entity_updates.some(patch =>
        !isPlainObject(patch) || String(patch.entity_id || patch.actor_id) !== 'player'
        || (patch.location_id && patch.location_id !== sess.playerLocation)
        || Object.keys(patch).some(key => !['entity_id', 'actor_id', 'location_id',
            'activity', 'interacting_with', 'conditions', 'outfit'].includes(key))
        || (patch.conditions !== undefined && (!Array.isArray(patch.conditions)
            || patch.conditions.length > 0))
        || (patch.outfit && String(patch.outfit) !== String(sess.outfit || 'Standard attire')))) return null;
    return {
        turn_id: receipt.turn_id,
        summary: receipt.summary,
        action_resolution: receipt.action_resolution,
        scene: receipt.scene,
        events: [],
        entity_updates: [],
        state_updates: { checks: (0, __hordeExtractPorts__.safeJsonClone)(receipt.state_updates.checks) }
    };
}

function repairWorldSingletonCheckReceipt(world, sess, rawReceipt) {
    const source = isPlainObject(rawReceipt?.receipt) ? rawReceipt.receipt : rawReceipt;
    if (!isPlainObject(source) || Object.keys(source).some(key => ![
        'version', 'turn_id', 'summary', 'turn_summary', 'scene', 'events',
        'entity_updates', 'state_updates', 'action_resolution'
    ].includes(key)) || !isPlainObject(source.scene)
        || !Array.isArray(source.events) || source.events.length
        || !Array.isArray(source.entity_updates) || source.entity_updates.length
        || !isPlainObject(source.state_updates)
        || Object.keys(source.state_updates).some(key => key !== 'checks')
        || !isPlainObject(source.state_updates.checks)) return null;
    const check = source.state_updates.checks;
    if (Object.keys(check).some(key => ![
        'id', 'label', 'stat_id', 'rollable_stat_id', 'difficulty',
        'on_success', 'on_failure', 'success_text', 'failure_text'
    ].includes(key)) || !String(check.label || '').trim()
        || ['success_text', 'failure_text'].some(field => check[field] !== undefined
            && (typeof check[field] !== 'string' || check[field].length > 400
                || /[{}<>]/.test(check[field])))
        || !Number.isInteger(Number(check.difficulty))) return null;
    const statId = String(check.stat_id || check.rollable_stat_id || '').trim();
    if (!statId || (check.stat_id && check.rollable_stat_id
        && String(check.stat_id) !== String(check.rollable_stat_id))) return null;
    const rollable = (world.hudConfig?.stats || []).some(stat =>
        String(stat.id || '').toLowerCase() === statId.toLowerCase()
        && stat.roll?.enabled === true);
    if (!rollable) return null;
    const difficulty = Number(check.difficulty);
    const dice = (0, __hordeExtractPorts__.normalizeWorldDiceConfig)(world);
    if (difficulty < 2 || difficulty > dice.sides + 10) return null;
    const view = typeof (0, __hordeExtractPorts__.worldForSession) === 'function' ? (0, __hordeExtractPorts__.worldForSession)(world, sess) : world;
    const current = (0, __hordeExtractPorts__.getLocationRef)(view, sess.playerLocation);
    const flatBranch = (raw, success) => {
        if (raw === undefined || raw === null) return {};
        if (!isPlainObject(raw) || Object.keys(raw).some(key => ![
            'events', 'entity_updates', 'state_updates', 'exit_unlocks'
        ].includes(key)) || (raw.events !== undefined
            && (!Array.isArray(raw.events) || raw.events.length))
            || (raw.entity_updates !== undefined
                && (!Array.isArray(raw.entity_updates) || raw.entity_updates.length))
            || (raw.state_updates !== undefined
                && (!isPlainObject(raw.state_updates) || Object.keys(raw.state_updates).length))) return null;
        if (raw.exit_unlocks === undefined) return {};
        if (!success || !current || !Array.isArray(raw.exit_unlocks)
            || raw.exit_unlocks.length !== 1) return null;
        const request = raw.exit_unlocks[0];
        if (!isPlainObject(request) || Object.keys(request).some(key => ![
            'from_location_id', 'to_location_id'
        ].includes(key)) || request.from_location_id !== current.id) return null;
        const authored = (current.exits || []).some(exit => exit?.allowCheckUnlock === true
            && (0, __hordeExtractPorts__.resolveWorldExitTarget)(view, exit)?.id === request.to_location_id);
        return authored ? { exit_unlocks: (0, __hordeExtractPorts__.safeJsonClone)(raw.exit_unlocks) } : null;
    };
    const onSuccess = flatBranch(check.on_success, true);
    const onFailure = flatBranch(check.on_failure, false);
    if (!onSuccess || !onFailure) return null;
    return { ...source, state_updates: { checks: [{
        ...(check.id ? { id: String(check.id).slice(0, 80) } : {}),
        label: String(check.label).slice(0, 120), stat_id: statId,
        ...(check.success_text ? { success_text: check.success_text } : {}),
        ...(check.failure_text ? { failure_text: check.failure_text } : {}),
        difficulty, on_success: onSuccess, on_failure: onFailure
    }] } };
}

function worldNarrativeSentences(text) {
    return String(text || '').split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
}

function worldNegatedActionClaim(sentence) {
    return /\b(?:do|does|did|are|is|was|were|have|has|had|will|would)\s+not\b|\b(?:don't|doesn't|didn't|isn't|aren't|wasn't|weren't|haven't|hasn't|hadn't|won't|wouldn't|never)\b/i
        .test(String(sentence || '').replace(/[’]/g, "'"));
}

function worldConsumptionClauses(sentence) {
    return String(sentence || '').split(/[,;]|\b(?:while|whereas|although|but)\b|\band\b(?=\s+(?:(?:you|she|he|they)\s+)?(?:put|leave|return|keep|stow|carry|hold|store)\b)/i)
        .map(clause => clause.trim()).filter(Boolean);
}

function worldPlayerConsumptionClaim(sentence) {
    const ingest = '(?:swallow(?:s|ed|ing)?|drink(?:s|ing)?|drank|drunk|quaff(?:s|ed|ing)?|consum(?:e|es|ed|ing)|eat|eats|eating|ate)';
    const playerSubject = new RegExp(`\\b(?:you|the player|the protagonist)\\s+(?:(?:then|finally|slowly|quickly|immediately|actually|now|have|has|had|are|were|begin to|start to)\\s+){0,4}${ingest}\\b`, 'i');
    const coordinated = new RegExp(`\\b(?:you|the player|the protagonist)\\b[^.!?]{0,50}\\band\\s+(?:(?:then|finally|slowly|quickly)\\s+)?${ingest}\\b`, 'i');
    return (0, __hordeExtractPorts__.worldConsumptionClauses)(sentence).some(clause => {
        const words = clause.replace(/[’]/g, "'");
        return (playerSubject.test(words) || coordinated.test(words))
            && !(0, __hordeExtractPorts__.worldNegatedActionClaim)(words)
            && !/[?]\s*["”']?$/.test(words)
            && !/\b(?:could|would|might|should|can|may|ask|asks|asked|consider|considered|try|tried|attempt|attempted)\b/i.test(words);
    });
}

function worldItemReferenceMatches(reference, name, ownedNames = []) {
    const fullName = String(name || '').toLowerCase();
    const head = fullName.split(/\s+/).at(-1);
    const uniqueHead = head && head.length >= 4 && ownedNames.filter(value =>
        String(value || '').toLowerCase().split(/\s+/).at(-1) === head).length === 1;
    const words = String(reference || '').toLowerCase();
    return words.includes(fullName) || (uniqueHead
        && new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(words));
}

function worldConsumptionMentionsItem(sentence, name, ownedNames = []) {
    return (0, __hordeExtractPorts__.worldConsumptionClauses)(sentence).some(clause => {
        if (!(0, __hordeExtractPorts__.worldPlayerConsumptionClaim)(clause)) return false;
        return (0, __hordeExtractPorts__.worldItemReferenceMatches)(clause, name, ownedNames);
    });
}

function worldPlayerInjuryClaim(sentence) {
    const words = String(sentence || '').replace(/[’]/g, "'");
    if ((0, __hordeExtractPorts__.worldNegatedActionClaim)(words)
        || /\b(?:could|would|might|should|if|imagine|recall|remember|ask|say|said|warn|warned)\b/i.test(words)) return false;
    // Active attacks such as "You hit the guard" or "You burn the rope" are
    // not injuries to the player. Require passive damage, a body-part victim,
    // or an explicit first-person injury outcome.
    return /\byou\s+(?:are|were|have been|get|got|become|became)\s+(?:hit|struck|burn(?:ed|t)?|wounded|injured|poisoned|fractured|cut|bleeding)\b/i.test(words)
        || /\byou\s+(?:suffer(?:ed)?\s+(?:a\s+)?(?:burn|wound|injury|fracture)|take\s+\d+\s+(?:points?\s+of\s+)?damage|start\s+bleeding)\b/i.test(words)
        || /\byour\s+(?:skin|body|arm|leg|hand|forearm|face|chest|back|throat|head)\b[^.!?]{0,75}\b(?:sear(?:s|ed|ing)?|burn(?:s|ed|ing)?|wound(?:s|ed|ing)?|bleed(?:s|ing)?|poison(?:s|ed|ing)?|fractur(?:e|es|ed|ing)|is\s+(?:hit|struck|cut|injured))\b/i.test(words)
        || /\b(?:sear(?:s|ed)?|burn(?:s|ed)?|wound(?:s|ed)?|cut(?:s)?|poison(?:s|ed)?)\s+your\s+(?:skin|body|arm|leg|hand|forearm|face|chest|back|throat|head)\b/i.test(words)
        || /\b(?:catches|hits|strikes|sears|burns|cuts|wounds|injures|poisons)\s+you\b[^.!?]{0,140}\b(?:skin|body|arm|leg|hand|forearm|face|chest|back|throat|head|burn|blood|wound|stinging)\b/i.test(words);
}

function worldPickupIntentWord(input, world, sess) {
    const source = String(input || '');
    const match = source.match(/\b(?:i|we)\b[^.!?]{0,180}?\b(?:take|pick(?:\s*up)?|collect|pocket|stash)\s+(?:(?:the|a|an|my)\s+)?([a-z][a-z0-9'-]{2,})/i);
    if (!match) return '';
    const word = String(match[1] || '').toLowerCase();
    const suffix = source.slice((match.index || 0) + match[0].length);
    if (/['’]s$/.test(word) || /^['’]s\b/.test(suffix)) return '';
    const abstractObjects = new Set(['look', 'breath', 'step', 'seat', 'moment', 'time', 'hand',
        'path', 'road', 'route', 'exit', 'door', 'stairs', 'turn', 'chance', 'care',
        'advice', 'offer', 'risk', 'responsibility', 'word', 'hint', 'meaning']);
    if (abstractObjects.has(word)) return '';
    if (world && sess && (0, __hordeExtractPorts__.sessionNpcs)(world, sess).some(npc =>
        String(npc.name || '').toLowerCase().split(/\s+/)[0] === word)) return '';
    return word;
}

function worldPickupIntentObjectWord(input, world, sess) {
    const source = String(input || '');
    const match = source.match(/\b(?:i|we)\b[^.!?]{0,180}?\b(?:take|pick(?:\s*up)?|collect|pocket|stash)\s+([^.!?]{1,100})/i);
    if (!match) return '';
    const objectPhrase = match[1].split(/[,;]|\b(?:off|from|into|onto|and|then|while|with|after|before|toward|towards|to|for)\b/i)[0];
    const words = objectPhrase.match(/[a-z][a-z0-9'-]{2,}/gi) || [];
    const word = String(words.at(-1) || '').toLowerCase();
    if (!word || new Set(['advice', 'offer', 'breath', 'step', 'seat', 'moment', 'time',
        'hand', 'path', 'road', 'route', 'exit', 'door', 'stairs', 'turn', 'chance',
        'care', 'risk', 'responsibility', 'word', 'hint', 'meaning', 'look']).has(word)) return '';
    if (world && sess && (0, __hordeExtractPorts__.sessionNpcs)(world, sess).some(npc =>
        String(npc.name || '').toLowerCase().split(/\s+/)[0] === word)) return '';
    return word;
}

function worldCompletedPlayerPickupSentence(narrative, item = '') {
    const head = String(item || '').toLowerCase().match(/[a-z][a-z0-9'-]*$/)?.[0] || '';
    const headPattern = head
        ? new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i') : null;
    return (0, __hordeExtractPorts__.worldNarrativeSentences)(narrative).find(sentence => {
        const action = sentence.match(/\b(?:you|your)\b([^.!?]{0,110}?)\b(tuck|pocket|stash|collect|take|pick\s*up|carry|hold)\b/i);
        if (!action || (0, __hordeExtractPorts__.worldNegatedActionClaim)(sentence)
            || /\b(?:try|tried|attempt|attempted|could|would|might|should|can't|cannot|refus(?:e|es|ed)|stops?)\b/i.test(sentence)
            || /\b(?:watch|see|hear|notice|observe|ask|tell|order|instruct)\b/i.test(action[1])) return false;
        return action[2].toLowerCase() !== 'take' || (headPattern && headPattern.test(sentence));
    }) || '';
}

function worldCompletedPlayerInventoryGain(narrative, item, playerInput = '', world = null, sess = null) {
    const head = String(item || '').toLowerCase().match(/[a-z][a-z0-9'-]*$/)?.[0] || '';
    if (!head) return '';
    const itemPhrase = '(?:(?:the|a|an|my|his|her|their)\\s+)?(?:(?!(?:and|but|while)\\b)[a-z-]+\\s+){0,3}' + head + '\\b';
    const playerTakes = new RegExp('\\b(?:you|your)\\b[^.!?;]{0,90}\\b(?:tuck|pocket|stash|collect|take|pick\\s*up|carry|hold|accept|receive)\\b\\s+' + itemPhrase, 'i');
    const givenToPlayer = new RegExp('\\b(?:hands?|gives?|passes?|places?|puts?)\\b\\s+' + itemPhrase + '[^.!?;]{0,55}\\b(?:to you|into your hands?|in your hands?|into your pack)\\b|\\b(?:hands?|gives?|passes?)\\s+you\\s+' + itemPhrase, 'i');
    const sentences = (0, __hordeExtractPorts__.worldNarrativeSentences)(narrative);
    const headPattern = new RegExp('\\b' + head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    const askedToPickUpThisItem = (0, __hordeExtractPorts__.worldPickupIntentObjectWord)(playerInput, world, sess) === head;
    return sentences.find((sentence, index) => {
        if ((0, __hordeExtractPorts__.worldNegatedActionClaim)(sentence) || /[?]\s*["”']?$/.test(sentence)
            || /^\s*[^.!?]{1,60}:\s*["“]/.test(sentence)
            || /\b(?:could|would|might|should|if|try|attempt|refus(?:e|es|ed))\b/i.test(sentence)) return false;
        if (playerTakes.test(sentence)) return true;
        if (givenToPlayer.test(sentence)
            && !/\b(?:offers?|holds?|extends?)\b[^.!?]{0,100}\b(?:out|toward|towards)\b/i.test(sentence)) return true;
        // Long-form prose may name the object and then use "it" in the actual
        // transfer: "The leather strap ... You tuck it into your pack." Keep
        // that anaphora scoped to the item the player asked to pick up and a
        // nearby explicit head noun; a mere offer, sighting or third-party
        // action cannot supply the completed player-to-inventory step.
        if (!askedToPickUpThisItem || !sentences.slice(Math.max(0, index - 2), index)
            .some(previous => headPattern.test(previous))) return false;
        const storage = sentence.match(/\b(?:you|your)\b([^.!?;]{0,110}?)\b(?:tuck|pocket|stash|put|place|store)\s+(?:it|the\s+(?:piece(?:\s+of\s+evidence)?|item|object|evidence))\b[^.!?;]{0,70}\b(?:in|into)\s+your\s+(?:pack|bag|pocket|satchel)\b/i);
        return !!storage && !/\b(?:watch|see|hear|notice|observe|ask|tell|order|instruct)\b/i.test(storage[1]);
    }) || '';
}

function worldPlayerRefusedItem(input, item) {
    const head = String(item || '').toLowerCase().match(/[a-z][a-z0-9'-]*$/)?.[0] || '';
    if (!head) return false;
    return new RegExp('\\b(?:i|we)\\b[^.!?]{0,100}\\b(?:refuse|decline|reject|(?:do not|don.t|won.t)\\b[^.!?]{0,40}\\b(?:take|accept|receive|pick\\s*up))\\b[^.!?]{0,90}\\b(?:' + head + '|any item|anything)\\b', 'i')
        .test(String(input || ''));
}

function worldPickupItemCorroborated(item, world, sess, context) {
    const name = String(item || '').trim().toLowerCase();
    const input = String(context.playerInput || '').toLowerCase();
    const narrative = String(context.narrativeText || '').toLowerCase();
    const intentWord = (0, __hordeExtractPorts__.worldPickupIntentWord)(context.playerInput, world, sess);
    const head = name.match(/[a-z][a-z0-9'-]*$/)?.[0] || '';
    return !!(!(0, __hordeExtractPorts__.worldPlayerRefusedItem)(context.playerInput, item)
        && intentWord && name.split(/\s+/).includes(intentWord)
        && head.length >= 3 && new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(input)
        && new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(narrative)
        && (0, __hordeExtractPorts__.worldCompletedPlayerPickupSentence)(context.narrativeText, item));
}

function recoverActorScopedWorldPickup(world, sess, receipt, context) {
    const proposals = receipt.state_updates?.inventory_add;
    if (!Array.isArray(proposals) || proposals.length !== 1) return;
    const proposal = proposals[0];
    if (!isPlainObject(proposal) || Object.keys(proposal).some(key => !['actor_id', 'item'].includes(key))
        || String(proposal.actor_id || '').trim().toLowerCase() !== 'player'
        || typeof proposal.item !== 'string' || !proposal.item.trim()) return;
    const item = proposal.item.trim().slice(0, 160);
    if (!(0, __hordeExtractPorts__.worldPickupItemCorroborated)(item, world, sess, context)) return;
    const alreadyRecorded = receipt.events.some(event => event?.type === 'inventory'
        && String(event.actor_id || '').toLowerCase() === 'player'
        && ['add', 'gain', 'take'].includes(String(event.action || '').toLowerCase())
        && String(event.item || '').toLowerCase() === item.toLowerCase());
    if (!alreadyRecorded) receipt.events.push({
        type: 'inventory', actor_id: 'player', status: 'completed', action: 'add', item,
        evidence: (0, __hordeExtractPorts__.worldCompletedPlayerPickupSentence)(context.narrativeText, item).slice(0, 400)
    });
    delete receipt.state_updates.inventory_add;
}

function recoverWorldRestraintRelease(world, sess, receipt, context) {
    if (receipt.events.length !== 1) return;
    const event = receipt.events[0];
    if (!isPlainObject(event) || event.type || event.status !== 'completed'
        || String(event.actor_id || '').toLowerCase() !== 'player'
        || !/^(?:cut|slice|sever)\s+(?:(?:the|his|her|their|binding)\s+)?(?:ropes?|bindings?|bonds?|restraints?)$/i.test(String(event.action || '').trim())
        || Object.keys(event).some(key => !['action', 'actor_id', 'cause', 'evidence', 'status', 'target_id'].includes(key))) return;
    const targetId = (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, event.target_id);
    const target = (0, __hordeExtractPorts__.sessionNpcs)(world, sess).find(npc => npc.id === targetId);
    const targetState = sess.entityStates?.[targetId];
    const targetPatch = receipt.entity_updates.find(patch =>
        (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, patch?.entity_id || patch?.actor_id) === targetId);
    if (!target || !targetState || targetState.location !== sess.playerLocation
        || !/\b(?:bound|tied|restrained|captive)\b/i.test(String(targetState.currentActivity || ''))
        || !targetPatch?.activity || /\b(?:bound|tied|restrained|captive)\b/i.test(targetPatch.activity)) return;
    const input = String(context.playerInput || '');
    const narrative = String(context.narrativeText || '');
    const ropeBreak = (0, __hordeExtractPorts__.worldNarrativeSentences)(narrative).find(sentence =>
        /\b(?:ropes?|bindings?|bonds?|restraints?)\b[^.!?]{0,100}\b(?:snap|snaps|snapped|break|breaks|broke|fall|falls|fell|sever|severed|cut|release|released)\b/i.test(sentence)
        && !(0, __hordeExtractPorts__.worldNegatedActionClaim)(sentence)
        && !/\b(?:try|tried|attempt|attempted|could|would|might|should|if)\b/i.test(sentence));
    if (!input.toLowerCase().includes(String(target.name || '').toLowerCase().split(/\s+/)[0])
        || !/\b(?:cut|slice|sever)\b[^.!?]{0,90}\b(?:ropes?|bindings?|bonds?|restraints?)\b/i.test(input)
        || !narrative.toLowerCase().includes(String(target.name || '').toLowerCase())
        || !ropeBreak) return;
    receipt.events[0] = { ...event, type: 'interaction', participants: [targetId],
        evidence: ropeBreak.slice(0, 400) };

    // Agreement is not implied by freeing a captive or asking them to come.
    // Only their own named, direct reply may create a durable escort join.
    if (!/\b(?:ask|offer)\b[^.!?]{0,120}\b(?:follow|accompany|come with)\b/i.test(input)) return;
    const speaker = String(target.name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const dialogue = narrative.match(new RegExp(`(?:^|\\n)\\s*${speaker}:\\s*[“\"]([^”\"\\n]{1,180})[”\"]`, 'i'))?.[1] || '';
    if (!/\bi(?:['’]?ll|\s+will)\s+follow\s+you\b/i.test(dialogue)) return;
    receipt.events.push({ type: 'escort', actor_id: targetId, target_id: 'player',
        action: 'join', status: 'completed', participants: ['player'],
        evidence: `${target.name}: “${dialogue}”`.slice(0, 400) });
}

function recoverWorldEscortHandoff(world, sess, receipt, context) {
    const input = String(context.playerInput || '');
    const ledger = String(receipt.state_updates?.ledger_update || receipt.summary || '');
    if (!input || !ledger || !Array.isArray(receipt.entity_updates)) return;
    const escapeName = name => String(name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const present = (0, __hordeExtractPorts__.sessionNpcs)(world, sess).filter(npc => sess.entityStates?.[npc.id]?.location === sess.playerLocation
        && (0, __hordeExtractPorts__.isNpcActive)(sess.entityStates?.[npc.id]));
    present.filter(npc => sess.entityStates?.[npc.id]?.followingPlayer === true).forEach(npc => {
        if (receipt.events.some(event => event?.type === 'escort'
            && (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, event.actor_id) === npc.id)) return;
        const escortedName = escapeName(npc.name);
        const patch = receipt.entity_updates.find(update =>
            (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, update?.entity_id || update?.actor_id) === npc.id);
        if (!patch || patch.location_id && patch.location_id !== sess.playerLocation
            || !Array.isArray(patch.interacting_with)
            || patch.interacting_with.some(ref => (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, ref) === 'player')) return;
        present.filter(recipient => recipient.id !== npc.id).forEach(recipient => {
            const recipientName = escapeName(recipient.name);
            const handoff = new RegExp(`\\bI\\s+(?:bring|brought|return|returned|deliver|delivered|hand\\s+over|handed\\s+over|leave|left)\\s+${escortedName}\\s+(?:back\\s+)?(?:to|with)\\s+${recipientName}\\b`, 'i');
            const committed = new RegExp(`\\b(?:brought|returned|delivered|handed\\s+over|left)\\s+${escortedName}\\s+(?:back\\s+)?(?:to|with)\\s+${recipientName}\\b`, 'i');
            if (!handoff.test(input) || !committed.test(ledger)
                || !patch.interacting_with.some(ref => (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, ref) === recipient.id)
                || !new RegExp(`\\b${recipientName}\\b`, 'i').test(String(patch.activity || ''))) return;
            receipt.events.push({ type: 'escort', actor_id: npc.id, target_id: 'player',
                action: 'leave', status: 'completed', participants: ['player', recipient.id],
                evidence: ledger.slice(0, 400) });
        });
    });
}

function validateWorldTurnReceipt(world, sess, rawReceipt, context = {}) {
    const receipt = (0, __hordeExtractPorts__.normalizeWorldTurnReceipt)(world, sess, rawReceipt);
    // Exit-button travel is already an atomic engine receipt before the
    // arrival look. Some models echo that just-completed leg in their look
    // receipt, which would otherwise force a second model repair call and can
    // stall the scene. Strip only the exact duplicate from the immediately
    // preceding engine_travel checkpoint; never forgive a different route.
    const priorArrival = context.precommittedArrival;
    if (priorArrival?.to === sess.playerLocation
        && receipt.scene.player_location_id === sess.playerLocation) {
        const playerMoves = receipt.events.filter(event => event?.type === 'movement'
            && event?.status === 'completed' && String(event.actor_id || '').toLowerCase() === 'player');
        const exactEcho = playerMoves.length === 1
            && (!(playerMoves[0].from_location_id || playerMoves[0].from)
                || (0, __hordeExtractPorts__.getLocationRef)(world, playerMoves[0].from_location_id || playerMoves[0].from)?.id === priorArrival.from)
            && (!playerMoves[0].movement_mode || playerMoves[0].movement_mode === 'voluntary')
            && !playerMoves[0].caused_by_actor_id
            && (0, __hordeExtractPorts__.getLocationRef)(world, playerMoves[0].to_location_id || playerMoves[0].to || playerMoves[0].location_id)?.id === priorArrival.to;
        if (!playerMoves.length || exactEcho) {
            if (exactEcho) receipt.events = receipt.events.filter(event => event !== playerMoves[0]);
            receipt.scene.player_location_changed = false;
        }
    }
    if (!context.engineScene) {
        (0, __hordeExtractPorts__.recoverActorScopedWorldAttempt)(receipt, context);
        (0, __hordeExtractPorts__.recoverActorScopedWorldPickup)(world, sess, receipt, context);
        (0, __hordeExtractPorts__.recoverWorldRestraintRelease)(world, sess, receipt, context);
        (0, __hordeExtractPorts__.recoverWorldEscortHandoff)(world, sess, receipt, context);
    }
    const acceptedEvents = [];
    const rejectedEvents = [];
    const informationalEvents = [];
    const entityPatches = [];
    const projectedNpcConditions = new Map();
    let projectedPlayerConditions = Array.isArray(sess.playerState?.conditions)
        ? [...sess.playerState.conditions] : [];
    const legacyArgs = { ...receipt.state_updates };
    // A provider can return syntactically valid JSON containing invented
    // fields (for example player_health or inventory_updates). Ignoring those
    // fields while accepting its prose makes a completed action appear to
    // persist when it did not. Treat unhandled mutations as a rejected receipt
    // so the caller can repair or stop the turn visibly.
    const knownStateKeys = new Set((0, __hordeExtractPorts__.ENGINE_STATE_KEYS));
    const arrayStateKeys = new Set([
        'location_introduced', 'location_state_updates', 'npc_moves', 'capability_progress',
        'transactions', 'checks', 'player_condition_updates', 'inventory_add',
        'inventory_remove', 'npc_observations', 'npc_introduced', 'npc_goal_updates', 'access_grants',
        'npc_disposition_changes', 'npc_relationship_updates', 'npc_status_changes',
        'schedule_updates', 'world_events', 'faction_updates', 'economy_updates',
        'player_preference_updates', 'threads_update', 'quests_update'
    ]);
    const objectStateKeys = new Set(['stat_changes', 'player_identity_update']);
    Object.entries(legacyArgs).forEach(([key, value]) => {
        if (!knownStateKeys.has(key)) {
            rejectedEvents.push({ index: -1, type: 'state_update', reason: 'unsupported_state_update',
                actor_id: '', detail: key.slice(0, 120) });
        } else if ((arrayStateKeys.has(key) && !Array.isArray(value))
            || (objectStateKeys.has(key) && !isPlainObject(value))) {
            rejectedEvents.push({ index: -1, type: 'state_update', reason: 'invalid_state_update_shape',
                actor_id: '', detail: key.slice(0, 120) });
        }
    });
    const receiptRoot = isPlainObject(rawReceipt?.receipt) ? rawReceipt.receipt : rawReceipt;
    const allowedRootKeys = new Set(['receipt', 'version', 'turn_id', 'turn_summary', 'summary', 'action_resolution',
        'scene', 'events', 'entity_updates', 'state_updates', ...(0, __hordeExtractPorts__.ENGINE_STATE_KEYS)]);
    if (isPlainObject(receiptRoot)) Object.keys(receiptRoot).forEach(key => {
        if (!allowedRootKeys.has(key)) rejectedEvents.push({ index: -1, type: 'receipt',
            reason: 'unsupported_receipt_field', actor_id: '', detail: key.slice(0, 120) });
    });
    const introducedActors = (0, __hordeExtractPorts__.prepareWorldIntroducedActors)(world, sess, legacyArgs.npc_introduced, receipt.turn_id);
    if (Array.isArray(legacyArgs.npc_introduced)) legacyArgs.npc_introduced = introducedActors;
    const resolveReceiptActor = ref => {
        const existing = (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, ref);
        if (existing) return existing;
        const key = String(ref || '').toLowerCase().replace(/^(?:npc|ent)[_-]/, '')
            .replace(/[^a-z0-9]/g, '');
        if (!key) return null;
        const matches = introducedActors.filter(npc => {
            const id = npc.id.toLowerCase().replace(/^(?:npc|ent)[_-]/, '').replace(/[^a-z0-9]/g, '');
            const name = npc.name.toLowerCase().replace(/^(?:agent|officer|dr|doctor|mr|mrs|ms)\.?\s+/, '')
                .replace(/[^a-z0-9]/g, '');
            return key === id || key === name;
        });
        return matches.length === 1 ? matches[0].id : null;
    };
    const modules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world).modules;
    // A naked location_id was the source of actor confusion. It is never
    // committed; only an accepted player movement event may set this field.
    for (const field of ['location_id', 'npc_moves', 'outfit_update',
        'inventory_add', 'inventory_remove', 'player_condition_updates']) {
        if (legacyArgs[field] !== undefined && legacyArgs[field] !== null
            && (!Array.isArray(legacyArgs[field]) || legacyArgs[field].length > 0)) {
            rejectedEvents.push({ index: -1, type: 'state_update',
                reason: 'unscoped_actor_mutation', actor_id: '', detail: field });
        }
    }
    delete legacyArgs.location_id;
    delete legacyArgs.npc_moves;
    // These mutate the player but carry no actor in the legacy shape. Require
    // their actor-scoped canonical events; deterministic commerce/check
    // reducers remain specialized engine operations.
    delete legacyArgs.outfit_update;
    delete legacyArgs.inventory_add;
    delete legacyArgs.inventory_remove;
    delete legacyArgs.player_condition_updates;

    const reject = (index, event, reason, detail = '') => {
        rejectedEvents.push({
            index, reason, detail: String(detail || '').slice(0, 240),
            type: String(event?.type || 'unknown').slice(0, 60),
            actor_id: String(event?.actor_id || '').slice(0, 120)
        });
    };
    const acceptedNpcMoves = [];
    const currentFrame = (0, __hordeExtractPorts__.buildWorldSceneFrame)(world, sess);
    const projectedLocations = new Map([['player', String(sess.playerLocation || '')]]);
    (0, __hordeExtractPorts__.sessionNpcs)(world, sess).forEach(npc => {
        projectedLocations.set(npc.id, String(sess.entityStates?.[npc.id]?.location || ''));
    });
    introducedActors.forEach(npc => projectedLocations.set(npc.id, String(sess.playerLocation || '')));
    const playerStart = String(context.playerStartLocationId || currentFrame.player_location_id);
    const committedDestination = String(context.committedPlayerDestinationId || '');
    const authorizedRoute = context.playerMovementAuthorized && context.authorizedPlayerDestinationId
        ? (0, __hordeExtractPorts__.findWorldTravelPath)(typeof (0, __hordeExtractPorts__.worldForSession) === 'function' ? (0, __hordeExtractPorts__.worldForSession)(world, sess) : world,
            playerStart, context.authorizedPlayerDestinationId, { session: sess, onFoot:true }) || [] : [];
    const authorizedWaypoints = new Set(Array.isArray(context.authorizedPlayerWaypointIds)
        ? context.authorizedPlayerWaypointIds : []);
    // A precommitted player route may still be described as individual legs
    // in the model receipt; validate those legs against the original start.
    let projectedPlayerRouteLocation = committedDestination ? playerStart : sess.playerLocation;
    const introducedLocations = (Array.isArray(legacyArgs.location_introduced)
        ? legacyArgs.location_introduced : []).map((item, index) => ({
        id: String(item?.id || `loc_turn_${Math.max(1, parseInt(sess.turnCount) || 1)}_${index + 1}`)
            .replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100),
        name: String(item?.name || '').trim(),
        connects_to: item?.connects_to,
        raw: item
    })).filter(item => item.name);
    if (introducedLocations.length) {
        legacyArgs.location_introduced = introducedLocations.map(item => ({ ...item.raw, id: item.id }));
    }
    const resolveProposedLocation = ref => {
        const known = (0, __hordeExtractPorts__.getLocationRef)(world, ref);
        if (known) return { location: known, introduced: false };
        const query = String(ref || '').trim().toLowerCase();
        const proposed = introducedLocations.find(item =>
            item.id.toLowerCase() === query || item.name.toLowerCase() === query);
        return proposed ? { location: proposed, introduced: true } : { location: null, introduced: false };
    };

    // Compatible models commonly turn a display name such as "Marsh Causeway"
    // into a guessed id like "marsh_causeway". Accept that only when it maps
    // to one unambiguous location, then store the canonical id. An unknown
    // target must fail the whole receipt, not silently discard a narrated
    // lasting hazard while showing the player that it happened.
    const resolveUpdateLocation = ref => {
        const direct = resolveProposedLocation(ref).location;
        if (direct) return direct;
        const slug = value => String(value || '').trim().toLowerCase()
            .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        const query = slug(ref);
        if (!query) return null;
        const visible = (typeof (0, __hordeExtractPorts__.worldForSession) === 'function' ? (0, __hordeExtractPorts__.worldForSession)(world, sess) : world).locations || [];
        const matches = [...visible, ...introducedLocations].filter(location =>
            slug(location.id) === query || slug(location.name) === query);
        return matches.length === 1 ? matches[0] : null;
    };
    (Array.isArray(legacyArgs.location_state_updates) ? legacyArgs.location_state_updates : [])
        .forEach((update, index) => {
            const location = resolveUpdateLocation(update?.location_id);
            if (!location) reject(index, update, 'unknown_location_state_target', update?.location_id || '(missing)');
            else update.location_id = location.id;
        });
    (Array.isArray(legacyArgs.world_events) ? legacyArgs.world_events : [])
        .forEach((update, index) => {
            if (!update?.location_id) {
                if (update?.condition_on_trigger) reject(index, update,
                    'condition_requires_location', update.title || update.id || '(unnamed event)');
                return;
            }
            const location = resolveUpdateLocation(update.location_id);
            if (!location) reject(index, update, 'unknown_world_event_location', update.location_id);
            else update.location_id = location.id;
        });

    receipt.events.forEach((rawEvent, index) => {
        const event = isPlainObject(rawEvent) ? rawEvent : {};
        const type = (0, __hordeExtractPorts__.WORLD_TURN_EVENT_TYPES).includes(event.type) ? event.type : 'other';
        if (!(0, __hordeExtractPorts__.WORLD_TURN_EVENT_TYPES).includes(event.type)) {
            reject(index, event, 'unsupported_event_type', event.type || '(missing type)');
            return;
        }
        if (!['intended', 'attempted', 'in_progress', 'completed', 'cancelled', 'failed'].includes(event.status)) {
            reject(index, event, 'invalid_event_status', event.status || '(missing status)');
            return;
        }
        if (type === 'other' && /\b(?:pick\s*up|collect|gain|consume|drink|heal|hurt|injur|pay|receive|escort|free|rescue)\b/i
            .test(String(event.action || ''))) {
            reject(index, event, 'durable_action_requires_typed_event', event.action);
            return;
        }
        const actorId = resolveReceiptActor(event.actor_id);
        const status = event.status;
        const base = {
            id: String(event.id || `${receipt.turn_id}_event_${index + 1}`).slice(0, 120),
            type, actor_id: actorId, status,
            participants: (Array.isArray(event.participants) ? event.participants : [])
                .map(ref => resolveReceiptActor(ref)).filter(Boolean).slice(0, 20),
            witnessed_by: (Array.isArray(event.witnessed_by) ? event.witnessed_by : [])
                .map(ref => resolveReceiptActor(ref)).filter(Boolean).slice(0, 40),
            evidence: String(event.evidence || '').slice(0, 400),
            cause: String(event.cause || event.reason || '').slice(0, 300)
        };
        if (!actorId && !['time', 'environment', 'other'].includes(type)) {
            reject(index, event, 'unknown_actor', event.actor_id);
            return;
        }

        if (type === 'movement') {
            const fromLoc = (0, __hordeExtractPorts__.getLocationRef)(world, event.from_location_id || event.from);
            const proposedDestination = resolveProposedLocation(event.to_location_id || event.to || event.location_id);
            const toLoc = proposedDestination.location;
            const movement = {
                ...base,
                from_location_id: fromLoc?.id || '',
                to_location_id: toLoc?.id || '',
                explore: actorId !== 'player' && event.explore === true,
                movement_mode: ['voluntary', 'forced', 'carried', 'vehicle', 'fall', 'teleport']
                    .includes(event.movement_mode) ? event.movement_mode : 'voluntary',
                caused_by_actor_id: (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, event.caused_by_actor_id)
            };
            if (!toLoc) {
                reject(index, event, 'unknown_destination', event.to_location_id || event.to);
                return;
            }
            if (status !== 'completed') {
                informationalEvents.push(movement);
                return;
            }
            // A voluntary in-room reposition is presentation. Accept it as
            // informational only when both IDs match the actor's current cell.
            if (movement.movement_mode === 'voluntary' && !movement.caused_by_actor_id
                && !event.caused_by_actor_id && fromLoc?.id === toLoc.id
                && projectedLocations.get(actorId) === toLoc.id) {
                informationalEvents.push({ ...movement, status: 'in_progress' });
                return;
            }
            if (introducedActors.some(npc => npc.id === actorId)) {
                // A newly named stranger has no prior entity state. Their
                // introduction already anchors them in the current scene;
                // a model's separate "arrived from the road" movement event
                // is redundant, not evidence of an existing actor teleporting.
                // Keep strict movement validation for every known NPC.
                if (toLoc.id !== sess.playerLocation) {
                    reject(index, event, 'introduced_actor_outside_scene', toLoc.id);
                }
                return;
            }
            if (toLoc.vehicleLine || fromLoc?.vehicleLine || sess.vehicleTrip &&
                (actorId==='player'||sess.entityStates?.[actorId]?.location===sess.vehicleTrip.cabinId)) {
                reject(index,event,'vehicle_interior','Board or get out at a mapped stop.');
                return;
            }
            if (actorId === 'player') {
                const alreadyCommitted = !!committedDestination && toLoc.id === committedDestination;
                const playerIntentMatch = !!context.playerMovementAuthorized
                    && (!context.authorizedPlayerDestinationId || authorizedRoute.includes(toLoc.id)
                        || authorizedWaypoints.has(toLoc.id));
                const forced = movement.movement_mode !== 'voluntary'
                    && movement.caused_by_actor_id && movement.cause;
                if (!alreadyCommitted && !playerIntentMatch && !forced) {
                    reject(index, event, 'player_movement_not_authorized',
                        'No matching player movement intent or explicit forced-movement cause.');
                    return;
                }
                const routeOrigin = projectedPlayerRouteLocation;
                if (fromLoc && fromLoc.id !== routeOrigin) {
                    reject(index, event, 'player_origin_mismatch', `${routeOrigin} ≠ ${fromLoc.id}`);
                    return;
                }
                if (!proposedDestination.introduced && routeOrigin !== toLoc.id && !(0, __hordeExtractPorts__.findWorldTravelPath)(typeof (0, __hordeExtractPorts__.worldForSession) === 'function' ? (0, __hordeExtractPorts__.worldForSession)(world, sess) : world, routeOrigin, toLoc.id, { session: sess, onFoot:true })
                    && movement.movement_mode !== 'teleport') {
                    reject(index, event, 'unreachable_player_destination', `${routeOrigin} → ${toLoc.id}`);
                    return;
                }
                if (!committedDestination && sess.playerLocation !== toLoc.id) legacyArgs.location_id = toLoc.id;
                projectedPlayerRouteLocation = toLoc.id;
                projectedLocations.set('player', toLoc.id);
                acceptedEvents.push(movement);
                return;
            }
            const npcState = sess.entityStates?.[actorId];
            if (!npcState || !(0, __hordeExtractPorts__.isNpcActive)(npcState)) {
                reject(index, event, 'inactive_or_missing_actor', actorId);
                return;
            }
            const projectedNpcSession = { ...sess, entityStates: { ...sess.entityStates,
                [actorId]: { ...npcState,
                    location: projectedLocations.get(actorId) || npcState.location } } };
            if (!proposedDestination.introduced && !(0, __hordeExtractPorts__.worldNpcCanMove)(world, projectedNpcSession, actorId, toLoc.id, movement.movement_mode === 'teleport', movement.explore)) {
                reject(index, event, 'npc_access_denied', 'The actor has no permitted route to this place.');
                return;
            }
            const declaredSkip = Math.max(0, Math.min(14400, parseInt(receipt.state_updates.time_skip_minutes) || 0),
                ...receipt.events.filter(item => item?.type === 'time' && item.status === 'completed')
                    .map(item => Math.max(0, Math.min(14400, parseInt(item.minutes_elapsed ?? item.minutes) || 0))));
            const clock = (0, __hordeExtractPorts__.getWorldTimeData)(world, sess);
            if (npcState.journey && movement.movement_mode !== 'teleport'
                && (npcState.journey.destinationId !== toLoc.id
                    || npcState.journey.arrivalMinute > clock.currentTotalMinutes + declaredSkip)) {
                reject(index, event, 'actor_in_transit', 'This journey has not reached its destination.');
                return;
            }
            const actualFrom = (0, __hordeExtractPorts__.getLocationRef)(world, projectedNpcSession.entityStates[actorId].location
                || npcState.journey?.originId);
            if (fromLoc && actualFrom && fromLoc.id !== actualFrom.id) {
                reject(index, event, 'actor_origin_mismatch', `${actualFrom.id} ≠ ${fromLoc.id}`);
                return;
            }
            if (!proposedDestination.introduced && actualFrom && actualFrom.id !== toLoc.id
                && !(0, __hordeExtractPorts__.findWorldTravelPath)(typeof (0, __hordeExtractPorts__.worldForSession) === 'function' ? (0, __hordeExtractPorts__.worldForSession)(world, projectedNpcSession) : world, actualFrom.id, toLoc.id, { npcId: actorId, session: projectedNpcSession, explore: movement.explore })
                && movement.movement_mode !== 'teleport') {
                reject(index, event, 'unreachable_npc_destination', `${actualFrom.id} → ${toLoc.id}`);
                return;
            }
            if (!npcState.journey && actualFrom && !proposedDestination.introduced && movement.movement_mode !== 'teleport') {
                const view = (0, __hordeExtractPorts__.worldForSession)(world, projectedNpcSession);
                const route = (0, __hordeExtractPorts__.findWorldTravelPath)(view, actualFrom.id, toLoc.id, { npcId: actorId, session: projectedNpcSession, explore: movement.explore });
                if (route && (0, __hordeExtractPorts__.getWorldPathTravelTime)(view, route, projectedNpcSession, actorId) > declaredSkip + clock.timeStep) {
                    reject(index, event, 'insufficient_travel_time', 'Record the elapsed journey time before claiming arrival.');
                    return;
                }
            }
            acceptedNpcMoves.push({
                npc_id: actorId,
                target_location_id: toLoc.id,
                reason: movement.cause,
                explore: movement.explore
            });
            projectedLocations.set(actorId, toLoc.id);
            acceptedEvents.push({ ...movement, from_location_id: actualFrom?.id || movement.from_location_id });
            return;
        }

        if (type === 'escort') {
            const action = String(event.action || '').toLowerCase();
            const npcState = sess.entityStates?.[actorId];
            if (actorId === 'player' || !npcState || !(0, __hordeExtractPorts__.isNpcActive)(npcState)) {
                reject(index, event, 'invalid_escort_actor', event.actor_id);
                return;
            }
            if (!['join', 'leave', 'stop'].includes(action)
                || (resolveReceiptActor(event.target_id) !== 'player' && !base.participants.includes('player'))) {
                reject(index, event, 'invalid_escort_event', 'Name the NPC actor, player target, and join/leave action.');
                return;
            }
            if (status !== 'completed') {
                informationalEvents.push({ ...base, action });
                return;
            }
            if (action === 'join' && (npcState.location !== sess.playerLocation || npcState.journey)) {
                reject(index, event, 'escort_actor_not_present', actorId);
                return;
            }
            if (!base.evidence) {
                reject(index, event, 'missing_escort_evidence', 'The NPC must explicitly agree or stop accompanying the player.');
                return;
            }
            entityPatches.push({ entity_id: actorId, hasFollowingPlayer: true,
                followingPlayer: action === 'join' });
            acceptedEvents.push({ ...base, action: action === 'stop' ? 'leave' : action,
                target_id: 'player' });
            return;
        }

        if (status !== 'completed') {
            informationalEvents.push(base);
            return;
        }
        if (type === 'time') {
            const minutes = Math.max(0, Math.min(14400, parseInt(event.minutes_elapsed ?? event.minutes) || 0));
            if (minutes) legacyArgs.time_skip_minutes = Math.max(parseInt(legacyArgs.time_skip_minutes) || 0, minutes);
            acceptedEvents.push({ ...base, minutes_elapsed: minutes });
            return;
        }
        if (type === 'outfit') {
            const outfit = String(event.outfit || event.current_outfit || event.value || '').trim().slice(0, 240);
            if (!outfit) {
                reject(index, event, 'missing_outfit');
                return;
            }
            if (actorId === 'player') legacyArgs.outfit_update = outfit;
            else entityPatches.push({ entity_id: actorId, outfit });
            acceptedEvents.push({ ...base, outfit });
            return;
        }
        if (type === 'activity' || type === 'interaction') {
            entityPatches.push({
                entity_id: actorId,
                activity: String(event.activity || event.action || '').slice(0, 180),
                interacting_with: base.participants
            });
            acceptedEvents.push(base);
            return;
        }
        if (type === 'inventory' && actorId === 'player') {
            if (!modules.inventory) {
                reject(index, event, 'module_disabled', 'inventory');
                return;
            }
            const item = String(event.item || '').trim().slice(0, 160);
            const action = String(event.action || '').toLowerCase();
            if (!item || !['add', 'gain', 'take', 'remove', 'lose', 'consume', 'give', 'drop'].includes(action)) {
                reject(index, event, 'invalid_inventory_event',
                    'Inventory events require item and action. Use action:add for a completed receipt of an item, or remove/consume/give/drop when losing it. An offer alone is not a completed transfer.');
                return;
            }
            if (['add', 'gain', 'take'].includes(action)
                && typeof context.narrativeText === 'string' && context.narrativeText.trim()
                && ((0, __hordeExtractPorts__.worldPlayerRefusedItem)(context.playerInput, item)
                    || (!(context.engineScene && (context.resolvedPhysicalPassages || []).includes(event.evidence))
                        && !(0, __hordeExtractPorts__.worldCompletedPlayerInventoryGain)(context.narrativeText, item,
                            context.playerInput, world, sess)))) {
                reject(index, event, 'inventory_gain_not_completed',
                    'An offer or held-out item is not in the player’s inventory until a completed transfer is narrated.');
                return;
            }
            const key = ['add', 'gain', 'take'].includes(action) ? 'inventory_add' : 'inventory_remove';
            legacyArgs[key] = [...(Array.isArray(legacyArgs[key]) ? legacyArgs[key] : []), item];
            acceptedEvents.push({ ...base, action, item });
            return;
        }
        if (type === 'condition') {
            if (!modules.conditions) {
                reject(index, event, 'module_disabled', 'conditions');
                return;
            }
            const condition = String(event.condition || event.value || '').trim().slice(0, 120);
            const action = ['remove', 'clear', 'recover'].includes(String(event.action || '').toLowerCase())
                ? 'remove' : 'add';
            if (!condition) {
                reject(index, event, 'missing_condition',
                    'A condition event needs a named lasting condition. For removal, use an exact existing condition of this actor; otherwise omit this event or record the physical interaction/activity without claiming the condition ended.');
                return;
            }
            const current = actorId === 'player' ? projectedPlayerConditions
                : projectedNpcConditions.get(actorId)
                    || (Array.isArray(sess.entityStates?.[actorId]?.conditions)
                        ? sess.entityStates[actorId].conditions : []);
            if (action === 'remove' && !current.some(value =>
                value.toLowerCase() === condition.toLowerCase())) {
                reject(index, event, 'unknown_condition',
                    `No recorded condition named ${condition} exists for this actor.`);
                return;
            }
            if (actorId === 'player') {
                legacyArgs.player_condition_updates = [
                    ...(Array.isArray(legacyArgs.player_condition_updates) ? legacyArgs.player_condition_updates : []),
                    { condition, action }
                ];
                projectedPlayerConditions = action === 'add'
                    ? [...new Set([...current, condition])]
                    : current.filter(value => value.toLowerCase() !== condition.toLowerCase());
            } else {
                // Patches are applied only after the entire receipt validates.
                // Fold this actor's events in order rather than deriving every
                // patch from the same pre-turn array and losing earlier changes.
                const next = action === 'add'
                    ? [...new Set([...current, condition])]
                    : current.filter(value => value.toLowerCase() !== condition.toLowerCase());
                projectedNpcConditions.set(actorId, next);
                entityPatches.push({ entity_id: actorId, conditions: next, has_conditions: true });
            }
            acceptedEvents.push({ ...base, action, condition });
            return;
        }
        if (type === 'relationship') {
            if (!modules.relationships) {
                reject(index, event, 'module_disabled', 'relationships');
                return;
            }
            const targetId = (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, event.target_id);
            const change = Math.max(-30, Math.min(30, Number(event.change) || 0));
            if (!targetId || !change || targetId === actorId) {
                reject(index, event, 'invalid_relationship_event');
                return;
            }
            if (actorId !== 'player' && targetId === 'player') {
                legacyArgs.npc_disposition_changes = [
                    ...(Array.isArray(legacyArgs.npc_disposition_changes) ? legacyArgs.npc_disposition_changes : []),
                    { npc_id: actorId, change, reason: base.cause }
                ];
            } else if (actorId !== 'player' && targetId !== 'player') {
                legacyArgs.npc_relationship_updates = [
                    ...(Array.isArray(legacyArgs.npc_relationship_updates) ? legacyArgs.npc_relationship_updates : []),
                    { source_npc_id: actorId, target_npc_id: targetId, change,
                        label: String(event.label || '').slice(0, 80), reason: base.cause }
                ];
            } else {
                reject(index, event, 'player_feelings_not_engine_controlled');
                return;
            }
            acceptedEvents.push({ ...base, target_id: targetId, change, label: String(event.label || '').slice(0, 80) });
            return;
        }
        if (type === 'observation' && actorId !== 'player') {
            const observation = String(event.observation || event.fact || '').trim().slice(0, 400);
            const revealedPlace = event.place_id ? (0, __hordeExtractPorts__.getLocationRef)((0, __hordeExtractPorts__.worldForSession)(world, sess), event.place_id) : null;
            if (event.place_id && !revealedPlace) { reject(index, event, 'unknown_discovered_place', event.place_id); return; }
            if (revealedPlace) {
                const sourceId = (0, __hordeExtractPorts__.resolveWorldActorId)(world, sess, event.source_npc_id);
                const recipientLocation = sess.entityStates?.[actorId]?.location;
                const sourcePresent = sourceId === 'player'
                    ? recipientLocation === sess.playerLocation
                    : !!sourceId && !!recipientLocation && sess.entityStates?.[sourceId]?.location === recipientLocation;
                const sourceKnows = sourceId === 'player' || (sourceId && globalThis.HordeWorldLore?.placeAwareness(
                    (0, __hordeExtractPorts__.worldForSession)(world, sess), sourceId, revealedPlace.id, sess).known);
                const saidByPlayer = sourceId !== 'player' || [revealedPlace.id, revealedPlace.name].some(label =>
                    label && String(context.playerInput || '').toLowerCase().includes(String(label).toLowerCase()));
                const narrated = [revealedPlace.id, revealedPlace.name].some(label => label &&
                    String(context.narrativeText || '').toLowerCase().includes(String(label).toLowerCase()));
                if (event.source_type !== 'told' || !sourcePresent || !sourceKnows || !saidByPlayer || !narrated || !base.evidence) {
                    reject(index, event, 'unverified_place_disclosure', 'A present source who knows the place must explicitly tell this NPC.');
                    return;
                }
            }
            if (observation) {
                legacyArgs.npc_observations = [...(Array.isArray(legacyArgs.npc_observations) ? legacyArgs.npc_observations : []),
                    {
                        npc_id: actorId,
                        observation,
                        source_type: event.source_type || (base.witnessed_by.includes(actorId) ? 'witnessed' : 'told'),
                        source_npc_id: event.source_npc_id || '',
                        confidence: event.confidence,
                        visibility: event.visibility || 'private',
                        contradicted: event.contradicted === true,
                        allowed_to_share: event.allowed_to_share !== false
                    }];
            }
            acceptedEvents.push({ ...base, observation, ...(revealedPlace ? { place_id: revealedPlace.id } : {}) });
            return;
        }
        if (type === 'status' && actorId !== 'player') {
            const rawStatus = event.next_status ?? event.value;
            const nextStatus = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : '';
            if (!['alive', 'dead', 'gone'].includes(nextStatus)) {
                reject(index, event, 'invalid_status', `next_status=${String(rawStatus ?? '(missing)').slice(0, 80)}; allowed: alive, dead, gone`);
                return;
            }
            legacyArgs.npc_status_changes = [...(Array.isArray(legacyArgs.npc_status_changes) ? legacyArgs.npc_status_changes : []),
                { npc_id: actorId, status: nextStatus, cause: base.cause }];
            if (nextStatus !== 'alive') entityPatches.push({ entity_id: actorId,
                hasFollowingPlayer: true, followingPlayer: false });
            acceptedEvents.push({ ...base, next_status: nextStatus });
            return;
        }
        // Specialized reducers still receive their established state fields via
        // state_updates. The event remains canonical evidence and provenance.
        acceptedEvents.push(base);
    });

    (Array.isArray(legacyArgs.access_grants) ? legacyArgs.access_grants : []).forEach((change, index) => {
        const giver = resolveReceiptActor(change?.grantor_npc_id);
        const recipient = resolveReceiptActor(change?.recipient_npc_id);
        const place = (0, __hordeExtractPorts__.getLocationRef)((0, __hordeExtractPorts__.worldForSession)(world, sess), change?.location_id);
        const witnessed = acceptedEvents.some(event => event.type === 'interaction'
            && event.status === 'completed' && event.actor_id === giver
            && event.participants.includes(recipient) && event.evidence);
        const narrative = String(context.narrativeText || '').toLowerCase();
        const mentionedPlace = place && [place.id, place.name].some(label => label && narrative.includes(String(label).toLowerCase()));
        const describedTransfer = /\b(?:grant|share|permission|access|erlaub|berechtig|zutritt|widerruf|revok)\w*\b/i.test(narrative);
        if (!giver || !recipient || !place || !witnessed || !mentionedPlace || !describedTransfer)
            rejectedEvents.push({ index, type: 'access_grants', reason: 'unverified_access_transfer', actor_id: giver || '',
                detail: 'A completed interaction and narrative evidence of the permission transfer are required.' });
    });

    receipt.entity_updates.forEach((rawPatch, index) => {
        const patch = isPlainObject(rawPatch) ? rawPatch : {};
        const allowedPatchKeys = new Set(['entity_id', 'actor_id', 'location_id', 'activity',
            'interacting_with', 'outfit', 'conditions']);
        Object.keys(patch).forEach(key => {
            if (!allowedPatchKeys.has(key)) rejectedEvents.push({ index, type: 'entity_update',
                reason: 'unsupported_entity_update', actor_id: String(patch.entity_id || patch.actor_id || ''),
                detail: key.slice(0, 120) });
        });
        const actorId = resolveReceiptActor(patch.entity_id || patch.actor_id);
        if (!actorId) {
            rejectedEvents.push({ index, type: 'entity_update', reason: 'unknown_actor', actor_id: String(patch.entity_id || '') });
            return;
        }
        const assertedLocation = (0, __hordeExtractPorts__.getLocationRef)(world, patch.location_id);
        const actualLocation = resolveProposedLocation(projectedLocations.get(actorId)).location;
        if (patch.location_id && (!assertedLocation || assertedLocation.id !== actualLocation?.id)) {
            rejectedEvents.push({
                index, type: 'entity_update', reason: 'location_assertion_mismatch',
                actor_id: actorId, detail: `${actualLocation?.id || 'unknown'} ≠ ${patch.location_id}`
            });
        }
        entityPatches.push({
            entity_id: actorId,
            activity: String(patch.activity || '').slice(0, 180),
            interacting_with: (Array.isArray(patch.interacting_with) ? patch.interacting_with : [])
                .map(ref => resolveReceiptActor(ref)).filter(Boolean).slice(0, 20),
            outfit: String(patch.outfit || '').slice(0, 240),
            conditions: (Array.isArray(patch.conditions) ? patch.conditions : [])
                .map(value => String(value || '').slice(0, 120)).filter(Boolean).slice(0, 30),
            has_conditions: Array.isArray(patch.conditions)
        });
    });
    if (acceptedNpcMoves.length) legacyArgs.npc_moves = acceptedNpcMoves;

    if (context.engineScene) {
        receipt.scene.player_location_id = projectedLocations.get('player') || sess.playerLocation;
        receipt.scene.player_location_changed = receipt.scene.player_location_id !== playerStart;
    }
    const assertedPlayerLocation = resolveProposedLocation(receipt.scene.player_location_id).location;
    if (!receipt.scene.player_location_id) {
        rejectedEvents.push({ index: -1, type: 'scene', reason: 'missing_player_location_assertion', actor_id: 'player' });
    } else {
        const expectedPlayerLocation = projectedLocations.get('player') || sess.playerLocation;
        if (!assertedPlayerLocation || assertedPlayerLocation.id !== expectedPlayerLocation) {
            rejectedEvents.push({
                index: -1, type: 'scene', reason: 'player_location_assertion_mismatch', actor_id: 'player',
                detail: `${expectedPlayerLocation} ≠ ${receipt.scene.player_location_id}`
            });
        }
        const actuallyChanged = expectedPlayerLocation !== playerStart;
        if (receipt.scene.player_location_changed !== actuallyChanged) {
            rejectedEvents.push({
                index: -1, type: 'scene', reason: 'player_location_change_flag_mismatch',
                actor_id: 'player', detail: `asserted ${receipt.scene.player_location_changed}; actual ${actuallyChanged}`
            });
        }
    }

    // A well-formed no-op receipt is still invalid if the accompanying prose
    // unambiguously spends a tracked consumable or injures the player. This is
    // deliberately narrow: questions, dialogue, intentions and descriptions
    // of somebody else's wounds are not authority to mutate state. They also
    // must not be allowed to *pretend* a mutation occurred without a matching
    // canonical event or stat update.
    const narratedText = String(context.narrativeText || '');
    if (narratedText) {
        const sentences = (0, __hordeExtractPorts__.worldNarrativeSentences)(narratedText);
        const playerConsumption = sentences.some((0, __hordeExtractPorts__.worldPlayerConsumptionClaim));
        if (playerConsumption && modules.inventory) {
            const inventoryNames = (Array.isArray(sess.inventory) ? sess.inventory : [])
                .map(item => String(globalThis.HordeRpgMechanics?.itemName(item) || item?.name || item || '').trim())
                .filter(name => name && /\b(?:draught|potion|elixir|medicine|ration|food|drink|meal|pill|dose|water|bread|fruit)\b/i.test(name));
            inventoryNames.forEach(name => {
                if (!sentences.some(sentence => (0, __hordeExtractPorts__.worldPlayerConsumptionClaim)(sentence)
                    && (0, __hordeExtractPorts__.worldConsumptionMentionsItem)(sentence, name, inventoryNames))) return;
                const consumed = acceptedEvents.some(event => event.type === 'inventory'
                    && event.actor_id === 'player'
                    && ['remove', 'lose', 'consume', 'give', 'drop'].includes(event.action)
                    && event.item.toLowerCase() === name.toLowerCase());
                if (!consumed) rejectedEvents.push({ index: -1, type: 'narrative',
                    reason: 'uncommitted_consumable_use', actor_id: 'player', detail: name.slice(0, 120) });
            });
        }
        if (modules.inventory) {
            const itemWord = (0, __hordeExtractPorts__.worldPickupIntentObjectWord)(context.playerInput, world, sess);
            const confirmedPickup = itemWord
                && narratedText.toLowerCase().includes(itemWord)
                && (0, __hordeExtractPorts__.worldCompletedPlayerPickupSentence)(narratedText, itemWord);
            if (confirmedPickup && !acceptedEvents.some(event => event.type === 'inventory'
                && event.actor_id === 'player' && ['add', 'gain', 'take'].includes(event.action)
                && event.item.toLowerCase().includes(itemWord))) {
                rejectedEvents.push({ index: -1, type: 'narrative', reason: 'uncommitted_item_pickup',
                    actor_id: 'player', detail: itemWord.slice(0, 120) });
            }
        }
        const directInjury = sentences.some((0, __hordeExtractPorts__.worldPlayerInjuryClaim));
        if (directInjury && (modules.health || modules.conditions)) {
            const vitalStat = String((0, __hordeExtractPorts__.normalizeWorldGameRules)(world)?.vitalStatId || 'hp');
            const stats = isPlainObject(legacyArgs.stat_changes) ? legacyArgs.stat_changes : {};
            const hpDamage = Number(stats[vitalStat] ?? stats.hp ?? 0) < 0;
            const lastingCondition = acceptedEvents.some(event => event.type === 'condition'
                && event.actor_id === 'player' && event.action === 'add');
            if (!hpDamage && !lastingCondition) rejectedEvents.push({ index: -1, type: 'narrative',
                reason: 'uncommitted_player_injury', actor_id: 'player', detail: 'No damage or condition accompanied narrated injury.' });
        }
    }

    return {
        receipt, legacyArgs, acceptedEvents, informationalEvents, rejectedEvents, entityPatches,
        sceneAssertion: receipt.scene,
        currentFrame
    };
}

function extractInlineWorldTurnReceipt(text) {
    const source = String(text || '');
    const tagged = source.match(/<world_turn_receipt>\s*([\s\S]*?)\s*<\/world_turn_receipt>/i);
    if (tagged) {
        const parsed = (0, __hordeExtractPorts__.unwrapWorldTurnReceipt)(tagged[1].trim()
            .replace(/^<commit_world_turn>\s*/i, '').replace(/\s*<\/commit_world_turn>$/i, ''));
        if (isPlainObject(parsed)) return parsed;
    }
    const bare = (0, __hordeExtractPorts__.unwrapWorldTurnReceipt)(source.trim()
        .replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, ''));
    if (bare) return bare;
    const legacy = (0, __hordeExtractPorts__.extractInlineWorldStatePayload)(source);
    if (legacy) return {
        scene: {},
        events: [],
        entity_updates: [],
        state_updates: legacy,
        summary: 'Legacy state payload recovered.'
    };
    return null;
}

function unwrapWorldTurnReceipt(value) {
    let parsed = typeof value === 'string' ? (0, __hordeExtractPorts__.safeParseJSONRepair)(value) : value;
    for (let depth = 0; depth < 3 && isPlainObject(parsed); depth++) {
        if (['scene_draft_v2', 'scene_draft_v3'].includes(parsed.protocol)) return parsed;
        if (isPlainObject(parsed.scene) && Array.isArray(parsed.events)
            && Array.isArray(parsed.entity_updates)) return parsed;
        const nested = parsed.commit_world_turn ?? parsed.receipt
            ?? parsed.arguments ?? parsed.parameters ?? parsed.args;
        if (!nested || nested === parsed) break;
        parsed = typeof nested === 'string' ? (0, __hordeExtractPorts__.safeParseJSONRepair)(nested) : nested;
    }
    return null;
}

function shouldRepairMissingWorldReceipt(world, command, userInput, narrative) {
    const kernel = (0, __hordeExtractPorts__.normalizeWorldKernelConfig)(world);
    // Every response promises a receipt. A keyword classifier cannot prove
    // that a scene is consequence-free: a "look" or "continue" can introduce
    // a person, injury or clue. Repair all missing receipts unless the creator
    // explicitly disabled repair; the failure boundary below remains honest.
    return !kernel.enabled || kernel.repairMode !== 'never';
}
return { normalizeUnambiguousWorldEventTypes, normalizeWorldTurnReceipt, recoverActorScopedWorldAttempt, worldActionResolutionFailures, canonicalizeWorldCheckNarrativeOutcomes, buildSafeCheckOnlyWorldReceipt, repairWorldSingletonCheckReceipt, worldNarrativeSentences, worldNegatedActionClaim, worldConsumptionClauses, worldPlayerConsumptionClaim, worldItemReferenceMatches, worldConsumptionMentionsItem, worldPlayerInjuryClaim, worldPickupIntentWord, worldPickupIntentObjectWord, worldCompletedPlayerPickupSentence, worldCompletedPlayerInventoryGain, worldPlayerRefusedItem, worldPickupItemCorroborated, recoverActorScopedWorldPickup, recoverWorldRestraintRelease, recoverWorldEscortHandoff, validateWorldTurnReceipt, extractInlineWorldTurnReceipt, unwrapWorldTurnReceipt, shouldRepairMissingWorldReceipt };
}
__hordeExtractRoot__.HordeWorldReceiptValidation = { create };
})(globalThis);
