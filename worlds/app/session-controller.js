/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
async function hardResetActiveWorldTimeline() {
    if ((0, __hordeExtractPorts__.worldTurnInProgress) || (0, __hordeExtractPorts__.worldMutationInProgress)) {
        (0, __hordeExtractPorts__.showToast)('Finish the current World action before resetting its timeline.', 'info');
        return false;
    }
    const sess = (0, __hordeExtractPorts__.getCurrentWorldSession)();
    const world = (0, __hordeExtractPorts__.state).worlds.find(item => item.id === (0, __hordeExtractPorts__.state).activeWorldId);
    if (!sess || !world) return false;
    (0, __hordeExtractPorts__.resetWorldTimeline)(world, sess);
    await (0, __hordeExtractPorts__.saveWorldsState)();
    (0, __hordeExtractPorts__.renderWorldPlayState)();
    (0, __hordeExtractPorts__.openSessionZero)(() => (0, __hordeExtractPorts__.executeWorldTurn)('init'));
    (0, __hordeExtractPorts__.showToast)('Timeline reset. Choose a new starting life.', 'info');
    return true;
}

async function createNewWorldSession() {
    const world = (0, __hordeExtractPorts__.state).worlds.find(w => w.id === (0, __hordeExtractPorts__.state).activeWorldId);
    const inst = (0, __hordeExtractPorts__.state).worldInstances[(0, __hordeExtractPorts__.state).activeWorldId];
    if (!world || !inst) return;

    // Validation: Ensure startLocationId exists
    const defaultStartId = world.startLocationId || world.locations[0]?.id || null;

    const gameRules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    const newSess = {
        id: 'wsess_' + Date.now(),
        name: 'New Timeline ' + (inst.sessions.length + 1),
        playerLocation: defaultStartId,
        inventory: [],
        ledger: "",
        ledgerRevision: 0,
        ledgerManualRevision: 0,
        ledgerManualOverrideText: "",
        ledgerDiagnostics: { turn: 0, status: 'not_checked', source: 'none' },
        entityStates: {},
        history: [],
        sceneItemSeeds: {},
        playerStats: {},
        playerState: { status: 'active', defeatCount: 0, lastDefeatTurn: null, lastDefeatCause: '', conditions: [] },
        checkHistory: [],
        pendingCheck: null,
        quests: [],
        revealedSecrets: [],
        bonusTimeMinutes: 0,
        scheduledEvents: JSON.parse(JSON.stringify(Array.isArray(world.scheduledEvents) ? world.scheduledEvents : [])),
        consequences: [],
        locationStates: (0, __hordeExtractPorts__.seedLocationStatesFromWorld)(world),
        npcRelationships: (0, __hordeExtractPorts__.seedRelationshipsFromWorld)(world),
        npcScheduleOverrides: {},
        dynamicExits: {},
        factions: (0, __hordeExtractPorts__.seedFactionsFromWorld)(world),
        economy: { currency: gameRules.currencyName, markets: (0, __hordeExtractPorts__.seedMarketsFromWorld)(world) },
        playstyle: {
            turnsObserved: 0,
            signals: {},
            preferences: {},
            dominant: [],
            summary: 'No clear playstyle pattern yet.'
        },
        worldNews: [],
        lastLivingWorldTick: 0,
        livingWorldActivity: {
            turn: 0, events: 0, goals: 0, factions: 0,
            markets: 0, scheduleMoves: 0, activeSchedules: 0
        },
        playerIdentity: {},
        personaId: (0, __hordeExtractPorts__.state).activePersonaId || '',
        lifeSeed: null,
        legalStanding: {},
        society: null,
        setupComplete: false,
        pendingChecks: [],
        snapshotCodecVersion: 6
    };

    // Standardize playerLocation to ID immediately
    const startLoc = world.locations.find(l => l.id === newSess.playerLocation || l.name === newSess.playerLocation);
    if (startLoc) newSess.playerLocation = startLoc.id;

    // Setup initial NPC locations (ID-Strict Audit)
    (0, __hordeExtractPorts__.sessionNpcs)(world, newSess).forEach(ent => {
        if (ent.type === 'npc') {
            const loc = world.locations.find(l => l.name === ent.startLocation || l.id === ent.startLocation);
            newSess.entityStates[ent.id] = {
                location: loc ? loc.id : defaultStartId,
                observations: []
            };
        }
    });
    newSess.lastScheduleMinute = (0, __hordeExtractPorts__.getWorldTimeData)(world, newSess).currentTotalMinutes;
    (0, __hordeExtractPorts__.tickNpcVitals)(world, newSess,
        (0, __hordeExtractPorts__.sessionNpcs)(world, newSess), newSess.lastScheduleMinute);
    (0, __hordeExtractPorts__.seedAuthoredItemStates)(world, newSess);

    // Init stats from config
    (world.hudConfig?.stats || []).forEach(s => {
        newSess.playerStats[s.id] = s.value;
    });
    (0, __hordeExtractPorts__.normalizePlayerRulesState)(world, newSess);
    (0, __hordeExtractPorts__.normalizeWorldSocietyState)(world, newSess);

    inst.sessions.push(newSess);
    inst.activeSessionId = newSess.id;
    (0, __hordeExtractPorts__.resetWorldInsightFilters)();
    await (0, __hordeExtractPorts__.saveWorldsState)();
    (0, __hordeExtractPorts__.renderWorldPlayState)();
    (0, __hordeExtractPorts__.openSessionZero)(() => (0, __hordeExtractPorts__.executeWorldTurn)("init"));
    (0, __hordeExtractPorts__.showToast)('New Timeline Created');
}

function sessionRoleSelections(world, sess) {
    const selected = id => [...document.querySelectorAll(`#${id} input[type="checkbox"]:checked`)].map(input => input.value);
    const stats = {};
    document.querySelectorAll('#sz-attribute-list [data-stat-id]').forEach(input => {
        if (Number.isFinite(Number(input.value))) stats[input.dataset.statId] = Number(input.value);
    });
    return {
        publicIdentity: String(document.getElementById('sz-public-identity')?.value || '').trim().slice(0, 240),
        reputation: String(document.getElementById('sz-reputation')?.value || '').trim().slice(0, 240),
        skills: selected('sz-skill-list'),
        perks: selected('sz-trait-list').filter(value => !value.startsWith('flaw:')),
        flaws: selected('sz-trait-list').filter(value => value.startsWith('flaw:')).map(value => value.slice(5)),
        inventory: selected('sz-equipment-list'),
        stats
    };
}

function renderSessionRoleSetup(world, sess, persona) {
    const section = document.getElementById('sz-role-section');
    if (!section || !world || !sess) return;
    const rules = (0, __hordeExtractPorts__.normalizeWorldGameRules)(world);
    const capabilities = (0, __hordeExtractPorts__.normalizeWorldCapabilities)(world);
    const life = (world.startingLives || []).find(item => item.id === sess.originId) || null;
    const hasSetup = capabilities.customizable;
    section.classList.toggle('hidden', !hasSetup);
    if (!hasSetup) return;
    const publicIdentity = document.getElementById('sz-public-identity');
    const reputation = document.getElementById('sz-reputation');
    publicIdentity.value = sess.playerIdentity?.publicIdentity || persona?.publicIdentity || life?.role || '';
    reputation.value = sess.playerIdentity?.reputation || persona?.reputation || '';
    publicIdentity.disabled = !capabilities.customizable;
    reputation.disabled = !capabilities.customizable;

    const byName = values => new Set((values || []).map(value => String(value).toLowerCase()));
    const lifeSkills = byName(life?.skills);
    const lifePerks = byName(life?.perks);
    const lifeFlaws = byName(life?.flaws);
    const option = (entry, checked, prefix = '') => `<label class="session-role-option"><input type="checkbox" value="${(0, __hordeExtractPorts__.escapeHTML)(prefix + entry.name)}" ${checked ? 'checked' : ''} ${capabilities.customizable ? '' : 'disabled'}><span><strong>${(0, __hordeExtractPorts__.escapeHTML)(entry.name)}</strong>${entry.description ? `<small>${(0, __hordeExtractPorts__.escapeHTML)(entry.description)}</small>` : ''}</span><b>${prefix ? '+' : '−'}${entry.cost}</b></label>`;
    document.getElementById('sz-skill-section').hidden = !capabilities.skills.length;
    document.getElementById('sz-trait-section').hidden = !(capabilities.perks.length || capabilities.flaws.length);
    document.getElementById('sz-equipment-section').hidden = !(life?.inventory || []).length;
    document.getElementById('sz-skill-list').innerHTML = capabilities.skills.length
        ? capabilities.skills.map(entry => option(entry, lifeSkills.has(entry.name.toLowerCase()))).join('')
        : '';
    document.getElementById('sz-trait-list').innerHTML = capabilities.perks.map(entry => option(entry, lifePerks.has(entry.name.toLowerCase())))
        .concat(capabilities.flaws.map(entry => option(entry, lifeFlaws.has(entry.name.toLowerCase()), 'flaw:'))).join('')
        || '';
    document.getElementById('sz-equipment-list').innerHTML = (life?.inventory || []).length
        ? life.inventory.map(item => `<label class="session-role-option"><input type="checkbox" value="${(0, __hordeExtractPorts__.escapeHTML)(item)}" checked ${capabilities.customizable ? '' : 'disabled'}><span>${(0, __hordeExtractPorts__.escapeHTML)(item)}</span></label>`).join('')
        : '';

    const attributeList = document.getElementById('sz-attribute-list');
    const rollable = rules.modules.stats ? (world.hudConfig?.stats || []).filter(stat => (0, __hordeExtractPorts__.worldStatRollConfig)(stat).enabled).slice(0, 20) : [];
    attributeList.hidden = !rollable.length;
    document.querySelector('#sz-role-section .session-role-columns').hidden = !(capabilities.skills.length
        || capabilities.perks.length || capabilities.flaws.length || (life?.inventory || []).length);
    document.getElementById('sz-points-status').hidden = !(rollable.length || capabilities.skills.length
        || capabilities.perks.length || capabilities.flaws.length);
    attributeList.innerHTML = rollable.length
        ? `<label class="form-label">Attributes</label>${rollable.map(stat => {
            const baseline = Number(life?.statOverrides?.[stat.id] ?? stat.value) || 0;
            const max = stat.max > 0 ? stat.max : baseline + capabilities.startingPointBudget;
            return `<label class="session-role-option"><span><strong>${(0, __hordeExtractPorts__.escapeHTML)(stat.name)}</strong><small>${stat.min}–${max}</small></span><input class="form-input" data-stat-id="${(0, __hordeExtractPorts__.escapeHTML)(stat.id)}" data-base="${baseline}" type="number" min="${stat.min}" max="${max}" value="${baseline}" ${capabilities.customizable ? '' : 'disabled'}></label>`;
        }).join('')}` : '';

    const updateSummary = () => {
        const selection = (0, __hordeExtractPorts__.sessionRoleSelections)(world, sess);
        const lookup = new Map([...capabilities.skills, ...capabilities.perks].map(item => [item.name, item.cost]));
        const flawLookup = new Map(capabilities.flaws.map(item => [item.name, item.cost]));
        let spent = [...selection.skills, ...selection.perks].reduce((sum, name) => sum + (lookup.get(name) || 1), 0);
        spent -= selection.flaws.reduce((sum, name) => sum + (flawLookup.get(name) || 1), 0);
        document.querySelectorAll('#sz-attribute-list [data-stat-id]').forEach(input => {
            spent += Math.max(0, (Number(input.value) || 0) - (Number(input.dataset.base) || 0));
        });
        const remaining = capabilities.startingPointBudget - spent;
        const points = document.getElementById('sz-points-status');
        points.textContent = capabilities.customizable ? `${remaining} point${Math.abs(remaining) === 1 ? '' : 's'} left` : 'Preset locked';
        points.style.color = remaining < 0 ? 'var(--red)' : '';
        document.getElementById('sz-role-summary').innerHTML = `<strong>${(0, __hordeExtractPorts__.escapeHTML)(life?.name || 'Custom role')}</strong> · ${(0, __hordeExtractPorts__.escapeHTML)(selection.publicIdentity || life?.role || 'unwritten public identity')}<br>${selection.skills.length ? `Skills: ${(0, __hordeExtractPorts__.escapeHTML)(selection.skills.join(', '))}. ` : ''}${selection.perks.length ? `Perks: ${(0, __hordeExtractPorts__.escapeHTML)(selection.perks.join(', '))}. ` : ''}${selection.flaws.length ? `Flaws: ${(0, __hordeExtractPorts__.escapeHTML)(selection.flaws.join(', '))}. ` : ''}${selection.inventory.length ? `Equipment: ${(0, __hordeExtractPorts__.escapeHTML)(selection.inventory.join(', '))}.` : ''}`;
        return remaining;
    };
    section.querySelectorAll('input').forEach(input => input.addEventListener('input', updateSummary));
    section.dataset.pointsValid = 'true';
    section._remainingPoints = updateSummary;
}

function openSessionZero(onDone) {
    const overlay = document.getElementById('world-session-zero-overlay');
    const sess = (0, __hordeExtractPorts__.getCurrentWorldSession)();
    if (!overlay || !sess) { if (onDone) onDone(); return; }

    const toneInput = document.getElementById('sz-tone');
    const focusInput = document.getElementById('sz-focus');
    const pacingInput = document.getElementById('sz-pacing');
    const notesInput = document.getElementById('sz-notes');
    const skipButton = document.getElementById('sz-skip-btn');
    const saveButton = document.getElementById('sz-begin-btn');
    const closeButton = document.getElementById('close-session-zero-btn');
    const saveStatus = document.getElementById('sz-save-status');
    const originSection = document.getElementById('sz-origin-section');
    const originList = document.getElementById('sz-origin-list');
    const personaSelect = document.getElementById('sz-persona-select');
    const personaPreview = document.getElementById('sz-persona-preview');
    const world = (0, __hordeExtractPorts__.state).worlds.find(item => item.id === (0, __hordeExtractPorts__.state).activeWorldId);
    const isFirstRun = typeof onDone === 'function';
    // Every control in this modal is provisional until an explicit Begin/Save.
    // Starting-Life cards update the session for a live preview, so snapshot the
    // complete timeline and restore it when X/Escape/Cancel dismisses the modal.
    const sessionSetupSnapshot = JSON.parse(JSON.stringify(sess));
    const prefs = sess.storyPrefs || {};
    const narrateActions = document.getElementById('sz-narrate-actions');
    const narrationOption = document.getElementById('sz-narration-option');
    if (narrationOption) narrationOption.hidden = !world?.actionRules?.unified
        && !globalThis.HordeTinyBrain3?.enabled('world');
    if (narrateActions) narrateActions.checked = prefs.narrateActions === true;
    toneInput.value = prefs.tone || '';
    focusInput.value = prefs.focus || '';
    pacingInput.value = prefs.pacing || '';
    notesInput.value = prefs.notes || '';
    skipButton.textContent = 'Cancel';
    skipButton.classList.toggle('hidden', isFirstRun);
    saveButton.textContent = isFirstRun ? 'Begin Adventure' : 'Save Preferences';
    closeButton.title = 'Close without saving';
    saveStatus.textContent = Object.values(prefs).some(Boolean) ? 'Saved preferences loaded' : '';

    const playable = (world?.entities || []).filter(person => person.type === 'npc'
        && (person.playable === true || (sess.setupComplete && person.id === sess.playerEntityId))
        && !person.sessionOrigin);
    const storedPersonaId = sess.personaId !== undefined ? sess.personaId : ((0, __hordeExtractPorts__.state).activePersonaId || '');
    personaSelect.innerHTML = [
        playable.length ? `<optgroup label="Play an existing character">${playable.map(person => `<option value="world:${(0, __hordeExtractPorts__.escapeHTML)(person.id)}">${(0, __hordeExtractPorts__.escapeHTML)(person.name || 'Unnamed person')}</option>`).join('')}</optgroup>` : '',
        (0, __hordeExtractPorts__.state).personas.length ? `<optgroup label="Use my own Persona">${(0, __hordeExtractPorts__.state).personas.map(persona => `<option value="persona:${(0, __hordeExtractPorts__.escapeHTML)(persona.id)}">${(0, __hordeExtractPorts__.escapeHTML)(persona.name || 'Unnamed Persona')}</option>`).join('')}</optgroup>` : '',
        world?.startingLives?.length ? '<option value="life">Start with a defined Starting Life</option>' : '',
        !playable.length && !(0, __hordeExtractPorts__.state).personas.length && !world?.startingLives?.length ? '<option value="none">Start at the world opening (unnamed character)</option>' : ''
    ].join('');
    const defaultSource = sess.playerEntityId ? `world:${sess.playerEntityId}`
        : storedPersonaId && (0, __hordeExtractPorts__.state).personas.some(item => item.id === storedPersonaId) ? `persona:${storedPersonaId}`
        : world?.startingLives?.length ? 'life' : personaSelect.options[0]?.value || 'none';
    personaSelect.value = [...personaSelect.options].some(option => option.value === defaultSource) ? defaultSource : personaSelect.options[0]?.value || 'none';
    const selectedPerson = () => playable.find(person => `world:${person.id}` === personaSelect.value) || null;
    const selectedPersona = () => (0, __hordeExtractPorts__.state).personas.find(persona => `persona:${persona.id}` === personaSelect.value) || null;
    const summary = document.getElementById('sz-session-summary');
    const situation = document.getElementById('sz-starting-situation');
    const renderSummary = () => {
        const person = selectedPerson();
        const life = personaSelect.value === 'life' ? world.startingLives?.find(item => item.id === sess.originId) : null;
        const location = (0, __hordeExtractPorts__.getLocationRef)(world, person?.startLocation || person?.homeLocation
            || life?.startLocationId || world.startLocationId);
        const home = (0, __hordeExtractPorts__.getLocationRef)(world, person?.homeLocation || life?.homeLocationId);
        const relationships = person ? (0, __hordeExtractPorts__.readWorldRelationships)(world)
            .filter(item => item.a === person.id || item.b === person.id)
            .map(item => {
                const otherId = item.a === person.id ? item.b : item.a;
                const other = (world.entities || []).find(entity => entity.id === otherId);
                return `${other?.name || otherId}${item.label ? ` (${item.label})` : ''}`;
            }) : (0, __hordeExtractPorts__.authoredStartingRelationshipSeeds)(world, life).map(item =>
                `${item.npc.name}${item.label ? ` (${item.label})` : ''}`);
        const ties = relationships.length;
        const identity = person?.name || selectedPersona()?.name || life?.name || 'Unnamed character';
        const role = person?.role || life?.role || '';
        const rank = person?.socialRank || life?.socialRank || '';
        const groupIds = person?.groupIds || life?.groupIds || [];
        const groups = groupIds.map(id => (world.groups || []).find(item => item.id === id)?.name).filter(Boolean);
        const factionId = person?.factionId || life?.factionId || '';
        const faction = (world.factions || []).find(item => item.id === factionId)?.name || factionId;
        const obligations = person?.obligations || life?.obligations || [];
        const reputation = person?.reputation || selectedPersona()?.reputation || '';
        personaPreview.textContent = person
            ? [person.name, person.description, person.persona, person.backstory, person.background].filter(Boolean).join(' · ')
            : selectedPersona() ? (0, __hordeExtractPorts__.personaPromptText)(selectedPersona()) : life ? `${life.name} · ${life.description || life.role || ''}` : 'An unnamed character begins at the world opening.';
        situation.innerHTML = `<strong>Starting Situation</strong><br>Location: ${(0, __hordeExtractPorts__.escapeHTML)(location?.name || 'World opening')}${role ? ` · Role: ${(0, __hordeExtractPorts__.escapeHTML)(role)}` : ''}${home ? ` · Home: ${(0, __hordeExtractPorts__.escapeHTML)(home.name)}` : ''}${rank ? ` · Status: ${(0, __hordeExtractPorts__.escapeHTML)(rank)}` : ''}${groups.length || faction ? `<br>Affiliations: ${(0, __hordeExtractPorts__.escapeHTML)([...groups, faction].filter(Boolean).join(', '))}` : ''}${ties ? `<br>Relationships: ${(0, __hordeExtractPorts__.escapeHTML)(relationships.slice(0, 4).join(', '))}${ties > 4 ? ` and ${ties - 4} more` : ''}` : ''}${reputation ? `<br>Reputation: ${(0, __hordeExtractPorts__.escapeHTML)(reputation)}` : ''}${obligations.length || person?.goal ? `<br>Responsibilities: ${(0, __hordeExtractPorts__.escapeHTML)([...obligations, person?.goal].filter(Boolean).join('; '))}` : ''}`;
        const roleSection = document.getElementById('sz-role-section');
        const selection = isFirstRun && !person && !roleSection.classList.contains('hidden')
            ? (0, __hordeExtractPorts__.sessionRoleSelections)(world, sess) : null;
        const equipment = selection ? selection.inventory : person?.inventory || life?.inventory || sess.inventory || [];
        const details = [identity, location?.name || 'World opening',
            equipment.length ? `${equipment.length} possessions` : 'No starting equipment'];
        const customization = selection ? [
            selection.publicIdentity ? `Public identity: ${selection.publicIdentity}` : '',
            selection.reputation ? `Public reputation: ${selection.reputation}` : '',
            selection.skills.length ? `Skills: ${selection.skills.join(', ')}` : '',
            selection.perks.length ? `Perks: ${selection.perks.join(', ')}` : '',
            selection.flaws.length ? `Flaws: ${selection.flaws.join(', ')}` : '',
            Object.keys(selection.stats).length ? `Attributes: ${Object.entries(selection.stats)
                .map(([id, value]) => `${(world.hudConfig?.stats || []).find(stat => stat.id === id)?.name || id} ${value}`).join(', ')}` : ''
        ].filter(Boolean) : [];
        const preferences = [toneInput.value && `Tone: ${toneInput.value}`,
            focusInput.value && `Focus: ${focusInput.value}`,
            pacingInput.value && `Pacing: ${pacingInput.value}`,
            notesInput.value.trim() && `Notes: ${notesInput.value.trim()}`].filter(Boolean);
        summary.innerHTML = `<strong>Session Summary</strong><br>${details.map((0, __hordeExtractPorts__.escapeHTML)).join(' · ')}`
            + (customization.length ? `<br>${customization.map((0, __hordeExtractPorts__.escapeHTML)).join(' · ')}` : '')
            + (preferences.length ? `<br>${preferences.map((0, __hordeExtractPorts__.escapeHTML)).join(' · ')}` : '')
            + `<br><small>${isFirstRun ? 'Begin Adventure saves this timeline and starts the opening turn.'
                : 'Save Preferences updates this timeline without restarting it.'}</small>`;
    };
    personaSelect.onchange = event => {
        originSection.classList.toggle('hidden', !canChooseOrigin || personaSelect.value !== 'life');
        if (personaSelect.value === 'life' && !world.startingLives?.some(item => item.id === sess.originId)) (0, __hordeExtractPorts__.applyStartingLifeToSession)(world, sess, world.startingLives[0].id);
        const rolePreview = personaSelect.value === 'life' ? sess : { ...sess, originId: '', playerIdentity: {} };
        (0, __hordeExtractPorts__.renderSessionRoleSetup)(world, rolePreview, selectedPersona());
        document.getElementById('sz-role-section').classList.toggle('hidden', !!selectedPerson());
        renderSummary();
        if (event) saveStatus.textContent = 'Unsaved identity change';
    };
    const alreadyInitialized = !!sess.lifeSeed?.initialized;
    personaSelect.disabled = alreadyInitialized || !!sess.setupComplete;
    personaSelect.title = personaSelect.disabled ? 'Character selection is fixed for this timeline. Create another timeline to change it.' : '';

    (0, __hordeExtractPorts__.normalizeWorldSandboxConfig)(world);
    const canChooseOrigin = !!(originSection && originList && world?.startingLives?.length
        && (!sess.history?.length || !sess.originId));
    originSection?.classList.toggle('hidden', !canChooseOrigin || personaSelect.value !== 'life');
    if (canChooseOrigin) {
        if (personaSelect.value === 'life' && (!sess.originId || !world.startingLives.some(life => life.id === sess.originId))) {
            (0, __hordeExtractPorts__.applyStartingLifeToSession)(world, sess, world.startingLives[0].id);
        }
        const renderOrigins = () => {
            originList.innerHTML = '';
            world.startingLives.forEach(life => {
                const location = (0, __hordeExtractPorts__.getLocationRef)(world, life.startLocationId);
                const home = (0, __hordeExtractPorts__.getLocationRef)(world, life.homeLocationId);
                const household = (world.groups || []).find(group => group.id === life.householdId);
                const memberships = (life.groupIds || []).map(id => (world.groups || []).find(group => group.id === id)?.name).filter(Boolean);
                const card = document.createElement('button');
                card.type = 'button';
                card.className = `session-origin-card${sess.originId === life.id ? ' selected' : ''}`;
                card.innerHTML = `
                    <span class="session-origin-icon">${(0, __hordeExtractPorts__.escapeHTML)(life.icon || '◈')}</span>
                    <span class="session-origin-copy">
                        <span class="session-origin-meta">${(0, __hordeExtractPorts__.escapeHTML)(life.socialRank || 'wanderer')}${location ? ` · ${(0, __hordeExtractPorts__.escapeHTML)(location.name)}` : ''}</span>
                        <strong>${(0, __hordeExtractPorts__.escapeHTML)(life.name)}</strong>
                        <small>${(0, __hordeExtractPorts__.escapeHTML)(life.description || life.role || '')}</small>
                        ${(home || household || memberships.length || life.startingRelationships?.length) ? `<small class="session-origin-capabilities">${(0, __hordeExtractPorts__.escapeHTML)([home ? `Home: ${home.name}` : '', household ? `Family: ${household.name}` : '', memberships.length ? `Groups: ${memberships.join(', ')}` : '', life.startingRelationships?.length ? `${life.startingRelationships.length} authored relationship${life.startingRelationships.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))}</small>` : ''}
                        ${(life.skills?.length || life.perks?.length) ? `<small class="session-origin-capabilities">${(0, __hordeExtractPorts__.escapeHTML)([...(life.skills || []).slice(0, 3), ...(life.perks || []).slice(0, 2)].join(' · '))}</small>` : ''}
                    </span>`;
                card.onclick = () => {
                    (0, __hordeExtractPorts__.applyStartingLifeToSession)(world, sess, life.id);
                    renderOrigins();
                    (0, __hordeExtractPorts__.renderSessionRoleSetup)(world, sess, selectedPersona());
                    renderSummary();
                    saveStatus.textContent = `Starting as ${life.name}`;
                };
                originList.appendChild(card);
            });
        };
        renderOrigins();
        (0, __hordeExtractPorts__.renderSessionRoleSetup)(world, sess, selectedPersona());
    }
    personaSelect.onchange();
    if (!isFirstRun && sess.setupComplete) {
        originSection.classList.add('hidden');
        document.getElementById('sz-role-section').classList.add('hidden');
        renderSummary();
    }

    overlay.classList.remove('hidden');
    const close = () => overlay.classList.add('hidden');
    let finished = false;
    let saving = false;

    const dismiss = () => {
        if (saving || finished) return;
        Object.keys(sess).forEach(key => delete sess[key]);
        Object.assign(sess, JSON.parse(JSON.stringify(sessionSetupSnapshot)));
        finished = true;
        close();
        // A brand-new blank timeline is not valid gameplay state. Dismissing
        // setup returns to the world library instead of leaving a live input
        // that can start play without a chosen identity/start state.
        if (isFirstRun && !sess.history?.length && !sess.setupComplete) (0, __hordeExtractPorts__.switchView)('worlds');
    };

    const readPreferences = () => ({
        ...(narrateActions?.checked ? { narrateActions: true } : {}),
        tone: toneInput.value,
        focus: focusInput.value,
        pacing: pacingInput.value,
        notes: notesInput.value.trim()
    });
    const markDirty = () => {
        if (!saving) saveStatus.textContent = 'Unsaved changes';
    };
    const refreshSummary = () => { markDirty(); renderSummary(); };
    document.getElementById('sz-role-section').oninput = refreshSummary;
    document.getElementById('sz-role-section').onchange = refreshSummary;
    toneInput.onchange = refreshSummary;
    focusInput.onchange = refreshSummary;
    pacingInput.onchange = refreshSummary;
    notesInput.oninput = refreshSummary;
    if (narrateActions) narrateActions.onchange = markDirty;

    const finish = () => {
        if (finished) return;
        finished = true;
        close();
        if (onDone) onDone();
    };
    const savePreferences = async () => {
        if (saving) return false;
        saving = true;
        skipButton.disabled = true;
        saveButton.disabled = true;
        closeButton.disabled = true;
        saveStatus.textContent = 'Saving…';
        const s = (0, __hordeExtractPorts__.getCurrentWorldSession)();
        if (!s) {
            saveStatus.textContent = 'Save failed — timeline unavailable';
            saving = false;
            skipButton.disabled = false;
            saveButton.disabled = false;
            closeButton.disabled = false;
            return false;
        }
        if (!isFirstRun && s.setupComplete) {
            try {
                s.storyPrefs = readPreferences();
                await (0, __hordeExtractPorts__.saveWorldsState)();
                saveStatus.textContent = 'Saved';
                return true;
            } catch (error) {
                console.error('Story preferences failed to save:', error);
                saveStatus.textContent = 'Save failed — try again';
                (0, __hordeExtractPorts__.showToast)('Story preferences were not saved. Check available browser storage.', 'error');
                return false;
            } finally {
                saving = false;
                skipButton.disabled = false;
                saveButton.disabled = false;
                closeButton.disabled = false;
            }
        }
        const roleSection = document.getElementById('sz-role-section');
        if (roleSection && !roleSection.classList.contains('hidden') && typeof roleSection._remainingPoints === 'function'
            && roleSection._remainingPoints() < 0) {
            saveStatus.textContent = 'Spend within the starting-point budget';
            (0, __hordeExtractPorts__.showToast)('Your role uses more points than this World allows.', 'error');
            saving = false;
            skipButton.disabled = false;
            saveButton.disabled = false;
            closeButton.disabled = false;
            return false;
        }
        // Starting-Life cards are previews. Discard their provisional state
        // when a different identity source is chosen.
        if (personaSelect.value !== 'life' && isFirstRun && !sessionSetupSnapshot.setupComplete) {
            Object.keys(s).forEach(key => delete s[key]);
            Object.assign(s, (0, __hordeExtractPorts__.safeJsonClone)(sessionSetupSnapshot));
        }
        s.storyPrefs = readPreferences();
        const person = selectedPerson();
        const persona = selectedPersona();
        if (person) (0, __hordeExtractPorts__.adoptWorldPerson)(world, s, person);
        else if (persona) {
            s.playerEntityId = '';
            s.personaId = persona.id;
            s.originId = '';
            s.playerIdentity = {};
            s.inventory = [];
            s.playerLocation = world.startLocationId || world.locations?.[0]?.id || '';
            (world.hudConfig?.stats || []).forEach(stat => { s.playerStats[stat.id] = stat.value; });
        } else if (personaSelect.value === 'life') {
            s.playerEntityId = '';
            s.personaId = '';
            if (!s.originId || !world.startingLives.some(item => item.id === s.originId))
                (0, __hordeExtractPorts__.applyStartingLifeToSession)(world, s, world.startingLives[0].id);
        } else {
            s.playerEntityId = '';
            s.personaId = '';
            s.originId = '';
            s.playerIdentity = {};
        }
        const role = (0, __hordeExtractPorts__.sessionRoleSelections)(world, s);
        s.playerIdentity = isPlainObject(s.playerIdentity) ? s.playerIdentity : {};
        if (!person) {
            s.playerIdentity.personaName = persona?.name || '';
            s.playerIdentity.age = persona?.age || '';
            s.playerIdentity.pronouns = persona?.pronouns || '';
            s.playerIdentity.appearance = persona?.appearance || '';
            s.playerIdentity.publicIdentity = role.publicIdentity || persona?.publicIdentity || '';
            s.playerIdentity.reputation = role.reputation || persona?.reputation || '';
        }
        if (!person && !document.getElementById('sz-role-section')?.classList.contains('hidden')) {
            s.playerIdentity.skills = [...role.skills];
            s.playerIdentity.perks = [...role.perks];
            s.playerIdentity.flaws = [...role.flaws];
            const chosenCapabilities = [...role.skills, ...role.perks, ...role.flaws];
            s.playerIdentity.capabilityRanks = Object.fromEntries(chosenCapabilities.map(name => [name, 1]));
            s.inventory = [...role.inventory];
            Object.entries(role.stats).forEach(([id, value]) => { s.playerStats[id] = value; });
        }
        s.personaSnapshot = person ? (0, __hordeExtractPorts__.worldPersonPersona)(person) : persona ? (0, __hordeExtractPorts__.normalizePersona)(JSON.parse(JSON.stringify(persona))) : null;
        s.setupSnapshot = {
            version: 1,
            createdAt: Date.now(),
            persona: s.personaSnapshot ? JSON.parse(JSON.stringify(s.personaSnapshot)) : null,
            originId: s.originId || '',
            playerEntityId: s.playerEntityId || '',
            playerIdentity: JSON.parse(JSON.stringify(s.playerIdentity)),
            playerStats: JSON.parse(JSON.stringify(s.playerStats || {})),
            inventory: [...(s.inventory || [])]
        };
        s.setupComplete = true;
        try {
            // Only a never-played timeline receives authored starting quests.
            // Reopening setup or reloading a saved timeline must not recreate
            // completed objectives or pay its rewards again.
            if (isFirstRun && !sessionSetupSnapshot.setupComplete && !s.startingQuestsSeeded) {
                (0, __hordeExtractPorts__.seedWorldStartingQuests)(world, s);
            }
            await (0, __hordeExtractPorts__.saveWorldsState)();
            saveStatus.textContent = 'Saved';
            return true;
        } catch (error) {
            console.error('New Session Setup failed to save:', error);
            saveStatus.textContent = 'Save failed — try again';
            (0, __hordeExtractPorts__.showToast)('New Session Setup was not saved. Check available browser storage.', 'error');
            return false;
        } finally {
            saving = false;
            skipButton.disabled = false;
            saveButton.disabled = false;
            closeButton.disabled = false;
        }
    };
    const saveAndFinish = async () => {
        if (await savePreferences()) finish();
    };

    // Only the labeled action buttons commit. X and Escape are always safe,
    // reversible dismissal paths and never initialize a life behind the user's back.
    skipButton.onclick = dismiss;
    closeButton.onclick = dismiss;
    saveButton.onclick = saveAndFinish;
}

function openNpcDossier(npcId, { director = false } = {}) {
    const world = (0, __hordeExtractPorts__.state).worlds.find(w => w.id === (0, __hordeExtractPorts__.state).activeWorldId);
    const sess = (0, __hordeExtractPorts__.getCurrentWorldSession)();
    const npc = world ? world.entities.find(e => e.id === npcId) : null;
    const overlay = document.getElementById('npc-dossier-overlay');
    if (!world || !sess || !npc || !overlay) return;

    const title = document.getElementById('npc-dossier-title');
    const content = document.getElementById('npc-dossier-content');
    if (!director) {
        const person = globalThis.HordeWorldPlayerView.person(world, sess, npcId);
        if (!person) return;
        title.textContent = person.name;
        const summary = document.createElement('p');
        summary.textContent = person.present ? `Here now${person.activity ? ` · ${person.activity}` : ''}`
            : person.locationName ? `Last seen at ${person.locationName}` : 'Current whereabouts unknown.';
        content.replaceChildren(summary);
        if (person.description) {
            const description = document.createElement('p');
            description.textContent = person.description;
            content.append(description);
        }
        if (person.evidence.length) {
            const heading = document.createElement('h3');
            heading.textContent = 'What you learned';
            const facts = document.createElement('ul');
            const view = globalThis.HordeWorldPlayerView.project(world, sess);
            for (const value of person.evidence) {
                const item = document.createElement('li');
                item.textContent = globalThis.HordeWorldPlayerView.redactNarration(world, view, value);
                facts.append(item);
            }
            content.append(heading, facts);
        }
        if (person.lastSeenMessageId) {
            const jump = document.createElement('button');
            jump.type = 'button';
            jump.className = 'tool-btn';
            jump.textContent = 'Go to encounter';
            jump.onclick = () => {
                overlay.classList.add('hidden');
                (0, __hordeExtractPorts__.jumpToWorldMessage)(person.lastSeenMessageId);
            };
            content.append(jump);
        }
        overlay.classList.remove('hidden');
        return;
    }

    const entState = sess.entityStates[npc.id] || {};
    const status = entState.status || 'alive';
    const parsedDisposition = Number(entState.disposition);
    const dispo = Math.max(0, Math.min(100, Number.isFinite(parsedDisposition) ? parsedDisposition : 50));
    const dispoColor = dispo < 35 ? 'var(--red)' : (dispo < 65 ? 'var(--warning, #FF8C42)' : 'var(--success)');
    const locName = entState.journey
        ? `Travelling to ${(0, __hordeExtractPorts__.getLocationRef)((0, __hordeExtractPorts__.worldForSession)(world, sess), entState.journey.destinationId)?.name || 'destination'}`
        : world.locations.find(l => l.id === entState.location)?.name || 'Unknown';
    const obs = (entState.observations || []).map(o => typeof o === 'string' ? { text: o } : o);
    const goalProgress = livingClamp(entState.goalProgress || 0, 0, 100);
    const goalAutonomy = ['paused', 'low', 'medium', 'high'].includes(entState.goalAutonomy) ? entState.goalAutonomy : 'medium';
    const relationships = Object.entries(sess.npcRelationships || {}).filter(([key]) => key.split('|').includes(npc.id));

    const socialNotes = globalThis.HordeNpcSocial?.notes(world, sess, npc.id,
        id => world.entities.find(row => row.id === id)?.name || 'someone') || [];
    title.textContent = `${npc.name} · Director`;
    content.innerHTML = `
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
            <span class="mini-tag">${status === 'alive' ? '🟢 alive' : (status === 'dead' ? '☠️ dead' : '🚪 gone')}</span>
            <span class="mini-tag">📍 ${(0, __hordeExtractPorts__.escapeHTML)(locName)}</span>
            ${npc.isMajor ? '<span class="mini-tag">⭐ major</span>' : ''}
            ${npc.sessionOrigin ? '<span class="mini-tag" title="Created by the story in this timeline">✨ story-born</span>' : ''}
            ${npc.role ? `<span class="mini-tag">💼 ${(0, __hordeExtractPorts__.escapeHTML)(npc.role)}</span>` : ''}
        </div>
        ${npc.description ? `<p style="font-size:0.85rem; color:var(--text-2); margin-bottom:12px;">${(0, __hordeExtractPorts__.escapeHTML)(npc.description)}</p>` : ''}
        <details class="world-director-details">
            <summary>Director notes & controls <span>May reveal private motives and engine state</span></summary>
            ${socialNotes.length ? '<h4>Social plans and memories</h4>' + socialNotes.map(line =>
                '<p class="world-director-fact">' + (0, __hordeExtractPorts__.escapeHTML)(line) + '</p>').join('') : ''}
            ${entState.relationshipToPlayer ? `<p class="world-director-fact">Relationship to player: ${(0, __hordeExtractPorts__.escapeHTML)(entState.relationshipToPlayer)}</p>` : ''}
            ${entState.currentActivity ? `<p class="world-director-fact">Current activity: ${(0, __hordeExtractPorts__.escapeHTML)(entState.currentActivity)}</p>` : ''}
        ${npc.persona ? `<div class="form-section"><label class="form-label">Personality</label><p style="font-size:0.8rem; color:var(--text-2); white-space:pre-wrap;">${(0, __hordeExtractPorts__.escapeHTML)(npc.persona)}</p></div>` : ''}
        <div class="form-section">
            <label class="form-label">Disposition Toward You (drag to adjust)</label>
            <div style="display:flex; align-items:center; gap:10px;">
                <input type="range" id="dossier-dispo-slider" min="0" max="100" value="${dispo}" style="flex:1;">
                <span id="dossier-dispo-val" style="font-size:0.8rem; font-family:monospace; min-width:52px; text-align:right; color:${dispoColor};">${dispo}/100</span>
            </div>
        </div>
        <div class="form-section">
            <label class="form-label">Current Goal (editable)</label>
            <input type="text" id="dossier-goal" class="form-input" value="${(0, __hordeExtractPorts__.escapeHTML)(entState.goal || '')}" placeholder="What do they want? Leave empty for none — the DM will invent one when relevant.">
            <input type="text" id="dossier-goal-why" class="form-input" style="margin-top:6px;" value="${(0, __hordeExtractPorts__.escapeHTML)(entState.goalMotivation || '')}" placeholder="Why they want it (optional)">
            <div style="display:grid; grid-template-columns:1fr 130px; gap:8px; margin-top:8px; align-items:center;">
                <label style="font-size:0.72rem; color:var(--text-3);">Progress <span id="dossier-goal-progress-val">${goalProgress}%</span>
                    <input type="range" id="dossier-goal-progress" min="0" max="100" value="${goalProgress}" style="width:100%;">
                </label>
                <label style="font-size:0.72rem; color:var(--text-3);">Autonomy
                    <select id="dossier-goal-autonomy" class="form-select" style="padding:5px; font-size:0.72rem;">
                        ${['paused', 'low', 'medium', 'high'].map(level => `<option value="${level}" ${goalAutonomy === level ? 'selected' : ''}>${level}</option>`).join('')}
                    </select>
                </label>
            </div>
            ${entState.goal ? `<div style="font-size:0.7rem; color:var(--text-3); margin-top:6px;">Status: ${(0, __hordeExtractPorts__.escapeHTML)(entState.goalStatus || 'active')}${entState.goalSteps?.length ? ` · Step ${Math.min((entState.goalStepIndex || 0) + 1, entState.goalSteps.length)}/${entState.goalSteps.length}: ${(0, __hordeExtractPorts__.escapeHTML)(entState.goalSteps[entState.goalStepIndex || 0])}` : ''}${entState.goalDeadlineTurn ? ` · Deadline: turn ${entState.goalDeadlineTurn}` : ''}</div>` : ''}
            <button id="dossier-save-goal" class="btn btn-ghost" style="margin-top:8px; font-size:0.75rem;">💾 Save Goal</button>
        </div>
        ${relationships.length ? `<div class="form-section">
            <label class="form-label">Relationships</label>
            <div style="display:flex; flex-direction:column; gap:6px;">
                ${relationships.map(([key, rel]) => {
                    const otherId = key.split('|').find(id => id !== npc.id);
                    const other = world.entities.find(entity => entity.id === otherId);
                    return `<div style="font-size:0.76rem; color:var(--text-2); background:var(--surface2); padding:7px 9px; border-radius:7px;">${(0, __hordeExtractPorts__.escapeHTML)(other?.name || otherId || 'Unknown')}: ${(0, __hordeExtractPorts__.escapeHTML)(String(rel.score))}${rel.label ? ` (${(0, __hordeExtractPorts__.escapeHTML)(rel.label)})` : ''}${rel.reason ? ` — ${(0, __hordeExtractPorts__.escapeHTML)(rel.reason)}` : ''}</div>`;
                }).join('')}
            </div>
        </div>` : ''}
        <div class="form-section">
            <label class="form-label">Memories & Observations (${obs.length})</label>
            <div id="dossier-obs-list" style="display:flex; flex-direction:column; gap:6px; max-height:220px; overflow-y:auto;">
                ${obs.length === 0 ? '<div style="color:var(--text-3); font-size:0.75rem; font-style:italic;">Nothing witnessed yet.</div>' : ''}
            </div>
        </div>
        </details>
    `;

    // Disposition slider: live label, debounced persist
    const slider = content.querySelector('#dossier-dispo-slider');
    const dispoVal = content.querySelector('#dossier-dispo-val');
    let dispoSaveTimer = null;
    slider.oninput = () => {
        const v = parseInt(slider.value);
        dispoVal.textContent = `${v}/100`;
        dispoVal.style.color = v < 35 ? 'var(--red)' : (v < 65 ? 'var(--warning, #FF8C42)' : 'var(--success)');
        clearTimeout(dispoSaveTimer);
        dispoSaveTimer = setTimeout(async () => {
            if (!sess.entityStates[npc.id]) sess.entityStates[npc.id] = { location: sess.playerLocation };
            sess.entityStates[npc.id].disposition = v;
            await (0, __hordeExtractPorts__.saveWorldsState)();
        }, 400);
    };

    // Goal editing
    const goalProgressInput = content.querySelector('#dossier-goal-progress');
    const goalProgressValue = content.querySelector('#dossier-goal-progress-val');
    goalProgressInput.oninput = () => { goalProgressValue.textContent = `${goalProgressInput.value}%`; };
    content.querySelector('#dossier-save-goal').onclick = async () => {
        if (!sess.entityStates[npc.id]) sess.entityStates[npc.id] = { location: sess.playerLocation };
        const es = sess.entityStates[npc.id];
        const goal = content.querySelector('#dossier-goal').value.trim();
        const why = content.querySelector('#dossier-goal-why').value.trim();
        const goalChanged = goal !== es.goal;
        if (goalChanged && es.errand) {
            delete es.errand;
            delete es.playerFavor;
            delete es.goalCompletion;
            delete es.goalWaitStatus;
        }
        es.goal = goal.slice(0, 200);
        if (goal) {
            if (why) es.goalMotivation = why.slice(0, 200);
            else delete es.goalMotivation;
            es.goalProgress = livingClamp(parseInt(goalProgressInput.value) || 0, 0, 100);
            es.goalAutonomy = content.querySelector('#dossier-goal-autonomy').value;
            es.goalDifficulty = livingClamp(es.goalDifficulty == null ? 50 : es.goalDifficulty, 0, 100);
            es.goalSteps = Array.isArray(es.goalSteps) ? es.goalSteps : [];
            if (goalChanged || !es.goalStatus) es.goalStatus = es.goalProgress >= 100 ? 'completed' : 'active';
        } else {
            delete es.goalMotivation;
            delete es.goalProgress;
            delete es.goalAutonomy;
            delete es.goalDifficulty;
            delete es.goalSteps;
            delete es.goalStepIndex;
            delete es.goalDeadlineTurn;
            delete es.goalStatus;
        }
        await (0, __hordeExtractPorts__.saveWorldsState)();
        (0, __hordeExtractPorts__.showToast)(goal ? `🎯 Goal set for ${npc.name}` : `Goal cleared for ${npc.name}`, 'success');
    };

    // Observation rows with delete (prune wrong/stale NPC memories)
    const obsList = content.querySelector('#dossier-obs-list');
    obs.forEach((o, idx) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; gap:8px; align-items:flex-start; background:var(--surface2); padding:8px 10px; border-radius:8px; border:1px solid var(--border);';
        row.innerHTML = `
            <div style="flex:1; font-size:0.78rem; color:var(--text-2);">${(0, __hordeExtractPorts__.escapeHTML)(o.text || '')}${o.turn ? ` <span style="font-size:0.65rem; color:var(--text-3);">(turn ${(0, __hordeExtractPorts__.escapeHTML)(String(o.turn))})</span>` : ''}</div>
            <button class="tool-btn tool-btn-danger" style="font-size:10px; padding:2px 6px;" title="Delete this memory">✕</button>
        `;
        row.querySelector('button').onclick = async () => {
            entState.observations.splice(idx, 1);
            await (0, __hordeExtractPorts__.saveWorldsState)();
            (0, __hordeExtractPorts__.openNpcDossier)(npcId, { director: true });
        };
        obsList.appendChild(row);
    });

    document.getElementById('close-npc-dossier-btn').onclick = () => overlay.classList.add('hidden');
    overlay.classList.remove('hidden');
}

async function runWorldBackgroundCatchUp(world, sess) {
    const simulator = globalThis.HordeBackgroundSim;
    if (!simulator || !world || !sess || (0, __hordeExtractPorts__.worldTurnInProgress) || (0, __hordeExtractPorts__.worldMutationInProgress)) return { ok: false, reason: 'busy' };
    const advanceActors = (workingWorld, workingSession) => {
        const before = new Map((workingWorld.entities || []).filter(entity => entity.type === 'npc')
            .map(entity => {
                const actor = workingSession.entityStates?.[entity.id];
                return [entity.id, { location: actor?.location, originId: actor?.journey?.originId,
                    path: actor?.journey?.path }];
            }));
        const origins = new Map([...before].map(([id, actor]) =>
            [id, actor.location || actor.originId]));
        (0, __hordeExtractPorts__.syncNPCSchedules)(workingWorld, workingSession);
        (0, __hordeExtractPorts__.tickNpcVitals)(workingWorld, workingSession,
            (0, __hordeExtractPorts__.sessionNpcs)(workingWorld, workingSession),
            (0, __hordeExtractPorts__.getWorldTimeData)(workingWorld, workingSession).currentTotalMinutes);
        return (workingWorld.entities || []).filter(entity => entity.type === 'npc')
            .map(entity => ({ id: entity.id, from: origins.get(entity.id),
                to: workingSession.entityStates?.[entity.id]?.location,
                path: before.get(entity.id)?.path || [],
                activity: workingSession.entityStates?.[entity.id]?.currentActivity || '' }))
            .filter(move => move.from && move.to && move.from !== move.to);
    };
    const result = simulator.catchUp(world, sess, Date.now(),
        (0, __hordeExtractPorts__.state).globalSettings?.timeAdvancesWhenAway === true, advanceActors);
    const beforeTurn = Number(sess.turnCount) || 1;
    const beforePlayerLocation = sess.playerLocation;
    const attempt = (0, __hordeExtractPorts__.attemptWorldStateMutation)(world, sess, () => {
        Object.keys(sess).forEach(key => { if (!(key in result.session)) delete sess[key]; });
        Object.assign(sess, result.session);
        // Background time is never a player turn and must not move the player.
        sess.turnCount = beforeTurn;
        sess.playerLocation = beforePlayerLocation;
        return result;
    }, value => value?.session?.playerLocation === beforePlayerLocation
        && Number(value?.session?.turnCount) === beforeTurn);
    if (!attempt.accepted) return { ok: false, reason: 'invalid_background_result' };
    try {
        await (0, __hordeExtractPorts__.saveWorldsState)({ worldId: world.id });
        attempt.commit();
        if (result.moved?.length) {
            (0, __hordeExtractPorts__.showToast)(`Background time: ${result.moved.length} authored schedule move${result.moved.length === 1 ? '' : 's'} applied.`, 'info');
        }
        return { ok: true, ...result };
    } catch (error) {
        attempt.rollback();
        console.warn('Background World time was not saved; rolled back.', error);
        return { ok: false, reason: 'save_failed', error };
    }
}

function enterWorld(worldId) {
    const world = (0, __hordeExtractPorts__.state).worlds.find(w => w.id === worldId);
    if (!world) return;
    
    (0, __hordeExtractPorts__.state).activeWorldId = worldId;
    (0, __hordeExtractPorts__.resetWorldInsightFilters)();
    (0, __hordeExtractPorts__.setWorldStatusTab)('now');
    
    // Init Instance if not present
    if (!(0, __hordeExtractPorts__.state).worldInstances[worldId]) {
        (0, __hordeExtractPorts__.state).worldInstances[worldId] = {
            sessions: [],
            activeSessionId: null
        };
        // Explicit preparation below creates the first timeline.
    }
    
    const sess = (0, __hordeExtractPorts__.prepareCurrentWorldSession)();
    (0, __hordeExtractPorts__.normalizeLivingWorldState)(world, sess);
    // Entering a timeline is a read of its saved scene. Schedules run on the
    // next player turn (or through explicitly enabled background time), not
    // before the player sees the opening or a restored position and journey.
    const playtest = __hordeExtractPorts__.state.worldPlaytest?.id === world.id;
    const openingPending = sess.history.length === 0;
    if (playtest && openingPending) {
        // An instant dry run uses the authored start without generating a
        // persona, calling a provider, or loading an existing timeline.
        __hordeExtractPorts__.resetWorldTimeline(world, sess);
        sess.name = 'Draft playtest';
        sess.setupComplete = true;
        __hordeExtractPorts__.seedWorldStartingQuests(world, sess);
        const room = __hordeExtractPorts__.getLocationRef(world, sess.playerLocation);
        __hordeExtractPorts__.addWorldMessage('dm', world.intro || room?.playerDescription || room?.description || room?.name,
            { location: sess.playerLocation, deferPersist: true, deferEmbedding: true, stateSource: 'engine_intro' }, sess, world);
    }
    const entryQuests = openingPending ? { changed: false } : (0, __hordeExtractPorts__.evaluateQuestProgress)(world, sess);
    if (entryQuests.changed) (0, __hordeExtractPorts__.saveWorldsState)().catch(() => {});
    // Catch-up is deliberately after session preparation and before the first
    // turn. A busy player turn simply leaves the lastSeen marker unchanged for
    // the next safe entry; no background mutation can race a live turn.
    if (!openingPending) (0, __hordeExtractPorts__.runWorldBackgroundCatchUp)(world, sess).then(result => {
        if (result?.ok && (0, __hordeExtractPorts__.state).activeWorldId === world.id && (0, __hordeExtractPorts__.getCurrentWorldSession)() === sess) (0, __hordeExtractPorts__.renderWorldPlayState)();
    }).catch(error => console.warn('Background World catch-up failed:', error));
    
    document.getElementById('world-active-name').textContent = 'Living world';
    // On phones the status column otherwise consumes most of the story area.
    // Keep it one tap away, without hiding it on wider screens.
    const hud = document.querySelector('#world-play-view .world-status-col');
    const hudToggle = document.getElementById('world-hud-toggle');
    if (hud && hudToggle) {
        const compact = window.matchMedia('(max-width: 900px)').matches;
        hud.classList.toggle('is-collapsed', compact);
        hudToggle.textContent = compact ? 'World info' : 'Hide info';
        hudToggle.setAttribute('aria-expanded', String(!compact));
    }
    (0, __hordeExtractPorts__.renderWorldPlayState)();
    (0, __hordeExtractPorts__.switchView)('worldPlay');
    (0, __hordeExtractPorts__.playWorldLocationBgm)((0, __hordeExtractPorts__.worldForSession)(world, sess), sess);
    
    // If history is empty, run New Session Setup then trigger the DM intro.
    if (sess.history.length === 0) {
        (0, __hordeExtractPorts__.openSessionZero)(() => (0, __hordeExtractPorts__.executeWorldTurn)("init"));
    }
}

async function travelThroughWorldExit(world, sess, exit, selectedExitIndex = null) {
    if ((world?.actionRules?.unified || exit?.mode==='swim' || globalThis.HordeWorldTransport?.mode(exit) || globalThis.HordeWorldSceneControls?.activeBout?.(sess)) && sess?.setupComplete) {
        const target = __hordeExtractPorts__.resolveWorldExitTarget(__hordeExtractPorts__.worldForSession(world, sess), exit);
        return __hordeExtractPorts__.executeSceneAction(world, sess, { kind: 'travel',
            source: sess.playerLocation, exitIndex: selectedExitIndex, exit, locationId: target?.id });
    }
    if ((0, __hordeExtractPorts__.worldTurnInProgress) || (0, __hordeExtractPorts__.worldMutationInProgress)) {
        (0, __hordeExtractPorts__.showToast)('Finish the current World action before travelling.', 'info');
        return { ok: false, reason: 'busy' };
    }
    if (!world || !sess || (0, __hordeExtractPorts__.state).activeWorldId !== world.id || (0, __hordeExtractPorts__.getCurrentWorldSession)() !== sess) {
        return { ok: false, reason: 'stale_timeline' };
    }
    const playerState = (0, __hordeExtractPorts__.normalizePlayerRulesState)(world, sess);
    if (playerState.status !== 'active') {
        (0, __hordeExtractPorts__.showToast)(playerState.status === 'dead'
            ? 'Game Over — this timeline cannot continue.'
            : 'You are incapacitated and cannot travel until you recover.', 'info');
        return { ok: false, reason: playerState.status };
    }
    if (sess.pendingChecks?.length || sess.pendingCheck) {
        (0, __hordeExtractPorts__.showToast)('Resolve the pending check before travelling.', 'info');
        return { ok: false, reason: 'pending_check' };
    }
    const target = (0, __hordeExtractPorts__.resolveWorldExitTarget)((0, __hordeExtractPorts__.worldForSession)(world, sess), exit);
    if (!target) {
        (0, __hordeExtractPorts__.showToast)('This exit no longer resolves to one place. Repair it in World Studio.', 'error');
        return { ok: false, reason: 'broken_exit' };
    }
    if (typeof __hordeExtractPorts__.worldActorEntryPermission === 'function'
        && !__hordeExtractPorts__.worldActorEntryPermission(
            (0, __hordeExtractPorts__.worldForSession)(world, sess), sess, 'player', target.id).allowed) {
        (0, __hordeExtractPorts__.showToast)(`You do not have access to ${target.name}.`, 'info');
        return { ok: false, reason: 'access_denied' };
    }

    if (sess.setupComplete === true && world.kernel?.enabled !== false
        && world.kernel?.sceneDrafts !== false
        && world.kernel?.sceneDraftProtocol === 'scene_draft_v3') {
        const view = (0, __hordeExtractPorts__.worldForSession)(world, sess);
        const source = (0, __hordeExtractPorts__.getLocationRef)(view, sess.playerLocation);
        const matching = Number.isInteger(selectedExitIndex)
            && JSON.stringify(source?.exits?.[selectedExitIndex]) === JSON.stringify(exit)
            ? [selectedExitIndex]
            : (source?.exits || []).flatMap((candidate, index) =>
                JSON.stringify(candidate) === JSON.stringify(exit) ? [index] : []);
        if (matching.length === 1) {
            const action = { type: 'world_exit_move', fromId: source.id,
                toId: target.id, exitIndex: matching[0] };
            const preflight = (0, __hordeExtractPorts__.resolveWorldStructuredExitIntentP0)(world, sess, action);
            if (preflight.path === 'deterministic' || preflight.status === 'executable'
                && (0, __hordeExtractPorts__.buildWorldDeterministicMoveDraft)(world, sess, preflight,
                    `I go to ${target.name}.`, !!world.kernel?.serverBindings)) {
                const beforeVersion = Number(sess.worldStateVersion) || 0;
                const beforeLocation = sess.playerLocation;
                await (0, __hordeExtractPorts__.executeWorldTurn)(action);
                const outcome = sess.history.at(-1)?.actionOutcomes?.[0];
                const committed = Number(sess.worldStateVersion) > beforeVersion;
                const moved = committed && outcome?.status === 'succeeded'
                    && sess.playerLocation === target.id;
                return { ok: moved, moved, linkedTurn: true,
                    path: moved ? [beforeLocation, target.id] : [],
                    reason: committed ? outcome?.reason || outcome?.status : 'save_failed' };
            }
        }
    }

    __hordeExtractPorts__.worldMutationInProgress = true;
    try {
        const attempt = (0, __hordeExtractPorts__.attemptWorldStateMutation)(world, sess, () => {
            const movement = (0, __hordeExtractPorts__.movePlayerAlongWorldPath)(world, sess, target, { exit, showTravelToast: false });
            if (movement.ok && movement.moved) {
                (0, __hordeExtractPorts__.recordEngineWorldTravel)(world, sess, movement);
                // A background World Agent may have drafted against the old
                // room. Its epoch must no longer match after direct travel.
                (0, __hordeExtractPorts__.bumpWorldEpoch)(sess);
                (0, __hordeExtractPorts__.rollForScenePopulation)(target.id, false);
                (0, __hordeExtractPorts__.evaluateQuestProgress)(world, sess);
                const companionNames = (movement.followersMoved || []).map(id =>
                    (0, __hordeExtractPorts__.sessionNpcs)((0, __hordeExtractPorts__.worldForSession)(world, sess), sess).find(npc => npc.id === id)?.name).filter(Boolean);
                (0, __hordeExtractPorts__.addWorldMessage)('system', `You move to ${target.name}${companionNames.length ? ` with ${companionNames.join(', ')}` : ''}.`,
                    { deferPersist: true, deferEmbedding: true }, sess, world);
            }
            return movement;
        }, movement => movement?.ok && movement?.moved);
        if (!attempt.accepted) {
            const reason = attempt.result?.reason || 'unreachable';
            (0, __hordeExtractPorts__.showToast)(reason === 'already_there' ? `You are already at ${target.name}.`
                : reason === 'access_denied' ? `You do not have access to ${target.name}.`
                : reason === 'impassable_destination' ? `${attempt.result.blockedLocationName || target.name} is impassable: ${attempt.result.blockedLabel || 'route closed'}.`
                : reason === 'required_item' ? `You need ${attempt.result.requiredItem} to use this exit${attempt.result.allowCheckUnlock ? ', or you can try to open it with a check' : ''}.`
                : reason === 'locked_exit' ? 'This exit is locked. Describe how you try to open it in chat.'
                : reason === 'unpriced_route_cost' ? 'This route has a fare, but this World has no rule for paying it yet.'
                : reason === 'invalid_exit' ? 'This exit changed while the map was open. Refresh the world view and try again.'
                : `${target.name} is not reachable from here.`, 'info');
            return { ok: false, reason };
        }
        try {
            await (0, __hordeExtractPorts__.saveWorldsState)({ worldId: world.id });
            attempt.commit();
        } catch (error) {
            attempt.rollback();
            if ((0, __hordeExtractPorts__.state).activeWorldId === world.id && (0, __hordeExtractPorts__.getCurrentWorldSession)() === sess) (0, __hordeExtractPorts__.renderWorldPlayState)();
            (0, __hordeExtractPorts__.showToast)('Travel was not saved. Your previous location is restored; retry after checking storage.', 'error');
            return { ok: false, reason: 'save_failed', error };
        }
        (0, __hordeExtractPorts__.playWorldLocationBgm)((0, __hordeExtractPorts__.worldForSession)(world, sess), sess);
        if (attempt.result.travelMinutes > 0) {
            (0, __hordeExtractPorts__.showToast)(`🕒 Travel time: +${attempt.result.travelMinutes}m`, 'info');
        }
        if ((0, __hordeExtractPorts__.state).activeWorldId === world.id && (0, __hordeExtractPorts__.getCurrentWorldSession)() === sess) (0, __hordeExtractPorts__.renderWorldPlayState)();
        return attempt.result;
    } finally {
        __hordeExtractPorts__.worldMutationInProgress = false;
    }
}

function recordEngineWorldTravel(world, sess, movement) {
    if (!movement?.ok || !movement.moved || !Array.isArray(movement.path) || movement.path.length < 2) return null;
    const fromId = movement.path[0];
    const toId = movement.path[movement.path.length - 1];
    const frame = (0, __hordeExtractPorts__.buildWorldSceneFrame)(world, sess);
    const followers = (movement.followersMoved || []).filter(id => sess.entityStates?.[id]?.location === toId);
    const witnesses = ['player', ...followers];
    const version = Math.max(0, Number(sess.worldStateVersion) || 0) + 1;
    const evidence = movement.boarding ? 'The player boarded. '+globalThis.HordeWorldTransport.status(world,sess).direction
        : movement.disembarked ? 'The player got out at '+__hordeExtractPorts__.getLocationRef(world,toId)?.name+'.'
        : `The player travelled from ${(0, __hordeExtractPorts__.getLocationRef)(world, fromId)?.name || fromId} to ${(0, __hordeExtractPorts__.getLocationRef)(world, toId)?.name || toId} through a mapped exit.`;
    const events = [{
        id: `engine_travel_${version}_player`, type: 'movement', actor_id: 'player', status: 'completed',
        from_location_id: fromId, to_location_id: toId, movement_mode: 'voluntary',
        caused_by_actor_id: null, participants: followers, witnessed_by: witnesses,
        evidence, cause: 'Player used a mapped exit.'
    }, ...followers.map((id, index) => ({
        id: `engine_travel_${version}_follower_${index + 1}`, type: 'movement', actor_id: id,
        status: 'completed', from_location_id: fromId, to_location_id: toId,
        movement_mode: 'voluntary', caused_by_actor_id: null,
        participants: ['player'], witnessed_by: witnesses,
        evidence: `${(0, __hordeExtractPorts__.sessionNpcs)((0, __hordeExtractPorts__.worldForSession)(world, sess), sess).find(npc => npc.id === id)?.name || id} accompanied the player to ${(0, __hordeExtractPorts__.getLocationRef)(world, toId)?.name || toId}.`,
        cause: movement.explicitCompanionsMoved?.includes(id)
            ? 'The player took this companion through a mapped exit.'
            : 'Active escort followed the player through a mapped exit.'
    }))];
    if (world.perceptionRules?.length) {
        const view = __hordeExtractPorts__.worldForSession(world, sess);
        for (const event of events) globalThis.HordeWorldPerception?.perceiveConfirmedEvent(view, sess, event);
    }
    const receipt = {
        version: 1, turn_id: `engine_travel_${version}`,
        summary: `Mapped travel to ${(0, __hordeExtractPorts__.getLocationRef)(world, toId)?.name || toId}.`,
        scene: {
            player_location_id: toId, player_location_changed: true,
            present_character_ids: frame.present_character_ids
        },
        events,
        entity_updates: Object.entries(frame.activities || {}).map(([entity_id, details]) => ({
            entity_id, location_id: toId, activity: details.activity || '',
            interacting_with: details.interacting_with || []
        })),
        state_updates: {}
    };
    return (0, __hordeExtractPorts__.recordWorldTurnCommit)(world, sess, {
        receipt, acceptedEvents: events, informationalEvents: [], rejectedEvents: [],
        entityPatches: [], legacyArgs: {}, sceneAssertion: receipt.scene
    }, { movementResult: { ok: true, moved: true, path: [...movement.path],
        followersMoved: [...followers], travelMinutes: Number(movement.travelMinutes) || 0 } }, 'engine_travel');
}

async function commitWorldPlayerStateChange(world, sess, apply) {
    if ((0, __hordeExtractPorts__.worldTurnInProgress) || (0, __hordeExtractPorts__.worldMutationInProgress)) {
        (0, __hordeExtractPorts__.showToast)('Finish the current World action first.', 'info');
        return false;
    }
    if (!world || !sess || (0, __hordeExtractPorts__.state).activeWorldId !== world.id || (0, __hordeExtractPorts__.getCurrentWorldSession)() !== sess) {
        (0, __hordeExtractPorts__.showToast)('This timeline changed. Reopen the World view.', 'info');
        return false;
    }
    __hordeExtractPorts__.worldMutationInProgress = true;
    try {
        // A later step or a failed save can roll back a completed objective.
        // Publish quest and reward notifications only after the whole save.
        const notices = [];
        const questOptions = { notify: (message,type) => notices.push([message,type]) };
        const attempt = (0, __hordeExtractPorts__.attemptWorldStateMutation)(world, sess, () => {
            const result = apply(questOptions);
            if (result !== false) {
                (0, __hordeExtractPorts__.bumpWorldEpoch)(sess);
                (0, __hordeExtractPorts__.evaluateQuestProgress)(world, sess, questOptions);
            }
            return result;
        }, result => result !== false);
        if (!attempt.accepted) return false;
        try {
            await (0, __hordeExtractPorts__.saveWorldsState)({ worldId: world.id });
            attempt.commit();
        } catch (error) {
            attempt.rollback();
            (0, __hordeExtractPorts__.showToast)('Your change was not saved and has been restored. Check storage, then retry.', 'error');
            if ((0, __hordeExtractPorts__.state).activeWorldId === world.id && (0, __hordeExtractPorts__.getCurrentWorldSession)() === sess) (0, __hordeExtractPorts__.renderWorldPlayState)();
            return false;
        }
        if ((0, __hordeExtractPorts__.state).activeWorldId === world.id && (0, __hordeExtractPorts__.getCurrentWorldSession)() === sess) {
            (0, __hordeExtractPorts__.renderWorldPlayState)();
            for (const [message,type] of notices) (0, __hordeExtractPorts__.showToast)(message,type);
        }
        return true;
    } catch (error) {
        (0, __hordeExtractPorts__.showToast)(`World action failed: ${error.message || error}`, 'error');
        return false;
    } finally {
        __hordeExtractPorts__.worldMutationInProgress = false;
    }
}

async function correctWorldState(world, sess, correction) {
    if ((0, __hordeExtractPorts__.worldTurnInProgress) || (0, __hordeExtractPorts__.worldMutationInProgress)) throw new Error('Finish or stop the current World action first.');
    if (document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view'))
        throw new Error('Only the host can correct world state.');
    if ((0, __hordeExtractPorts__.getCurrentWorldSession)() !== sess || (0, __hordeExtractPorts__.state).activeWorldId !== world.id)
        throw new Error('The active timeline changed. Reopen the correction window.');
    const reason = String(correction.reason || '').trim();
    if (!reason || reason.length > 500) throw new Error('Explain the correction in 1–500 characters.');
    const view = (0, __hordeExtractPorts__.worldForSession)(world, sess);
    if (!(view.locations || []).some(l => l.id === correction.location)) throw new Error('Choose a mapped location.');
    if (correction.actor !== 'player' && !sess.entityStates?.[correction.actor]) throw new Error('Choose an existing character.');
    if (!Number.isSafeInteger(correction.minute) || correction.minute < 0 || correction.minute > 52560000)
        throw new Error('Enter a valid world day and time.');
    const before = (0, __hordeExtractPorts__.captureWorldTurnState)(world, sess);
    __hordeExtractPorts__.worldMutationInProgress = true;
    try {
        const from = correction.actor === 'player' ? sess.playerLocation : sess.entityStates[correction.actor].location;
        const oldTime = (0, __hordeExtractPorts__.getWorldTimeData)(world, sess).currentTotalMinutes;
        if (correction.actor === 'player') {
            if(view.locations.find(p=>p.id===correction.location)?.vehicleLine && correction.location!==sess.vehicleTrip?.cabinId)
                throw Error('Select an ordinary stop, then board from its exits.');
            if(sess.vehicleTrip && correction.location!==sess.vehicleTrip.cabinId){
                const cabin=world.locations.find(p=>p.id===sess.vehicleTrip.cabinId);
                if(cabin && sess.vehicleTrip.mode==='car') cabin.parkedAt=sess.vehicleTrip.fromId;
                for(const [id,actor] of Object.entries(sess.entityStates||{}))
                    if(id!==sess.vehicleTrip.driverId && actor?.followingPlayer&&actor.location===sess.vehicleTrip.cabinId)
                        actor.location=correction.location;
                delete sess.vehicleTrip;
            }
            sess.playerLocation = correction.location;
        }
        else {
            delete sess.entityStates[correction.actor].journey;
            sess.entityStates[correction.actor].location = correction.location;
            sess.entityStates[correction.actor].pinnedUntilTurn = (sess.turnCount || 1) + 1;
        }
        globalThis.HordeWorldTime.setAbsoluteMinutes(world,sess,correction.minute);
        globalThis.HordeWorldTime.rebaseSimulation(sess,oldTime,correction.minute);
        sess.worldStateVersion = (sess.worldStateVersion || 0) + 1;
        sess.stateCorrections = [...(sess.stateCorrections || []), {
            id: `correction_${Date.now()}`, actor: correction.actor, from, to: correction.location,
            oldMinute: oldTime, minute: correction.minute, reason, turn: sess.turnCount,
            version: sess.worldStateVersion
        }].slice(-50);
        (0, __hordeExtractPorts__.bumpMemoryEpoch)(sess);
        sess._worldEpoch = (sess._worldEpoch || 0) + 1;
        await (0, __hordeExtractPorts__.saveWorldsState)({ worldId: world.id });
    } catch (error) {
        (0, __hordeExtractPorts__.restoreWorldTurnState)(world, sess, before);
        throw error;
    } finally { __hordeExtractPorts__.worldMutationInProgress = false; }
}

function openWorldStateCorrection() {
    if ((0, __hordeExtractPorts__.worldTurnInProgress) || (0, __hordeExtractPorts__.worldMutationInProgress)) return (0, __hordeExtractPorts__.showToast)('Finish or stop the current World action first.', 'info');
    const world = (0, __hordeExtractPorts__.state).worlds.find(w => w.id === (0, __hordeExtractPorts__.state).activeWorldId), sess = (0, __hordeExtractPorts__.getCurrentWorldSession)();
    if (!world || !sess) return;
    const time = (0, __hordeExtractPorts__.getWorldTimeData)(world, sess);
    const dialog = document.createElement('dialog');
    dialog.id = 'world-state-correction';
    dialog.className = 'modal world-state-correction';
    const actors = [{ id: 'player', name: 'Player' }, ...(0, __hordeExtractPorts__.sessionNpcs)(world, sess)];
    dialog.innerHTML = `<form><div class="modal-hd"><h2>Correct world state</h2></div>
        <div class="modal-body"><p>Fix a misplaced character or incorrect clock without an AI call. This affects this timeline only; previous narration is unchanged. Rewinding to before this correction also undoes it.</p>
        <label class="form-label" for="correction-actor">Character</label><select id="correction-actor" class="form-input">${actors.map(a => `<option value="${(0, __hordeExtractPorts__.escapeHTML)(a.id)}">${(0, __hordeExtractPorts__.escapeHTML)(a.name)}</option>`).join('')}</select>
        <label class="form-label" for="correction-location">Correct location</label><select id="correction-location" class="form-input">${(0, __hordeExtractPorts__.worldForSession)(world, sess).locations.map(l => `<option value="${(0, __hordeExtractPorts__.escapeHTML)(l.id)}">${(0, __hordeExtractPorts__.escapeHTML)(l.name)}</option>`).join('')}</select>
        <div class="world-correction-clock"><label class="form-label">World day<input id="correction-day" class="form-input" type="number" min="1" max="36500" required value="${time.days}"></label>
        <label class="form-label">Time<input id="correction-time" class="form-input" type="time" required value="${String(time.hours24).padStart(2,'0')}:${String(time.mins).padStart(2,'0')}"></label></div>
        <label class="form-label" for="correction-reason">What was wrong?</label><textarea id="correction-reason" class="form-textarea" required maxlength="500" placeholder="For example: Mara never left reception."></textarea>
        <p>Clock corrections do not rearm completed deadlines or erase consequences. Use the ledger, inventory and stats editors for those records.</p>
        <p class="correction-error" role="alert"></p></div><div class="modal-ft"><button type="button" class="btn btn-ghost correction-cancel">Cancel</button><button type="submit" class="btn btn-primary">Save correction</button></div></form>`;
    const actor = dialog.querySelector('#correction-actor'), location = dialog.querySelector('#correction-location');
    const setLocation = () => { location.value = actor.value === 'player' ? sess.playerLocation : sess.entityStates[actor.value]?.location; };
    setLocation(); actor.onchange = setLocation;
    dialog.querySelector('.correction-cancel').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.querySelector('form').onsubmit = async event => {
        event.preventDefault();
        const button = dialog.querySelector('[type="submit"]'); button.disabled = true;
        const [hours, minutes] = dialog.querySelector('#correction-time').value.split(':').map(Number);
        try {
            await (0, __hordeExtractPorts__.correctWorldState)(world, sess, { actor: actor.value, location: location.value,
                minute: (Number(dialog.querySelector('#correction-day').value) - 1) * 1440 + hours * 60 + minutes,
                reason: dialog.querySelector('#correction-reason').value });
            dialog.close(); (0, __hordeExtractPorts__.renderWorldPlayState)(); (0, __hordeExtractPorts__.showToast)('World state corrected.', 'success');
        } catch (error) { dialog.querySelector('.correction-error').textContent = error.message; }
        finally { button.disabled = false; }
    };
    document.body.appendChild(dialog); dialog.showModal();
}
return { hardResetActiveWorldTimeline, createNewWorldSession, sessionRoleSelections, renderSessionRoleSetup, openSessionZero, openNpcDossier, runWorldBackgroundCatchUp, enterWorld, travelThroughWorldExit, recordEngineWorldTravel, commitWorldPlayerStateChange, correctWorldState, openWorldStateCorrection };
}
__hordeExtractRoot__.HordeWorldSessionController = { create };
})(globalThis);
