/* Living Worlds: society-ui. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function factionRelationLabel(score) {
    if (score >= 70) return 'Sworn allies';
    if (score >= ports.FACTION_ALLY_AT) return 'Allied';
    if (score > 10) return 'Friendly';
    if (score >= -10) return 'Neutral';
    if (score > ports.FACTION_HOSTILE_AT) return 'Wary';
    if (score > -70) return 'Hostile';
    return 'At war';
}

function addWorldFaction(position = 'top') {
    const world = ports.state.editingWorld;
    if (!world) return;
    if (!Array.isArray(world.factions)) world.factions = [];
    if (world.factions.length >= 200) {
        (0, ports.showToast)('200 factions is the limit for one world.', 'error');
        return;
    }
    const faction = (0, ports.normalizeWorldFaction)({ name: `New Faction ${world.factions.length + 1}` }, world.factions.length);
    if (position === 'bottom') world.factions.push(faction);
    else world.factions.unshift(faction);
    // Entity rendering normalizes the authored world and can replace faction
    // records. Run it first so faction controls always bind to the canonical
    // objects that Save World will persist.
    (0, ports.renderWorldEntities)();   // the membership dropdowns gain the new faction
    renderWorldFactions();
    (0, ports.updateWorldTokenCount)();
}

function renderWorldFactions() {
    const world = ports.state.editingWorld;
    const container = document.getElementById('w-factions-list');
    if (!world || !container) return;
    // The editor draws whatever is in memory, and that can arrive from an
    // import or an older save. Repair before drawing rather than trusting the
    // shape — a faction without a territory array used to throw here and take
    // the whole panel down.
    (0, ports.normalizeAuthoredWorld)(world);
    container.innerHTML = '';
    const factions = Array.isArray(world.factions) ? world.factions : [];

    if (!factions.length) {
        container.innerHTML = `
            <div class="form-hint" style="padding:18px; border:1px dashed var(--border); border-radius:10px; text-align:center;">
                No factions yet. Without them, the world has no organised powers to hold ground,
                pursue aims off-screen, or take sides — the AI can still invent factions mid-play,
                but nothing you write here will be waiting at turn one.
            </div>`;
        return;
    }

    factions.forEach((faction, index) => {
        const members = (world.entities || []).filter(entity => entity.factionId === faction.id);
        const territoryNames = faction.territory
            .map(id => (world.locations || []).find(location => location.id === id))
            .filter(Boolean);
        const others = factions.filter(other => other.id !== faction.id);

        const div = document.createElement('div');
        div.className = 'loc-card';
        div.innerHTML = `
            <div style="display:flex; gap:8px; align-items:center; margin-bottom:6px;">
                <input type="text" class="form-input faction-name" value="${(0, ports.escapeHTML)(faction.name || '')}" placeholder="The Ashen Hand" style="font-weight:700;">
                <select class="form-select faction-status" style="max-width:140px;">
                    ${ports.FACTION_STATUSES.map(status => `
                        <option value="${status}" ${faction.status === status ? 'selected' : ''}>${status[0].toUpperCase()}${status.slice(1)}</option>`).join('')}
                </select>
                <button class="tool-btn del-faction" title="Delete faction">✕</button>
            </div>
            <div class="form-hint" style="margin:-4px 0 8px;">
                id <code>${(0, ports.escapeHTML)(faction.id)}</code> ·
                ${members.length ? `${members.length} member${members.length === 1 ? '' : 's'}` : 'no members yet'} ·
                ${territoryNames.length ? `${territoryNames.length} holding${territoryNames.length === 1 ? '' : 's'}` : 'holds no ground'}
            </div>

            <textarea class="form-textarea faction-desc" rows="2" placeholder="Who they are and how the world sees them.">${(0, ports.escapeHTML)(faction.description || '')}</textarea>

            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-top:10px;">
                <div>
                    <label style="display:block; font-size:10px; color:var(--text-3);">Influence <span class="faction-influence-out" style="color:var(--accent);">${faction.influence}</span> <span style="opacity:0.7;">/100 — what they can make happen</span></label>
                    <input type="range" class="faction-influence" min="0" max="100" value="${faction.influence}" style="width:100%;">
                </div>
                <div>
                    <label style="display:block; font-size:10px; color:var(--text-3);">Reputation <span class="faction-reputation-out" style="color:var(--accent);">${faction.reputation}</span> <span style="opacity:0.7;">−100..100 — how the public regards them</span></label>
                    <input type="range" class="faction-reputation" min="-100" max="100" value="${faction.reputation}" style="width:100%;">
                </div>
                <div>
                    <label style="display:block; font-size:10px; color:var(--text-3);">Resources <span style="opacity:0.7;">— coin, arms, supply</span></label>
                    <input type="number" class="form-input faction-resources" min="0" value="${(0, ports.escapeHTML)(String(faction.resources))}">
                </div>
            </div>

            <div style="margin-top:10px;">
                <label style="display:block; font-size:10px; color:var(--text-3);">Current aim</label>
                <input type="text" class="form-input faction-goal" value="${(0, ports.escapeHTML)(faction.goal || '')}" placeholder="Seize the river crossing before the thaw">
                <label style="display:block; font-size:10px; color:var(--text-3); margin-top:8px;">Later aims <span style="opacity:0.7;">— one per line; taken up when the current one is won or lost</span></label>
                <textarea class="form-textarea faction-goal-pool" rows="2" placeholder="Buy the toll rights&#10;Put their own claimant on the seat">${(0, ports.escapeHTML)((faction.goalPool || []).join('\n'))}</textarea>
            </div>

            <div class="secret-group" style="border-color:var(--border);">
                <div class="secret-header">
                    <div class="secret-title" style="color:var(--text-2);">🗺️ Territory — ground they hold</div>
                    <input type="text" class="form-input faction-territory-filter" placeholder="Filter locations…" style="max-width:180px; font-size:11px; padding:3px 6px;">
                </div>
                <div class="faction-territory-list" style="max-height:180px; overflow-y:auto; border:1px solid var(--border); border-radius:8px; padding:6px;"></div>
            </div>

            <div class="secret-group" style="border-color:var(--border);">
                <div class="secret-title" style="color:var(--text-2); margin-bottom:6px;">🤝 Standing with other factions</div>
                ${others.length ? others.map(other => {
                    const score = (faction.relations.find(relation => relation.factionId === other.id) || {}).score || 0;
                    return `
                    <div style="display:grid; grid-template-columns:1fr 2fr 90px; gap:8px; align-items:center; margin-bottom:5px;">
                        <div style="font-size:11px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${(0, ports.escapeHTML)(other.name || other.id)}</div>
                        <input type="range" class="faction-relation" data-other="${(0, ports.escapeHTML)(other.id)}" min="-100" max="100" value="${score}">
                        <div class="faction-relation-out" data-other="${(0, ports.escapeHTML)(other.id)}" style="font-size:10px; color:var(--text-3); text-align:right;">${factionRelationLabel(score)} (${score})</div>
                    </div>`;
                }).join('') + `<div class="form-hint" style="margin-top:4px;">Standing is mutual — setting it here sets it on both sides, which is how the world then drifts it.</div>`
                : `<div class="form-hint">Add a second faction to set who stands with whom.</div>`}
            </div>
        `;

        // --- Territory ---
        const territoryList = div.querySelector('.faction-territory-list');
        const renderTerritory = (filter = '') => {
            const needle = filter.trim().toLowerCase();
            const regions = {};
            (world.locations || []).forEach(location => {
                const label = `${location.name || ''} ${location.id}`.toLowerCase();
                if (needle && !label.includes(needle)) return;
                const region = location.region || 'No Region';
                (regions[region] = regions[region] || []).push(location);
            });
            const names = Object.keys(regions).sort();
            if (!names.length) {
                territoryList.innerHTML = `<div class="form-hint">No location matches that filter.</div>`;
                return;
            }
            territoryList.innerHTML = names.map(region => {
                const inRegion = regions[region];
                const allHeld = inRegion.every(location => faction.territory.includes(location.id));
                return `
                <div style="margin-bottom:6px;">
                    <label style="display:flex; align-items:center; gap:6px; font-size:10px; color:var(--text-3); text-transform:uppercase; letter-spacing:0.04em;">
                        <input type="checkbox" class="faction-region-all" data-region="${(0, ports.escapeHTML)(region)}" ${allHeld ? 'checked' : ''}>
                        ${(0, ports.escapeHTML)(region)}
                    </label>
                    ${inRegion.map(location => `
                        <label style="display:flex; align-items:center; gap:6px; font-size:11px; padding-left:14px;">
                            <input type="checkbox" class="faction-territory" data-loc="${(0, ports.escapeHTML)(location.id)}" ${faction.territory.includes(location.id) ? 'checked' : ''}>
                            ${(0, ports.escapeHTML)(location.name || location.id)}
                        </label>`).join('')}
                </div>`;
            }).join('');

            territoryList.querySelectorAll('.faction-territory').forEach(box => {
                box.onchange = () => {
                    const id = box.dataset.loc;
                    if (box.checked) {
                        if (!faction.territory.includes(id)) faction.territory.push(id);
                    } else {
                        faction.territory = faction.territory.filter(held => held !== id);
                    }
                    renderTerritory(filter);
                    (0, ports.updateWorldTokenCount)();
                };
            });
            territoryList.querySelectorAll('.faction-region-all').forEach(box => {
                box.onchange = () => {
                    const ids = regions[box.dataset.region].map(location => location.id);
                    if (box.checked) {
                        ids.forEach(id => { if (!faction.territory.includes(id)) faction.territory.push(id); });
                    } else {
                        faction.territory = faction.territory.filter(held => !ids.includes(held));
                    }
                    renderTerritory(filter);
                    (0, ports.updateWorldTokenCount)();
                };
            });
        };
        renderTerritory();
        div.querySelector('.faction-territory-filter').oninput = (e) => renderTerritory(e.target.value);

        // --- Identity and standing ---
        div.querySelector('.faction-name').oninput = (e) => {
            faction.name = e.target.value.slice(0, 120);
            (0, ports.updateWorldTokenCount)();
        };
        // Renaming changes the label everywhere it is referenced, so redraw once
        // the author is done rather than on every keystroke.
        div.querySelector('.faction-name').onchange = () => { (0, ports.renderWorldEntities)(); renderWorldFactions(); };
        div.querySelector('.faction-status').onchange = (e) => { faction.status = e.target.value; };
        div.querySelector('.faction-desc').oninput = (e) => {
            faction.description = e.target.value.slice(0, 600);
            (0, ports.updateWorldTokenCount)();
        };
        div.querySelector('.faction-goal').oninput = (e) => {
            faction.goal = e.target.value.slice(0, 240);
            (0, ports.updateWorldTokenCount)();
        };
        div.querySelector('.faction-goal-pool').oninput = (e) => {
            faction.goalPool = String(e.target.value || '').split('\n')
                .map(line => line.trim().slice(0, 240)).filter(Boolean).slice(0, 20);
            (0, ports.updateWorldTokenCount)();
        };
        div.querySelector('.faction-resources').onchange = (e) => {
            faction.resources = livingClamp(parseInt(e.target.value) || 0, 0, 999999);
            e.target.value = faction.resources;
        };
        [['influence', 0, 100], ['reputation', -100, 100]].forEach(([field, min, max]) => {
            const slider = div.querySelector(`.faction-${field}`);
            const output = div.querySelector(`.faction-${field}-out`);
            slider.oninput = () => {
                faction[field] = livingClamp(parseInt(slider.value) || 0, min, max);
                output.textContent = faction[field];
            };
        });

        div.querySelectorAll('.faction-relation').forEach(slider => {
            slider.oninput = () => {
                const otherId = slider.dataset.other;
                const other = factions.find(item => item.id === otherId);
                const score = livingClamp(parseInt(slider.value) || 0, -100, 100);
                // Both sides, because the living world treats standing as mutual.
                [[faction, other], [other, faction]].forEach(([from, to]) => {
                    if (!from || !to) return;
                    if (!Array.isArray(from.relations)) from.relations = [];
                    const relation = from.relations.find(item => item.factionId === to.id);
                    if (relation) relation.score = score;
                    else from.relations.push({ factionId: to.id, score });
                });
                div.querySelector(`.faction-relation-out[data-other="${otherId}"]`).textContent =
                    `${factionRelationLabel(score)} (${score})`;
            };
            // The other faction's own card must show the change too.
            slider.onchange = () => renderWorldFactions();
        });

        div.querySelector('.del-faction').onclick = () => {
            if (!confirm(`Delete "${faction.name || faction.id}"? Members and holdings lose their link to it.`)) return;
            world.factions.splice(index, 1);
            // Nothing may be left pointing at a faction that no longer exists.
            world.factions.forEach(other => {
                other.relations = (other.relations || []).filter(relation => relation.factionId !== faction.id);
            });
            (world.entities || []).forEach(entity => {
                if (entity.factionId === faction.id) delete entity.factionId;
            });
            if (!world.factions.length) delete world.factions;
            (0, ports.renderWorldEntities)();
            renderWorldFactions();
            (0, ports.updateWorldTokenCount)();
        };

        container.appendChild(div);
    });
}

function addWorldStartingLife() {
    const world = ports.state.editingWorld;
    if (!world) return;
    (0, ports.normalizeWorldSandboxConfig)(world);
    world.startingLives.push({
        id: `origin_${Date.now()}`,
        name: `New Starting Life ${world.startingLives.length + 1}`,
        icon: '◈',
        role: 'wanderer',
        socialRank: 'commoner',
        description: '',
        startLocationId: world.startLocationId || world.locations?.[0]?.id || '',
        homeLocationId: '',
        householdId: '',
        groupIds: [],
        startingRelationships: [],
        factionId: '',
        factionReputation: 0,
        title: '',
        outfit: '',
        inventory: [],
        obligations: [],
        privileges: [],
        skills: [],
        perks: [],
        legalStatus: 'free',
        holdings: [],
        statOverrides: {},
        intro: ''
    });
    renderWorldSandboxStudio();
}

function renderWorldSandboxStudio() {
    const world = ports.state.editingWorld;
    const list = document.getElementById('w-world-origins-list');
    if (!world || !list) return;
    const config = (0, ports.normalizeWorldSandboxConfig)(world);
    const setChecked = (id, value) => { const input = document.getElementById(id); if (input) input.checked = !!value; };
    setChecked('w-sandbox-enabled', config.enabled);
    setChecked('w-sandbox-door-access', config.doorAccess);
    setChecked('w-sandbox-politics', config.politics);
    setChecked('w-sandbox-conflict', config.conflict);
    setChecked('w-sandbox-law', config.law);
    setChecked('w-sandbox-seasons', config.seasons);
    setChecked('w-sandbox-growth', config.growth);
    document.getElementById('w-sandbox-scale').value = config.scale;
    document.getElementById('w-sandbox-calendar').value = config.calendar;
    document.getElementById('w-sandbox-season-days').value = config.seasonDays;
    document.getElementById('w-sandbox-principles').value = config.principles;
    list.innerHTML = '';
    if (!world.startingLives.length) {
        list.innerHTML = '<div class="form-hint" style="padding:18px; text-align:center; border:1px dashed var(--border); border-radius:12px;">No starting lives yet. The world will use its single default start.</div>';
        return;
    }
    const locationOptions = (world.locations || []).map(location =>
        `<option value="${(0, ports.escapeHTML)(location.id)}">${(0, ports.escapeHTML)(location.name)}</option>`).join('');
    const factionOptions = (world.factions || []).map(faction =>
        `<option value="${(0, ports.escapeHTML)(faction.id)}">${(0, ports.escapeHTML)(faction.name)}</option>`).join('');
    const groups = Array.isArray(world.groups) ? world.groups : [];
    const householdOptions = groups.filter(group => ['household', 'family'].includes(String(group.type || '').toLowerCase())).map(group =>
        `<option value="${(0, ports.escapeHTML)(group.id)}">${(0, ports.escapeHTML)(group.name)}</option>`).join('');
    const relationshipPeople = (world.entities || []).filter(entity => entity.type === 'npc');
    const ensureOptions = (id, values) => {
        let datalist = document.getElementById(id);
        if (!datalist) {
            datalist = document.createElement('datalist');
            datalist.id = id;
            document.body.appendChild(datalist);
        }
        datalist.innerHTML = [...new Set(values.filter(Boolean))]
            .map(value => `<option value="${(0, ports.escapeHTML)(value)}"></option>`).join('');
    };
    ensureOptions('world-origin-icons', ['◈', '⚔️', '👑', '🛡️', '🏹', '🪓', '🧙', '🎭', '🔧', '📚', '🌾', '💰', '🕵️', '💉', '🚀']);
    ensureOptions('world-origin-roles', ['wanderer', 'peasant', 'student', 'merchant', 'guard', 'knight', 'healer', 'criminal', 'noble', 'ruler',
        ...world.startingLives.map(life => life.role)]);
    ensureOptions('world-origin-ranks', ['outcast', 'enslaved', 'commoner', 'artisan', 'retainer', 'gentry', 'nobility', 'royalty',
        ...world.startingLives.map(life => life.socialRank)]);
    ensureOptions('world-origin-legal', ['free', 'citizen', 'resident', 'visitor', 'indentured', 'wanted', 'imprisoned', 'exiled', 'protected',
        ...world.startingLives.map(life => life.legalStatus)]);
    world.startingLives.forEach((life, index) => {
        const statDefinitions = [...(world.hudConfig?.stats || [])];
        Object.keys(life.statOverrides || {}).forEach(id => {
            if (!statDefinitions.some(stat => stat.id === id)) statDefinitions.push({ id, name: id });
        });
        const statControls = statDefinitions.length
            ? `<div class="origin-wide smart-field-group"><span class="smart-field-label">Starting stat overrides <small>Leave blank to use the world's default</small></span><div class="origin-stat-grid">${statDefinitions.map(stat => `<label><span>${(0, ports.escapeHTML)(stat.name || stat.id)}</span><input class="form-input origin-stat-override" type="number" data-stat-id="${(0, ports.escapeHTML)(stat.id)}" value="${life.statOverrides?.[stat.id] == null ? '' : (0, ports.escapeHTML)(String(life.statOverrides[stat.id]))}" placeholder="Default"></label>`).join('')}</div></div>`
            : '<div class="origin-wide form-hint">Add HUD stats under Systems to configure starting stat overrides here.</div>';
        const card = document.createElement('div');
        card.className = 'sandbox-origin-editor';
        card.innerHTML = `
            <div class="sandbox-origin-editor-grid">
                <input class="form-input origin-name" value="${(0, ports.escapeHTML)(life.name)}" placeholder="Starting life name">
                <input class="form-input origin-icon" list="world-origin-icons" value="${(0, ports.escapeHTML)(life.icon)}" placeholder="Choose an icon">
                <input class="form-input origin-role" list="world-origin-roles" value="${(0, ports.escapeHTML)(life.role)}" placeholder="Choose or enter a role">
                <input class="form-input origin-rank" list="world-origin-ranks" value="${(0, ports.escapeHTML)(life.socialRank)}" placeholder="Choose or enter a social rank">
                <input class="form-input origin-title" value="${(0, ports.escapeHTML)(life.title)}" placeholder="Title (optional)">
                <input class="form-input origin-legal" list="world-origin-legal" value="${(0, ports.escapeHTML)(life.legalStatus)}" placeholder="Choose or enter legal status">
                <label class="origin-structured-field"><span>Opening location</span><select class="form-select origin-location"><option value="">World default</option>${locationOptions}</select></label>
                <label class="origin-structured-field"><span>Player home</span><select class="form-select origin-home"><option value="">Let initializer fill this</option>${locationOptions}</select></label>
                <label class="origin-structured-field"><span>Family / household</span><select class="form-select origin-household"><option value="">No authored household</option>${householdOptions}</select></label>
                <select class="form-select origin-faction"><option value="">No starting allegiance</option>${factionOptions}</select>
                <input class="form-input origin-faction-rep" type="number" min="-100" max="100" value="${life.factionReputation}" placeholder="Faction reputation">
                <textarea class="form-textarea origin-desc origin-wide" rows="2" placeholder="What this life feels like and what makes its opening distinct.">${(0, ports.escapeHTML)(life.description)}</textarea>
                <div class="origin-wide origin-authored-network">
                    <div class="origin-network-heading"><div><strong>Authored social position</strong><small>These choices override the initializer model.</small></div></div>
                    <div class="origin-group-options">${groups.length ? groups.map(group => `<label><input type="checkbox" class="origin-group-id" value="${(0, ports.escapeHTML)(group.id)}" ${(life.groupIds || []).includes(group.id) ? 'checked' : ''}><span>${(0, ports.escapeHTML)(group.name)}<small>${(0, ports.escapeHTML)(group.type || 'group')}</small></span></label>`).join('') : '<span class="form-hint">Create a household, company or group under Society to assign it here.</span>'}</div>
                    <div class="origin-network-heading"><div><strong>Starting relationships</strong><small>Connect the player to existing authored characters.</small></div><button type="button" class="btn btn-ghost add-origin-relationship">+ Add relationship</button></div>
                    <div class="origin-relationship-list"></div>
                </div>
                <input class="form-input origin-inventory origin-wide" value="${(0, ports.escapeHTML)((life.inventory || []).map(item => globalThis.HordeRpgMechanics?.itemName(item) || String(item || '')).filter(Boolean).join(', '))}" placeholder="Starting possessions, comma separated">
                ${statControls}
                <textarea class="form-textarea origin-obligations" rows="3" placeholder="Obligations, one per line">${(0, ports.escapeHTML)((life.obligations || []).join('\n'))}</textarea>
                <textarea class="form-textarea origin-privileges" rows="3" placeholder="Privileges, one per line">${(0, ports.escapeHTML)((life.privileges || []).join('\n'))}</textarea>
                <textarea class="form-textarea origin-skills" rows="3" placeholder="World-specific skills, one per line">${(0, ports.escapeHTML)((life.skills || []).join('\n'))}</textarea>
                <textarea class="form-textarea origin-perks" rows="3" placeholder="Starting perks, one per line">${(0, ports.escapeHTML)((life.perks || []).join('\n'))}</textarea>
                <textarea class="form-textarea origin-holdings" rows="3" placeholder="Holdings, comma separated">${(0, ports.escapeHTML)((life.holdings || []).join(', '))}</textarea>
                <textarea class="form-textarea origin-outfit origin-wide" rows="2" placeholder="Starting clothing / visible status">${(0, ports.escapeHTML)(life.outfit || '')}</textarea>
                <textarea class="form-textarea origin-intro origin-wide" rows="4" placeholder="Optional exact opening narration for this life">${(0, ports.escapeHTML)(life.intro || '')}</textarea>
            </div>
            <div class="sandbox-origin-editor-actions"><button class="btn btn-danger delete-origin">Delete starting life</button></div>`;
        card.querySelector('.origin-location').value = life.startLocationId || '';
        card.querySelector('.origin-home').value = life.homeLocationId || '';
        card.querySelector('.origin-household').value = life.householdId || '';
        card.querySelector('.origin-faction').value = life.factionId || '';
        const bind = (selector, field, transform = value => value) => {
            card.querySelector(selector).oninput = event => { life[field] = transform(event.target.value); (0, ports.updateWorldTokenCount)(); };
        };
        bind('.origin-name', 'name', value => value.slice(0, 100));
        bind('.origin-icon', 'icon', value => value.slice(0, 8));
        bind('.origin-role', 'role', value => value.slice(0, 100));
        bind('.origin-rank', 'socialRank', value => value.slice(0, 80));
        bind('.origin-title', 'title', value => value.slice(0, 120));
        bind('.origin-legal', 'legalStatus', value => value.slice(0, 100));
        bind('.origin-desc', 'description', value => value.slice(0, 500));
        bind('.origin-inventory', 'inventory', value => value.split(',').map(item => item.trim()).filter(Boolean).slice(0, 60));
        bind('.origin-obligations', 'obligations', value => value.split('\n').map(item => item.trim()).filter(Boolean).slice(0, 30));
        bind('.origin-privileges', 'privileges', value => value.split('\n').map(item => item.trim()).filter(Boolean).slice(0, 30));
        bind('.origin-skills', 'skills', value => value.split('\n').map(item => item.trim()).filter(Boolean).slice(0, 40));
        bind('.origin-perks', 'perks', value => value.split('\n').map(item => item.trim()).filter(Boolean).slice(0, 40));
        bind('.origin-holdings', 'holdings', value => value.split(',').map(item => item.trim()).filter(Boolean).slice(0, 30));
        bind('.origin-outfit', 'outfit', value => value.slice(0, 300));
        bind('.origin-intro', 'intro', value => value.slice(0, 6000));
        card.querySelector('.origin-location').onchange = event => { life.startLocationId = event.target.value; };
        card.querySelector('.origin-home').onchange = event => { life.homeLocationId = event.target.value; };
        card.querySelector('.origin-household').onchange = event => {
            life.householdId = event.target.value;
            life.groupIds = Array.isArray(life.groupIds) ? life.groupIds : [];
            if (life.householdId && !life.groupIds.includes(life.householdId)) life.groupIds.unshift(life.householdId);
            card.querySelectorAll('.origin-group-id').forEach(input => { input.checked = life.groupIds.includes(input.value); });
            (0, ports.updateWorldTokenCount)();
        };
        card.querySelectorAll('.origin-group-id').forEach(input => input.onchange = () => {
            life.groupIds = [...card.querySelectorAll('.origin-group-id:checked')].map(item => item.value);
            if (life.householdId && !life.groupIds.includes(life.householdId)) {
                life.householdId = '';
                card.querySelector('.origin-household').value = '';
            }
            (0, ports.updateWorldTokenCount)();
        });
        const relationshipList = card.querySelector('.origin-relationship-list');
        const renderStartingRelationships = () => {
            life.startingRelationships = Array.isArray(life.startingRelationships) ? life.startingRelationships : [];
            relationshipList.innerHTML = '';
            if (!life.startingRelationships.length) relationshipList.innerHTML = '<span class="form-hint">No authored player relationships. The initializer may fill gaps.</span>';
            life.startingRelationships.forEach((relationship, relationshipIndex) => {
                const person = relationshipPeople.find(entity => entity.id === relationship.npcId);
                const row = document.createElement('div');
                row.className = 'origin-relationship-row';
                row.innerHTML = `<label><span>Character</span><input class="form-input origin-relationship-person" list="origin-people-${(0, ports.escapeHTML)(life.id)}" value="${(0, ports.escapeHTML)(person?.name || relationship.npcId || '')}" placeholder="Search existing character"></label><label><span>Relationship</span><input class="form-input origin-relationship-label" value="${(0, ports.escapeHTML)(relationship.label || '')}" placeholder="Mother, boss, friend…"></label><label><span>Starting attitude</span><select class="form-select origin-relationship-disposition"><option value="15">Hostile</option><option value="35">Wary</option><option value="50">Neutral</option><option value="65">Friendly</option><option value="82">Close</option></select></label><button type="button" class="btn btn-ghost remove-origin-relationship" aria-label="Remove starting relationship">✕</button>`;
                row.querySelector('.origin-relationship-disposition').value = String([15, 35, 50, 65, 82].reduce((best, value) => Math.abs(value - Number(relationship.disposition ?? 50)) < Math.abs(best - Number(relationship.disposition ?? 50)) ? value : best, 50));
                row.querySelector('.origin-relationship-person').onchange = event => {
                    const query = event.target.value.trim().toLowerCase();
                    const match = relationshipPeople.find(entity => entity.id.toLowerCase() === query || entity.name.toLowerCase() === query);
                    relationship.npcId = match?.id || '';
                    event.target.setCustomValidity(match ? '' : 'Choose an existing character from the list.');
                    (0, ports.updateWorldTokenCount)();
                };
                row.querySelector('.origin-relationship-label').oninput = event => { relationship.label = event.target.value.slice(0, 100); (0, ports.updateWorldTokenCount)(); };
                row.querySelector('.origin-relationship-disposition').onchange = event => { relationship.disposition = Number(event.target.value); (0, ports.updateWorldTokenCount)(); };
                row.querySelector('.remove-origin-relationship').onclick = () => { life.startingRelationships.splice(relationshipIndex, 1); renderStartingRelationships(); (0, ports.updateWorldTokenCount)(); };
                relationshipList.appendChild(row);
            });
        };
        let peopleList = document.getElementById(`origin-people-${life.id}`);
        if (!peopleList) {
            peopleList = document.createElement('datalist');
            peopleList.id = `origin-people-${life.id}`;
            peopleList.innerHTML = relationshipPeople.map(person => `<option value="${(0, ports.escapeHTML)(person.name)}">${(0, ports.escapeHTML)(person.id)}</option>`).join('');
            card.appendChild(peopleList);
        }
        card.querySelector('.add-origin-relationship').onclick = () => {
            life.startingRelationships = Array.isArray(life.startingRelationships) ? life.startingRelationships : [];
            life.startingRelationships.push({ npcId: '', label: '', disposition: 65 });
            renderStartingRelationships();
        };
        renderStartingRelationships();
        card.querySelector('.origin-faction').onchange = event => { life.factionId = event.target.value; };
        card.querySelector('.origin-faction-rep').onchange = event => {
            life.factionReputation = livingClamp(event.target.value, -100, 100);
            event.target.value = life.factionReputation;
        };
        card.querySelectorAll('.origin-stat-override').forEach(input => {
            input.onchange = event => {
                const id = event.target.dataset.statId;
                const raw = event.target.value.trim();
                life.statOverrides = isPlainObject(life.statOverrides) ? life.statOverrides : {};
                if (!raw || !Number.isFinite(Number(raw))) {
                    delete life.statOverrides[id];
                    event.target.value = '';
                } else {
                    life.statOverrides[id] = Number(raw);
                    event.target.value = String(life.statOverrides[id]);
                }
                (0, ports.updateWorldTokenCount)();
            };
        });
        card.querySelector('.delete-origin').onclick = () => {
            world.startingLives.splice(index, 1);
            renderWorldSandboxStudio();
            (0, ports.updateWorldTokenCount)();
        };
        list.appendChild(card);
    });
}

function addWorldLore() {
    const entry = {
        id: 'lore_' + Date.now(),
        keyword: 'New Topic',
        text: 'Information about this topic...'
    };
    ports.state.editingWorld.lorebook = ports.state.editingWorld.lorebook || [];
    ports.state.editingWorld.lorebook.push(entry);
    (0, ports.renderWorldLore)();
}

async function generateNpcSchedule(npc, world) {
    if (!(0, ports.hasApiCredentials)()) { (0, ports.showToast)('API Key missing (Settings).', 'error'); return false; }
    if (!world.locations || world.locations.length === 0) { (0, ports.showToast)('Add locations first.', 'error'); return false; }

    const locManifest = world.locations
        .map(l => `- id: "${l.id}" | ${l.name}${l.description ? ` — ${l.description.slice(0, 80)}` : ''}`)
        .join('\n');
    const homeLoc = world.locations.find(l => l.id === npc.homeLocation || l.name === npc.homeLocation);

    const prompt = `WORLD: ${world.name} — ${world.description || ''}

NPC: ${npc.name}
Description: ${npc.description || 'Unknown'}
${npc.persona ? `Personality: ${npc.persona}` : ''}
${homeLoc ? `Home: ${homeLoc.name}` : 'No fixed home.'}

AVAILABLE LOCATIONS (you MUST use only these ids):
${locManifest}

Design this NPC's believable weekly routine: 5-10 time blocks covering ordinary weekdays plus any meaningfully different weekend behavior. Use days:["weekday"], days:["weekend"], or named weekdays where needed; omit days only for something that happens every day. Include waking/home, work or school, and evening behavior. Activities should be specific and in-world, not generic.

Return ONLY this JSON, nothing else:
{"schedule": [{"time": "07:00", "locationId": "<id from list>", "activity": "<short specific activity>", "days": ["weekday"]}]}`;

    const { response, data: schedulePayload } = await HordeWorldModelClient.json({
        url: (0, ports.apiBase)() + '/chat/completions',
        init: { method: 'POST', headers: { 'Content-Type': 'application/json', ...(0, ports.authHeaders)() } },
        body: {
            model: world.model || ports.state.globalSettings.defaultModel,
            max_tokens: 900,
            messages: [
                { role: 'system', content: 'You are a world-simulation designer. You output only valid JSON.' },
                { role: 'user', content: prompt }
            ]
        }
    });
    if (!response.ok) throw new Error(schedulePayload?.error?.message || response.statusText);
    const raw = schedulePayload?.choices?.[0]?.message?.content || '';
    const parsed = (0, ports.extractJSON)(raw);
    const blocks = Array.isArray(parsed) ? parsed : parsed.schedule;
    if (!Array.isArray(blocks) || blocks.length === 0) throw new Error('Model returned no schedule blocks');

    // Validate: real times, real locations (fuzzy-heal bad ids), chronological order
    const cleaned = blocks
        .map(b => {
            const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || '') ? b.time : null;
            const loc = world.locations.find(l => l.id === b.locationId) || (0, ports.findFuzzyLocation)(b.locationId || '', world.locations);
            if (!time || !loc) return null;
            const days = (Array.isArray(b.days) ? b.days : (b.day ? [b.day] : []))
                .map(day => String(day || '').trim()).filter(Boolean).slice(0, 7);
            return { time, locationId: loc.id, activity: (b.activity || '').slice(0, 120), ...(days.length ? { days } : {}) };
        })
        .filter(Boolean)
        .sort((a, b) => a.time.localeCompare(b.time));

    if (cleaned.length === 0) throw new Error('No valid blocks after validation');
    npc.schedule = cleaned;
    return true;
}

function renderWorldScheduler() {
    const world = ports.state.editingWorld;
    const container = document.getElementById('scheduler-npc-list');
    if (!world || !container) return;

    container.innerHTML = '';
    const npcs = world.entities.filter(e => e.type === 'npc');

    if (npcs.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-3);">No NPCs found in this world. Add NPCs first to set their schedules.</div>';
        return;
    }

    npcs.forEach(npc => {
        const div = document.createElement('div');
        div.className = 'studio-card';
        div.style.padding = '20px';
        div.style.background = 'var(--surface2)';

        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                <h3 style="margin:0; color:var(--accent);">${(0, ports.escapeHTML)(npc.name)}</h3>
                <div style="display:flex; gap:8px;">
                    <button class="btn btn-ghost gen-sched-btn" style="font-size:0.75rem; color:var(--accent);">✨ Auto-Generate</button>
                    <button class="btn btn-ghost add-block-btn" style="font-size:0.75rem;">+ Add Time Block</button>
                </div>
            </div>
            <div class="blocks-container" style="display:flex; flex-direction:column; gap:10px;">
                ${(npc.schedule || []).map((block, idx) => {
                    const selectedDays = (Array.isArray(block.days) ? block.days : (block.day ? [block.day] : []))
                        .map(day => String(day || '').trim().toLowerCase()).filter(Boolean);
                    const everyDay = !selectedDays.length || selectedDays.some(day => /^(daily|everyday)$/.test(day));
                    const dayChoices = [
                        ['weekday', 'Weekdays'], ['weekend', 'Weekend'], ['monday', 'Mon'], ['tuesday', 'Tue'],
                        ['wednesday', 'Wed'], ['thursday', 'Thu'], ['friday', 'Fri'], ['saturday', 'Sat'], ['sunday', 'Sun']
                    ];
                    return `
                    <div class="world-schedule-block">
                        <div style="flex:1">
                            <label style="font-size:10px; opacity:0.6; display:block; margin-bottom:4px;">Start Time</label>
                            <input type="time" class="form-input block-time" value="${(0, ports.escapeHTML)(block.time)}" data-idx="${idx}">
                        </div>
                        <div class="world-schedule-days">
                            <label style="font-size:10px; opacity:0.6; display:block; margin-bottom:4px;">Days</label>
                            <div class="smart-chip-picker" role="group" aria-label="Schedule days">
                                <label><input type="checkbox" class="block-day" data-idx="${idx}" data-day="daily" ${everyDay ? 'checked' : ''}><span>Every day</span></label>
                                ${dayChoices.map(([value, label]) => `<label><input type="checkbox" class="block-day" data-idx="${idx}" data-day="${value}" ${!everyDay && selectedDays.includes(value) ? 'checked' : ''}><span>${label}</span></label>`).join('')}
                            </div>
                        </div>
                        <div style="flex:2">
                            <label style="font-size:10px; opacity:0.6; display:block; margin-bottom:4px;">Location</label>
                            <select class="form-select block-loc" data-idx="${idx}">
                                <option value="">Select Location...</option>
                                ${world.locations.map(l => `<option value="${(0, ports.escapeHTML)(l.id)}" ${l.id === block.locationId ? 'selected' : ''}>${(0, ports.escapeHTML)(l.name)}</option>`).join('')}
                            </select>
                        </div>
                        <div style="flex:3">
                            <label style="font-size:10px; opacity:0.6; display:block; margin-bottom:4px;">Activity / Intent</label>
                            <input type="text" class="form-input block-act" placeholder="e.g. Sleeping, Patrolling..." value="${(0, ports.escapeHTML)(block.activity || '')}" data-idx="${idx}">
                        </div>
                        <button class="tool-btn del-block-btn" data-idx="${idx}" style="align-self:flex-end; margin-bottom:5px;">✕</button>
                    </div>
                `; }).join('')}
            </div>
        `;

        div.querySelector('.add-block-btn').onclick = () => {
            if (!npc.schedule) npc.schedule = [];
            npc.schedule.push({ time: '08:00', locationId: '', activity: '' });
            renderWorldScheduler();
        };

        div.querySelector('.gen-sched-btn').onclick = async (e) => {
            const btn = e.target;
            if (npc.schedule && npc.schedule.length > 0 && !confirm(`${npc.name} already has a schedule. Replace it?`)) return;
            btn.disabled = true;
            btn.textContent = '⏳ Designing...';
            try {
                await generateNpcSchedule(npc, world);
                (0, ports.showToast)(`Schedule generated for ${npc.name}`, 'success');
                renderWorldScheduler();
            } catch (err) {
                (0, ports.showToast)(`Generation failed: ${err.message}`, 'error');
                btn.disabled = false;
                btn.textContent = '✨ Auto-Generate';
            }
        };

        div.querySelectorAll('.block-time').forEach(inp => {
            inp.onchange = (e) => { npc.schedule[e.target.dataset.idx].time = e.target.value; };
        });
        div.querySelectorAll('.block-loc').forEach(sel => {
            sel.onchange = (e) => { npc.schedule[e.target.dataset.idx].locationId = e.target.value; };
        });
        div.querySelectorAll('.block-day').forEach(input => {
            input.onchange = event => {
                const index = Number(event.target.dataset.idx);
                const group = [...div.querySelectorAll(`.block-day[data-idx="${index}"]`)];
                const daily = group.find(control => control.dataset.day === 'daily');
                if (event.target.dataset.day === 'daily' && event.target.checked) {
                    group.forEach(control => { if (control !== daily) control.checked = false; });
                    delete npc.schedule[index].days;
                    return;
                }
                if (event.target.dataset.day !== 'daily' && event.target.checked && daily) daily.checked = false;
                const days = group.filter(control => control.dataset.day !== 'daily' && control.checked)
                    .map(control => control.dataset.day);
                if (days.length) npc.schedule[index].days = days;
                else {
                    if (daily) daily.checked = true;
                    delete npc.schedule[index].days;
                }
            };
        });
        div.querySelectorAll('.block-act').forEach(inp => {
            inp.oninput = (e) => { npc.schedule[e.target.dataset.idx].activity = e.target.value; };
        });
        div.querySelectorAll('.del-block-btn').forEach(btn => {
            btn.onclick = () => {
                npc.schedule.splice(btn.dataset.idx, 1);
                renderWorldScheduler();
            };
        });

        container.appendChild(div);
    });
}
return {
    factionRelationLabel,
    addWorldFaction,
    renderWorldFactions,
    addWorldStartingLife,
    renderWorldSandboxStudio,
    addWorldLore,
    generateNpcSchedule,
    renderWorldScheduler
};
}
const api = Object.freeze({ create });
root.HordeWorldEditorSocietyUi = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
