/* Living Worlds: migration-ui. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function downloadLegacyWorldBackup(world) {
    if (!world) return;
    const backup = (0, ports.safeJsonClone)(world);
    backup._format = 'horde-world';
    backup._version = 2;
    backup._migrationBackup = {
        createdAt: new Date().toISOString(),
        schemaVersion: (0, ports.worldSchemaVersion)(world),
        targetSchemaVersion: ports.WORLD_SCHEMA_VERSION
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${String(world.name || 'world').replace(/[^a-z0-9_-]+/gi, '_')}_pre_upgrade.horde_world`;
    anchor.click();
    URL.revokeObjectURL(url);
    (0, ports.showToast)('Pre-upgrade world backup downloaded.', 'success');
}

function worldMigrationPreview(world) {
    if (!world) return null;
    if (ports.worldMigrationPreviewState?.worldId === world.id
        && ports.worldMigrationPreviewState?.sourceVersion === (0, ports.worldSchemaVersion)(world)) {
        return ports.worldMigrationPreviewState.result;
    }
    try {
        const result = (0, ports.upgradeWorldSchemaData)(world, { source: 'world-audit-preview' });
        ports.worldMigrationPreviewState = { worldId: world.id, sourceVersion: (0, ports.worldSchemaVersion)(world), result };
        return result;
    } catch (error) {
        return { error };
    }
}

function renderWorldMigrationSection(world) {
    const version = (0, ports.worldSchemaVersion)(world);
    const current = version >= ports.WORLD_SCHEMA_VERSION;
    const history = Array.isArray(world.migrationHistory) ? world.migrationHistory.at(-1) : null;
    if (current) {
        return `<div class="world-migration-card current">
            <div class="world-migration-icon">✓</div>
            <div><span class="vh-eyebrow">WORLD SCHEMA ${ports.WORLD_SCHEMA_VERSION}</span><h3>Current world format</h3>
            <p>${(0, ports.escapeHTML)(ports.WORLD_SCHEMA_LABEL)}${history?.migratedAt ? ` · upgraded ${(0, ports.escapeHTML)(new Date(history.migratedAt).toLocaleDateString())}` : ''}</p></div>
        </div>`;
    }
    const result = worldMigrationPreview(world);
    if (result?.error) {
        return `<div class="world-migration-card blocked"><div class="world-migration-icon">!</div><div>
            <span class="vh-eyebrow">LEGACY WORLD</span><h3>Upgrade preview could not be built</h3>
            <p>${(0, ports.escapeHTML)(result.error.message || 'This world contains invalid legacy data.')}</p></div></div>`;
    }
    const changed = (result?.changes || []).reduce((sum, item) => sum + Math.max(1, Number(item.count) || 1), 0);
    return `<section class="world-migration-card legacy" aria-labelledby="world-migration-title">
        <div class="world-migration-icon">↥</div>
        <div class="world-migration-content">
            <span class="vh-eyebrow">LEGACY WORLD · SCHEMA ${version || 'UNVERSIONED'}</span>
            <h3 id="world-migration-title">Upgrade to the new world directory</h3>
            <p>A transactional migration creates canonical regions, rooms, travel links, People, Items and Groups. Ambiguous geography is reported, never guessed.</p>
            <div class="world-migration-summary">
                ${(result?.changes || []).length ? result.changes.map(item => `<span><b>${item.count || 1}</b> ${(0, ports.escapeHTML)(item.area)}<small>${(0, ports.escapeHTML)(item.detail)}</small></span>`).join('') : '<span><b>0</b> structural rewrites<small>The schema receipt and validation gate will still be added.</small></span>'}
            </div>
            ${(result?.warnings || []).length ? `<details class="world-migration-warnings"><summary>${result.warnings.length} decision${result.warnings.length === 1 ? '' : 's'} still need your review</summary>${result.warnings.map(item => `<p><b>${(0, ports.escapeHTML)(item.area)}:</b> ${(0, ports.escapeHTML)(item.detail)}</p>`).join('')}</details>` : ''}
            <div class="world-migration-actions">
                <button id="world-migration-backup-btn" class="btn btn-ghost" type="button">Download original</button>
                <button id="world-migration-apply-btn" class="btn btn-primary" type="button">Upgrade &amp; save${changed ? ` · ${changed} changes` : ''}</button>
            </div>
            <p class="form-hint">The new world is validated before it replaces anything. If validation or saving fails, Horde Studio restores the original automatically.</p>
        </div>
    </section>`;
}

function wireWorldMigrationControls(world) {
    const backupButton = document.getElementById('world-migration-backup-btn');
    if (backupButton) backupButton.onclick = () => downloadLegacyWorldBackup(world);
    const applyButton = document.getElementById('world-migration-apply-btn');
    if (!applyButton) return;
    applyButton.onclick = async () => {
        const result = worldMigrationPreview(world);
        if (!result || result.error) return (0, ports.showToast)(result?.error?.message || 'Upgrade preview failed.', 'error');
        if (!confirm(`Upgrade “${world.name || 'this world'}” to schema ${ports.WORLD_SCHEMA_VERSION}? Downloading the original first is recommended.`)) return;
        applyButton.disabled = true;
        applyButton.textContent = 'Upgrading…';
        const worldIndex = ports.state.worlds.findIndex(entry => entry.id === world.id);
        const previousStored = worldIndex >= 0 ? (0, ports.safeJsonClone)(ports.state.worlds[worldIndex]) : null;
        const previousDraft = (0, ports.safeJsonClone)(ports.state.editingWorld);
        const previousInstance = ports.state.worldInstances?.[world.id] ? (0, ports.safeJsonClone)(ports.state.worldInstances[world.id]) : null;
        const previousWorldMediaDirty = ports.worldMediaDirty;
        try {
            const migrated = (0, ports.safeJsonClone)(result.world);
            (0, ports.validateWorldData)(migrated, 'Migrated world');
            ports.state.editingWorld = migrated;
            if (worldIndex >= 0) ports.state.worlds[worldIndex] = (0, ports.safeJsonClone)(migrated);
            else ports.state.worlds.push((0, ports.safeJsonClone)(migrated));
            if (ports.state.worldInstances?.[world.id]) normalizeMigratedWorldInstance(migrated, ports.state.worldInstances[world.id]);
            ports.worldMigrationPreviewState = null;
            ports.worldMediaDirty = true;
            await (0, ports.saveState)({ allWorldInstances: true });
            (0, ports.renderWorldStudio)();
            (0, ports.renderWorldAudit)();
            (0, ports.showToast)(`World upgraded safely to schema ${ports.WORLD_SCHEMA_VERSION}.`, 'success');
        } catch (error) {
            console.error('World migration rolled back:', error);
            ports.state.editingWorld = previousDraft;
            if (worldIndex >= 0 && previousStored) ports.state.worlds[worldIndex] = previousStored;
            else ports.state.worlds = ports.state.worlds.filter(entry => entry.id !== world.id);
            if (previousInstance) ports.state.worldInstances[world.id] = previousInstance;
            else if (ports.state.worldInstances) delete ports.state.worldInstances[world.id];
            ports.worldMediaDirty = previousWorldMediaDirty;
            ports.worldMigrationPreviewState = null;
            // saveState writes several IndexedDB records. If an unexpected
            // storage error happened after one write, persist the restored
            // snapshot as a best-effort compensating transaction so a reload
            // cannot expose a half-applied migration.
            let rollbackError = null;
            try {
                await (0, ports.saveState)({ allWorldInstances: true });
                if (previousStored) await (0, ports.verifyWorldPersisted)(previousStored);
            }
            catch (failure) {
                rollbackError = failure;
                console.error('World migration rollback could not be persisted:', failure);
            }
            (0, ports.renderWorldStudio)();
            (0, ports.renderWorldAudit)();
            (0, ports.showToast)(rollbackError
                ? `Upgrade failed and restoration could not be saved: ${rollbackError.message || rollbackError}. Export your world and reload to inspect stored data.`
                : `Upgrade rolled back: ${error.message || 'validation failed'}`, 'error');
        }
    };
}

function normalizeMigratedWorldInstance(world, instance) {
    if (!isPlainObject(instance)) return instance;
    const canonical = value => (0, ports.getLocationRef)(world, value)?.id || value;
    (Array.isArray(instance.sessions) ? instance.sessions : []).forEach(session => {
        if (!isPlainObject(session)) return;
        session.playerLocation = canonical(session.playerLocation);
        (Array.isArray(session.scheduledEvents) ? session.scheduledEvents : []).forEach(event => {
            if (event?.locationId) event.locationId = canonical(event.locationId);
        });
        Object.values(isPlainObject(session.npcScheduleOverrides) ? session.npcScheduleOverrides : {}).forEach(override => {
            if (override?.locationId) override.locationId = canonical(override.locationId);
        });
        if (isPlainObject(session.locationStates)) {
            const canonicalStates = {};
            Object.entries(session.locationStates).forEach(([key, value]) => {
                canonicalStates[canonical(key)] = value;
            });
            session.locationStates = canonicalStates;
        }
    });
    return instance;
}
return {
    downloadLegacyWorldBackup,
    worldMigrationPreview,
    renderWorldMigrationSection,
    wireWorldMigrationControls,
    normalizeMigratedWorldInstance
};
}
const api = Object.freeze({ create });
root.HordeWorldEditorMigrationUi = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
