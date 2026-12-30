/* Living Worlds: builder-ui. Existing implementation relocated; application bindings are live ports. */
(function (root) {
function create(ports) {
function setupWorldBuilderModelControl() {
    const searchWorld = document.getElementById('w-builder-model-search');
    if (searchWorld) {
        const defaultWorldModel = ports.state.editingWorld?.model || ports.state.globalSettings.defaultModel || '';
        searchWorld.value = defaultWorldModel;
        const updateWorldBuilderCapability = () => (0, ports.verifyModelCapabilities)(
            ports.openRouterModels.find(model => model.id === searchWorld.value.trim()) || null, 'w-');
        searchWorld.oninput = updateWorldBuilderCapability;
        searchWorld.onchange = updateWorldBuilderCapability;
        updateWorldBuilderCapability();
    }
}

function setupWorldBuilderActions() {
    const btnGenWorld = document.getElementById('w-builder-generate-btn');
    if (btnGenWorld) {
        btnGenWorld.onclick = async () => {
            const promptText = document.getElementById('w-builder-prompt').value.trim();
            if (!promptText) return (0, ports.showToast)("Please input a creative prompt dump first.", "error");

            if (!(0, ports.hasApiCredentials)()) return (0, ports.showToast)(`API Key is missing. Add your ${(0, ports.cloudProviderName)()} key in Settings.`, "error");

            const modelId = document.getElementById('w-builder-model-search').value.trim() || String(ports.state.editingWorld?.model || ports.state.globalSettings.defaultModel || '').trim();
            if (!modelId) return (0, ports.showToast)('Select a generator model or set a default text model in Settings.', 'error');

            btnGenWorld.disabled = true;
            globalThis.HordeTinyBrain3?.observe('editor', promptText);
            btnGenWorld.textContent = "⚡ Constructing Universe...";
            document.getElementById('w-builder-preview-box').classList.add('hidden');
            document.getElementById('w-builder-recovery-box').classList.add('hidden');
            
            const wDiagnosticEl = document.getElementById('w-builder-error-diagnostic');
            if (wDiagnosticEl) {
                wDiagnosticEl.classList.add('hidden');
                wDiagnosticEl.innerHTML = '';
            }
            
            const progressBox = document.getElementById('w-builder-progress-box');
            progressBox.classList.remove('hidden');
            const codeOutput = document.getElementById('w-builder-code-output');
            codeOutput.classList.remove('hidden');
            codeOutput.textContent = '';

            (0, ports.setBuilderStep)('w-step-analyze', 'active');
            (0, ports.setBuilderStep)('w-step-locations', 'pending');
            (0, ports.setBuilderStep)('w-step-entities', 'pending');
            (0, ports.setBuilderStep)('w-step-lore', 'pending');
            (0, ports.setBuilderStep)('w-step-finalize', 'pending');

            const systemPrompt = `[SYSTEM MANDATE]
You are the Horde World Architect. Your sole function is to take the user's creative prompt and compile it into a single, fully structured JSON world object.

The output MUST be a single JSON object. Do not include any chat preamble, greeting, or conversational filler. Output only the JSON.

SCHEMA SPECIFICATION:
{
  "name": "World Name",
  "description": "A short, engaging description of the world setting.",
  "dmPrompt": "An extensive system prompt/persona for the Dungeon Master, detailing their narrative tone, rules of simulation, and interaction guidelines. Keep narration descriptive, sensory, and reactive.",
  "authorNote": "A brief style directive injected at a deep level to influence the AI narration style.",
  "locations": [
    {
      "id": "loc_unique_id",
      "name": "Location Name",
      "region": "Optional Region/Area Name",
      "regionId": "existing region ID when extending a world",
      "parentLocationId": "containing building/floor ID when this is a room",
      "mapType": "region|building|outdoor|room|area|route|transit",
      "description": "Vivid sensory description of what a player sees, hears, and smells upon arrival.",
      "appearance": "Specific visual layout and features",
      "items": ["Objects permanently or initially present here"],
      "access": {"default":"open","npcs":{"existing_person_id":"deny"},"factions":{"existing_faction_id":"allow"}},
      "exits": [{"targetLocationId":"existing_or_generated_location_id","text":"to Location Name B","travelTime":5,"mode":"walk","isOneWay":false,"lockState":"unlocked"}],
      "secrets": []
    }
  ],
  "regions": [{"id":"reg_unique_id","name":"Region Name","description":"..."}],
  "entities": [
    {
      "id": "ent_unique_id",
      "name": "Entity Name",
      "type": "npc" | "item",
      "startLocation": "existing or generated location ID where an NPC starts",
      "homeLocation": "optional existing or generated home location ID for an NPC",
      "locationId": "existing or generated location ID for an item only",
      "description": "Vivid description of the NPC or item, outlining behavior, dialogue style, or item attributes."
    }
  ],
  "factions": [{"id":"fac_unique_id","name":"Faction Name","description":"..."}],
  "lorebook": [
    {
      "keyword": "A key term (magic, faction, event, place, etc.)",
      "text": "Detailed information, rules, or legends about this key term."
    }
  ]
}

CRITICAL STRUCTURAL RULE:
When extending the open world in Horde Studio, the existing world index below is canon. Reuse exact existing IDs and never create duplicates. The user's brief may explicitly request changing existing canon: in that case update the matching record rather than adding a duplicate, and return the full revised values for every changed field. Preserve unrelated authored fields and all world data not represented in your output. Every exit target must resolve to an existing or generated location. Routes are bidirectional unless the fiction makes them one-way. Default access is open to everyone. Add an explicit person/faction denial only when the brief or canon clearly requires it; individual person rules override faction rules. Doors may be locked without inventing keys or required items. Set appearance, items, access and lockState only when supported by the request or supplied world canon. For an entirely new world without an existing index, create a coherent map and cast.

Respond ONLY with a valid JSON block.`;

            let timerInterval;
            let fullText = '';
            try {
                setTimeout(() => (0, ports.setBuilderStep)('w-step-analyze', 'success'), 1200);
                setTimeout(() => (0, ports.setBuilderStep)('w-step-locations', 'active'), 1300);

                const requestBody = {
                    model: modelId,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: `USER BRIEF:\n${promptText}\n\nEXISTING HORDE WORLD CANON (authoritative; preserve and reuse exact IDs when extending):\n${ports.state.editingWorld ? (0, ports.worldArchitectIndex)(ports.state.editingWorld) : 'No existing world is being edited. Create a new world.'}` }
                    ],
                    temperature: 0.7,
                    stream: true
                };

                const matchingModel = ports.openRouterModels.find(m => m.id === modelId);
                if (matchingModel && matchingModel.supported_parameters?.includes('response_format')) {
                    requestBody.response_format = { type: 'json_object' };
                }

                const response = await fetch((0, ports.apiBase)() + '/chat/completions', {
                    method: 'POST',
                    headers: {
                        ...(0, ports.authHeaders)(),
                        'Content-Type': 'application/json',
                        ...(0, ports.attributionHeaders)()
                    },
                    body: JSON.stringify(requestBody)
                });

                if (!response.ok) {
                    const errData = await response.json().catch(() => ({}));
                    throw new Error(errData.error?.message || response.statusText);
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let stepTimer = 0;

                timerInterval = setInterval(() => {
                    stepTimer++;
                    if (stepTimer === 6) {
                        (0, ports.setBuilderStep)('w-step-locations', 'success');
                        (0, ports.setBuilderStep)('w-step-entities', 'active');
                    } else if (stepTimer === 12) {
                        (0, ports.setBuilderStep)('w-step-entities', 'success');
                        (0, ports.setBuilderStep)('w-step-lore', 'active');
                    } else if (stepTimer === 18) {
                        (0, ports.setBuilderStep)('w-step-lore', 'success');
                        (0, ports.setBuilderStep)('w-step-finalize', 'active');
                    }
                }, 1000);

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    
                    const chunk = decoder.decode(value, { stream: true });
                    const lines = chunk.split('\n');
                    
                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            const dataStr = line.slice(6).trim();
                            if (dataStr === '[DONE]') break;
                            
                            try {
                                const parsed = JSON.parse(dataStr);
                                const token = parsed.choices[0]?.delta?.content || '';
                                fullText += token;
                                codeOutput.textContent = fullText;
                                codeOutput.scrollTop = codeOutput.scrollHeight;
                            } catch (e) {}
                        }
                    }
                }

                clearInterval(timerInterval);

                (0, ports.setBuilderStep)('w-step-locations', 'success');
                (0, ports.setBuilderStep)('w-step-entities', 'success');
                (0, ports.setBuilderStep)('w-step-lore', 'success');
                (0, ports.setBuilderStep)('w-step-finalize', 'active');

                const parsedWorld = (0, ports.normalizeBuilderEntityLocations)(
                    (0, ports.validateWorldData)((0, ports.extractJSON)(fullText), 'Generated world'), ports.state.editingWorld);
                (0, ports.setBuilderStep)('w-step-finalize', 'success');
                
                ports.state.generatedWorld = parsedWorld;

                const warningList = (0, ports.validateWorldPathways)(parsedWorld);
                const warningContainer = document.getElementById('w-builder-warning-container');
                if (warningContainer) {
                    warningContainer.innerHTML = '';
                    if (warningList.length > 0) {
                        warningContainer.innerHTML = `
                            <div class="builder-warning-box">
                                <span>⚠️ Pathway Check: ${warningList.length} warning(s) found. Exits will still connect in simulation.</span>
                            </div>
                        `;
                        console.warn("World Generator Path Warnings:", warningList);
                    }
                }

                document.getElementById('w-preview-identity').textContent = `${parsedWorld.name || 'Unnamed'} — ${parsedWorld.description || 'No description'}`;
                document.getElementById('w-preview-locations-count').textContent = `${parsedWorld.locations?.length || 0} locations`;
                document.getElementById('w-preview-entities-count').textContent = `${parsedWorld.entities?.length || 0} items/NPCs`;
                document.getElementById('w-preview-lore-count').textContent = `${parsedWorld.lorebook?.length || 0} entries`;

                progressBox.classList.add('hidden');
                document.getElementById('w-builder-preview-box').classList.remove('hidden');
                (0, ports.showToast)("Universe created successfully!", "success");

            } catch (err) {
                if (timerInterval) clearInterval(timerInterval);
                console.error("AI Generation Error:", err);
                (0, ports.showToast)("Building failed: " + err.message, "error");
                codeOutput.textContent += `\n\n[ERROR]: ${err.message}`;
                
                // Activate recovery box if we have a generated response
                if (fullText) {
                    const recoveryBox = document.getElementById('w-builder-recovery-box');
                    const recoveryTextarea = document.getElementById('w-builder-recovery-textarea');
                    if (recoveryBox && recoveryTextarea) {
                        recoveryBox.classList.remove('hidden');
                        recoveryTextarea.value = fullText;
                        codeOutput.scrollTop = codeOutput.scrollHeight;
                        (0, ports.displayJSONErrorDiagnostic)('w-', fullText, err.message);
                    }
                }
            } finally {
                btnGenWorld.disabled = false;
                btnGenWorld.textContent = "✨ Build World";
            }
        };
    }

    const btnApplyWorld = document.getElementById('w-builder-apply-btn');
    if (btnApplyWorld) {
        btnApplyWorld.onclick = async () => {
            if (!ports.state.generatedWorld) return;
            
            const g = ports.state.generatedWorld;
            const current = ports.state.editingWorld;
            
            // This action is an explicit full replacement of authored world
            // canon. Keep only identity and local runtime/save metadata.
            const replacement = (0, ports.safeJsonClone)(g);
            const preserve = ['id', 'createdAt'];
            preserve.forEach(key => { if (current[key] !== undefined) replacement[key] = (0, ports.safeJsonClone)(current[key]); });
            replacement.authoringRevision = (Number(current.authoringRevision) || 0) + 1;
            Object.keys(current).forEach(key => { if (!(key in replacement)) delete current[key]; });
            Object.assign(current, replacement);
            globalThis.HordeWorldLore?.generate(current);

            (0, ports.openWorldStudio)();

            const basicsTab = document.querySelector('.world-studio-tab[data-tab="w-basics"]');
            if (basicsTab) basicsTab.click();

            await (0, ports.saveWorld)();
            (0, ports.showToast)("AI World settings applied successfully!", "success");
        };
    }

    const btnMergeWorld = document.getElementById('w-builder-merge-btn');
    if (btnMergeWorld) {
        btnMergeWorld.onclick = async () => {
            if (!ports.state.generatedWorld) return;
            
            const g = ports.state.generatedWorld;
            const current = ports.state.editingWorld;

            current.regions ||= []; current.locations ||= []; current.entities ||= []; current.factions ||= []; current.lorebook ||= [];
            const uniqueId = (items, preferred, prefix, name) => {
                const base = String(preferred || `${prefix}_${(0, ports.worldDirectorySlug)(name, prefix)}`).slice(0, 100);
                if (!items.some(item => item.id === base)) return base;
                let suffix = 2; while (items.some(item => item.id === `${base}_${suffix}`)) suffix++;
                return `${base}_${suffix}`;
            };
            const sameRecord = (items, item) => items.find(existing => existing.id === item.id
                || String(existing.name || '').trim().toLowerCase() === String(item.name || '').trim().toLowerCase());
            const overwriteRecord = (target, incoming, exclusions = []) => {
                const excluded = new Set(['id', ...exclusions]);
                Object.entries(incoming).forEach(([key, value]) => { if (!excluded.has(key)) target[key] = (0, ports.safeJsonClone)(value); });
            };
            const regionIds = new Map();
            (g.regions || []).forEach(incoming => {
                const existing = sameRecord(current.regions, incoming);
                if (existing) { regionIds.set(incoming.id, existing.id); overwriteRecord(existing, incoming, ['access']); return; }
                const copy = (0, ports.safeJsonClone)(incoming); copy.id = uniqueId(current.regions, copy.id, 'reg', copy.name);
                regionIds.set(incoming.id, copy.id); current.regions.push(copy);
            });
            const locationIds = new Map();
            (g.locations || []).forEach(incoming => {
                const existing = sameRecord(current.locations, incoming);
                if (existing) { locationIds.set(incoming.id, existing.id); overwriteRecord(existing, incoming); return; }
                const copy = (0, ports.safeJsonClone)(incoming); copy.id = uniqueId(current.locations, copy.id, 'loc', copy.name);
                locationIds.set(incoming.id, copy.id); current.locations.push(copy);
            });
            const factionIds = new Map();
            (g.factions || []).forEach(incoming => {
                const existing = sameRecord(current.factions, incoming);
                if (existing) { factionIds.set(incoming.id, existing.id); overwriteRecord(existing, incoming); return; }
                const copy = (0, ports.safeJsonClone)(incoming); copy.id = uniqueId(current.factions, copy.id, 'fac', copy.name);
                factionIds.set(incoming.id, copy.id); current.factions.push(copy);
            });
            const entityIds = new Map();
            (g.entities || []).forEach(incoming => {
                const existing = sameRecord(current.entities, incoming);
                if (existing && existing.type === incoming.type) {
                    entityIds.set(incoming.id, existing.id);
                    const previousStart = existing.startLocation;
                    const previousHome = existing.homeLocation;
                    overwriteRecord(existing, incoming);
                    // A legacy builder locationId is a fallback, not an
                    // instruction to erase a creator's explicit placement.
                    if (incoming.type === 'npc' && incoming.locationId
                        && incoming.startLocation === incoming.locationId && previousStart)
                        existing.startLocation = previousStart;
                    if (incoming.type === 'npc' && !incoming.homeLocation && previousHome)
                        existing.homeLocation = previousHome;
                    return;
                }
                const copy = (0, ports.safeJsonClone)(incoming);
                copy.id = uniqueId(current.entities, copy.id, copy.type === 'item' ? 'item' : 'ent', copy.name);
                if (locationIds.has(copy.startLocation)) copy.startLocation = locationIds.get(copy.startLocation);
                if (locationIds.has(copy.homeLocation)) copy.homeLocation = locationIds.get(copy.homeLocation);
                if (locationIds.has(copy.locationId)) copy.locationId = locationIds.get(copy.locationId);
                if (locationIds.has(copy.location)) copy.location = locationIds.get(copy.location);
                if (factionIds.has(copy.factionId)) copy.factionId = factionIds.get(copy.factionId);
                if (Array.isArray(copy.factionIds)) copy.factionIds = copy.factionIds.map(id => factionIds.get(id) || id);
                if (Array.isArray(copy.schedule)) copy.schedule = copy.schedule.map(block => ({ ...block, locationId: locationIds.get(block.locationId) || block.locationId }));
                entityIds.set(incoming.id, copy.id); current.entities.push(copy);
            });
            (g.regions || []).forEach(incoming => {
                const target = current.regions.find(item => item.id === regionIds.get(incoming.id));
                if (!target || !incoming.access) return;
                target.access = (0, ports.safeJsonClone)(incoming.access);
                for (const bucket of ['npcs', 'factions']) {
                    const idMap = bucket === 'factions' ? factionIds : entityIds;
                    target.access[bucket] = Object.fromEntries(Object.entries(target.access[bucket] || {})
                        .map(([id, decision]) => [idMap.get(id) || id, decision]));
                }
            });
            (g.locations || []).forEach(incoming => {
                const target = current.locations.find(item => item.id === locationIds.get(incoming.id));
                if (!target) return;
                // Matched records now take the builder's authored values;
                // runtime additions outside these authored fields are kept.
                if (incoming.description !== undefined) target.description = incoming.description;
                if (incoming.appearance !== undefined || incoming.visualDescription !== undefined) {
                    target.appearance = incoming.appearance || incoming.visualDescription;
                }
                if (incoming.items !== undefined || incoming.contents !== undefined) {
                    target.items = [...new Set([...(incoming.items || incoming.contents || [])]
                        .map(item => typeof item === 'string' ? item : item?.name || item?.id).filter(Boolean))];
                }
                if (incoming.access) target.access = (0, ports.safeJsonClone)(incoming.access);
                if (incoming.access && target.access) {
                    for (const bucket of ['npcs', 'factions']) {
                        const idMap = bucket === 'factions' ? factionIds : entityIds;
                        target.access[bucket] = Object.fromEntries(Object.entries(target.access[bucket] || {})
                            .map(([id, decision]) => [idMap.get(id) || id, decision]));
                    }
                }
                if (target.access && incoming.access) {
                    for (const bucket of ['npcs', 'factions']) {
                        target.access[bucket] ||= {};
                        const idMap = bucket === 'factions' ? factionIds : entityIds;
                        Object.entries(incoming.access[bucket] || {}).forEach(([id, decision]) => {
                            const mappedId = idMap.get(id) || id;
                            if (target.access[bucket][mappedId] == null) target.access[bucket][mappedId] = decision;
                        });
                    }
                }
                if (incoming.regionId) target.regionId = regionIds.get(incoming.regionId) || incoming.regionId;
                if (incoming.parentLocationId) target.parentLocationId = locationIds.get(incoming.parentLocationId) || incoming.parentLocationId;
                if (incoming.mapType) target.mapType = incoming.mapType;
                if (Array.isArray(incoming.exits)) target.exits = incoming.exits.map(exit => {
                    if (typeof exit === 'string') return exit;
                    const copy = (0, ports.safeJsonClone)(exit);
                    if (locationIds.has(copy.targetLocationId)) copy.targetLocationId = locationIds.get(copy.targetLocationId);
                    return copy;
                });
            });

            (g.entities || []).forEach(incoming => {
                const target = current.entities.find(item => item.id === entityIds.get(incoming.id));
                if (!target) return;
                for (const key of ['startLocation', 'homeLocation', 'locationId', 'location']) {
                    if (locationIds.has(target[key])) target[key] = locationIds.get(target[key]);
                }
                for (const key of ['factionId']) if (factionIds.has(target[key])) target[key] = factionIds.get(target[key]);
                for (const key of ['factionIds', 'groupIds']) if (Array.isArray(target[key])) target[key] = target[key].map(id => factionIds.get(id) || id);
                if (Array.isArray(target.schedule)) target.schedule = target.schedule.map(block => ({
                    ...block, locationId: locationIds.get(block.locationId) || block.locationId
                }));
            });

            const currentLoreByKeyword = new Map((current.lorebook || []).map(entry => [String(entry.keyword || '').trim().toLowerCase(), entry]));
            (g.lorebook || []).forEach(newL => {
                const key = String(newL.keyword || '').trim().toLowerCase();
                const existing = currentLoreByKeyword.get(key);
                if (existing) overwriteRecord(existing, newL);
                else { const copy = (0, ports.safeJsonClone)(newL); current.lorebook.push(copy); currentLoreByKeyword.set(key, copy); }
            });

            globalThis.HordeMapEditor?.merge(current, g.mapLayout, locationIds);
            globalThis.HordeWorldLore?.generate(current);

            (0, ports.openWorldStudio)();

            const locsTab = document.querySelector('.world-studio-tab[data-tab="w-locations"]');
            if (locsTab) locsTab.click();

            await (0, ports.saveWorld)();
            (0, ports.showToast)("New region, NPCs, and lore merged successfully!", "success");
        };
    }
}

function setupWorldBuilderRecovery() {
    const btnWRecoveryReparse = document.getElementById('w-builder-recovery-reparse-btn');
    if (btnWRecoveryReparse) {
        btnWRecoveryReparse.onclick = () => {
            const rawText = document.getElementById('w-builder-recovery-textarea').value.trim();
            try {
                const parsedWorld = (0, ports.normalizeBuilderEntityLocations)(
                    (0, ports.validateWorldData)((0, ports.extractJSON)(rawText), 'Generated world'), ports.state.editingWorld);
                ports.state.generatedWorld = parsedWorld;
                
                const warningList = (0, ports.validateWorldPathways)(parsedWorld);
                const warningContainer = document.getElementById('w-builder-warning-container');
                if (warningContainer) {
                    warningContainer.innerHTML = '';
                    if (warningList.length > 0) {
                        warningContainer.innerHTML = `
                            <div class="builder-warning-box">
                                <span>⚠️ Pathway Check: ${warningList.length} warning(s) found. Exits will still connect in simulation.</span>
                            </div>
                        `;
                    }
                }

                document.getElementById('w-preview-identity').textContent = `${parsedWorld.name || 'Unnamed'} — ${parsedWorld.description || 'No description'}`;
                document.getElementById('w-preview-locations-count').textContent = `${parsedWorld.locations?.length || 0} locations`;
                document.getElementById('w-preview-entities-count').textContent = `${parsedWorld.entities?.length || 0} items/NPCs`;
                document.getElementById('w-preview-lore-count').textContent = `${parsedWorld.lorebook?.length || 0} entries`;

                document.getElementById('w-builder-progress-box').classList.add('hidden');
                document.getElementById('w-builder-recovery-box').classList.add('hidden');
                document.getElementById('w-builder-preview-box').classList.remove('hidden');
                
                const wDiagnosticEl = document.getElementById('w-builder-error-diagnostic');
                if (wDiagnosticEl) {
                    wDiagnosticEl.classList.add('hidden');
                    wDiagnosticEl.innerHTML = '';
                }
                
                (0, ports.showToast)("Universe repaired and parsed successfully!", "success");
            } catch (err) {
                console.error("Manual Reparse Error:", err);
                (0, ports.showToast)("Reparsing failed: " + err.message, "error");
                (0, ports.displayJSONErrorDiagnostic)('w-', rawText, err.message);
            }
        };
    }
}
return {
    setupWorldBuilderModelControl,
    setupWorldBuilderActions,
    setupWorldBuilderRecovery
};
}
const api = Object.freeze({ create });
root.HordeWorldEditorBuilderUi = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
