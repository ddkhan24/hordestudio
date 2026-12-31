/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____________) {
function create(__hordeExtractPorts____________) {
function renderCompanionWorldSystems(companion) {
 const panel=document.getElementById('cs-world-systems');if(!panel)return;
 const live=!!(0, __hordeExtractPorts____________.getActiveCompanionTimeline)(companion.id)?.vh2;
 panel.innerHTML='<section class="vh-studio-action-card"><div class="vh-studio-action-copy"><span class="vh-eyebrow">Supporting cast</span><h3>Give other people lives of their own</h3><p>Build independent routines from the people and places already saved for this human. Nothing is applied without your review.</p></div><div class="vh-studio-action-buttons"><button class="btn vh-action-secondary" type="button" data-current-life>'+(live?'Open Live Human':'Manage people manually')+'</button><button class="btn vh-action-ai" type="button" data-people-ai>Draft routines with AI</button></div><small>AI drafting uses your configured text provider and may use credits. You review the proposed changes before saving.</small></section>';
 panel.querySelector('[data-people-ai]').onclick=()=>vhDraftSupportingRoutines(companion);
 panel.querySelector('[data-current-life]').onclick=()=>live?vhOpenWorkspace('people',companion.id):vhBlueprintLifeSection(companion,'people');
 (0, __hordeExtractPorts____________.renderCompanionVoiceBuilder)(companion);
}

function renderCompanionVoiceBuilder(companion){const panel=document.getElementById('cs-voice-builder');if(!panel)return;const voice=companion.lifeProfile.world.voice;
 const fields={vocabulary:['Words & expressions',1600,'Give examples, one per line. Optional: explain when each is used.','Agreement: “yeah, fair”\nSurprise: “wait what”\nUses these occasionally, not in every reply.'],fillers:['Fillers & small reactions',500,'Give short examples, separated by commas or lines.','hmm, ah okay, wait, honestly'],affection:['Affection',500,'Explain the habit, then optionally give a sample. Do not prescribe relationship progress.','Shows care through practical questions. When close: “did you get home?”'],conflict:['Disagreement',500,'Explain how their voice changes; an example helps.','Gets direct rather than sarcastic. “no, that’s not what I meant”'],punctuation:['Punctuation',300,'Describe the rule in plain language.','Few full stops; uses question marks normally.'],capitalization:['Capitalization',100,'A short instruction, not dialogue.','Mostly lowercase; capitals for emphasis.'],emoji:['Emoji use',100,'Describe frequency and give a few examples.','Occasional 😅 or 👍, usually none.']};
 panel.innerHTML='<button type="button" data-build-chat-style>Draft chat style with AI</button><p>Uses their personality, background and current style. Review suggestions before applying.</p><h3>Personal vocabulary & cadence</h3><p>Use plain text—no JSON or special syntax. Instructions describe habits; examples show their actual wording.</p>'+Object.entries(fields).map(([key,[label,limit,hint,example]])=>`<label class="form-label">${label}${['capitalization','emoji'].includes(key)?`<input class="form-input" data-voice="${key}" maxlength="${limit}" value="${(0, __hordeExtractPorts____________.escapeHTML)(String(voice[key]))}" placeholder="${(0, __hordeExtractPorts____________.escapeHTML)(example)}">`:`<textarea class="form-textarea" data-voice="${key}" rows="${key==='vocabulary'?4:3}" maxlength="${limit}" placeholder="${(0, __hordeExtractPorts____________.escapeHTML)(example)}">${(0, __hordeExtractPorts____________.escapeHTML)(String(voice[key]))}</textarea>`}<small class="form-hint">${hint}</small></label>`).join('')+`<label class="form-label">Phone-check tendency<select class="form-select" data-voice="cadence">${vhOptions([[.5,'Checks more often'],[1,'Balanced'],[2,'Checks less often'],[3,'Often leaves the phone aside']],voice.cadence)}</select><small class="form-hint">A tendency, not a fixed reply delay. Attention and the current activity still matter.</small></label>`;
 panel.querySelector('[data-build-chat-style]').onclick=()=>vhOpenPageBuilder('cs-chat-style');
 panel.querySelectorAll('[data-voice]').forEach(input=>{input.onchange=async()=>{companion.lifeProfile.world.voice[input.dataset.voice]=input.dataset.voice==='cadence'?Number(input.value):input.value;companion.lifeProfile.world=VHWorldEngine.config(companion.lifeProfile.world);await (0, __hordeExtractPorts____________.saveState)();};});}

function renderCompanionLifeActions(companion){
 if((0, __hordeExtractPorts____________.getActiveCompanionTimeline)(companion.id)?.vh2){const p=document.getElementById('cc-life-actions');if(p&&!document.getElementById('cc-gift-dialog')?.open)p.innerHTML='';const open=document.getElementById('cc-gift-open');if(open)open.onclick=()=>vh2OpenGifts(companion);return;}
 const dialog=document.getElementById('cc-gift-dialog'),panel=document.getElementById('cc-life-actions');if(!panel)return;
 document.getElementById('cc-gift-open').onclick=()=>{(0, __hordeExtractPorts____________.renderCompanionLifeActions)(companion);if(!dialog.open)dialog.showModal();};document.getElementById('cc-gift-close').onclick=()=>dialog.close();
 const p=companion.lifeProfile.world,r=VHWorldEngine.ensure(companion),connected=VHWorldEngine.connected(companion),items=p.items.filter(i=>!i.owned&&!r.inventory.includes(i.id));
 const previousMode=panel.querySelector('[data-gift-delivery]')?.value||'item',previousItem=panel.querySelector('[data-gift-item]')?.value;
 panel.innerHTML=`<header class="gift-heading"><span class="gift-eyebrow">A little something</span><h2>For ${(0, __hordeExtractPorts____________.escapeHTML)(companion.name)}</h2><p>Choose something they would love.</p></header>${!connected?`<section class="gift-empty"><h3>${r.connection.state==='pending'?'Request pending':'Connect first'}</h3><p>Gifts become available after ${p.frame.mode==='dating'?'you match':'your request is accepted'}.</p><button class="btn btn-primary" data-connect ${['pending','declined'].includes(r.connection.state)?'disabled':''}>Send connection request</button></section>`:!p.gifts.enabled?'<section class="gift-empty">This character is not accepting gifts.</section>':`
 <div class="gift-tabs" role="group" aria-label="Gift type"><button type="button" data-gift-mode="item">🎁 Gift</button><button type="button" data-gift-mode="cash">↗ Send money</button></div>
 <select hidden data-gift-delivery><option value="item">Mailed gift</option><option value="cash">Cash</option></select>
 <section data-gift-item-label><select hidden data-gift-item>${items.map(i=>`<option value="${(0, __hordeExtractPorts____________.escapeHTML)(i.id)}">${(0, __hordeExtractPorts____________.escapeHTML)(i.name)}</option>`).join('')}</select><div class="gift-catalogue">${items.map(i=>`<button type="button" class="gift-tile" data-select-gift="${(0, __hordeExtractPorts____________.escapeHTML)(i.id)}">${i.photo?`<img src="${(0, __hordeExtractPorts____________.escapeHTML)(i.photo)}" alt="">`:'<span class="gift-tile-icon">🎁</span>'}<span>${(0, __hordeExtractPorts____________.escapeHTML)(i.name)}</span></button>`).join('')}${!items.length?'<div class="gift-empty"><h3>Find their next favorite thing</h3><p>Add a photo of your gift to get started.</p></div>':''}</div></section>
 <label class="gift-upload" data-gift-upload-label>＋ Add a gift photo<input type="file" accept="image/*" data-gift-upload></label>
 <div class="gift-amount"><label for="gift-value">Amount <span>in-game balance</span></label><input id="gift-value" type="number" min="0" value="10" class="form-input" data-gift-value><small>Available: ${Number(r.playerBalance??p.gifts.playerBudget).toLocaleString(undefined,{maximumFractionDigits:2})}</small></div>
 <p class="gift-permission" data-gift-permission></p><button type="button" class="btn btn-primary gift-submit" data-offer-gift>Offer gift</button><p class="gift-footnote">In-game gifts and money. Nothing is charged or shipped.</p>`}
 <div data-gift-status role="status"></div>${r.gifts.length?`<section class="gift-history"><h3>Recent gifts</h3>${r.gifts.slice(-5).reverse().map(g=>`<div><span>${(0, __hordeExtractPorts____________.escapeHTML)(g.label)}</span><span>${(0, __hordeExtractPorts____________.escapeHTML)(g.status)}</span></div>`).join('')}</section>`:''}`;
 const modeInput=panel.querySelector('[data-gift-delivery]'),itemInput=panel.querySelector('[data-gift-item]');if(modeInput)modeInput.value=previousMode;if(itemInput&&items.some(i=>i.id===previousItem))itemInput.value=previousItem;
 const update=()=>{if(!modeInput)return;const mode=modeInput.value,item=items.find(i=>i.id===itemInput.value),allowed=mode==='cash'?(r.cashConsent??p.gifts.cashAllowed):mode==='item'?(r.mailConsent??p.gifts.mailAllowed):true;
 panel.querySelector('[data-gift-item-label]').hidden=mode==='cash';panel.querySelector('[data-gift-upload-label]').hidden=mode==='cash';panel.querySelectorAll('[data-gift-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.giftMode===mode)));panel.querySelectorAll('[data-select-gift]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.selectGift===itemInput.value)));
 panel.querySelector('[data-gift-permission]').textContent=allowed?(mode==='cash'?'They accept money transfers.':mode==='item'?'They have shared permission to receive mailed gifts.':'Delivered digitally.'):(mode==='cash'?'They have not agreed to receive money yet.':'Ask them in chat before mailing a gift.');const button=panel.querySelector('[data-offer-gift]');button.disabled=!allowed||(mode!=='cash'&&!item);button.textContent=mode==='cash'?'Send money':item?`Offer ${item.name}`:'Choose a gift';};
 panel.querySelectorAll('[data-gift-mode]').forEach(b=>b.onclick=()=>{modeInput.value=b.dataset.giftMode;update();});panel.querySelectorAll('[data-select-gift]').forEach(b=>b.onclick=()=>{itemInput.value=b.dataset.selectGift;update();});modeInput?.addEventListener('change',update);itemInput?.addEventListener('change',update);update();
 panel.querySelector('[data-connect]')?.addEventListener('click',async()=>{VHWorldEngine.requestConnection(companion,Date.now());await (0, __hordeExtractPorts____________.saveState)();(0, __hordeExtractPorts____________.renderCompanionLifeActions)(companion);});
 panel.querySelector('[data-offer-gift]')?.addEventListener('click',async e=>{const button=e.currentTarget;button.disabled=true;try{VHWorldEngine.offerGift(companion,{id:`gift-${Date.now()}`,kind:modeInput.value,itemId:itemInput.value,value:Number(panel.querySelector('[data-gift-value]').value)},Date.now());advanceCompanionWorld(companion,Date.now());await (0, __hordeExtractPorts____________.saveState)();(0, __hordeExtractPorts____________.renderCompanionLifeActions)(companion);}catch(error){panel.querySelector('[data-gift-status]').textContent=error.message;update();}});
 panel.querySelector('[data-gift-upload]')?.addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(p.items.length>=150)throw Error('Item catalogue is full.');panel.querySelector('[data-gift-status]').textContent='Adding your gift…';const photo=await (0, __hordeExtractPorts____________.normalizeUploadedImage)(file,1280,0.84);const id=`gift-item-${Date.now()}`;p.items.push({id,name:file.name.replace(/\.[^.]+$/,''),category:'accessory',tags:[],warmth:1,owned:false,photo,incompatible:[]});await (0, __hordeExtractPorts____________.saveState)();(0, __hordeExtractPorts____________.renderCompanionLifeActions)(companion);const select=panel.querySelector('[data-gift-item]');select.value=id;select.dispatchEvent(new Event('change'));}catch(error){panel.querySelector('[data-gift-status]').textContent=error.message;}});
}

function renderCompanionPhotoLocations(companion) {
    const list = document.getElementById('cs-photo-locations');
    if (!list) return;
    const liveReferences=!!(0, __hordeExtractPorts____________.getActiveCompanionTimeline)(companion.id)?.vh2;
    for(const id of ['cs-photo-location-add','cs-photo-location-picker']){const el=document.getElementById(id);if(el)el.hidden=liveReferences;}
    if(liveReferences){list.innerHTML='<p>Room and place photos for this running life are managed with their locations.</p><button type="button" class="btn btn-ghost" data-open-live-places>Open places & room photos</button>';list.querySelector('button').onclick=()=>vhOpenWorkspace('places',companion.id);return;}
    list.innerHTML = (companion.lifeProfile.places || []).filter(place=>!place.referenceDisabled).map(place => `<div class="form-section place-reference-card" data-photo-location="${(0, __hordeExtractPorts____________.escapeHTML)(place.id)}">
        <header class="place-reference-heading"><span>📍</span><div><h3>${(0, __hordeExtractPorts____________.escapeHTML)(place.label)}</h3><small>Starting place · reference photo</small></div></header>
        <details class="vh-place-photo-advanced"><summary>Room role & matching</summary><label>Room or place type<select class="form-select" data-place-role><option value="">None</option>${['bedroom','bathroom','kitchen','living room','home exterior','gym','work','campus'].map(role=>`<option ${place.referenceRole===role?'selected':''}>${role}</option>`).join('')}</select></label>
        <label>Inside / linked to<select class="form-select" data-place-parent><option value="">This is a standalone place</option>${companion.lifeProfile.places.filter(p=>p.id!==place.id).map(p=>`<option value="${(0, __hordeExtractPorts____________.escapeHTML)(p.id)}" ${place.parentPlaceId===p.id?'selected':''}>${(0, __hordeExtractPorts____________.escapeHTML)(p.label)}</option>`).join('')}</select></label>
        <label>Other names<input class="form-input" data-place-aliases value="${(0, __hordeExtractPorts____________.escapeHTML)(place.referenceAliases||'')}" placeholder="Aliases, separated by commas"></label></details>
        <label>What this place looks like<textarea class="form-textarea" rows="4" data-place-description placeholder="Describe the layout, furniture, materials and distinctive details…">${(0, __hordeExtractPorts____________.escapeHTML)(place.referenceDescription||place.detail||'')}</textarea></label>
        ${place.photo ? `<img src="${(0, __hordeExtractPorts____________.escapeHTML)(place.photo)}" alt="${(0, __hordeExtractPorts____________.escapeHTML)(place.label)} reference" class="vh-place-reference-preview">` : ''}
        <div class="vh-place-photo-actions"><button type="button" class="btn btn-ghost" data-place-upload>Upload photo</button>
        <input type="file" accept="image/*" hidden data-place-file>
        <button type="button" class="btn btn-ghost" data-place-generate>Generate photo</button></div><p class="form-hint">Generation uses your image provider’s credits.</p>
        <button type="button" class="btn btn-ghost" data-place-remove>Remove photo reference</button><span class="form-hint" role="status" data-place-status></span>
    </div>`).join('');
    if(!list.children.length)list.innerHTML='<div class="vh-empty-state"><h3>No place photos yet</h3><p>Add a place above, or restore a hidden reference below.</p></div>';
    list.querySelectorAll('[data-photo-location]').forEach(card => {
        const livePlace=()=>companion.lifeProfile.places.find(item=>item.id===card.dataset.photoLocation);
        let place=livePlace(), referenceOperation=0;
        for(const [selector,key] of [['[data-place-role]','referenceRole'],['[data-place-parent]','parentPlaceId'],['[data-place-aliases]','referenceAliases']])card.querySelector(selector).onchange=async e=>{const current=livePlace();if(current){current[key]=e.target.value;await (0, __hordeExtractPorts____________.saveState)();}};
        card.querySelector('[data-place-description]').oninput = e => { livePlace().referenceDescription = e.target.value.slice(0,1500); };
        card.querySelector('[data-place-description]').onchange = async () => { await (0, __hordeExtractPorts____________.saveState)(); };
        const upload = card.querySelector('[data-place-file]');
        card.querySelector('[data-place-upload]').onclick = () => upload.click();
        upload.onchange = async () => {
            if (!upload.files[0]) return;
            const operation=++referenceOperation;
            try { const photo=await (0, __hordeExtractPorts____________.normalizeUploadedImage)(upload.files[0],1280,0.84);place=livePlace();if(!place||operation!==referenceOperation)return;place.referenceDisabled=false;place.photo=photo; await (0, __hordeExtractPorts____________.saveState)(); (0, __hordeExtractPorts____________.renderCompanionPhotoLocations)(companion); }
            catch (error) { card.querySelector('[data-place-status]').textContent = error.message; }
        };
        card.querySelector('[data-place-generate]').onclick = async e => {
            place=livePlace();
            place.referenceDescription=card.querySelector('[data-place-description]').value.trim();
            if (!place.referenceDescription.trim()) { card.querySelector('[data-place-status]').textContent = 'Describe the place first.'; return; }
            const operation=++referenceOperation;place.referenceDisabled=false;e.target.disabled = true;
            try {
                card.querySelector('[data-place-status]').textContent = 'Generating place reference…';
                const image = await (0, __hordeExtractPorts____________.generateCompanionPhoto)(companion, `${place.label}: ${place.referenceDescription}`, {includeReference:false,locationReferenceOnly:true});
                const photo = await (0, __hordeExtractPorts____________.loadGeneratedImage)(new Image(),image);
                place=livePlace();if(!place||place.referenceDisabled||operation!==referenceOperation)return;
                place.photo = photo; companion.usage.photosGenerated += 1; await (0, __hordeExtractPorts____________.saveState)(); (0, __hordeExtractPorts____________.renderCompanionPhotoLocations)(companion);
            } catch (error) { card.querySelector('[data-place-status]').textContent = error.message; }
            finally { e.target.disabled = false; }
        };
        card.querySelector('[data-place-remove]').onclick = async () => { referenceOperation++;place=livePlace();if(!place)return;place.photo='';place.referenceDisabled=true;companion.photoLocations=(companion.photoLocations||[]).filter(p=>p.id!==place.id&&`${String(p.id).slice(0,65)}_reference`!==place.id);await (0, __hordeExtractPorts____________.saveState)();(0, __hordeExtractPorts____________.renderCompanionPhotoLocations)(companion); };
    });
    const add=document.getElementById('cs-photo-location-add');
    let picker=document.getElementById('cs-photo-location-picker');if(!picker){picker=document.createElement('select');picker.id='cs-photo-location-picker';picker.className='form-select';picker.setAttribute('aria-label','Saved location for reference');add.before(picker);}
    const available=companion.lifeProfile.places.filter(p=>p.referenceDisabled);
    picker.innerHTML='<option value="">Choose a saved location…</option>'+available.map(p=>`<option value="${(0, __hordeExtractPorts____________.escapeHTML)(p.id)}">${(0, __hordeExtractPorts____________.escapeHTML)(p.label)}</option>`).join('');
    add.textContent='Restore photo reference';add.disabled=!available.length;add.hidden=!available.length;
    picker.hidden=!available.length;add.title=available.length?'':'Add a recurring location in Places first. Every current location already has a reference card.';
    add.onclick=async()=>{const place=companion.lifeProfile.places.find(p=>p.id===picker.value);if(!place)return;place.referenceDisabled=false;await (0, __hordeExtractPorts____________.saveState)();(0, __hordeExtractPorts____________.renderCompanionPhotoLocations)(companion);};
}

function openCompanionStudio(id) {
    (0, __hordeExtractPorts____________.state).editingCompanionId = id;
    (0, __hordeExtractPorts____________.renderCompanionStudioForm)({ deferTabRender: true });
    (0, __hordeExtractPorts____________.activateCompanionStudioTab)('cs-identity');
    if(typeof vhStudioScope==='function')vhStudioScope((0, __hordeExtractPorts____________.getCompanion)(id));
}

function resetNewCompanionStudioState() {
    document.getElementById('companion-studio-view')?.classList.remove('is-advanced-creation');
    const nameInput = document.getElementById('cs-name');
    if (nameInput?.value === 'New Virtual Human') {
        nameInput.value = '';
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const photoPrompt = document.getElementById('cs-photo-test-prompt');
    const voiceSample = document.getElementById('cs-voice-sample-text');
    const voiceStatus = document.getElementById('cs-voice-preview-status');
    const voicePlayer = document.getElementById('cs-voice-preview-player');
    const photoResult = document.getElementById('cs-photo-test-result');
    const photoImage = document.getElementById('cs-photo-test-image');
    if (photoPrompt) photoPrompt.value = '';
    if (voiceSample) voiceSample.value = 'Hey, it’s me. This is what I sound like.';
    if (voiceStatus) voiceStatus.textContent = 'Ready.';
    if (voicePlayer) {
        voicePlayer.pause();
        voicePlayer.classList.add('hidden');
        voicePlayer.removeAttribute('src');
    }
    if (photoResult) photoResult.classList.add('hidden');
    if (photoImage) photoImage.removeAttribute('src');
    ['cs-photo-input', 'cs-reference-input'].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.value = '';
    });
}

function setupCompanionStudioTabs() {
    document.querySelectorAll('.companion-studio-tab').forEach(tab => {
        tab.onclick = () => {
            (0, __hordeExtractPorts____________.commitCompanionStudioForm)();
            (0, __hordeExtractPorts____________.activateCompanionStudioTab)(tab.dataset.tab);
        };
    });
    document.querySelectorAll('[data-companion-studio-target]').forEach(button => {
        button.onclick = () => {
            (0, __hordeExtractPorts____________.commitCompanionStudioForm)();
            (0, __hordeExtractPorts____________.activateCompanionStudioTab)(button.dataset.companionStudioTarget);
        };
    });
    const videoToggle = document.getElementById('cs-video-enabled');
    if (videoToggle) videoToggle.onclick = () => {
        const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
        if (!companion) return;
        companion.allowVideoClips = !companion.allowVideoClips;
        (0, __hordeExtractPorts____________.renderCompanionVideoStudio)(companion);
    };
    const videoProvider = document.getElementById('cs-video-provider');
    if (videoProvider) videoProvider.onchange = () => {
        const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
        if (!companion) return;
        companion.videoProvider = (0, __hordeExtractPorts____________.normalizedVideoProviderId)(videoProvider.value);
        companion.videoModel = '';
        companion.videoFallbackModel = companion.videoProvider === 'fal' ? 'alibaba/wan-3.0' : '';
        companion.videoFallbackModel2 = '';
        (0, __hordeExtractPorts____________.renderCompanionVideoStudio)(companion, true);
    };
    const videoModel = document.getElementById('cs-video-model');
    if (videoModel) videoModel.onchange = () => {
        const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
        if (!companion) return;
        companion.videoModel = videoModel.value;
        (0, __hordeExtractPorts____________.renderCompanionVideoStudio)(companion);
    };
    const videoFallbackModel = document.getElementById('cs-video-fallback-model');
    if (videoFallbackModel) videoFallbackModel.onchange = () => {
        const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
        if (!companion) return;
        companion.videoFallbackModel = videoFallbackModel.value;
        (0, __hordeExtractPorts____________.renderCompanionVideoStudio)(companion);
    };
    const videoFallbackModel2 = document.getElementById('cs-video-fallback-model-2');
    if (videoFallbackModel2) videoFallbackModel2.onchange = () => {
        const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
        if (companion) companion.videoFallbackModel2 = videoFallbackModel2.value;
    };
}

function activateCompanionStudioTab(tabName) {
    if (tabName === 'cs-builder') tabName = 'cs-identity';
    if (tabName === 'cs-overview') document.getElementById('human-guide')?.refresh?.();
    document.querySelectorAll('.companion-studio-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabName);
    });
    document.querySelectorAll('#companion-studio-view .studio-panel').forEach(panel => panel.classList.add('hidden'));
    document.getElementById(`tab-${tabName}`)?.classList.remove('hidden');
    (0, __hordeExtractPorts____________.renderActiveCompanionStudioTab)(tabName, (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId));
    const content = document.querySelector('#companion-studio-view .studio-content-wrap');
    if (content) content.scrollTop = 0;
}

function renderActiveCompanionStudioTab(tabName, companion) {
    if (!companion) return;
    if (tabName === 'cs-identity') (0, __hordeExtractPorts____________.renderCompanionEmbodimentStudio)(companion);
    if (tabName === 'cs-mind') {
        (0, __hordeExtractPorts____________.renderCompanionCognitionStudio)(companion);
        (0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);
        (0, __hordeExtractPorts____________.updateCompanionLibidoControls)(companion);
    }
    if (tabName === 'cs-life') {
        (0, __hordeExtractPorts____________.updateCompanionLifeBuilderModelStatus)(companion);
        (0, __hordeExtractPorts____________.renderCompanionPhotoLocations)(companion);
        (0, __hordeExtractPorts____________.renderCompanionWorldSystems)(companion);
        (0, __hordeExtractPorts____________.renderCompanionLifeOverview)(companion);
        if (typeof vhStudioLifeHome === 'function') vhStudioLifeHome(companion);
    }
    if (tabName === 'cs-social') (0, __hordeExtractPorts____________.renderCompanionSocialStudio)(companion);
    if (tabName === 'cs-video') (0, __hordeExtractPorts____________.renderCompanionVideoStudio)(companion, true);
    if (tabName === 'cs-models') {
        (0, __hordeExtractPorts____________.renderCompanionModelConfiguration)(companion);
        void (0, __hordeExtractPorts____________.populateCompanionTextModelPicker)(companion);
    }
    if (tabName === 'cs-voice') {
        void loadCompanionVh2PhotoSettings(companion);
        (0, __hordeExtractPorts____________.updateCompanionImageSourceUI)(companion);
        if (!['higgsfield', 'magnific', 'comfyui', 'gemini'].includes(companion.imageSource)) void (0, __hordeExtractPorts____________.populateCompanionImageModelPicker)(companion);
        else void (0, __hordeExtractPorts____________.populateCompanionMcpTools)(companion);
        void (0, __hordeExtractPorts____________.populateCompanionTTSModelPicker)(companion);
    }
}

async function renderCompanionVideoStudio(companion, refreshModels = false) {
    if (!companion) return;
    const starterLink=document.getElementById('cs-video-starter-clips');if(starterLink)starterLink.onclick=()=>{(0, __hordeExtractPorts____________.activateCompanionStudioTab)('cs-social');(0, __hordeExtractPorts____________.renderCompanionStarterClips)(companion);document.getElementById('cs-starter-clips')?.scrollIntoView({block:'start'});};
    const toggle = document.getElementById('cs-video-enabled');
    const provider = document.getElementById('cs-video-provider');
    const model = document.getElementById('cs-video-model');
    const fallbackModel = document.getElementById('cs-video-fallback-model');
    const fallbackModel2 = document.getElementById('cs-video-fallback-model-2');
    const status = document.getElementById('cs-video-model-status');
    if (!toggle || !provider || !model) return;
    toggle.setAttribute('aria-pressed', String(companion.allowVideoClips));
    toggle.classList.toggle('active', companion.allowVideoClips);
    document.getElementById('cs-video-enabled-label').textContent = companion.allowVideoClips ? 'Clips on' : 'Clips off';
    provider.value = (0, __hordeExtractPorts____________.normalizedVideoProviderId)(companion.videoProvider);
    const falFallbacksEnabled = provider.value === 'fal';
    if (fallbackModel) fallbackModel.disabled = !falFallbacksEnabled;
    if (fallbackModel2) fallbackModel2.disabled = !falFallbacksEnabled;
    document.getElementById('cs-video-resolution').value = companion.videoResolution;
    document.getElementById('cs-video-duration').value = String(companion.videoDuration);
    document.getElementById('cs-video-reference').value = companion.videoReferencePolicy;
    document.getElementById('cs-video-audio').checked = companion.videoAudio;
    document.getElementById('cs-video-style-rules').value = companion.videoStyleRules;
    status.textContent = (0, __hordeExtractPorts____________.videoProviderHasCredentials)(provider.value)
        ? `Loading ${(0, __hordeExtractPorts____________.videoProviderDisplayName)(provider.value)} reference-video models…`
        : `${(0, __hordeExtractPorts____________.videoProviderDisplayName)(provider.value)} is not connected in Settings → Connections.`;
    const requestedProvider = provider.value;
    model.disabled = true;
    const models = await (0, __hordeExtractPorts____________.fetchVideoModels)(requestedProvider, refreshModels);
    if (provider.value !== requestedProvider || (0, __hordeExtractPorts____________.state).editingCompanionId !== companion.id) return;
    model.disabled = false;
    model.innerHTML = models.map(item => `<option value="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}">${(0, __hordeExtractPorts____________.escapeHTML)(item.name || item.id)}</option>`).join('');
    if (companion.videoModel && !models.some(item => item.id === companion.videoModel)) {
        model.insertAdjacentHTML('afterbegin', `<option value="${(0, __hordeExtractPorts____________.escapeHTML)(companion.videoModel)}">${(0, __hordeExtractPorts____________.escapeHTML)(companion.videoModel)} · custom</option>`);
    }
    model.value = companion.videoModel || models[0]?.id || '';
    if (!companion.videoModel && model.value) companion.videoModel = model.value;
    const capability=requestedProvider==='hotapi'?(0, __hordeExtractPorts____________.hotapiVideoCapabilities)(model.value):{resolutions:['480p','720p','1080p'],durations:[5,8,10,15]};
    for(const [id,values,key,suffix] of [['cs-video-resolution',capability.resolutions,'videoResolution',''],['cs-video-duration',capability.durations,'videoDuration',' seconds']]){
        const field=document.getElementById(id);field.innerHTML=values.map(value=>`<option value="${value}">${value}${suffix}</option>`).join('');
        if(!values.includes(companion[key]))companion[key]=values[0];field.value=String(companion[key]);
    }
    if (fallbackModel) {
        fallbackModel.innerHTML = '<option value="">No automatic fallback</option>' + models
            .filter(item => item.id !== model.value)
            .map(item => `<option value="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}">${(0, __hordeExtractPorts____________.escapeHTML)(item.name || item.id)}</option>`).join('');
        fallbackModel.value = models.some(item => item.id === companion.videoFallbackModel)
            ? companion.videoFallbackModel : '';
        companion.videoFallbackModel = fallbackModel.value;
    }
    if (fallbackModel2) {
        fallbackModel2.innerHTML = '<option value="">None</option>' + models
            .filter(item => ![model.value, fallbackModel?.value].includes(item.id))
            .map(item => `<option value="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}">${(0, __hordeExtractPorts____________.escapeHTML)(item.name || item.id)}</option>`).join('');
        fallbackModel2.value = models.some(item => item.id === companion.videoFallbackModel2)
            ? companion.videoFallbackModel2 : '';
        companion.videoFallbackModel2 = fallbackModel2.value;
    }
    status.textContent = `${models.length} reference-capable model${models.length === 1 ? '' : 's'} · ${(0, __hordeExtractPorts____________.videoProviderDisplayName)(provider.value)}${(0, __hordeExtractPorts____________.videoProviderHasCredentials)(provider.value) ? ' connected' : ' key required before generation'}.${provider.value === 'hotapi' ? ' Uses the supported HotAPI catalog. Seedance includes native audio; quality maps to the model’s supported output.' : ''}`;
}

function updateCompanionPhotoStyleDescription(styleId) {
    const description = document.getElementById('cs-photo-style-description');
    const style = (0, __hordeExtractPorts____________.COMPANION_PHOTO_STYLES)[(0, __hordeExtractPorts____________.normalizeCompanionPhotoStyle)(styleId)];
    if (description) description.textContent = style.description;
}

function updateCompanionPhotoCaptureDescription(policyId) {
    const description = document.getElementById('cs-photo-capture-description');
    const policy = (0, __hordeExtractPorts____________.COMPANION_PHOTO_CAPTURE_POLICIES)[(0, __hordeExtractPorts____________.normalizeCompanionPhotoCapturePolicy)(policyId)];
    if (description) description.textContent = policy.description;
}

function formatCompanionScheduleMinute(minute) {
    const normalized = livingClamp(Math.round(Number(minute) || 0), 0, 1440);
    const hour = Math.floor(normalized / 60) % 24;
    const mins = normalized % 60;
    const suffix = hour >= 12 ? 'PM' : 'AM';
    return `${hour % 12 || 12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

function renderCompanionLifeOverview(companion) {
    const overview = document.getElementById('cs-life-overview');
    const status = document.getElementById('cs-life-generator-status');
    const button = document.getElementById('cs-initialize-life-btn');
    const manualButton = document.getElementById('cs-start-life-manual-btn');
    if (!overview || !status || !button) return;
    if (!companion.lifeProfile?.initializedAt) {
        overview.classList.add('hidden');
        overview.innerHTML = '';
        manualButton?.classList.remove('hidden');
        button.textContent = 'Generate a section';
        status.textContent = 'Choose one section to draft, or edit it yourself. People, places and routines can be added independently; review generated changes before applying.';
        return;
    }
    const life=companion.lifeProfile;
    button.textContent='Generate a section';
    manualButton?.classList.add('hidden');
    status.textContent='Saved starting setup. Use the destinations above to edit it; live state is shown in Life workspace.';
    overview.innerHTML='<section class="vh-current-card"><h3>Saved starting setup</h3><p>'+life.places.length+' places · '+life.socialCircle.length+' people · '+life.weeklySchedule.length+' commitments · '+life.wardrobe.length+' outfits</p><button type="button" class="btn btn-ghost" id="cs-repair-autonomy-health">Audit &amp; AI repairs</button></section>';
    overview.classList.remove('hidden');
    document.getElementById('cs-repair-autonomy-health').onclick=()=>vhOpenAuditor(companion);
}

function updateCompanionLibidoControls(companion) {
    const ageConfirmed = Number(companion?.age) >= 18;
    const enabled = ageConfirmed && companion?.libidoEnabled === true;
    const checkbox = document.getElementById('cs-libido-enabled');
    const controls = document.getElementById('cs-libido-controls');
    const status = document.getElementById('cs-libido-status');
    if (checkbox) {
        checkbox.disabled = !ageConfirmed;
        checkbox.checked = enabled;
    }
    controls?.classList.toggle('hidden', !enabled);
    if (status) status.textContent = !ageConfirmed
        ? 'Set an explicit age of 18 or older before enabling.'
        : enabled
            ? 'Private timeline state is active. Desire creates pressure, never permission; authored boundaries and consent remain authoritative.'
            : 'Disabled. Existing characters and timelines are unchanged until you opt in.';
}

function companionBodyCategoryLabel(category) {
    return {'mobility & motor':'Mobility & motor','limb & dexterity':'Limb & dexterity',vision:'Vision',hearing:'Hearing',
        'speech & communication':'Speech & communication','pain, energy & health':'Pain, energy & health',
        'neurological & episodic':'Neurological & episodic','supports & devices':'Supports & devices'}[category] || 'Other';
}

function renderCompanionEmbodimentStudio(companion) {
    if (!(0, __hordeExtractPorts____________.COMPANION_BODY) || !companion) return;
    companion.embodimentProfile=(0, __hordeExtractPorts____________.COMPANION_BODY).normalizeProfile(companion.embodimentProfile);
    const search=document.getElementById('cs-body-library-search'),category=document.getElementById('cs-body-library-category'),sort=document.getElementById('cs-body-library-sort'),host=document.getElementById('cs-body-library-results'),count=document.getElementById('cs-body-library-count'),active=document.getElementById('cs-body-active-modules'),summary=document.getElementById('cs-body-summary'),warnings=document.getElementById('cs-body-warnings');
    if(!search||!category||!sort||!host||!count||!active||!summary||!warnings)return;
    if(category.options.length===1)category.insertAdjacentHTML('beforeend',(0, __hordeExtractPorts____________.COMPANION_BODY).CATEGORIES.map(value=>`<option value="${(0, __hordeExtractPorts____________.escapeHTML)(value)}">${(0, __hordeExtractPorts____________.escapeHTML)((0, __hordeExtractPorts____________.companionBodyCategoryLabel)(value))}</option>`).join(''));
    const selected=new Set(companion.embodimentProfile.modules.map(row=>row.id)),results=(0, __hordeExtractPorts____________.COMPANION_BODY).searchModules(search.value,category.value,sort.value);
    count.textContent=`${results.length} of ${Object.keys((0, __hordeExtractPorts____________.COMPANION_BODY).MODULES).length} modules`;
    host.innerHTML=results.length?results.map(item=>{const added=selected.has(item.id),badges=[(0, __hordeExtractPorts____________.companionBodyCategoryLabel)(item.category),...(item.visible?['Usually visible']:[]),...(item.variable?['Can fluctuate']:[])];return `<article class="vh-body-library-card" data-body-library="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}" data-added="${added}"><div><strong>${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}</strong><div class="vh-mind-badges">${badges.map(label=>`<span class="vh-mind-badge">${(0, __hordeExtractPorts____________.escapeHTML)(label)}</span>`).join('')}</div></div><button class="btn btn-ghost" type="button" data-body-library-add="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}" ${added?'disabled':''}>${added?'Added':'Add'}</button><p>${(0, __hordeExtractPorts____________.escapeHTML)(item.summary)}</p></article>`;}).join(''):'<p class="form-hint">No modules match. Try the common term, a device, a body function or another category.</p>';
    active.innerHTML=companion.embodimentProfile.modules.length?companion.embodimentProfile.modules.map(row=>{const item=(0, __hordeExtractPorts____________.COMPANION_BODY).MODULES[row.id];return `<article class="vh-mind-module" data-body-module="${(0, __hordeExtractPorts____________.escapeHTML)(row.id)}"><div><strong>${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}</strong><small>${(0, __hordeExtractPorts____________.escapeHTML)(item.category)} · ${(0, __hordeExtractPorts____________.escapeHTML)(item.summary)}</small></div><label class="vh-mind-module-control" title="How often this materially affects relevant choices"><input type="range" min="0" max="100" value="${Math.round(row.impact)}" data-body-impact="${(0, __hordeExtractPorts____________.escapeHTML)(row.id)}" aria-label="${(0, __hordeExtractPorts____________.escapeHTML)(item.label)} everyday impact"><output>${Math.round(row.impact)}</output></label><button class="vh-mind-remove" type="button" data-body-remove="${(0, __hordeExtractPorts____________.escapeHTML)(row.id)}" title="Remove ${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}" aria-label="Remove ${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}">×</button></article>`;}).join(''):'<p class="form-hint">No modules selected. The freeform details below can still define a body or access pattern the library does not cover.</p>';
    const detailIds={identity:'cs-body-identity',capabilities:'cs-body-capabilities',accessNeeds:'cs-body-access',communication:'cs-body-communication',variability:'cs-body-variability',care:'cs-body-care'};
    for(const [key,id] of Object.entries(detailIds)){const input=document.getElementById(id);if(input&&document.activeElement!==input)input.value=companion.embodimentProfile.details[key]||'';}
    const issueRows=(0, __hordeExtractPorts____________.COMPANION_BODY).audit(companion.embodimentProfile,companion.lifeProfile);warnings.innerHTML=issueRows.map(value=>`<p class="vh-body-warning">${(0, __hordeExtractPorts____________.escapeHTML)(value)}</p>`).join('');
    const categories=[...new Set(companion.embodimentProfile.modules.map(row=>(0, __hordeExtractPorts____________.companionBodyCategoryLabel)((0, __hordeExtractPorts____________.COMPANION_BODY).MODULES[row.id].category)))];
    summary.innerHTML=companion.embodimentProfile.enabled?`<strong>${companion.embodimentProfile.modules.length} configured module${companion.embodimentProfile.modules.length===1?'':'s'}</strong>${categories.length?` · ${(0, __hordeExtractPorts____________.escapeHTML)(categories.join(' · '))}`:''}${issueRows.length?` · ${issueRows.length} life-setup conflict${issueRows.length===1?'':'s'} to review`:' · no obvious authored activity conflicts'}`:'No body or access modules yet. Appearance remains independent.';
}

function setupCompanionEmbodimentControls(){
    if(!(0, __hordeExtractPorts____________.COMPANION_BODY))return;
    const rerender=()=>{const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(companion)(0, __hordeExtractPorts____________.renderCompanionEmbodimentStudio)(companion);};
    document.getElementById('cs-body-library-search')?.addEventListener('input',rerender);
    document.getElementById('cs-body-library-category')?.addEventListener('change',rerender);
    document.getElementById('cs-body-library-sort')?.addEventListener('change',rerender);
    document.getElementById('cs-body-library-results')?.addEventListener('click',event=>{const button=event.target.closest('[data-body-library-add]');if(!button)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;companion.embodimentProfile=(0, __hordeExtractPorts____________.COMPANION_BODY).addModule(companion.embodimentProfile,button.dataset.bodyLibraryAdd,70);(0, __hordeExtractPorts____________.renderCompanionEmbodimentStudio)(companion);});
    document.getElementById('cs-body-active-modules')?.addEventListener('input',event=>{const id=event.target.dataset.bodyImpact;if(!id)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId),row=companion?.embodimentProfile?.modules?.find(item=>item.id===id);if(!row)return;row.impact=livingClamp(Number(event.target.value),0,100);event.target.nextElementSibling.textContent=Math.round(row.impact);(0, __hordeExtractPorts____________.renderCompanionEmbodimentStudio)(companion);});
    document.getElementById('cs-body-active-modules')?.addEventListener('click',event=>{const button=event.target.closest('[data-body-remove]');if(!button)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;companion.embodimentProfile.modules=companion.embodimentProfile.modules.filter(row=>row.id!==button.dataset.bodyRemove);companion.embodimentProfile=(0, __hordeExtractPorts____________.COMPANION_BODY).normalizeProfile(companion.embodimentProfile);(0, __hordeExtractPorts____________.renderCompanionEmbodimentStudio)(companion);});
    const detailIds={identity:'cs-body-identity',capabilities:'cs-body-capabilities',accessNeeds:'cs-body-access',communication:'cs-body-communication',variability:'cs-body-variability',care:'cs-body-care'};
    for(const [key,id] of Object.entries(detailIds))document.getElementById(id)?.addEventListener('input',event=>{const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;companion.embodimentProfile=(0, __hordeExtractPorts____________.COMPANION_BODY).normalizeProfile(companion.embodimentProfile);companion.embodimentProfile.details[key]=event.target.value;companion.embodimentProfile.enabled=companion.embodimentProfile.modules.length>0||Object.values(companion.embodimentProfile.details).some(Boolean);(0, __hordeExtractPorts____________.renderCompanionEmbodimentStudio)(companion);});
}

function renderCompanionCognitionStudio(companion){
    if(!(0, __hordeExtractPorts____________.COMPANION_COGNITION)||!companion)return;
    companion.cognitionProfile=(0, __hordeExtractPorts____________.COMPANION_COGNITION).normalizeProfile(companion.cognitionProfile);
    const profile=companion.cognitionProfile,resolved=(0, __hordeExtractPorts____________.COMPANION_COGNITION).resolvedAxes(profile),enabled=profile.enabled;
    const toggle=document.getElementById('cs-cognition-enabled'),iq=document.getElementById('cs-cognition-iq'),iqOut=document.getElementById('cs-cognition-iq-out'),grid=document.getElementById('cs-cognition-axis-grid');
    if(toggle)toggle.checked=enabled;
    if(iq&&document.activeElement!==iq)iq.value=String(profile.iq);
    if(iq){iq.disabled=!enabled;iq.setAttribute('aria-valuetext',`${profile.iq} · ${(0, __hordeExtractPorts____________.COMPANION_COGNITION).iqLabel(profile.iq)}`);}
    if(iqOut)iqOut.textContent=`${profile.iq} · ${(0, __hordeExtractPorts____________.COMPANION_COGNITION).iqLabel(profile.iq)}`;
    if(grid)grid.innerHTML=Object.entries((0, __hordeExtractPorts____________.COMPANION_COGNITION).AXES).map(([id,item])=>{const overridden=Object.hasOwn(profile.axes,id),value=resolved[id];return `<label class="vh-cognition-axis" data-cognition-axis-row="${(0, __hordeExtractPorts____________.escapeHTML)(id)}" data-overridden="${overridden}"><span><strong>${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}</strong><small>${(0, __hordeExtractPorts____________.escapeHTML)(item.hint)} · ${overridden?'manual':'derived from overall anchor'}</small></span><input type="range" min="0" max="100" value="${value}" data-cognition-axis="${(0, __hordeExtractPorts____________.escapeHTML)(id)}" aria-label="${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}" ${enabled?'':'disabled'}><output>${value}</output><button type="button" data-cognition-reset="${(0, __hordeExtractPorts____________.escapeHTML)(id)}" title="Use overall anchor" aria-label="Reset ${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}">↺</button></label>`;}).join('');
    const detailIds={expertise:'cs-cognition-expertise',gaps:'cs-cognition-gaps',learning:'cs-cognition-learning',blindSpots:'cs-cognition-blindspots',adaptiveSkills:'cs-cognition-adaptive'};
    for(const [key,id] of Object.entries(detailIds)){const input=document.getElementById(id);if(!input)continue;if(document.activeElement!==input)input.value=profile.details[key]||'';input.disabled=!enabled;}
    const summary=document.getElementById('cs-cognition-summary'),overrides=Object.keys(profile.axes).length;
    if(summary)summary.innerHTML=enabled?`<strong>${profile.iq} · ${(0, __hordeExtractPorts____________.escapeHTML)((0, __hordeExtractPorts____________.COMPANION_COGNITION).iqLabel(profile.iq))}</strong> · ${overrides} manually tuned dimension${overrides===1?'':'s'} · decision planning, task preference, response pace and dialogue reasoning are active`:'Cognitive modeling is off. Personality, education and competence still work normally.';
}

function setupCompanionCognitionControls(){
    if(!(0, __hordeExtractPorts____________.COMPANION_COGNITION))return;
    const current=()=>(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
    document.getElementById('cs-cognition-enabled')?.addEventListener('change',event=>{const companion=current();if(!companion)return;companion.cognitionProfile=(0, __hordeExtractPorts____________.COMPANION_COGNITION).normalizeProfile(companion.cognitionProfile);companion.cognitionProfile.enabled=event.target.checked;(0, __hordeExtractPorts____________.renderCompanionCognitionStudio)(companion);});
    document.getElementById('cs-cognition-iq')?.addEventListener('input',event=>{const companion=current();if(!companion)return;companion.cognitionProfile=(0, __hordeExtractPorts____________.COMPANION_COGNITION).normalizeProfile(companion.cognitionProfile);companion.cognitionProfile.iq=livingClamp(Math.round(Number(event.target.value)),55,160);companion.cognitionProfile.enabled=true;const output=document.getElementById('cs-cognition-iq-out');if(output)output.textContent=`${companion.cognitionProfile.iq} · ${(0, __hordeExtractPorts____________.COMPANION_COGNITION).iqLabel(companion.cognitionProfile.iq)}`;event.target.setAttribute('aria-valuetext',output?.textContent||String(companion.cognitionProfile.iq));});
    document.getElementById('cs-cognition-iq')?.addEventListener('change',()=>{const companion=current();if(companion)(0, __hordeExtractPorts____________.renderCompanionCognitionStudio)(companion);});
    document.getElementById('cs-cognition-axis-grid')?.addEventListener('input',event=>{const axis=event.target.dataset.cognitionAxis,companion=current();if(!axis||!companion)return;companion.cognitionProfile=(0, __hordeExtractPorts____________.COMPANION_COGNITION).normalizeProfile(companion.cognitionProfile);companion.cognitionProfile.axes[axis]=livingClamp(Math.round(Number(event.target.value)),0,100);companion.cognitionProfile.enabled=true;event.target.nextElementSibling.textContent=companion.cognitionProfile.axes[axis];const row=event.target.closest('[data-cognition-axis-row]');if(row){row.dataset.overridden='true';const small=row.querySelector('small');if(small)small.textContent=`${(0, __hordeExtractPorts____________.COMPANION_COGNITION).AXES[axis].hint} · manual`;}});
    document.getElementById('cs-cognition-axis-grid')?.addEventListener('click',event=>{const button=event.target.closest('[data-cognition-reset]'),companion=current();if(!button||!companion)return;delete companion.cognitionProfile.axes[button.dataset.cognitionReset];(0, __hordeExtractPorts____________.renderCompanionCognitionStudio)(companion);});
    const detailIds={expertise:'cs-cognition-expertise',gaps:'cs-cognition-gaps',learning:'cs-cognition-learning',blindSpots:'cs-cognition-blindspots',adaptiveSkills:'cs-cognition-adaptive'};
    for(const [key,id] of Object.entries(detailIds))document.getElementById(id)?.addEventListener('input',event=>{const companion=current();if(!companion)return;companion.cognitionProfile=(0, __hordeExtractPorts____________.COMPANION_COGNITION).normalizeProfile(companion.cognitionProfile);companion.cognitionProfile.details[key]=event.target.value;companion.cognitionProfile.enabled=true;});
}

function companionMindCategoryLabel(category) {
    return {'fictional archetype':'Fictional archetypes','behavior pattern':'Behavior patterns',
        'clinical lived experience':'Clinical lived experience','substance-use pattern':'Substance-use patterns',
        'quirk & habit':'Quirks & habits','social & lifestyle':'Social & lifestyle',
        'adult interest':'Adult interests','adult behavior pattern':'Adult behavior patterns'}[category] || 'Other';
}

function renderCompanionMindStudio(companion) {
    if (!(0, __hordeExtractPorts____________.COMPANION_MIND) || !companion) return;
    companion.mindProfile = (0, __hordeExtractPorts____________.COMPANION_MIND).normalizeProfile(companion.mindProfile);
    companion.mindRuntime = (0, __hordeExtractPorts____________.COMPANION_MIND).normalizeRuntime(companion.mindRuntime);
    const search = document.getElementById('cs-mind-library-search');
    const categoryPicker = document.getElementById('cs-mind-library-category');
    const sortPicker = document.getElementById('cs-mind-library-sort');
    const libraryHost = document.getElementById('cs-mind-library-results');
    const libraryCount = document.getElementById('cs-mind-library-count');
    const effectPicker = document.getElementById('cs-mind-trigger-effect');
    const activeHost = document.getElementById('cs-mind-active-presets');
    const axisHost = document.getElementById('cs-mind-axis-grid');
    const triggerHost = document.getElementById('cs-mind-trigger-list');
    const summary = document.getElementById('cs-mind-summary');
    if (!search || !categoryPicker || !sortPicker || !libraryHost || !libraryCount || !effectPicker || !activeHost || !axisHost || !triggerHost || !summary) return;
    if (categoryPicker.options.length === 1) categoryPicker.insertAdjacentHTML('beforeend', (0, __hordeExtractPorts____________.COMPANION_MIND).CATEGORIES
        .map(category => `<option value="${(0, __hordeExtractPorts____________.escapeHTML)(category)}">${(0, __hordeExtractPorts____________.escapeHTML)((0, __hordeExtractPorts____________.companionMindCategoryLabel)(category))}</option>`).join(''));
    const results=(0, __hordeExtractPorts____________.COMPANION_MIND).searchPresets(search.value,categoryPicker.value,sortPicker.value);
    const selectedIds=new Set(companion.mindProfile.presetMix.map(item=>item.id));
    libraryCount.textContent=`${results.length} of ${Object.keys((0, __hordeExtractPorts____________.COMPANION_MIND).PRESETS).length} modules`;
    libraryHost.innerHTML=results.length?results.map(item=>{
        const added=selectedIds.has(item.id),badges=[(0, __hordeExtractPorts____________.companionMindCategoryLabel)(item.category),...(item.clinical?['Clinical']:[]),...(item.adultOnly?['18+']:[]),...(item.hazardous?['High consequence']:[]),...(item.consentRisk?['Boundary risk']:[])];
        return `<article class="vh-mind-library-card" data-mind-library="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}" data-added="${added}"><div><strong>${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}</strong><div class="vh-mind-badges">${badges.map(label=>`<span class="vh-mind-badge${label==='18+'?' adult':label==='High consequence'||label==='Boundary risk'?' hazard':''}">${(0, __hordeExtractPorts____________.escapeHTML)(label)}</span>`).join('')}</div></div><button class="btn btn-ghost" type="button" data-mind-library-add="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}" ${added?'disabled':''}>${added?'Added':'Add'}</button><p>${(0, __hordeExtractPorts____________.escapeHTML)(item.summary)}</p></article>`;
    }).join(''):'<p class="form-hint">No modules match. Try a broader word or choose another category; exact custom triggers remain available below.</p>';
    effectPicker.innerHTML = Object.entries((0, __hordeExtractPorts____________.COMPANION_MIND).EFFECTS)
        .map(([id,label]) => `<option value="${(0, __hordeExtractPorts____________.escapeHTML)(id)}">${(0, __hordeExtractPorts____________.escapeHTML)(label)}</option>`).join('');
    activeHost.innerHTML = companion.mindProfile.presetMix.length ? companion.mindProfile.presetMix.map(item => {
        const preset=(0, __hordeExtractPorts____________.COMPANION_MIND).PRESETS[item.id];
        return `<article class="vh-mind-module" data-mind-module="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}"><div><strong>${(0, __hordeExtractPorts____________.escapeHTML)(preset.label)}</strong><small>${(0, __hordeExtractPorts____________.escapeHTML)(preset.category)} · ${(0, __hordeExtractPorts____________.escapeHTML)(preset.summary)}</small></div><label class="vh-mind-module-control"><input type="range" min="0" max="100" value="${Math.round(item.intensity)}" data-mind-intensity="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}" aria-label="${(0, __hordeExtractPorts____________.escapeHTML)(preset.label)} intensity"><output>${Math.round(item.intensity)}</output></label><button class="vh-mind-remove" type="button" data-mind-remove="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}" title="Remove ${(0, __hordeExtractPorts____________.escapeHTML)(preset.label)}" aria-label="Remove ${(0, __hordeExtractPorts____________.escapeHTML)(preset.label)}">×</button></article>`;
    }).join('') : '<p class="form-hint">No modules mixed in. Add one above or author exact triggers below.</p>';
    const resolved=(0, __hordeExtractPorts____________.COMPANION_MIND).resolvedAxes(companion.mindProfile);
    axisHost.innerHTML=Object.entries((0, __hordeExtractPorts____________.COMPANION_MIND).AXES).map(([id,label])=>{
        const overridden=Object.hasOwn(companion.mindProfile.axes,id),value=overridden?companion.mindProfile.axes[id]:resolved[id];
        return `<label class="vh-mind-axis" data-mind-axis-row="${(0, __hordeExtractPorts____________.escapeHTML)(id)}" data-overridden="${overridden}"><span>${(0, __hordeExtractPorts____________.escapeHTML)(label)}${overridden?' · manual':''}</span><input type="range" min="0" max="100" value="${Math.round(value)}" data-mind-axis="${(0, __hordeExtractPorts____________.escapeHTML)(id)}"><output>${Math.round(value)}</output><button type="button" data-mind-axis-reset="${(0, __hordeExtractPorts____________.escapeHTML)(id)}" title="Return this dimension to the module mix" aria-label="Reset ${(0, __hordeExtractPorts____________.escapeHTML)(label)}">↺</button></label>`;
    }).join('');
    triggerHost.innerHTML=companion.mindProfile.triggers.length?companion.mindProfile.triggers.map(item=>`<article class="vh-mind-trigger-card"><div><strong>${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}${item.adultOnly?' · 18+':''}</strong><small>${(0, __hordeExtractPorts____________.escapeHTML)(item.cues.join(', '))} → ${(0, __hordeExtractPorts____________.escapeHTML)((0, __hordeExtractPorts____________.COMPANION_MIND).EFFECTS[item.effect])} ${Math.round(item.intensity)}/100 · ${Math.round(item.cooldownMinutes)}m cooldown</small></div><button class="vh-mind-remove" type="button" data-mind-trigger-remove="${(0, __hordeExtractPorts____________.escapeHTML)(item.id)}" title="Remove trigger" aria-label="Remove ${(0, __hordeExtractPorts____________.escapeHTML)(item.label)}">×</button></article>`).join(''):'';
    const clinical=companion.mindProfile.presetMix.filter(item=>(0, __hordeExtractPorts____________.COMPANION_MIND).PRESETS[item.id].clinical).length;
    const adult=companion.mindProfile.presetMix.filter(item=>(0, __hordeExtractPorts____________.COMPANION_MIND).PRESETS[item.id].adultOnly).length+companion.mindProfile.triggers.filter(item=>item.adultOnly).length;
    const enabledCount=companion.mindProfile.presetMix.length+companion.mindProfile.triggers.length;
    const topAxes=Object.entries(resolved).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([id,value])=>`${(0, __hordeExtractPorts____________.COMPANION_MIND).AXES[id]} ${value}`).join(' · ');
    summary.innerHTML=enabledCount?`<strong>${enabledCount} configured module${enabledCount===1?'':'s'}</strong> · ${(0, __hordeExtractPorts____________.escapeHTML)(topAxes)}${clinical?` · ${clinical} clinical-lived-experience module${clinical===1?'':'s'}`:''}${adult?` · ${adult} adult cue${adult===1?'':'s'}${companionSexualSystemActive(companion)?' active':' waiting for Adult desire'} `:''}`:'No mind modules yet. Existing emotional and personality controls continue to work normally.';
    const adultCheck=document.getElementById('cs-mind-trigger-adult');
    if(adultCheck){adultCheck.disabled=Number(companion.age)<18;adultCheck.title=adultCheck.disabled?'Set an explicit age of 18 or older first.':'';}
}

function setupCompanionMindControls() {
    if (!(0, __hordeExtractPorts____________.COMPANION_MIND)) return;
    const rerenderLibrary=()=>{const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(companion)(0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);};
    document.getElementById('cs-mind-library-search')?.addEventListener('input',rerenderLibrary);
    document.getElementById('cs-mind-library-category')?.addEventListener('change',rerenderLibrary);
    document.getElementById('cs-mind-library-sort')?.addEventListener('change',rerenderLibrary);
    document.getElementById('cs-mind-library-results')?.addEventListener('click', event => {
        const button=event.target.closest('[data-mind-library-add]');if(!button)return;
        const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId),id=button.dataset.mindLibraryAdd;if(!companion||!id)return;
        const preset=(0, __hordeExtractPorts____________.COMPANION_MIND).PRESETS[id];
        if(preset?.adultOnly&&Number(companion.age)<18){(0, __hordeExtractPorts____________.showToast)('Set an explicit age of 18 or older before adding an adult desire cue.','error');return;}
        companion.mindProfile=(0, __hordeExtractPorts____________.COMPANION_MIND).addPreset(companion.mindProfile,id,70);(0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);
    });
    document.getElementById('cs-mind-active-presets')?.addEventListener('input', event => {
        const id=event.target.dataset.mindIntensity;if(!id)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;
        const item=companion.mindProfile.presetMix.find(entry=>entry.id===id);if(item)item.intensity=livingClamp(Number(event.target.value),0,100);
        event.target.nextElementSibling.textContent=Math.round(Number(event.target.value));(0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);
    });
    document.getElementById('cs-mind-active-presets')?.addEventListener('click', event => {
        const button=event.target.closest('[data-mind-remove]');if(!button)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;
        companion.mindProfile.presetMix=companion.mindProfile.presetMix.filter(item=>item.id!==button.dataset.mindRemove);(0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);
    });
    document.getElementById('cs-mind-axis-grid')?.addEventListener('input', event => {
        const axis=event.target.dataset.mindAxis;if(!axis)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;
        companion.mindProfile.axes[axis]=livingClamp(Number(event.target.value),0,100);companion.mindProfile.enabled=true;
        const row=event.target.closest('.vh-mind-axis');row.dataset.overridden='true';row.querySelector('span').textContent=`${(0, __hordeExtractPorts____________.COMPANION_MIND).AXES[axis]} · manual`;row.querySelector('output').textContent=Math.round(Number(event.target.value));
    });
    document.getElementById('cs-mind-axis-grid')?.addEventListener('click', event => {
        const button=event.target.closest('[data-mind-axis-reset]');if(!button)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;
        delete companion.mindProfile.axes[button.dataset.mindAxisReset];(0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);
    });
    const intensity=document.getElementById('cs-mind-trigger-intensity');
    intensity?.addEventListener('input',()=>{document.getElementById('cs-mind-trigger-intensity-out').textContent=intensity.value;});
    document.getElementById('cs-mind-trigger-add')?.addEventListener('click',()=>{
        const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;
        const label=document.getElementById('cs-mind-trigger-label').value.trim(),cues=document.getElementById('cs-mind-trigger-cues').value.split(',').map(item=>item.trim()).filter(Boolean);
        const adultOnly=document.getElementById('cs-mind-trigger-adult').checked;
        if(!label||!cues.length){(0, __hordeExtractPorts____________.showToast)('Give the trigger a name and at least one concrete cue.','error');return;}
        if(adultOnly&&Number(companion.age)<18){(0, __hordeExtractPorts____________.showToast)('Adult desire cues require an explicit age of 18 or older.','error');return;}
        const entry=(0, __hordeExtractPorts____________.COMPANION_MIND).normalizeTrigger({id:`custom_${Date.now()}_${(0, __hordeExtractPorts____________.COMPANION_MIND).slug(label)}`,label,cues,effect:document.getElementById('cs-mind-trigger-effect').value,
            intensity:Number(intensity.value),cooldownMinutes:Number(document.getElementById('cs-mind-trigger-cooldown').value),adultOnly,
            expression:document.getElementById('cs-mind-trigger-expression').value,aftermath:document.getElementById('cs-mind-trigger-aftermath').value},companion.mindProfile.triggers.length);
        companion.mindProfile.triggers.push(entry);companion.mindProfile.enabled=true;
        for(const id of ['cs-mind-trigger-label','cs-mind-trigger-cues','cs-mind-trigger-expression','cs-mind-trigger-aftermath'])document.getElementById(id).value='';
        document.getElementById('cs-mind-trigger-adult').checked=false;(0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);
    });
    document.getElementById('cs-mind-trigger-list')?.addEventListener('click',event=>{
        const button=event.target.closest('[data-mind-trigger-remove]');if(!button)return;const companion=(0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);if(!companion)return;
        companion.mindProfile.triggers=companion.mindProfile.triggers.filter(item=>item.id!==button.dataset.mindTriggerRemove);(0, __hordeExtractPorts____________.renderCompanionMindStudio)(companion);
    });
}

function commitCompanionStudioForm() {
    const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
    if (!companion) return null;
    const textFields = {
        'cs-name': 'name',
        'cs-pronouns': 'pronouns',
        'cs-appearance': 'appearance',
        'cs-personality': 'personality',
        'cs-behavior-examples': 'behaviorExamples',
        'cs-backstory': 'backstory',
        'cs-occupation': 'occupation',
        'cs-social-world': 'socialWorld',
        'cs-location-label': 'locationLabel',
        'cs-timezone': 'timezone',
        'cs-texting-style': 'textingStyle',
        'cs-conversation-style': 'conversationStyle',
        'cs-chat-examples': 'chatExamples',
        'cs-chat-avoid': 'chatAvoid',
        'cs-chat-length': 'chatLength',
        'cs-values': 'values',
        'cs-contradictions': 'contradictions',
        'cs-vulnerabilities': 'vulnerabilities',
        'cs-relationship-style': 'relationshipStyle',
        'cs-habits': 'habits',
        'cs-routine': 'routine',
        'cs-life-builder-model': 'lifeBuilderModel',
        'cs-observer-model': 'observerModel',
        'cs-private-life': 'privateLife',
        'cs-relationship-context': 'relationshipContext',
        'cs-connection-role': 'connectionRole',
        'cs-player-knowledge': 'playerKnowledge',
        'cs-initial-motive': 'initialMotive',
        'cs-starting-scenario': 'startingScenario',
        'cs-opening-message': 'openingMessage',
        'cs-intimacy-boundaries': 'intimacyBoundaries'
    };
    Object.entries(textFields).forEach(([id, field]) => {
        const input = document.getElementById(id);
        if (input) companion[field] = input.value;
    });
    const age = document.getElementById('cs-age');
    if (age) companion.age = age.value ? livingClamp(parseInt(age.value) || 18, 18, 120) : null;
    const customLocationMode = document.getElementById('cs-custom-location-mode');
    if (customLocationMode) companion.locationMode = customLocationMode.checked ? 'custom' : 'real';
    const timezoneOffset = document.getElementById('cs-timezone-offset');
    if (timezoneOffset) {
        companion.timezoneOffsetMinutes = livingClamp(parseInt(timezoneOffset.value) || 0, -720, 840);
    }
    const lifeWeather = document.getElementById('cs-life-weather');
    if (lifeWeather) companion.lifeWeatherEnabled = lifeWeather.checked;
    const socialFeedEnabled = document.getElementById('cs-social-feed-enabled');
    if (socialFeedEnabled) companion.socialFeedEnabled = socialFeedEnabled.getAttribute('aria-pressed') === 'true';
    const socialFeedImages = document.getElementById('cs-social-feed-images');
    if (socialFeedImages) companion.socialFeedImages = socialFeedImages.checked;
    const socialFrequency = document.getElementById('cs-social-frequency');
    if (socialFrequency) companion.socialPostFrequency = socialFrequency.value;
    const socialPlatform = document.getElementById('cs-social-platform');
    if (socialPlatform) companion.socialPlatform = socialPlatform.value;
    const socialAudience = document.getElementById('cs-social-audience');
    if (socialAudience) companion.socialAudience = socialAudience.value;
    const socialPlayerRole = document.getElementById('cs-social-player-role');
    if (socialPlayerRole) companion.socialPlayerRole = socialPlayerRole.value;
    const socialPhotoRatio = document.getElementById('cs-social-photo-ratio');
    if (socialPhotoRatio) companion.socialPhotoRatio = livingClamp(Number(socialPhotoRatio.value), 0, 100);
    const socialThirst = document.getElementById('cs-social-thirst');
    if (socialThirst) companion.socialThirstTrapLevel = livingClamp(Number(socialThirst.value), 0, 100);
    const socialWritingStyle = document.getElementById('cs-social-writing-style');
    if (socialWritingStyle) companion.socialWritingStyle = socialWritingStyle.value;
    const socialPostingRules = document.getElementById('cs-social-posting-rules');
    if (socialPostingRules) companion.socialPostingRules = socialPostingRules.value;
    const socialMonetization = document.getElementById('cs-social-monetization');
    if (socialMonetization) companion.socialMonetization = socialMonetization.value;
    const socialCurrency = document.getElementById('cs-social-currency');
    if (socialCurrency) companion.socialCurrency = socialCurrency.value.trim().slice(0, 24) || 'credits';
    const socialSubscriptionPrice = document.getElementById('cs-social-subscription-price');
    if (socialSubscriptionPrice) companion.socialSubscriptionPrice = livingClamp(Number(socialSubscriptionPrice.value) || 0, 0, 1000000);
    const socialAdultLevel = document.getElementById('cs-social-adult-level');
    if (socialAdultLevel) companion.socialAdultLevel = socialAdultLevel.value;
    const socialAccessRules = document.getElementById('cs-social-access-rules');
    if (socialAccessRules) companion.socialAccessRules = socialAccessRules.value;
    const socialTypes = [...document.querySelectorAll('[data-social-content-type]:checked')].map(input => input.value);
    if (document.querySelector('[data-social-content-type]')) companion.socialContentTypes = socialTypes.length ? socialTypes : ['everyday'];
    const videoEnabled = document.getElementById('cs-video-enabled');
    if (videoEnabled) companion.allowVideoClips = videoEnabled.getAttribute('aria-pressed') === 'true';
    const videoProvider = document.getElementById('cs-video-provider');
    if (videoProvider) companion.videoProvider = (0, __hordeExtractPorts____________.normalizedVideoProviderId)(videoProvider.value);
    const videoModel = document.getElementById('cs-video-model');
    if (videoModel) companion.videoModel = videoModel.value.trim().slice(0, 300);
    const videoFallbackModel = document.getElementById('cs-video-fallback-model');
    if (videoFallbackModel) companion.videoFallbackModel = videoFallbackModel.value.trim().slice(0, 300);
    const videoFallbackModel2 = document.getElementById('cs-video-fallback-model-2');
    if (videoFallbackModel2) companion.videoFallbackModel2 = videoFallbackModel2.value.trim().slice(0, 300);
    const videoResolution = document.getElementById('cs-video-resolution');
    if (videoResolution) companion.videoResolution = videoResolution.value;
    const videoDuration = document.getElementById('cs-video-duration');
    if (videoDuration) companion.videoDuration = livingClamp(Number(videoDuration.value) || 5, 2, 30);
    const videoReference = document.getElementById('cs-video-reference');
    if (videoReference) companion.videoReferencePolicy = videoReference.value;
    const videoAudio = document.getElementById('cs-video-audio');
    if (videoAudio) companion.videoAudio = videoAudio.checked;
    const videoRules = document.getElementById('cs-video-style-rules');
    if (videoRules) companion.videoStyleRules = videoRules.value;
    const modelImageInput = document.getElementById('cs-model-input-image');
    const modelAudioInput = document.getElementById('cs-model-input-audio');
    if ((modelImageInput && !modelImageInput.disabled) || (modelAudioInput && !modelAudioInput.disabled)) {
        companion.inputModalities = ['text'];
        if (modelImageInput?.checked) companion.inputModalities.push('image');
        if (modelAudioInput?.checked) companion.inputModalities.push('audio');
    }
    const separatedCognition = document.getElementById('cs-separated-cognition');
    if (separatedCognition) companion.separatedCognition = separatedCognition.checked;
    const regulationProfile = document.getElementById('cs-regulation-profile');
    if (regulationProfile) companion.regulationProfile = (0, __hordeExtractPorts____________.COMPANION_REGULATION_PROFILES).includes(regulationProfile.value)
        ? regulationProfile.value : 'typical';
    const conflictRecovery = document.getElementById('cs-conflict-recovery');
    if (conflictRecovery) companion.conflictRecovery = (0, __hordeExtractPorts____________.COMPANION_CONFLICT_RECOVERY).includes(conflictRecovery.value)
        ? conflictRecovery.value : 'normal';
    const alcoholPattern = document.getElementById('cs-alcohol-pattern');
    if (alcoholPattern) companion.alcoholPattern = (0, __hordeExtractPorts____________.COMPANION_ALCOHOL_PATTERNS).includes(alcoholPattern.value)
        ? alcoholPattern.value : 'rare';
    const emotionExpression = document.getElementById('cs-emotion-expression');
    if (emotionExpression) companion.emotionExpression = (0, __hordeExtractPorts____________.COMPANION_EMOTION_EXPRESSION).includes(emotionExpression.value)
        ? emotionExpression.value : 'guarded';
    const ruminationStyle = document.getElementById('cs-rumination-style');
    if (ruminationStyle) companion.ruminationStyle = (0, __hordeExtractPorts____________.COMPANION_RUMINATION_STYLES).includes(ruminationStyle.value)
        ? ruminationStyle.value : 'normal';
    const reactionTiming = document.getElementById('cs-reaction-timing');
    if (reactionTiming) companion.reactionTiming = (0, __hordeExtractPorts____________.COMPANION_REACTION_TIMING).includes(reactionTiming.value)
        ? reactionTiming.value : 'mixed';
    const emotionalGranularity = document.getElementById('cs-emotional-granularity');
    if (emotionalGranularity) companion.emotionalGranularity = (0, __hordeExtractPorts____________.COMPANION_EMOTIONAL_GRANULARITY).includes(emotionalGranularity.value)
        ? emotionalGranularity.value : 'nuanced';
    const libidoEnabled = document.getElementById('cs-libido-enabled');
    if (libidoEnabled) companion.libidoEnabled = libidoEnabled.checked && Number(companion.age) >= 18;
    const libidoBaseline = document.getElementById('cs-libido-baseline');
    if (libidoBaseline) companion.libidoBaseline = (0, __hordeExtractPorts____________.COMPANION_LIBIDO_BASELINES).includes(libidoBaseline.value)
        ? libidoBaseline.value : 'moderate';
    const desirePattern = document.getElementById('cs-desire-pattern');
    if (desirePattern) companion.desirePattern = (0, __hordeExtractPorts____________.COMPANION_DESIRE_PATTERNS).includes(desirePattern.value)
        ? desirePattern.value : 'mixed';
    const sexualConfidence = document.getElementById('cs-sexual-confidence');
    if (sexualConfidence) companion.sexualConfidence = (0, __hordeExtractPorts____________.COMPANION_SEXUAL_CONFIDENCE).includes(sexualConfidence.value)
        ? sexualConfidence.value : 'natural';
    const sexualRisk = document.getElementById('cs-sexual-risk');
    if (sexualRisk) companion.sexualRiskAppetite = (0, __hordeExtractPorts____________.COMPANION_SEXUAL_RISK).includes(sexualRisk.value)
        ? sexualRisk.value : 'moderate';
    const sexualInitiative = document.getElementById('cs-sexual-initiative');
    if (sexualInitiative) companion.sexualInitiative = sexualInitiative.checked && companion.libidoEnabled;
    const startingRelationship = document.getElementById('cs-relationship-start');
    if (startingRelationship) {
        companion.startingRelationship = livingClamp(parseInt(startingRelationship.value) || 0, -100, 100);
        if (!(0, __hordeExtractPorts____________.getCompanionThread)(companion.id).length) {
            companion.mood.relationship = companion.startingRelationship;
        }
    }
    const priorContact = document.getElementById('cs-prior-contact');
    if (priorContact) companion.priorContact = priorContact.value === 'spoken_before' ? 'spoken_before' : 'never_spoken';
    const connectionType = document.getElementById('cs-connection-type');
    if (connectionType) companion.connectionType = connectionType.value;
    const connectionAuthenticity = document.getElementById('cs-connection-authenticity');
    if (connectionAuthenticity) companion.connectionAuthenticity = connectionAuthenticity.value;
    const knownBeforeDays = document.getElementById('cs-known-before-days');
    if (knownBeforeDays) companion.knownBeforeDays = livingClamp(parseInt(knownBeforeDays.value) || 0, 0, 36500);
    const openingMode = document.getElementById('cs-opening-mode');
    if (openingMode) companion.openingMode = openingMode.value === 'vh_first' ? 'vh_first' : 'player_first';
    if (companion.lifeProfile?.world?.frame) {
        companion.lifeProfile.world.frame.openerMode = companion.openingMode;
        companion.lifeProfile.world.frame.openingMessage = companion.openingMessage;
    }
    return companion;
}

function renderCompanionStudioForm(options = {}) {
    const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
    if (!companion) return;
    const studioHumanLabel = document.getElementById('cs-studio-human-label');
    if (studioHumanLabel) {
        const isUntitled = !companion.name || companion.name === 'New Virtual Human';
        studioHumanLabel.textContent = isUntitled ? 'New human' : companion.name;
    }

    document.getElementById('cs-name').value = companion.name;
    document.getElementById('cs-age').value = companion.age || '';
    document.getElementById('cs-pronouns').value = companion.pronouns;
    document.getElementById('cs-appearance').value = companion.appearance;
    document.getElementById('cs-personality').value = companion.personality;
    document.getElementById('cs-behavior-examples').value = companion.behaviorExamples || '';
    document.getElementById('cs-backstory').value = companion.backstory;
    document.getElementById('cs-occupation').value = companion.occupation;
    document.getElementById('cs-social-world').value = companion.socialWorld;
    document.getElementById('cs-location-label').value = companion.locationLabel;
    document.getElementById('cs-timezone').value = companion.timezone;
    const customLocationMode = document.getElementById('cs-custom-location-mode');
    if (customLocationMode) customLocationMode.checked = companion.locationMode === 'custom';
    const timezoneOffset = document.getElementById('cs-timezone-offset');
    if (timezoneOffset) timezoneOffset.value = String(companion.timezoneOffsetMinutes || 0);
    customLocationMode?.onchange?.();
    (0, __hordeExtractPorts____________.updateCompanionTimezoneFieldStatus)();
    document.getElementById('cs-texting-style').value = companion.textingStyle;
    document.getElementById('cs-conversation-style').value = companion.conversationStyle || '';
    document.getElementById('cs-chat-examples').value = companion.chatExamples || '';
    document.getElementById('cs-chat-avoid').value = companion.chatAvoid || '';
    document.getElementById('cs-chat-length').value = companion.chatLength || 'adaptive';
    document.getElementById('cs-values').value = companion.values;
    document.getElementById('cs-contradictions').value = companion.contradictions;
    document.getElementById('cs-vulnerabilities').value = companion.vulnerabilities;
    document.getElementById('cs-relationship-style').value = companion.relationshipStyle;
    document.getElementById('cs-habits').value = companion.habits;
    document.getElementById('cs-routine').value = companion.routine;
    document.getElementById('cs-life-builder-model').value = companion.lifeBuilderModel || '';
    const observerModel = document.getElementById('cs-observer-model');
    if (observerModel) observerModel.value = companion.observerModel || '';
    const separatedCognition = document.getElementById('cs-separated-cognition');
    if (separatedCognition) separatedCognition.checked = companion.separatedCognition !== false;
    document.getElementById('cs-observer-model-row')?.classList.toggle('hidden', companion.separatedCognition === false);
    (0, __hordeExtractPorts____________.updateCompanionLifeBuilderModelStatus)(companion);
    document.getElementById('cs-life-weather').checked = companion.lifeWeatherEnabled;
    const socialFeedEnabledButton = document.getElementById('cs-social-feed-enabled');
    socialFeedEnabledButton.setAttribute('aria-pressed', String(companion.socialFeedEnabled));
    socialFeedEnabledButton.classList.toggle('active', companion.socialFeedEnabled);
    document.getElementById('cs-social-feed-enabled-label').textContent = companion.socialFeedEnabled ? 'Feed active' : 'Feed paused';
    document.getElementById('cs-social-feed-images').checked = companion.socialFeedImages;
    document.getElementById('cs-social-feed-images').disabled = !companion.socialFeedEnabled || !companion.allowPhotos;
    document.getElementById('cs-social-frequency').value = companion.socialPostFrequency;
    document.getElementById('cs-social-platform').value = companion.socialPlatform;
    document.getElementById('cs-social-audience').value = companion.socialAudience;
    document.getElementById('cs-social-player-role').value = companion.socialPlayerRole;
    document.getElementById('cs-social-photo-ratio').value = companion.socialPhotoRatio;
    document.getElementById('cs-social-thirst').value = companion.socialThirstTrapLevel;
    document.getElementById('cs-social-photo-ratio-label').textContent = `${companion.socialPhotoRatio}%`;
    document.getElementById('cs-social-thirst-label').textContent = `${companion.socialThirstTrapLevel}%`;
    document.getElementById('cs-social-writing-style').value = companion.socialWritingStyle;
    document.getElementById('cs-social-posting-rules').value = companion.socialPostingRules;
    document.getElementById('cs-social-monetization').value = companion.socialMonetization;
    document.getElementById('cs-social-currency').value = companion.socialCurrency;
    document.getElementById('cs-social-subscription-price').value = companion.socialSubscriptionPrice;
    document.getElementById('cs-social-adult-level').value = companion.socialAdultLevel;
    document.getElementById('cs-social-access-rules').value = companion.socialAccessRules;
    document.querySelectorAll('[data-social-content-type]').forEach(input => {
        input.checked = companion.socialContentTypes.includes(input.value);
    });
    document.getElementById('cs-private-life').value = companion.privateLife;
    document.getElementById('cs-intimacy-boundaries').value = companion.intimacyBoundaries;
    document.getElementById('cs-relationship-context').value = companion.relationshipContext;
    document.getElementById('cs-connection-type').value = companion.connectionType;
    document.getElementById('cs-connection-authenticity').value = companion.connectionAuthenticity;
    document.getElementById('cs-connection-role').value = companion.connectionRole;
    document.getElementById('cs-player-knowledge').value = companion.playerKnowledge;
    document.getElementById('cs-initial-motive').value = companion.initialMotive;
    document.getElementById('cs-starting-scenario').value = companion.startingScenario;
    document.getElementById('cs-opening-mode').value = companion.openingMode || 'player_first';
    document.getElementById('cs-opening-message').value = companion.openingMessage || '';
    document.getElementById('cs-opening-message-wrap').classList.toggle('hidden', companion.openingMode !== 'vh_first');
    document.getElementById('cs-prior-contact').value = companion.priorContact;
    document.getElementById('cs-known-before-days').value = companion.knownBeforeDays;
    document.getElementById('cs-relationship-start').value = companion.startingRelationship;
    document.getElementById('cs-relationship-start-label').textContent =
        `${companion.startingRelationship > 0 ? '+' : ''}${companion.startingRelationship}`;
    document.getElementById('cs-relationship-current').textContent =
        `Current relationship: ${(0, __hordeExtractPorts____________.companionRelationshipDescription)(companion.mood.relationship)} (${companion.mood.relationship > 0 ? '+' : ''}${companion.mood.relationship}).`;
    document.getElementById('cs-sleep-archetype').value = companion.sleepArchetype;
    document.getElementById('cs-regulation-profile').value = companion.regulationProfile;
    document.getElementById('cs-conflict-recovery').value = companion.conflictRecovery;
    document.getElementById('cs-alcohol-pattern').value = companion.alcoholPattern;
    document.getElementById('cs-emotion-expression').value = companion.emotionExpression;
    document.getElementById('cs-rumination-style').value = companion.ruminationStyle;
    document.getElementById('cs-reaction-timing').value = companion.reactionTiming;
    document.getElementById('cs-emotional-granularity').value = companion.emotionalGranularity;
    document.getElementById('cs-libido-enabled').checked = companionSexualSystemActive(companion);
    document.getElementById('cs-libido-baseline').value = companion.libidoBaseline;
    document.getElementById('cs-desire-pattern').value = companion.desirePattern;
    document.getElementById('cs-sexual-confidence').value = companion.sexualConfidence;
    document.getElementById('cs-sexual-risk').value = companion.sexualRiskAppetite;
    document.getElementById('cs-sexual-initiative').checked = companion.sexualInitiative;
    (0, __hordeExtractPorts____________.updateCompanionLibidoControls)(companion);
    document.getElementById('cs-initiative-mode').value = companion.initiativeMode;
    document.getElementById('cs-always-on-enabled').checked = companion.alwaysOnEnabled;
    document.getElementById('cs-web-access').checked = companion.webAccess;
    document.getElementById('cs-allow-photos').checked = companion.allowPhotos;
    document.getElementById('cs-allow-voice-notes').checked = companion.allowVoiceNotes;
    document.getElementById('cs-voice-gender').value = companion.voiceGender;
    document.getElementById('cs-mood-baseline').value = companion.moodBaseline.valence;
    document.getElementById('cs-mood-baseline-out').textContent = companion.moodBaseline.valence;

    const photoStyleEl = document.getElementById('cs-photo-style');
    if (photoStyleEl) photoStyleEl.value = companion.photoStyle;
    document.getElementById('cs-photo-direction').value=companion.photoDirection||'';
    document.getElementById('cs-photo-continuity-minutes').value=companion.photoContinuityMinutes??90;
    const breastSizeEl=document.getElementById('cs-photo-large-breasts');
    if(breastSizeEl)breastSizeEl.checked=companion.photoLargeBreasts===true;
    (0, __hordeExtractPorts____________.updateCompanionPhotoStyleDescription)(companion.photoStyle);
    const photoCaptureEl = document.getElementById('cs-photo-capture-policy');
    if (photoCaptureEl) photoCaptureEl.value = companion.photoCapturePolicy;
    (0, __hordeExtractPorts____________.updateCompanionPhotoCaptureDescription)(companion.photoCapturePolicy);
    (0, __hordeExtractPorts____________.updateCompanionImageSourceUI)(companion);

    const textModelCustom = document.getElementById('cs-text-model-custom');
    if (textModelCustom) textModelCustom.value = '';

    const customImgInput = document.getElementById('cs-image-model-custom');
    if (customImgInput) customImgInput.value = '';

    const ttsModeEl = document.getElementById('cs-tts-mode');
    if (ttsModeEl) ttsModeEl.value = companion.ttsMode || 'browser';

    const ttsModelEl = document.getElementById('cs-tts-model');
    if (ttsModelEl) ttsModelEl.value = companion.ttsModel || (0, __hordeExtractPorts____________.companionTTSModelFallback)(companion.ttsMode);

    (0, __hordeExtractPorts____________.updateTTSControlsVisibility)(companion.ttsMode || 'browser');

    const customTtsInput = document.getElementById('cs-tts-model-custom');
    if (customTtsInput) customTtsInput.value = '';
    const customTtsVoiceInput = document.getElementById('cs-tts-voice-custom');
    if (customTtsVoiceInput) customTtsVoiceInput.value = '';
    const previewPlayer = document.getElementById('cs-voice-preview-player');
    if (previewPlayer) {
        previewPlayer.pause();
        previewPlayer.classList.add('hidden');
        previewPlayer.removeAttribute('src');
    }
    const photoTestResult = document.getElementById('cs-photo-test-result');
    const photoTestImage = document.getElementById('cs-photo-test-image');
    const photoTestStatus = document.getElementById('cs-photo-test-status');
    const photoTestReference = document.getElementById('cs-photo-test-use-reference');
    const photoFallback = document.getElementById('cs-photo-reference-fallback');
    if (photoTestResult) photoTestResult.classList.add('hidden');
    if (photoTestImage) photoTestImage.removeAttribute('src');
    if (photoTestReference) {
        photoTestReference.checked = !!companion.basePhoto;
        photoTestReference.disabled = !companion.basePhoto;
    }
    if (photoFallback) photoFallback.checked = companion.photoReferenceFallback !== false;
    if (photoTestStatus) {
        const target = ['higgsfield', 'magnific'].includes(companion.imageSource)
            ? `${(0, __hordeExtractPorts____________.HORDE_MCP_PROVIDERS)[companion.imageSource].label} MCP`
            : companion.imageSource === 'comfyui'
                ? 'the configured ComfyUI workflow'
                : companion.imageSource === 'local_image'
                    ? 'the local image server'
                    : `${(0, __hordeExtractPorts____________.providerDisplayName)((0, __hordeExtractPorts____________.companionImageProviderId)(companion))} image model`;
        photoTestStatus.textContent =
            `Enter a scene to test ${target}${companion.basePhoto ? ' with the uploaded identity reference' : ' without an identity reference'}.`;
    }

    const preview = document.getElementById('cs-photo-preview');
    preview.innerHTML = companion.profilePhoto
        ? `<img src="${(0, __hordeExtractPorts____________.escapeHTML)(companion.profilePhoto)}" alt="">`
        : `<span>Upload profile photo</span>`;
    const referencePreview = document.getElementById('cs-reference-preview');
    referencePreview.innerHTML = companion.basePhoto
        ? `<img src="${(0, __hordeExtractPorts____________.escapeHTML)(companion.basePhoto)}" alt="">`
        : `<span>Upload identity reference</span>`;

    const hasHistory = (0, __hordeExtractPorts____________.getCompanionThread)(companion.id).length > 0;
    const liveBox = document.getElementById('cs-mood-live-box');
    liveBox.style.display = hasHistory ? 'block' : 'none';
    if (hasHistory) {
        document.getElementById('cs-mood-live').textContent =
            `${(0, __hordeExtractPorts____________.companionMoodDescription)(companion)} · ${(0, __hordeExtractPorts____________.companionDynamicsDescription)(companion)} · relationship: ${(0, __hordeExtractPorts____________.companionRelationshipDescription)(companion.mood.relationship)}${companion.trauma.length ? ` · ${companion.trauma.length} tender memor${companion.trauma.length === 1 ? 'y' : 'ies'}` : ''}`;
    }

    (0, __hordeExtractPorts____________.renderCompanionMemoriesList)(companion);
    const textProviderSelect = document.getElementById('cs-text-provider');
    if (textProviderSelect) textProviderSelect.value = companion.textProvider || 'provider';
    if (typeof vhMountPageBuilders === 'function') vhMountPageBuilders();
    if (typeof vhPolishAuthoringPages === 'function') vhPolishAuthoringPages();
    if (!options.deferTabRender && !document.getElementById('companion-studio-view')?.classList.contains('hidden')) {
        const activeTab = document.querySelector('.companion-studio-tab.active')?.dataset.tab || 'cs-identity';
        (0, __hordeExtractPorts____________.renderActiveCompanionStudioTab)(activeTab, companion);
    }
}

function updateTTSControlsVisibility(mode) {
    const isNeural = mode === 'openrouter' || mode === 'local';
    const ttsCol = document.getElementById('cs-openrouter-tts-col');
    const voiceCol = document.getElementById('cs-openrouter-voice-col');
    const genderCol = document.getElementById('cs-browser-gender-col');
    if (ttsCol) ttsCol.style.display = isNeural ? 'block' : 'none';
    if (voiceCol) voiceCol.style.display = isNeural ? 'block' : 'none';
    if (genderCol) genderCol.style.display = isNeural || mode === 'kokoro' ? 'none' : 'block';
    const modeInput = document.getElementById('cs-tts-mode');
    let kokoroEditor = document.getElementById('cs-kokoro-designer');
    if (!kokoroEditor && modeInput) {
        kokoroEditor = document.createElement('div');
        kokoroEditor.id = 'cs-kokoro-designer';
        kokoroEditor.style.marginTop = '10px';
        modeInput.parentElement.append(kokoroEditor);
    }
    if (kokoroEditor) {
        kokoroEditor.hidden = mode !== 'kokoro';
        const companion = (0, __hordeExtractPorts____________.getCompanion)((0, __hordeExtractPorts____________.state).editingCompanionId);
        if (mode === 'kokoro' && companion && window.KokoroTagDesigner) {
            window.KokoroTagDesigner.render(kokoroEditor, profile => {
                companion.voice_profile = {...profile,character_id:String(companion.id)};
                void (0, __hordeExtractPorts____________.saveCompanionTemplatesState)();
            }, companion.voice_profile);
        }
    }
}

function renderCompanionMemoriesList(companion) {
    const memList = document.getElementById('cs-memory-list');
    if (!memList) return;
    if (!companion.memory.longTerm.length) {
        memList.innerHTML = `<div class="form-hint">Nothing consolidated yet. You can also add memories manually below.</div>`;
    } else {
        memList.innerHTML = companion.memory.longTerm.filter(entry => entry.status === 'active').slice(0, 20).map(entry =>
            `<div style="display:flex; justify-content:space-between; align-items:center; background:var(--surface2); padding:6px 10px; border-radius:8px; font-size:0.82rem;">
                <span><span>${(0, __hordeExtractPorts____________.escapeHTML)(entry.text)}</span><small style="display:block; opacity:.65; margin-top:3px;">${(0, __hordeExtractPorts____________.escapeHTML)(entry.kind)} · ${Math.round(entry.certainty)}% certain · ${(0, __hordeExtractPorts____________.escapeHTML)(entry.source.replaceAll('_', ' '))}</small></span>
                <span style="display:flex; gap:4px;"><button class="btn btn-ghost" style="padding:2px 6px; font-size:0.7rem;" data-edit-mem="${(0, __hordeExtractPorts____________.escapeHTML)(entry.id)}">Correct</button><button class="btn btn-ghost" style="padding:2px 6px; font-size:0.7rem; color:var(--red);" data-del-mem="${(0, __hordeExtractPorts____________.escapeHTML)(entry.id)}">Forget</button></span>
            </div>`).join('');
        memList.querySelectorAll('[data-del-mem]').forEach(btn => {
            btn.onclick = () => {
                const entry = companion.memory.longTerm.find(item => item.id === btn.dataset.delMem);
                if (entry) {
                    entry.status = 'forgotten';
                    entry.updatedAt = Date.now();
                    (0, __hordeExtractPorts____________.saveState)();
                    (0, __hordeExtractPorts____________.renderCompanionMemoriesList)(companion);
                }
            };
        });
        memList.querySelectorAll('[data-edit-mem]').forEach(btn => {
            btn.onclick = () => {
                const entry = companion.memory.longTerm.find(item => item.id === btn.dataset.editMem);
                if (!entry) return;
                const corrected = prompt('Correct this memory:', entry.text);
                if (!corrected?.trim() || corrected.trim() === entry.text) return;
                (0, __hordeExtractPorts____________.upsertCompanionMemory)(companion, {
                    text: corrected.trim(), kind: entry.kind, weight: Math.max(70, entry.weight),
                    certainty: 100, subject: entry.subject, source: 'author_correction',
                    sourceMessageIds: entry.sourceMessageIds, supersedes: entry.id,
                    createdAt: Date.now(), updatedAt: Date.now()
                });
                (0, __hordeExtractPorts____________.saveState)();
                (0, __hordeExtractPorts____________.renderCompanionMemoriesList)(companion);
            };
        });
    }
}
return { renderCompanionWorldSystems, renderCompanionVoiceBuilder, renderCompanionLifeActions, renderCompanionPhotoLocations, openCompanionStudio, resetNewCompanionStudioState, setupCompanionStudioTabs, activateCompanionStudioTab, renderActiveCompanionStudioTab, renderCompanionVideoStudio, updateCompanionPhotoStyleDescription, updateCompanionPhotoCaptureDescription, formatCompanionScheduleMinute, renderCompanionLifeOverview, updateCompanionLibidoControls, companionBodyCategoryLabel, renderCompanionEmbodimentStudio, setupCompanionEmbodimentControls, renderCompanionCognitionStudio, setupCompanionCognitionControls, companionMindCategoryLabel, renderCompanionMindStudio, setupCompanionMindControls, commitCompanionStudioForm, renderCompanionStudioForm, updateTTSControlsVisibility, renderCompanionMemoriesList };
}
__hordeExtractRoot____________.HordeCompanionStudio = { create };
})(globalThis);
