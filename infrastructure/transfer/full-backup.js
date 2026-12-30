/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__________) {
function create(__hordeExtractPorts__________) {
function validateBackupData(value) {
    (0, __hordeExtractPorts__________.requirePlainObject)(value, 'Backup');
    if(value.vh2ServiceArchives!==undefined&&(!Array.isArray(value.vh2ServiceArchives)||value.vh2ServiceArchives.length>100||value.vh2ServiceArchives.some(a=>typeof a!=='string'||!/^[A-Za-z0-9+/=]+$/.test(a))))throw Error('Invalid VH2 service archives.');
    if ((value.vh2ServiceArchives || []).reduce((sum, source) => sum + source.length, 2 + (value.vh2ServiceArchives || []).length * 3)
        > 255 * 1024 * 1024) throw Error('Saved Virtual Human lives exceed this version’s 256 MB workspace-restore limit. Restore lives individually from the original installation.');
    if (value.vh2Checkpoints !== undefined) {
        (0, __hordeExtractPorts__________.requireArray)(value.vh2Checkpoints, 'Backup Virtual Human life checkpoints', { max: 100 });
        if (value.vh2Checkpoints.length && value.vh2ServiceArchives?.length) {
            throw Error('Backup mixes old and new Virtual Human life archives.');
        }
        const seen = new Set();
        for (const [index, checkpoint] of value.vh2Checkpoints.entries()) {
            (0, __hordeExtractPorts__________.requirePlainObject)(checkpoint, `Backup Virtual Human life checkpoint ${index + 1}`);
            (0, __hordeExtractPorts__________.requireSafeId)(checkpoint.worldId, `Backup Virtual Human life checkpoint ${index + 1} world id`);
            if (checkpoint.worldId.length > 100 || seen.has(checkpoint.worldId)
                || !(checkpoint.data instanceof Blob)
                || checkpoint.data.type !== (0, __hordeExtractPorts__________.VH2_FULL_BACKUP_CHECKPOINT_MIME)
                || !checkpoint.data.size || checkpoint.data.size > (0, __hordeExtractPorts__________.VH2_FULL_BACKUP_CHECKPOINT_LIMIT)) {
                throw Error('Backup has an invalid or duplicate Virtual Human life checkpoint.');
            }
            seen.add(checkpoint.worldId);
        }
    }
    if (value._format !== 'horde-studio-backup') throw new Error('Not a Horde Studio backup file');
    if (value._version !== 1) throw new Error(`Unsupported backup version: ${value._version ?? 'missing'}`);
    (0, __hordeExtractPorts__________.requireArray)(value.characters, 'Backup characters', { optional: true, max: 5000 });
    (0, __hordeExtractPorts__________.requireArray)(value.personas, 'Backup personas', { optional: true, max: 1000 });
    (0, __hordeExtractPorts__________.requireArray)(value.rooms, 'Backup rooms', { optional: true, max: 1000 });
    (0, __hordeExtractPorts__________.requireArray)(value.systemPresets, 'Backup presets', { optional: true, max: 1000 });
    (0, __hordeExtractPorts__________.requireArray)(value.worlds, 'Backup worlds', { optional: true, max: 1000 });
    (0, __hordeExtractPorts__________.requireArray)(value.videoWorlds, 'Backup Video Adventures', { optional: true, max: 1000 });
    (0, __hordeExtractPorts__________.requireArray)(value.companions, 'Backup Virtual Humans', { optional: true, max: 1000 });
    (value.characters || []).forEach((item, index) => (0, __hordeExtractPorts__________.validateCharacterData)(item, `Backup character ${index + 1}`));
    (value.rooms || []).forEach((item, index) => (0, __hordeExtractPorts__________.validateRoomData)(item, `Backup room ${index + 1}`));
    (value.personas || []).forEach((item, index) => {
        (0, __hordeExtractPorts__________.requirePlainObject)(item, `Backup persona ${index + 1}`);
        (0, __hordeExtractPorts__________.requireString)(item.name, `Backup persona ${index + 1} name`, { max: 300 });
        (0, __hordeExtractPorts__________.requireString)(item.text, `Backup persona ${index + 1} text`, { optional: true });
        (0, __hordeExtractPorts__________.requireString)(item.color, `Backup persona ${index + 1} color`, { optional: true, max: 20 });
        (0, __hordeExtractPorts__________.requireSafeId)(item.id, `Backup persona ${index + 1} id`, { optional: true });
    });
    (value.worlds || []).forEach((item, index) => (0, __hordeExtractPorts__________.validateWorldData)(item, `Backup world ${index + 1}`, { clone: false }));
    (value.videoWorlds || []).forEach((item, index) => {
        (0, __hordeExtractPorts__________.requirePlainObject)(item, `Backup Video Adventure ${index + 1}`);
        (0, __hordeExtractPorts__________.requireSafeId)(item.id, `Backup Video Adventure ${index + 1} id`);
        (0, __hordeExtractPorts__________.requireString)(item.name, `Backup Video Adventure ${index + 1} name`, { max: 120 });
        ['tagline', 'premise', 'visualStyle', 'openingShot', 'resolution', 'aspectRatio'].forEach(key =>
            (0, __hordeExtractPorts__________.requireString)(item[key], `Backup Video Adventure ${index + 1} ${key}`, { optional: true, max: key === 'openingShot' ? 6000 : 4000 }));
    });
    (value.companions || []).forEach((item, index) =>
        (0, __hordeExtractPorts__________.validateCompanionData)(item, `Backup Virtual Human ${index + 1}`));
    if (value.companionTimelines !== undefined) {
        (0, __hordeExtractPorts__________.requirePlainObject)(value.companionTimelines, 'Backup Virtual Human timelines');
        Object.entries(value.companionTimelines).forEach(([companionId, store]) =>
            (0, __hordeExtractPorts__________.validateCompanionTimelineStoreData)(store, `Backup timelines for ${companionId}`));
    }
    if (value.vh2Checkpoints !== undefined) {
        const checkpointIds = new Set(value.vh2Checkpoints.map(entry => entry.worldId));
        for (const store of Object.values(value.companionTimelines || {})) {
            for (const timeline of store.sessions || []) {
                for (const worldId of [timeline.vh2?.worldId, timeline.vh2?.archiveWorldId].filter(Boolean)) {
                    if (!checkpointIds.has(worldId)) {
                        throw Error('Backup is missing a Virtual Human life checkpoint. Existing browser data was not changed.');
                    }
                }
            }
        }
    }
    if (value.companionThreads !== undefined) {
        (0, __hordeExtractPorts__________.requirePlainObject)(value.companionThreads, 'Backup legacy Virtual Human threads');
    }
    if (value.companionVideoAssets !== undefined) {
        (0, __hordeExtractPorts__________.requirePlainObject)(value.companionVideoAssets, 'Backup Virtual Human video assets');
        if (Object.keys(value.companionVideoAssets).length > 1000) {
            throw new Error('Backup has too many Virtual Human video assets');
        }
        Object.entries(value.companionVideoAssets).forEach(([assetId, source]) => {
            (0, __hordeExtractPorts__________.requireSafeId)(assetId, 'Backup Virtual Human video asset id');
            if (source instanceof Blob) {
                if (!source.type.startsWith('video/') || source.size > 512 * 1024 * 1024) {
                    throw new Error(`Backup Virtual Human video asset ${assetId} is invalid`);
                }
            } else {
                (0, __hordeExtractPorts__________.requireString)(source, `Backup Virtual Human video asset ${assetId}`, { max: 512 * 1024 * 1024 });
            }
            if (!(source instanceof Blob) && !/^data:video\/[a-z0-9.+-]+;base64,/i.test(source)) {
                throw new Error(`Backup Virtual Human video asset ${assetId} is invalid`);
            }
        });
    }
    if (value.chatAssets !== undefined) {
        (0, __hordeExtractPorts__________.requirePlainObject)(value.chatAssets, 'Backup Chat assets');
        if (Object.keys(value.chatAssets).length > 5000) throw new Error('Backup has too many Chat assets');
        Object.entries(value.chatAssets).forEach(([assetId, source]) => {
            (0, __hordeExtractPorts__________.requireSafeId)(assetId, 'Backup Chat asset id');
            if (source instanceof Blob) {
                if (!/^(?:image|video|audio)\/[a-z0-9.+-]+$|^application\/pdf$/i.test(source.type)
                    || source.size > 128 * 1024 * 1024) throw new Error(`Backup Chat asset ${assetId} is invalid`);
            } else {
                (0, __hordeExtractPorts__________.requireString)(source, `Backup Chat asset ${assetId}`, { max: 128 * 1024 * 1024 });
            }
            if (!(source instanceof Blob) && !/^data:(?:image|video|audio|application\/pdf)\/[a-z0-9.+-]+;base64,/i.test(source)
                && !/^data:application\/pdf;base64,/i.test(source)) {
                throw new Error(`Backup Chat asset ${assetId} is invalid`);
            }
        });
    }
    (value.systemPresets || []).forEach((item, index) => {
        (0, __hordeExtractPorts__________.requirePlainObject)(item, `Backup preset ${index + 1}`);
        (0, __hordeExtractPorts__________.requireString)(item.name, `Backup preset ${index + 1} name`, { max: 300 });
        (0, __hordeExtractPorts__________.requireSafeId)(item.id, `Backup preset ${index + 1} id`, { optional: true });
        (0, __hordeExtractPorts__________.validatePresetData)(item.data, `Backup preset ${index + 1}`);
    });
    ['chats', 'chatContinuities', 'activeSessionId', 'globalSettings', 'theme', 'worldInstances', 'worldRecoverySnapshots', 'videoWorldSessions'].forEach(key => {
        if (value[key] !== undefined) (0, __hordeExtractPorts__________.requirePlainObject)(value[key], `Backup ${key}`);
    });
    if (Object.keys(value.worldRecoverySnapshots || {}).length > 30) {
        throw new Error('Backup has too many recoverable Worlds');
    }
    Object.entries(value.worldRecoverySnapshots || {}).forEach(([worldId, recovery]) => {
        (0, __hordeExtractPorts__________.requireSafeId)(worldId, 'Backup recoverable World id');
        (0, __hordeExtractPorts__________.requirePlainObject)(recovery, `Backup recoverable World ${worldId}`);
        (0, __hordeExtractPorts__________.validateWorldData)(recovery.world, `Backup recoverable World ${worldId}`, { clone: false });
        (0, __hordeExtractPorts__________.requireString)(recovery.capturedAt, `Backup recoverable World ${worldId} date`, { optional: true, max: 100 });
        (0, __hordeExtractPorts__________.requireString)(recovery.reason, `Backup recoverable World ${worldId} reason`, { optional: true, max: 500 });
    });
    Object.entries(value.chatContinuities || {}).forEach(([continuityId, continuity]) => {
        (0, __hordeExtractPorts__________.requirePlainObject)(continuity, `Chat continuity ${continuityId}`);
        (0, __hordeExtractPorts__________.requireArray)(continuity.records, `Chat continuity ${continuityId} records`, { optional: true, max: 50000 });
        (continuity.records || []).forEach((record, index) => {
            (0, __hordeExtractPorts__________.requirePlainObject)(record, `Chat continuity ${continuityId} memory ${index + 1}`);
            (0, __hordeExtractPorts__________.requireString)(record.text, `Chat continuity ${continuityId} memory ${index + 1} text`);
            (0, __hordeExtractPorts__________.requireArray)(record.embedding, `Chat continuity ${continuityId} memory ${index + 1} embedding`, { optional: true, max: 10000 });
        });
    });
    Object.entries(value.chats || {}).forEach(([ownerId, sessions]) => {
        (0, __hordeExtractPorts__________.requireArray)(sessions, `Chat sessions for ${ownerId}`, { max: 5000 });
        sessions.forEach((session, index) => {
            (0, __hordeExtractPorts__________.requirePlainObject)(session, `Chat session ${index + 1}`);
            (0, __hordeExtractPorts__________.requireArray)(session.messages, `Chat session ${index + 1} messages`, { optional: true, max: 100000 });
            (session.messages || []).forEach((message, messageIndex) => {
                (0, __hordeExtractPorts__________.requirePlainObject)(message, `Chat message ${messageIndex + 1}`);
                (0, __hordeExtractPorts__________.requireString)(message.role, `Chat message ${messageIndex + 1} role`, { max: 20 });
                (0, __hordeExtractPorts__________.requireString)(message.content, `Chat message ${messageIndex + 1} content`);
            });
        });
    });
    Object.entries(value.worldInstances || {}).forEach(([worldId, instance]) => {
        (0, __hordeExtractPorts__________.requirePlainObject)(instance, `World instance ${worldId}`);
        (0, __hordeExtractPorts__________.requireArray)(instance.sessions, `World instance ${worldId} sessions`, { optional: true, max: 5000 });
        (instance.sessions || []).forEach((session, index) => {
            (0, __hordeExtractPorts__________.requirePlainObject)(session, `World session ${index + 1}`);
            (0, __hordeExtractPorts__________.requireArray)(session.history, `World session ${index + 1} history`, { optional: true, max: 250000 });
            (session.history || []).forEach((message, messageIndex) => {
                (0, __hordeExtractPorts__________.requirePlainObject)(message, `World message ${messageIndex + 1}`);
                (0, __hordeExtractPorts__________.requireString)(message.role, `World message ${messageIndex + 1} role`, { max: 20 });
                (0, __hordeExtractPorts__________.requireString)(message.text, `World message ${messageIndex + 1} text`, { max: 2_000_000 });
            });
            (0, __hordeExtractPorts__________.requireArray)(session.quests, `World session ${index + 1} quests`, { optional: true, max: 500 });
            (session.quests || []).forEach((quest, questIndex) => {
                const questLabel = `World session ${index + 1} quest ${questIndex + 1}`;
                (0, __hordeExtractPorts__________.requirePlainObject)(quest, questLabel);
                ['id', 'title', 'description', 'giver', 'status', 'completionNote', 'rewardReceipt'].forEach(key =>
                    (0, __hordeExtractPorts__________.requireString)(quest[key], `${questLabel} ${key}`, { optional: true, max: key === 'description' ? 1000 : 500 }));
                (0, __hordeExtractPorts__________.requireArray)(quest.objectives, `${questLabel} objectives`, { optional: true, max: 100 });
                (quest.objectives || []).forEach((objective, objectiveIndex) => {
                    const objectiveLabel = `${questLabel} objective ${objectiveIndex + 1}`;
                    (0, __hordeExtractPorts__________.requirePlainObject)(objective, objectiveLabel);
                    ['id', 'text', 'type', 'target', 'expected', 'status'].forEach(key =>
                        (0, __hordeExtractPorts__________.requireString)(objective[key], `${objectiveLabel} ${key}`, { optional: true, max: 500 }));
                    ['required', 'current'].forEach(key => {
                        if (objective[key] !== undefined && (!Number.isFinite(Number(objective[key])) || Math.abs(Number(objective[key])) > 1e9)) {
                            throw new Error(`${objectiveLabel} ${key} is invalid`);
                        }
                    });
                });
                if (quest.rewards !== undefined) {
                    (0, __hordeExtractPorts__________.requirePlainObject)(quest.rewards, `${questLabel} rewards`);
                    (0, __hordeExtractPorts__________.requireArray)(quest.rewards.items, `${questLabel} reward items`, { optional: true, max: 100 });
                    (quest.rewards.items || []).forEach((item, itemIndex) =>
                        (0, __hordeExtractPorts__________.requireString)(item, `${questLabel} reward item ${itemIndex + 1}`, { max: 160 }));
                    if (quest.rewards.stats !== undefined) (0, __hordeExtractPorts__________.requirePlainObject)(quest.rewards.stats, `${questLabel} reward stats`);
                    if (quest.rewards.stat_changes !== undefined) (0, __hordeExtractPorts__________.requirePlainObject)(quest.rewards.stat_changes, `${questLabel} reward stat changes`);
                    (0, __hordeExtractPorts__________.requireArray)(quest.rewards.factionReputation || quest.rewards.faction_reputation,
                        `${questLabel} faction rewards`, { optional: true, max: 100 });
                }
            });
            if (session.entityStates !== undefined) (0, __hordeExtractPorts__________.requirePlainObject)(session.entityStates, `World session ${index + 1} entity states`);
            if (session.playerStats !== undefined) {
                (0, __hordeExtractPorts__________.requirePlainObject)(session.playerStats, `World session ${index + 1} player stats`);
                if (Object.keys(session.playerStats).length > 500) throw new Error(`World session ${index + 1} has too many player stats`);
                Object.entries(session.playerStats).forEach(([key, amount]) => {
                    (0, __hordeExtractPorts__________.requireSafeId)(key, `World session ${index + 1} player stat id`);
                    if (!Number.isFinite(Number(amount)) || Math.abs(Number(amount)) > 1e12) {
                        throw new Error(`World session ${index + 1} player stat ${key} is invalid`);
                    }
                });
            }
            if (session.playerState !== undefined) {
                (0, __hordeExtractPorts__________.requirePlainObject)(session.playerState, `World session ${index + 1} player state`);
                (0, __hordeExtractPorts__________.requireString)(session.playerState.status, `World session ${index + 1} player status`, { optional: true, max: 40 });
                if (session.playerState.status !== undefined && !['active', 'incapacitated', 'dead'].includes(session.playerState.status)) {
                    throw new Error(`World session ${index + 1} player status is invalid`);
                }
                (0, __hordeExtractPorts__________.requireArray)(session.playerState.conditions, `World session ${index + 1} player conditions`, { optional: true, max: 50 });
            }
            (0, __hordeExtractPorts__________.requireArray)(session.checkHistory, `World session ${index + 1} check history`, { optional: true, max: 1000 });
        });
    });
    // The freshly parsed archive is already detached from the live state. A
    // second deep clone doubles peak memory for large campaign restores.
    return value;
}

function redactGlobalSettingsCredentials(settings) {
    const copy = (0, __hordeExtractPorts__________.safeJsonClone)(isPlainObject(settings) ? settings : {});
    // Loopback credentials are still credentials. Keep URLs, model choices and
    // policies portable, but never put secrets into a shareable backup.
    delete copy.localApiKey;
    delete copy.embeddingApiKey;
    delete copy.localTtsApiKey;
    delete copy.localImageApiKey;
    if (isPlainObject(copy.vh2SelfHosts)) {
        copy.vh2SelfHosts = Object.fromEntries(Object.entries(copy.vh2SelfHosts).map(([id, host]) => [id, {...host, accessToken:''}]));
    }
    if (isPlainObject(copy.labs)) delete copy.labs.apiKey;
    return copy;
}

async function assertBackupSourceRevision(expected, label) {
    const saved = await (0, __hordeExtractPorts__________.HordeDB).get('stateRevision');
    const actual = Number.isSafeInteger(saved) ? saved : 0;
    if ((0, __hordeExtractPorts__________.HordeDB).revision !== expected || actual !== expected) {
        throw new Error(`${label} changed in another tab or during export. Reload this tab, then export again. No stale file was downloaded.`);
    }
}

function inMemoryBackupPayload() {
    const preview = __hordeExtractPorts__________.state.worldPlaytest;
    const instances = { ...__hordeExtractPorts__________.state.worldInstances };
    if (preview) delete instances[preview.id];
    ((0, __hordeExtractPorts__________.state).companions || []).forEach(companion => (0, __hordeExtractPorts__________.persistCompanionRuntime)(companion));
    return {
        _format: 'horde-studio-backup',
        _version: 1,
        _exportedAt: new Date().toISOString(),
        globalSettings: (0, __hordeExtractPorts__________.redactGlobalSettingsCredentials)((0, __hordeExtractPorts__________.state).globalSettings),
        characters: (0, __hordeExtractPorts__________.state).characters,
        chats: (0, __hordeExtractPorts__________.state).chats,
        chatContinuities: (0, __hordeExtractPorts__________.state).chatContinuities,
        activeSessionId: (0, __hordeExtractPorts__________.state).activeSessionId,
        personas: (0, __hordeExtractPorts__________.state).personas,
        activePersonaId: (0, __hordeExtractPorts__________.state).activePersonaId,
        rooms: (0, __hordeExtractPorts__________.state).rooms,
        theme: (0, __hordeExtractPorts__________.state).theme,
        systemPresets: (0, __hordeExtractPorts__________.state).systemPresets,
        regexScripts: (0, __hordeExtractPorts__________.state).regexScripts,
        worlds: (__hordeExtractPorts__________.state.worlds || []).filter(world => !preview || world.id !== preview.id),
        worldInstances: instances,
        worldRecoverySnapshots: (0, __hordeExtractPorts__________.state).worldRecoverySnapshots,
        activeWorldId: preview ? preview.previousId : __hordeExtractPorts__________.state.activeWorldId,
        videoWorlds: (0, __hordeExtractPorts__________.state).videoWorlds,
        videoWorldSessions: (0, __hordeExtractPorts__________.state).videoWorldSessions,
        activeVideoWorldId: (0, __hordeExtractPorts__________.state).activeVideoWorldId,
        companions: (0, __hordeExtractPorts__________.state).companions,
        companionThreads: (0, __hordeExtractPorts__________.state).companionThreads,
        companionTimelines: (0, __hordeExtractPorts__________.portableCompanionTimelineState)((0, __hordeExtractPorts__________.state).companionTimelines),
        activeCompanionId: (0, __hordeExtractPorts__________.state).activeCompanionId
    };
}

async function exportEmergencyMemoryBackup() {
    // This is intentionally not called a full backup: IndexedDB-only media and
    // service checkpoints may be unavailable after storage failure.
    const payload = structuredClone({
        ...(0, __hordeExtractPorts__________.inMemoryBackupPayload)(),
        _emergencyMemoryOnly: {
            reason: 'IndexedDB saving was unavailable',
            omittedChatAssets: true,
            omittedCompanionVideoAssets: true,
            omittedVirtualHumanServiceLives: true
        },
        chatAssets: {},
        companionVideoAssets: {}
    });
    const blob = await HordeLargeArchive.pack(payload, 'full-backup');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `horde_EMERGENCY_memory_${new Date().toISOString().slice(0, 10)}.hordebackup`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    (0, __hordeExtractPorts__________.showToast)('Emergency memory copy downloaded. It is not a full backup: separately stored media and Virtual Human service lives may be missing.', 'error');
}

async function exportFullBackup() {
    if ((0, __hordeExtractPorts__________.chatTurnInProgress) || (0, __hordeExtractPorts__________.generationController) || window.HordeVideoWorlds?.hasPendingWork?.()) throw new Error('A chat reply or video generation is still running. Finish it before exporting a full backup.');
    if ((0, __hordeExtractPorts__________.worldTurnInProgress) || (0, __hordeExtractPorts__________.worldMutationInProgress)) throw new Error('A World turn is still generating. Stop or finish it before exporting a full backup.');
    if ((0, __hordeExtractPorts__________.hasUnsettledCompanionWork)()) throw new Error('A Virtual Human reply or background action is still running. Wait for it to finish before exporting a full backup.');
    const backupButton = document.getElementById('backup-all-btn');
    if (backupButton?.disabled) return;
    const originalLabel = backupButton?.textContent;
    if (backupButton) { backupButton.disabled = true; backupButton.textContent = 'Preparing complete backup…'; }
    try {
    await Promise.all([(0, __hordeExtractPorts__________.saveStateInFlight), (0, __hordeExtractPorts__________.worldSaveInFlight), (0, __hordeExtractPorts__________.virtualHumanSaveInFlight)].filter(Boolean));
    const startingRevision = (0, __hordeExtractPorts__________.HordeDB).revision;
    await (0, __hordeExtractPorts__________.assertBackupSourceRevision)(startingRevision, 'Saved data');
    if ((0, __hordeExtractPorts__________.chatTurnInProgress) || (0, __hordeExtractPorts__________.generationController) || window.HordeVideoWorlds?.hasPendingWork?.()) throw new Error('A chat reply or video generation started during backup export. Finish it before exporting a full backup.');
    if ((0, __hordeExtractPorts__________.worldTurnInProgress) || (0, __hordeExtractPorts__________.worldMutationInProgress)) throw new Error('A World turn started during backup export. No incomplete file was downloaded; try again when it finishes.');
    if ((0, __hordeExtractPorts__________.hasUnsettledCompanionWork)()) throw new Error('A Virtual Human action started during backup export. No incomplete file was downloaded; try again when it finishes.');
    const companionVideoAssets = {};
    const assetIds = new Set(((0, __hordeExtractPorts__________.state).companions || []).flatMap(companion => [
        ...(companion.videoJobs || []), ...(companion.startingVideoClips || []),
        ...((0, __hordeExtractPorts__________.state).companionTimelines?.[companion.id]?.sessions || []).flatMap(t => t.runtime?.videoJobs || [])
    ].map(job => String(job.assetId || '')).filter(Boolean)));
    for (const assetId of assetIds) {
        const blob = await (0, __hordeExtractPorts__________.HordeDB).get(`companionVideoAsset:${assetId}`);
        if (!(blob instanceof Blob)) throw Error(`Full backup stopped: video asset ${assetId} is missing. Use the emergency memory copy if storage cannot be repaired.`);
        companionVideoAssets[assetId] = blob;
    }
    const chatAssets = {};
    const chatAssetIds = new Set(Object.values((0, __hordeExtractPorts__________.state).chats || {}).flatMap(sessions =>
        (Array.isArray(sessions) ? sessions : []).flatMap(session =>
            (Array.isArray(session?.messages) ? session.messages : []).flatMap(message =>
                (Array.isArray(message?.attachments) ? message.attachments : [])
                    .map(attachment => String(attachment?.id || '')).filter(Boolean)))));
    for (const assetId of chatAssetIds) {
        const blob = await (0, __hordeExtractPorts__________.HordeDB).get(`chatAsset:${assetId}`);
        if (!(blob instanceof Blob)) throw Error(`Full backup stopped: chat asset ${assetId} is missing. Use the emergency memory copy if storage cannot be repaired.`);
        chatAssets[assetId] = blob;
    }
    const vh2Checkpoints=[];
    const vh2Worlds=new Set(Object.values((0, __hordeExtractPorts__________.state).companionTimelines||{}).flatMap(store=>(store.sessions||[])
        .flatMap(t=>[t.vh2?.worldId,t.vh2?.archiveWorldId]).filter(Boolean)));
    for(const worldId of vh2Worlds){
        const timeline=typeof vh2TimelineForWorld==='function'?vh2TimelineForWorld(worldId):null;
        const response=typeof vh2Fetch==='function'
            ? await vh2Fetch(timeline,'/vh2/transfer-checkpoint?worldId='+encodeURIComponent(worldId),{timeoutMs:1800000})
            : await fetch((0, __hordeExtractPorts__________.mcpBridgeBase)()+'/vh2/transfer-checkpoint?worldId='+encodeURIComponent(worldId));
        if (!response.ok) {
            const detail = await response.json().then(body => body?.error || body?.message, () => '');
            throw Error(`Full backup stopped: a Virtual Human life could not be exported (${detail || `HTTP ${response.status}`}). No incomplete backup was downloaded.`);
        }
        const checkpoint=await response.blob();
        if (checkpoint.type !== (0, __hordeExtractPorts__________.VH2_FULL_BACKUP_CHECKPOINT_MIME) || !checkpoint.size
            || checkpoint.size > (0, __hordeExtractPorts__________.VH2_FULL_BACKUP_CHECKPOINT_LIMIT)) {
            throw Error(`Full backup stopped: Virtual Human life ${worldId} did not return a supported checkpoint under 2 GB. No incomplete backup was downloaded.`);
        }
        vh2Checkpoints.push({worldId,data:checkpoint});
    }
    const payload = {
        ...(0, __hordeExtractPorts__________.inMemoryBackupPayload)(),
        vh2Checkpoints,
        companionVideoAssets,
        chatAssets
    };
    const blob = await HordeLargeArchive.pack(payload, 'full-backup', message => {
        if (backupButton) backupButton.textContent = message;
    });
    await (0, __hordeExtractPorts__________.assertBackupSourceRevision)(startingRevision, 'Saved data');
    if ((0, __hordeExtractPorts__________.chatTurnInProgress) || (0, __hordeExtractPorts__________.generationController) || window.HordeVideoWorlds?.hasPendingWork?.()) throw new Error('A chat reply or video generation started during backup export. Finish it before exporting a full backup.');
    if ((0, __hordeExtractPorts__________.worldTurnInProgress) || (0, __hordeExtractPorts__________.worldMutationInProgress)) throw new Error('A World turn started during backup export. No incomplete file was downloaded; try again when it finishes.');
    if ((0, __hordeExtractPorts__________.hasUnsettledCompanionWork)()) throw new Error('A Virtual Human action started during backup export. No incomplete file was downloaded; try again when it finishes.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `horde_backup_${new Date().toISOString().slice(0, 10)}.hordebackup`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    (0, __hordeExtractPorts__________.showToast)(`Full backup exported (${(0, __hordeExtractPorts__________.formatByteSize)(blob.size)}). Keep this file somewhere safe.`, 'success');
    } finally {
        if (backupButton) { backupButton.disabled = false; backupButton.textContent = originalLabel; }
    }
}

async function importFullBackup(file) {
    try {
            const magic = new Uint8Array(await file.slice(0, 4).arrayBuffer());
            const isZip = magic[0] === 80 && magic[1] === 75 && magic[2] === 3 && magic[3] === 4;
            if (!isZip && file.size > 512 * 1024 * 1024) {
                throw new Error('Legacy JSON backups over 512 MB cannot be restored. Export a ZIP backup from the original installation.');
            }
            const data = (0, __hordeExtractPorts__________.validateBackupData)(isZip
                ? await HordeLargeArchive.unpack(file, 'full-backup')
                : JSON.parse(await file.text()));
            const recoverableWorldCount=Object.keys(data.worldRecoverySnapshots || {}).length;
            (0, __hordeExtractPorts__________.showConfirmModal)('Restore Backup',
                `This will REPLACE all current browser data with the backup from ${data._exportedAt ? data._exportedAt.slice(0, 10) : 'unknown date'} (${(data.characters || []).length} chat characters, ${(data.companions || []).length} virtual humans, ${(data.worlds || []).length} worlds, ${recoverableWorldCount} recoverable World${recoverableWorldCount === 1 ? '' : 's'}).${data._emergencyMemoryOnly ? ' WARNING: This is an emergency memory-only copy. Separately stored chat/video assets and Virtual Human service lives are NOT included; restore those from a separate verified backup if needed.' : ''}${data.vh2Checkpoints?.length ? ' Saved Virtual Human lives also restore into the local service. Existing lives are never overwritten; an unchanged retry of this exact backup can finish an interrupted restore.' : data.vh2ServiceArchives?.length ? ' Saved Virtual Human lives also restore into the local service. Existing service lives are never overwritten.' : ''} Continue?`,
                async () => {
                    let serviceRestoreAttempted=false,serviceRestoreCommitted=false;
                    try {
                    if (data.companions === undefined) data.companions = [];
                    if (data.companionThreads === undefined) data.companionThreads = {};
                    if (data.companionTimelines === undefined) data.companionTimelines = {};
                    if (data.activeCompanionId === undefined) data.activeCompanionId = null;
                    if (data.videoWorlds === undefined) data.videoWorlds = [];
                    if (data.videoWorldSessions === undefined) data.videoWorldSessions = {};
                    if (data.activeVideoWorldId === undefined) data.activeVideoWorldId = null;
                    if (data.globalSettings) data.globalSettings = (0, __hordeExtractPorts__________.redactGlobalSettingsCredentials)(data.globalSettings);
                    if (data.chatContinuities === undefined) data.chatContinuities = {};
                    if (data.worldRecoverySnapshots === undefined) data.worldRecoverySnapshots = {};
                    const keys = ['globalSettings', 'characters', 'chats', 'chatContinuities', 'activeSessionId',
                        'personas', 'activePersonaId', 'rooms', 'theme', 'systemPresets', 'regexScripts',
                        'worlds', 'worldInstances', 'worldRecoverySnapshots', 'activeWorldId', 'companions',
                        'companionThreads', 'companionTimelines', 'activeCompanionId',
                        'videoWorlds', 'videoWorldSessions', 'activeVideoWorldId'];
                    const assetRecords = {};
                    for (const [assetId, source] of Object.entries(data.companionVideoAssets || {})) {
                        const blob = source instanceof Blob ? source : await fetch(source).then(response => response.blob());
                        assetRecords[`companionVideoAsset:${assetId}`] = blob;
                    }
                    for (const [assetId, source] of Object.entries(data.chatAssets || {})) {
                        const blob = source instanceof Blob ? source : await fetch(source).then(response => response.blob());
                        assetRecords[`chatAsset:${assetId}`] = blob;
                    }
                    // Do not replace an in-flight turn with a stale backup
                    // snapshot. Media and canonical state then commit together
                    // in one IndexedDB transaction, or neither changes.
                    await Promise.all([(0, __hordeExtractPorts__________.saveStateInFlight), (0, __hordeExtractPorts__________.worldSaveInFlight), (0, __hordeExtractPorts__________.virtualHumanSaveInFlight)].filter(Boolean));
                    if ((0, __hordeExtractPorts__________.chatTurnInProgress) || (0, __hordeExtractPorts__________.generationController) || window.HordeVideoWorlds?.hasPendingWork?.()) {
                        throw new Error('A chat reply or video generation is still running. Finish it before restoring a backup.');
                    }
                    if ((0, __hordeExtractPorts__________.worldTurnInProgress) || (0, __hordeExtractPorts__________.worldMutationInProgress)) {
                        throw new Error('A World turn is still generating. Stop or finish it before restoring a backup.');
                    }
                    if ((0, __hordeExtractPorts__________.hasUnsettledCompanionWork)()) {
                        throw new Error('A Virtual Human reply or background action is still running. Wait for it to finish before restoring a backup.');
                    }
                    const savedRevision = await (0, __hordeExtractPorts__________.HordeDB).get('stateRevision');
                    if ((Number.isSafeInteger(savedRevision) ? savedRevision : 0) !== (0, __hordeExtractPorts__________.HordeDB).revision
                        || (0, __hordeExtractPorts__________.HordeDB).conflicted) {
                        throw new Error('Another tab changed saved data. Reload this tab before restoring; no Virtual Human service or browser data was changed.');
                    }
                    if (data.vh2Checkpoints?.length) {
                        const archives=data.vh2Checkpoints.map((entry,index)=>({worldId:entry.worldId,path:`lives/${String(index).padStart(4,'0')}.zip`}));
                        const entries=[['manifest.json',new Blob([JSON.stringify({format:'horde-vh2-workspace-checkpoints',version:1,archives})],{type:'application/json'})],
                            ...archives.map((archive,index)=>[archive.path,data.vh2Checkpoints[index].data])];
                        const packageFile=await HordeHumanPackage.zip(entries);
                        serviceRestoreAttempted=true;
                        const result=await (0, __hordeExtractPorts__________.mcpBridgeRequest)('/vh2/workspace/restore-checkpoints',{
                            method:'POST',body:packageFile,timeoutMs:1800000
                        });
                        const expected=new Set(archives.map(archive=>archive.worldId));
                        if (!Array.isArray(result.worlds) || result.worlds.length!==expected.size
                            || result.worlds.some(item=>!expected.delete(item?.worldId)) || expected.size) {
                            throw Error('The local service returned an incomplete Virtual Human restore receipt. Browser data was not changed; check the local service before retrying.');
                        }
                        serviceRestoreCommitted=true;
                    } else if (data.vh2ServiceArchives?.length) {
                        serviceRestoreAttempted=true;
                        const response=await fetch((0, __hordeExtractPorts__________.mcpBridgeBase)()+'/vh2/workspace/restore',{
                            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data.vh2ServiceArchives)
                        });
                        if(!response.ok)throw Error((await response.json()).error||'Virtual Human service restore failed.');
                        serviceRestoreCommitted=true;
                    }
                    if (data.vh2Checkpoints?.length || data.vh2ServiceArchives?.length || data._emergencyMemoryOnly) {
                        for(const store of Object.values(data.companionTimelines||{}))for(const timeline of store.sessions||[])if(timeline.vh2){
                            timeline.vh2.running=false;timeline.vh2.autoReplies=false;timeline.vh2.outbox=[];
                        }
                    }
                    // The original video provider may still be processing a
                    // request from the old installation. A restored queue
                    // must not automatically submit it again and charge twice.
                    const markUnfinishedClips = jobs => {
                        for (const job of Array.isArray(jobs) ? jobs : []) {
                            if (!['queued', 'submitting', 'generating', 'downloading'].includes(job?.status)) continue;
                            job.status = 'unknown';
                            job.error = 'Restored unfinished generation. Check the original provider result before retrying.';
                        }
                    };
                    for (const companion of data.companions || []) {
                        markUnfinishedClips(companion.videoJobs);
                        markUnfinishedClips(companion.startingVideoClips);
                    }
                    for (const store of Object.values(data.companionTimelines || {})) {
                        for (const timeline of store?.sessions || []) markUnfinishedClips(timeline.runtime?.videoJobs);
                    }
                    // Service restore can take minutes; check again before replacing browser state.
                    if ((0, __hordeExtractPorts__________.chatTurnInProgress) || (0, __hordeExtractPorts__________.generationController) || (0, __hordeExtractPorts__________.worldTurnInProgress) || (0, __hordeExtractPorts__________.worldMutationInProgress)
                        || (0, __hordeExtractPorts__________.hasUnsettledCompanionWork)() || window.HordeVideoWorlds?.hasPendingWork?.()) {
                        throw new Error('New work started while restoring the service. Browser data was kept; finish that work before retrying this backup.');
                    }
                    const previous = Object.fromEntries(keys.map(key => [key, (0, __hordeExtractPorts__________.state)[key]]));
                    const previousMediaDirty = (0, __hordeExtractPorts__________.worldMediaDirty);
                    try {
                        keys.forEach(key => { if (data[key] !== undefined) (0, __hordeExtractPorts__________.state)[key] = data[key]; });
                        __hordeExtractPorts__________.worldMediaDirty = true;
                        await (0, __hordeExtractPorts__________.saveState)({ allWorldInstances: true, replaceWorldLibrary: true, assetRecords });
                    } catch (error) {
                        keys.forEach(key => { (0, __hordeExtractPorts__________.state)[key] = previous[key]; });
                        __hordeExtractPorts__________.worldMediaDirty = previousMediaDirty;
                        throw error;
                    }
                    // Old, unreferenced attachment blobs are deliberately left
                    // recoverable. Unversioned post-commit deletion could race
                    // another tab and remove media still in use there.
                    (0, __hordeExtractPorts__________.showToast)('Backup restored! Reloading...', 'success');
                    (0, __hordeExtractPorts__________.clearStorageFailureBanner)();
                    setTimeout(() => window.location.reload(), 800);
                    } catch (error) {
                        const status=serviceRestoreCommitted
                            ? data.vh2Checkpoints?.length
                                ? 'browser data was kept, but the Virtual Human service lives were restored; retry this same backup if those lives have not changed'
                                : 'browser data was kept, but the Virtual Human service lives were restored; check the service before retrying'
                            : serviceRestoreAttempted
                                ? data.vh2Checkpoints?.length
                                    ? 'browser data was kept; retry this same backup after checking that restored service lives have not changed'
                                    : 'browser data was kept; check whether the Virtual Human service imported lives before retrying'
                                : 'existing data was kept';
                        (0, __hordeExtractPorts__________.showToast)(`Restore failed; ${status}: ${error.message}`, 'error');
                    }
                }, 'Restore & Reload', 'Cancel');
    } catch (err) {
        (0, __hordeExtractPorts__________.showToast)('Restore failed: ' + err.message, 'error');
    }
}

function purgeAllData() {
    (0, __hordeExtractPorts__________.showConfirmModal)('⚠️ Purge All Data', 'This will permanently delete all characters, settings, and memory. This action cannot be undone. Are you sure?', async () => {
        if ((0, __hordeExtractPorts__________.chatTurnInProgress) || (0, __hordeExtractPorts__________.generationController) || (0, __hordeExtractPorts__________.worldTurnInProgress) || (0, __hordeExtractPorts__________.worldMutationInProgress)
            || (0, __hordeExtractPorts__________.hasUnsettledCompanionWork)() || window.HordeVideoWorlds?.hasPendingWork?.()) {
            return (0, __hordeExtractPorts__________.showToast)('Finish active replies, World actions and media generations before deleting all data.', 'info');
        }
        try {
            (0, __hordeExtractPorts__________.HordeDB).close();
            await new Promise((resolve, reject) => {
                const request = indexedDB.deleteDatabase((0, __hordeExtractPorts__________.DB_NAME));
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error || new Error('Database deletion failed'));
                request.onblocked = () => {
                    // A blocked deletion remains pending and may complete later.
                    // Never report it as cancelled while the browser can still
                    // erase the database when another tab closes.
                    (0, __hordeExtractPorts__________.showStorageFailureBanner)(Error('Data deletion is waiting for other Horde Studio tabs to close. Keep this tab open; the purge is still pending.'));
                };
            });
            localStorage.clear();
            (0, __hordeExtractPorts__________.showToast)('All data purged. Reloading...', 'success');
            (0, __hordeExtractPorts__________.clearStorageFailureBanner)();
            window.location.reload();
        } catch (err) {
            (0, __hordeExtractPorts__________.showStorageFailureBanner)(Error(`Purge failed and this tab cannot safely save. Reload to reconnect to the original data: ${err.message}`));
            (0, __hordeExtractPorts__________.showToast)('Purge failed: ' + err.message, 'error');
        }
    }, 'Yes, Nuke Everything', 'Cancel');
}
return { validateBackupData, redactGlobalSettingsCredentials, assertBackupSourceRevision, inMemoryBackupPayload, exportEmergencyMemoryBackup, exportFullBackup, importFullBackup, purgeAllData };
}
(function (root, api) {
    root.HordeFullBackup = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot__________, { create });
})(globalThis);
