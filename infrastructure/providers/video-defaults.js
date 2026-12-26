const VIDEO_PROVIDER_IDS = Object.freeze(['openrouter', 'evolink', 'wavespeed', 'fal', 'hotapi']);

const VIDEO_MODEL_FALLBACKS = Object.freeze({
    openrouter: [
        { id: 'bytedance/seedance-2.0-fast', name: 'Seedance 2.0 Fast', reference: true },
        { id: 'bytedance/seedance-2.0', name: 'Seedance 2.0', reference: true },
        { id: 'minimax/hailuo-2.3', name: 'MiniMax Hailuo 2.3', reference: true },
        { id: 'klingai/kling-v3', name: 'Kling 3', reference: true }
    ],
    evolink: [
        { id: 'seedance-2.0-fast', name: 'Seedance 2.0 Fast', reference: true },
        { id: 'seedance-2.0', name: 'Seedance 2.0', reference: true },
        { id: 'seedance-1.5-pro', name: 'Seedance 1.5 Pro', reference: true }
    ],
    wavespeed: [
        { id: 'bytedance/seedance-v2.0-fast/image-to-video', name: 'Seedance 2.0 Fast · image to video', reference: true },
        { id: 'bytedance/seedance-v2.0/image-to-video', name: 'Seedance 2.0 · image to video', reference: true },
        { id: 'minimax/hailuo-2.3/image-to-video', name: 'MiniMax Hailuo 2.3 · image to video', reference: true }
    ],
    hotapi: [
        { id: 'minimax-h3-spicy', name: 'MiniMax H3 Spicy', reference: true, audio: true },
        { id: 'seedance-2.0-mini-spicy', name: 'Seedance 2.0 Mini Spicy', reference: true, audio: true },
        { id: 'seedance-2.0-fast-spicy', name: 'Seedance 2.0 Fast Spicy', reference: true, audio: true },
        { id: 'seedance-2.0-spicy', name: 'Seedance 2.0 Spicy', reference: true, audio: true },
        { id: 'seedance-2.5-spicy', name: 'Seedance 2.5 Spicy', reference: true, audio: true },
        { id: 'berry-1.0-spicy', name: 'Berry 1.0 Spicy', reference: true, audio: true },
        { id: 'berry-1.0-turbo-spicy', name: 'Berry 1.0 Turbo Spicy', reference: true, audio: true },
        { id: 'berry-1.0-pro-spicy', name: 'Berry 1.0 Pro Spicy', reference: true, audio: true },
        { id: 'berry-1.0-pro-turbo-spicy', name: 'Berry 1.0 Pro Turbo Spicy', reference: true, audio: true },
        { id: 'wan-2.7-spicy', name: 'Wan 2.7 Spicy', reference: true, audio: false },
        { id: 'wan-2.2-spicy', name: 'Wan 2.2 Spicy', reference: true, audio: false }
    ],
    fal: [
        { id: 'minimax/h3-max', name: 'MiniMax H3 Max · native dialogue', reference: true, audio: true },
        { id: 'alibaba/wan-3.0', name: 'Wan 3.0 · audio', reference: true, audio: true },
        { id: 'fal-ai/ltx-2.3/fast', name: 'LTX-2.3 Fast · audio', reference: true, audio: true },
        { id: 'alibaba/wan-3.0-prime', name: 'Wan 3.0 Prime · audio', reference: true, audio: true }
    ]
});
