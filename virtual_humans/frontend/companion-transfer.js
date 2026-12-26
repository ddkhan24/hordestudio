/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
function validateCompanionData(value, label = 'Virtual Human') {
    (0, __hordeExtractPorts__.requirePlainObject)(value, label);
    (0, __hordeExtractPorts__.requireString)(value.name, `${label} name`, { max: 300 });
    (0, __hordeExtractPorts__.requireSafeId)(value.id, `${label} id`, { optional: true });
    ['profilePhoto', 'basePhoto'].forEach(key =>
        (0, __hordeExtractPorts__.requireString)(value[key], `${label} ${key}`, { optional: true, max: 20_000_000 }));
    ['appearance', 'personality', 'backstory', 'occupation', 'socialWorld', 'textingStyle',
        'values', 'contradictions', 'vulnerabilities', 'relationshipStyle', 'habits',
        'routine', 'privateLife', 'relationshipContext', 'textProvider', 'model', 'imageSource', 'imageModel',
        'mcpImageTool', 'ttsModel'].forEach(key =>
            (0, __hordeExtractPorts__.requireString)(value[key], `${label} ${key}`, { optional: true, max: 100_000 }));
    if (value.mcpImageArguments !== undefined) {
        (0, __hordeExtractPorts__.requirePlainObject)(value.mcpImageArguments, `${label} MCP image arguments`);
    }
    if (value.lifeProfile !== undefined) {
        (0, __hordeExtractPorts__.requirePlainObject)(value.lifeProfile, `${label} Active Life`);
        ['places', 'socialCircle', 'wardrobe', 'weeklySchedule'].forEach(key =>
            (0, __hordeExtractPorts__.requireArray)(value.lifeProfile[key], `${label} Active Life ${key}`, { optional: true, max: 1000 }));
    }
    if (value.embodimentProfile !== undefined) {
        (0, __hordeExtractPorts__.requirePlainObject)(value.embodimentProfile, `${label} body and access profile`);
        (0, __hordeExtractPorts__.requireArray)(value.embodimentProfile.modules, `${label} body and access modules`, { optional: true, max: 40 });
        if (value.embodimentProfile.details !== undefined) (0, __hordeExtractPorts__.requirePlainObject)(value.embodimentProfile.details, `${label} body and access details`);
    }
    if (value.cognitionProfile !== undefined) {
        (0, __hordeExtractPorts__.requirePlainObject)(value.cognitionProfile, `${label} cognition profile`);
        if (value.cognitionProfile.axes !== undefined) (0, __hordeExtractPorts__.requirePlainObject)(value.cognitionProfile.axes, `${label} cognitive dimensions`);
        if (value.cognitionProfile.details !== undefined) (0, __hordeExtractPorts__.requirePlainObject)(value.cognitionProfile.details, `${label} cognition details`);
    }
    ['lifeEvents', 'commitments', 'trauma'].forEach(key =>
        (0, __hordeExtractPorts__.requireArray)(value[key], `${label} ${key}`, { optional: true, max: 5000 }));
    if (value.memory !== undefined) {
        (0, __hordeExtractPorts__.requirePlainObject)(value.memory, `${label} memory`);
        (0, __hordeExtractPorts__.requireArray)(value.memory.longTerm, `${label} long-term memory`, { optional: true, max: 5000 });
    }
    return (0, __hordeExtractPorts__.safeJsonClone)(value);
}

function validateCompanionArchiveData(value) {
    (0, __hordeExtractPorts__.requirePlainObject)(value, 'Virtual Human archive');
    if (value._format !== 'horde-studio-virtual-human') {
        throw new Error('Not a Horde Studio Virtual Human archive');
    }
    if (![1, 2, 3].includes(value._version)) {
        throw new Error(`Unsupported Virtual Human archive version: ${value._version ?? 'missing'}`);
    }
    const companion = (0, __hordeExtractPorts__.validateCompanionData)(value.companion, 'Archived Virtual Human');
    const kind = value._version === 3 && value._kind === 'portable-human'
        ? 'portable-human'
        : value._version === 1 ? 'legacy-personal-archive' : 'character-template';
    // v1 was a personal archive, v2 was a clean character, and v3 makes the
    // distinction explicit. A character-template may never smuggle lived
    // timelines across the import boundary.
    const timelines = value._version === 1 || kind === 'portable-human'
        ? (0, __hordeExtractPorts__.validateCompanionTimelineStoreData)(value.timelines || {}, 'Archived Virtual Human timelines')
        : { activeSessionId: '', sessions: [] };
    const media = { videos: [] };
    const vh2ServiceArchives=kind==='portable-human'?(value.vh2ServiceArchives||[]):[];
    HordeHumanPackage.validateLifeArchives(vh2ServiceArchives);
    if(kind==='portable-human'&&(timelines.sessions||[]).some(t=>[t.vh2?.worldId,t.vh2?.archiveWorldId].filter(Boolean).some(id=>!vh2ServiceArchives.some(a=>a.worldId===id))))throw Error('This older export is missing its saved VH2 life. Export Full Portable Human again from the original installation.');
    if (value._version === 3 && value.media !== undefined) {
        (0, __hordeExtractPorts__.requirePlainObject)(value.media, 'Archived Virtual Human media');
        (0, __hordeExtractPorts__.requireArray)(value.media.videos, 'Archived Virtual Human videos', { optional: true, max: 500 });
        media.videos = (value.media.videos || []).map((entry, index) => {
            (0, __hordeExtractPorts__.requirePlainObject)(entry, `Archived video ${index + 1}`);
            (0, __hordeExtractPorts__.requireSafeId)(entry.id, `Archived video ${index + 1} id`);
            if(!(entry.data instanceof Blob))(0, __hordeExtractPorts__.requireString)(entry.data, `Archived video ${index + 1} data`, { max: 350_000_000 });
            if (!(entry.data instanceof Blob ? entry.data.type.startsWith('video/') && entry.data.size<=1024*1024*1024 : /^data:video\/[a-z0-9.+-]+;base64,/i.test(entry.data))) {
                throw new Error(`Archived video ${index + 1} is not embedded video data`);
            }
            return { id: entry.id, data: entry.data };
        });
    }
    return {
        _format: value._format,
        _version: value._version,
        _kind: kind,
        _exportedAt: typeof value._exportedAt === 'string' ? value._exportedAt.slice(0, 100) : '',
        companion,
        timelines,
        media,
        vh2ServiceArchives
    };
}

function portableCompanionTimelineState(source) {
    const copy = (0, __hordeExtractPorts__.safeJsonClone)(source || {});
    const stores = Array.isArray(copy.sessions) ? [copy] : Object.values(copy);
    for (const store of stores) {
        for (const timeline of store?.sessions || []) {
            if (!timeline.vh2) continue;
            // A backup contains a paused portable life, not a pointer or
            // credential that silently reconnects to somebody's server.
            delete timeline.vh2.hostId;
            delete timeline.vh2.handoffId;
            delete timeline.vh2.assetUrls;
            delete timeline.vh2.localMirrorRevision;
            delete timeline.vh2.localMirrorSavedAt;
            delete timeline.vh2.localMirrorError;
            delete timeline.vh2.localMirrorAttemptedAt;
            timeline.vh2.running = false;
            timeline.vh2.autoReplies = false;
            timeline.vh2.outbox = [];
        }
    }
    return copy;
}

function buildCompanionShareData(companion, nowMs = Date.now()) {
    if (!companion) throw new Error('No Virtual Human selected');
    const shareable = (0, __hordeExtractPorts__.normalizeCompanion)((0, __hordeExtractPorts__.safeJsonClone)(companion));
    // Character sharing carries authored identity, inner life, model/media
    // configuration and the generated Active Life blueprint. Everything
    // learned or experienced in conversation starts fresh for the recipient.
    (0, __hordeExtractPorts__.applyCompanionRuntime)(shareable, (0, __hordeExtractPorts__.freshCompanionRuntime)(shareable, nowMs));
    return (0, __hordeExtractPorts__.safeJsonClone)(shareable);
}

function companionArchiveLifeSetup(link) {
    const setup = (0, __hordeExtractPorts__.safeJsonClone)(link.executableSetup || {});
    const known = new Set((link.setupProfile?.socialCircle || []).map(person => person.id));
    // An introduced resident is now in the known cast. Re-registering the same
    // person as an unknown resident would create a conflicting second identity.
    if (setup.population?.residents) setup.population.residents = setup.population.residents.filter(person => !known.has(person.id));
    const participants = new Set([...known, ...(setup.population?.residents || []).map(person => person.id)]);
    const places = new Set((link.setupProfile?.places || []).map(place => place.id));
    setup.peopleLives = (setup.peopleLives || []).map(row => {
        const actor = link.people?.actors?.[row.personId];
        if (!participants.has(row.personId)) throw Error('Export stopped: independent person '+row.personId+' is missing from the character’s cast or population.');
        if (!actor) return row;
        const initialPlaceId = actor.placeId || actor.journey?.from || actor.policy?.homePlaceId;
        if (!places.has(initialPlaceId) || !Number.isFinite(actor.balance) || actor.balance < 0) throw Error('Export stopped: independent person '+row.personId+' needs a saved starting place and balance.');
        return {...row, initialPlaceId, startingBalance: actor.balance};
    });
    return setup;
}

function companionArchiveFileName(name) {
    const stem = String(name || 'virtual_human').trim()
        .replace(/[^A-Za-z0-9._-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 100) || 'virtual_human';
    return `${stem}.horde_human`;
}

function closeCompanionExportModal() {
    const overlay = document.getElementById('companion-export-overlay');
    overlay?.classList.add('hidden');
    overlay?.setAttribute('aria-hidden', 'true');
    __hordeExtractPorts__.companionExportTargetId = '';
}

function exportCompanionArchive(companionId = (0, __hordeExtractPorts__.state).editingCompanionId || (0, __hordeExtractPorts__.state).activeCompanionId) {
    const companion = (0, __hordeExtractPorts__.getCompanion)(companionId);
    if (!companion) return (0, __hordeExtractPorts__.showToast)('No Virtual Human selected to export.', 'error');
    __hordeExtractPorts__.companionExportTargetId = companion.id;
    const title = document.getElementById('companion-export-title');
    const copy = document.getElementById('companion-export-copy');
    if (title) title.textContent = `Export ${companion.name || 'Virtual Human'}`;
    if (copy) copy.textContent = 'Choose a clean shareable template or preserve this person exactly as they are now.';
    const overlay = document.getElementById('companion-export-overlay');
    overlay?.classList.remove('hidden');
    overlay?.setAttribute('aria-hidden', 'false');
}

async function downloadCompanionArchive(kind) {
    const companion = (0, __hordeExtractPorts__.getCompanion)((0, __hordeExtractPorts__.companionExportTargetId));
    if (!companion) return (0, __hordeExtractPorts__.showToast)('No Virtual Human selected to export.', 'error');
    const progress = document.getElementById('companion-export-progress');
    const buttons = ['export-companion-template-btn','export-companion-portable-btn','export-companion-json-btn'].map(id => document.getElementById(id));
    progress?.classList.remove('hidden');
    buttons.forEach(button => { if (button) button.disabled = true; });
    let payload, blob;
    try {
        if(progress)progress.textContent='Collecting character, life and media…';
        const editable = kind === 'editable-json';
        payload = await (0, __hordeExtractPorts__.buildCompanionArchivePayload)(companion, editable ? 'character-template' : kind, Date.now(), !editable);
        blob = editable ? new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'}) : await HordeHumanPackage.pack(payload,text=>{if(progress)progress.textContent=text;});
    } catch (error) {
        console.error('Virtual Human export failed:', error);
        if(typeof vhRecordIssue==='function')vhRecordIssue('Export character',error);
        (0, __hordeExtractPorts__.showToast)(`Virtual Human export failed: ${error.message}`, 'error');
        return;
    } finally {
        progress?.classList.add('hidden');
        buttons.forEach(button => { if (button) button.disabled = false; });
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = (0, __hordeExtractPorts__.companionArchiveFileName)(`${companion.name}${kind === 'portable-human' ? '_portable' : '_template'}`)+(kind === 'editable-json' ? '.json' : '.zip');
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    (0, __hordeExtractPorts__.closeCompanionExportModal)();
    const warningCount = payload._mediaWarnings?.length || 0;
    (0, __hordeExtractPorts__.showToast)(kind === 'portable-human'
        ? `Exported ${companion.name || 'this Virtual Human'} with timelines, social life and media${warningCount ? ` (${warningCount} external item${warningCount === 1 ? '' : 's'} remained linked)` : ''}.`
        : `Exported a clean template of ${companion.name || 'this Virtual Human'} with authored starter media.`, warningCount ? 'info' : 'success');
}

function restoreCompanionArchive(rawArchive, nowMs = Date.now(), reservedId = '') {
    const archive = (0, __hordeExtractPorts__.validateCompanionArchiveData)(rawArchive);
    const sourceId = archive.companion.id || 'imported';
    const companionId=reservedId||(0, __hordeExtractPorts__.freshCompanionId)();
    if(!/^[A-Za-z0-9_-]{1,100}$/.test(companionId)||(0, __hordeExtractPorts__.state).companions.some(item=>item.id===companionId))throw Error('This imported character already exists.');
    const companion = (0, __hordeExtractPorts__.normalizeCompanion)({
        ...archive.companion,
        id: companionId
    });
    if (archive._version === 2 || (archive._version === 3 && archive._kind === 'character-template')) {
        (0, __hordeExtractPorts__.applyCompanionRuntime)(companion, (0, __hordeExtractPorts__.freshCompanionRuntime)(companion, nowMs));
    }
    const sourceSessions = Array.isArray(archive.timelines.sessions)
        ? archive.timelines.sessions : [];
    const sessionIdMap = new Map();
    const sessions = sourceSessions.map((source, index) => {
        const nextId = 'vh_timeline_'+crypto.randomUUID();
        if(!sessionIdMap.has(source.id))sessionIdMap.set(source.id, nextId);
        return (0, __hordeExtractPorts__.normalizeCompanionTimeline)({ ...source, id: nextId }, companion);
    });
    if (!sessions.length) {
        sessions.push((0, __hordeExtractPorts__.normalizeCompanionTimeline)({
            name: 'Main Timeline',
            runtime: (0, __hordeExtractPorts__.captureCompanionRuntime)(companion),
            messages: []
        }, companion));
    }
    const requestedActiveId = sessionIdMap.get(archive.timelines.activeSessionId);
    const activeSessionId = sessions.some(session => session.id === requestedActiveId)
        ? requestedActiveId : sessions[0].id;
    (0, __hordeExtractPorts__.state).companions.unshift(companion);
    (0, __hordeExtractPorts__.state).companionTimelines[companion.id] = { activeSessionId, sessions };
    const active = sessions.find(session => session.id === activeSessionId) || sessions[0];
    (0, __hordeExtractPorts__.applyCompanionRuntime)(companion, active.runtime);
    (0, __hordeExtractPorts__.state).companionThreads[companion.id] = active.messages;
    (0, __hordeExtractPorts__.state).editingCompanionId = companion.id;
    return companion;
}

async function importCompanionArchiveData(rawArchive){
    const archive=(0, __hordeExtractPorts__.validateCompanionArchiveData)(rawArchive);
    const hash=await (0, __hordeExtractPorts__.humanArchiveFingerprint)(archive);
    const recoveryKey='vh-character-import:'+hash;
    const pending=await (0, __hordeExtractPorts__.HordeDB).get(recoveryKey)||{companionId:(0, __hordeExtractPorts__.freshCompanionId)(),importId:crypto.randomUUID()};
    await (0, __hordeExtractPorts__.HordeDB).set(recoveryKey,pending);
    const recovered=(0, __hordeExtractPorts__.getCompanion)(pending.companionId);
    if(recovered){
        const sessions=(0, __hordeExtractPorts__.state).companionTimelines?.[recovered.id]?.sessions||[];
        const originalWorlds=new Set(archive.vh2ServiceArchives.map(a=>a.worldId));
        if(sessions.length&&sessions.every(t=>!t.vh2?.importPending&&(!t.vh2?.worldId||!originalWorlds.has(t.vh2.worldId)))){
            // Browser save finished before the durable receipt was cleared.
            await (0, __hordeExtractPorts__.HordeDB).set(recoveryKey,null);return recovered;
        }
        // A browser autosave retained the incomplete import. The receipt owns
        // this ID; rebuilding its projection reuses the same service import.
        (0, __hordeExtractPorts__.deleteCompanion)(recovered.id);
    }
    const previousEditing=(0, __hordeExtractPorts__.state).editingCompanionId;
    const companion=(0, __hordeExtractPorts__.restoreCompanionArchive)(archive,Date.now(),pending.companionId);
    const sessions=(0, __hordeExtractPorts__.state).companionTimelines[companion.id].sessions;
    for(const session of sessions)if(session.vh2){session.vh2.importPending=true;session.vh2.outbox=[];session.vh2.running=false;}
    try{
        await (0, __hordeExtractPorts__.hydrateCompanionArchiveMedia)(companion,archive.media);
        if(archive.vh2ServiceArchives.length){
            const upload=await HordeHumanPackage.lifeUpload({archives:archive.vh2ServiceArchives,companionId:companion.id,importId:pending.importId});
            const result=await (0, __hordeExtractPorts__.mcpBridgeRequest)('/vh2/character/restore',{method:'POST',body:upload,timeoutMs:120000});
            for(const session of sessions){
                if(!session.vh2?.worldId)continue;
                const restored=result.worlds.find(w=>w.sourceWorldId===session.vh2.worldId);if(!restored)throw Error('Imported life mapping was not returned. Retry this file to recover the same import.');
                const persona=session.vh2.conversationPersonaId||session.vh2.canonicalPersonaId||session.personaId;
                const originalArchiveId=session.vh2.archiveWorldId;
                const archived=originalArchiveId?result.worlds.find(w=>w.sourceWorldId===originalArchiveId):restored;
                if(originalArchiveId&&!archived)throw Error('Imported archived-life mapping was not returned. Retry this file to recover the same import.');
                const canonicalWorldId=restored.canonicalWorldId||restored.worldId;
                session.vh2={worldId:canonicalWorldId,...(archived.worldId!==canonicalWorldId?{archiveWorldId:archived.worldId}:{}),conversationPersonaId:restored.personaMap?.[persona]||persona,outbox:[],running:false,autoReplies:false,error:'',revision:0};
                session.messages=[];
                for(const job of session.runtime.videoJobs||[])if(['queued','submitting','generating','downloading'].includes(job.status)){job.status='unknown';job.error='Imported unfinished generation. Check the original provider result before retrying.';}
            }
        }
        const active=(0, __hordeExtractPorts__.getActiveCompanionTimeline)(companion.id);(0, __hordeExtractPorts__.applyCompanionRuntime)(companion,active.runtime);(0, __hordeExtractPorts__.state).companionThreads[companion.id]=active.messages;
        await (0, __hordeExtractPorts__.saveState)();await (0, __hordeExtractPorts__.HordeDB).set(recoveryKey,null);return companion;
    }catch(error){
        (0, __hordeExtractPorts__.deleteCompanion)(companion.id);(0, __hordeExtractPorts__.state).editingCompanionId=previousEditing;
        throw error;
    }
}

async function humanArchiveFingerprint(archive){
    let large=false;
    async function compact(value){
        if(value instanceof Blob||typeof value==='string'&&value.length>1024*1024){large=true;const bytes=value instanceof Blob?await value.arrayBuffer():new TextEncoder().encode(value);return {$sha256:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join(''),type:value instanceof Blob?value.type:'string'};}
        if(Array.isArray(value))return Promise.all(value.map(compact));
        if(value&&typeof value==='object'){const out={};for(const [k,v]of Object.entries(value))out[k]=await compact(v);return out;}return value;
    }
    const small=await compact(archive),text=JSON.stringify(large?small:archive);
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(b=>b.toString(16).padStart(2,'0')).join('');
}

async function importCompanionArchiveFile(file) {
    if(!file)return;
    try{
        const magic=new Uint8Array(await file.slice(0,4).arrayBuffer()),isZip=magic[0]===80&&magic[1]===75;
        if(!isZip&&file.size>512*1024*1024)throw Error('This legacy JSON archive exceeds 512 MB. Export a ZIP package from the original installation.');
        (0, __hordeExtractPorts__.showToast)('Reading character package…','info');
        const raw=isZip?await HordeHumanPackage.unpack(file):JSON.parse(await file.text());
        const companion=await (0, __hordeExtractPorts__.importCompanionArchiveData)(raw);
        (0, __hordeExtractPorts__.renderCompanionsGrid)();(0, __hordeExtractPorts__.openCompanionStudio)(companion.id);(0, __hordeExtractPorts__.switchView)('companionStudio');
        (0, __hordeExtractPorts__.showToast)(`Imported ${companion.name||'Virtual Human'} as a separate copy.`,'success');
    }catch(error){console.error('Virtual Human import failed:',error);if(typeof vhRecordIssue==='function')vhRecordIssue('Import character',error);(0, __hordeExtractPorts__.showToast)('Virtual Human import failed: '+error.message,'error');}
}
return { validateCompanionData, validateCompanionArchiveData, portableCompanionTimelineState, buildCompanionShareData, companionArchiveLifeSetup, companionArchiveFileName, closeCompanionExportModal, exportCompanionArchive, downloadCompanionArchive, restoreCompanionArchive, importCompanionArchiveData, humanArchiveFingerprint, importCompanionArchiveFile };
}
__hordeExtractRoot__.HordeCompanionTransfer = { create };
})(globalThis);
