const COMPANION_SLEEP_ARCHETYPES = Object.freeze(['early_riser', 'normal', 'night_owl']);

const COMPANION_REGULATION_PROFILES = Object.freeze(['steady', 'typical', 'sensitive', 'volatile']);

const COMPANION_CONFLICT_RECOVERY = Object.freeze(['quick', 'normal', 'slow', 'grudge']);

const COMPANION_ALCOHOL_PATTERNS = Object.freeze(['none', 'rare', 'social', 'frequent']);

const COMPANION_LIBIDO_BASELINES = Object.freeze(['very_low', 'low', 'moderate', 'high', 'very_high']);

const COMPANION_DESIRE_PATTERNS = Object.freeze(['spontaneous', 'responsive', 'mixed']);

const COMPANION_SEXUAL_CONFIDENCE = Object.freeze(['inhibited', 'cautious', 'natural', 'direct']);

const COMPANION_SEXUAL_RISK = Object.freeze(['low', 'moderate', 'high']);

const COMPANION_EMOTION_EXPRESSION = Object.freeze(['transparent', 'guarded', 'masked', 'performative']);

const COMPANION_RUMINATION_STYLES = Object.freeze(['low', 'normal', 'high', 'sticky']);

const COMPANION_REACTION_TIMING = Object.freeze(['immediate', 'mixed', 'delayed']);

const COMPANION_EMOTIONAL_GRANULARITY = Object.freeze(['simple', 'nuanced', 'contradictory']);

const COMPANION_EMOTION_INTENSITIES = Object.freeze({
    joy: ['serenity', 'joy', 'ecstasy'],
    trust: ['acceptance', 'trust', 'admiration'],
    fear: ['apprehension', 'fear', 'terror'],
    surprise: ['distraction', 'surprise', 'amazement'],
    sadness: ['pensiveness', 'sadness', 'grief'],
    disgust: ['boredom', 'disgust', 'loathing'],
    anger: ['annoyance', 'anger', 'rage'],
    anticipation: ['interest', 'anticipation', 'vigilance']
});

const COMPANION_EMOTION_DYADS = Object.freeze([
    ['joy', 'trust', 'love'], ['trust', 'fear', 'submission'],
    ['fear', 'surprise', 'alarm'], ['surprise', 'sadness', 'disappointment'],
    ['sadness', 'disgust', 'remorse'], ['disgust', 'anger', 'contempt'],
    ['anger', 'anticipation', 'aggressiveness'], ['anticipation', 'joy', 'optimism'],
    ['joy', 'fear', 'guilt'], ['trust', 'surprise', 'curiosity'],
    ['fear', 'sadness', 'despair'], ['surprise', 'disgust', 'unbelief'],
    ['sadness', 'anger', 'envy'], ['disgust', 'anticipation', 'cynicism'],
    ['anger', 'joy', 'pride'], ['anticipation', 'trust', 'hope']
]);

const COMPANION_PHOTO_STYLES = Object.freeze({
    realistic: Object.freeze({
        label: 'Realistic iPhone',
        description: 'Believable phone-camera realism with the small flaws real snapshots keep.',
        appendix: `Render as a real recent-generation iPhone photo, not a polished campaign image. Preserve the subject's identity and natural proportions. Use casual handheld perspective, a slightly accidental crop, ordinary available light, computational HDR with imperfect highlight recovery, realistic bloom and faint atmospheric haze around bright lights, subtle ISO luminance and chroma noise in the shadows, gentle sensor grain, mild edge sharpening halos, tiny motion softness, imperfect white balance, occasional lens smudge or flare, and restrained HEIC/JPEG compression. Keep honest skin texture, pores, flyaway hair and fabric detail; no beauty filter, plastic skin, studio lighting, cinematic color grade, perfect symmetry or professional posing.`
    }),
    illustrated: Object.freeze({
        label: 'Arcane-inspired Illustrated',
        description: 'Painterly prestige-animation rendering, composed like a candid phone snapshot.',
        appendix: `Render as an Arcane-inspired hand-painted prestige-animation illustration: expressive brushwork, sculpted features, richly textured shadows, graphic color separation, atmospheric light and a sophisticated 2D/3D painted finish. Do not copy any existing character, costume or scene. Preserve the subject's identity. The moment must still feel captured on a phone: casual handheld perspective, slightly off-center framing, an imperfect crop, natural candid body language, mild lens bloom, a hint of motion softness and subtle image compression rather than a formal concept-art composition.`
    }),
    film: Object.freeze({
        label: '35mm Film Snapshot',
        description: 'Warm analog grain, halation and imperfect exposure from a casual film camera.',
        appendix: `Render as a candid 35mm consumer-film snapshot that was developed and shared from a phone. Preserve the subject's identity. Use authentic fine grain, soft highlight halation, slight color shifts, modest contrast, imperfect exposure, occasional focus falloff, dust or a faint light leak, and natural flash or available light. Keep the composition casual and slightly off-center; avoid fashion-editorial posing, immaculate scans, heavy vintage filters or fake decorative borders.`
    }),
    instant: Object.freeze({
        label: 'Instant Camera',
        description: 'Soft, flash-lit instant-film character with tactile color and imperfect focus.',
        appendix: `Render as an authentic instant-camera photo casually photographed or scanned for a message. Preserve the subject's identity. Use close-range flash falloff or soft ambient exposure, creamy but imperfect color dyes, gently washed highlights, soft edge focus, subtle chemical texture and slight development irregularity. Keep the framing spontaneous and personal, not a styled product shot; do not add hands holding the print, captions, logos or a decorative frame unless the scene asks for them.`
    }),
    graphic_novel: Object.freeze({
        label: 'Painterly Graphic Novel',
        description: 'Expressive ink and painted color without losing the intimacy of a phone photo.',
        appendix: `Render as a mature painterly graphic-novel panel with expressive ink contours, textured color fills, selective cross-hatching and restrained print grain. Preserve the subject's recognizable identity and natural anatomy. Stage it like a candid phone photo—with handheld lens perspective, an accidental crop, ordinary lived-in lighting and unposed body language—not like a superhero cover, poster or splash page. No text, speech bubbles, panel borders or logos.`
    }),
    anime: Object.freeze({
        label: 'Cinematic Anime',
        description: 'Hand-drawn cinematic anime treatment with casual snapshot composition.',
        appendix: `Render as a high-quality hand-drawn cinematic anime still with nuanced facial acting, clean expressive linework, painted backgrounds, controlled cel shading and soft atmospheric light. Preserve the subject's defining appearance and identity. Compose it as a spontaneous phone snapshot: handheld perspective, slightly imperfect crop, casual posture, ordinary environmental lighting, gentle bloom and subtle compression. Avoid chibi proportions, glossy 3D rendering, poster composition, text or watermarks.`
    })
});

const COMPANION_PHOTO_CAPTURE_POLICIES = Object.freeze({
    auto: Object.freeze({
        label: 'Smart context',
        description: 'Chooses a front-camera, mirror, timer, group or third-person shot from who is actually present and what the scene asks for.'
    }),
    self_capture: Object.freeze({
        label: 'Self-captured only',
        description: 'They must take every photo themselves using a front camera, mirror, group selfie, timer or propped phone.'
    }),
    social: Object.freeze({
        label: 'Allow plausible photographers',
        description: 'Friends or other people who are already present may take candid and full-body photos; nobody is invented just to hold the camera.'
    }),
    scene: Object.freeze({
        label: 'Follow scene wording',
        description: 'Honors an explicitly requested camera setup whenever continuity permits it, while still preventing an invisible photographer.'
    })
});

const COMPANION_SOCIAL_CONTENT_TYPES = Object.freeze([
    'everyday', 'selfies', 'friends', 'parties', 'work_school', 'fashion', 'fitness',
    'food', 'travel', 'pets', 'hobbies', 'thirst_traps', 'swimwear', 'boudoir',
    'adult', 'thoughts', 'opinions', 'memes', 'music_media', 'promotions', 'locked_content'
]);

const COMPANION_SILENCE_STAGE_ORDER = Object.freeze(['noticed', 'concerned', 'hurt', 'detached']);

const COMPANION_SHORT_TERM_LIMIT = 24;

const COMPANION_CONSOLIDATE_CHUNK = 20;

const COMPANION_CONNECTION_LABELS = Object.freeze({
    stranger: 'strangers', dating_match: 'a new dating-app match', friend: 'friends',
    close_friend: 'close friends', coworker: 'coworkers', classmate: 'classmates',
    neighbor: 'neighbors', customer: 'a customer/service connection',
    creator_follower: 'a creator and follower', subscriber: 'a creator and paying subscriber',
    partner: 'partners', ex: 'ex-partners', family: 'family', rival: 'rivals', custom: 'a custom connection'
});

const COMPANION_CONVERSATION_SCHEMA = { type: 'object', description: 'Update the ongoing exchange, not durable biography. Preserve unanswered questions and pause/resume intentions. Empty openQuestion only when answered or intentionally dropped.',
                    properties: { followThrough:{type:'object',description:'Only when this visible reply actually addresses a listed unfinished life follow-through.',properties:{id:{type:'string'},evidence:{type:'string',description:'Exact quote from the visible reply showing it was addressed.'}},required:['id','evidence']}, giftConsent: {type:'object',description:'Only when explicitly granting or withdrawing gift permission in the visible reply; not a statement that a gift arrived.',properties:{kind:{type:'string',enum:['mail','cash']},allow:{type:'boolean'},evidence:{type:'string',description:'Exact quote from the latest perceived player message.'}},required:['kind','allow','evidence']}, choice: {type:'object', description:'Optional grounded conversational choice, consistent with the visible reply. Engine validates feasibility.', properties:{motiveId:{type:'string'},action:{type:'string',enum:['none','make_time']},evidence:{type:'string',description:'Exact short quote from the latest perceived player message.'}},required:['motiveId','action','evidence']}, reaction: { type: 'object', description: 'A temporary subjective impression, not biography or another mood delta. Only when this exchange leaves a lingering feeling.',
                            properties: { engagement: { type: 'number', minimum: 0, maximum: 100, description: 'Interest in continuing this specific exchange, not affection or agreement. Ground it in the quoted message; ordinary conversation need not score highly.' }, summary: { type: 'string' }, evidence: { type: 'string', description: 'Exact short quote from the current player message.' }, lingerMinutes: { type: 'number', minimum: 5, maximum: 360 } }, required: ['summary', 'evidence'] },
                        topic: { type: 'string' }, openQuestion: { type: 'string' }, sourceMessageId: { type: 'string' },
                        intention: { type: 'string' }, status: { type: 'string', enum: ['active', 'paused', 'closed'] },
                        resumeReason: { type: 'string' }, resumeAfter: { type: 'number', description: 'Unix milliseconds, only for an actual intention to return.' } } };

const COMPANION_SEND_PHOTO_TOOL = Object.freeze({
    type: 'function',
    function: {
        name: 'send_photo',
        description: 'Send a photo of yourself, only when a real person would actually do this right now — not on a schedule.',
        parameters: {
            type: 'object',
            properties: {
                scene: { type: 'string', description: 'Describe setting, action, expression, clothing and camera. Use readable clothing descriptions, never wardrobe IDs. Identity comes from the generation reference when present; do not restate face or body traits.' },
                caption: { type: 'string', description: 'The short text sent along with the photo, if any.' },
                capture_type: {
                    type: 'string',
                    enum: ['auto', 'front_camera_selfie', 'mirror_selfie', 'group_selfie', 'timer_or_propped', 'taken_by_someone'],
                    description: 'How the camera is physically operated. If alone, use a self-captured method.'
                },
                photographer: { type: 'string', description: 'The person actually present and holding the camera, only for taken_by_someone.' }
            },
            required: ['scene']
        }
    }
});

const COMPANION_SEND_VOICE_TOOL = Object.freeze({
    type: 'function',
    function: {
        name: 'send_voice_note',
        description: 'Send a voice note instead of, or alongside, a text reply — when something is easier said aloud than typed.',
        parameters: {
            type: 'object',
            properties: { text: { type: 'string', description: 'Exactly what you say in the voice note, written as spoken words.' } },
            required: ['text']
        }
    }
});

const COMPANION_SHARE_LINK_TOOL = Object.freeze({
    type: 'function',
    function: {
        name: 'share_link',
        description: 'Share one specific public webpage, meme, article or video URL you found and genuinely want to send.',
        parameters: {
            type: 'object',
            properties: {
                url: { type: 'string', description: 'A complete public http(s) URL.' },
                title: { type: 'string', description: 'Short human-readable title.' },
                media_type: { type: 'string', enum: ['link', 'meme', 'video', 'article'] }
            },
            required: ['url', 'title', 'media_type']
        }
    }
});

const COMPANION_SOCIAL_POST_TOOL = Object.freeze({
    type: 'function',
    function: {
        name: 'publish_social_post',
        description: 'Publish one grounded post to your persistent simulated social profile.',
        parameters: {
            type: 'object',
            properties: {
                kind: { type: 'string', enum: ['status', 'photo'] },
                category: { type: 'string', enum: COMPANION_SOCIAL_CONTENT_TYPES },
                visibility: { type: 'string', enum: ['public', 'followers', 'subscribers', 'paid'] },
                unlock_price: { type: 'number', description: 'Fictional roleplay price only when visibility is paid.' },
                text: { type: 'string', description: 'The post in your authentic voice. Concise and natural.' },
                scene: { type: 'string', description: 'For photo only: a physically plausible image-generation scene grounded in current life.' },
                reason: { type: 'string', description: 'Private factual life anchor for posting now.' }
            },
            required: ['kind', 'category', 'text', 'reason']
        }
    }
});

const COMPANION_WEB_SEARCH_TOOL = Object.freeze({
    type: 'openrouter:web_search',
    parameters: {
        engine: 'auto',
        max_results: 3,
        max_uses: 1,
        max_total_results: 3,
        max_characters: 1200
    }
});

const COMPANION_IMAGE_MODEL_FALLBACK = 'google/gemini-3.1-flash-lite-image';

const COMPANION_IMAGE_MODEL_FALLBACKS = [
    { id: 'bytedance-seed/seedream-4.5', name: 'ByteDance Seedream 4.5 (Image)' },
    { id: 'google/gemini-3.1-flash-lite-image', name: 'Google Gemini 3.1 Flash Lite (Image)' },
    { id: 'black-forest-labs/flux-1-dev', name: 'FLUX.1 Dev' },
    { id: 'black-forest-labs/flux-1-schnell', name: 'FLUX.1 Schnell' },
    { id: 'stabilityai/stable-diffusion-3.5-large', name: 'Stable Diffusion 3.5 Large' }
];

const FAL_IMAGE_MODELS = Object.freeze([
    { id: 'fal-ai/flux/schnell', name: 'FLUX.1 Schnell · fastest · $0.003/MP', architecture: { input_modalities: ['text'], output_modalities: ['image'] }, pricing: [{ billable: 'output_image', unit: 'image', cost_usd: 0.003 }] },
    { id: 'fal-ai/flux/dev/image-to-image', name: 'FLUX.1 Dev · identity/reference', architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] }, supported_parameters: { input_references: { type: 'range', min: 1, max: 1 }, aspect_ratio: { type: 'enum', values: ['1:1', '16:9', '9:16', '4:3', '3:4'] } } },
    { id: 'fal-ai/wan-25-preview/image-to-image', name: 'Wan 2.5 · reference · $0.05/image', architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] }, supported_parameters: { input_references: { type: 'range', min: 1, max: 1 }, aspect_ratio: { type: 'enum', values: ['auto', '1:1', '16:9', '9:16'] } }, pricing: [{ billable: 'output_image', unit: 'image', cost_usd: 0.05 }] }
]);

const GPTPROTO_IMAGE_MODELS = Object.freeze([
    {
        id: 'gpt-image-2', name: 'GPT Image 2',
        architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] },
        supported_parameters: {
            input_references: { type: 'range', min: 0, max: 16 },
            size: { type: 'enum', values: ['auto', '1024x1024', '1536x1024', '1024x1536', '2048x2048', '2048x1152', '3840x2160', '2160x3840'] },
            quality: { type: 'enum', values: ['auto', 'low', 'medium', 'high'] },
            background: { type: 'enum', values: ['auto', 'opaque'] },
            output_format: { type: 'enum', values: ['auto', 'png', 'jpeg', 'webp'] },
            output_compression: { type: 'range', min: 0, max: 100 }
        }
    },
    {
        id: 'gpt-image-1.5', name: 'GPT Image 1.5',
        architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] },
        supported_parameters: {
            input_references: { type: 'range', min: 0, max: 16 },
            size: { type: 'enum', values: ['auto', '256x256', '512x512', '1024x1024', '1536x1024', '1024x1536'] },
            quality: { type: 'enum', values: ['auto', 'low', 'medium', 'high'] },
            background: { type: 'enum', values: ['auto', 'opaque', 'transparent'] },
            output_format: { type: 'enum', values: ['auto', 'png', 'jpeg', 'webp'] },
            output_compression: { type: 'range', min: 0, max: 100 }
        }
    },
    {
        id: 'gpt-image-1', name: 'GPT Image 1',
        architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] },
        supported_parameters: {
            input_references: { type: 'range', min: 0, max: 16 },
            size: { type: 'enum', values: ['auto', '1024x1024', '1536x1024', '1024x1536'] },
            quality: { type: 'enum', values: ['auto', 'low', 'medium', 'high'] },
            background: { type: 'enum', values: ['auto', 'opaque', 'transparent'] },
            output_format: { type: 'enum', values: ['auto', 'png', 'jpeg', 'webp'] },
            output_compression: { type: 'range', min: 0, max: 100 }
        }
    },
    {
        id: 'grok-imagine-image', name: 'Grok Imagine Image',
        architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] },
        supported_parameters: {
            input_references: { type: 'range', min: 0, max: 1 },
            aspect_ratio: { type: 'enum', values: ['auto', '1:1', '3:4', '4:3', '9:16', '16:9', '2:3', '3:2', '9:19.5', '19.5:9', '9:20', '20:9', '1:2', '2:1'] }
        }
    },
    {
        id: 'gemini-2.5-flash-image', name: 'Gemini 2.5 Flash Image',
        architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] },
        supported_parameters: {
            input_references: { type: 'range', min: 0, max: 3 }
        }
    }
]);

const NANOGPT_SINGLE_REFERENCE_MODELS = new Set([
    'flux-dev-image-to-image', 'ghiblify', 'gemini-flash-edit', 'hidream-edit',
    'bagel', 'sdxl-arlimix-v1', 'upscaler'
]);

const NANOGPT_MULTI_REFERENCE_MODELS = new Set([
    'flux-kontext', 'flux-kontext/dev', 'gpt-4o-image', 'gpt-image-1'
]);

const COMPANION_IMAGE_PARAMETER_DEFS = Object.freeze({
    resolution: { label: 'Resolution', kind: 'select' },
    aspect_ratio: { label: 'Aspect ratio', kind: 'select' },
    size: { label: 'Output size', kind: 'select-or-text' },
    quality: { label: 'Quality', kind: 'select' },
    output_format: { label: 'Format', kind: 'select' },
    background: { label: 'Background', kind: 'select' },
    output_compression: { label: 'Compression', kind: 'number' },
    seed: { label: 'Seed', kind: 'number' }
});

const COMPANION_PHOTO_CAPTURE_TYPES = Object.freeze([
    'auto', 'front_camera_selfie', 'mirror_selfie', 'group_selfie',
    'timer_or_propped', 'taken_by_someone', 'personal_photograph'
]);

const COMPANION_TTS_MODEL_FALLBACK = 'mistralai/voxtral-mini-tts-2603';

const COMPANION_TTS_MODEL_FALLBACKS = [
    { id: 'mistralai/voxtral-mini-tts-2603', name: 'Mistral Voxtral Mini TTS' },
    { id: 'openai/gpt-4o-mini-tts-2025-12-15', name: 'OpenAI GPT-4o Mini TTS' }
];

const GPTPROTO_TTS_MODEL_FALLBACK = Object.freeze({
    id: 'gpt-4o-mini-tts',
    name: 'GPT-4o Mini TTS',
    architecture: { input_modalities: ['text'], output_modalities: ['speech'] },
    supported_voices: ['alloy'],
    supported_parameters: ['voice']
});

const NANOGPT_TTS_MODEL_FALLBACK = Object.freeze({
    id: 'Kokoro-82m',
    name: 'Kokoro 82M',
    architecture: { input_modalities: ['text'], output_modalities: ['speech'] },
    supported_voices: ['af_bella'],
    supported_parameters: ['voice', 'response_format', 'speed']
});

const LOCAL_TTS_MODEL_FALLBACK = Object.freeze({
    id: 'tts-1',
    name: 'Local TTS (default)',
    architecture: { input_modalities: ['text'], output_modalities: ['speech'] },
    supported_voices: ['alloy'],
    supported_parameters: ['voice', 'response_format', 'speed']
});

const COMPANION_TTS_PROVIDER_OPTION_DEFS = Object.freeze({
    openai: {
        instructions: { label: 'Delivery instructions', kind: 'text', placeholder: 'Warm, intimate, slightly tired…' }
    },
    azure: {
        style: { label: 'Speaking style', kind: 'text', placeholder: 'cheerful, sad, excited…' },
        styledegree: { label: 'Style intensity', kind: 'number', min: 0.01, max: 2, step: 0.05 }
    }
});

const COMPANION_MODEL_PRESETS = Object.freeze({
    natural: { temp: 0.75, topP: 1, minP: 0, topK: 0, freqPenalty: 0, presPenalty: 0, repPenalty: 1 },
    consistent: { temp: 0.45, topP: 0.9, minP: 0, topK: 40, freqPenalty: 0.05, presPenalty: 0, repPenalty: 1.05 },
    expressive: { temp: 1.05, topP: 0.95, minP: 0.02, topK: 80, freqPenalty: 0.1, presPenalty: 0.15, repPenalty: 1 },
    precise: { temp: 0.25, topP: 0.85, minP: 0, topK: 30, freqPenalty: 0, presPenalty: 0, repPenalty: 1.05 }
});

const COMPANION_PARAMETER_FIELDS = Object.freeze({
    temperature: ['cs-model-temperature', 'temp'],
    top_p: ['cs-model-top-p', 'topP'],
    min_p: ['cs-model-min-p', 'minP'],
    top_k: ['cs-model-top-k', 'topK'],
    frequency_penalty: ['cs-model-frequency-penalty', 'freqPenalty'],
    presence_penalty: ['cs-model-presence-penalty', 'presPenalty'],
    repetition_penalty: ['cs-model-repetition-penalty', 'repPenalty'],
    max_tokens: ['cs-model-max-tokens', 'maxTokens']
});

const COMPANION_MCP_PROMPT_KEYS = Object.freeze([
    'prompt', 'query', 'description', 'text_prompt', 'textPrompt', 'scene', 'instruction'
]);

const COMPANION_MCP_REFERENCE_KEYS = Object.freeze([
    'references', 'medias', 'reference_image_urls', 'image_urls', 'reference_images', 'referenceImages', 'input_images', 'inputImages',
    'reference_image', 'referenceImage', 'input_image', 'inputImage', 'image_url', 'imageUrl', 'image'
]);

const COMPANION_BUILDER_FIELDS = Object.freeze([
    'name', 'age', 'pronouns', 'appearance', 'personality', 'backstory', 'locationLabel', 'locationCountryCode', 'timezone',
    'occupation', 'socialWorld', 'textingStyle', 'conversationStyle', 'chatExamples', 'chatAvoid', 'chatLength', 'socialWritingStyle', 'socialPostingRules', 'values', 'contradictions',
    'vulnerabilities', 'relationshipStyle', 'habits', 'routine', 'privateLife',
    'relationshipContext', 'connectionType', 'connectionRole', 'playerKnowledge', 'initialMotive',
    'connectionAuthenticity', 'startingScenario', 'startingRelationship', 'sleepArchetype',
    'regulationProfile', 'conflictRecovery', 'alcoholPattern',
    'emotionExpression', 'ruminationStyle', 'reactionTiming', 'emotionalGranularity',
    'libidoEnabled', 'libidoBaseline', 'desirePattern', 'sexualConfidence',
    'sexualRiskAppetite', 'sexualInitiative', 'intimacyBoundaries', 'embodimentProfile', 'cognitionProfile', 'mindProfile'
]);

const COMPANION_EMOJI = ['😀','😂','🥹','😍','😘','😢','😭','😡','🥺','😳','😏','🙄','😴','🤔','😅','🔥','❤️','💀','👀','🙈','✨','😩','🥰','😤'];
