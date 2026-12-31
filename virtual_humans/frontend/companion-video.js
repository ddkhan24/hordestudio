/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
function normalizeCompanionVideoJob(raw) {
    const job = isPlainObject(raw) ? raw : {};
    const bundledSrc = String(job.bundledSrc || '').trim()
        // "social" in a local asset path is blocked by several privacy and
        // ad-block lists. Keep old saves portable by migrating the original
        // Ashlyn bundle path at normalization time.
        .replace(/^assets\/bundled\/ashlyn-social\//i, 'assets/bundled/ashlyn-media/');
    return {
        id: String(job.id || livingId('vh_clip', `${Date.now()}|${Math.random()}`)).slice(0, 100),
        deletedAt: Number(job.deletedAt) || 0,
        providerJobId: String(job.providerJobId || '').slice(0, 300),
        provider: (0, __hordeExtractPorts.normalizedVideoProviderId)(job.provider),
        model: String(job.model || '').slice(0, 300),
        status: ['draft', 'requested', 'accepted', 'refused', 'queued', 'submitting', 'unknown', 'generating', 'downloading', 'ready', 'failed', 'cancelled'].includes(job.status)
            ? job.status : 'requested',
        progress: livingClamp(Number(job.progress) || 0, 0, 100),
        requestText: String(job.requestText || '').trim().slice(0, 1200),
        clipType: ['selfie', 'dance', 'outfit', 'storytime', 'day_in_life', 'comedy', 'trend', 'custom'].includes(job.clipType) ? job.clipType : 'custom',
        cameraRig: ['selfie', 'handheld', 'fixed'].includes(job.cameraRig) ? job.cameraRig : 'selfie',
        characterDecision: ['accept','refuse','counter'].includes(job.characterDecision) ? job.characterDecision : '',
        concept: String(job.concept || '').trim().slice(0, 1800),
        prompt: String(job.prompt || '').trim().slice(0, 12000),
        scenePlaceId: String(job.scenePlaceId || '').slice(0,80),
        sceneZoneId: String(job.sceneZoneId || '').slice(0,100),
        referenceManifest: isPlainObject(job.referenceManifest) ? job.referenceManifest : null,
        caption: String(job.caption || '').trim().slice(0, 1200),
        reason: String(job.reason || '').trim().slice(0, 1000),
        assetId: String(job.assetId || '').slice(0, 120),
        archiveMediaId: String(job.archiveMediaId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 120),
        outputUrl: /^https?:\/\//i.test(String(job.outputUrl || '')) ? String(job.outputUrl).slice(0, 4000) : '',
        // Built-in humans may ship small, portable clips beside their other
        // normalized media. Restrict this to Horde's bundled asset tree so an
        // imported character cannot turn the video player into an arbitrary
        // local-file reader.
        bundledSrc: /^assets\/bundled\/[a-z0-9/_-]+\.mp4$/i.test(bundledSrc) ? bundledSrc : '',
        poster: (0, __hordeExtractPorts.normalizeGeneratedImageSource)(job.poster),
        duration: livingClamp(Number(job.duration) || 5, 2, 30),
        resolution: ['480p', '720p', '1080p', '2k', '4k'].includes(job.resolution) ? job.resolution : '480p',
        error: String(job.error || '').slice(0, 1600),
        likedByPlayer: Boolean(job.likedByPlayer),
        likeCount: livingClamp(Number(job.likeCount) || 0, 0, 100000000),
        comments: (Array.isArray(job.comments) ? job.comments : []).map(comment => ({
            id: String(comment?.id || livingId('vh_clip_comment', `${Date.now()}|${Math.random()}`)).slice(0, 100),
            text: String(comment?.text || '').trim().slice(0, 500),
            createdAt: Number.isFinite(comment?.createdAt) ? comment.createdAt : Date.now()
        })).filter(comment => comment.text).slice(-50),
        seedAgeDays: livingClamp(Number.isFinite(Number(job.seedAgeDays)) ? Number(job.seedAgeDays) : 0, 0, 3650),
        createdAt: Number.isFinite(job.createdAt) ? job.createdAt : Date.now(),
        updatedAt: Number.isFinite(job.updatedAt) ? job.updatedAt : Date.now()
    };
}

async function companionVideoAssetUrl(assetId) {
    if (!assetId) return '';
    if ((0, __hordeExtractPorts.companionVideoObjectUrls).has(assetId)) return (0, __hordeExtractPorts.companionVideoObjectUrls).get(assetId);
    try {
        const blob = await (0, __hordeExtractPorts.HordeDB).get(`companionVideoAsset:${assetId}`);
        if (!(blob instanceof Blob)) return '';
        const url = URL.createObjectURL(blob);
        (0, __hordeExtractPorts.companionVideoObjectUrls).set(assetId, url);
        return url;
    } catch (error) { return ''; }
}

async function companionVideoJobSource(job) {
    if (job?.assetId) {
        const stored = await (0, __hordeExtractPorts.companionVideoAssetUrl)(job.assetId);
        if (stored) return stored;
    }
    if (job?.bundledSrc) return job.bundledSrc;
    return /^https?:\/\//i.test(String(job?.outputUrl || '')) ? job.outputUrl : '';
}

async function persistCompanionVideoAsset(job, url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Video download failed (${response.status}).`);
    const blob = await response.blob();
    return (0, __hordeExtractPorts.persistCompanionVideoBlob)(job, blob);
}

async function persistCompanionVideoBlob(job, blob) {
    if (!blob.type.startsWith('video/')) throw new Error('The provider output was not a playable video file.');
    const assetId = job.assetId || livingId('vh_video_asset', `${job.id}|${Date.now()}`);
    await (0, __hordeExtractPorts.HordeDB).set(`companionVideoAsset:${assetId}`, blob);
    job.assetId = assetId;
    return (0, __hordeExtractPorts.companionVideoAssetUrl)(assetId);
}

function companionVideoReference(companion) {
    const latestGallery = [...(companion.socialPosts || [])].reverse().find(post => post.photo)?.photo || '';
    const choices = {
        generation: companion.basePhoto,
        profile: companion.profilePhoto,
        gallery: latestGallery,
        auto: companion.basePhoto || companion.profilePhoto || latestGallery
    };
    return (0, __hordeExtractPorts.normalizeGeneratedImageSource)(choices[companion.videoReferencePolicy] || choices.auto);
}

function companionVideoReferencePlan(companion, job) {
    const link = typeof vh2Linked === 'function' ? vh2Linked(companion) : null;
    const scenePlaceId=job.scenePlaceId||link?.visual?.placeId;
    const sceneZoneId=job.sceneZoneId||(!job.scenePlaceId?link?.visual?.zoneId:null);
    const script = String(job.concept || job.requestText || '');
    const mentions = name => name && script.toLocaleLowerCase().includes(String(name).toLocaleLowerCase());
    const items = (link?.gifts?.items || []).filter(i => i.owned || (link.gifts.inventory || []).includes(i.id));
    const selected = new Map();
    const candidates = (link?.bible?.entries || []).filter(e => e.status === 'approved').filter(e => {
        if(e.role === 'identity') return e.entityId === link.entityId;
        if(e.role === 'zone') return e.entityId === sceneZoneId;
        if(e.role === 'place') return e.entityId === scenePlaceId && (!!job.scenePlaceId || !link.journey);
        if(e.role === 'garment') return (link.currentOutfit?.ids || []).includes(e.entityId);
        if(e.role === 'prop') return items.some(i => i.id === e.entityId && mentions(i.name));
        return false;
    }).sort((a,b) => Number((b.tags || []).includes('turnaround')) - Number((a.tags || []).includes('turnaround')) || (b.version || 0) - (a.version || 0));
    for(const e of candidates) if(!selected.has(e.role + ':' + e.entityId)) selected.set(e.role + ':' + e.entityId, e);
    const order = {identity:0,zone:1,place:2,garment:3,prop:4};
    const references = [...selected.values()].sort((a,b) => order[a.role] - order[b.role]);
    if(references.some(e => e.role === 'zone')) references.splice(0, references.length, ...references.filter(e => e.role !== 'place'));
    if(!references.some(e => e.role === 'identity')) {
        const source = (0, __hordeExtractPorts.companionVideoReference)(companion);
        if(source) references.unshift({role:'identity',label:companion.name || 'Character',source});
    }
    return {references, at:link?.simAt || Date.now(), location:link?.visual?.zones?.find(z => z.id === sceneZoneId)?.label || link?.travelPlaces?.find(p=>p.id===scenePlaceId)?.label || companion.currentLocationDetail || companion.locationLabel || '', outfit:link?.currentOutfit?.label || companion.currentOutfit || ''};
}

function companionVideoPrompt(companion, job, plan = (0, __hordeExtractPorts.companionVideoReferencePlan)(companion,job)) {
    const roles = {identity:'character identity and proportions only; use one person, never reproduce a turnaround sheet or its panels',zone:'room layout, surfaces and furnishings only',place:'location architecture and environment only',garment:'the worn garment only; do not copy the reference model',prop:'this specific object’s appearance, scale and material only'};
    return [
        `Create a ${job.duration || 8}-second vertical 9:16 phone video, one continuous shot.`,
        ...plan.references.map((r,i) => `Image ${i+1}: ${r.label || r.role}. Use for ${roles[r.role] || r.role}.`),
        'Reference images define appearance, not actions or camera movement. Keep each reference assigned to its own subject; do not merge identities or copy backgrounds from identity images.',
        `Scene action: ${job.concept || job.requestText}.`,
        plan.location ? `Setting: ${plan.location}.` : '',
        plan.outfit ? `Wardrobe: ${plan.outfit}.` : 'Keep wardrobe consistent throughout the shot.',
        `Camera: ${job.cameraRig === 'fixed' ? 'stationary propped phone' : job.cameraRig === 'handheld' ? 'handheld phone operated by someone already present' : 'front-facing phone held by the character; plausible arm reach and framing'}.`,
        'Natural action progression with a clear beginning and settled ending. Maintain object positions, scale, contact and occlusion as hands interact with props. Stable room layout and consistent lighting.',
        companion.videoAudio ? 'Natural scene sound. Speak only dialogue explicitly supplied in the scene action; do not invent a monologue.' : 'Silent video, no speech or music.',
        companion.videoStyleRules ? `Creator direction: ${companion.videoStyleRules}` : '',
        'No scene cuts, duplicated people, reference-sheet panels, added captions or watermarks.'
    ].filter(Boolean).join('\n');
}

async function companionVideoInputs(companion,job) {
    const plan = (0, __hordeExtractPorts.companionVideoReferencePlan)(companion,job);
    if(!plan.references.length) throw Error('Add an approved character reference before generating a clip.');
    const multi = (job.provider === 'fal' && ['minimax/h3-max','alibaba/wan-3.0'].includes(job.model)) || (job.provider === 'hotapi' && (0, __hordeExtractPorts.hotapiVideoCapabilities)(job.model).maxReferences > 1);
    const limit = multi ? (job.provider === 'hotapi' ? (0, __hordeExtractPorts.hotapiVideoCapabilities)(job.model).maxReferences : job.model === 'minimax/h3-max' ? 12 : 10) : 1;
    if(plan.references.length > limit) throw Error(`${job.model} accepts ${limit} reference image${limit===1?'':'s'} through this connection; this scene needs ${plan.references.length}. Choose a multi-reference model or simplify the scene. No images were dropped.`);
    const link = typeof vh2Linked === 'function' ? vh2Linked(companion) : null;
    if(!multi && plan.references.some(r => (r.tags || []).includes('turnaround'))) throw Error('This model animates a starting frame. Choose a multi-reference model for the character sheet, or provide a composed scene image.');
    const timeline=(0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id);
    if(link?.worldId&&typeof vh2EnsureAssetUrls==='function')await vh2EnsureAssetUrls(timeline,plan.references.map(r=>r.assetId));
    const images = await Promise.all(plan.references.map(r => vh2PhotoData(r.assetId ? vh2PhotoAssetUrl(link.worldId,r.assetId,timeline) : typeof r.source==='string' ? r.source : null)));
    return {plan,images,multi,prompt:(0, __hordeExtractPorts.companionVideoPrompt)(companion,job,plan)};
}

async function persistVh2ClipReceipt(companion,job,status){
 if(!vh2Linked(companion))return;
 await vhUiCommand((0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id),'update_clip_job',{clipId:job.id,update:{status,progress:job.progress||0,providerJobId:job.providerJobId||'',model:job.model||'',outputUrl:job.outputUrl||'',assetId:job.assetId||'',error:job.error||'',prompt:job.prompt||'',referenceManifest:job.referenceManifest||null}});
}

async function submitCompanionVideoJob(companion, job) {
    const provider = (0, __hordeExtractPorts.normalizedVideoProviderId)(job.provider || companion.videoProvider);
    if (!companion.allowVideoClips) throw new Error('Clips are disabled for this Virtual Human.');
    if (!(0, __hordeExtractPorts.videoProviderHasCredentials)(provider)) throw new Error(`${(0, __hordeExtractPorts.videoProviderDisplayName)(provider)} is not connected in Settings → Connections.`);
    job.provider = provider;
    job.model = job.model || companion.videoModel || (await (0, __hordeExtractPorts.fetchVideoModels)(provider))[0]?.id || '';
    if(provider==='hotapi'){
        const health=await (0, __hordeExtractPorts.mcpBridgeRequest)('/health',{timeoutMs:8000});
        const supported=health?.capabilities?.hotapiVideoModels;
        if(!Array.isArray(supported)||health.capabilities.hotapiReferenceUpload!==1)throw Error('The running Horde server has an older HotAPI adapter. Quit and reopen Horde Studio, then reload this page. No generation was submitted.');
        if(!supported.includes(job.model))throw Error(`The running HotAPI adapter does not support ${job.model}. Restart Horde Studio to load the updated model catalog, or select a supported model. No generation was submitted.`);
    }
    const inputs = await (0, __hordeExtractPorts.companionVideoInputs)(companion,job);
    const reference = inputs.images[0];
    job.prompt = inputs.prompt;
    job.referenceManifest = {at:inputs.plan.at,location:inputs.plan.location,outfit:inputs.plan.outfit,references:await Promise.all(inputs.plan.references.map(async(r,i)=>({role:r.role,label:r.label||'',assetId:r.assetId||'',version:r.version||0,sha256:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(inputs.images[i])))).map(b=>b.toString(16).padStart(2,'0')).join('')})))};
    if (provider === 'hotapi' && !(0, __hordeExtractPorts.VIDEO_MODEL_FALLBACKS).hotapi.some(item => item.id === job.model)) throw new Error('Choose a supported HotAPI model in Video & Clips.');
    await (0, __hordeExtractPorts.persistVh2ClipReceipt)(companion,job,'submitting');
    job.status = 'queued'; job.progress = 3; job.updatedAt = Date.now(); job.error = '';
    (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion); await (0, __hordeExtractPorts.saveState)();
    if (['fal', 'hotapi'].includes(provider)) {
        const fallback = String(companion.videoFallbackModel || '').trim();
        const fallback2 = String(companion.videoFallbackModel2 || '').trim();
        const models = (provider === 'hotapi' ? [job.model] : [job.model, fallback, fallback2].filter(m => !inputs.multi || ['minimax/h3-max','alibaba/wan-3.0'].includes(m))).filter((item, index, list) => item && list.indexOf(item) === index);
        const submitted = await (0, __hordeExtractPorts.mcpBridgeRequest)(`/${provider}/video/jobs`, {
            method: 'POST', timeoutMs: 15000,
            body: {
                apiKey: (0, __hordeExtractPorts.videoProviderApiKey)(provider), models, prompt: job.prompt,
                duration: job.duration,
                resolution: job.resolution === '720p' ? '768P' : job.resolution.toUpperCase(),
                aspectRatio: '9:16', imageDataUrl: inputs.multi ? '' : reference,
                referenceImageDataUrls: inputs.multi ? inputs.images : [], generateAudio: !!companion.videoAudio,
                enableSafetyChecker: (0, __hordeExtractPorts.state).globalSettings.falSafetyChecker !== false
            }
        });
        job.providerJobId = submitted.jobId;
        job.status = 'generating'; job.progress = 5; job.updatedAt = Date.now();
        await (0, __hordeExtractPorts.persistVh2ClipReceipt)(companion,job,'generating');
        await (0, __hordeExtractPorts.saveState)(); (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
        return (0, __hordeExtractPorts.pollCompanionFalVideoJob)(companion, job);
    }
    let endpoint = '';
    let body = {};
    if (provider === 'openrouter') {
        endpoint = `${(0, __hordeExtractPorts.videoProviderApiBase)(provider)}/videos`;
        body = {
            model: job.model, prompt: job.prompt, duration: job.duration,
            resolution: job.resolution, aspect_ratio: '9:16', audio: companion.videoAudio,
            input_references: [{ type: 'image_url', image_url: { url: reference } }]
        };
    } else if (provider === 'evolink') {
        endpoint = `${(0, __hordeExtractPorts.videoProviderApiBase)(provider)}/videos/generations`;
        body = {
            model: job.model, prompt: job.prompt, aspect_ratio: '9:16', duration: job.duration,
            quality: job.resolution, audio: companion.videoAudio, image_urls: [reference], reference_images: [reference]
        };
    } else {
        endpoint = `${(0, __hordeExtractPorts.videoProviderApiBase)(provider)}/${String(job.model).replace(/^\/+/, '')}`;
        body = {
            prompt: job.prompt, image: reference, reference_images: [reference],
            aspect_ratio: '9:16', duration: job.duration, resolution: job.resolution,
            generate_audio: companion.videoAudio
        };
    }
    const response = await fetch(endpoint, { method: 'POST', headers: (0, __hordeExtractPorts.videoProviderHeaders)(provider), body: JSON.stringify(body) });
    const payload = await response.json().catch(async () => ({ error: await response.text().catch(() => '') }));
    if (!response.ok) throw new Error(String(payload?.error?.message || payload?.error || payload?.message || `Video request failed (${response.status})`));
    const data = payload?.data || payload;
    job.providerJobId = String(data?.id || data?.task_id || data?.prediction_id || payload?.id || '').trim();
    const immediate = (0, __hordeExtractPorts.videoOutputFromPayload)(payload);
    if (immediate) { await (0, __hordeExtractPorts.persistVh2ClipReceipt)(companion,job,'generating'); return (0, __hordeExtractPorts.completeCompanionVideoJob)(companion, job, immediate); }
    if (!job.providerJobId) throw new Error('The video provider accepted the request but returned no job ID.');
    job.status = 'generating'; job.progress = Math.max(5, Number(data?.progress) || 5); job.updatedAt = Date.now();
    await (0, __hordeExtractPorts.persistVh2ClipReceipt)(companion,job,'generating');
    await (0, __hordeExtractPorts.saveState)(); (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    return (0, __hordeExtractPorts.pollCompanionVideoJob)(companion, job);
}

async function pollCompanionFalVideoJob(companion, job) {
    const provider = job.provider === 'hotapi' ? 'hotapi' : 'fal';
    const startedAt = Date.now();
    while (Date.now() - startedAt < 20 * 60 * 1000 && ['queued', 'generating'].includes(job.status)) {
        await new Promise(resolve => setTimeout(resolve, 1500));
        const result = await (0, __hordeExtractPorts.mcpBridgeRequest)(`/${provider}/video/jobs/${encodeURIComponent(job.providerJobId)}`, { timeoutMs: 15000 });
        job.model = result.currentModel || job.model;
        job.progress = Math.min(94, job.progress + (result.status === 'running' ? 3 : 1));
        job.updatedAt = Date.now();
        if (result.status === 'completed') {
            job.model = result.result?.model || job.model;
            job.duration = Number(result.result?.duration) || job.duration;
            return (0, __hordeExtractPorts.completeCompanionVideoJob)(companion, job, `${(0, __hordeExtractPorts.mcpBridgeBase)()}${result.result?.mediaUrl || ''}`);
        }
        if (['failed', 'cancelled'].includes(result.status)) {
            throw new Error(result.error || `${(0, __hordeExtractPorts.videoProviderDisplayName)(provider)} video generation ${result.status}.`);
        }
        (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    }
    throw new Error(`${(0, __hordeExtractPorts.videoProviderDisplayName)(provider)} video generation timed out. The bridge retained the job for recovery.`);
}

async function completeCompanionVideoJob(companion, job, outputUrl) {
    job.status = 'downloading'; job.progress = 96; job.outputUrl = outputUrl; job.updatedAt = Date.now();
    (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    await (0, __hordeExtractPorts.persistCompanionVideoAsset)(job, outputUrl);
    job.status = 'ready'; job.progress = 100; job.updatedAt = Date.now(); job.error = '';
    await (0, __hordeExtractPorts.persistVh2ClipReceipt)(companion,job,'ready');
    companion.usage.videosGenerated = (Number(companion.usage.videosGenerated) || 0) + 1;
    await (0, __hordeExtractPorts.saveState)(); (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    return job;
}

async function completeCompanionVideoJobFromResponse(companion, job, response) {
    const blob = await response.blob();
    job.status = 'downloading'; job.progress = 96; job.updatedAt = Date.now();
    (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    await (0, __hordeExtractPorts.persistCompanionVideoBlob)(job, blob);
    job.status = 'ready'; job.progress = 100; job.updatedAt = Date.now(); job.error = '';
    await (0, __hordeExtractPorts.persistVh2ClipReceipt)(companion,job,'ready');
    companion.usage.videosGenerated = (Number(companion.usage.videosGenerated) || 0) + 1;
    await (0, __hordeExtractPorts.saveState)(); (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    return job;
}

async function pollCompanionVideoJob(companion, job) {
    if (['fal', 'hotapi'].includes(job.provider)) return (0, __hordeExtractPorts.pollCompanionFalVideoJob)(companion, job);
    const startedAt = Date.now();
    while (Date.now() - startedAt < 20 * 60 * 1000 && ['queued', 'generating'].includes(job.status)) {
        await new Promise(resolve => setTimeout(resolve, 3000));
        const provider = job.provider;
        const endpoint = provider === 'openrouter'
            ? `${(0, __hordeExtractPorts.videoProviderApiBase)(provider)}/videos/${encodeURIComponent(job.providerJobId)}`
            : provider === 'evolink'
                ? `${(0, __hordeExtractPorts.videoProviderApiBase)(provider)}/tasks/${encodeURIComponent(job.providerJobId)}`
                : `${(0, __hordeExtractPorts.videoProviderApiBase)(provider)}/predictions/${encodeURIComponent(job.providerJobId)}/result`;
        const response = await fetch(endpoint, { headers: (0, __hordeExtractPorts.videoProviderHeaders)(provider) });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(String(payload?.error?.message || payload?.error || payload?.message || `Video status failed (${response.status})`));
        const data = payload?.data || payload;
        const status = String(data?.status || data?.state || '').toLowerCase();
        const progress = Number(data?.progress ?? data?.percentage);
        job.progress = Number.isFinite(progress) ? livingClamp(progress <= 1 ? progress * 100 : progress, 5, 95)
            : Math.min(92, job.progress + 3);
        job.updatedAt = Date.now();
        const output = (0, __hordeExtractPorts.videoOutputFromPayload)(payload);
        if (output) return (0, __hordeExtractPorts.completeCompanionVideoJob)(companion, job, output);
        if (provider === 'openrouter' && /complete|succeed|ready/.test(status)) {
            const contentResponse = await fetch(
                `${(0, __hordeExtractPorts.videoProviderApiBase)(provider)}/videos/${encodeURIComponent(job.providerJobId)}/content`,
                { headers: (0, __hordeExtractPorts.videoProviderHeaders)(provider) }
            );
            if (!contentResponse.ok) throw new Error(`OpenRouter finished the clip, but download failed (${contentResponse.status}).`);
            return (0, __hordeExtractPorts.completeCompanionVideoJobFromResponse)(companion, job, contentResponse);
        }
        if (/fail|error|cancel/.test(status)) throw new Error(String(data?.error?.message || data?.error || data?.message || `Video generation ${status}.`));
        (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    }
    throw new Error('Video generation timed out. The provider job ID was preserved so a later build can resume it.');
}

async function runCompanionVideoJob(companion, job) {
    if (!job || !['draft', 'accepted', 'failed'].includes(job.status)) return;
    const previousStatus = job.status;
    try { await (0, __hordeExtractPorts.submitCompanionVideoJob)(companion, job); }
    catch (error) {
        console.error('Virtual Human clip failed:', error);
        job.status = job.providerJobId?'failed':job.status === previousStatus ? previousStatus : 'unknown'; job.error = String(error.message || error).slice(0, 1600); job.updatedAt = Date.now();
        try{if(job.status!==previousStatus)await (0, __hordeExtractPorts.persistVh2ClipReceipt)(companion,job,job.status);}catch(receiptError){job.error+=' Status receipt unconfirmed: '+receiptError.message;}
        await (0, __hordeExtractPorts.saveState)(); (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
        (0, __hordeExtractPorts.showToast)('Clip failed: ' + job.error, 'error');
    }
}

async function requestCompanionClip(companion) {
    if((0, __hordeExtractPorts.companionClipRequestFeedback).get(companion.id)?.busy)return;
    if (!companion.allowVideoClips) return (0, __hordeExtractPorts.showToast)('Clips are off for this Virtual Human. Enable them in Studio → Video & Clips.', 'info');
    const request = await (0, __hordeExtractPorts.showCompanionClipRequestModal)(companion);
    if (!request) return;
    const { concept, clipType, cameraRig, scenePlaceId, sceneZoneId } = request;
    const job = (0, __hordeExtractPorts.normalizeCompanionVideoJob)({
        provider: companion.videoProvider, model: companion.videoModel, status: 'draft',
        requestText: String(concept).trim(), concept: String(concept).trim(), clipType, scenePlaceId, sceneZoneId,
        cameraRig,
        duration: companion.videoDuration, resolution: companion.videoResolution
    });
    if(vh2Linked(companion)){
        const timeline=(0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id);__hordeExtractPorts.companionSocialTab='clips';(0, __hordeExtractPorts.companionSocialPanelVisibility).set((0, __hordeExtractPorts.companionSocialPanelKey)(companion),true);
        (0, __hordeExtractPorts.companionClipRequestFeedback).set(companion.id,{busy:true,text:'Saving clip draft…'});(0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
        try{
            if(timeline.vh2.clipSettings?.enabled==null)await vhUiCommand(timeline,'configure_expression_profile',{fields:{allowVideoClips:true,videoStyleRules:companion.videoStyleRules||''}});
            await vhUiCommand(timeline,'request_clip',{clip:job});
            (0, __hordeExtractPorts.companionClipRequestFeedback).set(companion.id,{busy:false,text:'Starting video generation…'});
            const savedJob=companion.videoJobs.find(item=>item.id===job.id);if(!savedJob)throw Error('Saved clip was not returned by the service.');
            await (0, __hordeExtractPorts.runCompanionVideoJob)(companion,savedJob);
            (0, __hordeExtractPorts.companionClipRequestFeedback).delete(companion.id);
        }catch(error){(0, __hordeExtractPorts.companionClipRequestFeedback).set(companion.id,{busy:false,error:true,text:'Draft not confirmed: '+error.message});(0, __hordeExtractPorts.showToast)('Clip draft: '+error.message,'error');}
        (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);return;
    }
    companion.videoJobs.push(job); companion.videoJobs = companion.videoJobs.slice(-100);
    __hordeExtractPorts.companionSocialTab = 'clips';
    await (0, __hordeExtractPorts.saveState)();(0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);await (0, __hordeExtractPorts.runCompanionVideoJob)(companion,job);
}

function editCompanionClipCaption(companion,job){
    if (!job) return;
    const timeline = (0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id);
    const dialog=document.createElement('dialog');dialog.className='vh-clip-caption-dialog';dialog.setAttribute('aria-label','Edit clip caption');
    dialog.innerHTML='<form><h2>Edit caption</h2><label>Public caption<textarea maxlength="1200" rows="3"></textarea></label><p role="status"></p><footer><button type="button">Cancel</button><button type="submit">Save caption</button></footer></form>';
    const input=dialog.querySelector('textarea');input.value=job.caption||'';dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('form').onsubmit=async event=>{event.preventDefault();const save=dialog.querySelector('[type=submit]');save.disabled=true;try{
        if (timeline !== (0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id))
            throw Error('This life changed. Reopen the clip to edit its caption.');
        if(vh2Linked(companion)?.clips?.some(clip=>clip.id===job.id))await vhUiCommand(timeline,'edit_clip_caption',{clipId:job.id,caption:input.value});
        else{job.caption=input.value.trim();(0, __hordeExtractPorts.persistCompanionRuntime)(companion);await (0, __hordeExtractPorts.saveState)();}
        dialog.close();
        if ((0, __hordeExtractPorts.state).activeCompanionId === companion.id
            && (0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id) === timeline)
            (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
    }catch(error){dialog.querySelector('[role=status]').textContent=error.message;save.disabled=false;}};
    document.body.append(dialog);dialog.showModal();input.focus();
}

async function deleteCompanionClip(companion,job,button){
    if(!job)return;
    if(['submitting','queued','generating','downloading'].includes(job.status))return (0, __hordeExtractPorts.showToast)('Wait for generation to finish before deleting this clip.','info');
    const timeline = (0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id);
    if (!confirm('Delete this clip from this life? This cannot be undone.')) return;
    if(button){button.disabled=true;button.textContent='Deleting…';}
    try{
        if(vh2Linked(companion)?.clips?.some(clip=>clip.id===job.id))await vhUiCommand((0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id),'delete_clip',{clipId:job.id});
        else{job.deletedAt=Date.now();(0, __hordeExtractPorts.persistCompanionRuntime)(companion);await (0, __hordeExtractPorts.saveState)();}
        if ((0, __hordeExtractPorts.state).activeCompanionId === companion.id
            && (0, __hordeExtractPorts.getActiveCompanionTimeline)(companion.id) === timeline) {
            (0, __hordeExtractPorts.companionClipRequestFeedback).set(companion.id,{text:'Clip deleted.'});
            (0, __hordeExtractPorts.renderCompanionSocialPanel)(companion);
        }
    }catch(error){(0, __hordeExtractPorts.showToast)('Could not delete clip: '+error.message,'error');if(button){button.disabled=false;button.textContent='Delete clip';}}
}

function companionClipStatus(companion,job){
 const link=vh2Linked(companion),reply=link?.replyJob;
 if(job.status==='requested'){
  if(reply&&['failed','unknown','abandoned'].includes(reply.status))return {title:'Decision needs attention',detail:reply.reason||'The chat-model reply could not finish. Review the reply status in Life → Overview.'};
  return {title:'Awaiting their decision',detail:link?.running===false?'Life is paused. Resume life to let them consider this request.':link?.autoReplies===false?'Automatic replies are off. Enable replies in Life → Overview to receive their decision.':link?.present?.availability&&link.present.availability!=='available'?'Request saved. They are currently '+link.present.availability+'; they will consider it when their attention allows.':'Request saved. They can accept, change the concept or decline. No video is generating yet.'};
 }
 const states={draft:['Ready to generate','Generation is on demand. This draft is not a chat message or an event in their life.'],accepted:['Ready to generate','Generate this saved scene when ready.'],refused:['Declined','They declined this request. No video generation was submitted.'],submitting:['Submitting to video provider','Waiting for the provider’s receipt. Do not submit this request again.'],queued:['Submitting to video provider','Waiting for the provider’s receipt.'],generating:['Generating video','The provider accepted the job. This can take several minutes.'],downloading:['Saving video','Generation finished; the clip is being saved.'],failed:['Generation failed','See the error below before retrying.'],unknown:['Submission outcome unknown','The provider may have accepted this job. Automatic retry is blocked to avoid duplicate charges.']};
 const [title,detail]=states[job.status]||[job.status,'Refresh to check the latest saved state.'];return {title:job.characterDecision==='counter'?'Alternative concept proposed':title,detail};
}

function showCompanionClipRequestModal(companion) {
    const link=typeof vh2Linked==='function'?vh2Linked(companion):null;
    const locations=[...(link?.travelPlaces||companion.lifeProfile?.places||[]).map(p=>({value:'place:'+p.id,label:p.label,placeId:p.id,zoneId:''})),...(link?.visual?.zones||[]).map(z=>({value:'zone:'+z.id,label:z.label,placeId:z.placeId,zoneId:z.id}))];
    return new Promise(resolve => {
        document.querySelector('.companion-clip-request-overlay')?.remove();
        const overlay = document.createElement('div');
        overlay.className = 'modal-bg companion-clip-request-overlay';
        overlay.innerHTML = `<form class="modal companion-clip-request-modal">
            <div class="modal-hd"><div><span class="vh-eyebrow">On-demand video</span><h2>Create a clip</h2><p>A visual moment from ${(0, __hordeExtractPorts.escapeHTML)(companion.name || 'their life')}. Scene direction stays outside the conversation.</p></div><button type="button" class="modal-close" data-clip-cancel>×</button></div>
            <div class="companion-clip-request-body">
                <label class="form-field"><span>Scene direction</span><textarea class="form-textarea" name="concept" required rows="4" maxlength="1200" placeholder="A quick outfit check before going out, saying hi to the camera…"></textarea></label>
                <label class="form-field"><span>Scene location</span><select class="form-select" name="sceneLocation"><option value="">Current location</option>${locations.map(p=>`<option value="${(0, __hordeExtractPorts.escapeHTML)(p.value)}">${(0, __hordeExtractPorts.escapeHTML)(p.label)}</option>`).join('')}</select><small>This selects the scene and its references; it does not move their active life.</small></label>
                <fieldset class="companion-clip-type-picker"><legend>Format</legend>${[
                    ['selfie','Selfie','Front camera, direct and personal'],['dance','Dance','A short dance or trend'],['outfit','Outfit','Fit check or styling'],['storytime','Storytime','Talk directly to camera'],['day_in_life','Day in life','A grounded life moment'],['comedy','Comedy','Bit, reaction or situational joke'],['trend','Trend','A social trend in their own style'],['custom','Custom','Describe something else']
                ].map(([id,label,detail], index) => `<label><input type="radio" name="clipType" value="${id}" ${index === 0 ? 'checked' : ''}><span><strong>${label}</strong><small>${detail}</small></span></label>`).join('')}</fieldset>
                <label class="form-field"><span>Camera</span><select class="form-select" name="cameraRig"><option value="selfie">Selfie · they hold the phone</option><option value="fixed">Fixed · propped phone / tripod</option><option value="handheld">Handheld · someone present films</option></select></label>
                <div class="vh-video-safety-note"><strong>Render only when you choose</strong><span>Generate submits to your video provider immediately and uses its credits. Nothing is sent to the character in chat.</span></div>
            </div>
            <div class="modal-footer"><button type="button" class="btn btn-ghost" data-clip-cancel>Cancel</button><button type="submit" class="btn btn-primary">Generate clip</button></div>
        </form>`;
        const close = value => { document.removeEventListener('keydown', keydown); overlay.remove(); resolve(value); };
        const keydown = event => { if (event.key === 'Escape') close(null); };
        overlay.querySelectorAll('[data-clip-cancel]').forEach(button => button.onclick = () => close(null));
        overlay.onclick = event => { if (event.target === overlay) close(null); };
        overlay.querySelector('form').onsubmit = event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const concept = String(data.get('concept') || '').trim();
            if (!concept) return;
            const scene=locations.find(p=>p.value===data.get('sceneLocation'));
            close({ concept, scenePlaceId:scene?.placeId||link?.visual?.placeId||'',sceneZoneId:scene?.zoneId||(!scene?link?.visual?.zoneId:'')||'', clipType: String(data.get('clipType') || 'custom'), cameraRig: String(data.get('cameraRig') || 'selfie') });
        };
        document.addEventListener('keydown', keydown);
        document.body.appendChild(overlay);
        overlay.querySelector('textarea').focus();
    });
}
return { normalizeCompanionVideoJob, companionVideoAssetUrl, companionVideoJobSource, persistCompanionVideoAsset, persistCompanionVideoBlob, companionVideoReference, companionVideoReferencePlan, companionVideoPrompt, companionVideoInputs, persistVh2ClipReceipt, submitCompanionVideoJob, pollCompanionFalVideoJob, completeCompanionVideoJob, completeCompanionVideoJobFromResponse, pollCompanionVideoJob, runCompanionVideoJob, requestCompanionClip, editCompanionClipCaption, deleteCompanionClip, companionClipStatus, showCompanionClipRequestModal };
}
__hordeExtractRoot.HordeCompanionVideo = { create };
})(globalThis);
