/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___) {
function create(__hordeExtractPorts___) {
function questTextKey(value) {
    return String(value || '').trim().normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

function makeQuestId(sess, title = 'quest', requestedId = '') {
    // Honour the id the caller supplied. The model is told to track quests by
    // exact id, so silently renaming its quest on creation broke every
    // follow-up it sent: the update matched nothing, the quest never advanced,
    // and declared rewards were never granted.
    const clean = String(requestedId || '').trim().slice(0, 160);
    if (clean && /^[A-Za-z0-9_-]+$/.test(clean)) {
        const taken = new Set((sess?.quests || []).map(quest => String(quest?.id || '').toLowerCase()));
        if (!taken.has(clean.toLowerCase())) return clean;
    }
    const slug = (0, __hordeExtractPorts___.questTextKey)(title).replace(/\s+/g, '_').slice(0, 42) || 'quest';
    const base = `quest_${slug}`;
    const used = new Set((sess?.quests || []).map(quest => String(quest?.id || '').toLowerCase()));
    if (!used.has(base.toLowerCase())) return base;
    let suffix = 2;
    while (used.has(`${base}_${suffix}`.toLowerCase())) suffix++;
    return `${base}_${suffix}`;
}

function normalizeQuestRewards(rawRewards) {
    const raw = isPlainObject(rawRewards) ? rawRewards : {};
    const items = (Array.isArray(raw.items) ? raw.items : [])
        .map(item => String(item || '').trim().slice(0, 160))
        .filter(Boolean).slice(0, 100);
    const stats = {};
    if (isPlainObject(raw.stats || raw.stat_changes)) {
        Object.entries(raw.stats || raw.stat_changes).slice(0, 100).forEach(([key, value]) => {
            const amount = Number(value);
            if (!key || !Number.isFinite(amount) || !amount) return;
            stats[String(key).slice(0, 80)] = Math.max(-1e9, Math.min(1e9, amount));
        });
    }
    const factionReputation = (Array.isArray(raw.factionReputation || raw.faction_reputation)
        ? (raw.factionReputation || raw.faction_reputation) : []).slice(0, 100).map(entry => ({
        factionId: String(entry?.factionId || entry?.faction_id || '').trim().slice(0, 80),
        change: Math.max(-100, Math.min(100, Number(entry?.change) || 0))
    })).filter(entry => entry.factionId && entry.change);
    return { items, stats, factionReputation };
}

function normalizeQuestObjective(rawObjective, index = 0, usedIds = new Set()) {
    const raw = isPlainObject(rawObjective) ? rawObjective : { text: String(rawObjective || '') };
    const text = String(raw.text || raw.description || raw.target || `Objective ${index + 1}`).trim().slice(0, 240);
    const baseId = String(raw.id || `obj_${(0, __hordeExtractPorts___.questTextKey)(text).replace(/\s+/g, '_').slice(0, 36) || index + 1}`).slice(0, 80);
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id.toLowerCase())) id = `${baseId.slice(0, 72)}_${suffix++}`;
    usedIds.add(id.toLowerCase());
    const type = (0, __hordeExtractPorts___.QUEST_OBJECTIVE_TYPES).has(raw.type) ? raw.type : 'manual';
    const required = Math.max(1, Math.min(1e9, Number(raw.required) || 1));
    let current = Math.max(0, Math.min(1e9, Number(raw.current ?? raw.progress) || 0));
    let status = ['active', 'completed', 'failed'].includes(raw.status) ? raw.status : 'active';
    if (status === 'completed') current = Math.max(current, required);
    if (type === 'manual') current = Math.min(current, required);
    if (current >= required && status === 'active') status = 'completed';
    return {
        id,
        text,
        type,
        target: String(raw.target || '').trim().slice(0, 160),
        expected: String(raw.expected || raw.value || '').trim().slice(0, type === 'interactable_state' ? 320 : 80),
        required,
        current,
        status,
        optional: !!raw.optional
    };
}

function normalizeWorldStartingQuests(world) {
    if (!world) return [];
    const usedIds = new Set();
    world.startingQuests = (Array.isArray(world.startingQuests) ? world.startingQuests : [])
        .filter(isPlainObject).slice(0, 100).map((raw, index) => {
            const title = String(raw.title || `Starting quest ${index + 1}`).trim().slice(0, 200);
            const id = (0, __hordeExtractPorts___.makeQuestId)({ quests: [...usedIds].map(value => ({ id: value })) }, title, raw.id);
            usedIds.add(id.toLowerCase());
            const objectiveIds = new Set();
            const objectives = (Array.isArray(raw.objectives) ? raw.objectives : [])
                .slice(0, 100).map((objective, objectiveIndex) => ({
                    ...(0, __hordeExtractPorts___.normalizeQuestObjective)(objective, objectiveIndex, objectiveIds),
                    current: 0,
                    status: 'active'
                }));
            return {
                id,
                title,
                description: String(raw.description || '').trim().slice(0, 1000),
                giver: String(raw.giver || '').trim().slice(0, 160),
                objectives,
                rewards: (0, __hordeExtractPorts___.normalizeQuestRewards)(raw.rewards)
            };
        });
    return world.startingQuests;
}

function seedWorldStartingQuests(world, sess) {
    if (!sess || sess.startingQuestsSeeded) return false;
    const templates = (0, __hordeExtractPorts___.normalizeWorldStartingQuests)(world);
    (0, __hordeExtractPorts___.normalizeQuestState)(world, sess);
    templates.forEach(template => {
        // A creator may have already added this quest while setting up the
        // timeline. Do not duplicate it or reset its progress.
        if ((0, __hordeExtractPorts___.findSessionQuest)(sess, template.id)) return;
        sess.quests.push({
            ...(0, __hordeExtractPorts___.safeJsonClone)(template),
            status: 'active',
            objectives: template.objectives.map(objective => ({ ...objective, current: 0, status: 'active' })),
            rewardsGranted: false,
            rewardReceipt: '',
            createdTurn: Math.max(1, Number(sess.turnCount) || 1),
            updatedTurn: Math.max(1, Number(sess.turnCount) || 1),
            resolvedTurn: null,
            rewardGrantedTurn: null,
            completionNote: ''
        });
    });
    sess.startingQuestsSeeded = true;
    return true;
}

function normalizeQuestState(world, sess) {
    if (!sess) return [];
    const rawQuests = Array.isArray(sess.quests) ? sess.quests.slice(0, 500) : [];
    const usedIds = new Set();
    sess.quests = rawQuests.filter(quest => isPlainObject(quest)).map((quest, index) => {
        const title = String(quest.title || `Quest ${index + 1}`).trim().slice(0, 200);
        const baseId = String(quest.id || (0, __hordeExtractPorts___.makeQuestId)({ quests: [...usedIds].map(id => ({ id })) }, title)).slice(0, 80);
        let id = baseId;
        let suffix = 2;
        while (usedIds.has(id.toLowerCase())) id = `${baseId.slice(0, 72)}_${suffix++}`;
        usedIds.add(id.toLowerCase());
        const objectiveIds = new Set();
        const objectives = (Array.isArray(quest.objectives) ? quest.objectives : [])
            .slice(0, 100)
            .map((objective, objectiveIndex) => (0, __hordeExtractPorts___.normalizeQuestObjective)(objective, objectiveIndex, objectiveIds));
        const status = (0, __hordeExtractPorts___.QUEST_STATUSES).has(quest.status) ? quest.status : 'active';
        return {
            id,
            title,
            description: String(quest.description || '').trim().slice(0, 1000),
            giver: String(quest.giver || '').trim().slice(0, 160),
            status,
            objectives,
            rewards: (0, __hordeExtractPorts___.normalizeQuestRewards)(quest.rewards),
            rewardsGranted: !!quest.rewardsGranted,
            rewardReceipt: String(quest.rewardReceipt || '').slice(0, 500),
            createdTurn: Math.max(1, parseInt(quest.createdTurn) || 1),
            updatedTurn: Math.max(1, parseInt(quest.updatedTurn) || parseInt(quest.createdTurn) || 1),
            resolvedTurn: quest.resolvedTurn == null ? null : Math.max(1, parseInt(quest.resolvedTurn) || 1),
            rewardGrantedTurn: quest.rewardGrantedTurn == null ? null : Math.max(1, parseInt(quest.rewardGrantedTurn) || 1),
            completionNote: String(quest.completionNote || '').trim().slice(0, 500)
        };
    });
    return sess.quests;
}

function findSessionQuest(sess, idOrTitle, fallbackTitle = '') {
    const query = (0, __hordeExtractPorts___.questTextKey)(idOrTitle);
    const titleQuery = (0, __hordeExtractPorts___.questTextKey)(fallbackTitle);
    return (sess.quests || []).find(quest =>
        (query && (0, __hordeExtractPorts___.questTextKey)(quest.id) === query)
        || (query && (0, __hordeExtractPorts___.questTextKey)(quest.title) === query)
        || (titleQuery && (0, __hordeExtractPorts___.questTextKey)(quest.title) === titleQuery));
}

function formatQuestRewardSummary(quest) {
    const rewards = (0, __hordeExtractPorts___.normalizeQuestRewards)(quest?.rewards);
    const parts = [];
    if (rewards.items.length) parts.push(rewards.items.join(', '));
    Object.entries(rewards.stats).forEach(([key, value]) => parts.push(`${key} ${value > 0 ? '+' : ''}${value}`));
    rewards.factionReputation.forEach(entry => parts.push(`${entry.factionId} reputation ${entry.change > 0 ? '+' : ''}${entry.change}`));
    return parts.join(' · ');
}

function grantQuestRewards(world, sess, quest, options = {}) {
    if (!quest || quest.status !== 'completed' || quest.rewardsGranted) return false;
    const modules = (0, __hordeExtractPorts___.normalizeWorldGameRules)(world).modules;
    const rewards = (0, __hordeExtractPorts___.normalizeQuestRewards)(quest.rewards);
    // A completed quest must not silently consume its one-time payout marker
    // when an imported/model-created reward names a nonexistent stat or a
    // disabled system. Preflight the whole bundle before granting any part;
    // the author can fix the reward and the next evaluation will settle it.
    const pending = [];
    if ((sess.inventory?.length || 0) + rewards.items.length > 500) pending.push('inventory is full');
    if (rewards.items.length && !modules.inventory) pending.push('inventory is disabled');
    if (Object.keys(rewards.stats).length && !modules.stats) pending.push('stats are disabled');
    if (rewards.factionReputation.length && !(modules.relationships || modules.livingWorld)) {
        pending.push('faction reputation is disabled');
    }
    if (modules.stats && Object.keys(rewards.stats).length) {
        const preview = (0, __hordeExtractPorts___.applyPlayerStatChanges)(world, sess, rewards.stats, { dryRun: true });
        if (preview.rejected.length) pending.push(`invalid stat reward: ${preview.rejected.map(item =>
            item.statId || item.reason).join(', ')}`);
    }
    if (rewards.factionReputation.length) {
        const factions = Array.isArray(sess.factions) ? sess.factions : [];
        for (const { factionId } of rewards.factionReputation) {
            const key = questTextKey(factionId);
            if (!key || (!factions.some(item => item.id === factionId)
                && factions.filter(item => [item.id,item.name].some(value => questTextKey(value) === key)).length > 1))
                pending.push('ambiguous or invalid faction');
        }
        const existing = new Set((Array.isArray(sess.factions) ? sess.factions : [])
            .flatMap(item => [(0, __hordeExtractPorts___.questTextKey)(item.id), (0, __hordeExtractPorts___.questTextKey)(item.name)]));
        const newNames = new Set(rewards.factionReputation.map(entry => (0, __hordeExtractPorts___.questTextKey)(entry.factionId))
            .filter(key => !existing.has(key)));
        if ((sess.factions?.length || 0) + newNames.size > 200) pending.push('faction limit reached');
    }
    if (pending.length) {
        quest.rewardReceipt = pending.join('; ').slice(0, 500);
        return false;
    }
    const receipt = [];
    if (!Array.isArray(sess.inventory)) sess.inventory = [];
    if (modules.inventory) {
        rewards.items.forEach(item => {
            // Each declared reward is one unit. Owning another copy (perhaps
            // from another quest) must not erase this quest's payout.
            sess.inventory.push(item);
            receipt.push(item);
        });
    }
    if (modules.stats) {
        const statRewards = (0, __hordeExtractPorts___.applyPlayerStatChanges)(world, sess, rewards.stats, {
            showToast: false,
            cause: `Quest reward settlement for ${quest.title}.`
        });
        statRewards.applied.forEach(applied => {
            const definition = (world?.hudConfig?.stats || []).find(stat => stat.id === applied.statId);
            receipt.push(`${definition?.name || applied.statId} ${applied.change > 0 ? '+' : ''}${applied.change}`);
        });
    }
    if (modules.relationships || modules.livingWorld) rewards.factionReputation.forEach(entry => {
        const query = (0, __hordeExtractPorts___.questTextKey)(entry.factionId);
        if (!Array.isArray(sess.factions)) sess.factions = [];
        let faction = sess.factions.find(item => item.id === entry.factionId) || sess.factions.find(item =>
            (0, __hordeExtractPorts___.questTextKey)(item.id) === query || (0, __hordeExtractPorts___.questTextKey)(item.name) === query);
        if (!faction && sess.factions.length < 200) {
            faction = {
                id: String(entry.factionId).slice(0, 80),
                name: String(entry.factionId).slice(0, 120),
                reputation: 0,
                influence: 50,
                resources: 50,
                goal: '',
                goalProgress: 0,
                status: 'active',
                territory: [],
                relations: []
            };
            sess.factions.push(faction);
        }
        if (!faction) return;
        const before = Number(faction.reputation) || 0;
        faction.reputation = Math.max(-100, Math.min(100, before + entry.change));
        const delta = faction.reputation - before;
        receipt.push(`${faction.name} reputation ${delta > 0 ? '+' : ''}${delta}`);
    });
    quest.rewardsGranted = true;
    quest.rewardGrantedTurn = sess.turnCount || 1;
    quest.rewardReceipt = receipt.join(' · ') || 'No material reward';
    if (receipt.length) (options.notify || __hordeExtractPorts___.showToast)(`Quest rewards: ${receipt.join(', ')}`, 'success');
    return true;
}

function evaluateQuestObjective(world, sess, objective) {
    if (!objective || objective.status === 'failed') return false;
    let current = Number(objective.current) || 0;
    const targetKey = (0, __hordeExtractPorts___.questTextKey)(objective.target);
    if (objective.type !== 'manual' && !targetKey) current = 0;
    else if (objective.type === 'location') {
        // A visit stays recorded while the player pursues the next objective.
        if (objective.status === 'completed' && current >= objective.required) return true;
        const target = (0, __hordeExtractPorts___.getLocationRef)(world, objective.target);
        // Reaching a room counts as reaching its containing building.
        // Door checks and item use still require the exact physical room.
        current = target && (sess.playerLocation === target.id ||
            globalThis.HordeWorldLore?.within?.(world,sess,sess.playerLocation,target.id)) ? objective.required : 0;
    } else if (objective.type === 'inventory') {
        const byId = (world.entities || []).some(item => item.type === 'item' && item.id === objective.target)
            || (sess.inventory || []).some(item => item?.id === objective.target);
        current = targetKey ? (sess.inventory || []).reduce((total, item) => {
            const itemName = globalThis.HordeRpgMechanics?.itemName(item)
                || (typeof item === 'string' ? item : item?.name || '');
            const key = (0, __hordeExtractPorts___.questTextKey)(itemName);
            if (byId ? item?.id !== objective.target : key !== targetKey) return total;
            const quantity = item && typeof item === 'object' && item.quantity !== undefined
                ? Math.max(0, Math.floor(Number(item.quantity) || 0)) : 1;
            return Number.isSafeInteger(quantity) ? total + quantity : total;
        }, 0) : 0;
    } else if (objective.type === 'stat') {
        const stats = world.hudConfig?.stats || [];
        const matches = stats.filter(stat => [stat.id, stat.name].some(value => questTextKey(value) === targetKey));
        const stat = stats.find(stat => stat.id === objective.target) || (matches.length === 1 && matches[0]);
        current = Number(sess.playerStats?.[stat ? stat.id : objective.target] ?? stat?.value) || 0;
    } else if (objective.type === 'secret') {
        const target = (0, __hordeExtractPorts___.questTextKey)(objective.target);
        current = (sess.revealedSecrets || []).some(label => (0, __hordeExtractPorts___.questTextKey)(label) === target) ? objective.required : 0;
    } else if (objective.type === 'npc_status') {
        const npcId = (0, __hordeExtractPorts___.resolveNpcId)(world, objective.target, sess);
        const expectedRaw = (0, __hordeExtractPorts___.questTextKey)(objective.expected || 'dead');
        const expected = expectedRaw === 'departed' ? 'gone' : expectedRaw;
        const actual = (0, __hordeExtractPorts___.questTextKey)(sess.entityStates?.[npcId]?.status || 'alive');
        current = npcId && actual === expected ? objective.required : 0;
    } else if (objective.type === 'interactable_state') {
        const fixture = (world.entities || []).find(entity => entity.id === objective.target && entity.interactable
            && (!entity.sessionOrigin || entity.sessionOrigin === sess.id));
        const actual = String(sess.entityStates?.[fixture?.id]?.interactableState ?? fixture?.interactable.initialState ?? '')
            .trim().toLowerCase();
        const expected = String(objective.expected || '').split('|').map(state => state.trim().toLowerCase()).filter(Boolean);
        current = fixture && expected.includes(actual) ? objective.required : 0;
    } else if (objective.type === 'thread') {
        const target = (0, __hordeExtractPorts___.questTextKey)(objective.target);
        const thread = (sess.threads || []).find(item =>
            (0, __hordeExtractPorts___.questTextKey)(item.id) === target || (0, __hordeExtractPorts___.questTextKey)(item.text) === target);
        current = thread?.status === 'resolved' ? objective.required : 0;
    }
    objective.current = Math.max(0, Math.min(1e9, current));
    if (objective.status !== 'failed') {
        objective.status = objective.current >= objective.required ? 'completed' : 'active';
    }
    return objective.status === 'completed';
}

function evaluateQuestProgress(world, sess, options = {}) {
    if (!(0, __hordeExtractPorts___.normalizeWorldGameRules)(world).modules.quests) {
        return { changed: false, completed: [], failed: [], rewardsGranted: [], disabled: true };
    }
    (0, __hordeExtractPorts___.normalizeQuestState)(world, sess);
    const result = { changed: false, completed: [], failed: [], rewardsGranted: [] };
    (sess.quests || []).forEach(quest => {
        const beforeStatus = quest.status;
        const beforeObjectives = JSON.stringify(quest.objectives);
        const beforeRewardReceipt = quest.rewardReceipt;
        if (quest.status === 'active' && quest.objectives.length) {
            quest.objectives.forEach(objective => (0, __hordeExtractPorts___.evaluateQuestObjective)(world, sess, objective));
            const required = quest.objectives.filter(objective => !objective.optional);
            if (required.some(objective => objective.status === 'failed')) quest.status = 'failed';
            else if (required.length && required.every(objective => objective.status === 'completed')) quest.status = 'completed';
        }
        if (quest.status !== beforeStatus) {
            quest.updatedTurn = sess.turnCount || 1;
            quest.resolvedTurn = ['completed', 'failed', 'abandoned'].includes(quest.status) ? (sess.turnCount || 1) : null;
            result.changed = true;
            if (quest.status === 'completed') {
                result.completed.push(quest.id);
                (options.notify || __hordeExtractPorts___.showToast)(`Quest completed: ${quest.title}`, 'success');
            } else if (quest.status === 'failed') {
                result.failed.push(quest.id);
                (options.notify || __hordeExtractPorts___.showToast)(`Quest failed: ${quest.title}`, 'info');
            }
        }
        if (JSON.stringify(quest.objectives) !== beforeObjectives) result.changed = true;
        if ((0, __hordeExtractPorts___.grantQuestRewards)(world, sess, quest, options)) {
            result.rewardsGranted.push(quest.id);
            result.changed = true;
        }
        if (quest.rewardReceipt !== beforeRewardReceipt) result.changed = true;
    });
    return result;
}

function applyQuestUpdates(world, sess, updates, options = {}) {
    if (!(0, __hordeExtractPorts___.normalizeWorldGameRules)(world).modules.quests) {
        return { changed: false, completed: [], failed: [], rewardsGranted: [], disabled: true };
    }
    (0, __hordeExtractPorts___.normalizeQuestState)(world, sess);
    if (!Array.isArray(updates)) return (0, __hordeExtractPorts___.evaluateQuestProgress)(world, sess, options);
    updates.slice(0, 100).forEach(rawUpdate => {
        if (!isPlainObject(rawUpdate)) return;
        let quest = (0, __hordeExtractPorts___.findSessionQuest)(sess, rawUpdate.id, rawUpdate.title);
        const tracked = quest?.objectives.some(objective => objective.type !== 'manual');
        const engineTracked = tracked && (!options.editor || quest.objectives.some(objective => objective.type === 'interactable_state'));
        if (!quest) {
            const title = String(rawUpdate.title || '').trim().slice(0, 200);
            if (!title || sess.quests.length >= 500) return;
            quest = {
                id: (0, __hordeExtractPorts___.makeQuestId)(sess, title, rawUpdate.id),
                title,
                description: '',
                giver: '',
                status: 'active',
                objectives: [],
                rewards: (0, __hordeExtractPorts___.normalizeQuestRewards)(null),
                rewardsGranted: false,
                rewardReceipt: '',
                createdTurn: sess.turnCount || 1,
                updatedTurn: sess.turnCount || 1,
                resolvedTurn: null,
                rewardGrantedTurn: null,
                completionNote: ''
            };
            sess.quests.push(quest);
            (options.notify || __hordeExtractPorts___.showToast)(`New quest: ${quest.title}`, 'success');
        }
        if (!engineTracked) {
            if (rawUpdate.title !== undefined) quest.title = String(rawUpdate.title || quest.title).trim().slice(0, 200);
            if (rawUpdate.description !== undefined) quest.description = String(rawUpdate.description || '').trim().slice(0, 1000);
            if (rawUpdate.giver !== undefined) quest.giver = String(rawUpdate.giver || '').trim().slice(0, 160);
            if (rawUpdate.completion_note !== undefined) quest.completionNote = String(rawUpdate.completion_note || '').trim().slice(0, 500);
            if (rawUpdate.rewards !== undefined && !quest.rewardsGranted) quest.rewards = (0, __hordeExtractPorts___.normalizeQuestRewards)(rawUpdate.rewards);
        }
        if (Array.isArray(rawUpdate.objectives)) {
            rawUpdate.objectives.slice(0, 100).forEach((rawObjective, objectiveIndex) => {
                if (!isPlainObject(rawObjective) || rawObjective.type === 'interactable_state') return;
                let objective = quest.objectives.find(item =>
                    (rawObjective.id && (0, __hordeExtractPorts___.questTextKey)(item.id) === (0, __hordeExtractPorts___.questTextKey)(rawObjective.id))
                    || (rawObjective.text && (0, __hordeExtractPorts___.questTextKey)(item.text) === (0, __hordeExtractPorts___.questTextKey)(rawObjective.text)));
                // Preserve the quest contract, while still allowing witnessed
                // progress on an authored manual objective in a mixed quest.
                if (engineTracked && objective?.type !== 'manual') return;
                if (!objective) {
                    if (quest.objectives.length >= 100) return;
                    const ids = new Set(quest.objectives.map(item => item.id.toLowerCase()));
                    objective = (0, __hordeExtractPorts___.normalizeQuestObjective)(rawObjective, objectiveIndex, ids);
                    if (objective.type !== 'manual') {
                        objective.current = 0;
                        objective.status = 'active';
                    }
                    quest.objectives.push(objective);
                } else {
                    if (!engineTracked) {
                        if (rawObjective.text !== undefined) objective.text = String(rawObjective.text || objective.text).trim().slice(0, 240);
                        if ((0, __hordeExtractPorts___.QUEST_OBJECTIVE_TYPES).has(rawObjective.type)) objective.type = rawObjective.type;
                        if (rawObjective.target !== undefined) objective.target = String(rawObjective.target || '').trim().slice(0, 160);
                        if (rawObjective.expected !== undefined || rawObjective.value !== undefined)
                            objective.expected = String(rawObjective.expected || rawObjective.value || '').trim().slice(0, 80);
                        if (rawObjective.required !== undefined) objective.required = Math.max(1, Math.min(1e9, Number(rawObjective.required) || 1));
                        if (rawObjective.optional !== undefined) objective.optional = !!rawObjective.optional;
                    }
                    const hasAbsoluteProgress = rawObjective.current !== undefined;
                    if (hasAbsoluteProgress) objective.current = Math.max(0, Math.min(1e9, Number(rawObjective.current) || 0));
                    // Some models supply both an absolute value and a delta.
                    // Applying both counts the same scene twice; absolute wins.
                    if (!hasAbsoluteProgress && rawObjective.progress_change !== undefined) {
                        objective.current = Math.max(0, Math.min(1e9, objective.current + Number(rawObjective.progress_change || 0)));
                    }
                    if (['active', 'completed', 'failed'].includes(rawObjective.status)) objective.status = rawObjective.status;
                    if (objective.status === 'completed') objective.current = Math.max(objective.current, objective.required);
                    if (objective.type === 'manual') objective.current = Math.min(objective.current, objective.required);
                }
            });
        }
        const previousStatus = quest.status;
        if (!engineTracked && (0, __hordeExtractPorts___.QUEST_STATUSES).has(rawUpdate.status)
            && (options.editor || rawUpdate.status !== 'completed' || quest.objectives.every(o => o.type === 'manual')))
            quest.status = rawUpdate.status;
        if (quest.status !== previousStatus) {
            quest.resolvedTurn = ['completed', 'failed', 'abandoned'].includes(quest.status) ? (sess.turnCount || 1) : null;
        }
        quest.updatedTurn = sess.turnCount || 1;
    });
    (0, __hordeExtractPorts___.normalizeQuestState)(world, sess);
    return (0, __hordeExtractPorts___.evaluateQuestProgress)(world, sess, options);
}

function getQuestPrompt(world, sess) {
    if (!(0, __hordeExtractPorts___.normalizeWorldGameRules)(world).modules.quests) return '';
    (0, __hordeExtractPorts___.normalizeQuestState)(world, sess);
    const active = sess.quests.filter(quest => quest.status === 'active').slice(0, 50);
    const resolved = sess.quests.filter(quest => quest.status !== 'active').slice(-10);
    const lines = ['[PLAYER QUEST LEDGER — AUTHORITATIVE]'];
    if (!active.length) lines.push('No active quests.');
    active.forEach(quest => {
        lines.push(`- [${quest.id}] ${quest.title}${quest.giver ? ` (giver: ${quest.giver})` : ''}`);
        if (quest.description) lines.push(`  ${quest.description}`);
        quest.objectives.forEach(objective => {
            lines.push(`  - [${objective.id}] ${objective.status}: ${objective.text} (${objective.current}/${objective.required}; type=${objective.type}${objective.target ? `; target=${objective.target}` : ''})`);
        });
        const rewards = (0, __hordeExtractPorts___.formatQuestRewardSummary)(quest);
        if (rewards) lines.push(`  Promised rewards: ${rewards}`);
    });
    if (resolved.length) {
        lines.push('Recently resolved:');
        resolved.forEach(quest => lines.push(`- [${quest.id}] ${quest.status}: ${quest.title}${quest.rewardsGranted ? ' (rewards settled)' : ''}`));
    }
    // The ledger used to explain only how to UPDATE quests, so a DM with an
    // empty ledger had no reason to ever create one — the quest system simply
    // never started. State plainly when a quest comes into existence.
    lines.push('WHEN TO OPEN A QUEST: record a new quest only when the current player action knowingly accepts a concrete objective or explicitly sets one. An NPC offer, warning, wish, sarcastic remark, question or open-ended conversation does not create a player obligation. Keep proposals in dialogue until accepted. Update existing quests using their exact IDs when direct evidence changes their progress. Do not invent a quest or deadline to give an ordinary conversation a persistent effect.');
    lines.push('Use these exact quest and objective IDs in quests_update. Never recreate an existing quest under a new title. Manual objectives do not advance automatically: when direct, on-screen evidence fulfills one, include its exact quest ID and objective ID with current set to required and status completed in this turn receipt. Merely reaching an NPC location or knowing hidden lore is not confirmation; leave the objective active until the player witnesses or establishes the fact. The engine evaluates structured objectives and grants declared rewards exactly once; do not duplicate declared rewards through inventory_add or stat_changes.');
    if (active.some(quest => quest.objectives.some(objective => objective.type === 'interactable_state')))
        lines.push('The engine tracks interactable_state objectives from committed fixture states. For a quest with one of these objectives, use quests_update only to report progress on its manual objectives.');
    return `\n${lines.join('\n')}\n`;
}

function extractQuestUpdateDirective(text) {
    const source = String(text || '');
    const updates = [];
    const pattern = /<quest_updates_json>\s*([\s\S]*?)\s*<\/quest_updates_json>/gi;
    let match;
    while ((match = pattern.exec(source)) !== null) {
        try {
            const parsed = JSON.parse(match[1]);
            if (Array.isArray(parsed)) updates.push(...parsed);
        } catch (error) {
            console.warn('Horde Engine: ignored invalid fallback quest update JSON.', error);
        }
    }
    return {
        text: source.replace(pattern, '').trim(),
        updates: updates.slice(0, 100)
    };
}
return { questTextKey, makeQuestId, normalizeQuestRewards, normalizeQuestObjective, normalizeWorldStartingQuests, seedWorldStartingQuests, normalizeQuestState, findSessionQuest, formatQuestRewardSummary, grantQuestRewards, evaluateQuestObjective, evaluateQuestProgress, applyQuestUpdates, getQuestPrompt, extractQuestUpdateDirective };
}
__hordeExtractRoot___.HordeWorldQuests = { create };
})(globalThis);
