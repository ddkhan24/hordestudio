/* Living Worlds: rules-ui. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function addWorldStat() {
    const w = ports.state.editingWorld;
    if (!w) return;
    w.hudConfig.stats = w.hudConfig.stats || [];
    w.hudConfig.stats.push({
        id: 'stat_' + Date.now(), name: 'New Stat', value: 0, min: 0, max: 0,
        color: 'var(--accent)',
        roll: { enabled: false, mode: 'normalized', direction: 'higher', scale: 10, fixedModifier: 0 }
    });
    renderWorldStudioStats();
    loadWorldGameRuleControls(w);
}

function parseWorldStartingQuestStatRewards(value) {
    const stats = {};
    const invalid = [];
    String(value || '').split(/[\n,]+/).map(line => line.trim()).filter(Boolean).forEach(line => {
        const match = line.match(/^([^:]+):\s*([+-]?(?:\d+\.?\d*|\.\d+))$/);
        if (!match || !Number.isFinite(Number(match[2])) || !Number(match[2])) {
            invalid.push(line);
            return;
        }
        stats[match[1].trim()] = Number(match[2]);
    });
    return { stats, invalid };
}

function validateWorldStartingQuestDrafts(world) {
    const quests = Array.isArray(world?.startingQuests) ? world.startingQuests : [];
    const statIds = new Set((world?.hudConfig?.stats || []).map(stat => String(stat?.id || '').trim()));
    for (const [index, quest] of quests.entries()) {
        if (!String(quest.title || '').trim()) {
            (0, ports.showToast)(`Starting quest ${index + 1} needs a title.`, 'error');
            document.querySelector('.world-studio-tab[data-tab="w-hud"]')?.click();
            document.querySelectorAll('#w-starting-quests-list .world-starting-quest-title')[index]?.focus();
            return false;
        }
        if (!Array.isArray(quest.objectives) || !quest.objectives.length
            || quest.objectives.some(objective => !String(objective.text || '').trim())) {
            (0, ports.showToast)(`Starting quest ${index + 1} needs at least one written objective.`, 'error');
            document.querySelector('.world-studio-tab[data-tab="w-hud"]')?.click();
            return false;
        }
        if (quest.objectives.some(objective => objective.type !== 'manual' && !String(objective.target || '').trim())) {
            (0, ports.showToast)(`Starting quest ${index + 1} has an automatic objective without a target.`, 'error');
            document.querySelector('.world-studio-tab[data-tab="w-hud"]')?.click();
            return false;
        }
        if (quest.objectives.some(objective => objective.type === 'stat'
            && !statIds.has(String(objective.target || '').trim()))) {
            (0, ports.showToast)(`Starting quest ${index + 1} uses a stat target not defined above.`, 'error');
            document.querySelector('.world-studio-tab[data-tab="w-hud"]')?.click();
            return false;
        }
        const invalidObjectState = quest.objectives.some(objective => {
            if (objective.type !== 'interactable_state') return false;
            const fixture = (world.entities || []).find(entity => entity.id === String(objective.target || '').trim()
                && !entity.sessionOrigin)?.interactable;
            const declared = new Set([fixture?.initialState, ...(fixture?.states || []),
                ...(fixture?.transitions || []).map(step => step.to)]
                .filter(Boolean).map(state => String(state).trim().toLowerCase()));
            const expected = String(objective.expected || '').split('|').map(state => state.trim().toLowerCase()).filter(Boolean);
            return expected.length === 0 || expected.some(state => !declared.has(state));
        });
        if (invalidObjectState) {
            (0, ports.showToast)(`Starting quest ${index + 1} needs a valid object ID and declared state.`, 'error');
            document.querySelector('.world-studio-tab[data-tab="w-hud"]')?.click();
            return false;
        }
        if (parseWorldStartingQuestStatRewards(quest._rewardStatsDraft || '').invalid.length) {
            (0, ports.showToast)(`Starting quest ${index + 1} has an invalid stat reward. Use stat ID: amount.`, 'error');
            document.querySelector('.world-studio-tab[data-tab="w-hud"]')?.click();
            return false;
        }
        if (Object.keys(quest.rewards?.stats || {}).some(id => !statIds.has(id))) {
            (0, ports.showToast)(`Starting quest ${index + 1} rewards a stat not defined above.`, 'error');
            document.querySelector('.world-studio-tab[data-tab="w-hud"]')?.click();
            return false;
        }
    }
    return true;
}

function addWorldStartingQuest() {
    const world = ports.state.editingWorld;
    if (!world) return;
    if (!Array.isArray(world.startingQuests)) world.startingQuests = [];
    if (world.startingQuests.length >= 100) return (0, ports.showToast)('A World supports up to 100 starting quests.', 'error');
    world.startingQuests.push({
        id: `quest_start_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        title: '', description: '', giver: '',
        objectives: [{ id: `obj_start_${Date.now()}`, text: '', type: 'manual', target: '', expected: '', required: 1, optional: false }],
        rewards: { items: [], stats: {}, factionReputation: [] }
    });
    renderWorldStudioStartingQuests();
    document.querySelector('#w-starting-quests-list .world-starting-quest-card:last-child .world-starting-quest-title')?.focus();
}

function renderWorldStudioStartingQuests() {
    const world = ports.state.editingWorld;
    const container = document.getElementById('w-starting-quests-list');
    if (!world || !container) return;
    if (!Array.isArray(world.startingQuests)) world.startingQuests = [];
    const warning = document.getElementById('w-starting-quests-warning');
    const questToggle = document.querySelector('[data-rule-module="quests"]');
    const questsEnabled = questToggle ? questToggle.checked : (0, ports.normalizeWorldGameRules)(world).modules.quests;
    warning.classList.toggle('hidden', !!questsEnabled || !world.startingQuests.length);
    warning.textContent = 'Quest engine is off. Enable “Quest engine” under Authoritative Game Rules to track these objectives and grant rewards.';
    if (!world.startingQuests.length) {
        container.innerHTML = '<div class="world-starting-quests-empty">No starting quests yet. Add one if every new player should begin with a tracked goal.</div>';
        return;
    }
    container.innerHTML = '';
    world.startingQuests.forEach((quest, questIndex) => {
        quest.rewards = isPlainObject(quest.rewards) ? quest.rewards : { items: [], stats: {}, factionReputation: [] };
        quest.objectives = Array.isArray(quest.objectives) ? quest.objectives : [];
        const card = document.createElement('div');
        card.className = 'studio-card world-starting-quest-card';
        const rewardsText = quest._rewardStatsDraft ?? Object.entries(quest.rewards.stats || {})
            .map(([id, amount]) => `${id}: ${amount}`).join('\n');
        card.innerHTML = `
            <div class="world-starting-quest-card-heading"><strong>Starting quest ${questIndex + 1}</strong><button type="button" class="tool-btn tool-btn-danger world-starting-quest-delete" aria-label="Remove starting quest ${questIndex + 1}">Remove quest</button></div>
            <div class="world-starting-quest-fields">
                <label>Title <input class="form-input world-starting-quest-title" value="${(0, ports.escapeHTML)(quest.title || '')}" placeholder="A specific goal, such as Find the missing courier"></label>
                <label>Quest giver <input class="form-input world-starting-quest-giver" value="${(0, ports.escapeHTML)(quest.giver || '')}" placeholder="Optional person or faction"></label>
            </div>
            <label>Description <textarea class="form-textarea world-starting-quest-description" rows="2" placeholder="Why does this goal matter?">${(0, ports.escapeHTML)(quest.description || '')}</textarea></label>
            <div class="world-starting-quest-card-heading"><strong>Objectives</strong><button type="button" class="tool-btn world-starting-quest-add-objective">+ Add objective</button></div>
            <div class="world-starting-quest-objectives"></div>
            <div class="world-starting-quest-rewards">
                <label>Reward items <textarea class="form-textarea world-starting-quest-reward-items" rows="2" placeholder="One item name per line; optional">${(0, ports.escapeHTML)((quest.rewards.items || []).join('\n'))}</textarea></label>
                <label>Stat rewards <textarea class="form-textarea world-starting-quest-reward-stats" rows="2" placeholder="gold: 25&#10;reputation: 2">${(0, ports.escapeHTML)(rewardsText)}</textarea></label>
            </div>
            <small class="form-hint">Rewards pay once when every required objective is complete. Use stat IDs defined above.</small>`;
        const bind = (selector, field) => card.querySelector(selector).oninput = event => { quest[field] = event.target.value; };
        bind('.world-starting-quest-title', 'title');
        bind('.world-starting-quest-giver', 'giver');
        bind('.world-starting-quest-description', 'description');
        card.querySelector('.world-starting-quest-reward-items').oninput = event => {
            quest.rewards.items = event.target.value.split(/[\n,]+/).map(item => item.trim()).filter(Boolean);
        };
        card.querySelector('.world-starting-quest-reward-stats').oninput = event => {
            quest._rewardStatsDraft = event.target.value;
            quest.rewards.stats = parseWorldStartingQuestStatRewards(event.target.value).stats;
        };
        card.querySelector('.world-starting-quest-delete').onclick = () => {
            world.startingQuests.splice(questIndex, 1);
            renderWorldStudioStartingQuests();
        };
        card.querySelector('.world-starting-quest-add-objective').onclick = () => {
            if (quest.objectives.length >= 100) return (0, ports.showToast)('A quest supports up to 100 objectives.', 'error');
            quest.objectives.push({ id: `obj_start_${Date.now()}_${quest.objectives.length}`, text: '', type: 'manual', target: '', expected: '', required: 1, optional: false });
            renderWorldStudioStartingQuests();
            const inputs = document.querySelectorAll('#w-starting-quests-list .world-starting-quest-card')[questIndex]
                ?.querySelectorAll('.world-starting-quest-objective-text');
            inputs?.[inputs.length - 1]?.focus();
        };
        const objectiveList = card.querySelector('.world-starting-quest-objectives');
        quest.objectives.forEach((objective, objectiveIndex) => {
            const row = document.createElement('div');
            row.className = 'world-starting-quest-objective';
            const usesExpectedState = () => ['npc_status', 'interactable_state'].includes(objective.type);
            const expectedPlaceholder = () => objective.type === 'interactable_state'
                ? 'Use | between valid states' : 'dead, gone, alive…';
            row.innerHTML = `
                <label>What must happen? <input class="form-input world-starting-quest-objective-text" value="${(0, ports.escapeHTML)(objective.text || '')}" placeholder="Describe a concrete, observable goal"></label>
                <label>How is it tracked? <select class="form-select world-starting-quest-objective-type">
                    <option value="manual">Manual / story progress</option><option value="location">Reach a location</option><option value="inventory">Own an item</option><option value="stat">Reach a stat value</option><option value="secret">Discover a secret</option><option value="npc_status">NPC changes status</option><option value="interactable_state">Object enters a state</option><option value="thread">Resolve a story thread</option>
                </select></label>
                <label class="world-starting-quest-objective-target-wrap${objective.type === 'manual' ? ' hidden' : ''}">Target <input class="form-input world-starting-quest-objective-target" value="${(0, ports.escapeHTML)(objective.target || '')}" placeholder="${objective.type === 'interactable_state' ? 'Exact object ID' : 'Exact location, item, stat ID, secret, NPC or thread'}"></label>
                <label class="world-starting-quest-objective-expected-wrap${usesExpectedState() ? '' : ' hidden'}">Expected state <input class="form-input world-starting-quest-objective-expected" value="${(0, ports.escapeHTML)(objective.expected || '')}" placeholder="${expectedPlaceholder()}"></label>
                <label class="world-starting-quest-objective-required-wrap${['manual', 'inventory', 'stat'].includes(objective.type) ? '' : ' hidden'}">Count / threshold <input type="number" min="1" class="form-input world-starting-quest-objective-required" value="${(0, ports.escapeHTML)(String(objective.required || 1))}"></label>
                <label class="world-starting-quest-objective-optional"><input type="checkbox" ${objective.optional ? 'checked' : ''}> Optional</label>
                <button type="button" class="tool-btn tool-btn-danger world-starting-quest-objective-delete" aria-label="Remove objective ${objectiveIndex + 1}">Remove</button>`;
            row.querySelector('.world-starting-quest-objective-type').value = ports.QUEST_OBJECTIVE_TYPES.has(objective.type) ? objective.type : 'manual';
            row.querySelector('.world-starting-quest-objective-text').oninput = event => { objective.text = event.target.value; };
            row.querySelector('.world-starting-quest-objective-type').onchange = event => {
                objective.type = event.target.value;
                row.querySelector('.world-starting-quest-objective-target-wrap').classList.toggle('hidden', objective.type === 'manual');
                row.querySelector('.world-starting-quest-objective-expected-wrap').classList.toggle('hidden', !usesExpectedState());
                row.querySelector('.world-starting-quest-objective-expected').placeholder = expectedPlaceholder();
                row.querySelector('.world-starting-quest-objective-target').placeholder = objective.type === 'interactable_state'
                    ? 'Exact object ID' : 'Exact location, item, stat ID, secret, NPC or thread';
                row.querySelector('.world-starting-quest-objective-required-wrap').classList.toggle('hidden', !['manual', 'inventory', 'stat'].includes(objective.type));
            };
            row.querySelector('.world-starting-quest-objective-target').oninput = event => { objective.target = event.target.value; };
            row.querySelector('.world-starting-quest-objective-expected').oninput = event => { objective.expected = event.target.value; };
            row.querySelector('.world-starting-quest-objective-required').oninput = event => { objective.required = Math.max(1, Number(event.target.value) || 1); };
            row.querySelector('.world-starting-quest-objective-optional input').onchange = event => { objective.optional = event.target.checked; };
            row.querySelector('.world-starting-quest-objective-delete').onclick = () => {
                quest.objectives.splice(objectiveIndex, 1);
                renderWorldStudioStartingQuests();
            };
            objectiveList.appendChild(row);
        });
        container.appendChild(card);
    });
}

function worldItemModifierLines(item) {
    const modifiers = globalThis.HordeRpgMechanics?.modifiers(item?.modifiers || {}) || {};
    const lines = [];
    ['checks', 'damage', 'armor'].forEach(key => { if (Number(modifiers[key])) lines.push(`${key}=${modifiers[key]}`); });
    ['attributes', 'skills', 'stats', 'defenses', 'resources'].forEach(group => {
        Object.entries(modifiers[group] || {}).forEach(([key, value]) => lines.push(`${group}:${key}=${value}`));
    });
    return lines.join('\n');
}

function parseWorldItemModifiers(value) {
    const result = { checks: 0, damage: 0, armor: 0, attributes: {}, skills: {}, stats: {}, defenses: {}, resources: {} };
    String(value || '').split('\n').map(line => line.trim()).filter(Boolean).forEach(line => {
        const match = line.match(/^([a-z]+)(?::([^=]+))?\s*=\s*(-?\d+(?:\.\d+)?)$/i);
        if (!match) return;
        const group = match[1].toLowerCase(); const key = String(match[2] || '').trim(); const amount = Number(match[3]);
        if (['checks', 'damage', 'armor'].includes(group) && !key) result[group] = amount;
        else if (result[group] && key) result[group][key] = amount;
    });
    return result;
}

function renderWorldItemCatalogControls(world = ports.state.editingWorld) {
    const container = document.getElementById('w-rules-item-catalog');
    if (!container || !world || !globalThis.HordeRpgMechanics) return;
    const rules = (0, ports.normalizeWorldGameRules)(world);
    container.innerHTML = rules.itemCatalog.length ? rules.itemCatalog.map(item => `
        <article class="world-item-card" data-world-item-id="${(0, ports.escapeHTML)(item.id)}">
            <div><span>${(0, ports.escapeHTML)(item.type)}${item.slot ? ` · ${(0, ports.escapeHTML)(item.slot)}` : ''}</span><strong>${(0, ports.escapeHTML)(item.name)}</strong>
            <small>${(0, ports.escapeHTML)([item.damage && `Damage ${item.damage}`, item.armor && `Armor ${item.armor}`, globalThis.HordeRpgMechanics.describeModifiers(item)].filter(Boolean).join(' · ') || item.description || 'Narrative item')}</small></div>
            <div><button class="btn btn-ghost btn-small" data-world-item-edit type="button">Edit</button><button class="btn btn-ghost btn-small" data-world-item-delete type="button">Remove</button></div>
        </article>`).join('') : '<div class="form-hint">No authored items yet. Old text inventories still work; add cards when equipment needs real stats or bonuses.</div>';
    container.querySelectorAll('[data-world-item-id]').forEach(card => {
        const item = rules.itemCatalog.find(entry => entry.id === card.dataset.worldItemId);
        card.querySelector('[data-world-item-edit]').onclick = () => openWorldItemEditor(world, item);
        card.querySelector('[data-world-item-delete]').onclick = () => {
            rules.itemCatalog = rules.itemCatalog.filter(entry => entry.id !== item.id);
            world.gameRules.itemCatalog = rules.itemCatalog;
            renderWorldItemCatalogControls(world); (0, ports.updateWorldTokenCount)();
        };
    });
    const add = document.getElementById('w-rules-add-item');
    if (add) add.onclick = () => openWorldItemEditor(world);
}

function openWorldItemEditor(world, value = null) {
    if (!world || !globalThis.HordeRpgMechanics) return;
    const rules = (0, ports.normalizeWorldGameRules)(world);
    const item = globalThis.HordeRpgMechanics.normalizeItem(value || { name: 'New item', type: 'custom' });
    let overlay = document.getElementById('world-item-editor-overlay');
    if (!overlay) { overlay = document.createElement('div'); overlay.id = 'world-item-editor-overlay'; overlay.className = 'modal-overlay'; document.body.appendChild(overlay); }
    const options = globalThis.HordeRpgMechanics.TYPES.map(type => `<option value="${type}" ${item.type === type ? 'selected' : ''}>${type}</option>`).join('');
    const slots = [...new Set(['', ...(rules.equipmentSlots || []), item.slot].filter(value => value !== undefined))]
        .map(slot => `<option value="${(0, ports.escapeHTML)(slot)}" ${item.slot === slot ? 'selected' : ''}>${(0, ports.escapeHTML)(slot || 'Not equipable')}</option>`).join('');
    overlay.innerHTML = `<div class="modal world-item-editor-modal" role="dialog" aria-modal="true"><header><div><span class="vh-eyebrow">WORLD ITEM</span><h2>${value ? 'Edit item' : 'Create item'}</h2><p>One reusable definition for inventories, shops, rewards and loadouts.</p></div><button class="labs-close-btn" data-item-close type="button">✕</button></header><div class="world-item-editor-grid">
        <label><span>Name</span><input class="form-input" data-item-name value="${(0, ports.escapeHTML)(item.name)}"></label><label><span>Type</span><select class="form-select" data-item-type>${options}</select></label>
        <label><span>Equipment slot</span><select class="form-select" data-item-slot>${slots}</select></label><label><span>Quantity</span><input class="form-input" data-item-quantity type="number" min="1" value="${item.quantity}"></label>
        <label><span>Damage dice</span><input class="form-input" data-item-damage value="${(0, ports.escapeHTML)(item.damage)}" placeholder="1d8+2"></label><label><span>Damage type</span><input class="form-input" data-item-damage-type value="${(0, ports.escapeHTML)(item.damageType)}" placeholder="slashing, fire…"></label>
        <label><span>Armor</span><input class="form-input" data-item-armor type="number" value="${item.armor}"></label><label><span>Value / price</span><input class="form-input" data-item-value type="number" min="0" value="${item.value}"></label>
        <label><span>Weight</span><input class="form-input" data-item-weight type="number" min="0" step="0.1" value="${item.weight}"></label><label><span>Rarity</span><input class="form-input" data-item-rarity value="${(0, ports.escapeHTML)(item.rarity)}"></label>
        <label class="world-item-wide"><span>Description</span><textarea class="form-textarea" data-item-description rows="3">${(0, ports.escapeHTML)(item.description)}</textarea></label>
        <label class="world-item-wide"><span>Mechanical bonuses · one per line</span><textarea class="form-textarea" data-item-modifiers rows="6" placeholder="checks=1&#10;stats:hp=5&#10;skills:stealth=2">${(0, ports.escapeHTML)(worldItemModifierLines(item))}</textarea><small>checks, damage, armor, attributes:Name, skills:Name, stats:ID, defenses:Name and resources:Name are supported.</small></label>
        <label class="world-item-wide"><span>Requirements</span><div class="world-item-inline"><input class="form-input" data-item-level type="number" min="0" value="${item.requirements?.level || 0}" placeholder="Level"><input class="form-input" data-item-requirement-text value="${(0, ports.escapeHTML)(item.requirements?.text || '')}" placeholder="Narrative requirement"></div></label>
    </div><footer><button class="btn btn-ghost" data-item-cancel type="button">Cancel</button><button class="btn btn-primary" data-item-save type="button">Save item</button></footer></div>`;
    overlay.classList.remove('hidden');
    const close = () => overlay.classList.add('hidden');
    overlay.querySelector('[data-item-close]').onclick = close; overlay.querySelector('[data-item-cancel]').onclick = close;
    overlay.querySelector('[data-item-save]').onclick = () => {
        const read = selector => overlay.querySelector(selector)?.value;
        const name = String(read('[data-item-name]') || '').trim();
        if (!name) return (0, ports.showToast)('Give the item a name.', 'error');
        const saved = globalThis.HordeRpgMechanics.normalizeItem({ ...item, name, type: read('[data-item-type]'), slot: read('[data-item-slot]'), quantity: read('[data-item-quantity]'), damage: read('[data-item-damage]'), damageType: read('[data-item-damage-type]'), armor: read('[data-item-armor]'), value: read('[data-item-value]'), weight: read('[data-item-weight]'), rarity: read('[data-item-rarity]'), description: read('[data-item-description]'), modifiers: parseWorldItemModifiers(read('[data-item-modifiers]')), requirements: { ...item.requirements, level: read('[data-item-level]'), text: read('[data-item-requirement-text]') } });
        const index = rules.itemCatalog.findIndex(entry => entry.id === item.id);
        if (index >= 0) rules.itemCatalog[index] = saved; else rules.itemCatalog.push(saved);
        world.gameRules.itemCatalog = rules.itemCatalog; close(); renderWorldItemCatalogControls(world); (0, ports.updateWorldTokenCount)();
    };
}

function loadWorldGameRuleControls(world) {
    if (!world) return;
    const rules = (0, ports.normalizeWorldGameRules)(world);
    const profile = document.getElementById('w-rules-profile');
    if (profile) profile.value = rules.profileId;
    const universalToggle = document.getElementById('w-universal-checks-enabled');
    if (universalToggle) universalToggle.checked = rules.universalChecks.enabled;
    const objectRules = HordeContextualObjectResolution.rules(world);
    document.getElementById('w-object-technology-level').value = String(objectRules.maxTechnologyLevel);
    document.getElementById('w-object-allow-supernatural').checked = objectRules.allowSupernatural;
    document.getElementById('w-object-allow-ordinary').checked = objectRules.allowOrdinary;
    document.getElementById('w-object-rules-json').value = JSON.stringify({
        exceptions: objectRules.exceptions, exclusions: objectRules.exclusions }, null, 2);
    const profileDescription = document.getElementById('w-rules-profile-description');
    if (profileDescription) profileDescription.textContent = (0, ports.worldRuleProfileDescription)(rules.profileId);
    document.querySelectorAll('#w-rules-modules-grid [data-rule-module]').forEach(input => {
        input.checked = !!rules.modules[input.dataset.ruleModule];
    });
    const vital = document.getElementById('w-rules-vital-stat');
    const currency = document.getElementById('w-rules-currency-stat');
    if (!vital || !currency) return;
    const options = (world.hudConfig?.stats || [])
        .map(stat => `<option value="${(0, ports.escapeHTML)(stat.id)}">${(0, ports.escapeHTML)(stat.name || stat.id)}</option>`).join('');
    vital.innerHTML = `<option value="">None</option>${options}`;
    currency.innerHTML = `<option value="">None</option>${options}`;
    vital.value = rules.vitalStatId;
    currency.value = rules.currencyStatId;
    document.getElementById('w-rules-zero-hp-mode').value = rules.zeroHpMode;
    document.getElementById('w-rules-currency-name').value = rules.currencyName;
    if (document.getElementById('w-rules-equipment-slots')) document.getElementById('w-rules-equipment-slots').value = rules.equipmentSlots.join(', ');
    renderWorldItemCatalogControls(world);
    const dice = (0, ports.normalizeWorldDiceConfig)(world);
    if (document.getElementById('w-dice-resolution')) document.getElementById('w-dice-resolution').value = dice.resolution;
    if (document.getElementById('w-dice-sides')) document.getElementById('w-dice-sides').value = String(dice.sides);
    if (document.getElementById('w-dice-modifier-mode')) document.getElementById('w-dice-modifier-mode').value = dice.modifierMode;
    if (document.getElementById('w-dice-default-difficulty')) document.getElementById('w-dice-default-difficulty').value = dice.defaultDifficulty;
    if (document.getElementById('w-dice-visibility')) document.getElementById('w-dice-visibility').value = dice.visibility;
    if (document.getElementById('w-dice-criticals')) document.getElementById('w-dice-criticals').checked = dice.criticals;
    const resolution = document.getElementById('w-dice-resolution');
    const visibility = document.getElementById('w-dice-visibility');
    const die = document.getElementById('w-dice-sides');
    const difficulty = document.getElementById('w-dice-default-difficulty');
    if (resolution && visibility) {
        resolution.onchange = () => {
            if (resolution.value === 'automatic' && visibility.value === 'player_triggered') visibility.value = 'visible';
        };
        visibility.onchange = () => {
            if (visibility.value === 'player_triggered') resolution.value = 'player';
        };
    }
    if (die && difficulty) {
        die.onchange = () => {
            difficulty.max = String(Number(die.value) + 10);
            if (Number(difficulty.value) > Number(difficulty.max)) difficulty.value = difficulty.max;
        };
        die.onchange();
    }
    const capabilities = (0, ports.normalizeWorldCapabilities)(world);
    if (document.getElementById('w-capabilities-customizable')) document.getElementById('w-capabilities-customizable').checked = capabilities.customizable;
    if (document.getElementById('w-capability-budget')) document.getElementById('w-capability-budget').value = capabilities.startingPointBudget;
    if (document.getElementById('w-capability-skills')) document.getElementById('w-capability-skills').value = (0, ports.worldCapabilityLines)(capabilities.skills);
    if (document.getElementById('w-capability-perks')) document.getElementById('w-capability-perks').value = (0, ports.worldCapabilityLines)(capabilities.perks);
    if (document.getElementById('w-capability-flaws')) document.getElementById('w-capability-flaws').value = (0, ports.worldCapabilityLines)(capabilities.flaws);
    if (document.getElementById('w-progression-enabled')) document.getElementById('w-progression-enabled').checked = capabilities.progression.enabled;
    if (document.getElementById('w-progression-method')) document.getElementById('w-progression-method').value = capabilities.progression.method;
    const consequencePolicy = rules.consequences || {};
    if (document.getElementById('w-consequences-enabled')) document.getElementById('w-consequences-enabled').checked = consequencePolicy.enabled !== false;
    if (document.getElementById('w-consequences-max')) document.getElementById('w-consequences-max').value = consequencePolicy.maxActive || 120;
    if (document.getElementById('w-consequences-escalation')) document.getElementById('w-consequences-escalation').value = consequencePolicy.escalationTurns ?? 4;
    if (document.getElementById('w-consequences-decay')) document.getElementById('w-consequences-decay').value = consequencePolicy.decayTurns ?? 8;
    document.querySelectorAll('[data-rule-detail]').forEach(container => {
        const enabled = !!rules.modules[container.dataset.ruleDetail];
        container.style.opacity = enabled ? '1' : '0.42';
        container.querySelectorAll('input, select, button').forEach(control => {
            control.disabled = !enabled;
        });
    });
    const schedulesControl = document.getElementById('w-hud-enable-schedules');
    if (schedulesControl) schedulesControl.checked = !!rules.modules.schedules;
    const questHudControl = document.getElementById('w-hud-show-quests');
    if (questHudControl) questHudControl.disabled = !rules.modules.quests;
    const inventoryHudControl = document.getElementById('w-hud-show-inventory');
    if (inventoryHudControl) inventoryHudControl.disabled = false;
}

function saveWorldGameRuleControls(world, statIdRenames = new Map()) {
    if (!world) return;
    const vitalControl = document.getElementById('w-rules-vital-stat');
    const currencyControl = document.getElementById('w-rules-currency-stat');
    const requestedVital = statIdRenames.get(vitalControl?.value || '') || vitalControl?.value || '';
    const requestedCurrency = statIdRenames.get(currencyControl?.value || '') || currencyControl?.value || '';
    world.gameRules = isPlainObject(world.gameRules) ? world.gameRules : {};
    world.gameRules.profileId = document.getElementById('w-rules-profile')?.value || 'custom';
    world.gameRules.modules = {};
    document.querySelectorAll('#w-rules-modules-grid [data-rule-module]').forEach(input => {
        world.gameRules.modules[input.dataset.ruleModule] = !!input.checked;
    });
    world.gameRules.modules.inventory = true;
    const selectedProfile = ports.WORLD_RULE_PROFILES[world.gameRules.profileId];
    if (selectedProfile && ports.WORLD_RULE_MODULE_KEYS.some(key =>
        world.gameRules.modules[key] !== selectedProfile.modules[key])) {
        world.gameRules.profileId = 'custom';
    }
    (0, ports.normalizeWorldGameRules)(world);
    const statIds = new Set((world.hudConfig?.stats || []).map(stat => stat.id));
    world.gameRules.vitalStatId = statIds.has(requestedVital) ? requestedVital : '';
    world.gameRules.currencyStatId = statIds.has(requestedCurrency) ? requestedCurrency : '';
    world.gameRules.zeroHpMode = document.getElementById('w-rules-zero-hp-mode')?.value === 'lethal'
        ? 'lethal' : 'fail_forward';
    world.gameRules.currencyName = String(document.getElementById('w-rules-currency-name')?.value || 'coin').trim().slice(0, 60) || 'coin';
    world.gameRules.equipmentSlots = [...new Set(String(document.getElementById('w-rules-equipment-slots')?.value || '')
        .split(',').map(slot => slot.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean))].slice(0, 30);
    world.gameRules.dice = (0, ports.normalizeWorldDiceConfig)({ gameRules: { dice: {
        resolution: document.getElementById('w-dice-visibility')?.value === 'player_triggered'
            ? 'player' : document.getElementById('w-dice-resolution')?.value,
        sides: document.getElementById('w-dice-sides')?.value,
        modifierMode: document.getElementById('w-dice-modifier-mode')?.value,
        defaultDifficulty: document.getElementById('w-dice-default-difficulty')?.value,
        visibility: document.getElementById('w-dice-visibility')?.value,
        criticals: document.getElementById('w-dice-criticals')?.checked !== false
    } } });
    world.gameRules.capabilities = {
        customizable: document.getElementById('w-capabilities-customizable')?.checked !== false,
        startingPointBudget: document.getElementById('w-capability-budget')?.value,
        skills: (0, ports.parseWorldCapabilityLines)(document.getElementById('w-capability-skills')?.value, 'skill'),
        perks: (0, ports.parseWorldCapabilityLines)(document.getElementById('w-capability-perks')?.value, 'perk'),
        flaws: (0, ports.parseWorldCapabilityLines)(document.getElementById('w-capability-flaws')?.value, 'flaw'),
        progression: {
            enabled: document.getElementById('w-progression-enabled')?.checked === true,
            method: document.getElementById('w-progression-method')?.value || ''
        }
    };
    (0, ports.normalizeWorldCapabilities)(world);
    world.gameRules.consequences = {
        enabled: document.getElementById('w-consequences-enabled')?.checked !== false,
        maxActive: document.getElementById('w-consequences-max')?.value,
        escalationTurns: document.getElementById('w-consequences-escalation')?.value,
        decayTurns: document.getElementById('w-consequences-decay')?.value
    };
    let objectRuleLists;
    try {
        objectRuleLists = JSON.parse(document.getElementById('w-object-rules-json').value || '{}');
        if (!isPlainObject(objectRuleLists)) throw new Error('Expected a JSON object');
        HordeContextualObjectResolution.validateRules(objectRuleLists);
        world.gameRules.objectSemantics = HordeContextualObjectResolution.validateRules({
            allowOrdinary: document.getElementById('w-object-allow-ordinary').checked,
            allowSupernatural: document.getElementById('w-object-allow-supernatural').checked,
            maxTechnologyLevel: Number(document.getElementById('w-object-technology-level').value),
            exceptions: objectRuleLists.exceptions || [],
            exclusions: objectRuleLists.exclusions || []
        });
    } catch (error) {
        (0, ports.showToast)(`Object rules were not saved: ${error.message || error}`, 'error');
        return false;
    }
    (0, ports.normalizeWorldGameRules)(world);
    world.hudConfig.enableSchedules = !!world.gameRules.modules.schedules;
    return true;
}

function syncWorldStudioStatsFromDOM(world) {
    const renames = new Map();
    if (!world?.hudConfig || !Array.isArray(world.hudConfig.stats)) return renames;
    const cards = [...document.querySelectorAll('#w-hud-stats-list .studio-card')];
    cards.forEach((card, index) => {
        const stat = world.hudConfig.stats[index];
        if (!stat) return;
        const oldId = stat.id;
        const requestedId = String(card.querySelector('.stat-id')?.value || oldId).trim().slice(0, 80);
        stat.id = requestedId || oldId;
        stat.name = String(card.querySelector('.stat-name')?.value || stat.name || stat.id).trim().slice(0, 120) || stat.id;
        const value = Number(card.querySelector('.stat-val')?.value);
        const min = Number(card.querySelector('.stat-min')?.value);
        const max = Number(card.querySelector('.stat-max')?.value);
        stat.value = Number.isFinite(value) ? value : 0;
        stat.min = Number.isFinite(min) ? min : 0;
        stat.max = Number.isFinite(max) ? Math.max(0, max) : 0;
        stat.color = String(card.querySelector('.stat-color')?.value || stat.color || 'var(--accent)').trim();
        stat.roll = {
            enabled: !!card.querySelector('.stat-roll-enabled')?.checked,
            mode: card.querySelector('.stat-roll-mode')?.value || 'normalized',
            direction: card.querySelector('.stat-roll-direction')?.value === 'lower' ? 'lower' : 'higher',
            scale: Math.max(1, Number(card.querySelector('.stat-roll-scale')?.value) || 10),
            fixedModifier: Math.max(-10, Math.min(10, Math.trunc(Number(card.querySelector('.stat-roll-fixed')?.value) || 0)))
        };
        if (oldId !== stat.id) renames.set(oldId, stat.id);
    });
    return renames;
}

function worldStatColorHex(value) {
    const raw = String(value || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(raw)) return raw;
    const named = {
        'var(--red)': '#e63946', 'var(--accent)': '#e63946', 'var(--success)': '#30d158',
        'var(--warning)': '#ffb020', 'var(--cyan)': '#00f5ff', 'var(--purple)': '#b892ff'
    };
    if (named[raw.toLowerCase()]) return named[raw.toLowerCase()];
    const short = raw.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
    return short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : '#e63946';
}

function renderWorldStudioStats() {
    const w = ports.state.editingWorld;
    if (!w) return;
    const container = document.getElementById('w-hud-stats-list');
    if (!container) return;
    container.innerHTML = '';

    w.hudConfig.stats.forEach((stat, idx) => {
        const rollConfig = (0, ports.worldStatRollConfig)(stat);
        const div = document.createElement('div');
        div.className = 'studio-card';
        div.style.padding = '12px';
        div.style.display = 'grid';
        div.style.gridTemplateColumns = 'repeat(auto-fit, minmax(110px, 1fr))';
        div.style.gap = '10px';
        div.style.alignItems = 'center';

        div.innerHTML = `
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Internal ID</label>
                <input type="text" class="form-input stat-id" value="${(0, ports.escapeHTML)(stat.id)}" placeholder="hp">
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Display Name</label>
                <input type="text" class="form-input stat-name" value="${(0, ports.escapeHTML)(stat.name)}" placeholder="Health">
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Initial Value</label>
                <input type="number" class="form-input stat-val" value="${(0, ports.escapeHTML)(String(stat.value))}">
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Minimum</label>
                <input type="number" class="form-input stat-min" value="${(0, ports.escapeHTML)(String(stat.min ?? 0))}">
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Maximum (0 = none)</label>
                <input type="number" class="form-input stat-max" value="${(0, ports.escapeHTML)(String(stat.max ?? 0))}" min="0">
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Color</label>
                <input type="color" class="form-input stat-color smart-color-input" value="${(0, ports.escapeHTML)(worldStatColorHex(stat.color))}" title="Choose the HUD color">
            </div>
            <label class="stat-roll-toggle">
                <input type="checkbox" class="stat-roll-enabled" ${rollConfig.enabled ? 'checked' : ''}>
                <span><strong>Usable in checks</strong><small>Resources such as health, money and XP should normally stay off.</small></span>
            </label>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Roll formula</label>
                <select class="form-select stat-roll-mode">
                    <option value="normalized" ${rollConfig.mode === 'normalized' ? 'selected' : ''}>Normalized to −3…+3</option>
                    <option value="ability" ${rollConfig.mode === 'ability' ? 'selected' : ''}>Ability: floor((value−10)/2)</option>
                    <option value="direct" ${rollConfig.mode === 'direct' ? 'selected' : ''}>Value ÷ scale</option>
                    <option value="fixed" ${rollConfig.mode === 'fixed' ? 'selected' : ''}>Fixed modifier</option>
                </select>
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Direction</label>
                <select class="form-select stat-roll-direction"><option value="higher" ${rollConfig.direction !== 'lower' ? 'selected' : ''}>Higher is better</option><option value="lower" ${rollConfig.direction === 'lower' ? 'selected' : ''}>Lower is better</option></select>
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Direct scale</label>
                <input type="number" class="form-input stat-roll-scale" min="1" value="${(0, ports.escapeHTML)(String(rollConfig.scale))}">
            </div>
            <div>
                <label style="font-size:0.6rem; opacity:0.6;">Fixed modifier</label>
                <input type="number" class="form-input stat-roll-fixed" min="-10" max="10" value="${(0, ports.escapeHTML)(String(rollConfig.fixedModifier))}">
            </div>
            <button class="tool-btn tool-btn-danger del-stat" style="margin-top:15px;">✕</button>
        `;

        div.querySelector('.stat-id').oninput = (e) => {
            const oldId = stat.id;
            stat.id = e.target.value.trim();
            if (w.gameRules?.vitalStatId === oldId) w.gameRules.vitalStatId = stat.id;
            if (w.gameRules?.currencyStatId === oldId) w.gameRules.currencyStatId = stat.id;
            loadWorldGameRuleControls(w);
        };
        div.querySelector('.stat-name').oninput = (e) => {
            stat.name = e.target.value;
            loadWorldGameRuleControls(w);
        };
        div.querySelector('.stat-val').oninput = (e) => stat.value = Number(e.target.value) || 0;
        div.querySelector('.stat-min').oninput = (e) => stat.min = Number(e.target.value) || 0;
        div.querySelector('.stat-max').oninput = (e) => stat.max = Math.max(0, Number(e.target.value) || 0);
        div.querySelector('.stat-color').oninput = (e) => stat.color = e.target.value;
        const ensureRoll = () => (stat.roll ||= { ...rollConfig });
        div.querySelector('.stat-roll-enabled').onchange = (e) => { ensureRoll().enabled = e.target.checked; };
        div.querySelector('.stat-roll-mode').onchange = (e) => { ensureRoll().mode = e.target.value; };
        div.querySelector('.stat-roll-direction').onchange = (e) => { ensureRoll().direction = e.target.value; };
        div.querySelector('.stat-roll-scale').oninput = (e) => { ensureRoll().scale = Math.max(1, Number(e.target.value) || 10); };
        div.querySelector('.stat-roll-fixed').oninput = (e) => { ensureRoll().fixedModifier = Math.max(-10, Math.min(10, Number(e.target.value) || 0)); };
        div.querySelector('.del-stat').onclick = () => {
            if (w.gameRules?.vitalStatId === stat.id) w.gameRules.vitalStatId = '';
            if (w.gameRules?.currencyStatId === stat.id) w.gameRules.currencyStatId = '';
            w.hudConfig.stats.splice(idx, 1);
            renderWorldStudioStats();
            loadWorldGameRuleControls(w);
        };

        container.appendChild(div);
    });
}
return {
    addWorldStat,
    parseWorldStartingQuestStatRewards,
    validateWorldStartingQuestDrafts,
    addWorldStartingQuest,
    renderWorldStudioStartingQuests,
    worldItemModifierLines,
    parseWorldItemModifiers,
    renderWorldItemCatalogControls,
    openWorldItemEditor,
    loadWorldGameRuleControls,
    saveWorldGameRuleControls,
    syncWorldStudioStatsFromDOM,
    worldStatColorHex,
    renderWorldStudioStats
};
}
const api = Object.freeze({ create });
root.HordeWorldEditorRulesUi = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
