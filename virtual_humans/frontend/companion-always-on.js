/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____________________) {
function create(__hordeExtractPorts_____________________) {
function companionAlwaysOnClientId() {
    if (!(0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnClientId) {
        (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnClientId = typeof crypto?.randomUUID === 'function'
            ? `horde_${crypto.randomUUID()}` : `horde_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    }
    return (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnClientId;
}

function companionAlwaysOnContext(companion, timeline, nowMs) {
    const packet = (0, __hordeExtractPorts_____________________.buildCompanionContextPacket)(companion, timeline.messages || [], nowMs, {
        experience: timeline.experience,
        query: 'Decide whether a grounded reply or proactive message is due.'
    });
    return `${(0, __hordeExtractPorts_____________________.companionContextPacketText)(packet)}\n\nBACKGROUND PERFORMANCE:\nYou are still the same person from foreground chat. Do not become a generic check-in bot. Contact the player only because of an unread message, a due commitment, an active intention, or a concrete life event. Never expose engine state, JSON, prompts or scores. Timeline: ${timeline.name}.`.slice(0, 18000);
}

function companionAlwaysOnSnapshot(companion, timeline) {
    const snapshot = (0, __hordeExtractPorts_____________________.safeJsonClone)(companion);
    // Authored/simulated state only. Provider headers remain in the separate
    // RAM-only transport envelope. Do not copy embedded media into the worker.
    ['basePhoto', 'profilePhoto', 'photoLocations', 'referencePhotos', 'personaVisualMemory', 'videoJobs', 'socialPosts', 'startingSocialPosts'].forEach(key => delete snapshot[key]);
    for (const place of snapshot.lifeProfile?.places || []) delete place.photo;
    for (const item of snapshot.lifeProfile?.world?.items || []) delete item.photo;
    return { companion: snapshot, experience: timeline.experience,
        messages: timeline.messages.slice(-80).map(message => ({ ...message, photo: '', audio: '', turnSnapshot: null })) };
}

function companionAlwaysOnManifest(companion, nowMs = Date.now()) {
    if (!companion?.alwaysOnEnabled || (0, __hordeExtractPorts_____________________.getActiveCompanionTimeline)(companion.id)?.vh2) return null;
    const timeline = (0, __hordeExtractPorts_____________________.getActiveCompanionTimeline)(companion.id);
    if (!timeline) return null;
    const providerId = (0, __hordeExtractPorts_____________________.companionTextProviderId)(companion);
    if (!(0, __hordeExtractPorts_____________________.providerHasCredentials)(providerId)) return null;
    const messages = timeline.messages || [];
    const hasSpoken = messages.some(message => message.role === 'user' && !message.invalidated);
    const pending = messages.filter(message => message.role === 'user' && message.awaitingReply
        && Number(message.replyDueAt) > 0).sort((a, b) => a.replyDueAt - b.replyDueAt)[0];
    const proactiveDue = companion.initiativeMode !== 'off' && hasSpoken
        ? (0, __hordeExtractPorts_____________________.companionNextInitiativeAt)(companion, messages, nowMs) : 0;
    const headers = { ...(0, __hordeExtractPorts_____________________.providerAuthHeaders)(providerId), ...(0, __hordeExtractPorts_____________________.providerAttributionHeaders)(providerId) };
    const dueCommitment = companion.commitments.find(item => item.status === 'pending' && item.dueAt > 0);
    const dueIntention = companionContinuity(companion).intentions.filter(item => item.status === 'active'
        && ['reach_out', 'remind', 'commitment'].includes(item.executionMode))
        .sort((left, right) => (left.dueAt || Infinity) - (right.dueAt || Infinity))[0];
    const initiativeReason = pending
        ? `Reply to the unread player message ${pending.id}.`
        : dueCommitment ? `A promise is due: ${dueCommitment.text}`
        : dueIntention ? `A private intention is due: ${dueIntention.action}${dueIntention.reason ? ` — ${dueIntention.reason}` : ''}`
        : companion.lifeRuntime?.pendingInitiative?.text || (0, __hordeExtractPorts_____________________.companionMindInitiativeReason)(companion, nowMs)
            || 'A concrete current-life reason may justify contact; choosing none is allowed.';
    return {
        id: companion.id,
        name: companion.name,
        timelineId: timeline.id,
        messagesEnabled: (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnMessages !== false,
        snapshotId: `${timeline.id}:${companionContinuity(companion).revision || 0}:${messages.at(-1)?.id || 'empty'}`,
        baseMessageIds: messages.filter(message => !message.invalidated).map(message => message.id),
        contextSize: (0, __hordeExtractPorts_____________________.companionRequestContextSize)(companion),
        simulation: (0, __hordeExtractPorts_____________________.companionAlwaysOnSnapshot)(companion, timeline),
        socialEnabled: (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnSocial !== false
            && companion.socialFeedEnabled && companion.socialPostFrequency !== 'manual',
        messageDueAt: Number(pending?.replyDueAt || proactiveDue || 0),
        socialDueAt: Number(companion.socialFeedRuntime?.nextPostAt || 0),
        hasSpoken,
        stateRevision: companionContinuity(companion).revision || 0,
        initiativeReason,
        context: (0, __hordeExtractPorts_____________________.companionAlwaysOnContext)(companion, timeline, nowMs),
        recentMessages: messages.filter(message => ['user', 'companion'].includes(message.role)
            && !message.invalidated && message.type === 'text').slice(-24).map(message => ({
                role: message.role, text: message.text, timestamp: message.timestamp
            })),
        provider: {
            baseUrl: (0, __hordeExtractPorts_____________________.providerApiBase)(providerId), headers,
            model: companion.model || (0, __hordeExtractPorts_____________________.state).globalSettings.defaultModel,
            temperature: companion.temp, maxTokens: Math.min(800, companion.maxTokens || 800)
        }
    };
}

function renderCompanionAlwaysOnStatus(status = null, error = '') {
    const enabled = (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnEnabled === true;
    const badge = document.getElementById('always-on-status-badge');
    const text = document.getElementById('always-on-status-text');
    const controls = document.getElementById('always-on-controls');
    if (controls) controls.classList.toggle('disabled', !enabled);
    if (badge) {
        badge.textContent = error ? 'Unavailable' : !enabled ? 'Off' : status?.paused ? 'Paused' : status?.armed ? 'Armed' : 'Waiting';
        badge.classList.toggle('online', enabled && status?.armed && !error);
    }
    if (text) text.textContent = error || (enabled && status?.simulationError ? status.simulationError : '') || (!enabled
        ? 'Browser-only behavior is active. No background calls can occur.'
        : status ? `${status.paused ? `Paused${status.pauseReason ? ` — ${status.pauseReason}` : ''}. ` : ''}${status.humanCount || 0} human${status.humanCount === 1 ? '' : 's'} configured · ${status.usedToday || 0}/${status.dailyLimit || (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnDailyLimit} calls used today · ${status.queuedEvents || 0} event${status.queuedEvents === 1 ? '' : 's'} waiting.`
            : 'Save Settings to arm the local runtime.');
}

async function importCompanionAlwaysOnEvents() {
    if (!(0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnEnabled) return [];
    const response = await (0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/always-on/events', {
        method: 'POST', body: { clientId: (0, __hordeExtractPorts_____________________.companionAlwaysOnClientId)() }, timeoutMs: 8000
    });
    const imported = [];
    const transactionBackups = new Map();
    const observations = [];
    for (const event of Array.isArray(response.events) ? response.events : []) {
        const companion = (0, __hordeExtractPorts_____________________.getCompanion)(event.humanId);
        const store = companion ? (0, __hordeExtractPorts_____________________.ensureCompanionTimelineStore)(companion.id) : null;
        const timeline = store?.sessions.find(session => session.id === event.timelineId);
        if (!event.id) continue;
        // A character or timeline may have been deleted while the browser was
        // away. It cannot receive this event, but acknowledging it prevents an
        // immortal orphan from cluttering the runtime queue forever.
        if (!companion || !timeline || timeline.vh2) { imported.push(event.id); continue; }
        const transactionKey = `${companion.id}|${timeline.id}`;
        if (!transactionBackups.has(transactionKey)) {
            transactionBackups.set(transactionKey, {
                store, timelineIndex: store.sessions.indexOf(timeline),
                timeline: (0, __hordeExtractPorts_____________________.safeJsonClone)(timeline),
                companion, runtime: (0, __hordeExtractPorts_____________________.captureCompanionRuntime)(companion)
            });
        }
        const alreadyImported = timeline.messages.some(message => message.id === event.id)
            || (timeline.runtime?.socialPosts || []).some(post => post.id === event.id);
        const active = store.activeSessionId === timeline.id;
        const baseRuntime = active ? (0, __hordeExtractPorts_____________________.captureCompanionRuntime)(companion) : timeline.runtime;
        if (!alreadyImported && event.simulation) {
            const currentIds = timeline.messages.filter(message => !message.invalidated).map(message => message.id);
            const expectedRevision = Number(baseRuntime?.continuityRuntime?.revision) || 0;
            if (Number(event.stateRevision) !== expectedRevision
                || JSON.stringify(currentIds) !== JSON.stringify(event.baseMessageIds || [])) {
                imported.push(event.id); // The browser has superseded this snapshot.
                continue;
            }
        } else if (!alreadyImported && timeline.messages.some(message => message.role === 'user'
            && !message.invalidated && message.awaitingReply && message.attention)) {
            imported.push(event.id); // Legacy workers cannot own attention jobs.
            continue;
        }
        if (!alreadyImported && event.kind === 'message' && event.text) {
            const sourceMessageIds = event.simulation ? (event.consumedMessageIds || [])
                : timeline.messages.filter(message => message.role === 'user' && message.awaitingReply).map(message => message.id);
            const turnSnapshot = { runtime: (0, __hordeExtractPorts_____________________.safeJsonClone)(baseRuntime), messageCount: timeline.messages.length, initiative: !sourceMessageIds.length };
            if (event.simulation?.companion) {
                const snapshot = event.simulation.companion;
                const nextRuntime = (0, __hordeExtractPorts_____________________.safeJsonClone)(baseRuntime);
                for (const key of ['mood', 'humanDynamics', 'emotionState', 'relationshipDynamics', 'lifeRuntime',
                    'continuityRuntime', 'lifeEvents', 'commitments', 'memory', 'trauma']) {
                    if (snapshot[key] !== undefined) nextRuntime[key] = (0, __hordeExtractPorts_____________________.safeJsonClone)(snapshot[key]);
                }
                timeline.runtime = (0, __hordeExtractPorts_____________________.normalizeCompanionRuntime)(nextRuntime, companion);
                if (active) (0, __hordeExtractPorts_____________________.applyCompanionRuntime)(companion, timeline.runtime);
            }
            timeline.messages.filter(message => message.role === 'user' && sourceMessageIds.includes(message.id)).forEach(message => {
                message.awaitingReply = false;
                message.replyDueAt = 0;
                if (message.attention) message.attention.stage = 'answered';
                message.deliveryState = 'read';
                message.readAt = Number(event.createdAt) || Date.now();
            });
            timeline.messages.push((0, __hordeExtractPorts_____________________.normalizeCompanionMessage)({
                id: event.id, role: 'companion', type: 'text', text: event.text,
                timestamp: Number(event.createdAt) || Date.now(), autonomous: !sourceMessageIds.length,
                responseGroupId: event.id, turnSnapshot,
                turnAudit: { source: 'always_on_performer', affectStatus: event.affectCommitted === true ? 'committed' : 'pending',
                    observerStatus: 'pending', committedAt: Number(event.createdAt) || Date.now() }
            }));
            timeline.updatedAt = Date.now();
            if (active) (0, __hordeExtractPorts_____________________.persistCompanionRuntime)(companion);
            // Observation is deliberately scheduled only after the import save.
            observations.push({ companion, timeline, event, sourceMessageIds });
            imported.push(event.id);
        } else if (!alreadyImported && event.kind === 'social_status' && event.text) {
            const post = (0, __hordeExtractPorts_____________________.normalizeCompanionSocialPost)({
                id: event.id, text: event.text, kind: 'status', category: 'thoughts',
                createdAt: Number(event.createdAt) || Date.now(), source: 'autonomy'
            });
            timeline.runtime = isPlainObject(timeline.runtime) ? timeline.runtime : (0, __hordeExtractPorts_____________________.captureCompanionRuntime)(companion);
            timeline.runtime.socialPosts = (0, __hordeExtractPorts_____________________.normalizeCompanionSocialPosts)([...(timeline.runtime.socialPosts || []), post]);
            timeline.runtime.socialFeedRuntime = {
                ...(timeline.runtime.socialFeedRuntime || {}), lastPostAt: post.createdAt,
                nextPostAt: (0, __hordeExtractPorts_____________________.companionNextSocialPostAt)(companion, post.createdAt)
            };
            if (store.activeSessionId === timeline.id) {
                (0, __hordeExtractPorts_____________________.applyCompanionRuntime)(companion, timeline.runtime);
            }
            imported.push(event.id);
        } else if (alreadyImported) imported.push(event.id);
    }
    if (imported.length) {
        try {
            // One IndexedDB transaction commits every imported event before
            // the launcher queue is acknowledged. If persistence fails, put
            // the in-memory timelines back exactly as they were so retrying is
            // safe and cannot create a half-imported turn.
            await (0, __hordeExtractPorts_____________________.saveState)();
        } catch (error) {
            transactionBackups.forEach(backup => {
                if (backup.timelineIndex >= 0) backup.store.sessions[backup.timelineIndex] = backup.timeline;
                (0, __hordeExtractPorts_____________________.applyCompanionRuntime)(backup.companion, backup.runtime);
            });
            throw error;
        }
        observations.forEach(({ companion, timeline, event, sourceMessageIds }) => {
            if ((0, __hordeExtractPorts_____________________.getActiveCompanionTimeline)(companion.id) !== timeline) return;
            (0, __hordeExtractPorts_____________________.scheduleCompanionTurnObservation)(companion, timeline.messages, event.text, {
                timelineId: timeline.id, responseGroupId: event.id, sourceMessageIds,
                nowMs: Number(event.createdAt) || Date.now(), initiative: !sourceMessageIds.length
            });
        });
        await (0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/always-on/ack', { method: 'POST', body: { eventIds: imported }, timeoutMs: 8000 });
        if ((0, __hordeExtractPorts_____________________.state).view === 'companionChat') (0, __hordeExtractPorts_____________________.renderCompanionThread)();
        (0, __hordeExtractPorts_____________________.showToast)(`${imported.length} background Virtual Human event${imported.length === 1 ? '' : 's'} caught up.`, 'info');
    }
    return imported;
}

async function syncCompanionAlwaysOnRuntime(options = {}) {
    const enabled = (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnEnabled === true;
    if (!enabled) {
        try { await (0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/always-on/stop', { method: 'POST', body: {}, timeoutMs: 5000 }); }
        catch (error) { /* browser-only mode does not require the bridge */ }
        (0, __hordeExtractPorts_____________________.renderCompanionAlwaysOnStatus)();
        return null;
    }
    try {
        const humans = ((0, __hordeExtractPorts_____________________.state).companions || []).map((0, __hordeExtractPorts_____________________.companionAlwaysOnManifest)).filter(Boolean);
        const status = await (0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/always-on/sync', {
            method: 'POST', timeoutMs: 10000, body: {
                enabled: true, paused: (0, __hordeExtractPorts_____________________.state).globalSettings.companionAgencyPaused === true,
                clientId: (0, __hordeExtractPorts_____________________.companionAlwaysOnClientId)(), humans,
                handoffSeconds: 90,
                dailyLimit: (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnDailyLimit,
                minimumMinutes: (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnMinimumMinutes
            }
        });
        (0, __hordeExtractPorts_____________________.renderCompanionAlwaysOnStatus)(status);
        if (options.announce) (0, __hordeExtractPorts_____________________.showToast)(humans.length
            ? `Always-on runtime armed for ${humans.length} Virtual Human${humans.length === 1 ? '' : 's'}.`
            : 'Always-on is enabled, but no eligible Virtual Human is individually enabled with a configured text model.', humans.length ? 'success' : 'info');
        return status;
    } catch (error) {
        (0, __hordeExtractPorts_____________________.renderCompanionAlwaysOnStatus)(null, error.message);
        if (options.announce) (0, __hordeExtractPorts_____________________.showToast)(error.message, 'error');
        return null;
    }
}

function setupCompanionAlwaysOnRuntime() {
    const panicButton = document.getElementById('pause-all-agency-btn');
    const panicLabel = document.getElementById('pause-all-agency-label');
    const renderPanic = () => {
        const paused = (0, __hordeExtractPorts_____________________.state).globalSettings.companionAgencyPaused === true;
        panicButton?.classList.toggle('active', paused);
        if (panicLabel) panicLabel.textContent = paused ? 'Resume agency' : 'Pause agency';
        if (panicButton) panicButton.title = paused
            ? 'Resume proactive messages, social posting and background generation.'
            : 'Pause new proactive actions and automatic image submissions. Direct replies, existing journeys and submitted jobs may continue.';
    };
    const setVh2AgencyPauseEverywhere = async paused => {
        const targets=[{}],seen=new Set();
        for(const store of Object.values((0, __hordeExtractPorts_____________________.state).companionTimelines||{}))for(const timeline of store.sessions||[]){
            const hostId=timeline.vh2?.hostId;if(!hostId||seen.has(hostId))continue;seen.add(hostId);
            const host=(0, __hordeExtractPorts_____________________.state).globalSettings?.vh2SelfHosts?.[hostId];
            if(!host?.baseUrl||!host.accessToken)throw Error('A privately hosted life is disconnected. Reconnect it before changing agency everywhere.');
            targets.push({baseUrl:host.baseUrl,accessToken:host.accessToken});
        }
        const results=await Promise.allSettled(targets.map(options=>(0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/vh2/agency-pause',{method:'POST',body:{paused},timeoutMs:15000,...options})));
        const failures=results.filter(result=>result.status==='rejected');
        if(failures.length)throw Error(`Agency changed on ${targets.length-failures.length} of ${targets.length} life services. Reconnect the unavailable host and apply the setting again. ${failures[0].reason?.message||''}`.trim());
        if(results.some(result=>result.value?.paused!==paused))throw Error('A life service did not confirm the agency setting.');
    };
    if (panicButton) panicButton.onclick = async () => {
        const paused = !((0, __hordeExtractPorts_____________________.state).globalSettings.companionAgencyPaused === true);
        panicButton.disabled=true;
        try {
            await setVh2AgencyPauseEverywhere(paused);
            (0, __hordeExtractPorts_____________________.state).globalSettings.companionAgencyPaused=paused;await (0, __hordeExtractPorts_____________________.persistGlobalSettingsOnly)();renderPanic();
            let legacyError='';
            try{if(paused)await (0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/always-on/pause',{method:'POST',body:{reason:'paused by user'}});else await (0, __hordeExtractPorts_____________________.syncCompanionAlwaysOnRuntime)({announce:false});}catch(error){legacyError=' Legacy host did not confirm: '+error.message;}
            (0, __hordeExtractPorts_____________________.showToast)((paused?'New proactive actions and automatic image submissions paused. Direct replies and existing journeys continue; submitted jobs may finish.':'Proactive actions resumed.')+legacyError,legacyError?'error':'success');
        } catch(error){(0, __hordeExtractPorts_____________________.showToast)('Agency change was not confirmed: '+error.message,'error');}
        finally{panicButton.disabled=false;}
    };
    (0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/vh2/agency-pause').then(receipt=>{(0, __hordeExtractPorts_____________________.state).globalSettings.companionAgencyPaused=receipt.paused;renderPanic();}).catch(()=>{});
    renderPanic();
    document.getElementById('always-on-refresh-btn').onclick = async () => {
        await (0, __hordeExtractPorts_____________________.importCompanionAlwaysOnEvents)().catch(() => []);
        await (0, __hordeExtractPorts_____________________.syncCompanionAlwaysOnRuntime)({ announce: true });
    };
    document.getElementById('always-on-stop-btn').onclick = async () => {
        (0, __hordeExtractPorts_____________________.state).globalSettings.companionAlwaysOnEnabled = false;
        document.getElementById('global-companion-always-on').checked = false;
        await (0, __hordeExtractPorts_____________________.mcpBridgeRequest)('/always-on/stop', { method: 'POST', body: {} }).catch(() => {});
        await (0, __hordeExtractPorts_____________________.persistGlobalSettingsOnly)();
        (0, __hordeExtractPorts_____________________.renderCompanionAlwaysOnStatus)();
        (0, __hordeExtractPorts_____________________.showToast)('Always-on stopped. Runtime credentials were forgotten.', 'success');
    };
    document.getElementById('global-companion-always-on').onchange = event => {
        document.getElementById('always-on-controls')?.classList.toggle('disabled', !event.target.checked);
    };
    (0, __hordeExtractPorts_____________________.schedulePostStartupWork)('alwaysOn', () => (0, __hordeExtractPorts_____________________.importCompanionAlwaysOnEvents)()
        .catch(() => []).finally(() => (0, __hordeExtractPorts_____________________.syncCompanionAlwaysOnRuntime)()), 1800);
    if ((0, __hordeExtractPorts_____________________.companionAlwaysOnTimer)) clearInterval((0, __hordeExtractPorts_____________________.companionAlwaysOnTimer));
    __hordeExtractPorts_____________________.companionAlwaysOnTimer = setInterval(async () => {
        await (0, __hordeExtractPorts_____________________.importCompanionAlwaysOnEvents)().catch(() => []);
        await (0, __hordeExtractPorts_____________________.syncCompanionAlwaysOnRuntime)();
    }, 30000);
}

function startCompanionAgencyEngine() {
    if ((0, __hordeExtractPorts_____________________.companionAgencyTimer)) clearInterval((0, __hordeExtractPorts_____________________.companionAgencyTimer));
    __hordeExtractPorts_____________________.companionAgencyTimer = setInterval(() => (0, __hordeExtractPorts_____________________.processCompanionAgency)().catch(error =>
        console.error('Virtual Human agency tick failed:', error)), 5000);
    (0, __hordeExtractPorts_____________________.schedulePostStartupWork)('companionAgency', () => (0, __hordeExtractPorts_____________________.processCompanionAgency)().catch(error =>
        console.error('Virtual Human agency startup tick failed:', error)), 1600);
}
return { companionAlwaysOnClientId, companionAlwaysOnContext, companionAlwaysOnSnapshot, companionAlwaysOnManifest, renderCompanionAlwaysOnStatus, importCompanionAlwaysOnEvents, syncCompanionAlwaysOnRuntime, setupCompanionAlwaysOnRuntime, startCompanionAgencyEngine };
}
__hordeExtractRoot_____________________.HordeCompanionAlwaysOn = { create };
})(globalThis);
