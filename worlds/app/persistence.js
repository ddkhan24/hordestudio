/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot________) {
function create(__hordeExtractPorts________) {
async function compressWorldShard(json) {
    const stream = new Blob([json], { type: 'application/json' }).stream()
        .pipeThrough(new CompressionStream('gzip'));
    const blob = await new Response(stream).blob();
    return { $hordeWorldShard: (0, __hordeExtractPorts________.WORLD_SHARD_FORMAT), blob };
}

async function decodeWorldShard(value) {
    if (!value || value.$hordeWorldShard !== (0, __hordeExtractPorts________.WORLD_SHARD_FORMAT)) {
        return HordeHumanPackage.storageDecode(value);
    }
    if (!(value.blob instanceof Blob) || typeof DecompressionStream === 'undefined') {
        throw new Error('Saved World timeline compression is unavailable or damaged. Update Horde Studio before opening this campaign.');
    }
    const reader = value.blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks = [];
    let bytes = 0;
    try {
        while (true) {
            const { value: chunk, done } = await reader.read();
            if (done) break;
            bytes += chunk.length;
            if (bytes > 1024 * 1024 * 1024) throw new Error('Saved World timeline exceeds the supported 1 GB decoded shard limit.');
            chunks.push(chunk);
        }
    } finally { reader.releaseLock(); }
    const parsed = JSON.parse(await new Blob(chunks).text());
    if (!isPlainObject(parsed)) throw new Error('Saved World timeline is damaged. Restore a verified backup.');
    return parsed;
}

function worldPersistenceManifest(world) {
    // Exclude media before cloning. Copying a large photo library and then
    // discarding it made every text turn pay for all World images again.
    const manifest = (0, __hordeExtractPorts________.safeJsonClone)({ ...world, mediaAssets: [] });
    if ((0, __hordeExtractPorts________.worldSchemaVersion)(world) >= (0, __hordeExtractPorts________.WORLD_SCHEMA_VERSION)) (0, __hordeExtractPorts________.ensureWorldDoorIds)(manifest);
    return manifest;
}

async function verifyWorldPersisted(world) {
    const storedWorlds = await (0, __hordeExtractPorts________.HordeDB).get('worlds');
    const stored = Array.isArray(storedWorlds)
        ? storedWorlds.find(candidate => candidate?.id === world?.id)
        : null;
    if (!stored || JSON.stringify(stored) !== JSON.stringify((0, __hordeExtractPorts________.worldPersistenceManifest)(world))) {
        throw new Error('The saved World could not be read back from device storage. Export it now and check browser storage permissions.');
    }
}

async function livingWorldFileServiceAvailable() {
    if ((0, __hordeExtractPorts________.livingWorldFileService) === true) return true;
    if ((0, __hordeExtractPorts________.livingWorldFileService) === false && Date.now() - (0, __hordeExtractPorts________.livingWorldFileCheckedAt) < 5000) return false;
    __hordeExtractPorts________.livingWorldFileCheckedAt = Date.now();
    try {
        const response = await fetch('/living-worlds/list', {
            cache: 'no-store', signal: AbortSignal.timeout(5000)
        });
        if (!response.ok) return (__hordeExtractPorts________.livingWorldFileService = false);
        const result = await response.json();
        return (__hordeExtractPorts________.livingWorldFileService = Array.isArray(result.timelines));
    } catch {
        return (__hordeExtractPorts________.livingWorldFileService = false);
    }
}

async function livingWorldFileRequest(path, options = {}) {
    if (!await (0, __hordeExtractPorts________.livingWorldFileServiceAvailable)())
        throw new Error('The local Living World file service is unavailable. Start Horde Studio with its launcher.');
    const response = await fetch(`/living-worlds/${path}`, { cache: 'no-store', ...options });
    if (!response.ok) {
        let message = `Living World file request failed (${response.status}).`;
        try { message = (await response.json()).error || message; } catch {}
        throw new Error(message);
    }
    return response;
}

function livingWorldFileWorld(world, timelineId) {
    const copy = (0, __hordeExtractPorts________.safeJsonClone)(world);
    const excluded = new Set((copy.locations || [])
        .filter(location => location?.sessionOrigin && location.sessionOrigin !== timelineId)
        .map(location => String(location.id || '').toLowerCase()));
    const excludedNames = new Set((copy.locations || [])
        .filter(location => excluded.has(String(location.id || '').toLowerCase()))
        .map(location => String(location.name || '').toLowerCase()));
    copy.locations = (copy.locations || []).filter(location =>
        !location?.sessionOrigin || location.sessionOrigin === timelineId);
    copy.entities = (copy.entities || []).filter(entity =>
        !entity?.sessionOrigin || entity.sessionOrigin === timelineId);
    copy.locations.forEach(location => {
        location.exits = (Array.isArray(location.exits) ? location.exits : []).filter(exit => {
            const target = String((0, __hordeExtractPorts________.getExitTargetName)(exit) || '').toLowerCase();
            return !excluded.has(target) && !excludedNames.has(target);
        });
    });
    return copy;
}

async function writeLivingWorldFile(world, timeline, { required = false } = {}) {
    if (!world || !timeline) return false;
    if (world.id === __hordeExtractPorts________.state.worldPlaytest?.id) return false;
    if (!await (0, __hordeExtractPorts________.livingWorldFileServiceAvailable)()) {
        if (required) throw new Error('The local Living World file service is unavailable.');
        return false;
    }
    const key = `${world.id}\0${timeline.id}`;
    // Capture the committed state now. Later turns may mutate the live objects.
    const payload = JSON.stringify({ world: (0, __hordeExtractPorts________.livingWorldFileWorld)(world, timeline.id),
        timeline: (0, __hordeExtractPorts________.safeJsonClone)(timeline) });
    const previous = (0, __hordeExtractPorts________.livingWorldFileWrites).get(key) || Promise.resolve();
    const current = previous.catch(() => {}).then(async () => {
        const response = await (0, __hordeExtractPorts________.livingWorldFileRequest)('save', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload,
            signal: AbortSignal.timeout(15000)
        });
        return response.json();
    });
    (0, __hordeExtractPorts________.livingWorldFileWrites).set(key, current);
    try {
        await current;
        return true;
    } catch (error) {
        console.error('Living World file save failed:', error);
        if (required) throw error;
        if (Date.now() - (0, __hordeExtractPorts________.livingWorldFileWarningAt) > 5000) {
            __hordeExtractPorts________.livingWorldFileWarningAt = Date.now();
            (0, __hordeExtractPorts________.showToast)(`Timeline saved in browser, but its .liv_world file was not updated: ${error.message}`, 'error');
        }
        return false;
    } finally {
        if ((0, __hordeExtractPorts________.livingWorldFileWrites).get(key) === current) (0, __hordeExtractPorts________.livingWorldFileWrites).delete(key);
    }
}

async function migrateMissingLivingWorldFiles() {
    if (!await (0, __hordeExtractPorts________.livingWorldFileServiceAvailable)()) return;
    try {
        await Promise.all([(0, __hordeExtractPorts________.saveStateInFlight), (0, __hordeExtractPorts________.worldSaveInFlight)].filter(Boolean));
        const files = (await (await (0, __hordeExtractPorts________.livingWorldFileRequest)('list')).json()).timelines;
        if (files.some(item => item.error)) {
            (0, __hordeExtractPorts________.showToast)('A damaged .liv_world file needs review; automatic file migration was skipped.', 'error');
            return;
        }
        const existing = new Set(files.map(item => `${item.worldId}\0${item.timelineId}`));
        for (const world of (0, __hordeExtractPorts________.state).worlds || []) {
            for (const timeline of (0, __hordeExtractPorts________.state).worldInstances?.[world.id]?.sessions || []) {
                if (existing.has(`${world.id}\0${timeline.id}`)) continue;
                await (0, __hordeExtractPorts________.writeLivingWorldFile)(world, timeline);
            }
        }
    } catch (error) {
        console.error('Living World file migration failed:', error);
        (0, __hordeExtractPorts________.showToast)(`Living World file migration failed: ${error.message}`, 'error');
    }
}

function worldRecordsForPersistence(savingWorldMedia, {
    allInstances = false, includeActiveInstance = true, instanceIdsToSave = [],
    captureMissingWorlds = true, prepared = null
} = {}) {
    // World media stays in a separate record and is rewritten only after
    // an asset edit. Timeline saves may then avoid unrelated app records.
    // Background embeddings, model diagnostics, settings saves and even the
    // first v1→v2 migration may run while a turn is awaiting narration. They
    // must see the last committed World, not a half-applied player action.
    const pendingTurn = prepared ? null : (0, __hordeExtractPorts________.worldTurnPersistenceFence)?.committing
        ? null : (0, __hordeExtractPorts________.worldTurnPersistenceFence);
    const preview = __hordeExtractPorts________.state.worldPlaytest;
    const source = prepared ? ((0, __hordeExtractPorts________.state).worlds || []).map(world =>
        world.id === prepared.worldId ? prepared.world : world) : ((0, __hordeExtractPorts________.state).worlds || []);
    const worldSource = preview ? source.filter(world => world.id !== preview.id) : source;
    const storedWorlds = worldSource.map(world =>
        pendingTurn?.worldId === world.id ? pendingTurn.worldManifest
            : (0, __hordeExtractPorts________.worldPersistenceManifest)(prepared ? (0, __hordeExtractPorts________.safeJsonClone)(world) : world));
    const visibleWorldIds = new Set(storedWorlds.map(world => world.id));
    const recovery = isPlainObject((0, __hordeExtractPorts________.state).worldRecoverySnapshots)
        ? prepared ? (0, __hordeExtractPorts________.safeJsonClone)((0, __hordeExtractPorts________.state).worldRecoverySnapshots) : (0, __hordeExtractPorts________.state).worldRecoverySnapshots : {};
    if (captureMissingWorlds) (0, __hordeExtractPorts________.lastPersistedWorldManifests).forEach(previous => {
        if (!isPlainObject(previous) || !previous.id || visibleWorldIds.has(previous.id)) return;
        recovery[previous.id] = {
            capturedAt: new Date().toISOString(),
            reason: 'World was absent from a later save',
            world: (0, __hordeExtractPorts________.safeJsonClone)(previous)
        };
    });
    const recoverySnapshots = Object.fromEntries(
        Object.entries(recovery)
            .sort((a, b) => String(b[1]?.capturedAt || '').localeCompare(String(a[1]?.capturedAt || '')))
            .slice(0, 30)
    );
    if (!prepared) (0, __hordeExtractPorts________.state).worldRecoverySnapshots = recoverySnapshots;
    const liveInstances = prepared
        ? { ...((0, __hordeExtractPorts________.state).worldInstances || {}), [prepared.worldId]: prepared.instance }
        : isPlainObject((0, __hordeExtractPorts________.state).worldInstances) ? (0, __hordeExtractPorts________.state).worldInstances : {};
    const all = pendingTurn?.worldId && Object.hasOwn(liveInstances, pendingTurn.worldId)
        ? { ...liveInstances, [pendingTurn.worldId]: pendingTurn.instance }
        : liveInstances;
    const instances = preview ? { ...all } : all;
    if (preview) delete instances[preview.id];
    const instanceIds = Object.keys(instances);
    const previousIds = (0, __hordeExtractPorts________.persistedWorldInstanceIds);
    const legacyMode = previousIds === null && (0, __hordeExtractPorts________.worldMigrationDeferred);
    const migrate = previousIds === null && !(0, __hordeExtractPorts________.worldMigrationDeferred);
    const changedIds = new Set(legacyMode ? [] : allInstances || migrate ? instanceIds : [
        ...instanceIds.filter(id => !previousIds.has(id)),
        ...instanceIdsToSave.filter(id => Object.hasOwn(instances, id)),
        ...(includeActiveInstance && (0, __hordeExtractPorts________.state).activeWorldId && Object.hasOwn(instances, (0, __hordeExtractPorts________.state).activeWorldId)
            ? [(0, __hordeExtractPorts________.state).activeWorldId] : [])
    ]);
    const records = {
        worlds: storedWorlds,
        worldRecoverySnapshots: recoverySnapshots,
        activeWorldId: preview ? preview.previousId : (0, __hordeExtractPorts________.state).activeWorldId
    };
    if (legacyMode) {
        // If the first sharding transaction could not fit beside the legacy
        // record, continue saving complete timelines in the old format until
        // the next restart instead of silently dropping turns.
        records.worldInstances = instances;
    } else records.worldInstanceIndex = instanceIds;
    // The first v2 save atomically writes every shard, the index, and an empty
    // legacy record. A failed transaction leaves the complete v1 map intact.
    if (migrate) records.worldInstances = {};
    changedIds.forEach(id => { records[`worldInstance:${id}`] = instances[id]; });
    (0, __hordeExtractPorts________.pendingWorldSnapshotBackups).forEach((backup, key) => {
        if (!preview || backup.worldId !== preview.id) records[key] = backup;
    });
    if (previousIds) previousIds.forEach(id => {
        if (!Object.hasOwn(instances, id)) records[`worldInstance:${id}`] = null;
    });
    if (savingWorldMedia) {
        records.worldMediaAssets = Object.fromEntries(worldSource.map(world => [
            world.id,
            (0, __hordeExtractPorts________.safeJsonClone)(Array.isArray(world.mediaAssets) ? world.mediaAssets : [])
        ]));
        __hordeExtractPorts________.worldMediaDirty = false;
    }
    return { records, storedWorlds, instanceIds, recoverySnapshots, instances };
}

async function loadPersistedWorldInstances() {
    __hordeExtractPorts________.worldMigrationDeferred = false;
    const index = await (0, __hordeExtractPorts________.HordeDB).get('worldInstanceIndex');
    if (index == null) {
        __hordeExtractPorts________.persistedWorldInstanceIds = null;
        const legacy = await (0, __hordeExtractPorts________.HordeDB).get('worldInstances');
        if (legacy != null && !isPlainObject(legacy)) throw new Error('Saved World timelines are damaged. Restore a verified backup.');
        return legacy || {};
    }
    if (!Array.isArray(index) || index.length > 10000 || new Set(index).size !== index.length
        || index.some(id => typeof id !== 'string' || !id || id.length > 160
            || ['__proto__', 'prototype', 'constructor'].includes(id))) {
        throw new Error('Saved World timeline index is damaged. Restore a verified backup.');
    }
    const shards = await Promise.all(index.map(id => (0, __hordeExtractPorts________.HordeDB).get(`worldInstance:${id}`)));
    if (shards.some(instance => !isPlainObject(instance))) {
        throw new Error('A saved World timeline is missing or damaged. Restore a verified backup.');
    }
    __hordeExtractPorts________.persistedWorldInstanceIds = new Set(index);
    return Object.fromEntries(index.map((id, indexNumber) => [id, shards[indexNumber]]));
}

async function commitWorldMigrationAware(records, { legacyInstances = (0, __hordeExtractPorts________.state).worldInstances } = {}) {
    try {
        await (0, __hordeExtractPorts________.HordeDB).setMultiple(records, { managedRetry: true });
        for (const key of (0, __hordeExtractPorts________.pendingWorldSnapshotBackups).keys()) {
            if (Object.hasOwn(records, key)) (0, __hordeExtractPorts________.pendingWorldSnapshotBackups).delete(key);
        }
        return !(0, __hordeExtractPorts________.worldMigrationDeferred);
    } catch (error) {
        const quota = error?.name === 'QuotaExceededError' || /quota/i.test(error?.message || '');
        if ((0, __hordeExtractPorts________.persistedWorldInstanceIds) !== null || !Object.hasOwn(records, 'worldInstanceIndex') || !quota) throw error;
        // The failed transaction was atomic. A second, complete legacy save
        // preserves this turn while keeping older builds from seeing an
        // incomplete shard index. It may still fail if storage is truly full.
        const legacyRecords = Object.fromEntries(Object.entries(records).filter(([key]) =>
            key !== 'worldInstanceIndex' && !key.startsWith('worldInstance:')));
        legacyRecords.worldInstances = { ...legacyInstances };
        const preview = __hordeExtractPorts________.state.worldPlaytest;
        if (preview) delete legacyRecords.worldInstances[preview.id];
        await (0, __hordeExtractPorts________.HordeDB).setMultiple(legacyRecords, { managedRetry: true });
        for (const key of (0, __hordeExtractPorts________.pendingWorldSnapshotBackups).keys()) {
            if (Object.hasOwn(legacyRecords, key)) (0, __hordeExtractPorts________.pendingWorldSnapshotBackups).delete(key);
        }
        __hordeExtractPorts________.worldMigrationDeferred = true;
        if (!(0, __hordeExtractPorts________.worldMigrationNoticeShown)) {
            __hordeExtractPorts________.worldMigrationNoticeShown = true;
            (0, __hordeExtractPorts________.showToast)('World changes saved, but timeline optimization needs more browser storage. Export a backup, free space, then reload to retry.', 'error');
        }
        return false;
    }
}

async function persistWorldStateSnapshot({ includeActiveInstance = true, requestedWorldIds = [] } = {}) {
    const savingWorldMedia = (0, __hordeExtractPorts________.worldMediaDirty);
    try {
        if ((0, __hordeExtractPorts________.saveStateInFlight)) await (0, __hordeExtractPorts________.saveStateInFlight);
        // A World turn should not serialize every unrelated campaign. A full
        // app save above still flushes all shards for uncommon global edits.
        const snapshot = (0, __hordeExtractPorts________.worldRecordsForPersistence)(savingWorldMedia, {
            includeActiveInstance, instanceIdsToSave: requestedWorldIds
        });
        const migrated = await (0, __hordeExtractPorts________.commitWorldMigrationAware)(snapshot.records);
        __hordeExtractPorts________.lastPersistedWorldManifests = (0, __hordeExtractPorts________.safeJsonClone)(snapshot.storedWorlds);
        if (migrated) __hordeExtractPorts________.persistedWorldInstanceIds = new Set(snapshot.instanceIds);
        if (!(0, __hordeExtractPorts________.worldTurnPersistenceFence)) {
            const ids = new Set([...requestedWorldIds,
                ...(includeActiveInstance && (0, __hordeExtractPorts________.state).activeWorldId ? [(0, __hordeExtractPorts________.state).activeWorldId] : [])]);
            for (const id of ids) {
                const world = (0, __hordeExtractPorts________.state).worlds.find(item => item.id === id);
                const instance = (0, __hordeExtractPorts________.state).worldInstances?.[id];
                const timeline = instance?.sessions?.find(item => item.id === instance.activeSessionId);
                if (world && timeline) await (0, __hordeExtractPorts________.writeLivingWorldFile)(world, timeline);
            }
        }
    } catch (err) {
        if (savingWorldMedia) __hordeExtractPorts________.worldMediaDirty = true;
        if (err?.code === 'STATE_CONFLICT') {
            if (!(0, __hordeExtractPorts________.HordeDB).conflictNotified) (0, __hordeExtractPorts________.showToast)(err.message, 'error');
            (0, __hordeExtractPorts________.HordeDB).conflictNotified = true;
        } else if (err?.name === 'QuotaExceededError' || /quota/i.test(err?.message || '')) {
            (0, __hordeExtractPorts________.showToast)('⚠️ Storage FULL — World changes are NOT being saved. Export a backup now.', 'error');
        } else {
            (0, __hordeExtractPorts________.showToast)('World save failed: ' + (err.message || err), 'error');
        }
        console.error('saveWorldsState failed:', err);
        throw err;
    }
}

async function persistPreparedWorldTurn(world, sess, workingState) {
    const expectedVersion = Number(sess.worldStateVersion) || 0;
    const committed = await workingState.commit(async candidate => {
        if ((0, __hordeExtractPorts________.saveStateInFlight)) await (0, __hordeExtractPorts________.saveStateInFlight);
        if ((0, __hordeExtractPorts________.worldSaveInFlight)) await (0, __hordeExtractPorts________.worldSaveInFlight);
        if ((Number(sess.worldStateVersion) || 0) !== expectedVersion)
            throw new Error('stale_working_state');
        const liveInstance = (0, __hordeExtractPorts________.state).worldInstances[world.id];
        if (!liveInstance || !Array.isArray(liveInstance.sessions))
            throw new Error('missing_world_instance');
        const sessionIndex = liveInstance.sessions.findIndex(item => item.id === sess.id);
        if (sessionIndex < 0) throw new Error('missing_world_session');
        if (world.id === __hordeExtractPorts________.state.worldPlaytest?.id) return;
        const preparedInstance = (0, __hordeExtractPorts________.safeJsonClone)(liveInstance);
        preparedInstance.sessions[sessionIndex] = candidate.session;
        const snapshot = (0, __hordeExtractPorts________.worldRecordsForPersistence)(false, {
            includeActiveInstance: false, instanceIdsToSave: [world.id],
            prepared: { worldId: world.id, world: candidate.world, instance: preparedInstance }
        });
        const migrated = await (0, __hordeExtractPorts________.commitWorldMigrationAware)(snapshot.records, {
            legacyInstances: snapshot.instances
        });
        __hordeExtractPorts________.lastPersistedWorldManifests = (0, __hordeExtractPorts________.safeJsonClone)(snapshot.storedWorlds);
        if (migrated) __hordeExtractPorts________.persistedWorldInstanceIds = new Set(snapshot.instanceIds);
        (0, __hordeExtractPorts________.state).worldRecoverySnapshots = snapshot.recoverySnapshots;
    }, expectedVersion).catch(error => {
        error.code ||= 'WORLD_TURN_PERSISTENCE_FAILED';
        throw error;
    });
    await (0, __hordeExtractPorts________.writeLivingWorldFile)(world, sess);
    return committed;
}

async function saveWorldsState({ worldId = null } = {}) {
    const preview = __hordeExtractPorts________.state.worldPlaytest;
    if (preview && (worldId || __hordeExtractPorts________.state.activeWorldId) === preview.id) return;
    if (worldId) (0, __hordeExtractPorts________.worldSaveRequestedIds).add(String(worldId));
    else __hordeExtractPorts________.worldSaveActiveRequested = true;
    __hordeExtractPorts________.worldSaveQueued = true;
    if ((0, __hordeExtractPorts________.worldSaveInFlight)) return (0, __hordeExtractPorts________.worldSaveInFlight);
    __hordeExtractPorts________.worldSaveInFlight = (async () => {
        do {
            __hordeExtractPorts________.worldSaveQueued = false;
            const includeActiveInstance = (0, __hordeExtractPorts________.worldSaveActiveRequested);
            const requestedWorldIds = [...(0, __hordeExtractPorts________.worldSaveRequestedIds)];
            __hordeExtractPorts________.worldSaveActiveRequested = false;
            __hordeExtractPorts________.worldSaveRequestedIds = new Set();
            try {
                await (0, __hordeExtractPorts________.persistWorldStateSnapshot)({ includeActiveInstance, requestedWorldIds });
            } catch (error) {
                __hordeExtractPorts________.worldSaveActiveRequested ||= includeActiveInstance;
                requestedWorldIds.forEach(id => (0, __hordeExtractPorts________.worldSaveRequestedIds).add(id));
                __hordeExtractPorts________.worldSaveQueued = true;
                throw error;
            }
        } while ((0, __hordeExtractPorts________.worldSaveQueued));
    })();
    try {
        await (0, __hordeExtractPorts________.worldSaveInFlight);
    } finally {
        __hordeExtractPorts________.worldSaveInFlight = null;
    }
}

function normalizeWorldPresentation(world) {
    if (!world || typeof world !== 'object') return null;
    const raw = isPlainObject(world.presentation) ? world.presentation : {};
    const mode = raw.mode === 'visual_novel' ? 'cinematic'
        : (['classic', 'cinematic'].includes(raw.mode) ? raw.mode : 'classic');
    // Preserve the object identity. World Studio controls keep a live reference
    // to this object while helpers such as worldMediaSummary() normalize it.
    // Replacing the object on every read orphaned those controls: a checked
    // toggle or generated map skin was written into the old object and then
    // silently disappeared on save/re-open.
    Object.assign(raw, {
        version: 1,
        enabled: raw.enabled === true,
        mode,
        playerCanOverride: raw.playerCanOverride !== false,
        artStyle: String(raw.artStyle || 'cinematic').slice(0, 80),
        artDirection: String(raw.artDirection || '').slice(0, 4000),
        accent: (0, __hordeExtractPorts________.cssColor)(raw.accent, '#E63946'),
        panelOpacity: livingClamp(raw.panelOpacity == null ? 88 : raw.panelOpacity, 35, 100),
        backgroundDim: livingClamp(raw.backgroundDim == null ? 68 : raw.backgroundDim, 0, 95),
        mapSkinAssetId: String(raw.mapSkinAssetId || '').slice(0, 160),
        imageProvider: ['inherit', 'openrouter', 'gptproto', 'nanogpt', 'horde', 'fal'].includes(raw.imageProvider) ? raw.imageProvider : 'inherit',
        imageModel: String(raw.imageModel || 'google/gemini-3.1-flash-lite-image').slice(0, 500)
    });
    world.presentation = raw;
    if (!Array.isArray(world.mediaAssets)) world.mediaAssets = [];
    world.mediaAssets = world.mediaAssets.filter(asset => isPlainObject(asset)
        && typeof asset.id === 'string' && typeof asset.data === 'string').slice(0, (0, __hordeExtractPorts________.WORLD_MEDIA_ASSET_LIMIT));
    return raw;
}
return { compressWorldShard, decodeWorldShard, worldPersistenceManifest, verifyWorldPersisted, livingWorldFileServiceAvailable, livingWorldFileRequest, livingWorldFileWorld, writeLivingWorldFile, migrateMissingLivingWorldFiles, worldRecordsForPersistence, loadPersistedWorldInstances, commitWorldMigrationAware, persistWorldStateSnapshot, persistPreparedWorldTurn, saveWorldsState, normalizeWorldPresentation };
}
__hordeExtractRoot________.HordeWorldPersistence = { create };
})(globalThis);
