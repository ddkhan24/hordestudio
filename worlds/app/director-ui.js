/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
let npcLogFilters = { worldId: '', timelineId: '', npcId: '', module: 'all', eventType: '' };
function resetWorldInsightFilters() {
    __hordeExtractPorts_.worldHistoryPage = 0;
    __hordeExtractPorts_.worldMessageWindow = null;
    __hordeExtractPorts_.worldDebugSelectedTurnKey = '';
    const search = document.getElementById('world-people-search');
    if (search) search.value = '';
    const debugSearch = document.getElementById('world-turn-debug-search');
    if (debugSearch) debugSearch.value = '';
    const debugFilter = document.getElementById('world-turn-debug-filter');
    if (debugFilter) debugFilter.value = 'all';
}

function setWorldStatusTab(tab) {
    if (!['now', 'character', 'inventory', 'people', 'threads', 'history', 'director', 'debug'].includes(tab)) return;
    if (['people', 'history', 'director', 'debug'].includes(tab)
        && document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view')) return;
    const sidebar = document.querySelector('#world-play-view .world-status-col');
    if (!sidebar) return;
    if (sidebar.querySelector('[data-world-status-tab="' + tab + '"]')?.hidden) tab = 'now';
    __hordeExtractPorts_.worldStatusTab = tab;
    sidebar.dataset.tab = tab;
    sidebar.querySelectorAll('[data-world-status-tab]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.worldStatusTab === tab));
    });
    sidebar.scrollTop = 0;
    if (tab === 'director' || tab === 'debug') {
        const world = (0, __hordeExtractPorts_.state).worlds.find(item => item.id === (0, __hordeExtractPorts_.state).activeWorldId);
        const sess = (0, __hordeExtractPorts_.getCurrentWorldSession)();
        if (world && sess) (0, __hordeExtractPorts_.renderWorldDirectorPanel)(world, sess);
    }
}

function jumpToWorldMessage(messageId) {
    const container = document.getElementById('world-messages-container');
    let target = [...(container?.children || [])].find(node => node.dataset.worldMessageId === String(messageId));
    if (!target) {
        const world = (0, __hordeExtractPorts_.state).worlds.find(item => item.id === (0, __hordeExtractPorts_.state).activeWorldId);
        const sess = (0, __hordeExtractPorts_.getCurrentWorldSession)();
        const index = sess?.history?.findIndex(message => String(message.id) === String(messageId)) ?? -1;
        if (!world || !sess || index < 0) return false;
        const presentation = (0, __hordeExtractPorts_.worldPresentationForDisplay)(world);
        const mode = ['classic', 'cinematic'].includes(sess.presentationMode)
            ? sess.presentationMode : (presentation.enabled ? presentation.mode : 'classic');
        const start = Math.max(0, index - 20);
        __hordeExtractPorts_.worldMessageWindow = {
            key: `${world.id}|${sess.id}|${mode}`,
            start,
            end: Math.min(sess.history.length, start + (0, __hordeExtractPorts_.WORLD_MESSAGE_WINDOW_SIZE)),
            total: sess.history.length,
            forceAnchor: true,
            followLatest: false,
            manualBrowse: true,
            resumeOnBottom: false
        };
        (0, __hordeExtractPorts_.reconcileWorldMessages)(world, sess, mode);
        target = [...(container?.children || [])].find(node => node.dataset.worldMessageId === String(messageId));
    }
    if (!target) return false;
    if (window.matchMedia('(max-width: 900px)').matches) document.getElementById('world-panel-close')?.click();
    const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top;
    container.scrollTop += top - 24;
    target.classList.add('world-message-highlight');
    setTimeout(() => target.classList.remove('world-message-highlight'), 1500);
    return true;
}

function renderWorldPeopleDirectory(world, sess, presentNPCs) {
    const list = document.getElementById('world-people-list');
    if (!list) return;
    const query = String(document.getElementById('world-people-search')?.value || '').trim().toLocaleLowerCase();
    const people = globalThis.HordeWorldPlayerView.project(world, sess).people
        .filter(person => person.name.toLocaleLowerCase().includes(query))
        .sort((a, b) => Number(b.present) - Number(a.present) || a.name.localeCompare(b.name));
    const count = document.getElementById('world-people-count');
    if (count) count.textContent = String(people.length);
    list.replaceChildren();
    if (!people.length) {
        const empty = document.createElement('p');
        empty.className = 'world-insight-empty';
        empty.textContent = query ? 'No encountered people match that name.' : 'People appear here once you meet them in this timeline.';
        list.appendChild(empty);
        return;
    }
    people.slice(0, 100).forEach(person => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'world-insight-card';
        card.dataset.personId = person.id;
        const name = document.createElement('strong');
        name.textContent = person.name;
        const detail = document.createElement('span');
        detail.textContent = person.present ? 'Here now' : person.locationName ? `Last seen at ${person.locationName}` : 'Current whereabouts unknown';
        const meta = document.createElement('span');
        meta.className = 'world-insight-meta';
        meta.textContent = person.activity || 'Open journal';
        const actor = sess.entityStates?.[person.id];
        if (person.present && actor?.followingPlayer) detail.textContent = 'Here now · In your party';
        card.append(name, detail, meta);
        // Only show a promise the player heard and a witnessed handoff.
        // Private plans, unmet needs and remote progress stay in Director.
        if (actor?.playerFavor?.itemName) {
            const favor = document.createElement('span');
            favor.textContent = (actor.playerFavor.delivered ? 'Delivered · ' : 'Agreed to bring · ') + actor.playerFavor.itemName;
            card.append(favor);
        }
        card.onclick = () => (0, __hordeExtractPorts_.openNpcDossier)(person.id);
        list.appendChild(card);
    });
    if (people.length > 100) {
        const more = document.createElement('p');
        more.className = 'world-insight-empty';
        more.textContent = `Showing 100 of ${people.length}. Refine the search to find someone else.`;
        list.appendChild(more);
    }
}

function worldWitnessedRelationshipEventsForMessage(sess, message) {
    const version = Number(message?.worldAudit?.version);
    const turn = Number(message?.worldAudit?.turn);
    const eligible = (Array.isArray(sess?.turnEvents) ? sess.turnEvents : []).filter(event =>
        event?.type === 'relationship' && event.committed
        && Array.isArray(event.witnessed_by) && event.witnessed_by.includes('player'));
    const exact = Number.isFinite(version)
        ? eligible.filter(event => Number(event.world_state_version) === version) : [];
    if (exact.length) return exact;
    // Older event records had a turn but no state version. Never fall back to
    // a different version of the same rerolled turn.
    return Number.isFinite(turn) ? eligible.filter(event =>
        !Number.isFinite(Number(event.world_state_version)) && Number(event.turn) === turn) : [];
}

function worldRelationshipEvidenceLabels(world, events, playerView = null) {
    const actorName = id => playerView
        ? playerView.people.find(person => person.id === id)?.name || 'someone'
        : world.entities?.find(entity => entity.id === id)?.name || 'someone';
    return (Array.isArray(events) ? events : []).map(event => {
        const evidence = String(event.evidence || event.cause || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        if (!evidence) return '';
        const actor = actorName(event.actor_id);
        const target = event.target_id === 'player' ? 'you' : actorName(event.target_id);
        const publicEvidence = playerView ? globalThis.HordeWorldPlayerView.redactNarration(world, playerView, evidence) : evidence;
        return `${actor.charAt(0).toUpperCase() + actor.slice(1)} and ${target}: ${publicEvidence.slice(0, 110)}`;
    }).filter(Boolean).slice(0, 3);
}

function worldVisibleTurnChanges(world, message, witnessedRelationshipEvents = [], sess = null, playerView = null) {
    let beforeSnapshot = message?.turnSnapshot;
    if (beforeSnapshot?.schema === 6 && sess) {
        try { beforeSnapshot = (0, __hordeExtractPorts_.materializeWorldTurnSnapshot)(sess, beforeSnapshot); }
        catch (error) { console.warn('Could not read a World history checkpoint:', error); }
    }
    const before = beforeSnapshot?.session;
    const selectedVersion = Number.isInteger(message?.currentVersion) ? message.currentVersion
        : Array.isArray(message?.versionSnapshots) ? message.versionSnapshots.length - 1 : null;
    const after = (selectedVersion != null ? message.versionSnapshots?.[selectedVersion] : null)?.session
        || message?.postSnapshot?.session;
    const changes = before && after ? []
        : (Array.isArray(message?.visibleStateChanges) ? message.visibleStateChanges.slice(0, 3).map(String) : []);
    if (before && after && before.playerLocation !== after.playerLocation) {
        const place = world.locations.find(location => location.id === after.playerLocation);
        if (place) changes.push(`Moved to ${place.name}`);
    }
    if (before && after && (0, __hordeExtractPorts_.worldGameRulesForDisplay)(world).modules.quests && world.hudConfig?.showQuests) {
        const beforeQuests = new Map((Array.isArray(before.quests) ? before.quests : [])
            .map(quest => [String(quest.id || quest.title), quest]));
        (Array.isArray(after.quests) ? after.quests : []).forEach(quest => {
            if (changes.length >= 3) return;
            const previous = beforeQuests.get(String(quest.id || quest.title));
            if (!previous && quest.title) changes.push(`Quest started: ${quest.title}`);
            else if (previous?.status !== quest.status && ['completed', 'failed'].includes(quest.status)) {
                changes.push(`Quest ${quest.status}: ${quest.title}`);
            }
        });
    }
    playerView ||= sess && globalThis.HordeWorldPlayerView.project(world, sess,
        { beforeMessage: message, includeMessage: true });
    const relationshipLabels = witnessedRelationshipEvents.length
        ? (0, __hordeExtractPorts_.worldRelationshipEvidenceLabels)(world, witnessedRelationshipEvents, playerView)
        : (Array.isArray(message?.visibleRelationshipChanges) ? message.visibleRelationshipChanges : []);
    relationshipLabels.forEach(label => {
        if (changes.length >= 3) return;
        if (!changes.includes(label)) changes.push(label);
    });
    if (before && after) {
        const priorSecrets = new Set(Array.isArray(before.revealedSecrets) ? before.revealedSecrets : []);
        (Array.isArray(after.revealedSecrets) ? after.revealedSecrets : []).forEach(secret => {
            if (changes.length < 3 && !priorSecrets.has(secret)) changes.push(`Discovered: ${secret}`);
        });
    }
    return changes.slice(0, 3);
}

function renderWorldHistoryDirectory(world, sess) {
    const list = document.getElementById('world-history-list');
    if (!list) return;
    const scenes = (sess.history || []).map((message, index) => ({ message, index }))
        .filter(entry => entry.message.role === 'dm').reverse();
    const witnessedRelationships = new Map();
    const witnessedRelationshipsByVersion = new Map();
    (Array.isArray(sess.turnEvents) ? sess.turnEvents : []).forEach(event => {
        if (event.type !== 'relationship' || !event.committed
            || !Array.isArray(event.witnessed_by) || !event.witnessed_by.includes('player')) return;
        const turn = Number(event.turn);
        if (!Number.isFinite(turn)) return;
        if (!witnessedRelationships.has(turn)) witnessedRelationships.set(turn, []);
        witnessedRelationships.get(turn).push(event);
        const version = Number(event.world_state_version);
        if (Number.isFinite(version)) {
            if (!witnessedRelationshipsByVersion.has(version)) witnessedRelationshipsByVersion.set(version, []);
            witnessedRelationshipsByVersion.get(version).push(event);
        }
    });
    const health = document.getElementById('world-history-health');
    if (health) {
        const latest = scenes[0]?.message;
        const rejected = Number(latest?.worldAudit?.rejected) || 0;
        health.classList.toggle('is-warning', latest?.stateSource === 'frozen_no_receipt' || rejected > 0);
        health.textContent = !latest ? 'No turn has been played yet.'
            : latest.stateSource === 'frozen_no_receipt'
                ? 'Latest turn: the unverified DM reply was discarded; Reroll to try again.'
                : rejected
                    ? `Latest turn: ${rejected} proposed world change${rejected === 1 ? ' was' : 's were'} rejected by the engine.`
                    : latest.stateSource && latest.stateSource !== 'none'
                        ? 'Latest turn: world state was committed.'
                        : 'Latest turn: no lasting world change was recorded.';
    }
    const pages = Math.max(1, Math.ceil(scenes.length / (0, __hordeExtractPorts_.WORLD_HISTORY_PAGE_SIZE)));
    __hordeExtractPorts_.worldHistoryPage = Math.min((0, __hordeExtractPorts_.worldHistoryPage), pages - 1);
    const count = document.getElementById('world-history-count');
    if (count) count.textContent = String(scenes.length);
    const page = document.getElementById('world-history-page');
    if (page) page.textContent = `Page ${(0, __hordeExtractPorts_.worldHistoryPage) + 1} of ${pages}`;
    const newer = document.getElementById('world-history-newer');
    const older = document.getElementById('world-history-older');
    if (newer) newer.disabled = (0, __hordeExtractPorts_.worldHistoryPage) === 0;
    if (older) older.disabled = (0, __hordeExtractPorts_.worldHistoryPage) >= pages - 1;
    list.replaceChildren();
    if (!scenes.length) {
        const empty = document.createElement('p');
        empty.className = 'world-insight-empty';
        empty.textContent = 'The first scene will appear here when this timeline begins.';
        list.appendChild(empty);
        return;
    }
    scenes.slice((0, __hordeExtractPorts_.worldHistoryPage) * (0, __hordeExtractPorts_.WORLD_HISTORY_PAGE_SIZE), ((0, __hordeExtractPorts_.worldHistoryPage) + 1) * (0, __hordeExtractPorts_.WORLD_HISTORY_PAGE_SIZE))
        .forEach(({ message }, pageIndex) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'world-insight-card';
            card.dataset.messageId = message.id || '';
            const location = world.locations.find(item => item.id === message.location);
            const title = document.createElement('strong');
            title.textContent = `Scene ${scenes.length - (0, __hordeExtractPorts_.worldHistoryPage) * (0, __hordeExtractPorts_.WORLD_HISTORY_PAGE_SIZE) - pageIndex}${location ? ` · ${location.name}` : ''}`;
            const detail = document.createElement('span');
            const pov = globalThis.HordeWorldPlayerView;
            const playerView = pov.project(world, sess, { beforeMessage: message, includeMessage: true });
            const visibleText = pov.redactNarration(world, playerView, pov.audibleNarration(
                String((0, __hordeExtractPorts_.scrubNarrativeArtifacts)(message.ledgerEntry || message.text || '')), message.speechAttributions))
                .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
            detail.textContent = visibleText.slice(0, 140) + (visibleText.length > 140 ? '…' : '');
            const visibleChanges = (0, __hordeExtractPorts_.worldVisibleTurnChanges)(world, message,
                witnessedRelationshipsByVersion.get(Number(message.worldAudit?.version))
                || witnessedRelationships.get(Number(message.worldAudit?.turn)) || [], sess, playerView);
            const meta = document.createElement('span');
            meta.className = 'world-insight-meta';
            const status = message.stateSource === 'frozen_no_receipt' ? 'State not verified'
                : message.worldAudit?.rejected ? `${message.worldAudit.rejected} proposed change${message.worldAudit.rejected === 1 ? '' : 's'} rejected`
                : message.ledgerEntry ? 'Lasting change recorded' : 'Scene';
            const calls = Number(message.callAudit?.foregroundTotal) || 0;
            const elapsedMs = Number(message.turnDurationMs) || 0;
            meta.textContent = `${visibleChanges.length ? visibleChanges.join(' · ') + ' · ' : ''}${status}${calls ? ` · ${calls} foreground model call${calls === 1 ? '' : 's'}` : ''}${elapsedMs ? ` · ${(elapsedMs / 1000).toFixed(1)}s` : ''}`;
            card.append(title, detail, meta);
            card.onclick = () => (0, __hordeExtractPorts_.jumpToWorldMessage)(message.id);
            list.appendChild(card);
        });
}

function renderWorldNpcDebugger(world, sess) {
    const monitor = document.getElementById('world-debug-monitor');
    const inspector = document.getElementById('world-debug-inspector');
    if (!monitor || !inspector) return;
    const npcs = (0, __hordeExtractPorts_.sessionNpcs)(world, sess);
    const locations = new Map((world.locations || []).map(place => [place.id, place.name || place.id]));
    const place = id => id ? `${locations.get(id) || 'Unknown location'} (${id})` : '—';
    const label = value => value == null || value === '' ? '—' : String(value);
    const compact = value => value == null ? '—' : typeof value === 'string' ? value
        : JSON.stringify(value);
    const line = (parent, title, value) => {
        const node = document.createElement('p');
        const heading = document.createElement('strong');
        heading.textContent = `${title}: `;
        node.append(heading, document.createTextNode(label(value)));
        parent.appendChild(node);
    };
    const section = title => {
        const node = document.createElement('section');
        node.className = 'world-debug-inspector-section';
        const heading = document.createElement('h4');
        heading.textContent = title;
        node.appendChild(heading);
        inspector.appendChild(node);
        return node;
    };
    const events = Array.isArray(sess.turnEvents) ? sess.turnEvents : [];
    const receipts = Array.isArray(sess.worldTurnReceipts) ? sess.worldTurnReceipts : [];
    const failures = Array.isArray(sess.worldCallDiagnostics) ? sess.worldCallDiagnostics : [];
    const summary = document.getElementById('world-debug-summary');
    const states = npcs.map(npc => sess.entityStates?.[npc.id] || {});
    const allGoals = states.flatMap(state => [state.goal ? state.goalStatus : null,
        ...Object.entries(state.goalStates || {}).filter(([goal]) => goal !== state.goal)
            .map(([, saved]) => saved?.goalStatus)]);
    const minute = sess.worldClock?.absoluteMinutes;
    if (summary) summary.textContent = `World minute ${minute == null ? '—' : minute} · Turn ${label(sess.turnCount)} · ${npcs.length} NPCs · ${allGoals.filter(status => status === 'active').length} active goals · ${allGoals.filter(status => status === 'blocked').length} blocked goals · ${events.filter(event => Number(event.turn) === Number(sess.turnCount)).length} current-turn events`;
    const search = document.getElementById('world-debug-search');
    const locationFilter = document.getElementById('world-debug-location');
    const goalFilter = document.getElementById('world-debug-goal-filter');
    const priorLocation = locationFilter.value;
    const usedLocations = [...new Set(states.map(state => state.location).filter(Boolean))].sort();
    locationFilter.replaceChildren(new Option('All locations', ''), ...usedLocations.map(id => new Option(place(id), id)));
    locationFilter.value = usedLocations.includes(priorLocation) ? priorLocation : '';
    const query = search.value.trim().toLocaleLowerCase();
    const matches = npcs.filter(npc => {
        const state = sess.entityStates?.[npc.id] || {};
        const statuses = [state.goalStatus, ...Object.values(state.goalStates || {}).map(saved => saved?.goalStatus)];
        return (!query || `${npc.name || ''} ${npc.id}`.toLocaleLowerCase().includes(query))
            && (!locationFilter.value || state.location === locationFilter.value)
            && (!goalFilter.value || statuses.includes(goalFilter.value));
    });
    monitor.replaceChildren();
    matches.slice(0, 100).forEach(npc => {
        const state = sess.entityStates?.[npc.id] || {};
        const relevant = events.filter(event => event.actor_id === npc.id && event.committed);
        const lastEvent = relevant.at(-1);
        const progress = state.goalActionProgress;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'world-director-mind world-debug-npc';
        card.setAttribute('aria-pressed', String((0, __hordeExtractPorts_.worldDebugSelectedNpcId) === npc.id));
        const heading = document.createElement('strong');
        heading.textContent = `${npc.name || 'Unnamed NPC'} (${npc.id})`;
        card.appendChild(heading);
        const journey = state.journey;
        const journeyFrom = journey?.path?.[journey.progressIndex] || journey?.originId;
        const journeyTo = journey?.path?.[(Number(journey?.progressIndex) || 0) + 1]
            || journey?.destinationId;
        line(card, 'Stored location', journey
            ? `${place(journeyFrom)} → ${place(journeyTo)} (in transit; destination ${place(journey.destinationId)})`
            : place(state.location));
        line(card, 'Activity', state.goalActionProposal?.label ? `Proposed: ${state.goalActionProposal.label}`
            : lastEvent ? `Confirmed: ${lastEvent.type || 'event'}` : '—');
        line(card, 'Main goal', state.goal);
        line(card, 'Status', state.goalWaitStatus || state.goalStatus || '—');
        line(card, 'Last action', progress?.lastResult || (lastEvent ? `${lastEvent.type || 'event'} · ${lastEvent.id || 'no ID'}` : '—'));
        line(card, progress?.lastCheckedTurn != null ? 'Last NPC action turn'
            : state.goalSelection?.turn != null ? 'Last NPC decision minute' : 'Last world tick',
        progress?.lastCheckedTurn ?? state.goalSelection?.turn ?? sess.lastLivingWorldTick);
        card.onclick = () => { __hordeExtractPorts_.worldDebugSelectedNpcId = npc.id; (0, __hordeExtractPorts_.renderWorldNpcDebugger)(world, sess); };
        monitor.appendChild(card);
    });
    if (!matches.length) line(monitor, 'NPCs', 'No NPCs match these filters.');
    if (matches.length > 100) line(monitor, 'Limit', `Showing 100 of ${matches.length}; refine the filters.`);
    inspector.replaceChildren();
    const npc = npcs.find(item => item.id === (0, __hordeExtractPorts_.worldDebugSelectedNpcId));
    if (!npc) { line(inspector, 'Selection', 'Select an NPC in World Monitor.'); return; }
    const state = sess.entityStates?.[npc.id] || {};
    const identity = section(`${npc.name || 'Unnamed NPC'} · ${npc.id}`);
    line(identity, 'Stored location', place(state.location));
    line(identity, 'World minute', minute);
    line(identity, 'Last NPC action turn', state.goalActionProgress?.lastCheckedTurn);
    line(identity, 'Last NPC decision minute', state.goalSelection?.turn);
    line(identity, 'Last world tick', sess.lastLivingWorldTick);
    for (const [title, value] of [['Personality', npc.persona || state.persona],
        ['Motivation', state.goalMotivation || npc.motivation],
        ['Relationships', state.relationships || sess.npcRelationships?.[npc.id]],
        ['Inventory', state.inventory], ['Resources', state.resources]]) line(identity, title, compact(value));
    const needProfile = globalThis.HordeNpcNeeds?.normalizeProfile(npc.needProfile,
        world.settings?.npcNeedsEnabled === true);
    if (needProfile) {
        const needs = section('NPC Basic Needs');
        const formatNeed = value => value != null && Number.isFinite(Number(value))
            ? Number(value).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') : '—';
        line(needs, 'Simulation', needProfile.enabled ? 'Enabled' : 'Disabled');
        line(needs, 'Last update minute', state.needState?.lastMinute);
        line(needs, 'Last cause', state.needState?.lastCause);
        line(needs, 'Active influences', (state.needState?.influences || []).join(', ') || '—');
        Object.entries(needProfile.needs).forEach(([name, setting]) => {
            line(needs, name, `${setting.enabled ? 'Enabled' : 'Disabled'} · ${formatNeed(state.needs?.[name])} · rate ${setting.rate}/h · sensitivity ${setting.sensitivity} · Δ ${formatNeed(state.needState?.lastDelta?.[name])}`);
            Object.entries(state.needState?.causes?.[name] || {}).forEach(([cause, value]) =>
                line(needs, `↳ ${cause}`, formatNeed(value)));
        });
    }
    const healthProfile = globalThis.HordeNpcHealth?.normalizeProfile(npc.healthProfile, world);
    if (healthProfile) {
        const health = section('NPC Health');
        const data = state.healthState;
        const formatHealth = value => Number.isFinite(Number(value))
            ? Number(value).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') : '—';
        line(health, 'Simulation', healthProfile.enabled ? 'Enabled' : 'Disabled');
        line(health, 'General health', formatHealth(state.stats?.health ?? state.resources?.health ?? data?.general));
        line(health, 'Last update minute', data?.lastMinute);
        Object.entries(data?.impairments || {}).forEach(([id, value]) =>
            line(health, `Impairment: ${id}`, formatHealth(value)));
        Object.entries(data?.conditions || {}).forEach(([id, condition]) => {
            line(health, id, `${condition.kind} · severity ${Number(condition.severity).toFixed(2)} · duration ${Math.max(0, minute - condition.startedMinute)} min · cause ${condition.cause}`);
            const rule = healthProfile.rules[id];
            if (rule) {
                const pressure = rule.sourceCondition
                    ? data?.conditions?.[rule.sourceCondition]?.severity || 0
                    : Math.max(0, Number(state.needState?.causes?.[rule.need]?.[rule.cause] || 0)
                        - Number(state.needState?.healthFeedback?.[`${rule.need}.${rule.cause}`] || 0));
                line(health, `Recovery: ${id}`, pressure <= rule.recoveryBelow
                    ? `${(rule.recoveryPerHour * healthProfile.recoveryMultiplier).toFixed(2)}/h · ${Math.ceil(condition.severity / Math.max(0.001, rule.recoveryPerHour * healthProfile.recoveryMultiplier) * 60)} min estimated`
                    : `Paused · pressure ${pressure.toFixed(2)} above ${rule.recoveryBelow}`);
            }
        });
        Object.entries(data?.exposures || {}).forEach(([id, exposure]) => {
            line(health, `Exposure: ${id}`, `${formatHealth(exposure.qualifiedMinutes)} qualified min · ${formatHealth(exposure.totalMinutes)} total min · pressure ${formatHealth(exposure.lastPressure)}`);
        });
        (data?.recentChanges || []).slice(-10).forEach(change => line(health,
            `${change.type} · ${change.id} @ ${change.minute}`,
            `${Number(change.before).toFixed(2)} → ${Number(change.after).toFixed(2)} · ${change.cause}`));
        (data?.influences || []).forEach(influence => line(health, `Needs: ${influence.condition}`,
            `${influence.need}.${influence.cause} · severity ${Number(influence.severity).toFixed(2)}`));
    }
    const goals = section('Goals and planning');
    line(goals, 'Selected main goal', state.goal);
    line(goals, 'Selection turn', state.goalSelection?.turn);
    (Array.isArray(state.goalSelection?.candidates) ? state.goalSelection.candidates : []).forEach(candidate =>
        line(goals, `Ranked ${candidate.goal} · score ${label(candidate.score)}`, compact(candidate.factors)));
    const pool = [...(Array.isArray(npc.goalPool) ? npc.goalPool : []),
        ...(Array.isArray(state.goalPool) ? state.goalPool : [])];
    const names = [...new Set([state.goal, ...pool.map(item => typeof item === 'string' ? item : item?.goal),
        ...Object.keys(state.goalStates || {})].filter(Boolean))];
    names.slice(0, 30).forEach(name => {
        const authored = pool.find(item => (typeof item === 'string' ? item : item?.goal) === name);
        const saved = name === state.goal ? state : state.goalStates?.[name] || {};
        const entry = document.createElement('details');
        const heading = document.createElement('summary');
        heading.textContent = `${name} · ${saved.goalStatus || (name === state.goal ? 'active' : '—')}`;
        entry.appendChild(heading);
        for (const [title, value] of [['Priority', saved.goalPriority ?? authored?.priority],
            ['Urgency', saved.goalUrgency ?? authored?.urgency], ['Progress', saved.goalProgress],
            ['Action index', saved.goalActionIndex], ['Step index', saved.goalStepIndex],
            ['Current action', saved.goalActionProgress?.effect || saved.goalActionProposal?.effect],
            ['Action status', saved.goalActionProgress?.status],
            ['Prerequisites', authored?.conditions || saved.goalConditions],
            ['Blocked reason', saved.goalActionProgress?.blockedReason || saved.goalBlockedReason],
            ['Last checked turn', saved.goalActionProgress?.lastCheckedTurn],
            ['Completion condition', saved.goalCompletion || authored?.completion],
            ['Completion proof', saved.goalCompletionProof],
            ['Confirmed event ID', saved.goalActionProgress?.eventId]]) line(entry, title, compact(value));
        goals.appendChild(entry);
    });
    if (!names.length) line(goals, 'Goals', '—');
    const knowledge = section('Personal knowledge');
    const observations = Array.isArray(state.observations) ? state.observations : [];
    for (const belief of globalThis.HordeNpcBeliefs?.project(observations).beliefs.slice(-12).reverse() || []) {
        line(knowledge, belief.subject, [belief.value, belief.direct ? 'witnessed' : belief.guess ? 'guess' : 'reported',
            belief.changed && 'revised', belief.disputed && 'disputed'].filter(Boolean).join(' · '));
    }
    observations.slice(-40).reverse().forEach(item => {
        const type = item.sourceType || item.source || 'unknown';
        line(knowledge, type === 'witnessed' ? 'Own observation' : type === 'told' ? 'Report'
            : type === 'suspected' || type === 'believed' ? 'Supposition' : `Knowledge (${type})`,
        `${item.text || '—'} · channel ${label(item.channel || item.evidenceMode)} · event ${label(item.eventId)} · sender ${label(item.sourceNpcId)} · origin ${label(item.originNpcId || item.originObservationId)} · source observation ${label(item.sourceObservationId)} · turn ${label(item.learnedAt?.turn ?? item.turn)} · minute ${label(item.learnedAt?.absoluteMinute)}`);
    });
    (Array.isArray(sess.worldNews) ? sess.worldNews : []).filter(item =>
        Array.isArray(item.knownBy) && item.knownBy.includes(npc.id)).slice(-20).reverse().forEach(item =>
        line(knowledge, 'Known news', `${item.text || '—'} · ${label(item.id)} · turn ${label(item.turn)} · transmissions ${compact(item.transmissions)}`));
    if (!observations.length && !(sess.worldNews || []).some(item => item.knownBy?.includes?.(npc.id)))
        line(knowledge, 'Entries', '—');
    const timeline = section('Confirmed actions and events');
    const ownEvents = events.filter(event => event.actor_id === npc.id || event.target_id === npc.id
        || event.witnessed_by?.includes?.(npc.id) || event.action_id?.includes?.(`npc_goal_${npc.id}_`));
    ownEvents.slice(-40).reverse().forEach(event => line(timeline,
        event.committed ? 'Committed event' : 'Informational event',
        `turn ${label(event.turn)} · ${label(event.id)} · ${label(event.type)} · action ${label(event.action_id)} · ${label(event.evidence || event.cause || event.summary)} · ${compact(event.world_time)}`));
    if (!ownEvents.length) line(timeline, 'Events', '—');
    receipts.slice(-20).forEach(entry => {
        const resolution = entry.audit?.turnResolution;
        (resolution?.confirmedEffects || []).filter(effect => {
            let payload;
            try { payload = typeof effect.payload === 'string'
                ? JSON.parse(effect.payload) : effect.payload || {}; }
            catch (_) { payload = {}; }
            return payload.actor_id === npc.id || payload.target_id === npc.id
                || payload.companion_ids?.includes?.(npc.id)
                || ownEvents.some(event => event.action_id === effect.action_id);
        }).slice(-12).forEach(effect => line(timeline, 'Confirmed effect',
            `turn ${label(entry.turn)} · ${label(effect.action_id)} · ${label(effect.type)} · ${label(effect.result)} · ${compact(effect.payload)}`));
    });
    line(timeline, 'Current proposal (unconfirmed)', compact(state.goalActionProposal));
    line(timeline, 'Current step result', compact(state.goalActionProgress));
    const movement = section('Movement and validation diagnostics');
    const relevantMovement = [...receipts.flatMap(entry => (entry.audit?.turnResolution?.failures || [])
        .flatMap(failure => failure.reasons || []).map(reason => ({ ...reason, turn: entry.turn,
            status: entry.audit?.turnResolution?.status, receiptId: entry.audit?.receipt_id }))),
        ...failures.flatMap(entry => (entry.failures || [entry.originalFailure]).filter(Boolean)
            .flatMap(failure => failure.reasons || []).map(reason => ({ ...reason,
                turn: entry.turnId, status: 'failed', receiptId: entry.diagnosticId })))].filter(item =>
        (item.reason?.includes('move') || item.reason?.includes('movement'))
        && (item.proposedMoves?.some?.(move => move.actor === npc.id)
            || item.missingWitnesses?.some?.(move => move.actor === npc.id)
            || !item.proposedMoves));
    relevantMovement.slice(-20).reverse().forEach(item => line(movement, 'Validation error',
        `${item.reason} · actor ${label(item.actorId)} · companions ${compact(item.companions)} · from ${label(item.from)} · to ${label(item.to)} · proposed moves ${compact(item.proposedMoves)} · proposed events ${compact(item.proposedEvents)} · missing witnesses ${compact(item.missingWitnesses)} · ${label(item.status)} · turn ${label(item.turn)} · receipt ${label(item.receiptId)}`));
    if (!relevantMovement.length) line(movement, 'Movement errors', '—');
}

function renderWorldDirectorPanel(world, sess) {
    if (document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view')) return;
    (0, __hordeExtractPorts_.renderWorldNpcDebugger)(world, sess);
    if ((0, __hordeExtractPorts_.worldStatusTab) === 'debug') (0, __hordeExtractPorts_.renderWorldTurnDebug)(world, sess);
    const receiptsList = document.getElementById('world-director-receipts');
    const mindsList = document.getElementById('world-director-minds');
    if (!receiptsList || !mindsList) return;
    const version = document.getElementById('world-director-version');
    if (version) version.textContent = `v${Math.max(0, Number(sess.worldStateVersion) || 0)}`;
    const health = document.getElementById('world-director-health');
    const latestReply = [...(sess.history || [])].reverse().find(message => message.role === 'dm');
    const latestReceipt = (Array.isArray(sess.worldTurnReceipts) ? sess.worldTurnReceipts : []).at(-1);
    const latestAudit = latestReply?.worldAudit || latestReceipt?.audit || sess.lastTurnAudit;
    if (health) {
        const frozen = latestReply?.stateSource === 'frozen_no_receipt';
        const rejected = Number(latestAudit?.rejected?.length ?? latestAudit?.rejected) || 0;
        health.classList.toggle('is-warning', frozen || rejected > 0);
        health.textContent = frozen
            ? 'Latest unverified DM reply was discarded; its proposed changes were not applied.'
            : rejected
                ? `${rejected} proposed change${rejected === 1 ? ' was' : 's were'} rejected ${latestReply?.worldAudit ? 'on the latest turn' : `in turn ${latestReceipt?.turn || '?'}`}. Open Debug for the reason.`
                : latestReply?.worldAudit ? 'Latest turn passed the world-state check.'
                    : latestReceipt ? `Last recorded receipt: turn ${latestReceipt.turn}.` : 'No world turn has been committed yet.';
    }

    // The receipt list covers committed turns. This separate ledger also
    // includes failed retries, semantic embeddings, Labs, and asynchronous
    // World Agent / memory work. Only provider-reported money is summed.
    const tracked = Array.isArray(sess.worldModelAttempts) ? sess.worldModelAttempts : [];
    const totals = sess.worldModelTotals || {};
    let modelSummary = document.getElementById('world-director-model-summary');
    const technicalHeading = document.getElementById('world-debug-technical-summary');
    if (!modelSummary && technicalHeading) {
        modelSummary = document.createElement('p');
        modelSummary.id = 'world-director-model-summary';
        modelSummary.className = 'world-director-fact';
        technicalHeading.after(modelSummary);
    }
    if (modelSummary) {
        const all = Math.max(0, Number(totals.attempts) || tracked.length);
        const background = Math.max(0, Number(totals.background) || tracked.filter(item => item.background).length);
        const local = Math.max(0, Number(totals.local) || tracked.filter(item => item.billing === 'local').length);
        const unknown = Math.max(0, Number(totals.unpricedProviderAttempts)
            || tracked.filter(item => item.billing !== 'local' && item.usage?.costUsd == null).length);
        const reported = Math.max(0, Number(totals.reportedCostUsd) || 0);
        const priced = Math.max(0, all - local - unknown);
        modelSummary.textContent = !all
            ? 'Model calls: none tracked yet. Provider bills and earlier calls are not inferred.'
            : `${all} tracked model attempt${all === 1 ? '' : 's'} (${background} background, ${local} local cognition). `
                + (priced ? `$${reported.toFixed(4)} provider-reported cost; ` : '')
                + (unknown ? `${unknown} provider attempt${unknown === 1 ? '' : 's'} with unknown cost. ` : '')
                + `${Math.max(0, Number(totals.reportedInputTokens) || 0)} input / ${Math.max(0, Number(totals.reportedOutputTokens) || 0)} output tokens reported; `
                + `${Math.max(0, Number(totals.usageUnknownAttempts) || 0)} attempt${Number(totals.usageUnknownAttempts) === 1 ? '' : 's'} without reported token usage. `
                + 'This is not a bill; check your provider dashboard for charges, including failed or stopped calls.';
    }
    let latencySummary = document.getElementById('world-director-latency-summary');
    if (!latencySummary && modelSummary) {
        latencySummary = document.createElement('div');
        latencySummary.id = 'world-director-latency-summary';
        modelSummary.after(latencySummary);
    }
    if (latencySummary) {
        latencySummary.replaceChildren();
        for (const group of HordeWorldModelClient.latencySummary(sess.history || [])) {
            const line = document.createElement('p');
            line.className = 'world-director-fact';
            line.textContent = `${group.provider} / ${group.model} / ${group.protocol}: ${group.measuredTurns} accepted timing samples. `
                + (group.medianMs === null ? '' : `Median ${(group.medianMs / 1000).toFixed(2)}s, P95 ${(group.p95Ms / 1000).toFixed(2)}s. `)
                + `${group.repairedTurns}/${group.turns} turns required correction; ${group.rejectedTurns} discarded.`;
            latencySummary.appendChild(line);
        }
    }
    let modelDetails = document.getElementById('world-director-model-attempts');
    if (!modelDetails && modelSummary) {
        modelDetails = document.createElement('details');
        modelDetails.id = 'world-director-model-attempts';
        modelDetails.className = 'world-director-receipt';
        modelSummary.after(modelDetails);
    }
    if (modelDetails) {
        modelDetails.replaceChildren();
        const heading = document.createElement('summary');
        heading.textContent = `Recent model attempts · ${tracked.length} retained`;
        modelDetails.appendChild(heading);
        tracked.slice(-20).reverse().forEach(attempt => {
            const line = document.createElement('p');
            line.className = 'world-director-fact';
            const usage = attempt.usage || {};
            const tokens = usage.total != null ? `${usage.total} reported tokens` : 'token usage unknown';
            const cost = usage.costUsd != null ? `$${Number(usage.costUsd).toFixed(4)} reported`
                : attempt.billing === 'local' ? 'local runtime' : 'cost unknown';
            line.textContent = `${new Date(attempt.at).toLocaleString()} · ${attempt.kind || 'model'} · ${attempt.model || attempt.provider || 'model unknown'} · ${attempt.outcome || 'unknown'}${attempt.status ? ` (HTTP ${attempt.status})` : ''} · ${attempt.background ? 'background' : 'foreground'} · ${tokens} · ${cost}`;
            modelDetails.appendChild(line);
        });
        if (tracked.length > 20) {
            const older = document.createElement('p');
            older.className = 'world-director-fact';
            older.textContent = `${tracked.length - 20} older retained attempts are omitted here; cumulative counters above include them.`;
            modelDetails.appendChild(older);
        }
    }

    const text = (tag, value, className = '') => {
        const node = document.createElement(tag);
        node.textContent = String(value ?? '');
        if (className) node.className = className;
        return node;
    };
    const empty = value => text('p', value, 'world-insight-empty');
    receiptsList.replaceChildren();
    let debugControls = document.getElementById('world-director-debug-controls');
    if (!debugControls) {
        debugControls = document.createElement('div');
        debugControls.id = 'world-director-debug-controls';
        (document.getElementById('world-turn-debug-list') || receiptsList).before(debugControls);
    }
    debugControls.replaceChildren();
    const debugToggle = text('button', (0, __hordeExtractPorts_.worldDebugEnabled)() ? 'Full Debug Recording: on' : 'Full Debug Recording: off');
    debugToggle.type = 'button';
    debugToggle.className = 'tool-btn';
    debugToggle.setAttribute('aria-pressed', String((0, __hordeExtractPorts_.worldDebugEnabled)()));
    debugToggle.onclick = () => {
        try { localStorage.setItem((0, __hordeExtractPorts_.WORLD_DEBUG_ENABLED_KEY), String(!(0, __hordeExtractPorts_.worldDebugEnabled)())); }
        catch (error) { console.warn('World debug preference could not be saved:', error); }
        (0, __hordeExtractPorts_.renderWorldDirectorPanel)(world, sess);
    };
    debugControls.appendChild(debugToggle);
    if ((0, __hordeExtractPorts_.worldDebugEnabled)()) {
        if (npcLogFilters.worldId !== world.id) npcLogFilters = {
            worldId: world.id, timelineId: sess.id, npcId: '', module: 'all', eventType: '' };
        const timelines = (0, __hordeExtractPorts_.state).worldInstances?.[world.id]?.sessions || [sess];
        const timelineIds = [...new Set([sess.id, ...timelines.map(item => item.id)])];
        if (!timelineIds.includes(npcLogFilters.timelineId)) npcLogFilters.timelineId = sess.id;
        const filterBar = document.createElement('div');
        filterBar.className = 'world-debug-npc-filters';
        const addSelect = (label, key, values) => {
            const select = document.createElement('select');
            select.className = 'form-select';
            select.setAttribute('aria-label', label);
            values.forEach(([value, name]) => select.add(new Option(name, value)));
            select.value = npcLogFilters[key];
            select.onchange = () => { npcLogFilters[key] = select.value;
                (0, __hordeExtractPorts_.renderWorldDirectorPanel)(world, sess); };
            filterBar.appendChild(select);
        };
        const addInput = (label, key) => {
            const input = document.createElement('input');
            input.className = 'form-input';
            input.placeholder = label;
            input.setAttribute('aria-label', label);
            input.value = npcLogFilters[key];
            input.onchange = () => { npcLogFilters[key] = input.value.trim();
                (0, __hordeExtractPorts_.renderWorldDirectorPanel)(world, sess); };
            filterBar.appendChild(input);
        };
        addSelect('Debug timeline', 'timelineId', timelineIds.map(id => [id, id === sess.id
            ? `Current timeline · ${id}` : `Timeline · ${id}`]));
        addSelect('NPC simulation module', 'module', [['all', 'All modules'],
            ['needs', 'Basic Needs'], ['health', 'Health'], ['personality', 'Personality'],
            ['semantic', 'Semantic interpretation'], ['emotions', 'Emotions'],
            ['motivation', 'Motivation'], ['goal', 'Goal evaluation'],
            ['development', 'Character development']]);
        addInput('NPC ID or name', 'npcId');
        addInput('Event type', 'eventType');
        debugControls.appendChild(filterBar);
        const selectedTimeline = { id: npcLogFilters.timelineId };
        const matchesActivity = item => (!npcLogFilters.npcId
            || `${item.data?.npcId || ''} ${item.data?.npcName || ''}`.toLocaleLowerCase()
                .includes(npcLogFilters.npcId.toLocaleLowerCase()))
            && (npcLogFilters.module === 'all' || item.data?.module === npcLogFilters.module)
            && (!npcLogFilters.eventType || String(item.kind || '').toLocaleLowerCase()
                .includes(npcLogFilters.eventType.toLocaleLowerCase()));
        const filterEntry = entry => {
            const activities = (entry.activities || []).filter(matchesActivity);
            return npcLogFilters.npcId || npcLogFilters.module !== 'all' || npcLogFilters.eventType
                ? activities.length ? { ...entry, activities } : null : entry;
        };
        const debugEntries = (0, __hordeExtractPorts_.worldDebugEntries)(world, selectedTimeline)
            .map(filterEntry).filter(Boolean);
        for (const [module, title] of [['needs', 'Basic Needs log'], ['health', 'Health log'],
            ['personality', 'Personality log'], ['semantic', 'Semantic interpretation log'],
            ['emotions', 'Emotions log'], ['motivation', 'Motivation log'],
            ['goal', 'Goal evaluation log'], ['development', 'Character development log'],
            ['details', 'Calculation details']]) {
            const enabled = worldDebugModuleEnabled(module);
            const button = text('button', `${title}: ${enabled ? 'on' : 'off'}`);
            button.type = 'button';
            button.className = 'tool-btn';
            button.setAttribute('aria-pressed', String(enabled));
            button.onclick = () => {
                try { localStorage.setItem(`horde_world_debug_npc_${module}`, String(!enabled)); }
                catch (error) { console.warn('NPC debug preference could not be saved:', error); }
                (0, __hordeExtractPorts_.renderWorldDirectorPanel)(world, sess);
            };
            debugControls.appendChild(button);
        }
        const exportButton = text('button', 'Export debug JSON');
        exportButton.type = 'button';
        exportButton.className = 'tool-btn';
        exportButton.onclick = () => {
            const blob = new Blob([JSON.stringify(debugEntries, null, 2)],
                { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `world-debug-${String(world.id).replace(/[^a-z0-9_-]/gi, '_')}.json`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        };
        debugControls.appendChild(exportButton);
        const clearButton = text('button', 'Clear debug records');
        clearButton.type = 'button';
        clearButton.className = 'tool-btn';
        clearButton.onclick = () => {
            try { localStorage.removeItem((0, __hordeExtractPorts_.worldDebugKey)(world, selectedTimeline)); }
            catch (error) { console.warn('World debug records could not be cleared:', error); }
            (0, __hordeExtractPorts_.renderWorldDirectorPanel)(world, sess);
        };
        debugControls.appendChild(clearButton);
        if (!debugEntries.length) receiptsList.appendChild(empty('Debug recording is on. The next turn will appear here.'));
        debugEntries.forEach(entry => {
            const details = document.createElement('details');
            details.className = 'world-director-receipt';
            const execution = entry.validation?.actionExecution?.status
                || entry.receipt?.action_results?.length && (entry.receipt.action_results
                    .every(item => item.outcome === 'succeeded') ? 'succeeded'
                    : entry.receipt.action_results.some(item => item.outcome === 'succeeded')
                        ? 'partial' : entry.receipt.action_results.some(item =>
                            item.outcome === 'unresolved') ? 'unresolved' : 'failed_or_blocked');
            details.appendChild(text('summary', `${entry.commitStatus || 'unknown'}${execution ? ` · action ${execution}` : ''} · ${new Date(entry.at).toLocaleString()} · ${entry.turnId || '?'} · ${entry.model || 'model unknown'}`));
            details.appendChild(text('p', `Provider ${entry.provider || 'unknown'} · state v${entry.start?.version ?? '?'} → v${entry.end?.version ?? '?'} · ${Math.max(0, Number(entry.durationMs) || 0)}ms`, 'world-director-fact'));
            const payload = document.createElement('pre');
            payload.className = 'world-director-fact';
            payload.textContent = JSON.stringify(entry, null, 2);
            details.appendChild(payload);
            receiptsList.appendChild(details);
            for (const activity of (entry.activities || []).filter(item => item.kind?.startsWith('npc_')
                && matchesActivity(item))) {
                const calculation = document.createElement('details');
                calculation.className = 'world-director-receipt';
                calculation.appendChild(text('summary', `${activity.kind} · ${activity.data?.npcName || activity.data?.npcId || '?'} · minute ${activity.worldMinute ?? '?'}`));
                const beforeAfter = text('p', `Before: ${JSON.stringify(activity.data?.before ?? null)} → After: ${JSON.stringify(activity.data?.after ?? null)}`,
                    'world-director-fact');
                calculation.appendChild(beforeAfter);
                calculation.appendChild(text('pre', JSON.stringify(activity.data, null, 2), 'world-director-fact'));
                receiptsList.appendChild(calculation);
            }
        });
    }
    const receipts = (0, __hordeExtractPorts_.worldDebugEnabled)() ? [] : (Array.isArray(sess.worldTurnReceipts) ? sess.worldTurnReceipts : []).slice(-10).reverse();
    const failedAttempts = (0, __hordeExtractPorts_.worldDebugEnabled)() ? [] : Array.isArray(sess.worldCallDiagnostics) ? sess.worldCallDiagnostics.slice(-5).reverse() : [];
    failedAttempts.forEach(attempt => {
        const details = document.createElement('details');
        details.className = 'world-director-receipt';
        details.appendChild(text('summary', `failed · ${attempt.reason || 'Failed turn'} · ${new Date(attempt.at).toLocaleString()} · ${attempt.calls?.length || 0} model call${attempt.calls?.length === 1 ? '' : 's'}`));
        if (attempt.diagnosticId) details.appendChild(text('p',
            `Diagnostic ${attempt.diagnosticId} · turn ${attempt.turnId || '?'} · ${attempt.model || 'model unknown'}`,
            'world-director-fact'));
        (attempt.originalFailure?.reasons || []).forEach(failure => details.appendChild(text('p',
            `Original error: ${failure.reason}${failure.actionId ? ` · ${failure.actionId}` : ''}${failure.detail ? ` · ${failure.detail}` : ''}`,
            'world-director-fact is-rejected')));
        (attempt.repairResults || []).forEach(item => details.appendChild(text('p',
            `Repair ${item.attempt}: ${item.accepted ? 'accepted' : (item.reasons || []).join(', ') || 'rejected'}`,
            'world-director-fact')));
        (attempt.correctionReasons || []).forEach(failure => details.appendChild(text('p',
            `Original draft: ${failure.reason}${failure.detail ? ` · ${failure.detail}` : ''}`, 'world-director-fact')));
        (attempt.calls || []).forEach(call => {
            const usage = call.usage?.total != null ? `${call.usage.total} reported tokens` : 'token usage not reported';
            details.appendChild(text('p', `${call.kind} · ${call.model || 'model not reported'} · ${call.status ? `HTTP ${call.status}` : call.outcome || 'network error'} · ${(Math.max(0, Number(call.durationMs) || 0) / 1000).toFixed(1)}s · ${usage}`, 'world-director-fact'));
        });
        receiptsList.appendChild(details);
    });
    if (!(0, __hordeExtractPorts_.worldDebugEnabled)() && !receipts.length && !failedAttempts.length) receiptsList.appendChild(empty('Receipts appear after the first played turn.'));
    const eventsByTurn = new Map();
    (Array.isArray(sess.turnEvents) ? sess.turnEvents : []).forEach(event => {
        const turn = Number(event.turn);
        if (!eventsByTurn.has(turn)) eventsByTurn.set(turn, []);
        eventsByTurn.get(turn).push(event);
    });
    const replyByTurn = new Map();
    const replyByVersion = new Map();
    (sess.history || []).forEach(message => {
        if (message.role === 'dm' && Number.isFinite(Number(message.worldAudit?.turn))) {
            replyByTurn.set(Number(message.worldAudit.turn), message);
        }
        if (message.role === 'dm' && Number.isFinite(Number(message.worldAudit?.version))) {
            replyByVersion.set(Number(message.worldAudit.version), message);
        }
    });
    receipts.forEach(({ turn, audit, receipt }) => {
        const rejections = Array.isArray(audit?.rejected) ? audit.rejected : [];
        const rejectedCount = rejections.length || Math.max(0, Number(audit?.rejected) || 0);
        const details = document.createElement('details');
        details.className = 'world-director-receipt';
        const results = Array.isArray(receipt?.action_results)
            ? receipt.action_results : [];
        const execution = audit?.actionExecution?.status || (results.length
            ? results.every(item => item.outcome === 'succeeded') ? 'succeeded'
                : results.some(item => item.outcome === 'succeeded') ? 'partial'
                    : results.some(item => item.outcome === 'unresolved') ? 'unresolved'
                        : 'failed_or_blocked' : '');
        const summary = text('summary', `Turn ${turn ?? receipt?.turn_id ?? '?'}${audit?.turnResolution?.status ? ` · ${audit.turnResolution.status}` : ''}${execution ? ` · action ${execution}` : ''} · ${audit?.accepted || 0} committed · ${rejectedCount} rejected`);
        details.appendChild(summary);
        if (results.length) details.appendChild(text('p',
            `Action results: ${results.map(item => `${item.action_id || '?'}: ${item.outcome || 'unknown'}${item.reason ? ` (${item.reason})` : ''}`).join(' · ')}`,
            'world-director-fact'));
        if (audit?.actionExecution?.intentValidation?.accepted === false)
            details.appendChild(text('p', `Intent validation: ${audit.actionExecution.intentValidation.message
                || audit.actionExecution.intentValidation.reason || 'rejected'}`,
            'world-director-fact is-rejected'));
        if (audit?.actionExecution?.intentRepair)
            details.appendChild(text('p',
                `Intent repair: ${JSON.stringify(audit.actionExecution.intentRepair)}`,
                'world-director-fact'));
        (receipt?.check_results || []).forEach(check => details.appendChild(text('p',
            `Check ${check.rule_id} · ${check.result_id} (${check.kind}) · ${check.total ?? '—'} vs ${check.difficulty} · random ${check.random ?? 'none'} · actor ${check.actor_id} · target ${check.target_id || 'none'} · values ${JSON.stringify(check.values)} · modifiers ${JSON.stringify(check.modifiers)} · effects ${(check.effect_types || []).join(', ') || 'none'} · events ${(check.event_ids || []).join(', ') || 'none'} · receipt ${check.receipt_id || receipt.turn_id || '?'}`,
            'world-director-fact')));
        const resolution = audit?.turnResolution;
        if (resolution) {
            details.appendChild(text('p',
                `Diagnostic ${resolution.diagnosticId} · turn ${resolution.turnId} · ${resolution.model || 'model unknown'}`,
                'world-director-fact'));
            (resolution.originalFailure?.reasons || []).forEach(failure => details.appendChild(text('p',
                `Original error: ${failure.reason}${failure.actionId ? ` · ${failure.actionId}` : ''}${failure.detail ? ` · ${failure.detail}` : ''}`,
                'world-director-fact is-rejected')));
            (resolution.repairResults || []).forEach(item => details.appendChild(text('p',
                `Repair ${item.attempt}: ${item.accepted ? 'accepted' : (item.reasons || []).join(', ') || 'rejected'}`,
                'world-director-fact')));
            if (resolution.discarded) details.appendChild(text('p',
                `Recovery discarded ${resolution.discarded.reactions || 0} reaction(s) and effects: ${(resolution.discarded.effects || []).join(', ') || 'none'}`,
                'world-director-fact'));
        }
        const reply = replyByVersion.get(Number(audit?.world_state_version)) || replyByTurn.get(Number(turn));
        const meta = [];
        if (audit?.source) meta.push(`Source: ${audit.source.replace(/_/g, ' ')}`);
        if (Number.isFinite(Number(audit?.world_state_version))) meta.push(`State v${audit.world_state_version}`);
        if (reply?.callAudit?.foregroundTotal) meta.push(`${reply.callAudit.foregroundTotal} foreground model calls`);
        if (reply?.turnDurationMs) meta.push(`${(reply.turnDurationMs / 1000).toFixed(1)}s`);
        if (meta.length) details.appendChild(text('p', meta.join(' · '), 'world-director-fact'));
        if (audit?.unaddressed_player_request) details.appendChild(text('p',
            `Action note: The reply did not confirm this part of your request: “${audit.unaddressed_player_request}”. Only verified changes were applied; check the current World state before continuing.`,
            'world-director-fact is-rejected'));
        const metrics = reply?.callAudit?.metrics;
        if (metrics) {
            const timings = [
                metrics.estimatedInputTokens != null ? `~${metrics.estimatedInputTokens} input tokens (estimate: ${metrics.tokenEstimateMethod || 'characters / 3.2'})` : '',
                metrics.firstTokenMs != null ? `First token ${(metrics.firstTokenMs / 1000).toFixed(2)}s` : '',
                metrics.generationMs != null ? `Model requests ${(metrics.generationMs / 1000).toFixed(2)}s` : '',
                metrics.localValidationMs != null ? `Validation ${metrics.localValidationMs}ms` : '',
                metrics.acceptedDisplayMs != null ? `Accepted scene ${(metrics.acceptedDisplayMs / 1000).toFixed(2)}s` : '',
                metrics.outputCharacters != null ? `${metrics.outputCharacters} output characters` : '',
                metrics.earlyAbortReason ? `Early stop: ${metrics.earlyAbortReason}` : ''
            ].filter(Boolean);
            details.appendChild(text('p', timings.join(' · '), 'world-director-fact'));
        }
        (reply?.callAudit?.correctionReasons || []).forEach(failure => {
            const part = Number.isInteger(failure.actionIndex)
                ? ` · player part ${failure.actionIndex + 1}: “${failure.actionRequest || ''}”` : '';
            const proof = failure.reason === 'uncommitted_player_action'
                ? failure.proofStatus === 'invalid' ? ' · proposed event invalid or unmatched'
                    : ' · completed player event missing' : '';
            details.appendChild(text('p', `Correction: ${failure.reason}${part}${proof} · ${failure.detail || ''}`,
                'world-director-fact'));
        });
        const calls = Array.isArray(reply?.callAudit?.calls) ? reply.callAudit.calls : [];
        calls.slice(0, 8).forEach(call => {
            const usage = call.usage && typeof call.usage === 'object' ? call.usage : null;
            const reported = usage ? [
                usage.input != null && Number.isFinite(Number(usage.input)) ? `${usage.input} input` : '',
                usage.output != null && Number.isFinite(Number(usage.output)) ? `${usage.output} output` : '',
                usage.total != null && Number.isFinite(Number(usage.total)) ? `${usage.total} total tokens` : ''
            ].filter(Boolean).join(' · ') : '';
            details.appendChild(text('p', `${String(call.kind || 'model call').replace(/([a-z])([A-Z])/g, '$1 $2')}
                · ${call.model || 'model not reported'} · ${call.status ? `HTTP ${call.status}` : call.outcome || 'network error'}
                · ${(Math.max(0, Number(call.durationMs) || 0) / 1000).toFixed(1)}s
                · ${reported || 'token usage not reported by provider'}`.replace(/\s+/g, ' '), 'world-director-fact'));
        });
        if (calls.length > 8) details.appendChild(text('p', `${calls.length - 8} more model calls in this turn.`, 'world-director-fact'));
        const events = eventsByTurn.get(Number(turn)) || [];
        events.slice(0, 8).forEach(event => {
            const evidence = String(event.evidence || event.cause || event.summary || '').trim();
            details.appendChild(text('p', `${event.committed ? 'Committed' : 'Informational'} · ${event.type || 'event'}${evidence ? ` — ${evidence}` : ''}`, 'world-director-fact'));
        });
        if (events.length > 8) details.appendChild(text('p', `${events.length - 8} more events in this turn.`, 'world-director-fact'));
        rejections.slice(0, 8).forEach(rejection => {
            const reason = String(rejection.reason || 'invalid_world_state_proposal').replace(/_/g, ' ');
            const detail = String(rejection.detail || '').trim();
            const actor = String(rejection.actor_id || '').trim();
            const part = Number.isInteger(rejection.actionIndex)
                ? ` · player part ${rejection.actionIndex + 1}: “${rejection.actionRequest || ''}”` : '';
            const proof = rejection.reason === 'uncommitted_player_action'
                ? rejection.proofStatus === 'invalid' ? ' · proposed event invalid or unmatched'
                    : ' · completed player event missing' : '';
            details.appendChild(text('p', `Rejected · ${rejection.type || 'event'} — ${reason}${part}${proof}${actor ? ` (actor: ${actor})` : ''}${detail ? `: ${detail}` : ''}`, 'world-director-fact is-rejected'));
        });
        if (!events.length && !rejectedCount) details.appendChild(empty('No lasting change was proposed.'));
        receiptsList.appendChild(details);
    });

    mindsList.replaceChildren();
    const minds = (0, __hordeExtractPorts_.sessionNpcs)(world, sess).filter(npc => {
        const npcState = sess.entityStates?.[npc.id];
        return npcState && npcState.status !== 'dead' && npcState.status !== 'gone'
            && (String(npcState.goal || '').trim() || npcState.personalityState?.motivations?.length)
            && npcState.goalAutonomy !== 'paused';
    }).sort((a, b) => Number(sess.entityStates?.[b.id]?.goalProgress || 0)
        - Number(sess.entityStates?.[a.id]?.goalProgress || 0));
    if (!minds.length) mindsList.appendChild(empty('No person has an active private goal. Goals can be set in a person’s dossier.'));
    minds.slice(0, 12).forEach(npc => {
        const npcState = sess.entityStates[npc.id];
        const card = document.createElement('div');
        card.className = 'world-director-mind';
        card.appendChild(text('strong', npc.name || 'Unnamed person'));
        card.appendChild(text('p', npcState.goal || 'No active personal goal', 'world-director-fact'));
        card.appendChild(text('span', `${npcState.goalAutonomy || 'medium'} autonomy · ${Math.max(0, Math.min(100, Number(npcState.goalProgress) || 0))}% progress`, 'world-insight-meta'));
        const mind = npcState.personalityState;
        if (mind) {
            const emotions = Object.entries(mind.emotions || {}).filter(([, value]) => value.intensity > 0)
                .sort((a, b) => b[1].intensity - a[1].intensity).slice(0, 4)
                .map(([name, value]) => `${name} ${Math.round(value.intensity)}`);
            card.appendChild(text('p', `Emotions: ${emotions.join(', ') || 'settled'}`, 'world-director-fact'));
            for (const motivation of (mind.motivations || []).slice(0, 3)) {
                const factors = Object.entries(motivation.factors || {})
                    .filter(([, value]) => value !== false && value !== 0 && value !== ''
                        && value != null && (!Array.isArray(value) || value.length))
                    .map(([key, value]) => `${key.replace(/([A-Z])/g, ' $1')}: ${Array.isArray(value)
                        ? value.map(item => typeof item === 'object' ? item.id || item.value : item).join(', ')
                        : value === true ? 'yes' : value}`);
                card.appendChild(text('p', `${motivation.goal} · ${Math.round(motivation.score)} priority${factors.length ? ` · ${factors.join('; ')}` : ''}`, 'world-director-fact'));
            }
            if (mind.conflicts?.length) card.appendChild(text('p', `Conflicting motivations: ${mind.conflicts.join(', ')}`, 'world-director-fact'));
            if (npcState.goalSelection?.candidates?.length) card.appendChild(text('p',
                `Goal priorities: ${npcState.goalSelection.candidates.map(item => `${item.goal} ${Math.round(item.score)}`).join('; ')}`, 'world-director-fact'));
            card.appendChild(text('p', `Semantic profile: ${globalThis.HordeNpcPersonality?.semantic(npc).status || 'unavailable'}`, 'world-insight-meta'));
            for (const change of (mind.recentChanges || []).slice(-3))
                card.appendChild(text('p', `${change.emotion}: ${Math.round(change.before)} → ${Math.round(change.after)} (event ${change.eventId})`, 'world-insight-meta'));
            for (const change of (mind.development || []).slice(-3))
                card.appendChild(text('p', `Development: ${change.category} ${change.value} ${change.before} → ${change.after} (event ${change.eventId})`, 'world-insight-meta'));
        }
        if (world.entities?.some(entity => entity.id === npc.id)) {
            const open = text('button', 'Open dossier');
            open.type = 'button';
            open.className = 'tool-btn';
            open.onclick = () => (0, __hordeExtractPorts_.openNpcDossier)(npc.id, { director: true });
            card.appendChild(open);
        }
        mindsList.appendChild(card);
    });
    if (minds.length > 12) mindsList.appendChild(empty(`Showing 12 of ${minds.length} active minds.`));
    const activityList = document.getElementById('world-director-activity');
    if (activityList) {
        activityList.replaceChildren();
        const places = new Map((world.locations || []).map(item => [item.id, item.name || item.id]));
        (0, __hordeExtractPorts_.sessionNpcs)(world, sess).slice(0, 20).forEach(npc => {
            const actor = sess.entityStates?.[npc.id] || {};
            const location = actor.location ? places.get(actor.location) || 'Unknown place'
                : actor.journey?.destinationId ? `Travelling toward ${places.get(actor.journey.destinationId) || 'a place'}`
                    : 'Location unknown';
            const summary = [location, actor.currentActivity || actor.activity,
                actor.goalBlockedReason ? `Blocked: ${actor.goalBlockedReason.replace(/_/g, ' ')}` : null]
                .filter(Boolean).join(' · ');
            const card = document.createElement('div'); card.className = 'world-director-mind';
            card.append(text('strong', npc.name || 'Unnamed person'), text('p', summary, 'world-director-fact'));
            activityList.appendChild(card);
        });
        if (!activityList.children.length) activityList.appendChild(empty('No NPC activity recorded.'));
    }
    const development = document.getElementById('world-director-development');
    if (development) {
        development.replaceChildren();
        const events = (sess.turnEvents || []).filter(item => item.committed && Number(item.turn) === Number(sess.turnCount));
        events.slice(-10).reverse().forEach(event => development.appendChild(text('p',
            event.evidence || event.cause || event.summary || event.type || 'World event', 'world-director-fact')));
        if (!events.length) development.appendChild(empty('No new committed world development this turn.'));
    }
}

function worldDebugEnabled() {
    try { return localStorage.getItem((0, __hordeExtractPorts_.WORLD_DEBUG_ENABLED_KEY)) === 'true'; }
    catch { return false; }
}

function worldDebugModuleEnabled(module) {
    if (!worldDebugEnabled() || !/^[a-z][a-z0-9_]{0,40}$/.test(String(module))) return false;
    try { return localStorage.getItem(`horde_world_debug_npc_${module}`) === 'true'; }
    catch { return false; }
}

function worldDebugKey(world, sess) {
    return `horde_world_debug_v1:${world?.id || ''}:${sess?.id || ''}`;
}

function worldDebugEntries(world, sess) {
    try {
        const value = JSON.parse(localStorage.getItem((0, __hordeExtractPorts_.worldDebugKey)(world, sess)) || '[]');
        return Array.isArray(value) ? value.slice(0, (0, __hordeExtractPorts_.WORLD_DEBUG_LIMIT)) : [];
    } catch { return []; }
}

function saveWorldDebugRecords(world, sess, records) {
    for (let count = Math.min(records.length, (0, __hordeExtractPorts_.WORLD_DEBUG_LIMIT)); count > 0; count--) {
        try {
            localStorage.setItem((0, __hordeExtractPorts_.worldDebugKey)(world, sess), JSON.stringify(records.slice(0, count)));
            return true;
        } catch (error) {
            if (count === 1) console.warn('World debug record could not be stored:', error);
        }
    }
    return false;
}

function worldDebugActivity(world, sess, kind, detail = {}, options = {}) {
    if (!(0, __hordeExtractPorts_.worldDebugEnabled)() || !world?.id || !sess?.id) return null;
    const active = (0, __hordeExtractPorts_.worldDebugActiveTrace)?.worldId === world.id
        && (0, __hordeExtractPorts_.worldDebugActiveTrace).sessionId === sess.id
        && (options.turn == null || Number(options.turn) === Number((0, __hordeExtractPorts_.worldDebugActiveTrace).turn))
        && (options.turnId == null || (0, __hordeExtractPorts_.worldDebugActiveTrace).turnId === options.turnId
            || (0, __hordeExtractPorts_.worldDebugActiveTrace).turnId == null
                && options.attemptId === (0, __hordeExtractPorts_.worldDebugActiveTrace).attemptId)
        ? (0, __hordeExtractPorts_.worldDebugActiveTrace) : null;
    const turn = options.turn ?? active?.turn ?? sess.turnCount ?? null;
    const saved = !active ? [...(sess.worldTurnReceipts || [])].reverse().find(item =>
        Number(item.turn ?? item.audit?.turn) === Number(turn)) : null;
    const turnId = options.turnId || active?.turnId || saved?.receipt?.turn_id
        || saved?.audit?.receipt_id || (active || turn == null ? null : `${sess.id}_${turn}`);
    const serialized = JSON.stringify(detail ?? {});
    const data = serialized.length <= 32000 ? JSON.parse(serialized)
        : { truncated: true, originalLength: serialized.length, preview: serialized.slice(0, 32000) };
    const item = { at: new Date().toISOString(), sequence: active ? active.nextSequence++ : null,
        kind, turn, turnId, sessionId: sess.id,
        attemptId: active?.attemptId || options.attemptId || null,
        worldMinute: options.worldMinute ?? sess.worldClock?.absoluteMinutes ?? null, data };
    if (active && !active.flushed) {
        if (active.events.length < (0, __hordeExtractPorts_.WORLD_DEBUG_ACTIVITY_LIMIT)
            && active.bytes + JSON.stringify(item).length <= (0, __hordeExtractPorts_.WORLD_DEBUG_ACTIVITY_BYTES)) {
            active.events.push(item);
            active.bytes += JSON.stringify(item).length;
        } else if (!active.truncated) {
            active.truncated = true;
            active.events.push({ at: item.at, kind: 'debug_limit', turn, turnId,
                sessionId: sess.id, attemptId: active.attemptId,
                data: { reason: 'Activity limit reached; later events are not retained.' } });
        }
        return item;
    }
    // Background work can finish after the player reply. Attach only to an
    // existing receipt ID; never guess a round from the wall-clock distance.
    if (!turnId) return item;
    const records = (0, __hordeExtractPorts_.worldDebugEntries)(world, sess);
    let record = records.find(entry => entry.turnId === turnId);
    if (!record) {
        record = { at: item.at, turnId, worldTurn: turn, sessionId: sess.id,
            commitStatus: 'background', activities: [] };
        records.unshift(record);
    }
    record.activities = Array.isArray(record.activities) ? record.activities : [];
    if (record.activities.length < (0, __hordeExtractPorts_.WORLD_DEBUG_ACTIVITY_LIMIT)
        && JSON.stringify(record.activities).length + JSON.stringify(item).length <= (0, __hordeExtractPorts_.WORLD_DEBUG_ACTIVITY_BYTES))
        record.activities.push(item);
    else if (!record.activities.some(event => event.kind === 'debug_limit'))
        record.activities.push({ at: item.at, kind: 'debug_limit', data: {
            reason: 'Activity limit reached; later events are not retained.' } });
    (0, __hordeExtractPorts_.saveWorldDebugRecords)(world, sess, records);
    return item;
}

function recordWorldDebugTurn(world, sess, entry) {
    if (!(0, __hordeExtractPorts_.worldDebugEnabled)() || !world || !sess) return;
    try {
        const compact = (value, limit = 32000) => {
            const json = JSON.stringify(value ?? null);
            return json.length > limit ? { truncated: true, length: json.length,
                preview: json.slice(0, limit) } : JSON.parse(json);
        };
        const record = { ...entry, at: new Date().toISOString(),
            sessionId: sess.id || null,
            attemptId: entry.attemptId || entry.calls?.[0]?.attemptId
                || ((0, __hordeExtractPorts_.worldDebugActiveTrace)?.worldId === world.id
                    && (0, __hordeExtractPorts_.worldDebugActiveTrace).sessionId === sess.id
                    ? (0, __hordeExtractPorts_.worldDebugActiveTrace).attemptId : null),
            retryOfAttemptId: entry.retryOfAttemptId || entry.calls?.[0]?.retryOfAttemptId || null,
            worldTurn: entry.worldTurn ?? ((0, __hordeExtractPorts_.worldDebugActiveTrace)?.worldId === world.id
                && (0, __hordeExtractPorts_.worldDebugActiveTrace).sessionId === sess.id
                ? (0, __hordeExtractPorts_.worldDebugActiveTrace).turn : sess.turnCount) ?? null,
            input: String(entry.input || '').slice(0, 32000),
            inputTruncated: String(entry.input || '').length > 32000,
            proposal: compact(entry.proposal, 32000),
            receipt: compact(entry.receipt, 32000),
            failures: compact(entry.failures, 16000),
            calls: compact(entry.calls, 8000),
            binding: compact(entry.binding, 8000),
            validation: compact(entry.validation, 8000),
            repairs: compact(entry.repairs, 8000),
            metrics: compact(entry.metrics, 4000),
            activityCommitStatus: entry.commitStatus === 'committed'
                ? 'saved' : 'candidate_or_partial',
            activities: (0, __hordeExtractPorts_.worldDebugActiveTrace)?.worldId === world.id
                && (0, __hordeExtractPorts_.worldDebugActiveTrace).sessionId === sess.id
                && !(0, __hordeExtractPorts_.worldDebugActiveTrace).flushed
                ? (0, __hordeExtractPorts_.worldDebugActiveTrace).events.map(activity => ({ ...activity,
                    // This is the same attempt trace being finalized here;
                    // older stored traces without a turn ID are untouched.
                    turnId: activity.turnId || entry.turnId || null,
                    persistenceStatus: entry.commitStatus === 'committed'
                        ? 'saved' : 'discarded' })) : [] };
        const previous = (0, __hordeExtractPorts_.worldDebugEntries)(world, sess);
        const earlyBackground = previous.filter(item => item.commitStatus === 'background'
            && item.turnId && item.turnId === record.turnId);
        if (earlyBackground.length) record.activities = [
            ...earlyBackground.flatMap(item => (item.activities || []).map(activity => ({
                ...activity, persistenceStatus: entry.commitStatus === 'committed'
                    ? 'saved' : 'discarded' }))),
            ...record.activities
        ].sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')))
            .slice(0, (0, __hordeExtractPorts_.WORLD_DEBUG_ACTIVITY_LIMIT));
        const records = [record, ...previous.filter(item => !earlyBackground.includes(item))]
            .slice(0, (0, __hordeExtractPorts_.WORLD_DEBUG_LIMIT));
        if ((0, __hordeExtractPorts_.saveWorldDebugRecords)(world, sess, records)
            && (0, __hordeExtractPorts_.worldDebugActiveTrace)?.worldId === world.id
            && (0, __hordeExtractPorts_.worldDebugActiveTrace).sessionId === sess.id) {
            (0, __hordeExtractPorts_.worldDebugActiveTrace).flushed = true;
            (0, __hordeExtractPorts_.worldDebugActiveTrace).turnId = record.turnId || null;
        }
    } catch (error) {
        console.warn('World debug record could not be stored:', error);
    }
}

function worldTurnDebugRows(world, sess) {
    const records = (0, __hordeExtractPorts_.worldDebugEntries)(world, sess);
    const byTurn = new Map([...records].reverse().filter(item => item.turnId
        && ['committed', 'background'].includes(item.commitStatus))
        .map(item => [String(item.turnId), item]));
    const messages = (sess.history || []).filter(item => item.role === 'dm');
    const rows = (sess.worldTurnReceipts || []).map((saved, index) => {
        const id = String(saved.receipt?.turn_id || saved.audit?.turnResolution?.turnId || saved.audit?.receipt_id || '');
        const message = messages.find(item => id && (item.debugTurnId === id
            || item.sceneMemory?.receiptId === id));
        const record = byTurn.get(id) || null;
        const foregroundCalls = message?.callAudit?.calls || record?.calls
            || saved.audit?.turnResolution?.calls || [];
        const backgroundCalls = (sess.worldModelAttempts || []).filter(item =>
            item.background === true && item.turnId === id);
        const calls = [...foregroundCalls, ...backgroundCalls];
        return { key: `saved:${id || index}`, kind: 'committed', turn: saved.turn,
            turnId: id || null, attemptId: message?.debugAttemptId || record?.attemptId
                || calls[0]?.attemptId || null, sessionId: sess.id || null,
            retryOfAttemptId: message?.debugRetryOfAttemptId || record?.retryOfAttemptId
                || calls[0]?.retryOfAttemptId || null,
            at: record?.at || saved.audit?.timestamp || null, durationMs: message?.turnDurationMs ?? record?.durationMs ?? null,
            model: record?.model || calls.find(call => call.model)?.model || saved.audit?.turnResolution?.model || null,
            input: (message ? (0, __hordeExtractPorts_.worldPlayerMessageForReply)(sess, sess.history.indexOf(message))?.text : null)
                || record?.input || null,
            output: message?.text || null, message, record, saved, calls };
    });
    const failureRecords = records.filter(item => !['committed', 'background'].includes(item.commitStatus));
    const failureDiagnostics = (sess.worldCallDiagnostics || []).filter(item => item.status === 'failed'
        || item.status === 'committed_display_error' || item.reason || item.errorCode)
        .filter((item, index, all) => !item.attemptId || all.findIndex(other => other.attemptId === item.attemptId) === index);
    for (const [index, diagnostic] of failureDiagnostics.entries()) {
        const record = failureRecords.find(item => item.attemptId && item.attemptId === diagnostic.attemptId)
            || failureRecords.find(item => item.turnId && item.turnId === diagnostic.turnId && item.error === diagnostic.reason);
        rows.push({ key: `failed:${diagnostic.diagnosticId || diagnostic.attemptId || index}`,
            kind: diagnostic.status === 'committed_display_error' ? 'warning' : 'failed',
            turn: diagnostic.worldTurn ?? record?.worldTurn ?? null,
            turnId: diagnostic.turnId || record?.turnId || null,
            attemptId: diagnostic.attemptId || record?.attemptId || null,
            retryOfAttemptId: diagnostic.retryOfAttemptId || record?.retryOfAttemptId || null,
            sessionId: sess.id || null, at: diagnostic.at || record?.at || null,
            durationMs: diagnostic.durationMs ?? record?.durationMs ?? null,
            model: diagnostic.model || record?.model || null,
            input: diagnostic.input || record?.input || null, output: null,
            diagnostic, record, calls: diagnostic.calls || record?.calls || [] });
    }
    for (const [index, record] of failureRecords.entries()) {
        if (rows.some(row => row.record === record)) continue;
        rows.push({ key: `attempt:${record.attemptId || record.turnId || index}`,
            kind: ['committed_display_error', 'frozen', 'partial'].includes(record.commitStatus) ? 'warning' : 'failed',
            turn: record.worldTurn, turnId: record.turnId, attemptId: record.attemptId,
            retryOfAttemptId: record.retryOfAttemptId || null,
            sessionId: sess.id || null, at: record.at, durationMs: record.durationMs,
            model: record.model, input: record.input, output: null, record,
            calls: record.calls || [] });
    }
    const activeTurnIds = new Set(rows.filter(row => row.kind === 'committed').map(row => String(row.turnId)));
    records.filter(item => item.commitStatus === 'committed' && item.turnId
        && !activeTurnIds.has(String(item.turnId))).forEach((record, index) => rows.push({
        key: `historical:${record.turnId}:${index}`, kind: 'historical', turn: record.worldTurn,
        turnId: record.turnId, attemptId: record.attemptId, sessionId: sess.id,
        at: record.at, durationMs: record.durationMs, model: record.model,
        input: record.input, output: null, calls: record.calls || [], record
    }));
    (sess.rollbackAudits || []).forEach((audit, index) => rows.push({
        key: `rollback:${index}`, kind: audit.error ? 'failed' : 'rollback',
        turn: null, turnId: audit.originalTurnId || null, attemptId: null,
        sessionId: sess.id, at: audit.at, durationMs: audit.durationMs,
        model: null, input: audit.action, output: null, calls: [], rollbackAudit: audit
    }));
    return rows.sort((a, b) => Number(new Date(b.at || 0)) - Number(new Date(a.at || 0)));
}

function renderWorldTurnDebug(world, sess) {
    const list = document.getElementById('world-turn-debug-list');
    const detail = document.getElementById('world-turn-debug-detail');
    if (!list || !detail) return;
    const rows = (0, __hordeExtractPorts_.worldTurnDebugRows)(world, sess);
    const search = String(document.getElementById('world-turn-debug-search')?.value || '').trim().toLowerCase();
    const filter = document.getElementById('world-turn-debug-filter')?.value || 'all';
    const visible = rows.filter(row => {
        const warning = row.kind === 'warning' || row.saved?.audit?.turnResolution?.status === 'repaired'
            || (Array.isArray(row.saved?.audit?.rejected)
                ? row.saved.audit.rejected.length : Number(row.saved?.audit?.rejected) || 0) > 0;
        if (filter === 'failed' && row.kind !== 'failed') return false;
        if (filter === 'warning' && !warning) return false;
        if (filter === 'committed' && row.kind !== 'committed') return false;
        if (filter === 'rollback' && !row.rollbackAudit) return false;
        if (filter === 'historical' && row.kind !== 'historical') return false;
        if (!search) return true;
        return JSON.stringify([row.turnId, row.attemptId, row.model, row.input,
            row.diagnostic, row.record?.intent, row.message?.debugIntent,
            row.saved?.audit?.rejected, row.saved?.audit?.turnResolution?.failures,
            row.saved?.receipt?.events, row.record?.activities, row.rollbackAudit]).toLowerCase().includes(search);
    });
    const node = (tag, value, className = '') => {
        const item = document.createElement(tag);
        item.textContent = value == null || value === '' ? 'Not available' : String(value);
        if (className) item.className = className;
        return item;
    };
    list.replaceChildren();
    visible.slice(0, 120).forEach(row => {
        const button = node('button', `${row.rollbackAudit ? 'Rollback' : row.kind === 'historical' ? 'Historical' : row.kind === 'failed' ? 'Failed attempt' : row.kind === 'warning' ? 'Warning' : 'Saved'} · Turn ${row.turn ?? '—'} · ${row.turnId || row.attemptId || 'ID unavailable'}`);
        button.type = 'button';
        button.className = 'world-insight-card';
        button.setAttribute('aria-pressed', String(row.key === (0, __hordeExtractPorts_.worldDebugSelectedTurnKey)));
        button.appendChild(node('span', `${row.at ? new Date(row.at).toLocaleString() : 'Time unavailable'} · ${row.model || 'Model unavailable'} · ${row.calls.length} calls · ${row.durationMs == null ? 'duration unavailable' : `${(row.durationMs / 1000).toFixed(1)}s`}`, 'world-insight-meta'));
        button.onclick = () => { __hordeExtractPorts_.worldDebugSelectedTurnKey = row.key; (0, __hordeExtractPorts_.renderWorldTurnDebug)(world, sess); };
        list.appendChild(button);
    });
    if (!visible.length) list.appendChild(node('p', 'No matching turns or attempts.', 'world-insight-empty'));
    detail.replaceChildren();
    const selected = visible.find(row => row.key === (0, __hordeExtractPorts_.worldDebugSelectedTurnKey)) || visible[0];
    if (!selected) return;
    __hordeExtractPorts_.worldDebugSelectedTurnKey = selected.key;
    const add = (title, value) => detail.appendChild(node('p', `${title}: ${value == null || value === '' ? 'Not available' : value}`, 'world-director-fact'));
    const block = (title, value) => {
        const section = document.createElement('details');
        section.className = 'world-director-receipt';
        section.appendChild(node('summary', title));
        const pre = node('pre', value == null ? 'Not available' : typeof value === 'string' ? value : JSON.stringify(value, null, 2));
        pre.className = 'world-debug-payload';
        section.appendChild(pre);
        detail.appendChild(section);
    };
    const audit = selected.saved?.audit || selected.record?.validation;
    const receipt = selected.saved?.receipt || selected.record?.receipt;
    const failure = selected.diagnostic || selected.record;
    detail.appendChild(node('h3', `Turn ${selected.turn ?? '—'} · ${selected.kind}`));
    add('Turn ID', selected.turnId); add('Session ID', selected.sessionId);
    add('Attempt ID', selected.attemptId); add('Time', selected.at ? new Date(selected.at).toLocaleString() : null);
    add('Retry of attempt', selected.retryOfAttemptId);
    add('Model', selected.model); add('Calls', selected.calls.length);
    add('Total duration', selected.durationMs == null ? null : `${selected.durationMs} ms`);
    add('Commit', selected.record?.commitStatus === 'frozen' ? 'State-neutral fallback recorded'
        : selected.kind === 'failed' ? 'No confirmed world-state commit'
            : selected.kind === 'warning' ? 'See failure details' : 'Saved');
    const controls = document.createElement('div'); controls.className = 'world-debug-export-actions';
    const diagnosis = { sessionId: selected.sessionId, turn: selected.turn, turnId: selected.turnId,
        attemptId: selected.attemptId, retryOfAttemptId: selected.retryOfAttemptId,
        status: selected.kind, at: selected.at, model: selected.model,
        durationMs: selected.durationMs, input: selected.input, output: selected.output,
        intent: selected.record?.intent || selected.message?.debugIntent || null,
        intentValidation: selected.record?.intentValidation || selected.message?.debugIntentValidation || null,
        calls: selected.calls, activities: selected.record?.activities || [],
        receipt, audit, rollbackAudit: selected.rollbackAudit || null, failure: selected.diagnostic || null,
        proposal: selected.record?.proposal || null, binding: selected.record?.binding || null };
    const copy = node('button', 'Copy diagnosis'); copy.type = 'button'; copy.className = 'tool-btn';
    copy.onclick = () => navigator.clipboard.writeText(JSON.stringify(diagnosis, null, 2));
    const exportButton = node('button', 'Export JSON'); exportButton.type = 'button'; exportButton.className = 'tool-btn';
    exportButton.onclick = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(diagnosis, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a'); link.href = url;
        link.download = `world-turn-${String(selected.turnId || selected.attemptId || 'unknown').replace(/[^a-z0-9_-]/gi, '_')}.json`;
        link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    controls.append(copy, exportButton); detail.appendChild(controls);
    const chain = document.createElement('section');
    chain.className = 'world-debug-chain';
    chain.appendChild(node('h4', 'Chronological activity chain'));
    chain.appendChild(node('p', selected.record?.activityCommitStatus === 'candidate_or_partial'
        ? 'This attempt did not confirm the entire candidate. Recorded candidate activity may have been rolled back.'
        : selected.record?.activities?.length ? 'Recorded at the source while Debug was active.'
            : 'No additional activity was recorded for this turn; older telemetry may be unavailable.',
    'world-director-fact'));
    const timeline = document.createElement('ol');
    const activity = selected.record?.activities || [];
    const knownEventIds = new Set(activity.flatMap(item => [item.data?.eventId,
        ...(item.data?.eventIds || [])].filter(Boolean)));
    const chronological = [
        ...(selected.input ? [{ kind: 'player_input', data: { text: selected.input } }] : []),
        ...activity,
        ...(receipt?.events || []).filter(event => !knownEventIds.has(event.id))
            .map(event => ({ kind: 'receipt_event', data: event })),
        { kind: selected.kind === 'failed' ? 'attempt_failed' : 'turn_saved',
            data: { turnId: selected.turnId, attemptId: selected.attemptId,
                status: selected.record?.commitStatus || selected.kind } }
    ];
    chronological.forEach(item => {
        const row = document.createElement('li');
        const expandable = document.createElement('details');
        const data = item.data || {};
        const who = data.npcId || data.speakerId || data.senderId
            || data.actor_id || '';
        const eventId = data.eventId || data.id || data.eventIds?.join(', ') || '';
        expandable.appendChild(node('summary', [item.at ? new Date(item.at).toLocaleTimeString() : '',
            item.worldMinute == null ? '' : `minute ${item.worldMinute}`,
            String(item.kind || 'event').replace(/_/g, ' '), who, eventId].filter(Boolean).join(' · ')));
        expandable.appendChild(node('pre', JSON.stringify(item, null, 2), 'world-debug-payload'));
        row.appendChild(expandable); timeline.appendChild(row);
    });
    chain.appendChild(timeline);
    detail.appendChild(chain);
    block('Original input', selected.input);
    if (selected.rollbackAudit) block('Rollback audit', selected.rollbackAudit);
    block('Resolved intent and source coverage', selected.record?.intent || selected.message?.debugIntent
        || selected.message?.actionOutcomes?.map(item => item.intent) || null);
    block('Initial intent classification and repair decision', {
        initial: selected.message?.callAudit?.resolvedIntentInitial || null,
        repair: selected.message?.callAudit?.resolvedIntentRepair || null });
    block('Intent validation and missing parts', selected.record?.intentValidation
        || selected.message?.debugIntentValidation
        || selected.message?.callAudit?.resolvedIntentValidation
        || audit?.unaddressed_player_request || null);
    selected.calls.forEach((call, index) => {
        block(`${index + 1}. ${call.kind || 'Model call'} · ${call.model || 'model unavailable'} · ${call.outcome || 'outcome unavailable'} · ${call.durationMs ?? 'duration unavailable'} ms`, call);
        block(`${index + 1}. Prompt, raw output and context`, call.prompt || call.rawOutput || call.context || null);
    });
    if (!selected.calls.length) block('Model calls', null);
    block('Proposed events and object resolution', selected.record?.proposal || selected.message?.callAudit?.objectResolution || null);
    block('Contextual object decisions', selected.message?.callAudit?.objectResolutions || null);
    block('Receipt, accepted events and state changes', receipt);
    block('Validation, rejected events and rollback', audit || failure);
    block('Fallbacks and repairs', selected.record?.repairs || selected.message?.callAudit?.safeWorldFallback || null);
    block('Actual chat response', selected.output);
    add('Content answer', selected.output && /(?:antwortet\s+(?:dir|ihm|ihr)\s*\.?|(?:answers|replies)\s+(?:to\s+you)?\s*\.?)$/iu.test(selected.output.trim())
        ? 'Incomplete: an answer was announced without its words' : selected.output ? 'Present; semantic completeness not verified' : null);
    add('Receipt validity', receipt ? selected.kind === 'committed'
        ? 'Accepted for saved turn' : 'Receipt present; acceptance unavailable' : null);
    add('World-state check', audit ? ((Array.isArray(audit.rejected)
        ? audit.rejected.length : Number(audit.rejected) || 0) > 0
        ? 'Warnings or rejected proposals' : 'Passed') : null);
    add('Model generation', selected.calls.length ? selected.calls.some(call =>
        call.outcome === 'ok' || Number(call.status) >= 200 && Number(call.status) < 300)
        ? 'At least one call returned successfully; inspect all calls above'
        : 'No successful call reported' : null);
}
return { resetWorldInsightFilters, setWorldStatusTab, jumpToWorldMessage, renderWorldPeopleDirectory, worldWitnessedRelationshipEventsForMessage, worldRelationshipEvidenceLabels, worldVisibleTurnChanges, renderWorldHistoryDirectory, renderWorldNpcDebugger, renderWorldDirectorPanel, worldDebugEnabled, worldDebugModuleEnabled, worldDebugKey, worldDebugEntries, saveWorldDebugRecords, worldDebugActivity, recordWorldDebugTurn, worldTurnDebugRows, renderWorldTurnDebug };
}
__hordeExtractRoot_.HordeWorldDirectorUi = { create };
})(globalThis);
