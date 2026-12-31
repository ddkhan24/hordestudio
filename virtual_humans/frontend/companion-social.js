/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____________________) {
function create(__hordeExtractPorts____________________) {
function companionSocialPanelKey(companion) {
    const timeline = (0, __hordeExtractPorts____________________.getActiveCompanionTimeline)(companion?.id);
    return `${companion?.id || ''}:${timeline?.id || ''}`;
}

function renderCompanionSocialStudio(companion) {
    const list = document.getElementById('cs-social-seed-list');
    const count = document.getElementById('cs-social-seed-count');
    if (!list || !companion) return;
    (0, __hordeExtractPorts____________________.renderCompanionStarterClips)(companion);
    const posts = companion.startingSocialPosts || [];
    if (count) count.textContent = `${posts.length} starter post${posts.length === 1 ? '' : 's'}`;
    if (!posts.length) {
        list.innerHTML = `<div class="vh-social-seed-empty"><strong>No starting profile yet</strong><span>Add posts yourself or draft ten from this human’s identity, life and online voice.</span></div>`;
        return;
    }
    list.innerHTML = posts.map((post, index) => `<article class="vh-social-seed-card" data-social-seed-id="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">
        <div class="vh-social-seed-preview">${post.photo
            ? `<img src="${(0, __hordeExtractPorts____________________.escapeHTML)(post.photo)}" alt="Starter post preview">`
            : `<span>${post.kind === 'photo' ? 'Photo not generated' : 'Status'}</span>`}</div>
        <div class="vh-social-seed-fields">
            <div class="vh-social-seed-row">
                <select class="form-select" data-social-seed-kind aria-label="Post type"><option value="status" ${post.kind === 'status' ? 'selected' : ''}>Status</option><option value="photo" ${post.kind === 'photo' ? 'selected' : ''}>Photo post</option></select>
                <select class="form-select" data-social-seed-category aria-label="Post category">${(0, __hordeExtractPorts____________________.COMPANION_SOCIAL_CONTENT_TYPES).map(type => `<option value="${type}" ${post.category === type ? 'selected' : ''}>${type.replaceAll('_', ' ')}</option>`).join('')}</select>
                <select class="form-select" data-social-seed-visibility aria-label="Post visibility"><option value="public" ${post.visibility === 'public' ? 'selected' : ''}>Public</option><option value="followers" ${post.visibility === 'followers' ? 'selected' : ''}>Followers</option><option value="subscribers" ${post.visibility === 'subscribers' ? 'selected' : ''}>Subscribers</option><option value="paid" ${post.visibility === 'paid' ? 'selected' : ''}>Paid unlock</option></select>
                <label>Days ago <input class="form-input" data-social-seed-age type="number" min="0" max="3650" value="${Number(post.seedAgeDays) || Math.max(1, posts.length - index)}"></label>
                <button class="btn btn-ghost" type="button" data-social-seed-upload>Upload image</button>
                <input type="file" hidden data-social-seed-file accept="image/*">
                <button class="btn btn-ghost danger" type="button" data-social-seed-delete>Delete</button>
            </div>
            <label class="vh-social-seed-price ${post.visibility === 'paid' ? '' : 'hidden'}" data-social-seed-price-row>Unlock price <input class="form-input" data-social-seed-price type="number" min="0" max="1000000" value="${post.unlockPrice || companion.socialSubscriptionPrice || 10}"> ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.socialCurrency)}</label>
            <textarea class="form-textarea" rows="2" data-social-seed-text placeholder="What did they post?">${(0, __hordeExtractPorts____________________.escapeHTML)(post.text)}</textarea>
            ${post.generationError ? `<p class="form-hint">${(0, __hordeExtractPorts____________________.escapeHTML)(post.generationError)}</p>` : ''}
            <textarea class="form-textarea ${post.kind === 'photo' ? '' : 'hidden'}" rows="2" data-social-seed-scene placeholder="Describe the photo for generation: camera, place, outfit, people present…">${(0, __hordeExtractPorts____________________.escapeHTML)(post.scene)}</textarea>
        </div>
    </article>`).join('');

    list.querySelectorAll('[data-social-seed-id]').forEach(card => {
        const post = posts.find(item => item.id === card.dataset.socialSeedId);
        if (!post) return;
        const kind = card.querySelector('[data-social-seed-kind]');
        const category = card.querySelector('[data-social-seed-category]');
        const visibility = card.querySelector('[data-social-seed-visibility]');
        const priceRow = card.querySelector('[data-social-seed-price-row]');
        const scene = card.querySelector('[data-social-seed-scene]');
        kind.onchange = () => {
            post.kind = kind.value === 'photo' ? 'photo' : 'status';
            scene.classList.toggle('hidden', post.kind !== 'photo');
        };
        category.onchange = () => { post.category = category.value; };
        visibility.onchange = () => {
            post.visibility = visibility.value;
            priceRow.classList.toggle('hidden', post.visibility !== 'paid');
        };
        card.querySelector('[data-social-seed-price]').oninput = event => {
            post.unlockPrice = livingClamp(Number(event.target.value) || 0, 0, 1000000);
        };
        card.querySelector('[data-social-seed-age]').oninput = event => {
            post.seedAgeDays = livingClamp(parseInt(event.target.value) || 0, 0, 3650);
        };
        card.querySelector('[data-social-seed-text]').oninput = event => { post.text = event.target.value.slice(0, 1200); };
        scene.oninput = event => { post.scene = event.target.value.slice(0, 500); };
        card.querySelector('[data-social-seed-delete]').onclick = async () => {
            companion.startingSocialPosts = posts.filter(item => item.id !== post.id);
            await (0, __hordeExtractPorts____________________.saveState)();
            (0, __hordeExtractPorts____________________.renderCompanionSocialStudio)(companion);
        };
        const fileInput = card.querySelector('[data-social-seed-file]');
        card.querySelector('[data-social-seed-upload]').onclick = () => fileInput.click();
        fileInput.onchange = async event => {
            const file = event.target.files?.[0];
            if (!file) return;
            try {
                post.photo = await (0, __hordeExtractPorts____________________.normalizeUploadedImage)(file, 1280, 0.84);
                post.kind = 'photo';
                await (0, __hordeExtractPorts____________________.saveState)();
                (0, __hordeExtractPorts____________________.renderCompanionSocialStudio)(companion);
            } catch (error) { (0, __hordeExtractPorts____________________.showToast)(`Social image upload failed: ${error.message}`, 'error'); }
        };
    });
}

async function addCompanionStarterClip(companion,source){
    if((companion.startingVideoClips||[]).length>=24)throw Error('A starting profile can contain up to 24 clips.');
    let job;
    if(source instanceof Blob){
        if(!['video/mp4','video/webm','video/quicktime'].includes(source.type)||!source.size||source.size>100*1024*1024)throw Error('Choose an MP4, WebM or MOV video up to 100 MB.');
        const assetId='vh_video_asset_'+crypto.randomUUID();
        await (0, __hordeExtractPorts____________________.HordeDB).set('companionVideoAsset:'+assetId,source);
        job={assetId,status:'ready',caption:'',seedAgeDays:1};
    }else{
        job=(0, __hordeExtractPorts____________________.normalizeCompanionVideoJob)(source);
        if(job.deletedAt||job.status!=='ready'||!(job.assetId||job.outputUrl||job.bundledSrc))throw Error('Choose a finished clip.');
    }
    const clip=(0, __hordeExtractPorts____________________.normalizeCompanionVideoJob)({...job,id:'vh_starter_'+crypto.randomUUID(),seedAgeDays:job.seedAgeDays||1,likedByPlayer:false,likeCount:0,comments:[],deletedAt:0,providerJobId:'',error:''});
    companion.startingVideoClips ||= [];companion.startingVideoClips.push(clip);
    try{await (0, __hordeExtractPorts____________________.saveState)();}catch(error){companion.startingVideoClips=companion.startingVideoClips.filter(j=>j.id!==clip.id);throw error;}
    if((0, __hordeExtractPorts____________________.getActiveCompanionTimeline)(companion.id)?.vh2?.worldId)await vh2SyncStarterClips(companion);
    return clip;
}

function renderCompanionStarterClips(companion){
    const host=document.getElementById('cs-starter-clips');if(!host)return;
    host.innerHTML='<header><div><h3>Starter clips</h3><p class="form-hint">Upload a video or reuse a finished clip. It appears in this life’s Clips tab and travels with character exports.</p></div><button type="button" class="btn btn-ghost" data-upload>＋ Upload clip</button><input hidden type="file" accept="video/mp4,video/webm,video/quicktime" data-file></header><div data-existing></div><p role="status" aria-live="polite"></p><div data-clips></div>';
    const status=host.querySelector('[role=status]');
    const add=async source=>{status.textContent='Saving starter clip…';try{await (0, __hordeExtractPorts____________________.addCompanionStarterClip)(companion,source);(0, __hordeExtractPorts____________________.renderCompanionStarterClips)(companion);host.querySelector('[role=status]').textContent='Starter clip saved.';}catch(error){status.textContent=error.message;}};
    const file=host.querySelector('[data-file]');host.querySelector('[data-upload]').onclick=()=>file.click();file.onchange=()=>{if(file.files[0])void add(file.files[0]);};
    const ready=new Map();for(const t of (0, __hordeExtractPorts____________________.state).companionTimelines?.[companion.id]?.sessions||[])for(const j of t.runtime?.videoJobs||[])if(j.status==='ready'&&!j.deletedAt)ready.set(j.id,j);for(const j of companion.videoJobs||[])if(j.status==='ready'&&!j.deletedAt)ready.set(j.id,j);
    if(ready.size){const select=document.createElement('select');select.className='form-select';select.setAttribute('aria-label','Use a finished clip');select.add(new Option('Add from finished clips…',''));for(const job of ready.values())select.add(new Option((job.caption||job.concept||'Finished clip').slice(0,90),job.id));select.onchange=()=>{if(select.value)void add(ready.get(select.value));};host.querySelector('[data-existing]').append(select);}
    const list=host.querySelector('[data-clips]');
    for(const clip of companion.startingVideoClips||[]){
        const row=document.createElement('article');row.className='vh-starter-clip';row.innerHTML='<video controls playsinline preload="metadata"></video><div><label>Caption<textarea class="form-textarea" rows="2" maxlength="1200"></textarea></label><label>Days before life began<input class="form-input" type="number" min="0" max="3650"></label><button class="btn btn-ghost danger" type="button">Remove starter clip</button></div>';
        const video=row.querySelector('video');void (0, __hordeExtractPorts____________________.companionVideoJobSource)(clip).then(src=>{if(video.isConnected&&src)video.src=src;});
        const caption=row.querySelector('textarea'),age=row.querySelector('input');caption.value=clip.caption;age.value=clip.seedAgeDays;
        const save=async()=>{clip.caption=caption.value;clip.seedAgeDays=livingClamp(Number(age.value)||0,0,3650);try{await (0, __hordeExtractPorts____________________.saveState)();status.textContent='Starter clip saved.';}catch(error){status.textContent=error.message;}};caption.onchange=save;age.onchange=save;
        row.querySelector('button').onclick=async()=>{companion.startingVideoClips=companion.startingVideoClips.filter(j=>j.id!==clip.id);await (0, __hordeExtractPorts____________________.saveState)();(0, __hordeExtractPorts____________________.renderCompanionStarterClips)(companion);};list.append(row);
    }
    if(!list.children.length)list.innerHTML='<p class="form-hint">No starter clips yet.</p>';
}

function addCompanionStartingSocialPost(companion, kind = 'status') {
    const post = (0, __hordeExtractPorts____________________.normalizeCompanionSocialPost)({
        id: livingId('vh_seed_post', `${Date.now()}_${Math.random()}_${companion.id}`),
        kind: kind === 'photo' ? 'photo' : 'status',
        category: companion.socialContentTypes?.[0] || 'everyday',
        text: '', scene: '', seedAgeDays: Math.max(1, (companion.startingSocialPosts?.length || 0) + 1),
        createdAt: Date.now(), source: 'manual'
    });
    companion.startingSocialPosts ||= [];
    companion.startingSocialPosts.push(post);
    (0, __hordeExtractPorts____________________.renderCompanionSocialStudio)(companion);
    const card = document.querySelector(`[data-social-seed-id="${CSS.escape(post.id)}"]`);
    card?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    card?.querySelector('[data-social-seed-text]')?.focus();
    const status = document.getElementById('cs-social-seed-status');
    if (status) status.textContent = kind === 'photo' ? 'Photo draft added. Write a caption, upload an image or describe one to generate.' : 'Status draft added. Write the post below.';
    (0, __hordeExtractPorts____________________.saveState)().catch(error => (0, __hordeExtractPorts____________________.showToast)(`Could not save the draft: ${error.message}`, 'error'));
}

async function generateCompanionStartingSocialPosts(companion) {
    const textProvider = (0, __hordeExtractPorts____________________.companionTextProviderId)(companion);
    if (!(0, __hordeExtractPorts____________________.providerHasCredentials)(textProvider)) throw new Error(`Add a ${(0, __hordeExtractPorts____________________.providerDisplayName)(textProvider)} API key in Settings first.`);
    const model = String(companion.model || (0, __hordeExtractPorts____________________.state).globalSettings.defaultModel || '').trim();
    if (!model) throw new Error('Choose a conversation model first.');
    const photoCount = companion.socialFeedImages && companion.allowPhotos
        ? Math.round(10 * companion.socialPhotoRatio / 100) : 0;
    const allowedTypes = companion.socialContentTypes?.length ? companion.socialContentTypes : ['everyday'];
    const body = {
        model,
        messages: [{ role: 'system', content: `Create an editable pre-existing social profile for one fictional adult. Return JSON only: {"posts":[{"kind":"status|photo","category":"one allowed category","visibility":"public|followers|subscribers|paid","unlockPrice":0,"text":"concise post in their exact online voice","scene":"photo-generation description or blank","daysAgo":1}]}. Create exactly 10 posts across the last 90 days with exactly ${photoCount} photo posts and ${10 - photoCount} status posts. Allowed categories only: ${allowedTypes.join(', ')}. Thirst-trap intensity is ${companion.socialThirstTrapLevel}/100. Adult-content level is ${companion.socialAdultLevel}; all depicted people are adults, and explicit scenes are permitted only when that setting is explicit and the selected image provider supports them. Social format is ${companion.socialPlatform}; monetization is ${companion.socialMonetization}. Use subscriber or paid visibility only when the account supports it. These posts happened before the player contacted them. Never mention or imply shared history with the player. Obey the supplied social writing style, access rules and custom rules precisely. Ground every post in the supplied identity, social circle, tastes, location and routine. No hashtags unless the authored style calls for them.` }, {
            role: 'user', content: JSON.stringify({
                name: companion.name, age: companion.age, appearance: companion.appearance,
                personality: companion.personality, backstory: companion.backstory,
                occupation: companion.occupation, socialWorld: companion.socialWorld,
                location: companion.locationLabel, textingStyle: companion.textingStyle,
                habits: companion.habits, routine: companion.routine,
                socialBehavior: (0, __hordeExtractPorts____________________.companionSocialBehaviorSummary)(companion),
                activeLife: companion.lifeProfile?.initializedAt ? JSON.parse(JSON.stringify(companion.lifeProfile,(key,value)=>key==='photo'?undefined:value)) : undefined
            })
        }],
        temperature: 0.86,
        max_tokens: 3000
    };
    const modelInfo = (0, __hordeExtractPorts____________________.openRouterModels).find(item => item.id === model);
    if (textProvider !== 'local' && modelInfo?.supported_parameters?.includes('response_format')) {
        body.response_format = { type: 'json_object' };
    }
    const response = await fetch((0, __hordeExtractPorts____________________.providerApiBase)(textProvider) + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts____________________.providerAuthHeaders)(textProvider), ...(0, __hordeExtractPorts____________________.providerAttributionHeaders)(textProvider) },
        body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error((0, __hordeExtractPorts____________________.humanizeApiError)(new Error((await response.json().catch(() => ({})))?.error?.message || `Request failed (${response.status})`)));
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    const text = Array.isArray(content) ? content.map(part => part?.text || '').join('\n') : String(content || payload?.output_text || '');
    const parsed = (0, __hordeExtractPorts____________________.safeParseJSONRepair)(text) || (0, __hordeExtractPorts____________________.extractJSON)(text);
    if (!Array.isArray(parsed?.posts) || parsed.posts.length < 4) throw new Error('The model returned no usable social posts.');
    const generatedAt = Date.now();
    companion.startingSocialPosts = parsed.posts.slice(0, 12).map((raw, index) => (0, __hordeExtractPorts____________________.normalizeCompanionSocialPost)({
        id: livingId('vh_seed_post', `ai_${index}_${generatedAt}_${companion.id}`),
        kind: raw.kind === 'photo' ? 'photo' : 'status', category: raw.category,
        visibility: raw.visibility, unlockPrice: raw.unlockPrice,
        text: raw.text, scene: raw.scene,
        seedAgeDays: livingClamp(Number(raw.daysAgo) || index + 1, 1, 3650), createdAt: Date.now(), source: 'manual'
    })).filter(post => post.text || post.scene);
    return companion.startingSocialPosts;
}

function companionSocialQuickControlsHTML(companion) {
    const runtime = companion.socialFeedRuntime;
    const now = Date.now();
    const providerReady = (0, __hordeExtractPorts____________________.providerHasCredentials)((0, __hordeExtractPorts____________________.companionTextProviderId)(companion));
    const scheduleCopy = (0, __hordeExtractPorts____________________.state).globalSettings.companionAgencyPaused === true
        ? 'Autonomous activity is paused. Resume agency to allow scheduled posts.'
        : !providerReady
        ? 'Text provider needs setup before autonomous posts can be written.'
        : companion.socialPostFrequency === 'manual'
            ? 'Manual cadence selected. Horde Studio will not create autonomous posts.'
            : runtime.nextPostAt > now
                ? `Next posting window in ${(0, __hordeExtractPorts____________________.companionElapsedLabel)(runtime.nextPostAt - now)}.`
                : 'A posting window is due. Horde Studio will check it shortly.';
    const errorCopy = runtime.lastError
        ? `<div class="companion-social-schedule-error" role="status">Last attempt failed: ${(0, __hordeExtractPorts____________________.escapeHTML)(runtime.lastError)}</div>` : '';
    return `<details class="companion-social-quick-settings">
        <summary><span>Autonomous posts</span><small>${(0, __hordeExtractPorts____________________.escapeHTML)(scheduleCopy)}</small></summary>
        <div class="companion-social-schedule-status"><strong>${(0, __hordeExtractPorts____________________.escapeHTML)(scheduleCopy)}</strong><span>Missed windows catch up once when the app reopens; Horde never creates a paid backlog of posts.</span></div>
        ${errorCopy}
        <label class="vh-test-check">
            <input type="checkbox" data-social-photo-posts ${companion.socialFeedImages && companion.allowPhotos ? 'checked' : ''} ${companion.allowPhotos ? '' : 'disabled'}>
            <span>Generated photo posts${companion.allowPhotos ? '' : ' (photos disabled in Studio)'}</span>
        </label>
        <button type="button" class="btn btn-ghost" data-social-post-now ${providerReady ? '' : 'disabled'}>Create a post now</button>
        <button type="button" class="btn btn-ghost danger" data-disable-social-feed>Turn feed off</button>
        <small>Pauses new posts and hides the chronological feed. The gallery and profile remain available.</small>
    </details>`;
}

function bindCompanionSocialQuickControls(companion, content) {
    const photoPosts = content.querySelector('[data-social-photo-posts]');
    if (photoPosts) photoPosts.onchange = async () => {
        companion.socialFeedImages = photoPosts.checked && companion.allowPhotos;
        await (0, __hordeExtractPorts____________________.saveState)();
    };
    const postNow = content.querySelector('[data-social-post-now]');
    if (postNow) postNow.onclick = async () => {
        if ((0, __hordeExtractPorts____________________.companionAgencyInFlight).has(companion.id)) return;
        (0, __hordeExtractPorts____________________.companionAgencyInFlight).add(companion.id);
        postNow.disabled = true;
        postNow.textContent = 'Creating post…';
        try {
            const result = await (0, __hordeExtractPorts____________________.generateCompanionAutonomousSocialPost)(companion, Date.now(), { force: true });
            if (result?.pendingPhoto) (0, __hordeExtractPorts____________________.resolveCompanionSocialPhoto)(companion, result.pendingPhoto);
            (0, __hordeExtractPorts____________________.showToast)(result?.posted ? 'Social post published.' : 'No post was created; check the feed settings or active timeline.', result?.posted ? 'success' : 'info');
        } catch (error) {
            (0, __hordeExtractPorts____________________.recordCompanionSocialFailure)(companion, error, Date.now());
            (0, __hordeExtractPorts____________________.showToast)(`Social post failed: ${error.message}`, 'error');
        } finally {
            (0, __hordeExtractPorts____________________.companionAgencyInFlight).delete(companion.id);
            await (0, __hordeExtractPorts____________________.saveState)();
            (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
        }
    };
    const disable = content.querySelector('[data-disable-social-feed]');
    if (disable) disable.onclick = async () => {
        companion.socialFeedEnabled = false;
        companion.socialFeedRuntime.nextPostAt = 0;
        await (0, __hordeExtractPorts____________________.saveState)();
        (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
        (0, __hordeExtractPorts____________________.showToast)('Feed paused. Gallery and profile history remain available.', 'info');
    };
}

function companionSocialPlatformName(companion) {
    return { instagram: 'Photo profile', microblog: 'Microblog', facebook: 'Social profile', subscriber: 'Subscriber page', custom: 'Social profile' }[companion.socialPlatform] || 'Social profile';
}

function companionSocialRelationshipHTML(companion) {
    const relation = companion.socialRelationship || { role: companion.socialPlayerRole || 'stranger', totalTips: 0 };
    const labels = { stranger: 'Not following', follower: 'Follower', mutual: 'Mutual', friend: 'Friend', subscriber: 'Subscriber', vip_subscriber: 'VIP subscriber' };
    const canSubscribe = ['subscription', 'tips_subscription'].includes(companion.socialMonetization);
    return `<section class="companion-social-relationship-card">
        <div><span>${(0, __hordeExtractPorts____________________.escapeHTML)((0, __hordeExtractPorts____________________.companionSocialPlatformName)(companion))}</span><strong>${(0, __hordeExtractPorts____________________.escapeHTML)(labels[relation.role] || relation.role)}</strong></div>
        <div class="companion-social-relationship-actions">
            ${relation.role === 'stranger' ? '<button type="button" data-social-follow>Follow</button>' : relation.role === 'follower' ? '<button type="button" data-social-unfollow>Following</button>' : ''}
            ${canSubscribe && !['subscriber', 'vip_subscriber'].includes(relation.role) ? `<button type="button" class="primary" data-social-subscribe>Subscribe · ${(0, __hordeExtractPorts____________________.escapeHTML)(String(companion.socialSubscriptionPrice))} ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.socialCurrency)}</button>` : ''}
        </div>
        ${relation.totalTips > 0 ? `<small>You have tipped ${(0, __hordeExtractPorts____________________.escapeHTML)(String(relation.totalTips))} ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.socialCurrency)} in this timeline.</small>` : ''}
    </section>`;
}

function bindCompanionSocialRelationshipControls(companion, content) {
    const relation = companion.socialRelationship;
    const follow = content.querySelector('[data-social-follow]');
    if (follow) follow.onclick = async () => {
        relation.role = 'follower'; relation.engagement = Math.max(relation.engagement, 4);
        await (0, __hordeExtractPorts____________________.saveState)(); (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
    };
    const unfollow = content.querySelector('[data-social-unfollow]');
    if (unfollow) unfollow.onclick = async () => {
        relation.role = 'stranger'; await (0, __hordeExtractPorts____________________.saveState)(); (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
    };
    const subscribe = content.querySelector('[data-social-subscribe]');
    if (subscribe) subscribe.onclick = async () => {
        relation.role = 'subscriber'; relation.subscribedAt = Date.now(); relation.engagement = Math.max(relation.engagement, 12);
        companion.lifeEvents.push(normalizeCompanionLifeEvent({
            text: `The player subscribed to ${companion.name}'s social page for ${companion.socialSubscriptionPrice} ${companion.socialCurrency}.`,
            createdAt: Date.now(), source: 'relationship'
        }));
        companion.lifeEvents = companion.lifeEvents.slice(-200);
        (0, __hordeExtractPorts____________________.persistCompanionRuntime)(companion); await (0, __hordeExtractPorts____________________.saveState)(); (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
        (0, __hordeExtractPorts____________________.showToast)(`${companion.name} can notice that you subscribed.`, 'success');
    };
}

function companionSocialPostAccessible(companion, post) {
    const role = companion.socialRelationship?.role || 'stranger';
    if (post.visibility === 'followers') return role !== 'stranger';
    if (post.visibility === 'subscribers') return ['subscriber', 'vip_subscriber'].includes(role);
    if (post.visibility === 'paid') return post.unlockedByPlayer || role === 'vip_subscriber';
    return true;
}

function companionSocialCommentsHTML(post) {
    const comments = (post.comments || []).slice(-3);
    return `${comments.length ? `<div class="companion-social-comments">${comments.map(comment =>
        `<div><strong>${(0, __hordeExtractPorts____________________.escapeHTML)(comment.authorId?comment.authorName||'Contact':'You')}</strong><span>${(0, __hordeExtractPorts____________________.escapeHTML)(comment.text)}</span></div>`).join('')}</div>` : ''}
        <form class="companion-social-comment-form" data-comment-social-post="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">
            <input type="text" maxlength="500" placeholder="Comment on this post…" aria-label="Comment on this post">
            <button type="submit">Comment</button>
        </form>`;
}

function recordCompanionSocialInteraction(companion, post, action, detail = '', nowMs = Date.now()) {
    const subject = post?.text || post?.category || (post?.photo ? 'photo post' : 'social post');
    const summary = `The player ${action} ${companion.name}'s ${String(subject).slice(0, 180)}${detail ? `: ${detail}` : ''}.`;
    companionRecordContinuityEvent(companion, {
        type: 'social_interaction', summary, certainty: 100,
        createdAt: nowMs, perceivedAt: nowMs,
        dedupeKey: `social:${post?.id || 'profile'}:${action}:${detail}:${nowMs}`
    });
    companionSetDecisionEvidence(companion, {
        decision: 'Remember the social interaction and decide naturally whether to react later',
        perceived: summary, interpretation: '',
        pressures: (0, __hordeExtractPorts____________________.companionDecisionPressures)(companion, nowMs),
        confidence: 100, source: 'kernel', createdAt: nowMs
    });
}

async function addCompanionSocialComment(companion, post, text) {
    const commentText = String(text || '').trim().slice(0, 500);
    if (!commentText) return false;
    post.comments ||= [];
    post.comments.push({
        id: livingId('vh_social_comment', `${post.id}|${Date.now()}|${commentText}`),
        text: commentText,
        createdAt: Date.now()
    });
    post.comments = post.comments.slice(-50);
    companion.socialRelationship.engagement = livingClamp(companion.socialRelationship.engagement + 2, 0, 100);
    companion.lifeEvents.push(normalizeCompanionLifeEvent({
        text: `The player commented “${commentText}” on ${companion.name}'s social post “${post.text || post.category || 'photo'}”.`,
        createdAt: Date.now(), source: 'relationship'
    }));
    companion.lifeEvents = companion.lifeEvents.slice(-200);
    (0, __hordeExtractPorts____________________.recordCompanionSocialInteraction)(companion, post, 'commented on', `“${commentText}”`);
    (0, __hordeExtractPorts____________________.persistCompanionRuntime)(companion);
    await (0, __hordeExtractPorts____________________.saveState)();
    return true;
}

function bindCompanionSocialCommentForms(companion, root, options = {}) {
    root.querySelectorAll('[data-comment-social-post]').forEach(form => {
        form.onsubmit = async event => {
            event.preventDefault();
            const post = companion.socialPosts.find(item => item.id === form.dataset.commentSocialPost);
            const input = form.querySelector('input');
            if (!post || !input || !input.value.trim()) return;
            if (await (0, __hordeExtractPorts____________________.addCompanionSocialComment)(companion, post, input.value)) {
                options.onComment?.();
                (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
                (0, __hordeExtractPorts____________________.showToast)(`${companion.name} will see your comment and may—or may not—bring it up.`, 'success');
            }
        };
    });
}

function openCompanionSocialImage(companion, post) {
    if (!post?.photo || !(0, __hordeExtractPorts____________________.companionSocialPostAccessible)(companion, post)) return;
    document.querySelector('.companion-social-lightbox')?.remove();
    const lightbox = document.createElement('div');
    lightbox.className = 'companion-social-lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', `Photo post from ${companion.name || 'Virtual Human'}`);
    lightbox.innerHTML = `<div class="companion-social-lightbox-card">
        <button type="button" class="companion-social-lightbox-close" aria-label="Close full-size image">×</button>
        <img src="${(0, __hordeExtractPorts____________________.escapeHTML)(post.photo)}" alt="Full-size social post from ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.name || 'Virtual Human')}">
        <div class="companion-social-lightbox-meta">
            <strong>${(0, __hordeExtractPorts____________________.escapeHTML)(companion.name || 'Virtual Human')}</strong>
            ${post.text ? `<p>${(0, __hordeExtractPorts____________________.escapeHTML)(post.text)}</p>` : ''}
            ${(0, __hordeExtractPorts____________________.companionSocialCommentsHTML)(post)}
        </div>
    </div>`;
    const close = () => {
        document.removeEventListener('keydown', onKeydown);
        lightbox.remove();
    };
    const onKeydown = event => { if (event.key === 'Escape') close(); };
    lightbox.onclick = event => { if (event.target === lightbox) close(); };
    lightbox.querySelector('.companion-social-lightbox-close').onclick = close;
    (0, __hordeExtractPorts____________________.bindCompanionSocialCommentForms)(companion, lightbox, { onComment: close });
    document.addEventListener('keydown', onKeydown);
    document.body.appendChild(lightbox);
    lightbox.querySelector('.companion-social-lightbox-close').focus();
}

function bindCompanionSocialImageOpeners(companion, root) {
    root.querySelectorAll('[data-retry-social-photo]').forEach(button => {
        button.onclick = async () => {
            const post = companion.socialPosts.find(item => item.id === button.dataset.retrySocialPhoto);
            if (!post || post.pending || !post.scene || !(0, __hordeExtractPorts____________________.companionSocialPostAccessible)(companion, post)) return;
            post.pending = true; post.generationError = '';
            await (0, __hordeExtractPorts____________________.saveState)();
            (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
            await (0, __hordeExtractPorts____________________.resolveCompanionSocialPhoto)(companion, post);
        };
    });
    root.querySelectorAll('img').forEach(image => {
        image.addEventListener('error', () => {
            const host = image.closest('.companion-social-photo-open, .companion-social-gallery > button');
            if (!host || host.classList.contains('media-unavailable')) return;
            host.classList.add('media-unavailable');
            image.hidden = true;
            host.insertAdjacentHTML('beforeend', '<span class="companion-social-image-error">Photo unavailable</span>');
        }, { once: true });
    });
    root.querySelectorAll('[data-open-social-photo]').forEach(button => {
        button.onclick = () => {
            const post = companion.socialPosts.find(item => item.id === button.dataset.openSocialPhoto);
            if (post) (0, __hordeExtractPorts____________________.openCompanionSocialImage)(companion, post);
        };
    });
}

function clearPlayback(content) {
    if (!content) return;
    content.disposeClips?.();
    content.disposeClips = null;
    content.clipSignature = '';
    if (content.classList.contains('clips-mode')) content.replaceChildren();
    content.classList.remove('clips-mode');
}
function closeCompanionSocialDrawer(){
    clearPlayback(document.getElementById('companion-social-content'));
    const companion=(0, __hordeExtractPorts____________________.getCompanion)((0, __hordeExtractPorts____________________.state).activeCompanionId);
    if(companion)(0, __hordeExtractPorts____________________.companionSocialPanelVisibility).set((0, __hordeExtractPorts____________________.companionSocialPanelKey)(companion),false);
    const panel=document.getElementById('companion-social-panel');panel?.classList.add('hidden');
    document.getElementById('companion-social-backdrop')?.classList.add('hidden');
    panel?.querySelectorAll('video').forEach(video=>video.pause());
    const launch=document.getElementById('companion-social-btn');launch?.setAttribute('aria-expanded','false');launch?.classList.remove('active');
    if(panel?.contains(document.activeElement)) {
        const trigger=panel._contactTrigger;
        const current=trigger?.isConnected ? trigger :
            document.querySelector('#vh-primary-chat [data-contact-tab="' + trigger?.dataset.contactTab + '"]');
        (current?.offsetWidth ? current : launch)?.focus({preventScroll:true});
    }
    if(panel) panel._contactTrigger=null;
}

function syncCompanionSocialDrawer(panel,open){
    if(panel.parentElement!==document.body)document.body.append(panel);
    let backdrop=document.getElementById('companion-social-backdrop');
    if(!backdrop){backdrop=document.createElement('div');backdrop.id='companion-social-backdrop';backdrop.className='hidden';backdrop.setAttribute('aria-hidden','true');backdrop.onclick=(0, __hordeExtractPorts____________________.closeCompanionSocialDrawer);document.body.append(backdrop);}
    const wasHidden=panel.classList.contains('hidden');
    panel.classList.toggle('hidden',!open);backdrop.classList.toggle('hidden',!open);
    const launch=document.getElementById('companion-social-btn');launch?.setAttribute('aria-expanded',String(open));launch?.setAttribute('aria-controls',panel.id);
    if(open&&wasHidden)document.getElementById('companion-social-close-btn')?.focus({preventScroll:true});
    if(!open)clearPlayback(panel.querySelector('#companion-social-content'));
}

function renderCompanionSocialPanel(companion) {
    const button = document.getElementById('companion-social-btn');
    const panel = document.getElementById('companion-social-panel');
    const content = document.getElementById('companion-social-content');
    if (!button || !panel || !content) return;
    const panelKey = (0, __hordeExtractPorts____________________.companionSocialPanelKey)(companion);
    const open = (0, __hordeExtractPorts____________________.companionSocialPanelVisibility).has(panelKey)
        ? (0, __hordeExtractPorts____________________.companionSocialPanelVisibility).get(panelKey) : false;
    (0, __hordeExtractPorts____________________.syncCompanionSocialDrawer)(panel,open);
    button.classList.remove('hidden');
    button.classList.toggle('active', open);
    if (content.dataset.life !== panelKey) {
        clearPlayback(content);
        content.replaceChildren();
        content.dataset.life = panelKey;
        content._vhFeedSignature = null;
        content.scrollTop = 0;
    }
    if(companion.lifeProfile?.world?.frame?.mode==='private_social'&&!VHWorldEngine.connected(companion)) {
        clearPlayback(content);
        document.getElementById('cc-social-title').textContent = companion.name || 'Social profile';
        button.textContent = 'Social Media';
        content._vhFeedSignature = null;
        button.title = 'Private profile';
        button.setAttribute('aria-label', 'Open private social profile');
        document.querySelector('.companion-social-head-copy .vh-eyebrow').textContent = 'Private profile';
        document.querySelector('.companion-social-tabs').hidden = true;
        document.getElementById('cc-social-enabled-toggle').hidden = true;
        content.textContent='This profile is private. Send a connection request from the chat and wait for acceptance.';
        return;
    }

    const serviceSocial=typeof vh2Linked==='function'&&vh2Linked(companion);
    if(content.dataset.socialTab!==(0, __hordeExtractPorts____________________.companionSocialTab)){content.dataset.socialTab=(0, __hordeExtractPorts____________________.companionSocialTab);content.scrollTop=0;}
    document.querySelector('.companion-social-tabs').hidden=false;document.getElementById('cc-social-enabled-toggle').hidden=false;

    button.setAttribute('aria-label', 'Open social media');
    button.innerHTML = `<span aria-hidden="true">▦</span> Social Media <span class="companion-social-state ${companion.socialFeedEnabled ? 'on' : 'off'}">${companion.socialFeedEnabled ? 'On' : 'Off'}</span>`;
    button.title = companion.socialFeedEnabled
        ? 'Social feed and gallery' : 'Set up social feed and gallery';
    const masterToggle = document.getElementById('cc-social-enabled-toggle');
    if (masterToggle) {
        masterToggle.setAttribute('aria-pressed', String(companion.socialFeedEnabled));
        masterToggle.classList.toggle('active', companion.socialFeedEnabled);
        masterToggle.textContent = companion.socialFeedEnabled ? 'Feed active' : 'Feed paused';
    }
    document.getElementById('cc-social-title').textContent = companion.name || 'Social profile';
    const socialEyebrow=document.querySelector('.companion-social-head-copy .vh-eyebrow');if(socialEyebrow)socialEyebrow.textContent=serviceSocial&&(0, __hordeExtractPorts____________________.companionSocialTab)==='gallery'?'Personal gallery':'Public profile';
    const tabLabels = companion.socialPlatform === 'subscriber'
        ? { feed: 'Posts', gallery: 'Media vault', clips: 'Clips' }
        : companion.socialPlatform === 'microblog' ? { feed: 'Timeline', gallery: 'Media', clips: 'Clips' }
        : { feed: 'Feed', gallery: 'Gallery', clips: 'Clips' };
    document.querySelectorAll('[data-companion-social-tab]').forEach(tab => {
        const active = tab.dataset.companionSocialTab === (0, __hordeExtractPorts____________________.companionSocialTab);
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        tab.textContent = tabLabels[tab.dataset.companionSocialTab];
    });
    // The drawer is outside the chat layout and rebuilt when opened. Avoid
    // reconstructing a potentially large feed on every transcript poll while
    // it is hidden; this used to make long chats stutter during replies.
    if (!open) return;
    if ((0, __hordeExtractPorts____________________.companionSocialTab) !== 'clips') clearPlayback(content);
    if(serviceSocial){const master=document.getElementById('cc-social-enabled-toggle');master.textContent='Posting settings';master.removeAttribute('aria-pressed');master.classList.remove('active');master.title='Life activity and social posting controls';if((0, __hordeExtractPorts____________________.companionSocialTab)!=='clips'){content.classList.remove('clips-mode');vh2RenderSocial(companion,content,button);return;}}
    content.classList.toggle('clips-mode', (0, __hordeExtractPorts____________________.companionSocialTab) === 'clips');
    if ((0, __hordeExtractPorts____________________.companionSocialTab) === 'clips') {
        const timeline=(0, __hordeExtractPorts____________________.getActiveCompanionTimeline)(companion.id);
        const missingStarters=timeline?.vh2&&(companion.startingVideoClips||[]).some(clip=>!(timeline.vh2.clips||[]).some(j=>j.id===clip.id));
        if(missingStarters&&!vh2StarterClipSyncLocks.has(timeline.vh2.worldId)&&!timeline.vh2.starterClipError){
            const refresh = () => {
                if (content.dataset.life === panelKey && (0, __hordeExtractPorts____________________.companionSocialTab) === 'clips'
                    && (0, __hordeExtractPorts____________________.getActiveCompanionTimeline)(companion.id) === timeline
                    && (0, __hordeExtractPorts____________________.state).activeCompanionId === companion.id)
                    (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
            };
            void vh2SyncStarterClips(companion,timeline).then(refresh, error => {
                timeline.vh2.starterClipError = error.message;
                refresh();
            });
        }
        const jobs = (companion.videoJobs || []).filter(job=>!job.deletedAt).slice().reverse();
        const readyJobs = jobs.filter(job => job.status === 'ready' && (job.assetId || job.bundledSrc || job.outputUrl));
        const queueJobs = jobs.filter(job => !readyJobs.includes(job));
        const signature = JSON.stringify([panelKey, companion.name,companion.allowVideoClips,
            missingStarters, timeline?.vh2?.starterClipError,
            (0, __hordeExtractPorts____________________.companionClipRequestFeedback).get(companion.id),
            jobs.map(j => [j.id,j.status,j.caption,j.assetId,j.bundledSrc,j.outputUrl,j.error,j.progress,j.likeCount])]);
        if (signature === content.clipSignature && content.querySelector('.companion-clips-shell')) return;
        content.disposeClips?.();
        content.disposeClips = null;
        content.clipSignature = signature;
        const avatarStyle = companion.profilePhoto ? `background-image:url(&quot;${(0, __hordeExtractPorts____________________.escapeHTML)(companion.profilePhoto)}&quot;)` : '';
        content.innerHTML = `<div class="companion-clips-shell">
            <div class="companion-clips-toolbar">
                <strong>Clips</strong><span data-clip-position aria-live="polite"></span>
                <button type="button" data-request-companion-clip ${companion.allowVideoClips ? '' : 'disabled'} aria-label="${readyJobs.length ? 'Create another clip' : 'Create a clip'}">＋ ${readyJobs.length ? 'Create another clip' : 'Create clip'}</button>
            </div>
            ${missingStarters?`<p class="vh-clip-request-receipt" role="status">${(0, __hordeExtractPorts____________________.escapeHTML)(timeline.vh2.starterClipError||'Adding starter clips to this life…')}${timeline.vh2.starterClipError?'<button type="button" class="tool-btn" data-retry-starters>Retry import</button>':''}</p>`:''}
            ${(0, __hordeExtractPorts____________________.companionClipRequestFeedback).has(companion.id)?`<p class="vh-clip-request-receipt" role="status">${(0, __hordeExtractPorts____________________.escapeHTML)((0, __hordeExtractPorts____________________.companionClipRequestFeedback).get(companion.id).text)}</p>`:''}
            ${!companion.allowVideoClips && !readyJobs.length ? '<div class="companion-clips-disabled">New clip requests are off. Enable them in Studio → Video & Clips.</div>' : ''}
            ${readyJobs.length ? `<div class="companion-clips-feed" tabindex="0" aria-label="Vertical clips. Scroll for the next clip.">${readyJobs.map((job, index) => `<article class="companion-clip-card ready" data-clip-job="${(0, __hordeExtractPorts____________________.escapeHTML)(job.id)}">
                <div class="companion-clip-stage">
                    <div class="companion-clip-video-slot" data-clip-video-slot></div>
                    <button type="button" class="companion-clip-play-hitbox" data-clip-toggle-play aria-label="Play or pause clip"><span>▶</span></button>
                    <div class="companion-clip-shade"></div>
                    <div class="companion-clip-nav">
                        <button type="button" data-clip-prev ${index === 0 ? 'disabled' : ''} aria-label="Previous clip">⌃</button>
                        <button type="button" data-clip-next ${index === readyJobs.length - 1 ? 'disabled' : ''} aria-label="Next clip">⌄</button>
                    </div>
                    <div class="companion-clip-playback"><i data-clip-playback-progress></i></div><time data-clip-time>0:00</time>
                </div>
                    <div class="companion-clip-creator">
                        <span class="companion-clip-avatar" style="${avatarStyle}">${companion.profilePhoto ? '' : (0, __hordeExtractPorts____________________.escapeHTML)((0, __hordeExtractPorts____________________.companionInitials)(companion.name))}</span>
                        <div><strong>@${(0, __hordeExtractPorts____________________.escapeHTML)((companion.name || 'virtualhuman').replace(/[^a-z0-9]+/gi, '').toLowerCase())}</strong><p>${(0, __hordeExtractPorts____________________.escapeHTML)(job.caption || 'A new moment.')}</p></div>
                    </div>
                    <div class="companion-clip-actions">
                        <button type="button" data-clip-like aria-pressed="${!!job.likedByPlayer}" class="${job.likedByPlayer ? 'liked' : ''}" aria-label="${job.likedByPlayer ? 'Unlike' : 'Like'} clip"><b>${job.likedByPlayer ? '♥' : '♡'}</b><span>${(0, __hordeExtractPorts____________________.escapeHTML)((0, __hordeExtractPorts____________________.companionClipCountLabel)((Number(job.likeCount) || 0) + (job.likedByPlayer ? 1 : 0)))}</span></button>
                        <button type="button" data-clip-sound aria-label="Unmute clip">🔇</button>
                        <button type="button" data-edit-clip-caption="${(0, __hordeExtractPorts____________________.escapeHTML)(job.id)}" aria-label="Edit clip caption">Edit caption</button><button type="button" data-delete-clip="${(0, __hordeExtractPorts____________________.escapeHTML)(job.id)}" aria-label="Delete clip"><b>×</b><span>Delete</span></button>
                    </div>
            </article>`).join('')}</div>` : !queueJobs.length ? `<div class="companion-clips-empty"><span>▶</span><strong>No clips yet</strong><p>Create a scene from their life. Video renders only when you choose Generate.</p><button type="button" data-request-companion-clip ${companion.allowVideoClips ? '' : 'disabled'}>Create a clip</button></div>` : ''}
            ${queueJobs.length ? `<section class="companion-clips-queue vh-visible-clip-queue" aria-label="Clip generation"><h3>In progress & drafts <span>${queueJobs.length}</span></h3>${queueJobs.map(job => {const status=(0, __hordeExtractPorts____________________.companionClipStatus)(companion,job);return `<article data-clip-job="${(0, __hordeExtractPorts____________________.escapeHTML)(job.id)}"><div><strong>${(0, __hordeExtractPorts____________________.escapeHTML)(job.concept || job.requestText || job.clipType)}</strong><span class="vh-clip-stage">${(0, __hordeExtractPorts____________________.escapeHTML)(status.title)}</span></div><p role="status">${(0, __hordeExtractPorts____________________.escapeHTML)(status.detail)}</p><small>${(0, __hordeExtractPorts____________________.escapeHTML)((0, __hordeExtractPorts____________________.videoProviderDisplayName)(job.provider))} · ${(0, __hordeExtractPorts____________________.escapeHTML)(job.model||'Model selected at generation')} · ${job.duration}s</small>${['generating','downloading'].includes(job.status)?`<div class="companion-clip-progress"><i style="width:${Math.max(0,Math.min(100,Number(job.progress)||0))}%"></i></div>`:''}${job.reason?`<p>${(0, __hordeExtractPorts____________________.escapeHTML)(job.reason)}</p>`:''}${job.error?`<p class="vh-clip-error">${(0, __hordeExtractPorts____________________.escapeHTML)(job.error)}</p>`:''}${['draft','accepted'].includes(job.status)?`<button type="button" data-generate-clip="${(0, __hordeExtractPorts____________________.escapeHTML)(job.id)}">Generate clip</button>`:''}${job.status==='failed'?`<button type="button" data-generate-clip="${(0, __hordeExtractPorts____________________.escapeHTML)(job.id)}">Retry generation</button>`:''}<button type="button" class="vh-delete-clip" data-delete-clip="${(0, __hordeExtractPorts____________________.escapeHTML)(job.id)}" ${['submitting','queued','generating','downloading'].includes(job.status)?'disabled title="Available when generation finishes"':''}>Delete clip</button>`+'</article>';}).join('')}</section>` : ''}
        </div>`;
        content.querySelector('[data-request-companion-clip]')?.addEventListener('click', () => (0, __hordeExtractPorts____________________.requestCompanionClip)(companion));
        content.querySelector('[data-retry-starters]')?.addEventListener('click',()=>{delete timeline.vh2.starterClipError;(0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);});
        content.querySelector('.companion-clips-empty [data-request-companion-clip]')?.addEventListener('click', () => (0, __hordeExtractPorts____________________.requestCompanionClip)(companion));
        content.querySelectorAll('[data-edit-clip-caption]').forEach(button=>{button.onclick=()=>(0, __hordeExtractPorts____________________.editCompanionClipCaption)(companion,companion.videoJobs.find(job=>job.id===button.dataset.editClipCaption));});
        content.querySelectorAll('[data-delete-clip]').forEach(button=>{button.onclick=()=>(0, __hordeExtractPorts____________________.deleteCompanionClip)(companion,companion.videoJobs.find(job=>job.id===button.dataset.deleteClip),button);});
        content.querySelectorAll('[data-generate-clip]').forEach(button => {
            button.onclick = () => (0, __hordeExtractPorts____________________.runCompanionVideoJob)(companion, companion.videoJobs.find(job => job.id === button.dataset.generateClip));
        });
        (0, __hordeExtractPorts____________________.bindCompanionClipViewer)(companion, content, readyJobs);
        return;
    }
    const posts = companion.socialPosts.slice().sort((left, right) => right.createdAt - left.createdAt);
    posts.filter(post => post.pending && post.scene).forEach(post => (0, __hordeExtractPorts____________________.resolveCompanionSocialPhoto)(companion, post));
    const relationshipCard = (0, __hordeExtractPorts____________________.companionSocialRelationshipHTML)(companion);
    const pausedBanner = !companion.socialFeedEnabled
        ? '<div class="companion-social-paused-banner"><strong>Feed paused</strong><span>No new posts will be created. Your gallery and social relationship are still available.</span><button type="button" data-social-resume>Resume feed</button></div>' : '';
    const quickControls = companion.socialFeedEnabled ? (0, __hordeExtractPorts____________________.companionSocialQuickControlsHTML)(companion) : '';
    if ((0, __hordeExtractPorts____________________.companionSocialTab) === 'gallery') {
        const photos = posts.filter(post => post.photo || post.kind === 'photo');
        content.innerHTML = relationshipCard + pausedBanner + quickControls + (photos.length
            ? `<div class="companion-social-gallery">${photos.map(post => (0, __hordeExtractPorts____________________.companionSocialPostAccessible)(companion, post)
                ? !post.photo ? `<div class="companion-social-photo-state">${post.pending ? 'Generating photo…' : (0, __hordeExtractPorts____________________.escapeHTML)(post.generationError || 'Photo unavailable')}${!post.pending && post.scene ? `<button type="button" class="btn btn-secondary" data-retry-social-photo="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">Retry photo</button>` : ''}</div>`
                : `<button type="button" data-open-social-photo="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}" aria-label="Open photo: ${(0, __hordeExtractPorts____________________.escapeHTML)(post.text || 'social post')}"><img src="${(0, __hordeExtractPorts____________________.escapeHTML)(post.photo)}" alt="Gallery post from ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.name || 'virtual human')}" title="${(0, __hordeExtractPorts____________________.escapeHTML)(post.text || post.scene || '')}"></button>`
                : `<div class="companion-social-gallery-lock"><span>🔒</span><small>${post.visibility === 'paid' ? `${post.unlockPrice || companion.socialSubscriptionPrice} ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.socialCurrency)}` : post.visibility}</small></div>`).join('')}</div>`
            : '<div class="companion-social-empty">No gallery photos yet. Photo posts appear here automatically.</div>');
        (0, __hordeExtractPorts____________________.bindCompanionSocialQuickControls)(companion, content);
        (0, __hordeExtractPorts____________________.bindCompanionSocialRelationshipControls)(companion, content);
        (0, __hordeExtractPorts____________________.bindCompanionSocialImageOpeners)(companion, content);
        const resume = content.querySelector('[data-social-resume]');
        if (resume) resume.onclick = () => document.getElementById('cc-social-enabled-toggle').click();
        return;
    }
    if (!companion.socialFeedEnabled) {
        content.innerHTML = relationshipCard + pausedBanner;
        (0, __hordeExtractPorts____________________.bindCompanionSocialRelationshipControls)(companion, content);
        content.querySelector('[data-social-resume]').onclick = () => document.getElementById('cc-social-enabled-toggle').click();
        return;
    }
    content.innerHTML = relationshipCard + quickControls + (posts.length ? posts.map(post => {
        const avatarStyle = companion.profilePhoto
            ? `background-image:url(&quot;${(0, __hordeExtractPorts____________________.escapeHTML)(companion.profilePhoto)}&quot;)` : '';
        const accessible = (0, __hordeExtractPorts____________________.companionSocialPostAccessible)(companion, post);
        const photo = post.pending
            ? '<div class="companion-social-photo-state">Generating photo…</div>'
            : post.photo && accessible ? `<button type="button" class="companion-social-photo-open" data-open-social-photo="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}" aria-label="Open full-size photo"><img src="${(0, __hordeExtractPorts____________________.escapeHTML)(post.photo)}" alt="Social post from ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.name || 'virtual human')}"></button>`
            : post.generationError ? `<div class="companion-social-photo-state">Photo failed · ${(0, __hordeExtractPorts____________________.escapeHTML)(post.generationError)}${accessible && post.scene ? `<button type="button" class="btn btn-secondary" data-retry-social-photo="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">Retry photo</button>` : ''}</div>` : '';
        const locked = !accessible ? `<div class="companion-social-locked"><strong>Locked post</strong><span>${post.visibility === 'paid' ? `${post.unlockPrice || companion.socialSubscriptionPrice} ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.socialCurrency)} to unlock` : 'Available to followers or subscribers'}</span>${post.visibility === 'paid' ? `<button type="button" data-unlock-social-post="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">Unlock</button>` : ''}</div>` : '';
        const canTip = ['tips', 'tips_subscription'].includes(companion.socialMonetization);
        return `<article class="companion-social-post">
            <div class="companion-social-post-head"><span class="companion-social-post-avatar" style="${avatarStyle}">${companion.profilePhoto ? '' : (0, __hordeExtractPorts____________________.escapeHTML)((0, __hordeExtractPorts____________________.companionInitials)(companion.name))}</span><div><strong>${(0, __hordeExtractPorts____________________.escapeHTML)(companion.name || 'Virtual human')}</strong><time>${(0, __hordeExtractPorts____________________.escapeHTML)((0, __hordeExtractPorts____________________.companionTimestampLabel)(companion, post.createdAt))}</time></div></div>
            ${accessible && post.text ? `<div class="companion-social-post-copy">${(0, __hordeExtractPorts____________________.escapeHTML)(post.text)}</div>` : ''}${photo}${locked}
            <div class="companion-social-post-actions"><button type="button" class="companion-social-like${post.likedByPlayer ? ' liked' : ''}" data-like-social-post="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">${post.likedByPlayer ? '♥ Liked' : '♡ Like'}</button>${canTip ? `<button type="button" class="companion-social-tip" data-tip-social-post="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">Tip${post.tipsFromPlayer ? ` · ${post.tipsFromPlayer}` : ''}</button>` : ''}</div>
            ${canTip ? `<div class="companion-social-tip-menu hidden" data-tip-menu="${(0, __hordeExtractPorts____________________.escapeHTML)(post.id)}">${[5, 10, 25, 50].map(amount => `<button type="button" data-tip-amount="${amount}">${amount} ${(0, __hordeExtractPorts____________________.escapeHTML)(companion.socialCurrency)}</button>`).join('')}</div>` : ''}
            ${accessible ? (0, __hordeExtractPorts____________________.companionSocialCommentsHTML)(post) : ''}
        </article>`;
    }).join('') : '<div class="companion-social-empty">Nothing posted yet. This feed grows from their active life rather than filling itself with random content.</div>');
    (0, __hordeExtractPorts____________________.bindCompanionSocialQuickControls)(companion, content);
    (0, __hordeExtractPorts____________________.bindCompanionSocialRelationshipControls)(companion, content);
    (0, __hordeExtractPorts____________________.bindCompanionSocialImageOpeners)(companion, content);
    (0, __hordeExtractPorts____________________.bindCompanionSocialCommentForms)(companion, content);
    content.querySelectorAll('[data-like-social-post]').forEach(like => {
        like.onclick = async () => {
            const post = companion.socialPosts.find(item => item.id === like.dataset.likeSocialPost);
            if (!post) return;
            post.likedByPlayer = !post.likedByPlayer;
            post.likedAt = post.likedByPlayer ? Date.now() : 0;
            companion.socialRelationship.engagement = livingClamp(companion.socialRelationship.engagement + (post.likedByPlayer ? 1 : -1), 0, 100);
            (0, __hordeExtractPorts____________________.recordCompanionSocialInteraction)(companion, post, post.likedByPlayer ? 'liked' : 'unliked');
            (0, __hordeExtractPorts____________________.persistCompanionRuntime)(companion);
            await (0, __hordeExtractPorts____________________.saveState)();
            (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
        };
    });
    content.querySelectorAll('[data-tip-social-post]').forEach(button => {
        button.onclick = () => content.querySelector(`[data-tip-menu="${CSS.escape(button.dataset.tipSocialPost)}"]`)?.classList.toggle('hidden');
    });
    content.querySelectorAll('[data-unlock-social-post]').forEach(button => {
        button.onclick = async () => {
            const post = companion.socialPosts.find(item => item.id === button.dataset.unlockSocialPost);
            if (!post) return;
            const amount = livingClamp(Number(post.unlockPrice || companion.socialSubscriptionPrice) || 0, 0, 1000000);
            post.unlockedByPlayer = true;
            post.tipsFromPlayer += amount;
            post.lastTipAt = Date.now();
            companion.socialRelationship.totalTips += amount;
            companion.socialRelationship.lastTipAt = Date.now();
            companion.socialRelationship.engagement = livingClamp(companion.socialRelationship.engagement + Math.max(2, Math.round(amount / 10)), 0, 100);
            companion.lifeEvents.push(normalizeCompanionLifeEvent({
                text: `The player unlocked a paid social post for ${amount} ${companion.socialCurrency}.`,
                createdAt: Date.now(), source: 'relationship'
            }));
            companion.lifeEvents = companion.lifeEvents.slice(-200);
            (0, __hordeExtractPorts____________________.recordCompanionSocialInteraction)(companion, post, 'unlocked', `${amount} ${companion.socialCurrency}`);
            (0, __hordeExtractPorts____________________.persistCompanionRuntime)(companion); await (0, __hordeExtractPorts____________________.saveState)(); (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
            (0, __hordeExtractPorts____________________.showToast)(`Unlocked for ${amount} ${companion.socialCurrency}. This is fictional roleplay currency.`, 'success');
        };
    });
    content.querySelectorAll('[data-tip-amount]').forEach(button => {
        button.onclick = async () => {
            const menu = button.closest('[data-tip-menu]');
            const post = companion.socialPosts.find(item => item.id === menu?.dataset.tipMenu);
            if (!post) return;
            const amount = livingClamp(Number(button.dataset.tipAmount) || 0, 0, 1000000);
            post.tipsFromPlayer += amount; post.lastTipAt = Date.now();
            companion.socialRelationship.totalTips += amount;
            companion.socialRelationship.lastTipAt = Date.now();
            companion.socialRelationship.engagement = livingClamp(companion.socialRelationship.engagement + Math.max(2, Math.round(amount / 10)), 0, 100);
            companion.lifeEvents.push(normalizeCompanionLifeEvent({
                text: `The player tipped ${amount} ${companion.socialCurrency} on the social post “${post.text || post.category || 'photo'}”.`,
                createdAt: Date.now(), source: 'relationship'
            }));
            companion.lifeEvents = companion.lifeEvents.slice(-200);
            (0, __hordeExtractPorts____________________.recordCompanionSocialInteraction)(companion, post, 'tipped on', `${amount} ${companion.socialCurrency}`);
            (0, __hordeExtractPorts____________________.persistCompanionRuntime)(companion); await (0, __hordeExtractPorts____________________.saveState)(); (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
            (0, __hordeExtractPorts____________________.showToast)(`${companion.name} can notice your ${amount} ${companion.socialCurrency} tip.`, 'success');
        };
    });
}

function setupCompanionSocialPanel() {
    const panel = document.getElementById('companion-social-panel');
    document.getElementById('companion-social-btn').onclick = () => {
        const companion = (0, __hordeExtractPorts____________________.getCompanion)((0, __hordeExtractPorts____________________.state).activeCompanionId);
        if (!companion) return;
        const key = (0, __hordeExtractPorts____________________.companionSocialPanelKey)(companion);
        (0, __hordeExtractPorts____________________.companionSocialPanelVisibility).set(key, panel?.classList.contains('hidden'));
        (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
    };
    document.getElementById('companion-social-close-btn').onclick = (0, __hordeExtractPorts____________________.closeCompanionSocialDrawer);
    panel.addEventListener('keydown',event=>{
        if (event.target.matches('[data-companion-social-tab]')) {
            const tabs = [...panel.querySelectorAll('[data-companion-social-tab]')];
            const i = tabs.indexOf(event.target);
            const next = { ArrowRight:(i+1)%tabs.length, ArrowLeft:(i+tabs.length-1)%tabs.length,
                Home:0, End:tabs.length-1 }[event.key];
            if (Number.isInteger(next)) {
                event.preventDefault();
                tabs[next].click();
                tabs[next].focus();
            }
        }
        if (event.key === 'Tab' && matchMedia('(max-width:760px)').matches) {
            const fields = [...panel.querySelectorAll('button:not(:disabled),input,select,textarea,summary,[tabindex="0"]')]
                .filter(el => el.tabIndex >= 0 && !el.closest('[inert]') && el.getClientRects().length);
            if (event.shiftKey && event.target === fields[0]) { event.preventDefault(); fields.at(-1)?.focus(); }
            if (!event.shiftKey && event.target === fields.at(-1)) { event.preventDefault(); fields[0]?.focus(); }
        }
        if(event.key==='Escape'&&!document.querySelector('dialog[open]')){event.preventDefault();event.stopPropagation();(0, __hordeExtractPorts____________________.closeCompanionSocialDrawer)();}
    });
    document.getElementById('cc-social-enabled-toggle').onclick = async event => {
        const companion = (0, __hordeExtractPorts____________________.getCompanion)((0, __hordeExtractPorts____________________.state).activeCompanionId);
        if (!companion) return;
        if(vh2Linked(companion)){vhOpenLifeActivity(companion);return;}
        companion.socialFeedEnabled = !companion.socialFeedEnabled;
        companion.socialFeedRuntime.nextPostAt = companion.socialFeedEnabled
            ? (0, __hordeExtractPorts____________________.companionNextSocialPostAt)(companion, Date.now()) : 0;
        await (0, __hordeExtractPorts____________________.saveState)();
        (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
        (0, __hordeExtractPorts____________________.showToast)(companion.socialFeedEnabled ? 'Social feed resumed.' : 'Feed paused. Gallery remains available.', 'info');
    };
    document.querySelectorAll('[data-companion-social-tab]').forEach(button => {
        button.onclick = () => {
            __hordeExtractPorts____________________.companionSocialTab = button.dataset.companionSocialTab;
            const companion = (0, __hordeExtractPorts____________________.getCompanion)((0, __hordeExtractPorts____________________.state).activeCompanionId);
            if (companion) (0, __hordeExtractPorts____________________.renderCompanionSocialPanel)(companion);
        };
    });
}
return { companionSocialPanelKey, renderCompanionSocialStudio, addCompanionStarterClip, renderCompanionStarterClips, addCompanionStartingSocialPost, generateCompanionStartingSocialPosts, companionSocialQuickControlsHTML, bindCompanionSocialQuickControls, companionSocialPlatformName, companionSocialRelationshipHTML, bindCompanionSocialRelationshipControls, companionSocialPostAccessible, companionSocialCommentsHTML, recordCompanionSocialInteraction, addCompanionSocialComment, bindCompanionSocialCommentForms, openCompanionSocialImage, bindCompanionSocialImageOpeners, closeCompanionSocialDrawer, syncCompanionSocialDrawer, renderCompanionSocialPanel, setupCompanionSocialPanel };
}
__hordeExtractRoot____________________.HordeCompanionSocial = { create };
})(globalThis);
