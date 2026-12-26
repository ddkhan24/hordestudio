/* Living Worlds: calibration-ui. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function wireCalibrationControls(world, calibration, container) {
    if (!container) return;

    // The structured-model choice is a tooling preference, not world content,
    // so it saves immediately rather than waiting on Save World.
    const picker = container.querySelector('#structured-model-picker');
    const custom = container.querySelector('#structured-model-custom');
    if (picker && custom) {
        const commit = async (value) => {
            ports.state.globalSettings.structuredModel = String(value || '').trim().slice(0, 200);
            try { await (0, ports.saveState)(); } catch (error) { console.error('Could not save model choice', error); }
            (0, ports.showToast)(ports.state.globalSettings.structuredModel
                ? `Audits will use ${ports.state.globalSettings.structuredModel}`
                : "Audits will use this world's own model", 'info');
        };
        picker.onchange = () => { custom.value = picker.value; commit(picker.value); };
        custom.onchange = () => {
            const value = custom.value.trim();
            picker.value = [...picker.options].some(option => option.value === value) ? value : '';
            commit(value);
        };

        // Populated from the live catalog rather than a list written by hand,
        // which is how a retired model id ended up being offered as a
        // suggestion and failed with "No endpoints found".
        const status = container.querySelector('#structured-model-status');
        const refresh = container.querySelector('#structured-model-refresh');
        const fallbackLabel = world.model || ports.state.globalSettings.defaultModel || 'unset';
        const populate = async (force) => {
            if (force) { ports.openRouterModels = []; ports.modelCatalogSource = null; }
            if (status) status.textContent = 'Checking which models can do this…';
            let ranked = [];
            try {
                ranked = (0, ports.rankStructuredModels)(await (0, ports.getOpenRouterModels)());
            } catch (error) {
                console.error('Could not read the model catalog', error);
            }
            const chosen = String(ports.state.globalSettings.structuredModel || '').trim();
            picker.innerHTML =
                `<option value="">Use this world's model (${(0, ports.escapeHTML)(fallbackLabel)})</option>`
                + ranked.map(model =>
                    `<option value="${(0, ports.escapeHTML)(model.id)}" ${chosen === model.id ? 'selected' : ''}>${(0, ports.escapeHTML)(model.id)} — ${(0, ports.escapeHTML)(model.note)}</option>`).join('')
                // A model the author typed, or picked before the catalog moved,
                // stays selectable rather than silently resetting to blank.
                + (chosen && !ranked.some(model => model.id === chosen)
                    ? `<option value="${(0, ports.escapeHTML)(chosen)}" selected>${(0, ports.escapeHTML)(chosen)} (typed)</option>` : '');
            if (!status) return;
            status.textContent = ranked.length
                ? `${ranked.length} capable models offered — live from ${(0, ports.isLocalProvider)() ? 'your local server' : (0, ports.cloudProviderName)()}, ranked by output capacity, recency and then price.`
                : `Could not reach the ${(0, ports.isLocalProvider)() ? 'local' : (0, ports.cloudProviderName)()} catalog. Type a model id above, or press Refresh once you are online.`;
        };
        if (refresh) refresh.onclick = () => populate(true);
        populate(false);
    }
    // The Studio edits a draft copy of the world; every other repair in this
    // panel writes to that draft and leaves persistence to Save World. Doing
    // anything else here would either be lost or would bypass the author's
    // chance to undo by simply not saving.
    const persist = (appliedCount, label) => {
        if (!appliedCount) {
            (0, ports.showToast)('Nothing changed — that repair was already in place.', 'info');
            return;
        }
        (0, ports.showToast)(`${label} — remember to Save World.`, 'success');
        renderWorldAudit();          // recompute: applied findings should vanish
        (0, ports.renderWorldStudio)();         // exits and settings may have changed
    };

    const applyAll = container.querySelector('#calibrate-apply-all-btn');
    if (applyAll) {
        applyAll.onclick = () => {
            const applied = calibration.reduce((count, finding) =>
                count + ((0, ports.applyCalibrationFinding)(world, finding) ? 1 : 0), 0);
            persist(applied, `Calibrated: ${applied} repair${applied === 1 ? '' : 's'} applied.`);
        };
    }

    container.querySelectorAll('.calibrate-one-btn').forEach(button => {
        button.onclick = () => {
            const finding = calibration[Number(button.dataset.index)];
            if (!finding) return;
            persist((0, ports.applyCalibrationFinding)(world, finding) ? 1 : 0, `Applied: ${finding.title}`);
        };
    });

    const passResults = container.querySelector('#calibrate-pass-results');
    if (!passResults) return;

    // Restore the proposals from the last run, so re-rendering the panel (which
    // happens on every apply) never costs the author another call.
    if (ports.calibrationPassState && ports.calibrationPassState.worldId === world.id) {
        renderCalibrationPassFindings(world, passResults);
    }

    container.querySelectorAll('.calibrate-pass-run').forEach(passButton => {
        const pass = passButton.dataset.pass;
        passButton.onclick = async () => {
            if (!(0, ports.hasApiCredentials)()) return (0, ports.showToast)('API Key missing (Settings).', 'error');
            container.querySelectorAll('.calibrate-pass-run').forEach(other => { other.disabled = true; });
            passButton.textContent = '⏳ Working...';
            passResults.innerHTML = `<div style="color:var(--text-3); font-size:0.85rem;">Reading the world for the ${(0, ports.escapeHTML)(ports.CALIBRATION_PASSES[pass]?.label || pass)} pass...</div>`;
            try {
                // A big world takes several calls, so say which one is running
                // rather than leaving the author watching a frozen spinner.
                const result = await (0, ports.runCalibrationPass)(world, pass, (done, total) => {
                    passResults.innerHTML = `<div style="color:var(--text-3); font-size:0.85rem;">Reading the world for the ${(0, ports.escapeHTML)(ports.CALIBRATION_PASSES[pass]?.label || pass)} pass — batch ${done + 1} of ${total}...</div>`;
                });
                ports.calibrationPassState = {
                    worldId: world.id, pass, findings: result.findings,
                    applied: new Set(), dismissed: new Set(), note: result.note
                };
                renderCalibrationPassFindings(world, passResults);
            } catch (error) {
                console.error('Calibration pass failed', error);
                ports.calibrationPassState = null;
                passResults.innerHTML = `<div style="color:var(--red); font-size:0.85rem;">${(0, ports.escapeHTML)(error.message || 'The pass failed.')} Nothing was changed — you can run it again.</div>`;
            } finally {
                container.querySelectorAll('.calibrate-pass-run').forEach(other => { other.disabled = false; });
                passButton.textContent = 'Run';
            }
        };
    });
}

function renderCalibrationPassFindings(world, host) {
    const state = ports.calibrationPassState;
    if (!host || !state || state.worldId !== world.id) return;
    const findings = Array.isArray(state.findings) ? state.findings : [];
    const applied = state.applied instanceof Set ? state.applied : (state.applied = new Set());
    const dismissed = state.dismissed instanceof Set ? state.dismissed : (state.dismissed = new Set());
    if (!findings.length) {
        host.innerHTML = `<div style="color:var(--text-3); font-size:0.85rem;">Nothing to add — this world already says everything the ${(0, ports.escapeHTML)(String(ports.CALIBRATION_PASSES[state.pass]?.label || state.pass).toLowerCase())} pass looks for.</div>`;
        return;
    }
    const sevStyle = { critical: 'var(--red)', warning: 'var(--warning, #F4A261)', suggestion: 'var(--text-3)' };
    const remainingIndexes = findings.map((_, index) => index)
        .filter(index => !applied.has(index) && !dismissed.has(index));
    const remaining = remainingIndexes.length;
    host.innerHTML = `
        <div class="calibration-proposal-head">
            <strong>${(0, ports.escapeHTML)(ports.CALIBRATION_PASSES[state.pass]?.label || '')} — ${remaining} open · ${applied.size} applied · ${dismissed.size} dismissed${state.note ? ` · ${(0, ports.escapeHTML)(state.note)}` : ''}</strong>
            <div class="calibration-proposal-actions">
                ${remaining ? `<button id="calibrate-pass-apply-all" class="btn btn-primary">Apply remaining</button>
                    <button id="calibrate-pass-dismiss-all" class="btn btn-ghost">Dismiss remaining</button>` : ''}
                <button id="calibrate-pass-clear" class="btn btn-ghost">Clear proposals</button>
            </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
            ${remainingIndexes.length ? remainingIndexes.map(index => {
                const finding = findings[index];
                return `<div class="calibration-proposal" style="border-left-color:${sevStyle[finding.severity] || 'var(--text-3)'};">
                    <div style="flex:1;">
                        <div style="font-weight:bold;">${(0, ports.escapeHTML)(finding.title)}</div>
                        <div style="color:var(--text-3); margin-top:2px;">${(0, ports.escapeHTML)(finding.detail)}</div>
                    </div>
                    <div class="calibration-proposal-actions">
                        <button class="btn btn-ghost calibrate-pass-dismiss" data-index="${index}">Dismiss</button>
                        <button class="btn btn-primary calibrate-pass-one" data-index="${index}">Apply</button>
                    </div>
                </div>`;
            }).join('') : '<div class="form-hint">No open proposals. Clear this result or run another pass.</div>'}
        </div>`;

    // Re-render the panel so Tier 0 reflects the change, then put these
    // proposals straight back — they are paid for and must not vanish.
    const afterApply = (count) => {
        (0, ports.showToast)(count
            ? `Applied ${count} change${count === 1 ? '' : 's'} — remember to Save World.`
            : 'That proposal was already represented, so it was closed without changing the world.', count ? 'success' : 'info');
        renderWorldAudit();
        (0, ports.renderWorldStudio)();
    };

    const applyAll = host.querySelector('#calibrate-pass-apply-all');
    if (applyAll) {
        applyAll.onclick = () => {
            let count = 0;
            remainingIndexes.forEach(index => {
                const finding = findings[index];
                if ((0, ports.applyCalibrationFinding)(world, finding)) count++;
                applied.add(index);   // mark either way: it is no longer outstanding
            });
            afterApply(count);
        };
    }
    host.querySelectorAll('.calibrate-pass-one').forEach(button => {
        button.onclick = () => {
            const index = Number(button.dataset.index);
            const changed = (0, ports.applyCalibrationFinding)(world, findings[index]) ? 1 : 0;
            applied.add(index);
            afterApply(changed);
        };
    });
    host.querySelectorAll('.calibrate-pass-dismiss').forEach(button => {
        button.onclick = () => {
            dismissed.add(Number(button.dataset.index));
            renderCalibrationPassFindings(world, host);
        };
    });
    const dismissAll = host.querySelector('#calibrate-pass-dismiss-all');
    if (dismissAll) dismissAll.onclick = () => {
        remainingIndexes.forEach(index => dismissed.add(index));
        renderCalibrationPassFindings(world, host);
        (0, ports.showToast)(`Dismissed ${remainingIndexes.length} proposal${remainingIndexes.length === 1 ? '' : 's'}.`, 'info');
    };
    const clear = host.querySelector('#calibrate-pass-clear');
    if (clear) clear.onclick = () => {
        ports.calibrationPassState = null;
        host.innerHTML = '<div class="form-hint">Proposals cleared. Run a pass whenever you want a fresh set.</div>';
    };
}

function renderWorldAutonomyHealthResult(world, host) {
    const report = (0, ports.simulateWorldAutonomyHealth)(world, 7);
    host.innerHTML = `<div class="world-health-card" style="margin-top:12px;">
        <div class="world-health-score"><strong>${report.score}</strong><span>/100</span></div>
        <div><h3>7-day autonomy forecast</h3>
        <p>${report.stats.npcs} people · ${report.stats.locations} places · ${report.stats.scheduleTransitions} schedule transitions · ${report.stats.providerCalls} model calls</p>
        ${report.findings.length ? `<div class="world-health-gaps">${report.findings.map(item =>
            `<span><b>${item.severity === 'critical' ? '!' : '•'}</b> ${(0, ports.escapeHTML)(item.text)}</span>`).join('')}</div>`
            : '<p class="world-health-complete">No spam loops, impossible travel, duplicate events or major directory gaps were detected.</p>'}
        <p class="form-hint">This is a deterministic dry run. It never edits the world, spends credits or calls a model.</p></div>
    </div>`;
}

function renderWorldAudit() {
    const world = ports.state.editingWorld;
    const container = document.getElementById('audit-results-container');
    if (!world || !container) return;

    const report = (0, ports.validateWorldReferences)(world);
    const lint = (0, ports.buildWorldLintReport)(world);
    const directoryHealth = (0, ports.worldDirectoryHealth)(world);

    const sevStyle = { critical: 'var(--red)', warning: 'var(--warning, #F4A261)', suggestion: 'var(--text-3)' };
    const lintHtml = lint.length ? `
        <div style="margin:20px 0 10px;"><h3>Structural Lint (${lint.length})</h3></div>
        <div style="display:flex; flex-direction:column; gap:8px;">
            ${lint.map(f => `
                <div style="background:var(--surface2); padding:10px 12px; border-radius:8px; border-left:4px solid ${sevStyle[f.sev]}; font-size:0.82rem;">
                    <span class="mini-tag" style="margin-right:8px;">${(0, ports.escapeHTML)(f.area)}</span>${(0, ports.escapeHTML)(f.msg)}
                </div>`).join('')}
        </div>` : '';

    // One model for every structured pass. Narration and JSON want opposite
    // models, and picking the wrong one here is what made calibration, the
    // chronicle classifier and the world turn all fail the same way.
    const activeStructured = String(ports.state.globalSettings.structuredModel || '').trim();
    const structuredSection = `
        <div style="background:var(--surface2); padding:12px 14px; border-radius:10px; margin-bottom:18px; border:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                <label class="form-label" style="margin:0;">🧮 Model for audits &amp; calibration</label>
                <button id="structured-model-refresh" class="btn btn-ghost" style="font-size:0.68rem; padding:3px 9px; white-space:nowrap;">↻ Refresh list</button>
            </div>
            <p class="form-hint" style="margin:4px 0 8px;">Used by the Deep Audit, every calibration pass, the chronicle classifier and the World Agent — but never for narration. The list is pulled live from your selected provider and shows only models that report being able to return JSON and are not reasoning models — those spend their whole budget thinking and return nothing usable. Cheapest first. Leave blank to use this world's own model.</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <select id="structured-model-picker" class="form-select" style="flex:1; min-width:200px;">
                    <option value="">Loading provider models…</option>
                </select>
                <input type="text" id="structured-model-custom" class="form-input" style="flex:1; min-width:200px;"
                       placeholder="…or type any OpenRouter model id" value="${(0, ports.escapeHTML)(activeStructured)}">
            </div>
            <div class="form-hint" id="structured-model-status" style="margin-top:6px;">Checking which models can do this…</div>
            <div class="world-lore-model-check-card">
                <div><strong>World Lore model</strong><p class="form-hint">Check the model selected under World Lore with the active provider. Sends one small test request and does not include world data; provider charges may apply.</p></div>
                <button type="button" id="test-world-lore-model-btn" class="btn btn-ghost">Test selected model</button>
                <p id="test-world-lore-model-status" class="form-hint world-lore-model-check" role="status"></p>
            </div>
        </div>`;

    // Calibration: everything the engine can repair on its own, with no API
    // call. Shown before the AI audit because it costs nothing and fixes the
    // faults that stop a world working at all.
    const calibration = (0, ports.calibrateStructuralFindings)(world, (0, ports.getAllPresets)().find(p => p.id === world.activePresetId));
    const directlyFixableTypes = new Set(['set_start_location', 'raise_context_size', 'add_reciprocal_exit', 'set_map_type', 'set_containment', 'set_floor', 'connect_location', 'remove_missing_awareness_ref', 'set_exit_lock_state', 'set_place_awareness']);
    const fixable = calibration.filter(f => directlyFixableTypes.has(f.type));
    const directoryHealthHtml = `${(0, ports.renderWorldMigrationSection)(world)}<div class="world-health-card">
        <div class="world-health-score"><strong>${directoryHealth.score}</strong><span>/100</span></div>
        <div><h3>Directory readiness · completeness</h3><p>${directoryHealth.counts.locations} locations · ${directoryHealth.counts.people} people · ${directoryHealth.counts.items} items · ${directoryHealth.counts.groups} groups</p>
        <p class="form-hint">This score measures filled directory fields. Structural and reference warnings appear separately below.</p>
        ${directoryHealth.issues.length ? `<div class="world-health-gaps">${directoryHealth.issues.map(issue => `<span><b>${issue.count}</b> ${(0, ports.escapeHTML)(issue.area)} · ${(0, ports.escapeHTML)(issue.detail)}</span>`).join('')}</div>` : '<p class="world-health-complete">Every new-format directory field is represented; review the checks below for structural issues.</p>'}</div>
    </div>`;
    const calibrationSection = `
        <div style="margin-top:24px; padding-top:16px; border-top:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                <div>
                    <h3 style="margin:0;">🎛️ Calibrate World</h3>
                    <p class="form-hint" style="margin:4px 0 0;">No API call. Repairs deterministic engine facts and reports new-directory gaps across locations, people, groups and items. Nothing changes until you apply it.</p>
                </div>
                ${fixable.length ? `<button id="calibrate-apply-all-btn" class="btn btn-primary" style="white-space:nowrap;">Apply ${fixable.length} fix${fixable.length === 1 ? '' : 'es'}</button>` : ''}
            </div>
            ${calibration.length ? `
                <details class="world-audit-findings" ${calibration.length <= 8 ? 'open' : ''}>
                    <summary>Review ${calibration.length} deterministic finding${calibration.length === 1 ? '' : 's'}</summary>
                <div style="display:flex; flex-direction:column; gap:8px; margin-top:12px; max-height:min(52vh,620px); overflow:auto; padding-right:4px;">
                    ${calibration.map((f, index) => `
                        <div style="background:var(--surface2); padding:10px 12px; border-radius:8px; border-left:4px solid ${sevStyle[f.severity] || 'var(--text-3)'}; font-size:0.82rem; display:flex; gap:10px; align-items:flex-start;">
                            <div style="flex:1;">
                                <div style="font-weight:bold;">${(0, ports.escapeHTML)(f.title)}</div>
                                <div style="color:var(--text-3); margin-top:2px;">${(0, ports.escapeHTML)(f.detail)}</div>
                            </div>
                            ${directlyFixableTypes.has(f.type)
                                ? `<button class="btn btn-ghost calibrate-one-btn" data-index="${index}" style="font-size:0.7rem; padding:4px 8px; white-space:nowrap;">Apply</button>`
                                : `<span class="mini-tag" style="white-space:nowrap;">needs your call</span>`}
                        </div>`).join('')}
                </div></details>`
            : `<div style="margin-top:12px; color:var(--text-3); font-size:0.85rem;">Nothing to repair — this world's structure is already sound.</div>`}

            <div style="margin-top:18px; padding-top:14px; border-top:1px dashed var(--border);">
                ${Object.entries(ports.CALIBRATION_PASSES).map(([key, pass]) => `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
                        <div>
                            <strong style="font-size:0.9rem;">✨ ${(0, ports.escapeHTML)(pass.label)} pass <span class="mini-tag">batched</span></strong>
                            <p class="form-hint" style="margin:4px 0 0;">${(0, ports.escapeHTML)(pass.blurb)} Fills only what this world has not already said, and proposes everything for review first.</p>
                        </div>
                        <button class="btn btn-ghost calibrate-pass-run" data-pass="${(0, ports.escapeHTML)(key)}" style="white-space:nowrap;">Run</button>
                    </div>`).join('')}
                <div id="calibrate-pass-results" style="margin-top:12px;"></div>
            </div>
        </div>`;

    const autonomySection = `
        <div style="margin-top:24px; padding-top:16px; border-top:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                <div><h3 style="margin:0;">🫀 Autonomy Health</h3>
                <p class="form-hint" style="margin:4px 0 0;">Fast-forward seven days without changing canon. Checks schedule travel, repetition, identity gaps, event collisions and directory integrity.</p></div>
                <button id="run-autonomy-health-btn" class="btn btn-ghost" style="white-space:nowrap;">Simulate 7 days</button>
            </div>
            <div id="autonomy-health-results"></div>
        </div>`;

    const aiSection = `
        <div style="margin-top:24px; padding-top:16px; border-top:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                <div>
                    <h3 style="margin:0;">🤖 AI Deep Audit</h3>
                    <p class="form-hint" style="margin:4px 0 0;">A QA agent reads the complete world directory for semantic problems the lint can't see: geography, containment, travel, people, starting lives, lore and contradictions. Large worlds are safely audited in indexed batches. Each finding is proposed for review—nothing changes without your click.</p>
                </div>
                <button id="run-ai-audit-btn" class="btn btn-primary" style="white-space:nowrap;">✨ Run</button>
            </div>
            <div id="ai-audit-results" style="margin-top:14px;"></div>
        </div>`;

    if (report.broken.length === 0 && lint.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:20px;">
                <div style="font-size:3rem; margin-bottom:15px;">✅</div>
                <h3>Structure is Healthy</h3>
                <p style="color:var(--text-3);">All references linked, every room reachable, every secret complete.</p>
            </div>${directoryHealthHtml}${structuredSection}${calibrationSection}${autonomySection}${aiSection}`;
        const btn = document.getElementById('run-ai-audit-btn');
        if (btn) btn.onclick = runAIWorldAudit;
        (0, ports.wireWorldMigrationControls)(world);
        wireCalibrationControls(world, calibration, container);
        (0, ports.wireWorldLoreModelCheck)(container);
        document.getElementById('run-autonomy-health-btn')?.addEventListener('click', () =>
            renderWorldAutonomyHealthResult(world, document.getElementById('autonomy-health-results')));
        return;
    }

    container.innerHTML = `
        ${directoryHealthHtml}
        ${structuredSection}
        ${report.broken.length > 0 ? `
        <div style="margin-bottom:20px;">
            <h3 style="color:var(--red);">Broken References Found (${report.broken.length})</h3>
            <p class="form-hint">These are items that point to locations that don't exist (possibly due to typos or deletions).</p>
        </div>` : ''}
        <div style="display:flex; flex-direction:column; gap:12px;">
            ${report.broken.map(item => {
                const suggestion = report.suggestions[item.ref];
                return `
                    <div style="background:var(--surface2); padding:12px; border-radius:8px; border-left:4px solid var(--red);">
                        <div style="font-size:0.75rem; color:var(--text-3); text-transform:uppercase; font-weight:bold;">${(0, ports.escapeHTML)(item.source)}</div>
                        <div style="margin:8px 0; font-family:monospace; background:rgba(255,0,0,0.1); padding:4px 8px; border-radius:4px;">
                            Invalid Reference: "${(0, ports.escapeHTML)(item.ref)}"
                        </div>
                        ${suggestion ? `
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px;">
                                <div style="font-size:0.8rem;">Suggest fixing to: <span style="color:var(--accent); font-weight:bold;">${(0, ports.escapeHTML)(suggestion)}</span></div>
                                <button class="btn btn-ghost fix-ref-btn" data-old="${(0, ports.escapeHTML)(item.ref)}" data-new="${(0, ports.escapeHTML)(suggestion)}" style="font-size:0.7rem; padding:4px 8px;">Apply Fix</button>
                            </div>
                        ` : '<div style="font-size:0.8rem; color:var(--text-3);">No matching location found. Please fix manually.</div>'}
                    </div>
                `;
            }).join('')}
        </div>
        ${lintHtml}
        ${calibrationSection}
        ${autonomySection}
        ${aiSection}
    `;

    const aiBtn = document.getElementById('run-ai-audit-btn');
    if (aiBtn) aiBtn.onclick = runAIWorldAudit;
    (0, ports.wireWorldMigrationControls)(world);
    wireCalibrationControls(world, calibration, container);
    (0, ports.wireWorldLoreModelCheck)(container);
    document.getElementById('run-autonomy-health-btn')?.addEventListener('click', () =>
        renderWorldAutonomyHealthResult(world, document.getElementById('autonomy-health-results')));

    container.querySelectorAll('.fix-ref-btn').forEach(btn => {
        btn.onclick = () => {
            const oldRef = btn.dataset.old;
            const newRef = btn.dataset.new;
            
            // Apply fix globally
            world.entities.forEach(ent => {
                if (ent.startLocation === oldRef) ent.startLocation = newRef;
                if (ent.homeLocation === oldRef) ent.homeLocation = newRef;
                (ent.schedule || []).forEach(s => {
                    if (s.locationId === oldRef) s.locationId = newRef;
                });
            });
            world.locations.forEach(loc => {
                loc.exits = (loc.exits || []).map(ex => {
                    if (typeof ex === 'string') {
                        return ex.replace(new RegExp(oldRef, 'gi'), newRef);
                    } else if (ex.text) {
                        ex.text = ex.text.replace(new RegExp(oldRef, 'gi'), newRef);
                    }
                    return ex;
                });
            });

            (0, ports.showToast)('Reference repaired!', 'success');
            renderWorldAudit();
            (0, ports.renderWorldStudio)(); // Refresh studio to show valid states
        };
    });
}

function serializeWorldForAudit(world) {
    const clip = (s, n = 2400) => (s || '').slice(0, n);
    return JSON.stringify({
        name: world.name,
        description: clip(world.description, 6000),
        dmPrompt: clip(world.dmPrompt, 12000),
        authorNote: clip(world.authorNote, 6000),
        intro: clip(world.intro, 6000),
        startLocationId: world.startLocationId,
        regions: (world.regions || []).map(region => ({
            id: region.id, name: region.name, description: clip(region.description), tags: region.tags || [],
            parentRegionId: region.parentRegionId, placeType: region.placeType, access: region.access, knowledge: region.knowledge, about: region.about
        })),
        locations: (world.locations || []).map(l => ({
            id: l.id, name: l.name, regionId: l.regionId, region: l.region,
            mapType: l.mapType, parentLocationId: l.parentLocationId, floor: l.mapFloor, tags: l.tags || [],
            placeType: l.placeType, access: l.access, knowledge: l.knowledge, hiddenKnowledge: l.hiddenKnowledge, about: l.about,
            description: clip(l.description), hiddenDescription: clip(l.hiddenDescription),
            exits: (l.exits || []).map(ex => typeof ex === 'string' ? { text: ex } : ({
                text: ex.text, targetLocationId: ex.targetLocationId,
                transport: ex.mode, minutes: ex.travelTime, route: ex.routeName,
                cost: ex.cost, oneWay: ex.isOneWay === true
            })),
            secrets: (l.secrets || []).map(s => ({ id: s.id, label: s.label, hint: clip(s.hint, 200), truth: clip(s.truth, 200), knowledge: s.knowledge, about: s.about }))
        })),
        entities: (world.entities || []).map(e => ({
            id: e.id, name: e.name, type: e.type, simulationDepth: e.simulationDepth,
            description: clip(e.description), persona: clip(e.persona, 6000), tags: e.tags || [],
            homeLocation: e.homeLocation, startLocation: e.startLocation,
            factionId: e.factionId, factionIds: e.factionIds, knowledge: e.knowledge, about: e.about,
            groupIds: e.groupIds || [], goal: clip(e.goal), schedule: e.schedule || [],
            secrets: (e.secrets || []).map(s => ({ id: s.id, label: s.label, hint: clip(s.hint, 200), truth: clip(s.truth, 200), knowledge: s.knowledge, about: s.about }))
        })),
        groups: (world.groups || []).map(group => ({
            id: group.id, name: group.name, type: group.type, homeLocationId: group.homeLocationId,
            description: clip(group.description), tags: group.tags || []
        })),
        factions: world.factions || [],
        relationships: world.relationships || [],
        startingLives: world.startingLives || [],
        lorebook: (world.lorebook || []).map(l => ({ id: l.id, keyword: l.keyword, text: clip(l.text, 6000), knowledge: l.knowledge, about: l.about })),
        rules: world.rules || world.gameRules || {},
        hudConfig: world.hudConfig || {}
    });
}

function buildWorldAuditPayloads(world) {
    const full = serializeWorldForAudit(world);
    const contextTokens = Math.max(8192, Number(world?.contextSize) || 32768);
    const safeChars = Math.max(18000, (contextTokens - 6500) * 3);
    if (full.length <= safeChars) return [full];
    const index = JSON.stringify({
        world: world.name,
        regions: (world.regions || []).map(item => ({ id: item.id, name: item.name })),
        locations: (world.locations || []).map(item => ({ id: item.id, name: item.name, regionId: item.regionId, parentLocationId: item.parentLocationId, mapType: item.mapType })),
        entities: (world.entities || []).map(item => ({ id: item.id, name: item.name, type: item.type, homeLocation: item.homeLocation, startLocation: item.startLocation, groupIds: item.groupIds || [] })),
        groups: (world.groups || []).map(item => ({ id: item.id, name: item.name, homeLocationId: item.homeLocationId }))
    });
    const locations = world.locations || [];
    const entities = world.entities || [];
    const lorebook = world.lorebook || [];
    const size = 35;
    const count = Math.max(Math.ceil(locations.length / size), Math.ceil(entities.length / size), Math.ceil(lorebook.length / size), 1);
    return Array.from({ length: count }, (_, batch) => {
        const slice = {
            ...world,
            locations: locations.slice(batch * size, (batch + 1) * size),
            entities: entities.slice(batch * size, (batch + 1) * size),
            lorebook: lorebook.slice(batch * size, (batch + 1) * size)
        };
        return `CANONICAL WHOLE-WORLD INDEX (use this to validate links across batches):\n${index}\n\nDETAILED BATCH ${batch + 1}/${count}:\n${serializeWorldForAudit(slice)}`;
    });
}

function parseAuditFindings(raw) {
    if (!raw || !raw.trim()) throw new Error('empty response');
    const attempts = [];
    attempts.push(raw);
    const anchor = raw.indexOf('{"findings"');
    if (anchor !== -1) attempts.push(raw.slice(anchor));
    const fence = raw.match(/```(?:json)?([\s\S]*?)```/i);
    if (fence) attempts.push(fence[1]);
    for (const candidate of attempts) {
        try {
            const p = (0, ports.extractJSON)(candidate);
            if (Array.isArray(p)) return p;
            if (p && Array.isArray(p.findings)) return p.findings;
        } catch (e) { /* try next strategy */ }
        // Bare top-level array (extractJSON only hunts for {...})
        try {
            const a = candidate.indexOf('['), b = candidate.lastIndexOf(']');
            if (a !== -1 && b > a) {
                const p = JSON.parse(candidate.slice(a, b + 1));
                if (Array.isArray(p)) return p;
            }
        } catch (e) { /* try next strategy */ }
    }
    throw new Error('The model did not return parseable JSON.');
}

async function runAIWorldAudit() {
    const world = ports.state.editingWorld;
    const btn = document.getElementById('run-ai-audit-btn');
    const results = document.getElementById('ai-audit-results');
    if (!world || !results) return;
    if (!(0, ports.hasApiCredentials)()) return (0, ports.showToast)('API Key missing (Settings).', 'error');

    btn.disabled = true;
    btn.textContent = '⏳ Auditing...';
    results.innerHTML = '<div style="text-align:center; padding:16px; color:var(--text-3);">The QA agent is reading your world...</div>';

    // Reasoning models (DeepSeek Pro etc.) sometimes burn the budget on hidden
    // thinking or wrap JSON in prose. Attempt, then one strict retry.
    const callAudit = async (payload, extraNudge) => {
        const messages = [
                    { role: 'system', content: `You are a meticulous whole-world QA agent for a persistent roleplay simulation. Read every supplied directory—not just prose—and audit INTERNAL problems only:
- Misplaced info: content in the wrong field (exit lists inside descriptions, personality text in physical descriptions, DM-only secrets leaked into player-visible description)
- Geography and containment: regions must be broad geographic areas; buildings are locations in regions; rooms/floors are child locations whose parentLocationId points to their containing building. Flag buildings incorrectly modeled as regions, orphan rooms, cycles, impossible containment and region/parent disagreements
- Travel: every route must connect real locations, use a positive plausible duration and preserve its author-defined transport (horse, dragon, train, portal, etc.). Never assume a modern setting
- People and society: homes, schedules, groups, factions, relationships and starting lives must resolve to canonical IDs and agree with one another
- Rules and starts: starting lives, starting location, capabilities, HUD/rules and intro must describe compatible initial facts
- Lorebook: keywords that don't match their entry text; entries contradicting locations/NPCs/other lore
- Secrets: hints that spoil their own truth; truths contradicting established world facts
- Contradictions between any two elements (geography, names, timeline, tone vs dmPrompt)
- Descriptions that contradict the location's actual exits
- Leftover placeholder text ("TODO", "xxx", lorem)
Do NOT invent new content beyond minimal corrections. Do NOT flag stylistic preferences. If the world is clean, return an empty findings array.
Return ONLY JSON:
{"findings":[{"severity":"critical|warning|suggestion","issue":"<one sentence>","target_type":"region|location|entity|group|lore|world|secret","target_id":"<canonical id, lore keyword, or owner id for secrets>","secret_label":"<secrets only>","field":"<field to change>","new_value":"<full corrected scalar field value — ONLY when a safe fix exists, else omit>","fix_description":"<what the author should do>"}]}` },
                    { role: 'user', content: `Audit this world:\n\n${payload}` }
        ];
        if (extraNudge) messages.push({ role: 'user', content: extraNudge });
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10 * 60 * 1000);
        let response;
        let auditPayload;
        try {
            ({ response, data: auditPayload } = await HordeWorldModelClient.json({
                url: (0, ports.apiBase)() + '/chat/completions',
                init: { method: 'POST', signal: controller.signal,
                    headers: { 'Content-Type': 'application/json', ...(0, ports.authHeaders)() } },
                body: {
                model: (0, ports.structuredModelFor)(world),
                max_tokens: 4000, // reasoning models eat budget before emitting content
                messages
                }
            }));
        } finally { clearTimeout(timeout); }
        if (!response.ok) throw new Error(auditPayload?.error?.message || response.statusText);
        const msg = auditPayload?.choices?.[0]?.message;
        return msg?.content || '';
    };

    try {
        const payloads = buildWorldAuditPayloads(world);
        let findings = [];
        for (let index = 0; index < payloads.length; index += 1) {
            results.innerHTML = `<div style="text-align:center; padding:16px; color:var(--text-3);">Reading world section ${index + 1} of ${payloads.length}…</div>`;
            let batchFindings;
            try {
                batchFindings = parseAuditFindings(await callAudit(payloads[index], null));
            } catch (firstErr) {
                console.warn(`AI Audit section ${index + 1} unparseable — retrying strict:`, firstErr.message);
                results.innerHTML = `<div style="text-align:center; padding:16px; color:var(--text-3);">Section ${index + 1} returned malformed output — repairing it once…</div>`;
                batchFindings = parseAuditFindings(await callAudit(payloads[index],
                    '[SYSTEM: Your previous reply contained no parseable JSON. Respond NOW with ONLY the JSON object — no markdown fences, commentary or reasoning. Begin exactly with {"findings":['));
            }
            findings.push(...batchFindings);
        }
        findings = findings.filter((finding, index, list) => index === list.findIndex(other =>
            `${other.issue}|${other.target_type}|${other.target_id}|${other.field}` === `${finding.issue}|${finding.target_type}|${finding.target_id}|${finding.field}`));

        if (!findings.length) {
            results.innerHTML = '<div style="text-align:center; padding:16px;">✅ <b>The agent found no semantic issues.</b></div>';
            return;
        }

        const sevStyle = { critical: 'var(--red)', warning: 'var(--warning, #F4A261)', suggestion: 'var(--text-3)' };
        results.innerHTML = `<div style="display:flex; flex-direction:column; gap:10px;">${findings.map((f, i) => `
            <div style="background:var(--surface2); padding:12px; border-radius:8px; border-left:4px solid ${sevStyle[f.severity] || sevStyle.suggestion};">
                <div style="font-size:0.7rem; color:var(--text-3); text-transform:uppercase; font-weight:bold; margin-bottom:4px;">
                    ${(0, ports.escapeHTML)(f.severity || 'note')} · ${(0, ports.escapeHTML)(f.target_type || '')} ${(0, ports.escapeHTML)(f.target_id || '')}${f.secret_label ? ` / ${(0, ports.escapeHTML)(f.secret_label)}` : ''}
                </div>
                <div style="font-size:0.85rem; margin-bottom:6px;">${(0, ports.escapeHTML)(f.issue || '')}</div>
                <div style="font-size:0.78rem; color:var(--text-2);">💡 ${(0, ports.escapeHTML)(f.fix_description || 'No suggestion')}</div>
                ${f.new_value && f.field ? `
                    <div style="margin-top:8px; display:flex; gap:8px; align-items:flex-start;">
                        <div style="flex:1; font-size:0.75rem; font-family:monospace; background:var(--bg); padding:6px 8px; border-radius:6px; max-height:80px; overflow-y:auto;">${(0, ports.escapeHTML)(String(f.new_value).slice(0, 400))}</div>
                        <button class="btn btn-ghost ai-fix-btn" data-idx="${i}" style="font-size:0.72rem; white-space:nowrap;">✅ Apply</button>
                    </div>` : ''}
            </div>`).join('')}</div>`;

        results.querySelectorAll('.ai-fix-btn').forEach(fixBtn => {
            fixBtn.onclick = () => {
                const f = findings[parseInt(fixBtn.dataset.idx)];
                if (applyAIWorldFix(world, f)) {
                    fixBtn.disabled = true;
                    fixBtn.textContent = '✔ Applied';
                    (0, ports.renderWorldStudio)();
                    (0, ports.updateWorldTokenCount)();
                    (0, ports.showToast)('Fix applied — remember to Save World.', 'success');
                } else {
                    (0, ports.showToast)('Could not apply: target or field not found/allowed.', 'error');
                }
            };
        });
    } catch (err) {
        results.innerHTML = `<div style="color:var(--red); font-size:0.85rem;">Audit failed after retry: ${(0, ports.escapeHTML)(err.message)}<br>
            <span style="color:var(--text-3);">Reasoning-heavy models sometimes can't produce structured output — try again, or temporarily set a non-reasoning model on this world for the audit.</span></div>`;
    } finally {
        btn.disabled = false;
        btn.textContent = '✨ Run';
    }
}

function applyAIWorldFix(world, f) {
    if (!f || !f.field || f.new_value === undefined) return false;
    const allowed = ports.AI_AUDIT_FIELD_WHITELIST[f.target_type];
    if (!allowed || !allowed.includes(f.field)) return false;
    const val = String(f.new_value);

    if (f.target_type === 'world') { world[f.field] = val; (0, ports.openWorldStudio)(); return true; }
    if (f.target_type === 'region') {
        const region = (world.regions || []).find(item => item.id === f.target_id);
        if (!region) return false;
        region[f.field] = val;
        if (f.field === 'name') (world.locations || []).forEach(location => {
            if (location.regionId === region.id) location.region = val;
        });
        return true;
    }
    if (f.target_type === 'location') {
        const loc = world.locations.find(l => l.id === f.target_id) || (0, ports.findFuzzyLocation)(f.target_id, world.locations);
        if (!loc) return false;
        if (f.field === 'regionId' && val && !(world.regions || []).some(region => region.id === val)) return false;
        if (f.field === 'parentLocationId') {
            const parent = (0, ports.getLocationRef)(world, val);
            if (val && (!parent || parent.id === loc.id || (parent.regionId && loc.regionId && parent.regionId !== loc.regionId))) return false;
        }
        if (f.field === 'mapType' && !['transit', 'route', 'building', 'outdoor', 'room', 'area'].includes(val)) return false;
        loc[f.field] = val; return true;
    }
    if (f.target_type === 'entity') {
        const id = (0, ports.resolveNpcId)(world, f.target_id);
        const ent = world.entities.find(e => e.id === (id || f.target_id));
        if (!ent) return false;
        if (['homeLocation', 'startLocation'].includes(f.field) && val && !(0, ports.getLocationRef)(world, val)) return false;
        ent[f.field] = val; return true;
    }
    if (f.target_type === 'group') {
        const group = (world.groups || []).find(item => item.id === f.target_id);
        if (!group) return false;
        if (f.field === 'homeLocationId' && val && !(0, ports.getLocationRef)(world, val)) return false;
        group[f.field] = val; return true;
    }
    if (f.target_type === 'lore') {
        const entry = (world.lorebook || []).find(l => (l.keyword || '').toLowerCase() === (f.target_id || '').toLowerCase());
        if (!entry) return false;
        entry[f.field] = val; return true;
    }
    if (f.target_type === 'secret') {
        const owner = world.locations.find(l => l.id === f.target_id)
            || world.entities.find(e => e.id === f.target_id)
            || (0, ports.findFuzzyLocation)(f.target_id, world.locations);
        const secret = owner && (owner.secrets || []).find(s => s.label === f.secret_label);
        if (!secret) return false;
        secret[f.field] = val; return true;
    }
    return false;
}
return {
    wireCalibrationControls,
    renderCalibrationPassFindings,
    renderWorldAutonomyHealthResult,
    renderWorldAudit,
    serializeWorldForAudit,
    buildWorldAuditPayloads,
    parseAuditFindings,
    runAIWorldAudit,
    applyAIWorldFix
};
}
const api = Object.freeze({ create });
root.HordeWorldCalibrationUi = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
