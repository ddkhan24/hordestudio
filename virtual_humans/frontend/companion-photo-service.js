/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___________) {
function create(__hordeExtractPorts___________) {
function companionPhotoCapturePlan(companion, sceneDescription, atMs = Date.now(), options = {}) {
    const scene = String(sceneDescription || '');
    const lower = scene.toLowerCase();
    const situation = options.photoContext || (options.historicalPhoto ? {placeLabel:scene,withNames:[],outfit:'',environment:null} : companionSituationAt(companion, atMs));
    const policy = (0, __hordeExtractPorts___________.normalizeCompanionPhotoCapturePolicy)(companion.photoCapturePolicy);
    const withNames = (Array.isArray(situation.withNames) ? situation.withNames : [])
        .map(name => String(name).trim()).filter(Boolean);
    const situationText = `${situation.activity || ''} ${situation.label || ''} ${situation.placeLabel || ''}`.toLowerCase();
    const socialSituation = withNames.length > 0
        || /\b(with (?:a |my |some )?(?:friend|friends|family|coworkers?|colleagues?|partner|date)|party|gathering|group|wedding|dinner with|out with)\b/.test(situationText);
    const mirrorRequested = /\b(mirror|reflection|outfit check|bathroom mirror|elevator mirror|dressing room)\b/.test(lower);
    const timerRequested = /\b(self[- ]?timer|timer shot|propped (?:up )?(?:phone|camera)|phone (?:on|against) (?:a |the )|tripod)\b/.test(lower);
    const groupRequested = /\b(group (?:photo|pic|picture|selfie)|everyone (?:in|together)|all of us|with (?:my |some )?(?:friends|family|coworkers?|colleagues?))\b/.test(lower);
    const frontRequested = /\b(front[- ]?camera|selfie|arm'?s[- ]length|holding (?:my|the|her|his|their) phone)\b/.test(lower);
    const otherPhotographerRequested = /\b(taken by|photo by|friend took|someone (?:else )?(?:took|taking)|photographer|candid (?:of|shot)|shot (?:by|of (?:her|him|them)))\b/.test(lower);
    const distantFraming = /\b(full[- ]body|head[- ]to[- ]toe|from across|wide shot|walking away|candid|both hands|whole outfit)\b/.test(lower);
    const outfitFraming = /\b(outfit|fit check|what (?:i(?:'m| am)|she(?:'s| is)|he(?:'s| is)|they(?:'re| are)) wearing)\b/.test(lower);
    const mirrorPlausible = mirrorRequested
        || /\b(home|bedroom|bathroom|hallway|elevator|gym|studio|shop|store|dressing|restroom|hotel|apartment)\b/.test(situationText);
    const requestedType = (0, __hordeExtractPorts___________.COMPANION_PHOTO_CAPTURE_TYPES).includes(options.captureType)
        ? options.captureType : 'auto';
    const requestedPhotographer = String(options.photographer || '').trim();
    const namedPhotographer = requestedPhotographer
        && withNames.find(name => name.toLowerCase() === requestedPhotographer.toLowerCase());
    const plausiblePhotographer = namedPhotographer || withNames[0]
        || (socialSituation ? 'someone already there' : '');
    const canUseOtherPhotographer = policy !== 'self_capture' && !!plausiblePhotographer;

    const plan = (type, reason, photographer = '') => {
        const details = {
            front_camera_selfie: {
                label: 'Front-camera selfie',
                instruction: `The subject is physically holding the phone at arm's length and using its front camera. Use close selfie geometry, slight wide-angle perspective and a naturally imperfect crop. At least one arm must plausibly operate the phone. Do not use a distant, observer-like or full-body camera angle; there is no invisible photographer.`
            },
            mirror_selfie: {
                label: 'Mirror selfie',
                instruction: `The subject takes the photo into a real nearby mirror. The phone is visible in the reflection and is held by the subject; preserve believable reflection, hand and phone geometry. There is no external camera operator or observer viewpoint.`
            },
            group_selfie: {
                label: 'Group selfie',
                instruction: `This is a front-camera group selfie held at arm's length by the subject or one of the people already present. Keep selfie geometry and include only people established by the current situation; do not invent extra friends or a separate photographer.`
            },
            timer_or_propped: {
                label: 'Timer / propped phone',
                instruction: `The subject has propped their own phone on a plausible stable surface and used a timer. The fixed viewpoint, distance and camera height must make physical sense for that surface. No person is behind the camera and no unseen photographer is implied.`
            },
            personal_photograph: {
                label: 'Personal photograph',
                instruction: 'Follow the requested framing from a plausible viewpoint. Keep the phone, camera, tripod, selfie stick and photographer outside the frame.'
            },
            taken_by_someone: {
                label: `Taken by ${photographer || 'someone present'}`,
                instruction: `The camera is physically held by ${photographer || 'a person already present in the established situation'}. The viewpoint belongs to that person, so the subject is not holding the camera. This third-person framing is permitted only because the photographer is already present; do not add any other unseen people.`
            }
        };
        return { type, reason, photographer, situation, ...details[type] };
    };

    // Explicit structured choices are respected only when the simulated
    // situation can physically support them.
    if (requestedType === 'mirror_selfie' && mirrorPlausible) {
        return plan('mirror_selfie', 'The turn explicitly selected a mirror selfie.');
    }
    if (requestedType === 'timer_or_propped') {
        return plan('timer_or_propped', 'The turn explicitly selected a timer or propped phone.');
    }
    if (requestedType === 'group_selfie' && socialSituation) {
        return plan('group_selfie', 'The turn selected a group selfie and company is present.');
    }
    if (requestedType === 'taken_by_someone' && canUseOtherPhotographer) {
        return plan('taken_by_someone', 'The turn named a physically plausible photographer.', plausiblePhotographer);
    }
    if (requestedType === 'front_camera_selfie') {
        return plan('front_camera_selfie', 'The turn explicitly selected the front camera.');
    }
    if (requestedType === 'personal_photograph') {
        return plan('personal_photograph', 'The turn selected a personal photograph.');
    }

    if (policy === 'self_capture') {
        if (mirrorRequested && mirrorPlausible) return plan('mirror_selfie', 'Self-capture policy and a mirror are established.');
        if (groupRequested && socialSituation) return plan('group_selfie', 'Self-capture policy allows an arm’s-length group selfie.');
        if (timerRequested || distantFraming) return plan('timer_or_propped', 'Self-capture policy requires a timer for this wider framing.');
        if (outfitFraming && mirrorPlausible) return plan('mirror_selfie', 'An outfit photo is plausible in a nearby mirror.');
        return plan('front_camera_selfie', 'Self-capture policy forbids a separate photographer.');
    }

    if (mirrorRequested && mirrorPlausible) return plan('mirror_selfie', 'The scene establishes a nearby mirror.');
    if (timerRequested) return plan('timer_or_propped', 'The scene establishes a timer or propped phone.');
    if (groupRequested && socialSituation) return plan('group_selfie', 'The requested group and current company support a group selfie.');
    if (otherPhotographerRequested && canUseOtherPhotographer) {
        return plan('taken_by_someone', 'The scene asks for a photographer who is already present.', plausiblePhotographer);
    }
    if (frontRequested) return plan('front_camera_selfie', 'The scene asks for a selfie.');
    if (policy === 'auto' && requestedType === 'auto') {
        return plan('personal_photograph', 'The scene leaves the equipment and camera setup unspecified.');
    }
    if (outfitFraming && mirrorPlausible) return plan('mirror_selfie', 'A mirror is the natural self-captured setup for this outfit photo.');
    if ((policy === 'social' || policy === 'scene') && distantFraming && canUseOtherPhotographer) {
        return plan('taken_by_someone', 'Wider candid framing is plausible because company is present.', plausiblePhotographer);
    }
    if (distantFraming) return plan('timer_or_propped', 'Wider framing while no photographer is established requires a propped phone.');
    return plan('front_camera_selfie', socialSituation
        ? 'No different camera setup was requested, so the subject takes an ordinary selfie.'
        : 'The subject is alone and no mirror or timer was established.');
}

function companionPhotoSceneOverrides(scene) {
    const text = String(scene || '');
    return {
        setting: /\b(?:in|at|inside|outside|near|by|beside|on)\s+(?:(?:the|a|an|my|your|her|his)\s+)?(?:living room|bedroom|kitchen|bathroom|office|studio|garden|park|beach|street|caf[eé]|coffee shop|store|shop|car|train|bus|hotel|apartment|home|room|bed|sofa|couch|porch|yard|balcony|classroom|restaurant)\b/i.test(text),
        clothing: /\b(?:wear(?:ing)?|dressed? in|outfit|clothes|clothing|garments?|bra|bralette|camisole|tank\s+top|crop\s+top|t-?shirt|shirt|blouse|sweater|hoodie|jacket|coat|dress|skirt|shorts|pants|jeans|leggings|underwear|lingerie)\b/i.test(text)
    };
}

function companionPhotoLocationReference(companion, scene, options = {}) {
    if(options.includeReference===false||options.locationReferenceOnly)return null;
    const locations=[...(companion.lifeProfile?.places||[]),...(companion.photoLocations||[])].filter(p=>p.photo&&!p.referenceDisabled);
    const { setting } = companionPhotoSceneOverrides(scene);
    if(options.photoLocationId && !setting)return locations.find(p=>p.id===options.photoLocationId)||null;
    const present=options.photoContext||(!options.historicalPhoto?companionSituationAt(companion,Number(options.atMs)||Date.now()):{});
    const words=' '+String(scene||'').toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ';
    const matches=locations.filter(p=>{
        if(!options.historicalPhoto&&p.parentPlaceId&&present.placeId&&p.parentPlaceId!==present.placeId&&p.id!==present.placeId)return false;
        return [p.label,p.referenceRole,...String(p.referenceAliases||'').split(',')].filter(Boolean).some(label=>{const text=String(label).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();return text&&words.includes(' '+text+' ');});
    });
    if(matches.length===1)return matches[0];
    if(setting)return null;
    return locations.find(p=>p.id===present.placeId)||null;
}

function companionPhotoSnapshot(companion,scene,atMs){
    const situation=companionSituationAt(companion,atMs),room=(0, __hordeExtractPorts___________.companionPhotoLocationReference)(companion,scene,{atMs});
    return {atMs,placeId:situation.placeId||'',placeLabel:situation.placeLabel||companion.currentLocationDetail||'',outfit:situation.outfit||companion.currentOutfit||'',roomId:room?.id||'',garmentIds:[...(companion.lifeRuntime?.world?.outfit?.ids||[])],environment:situation.environment||{},withNames:situation.withNames||[],scene:String(scene||''),style:companion.photoStyle,direction:companion.photoDirection||'',personality:companion.personality||''};
}

function companionPhotoPrevious(messages,context,minutes=90,allowSameTime=false){
    if(minutes<=0||!context.placeId&&!context.placeLabel)return null;
    return [...(messages||[])].reverse().find(m=>{
        const capturedAt=allowSameTime?(m.photoContext?.atMs??m.timestamp):m.timestamp;
        if(m.role!=='companion'||m.type!=='photo'||!m.photo||m.invalidated||!m.photoContext)return false;
        if(capturedAt>context.atMs||!allowSameTime&&capturedAt===context.atMs||context.atMs-capturedAt>minutes*60000)return false;
        const photoDay=m.photoContext.environment?.isDay,day=context.environment?.isDay;
        if(photoDay!=null&&day!=null&&photoDay!==day)return false;
        return ['placeId','placeLabel','roomId','zoneId','zoneRevision','outfitRevision','outfit'].every(key=>m.photoContext[key]===context[key]);
    })||null;
}

function companionPhotoReferences(companion,scene,options={}){
    if(options.includeReference===false||options.locationReferenceOnly)return [];
    if(Array.isArray(options.resolvedReferences))return options.resolvedReferences;
    if(options.photoContext?.assetStudy)return [...new Set((options.bibleReferences||[]).filter(Boolean))];
    if(options.photoContext?.referenceStudy)return [...new Set([companion.basePhoto,...(options.bibleReferences||[])].filter(Boolean))];
    const { setting, clothing } = companionPhotoSceneOverrides(scene);
    const room=(0, __hordeExtractPorts___________.companionPhotoLocationReference)(companion,scene,{...options,photoLocationId:options.photoContext?.roomId||options.photoLocationId});
    const ids=options.photoContext?.garmentIds||companion.lifeRuntime?.world?.outfit?.ids||[];
    const garments=!clothing&&companion.lifeProfile?.world?.closet?.mode==='items'&&!options.historicalPhoto?ids.map(id=>companion.lifeProfile.world.items.find(i=>i.id===id)?.photo).filter(Boolean):[];
    const bible = (options.bibleReferences || []).filter((_, index) => {
        const role = options.photoContext?.bibleRoles?.[index];
        if (clothing && role?.role === 'garment') return false;
        if (!setting || !['place', 'zone'].includes(role?.role)) return true;
        const label = String(role?.label || '').trim().toLowerCase();
        return !!label && String(scene || '').toLowerCase().includes(label);
    });
    return [...new Set([companion.basePhoto,setting||clothing?null:options.previousPhoto?.photo,room?.photo,...garments,...bible].filter(Boolean))];
}

function companionPhotoReferenceSources(companion,scene,options={},references=(0, __hordeExtractPorts___________.companionPhotoReferences)(companion,scene,options)){
    const sources=references.map(()=>[]);
    const add=(image,label)=>{
        const index=references.indexOf(image);
        if(index<0||!label||sources[index].includes(label))return;
        sources[index].push(label);
    };
    if(!options.photoContext?.assetStudy){
        add(companion.basePhoto,'Character portrait / FaceID');
        if(!options.photoContext?.referenceStudy){
            add(options.previousPhoto?.photo,'Previous generated photo from this conversation');
            const room=(0, __hordeExtractPorts___________.companionPhotoLocationReference)(companion,scene,{...options,photoLocationId:options.photoContext?.roomId||options.photoLocationId});
            add(room?.photo,'Saved place: '+(room?.label||'unnamed place'));
            if(companion.lifeProfile?.world?.closet?.mode==='items'&&!options.historicalPhoto){
                for(const id of options.photoContext?.garmentIds||companion.lifeRuntime?.world?.outfit?.ids||[]){
                    const item=companion.lifeProfile.world.items.find(entry=>entry.id===id);
                    add(item?.photo,'Outfit item: '+(item?.name||'unnamed item'));
                }
            }
        }
    }
    for(const [index,image] of (options.bibleReferences||[]).entries()){
        const role=options.photoContext?.bibleRoles?.[index];
        const detail=[role?.role,role?.label].filter(Boolean).join(' · ');
        add(image,detail?'Approved reference: '+detail:'Approved reference from the Reference Library');
    }
    return sources.map((labels,index)=>labels.join(' + ')||`Reference ${index+1} (source not recorded)`);
}

function companionComfyReferencePlan(companion,scene,options={},profile=(0, __hordeExtractPorts___________.activeComfyWorkflowProfile)()){
    const workflow=profile.workflow||{};
    const mapped=String(profile.referenceNode||'').split(',').map(id=>id.trim()).filter(Boolean);
    if(new Set(mapped).size!==mapped.length)throw Error('The ComfyUI reference node mapping repeats a node ID. Give each image its own LoadImage input.');
    const nodes=mapped.length?mapped:Object.keys(workflow).filter(id=>workflow[id]?.class_type==='LoadImage');
    for(const id of mapped)if(!workflow[id]||!Object.prototype.hasOwnProperty.call(workflow[id].inputs||{},'image')){
        throw Error(`ComfyUI reference node ${id} has no image input in the active workflow.`);
    }
    const candidates=(0, __hordeExtractPorts___________.companionPhotoReferences)(companion,scene,{...options,resolvedReferences:undefined});
    const labels=(0, __hordeExtractPorts___________.companionPhotoReferenceSources)(companion,scene,options,candidates);
    const capacity=Math.min(20,nodes.length);
    if(candidates.length&&!capacity)throw Error('The active ComfyUI workflow has no LoadImage input for references. Add one or turn off references for this photo. No generation was submitted.');
    if(candidates.length>capacity&&profile.referenceMode==='all'){
        throw Error(`The active ComfyUI workflow accepts ${capacity} reference image${capacity===1?'':'s'}, but this photo selected ${candidates.length}: ${labels.join('; ')}. Add image inputs or choose “Fit to workflow” in Settings. No generation was submitted.`);
    }
    const priority=(ref,index)=>{
        const roles=(options.photoContext?.bibleRoles||[]).filter((_,i)=>options.bibleReferences?.[i]===ref).map(entry=>entry.role);
        if(ref===companion.basePhoto||roles.includes('identity'))return 100;
        if(ref===options.previousPhoto?.photo)return 90;
        if(roles.includes('person'))return 80;
        if(roles.includes('zone')||roles.includes('place'))return 70;
        if(roles.includes('garment'))return 60;
        if(roles.includes('prop'))return 50;
        if(roles.includes('pose'))return 40;
        return 20-index/100;
    };
    const order=candidates.map((ref,index)=>index).sort((a,b)=>priority(candidates[b],b)-priority(candidates[a],a)||a-b);
    const chosen=order.slice(0,capacity),omitted=order.slice(capacity);
    const selected=chosen.map(index=>candidates[index]);
    const attached=chosen.map(index=>labels[index]);
    const identityAttached=selected.some(ref=>ref===companion.basePhoto||(options.photoContext?.bibleRoles||[]).some((role,i)=>role.role==='identity'&&options.bibleReferences?.[i]===ref));
    return {selected,attached,omitted:omitted.map(index=>labels[index]),capacity,identityAttached,
        previousAttached:!!options.previousPhoto?.photo&&selected.includes(options.previousPhoto.photo)};
}

function companionPhotoReferenceGuide(companion,scene,options={}){
 const refs=Array.isArray(options.attachedReferences)?options.attachedReferences:(0, __hordeExtractPorts___________.companionPhotoReferences)(companion,scene,{...options,resolvedReferences:undefined});if(!refs.length)return '';
 const jobs=new Map(),add=(ref,job)=>{const index=refs.indexOf(ref);if(index<0)return;const list=jobs.get(index)||[];if(!list.includes(job))list.push(job);jobs.set(index,list);};
 add(companion.basePhoto,'Main person: preserve facial identity and body proportions; clothing and background come from the requested moment.');
 add(options.previousPhoto?.photo,'Previous moment: preserve exact outfit, surroundings and lighting; change only the requested gesture or framing.');
 const place=(0, __hordeExtractPorts___________.companionPhotoLocationReference)(companion,scene,{...options,photoLocationId:options.photoContext?.roomId||options.photoLocationId});
 add(place?.photo,'Environment: '+(place?.label||'saved place')+'. Preserve layout and materials; do not borrow a person from this image.');
 if(companion.lifeProfile?.world?.closet?.mode==='items'&&!options.historicalPhoto)for(const id of options.photoContext?.garmentIds||companion.lifeRuntime?.world?.outfit?.ids||[]){const item=companion.lifeProfile.world.items.find(i=>i.id===id);add(item?.photo,'Clothing: '+(item?.name||'selected garment')+'. Preserve fabric, color and cut; ignore the model wearing it.');}
 const instructions={identity:'identity and proportions only; ignore reference-sheet layout and sample clothes',person:'this supporting person’s identity only; do not merge faces',zone:'room layout and permanent fixtures only',place:'environment layout and materials only',garment:'selected clothing details only, never the wearer’s identity',prop:'object geometry, materials and color only',pose:'body and camera geometry only, never identity or clothing'};
 for(const [i,role] of (options.photoContext?.bibleRoles||[]).entries())add(options.bibleReferences?.[i],role.label+': '+(instructions[role.role]||role.role));
 return 'Reference images in actual attachment order:\n'+refs.map((_,i)=>'Image '+(i+1)+': '+(jobs.get(i)?.join(' ')||'Use only for the explicitly requested visual detail.')).join('\n');
}

function buildCompanionPhotoPrompt(companion, sceneDescription, options = {}) {
    if(options.photoContext?.assetStudy)return options.photoContext.assetStudy.prompt;
    if(options.photoContext?.referenceStudy)return `Identity production reference, ${options.photoContext.referenceStudy.replaceAll('_',' ')} view of the same ${Number(companion.age)||'adult'}-year-old person in the identity references. Preserve exact face and natural proportions. Plain neutral light background, even lighting, no props, no phone, no mirror, no lettering, no other people. Neutral expression and simple plain opaque clothing. This is a studio reference study, not a moment from their life.`;
    const styleId = (0, __hordeExtractPorts___________.normalizeCompanionPhotoStyle)(options.photoContext?.style || companion.photoStyle);
    const style = (0, __hordeExtractPorts___________.COMPANION_PHOTO_STYLES)[styleId];
    const naturalComfyCapture = options.vh2Capture === true && companion.imageSource === 'comfyui' && styleId === 'realistic';
    const atMs = Number(options.atMs) || Date.now();
    const capture = (0, __hordeExtractPorts___________.companionPhotoCapturePlan)(companion, sceneDescription, atMs, options);
    const situation = options.photoContext ? {...capture.situation,...options.photoContext} : capture.situation;
    if (options.locationReferenceOnly) return `Photograph of a place, with no people. ${sceneDescription}. Preserve the described room layout, architecture, furniture and materials. Natural available light. No captions, labels, diagrams or text overlays.`;
    const hasReference = options.hasReference === false ? false : options.hasReference === true || !!companion.basePhoto || options.photoContext?.bibleRoles?.some(r=>r.role==='identity');
    const age = Number(companion.age);
    const ageText = Number.isFinite(age) && companion.age != null && companion.age !== '' && age >= 0 ? `${Math.round(age)} years old` : 'person (exact age unspecified)';
    const subject = hasReference
        ? `${ageText}. Use the identity reference for the same face, body shape, proportions and distinguishing features. Do not redesign or idealize the person based on incidental scene wording.`
        : `${ageText}. ${companion.appearance || 'A natural-looking person'}`;
    let scene = String(sceneDescription || '').trim();
    for (const look of companion.lifeProfile?.wardrobe || []) {
        if (look.id && look.items) scene = scene.replaceAll(look.id, look.items);
    }
    const { setting, clothing } = companionPhotoSceneOverrides(scene);
    const previous = !setting && !clothing ? options.previousPhoto : null;
    const outfit = situation.outfit || companion.currentOutfit;
    const place = situation.placeLabel || companion.currentLocationDetail || companion.locationLabel;
    const environment = __hordeExtractPorts___________.companionWeatherLabel(situation.environment);
    const continuity = [];
    if (previous) continuity.push('Use the attached photo for unchanged clothing, setting and lighting.');
    else if (options.historicalPhoto) continuity.push('Use the earlier setting, clothing and lighting described in the requested scene.');
    else {
        if (!clothing && outfit) continuity.push('Current outfit: ' + outfit + '.');
        if (!setting && place) continuity.push('Current setting: ' + place + (environment ? '; local conditions: ' + environment : '') + '.');
    }
    if (clothing) continuity.push('Follow the requested clothing and coverage exactly, including explicit exclusions.');
    const present = (companion.lifeProfile?.socialCircle || [])
        .filter(person => situation.personIds ? situation.personIds.includes(person.id) : (situation.withNames || []).includes(person.name))
        .map(person => person.name + ': ' + (person.appearance || 'Use their assigned person reference; appearance otherwise unspecified.')
            + (person.age != null ? ' Age: ' + person.age + '.' : ''));
    if (present.length) continuity.push('People present: ' + present.join(' '));
    continuity.push(present.length || capture.photographer
        ? 'Use only people established by the scene and their own appearance.'
        : 'Do not add other people or a photographer.');
    const references = { ...options, previousPhoto: previous };
    const direction = options.photoContext?.direction ?? companion.photoDirection ?? '';
    const directionOverrides = companionPhotoSceneOverrides(direction);
    const compatibleDirection = direction && !(clothing && directionOverrides.clothing) && !(setting && directionOverrides.setting);
    const personality = options.photoContext?.personality || companion.personality;
    const visualTreatment = naturalComfyCapture
        ? 'Natural, photorealistic personal photograph with realistic skin texture and lighting. Preserve the character\'s facial identity and natural proportions. Follow the requested pose, camera angle, clothing, and framing.'
        : style.appendix;
    const cameraDirection = naturalComfyCapture && capture.type === 'personal_photograph'
        ? 'Keep unspecified equipment out of the image.'
        : `${capture.instruction} Follow the requested camera angle and distance ahead of any style defaults.`;
    return `Requested scene:
${scene}

Subject identity:
${subject}
Use identity references to preserve face, hair, and proportions. Do not copy incidental clothing from identity references when the current scene specifies different clothing.
The current scene controls clothing, colors, coverage, pose, and setting.

${options.photoContext?.destination === 'gallery' ? 'A personal photograph kept in the character’s private camera gallery.' : 'A personal photograph shared in a conversation.'}
${personality && !naturalComfyCapture ? `Photographic personality: ${personality}. Translate personality into expression, posture and framing.` : ''}
${compatibleDirection ? `Personal photo direction (where compatible with the requested scene): ${direction}` : ''}
${companion.photoLargeBreasts === true ? 'Appearance emphasis: large breasts, with natural anatomy and realistic clothing fit. Retain this bust size even when using the identity reference; preserve the rest of the referenced identity and the established outfit.' : ''}
${continuity.join('\n')}
${situation.zoneId && !setting ? 'Current room zone: ' + (situation.zoneDescription || situation.zoneId) + '.' : ''}
${__hordeExtractPorts___________.companionPhotoReferenceGuide(companion,sceneDescription,references)}


Camera setup (${capture.label}):
${cameraDirection}

Visual treatment:
${visualTreatment}

Create one photograph of this moment, not a reference sheet, collage or multiple views. If an identity reference is a turnaround sheet, use its views to identify one person; do not reproduce its layout. Keep the scene clear, the person consistent, and the moment believable. Do not render instructions or labels as image text.`;
}

function buildCompanionImageRequest(companion, sceneDescription, options = {}) {
    const provider = (0, __hordeExtractPorts___________.normalizedProviderId)(options.providerId || (0, __hordeExtractPorts___________.companionImageProviderId)(companion));
    const model = companion.imageModel || (0, __hordeExtractPorts___________.companionImageModelFallback)(provider);
    const references = (0, __hordeExtractPorts___________.companionPhotoReferences)(companion, sceneDescription, options);
    const includeReference = references.length > 0;
    const profile=provider==='gptproto'?(0, __hordeExtractPorts___________.gptProtoImageReferenceProfile)(model):null;
    const multiNative=profile&&['gemini-native','seedream-async'].includes(profile.transport);
    const limit=provider==='fal'?(model==='fal-ai/nano-banana-2/edit'?14:1):provider==='gptproto'?(multiNative?profile.max:1):provider==='nanogpt'&&(0, __hordeExtractPorts___________.nanoGPTImageReferenceMode)(model)!=='multiple'?1:Infinity;
    if(references.length>limit)throw Error(`This model route accepts at most ${limit} reference images; this request needs ${references.length}. Choose a compatible model or reduce the reference set.`);
    const body = {
        model,
        prompt: (0, __hordeExtractPorts___________.buildCompanionPhotoPrompt)(companion, sceneDescription, { ...options, hasReference: (!!companion.basePhoto || options.photoContext?.bibleRoles?.some(r=>r.role==='identity')) && options.includeReference !== false })
    };
    if (includeReference) {
        if (provider === 'fal') {
            body.imageDataUrl = references[0];
            if(model==='fal-ai/nano-banana-2/edit')body.imageDataUrls=references;
        } else if (provider === 'nanogpt') {
            // NanoGPT accepts browser-local identity references directly as a
            // data URL. This avoids a public image host and keeps the photo on
            // the user's device until the generation request is submitted.
            if ((0, __hordeExtractPorts___________.nanoGPTImageReferenceMode)(model) === 'multiple') body.imageDataUrls = references;
            else body.imageDataUrl = references[0];
        } else if (provider === 'gptproto') {
            // GPTProto's OpenAI-compatible image endpoint accepts the identity
            // reference as a base64 data string or public URL in `image`.
            body.image = references[0];
            if(multiNative)body.images=references;
        } else {
            body.input_references = references.map(url => ({type:'image_url',image_url:{url}}));
        }
    }
    return (0, __hordeExtractPorts___________.applyCompanionImageParameters)(
        body, companion, isPlainObject(options.capabilities) ? options.capabilities : {}, options.endpoint || null);
}

function companionImageErrorMessage(message, model, usedReference, providerId = (0, __hordeExtractPorts___________.state).globalSettings.apiProvider) {
    const text = String(message || 'Image generation failed.');
    if (/input image may contain sensitive information|InputImageSensitiveContentDetected/i.test(text)) {
        return `The selected image provider rejected the generation reference with its mandatory privacy filter. Horde Studio did not apply this filter. Try another image model${usedReference ? ' or test once with “Use generation reference” off' : ''}. Provider message: ${text}`;
    }
    if (/content[_ -]?policy|safety filter|sensitive content/i.test(text)) {
        return `${text} This restriction came from ${(0, __hordeExtractPorts___________.providerDisplayName)(providerId)}, an account guardrail, or the selected upstream model—not Horde Studio’s Mature Immersion setting.`;
    }
    return text;
}

function isCompanionReferencePrivacyError(message) {
    return /input image may contain sensitive information|InputImageSensitiveContentDetected/i.test(String(message || ''));
}

async function requestCompanionPhoto(body, providerId = (0, __hordeExtractPorts___________.state).globalSettings.apiProvider) {
    const provider = String(providerId || '').toLowerCase() === 'fal' ? 'fal' : (0, __hordeExtractPorts___________.normalizedProviderId)(providerId);
    if (provider === 'horde') {
        const result = await globalThis.HordeStudioHordeClient?.generateImage({
            apiKey: (0, __hordeExtractPorts___________.state).hordeApiKey, model: body.model, prompt: body.prompt,
            width: body.width || 640, height: body.height || 640
        });
        if (!result?.url) throw new Error('AI Horde completed without returning an image.');
        return (0, __hordeExtractPorts___________.normalizeGeneratedImageSource)(result.url);
    }
    const catalogModel = (0, __hordeExtractPorts___________.companionImageModelCatalog).find(item => item.id === body.model);
    const usedReference = !!body.input_references?.length || !!body.image
        || !!body.imageDataUrl || !!body.imageDataUrls?.length;
    if (usedReference && catalogModel?.supportsReference === false) {
        if (provider !== 'fal') throw new Error(`${catalogModel.name} does not advertise reference-image input. Choose a model marked “reference ready” in Virtual Human Studio.`);
    }
    if (provider === 'fal') {
        if (!(0, __hordeExtractPorts___________.state).falApiKey) throw new Error('Add a Fal API key in Settings before generating images.');
        const result = await (0, __hordeExtractPorts___________.mcpBridgeRequest)('/fal/image/generate', {
            method: 'POST', timeoutMs: 210000,
            body: {
                apiKey: (0, __hordeExtractPorts___________.state).falApiKey, model: body.model, prompt: body.prompt,
                imageDataUrl: body.imageDataUrl || '',
                imageDataUrls: body.imageDataUrls || [],
                aspectRatio: body.aspect_ratio || (String(body.size || '').includes('16_9') ? '16:9' : '1:1'),
                enableSafetyChecker: (0, __hordeExtractPorts___________.state).globalSettings.falSafetyChecker !== false
            }
        });
        if (!result.image) throw new Error('Fal completed without returning an image.');
        return (0, __hordeExtractPorts___________.normalizeGeneratedImageSource)(result.image);
    }
    const gptprotoProfile = provider === 'gptproto'
        ? (0, __hordeExtractPorts___________.gptProtoImageReferenceProfile)({ id: body.model, ...(catalogModel || {}) }) : null;
    const gptprotoMultipartEdit = provider === 'gptproto'
        && usedReference
        && (!gptprotoProfile || gptprotoProfile.transport === 'openai-edit');
    let requestBody;
    let headers;
    let imagePath;
    let absoluteImageUrl = '';
    let pollsPrediction = false;
    if (provider === 'gptproto' && usedReference && gptprotoProfile?.transport === 'public-url-prompt') {
        if (!/^https?:\/\//i.test(String(body.image || ''))) {
            const error = new Error(`${body.model} supports references through GPTProto, but this route requires a public image URL rather than an uploaded local file.`);
            error.referenceTransportRejected = true;
            throw error;
        }
        body.prompt += `\nReference image URL: ${body.image}`;
        delete body.image;
    }
    if (provider === 'gptproto' && usedReference && gptprotoProfile?.transport === 'documented-edit') {
        const error = new Error(`${body.model} advertises image editing, but GPTProto does not expose a safely discoverable edit route for this catalog entry.`);
        error.referenceTransportRejected = true;
        throw error;
    }
    if (provider === 'nanogpt') {
        // NanoGPT's OpenAI-compatible image route deliberately lives outside
        // /api/v1. Prefer inline base64 so expiring signed URLs and browser
        // cross-origin image policies cannot turn a paid result into a blank.
        absoluteImageUrl = 'https://nano-gpt.com/v1/images/generations';
        const nanoBody = {
            ...body,
            n: Number.isFinite(Number(body.n)) ? Number(body.n) : 1,
            response_format: 'b64_json'
        };
        delete nanoBody.input_references;
        requestBody = JSON.stringify(nanoBody);
        headers = { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts___________.providerAuthHeaders)(provider) };
    } else if (provider === 'gptproto' && gptprotoProfile?.transport === 'seedream-async') {
        absoluteImageUrl = (0, __hordeExtractPorts___________.gptProtoImageEndpoint)(body.model, usedReference);
        requestBody = JSON.stringify({
            prompt: body.prompt,
            ...(usedReference ? { images: body.images || [body.image] } : {}),
            ...(body.size ? { size: body.size } : {}),
            enable_base64_output: true,
            enable_sync_mode: false
        });
        headers = { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts___________.providerAuthHeaders)(provider) };
        pollsPrediction = true;
    } else if (provider === 'gptproto' && gptprotoProfile?.transport === 'seedream-v3') {
        absoluteImageUrl = (0, __hordeExtractPorts___________.gptProtoImageEndpoint)(body.model, usedReference);
        requestBody = JSON.stringify({ ...body, response_format: body.response_format || 'b64_json' });
        headers = { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts___________.providerAuthHeaders)(provider) };
    } else if (provider === 'gptproto' && gptprotoProfile?.transport === 'gemini-native') {
        const imageParts=(body.images||(body.image?[body.image]:[])).map(image=>{const match=String(image).match(/^data:([^;,]+);base64,([\s\S]+)$/i);return match?{inlineData:{mimeType:match[1],data:match[2]}}:{fileData:{mimeType:'image/jpeg',fileUri:image}};});
        absoluteImageUrl = (0, __hordeExtractPorts___________.gptProtoImageEndpoint)(body.model, usedReference);
        requestBody = JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: body.prompt }, ...(usedReference ? imageParts : [])] }],
            generationConfig: {
                responseModalities: ['TEXT', 'IMAGE'],
                imageConfig: {
                    ...(body.aspect_ratio ? { aspectRatio: body.aspect_ratio } : {}),
                    ...(body.size ? { imageSize: body.size } : {})
                }
            }
        });
        headers = { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts___________.providerAuthHeaders)(provider) };
    } else if (gptprotoMultipartEdit) {
        imagePath = '/images/edits';
        const form = new FormData();
        if (!body.response_format) body.response_format = 'b64_json';
        Object.entries(body).forEach(([key, value]) => {
            if (key === 'image' || value == null || typeof value === 'object') return;
            form.append(key, String(value));
        });
        const reference = String(body.image || '');
        const dataMatch = reference.match(/^data:([^;,]+);base64,([\s\S]+)$/i);
        if (dataMatch) {
            const binary = atob(dataMatch[2]);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            const mime = dataMatch[1].toLowerCase();
            const extension = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
            form.append('image[]', new Blob([bytes], { type: mime }), `identity-reference.${extension}`);
        } else {
            // GPTProto documents `image` as either a file or a public URL.
            form.append('image', reference);
        }
        requestBody = form;
        headers = { ...(0, __hordeExtractPorts___________.providerAuthHeaders)(provider), ...(0, __hordeExtractPorts___________.providerAttributionHeaders)(provider) };
    } else {
        imagePath = provider === 'gptproto' ? '/images/generations' : '/images';
        requestBody = JSON.stringify(provider === 'gptproto'
            ? { ...body, response_format: body.response_format || 'b64_json' }
            : body);
        headers = { 'Content-Type': 'application/json', ...(0, __hordeExtractPorts___________.providerAuthHeaders)(provider), ...(0, __hordeExtractPorts___________.providerAttributionHeaders)(provider) };
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    let response;
    try {
        response = await fetch(absoluteImageUrl || ((0, __hordeExtractPorts___________.providerApiBase)(provider) + imagePath), {
            // Some GPTProto image families use provider-native v3/v1beta
            // routes instead of the OpenAI-compatible /v1 image routes.
            method: 'POST',
            headers,
            body: requestBody,
            signal: controller.signal
        });
    } catch (error) {
        if (controller.signal.aborted) {
            throw new Error('Image generation timed out after 120 seconds. Retry the photo or choose a faster image model.');
        }
        throw error;
    } finally {
        clearTimeout(timeout);
    }
    let rawResponse = await response.text();
    let data = {};
    try { data = rawResponse ? JSON.parse(rawResponse) : {}; }
    catch (error) { data = {}; }
    const firstFailure = data?.error?.message || data?.message || rawResponse;
    if (!response.ok && provider === 'gptproto'
        && /response[_ ]format/i.test(String(firstFailure || ''))
        && /unsupported|not supported|unknown|unrecognized|invalid parameter/i.test(String(firstFailure || ''))) {
        // GPTProto's model families are not uniform: prefer portable base64,
        // but retry once without the hint when that exact route rejects it.
        if (requestBody instanceof FormData) requestBody.delete('response_format');
        else {
            try {
                const retryBody = JSON.parse(requestBody);
                delete retryBody.response_format;
                requestBody = JSON.stringify(retryBody);
            } catch (error) { /* provider-native payload; nothing to remove */ }
        }
        const retryController = new AbortController();
        const retryTimeout = setTimeout(() => retryController.abort(), 120000);
        try {
            response = await fetch(absoluteImageUrl || ((0, __hordeExtractPorts___________.providerApiBase)(provider) + imagePath), {
                method: 'POST', headers, body: requestBody, signal: retryController.signal
            });
            rawResponse = await response.text();
            try { data = rawResponse ? JSON.parse(rawResponse) : {}; }
            catch (error) { data = {}; }
        } finally {
            clearTimeout(retryTimeout);
        }
    }
    if (!response.ok) {
        const errorData = data;
        const message = errorData?.error?.message || errorData?.message || `Image request failed (${response.status})`;
        const providerMessage = message === `Image request failed (${response.status})` && rawResponse
            ? rawResponse.slice(0, 2000) : message;
        const error = new Error((0, __hordeExtractPorts___________.humanizeApiError)(new Error((0, __hordeExtractPorts___________.companionImageErrorMessage)(providerMessage, body.model, usedReference, provider))));
        error.referencePrivacyRejected = usedReference && (0, __hordeExtractPorts___________.isCompanionReferencePrivacyError)(providerMessage);
        throw error;
    }
    const requestedMediaType = {
        png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml'
    }[body.output_format] || 'image/png';
    const url = pollsPrediction
        ? await (0, __hordeExtractPorts___________.pollGptProtoImagePrediction)(data, headers, controller.signal, requestedMediaType)
        : (0, __hordeExtractPorts___________.gptProtoImageFromResponse)(data, requestedMediaType);
    if (!url) throw new Error('The model replied without an image. Try a different image model in Virtual Human Studio.');
    return (0, __hordeExtractPorts___________.stabilizeGeneratedImageSource)(url);
}

function companionMcpGenerationArguments(companion, sceneDescription, options = {}) {
    const tool = (0, __hordeExtractPorts___________.companionMcpTool)(companion);
    if (!tool) throw new Error(`Choose a ${(0, __hordeExtractPorts___________.HORDE_MCP_PROVIDERS)[companion.imageSource]?.label || 'MCP'} image tool in Photos & Voice.`);
    const { schema, wrapper } = (0, __hordeExtractPorts___________.companionMcpSchema)(tool);
    const properties = isPlainObject(schema.properties) ? schema.properties : {};
    const required = new Set(Array.isArray(schema.required) ? schema.required : []);
    const references = (0, __hordeExtractPorts___________.companionPhotoReferences)(companion, sceneDescription, options);
    const includeReference = references.length > 0;
    const referenceModel=options.photoContext?.referenceStudy&&companion.referenceImageSource?companion.imageModel||'':'';
    const selectedModel = tool._models?.find(model => model.id === (referenceModel||companion.mcpImageArguments?.mode || 'auto'));
    if (companion.imageSource === 'magnific' && includeReference && selectedModel
        && (selectedModel.supportsReferences === false || (selectedModel.referenceTypes && !selectedModel.referenceTypes.includes('image')))) {
        throw new Error(`${selectedModel.name || selectedModel.id} does not accept photo references. Choose an image-reference model or explicitly disable the reference.`);
    }

    const prompt = (0, __hordeExtractPorts___________.buildCompanionPhotoPrompt)(companion, sceneDescription, {
        ...options, hasReference: options.hasReference ?? ((!!companion.basePhoto || options.photoContext?.bibleRoles?.some(r=>r.role==='identity')) && options.includeReference !== false)
    });
    const saved = isPlainObject(companion.mcpImageArguments) ? companion.mcpImageArguments : {};
    const args = (0, __hordeExtractPorts___________.safeJsonClone)(wrapper && isPlainObject(saved[wrapper]) ? saved[wrapper] : saved);
    for (const key of (0, __hordeExtractPorts___________.COMPANION_MCP_REFERENCE_KEYS)) delete args[key];
    const promptKey = (0, __hordeExtractPorts___________.COMPANION_MCP_PROMPT_KEYS).find(key => properties[key])
        || (Object.keys(properties).length ? '' : 'prompt');
    if (!promptKey) {
        throw new Error(`${tool.name} does not advertise a recognizable prompt field. Choose another generation tool.`);
    }
    args[promptKey] = prompt;
    if(referenceModel){const modelKey=['model','model_id','modelId','model_name'].find(k=>properties[k])||(properties.mode&&(tool._models?.length||/model/i.test(properties.mode.description||''))?'mode':'');if(!modelKey)throw Error('This tool does not expose a model selector. Clear the reference model ID to use its configured route.');args[modelKey]=referenceModel;}
    const referenceKey = (0, __hordeExtractPorts___________.COMPANION_MCP_REFERENCE_KEYS).find(key => properties[key]);
    if (includeReference && !referenceKey) throw new Error(`${tool.name} does not advertise reference input. Select a reference-capable tool or explicitly disable the reference.`);
    if (includeReference) {
        const descriptor = properties[referenceKey];
        if (references.length > 1 && descriptor.type !== 'array') throw new Error('This tool accepts only one reference. Choose a tool that supports identity and place references together.');
        if (descriptor.maxItems && references.length > descriptor.maxItems) throw new Error('Too many references for this tool.');
        const mapped = references.map(value => (0, __hordeExtractPorts___________.companionMcpReferenceValue)(value, descriptor, referenceKey));
        args[referenceKey] = descriptor.type === 'array' ? mapped.flat() : mapped[0];
    }
    Object.entries(properties).forEach(([key, descriptor]) => {
        if (args[key] !== undefined || !isPlainObject(descriptor)) return;
        if (descriptor.default !== undefined) args[key] = (0, __hordeExtractPorts___________.safeJsonClone)(descriptor.default);
        else if (key === 'action' && descriptor.enum?.includes('create')) args[key] = 'create';
        else if (['type', 'media_type', 'mediaType'].includes(key) && descriptor.enum?.includes('image')) args[key] = 'image';
        else if (['count', 'n', 'limit', 'num_images', 'numImages'].includes(key)) args[key] = 1;

    });
    for (const [key, value] of Object.entries(args)) {
        const descriptor = properties[key];
        if (!descriptor) { if (schema.additionalProperties !== true) delete args[key]; continue; }
        if (Array.isArray(descriptor.enum) && !descriptor.enum.includes(value)) throw new Error(`Choose a supported value for ${key}.`);
        if (['number', 'integer'].includes(descriptor.type) && (!Number.isFinite(value) || (descriptor.type === 'integer' && !Number.isInteger(value))
            || (descriptor.minimum != null && value < descriptor.minimum) || (descriptor.maximum != null && value > descriptor.maximum))) throw new Error(`Invalid number for ${key}.`);
    }
    const missing = [...required].filter(key => args[key] === undefined || args[key] === '');
    if (missing.length) {
        throw new Error(`${tool.name} still needs: ${missing.join(', ')}. Configure these fields under the MCP tool.`);
    }
    return { tool, args: wrapper ? { [wrapper]: args } : args, includeReference, referenceKey };
}

async function generateCompanionMcpPhoto(companion, sceneDescription, options = {}) {
    companion = (0, __hordeExtractPorts___________.safeJsonClone)(companion);
    if (!(0, __hordeExtractPorts___________.companionMcpTool)(companion)) {
        const data = await (0, __hordeExtractPorts___________.mcpBridgeRequest)(`/providers/${companion.imageSource}/tools`, {timeoutMs:45000});
        const tools = (0, __hordeExtractPorts___________.companionMcpImageTools)(data.tools);
        const models = await (0, __hordeExtractPorts___________.companionMcpDiscoverModels)(companion.imageSource, data.tools || []);
        tools.forEach(tool => { tool._models = models; });
        (0, __hordeExtractPorts___________.companionMcpToolCatalog)[companion.imageSource] = tools;
    }
    const request = (0, __hordeExtractPorts___________.companionMcpGenerationArguments)(companion, sceneDescription, options);
    if (companion.imageSource === 'magnific') {
        const health = await (0, __hordeExtractPorts___________.mcpBridgeRequest)('/health', {timeoutMs:10000});
        if (health.capabilities?.magnificReferenceImport !== 1) {
            throw new Error('The running local bridge does not have the Magnific import fix. Reopen the Horde Studio launcher from this project, then reload this page. No generation was submitted.');
        }
    }
    const response = await (0, __hordeExtractPorts___________.mcpBridgeRequest)(`/providers/${companion.imageSource}/generate`, {
        method: 'POST', body: { tool: request.tool.name, arguments: request.args }, timeoutMs: 330000
    });
    if (!response.image) throw new Error('The MCP bridge returned no image.');
    return response.image;
}

async function generateCompanionLocalPhoto(companion, sceneDescription, options = {}) {
    const references=(0, __hordeExtractPorts___________.companionPhotoReferences)(companion,sceneDescription,options);
    const referenceSources=Array.isArray(options.referenceSources)&&options.referenceSources.length===references.length
        ? options.referenceSources : (0, __hordeExtractPorts___________.companionPhotoReferenceSources)(companion,sceneDescription,options,references);
    if (references.length > 1 && companion.imageSource!=='comfyui') throw new Error('This local image endpoint supports one reference. Use a multi-reference workflow for identity and location references.');
    const includeReference = references.length > 0;
    const prompt = (0, __hordeExtractPorts___________.buildCompanionPhotoPrompt)(companion, sceneDescription, {
        ...options, hasReference: (!!companion.basePhoto || options.photoContext?.bibleRoles?.some(r=>r.role==='identity')) && options.includeReference !== false
    });
    const settings = (0, __hordeExtractPorts___________.state).globalSettings;
    const comfyProfile = (0, __hordeExtractPorts___________.activeComfyWorkflowProfile)(settings);
    const request = companion.imageSource === 'comfyui'
        ? {
            path: '/local-image/comfy/generate',
            body: {
                baseUrl: settings.comfyUiBaseUrl,
                workflow: comfyProfile.workflow,
                prompt,
                references,
                referenceSources,
                mapping: {
                    promptNode: comfyProfile.promptNode,
                    promptInput: comfyProfile.promptInput || 'text',
                    referenceNode: comfyProfile.referenceNode,
                    referenceInput: 'image'
                }
            }
        }
        : {
            path: '/local-image/openai/generate',
            body: {
                baseUrl: settings.localImageBaseUrl,
                path: settings.localImagePath,
                apiKey: settings.localImageApiKey,
                payload: {
                    model: companion.imageModel || 'local-image',
                    prompt,
                    ...(includeReference ? { image: references[0] } : {}),
                    ...(0, __hordeExtractPorts___________.normalizeCompanionImageParameters)(companion.imageParameters)
                }
            }
        };
    try {
        const result = await (0, __hordeExtractPorts___________.mcpBridgeRequest)(request.path, {
            method: 'POST', body: request.body, timeoutMs: 360000
        });
        if (!result.image) throw new Error('The local image engine returned no image.');
        return result.image;
    } catch (error) {
        const mayFallback = includeReference
            && options.fallbackWithoutReference !== false
            && companion.photoReferenceFallback !== false
            && !/LoadImage|reference node|reference image/i.test(String(error.message || error))
            && /image|reference|upload|input|workflow/i.test(String(error.message || error));
        if (!mayFallback) throw error;
        if (typeof options.onReferenceFallback === 'function') options.onReferenceFallback(error);
        return (0, __hordeExtractPorts___________.generateCompanionLocalPhoto)(companion, sceneDescription, {
            ...options, includeReference: false, hasReference:false, attachedReferences:[], previousPhoto:null, fallbackWithoutReference: false
        });
    }
}

async function generateCompanionPhoto(companion, sceneDescription, options = {}) {
    const comfyPlan=companion.imageSource==='comfyui'?(0, __hordeExtractPorts___________.companionComfyReferencePlan)(companion,sceneDescription,options):null;
    const selectedReferences=comfyPlan?.selected||(0, __hordeExtractPorts___________.companionPhotoReferences)(companion,sceneDescription,options);
    if(comfyPlan){
        if(typeof options.onReferenceSelection==='function')options.onReferenceSelection({attached:comfyPlan.attached,omitted:comfyPlan.omitted,capacity:comfyPlan.capacity,
            previousAttached:comfyPlan.previousAttached,identityAttached:comfyPlan.identityAttached,selectedReferences});
        options={...options,attachedReferences:selectedReferences,hasReference:comfyPlan.identityAttached,
            previousPhoto:comfyPlan.previousAttached?options.previousPhoto:null};
    }
    options={...options,referenceSources:comfyPlan?.attached||(0, __hordeExtractPorts___________.companionPhotoReferenceSources)(companion,sceneDescription,options,selectedReferences),resolvedReferences:await Promise.all(selectedReferences.map(source=>vh2PhotoData(source)))};
    // Authored starter-profile photos belong to the blueprint, not live VH2 capture.
    if (!options.vh2Capture && !options.historicalPhoto && vh2Linked(companion)) {
        throw new Error('Generate timeline photos from Live human → Media. Starter-profile photos can be generated in Edit human → Social presence.');
    }
    if(companion.imageSource==='gemini'){const result=await (0, __hordeExtractPorts___________.mcpBridgeRequest)('/google-image/generate',{method:'POST',body:{scope:'horde:'+companion.id,model:companion.imageModel,prompt:(0, __hordeExtractPorts___________.buildCompanionPhotoPrompt)(companion,sceneDescription,options),references:options.resolvedReferences},timeoutMs:200000});return result.image;}
    if (['higgsfield', 'magnific'].includes(companion.imageSource)) {
        return (0, __hordeExtractPorts___________.generateCompanionMcpPhoto)(companion, sceneDescription, options);
    }
    if (['local_image', 'comfyui'].includes(companion.imageSource)) {
        return (0, __hordeExtractPorts___________.generateCompanionLocalPhoto)(companion, sceneDescription, options);
    }
    const imageProvider = (0, __hordeExtractPorts___________.companionImageProviderId)(companion);
    if (!(0, __hordeExtractPorts___________.providerHasCredentials)(imageProvider)) {
        throw new Error(`Add a ${(0, __hordeExtractPorts___________.providerDisplayName)(imageProvider)} API key in Settings before generating photos.`);
    }
    const modelId = companion.imageModel || (0, __hordeExtractPorts___________.companionImageModelFallback)(imageProvider);
    if (imageProvider === 'horde') {
        return (0, __hordeExtractPorts___________.requestCompanionPhoto)({ model: modelId, prompt: (0, __hordeExtractPorts___________.buildCompanionPhotoPrompt)(companion, sceneDescription, options) }, imageProvider);
    }
    let modelInfo = (0, __hordeExtractPorts___________.companionImageModelInfo)(modelId);
    if (!modelInfo && imageProvider !== 'local') {
        const ranked = (0, __hordeExtractPorts___________.rankCompanionImageModels)(
            await (0, __hordeExtractPorts___________.getCompanionOutputModels)('image', false, imageProvider), imageProvider);
        __hordeExtractPorts___________.companionImageModelCatalog = ranked;
        modelInfo = ranked.find(model => model.id === modelId) || null;
    }
    const endpoints = await (0, __hordeExtractPorts___________.getCompanionImageEndpoints)(modelId, false, imageProvider);
    const endpoint = (0, __hordeExtractPorts___________.chooseCompanionImageEndpoint)(endpoints, companion, (!!companion.basePhoto || !!options.bibleReferences?.length) && options.includeReference !== false);
    const capabilities = (0, __hordeExtractPorts___________.companionImageCapabilities)(modelInfo, endpoint);
    const body = (0, __hordeExtractPorts___________.buildCompanionImageRequest)(companion, sceneDescription, {
        ...options, endpoint, capabilities, providerId: imageProvider
    });
    try {
        return await (0, __hordeExtractPorts___________.requestCompanionPhoto)(body, imageProvider);
    } catch (error) {
        const mayFallback = (error?.referencePrivacyRejected || error?.referenceTransportRejected)
            && (0, __hordeExtractPorts___________.companionPhotoReferences)(companion,sceneDescription,options).length <= (companion.basePhoto?1:0)
            && options.fallbackWithoutReference !== false
            && companion.photoReferenceFallback !== false;
        if (!mayFallback) throw error;
        if (typeof options.onReferenceFallback === 'function') options.onReferenceFallback(error);
        const fallbackEndpoint = (0, __hordeExtractPorts___________.chooseCompanionImageEndpoint)(endpoints, companion, false);
        return (0, __hordeExtractPorts___________.requestCompanionPhoto)((0, __hordeExtractPorts___________.buildCompanionImageRequest)(companion, sceneDescription, {
            ...options, includeReference: false, endpoint: fallbackEndpoint,
            capabilities: (0, __hordeExtractPorts___________.companionImageCapabilities)(modelInfo, fallbackEndpoint),
            providerId: imageProvider
        }), imageProvider);
    }
}

async function resolveCompanionSocialPhoto(companion, post) {
    if (!post?.pending || !post.scene) return;
    const flightId = `${companion.id}|social|${post.id}`;
    if ((0, __hordeExtractPorts___________.companionSocialPhotoInFlight).has(flightId)) return;
    (0, __hordeExtractPorts___________.companionSocialPhotoInFlight).add(flightId);
    const ownerKey = companion.startingSocialPosts?.includes(post) ? 'startingSocialPosts' : 'socialPosts';
    const ownerPosts = companion[ownerKey];
    const stillOwned = () => companion[ownerKey] === ownerPosts && ownerPosts?.includes(post);
    try {
        const generated = await (0, __hordeExtractPorts___________.generateCompanionPhoto)(companion, post.scene, { atMs: post.createdAt, historicalPhoto: ownerKey === 'startingSocialPosts' });
        const photo = await (0, __hordeExtractPorts___________.loadGeneratedImage)(new Image(), generated);
        if (!stillOwned()) return;
        post.photo = photo;
        post.generationError = '';
        companion.usage.photosGenerated += 1;
    } catch (error) {
        if (!stillOwned()) return;
        post.generationError = String(error.message || error).slice(0, 1000);
        console.warn('Social feed photo generation failed:', error);
    } finally {
        (0, __hordeExtractPorts___________.companionSocialPhotoInFlight).delete(flightId);
        if (!stillOwned()) return;
        post.pending = false;
        await (0, __hordeExtractPorts___________.saveState)();
        if (ownerKey === 'socialPosts' && (0, __hordeExtractPorts___________.state).activeCompanionId === companion.id) (0, __hordeExtractPorts___________.renderCompanionSocialPanel)(companion);
    }
}

function resolveCompanionPendingPhoto(companion,pendingPhoto){const key=companion.id;const prior=(0, __hordeExtractPorts___________.companionPhotoQueues).get(key)||Promise.resolve();const task=prior.catch(()=>{}).then(()=>(0, __hordeExtractPorts___________.performCompanionPendingPhoto)(companion,pendingPhoto));(0, __hordeExtractPorts___________.companionPhotoQueues).set(key,task);task.finally(()=>{if((0, __hordeExtractPorts___________.companionPhotoQueues).get(key)===task)(0, __hordeExtractPorts___________.companionPhotoQueues).delete(key);});return task;}

async function performCompanionPendingPhoto(companion, pendingPhoto) {
    if (!pendingPhoto||pendingPhoto.photo||!pendingPhoto.pending||pendingPhoto.invalidated||!(0, __hordeExtractPorts___________.getCompanionThread)(companion.id).includes(pendingPhoto)) return;
    const flightId = `${companion.id}|${pendingPhoto.id}`;
    if ((0, __hordeExtractPorts___________.companionPhotoInFlight).has(flightId)) return;
    (0, __hordeExtractPorts___________.companionPhotoInFlight).add(flightId);
    let referenceFallbackUsed = false;
    try {
        pendingPhoto.photoContext ||= (0, __hordeExtractPorts___________.companionPhotoSnapshot)(companion,pendingPhoto.scene,pendingPhoto.timestamp);
        const previousPhoto=(0, __hordeExtractPorts___________.companionPhotoPrevious)((0, __hordeExtractPorts___________.getCompanionThread)(companion.id),pendingPhoto.photoContext,companion.photoContinuityMinutes??90);
        pendingPhoto.photoContext.previousPhotoId=previousPhoto?.id||'';
        if(previousPhoto){pendingPhoto.photoContext.style=previousPhoto.photoContext.style;pendingPhoto.photoContext.direction=previousPhoto.photoContext.direction;}
        pendingPhoto.photoContext.prompt=(0, __hordeExtractPorts___________.buildCompanionPhotoPrompt)(companion,pendingPhoto.scene,{photoContext:pendingPhoto.photoContext,previousPhoto,atMs:pendingPhoto.timestamp,captureType:pendingPhoto.captureType,photographer:pendingPhoto.photographer});
        const generated = await (0, __hordeExtractPorts___________.generateCompanionPhoto)(companion, pendingPhoto.scene, {
            photoContext:pendingPhoto.photoContext,previousPhoto,
            atMs: pendingPhoto.timestamp,
            captureType: pendingPhoto.captureType,
            photographer: pendingPhoto.photographer,
            onReferenceSelection: selection => {
                pendingPhoto.referenceSelection={attached:selection.attached,omitted:selection.omitted,capacity:selection.capacity};
                if(!selection.previousAttached)pendingPhoto.photoContext.previousPhotoId='';
                pendingPhoto.photoContext.prompt=(0, __hordeExtractPorts___________.buildCompanionPhotoPrompt)(companion,pendingPhoto.scene,{photoContext:pendingPhoto.photoContext,
                    previousPhoto:selection.previousAttached?previousPhoto:null,attachedReferences:selection.selectedReferences,
                    hasReference:selection.identityAttached,atMs:pendingPhoto.timestamp,captureType:pendingPhoto.captureType,photographer:pendingPhoto.photographer});
            },
            onReferenceFallback: () => { referenceFallbackUsed = true; }
        });
        const generatedImage = await (0, __hordeExtractPorts___________.loadGeneratedImage)(new Image(), generated);
        if (pendingPhoto.invalidated || !(0, __hordeExtractPorts___________.getCompanionThread)(companion.id).includes(pendingPhoto)) return;
        pendingPhoto.photo = generatedImage;
        pendingPhoto.generationError = '';
        companion.usage.photosGenerated += 1;
        if (referenceFallbackUsed) {
            (0, __hordeExtractPorts___________.showToast)('Identity reference was blocked; photo sent from the written appearance.', 'info');
        }
    } catch (error) {
        console.error('Photo generation failed:', error);
        pendingPhoto.generationError = String(error.message || error).slice(0, 1000);
        (0, __hordeExtractPorts___________.showToast)('Photo failed to send: ' + error.message, 'error');
    } finally {
        (0, __hordeExtractPorts___________.companionPhotoInFlight).delete(flightId);
        if (pendingPhoto.invalidated || !(0, __hordeExtractPorts___________.getCompanionThread)(companion.id).includes(pendingPhoto)) return;
        pendingPhoto.pending = false;
        await (0, __hordeExtractPorts___________.saveState)();
        if ((0, __hordeExtractPorts___________.state).activeCompanionId === companion.id) (0, __hordeExtractPorts___________.renderCompanionThread)();
    }
}
return { companionPhotoCapturePlan, companionPhotoSceneOverrides, companionPhotoLocationReference, companionPhotoSnapshot, companionPhotoPrevious, companionPhotoReferences, companionPhotoReferenceSources, companionComfyReferencePlan, companionPhotoReferenceGuide, buildCompanionPhotoPrompt, buildCompanionImageRequest, companionImageErrorMessage, isCompanionReferencePrivacyError, requestCompanionPhoto, companionMcpGenerationArguments, generateCompanionMcpPhoto, generateCompanionLocalPhoto, generateCompanionPhoto, resolveCompanionSocialPhoto, resolveCompanionPendingPhoto, performCompanionPendingPhoto };
}
__hordeExtractRoot___________.HordeCompanionPhotoService = { create };
})(globalThis);
