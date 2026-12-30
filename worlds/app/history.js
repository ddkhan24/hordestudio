/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot______) {
function create(__hordeExtractPorts______) {
function captureWorldTurnState(world, sess) {
    const sessionState = {};
    Object.entries(sess).forEach(([key, value]) => {
        // Epochs must never be captured/restored: they are monotonic guards
        // against late background work committing into a rewound timeline.
        // The newest receipt already carries the same audit. Keeping it here
        // repeats a growing audit inside every pre-turn checkpoint.
        if (!['history', 'id', 'name', '_memEpoch', '_worldEpoch', 'worldCallDiagnostics', 'worldModelAttempts', 'worldModelTotals', 'worldTurnReceipts', 'lastTurnAudit', 'rollbackAudits'].includes(key)) sessionState[key] = value;
    });
    // Authored geography and template characters belong to the world, not a
    // single timeline. A reroll must never replace them. Only story-born NPCs
    // are timeline-owned and therefore participate in rollback.
    const dynamicEntities = (world.entities || [])
        .filter(entity => entity?.sessionOrigin === sess.id);
    const dynamicLocations = (world.locations || [])
        .filter(location => location?.sessionOrigin === sess.id);
    return (0, __hordeExtractPorts______.safeJsonClone)({
        schema: 5,
        session: sessionState,
        // The latest receipt is enough to restore an exact selected take.
        // Copying the rolling 120-receipt audit into *every* pre-turn snapshot
        // made a quiet 1,000-turn campaign grow quadratically.
        receiptCheckpoint: {
            worldStateVersion: Math.max(0, Number(sess.worldStateVersion) || 0),
            tail: (Array.isArray(sess.worldTurnReceipts) ? sess.worldTurnReceipts : []).at(-1) || null
        },
        world: {
            dynamicEntities,
            dynamicLocations
        }
    });
}

function worldSnapshotDiff(before, after) {
    if (Object.is(before, after)) return null;
    if (Array.isArray(before) && Array.isArray(after)) {
        if (after.length >= before.length && before.every((value, index) =>
            JSON.stringify(value) === JSON.stringify(after[index]))) {
            return after.length === before.length ? null : { t: 'append', v: after.slice(before.length) };
        }
        if (after.length === before.length) {
            const changes = {};
            after.forEach((value, index) => {
                const patch = (0, __hordeExtractPorts______.worldSnapshotDiff)(before[index], value);
                if (patch) changes[index] = patch;
            });
            return Object.keys(changes).length ? { t: 'array', p: changes } : null;
        }
    }
    if (isPlainObject(before) && isPlainObject(after)) {
        const changes = {};
        const removed = Object.keys(before).filter(key => !Object.hasOwn(after, key));
        Object.keys(after).forEach(key => {
            if (!Object.hasOwn(before, key)) changes[key] = { t: 'set', v: after[key] };
            else {
                const patch = (0, __hordeExtractPorts______.worldSnapshotDiff)(before[key], after[key]);
                if (patch) changes[key] = patch;
            }
        });
        return Object.keys(changes).length || removed.length
            ? { t: 'object', p: changes, d: removed } : null;
    }
    return { t: 'set', v: after };
}

function worldSnapshotApply(before, patch) {
    if (!patch || !isPlainObject(patch)) throw new Error('World snapshot difference is damaged. Restore the saved backup.');
    if (patch.t === 'set') return (0, __hordeExtractPorts______.safeJsonClone)(patch.v);
    if (patch.t === 'append' && Array.isArray(before) && Array.isArray(patch.v))
        return [...before, ...(0, __hordeExtractPorts______.safeJsonClone)(patch.v)];
    if (patch.t === 'array' && Array.isArray(before) && isPlainObject(patch.p)) {
        const result = before.slice();
        for (const [key, child] of Object.entries(patch.p)) {
            const index = Number(key);
            if (!Number.isSafeInteger(index) || index < 0 || index >= result.length) throw new Error('World snapshot array is damaged.');
            result[index] = (0, __hordeExtractPorts______.worldSnapshotApply)(result[index], child);
        }
        return result;
    }
    if (patch.t === 'object' && isPlainObject(before) && isPlainObject(patch.p)
        && Array.isArray(patch.d)) {
        const result = { ...before };
        for (const key of patch.d) {
            if (typeof key !== 'string') throw new Error('World snapshot key is damaged.');
            delete result[key];
        }
        for (const [key, child] of Object.entries(patch.p)) Object.defineProperty(result, key, {
            value: (0, __hordeExtractPorts______.worldSnapshotApply)(before[key], child), enumerable: true, configurable: true, writable: true
        });
        return result;
    }
    throw new Error('World snapshot difference has an unsupported operation. Restore the saved backup.');
}

function materializeWorldTurnSnapshot(sess, snapshot, seen = new Set()) {
    if (snapshot?.schema !== 6) return snapshot;
    const cached = (0, __hordeExtractPorts______.worldSnapshotMaterializationCache).get(snapshot);
    if (cached) return cached;
    const baseId = snapshot.baseId;
    if (typeof baseId !== 'string' || !baseId || seen.has(baseId) || seen.size >= (0, __hordeExtractPorts______.WORLD_SNAPSHOT_CHECKPOINT_INTERVAL))
        throw new Error('World snapshot chain is damaged. Restore the saved backup.');
    seen.add(baseId);
    const baseMessage = (sess?.history || []).find(message => message?.id === baseId && message?.role === 'dm');
    if (!baseMessage?.turnSnapshot) throw new Error('A World rewind checkpoint is missing. Restore the saved backup.');
    const base = (0, __hordeExtractPorts______.materializeWorldTurnSnapshot)(sess, baseMessage.turnSnapshot, seen);
    if (!isPlainObject(base) || !isPlainObject(base.session) || !isPlainObject(base.world))
        throw new Error('A World rewind checkpoint is damaged. Restore the saved backup.');
    const restored = (0, __hordeExtractPorts______.worldSnapshotApply)(base, snapshot.patch);
    if (restored?.schema !== 5 || !isPlainObject(restored.session) || !isPlainObject(restored.world))
        throw new Error('A World rewind checkpoint cannot be reconstructed. Restore the saved backup.');
    (0, __hordeExtractPorts______.worldSnapshotMaterializationCache).set(snapshot, restored);
    return restored;
}

function compactWorldHistorySnapshots(world, sess, options = {}) {
    const keepRecent = Math.max(1, Number(options.keepRecent) || 2);
    const maxMessages = Number.isFinite(options.maxMessages)
        ? Math.max(0, Number(options.maxMessages)) : Infinity;
    let recentDm = 0;
    let compacted = 0;
    const history = Array.isArray(sess?.history) ? sess.history : [];
    const dmMessages = history.filter(message => message?.role === 'dm');
    const dmOrdinal = new Map(dmMessages.map((message, index) => [message, index]));
    const stageLegacyBackup = () => {
        if (sess.snapshotCodecVersion === 6 || !world?.id || !sess?.id) return;
        const key = `worldSnapshotBackup:${world.id}:${sess.id}`;
        const backupSession = options.backupSession || sess;
        const backupWorld = options.backupWorld || world;
        if (!(0, __hordeExtractPorts______.pendingWorldSnapshotBackups).has(key)) (0, __hordeExtractPorts______.pendingWorldSnapshotBackups).set(key, {
            format: 'world-session-before-snapshot-v6', worldId: world.id,
            sessionId: sess.id, capturedAt: new Date().toISOString(),
            session: (0, __hordeExtractPorts______.safeJsonClone)(backupSession),
            world: (0, __hordeExtractPorts______.worldPersistenceManifest)(backupWorld),
            dynamicEntities: (0, __hordeExtractPorts______.safeJsonClone)((backupWorld.entities || []).filter(entity => entity?.sessionOrigin === sess.id)),
            dynamicLocations: (0, __hordeExtractPorts______.safeJsonClone)((backupWorld.locations || []).filter(location => location?.sessionOrigin === sess.id))
        });
        sess.snapshotCodecVersion = 6;
    };
    for (let index = history.length - 1; index >= 0 && compacted < maxMessages; index--) {
        const message = history[index];
        if (message?.role !== 'dm') continue;
        const witnessed = (0, __hordeExtractPorts______.worldWitnessedRelationshipEventsForMessage)(sess, message);
        if (witnessed.length && !Array.isArray(message.visibleRelationshipChanges)) {
            stageLegacyBackup();
            message.visibleRelationshipChanges = (0, __hordeExtractPorts______.worldRelationshipEvidenceLabels)(world, witnessed);
        }
        recentDm++;
        if (recentDm <= keepRecent || !message.turnSnapshot) continue;
        const versions = Array.isArray(message.versions) ? message.versions : [message.text];
        const snapshots = Array.isArray(message.versionSnapshots) ? message.versionSnapshots : [];
        let changed = false;
        if (versions.length === 1 && snapshots.length <= 1 && (snapshots[0] || message.postSnapshot)) {
            stageLegacyBackup();
            message.visibleStateChanges = (0, __hordeExtractPorts______.worldVisibleTurnChanges)(world, message, [], sess);
            delete message.versionSnapshots;
            delete message.postSnapshot;
            message.snapshotCompacted = true;
            changed = true;
        }
        const ordinal = dmOrdinal.get(message);
        const previous = dmMessages[ordinal - 1];
        if (message.turnSnapshot?.schema === 5 && ordinal % (0, __hordeExtractPorts______.WORLD_SNAPSHOT_CHECKPOINT_INTERVAL) !== 0
            && previous?.id && dmMessages.filter(candidate => candidate.id === previous.id).length === 1
            && previous.turnSnapshot?.schema >= 5) {
            try {
                const base = (0, __hordeExtractPorts______.materializeWorldTurnSnapshot)(sess, previous.turnSnapshot);
                const original = message.turnSnapshot;
                const patch = (0, __hordeExtractPorts______.worldSnapshotDiff)(base, original);
                if (patch) {
                    const compact = { schema: 6, baseId: previous.id, patch };
                    const verified = (0, __hordeExtractPorts______.worldSnapshotApply)(base, patch);
                    if ((0, __hordeExtractPorts______.worldSnapshotDiff)(verified, original) === null
                        && JSON.stringify(compact).length < JSON.stringify(original).length) {
                        stageLegacyBackup();
                        message.turnSnapshot = compact;
                        changed = true;
                    }
                }
            } catch (error) {
                console.warn('Keeping an uncompressed World checkpoint after failed verification:', error);
            }
        }
        if (changed) compacted++;
    }
    return compacted;
}

function ensureWorldRerollBaseSnapshot(message, fallbackSnapshot) {
    if (!Array.isArray(message.versionSnapshots)) {
        message.versionSnapshots = [message.postSnapshot || fallbackSnapshot || null];
    }
    delete message.snapshotCompacted;
    delete message.visibleStateChanges;
}

function restoreWorldTurnState(world, sess, snapshot, options = {}) {
    snapshot = (0, __hordeExtractPorts______.materializeWorldTurnSnapshot)(sess, snapshot);
    if (!snapshot || !isPlainObject(snapshot) || !isPlainObject(snapshot.session) || !isPlainObject(snapshot.world)) return false;
    const liveManualRevision = Number(sess.ledgerManualRevision) || 0;
    const liveLedgerRevision = Number(sess.ledgerRevision) || 0;
    const snapshotManualRevision = Number(snapshot.session.ledgerManualRevision) || 0;
    const liveManualLedger = String(sess.ledgerManualOverrideText ?? sess.ledger ?? '');
    const liveLedgerDiagnostics = (0, __hordeExtractPorts______.safeJsonClone)(sess.ledgerDiagnostics || {});
    const receiptCheckpoint = snapshot.schema >= 4 && isPlainObject(snapshot.receiptCheckpoint)
        ? snapshot.receiptCheckpoint : null;
    const liveReceipts = Array.isArray(sess.worldTurnReceipts) ? sess.worldTurnReceipts : [];
    const receiptVersion = Math.max(0, Number(receiptCheckpoint?.worldStateVersion) || 0);
    const receiptTail = receiptCheckpoint?.tail;
    const receiptTailVersion = Number(receiptTail?.audit?.world_state_version);
    const restoredReceipts = receiptCheckpoint ? liveReceipts.filter(receipt => {
        const version = Number(receipt?.audit?.world_state_version);
        return Number.isFinite(version) && version <= receiptVersion
            && (!receiptTail || version < receiptTailVersion);
    }).slice(-119) : null;
    if (restoredReceipts && receiptTail) restoredReceipts.push((0, __hordeExtractPorts______.safeJsonClone)(receiptTail));
    const preserved = {
        id: sess.id,
        name: sess.name,
        history: sess.history,
        _memEpoch: sess._memEpoch,
        _worldEpoch: sess._worldEpoch,
        worldCallDiagnostics: sess.worldCallDiagnostics,
        worldModelAttempts: sess.worldModelAttempts,
        worldModelTotals: sess.worldModelTotals,
        rollbackAudits: sess.rollbackAudits,
        snapshotCodecVersion: sess.snapshotCodecVersion === 6 || snapshot.session.snapshotCodecVersion === 6 ? 6 : sess.snapshotCodecVersion
    };
    if (restoredReceipts) preserved.worldTurnReceipts = restoredReceipts;
    Object.keys(sess).forEach(key => {
        if (!['id', 'name', 'history', '_memEpoch', '_worldEpoch', 'worldCallDiagnostics', 'worldModelAttempts', 'worldModelTotals', 'rollbackAudits', 'snapshotCodecVersion'].includes(key)) delete sess[key];
    });
    Object.assign(sess, (0, __hordeExtractPorts______.safeJsonClone)(snapshot.session), preserved);
    // Schema 5 stores this audit once, in the receipt checkpoint. Older
    // snapshots still carry their own lastTurnAudit in snapshot.session.
    if (snapshot.schema >= 5) {
        sess.lastTurnAudit = restoredReceipts?.at(-1)?.audit || null;
    }
    // A manual ledger save is an explicit source-of-truth correction. Rerolls
    // restore automated state, but must not silently erase a newer correction.
    if (!options.strict && liveManualRevision > snapshotManualRevision) {
        sess.ledger = liveManualLedger;
        sess.ledgerManualRevision = liveManualRevision;
        sess.ledgerManualOverrideText = liveManualLedger;
        sess.ledgerRevision = Math.max(Number(sess.ledgerRevision) || 0, liveLedgerRevision, liveManualRevision);
        sess.ledgerDiagnostics = liveLedgerDiagnostics;
    }
    // Schema 1 snapshots contained the entire shared world. Never restore those
    // arrays: doing so allowed a reroll in one timeline to erase another
    // timeline's NPCs, later Studio edits, or newly authored locations.
    const modernSnapshot = snapshot.schema >= 2 && Array.isArray(snapshot.world.dynamicEntities);
    const snapshotDynamic = modernSnapshot
        ? snapshot.world.dynamicEntities.filter(entity => entity?.sessionOrigin === sess.id)
        : [];
    if (modernSnapshot) {
        world.entities = (world.entities || []).filter(entity => entity?.sessionOrigin !== sess.id);
        world.entities.push(...(0, __hordeExtractPorts______.safeJsonClone)(snapshotDynamic));
    }
    // Schema 3 adds timeline-owned geography. Restoring it removes locations
    // created by the abandoned version and brings back locations that existed
    // at capture time, while preserving authored and other-session geography.
    const locationSnapshot = snapshot.schema >= 3 && Array.isArray(snapshot.world.dynamicLocations);
    if (locationSnapshot) {
        const snapshotLocations = snapshot.world.dynamicLocations
            .filter(location => location?.sessionOrigin === sess.id);
        world.locations = (world.locations || []).filter(location => location?.sessionOrigin !== sess.id);
        world.locations.push(...(0, __hordeExtractPorts______.safeJsonClone)(snapshotLocations));
    }
    (0, __hordeExtractPorts______.bumpMemoryEpoch)(sess); // any in-flight consolidation must now abort its commit
    if (typeof (0, __hordeExtractPorts______.bumpWorldEpoch) === 'function') (0, __hordeExtractPorts______.bumpWorldEpoch)(sess);  // and so must the asynchronous World Agent
    return true;
}

// Every displayed dialogue fragment belongs to its containing message. A message
// belongs to the turn ending at the next DM reply; that turn is one transaction.
function planWorldTimelineRollback(sess, messageId) {
    const history = sess?.history;
    if (!Array.isArray(history)) throw new Error('Timeline history is unavailable.');
    const selected = history.findIndex(message => String(message?.id) === String(messageId));
    if (selected < 0 || !messageId) throw new Error('The selected message is no longer in this timeline.');
    // Direct actions are already part of the next narration checkpoint. Keep
    // their transcript entries when rewinding that following narration.
    const boundary = message => message?.role === 'dm' || (message?.role === 'system' && message.roomAction);
    const previousReply = history.slice(0, selected).findLastIndex(boundary);
    const start = previousReply + 1;
    const replyIndex = history.findIndex((message, index) => index >= selected && boundary(message));
    if (replyIndex < 0) throw new Error('This turn has no completed reply or rewind checkpoint.');
    const reply = history[replyIndex];
    if (!reply?.turnSnapshot) throw new Error('This turn has no rewind checkpoint.');
    const snapshot = (0, __hordeExtractPorts______.materializeWorldTurnSnapshot)(sess, reply.turnSnapshot);
    if (snapshot?.schema < 5 || !isPlainObject(snapshot.session) || !isPlainObject(snapshot.world)
        || !Array.isArray(snapshot.world.dynamicEntities) || !Array.isArray(snapshot.world.dynamicLocations)
        || !isPlainObject(snapshot.receiptCheckpoint))
        throw new Error('This older checkpoint cannot reconstruct the complete World state.');
    return { start, replyIndex, reply, snapshot, removed: history.slice(start),
        originalTurnId: reply.debugTurnId || reply.sceneMemory?.receiptId || reply.id };
}

function rollbackWorldTimeline(world, sess, messageId, action = 'delete') {
    const started = Date.now();
    const beforeVersion = sess?.worldStateVersion;
    let plan;
    try {
        plan = planWorldTimelineRollback(sess, messageId);
        const removedEvents = (sess.turnEvents || []).filter(event =>
            !(plan.snapshot.session.turnEvents || []).some(saved => saved.id && saved.id === event.id));
        const targetVersion = Number(plan.snapshot.session.worldStateVersion) || 0;
        const removedReceipts = (sess.worldTurnReceipts || []).filter(item =>
            Number(item?.audit?.world_state_version) > targetVersion);
        if (!(0, __hordeExtractPorts______.restoreWorldTurnState)(world, sess, plan.snapshot, { strict: true }))
            throw new Error('World state restore failed.');
        sess.history.splice(plan.start);
        const restored = (0, __hordeExtractPorts______.captureWorldTurnState)(world, sess);
        const consistent = (0, __hordeExtractPorts______.worldSnapshotDiff)(plan.snapshot.session, restored.session) === null
            && (0, __hordeExtractPorts______.worldSnapshotDiff)(plan.snapshot.world, restored.world) === null;
        if (!consistent) throw new Error('Restored World state differs from the selected checkpoint.');
        const audit = { action, sessionId: sess.id, timelineId: sess.id,
            originalTurnId: plan.originalTurnId, targetTurnId: plan.snapshot.receiptCheckpoint.tail?.receipt?.turn_id || null,
            beforeVersion, afterVersion: sess.worldStateVersion,
            snapshot: `schema ${plan.snapshot.schema}`, removedMessageIds: plan.removed.map(item => item.id),
            removedTurnIds: plan.removed.filter(item => item.role === 'dm').map(item => item.debugTurnId || item.id),
            removedEvents: removedEvents.map(event => event.id || event.type || 'unknown'),
            confirmedEffects: removedReceipts.flatMap(item => item.receipt?.confirmed_effects || []),
            systems: Object.keys(plan.snapshot.session), invalidatedCaches: ['episodic', 'world epoch'],
            canceledProcesses: [], consistency: 'restored', at: new Date().toISOString(), durationMs: Date.now() - started };
        (sess.rollbackAudits ||= []).push(audit);
        return { ...plan, audit };
    } catch (error) {
        (sess.rollbackAudits ||= []).push({ action, sessionId: sess.id, timelineId: sess.id,
            originalTurnId: plan?.originalTurnId || null, beforeVersion, error: String(error.message || error),
            consistency: 'failed', at: new Date().toISOString(), durationMs: Date.now() - started });
        throw error;
    }
}

function attemptWorldStateMutation(world, sess, apply, accepts = () => true) {
    const before = (0, __hordeExtractPorts______.captureWorldTurnState)(world, sess);
    const historyLength = Array.isArray(sess.history) ? sess.history.length : 0;
    let closed = false;
    const rollback = () => {
        if (closed) return false;
        closed = true;
        (0, __hordeExtractPorts______.restoreWorldTurnState)(world, sess, before);
        if (Array.isArray(sess.history)) sess.history.splice(historyLength);
        return true;
    };
    try {
        const result = apply();
        if (!accepts(result)) {
            rollback();
            return { accepted: false, result, rollback };
        }
        return { accepted: true, result, rollback, commit: () => { closed = true; } };
    } catch (error) {
        rollback();
        throw error;
    }
}

function captureWorldTakeMetadata(source) {
    const metadata = {};
    (0, __hordeExtractPorts______.WORLD_TAKE_METADATA_FIELDS).forEach(key => {
        if (Object.prototype.hasOwnProperty.call(source || {}, key)) metadata[key] = (0, __hordeExtractPorts______.safeJsonClone)(source[key]);
    });
    return metadata;
}

function applyWorldTakeMetadata(message, metadata) {
    // Older multi-take timelines predate per-take scene metadata. Leave their
    // unknown fields alone instead of pretending we can reconstruct witnesses.
    if (!metadata || typeof metadata !== 'object') return;
    (0, __hordeExtractPorts______.WORLD_TAKE_METADATA_FIELDS).forEach(key => {
        if (Object.prototype.hasOwnProperty.call(metadata, key)) message[key] = (0, __hordeExtractPorts______.safeJsonClone)(metadata[key]);
        else delete message[key];
    });
}
return { captureWorldTurnState, worldSnapshotDiff, worldSnapshotApply, materializeWorldTurnSnapshot, compactWorldHistorySnapshots, ensureWorldRerollBaseSnapshot, restoreWorldTurnState, planWorldTimelineRollback, rollbackWorldTimeline, attemptWorldStateMutation, captureWorldTakeMetadata, applyWorldTakeMetadata };
}
__hordeExtractRoot______.HordeWorldHistory = { create };
})(globalThis);
