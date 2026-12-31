/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____) {
function create(__hordeExtractPorts_____) {
// Project the actual simulation clock without advancing the live snapshot.
function worldSceneClock(world, session) {
    const ports = __hordeExtractPorts_____;
    const copy = { ...session };
    const clock = ports.getWorldTimeData(world, copy);
    return { day:clock.days, weekday:ports.getWorldWeekday(world, clock.days),
        date:globalThis.HordeWorldTime.calendar(world.hudConfig?.startDate, clock.days)?.date,
        localTime:String(clock.hours24).padStart(2,'0') + ':' + String(clock.mins).padStart(2,'0'),
        period:globalThis.HordeWorldTime.period(clock.hours24), weather:ports.getWorldWeather(world, copy).label };
}
// A room action has already succeeded. This request cannot submit tools,
// edit history, advance the clock, or trigger another turn on failure.
async function narrateRoomAction(world, session, action, result, signal, lastDescription) {
    const ports = __hordeExtractPorts_____;
    const settings = ports.state.globalSettings;
    const provider = settings?.apiProvider;
    const model = world.model || settings?.defaultModel;
    if (!model || !ports.hasApiCredentials() || signal.aborted) return '';
    const base = ports.apiBase();
    const catalog = ports.getTextModelCatalogEntry?.(model, base);
    const limit = Math.min(Number(world.contextSize) || 32768, Number(catalog?.context_length) || Infinity);
    const outputLimit = Math.min(Number(world.maxTokens) || 4096,
        Number(catalog?.top_provider?.max_completion_tokens) || 4096, 4096);
    const view = ports.worldForSession(world, session);
    const scene = HordeWorldPlayerView.scene(view, session);
    const facts = HordeWorldPlayerView.narrationContext(view, session, ports.resolveWorldExitTarget, session.history);
    const text = HordeWorldPlayerView.redactNarration(view, scene,
        ['travel', 'take', 'place'].includes(action.kind) ? result.split('\n')[0] : result);
    const subject = action.id && view.entities.find(entity => entity.id === action.id);
    if (subject) facts.subject = subject;
    if (action.kind === 'wait' && globalThis.HordeRpgSimulation) {
        const transfer = session.turnEvents?.findLast(e => e.committed && e.status === 'completed'
            && e.type === 'inventory' && e.action_id?.startsWith('npc_goal_') && e.turn === session.turnCount
            && e.location_id === session.playerLocation && ['pickup', 'place'].includes(e.action));
        const actor = transfer && scene.people.find(p => p.id === transfer.actor_id && p.reachable);
        const item = actor && HordeRpgSimulation.ledger(view, session).items.get(transfer.item_id);
        if (item && text.includes(item.name) && (transfer.action === 'pickup' ? item.ownerId === actor.id
            : item.reachable && item.roomId === session.playerLocation)) {
            const entity = view.entities.find(e => e.id === item.id);
            facts.handling = { actor: actor.name, action: transfer.action, item: item.name,
                detail: entity.playerDescription || entity.properties?.visibleDescription,
                position: transfer.action === 'place' && facts.room
                    ? HordeWorldSceneControls.placement(entity, facts.room, session) : '' };
        }
    }
    facts.clock = worldSceneClock(world, session);
    if (lastDescription) facts.previous.push(lastDescription);
    const { request, focus } = HordeWorldNarration.roomRequest(model, ports.worldOutputLanguageInstruction(world),
        action.kind === 'look' ? 'Look around.' : text.slice(0, 450), view, session, scene, facts, action.kind);
    request.max_tokens = Math.min(320, outputLimit, request.max_tokens || 320);
    const body = HordeWorldModelClient.worldRequestSettings(request, { provider, kind: 'resolvedIntentNarration',
        contextLimit: limit, outputLimit, worldLimit: outputLimit });
    if (Math.ceil(JSON.stringify(body).length / 3.2) + body.max_tokens + 512 > limit) return '';
    const headers = { ...ports.authHeaders(), 'Content-Type': 'application/json', ...ports.attributionHeaders() };
    const turn = session.turnCount;
    const start = performance.now();
    const record = detail => {
        if (ports.getCurrentWorldSession() === session && ports.state.activeWorldId === world.id && !signal.aborted)
            ports.recordWorldModelAttempt(world, session, { ...detail, kind: 'roomNarration', provider, model,
                turn, background: true, durationMs: performance.now() - start }, false);
    };
    if (provider === 'local') await HordeWorldModelClient.prepareLocalModel({ url: base, model, signal, headers });
    if (signal.aborted) return '';
    let response, data;
    if (provider === 'horde') {
        response = await ports.requestHordeCompletion(body, signal);
        data = await response.json();
        record({ status: response.status, usage: data?.usage });
    } else {
        ({ response, data } = await HordeWorldModelClient.json({ url: base + '/chat/completions', body,
            init: { method: 'POST', signal, headers }, onSettled: record, timeoutMs: 45000 }));
    }
    const choice = data?.choices?.[0];
    if (!response.ok || signal.aborted || !choice || choice.finish_reason === 'length' || choice.message?.tool_calls) return '';
    const raw = ports.scrubNarrativeArtifacts(HordeWorldModelClient.contentText(choice.message?.content));
    const door = action.kind === 'transition' && facts.doors?.some(d => d.id === action.id);
    const closeUp = door || ['wear','remove','take','place'].includes(action.kind);
    const passage = closeUp ? raw.trim().split(/(?<=[.!?…。！？])\s+|\n/u, 1)[0] : raw;
    const prose = HordeWorldNarration.observation(passage.replace(/\*([^*\n]+)\*/gu, '$1'), view, scene, '');
    if (ports.worldOutputLanguage(world) === 'en') {
        // A provider can add a second, unearned move. Drop only that optional
        // impression and keep the committed result, including on closed routes.
        // Opening an exit leaves the player on the near side.
        if (door && /\b(?:inside|through the doorway|beyond|other side|reveals?|room opens|steps? into|ahead)\b/i.test(prose))
            return '';
        const claimed = ports.detectNarratedLocation?.(view,session,prose);
        if ((claimed && claimed.id !== session.playerLocation)
            || globalThis.HordeWorldActionBinding?.contradiction(view,session,action,prose)) return '';
        // An inventory close-up should add detail beyond the receipt.
        // Decline generic restatements so the exact item stays in view.
        if (['take','place'].includes(action.kind) && subject?.name) {
            const words = str => String(str || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
            const known = new Set(words(text + ' the it in is your hand hands rests sits lies now on'));
            if (!words(prose).includes(words(subject.name).at(-1))
                || words(prose).every(word => known.has(word))) return '';
        }
        if (facts.handling && !HordeWorldNarration.matchesHandling(prose, facts.handling)) return '';
        if (focus && ['look', 'travel', 'place'].includes(action.kind)
            && !HordeWorldNarration.matchesPosition(prose, focus)) return '';
    }
    return prose.length >= 12 && prose.length <= 680 && !result.includes(prose)
        && prose !== lastDescription && !scene.people.some(person => person.description === prose) ? prose : '';
}

async function executeWorldTurn(commandOrReroll = null) {
    // Re-entry guard: a world turn mutates sess.history, the clock, and NPC
    // spawns — running two concurrently corrupts state. Block until the
    // in-flight turn finishes.
    if ((0, __hordeExtractPorts_____.worldTurnInProgress) || (0, __hordeExtractPorts_____.worldMutationInProgress)) {
        (0, __hordeExtractPorts_____.showToast)('The DM is still responding — please wait.', 'info');
        return;
    }
    globalThis.HordeWorldSceneControls?.stopNarrating?.();
    (0, __hordeExtractPorts_____.stopWorldSpeech)();
    (0, __hordeExtractPorts_____.clearWorldTurnError)();
    // Submitting an action opts back into the live end of the transcript.
    // A reader can still scroll away during generation without being pulled
    // back by streaming tokens or a later background World update.
    if ((0, __hordeExtractPorts_____.worldMessageWindow)) {
        const latestCount = (0, __hordeExtractPorts_____.getCurrentWorldSession)()?.history?.length;
        const wasReadingOlder = Number.isInteger(latestCount)
            && (0, __hordeExtractPorts_____.worldMessageWindow).end < latestCount;
        if (Number.isInteger(latestCount)) {
            (0, __hordeExtractPorts_____.worldMessageWindow).start = Math.max(0, latestCount - (0, __hordeExtractPorts_____.WORLD_MESSAGE_WINDOW_SIZE));
            (0, __hordeExtractPorts_____.worldMessageWindow).end = latestCount;
            (0, __hordeExtractPorts_____.worldMessageWindow).total = latestCount;
            (0, __hordeExtractPorts_____.worldMessageWindow).forceAnchor = false;
        }
        (0, __hordeExtractPorts_____.worldMessageWindow).followLatest = true;
        (0, __hordeExtractPorts_____.worldMessageWindow).manualBrowse = false;
        (0, __hordeExtractPorts_____.worldMessageWindow).resumeOnBottom = false;
        // The streaming bubble is appended to the current DOM. If that DOM is
        // an older transcript page, move to the live page before streaming so
        // the reply is not temporarily displayed under unrelated old scenes.
        if (wasReadingOlder) (0, __hordeExtractPorts_____.renderWorldPlayState)();
    }
    // Keep the normal DM re-entry guard synchronous when no direct action matches.
    if (commandOrReroll == null && globalThis.HordeWorldSceneControls) {
        const direct = __hordeExtractPorts_____.submitSceneAction();
        if (direct) {
            // Only an unresolved assisted submission may continue to the DM.
            // Nothing has been mutated on this path.
            const handled = await direct;
            if (!handled?.continueTurn) return handled;
            if (__hordeExtractPorts_____.worldTurnInProgress || __hordeExtractPorts_____.worldMutationInProgress) return;
        }
    }
    if (globalThis.HordeWorldSceneControls?.activeBout?.(__hordeExtractPorts_____.getCurrentWorldSession())) {
        __hordeExtractPorts_____.showToast(globalThis.HordeWorldSceneControls.boutHint, 'info');
        return;
    }
    const worldTurnStartedAt = Date.now();
    const controller = new AbortController();
    let turnDeadlineReached = false;
    let turnBudgetRemaining = (0, __hordeExtractPorts_____.WORLD_TURN_MAX_DURATION_MS);
    let turnBudgetStarted = performance.now();
    const reachTurnDeadline = () => {
        turnDeadlineReached = true;
        controller.abort(new DOMException('World turn reached its five-minute limit.', 'AbortError'));
    };
    let turnDeadlineId = setTimeout(reachTurnDeadline, turnBudgetRemaining);
    __hordeExtractPorts_____.worldGenController = controller;
    __hordeExtractPorts_____.worldTurnInProgress = true;
    const worldSendBtn = document.getElementById('world-send-btn');
    if (worldSendBtn) {
        // Turn the send button into a Stop button for the duration of the turn
        worldSendBtn.classList.add('stop');
        worldSendBtn.innerHTML = '⏹';
        worldSendBtn.setAttribute('aria-label', 'Stop generation');
    }

    let world = null;
    let sess = null;
    let canonicalWorld = null;
    let canonicalSess = null;
    let linkedWorldTurn = false;
    let linkedTurnFinalized = false;
    let locName = "Unknown";
    let locDesc = "";
    let command = (typeof commandOrReroll === 'string') ? commandOrReroll : null;
    let isReroll = commandOrReroll === true;
    const structuredExit = commandOrReroll?.type === 'world_exit_move'
        ? commandOrReroll : null;
    let turnSnapshot = null;
    let historyStartLength = null;
    let submittedInput = '';
    const previousFailedAttemptId = () => {
        const timeline = canonicalSess || sess;
        if (!timeline || !submittedInput) return null;
        const nextTurn = (Number(turnSnapshot?.session?.turnCount) || 0) + 1;
        return [...(timeline.worldCallDiagnostics || [])].reverse().find(item =>
            item.attemptId && item.input === submittedInput
            && Number(item.worldTurn) === nextTurn)?.attemptId || null;
    };
    let pendingTurnUI = null;
    const showPendingTurn = (input = '') => {
        if ((0, __hordeExtractPorts_____.state).activeWorldId !== world?.id || (0, __hordeExtractPorts_____.getCurrentWorldSession)()?.id !== sess?.id) return;
        const container = document.getElementById('world-messages-container');
        const userNode = input ? (0, __hordeExtractPorts_____.appendWorldMessageUI)({ role: 'user', text: input }) : null;
        const statusNode = document.createElement('div');
        statusNode.className = 'msg msg-dm';
        statusNode.dataset.worldPendingStatus = 'true';
        statusNode.setAttribute('role', 'status');
        statusNode.innerHTML = '<div class="msg-bubble"><div class="msg-text"></div></div>';
        statusNode.querySelector('.msg-text').textContent = 'Resolving your action…';
        container.appendChild(statusNode);
        pendingTurnUI = { world, session: sess, userNode, statusNode, userMessageId: null };
        __hordeExtractPorts_____.worldPendingTurnUI = pendingTurnUI;
        if ((0, __hordeExtractPorts_____.worldMessageWindow)?.followLatest) container.scrollTop = container.scrollHeight;
    };
    const setPendingStatus = label => {
        if (pendingTurnUI) pendingTurnUI.statusNode.querySelector('.msg-text').textContent = label;
    };
    const clearPendingTurn = () => {
        pendingTurnUI?.userNode?.remove();
        pendingTurnUI?.statusNode.remove();
        if ((0, __hordeExtractPorts_____.worldPendingTurnUI) === pendingTurnUI) __hordeExtractPorts_____.worldPendingTurnUI = null;
    };
    let timeoutId = null;
    let generationTimedOut = false;
    let activeIdleTimeoutMs = 0;
    let restoredRerollSnapshot = false;
    let failureRestoreSnapshot = null;
    let committedMovement = null;
    let committedDoor = null;
    let doorAttempt = null;
    let committedOutfit = null;
    let currentTotalMinutes = null; // pre-turn clock is also needed by failure recovery
    let serverBoundTimeAdvanced = false;
    let turnCallAudit = null;
    let pendingWorldActionFeedback = null;
    const turnCallDetails = [];
    const linkedTurnFailures = [];
    const linkedRepairResults = [];
    let linkedRecoveryDiscard = null;
    let debugLastProposal = null;
    let debugTurnRecorded = false;
    let turnPreflight = null;
    let resolvedIntentDraft = null;
    let npcDialogueCompiledDraft = null;
    let compactScene = null;
    let dialogueDisplay = null;
    let forcedTravelCompiledDraft = null;
    let resolvedIntentTravelTargets = [];
    const resolvedIntentTravelTargetClaims = new Set();
    let resolvedIntentSafeFallback = false;
    const turnBindingNonce = globalThis.crypto?.randomUUID?.()
        || `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const turnProvider = (0, __hordeExtractPorts_____.state).globalSettings?.apiProvider || 'unknown';
    const turnCatalogSource = (0, __hordeExtractPorts_____.apiBase)();
    const turnModelCatalog = modelId => (0, __hordeExtractPorts_____.getTextModelCatalogEntry)?.(modelId, turnCatalogSource);
    const turnContextLimit = (worldConfig, modelId) => Math.min(Number(worldConfig.contextSize) || 32768,
        Number(turnModelCatalog(modelId)?.context_length) || Infinity);
    const turnOutputLimit = (tokens, modelId) => Math.min(tokens,
        Number(turnModelCatalog(modelId)?.top_provider?.max_completion_tokens) || Infinity);
    const worldTurnUsesLocalProvider = (0, __hordeExtractPorts_____.isLocalProvider)();
    const persistResolvedTurn = async (options = {}) => {
        if ((0, __hordeExtractPorts_____.worldTurnPersistenceFence)?.worldId === world?.id) {
            (0, __hordeExtractPorts_____.worldTurnPersistenceFence).committing = true;
        }
        const saved = await (0, __hordeExtractPorts_____.saveWorldsState)({ ...options, worldId: world?.id });
        // The active timeline can change while a reply is being saved. Write
        // the same committed World and timeline that owned this turn.
        if (world && sess) {
            try { await __hordeExtractPorts_____.writeLivingWorldFile(world, sess); }
            catch (error) {
                console.warn('Living World file export failed after IndexedDB committed:', error);
                __hordeExtractPorts_____.showToast('Timeline saved in browser. Its .liv_world copy could not be updated.', 'error');
            }
        }
        if (pendingWorldActionFeedback) {
            const committedFeedback = pendingWorldActionFeedback;
            pendingWorldActionFeedback = null;
            try { (0, __hordeExtractPorts_____.flushWorldActionFeedback)(committedFeedback); }
            catch (feedbackError) { console.warn('World feedback failed after a saved turn:', feedbackError); }
        }
        if (world && sess) (0, __hordeExtractPorts_____.playWorldLocationBgm)((0, __hordeExtractPorts_____.worldForSession)(world, sess), sess);
        return saved;
    };
    let labsWorldFrame = null;
    const recordWorldCall = (kind, model, status, startedAt, usage, outcome = '', providerTiming = null, requestMeta = null) => {
        const tokenCount = value => {
            if (value === null || value === undefined || value === '') return null;
            const number = Number(value);
            return Number.isFinite(number) && number >= 0 ? Math.round(number) : null;
        };
        const reportedUsage = usage && typeof usage === 'object' ? {
            input: tokenCount(usage.prompt_tokens ?? usage.input_tokens),
            output: tokenCount(usage.completion_tokens ?? usage.output_tokens),
            total: tokenCount(usage.total_tokens)
        } : null;
        const detail = {
            kind,
            at: new Date().toISOString(),
            startedAt: new Date(Date.now() - Math.max(0, performance.now() - startedAt)).toISOString(),
            attemptId: turnBindingNonce,
            retryOfAttemptId: previousFailedAttemptId(),
            sessionId: canonicalSess?.id || sess?.id || null,
            provider: turnProvider,
            outcome: outcome === 'aborted' && turnDeadlineReached ? 'turn_timeout' : outcome,
            model: String(model || '').slice(0, 150),
            status: Number(status) || 0,
            maxTokens: requestMeta?.max_tokens ?? null,
            reasoningEffort: requestMeta?.reasoning_effort ?? requestMeta?.reasoning?.effort ?? null,
            durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
            usage: reportedUsage && Object.values(reportedUsage).some(value => value !== null)
                ? reportedUsage : null
        };
        const providerCount = value => Number.isFinite(Number(value)) && Number(value) >= 0
            && value !== null ? Math.round(Number(value)) : null;
        const providerDuration = value => Number.isFinite(Number(value)) && Number(value) >= 0
            && value !== null ? Math.round(Number(value) / 1e6) : null;
        if (providerTiming) detail.providerTiming = {
            promptTokens: providerCount(providerTiming.prompt_eval_count),
            outputTokens: providerCount(providerTiming.eval_count),
            loadMs: providerDuration(providerTiming.load_duration),
            promptEvalMs: providerDuration(providerTiming.prompt_eval_duration),
            outputEvalMs: providerDuration(providerTiming.eval_duration)
        };
        turnCallDetails.push(detail);
        if (turnCallAudit?.metrics) turnCallAudit.metrics.generationMs += detail.durationMs;
        (0, __hordeExtractPorts_____.recordWorldModelAttempt)(world, sess, { ...detail, provider: turnProvider, usage, outcome }, false);
    };
    const preparedTurnModels = new Set();
    const prepareTurnModel = async model => {
        if (turnProvider !== 'local' || preparedTurnModels.has(model)) return;
        let idleWasArmed = false;
        const startedAt = performance.now();
        try {
            const loaded = await HordeWorldModelClient.prepareLocalModel({
                url: (0, __hordeExtractPorts_____.apiBase)(), model, signal: controller.signal, headers: (0, __hordeExtractPorts_____.authHeaders)(),
                onLoading: () => {
                    turnBudgetRemaining = Math.max(1, turnBudgetRemaining - (performance.now() - turnBudgetStarted));
                    clearTimeout(turnDeadlineId);
                    idleWasArmed = !!timeoutId;
                    if (timeoutId) clearTimeout(timeoutId);
                    timeoutId = null;
                    setPendingStatus('Loading the local model… You can stop loading with Stop.');
                },
                onLoaded: () => {
                    turnBudgetStarted = performance.now();
                    if (!controller.signal.aborted) {
                        turnDeadlineId = setTimeout(reachTurnDeadline, turnBudgetRemaining);
                        if (idleWasArmed && activeIdleTimeoutMs > 0) timeoutId = setTimeout(() => {
                            generationTimedOut = true;
                            controller.abort(new DOMException('Model response timed out.', 'TimeoutError'));
                        }, activeIdleTimeoutMs);
                    }
                    setPendingStatus('Resolving your action…');
                }
            });
            if (loaded) recordWorldCall('modelLoad', model, 200, startedAt, null, 'ok');
            preparedTurnModels.add(model);
        } catch (error) {
            recordWorldCall('modelLoad', model, error.status || 0, startedAt, null,
                controller.signal.aborted ? 'aborted' : 'model_load_error');
            throw error;
        }
    };
    const worldRequestSettings = (body, kind) => HordeWorldModelClient.worldRequestSettings(body, {
        provider: turnProvider, kind, reasoning: canonicalWorld?.reasoning,
        contextLimit: turnContextLimit(canonicalWorld || {}, body.model),
        outputLimit: turnOutputLimit(Infinity, body.model), worldLimit: canonicalWorld?.maxTokens
    });
    const fetchWorldTurnJSON = async (kind, body, init) => {
        if (controller.signal.aborted) throw controller.signal.reason;
        body = worldRequestSettings(body, kind);
        await prepareTurnModel(body.model);
        // Match the existing local Gemma policy used by streamed World calls.
        // Otherwise hidden reasoning can consume the entire compact JSON budget.
        if (turnProvider === 'local' && /^gemma4(?::|$)/i.test(body.model)
            && body.reasoning_effort === undefined) body = { ...body, reasoning_effort: 'none' };
        const startedAt = performance.now();
        if (kind === 'receiptRepair' && turnCallAudit?.metrics)
            turnCallAudit.metrics.repairPromptCharacters += JSON.stringify({ messages: body.messages, tools: body.tools, response_format: body.response_format }).length;
        // A streaming inactivity deadline must not abort a later request.
        // Each JSON call has its own body deadline; the shared controller
        // still enforces user Stop and the overall World turn limit.
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = null;
        if (turnProvider === 'horde') {
            const response = await (0, __hordeExtractPorts_____.requestHordeCompletion)(body, init?.signal);
            const data = await response.clone().json();
            recordWorldCall(kind, body.model, response.status, startedAt, data?.usage, 'ok', null, body);
            return { response, data };
        }
        const result = await HordeWorldModelClient.json({
            url: (0, __hordeExtractPorts_____.apiBase)() + '/chat/completions', body, init,
            // Receipt repair is a non-streaming request. A provider can send
            // HTTP 200 and then leave its JSON body open forever; the model
            // client enforces this independently of the turn's idle timer.
            timeoutMs: (0, __hordeExtractPorts_____.isLocalProvider)()
                ? kind === 'resolvedIntent' || kind === 'resolvedIntentRepair'
                    ? Math.min(120000, (0, __hordeExtractPorts_____.localGenerationIdleTimeoutMs)() || 120000)
                    : (0, __hordeExtractPorts_____.localGenerationIdleTimeoutMs)()
                : 45000,
            onSettled: detail => recordWorldCall(kind, body.model, detail.status,
                startedAt, detail.usage, detail.outcome, detail.providerTiming, body)
        });
        if (turnCallAudit?.metrics) turnCallAudit.metrics.outputCharacters += (result.data?.choices || []).reduce((sum, choice) => {
            const message = choice.message || choice.delta || {};
            return sum + (typeof message.content === 'string' ? message.content.length : 0)
                + (message.tool_calls || []).reduce((n, call) => n + String(call.function?.arguments || '').length, 0);
        }, 0);
        return result;
    };
    const askPresentPeople = async (kind, model, input, people) => {
        const here = (0, __hordeExtractPorts_____.getLocationRef)(world, sess.playerLocation);
        const pov = globalThis.HordeWorldPlayerView;
        const view = pov.scene(world, sess);
        const body = HordeWorldTurnContext.dialogueRequest(model,
            (0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(world),
            input, { name: pov.redactNarration(world, view, here?.name), description: pov.redactNarration(world, view, view.description.slice(0, 750)) },
            people, HordeWorldNarration.style(world, sess));
        if (Math.ceil(JSON.stringify(body).length / 3.2) + body.max_tokens + 1000 > turnContextLimit(world, model))
            return [];
        turnCallAudit[kind + 'Calls'] = (turnCallAudit[kind + 'Calls'] || 0) + 1;
        try {
            const result = await fetchWorldTurnJSON(kind, body, {
                method: 'POST', signal: controller.signal,
                headers: { ...(0, __hordeExtractPorts_____.authHeaders)(), 'Content-Type': 'application/json',
                    ...(0, __hordeExtractPorts_____.attributionHeaders)() } });
            if (!result.response.ok) throw HordeWorldModelClient.responseError(result.response, result.data);
            const language = (0, __hordeExtractPorts_____.worldOutputLanguage)(world);
            const backed = people.length === 1 && language === 'en' && people[0].socialMemory?.memoryLine;
            if (backed && result.data?.choices?.[0]?.finish_reason === 'length') {
                turnCallAudit.socialRecall = 'truncated';
                return HordeWorldTurnContext.dialogueParagraphs({ replies: [{ npc_id: people[0].id,
                    quote: backed }] }, people, input, language);
            }
            const data = HordeWorldModelClient.structuredCompletion(result.data);
            const paragraphs = HordeWorldTurnContext.dialogueParagraphs(data, people, input, language);
            if (backed && paragraphs.length) {
                const said = paragraphs[0].speech?.[0]?.quote;
                const original = data.replies[0];
                turnCallAudit.socialRecall = said === backed && ![original.quote,original.spare].includes(said)
                    ? 'memory' : 'model';
            }
            return paragraphs;
        } catch (error) {
            if (controller.signal.aborted) throw error;
            turnCallAudit[kind + 'Error'] = String(error?.message || error).slice(0, 400);
            return [];
        }
    };
    const contextualObjectAuthorizations = new Map();
    const interpretWorldAction = async input => {
        if (!(0, __hordeExtractPorts_____.hasApiCredentials)() || !globalThis.HordeResolvedIntent) return null;
        const view = (0, __hordeExtractPorts_____.worldForSession)(canonicalWorld, canonicalSess);
        const current = (0, __hordeExtractPorts_____.getLocationRef)(view, canonicalSess.playerLocation);
        if (!current) return null;
        const disclosed=location=>!location?.discoveryFrom || location.id===current.id
            || canonicalSess.discoveredPassages?.includes(location.id);
        // Present the same authored stock that the linked executor will seed
        // at commit. A first player action must not resolve against raw prose
        // while later actions resolve against materialized object IDs.
        const preview = HordeLinkedWorldActions.previewAuthoredSceneItems(
            view, canonicalSess, current.id);
        if (preview) view.entities = preview.world.entities;
        const authoredReferences = preview || canonicalSess.sceneItemSeeds?.[current.id]
            ? [] : current.items || [];
        const physical = globalThis.HordeRpgSimulation?.ledger(view, preview?.session || canonicalSess);
        const sceneItems = (view.entities || []).filter(entity => {
            if (physical) {
                const item = physical.items.get(entity.id);
                return item?.reachable && item.locationId === current.id;
            }
            const itemState = canonicalSess.entityStates?.[entity.id] || {};
            return entity.type === 'item' && itemState.quantity !== 0
                && (Object.hasOwn(itemState, 'location') ? itemState.location
                    : entity.locationId || entity.location || entity.startLocation) === current.id;
        })
            .map(entity => ({ id: entity.id, name: entity.name || entity.id }));
        const visibleCast = new Map(globalThis.HordeWorldPlayerView.scene(view,canonicalSess).people.map(p=>[p.id,p.name]));
        const people = (0, __hordeExtractPorts_____.sessionNpcs)(view, canonicalSess).filter(npc =>
            visibleCast.has(npc.id))
            .map(npc => ({ id: npc.id, name: npc.name, visibleLabel: visibleCast.get(npc.id) }));
        const lastAttributions = (canonicalSess.worldTurnReceipts || []).at(-1)
            ?.receipt?.speech_attributions || [];
        const lastPlayerSpeech = lastAttributions.filter(item => item.speaker === 'player').at(-1);
        const addressedByPlayer = [...new Set((lastPlayerSpeech?.listeners || [])
            .filter(id => people.some(person => person.id === id)))];
        // Linked dialogue may record only the NPC's reply, with the player
        // address omitted from speech_attributions. A single responding,
        // still-present NPC is also a reliable local dialogue cue.
        const respondingNpcs = [...new Set(lastAttributions.map(item => item.speaker)
            .filter(id => id !== 'player' && people.some(person => person.id === id)))];
        const activeAddresseeIds = addressedByPlayer.length ? addressedByPlayer
            : respondingNpcs.length === 1 ? respondingNpcs : [];
        const hasItemId = (inventory, entity) => (inventory || []).some(entry => {
            if (entry && typeof entry === 'object') return entry.id === entity.id;
            return typeof entry === 'string' && entry === entity.name
                && (view.entities || []).filter(item => item.type === 'item'
                    && item.name === entity.name).length === 1;
        });
        const itemPosition = entity => {
            const item = physical?.items.get(entity.id);
            if (item) {
                const { ownerId, locationId, containerId, anchorId, relation, quantity } = item;
                return { ownerId, locationId, containerId, anchorId, relation, quantity };
            }
            const npcOwner = (view.entities || []).find(npc => npc.type === 'npc'
                && hasItemId(canonicalSess.entityStates?.[npc.id]?.inventory, entity));
            const ownerId = hasItemId(canonicalSess.inventory, entity) ? 'player'
                : npcOwner?.id || '';
            const itemState = canonicalSess.entityStates?.[entity.id] || {};
            return { ownerId, locationId: ownerId ? '' : Object.hasOwn(itemState, 'location')
                ? itemState.location : entity.locationId || entity.location
                    || entity.startLocation || '',
                containerId: Object.hasOwn(itemState, 'containerId') ? itemState.containerId
                    : entity.properties?.containerId || '',
                anchorId: Object.hasOwn(itemState, 'anchorId') ? itemState.anchorId
                    : entity.properties?.anchorId || '',
                relation: Object.hasOwn(itemState, 'spatialRelation') ? itemState.spatialRelation
                    : entity.properties?.spatialRelation || '',
                quantity: Number(itemState.quantity ?? entity.quantity ?? 1) };
        };
        const references = {
            activeAddresseeIds,
            currentOutfit: String(canonicalSess.outfit || '').slice(0,240),
            removedClothing: globalThis.HordeWorldActionBinding?.setAside(canonicalSess) || [],
            currentLocation: { id: current.id, name: current.name,
                inside: globalThis.HordeWorldPlayerView?.scene(view,canonicalSess)?.address?.slice(-8),
                vehicle:globalThis.HordeWorldTransport?.status(view,canonicalSess)?.instruction,
                description: String(current.description || '').slice(0, 1800),
                items: [...sceneItems, ...authoredReferences.map(item => ({
                    name: typeof item === 'string' ? item : item?.name || '' }))].slice(0, 40),
                exits: (current.exits || []).map((exit, exitIndex) => {
                    const target = (0, __hordeExtractPorts_____.resolveWorldExitTarget)(view, exit);
                    if(!disclosed(target))return null;
                    return { exitIndex, label: typeof exit === 'string' ? exit
                        : exit.text || exit.label || exit.name || '',
                        mode: typeof exit === 'object' ? exit.mode || exit.transport || '' : '',
                        targetId: target?.id || '', targetName: target?.name || '',
                        doorId: exit?.physicalDoor === false ? '' : exit?.doorId || '', requiredItem: exit?.requiredItem || '',
                        costText: exit?.cost || '', fare: exit?.fare || null };
                }).filter(Boolean).slice(0, 40), people },
            doors: view.locations.flatMap(place =>
                (place.exits || []).filter(exit => exit?.doorId && exit.physicalDoor !== false)
                    .map(exit => ({ doorId: exit.doorId, from: place.id,
                        to: (0, __hordeExtractPorts_____.resolveWorldExitTarget)(view, exit)?.name }))).slice(0, 100),
            playerInventory: (canonicalSess.inventory || []).map(item => typeof item === 'string'
                ? item : { id: item.id || '', name: item.name || item.id || '', quantity: item.quantity ?? 1,
                    equipped: !!item.equipped || !!item.id && Object.values(canonicalSess.equipment || {}).includes(item.id) }).slice(0, 60),
            locations: (view.locations || []).filter(place=>disclosed(place)&&(!place.vehicleLine||place===current)).map(location => ({ id: location.id,
                name: location.name })).slice(0, 160),
            npcs: (0, __hordeExtractPorts_____.sessionNpcs)(view, canonicalSess).map(npc => ({ id: npc.id,
                name: npc.name, aliases: Array.isArray(npc.aliases) ? npc.aliases : [],
                locationId: canonicalSess.entityStates?.[npc.id]?.location || '',
                present: canonicalSess.entityStates?.[npc.id]?.location === current.id })).slice(0, 80),
            items: [
                ...(view.entities || []).filter(entity => entity.type === 'item')
                    .map(entity => ({ id: entity.id, name: entity.name || entity.id,
                        aliases: Array.isArray(entity.aliases) ? entity.aliases : [],
                        ...itemPosition(entity) })),
                ...authoredReferences.map(item => typeof item === 'string'
                    ? { name: item } : { id: item?.id || '', name: item?.name || '' }),
                ...(canonicalSess.inventory || []).map(item => typeof item === 'string'
                    ? { name: item } : { id: item?.id || '',
                        name: item?.name || item?.id || '' })
            ],
            interactables: (view.entities || []).filter(entity => entity.interactable
                || entity.type === 'interactable').map(entity => ({ id: entity.id,
                name: entity.name,
                locationId: canonicalSess.entityStates?.[entity.id]?.location ?? entity.locationId,
                state: canonicalSess.entityStates?.[entity.id]?.interactableState
                    || entity.interactable?.initialState || '',
                transitions: (entity.interactable?.transitions || []).slice(0, 8)
                    .map(transition => ({ from: transition.from, to: transition.to,
                        requiredItem: transition.requiredItem || '' })) })).slice(0, 60),
            anchors: (view.entities || []).filter(entity => entity.id
                && entity.type !== 'item' && entity.type !== 'npc'
                && (canonicalSess.entityStates?.[entity.id]?.location
                    || entity.locationId || entity.location || entity.startLocation) === current.id)
                .map(entity => ({ id: entity.id, name: entity.name,
                    aliases: Array.isArray(entity.aliases) ? entity.aliases : [] })).slice(0, 60)
        };
        const simulation = globalThis.HordeRpgSimulation;
        const reading = simulation?.heldReading(view, canonicalSess, input, physical);
        const shown = simulation?.shownQuestion(view, canonicalSess, input);
        const aside = globalThis.HordeWorldNarration?.asideQuestion?.(view,canonicalSess,input);
        const localIntent = reading || shown || aside || globalThis.HordeNpcSocial?.question(view, canonicalSess, input);
        const body = { model: canonicalWorld.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel,
            stream: false, max_tokens: Math.min(2400, Math.max(900, String(input || '').length * 2)), temperature: 0.1,
            response_format: { type: 'json_schema', json_schema: {
                name: 'resolved_intent_v1', schema: HordeResolvedIntent.schema() } },
            messages: [
                { role: 'system', content: `Interpret the player's complete message as ordered resolved_intent_v1 steps. Understand German, English, and mixed-language actions, questions, direct and indirect speech equally. Schema keys and enum values remain canonical English identifiers regardless of input language. Preserve names, source text, dialogue meaning, and intentional language switching; never translate source_quote or utterance. Map references by meaning to supplied canonical IDs, never invent translated IDs. Return only schema-matching JSON. A quotation inside a memory, a hypothetical or an unspoken thought is context. Keep it with the surrounding thought, including its original quote marks. Do not turn it into speech. A passing gesture or a thought is not an ongoing activity. For a stationary timed watch, include minutes in a wait step and include why the player watches as context. Use observation with target_id for reading or handling a document already in hand. Emit one step for each requested action, including attempted, blocked, redundant, and conditional actions. Use exact, non-overlapping source_quote spans in input order; preserve all meaningful text, assigning non-action clauses to context steps. Never split a single source span into duplicate or overlapping actions. For an explicit condition, set depends_on to the earlier action step_index with outcome succeeded; never predict whether it succeeds. Otherwise omit depends_on or use an empty array []. Step zero never has depends_on; no step may depend on itself. Resolve known IDs only from WORLD REFERENCES. If a physical object is named in the message or visible current-location description but has no supplied ID, keep its exact noun phrase in item_id, anchor_id, from_anchor_id, container_id or target_id as appropriate. Never invent an ID. A missing object ID does not change a transfer or interaction into other; the engine resolves identity and existence afterward. Current committed object positions override older description prose. WORLD REFERENCES.npcs lists known NPCs and their current locations; present is true only at the player's current location. Use the exact npc.id for recipient_id and NPC targets, including when the NPC is elsewhere. Do not infer presence from a name alone. Use travel with destination_id for player movement by any route; doors are travel unless the player explicitly opens, closes, locks, unlocks, uses, or operates them, which is interaction with operation and target_id. Use transfer with REQUIRED fields operation (take, drop, give, consume, or move) and item_id, using a canonical ID when available and a noun phrase otherwise. Do not place an operation in activity or to_state. Give additionally requires recipient_id. Use observation for looking or reading, speech for spoken words, question for a question addressed to someone, wait with minutes only when the player explicitly specifies a duration. For waiting for a reply or event, omit minutes or set minutes:null; never guess a default duration, gesture for a momentary gesture, appearance for a requested clothing change with the exact outfit phrase, and activity for a requested lasting activity or posture. For speech or questions, include only words explicitly supplied as spoken content; never invent or elaborate a quotation. If the player asks someone about a topic without specifying exact words, use the exact request phrase as utterance. Preserve only canonical listeners. Use other only for an action that has no supported type. Include only fields relevant to each step; do not add empty or unrelated fields. The World Engine chooses routes and decides all access, resource, item, door, movement, and action outcomes. Never narrate or claim results.` },
                { role: 'system', content: 'For take, supply just item_id and operation, never container_id. When the player puts a held item inside a registered open container, use transfer operation drop with item_id and container_id. The container_id is the exact registered interactable ID. Do not use give or recipient_id for a container. Ordinary drop without a container omits container_id. The engine checks whether the container is open and reachable. For a quantity request such as three pairs, set transfer.quantity to the requested number. For all or alle, use the currently available quantity of the canonical item in WORLD REFERENCES.items. For a registered interactable with an authored transition, use interaction with target_id and to_state for the requested resulting state; the engine checks the transition and any required item. If several transitions are possible and no result is specified, do not invent one. For speech or question to an NPC, set social_purpose:action_request only if the player asks that NPC to perform a concrete action in the world. Use social_purpose:conversation for information exchange, greetings, or feelings. This classifies the player request only; it never asserts NPC agreement or success.' },
                { role: 'system', content: 'Spatial item placement is a fifth transfer operation: move. Use move with anchor_id and relation for directly moving a loose item to a local surface. Use drop with anchor_id and relation when the player already holds it. Use take, then drop for an explicit pickup followed by placement. For take, from_anchor_id is an expected current position. If WORLD REFERENCES.items shows a confirmed anchor for the item and the player names a source surface, put the player-named source in from_anchor_id even when it differs from the stored anchor; the engine must check the contradiction. If the item has no confirmed anchor, omit from_anchor_id even when the player names a source surface; descriptive prose is not a committed position. Omit anchor_id on take. Resolve destination anchors from registered local entities when possible; otherwise preserve the noun phrase for later evidence checks. Keep the same item reference across both steps. Relation always describes the item relative to anchor_id: if an item is placed on a surface near another object, use the surface as anchor_id and on as relation; the nearby object is context, not a second anchor. The engine validates all positions.' },
                { role: 'system', content: 'A single greeting or question to two named NPCs is one speech or question step with both canonical IDs in target_ids. Keep the full address and quoted words in its one source_quote. If the player first observes, gestures, or addresses another NPC, preserve those earlier actions as separate ordered steps. WORLD REFERENCES.activeAddresseeIds contains only the last confirmed player-speech addressee who is still physically present; it is a dialogue cue, not evidence that the NPC accepted or performed anything. An imperative or short continuation addressed to that NPC is player speech with social_purpose:action_request, never the player performing that action. A statement that an NPC acts does not itself authorize a completed NPC event. For stateful player appearance and activity set actor_id:player only when the player is clearly the actor; leave genuine ambiguity unresolved.' },
                { role: 'system', content: 'Classify locally, without deciding outcomes. Keeping hold of an item, a pause or stopping by a feature of this room is context. Looking, listening or reading and a related question to oneself are observation, never a request to a person. Use only objects in the relevant room. Use doors[].doorId from the room reached by earlier steps when trying a door. An unlock operation sets a door to open. Holding up a carried document to read it and asking what it says is a single observation. Keep a quoted question and its attribution such as I ask the clerk in the same source_quote. Output one JSON object with exactly two top-level keys. Use this shape: {"protocol":"resolved_intent_v1","steps":[{"kind":"travel","source_quote":"I walk to the pier","destination_id":"place_id"},{"kind":"question","source_quote":"I ask the clerk where the boat is","target_ids":["npc_id"],"utterance":"where the boat is","social_purpose":"conversation"}]}. Replace all example values. Each step needs kind and source_quote. No step_index, type, markdown, or commentary. For a question to the narrator about what is perceptible, use observation. When reading a sign or noticing scenery, use observation without target_id unless a registered target is known.' },
                { role: 'user', content: `WORLD REFERENCES (IDs are canonical; facts do not grant permission):\n${JSON.stringify(references)}\n\nPLAYER MESSAGE:\n${String(input || '').slice(0, 5000)}` }
            ] };
        body.max_tokens = turnOutputLimit(body.max_tokens, body.model);
        Object.assign(body, worldRequestSettings(body, 'resolvedIntent'));
        const intentPromptCharacters = JSON.stringify({ messages: body.messages,
            response_format: body.response_format }).length;
        const intentContextLimit = turnContextLimit(canonicalWorld, body.model);
        if (turnCallAudit?.metrics) {
            turnCallAudit.metrics.intentPromptCharacters = intentPromptCharacters;
            turnCallAudit.metrics.intentEstimatedTokens = Math.ceil(intentPromptCharacters / 3.2);
            turnCallAudit.metrics.intentOutputReserve = body.max_tokens;
            turnCallAudit.metrics.intentContextLimit = intentContextLimit;
        }
        if (!localIntent && Math.ceil(intentPromptCharacters / 3.2) + body.max_tokens + 1000
            > intentContextLimit) {
            const error = new Error('World intent context is too small for the current input and world references');
            error.code = 'WORLD_INTENT_CONTEXT_LIMIT';
            throw error;
        }
        if (localIntent) turnCallAudit.intentSource = reading ? 'held_document' : shown ? 'held_object_question' : aside ? 'quoted_question' : 'social_question';
        else turnCallAudit.intentInterpretationCalls = (turnCallAudit.intentInterpretationCalls || 0) + 1;
        const failClosed = (reason, stage = 'semantic') => {
            const error = new Error(`World intent ${stage} validation failed: ${reason}. Your input has been preserved.`);
            error.code = stage === 'schema' ? 'WORLD_INTENT_SCHEMA_ERROR' : 'WORLD_INTENT_SEMANTIC_ERROR';
            error.stage = stage;
            error.reason = reason;
            throw error;
        };
        let intentStage = 'transport';
        let rawIntentProposal = null;
        try {
            // Use the configured provider deadline in fetchWorldTurnJSON;
            // a second fixed 60s deadline cancelled local cold model loads.
            const signal = controller.signal;
            const init = {
                method: 'POST', signal, headers: { ...(0, __hordeExtractPorts_____.authHeaders)(),
                    'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.attributionHeaders)() }
            };
            let parsed = localIntent;
            if (!parsed) {
                let { response, data } = await fetchWorldTurnJSON('resolvedIntent', body, init);
                // A provider's explicit capability rejection is safe to retry once:
                // no interpretation or state update has happened. Keep the schema
                // in the prompt and enforce exactly the same validator afterward.
                if (HordeWorldModelClient.structuredFormatUnsupported(response, data)) {
                    const { response_format, ...compatibleBody } = body;
                    compatibleBody.messages = [{ role: 'system', content:
                        `Return one JSON object matching this schema: ${JSON.stringify(HordeResolvedIntent.schema())}` }, ...body.messages];
                    ({ response, data } = await fetchWorldTurnJSON('resolvedIntent', compatibleBody, init));
                }
                if (!response.ok) throw HordeWorldModelClient.responseError(response, data);
                const retry = HordeWorldModelClient.compactIntentRetry(body, turnProvider, data);
                if (retry && turnBudgetRemaining - (performance.now() - turnBudgetStarted) > 15000) {
                    turnCallAudit.intentInterpretationCalls++;
                    turnCallAudit.intentLengthRetry = true;
                    ({ response, data } = await fetchWorldTurnJSON('resolvedIntentRepair', retry, init));
                    if (!response.ok) throw HordeWorldModelClient.responseError(response, data);
                }
                intentStage = 'parsing';
                parsed = HordeWorldModelClient.structuredCompletion(data);
            }
            rawIntentProposal = parsed;
            intentStage = 'schema';
            const known = [ ...(view.locations || []).map(location => ({
                ...location, type: 'location' })), ...(view.entities || []),
                ...(references.items || []).map(item => ({ ...item, type: 'item' })),
                ...Object.keys(canonicalSess.entityStates || {}).map(id => ({ id })),
                ...(view.locations || []).flatMap(location => (location.exits || [])
                    .filter(exit => typeof exit === 'object' && exit.doorId)
                    .map(exit => ({ id: exit.doorId }))) ];
            const recoverDialogue = () => HordeResolvedIntent.recoverDialogue(input, known);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
                || parsed.protocol !== 'resolved_intent_v1' || !Array.isArray(parsed.steps)) {
                const recovered = recoverDialogue();
                if (!recovered) return failClosed('Expected resolved_intent_v1 with a steps array', 'schema');
                turnCallAudit.resolvedIntentRecovery = 'complete_dialogue_from_original_input';
                parsed = recovered;
            }
            let normalizedProposal = HordeResolvedIntent.normalizeProposal(parsed, {
                input,
                currentLocationId: current.id, people: references.currentLocation.people,
                activeAddresseeIds,
                references: [...known, ...(references.items || [])
                    .map(item => ({ ...item, type: 'item' }))]
            });
            turnCallAudit.resolvedIntentInitial = normalizedProposal.steps.map(step => ({
                kind: step?.kind || '', operation: step?.operation || '' }));
            if (normalizedProposal.steps.some(step => !step || typeof step !== 'object'
                || Array.isArray(step) || typeof step.source_quote !== 'string'
                || typeof step.kind !== 'string'))
                return failClosed('invalid_intent_step', 'schema');
            // Check meaningful coverage before attaching punctuation/connectives.
            // Filling arbitrary gaps first could conceal an omitted action.
            let coverage = HordeWorldSceneDraft.playerRequestCoverage(input,
                normalizedProposal.steps.map(step => ({ request: step?.source_quote })));
            if (!coverage.ok) {
                // Ask the same structured interpreter to repair its missing
                // source span once. The original input and the validator still
                // decide whether the revised proposal can execute.
                const repairBody = { ...body, messages: [...body.messages,
                    // Echoing a repetition loop tends to reproduce it. The original
                    // request and the scene are already in the conversation.
                    { role: 'user', content: `Start over. Use one step per distinct action. Keep travel as a move even when preceded by a rejected alternative. Never repeat a span. Check coverage near ${JSON.stringify(coverage.excerpt)}. Return a complete resolved_intent_v1 proposal with ordered, non-overlapping source_quote spans from the original PLAYER MESSAGE. Include every requested action and context in German or English as written. Keep canonical IDs and dependencies. Do not claim outcomes.` }] };
                turnCallAudit.intentInterpretationCalls++;
                const repair = HordeWorldModelClient.intentCoverageRetry(body,turnProvider) || repairBody;
                const repaired = await fetchWorldTurnJSON('resolvedIntentRepair', repair, init);
                const repairProposal = repaired.response.ok
                    ? HordeWorldModelClient.structuredCompletion(repaired.data) : null;
                if (repairProposal?.protocol === 'resolved_intent_v1'
                    && Array.isArray(repairProposal.steps)) {
                    normalizedProposal = HordeResolvedIntent.normalizeProposal(repairProposal, {
                        input, currentLocationId: current.id, people: references.currentLocation.people,
                        activeAddresseeIds,
                        references: [...known, ...(references.items || [])
                            .map(item => ({ ...item, type: 'item' }))]
                    });
                    coverage = HordeWorldSceneDraft.playerRequestCoverage(input,
                        normalizedProposal.steps.map(step => ({ request: step?.source_quote })));
                }
                if (!coverage.ok) {
                    const recovered = recoverDialogue();
                    if (!recovered) return failClosed('intent_source_coverage_failed');
                    normalizedProposal = recovered;
                    turnCallAudit.resolvedIntentRecovery = 'complete_dialogue_from_original_input';
                }
            }
            // Some models put the displayed prop in the NPC target list.
            // Only discard that redundant reference after proving custody
            // and matching the exact gesture from the player's input.
            const gesture = normalizedProposal.steps[0];
            if (normalizedProposal.steps.length === 1 && ['speech', 'question'].includes(gesture?.kind)) {
                const target = globalThis.HordeRpgSimulation?.addressee(view, canonicalSess, input);
                if (target?.here) {
                    gesture.target_ids = [target.id];
                    if (gesture.recipient_id) gesture.recipient_id = target.id;
                }
            }
            if (gesture?.kind === 'gesture' && gesture.target_ids?.length === 1
                && input.startsWith(gesture.source_quote)) {
                const displayed = globalThis.HordeRpgSimulation?.displayedItem(view, canonicalSess, gesture.source_quote);
                if (displayed && gesture.target_ids[0] === displayed.id) delete gesture.target_ids;
            }
            // A gesture can carry an object ID in the provider's NPC
            // target list. A touch of a held document before reading has
            // no separate mechanical effect. Require an actual owned copy.
            for (const step of normalizedProposal.steps) {
                if (!['gesture','activity','other'].includes(step.kind) || step.depends_on?.length
                    || step.recipient_id || step.actor_id && step.actor_id !== 'player'
                    || !normalizedProposal.steps.some(s => s.kind === 'observation')
                    || !/^i (?:run|trace|slide|rub|draw) (?:a|my) (?:thumb|finger|fingertip) (?:along|over|across) (?:the (?:edge|surface|corner) of )?(?:the |my )?[^.?!,]+[.!]?$/iu.test(step.source_quote.trim())) continue;
                const touched = view.entities.filter(item => item.type === 'item' && item.properties?.readable
                    && item.name && step.source_quote.trim().replace(/[.!]$/u,'').toLowerCase().endsWith(' '+item.name.toLowerCase())
                    && physical?.items.get(item.id)?.ownerId === 'player');
                if (touched.length !== 1 || step.target_ids && !Array.isArray(step.target_ids)
                    || [step.target_id,...(step.target_ids || [])].some(id => id && id !== touched[0].id)) continue;
                normalizedProposal.steps[normalizedProposal.steps.indexOf(step)] = {
                    kind:'observation',source_quote:step.source_quote,target_id:touched[0].id };
            }
            // Keeping hold of an already held item is background to a read,
            // not a second pickup. Never create an item from this context.
            for (const step of normalizedProposal.steps) {
                if (!['other', 'activity', 'transfer'].includes(step.kind)
                    || step.operation && step.operation !== 'take' || step.depends_on?.length
                    || !normalizedProposal.steps.some(entry => entry.kind === 'observation')) continue;
                const match = /^(?:I\s+)?keep hold of (?:the )?([^,.!?]+)[,.!?]?$/iu.exec(step.source_quote.trim());
                if (!match || !view.entities.some(item => item.type === 'item'
                    && item.name?.toLowerCase() === match[1].toLowerCase()
                    && hasItemId(canonicalSess.inventory, item))) continue;
                normalizedProposal.steps[normalizedProposal.steps.indexOf(step)] = {
                    kind: 'context', source_quote: step.source_quote };
            }
            // A schema-valid `other` can still hide an ordinary action (or
            // several actions in one source span). Ask the same interpreter
            // to reconsider its own proposal before any object binding.
            // The replacement still has to cover the original request and
            // pass the ordinary intent/object/effect checks below.
            const forcedAttempt = (0, __hordeExtractPorts_____.worldDraggedCompanionIntent)(input);
            if (forcedAttempt && normalizedProposal.steps.length === 1
                && normalizedProposal.steps[0]?.kind === 'other') {
                const destination = (0, __hordeExtractPorts_____.resolveWorldMovementTarget)(view,
                    canonicalSess.playerLocation, forcedAttempt.target, true, canonicalSess);
                if (destination) {
                    normalizedProposal.steps[0] = {
                        source_quote: normalizedProposal.steps[0].source_quote,
                        kind: 'travel', destination_id: destination.id
                    };
                    turnCallAudit.resolvedIntentRecovery = 'grounded_physical_transport_destination';
                }
            }
            const initialOtherCount = normalizedProposal.steps.filter(step =>
                step?.kind === 'other').length;
            const untyped = HordeResolvedIntent.validate(normalizedProposal,
                { input, references: known,
                    currentLocationId: canonicalSess.playerLocation }).errors.some(error =>
                        error.reason === 'untyped_physical_interaction');
            if (initialOtherCount || untyped) {
                let previous = parsed;
                for (let attempt = 1; attempt <= 2; attempt++) {
                    const feedback = attempt === 1
                        ? `It contains ${initialOtherCount} unsupported other step(s)${untyped ? ' and an untyped physical action' : ''}. Check every requested action against the canonical kinds and operations, including ordered transfers, placement, interaction and actions without state changes.`
                        : 'The revision found supported actions but repeated part of a source_quote as a separate other step or otherwise failed ordered source coverage. Each source character belongs to only one step. Keep a spatial or descriptive modifier with its action; do not repeat it as another action.';
                    const repairBody = { ...body, messages: [...body.messages,
                        { role: 'assistant', content: JSON.stringify(previous) },
                        { role: 'user', content: `Reassess the previous resolved_intent_v1 proposal. ${feedback} Split a compound request into non-overlapping source_quote spans and preserve dependencies. Use other only if no supported kind actually applies. Resolve only supplied IDs; preserve an unknown object's noun phrase for later object resolution. Return the complete proposal as schema-matching JSON without inventing actions, objects or outcomes.` }] };
                    turnCallAudit.intentInterpretationCalls++;
                    const compact = HordeWorldModelClient.intentCoverageRetry(body, turnProvider);
                    const repaired = await fetchWorldTurnJSON('resolvedIntentRepair', compact || repairBody, init);
                    if (!repaired.response.ok)
                        throw HordeWorldModelClient.responseError(repaired.response, repaired.data);
                    const repairProposal = HordeWorldModelClient.structuredCompletion(repaired.data);
                    const candidate = repairProposal?.protocol === 'resolved_intent_v1'
                        && Array.isArray(repairProposal.steps)
                        ? HordeResolvedIntent.normalizeProposal(repairProposal, {
                            input, currentLocationId: current.id, people: references.currentLocation.people,
                            activeAddresseeIds,
                            references: [...known, ...(references.items || [])
                                .map(item => ({ ...item, type: 'item' }))]
                        }) : null;
                    const candidateOtherCount = candidate?.steps?.filter(step =>
                        step?.kind === 'other').length;
                    const candidateCoverage = candidate?.steps && HordeWorldSceneDraft
                        .playerRequestCoverage(input, candidate.steps.map(step => ({
                            request: step?.source_quote }))).ok;
                    const candidateUntyped = candidateCoverage && HordeResolvedIntent
                        .validate(candidate, { input, references: known,
                            currentLocationId: canonicalSess.playerLocation }).errors.some(error =>
                                error.reason === 'untyped_physical_interaction');
                    const improved = candidateCoverage && !candidateUntyped
                        && (candidateOtherCount < initialOtherCount
                            || untyped && candidateOtherCount === 0);
                    turnCallAudit.resolvedIntentRepair = { reason: 'semantic_classification',
                        attempts: attempt, accepted: !!improved,
                        originalOtherCount: initialOtherCount,
                        repairedOtherCount: Number.isInteger(candidateOtherCount)
                            ? candidateOtherCount : null };
                    if (improved) { normalizedProposal = candidate; break; }
                    if (attempt === 2 || !candidate?.steps?.some(step =>
                        !['other', 'context'].includes(step?.kind))) break;
                    previous = repairProposal;
                }
            }
            // from_anchor_id is a committed-state precondition in item_transfer.
            // A model must not turn a source surface mentioned by the player
            // into such a precondition when this item's position is unknown.
            // Keep a known but different anchor so the reducer can reject it.
            for (const [stepIndex, step] of normalizedProposal.steps.entries()) {
                if (step?.kind !== 'transfer') continue;
                // container_id describes a destination, never a source. Models
                // sometimes repeat the true source on a pickup. Accept that
                // redundant hint only for the exact item in its actual container.
                // The item_transfer reducer still checks reach and open state.
                if (step.operation === 'take' && step.container_id) {
                    const item = view.entities.find(item => item.type === 'item' && item.id === step.item_id);
                    if (item && itemPosition(item).containerId === step.container_id) delete step.container_id;
                }
                if (!step.from_anchor_id) continue;
                const itemRef = String(step.item_id || '').normalize('NFKC')
                    .toLocaleLowerCase().trim();
                const matchingItems = (view.entities || []).filter(entity =>
                    entity.type === 'item' && [entity.id, entity.name,
                        ...(Array.isArray(entity.aliases) ? entity.aliases : [])]
                        .some(label => typeof label === 'string'
                            && label.normalize('NFKC').toLocaleLowerCase().trim()
                                === itemRef));
                if (matchingItems.length > 1 || matchingItems.length === 1
                    && itemPosition(matchingItems[0]).anchorId) continue;
                delete step.from_anchor_id;
                (turnCallAudit.unconfirmedSourceAnchors ||= []).push({
                    stepIndex, reason: 'no_confirmed_item_anchor' });
            }
            // Retain connective and conditional words between the model's exact
            // action spans as source context, without creating extra actions or
            // changing dependency indexes.
            let coverageCursor = 0;
            let previousCoveredStep = null;
            let previousActionStepIndex = -1;
            for (const [stepIndex, step] of (normalizedProposal.steps || []).entries()) {
                if (!step || typeof step !== 'object' || Array.isArray(step)) continue;
                const originalQuote = String(step?.source_quote || '');
                const start = input.indexOf(originalQuote, coverageCursor);
                if (start < 0) continue;
                if (start > coverageCursor) {
                    const gap = input.slice(coverageCursor, start);
                    step.source_quote = gap + originalQuote;
                    const explicitPriorOutcome = /\b(?:if|unless|provided\s+that|assuming\s+that|only\s+when|in\s+case|wenn|falls|sofern|vorausgesetzt|nur\s+wenn|si|à\s+condition\s+que|au\s+cas\s+où|siempre\s+que|en\s+caso\s+de)\b/iu.test(gap)
                        && /\b(?:that|it|this|das|es|cela|eso|succeeds?|works?|happens?|gelingt|klappt|funktioniert|réussit|marche|funciona|ocurre)\b/iu.test(gap);
                    if (explicitPriorOutcome && previousActionStepIndex >= 0)
                        step.depends_on = [{ step_index: previousActionStepIndex,
                            outcome: 'succeeded' }];
                }
                coverageCursor = start + originalQuote.length;
                previousCoveredStep = step;
                if (step.kind !== 'context') previousActionStepIndex = stepIndex;
            }
            if (previousCoveredStep && coverageCursor < input.length)
                previousCoveredStep.source_quote += input.slice(coverageCursor);
            globalThis.HordeWorldSceneControls?.groundDoors?.(normalizedProposal.steps,
                view, canonicalSess, __hordeExtractPorts_____.resolveWorldExitTarget);
            let checked = HordeResolvedIntent.validate(normalizedProposal,
                { input, references: known,
                    currentLocationId: canonicalSess.playerLocation });
            if (normalizedProposal.steps.some(step => step?.kind === 'other'))
                return failClosed('unsupported_intent_operation');
            if (!checked.ok && checked.errors.every(error => [
                'unknown_intent_target', 'ambiguous_intent_target',
                'source_quote_out_of_order_or_missing', 'utterance_not_in_source_quote'
            ].includes(error.reason))) {
                const recovered = recoverDialogue();
                if (recovered) {
                    const recoveredCheck = HordeResolvedIntent.validate(recovered,
                        { input, references: known,
                            currentLocationId: canonicalSess.playerLocation });
                    if (recoveredCheck.ok) {
                        checked = recoveredCheck;
                        turnCallAudit.resolvedIntentRecovery = 'grounded_dialogue_target';
                    }
                }
            }
            // Existing IDs and aliases have already been validated above.
            // Resolve each still unknown physical reference before compiling
            // the ordered intent; only linked effects can commit a new object.
            const activeSteps = normalizedProposal.steps.filter(step => step.kind !== 'context');
            const contextualIntroductions = new Map();
            const virtualReferences = [];
            const unknownSteps = activeSteps.flatMap(step => {
                const index = normalizedProposal.steps.indexOf(step);
                const unresolvedFields = step.kind === 'transfer'
                    ? [['item_id', 'unknown_intent_item'],
                        ['anchor_id', 'unknown_intent_anchor'],
                        ['from_anchor_id', 'unknown_intent_anchor'],
                        ['container_id', 'unknown_intent_container']]
                    : step.kind === 'interaction'
                        ? [['target_id', 'unknown_intent_target']] : [];
                const physical = unresolvedFields.filter(([field, reason]) =>
                    typeof step[field] === 'string' && step[field].trim()
                    && checked.errors?.some(error => error.step_index === index
                        && error.reason === reason));
                const freeObservation = step.kind === 'observation' && checked.ok
                    && !checked.intent.steps[index]?.target_id
                    // A read-only look must not trigger a second object generator
                    // that replaces an entire sequence with one speculative result.
                    && activeSteps.length === 1 && !canonicalWorld.actionRules?.unified;
                return [...physical.map(([field, reason]) => ({ step, field, reason })),
                    ...(freeObservation ? [{ step, field: 'target_id',
                        reason: 'unknown_intent_target' }] : [])];
            });
            if (unknownSteps.length) {
              for (const { step: unresolved, field: unresolvedField,
                  reason: unresolvedReason } of unknownSteps) {
                if (virtualReferences.length && !HordeResolvedIntent.validate(
                    normalizedProposal, { input, references: [...known, ...virtualReferences],
                        currentLocationId: canonicalSess.playerLocation }).errors.some(error =>
                            error.step_index === normalizedProposal.steps.indexOf(unresolved)
                            && error.reason === unresolvedReason))
                    continue;
                const target = unresolved[unresolvedField] || unresolved.source_quote;
                const resolvedStepIndex = normalizedProposal.steps.indexOf(unresolved);
                const precedingTravel = normalizedProposal.steps.slice(0, resolvedStepIndex)
                    .filter(step => step.kind === 'travel' && step.destination_id).at(-1);
                const current = precedingTravel
                    ? (0, __hordeExtractPorts_____.getLocationRef)(view, precedingTravel.destination_id) : (0, __hordeExtractPorts_____.getLocationRef)(view,
                        canonicalSess.playerLocation);
                if (!current) return failClosed('unknown_contextual_location');
                const semanticDraft = selected => {
                    const sourceSteps = (0, __hordeExtractPorts_____.worldFallbackSourceSteps)(input, normalizedProposal.steps);
                    if (sourceSteps.length !== normalizedProposal.steps.length) return null;
                    const german = (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'de';
                    return { protocol: 'scene_draft_v3', actions: sourceSteps.map((step, index) => ({
                        request: step.source_quote,
                        ...(index === resolvedStepIndex ? selected : step.kind === 'observation'
                            ? { kind: 'observation', status: 'resolved', effects: [],
                                response: [{ text: german
                                    ? 'Du schaust dir die Umgebung aufmerksam an.'
                                    : 'You look carefully at your surroundings.' }] }
                            : { kind: 'other', status: 'needs_clarification', effects: [],
                                response: [{ text: german
                                    ? 'Der beschriebene Zusammenhang bleibt offen.'
                                    : 'The described context remains unresolved.' }] }),
                        ...(step.depends_on?.length ? { depends_on: step.depends_on.map(item => ({
                            action_index: item.step_index, outcome: item.outcome })) } : {})
                    })) };
                };
                const objective = HordeContextualObjectResolution.evidence(view,
                    canonicalSess, current.id);
                const objectReferenceRole = unresolved.kind === 'transfer'
                    ? `Assess only the ${unresolvedField} reference for an already interpreted transfer. Return operation ${unresolvedField === 'item_id' ? 'take' : 'search'}, desired_state:"", and kind ${unresolvedField === 'item_id' ? 'item' : 'interactable'}. Placement and item movement belong to the separate transfer steps, not this existence assessment.`
                    : `Assess only the ${unresolvedField} reference for the interpreted ${unresolved.kind} step. Do not combine other steps into its operation or desired_state.`;
                const semanticBody = { model: canonicalWorld.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel,
                    stream: false, max_tokens: 1400, temperature: 0.1,
                    response_format: { type: 'json_schema', json_schema: {
                        name: 'contextual_object_resolution_v1',
                        schema: HordeContextualObjectResolution.schema() } },
                    messages: [{ role: 'system', content: `Assess one unresolved object reference in a Living World. Return only JSON matching the schema. ${(0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(canonicalWorld)} Write the response field in that narrative language. Existing registered entities have priority. The player's wish and NPC speech are not objective existence evidence. An exact OBJECTIVE EVIDENCE quotation may directly assert this particular object, or merely describe a setting where it could exist. Set evidence_relation=direct only for the former; general categories such as supplies, tools, furniture or a kitchen are context, not proof of a specific item. For direct evidence, give an exact evidence_id, verbatim evidence_quote and the exact noun phrase from that quotation in evidence_term. The noun phrase may be in a different language from the player's name. Use context or none otherwise. Classify an ordinary possible object as ordinary, a rare or story-critical object as special, a contradiction as incompatible, and uncertainty as unknown or ambiguous. A broad look around with no particular object is unknown, so the ordinary scene observation can proceed. Assess technology_level from 0 (preindustrial) to 5 (advanced future), supernatural and special independently. Give the exact player source_quote, a stable language-neutral concept_key, kind item or interactable, operation, and desired_state only for a manipulation. Current committed object states override an older scene description; the response must preserve both the current state and any independently established, unchanged damage. The response describes only the immediate outcome if the engine approves existence and the change; do not claim a different object changed or an NPC moved. World rules and author exceptions are binding.` },
                        { role: 'system', content: `${objectReferenceRole} Use the exact source_quote for the step being assessed: ${JSON.stringify(unresolved.source_quote)}. Existence evidence does not authorize the transfer outcome.` },
                        { role: 'user', content: JSON.stringify({ input, unresolvedTarget: target,
                            unresolvedField,
                            location: { id: current.id, name: current.name,
                                description: current.description || '' },
                            world: { name: canonicalWorld.name,
                                description: String(canonicalWorld.description || '').slice(0, 2000),
                                dmPrompt: String(canonicalWorld.dmPrompt || '').slice(0, 2000) },
                            objectRules: HordeContextualObjectResolution.rules(canonicalWorld),
                            objectiveEvidence: objective,
                            registered: [...known, ...virtualReferences].filter(ref => ref.id && ref.name
                                && !['npc', 'location'].includes(ref.type)).map(ref => ({
                                    id: ref.id, name: ref.name, aliases: ref.aliases || [],
                                    type: ref.type,
                                    state: canonicalSess.entityStates?.[ref.id]
                                        ?.interactableState || '' })).slice(0, 80) }) }] };
                let rawSemanticResponse = null;
                try {
                    turnCallAudit.objectResolutionCalls = (turnCallAudit.objectResolutionCalls || 0) + 1;
                    const semantic = await fetchWorldTurnJSON('objectResolution', semanticBody, {
                        method: 'POST', signal: controller.signal,
                        headers: { ...(0, __hordeExtractPorts_____.authHeaders)(), 'Content-Type': 'application/json',
                            ...(0, __hordeExtractPorts_____.attributionHeaders)() } });
                    rawSemanticResponse = JSON.stringify(semantic.data).slice(0, 6000);
                    if (semantic.response.ok) {
                        let proposal = null;
                        let decision = null;
                        let repairReason = '';
                        try {
                            proposal = HordeWorldModelClient.structuredCompletion(semantic.data);
                            decision = HordeContextualObjectResolution.resolve(proposal, {
                                input, target, world: view, session: canonicalSess,
                                locationId: current.id });
                            if (['invalid_semantic_assessment',
                                'unverified_established_object'].includes(decision.reason))
                                repairReason = decision.reason;
                            if (['established', 'plausible'].includes(decision.status)
                                && unresolved.kind === 'transfer' && (decision.desiredState
                                    || decision.kind !== (unresolvedField === 'item_id'
                                        ? 'item' : 'interactable')))
                                repairReason = 'contextual_transfer_reference_mismatch';
                        } catch (assessmentError) {
                            repairReason = assessmentError?.code || 'invalid_object_json';
                        }
                        if (repairReason) {
                            const repairBody = { ...semanticBody,
                                max_tokens: 1800, messages: [...semanticBody.messages,
                                    { role: 'system', content: `Repair the previous object assessment. Failure: ${repairReason}. Return one complete schema-matching JSON object. Keep the original player source_quote and all author rules. A general room description is context, not direct evidence of a particular object. Previous raw response: ${rawSemanticResponse}` }] };
                            turnCallAudit.objectResolutionRepairCalls =
                                (turnCallAudit.objectResolutionRepairCalls || 0) + 1;
                            const repaired = await fetchWorldTurnJSON('objectResolutionRepair',
                                repairBody, { method: 'POST', signal: controller.signal,
                                    headers: { ...(0, __hordeExtractPorts_____.authHeaders)(), 'Content-Type': 'application/json',
                                        ...(0, __hordeExtractPorts_____.attributionHeaders)() } });
                            rawSemanticResponse = JSON.stringify(repaired.data).slice(0, 6000);
                            if (!repaired.response.ok)
                                throw HordeWorldModelClient.responseError(repaired.response,
                                    repaired.data);
                            proposal = HordeWorldModelClient.structuredCompletion(repaired.data);
                            decision = HordeContextualObjectResolution.resolve(proposal, {
                                input, target, world: view, session: canonicalSess,
                                locationId: current.id });
                        }
                        const objectResolution = { status: decision.status,
                            reason: decision.reason || '', objectId: decision.objectId || '',
                            stepIndex: resolvedStepIndex, field: unresolvedField,
                            proposal: JSON.stringify(proposal).slice(0, 6000) };
                        turnCallAudit.objectResolution = objectResolution;
                        (turnCallAudit.objectResolutions ||= []).push(objectResolution);
                        if (decision.status === 'existing') {
                            unresolved[unresolvedField] = decision.objectId;
                            checked = HordeResolvedIntent.validate(normalizedProposal,
                                { input, references: [...known, ...virtualReferences],
                                    currentLocationId: canonicalSess.playerLocation });
                        } else if (['established', 'plausible'].includes(decision.status)) {
                            if (activeSteps.length > 1 || unknownSteps.length > 1
                                || !['target_id', 'item_id'].includes(unresolvedField)) {
                                if (unresolved.kind === 'observation') continue;
                                if (unresolved.kind === 'interaction'
                                    && !['open', 'close', 'lock', 'unlock'].includes(unresolved.operation))
                                    return failClosed('unsupported_contextual_interaction');
                                if (unresolvedField === 'item_id' && decision.kind !== 'item'
                                    || ['anchor_id', 'from_anchor_id', 'container_id']
                                        .includes(unresolvedField)
                                        && decision.kind !== 'interactable')
                                    return failClosed('contextual_reference_kind_mismatch');
                                const targetState = unresolved.to_state
                                    || (['open', 'unlock'].includes(unresolved.operation) ? 'open'
                                        : unresolved.operation === 'close' ? 'closed' : 'locked');
                                if (unresolved.kind === 'interaction'
                                    && (decision.operation !== 'manipulate'
                                        || decision.desiredState !== targetState))
                                    return failClosed('contextual_state_mismatch');
                                if (unresolved.kind === 'transfer' && decision.desiredState)
                                    return failClosed('contextual_transfer_state_mismatch');
                                unresolved[unresolvedField] = decision.objectId;
                                if ([...contextualIntroductions.values()].flat()
                                    .some(entry => entry.decision.objectId === decision.objectId))
                                    continue;
                                virtualReferences.push({ id: decision.objectId,
                                    name: decision.name, type: decision.kind,
                                    interactable: decision.kind === 'interactable' });
                                const introductions = contextualIntroductions.get(resolvedStepIndex) || [];
                                introductions.push({ decision, locationId: current.id,
                                    field: unresolvedField });
                                contextualIntroductions.set(resolvedStepIndex, introductions);
                                contextualObjectAuthorizations.set(decision.objectId, {
                                    proposal, input, target, locationId: current.id });
                                continue;
                            }
                            if (decision.operation === 'observe'
                                || decision.kind === 'interactable'
                                    && decision.operation === 'search') {
                                const language = (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld);
                                const text = decision.response
                                    || (language === 'de'
                                        ? `Du erkennst ${decision.name} in deiner Umgebung.`
                                        : `You can make out ${decision.name} nearby.`);
                                turnCallAudit.resolvedIntentObservation =
                                    'semantic_contextual_observation';
                                return { draft: semanticDraft({ kind: 'observation',
                                    status: 'resolved', response: [{ text }], effects: [] }),
                                    intent: normalizedProposal,
                                    travelTargets: {}, contextualObject: 'ephemeral' };
                            }
                            const family = ['open', 'closed'].includes(decision.desiredState)
                                ? 'closure' : ['on', 'off'].includes(decision.desiredState)
                                    ? 'power' : decision.desiredState ? 'custom' : 'none';
                            if (decision.operation !== 'manipulate' || family !== 'none') {
                                const effects = { contextual_object_introduce: [{
                                    id: decision.objectId, name: decision.name,
                                    location_id: current.id, actor_id: 'player',
                                    kind: decision.kind,
                                    state_family: decision.operation === 'manipulate'
                                        ? family : 'none' }] };
                                const events = [{ type: 'discovery', actor_id: 'player',
                                    status: 'completed', target_id: decision.objectId,
                                    item: decision.name }];
                                if (decision.operation === 'manipulate') {
                                    effects.interactable_transition = [{ target_id: decision.objectId,
                                        actor_id: 'player', to_state: decision.desiredState }];
                                    events.push({ type: 'environment', actor_id: 'player',
                                        status: 'completed', target_id: decision.objectId,
                                        action: decision.desiredState });
                                } else if (decision.operation === 'take'
                                    && decision.kind === 'item') {
                                    effects.item_transfer = [{ item_id: decision.objectId,
                                        actor_id: 'player', from_id: current.id, to_id: 'player' }];
                                    events.push({ type: 'inventory', actor_id: 'player',
                                        status: 'completed', action: 'take', item: decision.name });
                                }
                                const language = (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld);
                                const response = decision.response.includes(decision.name)
                                    ? decision.response : language === 'de'
                                        ? `Du befasst dich mit ${decision.name}; der neue Zustand wird sichtbar.`
                                        : `You interact with ${decision.name}; its new state is visible.`;
                                contextualObjectAuthorizations.set(decision.objectId, {
                                    proposal, input, target, locationId: current.id });
                                return { draft: semanticDraft({ kind: decision.operation === 'search'
                                        || decision.operation === 'observe' ? 'observation' : 'physical',
                                    status: 'resolved', effects,
                                    response: [{ text: response, events }] }),
                                    intent: normalizedProposal,
                                    travelTargets: {}, contextualObject: decision.status };
                            }
                        }
                        if (['absent', 'unknown', 'excluded', 'ambiguous'].includes(decision.status)
                            && !(decision.status === 'unknown'
                                && unresolved.kind === 'observation'
                                && !unresolved.target_id)) {
                            const language = (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld);
                            const namedTarget = (view.entities || []).find(entity => entity.id === target)?.name
                                || String(proposal?.name || target).trim().slice(0, 160);
                            const text = decision.status === 'ambiguous'
                                ? language === 'de' ? 'Mehrere Gegenstände kommen infrage. Welchen meinst du?'
                                    : 'Several objects could fit. Which one do you mean?'
                                : language === 'de' ? `Du suchst nach ${namedTarget}, findest hier aber keinen verlässlichen Anhaltspunkt dafür. Die Umgebung bleibt unverändert.`
                                    : `You look for ${namedTarget}, but find no reliable sign of it here. The surroundings remain unchanged.`;
                            return { draft: semanticDraft({ kind: 'other',
                                status: 'needs_clarification', response: [{ text }], effects: [] }),
                                intent: normalizedProposal,
                                travelTargets: {}, safeFallback: true,
                                contextualObject: decision.status };
                        }
                    }
                } catch (semanticError) {
                    if (controller.signal.aborted) throw semanticError;
                    if (semanticError?.code === 'WORLD_INTENT_SEMANTIC_ERROR'
                        || semanticError?.code === 'WORLD_INTENT_SCHEMA_ERROR')
                        throw semanticError;
                    turnCallAudit.objectResolution = { status: 'model_error',
                        reason: String(semanticError?.message || semanticError).slice(0, 400),
                        rawResponse: rawSemanticResponse };
                    return (0, __hordeExtractPorts_____.buildWorldResolvedIntentFailureDraft)(input, canonicalWorld,
                        linkedWorldTurn && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(canonicalWorld).serverBindings,
                        semanticError);
                }
              }
            }
            if (contextualIntroductions.size) checked = HordeResolvedIntent.validate(
                normalizedProposal, { input, references: [...known, ...virtualReferences],
                    currentLocationId: canonicalSess.playerLocation });
            if (!checked.ok || !HordeWorldSceneDraft.playerRequestCoverage(input,
                checked.intent.steps.map(step => ({ request: step.source_quote }))).ok) {
                return failClosed(checked.errors?.length
                    ? checked.errors.slice(0, 12).map(error => `${error.reason}${error.step_index == null ? '' : ` at step ${error.step_index + 1}`}`).join('; ')
                    : 'intent_source_coverage_failed', checked.errors?.some(error =>
                        ['invalid_resolved_intent', 'invalid_intent_step'].includes(error.reason)) ? 'schema' : 'semantic');
            }
            // "All" is a stock quantity, not a second object identity. Use
            // the committed quantity once the item reference is canonical.
            for (const step of checked.intent.steps) {
                if (step.kind !== 'transfer' || step.operation !== 'take'
                    || !/\b(?:all|alle|allen|alles|sämtliche|saemtliche)\b/iu
                        .test(step.source_quote || '')) continue;
                const item = (view.entities || []).find(entity => entity.id === step.item_id
                    && entity.type === 'item');
                if (!item) continue;
                const position = itemPosition(item);
                if (position.locationId === current.id && !position.ownerId
                    && Number.isInteger(position.quantity) && position.quantity > 0)
                    step.quantity = position.quantity;
            }
            if (checked.intent.steps.length === 1
                && checked.intent.steps[0].kind === 'observation'
                && /\b(?:zähle|zaehle|zähl|zaehl|wie viele|wieviele|anzahl|count|how many)\b/iu
                    .test(checked.intent.steps[0].source_quote || '')) {
                const targetId = checked.intent.steps[0].target_id;
                const stock = HordeLinkedWorldActions.countItemStock(view, canonicalSess,
                    current.id, targetId);
                if (stock) {
                    const text = (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'de'
                        ? `Du zählst hier ${stock.quantity} × ${stock.name}.`
                        : `You count ${stock.quantity} × ${stock.name} here.`;
                    turnCallAudit.resolvedIntentObservation = 'counted_inventory_state';
                    return { draft: { protocol: 'scene_draft_v3', actions: [{
                        request: input, kind: 'observation', status: 'resolved',
                        response: [{ text }], effects: [] }] },
                    intent: checked.intent, travelTargets: {} };
                }
            }
            const contextualInScene = (view.entities || []).filter(entity =>
                entity.contextualOrigin
                && (canonicalSess.entityStates?.[entity.id]?.location
                    || entity.locationId) === current.id);
            if (checked.intent.steps.length === 1
                && checked.intent.steps[0].kind === 'observation'
                && contextualInScene.length) {
                const observationText = String(checked.intent.steps[0].source_quote || '')
                    .normalize('NFKC').toLocaleLowerCase();
                const namedContextual = contextualInScene.filter(entity => {
                    const name = String(entity.name || '').normalize('NFKC')
                        .toLocaleLowerCase();
                    const at = name ? observationText.indexOf(name) : -1;
                    return at >= 0 && (at === 0
                        || !/[\p{L}\p{N}]/u.test(observationText[at - 1]))
                        && (at + name.length === observationText.length
                            || !/[\p{L}\p{N}]/u.test(observationText[at + name.length]));
                });
                const observed = checked.intent.steps[0].target_id
                    ? contextualInScene.find(entity =>
                        entity.id === checked.intent.steps[0].target_id)
                    : namedContextual.length === 1 ? namedContextual[0] : null;
                if (observed) {
                    const german = (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'de';
                    const currentState = canonicalSess.entityStates?.[observed.id]
                        ?.interactableState;
                    const stateNames = german
                        ? { open: 'offen', closed: 'geschlossen',
                            on: 'eingeschaltet', off: 'ausgeschaltet' }
                        : { open: 'open', closed: 'closed', on: 'on', off: 'off' };
                    const stateText = currentState && currentState !== 'unknown'
                        ? german
                            ? `Das Objekt ${observed.name} bleibt ${stateNames[currentState] || currentState}.`
                            : `The object ${observed.name} remains ${stateNames[currentState] || currentState}.`
                        : german ? `Du siehst ${observed.name} hier.`
                            : `You see ${observed.name} here.`;
                    const previousDm = (canonicalSess.history || []).slice().reverse()
                        .find(message => message.role === 'dm');
                    const previousOutcome = previousDm?.callAudit?.objectResolution
                        ?.objectId === observed.id
                        ? String(previousDm.text || '').trim() : '';
                    const consequence = previousOutcome.split(/(?<=[.!?])\s+/u)
                        .slice(1).join(' ').slice(0, 500);
                    const response = consequence ? `${stateText} ${consequence}` : stateText;
                    turnCallAudit.resolvedIntentObservation = 'committed_contextual_state';
                    return { draft: { protocol: 'scene_draft_v3', actions: [{
                        request: input, kind: 'observation', status: 'resolved',
                        response: [{ text: response }], effects: [] }] },
                    intent: checked.intent, travelTargets: {} };
                }
            }
            let useLocation = current.id;
            const usePositions = new Map((view.entities || [])
                .filter(entity => entity.type === 'item')
                .map(entity => [entity.id, itemPosition(entity)]));
            for (const step of checked.intent.steps) {
                if (step.kind === 'travel' && step.destination_id)
                    useLocation = step.destination_id;
                if (step.kind === 'transfer' && usePositions.has(step.item_id)) {
                    if (step.operation === 'take') usePositions.set(step.item_id,
                        { ownerId: 'player', locationId: '' });
                    else if (step.operation === 'drop') usePositions.set(step.item_id,
                        { ownerId: '', locationId: useLocation });
                    else if (step.operation === 'give') usePositions.set(step.item_id,
                        { ownerId: step.recipient_id, locationId: '' });
                    else if (step.operation === 'consume') usePositions.set(step.item_id,
                        { ownerId: '', locationId: '' });
                }
                const access = HordeResolvedIntent.itemUseReachFailure(step,
                    (view.entities || []).filter(entity => entity.type === 'item'),
                    entity => usePositions.get(entity.id), useLocation);
                if (access) return failClosed(`${access.reason}:${access.item_id}`);
            }
            intentStage = 'semantic';
            const compiled = (0, __hordeExtractPorts_____.buildWorldResolvedIntentDraft)(canonicalWorld, canonicalSess,
                input, checked.intent, linkedWorldTurn
                    && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(canonicalWorld).serverBindings,
                contextualIntroductions);
            if (!compiled) {
                return failClosed('unsupported_or_unbound_intent_operation');
            }
            turnCallAudit.resolvedIntentValidation = { accepted: true,
                stepCount: checked.intent.steps.length };
            const quoteTargets = [];
            checked.intent.steps.forEach((step, index) => {
                const targetId = compiled.travelTargets[`ri_${index}`];
                if (targetId) quoteTargets.push({ sourceQuote: step.source_quote,
                    targetId, stepIndex: index });
            });
            turnCallAudit.resolvedIntentValidation.travelTargets = quoteTargets;
            return { ...compiled, travelTargets: quoteTargets, intent: checked.intent };
        } catch (error) {
            if (controller.signal.aborted) throw error;
            if (['WORLD_MODEL_TIMEOUT', 'WORLD_MODEL_NETWORK_ERROR',
                'WORLD_MODEL_SERVER_UNREACHABLE', 'WORLD_MODEL_UNAVAILABLE',
                'WORLD_MODEL_PROVIDER_ERROR', 'WORLD_MODEL_INVALID_JSON',
                'WORLD_MODEL_INVALID_COMPLETION', 'WORLD_MODEL_EMPTY_COMPLETION',
                'WORLD_INTENT_INVALID_JSON', 'WORLD_INTENT_TRUNCATED',
                'WORLD_INTENT_EMPTY_RESPONSE', 'WORLD_INTENT_SCHEMA_ERROR']
                .includes(error?.code)) throw error;
            if (error?.reason === 'intent_source_coverage_failed') throw error;
            if (error instanceof SyntaxError) error.code = 'WORLD_INTENT_INVALID_JSON';
            if (!error.code && intentStage !== 'transport') {
                error.code = 'WORLD_INTENT_SCHEMA_ERROR';
                error.message = 'The intent model returned an invalid action structure. Your input has been preserved.';
            }
            turnCallAudit.resolvedIntentValidation = { accepted: false,
                reason: error?.code || error?.name || 'intent_model_error',
                stage: error?.stage || intentStage,
                message: error?.message || String(error) };
            // A malformed interpretation has no write authority. Give the
            // original request a validated, effect-free world response while
            // keeping the exact model failure in diagnostics.
            return { ...(0, __hordeExtractPorts_____.buildWorldResolvedIntentFailureDraft)(input, canonicalWorld,
                linkedWorldTurn && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(canonicalWorld).serverBindings,
                error, rawIntentProposal) };
        }
    };
    const narrateConfirmedMovement = async (preflight, input, fallback,
        confirmedSession = canonicalSess, originSession = canonicalSess) => {
        if (controller.signal.aborted) throw controller.signal.reason;
        const arrival = (0, __hordeExtractPorts_____.worldArrivalSceneFrame)(canonicalWorld, originSession,
            confirmedSession, input);
        const complete = narrative => preflight.status === 'succeeded'
            ? (0, __hordeExtractPorts_____.worldNarrationWithArrivalPeople)(canonicalWorld, originSession,
                confirmedSession, input, narrative) : narrative;
        const safeFallback = (reason, conflicts = []) => {
            turnCallAudit.deterministicNarrationValidation = { accepted: false, reason,
                conflicts: conflicts.map(item => ({ reason: item.reason,
                    detail: String(item.detail || '').slice(0, 120) })) };
            return complete(fallback);
        };
        if (!(0, __hordeExtractPorts_____.hasApiCredentials)()) return safeFallback('model_unavailable');
        const view = (0, __hordeExtractPorts_____.worldForSession)(canonicalWorld, originSession);
        const origin = (0, __hordeExtractPorts_____.getLocationRef)(view, originSession.playerLocation);
        const target = (0, __hordeExtractPorts_____.getLocationRef)(view, preflight.intent?.targetId);
        const leg = origin && target
            ? (0, __hordeExtractPorts_____.getWorldTravelLeg)(view, origin.id, target.id, originSession) : null;
        const routePath = origin && target && preflight.status === 'succeeded'
            ? Array.isArray(preflight.intent?.path)
                && preflight.intent.path[0] === origin.id
                && preflight.intent.path.at(-1) === target.id
                ? preflight.intent.path
                : (0, __hordeExtractPorts_____.findWorldTravelPath)(view, origin.id, target.id,
                    { session: originSession }) : null;
        const packet = {
            playerIntent: String(input || '').slice(0, 350),
            confirmedSpeech: preflight.intent?.speech?.quote || null,
            outputLanguage: (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld),
            origin: origin ? { id: origin.id, name: origin.name,
                scene: String(origin.playerDescription || origin.description || '').slice(0, 180) } : null,
            target: target ? { id: target.id, name: target.name,
                scene: preflight.status === 'succeeded' ? arrival.scene : '' } : null,
            presentPeople: preflight.status === 'succeeded' ? arrival.presentPeople.map(person => ({
                id: person.id, name: person.name, activity: person.activity })) : [],
            confirmedOutcome: preflight.status,
            confirmedSentence: fallback,
            route: { accessible: preflight.status === 'succeeded',
                reason: preflight.reason,
                travelMinutes: routePath
                    ? (0, __hordeExtractPorts_____.getWorldPathTravelTime)(view, routePath, originSession)
                    : leg?.travelTime || 0,
                ...(routePath?.length > 2 ? { placeIds: routePath } : {}),
                requiredItem: leg?.exit && typeof leg.exit === 'object'
                    ? String(leg.exit.requiredItem || '') : '' }
        };
        const body = {
            model: canonicalWorld.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel,
            stream: false, max_tokens: turnOutputLimit(320, canonicalWorld.model), temperature: 0.73,
            messages: [
                { role: 'system', content: `The World has already decided this movement. ${(0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(canonicalWorld)} ${HordeWorldNarration.direction(canonicalWorld, originSession)} Write one or two natural, atmospheric player-facing sentences. ${globalThis.HordeWorldPlayerView?.narrationGuidance || "Keep the prose in the player’s limited point of view."} You may vary the wording while keeping all described actions grounded in the supplied scene facts. If confirmedSpeech is present, include the player's exact quoted words once after the move; do not invent a reply. Only mention physical objects actually present in the supplied scene facts; light or warmth does not imply a lamp. Respect confirmedOutcome, origin, target, route, and supplied scene facts. Do not invent another move, item, key, NPC action, opened door, injury, cost, or lasting change. Do not call tools, output JSON, request a receipt, or decide mechanics.` },
                { role: 'user', content: JSON.stringify(packet) }
            ]
        };
        if (turnCallAudit?.metrics) turnCallAudit.metrics.deterministicNarrationPromptCharacters =
            JSON.stringify(body.messages).length;
        turnCallAudit.deterministicNarration = (turnCallAudit.deterministicNarration || 0) + 1;
        try {
            const narrativeTimeoutMs = (0, __hordeExtractPorts_____.isLocalProvider)()
                ? Math.min(180000, (0, __hordeExtractPorts_____.localGenerationIdleTimeoutMs)() || 180000) : 45000;
            const signal = AbortSignal.any([controller.signal,
                AbortSignal.timeout(narrativeTimeoutMs)]);
            const { response, data } = await fetchWorldTurnJSON('deterministicNarration', body, {
                method: 'POST', signal,
                headers: { ...(0, __hordeExtractPorts_____.authHeaders)(), 'Content-Type': 'application/json',
                    ...(0, __hordeExtractPorts_____.attributionHeaders)() }
            });
            if (!response.ok) return safeFallback(`model_http_${response.status}`);
            const raw = String(data?.choices?.[0]?.message?.content || '').trim();
            const visible = String((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(raw)).trim();
            if (HordeWorldNarration.isWritingNote(visible) || !(0, __hordeExtractPorts_____.hasReadableWorldNarrative)(visible) || visible.length > 500
                || /[{}<>]|\b(?:actor_move|state_updates|world_turn_receipt|world_state_version|scene_draft_v[23])\b/i.test(visible)
                || (0, __hordeExtractPorts_____.worldNarrativeRequestsCheck)(visible)) return safeFallback('invalid_narration');
            const conflicts = (0, __hordeExtractPorts_____.worldConfirmedMovementNarrativeConflicts)(canonicalWorld,
                originSession, confirmedSession, preflight, visible);
            if (conflicts.length) return safeFallback('canonical_conflict', conflicts);
            turnCallAudit.deterministicNarrationValidation = { accepted: true };
            return complete(visible);
        } catch (error) {
            if (controller.signal.aborted) throw error;
            return safeFallback('model_error');
        }
    };
    const narrateResolvedIntent = async (intent, compiled, linked, input,
        beforeSession, afterSession, fallback) => {
        const arrival = (0, __hordeExtractPorts_____.worldArrivalSceneFrame)(canonicalWorld, beforeSession,
            afterSession, input, isReroll ? canonicalSess.history.at(-1)?.id : null,
            intent.steps.some(step => ['speech', 'question'].includes(step.kind)));
        const witnessedMovement = (0, __hordeExtractPorts_____.worldNpcMovementNarration)(canonicalWorld,
            beforeSession, afterSession).filter(note => !(linked.events || [])
                .some(event => event.actor_id === note.actorId && event.type === 'movement'
                    && event.status === 'completed'));
        const withMovement = narrative => {
            let prose = String(narrative || '');
            for (const note of witnessedMovement) prose = prose.replaceAll(note.text, '');
            const passages = prose.split(/\n\s*\n/u).map(p => p.trim()).filter(Boolean);
            const unique = passages.filter((passage, index) => index === 0
                || passage.trim() !== passages[index - 1].trim());
            const nearby = arrival.presentPeople || [];
            const visibleNotes = witnessedMovement.filter(note => {
                if (note.kind !== 'arrival') return true;
                const name = nearby.find(person => person.id === note.actorId)?.name;
                if (!name) return true;
                const label = name.replace(/^(?:a|an|the) /i,'').toLowerCase();
                return !unique.some(para => para.toLowerCase().includes(label));
            });
            return (0, __hordeExtractPorts_____.worldNarrationWithArrivalPeople)(canonicalWorld, beforeSession,
                afterSession, input, [visibleNotes.map(note => note.text).join(' '),
                    unique.join('\n\n')].filter(Boolean).join('\n\n'));
        };
        if (['committed_contextual_state', 'semantic_contextual_observation',
            'counted_inventory_state']
            .includes(turnCallAudit.resolvedIntentObservation)) {
            turnCallAudit.resolvedIntentNarration = { accepted: true,
                source: turnCallAudit.resolvedIntentObservation };
            return withMovement(fallback);
        }
        const arrived = globalThis.HordeWorldPlayerView.confirmedArrival(intent, linked,
            beforeSession.playerLocation, arrival, (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld));
        if (arrived) {
            fallback = [arrived, arrival.scene].filter(Boolean).join(' ');
            // Keep the receipt independent of any optional authored prose.
            turnCallAudit.confirmedArrival = arrived;
        }
        const report = (reason, conflicts = [], safeNarrative = fallback) => {
            turnCallAudit.resolvedIntentNarration = { accepted: false, reason,
                conflicts: conflicts.map(item => ({ reason: item.reason,
                    detail: String(item.detail || '').slice(0, 120) })) };
            return withMovement(safeNarrative);
        };
        const outcomes = [...linked.outcomes].map(([action_id, outcome]) => ({ action_id,
            outcome, request: compiled.linkedPlan.actions.find(action => action.action_id === action_id)?.request || '',
            reason: linked.blockedReasons?.get(action_id) || null,
            state_change: (linked.confirmedEffects || []).some(effect =>
                effect.action_id === action_id && effect.result === 'changed'),
            confirmed_event_types: (linked.events || []).filter(event =>
                event.action_id === action_id && event.status === 'completed'
                    && outcome === 'succeeded').map(event => event.type) }));
        const sceneView = (0, __hordeExtractPorts_____.worldForSession)(canonicalWorld, afterSession);
        // A stationary watch is a report of the actual simulation interval.
        // Fixture descriptions can mention objects that have long since left.
        // Do not ask a prose model to reconstruct a handoff from those labels.
        const wait = (linked.events || []).filter(event => event.type === 'time' && event.status === 'completed'
            && event.actor_id === 'player' && Number.isInteger(event.minutes_elapsed) && event.minutes_elapsed > 0);
        if (sceneView.actionRules?.unified && wait.length === 1
            && beforeSession.playerLocation === afterSession.playerLocation
            && (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en'
            && intent.steps.some(step => step.kind === 'wait')
            && !/\b(?:read|compare|inspect|study|examine|reread|re-read)\b/i.test(input)
            && intent.steps.every(step => ['wait','context'].includes(step.kind)
                || ['observation','activity'].includes(step.kind)
                && !step.recipient_id && (!step.actor_id || step.actor_id === 'player')
                && /^\s*(?:i\s+)?(?:want to |try to |keep )?(?:watch|watching|observe|see|look|keep an eye|pay attention)\b/i.test(step.source_quote))
            && outcomes.every(row => row.outcome === 'succeeded'
                && row.confirmed_event_types.every(type => ['time','observation','activity'].includes(type)))) {
            const notes = globalThis.HordeWorldPlayerView.waitNotes(sceneView,afterSession,
                new Set((beforeSession.turnEvents || []).map(event => event.id)),
                globalThis.HordeWorldPlayerView.scene(sceneView,beforeSession));
            const elapsed = wait[0].minutes_elapsed;
            turnCallAudit.resolvedIntentNarration = { accepted:true, source:'witnessed_wait' };
            return globalThis.HordeWorldPlayerView.watchPassage(elapsed,notes);
        }
        const sceneFacts = globalThis.HordeWorldPlayerView.narrationContext(sceneView, afterSession,
            __hordeExtractPorts_____.resolveWorldExitTarget, canonicalSess.history,
            isReroll ? canonicalSess.history.at(-1)?.id : null);
        if (sceneView.actionRules?.unified && (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en') {
            const barrier = globalThis.HordeWorldPlayerView.blockedDoor(intent, outcomes, sceneFacts, arrival);
            if (barrier) {
                turnCallAudit.resolvedIntentNarration = { accepted: true, source: 'blocked_door' };
                return withMovement(barrier);
            }
        }
        const visibleItems = new Set((sceneFacts.room?.items || []).map(item => item.id));
        const authoredItems = (sceneView.entities || []).filter(entity => entity.type === 'item');
        const physical = HordeRpgSimulation.ledger(sceneView, afterSession);
        const itemPositions = authoredItems.map(entity => {
            const record = physical.items.get(entity.id);
            if (!record || !record.ownerId && !visibleItems.has(entity.id)) return null;
            const owner = record.ownerId;
            return { id: entity.id, name: entity.name,
                description: owner && owner !== 'player' ? ''
                    : entity.properties?.readable ? sceneFacts.describe({ description: entity.properties.visibleDescription })
                        : sceneFacts.describe(entity),
                owner_id: owner || null,
                location_id: record.locationId || null,
                anchor_id: record.anchorId || null,
                relation: record.relation || null,
                container_id: record.containerId || null };
        }).filter(Boolean);
        if (sceneView.actionRules?.unified && outcomes.length === 1
            && (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en'
            && ['interactable_out_of_reach', 'item_out_of_reach'].includes(outcomes[0].reason)) {
            turnCallAudit.resolvedIntentNarration = { accepted: true, source: 'out_of_reach' };
            return withMovement('You can’t reach that from here.');
        }
        if ([...linked.outcomes.values()].every(outcome => outcome === 'succeeded')) {
            const company = sceneView.actionRules?.unified
                && (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en'
                && globalThis.HordeWorldPlayerView.visibleCompany(
                    intent, input, arrival.presentPeople);
            if (company) {
                turnCallAudit.resolvedIntentNarration = { accepted: true, source: 'visible_people' };
                return withMovement(company);
            }
            const record = globalThis.HordeWorldPlayerView.readRecord(intent, input, sceneView, sceneFacts, itemPositions);
            if (record) {
                turnCallAudit.resolvedIntentNarration = { accepted: true, source: 'authored_document' };
                return withMovement(record);
            }
        }
        const confirmedToPlayer = new Set((linked.confirmedEffects || []).filter(effect =>
            effect.type === 'item_transfer' && effect.result === 'changed'
                && effect.payload?.to_id === 'player').map(effect => effect.payload.item_id));
        const itemMentioned = (quote, item) => [item.name, item.id].some(name =>
            typeof name === 'string' && name && String(quote || '')
                .normalize('NFKC').toLocaleLowerCase()
                .includes(name.normalize('NFKC').toLocaleLowerCase()));
        // A request for an NPC-owned item and use of a loose item do not
        // authorize a pickup. In these cases keep the receipt's neutral account
        // instead of asking a prose model to infer a physical handoff.
        const actionSteps = intent.steps.filter(step => step.kind !== 'context');
        const ownershipRisks = actionSteps.map((step, index) => {
            if (['speech', 'question'].includes(step.kind)
                && /\b(?:zurück(?:zu)?geb\w*|zurückreich\w*|übergeb\w*|geb\w*|reichen|return\w*|give|hand\s+back)\b/iu
                    .test(step.source_quote)) {
                const item = itemPositions.find(entry => entry.owner_id
                    && entry.owner_id !== 'player' && itemMentioned(step.source_quote, entry)
                    && !confirmedToPlayer.has(entry.id));
                if (item) return { index, kind: 'request', item };
            }
            return null;
        }).filter(Boolean);
        if (ownershipRisks.length) {
            const german = (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'de';
            const allSucceeded = [...linked.outcomes.values()].every(value => value === 'succeeded');
            const safe = allSucceeded ? compiled.linkedPlan.narrative.map(passage => {
                const actionIndex = compiled.linkedPlan.actions.findIndex(action =>
                    action.action_id === passage.action_id);
                const risk = ownershipRisks.find(entry => entry.index === actionIndex);
                if (!risk) return passage.text;
                if (risk.kind === 'request') {
                    const owner = globalThis.HordeWorldPlayerView.scene(sceneView, afterSession)
                        .people.find(person => person.id === risk.item.owner_id)?.name;
                    if (!owner) return german ? 'Du hast den Gegenstand nicht erhalten.'
                        : 'You haven’t received the item.';
                    return german
                        ? `Du bittest ${owner} um die Rückgabe des Gegenstands „${risk.item.name}“. Der Gegenstand bleibt bei ${owner}.`
                        : `You ask ${owner} to return the item “${risk.item.name}”. It remains with ${owner}.`;
                }
            }).join('\n\n') : fallback;
            return report('unconfirmed_item_handling', [], safe || fallback);
        }
        if (!(0, __hordeExtractPorts_____.hasApiCredentials)()) return report('model_unavailable');
        const evidence = {
            playerRequest: String(input || '').slice(0, 1600),
            narrativeVoice: HordeWorldNarration.style(sceneView, afterSession),
            orderedIntent: intent.steps.map(step => ({ quote: step.source_quote,
                kind: step.kind, target_ids: step.target_ids || [],
                social_purpose: step.social_purpose || '' })),
            outcomes,
            confirmedEffects: (linked.confirmedEffects || []).slice(0, 40),
            confirmedEvents: (linked.events || []).filter(event => event.status === 'completed'
                && linked.outcomes.get(event.action_id) === 'succeeded').slice(0, 60),
            witnessedNpcMovement: witnessedMovement,
            playerSpeech: (compiled.speech || []).filter(item =>
                linked.outcomes.get(item.action_id) === 'succeeded'
                && (item.listeners?.some(id => id !== 'player') || /["“„«]/u.test(input))).map(item => ({
                quote: item.quote || item.statement, speaker: item.speaker,
                listeners: item.listeners })),
            playerInventory: (afterSession.inventory || []).slice(0, 60).map(item =>
                typeof item === 'string' ? { name: item, quantity: 1 }
                    : { id: item.id || '', name: item.name || '',
                        quantity: item.quantity ?? 1,
                        equipped: !!item.equipped || !!item.id && Object.values(afterSession.equipment || {}).includes(item.id) }),
            itemPositions: itemPositions.filter(item => !item.owner_id || item.owner_id === 'player').slice(0, 60),
            currentInteractables: sceneFacts.currentInteractables,
            doors: sceneFacts.doors,
            earlierHere: beforeSession.playerLocation === afterSession.playerLocation
                && !witnessedMovement.length ? sceneFacts.previous : [],
            currentLocation: arrival.locationId,
            currentLocationName: arrival.locationName,
            vehicle:globalThis.HordeWorldTransport?.status(sceneView,afterSession)?.instruction,
            clock: worldSceneClock(canonicalWorld, afterSession),
            currentOutfit: String(afterSession.outfit || '').slice(0,240),
            removedClothing: globalThis.HordeWorldActionBinding?.setAside(afterSession) || [],
            playerActivity: String(afterSession.playerActivity || '').slice(0, 180),
            recentPlayerEvents: (afterSession.turnEvents || []).filter(event =>
                event?.committed === true && event.actor_id === 'player'
                && ['activity', 'movement'].includes(event.type))
                .slice(-6).map(event => ({ type: event.type, turn: event.turn,
                    activity: String(event.activity || '').slice(0, 180),
                    to_location_id: event.to_location_id || '' })),
            scene: arrival.scene,
            presentPeople: arrival.presentPeople
        };
        (0, __hordeExtractPorts_____.worldDebugActivity)(canonicalWorld, canonicalSess, 'npc_narration_context', {
            people: evidence.presentPeople.map(person => ({ npcId: person.id,
                observationIds: person.knowledge.map(item => item.id || null),
                witnessedConversationTurns: person.conversation.length,
                goal: person.goal || null }))
        });
        const body = { model: canonicalWorld.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel,
            stream: false, max_tokens: Math.min(1200, Math.max(400, Number(canonicalWorld.maxTokens) || 650)), temperature: 0.72,
            messages: [
                { role: 'system', content: `The World Engine has already resolved this turn. ${(0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(canonicalWorld)} Tell the result in concise, vivid prose. ${HordeWorldNarration.sceneCraft} ${HordeWorldNarration.speechCraft} ${globalThis.HordeWorldPlayerView?.narrationGuidance || "Keep the prose in the player’s limited point of view."} Knowledge and acting notes belong to the speaker alone. Use introductionName only if that NPC gives their name. Use confirmedEvents, confirmedEffects and witnessedNpcMovement as the only evidence of this turn's state changes. The witnessedNpcMovement sentences are already presented to the player, so do not repeat them. In outcomes, state_change:false means no persistent world change, even when the action succeeded as speech, observation or another effect-free action. Respect each action outcome: blocked, failed, already_satisfied, skipped and unresolved actions did not succeed. Use playerInventory and itemPositions as authoritative ownership and location. A request, promise, offer, agreement or attempt never transfers an item; only a changed item_transfer effect does. Using a loose item does not pick it up. Use currentInteractables as the authoritative current object states; a blocked attempt to open an already open object does not close it. Preserve supplied direct playerSpeech verbatim and do not invent dialogue for the player; indirect requests remain indirect. Only presentPeople can respond directly. Their visible and reachable fields come from canonical state. Do not describe a visible, reachable person as absent without a confirmed obstruction. When a present person audibly answers or speaks in a conversation the player follows, give their actual words where possible; silence, refusal, evasion and inaudibility remain possible. Do not merely announce that someone answered or repeat the player's request as the outcome. A present NPC may give an in-character reply without performing an unconfirmed physical action. Continue their witnessed conversation and knowledge; do not grant unseen knowledge or treat hearsay as fact. Intentional language switching in dialogue is allowed; the configured narrative language still governs narration. You may describe atmosphere from scene and conversational replies from presentPeople, but do not invent a state change, item, route, movement, injury, cost, physical NPC action, or completed player action. Do not output JSON, instructions, receipts or analysis.` },
                { role: 'system', content: 'Process orderedIntent in sequence. Use the public names, descriptions, and observable activity in presentPeople. Focus on people relevant to the action or to a salient visible detail. For each question addressed to a present, reachable NPC, show that NPC answering, refusing, or visibly declining to answer; do not stop after describing an earlier observation or repeating the player\'s question. A spoken suggestion also deserves an in-character acknowledgement when that NPC is present, without treating the suggested physical action as completed. Keep currentLocationName and playerActivity consistent with the ending scene. RecentPlayerEvents are confirmed prior actions: use them for short scene continuity when no later action supersedes them, without inventing a lasting posture. Do not repeat an unchanged room or inventory description unless the player asks about it or it directly matters to this action.' },
                { role: 'system', content: 'Follow narrativeVoice for style only. An unaddressed question while looking or reading asks the narrator for information. Answer through what is legible or observable without inventing speech for anyone. Use earlierHere for continuity only. Never add dialogue as the player observes. Visible items with no description are identifiable by their supplied names only. Do not invent their contents, an inscription or even blank pages. Use the exact given name of a register, receipt or book. Do not infer who left a mark, how long they have been gone or what the player left behind. No invented contents in empty drawers. Do not give fixtures new controls, signs or deadlines. Give no directions to the player or closing commentary. Follow the current evidence when things change. For a small action write one or two short paragraphs in the present tense. Start on the point of interest. Let a physical detail do the work, then stop. When reading, give the actual contents from the visible object descriptions, including the requirements and consequences relevant to the question. Report meaning faithfully. Never add a rule, time, name, name tag, document, quoted inscription or guarantee. Do not supply names from a signature or badge unless the visible description explicitly gives it. Use a known name in place of a generic label. Don’t paraphrase every scene detail. Vary the opening and avoid repeating what the player just did. Behind a closed door, silence and uncertainty are possible. Never manufacture activity or people there. Keep NPCs who just left offstage. No repeated arrival announcements, internal IDs or generic summaries.' },
                { role: 'user', content: JSON.stringify(evidence) }
            ] };
        body.max_tokens = turnOutputLimit(body.max_tokens, body.model);
        const quietMovement = sceneView.actionRules?.unified && intent.steps.some(step => step.kind === 'travel')
            && !intent.steps.some(step => ['question', 'speech'].includes(step.kind)) && !evidence.playerSpeech.length;
        if (quietMovement && arrived) {
            // A single confirmed arrival needs only the destination and
            // visible detail. Other rooms and written instructions on
            // fixtures can otherwise become invented props in the scene.
            body.messages = HordeWorldNarration.arrivalMessages(
                (0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(canonicalWorld), evidence);
            body.max_tokens = Math.min(320, body.max_tokens);
        } else if (quietMovement) body.messages.splice(-1, 0, { role: 'system', content:
            'This is a movement turn without conversation. Follow narrativeVoice if supplied. Pick up a detail the player just gave you, then show what changes within reach or earshot at the destination. One paragraph. Avoid routine openings about rain, smells or the air. No roll call. The engine prints witnessedNpcMovement separately. Do not repeat it. Use the public scene rather than guessing a door state, object or NPC task. Start at the confirmed destination if the move succeeded. Keep counts and physical details consistent with scene. Doors and locks stay as recorded unless confirmedEffects changed them. Use at most 80 words. Do not make anyone speak, give directions or announce a deadline. No invented signs, papers or new evidence. Name the outcome of each attempted action, including any barrier that stopped the player. Use only details the player could perceive without another action. A closed door tells you nothing about who is beyond it. presentPeople is exhaustive. If empty, no one else is visible. Present people at a former location cannot appear here.' });
        const quietLook = !evidence.playerSpeech.length && HordeWorldNarration.quietLook(input)
            && !evidence.confirmedEffects.length && outcomes.every(action => !action.state_change && action.outcome === 'succeeded')
            && intent.steps.every(step => ['observation', 'context', 'question', 'activity', 'gesture', 'wait'].includes(step.kind)
                && !step.recipient_id && !step.target_ids?.length);
        const quietView = quietLook && globalThis.HordeWorldPlayerView.scene(sceneView, afterSession);
        if (quietView) {
            const small = HordeWorldNarration.sensoryRequest(body.model,
                (0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(canonicalWorld), input,
                sceneView, afterSession, quietView, sceneFacts);
            body.messages = small.messages;
            body.temperature = small.temperature;
        }
        const narrationPromptCharacters = JSON.stringify(body.messages).length;
        if (turnCallAudit?.metrics) {
            turnCallAudit.metrics.resolvedNarrationPromptCharacters = narrationPromptCharacters;
            turnCallAudit.metrics.resolvedNarrationEstimatedTokens = Math.ceil(
                narrationPromptCharacters / 3.2) + body.max_tokens;
        }
        if (Math.ceil(narrationPromptCharacters / 3.2) + body.max_tokens + 1000
            > turnContextLimit(canonicalWorld, body.model))
            return report('narration_context_budget');
        turnCallAudit.resolvedIntentNarrationCalls = (turnCallAudit.resolvedIntentNarrationCalls || 0) + 1;
        try {
            const timeoutMs = (0, __hordeExtractPorts_____.isLocalProvider)()
                ? Math.min(45000, (0, __hordeExtractPorts_____.localGenerationIdleTimeoutMs)() || 45000) : 45000;
            const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(timeoutMs)]);
            const { response, data } = await fetchWorldTurnJSON('resolvedIntentNarration', body, {
                method: 'POST', signal, headers: { ...(0, __hordeExtractPorts_____.authHeaders)(),
                    'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.attributionHeaders)() }
            });
            if (!response.ok) return report(`model_http_${response.status}`);
            if (data?.choices?.[0]?.finish_reason === 'length') return report('truncated_narration');
            let generated = String((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(
                data?.choices?.[0]?.message?.content || '')).trim();
            if (quietMovement && (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en') {
                const contradicted = globalThis.HordeWorldActionBinding?.contradiction(sceneView,afterSession,{kind:'travel'},generated);
                if (arrived && !contradicted) generated = HordeWorldNarration.arrivalPassage(generated, arrival.scene);
                if (contradicted || !generated || HordeWorldNarration.unconfirmedAction(generated))
                    return report('unsupported_movement_detail');
            }
            const visible = quietView ? HordeWorldNarration.observation(generated, sceneView, quietView)
                : quietMovement ? globalThis.HordeWorldPlayerView.quietPassage(generated) : generated;
            if (HordeWorldNarration.isWritingNote(visible) || !(0, __hordeExtractPorts_____.hasReadableWorldNarrative)(visible) || visible.length > 5000
                || /[{}<>]|\b(?:actor_move|state_updates|world_turn_receipt|world_state_version|scene_draft_v[23])\b/i.test(visible)
                || (0, __hordeExtractPorts_____.worldNarrativeRequestsCheck)(visible)) return report('invalid_narration');
            const conflicts = (0, __hordeExtractPorts_____.worldFinalNarrativeConflicts)(canonicalWorld, beforeSession,
                afterSession, visible, input, null);
            if (conflicts.length) return report('canonical_conflict', conflicts);
            turnCallAudit.resolvedIntentNarration = { accepted: true };
            return withMovement(visible);
        } catch (error) {
            if (controller.signal.aborted) throw error;
            return report(error?.code || 'model_error');
        }
    };
    const fetchWorldTurnStream = async (kind, body, init) => {
        if (controller.signal.aborted) throw controller.signal.reason;
        body = worldRequestSettings(body, kind);
        await prepareTurnModel(body.model);
        const startedAt = performance.now();
        if (turnProvider === 'horde') {
            const response = await (0, __hordeExtractPorts_____.requestHordeCompletion)(body, init?.signal);
            recordWorldCall(kind, body.model, response.status, startedAt, null, 'ok');
            return { response, startedAt, dispose: () => {}, abort: () => {} };
        }
        const streamController = new AbortController();
        const forwardAbort = () => streamController.abort(init.signal.reason);
        if (init.signal?.aborted) forwardAbort();
        else init.signal?.addEventListener('abort', forwardAbort, { once: true });
        const dispose = () => init.signal?.removeEventListener('abort', forwardAbort);
        try {
            const result = await HordeWorldModelClient.stream({
                url: (0, __hordeExtractPorts_____.apiBase)() + '/chat/completions', body, init: { ...init, signal: streamController.signal },
                onFailure: detail => recordWorldCall(kind, body.model, detail.status,
                    startedAt, null, detail.outcome)
            });
            return { ...result, dispose, abort: () => streamController.abort() };
        } catch (error) { dispose(); throw error; }
    };

    try {
        world = (0, __hordeExtractPorts_____.state).worlds.find(w => w.id === (0, __hordeExtractPorts_____.state).activeWorldId);
        sess = (0, __hordeExtractPorts_____.getCurrentWorldSession)();
        
        if (!world || !sess) {
            throw new Error("World state not initialized. Please ensure a world is selected.");
        }
        canonicalWorld = world;
        canonicalSess = sess;
        if ((0, __hordeExtractPorts_____.worldDebugEnabled)()) __hordeExtractPorts_____.worldDebugActiveTrace = {
            worldId: world.id, sessionId: sess.id, attemptId: turnBindingNonce,
            turn: Math.max(1, Number(sess.turnCount) || 1)
                + (command === 'init' ? 0 : 1),
            turnId: null, nextSequence: 1, bytes: 0, events: [],
            truncated: false, flushed: false
        };
        const savedKernel = isPlainObject(world.kernel) ? { ...world.kernel } : {};
        // A legacy outfit shortcut used to run before travel was authorized.
        // Resolve a mixed request on the transactional path, including rerolls.
        const pendingText = isReroll ? sess.history?.findLast(row => row.role === 'user')?.text
            : !command && document.getElementById('world-user-input')?.value;
        const mixedTravel = !!pendingText && !structuredExit
            && /\b(?:go|head|step|walk|enter|travel|climb|run|cross|return|downstairs|upstairs|once inside|when i get|after i arrive)\b/iu.test(pendingText)
            && /\b(?:chang(?:e|ed|ing)|dress|put on|take off|slip|wear|undress|remove|outfit|clothes)\b/iu.test(pendingText);
        linkedWorldTurn = world.kernel?.enabled !== false
            && world.kernel?.sceneDrafts !== false
            && (world.kernel?.sceneDraftProtocol === 'scene_draft_v3' || mixedTravel && savedKernel.resolveFirst !== false)
            && !['init', 'look', 'continue'].includes(command);
        if (linkedWorldTurn) {
            const missingModules = ['HordeWorkingState', 'HordeEffectRegistry',
                'HordeLinkedWorldActions', 'HordeResolvedIntent', 'HordeWorldModelClient',
                'HordeWorldSceneDraft', 'HordeWorldTurnBinding',
                'HordeContextualObjectResolution'].filter(name => !globalThis[name]);
            if (missingModules.length) throw Object.assign(new Error(
                `Required World modules were not loaded: ${missingModules.join(', ')}. Restart the local HordeStudio server and reload this page before retrying.`),
                { code: 'WORLD_MODULES_MISSING' });
            // Normalize legacy or partial rule profiles once before the
            // transactional copy. Otherwise filling defaults in the copy
            // looks like an unauthorized rule edit at commit time.
            (0, __hordeExtractPorts_____.normalizeWorldGameRules)(world);
            world = (0, __hordeExtractPorts_____.safeJsonClone)(world);
            if (mixedTravel) world.kernel = { ...savedKernel, sceneDraftProtocol:'scene_draft_v3' };
            sess = (0, __hordeExtractPorts_____.safeJsonClone)(sess);
        }
        __hordeExtractPorts_____.worldTurnPersistenceFence = {
            worldId: world.id,
            worldManifest: (0, __hordeExtractPorts_____.worldPersistenceManifest)(world),
            instance: (0, __hordeExtractPorts_____.safeJsonClone)((0, __hordeExtractPorts_____.state).worldInstances[world.id]),
            committing: false
        };
        (0, __hordeExtractPorts_____.normalizeLivingWorldState)(world, sess);
        if (sess.pendingChecks?.length && !isReroll && command !== 'init') {
            (0, __hordeExtractPorts_____.showToast)('Resolve the pending check before taking another action.', 'info');
            return;
        }
        if (!isReroll) (0, __hordeExtractPorts_____.bumpWorldEpoch)(sess);
        const effectiveKernel = (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world);
        const effectiveRules = (0, __hordeExtractPorts_____.normalizeWorldGameRules)(world);
        turnCallAudit = {
            main: 0,
            providerFallback: 0,
            receiptRepair: 0,
            narrativeFollowUp: 0,
            narrativeRescue: 0,
            chronicleClassifier: 0,
            turnPathConfig: {
                savedResolveFirst: savedKernel.resolveFirst ?? null,
                resolveFirst: effectiveKernel.resolveFirst,
                sceneDraftProtocol: effectiveKernel.sceneDraftProtocol,
                sceneDrafts: effectiveKernel.sceneDrafts,
                serverBindings: effectiveKernel.serverBindings,
                linked: linkedWorldTurn,
                inventory: effectiveRules.modules.inventory,
                dynamicDiscovery: effectiveRules.dynamicObjectDiscovery?.enabled === true
            },
            metrics: { loreCharacters: 0, mainPromptCharacters: 0, repairPromptCharacters: 0,
                firstTokenMs: null, firstContentMs: null, localValidationMs: 0,
                generationMs: 0, outputCharacters: 0,
                estimatedInputTokens: 0, tokenEstimateMethod: 'characters / 3.2', earlyAbortReason: null }
        };
        // A failed reroll must restore the currently selected take's live
        // state, not the old turn's pre-action snapshot.
        failureRestoreSnapshot = (0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess);
        const turnRuleModules = (0, __hordeExtractPorts_____.normalizeWorldGameRules)(world).modules;
        const playerState = (0, __hordeExtractPorts_____.normalizePlayerRulesState)(world, sess);
        if (playerState?.status === 'dead' && !isReroll) {
            (0, __hordeExtractPorts_____.showToast)('Game Over — reroll the fatal turn or begin a new timeline.', 'error');
            return;
        }

        // Authored intro: play it verbatim as the opening narration (no API call)
        const authoredOpening = String(sess.pendingOriginIntro || world.intro || '').trim();
        if (command === "init" && authoredOpening && sess.history.length === 0) {
            (0, __hordeExtractPorts_____.normalizeLivingWorldState)(world, sess);
            // An authored opening is trusted world data, not uncertain model
            // prose. Make explicitly present named NPCs canonical before the
            // no-op receipt snapshots the first scene.
            (0, __hordeExtractPorts_____.applyNarratedPresence)(world, sess, authoredOpening);
            const introCommit = (0, __hordeExtractPorts_____.commitEngineWorldNoOp)(world, sess, 'engine_intro', 'Authored world introduction.');
            const introSnapshot = (0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess);
            const introMsg = (0, __hordeExtractPorts_____.addWorldMessage)('dm', authoredOpening, {
                debugTurnId: introCommit.audit?.receipt_id || null,
                debugAttemptId: turnBindingNonce,
                location: sess.playerLocation,
                turnSnapshot: introSnapshot,
                stateSource: 'engine_intro',
                worldAudit: {
                    turn: introCommit.audit.turn,
                    accepted: introCommit.audit.accepted,
                    informational: introCommit.audit.informational,
                    rejected: introCommit.audit.rejected.length,
                    version: introCommit.audit.world_state_version,
                    castChecksum: introCommit.audit.cast_checksum_match
                },
                deferPersist: true
            }, sess, world);
            introMsg.versionSnapshots = [(0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess)];
            delete introMsg.postSnapshot;
            delete sess.pendingOriginIntro;
            await persistResolvedTurn();
            (0, __hordeExtractPorts_____.renderWorldPlayState)();
            return;
        }

        let userInput = '';
        let arrivalContext = '';
        let spokenTo = null;
        // V2 has no preflight. Resolve the public addressee before recording
        // witnesses or advancing the schedule, including on a reroll.
        const conversationBeforeTick = previous => {
            if (linkedWorldTurn || command || !effectiveKernel.enabled || !effectiveKernel.sceneDrafts
                || effectiveKernel.sceneDraftProtocol !== 'scene_draft_v2' || committedMovement
                || committedDoor || committedOutfit || structuredExit || doorAttempt?.matched
                || effectiveRules.universalChecks?.enabled || !/["“]|^(?:I )?ask /iu.test(userInput)) return null;
            const cast = HordeWorldPlayerView.scene(world, sess).people.map(person =>
                ({ ...person, visible: true, nameKnown: !!person.knownName }));
            return HordeWorldNarration.addressedQuestion(userInput, cast,
                previous?.location === sess.playerLocation ? previous.speechAttributions : []);
        };
    console.log(`Horde Engine: Starting Turn — Command: ${command || 'None'}, Reroll: ${isReroll}`);

    if (isReroll) {
        if (sess.history.length === 0) return (0, __hordeExtractPorts_____.showToast)('No history to reroll', 'info');
        const lastMsg = sess.history[sess.history.length - 1];
        if (lastMsg.role !== 'dm') return (0, __hordeExtractPorts_____.showToast)('Can only reroll DM responses', 'info');
        if (!lastMsg.turnSnapshot) return (0, __hordeExtractPorts_____.showToast)('This older response predates safe rerolls. Continue once, then reroll the new response.', 'info');
        const lastUser = [...sess.history].reverse().find(m => m.role === 'user');
        const priorInput = lastUser?.text || 'Continue the adventure.';
        const resolvedIntentReceipt = linkedWorldTurn
            && (lastMsg.actionOutcomes || []).map(item => item.intent)
                .find(intent => intent?.protocol === 'resolved_intent_v1');
        const latestResolvedReceipt = canonicalSess.worldTurnReceipts?.at(-1)?.receipt;
        if (resolvedIntentReceipt && latestResolvedReceipt && lastMsg.turnSnapshot?.session) {
            const beforeSession = lastMsg.turnSnapshot.session;
            const receiptActions = (latestResolvedReceipt.action_results || []).map((result, index) => ({
                action_id: result.action_id,
                request: resolvedIntentReceipt.steps[index]?.source_quote || ''
            }));
            const rerollCompiled = { linkedPlan: { actions: receiptActions },
                speech: (latestResolvedReceipt.speech_attributions || []).map(item => ({
                    speaker: item.speaker, quote: item.statement, action_id: item.action_id })) };
            const rerollLinked = { outcomes: new Map((latestResolvedReceipt.action_results || [])
                .map(item => [item.action_id, item.outcome])),
                events: latestResolvedReceipt.events || [],
                confirmedEffects: latestResolvedReceipt.confirmed_effects || [],
                narrative: String(latestResolvedReceipt.summary || '') };
            userInput = priorInput;
            submittedInput = priorInput;
            showPendingTurn();
            const response = ['committed_contextual_state',
                'semantic_contextual_observation', 'counted_inventory_state'].includes(
                    lastMsg.callAudit?.resolvedIntentObservation)
                ? rerollLinked.narrative
                    : await narrateResolvedIntent(resolvedIntentReceipt,
                        rerollCompiled, rerollLinked, priorInput, beforeSession,
                        canonicalSess, rerollLinked.narrative);
            const working = HordeWorkingState.createWorkingState(canonicalWorld, canonicalSess);
            try {
                working.applyDetached((candidateWorld, candidateSession) => {
                    const message = candidateSession.history.at(-1);
                    if (message?.role !== 'dm' || message.id !== lastMsg.id)
                        throw new Error('stale_resolved_intent_reroll');
                    message.text = response;
                    message.isReroll = true;
                    message.callAudit = { ...turnCallAudit, calls: turnCallDetails.slice() };
                    message.debugAttemptId = turnBindingNonce;
                    message.debugRetryOfAttemptId = previousFailedAttemptId();
                    message.debugIntent = resolvedIntentReceipt || message.debugIntent || null;
                    message.turnDurationMs = Date.now() - worldTurnStartedAt;
                });
                await (0, __hordeExtractPorts_____.persistPreparedWorldTurn)(canonicalWorld, canonicalSess, working);
                linkedTurnFinalized = true;
            } catch (error) {
                working.rollback();
                throw error;
            }
            (0, __hordeExtractPorts_____.recordWorldDebugTurn)(canonicalWorld, canonicalSess, {
                input: priorInput, provider: turnProvider,
                model: String(turnCallDetails[0]?.model || ''),
                processingPath: 'resolved_intent_narration_reroll',
                intent: resolvedIntentReceipt, executionStatus: 'unchanged',
                commitStatus: 'committed', worldVersion: canonicalSess.worldStateVersion,
                turnId: latestResolvedReceipt.turn_id,
                calls: turnCallDetails, durationMs: Date.now() - worldTurnStartedAt
            });
            (0, __hordeExtractPorts_____.renderWorldPlayState)();
            return;
        }
        if (linkedWorldTurn && ['engine_preflight', 'engine_preflight_linked'].includes(lastMsg.stateSource)
            && lastMsg.turnSnapshot.session && lastUser) {
            const before = lastMsg.turnSnapshot.session;
            const priorStatus = lastMsg.actionOutcomes?.[0]?.status;
            const status = lastMsg.stateSource === 'engine_preflight_linked'
                ? 'succeeded' : priorStatus;
            const targetId = status === 'succeeded' ? sess.playerLocation
                : lastMsg.actionOutcomes?.[0]?.intent?.targetId;
            const target = (0, __hordeExtractPorts_____.getLocationRef)((0, __hordeExtractPorts_____.worldForSession)(canonicalWorld, canonicalSess), targetId);
            if (target && ['succeeded', 'blocked', 'already_satisfied'].includes(status)) {
                userInput = priorInput;
                submittedInput = priorInput;
                turnSnapshot = lastMsg.turnSnapshot;
                showPendingTurn();
                const savedIntent = lastMsg.actionOutcomes?.[0]?.intent;
                const preflight = { status, intent: { kind: 'move', targetId,
                    ...(savedIntent?.speech ? { speech: savedIntent.speech } : {}) },
                    reason: lastMsg.actionOutcomes?.[0]?.reason || 'previously_confirmed_move' };
                const fallback = (0, __hordeExtractPorts_____.worldMovementFallback)(status, target.name, canonicalWorld)
                    + (savedIntent?.speech?.quote
                        ? `\n\n${(0, __hordeExtractPorts_____.worldSpeechFallback)(savedIntent.speech.quote, canonicalWorld)}` : '');
                const response = await narrateConfirmedMovement(preflight, priorInput,
                    fallback, canonicalSess, before);
                const working = HordeWorkingState.createWorkingState(canonicalWorld, canonicalSess);
                try {
                    working.applyDetached((candidateWorld, candidateSession) => {
                        const message = candidateSession.history.at(-1);
                        if (message?.role !== 'dm' || message.id !== lastMsg.id)
                            throw new Error('stale_reroll_message');
                        message.text = response;
                        message.isReroll = true;
                        message.callAudit = { ...turnCallAudit, calls: turnCallDetails.slice() };
                        message.debugAttemptId = turnBindingNonce;
                        message.debugRetryOfAttemptId = previousFailedAttemptId();
                        message.debugIntent = preflight.intent;
                        message.turnDurationMs = Date.now() - worldTurnStartedAt;
                    });
                    await (0, __hordeExtractPorts_____.persistPreparedWorldTurn)(canonicalWorld, canonicalSess, working);
                    linkedTurnFinalized = true;
                } catch (error) {
                    working.rollback();
                    throw error;
                }
                (0, __hordeExtractPorts_____.recordWorldDebugTurn)(canonicalWorld, canonicalSess, {
                    input: priorInput, provider: turnProvider, model: canonicalWorld.model || '',
                    processingPath: 'deterministic_narration_reroll',
                    intent: preflight.intent, canonicalTarget: targetId,
                    preflightResult: status, executionStatus: status,
                    commitStatus: 'committed', worldVersion: canonicalSess.worldStateVersion,
                    calls: turnCallDetails, durationMs: Date.now() - worldTurnStartedAt
                });
                (0, __hordeExtractPorts_____.renderWorldPlayState)();
                return;
            }
        }
        restoredRerollSnapshot = !!lastMsg.turnSnapshot;
        turnSnapshot = lastMsg.turnSnapshot || (0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess);
        (0, __hordeExtractPorts_____.restoreWorldTurnState)(world, sess, turnSnapshot);
        historyStartLength = sess.history.length;
        
        // Restore command context if present
        if (lastMsg.command) command = lastMsg.command;

        // Find last user input to "replay" it for context logic
        userInput = priorInput;
        submittedInput = userInput;
        showPendingTurn();
    } else {
        userInput = structuredExit
            ? `I go to ${(0, __hordeExtractPorts_____.getLocationRef)((0, __hordeExtractPorts_____.worldForSession)(canonicalWorld, canonicalSess),
                structuredExit.toId)?.name || structuredExit.toId}.`
            : command || document.getElementById('world-user-input').value.trim();
        if (command !== "init" && !userInput) return;
        submittedInput = userInput;

        turnSnapshot = (0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess);
        historyStartLength = sess.history.length;
        if (!command && !structuredExit) document.getElementById('world-user-input').value = '';
        showPendingTurn(!['init', 'look', 'continue'].includes(command) ? userInput : '');
        if (linkedWorldTurn && !isReroll && !command && !controller.signal.aborted
            && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(canonicalWorld).resolveFirst) {
            let preflight;
            if (structuredExit) preflight = (0, __hordeExtractPorts_____.resolveWorldStructuredExitIntentP0)(
                canonicalWorld, canonicalSess, structuredExit);
            else {
                const interpreted = await interpretWorldAction(userInput);
                if (interpreted) {
                    // The compact adapter certifies the player's speech but has
                    // no NPC reaction in its receipt. Resolve addressed dialogue
                    // through the linked scene contract, including greetings and
                    // ordinary questions, so a missing reply cannot be hidden by
                    // a later prose-only narration call.
                    const addressedNpcIds = new Set(interpreted.intent.steps
                        .filter(step => ['speech', 'question'].includes(step.kind))
                        .flatMap(step => [...(step.target_ids || []), step.recipient_id]
                            .filter(Boolean)));
                    const presentNpcIds = new Set((0, __hordeExtractPorts_____.sessionNpcs)(canonicalWorld, canonicalSess)
                        .filter(npc => canonicalSess.entityStates?.[npc.id]?.location
                            === canonicalSess.playerLocation).map(npc => npc.id));
                    const npcActionRequest = interpreted.intent.steps.some(step =>
                        ['speech', 'question'].includes(step.kind)
                        && step.social_purpose === 'action_request'
                        && [...(step.target_ids || []), step.recipient_id]
                            .some(id => presentNpcIds.has(id)));
                    const forcedMovement = (0, __hordeExtractPorts_____.worldPhysicalTransportCandidates)(
                        canonicalWorld, canonicalSess, userInput).length > 0
                        && interpreted.intent.steps.some(step => step.kind === 'travel');
                    const npcDialogue = !interpreted.safeFallback
                        && (forcedMovement || (addressedNpcIds.size > 0
                        && ((0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(canonicalWorld).serverBindings
                            ? npcActionRequest || !interpreted.intent.steps.some(step =>
                                ['travel', 'transfer', 'interaction'].includes(step.kind))
                            : npcActionRequest && interpreted.intent.steps.some(step =>
                                ['travel', 'transfer', 'interaction'].includes(step.kind)))));
                    // A failed intent interpretation has no authority to hand
                    // a physical request back to a free-form Scene Draft.
                    resolvedIntentDraft = npcDialogue ? null : interpreted.draft;
                    npcDialogueCompiledDraft = npcDialogue && !forcedMovement
                        ? interpreted.draft : null;
                    forcedTravelCompiledDraft = forcedMovement ? interpreted.draft : null;
                    resolvedIntentTravelTargets = interpreted.travelTargets;
                    resolvedIntentSafeFallback = interpreted.safeFallback === true;
                    if (interpreted.failure) turnCallAudit.resolvedIntentFallback = interpreted.failure;
                    turnPreflight = { path: forcedMovement ? 'forced_movement_scene_draft'
                        : npcDialogue ? 'npc_dialogue_scene_draft' : 'resolved_intent',
                        intent: interpreted.intent,
                        reason: forcedMovement ? 'physical_transport_requires_resistance_and_feasibility_outcome'
                            : npcDialogue ? 'npc_response_requires_linked_reaction'
                            : interpreted.safeFallback ? 'intent_interpretation_failed_closed'
                                : 'compact_interpretation_compiled_to_typed_engine_actions' };
                    preflight = turnPreflight;
                } else {
                    const fallback = (0, __hordeExtractPorts_____.buildWorldResolvedIntentFailureDraft)(userInput,
                        canonicalWorld, !!(linkedWorldTurn
                            && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(canonicalWorld).serverBindings));
                    resolvedIntentDraft = fallback.draft;
                    resolvedIntentSafeFallback = true;
                    turnPreflight = { path: 'resolved_intent',
                        reason: 'resolved_intent_unavailable_fail_closed' };
                    preflight = turnPreflight;
                }
            }
            if (structuredExit) turnPreflight = preflight;
            if (preflight.path === 'deterministic') {
                const fallback = (0, __hordeExtractPorts_____.worldMovementFallback)(preflight.status,
                    preflight.targetName, canonicalWorld);
                const response = await narrateConfirmedMovement(preflight, userInput, fallback);
                const working = HordeWorkingState.createWorkingState(canonicalWorld, canonicalSess);
                let audit;
                try {
                    working.applyDetached((candidateWorld, candidateSession) => {
                        (0, __hordeExtractPorts_____.bumpWorldEpoch)(candidateSession);
                        (0, __hordeExtractPorts_____.addWorldMessage)('user', userInput, {
                            location: candidateSession.playerLocation,
                            deferPersist: true, deferEmbedding: true
                        }, candidateSession, candidateWorld);
                        const result = (0, __hordeExtractPorts_____.commitEngineWorldNoOp)(candidateWorld, candidateSession,
                            'engine_preflight', preflight.status === 'blocked'
                                ? 'The requested route is not accessible.'
                                : 'The player is already at the requested location.');
                        if (result.audit?.rejected?.length)
                            throw new Error(result.audit.rejected[0].reason || 'preflight_receipt_rejected');
                        audit = result.audit;
                        (0, __hordeExtractPorts_____.addWorldMessage)('dm', response, {
                            debugTurnId: audit?.receipt_id || null,
                            debugAttemptId: turnBindingNonce,
                            debugIntent: preflight.intent,
                            location: candidateSession.playerLocation, turnSnapshot,
                            worldAudit: audit, stateSource: 'engine_preflight',
                            actionOutcomes: [(0, __hordeExtractPorts_____.worldActionOutcome)(preflight.status, {
                                intent: preflight.intent, reason: preflight.reason, effects: [] })],
                            callAudit: { ...turnCallAudit, calls: turnCallDetails.slice() },
                            turnDurationMs: Date.now() - worldTurnStartedAt,
                            deferPersist: true, deferEmbedding: true
                        }, candidateSession, candidateWorld);
                        candidateSession.turnCount = Math.max(1, Number(candidateSession.turnCount) || 1) + 1;
                    });
                    await (0, __hordeExtractPorts_____.persistPreparedWorldTurn)(canonicalWorld, canonicalSess, working);
                    linkedTurnFinalized = true;
                } catch (error) {
                    working.rollback();
                    throw error;
                }
                (0, __hordeExtractPorts_____.recordWorldDebugTurn)(canonicalWorld, canonicalSess, {
                    input: userInput, provider: turnProvider, model: '',
                    processingPath: 'deterministic', intent: preflight.intent,
                    canonicalTarget: preflight.intent.targetId, preflightResult: preflight.status,
                    ruleReason: preflight.reason, executionStatus: preflight.status,
                    commitStatus: 'committed', worldVersion: canonicalSess.worldStateVersion,
                    calls: turnCallDetails, validation: audit,
                    durationMs: Date.now() - worldTurnStartedAt
                });
                (0, __hordeExtractPorts_____.renderWorldPlayState)();
                return;
            }
        }

        // ⏩ Continue: silent directive — no user bubble, no movement detection
        if (command === "continue") {
            userInput = "Continue the scene naturally from exactly where the narration left off. Do not repeat or summarize previous text.";
        }

        if (command !== "init" && command !== "look" && command !== "continue") {
            if (!linkedWorldTurn) labsWorldFrame = await (0, __hordeExtractPorts_____.requestWorldMicroFrame)(world, sess, userInput);
            const movementOrigin = sess.playerLocation;
            const requestedCompanionIds = linkedWorldTurn ? []
                : (0, __hordeExtractPorts_____.requestedWorldTravelCompanionIds)((0, __hordeExtractPorts_____.worldForSession)(world, sess), sess, userInput);
            const originWitnesses = (0, __hordeExtractPorts_____.sessionNpcs)(world, sess)
                .filter(npc => sess.entityStates?.[npc.id]?.location === movementOrigin && (0, __hordeExtractPorts_____.isNpcActive)(sess.entityStates[npc.id]))
                .map(npc => npc.id);
            arrivalContext = linkedWorldTurn ? ''
                : (0, __hordeExtractPorts_____.applyUserDirectedMovement)(world, sess, userInput, labsWorldFrame?.candidate);
            if (sess.playerLocation !== movementOrigin) {
                committedMovement = {
                    originId: movementOrigin,
                    destinationId: sess.playerLocation,
                    companionIds: requestedCompanionIds,
                    relockLastDoor: (0, __hordeExtractPorts_____.userRequestsWorldDoorRelock)(userInput)
                };
            } else if (!linkedWorldTurn) {
                const doorResult = (0, __hordeExtractPorts_____.applyPlayerKeyDoorAction)(world, sess, userInput);
                doorAttempt = doorResult;
                if (doorResult?.committed) committedDoor = doorResult;
                arrivalContext += (0, __hordeExtractPorts_____.worldDoorOpeningContext)(doorResult);
            }
            const outfitResult = linkedWorldTurn || mixedTravel ? null : (0, __hordeExtractPorts_____.applyPlayerOutfitIntent)(sess, userInput)
                || (labsWorldFrame?.candidate?.intent === 'outfit'
                    && labsWorldFrame.candidate.phase === 'completed'
                    && Number(labsWorldFrame.candidate.confidence) >= 0.72
                    ? (0, __hordeExtractPorts_____.applyPlayerOutfitIntent)(sess, labsWorldFrame.candidate.evidence) : null);
            if (outfitResult) committedOutfit = outfitResult;
            spokenTo = conversationBeforeTick(sess.history.at(-1));
            const listeners = HordeWorldNarration.listeners(originWitnesses, spokenTo, turnPreflight?.intent);
            const playerMessage = (0, __hordeExtractPorts_____.addWorldMessage)('user', userInput, {
                location: movementOrigin,
                witnesses: listeners,
                arrivalLocation: sess.playerLocation !== movementOrigin ? sess.playerLocation : undefined,
                deferPersist: true, deferEmbedding: linkedWorldTurn
            }, sess, world);
            if (pendingTurnUI) pendingTurnUI.userMessageId = playerMessage.id;
            // sess.turnCount increment moved to success block to prevent time-skip on failure
        }
    }

    if (isReroll && command !== "init" && command !== "look" && command !== "continue") {
        if (!linkedWorldTurn) labsWorldFrame = await (0, __hordeExtractPorts_____.requestWorldMicroFrame)(world, sess, userInput);
        const movementOrigin = sess.playerLocation;
        const requestedCompanionIds = linkedWorldTurn ? []
            : (0, __hordeExtractPorts_____.requestedWorldTravelCompanionIds)((0, __hordeExtractPorts_____.worldForSession)(world, sess), sess, userInput);
        arrivalContext = linkedWorldTurn ? ''
            : (0, __hordeExtractPorts_____.applyUserDirectedMovement)(world, sess, userInput, labsWorldFrame?.candidate);
        if (sess.playerLocation !== movementOrigin) {
            committedMovement = {
                originId: movementOrigin,
                destinationId: sess.playerLocation,
                companionIds: requestedCompanionIds,
                relockLastDoor: (0, __hordeExtractPorts_____.userRequestsWorldDoorRelock)(userInput)
            };
        } else if (!linkedWorldTurn) {
            const doorResult = (0, __hordeExtractPorts_____.applyPlayerKeyDoorAction)(world, sess, userInput);
            doorAttempt = doorResult;
            if (doorResult?.committed) committedDoor = doorResult;
            arrivalContext += (0, __hordeExtractPorts_____.worldDoorOpeningContext)(doorResult);
        }
        if (!linkedWorldTurn && !mixedTravel) (0, __hordeExtractPorts_____.applyPlayerOutfitIntent)(sess, userInput)
            || (labsWorldFrame?.candidate?.intent === 'outfit'
                && labsWorldFrame.candidate.phase === 'completed'
                && Number(labsWorldFrame.candidate.confidence) >= 0.72
                ? (0, __hordeExtractPorts_____.applyPlayerOutfitIntent)(sess, labsWorldFrame.candidate.evidence) : null);
    }

    // Plan the ordinary turn step on the detached snapshot before prompting.
    // Model, schedules and deadline validation then share the same clock.
    if (linkedWorldTurn && !resolvedIntentSafeFallback
        && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).serverBindings) {
        sess.turnCount = Math.max(1, Number(sess.turnCount) || 1) + 1;
        (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess);
        serverBoundTimeAdvanced = true;
    }
    // Freeze scheduled presence before any simulation work or prompt building.
    // Gossip, event witnesses, the DM, and the HUD must all see the same cast.
    // Schedule transitions queue engine events here, so the prose that follows
    // can narrate them in this turn rather than one turn late.
    const addressedNpcIds = new Set((turnPreflight?.intent?.steps || [])
        .filter(step => ['speech', 'question'].includes(step.kind))
        .flatMap(step => [...(step.target_ids || []), step.recipient_id].filter(Boolean)));
    if (isReroll) spokenTo = conversationBeforeTick(sess.history.at(-3));
    if (spokenTo) addressedNpcIds.add(spokenTo.person.id);
    const turnNpcPriority = { deferNpcDepartureIds: addressedNpcIds,
        travelling: !!turnSnapshot?.session && turnSnapshot.session.playerLocation !== sess.playerLocation,
        fromMinute: turnSnapshot?.session?.worldClock?.absoluteMinutes };
    if (command !== 'init' && !resolvedIntentSafeFallback)
        (0, __hordeExtractPorts_____.syncNPCSchedules)(world, sess, turnNpcPriority);

    // A turn-based living world advances exactly once per genuine player turn.
    // turnSnapshot was captured before this point, so rerolls restore and replay
    // the same deterministic tick instead of double-advancing the simulation.
    const preSimulationMinute = sess.worldClock?.absoluteMinutes ?? null;
    if (command !== "init" && command !== "look" && command !== "continue"
        && !resolvedIntentSafeFallback) {
        if (turnRuleModules.livingWorld) (0, __hordeExtractPorts_____.updatePlaystyleProfile)(sess, userInput);
        (0, __hordeExtractPorts_____.runLivingWorldTick)(world, sess, turnNpcPriority);
    }
    turnCallAudit.clockPhases = { preSimulationMinute,
        postSimulationMinute: sess.worldClock?.absoluteMinutes ?? null,
        lastNpcSimulationMinute: sess.lastNpcSimulationMinute ?? null };

    const currentLocId = sess.playerLocation;
    (0, __hordeExtractPorts_____.evaluateQuestProgress)(world, sess);

    // --- The Engine Logic ---
    // Robust Lookup: Support both ID and Name for legacy compatibility
        const visibleWorld = (0, __hordeExtractPorts_____.worldForSession)(world, sess);
        const visibleLocations = visibleWorld.locations;
        const loc = visibleLocations.find(l => l.id === sess.playerLocation) || visibleLocations.find(l => l.name === sess.playerLocation);
        const allPresentNPCs = (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(ent =>
            sess.entityStates[ent.id]?.location === sess.playerLocation && (0, __hordeExtractPorts_____.isNpcActive)(sess.entityStates[ent.id]));
        const presentNPCs = (0, __hordeExtractPorts_____.selectForegroundNpcs)(world, sess, allPresentNPCs, userInput, 16);
        const playerView = globalThis.HordeWorldPlayerView;
        const perceivedScene = playerView?.scene(visibleWorld, sess);
        // One compact, Micro-capable preflight replaces the old automatic
        // Small-only Event Lens. Rich continuity auditing remains available to
        // stronger local models without spamming Tiny Brain diagnostics.
        const labsWorldLens = labsWorldFrame;

        // KNOWLEDGE GRAPH: stamp the just-submitted player message with who
        // witnessed it. Every message's witness list is the ground truth for
        // "who knows what" — computed free, no AI involved.
        {
            const lastHistMsg = sess.history[sess.history.length - 1];
            if (lastHistMsg && lastHistMsg.role === 'user' && !lastHistMsg.witnesses) {
                lastHistMsg.witnesses = presentNPCs.map(n => n.id);
            }
        }

        locName = loc ? loc.name : "Unknown Location";
        locDesc = loc ? (loc.playerDescription || loc.description) : "You are lost in the void.";
        if (linkedWorldTurn && loc && sess.sceneItemSeeds) {
            const seeded = !!sess.sceneItemSeeds[loc.id];
            const registeredStock = (visibleWorld.entities || []).filter(item => item.type === 'item'
                && (sess.entityStates?.[item.id]?.location
                    || (!sess.entityStates?.[item.id]
                        && (item.locationId || item.location || item.startLocation))) === loc.id)
                .map(item => ({ name: item.name, quantity: Number(
                    sess.entityStates?.[item.id]?.quantity ?? item.quantity ?? 1), id: item.id,
                    ...((Object.hasOwn(sess.entityStates?.[item.id] || {}, 'containerId')
                        ? sess.entityStates[item.id].containerId : item.properties?.containerId)
                        ? { container_id: Object.hasOwn(sess.entityStates?.[item.id] || {}, 'containerId')
                            ? sess.entityStates[item.id].containerId : item.properties.containerId } : {}),
                    ...((Object.hasOwn(sess.entityStates?.[item.id] || {}, 'anchorId')
                        ? sess.entityStates[item.id].anchorId : item.properties?.anchorId)
                        ? { anchor_id: Object.hasOwn(sess.entityStates?.[item.id] || {}, 'anchorId')
                            ? sess.entityStates[item.id].anchorId : item.properties.anchorId,
                            relation: sess.entityStates?.[item.id]?.spatialRelation || 'on' } : {}),
                    ...(sess.entityStates?.[item.id]?.blockedBy
                        || item.properties?.blockedBy ? { blocked_by:
                            sess.entityStates?.[item.id]?.blockedBy || item.properties?.blockedBy } : {}),
                    ...(item.properties?.reachable === false
                        || sess.entityStates?.[item.id]?.reachable === false
                        ? { reachable: false } : {}) }));
            const authoredStock = seeded ? [] : (Array.isArray(loc.items) ? loc.items : []).map(item => ({
                ...HordeLinkedWorldActions.parseAuthoredSceneItem(item),
                ...(item?.containerId || item?.container_id ? { container_id:
                    item.containerId || item.container_id } : {}),
                ...(item?.blockedBy || item?.blocked_by ? { blocked_by:
                    item.blockedBy || item.blocked_by } : {}),
                ...(item?.reachable === false ? { reachable: false } : {}) }));
            const stock = [...registeredStock, ...authoredStock.filter(item =>
                !registeredStock.some(existing => String(existing.name || '').trim().toLowerCase()
                    === String(item.name || '').trim().toLowerCase()
                    && String(existing.container_id || '') === String(item.container_id || '')
                    && String(existing.blocked_by || '') === String(item.blocked_by || '')))];
            const stockWithAccess = stock.map(item => {
                const stateOf = id => {
                    const entity = (visibleWorld.entities || []).find(entry => entry.id === id);
                    return sess.entityStates?.[id]?.interactableState
                        || entity?.interactable?.initialState || 'unknown';
                };
                return { ...item,
                    ...(item.container_id ? { container_state: stateOf(item.container_id) } : {}),
                    ...(item.blocked_by ? { obstacle_state: stateOf(item.blocked_by) } : {}) };
            });
            locDesc += `\nAuthoritative usable room items: ${JSON.stringify(stockWithAccess.filter(item =>
                item.name && Number.isInteger(item.quantity) && item.quantity > 0))}. `
                + 'Only these structured room items and already registered items may be transferred. '
                + 'Use an exact item name or ID; a failed or unreachable pickup changes nothing. '
                + 'A container or obstacle must be opened, cleared or removed through its authored interactable transition before taking the item. '
                + 'Use item_transfer.container_id when putting an item inside an open container.';
        }
        if (allPresentNPCs.length > presentNPCs.length) {
            locDesc += ` The location is crowded: ${allPresentNPCs.length - presentNPCs.length} additional background people are present. Treat them as a crowd unless one becomes directly relevant; do not invent full profiles for them.`;
        }
        const currentLocationState = sess.locationStates?.[sess.playerLocation];
        if (turnRuleModules.livingWorld && currentLocationState?.conditions?.length) {
            locDesc += ` Current persistent conditions: ${currentLocationState.conditions.map(condition => condition.label).join(', ')}.`;
        }
        const locHidden = loc?.hiddenDescription ? `\n[DM-ONLY DETAILS (Secret facts/Vibes)]: ${loc.hiddenDescription}` : "";
        const observableExits = playerView ? playerView.allowedExits(visibleWorld, sess, loc,
            (0, __hordeExtractPorts_____.resolveWorldExitTarget), perceivedScene.visited).map(option => option.exit) : loc?.exits;
        const locExits = loc ? (observableExits || []).map(ex => {
            if (typeof ex === 'string') return ex;
            const target = (0, __hordeExtractPorts_____.getLocationRef)(visibleWorld, ex.targetLocationId || (0, __hordeExtractPorts_____.getExitTargetName)(ex));
            const label = target ? `${(0, __hordeExtractPorts_____.getExitDirection)(ex) ? `${(0, __hordeExtractPorts_____.getExitDirection)(ex)} ` : ''}to ${target.name}` : ex.text;
            const routeDetails = [(0, __hordeExtractPorts_____.formatWorldTravelMode)(ex.mode), ex.routeName || '', ex.travelTime ? `${ex.travelTime}m` : '', ex.fare ? `fare ${ex.fare.amount} ${ex.fare.resourceId}` : ex.cost ? `fare ${ex.cost}` : ''].filter(Boolean);
            const requirement = (0, __hordeExtractPorts_____.worldExitRequirement)(sess, ex, loc.id, '', visibleWorld);
            return `${label}${routeDetails.length ? ` (${routeDetails.join(' · ')})` : ''}${ex.isOneWay ? ' [One-Way]' : ''}${requirement.unlocked ? ' [Unlocked by a check]' : requirement.requiredItem ? ` [Requires ${requirement.requiredItem}${requirement.ok ? ' — held' : ' — not held'}${requirement.allowCheckUnlock ? '; can unlock with check' : ''}; from ${loc.id} to ${target?.id || '?'}]` : requirement.allowCheckUnlock ? ` [Locked; can unlock with check; from ${loc.id} to ${target?.id || '?'}]` : ''}`;
        }).join(', ') : "None";

    const archiveQuery = [userInput, locName, locDesc,
        ...presentNPCs.map(npc => npc.name),
        ...(sess.quests || []).filter(quest => quest.status === 'active').map(quest => quest.title)
    ].join(' ');
    const recalledLedger = (0, __hordeExtractPorts_____.retrieveWorldLedgerArchive)(sess, archiveQuery);
    const selectedHistorySources = HordeWorldTurnContext.historySources(sess.ledger, recalledLedger);
    // Fill recall after selecting the actual verbatim history window.
    const sceneRecall = '__WORLD_SCENE_RECALL__';
    const ledgerPrompt = ((sess.ledger || selectedHistorySources.archive)
        ? `\n\n[WORLD LEDGER: PERSISTENT HISTORY]\n${sess.ledger || ''}${selectedHistorySources.archive ? `\n\n[RECALLED OLDER CANON — relevant to this scene]\n${selectedHistorySources.archive}` : ''}\nUse this as the source of truth for past events. Older canon not recalled here still exists; do not contradict it.`
        : '') + sceneRecall;
    // Shared authored knowledge: narrator facts and per-actor knowledge stay distinct.
    let relevantLore = '';
    let promptLocationDescription = locDesc;
    if (globalThis.HordeWorldLore) {
        const packet = globalThis.HordeWorldLore.context((0, __hordeExtractPorts_____.worldForSession)(world, sess), { locationId: sess.playerLocation,
            npcIds: presentNPCs.map(n => n.id), query: userInput, session: sess });
        packet.movementOptions = (0, __hordeExtractPorts_____.buildWorldMovementOptions)(world, sess,
            presentNPCs.map(n => n.id), userInput, !linkedWorldTurn);
        (0, __hordeExtractPorts_____.worldLoreContextSnapshots).set(sess.id, packet);
        const promptLore = HordeWorldTurnContext.loreForPrompt(packet, locDesc, loc?.description);
        promptLocationDescription = promptLore.currentDescription;
        relevantLore = '\n[WORLD LORE — authoritative map and movement rules. The CURRENT WORLD STATE Exits line and places[].connections list every authored exit from the current place; these are the physical exits that exist. movementOptions[].allowed_next lists only routes currently permitted for that actor and may be a subset, especially when the player named a destination. Never infer that other exits do not exist or call one route the only exit merely because allowed_next is narrower. Describe a route as blocked, locked or inaccessible only when its connection data says so. Before proposing a place-to-place move, use only allowed_next route IDs, modes and travel times for that actor. An empty allowed_next list means no mapped place transition is allowed now. This does not restrict ordinary movement within the current room/place: narrate such repositioning normally, without a movement event or location ID. NPC options account for place knowledge, faction/person access, durable grants, route direction, door state, carried requirements and current travel blocks. Player options account for authored routes, door state, carried requirements and current travel blocks; only the player’s stated destination may authorize a multi-step route. Do not invent mapped destinations, exits, permissions or teleportation. Connections/access/doors elsewhere in this packet are reference data, not permission to bypass movementOptions. placeIndex is a compact relevant-place index; npcKnowledge lists narrator fact IDs known to each NPC; each NPC PERSPECTIVE lists their known local place IDs.]\n' + JSON.stringify(promptLore.packet);
        if (turnCallAudit?.metrics) turnCallAudit.metrics.loreCharacters = relevantLore.length;
    } else {
        relevantLore = (world.lorebook || []).filter(entry => entry.keyword && entry.text
            && (0, __hordeExtractPorts_____.parseLoreKeywords)(entry.keyword).some(keyword => (0, __hordeExtractPorts_____.loreKeywordMatches)([userInput, locName, locDesc].join(' ').toLowerCase(), keyword)))
            .map(entry => `\n[LORE: ${entry.keyword}] ${entry.text}`).join('');
    }

    const gameRules = (0, __hordeExtractPorts_____.normalizeWorldGameRules)(world);
    const ruleModules = gameRules.modules;

    // Build isolated perspective for present NPCs
    let npcContext = "";
    const referencedAbsentTargets = (0, __hordeExtractPorts_____.findReferencedWorldNpcs)(world, sess, userInput)
        .filter(other => sess.entityStates?.[other.id]?.location !== sess.playerLocation)
        .slice(0, 4);
    const questAbsentTargets = (sess.quests || []).some(quest => quest.status === 'active')
        ? (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(other =>
            sess.entityStates?.[other.id]?.location !== sess.playerLocation
            && (0, __hordeExtractPorts_____.worldAbsentNpcIsSearchFocus)(sess, other)).slice(0, 4) : [];
    const knowledgeProtectedTargets = [...new Map([...referencedAbsentTargets, ...questAbsentTargets]
        .map(other => [other.id, other])).values()].slice(0, 6);
    // When a player asks about an absent person whose actual whereabouts are
    // known only to the DM, do not stream unverified dialogue to the screen.
    // The completed response is checked before it becomes visible/canonical.
    const knowledgeSensitiveStream = knowledgeProtectedTargets.some(target => {
        const location = (0, __hordeExtractPorts_____.getLocationRef)(world, sess.entityStates?.[target.id]?.location);
        return location && presentNPCs.some(speaker =>
            !(0, __hordeExtractPorts_____.worldNpcHasWhereaboutsEvidence)(world, sess, speaker, target, location));
    });
    const dispositionLabel = (score) => {
        if (score < 15) return 'hostile — wants the player gone or hurt';
        if (score < 35) return 'wary/distrustful';
        if (score < 50) return 'cool but civil';
        if (score < 65) return 'neutral';
        if (score < 80) return 'friendly';
        if (score < 92) return 'warm — genuinely cares';
        return 'devoted — deep loyalty or love';
    };
    presentNPCs.forEach(npc => {
        const entState = sess.entityStates[npc.id] || {};
        const obs = (0, __hordeExtractPorts_____.getObservationWindow)(npc.id);
        const description = npc.description ? `\nPHYSICAL DESCRIPTION: ${npc.description}` : "";
        const depth = (0, __hordeExtractPorts_____.WORLD_DIRECTORY_DEPTHS).includes(npc.simulationDepth)
            ? npc.simulationDepth : (npc.isMajor ? 'core' : 'background');
        const visiblePerson = perceivedScene?.people.find(person => person.id === npc.id);
        const publicVoice = visiblePerson ? '\nPUBLIC REFERENCE: ' + visiblePerson.name
            + (visiblePerson.knownName ? '' : ' (stranger, keep the name private until introduced)')
            + '\nDELIVERY: ' + HordeWorldNarration.voice(world, npc) : '';
        const personaStr = npc.persona ? `\nPERSONALITY & VOICE: ${npc.persona}` : "";
        // Current physical state is independent of schedule simulation. Keep
        // explicit empty conditions distinct from missing legacy state, and
        // do not truncate away a later clause that supersedes an old pose.
        const activity = `\nCURRENT RECORDED STATE (overrides historical descriptions): ${JSON.stringify({
            activity: entState.activityPrivate === true || entState.activityVisible === false ? null : entState.currentActivity ?? entState.activity ?? null,
            outfit: entState.outfit ?? null,
            conditions: Array.isArray(entState.conditions) ? entState.conditions : null
        })}\nThese are current values, not memories. An empty conditions list means no recorded conditions; null means unknown, not proof of absence. Older scenes describe earlier states: do not restore superseded clothing, equipment, poses or conditions merely because an old memory mentions them. New lasting changes still require events.`;
        const dispo = entState.disposition !== undefined ? entState.disposition : 50;
        const dispoStr = ruleModules.relationships
            ? `\nDISPOSITION TOWARD PLAYER: ${dispo}/100 (${dispositionLabel(dispo)}) — let this color their tone, openness, and willingness to help.`
            : '';
        const priorRelationship = entState.relationshipToPlayer
            ? `\nESTABLISHED RELATIONSHIP TO PLAYER: ${entState.relationshipToPlayer}. This predates the opening scene; never introduce them as strangers.`
            : '';
        const goalStep = entState.goalSteps?.[entState.goalStepIndex || 0];
        const goalStr = ruleModules.livingWorld && entState.goal
            ? `\nCURRENT GOAL: ${entState.goal}${entState.goalMotivation ? ` (why: ${entState.goalMotivation})` : ''}. Status: ${entState.goalStatus || 'active'}, progress ${entState.goalProgress || 0}%${goalStep ? `, current step: ${goalStep}` : ''}${entState.goalDeadlineTurn ? `, deadline turn ${entState.goalDeadlineTurn}` : ''}. They actively pursue it through dialogue and action.`
            : '';

        // KNOWLEDGE BOUNDARY: recent events this NPC provably did NOT witness
        // (built from per-message witness stamps — the mechanical knowledge graph)
        const unwitnessedCount = sess.history.slice(-14)
            .filter(m => Array.isArray(m.witnesses) && !m.witnesses.includes(npc.id) && (m.role === 'dm' || m.role === 'user'))
            .slice(-5).length;
        const wasAsleep = /sleep|slumber|nap|in bed/i.test(entState.currentActivity || '');
        let boundaryStr = '';
        if (unwitnessedCount || wasAsleep) {
            boundaryStr = `\nKNOWLEDGE BOUNDARY — ${npc.name} missed ${unwitnessedCount} recent scene(s)${wasAsleep ? ' and was asleep during part of the story' : ''}. Do not transfer unseen events or unknown place names into this NPC's knowledge. They learn only by a visit or a verified telling.`;
        }

        const selectedObservations = (0, __hordeExtractPorts_____.selectWorldNpcKnowledge)(obs.filter(o =>
            o.allowedToShare !== false && o.allowed_to_share !== false
            && String(o.text || '').trim() !== String(submittedInput || userInput).trim()),
        [userInput, entState.goal, goalStep].filter(Boolean).join(' '));
        const groundedKnowledge = selectedObservations.map(o => {
            const source = o.sourceType || o.source || 'unknown';
            const certainty = Math.round(livingClamp(o.confidence == null ? 0.5 : o.confidence, 0, 1) * 100);
            const qualifier = o.contradicted ? 'CONTRADICTED' : `${source}, ${certainty}% confidence`;
            return `${o.text} [${qualifier}]`;
            });
        (0, __hordeExtractPorts_____.worldDebugActivity)(world, sess, 'npc_context_selected', {
            npcId: npc.id, observationIds: selectedObservations.map(item => item.id || null),
            observationCount: obs.length, goal: entState.goal || npc.goal || null,
            goalStatus: entState.goalStatus || null, locationId: sess.playerLocation
        });
        const discussedAbsentees = knowledgeProtectedTargets.filter(other => other.id !== npc.id);
        const absentKnowledge = discussedAbsentees.length
            ? `\nAbsent people relevant to this scene: ${discussedAbsentees.map(other => other.name).join(', ')}. Their actual location, captivity, survival and private actions in the DM's world data are NOT ${npc.name}'s knowledge. A clue about a direction or a key is not evidence of a particular room or fate. Speak from this NPC's own authored knowledge, witnessed scene, and what the player actually says; distinguish a guess from a fact.`
            : '';
        const knownPlaceIds = (0, __hordeExtractPorts_____.worldLoreContextSnapshots).get(sess.id)?.npcPlaces?.[npc.id] || [];
        let perspective = `\n[NPC PERSPECTIVE: ${npc.name}] [SIMULATION: ${depth.toUpperCase()}]${description}${personaStr}${publicVoice}${activity}${dispoStr}${priorRelationship}${goalStr}${boundaryStr}\nKnown local place IDs: ${knownPlaceIds.join(', ') || 'none'}; do not speak of other mapped places as known.\nGrounded knowledge already acquired by this NPC: ${groundedKnowledge.join(' | ') || 'No persistent facts yet.'}${absentKnowledge}\nDo not react to established witnessed knowledge as a first discovery. Never upgrade hearsay, suspicion or belief into witnessed fact without new evidence.\n`;
        if (globalThis.HordeWorldLore) globalThis.HordeWorldLore.withIndex(visibleWorld, () => {
            for (const place of visibleWorld.locations || []) {
                if (globalThis.HordeWorldLore.placeAwareness(visibleWorld, npc.id, place.id, sess).known) continue;
                for (const label of [place.name, place.id].filter(value => String(value || '').length >= 5)) {
                    const escaped = String(label).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    perspective = perspective.replace(new RegExp(escaped, 'gi'), '[unfamiliar place]');
                }
            }
        });
        npcContext += perspective;
    });

    // Absence manifest: every named NPC that is NOT in this scene (capped to keep tokens sane)
    const visibleNpcs = (0, __hordeExtractPorts_____.sessionNpcs)(world, sess);
    const relevantAbsentIds = new Set((0, __hordeExtractPorts_____.findReferencedWorldNpcs)(world, sess, archiveQuery).map(npc => npc.id));
    const absentNpcManifest = visibleNpcs
        .filter(e => !presentNPCs.includes(e) && (0, __hordeExtractPorts_____.isNpcActive)(sess.entityStates[e.id])
            && relevantAbsentIds.has(e.id))
        .slice(0, 20)
        .map(e => `${e.name}${sess.entityStates[e.id]?.journey ? ` (in transit to ${(0, __hordeExtractPorts_____.getLocationRef)(visibleWorld, sess.entityStates[e.id].journey.destinationId)?.name || 'their destination'})` : ''}`)
        .join(', ');
    // If the player explicitly mentions an absent character, give the DM that
    // character's actual authored identity and current whereabouts. Previously
    // absent people were reduced to a comma-separated name, so the model often
    // substituted a generic stranger or failed to emit npc_moves.
    const referencedAbsentNpcs = (0, __hordeExtractPorts_____.findReferencedWorldNpcs)(world, sess, userInput)
        .filter(npc => !presentNPCs.some(present => present.id === npc.id))
        .slice(0, 5);
    const referencedNpcContext = referencedAbsentNpcs.length
        ? `\n[PLAYER-REFERENCED CHARACTERS — NOT CURRENTLY PRESENT]\n${referencedAbsentNpcs.map(npc => {
            const npcState = sess.entityStates[npc.id] || {};
            const where = (0, __hordeExtractPorts_____.getLocationRef)(world, npcState.location)?.name || 'unknown';
            return `- ${npc.name} [id: "${npc.id}"] — currently at ${where}${npcState.currentActivity ? `, ${npcState.currentActivity}` : ''}. ${String(npc.description || '').slice(0, 220)}${npc.persona ? ` Personality: ${String(npc.persona).slice(0, 180)}` : ''}`;
        }).join('\n')}\nThey remain absent unless the fiction actually brings them here. If one enters, record it with npc_moves using the exact id.`
        : '';
    // Permanence manifest: the dead do not walk back in
    const deadNpcManifest = visibleNpcs
        .filter(e => !(0, __hordeExtractPorts_____.isNpcActive)(sess.entityStates[e.id]))
        .slice(0, 15)
        .map(e => `${e.name} (${sess.entityStates[e.id].status})`)
        .join(', ');

    // Engine events: schedule/population movements queued since last turn —
    // consumed here so arrivals and departures get narrated, never silent.
    const hadEngineEvents = (sess.engineEvents || []).length > 0;
    let engineEventsPrompt = "";
    if (sess.engineEvents && sess.engineEvents.length > 0) {
        engineEventsPrompt = `\n[ENGINE EVENTS — WEAVE THESE INTO YOUR NARRATIVE THIS TURN]\n${sess.engineEvents.map(e => `- ${e}`).join('\n')}`;
        sess.engineEvents = [];
    }

    // Open story threads: dangling hooks the DM planted — with age, so long-idle
    // threads get nudged back into the narrative instead of evaporating.
    let threadsPrompt = "";
    const openThreads = (sess.threads || []).filter(t => t.status === 'open');
    if (openThreads.length > 0) {
        const turnNow = sess.turnCount || 1;
        threadsPrompt = `\n[OPEN STORY THREADS — unresolved hooks you planted]\n${openThreads.map(t => {
            const age = turnNow - (t.turnOpened || turnNow);
            return `- ${t.text}${age > 15 ? ' (long dormant — consider weaving it back in soon)' : ''}`;
        }).join('\n')}\nResolve threads through play ('threads_update' status: resolved) — do not let them evaporate.`;
    }
    const livingWorldPrompt = (0, __hordeExtractPorts_____.getLivingWorldPrompt)(world, sess, presentNPCs);
    const societyPrompt = (0, __hordeExtractPorts_____.getWorldSocietyPrompt)(world, sess);
    const questPrompt = (0, __hordeExtractPorts_____.getQuestPrompt)(world, sess);

    const playerRulesState = (0, __hordeExtractPorts_____.normalizePlayerRulesState)(world, sess);
    const diceConfig = (0, __hordeExtractPorts_____.normalizeWorldDiceConfig)(world);
    const statContext = (ruleModules.stats ? (world.hudConfig?.stats || []) : []).map(s => {
        const val = (0, __hordeExtractPorts_____.effectiveWorldStatValue)(world, sess, s);
        return `${s.name} [${s.id}]: ${val}${s.max > 0 ? `/${s.max}` : ''}`;
    }).join(' | ') || 'Disabled';

    const persona = (0, __hordeExtractPorts_____.getTimelinePersona)(sess);
    let personaContext = persona ? `\n\n[PLAYER PERSONA — AUTHORITATIVE PLAYER IDENTITY]\n${(0, __hordeExtractPorts_____.personaPromptText)(persona)}` : "";
    if (sess.playerEntityId) personaContext += `\n[PLAYER-CONTROLLED WORLD PERSON: ${sess.playerEntityId}] This is the existing authored person, not a second character. Never decide their actions, speech, movements, goals or schedule autonomously. Other people may respond to the player's actions and retain their authored relationships with this person.`;
    const playerIdentity = isPlainObject(sess.playerIdentity) ? sess.playerIdentity : {};
    const embodiedActor = (world.entities || []).find(entity => entity.type === 'npc'
        && sess.originId && Array.isArray(entity.playerOriginIds) && entity.playerOriginIds.includes(sess.originId));
    const configuredPlayerName = String(playerIdentity.personaName || persona?.name || '').trim();
    const playerName = /^(?:player character|pc)$/i.test(configuredPlayerName)
        ? '' : configuredPlayerName;
    personaContext += `\nPlayer identity: ${playerName || 'unnamed; address the player in second person'}. Never use Player Character or PC as a diegetic name. Preserve the configured player perspective.`;
    const worldCapabilities = (0, __hordeExtractPorts_____.normalizeWorldCapabilities)(world);
    const playerHome = (0, __hordeExtractPorts_____.getLocationRef)(world, playerIdentity.homeLocationId);
    const playerHousehold = (world.groups || []).find(group => group.id === playerIdentity.householdId);
    const playerGroups = (playerIdentity.groupIds || []).map(id => (world.groups || []).find(group => group.id === id)).filter(Boolean);
    const playerAuthoredRelationships = (playerIdentity.authoredRelationships || []).map(relationship => {
        const npc = (world.entities || []).find(entity => entity.id === relationship.npcId && entity.type === 'npc');
        return npc && relationship.label ? `${npc.name}: ${relationship.label}` : '';
    }).filter(Boolean);
    const describeSelectedCapabilities = (names, definitions) => (Array.isArray(names) ? names : []).map(name => {
        const key = String(name || '').toLowerCase();
        const definition = definitions.find(entry => entry.id.toLowerCase() === key || entry.name.toLowerCase() === key);
        return definition ? `${definition.name} [${definition.id}; ${definition.modifier >= 0 ? '+' : ''}${definition.modifier}]` : String(name);
    });
    const capabilityLines = [
        playerIdentity.role ? `Starting role: ${playerIdentity.role}` : '',
        embodiedActor ? `Role embodiment: ${embodiedActor.name} represents the player in this timeline. Address the player by their chosen name and pronouns. This role is not a separate NPC.` : '',
        playerIdentity.goal ? `Existing personal goal: ${playerIdentity.goal}` : '',
        playerIdentity.agenda ? `Existing agenda: ${playerIdentity.agenda}` : '',
        playerIdentity.socialRank ? `Social rank: ${playerIdentity.socialRank}` : '',
        playerIdentity.factionId ? `Faction: ${(world.factions || []).find(item => item.id === playerIdentity.factionId)?.name || playerIdentity.factionId}` : '',
        playerIdentity.factionIds?.length ? `Other affiliations: ${playerIdentity.factionIds.map(id => (world.factions || []).find(item => item.id === id)?.name || id).join('; ')}` : '',
        playerIdentity.legalStatus ? `Legal status: ${playerIdentity.legalStatus}` : '',
        playerIdentity.publicIdentity ? `Public identity: ${playerIdentity.publicIdentity}` : '',
        playerIdentity.reputation ? `Reputation: ${playerIdentity.reputation}` : '',
        playerHome ? `Authored home: ${playerHome.name}` : '',
        playerHousehold ? `Family / household: ${playerHousehold.name}` : '',
        playerGroups.length ? `Groups / companies: ${playerGroups.map(group => group.name).join('; ')}` : '',
        playerAuthoredRelationships.length ? `Starting relationships: ${playerAuthoredRelationships.join('; ')}` : '',
        playerIdentity.skills?.length ? `World-specific skills: ${describeSelectedCapabilities(playerIdentity.skills, worldCapabilities.skills).join('; ')}` : '',
        playerIdentity.perks?.length ? `Perks: ${describeSelectedCapabilities(playerIdentity.perks, worldCapabilities.perks).join('; ')}` : '',
        playerIdentity.flaws?.length ? `Flaws: ${describeSelectedCapabilities(playerIdentity.flaws, worldCapabilities.flaws).join('; ')}` : '',
        playerIdentity.privileges?.length ? `Privileges: ${playerIdentity.privileges.join('; ')}` : '',
        playerIdentity.holdings?.length ? `Holdings: ${playerIdentity.holdings.map(id => (0, __hordeExtractPorts_____.getLocationRef)(world, id)?.name || id).join('; ')}` : '',
        playerIdentity.obligations?.length ? `Obligations: ${playerIdentity.obligations.join('; ')}` : ''
    ].filter(Boolean);
    if (capabilityLines.length) personaContext += `\n\n[STARTING LIFE & CAPABILITIES — WORLD-SPECIFIC CANON]\n${capabilityLines.join('\n')}\nDo not grant abilities that are absent merely because the player attempts them. Use this world's configured check mode when an uncertain action matters.`;
    const progression = worldCapabilities.progression;
    if (progression.enabled) personaContext += `\nProgression is enabled${progression.method ? `: ${progression.method}` : ''}. Only award improvement through an explicit canonical consequence; never silently inflate capabilities.`;
    if (sess.lifeSeed?.initialized) {
        const seededHome = (0, __hordeExtractPorts_____.getLocationRef)(world, sess.lifeSeed.homeLocationId);
        const seededPeople = sess.lifeSeed.people || [];
        personaContext += `\n\n[INITIALIZED ACTIVE LIFE — AUTHORITATIVE STRUCTURED CANON]\nHome: ${seededHome?.name || 'not fixed'}\n${seededPeople.map(person => `- ${person.name}: ${person.relationship}${person.role ? `; ${person.role}` : ''}`).join('\n')}\n${seededPeople.length
            ? 'These people and relationships existed before the opening scene. They have their own locations, routines, memories and agency; never replace them with newly invented substitutes.'
            : 'No prior relationships were established for this starting life. Do not invent a preexisting household, close contact or fixed home; new relationships may develop through play.'}`;
    }
    
    // Relationship Synchronizer: Cross-reference Persona with present NPCs
    if (persona && presentNPCs.length > 0) {
        let relNotes = "";
        const pDesc = (0, __hordeExtractPorts_____.personaPromptText)(persona).toLowerCase();
        presentNPCs.forEach(npc => {
            const npcName = (npc.name || "").toLowerCase();
            if (npcName && pDesc.includes(npcName)) {
                relNotes += `\n- You have a pre-existing relationship with ${npc.name} described in your persona. Do NOT introduce yourselves as strangers.`;
            }
        });
        if (relNotes) personaContext += `\n\n[URGENT RELATIONSHIP SYNC]:${relNotes}`;
    }

    // --- SHADOW LEDGER: SECRET GATING ---
    let secretContext = "";
    const currentSecrets = [
        ...(loc?.secrets || []),
        ...presentNPCs.flatMap(n => n.secrets || [])
    ];
    
    currentSecrets.forEach(s => {
        const isRevealed = sess.revealedSecrets && sess.revealedSecrets.includes(s.label);
        if (isRevealed) {
            secretContext += `\n[REVEALED TRUTH: ${s.label}] ${s.truth}`;
        } else {
            secretContext += `\n[LOCKED SECRET: ${s.label}] Hint: ${s.hint || 'No hint provided.'}`;
        }
    });

    const locationManifest = globalThis.HordeWorldLore
        ? 'Relevant place IDs and routes appear in the WORLD LORE packet below.'
        : (0, __hordeExtractPorts_____.buildKernelLocationManifest)(world, sess, userInput, !linkedWorldTurn);
    
    // --- MEMORY MATRIX INJECTION ---
    const memoryContext = HordeWorldTurnContext.historySources(sess.ledger,
        selectedHistorySources.archive, await (0, __hordeExtractPorts_____.getMemoryMatrixContext)(world, sess, userInput)).matrix;

    // --- KNOWLEDGE BARRIER ---
    const knowledgeBarrier = `
[KNOWLEDGE BARRIER: EPISTEMIC SILOING]
Characters in this world are NOT omniscient. They only know what they have personally witnessed or what has been told to them in their presence. 
- NPCs at "${locName}" do NOT know what happened at other locations unless the player explicitly tells them.
- If the chat history shows events in a different location, treat those as "Out-of-Character" context that the current NPCs are unaware of. 
- The World DM prompt, hidden locations, absent people's profiles, secret truths, quest design and simulation state are DM-only. They are NOT witness reports. An NPC may know a place exists without knowing who is inside it.
- Use each [NPC PERSPECTIVE] below as the source of that NPC's authored knowledge and voice. A missing person's location or fate must not be spoken as known without a witnessed or told source. The NPC may openly speculate, but must mark the uncertainty and its source.`;

    // --- TIME CALCULATION FOR PROMPT INJECTION ---
    const turnClock = (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess);
    const { days, hours24, mins } = turnClock;
    currentTotalMinutes = turnClock.currentTotalMinutes;
    turnCallAudit.clockPhases.narrationMinute = currentTotalMinutes;
    const plannedWait = (0, __hordeExtractPorts_____.parseExplicitWorldWaitMinutes)(userInput, currentTotalMinutes);
    const conditionalSensitiveStream = !!plannedWait && (sess.scheduledEvents || []).some(event =>
        event.status === 'scheduled' && event.dueMinute != null
        && event.dueMinute <= currentTotalMinutes + plannedWait
        && event.playerAbsentCondition?.type === 'player_absent_at_meeting_place'
        && event.playerAbsentCondition.returnLocationId === sess.playerLocation
        && event.playerAbsentCondition.playerMovementSerial === (sess.playerMovementSerial || 0));
    const ampm = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 || 12;
    const exactTimeStr = `${hours12}:${mins.toString().padStart(2, '0')} ${ampm}`;
    const weekdayName = (0, __hordeExtractPorts_____.getWorldWeekday)(world, days);

    const weather = (0, __hordeExtractPorts_____.getWorldWeather)(world, sess).label;
    const dated = globalThis.HordeWorldTime.calendar(world.hudConfig?.startDate, days);
    const period = globalThis.HordeWorldTime.period(hours24);


    // New Session Setup: the player's stated preferences for this timeline.
    let storyPrefsPrompt = '';
    {
        const prefs = sess.storyPrefs || {};
        const prefLines = [
            prefs.tone && `Tone: ${prefs.tone}`,
            prefs.focus && `Story focus: ${prefs.focus}`,
            prefs.pacing && `Pacing: ${prefs.pacing}`,
            prefs.notes && `Player notes: ${prefs.notes}`
        ].filter(Boolean);
        if (prefLines.length) {
            storyPrefsPrompt = `\n\n[SESSION PREFERENCES]\n${prefLines.join('\n')}\nHonor these throughout: they define what kind of story the player wants. Shape scene selection, tone, and emphasis accordingly.`;
        }
    }
    const canonicalSceneFrame = (0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess);
    const arrivalPacing = command === 'look'
        ? (0, __hordeExtractPorts_____.classifyWorldArrivalPacing)(world, sess, loc, turnSnapshot, presentNPCs, currentTotalMinutes, hadEngineEvents)
        : 'ordinary';
    const recentCanonicalEvents = (Array.isArray(sess.turnEvents) ? sess.turnEvents : [])
        .slice(-12)
        .map(event => ({
            type: event.type, actor_id: event.actor_id, status: event.status,
            from_location_id: event.from_location_id, to_location_id: event.to_location_id,
            activity: event.activity, item: event.item, turn: event.turn
        }));

    const labsWorldHint = labsWorldLens?.candidate && Number(labsWorldLens.candidate.confidence) >= 0.55
        ? `\n\n[PRIVATE MICRO WORLD SENSOR — VALIDATED CLASSIFICATION, NOT CANON]\n${JSON.stringify(labsWorldLens.candidate)}\nThis can clarify actor, intent, destination, outfit, explicit time and completion scope only. The graph still owns routes and travel time. It cannot create facts, replace commit_world_turn, or override canonical state. If it conflicts with the player's words or canonical frame, ignore it.`
        : '';

    let systemPrompt = `${world.dmPrompt}${personaContext}${storyPrefsPrompt}${knowledgeBarrier}${labsWorldHint}

[PLAYER POINT OF VIEW]
${playerView?.narrationGuidance || "Keep the prose in the player’s limited point of view."}
Only the people named or described in the player-visible roster are presently perceptible. Scene frame IDs, NPC profiles, and private lore guide simulation. Use a perceivable signal or disclosure in the scene before narrating its meaning.

${(0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(world)}

${(0, __hordeExtractPorts_____.HORDE_NARRATIVE_RULES)}
${(0, __hordeExtractPorts_____.state).globalSettings.immersionMode !== false ? '\n' + (0, __hordeExtractPorts_____.HORDE_IMMERSION_DIRECTIVE) + '\n' : ''}
[ENGINE MANDATE: SHADOW LEDGER]
You are the DM. You have access to "Hints" about secrets in this scene. 
1. If a secret is [LOCKED SECRET], you only know the hint. You DO NOT know the actual truth.
2. If the player's action (investigating, searching, questioning) suggests they have discovered or are about to discover the secret, you MUST call the 'investigate_secret' tool with the corresponding label.
3. Once the tool returns the [TRUTH], you must incorporate it into your narrative.
4. Do NOT blurt out secrets prematurely. Use the hints to foreshadow them only.

[ENGINE MANDATE: CANONICAL TURN COMMIT]
Every response MUST submit exactly one commit_world_turn receipt, including pure dialogue and no-change turns.
- Give each speaker a separate paragraph. Use a public reference or known name, never a private identity. Attribute speech by ID in the structured data only.
- Models propose events; the engine commits reality.
- Every action names actor_id. NPC movement NEVER means player movement.
- "walks toward", "tries", "plans", "starts", and hypothetical actions are intended/attempted/in_progress, not completed.
- ${ruleModules.checks ? `If the player's attempted action has a meaningful failure risk established in the scene (especially a dangerous mechanism, locked obstacle, combat or rescue), request a check rather than choosing success in prose. If your prose requests or requires a check, the SAME commit_world_turn tool call MUST include root checks:[{label,stat_id,difficulty,on_success,on_failure}] (an inline <world_turn_receipt> fallback instead uses state_updates.checks as that same ARRAY). Use this World's default difficulty ${diceConfig.defaultDifficulty} when no DC was stated. Put durable success/failure state changes only in on_success/on_failure. Put prose-only possible consequences in success_text/failure_text at the check root, NEVER in on_success.summary or on_failure.summary. Do not narrate an outcome before resolution or ask the player for a raw die roll. Keep unresolved attempts as non-completed events; do not add an improvised inventory item without a separately valid completed transfer.` : 'Checks are disabled in this World; do not request a dice roll in prose.'}
- scene.player_location_id and entity_updates.location_id are checksums only. They cannot move anyone.
- Never emit root-level npc_moves or location_id to move someone. For a transition between mapped places, use WORLD LORE movementOptions and an exact actor/from/to ID. Movement within the current room/place needs no movement event or location ID and may be narrated normally.
- A completed player move requires events[type=movement, actor_id=player] and must match the player's own intent, unless an explicit forced/carried/fall/vehicle event names its cause and responsible actor.
- A completed NPC arrival/departure requires its own movement event.
- When an NPC explicitly agrees to accompany the player, commit an escort event with actor_id=that NPC, target_id=player, action=join, status=completed, and evidence of their agreement. A request alone is not agreement. The engine then carries this NPC along mapped player travel; action=leave ends it. Do not narrate an absent NPC as accompanying the player unless the escort is already canonical.
- When the player frees a restrained NPC, use a completed interaction event with actor_id="player", participants:["exact NPC ID"], and evidence of the release; update that NPC's ending activity in entity_updates. If they explicitly agree to follow, add a separate escort join event. Do not invent per-NPC booleans such as tomas_bound in state_updates.
- When the player actually picks up, receives, consumes, drops, or loses an item, commit an inventory event with actor_id="player", status="completed", action="add" or "consume"/"remove"/"drop", item="exact item name", and narrative evidence. Never put inventory_add or inventory_remove at the receipt root or in state_updates for ordinary inventory actions; those unscoped fields are rejected. Do not claim a pickup succeeded if it was only attempted.
- Include the complete ending cast in scene.present_character_ids, even when it did not change.
- If the narrative visits a new place, register it with location_introduced in state_updates and use an actor-scoped movement event.
- A named route is physically closed only when its location has an explicit route-blocking condition. If authoritative narration says a mapped route is impassable, severed, washed out or gone, commit state_updates.location_state_updates using the exact location ID and add_conditions:["impassable"]. A generic hazard such as "flooded" does not disable travel. A scout's or NPC's report is testimony, not physical fact: keep it attributed and uncertain until observed; never silently turn a claim into a blocked exit.
- Use only people present in the authored world or explicitly introduced by the player. Do not invent a role NPC such as a porter, guard, driver, servant or helper to make a scene convenient. A role mentioned in prose is not evidence that the person exists. Background crowds may be brief scenery, but must not speak, act on the player's behalf, or become persistent NPCs. Add state_updates.npc_introduced only when the player explicitly introduces or requests a new person, or authored world data requires that introduction; then use the same exact ID in the scene and events. Never duplicate an authored NPC under a new ID.
- When the player truly gains or loses a title, rank, allegiance, legal status, privilege, duty or holding, persist it with player_identity_update. Aspirations, disguises and rumors are not identity changes.
- If the player asks about a deadline, action_resolution.outcome must answer with the actual deadline or explicitly say the NPC has not answered; merely recording the question is not a resolution. If a character gives the player a concrete urgent deadline or a choice with imminent stakes, register it with state_updates.world_events using a stable id, due_in_minutes or due_in_turns, and urgent:true. This is a PLAYER-KNOWN pressure, not proof that a rumor is true: describe the deadline neutrally and add condition_on_trigger only when the threatened change is already established as inevitable. When the player averts, fulfils or redirects it, update/cancel that SAME event id and commit the resulting observable change. If a reported warning already fired, cancelling its reminder alone does not erase the reached consequence: on a later turn supply a specific observed resolution and resolution_event_id naming its completed, evidenced event in this receipt; the resolution must describe the same evidence. Do not leave a claimed urgent threat as prose only or silently forget a choice to help, defer or refuse.

[LOCATION MANIFEST — use these exact IDs in commit_world_turn]
${locationManifest}

WORLD LORE:
${relevantLore || "No specific lore triggered."}${ledgerPrompt}
${memoryContext}

CURRENT WORLD STATE:
${globalThis.HordeWorldTransport?.status(world,sess)?.instruction || ''}
Location: ${locName} (id: "${sess.playerLocation}")${perceivedScene?.address?.length ? '\nInside ' + perceivedScene.address.slice(-8).join(' / ') + '. Only the exact room determines who and what is here. Follow actual exits and stairs to change rooms.' : ''}
Canonical Scene Frame (authoritative): ${JSON.stringify(canonicalSceneFrame)}
Recent Committed/Tracked Events: ${recentCanonicalEvents.length ? JSON.stringify(recentCanonicalEvents) : 'None yet'}
Time: ${exactTimeStr} (${period}, ${weekdayName}, Day ${days})${dated ? ' · ' + dated.date : ''}
Weather: ${weather} — weave it into descriptions where natural; it may subtly affect NPC moods and outdoor scenes.
Description: ${promptLocationDescription}${locHidden}
Exits: ${locExits}
${linkedWorldTurn && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).serverBindings ? `Nearby structured actions (current snapshot; the engine rechecks every prerequisite): ${JSON.stringify(HordeWorldTurnContext.actionAffordances(visibleWorld, sess, sess.playerLocation))}
For a locked door, use its exact door_id in interactable_transition with to_state:"open" and the actual acting actor_id. Put actor_move in a later action after the door transition; the later action sees the changed door state. A spoken request does not authorize an NPC action. Each NPC may accept or refuse and uses its own actor_id, inventory and movement evidence. NPCs understand that keys can open and lock doors in general. The required_item mapping above is DM-only mechanics, not NPC knowledge: an NPC may identify a particular match only after a witnessed use, a verified telling, an authored personal fact, or their own trial. An NPC may try a held key without knowing whether it fits; a failed trial must not become knowledge of a successful opening.` : ''}
Place appearance and room contents are included in WORLD LORE. Treat that data as canonical unless this game’s committed state changed it.
Player-visible roster: ${(perceivedScene?.people || presentNPCs).slice(0, 16).map(person => `${person.name}${person.description ? ` — ${person.description}` : ''}`).join('; ') || 'None'}
NPCs escorting player: ${(0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(npc => sess.entityStates?.[npc.id]?.followingPlayer === true && (0, __hordeExtractPorts_____.isNpcActive)(sess.entityStates[npc.id])).map(npc => npc.name).join(', ') || 'None'}
NPCs NOT Present (ABSENT): ${absentNpcManifest || 'None'}${referencedNpcContext}
  ↳ ABSENT characters must NOT appear, speak, or act in this scene. If the story needs one of them here, move them with 'npc_moves' AND narrate their arrival — characters walk in, they do not materialize.${deadNpcManifest ? `
Dead / Departed (PERMANENT — they can NEVER appear again): ${deadNpcManifest}
  ↳ The dead stay dead. They may be mourned, mentioned, or found as remains — never walking, talking, or acting. Only an explicit resurrection story event (with 'npc_status_changes' setting them alive) can undo this.` : ''}
Inventory: ${ruleModules.inventory ? (sess.inventory.map(item => globalThis.HordeRpgMechanics?.itemName(item) || String(item || '')).filter(Boolean).join(', ') || 'None') : 'Disabled for this world'}
Equipped: ${ruleModules.equipment ? Object.entries(sess.equipment || {}).filter(([, itemId]) => itemId).map(([slot, itemId]) => `${slot}: ${globalThis.HordeRpgMechanics?.itemName((sess.inventory || []).find(item => item?.id === itemId)) || 'unknown item'}`).join(', ') || 'None' : 'Disabled for this world'}
Player Stats: ${statContext}
Player Condition: ${ruleModules.health || ruleModules.conditions
        ? `${playerRulesState.status}${playerRulesState.conditions.length ? ` — ${playerRulesState.conditions.join(', ')}` : ''}`
        : 'Disabled for this world'}
Rules Profile: ${gameRules.profileId}. Enabled modules: ${(0, __hordeExtractPorts_____.WORLD_RULE_MODULE_KEYS).filter(key => ruleModules[key]).join(', ') || 'none'}. Disabled modules: ${(0, __hordeExtractPorts_____.WORLD_RULE_MODULE_KEYS).filter(key => !ruleModules[key]).join(', ') || 'none'}.
Special rules: vital stat "${ruleModules.health ? (gameRules.vitalStatId || 'none') : 'disabled'}"; zero-health mode "${ruleModules.health ? gameRules.zeroHpMode : 'disabled'}"; currency stat "${ruleModules.commerce ? (gameRules.currencyStatId || 'none') : 'disabled'}" (${gameRules.currencyName}).
Check Engine: ${ruleModules.checks ? `d${diceConfig.sides}, ${diceConfig.resolution} resolution, ${diceConfig.visibility} visibility, default difficulty ${diceConfig.defaultDifficulty}, stat modifier ${diceConfig.modifierMode}. Submit at most ONE check and put every result-dependent persistent mutation inside its on_success/on_failure object; completed top-level consequences beside a check are rejected. ${diceConfig.resolution === 'player' ? 'End at the moment of uncertainty. The player must resolve the queued check before any other action; the next response receives the canonical result.' : 'The engine resolves it immediately; never invent a roll.'}${diceConfig.visibility === 'hidden' ? ' Keep the die, target and modifier out of narration; reveal only fictional consequences.' : ''}` : 'Disabled — resolve through fiction without dice.'}
Locked or sealed mapped exits require their key. A carried key opens the door during passage without a separate action; after confirmed passage the engine closes and relocks it unless the player expressly leaves it open or unlocked. A player may also explicitly open an adjacent door without moving. Narrate only confirmed door and travel results. Only exits marked "can unlock with check" may be picked or forced. For a successful local lock check, put exit_unlocks:[{from_location_id:"${loc?.id || ''}",to_location_id:"<exact adjacent location ID>"}] inside checks[0].on_success, never at the top level or on_failure. Do not narrate travel through the gate until the successful check has opened it. Never supply a roll or force_resolve; the engine owns dice.
Player Outfit: ${sess.outfit || 'Standard attire'}${globalThis.HordeWorldActionBinding?.setAside(sess).length ? ' · Removed, still carried: ' + globalThis.HordeWorldActionBinding.setAside(sess).join(', ') : ''}
${questPrompt}${npcContext}${engineEventsPrompt}${threadsPrompt}${livingWorldPrompt}${societyPrompt}`;
    
    if (command === "look") {
        const arrivalLength = arrivalPacing === 'familiar'
            ? 'This is a familiar, uneventful route. Use one or two sentences: where the player is now and only what is newly actionable. Do not retell the journey, repeat weather/scenery, or recap unchanged quest stakes.'
            : arrivalPacing === 'eventful'
                ? 'Something in this arrival may have changed. Lead with the observable person, event, threat, deadline or consequence and its immediate choice; use only the detail needed to make that change clear. Do not bury it in routine travel prose.'
                : 'On a first arrival, establish one distinctive detail and the immediate choices in a short paragraph. Do not spend several paragraphs replaying an uneventful journey.';
        systemPrompt += `\n\n[IMMEDIATE TASK — ARRIVAL PACING]\nThe player has just arrived at the location listed in 'CURRENT WORLD STATE'. ${arrivalLength}\nThe player and any existing escorts have already moved: assert the current ID in commit_world_turn with scene.player_location_changed=false, but emit no duplicate player movement or escort join event. Preserve every real event and consequential state change in the mandatory receipt, even when narration is brief.`;
        userInput = "Describe what I see.";
    } else if (command === "init") {
        systemPrompt += "\n\nThis is the beginning of the journey. Introduce the world and the current scene.";
        userInput = "Begin the adventure.";
    }
    
    // --- Preset Modular Logic ---
    const allPresets = (0, __hordeExtractPorts_____.getAllPresets)();
    const preset = allPresets.find(p => p.id === world.activePresetId);
    const freakyWorldMacros = isFreakyFrankenstein5Preset(preset)
        ? createFreakyPresetMacroState(world) : null;
    let injectedHistory = [];
    let directorNotesRequired = false;

    if (preset && preset.data && preset.data.prompts) {
        const overrides = (!world.presetOverridesFor || world.presetOverridesFor === preset.id)
            ? (world.presetOverrides || {})
            : {};
        const worldMacroContext = {
            ...world,
            scenario: world.description || '',
            personality: world.dmPrompt || '',
            desc: world.description || ''
        };
        (0, __hordeExtractPorts_____.getOrderedPresetPrompts)(preset, false, true).forEach((p) => {
            const idx = preset.data.prompts.indexOf(p);
            const override = overrides[idx] || {};
            if (!(0, __hordeExtractPorts_____.isPresetPromptEnabled)(preset, p, override) || skipFreakyWorldMechanic(preset, p)) return;

            const promptContent = override.prompt !== undefined ? override.prompt : (p.content || p.prompt || '');
            if (!promptContent.trim()) return;
            const expanded = freakyWorldMacros ? expandFreakyPresetMacros(promptContent, freakyWorldMacros) : promptContent;
            // World dialogue is attributed by the receipt. Colored tags break
            // exact quotes and can make an otherwise valid scene unreadable.
            const resolvedContent = (0, __hordeExtractPorts_____.replaceMacros)(expanded, worldMacroContext)
                .replace(/<colored_dialogue\b[^>]*>[\s\S]*?<\/colored_dialogue>/giu, '').trim();
            if (!resolvedContent) return;
            if (/<plot_tracking_module\b|<summary>\s*Plot Momentum\s*<\/summary>|Append_Hidden_Block/i.test(resolvedContent)) {
                directorNotesRequired = true;
            }

            // injection_position 1 = in-chat at depth; 0/undefined = system prompt.
            // (Previously only 0 and a bogus "4" matched — most preset prompts were dropped.)
            if (p.injection_position === 1) {
                injectedHistory.push({ role: p.role || 'system', content: resolvedContent, depth: p.injection_depth || 0 });
            } else {
                systemPrompt += '\n\n' + resolvedContent;
            }
        });
    }

    // Author's Note Injection
    if (world.authorNote) {
        systemPrompt += `\n\n[AUTHOR'S NOTE: ${world.authorNote}]`;
    }

    // Freaky Frankenstein's tracking block is meant to carry its chosen path
    // into the next turn. Preserve that one small block even when the enormous
    // preset leaves no room for ordinary chat history.
    if (directorNotesRequired) {
        const previousDirectorNotes = [...(sess.history || [])]
            .reverse()
            .filter(message => message.role === 'dm')
            .map(message => (0, __hordeExtractPorts_____.extractDirectorNotes)((0, __hordeExtractPorts_____.canonicalMsgText)(message)))
            .find(Boolean);
        if (previousDirectorNotes) {
            systemPrompt += `\n\n[PREVIOUS DIRECTOR PLAN — execute this continuity before drafting the next beat]\n${previousDirectorNotes}`;
        }
    }

    // Show persistent typing indicator
    const dmTyping = document.getElementById('world-dm-typing');
    const dmTypingLabel = document.getElementById('world-dm-typing-label');
    if (dmTyping) { dmTypingLabel.textContent = 'DM is writing...'; dmTyping.style.display = 'flex'; }

    (0, __hordeExtractPorts_____.showToast)('DM is thinking...', 'info');
    
        const modularMandate = [
            ruleModules.relationships
                ? "8. Living Relationships: Persist meaningful earned shifts as completed relationship events with actor_id, target_id, change and cause."
                : '8. Relationship scoring is DISABLED. Portray relationships naturally in prose and memory; do not invent numeric disposition or relationship updates.',
            ruleModules.livingWorld
                ? "9. Living World: NPC agendas, future developments, concrete location conditions, factions, market stock, and playstyle adaptation persist and may advance off-screen. Use their matching update fields whenever durable state changes."
                : '9. Off-screen simulation is DISABLED. Do not create autonomous goals, future events, faction simulation, market regeneration, or invisible world-state changes.',
            ruleModules.schedules
                ? "9a. NPC Schedules: Persist altered routines with 'schedule_updates'; characters follow their timetable unless the narrative pins them elsewhere."
                : '9a. NPC schedules are DISABLED. Move characters only when the on-screen narrative requires it.',
            ruleModules.quests
                ? "10b. QUESTS: When the player knowingly accepts an objective, use 'quests_update' with exact existing IDs, structured objectives, and promised rewards. When direct on-screen evidence fulfills a manual objective, mark it completed with those IDs in the same receipt; do not infer completion from mere co-location. The engine grants declared rewards once."
                : '10b. The quest engine is DISABLED. Offer organic situations and personal aims without creating quest records, objectives, completion notices, or mechanical rewards.',
            ruleModules.inventory
                ? "12. Inventory is authoritative. Use completed inventory events with actor_id='player', action and item whenever an item is gained, consumed, given away, lost, dropped or destroyed."
                : '12. Inventory tracking is DISABLED. Objects may exist in the prose, but do not create or remove inventory records.',
            ruleModules.stats
                ? "12a. Player stats are authoritative. Apply every mechanical stat change with 'stat_changes'; never change a number only in prose."
                : '12a. Player stats are DISABLED. Resolve scenes through prose and enabled systems without inventing stat changes.',
            ruleModules.health
                ? "12b. Health & Defeat: Telegraph danger. Apply damage/healing with 'stat_changes' and 'stat_change_cause'. At zero health obey player_state: incapacitated fails forward; dead ends this timeline."
                : '12b. Health and defeat rules are DISABLED. Do not assign HP damage, incapacitation, death-as-game-over, or injury merely because an action fails.',
            ruleModules.conditions
                ? "12c. Conditions: Persist lasting injuries or statuses as completed condition events for the correct actor; remove them only when recovery is established."
                : '12c. Mechanical player conditions are DISABLED. Describe temporary feelings or discomfort in prose only.',
            ruleModules.commerce
                ? "12d. Commerce: Resolve every purchase or sale with 'transactions'. Never duplicate it through inventory, stats, or economy updates; rejected deals change nothing."
                : '12d. Mechanical commerce is DISABLED. Do not deduct currency, transfer shop inventory, or invent affordability checks.',
            ruleModules.checks
                ? "12e. Checks: For uncertain actions with meaningful failure, call 'checks' first with a fair difficulty and declared failure cost. The returned roll is binding and may resolve only once per turn."
                : '12e. Dice checks are DISABLED. Resolve uncertainty through fiction, established facts, and player choices; do not invent d20 rolls or DCs.'
        ].join('\n');

        let finalMandate = `\n\n[FINAL MANDATE]\n1. Stay in character as the DM. No OOC meta-talk.\n2. Current Environment: ${locName}. Exits: ${locExits}.\n3. NPC Integrity: honor each NPC's KNOWLEDGE BOUNDARY strictly. An NPC knows ONLY their listed observations and events they witnessed. Someone who just arrived or just woke perceived at most the trigger (a sound, a smell, a scream) — NEVER its cause, backstory, or details from scenes they missed. They enter asking questions, not reciting answers. Information moves between characters on-screen only.\n4. Turn Commit: Every response MUST emit one real commit_world_turn tool call. Even when nothing changes, submit the ending scene checksum with empty events and entity updates for the on-screen cast. Never print the receipt as ordinary prose.\n4a. Actor Integrity: Every durable action names its actor. NPC motion updates only that NPC. Never use a mentioned destination, another character's movement, or a scene-opening sentence to move the player.\n4b. Presence Is State: Record completed arrivals and departures as actor-scoped movement events and give the complete ending cast in scene.present_character_ids. Directional intention is not arrival.\n4c. Appearance Is State: Record dressing, stripping, equipment and lasting garment condition as outfit events for the correct actor. entity_updates reports what each on-screen person is wearing now.\n4d. Reality Levels: intended, attempted, in_progress and completed are different. Only completed events mutate reality. Dialogue, rumor, belief, plans and hypotheticals are not physical facts.\n4e. Movement Integrity: Known destinations require a valid route. New destinations must be introduced and connected first. Forced player movement must state its mode, cause and responsible actor.\n5. Narrative Requirement: ALWAYS include descriptive prose explaining what is happening. The receipt records the same reality as the prose.\n6. Chronological Integrity: Time is exactly ${exactTimeStr} (${period}). Do NOT describe lighting, meals, or events that contradict this exact time.\n7. Time Passage: Record meaningful elapsed time as a completed time event and in state_updates.time_skip_minutes when applicable.
        finalMandate += '\n4c. Outfit detail: An outfit event must include a non-empty outfit description. If the actor has no established outfit and the scene establishes or changes their clothing, invent a plausible complete outfit consistent with their role, setting, weather and story. Do not emit an outfit event with outfit omitted or blank.';
${modularMandate}
10. Permanence & Threads: When an NPC dies or leaves the world permanently, call 'npc_status_changes' — death is real and permanent. When the story plants a hook (an unopened letter, an unanswered question, a promise), register it with 'threads_update' and pay it off later; never let a planted hook silently evaporate.
10a. CHRONICLE: Whenever canon changes, include one concise factual sentence in state_updates.ledger_update. Pure description, repetition, and small talk need no ledger entry. Never log plans as completed facts.
10aa. LEDGER FIDELITY: Facts in WORLD LEDGER: PERSISTENT HISTORY are established canon and override improvisation or conflicting older prose. Check them before writing; never contradict, undo, or forget them unless the current turn explicitly changes that fact.
11. Player Sovereignty: NEVER write the player's actions, dialogue, thoughts, or decisions. Describe the world's response to what they did, then stop at the moment of choice. If a beat needs the player's reaction, end your response and wait for it.
13. Let the last line belong to the moment. Give a consequence room to land. Leave ordinary moments quiet when the scene calls for it.
14. If the player supplies a die result while checks are enabled, adjudicate that existing roll rather than rolling again.${directorNotesRequired ? `
15. DIRECTOR MODE (ACTIVE PRESET — REQUIRED): Follow the active plot-tracking module and append exactly one <details><summary>Plot Momentum</summary>...</details> block after the narrative and any [MEMORY] line. It must be the final element of every response. Do not omit it when tools are used.` : ''}`;

        const sceneDrafts = (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).sceneDrafts
            && typeof HordeWorldSceneDraft !== 'undefined';
        const sceneProtocol = (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).sceneDraftProtocol;
        const compactSceneRules = sceneDrafts && sceneProtocol === 'scene_draft_v3'
            ? `\n[WORLD RULES]\nRespect player decisions and NPC knowledge boundaries. Testimony, guesses and plans are not witnessed facts. Follow established canon and the current engine state; never repeat a precommitted change.
Only completed events change state. Transfers require inventory events; mapped travel requires authorized actor-scoped routes. Clothing changes require a complete outfit description; lifecycle changes use status with next_status alive/dead/gone. Lasting consequences must use enabled typed effects. Ordinary turn time is engine-owned. Explicit wait/travel durations use typed time effects; matching time events describe those same minutes without advancing them twice. Keep a concise ledger entry only for new canon and preserve unresolved story threads.
${modularMandate}
${directorNotesRequired ? 'Keep the required Plot Momentum block inside the final narrative passage.' : ''}` : '';
        if (compactSceneRules) finalMandate = `\n[CURRENT TURN] Time: ${exactTimeStr} (${period}). Honor the authoritative scene, knowledge boundaries and current player request. Describe only validated outcomes; stop before the next unrequested player decision.`;
        else if (sceneDrafts) finalMandate = HordeWorldSceneDraft.alignInstructions(finalMandate);
        finalMandate += '\nScene continuity: On an unchanged location, describe only details that affect the current action or have newly changed; do not restate the room introduction. On arrival, establish the new place and its relevant exits or features. Apply this at every narrative length and style.';
        finalMandate += '\n[PLAYER-FACING WRITING]\n' + HordeWorldNarration.direction(world, sess, false)
            + '\nOnly use the public reference or a name the player has learned. Each speaker has a separate paragraph. Keep new prose plain, without color tags or HTML. Put the exact uninterrupted spoken words in each speech quote. Use separate entries for split lines. Never combine lines across an interjected gesture.';
        systemPrompt = (0, __hordeExtractPorts_____.WORLD_PLAYER_INPUT_FIDELITY) + '\n\n' + systemPrompt;
        if (sceneDrafts) {
            const start = systemPrompt.indexOf('[ENGINE MANDATE: CANONICAL TURN COMMIT]');
            const end = systemPrompt.indexOf('[LOCATION MANIFEST', start);
            if (start >= 0 && end > start) systemPrompt = systemPrompt.slice(0, start) + systemPrompt.slice(end);
        }

        // Budget the COMPLETE system prompt, the reserved tool schema, and the
        // current action before older history. Previously this ran before the
        // final mandate existed; a large World silently sent system-only
        // requests that billed the player while ignoring their action.
        const configuredContext = parseInt(world.contextSize, 10) || 32768;
        const activeTextModel = world.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel;
        const CONTEXT_LIMIT = turnContextLimit(world, activeTextModel);
        const configuredGenLimit = turnOutputLimit(parseInt(world.maxTokens, 10) || 4096, activeTextModel);
        // A familiar empty arrival needs only a small scene and a no-change
        // receipt. Leave first/eventful arrivals their full output budget.
        const GEN_LIMIT = arrivalPacing === 'familiar' && !world.reasoning
            ? Math.min(configuredGenLimit, 2048) : configuredGenLimit;
        const SAFETY_BUFFER = Math.max(1000, Math.ceil(CONTEXT_LIMIT * 0.01));
        const TOKEN_DIVIDER = 3.2;
        // The non-compact schema can exceed 4K estimated tokens. Reserve its
        // full envelope while selecting history, or the outgoing preflight
        // starts failing once a long campaign finally fills the history slot.
        const TOOL_RESERVE = 8192;
        const injectedTokens = injectedHistory.reduce((sum, inj) => sum + Math.ceil(inj.content.length / TOKEN_DIVIDER), 0);
        const fixedTokens = Math.ceil((systemPrompt.length + finalMandate.length + compactSceneRules.length + 4500) / TOKEN_DIVIDER)
            + injectedTokens + GEN_LIMIT + SAFETY_BUFFER + TOOL_RESERVE + 512;
        let availableTokens = CONTEXT_LIMIT - fixedTokens;
        const startIdx = isReroll ? sess.history.length - 2 : sess.history.length - 1;
        const latestAction = !['init', 'look', 'continue'].includes(command) ? sess.history[startIdx] : null;
        const latestActionText = latestAction?.role === 'user' ? (0, __hordeExtractPorts_____.canonicalMsgText)(latestAction) : '';
        const draftPlannedWait = (0, __hordeExtractPorts_____.parseExplicitWorldWaitMinutes)(latestActionText || userInput,
            currentTotalMinutes);
        const resolveFirst = !!latestActionText && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).resolveFirst;
        const requiredTokens = Math.ceil(String(latestActionText || '').length / TOKEN_DIVIDER);
        if (latestAction && !latestActionText) {
            throw new Error('The current player action could not be read. No model request was sent.');
        }
        // Older scene drafts can bind the exact words once, just like linked
        // replies. Only intercept a standalone question to one visible person.
        // Transitions, pending events, requests and checks need the full DM.
        const simpleScene = sceneDrafts && sceneProtocol === 'scene_draft_v2' && effectiveKernel.enabled
            && latestActionText && !command && !committedMovement && !committedDoor && !committedOutfit
            && !doorAttempt?.matched && !structuredExit && !directorNotesRequired
            && !gameRules.universalChecks?.enabled && !sess.pendingCheck && !sess.pendingChecks?.length
            && !(sess.scheduledEvents || []).some(event => event.status === 'triggered' && !event.sceneResolution)
            && !draftPlannedWait;
        if (simpleScene && spokenTo) {
            const cast = (0, __hordeExtractPorts_____.worldResolvedIntentPeople)(visibleWorld, sess, sess,
                latestActionText, isReroll ? sess.history.at(-1)?.id : null);
            const person = cast.find(p => p.id === spokenTo.person.id && p.reachable && p.visible);
            if (person) {
                const target = { person, words: spokenTo.words };
                const [reply] = await askPresentPeople('dialogueReply', activeTextModel, latestActionText, [target.person]);
                if (reply) {
                    compactScene = HordeWorldNarration.dialogueDraft(latestActionText, target, reply);
                    dialogueDisplay = HordeWorldNarration.displayReply(reply);
                    turnCallAudit.focusedSpeaker = target.person.id;
                }
            }
        }
        if (simpleScene && world.actionRules?.unified && HordeWorldNarration.quietLook(latestActionText)) {
            const facts = playerView.narrationContext(visibleWorld, sess, __hordeExtractPorts_____.resolveWorldExitTarget,
                sess.history, isReroll ? sess.history.at(-1)?.id : null);
            const body = HordeWorldNarration.sensoryRequest(activeTextModel,
                (0, __hordeExtractPorts_____.worldOutputLanguageInstruction)(world), latestActionText, world, sess, perceivedScene, facts);
            body.max_tokens = Math.min(configuredGenLimit, body.max_tokens);
            if (Math.ceil(JSON.stringify(body).length / TOKEN_DIVIDER) + body.max_tokens + SAFETY_BUFFER <= CONTEXT_LIMIT) {
                turnCallAudit.sensoryCalls = 1;
                const result = await fetchWorldTurnJSON('resolvedIntentNarration', body, {
                    method: 'POST', signal: controller.signal, headers: { ...(0, __hordeExtractPorts_____.authHeaders)(),
                        'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.attributionHeaders)() } });
                if (!result.response.ok) throw HordeWorldModelClient.responseError(result.response, result.data);
                const choice = result.data?.choices?.[0];
                const text = HordeWorldNarration.observation((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(
                    choice?.message?.content || ''), visibleWorld, perceivedScene);
                if (!HordeWorldNarration.isWritingNote(text) && choice?.finish_reason !== 'length' && text.length >= 12 && text.length <= 2200 && !/[{}<>]/u.test(text)) {
                    compactScene = { protocol: 'scene_draft_v2', narrative: [{ id: 'view', text }],
                        actions: [{ request: latestActionText, kind: 'observation', status: 'resolved', response_id: 'view' }],
                        events: [], effects: {}, speech: [], commitments: [] };
                }
            }
        }
        if (!compactScene && availableTokens <= Math.max(requiredTokens, 256)) {
            const minimum = Math.ceil((fixedTokens + requiredTokens + 2048) / 1024) * 1024;
            const configured = `${configuredContext.toLocaleString()} tokens configured, ${CONTEXT_LIMIT.toLocaleString()} usable`;
            const suggestion = turnContextLimit({ contextSize: minimum }, activeTextModel) < minimum
                ? `Choose a model with at least ${minimum.toLocaleString()} tokens of context or shorten this scene's instructions.`
                : `Increase the budget to at least ${minimum.toLocaleString()} in World Studio → AI Configuration.`;
            throw new Error(`World Context Size is too small for this scene (${configured}). ${suggestion} No model request was sent.`);
        }

        let selectedHistoryIds = [];
        const historyToSend = HordeWorldTurnContext.history({
            history: sess.history, start: startIdx, budget: availableTokens, maxTurns: 5,
            onSelected: ids => { selectedHistoryIds = ids; },
            location: sess.playerLocation, locations: world.locations,
            text: (0, __hordeExtractPorts_____.canonicalMsgText),
            prepare: freakyWorldMacros ? prepareFreakyPresetHistory : null,
            injections: injectedHistory
        });

        const recentRecallContext = historyToSend.filter(message => message.role !== 'system')
            .slice(-3).map(message => message.content).join('\n');
        const selectedRecall = HordeWorldTurnContext.recall(
            sess.history.slice(0, startIdx + 1), archiveQuery, sess.playerLocation, 4500, selectedHistoryIds, {
                primaryQuery: latestActionText || userInput,
                recentContext: recentRecallContext,
                actorIds: [...new Set([...presentNPCs.map(npc => npc.id),
                    ...(0, __hordeExtractPorts_____.findReferencedWorldNpcs)(world, sess, `${userInput}\n${recentRecallContext}`).map(npc => npc.id)])],
                text: message => (0, __hordeExtractPorts_____.scrubNarrativeArtifacts)((0, __hordeExtractPorts_____.canonicalMsgText)(message))
            });
        systemPrompt = systemPrompt.replace(sceneRecall,
            HordeWorldTurnContext.sourceLinkedRecall(selectedRecall));
        if (turnCallAudit?.metrics) turnCallAudit.metrics.contextSources = {
            lore: relevantLore.length,
            locationDescription: String(promptLocationDescription || '').length,
            npcPerspectives: npcContext.length,
            ledgerAndArchive: ledgerPrompt.length - sceneRecall.length,
            memoryMatrix: memoryContext.length,
            sourceLinkedRecall: selectedRecall.length,
            recentHistory: historyToSend.reduce((sum, message) => sum + message.content.length, 0),
            schema: 0, sceneGuidance: 0
        };
        const messages = [
            { role: 'system', content: systemPrompt + finalMandate },
            ...historyToSend
        ];

        // Arrival facts are engine context, never part of the player's words.
        if (arrivalContext && messages.length > 0) {
            messages.push({ role: 'system', content: arrivalContext });
        }

        // If it's a special command (look/init/continue) that wasn't added to history, append it now
        if (command === "init" || command === "look" || command === "continue") {
            const mandate = command === "init" ? "Introduce the world and current scene."
                : command === "continue" ? "Continue the scene naturally from exactly where the narration left off. Do not repeat or summarize previous text."
                : arrivalPacing === 'familiar'
                    ? `A short arrival at ${locName}: one or two sentences, only new actionable detail; no repeated route description.`
                    : arrivalPacing === 'eventful'
                        ? `Show the immediate change at ${locName} and the choice it creates. Give it room if the stakes require it.`
                        : `Establish ${locName} and the immediate choices in a short paragraph.`;
            const proseStyle = command === 'look' ? 'Use the arrival pacing above with no OOC talk.' : 'Give rich narrative prose with no OOC talk.';
            messages.push({ role: 'user', content: `[MANDATE: ${proseStyle} ${sceneDrafts ? `Return narrative inside the ${sceneProtocol} tool, with actions:[] for this engine command.` : 'Separately submit the required commit_world_turn receipt, or its tagged fallback if tool calling is unavailable.'}]\n\n${mandate}` });
        }

        // Reroll Anti-Cache & Variance Directive
        if (isReroll) {
            messages.push({ role: 'system', content: `[REROLL] Generate a different narrative response while preserving the player's action and canonical state. Anti-Cache Seed: ${Math.random()}` });
        }

        if (controller.signal.aborted) throw controller.signal.reason;
        const configuredLocalIdleTimeout = worldTurnUsesLocalProvider ? (0, __hordeExtractPorts_____.localGenerationIdleTimeoutMs)() : 45000;
        // Both hosted and local turns use an idle timeout. Meaningful streamed
        // progress resets only this timer, never the five-minute turn limit.
        const armGenerationIdleTimeout = (overrideMs = configuredLocalIdleTimeout) => {
            if (timeoutId) clearTimeout(timeoutId);
            activeIdleTimeoutMs = Math.max(0, Number(overrideMs) || 0);
            if (!activeIdleTimeoutMs) {
                timeoutId = null;
                return;
            }
            timeoutId = setTimeout(() => {
                generationTimedOut = true;
                controller.abort();
            }, activeIdleTimeoutMs);
        };
        armGenerationIdleTimeout();

        const toolsConfig = [
        {
            type: "function",
            function: {
                name: "investigate_secret",
                description: "Call this when the player investigates, searches, or discovers a gated secret. This reveals the truth to the AI.",
                parameters: {
                    type: "object",
                    properties: {
                        label: { type: "string", description: "The unique ID/label of the secret (e.g. secret_wall)." }
                    },
                    required: ["label"]
                }
            }
        },
        {
            type: "function",
            function: {
                name: "commit_world_turn",
                description: "MANDATORY turn receipt. Propose actor-scoped events, assert the ending scene/cast, and submit persistent state updates. The engine validates every proposal before committing it.",
                parameters: {
                    type: "object",
                    properties: {
                        summary: { type: "string", description: "One factual sentence describing what actually completed this turn. Plans and attempts are not completed facts." },
                        scene: {
                            type: "object",
                            description: "Required ending-scene checksum. Assertions never move anyone; they are checked against committed events.",
                            properties: {
                                player_location_id: { type: "string", description: "Exact location ID where the player ends this response." },
                                player_location_changed: { type: "boolean" },
                                present_character_ids: { type: "array", items: { type: "string" }, description: "Complete list of NPC IDs physically present with the player at the end. Do not include absent, nearby, remembered, or merely mentioned characters." }
                            },
                            required: ["player_location_id", "player_location_changed", "present_character_ids"]
                        },
                        events: {
                            type: "array",
                            description: "Canonical events. Every physical or durable change needs an actor and completion status. 'toward', 'tries', plans and starts are intended/attempted/in_progress, never completed.",
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string" },
                                    type: { type: "string", enum: ["movement", "escort", "activity", "interaction", "outfit", "inventory", "condition", "time", "observation", "status", "relationship", "quest", "discovery", "environment", "dialogue", "other"] },
                                    actor_id: { type: "string", description: "Exact NPC ID, or 'player'. Required for actor actions. NPC movement can never move the player." },
                                    participants: { type: "array", items: { type: "string" } },
                                    status: { type: "string", enum: ["intended", "attempted", "in_progress", "completed", "cancelled", "failed"] },
                                    from_location_id: { type: "string" },
                                    to_location_id: { type: "string" },
                                    movement_mode: { type: "string", enum: ["voluntary", "forced", "carried", "vehicle", "fall", "teleport"] },
                                    explore: { type: "boolean", description: "NPC only: deliberate search into one adjacent unknown place." },
                                    caused_by_actor_id: { type: "string", description: "Required with a non-voluntary player movement." },
                                    activity: { type: "string" },
                                    action: { type: "string", description: "For escort events, join when an NPC explicitly agrees to accompany the player; leave when they stop." },
                                    target_id: { type: "string" },
                                    change: { type: "number" },
                                    label: { type: "string" },
                                    item: { type: "string" },
                                    outfit: { type: "string", description: "Required for an outfit event. Describe the resulting complete outfit in a concise phrase. If no outfit is established, invent one that fits the character, setting, weather and story; never leave blank." },
                                    condition: { type: "string", description: "Required for a condition event: exact lasting condition name. To remove one, copy an existing condition of that actor; loosening a tether alone does not remove cuffs." },
                                    minutes_elapsed: { type: "integer" },
                                    observation: { type: "string" },
                                    place_id: { type: "string", description: "For a verified told observation: exact ID of a place the NPC learns exists." },
                                    source_type: { type: "string", enum: ["witnessed", "told", "public", "suspected", "believed"] },
                                    source_npc_id: { type: "string" },
                                    confidence: { type: "number" },
                                    visibility: { type: "string", enum: ["public", "private"] },
                                    contradicted: { type: "boolean" },
                                    allowed_to_share: { type: "boolean" },
                                    next_status: { type: "string", enum: ["alive", "dead", "gone"], description: "Only for type status: NPC lifecycle (alive, dead or gone). Do not use status for an activity, pose, mood or temporary condition." },
                                    witnessed_by: { type: "array", items: { type: "string" }, description: "IDs of characters who directly witnessed this event. Include 'player' when applicable." },
                                    cause: { type: "string" },
                                    evidence: { type: "string", description: "Short phrase from the narrative proving this event; never dialogue speculation or a hypothetical." }
                                },
                                required: ["type", "status"]
                            }
                        },
                        entity_updates: {
                            type: "array",
                            description: "Ending state for relevant on-screen entities. location_id is an assertion only; movement must be an event.",
                            items: {
                                type: "object",
                                properties: {
                                    entity_id: { type: "string", description: "Exact NPC ID or 'player'." },
                                    location_id: { type: "string" },
                                    activity: { type: "string" },
                                    interacting_with: { type: "array", items: { type: "string" } },
                                    outfit: { type: "string", description: "Required for an outfit event. Describe the resulting complete outfit in a concise phrase. If no outfit is established and the scene establishes or changes clothing, invent one consistent with the character, setting, weather and story. Never leave this blank." },
                                    conditions: { type: "array", items: { type: "string" } }
                                },
                                required: ["entity_id", "location_id", "activity", "interacting_with"]
                            }
                        },
                        state_updates: {
                            type: "object",
                            description: "Specialized enabled-module updates using the established fields below. Movement never belongs here; express it as an actor-scoped movement event.",
                            additionalProperties: true
                        },
                        location_id: { type: "string", description: "DEPRECATED AND IGNORED. Never use this naked field. Player movement requires an events[] movement with actor_id='player'." },
                        time_skip_minutes: { type: "integer", description: "Advance the world clock by this many minutes (e.g. 480 for 8 hours of sleep, 60 for waiting an hour). Use this when the player's action explicitly takes a long time." },
                        stat_changes: { 
                            type: "object", 
                            description: "Changes to custom player stats. Positive for increase, negative for decrease.",
                            properties: (world.hudConfig?.stats || []).reduce((acc, s) => {
                                acc[s.id] = { type: "integer", description: `Change in ${s.name}` };
                                return acc;
                            }, {})
                        },
                        stat_change_cause: { type: "string", description: "Short factual cause for damage, healing, or another stat change; required when a vital stat may reach zero." },
                        capability_progress: {
                            type: "array",
                            maxItems: 10,
                            items: {
                                type: "object",
                                properties: {
                                    capability_id: { type: "string", description: "Exact selected skill, perk or flaw ID." },
                                    change: { type: "integer", minimum: -5, maximum: 5 },
                                    reason: { type: "string", description: "Concrete training, milestone or consequence that earned this change." }
                                },
                                required: ["capability_id", "change", "reason"]
                            },
                            description: "Change a selected capability rank only when this world's progression is enabled and the fiction explicitly earned it."
                        },
                        transactions: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    type: { type: "string", enum: ["buy", "sell"] },
                                    item: { type: "string" },
                                    quantity: { type: "integer", minimum: 1, maximum: 100 },
                                    price: { type: "number", description: "Price PER UNIT in the world's currency. REQUIRED unless this location has a defined market with this item in stock — without it a purchase cannot be settled and the money will not move." },
                                    location_id: { type: "string", description: "Market location. Omit to use the player's current location." }
                                },
                                required: ["type", "item", "price"]
                            },
                            description: "Authoritative purchases and sales — use this whenever money changes hands, from a corner-shop coffee to a warhorse. Give the price per unit; the engine atomically validates funds and ownership, deducts or credits currency, and moves the item. Never duplicate a settled transaction with inventory_add/remove or stat_changes."
                        },
                        checks: {
                            type: "array",
                            maxItems: 1,
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string" },
                                    label: { type: "string" },
                                    stat_id: { type: "string", description: "Optional roll-enabled ability/skill stat. Never use health, money, XP, level, stress or another resource unless the author explicitly marked it rollable." },
                                    capability_id: { type: "string", description: "Optional exact world capability ID or name from the player's selected skills, perks or flaws. The engine applies its authored modifier only when this player actually selected it." },
                                    difficulty: { type: "integer", minimum: 2, maximum: 30 },
                                    modifier: { type: "integer", minimum: -5, maximum: 5, description: "Situational modifier only." },
                                    success_text: { type: "string", description: "One player-facing, second-person consequence if the roll succeeds. Use you/your, not 'the player'. Prose only; never put summary inside on_success." },
                                    failure_text: { type: "string", description: "One player-facing, second-person consequence if the roll fails. Use you/your, not 'the player'. Prose only; never put summary inside on_failure." },
                                    failure_cost: {
                                        type: "object",
                                        properties: {
                                            stat_changes: { type: "object", additionalProperties: { type: "number" } },
                                            inventory_remove: { type: "array", items: { type: "string" } },
                                            time_skip_minutes: { type: "integer", minimum: 0, maximum: 14400 },
                                            condition: { type: "string" },
                                            cause: { type: "string" }
                                        }
                                    },
                                    on_success: {
                                        type: "object",
                                        additionalProperties: true,
                                        description: "Persistent updates applied only if this check succeeds. Use state-update fields such as inventory_add/remove, stat_changes, quests_update. A local authored check-unlockable exit may be opened with exit_unlocks:[{from_location_id,to_location_id}]. Never supply a roll."
                                    },
                                    on_failure: {
                                        type: "object",
                                        additionalProperties: true,
                                        description: "Persistent updates applied only if this check fails. Prefer this over failure_cost when the consequence includes quests, relationships, discoveries, identity, or other world state."
                                    }
                                },
                                required: ["label", "difficulty"]
                            },
                            description: "At most one authoritative check per turn. Put every result-dependent mutation inside on_success or on_failure; never place a completed consequence at the receipt top level."
                        },
                        player_condition_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    condition: { type: "string" },
                                    action: { type: "string", enum: ["add", "remove"] }
                                },
                                required: ["condition", "action"]
                            },
                            description: "Add or remove lasting player conditions and injuries. Incapacitated cannot be removed while vital health remains at zero."
                        },
                        outfit_update: { type: "string", description: "A short description of the player's current outfit (if it changed)." },
                        ledger_update: { type: "string", description: "One concise factual sentence for the long-term chronicle when this turn permanently changes canon. Include it alongside any other state changes. Omit for pure description, repetition, or small talk." },
                        npc_observations: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    npc_id: { type: "string" },
                                    observation: { type: "string", description: "A permanent fact this NPC has learned or witnessed." },
                                    source_type: { type: "string", enum: ["witnessed", "told", "public", "suspected", "believed"], description: "How the NPC knows this. Never mark hearsay as witnessed." },
                                    source_npc_id: { type: "string", description: "Who told them, when source_type is told." },
                                    confidence: { type: "number", description: "Confidence from 0 to 1." },
                                    visibility: { type: "string", enum: ["public", "private"] },
                                    contradicted: { type: "boolean" },
                                    allowed_to_share: { type: "boolean", description: "Whether this NPC may pass the fact on through gossip." }
                                }
                            },
                            description: "Update the persistent memory/observations of specific NPCs."
                        },
                        quests_update: { 
                            type: "array", 
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string", description: "Exact existing quest ID from PLAYER QUEST LEDGER. Omit only when creating a genuinely new quest." },
                                    title: { type: "string", description: "Stable player-facing quest title. Required for a new quest." },
                                    description: { type: "string", description: "What was asked, why it matters, and what success means." },
                                    giver: { type: "string", description: "NPC or faction that gave the quest, when applicable." },
                                    status: { type: "string", enum: ["active", "completed", "failed", "abandoned"] },
                                    completion_note: { type: "string", description: "Concise explanation of how the quest resolved." },
                                    objectives: {
                                        type: "array",
                                        description: "Structured objectives. Use exact objective IDs when updating. The engine automatically evaluates location, inventory, stat, secret, npc_status, and thread objectives.",
                                        items: {
                                            type: "object",
                                            properties: {
                                                id: { type: "string", description: "Exact existing objective ID. Omit when adding a new objective." },
                                                text: { type: "string", description: "Clear player-facing objective." },
                                                type: { type: "string", enum: ["manual", "location", "inventory", "stat", "secret", "npc_status", "thread"] },
                                                target: { type: "string", description: "Location/item/stat/secret/NPC/thread ID or exact name to observe." },
                                                expected: { type: "string", description: "Expected NPC status: alive, dead, or gone." },
                                                required: { type: "number", description: "Amount needed; defaults to 1." },
                                                current: { type: "number", description: "Absolute progress, normally only for a manual objective." },
                                                progress_change: { type: "number", description: "Incremental progress, normally only for a manual objective." },
                                                status: { type: "string", enum: ["active", "completed", "failed"] },
                                                optional: { type: "boolean" }
                                            }
                                        }
                                    },
                                    rewards: {
                                        type: "object",
                                        description: "Rewards promised by the quest. The engine grants these exactly once on completion.",
                                        properties: {
                                            items: { type: "array", items: { type: "string" } },
                                            stat_changes: { type: "object", additionalProperties: { type: "number" } },
                                            faction_reputation: {
                                                type: "array",
                                                items: {
                                                    type: "object",
                                                    properties: {
                                                        faction_id: { type: "string" },
                                                        change: { type: "number" }
                                                    },
                                                    required: ["faction_id", "change"]
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            description: "Create or update persistent player quests. Use exact IDs for existing quests; never duplicate a quest to change it."
                        },
                        npc_moves: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    npc_id: { type: "string", description: "ID or name of the NPC to move." },
                                    target_location_id: { type: "string", description: "ID of the destination location the NPC ends up in." },
                                    explore: { type: "boolean", description: "Only for deliberate exploration of a directly adjacent unknown place." },
                                    reason: { type: "string", description: "Optional: one short line on why they moved." }
                                },
                                required: ["npc_id", "target_location_id"]
                            },
                            description: "Move an NPC from wherever they are to another location. REQUIRED whenever you narrate a character arriving, entering, joining, or leaving the player's scene — otherwise the engine still believes they are elsewhere and the player's surroundings will show the room as empty."
                        },
                        access_grants: {
                            type: "array",
                            description: "A present NPC with entry permission gives or revokes a durable copy of that permission for another present NPC. The giver keeps their own right.",
                            items: { type: "object", properties: {
                                grantor_npc_id: { type: "string" }, recipient_npc_id: { type: "string" },
                                location_id: { type: "string" }, action: { type: "string", enum: ["grant", "revoke"] }
                            }, required: ["grantor_npc_id", "recipient_npc_id", "location_id", "action"] }
                        },
                        npc_status_changes: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    npc_id: { type: "string", description: "ID or name of the NPC." },
                                    status: { type: "string", enum: ["alive", "dead", "gone"], description: "'dead' = killed (permanent). 'gone' = left the world/region permanently. 'alive' = ONLY for an explicit resurrection/return story event." },
                                    cause: { type: "string", description: "One line: how it happened." }
                                },
                                required: ["npc_id", "status"]
                            },
                            description: "Call when an NPC dies or permanently departs. The engine removes them from schedules, scenes, and population — permanently."
                        },
                        threads_update: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string", description: "Stable id for the thread (e.g. 'thread_letter')." },
                                    text: { type: "string", description: "The open loop, phrased as a hook (e.g. 'The sealed letter from Mira remains unopened')." },
                                    status: { type: "string", enum: ["open", "resolved"], description: "Mark 'resolved' when the story answers it." }
                                },
                                required: ["id", "text"]
                            },
                            description: "Track dangling narrative threads — unopened letters, unanswered questions, promises made, mysteries glimpsed. Register hooks when they appear; resolve them when the story pays them off."
                        },
                        npc_goal_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    npc_id: { type: "string", description: "ID or name of the NPC." },
                                    goal: { type: "string", description: "Their current personal goal, born from the story so far (e.g. 'convince the player to leave town before the marshal arrives'). Empty string to clear a completed/abandoned goal." },
                                    motivation: { type: "string", description: "One line: WHY they want this. Optional." },
                                    steps: { type: "array", items: { type: "string" }, description: "Concrete stages the NPC can pursue off-screen." },
                                    progress_change: { type: "number", description: "Immediate progress change from -100 to 100 when the scene helps or hinders the goal." },
                                    deadline_in_turns: { type: "integer", description: "Turns remaining before failure. Use 0 to clear a deadline." },
                                    difficulty: { type: "integer", description: "0 easy to 100 extremely difficult." },
                                    autonomy: { type: "string", enum: ["paused", "low", "medium", "high"], description: "How aggressively this goal advances while the NPC is off-screen." },
                                    status: { type: "string", enum: ["active", "completed", "failed", "blocked"] }
                                },
                                required: ["npc_id", "goal"]
                            },
                            description: "Assign or update an NPC agenda. Structured steps and autonomy let it progress between scenes."
                        },
                        schedule_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    npc_id: { type: "string" },
                                    replace: { type: "boolean", description: "Replace the timeline schedule; false appends/overwrites matching times." },
                                    reason: { type: "string", description: "Why the routine changed." },
                                    blocks: {
                                        type: "array",
                                        items: {
                                            type: "object",
                                                properties: {
                                                    time: { type: "string", description: "24-hour HH:MM." },
                                                    location_id: { type: "string" },
                                                    activity: { type: "string" },
                                                    days: { type: "array", items: { type: "string" }, description: "Optional weekday names, 'weekday', or 'weekend'. Omit for every day." }
                                            },
                                            required: ["time", "location_id"]
                                        }
                                    }
                                },
                                required: ["npc_id", "blocks"]
                            },
                            description: "Change an NPC's daily or weekly routine for this timeline when story events alter their plans."
                        },
                        world_events: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string", description: "Stable event id; reuse it to update/cancel." },
                                    title: { type: "string" },
                                    description: { type: "string" },
                                    status: { type: "string", enum: ["scheduled", "cancelled"] },
                                    urgent: { type: "boolean", description: "True only for a deadline or threat the player has learned about. It appears as a visible stake until resolved; reuse this event id to cancel it when the player's choice averts it. A warning is not proof that its threatened outcome will occur." },
                                    resolution: { type: "string", description: "When cancelling an already-triggered warning, state the specific observed outcome that resolved it. Cancelling a reminder without evidence leaves the reached-deadline consequence open." },
                                    resolution_event_id: { type: "string", description: "ID of a completed, evidenced event in this same receipt proving a later resolution of a reported warning." },
                                    due_in_turns: { type: "integer" },
                                    due_in_minutes: { type: "integer" },
                                    repeat_every_turns: { type: "integer" },
                                    repeat_every_minutes: { type: "integer" },
                                    location_id: { type: "string" },
                                    condition_on_trigger: { type: "string", description: "Persistent location condition created when it fires." },
                                    condition_duration_turns: { type: "integer" },
                                    faction_id: { type: "string" },
                                    influence_change: { type: "number" }
                                }
                            },
                            description: "Schedule, revise, repeat, or cancel future developments. They fire on later player turns. Register a concrete player-known urgent deadline here, and cancel or revise that SAME id when choices change the outcome."
                        },
                        location_state_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    location_id: { type: "string" },
                                    set_conditions: { type: "array", items: { type: "string" } },
                                    add_conditions: { type: "array", items: { type: "string" } },
                                    remove_conditions: { type: "array", items: { type: "string" } },
                                    condition_duration_turns: { type: "integer" },
                                    control_faction_id: { type: "string", description: "Faction id/name, or empty to clear control." },
                                    resource_changes: { type: "object", additionalProperties: { type: "number" } }
                                },
                                required: ["location_id"]
                            },
                            description: "Persist concrete conditions, resources, and territorial control at locations."
                        },
                        npc_relationship_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    source_npc_id: { type: "string" },
                                    target_npc_id: { type: "string" },
                                    change: { type: "number", description: "-30 to +30." },
                                    label: { type: "string", description: "e.g. allies, rivals, family, suspicious." },
                                    reason: { type: "string" }
                                },
                                required: ["source_npc_id", "target_npc_id"]
                            },
                            description: "Track relationships between NPCs, not just their feelings toward the player."
                        },
                        faction_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string" },
                                    name: { type: "string" },
                                    reputation_change: { type: "number" },
                                    influence_change: { type: "number" },
                                    resources_change: { type: "number" },
                                    goal: { type: "string" },
                                    goal_progress_change: { type: "number" },
                                    status: { type: "string", enum: ["active", "weakened", "defeated", "disbanded"] },
                                    territory_add: { type: "array", items: { type: "string" } },
                                    territory_remove: { type: "array", items: { type: "string" } },
                                    relations: {
                                        type: "array",
                                        items: {
                                            type: "object",
                                            properties: {
                                                faction_id: { type: "string" },
                                                change: { type: "number" }
                                            },
                                            required: ["faction_id", "change"]
                                        }
                                    }
                                }
                            },
                            description: "Create and evolve organizations, territory, resources, alliances, rivalries, and objectives."
                        },
                        economy_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    location_id: { type: "string" },
                                    item: { type: "string" },
                                    quantity_change: { type: "number" },
                                    set_quantity: { type: "number" },
                                    price: { type: "number" },
                                    regen_per_turn: { type: "number" },
                                    max_quantity: { type: "number" }
                                },
                                required: ["location_id", "item"]
                            },
                            description: "Change local stock, scarcity, prices, and turn-based replenishment."
                        },
                        player_identity_update: {
                            type: "object",
                            properties: {
                                role: { type: "string", description: "Current occupation or social role, when it actually changed." },
                                social_rank: { type: "string", description: "Current social rank: peasant, citizen, outlaw, knight, noble, royalty, sovereign, etc." },
                                title: { type: "string", description: "Current formal title. Use an empty string when a title was explicitly lost or renounced." },
                                legal_status: { type: "string", description: "Current legal standing in the relevant jurisdiction: free, wanted, pardoned, imprisoned, protected, and so on." },
                                faction_id: { type: "string", description: "Exact faction ID newly joined or owed allegiance to; empty string for no allegiance." },
                                privileges_add: { type: "array", items: { type: "string" } },
                                privileges_remove: { type: "array", items: { type: "string" } },
                                obligations_add: { type: "array", items: { type: "string" } },
                                obligations_remove: { type: "array", items: { type: "string" } },
                                holdings_add: { type: "array", items: { type: "string" } },
                                holdings_remove: { type: "array", items: { type: "string" } },
                                heat_change: { type: "number", description: "Change in law-enforcement attention, -100 to +100." },
                                crime: { type: "string", description: "A concrete new alleged or proven offense to remember." },
                                reason: { type: "string", description: "Required factual reason for the durable status change." }
                            },
                            required: ["reason"],
                            description: "Persist a genuine change in the player's social identity: promotion, title, allegiance, outlawry, pardon, inheritance, loss of property, abdication, vows or duties. Do not use for disguise, aspiration, rumor, temporary scene roles, or an action that has not completed."
                        },
                        player_preference_updates: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    key: { type: "string" },
                                    value: { type: "string" },
                                    confidence: { type: "number" },
                                    source: { type: "string" }
                                },
                                required: ["key", "value"]
                            },
                            description: "Record explicit or strongly demonstrated play preferences. Never use this to railroad the player."
                        },
                        npc_disposition_changes: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    npc_id: { type: "string", description: "ID or name of the NPC whose feelings changed." },
                                    change: { type: "integer", description: "Shift in disposition toward the player, -20 to +20. Small for words, larger for deeds." },
                                    reason: { type: "string", description: "One short sentence: why their feelings shifted." }
                                },
                                required: ["npc_id", "change"]
                            },
                            description: "Call when the player's words or actions meaningfully change how an NPC feels about them (kindness, betrayal, gifts, threats, saving their life...)."
                        },
                        npc_introduced: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string", description: "Stable unique ID for this new NPC; use the same ID in the scene checksum and entity_updates." },
                                    name: { type: "string", description: "Name of the newly introduced character." },
                                    description: { type: "string", description: "A short physical description of the character." },
                                    persona: { type: "string", description: "Their personality, voice, and motivations — REQUIRED if this character will speak or recur. Without it they will be a cardboard extra." },
                                    home_location: { type: "string", description: "Where they LIVE or are usually found — ONLY if the narrative establishes it. Omit for travelers/strangers." }
                                },
                                required: ["name"]
                            },
                            description: "Any NEW characters/NPCs you just spontaneously introduced in the scene. Provide their name and a short physical description."
                        },
                        location_introduced: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    id: { type: "string", description: "Stable new location ID used by movement events in this same receipt." },
                                    name: { type: "string", description: "Name of the new location." },
                                    description: { type: "string", description: "What the player sees there." },
                                    region: { type: "string", description: "Region/district it belongs to, if any." },
                                    connects_to: { type: "string", description: "Name of the EXISTING location it connects to (defaults to the current location)." },
                                    map_type: { type: "string", enum: ["region", "route", "building", "outdoor", "room", "area"], description: "Optional semantic map role. The engine auto-detects it when omitted." },
                                    parent_location_id: { type: "string", description: "Existing building/area this location is inside or attached to." },
                                    floor: { type: "string", description: "Optional floor or level, e.g. ground, 2, basement." }
                                },
                                required: ["name"]
                            },
                            description: "Any NEW place the narrative visits that is NOT in the location manifest. The engine registers it and links exits both ways — then you can move the player there with location_id in the same call."
                        }
                    },
                    required: ["scene", "events", "entity_updates"]
                }
            }
        }];

        const worldStateTool = toolsConfig.find(tool => tool.function?.name === 'commit_world_turn');
        const worldStateProperties = worldStateTool.function.parameters.properties;
        if (resolveFirst) {
            worldStateProperties.action_resolution = {
                type: 'object',
                description: 'Required answer to the CURRENT player action. This outcome is committed before final player-facing narration.',
                properties: {
                    kind: { type: 'string', enum: ['physical', 'speech', 'question', 'observation', 'travel', 'wait', 'other'], description: 'Classify what the player actually did. A request or permission for an NPC to do something is speech, not a completed physical action by the player.' },
                    status: { type: 'string', enum: ['resolved', 'answered', 'attempted', 'pending_check', 'blocked', 'needs_clarification'] },
                    outcome: { type: 'string', description: 'One concrete player-facing sentence beginning with the observed consequence, NPC answer, obstacle, or unresolved check. Do not begin with the player’s words or restate what they attempted; never write “the player”.' }
                },
                required: ['kind', 'status', 'outcome']
            };
            worldStateTool.function.parameters.required.push('action_resolution');
        }
        worldStateTool.function.description = `MANDATORY canonical receipt for every response. Propose actor-scoped events, complete ending scene/cast, entity activity, and enabled module updates (${(0, __hordeExtractPorts_____.WORLD_RULE_MODULE_KEYS).filter(key => ruleModules[key]).join(', ') || 'narrative core only'}).`;
        const removeToolFields = fields => fields.forEach(field => delete worldStateProperties[field]);
        // Actorless legacy mutations are intentionally absent from the public
        // contract. Their replacements live in events[] and are validated by
        // the canonical reducer.
        removeToolFields(['location_id', 'npc_moves', 'outfit_update', 'inventory_add',
            'inventory_remove', 'player_condition_updates']);
        if (!ruleModules.stats) removeToolFields(['stat_changes', 'stat_change_cause']);
        if (!(0, __hordeExtractPorts_____.normalizeWorldCapabilities)(world).progression.enabled) removeToolFields(['capability_progress']);
        if (!ruleModules.inventory) removeToolFields(['inventory_add', 'inventory_remove']);
        if (!ruleModules.commerce) removeToolFields(['transactions']);
        if (!ruleModules.checks) removeToolFields(['checks']);
        if (!ruleModules.conditions) removeToolFields(['player_condition_updates']);
        if (!ruleModules.quests) removeToolFields(['quests_update']);
        if (!ruleModules.relationships) removeToolFields(['npc_relationship_updates', 'npc_disposition_changes']);
        if (!ruleModules.schedules) removeToolFields(['schedule_updates']);
        if (!ruleModules.livingWorld) {
            removeToolFields(['npc_goal_updates', 'world_events', 'location_state_updates', 'faction_updates', 'player_preference_updates']);
        }
        if (!ruleModules.commerce && !ruleModules.livingWorld) removeToolFields(['economy_updates']);

        const failureCostProperties = worldStateProperties.checks?.items?.properties?.failure_cost?.properties;
        const checkSchema = worldStateProperties.checks;
        if (checkSchema) {
            checkSchema.description = diceConfig.resolution === 'player'
                ? `Request a d${diceConfig.sides} check only when failure is meaningfully possible. End the prose at the moment of uncertainty; the player rolls and the next turn narrates the locked result. Put prose-only consequences in success_text/failure_text, never in on_success/on_failure.`
                : `Request an authoritative d${diceConfig.sides} check. The engine rolls and persists it; never invent a roll value. Put prose-only consequences in success_text/failure_text, never in on_success/on_failure.`;
            const difficultySchema = checkSchema.items?.properties?.difficulty;
            if (difficultySchema) difficultySchema.maximum = diceConfig.sides + 10;
        }
        if (failureCostProperties) {
            if (!ruleModules.stats) delete failureCostProperties.stat_changes;
            if (!ruleModules.inventory) delete failureCostProperties.inventory_remove;
            if (!ruleModules.conditions) delete failureCostProperties.condition;
        }
        const questRewardProperties = worldStateProperties.quests_update?.items?.properties?.rewards?.properties;
        if (questRewardProperties) {
            if (!ruleModules.inventory) delete questRewardProperties.items;
            if (!ruleModules.stats) delete questRewardProperties.stat_changes;
            if (!ruleModules.relationships && !ruleModules.livingWorld) delete questRewardProperties.faction_reputation;
        }

        const modelId = world.model || (0, __hordeExtractPorts_____.state).globalSettings.defaultModel;
        if (npcDialogueCompiledDraft && effectiveKernel.serverBindings) {
            const people = (0, __hordeExtractPorts_____.worldResolvedIntentPeople)(world, canonicalSess, sess,
                latestActionText, isReroll ? canonicalSess.history.at(-1)?.id : null);
            const target = HordeWorldTurnContext.conversationTarget(turnPreflight.intent, npcDialogueCompiledDraft, people);
            if (target) {
                const [response] = await askPresentPeople('dialogueReply', modelId, latestActionText, [target.person]);
                if (response) {
                    dialogueDisplay = HordeWorldNarration.displayReply(response);
                    target.action.response.push(response);
                    target.action.status = target.action.kind === 'question' ? 'answered' : 'resolved';
                    resolvedIntentDraft = npcDialogueCompiledDraft;
                    npcDialogueCompiledDraft = null;
                    turnCallAudit.authoredDialogue = target.person.id;
                }
            }
        }

        // Keep an input-only compatibility adapter for older provider output.
        // The new public contract has no model-authored ending checksum.
        const legacyWorldTool = JSON.parse(JSON.stringify(worldStateTool));
        const serverBoundTurns = linkedWorldTurn && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).serverBindings;
        const checkRuleGuide = serverBoundTurns && gameRules.universalChecks?.enabled === true
            ? (gameRules.universalChecks.rules || [])
                .filter(rule => !rule.match?.requestIncludes || String(latestActionText || userInput)
                    .toLocaleLowerCase().includes(rule.match.requestIncludes.toLocaleLowerCase()))
                .map(rule => ({ id: rule.id, name: rule.name, match: rule.match,
                    ...(rule.when ? { when: rule.when } : {}),
                    values: rule.values, difficulty: rule.difficulty,
                    ...(rule.random ? { random: rule.random } : {}),
                    results: rule.results.map(result => ({ id: result.id, kind: result.kind,
                        minMargin: result.minMargin, allowed_effects: result.effects || [] })) }))
            : [];
        const worldEffectCapability = sceneDrafts ? HordeEffectRegistry.capabilities({
            protocol: sceneProtocol,
            executionMode: sceneProtocol === 'scene_draft_v3' ? 'linked' : 'legacy',
            legacySchemas: worldStateProperties,
            intentionallyEffectFree: (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).effectMode === 'effect_free'
        }) : null;
        if (sceneDrafts) {
            worldStateTool.function.parameters = HordeWorldSceneDraft.schema(worldStateProperties, sceneProtocol,
                { input: latestActionText || userInput, commitments: sess.scheduledEvents || [],
                    location: sess.playerLocation, now: currentTotalMinutes, plannedWait: draftPlannedWait,
                    allowFutureResolutions: serverBoundTurns,
                    linkedRequired: sceneProtocol === 'scene_draft_v3', capability: worldEffectCapability });
            worldStateTool.function.description = 'Submit one provisional scene draft with narrative and proposed changes. The engine builds the final receipt and ending scene.';
        }
        let sceneDraftFieldGuide = sceneDrafts
            ? `\n[SCENE DRAFT FIELD GUIDE — authoritative for this world]\nTop level: ${Object.keys(worldStateTool.function.parameters.properties).join(', ')}.\neffects may contain only these enabled fields: ${Object.keys(worldStateTool.function.parameters.properties.effects.properties).join(', ') || '(none)'}. Use effects:{} if there is no lasting change.\nAn event uses only these fields: ${Object.keys(worldStateTool.function.parameters.properties.events.items.properties).join(', ')}. Always give its type, actor_id, status and passage_id; include action/item for a transfer, from_location_id/to_location_id for a mapped move, outfit for a clothing change. Use exact IDs from WORLD LORE. Never create a new field to describe an action; use narrative for appearance and non-durable detail.`
            : '';
        if (linkedWorldTurn) sceneDraftFieldGuide = '\nKeep top-level effects:{}; attach each technical change to exactly one action_id. Events and action-result passages copy that action_id exactly.';
        const canonicalSceneSchema = sceneDrafts ? (0, __hordeExtractPorts_____.safeJsonClone)(worldStateTool.function.parameters) : null;
        if (serverBoundTurns) {
            worldStateTool.function.parameters = HordeWorldTurnBinding.schema(canonicalSceneSchema,
                { allowCommitments: ruleModules.livingWorld,
                    requireRequest: !!latestActionText?.trim()
                        && !HordeWorldSceneDraft.simpleRequest(latestActionText) });
            sceneDraftFieldGuide = '\nEach event belongs to its containing response. Omit empty optional collections. The supported typed effect fields and their constraints are in the supplied schema.';
        }

        // Tool calling across OpenAI-compatible providers is not uniform. Give
        // every action turn an explicit textual emergency channel from turn
        // one; proper tool callers still use the tool, while a tool-shy model
        // no longer gets two free turns in which state silently disappears.
        const knownToolShy = Array.isArray((0, __hordeExtractPorts_____.state).globalSettings.toolShyModels)
            && (0, __hordeExtractPorts_____.state).globalSettings.toolShyModels.includes(modelId);
        // A normal player action cannot finish without a state receipt. When
        // no gated secret needs a preliminary investigate_secret call, ask a
        // capable provider for that exact tool rather than leaving it on auto.
        // The creative prose is requested separately after the receipt lands.
        const receiptFirstToolCall = (resolveFirst || sceneDrafts) && turnProvider === 'openrouter'
            && !currentSecrets.some(secret =>
            !Array.isArray(sess.revealedSecrets) || !sess.revealedSecrets.includes(secret.label));
        const escapeHatch = `\n\n[TURN RECEIPT DELIVERY FAILSAFE]\nUse commit_world_turn as a real tool call. If and only if this provider cannot emit that tool call, append exactly one block at the end instead:\n<world_turn_receipt>{"scene":{"player_location_id":"${sess.playerLocation}","player_location_changed":false,"present_character_ids":[]},"events":[],"entity_updates":[],"state_updates":{}${resolveFirst ? ',"action_resolution":{"kind":"other","status":"needs_clarification","outcome":"The action needs one more detail before the world can respond."}' : ''}}</world_turn_receipt>\nThe receipt is mandatory even when nothing changes. Fill it with the same actor-scoped events, full ending cast and updates you would have sent to the tool. Never send both a successful tool call and the tagged block.${resolveFirst ? '\nBefore any final scene is shown, decide how the current player action resolves. Put that concrete disposition in action_resolution. A physical success needs a completed player event or check; a risky unresolved attempt needs a check or an actor-scoped attempt. A question or speech act can be answered without changing durable state. Your initial prose, if any, is a PRIVATE draft; the engine will request final prose only after accepting the receipt.' : ''}${knownToolShy ? '\nThis model has previously failed to deliver tool calls, so use the tagged receipt rather than dropping state.' : ''}`;
        const lastSystem = [...messages].reverse().find(entry => entry.role === 'system');
        let draftInstruction = `[SCENE DRAFT V2]\nUse commit_world_turn with protocol:"scene_draft_v2". Return narrative as ordered {id,text} passages and its small proposed changes together. Write each passage only once. Keep narrative to 1–3 short passages (about 150 words total unless the player explicitly asks for detail). Begin with the result or NPC response, not a recap of the input. Give concrete new information; avoid repeating mannerisms or padding. Stop before the next unrequested player decision. Actions use response_id; events, speech, commitments and resolutions use passage_id. IDs refer to those passages; never duplicate quotations. No separate receipt or ending cast. Treat the player's instruction as a goal: attempt its necessary feasible steps in order without asking the player to repeat obvious steps. Use actions to cover the full request in order, with response_id referencing the passage answering each step. If a step is blocked, explain the actual obstacle and keep already verified steps; never claim success for a step the engine did not commit. For a question, provide the answer or explicit refusal/deferral. Declare durable speech in speech (speaker, listeners, passage_id); mere claims are not objective truth. Every newly stated deadline MUST have a commitments entry with an absolute world day and minute_of_day, a stable ID and its passage_id. Do not put deadlines only in dialogue or ledger text. Never re-arm an old commitment just by mentioning it. Effects contain only changed enabled-module fields. All completed transfers/movement/conditions need actor-scoped events. Use only people present in the authored world or explicitly introduced by the player; do not invent convenient role NPCs such as a porter, guard, servant or helper. Background crowds may be scenery only, not actors or speakers. A request or permission for an NPC to perform an action is the player's speech act; classify it as speech/question and do not claim the player completed a physical action. Add effects.npc_introduced only when the player explicitly introduces or requests a new person or authored world data requires it. New locations require an ID and a registered connection; do not register a place merely mentioned in dialogue. Speech alone needs speech entries, not duplicate events; speech is NOT an event type. A check uses effects.checks and stops the draft before its unresolved outcome. The engine owns dice, time arithmetic, receipts and ending cast. Do not rewrite existing state.\nMovement: an invitation, agreement to a tour, or plan to travel is not a completed move. Keep the player at the current location unless their input names a destination and the engine has authorized that route. Never move an NPC to an unknown, denied, locked, or disconnected place. If travel is only proposed, answer at the current place and offer the next step; omit movement events and arrival claims.${sceneDraftFieldGuide}\nCurrent day: ${days}; minute of day: ${hours24 * 60 + mins}.\nExact player request to cover: ${JSON.stringify(latestActionText || '')}\nFor look/init/continue use actions:[]; establish the requested scene without inventing a player action.\nIf tools are unavailable, enclose the SAME draft in <world_turn_receipt> tags. Do not also emit a legacy receipt.`;
        const resolutionGuidance = sceneProtocol === 'scene_draft_v3'
            && !worldStateTool.function.parameters.properties.resolutions
            ? 'No commitment can be resolved at this location in this turn; omit resolutions entirely. A distant deadline remains unresolved until witnessed.'
            : 'Only resolve a listed commitment when needsResolution is true, or when a completed time event in this draft reaches its exact dueMinute. A resolution needs a separate completed, evidenced consequence event at event_index, grounded in the same narrative passage; a time event alone is not that consequence. Otherwise omit resolutions entirely. Show an observed consequence for every needsResolution commitment. A distant deadline\'s outcome remains unknown until observed; do not invent remote harm.';
        if (sceneDrafts && !linkedWorldTurn) messages.push({ role: 'system', content:
            'EVENT TYPE CONTRACT: events[].type must be exactly one of movement, escort, activity, interaction, outfit, inventory, condition, time, observation, status, relationship, quest, discovery, environment, dialogue, other. Never invent door, lock, open, close, travel, speech, gain, take, or posture event types. events[].status is progress (intended, attempted, in_progress, completed, cancelled, failed). Type status is only for NPC lifecycle and requires next_status: alive, dead or gone; never use it for activity, pose, mood or temporary condition. Walking up to someone in the same mapped place and showing an already held object are local interactions, not a place change or lifecycle status. A pose or gesture within the same room belongs in narrative; if a completed pose must remain as the NPC’s current state, use type activity with actor_id, status:completed and activity describing the pose. Use dialogue for speech. For item transfers use type inventory with action add/gain/take/remove/lose/consume/give/drop. Precommitted player key-door opening and re-locking are already handled by the engine; a check-unlocked passage uses effects.exit_unlocks only inside the successful check.' });
        if (sceneDrafts) messages.push({ role: 'system', content:
            'CONDITION EVENT RULE: Use type:"condition" only for a named lasting condition, with condition:"exact name". To remove one, copy the actor’s currently recorded condition label. Loosening a tether while cuffs remain is a completed physical interaction and possibly a changed activity, not proof that the restrained condition or cuffs ended. Do not invent a condition name or silently free the person.' });
        if (sceneDrafts) messages.push({ role: 'system', content:
            'PLAYER SPEECH VS ACTION: An unquoted line addressed to an NPC can be spoken dialogue or an instruction to that NPC. For example, “It is time to proceed, girl” is speech/request, not proof that the player physically moved or escorted her. Classify it as speech/question and narrate only the NPC response. Claim a completed physical action only when the player explicitly says they performed that action.\n' + (0, __hordeExtractPorts_____.WORLD_PLAYER_INPUT_NOTATION) });
        if (linkedWorldTurn) messages.push({ role: 'system', content:
            serverBoundTurns
                ? 'ACTION COVERAGE: Respond to the complete player message. For multiple independent actions, include nonoverlapping contiguous request excerpts in order, with no omitted or repeated words. A pure gesture uses kind gesture, response and effects:[]; a spoken line uses speech/question. Do not invent mechanics to justify a reaction. Every response and its events belong inside their action. Do not echo the player input in the prose.'
                : 'LINKED ACTION COVERAGE: For compound input, every action must include request copied from its own contiguous part of the player text. Split independently executable steps into separate actions in the player’s order; never omit or merge a step to avoid the request field. A completed nonpersistent physical interaction without a lasting world change needs one completed player interaction event with the same action_id and passage_id as its response. Lasting changes still require supported action_effects. A spoken line needs only its linked response passage when nothing changes.' });
        if (linkedWorldTurn) messages.push({ role: 'system', content:
            `SPEECH EVENT CONSISTENCY: A player message enclosed entirely in quotation marks is spoken dialogue. Classify its action as speech or question. A response suffices when the exchange changes no lasting world state; events may be empty. Never label a pause, expression, tone, spoken assertion or request as a completed movement, inventory, outfit, condition, relationship, time or NPC lifecycle event. Declare one of those events only with a matching executable ${serverBoundTurns ? 'effects' : 'action_effects'} operation and a real change allowed by world rules.` });
        if (sceneDrafts) {
            for (const message of messages) {
                if (message.role !== 'system') continue;
                const start = message.content.indexOf('[ENGINE MANDATE: CANONICAL TURN COMMIT]');
                const end = message.content.indexOf('[LOCATION MANIFEST', start);
                if (start >= 0 && end > start) message.content = message.content.slice(0, start) + message.content.slice(end);
            }
        }
        if (sceneDrafts) draftInstruction = draftInstruction.replace(
            'Every newly stated deadline MUST have a commitments entry with an absolute world day and minute_of_day, a stable ID and its passage_id. Do not put deadlines only in dialogue or ledger text.',
            'Only an explicitly agreed future deadline with a stated time gets a commitments entry with its supported absolute world day and minute_of_day, stable ID and passage_id. Wishes, offers and open-ended plans stay in dialogue and do not create scheduled events.');
        if (sceneDrafts && sceneProtocol === 'scene_draft_v3') {
            draftInstruction = draftInstruction.replaceAll('scene_draft_v2', sceneProtocol).replace('[SCENE DRAFT V2]', '[SCENE DRAFT V3]');
            const compactRules = '\nEmpty events, effects, speech and commitments may be omitted. Use resolutions only when the schema offers reachable IDs; otherwise omit it. For exactly one simple action, omit actions[0].request: the engine supplies the original input. Compound requests require explicit contiguous request excerpts covering every step. Gestures, approaching a present person and showing an already held item in this room need no movement or transfer event. Escort records an NPC voluntarily joining or leaving as a continuing follower; its actor_id is the NPC, never player. Taking or dragging someone to a named room is a joint trip, not an escort join. If the engine already moved both people, narrate that result without duplicate movement or escort events. An NPC does not follow the player into a new room merely because the player moved; narrate an NPC arrival only with that NPC’s validated movement effect and event. Player speech can be heard at the origin before departure without moving the listener. Never use duplicate JSON keys.';
            draftInstruction = draftInstruction.replace('\nCurrent day:', compactRules + '\nCurrent day:');
        }
        if (linkedWorldTurn) draftInstruction = `[LINKED SCENE DRAFT V3]\nUse the existing commit_world_turn call with protocol:"scene_draft_v3". Interpret the whole player input once. Return ordered narrative passages, actions, events and typed action_effects in that same response. Every action has a unique lowercase action_id; its response_id names a passage carrying the same action_id. Every event carries its causing action_id. Use depends_on only with an earlier action_id and one confirmed outcome: succeeded, failed or blocked. Pending checks never release another action; stop before a check result and use the normal continuation flow. State conditions read registered facts. Each action_effects field contains only the typed operations exposed by this schema. Use exact IDs from World lore. Unknown technical changes cannot be committed. A completed action must have its technical changes in action_effects; failed or blocked steps describe the obstacle without claiming a state change. A later step may depend on failure or a confirmed world fact. Show already successful steps even if a later step fails. Do not invent people, places, items, routes, capabilities, door access, or property names. Classify every requested mapped place change as kind travel, including an attempt that may be blocked; the engine decides the result from the current World state. Movement is one mapped edge per actor_move; use several actions for a multi-stage route. A named companion moves through companion_ids or an established follower relation. Door states use interactable_transition, including existing key and access rules. New entities and locations must be explicitly introduced before later actions reference them. Speech and nonpersistent gestures may have no technical effect. Do not duplicate changes in top-level effects, which must be {}. Keep the narrative concise and consistent with the proposed outcomes. The engine validates and may reject the entire draft; this text is private until durable commit.${sceneDraftFieldGuide}\nCurrent day: ${days}; minute of day: ${hours24 * 60 + mins}.\nExact player request to cover: ${JSON.stringify(latestActionText || '')}\nIf tools are unavailable, enclose the same complete draft in <world_turn_receipt> tags.`;
        if (linkedWorldTurn) draftInstruction += '\nA completed momentary physical interaction with no lasting effect still needs an actor-scoped completed interaction event linked to its action and passage. If completion is uncertain, mark only that step attempted or needing clarification; do not claim success in prose without the event.';
        if (linkedWorldTurn) draftInstruction += '\nFor a player speech action, include the actual spoken words in its response text and a speaker:player speech attribution. An unquoted multi-sentence declaration is one utterance; preserve every spoken clause verbatim without treating its claims as true world facts. An NPC reply alone does not certify that the player spoke. Every speech quote must occur verbatim in its own response text; use separate speech entries for separated quotations.';
        if (serverBoundTurns) draftInstruction = `[SERVER-BOUND SCENE DRAFT]\nReturn protocol:"scene_draft_v3" and actions. Interpret the whole player message. Put the NPC/world response inside each action.response, not in a separate passage table. Use effects:[] for dialogue or gestures with no lasting change. Use kind gesture for a nonpersistent bodily expression, never for travel, item transfers, door changes or lasting conditions. Each real change must use a supported typed effect and match the prose. For compound actions, keep their order and cover every request; depends_on uses an earlier zero-based action_index and succeeded/failed/blocked. A single player attempt has one actual outcome in this draft; possible alternatives are not additional completed actions. If a registered check is required, propose one pending_check action with its checks effect and stop before its outcome. An NPC's answer belongs in the action response or a justified world reaction. Preserve successful earlier steps when later steps fail; stop before a pending check result. Do not narrate an unrequested player decision. Autonomous NPC reactions and movements use reactions, with their own actual effects and events; never attribute an NPC action to the player. Use only known actors, items, routes and capabilities or their explicit introduction operations. No generated action or passage IDs. Keep prose concise and character-appropriate. Quests and timed obligations require actual player authorization and supporting evidence; ordinary dialogue never requires them.\n${sceneDraftFieldGuide}\nCurrent day: ${days}; minute of day: ${hours24 * 60 + mins}.`;
        if (linkedWorldTurn) draftInstruction += '\nSTATE/OUTCOME/EFFECT CONTRACT: state_conditions[].fact is only one registered read-only name: actor_at, has_item, interactable_state, condition, relation. Put an exact subject_id, operator and value in separate fields. Never put a sentence, an intended action, consent, resistance or success in fact. For a requested companion, guide, pull or push, let the NPC agree, refuse or resist in the response. A physical attempt to drag, push or carry someone is distinct from an invitation: decide contact, condition, resistance and feasibility from the current scene; refusal alone does not determine physical success or failure. If existing RPG checks are needed, use their normal pending-check flow before committing movement. An attempt that does not move anyone uses status attempted, no actor_move and no completed movement event; narrate the concrete reaction. Only a completed mapped move uses actor_move with a matching completed movement event for each moved actor. Use companion_ids for a joint move only after consent or a physically successful transport outcome; an incapacitated person may be carried without consent if feasible. A new ongoing follower relation needs its supported status effect and escort event. Do not infer arrival from an invitation or from a started journey. Keep actions and reactions concise; cover compound requests with ordered contiguous request excerpts.';
        if (linkedWorldTurn) draftInstruction += '\nATTEMPT AND REACTION: The player input states an attempt or request, never guarantees its outcome. state_conditions test facts that already exist before an action; do not use them to express a hoped-for result or an NPC decision made in this turn. In particular, picking up an item must not require has_item for the item being picked up; a completed pickup uses item_transfer and a matching completed inventory event, while a failed pickup has neither transfer nor success claim. Ordinary scenery may exist without a registered item record: a chair can be bumped into or stumbled over without creating or transferring an item. For a completed momentary physical occurrence with no lasting change, use a completed player interaction event linked to its response passage; do not add item_transfer or invent a registered object. Put an NPC reply in the linked passage or a separate reaction. For a physical attempt involving an NPC, describe the NPC\'s specific observed response when the scene supports one, such as stepping away, bracing, stumbling, resisting or cooperating; vary it with that NPC\'s character and circumstances. Do not merely repeat the player\'s intended action, and do not invent consent or refusal to satisfy a validator. An unsuccessful physical attempt uses status attempted, no lasting effect and no completed player interaction or state event. A completed local interaction needs a witnessed interaction event; a lasting change needs its validated effect and matching completed event. Do not assert an arrival, restraint or condition that the selected outcome did not commit.';
        if (linkedWorldTurn) draftInstruction += '\nSCENE ITEMS: Structured room items are confirmed stock. Reuse an existing item ID; never introduce it again. Transfer its exact name or ID with item_transfer and a completed inventory event. A completed pickup has status resolved, effects:{"item_transfer":[{"item_id":"<existing item ID>","from_id":"<current location ID>","to_id":"player"}]}, and response.events:[{"type":"inventory","actor_id":"player","status":"completed","action":"pickup","item":"<item name>"}]. Replace placeholders with exact known IDs and names. An attempted or failed pickup cannot contain that completed event or success prose. For an NPC manipulating an item, set item_transfer.actor_id to that NPC; for a player taking an NPC-held item, keep the player as actor and describe consent, resistance or a successful theft honestly. A closed container or obstacle needs a successful authored interactable_transition before extraction. Use container_id when putting an item inside an open container. Consumption uses item_consume and a completed inventory event with action consume. A new item requires item_introduce with stable ID, exact current location, actor_id, cause and a matching completed discovery event (discovery cause) or inventory event (creation cause). Discovery requires an authored discoverableItems entry, an allowed ordinary category in the location discoveryPolicy, or an exact itemCreationRules rule_id; its own event is not independent proof. Crafting, conjuration, transmutation and replication require an exact authored itemCreationRules rule_id and the engine verifies ability, inputs, tools, resources, check and expiry. Use source_item_id for transmutation. Do not claim an item or ability on failed attempts. Mere incidental prose is not stock.';
        if (linkedWorldTurn && gameRules.dynamicObjectDiscovery?.enabled === true
            && /\b(?:search|look for|find|inspect|take|pick up|suche|durchsuche|finde|nehme|nimm|untersuche)\b/i.test(latestActionText || ''))
            draftInstruction += '\nDYNAMIC OBJECT DISCOVERY: For an uncertain ordinary object, you may propose one item_introduce with cause discovery, a stable id and exact location_id; include container_id for a container. This is a proposal, never proof. The engine checks authored contents and world plausibility before any W20 existence roll, and can replace a speculative success with a no-find result. Do not claim a guaranteed find for an unestablished object. Use existing IDs for known items. No extra model request is needed.';
        if (serverBoundTurns) draftInstruction += '\nSPEAKER AND FOLLOW EVIDENCE: Each speech entry needs quote with the exact spoken words in its response paragraph. A narrator sentence is not speech. If several people speak, record each quote under its own speaker. For lasting voluntary accompaniment, use npc_follow with actor_id set to the NPC and following:true only when that NPC explicitly agrees in their own quoted response. Include a completed escort event with actor_id that NPC, target_id:"player", action:"join", and evidence containing their quoted agreement. The engine checks both before setting follower state. A request alone never sets follower state.';
        if (sceneDrafts) draftInstruction = draftInstruction
            .replace(/\nExact player request to cover: [^\n]*/u, '')
            + `\nThe last user message contains the complete current action. Start ${serverBoundTurns ? 'actions[0].response[0].text' : 'narrative[0].text'} with the world’s response, an NPC reaction, or a new event. Never put the player’s action or speech into a narrative preamble. Exact request excerpts, when required for compound-action validation, belong only in actions[].request.`;
        if (linkedWorldTurn) draftInstruction += '\nFor a timed NPC departure, actor_move.mode="journey" starts the existing scheduler journey; record a completed activity event for the departure with the destination ID, and do not claim arrival. A completed actor_move over a timed exit requires enough world time to have elapsed in an earlier action. Only an explicitly caused teleport uses actor_move.mode="teleport" with a matching completed teleport movement event; never substitute teleport for a blocked ordinary trip. Ordinary travel never bypasses routes or access.';
        if (serverBoundTurns) draftInstruction = draftInstruction.replace('\nCurrent day:',
            '\nUse one action for a conversational turn containing speech, questions and incidental gestures when it has no independently resolved lasting operation; its response may contain several ordered paragraphs. A request addressed to an NPC is still speech, not a completed movement or escort. For each question, give a relevant NPC answer, a clear refusal, or a specific reason it remains unanswered in that action response; keep multiple questions distinct. Use answered only for an actual answer, never for an echo of the question or a status label alone. An independent NPC decision belongs in reactions and must not replace the response to the player. Use pending_check only when an actual registered check effect is proposed; an NPC considering a request is not itself a check.\nCurrent day:');
        if (sceneDrafts) draftInstruction = draftInstruction.replace('\nCurrent day:',
            '\nLeave commitments empty unless the current player message or linked narrative passage expressly establishes a future deadline with a specific time. A wish, offer, ambition, attribution request, rhetorical question or open-ended plan is dialogue, not a scheduled event. Do not convert it into an absolute day or minute_of_day. For an actual agreed deadline, the due time must be strictly later than the current World time; never guess a future date. A pause, glance, expression or momentary reaction belongs in narrative, not a completed status, time, condition or relationship event. Claim a completed mechanical event only when its matching typed action_effects change is present and valid.\nCurrent day:');
        if (serverBoundTurns) draftInstruction = draftInstruction.replaceAll('action_effects', 'effects');
        if (serverBoundTurns) draftInstruction += '\nREGISTERED FOLLOW CONDITION: following_player is also a registered state_conditions fact. Use subject_id set to the NPC, operator:"equals", value:"true" to gate a move on that NPC already agreeing. For an ongoing escort, npc_follow is the typed effect; include the NPC\'s exact spoken agreement as speech.quote and a completed escort join event in the same action. A player invitation alone is never consent.';
        if (serverBoundTurns) draftInstruction += '\nIN-TURN NPC DECISION: When a later player step depends on an NPC reply, put that NPC reaction after the initiating player action by setting reactions[].after_action_index to its zero-based player action index. The engine executes that reaction before later player actions. Consent in prose alone does not set following_player. If the NPC voluntarily agrees to follow, the reaction must carry a supported npc_follow effect, a matching completed escort event, and the NPC\'s explicit consenting speech; only then may a later move require following_player:true. If the NPC refuses or no such effect is confirmed, the later move must not include the NPC. A door opening needs its own interactable_transition effect and matching completed environment event before travel. Reactions without after_action_index occur after all player actions.';
        if (serverBoundTurns) draftInstruction += '\nCOMPOUND EFFECT SHAPE: A resolved door-opening plus travel step needs an effects OBJECT, not effects:[]: {"interactable_transition":[{"target_id":"<actual door ID>","to_state":"open"}],"actor_move":[{"actor_id":"player","to_location_id":"<actual destination ID>"}]}. Replace placeholders with existing IDs. Put the matching completed environment and movement events in that action response. A companion needs a matching movement event and either a verified follower relation or explicit companion_ids after that NPC consented. If you cannot supply these validated effects, describe the attempt without claiming the opening or arrival.';
        if (serverBoundTurns) draftInstruction += '\nNPC TASK ACCEPTANCE: An NPC request is player speech, not a completed task. If a present NPC actually accepts a concrete objective, put their quoted acceptance in a reaction after that speech action, add npc_goal_set with that NPC actor_id and concise goal, and add a completed quest event with the NPC as actor_id and action:"accept". The engine requires the NPC\'s own quoted agreement and stores the goal for later World ticks. A refusal has no npc_goal_set or completed quest event. For a request to bring the player an item from a named place, include fetch_item_id and pickup_location_id on npc_goal_set if both exact IDs are known. Include player in the listeners of the explicit acceptance. Name the item and place in the goal. A follower leaves the party for this errand and rejoins on delivery. The NPC may decline or delay for an appointment. Agree on returning to this room. Never narrate pickup, travel or handoff ahead of their committed events.';
        if (serverBoundTurns) draftInstruction = draftInstruction.replace(
            'If a registered check is required, propose one pending_check action with its checks effect and stop before its outcome.',
            'If an optional dice check is explicitly needed, propose one pending_check action with its checks effect and stop before its outcome. World-authored universal checks are evaluated automatically and require no checks effect.');
        if (serverBoundTurns) draftInstruction += '\nClassify direct player manipulation of an object or person as physical, mapped room-to-room movement as travel, and words addressed to someone as speech or question. Dancing, holding, restraining, binding and releasing are physical player actions, not gestures or speech; a lasting hold or restraint needs a matching condition_change and completed condition event, while release removes that condition. A completed dance can use a completed player activity event without inventing an item or location change. Keep a spoken invitation and the player’s subsequent dance as separate actions, even if the NPC refuses to join. Trying to lead, carry, pull, push or take a person to another place is a physical attempt even when that person refuses; do not recast it as the player asking permission unless the player actually spoke a request. An NPC reply to a physical action does not change the player action kind. state_conditions are optional extra guards, not a way to restate ordinary stock, reachability or access checks already enforced by an effect. Omit a condition unless it is an independent known fact that must be true before this action.';
        if (serverBoundTurns) draftInstruction += '\nPRESENCE: An NPC listed as absent from the current scene cannot speak, answer, react or be witnessed here merely because their location is adjacent or the player calls to them. A known actor is not necessarily a present actor. Without a validated arrival, describe the call and the lack of a confirmed reply; never write remote dialogue or an uncommitted appearance.';
        if (serverBoundTurns && latestActionText) {
            const clauses = HordeWorldTurnContext.requestClauses(latestActionText);
            if (clauses.length > 1) draftInstruction += '\nORDERED PLAYER INTENT HINTS (verbatim slices, not outcomes or required action count): '
                + JSON.stringify(clauses)
                + '\nCover every slice exactly once in order. One player slice may need several typed effects. A spoken request and an NPC decision are different actors; place independent NPC behavior in reactions. For a conditional follow-up, use depends_on only when its earlier action outcome is the actual condition. If the condition is NPC consent, do not claim consent from the request alone.';
        }
        if (checkRuleGuide.length) draftInstruction += '\nWORLD-AUTHORED CHECKS FOR THIS REQUEST: '
            + JSON.stringify(checkRuleGuide)
            + '\nThese are automatic universal checks, distinct from optional dice checks. Do not propose pending_check or a checks effect merely because one of these rules matches. Give the action its honest resolved, attempted or blocked status with matching evidence; the engine evaluates prerequisites, values, random rolls and the actual result. For an action matching a rule, propose only effects allowed by its actual result; an empty allowed_effects list means no selectable effect even if the general schema lists one. Do not propose resource_cost or calculate resource spending: the engine checks and applies costs after a confirmed result. Keep the original player action and a truthful event or attempted outcome. A general schema capability does not override a check result.';
        if (sceneDrafts) {
            const dynamicStart = draftInstruction.indexOf('\nCurrent day:');
            messages.unshift({ role: 'system', content: draftInstruction.slice(0, dynamicStart) + compactSceneRules });
            if (lastSystem) lastSystem.content += '\n\n' + draftInstruction.slice(dynamicStart);
            else messages.push({ role: 'system', content: draftInstruction.slice(dynamicStart) });
        } else if (lastSystem) lastSystem.content += escapeHatch;
        else messages.push({ role: 'system', content: escapeHatch });
        if (sceneDrafts) messages.push({ role: 'system', content:
            `Commitments (exact authoritative times and observed resolutions): ${JSON.stringify((sess.scheduledEvents || [])
                .filter(event => event.urgent || event.sourceReceiptId).map(event => ({
                    id: event.id, title: event.title, status: event.status, dueMinute: event.dueMinute,
                    day: Number.isFinite(event.dueMinute) ? Math.floor(event.dueMinute / 1440) + 1 : null,
                    minute_of_day: Number.isFinite(event.dueMinute) ? event.dueMinute % 1440 : null,
                    locationId: event.locationId, sceneResolution: event.sceneResolution,
                    needsResolution: !!event.sourceReceiptId && event.status === 'triggered' && !event.sceneResolution
                        && (!event.locationId || event.locationId === sess.playerLocation)
                })))}\n${resolutionGuidance}` });
        if (linkedWorldTurn) messages.push({ role: 'system', content:
            `Reachable scene context for this turn (read-only; locations may be blocked): ${JSON.stringify(
                (0, __hordeExtractPorts_____.buildLinkedSceneContext)(world, sess, submittedInput || userInput)).slice(0, 20000)}` });
        const contextualState = (world.entities || [])
            .filter(entity => entity.contextualOrigin
                && (0, __hordeExtractPorts_____.isVisibleToSession)(entity, sess)
                && (sess.entityStates?.[entity.id]?.location || entity.locationId)
                    === sess.playerLocation)
            .map(entity => ({ id: entity.id, name: entity.name,
                state: sess.entityStates?.[entity.id] || {},
                recentOutcome: (sess.history || []).slice().reverse().find(message =>
                    message.role === 'dm' && message.location === sess.playerLocation
                    && message.callAudit?.objectResolution?.objectId === entity.id)
                    ?.text?.slice(0, 500) || '' }))
            .slice(0, 30);
        if (contextualState.length) messages.push({ role: 'system', content:
            `CURRENT COMMITTED CONTEXTUAL OBJECT STATES (authoritative for this turn): ${JSON.stringify(contextualState)}\nAn earlier place description may describe a state before a committed interaction. Describe the current state and its consequences; do not restore an earlier condition without a new valid event.` });

        const requestBody = {
            model: modelId,
            messages: (0, __hordeExtractPorts_____.worldContinuationMessages)(messages, latestActionText),
            stream: true,
            tool_choice: receiptFirstToolCall
                ? { type: 'function', function: { name: 'commit_world_turn' } } : 'auto',
            tools: toolsConfig
        };
        const draftTransportKey = `${turnProvider}:${modelId}`;
        const lockedSceneSecret = currentSecrets.some(secret =>
            !Array.isArray(sess.revealedSecrets) || !sess.revealedSecrets.includes(secret.label));
        // Local tool calling does not necessarily constrain tool arguments to
        // the declared schema. When no secret lookup tool is needed, use the
        // backend's JSON-schema decoder to prevent invented keys and enum
        // values before they reach scene validation.
        const knownUnconstrainedScene = (sess.sceneDraftUnconstrainedModels || []).includes(draftTransportKey);
        const localSceneSchemaTransport = sceneDrafts && turnProvider === 'local' && !lockedSceneSecret && !knownUnconstrainedScene;
        const sceneJsonTransport = localSceneSchemaTransport || (sceneDrafts && knownUnconstrainedScene && !lockedSceneSecret) || (sceneDrafts && receiptFirstToolCall
            && (HordeWorldModelClient.isAion2(turnProvider, modelId)
                || (sess.sceneDraftJsonModels || []).includes(draftTransportKey)));
        if (sceneJsonTransport) {
            messages.push({role:'system',content:`[SCENE DRAFT JSON TRANSPORT]\nReturn only one JSON ${sceneProtocol} object, not a function call, tags or prose outside JSON.`
                + (localSceneSchemaTransport ? ' The server enforces the supplied JSON schema.'
                    : ' Use this exact schema: ' + JSON.stringify(worldStateTool.function.parameters))});
            requestBody.messages = (0, __hordeExtractPorts_____.worldContinuationMessages)(messages, latestActionText);
            delete requestBody.tools;
            delete requestBody.tool_choice;
            if (localSceneSchemaTransport) requestBody.response_format = {
                type: 'json_schema', json_schema: {
                    name: sceneProtocol, schema: worldStateTool.function.parameters
                }
            };
        }
        const sceneDraftBaseVersion = sess.worldStateVersion || 0;
        if (turnProvider === 'openrouter') requestBody.provider = { require_parameters: true };
        if (requestBody.tools && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).enabled && (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).compactTools) {
            (0, __hordeExtractPorts_____.compactWorldToolContract)(requestBody.tools);
            // OpenRouter's endpoint capability filter treats this as a required
            // parameter, but several otherwise tool-capable endpoints do not
            // advertise parallel_tool_calls. We already reject duplicate
            // commits locally, so omit the advisory flag on that route.
            if (turnProvider !== 'openrouter') requestBody.parallel_tool_calls = false;
        }

        const supported = world.supportedParams || [];
        const hasSupported = supported.length > 0;
        const addParam = (apiName, value) => {
            if (!hasSupported || supported.includes(apiName)) {
                requestBody[apiName] = value;
            }
        };

        let temp = receiptFirstToolCall && !sceneDrafts ? 0.1 : (parseFloat(world.temp) || 0.9);
        // Introduce micro-jitter for rerolls to prevent exact caching
        if (isReroll) {
            temp = Math.min(2.0, temp + (Math.random() * 0.05));
            requestBody.seed = Math.floor(Math.random() * 1000000);
        }

        addParam('temperature', temp);
        const initialOutputBudget = resolvedIntentDraft || compactScene ? turnOutputLimit(1024, modelId) : serverBoundTurns ? (0, __hordeExtractPorts_____.worldReceiptRepairOutputLimit)(GEN_LIMIT,
            turnModelCatalog(modelId)?.top_provider?.max_completion_tokens, CONTEXT_LIMIT,
            JSON.stringify({ messages: requestBody.messages, tools: requestBody.tools,
                response_format: requestBody.response_format }).length) : GEN_LIMIT;
        if (serverBoundTurns && !compactScene && !resolvedIntentDraft && initialOutputBudget < 1024)
            throw new Error('Insufficient context space for a complete World receipt. Reduce the prompt or increase context size.');
        addParam('max_tokens', initialOutputBudget);
        addParam('top_p', world.topP || 1);
        if (world.freqPenalty) addParam('frequency_penalty', world.freqPenalty);
        if (world.presPenalty) addParam('presence_penalty', world.presPenalty);
        if (world.repPenalty && world.repPenalty !== 1.0) addParam('repetition_penalty', world.repPenalty);
        if (world.minP) addParam('min_p', world.minP);
        if (world.topK) addParam('top_k', world.topK);

        if (serverBoundTurns && turnProvider === 'local' && !world.reasoning
            && /^gemma4(?::|$)/i.test(modelId)) requestBody.reasoning_effort = 'none';
        if (world.reasoning) {
            if (supported.includes('reasoning_effort') || modelId.includes('o1') || modelId.includes('o3') || modelId.includes('deepseek')) {
                requestBody.reasoning_effort = world.reasoningEffort || 'medium';
            } else {
                requestBody.reasoning = { effort: world.reasoningEffort || 'medium' };
            }
            if (world.includeReasoning) requestBody.include_reasoning = true;
        }

        // The tool contract is provider input too. Check the actual outgoing
        // payload after compacting it; a conservative estimate prevents a
        // model call that silently drops the action or exceeds its window.
        const outgoingScenePayload = JSON.stringify({ messages: requestBody.messages,
            tools: requestBody.tools, response_format: requestBody.response_format });
        const estimatedInputTokens = Math.ceil(outgoingScenePayload.length / TOKEN_DIVIDER);
        if (turnCallAudit?.metrics) {
            if (resolvedIntentDraft || compactScene) {
                turnCallAudit.metrics.syntheticScenePayloadCharacters = outgoingScenePayload.length;
                turnCallAudit.metrics.mainPromptCharacters = 0;
                turnCallAudit.metrics.estimatedInputTokens = 0;
            } else {
                turnCallAudit.metrics.mainPromptCharacters = outgoingScenePayload.length;
                turnCallAudit.metrics.estimatedInputTokens = estimatedInputTokens;
            }
            if (turnCallAudit.metrics.contextSources) {
                turnCallAudit.metrics.contextSources.schema = JSON.stringify(
                    requestBody.tools || requestBody.response_format || {}).length;
                turnCallAudit.metrics.contextSources.sceneGuidance = draftInstruction.length;
                turnCallAudit.metrics.contextBudget = HordeWorldTurnContext.contextBudget(
                    turnCallAudit.metrics.contextSources);
            }
        }
        if (!compactScene && !resolvedIntentDraft && estimatedInputTokens + GEN_LIMIT + SAFETY_BUFFER > CONTEXT_LIMIT) {
            const minimum = Math.ceil((estimatedInputTokens + GEN_LIMIT + SAFETY_BUFFER + 1024) / 1024) * 1024;
            throw new Error(`This World turn needs about ${minimum} context tokens including its tool contract, but the configured/model limit is ${CONTEXT_LIMIT}. Increase World Context Size or use a larger-context model. No model request was sent.`);
        }
        if (latestActionText && (requestBody.messages.at(-1)?.role !== 'user'
            || requestBody.messages.at(-1)?.content !== latestActionText))
            throw new Error('The current player action must be one separate final user message. No model request was sent.');

        let questFallbackMode = false;
        const deterministicMoveDraft = linkedWorldTurn && sceneProtocol === 'scene_draft_v3'
            && !isReroll
            ? resolvedIntentDraft || (0, __hordeExtractPorts_____.buildWorldDeterministicMoveDraft)(canonicalWorld,
                canonicalSess, turnPreflight, latestActionText || '', serverBoundTurns) : null;
        if (deterministicMoveDraft && resolvedIntentDraft) turnPreflight = {
            ...turnPreflight, path: 'deterministic',
            reason: resolvedIntentSafeFallback ? 'intent_interpretation_failed_closed'
                : 'resolved_intent_compiled_and_checked_by_linked_executor'
        };
        else if (deterministicMoveDraft) turnPreflight = {
            ...turnPreflight, path: 'deterministic', reason: 'direct_move_checked_by_linked_executor'
        };
        else if (!compactScene) turnCallAudit.main++;
        let activeStreamKind = 'main';
        const syntheticCompletion = deterministicMoveDraft || compactScene ? JSON.stringify({
            choices: [{ delta: { tool_calls: [{ index: 0, id: 'p0_move_call',
                type: 'function', function: { name: 'commit_world_turn',
                    arguments: JSON.stringify(deterministicMoveDraft || compactScene) } }] },
            finish_reason: 'tool_calls' }]
        }) : '';
        let activeStream = syntheticCompletion ? {
            response: new Response(`data: ${syntheticCompletion}\n\ndata: [DONE]\n\n`, {
                status: 200, headers: { 'Content-Type': 'text/event-stream' }
            }), startedAt: performance.now(), dispose: () => {}, abort: () => {}
        } : await fetchWorldTurnStream(activeStreamKind, requestBody, {
            method: 'POST',
            signal: controller.signal,
            headers: {
                ...(0, __hordeExtractPorts_____.authHeaders)(),
                'Content-Type': 'application/json',
                ...(0, __hordeExtractPorts_____.attributionHeaders)()
            }
        });
        let response = activeStream.response;

        if (!response.ok) {
            let errBody = await HordeWorldModelClient.readText(response, controller.signal);
            recordWorldCall(activeStreamKind, modelId, response.status, activeStream.startedAt, null);
            activeStream.dispose();
            const unsupportedSceneSchema = localSceneSchemaTransport && [400, 404, 422].includes(response.status)
                && /response_format|json_schema|grammar|schema/i.test(errBody);
            if (unsupportedSceneSchema || ((response.status === 400 || response.status === 404 || response.status === 422)
                && /\btools?\b|tool_choice|tool_calls|function[_ -]?call|parallel_tool_calls|commit_world_turn|No endpoints found that can handle the requested parameters/i.test(errBody))) {
                console.warn("Horde Engine: Model does not support tools. Retrying in Narrative Rescue mode.");
                __hordeExtractPorts_____.showToast(unsupportedSceneSchema
                    ? 'This model endpoint rejected constrained JSON. Retrying with a plain scene draft.'
                    : 'This model endpoint rejected tool calls. Retrying with a text receipt.', 'info');
                // One capability fallback; semantic validation remains unchanged.
                if (unsupportedSceneSchema) {
                    sess.sceneDraftUnconstrainedModels = [...new Set([...(sess.sceneDraftUnconstrainedModels || []), draftTransportKey])].slice(-20);
                    delete requestBody.response_format;
                    requestBody.messages = requestBody.messages.filter(message => message.role !== 'system'
                        || !String(message.content).startsWith('[SCENE DRAFT JSON TRANSPORT]'));
                }
                delete requestBody.tools;
                delete requestBody.tool_choice;
                delete requestBody.parallel_tool_calls;
                questFallbackMode = ruleModules.quests;
                const fallbackPlacement = directorNotesRequired
                    ? 'immediately before the required final <details><summary>Plot Momentum</summary> block'
                    : 'after the prose';
                const fallbackInstruction = sceneDrafts
                    ? `\n[TOOL-FREE SCENE DRAFT] Return the same ${sceneProtocol} draft in <world_turn_receipt> tags. Do not emit a legacy receipt or separate prose. Schema: ${JSON.stringify(worldStateTool.function.parameters)}`
                    : `\n\n[TOOL-FREE TURN RECEIPT — REQUIRED]\nThis provider rejected tool calling. Append exactly one <world_turn_receipt>{...}</world_turn_receipt> block ${fallbackPlacement}, even when nothing changed. It must contain scene, events, entity_updates, and state_updates using exact IDs. Movement is actor-scoped; NPC movement never moves the player. Put specialized persistent updates${questFallbackMode ? ', including quests_update,' : ''} inside state_updates.`;
                requestBody.messages = requestBody.messages.map((message, index) =>
                    index === 0 ? { ...message, content: String(message.content || '') + fallbackInstruction } : message);
                
                turnCallAudit.providerFallback++;
                activeStreamKind = 'providerFallback';
                activeStream = await fetchWorldTurnStream(activeStreamKind, requestBody, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.authHeaders)() }
                });
                response = activeStream.response;
                if (!response.ok) {
                    errBody = await HordeWorldModelClient.readText(response, controller.signal);
                    recordWorldCall(activeStreamKind, modelId, response.status, activeStream.startedAt, null);
                    activeStream.dispose();
                }
            }
            if (!response.ok) throw new Error(errBody || `API request failed (${response.status})`);
        }

        if (!response.body) {
            activeStream.dispose();
            recordWorldCall(activeStreamKind, modelId, response.status, activeStream.startedAt, null);
            throw new Error('No response body from API');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullText = "";
        let earlyPlayerEcho = false;
        const streamedToolCalls = new Map();
        let earlyDraftFailure = null, earlyDraftRaw = '';
        const draftValidators = new Map();
        const inspectDraftStream = (key, raw) => {
            if (!sceneDrafts || sceneProtocol !== 'scene_draft_v3' || earlyDraftFailure) return;
            let entry = draftValidators.get(key);
            if (!entry) {
                entry = { source: '', validator: HordeWorldSceneDraft.streamValidator(worldStateTool.function.parameters) };
                draftValidators.set(key, entry);
            }
            if (!raw.startsWith(entry.source)) {
                entry.source = '';
                entry.validator = HordeWorldSceneDraft.streamValidator(worldStateTool.function.parameters);
            }
            earlyDraftFailure = entry.validator.push(raw.slice(entry.source.length));
            entry.source = raw;
            if (earlyDraftFailure) {
                earlyDraftRaw = raw.slice(0, 16000);
                turnCallAudit.metrics.earlyAbortReason = earlyDraftFailure.reason;
            }
        };
        let streamError = null;       // provider error delivered inside the stream
        let streamCompleted = false;
        let reasoningSeen = false;    // model emitted hidden reasoning deltas
        let lastFinishReason = null;  // e.g. 'length' = token budget exhausted
        let streamFinishFailure = null;
        let malformedStreamEvent = false;
        let streamUsage = null;
        let streamProviderTiming = null;
        let sawStreamData = false;
        let sawCompletionChoice = false;
        let nonStreamBody = '';

        // Create a temporary UI message for streaming
        const aiMsgDiv = pendingTurnUI?.statusNode || document.createElement('div');
        aiMsgDiv.className = 'msg msg-dm';
        aiMsgDiv.innerHTML = `<div class="msg-bubble"><div class="msg-text"></div></div>`;
        if ((0, __hordeExtractPorts_____.state).activeWorldId === world.id && (0, __hordeExtractPorts_____.getCurrentWorldSession)()?.id === sess?.id)
            document.getElementById('world-messages-container').appendChild(aiMsgDiv);
        let textTarget = aiMsgDiv.querySelector('.msg-text');
        if (sceneDrafts || resolveFirst || knowledgeSensitiveStream || conditionalSensitiveStream)
            textTarget.textContent = resolveFirst ? 'Resolving your action…' : 'Writing scene…';

        let buffer = "";
        const processWorldStreamLine = line => {
            if (!line.startsWith('data:')) return;
            sawStreamData = true;
            const data = line.slice(5).trimStart().replace(/\r$/, '');
            if (!data || data === '[DONE]') return;
            try {
                const json = JSON.parse(data);
                if (json.error) {
                    streamError = new Error(json.error.message || 'Provider error mid-stream');
                    return;
                }
                if (json.usage && typeof json.usage === 'object') streamUsage = json.usage;
                if (['load_duration', 'prompt_eval_duration', 'eval_duration',
                    'prompt_eval_count', 'eval_count'].some(key => json[key] != null))
                    streamProviderTiming = json;
                const choice = json.choices?.[0] || {};
                if (json.choices?.length) sawCompletionChoice = true;
                const delta = choice.delta || choice.message || {};
                if (delta.content || delta.reasoning || delta.thought
                    || delta.tool_calls?.length || delta.function_call)
                    armGenerationIdleTimeout();
                if (choice.finish_reason) {
                    lastFinishReason = choice.finish_reason;
                    streamFinishFailure ||= HordeWorldSceneDraft.completionFailureReason(
                        choice.finish_reason, false);
                }
                if (delta.reasoning || delta.thought) {
                    reasoningSeen = true;
                    if (dmTypingLabel && !fullText) dmTypingLabel.textContent = 'DM is thinking deeply...';
                    if (!fullText) setPendingStatus('DM is thinking deeply...');
                }
                const content = Array.isArray(delta.content)
                    ? delta.content.map(part => typeof part?.text === 'string'
                        ? part.text : part?.text?.value || '').join('')
                    : delta.content;
                if (turnCallAudit?.metrics && turnCallAudit.metrics.firstTokenMs === null
                    && (content || delta.reasoning || delta.thought || delta.tool_calls))
                    turnCallAudit.metrics.firstTokenMs = Math.round(performance.now() - activeStream.startedAt);
                if (turnCallAudit?.metrics && turnCallAudit.metrics.firstContentMs === null
                    && (content || delta.tool_calls?.length || delta.function_call))
                    turnCallAudit.metrics.firstContentMs = Math.round(performance.now() - activeStream.startedAt);
                if (content) {
                    fullText = HordeWorldModelClient.mergeStreamText(fullText, content);
                    if (!sceneDrafts && (0, __hordeExtractPorts_____.worldStreamingPlayerEcho)(fullText, latestActionText)) {
                        earlyPlayerEcho = true;
                        streamError = new Error('The narrator started repeating the player action. Generation stopped before the echo could be shown or saved.');
                        return;
                    }
                    inspectDraftStream('content', fullText);
                    if (!resolveFirst && !knowledgeSensitiveStream && !conditionalSensitiveStream && !sceneDrafts
                        && !(0, __hordeExtractPorts_____.worldPlayerEchoProbePending)(fullText, latestActionText)) {
                        const visibleStreamText = (0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(fullText)
                            .replace(/(?:^|\n)\s*(?:assistant\s+to=)?commit_world_turn\s*\([\s\S]*$/i, '');
                        textTarget.innerHTML = world.activePresetId === FREAKY_FRANKENSTEIN_5_4_ID
                            ? renderFreakyPresetMessage(visibleStreamText) : (0, __hordeExtractPorts_____.parseHordeMarkdown)(visibleStreamText);
                    }
                    const container = document.getElementById('world-messages-container');
                    if ((0, __hordeExtractPorts_____.state).activeWorldId === world.id && (0, __hordeExtractPorts_____.getCurrentWorldSession)()?.id === sess?.id
                        && (0, __hordeExtractPorts_____.worldMessageWindow)?.followLatest !== false) container.scrollTop = container.scrollHeight;
                }
                const incomingCalls = delta.tool_calls || choice.message?.tool_calls || [];
                incomingCalls.forEach(tc => (0, __hordeExtractPorts_____.accumulateWorldToolCall)(streamedToolCalls, tc));
                // Legacy OpenAI-compatible providers still use function_call.
                if (delta.function_call) {
                    (0, __hordeExtractPorts_____.accumulateWorldToolCall)(streamedToolCalls, {
                        index: 0,
                        id: delta.function_call.id,
                        function: delta.function_call
                    });
                }
                for (const [key, call] of streamedToolCalls) {
                    if (call.function?.name === 'commit_world_turn')
                        inspectDraftStream(`tool:${key}`, call.function.arguments || '');
                }
            } catch (error) {
                malformedStreamEvent = true;
                // One malformed provider event should not erase later valid
                // deltas. The completed buffer and tool parser get another
                // chance below.
                console.warn('Horde Engine: ignored malformed stream event', error.message);
            }
        };
        try {
            while (true) {
                const { done, value } = await HordeWorldModelClient.readChunk(reader, controller.signal);
                if (done) break;

                const chunkText = decoder.decode(value, { stream: true });
                if (!sawStreamData) nonStreamBody += chunkText;
                buffer += chunkText;
                const lines = buffer.split('\n');
                buffer = lines.pop();

                for (const line of lines) {
                    processWorldStreamLine(line);
                    if (streamError || earlyDraftFailure) break;
                }
                if (streamError || earlyDraftFailure) break;
                if (sawStreamData) nonStreamBody = '';
                else if (nonStreamBody.length > 8 * 1024 * 1024) {
                    streamError = new Error('The model provider returned an oversized non-streaming completion.');
                    break;
                }
            }
            // A final SSE event may have no trailing newline.
            const tail = decoder.decode();
            buffer += tail;
            if (!sawStreamData) nonStreamBody += tail;
            if (buffer.trim() && !earlyDraftFailure) processWorldStreamLine(buffer);
            // A few otherwise compatible servers ignore stream:true and send
            // one ordinary JSON completion. Consume its prose and tool calls
            // through the same receipt path instead of treating it as empty.
            if (!sawStreamData && !streamError) {
                const completion = HordeWorldModelClient.decodeCompletionBody(nonStreamBody);
                processWorldStreamLine(`data: ${JSON.stringify(completion)}`);
            }
            if (sawStreamData && !sawCompletionChoice && !streamError) {
                streamError = new Error('The model provider sent no chat-completion choice. Retry or choose another model.');
            }
            if (linkedWorldTurn && !earlyDraftFailure && !streamError) {
                const reason = malformedStreamEvent && !nonStreamBody
                    ? 'malformed_provider_stream' : streamFinishFailure
                        || HordeWorldSceneDraft.completionFailureReason(lastFinishReason,
                            !!sawStreamData && !nonStreamBody);
                if (reason) {
                    earlyDraftRaw = (fullText || [...streamedToolCalls.values()]
                        .map(call => call.function?.arguments || '').join('')).slice(0, 16000);
                    earlyDraftFailure = { type: 'transport', reason,
                        detail: `finish_reason=${lastFinishReason || 'missing'}` };
                }
            }
            streamCompleted = true;
        } finally {
            if (pendingTurnUI) setPendingStatus('Checking the world state…');
            else aiMsgDiv.remove();
            // Later draft/salvage writes stay private until the turn commits.
            textTarget = document.createElement('div');
            if (earlyDraftFailure || earlyPlayerEcho || streamError || !streamCompleted) {
                // Cancel only this generation; the turn controller remains
                // usable for the single bounded correction request.
                activeStream.abort();
                reader.cancel().catch(() => {});
            }
            activeStream.dispose();
            if (turnCallAudit?.metrics) turnCallAudit.metrics.outputCharacters += fullText.length
                + [...streamedToolCalls.values()].reduce((n, call) => n + (call.function?.arguments || '').length, 0);
            if (!syntheticCompletion) recordWorldCall(activeStreamKind, modelId, response.status,
                activeStream.startedAt, streamUsage,
                controller.signal.aborted ? 'aborted' : earlyPlayerEcho ? 'player_echo_early'
                    : earlyDraftFailure ? 'invalid_draft_early'
                    : streamError || !streamCompleted ? 'stream_error' : 'ok', streamProviderTiming);
        }

        if (streamError) throw streamError;

        // No unverified NPC assertion may reach receipt repair, a chronicle
        // classifier or the saved dialogue. A streamed sensitive scene has
        // remained buffered up to this point.
        const earlyKnowledgeSafe = sceneDrafts ? {text:fullText,claims:[]}
            : (0, __hordeExtractPorts_____.worldRedactUnprovenNpcWhereabouts)(world, sess, fullText, submittedInput || userInput);
        fullText = earlyKnowledgeSafe.text;
        const pendingKnowledgeRedactions = earlyKnowledgeSafe.claims.map(() =>
            ({ reason: 'npc_unproven_absent_whereabouts' }));

        // A malformed or truncated structure is not a complete receipt. V2
        // can still repair it, but may not commit the partial tool result.
        if (sceneDrafts && !earlyDraftFailure && streamFinishFailure) {
            earlyDraftRaw = (fullText || [...streamedToolCalls.values()]
                .map(call => call.function?.arguments || '').join('')).slice(0, 16000);
            earlyDraftFailure = { type: 'transport', reason: streamFinishFailure,
                detail: `finish_reason=${lastFinishReason || 'missing'}` };
        }
        const toolCalls = earlyDraftFailure ? [] : [...streamedToolCalls.values()];
        if (earlyDraftFailure) fullText = '';
        const toolResponses = [];
        const pendingSecretReveals = [];
        let structuredChronicle = null;
        let successfulStateCall = false;
        let stateCallSeen = !!earlyDraftFailure;
        let receiptValidationFeedback = earlyDraftFailure ? [earlyDraftFailure] : [];
        let rejectedReceiptProposal = earlyDraftFailure ? { unparsedArguments: earlyDraftRaw } : null;
        if (linkedWorldTurn && earlyDraftFailure) linkedTurnFailures.push({ source: 'main_transport',
            reasons: [{ reason: String(earlyDraftFailure.reason || 'invalid_transport').slice(0, 100),
                detail: String(earlyDraftFailure.detail || '').slice(0, 300) }],
            proposal: String(earlyDraftRaw || '').slice(0, 4000) });
        const protectedEffectTrace = [];
        const protectedEventTrace = [];
        let firstRejectedActionProposal = null;
        let acceptedTurnReceipt = null;
        let acceptedSceneDraft = null;
        let resolvedCheckThisTurn = false;
        let resolvedCheckResult = null;
        const receiptPlayerStart = String(turnSnapshot?.session?.playerLocation || sess.playerLocation);
        const receiptMovementPhrase = linkedWorldTurn ? ''
            : (0, __hordeExtractPorts_____.extractUserMovementTarget)(submittedInput || userInput);
        const receiptAuthorizedTarget = receiptMovementPhrase
            ? (0, __hordeExtractPorts_____.resolveWorldMovementTarget)(typeof (0, __hordeExtractPorts_____.worldForSession) === 'function' ? (0, __hordeExtractPorts_____.worldForSession)(world, sess) : world, receiptPlayerStart, receiptMovementPhrase, true, sess) : null;
        const receiptView = typeof (0, __hordeExtractPorts_____.worldForSession) === 'function' ? (0, __hordeExtractPorts_____.worldForSession)(world, sess) : world;
        const explicitWaypoints = [...String(submittedInput || userInput).matchAll(
            /\b(?:through|into|across)\s+([^,.;!?]+?)(?=\s+(?:and|then)\s+|[,.;!?]|$)/ig)]
            .map(match => (0, __hordeExtractPorts_____.resolveWorldMovementTarget)(receiptView, receiptPlayerStart, match[1], true, sess))
            .filter(location => location && receiptAuthorizedTarget
                && (0, __hordeExtractPorts_____.findWorldTravelPath)(receiptView, receiptPlayerStart, location.id, { session: sess })
                && (0, __hordeExtractPorts_____.findWorldTravelPath)(receiptView, location.id, receiptAuthorizedTarget.id, { session: sess }))
            .map(location => location.id);
        const receiptContext = {
            playerStartLocationId: receiptPlayerStart,
            specialCommand: !resolveFirst,
            precommittedAction: !!committedMovement || !!committedDoor || !!committedOutfit,
            precommittedArrival: command === 'look'
                && turnSnapshot?.receiptCheckpoint?.tail?.audit?.source === 'engine_travel'
                ? (() => {
                    const movement = turnSnapshot.receiptCheckpoint.tail.receipt?.events?.find(event =>
                        event?.type === 'movement' && event?.actor_id === 'player'
                        && event?.status === 'completed');
                    return movement ? { from: movement.from_location_id, to: movement.to_location_id } : null;
                })() : null,
            committedPlayerDestinationId: sess.playerLocation !== receiptPlayerStart ? sess.playerLocation : '',
            playerMovementAuthorized: !!receiptAuthorizedTarget,
            authorizedPlayerDestinationId: receiptAuthorizedTarget?.id || '',
            authorizedPlayerWaypointIds: explicitWaypoints,
            narrativeText: (0, __hordeExtractPorts_____.stripWorldLedgerDirective)((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(fullText)),
            playerInput: submittedInput || userInput
        };
        let narratedCheckRequired = (0, __hordeExtractPorts_____.normalizeWorldGameRules)(world).modules.checks
            && (0, __hordeExtractPorts_____.worldNarrativeRequestsCheck)(fullText);
        // Binding and schema compilation need to know which registered NPCs
        // could be addressed after earlier actions in this turn. This is only
        // a candidate audience: actor_at is rechecked by the executor.
        const resolvedIntentContactIds = new Set((resolvedIntentDraft?.actions || [])
            .flatMap(action => (action.state_conditions || []).filter(condition =>
                condition.fact === 'actor_at').map(condition => condition.subject_id))
            .filter(id => (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).some(npc => npc.id === id)));
        const commitReceiptCandidateUnchecked = async (args, source, allowSummarySalvage = true) => {
            const modelProposal = args;
            if ((0, __hordeExtractPorts_____.worldDebugEnabled)()) debugLastProposal = modelProposal;
            if (npcDialogueCompiledDraft) (turnCallAudit.npcTravelComposeAttempts ||= []).push({
                source, path: turnPreflight?.path,
                actionCount: npcDialogueCompiledDraft.actions?.length || 0,
                hasMove: npcDialogueCompiledDraft.actions?.some(action =>
                    (action.effects?.actor_move || action.action_effects?.actor_move || []).length) || false,
                responseCount: args?.actions?.find(action =>
                    ['speech', 'question'].includes(action.kind))?.response?.length || 0,
                narrativeCount: args?.narrative?.length || 0,
                requestCount: turnPreflight.intent?.steps?.filter(step =>
                    ['speech', 'question'].includes(step.kind)
                    && step.social_purpose === 'action_request').length || 0 });
            if (turnPreflight?.path === 'npc_dialogue_scene_draft'
                && npcDialogueCompiledDraft
                && ['inline_receipt', 'tool_call', 'repair_scene_draft'].includes(source)) {
                const composed = (0, __hordeExtractPorts_____.worldComposeNpcTravelDraft)(args,
                    turnPreflight.intent, npcDialogueCompiledDraft,
                    canonicalWorld, canonicalSess);
                turnCallAudit.npcTravelComposeAttempts.at(-1).composed = !!composed;
                if (composed) {
                    args = composed.draft;
                    turnCallAudit.npcTravelDecision = composed.decisions.map(item => ({
                        actorId: item.npcId, decision: item.decision,
                        source: 'model_reply_and_resolved_intent' }));
                } else if (npcDialogueCompiledDraft.actions.some(action =>
                    (action.effects?.actor_move || action.action_effects?.actor_move || []).length)) {
                    receiptValidationFeedback = [{ reason: 'missing_npc_travel_decision',
                        detail: 'The addressed NPC must visibly agree or refuse before the companion move is resolved.' }];
                    rejectedReceiptProposal = modelProposal;
                    return { accepted: false,
                        committed: { audit: { rejected: receiptValidationFeedback } }, actionResult: {} };
                }
            }
            if (turnPreflight?.path === 'forced_movement_scene_draft'
                && ['inline_receipt', 'tool_call', 'repair_scene_draft'].includes(source)) {
                const composed = (0, __hordeExtractPorts_____.worldComposeForcedTravelDraft)(args,
                    submittedInput || userInput, forcedTravelCompiledDraft,
                    canonicalWorld, canonicalSess);
                if (composed) {
                    args = composed.draft;
                    turnCallAudit.forcedTravelCompose = { actorId: composed.npcId,
                        decision: 'physical_transport_confirmed', source };
                } else {
                    const targets = (0, __hordeExtractPorts_____.worldPhysicalTransportCandidates)(
                        canonicalWorld, canonicalSess, submittedInput || userInput);
                    const targetId = targets.length === 1 ? targets[0].id : null;
                    const moves = (args?.actions || []).flatMap(action =>
                        (action.action_effects || action.effects)?.actor_move || []);
                    const playerMoves = moves.filter(move => move.actor_id === 'player');
                    const targetMoves = targetId && moves.some(move => move.actor_id === targetId)
                        || playerMoves.length && playerMoves.every(move => move.companion_ids?.includes(targetId));
                    const failureStated = (args?.actions || []).some(action =>
                        ['failed', 'blocked', 'attempted', 'cancelled'].includes(action.status)
                        && (action.response || []).some(response =>
                            /\b(?:refus\w*|resist\w*|stays?|left behind|fail\w*|weigert\w*|widersteh\w*|bleib\w*|scheiter\w*)\b/iu
                                .test(String(response.text || ''))));
                    if (targetId && playerMoves.length && !targetMoves && !failureStated) {
                        receiptValidationFeedback = [{ reason: 'incomplete_joint_transport',
                            detail: 'The requested NPC has no confirmed movement or explicit failed transport outcome.' }];
                        rejectedReceiptProposal = modelProposal;
                        return { accepted: false,
                            committed: { audit: { rejected: receiptValidationFeedback } }, actionResult: {} };
                    }
                }
            }
            let serverBinding = null;
            if (serverBoundTurns) {
                const bindingReferences = [
                    ...(0, __hordeExtractPorts_____.sessionNpcs)(world, sess).map(npc => ({ id: npc.id, name: npc.name, type: 'npc' })),
                    ...(receiptView.entities || []).filter(entity => entity.type === 'item')
                        .map(entity => ({ id: entity.id, name: entity.name, type: 'item',
                            aliases: Array.isArray(entity.aliases) ? entity.aliases : [],
                            interactable: entity.interactable || null,
                            supportsActivities: Array.isArray(entity.supportsActivities)
                                ? entity.supportsActivities : [],
                            interactableState: sess.entityStates?.[entity.id]?.interactableState
                                || entity.interactable?.initialState || '',
                            locationId: sess.entityStates?.[entity.id]?.location
                                ?? entity.locationId ?? entity.location ?? '',
                            reachable: sess.entityStates?.[entity.id]?.reachable !== false
                                && !sess.entityStates?.[entity.id]?.containerId
                                && !sess.entityStates?.[entity.id]?.hidden })),
                    ...(receiptView.locations || []).map(location =>
                        ({ id: location.id, name: location.name, type: 'location' }))
                ].filter(item => typeof item.id === 'string'
                    && typeof item.name === 'string').slice(0, 1000);
                const dynamicBinding = gameRules.dynamicObjectDiscovery?.enabled === true
                    && /\b(?:search|look for|durchsuche|suche|finde|take|grab|pick up|nehme|nimm)\b/i.test(latestActionText || '')
                    ? { enabled: true, containers: (receiptView.entities || [])
                        .filter(entity => entity.interactable
                            && (sess.entityStates?.[entity.id]?.location || entity.locationId
                                || entity.startLocation) === sess.playerLocation)
                        .map(entity => ({ id: entity.id, name: entity.name })),
                        locationDescription: (receiptView.locations || []).find(location =>
                            location.id === sess.playerLocation)?.description || '' }
                    : null;
                const losses = ['repair_scene_draft', 'recovery_scene_draft'].includes(source)
                    ? HordeWorldTurnBinding.repairLosses(protectedEffectTrace, args,
                        canonicalSceneSchema, firstRejectedActionProposal,
                        latestActionText || '', bindingReferences, sess.playerLocation) : [];
                const bound = losses.length ? { ok: false, errors: losses }
                    : await (0, __hordeExtractPorts_____.mcpBridgeRequest)('/worlds/bind-turn', { method: 'POST',
                        signal: controller.signal, timeoutMs: 20000,
                        body: { draft: args, canonical: canonicalSceneSchema, context: {
                            worldId: world.id, sessionId: sess.id, version: sceneDraftBaseVersion,
                            nonce: turnBindingNonce, input: latestActionText || '',
                            singleRequest: HordeWorldSceneDraft.simpleRequest(latestActionText || '')
                                || !!resolvedIntentDraft && !resolvedIntentSafeFallback
                                    && args.actions?.length === 1 && args.actions[0].kind === 'observation'
                                    && turnPreflight.intent?.steps?.every(step => ['observation', 'context'].includes(step.kind))
                                    && HordeWorldTurnContext.coversObservation(turnPreflight.intent, latestActionText)
                                    && !Object.keys(args.actions[0].effects || {}).length,
                            questIds: (sess.quests || []).map(quest => quest.id),
                            commitmentIds: (sess.scheduledEvents || []).map(event => event.id),
                            references: bindingReferences, playerLocation: sess.playerLocation,
                            playerName, outputLanguage: (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld),
                            presentActorIds: (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(npc =>
                                (sess.entityStates?.[npc.id]?.location || npc.startLocation
                                    || npc.locationId) === sess.playerLocation
                                || resolvedIntentContactIds.has(npc.id)).map(npc => npc.id),
                            followingPlayerIds: (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(npc =>
                                sess.entityStates?.[npc.id]?.followingPlayer === true
                                && sess.entityStates[npc.id].location === sess.playerLocation)
                                .map(npc => npc.id),
                            dynamicDiscovery: dynamicBinding,
                            prepareCertainEffects: true, resolvedActions: !!resolvedIntentDraft,
                            universalCheckRules: gameRules.universalChecks?.enabled === true
                                ? gameRules.universalChecks.rules || [] : [],
                            allowCommitments: ruleModules.livingWorld,
                            now: (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess).currentTotalMinutes
                        } } });
                if (!bound.ok) {
                    if (!losses.length) rejectedReceiptProposal = modelProposal;
                    receiptValidationFeedback = bound.errors;
                    return { accepted: false, committed: { audit: { rejected: bound.errors } }, actionResult: {} };
                }
                args = bound.draft;
                serverBinding = bound.binding;
            }
            if (turnPreflight?.path === 'npc_dialogue_scene_draft' || turnCallAudit.authoredDialogue) {
                const present = (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(npc =>
                    sess.entityStates?.[npc.id]?.location === sess.playerLocation
                    && npc.visible !== false && sess.entityStates[npc.id]?.hidden !== true
                    && sess.entityStates[npc.id]?.visible !== false
                    && sess.entityStates[npc.id]?.reachable !== false);
                const dialogueErrors = (0, __hordeExtractPorts_____.worldNpcDialogueEvidence)(args,
                    turnPreflight.intent, present);
                if (dialogueErrors.length) {
                    rejectedReceiptProposal = modelProposal;
                    receiptValidationFeedback = dialogueErrors;
                    return { accepted: false,
                        committed: { audit: { rejected: dialogueErrors } }, actionResult: {} };
                }
            }
            const draft = sceneDrafts && HordeWorldSceneDraft.isDraft(args) ? args : null;
            if (draft && Array.isArray(draft.narrative) && typeof draft.narrative[0]?.text === 'string') {
                const opening = draft.narrative[0].text;
                const cleaned = (0, __hordeExtractPorts_____.stripWorldPlayerEchoPrefix)(opening, latestActionText);
                if ((0, __hordeExtractPorts_____.worldPlayerEchoPrefix)(opening, latestActionText) && cleaned === opening) {
                    rejectedReceiptProposal = modelProposal;
                    receiptValidationFeedback = [{ reason: 'missing_world_response', type: 'scene_draft',
                        detail: 'The draft only repeats the player action. Supply an NPC/world response.' }];
                    return { accepted: false, committed: { audit: { rejected: receiptValidationFeedback } }, actionResult: {} };
                }
                if (cleaned !== opening) draft.narrative[0].text = cleaned;
            }
            // When a provider produced readable prose but no draft, the repair
            // channel may submit only the small legacy receipt. It is still
            // checked against the same narrative and world-state validators.
            if (sceneDrafts && !draft && !(source === 'repair_receipt' && !linkedWorldTurn
                && (0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText))) {
                rejectedReceiptProposal = modelProposal;
                receiptValidationFeedback = [{ reason: 'wrong_turn_protocol', type: 'scene_draft',
                    detail: `Use ${sceneProtocol} with narrative/actions and proposed changes. Legacy receipts are not accepted in this mode.` }];
                return { accepted: false, committed: { audit: { rejected: receiptValidationFeedback } }, actionResult: {} };
            }
            if (draft && (sess.worldStateVersion || 0) !== sceneDraftBaseVersion) {
                rejectedReceiptProposal = modelProposal;
                receiptValidationFeedback = [{ reason: 'stale_scene_draft', type: 'scene_draft',
                    detail: 'World state changed while this scene was being generated. Retry against the current state.' }];
                return { accepted: false, committed: { audit: { rejected: receiptValidationFeedback } }, actionResult: {} };
            }
            const compileStarted = performance.now();
            const compiled = draft ? HordeWorldSceneDraft.compile(draft, {
                input: latestActionText || '', location: sess.playerLocation, playerStart: receiptPlayerStart,
                actors: (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).map(npc => ({ id: npc.id, name: npc.name })),
                inventory: sess.inventory || [],
                present: [...new Set([...(0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess).present_character_ids,
                    ...resolvedIntentContactIds])],
                locations: (receiptView.locations || []).map(location => location.id),
                commitments: sess.scheduledEvents || [], now: (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess).currentTotalMinutes,
                capability: worldEffectCapability,
                contract: serverBoundTurns ? canonicalSceneSchema : worldStateTool.function.parameters,
                linkedRequired: sceneProtocol === 'scene_draft_v3'
            }) : null;
            if (turnCallAudit?.metrics) turnCallAudit.metrics.localValidationMs += Math.round(performance.now() - compileStarted);
            if (compiled && !compiled.ok) {
                rejectedReceiptProposal = modelProposal;
                receiptValidationFeedback = compiled.errors;
                return { accepted: false, committed: { audit: { rejected: compiled.errors } }, actionResult: {} };
            }
            if (serverBoundTurns && ['repair_scene_draft', 'recovery_scene_draft'].includes(source)) {
                const eventLosses = HordeWorldTurnBinding.repairEventLosses(
                    protectedEventTrace, compiled?.receipt?.events);
                if (eventLosses.length) {
                    rejectedReceiptProposal = modelProposal;
                    receiptValidationFeedback = eventLosses;
                    return { accepted: false, committed: { audit: { rejected: eventLosses } },
                        actionResult: {} };
                }
            }
            if (linkedWorldTurn && compiled?.linkedPlan) {
                const working = HordeWorkingState.createWorkingState(canonicalWorld, canonicalSess);
                try {
                    // The preflight ran on detached copies. Import its
                    // deterministic schedules and user message through the
                    // working-state writers before applying linked actions.
                    working.applyDetached((nextWorld, nextSession) => {
                        Object.assign(nextWorld, (0, __hordeExtractPorts_____.safeJsonClone)(world));
                        // Kernel normalization is prompt configuration, not a
                        // turn effect. Keep the authored manifest byte-for-byte.
                        nextWorld.kernel = (0, __hordeExtractPorts_____.safeJsonClone)(canonicalWorld.kernel);
                        Object.assign(nextSession, (0, __hordeExtractPorts_____.safeJsonClone)(sess));
                    });
                    const movementClockSession = (0, __hordeExtractPorts_____.safeJsonClone)(turnSnapshot?.session || canonicalSess);
                    const movementStartMinute = (0, __hordeExtractPorts_____.getWorldTimeData)(canonicalWorld,
                        movementClockSession).currentTotalMinutes;
                    // Non-server-bound V3 increments its ordinary turn at commit.
                    // Count that same authoritative step when checking arrival.
                    const pendingTurnMinutes = serverBoundTimeAdvanced ? 0 : Math.max(0,
                        (0, __hordeExtractPorts_____.getWorldTimeData)(canonicalWorld, { ...(0, __hordeExtractPorts_____.safeJsonClone)(movementClockSession),
                            turnCount: (Number(movementClockSession.turnCount) || 1) + 1 })
                            .currentTotalMinutes - movementStartMinute);
                    const canMove = (candidateWorld, candidateSession, actorId, fromId, toId,
                        options = {}) => (0, __hordeExtractPorts_____.worldLinkedMovementVerdict)(candidateWorld, candidateSession,
                            actorId, fromId, toId, options,
                            movementStartMinute - pendingTurnMinutes);
                    const startJourney = (0, __hordeExtractPorts_____.startLinkedNpcJourney);
                    const syncClockEffects = workingState => workingState.applyDetached(
                        (candidateWorld, candidateSession) => (0, __hordeExtractPorts_____.runLivingWorldTick)(
                            (0, __hordeExtractPorts_____.safeJsonClone)(candidateWorld), candidateSession, { clockOnly: true }));
                    const canTransition = (candidateWorld, candidateSession, proposal, authored) => {
                        const actorPlace = proposal.actor_id && proposal.actor_id !== 'player'
                            ? candidateSession.entityStates?.[proposal.actor_id]?.location
                            : candidateSession.playerLocation;
                        if (Array.isArray(authored)) {
                            const local = authored.some(item => item.locationId === actorPlace);
                            if (!local) return { ok: false, reason: 'remote_door' };
                        } else {
                            const entity = candidateWorld.entities?.find(item => item.id === proposal.target_id);
                            const location = candidateSession.entityStates?.[proposal.target_id]?.location
                                || entity?.locationId || entity?.location || entity?.startLocation;
                            if (location && location !== actorPlace)
                                return { ok: false, reason: 'remote_object' };
                        }
                        return { ok: true };
                    };
                    const legacyEffectKeys = worldEffectCapability.legacyNames;
                    const applyLegacyEffect = (type, payload, targetWorking) => {
                        targetWorking.applyDetached((candidateWorld, candidateSession) => {
                            const result = (0, __hordeExtractPorts_____.processStructuredActions)({ [type]: payload },
                                candidateWorld, candidateSession, { deferFeedback: true });
                            const failures = (0, __hordeExtractPorts_____.worldStructuredActionFailures)(result);
                            if (failures.length)
                                throw new HordeLinkedWorldActions.BlockedAction(
                                    failures[0]?.reason || 'legacy_effect_blocked');
                        });
                    };
                    const requestPendingCheck = (check, targetWorking) => {
                        const result = targetWorking.applyDetached((candidateWorld, candidateSession) =>
                            (0, __hordeExtractPorts_____.processStructuredActions)({ checks: [{ ...check,
                                outcome_contract: 'state_delta_v1' }] }, candidateWorld,
                            candidateSession, { deferFeedback: true }));
                        if ((result?.moduleRejections || []).length)
                            throw new Error(result.moduleRejections[0].reason || 'invalid_pending_check');
                        return result?.checkResults?.length === 1
                            && result.checkResults[0].pending === true;
                    };
                    const linked = HordeLinkedWorldActions.executeLinkedActions(compiled.linkedPlan,
                        canonicalWorld, canonicalSess, { workingState: working, canMove, startJourney,
                            captureTransfer: globalThis.HordeWorldPerception?.transferRecord,
                            npcHealthDebug: __hordeExtractPorts_____.worldDebugModuleEnabled?.('health')
                                ? { detailed: __hordeExtractPorts_____.worldDebugModuleEnabled('details'),
                                    emit: (type, data) => (0, __hordeExtractPorts_____.worldDebugActivity)(
                                        canonicalWorld, canonicalSess, `npc_health_${type}`,
                                        { module: 'health', ...data },
                                        { worldMinute: canonicalSess.worldClock?.absoluteMinutes }) } : null,
                            contextualObjectAuthorizations,
                            syncClockEffects,
                            canTransition,
                             isLegacySealedExit: (candidateWorld, candidateSession, exit) =>
                                 (0, __hordeExtractPorts_____.worldExitLegacySealed)(candidateSession, exit, candidateWorld),
                            preflightTravel: (candidate, action) => {
                                const normalizedRequest = String(action.request || '').normalize('NFKC')
                                    .toLocaleLowerCase();
                                const intentTarget = resolvedIntentTravelTargets.find(entry =>
                                    !resolvedIntentTravelTargetClaims.has(entry.stepIndex)
                                    && normalizedRequest.includes(String(entry.sourceQuote || '')
                                        .normalize('NFKC').toLocaleLowerCase()));
                                if (intentTarget)
                                    resolvedIntentTravelTargetClaims.add(intentTarget.stepIndex);
                                const effectDestination = (action.action_effects?.actor_move
                                    || action.effects?.actor_move || []).filter(move =>
                                    move.actor_id === 'player').at(-1)?.to_location_id;
                                const targetId = intentTarget?.targetId || effectDestination;
                                const target = targetId && (0, __hordeExtractPorts_____.getLocationRef)(candidate.world, targetId);
                                const decisions = turnCallAudit.resolvedIntentValidation
                                    ?.travelPreflight || (turnCallAudit.resolvedIntentValidation
                                        ? turnCallAudit.resolvedIntentValidation.travelPreflight = [] : null);
                                if (target) {
                                    const fromId = candidate.session.playerLocation;
                                    if (target.id === fromId) return { status: 'already_satisfied',
                                        targetId, targetName: target.name,
                                        reason: 'player_already_at_destination' };
                                    const route = (0, __hordeExtractPorts_____.findWorldTravelPath)(candidate.world, fromId,
                                        targetId, { session: candidate.session });
                                    if (!route) {
                                        decisions?.push({ request: action.request, targetId, fromId,
                                            status: 'blocked' });
                                        return { status: 'blocked', targetId,
                                            targetName: target.name, reason: 'unreachable_or_denied' };
                                    }
                                    decisions?.push({ request: action.request, targetId, fromId,
                                        route, status: 'route_found' });
                                } else {
                                    decisions?.push({ request: action.request, targetId: targetId || null,
                                        status: 'target_unresolved' });
                                }
                                return (0, __hordeExtractPorts_____.worldLinkedTravelPreflight)(candidate.world,
                                    candidate.session, action);
                            },
                            outcomeFallback: (status, action, reason, decision) => {
                                if (reason === 'module_disabled') {
                                    const denied = Object.keys(action.action_effects || {})
                                        .map(type => HordeEffectRegistry.moduleVerdict(type, ruleModules))
                                        .find(verdict => !verdict.ok);
                                    if (denied?.module) return (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en'
                                        ? `The ${denied.module} module is disabled in this world. The action did not change the world.`
                                        : `Das Modul ${denied.module} ist in dieser Welt deaktiviert. Die Handlung hat den Weltzustand nicht verändert.`;
                                }
                                const travelSteps = (turnPreflight?.intent?.steps || [])
                                    .filter(step => step.kind === 'travel' && step.destination_id);
                                const matchingTravel = travelSteps.find(step =>
                                    String(action?.request || '').includes(String(step.source_quote || ''))
                                    && String(step.source_quote || '').trim())
                                    || (travelSteps.length === 1 ? travelSteps[0] : null);
                                const travelName = action?.kind === 'travel' && matchingTravel
                                    ? receiptView.locations?.find(location =>
                                        location.id === matchingTravel.destination_id)?.name : '';
                                return decision?.targetName || travelName ? (0, __hordeExtractPorts_____.worldMovementFallback)(status,
                                    decision?.targetName || travelName, canonicalWorld)
                                    : (0, __hordeExtractPorts_____.worldMovementFallback)(status === 'blocked'
                                        ? 'blocked_action' : 'unresolved_action',
                                        '', canonicalWorld);
                            },
                            worldModules: ruleModules,
                            requiredActionEffects: (turnPreflight?.intent?.steps || [])
                                .filter(step => String(step.source_quote || '').trim()
                                    && (step.kind === 'transfer' || step.kind === 'appearance'
                                        || step.kind === 'interaction'
                                            && (['open', 'close', 'lock', 'unlock']
                                                .includes(step.operation) || !!step.to_state)))
                                .map(step => ({ request: step.source_quote,
                                    type: step.kind === 'appearance' ? 'outfit_set'
                                        : step.kind === 'interaction'
                                            ? 'interactable_transition'
                                            : step.operation === 'consume'
                                                ? 'item_consume' : 'item_transfer' })),
                            capability: worldEffectCapability, legacyEffectKeys,
                            applyLegacyEffect, requestPendingCheck,
                            turnId: serverBinding?.turnId || compiled.receipt.turn_id,
                            turnStartUnlockedExits: { ...(canonicalSess.unlockedExits || {}) },
                            playerInput: submittedInput || userInput,
                            doorPassagePreferenceFor: (0, __hordeExtractPorts_____.worldDoorPassagePreference),
                            worldActionIds: serverBinding?.worldActionIds || [],
                            allowPartialRecovery: !!serverBinding,
                            requireEffectWitnesses: !!serverBinding,
                            resolveIntentCheckOutcomes: !!resolvedIntentDraft
                                && !resolvedIntentSafeFallback,
                            includedTurnMinutes: serverBinding && serverBoundTimeAdvanced
                                ? Math.max(0, Number(world.hudConfig?.timeStep ?? 5)) : 0 });
                    if (!linked.ok) {
                        // A rejected turn is never committed. Only independently
                        // completed action chains, with a matching event and
                        // checked world invariants, can constrain its repair.
                        for (const proof of linked.verifiedEffects || [])
                            if (!protectedEffectTrace.some(saved => saved.action_id === proof.action_id))
                                protectedEffectTrace.push(proof);
                        const verifiedActionIds = new Set((linked.verifiedEvents || [])
                            .map(event => event.action_id));
                        for (const event of (compiled.receipt.events || []).filter(item =>
                            verifiedActionIds.has(item.action_id) && item.status === 'completed'))
                            if (!protectedEventTrace.some(saved => JSON.stringify(saved) === JSON.stringify(event)))
                                protectedEventTrace.push(event);
                        receiptValidationFeedback = linked.errors.map(error => ({
                            ...error, type: 'linked_action'
                        }));
                        rejectedReceiptProposal = modelProposal;
                        return { accepted: false, committed: { audit: { rejected: receiptValidationFeedback } },
                            actionResult: {} };
                    }
                    if (linked.actionFailures?.length && source !== 'recovery_scene_draft') {
                        // A valid partial result is the safety fallback, not
                        // the first answer. Let one bounded contract repair
                        // supply the missing event while the original draft
                        // remains available for partial recovery afterward.
                        for (const proof of linked.verifiedEffects || [])
                            if (!protectedEffectTrace.some(saved => saved.action_id === proof.action_id))
                                protectedEffectTrace.push(proof);
                        for (const event of linked.verifiedEvents || [])
                            if (!protectedEventTrace.some(saved => JSON.stringify(saved) === JSON.stringify(event)))
                                protectedEventTrace.push(event);
                        receiptValidationFeedback = linked.actionFailures.map(failure => ({
                            ...failure, type: 'linked_action',
                            detail: 'A claimed completed action needs a matching completed event or effect.'
                        }));
                        rejectedReceiptProposal = modelProposal;
                        working.rollback();
                        return { accepted: false,
                            committed: { audit: { rejected: receiptValidationFeedback } },
                            actionResult: {} };
                    }
                    linked.narrative = (0, __hordeExtractPorts_____.stripWorldPlayerEchoPrefix)(linked.narrative, latestActionText);
                    if (!linked.narrative.trim() || (0, __hordeExtractPorts_____.worldPlayerEchoPrefix)(linked.narrative, latestActionText))
                        throw new Error('The linked scene has no safe continuation after the player action.');
                    const appliedCommitments = compiled.commitments.filter(commitment =>
                        !commitment.action_id || linked.outcomes.get(commitment.action_id) === 'succeeded');
                    const appliedCommitmentIds = new Set(appliedCommitments.map(commitment => commitment.id));
                    const appliedDeadlineEffects = (compiled.receipt.state_updates.world_events || [])
                        .filter(event => appliedCommitmentIds.has(event.id));
                    if (serverBinding) working.applyDetached((candidateWorld, candidateSession) => {
                        const clock = (0, __hordeExtractPorts_____.getWorldTimeData)(candidateWorld, candidateSession);
                        for (const commitment of appliedCommitments) {
                            const previous = (sess.scheduledEvents || []).find(event => event.id === commitment.id);
                            if ((!previous || commitment.reschedule) && commitment.status === 'scheduled'
                                && commitment.dueMinute <= clock.currentTotalMinutes)
                                throw new Error('deadline_before_world_time');
                        }
                        if (appliedDeadlineEffects.length) {
                            const metadata = (0, __hordeExtractPorts_____.processStructuredActions)({
                                world_events: appliedDeadlineEffects
                            }, candidateWorld, candidateSession, { deferFeedback: true });
                            if (metadata.moduleRejections?.length) throw new Error('commitment_module_disabled');
                            for (const commitment of appliedCommitments) {
                                const event = candidateSession.scheduledEvents?.find(item => item.id === commitment.id);
                                if (!event) throw new Error('commitment_not_applied');
                                event.dueMinute = commitment.dueMinute;
                                event.dueTurn = null;
                                event.sourceReceiptId = serverBinding.turnId;
                                if (commitment.reschedule) {
                                    event.sceneResolution = '';
                                    event.resolutionReceiptId = '';
                                }
                            }
                        }
                        if (clock.currentTotalMinutes > currentTotalMinutes)
                            (0, __hordeExtractPorts_____.runLivingWorldTick)(candidateWorld, candidateSession);
                        for (const resolution of compiled.resolutions) {
                            const event = candidateSession.scheduledEvents?.find(item => item.id === resolution.id);
                            if (!event) throw new Error('missing_commitment_resolution');
                            const proof = compiled.receipt.events[resolution.event_index];
                            const executedProof = proof && linked.events.some(actual => actual.type === proof.type
                                && actual.actor_id === proof.actor_id && actual.status === 'completed'
                                && actual.action_id === proof.action_id && compiled.linkedPlan.narrative.some(passage =>
                                    passage.id === actual.passage_id && passage.text === proof.evidence));
                            if (!executedProof || event.status === 'scheduled' && event.dueMinute > clock.currentTotalMinutes)
                                throw new Error('unverified_commitment_resolution');
                            event.sceneResolution = resolution.response;
                            event.resolutionReceiptId = serverBinding.turnId;
                            for (const consequence of candidateSession.consequences || []) {
                                if (consequence.type === 'deadline'
                                    && String(consequence.sourceEventId || '').startsWith(`deadline_${event.id}_`)) {
                                    consequence.state = 'resolved';
                                    consequence.detail = resolution.response;
                                    consequence.resolvedTurn = candidateSession.turnCount;
                                }
                            }
                        }
                    });
                    let confirmedNarrative = resolvedIntentSafeFallback
                        ? [...new Set(linked.narrative.split(/\n\n+/u))].join('\n\n')
                        : linked.narrative;
                    if (deterministicMoveDraft && !resolvedIntentDraft
                        && linked.confirmedEffects.some(effect =>
                        effect.type === 'actor_move' && effect.payload?.actor_id === 'player'))
                        confirmedNarrative = await narrateConfirmedMovement({
                            ...turnPreflight, status: 'succeeded'
                        }, latestActionText, linked.narrative, working.prepare().session);
                    const prepared = working.prepare();
                    const moduleBlocked = [...linked.blockedReasons.values()]
                        .includes('module_disabled');
                    if (!turnCallAudit.authoredDialogue && resolvedIntentDraft && !resolvedIntentSafeFallback && !moduleBlocked) confirmedNarrative = await narrateResolvedIntent(
                        turnPreflight.intent, compiled, linked, latestActionText,
                        turnSnapshot.session || canonicalSess, prepared.session,
                        linked.narrative);
                    const passageDoorState = linked.confirmedEffects.findLast(effect =>
                        effect.origin === 'reducer' && effect.type === 'interactable_transition'
                        && ['locked', 'closed'].includes(effect.payload?.to_state)
                        // Only the last threshold can close behind the player
                        // here. A lock several rooms back belongs to that leg.
                        && (!effect.payload?.actor_id || effect.payload.actor_id === 'player')
                        && (!effect.payload?.to_location_id
                            || effect.payload.to_location_id === prepared.session.playerLocation)
                        && linked.confirmedEffects.some(move => move.action_id === effect.action_id
                            && move.type === 'actor_move'))?.payload?.to_state;
                    if (passageDoorState && !/\b(?:door|gate|tür|tor)\b[^.!?]{0,80}\b(?:locks?\s+again|locks?\s+behind|locks?\s+itself|re-?engag\w*|locked|remains?\s+unlocked|verriegelt|verschlossen|unverschlossen|abgeschlossen)\b/i.test(confirmedNarrative)) {
                        const note = passageDoorState === 'locked'
                            ? (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en'
                                ? 'The lock clicks shut behind you.'
                                : 'Die Tür schließt sich hinter den Durchgehenden und verriegelt wieder.'
                            : (0, __hordeExtractPorts_____.worldOutputLanguage)(canonicalWorld) === 'en'
                                ? 'The door shuts behind you, still unlocked.'
                                : 'Die Tür schließt sich hinter den Durchgehenden und bleibt unverschlossen.';
                        const marker = confirmedNarrative.search(/\n(?:\[MEMORY\]|<details\b)/i);
                        confirmedNarrative = marker < 0 ? `${confirmedNarrative}\n\n${note}`
                            : `${confirmedNarrative.slice(0, marker)}\n\n${note}${confirmedNarrative.slice(marker)}`;
                    }
                    if ((0, __hordeExtractPorts_____.worldNarrativeClaimsEmptyAnswer)(confirmedNarrative, turnPreflight?.intent)) {
                        receiptValidationFeedback = [{ type: 'narrative',
                            reason: 'empty_claimed_npc_answer',
                            detail: 'The final prose says an NPC answers but ends before the NPC says anything.' }];
                        rejectedReceiptProposal = modelProposal;
                        working.rollback();
                        return { accepted: false, committed: { audit: { rejected: receiptValidationFeedback } },
                            actionResult: {} };
                    }
                    const committedPassages = compiled.linkedPlan.narrative.filter(passage =>
                        !passage.action_id || ['succeeded', 'failed', 'pending']
                            .includes(linked.outcomes.get(passage.action_id)));
                    const confirmedEvents = linked.events.filter(event =>
                        event.status !== 'completed'
                            || linked.outcomes.get(event.action_id) === 'succeeded')
                        .map((event, index) => ({ ...event,
                        id: event.id || `evt_${canonicalSess.id}_${
                            (Number(canonicalSess.worldStateVersion) || 0) + 1}_${index}`,
                        evidence: event.evidence || committedPassages.find(passage =>
                            passage.id === event.passage_id
                            && passage.action_id === event.action_id)?.text || '' }));
                    const committedSpeech = compiled.speech.flatMap((speech, index) => {
                        const link = compiled.linkedPlan.speech[index];
                        if (link && linked.outcomes.get(link.action_id) !== 'succeeded') return [];
                        if (!link || speech.speaker !== link.speaker || speech.action_id !== link.action_id
                            || !committedPassages.find(passage => passage.id === link.passage_id
                                && passage.action_id === link.action_id)?.text?.includes(speech.statement))
                            throw new Error('receipt_speech_reference_mismatch');
                        return [{ speaker: speech.speaker, statement: speech.statement,
                            listeners: linked.speechAudiences.get(index) || [], action_id: link.action_id,
                            passage_id: link.passage_id }];
                    });
                    // Preserve the whole validated exchange in the receipt.
                    // The transcript already shows the player's original words.
                    if (turnCallAudit.authoredDialogue && !moduleBlocked
                        && [...linked.outcomes.values()].every(value => value === 'succeeded')) {
                        const answer = committedSpeech.find(row => row.speaker === turnCallAudit.authoredDialogue
                            && row.listeners.includes('player'));
                        const passage = answer && committedPassages.find(row => row.id === answer.passage_id);
                        if (passage) {
                            // The speech card already supplies the speaker’s
                            // visible label, including introductions on this turn.
                            confirmedNarrative = dialogueDisplay && dialogueDisplay.quote === answer.statement
                                && passage.text.includes(dialogueDisplay.beat)
                                ? dialogueDisplay.text : '“' + answer.statement + '”';
                            turnCallAudit.resolvedIntentNarration = { accepted: true, source: 'attributed_dialogue' };
                        }
                    }
                    const singleLinkedOutcome = compiled.linkedPlan.actions.length === 1
                        ? linked.outcomes.get(compiled.linkedPlan.actions[0].action_id) : null;
                    const receipt = { ...compiled.receipt,
                        summary: (turnCallAudit.confirmedArrival || linked.narrative).slice(0, 300),
                        ...(compiled.receipt.action_resolution && turnCallAudit.confirmedArrival
                            ? { action_resolution: { ...compiled.receipt.action_resolution,
                                kind: 'travel', status: 'resolved', outcome: turnCallAudit.confirmedArrival } }
                            : compiled.receipt.action_resolution && singleLinkedOutcome === 'blocked'
                            ? { action_resolution: { ...compiled.receipt.action_resolution,
                                status: 'blocked', outcome: linked.narrative } }
                            : compiled.receipt.action_resolution && singleLinkedOutcome === 'unresolved'
                            ? { action_resolution: { ...compiled.receipt.action_resolution,
                                status: 'needs_clarification', outcome: '' } } : {}),
                        scene: { player_location_id: prepared.session.playerLocation,
                            player_location_changed: prepared.session.playerLocation !== receiptPlayerStart,
                            present_character_ids: (0, __hordeExtractPorts_____.buildWorldSceneFrame)(prepared.world, prepared.session)
                                .present_character_ids }, events: confirmedEvents,
                        action_results: [...linked.outcomes].map(([action_id, outcome]) =>
                            ({ action_id, outcome,
                                ...(linked.actionFailures?.some(item => item.action_id === action_id)
                                    ? { reason: linked.actionFailures.find(item =>
                                        item.action_id === action_id).reason } : {}),
                                ...(outcome === 'blocked' && linked.blockedReasons?.get(action_id)
                                    === 'insufficient_resource'
                                    ? { reason: 'insufficient_resource' } : {}) })),
                        confirmed_effects: linked.confirmedEffects,
                        check_results: linked.checkResults.map(check => ({ ...check,
                            turn_id: serverBinding?.turnId || compiled.receipt.turn_id,
                            receipt_id: serverBinding?.turnId || compiled.receipt.turn_id })),
                        speech_attributions: committedSpeech,
                        passage_speakers: committedPassages.map(passage => {
                            const speakers = [...new Set(committedSpeech.filter(speech =>
                                speech.passage_id === passage.id && speech.statement === passage.text)
                                .map(speech => speech.speaker))];
                            return { passage_id: passage.id,
                                speaker_id: speakers.length === 1 ? speakers[0] : null };
                        }),
                        ...(serverBinding ? { turn_id: serverBinding.turnId,
                            passages: committedPassages,
                            state_updates: { ...compiled.receipt.state_updates,
                                ...(compiled.receipt.state_updates.world_events
                                    ? { world_events: appliedDeadlineEffects } : {}) },
                            start_scene: { player_location_id: sess.playerLocation,
                                actor_locations: Object.fromEntries(Object.entries(sess.entityStates || {})
                                    .filter(([id, actor]) => actor.location === sess.playerLocation
                                        || actor.location !== turnSnapshot?.session?.entityStates?.[id]?.location
                                        || linked.events.some(event => event.actor_id === id))
                                    .map(([id, actor]) => [id, actor.location || null])) },
                            clock: { absolute_minutes: prepared.session.worldClock.absoluteMinutes } } : {}) };
                    HordeWorkingState.assertReceiptMatchesCandidate(receipt, prepared);
                    const conflicts = (0, __hordeExtractPorts_____.worldFinalNarrativeConflicts)(prepared.world, turnSnapshot?.session,
                        prepared.session, linked.narrative, submittedInput || userInput, receipt, null);
                    if (conflicts.length) {
                        receiptValidationFeedback = conflicts.map(item => ({ type: 'narrative',
                            reason: item.reason, detail: item.detail }));
                        rejectedReceiptProposal = modelProposal;
                        working.rollback();
                        return { accepted: false, committed: { audit: { rejected: receiptValidationFeedback } },
                            actionResult: {} };
                    }
                    const nextVersion = (Number(canonicalSess.worldStateVersion) || 0) + 1;
                    const audit = { turn: Number(prepared.session.turnCount) || 1,
                        protocol: draft.protocol, actions: [...linked.outcomes].map(([action_id, outcome]) =>
                            ({ action_id, outcome })), accepted: confirmedEvents.length,
                        actionExecution: {
                            status: [...linked.outcomes.values()].every(outcome => outcome === 'succeeded')
                                ? 'succeeded' : [...linked.outcomes.values()].some(outcome =>
                                    outcome === 'succeeded') ? 'partial'
                                    : [...linked.outcomes.values()].includes('unresolved')
                                        ? 'unresolved' : 'failed_or_blocked',
                            outcomes: Object.fromEntries(linked.outcomes),
                            intentValidation: turnCallAudit.resolvedIntentValidation || null,
                            intentRepair: turnCallAudit.resolvedIntentRepair || null
                        },
                        informational: 0, rejected: linked.actionFailures || [],
                        world_state_version: nextVersion,
                        cast_checksum_match: true, dirtyKeys: [...working.dirtySet],
                        compilerRepairs: compiled.repairs, repairCount: compiled.repairCount,
                        turnResolution: {
                            status: source === 'recovery_scene_draft' ? 'recovered'
                                : linkedTurnFailures.length || serverBinding?.repairs?.length
                                    || compiled.repairs?.length ? 'repaired' : 'clean',
                            turnId: serverBinding?.turnId || `${sess.id}_${nextVersion}`,
                            diagnosticId: `${serverBinding?.turnId || sess.id}_${nextVersion}_diag`,
                            model: String(turnCallDetails[0]?.model || turnCallAudit?.model || '').slice(0, 150),
                            originalFailure: linkedTurnFailures[0] || (serverBinding?.repairs?.length
                                ? { source: 'binding_normalization', reasons: serverBinding.repairs.map(item => ({
                                    reason: item.type, detail: item.detail })).slice(0, 8) }
                                : null),
                            failures: linkedTurnFailures.slice(0, 4),
                            repairResults: linkedRepairResults.slice(0, 4),
                            discarded: linkedRecoveryDiscard,
                            confirmedEffects: linked.confirmedEffects.slice(0, 32).map(effect => ({
                                type: effect.type, action_id: effect.action_id,
                                result: effect.result,
                                payload: JSON.stringify(effect.payload || {}).slice(0, 600)
                            })),
                            calls: turnCallDetails.slice(0, 20)
                        },
                        ...(serverBinding ? { binding: serverBinding } : {}) };
                    working.writeSession('worldStateVersion', field => { field.value = nextVersion; });
                    working.writeEvent('turnEvents', field => {
                        field.value = [...(field.value || []), ...confirmedEvents
                            .filter(event => event.status === 'completed'
                                && event.type !== 'resource_cost'
                                && HordeWorldTurnContext.heardObservation(event, committedSpeech)
                                && linked.outcomes.get(event.action_id) === 'succeeded')
                            .map(event => ({ ...event, committed: true,
                                turn: Number(prepared.session.turnCount) || 1,
                                location_id: event.location_id || event.from_location_id
                                    || prepared.session.entityStates?.[event.actor_id]?.location
                                    || prepared.session.playerLocation,
                                world_time: { absolute_minute:
                                    prepared.session.worldClock?.absoluteMinutes || 0 },
                                world_state_version: nextVersion }))].slice(-1200);
                    });
                    if (!serverBoundTimeAdvanced && !resolvedIntentSafeFallback)
                        working.writeTime('turnCount', field => {
                        field.value = Math.max(1, Number(field.value) || 1) + 1;
                    });
                    working.writeSession('lastTurnAudit', field => { field.value = audit; });
                    working.writeSession('lastTurnStateSource', field => { field.value = source; });
                    working.writeSession('worldTurnReceipts', field => {
                        field.value = [...(field.value || []), { receipt, audit }].slice(-120);
                    });
                    const receiptEventId = receipt.turn_id || `${canonicalSess.id}_${nextVersion}`;
                    working.applyDetached((candidateWorld, candidateSession) => {
                        // A stationary resolved-intent conversation is witnessed
                        // only by its confirmed listeners present throughout.
                        // Do not expose private speech or a multi-location
                        // narrative to people outside its complete audience.
                        const dialogueAudiences = committedSpeech.map(speech =>
                            new Set([speech.speaker, ...(speech.listeners || [])]));
                        const witnesses = resolvedIntentDraft
                            && dialogueAudiences.length > 0
                            && !linked.confirmedEffects.some(effect => effect.type === 'actor_move')
                            && turnSnapshot.session?.playerLocation === candidateSession.playerLocation
                            ? (0, __hordeExtractPorts_____.sessionNpcs)(candidateWorld, candidateSession).filter(npc =>
                                candidateSession.entityStates?.[npc.id]?.location === candidateSession.playerLocation
                                && dialogueAudiences.every(audience => audience.has(npc.id))
                                && turnSnapshot.session?.entityStates?.[npc.id]?.location === candidateSession.playerLocation)
                                .map(npc => npc.id) : [];
                        const message = (0, __hordeExtractPorts_____.addWorldMessage)('dm', confirmedNarrative, {
                            debugTurnId: receipt.turn_id,
                            debugAttemptId: turnBindingNonce,
                            debugRetryOfAttemptId: previousFailedAttemptId(),
                            debugIntent: turnPreflight?.intent || null,
                            debugIntentValidation: turnCallAudit?.resolvedIntentValidation || null,
                            location: candidateSession.playerLocation, witnesses,
                            speechAttributions: committedSpeech.map(item => ({
                                speaker: item.speaker, statement: item.statement,
                                listeners: item.listeners, passage_id: item.passage_id })),
                            sceneMemory: HordeWorldTurnContext.sceneMemory(receipt,
                                receipt.turn_id || compiled.linkedPlan.actions[0]?.action_id,
                                candidateSession.playerLocation, candidateSession.turnCount),
                            actionOutcomes: [...linked.outcomes].map(([actionId, status]) =>
                                (0, __hordeExtractPorts_____.worldActionOutcome)(status, { actionId,
                                    ...(deterministicMoveDraft && actionId === compiled.linkedPlan.actions[0]?.action_id
                                        ? { intent: turnPreflight?.intent } : {}),
                                    reason: linked.blockedReasons?.get(actionId) || null,
                                    effects: (linked.confirmedEffects || [])
                                        .filter(effect => effect.action_id === actionId) })),
                            turnSnapshot, worldAudit: audit,
                            stateSource: deterministicMoveDraft ? 'engine_preflight_linked' : source,
                            checkResults: receipt.check_results.filter(check => check.actor_id === 'player'
                                && check.values.every(value => value.subject === 'actor'))
                                .map(check => ({ rule_id: check.rule_id, name: check.name,
                                    actor_id: check.actor_id, values: check.values,
                                    modifiers: check.modifiers, difficulty: check.difficulty,
                                    random: check.random, total: check.total, kind: check.kind,
                                    result_id: check.result_id, receipt_id: check.receipt_id })),
                            callAudit: { ...turnCallAudit, protocol: draft.protocol,
                                calls: turnCallDetails.slice(0, 20) },
                            isReroll, deferPersist: true, deferEmbedding: true
                        }, candidateSession, candidateWorld);
                        const livingWorldEnabled = (0, __hordeExtractPorts_____.normalizeWorldGameRules)(candidateWorld).modules.livingWorld;
                        confirmedEvents.forEach((event, index) => {
                            if (event.status !== 'completed'
                                || event.type === 'resource_cost'
                                || !HordeWorldTurnContext.heardObservation(event, committedSpeech)
                                || linked.outcomes.get(event.action_id) !== 'succeeded') return;
                            // A confirmed report is already delivered by its
                            // registered reducer to one named recipient.
                            if (event.type === 'dialogue' && linked.confirmedEffects.some(effect =>
                                effect.action_id === event.action_id
                                && effect.type === 'knowledge_share'
                                && effect.result === 'changed')) return;
                            if (globalThis.HordeWorldPerception?.matchingRule(candidateWorld, event)) {
                                globalThis.HordeWorldPerception.perceiveConfirmedEvent(candidateWorld,
                                    candidateSession, { ...event,
                                        id: event.id || `${receiptEventId}_${index}`,
                                        location_id: event.location_id
                                            || event.from_location_id
                                            || candidateSession.entityStates?.[event.actor_id]?.location
                                            || candidateSession.playerLocation });
                                return;
                            }
                            const fact = String(event.type === 'observation'
                                ? event.observation || event.evidence || '' : event.evidence || '').trim();
                            if (!fact) return;
                            const recipients = HordeWorldTurnContext.eventAudience(event);
                            const handling = event.type === 'inventory' && event.actor_id === 'player'
                                && !!event.item_id && !!event.from_id && !!event.to_id;
                            const informedNpcs = [];
                            for (const npcId of recipients) if (npcId !== 'player') {
                                if (event.type === 'dialogue') continue;
                                if (event.source_type === 'told' && (!committedSpeech.some(row =>
                                    row.action_id === event.action_id && row.speaker === event.source_npc_id
                                    && row.listeners.includes(npcId) && row.statement === fact)
                                    || globalThis.HordeNpcBeliefs.question(fact))) continue;
                                const knowledge = (0, __hordeExtractPorts_____.addNpcKnowledge)(candidateWorld, candidateSession, npcId, {
                                    id: `obs_${receiptEventId}_${index}_${npcId}`,
                                    eventId: `${receiptEventId}_${index}`,
                                    belief: globalThis.HordeNpcBeliefs.physical(candidateWorld, event),
                                    text: fact, sourceType: event.source_type || 'witnessed',
                                    ...(handling ? { channel: 'sight', kind: 'physical_' + event.action,
                                        sourceLocationId: event.location_id } : {}),
                                    sourceNpcId: event.source_npc_id || '',
                                    confidence: event.confidence,
                                    allowedToShare: event.allowed_to_share !== false,
                                    visibility: event.visibility === 'public' ? 'public' : 'private',
                                    turn: candidateSession.turnCount,
                                    absoluteMinute: candidateSession.worldClock?.absoluteMinutes || 0
                                });
                                if (knowledge) informedNpcs.push(npcId);
                            }
                            // Only confirmed, shareable events enter the existing
                            // world-news circulation. Testimony and beliefs remain personal
                            // knowledge rather than becoming objective world facts.
                            if (livingWorldEnabled && !handling
                                && HordeWorldTurnContext.circulatesAsWorldFact(event)) {
                                const knownBy = informedNpcs;
                                if (knownBy.length) {
                                    const news = (0, __hordeExtractPorts_____.addWorldNews)(candidateSession, fact, {
                                        id: `${receiptEventId}_${index}`,
                                        locationId: candidateSession.entityStates?.[event.actor_id]?.location
                                            || candidateSession.playerLocation,
                                        type: event.type, playerVisible: false,
                                        playerWitnessed: recipients.includes('player'), knownBy
                                    });
                                    news.knownBy = [...new Set([...(news.knownBy || []), ...knownBy])].slice(0, 40);
                                }
                            }
                        });
                        if (message) {
                            message.versionSnapshots = Array.isArray(message.versionSnapshots)
                                ? message.versionSnapshots : [];
                            message.versionSnapshots.push((0, __hordeExtractPorts_____.captureWorldTurnState)(candidateWorld, candidateSession));
                            (0, __hordeExtractPorts_____.compactWorldHistorySnapshots)(candidateWorld, candidateSession,
                                { keepRecent: 2, maxMessages: 8,
                                    backupSession: canonicalSess, backupWorld: canonicalWorld });
                        }
                    });
                    if (controller.signal.aborted) throw controller.signal.reason;
                    try {
                        await (0, __hordeExtractPorts_____.persistPreparedWorldTurn)(canonicalWorld, canonicalSess, working);
                    } catch (persistError) {
                        persistError.code = 'WORLD_TURN_PERSISTENCE_FAILED';
                        throw persistError;
                    }
                    linkedTurnFinalized = true;
                    if (prepared.session.playerLocation !== receiptPlayerStart) {
                        (0, __hordeExtractPorts_____.playWorldLocationBgm)((0, __hordeExtractPorts_____.worldForSession)(canonicalWorld, canonicalSess), canonicalSess);
                    }
                    for (const speech of committedSpeech) (0, __hordeExtractPorts_____.worldDebugActivity)(canonicalWorld,
                        canonicalSess, 'confirmed_dialogue', {
                            speakerId: speech.speaker, listenerIds: speech.listeners,
                            spokenText: speech.statement, spokenTextStatus: 'available',
                            locationId: speech.speaker === 'player'
                                ? canonicalSess.playerLocation
                                : canonicalSess.entityStates?.[speech.speaker]?.location || null,
                            actionId: speech.action_id, passageId: speech.passage_id,
                            eventIds: (receipt.events || []).filter(event =>
                                event.action_id === speech.action_id
                                && event.passage_id === speech.passage_id)
                                .map(event => event.id).filter(Boolean),
                            occurred: true
                        }, { turn: audit.turn, attemptId: turnBindingNonce,
                            turnId: receipt.turn_id,
                            worldMinute: canonicalSess.worldClock?.absoluteMinutes });
                    acceptedSceneDraft = compiled;
                    acceptedTurnReceipt = receipt;
                    (0, __hordeExtractPorts_____.recordWorldDebugTurn)(canonicalWorld, canonicalSess, {
                        input: submittedInput || userInput, provider: turnProvider,
                        pathConfig: turnCallAudit.turnPathConfig,
                        processingPath: deterministicMoveDraft ? 'deterministic' : 'model',
                        intent: turnPreflight?.intent || null,
                        canonicalTarget: turnPreflight?.intent?.targetId || null,
                        preflightResult: turnPreflight?.status || turnPreflight?.path || 'needs_model',
                        ruleReason: turnPreflight?.reason || 'not_preflighted',
                        intentValidation: turnCallAudit?.resolvedIntentValidation || null,
                        executionStatus: deterministicMoveDraft ? 'succeeded' : 'committed',
                        worldVersion: canonicalSess.worldStateVersion,
                        model: String(turnCallDetails[0]?.model || ''),
                        turnId: receipt.turn_id || audit.turnResolution?.turnId,
                        commitStatus: 'committed',
                        start: { version: sceneDraftBaseVersion,
                            location: receiptPlayerStart,
                            cast: turnSnapshot?.session?.presentCharacterIds || [] },
                        end: { version: canonicalSess.worldStateVersion,
                            location: canonicalSess.playerLocation,
                            cast: receipt.scene.present_character_ids },
                        proposal: debugLastProposal, receipt,
                        failures: linkedTurnFailures, repairs: linkedRepairResults,
                        binding: serverBinding, validation: audit,
                        calls: turnCallDetails, metrics: turnCallAudit?.metrics,
                        durationMs: Date.now() - worldTurnStartedAt
                    });
                    debugTurnRecorded = true;
                    fullText = confirmedNarrative;
                    receiptValidationFeedback = [];
                    rejectedReceiptProposal = null;
                    return { accepted: true, linkedFinalized: true,
                        committed: { audit, validation: { receipt } }, actionResult: {},
                        movementOk: true, transactionsOk: true, inventoryOk: true,
                        checksOk: true, conditionsOk: true, statUpdatesOk: true,
                        modulesOk: true, inventoryFailures: [] };
                } catch (error) {
                    working.rollback();
                    if (error?.name === 'AbortError') throw error;
                    if (error?.code === 'WORLD_TURN_PERSISTENCE_FAILED') throw error;
                    receiptValidationFeedback = [{ type: 'linked_action', reason: error.message }];
                    rejectedReceiptProposal = modelProposal;
                    return { accepted: false, committed: { audit: { rejected: receiptValidationFeedback } },
                        actionResult: {} };
                }
            }
            const candidateContext = { ...receiptContext,
                ...(compiled ? { engineScene: true, commitments: compiled.commitments, resolutions: compiled.resolutions,
                    resolvedPhysicalPassages: compiled.actions.filter(action => action.kind === 'physical'
                        && action.status === 'resolved').map(action => action.response),
                    narrativeText: (0, __hordeExtractPorts_____.stripWorldLedgerDirective)((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(compiled.narrative)) } : {}) };
            const beforeScene = compiled ? (0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess).session : null;
            const validationStarted = performance.now();
            const attempt = (0, __hordeExtractPorts_____.attemptWorldStateMutation)(world, sess, () => {
                const typedArgs = (0, __hordeExtractPorts_____.normalizeUnambiguousWorldEventTypes)(
                    (0, __hordeExtractPorts_____.canonicalizeWorldCheckNarrativeOutcomes)(compiled?.receipt || args));
                const knowledgeSafeReceipt = (0, __hordeExtractPorts_____.worldWithoutUnprovenNpcObservations)(world, sess,
                    typedArgs, submittedInput || userInput);
                const committed = (0, __hordeExtractPorts_____.commitWorldTurnReceipt)(world, sess, knowledgeSafeReceipt.receipt,
                    { ...candidateContext, deferFeedback: true }, source);
                (0, __hordeExtractPorts_____.worldActionResolutionFailures)(committed.validation.receipt,
                    submittedInput || userInput, compiled ? { ...receiptContext, specialCommand: true } : receiptContext).forEach(failure =>
                    committed.audit.rejected.push(failure));
                if (compiled) {
                    const usedPlayerProofs = new Set();
                    const mechanicalProofRejected = committed.audit.rejected.some(failure =>
                        ['event', 'mechanic', 'inventory', 'movement', 'checks', 'condition'].includes(failure.type))
                        || (committed.actionResult?.inventoryFailures || []).length > 0
                        || (committed.actionResult?.transactionResults || []).some(item => !item.success)
                        || committed.actionResult?.movementResult?.ok === false
                        || (committed.actionResult?.moduleRejections || []).length > 0;
                    for (const [actionIndex, action] of compiled.actions.entries()) {
                        const precommittedForAction = compiled.actions.length === 1
                            && HordeWorldSceneDraft.simpleRequest(action.request)
                            ? candidateContext.precommittedAction
                            : (() => {
                                const request = String(action.request || '').replace(/^\s*(?:and|then)\s+/i, 'You ');
                                const command = (0, __hordeExtractPorts_____.normalizeWorldPlayerDoorCommand)(world, sess, request);
                                const doorVerb = /^(?:i|we|you)\s+(re[ -]?lock|lock|unlock|open)\b/i.exec(command)?.[1]?.toLowerCase();
                                const doorTarget = /\b(?:door|gate|entrance|exit)\s+(?:to|into|of)\s+([^,.;!?]+)/i.exec(command)?.[1];
                                const doorMatches = committedDoor && doorVerb
                                    && HordeWorldSceneDraft.simpleRequest(command)
                                    && (committedDoor.action === 'locked' ? /^(?:re[ -]?lock|lock)$/.test(doorVerb) : /^(?:unlock|open)$/.test(doorVerb))
                                    && (!doorTarget || [committedDoor.targetName, committedDoor.toId]
                                        .some(name => (0, __hordeExtractPorts_____.normalizeLocationSearchText)(name) === (0, __hordeExtractPorts_____.worldRequestedDoorTargetName)(doorTarget)));
                                const moveTarget = committedMovement && (0, __hordeExtractPorts_____.extractUserMovementTarget)(request);
                                const moveMatches = moveTarget && (0, __hordeExtractPorts_____.resolveWorldMovementTarget)(receiptView,
                                    receiptPlayerStart, moveTarget, true, sess)?.id === committedMovement.destinationId
                                    && (HordeWorldSceneDraft.simpleRequest(request) || (0, __hordeExtractPorts_____.worldDraggedCompanionIntent)(request));
                                const outfit = committedOutfit && (0, __hordeExtractPorts_____.detectPlayerOutfitIntent)(request);
                                const outfitMatches = outfit && outfit.mode === committedOutfit.mode
                                    && outfit.item.toLowerCase() === committedOutfit.item.toLowerCase()
                                    && HordeWorldSceneDraft.simpleRequest(request);
                                return !!(doorMatches || moveMatches || outfitMatches);
                            })();
                        const proposedPlayerEvents = (compiled.receipt.events || []).filter(event =>
                            event?.actor_id === 'player' && event.status === 'completed');
                        const acceptedPlayerEvents = mechanicalProofRejected ? []
                            : committed.validation.acceptedEvents || [];
                        const matchingProofIndex = action.kind === 'physical' && action.status === 'resolved'
                            ? acceptedPlayerEvents.findIndex((event, index) =>
                                !usedPlayerProofs.has(index) && event?.actor_id === 'player'
                                && event.status === 'completed' && event.evidence === action.response)
                            : -1;
                        if (matchingProofIndex >= 0) usedPlayerProofs.add(matchingProofIndex);
                        const scopedReceipt = action.kind === 'physical' && action.status === 'resolved'
                            ? { ...committed.validation.receipt,
                                events: matchingProofIndex < 0 ? [] : [acceptedPlayerEvents[matchingProofIndex]] }
                            : committed.validation.receipt;
                        (0, __hordeExtractPorts_____.worldActionResolutionFailures)({ ...scopedReceipt,
                            action_resolution: { kind: action.kind, status: action.status, outcome: action.response } },
                        action.request, { ...candidateContext, sceneDraft: true, currentTotalMinutes,
                            precommittedAction: precommittedForAction,
                            actionIndex, proofStatus: proposedPlayerEvents.some(event =>
                                event.evidence === action.response) ? 'invalid' : 'missing',
                            verifiedLocalInteraction: action.verifiedLocalInteraction === true })
                            .forEach(failure => committed.audit.rejected.push(failure));
                    }
                    (0, __hordeExtractPorts_____.worldFinalNarrativeConflicts)(world, beforeScene, sess, candidateContext.narrativeText,
                        submittedInput || userInput, committed.validation.receipt, committedDoor).forEach(conflict =>
                        committed.audit.rejected.push({ type: 'narrative', ...conflict }));
                    if (knowledgeSafeReceipt.dropped) committed.audit.rejected.push({
                        reason: 'unproven_scene_knowledge', type: 'speech', detail: 'A declared knowledge change was rejected.' });
                    committed.audit.protocol = draft.protocol;
                    committed.audit.actions = compiled.actions;
                    if (compiled.unaddressedRequest)
                        committed.audit.unaddressed_player_request = compiled.unaddressedRequest;
                }
                if (knowledgeSafeReceipt.dropped) committed.audit.knowledgeDrops = knowledgeSafeReceipt.dropped;
                const actionResult = committed.actionResult || {};
                const resultTree = [];
                const collectResult = (result, depth = 0) => {
                    if (!result || depth > 3) return;
                    resultTree.push(result);
                    (result.checkOutcomeResults || []).forEach(child => collectResult(child, depth + 1));
                };
                collectResult(actionResult);
                if (narratedCheckRequired && !resultTree.some(result =>
                    (result.checkResults || []).length > 0)) committed.audit.rejected.push({
                    index: -1, type: 'checks', reason: 'unregistered_requested_check',
                    actor_id: 'player', detail: 'The scene explicitly required a roll, but no check was registered.'
                });
                const proposedLedger = (0, __hordeExtractPorts_____.normalizeWorldTurnReceipt)(world, sess,
                    knowledgeSafeReceipt.receipt).state_updates.ledger_update;
                const falseExitClaim = proposedLedger
                    ? (0, __hordeExtractPorts_____.worldLockedExitClaimConflict)(world, sess, proposedLedger) : null;
                if (falseExitClaim) committed.audit.rejected.push({
                    index: -1, type: 'ledger_update', reason: falseExitClaim.reason,
                    actor_id: 'player', detail: falseExitClaim.detail
                });
                const movementOk = resultTree.every(result => !result.movementResult || result.movementResult.ok);
                const transactionsOk = resultTree.every(result =>
                    (result.transactionResults || []).every(transaction => transaction.success));
                const inventoryOk = resultTree.every(result => (result.inventoryFailures || []).length === 0);
                const checksOk = resultTree.every(result => (result.checkResults || []).every(check =>
                    check.success || (!check.reason && check.failureCost?.applied !== false)));
                const conditionsOk = resultTree.every(result =>
                    (result.conditionResults || []).every(condition => condition.success));
                const statUpdatesOk = resultTree.every(result =>
                    !result.statResult || (result.statResult.rejected || []).length === 0);
                const modulesOk = resultTree.every(result => (result.moduleRejections || []).length === 0);
                for (const result of resultTree) {
                    for (const problem of [...(result.moduleRejections || []), ...(result.inventoryFailures || []),
                        ...(result.statResult?.rejected || [])]) committed.audit.rejected.push({
                        type:'mechanic', reason:problem.reason || 'rejected_update',
                        detail:JSON.stringify(problem).slice(0,1200)
                    });
                    for (const check of result.checkResults || []) if (check.reason || check.failureCost?.applied === false)
                        committed.audit.rejected.push({type:'checks',reason:check.reason || check.failureCost.reason,
                            detail:JSON.stringify(check.failureCost || check).slice(0,1200)});
                }
                const requestedWait = !committedMovement && !committedOutfit
                    ? (0, __hordeExtractPorts_____.parseExplicitWorldWaitMinutes)(submittedInput || userInput, currentTotalMinutes) : null;
                if ((0, __hordeExtractPorts_____.worldWaitNarrativeContradictsPlayerPresence)(world, sess,
                    submittedInput || userInput, candidateContext.narrativeText, currentTotalMinutes)) {
                    committed.audit.rejected.push({ index: -1, type: 'narrative',
                        reason: 'observed_player_reported_missing', actor_id: 'player',
                        detail: 'The scene observes the present player, then reports that same person missing.' });
                }
                (0, __hordeExtractPorts_____.worldUnmetConditionalSearchClaims)(world, sess, committed.validation,
                    candidateContext.narrativeText).forEach(conflict => committed.audit.rejected.push({
                    index: -1, type: 'narrative', actor_id: 'player', ...conflict
                }));
                if (requestedWait && (0, __hordeExtractPorts_____.worldNarrativeCompletesExplicitWait)(candidateContext.narrativeText)) {
                    const recordedWait = Math.max(0, Number(committed.validation.legacyArgs.time_skip_minutes) || 0,
                        ...committed.validation.acceptedEvents.filter(event => event.type === 'time')
                            .map(event => Number(event.minutes_elapsed) || 0));
                    if (recordedWait + 5 < requestedWait) committed.audit.rejected.push({
                        index: -1, type: 'time', reason: 'explicit_wait_time_uncommitted', actor_id: 'player',
                        detail: `The scene says the requested ${requestedWait}-minute wait completed, but the receipt records ${recordedWait} minutes.`
                    });
                }
                const receipt = committed.validation.receipt;
                const routeAssertions = [candidateContext.narrativeText, receipt.summary,
                    committed.validation.legacyArgs.ledger_update,
                    ...committed.validation.acceptedEvents.filter(event => event.type === 'environment'
                        && event.status === 'completed').map(event => event.evidence)];
                const uncommittedRoutes = new Map();
                routeAssertions.forEach(assertion => (0, __hordeExtractPorts_____.worldNarratedUncommittedRouteClosures)(world, sess, assertion)
                    .forEach(location => uncommittedRoutes.set(location.id, location)));
                uncommittedRoutes.forEach(location => committed.audit.rejected.push({
                    index: -1, type: 'location_state_updates',
                    reason: 'narrated_route_closure_uncommitted', actor_id: 'player',
                    detail: `${location.name} (${location.id}) was asserted cut off, but its resulting state has no route-blocking condition.`
                }));
                const auditOk = (committed.audit?.rejected || []).length === 0;
                const accepted = movementOk && transactionsOk && inventoryOk && checksOk && conditionsOk
                    && statUpdatesOk && modulesOk && auditOk;
                return { committed, actionResult, accepted, movementOk, transactionsOk,
                    inventoryOk, inventoryFailures: resultTree.flatMap(result => result.inventoryFailures || []),
                    checksOk, conditionsOk, statUpdatesOk, modulesOk };
            }, candidate => candidate.accepted);
            if (turnCallAudit?.metrics) turnCallAudit.metrics.localValidationMs += Math.round(performance.now() - validationStarted);
            if (!attempt.accepted && allowSummarySalvage) {
                const rejected = attempt.result?.committed?.audit?.rejected || [];
                if (rejected.length === 1 && rejected[0].reason === 'conditional_deadline_not_met'
                    && rejected[0].summaryOnly === true && isPlainObject(args)) {
                    // A repair can get the state and visible scene right but
                    // overstate an unfulfilled promise only in its private
                    // summary. Retry atomically with that unsupported
                    // sentence removed; do not discard the witnessed scene.
                    return await commitReceiptCandidate({ ...args, summary: rejected[0].safeSummary },
                        source, false);
                }
            }
            if (!attempt.accepted) {
                rejectedReceiptProposal = modelProposal;
                receiptValidationFeedback = (attempt.result?.committed?.audit?.rejected || [])
                    .slice(0, 12).map(item => ({ index: item.index, reason: item.reason, type: item.type,
                        detail: item.detail, actor_id: item.actor_id,
                        ...(Number.isInteger(item.actionIndex) ? { actionIndex: item.actionIndex,
                            actionRequest: item.actionRequest, proofStatus: item.proofStatus } : {}) }));
                if (!receiptValidationFeedback.length) receiptValidationFeedback = [{
                    reason: 'reducer_rejected', type: 'receipt',
                    detail: 'A proposed mechanic could not be applied to the authoritative world state.'
                }];
            }
            if (attempt.accepted) {
                receiptValidationFeedback = [];
                rejectedReceiptProposal = null;
                acceptedTurnReceipt = attempt.result.committed.validation.receipt;
                pendingWorldActionFeedback = attempt.result.actionResult;
                if (compiled) {
                    acceptedSceneDraft = compiled;
                    fullText = compiled.narrative;
                    if (compactScene && source === 'tool_call' && dialogueDisplay
                        && compiled.speech.some(row => row.speaker === turnCallAudit.focusedSpeaker
                            && row.statement === dialogueDisplay.quote && row.listeners.includes('player'))
                        && fullText.includes(dialogueDisplay.beat)) {
                        fullText = dialogueDisplay.text;
                        turnCallAudit.resolvedIntentNarration = { accepted: true, source: 'attributed_dialogue' };
                    }
                }
            }
            return attempt.result;
        };
        const commitReceiptCandidate = async (...parameters) => {
            const result = await commitReceiptCandidateUnchecked(...parameters);
            if (linkedWorldTurn && !result.accepted) linkedTurnFailures.push({
                source: parameters[1],
                reasons: receiptValidationFeedback.slice(0, 8).map(item => ({
                    reason: String(item.reason || '').slice(0, 100),
                    detail: String(item.detail || item.cause || '').slice(0, 300),
                    actionId: String(item.action_id || '').slice(0, 120),
                    ...(item.reason === 'unwitnessed_companion_or_actor_move' ? {
                        proposedMoves: item.proposedMoves,
                        proposedEvents: item.proposedEvents,
                        missingWitnesses: item.missingWitnesses
                    } : {})
                })),
                proposal: JSON.stringify(parameters[0] || {}).slice(0, 4000)
            });
            if (serverBoundTurns && !result.accepted && !firstRejectedActionProposal
                && Array.isArray(parameters[0]?.actions))
                firstRejectedActionProposal = (0, __hordeExtractPorts_____.safeJsonClone)(parameters[0]);
            return result;
        };
        for (const call of toolCalls) {
            let responsePayload = { success: true, status: 'Action processed.' };
            let candidateStarted = false;
            try {
                const args = sceneDrafts && call.function.name === 'commit_world_turn'
                    ? HordeWorldSceneDraft.decode(call.function.arguments) : (0, __hordeExtractPorts_____.parseWorldToolArguments)(call.function.arguments || '{}');
                if (!args) throw new Error('The provider returned malformed JSON function arguments.');
                if (call.function.name === 'investigate_secret') {
                    const secret = currentSecrets.find(item => item.label === args.label);
                    if (secret) {
                        // The secret's text may be returned to the model now,
                        // but revealing it to the saved player timeline must
                        // wait for this turn's mandatory receipt. Otherwise a
                        // tool-only response can mutate canon and then fail.
                        pendingSecretReveals.push(args.label);
                        responsePayload = { success: true, truth: secret.truth, status: 'SECRET UNLOCKED' };
                    } else {
                        responsePayload = { success: false, status: 'Secret not found' };
                    }
                } else if (call.function.name === 'commit_world_turn') {
                    // Some OpenAI-compatible providers emit more than one tool
                    // candidate even with parallel_tool_calls:false. A rejected
                    // proposal has not committed canon; allow the next candidate
                    // to be validated. Never apply a second accepted receipt.
                    if (successfulStateCall) throw new Error('Duplicate commit_world_turn ignored; exactly one accepted receipt is allowed per turn.');
                    stateCallSeen = true;
                    const receipt = (0, __hordeExtractPorts_____.unwrapWorldTurnReceipt)(args) || args;
                    const validEnvelope = (sceneDrafts && HordeWorldSceneDraft.isDraft(receipt))
                        || (isPlainObject(receipt.scene)
                        && Array.isArray(receipt.events) && Array.isArray(receipt.entity_updates));
                    if (!validEnvelope) throw new Error('Turn receipt must include scene, events, and entity_updates.');
                    candidateStarted = true;
                    let candidate = await commitReceiptCandidate(receipt, 'tool_call');
                    if (!candidate.accepted && !HordeWorldSceneDraft.isDraft(receipt)) {
                        const checkOnly = (0, __hordeExtractPorts_____.buildSafeCheckOnlyWorldReceipt)(world, sess, receipt, receiptContext);
                        if (checkOnly) {
                            const salvaged = await commitReceiptCandidate(checkOnly, 'tool_call_check_salvage');
                            if (salvaged.accepted) {
                                candidate = salvaged;
                                candidate.committed.audit.salvaged = 'noncommitting_check_attempt_only';
                            }
                        }
                    }
                    const { committed, actionResult } = candidate;
                    const updatedLoc = world.locations.find(location => location.id === sess.playerLocation);
                    const movement = actionResult?.movementResult;
                    const transactionResults = actionResult?.transactionResults || [];
                    const transactionsOk = candidate.transactionsOk;
                    const checkResults = actionResult?.checkResults || [];
                    if (candidate.accepted) {
                        resolvedCheckResult = checkResults.find(result => !result.pending && !result.reason) || resolvedCheckResult;
                        if (resolvedCheckResult) resolvedCheckThisTurn = true;
                    }
                    const checksOk = candidate.checksOk;
                    const conditionResults = actionResult?.conditionResults || [];
                    const conditionsOk = candidate.conditionsOk;
                    const statUpdatesOk = candidate.statUpdatesOk;
                    const moduleRejections = actionResult?.moduleRejections || [];
                    const modulesOk = candidate.modulesOk;
                    if (candidate.accepted && actionResult?.ledgerEntry) structuredChronicle = actionResult.ledgerEntry;
                    responsePayload = {
                        success: candidate.accepted,
                        new_location: updatedLoc?.name || 'Unknown',
                        movement_path: movement?.path || [],
                        quest_updates: actionResult?.questResult || null,
                        stat_updates: actionResult?.statResult || null,
                        transactions: transactionResults,
                        inventory_failures: candidate.inventoryFailures || [],
                        checks: checkResults,
                        capability_progress: actionResult?.capabilityProgressResults || [],
                        player_conditions: conditionResults,
                        disabled_actions: moduleRejections,
                        receipt_audit: committed.audit,
                        player_state: actionResult?.playerState || null,
                        status: movement && !movement.ok
                            ? `Movement rejected: ${movement.reason}. Use a destination connected through the exit graph.`
                            : !transactionsOk
                                ? 'One or more transactions were rejected. Narrate the refusal; do not give/take items or currency.'
                                : !candidate.inventoryOk
                                    ? `Inventory change rejected (${candidate.inventoryFailures?.[0]?.reason || 'invalid_item'}). Name one owned item exactly or narrate the failed action.`
                                : !statUpdatesOk
                                    ? 'One or more stat changes were rejected.'
                                    : !checksOk
                                        ? 'A check resolved, but its declared failure cost was invalid and was not applied.'
                                        : !conditionsOk
                                            ? 'One or more player condition updates were rejected.'
                                        : !modulesOk
                                            ? 'One or more requested mechanics are disabled by this world’s rules profile.'
                                    : committed.audit.rejected.length
                                        ? `Turn receipt rejected: ${committed.audit.rejected.length} invalid proposal(s); staged session changes were restored.`
                                        : 'Canonical turn committed.'
                    };
                    successfulStateCall = candidate.accepted;
                } else {
                    responsePayload = { success: false, status: `Unknown tool "${call.function.name || '(missing name)'}".` };
                }
            } catch (error) {
                if (error?.code === 'WORLD_TURN_PERSISTENCE_FAILED') throw error;
                if (linkedWorldTurn && candidateStarted) throw error;
                console.error('Horde Engine: Failed to parse tool call', error);
                if (sceneDrafts && call.function.name === 'commit_world_turn' && !successfulStateCall
                    && !receiptValidationFeedback.length) {
                    receiptValidationFeedback = [{ reason: sceneProtocol === 'scene_draft_v3'
                        ? HordeWorldSceneDraft.transportFailureReason(call.function.arguments, lastFinishReason)
                        : 'invalid_tool_arguments', type: 'transport', detail: error.message }];
                    rejectedReceiptProposal = {unparsedArguments:String(call.function.arguments || '').slice(0,16000)};
                }
                responsePayload = { success: false, status: error.message };
            }
            toolResponses.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(responsePayload) });
        }

        // --- TURN RECEIPT RESCUE ---
        const rejectedCheckProposal = !successfulStateCall && toolCalls.some(call => {
            if (call.function?.name !== 'commit_world_turn') return false;
            try {
                const proposal = (0, __hordeExtractPorts_____.unwrapWorldTurnReceipt)((0, __hordeExtractPorts_____.parseWorldToolArguments)(call.function.arguments || '{}'))
                    || (0, __hordeExtractPorts_____.parseWorldToolArguments)(call.function.arguments || '{}');
                return Array.isArray(proposal?.checks) || isPlainObject(proposal?.checks)
                    || Array.isArray(proposal?.effects?.checks)
                    || isPlainObject(proposal?.effects?.checks)
                    || Array.isArray(proposal?.state_updates?.checks)
                    || isPlainObject(proposal?.state_updates?.checks);
            } catch { return false; }
        });
        if (rejectedCheckProposal && (0, __hordeExtractPorts_____.normalizeWorldGameRules)(world).modules.checks) {
            narratedCheckRequired = true;
        }
        // Providers that print the mandatory receipt instead of calling the
        // tool still pass through the same validator and reducer.
        let inlineStateApplied = false;
        let conversationReceiptApplied = false;
        if (!successfulStateCall && !earlyDraftFailure) {
            const decodedDraft = sceneDrafts ? HordeWorldSceneDraft.decode(fullText) : null;
            const inlineReceipt = decodedDraft || (!sceneJsonTransport
                ? (0, __hordeExtractPorts_____.extractInlineWorldTurnReceipt)(fullText) : null);
            if (!deterministicMoveDraft && sceneJsonTransport && !inlineReceipt
                && (sceneProtocol !== 'scene_draft_v2' || /^\s*(?:[\[{]|<|\x60{3})/.test(fullText))) {
                rejectedReceiptProposal = { raw: fullText.slice(0, 16000) };
                receiptValidationFeedback = [{ type: 'scene_draft',
                    reason: sceneProtocol === 'scene_draft_v3'
                        ? HordeWorldSceneDraft.transportFailureReason(fullText, lastFinishReason)
                        : 'invalid_json_transport',
                    detail: 'Return one complete valid JSON object. Do not include surrounding prose, function tokens or malformed strings.' }];
            }
            if (inlineReceipt) {
                try {
                    const candidate = await commitReceiptCandidate(inlineReceipt, 'inline_receipt');
                    if (!candidate.accepted) {
                        const reasons = (candidate.committed?.audit?.rejected || [])
                            .map(item => item.reason).filter(Boolean).slice(0, 6);
                        const rejection = new Error(`Inline turn receipt was rejected: ${reasons.join(', ') || 'invalid state candidate'}.`);
                        rejection.code = 'WORLD_RECEIPT_REJECTED';
                        throw rejection;
                    }
                    if (candidate.actionResult?.ledgerEntry) structuredChronicle = candidate.actionResult.ledgerEntry;
                    resolvedCheckResult = (candidate.actionResult?.checkResults || []).find(result =>
                        !result.pending && !result.reason) || resolvedCheckResult;
                    if (resolvedCheckResult) resolvedCheckThisTurn = true;
                    inlineStateApplied = true;
                    console.warn(`Horde Engine: model emitted its turn receipt as text — recovered and validated it.`);
                } catch (error) {
                    if (error?.code === 'WORLD_TURN_PERSISTENCE_FAILED') throw error;
                    if (linkedWorldTurn && error?.code !== 'WORLD_RECEIPT_REJECTED') throw error;
                    console.error('Horde Engine: inline turn receipt failed validation', error);
                }
            }
        }

        // Plain prose can resolve a V2 observation or question with an empty
        // draft. The normal validator still checks every claim in the prose.
        if (sceneDrafts && sceneProtocol === 'scene_draft_v2' && !linkedWorldTurn
            && !successfulStateCall && !inlineStateApplied && !stateCallSeen
            && !rejectedReceiptProposal && !rejectedCheckProposal && !narratedCheckRequired
            && !committedMovement && !committedDoor && !committedOutfit && !sess.pendingCheck && !sess.pendingChecks?.length
            && !streamFinishFailure) {
            const draft = __hordeExtractPorts_____.worldConversationDraft(submittedInput || userInput, fullText, command, world, sess);
            if (draft && (await commitReceiptCandidate(draft, 'conversation_scene')).accepted) {
                inlineStateApplied = true;
                conversationReceiptApplied = true;
            }
        }

        // Provider metadata sometimes leaks into the root of an otherwise
        // complete bound draft (for example, a root `status`). Remove only a
        // field that the binder explicitly identified at the root. Nested
        // action status, effects, speech and every receipt proof remain intact.
        if (!successfulStateCall && !inlineStateApplied && serverBoundTurns
            && isPlainObject(rejectedReceiptProposal)) {
            const unsupportedRootFields = receiptValidationFeedback.filter(item =>
                item.reason === 'unsupported_bound_field'
                && /^\.[a-zA-Z_][a-zA-Z0-9_]*$/u.test(String(item.detail || '')))
                .map(item => item.detail.slice(1));
            if (unsupportedRootFields.length && unsupportedRootFields.every(field =>
                !['protocol', 'actions', 'reactions', 'effects', 'events', 'speech'].includes(field))) {
                const normalized = (0, __hordeExtractPorts_____.safeJsonClone)(rejectedReceiptProposal);
                unsupportedRootFields.forEach(field => { delete normalized[field]; });
                const candidate = await commitReceiptCandidate(normalized, 'root_field_normalization');
                if (candidate.accepted) {
                    inlineStateApplied = true;
                    turnCallAudit.rootFieldNormalization = unsupportedRootFields;
                }
            }
        }

        // A receipt is required even on a no-change conversation turn. Ask for
        // only the missing structured receipt; never regenerate or alter the
        // already-written narrative. This repair request runs only when the
        // provider failed the primary contract.
        let repairedReceiptApplied = false;
        let receiptRepairTimedOut = false;
        const receiptRepairNeeded = resolveFirst || stateCallSeen || !!committedMovement || !!committedDoor || !!committedOutfit
            || (0, __hordeExtractPorts_____.shouldRepairMissingWorldReceipt)(world, command, submittedInput || userInput, fullText);
        if (!successfulStateCall && !inlineStateApplied
            && (resolveFirst || fullText.trim() || rejectedCheckProposal || stateCallSeen) && receiptRepairNeeded) {
            try {
                if (dmTypingLabel) dmTypingLabel.textContent = 'DM is reconciling the world state...';
                setPendingStatus('DM is reconciling the world state...');
                console.warn('Horde Engine: original World draft rejected', receiptValidationFeedback);
                if (linkedWorldTurn && !linkedTurnFailures.length && receiptValidationFeedback.length)
                    linkedTurnFailures.push({ source: 'main_transport', reasons:
                        receiptValidationFeedback.slice(0, 8).map(item => ({
                            reason: String(item.reason || '').slice(0, 100),
                            detail: String(item.detail || '').slice(0, 300) })),
                        proposal: JSON.stringify(rejectedReceiptProposal || {}).slice(0, 4000) });
                const repairFrame = (0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess);
                const repairNarrative = (0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(fullText);
                const repairNames = `${submittedInput || userInput} ${repairNarrative}`.toLowerCase();
                const repairKnownActors = (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(npc =>
                    repairFrame.present_character_ids.includes(npc.id)
                    || repairNames.includes(String(npc.name || '').toLowerCase())).slice(0, 30)
                    .map(npc => ({ id: npc.id, name: npc.name }));
                const nearbyRepairIds = new Set(((0, __hordeExtractPorts_____.worldLoreContextSnapshots).get(sess.id)?.placeIndex || []).map(place => place.id));
                const repairKnownLocations = (receiptView.locations || []).filter(location =>
                    location.id === sess.playerLocation || nearbyRepairIds.has(location.id)
                    || (location.name && repairNames.includes(String(location.name).toLowerCase()))
                    || repairNames.includes(String(location.id).toLowerCase())).slice(0, 24)
                    .map(location => ({ id: location.id, name: location.name }));
                const repairRoomItems = (receiptView.entities || []).filter(item =>
                    item.type === 'item' && (sess.entityStates?.[item.id]?.location
                        || item.locationId || item.location || item.startLocation) === sess.playerLocation)
                    .slice(0, 40).map(item => ({ id: item.id, name: item.name,
                        container_id: sess.entityStates?.[item.id]?.containerId
                            || item.properties?.containerId || null,
                        reachable: sess.entityStates?.[item.id]?.reachable !== false
                            && item.properties?.reachable !== false }));
                const currentRepairLocation = (0, __hordeExtractPorts_____.getLocationRef)(receiptView, sess.playerLocation);
                const localCheckExits = (currentRepairLocation?.exits || []).filter(exit =>
                    exit && typeof exit === 'object' && exit.allowCheckUnlock === true
                    && (0, __hordeExtractPorts_____.resolveWorldExitTarget)(receiptView, exit));
                const repairRollableStats = (world.hudConfig?.stats || []).filter(stat =>
                    stat.roll?.enabled === true).map(stat => stat.id);
                const checkRepairInstruction = narratedCheckRequired
                    ? `\nCRITICAL: ${rejectedCheckProposal ? 'A rejected tool proposal requested a dice check; no outcome was committed.' : 'The narrative explicitly requests a dice check.'} The requested roll IS pending state even before an outcome; state_updates:{} and a no-check receipt are invalid. Use state_updates:{"checks":[{"label":"specific action","stat_id":"exact rollable stat ID","difficulty":${diceConfig.defaultDifficulty},"on_success":{},"on_failure":{}}]} — checks MUST be an ARRAY with exactly one object, not a singleton object. The key is stat_id, NEVER rollable_stat_id. Rollable IDs: ${JSON.stringify(repairRollableStats)}. Use the narrative's numeric DC if present; otherwise use this World's default difficulty ${diceConfig.defaultDifficulty}. Put every result-dependent mutation inside the flat on_success/on_failure objects; never nest events, entity_updates or state_updates inside them and never supply a roll or force_resolve. An unresolved attempt has events:[] and entity_updates:[] unless an independent durable action already completed; do not invent an improvised inventory item from narrative materials. The engine will roll or queue the player roll according to this World's configured mode. Represent failure costs only with supported fields; do not invent an item or condition. Local check-unlockable exits: ${JSON.stringify(localCheckExits.map(exit => ({ from_location_id: currentRepairLocation.id, to_location_id: (0, __hordeExtractPorts_____.resolveWorldExitTarget)(receiptView, exit).id })))}. If this is the gate-opening check, put exactly on_success:{"exit_unlocks":[{"from_location_id":"${currentRepairLocation?.id || ''}","to_location_id":"<exact local ID>"}]} inside the check, never at the receipt top level.`
                    : '';
                const actionRepairInstruction = resolveFirst
                    ? '\nCURRENT PLAYER ACTION CONTRACT: Include root action_resolution:{kind,status,outcome}. kind is physical|speech|question|observation|travel|wait|other; status is resolved|answered|attempted|pending_check|blocked|needs_clarification. outcome is one concrete player-facing sentence about every part of the current action. Classify a request or permission for an NPC to do something as speech/question, not as a completed physical action by the player. A resolved physical act needs a completed player event or check, except for an action explicitly precommitted by the engine. For kind physical with status attempted, include events:[{type:"interaction",actor_id:"player",status:"attempted",evidence:"exact attempted-action sentence from the narrative"}]; this records the attempt without claiming success. A pending check needs one structured check. Use only authored or explicitly player-introduced people; do not invent a porter, helper, guard or other role NPC. If the player asked for help, answer through a known NPC and do not claim an unrecorded transfer. If the player asked for a deadline, give the answer and schedule an urgent world_event, or explicitly state that the NPC has not answered. Do not call a generic room description an answer to the action.'
                        + (committedDoor ? `\nThe player already ${committedDoor.action === 'locked' ? 'locked' : 'opened'} the mapped door with the required item. Describe that result without adding a duplicate event or exit_unlocks effect.` : '')
                    : '';
                const waitRepairInstruction = (0, __hordeExtractPorts_____.worldWaitReceiptRepairInstruction)(submittedInput || userInput,
                    repairNarrative, currentTotalMinutes);
                const repairPrompt = `[WORLD TURN RECEIPT REPAIR]\n${repairNarrative && !resolveFirst ? 'The narrative below has already been shown and MUST NOT be rewritten.' : 'The draft below has NOT been shown. Repair the state and player-action disposition before final narration.'} Return one JSON object only, no prose or code fence. Required top-level keys: scene (object), events (array), entity_updates (array), state_updates (OBJECT, never an array), summary (string).\nPrevious proposal was rejected for these exact reasons: ${JSON.stringify(receiptValidationFeedback)}. Rejected proposal: ${JSON.stringify(rejectedReceiptProposal).slice(0, 7000)}. Correct those reasons; do not repeat the same invalid fields. Valid event types: movement, escort, activity, interaction, outfit, inventory, condition, time, observation, status, relationship, quest, discovery, environment, dialogue, other. Every event MUST have type, status and actor_id. Valid state_updates fields: ${JSON.stringify((0, __hordeExtractPorts_____.ENGINE_STATE_KEYS).filter(key => key !== 'location_id'))}. A deadline uses state_updates.world_events (array), not a custom deadline key. A location condition uses state_updates.location_state_updates (array), not location_states.\nscene must have player_location_id, player_location_changed (boolean), present_character_ids (complete NPC ID array). Every event must have type, status and actor_id; movement uses type="movement", status="completed", from_location_id, to_location_id, movement_mode (voluntary|forced|carried|vehicle|fall|teleport), evidence. A completed player pickup uses events:[{type:"inventory",status:"completed",actor_id:"player",action:"add",item:"exact item name",evidence:"completed narrative action"}]; never invent inventory_added or put ordinary inventory_add at the root or in state_updates. An offered or held-out item is not a player pickup until the player takes or accepts it, or the NPC actually puts it in the player's hands; asking grants nothing. entity_updates entries use entity_id, location_id, activity, interacting_with.\nKnown NPC IDs and names: ${JSON.stringify(repairKnownActors)}. Use these IDs, not invented aliases. Known location IDs and names: ${JSON.stringify(repairKnownLocations)}. Use exact location ids for lasting conditions. If the narrative newly NAMES an unnamed person, add state_updates.npc_introduced:[{id:"npc_unique_name",name:"Full Name",description:"...",persona:"..."}] and use exactly that id in scene.present_character_ids and entity_updates. A newly introduced NPC starts in the current scene; do not add an invented movement event for their introduction. Anonymous villagers, guards and crowds are not named NPCs; do not invent numbered people or guards for them.\nNPC movement never changes player location. Intent, attempts, dialogue claims and hypotheticals are not completed events. If nothing durable changed, use events:[], entity_updates:[], state_updates:{} and the current scene.${checkRepairInstruction}${waitRepairInstruction}${actionRepairInstruction}\nAuthoritative player start: ${receiptPlayerStart}. Current location: ${repairFrame.player_location_id}. scene.player_location_changed MUST be ${repairFrame.player_location_id !== receiptPlayerStart}. The player's completed route was already applied locally; do not duplicate it.\nAuthoritative pre-repair scene: ${JSON.stringify(repairFrame)}\nPlayer input: ${JSON.stringify(String(submittedInput || userInput))}\nNarrative: ${JSON.stringify(String(repairNarrative).slice(0, 7000))}`;
                const repairBody = {
                    model: (0, __hordeExtractPorts_____.structuredModelFor)(world),
                    stream: false,
                    max_tokens: 1800,
                    temperature: 0,
                    messages: [{ role: 'system', content: repairPrompt.replace(/\nPlayer input: [^\n]*/u, '')
                        + '\nFor checks, stat_id is required whenever a rollable stat is available. Put prose-only outcomes in check.success_text and check.failure_text, not in on_success.summary/on_failure.summary. Those branch objects contain only supported durable state mutations; use {} when there are none.'
                        + (0, __hordeExtractPorts_____.worldRouteClosureReceiptRepairInstruction)(world, sess, repairNarrative)
                        + '\nA status event changes only NPC lifecycle: next_status must be alive, dead or gone. Do not use a status event for an activity, pose, mood or temporary condition.'
                        + '\nA factual closure asserted in summary, ledger_update or a completed environment event also requires an exact-ID route-blocking location_state_update. An NPC report alone is unverified testimony.'
                        + (0, __hordeExtractPorts_____.WORLD_RESTRAINT_REPAIR_RULE) }]
                };
                repairBody.messages[0].content += '\nGROUNDING OVERRIDE: Ignore any earlier wording that suggests adding a newly named person just because the narrative mentions them. Use only people present in authored world data or explicitly introduced by the player. Never invent a porter, helper, guard, servant or other role NPC. A request for an NPC to do something is the player speaking, not the player completing that physical action.';
                repairBody.messages[0].content += '\nCONTINUATION RULE: If you repair narrative passages or action_resolution.outcome, start with an observed consequence, obstacle, NPC answer, or new event. Do not recite or paraphrase the final user message as narrator. Keep a quoted player phrase only inside a clearly attributed NPC response.';
                const repairingScene = sceneDrafts;
                if (repairingScene) {
                    const movementFailures = receiptValidationFeedback.some(item =>
                        ['unknown_destination', 'npc_access_denied', 'unreachable_npc_destination', 'player_movement_not_authorized',
                            'insufficient_travel_time', 'actor_in_transit'].includes(item.reason));
                    const movementCorrection = movementFailures ? (() => {
                        const actorIds = [...new Set(receiptValidationFeedback.map(item => item.actor_id)
                            .filter(id => id && id !== 'player'))].slice(0, 6);
                        const npcOptions = actorIds.map(id => {
                            const from = sess.entityStates?.[id]?.location;
                            const local = (0, __hordeExtractPorts_____.getLocationRef)(receiptView, from);
                            return { npc_id: id, from: from || null,
                                valid_next_ids: (local?.exits || []).map(exit => (0, __hordeExtractPorts_____.resolveWorldExitTarget)(receiptView, exit)?.id)
                                    .filter(to => to && (0, __hordeExtractPorts_____.worldNpcJourneyEdge)(receiptView, sess, id, from, to))
                                    .slice(0, 6) };
                        });
                        return `\nMOVEMENT CORRECTION: The rejected movements are not canon. Player location remains ${sess.playerLocation}; authorized player destination for this turn: ${receiptAuthorizedTarget?.id || 'none'}. NPC permitted adjacent IDs (possible future steps, NOT completed arrivals): ${JSON.stringify(npcOptions)}. A tour invitation or agreement is not a completed move by itself. Remove denied or premature movement events AND rewrite any passage that claims those arrivals; describe the surroundings or an offered next step from the current place instead. If there is no completed movement, use events:[] and effects:{} for movement. Do not replace a rejected move with a teleport, invented route or unearned discovery.`;
                    })() : '';
                    turnCallAudit.correctionReasons = receiptValidationFeedback.map(item => ({
                        reason: item.reason, type: item.type, detail: String(item.detail || '').slice(0, 300),
                        ...(Number.isInteger(item.actionIndex) ? { actionIndex: item.actionIndex,
                            actionRequest: item.actionRequest, proofStatus: item.proofStatus } : {})
                    }));
                    repairBody.messages = [{ role: 'system', content:
                        `[WORLD SCENE DRAFT CORRECTION]\nReturn one compact JSON object only with protocol:"${sceneProtocol}" with narrative, actions and proposed changes. Empty optional collections may be omitted in v3. No reasoning, Markdown, repeated prose, ending checksum or legacy receipt. The proposal is uncommitted. Correct only the listed failures; preserve valid actions and fiction. Keep narrative to at most three short passages unless the player requested more. Use IDs to refer to passages rather than repeating their text. Empty arrays and effects:{} are valid when nothing changed. The engine checks every proposed action before it becomes canon.\nFailures: ${JSON.stringify(receiptValidationFeedback)}${movementCorrection}\nRejected draft: ${JSON.stringify(rejectedReceiptProposal).slice(0, 8000)}\nAuthoritative scene: ${JSON.stringify(repairFrame)}\nKnown local locations: ${JSON.stringify(repairKnownLocations)}\nKnown actors: ${JSON.stringify(repairKnownActors)}\nPlayer action: ${JSON.stringify(String(submittedInput || userInput).slice(0, 1200))}` }];
                }
                repairBody.messages[0].content += '\n' + (0, __hordeExtractPorts_____.WORLD_PLAYER_INPUT_FIDELITY);
                if (repairingScene) repairBody.messages[0].content += '\n' + (0, __hordeExtractPorts_____.WORLD_PLAYER_INPUT_NOTATION);
                if (repairingScene && sceneProtocol === 'scene_draft_v3') repairBody.messages[0].content += '\nFor one simple action, actions[0].request may be omitted. Only compound inputs require explicit request excerpts. Every action.response_id must name a narrative.id with the same action_id; every event.passage_id must name a passage with the event\'s action_id. Correct these exact references without guessing from prose.';
                if (repairingScene) for (const failure of receiptValidationFeedback.filter(item =>
                    item.reason === 'check_effect_not_allowed')) {
                    repairBody.messages[0].content += '\nCHECK EFFECT CORRECTION: Action '
                        + JSON.stringify(failure.action_id) + ' requested effect '
                        + JSON.stringify(failure.rejected_effect) + '. Confirmed check results and their only allowed effect types: '
                        + JSON.stringify(failure.check_rules || [])
                        + '. Remove the disallowed effect and any matching claim or event. Preserve the original player attempt and any valid independent action. Do not replace this effect with a semantically different success. The engine determines the check result and any resource cost. A completed physical action still needs its valid linked evidence; otherwise use an honest attempted or blocked outcome.';
                }
                if (repairingScene && checkRuleGuide.length && receiptValidationFeedback.some(item =>
                    item.reason === 'pending_action_requires_check'))
                    repairBody.messages[0].content += '\nAUTOMATIC CHECK CORRECTION: The world-authored universal rule matching this request is evaluated by the engine after an ordinary action. Do not use pending_check or a checks effect for that rule. Preserve the player attempt, choose only the outcome and evidence supported by the scene, and let the engine compute the check result and resource cost. Applicable rules: '
                        + JSON.stringify(checkRuleGuide);
                if (repairingScene && receiptValidationFeedback.some(item => item.reason === 'explicit_request_coverage_required')) {
                    repairBody.messages[0].content += '\nREQUEST COVERAGE CORRECTION: This input is compound. Every action MUST include request, even if there is only one action entry. Copy contiguous excerpts that together cover the complete input below in order, including negations. Account for each step in the linked narrative and its disposition; blocked or unresolved steps must not be claimed as completed. Complete input: '
                        + JSON.stringify(String(submittedInput || userInput));
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    ['unknown_state_fact', 'invalid_state_condition'].includes(item.reason))) {
                    repairBody.messages[0].content += '\nSTATE CONDITION CORRECTION: state_conditions[].fact accepts only actor_at, has_item, interactable_state, condition or relation. It is a read-only predicate name, not a sentence about what happened. Put the subject, operator and expected value in their own fields. Put a confirmed result in status and its matching event and effect; describe an unsuccessful attempt in the response with status attempted and no completed change. Remove unnecessary conditions instead of inventing a new fact name.';
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    ['request_coverage_mismatch', 'oversized_bound_turn'].includes(item.reason))) {
                    repairBody.messages[0].content += '\nBOUND TURN CORRECTION: Cover the exact player text once with ordered, contiguous action requests. A spoken line may contain several sentences and claims: record it as speech with the player speaker and exact source words, without treating each claim as a separate world effect. Split independently resolved physical, object, and movement steps into their own ordered actions with matching evidence. Keep necessary reactions; do not omit any requested step, verified effect or NPC response.';
                }
                if (repairingScene) for (const failure of receiptValidationFeedback.filter(item =>
                    item.reason === 'uncommitted_player_action')) {
                    repairBody.messages[0].content += `\nPLAYER ACTION CORRECTION: Part ${Number.isInteger(failure.actionIndex) ? failure.actionIndex + 1 : '?'} ${JSON.stringify(failure.actionRequest || submittedInput || userInput)} has ${failure.proofStatus === 'invalid' ? 'a proposed but invalid or mismatched player event' : 'no completed player proof'}. For a truly completed action, supply one actor_id:"player", status:"completed" event linked by passage_id to this part, with a valid canonical event type and required state fields. If completion is uncertain, mark the action attempted or blocked and describe only that attempt. Never infer success from the narrative.`;
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'uncommitted_player_action')) {
                    repairBody.messages[0].content += '\nPLAYER SPEECH VS ACTION CORRECTION: If the exact player text is a spoken line or instruction to an NPC (for example, “It is time to proceed, girl”), classify that part as speech/question. Do not convert the NPC’s requested next step into a completed physical action by the player; narrate only the NPC’s response or ask for clarification.';
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'missing_npc_reaction')) {
                    repairBody.messages[0].content += `\nNPC DIALOGUE CORRECTION: ${JSON.stringify(receiptValidationFeedback.filter(item => item.reason === 'missing_npc_reaction').map(item => item.detail))} is present and addressed. The previous draft only recorded the player's turn or an unsupported answer status. In the linked response, include that NPC's actual quoted reply with speaker, present listeners and a verbatim quote in the same paragraph; or describe a specific visible nonverbal reason for no answer and do not mark the question answered. Do not invent a physical effect or force a positive reply.`;
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'missing_npc_travel_decision')) {
                    repairBody.messages[0].content += '\nNPC TRAVEL DECISION: The addressed NPC must visibly agree or refuse in their own quoted response. An invitation alone cannot move them. Keep independently valid player actions; do not invent agreement.';
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'empty_claimed_npc_answer')) {
                    repairBody.messages[0].content += '\nINCOMPLETE NPC ANSWER: The final visible response ended by saying the NPC answers, without any words from that NPC. Keep all verified world effects and action coverage. Give the present NPC actual quoted words with a matching speech entry, or explicitly describe silence/refusal without claiming an answer. Do not invent an additional physical action.';
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'unverified_action_success')) {
                    repairBody.messages[0].content += '\nACTION KIND CORRECTION: Re-read the exact player input and its optional quotation/asterisk notation. Spoken words, questions and requests to an NPC are speech/question and need a linked response passage, but no technical effect or completed event when nothing in the world changes. A nonpersistent physical interaction needs one completed player interaction event linked to its response passage; a lasting physical change, travel or wait needs its supported validated effect. Do not invent a world change to justify a conversational line. Keep plain unmarked text valid and classify it from context.';
                }
                if (repairingScene) for (const failure of receiptValidationFeedback.filter(item =>
                    item.reason === 'uncommitted_completed_event')) {
                    repairBody.messages[0].content += `\nUNCOMMITTED EVENT CORRECTION: Event index ${Number.isInteger(failure.event_index) ? failure.event_index : '?'} for action_id ${JSON.stringify(failure.action_id || '')} claims a completed ${JSON.stringify(failure.effect || '')} change without one of ${JSON.stringify(failure.requiredEffects || [])}. If the player only spoke and no lasting world change occurred, remove this event and keep the linked speech response; do not invent an effect. If a lasting change really occurred, supply its allowed typed effect and ensure the narrative and world rules support it. A pause, expression or spoken assertion is not a mechanical event.`;
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    ['missing_condition', 'missing_condition_action', 'unknown_condition'].includes(item.reason))) {
                    const conditionFailures = receiptValidationFeedback.filter(item =>
                        ['missing_condition', 'missing_condition_action', 'unknown_condition'].includes(item.reason))
                        .map(item => {
                            const actorId = (0, __hordeExtractPorts_____.resolveWorldActorId)(world, sess, item.actor_id) || item.actor_id;
                            const actorState = actorId === 'player' ? sess.playerState : sess.entityStates?.[actorId];
                            return { event_index: item.index, reason: item.reason, actor_id: actorId,
                                current_conditions: (actorState?.conditions || []).slice(0, 12),
                                ...(actorId !== 'player' ? { current_activity: String(actorState?.currentActivity || '').slice(0, 180) } : {}) };
                        });
                    repairBody.messages[0].content += `\nCONDITION CORRECTION: ${JSON.stringify(conditionFailures)}. A type:"condition" event needs an exact lasting condition name and an explicit add/remove/clear/recover action. Removal may name only a condition already recorded for that actor. A temporary expression, gesture, tether adjustment or pose is not a condition change; preserve the player interaction and any verified ongoing NPC activity instead. Do not claim a lasting condition ended without its validated event. Preserve the actual player action and its passage.`;
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    ['invalid_escort_actor', 'invalid_escort_event', 'escort_actor_not_present', 'missing_escort_evidence'].includes(item.reason))) {
                    const escortFailures = receiptValidationFeedback.filter(item =>
                        ['invalid_escort_actor', 'invalid_escort_event', 'escort_actor_not_present', 'missing_escort_evidence'].includes(item.reason))
                        .map(item => ({ index: item.index, reason: item.reason, actor_id: item.actor_id }));
                    repairBody.messages[0].content += `\nESCORT CORRECTION: ${JSON.stringify(escortFailures)}. Escort is only an NPC joining or leaving as an ongoing follower with that NPC as actor_id and explicit evidence. The player taking or dragging someone to a mapped room is travel, not an escort event. Authoritative player location: ${sess.playerLocation}; present NPC locations: ${JSON.stringify(repairKnownActors.map(actor => ({ id: actor.id, location_id: sess.entityStates?.[actor.id]?.location || null })))}. ${committedMovement ? `The engine already moved the player and these companions: ${JSON.stringify(committedMovement.companionIds || [])}; omit duplicate movement and escort events and describe the committed arrival.` : 'If a permitted journey actually completes, use actor-scoped movement with exact route IDs and required elapsed time; otherwise describe only the attempt from the current room.'} Delete the rejected escort event. Never infer follower status or a completed journey from prose alone.`;
                }
                if (repairingScene && committedDoor?.action === 'locked'
                    && receiptValidationFeedback.some(item => item.reason === 'contradicted_precommitted_door')) {
                    repairBody.messages[0].content += `\nDOOR CORRECTION: The player already locked the mapped door between ${committedDoor.fromId} and ${committedDoor.toId} with the recorded key. This is one shared door accessible from either mapped side. Rewrite the passage to show the lock engaging; remove claims that the key failed, the bolt stayed open, or this is an invented one-way lock. Do not add a duplicate door event or effect.`;
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    ['unverified_commitment_resolution', 'reached_commitment_needs_scene_resolution'].includes(item.reason))) {
                    const reachable = (sess.scheduledEvents || []).filter(event =>
                        !event.sceneResolution && (!event.locationId || event.locationId === sess.playerLocation)
                        && (event.status === 'triggered' || event.status === 'scheduled'
                            && draftPlannedWait > 0 && Number.isFinite(event.dueMinute)
                            && event.dueMinute <= currentTotalMinutes + draftPlannedWait))
                        .map(event => ({ id: event.id, status: event.status, dueMinute: event.dueMinute }));
                    const failures = receiptValidationFeedback.filter(item =>
                        ['unverified_commitment_resolution', 'reached_commitment_needs_scene_resolution'].includes(item.reason))
                        .map(item => item.detail);
                    repairBody.messages[0].content += `\nDEADLINE CORRECTION: Failed entries ${JSON.stringify(failures)}. Reachable existing commitments here: ${JSON.stringify(reachable)}; current minute ${currentTotalMinutes}. Remove unsupported resolutions. Resolve a reachable ID only when a completed, evidenced consequence event at event_index is grounded in the same passage; scheduled deadlines additionally require a validated time advance reaching dueMinute. A mention or time event alone is no consequence.`;
                }
                if (repairingScene) repairBody.messages[0].content += '\nUse only exact passage IDs present in narrative[].id for every response_id and passage_id; never invent or alter IDs. When present, actions[].request must copy the full player input in order, split into contiguous excerpts with no gaps. Allowed action kind values: physical, speech, question, observation, travel, wait, other. Allowed status values: resolved, answered, attempted, pending_check, blocked, needs_clarification. Do not put present_character_ids or activities inside effects; the engine computes the ending cast and does not accept these as effects. Add speech entries only for dialogue present in the draft, with exact known actor IDs (or player) for speaker and listeners. Use only authored or explicitly player-introduced people; do not invent a porter, helper, guard, servant or other role NPC. Background crowds may be scenery only, never actors or speakers. A request for an NPC to perform an action is the player speaking, not the player completing that physical action.';
                if (repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'invalid_witnessed_speech'))
                    repairBody.messages[0].content += `\nWITNESSED SPEECH CORRECTION: ${JSON.stringify(receiptValidationFeedback.filter(item => item.reason === 'invalid_witnessed_speech'))}. The only established people in the current scene are player and ${JSON.stringify(repairFrame.present_character_ids)}. Every retained speech entry needs a speaker and listeners from that set and a verbatim quote in its linked passage. Remove an unsupported speech entry and its unsupported dialogue claim; do not invent replacement speech or silently make an absent NPC present.`;
                if (repairingScene) repairBody.messages[0].content += '\nThe label physical is valid only as actions[].kind, never as events[].type. A simple, non-durable interaction with a known present person can omit an event only when the engine can verify it from the player input and current state; otherwise give a completed interaction event. Durable event types must use the allowed event vocabulary only.';
                const repairingActionLink = repairingScene && receiptValidationFeedback.some(item =>
                    ['unknown_action_reference', 'unlinked_action_passage',
                        'duplicate_action_id', 'ambiguous_action_passage',
                        'engine_owned_binding_required'].includes(item.reason));
                if (repairingActionLink) repairBody.messages[0].content += '\nACTION LINK CORRECTION: Every actions[].action_id must be unique. If two actions reuse one ID, give the later action a new unique ID and update its narrative passage and event references using its response_id/passage_id; keep each action and its outcome. Use only action_id values declared in actions[].action_id. Every event must name its owning action_id and an existing passage_id. Every action.response_id must name a passage belonging to that same action. Do not rename an already unique ID or assign a physical event to a speech action just to satisfy the schema. Speech with no lasting effect needs a linked response passage but no completed mechanical event.';
                const repairingPastCommitment = repairingScene && receiptValidationFeedback.some(item =>
                    ['new_commitment_in_past', 'deadline_before_world_time'].includes(item.reason));
                const repairingTruncation = repairingScene && receiptValidationFeedback.some(item =>
                    ['truncated_receipt', 'incomplete_json_transport'].includes(item.reason));
                const repairingUncommittedEvent = repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'uncommitted_completed_event');
                if (repairingPastCommitment) repairBody.messages[0].content += `\nPAST COMMITMENT CORRECTION: Current world time is day ${Math.floor(currentTotalMinutes / 1440) + 1}, minute_of_day ${currentTotalMinutes % 1440}. A newly scheduled or rescheduled commitment must be strictly later. Wishes, offers and open-ended plans are not timed promises: remove their commitments[] entry and leave the conversation intact. If a future meeting was actually agreed with a specific time stated in this turn, use only that supported day and time. Never shift a past timestamp forward by guessing, invent an agreement, or change the current world clock.`;
                repairBody.messages[0].content += '\nSTATUS EVENT CONTRACT: events[].status is the event progress (intended, attempted, in_progress, completed, cancelled or failed). events[].type="status" is only for a lasting NPC lifecycle change and requires next_status exactly alive, dead or gone. Never put an activity, pose, mood or temporary condition in next_status or value. Walking up to a person within the same place and showing a held item need no location or lifecycle change. If a rejected status event describes an ongoing activity, express only an actually completed lasting change with type="activity" and activity text; otherwise omit that status event. Keep the established narrative and all other valid changes.';
                if (repairingScene && !serverBoundTurns && receiptValidationFeedback.some(item => item.reason === 'unsupported_draft_effect')) {
                    const allowedEffects = Object.keys(worldStateTool.function.parameters.properties.effects.properties);
                    const rejectedEffects = receiptValidationFeedback.filter(item => item.reason === 'unsupported_draft_effect')
                        .map(item => String(item.detail || '').slice(0, 120));
                    repairBody.messages[0].content += `\nEFFECT CORRECTION: Unsupported fields: ${JSON.stringify(rejectedEffects)}. effects may contain only these enabled keys: ${JSON.stringify(allowedEffects)}. Preserve each intended, completed change using a matching actor-scoped event or allowed effect; never invent a new effect key. Omit an unsupported field only if it is a placeholder with no intended change. If its meaning is ambiguous, do not claim that change happened. effects:{} is valid when no lasting change occurred.`;
                }
                if (repairingScene && receiptValidationFeedback.some(item =>
                    item.reason === 'unsupported_event_type' && item.detail === 'posture')) {
                    repairBody.messages[0].content += '\nPOSTURE CORRECTION: posture is not an event type. Preserve the described pose in the narrative. If it is a completed, lasting NPC state, use a typed activity event with the same actor_id, status:completed, passage_id and an activity string describing that pose. If it is only a momentary gesture, no durable event is needed. Preserve every other intended change.';
                }
                if (repairingScene && pendingSecretReveals.length) repairBody.messages.push({
                    role: 'system', content: `Verified investigate_secret results: ${JSON.stringify(
                        currentSecrets.filter(secret => pendingSecretReveals.includes(secret.label))
                            .map(secret => ({ label: secret.label, truth: secret.truth })))}. Use these discoveries in the scene draft. They become saved discoveries only if the draft commits.`
                });
                if (serverBoundTurns) repairBody.messages = [{ role: 'system', content:
                    `[WORLD SCENE CORRECTION]\nThe previous draft has not been saved or shown. Return one complete compact JSON object matching the supplied schema, protocol scene_draft_v3. Responses and events must be nested in their actions; never supply action_id, passage_id, response_id or a flat narrative table. For one action, request may be omitted; multiple actions cover the player input in order without omitted or repeated wording. For each question, answer it, refuse it, or explain specifically why it remains unanswered; answered is not proof by itself. Use kind gesture for a nonpersistent gesture and effects:[] for no lasting change. Preserve every Engine-verified result listed below. Other proposed effects are provisional: remove or correct any that lack an Action/Event/Effect chain. Do not move an effect between actions and reactions to evade validation. Correct only rejected proposals; do not invent deadlines, quests, obligations or mechanics for ordinary dialogue. Autonomous NPC/world actions belong in reactions and need their own matching completed events and valid prerequisites. If a proposed timed obligation is unsupported, remove its optional proposal and any assertion of that obligation from the associated prose. If an actual deadline is supported, use its correct future time; never shift it by guessing. The response must show an NPC/world consequence or reaction without writing an unrequested player decision.\nFailures: ${JSON.stringify(receiptValidationFeedback)}\nVerified effects: ${JSON.stringify(protectedEffectTrace).slice(0, 8000)}\nVerified events: ${JSON.stringify(protectedEventTrace).slice(0, 8000)}\nPrevious draft: ${JSON.stringify(rejectedReceiptProposal).slice(0, 16000)}\nAuthoritative scene: ${JSON.stringify(repairFrame)}\nKnown actors: ${JSON.stringify(repairKnownActors)}\nKnown locations: ${JSON.stringify(repairKnownLocations)}\nRegistered items in the current room: ${JSON.stringify(repairRoomItems)}\nCurrent world minute: ${currentTotalMinutes}.\n${sceneDraftFieldGuide}\n${(0, __hordeExtractPorts_____.WORLD_PLAYER_INPUT_FIDELITY)}\n${(0, __hordeExtractPorts_____.WORLD_PLAYER_INPUT_NOTATION)}` }];
                if (serverBoundTurns) repairBody.messages[0].content += `\nAuthoritative player inventory: ${JSON.stringify(sess.inventory || [])}. NPC held items: ${JSON.stringify(repairKnownActors.map(actor => ({ id: actor.id, inventory: sess.entityStates?.[actor.id]?.inventory || [] })))}. Never claim an item is absent from its listed owner merely to evade an invalid effect.`;
                if (serverBoundTurns) for (const failure of receiptValidationFeedback.filter(item =>
                    ['player_action_kind_mismatch', 'universal_check_kind_mismatch'].includes(item.reason)))
                    repairBody.messages[0].content += `\nPLAYER INTENT CORRECTION: ${JSON.stringify(failure.request)} is an explicit player action, not a spoken line. Action at ${failure.detail} must use kind ${JSON.stringify(failure.expected)}${failure.rule_id ? ` so world rule ${JSON.stringify(failure.rule_id)} can run` : ''}. Keep each clause attached to its own request excerpt. A completed pickup needs item_transfer from the actual owner to player and a matching completed inventory event. Completed mapped travel needs actor_move and a matching movement event with exact from/to location IDs. An unsuccessful attempt must not claim completion. The engine computes universal check outcomes and costs; do not author them or claim a result before validation.`;
                if (serverBoundTurns) for (const failure of receiptValidationFeedback.filter(item =>
                    ['missing_player_pickup_proof', 'missing_player_movement_proof'].includes(item.reason)))
                    repairBody.messages[0].content += failure.reason === 'missing_player_pickup_proof'
                        ? `\nPICKUP PROOF CORRECTION: ${JSON.stringify(failure.request)} names registered item ${JSON.stringify(failure.item_id)}. A resolved pickup needs effects.item_transfer moving that exact item from its current owner or location to player, plus a completed inventory event linked to the same action. If pickup failed, use attempted status and remove any claim that the player has it.`
                        : `\nMOVEMENT PROOF CORRECTION: ${JSON.stringify(failure.request)} names mapped destination ${JSON.stringify(failure.to_location_id)}. A resolved arrival needs effects.actor_move for player to that exact destination and a matching completed movement event with the actual from_location_id, to_location_id and movement_mode. If the route is blocked or the journey has not completed, use an honest noncompleted status and no arrival claim.`;
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    ['request_coverage_mismatch', 'oversized_bound_turn'].includes(item.reason)
                    || item.reason === 'missing_bound_field' && /\.request$/.test(item.detail || ''))) {
                    repairBody.messages[0].content += `\nREQUEST COVERAGE CORRECTION: The complete input is ${JSON.stringify(String(submittedInput || userInput).slice(0, 1200))}; the rejected draft has ${rejectedReceiptProposal?.actions?.length || 0} player actions. Only player-requested independent steps belong in actions. Do not create several alternative outcomes, repeated copies of the input, or conditional branches for one simple request. Put an incidental NPC reply or gesture in the same action response, or a world reaction in reactions. For one simple request, use exactly one action and omit its request field. For compound input, EVERY actions[] entry MUST have a request string copied verbatim from its own consecutive portion of the player input. The request strings, joined in order, must reproduce the entire input exactly apart from whitespace at their boundaries. Do not omit request, paraphrase it, use the full input in each action, or skip a connector such as 'then' or 'and'. If an action in the rejected draft lacks request, add the missing exact excerpt while retaining the player's actual intent and its outcome. Cover every request exactly once in order. A pending_check status requires one registered checks effect; NPC hesitation alone is not a pending check.`;
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    item.reason === 'unverified_echoed_action')) {
                    const affected = receiptValidationFeedback.filter(item =>
                        item.reason === 'unverified_echoed_action').map(item => item.detail);
                    repairBody.messages[0].content += `\nMISSING ACTION WITNESS: Correct only ${JSON.stringify(affected)}. The previous response merely repeated the player input; it did not establish execution. Preserve the exact request excerpts, other action results, dependencies, verified effects, events and speech. For each affected action, provide an actor-scoped completed activity or interaction event only when the action is genuinely supported by the authoritative scene and actually completed. For mapped movement or a lasting object change, provide the registered effect and matching event on that same action. Otherwise use an honest attempted or clarification status and remove the success claim. Never infer completion from response prose alone.`;
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    item.reason === 'event_field_type_conflict')) {
                    const fields = receiptValidationFeedback.filter(item =>
                        item.reason === 'event_field_type_conflict').map(item => item.detail);
                    repairBody.messages[0].content += `\nEVENT FIELD CORRECTION: Correct only the incompatible fields at ${JSON.stringify(fields)}. An event type may carry only fields with that type's actual meaning. Do not relabel an unrelated event to preserve an invalid field, and do not invent a persistent state change. Keep independently valid actions, effects, events, dependencies and exact speech once. If the intended occurrence has no supported typed event, remove its completed claim or mark only that action as attempted.`;
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    item.reason === 'missing_speech_attribution'))
                    repairBody.messages[0].content += '\nSPEAKER CORRECTION: A quoted NPC utterance in an action response has no speech evidence. Keep the exact quoted words in that same paragraph and add response[].speech with the known NPC speaker ID, quote containing only the spoken words, and listeners. Do not assign the player or narrator as speaker for an NPC quote. If the utterance is not supported, remove that quoted claim from the prose.';
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    item.reason === 'missing_player_speech_evidence'))
                    repairBody.messages[0].content += `\nPLAYER SPEECH CORRECTION: The action is marked as completed player speech, but its own response has no player speech evidence. The exact submitted source is ${JSON.stringify(String(submittedInput || userInput).slice(0, 1200))}. Identify the words the player actually spoke, include those words verbatim in that action response.text, and add response[].speech with speaker:"player", the same exact quote, and valid listeners. Several spoken assertions form one utterance; their truth is not a prerequisite. Do not substitute an NPC reply for the player's words. If the source is an instruction to speak, quote only the intended spoken words, not the instruction.`;
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    item.reason === 'speech_quote_not_in_passage'))
                    repairBody.messages[0].content += '\nQUOTE CORRECTION: Every speech.quote must occur verbatim inside its own response.text, including punctuation. Copy the words between that paragraph’s quotation marks exactly; do not replace a comma with a period or change contractions. Keep the correct speaker ID and listeners.';
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    item.reason === 'pending_action_requires_check')) {
                    repairBody.messages[0].content += '\nMISSING CHECK CORRECTION: The previous status pending_check was rejected because that same action has no effects.checks entry. Do not repeat pending_check without a check. For an uncertain physical attempt, either provide effects:{"checks":[{"label":"specific attempted action","difficulty":11,"on_success":{},"on_failure":{}}]} with status pending_check and stop before its outcome, or use kind physical, status attempted, effects:[] and describe only an unsuccessful or still unresolved attempt. The key is actions[].effects.checks, never actions[].action_effects. A physical attempt is not speech. If the response already depicts the target evading the attempt, use physical/attempted with no completed restraint or condition claim. Remove redundant state_conditions such as actor_at when the authoritative scene already establishes them.';
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    ['unverified_action_success', 'uncommitted_completed_event',
                        'action_outcome_mismatch'].includes(item.reason))) {
                    repairBody.messages[0].content += '\nACTION PROOF CORRECTION: A completed inventory pickup needs a real effects:{"item_transfer":[{"item_id":"<exact registered item ID>","from_id":"<current location or owner ID>","to_id":"player"}]} on that action and a matching completed inventory event in its response. Mapped travel and other lasting mechanical changes likewise need their registered effect and matching event. Keep direct physical manipulation classified as physical; an NPC reply does not turn the player action into speech. A local pose or activity can use a completed actor-scoped activity event without an item or location effect; a momentary physical interaction can use a completed interaction event. effects:[] cannot prove inventory, travel or another mechanical change. If a claimed result has no valid proof, describe only an attempted, blocked or failed outcome. Verify the item, access and actor against the authoritative scene before proposing success. Never create stock from prose or invent NPC consent.';
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    ['unverified_action_success', 'uncommitted_completed_event',
                        'unverified_journey_start', 'unwitnessed_companion_or_actor_move'].includes(item.reason))) {
                    const claimedMoves = (rejectedReceiptProposal?.actions || []).flatMap((action, index) =>
                        (action.response || []).flatMap(response => (response.events || [])
                            .filter(event => event.type === 'movement' && event.status === 'completed')
                            .map(event => ({ actionIndex: index, actor_id: event.actor_id,
                                from_location_id: event.from_location_id,
                                to_location_id: event.to_location_id })))).slice(0, 12);
                    if (claimedMoves.length) repairBody.messages[0].content +=
                        `\nMOVEMENT EFFECT CORRECTION: These completed movement claims are uncommitted: ${JSON.stringify(claimedMoves)}. The affected action must carry effects:{"actor_move":[{"actor_id":"player","to_location_id":"<exact mapped destination>","companion_ids":["<actually accompanying NPC ID>"]}]} for a joint adjacent move, with matching completed movement events for every moved actor in that action's response. Use only the actors and route justified by the authoritative scene and NPC response; the move still must pass access, time, consent and event validation. Preserve independently verified effects and events exactly once. If the movement did not happen, remove its completed events and all arrival claims, and describe only the supported attempt or response. Do not invent an NPC refusal or infer movement from prose.`;
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    ['action_outcome_mismatch', 'unknown_state_fact',
                        'invalid_state_condition'].includes(item.reason))) {
                    repairBody.messages[0].content += '\nSTATE PRECONDITION CORRECTION: state_conditions are read-only facts that must already be true before the action. A desired result is never a precondition: an item pickup must not require has_item for the item being picked up, and an attempted restraint must not require the restraint condition. Remove such a condition. Express a supported successful result through its typed effect and completed event, or express an unsuccessful attempt without a completed change. Never turn a prose sentence into a technical fact.';
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    ['missing_condition', 'missing_condition_action'].includes(item.reason))) {
                    const conditionActor = receiptValidationFeedback.find(item =>
                        ['missing_condition', 'missing_condition_action'].includes(item.reason))?.actor_id || '';
                    repairBody.messages[0].content += `\nCONDITION CORRECTION: Inspect the rejected condition event for actor${conditionActor ? ` ${JSON.stringify(conditionActor)}` : ''}. A condition event is valid only for an actual lasting condition change with a registered condition_change effect on the same action; its action field must be add, remove, clear or recover. An ordinary pose, activity, gesture or object interaction is not a condition. Remove a misclassified condition event and represent only the supported activity or interaction with its own actor-scoped completed event when it really occurred. If a lasting condition was intended, supply the actual condition, action and matching effect; do not guess one from prose. Preserve independent verified actions and speech.`;
                }
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    ['uncommitted_npc_presence_claim', 'uncommitted_npc_departure_claim',
                        'npc_location_contradicts_state'].includes(item.reason)))
                    repairBody.messages[0].content += '\nNPC LOCATION CORRECTION: Every NPC has one authoritative stored location. Do not narrate their body, gesture, activity or dialogue in another room, even when both rooms are outside the player scene. A new arrival or departure needs an allowed actor_move and matching actor-scoped movement event; otherwise keep the NPC in their stored location. Sound from another room may be heard only when physically plausible and must not imply the speaker moved.';
                if (serverBoundTurns && receiptValidationFeedback.some(item =>
                    item.reason === 'unverified_journey_start'))
                    repairBody.messages[0].content += '\nJOURNEY CORRECTION: A future NPC journey needs actor_move.mode="journey" with its exact destination and a matching completed activity event for the start. A started journey is not an arrival. If no journey began, remove the journey effect, event and any travel claim.';
                const localSchemaRepair = repairingScene && turnProvider === 'local'
                    && !(sess.sceneDraftUnconstrainedModels || []).includes(draftTransportKey);
                const plainSceneRepair = repairingScene && (sceneJsonTransport || localSchemaRepair || !!earlyDraftFailure
                    || HordeWorldModelClient.isAion2(turnProvider, repairBody.model)
                    || receiptValidationFeedback.some(item => item.reason === 'invalid_tool_arguments'));
                if (localSchemaRepair) {
                    delete repairBody.tools;
                    delete repairBody.tool_choice;
                    delete repairBody.parallel_tool_calls;
                    repairBody.response_format = { type: 'json_schema', json_schema: {
                        name: sceneProtocol, schema: worldStateTool.function.parameters
                    } };
                    repairBody.messages[0].content += sceneDraftFieldGuide;
                }
                if (plainSceneRepair && !localSchemaRepair) repairBody.messages.push({role:'system',content:
                    'The provider function-call channel failed. Do not use it again. Return only a valid JSON object matching this schema, no tags or function tokens: '
                    + JSON.stringify(worldStateTool.function.parameters)});
                if (turnProvider === 'openrouter' && !plainSceneRepair) {
                    repairBody.tools = [JSON.parse(JSON.stringify(repairingScene ? worldStateTool : legacyWorldTool))];
                    repairBody.tool_choice = { type: 'function', function: { name: 'commit_world_turn' } };
                    repairBody.provider = { require_parameters: true };
                }
                const repairModelInfo = turnModelCatalog(repairBody.model);
                const repairContextLimit = turnContextLimit(world, repairBody.model);
                const repairPromptCharacters = JSON.stringify({
                    messages: repairBody.messages, tools: repairBody.tools || [],
                    response_format: repairBody.response_format
                }).length;
                // A scene-draft repair must reconstruct narrative and state together. Give
                // that rare recovery request more room than the truncated first response,
                // while honoring advertised provider and remaining context limits.
                const repairBudgetBase = repairingScene ? Math.max(GEN_LIMIT, initialOutputBudget) : Math.min(GEN_LIMIT, 2048);
                repairBody.max_tokens = (0, __hordeExtractPorts_____.worldReceiptRepairOutputLimit)(repairBudgetBase,
                    repairModelInfo?.top_provider?.max_completion_tokens, repairContextLimit, repairPromptCharacters);
                // Ordinary V3 contract repairs need a compact replacement. Reserve
                // the larger recovery allowance for genuinely truncated output.
                const compactContractRepair = repairingScene && sceneProtocol === 'scene_draft_v3'
                    && !receiptValidationFeedback.some(item =>
                        ['truncated_receipt', 'incomplete_json_transport'].includes(item.reason));
                if (compactContractRepair) repairBody.max_tokens = Math.min(repairBody.max_tokens, 8192);
                const initialRepairInstruction = repairBody.messages[0].content;
                const repairSupplementalMessages = repairBody.messages.slice(1);
                let priorRepairFailure = null;
                const repairAttempts = sceneProtocol === 'scene_draft_v2' && sceneDrafts ? 1 : 2;
                for (let repairAttempt = 0; repairAttempt < repairAttempts && !repairedReceiptApplied; repairAttempt++) {
                    const repairFailure = JSON.stringify(receiptValidationFeedback.map(item => ({
                        reason: item.reason, detail: item.detail, action_id: item.action_id,
                        stage: item.stage
                    })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
                    if (repairAttempt && repairFailure === priorRepairFailure
                        && !receiptValidationFeedback.some(item =>
                            ['truncated_receipt', 'incomplete_json_transport'].includes(item.reason))) {
                        console.warn('Horde Engine: receipt repair made no progress; skipping identical retry.');
                        break;
                    }
                    priorRepairFailure = repairFailure;
                    if (repairAttempt) repairBody.messages = [{ role: 'system', content:
                        `${initialRepairInstruction}\nThe first repair was rejected. Its exact validation failures: ${JSON.stringify(receiptValidationFeedback)}. Rejected repair proposal: ${JSON.stringify(rejectedReceiptProposal).slice(0, 8000)}. Return a corrected receipt using only supported fields and event types; preserve only independently verified effects and supported story details. A rejected outcome is not established canon. No prose or code fence.` },
                        ...repairSupplementalMessages];
                    if (repairAttempt) repairBody.max_tokens = (0, __hordeExtractPorts_____.worldReceiptRepairOutputLimit)(
                        receiptValidationFeedback.some(item => item.reason === 'truncated_receipt')
                            ? Math.max(repairBudgetBase, repairBody.max_tokens) : repairBudgetBase,
                        repairModelInfo?.top_provider?.max_completion_tokens, repairContextLimit,
                        JSON.stringify({ messages: repairBody.messages, tools: repairBody.tools || [],
                            response_format: repairBody.response_format }).length);
                    if (repairAttempt && compactContractRepair && !receiptValidationFeedback.some(item =>
                        ['truncated_receipt', 'incomplete_json_transport'].includes(item.reason)))
                        repairBody.max_tokens = Math.min(repairBody.max_tokens, 8192);
                    turnCallAudit.receiptRepair++;
                    if (repairBody.max_tokens < 1024)
                        throw new Error('Insufficient context space for a complete repaired World receipt.');
                    const repairAction = latestActionText || String(submittedInput || userInput).trim();
                    const repairContext = repairBody.messages.map(message => ({ ...message,
                        content: (0, __hordeExtractPorts_____.worldControlWithoutCurrentAction)(message.content, repairAction) }));
                    const preparedRepairBody = { ...repairBody, messages: repairAction
                        ? (0, __hordeExtractPorts_____.worldContinuationMessages)([...repairContext,
                            { role: 'user', content: repairAction }], repairAction)
                        : (0, __hordeExtractPorts_____.sanitizeMessagesForProvider)(repairContext) };
                    const { response: repairResponse, data: repairData } = await fetchWorldTurnJSON('receiptRepair', preparedRepairBody, {
                        method: 'POST',
                        signal: controller.signal,
                        headers: { ...(0, __hordeExtractPorts_____.authHeaders)(), 'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.attributionHeaders)() }
                    });
                    if (!repairResponse.ok) break;
                    const repairFinishFailure = repairingScene
                        ? HordeWorldSceneDraft.completionFailureReason(
                            repairData.choices?.[0]?.finish_reason, false) : null;
                    if (repairFinishFailure) {
                        receiptValidationFeedback = [{ type: 'transport',
                            reason: repairFinishFailure,
                            detail: 'The provider did not complete the repaired scene draft.' }];
                        rejectedReceiptProposal = { raw: String(
                            repairData.choices?.[0]?.message?.content || '').slice(0, 16000) };
                        continue;
                    }
                    const repairMessage = repairData.choices?.[0]?.message || {};
                    const repairCall = (repairMessage.tool_calls || []).find(call =>
                        call.function?.name === 'commit_world_turn');
                    let repairedReceipt = repairingScene
                        ? HordeWorldSceneDraft.decode(repairCall?.function?.arguments ?? repairMessage.content ?? '')
                        : repairCall
                        ? (0, __hordeExtractPorts_____.parseWorldToolArguments)(repairCall.function?.arguments || '{}')
                        : (0, __hordeExtractPorts_____.safeParseJSONRepair)(String(repairMessage.content || '')
                            .replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, ''));
                    if (!repairedReceipt && !repairingScene) repairedReceipt = (0, __hordeExtractPorts_____.extractInlineWorldTurnReceipt)(repairMessage.content || '');
                    repairedReceipt = (0, __hordeExtractPorts_____.unwrapWorldTurnReceipt)(repairedReceipt);
                    if (sceneDrafts && HordeWorldSceneDraft.isDraft(repairedReceipt)) {
                        const candidate = await commitReceiptCandidate(repairedReceipt, 'repair_scene_draft');
                        if (linkedWorldTurn) linkedRepairResults.push({ attempt: repairAttempt + 1,
                            accepted: candidate.accepted,
                            reasons: candidate.accepted ? [] : receiptValidationFeedback.map(item => item.reason).slice(0, 8) });
                        if (candidate.accepted) {
                            if (plainSceneRepair && turnProvider !== 'local') sess.sceneDraftJsonModels = [...new Set([
                                ...(sess.sceneDraftJsonModels || []),draftTransportKey])].slice(-20);
                            structuredChronicle = candidate.actionResult?.ledgerEntry || null;
                            resolvedCheckResult = (candidate.actionResult?.checkResults || []).find(result =>
                                !result.pending && !result.reason) || resolvedCheckResult;
                            if (resolvedCheckResult) resolvedCheckThisTurn = true;
                            repairedReceiptApplied = true;
                        }
                        continue;
                    }
                    repairedReceipt = (0, __hordeExtractPorts_____.omitUnnamedWorldRepairCrowd)(repairedReceipt, repairNarrative);
                    if (narratedCheckRequired) repairedReceipt = (0, __hordeExtractPorts_____.repairWorldSingletonCheckReceipt)(world, sess, repairedReceipt)
                        || repairedReceipt;
                    if (Array.isArray(repairedReceipt?.state_updates) && !repairedReceipt.state_updates.length) {
                        repairedReceipt.state_updates = {};
                    }
                    if (!committedMovement && !committedOutfit && !isReroll) {
                        repairedReceipt = (0, __hordeExtractPorts_____.restoreExplicitWorldWaitOnReceiptRepair)(repairedReceipt,
                            submittedInput || userInput, repairNarrative, currentTotalMinutes);
                    }
                    if (isPlainObject(repairedReceipt?.scene)
                        && Array.isArray(repairedReceipt.events)
                        && Array.isArray(repairedReceipt.entity_updates)
                        && isPlainObject(repairedReceipt.state_updates)) {
                        const candidate = await commitReceiptCandidate(repairedReceipt, 'repair_receipt');
                        if (candidate.accepted) {
                            if (candidate.actionResult?.ledgerEntry) structuredChronicle = candidate.actionResult.ledgerEntry;
                            resolvedCheckResult = (candidate.actionResult?.checkResults || []).find(result =>
                                !result.pending && !result.reason) || resolvedCheckResult;
                            if (resolvedCheckResult) resolvedCheckThisTurn = true;
                            repairedReceiptApplied = true;
                            console.warn('Horde Engine: missing turn receipt repaired without regenerating the narrative.');
                        }
                    } else receiptValidationFeedback = [{
                        reason: repairData.choices?.[0]?.finish_reason === 'length' ? 'truncated_receipt' : 'invalid_receipt_envelope',
                        detail: repairingScene
                            ? 'The model did not finish a valid compact scene draft.'
                            : 'scene, events array, entity_updates array, and state_updates object are required.' }];
                }
            } catch (repairError) {
                if (repairError?.code === 'WORLD_TURN_PERSISTENCE_FAILED') throw repairError;
                if (linkedWorldTurn) throw repairError;
                // A user Stop still cancels the turn. An idle timeout during
                // receipt repair must instead reach the canonical no-op
                // fallback below, discarding the unverified prose and
                // releasing the send/Stop button.
                if (repairError?.name === 'AbortError' && !generationTimedOut) throw repairError;
                receiptRepairTimedOut = generationTimedOut || repairError?.code === 'WORLD_MODEL_TIMEOUT';
                console.warn('Horde Engine: receipt-only repair failed; freezing unverified state.', repairError.message);
            }
        }

        // Recovery removes only optional, unverified world reactions. The
        // player actions, their passages, events and effects are untouched and
        // the complete replacement goes through binding and the normal commit.
        if (linkedWorldTurn && !linkedTurnFinalized && serverBoundTurns) {
            const proposals = [rejectedReceiptProposal, firstRejectedActionProposal]
                .filter(item => item && Array.isArray(item.actions)
                    && item.actions.length);
            const seenRecoveries = new Set();
            for (const proposal of proposals) {
                for (const dropReactions of [false, true]) {
                    const recovery = (0, __hordeExtractPorts_____.safeJsonClone)(proposal);
                    const discarded = { actions: [], strippedAttemptEffects: [], effects: [], reactions: 0 };
                    for (const [index, action] of recovery.actions.entries()) {
                        if (action.status !== 'attempted'
                            || !action.effects || !Object.keys(action.effects).length) continue;
                        const actionIdSuffix = `_action_${index}`;
                        if (protectedEffectTrace.some(item => item.action_id?.endsWith(actionIdSuffix))) continue;
                        discarded.strippedAttemptEffects.push(index);
                        discarded.effects.push(...Object.keys(action.effects).map(type => `actions.${index}.${type}`));
                        action.effects = [];
                    }
                    if (dropReactions && recovery.reactions?.length
                        && !protectedEffectTrace.some(item => item.source === 'reaction')
                        && !protectedEventTrace.some(item => String(item.action_id || '').includes('_world_'))) {
                        discarded.reactions = recovery.reactions.length;
                        discarded.effects.push(...recovery.reactions.flatMap(item =>
                            Object.keys(item.effects || {})).map(type => `reactions.${type}`));
                        recovery.reactions = [];
                    }
                    if (!discarded.strippedAttemptEffects.length && !discarded.reactions) continue;
                    const signature = JSON.stringify(recovery);
                    if (seenRecoveries.has(signature)) continue;
                    seenRecoveries.add(signature);
                    linkedRecoveryDiscard = discarded;
                    const candidate = await commitReceiptCandidate(recovery, 'recovery_scene_draft');
                    if (candidate.accepted) break;
                    linkedRecoveryDiscard = null;
                }
                if (linkedTurnFinalized) break;
            }
        }

        // Last resort for a rejected linked draft: rebuild an effect-free
        // answer from the original input and authoritative cast. The rejected
        // proposal contributes no effects, events, bindings or prose. The
        // replacement still passes the binder, compiler and atomic commit.
        if (linkedWorldTurn && !linkedTurnFinalized && serverBoundTurns
            && !protectedEffectTrace.length && !protectedEventTrace.length
            && !controller.signal.aborted && latestActionText) {
            const dialogueTargets = new Set((turnPreflight?.intent?.steps || [])
                .filter(step => ['speech', 'question'].includes(step.kind))
                .flatMap(step => [...(step.target_ids || []), step.recipient_id].filter(Boolean)));
            const addressed = (0, __hordeExtractPorts_____.sessionNpcs)(world, sess).filter(npc =>
                dialogueTargets.has(npc.id)
                && sess.entityStates?.[npc.id]?.location === sess.playerLocation
                && npc.visible !== false && sess.entityStates[npc.id]?.hidden !== true
                && sess.entityStates[npc.id]?.visible !== false
                && sess.entityStates[npc.id]?.reachable !== false);
            const language = (0, __hordeExtractPorts_____.worldOutputLanguage)(world);
            const people = (0, __hordeExtractPorts_____.worldResolvedIntentPeople)(world, canonicalSess, sess, latestActionText)
                .filter(person => person.canHear !== false && person.reachable && addressed.some(npc => npc.id === person.id));
            const replies = people.length && (0, __hordeExtractPorts_____.hasApiCredentials)()
                ? (await Promise.all(people.slice(0,8).map(person =>
                    askPresentPeople('dialogueFallback', modelId, latestActionText, [person])))).flat() : [];
            const paragraphs = people.map(person => replies.find(entry => entry.speech[0].speaker === person.id)
                || { text: language === 'de'
                    ? `${person.name} blickt dich einen Moment lang an und antwortet nicht.`
                    : `${person.name} looks at you for a moment and does not answer yet.` });
            if (!paragraphs.length) paragraphs.push({ text: language === 'de'
                ? 'Du setzt die Handlung an, doch es ergibt sich kein überprüfbares Ergebnis. Die Umgebung bleibt unverändert.'
                : 'You attempt the action, but see no reliable result. The surroundings remain unchanged.' });
            const intentSteps = turnPreflight?.intent?.steps?.length > 1
                ? turnPreflight.intent.steps : firstRejectedActionProposal?.actions?.length > 1
                    ? firstRejectedActionProposal.actions : turnPreflight?.intent?.steps;
            const sourceSteps = (0, __hordeExtractPorts_____.worldFallbackSourceSteps)(latestActionText, intentSteps);
            const replyStep = sourceSteps.findLastIndex(step =>
                ['speech', 'question'].includes(step.kind));
            const safeDraft = { protocol: 'scene_draft_v3', actions: sourceSteps.map((step, index) => {
                const kind = ['travel', 'speech', 'question', 'observation', 'wait', 'gesture']
                    .includes(step.kind) ? step.kind : 'physical';
                const targetName = (receiptView.entities || []).find(entity =>
                    entity.id === step.target_id)?.name || '';
                const unresolvedText = kind === 'travel'
                    ? language === 'de' ? 'Du bleibst an deinem bisherigen Ort.'
                        : 'You remain where you are.'
                    : targetName ? language === 'de' ? `${targetName} bleibt unverändert.`
                        : `${targetName} remains unchanged.`
                        : language === 'de' ? 'Daraus ergibt sich hier keine sichtbare Veränderung.'
                            : 'Nothing visibly changes here.';
                const response = addressed.length && index === replyStep
                    ? paragraphs : [{ text: unresolvedText }];
                return { request: step.source_quote, kind,
                    status: index === replyStep && addressed.length
                        ? replies.length ? 'answered' : 'resolved'
                        : 'needs_clarification',
                    response, effects: [] };
            }) };
            const candidate = await commitReceiptCandidate(safeDraft, 'safe_world_fallback');
            turnCallAudit.safeWorldFallback = { accepted: candidate.accepted,
                reason: receiptValidationFeedback[0]?.reason || '',
                answeredNpcIds: replies.map(item => item.speech[0].speaker) };
        }

        if (linkedTurnFinalized) {
            if (dmTyping) dmTyping.style.display = 'none';
            clearPendingTurn();
            (0, __hordeExtractPorts_____.renderWorldPlayState)();
            return;
        }
        if (linkedWorldTurn) {
            if (receiptValidationFeedback[0]?.reason === 'unknown_action_reference') {
                const path = String(receiptValidationFeedback[0].detail || '').split(':')[0].slice(0, 120);
                throw new Error(`World turn could not safely link the model's actions after automatic repair (${path}). No turn was saved.`);
            }
            if (receiptValidationFeedback[0]?.reason === 'new_commitment_in_past') {
                throw new Error('The model proposed a new deadline before the current World time, even after automatic repair. No turn or false commitment was saved.');
            }
            if (receiptValidationFeedback[0]?.reason === 'uncommitted_completed_event') {
                throw new Error('The model claimed a completed World change without a matching validated effect, even after automatic repair. No turn was saved; your input remains available.');
            }
            throw new Error(`Linked World turn was not committed: ${receiptValidationFeedback[0]?.reason || 'invalid_scene_draft'}`);
        }

        // Absolute safety floor: record a canonical no-op and audit failure,
        // then discard the unverified prose before it reaches history or the
        // next model prompt. A warning badge beside false fiction is not safe.
        let frozenReceiptApplied = false;
        let fallbackWaitApplied = 0;
        const freezeUnverifiedWorldTurn = detail => {
            const explicitWait = !isReroll && !committedMovement && !committedOutfit
                && command !== 'init' && command !== 'look' && command !== 'continue'
                ? (0, __hordeExtractPorts_____.parseExplicitWorldWaitMinutes)(submittedInput, currentTotalMinutes) : null;
            const elapsed = explicitWait || 0;
            const waited = elapsed ? (0, __hordeExtractPorts_____.commitEngineWorldWait)(world, sess, elapsed) : null;
            let committed = waited;
            if (waited) {
                fallbackWaitApplied = elapsed;
                pendingWorldActionFeedback = waited.actionResult;
            } else {
                const frame = (0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess);
                committed = (0, __hordeExtractPorts_____.commitWorldTurnReceipt)(world, sess, {
                    summary: 'No model-authored state receipt was available; unverified state was frozen.',
                    scene: {
                        player_location_id: frame.player_location_id,
                        player_location_changed: frame.player_location_id !== receiptPlayerStart,
                        present_character_ids: frame.present_character_ids
                    },
                    events: [], entity_updates: [], state_updates: {}
                }, { ...receiptContext, narrativeText: '' }, 'frozen_no_receipt');
            }
            committed.audit.rejected.push({
                index: -1, type: 'receipt', reason: 'missing_mandatory_receipt',
                actor_id: '', detail
            });
            if (receiptValidationFeedback.length) committed.audit.rejected.push(...receiptValidationFeedback.slice(0, 12));
            frozenReceiptApplied = true;
        };
        if (!successfulStateCall && !inlineStateApplied && !repairedReceiptApplied
            && (sceneDrafts || resolveFirst || fullText.trim() || rejectedCheckProposal)) {
            freezeUnverifiedWorldTurn('Unverified narrative discarded; only an explicit player wait may advance time.');
        }
        sess.lastTurnStateSource = successfulStateCall ? 'tool_call'
            : conversationReceiptApplied ? 'conversation_scene' : inlineStateApplied ? 'inline_rescue'
                : repairedReceiptApplied ? 'receipt_repair'
                    : frozenReceiptApplied ? 'frozen_no_receipt' : 'none';

        // Track how often real action turns produce no state by any route. Two
        // in a row is a strong signal this model will not use tools, and opens
        // the plain-text channel on the next turn. A tool call clears it, so a
        // model that recovers stops being nagged.
        if (command !== 'init' && command !== 'look' && command !== 'continue') {
            const shyList = Array.isArray((0, __hordeExtractPorts_____.state).globalSettings.toolShyModels)
                ? (0, __hordeExtractPorts_____.state).globalSettings.toolShyModels : [];
            if (successfulStateCall || inlineStateApplied || repairedReceiptApplied) {
                sess.toolCallMissStreak = 0;
                // It does call tools after all — stop pre-arming the text channel.
                if (shyList.includes(modelId)) {
                    (0, __hordeExtractPorts_____.state).globalSettings.toolShyModels = shyList.filter(id => id !== modelId);
                }
            } else {
                sess.toolCallMissStreak = (sess.toolCallMissStreak || 0) + 1;
                if (sess.toolCallMissStreak >= 2 && !shyList.includes(modelId)) {
                    (0, __hordeExtractPorts_____.state).globalSettings.toolShyModels = [...shyList, modelId].slice(-20);
                    console.warn(`Horde Engine: remembering that "${modelId}" does not emit tool calls; the text channel will open from turn one in future sessions.`);
                }
            }
        }

        // --- FOLLOW-UP LOOP ---
        // If the AI made a tool call but produced no narrative text,
        // we need a second API call to get the actual story response.
        const toolResultNeedsNarration = !acceptedSceneDraft
            && toolCalls.some(call => call.function?.name === 'investigate_secret');
        const committedActionOutcome = resolveFirst
            ? (0, __hordeExtractPorts_____.stripWorldPlayerEchoPrefix)(
                String(acceptedTurnReceipt?.action_resolution?.outcome || '').trim(), latestActionText) : '';
        if (resolveFirst && (0, __hordeExtractPorts_____.worldPlayerEchoPrefix)(committedActionOutcome, latestActionText))
            throw new Error('The committed action outcome only repeated the player input. No narrator response was saved.');
        const committedCheckOutcome = resolveFirst && resolvedCheckThisTurn
            ? String(resolvedCheckResult?.narrativeOutcome || '').trim() : '';
        if (!frozenReceiptApplied && (!acceptedSceneDraft || resolvedCheckThisTurn || toolResultNeedsNarration)
            && ((resolveFirst && !!acceptedTurnReceipt)
            || ((toolCalls.length > 0 || resolvedCheckThisTurn)
                && (!(0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText) || resolvedCheckThisTurn || toolResultNeedsNarration)))) {
            console.log("Horde Engine: Tool call with no text — requesting narrative follow-up.");
            let followUpSucceeded = false;

            // Update label during follow-up call
            if (dmTyping) dmTypingLabel.textContent = 'DM is writing a follow-up...';
            setPendingStatus('DM is writing a follow-up...');

            try {
                const committedNarration = resolveFirst && !!acceptedTurnReceipt;
                const compactNarrationSystem = committedNarration
                    ? `${String(systemPrompt).split('[ENGINE MANDATE: SHADOW LEDGER]')[0].trim()}\n\n` +
                        `You are writing the player-facing RPG scene AFTER the world engine committed its turn. ` +
                        `The receipt below is authoritative. Do not call tools, write JSON, announce engine mechanics, ` +
                        `invent another completed action, or contradict the committed state. ` +
                        `Give NPCs distinct voices and make the player's choice visibly matter. ` +
                        `If the player asked a question but the receipt does not contain its answer, do not invent one; show that the answer is still pending. ` +
                        `Do not invent a deadline, NPC arrival or departure, location change, injury, item transfer, or promise absent from the receipt. ` +
                        `Do not reveal a locked secret merely because its hint is present.\n${secretContext}`
                    : '';
                const newlyRevealedTruths = pendingSecretReveals.map(label => currentSecrets.find(item => item.label === label))
                    .filter(Boolean).map(item => ({ label: item.label, truth: item.truth }));
                const followUpMessages = committedNarration ? [
                    { role: 'system', content: compactNarrationSystem },
                    ...messages.filter(message => message.role === 'user' || message.role === 'assistant').slice(-8),
                    { role: 'user', content: `[AUTHORITATIVE COMMITTED TURN]\nPlayer input: ${JSON.stringify(String(submittedInput || userInput).slice(0, 1200))}\nReceipt: ${JSON.stringify(acceptedTurnReceipt)}\nResolved check: ${JSON.stringify(resolvedCheckResult)}\nEnding scene: ${JSON.stringify((0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess))}\nNewly unlocked secrets: ${JSON.stringify(newlyRevealedTruths)}\nWrite the first player-facing scene now. Begin with the exact resolved-check outcome sentence ${JSON.stringify(committedCheckOutcome || '')} if one is supplied; otherwise begin with the exact committed action outcome sentence ${JSON.stringify(committedActionOutcome)}. Continue with vivid prose and character dialogue grounded in this receipt. Prose only; no tool syntax, JSON, or new durable outcome.${directorNotesRequired ? ' End with the required Plot Momentum details block.' : ''}` }
                ] : [
                    ...messages,
                    ...(toolCalls.length ? [
                        { role: 'assistant', content: fullText.trim() || null, tool_calls: toolCalls },
                        ...toolResponses
                    ] : []),
                    { role: 'user', content: `[SYSTEM: The requested tools have been processed.${resolveFirst ? `\n[COMMITTED ACTION — SOURCE OF TRUTH] Player input: ${JSON.stringify(String(submittedInput || userInput).slice(0, 1200))}. Disposition: ${JSON.stringify(acceptedTurnReceipt.action_resolution)}. Committed events: ${JSON.stringify(acceptedTurnReceipt.events).slice(0, 3500)}. Committed summary: ${JSON.stringify(acceptedTurnReceipt.summary)}. Ending scene: ${JSON.stringify((0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess))}. The first response was a PRIVATE draft and has not been shown. Write the first player-facing scene now. Do not add a new persistent outcome, move anyone again, or contradict the committed disposition.${committedCheckOutcome ? ` Begin the prose with this exact resolved-check outcome sentence: ${JSON.stringify(committedCheckOutcome)}.` : !resolvedCheckThisTurn && committedActionOutcome ? ` Begin the prose with this exact player-facing outcome sentence: ${JSON.stringify(committedActionOutcome)}.` : ''}` : ''}${resolvedCheckResult ? `\n[WORLD KERNEL — AUTHORITATIVE CHECK RESULT] ${JSON.stringify(resolvedCheckResult)}. This result supersedes any earlier rejected receipt; the engine has already applied its declared outcome. Current mapped exits: ${JSON.stringify(((0, __hordeExtractPorts_____.getLocationRef)((0, __hordeExtractPorts_____.worldForSession)(world, sess), sess.playerLocation)?.exits || []).map(exit => ({ to: (0, __hordeExtractPorts_____.getExitTargetName)(exit), open: (0, __hordeExtractPorts_____.worldExitRequirement)(sess, exit, sess.playerLocation).ok })))}.` : ''} Now finish the response:\n1. Narrate the authoritative result in vivid, immersive prose.${resolvedCheckThisTurn ? ' A dice check was resolved by the engine: use its authoritative result exactly, never invent or reroll it, and do not repeat the pre-roll setup.' : ' If a secret was revealed, narrate its discovery.'}\n2. If canon changed and ledger_update was not already supplied, add a one-sentence [MEMORY] line.${directorNotesRequired ? '\n3. DIRECTOR MODE remains required: append the active preset\'s <details><summary>Plot Momentum</summary>...</details> block as the final element.' : ''}]` }
                ];

                // The existing conversation already contains the player's
                // action. Keep the authoritative receipt as control context,
                // never as a second user-authored line or a forced preamble.
                const followUpControl = followUpMessages.at(-1);
                if (followUpControl?.role === 'user') {
                    const echoedInput = JSON.stringify(String(submittedInput || userInput).slice(0, 1200));
                    followUpControl.role = 'system';
                    followUpControl.content = followUpControl.content
                        .replace(`\nPlayer input: ${echoedInput}\n`, '\n')
                        .replace(`Player input: ${echoedInput}. `, '')
                        .replace(/Begin with the exact resolved-check outcome sentence .*? Continue with vivid prose/u,
                            'Begin with the observable consequence or NPC response. Continue with vivid prose')
                        .replace(` Begin the prose with this exact resolved-check outcome sentence: ${JSON.stringify(committedCheckOutcome)}.`, '')
                        .replace(` Begin the prose with this exact player-facing outcome sentence: ${JSON.stringify(committedActionOutcome)}.`, '')
                        + '\nThe final user message supplies the action. Do not restate it or quote it as narrator; use the receipt to show only its consequence.'
                        + (committedActionOutcome || committedCheckOutcome
                            ? ` Include this committed consequence once, naturally within the continuation, without requiring it to be the first sentence: ${JSON.stringify(committedActionOutcome || committedCheckOutcome)}.`
                            : '');
                }

                if (resolvedCheckResult?.outcomeContract === 'state_delta_v1') followUpMessages.push({
                    role:'system', content: '[CHECK CONSEQUENCE AUTHORITY]\nThe roll result and stateConsequences are exhaustive for lasting consequences. '
                        + 'A failed roll does NOT itself break equipment, jam a lock, injure anyone, close a route or consume resources. '
                        + 'Describe those only when the corresponding inventory, condition, route, stat or time change appears in stateConsequences. '
                        + 'Unchanged fields stay unchanged. You may describe effort, sensations and reactions, but do not invent collateral damage or permanent obstacles. '
                        + 'Do not echo hypothetical pre-roll consequences as facts. Applied state delta: '
                        + JSON.stringify(resolvedCheckResult.stateConsequences || [])
                });
                const followUpBody = { ...requestBody,
                    messages: (0, __hordeExtractPorts_____.worldContinuationMessages)(followUpMessages, latestActionText), stream: false };
                delete followUpBody.tools;
                delete followUpBody.tool_choice;
                delete followUpBody.parallel_tool_calls;
                if (committedNarration) followUpBody.temperature = parseFloat(world.temp) || 0.9;

                turnCallAudit.narrativeFollowUp++;
                const { response: followUpResponse, data: followUpData } = await fetchWorldTurnJSON('narrativeFollowUp', followUpBody, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: { 
                        ...(0, __hordeExtractPorts_____.authHeaders)(),
                        'Content-Type': 'application/json',
                        ...(0, __hordeExtractPorts_____.attributionHeaders)()
                    }
                });

                if (followUpResponse.ok) {
                    fullText = followUpData.choices?.[0]?.message?.content || '';
                    followUpSucceeded = (0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText);
                }
            } catch(followUpErr) {
                if (followUpErr?.name === 'AbortError' && !acceptedTurnReceipt) throw followUpErr;
                if (followUpErr?.name === 'AbortError' && acceptedTurnReceipt) {
                    // The state transaction already succeeded. A slow hosted
                    // presentation call (or Stop pressed after commit) must
                    // not roll the action back to the pre-turn snapshot.
                    if (sess.lastTurnAudit) sess.lastTurnAudit.presentationFallback =
                        generationTimedOut ? 'narration_timeout' : 'narration_stopped';
                    (0, __hordeExtractPorts_____.showToast)('The detailed scene stopped, but the verified action was saved.', 'warning');
                }
                console.error("Horde Engine: Follow-up request failed", followUpErr);
            }
            if (resolveFirst && acceptedTurnReceipt && !followUpSucceeded) {
                // A completed state transaction must not leave the player with
                // the unshown draft if the presentation model fails.
                fullText = resolvedCheckThisTurn
                    ? (0, __hordeExtractPorts_____.worldResolvedCheckNotice)(resolvedCheckResult)
                    : committedActionOutcome || 'The action was recorded, but the scene could not be written.';
            }
        }

        if (!frozenReceiptApplied && questFallbackMode && fullText.trim()) {
            const fallbackQuestUpdate = (0, __hordeExtractPorts_____.extractQuestUpdateDirective)(fullText);
            fullText = fallbackQuestUpdate.text;
            // Legacy quest tags are a display artifact, not a second write
            // channel. Only state_updates.quests_update in an accepted turn
            // receipt may change the saved quest ledger.
            questFallbackMode = false;
        }

        // --- NARRATIVE RESCUE ---
        // Empty narrative with no provider error usually means a reasoning model
        // (e.g. DeepSeek Pro) spent its entire token budget thinking, or the
        // provider filtered the reply. One plain, tool-free retry with a bigger
        // budget rescues most of these before we give up.
        if (!frozenReceiptApplied && !(0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText) && command !== 'init') {
            console.warn(`Horde Engine: empty narrative (finish_reason=${lastFinishReason}, reasoning=${reasoningSeen}) — attempting rescue call.`);
            if (dmTyping) { dmTyping.style.display = 'flex'; if (dmTypingLabel) dmTypingLabel.textContent = 'DM lost their train of thought — retrying...'; }
            setPendingStatus('DM lost their train of thought — retrying...');
            try {
                // Non-streaming call can't reset the idle timer — give it its own window
                armGenerationIdleTimeout((0, __hordeExtractPorts_____.isLocalProvider)() ? configuredLocalIdleTimeout : 90000);
                const rescueBody = {
                    model: modelId,
                    stream: false,
                    max_tokens: Math.max(1500, parseInt(world.maxTokens) || 4096),
                    messages: (0, __hordeExtractPorts_____.worldContinuationMessages)([
                        ...messages,
                        { role: 'system', content: `[NARRATIVE RESCUE] Your previous attempt produced no readable prose${reasoningSeen ? ' — it was consumed by internal reasoning' : ''}. ${successfulStateCall || inlineStateApplied || repairedReceiptApplied ? 'The engine has ALREADY applied your state changes — do not call tools again. ' : 'No proposed state receipt was accepted; narrate only what the supplied canonical scene supports. '}Authoritative tool results: ${JSON.stringify(toolResponses).slice(0, 3000)}. Write only the world’s response to the final user message. No recap, tools, JSON, or OOC commentary.${directorNotesRequired ? ' After the prose, append the active preset\'s required <details><summary>Plot Momentum</summary>...</details> Director block.' : ''}` }
                    ], latestActionText)
                };
                turnCallAudit.narrativeRescue++;
                const { response: rescueResp, data: rescueData } = await fetchWorldTurnJSON('narrativeRescue', rescueBody, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.authHeaders)(), ...(0, __hordeExtractPorts_____.attributionHeaders)() }
                });
                if (rescueResp.ok) {
                    fullText = rescueData.choices?.[0]?.message?.content || '';
                    if (fullText.trim()) console.log('Horde Engine: rescue call succeeded.');
                }
            } catch (rescueErr) {
                if (rescueErr?.name === 'AbortError') throw rescueErr;
                console.error('Horde Engine: rescue call failed', rescueErr);
            }
        }

        // A tool-only response may get its first readable prose during the
        // follow-up or rescue. Keep the same check/receipt invariant for that
        // later prose, even though the original streamed text was empty.
        narratedCheckRequired = narratedCheckRequired || ((0, __hordeExtractPorts_____.normalizeWorldGameRules)(world).modules.checks
            && (0, __hordeExtractPorts_____.worldNarrativeRequestsCheck)(fullText));
        // A tool-only main response can acquire its first readable story in
        // the rescue path. Validate that final story against the repaired
        // receipt too, including completed waits and lasting route closures.
        receiptContext.narrativeText = (0, __hordeExtractPorts_____.stripWorldLedgerDirective)((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(fullText));

        // A tool-only first response can be rescued with prose that includes
        // the provider's tagged fallback receipt. Validate that receipt now;
        // the earlier inline pass ran before this prose existed. Skipping it
        // caused a third model call and could discard a valid scene when the
        // repair model invented an unsupported state key.
        if ((0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText) && !successfulStateCall
            && !inlineStateApplied && !repairedReceiptApplied && !frozenReceiptApplied) {
            const rescuedInline = (0, __hordeExtractPorts_____.extractInlineWorldTurnReceipt)(fullText);
            if (rescuedInline) {
                const candidate = await commitReceiptCandidate(rescuedInline, 'inline_narrative_rescue');
                if (candidate.accepted) {
                    if (candidate.actionResult?.ledgerEntry) structuredChronicle = candidate.actionResult.ledgerEntry;
                    resolvedCheckResult = (candidate.actionResult?.checkResults || []).find(result =>
                        !result.pending && !result.reason) || resolvedCheckResult;
                    if (resolvedCheckResult) resolvedCheckThisTurn = true;
                    inlineStateApplied = true;
                    sess.lastTurnStateSource = 'inline_narrative_rescue';
                }
            }
        }

        // Legacy narrative-first turns may need a receipt after prose rescue.
        // Resolve-first turns already attempted bounded tool-first repair and
        // freeze instead of asking a looser free-JSON writer to canonize prose.
        if (!sceneDrafts && !resolveFirst && (0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText) && !successfulStateCall && !inlineStateApplied
            && !repairedReceiptApplied && !frozenReceiptApplied) {
            try {
                const finalFrame = (0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess);
                const finalRepairPrompt = `[WORLD TURN RECEIPT REPAIR]\nReturn JSON only. Do not rewrite the narrative. Produce one commit_world_turn receipt with scene, events, entity_updates, state_updates (object) and summary.${resolveFirst ? '\nInclude root action_resolution:{kind,status,outcome} answering the current player action directly. A resolved physical act needs a completed player event or check; a pending check needs one structured check. This draft is not yet player-facing.' : ''} Actor-scope every action; NPC movement never moves the player; intent/attempt/in_progress does not mutate state; scene is the complete ending checksum. For a discovered clue, use state_updates.ledger_update to record one witnessed sentence; never invent clue_* or other state_updates keys. A completed player pickup is an inventory event with actor_id:"player", status:"completed", action:"add", item and evidence; never use inventory_added. An offered or held-out item is not a pickup until the player takes or accepts it, or the NPC puts it in the player's hands; asking grants nothing. Anonymous crowds are not newly named NPCs; do not invent numbered villagers or guards. The player started at ${receiptPlayerStart} and is now at ${finalFrame.player_location_id}; scene.player_location_changed MUST be ${finalFrame.player_location_id !== receiptPlayerStart}. Do not duplicate a locally completed player move.${narratedCheckRequired ? `\nThe narrative explicitly requests a roll. A no-check receipt and state_updates:{} are invalid. Use state_updates.checks as an ARRAY with exactly one object containing stat_id (not rollable_stat_id), label, difficulty, and flat on_success/on_failure outcome objects. Use the stated numeric DC or World default difficulty ${diceConfig.defaultDifficulty} when no DC was stated. Never provide a roll or nest events/entity_updates/state_updates inside a check outcome.` : ''}\nAuthoritative scene: ${JSON.stringify(finalFrame)}\nPlayer input: ${JSON.stringify(String(submittedInput || userInput).slice(0, 1200))}\nFinal narrative: ${JSON.stringify(String(fullText).slice(0, 7000))}`;
                turnCallAudit.receiptRepair++;
                const finalRepairBody = {
                    model: (0, __hordeExtractPorts_____.structuredModelFor)(world), stream: false, max_tokens: 650, temperature: 0,
                    messages: [{ role: 'system', content: finalRepairPrompt.replace(/\nPlayer input: [^\n]*/u, '')
                        + '\nFor checks, use an exact rollable stat_id. Prose-only outcomes belong in check.success_text/check.failure_text; on_success/on_failure contain only supported durable mutations or {}.'
                        + `\nKnown local location IDs: ${JSON.stringify((receiptView.locations || [])
                            .filter(location => location.id === sess.playerLocation
                                || ((0, __hordeExtractPorts_____.worldLoreContextSnapshots).get(sess.id)?.placeIndex || []).some(place => place.id === location.id))
                            .slice(0, 24).map(location => ({ id: location.id, name: location.name })))}.`
                        + (0, __hordeExtractPorts_____.worldWaitReceiptRepairInstruction)(submittedInput || userInput, fullText, currentTotalMinutes)
                        + '\nA status event changes only NPC lifecycle: next_status must be alive, dead or gone. Do not use a status event for an activity, pose, mood or temporary condition.'
                        + (0, __hordeExtractPorts_____.worldRouteClosureReceiptRepairInstruction)(world, sess, fullText)
                        + '\nA factual closure in summary or completed environment evidence also requires an exact-ID route-blocking location_state_update; NPC reports alone do not.'
                        + (0, __hordeExtractPorts_____.WORLD_RESTRAINT_REPAIR_RULE) }]
                };
                const finalRepairAction = latestActionText || String(submittedInput || userInput).trim();
                finalRepairBody.messages = finalRepairAction ? (0, __hordeExtractPorts_____.worldContinuationMessages)([
                    ...finalRepairBody.messages.map(message => ({ ...message,
                        content: (0, __hordeExtractPorts_____.worldControlWithoutCurrentAction)(message.content, finalRepairAction) })),
                    { role: 'user', content: finalRepairAction }
                ], finalRepairAction) : (0, __hordeExtractPorts_____.sanitizeMessagesForProvider)(finalRepairBody.messages);
                const { response: finalRepairResponse, data } = await fetchWorldTurnJSON('receiptRepair', finalRepairBody, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: { ...(0, __hordeExtractPorts_____.authHeaders)(), 'Content-Type': 'application/json', ...(0, __hordeExtractPorts_____.attributionHeaders)() }
                });
                if (finalRepairResponse.ok) {
                    const message = data.choices?.[0]?.message || {};
                    let repaired = (0, __hordeExtractPorts_____.safeParseJSONRepair)(String(message.content || '')
                        .replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, ''));
                    if (!repaired) repaired = (0, __hordeExtractPorts_____.extractInlineWorldTurnReceipt)(message.content || '');
                    repaired = (0, __hordeExtractPorts_____.unwrapWorldTurnReceipt)(repaired);
                    repaired = (0, __hordeExtractPorts_____.omitUnnamedWorldRepairCrowd)(repaired, receiptContext.narrativeText);
                    if (narratedCheckRequired) repaired = (0, __hordeExtractPorts_____.repairWorldSingletonCheckReceipt)(world, sess, repaired)
                        || repaired;
                    if (!committedMovement && !committedOutfit && !isReroll) {
                        repaired = (0, __hordeExtractPorts_____.restoreExplicitWorldWaitOnReceiptRepair)(repaired,
                            submittedInput || userInput, receiptContext.narrativeText, currentTotalMinutes);
                    }
                    if (isPlainObject(repaired?.scene) && Array.isArray(repaired.events)
                        && Array.isArray(repaired.entity_updates)) {
                        const candidate = await commitReceiptCandidate(repaired, 'repair_receipt');
                        if (candidate.accepted) {
                            if (candidate.actionResult?.ledgerEntry) structuredChronicle = candidate.actionResult.ledgerEntry;
                            resolvedCheckResult = (candidate.actionResult?.checkResults || []).find(result =>
                                !result.pending && !result.reason) || resolvedCheckResult;
                            if (resolvedCheckResult) resolvedCheckThisTurn = true;
                            repairedReceiptApplied = true;
                        } else {
                            console.warn('Horde Engine: final receipt repair rejected:',
                                (candidate.committed?.audit?.rejected || []).map(item => item.reason).slice(0, 6));
                        }
                    }
                }
            } catch (error) {
                if (error?.name === 'AbortError' && !generationTimedOut) throw error;
                receiptRepairTimedOut = generationTimedOut || error?.code === 'WORLD_MODEL_TIMEOUT';
                console.warn('Horde Engine: final narrative receipt repair failed.', error.message);
            }
            if (!repairedReceiptApplied) {
                freezeUnverifiedWorldTurn('Final unverified narrative discarded; only an explicit player wait may advance time.');
            }
            sess.lastTurnStateSource = repairedReceiptApplied ? 'receipt_repair' : 'frozen_no_receipt';
        }

        if (!frozenReceiptApplied && (successfulStateCall || inlineStateApplied || repairedReceiptApplied)) {
            for (const label of new Set(pendingSecretReveals)) {
                const actionResult = (0, __hordeExtractPorts_____.processStructuredActions)({ label }, world, sess);
                if (actionResult?.ledgerEntry) structuredChronicle = actionResult.ledgerEntry;
            }
        }

        if (!frozenReceiptApplied && (0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText)) {
            fullText = (0, __hordeExtractPorts_____.trimDanglingWorldDialogue)(fullText);
            fullText = (0, __hordeExtractPorts_____.stripWorldPlayerEchoPrefix)(fullText, latestActionText);
        }

        if (!frozenReceiptApplied && (0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText)
            && (successfulStateCall || inlineStateApplied || repairedReceiptApplied)) {
            const knowledgeSafe = (0, __hordeExtractPorts_____.worldRedactUnprovenNpcWhereabouts)(world, sess,
                fullText, submittedInput || userInput);
            if (knowledgeSafe.claims.length) {
                fullText = knowledgeSafe.text;
                textTarget.textContent = fullText;
            }
            if ((pendingKnowledgeRedactions.length || knowledgeSafe.claims.length) && sess.lastTurnAudit)
                sess.lastTurnAudit.knowledgeRedactions = [...pendingKnowledgeRedactions,
                    ...knowledgeSafe.claims.map(() => ({ reason: 'npc_unproven_absent_whereabouts' }))];
        }

        let narrativeConflict = false;
        const pendingNarratedCheck = !!(sess.pendingChecks?.length || sess.pendingCheck);
        if (!frozenReceiptApplied && (0, __hordeExtractPorts_____.worldNarrativeRequestsCheck)(fullText)) {
            if (!(0, __hordeExtractPorts_____.normalizeWorldGameRules)(world).modules.checks) {
                narrativeConflict = true;
                structuredChronicle = null;
                fullText = (0, __hordeExtractPorts_____.worldChecksDisabledNotice)();
                textTarget.textContent = fullText;
            } else if (pendingNarratedCheck) {
                // The pending-check UI owns the roll; a model's "provide a d20"
                // scaffold must never be mistaken for an already-played scene.
                fullText = (0, __hordeExtractPorts_____.stripWorldCheckScaffolding)(fullText);
                textTarget.textContent = fullText;
            } else if (resolvedCheckThisTurn) {
                // A broken follow-up must not ask for a second roll after the
                // kernel has already committed the first one.
                fullText = (0, __hordeExtractPorts_____.worldResolvedCheckNotice)(resolvedCheckResult);
                textTarget.textContent = fullText;
            } else {
                // In particular, a late narrative follow-up can introduce a
                // check after an otherwise valid no-op receipt. Surface the
                // missing mechanic explicitly; no silent fictional roll.
                if (sess.lastTurnAudit) sess.lastTurnAudit.rejected.push({
                    index: -1, type: 'checks', reason: 'unregistered_requested_check',
                    actor_id: 'player', detail: 'The final scene requested a roll without a registered check.'
                });
                narrativeConflict = true;
                structuredChronicle = null;
                fullText = (0, __hordeExtractPorts_____.worldMissingCheckNotice)();
                textTarget.textContent = fullText;
            }
        }
        if (!frozenReceiptApplied && (0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText)
            && !narrativeConflict && (successfulStateCall || inlineStateApplied || repairedReceiptApplied)) {
            const conflicts = (0, __hordeExtractPorts_____.worldFinalNarrativeConflicts)(world, turnSnapshot?.session, sess,
                fullText, submittedInput || userInput, acceptedTurnReceipt, committedDoor);
            if (conflicts.length) {
                narrativeConflict = true;
                if (sess.lastTurnAudit) conflicts.forEach(conflict => sess.lastTurnAudit.rejected.push({
                    index: -1, type: 'narrative', reason: conflict.reason,
                    actor_id: 'player', detail: conflict.detail
                }));
                structuredChronicle = null;
                fullText = resolveFirst && committedActionOutcome
                    ? committedActionOutcome : (0, __hordeExtractPorts_____.worldConflictingNarrativeNotice)(world);
                if (resolveFirst && committedActionOutcome) (0, __hordeExtractPorts_____.showToast)(
                    'Unverified scene details were discarded. Your action was saved; Reroll for a new scene.', 'warning');
                textTarget.textContent = fullText;
            }
        }
        if (!acceptedSceneDraft && !frozenReceiptApplied && resolveFirst && !resolvedCheckThisTurn
            && committedActionOutcome && !narrativeConflict
            && !(0, __hordeExtractPorts_____.stripWorldLedgerDirective)((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(fullText)).includes(committedActionOutcome)) {
            // The final writer is presentation-only. If it failed to include
            // the accepted answer, show the committed one-sentence outcome
            // instead of a polished but unrelated room re-introduction.
            if (sess.lastTurnAudit) sess.lastTurnAudit.rejected.push({
                index: -1, type: 'narrative', reason: 'missing_committed_action_outcome',
                actor_id: 'player', detail: 'Final prose omitted the accepted player-action response.'
            });
            narrativeConflict = true;
            structuredChronicle = null;
            fullText = committedActionOutcome;
            textTarget.textContent = fullText;
        }
        if (!frozenReceiptApplied && resolveFirst && resolvedCheckThisTurn
            && committedCheckOutcome && !narrativeConflict
            && !(0, __hordeExtractPorts_____.stripWorldLedgerDirective)((0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(fullText)).includes(committedCheckOutcome)) {
            // The exact selected branch is the engine's answer to this roll.
            // A paraphrase can be charming, but it is not independent evidence
            // that the writer obeyed the branch; preserve the verified outcome.
            if (sess.lastTurnAudit) sess.lastTurnAudit.rejected.push({
                index: -1, type: 'narrative', reason: 'missing_committed_check_outcome',
                actor_id: 'player', detail: 'Final prose omitted the selected dice-check consequence.'
            });
            narrativeConflict = true;
            structuredChronicle = null;
            fullText = (0, __hordeExtractPorts_____.worldResolvedCheckNotice)(resolvedCheckResult);
            textTarget.textContent = fullText;
        }

        // The final prose may arrive after a valid tool receipt. Recover a
        // concrete, player-heard deadline that the model omitted from that
        // receipt, while keeping its threatened outcome explicitly unverified.
        if (!acceptedSceneDraft && !resolveFirst && !frozenReceiptApplied && !narrativeConflict && (0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText)) {
            const recoveredWarning = (0, __hordeExtractPorts_____.recoverNarratedUrgentDeadline)(world, sess, fullText,
                submittedInput || userInput);
            if (recoveredWarning && sess.lastTurnAudit) {
                sess.lastTurnAudit.recoveredUrgentDeadline = recoveredWarning.id;
            }
        }

        // Streaming prose was provisional. Never persist it (or send it back
        // as context) when the mandatory receipt failed. Likewise, a provider
        // pseudo-tool payload is not a readable scene even if it is nonempty.
        if (frozenReceiptApplied) {
            const verificationReason = receiptValidationFeedback[0]?.reason;
            const unsupportedEventRejection = receiptValidationFeedback.find(item => item?.reason === 'unsupported_event_type');
            const proposedEvents = Array.isArray(rejectedReceiptProposal?.events)
                ? rejectedReceiptProposal.events
                : Array.isArray(rejectedReceiptProposal?.receipt?.events)
                    ? rejectedReceiptProposal.receipt.events : [];
            const unsupportedEventIndex = Number(unsupportedEventRejection?.index);
            const unsupportedEvent = Number.isInteger(unsupportedEventIndex) && unsupportedEventIndex >= 0
                ? proposedEvents[unsupportedEventIndex] : null;
            const unknownDestinationRejection = receiptValidationFeedback.find(item => item?.reason === 'unknown_destination');
            const unknownDestinationIndex = Number(unknownDestinationRejection?.index);
            const unknownDestinationEvent = Number.isInteger(unknownDestinationIndex) && unknownDestinationIndex >= 0
                ? proposedEvents[unknownDestinationIndex] : null;
            const describeRejectedField = value => {
                if (value === null || value === undefined || value === '') return '';
                const text = typeof value === 'string' ? value : JSON.stringify(value);
                return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 100);
            };
            const unsupportedEventDetails = unsupportedEvent
                ? ` (actor: ${describeRejectedField(unsupportedEvent.actor_id || unsupportedEventRejection?.actor_id) || 'unspecified'}; proposed event: ${JSON.stringify(unsupportedEvent).replace(/\s+/g, ' ').slice(0, 240)})`
                : '';
            const unsupportedEventGuidance = unsupportedEventRejection?.detail === 'posture'
                ? ' A completed, lasting pose belongs in an activity event with activity text; a momentary pose belongs in scene narration.'
                : '';
            const unknownDestination = describeRejectedField(unknownDestinationEvent?.to_location_id
                || unknownDestinationEvent?.to || unknownDestinationEvent?.location_id
                || unknownDestinationRejection?.detail);
            const unknownDestinationActor = describeRejectedField(unknownDestinationEvent?.actor_id
                || unknownDestinationRejection?.actor_id) || 'unspecified';
            const unscopedMutationRejection = receiptValidationFeedback.find(item => item?.reason === 'unscoped_actor_mutation');
            const unscopedMutationField = describeRejectedField(unscopedMutationRejection?.detail);
            const missingOutfitRejection = receiptValidationFeedback.find(item => item?.reason === 'missing_outfit');
            const missingOutfitActor = describeRejectedField(missingOutfitRejection?.actor_id) || 'the actor';
            const invalidStatusRejection = receiptValidationFeedback.find(item => item?.reason === 'invalid_status');
            const invalidStatusActor = describeRejectedField(invalidStatusRejection?.actor_id) || 'an NPC';
            const invalidStatusValue = describeRejectedField(invalidStatusRejection?.detail);
            const unsupportedDraftEffect = describeRejectedField(receiptValidationFeedback
                .find(item => item?.reason === 'unsupported_draft_effect')?.detail);
            const unsupportedDraftField = describeRejectedField(receiptValidationFeedback
                .find(item => item?.reason === 'unsupported_draft_field')?.detail);
            const unsupportedEffectKey = unsupportedDraftEffect.startsWith('effects.')
                ? unsupportedDraftEffect.slice('effects.'.length).split(':')[0] : '';
            const proposedEffects = rejectedReceiptProposal?.effects;
            const unsupportedEffectValue = unsupportedEffectKey && proposedEffects
                && Object.prototype.hasOwnProperty.call(proposedEffects, unsupportedEffectKey)
                ? String(JSON.stringify(proposedEffects[unsupportedEffectKey]) ?? '(undefined)')
                    .replace(/\s+/g, ' ').slice(0, 120) : '';
            const unscopedMutationGuidance = unscopedMutationField === 'npc_moves'
                ? ' NPC movement must be a completed movement event with the exact NPC actor ID and a Lore-authorized route.'
                : unscopedMutationField === 'location_id'
                    ? ' Player movement must be a completed movement event matching the player’s stated destination and an authorized route.'
                    : ['inventory_add', 'inventory_remove'].includes(unscopedMutationField)
                        ? ' Item changes must be inventory events with an explicit actor, action and item.'
                        : ' Put the change in an actor-scoped event or entity update; do not use an unscoped receipt field.';
            const verificationHint = verificationReason === 'truncated_receipt'
                ? ' The model reached its output limit before finishing the state receipt.'
                : verificationReason === 'invalid_receipt_envelope'
                    ? ' The model did not return the required state receipt format.'
                    : verificationReason === 'unsupported_event_type'
                        ? ` Unsupported event type: ${unsupportedEventRejection?.detail || '(missing type)'}${unsupportedEventDetails}.${unsupportedEventGuidance}`
                    : verificationReason === 'missing_outfit'
                        ? ` Outfit event for ${missingOutfitActor} had no description. If no outfit is established, invent a plausible one that fits the story and include it in the event.`
                    : verificationReason === 'invalid_status'
                        ? ` The model proposed an invalid lifecycle status for ${invalidStatusActor}${invalidStatusValue ? ` (${invalidStatusValue})` : ''}. Only alive, dead and gone are valid here. This change was not applied; the rejected value is recorded in the World State audit.`
                    : verificationReason === 'unsupported_draft_effect'
                        ? ` Unsupported scene effect: ${unsupportedDraftEffect || '(field not reported)'}${unsupportedEffectValue ? ` = ${unsupportedEffectValue}` : ''}. The proposal remains uncommitted; this field must be expressed through an allowed event or effect before it can change the world.`
                    : verificationReason === 'unsupported_draft_field'
                        ? ` Unsupported scene field: ${unsupportedDraftField || '(field not reported)'}. The provider returned a key outside this world's scene schema; the proposal remains uncommitted.`
                    : verificationReason === 'unknown_destination'
                        ? unknownDestination
                            ? ` Unknown movement destination: ${unknownDestination} (actor: ${unknownDestinationActor}). The destination ID or name does not match a place in this world.`
                            : ` Movement event for ${unknownDestinationActor} has no destination. If this is movement within the same room/place, omit the movement event; only movement between mapped places needs an exact destination ID.`
                    : verificationReason === 'invalid_escort_actor'
                        ? ' The model treated a player-led trip as a persistent NPC escort. That event cannot verify the journey; check the current locations before rerolling.'
                    : verificationReason === 'contradicted_precommitted_door'
                        ? ' The engine secured the mapped door with the recorded key, but the DM narrative claimed the lock failed. That contradictory story text was discarded.'
                    : verificationReason === 'unscoped_actor_mutation'
                        ? ` Unscoped actor change: ${unscopedMutationField || '(field not reported)'}.${unscopedMutationGuidance}`
                    : verificationReason === 'missing_player_response'
                        ? ' The model did not record any response to your request. Your instruction is valid; no part of this draft was applied. Reroll to try again.'
                    : verificationReason === 'uncommitted_player_action'
                        ? doorAttempt?.reason === 'sealed_route'
                            ? ` The route to ${doorAttempt.targetName} remains blocked (${doorAttempt.detail}); do not claim a passage.`
                            : doorAttempt?.reason === 'required_item'
                                ? ` Opening the door to ${doorAttempt.targetName} requires ${doorAttempt.requiredItem} in this timeline's inventory.`
                                : ' The model described a completed physical action without a matching verified player action. The described change was not applied.'
                    : verificationReason === 'npc_access_denied' || verificationReason === 'unreachable_npc_destination'
                        ? ' An NPC movement conflicted with the saved map, access or place knowledge.'
                        : verificationReason ? ` Verification reason: ${verificationReason}.` : '';
            fullText = fallbackWaitApplied
                ? (0, __hordeExtractPorts_____.worldUnverifiedWaitNotice)(world, sess, fallbackWaitApplied)
                : narratedCheckRequired ? (0, __hordeExtractPorts_____.worldMissingCheckNotice)()
                    : `${(0, __hordeExtractPorts_____.worldUnverifiedTurnNotice)(world)}${(0, __hordeExtractPorts_____.worldOutputLanguage)(world) === 'en'
                        ? verificationHint : ''}${receiptRepairTimedOut
                        ? (0, __hordeExtractPorts_____.worldMovementFallback)('provider_timeout', '', world) : ''}`;
            structuredChronicle = null;
            // This is an advisory, not a rejection: it never mutates the
            // timeline and remains visually distinct from amber/error UI.
            aiMsgDiv.classList.add('world-advisory-blue');
            textTarget.textContent = fullText;
        } else if (fullText.trim() && !(0, __hordeExtractPorts_____.hasReadableWorldNarrative)(fullText)) {
            fullText = (0, __hordeExtractPorts_____.worldMovementFallback)('no_readable_scene', '', world);
            textTarget.textContent = fullText;
        }

        // Hide the persistent typing indicator
        if (dmTyping) dmTyping.style.display = 'none';

        // Successful turn: Increment world time ("continue" extends the same moment — no time passes)
        if (command !== "init" && command !== "look" && command !== "continue"
            && !resolvedIntentSafeFallback
            && (!isReroll || restoredRerollSnapshot)
            && (!frozenReceiptApplied || committedMovement || committedOutfit || fallbackWaitApplied)) {
            if (!sess.turnCount) sess.turnCount = 1;
            sess.turnCount++;
            const explicitWait = !committedMovement && !committedOutfit
                ? (0, __hordeExtractPorts_____.parseExplicitWorldWaitMinutes)(submittedInput || userInput, currentTotalMinutes) : null;
            const completedExplicitWait = explicitWait && !frozenReceiptApplied
                && (Number(sess.bonusTimeMinutes) || 0)
                    - (Number(turnSnapshot?.session?.bonusTimeMinutes) || 0) >= explicitWait;
            const sceneElapsed = acceptedSceneDraft ? Math.max(0,
                Number(acceptedTurnReceipt?.state_updates?.time_skip_minutes) || 0,
                ...(acceptedTurnReceipt?.events || []).filter(event => event.type === 'time' && event.status === 'completed')
                    .map(event => Number(event.minutes_elapsed) || 0)) : 0;
            const completedSceneTime = sceneElapsed > 0
                && (Number(sess.bonusTimeMinutes) || 0)
                    - (Number(turnSnapshot?.session?.bonusTimeMinutes) || 0) >= sceneElapsed;
            if (fallbackWaitApplied || completedExplicitWait || completedSceneTime) {
                // A committed time skip already advanced the clock by the
                // whole requested duration. Cancel this turn's implicit step
                // so "wait 12 hours" means exactly 12 hours, not 12h + 5m.
                const step = Math.max(0, Number(world.hudConfig?.timeStep ?? 5) || 0);
                sess.bonusTimeMinutes = (sess.bonusTimeMinutes || 0) - step;
            }
            (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess);
            // Do not mutate the cast after its prose has already been written.
            // The next turn's pre-generation sync applies this new clock and
            // queues any arrival/departure into the same narrative that shows it.
        }

        // Save the DM's narrative response
        if (fullText.trim()) {
            if ((0, __hordeExtractPorts_____.worldPlayerEchoPrefix)(fullText, latestActionText)
                && (0, __hordeExtractPorts_____.stripWorldPlayerEchoPrefix)(fullText, latestActionText) === fullText)
                throw new Error('The narrator returned only the player action. No narrator response was saved.');
            // Prefer the structured chronicle field, tolerate legacy [MEMORY]
            // syntax, then repair a missing update with a tiny classifier call.
            let cleanText = (0, __hordeExtractPorts_____.stripWorldPlayerEchoPrefix)(fullText, latestActionText);
            const taggedChronicle = acceptedSceneDraft || narrativeConflict || frozenReceiptApplied
                ? null : (0, __hordeExtractPorts_____.extractWorldLedgerEntry)(fullText);
            let extractedChronicle = structuredChronicle || null;
            let chronicleSource = structuredChronicle ? 'structured' : '';
            
            // Rerolls already restored turnSnapshot before any tools ran. Leave
            // the old message metadata intact until addWorldMessage archives it
            // in versionLedgerEntries; deleting by text here could also erase a
            // newly generated take that happened to produce the same milestone.

            if (!extractedChronicle && taggedChronicle) {
                extractedChronicle = (0, __hordeExtractPorts_____.appendWorldLedgerEntry)(sess, taggedChronicle);
                if (extractedChronicle) chronicleSource = 'tagged';
            }
            cleanText = (0, __hordeExtractPorts_____.stripWorldLedgerDirective)(fullText);

            const kernelConfig = (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world);
            if (!acceptedSceneDraft && !narrativeConflict && !frozenReceiptApplied && !extractedChronicle
                && (!kernelConfig.enabled || kernelConfig.memoryMode === 'semantic')
                && !controller.signal.aborted && command !== 'init' && command !== 'look') {
                turnCallAudit.chronicleClassifier++;
                const classifierModel = (0, __hordeExtractPorts_____.structuredModelFor)(world);
                const recovered = await (0, __hordeExtractPorts_____.recoverWorldLedgerEntry)(classifierModel, submittedInput || userInput, cleanText,
                    controller.signal, diagnostic => recordWorldCall('chronicleClassifier', classifierModel,
                        diagnostic.status, diagnostic.startedAt, diagnostic.usage, diagnostic.outcome));
                extractedChronicle = (0, __hordeExtractPorts_____.appendWorldLedgerEntry)(sess, recovered);
                if (extractedChronicle) {
                    chronicleSource = 'classifier';
                    console.log(`Horde Engine: Chronicle recovered — ${extractedChronicle}`);
                }
            }
            if (!acceptedSceneDraft && !narrativeConflict && !frozenReceiptApplied && !extractedChronicle
                && !kernelConfig.enabled && command !== 'init' && command !== 'look') {
                const localFallback = (0, __hordeExtractPorts_____.buildLocalNarrativeLedgerFallback)(submittedInput || userInput, cleanText);
                extractedChronicle = (0, __hordeExtractPorts_____.appendWorldLedgerEntry)(sess, localFallback);
                if (extractedChronicle) {
                    chronicleSource = 'local';
                    console.log(`Horde Engine: Chronicle recovered locally — ${extractedChronicle}`);
                }
            }
            if (extractedChronicle) {
                console.log(`Horde Engine: Chronicle Updated — ${extractedChronicle}`);
            }
            sess.ledgerDiagnostics = {
                turn: Math.max(1, parseInt(sess.turnCount) || 1),
                status: extractedChronicle ? 'updated' : 'no_change',
                source: chronicleSource || 'none'
            };

            // Scrubber: Remove any hallucinated location/system headers the AI might have copied from context
            cleanText = cleanText.replace(/\[Loc:.*?\]\s*/gi, '').replace(/\[DISTANT EVENT.*?\]:\s*/gi, '').trim();
            // Scrub tool/engine artifacts models emit as plain text (JSON payloads, tool-call wrappers)
            cleanText = (0, __hordeExtractPorts_____.scrubNarrativeArtifacts)(cleanText);
            const auditText = cleanText;
            // The failure notice is app-owned safety copy, not model prose.
            if (!frozenReceiptApplied && !narrativeConflict) {
                if ((0, __hordeExtractPorts_____.state).globalSettings.slopStripper) cleanText = (0, __hordeExtractPorts_____.stripSlop)(cleanText);
                cleanText = (0, __hordeExtractPorts_____.applyRegexScripts)(cleanText, 'ai');
            }

            // Prose scanners are now auditors, never state authorities. A sentence
            // beginning with "The Chapel..." or describing Rowena walking there
            // must not teleport the player. Flag contradictions for Metadata while
            // leaving canonical state exactly where validated events put it.
            const startLocation = turnSnapshot?.session?.playerLocation;
            const movedThisTurn = !!startLocation && sess.playerLocation !== startLocation;
            if (movedThisTurn) {
                cleanText = (0, __hordeExtractPorts_____.worldNarrationWithArrivalPeople)(world, turnSnapshot.session,
                    sess, latestActionText, cleanText);
                textTarget.textContent = cleanText;
            }
            const startOutfit = turnSnapshot?.session?.outfit;
            const outfitChangedThisTurn = startOutfit !== undefined && sess.outfit !== startOutfit;
            const narratedLocationCandidate = (0, __hordeExtractPorts_____.shouldAuditNarratedWorldLocation)(command, turnSnapshot, movedThisTurn)
                ? (0, __hordeExtractPorts_____.detectNarratedLocation)(world, sess, auditText) : null;
            const narratedPresenceCandidates = command !== 'init'
                ? (0, __hordeExtractPorts_____.detectNarratedPresence)(world, sess, auditText) : [];
            const narratedDepartureCandidates = command !== 'init'
                ? (0, __hordeExtractPorts_____.detectNarratedDepartures)(world, sess, auditText) : [];
            const narratedOutfitCandidate = (command !== 'init' && !outfitChangedThisTurn)
                ? (0, __hordeExtractPorts_____.detectNarratedOutfit)(auditText) : null;
            const audit = sess.lastTurnAudit;
            if (audit) {
                if (narratedLocationCandidate && narratedLocationCandidate.id !== sess.playerLocation) {
                    audit.rejected.push({
                        index: -1, type: 'narrative', reason: 'uncommitted_player_location_claim',
                        actor_id: 'player', detail: `Prose suggested ${narratedLocationCandidate.id}; canonical location remains ${sess.playerLocation}.`
                    });
                }
                narratedPresenceCandidates.forEach(hit => {
                    audit.rejected.push({
                        index: -1, type: 'narrative', reason: 'uncommitted_npc_presence_claim',
                        actor_id: hit.id, detail: hit.evidence
                    });
                });
                narratedDepartureCandidates.forEach(hit => {
                    audit.rejected.push({
                        index: -1, type: 'narrative', reason: 'uncommitted_npc_departure_claim',
                        actor_id: hit.id, detail: hit.evidence
                    });
                });
                if (narratedOutfitCandidate && narratedOutfitCandidate.toLowerCase() !== String(sess.outfit || '').toLowerCase()) {
                    audit.rejected.push({
                        index: -1, type: 'narrative', reason: 'uncommitted_outfit_claim',
                        actor_id: 'player', detail: narratedOutfitCandidate
                    });
                }
            }
            if (sess.lastTurnStateSource === 'none' && (committedMovement || committedDoor || committedOutfit)) {
                sess.lastTurnStateSource = 'local_intent';
            }
            // The scene went somewhere this world has never heard of.
            const missingPlace = sess.unresolvedDestination || '';
            sess.unresolvedDestination = '';
            const endingWitnesses = (0, __hordeExtractPorts_____.sessionNpcs)(world, sess)
                .filter(npc => sess.entityStates?.[npc.id]?.location === sess.playerLocation && (0, __hordeExtractPorts_____.isNpcActive)(sess.entityStates[npc.id]))
                .map(npc => npc.id);

            cleanText = (0, __hordeExtractPorts_____.stripWorldPlayerEchoPrefix)(cleanText, latestActionText);
            if (!cleanText.trim() || (0, __hordeExtractPorts_____.worldPlayerEchoPrefix)(cleanText, latestActionText))
                throw new Error('The narrator supplied no safe scene continuation. No narrator response was saved.');
            const endingView = playerView?.project(world, sess);
            // A confirmed deadline can come from dialogue alone. Surface the
            // exact audible words, excluding private notes and failed requests.
            const publicText = playerView?.audibleNarration?.(cleanText, acceptedSceneDraft?.speech) ?? cleanText;
            const publicDeadlines = (acceptedSceneDraft?.commitments || []).filter(commitment =>
                commitment.evidence && publicText.includes(commitment.evidence)
                && sess.scheduledEvents?.some(event => event.id === commitment.id
                    && event.status === commitment.status && event.dueMinute === commitment.dueMinute));
            const dmMsg = (0, __hordeExtractPorts_____.addWorldMessage)('dm', cleanText, {
                debugTurnId: acceptedTurnReceipt?.turn_id || sess.lastTurnAudit?.receipt_id || null,
                debugAttemptId: turnBindingNonce,
                debugRetryOfAttemptId: previousFailedAttemptId(),
                debugIntent: turnPreflight?.intent || null,
                debugIntentValidation: turnCallAudit?.resolvedIntentValidation || null,
                location: sess.playerLocation,
                narrativeAuditWarnings: audit?.rejected?.filter(item => item.type === 'narrative').length || undefined,
                worldAudit: audit ? {
                    turn: audit.turn,
                    accepted: audit.accepted,
                    informational: audit.informational,
                    rejected: audit.rejected.length,
                    version: audit.world_state_version,
                    castChecksum: audit.cast_checksum_match
                } : undefined,
                missingPlace: missingPlace || undefined,
                isReroll,
                command,
                ledgerEntry: extractedChronicle,
                turnChanges: acceptedSceneDraft && !narrativeConflict && !frozenReceiptApplied ? [
                    ...acceptedTurnReceipt.events.filter(event => event.status === 'completed'
                        && (event.actor_id === 'player' || event.witnessed_by?.includes('player'))).map(event => {
                        const actor = event.actor_id === 'player' ? 'You'
                            : endingView?.people.find(person => person.id === event.actor_id)?.name || 'Someone';
                        const detail = event.type === 'observation' ? event.observation : event.evidence || event.activity || event.type;
                        return `${actor}: ${detail}`;
                    }),
                    ...publicDeadlines.map(item => `Deadline${item.status === 'cancelled' ? ' cancelled' : ''}: ${item.evidence}`)
                ].slice(0, 40) : undefined,
                stateSource: sess.lastTurnStateSource || 'none',
                stateFallbackArmed: command !== 'look' && command !== 'init',
                ledgerStatus: sess.ledgerDiagnostics?.source === 'none' && !extractedChronicle
                    ? 'classifier_empty' : (sess.ledgerDiagnostics?.source || ''),
                callAudit: turnCallAudit ? {
                    ...turnCallAudit,
                    protocol: sceneDrafts ? sceneProtocol : 'legacy_receipt',
                    metrics: { ...turnCallAudit.metrics,
                        acceptedDisplayMs: frozenReceiptApplied || narrativeConflict ? null : Math.max(0, Date.now() - worldTurnStartedAt) },
                    foregroundTotal: Object.values(turnCallAudit).reduce((sum, value) => sum + (typeof value === 'number' ? value : 0), 0),
                    calls: turnCallDetails.slice(0, 20),
                    kernelMode: (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).enabled ? 'scene_kernel' : 'legacy'
                } : undefined,
                turnDurationMs: Math.max(0, Date.now() - worldTurnStartedAt),
                turnSnapshot,
                witnesses: frozenReceiptApplied || narrativeConflict ? [] :
                    turnCallAudit.focusedSpeaker && turnCallAudit.resolvedIntentNarration?.accepted
                        ? [turnCallAudit.focusedSpeaker] : endingWitnesses,
                ...(acceptedSceneDraft?.speech?.length && !narrativeConflict && !frozenReceiptApplied
                    ? { speechAttributions: acceptedSceneDraft.speech.map(({ speaker, listeners, statement }) =>
                        ({ speaker, statement, listeners: listeners.filter(id => id !== speaker
                            && (id === 'player' || (sess.entityStates?.[id]?.location === sess.playerLocation
                                && globalThis.HordeNpcBeliefs.canSense(world.entities.find(e => e.id === id),
                                    sess.entityStates[id], 'hearing', world.perception?.channels?.hearing)))) })) } : {}),
                deferEmbedding: frozenReceiptApplied || narrativeConflict,
                deferPersist: true
            }, sess, world);
            dmMsg.visibleRelationshipChanges = (0, __hordeExtractPorts_____.worldRelationshipEvidenceLabels)(world,
                (0, __hordeExtractPorts_____.worldWitnessedRelationshipEventsForMessage)(sess, dmMsg), endingView);
            if (acceptedSceneDraft && !narrativeConflict && !frozenReceiptApplied) {
                dmMsg.sceneMemory = HordeWorldTurnContext.sceneMemory(acceptedSceneDraft,
                    acceptedTurnReceipt?.turn_id, sess.playerLocation, sess.turnCount);
            }
            if (isReroll && Array.isArray(dmMsg.versionTakeMetadata)) {
                dmMsg.versionTakeMetadata[dmMsg.currentVersion] = (0, __hordeExtractPorts_____.captureWorldTakeMetadata)(dmMsg);
            }
            const postSnapshot = (0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess);
            if (isReroll) {
                // An older single-take scene may have had its redundant post
                // copy compacted. Its restored live state is the old take's
                // base when the player deletes later turns and rerolls it.
                (0, __hordeExtractPorts_____.ensureWorldRerollBaseSnapshot)(dmMsg, failureRestoreSnapshot);
                dmMsg.versionSnapshots.push(postSnapshot);
            } else {
                dmMsg.versionSnapshots = [postSnapshot];
            }
            // versionSnapshots is the single canonical store. Keeping an
            // identical postSnapshot beside it doubled every ordinary turn in
            // persisted timelines, especially painfully in large worlds.
            delete dmMsg.postSnapshot;
            (0, __hordeExtractPorts_____.compactWorldHistorySnapshots)(world, sess, { keepRecent: 2, maxMessages: 8 });
            const continuityCapability = window.HordeLabs?.taskCapabilities?.()
                .find(task => task.id === 'continuity_sentinel');
            if (!frozenReceiptApplied && !narrativeConflict && window.HordeLabs?.policyFor('worlds') === 'audit'
                && continuityCapability?.available) {
                void window.HordeLabs.propose('continuity_sentinel', {
                    narrative: cleanText.slice(0, 6500),
                    preFrame: {
                        playerLocationId: startLocation || '',
                        outfit: startOutfit || '',
                        presentCharacterIds: turnSnapshot?.session?.presentCharacterIds || []
                    },
                    postFrame: (0, __hordeExtractPorts_____.buildWorldSceneFrame)(world, sess),
                    proposedReceipt: sess.lastTurnAudit || {},
                    allowedEntityIds: ['player', ...(0, __hordeExtractPorts_____.sessionNpcs)(world, sess).map(npc => npc.id)]
                }, { mode: 'worlds', background: true, priority: 15 })
                    .then(result => (0, __hordeExtractPorts_____.recordWorldLabsResult)(world, sess, 'labsContinuitySentinel', result, true))
                    .catch(() => {});
            }
            await persistResolvedTurn();
            if (!debugTurnRecorded) {
                (0, __hordeExtractPorts_____.recordWorldDebugTurn)(world, sess, {
                    input: submittedInput || userInput, provider: turnProvider,
                    model: String(turnCallDetails[0]?.model || ''),
                    turnId: acceptedTurnReceipt?.turn_id || sess.lastTurnAudit?.receipt_id,
                    commitStatus: frozenReceiptApplied ? 'frozen' : 'committed',
                    start: { version: turnSnapshot?.session?.worldStateVersion,
                        location: turnSnapshot?.session?.playerLocation },
                    end: { version: sess.worldStateVersion, location: sess.playerLocation },
                    proposal: debugLastProposal, receipt: acceptedTurnReceipt,
                    validation: sess.lastTurnAudit, calls: turnCallDetails,
                    metrics: turnCallAudit?.metrics,
                    durationMs: Date.now() - worldTurnStartedAt
                });
                debugTurnRecorded = true;
            }
        } else if (command === "init") {
            // INIT RESCUE: If the AI failed to introduce the world, provide a basic descriptive fallback
            const fallbackIntro = `You arrive at ${locName}. ${locDesc}\n\n[SYSTEM: The AI failed to generate a custom introduction. You can now take your first action.]`;
            const fallbackCommit = sess.lastTurnAudit
                ? { audit: sess.lastTurnAudit }
                : (0, __hordeExtractPorts_____.commitEngineWorldNoOp)(world, sess, 'engine_intro', 'Engine fallback introduction.');
            const fallbackMsg = (0, __hordeExtractPorts_____.addWorldMessage)('dm', fallbackIntro, {
                debugTurnId: fallbackCommit.audit?.receipt_id || null,
                debugAttemptId: turnBindingNonce,
                location: sess.playerLocation, turnSnapshot, stateSource: 'engine_intro',
                turnDurationMs: Math.max(0, Date.now() - worldTurnStartedAt),
                worldAudit: {
                    turn: fallbackCommit.audit.turn,
                    accepted: fallbackCommit.audit.accepted,
                    informational: fallbackCommit.audit.informational,
                    rejected: fallbackCommit.audit.rejected.length,
                    version: fallbackCommit.audit.world_state_version,
                    castChecksum: fallbackCommit.audit.cast_checksum_match
                },
                deferPersist: true
            }, sess, world);
            fallbackMsg.versionSnapshots = [(0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess)];
            delete fallbackMsg.postSnapshot;
            await persistResolvedTurn();
            if (!debugTurnRecorded) {
                (0, __hordeExtractPorts_____.recordWorldDebugTurn)(world, sess, {
                    input: submittedInput || userInput, provider: turnProvider,
                    model: String(turnCallDetails[0]?.model || ''),
                    turnId: sess.lastTurnAudit?.receipt_id || turnBindingNonce,
                    commitStatus: 'frozen',
                    start: { version: turnSnapshot?.session?.worldStateVersion,
                        location: turnSnapshot?.session?.playerLocation },
                    end: { version: sess.worldStateVersion, location: sess.playerLocation },
                    proposal: debugLastProposal, receipt: null,
                    validation: sess.lastTurnAudit, calls: turnCallDetails,
                    metrics: turnCallAudit?.metrics,
                    durationMs: Date.now() - worldTurnStartedAt
                });
                debugTurnRecorded = true;
            }
            fullText = fallbackIntro; // Set fullText so sync logic has something to work with if needed
        } else {
            const why = lastFinishReason === 'length'
                ? 'It hit its token limit — likely spending the whole budget on hidden reasoning. Raise Max Tokens in World Studio, or turn Reasoning off/down for this world.'
                : reasoningSeen
                    ? 'It produced only hidden reasoning and no prose. Try raising Max Tokens, lowering Reasoning effort, or Reroll.'
                    : 'The provider may have filtered or dropped the reply. Try Reroll, or a different model.';
            throw new Error(`The model returned no narrative response (even after a retry). ${why}`);
        }

        clearPendingTurn();
        // NOTE: narrative-based position sync was removed. NPC movement is governed
        // by: tool calls (pinned) > schedules > scene population, with engine events
        // announcing any engine-driven arrival/departure to the DM for narration.

        (0, __hordeExtractPorts_____.renderWorldPlayState)();

        // World imagination is a background replenishment pass, never part of
        // the blocking chat transaction. Deterministic schedules, events and
        // goals have already advanced locally; this call only seeds future
        // surprises when the configured interval says the queue needs it.
        if (command !== 'init' && !isReroll && !controller.signal.aborted
            && (0, __hordeExtractPorts_____.shouldRunWorldAgent)(world, sess) && (0, __hordeExtractPorts_____.hasApiCredentials)()) {
            const agentTurn = Number(sess.turnCount) || 0;
            const agentReceipt = [...(sess.worldTurnReceipts || [])].reverse().find(item =>
                Number(item.turn ?? item.audit?.turn) === agentTurn);
            const agentTurnId = agentReceipt?.receipt?.turn_id
                || agentReceipt?.audit?.receipt_id || `${sess.id}_${agentTurn}`;
            (0, __hordeExtractPorts_____.runWorldAgent)(world, sess).then(result => {
                if ((0, __hordeExtractPorts_____.state).activeWorldId === world.id) (0, __hordeExtractPorts_____.renderWorldPlayState)();
            }).catch(agentError => {
                (0, __hordeExtractPorts_____.worldDebugActivity)(world, sess, 'world_agent_failed', {
                    error: agentError.message || String(agentError)
                }, { turn: agentTurn, turnId: agentTurnId });
                console.warn('Horde Engine: background world agent skipped —', agentError.message);
            });
        }

        // Trigger non-blocking rolling episodic memory consolidation for World Mode
        if (!(0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).enabled
            || (0, __hordeExtractPorts_____.normalizeWorldKernelConfig)(world).memoryMode === 'semantic') {
            (0, __hordeExtractPorts_____.consolidateSessionEpisodicMemory)(sess, world).catch(err => {
                console.warn("World consolidation error in background:", err);
            });
        }

    } catch (err) {
        const dmTypingEl = document.getElementById('world-dm-typing');
        clearPendingTurn();
        if (dmTypingEl) dmTypingEl.style.display = 'none';
        pendingWorldActionFeedback = null;

        // Roll back generated consequences from the failed/aborted turn. A
        // failed reroll restores the previously selected take; a normal turn
        // returns to its pre-action snapshot.
        if (linkedWorldTurn) {
            if (canonicalSess) {
                // Linked turns advance a detached candidate, but the setup
                // stage also records the player message and (for server
                // binding) advances the clock on the live session. If the
                // receipt transaction fails, restore that pre-turn snapshot
                // before recording diagnostics so no failed commit leaks a
                // turn, clock tick, message, or receipt into memory.
                if (!linkedTurnFinalized && canonicalWorld && turnSnapshot)
                    (0, __hordeExtractPorts_____.restoreWorldTurnState)(canonicalWorld, canonicalSess, turnSnapshot);
                if (!linkedTurnFinalized && canonicalSess && Number.isInteger(historyStartLength))
                    canonicalSess.history.splice(historyStartLength);
                canonicalSess.worldCallDiagnostics = [...(canonicalSess.worldCallDiagnostics || []), {
                    at: new Date().toISOString(), reason: err.message || 'Failed linked World turn',
                    attemptId: turnBindingNonce,
                    retryOfAttemptId: previousFailedAttemptId(),
                    sessionId: canonicalSess.id,
                    worldTurn: (Number(turnSnapshot?.session?.turnCount) || 0) + 1,
                    input: submittedInput || userInput || '',
                    turnId: linkedTurnFailures.flatMap(item => item.reasons || [])
                        .map(item => String(item.actionId || '').split('_action_')[0])
                        .find(item => item.startsWith('turn_')) || turnBindingNonce,
                    diagnosticId: `${canonicalSess.id}_${Date.now()}_failed`,
                    status: linkedTurnFinalized ? 'committed_display_error' : 'failed',
                    errorCode: err?.code || err?.name || 'UNKNOWN',
                    model: String(turnCallDetails[0]?.model || '').slice(0, 150),
                    originalFailure: linkedTurnFailures[0] || null,
                    failures: linkedTurnFailures.slice(0, 4),
                    repairResults: linkedRepairResults.slice(0, 4),
                    discarded: linkedRecoveryDiscard,
                    durationMs: Date.now() - worldTurnStartedAt,
                    correctionReasons: turnCallAudit?.correctionReasons || [], calls: turnCallDetails.slice(0, 20)
                }].slice(-25);
                // Only canonical state exists here: the candidate remains detached.
                if ((0, __hordeExtractPorts_____.worldTurnPersistenceFence)) (0, __hordeExtractPorts_____.worldTurnPersistenceFence).committing = true;
                try { await (0, __hordeExtractPorts_____.saveWorldsState)({ worldId: canonicalWorld.id }); }
                catch (diagnosticError) { console.warn('World failure diagnostics could not be saved:', diagnosticError.message); }
                if (!debugTurnRecorded) (0, __hordeExtractPorts_____.recordWorldDebugTurn)(canonicalWorld, canonicalSess, {
                    input: submittedInput || '', provider: turnProvider,
                    model: String(turnCallDetails[0]?.model || ''),
                    turnId: turnBindingNonce, commitStatus: linkedTurnFinalized ? 'committed_display_error' : 'failed',
                    start: { version: turnSnapshot?.session?.worldStateVersion,
                        location: turnSnapshot?.session?.playerLocation },
                    end: { version: canonicalSess.worldStateVersion,
                        location: canonicalSess.playerLocation },
                    proposal: debugLastProposal, receipt: null,
                    failures: linkedTurnFailures, repairs: linkedRepairResults,
                    intentValidation: turnCallAudit?.resolvedIntentValidation || null,
                    turnPreflight,
                    npcTravelComposeAttempts: turnCallAudit?.npcTravelComposeAttempts || [],
                    npcTravelDecision: turnCallAudit?.npcTravelDecision || null,
                    error: err?.message || String(err), calls: turnCallDetails,
                    metrics: turnCallAudit?.metrics,
                    durationMs: Date.now() - worldTurnStartedAt
                });
            }
            if (!linkedTurnFinalized && !isReroll && !command && submittedInput) {
                const input = document.getElementById('world-user-input');
                if (input) input.value = submittedInput;
            }
            const reason = String((0, __hordeExtractPorts_____.humanizeApiError)(err) || err.message || 'Unknown error').replace(/\.+$/, '');
            const linkFailure = /unlinked_action_passage|ambiguous_action_passage/.test(reason);
            const message = linkedTurnFinalized
                ? `World turn was saved, but updating the display failed: ${reason}. Reload the page before continuing.`
                : err?.code === 'RESOLVED_INTENT_UNRESOLVED'
                ? String(err.message || '')
                : err?.name === 'AbortError'
                ? turnDeadlineReached
                    ? 'World turn reached its five-minute limit. No World changes were saved. Your action is still in the input box.'
                    : 'Generation stopped. Your action is still in the input box.'
                : linkFailure
                    ? `The model linked its action to the wrong story passage (${reason}). No World changes were saved. Your action is still in the input box; retry it.`
                    : `World turn was not saved: ${reason}. Your action is still in the input box.`;
            if (err?.name !== 'AbortError') console.error('Horde Engine: linked World turn failed', err);
            (0, __hordeExtractPorts_____.renderWorldPlayState)();
            (0, __hordeExtractPorts_____.showWorldTurnError)(message, turnBindingNonce);
            return;
        }
        const rollbackSnapshot = isReroll ? failureRestoreSnapshot : turnSnapshot;
        if (world && sess && rollbackSnapshot) (0, __hordeExtractPorts_____.restoreWorldTurnState)(world, sess, rollbackSnapshot);
        if (sess && !isReroll && historyStartLength !== null) sess.history.splice(historyStartLength);

        // Player-directed movement is deterministic and was validated against
        // the exit graph before generation began. Preserve it even when the DM
        // prose fails, just like clicking an exit already does. Also preserve
        // the submitted action in history so retrying cannot accidentally
        // execute "exit" a second time from the new destination.
        let movementPreserved = false;
        if (world && sess && committedMovement && !isReroll) {
            const target = world.locations.find(location => location.id === committedMovement.destinationId);
            const movement = target ? (0, __hordeExtractPorts_____.movePlayerAlongWorldPath)(world, sess, target, {
                showTravelToast: false, companionIds: committedMovement.companionIds || [],
                relockLastDoor: committedMovement.relockLastDoor === true,
                playerInput: submittedInput || userInput }) : null;
            if (movement?.ok && movement.moved) {
                movementPreserved = true;
                if ((0, __hordeExtractPorts_____.normalizeWorldGameRules)(world).modules.livingWorld) {
                    (0, __hordeExtractPorts_____.updatePlaystyleProfile)(sess, submittedInput);
                    (0, __hordeExtractPorts_____.runLivingWorldTick)(world, sess);
                }
                sess.turnCount = Math.max(1, parseInt(sess.turnCount) || 1) + 1;
                (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess);
                (0, __hordeExtractPorts_____.syncNPCSchedules)(world, sess);
                (0, __hordeExtractPorts_____.evaluateQuestProgress)(world, sess);
                const destinationName = target.name || committedMovement.destinationId;
                (0, __hordeExtractPorts_____.addWorldMessage)('user', submittedInput, {
                    location: sess.playerLocation,
                    deferPersist: true
                }, sess, world);
                (0, __hordeExtractPorts_____.addWorldMessage)('system', `Movement completed to ${destinationName}. The DM narration did not complete; continue from here or try again.`, {
                    location: sess.playerLocation,
                    deferPersist: true
                }, sess, world);
                const input = document.getElementById('world-user-input');
                if (input) input.value = '';
            }
        }
        let doorPreserved = false;
        if (world && sess && committedDoor && !isReroll && !movementPreserved) {
            const door = (0, __hordeExtractPorts_____.applyPlayerKeyDoorAction)(world, sess, submittedInput);
            if (door?.committed && door.toId === committedDoor.toId
                && door.action === committedDoor.action) {
                doorPreserved = true;
                sess.lastTurnStateSource = 'local_intent';
                if ((0, __hordeExtractPorts_____.normalizeWorldGameRules)(world).modules.livingWorld) {
                    (0, __hordeExtractPorts_____.updatePlaystyleProfile)(sess, submittedInput);
                    (0, __hordeExtractPorts_____.runLivingWorldTick)(world, sess);
                }
                sess.turnCount = Math.max(1, parseInt(sess.turnCount) || 1) + 1;
                (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess);
                (0, __hordeExtractPorts_____.syncNPCSchedules)(world, sess);
                (0, __hordeExtractPorts_____.addWorldMessage)('user', submittedInput, {
                    location: sess.playerLocation, deferPersist: true
                }, sess, world);
                (0, __hordeExtractPorts_____.addWorldMessage)('system', `The door at ${door.targetName} was ${door.action === 'locked' ? 'locked' : 'opened'}. The DM narration did not complete; continue from here or try again.`, {
                    location: sess.playerLocation, deferPersist: true
                }, sess, world);
                const input = document.getElementById('world-user-input');
                if (input) input.value = '';
            }
        }
        let waitPreserved = false;
        if (world && sess && !isReroll && !committedMovement && !committedDoor && !committedOutfit
            && command !== 'init' && command !== 'look' && command !== 'continue') {
            const explicitWait = (0, __hordeExtractPorts_____.parseExplicitWorldWaitMinutes)(submittedInput, currentTotalMinutes);
            if (explicitWait) {
                const step = Math.max(0, Number(world.hudConfig?.timeStep ?? 5) || 0);
                const elapsed = explicitWait;
                let waitCommit = null;
                try { waitCommit = (0, __hordeExtractPorts_____.commitEngineWorldWait)(world, sess, elapsed); }
                catch (waitError) { console.warn('World wait fallback could not be committed:', waitError); }
                if (waitCommit) {
                    waitPreserved = true;
                    pendingWorldActionFeedback = waitCommit.actionResult;
                    const notice = (0, __hordeExtractPorts_____.worldUnverifiedWaitNotice)(world, sess, elapsed, true);
                    sess.turnCount = Math.max(1, parseInt(sess.turnCount) || 1) + 1;
                    sess.bonusTimeMinutes = (sess.bonusTimeMinutes || 0) - step;
                    (0, __hordeExtractPorts_____.getWorldTimeData)(world, sess);
                    sess.lastTurnStateSource = 'frozen_no_receipt';
                    (0, __hordeExtractPorts_____.addWorldMessage)('user', submittedInput, {
                        location: sess.playerLocation, deferPersist: true
                    }, sess, world);
                    (0, __hordeExtractPorts_____.addWorldMessage)('system', notice, {
                        location: sess.playerLocation, deferPersist: true
                    }, sess, world);
                    const input = document.getElementById('world-user-input');
                    if (input) input.value = '';
                }
            }
        }
        if (sess && committedOutfit && !isReroll) {
            sess.outfit = committedOutfit.to;
            // If movement already preserved the submitted action, its outfit
            // component belongs to that same action. Otherwise preserve a
            // clothing-only action on its own instead of returning it to the box.
            if (!movementPreserved && !doorPreserved) {
                (0, __hordeExtractPorts_____.addWorldMessage)('user', submittedInput, {
                    location: sess.playerLocation,
                    deferPersist: true
                }, sess, world);
                (0, __hordeExtractPorts_____.addWorldMessage)('system', `Outfit updated to ${committedOutfit.to}. The DM narration did not complete; continue from here or try again.`, {
                    location: sess.playerLocation,
                    deferPersist: true
                }, sess, world);
                const input = document.getElementById('world-user-input');
                if (input) input.value = '';
            }
        }
        if (!movementPreserved && !doorPreserved && !waitPreserved && !committedOutfit && !command && submittedInput) {
            const input = document.getElementById('world-user-input');
            if (input) input.value = submittedInput;
        }
        if (sess && turnCallDetails.length) {
            const reason = err.name === 'AbortError'
                ? (turnDeadlineReached ? 'Five-minute turn limit' : generationTimedOut ? 'Timed-out turn' : 'Stopped turn')
                : 'Failed turn';
            sess.worldCallDiagnostics = Array.isArray(sess.worldCallDiagnostics) ? sess.worldCallDiagnostics : [];
            sess.worldCallDiagnostics.push({
                at: new Date().toISOString(), reason,
                attemptId: turnBindingNonce,
                retryOfAttemptId: previousFailedAttemptId(),
                sessionId: sess.id,
                worldTurn: (Number(turnSnapshot?.session?.turnCount) || 0) + 1,
                input: submittedInput || userInput || '',
                durationMs: Math.max(0, Date.now() - worldTurnStartedAt),
                metrics: turnCallAudit?.metrics ? { ...turnCallAudit.metrics } : null,
                correctionReasons: turnCallAudit?.correctionReasons || [],
                calls: turnCallDetails.slice(0, 20)
            });
            if (sess.worldCallDiagnostics.length > 25) sess.worldCallDiagnostics.splice(0, sess.worldCallDiagnostics.length - 25);
        }
        try { if (sess) await persistResolvedTurn(); } catch (saveErr) { console.error('Rollback persistence failed:', saveErr); }
        if (world && sess && !debugTurnRecorded) {
            (0, __hordeExtractPorts_____.recordWorldDebugTurn)(world, sess, {
                input: submittedInput || userInput, provider: turnProvider,
                model: String(turnCallDetails[0]?.model || ''),
                turnId: turnBindingNonce,
                commitStatus: movementPreserved || doorPreserved || waitPreserved || committedOutfit
                    ? 'partial' : 'failed',
                start: { version: turnSnapshot?.session?.worldStateVersion,
                    location: turnSnapshot?.session?.playerLocation },
                end: { version: sess.worldStateVersion, location: sess.playerLocation },
                proposal: debugLastProposal, receipt: null,
                error: err?.message || String(err), calls: turnCallDetails,
                metrics: turnCallAudit?.metrics,
                durationMs: Date.now() - worldTurnStartedAt
            });
            debugTurnRecorded = true;
        }

        // A user stop is informational. Distinguish local and hosted idle
        // settings so the recovery advice is actionable.
        if (err.name === 'AbortError') {
            console.log('World turn aborted');
            (0, __hordeExtractPorts_____.renderWorldPlayState)();
            const savedAction = movementPreserved ? 'Movement saved. ' : doorPreserved ? 'Door change saved. '
                : waitPreserved ? 'Wait saved. ' : committedOutfit ? 'Outfit saved. ' : '';
            if (turnDeadlineReached) {
                __hordeExtractPorts_____.showWorldTurnError(
                    savedAction + 'The World turn reached its time limit. Continue from the current scene or retry the reply.',
                    turnBindingNonce);
            } else if (generationTimedOut) {
                const seconds = Math.max(1, Math.round(activeIdleTimeoutMs / 1000));
                const guidance = worldTurnUsesLocalProvider
                        ? `Generation received no data for ${seconds}s and was stopped. Increase or disable the local timeout in Settings → AI & Models.`
                        : `Hosted model sent no data for ${seconds}s and was stopped. Check the provider status or retry.`;
                __hordeExtractPorts_____.showWorldTurnError(savedAction + guidance, turnBindingNonce);
            } else {
                (0, __hordeExtractPorts_____.showToast)(movementPreserved ? 'Movement saved; DM generation stopped.'
                    : doorPreserved ? 'Door opening saved; DM generation stopped.'
                    : waitPreserved ? 'Wait saved; DM generation stopped.' : 'Generation stopped.', 'info');
            }
            return;
        }

        console.error("Horde Engine: Fatal Error", err);
        const friendlyError = (0, __hordeExtractPorts_____.humanizeApiError)(err) || "Unknown error";

        if (command === "init") {
            const fallbackIntro = `[ENGINE FALLBACK]\n\nYou arrive at ${locName}. ${locDesc}\n\n(Note: The AI failed to respond: ${friendlyError})`;
            if (sess) {
                const fallbackCommit = (0, __hordeExtractPorts_____.commitEngineWorldNoOp)(world, sess, 'engine_intro', 'Engine error fallback introduction.');
                const fallbackSnapshot = (0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess);
                const fallbackMsg = (0, __hordeExtractPorts_____.addWorldMessage)('dm', fallbackIntro, {
                    debugTurnId: fallbackCommit.audit?.receipt_id || null,
                    debugAttemptId: turnBindingNonce,
                    location: sess.playerLocation, turnSnapshot: fallbackSnapshot,
                    turnDurationMs: Math.max(0, Date.now() - worldTurnStartedAt),
                    stateSource: 'engine_intro',
                    worldAudit: {
                        turn: fallbackCommit.audit.turn,
                        accepted: fallbackCommit.audit.accepted,
                        informational: fallbackCommit.audit.informational,
                        rejected: fallbackCommit.audit.rejected.length,
                        version: fallbackCommit.audit.world_state_version,
                        castChecksum: fallbackCommit.audit.cast_checksum_match
                    },
                    deferPersist: true
                }, sess, world);
                fallbackMsg.versionSnapshots = [(0, __hordeExtractPorts_____.captureWorldTurnState)(world, sess)];
                delete fallbackMsg.postSnapshot;
                await persistResolvedTurn();
                (0, __hordeExtractPorts_____.renderWorldPlayState)();
            }
        } else {
            const message = (movementPreserved ? 'Movement saved. ' : doorPreserved ? 'Door opening saved. '
                : waitPreserved ? 'Wait saved. ' : '') + 'Horde Engine Error: ' + friendlyError;
            (0, __hordeExtractPorts_____.renderWorldPlayState)();
            __hordeExtractPorts_____.showWorldTurnError(message, turnBindingNonce);
            __hordeExtractPorts_____.showToast(message, 'error');
        }
    } finally {
        if ((0, __hordeExtractPorts_____.worldDebugActiveTrace)?.attemptId === turnBindingNonce) __hordeExtractPorts_____.worldDebugActiveTrace = null;
        if (timeoutId) clearTimeout(timeoutId);
        clearTimeout(turnDeadlineId);
        clearPendingTurn();
        __hordeExtractPorts_____.worldTurnPersistenceFence = null;
        __hordeExtractPorts_____.worldTurnInProgress = false;
        __hordeExtractPorts_____.worldGenController = null;
        const btn = document.getElementById('world-send-btn');
        if (btn) {
            const ended = world && sess && (0, __hordeExtractPorts_____.normalizePlayerRulesState)(world, sess)?.status === 'dead';
            btn.disabled = !!ended;
            btn.classList.remove('stop');
            btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
            btn.setAttribute('aria-label', 'Send message');
        }
    }
}
return { executeWorldTurn, narrateRoomAction };
}
__hordeExtractRoot_____.HordeWorldTurnController = { create };
})(globalThis);
