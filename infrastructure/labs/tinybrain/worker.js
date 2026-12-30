/* The worker receives one line and a domain. No histories, providers or game objects. */
'use strict';
importScripts('engine.js?v=tb3-2');
const digest = 'd9141e4289083aed5bb58cb1bde3d4cbe21430f1fdd24520700c8fb99aaa1d10';
async function loadModel() {
    const response = await fetch('model.bin?v=' + digest.slice(0,12), { credentials: 'omit', redirect: 'error' });
    if (!response.ok) throw Error('Model unavailable');
    const bytes = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(hash, n => n.toString(16).padStart(2, '0')).join('') !== digest) throw Error('Model mismatch');
    return TinyBrainEngine.create(bytes);
}
let loading;
self.onmessage = async ({ data: { id, mode, text } }) => {
    try {
        const model = await (loading ||= loadModel());
        const result = model.classify(mode,text);
        // Names and arguments are only needed for live World grounding.
        if (mode !== 'world') result.spans = {};
        self.postMessage({ id, result });
    } catch {
        self.postMessage({ id, failed: true });
    }
};
