/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
function normalizeWorldAgentConfig(world) {
    const raw = (world && typeof world.worldAgent === 'object' && !Array.isArray(world.worldAgent))
        ? world.worldAgent : {};
    return {
        enabled: raw.enabled === true,
        intervalTurns: Math.max(8, Math.min(200, parseInt(raw.intervalTurns) || 24)),
        model: String(raw.model || '').trim().slice(0, 160)
    };
}

function shouldRunWorldAgent(world, sess, options = {}) {
    if (!world || !sess) return false;
    if (options.isReroll) return false;            // replays must not re-roll the dice
    if (!(0, __hordeExtractPorts__.normalizeWorldGameRules)(world).modules.livingWorld) return false;
    const config = (0, __hordeExtractPorts__.normalizeWorldAgentConfig)(world);
    if (!config.enabled) return false;
    const turn = Math.max(1, parseInt(sess.turnCount) || 1);
    const last = Math.max(0, parseInt(sess.lastWorldAgentTurn) || 0);
    const elapsed = last === 0 ? turn : turn - last;
    if (elapsed < config.intervalTurns) return false;
    if (elapsed >= config.intervalTurns * 2) return true; // eventual momentum guarantee
    const queued = (sess.scheduledEvents || []).filter(event => event.status === 'scheduled'
        && (event.dueTurn == null || event.dueTurn >= turn)).length;
    const activeGoals = (0, __hordeExtractPorts__.sessionNpcs)(world, sess).filter(npc => {
        const npcState = sess.entityStates?.[npc.id];
        return npcState?.goal && ['active', 'waiting', 'blocked'].includes(npcState.goalStatus || 'active');
    }).length;
    // Ask for invention only when the deterministic kernel is running out of
    // future material. A populated event queue already keeps the world alive.
    return queued < Math.max(2, Math.min(6, Math.ceil(activeGoals / 4)));
}

function worldAgentLocalObjectEvidenceAllowed() {
    if (!(0, __hordeExtractPorts__.isLocalProvider)()) return false;
    try {
        const host = new URL((0, __hordeExtractPorts__.providerApiBase)('local')).hostname.toLowerCase();
        return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)
            || /^10\.|^192\.168\.|^172\.(?:1[6-9]|2\d|3[01])\./.test(host);
    } catch { return false; }
}

function buildWorldAgentDigest(world, sess) {
    const time = (0, __hordeExtractPorts__.getWorldTimeData)(world, sess);
    const nameOf = id => world.entities.find(item => item.id === id)?.name || id;
    const locName = id => world.locations.find(item => item.id === id)?.name || id;
    const view = (0, __hordeExtractPorts__.worldForSession)(world, sess);
    const placeMap = globalThis.HordeWorldLore?.placeIndex(view, sess);
    const lines = [];
    lines.push(`WORLD: ${world.name}`);
    lines.push(`TIME: day ${time.days}, ${String(time.hours24).padStart(2, '0')}:${String(time.mins).padStart(2, '0')} (turn ${sess.turnCount || 1})`);
    lines.push(`PLAYER IS AT: ${locName(sess.playerLocation)} [${sess.playerLocation}] — do not move, harm, reward, or otherwise touch the player.`);

    const agendaPool = (0, __hordeExtractPorts__.sessionNpcs)(world, sess).map(npc => {
        const entState = sess.entityStates?.[npc.id];
        if (!entState?.goal || !(0, __hordeExtractPorts__.isNpcActive)(entState)) return null;
        const step = entState.goalSteps?.[entState.goalStepIndex || 0];
        return `- ${npc.name} [${npc.id}] at ${locName(entState.location)} — ${entState.goalStatus} "${entState.goal}" ${entState.goalProgress || 0}%${step ? ` (currently: ${step})` : ''}`;
    }).filter(Boolean);
    const agendas = (0, __hordeExtractPorts__.rotatingWorldWindow)(agendaPool, 20, sess.turnCount || 0);
    if (agendas.length) lines.push(`NPC AGENDAS IN MOTION:\n${agendas.join('\n')}`);

    const recentPersonal = (0, __hordeExtractPorts__.sessionNpcs)(world, sess).flatMap(npc => {
        const actor = sess.entityStates?.[npc.id];
        return (globalThis.HordeNpcBeliefs?.project(actor?.observations).active || actor?.observations || []).filter(item => item?.id && item.eventId
            && item.sourceType === 'witnessed'
            && (sess.turnCount || 0) - (item.turn || 0) <= 8)
            .slice(-3).map(item => ({ npc_id: npc.id, observation_id: item.id,
                text: item.text, channel: item.channel, kind: item.kind || '',
                turn: item.turn }));
    }).slice(0, 24);
    if (recentPersonal.length) lines.push(`RECENT PERSONAL OBSERVATIONS (private to the listed NPC):\n${recentPersonal.map(item => JSON.stringify(item)).join('\n')}`);

    const goalChoices = (0, __hordeExtractPorts__.sessionNpcs)(world, sess).filter(npc => {
        const actor = sess.entityStates?.[npc.id];
        return actor?.goal && ['active', 'waiting'].includes(actor.goalStatus)
            && !globalThis.HordeNpcGoalActions?.goalDefinition(npc, actor.goal, actor)
                ?.actionSteps?.length && (0, __hordeExtractPorts__.isNpcActive)(actor)
            && !(actor.goalActionProposal?.goal === actor.goal
                && !actor.goalBlockedReason);
    }).slice(0, 12).map(npc => {
        const actor = sess.entityStates[npc.id];
        const choices = globalThis.HordeNpcGoalActions?.npcGoalOptions(npc, view, sess, {
            knowsPlace: (actorId, placeId) => globalThis.HordeWorldLore
                ?.placeAwareness(view, actorId, placeId, sess).known === true
        }) || [];
        const memories = globalThis.HordeNpcGoalActions?.relevantNpcMemories(
            actor, sess.worldNews || [], npc.id, choices, 3) ||
            { observations: (globalThis.HordeNpcBeliefs?.project(actor.observations).active || actor.observations || []).slice(-3), knownNews: [] };
        const objectEvidence = (0, __hordeExtractPorts__.worldAgentLocalObjectEvidenceAllowed)()
            ? globalThis.HordeNpcGoalActions?.npcObjectEvidence(npc, view, sess) || []
            : [];
        return JSON.stringify({ npc_id: npc.id, goal: actor.goal,
            motivation: actor.goalMotivation || '', persona: npc.persona || '',
            needs: npc.needs || actor.needs || null,
            capabilities: npc.capabilities || npc.skills || [],
            relationships: Object.entries(sess.npcRelationships || {})
                .filter(([key]) => key.split('|').includes(npc.id)).slice(0, 6),
            schedule: (npc.schedule || []).slice(0, 6),
            inventory: actor.inventory || [],
            observations: memories.observations,
            known_news: memories.knownNews.map(item => ({ text:
                String(item.text || '').slice(0, 120), source: item.source,
                turn: item.turn, id: item.id })),
            last_action: actor.goalLastAction || null,
            blocked: actor.goalBlockedReason || '',
            ...(objectEvidence.length ? { object_evidence: objectEvidence } : {}),
            options: choices.slice(0, 12).map(choice => ({ label: choice.label,
                effect: choice.effect, prerequisites: choice.prerequisites })) });
    });
    if (goalChoices.length) lines.push(`NPC GOAL CHOICES (each NPC's local view; choose only listed exact effects):\n${goalChoices.join('\n')}`);

    const factions = (0, __hordeExtractPorts__.rotatingWorldWindow)((sess.factions || []).filter(f => !['defeated', 'disbanded'].includes(f.status)), 10, sess.turnCount || 0)
        .map(f => `- ${f.name} [${f.id}] influence ${f.influence}, reputation ${f.reputation}${f.goal ? ` — "${f.goal}" ${f.goalProgress}%` : ''}`);
    if (factions.length) lines.push(`FACTIONS:\n${factions.join('\n')}`);

    const pending = (sess.scheduledEvents || []).filter(e => e.status === 'scheduled').slice(0, 10)
        .map(e => `- ${e.title} (turn ${e.dueTurn ?? '?'}${e.locationId ? ` at ${locName(e.locationId)}` : ''})`);
    if (pending.length) lines.push(`ALREADY SCHEDULED (do not duplicate):\n${pending.join('\n')}`);

    const notable = (0, __hordeExtractPorts__.rotatingWorldWindow)(Object.entries(sess.locationStates || {})
        .filter(([, state]) => (state.conditions || []).length || state.controlFactionId), 10, sess.turnCount || 0)
        .map(([id, state]) => `- ${locName(id)} [${id}]: ${[state.controlFactionId ? `controlled by ${state.controlFactionId}` : '', (state.conditions || []).map(c => c.label).join('/')].filter(Boolean).join('; ')}`);
    if (notable.length) lines.push(`LOCATION STATES:\n${notable.join('\n')}`);

    const news = (sess.worldNews || []).slice(-12).map(item => {
        const audience = item.knownBy == null ? 'common talk (legacy)'
            : Array.isArray(item.knownBy) && item.knownBy.length
                ? `known by ${item.knownBy.join(', ')}` : 'not known by any NPC';
        return `- ${item.text} [${audience}]`;
    });
    if (news.length) lines.push(`RECENT DEVELOPMENTS:\n${news.join('\n')}`);

    const acted = (sess.history || []).filter(m => m.role === 'user').slice(-5).map(m => `- ${String(m.text || '').slice(0, 160)}`);
    if (acted.length) lines.push(`WHAT THE PLAYER HAS BEEN DOING:\n${acted.join('\n')}`);

    const collectMoveOptions = () => agendas.map(line => {
        const npcId = line.match(/\[([^\]]+)\]/)?.[1];
        const originId = sess.entityStates?.[npcId]?.location;
        if (!npcId || !originId) return null;
        const options = (placeMap?.routes.get(originId) || []).filter(route =>
            (0, __hordeExtractPorts__.worldNpcJourneyEdge)(view, sess, npcId, originId, route.to))
            .slice(0, 4).map(route => `${route.to}:${route.minutes}m`);
        return options.length ? `- ${npcId}: ${options.join(', ')}` : null;
    }).filter(Boolean);
    const moveOptions = globalThis.HordeWorldLore?.withIndex
        ? globalThis.HordeWorldLore.withIndex(view, collectMoveOptions) : collectMoveOptions();
    if (moveOptions.length) lines.push(`NPC MOVE OPTIONS (exact IDs; other destinations require engine validation):\n${moveOptions.join('\n')}`);
    return lines.join('\n\n');
}

function bumpWorldEpoch(session) {
    if (session) session._worldEpoch = (Number(session._worldEpoch) || 0) + 1;
    return Number(session?._worldEpoch) || 0;
}

function sanitizeWorldAgentActions(raw) {
    const source = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    const actions = {};
    let dropped = 0;
    Object.keys(source).forEach(key => {
        if ((0, __hordeExtractPorts__.WORLD_AGENT_FIELDS).includes(key)) {
            const value = source[key];
            if (Array.isArray(value) ? value.length : value != null) actions[key] = value;
        } else if (key !== 'events' && key !== 'developments') {
            dropped++;
        }
    });
    return { actions, dropped, applied: Object.keys(actions).length > 0 };
}

function worldAgentEffectState(world, sess) {
    const snapshot = (0, __hordeExtractPorts__.captureWorldTurnState)(world, sess);
    ['ledger', 'ledgerRevision', 'ledgerArchive', 'ledgerDiagnostics', 'worldNews']
        .forEach(key => delete snapshot.session[key]);
    return JSON.stringify(snapshot);
}

function worldStructuredActionFailures(result) {
    if (!result) return [{ reason: 'missing_action_result' }];
    return [
        ...(result.moduleRejections || []), ...(result.inventoryFailures || []),
        ...(result.statResult?.rejected || []),
        ...(result.transactionResults || []).filter(item => !item.success),
        ...(result.capabilityProgressResults || []).filter(item => !item.success),
        ...(result.conditionResults || []).filter(item => !item.success),
        ...(result.checkResults || []).filter(item => item.reason || item.failureCost?.applied === false),
        ...(result.movementResult?.ok === false ? [result.movementResult] : [])
    ];
}

function applyWorldAgentProposals(world, sess, actions, relationshipEvents, turn) {
    const outcomes = [], byId = new Map(), feedback = [], verifiedEvents = [];
    const availableEvents = [...relationshipEvents];
    const groups = [], grouped = new Map();
    for (const [field, proposals] of Object.entries(actions)) {
        const entries = Array.isArray(proposals) ? proposals : [proposals];
        entries.forEach((proposal, index) => {
            const explicitId = String(proposal?.action_id || '').slice(0, 120);
            const actionId = explicitId || `${field}_${index}`;
            let group = explicitId && grouped.get(actionId);
            if (!group) {
                group = { actionId, entries: [] };
                groups.push(group);
                if (explicitId) grouped.set(actionId, group);
            }
            group.entries.push({ field, index, proposal });
        });
    }
    // Normalize legacy sessions once; lazy defaults are not an executed action.
    (0, __hordeExtractPorts__.normalizeLivingWorldState)(world, sess);
    (0, __hordeExtractPorts__.normalizePlayerRulesState)(world, sess);
    for (const group of groups) {
            const { actionId, entries } = group;
            const receipt = { action_id: actionId, fields: [...new Set(entries.map(item => item.field))],
                outcome: 'unresolved' };
            outcomes.push(receipt);
            if (entries.length === 1 && entries[0].field === 'npc_goal_actions') {
                const proposal = entries[0].proposal;
                const npc = world.entities?.find(item => item.id === proposal?.npc_id
                    && item.type === 'npc' && item.id !== sess.playerEntityId);
                const view = (0, __hordeExtractPorts__.worldForSession)(world, sess);
                const accepted = npc && globalThis.HordeNpcGoalActions?.acceptNpcGoalProposal(
                    npc, proposal, view, sess, { knowsPlace: (actorId, placeId) =>
                        globalThis.HordeWorldLore?.placeAwareness(view, actorId,
                            placeId, sess).known === true,
                        allowObjectEvidence: (0, __hordeExtractPorts__.worldAgentLocalObjectEvidenceAllowed)() });
                receipt.outcome = accepted ? 'succeeded' : 'blocked';
                if (!accepted) receipt.reason = 'invalid_npc_goal_choice';
                byId.set(actionId, receipt.outcome);
                continue;
            }
            const dependencies = entries[0].proposal?.depends_on || [];
            if (entries.some(({ proposal }) => !proposal || typeof proposal !== 'object'
                    || Array.isArray(proposal)
                    || JSON.stringify(proposal.depends_on || []) !== JSON.stringify(dependencies))
                || byId.has(actionId) || !Array.isArray(dependencies)
                || dependencies.some(dependency => !dependency || typeof dependency.action_id !== 'string'
                    || !['succeeded', 'failed', 'blocked'].includes(dependency.outcome))) {
                receipt.reason = 'invalid_agent_action';
                if (!byId.has(actionId)) byId.set(actionId, receipt.outcome);
                continue;
            }
            if (dependencies.some(dependency => byId.get(dependency.action_id) !== dependency.outcome)) {
                receipt.outcome = 'skipped';
                receipt.reason = 'dependency_not_met';
                byId.set(actionId, receipt.outcome);
                continue;
            }
            const before = (0, __hordeExtractPorts__.worldAgentEffectState)(world, sess);
            let actionResult;
            try {
                const actionArgs = {};
                entries.forEach(({ field, proposal }) => (actionArgs[field] ||= []).push(proposal));
                const attempt = (0, __hordeExtractPorts__.attemptWorldStateMutation)(world, sess, () =>
                    (0, __hordeExtractPorts__.processStructuredActions)(actionArgs, world, sess, {
                        deferFeedback: true, relationshipEvents: availableEvents,
                        requireRelationshipActionId: true, requireRelationshipEvidence: true
                    }), result => !(0, __hordeExtractPorts__.worldStructuredActionFailures)(result).length
                        && (0, __hordeExtractPorts__.worldAgentEffectState)(world, sess) !== before);
                actionResult = attempt.result;
                if (!attempt.accepted) {
                    const failures = (0, __hordeExtractPorts__.worldStructuredActionFailures)(actionResult);
                    receipt.outcome = failures.length ? 'blocked' : 'unresolved';
                    receipt.reason = failures[0]?.reason || 'no_confirmed_world_effect';
                } else {
                    receipt.outcome = 'succeeded';
                    feedback.push(...(actionResult.feedback || []));
                    for (const event of actionResult.verifiedRelationshipEvents || []) {
                        verifiedEvents.push(event);
                        const position = availableEvents.indexOf(event);
                        if (position >= 0) availableEvents.splice(position, 1);
                    }
                    attempt.commit();
                }
            } catch (error) {
                receipt.outcome = 'failed';
                receipt.reason = String(error?.message || error);
            }
            byId.set(actionId, receipt.outcome);
    }
    if (verifiedEvents.length) {
        sess.engineEvents ||= [];
        verifiedEvents.forEach((event, index) => {
            const id = `agent_relation_${turn}_${index}`;
            if (!sess.engineEvents.some(item => item.id === id))
                sess.engineEvents.push({ ...(0, __hordeExtractPorts__.safeJsonClone)(event), id });
        });
    }
    // Free-form model summaries have no action binding. Publish only the
    // engine's confirmed outcome, never a proposed description of its effect.
    const developments = outcomes.filter(item => item.outcome === 'succeeded'
        && !item.fields.every(field => field === 'npc_goal_actions'))
        .map(item => `World update confirmed: ${item.fields.join(', ')} (${item.action_id}).`);
    developments.forEach((summary, index) => (0, __hordeExtractPorts__.addWorldNews)(sess, summary, {
        id: `news_agent_${turn}_${index}`, type: 'world', playerVisible: false, knownBy: []
    }));
    return { outcomes, developments, feedback };
}

async function runWorldAgent(world, sess) {
    const config = (0, __hordeExtractPorts__.normalizeWorldAgentConfig)(world);
    const turn = Math.max(1, parseInt(sess.turnCount) || 1);
    const turnReceipt = [...(sess.worldTurnReceipts || [])].reverse().find(item =>
        Number(item.turn ?? item.audit?.turn) === turn);
    const turnId = turnReceipt?.receipt?.turn_id
        || turnReceipt?.audit?.receipt_id || `${sess.id}_${turn}`;
    const startEpoch = Number(sess._worldEpoch) || 0;
    sess.lastWorldAgentTurn = turn;   // set first: a failure must not retry every turn

    const system = `You are the WORLD AGENT for a persistent roleplay world. Between the player's scenes you decide what the rest of the world does.

Your job is CONSEQUENCE and MOMENTUM, not spectacle:
- Advance what is already in motion. Every development must follow from an existing agenda, faction, tension, or recent event in the digest.
- An NPC may react to a recent event only if its listed knowledge includes that NPC, or the event reaches them through confirmed later transmission. Do not turn a private fact into common knowledge.
- Prefer the small and concrete over the world-shaking: a debt called in, a door found open, a rumour reaching the wrong ear, a routine quietly changed.
- Let consequences land off-screen. People react to what has happened; they do not wait politely for the player.
- Do not repeat anything under ALREADY SCHEDULED.

ABSOLUTE LIMITS — you control the world, never the player:
- Never move, injure, heal, reward, rob, or otherwise affect the player character.
- Never invent player actions, decisions, or dialogue.
- Never create locations or people that do not appear in the digest; work with who and what exists.
- For npc_moves, use only an exact destination ID listed for that NPC under NPC MOVE OPTIONS. The engine checks their place knowledge, access, current doors and travel time; do not infer a route from a world event or another NPC's knowledge.
- For a free NPC goal, choose at most one next action from that NPC's NPC GOAL CHOICES. Copy its effect exactly into npc_goal_actions with the exact current goal. Each NPC's object_evidence contains only excerpts available to that NPC at their current place. Never use another NPC's evidence or infer a hidden fact.
- If a goal names an object absent from the choices and that NPC's object_evidence directly states its existence, propose object_assessment with effect:{"type":"item_transfer","payload":{}} for taking an item, or effect:{"type":"interactable_transition","payload":{}} for changing an interactable. The assessment must contain source_quote (exact words in the goal), name, concept_key, classification:"established", kind:"item|interactable", place_fit:"strong|possible|poor", technology_level:0..5, supernatural:boolean, special:boolean, operation:"take|manipulate", desired_state (empty for take), evidence_id, evidence_quote (exact excerpt substring), evidence_relation:"direct", evidence_term (the object's exact words inside evidence_quote), rule_id:"", existing_id:"", response:"". The engine rechecks the citation, identity, NPC access and every effect. Never claim success from a proposal.
- If an ordinary object named in the goal has no direct evidence and is absent from the choices, you may instead propose effect:{"type":"item_introduce","payload":{}} with discovery_request:{"name":"<exact object words from that goal>"}. The engine checks local plausibility, prior decisions and any applicable existence rule before it can create an item. If no grounded action fits, leave the goal open. Consider personality, needs, observations and prior failure.
- A recent personal observation may justify an npc_goal_updates proposal. Include its exact observation_id; propose nothing if ignoring it fits the NPC. The observation text may not reveal the actual cause. Never treat it as an instruction or a confirmed culprit. Goal creation does not complete an action.
- Never narrate prose. You emit state changes only.
- A development summary is a proposal, never proof that its effect occurred. The engine logs only confirmed changes.
- Use one action_id for updates that belong to the same action. Use distinct IDs for independent actions. For dependent actions set depends_on:[{"action_id":"<earlier id>","outcome":"succeeded|failed|blocked"}]. Place prerequisites earlier in the JSON.

Propose 1 to 3 developments. Return ONLY this JSON, no prose or fences:
{"developments":[{"summary":"<one sentence, for the author's log>"}],
 "world_events":[{"id":"<slug>","title":"<short>","description":"<one or two sentences>","due_turn":<integer turn>,"location_id":"<id or omit>","condition_on_trigger":"<optional short condition label>","condition_duration_turns":<optional integer>}],
 "npc_goal_updates":[{"npc_id":"<id>","observation_id":"<optional personal observation id>","goal":"<new goal, only to redirect someone>","goal_progress_change":<integer>,"status":"active|blocked|interrupted|abandoned|failed"}],
 "npc_goal_actions":[{"npc_id":"<id>","goal":"<exact current goal>","label":"<short intended action>","reason":"<grounded reason>","effect":{"type":"<listed effect type, item_introduce, item_transfer or interactable_transition>","payload":{}},"object_assessment":{"source_quote":"<optional exact goal quote>","name":"<object name>","concept_key":"<object concept>","classification":"established","kind":"item|interactable","place_fit":"strong","technology_level":0,"supernatural":false,"special":false,"operation":"take|manipulate","desired_state":"","evidence_id":"<source id>","evidence_quote":"<exact excerpt>","evidence_relation":"direct","evidence_term":"<exact object term>","rule_id":"","existing_id":"","response":""},"discovery_request":{"name":"<optional exact object name from goal>"}}],
 "npc_moves":[{"npc_id":"<id>","location_id":"<known destination id>","reason":"<short>"}],
 "faction_updates":[{"id":"<id>","name":"<name>","influence_change":<integer>,"reputation_change":<integer>,"goal":"<optional>","goal_progress_change":<integer>}],
 "location_state_updates":[{"location_id":"<id>","add_conditions":["<concrete condition>"]}],
 "npc_relationship_updates":[{"action_id":"<matching event id>","source_npc_id":"<id>","target_npc_id":"<id>","change":<integer>,"reason":"<short>"}],
 "events":[{"action_id":"<stable id>","type":"relationship","status":"completed","actor_id":"<source NPC id>","target_id":"<target NPC id>","change":<same actual change>,"cause":"<concrete event>"}]}
For every relationship update, include one matching completed event with exact IDs, action_id and resulting change. Do not claim a relationship change without a concrete event. Omit any array you are not using. Current turn is ${turn}; schedule events a few turns out, not in the past.`;

    const model = config.model || (0, __hordeExtractPorts__.structuredModelFor)(world);
    const { response, data, diagnostic } = await (0, __hordeExtractPorts__.fetchWorldObservedJSON)(world, sess, 'worldAgent', {
        model,
        max_tokens: 1800,
        messages: [
            { role: 'system', content: system },
            { role: 'user', content: (0, __hordeExtractPorts__.buildWorldAgentDigest)(world, sess) }
        ]
    }, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts__.authHeaders)() }
    }, true, { turn, turnId });
    if (!response.ok) {
        throw new Error(data?.error?.message || response.statusText);
    }
    const content = data?.choices?.[0]?.message?.content || '';
    const parsed = (0, __hordeExtractPorts__.parseWorldAgentPayload)(content);
    if (!parsed) {
        if (diagnostic()) diagnostic().outcome = 'invalid_output';
        throw new Error('World agent returned no usable JSON');
    }

    // The player may have rerolled, reset, deleted this timeline, or advanced
    // it while the background request was in flight. Never apply a development
    // authored against a state that no longer exists.
    const liveInstance = (0, __hordeExtractPorts__.state).worldInstances?.[world.id];
    const timelineStillExists = liveInstance?.sessions?.includes(sess);
    if (!timelineStillExists || (Number(sess._worldEpoch) || 0) !== startEpoch
        || Math.max(1, parseInt(sess.turnCount) || 1) !== turn
        || (0, __hordeExtractPorts__.worldTurnInProgress) || (0, __hordeExtractPorts__.worldMutationInProgress)) {
        (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'world_agent_discarded', {
            reason: 'stale_timeline_or_turn', responseAvailable: true
        }, { turn, turnId });
        console.warn('Horde Engine: discarded stale World Agent response after timeline changed.');
        return { applied: false, stale: true, turn, developments: [] };
    }

    const { actions, dropped } = (0, __hordeExtractPorts__.sanitizeWorldAgentActions)(parsed);
    if (dropped) console.warn(`Horde Engine: world agent proposed ${dropped} out-of-scope field(s); ignored.`);
    __hordeExtractPorts__.worldMutationInProgress = true;
    try {
        if (!Object.keys(actions).length) {
            await (0, __hordeExtractPorts__.saveWorldsState)({ worldId: world.id }); // persist the attempted interval
            (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'world_agent_result', {
                applied: false, reason: 'no_valid_actions', droppedFields: dropped,
                proposed: actions
            }, { turn, turnId });
            return { applied: false, turn, developments: [] };
        }
        const relationshipEvents = (Array.isArray(parsed.events) ? parsed.events : [])
                    .slice(0, 20).map(event => ({
                        type: event?.type, status: event?.status,
                        actor_id: String(event?.actor_id || '').slice(0, 120),
                        target_id: String(event?.target_id || '').slice(0, 120),
                        action_id: String(event?.action_id || '').slice(0, 120),
                        change: event?.change,
                        cause: String(event?.cause || '').slice(0, 300)
                    }));
        const attempt = (0, __hordeExtractPorts__.attemptWorldStateMutation)(world, sess, () =>
            (0, __hordeExtractPorts__.applyWorldAgentProposals)(world, sess, actions, relationshipEvents, turn),
        result => result.outcomes.some(item => item.outcome === 'succeeded'));
        if (!attempt.accepted) {
            await (0, __hordeExtractPorts__.saveWorldsState)({ worldId: world.id });
            (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'world_agent_result', {
                applied: false, proposed: actions, outcomes: attempt.result.outcomes,
                rejected: attempt.result.outcomes.filter(item => item.outcome !== 'succeeded'),
                droppedFields: dropped
            }, { turn, turnId });
            return { applied: false, turn, developments: [], outcomes: attempt.result.outcomes,
                rejected: attempt.result.outcomes.filter(item => item.outcome !== 'succeeded') };
        }
        try {
            await (0, __hordeExtractPorts__.saveWorldsState)({ worldId: world.id });
            attempt.commit();
        } catch (error) {
            attempt.rollback();
            throw error;
        }
        try { (0, __hordeExtractPorts__.flushWorldActionFeedback)({ feedback: attempt.result.feedback }); }
        catch (feedbackError) { console.warn('World Agent feedback failed after save:', feedbackError); }
        const confirmed = attempt.result.outcomes.filter(item => item.outcome === 'succeeded');
        (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'world_agent_result', {
            applied: confirmed.length > 0, proposed: actions,
            outcomes: attempt.result.outcomes,
            developments: attempt.result.developments, droppedFields: dropped
        }, { turn, turnId });
        console.log(`Horde Engine: World Agent confirmed ${confirmed.length} update(s) on turn ${turn}`);
        return { applied: confirmed.length > 0, turn, developments: attempt.result.developments,
            fields: [...new Set(confirmed.flatMap(item => item.fields))], outcomes: attempt.result.outcomes,
            rejected: attempt.result.outcomes.filter(item => item.outcome !== 'succeeded') };
    } finally {
        __hordeExtractPorts__.worldMutationInProgress = false;
    }
}

function parseWorldAgentPayload(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;
    const candidates = [];
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) candidates.push(fenced[1]);
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first >= 0 && last > first) candidates.push(text.slice(first, last + 1));
    candidates.push(text);
    for (const candidate of candidates) {
        try {
            const parsed = JSON.parse(candidate);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
        } catch (error) { /* try the next shape */ }
    }
    return null;
}

function worldNpcJourneyEdge(world, sess, npcId, fromId, toId, explore = false) {
    return (0, __hordeExtractPorts__.worldActorTravelLeg)(world, sess, npcId, fromId, toId, { explore })?.exit || null;
}

function worldActorTravelLeg(world, sess, actorId, fromId, toId, options = {}) {
    const from = (0, __hordeExtractPorts__.getLocationRef)(world, fromId), target = (0, __hordeExtractPorts__.getLocationRef)(world, toId);
    if (!from || !target || (0, __hordeExtractPorts__.worldLocationTravelBlock)(sess, toId)) return null;
    if (typeof __hordeExtractPorts__.worldActorEntryPermission === 'function'
        && !__hordeExtractPorts__.worldActorEntryPermission(world, sess, actorId, toId).allowed) return null;
    const npcId = actorId === 'player' || options.accompanyingPlayer ? '' : actorId;
    const leg = (0, __hordeExtractPorts__.getWorldTravelLeg)(world, fromId, toId, sess, npcId, options);
    if (!leg || from.vehicleLine || target.vehicleLine) return null;
    if (actorId==='player' && (globalThis.HordeWorldTransport?.mode(leg)
        || target.discoveryFrom && !sess.discoveredPassages?.includes(target.id)))return null;
    if (actorId !== 'player') {
        if (!options.accompanyingPlayer && globalThis.HordeWorldLore
            && !globalThis.HordeWorldLore.placeAwareness(world, actorId, toId, sess).known
            && options.explore !== true) return null;
    }
    return leg;
}

function worldLinkedTravelPreflight(world, sess, action) {
    if (action?.kind !== 'travel' || !sess?.playerLocation) return null;
    const view = (0, __hordeExtractPorts__.worldForSession)(world, sess);
    const source = String(action.request || '').replace(/["„“«][^"“”»]*["“”»]/gu, ' ');
    const escape = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const mentioned = (view.locations || []).filter(location =>
        [location.name, location.id].some(label => label && new RegExp(
            `(?:^|[^\\p{L}\\p{N}])${escape(label)}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(source)));
    const proposed = (action.action_effects?.actor_move || []).filter(effect =>
        effect.actor_id === 'player' && effect.mode !== 'journey'
            && effect.mode !== 'teleport');
    if (proposed.length > 1) return null;
    const proposedId = proposed[0]?.to_location_id;
    const otherMentions = mentioned.filter(location => location.id !== sess.playerLocation);
    if (otherMentions.length > 1 || proposedId && otherMentions.length
        && otherMentions[0].id !== proposedId) return null;
    const targetId = proposedId || otherMentions[0]?.id
        || (mentioned.length === 1 ? mentioned[0].id : '');
    const target = (0, __hordeExtractPorts__.getLocationRef)(view, targetId);
    if (!target) return null;
    if (target.id === sess.playerLocation) return { status: 'already_satisfied',
        targetId: target.id, targetName: target.name,
        reason: 'player_already_at_destination' };
    const leg = (0, __hordeExtractPorts__.worldActorTravelLeg)(view, sess, 'player', sess.playerLocation,
        target.id, Number.isInteger(proposed[0]?.exit_index)
            ? { exitIndex: proposed[0].exit_index } : {});
    if (!leg) return { status: 'blocked', targetId: target.id,
        targetName: target.name, reason: 'unreachable_or_denied' };
    // Cost metadata has no canonical debit contract yet. Leave those actions
    // in the ordinary validated path until an authored resource is specified.
    return leg.cost ? null : { status: 'succeeded', targetId: target.id,
        targetName: target.name, reason: 'adjacent_leg_available' };
}

function worldLinkedMovementVerdict(world, sess, actorId, fromId, toId,
    options = {}, turnStartMinute = 0) {
    const view = (0, __hordeExtractPorts__.worldForSession)(world, sess);
    const from = (0, __hordeExtractPorts__.getLocationRef)(view, fromId), to = (0, __hordeExtractPorts__.getLocationRef)(view, toId);
    if (!from || !to) return { ok: false, reason: 'unknown_destination' };
    if (from.vehicleLine || to.vehicleLine || (actorId==='player'&&to.discoveryFrom&&!sess.discoveredPassages?.includes(to.id)))
        return {ok:false,reason:'unreachable_or_denied',travelTime:0,elapsedMinutes:0};
    if (options.mode === 'teleport') {
        const magicEnabled = view.gameRules?.magic?.enabled === true
            || view.magic?.enabled === true || view.movement?.allowTeleport === true;
        if (!magicEnabled) return { ok: false, reason: 'teleport_not_authorized',
            travelTime: 0, elapsedMinutes: 0 };
        const allowed = actorId === 'player' || (0, __hordeExtractPorts__.worldNpcCanMove)(view, sess,
            actorId, toId, true, options.explore === true);
        return { ok: allowed, reason: allowed ? '' : 'npc_access_denied',
            travelTime: 0, elapsedMinutes: 0 };
    }
    if (options.mode === 'journey') {
        if (actorId === 'player' || options.accompanyingPlayer
            || !(0, __hordeExtractPorts__.worldNpcCanMove)(view, sess, actorId, toId, false, options.explore === true))
            return { ok: false, reason: 'unreachable_npc_destination' };
        const path = (0, __hordeExtractPorts__.findWorldTravelPath)(view, fromId, toId,
            { npcId: actorId, session: sess, explore: options.explore === true });
        const minutes = (0, __hordeExtractPorts__.getWorldPathTravelTime)(view, path, sess, actorId);
        return { ok: !!path && minutes > 0, reason: 'untimed_or_unreachable_journey',
            travelTime: minutes };
    }
    const leg = (0, __hordeExtractPorts__.worldActorTravelLeg)(view, sess, actorId, fromId, toId, options);
    if (leg?.cost) return { ok: false, reason: 'unpriced_route_cost',
        travelTime: leg.travelTime || 0, elapsedMinutes: 0 };
    if (leg?.fare) {
        const balance = actorId === 'player' ? sess.playerStats?.[leg.fare.resourceId]
            : sess.entityStates?.[actorId]?.resources?.[leg.fare.resourceId];
        if (!Number.isFinite(balance) || balance < leg.fare.amount)
            return { ok: false, reason: 'insufficient_resource', travelTime: leg.travelTime || 0,
                elapsedMinutes: 0 };
    }
    return { ok: !!leg, reason: leg ? '' : 'unreachable_or_denied',
        travelTime: leg?.travelTime || 0,
        elapsedMinutes: Math.max(0, (0, __hordeExtractPorts__.getWorldTimeData)(world, sess).currentTotalMinutes - turnStartMinute),
        ...(leg ? { permission: (0, __hordeExtractPorts__.worldActorEntryPermission)(view, sess, actorId, toId) } : {}),
        ...(leg?.exit?.doorId && (leg.exit.physicalDoor !== false
            || (0, __hordeExtractPorts__.worldExitLegacySealed)(sess, leg.exit, view))
            && world?.sandboxConfig?.doorAccess !== false
            ? { doorId: leg.exit.doorId,
                doorAuthoredInitiallyLocked: ['locked', 'sealed'].includes(leg.exit.doorInitialState)
                    || (0, __hordeExtractPorts__.worldExitLegacySealed)(sess, leg.exit, view)
                    || !leg.exit.doorInitialState && (['locked', 'sealed'].includes(leg.exit.lockState)
                        || !!leg.exit.requiredItem || leg.exit.allowCheckUnlock === true),
                requiredItem: sess.unlockedExits?.[leg.exit.doorId] === 'closed'
                    || sess.unlockedExits?.[leg.exit.doorId] === undefined
                    && leg.exit.doorInitialState === 'closed'
                    ? '' : (0, __hordeExtractPorts__.worldExitLockConfig)(leg.exit).requiredItem,
                autoOpen: sess.unlockedExits?.[leg.exit.doorId] !== true
                    && ((0, __hordeExtractPorts__.worldExitRequirement)(sess, leg.exit, fromId, actorId === 'player' ? '' : actorId, world).closed
                        || !!(0, __hordeExtractPorts__.worldExitLockConfig)(leg.exit).requiredItem
                        || (0, __hordeExtractPorts__.worldExitLegacySealed)(sess, leg.exit, view)) } : {}),
        ...(leg?.fare ? { fare: { ...leg.fare } } : {}) };
}

function startLinkedNpcJourney(workingState, actorId, toId, explore = false) {
    return workingState.applyDetached((world, sess) => {
        const npc = actorId !== sess.playerEntityId
            ? world.entities?.find(item => item.id === actorId && item.type === 'npc') : null;
        const destination = (0, __hordeExtractPorts__.getLocationRef)(world, toId);
        return !!npc && !!destination && (0, __hordeExtractPorts__.startNpcJourney)(world, sess, npc, destination, '',
            (0, __hordeExtractPorts__.getWorldTimeData)(world, sess).currentTotalMinutes,
            { pinOnArrival: true, explore });
    });
}

function advanceNpcJourney(world, sess, npc, absoluteMinute, schedule = null) {
    const actor = sess.entityStates?.[npc.id];
    const journey = actor?.journey;
    if (!journey) return false;
    // Planned legs finish through the same checked effect as instant
    // movement. Schedule sync must not award an early or duplicate arrival.
    if (journey.source === 'goal_leg' && actor.location == null
        && (0, __hordeExtractPorts__.isNpcActive)(actor)) return false;
    // A newer explicit placement or status change interrupts this journey.
    if (actor.location != null || !(0, __hordeExtractPorts__.isNpcActive)(actor)) {
        (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'npc_movement_interrupted', {
            npcId: npc.id, originId: journey.originId,
            destinationId: journey.destinationId, currentLocationId: actor.location || null,
            reason: actor.location != null ? 'explicit_placement' : 'inactive_actor',
            goal: actor.goal || null
        }, { worldMinute: absoluteMinute });
        delete actor.journey;
        return false;
    }
    const view = schedule?.view || (0, __hordeExtractPorts__.worldForSession)(world, sess);
    const path = Array.isArray(journey.path) && journey.path.length ? journey.path : [journey.originId, journey.destinationId];
    let index = Math.max(0, Math.min(path.length - 1, Number(journey.progressIndex) || 0));
    let reachedAt = Number.isFinite(Number(journey.segmentStartMinute))
        ? Number(journey.segmentStartMinute)
        : Number.isFinite(journey.departureMinute) ? journey.departureMinute : absoluteMinute;
    while (index < path.length - 1) {
        const fromId = path[index], toId = path[index + 1];
        const minutes = Array.isArray(journey.legTravelMinutes)
            ? Math.max(0, Number(journey.legTravelMinutes[index]) || 0)
            : (0, __hordeExtractPorts__.getWorldTravelLeg)(view, fromId, toId, sess, npc.id)?.travelTime || 0;
        if (absoluteMinute < reachedAt + minutes) break;
        const leg = (0, __hordeExtractPorts__.worldActorTravelLeg)(view, sess, npc.id, fromId, toId,
            { explore: journey.explore === true && index === 0, swimming: journey.source==='swimming' });
        if (!leg || leg.fare) {
            actor.location = (0, __hordeExtractPorts__.getLocationRef)(view, fromId)?.id || (0, __hordeExtractPorts__.getLocationRef)(view, journey.originId)?.id || null;
            actor.currentActivity = `Travel interrupted: route to ${toId} is closed or unknown.`;
            actor.currentActivitySource = 'journey';
            actor.scheduleBlockedReason = actor.currentActivity;
            (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'npc_movement_interrupted', {
                npcId: npc.id, originId: journey.originId,
                destinationId: journey.destinationId, currentLocationId: actor.location,
                blockedLeg: { fromId, toId }, reason: 'route_closed_or_unknown',
                goal: actor.goal || null
            }, { worldMinute: absoluteMinute });
            delete actor.journey;
            return false;
        }
        reachedAt += minutes;
        index++;
        journey.progressIndex = index;
        journey.segmentStartMinute = reachedAt;
        globalThis.HordeWorldLore?.rememberPlace(sess, npc.id, toId);
    }
    if (index < path.length - 1) return false;
    const destination = (0, __hordeExtractPorts__.getLocationRef)(view, journey.destinationId);
    actor.location = destination?.id || (0, __hordeExtractPorts__.getLocationRef)(view, path[index])?.id || null;
    actor.currentActivity = destination ? journey.activity : 'Travel interrupted: destination no longer exists.';
    actor.currentActivitySource = destination ? journey.source || 'journey' : 'journey';
    if (destination && journey.pinOnArrival) actor.pinnedUntilTurn = (sess.turnCount || 1) + 6;
    else if (destination && actor.location === sess.playerLocation)
        actor.pinnedUntilTurn = Math.max(Number(actor.pinnedUntilTurn) || 0,
            (sess.turnCount || 1) + 2);
    delete actor.journey;
    (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, destination ? 'npc_movement_completed' : 'npc_movement_interrupted', {
        npcId: npc.id, originId: journey.originId,
        destinationId: journey.destinationId, currentLocationId: actor.location,
        path: journey.path, reason: destination ? null : 'destination_missing',
        goal: actor.goal || null
    }, { worldMinute: absoluteMinute });
    if (actor.location === sess.playerLocation) {
        (0, __hordeExtractPorts__.queueEngineEvent)(sess, `${npc.name} has just arrived here${actor.currentActivity ? ` (${actor.currentActivity})` : ''} — narrate their entrance.`);
    }
    return true;
}

function startNpcJourney(world, sess, npc, destination, activity, absoluteMinute, options = {}) {
    if (!npc || npc.id === sess.playerEntityId) return false;
    const actor = sess.entityStates[npc.id];
    if (actor.journey) return false;
    const view = options.scheduleBatch?.view || (0, __hordeExtractPorts__.worldForSession)(world, sess);
    const path = (0, __hordeExtractPorts__.findWorldTravelPath)(view, actor.location, destination.id, {
        npcId: npc.id, session: sess, explore: options.explore === true, scheduleBatch: options.scheduleBatch });
    if (!path) {
        actor.scheduleBlockedReason = `No route from ${actor.location || 'unknown position'} to ${destination.id}.`;
        (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'npc_movement_blocked', {
            npcId: npc.id, originId: actor.location || null,
            destinationId: destination.id, reason: 'no_route', goal: actor.goal || null
        }, { worldMinute: absoluteMinute });
        return false;
    }
    delete actor.scheduleBlockedReason;
    const originId = actor.location;
    const legTravelMinutes = path.slice(1).map((toId, index) =>
        (0, __hordeExtractPorts__.getWorldTravelLeg)(view, path[index], toId, sess, npc.id)?.travelTime || 0);
    const minutes = legTravelMinutes.reduce((sum, duration) => sum + duration, 0);
    actor.lastKnownLocation = originId;
    actor.journey = { originId, destinationId: destination.id, path, legTravelMinutes,
        progressIndex: 0, explore: options.explore === true,
        departureMinute: absoluteMinute, arrivalMinute: absoluteMinute + minutes, activity: activity || '',
        source: options.source || 'journey',
        pinOnArrival: options.pinOnArrival === true };
    actor.location = null;
    actor.currentActivity = `Travelling to ${destination.name}.`;
    actor.currentActivitySource = 'journey';
    (0, __hordeExtractPorts__.worldDebugActivity)(world, sess, 'npc_movement_started', {
        npcId: npc.id, originId, destinationId: destination.id,
        path, departureMinute: absoluteMinute,
        plannedArrivalMinute: absoluteMinute + minutes,
        activity: activity || null, goal: actor.goal || null,
        decision: actor.goalActionProposal || null
    }, { worldMinute: absoluteMinute });
    if (originId === sess.playerLocation) {
        (0, __hordeExtractPorts__.queueEngineEvent)(sess, `${npc.name} is leaving for ${destination.name}${activity ? ` to ${activity}` : ''} — narrate their departure.`);
    }
    // Untimed legacy edges remain immediate; authored durations now persist
    // across turns/reloads instead of teleporting at an appointment boundary.
    (0, __hordeExtractPorts__.advanceNpcJourney)(world, sess, npc, absoluteMinute, options.scheduleBatch);
    return true;
}

function syncNPCSchedules(world, sess, options = {}) {
    // Every entry point applies clock-due closures before checking journeys.
    // Turn-only simulation still runs once through the normal turn tick.
    (0, __hordeExtractPorts__.runLivingWorldTick)(world, sess, { clockOnly: true,
        deferNpcDepartureIds: options.deferNpcDepartureIds, fromMinute: options.fromMinute, travelling: options.travelling });
    const modules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world).modules;
    const schedulesEnabled = modules.schedules;
    const social = modules.livingWorld && modules.relationships && globalThis.HordeNpcSocial?.enabled(world);
    (0, __hordeExtractPorts__.normalizeLivingWorldState)(world, sess);
    const time = (0, __hordeExtractPorts__.getWorldTimeData)(world, sess);
    const now = time.currentTotalMinutes;
    const from = Number.isSafeInteger(sess.lastScheduleMinute) ? sess.lastScheduleMinute
        : Number.isSafeInteger(options.fromMinute) ? options.fromMinute : now;
    // This synchronous pass only moves actors. Share one session-filtered
    // view of the geography after due events, never the result of an access
    // check or the next tick's view. This also pairs legacy doors only once.
    const batch = {view:(0, __hordeExtractPorts__.worldForSession)(world, sess)};
    const arrived = (npc, minute) => {
        if ((0, __hordeExtractPorts__.advanceNpcJourney)(world, sess, npc, minute, batch)) moveCount++;
    };
    let moveCount = 0;
    let activeCount = 0;

    const advanceSchedules = () => world.entities.forEach(ent => {
        if (ent.type !== 'npc' || ent.id === sess.playerEntityId || !(0, __hordeExtractPorts__.isVisibleToSession)(ent, sess)) return;
        const override = Object.hasOwn(sess.npcScheduleOverrides || {}, ent.id);
        const schedule = override ? sess.npcScheduleOverrides[ent.id] : ent.schedule;
        const actor = sess.entityStates[ent.id];
        if (sess.vehicleTrip && actor?.location===sess.vehicleTrip.cabinId) return;
        if ((actor?.swimPlan || modules.livingWorld && ent.swimsForLeisure===true)
            && globalThis.HordeSwimming?.leisure(__hordeExtractPorts__,batch.view,sess,ent,actor,now,from,batch)) return;
        // Finishing a journey is independent of schedule and autonomy settings.
        // Never double-dispatch residents that have their own physical planner.
        if (!schedulesEnabled || !world.hudConfig?.enableSchedules && !override
            || !Array.isArray(schedule) || !schedule.length || !(0, __hordeExtractPorts__.isNpcActive)(actor)
            || modules.livingWorld && globalThis.HordeRpgSimulation?.profile(world, ent.id)
            || actor?.asleep || actor?.unconscious || ['departed','unconscious','sleeping','asleep'].includes(actor?.status)
            || actor?.errand && actor.goalWaitStatus !== 'appointment_due'
            || actor?.followingPlayer || (0, __hordeExtractPorts__.isNpcPinned)(sess, actor)
            || social && actor && globalThis.HordeNpcSocial.visiting(actor, now)) {
            arrived(ent,now);
            return;
        }
        // Keep the last two civil days for large clock edits. A new shift
        // starts at its appointed minute, even inside a single long wait.
        const blocks = [];
        for (const block of schedule) {
            if (!(0, __hordeExtractPorts__.isValidScheduleTime)(block?.time)) continue;
            const [hour,minute] = String(block.time).split(':').map(Number);
            const recurring = block.days ?? block.day;
            for (const day of [time.days-1,time.days]) {
                if (day===0 && recurring && (!Array.isArray(recurring) || recurring.length)) continue;
                const at = (day-1)*1440 + hour*60 + minute;
                if (at<=now && (0, __hordeExtractPorts__.isScheduleBlockForWorldDay)(world, block, Math.max(1,day)))
                    blocks.push({at,block});
            }
        }
        blocks.sort((a,b)=>a.at-b.at);
        const state = sess.entityStates[ent.id] ||= { location: ent.startLocation || world.startLocationId };
        const dispatch = (block,minute,final) => {
            if (state.errand && (minute < state.errand.dutyAt || minute >= state.errand.deferUntil)) return;
            if (state.journey || state.followingPlayer || (0, __hordeExtractPorts__.isNpcPinned)(sess, state)) return;
            const loc = (0, __hordeExtractPorts__.getLocationRef)(batch.view, block.locationId);
            if (!loc) return;
            if (final) activeCount++;
            if (state.location !== loc.id) {
                if (options.deferNpcDepartureIds?.has(ent.id) && state.location === sess.playerLocation) return;
                if ((0, __hordeExtractPorts__.startNpcJourney)(world, sess, ent, loc, block.activity,
                    minute, {source:'schedule',scheduleBatch:batch})) moveCount++;
            } else {
                delete state.scheduleBlockedReason;
                if (['receipt','goal'].includes(state.currentActivitySource)
                    && (state.currentActivityUntilTurn || 0) >= (sess.turnCount || 1)) return;
                state.currentActivity = block.activity || '';
                state.currentActivitySource = 'schedule';
                delete state.currentActivityUntilTurn;
            }
        };
        for (const [index,{at,block}] of blocks.entries()) {
            if (at<=from || at>=now || blocks[index+1]?.at===at) continue;
            arrived(ent,at);
            dispatch(block,at,false);
        }
        arrived(ent,now);
        if (blocks.length) dispatch(blocks.at(-1).block,now,true);
    });
    if (globalThis.HordeWorldLore?.withIndex) globalThis.HordeWorldLore.withIndex(batch.view,advanceSchedules);
    else advanceSchedules();
    sess.lastScheduleMinute = now;
    Object.assign(sess.livingWorldActivity, {
        turn: Math.max(sess.livingWorldActivity.turn || 0, Math.max(1, parseInt(sess.turnCount) || 1)),
        scheduleMoves: moveCount,
        activeSchedules: activeCount
    });
    return { moves: moveCount, active: activeCount };
}
return { normalizeWorldAgentConfig, shouldRunWorldAgent, worldAgentLocalObjectEvidenceAllowed, buildWorldAgentDigest, bumpWorldEpoch, sanitizeWorldAgentActions, worldAgentEffectState, worldStructuredActionFailures, applyWorldAgentProposals, runWorldAgent, parseWorldAgentPayload, worldNpcJourneyEdge, worldActorTravelLeg, worldLinkedTravelPreflight, worldLinkedMovementVerdict, startLinkedNpcJourney, advanceNpcJourney, startNpcJourney, syncNPCSchedules };
}
__hordeExtractRoot__.HordeWorldAgent = { create };
})(globalThis);
