/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___________________) {
function create(__hordeExtractPorts___________________) {
function companionExperiencePreset(name) {
    if (name === 'instant') {
        return { realTimeLife: false, replyDelays: false, allowNoReply: false, silenceConsequences: false, replyBursts: false };
    }
    if (name === 'responsive') {
        return { realTimeLife: true, replyDelays: false, allowNoReply: false, silenceConsequences: true, replyBursts: true };
    }
    return { realTimeLife: true, replyDelays: true, allowNoReply: true, silenceConsequences: true, replyBursts: true };
}

function reconcileCompanionExperienceMessages(timeline, previous, next, nowMs = Date.now()) {
    if (!timeline) return;
    const messages = timeline.messages;
    if (previous.allowNoReply && !next.allowNoReply) {
        const latestUser = [...messages].reverse().find(message => message.role === 'user');
        const answeredAfter = latestUser && messages.some(message =>
            message.role === 'companion' && message.timestamp >= latestUser.timestamp);
        if (latestUser && !answeredAfter && latestUser.deferredReason === 'mood' && !latestUser.replyDueAt) {
            latestUser.awaitingReply = true;
            latestUser.replyDueAt = nowMs;
        }
    }
    messages.filter(message => message.role === 'user' && message.awaitingReply).forEach(message => {
        if (!next.replyDelays) {
            message.attention = null;
            message.deliveredAt = nowMs;
            message.readAt = nowMs;
            message.replyDueAt = nowMs;
            message.deliveryState = 'read';
        } else if (previous.realTimeLife && !next.realTimeLife
            && ['asleep', 'busy'].includes(message.deferredReason)) {
            message.deliveredAt = Math.min(message.deliveredAt || nowMs, nowMs);
            message.readAt = nowMs;
            message.replyDueAt = nowMs + 8 * 1000;
            message.deliveryState = 'read';
            message.deferredReason = 'available';
            message.attention = null;
        }
    });
}

function renderCompanionTimelineControls(companion) {
    const select = document.getElementById('companion-timeline-select');
    const reroll = document.getElementById('companion-reroll-btn');
    if (!select || !companion) return;
    const store = (0, __hordeExtractPorts___________________.ensureCompanionTimelineStore)(companion.id);
    select.innerHTML = store.sessions.filter(session=>!session.vh2?.conversationDeleted).map(session =>
        `<option value="${(0, __hordeExtractPorts___________________.escapeHTML)(session.id)}"${session.id === store.activeSessionId ? ' selected' : ''}>${(0, __hordeExtractPorts___________________.escapeHTML)(session.name)}</option>`
    ).join('');
    if(!select.options.length)select.add(new Option('Choose a persona',''));
    const thread = (0, __hordeExtractPorts___________________.getCompanionThread)(companion.id);
    if (reroll) {
        const lastCompanion = [...thread].reverse().find(message => message.role === 'companion' && !message.pending);
        const groupId = lastCompanion?.responseGroupId;
        const lastGroupIndex = lastCompanion ? thread.reduce((latest, message, index) =>
            message.role === 'companion' && (groupId ? message.responseGroupId === groupId : message === lastCompanion)
                ? index : latest, -1) : -1;
        const hasNewerUserTurn = lastGroupIndex >= 0 && thread.slice(lastGroupIndex + 1)
            .some(message => message.role === 'user');
        const groupSize = lastCompanion ? thread.filter(message => message.role === 'companion'
            && (groupId ? message.responseGroupId === groupId : message === lastCompanion)).length : 0;
        reroll.disabled = hasNewerUserTurn || !lastCompanion || !(lastCompanion.turnSnapshot
            || (groupId && thread.some(message => message.responseGroupId === groupId && message.turnSnapshot)));
        reroll.title = hasNewerUserTurn
            ? 'Wait for the current message to be answered before rerolling the previous reply'
            : groupSize > 1
            ? `Regenerate the latest reply (${groupSize} chat bubbles) and roll back only that reply's consequences`
            : 'Regenerate the latest reply and roll back its consequences';
    }
    const timeline = (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
    const experience = (0, __hordeExtractPorts___________________.normalizeCompanionChatExperience)(timeline?.experience);
    select.setAttribute('aria-label',timeline?.vh2?'Conversation':'Timeline');
    for(const id of ['companion-rename-timeline-btn','companion-clear-timeline-btn','companion-reset-timeline-btn','companion-delete-timeline-btn']){
        const button=document.getElementById(id);if(button){button.hidden=false;button.disabled=!!timeline?.vh2?.conversationDeleted;}
    }
    const renameButton=document.getElementById('companion-rename-timeline-btn');if(renameButton)renameButton.textContent=timeline?.vh2?'Rename chat':'Rename timeline';
    const resetButton=document.getElementById('companion-reset-timeline-btn');if(resetButton)resetButton.textContent=timeline?.vh2?'Reset chat & relationship':'Reset timeline completely';
    const deleteButton=document.getElementById('companion-delete-timeline-btn');if(deleteButton)deleteButton.textContent=timeline?.vh2?'Delete chat':'Delete timeline';
    const forkButton=document.getElementById('companion-fork-timeline-btn');if(forkButton)forkButton.hidden=!!timeline?.vh2;
    const newButton=document.getElementById('companion-new-timeline-btn');if(newButton){newButton.textContent=timeline?.vh2?'＋ New chat':'＋ New';newButton.title=timeline?.vh2?'Open a conversation with another persona':'Start a conversation';}
    const realTimeInput = document.getElementById('cc-real-time-life');
    const delayInput = document.getElementById('cc-reply-delays');
    const noReplyInput = document.getElementById('cc-allow-no-reply');
    const silenceInput = document.getElementById('cc-silence-consequences');
    const burstsInput = document.getElementById('cc-reply-bursts');
    if (realTimeInput) realTimeInput.checked = experience.realTimeLife;
    if (delayInput) delayInput.checked = experience.replyDelays;
    if (noReplyInput) noReplyInput.checked = experience.allowNoReply;
    if (silenceInput) silenceInput.checked = experience.silenceConsequences;
    if (burstsInput) burstsInput.checked = experience.replyBursts;
    const timelineMeta = document.getElementById('companion-timeline-meta');
    if (timelineMeta && timeline) {
        const count = timeline.messages.length;
        timelineMeta.textContent = `${count} ${count === 1 ? 'message' : 'messages'} · started ${new Date(timeline.createdAt).toLocaleDateString()}`;
        timelineMeta.title = `Active ${timeline.vh2?'chat':'timeline'}: ${timeline.name}`;
    }
    if (silenceInput) {
        silenceInput.disabled = !experience.realTimeLife;
        silenceInput.title = experience.realTimeLife
            ? 'Apply personality-dependent emotional consequences to long unanswered gaps.'
            : 'Enable Real-time life to simulate elapsed silence.';
    }
    const level = document.getElementById('cc-immersion-level');
    if (level) level.textContent = (0, __hordeExtractPorts___________________.companionExperienceLevel)(experience);
}

function openCompanionSimulationDetails() {
    const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
    const timeline = companion && (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
    const content = document.getElementById('companion-simulation-content');
    if (!companion || !timeline || !content) return;
    const nowMs = Date.now();
    const experience = (0, __hordeExtractPorts___________________.normalizeCompanionChatExperience)(timeline.experience);
    const dimensions = [
        ['Trust', companion.relationshipDynamics.trust, -100, 100],
        ['Warmth', companion.relationshipDynamics.warmth, -100, 100],
        ['Attraction', companion.relationshipDynamics.attraction, -100, 100],
        ['Resentment', companion.relationshipDynamics.resentment, 0, 100],
        ['Stability', companion.relationshipDynamics.stability, 0, 100],
        ['Familiarity', companion.relationshipDynamics.familiarity, 0, 100],
        ['Respect', companion.relationshipDynamics.respect, -100, 100],
        ['Comfort', companion.relationshipDynamics.comfort, 0, 100],
        ['Dependence', companion.relationshipDynamics.dependence, 0, 100],
        ['Fear', companion.relationshipDynamics.fear, 0, 100],
        ['Obligation', companion.relationshipDynamics.obligation, 0, 100],
        ['Power imbalance', companion.relationshipDynamics.powerImbalance, -100, 100],
        ['Compatibility', companion.relationshipDynamics.compatibility, -100, 100]
    ];
    const pending = companion.commitments.filter(item => item.status === 'pending');
    const media = timeline.messages.filter(message =>
        (message.type === 'photo' && message.photo) || message.type === 'voice' || message.channel === 'call');
    const latestAudit = [...timeline.messages].reverse().find(message => message.turnAudit)?.turnAudit;
    const silence = (0, __hordeExtractPorts___________________.companionCurrentSilence)(companion, timeline.messages, nowMs, experience);
    const dynamics = advanceCompanionHumanDynamics(companion, nowMs);
    const emotionState = advanceCompanionEmotionState(companion, nowMs);
    const expressedEmotions = companionExpressedEmotionVector(companion, emotionState);
    const sexuality = (0, __hordeExtractPorts___________________.companionSexualDecisionState)(companion, dynamics, nowMs);
    const embodimentProfile = (0, __hordeExtractPorts___________________.COMPANION_BODY) ? (0, __hordeExtractPorts___________________.COMPANION_BODY).normalizeProfile(companion.embodimentProfile) : null;
    const embodimentContext = embodimentProfile ? (0, __hordeExtractPorts___________________.COMPANION_BODY).contextSnapshot(embodimentProfile,companion.lifeProfile) : null;
    const cognitionProfile = (0, __hordeExtractPorts___________________.COMPANION_COGNITION) ? (0, __hordeExtractPorts___________________.COMPANION_COGNITION).normalizeProfile(companion.cognitionProfile) : null;
    const cognitionContext = cognitionProfile ? (0, __hordeExtractPorts___________________.COMPANION_COGNITION).contextSnapshot(cognitionProfile) : null;
    const mindProfile = (0, __hordeExtractPorts___________________.COMPANION_MIND) ? (0, __hordeExtractPorts___________________.COMPANION_MIND).normalizeProfile(companion.mindProfile) : null;
    const mindRuntime = (0, __hordeExtractPorts___________________.COMPANION_MIND) ? (0, __hordeExtractPorts___________________.COMPANION_MIND).normalizeRuntime(companion.mindRuntime, nowMs) : null;
    const mindAxes = mindProfile ? (0, __hordeExtractPorts___________________.COMPANION_MIND).resolvedAxes(mindProfile) : {};
    const mindModules = mindProfile ? mindProfile.presetMix.map(item => ({...item, preset:(0, __hordeExtractPorts___________________.COMPANION_MIND).PRESETS[item.id]})).filter(item => item.preset) : [];
    const mindPressures = mindRuntime?.activePressures || [];
    const mindMechanics = mindProfile ? (0, __hordeExtractPorts___________________.COMPANION_MIND).mechanics(mindProfile,mindRuntime,{now:nowMs,age:companionCurrentAge(companion),libidoEnabled:companionSexualSystemActive(companion)}) : null;
    const dominantMindAxes = Object.entries(mindAxes).sort((left,right)=>right[1]-left[1]).slice(0,6);
    const continuity = companionContinuity(companion);
    const activeBeliefs = continuity.beliefs.filter(item => item.status === 'active').slice(-12).reverse();
    const playerModel = continuity.playerModel.filter(item => item.status === 'active')
        .sort((left, right) => right.confidence - left.confidence).slice(0, 14);
    const activeBoundaries = continuity.boundaries.filter(item => item.status === 'active')
        .sort((left, right) => right.sensitivity - left.sensitivity).slice(0, 12);
    const truthLedger = continuity.truthLedger.slice(-10).reverse();
    const milestones = continuity.milestones.slice(-12).reverse();
    const activeIntentions = continuity.intentions.filter(item => ['planned', 'active', 'blocked'].includes(item.status))
        .sort((left, right) => right.priority - left.priority).slice(0, 12);
    const openThreads = continuity.openThreads.filter(item => item.status !== 'resolved')
        .sort((left, right) => right.salience - left.salience).slice(0, 12);
    const episodes = continuity.episodes.filter(item => item.status !== 'archived')
        .sort((left, right) => (right.importance - left.importance) || (right.updatedAt - left.updatedAt)).slice(0, 12);
    const inbox = timeline.messages.filter(message => message.role === 'user' && !message.invalidated).slice(-12).reverse();
    const bodyMeters = [
        ['Energy', dynamics.energy],
        ...(dynamics.sleep ? [['Sleep pressure', dynamics.sleep.pressure]] : []),
        ['Stress', dynamics.stress],
        ['Social need', dynamics.socialNeed],
        ['Anger', dynamics.anger],
        ['Intoxication', dynamics.intoxication],
        ['Restraint', dynamics.inhibition]
    ];
    const life = companionLifeState(companion, nowMs);
    const meter = (label, value, min = 0, max = 100) => {
        const amount = livingClamp(Number(value) || 0, min, max);
        // Signed relationship values show magnitude and colour, so neutral
        // zero does not misleadingly look half full.
        const percent = livingClamp(Math.abs(amount) / Math.max(Math.abs(min), max) * 100, 0, 100);
        return `<div class="companion-sim-meter"><span>${(0, __hordeExtractPorts___________________.escapeHTML)(label)}</span><div class="companion-sim-meter-track" role="meter" aria-label="${(0, __hordeExtractPorts___________________.escapeHTML)(label)}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${amount}"><span class="companion-sim-meter-fill${amount < 0 ? ' is-negative' : ''}" style="--meter-fill:${percent}%"></span></div><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(String(Math.round(amount)))}</strong></div>`;
    };
    const empty = text => `<div class="companion-sim-empty">${(0, __hordeExtractPorts___________________.escapeHTML)(text)}</div>`;
    const visibleFeelings = COMPANION_EMOTIONS
        .filter(emotion => expressedEmotions[emotion] >= 12)
        .sort((a, b) => expressedEmotions[b] - expressedEmotions[a])
        .slice(0, 3).map(emotion => `${emotion} ${Math.round(expressedEmotions[emotion])}`).join(' · ') || 'little visible emotion';
    content.innerHTML = `
        <nav class="companion-sim-tabs" aria-label="Connection and life sections">
            <button type="button" class="active" data-sim-tab="overview">Overview</button>
            <button type="button" data-sim-tab="feelings">Feelings</button>
            <button type="button" data-sim-tab="agency">Agency</button>
            <button type="button" data-sim-tab="activities">Activities</button>
            <button type="button" data-sim-tab="history">History &amp; media</button>
        </nav>
        <div class="companion-sim-panel active" data-sim-panel="overview">
            <section class="companion-sim-hero">
                <div><span>Right now</span><strong>${experience.realTimeLife ? (0, __hordeExtractPorts___________________.escapeHTML)(life.label) : 'Real-time life paused'}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(companion.currentLocationDetail || companion.locationLabel || 'Location not established')}</small></div>
                <div><span>Connection</span><strong>${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionRelationshipDescription)(companion.mood.relationship))}</strong><small>${silence.unanswered.shouldAcknowledgeSilence ? `Silence noticed · ${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionElapsedLabel)(silence.durationMs))}` : 'No unresolved silence'}</small></div>
                <div><span>Reply behavior</span><strong>${experience.replyDelays ? 'Natural timing' : 'Immediate replies'}</strong><small>${experience.allowNoReply ? 'May choose not to answer' : 'Always answers'}</small></div>
            </section>
            <div class="companion-sim-grid companion-sim-overview-grid">
                ${timeline.vh2&&typeof vh2SleepExplanation==='function'&&vh2SleepExplanation(companion,timeline.vh2)?`<p class="companion-sim-copy vh-sleep-explanation">${(0, __hordeExtractPorts___________________.escapeHTML)(vh2SleepExplanation(companion,timeline.vh2))}</p>`:''}
                <section class="companion-sim-card">
                    <div class="companion-sim-card-head"><div><span>Between you</span><h3>Relationship</h3></div><b>${Math.round(companion.mood.relationship)}</b></div>
                    <p class="companion-sim-copy">${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionRelationshipDescription)(companion.mood.relationship))}</p>
                    ${dimensions.map(([label, value, min, max]) => meter(label, value, min, max)).join('')}
                </section>
                <section class="companion-sim-card">
                    <div class="companion-sim-card-head"><div><span>Current context</span><h3>Life right now</h3></div><b>${experience.realTimeLife ? (0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, nowMs)) : 'Paused'}</b></div>
                    <dl class="companion-sim-facts">
                        <div><dt>Activity</dt><dd>${experience.realTimeLife ? (0, __hordeExtractPorts___________________.escapeHTML)(life.label) : 'Schedule is not gating chat'}</dd></div>
                        <div><dt>Place</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(companion.currentLocationDetail || companion.locationLabel || 'Not established')}</dd></div>
                        <div><dt>Outfit</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(companion.currentOutfit || 'Not established')}</dd></div>
                        <div><dt>Agency</dt><dd>${companion.initiativeMode === 'off' ? 'Only responds when messaged' : `May reach out first · ${(0, __hordeExtractPorts___________________.escapeHTML)(companion.initiativeMode)}`}</dd></div>
                    </dl>
                </section>
                <section class="companion-sim-card companion-sim-card-wide" data-body-diagnostics>
                    <div class="companion-sim-card-head"><div><span>Authored capability model</span><h3>Body, senses &amp; access</h3></div><b>${embodimentContext?.modules?.length||0} modules</b></div>
                    ${embodimentContext?.enabled?`<p class="companion-sim-copy">${embodimentContext.modules.map(item=>`${(0, __hordeExtractPorts___________________.escapeHTML)(item.label)} · impact ${Math.round(item.impact)}`).join(' · ')}</p><dl class="companion-sim-facts"><div><dt>Capabilities</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(embodimentContext.details.capabilities||embodimentContext.resolved.capabilities.join('; ')||'Use only creator-authored capabilities')}</dd></div><div><dt>Access</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(embodimentContext.details.accessNeeds||embodimentContext.resolved.supports.join('; ')||'No additional accommodation authored')}</dd></div><div><dt>Communication</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(embodimentContext.details.communication||embodimentContext.resolved.communication.join('; ')||'No alternate communication method authored')}</dd></div></dl>${embodimentContext.setupWarnings.length?`<div class="vh-body-warnings">${embodimentContext.setupWarnings.map(issue=>`<p class="vh-body-warning">${(0, __hordeExtractPorts___________________.escapeHTML)(issue)}</p>`).join('')}</div>`:'<p class="companion-sim-foot">No obvious conflict with authored activities or travel routes.</p>'}`:empty('No body, sensory, disability or access profile is configured.')}
                </section>
                <section class="companion-sim-card companion-sim-card-wide" data-cognition-diagnostics>
                    <div class="companion-sim-card-head"><div><span>Authored reasoning model</span><h3>Intelligence &amp; cognition</h3></div><b>${cognitionContext?.enabled?`${cognitionContext.iq} · ${(0, __hordeExtractPorts___________________.escapeHTML)(cognitionContext.label)}`:'Off'}</b></div>
                    ${cognitionContext?.enabled?`<p class="companion-sim-copy">The overall number is creator shorthand, not a clinical score. Specific dimensions control the actual characterization.</p>${Object.entries(cognitionContext.axes).map(([id,value])=>meter((0, __hordeExtractPorts___________________.COMPANION_COGNITION).AXES[id]?.label||id,value)).join('')}<dl class="companion-sim-facts"><div><dt>Expertise</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(cognitionContext.details.expertise||'No specialist knowledge authored')}</dd></div><div><dt>Knowledge gaps</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(cognitionContext.details.gaps||'No specific gaps authored')}</dd></div><div><dt>Learning</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(cognitionContext.details.learning||'No special learning pattern authored')}</dd></div><div><dt>Blind spots</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(cognitionContext.details.blindSpots||'No recurring reasoning error authored')}</dd></div><div><dt>Adaptive skills</dt><dd>${(0, __hordeExtractPorts___________________.escapeHTML)(cognitionContext.details.adaptiveSkills||'Independent from the IQ-style anchor')}</dd></div></dl><p class="companion-sim-foot">Planning reliability ${cognitionContext.mechanics.planningReliability}/100 · decision temperature ×${cognitionContext.mechanics.decisionTemperatureMultiplier.toFixed(2)} · response pace ×${cognitionContext.mechanics.replyMultiplier.toFixed(2)}</p>`:empty('No cognitive profile is configured. Personality, competence and authored knowledge still apply normally.')}
                </section>
                <section class="companion-sim-card">
                    <div class="companion-sim-card-head"><div><span>Behavioral pressure</span><h3>Human dynamics</h3></div><b>${Math.round(dynamics.energy)}% energy</b></div>
                    ${bodyMeters.map(([label, value]) => meter(label, value)).join('')}
                    <p class="companion-sim-foot">${dynamics.cooldownUntil > nowMs
                        ? `Cooling off until ${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, dynamics.cooldownUntil))}`
                        : `No active cool-off · ${(0, __hordeExtractPorts___________________.escapeHTML)(companion.regulationProfile)} regulation`}</p>
                </section>
                <section class="companion-sim-card">
                    <div class="companion-sim-card-head"><div><span>Follow-through</span><h3>Pending promises</h3></div><b>${pending.length}</b></div>
                    <div class="companion-sim-list">${pending.length ? pending.slice(-5).map(item =>
                        `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.text)}</strong><small>${item.dueAt ? (0, __hordeExtractPorts___________________.escapeHTML)(new Date(item.dueAt).toLocaleString()) : (0, __hordeExtractPorts___________________.escapeHTML)(item.medium)}</small></article>`
                    ).join('') : empty('Nothing currently promised.')}</div>
                </section>
            </div>
        </div>
        <div class="companion-sim-panel" data-sim-panel="activities">
            <section class="companion-sim-card">
                <div class="companion-sim-card-head"><div><span>Intentions in progress</span><h3>Activities &amp; goals</h3></div></div>
                <p>Daily opportunities, needs and promises compete for free time. Activities pause for obligations and retain progress. Completing them changes energy, stress, supplies, and remembered events.</p>
                <label for="vh-activity-kind">Add a personal goal</label>
                <select id="vh-activity-kind" class="form-select"><option value="recovery">Rest and recover</option><option value="meal">Prepare and eat a meal</option><option value="focus">Make progress on a personal task</option><option value="leisure">Enjoy a personal interest</option></select>
                <label for="vh-activity-label">Personal task to focus on (optional)</label><input id="vh-activity-label" class="form-input" maxlength="160" placeholder="For example, drafting an essay">
                <button type="button" class="btn btn-secondary" id="vh-add-activity">Add goal</button>
                <div class="companion-sim-list">${(companion.lifeRuntime?.activities?.goals || []).slice().reverse().map(goal => {
                    const total = goal.steps.reduce((sum, step) => sum + step.durationMs, 0);
                    const progress = goal.steps.reduce((sum, step) => sum + Math.min(step.durationMs, step.progressMs), 0);
                    return `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(goal.label)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(goal.status)} · ${Math.round(progress / total * 100)}% · ${(0, __hordeExtractPorts___________________.escapeHTML)(goal.reason)}</small>${!['completed', 'abandoned'].includes(goal.status) ? `<button type="button" class="btn btn-secondary" data-abandon-goal="${(0, __hordeExtractPorts___________________.escapeHTML)(goal.id)}">Abandon goal</button>` : ''}</article>`;
                }).join('') || empty('No executable goals yet.')}</div>
                <p class="companion-sim-foot">Meal activities track abstract ingredients and meals. Shopping currently models time and effort; money and travel routes are not simulated here.</p>
            </section>
        </div>
        <div class="companion-sim-panel" data-sim-panel="feelings">
            <section class="companion-sim-emotion-summary"><span>Emotional read</span><strong>${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionEmotionSummary)(companion, nowMs))}</strong><small>Visible: ${(0, __hordeExtractPorts___________________.escapeHTML)(visibleFeelings)} · masking ${Math.round(emotionState.masking)}/100</small></section>
            <div class="companion-sim-grid">
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Private state</span><h3>Felt internally</h3></div></div>${COMPANION_EMOTIONS.map(emotion => meter((0, __hordeExtractPorts___________________.companionEmotionIntensityLabel)(emotion, emotionState.felt[emotion]), emotionState.felt[emotion])).join('')}</section>
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Directed at you</span><h3>Toward the player</h3></div></div>${COMPANION_EMOTIONS.map(emotion => meter(emotion, emotionState.towardPlayer[emotion])).join('')}</section>
                <section class="companion-sim-card companion-sim-card-wide" data-mind-diagnostics><div class="companion-sim-card-head"><div><span>Private mechanical trace</span><h3>Mind pressures</h3></div><b>${mindPressures.length} active</b></div>
                    <p class="companion-sim-copy">${mindModules.length ? `Mix: ${mindModules.map(item=>`${(0, __hordeExtractPorts___________________.escapeHTML)(item.preset.label)} ${Math.round(item.intensity)}/100`).join(' · ')}` : 'No authored mind modules. Ordinary emotional and personality systems remain active.'}</p>
                    <div class="companion-sim-list">${mindPressures.length ? mindPressures.slice().reverse().map(item=>`<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.label)} · ${Math.round(item.activation)}/100 ${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.COMPANION_MIND).EFFECTS[item.effect]||item.effect)}</strong><p>${(0, __hordeExtractPorts___________________.escapeHTML)(item.urge||'Pressure is present; expression remains undecided.')}</p><small>Active until ${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionTimestampLabel)(companion,item.expiresAt))}${item.aftermath?` · aftermath: ${(0, __hordeExtractPorts___________________.escapeHTML)(item.aftermath)}`:''}</small></article>`).join('') : empty('No configured cue pressure is active right now.')}</div>
                    ${mindMechanics?.notes.length?`<details class="companion-sim-advanced"><summary>Continuous simulation effects</summary><div class="companion-sim-list">${mindMechanics.notes.map(note=>`<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(note)}</strong></article>`).join('')}</div><p class="companion-sim-foot">Outreach ×${mindMechanics.initiativeMultiplier.toFixed(2)} · reply timing ×${mindMechanics.replyMultiplier.toFixed(2)} · activity preferences are applied only to authored feasible choices.</p></details>`:''}
                    ${mindProfile?.enabled ? `<details class="companion-sim-advanced"><summary>Resolved behavioral tendencies</summary>${dominantMindAxes.map(([id,value])=>meter((0, __hordeExtractPorts___________________.COMPANION_MIND).AXES[id]||id,value)).join('')}<p class="companion-sim-foot">Pressure is not a command. Restraint, empathy, values, boundaries and consequences can redirect or resist it.</p></details>` : ''}
                </section>
                <details class="companion-sim-card companion-sim-advanced"><summary>How their emotions are processed</summary><p>${(0, __hordeExtractPorts___________________.escapeHTML)(companion.emotionExpression)} expression · ${(0, __hordeExtractPorts___________________.escapeHTML)(companion.ruminationStyle)} rumination · ${(0, __hordeExtractPorts___________________.escapeHTML)(companion.reactionTiming)} reactions · ${(0, __hordeExtractPorts___________________.escapeHTML)(companion.emotionalGranularity)} granularity.</p>${emotionState.lastAppraisal.summary ? `<p><strong>Last appraisal:</strong> ${(0, __hordeExtractPorts___________________.escapeHTML)(emotionState.lastAppraisal.summary)}</p>` : '<p>No structured appraisal yet.</p>'}</details>
                <details class="companion-sim-card companion-sim-advanced"><summary>Adult desire diagnostics</summary>${sexuality.enabled ? `<p>Desire is separate from trust and never implies consent or action.</p>${[['Drive',sexuality.desire],['Arousal',sexuality.arousal],['Frustration',sexuality.frustration],['Expression impulse',sexuality.impulse],['Afterglow',dynamics.postIntimacyCalm]].map(([label,value]) => meter(label,value)).join('')}` : '<p>Adult desire simulation is disabled for this human.</p>'}</details>
            </div>
        </div>
        <div class="companion-sim-panel" data-sim-panel="agency">
            <section class="companion-agency-why">
                <div><span>Private decision trace</span><h3>${continuity.conversationGoal?.type ? `Goal: ${(0, __hordeExtractPorts___________________.escapeHTML)(continuity.conversationGoal.type.replaceAll('_', ' '))}` : 'Why they did that'}</h3></div>
                ${continuity.lastDecision.createdAt ? `<strong>${(0, __hordeExtractPorts___________________.escapeHTML)(continuity.lastDecision.decision || 'No visible action')}</strong>
                    <p>${continuity.conversationGoal?.objective ? `<b>Objective:</b> ${(0, __hordeExtractPorts___________________.escapeHTML)(continuity.conversationGoal.objective)}<br>` : ''}${continuity.lastDecision.perceived ? `<b>Perceived:</b> ${(0, __hordeExtractPorts___________________.escapeHTML)(continuity.lastDecision.perceived)}<br>` : ''}${continuity.lastDecision.interpretation ? `<b>Interpreted:</b> ${(0, __hordeExtractPorts___________________.escapeHTML)(continuity.lastDecision.interpretation)} <em>${Math.round(continuity.lastDecision.confidence)}% confidence</em>` : 'No private interpretation was recorded.'}</p>
                    <div class="companion-agency-pressure-list">${continuity.lastDecision.pressures.length ? continuity.lastDecision.pressures.map(item => `<span>${(0, __hordeExtractPorts___________________.escapeHTML)(item)}</span>`).join('') : '<span>No strong competing pressure</span>'}</div>
                    <small>${(0, __hordeExtractPorts___________________.escapeHTML)(continuity.lastDecision.source)} decision · ${(0, __hordeExtractPorts___________________.escapeHTML)(new Date(continuity.lastDecision.createdAt).toLocaleString())}</small>`
                    : empty('No decision trace exists yet. It will appear when they receive, read, answer, ignore or initiate contact.')}
            </section>
            <div class="companion-sim-grid companion-agency-grid">
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Perception boundary</span><h3>Inbox</h3></div><b>${inbox.length}</b></div><div class="companion-sim-list companion-inbox-list">${inbox.length ? inbox.map(message => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(String(message.text || `[${message.type}]`).slice(0, 180))}</strong><small><span class="companion-inbox-state ${(0, __hordeExtractPorts___________________.escapeHTML)(message.deliveryState || 'sent')}">${(0, __hordeExtractPorts___________________.escapeHTML)(message.deliveryState || 'sent')}</span> · sent ${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, message.timestamp))}${message.readAt ? ` · seen ${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, message.readAt))}` : ''}</small></article>`).join('') : empty('No player messages in this timeline.')}</div></section>
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Fallible interpretations</span><h3>Beliefs</h3></div><b>${activeBeliefs.length}</b></div><div class="companion-sim-list">${activeBeliefs.length ? activeBeliefs.map(item => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.proposition)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(item.subject)} · ${Math.round(item.confidence)}% confidence${item.basis ? ` · ${(0, __hordeExtractPorts___________________.escapeHTML)(item.basis)}` : ''}</small></article>`).join('') : empty('No private beliefs established yet.')}</div></section>
                <section class="companion-sim-card companion-sim-card-wide"><div class="companion-sim-card-head"><div><span>Claims are not proof</span><h3>Model of the player</h3></div><b>${playerModel.length}</b></div><div class="companion-sim-list">${playerModel.length ? playerModel.map(item => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.statement)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(item.kind.replaceAll('_', ' '))} · source ${(0, __hordeExtractPorts___________________.escapeHTML)(item.source.replaceAll('_', ' '))} · ${Math.round(item.confidence)}% confidence</small></article>`).join('') : empty('They have not formed a durable model of the player yet.')}</div></section>
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Interaction history</span><h3>Boundaries</h3></div><b>${activeBoundaries.length}</b></div><div class="companion-sim-list">${activeBoundaries.length ? activeBoundaries.map(item => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.topic)} · ${(0, __hordeExtractPorts___________________.escapeHTML)(item.strength)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(item.rule)}<br>tested ${item.tests} · respected ${item.respected} · violated ${item.violated}</small></article>`).join('') : empty('No interaction-specific boundaries recorded yet.')}</div></section>
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Private continuity</span><h3>Truth &amp; disclosure</h3></div><b>${truthLedger.length}</b></div><div class="companion-sim-list">${truthLedger.length ? truthLedger.map(item => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.truth)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(item.disclosure)}${item.toldPlayer ? `<br>Told player: ${(0, __hordeExtractPorts___________________.escapeHTML)(item.toldPlayer)}` : ''}${item.coverStory ? `<br>Cover story: ${(0, __hordeExtractPorts___________________.escapeHTML)(item.coverStory)}` : ''}</small></article>`).join('') : empty('No truth/cover-story split has been recorded.')}</div></section>
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Plans, not facts</span><h3>Intentions</h3></div><b>${activeIntentions.length}</b></div><div class="companion-sim-list">${activeIntentions.length ? activeIntentions.map(item => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.action)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(item.status)} · priority ${Math.round(item.priority)}${item.dueAt ? ` · due ${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, item.dueAt))}` : ''}${item.reason ? `<br>${(0, __hordeExtractPorts___________________.escapeHTML)(item.reason)}` : ''}</small></article>`).join('') : empty('No active private intentions.')}</div></section>
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Still unresolved</span><h3>Open threads</h3></div><b>${openThreads.length}</b></div><div class="companion-sim-list">${openThreads.length ? openThreads.map(item => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.topic)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(item.status)} · salience ${Math.round(item.salience)}${item.stakes ? `<br>${(0, __hordeExtractPorts___________________.escapeHTML)(item.stakes)}` : ''}</small></article>`).join('') : empty('No unresolved private threads.')}</div></section>
                <section class="companion-sim-card companion-sim-card-wide"><div class="companion-sim-card-head"><div><span>Experience, not transcript</span><h3>Autobiographical episodes</h3></div><b>${episodes.length}</b></div><div class="companion-sim-list companion-episode-list">${episodes.length ? episodes.map(item => `<article><div><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.title)}</strong><p>${(0, __hordeExtractPorts___________________.escapeHTML)(item.summary)}</p><small>${item.emotionalMeaning ? `${(0, __hordeExtractPorts___________________.escapeHTML)(item.emotionalMeaning)}<br>` : ''}${(0, __hordeExtractPorts___________________.escapeHTML)(item.status)} · importance ${Math.round(item.importance)}/100${item.emotionalTone ? ` · ${(0, __hordeExtractPorts___________________.escapeHTML)(item.emotionalTone)}` : ''} · ${(0, __hordeExtractPorts___________________.escapeHTML)(new Date(item.createdAt).toLocaleString())}</small></div></article>`).join('') : empty('Significant shared experiences will form here naturally.')}</div></section>
                <section class="companion-sim-card companion-sim-card-wide"><div class="companion-sim-card-head"><div><span>Relationship landmarks</span><h3>Milestones</h3></div><b>${milestones.length}</b></div><div class="companion-sim-list">${milestones.length ? milestones.map(item => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.type.replaceAll('_', ' '))}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(item.summary)} · ${(0, __hordeExtractPorts___________________.escapeHTML)(new Date(item.createdAt).toLocaleString())}</small></article>`).join('') : empty('No firsts, ruptures or repairs have been recorded yet.')}</div></section>
                <section class="companion-sim-card companion-sim-card-wide"><div class="companion-sim-card-head"><div><span>Canonical chain</span><h3>Perception &amp; action ledger</h3></div><b>${continuity.eventLedger.length}</b></div><div class="companion-agency-ledger">${continuity.eventLedger.length ? continuity.eventLedger.slice(-30).reverse().map(item => `<article><span>${(0, __hordeExtractPorts___________________.escapeHTML)(item.type.replaceAll('_', ' '))}</span><div><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(item.summary)}</strong>${item.interpretation ? `<p>${(0, __hordeExtractPorts___________________.escapeHTML)(item.interpretation)} · ${Math.round(item.certainty)}% confidence</p>` : ''}<small>${(0, __hordeExtractPorts___________________.escapeHTML)(new Date(item.createdAt).toLocaleString())}</small></div></article>`).join('') : empty('The continuity ledger is empty.')}</div></section>
            </div>
        </div>
        <div class="companion-sim-panel" data-sim-panel="history">
            <div class="companion-sim-grid">
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Recent canon</span><h3>Life events</h3></div><b>${companion.lifeEvents.length}</b></div><div class="companion-sim-list">${companion.lifeEvents.length ? companion.lifeEvents.slice(-10).reverse().map(event => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(event.text)}</strong><small>${(0, __hordeExtractPorts___________________.escapeHTML)(new Date(event.createdAt).toLocaleString())}</small></article>`).join('') : empty('No personal events have become canon yet.')}</div></section>
                <section class="companion-sim-card"><div class="companion-sim-card-head"><div><span>Long term</span><h3>Durable memories</h3></div><b>${companion.memory.longTerm.length}</b></div><div class="companion-sim-list">${companion.memory.longTerm.length ? companion.memory.longTerm.slice(-10).reverse().map(memory => `<article><strong>${(0, __hordeExtractPorts___________________.escapeHTML)(memory.text)}</strong></article>`).join('') : empty('Nothing durable remembered yet.')}</div></section>
                <section class="companion-sim-card companion-sim-card-wide"><div class="companion-sim-card-head"><div><span>This timeline</span><h3>Shared media &amp; calls</h3></div><b>${media.length}</b></div><div class="companion-media-strip">${media.length ? media.slice(-12).map(message => message.type === 'photo' ? `<img src="${(0, __hordeExtractPorts___________________.escapeHTML)(message.photo)}" alt="Shared photo">` : `<span>${message.type === 'voice' ? '🎙 Voice note' : '☎ Call'}</span>`).join('') : empty('No shared media or calls in this timeline.')}</div><p class="companion-sim-foot">${companion.usage.textTurns} turns · ${companion.usage.photosGenerated} photos · ${companion.usage.voiceNotesGenerated} voice notes · ${companion.usage.videosGenerated || 0} clips · ${companion.usage.callsCompleted} calls${latestAudit ? ` · last receipt ${(0, __hordeExtractPorts___________________.escapeHTML)(latestAudit.source)}` : ''}</p></section>
            </div>
        </div>`;
    content.querySelectorAll('[data-sim-tab]').forEach(button => {
        button.onclick = () => {
            content.querySelectorAll('[data-sim-tab]').forEach(item => item.classList.toggle('active', item === button));
            content.querySelectorAll('[data-sim-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.simPanel === button.dataset.simTab));
        };
    });
    const reopenActivities = () => {
        (0, __hordeExtractPorts___________________.openCompanionSimulationDetails)();
        document.querySelector('[data-sim-tab="activities"]')?.click();
    };
    content.querySelector('#vh-add-activity').onclick = async () => {
        const kind = content.querySelector('#vh-activity-kind').value;
        companion.lifeRuntime.activities ||= VHActivityEngine.normalize();
        const goal = VHActivityEngine.addGoal(companion.lifeRuntime.activities, kind, livingId('vh_goal', `${companion.id}|${Date.now()}|${Math.random()}`), Date.now(), content.querySelector('#vh-activity-label').value);
        if (!goal) return (0, __hordeExtractPorts___________________.showToast)('Finish or abandon an existing goal before adding another.', 'info');
        (0, __hordeExtractPorts___________________.persistCompanionRuntime)(companion);
        await (0, __hordeExtractPorts___________________.saveState)();
        reopenActivities();
    };
    content.querySelectorAll('[data-abandon-goal]').forEach(button => { button.onclick = async () => {
        const goal = companion.lifeRuntime.activities.goals.find(item => item.id === button.dataset.abandonGoal);
        if (!goal || ['completed', 'abandoned'].includes(goal.status)) return;
        goal.status = 'abandoned'; goal.reason = 'This goal was withdrawn.';
        companionRecordContinuityEvent(companion, { type: 'life_event', summary: `Abandoned ${goal.label}.`, createdAt: Date.now(), perceivedAt: Date.now() });
        (0, __hordeExtractPorts___________________.persistCompanionRuntime)(companion); await (0, __hordeExtractPorts___________________.saveState)(); reopenActivities();
    }; });
    const overlay = document.getElementById('companion-simulation-overlay');
    overlay.classList.remove('hidden');
    overlay.onclick = event => { if (event.target === overlay) overlay.classList.add('hidden'); };
    overlay.onkeydown = event => {
        if (event.key === 'Escape') overlay.classList.add('hidden');
    };
    document.getElementById('close-companion-simulation-btn')?.focus({ preventScroll: true });
}

function closeCompanionThreadMenu() {
    document.querySelector('.companion-thread-menu')?.removeAttribute('open');
}

function setupCompanionTimelineControls() {
    const select = document.getElementById('companion-timeline-select');
    const saveExperience = async nextValue => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        const timeline = companion && (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
        if (!timeline) return;
        if(timeline.vh2)return (0, __hordeExtractPorts___________________.showToast)('VH2 attention uses the persistent life state.','info');
        const previous = (0, __hordeExtractPorts___________________.normalizeCompanionChatExperience)(timeline.experience);
        timeline.experience = (0, __hordeExtractPorts___________________.normalizeCompanionChatExperience)(nextValue);
        (0, __hordeExtractPorts___________________.reconcileCompanionExperienceMessages)(timeline, previous, timeline.experience);
        timeline.updatedAt = Date.now();
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
        (0, __hordeExtractPorts___________________.processCompanionAgency)().catch(error =>
            console.error('Could not apply chat immersion preference:', error));
    };
    const readExperienceControls = () => ({
        realTimeLife: document.getElementById('cc-real-time-life')?.checked !== false,
        replyDelays: document.getElementById('cc-reply-delays')?.checked !== false,
        allowNoReply: document.getElementById('cc-allow-no-reply')?.checked !== false,
        silenceConsequences: document.getElementById('cc-silence-consequences')?.checked !== false,
        replyBursts: document.getElementById('cc-reply-bursts')?.checked !== false
    });
    ['cc-real-time-life', 'cc-reply-delays', 'cc-allow-no-reply', 'cc-silence-consequences', 'cc-reply-bursts'].forEach(id => {
        document.getElementById(id).onchange = () => saveExperience(readExperienceControls());
    });
    document.querySelectorAll('[data-companion-immersion-preset]').forEach(button => {
        button.onclick = () => saveExperience((0, __hordeExtractPorts___________________.companionExperiencePreset)(button.dataset.companionImmersionPreset));
    });
    select.onchange = async event => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        if (!companion) return;
        if (!(0, __hordeExtractPorts___________________.activateCompanionTimeline)(companion.id, event.target.value)) {
            (0, __hordeExtractPorts___________________.renderCompanionTimelineControls)(companion);
            return;
        }
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
        const timeline = (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
        (0, __hordeExtractPorts___________________.showToast)(`Switched to “${timeline.name}” · ${timeline.messages.length} messages`, 'success');
    };
    document.getElementById('companion-new-timeline-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        if ((0, __hordeExtractPorts___________________.companionTimelineBusy)(companion)) return;
        if (!companion) return;
        if((0, __hordeExtractPorts___________________.ensureCompanionTimelineStore)(companion.id).sessions.some(t=>t.vh2?.worldId))return vh2NewConversationDialog(companion);
        const store = (0, __hordeExtractPorts___________________.ensureCompanionTimelineStore)(companion.id);
        const name = prompt('Name this fresh timeline:', `Timeline ${store.sessions.length + 1}`);
        if (name === null) return;
        (0, __hordeExtractPorts___________________.createCompanionTimeline)(companion, { name: name.trim() || `Timeline ${store.sessions.length + 1}` });
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
        (0, __hordeExtractPorts___________________.showToast)('Fresh timeline started from the authored relationship.', 'success');
    };
    document.getElementById('companion-fork-timeline-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        if ((0, __hordeExtractPorts___________________.companionTimelineBusy)(companion)) return;
        const current = companion && (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
        if (!companion || !current) return;
        const name = prompt('Name this fork:', `Fork of ${current.name}`);
        if (name === null) return;
        (0, __hordeExtractPorts___________________.createCompanionTimeline)(companion, { fork: true, name: name.trim() || `Fork of ${current.name}` });
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
        (0, __hordeExtractPorts___________________.showToast)('Timeline forked with its current memories and relationship.', 'success');
    };
    document.getElementById('companion-rename-timeline-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        const timeline = companion && (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
        if (!timeline) return;
        if(timeline.vh2)return vh2ConversationActionDialog(companion,'rename');
        const name = prompt(timeline.vh2 ? 'Rename chat:' : 'Rename timeline:', timeline.name);
        if (!name?.trim()) return;
        timeline.name = name.trim().slice(0, 100);
        timeline.updatedAt = Date.now();
        (0, __hordeExtractPorts___________________.closeCompanionThreadMenu)();
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionTimelineControls)(companion);
    };
    document.getElementById('companion-clear-timeline-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        if((0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id)?.vh2)return vh2ConversationActionDialog(companion,'clear');
        if ((0, __hordeExtractPorts___________________.companionTimelineBusy)(companion)) return;
        const timeline = companion && (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
        if (!timeline || !confirm('Clear this conversation but keep its current relationship, mood and memories?')) return;
        timeline.messages.length = 0;
        companion.memory.consolidatedThroughIndex = 0;
        (0, __hordeExtractPorts___________________.persistCompanionRuntime)(companion);
        (0, __hordeExtractPorts___________________.closeCompanionThreadMenu)();
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
    };
    document.getElementById('companion-reset-timeline-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        if((0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id)?.vh2)return vh2ConversationActionDialog(companion,'reset');
        if ((0, __hordeExtractPorts___________________.companionTimelineBusy)(companion)) return;
        const timeline = companion && (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
        if (!timeline || !confirm('Reset this timeline completely to the authored starting relationship? Messages, memories, wounds and live relationship changes will be removed.')) return;
        timeline.messages.length = 0;
        timeline.runtime = (0, __hordeExtractPorts___________________.freshCompanionRuntime)(companion);
        (0, __hordeExtractPorts___________________.applyCompanionRuntime)(companion, timeline.runtime);
        (0, __hordeExtractPorts___________________.closeCompanionThreadMenu)();
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
        (0, __hordeExtractPorts___________________.showToast)('Timeline reset to its authored starting state.', 'success');
    };
    document.getElementById('companion-delete-timeline-btn').onclick = async () => {
        const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
        if ((0, __hordeExtractPorts___________________.companionTimelineBusy)(companion)) return;
        const store = companion && (0, __hordeExtractPorts___________________.ensureCompanionTimelineStore)(companion.id);
        const current = companion && (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
        if (!store || !current) return;
        if(current.vh2)return vh2ConversationActionDialog(companion,'delete');
        if (store.sessions.length === 1) return (0, __hordeExtractPorts___________________.showToast)('A virtual human must keep at least one timeline. Reset it instead.', 'info');
        if (!confirm(`Delete timeline “${current.name}”?`)) return;
        store.sessions = store.sessions.filter(session => session.id !== current.id);
        store.activeSessionId = store.sessions[0].id;
        (0, __hordeExtractPorts___________________.activateCompanionTimeline)(companion.id, store.activeSessionId);
        (0, __hordeExtractPorts___________________.closeCompanionThreadMenu)();
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
    };
    document.getElementById('companion-reroll-btn').onclick = (0, __hordeExtractPorts___________________.rerollLastCompanionReply);
}

function companionClockParts(atMs, companion = null) {
    if (companionUsesFixedTimezoneOffset(companion)) {
        const shifted = companionFixedOffsetDate(companion, atMs);
        return {
            time: shifted.toLocaleTimeString([], { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }),
            day: shifted.toLocaleDateString([], { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }),
            dateKey: shifted.toISOString().slice(0, 10)
        };
    }
    const date = new Date(atMs);
    const options = companion?.timezone ? { timeZone: companion.timezone } : {};
    try {
        return {
            time: date.toLocaleTimeString([], { ...options, hour: 'numeric', minute: '2-digit' }),
            day: date.toLocaleDateString([], { ...options, weekday: 'short', month: 'short', day: 'numeric' }),
            dateKey: date.toLocaleDateString('en-CA', { ...options, year: 'numeric', month: '2-digit', day: '2-digit' })
        };
    } catch (error) {
        // Invalid author-entered timezone: remain usable and fall back locally.
    }
    return {
        time: date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        day: date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
        dateKey: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    };
}

function companionLinksHTML(links) {
    return (Array.isArray(links) ? links : []).map(link => {
        let host = '';
        try { host = new URL(link.url).hostname.replace(/^www\./, ''); } catch (error) { return ''; }
        const icon = link.mediaType === 'video' ? '▶' : link.mediaType === 'meme' ? '◫' : link.mediaType === 'article' ? '▤' : '↗';
        return `<a class="companion-link-card" href="${(0, __hordeExtractPorts___________________.escapeHTML)(link.url)}" target="_blank" rel="noopener noreferrer">
            <strong>${icon} ${(0, __hordeExtractPorts___________________.escapeHTML)(link.title || host)}</strong>
            <span>${(0, __hordeExtractPorts___________________.escapeHTML)(host)}</span>
        </a>`;
    }).join('');
}

function companionBubbleHTML(companion, message) {
    const links = (0, __hordeExtractPorts___________________.companionLinksHTML)(message.links);
    if (message.protocolLeak) {
        return `<div class="companion-bubble companion-bubble-recovery" role="alert">
            <strong>Broken model output blocked</strong>
            <span>${(0, __hordeExtractPorts___________________.escapeHTML)(message.generationError || 'A private engine receipt was kept out of the conversation.')}</span>
            <button class="tool-btn" type="button" data-repair-companion-reply="${(0, __hordeExtractPorts___________________.escapeHTML)(message.id)}">Regenerate reply</button>
        </div>`;
    }
    if (message.type === 'photo') {
        const selection=message.referenceSelection;
        const selectionNote=message.photo&&selection?.omitted?.length
            ? `<details class="form-hint"><summary>ComfyUI attached ${selection.attached.length} of ${selection.attached.length+selection.omitted.length} references</summary><p>Attached: ${(0, __hordeExtractPorts___________________.escapeHTML)(selection.attached.join(' · '))}</p><p>Not attached: ${(0, __hordeExtractPorts___________________.escapeHTML)(selection.omitted.join(' · '))}</p></details>` : '';
        return `<div class="companion-bubble companion-bubble-photo">
            ${message.pending ? `<div class="form-hint">📷 sending a photo…</div>`
                : message.photo ? `<img src="${(0, __hordeExtractPorts___________________.escapeHTML)(message.photo)}" data-companion-photo="${(0, __hordeExtractPorts___________________.escapeHTML)(message.id)}" alt="${message.role === 'user' ? 'Photo sent by the player' : `Photo from ${(0, __hordeExtractPorts___________________.escapeHTML)(companion.name || 'virtual human')}`}">${message.text ? `<div class="companion-photo-caption">${(0, __hordeExtractPorts___________________.escapeHTML)(message.text)}</div>` : ''}`
                : `<div class="form-hint">⚠ photo failed to send${message.generationError ? ` · ${(0, __hordeExtractPorts___________________.escapeHTML)(message.generationError)}` : ''}</div>
                   <button class="tool-btn" type="button" data-retry-photo="${(0, __hordeExtractPorts___________________.escapeHTML)(message.id)}">Retry photo</button>`}
            ${selectionNote}${links}
        </div>`;
    }
    if (message.type === 'voice') {
        return `<div class="companion-bubble companion-bubble-voice">
            <button class="companion-voice-play-btn" data-play-voice="${(0, __hordeExtractPorts___________________.escapeHTML)(message.id)}">▶</button>
            <span>🎙 voice note · ${Math.max(1, Math.round(message.text.split(/\s+/).length / 2.5))}s</span>
        </div>`;
    }
    return `<div class="companion-bubble">${message.text ? (0, __hordeExtractPorts___________________.escapeHTML)(message.text) : ''}${links}</div>`;
}

function companionClipCountLabel(value) {
    const count = Math.max(0, Number(value) || 0);
    if (count >= 1000000) return `${(count / 1000000).toFixed(count >= 10000000 ? 0 : 1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`;
    return String(count);
}

function bindCompanionClipViewer(companion, content, readyJobs) {
    const feed = content.querySelector('.companion-clips-feed');
    if (!feed) return;
    const cards = [...feed.querySelectorAll('.companion-clip-card.ready')];
    const videos = cards.map(card => card.querySelector('video')).filter(Boolean);
    let activeCard = cards[0] || null;
    let soundOn = false;

    const setPlaying = async (card, shouldPlay = true) => {
        if (!card) return;
        activeCard = card;
        cards.forEach(item => item.classList.toggle('is-active', item === card));
        videos.forEach(video => {
            video.muted = !soundOn;
            if (video !== card.querySelector('video')) video.pause();
        });
        const video = card.querySelector('video');
        if (!video) return;
        card.querySelector('[data-clip-sound]')?.classList.toggle('sound-on', soundOn);
        card.querySelector('[data-clip-sound]')?.setAttribute('aria-label', soundOn ? 'Mute clip' : 'Unmute clip');
        card.querySelector('[data-clip-sound]')?.replaceChildren(document.createTextNode(soundOn ? '🔊' : '🔇'));
        if (!shouldPlay) {
            video.pause();
        } else if (video.paused) {
            try { await video.play(); } catch (_) { card.classList.add('needs-play'); }
        }
    };

    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
        const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.intersectionRatio >= .62) setPlaying(visible.target);
    }, { root: feed, threshold: [.2, .62, .9] }) : null;
    cards.forEach(card => observer?.observe(card));

    cards.forEach((card, index) => {
        const video = card.querySelector('video');
        const job = readyJobs.find(item => item.id === card.dataset.clipJob);
        if (!video || !job) return;
        const updateProgress = () => {
            const ratio = video.duration ? video.currentTime / video.duration : 0;
            const bar = card.querySelector('[data-clip-playback-progress]');
            if (bar) bar.style.width = `${livingClamp(ratio * 100, 0, 100)}%`;
            const time = card.querySelector('[data-clip-time]');
            if (time) time.textContent = `${Math.floor(video.currentTime / 60)}:${String(Math.floor(video.currentTime % 60)).padStart(2, '0')}`;
        };
        video.addEventListener('timeupdate', updateProgress);
        video.addEventListener('playing', () => card.classList.remove('needs-play', 'is-buffering'));
        video.addEventListener('waiting', () => card.classList.add('is-buffering'));
        video.addEventListener('canplay', () => card.classList.remove('is-buffering'));
        video.addEventListener('error', () => {
            card.classList.remove('is-buffering', 'needs-play');
            card.classList.add('media-unavailable');
            card.querySelector('[data-clip-video-slot]')?.insertAdjacentHTML('beforeend', '<div class="companion-media-error"><strong>Clip unavailable</strong><span>This media file could not be loaded.</span></div>');
        }, { once: true });
        video.addEventListener('ended', () => {
            video.currentTime = 0;
            if (card === activeCard) setPlaying(card);
        });
        video.addEventListener('pause', () => { if (!video.ended) card.classList.add('needs-play'); });
        card.querySelector('[data-clip-toggle-play]')?.addEventListener('click', () => {
            if (video.paused) setPlaying(card); else video.pause();
        });
        card.querySelector('[data-clip-sound]')?.addEventListener('click', event => {
            event.stopPropagation(); soundOn = !soundOn; setPlaying(card, !video.paused);
        });
        card.querySelector('[data-clip-like]')?.addEventListener('click', async event => {
            event.stopPropagation();
            job.likedByPlayer = !job.likedByPlayer;
            const button = event.currentTarget;
            button.classList.toggle('liked', job.likedByPlayer);
            button.setAttribute('aria-label', job.likedByPlayer ? 'Unlike clip' : 'Like clip');
            button.querySelector('b').textContent = job.likedByPlayer ? '♥' : '♡';
            button.querySelector('span').textContent = (0, __hordeExtractPorts___________________.companionClipCountLabel)(job.likeCount + (job.likedByPlayer ? 1 : 0));
            companion.socialRelationship.engagement = livingClamp(companion.socialRelationship.engagement + (job.likedByPlayer ? 1 : -1), 0, 100);
            (0, __hordeExtractPorts___________________.recordCompanionSocialInteraction)(companion, {
                id: job.id, text: job.caption || job.concept || 'video clip'
            }, job.likedByPlayer ? 'liked' : 'unliked');
            (0, __hordeExtractPorts___________________.persistCompanionRuntime)(companion); await (0, __hordeExtractPorts___________________.saveState)();
        });
        card.querySelector('[data-clip-prev]')?.addEventListener('click', () => cards[Math.max(0, index - 1)]?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        card.querySelector('[data-clip-next]')?.addEventListener('click', () => cards[Math.min(cards.length - 1, index + 1)]?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    });
    feed.addEventListener('keydown', event => {
        const index = Math.max(0, cards.indexOf(activeCard));
        if (event.key === 'ArrowDown') {
            event.preventDefault(); cards[Math.min(cards.length - 1, index + 1)]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (event.key === 'ArrowUp') {
            event.preventDefault(); cards[Math.max(0, index - 1)]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (event.key === ' ') {
            event.preventDefault();
            const video = activeCard?.querySelector('video');
            if (video?.paused) setPlaying(activeCard); else video?.pause();
        }
    });
    if (cards[0]) setPlaying(cards[0]);
}

function companionDeliveryHTML(message, companion) {
    if (message.role !== 'user') return '';
    const stateLabel = message.deliveryState || 'sent';
    if (stateLabel === 'failed') {
        const detail = 'Not sent — saving failed. Keep this tab open, export an emergency copy, then retry the message after storage recovers.';
        return `<span class="companion-delivery failed" title="${(0, __hordeExtractPorts___________________.escapeHTML)(detail)}" aria-label="${(0, __hordeExtractPorts___________________.escapeHTML)(detail)}">Not sent</span>`;
    }
    const marks = stateLabel === 'sent' ? '✓' : '✓✓';
    const detail = [
        `Sent ${(0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, message.timestamp)}`,
        message.deliveredAt ? `Delivered ${(0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, message.deliveredAt)}` : '',
        message.readAt && message.deliveryState === 'read' ? `Read ${(0, __hordeExtractPorts___________________.companionTimestampLabel)(companion, message.readAt)}` : ''
    ].filter(Boolean).join(' · ');
    return `<span class="companion-delivery ${(0, __hordeExtractPorts___________________.escapeHTML)(stateLabel)}" title="${(0, __hordeExtractPorts___________________.escapeHTML)(detail)}" aria-label="${(0, __hordeExtractPorts___________________.escapeHTML)(detail)}">${marks}</span>`;
}

function companionPlayerPhotoCapabilityMessage(companion) {
    const model = String(companion?.model || (0, __hordeExtractPorts___________________.state).globalSettings.defaultModel || 'The selected conversation model');
    return `${model} does not advertise image input. This button sends your photo to the virtual human; they can still generate and send you photos through the separately configured image model.`;
}

function companionActivePersona(companion) {
    const timeline=(0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id),selected=timeline?timeline.personaId:(0, __hordeExtractPorts___________________.state).activePersonaId;
    const persona=(0, __hordeExtractPorts___________________.state).personas.find(persona=>persona.id===selected);
    return persona?{...persona,text:timeline?.profileOverrides?.[selected]??persona.text}:null;
}

function renderCompanionPersonaSelector(companion) {
    const select = document.getElementById('cc-persona-select');
    if (!select) return;
    const timeline = (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
    const globalPersona = (0, __hordeExtractPorts___________________.state).personas.find(persona => persona.id === (0, __hordeExtractPorts___________________.state).activePersonaId);
    const selected = timeline?.personaId || '';
    select.innerHTML = `<option value="">No profile for this chat</option>`
        + (selected && !(0, __hordeExtractPorts___________________.state).personas.some(persona => persona.id === selected)
            ? `<option value="${(0, __hordeExtractPorts___________________.escapeHTML)(selected)}">Deleted profile — select another</option>` : '')
        + (0, __hordeExtractPorts___________________.state).personas.map(persona => `<option value="${(0, __hordeExtractPorts___________________.escapeHTML)(persona.id)}">${(0, __hordeExtractPorts___________________.escapeHTML)(persona.name || 'Unnamed persona')}</option>`).join('');
    select.value = selected;
    select.disabled=!!timeline?.vh2;
    const details=document.getElementById('cc-profile-details');
    if(timeline?.vh2){vh2RenderPlayerProfile(companion,timeline,select,details);return;}
    if(details){const persona=(0, __hordeExtractPorts___________________.companionActivePersona)(companion);details.innerHTML=`<summary>Profile & remembered details for this chat</summary><textarea class="form-textarea" data-chat-profile rows="4" placeholder="Select a profile above first">${(0, __hordeExtractPorts___________________.escapeHTML)(persona?.text||'')}</textarea><button type="button" class="btn btn-ghost" data-save-chat-profile>Save profile for this chat</button><p data-profile-save-status></p><pre style="white-space:pre-wrap">${(0, __hordeExtractPorts___________________.escapeHTML)(VHConversationEngine.playerFactsBrief(companionContinuity(companion),persona?.id)||'No basic details remembered yet.')}</pre>`;
        details.querySelector('[data-save-chat-profile]').onclick=async()=>{if((0, __hordeExtractPorts___________________.companionTimelineBusy)(companion.id))return (0, __hordeExtractPorts___________________.showToast)('Let the reply finish first.','info');if(!timeline.personaId)return (0, __hordeExtractPorts___________________.showToast)('Select a profile first.','info');timeline.profileOverrides ||= {};timeline.profileOverrides[timeline.personaId]=details.querySelector('[data-chat-profile]').value.slice(0,6000);companionContinuity(companion).revision++;(0, __hordeExtractPorts___________________.persistCompanionRuntime)(companion);await (0, __hordeExtractPorts___________________.saveState)();details.querySelector('[data-profile-save-status]').textContent='Saved only for this chat.';};
    }

    select.onchange = async () => {
        if ((0, __hordeExtractPorts___________________.companionTimelineBusy)(companion.id)) {
            select.value = selected;
            (0, __hordeExtractPorts___________________.showToast)('Let the current reply finish before changing your profile.', 'info');
            return;
        }
        if (!timeline || (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id) !== timeline) return;
        for(const message of timeline.messages)if(message.role==='user'&&!message.playerPersonaId)message.playerPersonaId=timeline.personaId||'__none__';
        for(const item of companionContinuity(companion).playerModel)if(!item.personaId)item.personaId=timeline.personaId||'__none__';
        timeline.personaId = select.value;timeline.personaPinned=true;
        // A pending observer must not attach the old profile's appraisal to
        // the newly selected identity. Keep existing chat history intact.
        companionContinuity(companion).revision += 1;
        (0, __hordeExtractPorts___________________.persistCompanionRuntime)(companion);
        await (0, __hordeExtractPorts___________________.saveState)();
        (0, __hordeExtractPorts___________________.renderCompanionThread)();
    };
}

function companionThreadRenderHash(value) {
    let hash = 2166136261;
    const text = String(value || '');
    for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
}

function reconcileCompanionThreadEntries(container, entries, timelineKey) {
    const entryBox = node => node?.firstElementChild || node;
    const timelineChanged = container.dataset.companionTimelineKey !== timelineKey;
    const wasNearBottom = timelineChanged
        || container.scrollHeight - container.scrollTop - container.clientHeight < 96;
    const previousScrollTop = container.scrollTop;
    const previousScrollHeight = container.scrollHeight;
    const anchor = !wasNearBottom
        ? [...container.children].find(node => node.classList.contains('companion-message-entry')
            && entryBox(node).offsetTop + entryBox(node).offsetHeight >= container.scrollTop)
        : null;
    const anchorId = anchor?.dataset.messageId || '';
    const anchorOffset = anchor ? entryBox(anchor).offsetTop - container.scrollTop : 0;

    if (container.dataset.companionThreadMode !== 'messages' || timelineChanged) {
        container.replaceChildren();
    }
    container.dataset.companionThreadMode = 'messages';
    container.dataset.companionTimelineKey = timelineKey;
    const existing = new Map();
    for (const node of [...container.children]) {
        const id = node.dataset.messageId;
        if (!node.classList.contains('companion-message-entry') || !id || existing.has(id)) {
            node.remove();
            continue;
        }
        existing.set(id, node);
    }
    const renderedIds = new Set();
    let cursor = container.firstElementChild;
    entries.forEach(entry => {
        // Canonical IDs must render once even if a restored transcript contains
        // an older duplicate. A Map alone loses duplicate DOM nodes forever.
        if (renderedIds.has(entry.id)) return;
        renderedIds.add(entry.id);
        let node = existing.get(entry.id);
        if (!node) {
            node = document.createElement('div');
            node.className = 'companion-message-entry';
            node.dataset.messageId = entry.id;
        }
        if (node.dataset.renderSignature !== entry.signature) {
            node.innerHTML = entry.html;
            node.dataset.renderSignature = entry.signature;
        }
        if (node !== cursor) container.insertBefore(node, cursor || null);
        cursor = node.nextElementSibling;
        existing.delete(entry.id);
    });
    existing.forEach(node => node.remove());

    const restoreScroll = () => {
        if (!container.isConnected || container.dataset.companionTimelineKey !== timelineKey) return;
        if (wasNearBottom) {
            container.scrollTop = container.scrollHeight;
            return;
        }
        const restoredAnchor = [...container.children]
            .find(node => node.dataset.messageId === anchorId);
        container.scrollTop = restoredAnchor
            ? entryBox(restoredAnchor).offsetTop - anchorOffset
            : previousScrollTop + (container.scrollHeight - previousScrollHeight);
    };
    restoreScroll();
    const restoredScrollTop = container.scrollTop;
    // Font/image layout and a following status render can change scrollHeight
    // after the DOM reconciliation. Re-apply the same anchored position once
    // layout has settled, unless another render superseded this one.
    const scrollRevision = String((Number(container.dataset.scrollRevision) || 0) + 1);
    container.dataset.scrollRevision = scrollRevision;
    requestAnimationFrame(() => requestAnimationFrame(() => {
        if (container.dataset.scrollRevision === scrollRevision
            && Math.abs(container.scrollTop - restoredScrollTop) < 3) restoreScroll();
    }));
}

function renderCompanionThread() {
    const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
    const container = document.getElementById('companion-messages');
    if (!companion || !container) return;

    (0, __hordeExtractPorts___________________.renderCompanionTimelineControls)(companion);
    if(typeof vh2RenderControls==='function')vh2RenderControls(companion);
    (0, __hordeExtractPorts___________________.renderCompanionPersonaSelector)(companion);
    (0, __hordeExtractPorts___________________.renderCompanionLifeActions)(companion);
    document.getElementById('cc-name').textContent = companion.name || 'Unnamed';
    const avatar = document.getElementById('cc-avatar');
    avatar.setAttribute('style', (0, __hordeExtractPorts___________________.companionAvatarStyle)(companion));
    avatar.textContent = companion.profilePhoto ? '' : (0, __hordeExtractPorts___________________.companionInitials)(companion.name);

    const nowMs = Date.now();
    const activeTimeline = (0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id);
    const thread = (0, __hordeExtractPorts___________________.getCompanionThread)(companion.id);
    if ((0, __hordeExtractPorts___________________.companionDeliverAuthoredOpening)(companion, thread, nowMs)) (0, __hordeExtractPorts___________________.saveState)().catch(error => console.error('Could not persist authored opening message:', error));
    for(const id of ['companion-composer-input','companion-send-btn','companion-photo-request-btn','companion-voice-request-btn']){const control=document.getElementById(id);if(control)control.disabled=!!activeTimeline?.vh2?.conversationDeleted;}
    if (activeTimeline) activeTimeline.lastViewedAt = nowMs;
    const experience = (0, __hordeExtractPorts___________________.normalizeCompanionChatExperience)(activeTimeline?.experience);
    const life = activeTimeline?.vh2?.present
        ? {...activeTimeline.vh2.present,label:activeTimeline.vh2.present.activity}
        : experience.realTimeLife
        ? companionLifeState(companion, nowMs)
        : { activity: 'available', label: 'available to chat', availability: 'available' };
    const dynamics = activeTimeline?.vh2 ? companion.humanDynamics : advanceCompanionHumanDynamics(companion, nowMs);
    const clock = (0, __hordeExtractPorts___________________.companionClockParts)(nowMs, companion);
    const statusEl = document.getElementById('cc-status');
    const silence = (0, __hordeExtractPorts___________________.companionCurrentSilence)(companion, thread, nowMs, experience);
    const nextPending = thread.filter(message => message.role === 'user' && message.awaitingReply).pop();
    statusEl.textContent = !experience.realTimeLife
        ? 'available · real-time life paused'
        : life.availability === 'asleep'
        ? experience.replyDelays
            ? `asleep · messages wait until ${(0, __hordeExtractPorts___________________.companionClockParts)(companionNextWakeAt(companion, nowMs), companion).time}`
            : 'asleep · responsive chat is on'
        : life.availability === 'busy'
            ? `${life.label}${experience.replyDelays ? ' · replies may be delayed' : ' · replies stay immediate'}`
            : life.label;
    statusEl.className = `companion-chat-status ${life.availability}`;
    if (nextPending?.attention && nextPending.attention.stage !== 'ready') {
        const labels = { waiting: 'has not opened the message', deferred: 'will reconsider when attention frees up',
            withheld: 'taking space', composing: 'considering a response' };
        statusEl.textContent = `${life.label} · ${labels[nextPending.attention.stage] || 'message pending'}`;
    } else if (Number(nextPending?.replyDueAt) > nowMs) {
        const expected = (0, __hordeExtractPorts___________________.companionClockParts)(nextPending.replyDueAt, companion);
        statusEl.textContent = `${life.label} · reply expected around ${expected.time}`;
    }
    if (dynamics.cooldownUntil > nowMs && dynamics.anger >= 55) {
        statusEl.textContent = `${life.label} · taking space`;
        statusEl.className = 'companion-chat-status mood';
    } else if (dynamics.energy < 18) {
        statusEl.textContent = `${life.label} · exhausted`;
    } else if (dynamics.intoxication >= 35) {
        statusEl.textContent = `${life.label} · not entirely sober`;
    }
    const presenceDot = document.getElementById('cc-presence-dot');
    if (presenceDot) presenceDot.className = `companion-presence-dot ${life.availability}`;
    document.getElementById('cc-clock').textContent = experience.realTimeLife ? clock.time : 'Paused';
    document.getElementById('cc-date').textContent = experience.realTimeLife ? clock.day : 'real-time off';
    (0, __hordeExtractPorts___________________.renderCompanionSocialPanel)(companion);
    const playerPhotoButton = document.getElementById('companion-photo-request-btn');
    const playerVoiceButton = document.getElementById('companion-voice-request-btn');
    if (playerPhotoButton) {
        playerPhotoButton.disabled = !!activeTimeline?.vh2?.conversationDeleted || !(0, __hordeExtractPorts___________________.companionInputSupports)(companion, 'image');
        playerPhotoButton.title = playerPhotoButton.disabled
            ? (0, __hordeExtractPorts___________________.companionPlayerPhotoCapabilityMessage)(companion) : 'Send your photo to this virtual human';
        playerPhotoButton.setAttribute('aria-label', playerPhotoButton.title);
    }
    if (playerVoiceButton) {
        playerVoiceButton.disabled = !!activeTimeline?.vh2?.conversationDeleted || !(0, __hordeExtractPorts___________________.companionInputSupports)(companion, 'audio');
        playerVoiceButton.title = playerVoiceButton.disabled
            ? 'Selected conversation model does not advertise audio input' : 'Send a voice note';
    }

    const moodBadge = document.getElementById('cc-mood-badge');
    const contactHistory = (0, __hordeExtractPorts___________________.companionContactHistory)(companion, thread, nowMs);
    if (!contactHistory.hasContact) {
        statusEl.textContent = 'away · you haven’t spoken yet';
        statusEl.className = 'companion-chat-status away';
        if (presenceDot) presenceDot.className = 'companion-presence-dot busy';
    } else if (contactHistory.initiatedByCompanion) {
        statusEl.textContent = 'message sent · waiting for your reply';
        statusEl.className = 'companion-chat-status available';
    }
    if (moodBadge) moodBadge.textContent = contactHistory.hasSpoken
        ? `${(0, __hordeExtractPorts___________________.companionRelationshipShortLabel)(companion.mood.relationship)} · ${contactHistory.label}`
        : contactHistory.initiatedByCompanion ? 'first message sent' : 'never spoken';
    const agencyStatus = document.getElementById('cc-agency-status');
    if (agencyStatus) {
        const initiative = contactHistory.initiatedByCompanion
            ? 'waiting for your reply'
            : !contactHistory.hasSpoken
            ? 'waiting for first contact'
            : companion.initiativeMode === 'off'
            ? 'responds when messaged'
            : 'may message you first';
        const responseMode = !experience.replyDelays
            ? 'instant replies'
            : !experience.allowNoReply ? 'always replies' : '';
        const silenceStatus = silence.stage
            ? `${silence.stage} after ${(0, __hordeExtractPorts___________________.companionElapsedLabel)(silence.durationMs)} quiet` : '';
        agencyStatus.textContent = [initiative, responseMode, silenceStatus, companion.webAccess ? 'shares links' : '']
            .filter(Boolean).join(' · ');
    }
    const replyJob = (0, __hordeExtractPorts___________________.companionReplyJobsInFlight).get(companion.id);
    if (replyJob) {
        const claimed = new Set(replyJob.sourceMessageIds || []);
        const queuedCount = thread.filter(message => message.role === 'user' && message.awaitingReply
            && !message.invalidated && !claimed.has(String(message.id))).length;
        statusEl.textContent = queuedCount
            ? `replying · ${queuedCount} message${queuedCount === 1 ? '' : 's'} queued`
            : 'replying…';
        statusEl.className = 'companion-chat-status available';
    }
    const vh2ReplyJob=activeTimeline?.vh2?.replyJob;
    if(activeTimeline?.vh2&&['queued','leased','submitted'].includes(vh2ReplyJob?.status)){
        statusEl.textContent=vh2ReplyJob.status==='submitted'?'replying with the selected model…':'preparing a reply…';
        statusEl.className='companion-chat-status available';
    }else if(activeTimeline?.vh2&&vh2ReplyJob?.reason&&['failed','unknown','abandoned'].includes(vh2ReplyJob.status)){
        statusEl.textContent='reply needs attention · open Human Workspace → Recovery';
        statusEl.className='companion-chat-status busy';
    }else if(activeTimeline?.vh2&&nextPending?.attention?.stage==='ready'){
        statusEl.textContent=activeTimeline.vh2.autoReplies===false
            ? 'ready to reply · automatic replies are off'
            : 'ready to reply · waiting for the local reply worker';
        statusEl.className='companion-chat-status available';
    }

    const messages = thread;
    const emptyAvatar = document.getElementById('cc-empty-avatar');
    if (emptyAvatar) emptyAvatar.textContent = (0, __hordeExtractPorts___________________.companionInitials)(companion.name);
    if(activeTimeline?.vh2?.conversationDeleted){
        container.innerHTML='<div class="companion-thread-empty"><strong>No open chat</strong><span>Their life continues. Choose a persona to start a conversation.</span><button type="button" class="btn btn-primary" data-new-persona-chat>New chat</button></div>';
        container.dataset.companionThreadMode = 'deleted';
        container.dataset.companionTimelineKey = `${companion.id}|${activeTimeline?.id || ''}`;
        container.querySelector('[data-new-persona-chat]').onclick=()=>vh2NewConversationDialog(companion);
    } else if (!messages.length) {
        container.innerHTML = `<div class="companion-thread-empty">
            <div class="companion-thread-empty-avatar">${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionInitials)(companion.name))}</div>
            <strong>${(0, __hordeExtractPorts___________________.escapeHTML)(companion.name || 'This person')} has a life outside this chat</strong>
            <span>${experience.realTimeLife
                ? `Messages use real local time.${experience.replyDelays ? ' Replies can arrive later.' : ' Replies are immediate.'}${experience.allowNoReply ? ' They may sometimes leave a message on read.' : ' They will always answer.'}`
                : `Real-time life is paused for this timeline.${experience.replyDelays ? ' Natural typing delays remain.' : ' Replies are immediate.'}${experience.allowNoReply ? ' They can still choose not to answer.' : ' They will always answer.'}`}</span>
        </div>`;
        container.dataset.companionThreadMode = 'empty';
        container.dataset.companionTimelineKey = `${companion.id}|${activeTimeline?.id || ''}`;
    } else {
        let previousDateKey = '';
        const entries = messages.map((message, index) => {
            const parts = (0, __hordeExtractPorts___________________.companionClockParts)(message.timestamp, companion);
            const separator = parts.dateKey !== previousDateKey
                ? `<div class="companion-date-separator">${(0, __hordeExtractPorts___________________.escapeHTML)(parts.day)}</div>` : '';
            previousDateKey = parts.dateKey;
            const returnSeparator = message.role === 'user' && message.returnGapMs >= 6 * 60 * 60 * 1000
                ? `<div class="companion-date-separator companion-gap-separator">${(0, __hordeExtractPorts___________________.escapeHTML)((0, __hordeExtractPorts___________________.companionElapsedLabel)(message.returnGapMs))} later</div>` : '';
            let html = '';
            if (message.role === 'system') {
                html = `${separator}<div class="companion-date-separator">${(0, __hordeExtractPorts___________________.escapeHTML)(message.text)}</div>`;
            } else {
                html = `${separator}${returnSeparator}<div class="companion-msg-row ${message.role === 'user' ? 'mine' : 'theirs'}">
                    <div class="companion-msg-stack">
                        ${(0, __hordeExtractPorts___________________.companionBubbleHTML)(companion, message)}
                        <div class="companion-msg-time">${message.channel === 'call' ? '☎ ' : ''}${(0, __hordeExtractPorts___________________.escapeHTML)(parts.time)} ${(0, __hordeExtractPorts___________________.companionDeliveryHTML)(message, companion)}</div>
                    </div>
                </div>`;
            }
            const id = String(message.id || `message-${index}`);
            return { id, html, signature: (0, __hordeExtractPorts___________________.companionThreadRenderHash)(html) };
        });
        (0, __hordeExtractPorts___________________.reconcileCompanionThreadEntries)(container, entries,
            `${companion.id}|${activeTimeline?.id || ''}`);
    }
    if (window.HordeKokoro) container.querySelectorAll('.companion-message-entry').forEach(node => {
        const message = messages.find(item => String(item.id) === node.dataset.messageId);
        if (message?.role !== 'assistant' || !message.text || message.type === 'voice') return;
        window.HordeKokoro.attachButton(node.querySelector('.companion-bubble'),
            {text:message.text},null,null,companion);
    });
    container.querySelectorAll('[data-play-voice]').forEach(button => {
        button.onclick = () => {
            const message = messages.find(m => m.id === button.dataset.playVoice);
            if (message) (0, __hordeExtractPorts___________________.playCompanionVoiceMessage)(companion, message);
        };
    });
    container.querySelectorAll('[data-retry-photo]').forEach(button => {
        button.onclick = () => {
            const message = messages.find(item => item.id === button.dataset.retryPhoto);
            if (!message || !message.scene || message.pending) return;
            message.pending = true;
            message.generationError = '';
            (0, __hordeExtractPorts___________________.renderCompanionThread)();
            (0, __hordeExtractPorts___________________.resolveCompanionPendingPhoto)(companion, message);
        };
    });
    container.querySelectorAll('[data-repair-companion-reply]').forEach(button => {
        button.onclick = () => (0, __hordeExtractPorts___________________.rerollCompanionReplyFromMessage)(button.dataset.repairCompanionReply);
    });
    container.querySelectorAll('[data-companion-photo]').forEach(image => {
        image.onerror = async () => {
            const message = messages.find(item => item.id === image.dataset.companionPhoto);
            if (!message?.photo) return;
            if((0, __hordeExtractPorts___________________.getActiveCompanionTimeline)(companion.id)?.vh2){image.alt='Photo unavailable. Check the local service and refresh.';return;}
            message.photo = '';
            message.generationError = 'The generated image URL expired or its returned image data could not be loaded. Retry the photo.';
            await (0, __hordeExtractPorts___________________.saveState)();
            if ((0, __hordeExtractPorts___________________.state).activeCompanionId === companion.id) (0, __hordeExtractPorts___________________.renderCompanionThread)();
        };
    });
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'user' && lastMessage.deferredReason === 'mood' && lastMessage.deliveryState === 'read') {
        statusEl.textContent = `${life.label} · not in the mood to answer`;
    }
}

function setCompanionTyping(visible, label = 'typing…') {
    document.getElementById('companion-typing-indicator')?.classList.toggle('hidden', !visible);
    const labelEl = document.getElementById('companion-typing-label');
    if (labelEl) labelEl.textContent = label;
}

function updateCompanionClock() {
    if ((0, __hordeExtractPorts___________________.state).view !== 'companionChat') return;
    const companion = (0, __hordeExtractPorts___________________.getCompanion)((0, __hordeExtractPorts___________________.state).activeCompanionId);
    const experience = (0, __hordeExtractPorts___________________.companionChatExperience)(companion?.id);
    const parts = (0, __hordeExtractPorts___________________.companionClockParts)(Date.now(), companion);
    const clock = document.getElementById('cc-clock');
    const date = document.getElementById('cc-date');
    if (clock) clock.textContent = experience.realTimeLife ? parts.time : 'Paused';
    if (date) date.textContent = experience.realTimeLife ? parts.day : 'real-time off';
}
return { companionExperiencePreset, reconcileCompanionExperienceMessages, renderCompanionTimelineControls, openCompanionSimulationDetails, closeCompanionThreadMenu, setupCompanionTimelineControls, companionClockParts, companionLinksHTML, companionBubbleHTML, companionClipCountLabel, bindCompanionClipViewer, companionDeliveryHTML, companionPlayerPhotoCapabilityMessage, companionActivePersona, renderCompanionPersonaSelector, companionThreadRenderHash, reconcileCompanionThreadEntries, renderCompanionThread, setCompanionTyping, updateCompanionClock };
}
__hordeExtractRoot___________________.HordeCompanionThread = { create };
})(globalThis);
