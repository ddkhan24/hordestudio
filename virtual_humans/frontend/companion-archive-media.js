/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
async function portableMediaSource(source, expectedPrefix, warnings) {
    const value = String(source || '').trim();
    if (!value) return '';
    if (value.startsWith(`data:${expectedPrefix}/`)) return value;
    try {
        const response = await fetch(value);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        if (!blob.type.startsWith(`${expectedPrefix}/`)) throw new Error(`received ${blob.type || 'unknown media'}`);
        return await (0, __hordeExtractPorts_.blobToDataUrl)(blob);
    } catch (error) {
        warnings.push(`${expectedPrefix} media could not be embedded (${error.message || error})`);
        return value;
    }
}

async function embedCompanionArchiveMedia(companion, timelines, binary = false) {
    const warnings = [];
    const imageCache = new Map();
    const videoCache = new Map();
    const videos = [];
    const embedImageField = async (holder, key) => {
        if (!holder?.[key]) return;
        const source = String(holder[key]);
        if (!imageCache.has(source)) imageCache.set(source, (0, __hordeExtractPorts_.portableMediaSource)(source, 'image', warnings));
        holder[key] = await imageCache.get(source);
    };
    const embedPostList = async posts => {
        for (const post of Array.isArray(posts) ? posts : []) await embedImageField(post, 'photo');
    };
    const embedVideoJob = async job => {
        if (!job) return;
        await embedImageField(job, 'poster');
        const key = job.assetId ? `asset:${job.assetId}`
            : job.bundledSrc ? `bundled:${job.bundledSrc}`
                : job.outputUrl ? `url:${job.outputUrl}` : '';
        if (!key) return;
        if (!videoCache.has(key)) {
            videoCache.set(key, (async () => {
                try {
                    let blob = job.assetId ? await (0, __hordeExtractPorts_.HordeDB).get(`companionVideoAsset:${job.assetId}`) : null;
                    if (!(blob instanceof Blob)) {
                        const source = job.bundledSrc || job.outputUrl;
                        const response = await fetch(source);
                        if (!response.ok) throw new Error(`HTTP ${response.status}`);
                        blob = await response.blob();
                    }
                    if (!blob.type.startsWith('video/')) throw new Error(`received ${blob.type || 'unknown media'}`);
                    const id = `video_${videos.length + 1}`;
                    videos.push({ id, data: binary ? blob : await (0, __hordeExtractPorts_.blobToDataUrl)(blob) });
                    return id;
                } catch (error) {
                    warnings.push(`clip could not be embedded (${error.message || error})`);
                    return '';
                }
            })());
        }
        const mediaId = await videoCache.get(key);
        if (!mediaId) return;
        job.archiveMediaId = mediaId;
        job.assetId = '';
        job.outputUrl = '';
        job.bundledSrc = '';
    };
    const embedRuntime = async runtime => {
        if (!runtime) return;
        await embedPostList(runtime.socialPosts);
        for (const job of Array.isArray(runtime.videoJobs) ? runtime.videoJobs : []) await embedVideoJob(job);
    };

    await embedImageField(companion, 'profilePhoto');
    await embedImageField(companion, 'basePhoto');
    for (const place of [...(companion.photoLocations || []),...(companion.lifeProfile?.places || []),...(companion.lifeProfile?.world?.items || [])]) await embedImageField(place, 'photo');
    await embedPostList(companion.startingSocialPosts);
    await embedPostList(companion.startingGallery);
    for(const ref of companion.startingReferences||[])await embedImageField(ref,'image');
    await embedPostList(companion.socialPosts);
    for (const job of Array.isArray(companion.startingVideoClips) ? companion.startingVideoClips : []) await embedVideoJob(job);
    for (const job of Array.isArray(companion.videoJobs) ? companion.videoJobs : []) await embedVideoJob(job);
    for (const timeline of Array.isArray(timelines?.sessions) ? timelines.sessions : []) {
        await embedRuntime(timeline.runtime);
        for (const message of Array.isArray(timeline.messages) ? timeline.messages : []) {
            await embedImageField(message, 'photo');
            if (message.audio) message.audio = await (0, __hordeExtractPorts_.portableMediaSource)(message.audio, 'audio', warnings);
        }
    }
    return { videos, warnings: [...new Set(warnings)] };
}

async function buildCompanionArchivePayload(companion, kind = 'character-template', nowMs = Date.now(), binary = false) {
    if (!companion) throw new Error('No Virtual Human selected');
    const portable = kind === 'portable-human';
    const live=(0, __hordeExtractPorts_.getActiveCompanionTimeline)(companion.id);
    // Export is observational: refresh the service projection without sending
    // an unrelated queued command or changing provider configuration.
    if(live?.vh2?.worldId && typeof vh2Poll==='function')await vh2Poll(companion,live,{force:true,throwOnError:true,readOnly:true});
    if (portable) (0, __hordeExtractPorts_.persistCompanionRuntime)(companion);
    let archivedCompanion = portable
        ? (0, __hordeExtractPorts_.safeJsonClone)((0, __hordeExtractPorts_.normalizeCompanion)(companion))
        : (0, __hordeExtractPorts_.buildCompanionShareData)(companion, nowMs);
    const sourceTimelines = portable ? (0, __hordeExtractPorts_.ensureCompanionTimelineStore)(companion.id) : { activeSessionId: '', sessions: [] };
    const timelines = portable
        ? (0, __hordeExtractPorts_.portableCompanionTimelineState)(sourceTimelines)
        : { activeSessionId: '', sessions: [] };
    if(live?.vh2?.worldId){
        if(live.vh2.setupProfile){archivedCompanion.lifeProfile=(0, __hordeExtractPorts_.safeJsonClone)(live.vh2.setupProfile);archivedCompanion.lifeSetupPolicies=(0, __hordeExtractPorts_.companionArchiveLifeSetup)(live.vh2);archivedCompanion.lifeStyleProfiles=(0, __hordeExtractPorts_.safeJsonClone)(live.vh2.closet?.styles||[]);}
        if(!portable){
            archivedCompanion=(0, __hordeExtractPorts_.buildCompanionShareData)(archivedCompanion,nowMs);archivedCompanion.startingReferences=[];
            for(const entry of live.vh2.bible?.entries||[]){
                if(!['approved','pending'].includes(entry.status)||!entry.assetId)continue;
                if(typeof vh2EnsureAssetUrls==='function')await vh2EnsureAssetUrls(live,[entry.assetId]);
                const response=await fetch(vh2PhotoAssetUrl(live.vh2.worldId,entry.assetId,live));
                if(!response.ok)throw Error('Export stopped: missing reference '+entry.label+'.');
                const image=await (0, __hordeExtractPorts_.blobToDataUrl)(await response.blob());
                archivedCompanion.startingReferences.push({id:entry.id,role:entry.role,entityId:entry.entityId,label:entry.label,tags:entry.tags,status:entry.status,image});
            }
        }
    }
    const vh2ServiceArchives=[];
    for(const worldId of new Set((sourceTimelines.sessions||[]).flatMap(t=>[t.vh2?.worldId,t.vh2?.archiveWorldId]).filter(Boolean))){
        const owner=(sourceTimelines.sessions||[]).find(t=>t.vh2?.worldId===worldId||t.vh2?.archiveWorldId===worldId)||live;
        const response=typeof vh2Fetch==='function'
            ? await vh2Fetch(owner,'/vh2/backup?worldId='+encodeURIComponent(worldId))
            : await fetch((0, __hordeExtractPorts_.mcpBridgeBase)()+'/vh2/backup?worldId='+encodeURIComponent(worldId));
        if(!response.ok){let detail;try{detail=(await response.json()).error;}catch(_){}throw Error('Life backup failed: '+(detail||'HTTP '+response.status)+'. No incomplete package was downloaded.');}
        const blob=await response.blob();if(binary)vh2ServiceArchives.push({worldId,data:blob});else{const source=await (0, __hordeExtractPorts_.blobToDataUrl)(blob);vh2ServiceArchives.push({worldId,data:source.slice(source.indexOf(',')+1)});}
        HordeHumanPackage.validateLifeArchives(vh2ServiceArchives);
    }
    const media = await (0, __hordeExtractPorts_.embedCompanionArchiveMedia)(archivedCompanion, timelines, binary);
    if(media.warnings.length)throw Error('Export stopped because media could not be embedded: '+media.warnings.join('; ')+'. Repair the missing media and export again.');
    return {
        _format: 'horde-studio-virtual-human',
        _version: 3,
        _kind: portable ? 'portable-human' : 'character-template',
        _exportedAt: new Date().toISOString(),
        companion: archivedCompanion,
        ...(portable ? { timelines } : {}),
        ...(vh2ServiceArchives.length?{vh2ServiceArchives}:{}),
        ...(media.videos.length ? { media: { videos: media.videos } } : {}),
        ...(media.warnings.length ? { _mediaWarnings: media.warnings } : {})
    };
}

async function hydrateCompanionArchiveMedia(companion, media) {
    const entries = Array.isArray(media?.videos) ? media.videos : [];
    if (!entries.length) return;
    const assetIds = new Map();
    for (const entry of entries) {
        const blob = entry.data instanceof Blob ? entry.data : (0, __hordeExtractPorts_.dataUrlToBlob)(entry.data);
        // livingId truncates long values. Put uniqueness first so importing
        // several clips cannot overwrite them under one long companion ID.
        const assetId = livingId('vh_video_asset', `${Date.now()}|${Math.random()}|${entry.id}`);
        await (0, __hordeExtractPorts_.HordeDB).set(`companionVideoAsset:${assetId}`, blob);
        assetIds.set(entry.id, assetId);
    }
    const hydrateJobs = jobs => (Array.isArray(jobs) ? jobs : []).forEach(job => {
        const assetId = assetIds.get(job.archiveMediaId);
        if (!assetId) return;
        job.assetId = assetId;
        job.archiveMediaId = '';
        job.outputUrl = '';
        job.bundledSrc = '';
    });
    hydrateJobs(companion.startingVideoClips);
    hydrateJobs(companion.videoJobs);
    const store = (0, __hordeExtractPorts_.state).companionTimelines[companion.id];
    (store?.sessions || []).forEach(timeline => hydrateJobs(timeline.runtime?.videoJobs));
    const active = (0, __hordeExtractPorts_.getActiveCompanionTimeline)(companion.id);
    if (active) (0, __hordeExtractPorts_.applyCompanionRuntime)(companion, active.runtime);
}
return { portableMediaSource, embedCompanionArchiveMedia, buildCompanionArchivePayload, hydrateCompanionArchiveMedia };
}
__hordeExtractRoot_.HordeCompanionArchiveMedia = { create };
})(globalThis);
