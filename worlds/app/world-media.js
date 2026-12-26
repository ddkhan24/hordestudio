/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot________) {
function create(__hordeExtractPorts________) {
function worldPresentationForDisplay(world) {
    if (!world) return null;
    // Normalization is useful for legacy display defaults, but a view must
    // not rewrite the saved presentation or scan/filter every embedded image.
    return (0, __hordeExtractPorts________.normalizeWorldPresentation)({
        presentation: { ...(isPlainObject(world.presentation) ? world.presentation : {}) },
        mediaAssets: []
    });
}

function worldMediaAsset(world, assetId) {
    if (!world || !assetId) return null;
    // A lookup must not prune the authored media library as a side effect of
    // drawing a card, map, or transcript. Import/edit paths normalize it.
    return (Array.isArray(world.mediaAssets) ? world.mediaAssets : [])
        .find(asset => asset?.id === assetId) || null;
}

function worldMediaSource(world, assetId) {
    return (0, __hordeExtractPorts________.worldMediaAsset)(world, assetId)?.data || '';
}

function worldMediaHash(data) {
    const text = String(data || '');
    let hash = 2166136261;
    const stride = Math.max(1, Math.floor(text.length / 4096));
    for (let i = 0; i < text.length; i += stride) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return `${text.length.toString(36)}_${(hash >>> 0).toString(36)}`;
}

function addWorldMediaAsset(world, data, kind, label = '', metadata = {}) {
    (0, __hordeExtractPorts________.normalizeWorldPresentation)(world);
    const source = String(data || '');
    if (!/^data:image\/[a-z0-9.+-]+(?:;[^,]*)?,/i.test(source)) {
        throw new Error('World media must be embedded image data so exported worlds remain portable.');
    }
    if (source.length > (0, __hordeExtractPorts________.WORLD_MEDIA_ASSET_BYTES_LIMIT)) {
        throw new Error('This image is too large for a portable world asset (8 MB encoded limit).');
    }
    const hash = (0, __hordeExtractPorts________.worldMediaHash)(source);
    const existing = world.mediaAssets.find(asset => asset.hash === hash);
    if (existing) return existing.id;
    if (world.mediaAssets.length >= (0, __hordeExtractPorts________.WORLD_MEDIA_ASSET_LIMIT)) {
        throw new Error(`This world has reached the ${(0, __hordeExtractPorts________.WORLD_MEDIA_ASSET_LIMIT).toLocaleString()} media-asset limit.`);
    }
    const existingBytes = world.mediaAssets.reduce((sum, asset) => sum + String(asset.data || '').length, 0);
    if (existingBytes + source.length > 512_000_000) {
        throw new Error('This world has reached the 512 MB portable-media limit. Remove unused visuals before adding more.');
    }
    const id = `media_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    world.mediaAssets.push({
        id,
        kind: String(kind || 'image').slice(0, 80),
        label: String(label || '').slice(0, 240),
        data: source,
        hash,
        createdAt: Date.now(),
        generated: metadata.generated === true,
        model: String(metadata.model || '').slice(0, 500),
        prompt: String(metadata.prompt || '').slice(0, 8000)
    });
    if (((0, __hordeExtractPorts________.state).worlds || []).includes(world)) __hordeExtractPorts________.worldMediaDirty = true;
    return id;
}

function worldMediaReferenceIds(world) {
    const ids = new Set();
    const add = value => { if (typeof value === 'string' && value) ids.add(value); };
    add(world?.presentation?.mapSkinAssetId);
    (world?.locations || []).forEach(location => add(location?.visuals?.backgroundAssetId));
    (world?.entities || []).forEach(entity => add(entity?.visuals?.portraitAssetId));
    return ids;
}

function pruneWorldMediaAssets(world) {
    (0, __hordeExtractPorts________.normalizeWorldPresentation)(world);
    const referenced = (0, __hordeExtractPorts________.worldMediaReferenceIds)(world);
    const before = world.mediaAssets.length;
    world.mediaAssets = world.mediaAssets.filter(asset => referenced.has(asset.id));
    const removed = before - world.mediaAssets.length;
    if (removed && ((0, __hordeExtractPorts________.state).worlds || []).includes(world)) __hordeExtractPorts________.worldMediaDirty = true;
    return removed;
}

function worldMediaSummary(world) {
    (0, __hordeExtractPorts________.normalizeWorldPresentation)(world);
    const bytes = world.mediaAssets.reduce((sum, asset) => sum + String(asset.data || '').length, 0);
    return { count: world.mediaAssets.length, bytes };
}

function worldVisualProvider(world) {
    const presentation = (0, __hordeExtractPorts________.normalizeWorldPresentation)(world);
    const requested = presentation.imageProvider === 'inherit'
        ? (0, __hordeExtractPorts________.normalizedProviderId)((0, __hordeExtractPorts________.state).globalSettings.apiProvider) : presentation.imageProvider;
    if (requested === 'fal') return 'fal';
    const provider = (0, __hordeExtractPorts________.normalizedProviderId)(requested);
    return ['openrouter', 'gptproto', 'nanogpt', 'horde', 'local'].includes(provider) ? provider : 'openrouter';
}

function worldVisualModel(world, provider) {
    const authored = String((0, __hordeExtractPorts________.normalizeWorldPresentation)(world).imageModel || '').trim();
    if (provider === 'gptproto' && authored === 'google/gemini-3.1-flash-lite-image') {
        return 'gemini-3.1-flash-lite-image';
    }
    if (provider === 'openrouter' && authored === 'gemini-3.1-flash-lite-image') {
        return 'google/gemini-3.1-flash-lite-image';
    }
    return authored || (0, __hordeExtractPorts________.companionImageModelFallback)(provider);
}

async function makeWorldVisualPortable(source, maxDimension, quality) {
    let data = (0, __hordeExtractPorts________.normalizeGeneratedImageSource)(source);
    if (!data) throw new Error('The image provider returned no usable image.');
    if (!data.startsWith('data:image/')) {
        let response;
        try {
            response = await fetch(data);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            data = await (0, __hordeExtractPorts________.blobAsDataUrl)(await response.blob());
        } catch (error) {
            const stable = await (0, __hordeExtractPorts________.stabilizeGeneratedImageSource)(data);
            if (!stable.startsWith('data:image/')) {
                throw new Error('The image was generated, but its temporary URL could not be embedded. Run Horde Studio with its launcher so the secure local media bridge can stabilize provider URLs.');
            }
            data = stable;
        }
    }
    return (0, __hordeExtractPorts________.optimizeImage)(data, maxDimension, quality);
}

async function generateWorldVisual(world, prompt, { aspectRatio = '16:9', maxDimension = 1600, quality = 0.78, kind, label } = {}) {
    const presentation = (0, __hordeExtractPorts________.normalizeWorldPresentation)(world);
    const provider = (0, __hordeExtractPorts________.worldVisualProvider)(world);
    if (!['openrouter', 'gptproto', 'nanogpt', 'horde', 'fal'].includes(provider)) {
        throw new Error('Choose OpenRouter, GPTProto, NanoGPT, AI Horde or Fal under World Studio → Visuals, or upload an image manually.');
    }
    if (!(0, __hordeExtractPorts________.providerHasCredentials)(provider)) {
        throw new Error(`Add a ${(0, __hordeExtractPorts________.providerDisplayName)(provider)} API key in Settings before generating world visuals.`);
    }
    const model = (0, __hordeExtractPorts________.worldVisualModel)(world, provider);
    if (provider === 'horde') {
        const generated = await (0, __hordeExtractPorts________.requestCompanionPhoto)({ model, prompt }, provider);
        const portable = await (0, __hordeExtractPorts________.makeWorldVisualPortable)(generated, maxDimension, quality);
        return (0, __hordeExtractPorts________.addWorldMediaAsset)(world, portable, kind, label, { generated: true, model, prompt });
    }
    let modelInfo = (0, __hordeExtractPorts________.companionImageModelInfo)(model);
    if (!modelInfo) {
        const ranked = (0, __hordeExtractPorts________.rankCompanionImageModels)(await (0, __hordeExtractPorts________.getCompanionOutputModels)('image', false, provider), provider);
        __hordeExtractPorts________.companionImageModelCatalog = ranked;
        modelInfo = ranked.find(item => item.id === model) || null;
    }
    const endpoints = await (0, __hordeExtractPorts________.getCompanionImageEndpoints)(model, false, provider);
    const endpoint = (0, __hordeExtractPorts________.chooseCompanionImageEndpoint)(endpoints, { imageProviderTag: '' }, false);
    const requestConfig = {
        imageModel: model,
        imageParameters: { aspect_ratio: aspectRatio },
        imageProviderOptions: {},
        imageProviderTag: ''
    };
    const body = (0, __hordeExtractPorts________.applyCompanionImageParameters)({ model, prompt }, requestConfig,
        (0, __hordeExtractPorts________.companionImageCapabilities)(modelInfo, endpoint), endpoint);
    if (provider === 'fal') {
        body.aspect_ratio = aspectRatio;
        body.enable_safety_checker = (0, __hordeExtractPorts________.state).globalSettings.falSafetyChecker !== false;
    }
    const generated = await (0, __hordeExtractPorts________.requestCompanionPhoto)(body, provider);
    const portable = await (0, __hordeExtractPorts________.makeWorldVisualPortable)(generated, maxDimension, quality);
    return (0, __hordeExtractPorts________.addWorldMediaAsset)(world, portable, kind, label, { generated: true, model, prompt });
}

function worldVisualStylePrompt(world) {
    const presentation = (0, __hordeExtractPorts________.normalizeWorldPresentation)(world);
    const namedStyles = {
        cinematic: 'cinematic environmental concept art with believable materials and restrained dramatic lighting',
        painted_fantasy: 'richly painted fantasy illustration with cohesive brushwork and grounded detail',
        graphic_novel: 'painterly graphic-novel art with confident shapes and controlled contrast',
        sitcom_2000s: 'warm early-2000s television sitcom production design and consumer digital-camera color',
        anime_vn: 'polished cinematic anime visual-novel artwork with coherent environments and character design',
        retro_rpg: 'detailed retro role-playing game key art, clean readable silhouettes and atmospheric color',
        parchment: 'hand-inked parchment illustration with restrained pigments and cartographic texture',
        horror: 'grounded dark-horror concept art with oppressive atmosphere and readable shadow detail',
        custom: 'follow the authored art direction exactly'
    };
    return `${namedStyles[presentation.artStyle] || namedStyles.cinematic}. ${presentation.artDirection || 'Maintain one coherent visual language across this world.'}`;
}

async function generateWorldLocationBackground(world, location) {
    const prompt = `Create a wide establishing background for an interactive text RPG location.\nWorld: ${world.name}.\nWorld premise: ${world.description || 'Not specified.'}\nLocation: ${location.name}.\nVisible description: ${location.description || 'Use the location name and world premise.'}\nRegion: ${location.region || 'Not specified.'}\nArt direction: ${(0, __hordeExtractPorts________.worldVisualStylePrompt)(world)}\nShow the physical space clearly from a useful eye-level viewpoint. No text, labels, interface, frame, watermark, map markers or prominent posed characters. Do not reveal secrets or invent a story event. This is a reusable location background, not a one-time action scene.`;
    return (0, __hordeExtractPorts________.generateWorldVisual)(world, prompt, {
        aspectRatio: '16:9', maxDimension: 1600, quality: 0.78,
        kind: 'location_background', label: location.name
    });
}

async function generateWorldNpcPortrait(world, npc) {
    const prompt = `Create a square identity portrait for a persistent NPC in an interactive text RPG.\nWorld: ${world.name}.\nCharacter: ${npc.name}.\nCanonical visible appearance: ${npc.description || 'Derive a grounded appearance from the world and character name.'}\nArt direction: ${(0, __hordeExtractPorts________.worldVisualStylePrompt)(world)}\nUse only the visible description above; do not infer or depict secrets, hidden allegiances, future events or private goals. Chest-up single-character portrait, face clearly readable, neutral reusable expression, clothing appropriate to the setting. No text, border, watermark, duplicate person, glamour retouching or sexualization. Preserve distinctive physical details so this portrait can become the character identity reference later.`;
    return (0, __hordeExtractPorts________.generateWorldVisual)(world, prompt, {
        aspectRatio: '1:1', maxDimension: 768, quality: 0.82,
        kind: 'npc_portrait', label: npc.name
    });
}

async function generateWorldMapSkin(world) {
    const prompt = `Create a wide decorative background texture for the interactive map of an RPG world.\nWorld: ${world.name}.\nWorld premise: ${world.description || 'Not specified.'}\nArt direction: ${(0, __hordeExtractPorts________.worldVisualStylePrompt)(world)}\nThis image sits underneath a live semantic graph, so keep the center readable and relatively low contrast. Suggest terrain, material, borders, compass ornament or cartographic atmosphere appropriate to the world, but do not draw named locations, route lines, labels, legends, interface controls or text. No watermark. The application will place the authoritative nodes and connections on top.`;
    return (0, __hordeExtractPorts________.generateWorldVisual)(world, prompt, {
        aspectRatio: '16:9', maxDimension: 1600, quality: 0.76,
        kind: 'map_skin', label: `${world.name} map skin`
    });
}
return { worldPresentationForDisplay, worldMediaAsset, worldMediaSource, worldMediaHash, addWorldMediaAsset, worldMediaReferenceIds, pruneWorldMediaAssets, worldMediaSummary, worldVisualProvider, worldVisualModel, makeWorldVisualPortable, generateWorldVisual, worldVisualStylePrompt, generateWorldLocationBackground, generateWorldNpcPortrait, generateWorldMapSkin };
}
__hordeExtractRoot________.HordeWorldMedia = { create };
})(globalThis);
