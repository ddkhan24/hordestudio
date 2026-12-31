/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
function setupWorldPlayLogic() {
    document.getElementById('world-lore-debug-btn').onclick = (0, __hordeExtractPorts.openWorldLoreDebug);
    for (const id of ['world-turn-debug-search', 'world-turn-debug-filter']) {
        const control = document.getElementById(id);
        control.addEventListener(id === 'world-turn-debug-search' ? 'input' : 'change', () => {
            const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
            const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
            if (world && sess && (0, __hordeExtractPorts.worldStatusTab) === 'debug') (0, __hordeExtractPorts.renderWorldTurnDebug)(world, sess);
        });
    }
    for (const id of ['world-debug-search', 'world-debug-location', 'world-debug-goal-filter']) {
        const control = document.getElementById(id);
        control.addEventListener(id === 'world-debug-search' ? 'input' : 'change', () => {
            const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
            const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
            if (world && sess && (0, __hordeExtractPorts.worldStatusTab) === 'debug') (0, __hordeExtractPorts.renderWorldNpcDebugger)(world, sess);
        });
    }
    document.querySelectorAll('#world-play-view [data-world-status-tab]').forEach(button => {
        button.onclick = () => (0, __hordeExtractPorts.setWorldStatusTab)(button.dataset.worldStatusTab);
    });
    document.getElementById('world-people-search').oninput = () => {
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!world || !sess) return;
        const present = (0, __hordeExtractPorts.sessionNpcs)(world, sess).filter(npc => sess.entityStates?.[npc.id]?.location === sess.playerLocation && (0, __hordeExtractPorts.isNpcActive)(sess.entityStates[npc.id]));
        (0, __hordeExtractPorts.renderWorldPeopleDirectory)(world, sess, present);
    };
    document.getElementById('world-history-newer').onclick = () => {
        __hordeExtractPorts.worldHistoryPage = Math.max(0, (0, __hordeExtractPorts.worldHistoryPage) - 1);
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (world && sess) (0, __hordeExtractPorts.renderWorldHistoryDirectory)(world, sess);
    };
    document.getElementById('world-history-older').onclick = () => {
        __hordeExtractPorts.worldHistoryPage++;
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (world && sess) (0, __hordeExtractPorts.renderWorldHistoryDirectory)(world, sess);
    };
    document.getElementById('world-optimize-snapshots').onclick = async () => {
        if (document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view')) return;
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!world || !sess) return;
        const button = document.getElementById('world-optimize-snapshots');
        const status = document.getElementById('world-optimize-snapshots-status');
        button.disabled = true;
        status.textContent = 'Checking older scenes…';
        try {
            const count = (0, __hordeExtractPorts.compactWorldHistorySnapshots)(world, sess, { keepRecent: 2 });
            if (count) await (0, __hordeExtractPorts.saveWorldsState)();
            status.textContent = count
                ? `Optimized ${count} older scene${count === 1 ? '' : 's'}. Narrative, rewind checkpoints, and alternate takes remain.`
                : 'Already optimized. No eligible older single-take snapshots found.';
            if (count) (0, __hordeExtractPorts.renderWorldHistoryDirectory)(world, sess);
        } catch (error) {
            status.textContent = `Could not save the optimized timeline: ${error?.message || error}`;
        } finally {
            button.disabled = false;
        }
    };
    const snapshotBackupButton = document.getElementById('world-download-snapshot-backup');
    const backupWorldId = (0, __hordeExtractPorts.state).activeWorldId;
    const backupSessionId = (0, __hordeExtractPorts.getCurrentWorldSession)()?.id;
    snapshotBackupButton.hidden = true;
    if (backupWorldId && backupSessionId && (0, __hordeExtractPorts.HordeDB).db) {
        const key = `worldSnapshotBackup:${backupWorldId}:${backupSessionId}`;
        new Promise((resolve, reject) => {
            const request = (0, __hordeExtractPorts.HordeDB).db.transaction('state', 'readonly').objectStore('state').getKey(key);
            request.onsuccess = () => resolve(request.result === key);
            request.onerror = () => reject(request.error);
        }).then(exists => {
            if ((0, __hordeExtractPorts.state).activeWorldId === backupWorldId && (0, __hordeExtractPorts.getCurrentWorldSession)()?.id === backupSessionId)
                snapshotBackupButton.hidden = !exists;
        }).catch(error => console.warn('Could not check World snapshot safety copy:', error));
    }
    snapshotBackupButton.onclick = async event => {
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!world || !sess) return;
        const button = event.currentTarget;
        button.disabled = true;
        try {
            const backup = await (0, __hordeExtractPorts.HordeDB).get(`worldSnapshotBackup:${world.id}:${sess.id}`);
            if (!backup?.session) {
                (0, __hordeExtractPorts.showToast)('This timeline has no pre-optimization safety copy.', 'info');
                return;
            }
            const backupWorld = backup.world || (0, __hordeExtractPorts.worldPersistenceManifest)(world);
            if (!backup.world) {
                backupWorld.entities = (backupWorld.entities || []).filter(entity => entity?.sessionOrigin !== sess.id)
                    .concat(backup.dynamicEntities || []);
                backupWorld.locations = (backupWorld.locations || []).filter(location => location?.sessionOrigin !== sess.id)
                    .concat(backup.dynamicLocations || []);
            }
            const payload = { _format: 'horde-world-campaign', _version: 2,
                exportedAt: new Date().toISOString(), world: backupWorld,
                instance: { activeSessionId: sess.id, sessions: [backup.session] } };
            const blob = await HordeLargeArchive.pack(payload, 'world-campaign');
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `${String(world.name || 'world').replace(/[^a-z0-9_-]+/gi, '_')}_before_snapshot_optimization.horde_campaign`;
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            (0, __hordeExtractPorts.showToast)(`Pre-optimization timeline backup exported (${(0, __hordeExtractPorts.formatByteSize)(blob.size)}).`, 'success');
        } catch (error) {
            (0, __hordeExtractPorts.showToast)(`Could not export the pre-optimization backup: ${error?.message || error}`, 'error');
        } finally {
            button.disabled = false;
        }
    };
    const timelineButton = document.getElementById('world-timeline-btn');
    const timelineActions = document.getElementById('world-timeline-actions');
    const closeTimelineActions = (restoreFocus = false) => {
        timelineActions.classList.remove('is-open');
        document.querySelector('#world-play-view .chat-header')?.classList.remove('has-open-timeline');
        timelineButton.setAttribute('aria-expanded', 'false');
        if (restoreFocus) timelineButton.focus();
    };
    timelineButton.onclick = () => {
        const open = !timelineActions.classList.contains('is-open');
        timelineActions.classList.toggle('is-open', open);
        document.querySelector('#world-play-view .chat-header')?.classList.toggle('has-open-timeline', open);
        timelineButton.setAttribute('aria-expanded', String(open));
    };
    timelineActions.addEventListener('click', event => {
        if (event.target.closest('button')) closeTimelineActions();
    });
    timelineActions.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        closeTimelineActions(true);
    });
    document.addEventListener('click', event => {
        if (!timelineActions.classList.contains('is-open') || timelineActions.contains(event.target)
            || timelineButton.contains(event.target)) return;
        closeTimelineActions();
    });
    document.getElementById('world-exit-btn').onclick = () => (0, __hordeExtractPorts.switchView)('worlds');
    document.getElementById('world-map-btn').onclick = (0, __hordeExtractPorts.renderWorldMap);
    const worldAudioToggle = document.getElementById('world-audio-toggle');
    const syncWorldAudioToggle = () => {
        const muted = (0, __hordeExtractPorts.state).globalSettings.worldAudioMuted === true;
        worldAudioToggle.classList.toggle('is-muted', muted);
        worldAudioToggle.textContent = muted ? '🔇' : '🔊';
        worldAudioToggle.title = muted ? 'Turn world sounds on' : 'Mute world sounds';
        worldAudioToggle.setAttribute('aria-label', muted ? 'Turn world sounds on' : 'Mute world sounds');
        worldAudioToggle.setAttribute('aria-pressed', String(muted));
    };
    worldAudioToggle.onclick = async () => {
        const previous = (0, __hordeExtractPorts.state).globalSettings.worldAudioMuted === true;
        const muted = !previous;
        (0, __hordeExtractPorts.state).globalSettings.worldAudioMuted = muted;
        if (muted) (0, __hordeExtractPorts.stopWorldSpeech)();
        syncWorldAudioToggle();
        try {
            const bgm = await import('../bgm-player.js');
            bgm.setBgmMuted(muted);
            if (!muted) {
                const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
                const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
                if (world && sess) (0, __hordeExtractPorts.playWorldLocationBgm)((0, __hordeExtractPorts.worldForSession)(world, sess), sess);
            }
            await (0, __hordeExtractPorts.persistGlobalSettingsOnly)();
        } catch (error) {
            (0, __hordeExtractPorts.state).globalSettings.worldAudioMuted = previous;
            syncWorldAudioToggle();
            (0, __hordeExtractPorts.showToast)(`World sound setting could not be saved: ${error.message || error}`, 'error');
        }
    };
    syncWorldAudioToggle();
    document.getElementById('world-action-dismiss').onclick = () => {
        globalThis.HordeWorldSceneControls?.stopNarrating?.();
        document.getElementById('world-room-action-feedback').textContent = '';
        document.getElementById('world-user-input').focus();
    };
    const compactWorldTools = window.matchMedia('(max-width: 600px)');
    const narrowInfo = window.matchMedia('(max-width: 900px)');
    const infoPanel = document.getElementById('world-status-panel');
    const infoToggle = document.getElementById('world-hud-toggle');
    const closeInfo = document.getElementById('world-panel-close');
    const infoOpen = () => !infoPanel.classList.contains('is-collapsed');
    const displayInfo = (open, focus = false) => {
        infoPanel.classList.toggle('is-collapsed', !open);
        infoToggle.setAttribute('aria-expanded', String(open));
        infoToggle.textContent = open ? 'Hide info' : 'World info';
        if (focus) (open ? (narrowInfo.matches ? closeInfo : infoPanel.querySelector('[aria-pressed=true]')) : infoToggle)?.focus();
    };
    closeInfo.onclick = () => displayInfo(false, true);
    // matchMedia can report the new width before queuing its change event.
    // Opening an info sheet during that frame must win over the delayed event.
    let lastNarrow = narrowInfo.matches;
    narrowInfo.addEventListener('change', () => {
        if (lastNarrow !== narrowInfo.matches) displayInfo(!narrowInfo.matches);
        lastNarrow = narrowInfo.matches;
    });
    // An open sheet covers the reading column on phones. Keep focus inside it
    // until the player closes it or opens an actual dialog (map, outfit, etc.).
    infoPanel.addEventListener('keydown', event => {
        if (!narrowInfo.matches || !infoOpen() || event.defaultPrevented) return;
        if (event.key === 'Escape' && !event.target.matches('select,input,textarea')) {
            event.preventDefault();
            closeInfo.click();
        } else if (event.key === 'Tab') {
            const items = [...infoPanel.querySelectorAll('button,select,summary,input,textarea,a[href],[tabindex]')]
                .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
            const first = items[0], last = items.at(-1);
            if (event.target === (event.shiftKey ? first : last)) {
                event.preventDefault();
                (event.shiftKey ? last : first)?.focus();
            }
        }
    });
    for (const id of ['world-mobile-adjust','world-time-details']) {
        document.getElementById(id).onclick = () => document.getElementById('w-hud-adjust-time-btn').click();
    }
    document.getElementById('world-nearby-map').onclick = () => __hordeExtractPorts.renderWorldMap();
    document.getElementById('world-loc-map').onclick = () => __hordeExtractPorts.renderWorldMap();
    document.getElementById('world-pending-roll').onclick = () => __hordeExtractPorts.openWorldCheckModal();
    document.querySelectorAll('[data-show-world-tab]').forEach(button => {
        button.onclick = () => {
            if (button.closest('.multiplayer-guest-view')) return;
            __hordeExtractPorts.setWorldStatusTab(button.dataset.showWorldTab);
            displayInfo(true, true);
        };
    });
    const moreActions = document.getElementById('world-more-actions');
    moreActions.addEventListener('click', event => {
        const action = event.target.closest('button');
        if (!action || action.id === 'world-timeline-btn' || !moreActions.classList.contains('is-open')) return;
        moreActions.classList.remove('is-open');
        moreActions.closest('.world-toolbar-secondary').classList.remove('has-open-more');
        const trigger = document.getElementById('world-more-btn');
        trigger.setAttribute('aria-expanded', 'false');
        if (document.activeElement === action) trigger.focus();
    });
    const syncCompactWorldTools = () => {
        const row = document.querySelector('#world-play-view .world-toolbar-secondary');
        const actions = document.getElementById('world-more-actions');
        const map = document.getElementById('world-map-btn');
        const roll = document.getElementById('world-roll-btn');
        const narration = document.getElementById('world-story-actions');
        const next = document.getElementById('world-continue-btn');
        const reroll = document.getElementById('world-reroll-btn');
        const primary = document.querySelector('#world-play-view .world-toolbar-primary');
        const selector = document.getElementById('world-session-select').closest('.session-selector-wrap');
        const audio = document.getElementById('world-audio-toggle');
        const info = document.getElementById('world-hud-toggle');
        const exit = document.getElementById('world-exit-btn');
        closeTimelineActions();
        if (actions.classList.contains('is-open')) document.getElementById('world-more-btn').click();
        if (compactWorldTools.matches) {
            actions.prepend(roll, next, selector, audio);
            row.prepend(info);
            row.insertBefore(reroll, document.getElementById('world-more-btn'));
            row.insertBefore(exit, actions);
        } else {
            primary.prepend(selector);
            row.insertBefore(roll, map);
            row.insertBefore(info, document.getElementById('world-more-btn'));
            row.insertBefore(exit, actions);
            narration.append(next, reroll, audio);
        }
    };
    compactWorldTools.addEventListener('change', syncCompactWorldTools);
    syncCompactWorldTools();
    document.getElementById('world-more-btn').onclick = () => {
        const actions = document.getElementById('world-more-actions');
        const button = document.getElementById('world-more-btn');
        const open = !actions.classList.contains('is-open');
        actions.classList.toggle('is-open', open);
        actions.closest('.world-toolbar-secondary')?.classList.toggle('has-open-more', open);
        button.setAttribute('aria-expanded', String(open));
    };
    document.getElementById('world-more-btn').onkeydown = event => {
        if (event.key !== 'Escape') return;
        const actions = document.getElementById('world-more-actions');
        if (!actions.classList.contains('is-open')) return;
        actions.classList.remove('is-open');
        actions.closest('.world-toolbar-secondary')?.classList.remove('has-open-more');
        event.currentTarget.setAttribute('aria-expanded', 'false');
        event.preventDefault();
    };
    document.addEventListener('click', event => {
        const actions = document.getElementById('world-more-actions');
        const button = document.getElementById('world-more-btn');
        if (!actions?.classList.contains('is-open') || actions.contains(event.target) || button?.contains(event.target)) return;
        actions.classList.remove('is-open');
        actions.closest('.world-toolbar-secondary')?.classList.remove('has-open-more');
        button.setAttribute('aria-expanded', 'false');
    });
    document.getElementById('world-more-actions').onkeydown = event => {
        if (event.key !== 'Escape') return;
        const actions = event.currentTarget;
        actions.classList.remove('is-open');
        actions.closest('.world-toolbar-secondary')?.classList.remove('has-open-more');
        const button = document.getElementById('world-more-btn');
        button.setAttribute('aria-expanded', 'false');
        button.focus();
        event.stopPropagation();
    };
    document.getElementById('world-presentation-btn').onclick = async () => {
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!world || !sess) return;
        const presentation = (0, __hordeExtractPorts.normalizeWorldPresentation)(world);
        if (!presentation.playerCanOverride) {
            return (0, __hordeExtractPorts.showToast)('This world author locked the recommended presentation mode.', 'info');
        }
        const modes = ['classic', 'cinematic'];
        const current = modes.includes(sess.presentationMode)
            ? sess.presentationMode : (presentation.enabled ? presentation.mode : 'classic');
        sess.presentationMode = modes[(modes.indexOf(current) + 1) % modes.length];
        await (0, __hordeExtractPorts.saveWorldsState)();
        (0, __hordeExtractPorts.renderWorldPlayState)();
        (0, __hordeExtractPorts.showToast)(`World view: ${sess.presentationMode[0].toUpperCase() + sess.presentationMode.slice(1)}.`, 'success');
    };
    document.getElementById('world-hud-toggle').onclick = () => {
        // Synchronize before toggling if a resize happened in this same frame.
        if (compactWorldTools.matches && document.querySelector('#world-play-view .world-toolbar-primary #world-hud-toggle'))
            syncCompactWorldTools();
        lastNarrow = narrowInfo.matches;
        displayInfo(!infoOpen(), narrowInfo.matches);
    };
    document.getElementById('close-map-modal').onclick = () => {
        const map = document.getElementById('map-modal');
        map.classList.add('hidden');
        const surface = document.getElementById('map-container');
        surface._mapDispose?.();
        surface.replaceChildren();
        delete surface._roomView;
        document.getElementById('world-map-route-preview').replaceChildren();
        document.getElementById('world-player-map-title').textContent = 'Known places';
        map._previousFocus?.focus?.();
    };
    
    document.getElementById('w-hud-adjust-time-btn').onclick = () => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const world = (0, __hordeExtractPorts.state).worlds.find(w => w.id === (0, __hordeExtractPorts.state).activeWorldId);
        if (!sess || !world) return;
        
        if (document.getElementById('world-play-view').classList.contains('multiplayer-guest-view')) return;
        const adjustedTotalMinutes = (0, __hordeExtractPorts.getWorldTimeData)(world, sess).currentTotalMinutes;
        
        const days = Math.floor(adjustedTotalMinutes / (24 * 60)) + 1;
        const totalMinutesToday = adjustedTotalMinutes % (24 * 60);
        
        const hours24 = Math.floor(totalMinutesToday / 60);
        const mins = totalMinutesToday % 60;
        const ampm = hours24 >= 12 ? 'PM' : 'AM';
        const hours12 = hours24 % 12 || 12;
        
        document.getElementById('m-clock-offset').value = 0;
        document.getElementById('m-clock-day').value = days;
        document.getElementById('m-clock-hour').value = hours12;
        document.getElementById('m-clock-minute').value = mins;
        document.getElementById('m-clock-ampm').value = ampm;
        
        document.getElementById('world-clock-modal-overlay').classList.remove('hidden');
    };

    document.getElementById('close-world-clock-btn').onclick = () => {
        document.getElementById('world-clock-modal-overlay').classList.add('hidden');
    };

    document.getElementById('cancel-world-clock-btn').onclick = () => {
        document.getElementById('world-clock-modal-overlay').classList.add('hidden');
    };

    async function adjustClock(world, sess, target) {
        if (!Number.isSafeInteger(target) || target < 0) {
            __hordeExtractPorts.showToast('Choose a valid time on or after Day 1.', 'error');
            return;
        }
        const saved = await __hordeExtractPorts.commitWorldPlayerStateChange(world,sess,() => {
            const before = __hordeExtractPorts.getWorldTimeData(world,sess).currentTotalMinutes;
            globalThis.HordeWorldTime.setAbsoluteMinutes(world,sess,target);
            if (target > before) {
                __hordeExtractPorts.runLivingWorldTick(world,sess,{ clockOnly:true, fromMinute:before });
                __hordeExtractPorts.syncNPCSchedules(world,sess);
            } else if (target < before) {
                globalThis.HordeWorldTime.rebaseSimulation(sess,before,target);
            }
            return true;
        });
        if (!saved) return;
        document.getElementById('world-clock-modal-overlay').classList.add('hidden');
        __hordeExtractPorts.showToast('Clock updated.', 'success');
    }
    const clockNumber = field => document.getElementById('m-clock-' + field).valueAsNumber;
    document.getElementById('apply-clock-offset-btn').onclick = () => {
        const sess = __hordeExtractPorts.getCurrentWorldSession();
        const world = __hordeExtractPorts.state.worlds.find(w => w.id === __hordeExtractPorts.state.activeWorldId);
        if (!sess || !world) return;
        return adjustClock(world,sess,__hordeExtractPorts.getWorldTimeData(world,sess).currentTotalMinutes + clockNumber('offset'));
    };

    document.getElementById('save-world-clock-btn').onclick = () => {
        const sess = __hordeExtractPorts.getCurrentWorldSession();
        const world = __hordeExtractPorts.state.worlds.find(w => w.id === __hordeExtractPorts.state.activeWorldId);
        if (!sess || !world) return;
        const targetDay = clockNumber('day');
        const targetHour = clockNumber('hour');
        const targetMins = clockNumber('minute');
        const targetAmPm = document.getElementById('m-clock-ampm').value;
        
        if (!Number.isSafeInteger(targetDay) || targetDay < 1) {
            (0, __hordeExtractPorts.showToast)('Please enter a valid Day (minimum 1).', 'error');
            return;
        }
        if (!Number.isSafeInteger(targetHour) || targetHour < 1 || targetHour > 12) {
            (0, __hordeExtractPorts.showToast)('Please enter a valid Hour (1-12).', 'error');
            return;
        }
        if (!Number.isSafeInteger(targetMins) || targetMins < 0 || targetMins > 59) {
            (0, __hordeExtractPorts.showToast)('Please enter a valid Minute (0-59).', 'error');
            return;
        }
        
        let h24 = targetHour;
        if (targetAmPm === 'PM' && h24 < 12) h24 += 12;
        if (targetAmPm === 'AM' && h24 === 12) h24 = 0;
        
        const targetTotalMinutes = (targetDay - 1) * 24 * 60 + h24 * 60 + targetMins;
        return adjustClock(world,sess,targetTotalMinutes);
    };

    
    const sendBtn = document.getElementById('world-send-btn');
    const input = document.getElementById('world-user-input');
    
    sendBtn.onclick = () => {
        // If a turn is streaming, this button acts as Stop
        if ((0, __hordeExtractPorts.worldTurnInProgress)) {
            if ((0, __hordeExtractPorts.worldGenController)) (0, __hordeExtractPorts.worldGenController).abort();
            return;
        }
        (0, __hordeExtractPorts.executeWorldTurn)();
    };
    input.onkeydown = (e) => {
        // Enter confirms an in-progress IME composition on many keyboards.
        // Safari may report keyCode 229 while isComposing is still false.
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (e.repeat) return;
            if ((0, __hordeExtractPorts.worldTurnInProgress)) return; // don't queue while generating
            (0, __hordeExtractPorts.executeWorldTurn)();
        }
    };

    // Ledger Modal Logic
    document.getElementById('world-correct-state-btn').onclick = (0, __hordeExtractPorts.openWorldStateCorrection);
    const ledgerModal = document.getElementById('world-ledger-modal-overlay');
    document.getElementById('edit-ledger-btn').onclick = () => {
        const session = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!session) return;
        document.getElementById('m-ledger-content').value = session.ledger || "";
        ledgerModal.classList.remove('hidden');
    };
    document.getElementById('close-world-ledger-btn').onclick = () => ledgerModal.classList.add('hidden');
    document.getElementById('cancel-world-ledger-btn').onclick = () => ledgerModal.classList.add('hidden');
    document.getElementById('save-world-ledger-btn').onclick = async () => {
        const session = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!session) return;
        const changed = (0, __hordeExtractPorts.replaceWorldLedger)(session, document.getElementById('m-ledger-content').value);
        try {
            await (0, __hordeExtractPorts.saveWorldsState)();
            (0, __hordeExtractPorts.renderWorldPlayState)();
            ledgerModal.classList.add('hidden');
            (0, __hordeExtractPorts.showToast)(changed ? 'Ledger Updated' : 'Ledger already up to date', 'success');
        } catch (error) {
            (0, __hordeExtractPorts.showToast)('Ledger could not be saved. Keep this window open and export a backup.', 'error');
        }
    };

    // Player Stats Modal Logic
    const statsModal = document.getElementById('world-stats-modal-overlay');
    document.getElementById('edit-player-stats-btn').onclick = () => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const world = (0, __hordeExtractPorts.state).worlds.find(w => w.id === (0, __hordeExtractPorts.state).activeWorldId);
        if (!sess || !world) return;
        if (!(0, __hordeExtractPorts.normalizeWorldGameRules)(world).modules.stats) {
            (0, __hordeExtractPorts.showToast)('Player stats are disabled for this world profile.', 'info');
            return;
        }
        
        const body = statsModal.querySelector('.modal-body-dynamic');
        if (body) {
            body.innerHTML = '';
            const stats = world.hudConfig?.stats || [];
            stats.forEach(s => {
                const val = sess.playerStats[s.id] !== undefined ? sess.playerStats[s.id] : s.value;
                const div = document.createElement('div');
                div.style.marginBottom = '12px';
                div.innerHTML = `
                    <label class="form-label">${(0, __hordeExtractPorts.escapeHTML)(s.name)}</label>
                    <input type="number" class="form-input m-stat-input" data-id="${(0, __hordeExtractPorts.escapeHTML)(s.id)}" value="${(0, __hordeExtractPorts.escapeHTML)(String(val))}" min="${(0, __hordeExtractPorts.escapeHTML)(String(s.min ?? 0))}" ${s.max > 0 ? `max="${(0, __hordeExtractPorts.escapeHTML)(String(s.max))}"` : ''}>
                `;
                body.appendChild(div);
            });
        }
        statsModal.classList.remove('hidden');
    };
    document.getElementById('close-world-stats-btn').onclick = () => statsModal.classList.add('hidden');
    document.getElementById('cancel-world-stats-btn').onclick = () => statsModal.classList.add('hidden');
    document.getElementById('save-world-stats-btn').onclick = async () => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const world = (0, __hordeExtractPorts.state).worlds.find(w => w.id === (0, __hordeExtractPorts.state).activeWorldId);
        if (!sess || !world) return;
        if (!(0, __hordeExtractPorts.normalizeWorldGameRules)(world).modules.stats) {
            statsModal.classList.add('hidden');
            return;
        }
        const absolute = {};
        statsModal.querySelectorAll('.m-stat-input').forEach(inp => {
            absolute[inp.dataset.id] = inp.valueAsNumber;
        });
        const saved = await __hordeExtractPorts.commitWorldPlayerStateChange(world,sess,() => {
            const result = __hordeExtractPorts.applyPlayerStatChanges(world,sess,absolute,{
                absolute:true, allowDeadRecovery:true, showToast:false, cause:'Manual stat correction.'
            });
            if (result.rejected.length) __hordeExtractPorts.showToast('Stats not saved. ' + result.rejected[0].reason, 'error');
            return result.success;
        });
        if (!saved) return;
        statsModal.classList.add('hidden');
        (0, __hordeExtractPorts.showToast)('Character Stats Updated', 'success');
    };

    // Quest Ledger Modal Logic
    const questModal = document.getElementById('world-quest-modal-overlay');
    const closeQuestModal = () => questModal.classList.add('hidden');
    document.getElementById('quest-manage-btn').onclick = () => (0, __hordeExtractPorts.openWorldQuestManager)();
    document.getElementById('close-world-quest-btn').onclick = closeQuestModal;
    document.getElementById('cancel-world-quest-btn').onclick = closeQuestModal;
    document.getElementById('save-world-quest-btn').onclick = async () => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const world = (0, __hordeExtractPorts.state).worlds.find(w => w.id === (0, __hordeExtractPorts.state).activeWorldId);
        const id = document.getElementById('m-quest-id').value;
        const title = document.getElementById('m-quest-title').value.trim();
        if (!sess || !world || !(0, __hordeExtractPorts.normalizeWorldGameRules)(world).modules.quests) {
            (0, __hordeExtractPorts.showToast)('The quest engine is disabled for this world profile.', 'info');
            return;
        }
        if (!title) {
            (0, __hordeExtractPorts.showToast)('A quest needs a title.', 'info');
            return;
        }
        const objectiveText = document.getElementById('m-quest-objective').value.trim();
        const existingQuest = id ? (0, __hordeExtractPorts.findSessionQuest)(sess, id) : null;
        const statRewards = {};
        document.getElementById('m-quest-reward-stats').value.split(',').forEach(part => {
            const match = part.trim().match(/^(.+?):\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/);
            if (match) statRewards[match[1].trim().slice(0, 80)] = Number(match[2]);
        });
        const update = {
            id: id || undefined,
            title,
            description: document.getElementById('m-quest-description').value.trim(),
            giver: document.getElementById('m-quest-giver').value.trim(),
            status: document.getElementById('m-quest-status').value,
            rewards: {
                items: document.getElementById('m-quest-reward-items').value.split(',')
                    .map(item => item.trim()).filter(Boolean),
                stat_changes: statRewards,
                faction_reputation: (existingQuest?.rewards?.factionReputation || []).map(entry => ({
                    faction_id: entry.factionId,
                    change: entry.change
                }))
            },
            objectives: [...questModal.querySelectorAll('.m-quest-objective-status')].map(select => {
                const objective = existingQuest?.objectives.find(item => item.id === select.dataset.objectiveId);
                return {
                    id: select.dataset.objectiveId,
                    status: select.value,
                    current: select.value === 'completed' ? (objective?.required || 1)
                        : select.value === 'active' ? 0 : (objective?.current || 0)
                };
            })
        };
        if (objectiveText) update.objectives.push({ text: objectiveText, type: 'manual' });
        if (id && !existingQuest || !id && sess.quests?.length >= 500) {
            __hordeExtractPorts.showToast('Cannot save this quest. Reopen the quest ledger.', 'error');
            return;
        }
        const saved = await __hordeExtractPorts.commitWorldPlayerStateChange(world,sess,options => {
            __hordeExtractPorts.applyQuestUpdates(world,sess,[update],{ ...options,editor:true });
            return true;
        });
        if (!saved) return;
        closeQuestModal();
        (0, __hordeExtractPorts.showToast)(id ? 'Quest updated.' : 'Quest added.', 'success');
    };
    document.getElementById('delete-world-quest-btn').onclick = () => {
        const id = document.getElementById('m-quest-id').value;
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const quest = sess ? (0, __hordeExtractPorts.findSessionQuest)(sess, id) : null;
        if (!quest) return;
        (0, __hordeExtractPorts.showConfirmModal)('Delete Quest', `Delete "${quest.title}" from this timeline?`, async () => {
            const world = __hordeExtractPorts.state.worlds.find(w => w.id === __hordeExtractPorts.state.activeWorldId);
            const saved = await __hordeExtractPorts.commitWorldPlayerStateChange(world,sess,() => {
                const index = sess.quests.findIndex(item => item.id === quest.id);
                if (index < 0) return false;
                sess.quests.splice(index,1);
                return true;
            });
            if (!saved) return;
            closeQuestModal();
            (0, __hordeExtractPorts.showToast)('Quest deleted.', 'info');
        });
    };

    // Outfit Modal Logic
    const outfitModal = document.getElementById('world-outfit-modal-overlay');
    document.getElementById('edit-outfit-btn').onclick = () => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!sess) return;
        document.getElementById('m-outfit-content').value = sess.outfit || "";
        outfitModal.classList.remove('hidden');
    };
    document.getElementById('close-world-outfit-btn').onclick = () => outfitModal.classList.add('hidden');
    document.getElementById('cancel-world-outfit-btn').onclick = () => outfitModal.classList.add('hidden');
    document.getElementById('save-world-outfit-btn').onclick = async () => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const world = __hordeExtractPorts.state.worlds.find(w => w.id === __hordeExtractPorts.state.activeWorldId);
        const value = document.getElementById('m-outfit-content').value;
        if (!await __hordeExtractPorts.commitWorldPlayerStateChange(world,sess,() => {
            sess.outfit = value;
            sess.removedGarments = globalThis.HordeWorldActionBinding.setAside(sess);
            return true;
        })) return;
        outfitModal.classList.add('hidden');
        (0, __hordeExtractPorts.showToast)('Outfit Updated', 'success');
    };

    // Parity Features
    document.getElementById('world-new-session-btn').onclick = () => {
        if ((0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) return (0, __hordeExtractPorts.showToast)('Finish the current World action before changing timelines.', 'info');
        return (0, __hordeExtractPorts.createNewWorldSession)();
    };
    for (const [id, action] of [
        ['world-save-file-btn', async () => {
            await (0, __hordeExtractPorts.saveActiveLivingWorldFile)();
            (0, __hordeExtractPorts.showToast)('Current timeline saved to worlds as .liv_world.', 'success');
        }],
        ['world-load-file-btn', (0, __hordeExtractPorts.loadLivingWorldFile)],
        ['world-export-file-btn', (0, __hordeExtractPorts.exportActiveLivingWorldFile)]
    ]) {
        const button = document.getElementById(id);
        if (button) button.onclick = async () => {
            if (button.disabled) return;
            button.disabled = true;
            try { await action(); }
            catch (error) { (0, __hordeExtractPorts.showToast)(`Living World file: ${error.message}`, 'error'); }
            finally { button.disabled = false; }
        };
    }

    document.getElementById('world-rename-session-btn').onclick = async () => {
        if ((0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) return (0, __hordeExtractPorts.showToast)('Finish the current World action before changing timelines.', 'info');
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!sess) return;
        const newName = prompt('Enter new session name:', sess.name || 'Session');
        if (newName && newName.trim()) {
            sess.name = newName.trim();
            await (0, __hordeExtractPorts.saveWorldsState)();
            (0, __hordeExtractPorts.renderWorldPlayState)();
            (0, __hordeExtractPorts.showToast)('Session renamed', 'success');
        }
    };
    
    document.getElementById('world-del-session-btn').onclick = () => {
        if ((0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) return (0, __hordeExtractPorts.showToast)('Finish the current World action before changing timelines.', 'info');
        const state = (0, __hordeExtractPorts.state);
        const worldId = state.activeWorldId;
        const inst = state.worldInstances[worldId];
        const world = state.worlds.find(item => item.id === worldId);
        const removedSession = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!world || !removedSession) return;
        if (inst.sessions.length <= 1) return (0, __hordeExtractPorts.showToast)('Cannot delete the last session', 'info');

        const name = removedSession.name || 'this timeline';
        (0, __hordeExtractPorts.showConfirmModal)('Delete Timeline', `Permanently delete ${name}? This cannot be undone.`, async () => {
            if ((0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) return (0, __hordeExtractPorts.showToast)('Finish the current World action before changing its history.', 'info');
            if (state.worldInstances[worldId] !== inst || !state.worlds.includes(world)) return;
            const index = inst.sessions.indexOf(removedSession);
            if (index < 0) return;
            if (inst.sessions.length <= 1) return (0, __hordeExtractPorts.showToast)('Cannot delete the last session', 'info');

            const previousSelection = inst.activeSessionId;
            const previousLocations = world.locations;
            const previousEntities = world.entities;
            const previousExits = (world.locations || []).map(location => ({ location,
                exits: location.exits, hadExits: Object.hasOwn(location, 'exits') }));
            __hordeExtractPorts.worldMutationInProgress = true;
            try {
                (0, __hordeExtractPorts.bumpMemoryEpoch)(removedSession);
                (0, __hordeExtractPorts.bumpWorldEpoch)(removedSession);
                (0, __hordeExtractPorts.removeWorldTimelineOwnedContent)(world, removedSession.id);
                inst.sessions.splice(index, 1);
                if (previousSelection === removedSession.id) inst.activeSessionId = inst.sessions[0].id;
                await (0, __hordeExtractPorts.saveWorldsState)({ worldId });
            } catch (error) {
                if (!inst.sessions.includes(removedSession)) inst.sessions.splice(index, 0, removedSession);
                inst.activeSessionId = previousSelection;
                world.locations = previousLocations;
                world.entities = previousEntities;
                previousExits.forEach(({ location, exits, hadExits }) => {
                    if (hadExits) location.exits = exits;
                    else delete location.exits;
                });
                if (state.activeWorldId === worldId) (0, __hordeExtractPorts.renderWorldPlayState)();
                (0, __hordeExtractPorts.showToast)('Timeline deletion could not be saved. The timeline was kept.', 'error');
                return;
            } finally {
                __hordeExtractPorts.worldMutationInProgress = false;
            }

            if (state.activeWorldId === worldId) {
                (0, __hordeExtractPorts.prepareCurrentWorldSession)();
                (0, __hordeExtractPorts.resetWorldInsightFilters)();
                (0, __hordeExtractPorts.renderWorldPlayState)();
            }
            if (await (0, __hordeExtractPorts.livingWorldFileServiceAvailable)()) {
                try {
                    await (0, __hordeExtractPorts.livingWorldFileRequest)('delete', { method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ worldId, timelineId: removedSession.id }) });
                } catch (error) {
                    (0, __hordeExtractPorts.showToast)(`Timeline removed in browser, but its .liv_world file remains: ${error.message}`, 'error');
                }
            }
            const backupKey = `worldSnapshotBackup:${worldId}:${removedSession.id}`;
            (0, __hordeExtractPorts.pendingWorldSnapshotBackups).delete(backupKey);
            try { await (0, __hordeExtractPorts.HordeDB).delete(backupKey); }
            catch (error) { console.warn('Could not clear a deleted timeline backup:', error); }
            (0, __hordeExtractPorts.showToast)('Timeline deleted');
        });
    };

    document.getElementById('world-session-select').onchange = (e) => {
        if ((0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) {
            e.target.value = (0, __hordeExtractPorts.state).worldInstances[(0, __hordeExtractPorts.state).activeWorldId]?.activeSessionId || '';
            return (0, __hordeExtractPorts.showToast)('Finish the current World action before changing timelines.', 'info');
        }
        (0, __hordeExtractPorts.state).worldInstances[(0, __hordeExtractPorts.state).activeWorldId].activeSessionId = e.target.value;
        (0, __hordeExtractPorts.prepareCurrentWorldSession)();
        (0, __hordeExtractPorts.resetWorldInsightFilters)();
        (0, __hordeExtractPorts.saveWorldsState)().catch(() => {});
        (0, __hordeExtractPorts.renderWorldPlayState)();
    };

    const backgroundOverride = document.getElementById('world-background-time-override');
    if (backgroundOverride) backgroundOverride.onchange = async event => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
        if (!sess || !world || (0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) {
            if (sess && backgroundOverride) backgroundOverride.value = sess.settings?.timeAdvancesWhenAway === true ? 'on' : sess.settings?.timeAdvancesWhenAway === false ? 'off' : 'inherit';
            return (0, __hordeExtractPorts.showToast)('Finish the current World action before changing background time.', 'info');
        }
        sess.settings = sess.settings && typeof sess.settings === 'object' ? sess.settings : {};
        sess.settings.timeAdvancesWhenAway = event.target.value === 'on' ? true : event.target.value === 'off' ? false : null;
        try { await (0, __hordeExtractPorts.saveWorldsState)({ worldId: world.id }); }
        catch (error) { sess.settings.timeAdvancesWhenAway = null; (0, __hordeExtractPorts.showToast)('Background time setting was not saved.', 'error'); }
    };

    document.getElementById('world-session-zero-btn').onclick = () => {
        if ((0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) return (0, __hordeExtractPorts.showToast)('Finish the current World action before changing timeline setup.', 'info');
        (0, __hordeExtractPorts.openSessionZero)(null);
    };

    document.getElementById('world-continue-btn').onclick = () => {
        if ((0, __hordeExtractPorts.worldTurnInProgress) || (0, __hordeExtractPorts.worldMutationInProgress)) return (0, __hordeExtractPorts.showToast)('Finish the current World action first.', 'info');
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        if (!sess || !sess.history.length) return (0, __hordeExtractPorts.showToast)('Nothing to continue yet.', 'info');
        (0, __hordeExtractPorts.executeWorldTurn)('continue');
    };

    document.getElementById('world-toggle-headers-btn').onclick = (e) => {
        const msgCont = document.getElementById('world-messages-container');
        if (msgCont) {
            const on = msgCont.classList.toggle('show-headers');
            e.currentTarget.style.color = on ? 'var(--accent)' : '';
            (0, __hordeExtractPorts.showToast)(on ? 'Message metadata shown' : 'Message metadata hidden', 'info');
        }
    };

    document.getElementById('world-roll-btn').onclick = (0, __hordeExtractPorts.openWorldCheckModal);
    document.getElementById('close-world-check-modal').onclick = (0, __hordeExtractPorts.closeWorldCheckModal);
    document.getElementById('cancel-world-check').onclick = (0, __hordeExtractPorts.closeWorldCheckModal);
    document.getElementById('confirm-world-check').onclick = (0, __hordeExtractPorts.resolveWorldCheckFromModal);
    ['world-check-label', 'world-check-stat', 'world-check-difficulty', 'world-check-modifier'].forEach(id => {
        document.getElementById(id).oninput = (0, __hordeExtractPorts.renderWorldCheckPreview);
        document.getElementById(id).onchange = (0, __hordeExtractPorts.renderWorldCheckPreview);
    });

    const sysModal = document.getElementById('system-inject-modal-overlay');
    const sysInput = document.getElementById('system-inject-input');
    
    document.getElementById('world-system-btn').onclick = () => {
        sysInput.value = '';
        sysModal.classList.remove('hidden');
        sysInput.focus();
    };
    document.getElementById('world-mechanics-toggle-btn').onclick = (0, __hordeExtractPorts.toggleWorldOptionalRpg);

    document.getElementById('close-system-inject-btn').onclick = () => {
        sysModal.classList.add('hidden');
    };
    
    document.getElementById('cancel-system-inject-btn').onclick = () => {
        sysModal.classList.add('hidden');
    };

    document.getElementById('confirm-system-inject-btn').onclick = () => {
        const text = sysInput.value;
        if (text && text.trim()) {
            (0, __hordeExtractPorts.addWorldMessage)('system', text.trim());
        }
        sysModal.classList.add('hidden');
    };

    document.getElementById('world-summarize-btn').onclick = (0, __hordeExtractPorts.summarizeStory);
    document.getElementById('world-reroll-btn').onclick = () => {
        (0, __hordeExtractPorts.executeWorldTurn)(true);
    };
    
    document.getElementById('world-download-btn').onclick = () => {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const world = (0, __hordeExtractPorts.state).worlds.find(w => w.id === (0, __hordeExtractPorts.state).activeWorldId);
        if (!sess || !world) return;
        
        let transcript = `World Transcript: ${world.name}\nSession: ${sess.name}\nLocation: ${sess.playerLocation}\n\n`;
        transcript += `[LEDGER]\n${sess.ledger || 'No milestones'}\n\n`;
        transcript += `[QUESTS]\n${(sess.quests || []).map(quest => {
            const objectives = (quest.objectives || []).map(objective =>
                `  ${objective.status === 'completed' ? '✓' : '○'} ${objective.text} (${objective.current}/${objective.required})`).join('\n');
            return `[${quest.status.toUpperCase()}] ${quest.title}${objectives ? `\n${objectives}` : ''}`;
        }).join('\n') || 'No quests'}\n\n`;
        sess.history.forEach(m => {
            const speaker = m.role === 'dm' ? 'DM' : (m.role === 'user' ? 'User' : 'System');
            transcript += `--- ${speaker} ---\n${m.text}\n\n`;
        });
        
        const blob = new Blob([transcript], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${world.name.replace(/\s/g,'_')}_Session.txt`;
        a.click();
    };

    document.getElementById('world-clear-btn').onclick = () => {
        (0, __hordeExtractPorts.showConfirmModal)('Clear World History', 'Perform a HARD RESET on this timeline? This wipes history, ledger, inventory, quests, discoveries, character memories, stats, and your current outfit.', async () => {
            await (0, __hordeExtractPorts.hardResetActiveWorldTimeline)();
        });
    };

    document.getElementById('world-studio-btn').onclick = () => {
        if (__hordeExtractPorts.state.worldPlaytest) return __hordeExtractPorts.switchView('worldStudio');
        if ((0, __hordeExtractPorts.state).activeWorldId) (0, __hordeExtractPorts.openWorldStudio)((0, __hordeExtractPorts.state).activeWorldId);
    };
}

function renderWorldPlayState() {
    const sourceWorld = (0, __hordeExtractPorts.state).worlds.find(w => w.id === (0, __hordeExtractPorts.state).activeWorldId);
    const inst = (0, __hordeExtractPorts.state).worldInstances[(0, __hordeExtractPorts.state).activeWorldId];
    const sourceSess = (0, __hordeExtractPorts.getCurrentWorldSession)();
    if ((0, __hordeExtractPorts.worldSpeechRun) && ((0, __hordeExtractPorts.state).view !== 'worldPlay'
        || (0, __hordeExtractPorts.worldSpeechRun).worldId !== sourceWorld?.id || (0, __hordeExtractPorts.worldSpeechRun).sessionId !== sourceSess?.id))
        (0, __hordeExtractPorts.stopWorldSpeech)();
    if (!sourceWorld || !inst || !sourceSess) return;
    const openMap = document.getElementById('map-modal');
    if (openMap && !openMap.classList.contains('hidden') && document.getElementById('map-container')?._roomView)
        void renderWorldMap(true);
    const { world, sess } = (0, __hordeExtractPorts.worldPlayReadProjection)(sourceWorld, sourceSess);
    const ruleModules = (0, __hordeExtractPorts.normalizeWorldGameRules)(world).modules;

    const urgentStakes = document.getElementById('world-urgent-stakes');
    if (urgentStakes) {
        const clock = (0, __hordeExtractPorts.getWorldTimeData)(world, sess);
        const visibleDeadlines = (sess.scheduledEvents || [])
            .filter(event => event?.status === 'scheduled' && event.urgent === true && event.visibility !== 'hidden' && event.playerVisible !== false)
            .sort((a, b) => (0, __hordeExtractPorts.worldEventMinutesRemaining)(world, sess, a, clock)
                - (0, __hordeExtractPorts.worldEventMinutesRemaining)(world, sess, b, clock));
        const recentAftermath = (sess.consequences || []).filter(item =>
            item.type === 'deadline' && item.state !== 'resolved' && item.visibility !== 'hidden').at(-1);
        const messages = [];
        if (visibleDeadlines.length) {
            const event = visibleDeadlines[0];
            messages.push(`Urgent · ${event.title} · ${(0, __hordeExtractPorts.describeWorldEventDeadline)(world, sess, event, clock)}`);
            if (visibleDeadlines.length > 1) messages.push(`${visibleDeadlines.length - 1} more deadline${visibleDeadlines.length === 2 ? '' : 's'} in World info`);
        }
        if (recentAftermath) messages.push(`Consequence · ${recentAftermath.title}${recentAftermath.detail ? ` — ${recentAftermath.detail}` : ''}`);
        urgentStakes.textContent = messages.join('  •  ');
        urgentStakes.classList.toggle('hidden', messages.length === 0);
    }

    // 1. Core Header
    const playView = document.getElementById('world-play-view');
    const preview = __hordeExtractPorts.state.worldPlaytest?.id === sourceWorld.id;
    playView.classList.toggle('is-draft-playtest', preview);
    document.getElementById('world-dm-name').textContent = (preview ? 'Playtest · ' : '') + (world.name || 'Untitled World');
    document.getElementById('world-exit-btn').title = preview ? 'Discard playtest and return to your draft' : 'Exit World';
    document.getElementById('world-active-name').textContent = 'Living world';
    const worldAvatar = document.getElementById('world-dm-avatar');
    if (worldAvatar) {
        worldAvatar.style.backgroundImage = world.banner ? `url('${(0, __hordeExtractPorts.cssUrl)(world.banner)}')` : '';
        worldAvatar.replaceChildren();
        worldAvatar.classList.toggle('hs-map-mark', !world.banner);
        const map = document.querySelector('[data-start="play"] svg');
        if (!world.banner && map) worldAvatar.append(map.cloneNode(true));
        worldAvatar.title = world.banner ? `${world.name || 'World'} artwork` : 'World';
    }
    const modelName = (world.model || (0, __hordeExtractPorts.state).globalSettings.defaultModel || 'Default').split('/').pop();
    document.getElementById('world-model-name').textContent = 'Model: ' + modelName;

    // Apply the optional presentation layer. Canonical location/session state
    // chooses the visual; the visual can never choose or mutate game state.
    const presentation = (0, __hordeExtractPorts.worldPresentationForDisplay)(world);
    const requestedPresentation = ['classic', 'cinematic'].includes(sess.presentationMode)
        ? sess.presentationMode : (presentation.enabled ? presentation.mode : 'classic');
    const playWorldView = (0, __hordeExtractPorts.worldForSession)(world, sess);
    const visualLocation = playWorldView.locations.find(location => location.id === sess.playerLocation);
    if ((0, __hordeExtractPorts.state).view === 'worldPlay' && !(0, __hordeExtractPorts.worldTurnInProgress) && !(0, __hordeExtractPorts.worldMutationInProgress)) {
        (0, __hordeExtractPorts.playWorldLocationBgm)(world, sess);
    }
    const locationBackground = (0, __hordeExtractPorts.worldMediaSource)(world, visualLocation?.visuals?.backgroundAssetId);
    const background = requestedPresentation === 'classic' ? world.banner : (locationBackground || world.banner);
    const activePresentation = requestedPresentation !== 'classic';
    const art = document.getElementById('world-place-art');
    const preset = globalThis.HordeStudioUI?.placeArt(visualLocation);
    const blank = visualLocation?.visuals?.illustration === 'none';
    const illustration = locationBackground || (!preset && !blank && world.banner);
    const cover = blank ? '' : globalThis.HordeStudioUI?.coverFor(world.id);
    art.hidden = !!(activePresentation && background) || !(illustration || cover || preset);
    art.style.backgroundImage = illustration ? "url('" + __hordeExtractPorts.cssUrl(illustration) + "')" : '';
    globalThis.HordeStudioUI?.paintPlace(art, !illustration ? preset : null);
    if (!illustration && !preset && cover) art.dataset.art = cover;
    else delete art.dataset.art;
    const presentationButton = document.getElementById('world-presentation-btn');
    if (presentationButton) {
        presentationButton.style.display = presentation.playerCanOverride ? '' : 'none';
        presentationButton.textContent = requestedPresentation === 'classic' ? '🎨 Classic' : '🎨 Cinematic';
    }
    playView.classList.toggle('world-presentation-active', activePresentation);
    playView.dataset.presentation = requestedPresentation;
    playView.style.setProperty('--world-panel-opacity', String(presentation.panelOpacity / 100));
    playView.style.setProperty('--world-visual-accent', presentation.accent);
    if (activePresentation) playView.style.setProperty('--accent', presentation.accent);
    else playView.style.removeProperty('--accent');
    if (background) {
        const dim = activePresentation ? presentation.backgroundDim / 100 : 0.75;
        playView.style.backgroundImage = `linear-gradient(rgba(10,10,15,${dim}), rgba(10,10,15,${dim})), url('${(0, __hordeExtractPorts.cssUrl)(background)}')`;
        playView.style.backgroundSize = 'cover';
        playView.style.backgroundPosition = visualLocation?.visuals?.backgroundPosition || 'center';
        playView.style.backgroundAttachment = 'local';
    } else {
        playView.style.backgroundImage = 'none';
    }

    // 2. Stats HUD
    const statsContainer = document.getElementById('world-stats-container');
    if (statsContainer) {
        statsContainer.innerHTML = '';
        statsContainer.style.display = (ruleModules.stats || ruleModules.conditions || ruleModules.health) ? 'flex' : 'none';
        const playerState = (0, __hordeExtractPorts.normalizePlayerRulesState)(world, sess);
        const alert = document.getElementById('world-panel-alert');
        alert.hidden = !ruleModules.health || playerState.status === 'active';
        alert.textContent = alert.hidden ? '' : playerState.status === 'dead' ? 'Game over' : 'Recover before travelling';
        if ((ruleModules.health && playerState.status !== 'active')
            || (ruleModules.conditions && playerState.conditions.length)) {
            const statusCard = document.createElement('div');
            statusCard.className = 'world-card';
            statusCard.style.padding = '8px 12px';
            statusCard.style.borderLeft = `3px solid ${playerState.status === 'dead' ? 'var(--red)' : 'var(--warning, #FF8C42)'}`;
            statusCard.innerHTML = `
                <div style="font-size:0.7rem; color:var(--text-3); text-transform:uppercase; font-weight:700;">Player State</div>
                <div style="font-size:0.85rem; font-weight:800;">${playerState.status === 'dead' ? '☠️ GAME OVER' : playerState.status === 'incapacitated' ? '⚠️ INCAPACITATED' : 'ACTIVE'}${playerState.conditions.length ? ` · ${(0, __hordeExtractPorts.escapeHTML)(playerState.conditions.join(', '))}` : ''}</div>`;
            statsContainer.appendChild(statusCard);
        }
        (ruleModules.stats ? (world.hudConfig?.stats || []) : []).forEach(stat => {
            const baseVal = Number(sess.playerStats[stat.id] !== undefined ? sess.playerStats[stat.id] : stat.value);
            const val = (0, __hordeExtractPorts.effectiveWorldStatValue)(world, sess, stat);
            const equipmentDelta = val - baseVal;
            const hasRange = Number(stat.max) > 0 && Number(stat.max) > Number(stat.min);
            const fillPercent = hasRange
                ? livingClamp(((Number(val) - Number(stat.min)) / (Number(stat.max) - Number(stat.min))) * 100, 0, 100)
                : 0;
            const div = document.createElement('div');
            div.className = 'world-card';
            div.style.padding = '8px 12px';
            div.style.background = 'var(--surface2)';
            div.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:0.75rem; color:var(--text-3); text-transform:uppercase; font-weight:700;">${(0, __hordeExtractPorts.escapeHTML)(stat.name)}</div>
                    <div style="font-size:0.9rem; font-weight:700; color:${(0, __hordeExtractPorts.cssColor)(stat.color)};">${(0, __hordeExtractPorts.escapeHTML)(String(val))}${stat.max > 0 ? ` / ${(0, __hordeExtractPorts.escapeHTML)(String(stat.max))}` : ''}${equipmentDelta ? ` <small title="Equipment bonus">(${equipmentDelta > 0 ? '+' : ''}${(0, __hordeExtractPorts.escapeHTML)(String(equipmentDelta))} gear)</small>` : ''}</div>
                </div>
                ${hasRange ? `<div class="world-stat-track"><span style="width:${fillPercent}%; background:${(0, __hordeExtractPorts.cssColor)(stat.color)};"></span></div>` : ''}`;
            statsContainer.appendChild(div);
        });
    }
    const editStatsButton = document.getElementById('edit-player-stats-btn');
    if (editStatsButton) editStatsButton.style.display = ruleModules.stats ? '' : 'none';
    const rollButton = document.getElementById('world-roll-btn');
    if (rollButton) {
        rollButton.style.display = ruleModules.checks ? '' : 'none';
        const pending = (Array.isArray(sess.pendingChecks) ? sess.pendingChecks[0] : null) || sess.pendingCheck;
        rollButton.textContent = pending ? `🎲 Roll: ${String(pending.label || 'check').slice(0, 24)}` : 'Check';
        rollButton.classList.toggle('pending-check', !!pending);
        const reminder = document.getElementById('world-pending-roll');
        reminder.hidden = !(ruleModules.checks && pending);
        reminder.textContent = reminder.hidden ? '' : 'Roll required · ' + (pending.label || 'Resolve check');
        const dice = __hordeExtractPorts.normalizeWorldDiceConfig(world);
        const log = document.getElementById('world-roll-results');
        log.replaceChildren();
        const rolls = ruleModules.checks && dice.visibility !== 'hidden'
            ? (sess.checkHistory || []).filter(r => r && !r.hidden && Number.isFinite(r.roll)).slice(-10).reverse() : [];
        document.getElementById('world-roll-log').hidden = !rolls.length;
        for (const r of rolls) {
            const entry = document.createElement('details');
            const summary = document.createElement('summary');
            summary.textContent = r.label + ' · ' + (r.critical ? 'Critical ' : '') + (r.success ? 'success' : 'failure');
            const math = document.createElement('p');
            math.textContent = 'd' + r.sides + ' rolled ' + r.roll + ' · ' + r.total + ' vs ' + r.difficulty;
            const terms = document.createElement('small');
            terms.textContent = [['Stat',r.statModifier],['Skill',r.capabilityModifier],
                ['Equipment',r.equipmentModifier],['Situation',r.situationalModifier]]
                .filter(([,v]) => v).map(([name,v]) => name + ' ' + (v>0?'+':'') + v).join(' · ') || 'No modifiers';
            entry.append(summary, math, terms);
            log.append(entry);
        }
        rollButton.title = pending
            ? `Resolve ${pending.label} against difficulty ${pending.difficulty}`
            : 'Create a check or roll one requested by the DM';
    }
    const mechanicsButton = document.getElementById('world-mechanics-toggle-btn');
    if (mechanicsButton) {
        const mechanicsEnabled = (0, __hordeExtractPorts.worldOptionalRpgEnabled)(world);
        mechanicsButton.textContent = mechanicsEnabled ? '⚙ Mechanics: On' : '⚙ Mechanics: Off';
        mechanicsButton.classList.toggle('mechanics-off', !mechanicsEnabled);
        mechanicsButton.title = mechanicsEnabled
            ? 'Pause optional stats, checks, inventory and progression. Existing data will be preserved.'
            : 'Restore the last optional RPG configuration for this world.';
    }

    // 3. Location & Exits
    const loc = visualLocation; // session-scoped geography
    document.getElementById('world-loc-name').textContent = loc ? loc.name : 'Unknown Realm';
    const address = document.getElementById('world-loc-address');
    if (address) {
        const path = globalThis.HordeWorldPlayerView.scene(playWorldView,sess).address || [];
        address.hidden = !path.length;
        address.textContent = path.join(' › ');
    }
    const trip = globalThis.HordeWorldTransport?.status(playWorldView,sess);
    document.getElementById('world-loc-desc').textContent = trip ? (trip.mode==='car' ? 'At the wheel' : 'Passenger') : loc ? (loc.playerDescription || loc.description) : 'The surroundings are indistinct.';
    document.getElementById('world-mobile-loc-name').textContent = loc ? loc.name : 'Unknown Realm';

    if (trip && address) address.hidden = true;
    const voyage = document.getElementById('world-voyage');
    voyage.hidden = !trip;
    if (trip) {
        voyage.querySelector('span').textContent = trip.heading;
        voyage.querySelector('progress').value = trip.progress;
    }

    const exitList = document.getElementById('world-exits-list');
    exitList.innerHTML = '';
    const mobileExits = document.getElementById('world-mobile-exits-list');
    mobileExits.replaceChildren();
    const knownExits = globalThis.HordeWorldPlayerView.allowedExits(playWorldView, sess, loc,
        (0, __hordeExtractPorts.resolveWorldExitTarget));
    const waterStatus=document.getElementById('world-water-status');
    if(waterStatus){
        waterStatus.textContent=playView.classList.contains('multiplayer-guest-view')?'':globalThis.HordeSwimming?.report(playWorldView,sess,loc)||'';
        waterStatus.hidden=!waterStatus.textContent;
    }
    const exitCount = knownExits.length;
    const routeControls = new Map();
    document.getElementById('world-mobile-exit-count').textContent = trip ? (trip.atStop?'At stop':'In transit') : `${exitCount} exit${exitCount === 1 ? '' : 's'}${exitCount > 4 ? ' · scroll for more' : ''}`;
    if (loc) {
        knownExits.forEach(({ exit, index: exitIndex, target: destination }) => {
            const isObj = typeof exit === 'object';
            const exitText = isObj ? (exit.text || "") : exit;
            const oneWay = isObj ? exit.isOneWay : false;
            const requirement = (0, __hordeExtractPorts.worldExitRequirement)(sess, exit, loc.id, '', playWorldView);
            const travelBlock = destination && (0, __hordeExtractPorts.worldLocationTravelBlock)(sess, destination.id);
            const access = destination && __hordeExtractPorts.worldActorEntryPermission?.(playWorldView, sess, 'player', destination.id);
            const unresolvedFare = typeof exit === 'object' && String(exit.cost || '').trim();

            const btn = document.createElement('button');
            btn.className = 'btn btn-ghost btn-full';
            btn.style.textAlign = 'left'; btn.style.fontSize = '0.8rem';
            btn.textContent = '→ ' + exitText + (oneWay ? ' [One-Way]' : '');
            const exitDetails = [];
            if(exit?.mode==='swim')btn.textContent=(destination.mapWater?'Swim → ':'Get out → ')+destination.name+(oneWay?' [One-Way]':'');
            const transport=globalThis.HordeWorldTransport?.label(exit);
            if (!transport && Number(exit?.travelTime) > 0) btn.textContent += ' · ' + Number(exit.travelTime) + ' min';
            if(transport)btn.textContent=transport+' → '+destination.name+(oneWay?' [One-Way]':'');
            if (requirement.unlocked) exitDetails.push('🔓');
            else if (requirement.requiredItem) exitDetails.push(requirement.ok
                ? `${requirement.requiredItem} ready — door opens when you enter`
                : `Requires ${requirement.requiredItem}${requirement.allowCheckUnlock ? ' or a successful check' : ''}`);
            else if (requirement.allowCheckUnlock || exit?.lockState === 'locked') exitDetails.push('Door locked');
            if (travelBlock) exitDetails.push(`Route closed: ${travelBlock.label}`);
            if (access?.allowed === false) exitDetails.push('Access restricted');
            if (unresolvedFare) exitDetails.push(`Fare: ${unresolvedFare}`);
            else if (exit?.fare) exitDetails.push(`Fare: ${exit.fare.amount} ${exit.fare.resourceId}`);
            if (exitDetails.length) {
                if (requirement.unlocked || requirement.requiredItem || requirement.allowCheckUnlock || exit?.lockState === 'locked') {
                    btn.classList.add('world-exit-lock-indicator');
                    if (requirement.unlocked) btn.classList.add('is-unlocked');
                }
                btn.title = exitDetails.join(' · ');
                btn.setAttribute('aria-label', `${btn.textContent}. ${exitDetails.join('. ')}`);
            }
            
            btn.onclick = async () => {
                const movement = await (0, __hordeExtractPorts.travelThroughWorldExit)(sourceWorld, sourceSess, exit, exitIndex);
                if (movement.ok && movement.moved && window.matchMedia('(max-width: 900px)').matches
                    && (0, __hordeExtractPorts.getCurrentWorldSession)() === sourceSess
                    && !document.getElementById('world-status-panel').classList.contains('is-collapsed')) {
                    document.getElementById('world-panel-close').click();
                }
                if (movement.ok && movement.moved && !movement.linkedTurn
                    && (0, __hordeExtractPorts.state).activeWorldId === sourceWorld.id
                    && (0, __hordeExtractPorts.getCurrentWorldSession)() === sourceSess) void (0, __hordeExtractPorts.executeWorldTurn)('look');
            };
            const currentPlayerState = (0, __hordeExtractPorts.normalizePlayerRulesState)(world, sess);
            if (!destination) {
                btn.disabled = true;
                btn.title = 'Broken exit reference — repair it in World Studio';
            } else if (travelBlock) {
                btn.disabled = true;
                const closure = document.createElement('small');
                closure.className = 'world-exit-closure';
                closure.textContent = `Route closed: ${travelBlock.label}`;
                btn.appendChild(closure);
            } else if (access?.allowed === false) {
                btn.disabled = true;
                btn.title = `You do not have access to ${destination.name}.`;
            } else if (!requirement.ok) {
                btn.disabled = true;
                btn.title = requirement.requiredItem
                    ? `Requires ${requirement.requiredItem}${requirement.allowCheckUnlock ? ' or a successful check; describe how you try to open it in chat' : ''}`
                    : 'Locked; describe how you try to open it in chat';
            } else if (unresolvedFare) {
                btn.disabled = true;
                btn.title = 'This World has no rule for paying this route fare yet.';
            } else if (currentPlayerState.status !== 'active') {
                btn.disabled = true;
                btn.title = currentPlayerState.status === 'dead' ? 'Timeline ended' : 'Recover before travelling';
            }
            if (!travelBlock && (btn.disabled || exit?.fare)) {
                const hint = document.createElement('small');
                hint.className = 'world-exit-closure';
                hint.textContent = btn.disabled ? btn.title : exitDetails.join(' · ');
                btn.append(hint);
            }
            routeControls.set(exitIndex,btn);
            exitList.appendChild(btn);
            const mobileExit = btn.cloneNode(true);
            mobileExit.onclick = () => btn.click();
            mobileExits.appendChild(mobileExit);
        });
    }
    if (!exitCount) {
        const emptyExits = document.createElement('span');
        emptyExits.className = 'world-mobile-exits-empty';
        emptyExits.textContent = trip ? (trip.atStop?'Use the ride controls below.':'Doors closed') : 'No connected exits';
        mobileExits.appendChild(emptyExits);
    }
    if (loc && !playView.classList.contains('multiplayer-guest-view')) {
        globalThis.HordeWorldSceneControls.render(__hordeExtractPorts, sourceWorld, sourceSess,
            playWorldView, sess, routeControls);
    } else {
        document.getElementById('world-room-objects').hidden = true;
        const ride=document.getElementById('world-ride');
        if(ride){ride.hidden=true;ride.textContent='';}
        document.getElementById('world-room-quick-actions').replaceChildren();
        document.getElementById('world-room-action-feedback').textContent = '';
    }

    // 4. Inventory & Outfit
    const outfitContent = document.getElementById('world-outfit-content');
    if (outfitContent) {
        const removed = globalThis.HordeWorldActionBinding?.setAside(sess) || [];
        outfitContent.textContent = (sess.outfit || 'Standard attire.') + (removed.length ? ' · Removed and carried: ' + removed.join(', ') : '');
    }

    // Apply studio HUD toggles that previously saved but never took effect
    const ledgerSection = document.getElementById('hud-section-ledger');
    if (ledgerSection) ledgerSection.style.display = (world.hudConfig?.showLedger !== false) ? 'block' : 'none';

    const invList = document.getElementById('world-inventory-list');
    const inventoryTab = document.querySelector('[data-world-status-tab="inventory"]');
    inventoryTab.hidden = !ruleModules.inventory || world.hudConfig?.showInventory === false;
    const filter = document.getElementById('world-item-search');
    const filterKey = JSON.stringify([world.id, sess.id]);
    const allowFilter = sess.inventory.length > 7 && !inventoryTab.hidden;
    if (filter.dataset.session !== filterKey || !allowFilter) filter.value = '';
    filter.dataset.session = filterKey;
    document.getElementById('world-item-filter').hidden = !allowFilter;
    filter.oninput = () => {
        const search = filter.value.toLocaleLowerCase().trim();
        let matches = 0;
        for (const chip of invList.querySelectorAll('.inv-chip')) {
            chip.hidden = !chip.querySelector('.inv-chip-name').textContent.toLocaleLowerCase().includes(search);
            if (!chip.hidden) matches++;
        }
        document.getElementById('world-empty-filter').hidden = !search || matches > 0;
    };
    if (inventoryTab.hidden && __hordeExtractPorts.worldStatusTab === 'inventory') __hordeExtractPorts.setWorldStatusTab('now');
    invList.style.display = inventoryTab.hidden ? 'none' : 'flex';
    invList.innerHTML = '';
    if (!sess.inventory.length) {
        invList.innerHTML = '<div style="color:var(--text-3); font-size:0.8rem;">Inventory empty</div>';
    } else {
        sess.inventory.forEach((item, idx) => {
            const itemName = globalThis.HordeRpgMechanics?.itemName(item) || String(item || 'Item');
            const detail = globalThis.HordeRpgMechanics?.describeModifiers(item) || '';
            const equipped = !!item?.equipped || Object.values(sess.equipment || {}).includes(item?.id);
            const chip = document.createElement('span');
            chip.className = `inv-chip${equipped ? ' equipped' : ''}`;
            chip.innerHTML = `
                <button type="button" class="inv-chip-name" title="${(0, __hordeExtractPorts.escapeHTML)([item?.id ? `World ID: ${item.id}` : '', detail || `Examine ${itemName}`].filter(Boolean).join(' · '))}">${(0, __hordeExtractPorts.escapeHTML)(itemName)}${item?.quantity > 1 ? ` ×${item.quantity}` : ''}</button>
                ${ruleModules.equipment && item?.slot ? `<button class="inv-chip-btn inv-chip-equip" title="${equipped ? 'Unequip' : `Equip in ${(0, __hordeExtractPorts.escapeHTML)(item.slot)}`}">${equipped ? '◆' : '◇'}</button>` : ''}
                <button class="inv-chip-btn" title="Use ${(0, __hordeExtractPorts.escapeHTML)(itemName)}">▶</button>
                <button class="inv-chip-btn inv-chip-drop" title="Prepare drop action for ${(0, __hordeExtractPorts.escapeHTML)(itemName)}">✕</button>
            `;
            for (const button of chip.querySelectorAll('.inv-chip-btn')) {
                const caption = button.classList.contains('inv-chip-equip') ? equipped ? 'Unequip' : 'Equip'
                    : button.classList.contains('inv-chip-drop') ? 'Drop' : 'Use';
                button.type = 'button';
                button.textContent = caption;
                button.setAttribute('aria-label', caption + ' ' + itemName);
            }
            if (detail) {
                const hint = document.createElement('small');
                hint.textContent = detail;
                chip.querySelector('.inv-chip-name').after(hint);
            }
            const inputEl = document.getElementById('world-user-input');
            const sendIntent = (text) => {
                if ((0, __hordeExtractPorts.worldTurnInProgress)) return (0, __hordeExtractPorts.showToast)('The DM is still responding — please wait.', 'info');
                if (inputEl.value.trim()) {
                    const start = inputEl.selectionStart ?? inputEl.value.length;
                    const pad = start && !/\s/.test(inputEl.value[start-1]) ? ' ' : '';
                    inputEl.setRangeText(pad + text + (start < inputEl.value.length ? ' ' : ''), start, start, 'end');
                } else inputEl.value = text;
                inputEl.dispatchEvent(new Event('input'));
                if (window.matchMedia('(max-width: 900px)').matches) document.getElementById('world-panel-close').click();
                inputEl.focus();
            };
            chip.querySelector('.inv-chip-name').onclick = () => sendIntent(`I examine the ${itemName}.`);
            chip.querySelectorAll('.inv-chip-btn:not(.inv-chip-drop):not(.inv-chip-equip)').forEach(button => button.onclick = () => sendIntent(`I use the ${itemName}.`));
            chip.querySelector('.inv-chip-equip')?.addEventListener('click', async () => {
                const sourceItem = sourceSess.inventory?.[idx];
                if (!sourceItem || sourceItem.id !== item.id) {
                    (0, __hordeExtractPorts.showToast)('Inventory changed. Reopen this World view.', 'info');
                    return;
                }
                const binding = globalThis.HordeWorldActionBinding;
                const kind = equipped ? 'remove' : 'wear';
                if (binding.garment(itemName)) {
                    const action = binding.clothing(sourceSess, ruleModules, kind, itemName, sourceItem.id);
                    if (!action || action.id !== sourceItem.id)
                        return (0, __hordeExtractPorts.showToast)('Check this item and your current outfit first.', 'info');
                    await globalThis.HordeWorldSceneControls.execute(__hordeExtractPorts, sourceWorld, sourceSess,
                        { ...action, source:sourceSess.playerLocation });
                    return;
                }
                await (0, __hordeExtractPorts.commitWorldPlayerStateChange)(sourceWorld, sourceSess,
                    () => binding.changeEquipment(sourceSess,sourceItem,!equipped));
            });
            chip.querySelector('.inv-chip-drop').onclick = () =>
                sendIntent(`I put down the ${itemName}.`);
            invList.appendChild(chip);
        });
    }

    filter.oninput();

    // 5. Cast (NPCs Present)
    const presList = document.getElementById('world-present-list');
    presList.innerHTML = '';
    // Audit: Use fresh session reference to avoid stale UI
    const activeSess = (0, __hordeExtractPorts.getCurrentWorldSession)();
    const presentNPCs = (0, __hordeExtractPorts.sessionNpcs)(world, activeSess).filter(ent =>
        activeSess.entityStates[ent.id]?.location === activeSess.playerLocation && (0, __hordeExtractPorts.isNpcActive)(activeSess.entityStates[ent.id]));
    const visiblePeople = globalThis.HordeWorldPlayerView.scene(playWorldView, activeSess).people;

    const nearby = document.getElementById('world-nearby-map');
    if (nearby) {
        nearby.hidden = true;
        nearby.replaceChildren();
        if (loc && globalThis.HordeRoomMap?.preview && !nearby.closest('.multiplayer-guest-view')) {
            try {
                const known = globalThis.HordeWorldPlayerView.map(playWorldView, sess, __hordeExtractPorts.resolveWorldExitTarget);
                const blocked = new Set(knownExits.map(row => row.target.id));
                knownExits.forEach(({target}, i) => {
                    if (!exitList.children[i]?.disabled) blocked.delete(target.id);
                });
                globalThis.HordeRoomMap.preview(nearby, known, loc.id, visiblePeople, trip, blocked);
            } catch (error) {
                console.warn('Local map preview unavailable', error);
            }
        }
    }

    if (visiblePeople.length) {
        visiblePeople.forEach(person => {
            const npc = presentNPCs.find(entry => entry.id === person.id);
            const div = document.createElement('button');
            div.type = 'button';
            div.className = 'world-present-npc';
            div.style.padding = '8px'; div.style.background = 'var(--surface2)'; div.style.borderRadius = '6px';
            div.style.marginBottom = '4px';
            div.style.fontSize = '0.85rem';
            div.style.border = '1px solid var(--border)';
            div.style.borderLeft = '3px solid var(--accent)';
            div.style.cursor = 'pointer';
            div.title = 'Open journal';
            const portrait = activePresentation ? (0, __hordeExtractPorts.worldMediaSource)(world, npc?.visuals?.portraitAssetId) : '';
            if (activePresentation) {
                const initials = person.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
                div.innerHTML = `<span class="world-present-npc-avatar" style="${portrait ? `background-image:url('${(0, __hordeExtractPorts.cssUrl)(portrait)}')` : ''}">${portrait ? '' : (0, __hordeExtractPorts.escapeHTML)(initials)}</span><span>${(0, __hordeExtractPorts.escapeHTML)(person.name)}</span>`;
            } else {
                div.textContent = person.name;
            }
            div.onclick = () => (0, __hordeExtractPorts.openNpcDossier)(person.id);
            div.onmouseenter = () => { div.style.background = 'var(--surface3)'; };
            div.onmouseleave = () => { div.style.background = 'var(--surface2)'; };
            presList.appendChild(div);
            if (!person.knownName && person.reachable && !playView.classList.contains('multiplayer-guest-view')) {
                const ask = document.createElement('button');
                ask.type = 'button';
                ask.className = 'tool-btn world-introduce';
                ask.textContent = 'Ask name';
                ask.setAttribute('aria-label','Ask '+person.name+' for their name');
                ask.onclick = () => {
                    const input = document.getElementById('world-user-input');
                    if (!input.value.trim() && sourceSess === (0, __hordeExtractPorts.getCurrentWorldSession)() && sourceSess.playerLocation===loc.id) {
                        const topic = npc?.dialogueTopics?.find(t=>t.topic==='your name' && t.reply);
                        input.value = topic && world.actionRules?.unified
                            ? 'Ask '+person.name+' about your name'
                            : 'I turn to '+person.name.replace(/^The /,'the ')+'. “Hey, what should I call you?”';
                        input.dispatchEvent(new Event('input',{bubbles:true}));
                    }
                    input.focus();
                };
                const row = document.createElement('div');
                row.className = 'world-stranger-row';
                presList.appendChild(row);
                row.append(div,ask);
            }
        });
    } else {
        presList.innerHTML = '<div style="color:var(--text-3); font-size:0.8rem; padding: 4px;">No one here</div>';
    }

    // Render World Time (Clock Engine)
    if (!sess.turnCount) sess.turnCount = 1;
    const clockDisplay = document.getElementById('world-clock-display');
    const smallClock = document.getElementById('world-mobile-clock');
    document.getElementById('w-hud-adjust-time-btn').disabled = false;
    if (smallClock) smallClock.hidden = !world.hudConfig?.showClock;
    document.getElementById('world-mobile-adjust').hidden = !world.hudConfig?.showClock;
    const timeDetails = document.getElementById('world-time-details');
    document.getElementById('world-conditions').hidden = !world.hudConfig?.showClock;
    const periodDisplay = document.getElementById('world-time-period');
    const clockSection = document.getElementById('hud-section-clock');
    if (clockSection) clockSection.style.display = world.hudConfig?.showClock ? 'block' : 'none';

    if (clockDisplay && world.hudConfig?.showClock) {
        const { days, hours24, mins } = (0, __hordeExtractPorts.getWorldTimeData)(world, sess);
        const ampm = hours24 >= 12 ? 'PM' : 'AM';
        const hours12 = hours24 % 12 || 12;
        
        let timeStr = `${hours12}:${mins.toString().padStart(2, '0')} ${ampm}`;
        if (smallClock) {
            smallClock.textContent = timeStr;
            smallClock.dateTime = String(hours24).padStart(2, '0') + ':' + String(mins).padStart(2, '0');
        }
        const date = globalThis.HordeWorldTime.calendar(world.hudConfig.startDate, days);
        const heading = [date?.date, (date || world.hudConfig?.showDays) && (0, __hordeExtractPorts.getWorldWeekday)(world, days),
            world.hudConfig?.showDays && 'Day ' + days].filter(Boolean);
        clockDisplay.textContent = [...heading, timeStr].join(' • ');
        const period = globalThis.HordeWorldTime.period(hours24);
        periodDisplay.textContent = period;
        timeDetails.textContent = clockDisplay.textContent + ' · ' + period;
        timeDetails.setAttribute('aria-label','Adjust clock · ' + timeDetails.textContent);
        document.getElementById('w-hud-adjust-time-btn').setAttribute('aria-label','Adjust clock · ' + timeDetails.textContent);
        document.getElementById('world-mobile-adjust').setAttribute('aria-label','Adjust clock · ' + timeDetails.textContent);
        if (smallClock) {
            if (date) smallClock.dateTime = date.date + 'T' + smallClock.dateTime;
            smallClock.title = clockDisplay.textContent + ' • ' + period;
            smallClock.setAttribute('aria-label', smallClock.title);
        }
    }

    // Weather display (click to override, Auto to resume the procedural sky)
    const weatherDisplay = document.getElementById('world-weather-display');
    if (weatherDisplay) {
        const cur = (0, __hordeExtractPorts.getWorldWeather)(world, sess);
        weatherDisplay.innerHTML = `${cur.emoji} ${(0, __hordeExtractPorts.escapeHTML)(cur.label)}${sess.weatherOverride ? ' <span style="opacity:0.55; font-size:0.65rem;">(manual)</span>' : ''}`;
        const sky = document.getElementById('world-sky');
        if (sky) {
            sky.hidden = !world.hudConfig?.showClock || playView.classList.contains('multiplayer-guest-view');
            sky.textContent = cur.emoji+' '+cur.label;
        }
        weatherDisplay.tabIndex = 0;
        document.getElementById('world-time-period').title = cur.label;
        weatherDisplay.setAttribute('role', 'button');
        weatherDisplay.setAttribute('aria-label', 'Change weather, currently ' + cur.label + (sess.weatherOverride ? ', manual' : ', automatic'));
        weatherDisplay.onclick = () => {
            weatherDisplay.removeAttribute('role');
            weatherDisplay.removeAttribute('aria-label');
            weatherDisplay.tabIndex = -1;
            weatherDisplay.onclick = null; // don't rebuild while the picker is open
            const sel = document.createElement('select');
            sel.className = 'form-select';
            sel.setAttribute('aria-label','Weather override');
            sel.style.cssText = 'padding:6px;';
            sel.innerHTML = `<option value="">🔄 Auto (shifts with the hours)</option>` +
                (0, __hordeExtractPorts.WORLD_WEATHER_TYPES).map(w => `<option value="${w.id}" ${sess.weatherOverride === w.id ? 'selected' : ''}>${w.emoji} ${w.label}</option>`).join('');
            weatherDisplay.innerHTML = '';
            weatherDisplay.appendChild(sel);
            sel.focus();
            sel.onchange = async () => {
                const weather = sel.value || null;
                await (0, __hordeExtractPorts.commitWorldPlayerStateChange)(sourceWorld, sourceSess, () => {
                    sourceSess.weatherOverride = weather;
                    return true;
                });
            };
            sel.onkeydown = event => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                sel.blur();
                weatherDisplay.focus();
            };
            sel.onblur = () => { if (sel.isConnected) __hordeExtractPorts.renderWorldPlayState(); };
        };
    }

    // Render Quests
    const objective = document.getElementById('world-objective');
    if (objective) {
        objective.hidden = true;
        objective.textContent = '';
    }
    const questList = document.getElementById('world-quest-list');
    const questCount = document.getElementById('quest-count');
    const questSection = document.getElementById('hud-section-quests'); 
    if (questSection) questSection.style.display = (ruleModules.quests && world.hudConfig?.showQuests) ? 'block' : 'none';
    
    if (questList && ruleModules.quests && world.hudConfig?.showQuests) {
        questList.innerHTML = '';
        const activeQuests = sess.quests.filter(quest => quest.status === 'active');
        const resolvedQuests = sess.quests.filter(quest => quest.status !== 'active').slice(-5).reverse();
        if (questCount) questCount.textContent = activeQuests.length;
        if (objective && activeQuests.length) {
            objective.hidden = false;
            objective.textContent = 'Journal  /  ' + activeQuests[0].title +
                (activeQuests.length > 1 ? '  +' + (activeQuests.length - 1) : '');
        }
        
        if (activeQuests.length === 0) {
            questList.innerHTML = '<div style="color:var(--text-3); font-size:0.75rem; font-style:italic;">No active quests.</div>';
        }
        activeQuests.forEach(quest => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'world-card quest-card';
            card.style.borderLeft = '3px solid var(--accent)';
            card.onclick = () => (0, __hordeExtractPorts.openWorldQuestManager)(quest.id);

            const titleRow = document.createElement('div');
            titleRow.className = 'quest-card-title-row';
            const title = document.createElement('div');
            title.className = 'quest-card-title';
            title.textContent = quest.title;
            const progress = document.createElement('span');
            progress.className = 'mini-tag';
            const required = quest.objectives.filter(objective => !objective.optional);
            progress.textContent = required.length
                ? `${required.filter(objective => objective.status === 'completed').length}/${required.length}`
                : 'Active';
            titleRow.append(title, progress);
            card.appendChild(titleRow);

            if (quest.description) {
                const description = document.createElement('div');
                description.className = 'quest-card-description';
                description.textContent = quest.description;
                card.appendChild(description);
            }
            if (quest.giver) {
                const giver = document.createElement('div');
                giver.className = 'quest-card-meta';
                giver.textContent = `From ${quest.giver}`;
                card.appendChild(giver);
            }
            if (quest.objectives.length) {
                const list = document.createElement('div');
                list.className = 'quest-objectives';
                quest.objectives.slice(0, 6).forEach(objective => {
                    const row = document.createElement('div');
                    row.className = `quest-objective-row${objective.status === 'completed' ? ' is-complete' : ''}`;
                    const marker = document.createElement('span');
                    marker.textContent = objective.status === 'completed' ? '✓' : objective.status === 'failed' ? '×' : '○';
                    const label = document.createElement('span');
                    label.textContent = objective.text;
                    const count = document.createElement('span');
                    count.textContent = objective.required > 1 ? `${objective.current}/${objective.required}` : '';
                    row.append(marker, label, count);
                    list.appendChild(row);
                });
                card.appendChild(list);
            }
            const rewardSummary = (0, __hordeExtractPorts.formatQuestRewardSummary)(quest);
            if (rewardSummary) {
                const reward = document.createElement('div');
                reward.className = 'quest-reward-line';
                reward.textContent = `Reward: ${rewardSummary}`;
                card.appendChild(reward);
            }
            questList.appendChild(card);
        });
        if (resolvedQuests.length) {
            const historyLabel = document.createElement('div');
            historyLabel.className = 'quest-history-label';
            historyLabel.textContent = 'Recent history';
            questList.appendChild(historyLabel);
            resolvedQuests.forEach(quest => {
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'quest-history-row';
                row.textContent = `${quest.status === 'completed' ? '✓' : '×'} ${quest.title} · ${quest.status}`;
                row.onclick = () => (0, __hordeExtractPorts.openWorldQuestManager)(quest.id);
                questList.appendChild(row);
            });
        }
    }

    // Secrets Uncovered (auto-hides until the first discovery)
    const secretsSection = document.getElementById('hud-section-secrets');
    const secretsList = document.getElementById('world-secrets-list');
    if (secretsSection && secretsList) {
        const revealed = sess.revealedSecrets || [];
        secretsSection.style.display = revealed.length ? 'block' : 'none';
        const secretCount = document.getElementById('secret-count');
        if (secretCount) secretCount.textContent = revealed.length;
        secretsList.innerHTML = revealed.map(label =>
            `<span class="mini-tag" style="border-color:var(--warning, #F4A261);">🔑 ${(0, __hordeExtractPorts.escapeHTML)(label)}</span>`).join('');
    }

    // Story Threads (open narrative loops the DM registered)
    const threadList = document.getElementById('world-thread-list');
    const threadCount = document.getElementById('thread-count');
    const threadSection = document.getElementById('hud-section-threads');
    if (threadList && threadSection) {
        const openThreads = (sess.threads || []).filter(t => t.status === 'open');
        threadSection.style.display = openThreads.length > 0 ? 'block' : 'none';
        if (threadCount) threadCount.textContent = openThreads.length;
        threadList.innerHTML = '';
        openThreads.forEach(t => {
            const div = document.createElement('div');
            div.className = 'world-card';
            div.style.padding = '8px 12px';
            div.style.fontSize = '0.75rem';
            div.style.borderLeft = '3px solid var(--warning, #FF8C42)';
            div.style.fontStyle = 'italic';
            div.textContent = '🧵 ' + t.text;
            threadList.appendChild(div);
        });
    }

    // Living World: a compact, player-facing window into persistent simulation.
    // Remote information is summarized as developments, not omniscient detail.
    const livingList = document.getElementById('world-living-world-list');
    const livingCount = document.getElementById('living-world-count');
    const livingSection = document.getElementById('hud-section-living-world');
    if (livingSection) livingSection.style.display = ruleModules.livingWorld ? 'block' : 'none';
    if (livingList && ruleModules.livingWorld) {
        livingList.innerHTML = '';
        const cards = [];
        const locState = sess.locationStates[sess.playerLocation];
        if (locState) {
            const controller = sess.factions.find(faction => faction.id === locState.controlFactionId);
            const conditions = (locState.conditions || []).map(condition => condition.label);
            cards.push(`📍 ${conditions.length ? conditions.join(', ') : 'Stable'}${controller ? ` · ${controller.name} controls this area` : ''}`);
        }
        const activeSchedules = ruleModules.schedules
            ? (0, __hordeExtractPorts.sessionNpcs)(world, sess).filter(npc => {
                const override = sess.npcScheduleOverrides?.[npc.id];
                return (Array.isArray(override) && override.length > 0)
                    || (world.hudConfig?.enableSchedules && Array.isArray(npc.schedule) && npc.schedule.length > 0);
            })
            : [];
        if (activeSchedules.length) {
            const moves = sess.livingWorldActivity.scheduleMoves || 0;
            cards.push(`🕒 ${activeSchedules.length} character routine${activeSchedules.length === 1 ? '' : 's'} active${moves ? ` · ${moves} schedule move${moves === 1 ? '' : 's'} this turn` : ''}`);
        }
        const activeGoals = (0, __hordeExtractPorts.sessionNpcs)(world, sess).filter(npc => {
            const npcState = sess.entityStates?.[npc.id];
            return npcState?.goal && npcState.goalStatus === 'active' && npcState.goalAutonomy !== 'paused';
        });
        if (activeGoals.length) {
            const progressed = sess.livingWorldActivity.goals || 0;
            cards.push(`🎯 ${activeGoals.length} autonomous agenda${activeGoals.length === 1 ? '' : 's'} active${progressed ? ` · ${progressed} advanced this turn` : ''}`);
        }
        const upcoming = sess.scheduledEvents.filter(event => event.status === 'scheduled' && event.visibility !== 'hidden' && event.playerVisible !== false)
            .sort((a, b) => (0, __hordeExtractPorts.worldEventMinutesRemaining)(world, sess, a)
                - (0, __hordeExtractPorts.worldEventMinutesRemaining)(world, sess, b))
            .slice(0, 3);
        upcoming.forEach(event => {
            cards.push(`${event.urgent ? '⚠️' : '⏳'} ${event.title} · ${(0, __hordeExtractPorts.describeWorldEventDeadline)(world, sess, event)}`);
        });
        sess.factions.filter(faction => !['defeated', 'disbanded'].includes(faction.status)).slice(0, 3).forEach(faction => {
            cards.push(`⚑ ${faction.name} · reputation ${faction.reputation > 0 ? '+' : ''}${faction.reputation ?? 0} · influence ${faction.influence}${faction.goal ? ` · ${faction.goalProgress}% toward its goal` : ''}`);
        });
        const market = ruleModules.commerce ? sess.economy.markets[sess.playerLocation] : null;
        if (market && Object.keys(market).length) {
            cards.push(`🪙 ${Object.values(market).slice(0, 5).map(stock =>
                `${stock.item} ×${stock.quantity} @ ${stock.price} ${sess.economy.currency}`).join(', ')}`);
        }
        sess.worldNews.filter(news => news.playerVisible !== false).slice(-3).reverse()
            .forEach(news => cards.push(`🗞️ ${news.text}`));
        if ((sess.playstyle.turnsObserved || 0) >= 3 && sess.playstyle.dominant.length) {
            cards.push(`🎭 The DM has noticed: ${sess.playstyle.dominant.join(', ')}`);
        }
        const identity = sess.playerIdentity || {};
        if (identity.role) {
            cards.push(`👤 ${identity.title ? `${identity.title} · ` : ''}${identity.role} · ${identity.socialRank || 'unranked'} · ${identity.legalStatus || 'free'}`);
        }
        if (sess.lifeSeed?.initialized) {
            const home = (0, __hordeExtractPorts.getLocationRef)(world, sess.lifeSeed.homeLocationId);
            const seededPeople = sess.lifeSeed.people || [];
            if (home || seededPeople.length) {
                const household = seededPeople.filter(person =>
                    /parent|guardian|spouse|sibling|child|roommate|household|family/i.test(person.relationship));
                cards.push(`🏠 ${home?.name || 'No fixed home'} · ${household.length ? household.map(person => `${person.name} (${person.relationship})`).join(', ') : `${seededPeople.length} persistent social connections`}`);
            }
        }
        const localSociety = (0, __hordeExtractPorts.getLocalSocietySettlement)(world, sess);
        if (localSociety) {
            cards.push(`🏘️ ${sess.society.season}, Year ${sess.society.year} · ${localSociety.name}: ${localSociety.growth > 3 ? 'growing' : localSociety.growth < -3 ? 'declining' : 'stable'} · security ${localSociety.security} · unrest ${localSociety.unrest}`);
        }
        const activeWars = (sess.society?.conflicts || []).filter(conflict => conflict.status === 'war');
        if (activeWars.length) cards.push(`⚔️ ${activeWars.length} active conflict${activeWars.length === 1 ? '' : 's'} reshaping the world`);
        const lastActivity = sess.livingWorldActivity;
        const hiddenChanges = (lastActivity.factions || 0) + (lastActivity.markets || 0);
        if (hiddenChanges) {
            cards.push(`🌐 ${hiddenChanges} off-screen world change${hiddenChanges === 1 ? '' : 's'} advanced this turn`);
        }
        if (!cards.length) cards.push('🌐 Simulation active — no persistent developments are currently registered.');
        cards.forEach(text => {
            const div = document.createElement('div');
            div.className = 'world-card';
            div.style.padding = '8px 12px';
            div.style.fontSize = '0.75rem';
            div.style.lineHeight = '1.4';
            div.textContent = text;
            livingList.appendChild(div);
        });
        if (livingCount) livingCount.textContent = cards.length;
    }

    const worldInput = document.getElementById('world-user-input');
    const worldSend = document.getElementById('world-send-btn');
    const currentPlayerState = (0, __hordeExtractPorts.normalizePlayerRulesState)(world, sess);
    if (worldInput && worldSend) {
        const ended = currentPlayerState.status === 'dead';
        worldInput.disabled = ended;
        worldSend.disabled = ended;
        worldInput.placeholder = ended
            ? 'Game Over — reroll the fatal turn or start a new timeline.'
            : currentPlayerState.status === 'incapacitated'
                ? 'You are incapacitated. Seek help, surrender, or use something that can restore health...'
                : 'What do you do?...';
    }

    // Update Session Selector
    const sessSelect = document.getElementById('world-session-select');
    if (sessSelect) {
        sessSelect.innerHTML = '';
        inst.sessions.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = s.name;
            opt.selected = s.id === sess.id;
            sessSelect.appendChild(opt);
        });
    }
    const backgroundOverride = document.getElementById('world-background-time-override');
    if (backgroundOverride) {
        const value = sess.settings?.timeAdvancesWhenAway;
        backgroundOverride.value = value === true ? 'on' : value === false ? 'off' : 'inherit';
    }

    // Render World Ledger
    const ledgerContent = document.getElementById('world-ledger-content');
    if (ledgerContent) {
        ledgerContent.textContent = sess.ledger || "No milestones recorded yet.";
    }
    const ledgerStatus = document.getElementById('world-ledger-status');
    if (ledgerStatus) {
        const diagnostic = sess.ledgerDiagnostics || {};
        const sourceLabels = {
            structured: 'structured state',
            tagged: 'DM memory',
            classifier: 'chronicle classifier',
            local: 'local recovery',
            manual: 'manual edit'
        };
        if (diagnostic.status === 'updated') {
            ledgerStatus.textContent = `Last update: turn ${diagnostic.turn || sess.turnCount || 1} · ${sourceLabels[diagnostic.source] || 'automatic'}`;
        } else if (diagnostic.status === 'no_change') {
            ledgerStatus.textContent = `Checked turn ${diagnostic.turn || sess.turnCount || 1} · no lasting canon change detected`;
        } else {
            ledgerStatus.textContent = 'Automatic and manual milestones persist in this timeline.';
        }
    }

    // Preserve the existing transcript DOM. Rebuilding every message for each
    // HUD update was costly on long campaigns and discarded the reader's scroll.
    (0, __hordeExtractPorts.reconcileWorldMessages)(world, sess, requestedPresentation);
    (0, __hordeExtractPorts.renderWorldPeopleDirectory)(world, sess, presentNPCs);
    (0, __hordeExtractPorts.renderWorldHistoryDirectory)(world, sess);
    if ((0, __hordeExtractPorts.worldStatusTab) === 'director' || (0, __hordeExtractPorts.worldStatusTab) === 'debug') (0, __hordeExtractPorts.renderWorldDirectorPanel)(world, sess);

    // Display archive size, not a false estimate of the next provider request.
    // The request builder below reserves output and selects only fitting history.
    const historyChars = (sess.history || []).reduce((sum, message, index) =>
        sum + String(message.text || '').length + (index ? 1 : 0), 0);
    // The label estimates saved story text, not the next provider request.
    // Prompt builders may normalize state; do not run them on a UI refresh.
    const worldText = (world.dmPrompt || '') + (world.authorNote || '')
        + (loc?.description || '') + (sess.ledger || '');
    const totalChars = historyChars + worldText.length;
    const estTokens = Math.ceil(totalChars / 3.5);
    
    const contextBudget = Number(world.contextSize) || 32768;
    const label = document.getElementById('world-context-label');
    if (label) {
        label.textContent = `~${estTokens.toLocaleString()} tokens`;
        const modelId = world.model || (0, __hordeExtractPorts.state).globalSettings.defaultModel;
        const modelWindow = Number((0, __hordeExtractPorts.getTextModelCatalogEntry)?.(modelId)?.context_length);
        const effectiveLimit = Math.min(contextBudget, modelWindow || Infinity);
        label.title = `Approximate saved story size. Context budget ${contextBudget.toLocaleString()} tokens. ${modelWindow ? `Model window ${modelWindow.toLocaleString()} tokens` : 'Model window unknown'}. Effective turn limit ${effectiveLimit.toLocaleString()} tokens, including instructions, tools, and the reply allowance.`;
    }
}

async function renderWorldMap(refresh = false) {
    const world = (0, __hordeExtractPorts.state).worlds.find(w => w.id === (0, __hordeExtractPorts.state).activeWorldId);
    if (!world) return;

    const modal = document.getElementById('map-modal');
    const container = document.getElementById('map-container');
    const routePreview = document.getElementById('world-map-route-preview');
    const opening = modal.classList.contains('hidden');
    if (opening && refresh === true) return;
    if (opening) modal._previousFocus = document.activeElement;
    modal.classList.remove('hidden');
    if (opening || refresh !== true) document.getElementById('close-map-modal').focus();

    try {
        const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
        const view = (0, __hordeExtractPorts.worldForSession)(world, sess);
        const resolveExit = (0, __hordeExtractPorts.resolveWorldExitTarget);
        const known = globalThis.HordeWorldPlayerView.map(view, sess, resolveExit);
        const guest = () => document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view');
        const current = () => !modal.classList.contains('hidden') && __hordeExtractPorts.getCurrentWorldSession() === sess
            && __hordeExtractPorts.state.activeWorldId === world.id;
        const identity = JSON.stringify([world.id, sess.id]);
        if (opening || container._roomView?.identity !== identity || guest())
            container._roomView = { identity, director:false };
        const mapState = container._roomView;
        const director = mapState.director && !guest();
        const clock = __hordeExtractPorts.getWorldTimeData(view, sess);
        const trip=globalThis.HordeWorldTransport?.status(view,sess);
        mapState.time = clock.currentTotalMinutes;
        const people = director ? __hordeExtractPorts.sessionNpcs(view,sess).flatMap(person => {
            const actor = sess.entityStates?.[person.id];
            if (!actor || !__hordeExtractPorts.isNpcActive(actor)) return [];
            return globalThis.HordeRoomPlan.actorMark(person, actor, clock.currentTotalMinutes) || [];
        }) : globalThis.HordeWorldPlayerView.scene(view,sess).people.map(person => ({
            id:person.id, name:person.name, at:sess.playerLocation
        }));
        people.unshift({ id:'@player', name:'You', at:sess.playerLocation, player:true });
        const switchView = guest() ? null : () => {
            if (!current() || guest()) return;
            container._roomView = {identity, director:!director};
            container.dataset.mapMode = 'rooms';
            void renderWorldMap(true);
        };
        document.getElementById('world-player-map-title').textContent = director ? 'Director · full world' : 'Known places';
        routePreview.textContent = director ? 'Director shows hidden places and people. Return to player view to travel.'
            : trip ? (trip.atStop?'Close the map to choose how to leave the stop.':'You can talk to a passenger or wait for the next stop.') : 'Choose a place to preview travel.';
        (0, __hordeExtractPorts.renderSemanticWorldMap)(container, director ? view : known, {
            currentLocationId: sess?.playerLocation || '',
            live: {
                people, director, switchView, state:mapState, trip, currentLocationId:sess.playerLocation,
                time: String(clock.hours24).padStart(2,'0') + ':' + String(clock.mins).padStart(2,'0'),
                requirement: entry => {
                    const block = __hordeExtractPorts.worldLocationTravelBlock(sess,entry.to.id);
                    if (block) return {ok:false,closure:block.label || 'Closed'};
                    if (__hordeExtractPorts.worldActorEntryPermission?.(view,sess,'player',entry.to.id)?.allowed===false)
                        return {ok:false,closure:'Access restricted'};
                    return __hordeExtractPorts.worldExitRequirement(sess,entry.exit,entry.from.id,'',view);
                },
                wait: guest() || !globalThis.HordeWorldSceneControls?.execute ? null : async () => {
                    if (!current() || guest() || mapState.waiting) return;
                    mapState.waiting = true;
                    try {
                        const result = await globalThis.HordeWorldSceneControls.execute(__hordeExtractPorts, world, sess,
                            {kind:'wait', minutes:1, source:sess.playerLocation});
                        if (!current()) return;
                        if (result?.ok && mapState.time === clock.currentTotalMinutes) void renderWorldMap(true);
                        else if (!result?.ok) routePreview.textContent = result?.message || 'Unable to advance the clock.';
                    } finally { mapState.waiting = false; }
                }
            },
            onNodeSelect: node => {
                if (director || !current()) return;
                routePreview.replaceChildren();
                if(trip){routePreview.textContent=trip.direction;return;}
                if (node.id === sess.playerLocation) {
                    routePreview.textContent = 'You are here.';
                    return;
                }
                const path = (0, __hordeExtractPorts.findWorldTravelPath)(known, sess.playerLocation, node.id,
                    { session: sess, explicitOnly: true });
                if (!path || path.length < 2) {
                    routePreview.textContent = `No open route to ${node.location.name} through known places. Check the exits for any locked paths.`;
                    return;
                }
                const places = path.map(id => known.locations.find(place => place.id === id));
                const preview = document.createElement('span');
                const minutes = (0, __hordeExtractPorts.getWorldPathTravelTime)(known, path, sess);
                preview.textContent = `${places.map(place => place.name).join(' → ')}${minutes ? ` · ${minutes} min` : ''}`;
                routePreview.append(preview);
                const original = view.locations.find(place => place.id === sess.playerLocation);
                const options = globalThis.HordeWorldPlayerView.allowedExits(view, sess, original, resolveExit);
                const exit = options.find(option => option.target.id === path[1]
                    && (0, __hordeExtractPorts.worldExitRequirement)(sess, option.exit, original.id, '', view).ok);
                if (!exit || document.getElementById('world-play-view').classList.contains('multiplayer-guest-view')) return;
                const travel = document.createElement('button');
                travel.type = 'button';
                travel.className = 'tool-btn';
                const mode=exit.exit?.mode==='swim' ? (exit.target.mapWater?'Swim':'Get out') : globalThis.HordeWorldTransport?.label(exit.exit);
                travel.textContent = mode ? mode+' → '+places[1].name : `Travel to ${places[1].name}`;
                travel.onclick = async () => {
                    if ((0, __hordeExtractPorts.getCurrentWorldSession)() !== sess
                        || sess.playerLocation !== path[0]) return;
                    travel.disabled = true;
                    const result = world.actionRules?.unified && globalThis.HordeWorldSceneControls?.execute
                        ? await globalThis.HordeWorldSceneControls.execute(__hordeExtractPorts, world, sess, {
                            kind: 'travel', locationId: path[1], source: path[0], exitIndex: exit.index })
                        : await (0, __hordeExtractPorts.travelThroughWorldExit)(world, sess, exit.exit, exit.index);
                    if (result?.moved) document.getElementById('close-map-modal').click();
                    else travel.disabled = false;
                };
                routePreview.append(travel);
            }
        });
    } catch (err) {
        container.replaceChildren();
        const error = document.createElement('div');
        error.className = 'error';
        error.textContent = `Map Generation Error: ${err.message}`;
        container.appendChild(error);
        console.error(err);
    }
}

function worldPlayReadProjection(world, sess) {
    const clone = value => (0, __hordeExtractPorts.safeJsonClone)(value);
    return {
        world: {
            ...world,
            hudConfig: clone(world.hudConfig || {}),
            gameRules: clone(world.gameRules || {}),
            presentation: clone(world.presentation || {}),
            mediaAssets: Array.isArray(world.mediaAssets) ? world.mediaAssets.slice() : []
        },
        sess: {
            ...sess,
            playerState: clone(sess.playerState || {}),
            inventory: clone(sess.inventory || []),
            equipment: clone(sess.equipment || {}),
            checkHistory: clone(sess.checkHistory || []),
            quests: clone(sess.quests || []),
            worldClock: sess.worldClock ? clone(sess.worldClock) : null,
            playerStats: sess.playerStats || {},
            entityStates: sess.entityStates || {},
            locationStates: sess.locationStates || {},
            npcScheduleOverrides: sess.npcScheduleOverrides || {},
            scheduledEvents: Array.isArray(sess.scheduledEvents) ? sess.scheduledEvents : [],
            factions: Array.isArray(sess.factions) ? sess.factions : [],
            worldNews: Array.isArray(sess.worldNews) ? sess.worldNews : [],
            threads: Array.isArray(sess.threads) ? sess.threads : [],
            revealedSecrets: Array.isArray(sess.revealedSecrets) ? sess.revealedSecrets : [],
            economy: { ...(sess.economy || {}), markets: sess.economy?.markets || {} },
            livingWorldActivity: sess.livingWorldActivity || {},
            playstyle: { ...(sess.playstyle || {}), dominant: sess.playstyle?.dominant || [] }
        }
    };
}

function playWorldLocationBgm(world, sess) {
    if ((0, __hordeExtractPorts.state).view !== 'worldPlay' || (0, __hordeExtractPorts.state).activeWorldId !== world?.id
        || (0, __hordeExtractPorts.getCurrentWorldSession)()?.id !== sess?.id) return;
    const locationId = sess.playerLocation;
    const location = (world.locations || []).find(item => item.id === locationId);
    const room = location?.mapType === 'room' ? location : null;
    const place = room
        ? (world.locations || []).find(item => item.id === room.parentLocationId)
        : location;
    const regionId = location?.regionId || place?.regionId;
    const region = (world.regions || []).find(item => item.id === regionId);
    import('../bgm-player.js').then(module => {
        if ((0, __hordeExtractPorts.state).view === 'worldPlay' && (0, __hordeExtractPorts.state).activeWorldId === world.id
            && (0, __hordeExtractPorts.getCurrentWorldSession)()?.id === sess.id
            && (0, __hordeExtractPorts.getCurrentWorldSession)()?.playerLocation === locationId) {
            module.setBgmMuted((0, __hordeExtractPorts.state).globalSettings.worldAudioMuted === true);
            module.playForLocation(room, place, world, region);
        }
    }).catch(error => console.warn('World BGM could not load:', error));
}

function openWorldQuestManager(questId = '') {
    const world = (0, __hordeExtractPorts.state).worlds.find(item => item.id === (0, __hordeExtractPorts.state).activeWorldId);
    const sess = (0, __hordeExtractPorts.getCurrentWorldSession)();
    const modal = document.getElementById('world-quest-modal-overlay');
    if (!world || !sess || !modal) return;
    (0, __hordeExtractPorts.normalizeQuestState)(world, sess);
    const quest = questId ? (0, __hordeExtractPorts.findSessionQuest)(sess, questId) : null;
    const engineTracked = !!quest?.objectives.some(objective => objective.type === 'interactable_state');
    const canUpdateManualProgress = !!quest?.objectives.some(objective => objective.type === 'manual');
    document.getElementById('m-quest-id').value = quest?.id || '';
    document.getElementById('m-quest-title').value = quest?.title || '';
    document.getElementById('m-quest-description').value = quest?.description || '';
    document.getElementById('m-quest-giver').value = quest?.giver || '';
    document.getElementById('m-quest-status').value = quest?.status || 'active';
    document.getElementById('m-quest-objective').value = '';
    ['m-quest-title', 'm-quest-description', 'm-quest-giver', 'm-quest-status', 'm-quest-objective'].forEach(id => {
        document.getElementById(id).disabled = engineTracked;
    });
    document.getElementById('delete-world-quest-btn').style.visibility = quest && !engineTracked ? 'visible' : 'hidden';
    document.getElementById('save-world-quest-btn').classList.toggle('hidden', engineTracked && !canUpdateManualProgress);
    document.getElementById('cancel-world-quest-btn').textContent = engineTracked && !canUpdateManualProgress ? 'Close' : 'Cancel';
    const rewardItemsInput = document.getElementById('m-quest-reward-items');
    const rewardStatsInput = document.getElementById('m-quest-reward-stats');
    rewardItemsInput.value = quest?.rewards?.items?.join(', ') || '';
    rewardStatsInput.value = Object.entries(quest?.rewards?.stats || {})
        .map(([key, value]) => `${key}: ${value}`).join(', ');
    rewardItemsInput.disabled = engineTracked || !!quest?.rewardsGranted;
    rewardStatsInput.disabled = engineTracked || !!quest?.rewardsGranted;

    const objectives = document.getElementById('m-quest-objectives');
    objectives.innerHTML = '';
    if (!quest?.objectives?.length) {
        objectives.textContent = 'No structured objectives yet.';
    } else {
        quest.objectives.forEach(objective => {
            const row = document.createElement('div');
            row.className = 'quest-manager-objective';
            const label = document.createElement('div');
            const marker = objective.status === 'completed' ? '✓' : objective.status === 'failed' ? '×' : '○';
            label.textContent = `${marker} ${objective.text}`;
            row.appendChild(label);
            if (objective.type === 'manual') {
                const select = document.createElement('select');
                select.className = 'form-select m-quest-objective-status';
                select.dataset.objectiveId = objective.id;
                ['active', 'completed', 'failed'].forEach(status => {
                    const option = document.createElement('option');
                    option.value = status;
                    option.textContent = status[0].toUpperCase() + status.slice(1);
                    option.selected = objective.status === status;
                    select.appendChild(option);
                });
                row.appendChild(select);
            } else {
                const stateLabel = document.createElement('div');
                stateLabel.className = 'quest-manager-objective-state';
                stateLabel.textContent = objective.type === 'interactable_state'
                    ? `${objective.current}/${objective.required} · Tracked from the object’s state`
                    : `${objective.current}/${objective.required} · ${objective.type} · automatic`;
                row.appendChild(stateLabel);
            }
            objectives.appendChild(row);
        });
    }
    const rewardSummary = quest ? (0, __hordeExtractPorts.formatQuestRewardSummary)(quest) : '';
    document.getElementById('m-quest-rewards').textContent = rewardSummary
        ? `${rewardSummary}${quest.rewardReceipt ? `\n${quest.rewardsGranted ? 'Granted' : 'Pending'}: ${quest.rewardReceipt}` : ''}`
        : 'No material reward declared.';
    modal.classList.remove('hidden');
    document.getElementById(engineTracked ? 'cancel-world-quest-btn' : 'm-quest-title').focus();
}
return { setupWorldPlayLogic, submitSceneAction: () => globalThis.HordeWorldSceneControls.submit(__hordeExtractPorts),
    executeSceneAction: (world, session, action) => globalThis.HordeWorldSceneControls.execute(__hordeExtractPorts, world, session, action), renderWorldPlayState, renderWorldMap, worldPlayReadProjection, playWorldLocationBgm, openWorldQuestManager };
}
__hordeExtractRoot.HordeWorldPlayUi = { create };
})(globalThis);
