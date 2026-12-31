/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___) {
function create(__hordeExtractPorts___) {
function openWorldCheckModal() {
    if ((0, __hordeExtractPorts___.worldTurnInProgress) || (0, __hordeExtractPorts___.worldMutationInProgress)) return (0, __hordeExtractPorts___.showToast)('Finish the current World action first.', 'info');
    const world = (0, __hordeExtractPorts___.state).worlds.find(item => item.id === (0, __hordeExtractPorts___.state).activeWorldId);
    const sess = (0, __hordeExtractPorts___.getCurrentWorldSession)();
    if (!world || !sess) return;
    if (!(0, __hordeExtractPorts___.normalizeWorldGameRules)(world).modules.checks) {
        return (0, __hordeExtractPorts___.showToast)('Dice checks are disabled. Enable Dice checks in World Studio → HUD & Stats.', 'info');
    }
    if ((0, __hordeExtractPorts___.normalizePlayerRulesState)(world, sess)?.status === 'dead') {
        return (0, __hordeExtractPorts___.showToast)('Game Over — this timeline cannot roll another action.', 'error');
    }
    const dice = (0, __hordeExtractPorts___.normalizeWorldDiceConfig)(world);
    const pending = (Array.isArray(sess.pendingChecks) ? sess.pendingChecks[0] : null) || sess.pendingCheck;
    const modal = document.getElementById('world-check-modal');
    const label = document.getElementById('world-check-label');
    const stat = document.getElementById('world-check-stat');
    const difficulty = document.getElementById('world-check-difficulty');
    const modifier = document.getElementById('world-check-modifier');
    stat.innerHTML = '<option value="">No stat</option>' + (world.hudConfig?.stats || [])
        .filter(item => (0, __hordeExtractPorts___.worldStatRollConfig)(item).enabled)
        .map(item => `<option value="${(0, __hordeExtractPorts___.escapeHTML)(item.id)}">${(0, __hordeExtractPorts___.escapeHTML)(item.name || item.id)} · ${(0, __hordeExtractPorts___.escapeHTML)(String(sess.playerStats?.[item.id] ?? item.value ?? 0))}</option>`).join('');
    label.value = pending?.label || '';
    stat.value = pending?.stat_id || '';
    difficulty.value = pending?.difficulty || dice.defaultDifficulty;
    modifier.value = pending?.modifier || 0;
    [label, stat, difficulty, modifier].forEach(control => { control.disabled = !!pending; });
    const note = document.getElementById('world-check-pending-note');
    note.classList.toggle('hidden', !pending);
    note.innerHTML = pending
        ? `<strong>The DM requested this check.</strong><br>${(0, __hordeExtractPorts___.escapeHTML)(pending.label)} · d${dice.sides} vs ${(0, __hordeExtractPorts___.escapeHTML)(String(pending.difficulty))}. Its result will be locked into the timeline and survives rerolls.`
        : '<strong>Player-initiated check.</strong> Define an uncertain action before it is narrated. The roll is resolved first, so the DM receives the real result instead of inventing one.';
    document.getElementById('world-check-title').textContent = pending ? 'Resolve requested check' : 'Create a check';
    document.getElementById('confirm-world-check').textContent = `🎲 Roll d${dice.sides} & continue`;
    modal.classList.remove('hidden');
    (0, __hordeExtractPorts___.renderWorldCheckPreview)();
    if (!pending) label.focus();
}

function closeWorldCheckModal() {
    document.getElementById('world-check-modal')?.classList.add('hidden');
}

function worldCheckModifier(world, sess, statId) {
    const dice = (0, __hordeExtractPorts___.normalizeWorldDiceConfig)(world);
    const definition = (world.hudConfig?.stats || []).find(stat => stat.id === statId);
    if (!definition || dice.modifierMode === 'none') return 0;
    const value = Number(sess.playerStats?.[definition.id] ?? definition.value) || 0;
    if (dice.modifierMode === 'ability') return Math.max(-10, Math.min(10, Math.floor((value - 10) / 2)));
    if (dice.modifierMode === 'direct') return Math.max(-10, Math.min(10, Math.trunc(value)));
    const roll = (0, __hordeExtractPorts___.worldStatRollConfig)(definition);
    if (!roll.enabled) return 0;
    let modifier = 0;
    if (roll.mode === 'ability') modifier = Math.floor((value - 10) / 2);
    else if (roll.mode === 'fixed') modifier = Number(roll.fixedModifier) || 0;
    else if (roll.mode === 'direct') modifier = Math.trunc(value / Math.max(1, Number(roll.scale) || 10));
    else {
        const min = Number(definition.min) || 0;
        const max = Number(definition.max);
        if (Number.isFinite(max) && max > 0 && max > min) {
            const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
            modifier = Math.round((ratio * 6) - 3);
        } else {
            modifier = Math.trunc(value / Math.max(1, Number(roll.scale) || 10));
        }
    }
    if (roll.direction === 'lower') modifier *= -1;
    return Math.max(-10, Math.min(10, Math.trunc(modifier)));
}

function worldCheckLooksLikeExitUnlock(label) {
    const words = String(label || '');
    if (/\b(?:chest|box|container|cabinet|safe|satchel|crate|trunk)\b/i.test(words)) return false;
    return /\b(?:pick(?:ing|ed)?|lock[ -]?pick(?:ing|ed)?|unlock(?:ing|ed)?|open(?:ing|ed)?|forc(?:e|ing|ed)|break(?:ing)?|bypass(?:ing|ed)?)\b[^.!?]{0,65}\b(?:gate|door|barrier|latch)\b/i.test(words);
}

function worldManualCheckExitUnlock(world, sess, label) {
    if (!(0, __hordeExtractPorts___.worldCheckLooksLikeExitUnlock)(label)) return null;
    const view = typeof (0, __hordeExtractPorts___.worldForSession) === 'function' ? (0, __hordeExtractPorts___.worldForSession)(world, sess) : world;
    const current = (0, __hordeExtractPorts___.getLocationRef)(view, sess.playerLocation);
    if (!current) return null;
    const candidates = (current.exits || []).filter(exit => exit && typeof exit === 'object'
        && exit.allowCheckUnlock === true
        && !(0, __hordeExtractPorts___.worldExitRequirement)(sess, exit, current.id, '', view).ok
        && (0, __hordeExtractPorts___.resolveWorldExitTarget)(view, exit));
    if (candidates.length !== 1) return null;
    const target = (0, __hordeExtractPorts___.resolveWorldExitTarget)(view, candidates[0]);
    return { exit_unlocks: [{ from_location_id: current.id, to_location_id: target.id }] };
}

function renderWorldCheckPreview() {
    const world = (0, __hordeExtractPorts___.state).worlds.find(item => item.id === (0, __hordeExtractPorts___.state).activeWorldId);
    const sess = (0, __hordeExtractPorts___.getCurrentWorldSession)();
    const preview = document.getElementById('world-check-preview');
    if (!world || !sess || !preview) return;
    const dice = (0, __hordeExtractPorts___.normalizeWorldDiceConfig)(world);
    const pending = (Array.isArray(sess.pendingChecks) ? sess.pendingChecks[0] : null) || sess.pendingCheck;
    const modifiers = __hordeExtractPorts___.worldCheckBonuses(world,sess,{
        stat_id:pending?.stat_id || document.getElementById('world-check-stat')?.value || '',
        capability_id:pending?.capability_id || '',
        modifier:pending?.modifier ?? (parseInt(document.getElementById('world-check-modifier')?.value) || 0)
    });
    const difficulty = Math.max(2, Math.min(dice.sides + 10, Number(pending?.difficulty)
        || parseInt(document.getElementById('world-check-difficulty')?.value) || dice.defaultDifficulty));
    const combined = modifiers.statModifier + modifiers.capabilityModifier
        + modifiers.situationalModifier + modifiers.equipmentModifier;
    preview.innerHTML = `Roll <span class="world-check-result-chip">d${dice.sides}${combined ? `${combined > 0 ? '+' : ''}${combined}` : ''}</span> against <span class="world-check-result-chip">${difficulty}</span>. ${dice.criticals ? `Natural 1/${dice.sides} are critical.` : 'No automatic critical results.'}`;
    const outcome = pending?.on_success || (!pending && (0, __hordeExtractPorts___.worldManualCheckExitUnlock)(world, sess,
        document.getElementById('world-check-label')?.value));
    const opening = outcome?.exit_unlocks?.[0];
    if (opening) {
        const view = typeof (0, __hordeExtractPorts___.worldForSession) === 'function' ? (0, __hordeExtractPorts___.worldForSession)(world, sess) : world;
        const destination = (0, __hordeExtractPorts___.getLocationRef)(view, opening.to_location_id);
        preview.innerHTML += `<br>On success, this opens the mapped exit to ${(0, __hordeExtractPorts___.escapeHTML)(destination?.name || opening.to_location_id)}. On failure, it stays locked.`;
    } else if (!pending && (0, __hordeExtractPorts___.worldCheckLooksLikeExitUnlock)(document.getElementById('world-check-label')?.value)) {
        preview.innerHTML += '<br>This check has no unambiguous authored exit to open. The mapped route will stay locked even on success.';
    }
}

async function resolveWorldCheckFromModal() {
    if ((0, __hordeExtractPorts___.worldTurnInProgress) || (0, __hordeExtractPorts___.worldMutationInProgress)) return;
    const world = (0, __hordeExtractPorts___.state).worlds.find(item => item.id === (0, __hordeExtractPorts___.state).activeWorldId);
    const sess = (0, __hordeExtractPorts___.getCurrentWorldSession)();
    if (!world || !sess) return;
    const linkedCheck = world.kernel?.enabled !== false
        && world.kernel?.sceneDrafts !== false
        && world.kernel?.sceneDraftProtocol === 'scene_draft_v3';
    const heldRollKey = `${world.id}|${sess.id}`;
    const pending = (Array.isArray(sess.pendingChecks) ? sess.pendingChecks[0] : null) || sess.pendingCheck;
    const label = String(pending?.label || document.getElementById('world-check-label')?.value || 'Unspecified check').trim().slice(0, 120);
    if (!label) return (0, __hordeExtractPorts___.showToast)('Describe what is being attempted first.', 'info');
    const dice = (0, __hordeExtractPorts___.normalizeWorldDiceConfig)(world);
    const remembered = linkedCheck ? (0, __hordeExtractPorts___.linkedWorldHeldCheckRolls).get(heldRollKey)
        : sess.uncommittedCheckRoll;
    const matchingRoll = remembered?.turn === (sess.turnCount || 1)
        && remembered?.label === label && (!pending || remembered.id === pending.id)
        && Number.isFinite(Number(remembered.roll));
    const roll = matchingRoll ? Number(remembered.roll) : (0, __hordeExtractPorts___.rollSecureDie)(dice.sides);
    const check = {
        id: pending?.id || (matchingRoll ? remembered.id : `manual_${Math.max(1, sess.turnCount || 1)}_${Date.now()}`),
        label,
        stat_id: pending?.stat_id || document.getElementById('world-check-stat')?.value || '',
        capability_id: pending?.capability_id || '',
        difficulty: pending?.difficulty || parseInt(document.getElementById('world-check-difficulty')?.value) || dice.defaultDifficulty,
        modifier: pending?.modifier ?? (parseInt(document.getElementById('world-check-modifier')?.value) || 0),
        failure_cost: pending?.failure_cost || undefined,
        success_text: pending?.success_text || '',
        failure_text: pending?.failure_text || '',
        ...(pending?.outcome_contract === 'state_delta_v1' ? {outcome_contract:'state_delta_v1'} : {}),
        provided_roll: roll,
        force_resolve: true
    };
    const manualExitOutcome = pending ? null : (0, __hordeExtractPorts___.worldManualCheckExitUnlock)(world, sess, label);
    const rememberRoll = () => {
        const held = { id: check.id, label, roll, turn: sess.turnCount || 1 };
        if (linkedCheck) (0, __hordeExtractPorts___.linkedWorldHeldCheckRolls).set(heldRollKey, held);
        else sess.uncommittedCheckRoll = held;
    };
    let attempt;
    __hordeExtractPorts___.worldMutationInProgress = true;
    try {
        const resolveOn = (world, sess) => (0, __hordeExtractPorts___.attemptWorldStateMutation)(world, sess, () => {
            const checkBefore = check.outcome_contract === 'state_delta_v1' ? (0, __hordeExtractPorts___.worldCheckStateProjection)(sess, world) : null;
            const result = (0, __hordeExtractPorts___.performAuthoritativeChecks)(world, sess, [check],
                { allowProvidedRoll: true, silent: true })[0];
            if (!result || result.pending || result.reason || result.failureCost?.applied === false) {
                return { ok: false, reason: result?.failureCost?.reason || result?.reason || 'unresolved_check' };
            }
            const rawOutcome = result.success ? (pending?.on_success || manualExitOutcome) : pending?.on_failure;
            if (isPlainObject(rawOutcome) && Object.keys(rawOutcome).some(key =>
                !(0, __hordeExtractPorts___.CHECK_GUARDED_ACTION_FIELDS).includes(key))) {
                return { ok: false, reason: 'unsupported_check_outcome_field' };
            }
            const outcome = (0, __hordeExtractPorts___.sanitizeCheckOutcomeActions)(rawOutcome);
            const outcomeResult = outcome ? (0, __hordeExtractPorts___.processStructuredActions)(outcome, world, sess,
                { authorizedCheckOutcome: result.success === true, deferFeedback: true }) : null;
            const failures = [
                ...(outcomeResult?.moduleRejections || []).map(item => item.reason || 'rejected_update'),
                ...(outcomeResult?.inventoryFailures || []).map(item => item.reason || 'inventory_update_failed'),
                ...(outcomeResult?.statResult?.rejected || []).map(item => item.reason || 'stat_update_failed'),
                ...(outcomeResult?.transactionResults || []).filter(item => !item.success).map(item => item.reason || 'transaction_failed'),
                ...(outcomeResult?.capabilityProgressResults || []).filter(item => !item.success).map(item => item.reason || 'capability_update_failed'),
                ...(outcomeResult?.conditionResults || []).filter(item => !item.success).map(item => item.reason || 'condition_update_failed')
            ];
            if (outcomeResult?.movementResult && !outcomeResult.movementResult.ok) {
                failures.push(outcomeResult.movementResult.reason || 'movement_failed');
            }
            if (failures.length) return { ok: false, reason: failures[0] };
            if (checkBefore) (0, __hordeExtractPorts___.settleWorldCheckStateOutcome)(sess, result, checkBefore, world);
            const committed = (0, __hordeExtractPorts___.commitEngineWorldNoOp)(world, sess, 'engine_check_outcome',
                `${result.label}: ${result.success ? 'success' : 'failure'} (${result.total} vs ${result.difficulty}).`);
            if (committed?.audit?.rejected?.length) {
                return { ok: false, reason: committed.audit.rejected[0].reason || 'check_receipt_rejected' };
            }
            const combinedModifier = result.total - result.roll;
            const modifierText = combinedModifier
                ? ` + modifiers ${combinedModifier >= 0 ? '+' : ''}${combinedModifier}` : '';
            const openedExit = outcomeResult?.exitUnlockResults?.[0];
            const exitStatus = openedExit
                ? ` The mapped exit from ${openedExit.from_location_id} to ${openedExit.to_location_id} is now unlocked.`
                : (0, __hordeExtractPorts___.worldCheckLooksLikeExitUnlock)(label)
                    ? ' No mapped exit was opened by this result; do not narrate a gate or door as open.'
                    : '';
            const consequenceStatus = outcomeResult
                ? `The selected ${result.success ? 'success' : 'failure'} consequence has been committed`
                : result.failureCost?.applied === true
                    ? 'The declared failure cost has been committed'
                    : 'No persistent consequence was specified';
            (0, __hordeExtractPorts___.addWorldMessage)('system', `[WORLD KERNEL — AUTHORITATIVE CHECK RESULT]\n${result.label}: d${result.sides} rolled ${result.roll}${modifierText} = ${result.total} against difficulty ${result.difficulty}. Result: ${result.success ? 'SUCCESS' : 'FAILURE'}${result.critical ? ` (${result.critical.toUpperCase()} CRITICAL)` : ''}. ${consequenceStatus}${outcomeResult?.ledgerEntry ? `: ${outcomeResult.ledgerEntry}` : ''}.${exitStatus}${result.narrativeOutcome ? ` Committed narrative consequence: ${result.narrativeOutcome}.` : ''} Narrate this exact outcome now; do not request or invent another roll for this action.`,
                { location: sess.playerLocation, deferPersist: true }, sess, world);
            delete sess.uncommittedCheckRoll;
            if (result.outcomeContract === 'state_delta_v1') (0, __hordeExtractPorts___.addWorldMessage)('system',
                '[CHECK CONSEQUENCE AUTHORITY] Lasting consequences are limited to this applied state delta: '
                    + JSON.stringify(result.stateConsequences || [])
                    + '. Unchanged inventory, routes and conditions remain unchanged. Failure alone does not break equipment, jam locks or cause injury. Narrate effort and reactions without inventing collateral changes.',
                {location:sess.playerLocation,deferPersist:true}, sess, world);
            return { ok: true, result, outcomeResult };
        }, value => value?.ok === true);
        if (linkedCheck) {
            const working = HordeWorkingState.createWorkingState(world, sess);
            try {
                working.applyDetached((candidateWorld, candidateSession) => {
                    attempt = resolveOn(candidateWorld, candidateSession);
                    if (!attempt.accepted) throw new Error(attempt.result?.reason || 'unresolved_check');
                    attempt.commit();
                    candidateWorld.kernel = (0, __hordeExtractPorts___.safeJsonClone)(world.kernel);
                });
                await (0, __hordeExtractPorts___.persistPreparedWorldTurn)(world, sess, working);
                (0, __hordeExtractPorts___.linkedWorldHeldCheckRolls).delete(heldRollKey);
                try { (0, __hordeExtractPorts___.flushWorldActionFeedback)(attempt.result.outcomeResult); }
                catch (feedbackError) { console.warn('World check feedback failed after save:', feedbackError); }
            } catch (error) {
                working.rollback();
                rememberRoll();
                (0, __hordeExtractPorts___.showToast)(`Check not committed (${error?.message || 'invalid outcome'}). The roll is held; repair the consequence and retry.`, 'error');
                (0, __hordeExtractPorts___.renderWorldPlayState)();
                return;
            }
        } else {
            attempt = resolveOn(world, sess);
        if (!attempt.accepted) {
            rememberRoll();
            (0, __hordeExtractPorts___.showToast)(`Check not committed (${attempt.result?.reason || 'invalid outcome'}). The roll is held; repair the consequence and retry.`, 'error');
            (0, __hordeExtractPorts___.renderWorldPlayState)();
            return;
        }
        try {
            await (0, __hordeExtractPorts___.saveWorldsState)({ worldId: world.id });
            attempt.commit();
            try { (0, __hordeExtractPorts___.flushWorldActionFeedback)(attempt.result.outcomeResult); }
            catch (feedbackError) { console.warn('World check feedback failed after save:', feedbackError); }
        } catch (error) {
            attempt.rollback();
            rememberRoll();
            (0, __hordeExtractPorts___.showToast)('Check was not saved. Nothing was committed; retry after checking storage.', 'error');
            (0, __hordeExtractPorts___.renderWorldPlayState)();
            return;
        }
        }
    } catch (error) {
        rememberRoll();
        (0, __hordeExtractPorts___.showToast)(`Check could not be committed: ${error?.message || error}`, 'error');
        (0, __hordeExtractPorts___.renderWorldPlayState)();
        return;
    } finally {
        __hordeExtractPorts___.worldMutationInProgress = false;
    }
    if (dice.visibility !== 'hidden' && attempt?.result?.result) {
        const result = attempt.result.result;
        (0, __hordeExtractPorts___.showToast)(`${result.success ? '✓' : '×'} ${result.label}: ${result.roll} → ${result.total} vs ${result.difficulty}`,
            result.success ? 'success' : 'info');
    }
    (0, __hordeExtractPorts___.closeWorldCheckModal)();
    (0, __hordeExtractPorts___.renderWorldPlayState)();
    void (0, __hordeExtractPorts___.executeWorldTurn)('continue');
}
return { openWorldCheckModal, closeWorldCheckModal, worldCheckModifier, worldCheckLooksLikeExitUnlock, worldManualCheckExitUnlock, renderWorldCheckPreview, resolveWorldCheckFromModal };
}
__hordeExtractRoot___.HordeWorldCheckUi = { create };
})(globalThis);
