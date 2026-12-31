/* Living Worlds: locations-ui. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function ensureWorldDirectoryState(world) {
    if (ports.worldStudioListState.worldId === world?.id) return;
    ports.worldStudioListState.worldId = world?.id || '';
    ports.worldStudioListState.locations = { query: '', page: 0, filter: 'all' };
    ports.worldStudioListState.people = { query: '', page: 0, filter: 'all', groupBy: 'household' };
    ports.worldStudioListState.items = { query: '', page: 0, filter: 'all', groupBy: 'location' };
}

function getWorldStudioListPage(kind, items, searchText) {
    const worldId = ports.state.editingWorld?.id || '';
    if (ports.worldStudioListState.worldId !== worldId) {
        ports.worldStudioListState.worldId = worldId;
        ports.worldStudioListState.locations = { query: '', page: 0 };
        ports.worldStudioListState.people = { query: '', page: 0, filter: 'all', groupBy: 'household' };
        ports.worldStudioListState.items = { query: '', page: 0, filter: 'all', groupBy: 'location' };
    }
    const view = ports.worldStudioListState[kind];
    const query = view.query.trim().toLowerCase();
    const filtered = query ? items.filter(item => searchText(item).toLowerCase().includes(query)) : items;
    const pages = Math.max(1, Math.ceil(filtered.length / ports.WORLD_STUDIO_PAGE_SIZE));
    view.page = Math.max(0, Math.min(view.page, pages - 1));
    return { view, filtered, pages, items: filtered.slice(view.page * ports.WORLD_STUDIO_PAGE_SIZE, (view.page + 1) * ports.WORLD_STUDIO_PAGE_SIZE) };
}

function appendWorldStudioListToolbar(container, kind, pageData, rerender, noun) {
    const toolbar = document.createElement('div');
    toolbar.style.cssText = 'display:flex;gap:8px;align-items:center;position:sticky;top:0;z-index:4;padding:10px;margin-bottom:12px;background:var(--surface);border:1px solid var(--border);border-radius:10px;';
    toolbar.innerHTML = `
        <input class="form-input studio-list-search" style="flex:1" value="${(0, ports.escapeHTML)(pageData.view.query)}" placeholder="Search ${(0, ports.escapeHTML)(noun)}…">
        <span class="form-hint" style="white-space:nowrap">${pageData.filtered.length} / ${ports.state.editingWorld[kind].length}</span>
        <button class="tool-btn studio-page-prev" ${pageData.view.page === 0 ? 'disabled' : ''}>←</button>
        <span class="form-hint" style="white-space:nowrap">${pageData.view.page + 1} / ${pageData.pages}</span>
        <button class="tool-btn studio-page-next" ${pageData.view.page >= pageData.pages - 1 ? 'disabled' : ''}>→</button>`;
    toolbar.querySelector('.studio-list-search').oninput = event => {
        ports.worldStudioListState[kind].query = event.target.value;
        ports.worldStudioListState[kind].page = 0;
        rerender();
        requestAnimationFrame(() => {
            const input = container.querySelector('.studio-list-search');
            if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
        });
    };
    toolbar.querySelector('.studio-page-prev').onclick = () => { ports.worldStudioListState[kind].page--; rerender(); };
    toolbar.querySelector('.studio-page-next').onclick = () => { ports.worldStudioListState[kind].page++; rerender(); };
    container.appendChild(toolbar);
}

function renameWorldLocationId(world, location, requestedId) {
    const oldId = String(location?.id || '').trim();
    const newId = String(requestedId || '').trim().replace(/\s+/g, '_').slice(0, 120);
    if (!oldId || !newId || oldId === newId) return oldId;
    if ((world.locations || []).some(other => other !== location && other.id === newId)) {
        throw new Error(`Another location already uses “${newId}”.`);
    }
    location.id = newId;
    globalThis.HordeWorldLore?.rewriteReferences(world, 'location', oldId, newId);
    if (world.startLocationId === oldId) world.startLocationId = newId;
    (world.locations || []).forEach(candidate => {
        if (candidate.discoveryFrom === oldId) candidate.discoveryFrom = newId;
        if (candidate.parkedAt === oldId) candidate.parkedAt = newId;
        if (candidate.parentLocationId === oldId) candidate.parentLocationId = newId;
        candidate.exits = (candidate.exits || []).map(exit => {
            if (exit && typeof exit === 'object' && exit.targetLocationId === oldId) {
                return { ...exit, targetLocationId: newId };
            }
            const text = typeof exit === 'string' ? exit : String(exit?.text || '');
            if (String((0, ports.getExitTargetName)(text) || '').trim() !== oldId) return exit;
            const direction = (0, ports.getExitDirection)(text);
            const nextText = direction ? `${direction} to ${newId}` : `to ${newId}`;
            return typeof exit === 'string' ? nextText : { ...exit, text: nextText };
        });
    });
    (world.entities || []).forEach(entity => {
        if (entity.vendorFor === oldId) entity.vendorFor = newId;
        if (entity.startLocation === oldId) entity.startLocation = newId;
        if (entity.homeLocation === oldId) entity.homeLocation = newId;
        (entity.schedule || []).forEach(block => {
            if (block.locationId === oldId) block.locationId = newId;
        });
    });
    (world.startingLives || []).forEach(life => {
        if (life.startLocationId === oldId) life.startLocationId = newId;
        life.holdings = (life.holdings || []).map(holding => holding === oldId ? newId : holding);
    });
    (world.factions || []).forEach(faction => {
        faction.territory = (faction.territory || []).map(id => id === oldId ? newId : id);
    });
    migrateWorldSessionLocationReferences(world, oldId, newId);
    return newId;
}

function migrateWorldSessionLocationReferences(world, oldId, newId = '', oldName = '') {
    if (!world?.id || !oldId) return;
    const instance = ports.state.worldInstances?.[world.id];
    const fallbackId = newId || world.startLocationId || world.locations?.[0]?.id || '';
    const replace = value => value === oldId ? newId : value;
    const rewriteExit = exit => {
        if (exit && typeof exit === 'object') {
            if (exit.targetLocationId === oldId) exit.targetLocationId = newId;
        }
        return exit;
    };
    const removedKeys = new Set([oldId, oldName].filter(Boolean)
        .map(value => String(value).trim().toLowerCase()));
    const targetsRemovedLocation = exit => {
        const target = String(exit?.targetLocationId || (0, ports.getExitTargetName)(exit) || '').trim().toLowerCase();
        return removedKeys.has(target);
    };
    (instance?.sessions || []).forEach(session => {
        if(session.discoveredPassages)session.discoveredPassages=session.discoveredPassages.map(replace).filter(Boolean);
        if(session.vehicleTrip) {
            const t=session.vehicleTrip;
            if(t.cabinId===oldId&&!newId)delete session.vehicleTrip;
            else for(const field of ['fromId','toId','cabinId'])if(t[field]===oldId)t[field]=newId||'';
        }
        if (session.playerLocation === oldId) session.playerLocation = fallbackId;
        Object.values(session.entityStates || {}).forEach(entityState => {
            if (entityState?.location === oldId) entityState.location = fallbackId;
            if (entityState?.lastKnownLocation === oldId) entityState.lastKnownLocation = fallbackId;
            const journey = entityState?.journey;
            if (journey && (journey.originId === oldId || journey.destinationId === oldId
                || journey.path?.includes(oldId))) {
                if (newId) {
                    journey.originId = replace(journey.originId);
                    journey.destinationId = replace(journey.destinationId);
                    journey.path = (journey.path || []).map(replace);
                } else {
                    entityState.location = (0, ports.getLocationRef)(world, journey.originId)?.id || fallbackId;
                    entityState.currentActivity = 'Travel interrupted: a location on the route was removed.';
                    delete entityState.journey;
                }
            }
        });
        if (session.locationStates?.[oldId] !== undefined) {
            if (newId) session.locationStates[newId] = session.locationStates[oldId];
            delete session.locationStates[oldId];
        }
        if (session.economy?.markets?.[oldId] !== undefined) {
            if (newId) session.economy.markets[newId] = session.economy.markets[oldId];
            delete session.economy.markets[oldId];
        }
        if (isPlainObject(session.dynamicExits)) {
            if (session.dynamicExits[oldId] !== undefined) {
                if (newId) session.dynamicExits[newId] = session.dynamicExits[oldId];
                delete session.dynamicExits[oldId];
            }
            Object.keys(session.dynamicExits).forEach(locationId => {
                const exits = Array.isArray(session.dynamicExits[locationId]) ? session.dynamicExits[locationId] : [];
                session.dynamicExits[locationId] = (newId ? exits : exits.filter(exit => !targetsRemovedLocation(exit)))
                    .map(rewriteExit);
            });
        }
        if (newId) {
            (session.scheduledEvents || []).forEach(event => { event.locationId = replace(event.locationId); });
        } else {
            // A deleted place is not equivalent to the world's fallback. Drop
            // future events tied to it instead of making them fire elsewhere.
            session.scheduledEvents = (session.scheduledEvents || [])
                .filter(event => event.locationId !== oldId);
        }
        Object.values(session.npcScheduleOverrides || {}).forEach(schedule => {
            if (!Array.isArray(schedule)) return;
            if (newId) schedule.forEach(block => { block.locationId = replace(block.locationId); });
            else {
                for (let index = schedule.length - 1; index >= 0; index--) {
                    if (schedule[index]?.locationId === oldId) schedule.splice(index, 1);
                }
            }
        });
        (session.consequences || []).forEach(item => { item.locationId = replace(item.locationId); });
        (session.worldNews || []).forEach(item => { item.locationId = replace(item.locationId); });
        (session.turnEvents || []).forEach(event => {
            ['location_id', 'from_location_id', 'to_location_id'].forEach(key => { event[key] = replace(event[key]); });
        });
        if (session.playerIdentity?.homeLocationId === oldId) session.playerIdentity.homeLocationId = newId;
        if (session.lifeSeed) {
            ['homeLocationId', 'startLocationId'].forEach(key => { session.lifeSeed[key] = replace(session.lifeSeed[key]); });
            if (!newId && session.lifeSeed.startLocationId === '') session.lifeSeed.startLocationId = fallbackId;
        }
    });
}

function removeWorldLocationRecord(world, locationId) {
    if (!world || !locationId) return;
    const removed = (world.locations || []).find(location => location.id === locationId);
    const removedKeys = new Set([locationId, removed?.name].filter(Boolean)
        .map(value => String(value).trim().toLowerCase()));
    world.locations = (world.locations || []).filter(location => location.id !== locationId);
    world.locations.forEach(location => {
        if (location.parkedAt === locationId) delete location.parkedAt;
        if (location.discoveryFrom === locationId) delete location.discoveryFrom;
        if (location.parentLocationId === locationId) location.parentLocationId = '';
        location.exits = (location.exits || []).filter(exit => {
            const target = String(exit?.targetLocationId || (0, ports.getExitTargetName)(exit) || '').trim().toLowerCase();
            return !removedKeys.has(target);
        });
    });
    (world.entities || []).forEach(entity => {
        if (entity.vendorFor === locationId) delete entity.vendorFor;
        if (entity.startLocation === locationId) entity.startLocation = '';
        if (entity.homeLocation === locationId) entity.homeLocation = '';
        entity.schedule = (entity.schedule || []).filter(block => block.locationId !== locationId);
    });
    (world.groups || []).forEach(group => {
        if (group.homeLocationId === locationId) group.homeLocationId = '';
    });
    (world.startingLives || []).forEach(life => {
        if (life.startLocationId === locationId) life.startLocationId = '';
        life.holdings = (life.holdings || []).filter(holding => holding !== locationId);
    });
    (world.factions || []).forEach(faction => {
        faction.territory = (faction.territory || []).filter(id => id !== locationId);
    });
    if (world.startLocationId === locationId) world.startLocationId = world.locations[0]?.id || '';
    migrateWorldSessionLocationReferences(world, locationId, '', removed?.name || '');
    (0, ports.queueWorldStructureSync)(world);
}

function removeWorldGroupRecord(world, groupId) {
    if (!world || !groupId || !(world.groups || []).some(group => group.id === groupId)) return false;
    world.groups = world.groups.filter(group => group.id !== groupId);
    (world.entities || []).forEach(entity => {
        entity.groupIds = (entity.groupIds || []).filter(id => id !== groupId);
        if (entity.householdId === groupId) {
            entity.householdId = entity.groupIds.find(id => world.groups.some(group => group.id === id && group.type === 'household')) || '';
        }
    });
    return true;
}

function mergeWorldGroupRecords(world, sourceId, targetId) {
    if (!world || !sourceId || !targetId || sourceId === targetId) return false;
    const source = (world.groups || []).find(group => group.id === sourceId);
    const target = (world.groups || []).find(group => group.id === targetId);
    if (!source || !target) return false;
    if (!target.description && source.description) target.description = source.description;
    if (!target.homeLocationId && source.homeLocationId) target.homeLocationId = source.homeLocationId;
    target.tags = [...new Set([...(target.tags || []), ...(source.tags || [])])].slice(0, 30);
    (world.entities || []).forEach(entity => {
        const memberships = (entity.groupIds || []).map(id => id === sourceId ? targetId : id);
        entity.groupIds = [...new Set(memberships)];
        if (entity.householdId === sourceId) {
            entity.householdId = target.type === 'household'
                ? targetId
                : entity.groupIds.find(id => world.groups.some(group => group.id === id && group.type === 'household' && id !== sourceId)) || '';
        }
    });
    world.groups = world.groups.filter(group => group.id !== sourceId);
    return true;
}

function worldRegionTravelLinks(world, regionId) {
    const links = [];
    (world.locations || []).filter(location => location.regionId === regionId).forEach(origin => {
        (origin.exits || []).forEach((exit, exitIndex) => {
            const target = (0, ports.getLocationRef)(world, exit?.targetLocationId || (0, ports.getExitTargetName)(exit));
            if (target && target.regionId && target.regionId !== regionId) links.push({ origin, target, exit, exitIndex });
        });
    });
    return links;
}

// Older templates may contain unpriced free text. Preserve that on load,
// but require an executable fare for new edits to avoid trapping the player.
function readEditorFare(world,input) {
    input.setCustomValidity('');
    const value=input.value.trim();
    if(!value)return null;
    const match=/^(\d+)(?:\s+(.+))?$/.exec(value);
    const token=String(match?.[2]||world.gameRules?.currencyStatId||'').toLowerCase();
    const stats=world.hudConfig?.stats||[];
    const choices=stats.filter(stat=>String(stat.id).toLowerCase()===token || stat.name?.toLowerCase()===token);
    const amount=Number(match?.[1]);
    if(!Number.isSafeInteger(amount)||amount<=0||choices.length!==1){
        input.setCustomValidity('Use a positive whole amount and a stat name, such as 3 gold. Leave blank for free travel.');
        input.reportValidity();
        return false;
    }
    return {resourceId:choices[0].id,amount};
}
function upsertWorldTravelConnection(world, origin, target, details = {}) {
    if (!world || !origin || !target || origin.id === target.id) return;
    const mode = (0, ports.normalizeWorldTravelMode)(details.mode);
    const travelTime = Math.max(0, Math.min(100000, Number(details.travelTime) || 0));
    const makeExit = (from, to) => ({
        targetLocationId: to.id,
        text: `to ${to.name || to.id}`,
        direction: '', mode, travelTime,
        routeName: String(details.routeName || '').slice(0, 160),
        cost: details.fare?'':String(details.cost || '').slice(0, 120),
        ...(details.fare ? {fare:{...details.fare}} : {}),
        ...(details.requiredItem !== undefined
            ? { requiredItem: String(details.requiredItem || '').trim().slice(0, 160) } : {}),
        ...(details.allowCheckUnlock !== undefined
            ? { allowCheckUnlock: details.allowCheckUnlock === true } : {}),
        isOneWay: details.isOneWay === true
    });
    const existing = (origin.exits || []).find(exit => (0, ports.getLocationRef)(world, exit?.targetLocationId || (0, ports.getExitTargetName)(exit))?.id === target.id);
    if (existing && typeof existing === 'object') {
        if(details.fare===null)delete existing.fare;
        Object.assign(existing, makeExit(origin, target));
    }
    else (origin.exits ||= []).push(makeExit(origin, target));
    if (!details.isOneWay) {
        const reverse = (target.exits || []).find(exit => (0, ports.getLocationRef)(world, exit?.targetLocationId || (0, ports.getExitTargetName)(exit))?.id === origin.id);
        if (reverse && typeof reverse === 'object') {
            if(details.fare===null)delete reverse.fare;
            Object.assign(reverse, makeExit(target, origin), { isOneWay: false });
        }
        else (target.exits ||= []).push({ ...makeExit(target, origin), isOneWay: false });
    }
    (0, ports.ensureWorldDoorIds)(world);
}

function renderWorldRegionLocationTreeHTML(world, locations) {
    const records = Array.isArray(locations) ? locations : [];
    const localIds = new Set(records.map(location => location.id));
    const rendered = new Set();
    const renderNode = (location, depth = 0, ancestry = new Set()) => {
        if (!location || rendered.has(location.id) || ancestry.has(location.id)) return '';
        rendered.add(location.id);
        const children = records.filter(candidate => candidate.parentLocationId === location.id)
            .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
        const next = new Set(ancestry).add(location.id);
        return `<div class="world-location-tree-node ${depth ? 'is-child' : ''}">
            <button type="button" class="world-directory-card ${depth ? 'is-contained-location' : ''}" data-region-location="${(0, ports.escapeHTML)(location.id)}">
                <div class="world-directory-card-copy"><h3>${(0, ports.escapeHTML)(location.name || 'Unnamed location')}</h3><p>${(0, ports.escapeHTML)(location.description || 'No description yet.')}</p>
                <div class="world-directory-badges"><span class="world-directory-badge">${(0, ports.escapeHTML)((0, ports.formatWorldMapType)(location.mapType || (0, ports.inferWorldMapType)(location)))}</span>${depth ? `<span class="world-directory-badge is-containment">↳ contained place</span>` : ''}${children.length ? `<span class="world-directory-badge">contains ${children.length}</span>` : ''}<span class="world-directory-badge">${(location.exits || []).length} exits</span></div></div>
            </button>${children.length ? `<div class="world-location-tree-children">${children.map(child => renderNode(child, depth + 1, next)).join('')}</div>` : ''}
        </div>`;
    };
    const roots = records.filter(location => !location.parentLocationId || !localIds.has(location.parentLocationId))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    let html = roots.map(location => renderNode(location)).join('');
    html += records.filter(location => !rendered.has(location.id)).map(location => renderNode(location)).join('');
    return html;
}

function createWorldBgmPanel(record) {
    const bgmPanel = document.getElementById('room-bgm-template').content.firstElementChild.cloneNode(true);
    bgmPanel.dataset.inspectorSection = 'overview';
    const srcEl = bgmPanel.querySelector('#roomBgmSrc');
    const volEl = bgmPanel.querySelector('#roomBgmVol');
    const volValueEl = bgmPanel.querySelector('#roomBgmVolValue');
    const loopEl = bgmPanel.querySelector('#roomBgmLoop');
    const dropEl = bgmPanel.querySelector('#bgmDropzone');
    const fileEl = bgmPanel.querySelector('#bgmFileInput');
    const curEl = bgmPanel.querySelector('#bgmCurrent');
    const renderBgmInfo = () => {
        curEl.textContent = record.bgm?.src ? `Aktuell: ${record.bgm.src}` : 'Keine BGM';
    };
    srcEl.value = record.bgm?.src || '';
    volEl.value = record.bgm?.volume ?? 0.4;
    const renderBgmVolume = () => { volValueEl.textContent = `${Math.round(Number(volEl.value) * 100)}%`; };
    renderBgmVolume();
    loopEl.checked = record.bgm?.loop !== false;
    renderBgmInfo();
    const revokeLocalBgm = bgm => {
        if (bgm?._blobUrl) setTimeout(() => URL.revokeObjectURL(bgm._blobUrl), 1000);
    };
    const saveBgm = () => {
        const src = srcEl.value.trim();
        if (!src) {
            revokeLocalBgm(record.bgm);
            delete record.bgm;
        } else {
            const previous = record.bgm || {};
            if (previous.src !== src) revokeLocalBgm(previous);
            record.bgm = { ...(previous.src === src ? previous : {}), src,
                volume: parseFloat(volEl.value), loop: loopEl.checked, crossfade: 600 };
        }
        if (typeof markWorldDirty === 'function') markWorldDirty();
        renderBgmInfo();
    };
    const handleBgmFile = async file => {
        if (!file) return;
        const safe = file.name.replace(/[^a-z0-9._-]/gi, '_').replace(/^[._-]+/, '');
        if (!/^[a-z0-9][a-z0-9._-]*\.(ogg|mp3|wav|flac)$/i.test(safe)
            || file.size > 100 * 1024 * 1024) {
            (0, ports.showToast)('Choose an .ogg, .mp3, .wav or .flac file smaller than 100 MB.', 'error');
            return;
        }
        const target = `assets/bgm/${safe}`;
        try {
            let copied = false;
            if (window.hordeBridge?.saveAsset) {
                await window.hordeBridge.saveAsset(target, await file.arrayBuffer());
                copied = true;
            } else {
                const response = await fetch(`/world-bgm/assets/${encodeURIComponent(safe)}`,
                    { method: 'POST', body: await file.arrayBuffer() }).catch(() => null);
                if (response?.ok) copied = true;
                else if (response && ![404, 405, 501].includes(response.status)) {
                    throw new Error((await response.json().catch(() => ({}))).error
                        || `Upload failed (${response.status})`);
                }
            }
            revokeLocalBgm(record.bgm);
            if (copied) {
                record.bgm = { src: target, volume: parseFloat(volEl.value),
                    loop: loopEl.checked, crossfade: 600 };
            } else {
                record.bgm = { src: target, _blobUrl: URL.createObjectURL(file),
                    _isLocal: true, volume: parseFloat(volEl.value),
                    loop: loopEl.checked, crossfade: 600 };
                (0, ports.showToast)('Preview only: the local server is needed to copy BGM into assets/bgm/.', 'info');
            }
            srcEl.value = target;
            saveBgm();
            await import('../../bgm-player.js').then(module => module.playBgm(record.bgm));
        } catch (error) {
            (0, ports.showToast)(`BGM upload failed: ${error.message || error}`, 'error');
        } finally {
            fileEl.value = '';
        }
    };
    dropEl.onclick = () => fileEl.click();
    dropEl.ondragover = event => { event.preventDefault(); dropEl.style.borderColor = '#0af'; };
    dropEl.ondragleave = () => { dropEl.style.borderColor = '#555'; };
    dropEl.ondrop = event => {
        event.preventDefault();
        dropEl.style.borderColor = '#555';
        void handleBgmFile(event.dataTransfer?.files?.[0]);
    };
    fileEl.onchange = () => { void handleBgmFile(fileEl.files?.[0]); };
    srcEl.onchange = saveBgm;
    volEl.oninput = () => {
        renderBgmVolume();
        saveBgm();
        const activeSrc = document.getElementById('worldBgm')?.getAttribute('src');
        if (record.bgm?.src && activeSrc === (record.bgm._blobUrl || record.bgm.src)) {
            import('../../bgm-player.js').then(module => module.playBgm(record.bgm));
        }
    };
    loopEl.onchange = saveBgm;
    bgmPanel.querySelector('#roomBgmPreview').onclick = () =>
        import('../../bgm-player.js').then(module => module.playBgm(record.bgm));
    bgmPanel.querySelector('#roomBgmStop').onclick = () =>
        import('../../bgm-player.js').then(module => module.stopBgm());
    bgmPanel.querySelector('#roomBgmClearAssign').onclick = () => {
        srcEl.value = '';
        saveBgm();
        import('../../bgm-player.js').then(module => module.stopBgm());
    };
    bgmPanel.querySelector('#roomBgmDeleteFile').onclick = async () => {
        const bgm = record.bgm;
        if (!bgm?.src || !confirm(`Löschen?\n${bgm.src}`)) return;
        try {
            if (window.hordeBridge?.deleteAsset) {
                await window.hordeBridge.deleteAsset(bgm.src);
            } else if (!bgm._blobUrl) {
                const filename = bgm.src.startsWith('assets/bgm/')
                    ? bgm.src.slice('assets/bgm/'.length) : '';
                if (!filename) throw new Error('Only local assets/bgm/ files can be deleted.');
                const response = await fetch(`/world-bgm/delete/${encodeURIComponent(filename)}`,
                    { method: 'POST' });
                if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error
                    || `Delete failed (${response.status})`);
            }
            srcEl.value = '';
            saveBgm();
            (await import('../../bgm-player.js')).stopBgm();
        } catch (error) {
            (0, ports.showToast)(`BGM deletion failed: ${error.message || error}`, 'error');
        }
    };
    return bgmPanel;
}

function renderWorldRegionInspector() {
    const world = ports.state.editingWorld;
    const region = (0, ports.worldDirectoryRecord)('region', ports.worldRecordInspector.id);
    const container = document.getElementById('world-record-body');
    if (!world || !region || !container) return (0, ports.closeWorldRecordInspector)();
    const locations = (world.locations || []).filter(location => location.regionId === region.id);
    const otherLocations = (world.locations || []).filter(location => location.regionId !== region.id);
    const travelLinks = worldRegionTravelLinks(world, region.id);
    container.innerHTML = `<div class="world-region-inspector">
        <section class="world-inspector-section" data-inspector-section="overview">
            <div class="world-region-form-grid"><label><span class="form-label">Region name</span><input class="form-input region-name" value="${(0, ports.escapeHTML)(region.name)}"></label>
            <label><span class="form-label">Tags</span><input class="form-input region-tags" value="${(0, ports.escapeHTML)((region.tags || []).join(', '))}" placeholder="coastal, urban, dangerous…"></label></div>
            <label><span class="form-label">Description</span><textarea class="form-textarea region-description" rows="7" placeholder="What makes this region distinct?">${(0, ports.escapeHTML)(region.description || '')}</textarea></label>
            <details class="lore-disclosure" style="margin-top:12px;"><summary>Who knows this area?</summary><div class="secret-group" style="border-color:var(--border);margin-top:8px;">
                <p class="form-hint">Unknown by default. These rules can also apply to places inside the region.</p>
                <label style="display:flex;align-items:center;gap:8px;margin:8px 0;"><input type="checkbox" class="region-awareness-children" ${region.placeAwareness?.includeChildren ? 'checked' : ''}>Include places inside this area</label>
                <strong>Factions</strong><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;margin:8px 0;">${(world.factions || []).map(faction => `<label>${(0, ports.escapeHTML)(faction.name || faction.id)}<select class="form-select region-awareness-faction" data-faction-id="${(0, ports.escapeHTML)(faction.id)}"><option value="inherit" ${!region.placeAwareness?.factions?.[faction.id] ? 'selected' : ''}>Default</option><option value="know" ${region.placeAwareness?.factions?.[faction.id] === 'know' ? 'selected' : ''}>Knows</option><option value="unknown" ${region.placeAwareness?.factions?.[faction.id] === 'unknown' ? 'selected' : ''}>Does not know</option></select></label>`).join('') || '<span class="form-hint">No factions yet.</span>'}</div>
                <strong>People</strong><input type="search" class="form-input region-awareness-search" placeholder="Find a person…" aria-label="Filter people by name" style="margin:8px 0;"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;margin:8px 0;">${(world.entities || []).filter(person => person.type === 'npc').map(person => `<label class="region-awareness-row">${(0, ports.escapeHTML)(person.name || person.id)}<select class="form-select region-awareness-person" data-person-id="${(0, ports.escapeHTML)(person.id)}"><option value="inherit" ${!region.placeAwareness?.npcs?.[person.id] ? 'selected' : ''}>Default</option><option value="know" ${region.placeAwareness?.npcs?.[person.id] === 'know' ? 'selected' : ''}>Knows</option><option value="unknown" ${region.placeAwareness?.npcs?.[person.id] === 'unknown' ? 'selected' : ''}>Does not know</option></select></label>`).join('') || '<span class="form-hint">No people yet.</span>'}</div>
            </div></details>
            <div class="world-region-stat-row"><span><b>${locations.length}</b> locations</span><span><b>${travelLinks.length}</b> outgoing travel links</span></div>
            <button type="button" class="btn btn-danger region-delete">Delete region</button>
        </section>
        <section class="world-inspector-section" data-inspector-section="locations">
            <div class="world-region-section-head"><div><h3>Locations in ${(0, ports.escapeHTML)(region.name)}</h3><p>Playable places live inside a stable region. Their canonical links survive renames.</p></div><button type="button" class="btn btn-primary region-add-location">+ New location</button></div>
            <div class="world-directory-grid world-location-tree-grid region-location-grid">${renderWorldRegionLocationTreeHTML(world, locations) || '<div class="world-directory-empty">No locations yet. Create the first place players can actually visit.</div>'}</div>
        </section>
        <section class="world-inspector-section" data-inspector-section="travel">
            <div class="world-region-section-head"><div><h3>Cross-region travel</h3><p>Connect actual departure and arrival places. Transport is author-defined: walking, horse, dragon, train, starship—or anything your world supports.</p></div></div>
            <div class="world-travel-builder">
                <label><span>Depart from</span><select class="form-select travel-origin"><option value="">Choose a location…</option>${locations.map(location => `<option value="${(0, ports.escapeHTML)(location.id)}">${(0, ports.escapeHTML)(location.name || location.id)}</option>`).join('')}</select></label>
                <label><span>Arrive at</span><select class="form-select travel-target"><option value="">Choose another region's location…</option>${otherLocations.map(location => { const targetRegion = world.regions.find(item => item.id === location.regionId); return `<option value="${(0, ports.escapeHTML)(location.id)}">${(0, ports.escapeHTML)(targetRegion?.name || 'Unassigned')} · ${(0, ports.escapeHTML)(location.name || location.id)}</option>`; }).join('')}</select></label>
                <label><span>Transport</span><input class="form-input travel-mode" list="world-transport-suggestions" value="walk" placeholder="horse, dragon, train…"><datalist id="world-transport-suggestions">${Object.entries(ports.WORLD_TRAVEL_MODES).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</datalist></label>
                <label><span>Minutes</span><input type="number" min="0" class="form-input travel-minutes" value="15"></label>
                <label><span>Route / service</span><input class="form-input travel-route" placeholder="A12, Red Line, Ferry 4…"></label>
                <label><span>Fare per leg</span><input class="form-input travel-cost" placeholder="3 gold or blank for free"></label>
                <label class="travel-one-way"><input type="checkbox"> One way only</label>
                <button type="button" class="btn btn-primary travel-connect">Connect locations</button>
            </div>
            <div class="world-travel-list">${travelLinks.map(({ origin, target, exit, exitIndex }) => `<article><div><strong>${(0, ports.escapeHTML)(origin.name || origin.id)} → ${(0, ports.escapeHTML)(target.name || target.id)}</strong><span>${(0, ports.escapeHTML)((0, ports.formatWorldTravelMode)(exit.mode))} · ${Number(exit.travelTime) || 0} min${exit.routeName ? ` · ${(0, ports.escapeHTML)(exit.routeName)}` : ''}${exit.fare ? ' · '+(0, ports.escapeHTML)(exit.fare.amount+' '+exit.fare.resourceId) : exit.cost ? ` · ${(0, ports.escapeHTML)(exit.cost)}` : ''}</span></div><button type="button" class="tool-btn" data-remove-region-travel="${(0, ports.escapeHTML)(origin.id)}:${exitIndex}">Remove</button></article>`).join('') || '<div class="world-directory-empty">No cross-region travel yet. Players cannot naturally leave this region until you connect it.</div>'}</div>
        </section>
    </div>`;
    container.querySelector('.region-description').closest('label').after(createWorldBgmPanel(region));
    container.querySelector('.region-name').onchange = event => {
        const oldName = region.name;
        region.name = event.target.value.trim() || 'Unnamed region';
        locations.forEach(location => { if (location.region === oldName || location.regionId === region.id) location.region = region.name; });
        document.getElementById('world-record-title').textContent = region.name;
    };
    container.querySelector('.region-tags').onchange = event => { region.tags = event.target.value.split(',').map(value => value.trim()).filter(Boolean).slice(0, 30); };
    container.querySelector('.region-description').onchange = event => { region.description = event.target.value.slice(0, 1200); };
    container.querySelector('.region-awareness-search').oninput = event => {
        const query = event.target.value.trim().toLocaleLowerCase();
        container.querySelectorAll('.region-awareness-row').forEach(row => { row.hidden = !!query && !row.textContent.toLocaleLowerCase().includes(query); });
    };
    const regionAwareness = () => region.placeAwareness ||= { includeChildren: false, npcs: {}, factions: {} };
    container.querySelector('.region-awareness-children').onchange = event => { regionAwareness().includeChildren = event.target.checked; (0, ports.updateWorldTokenCount)(); };
    for (const [selector, bucket, key] of [['.region-awareness-faction', 'factions', 'factionId'], ['.region-awareness-person', 'npcs', 'personId']]) {
        container.querySelectorAll(selector).forEach(select => select.onchange = event => {
            const rule = regionAwareness(); rule[bucket] ||= {};
            if (event.target.value === 'inherit') delete rule[bucket][event.target.dataset[key]];
            else rule[bucket][event.target.dataset[key]] = event.target.value;
            if (!rule.includeChildren && !Object.keys(rule.npcs || {}).length && !Object.keys(rule.factions || {}).length) delete region.placeAwareness;
            (0, ports.updateWorldTokenCount)();
        });
    }
    container.querySelector('.region-add-location').onclick = () => addWorldLocation('bottom', region.id);
    container.querySelectorAll('[data-region-location]').forEach(button => button.onclick = () => (0, ports.openWorldRecordInspector)('location', button.dataset.regionLocation, 'overview', 'locations'));
    container.querySelector('.travel-connect').onclick = () => {
        const origin = (0, ports.getLocationRef)(world, container.querySelector('.travel-origin').value);
        const target = (0, ports.getLocationRef)(world, container.querySelector('.travel-target').value);
        if (!origin || !target) return (0, ports.showToast)('Choose both a departure and destination location.', 'error');
        const fare=readEditorFare(world,container.querySelector('.travel-cost'));
        if(fare===false)return;
        upsertWorldTravelConnection(world, origin, target, {
            mode: container.querySelector('.travel-mode').value,
            travelTime: container.querySelector('.travel-minutes').value,
            routeName: container.querySelector('.travel-route').value,
            fare,
            isOneWay: container.querySelector('.travel-one-way input').checked
        });
        renderWorldRegionInspector(); (0, ports.setWorldInspectorTab)('travel');
        (0, ports.showToast)('Travel connection added.', 'success');
    };
    container.querySelectorAll('[data-remove-region-travel]').forEach(button => button.onclick = () => {
        const [originId, index] = button.dataset.removeRegionTravel.split(':');
        const origin = (0, ports.getLocationRef)(world, originId);
        if (origin) {
            const exit = origin.exits[Number(index)];
            const target = (0, ports.getLocationRef)(world, exit?.targetLocationId || (0, ports.getExitTargetName)(exit));
            origin.exits.splice(Number(index), 1);
            if (target && !exit?.isOneWay) {
                target.exits = (target.exits || []).filter(reverse => {
                    const reverseTarget = (0, ports.getLocationRef)(world, reverse?.targetLocationId || (0, ports.getExitTargetName)(reverse));
                    return reverseTarget?.id !== origin.id;
                });
            }
        }
        renderWorldRegionInspector(); (0, ports.setWorldInspectorTab)('travel');
    });
    container.querySelector('.region-delete').onclick = () => {
        if (!confirm(`Delete “${region.name}”? Its ${locations.length} location${locations.length === 1 ? '' : 's'} will remain but become unassigned.`)) return;
        locations.forEach(location => { location.regionId = ''; location.region = ''; });
        world.regions = world.regions.filter(item => item.id !== region.id);
        (0, ports.queueWorldStructureSync)(world);
        (0, ports.closeWorldRecordInspector)();
    };
    (0, ports.setWorldInspectorTab)(ports.worldRecordInspector.tab);
}

function renderWorldLocationDirectory(world, container) {
    ensureWorldDirectoryState(world);
    const view = ports.worldStudioListState.locations;
    const query = view.query.trim().toLowerCase();
    const filter = ['background', 'recurring'].includes(view.filter) ? 'standard' : view.filter || 'all';
    const matches = world.locations.filter(location => {
        const region = world.regions.find(item => item.id === location.regionId);
        const search = [location.name, location.id, location.region, location.mapType, location.description, ...(location.tags || []), region?.name, region?.description, ...(region?.tags || [])].join(' ').toLowerCase();
        return (!query || search.includes(query)) && (filter === 'all' || (0, ports.inferWorldMapType)(location) === filter);
    });
    const typeOptions = ['all', 'transit', 'building', 'room', 'outdoor', 'route', 'area'];
    const directory = document.createElement('div');
    directory.className = 'world-directory';
    directory.innerHTML = `<div class="world-directory-toolbar">
        <input type="search" class="form-input world-directory-search" value="${(0, ports.escapeHTML)(view.query)}" placeholder="Search names, regions, descriptions or tags…" aria-label="Search locations">
        <select class="form-select world-directory-filter" aria-label="Filter location type">${typeOptions.map(type => `<option value="${type}" ${filter === type ? 'selected' : ''}>${type === 'all' ? 'All types' : (0, ports.formatWorldMapType)(type)}</option>`).join('')}</select>
        <span class="world-directory-summary">${matches.length} of ${world.locations.length} locations</span>
        <button type="button" class="btn btn-ghost world-new-region">+ Region</button>
        <button type="button" class="btn btn-primary world-new-location">+ Location</button>
    </div>
    <section class="world-region-shelf"><div class="world-region-shelf-head"><div><h3>Regions</h3><p>Organize large worlds, then connect their locations with explicit travel.</p></div></div><div class="world-region-card-grid">${world.regions.map(region => {
        const regionLocations = world.locations.filter(location => location.regionId === region.id);
        const links = worldRegionTravelLinks(world, region.id);
        return `<article class="world-region-card" data-region-card="${(0, ports.escapeHTML)(region.id)}"><button type="button" class="world-region-card-main"><span class="world-region-icon">⌖</span><div><h3>${(0, ports.escapeHTML)(region.name)}</h3><p>${(0, ports.escapeHTML)(region.description || 'No regional description yet.')}</p><div class="world-directory-badges"><span class="world-directory-badge">${regionLocations.length} places</span><span class="world-directory-badge">${links.length} travel links</span></div></div></button><button type="button" class="tool-btn world-region-add-place" title="Add a location inside ${(0, ports.escapeHTML)(region.name)}">＋ Location</button></article>`;
    }).join('') || '<div class="world-directory-empty">No regions yet. Create one to organize locations and cross-region travel.</div>'}</div></section>`;
    directory.querySelector('.world-new-region').onclick = addWorldRegion;
    directory.querySelector('.world-new-location').onclick = () => addWorldLocation();
    directory.querySelectorAll('[data-region-card]').forEach(card => {
        card.querySelector('.world-region-card-main').onclick = () => (0, ports.openWorldRecordInspector)('region', card.dataset.regionCard);
        card.querySelector('.world-region-add-place').onclick = () => addWorldLocation('bottom', card.dataset.regionCard);
    });
    const byRegion = new Map();
    matches.forEach(location => {
        const region = world.regions.find(item => item.id === location.regionId);
        const key = region?.name || location.region || 'Unassigned';
        if (!byRegion.has(key)) byRegion.set(key, []);
        byRegion.get(key).push(location);
    });
    const regionEntries = [...byRegion.entries()].sort(([a], [b]) => a.localeCompare(b));
    regionEntries.forEach(([regionName, locations], regionIndex) => {
        const section = document.createElement('details');
        section.className = 'world-directory-section';
        // A large world should scan like a directory, not render as another
        // endless wall. Searches expand every matching region; otherwise the
        // first region opens as an orientation point and the rest stay compact.
        section.open = Boolean(query) || regionEntries.length <= 8 || regionIndex === 0;
        section.innerHTML = `<summary><strong>${(0, ports.escapeHTML)(regionName)}</strong><span>${locations.length} location${locations.length === 1 ? '' : 's'}</span></summary><div class="world-directory-grid"></div>`;
        const grid = section.querySelector('.world-directory-grid');
        const makeLocationCard = (location, nested = false) => {
            const parent = (0, ports.getLocationRef)(world, location.parentLocationId);
            const used = (0, ports.worldDirectoryUsedBy)('location', location.id);
            const image = (0, ports.worldMediaSource)(world, location.visuals?.backgroundAssetId);
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `world-directory-card${nested ? ' is-contained-location' : ''}`;
            card.dataset.recordId = location.id;
            card.innerHTML = `<div class="world-directory-card-media" ${image ? `style="background-image:url('${(0, ports.cssUrl)(image)}')"` : ''}>${image ? '' : '⌖'}</div>
                <div class="world-directory-card-copy"><h3>${(0, ports.escapeHTML)(location.name || 'Unnamed location')}</h3>
                <p>${(0, ports.escapeHTML)(location.description || 'No player-facing description yet.')}</p>
                <div class="world-directory-badges">
                    <span class="world-directory-badge">${(0, ports.escapeHTML)((0, ports.formatWorldMapType)(location.mapType || (0, ports.inferWorldMapType)(location)))}</span>
                    ${parent ? `<span class="world-directory-badge is-containment">↳ inside ${(0, ports.escapeHTML)(parent.name)}</span>` : ''}
                    ${world.startLocationId === location.id ? '<span class="world-directory-badge is-core">★ start</span>' : ''}
                    <span class="world-directory-badge">${(location.exits || []).length} exits</span>
                    ${used.length ? `<span class="world-directory-badge">${used.length} links</span>` : ''}
                </div></div>`;
            if (!image) globalThis.HordeStudioUI?.paintPlace(card.querySelector('.world-directory-card-media'),
                globalThis.HordeStudioUI.placeArt(location));
            card.onclick = () => (0, ports.openWorldRecordInspector)('location', location.id);
            return card;
        };
        const hierarchyMode = !query && filter === 'all';
        if (hierarchyMode) {
            grid.classList.add('world-location-tree-grid');
            const localIds = new Set(locations.map(location => location.id));
            const rendered = new Set();
            const renderNode = (location, depth = 0, ancestry = new Set()) => {
                if (!location || rendered.has(location.id) || ancestry.has(location.id)) return null;
                rendered.add(location.id);
                const node = document.createElement('div');
                node.className = `world-location-tree-node${depth ? ' is-child' : ''}`;
                node.appendChild(makeLocationCard(location, depth > 0));
                const nextAncestry = new Set(ancestry).add(location.id);
                const children = locations.filter(candidate => candidate.parentLocationId === location.id)
                    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
                if (children.length) {
                    const branch = document.createElement('div');
                    branch.className = 'world-location-tree-children';
                    children.forEach(child => {
                        const childNode = renderNode(child, depth + 1, nextAncestry);
                        if (childNode) branch.appendChild(childNode);
                    });
                    if (branch.childElementCount) node.appendChild(branch);
                }
                return node;
            };
            locations.filter(location => !location.parentLocationId || !localIds.has(location.parentLocationId))
                .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
                .forEach(location => { const node = renderNode(location); if (node) grid.appendChild(node); });
            // Damaged containment cycles still remain editable instead of
            // disappearing from the directory.
            locations.filter(location => !rendered.has(location.id)).forEach(location => {
                const node = renderNode(location); if (node) grid.appendChild(node);
            });
        } else {
            locations.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
                .forEach(location => grid.appendChild(makeLocationCard(location, Boolean(location.parentLocationId))));
        }
        directory.appendChild(section);
    });
    if (!matches.length) directory.insertAdjacentHTML('beforeend', '<div class="world-directory-empty">No locations match these filters.</div>');
    const search = directory.querySelector('.world-directory-search');
    search.oninput = event => {
        view.query = event.target.value;
        renderWorldLocations();
        requestAnimationFrame(() => {
            const next = container.querySelector('.world-directory-search');
            if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
        });
    };
    directory.querySelector('.world-directory-filter').onchange = event => { view.filter = event.target.value; renderWorldLocations(); };
    container.appendChild(directory);
}

function renderWorldLocations() {
    const world = ports.state.editingWorld;
    if (!world) return;
    (0, ports.normalizeAuthoredWorld)(world);   // a malformed shop must not break the panel
    const inspecting = ports.worldRecordInspector.kind === 'location' && ports.worldRecordInspector.id;
    const container = inspecting ? document.getElementById('world-record-body') : document.getElementById('w-locations-list');
    container.innerHTML = '';
    if (!inspecting) {
        renderWorldLocationDirectory(world, container);
        return;
    }
    const selected = world.locations.find(location => location.id === ports.worldRecordInspector.id);
    if (!selected) return (0, ports.closeWorldRecordInspector)();
    const exitDoorLinks = new Map();
    for (const link of globalThis.HordeMapEditor?.connections(world) || [])
        for (const entry of link.entries)
            if (entry.from.id === selected.id) exitDoorLinks.set(entry.index, link);
    const pageData = { view: ports.worldStudioListState.locations, filtered: [selected], pages: 1, items: [selected] };
    
    // Update global datalist for location references across the entire app
    let datalist = document.getElementById('world-location-datalist');
    if (!datalist) {
        datalist = document.createElement('datalist');
        datalist.id = 'world-location-datalist';
        document.body.appendChild(datalist);
    }
    datalist.innerHTML = '';
    world.locations.forEach(l => {
        const opt = document.createElement('option');
        opt.value = l.name;
        datalist.appendChild(opt);
    });
    let regionDatalist = document.getElementById('world-region-datalist');
    if (!regionDatalist) {
        regionDatalist = document.createElement('datalist');
        regionDatalist.id = 'world-region-datalist';
        document.body.appendChild(regionDatalist);
    }
    regionDatalist.innerHTML = (world.regions || []).slice().sort((a, b) => a.name.localeCompare(b.name))
        .map(region => `<option value="${(0, ports.escapeHTML)(region.name)}"></option>`).join('');
    let floorDatalist = document.getElementById('world-floor-datalist');
    if (!floorDatalist) {
        floorDatalist = document.createElement('datalist');
        floorDatalist.id = 'world-floor-datalist';
        document.body.appendChild(floorDatalist);
    }
    floorDatalist.innerHTML = ['Auto', 'Outside', 'Basement', 'Lower ground', 'Ground', 'Mezzanine', '1', '2', '3', 'Roof']
        .map(floor => `<option value="${floor}"></option>`).join('');
    
    // The directory groups locations by Region. The inspector deliberately
    // renders one complete record at a time.
    const regions = {};
    pageData.items.forEach(loc => {
        const r = loc.region || 'No Region';
        if (!regions[r]) regions[r] = [];
        regions[r].push(loc);
    });

    if (!pageData.items.length) {
        container.insertAdjacentHTML('beforeend', '<div class="form-hint" style="padding:20px;text-align:center">No locations match this search.</div>');
    }
    Object.keys(regions).sort().forEach(regionName => {
        if (!inspecting && regionName !== 'No Region') {
            const header = document.createElement('div');
            header.className = 'region-group-header';
            header.textContent = regionName;
            container.appendChild(header);
        }

        regions[regionName].forEach((loc, idx) => {
            const parentLocation = (0, ports.getLocationRef)(world, loc.parentLocationId);
            const childLocations = (0, ports.worldLocationDirectChildren)(world, loc.id);
            const div = document.createElement('div');
            div.id = `loc-card-${loc.id}`;
            div.className = 'studio-card';
            div.style.padding = '16px';
            div.style.background = 'var(--surface2)';
            div.style.borderRadius = '12px';
            div.style.border = '1px solid var(--border)';
            div.style.marginBottom = '16px';

            div.innerHTML = `
                <div class="world-inspector-section" data-inspector-section="overview" style="display:flex; gap:12px; margin-bottom:12px;">
                    <div style="flex:1">
                        <label class="form-label" style="font-size:0.7rem; opacity:0.6; display:flex; justify-content:space-between; gap:8px;">Location ID <button type="button" class="inline-link-btn edit-loc-id">Edit carefully</button></label>
                        <input type="text" class="form-input loc-id" value="${(0, ports.escapeHTML)(loc.id)}" placeholder="Generated automatically" readonly title="Horde Studio generates this stable link. Use Edit carefully only when repairing imported data.">
                    </div>
                    <div style="flex:1.5">
                        <label class="form-label" style="font-size:0.7rem; opacity:0.6;">Display Name</label>
                        <input type="text" class="form-input loc-name" value="${(0, ports.escapeHTML)(loc.name)}" placeholder="e.g. Tavern">
                    </div>
                    <div style="flex:1">
                        <label class="form-label" style="font-size:0.7rem; opacity:0.6;">Region</label>
                        <input type="text" list="world-region-datalist" class="form-input loc-region" value="${(0, ports.escapeHTML)(loc.region || '')}" placeholder="Search existing or create a region…">
                    </div>
                    <div style="display:flex; flex-direction:column; gap:4px; align-self:flex-end;">
                        <button class="tool-btn set-start-btn ${world.startLocationId === loc.id ? 'btn-success' : ''}" style="width:100%; white-space:nowrap; font-size:10px;" title="Set as player starting point">
                            ${world.startLocationId === loc.id ? '★ Start' : '☆ Set Start'}
                        </button>
                        <button class="tool-btn tool-btn-danger del-loc" style="width:100%;">✕</button>
                    </div>
                </div>
                
                <div class="world-inspector-section" data-inspector-section="overview">
                    <div>
                        <label class="form-label" style="font-size:0.75rem;">Visible Description (to Player)</label>
                        <textarea class="form-textarea loc-desc" rows="3" placeholder="What the player sees...">${(0, ports.escapeHTML)(loc.description)}</textarea>
                    </div>
                    <div style="margin-top:10px;">
                        <label class="form-label" style="font-size:0.75rem;">Initial room contents (JSON array)</label>
                        <textarea class="form-textarea loc-items" rows="4" spellcheck="false">${(0, ports.escapeHTML)(JSON.stringify(Array.isArray(loc.items) ? loc.items : [], null, 2))}</textarea>
                        <p class="form-hint">Legacy room entries are starting stock. Use Items for objects with a stable ID, description, placement and quantity. Changes here apply to new sessions.</p>
                    </div>
                </div>
                <div class="world-inspector-section" data-inspector-section="secrets">
                    <div>
                        <label class="form-label" style="font-size:0.75rem;">Hidden Details (DM Only)</label>
                        <textarea class="form-textarea loc-hidden-desc" rows="3" placeholder="Secret info, list of items, vibes...">${(0, ports.escapeHTML)(loc.hiddenDescription || '')}</textarea>
                    </div>
                </div>
                <div class="world-inspector-section" data-inspector-section="overview" style="margin-top:10px;">
                    <label class="form-label" style="font-size:.72rem;">Search tags <span class="form-hint">(comma separated; classification only—not links)</span></label>
                    <input class="form-input loc-tags" value="${(0, ports.escapeHTML)((loc.tags || []).join(', '))}" placeholder="residential, restricted, haunted…">
                </div>

                <div class="secret-group world-inspector-section" data-inspector-section="access" style="border-color:var(--border);">
                    <div class="secret-title" style="color:var(--text-2); margin-bottom:6px;">Who may enter?</div>
                    <p class="form-hint" style="margin:0 0 8px;">Choose who may enter. Individual rules override faction rules. An NPC can still grant another person lasting access during play.</p>
                    <label class="loc-access-default-wrap">Default access for this place
                        <select class="form-select loc-access-default" aria-label="Default access for this place">
                            <option value="open" ${!loc.access || loc.access.default !== 'restricted' ? 'selected' : ''}>Everyone may enter</option>
                            <option value="restricted" ${loc.access?.default === 'restricted' ? 'selected' : ''}>Only selected people may enter</option>
                        </select>
                    </label>
                    <div style="margin-top:12px;">
                        <strong style="display:block;font-size:12px;margin-bottom:6px;">Faction access</strong>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;">
                            ${(world.factions || []).map(faction => {
                                const decision = loc.access?.factions?.[faction.id];
                                return `<label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--border);border-radius:8px;font-size:12px;">
                                    <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${(0, ports.escapeHTML)(faction.name || faction.id)}</span>
                                    <select class="form-select loc-access-faction" data-faction-id="${(0, ports.escapeHTML)(faction.id)}" aria-label="Access for faction ${(0, ports.escapeHTML)(faction.name || faction.id)}" style="width:auto;min-width:110px;padding:5px;">
                                        <option value="inherit" ${!decision ? 'selected' : ''}>Default</option>
                                        <option value="allow" ${decision === 'allow' ? 'selected' : ''}>Allowed</option>
                                        <option value="deny" ${decision === 'deny' ? 'selected' : ''}>Denied</option>
                                    </select>
                                </label>`;
                            }).join('') || '<span class="form-hint">Add a faction to this world to set faction access.</span>'}
                        </div>
                    </div>
                    <div style="margin-top:12px;">
                        <strong style="display:block;font-size:12px;margin-bottom:6px;">Individual people</strong>
                        <div class="loc-access-people" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;">
                            ${world.entities.filter(person => person.type === 'npc').map(person => {
                                const decision = loc.access?.npcs?.[person.id];
                                return `<label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--border);border-radius:8px;font-size:12px;">
                                    <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${(0, ports.escapeHTML)(person.name || person.id)}</span>
                                    <select class="form-select loc-access-person loc-access-choice ${decision === 'allow' ? 'is-allowed' : decision === 'deny' || (!decision && loc.access?.default === 'restricted') ? 'is-denied' : ''}" data-person-id="${(0, ports.escapeHTML)(person.id)}" aria-label="Access for ${(0, ports.escapeHTML)(person.name || person.id)}" style="width:auto;min-width:110px;padding:5px;">
                                        <option value="inherit" ${!decision ? 'selected' : ''}>Default${!decision && loc.access?.default === 'restricted' ? ' · denied' : !decision ? ' · allowed' : ''}</option>
                                        <option value="allow" ${decision === 'allow' ? 'selected' : ''}>Allowed</option>
                                        <option value="deny" ${decision === 'deny' ? 'selected' : ''}>Denied</option>
                                    </select>
                                </label>`;
                            }).join('') || '<span class="form-hint">Add people to this world to set individual access.</span>'}
                        </div>
                    </div>
                    <details class="lore-disclosure" style="margin-top:12px;"><summary>Who knows this place exists?</summary><div style="padding-top:8px;">
                    <p class="form-hint" style="margin:0 0 8px;">Unknown by default. Home, starting place and scheduled destinations are familiar to the person. Visits add knowledge only in that game.</p>
                    <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:8px;"><input type="checkbox" class="loc-awareness-children" ${loc.placeAwareness?.includeChildren ? 'checked' : ''}>Apply these knowledge rules to places inside this area</label>
                    <strong style="display:block;font-size:12px;margin-bottom:6px;">Faction knowledge</strong>
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;margin-bottom:10px;">
                        ${(world.factions || []).map(faction => `<label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--border);border-radius:8px;font-size:12px;"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${(0, ports.escapeHTML)(faction.name || faction.id)}</span><select class="form-select loc-awareness-faction" data-faction-id="${(0, ports.escapeHTML)(faction.id)}" aria-label="Place knowledge for faction ${(0, ports.escapeHTML)(faction.name || faction.id)}" style="width:auto;min-width:110px;padding:5px;"><option value="inherit" ${!loc.placeAwareness?.factions?.[faction.id] ? 'selected' : ''}>Default</option><option value="know" ${loc.placeAwareness?.factions?.[faction.id] === 'know' ? 'selected' : ''}>Knows</option><option value="unknown" ${loc.placeAwareness?.factions?.[faction.id] === 'unknown' ? 'selected' : ''}>Does not know</option></select></label>`).join('') || '<span class="form-hint">Add a faction to set knowledge.</span>'}
                    </div>
                    <strong style="display:block;font-size:12px;margin-bottom:6px;">Individual knowledge</strong>
                    <input type="search" class="form-input loc-awareness-search" placeholder="Find a person…" aria-label="Filter people by name" style="margin-bottom:8px;">
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;">
                        ${world.entities.filter(person => person.type === 'npc').map(person => `<label class="loc-awareness-row" style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--border);border-radius:8px;font-size:12px;"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${(0, ports.escapeHTML)(person.name || person.id)}</span><select class="form-select loc-awareness-person" data-person-id="${(0, ports.escapeHTML)(person.id)}" aria-label="Place knowledge for ${(0, ports.escapeHTML)(person.name || person.id)}" style="width:auto;min-width:110px;padding:5px;"><option value="inherit" ${!loc.placeAwareness?.npcs?.[person.id] ? 'selected' : ''}>Default</option><option value="know" ${loc.placeAwareness?.npcs?.[person.id] === 'know' ? 'selected' : ''}>Knows</option><option value="unknown" ${loc.placeAwareness?.npcs?.[person.id] === 'unknown' ? 'selected' : ''}>Does not know</option></select></label>`).join('') || '<span class="form-hint">Add people to set individual knowledge.</span>'}
                    </div></div></details>
                </div>

                <div class="world-media-editor world-inspector-section" data-inspector-section="visuals">
                    <div class="world-media-preview" style="${(0, ports.worldMediaSource)(world, loc.visuals?.backgroundAssetId) ? `background-image:url('${(0, ports.cssUrl)((0, ports.worldMediaSource)(world, loc.visuals.backgroundAssetId))}')` : ''}">
                        ${(0, ports.worldMediaSource)(world, loc.visuals?.backgroundAssetId) ? '' : 'No location background'}
                    </div>
                    <div>
                        <label class="form-label" style="font-size:.75rem;">Location Background</label>
                        <p class="form-hint" style="margin:0 0 8px;">Your background takes priority. The illustration appears in World info and the location directory.</p>
                        <label class="place-library">Location illustration
                            <select class="form-select loc-illustration"><option value="">Automatic</option><option value="none">None</option></select>
                        </label>
                        <details class="place-catalog">
                            <summary>Browse illustrations</summary>
                            <div class="place-tiles" role="group" aria-label="Built-in illustrations"></div>
                        </details>
                        <div class="world-media-actions">
                            <input class="loc-background-input" type="file" accept="image/*" hidden>
                            <button class="tool-btn loc-background-upload" type="button">Upload</button>
                            <button class="tool-btn loc-background-generate" type="button">✨ Generate</button>
                            ${loc.visuals?.backgroundAssetId ? '<button class="tool-btn loc-background-download" type="button">Download</button>' : ''}
                            <button class="tool-btn loc-background-clear" type="button" ${loc.visuals?.backgroundAssetId ? '' : 'disabled'}>Clear</button>
                        </div>
                    </div>
                </div>

                <div class="location-map-metadata world-inspector-section" data-inspector-section="map">
                    <div class="world-containment-guide">
                        <strong>Geography vs containment</strong>
                        <span>A region is a broad geographic area (for example Greenfield). A building is a location in that region; its rooms are child locations inside the building.</span>
                    </div>
                    ${parentLocation ? `<button type="button" class="world-containment-parent" data-open-parent="${(0, ports.escapeHTML)(parentLocation.id)}">
                        <span class="world-containment-parent-icon">↰</span><span><small>This place is inside</small><strong>${(0, ports.escapeHTML)(parentLocation.name || parentLocation.id)}</strong></span><span>Open parent</span>
                    </button>` : ''}
                    <div>
                        <label class="form-label" style="font-size:0.7rem;">Map Role</label>
                        <select class="form-select loc-map-type">
                            <option value="" ${!loc.mapType ? 'selected' : ''}>Auto-detect (${(0, ports.escapeHTML)((0, ports.formatWorldMapType)((0, ports.inferWorldMapType)(loc)))})</option>
                            ${['transit', 'route', 'building', 'outdoor', 'room', 'area'].map(type =>
                                `<option value="${type}" ${loc.mapType === type ? 'selected' : ''}>${(0, ports.escapeHTML)((0, ports.formatWorldMapType)(type))}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="form-label" style="font-size:0.7rem;">Map terrain
                            <select class="form-select loc-map-terrain">
                                <option value="">Automatic</option>
                            </select>
                        </label>
                        <p class="form-hint">Sets the outdoor map style. Choose the parent area to style its surroundings. Rooms keep their floor plan.</p>
                    </div>
                    <div>
                        <label class="form-label" style="font-size:0.7rem;">Inside / Attached To</label>
                        <select class="form-select loc-map-parent">
                            <option value="">Auto-detect</option>
                            ${world.locations.filter(candidate => candidate.id !== loc.id
                                && !(0, ports.worldLocationLineage)(world, candidate).some(ancestor => ancestor.id === loc.id)).map(candidate =>
                                `<option value="${(0, ports.escapeHTML)(candidate.id)}" ${loc.parentLocationId === candidate.id ? 'selected' : ''}>${(0, ports.escapeHTML)(candidate.name || candidate.id)}</option>`).join('')}
                        </select>
                        <small class="form-hint">Use this for rooms, floors, shops inside a mall, or places attached to another place.</small>
                    </div>
                    <div>
                        <label class="form-label" style="font-size:0.7rem;">Floor / Level</label>
                        <input type="text" list="world-floor-datalist" class="form-input loc-map-floor" value="${(0, ports.escapeHTML)(loc.mapFloor || '')}" placeholder="Choose or enter a floor…">
                    </div>
                    <div class="world-contained-places">
                        <div class="world-contained-places-head">
                            <div><strong>Inside ${(0, ports.escapeHTML)(loc.name || 'this place')}</strong><span>Rooms and contained places belong to this location. Open one to edit its full record.</span></div>
                            <button type="button" class="tool-btn loc-add-child-room">+ Add room</button>
                        </div>
                        <div class="world-contained-place-grid">
                            ${childLocations.map(child => `<button type="button" class="world-contained-place-card" data-open-child="${(0, ports.escapeHTML)(child.id)}">
                                <span class="world-contained-place-icon">${(0, ports.inferWorldMapType)(child) === 'room' ? '▦' : '⌖'}</span>
                                <span class="world-contained-place-copy"><strong>${(0, ports.escapeHTML)(child.name || 'Unnamed room')}</strong><small>${(0, ports.escapeHTML)((0, ports.formatWorldMapType)(child.mapType || (0, ports.inferWorldMapType)(child)))}${child.mapFloor ? ` · ${(0, ports.escapeHTML)(child.mapFloor)}` : ''}</small><em>${(0, ports.escapeHTML)(child.description || 'No description yet.')}</em></span>
                                <span class="world-contained-place-open">Edit →</span>
                            </button>`).join('') || `<div class="world-contained-place-empty">No rooms yet. Add one here and it will remain visibly nested under this location.</div>`}
                        </div>
                    </div>
                </div>
                
                <div class="world-inspector-section" data-inspector-section="connections" style="margin-top:12px;">
                    <label class="form-label" style="font-size:0.75rem;">Exits</label>
                    <div class="exits-container" style="display:flex; flex-direction:column; gap:8px;">
                        ${(loc.exits || []).map((ex, exIdx) => {
                            const isString = typeof ex === 'string';
                            const linkedTarget = !isString ? (0, ports.getLocationRef)(world, ex.targetLocationId) : null;
                            const val = linkedTarget
                                ? `${(0, ports.getExitDirection)(ex) ? `${(0, ports.getExitDirection)(ex)} ` : ''}to ${linkedTarget.name}`
                                : (isString ? ex : (ex.text || ""));
                            const time = isString ? 0 : (ex.travelTime || 0);
                            const oneWay = isString ? false : (ex.isOneWay || false);
                            const mode = isString ? 'walk' : (ex.mode || 'walk');
                            const routeName = isString ? '' : (ex.routeName || '');
                            const cost = isString ? '' : ex.fare ? ex.fare.amount+' '+ex.fare.resourceId : (ex.cost || '');
                            const doorLink = exitDoorLinks.get(exIdx);
                            const door = globalThis.HordeMapEditor?.connectionLock(doorLink) ||
                                { lockable: false, key: '', locked: false, allowCheckUnlock: false };

                            return `
                                <div class="world-exit-row">
                                    <div style="flex:2" class="exit-autocomplete-container">
                                        <input type="text" class="form-input exit-val ${checkExitTarget(val) ? 'valid-ref' : (isExitFormat(val) ? 'invalid-ref' : '')}" data-idx="${exIdx}" value="${(0, ports.escapeHTML)(val)}" placeholder="e.g. North to The Gate">
                                    </div>
                                    <input class="form-input exit-mode" data-idx="${exIdx}" aria-label="Transport" value="${(0, ports.escapeHTML)(mode)}" placeholder="walk, horse, dragon…">
                                    <div style="display:flex; align-items:center; gap:4px; flex:1">
                                        <label style="font-size:10px; color:var(--text-3);">Time:</label>
                                        <input type="number" class="form-input exit-time" style="width:50px; padding:4px;" value="${time}" data-idx="${exIdx}">
                                        <label style="font-size:10px; color:var(--text-3);">min</label>
                                    </div>
                                    <div style="display:flex; align-items:center; gap:4px;">
                                        <label style="font-size:10px; color:var(--text-3);">1-Way:</label>
                                        <input type="checkbox" class="exit-oneway" ${oneWay ? 'checked' : ''} data-idx="${exIdx}">
                                    </div>
                                    <button class="tool-btn del-exit" data-idx="${exIdx}">✕</button>
                                </div>
                                <div class="world-exit-details"><input class="form-input exit-route" data-idx="${exIdx}" value="${(0, ports.escapeHTML)(routeName)}" placeholder="Route or service name (optional)"><input class="form-input exit-cost" data-idx="${exIdx}" value="${(0, ports.escapeHTML)(cost)}" aria-label="Fare per leg" placeholder="Fare, e.g. 3 gold"><label><input type="checkbox" class="exit-lockable" data-idx="${exIdx}" ${door.lockable ? 'checked' : ''}> Lockable</label><label>Key / item <input class="form-input exit-lock-key" data-idx="${exIdx}" maxlength="160" value="${(0, ports.escapeHTML)(door.key)}" ${door.lockable ? '' : 'disabled'}></label><label><input type="checkbox" class="exit-locked-initially" data-idx="${exIdx}" ${door.locked ? 'checked' : ''} ${door.lockable ? '' : 'disabled'}> Locked initially</label><label><input type="checkbox" class="exit-check-unlock" data-idx="${exIdx}" ${door.allowCheckUnlock ? 'checked' : ''} ${door.lockable ? '' : 'disabled'}> Can unlock with a check</label></div>
                                <span class="ref-hint ${checkExitTarget(val) ? 'valid' : 'invalid'}" style="margin-top:-6px; margin-bottom:4px; display:block;">${checkExitTarget(val) ? '✓ Verified Connection' : (isExitFormat(val) ? '⚠ Broken Connection' : 'Hint: Use \"Direction to Location\"')}</span>
                            `;
                        }).join('')}
                    </div>
                    <button class="btn btn-ghost btn-full add-exit-btn" style="margin-top:8px; font-size:0.75rem;">+ Add Exit</button>
                </div>

                <div class="secret-group world-inspector-section" data-inspector-section="commerce" style="border-color:var(--border);">
                    <div class="secret-header">
                        <div class="secret-title" style="color:var(--text-2);">🏪 Shop — what can be bought here</div>
                        <button class="tool-btn add-shop-item-btn" style="padding:2px 8px; font-size:10px;">+ Add Item</button>
                    </div>
                    ${(loc.shop || []).length ? `
                        <div style="display:grid; grid-template-columns:2fr 1fr 1fr 1fr 1fr auto; gap:6px; align-items:end; font-size:10px; color:var(--text-3); margin-bottom:4px;">
                            <div>Item</div><div>Price</div><div>Stock</div><div>Max</div><div>Restock/turn</div><div></div>
                        </div>` : `<div class="form-hint" style="margin-bottom:6px;">Nothing sold here. Without stock, buying anything at this location fails.</div>`}
                    <label><input type="checkbox" class="world-staffed-counter" ${loc.staffedCounter?'checked':''}> Require a vendor at this counter to trade</label>
                    ${(loc.shop || []).map((stock, shopIdx) => `
                        <div style="display:grid; grid-template-columns:2fr 1fr 1fr 1fr 1fr auto; gap:6px; margin-bottom:5px;">
                            <input type="text" class="form-input shop-item" data-shop="${shopIdx}" value="${(0, ports.escapeHTML)(stock.item || '')}" placeholder="loaf of bread">
                            <input type="number" class="form-input shop-price" data-shop="${shopIdx}" min="0" value="${(0, ports.escapeHTML)(String(stock.price ?? 0))}">
                            <input type="number" class="form-input shop-qty" data-shop="${shopIdx}" min="0" value="${(0, ports.escapeHTML)(String(stock.quantity ?? 0))}">
                            <input type="number" class="form-input shop-max" data-shop="${shopIdx}" min="0" value="${(0, ports.escapeHTML)(String(stock.maxQuantity ?? 0))}">
                            <input type="number" class="form-input shop-regen" data-shop="${shopIdx}" min="0" value="${(0, ports.escapeHTML)(String(stock.regenPerTurn ?? 0))}">
                            <button class="tool-btn del-shop-item" data-shop="${shopIdx}" style="padding:2px 8px;">✕</button>
                        </div>`).join('')}
                </div>

                <div class="secret-group world-inspector-section" data-inspector-section="secrets">
                    <div class="secret-header">
                        <div class="secret-title">Shadow Ledger (Secrets)</div>
                        <button class="tool-btn add-secret-btn" style="padding:2px 8px; font-size:10px;">+ Add Secret</button>
                    </div>
                    <div class="secrets-list-container"></div>
                </div>
            `;

            const secretsList = div.querySelector('.secrets-list-container');
            (0, ports.renderWorldSecrets)(loc, secretsList);

            div.querySelector('.add-secret-btn').onclick = () => {
                if (!loc.secrets) loc.secrets = [];
                loc.secrets.push({ label: '', hint: '', truth: '' });
                (0, ports.renderWorldSecrets)(loc, secretsList);
            };

            const artSelect = div.querySelector('.loc-illustration');
            const studio = globalThis.HordeStudioUI;
            if (artSelect && studio) {
                for (const art of [...studio.places].sort((a,b) => a.label.localeCompare(b.label))) {
                    artSelect.add(new Option(art.label, art.id));
                }
                artSelect.value = loc.visuals?.illustration || '';
                const preview = div.querySelector('.world-media-preview');
                const catalog = div.querySelector('.place-catalog');
                const tiles = catalog.querySelector('.place-tiles');
                const updatePreview = () => {
                    for (const button of tiles.children) {
                        button.setAttribute('aria-pressed', String(button.dataset.place === artSelect.value));
                    }
                    if (ports.worldMediaSource(world, loc.visuals?.backgroundAssetId)) return;
                    const art = studio.placeArt(loc);
                    studio.paintPlace(preview, art);
                    if (!art) preview.textContent = 'No location background';
                };
                // Populate only on demand. A World may have hundreds of locations.
                catalog.ontoggle = () => {
                    if (!catalog.open || tiles.childElementCount) return;
                    for (const art of [...studio.places].sort((a,b) => a.label.localeCompare(b.label))) {
                        const button = document.createElement('button');
                        button.type = 'button';
                        button.dataset.place = art.id;
                        const tile = document.createElement('span');
                        studio.paintPlace(tile, art);
                        button.append(tile, art.label);
                        button.onclick = () => {
                            artSelect.value = art.id;
                            artSelect.dispatchEvent(new Event('change', { bubbles:true }));
                            catalog.open = false;
                            artSelect.focus({preventScroll:true});
                            artSelect.scrollIntoView({block:'nearest'});
                        };
                        tiles.append(button);
                    }
                    updatePreview();
                };
                artSelect.onchange = () => {
                    loc.visuals ||= {};
                    if (artSelect.value) loc.visuals.illustration = artSelect.value;
                    else delete loc.visuals.illustration;
                    updatePreview();
                };
                updatePreview();
            }
            const backgroundInput = div.querySelector('.loc-background-input');
            div.querySelector('.loc-background-upload').onclick = () => backgroundInput.click();
            backgroundInput.onchange = async event => {
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                    // Keep the uploaded bytes and MIME type. The portable
                    // asset limit is checked by addWorldMediaAsset.
                    const image = await (0, ports.readImageFile)(file);
                    loc.visuals.backgroundAssetId = (0, ports.addWorldMediaAsset)(world, image, 'location_background', loc.name);
                    (0, ports.pruneWorldMediaAssets)(world);
                    renderWorldLocations();
                    (0, ports.showToast)(`Background added to ${loc.name}. It will be included in world saves.`, 'success');
                } catch (error) {
                    (0, ports.showToast)(`Background upload failed: ${error.message}`, 'error');
                } finally { event.target.value = ''; }
            };
            div.querySelector('.loc-background-generate').onclick = async event => {
                const button = event.currentTarget;
                button.disabled = true;
                button.textContent = 'Generating…';
                try {
                    loc.visuals.backgroundAssetId = await (0, ports.generateWorldLocationBackground)(world, loc);
                    (0, ports.pruneWorldMediaAssets)(world);
                    renderWorldLocations();
                    (0, ports.showToast)(`Generated a portable background for ${loc.name}.`, 'success');
                } catch (error) {
                    (0, ports.showToast)(`Background generation failed: ${error.message}`, 'error');
                } finally {
                    button.disabled = false;
                    button.textContent = '✨ Generate';
                }
            };
            const downloadBackground = div.querySelector('.loc-background-download');
            if (downloadBackground) downloadBackground.onclick = () => {
                const source = (0, ports.worldMediaSource)(world, loc.visuals?.backgroundAssetId);
                if (!source) {
                    (0, ports.showToast)('This location background is unavailable in the world media library.', 'error');
                    return;
                }
                const mime = /^data:(image\/[a-z0-9.+-]+)[;,]/i.exec(source)?.[1]?.toLowerCase() || '';
                const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
                    'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif' })[mime] || mime.split('/')[1] || 'img';
                const name = String(loc.name || 'location').trim().replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'location';
                const anchor = document.createElement('a');
                anchor.href = source;
                anchor.download = `${name}_background.${extension}`;
                anchor.click();
            };
            div.querySelector('.loc-background-clear').onclick = () => {
                loc.visuals.backgroundAssetId = '';
                (0, ports.pruneWorldMediaAssets)(world);
                renderWorldLocations();
            };

            // --- Shop ---
            div.querySelector('.world-staffed-counter').onchange = e => { loc.staffedCounter=e.target.checked; };
            div.querySelector('.add-shop-item-btn').onclick = () => {
                loc.shop = Array.isArray(loc.shop) ? loc.shop : [];
                loc.shop.push({ item: '', price: 1, quantity: 1, maxQuantity: 1, regenPerTurn: 0 });
                renderWorldLocations();
            };
            const shopField = (selector, apply) => div.querySelectorAll(selector).forEach(input => {
                input.onchange = (event) => {
                    const stock = (loc.shop || [])[Number(event.target.dataset.shop)];
                    if (!stock) return;
                    apply(stock, event.target);
                    (0, ports.updateWorldTokenCount)();
                };
            });
            const asNumber = (value, max = 999999) =>
                Math.max(0, Math.min(max, parseInt(value) || 0));
            shopField('.shop-item', (stock, input) => { stock.item = input.value.trim().slice(0, 100); });
            shopField('.shop-price', (stock, input) => {
                stock.price = asNumber(input.value);
                // Re-anchor drift to the author's figure rather than an old one.
                stock.basePrice = stock.price;
                input.value = stock.price;
            });
            shopField('.shop-qty', (stock, input) => {
                stock.quantity = asNumber(input.value);
                if (stock.maxQuantity < stock.quantity) stock.maxQuantity = stock.quantity;
                input.value = stock.quantity;
            });
            shopField('.shop-max', (stock, input) => {
                stock.maxQuantity = asNumber(input.value);
                input.value = stock.maxQuantity;
            });
            shopField('.shop-regen', (stock, input) => {
                stock.regenPerTurn = asNumber(input.value, 9999);
                input.value = stock.regenPerTurn;
            });
            div.querySelectorAll('.del-shop-item').forEach(button => {
                button.onclick = () => {
                    (loc.shop || []).splice(Number(button.dataset.shop), 1);
                    if (!loc.shop.length) delete loc.shop;
                    renderWorldLocations();
                };
            });

            const bgmPanel = createWorldBgmPanel(loc);
            div.querySelector('.loc-desc').closest('.world-inspector-section').after(bgmPanel);

            const locationIdInput = div.querySelector('.loc-id');
            div.querySelector('.edit-loc-id').onclick = () => {
                locationIdInput.readOnly = false;
                locationIdInput.focus();
                locationIdInput.select();
                (0, ports.showToast)('Changing an internal ID can affect saved sessions. Linked world records will be updated automatically.', 'info');
            };
            locationIdInput.onchange = (e) => {
                const oldId = (loc.id || "").trim();
                const newId = e.target.value.trim();
                if (!newId || oldId === newId) {
                    e.target.value = oldId;
                    e.target.readOnly = true;
                    return;
                }
                try {
                    renameWorldLocationId(world, loc, newId);
                } catch (error) {
                    (0, ports.showToast)(error.message, 'error');
                    e.target.value = oldId;
                    e.target.readOnly = true;
                    return;
                }
                (0, ports.renderWorldStudio)();
            };
            div.querySelector('.loc-name').onchange = (e) => {
                for (const p of world.locations) for(const exit of p.exits || []) {
                    if (exit?.targetLocationId !== loc.id) continue;
                    const prefix = (exit.direction ? exit.direction+' ' : '')+'to ';
                    if (exit.text === prefix+loc.name) exit.text = prefix+e.target.value;
                }
                loc.name = e.target.value;
                (0, ports.renderWorldStudio)();
            };
            div.querySelector('.loc-region').onchange = (e) => {
                const name = e.target.value.trim();
                let region = (world.regions || []).find(item => item.name.toLowerCase() === name.toLowerCase());
                if (!region && name) {
                    let id = `reg_${(0, ports.worldDirectorySlug)(name, Date.now())}`;
                    let suffix = 2;
                    while (world.regions.some(item => item.id === id)) id = `${id}_${suffix++}`;
                    region = { id, name: name.slice(0, 120), description: '', tags: [] };
                    world.regions.push(region);
                }
                loc.regionId = region?.id || '';
                loc.region = region?.name || '';
                renderWorldLocations();
            };
            const terrainSelect = div.querySelector('.loc-map-terrain');
            if (terrainSelect && loc.mapWater) {
                const label = document.createElement('label');
                label.className = 'form-label';
                label.textContent = 'Water depth';
                const depth = document.createElement('select');
                depth.className = 'form-select';
                depth.append(new Option('Automatic',''),new Option('Shallow','shallow'),new Option('Deep','deep'));
                depth.value = loc.waterDepth || '';
                depth.onchange = () => {
                    if (depth.value) loc.waterDepth = depth.value;
                    else delete loc.waterDepth;
                };
                label.append(depth);
                terrainSelect.closest('label').after(label);
            }
            if (terrainSelect) {
                for (const kind of globalThis.HordeRoomPlan?.terrainChoices || []) terrainSelect.add(new Option(kind,kind));
                terrainSelect.value = loc.visuals?.terrain || '';
                terrainSelect.onchange = () => {
                    loc.visuals ||= {};
                    if (terrainSelect.value) loc.visuals.terrain = terrainSelect.value;
                    else delete loc.visuals.terrain;
                    ports.renderWorldArchitectMap();
                };
            }
            div.querySelector('.loc-map-type').onchange = (e) => {
                loc.mapType = e.target.value;
                renderWorldLocations();
                (0, ports.renderWorldArchitectMap)();
            };
            div.querySelector('.loc-map-parent').onchange = (e) => {
                if (e.target.value && globalThis.HordeWorldLore?.within(world,null,e.target.value,loc.id)) {
                    e.target.value=loc.parentLocationId || '';
                    ports.showToast('A place cannot contain itself. Choose another parent.', 'info');
                    return;
                }
                loc.parentLocationId = e.target.value;
                const parent = (0, ports.getLocationRef)(world, loc.parentLocationId);
                if (parent?.regionId) {
                    const region = (world.regions || []).find(item => item.id === parent.regionId);
                    loc.regionId = parent.regionId;
                    loc.region = region?.name || parent.region || loc.region;
                }
                renderWorldLocations();
                (0, ports.renderWorldArchitectMap)();
            };
            div.querySelector('.loc-add-child-room').onclick = () => {
                addWorldLocation('bottom', loc.regionId, loc.id, 'room');
            };
            div.querySelector('[data-open-parent]')?.addEventListener('click', event => {
                (0, ports.openWorldRecordInspector)('location', event.currentTarget.dataset.openParent, 'map', 'locations');
            });
            div.querySelectorAll('[data-open-child]').forEach(button => button.onclick = () => {
                (0, ports.openWorldRecordInspector)('location', button.dataset.openChild, 'overview', 'locations');
            });
            div.querySelector('.loc-map-floor').onchange = (e) => {
                loc.mapFloor = e.target.value.trim();
                (0, ports.renderWorldArchitectMap)();
            };
            div.querySelector('.loc-desc').oninput = (e) => { loc.description = e.target.value; (0, ports.updateWorldTokenCount)(); };
            div.querySelector('.loc-items').onchange = e => {
                try {
                    const entries = JSON.parse(e.target.value);
                    if (!Array.isArray(entries) || entries.length > 100
                        || entries.some(entry => typeof entry !== 'string'
                            && (!entry || typeof entry !== 'object' || Array.isArray(entry)
                                || typeof entry.name !== 'string')))
                        throw new Error('Expected up to 100 strings or named objects');
                    loc.items = entries;
                    e.target.setCustomValidity('');
                    (0, ports.updateWorldTokenCount)();
                } catch (error) {
                    e.target.setCustomValidity(error.message);
                    e.target.reportValidity();
                }
            };
            div.querySelector('.loc-hidden-desc').oninput = (e) => { loc.hiddenDescription = e.target.value; (0, ports.updateWorldTokenCount)(); };
            div.querySelector('.loc-tags').onchange = e => {
                loc.tags = [...new Set(e.target.value.split(',').map(tag => tag.trim()).filter(Boolean))].slice(0, 30);
                (0, ports.updateWorldTokenCount)();
            };
            div.querySelector('.loc-access-default').onchange = event => {
                const access = loc.access && typeof loc.access === 'object' ? loc.access : (loc.access = { default: 'open', npcs: {} });
                access.default = event.target.value;
                if (access.default === 'restricted') {
                    access.npcs = access.npcs && typeof access.npcs === 'object' ? access.npcs : {};
                    access.factions = access.factions && typeof access.factions === 'object' ? access.factions : {};
                    world.entities.filter(person => person.type === 'npc').forEach(person => {
                        if (!access.npcs[person.id]) access.npcs[person.id] = 'deny';
                    });
                    (world.factions || []).forEach(faction => {
                        if (!access.factions[faction.id]) access.factions[faction.id] = 'deny';
                    });
                }
                renderWorldLocations();
                (0, ports.updateWorldTokenCount)();
            };
            div.querySelectorAll('.loc-access-person').forEach(select => select.onchange = event => {
                loc.access = loc.access && typeof loc.access === 'object' ? loc.access : { default: 'open', npcs: {} };
                loc.access.npcs = loc.access.npcs && typeof loc.access.npcs === 'object' ? loc.access.npcs : {};
                const personId = event.target.dataset.personId;
                if (event.target.value === 'inherit') delete loc.access.npcs[personId];
                else loc.access.npcs[personId] = event.target.value;
                event.target.classList.toggle('is-allowed', loc.access.npcs[personId] === 'allow');
                event.target.classList.toggle('is-denied', loc.access.npcs[personId] === 'deny' || (!loc.access.npcs[personId] && loc.access.default === 'restricted'));
                if (!Object.keys(loc.access.npcs).length && loc.access.default === 'open') delete loc.access;
                (0, ports.updateWorldTokenCount)();
            });
            div.querySelectorAll('.loc-access-faction').forEach(select => select.onchange = event => {
                loc.access = loc.access && typeof loc.access === 'object' ? loc.access : { default: 'open', factions: {} };
                loc.access.factions = loc.access.factions && typeof loc.access.factions === 'object' ? loc.access.factions : {};
                const factionId = event.target.dataset.factionId;
                if (event.target.value === 'inherit') delete loc.access.factions[factionId];
                else loc.access.factions[factionId] = event.target.value;
                event.target.classList.toggle('is-allowed', loc.access.factions[factionId] === 'allow');
                event.target.classList.toggle('is-denied', loc.access.factions[factionId] === 'deny' || (!loc.access.factions[factionId] && loc.access.default === 'restricted'));
                if (!Object.keys(loc.access.factions).length && !Object.keys(loc.access.npcs || {}).length && loc.access.default === 'open') delete loc.access;
                (0, ports.updateWorldTokenCount)();
            });
            const awareness = () => loc.placeAwareness ||= { includeChildren: false, npcs: {}, factions: {} };
            div.querySelector('.loc-awareness-search').oninput = event => {
                const query = event.target.value.trim().toLocaleLowerCase();
                div.querySelectorAll('.loc-awareness-row').forEach(row => { row.style.display = query && !row.textContent.toLocaleLowerCase().includes(query) ? 'none' : 'flex'; });
            };
            div.querySelector('.loc-awareness-children').onchange = event => { awareness().includeChildren = event.target.checked; (0, ports.updateWorldTokenCount)(); };
            for (const [selector, bucket, key] of [['.loc-awareness-faction', 'factions', 'factionId'], ['.loc-awareness-person', 'npcs', 'personId']]) {
                div.querySelectorAll(selector).forEach(select => select.onchange = event => {
                    const rule = awareness(); rule[bucket] ||= {};
                    if (event.target.value === 'inherit') delete rule[bucket][event.target.dataset[key]];
                    else rule[bucket][event.target.dataset[key]] = event.target.value;
                    if (!rule.includeChildren && !Object.keys(rule.npcs || {}).length && !Object.keys(rule.factions || {}).length) delete loc.placeAwareness;
                    (0, ports.updateWorldTokenCount)();
                });
            }
            
            div.querySelectorAll('.exit-val').forEach(inp => {
                inp.oninput = (e) => {
                    const idx = e.target.dataset.idx;
                    const val = e.target.value;
                    if (typeof loc.exits[idx] === 'string') loc.exits[idx] = val;
                    else {
                        loc.exits[idx].text = val;
                        // While the label is being edited it must not continue
                        // resolving to the previous canonical destination.
                        loc.exits[idx].targetLocationId = '';
                    }
                    
                    const isValid = checkExitTarget(val);
                    e.target.className = `form-input exit-val ${isValid ? 'valid-ref' : (isExitFormat(val) ? 'invalid-ref' : '')}`;
                    
                    const rowDiv = e.target.parentElement.parentElement;
                    const hintSpan = rowDiv.nextElementSibling;
                    if (hintSpan && hintSpan.classList.contains('ref-hint')) {
                        hintSpan.className = `ref-hint ${isValid ? 'valid' : 'invalid'}`;
                        hintSpan.textContent = isValid ? '✓ Verified Connection' : (isExitFormat(val) ? '⚠ Broken Connection' : 'Hint: Use "Direction to Location"');
                    }
                    
                    updateExitAutocomplete(e.target, loc);
                };
                inp.onfocus = (e) => {
                    e.target.dataset.oldVal = e.target.value;
                    updateExitAutocomplete(e.target, loc);
                };
                inp.onblur = (e) => {
                    setTimeout(() => {
                        const dropdown = e.target.parentElement.querySelector('.exit-autocomplete-dropdown');
                        if (dropdown) dropdown.remove();
                    }, 150);
                };
                inp.onkeydown = (e) => {
                    const container = e.target.parentElement;
                    const dropdown = container.querySelector('.exit-autocomplete-dropdown');
                    if (!dropdown) return;
                    
                    const items = dropdown.querySelectorAll('.exit-autocomplete-item');
                    if (items.length === 0) return;
                    
                    let activeIdx = -1;
                    items.forEach((item, i) => {
                        if (item.classList.contains('active')) activeIdx = i;
                    });
                    
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        if (activeIdx !== -1) items[activeIdx].classList.remove('active');
                        activeIdx = (activeIdx + 1) % items.length;
                        items[activeIdx].classList.add('active');
                        items[activeIdx].scrollIntoView({ block: 'nearest' });
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        if (activeIdx !== -1) items[activeIdx].classList.remove('active');
                        activeIdx = (activeIdx - 1 + items.length) % items.length;
                        items[activeIdx].classList.add('active');
                        items[activeIdx].scrollIntoView({ block: 'nearest' });
                    } else if (e.key === 'Enter') {
                        if (activeIdx !== -1) {
                            e.preventDefault();
                            items[activeIdx].dispatchEvent(new MouseEvent('mousedown'));
                        }
                    }
                };
                inp.onchange = (e) => {
                    const oldVal = e.target.dataset.oldVal || "";
                    const newVal = e.target.value;
                    if (oldVal !== newVal) {
                        const idx = e.target.dataset.idx;
                        const isOneWay = typeof loc.exits[idx] === 'object' && loc.exits[idx].isOneWay;
                        const travelTime = typeof loc.exits[idx] === 'object' ? loc.exits[idx].travelTime : 0;
                        
                        if (oldVal) syncExitConnection(loc, oldVal, false, 0, true);
                        if (newVal) syncExitConnection(loc, newVal, isOneWay, travelTime, false);
                        if (loc.exits[idx] && typeof loc.exits[idx] === 'object') {
                            const linked = (0, ports.getLocationRef)(world, (0, ports.getExitTargetName)(newVal));
                            loc.exits[idx].targetLocationId = linked?.id || '';
                            loc.exits[idx].direction = (0, ports.getExitDirection)(newVal);
                            loc.exits[idx].text = newVal;
                        }
                        e.target.dataset.oldVal = newVal;
                    }
                    renderWorldLocations();
                    if (typeof (0, ports.renderWorldArchitectMap) === 'function') (0, ports.renderWorldArchitectMap)();
                };
            });
            div.querySelectorAll('.exit-lockable, .exit-lock-key, .exit-locked-initially, .exit-check-unlock').forEach(input => {
                input.onchange = event => {
                    const index = Number(event.target.dataset.idx);
                    const details = event.target.closest('.world-exit-details');
                    const link = globalThis.HordeMapEditor?.connections(world).find(candidate =>
                        candidate.entries.some(entry => entry.from.id === loc.id && entry.index === index));
                    if (!link) return;
                    globalThis.HordeMapEditor.setConnectionLock(world, link, {
                        lockable: details.querySelector('.exit-lockable').checked,
                        key: details.querySelector('.exit-lock-key').value,
                        locked: details.querySelector('.exit-locked-initially').checked,
                        allowCheckUnlock: details.querySelector('.exit-check-unlock').checked
                    });
                    (0, ports.ensureWorldDoorIds)(world);
                    (0, ports.queueWorldStructureSync)(world);
                    (0, ports.updateWorldTokenCount)();
                    renderWorldLocations();
                    (0, ports.renderWorldArchitectMap)();
                };
            });
            div.querySelectorAll('.exit-time').forEach(inp => {
                inp.onchange = (e) => {
                    const idx = e.target.dataset.idx;
                    const travelTime = parseInt(e.target.value) || 0;
                    const text = typeof loc.exits[idx] === 'string' ? loc.exits[idx] : (loc.exits[idx].text || "");
                    const isOneWay = typeof loc.exits[idx] === 'object' ? loc.exits[idx].isOneWay : false;
                    
                    if (typeof loc.exits[idx] === 'string') {
                        loc.exits[idx] = { text: loc.exits[idx], travelTime: travelTime };
                    } else {
                        loc.exits[idx].travelTime = travelTime;
                    }
                    
                    syncExitConnection(loc, text, isOneWay, travelTime, false);
                    renderWorldLocations();
                };
            });
            div.querySelectorAll('.exit-mode').forEach(input => {
                input.onchange = event => {
                    const index = Number(event.target.dataset.idx);
                    if (typeof loc.exits[index] === 'string') loc.exits[index] = { text: loc.exits[index] };
                    loc.exits[index].mode = (0, ports.normalizeWorldTravelMode)(event.target.value);
                    syncExitConnection(loc, loc.exits[index].text, loc.exits[index].isOneWay, loc.exits[index].travelTime, false);
                };
            });
            div.querySelectorAll('.exit-route').forEach(input => {
                input.onchange = event => {
                    const index = Number(event.target.dataset.idx);
                    if (typeof loc.exits[index] === 'string') loc.exits[index] = { text: loc.exits[index] };
                    loc.exits[index].routeName = event.target.value.slice(0, 160);
                    syncExitConnection(loc, loc.exits[index].text, loc.exits[index].isOneWay, loc.exits[index].travelTime, false);
                };
            });
            div.querySelectorAll('.exit-cost').forEach(input => {
                input.onchange = event => {
                    const index = Number(event.target.dataset.idx);
                    if (typeof loc.exits[index] === 'string') loc.exits[index] = { text: loc.exits[index] };
                    const fare=readEditorFare(world,event.target);
                    if(fare===false)return;
                    if(fare)loc.exits[index].fare=fare;
                    else delete loc.exits[index].fare;
                    loc.exits[index].cost='';
                    syncExitConnection(loc, loc.exits[index].text, loc.exits[index].isOneWay, loc.exits[index].travelTime, false);
                };
            });
            div.querySelectorAll('.exit-oneway').forEach(inp => {
                inp.onchange = (e) => {
                    const idx = e.target.dataset.idx;
                    const isOneWay = e.target.checked;
                    const text = typeof loc.exits[idx] === 'string' ? loc.exits[idx] : (loc.exits[idx].text || "");
                    const travelTime = typeof loc.exits[idx] === 'object' ? loc.exits[idx].travelTime : 0;
                    
                    if (typeof loc.exits[idx] === 'string') {
                        loc.exits[idx] = { text: loc.exits[idx], isOneWay: isOneWay };
                    } else {
                        loc.exits[idx].isOneWay = isOneWay;
                    }
                    
                    syncExitConnection(loc, text, isOneWay, travelTime, false);
                    renderWorldLocations();
                    (0, ports.renderWorldArchitectMap)();
                };
            });

            div.querySelectorAll('.del-exit').forEach(btn => {
                btn.onclick = () => {
                    const idx = btn.dataset.idx;
                    const exitObj = loc.exits[idx];
                    const text = typeof exitObj === 'string' ? exitObj : (exitObj.text || "");
                    const isOneWay = typeof exitObj === 'object' ? exitObj.isOneWay : false;
                    const travelTime = typeof exitObj === 'object' ? exitObj.travelTime : 0;
                    
                    syncExitConnection(loc, text, isOneWay, travelTime, true);
                    loc.exits.splice(idx, 1);
                    renderWorldLocations();
                };
            });

            div.querySelector('.add-exit-btn').onclick = () => {
                loc.exits = loc.exits || [];
                loc.exits.push("");
                renderWorldLocations();
            };

            div.querySelector('.del-loc').onclick = () => {
                const usedBy = (0, ports.worldDirectoryUsedBy)('location', loc.id);
                if (usedBy.length && !confirm(`“${loc.name || loc.id}” is linked from ${usedBy.length} world record${usedBy.length === 1 ? '' : 's'}:\n\n${usedBy.slice(0, 8).join('\n')}\n\nDelete it and clear those links?`)) return;
                removeWorldLocationRecord(ports.state.editingWorld, loc.id);
                // Nobody holds ground that no longer exists, and nobody sells there.
                (0, ports.normalizeAuthoredWorld)(ports.state.editingWorld);
                (0, ports.closeWorldRecordInspector)();
                renderWorldLocations();
                (0, ports.renderWorldEntities)();
                (0, ports.renderWorldFactions)();
                (0, ports.updateWorldTokenCount)();
            };

            div.querySelector('.set-start-btn').onclick = () => {
                ports.state.editingWorld.startLocationId = loc.id;
                renderWorldLocations();
            };

            container.appendChild(div);
        });
    });
    if (inspecting) {
        const links = (0, ports.worldDirectoryUsedBy)('location', selected.id);
        document.getElementById('world-record-reference-status').textContent = links.length
            ? `Canon Links · used by ${links.slice(0, 3).join(', ')}${links.length > 3 ? ` and ${links.length - 3} more` : ''}.`
            : 'Canon Links · this location has no incoming references yet.';
        (0, ports.setWorldInspectorTab)(ports.worldRecordInspector.tab);
    }
}

function createWorldLocationRecord(world, regionId = '', parentLocationId = '', mapType = '') {
    const region = (world?.regions || []).find(item => item.id === regionId);
    const loc = {
        id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: '',
        regionId: region?.id || '',
        region: region?.name || '',
        mapType,
        parentLocationId,
        mapFloor: '',
        description: '',
        hiddenDescription: '',
        exits: [],
        secrets: []
    };
    return loc;
}

function addWorldLocation(position = 'bottom', regionId = '', parentLocationId = '', mapType = '') {
    const loc = createWorldLocationRecord(ports.state.editingWorld, regionId, parentLocationId, mapType);
    if (position === 'top') {
        ports.state.editingWorld.locations.unshift(loc);
    } else {
        ports.state.editingWorld.locations.push(loc);
    }
    (0, ports.queueWorldStructureSync)(ports.state.editingWorld);
    ports.worldStudioListState.locations.query = '';
    ports.worldStudioListState.locations.page = 0;
    (0, ports.openWorldRecordInspector)('location', loc.id);
    (0, ports.showToast)('New location ready to define.', 'success');
}

function addWorldRegion() {
    const world = ports.state.editingWorld;
    if (!world) return;
    (0, ports.normalizeWorldDirectoryData)(world);
    let id = `reg_${Date.now()}`;
    while (world.regions.some(region => region.id === id)) id = `reg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    world.regions.push({ id, name: 'New region', description: '', tags: [] });
    (0, ports.queueWorldStructureSync)(world);
    (0, ports.openWorldRecordInspector)('region', id);
    (0, ports.showToast)('New region ready. Add its first location when you are ready.', 'success');
}

function isExitFormat(val) {
    const v = (val || "").trim().toLowerCase();
    return v.startsWith("to ") || v.includes(" to ");
}

function validateLocationRef(val) {
    if (!ports.state.editingWorld) return false;
    const v = (val || "").trim().toLowerCase();
    if (!v) return false;
    return ports.state.editingWorld.locations.some(l => {
        const id = (l.id || "").trim().toLowerCase();
        const name = (l.name || "").trim().toLowerCase();
        return id === v || name === v;
    });
}

function checkExitTarget(exitStr) {
    const target = (0, ports.getExitTargetName)(exitStr);
    if (!target) return false;
    const cleanTarget = target.trim().toLowerCase();
    return ports.state.editingWorld.locations.some(l => {
        const id = (l.id || "").trim().toLowerCase();
        const name = (l.name || "").trim().toLowerCase();
        return id === cleanTarget || name === cleanTarget;
    });
}

function updateExitAutocomplete(inputEl, loc) {
    const val = inputEl.value;
    const container = inputEl.parentElement;
    if (!container || !container.classList.contains('exit-autocomplete-container')) return;
    
    // Remove existing dropdown if any
    let dropdown = container.querySelector('.exit-autocomplete-dropdown');
    if (!dropdown) {
        dropdown = document.createElement('div');
        dropdown.className = 'exit-autocomplete-dropdown';
        container.appendChild(dropdown);
    }
    
    // Find suggestions based on input value
    const trimmedVal = val.trim();
    const valLower = val.toLowerCase();
    
    let directionPrefix = "";
    let searchTerm = "";
    
    if (valLower.startsWith("to ")) {
        directionPrefix = "to ";
        searchTerm = val.substring(3);
    } else if (valLower === "to") {
        directionPrefix = "to ";
        searchTerm = "";
    } else if (valLower.includes(" to ")) {
        const parts = val.split(/\s+[tT][oO]\s+/);
        directionPrefix = parts[0] + " to ";
        searchTerm = parts.slice(1).join(" to ");
    } else if (valLower.match(/\s+to$/i)) {
        const parts = val.split(/\s+[tT][oO]$/i);
        directionPrefix = parts[0] + " to ";
        searchTerm = "";
    } else {
        // Check if a direction has been typed
        const directions = ['north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest', 'up', 'down', 'inside', 'outside', 'in', 'out', 'enter', 'exit'];
        if (directions.includes(trimmedVal.toLowerCase())) {
            directionPrefix = trimmedVal + " to ";
            searchTerm = "";
        } else {
            // Implicit "to " prefix for typing target location directly
            directionPrefix = "to ";
            searchTerm = val;
        }
    }
    
    const locations = (ports.state.editingWorld && ports.state.editingWorld.locations) || [];
    const searchLower = searchTerm.toLowerCase();
    
    // Filter matching locations
    const matches = locations.filter(l => {
        // don't suggest exiting to the same location
        if (l.id === loc.id) return false;
        
        return l.name.toLowerCase().includes(searchLower) || l.id.toLowerCase().includes(searchLower);
    });
    
    dropdown.innerHTML = '';
    
    if (matches.length === 0) {
        dropdown.remove();
        return;
    }
    
    matches.forEach((m, idx) => {
        const item = document.createElement('div');
        item.className = 'exit-autocomplete-item';
        if (idx === 0) item.classList.add('active'); // default active first item
        
        const finalVal = directionPrefix + m.name;
        
        item.innerHTML = `
            <span class="direction-part">${(0, ports.escapeHTML)(directionPrefix)}</span>
            <span class="location-part">${(0, ports.escapeHTML)(m.name)}</span>
        `;
        
        item.onmousedown = (ev) => {
            ev.preventDefault(); // Prevent input blur before click
            
            const exIdx = inputEl.dataset.idx;
            const oldVal = inputEl.dataset.oldVal || "";
            const newVal = finalVal;
            if (oldVal !== newVal) {
                const isOneWay = typeof loc.exits[exIdx] === 'object' && loc.exits[exIdx].isOneWay;
                const travelTime = typeof loc.exits[exIdx] === 'object' ? loc.exits[exIdx].travelTime : 0;
                
                if (oldVal) syncExitConnection(loc, oldVal, false, 0, true);
                syncExitConnection(loc, newVal, isOneWay, travelTime, false);
                inputEl.dataset.oldVal = newVal;
            }

            inputEl.value = finalVal;
            if (typeof loc.exits[exIdx] === 'string') loc.exits[exIdx] = finalVal;
            else loc.exits[exIdx].text = finalVal;
            
            const isValid = checkExitTarget(finalVal);
            inputEl.className = `form-input exit-val ${isValid ? 'valid-ref' : (isExitFormat(finalVal) ? 'invalid-ref' : '')}`;
            
            const rowDiv = inputEl.parentElement.parentElement;
            const hintSpan = rowDiv.nextElementSibling;
            if (hintSpan && hintSpan.classList.contains('ref-hint')) {
                hintSpan.className = `ref-hint ${isValid ? 'valid' : 'invalid'}`;
                hintSpan.textContent = isValid ? '✓ Verified Connection' : (isExitFormat(finalVal) ? '⚠ Broken Connection' : 'Hint: Use "Direction to Location"');
            }
            
            dropdown.remove();
            
            // Re-render to persist and update architect map/warnings
            renderWorldLocations();
            if (typeof (0, ports.renderWorldArchitectMap) === 'function') (0, ports.renderWorldArchitectMap)();
        };
        
        dropdown.appendChild(item);
    });
}

function getOppositeDirection(dir) {
    // Called wherever an exit's direction is read back, and an exit written as
    // a bare object or a stray null has no direction at all. Throwing here took
    // the whole caller down with it.
    if (dir == null) return '';
    const opposites = {
        'north': 'south',
        'south': 'north',
        'east': 'west',
        'west': 'east',
        'northeast': 'southwest',
        'southwest': 'northeast',
        'northwest': 'southeast',
        'southeast': 'northwest',
        'up': 'down',
        'down': 'up',
        'inside': 'outside',
        'outside': 'inside',
        'in': 'out',
        'out': 'in',
        'enter': 'exit',
        'exit': 'enter'
    };
    return opposites[dir.toLowerCase()] || null;
}

function syncExitConnection(sourceLoc, exitText, isOneWay, travelTime, isDeleted = false) {
    if (!ports.state.editingWorld || !sourceLoc) return;
    
    const direction = (0, ports.getExitDirection)(exitText);
    const targetName = (0, ports.getExitTargetName)(exitText);
    
    if (!targetName) return;
    const cleanTargetName = targetName.toLowerCase();
    
    const targetLoc = ports.state.editingWorld.locations.find(l => 
        (l.id && l.id.toLowerCase() === cleanTargetName) || 
        (l.name && l.name.toLowerCase() === cleanTargetName)
    );
    if (!targetLoc) return;
    const sourceExit = (sourceLoc.exits || []).find(exit => {
        const linked = (0, ports.getLocationRef)(ports.state.editingWorld, exit?.targetLocationId || (0, ports.getExitTargetName)(exit));
        return linked?.id === targetLoc.id;
    });
    
    let oppDir = direction ? getOppositeDirection(direction) : null;
    const sourceName = sourceLoc.name || "";
    const reverseExitText = oppDir ? `${oppDir} to ${sourceName}` : `to ${sourceName}`;
    
    targetLoc.exits = targetLoc.exits || [];
    const existingIndex = targetLoc.exits.findIndex(ex => {
        const target = (0, ports.getExitTargetName)(ex);
        if (!target) return false;
        const cleanTarget = target.toLowerCase();
        const sourceLocName = (sourceLoc.name || "").toLowerCase();
        const sourceLocId = (sourceLoc.id || "").toLowerCase();
        return (sourceLocName && cleanTarget === sourceLocName) || 
               (sourceLocId && cleanTarget === sourceLocId);
    });
    
    if (isDeleted || isOneWay) {
        if (existingIndex !== -1) {
            targetLoc.exits.splice(existingIndex, 1);
        }
    } else {
        const reverseExitObj = {
            text: reverseExitText,
            targetLocationId: sourceLoc.id,
            travelTime: travelTime || 0,
            mode: (0, ports.normalizeWorldTravelMode)(sourceExit?.mode),
            routeName: String(sourceExit?.routeName || '').slice(0, 160),
            cost: String(sourceExit?.cost || '').slice(0, 120),
            ...(sourceExit?.fare ? {fare:{...sourceExit.fare}} : {}),
            requiredItem: String(sourceExit?.requiredItem || '').trim().slice(0, 160),
            allowCheckUnlock: sourceExit?.allowCheckUnlock === true,
            ...(typeof sourceExit?.physicalDoor === 'boolean'
                ? { physicalDoor: sourceExit.physicalDoor } : {}),
            ...(sourceExit?.doorId ? { doorId: sourceExit.doorId } : {}),
            ...(sourceExit?.doorInitialState ? { doorInitialState: sourceExit.doorInitialState } : {}),
            ...(sourceExit?.lockState ? { lockState: sourceExit.lockState } : {}),
            isOneWay: false
        };
        if (sourceExit?.lockable !== undefined) {
            reverseExitObj.lockable = sourceExit.lockable === true;
            reverseExitObj.lockKeyItem = String(sourceExit.lockKeyItem || '').slice(0, 160);
            reverseExitObj.lockAllowCheckUnlock = sourceExit.lockAllowCheckUnlock === true;
        }
        
        if (existingIndex === -1) {
            targetLoc.exits.push(reverseExitObj);
        } else {
            if (typeof targetLoc.exits[existingIndex] === 'string') {
                targetLoc.exits[existingIndex] = reverseExitObj;
            } else {
                targetLoc.exits[existingIndex].text = reverseExitText;
                targetLoc.exits[existingIndex].targetLocationId = sourceLoc.id;
                targetLoc.exits[existingIndex].travelTime = travelTime || 0;
                targetLoc.exits[existingIndex].mode = reverseExitObj.mode;
                targetLoc.exits[existingIndex].routeName = reverseExitObj.routeName;
                targetLoc.exits[existingIndex].cost = reverseExitObj.cost;
                if(reverseExitObj.fare)targetLoc.exits[existingIndex].fare=reverseExitObj.fare;
                else delete targetLoc.exits[existingIndex].fare;
                targetLoc.exits[existingIndex].requiredItem = reverseExitObj.requiredItem;
                targetLoc.exits[existingIndex].allowCheckUnlock = reverseExitObj.allowCheckUnlock;
                if (typeof reverseExitObj.physicalDoor === 'boolean')
                    targetLoc.exits[existingIndex].physicalDoor = reverseExitObj.physicalDoor;
                if (reverseExitObj.doorId) targetLoc.exits[existingIndex].doorId = reverseExitObj.doorId;
                if (reverseExitObj.doorInitialState) targetLoc.exits[existingIndex].doorInitialState = reverseExitObj.doorInitialState;
                if (reverseExitObj.lockState) targetLoc.exits[existingIndex].lockState = reverseExitObj.lockState;
                if (reverseExitObj.lockable !== undefined) {
                    targetLoc.exits[existingIndex].lockable = reverseExitObj.lockable;
                    targetLoc.exits[existingIndex].lockKeyItem = reverseExitObj.lockKeyItem;
                    targetLoc.exits[existingIndex].lockAllowCheckUnlock = reverseExitObj.lockAllowCheckUnlock;
                }
            }
        }
    }
    (0, ports.ensureWorldDoorIds)(ports.state.editingWorld);
}
return {
    ensureWorldDirectoryState,
    getWorldStudioListPage,
    appendWorldStudioListToolbar,
    renameWorldLocationId,
    migrateWorldSessionLocationReferences,
    removeWorldLocationRecord,
    removeWorldGroupRecord,
    mergeWorldGroupRecords,
    worldRegionTravelLinks,
    upsertWorldTravelConnection,
    renderWorldRegionLocationTreeHTML,
    createWorldBgmPanel,
    renderWorldRegionInspector,
    renderWorldLocationDirectory,
    renderWorldLocations,
    createWorldLocationRecord,
    addWorldLocation,
    addWorldRegion,
    isExitFormat,
    validateLocationRef,
    checkExitTarget,
    updateExitAutocomplete,
    getOppositeDirection,
    syncExitConnection
};
}
const api = Object.freeze({ create });
root.HordeWorldEditorLocationsUi = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
