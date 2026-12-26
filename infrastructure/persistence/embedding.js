/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___________) {
function create(__hordeExtractPorts___________) {
function memorySearchTerms(value) {
    return [...new Set(String(value || '').toLocaleLowerCase()
        .match(/[\p{L}\p{N}]{3,}/gu) || [])]
        .filter(word => !['the', 'and', 'that', 'this', 'with', 'from', 'have', 'your', 'what', 'when', 'where'].includes(word))
        .slice(0, 80);
}

function memoryLexicalScore(text, terms) {
    if (!terms.length) return 0;
    const lower = String(text || '').toLocaleLowerCase();
    const matches = terms.reduce((count, term) => count + (lower.includes(term) ? 1 : 0), 0);
    return Math.min(1, matches / Math.max(2, Math.min(terms.length, 8)));
}

function memoryDedupeKey(memory) {
    if (memory?.key) return `${memory.type || 'memory'}:${String(memory.key).toLocaleLowerCase()}`;
    return String(memory?.text || memory?.summary || '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 240);
}

async function getEmbedding(text, onDiagnostics = null, signal = null) {
    if (!(0, __hordeExtractPorts___________.hasEmbeddingCredentials)()) throw new Error('Embedding provider is not configured');
    const model = (0, __hordeExtractPorts___________.state).globalSettings.embeddingModel || 'openai/text-embedding-3-small';
    const provider = (0, __hordeExtractPorts___________.state).globalSettings?.embeddingBaseUrl ? 'separate embedding endpoint' : (0, __hordeExtractPorts___________.state).globalSettings?.apiProvider;
    const url = (0, __hordeExtractPorts___________.embeddingApiBase)() + '/embeddings';
    const headers = { ...(0, __hordeExtractPorts___________.embeddingAuthHeaders)(), 'Content-Type': 'application/json' };
    const startedAt = performance.now();
    let status = 0;
    let usage = null;
    let outcome = 'network_error';
    const controller = new AbortController();
    const forwardAbort = () => controller.abort(signal.reason);
    if (signal?.aborted) forwardAbort();
    else signal?.addEventListener('abort', forwardAbort, { once: true });
    const timeout = setTimeout(() => {
        const error = new Error('Embedding response did not complete within 30 seconds. Keyword memory remains available.');
        error.name = 'TimeoutError';
        error.code = 'HORDE_EMBEDDING_TIMEOUT';
        controller.abort(error);
    }, 30_000);
    try {
        const { response } = await HordeWorldModelClient.stream({ url, body: { input: text, model },
            init: { method: 'POST', headers, signal: controller.signal } });
        status = response.status;
        const raw = await HordeWorldModelClient.readText(response, controller.signal);
        let data;
        try { data = raw ? JSON.parse(raw) : {}; }
        catch (error) {
            outcome = response.ok ? 'invalid_response' : 'http_error';
            throw new Error(response.ok ? 'Embedding server returned invalid JSON'
                : raw.slice(0, 400) || response.statusText || 'Embedding failed');
        }
        usage = data?.usage || null;
        if (!response.ok) {
            outcome = 'http_error';
            throw new Error(data?.error?.message || 'Embedding failed');
        }
        if (data?.error) {
            outcome = 'provider_error';
            throw new Error(String(data.error.message || data.error || 'Embedding failed'));
        }
        const vector = data?.data?.[0]?.embedding;
        if (!Array.isArray(vector) || !vector.length) {
            outcome = 'empty_vector';
            throw new Error('Embedding server returned no vector');
        }
        if (!vector.every(value => typeof value === 'number' && Number.isFinite(value))) {
            outcome = 'invalid_vector';
            throw new Error('Embedding server returned invalid vector coordinates');
        }
        outcome = 'ok';
        return vector;
    } catch (error) {
        if (error?.code === 'HORDE_EMBEDDING_TIMEOUT') outcome = 'timeout';
        else if (signal?.aborted || error?.name === 'AbortError') outcome = 'aborted';
        else if (status >= 200 && status < 300 && outcome === 'network_error') outcome = 'invalid_response';
        throw error;
    } finally {
        clearTimeout(timeout);
        signal?.removeEventListener('abort', forwardAbort);
        if (typeof onDiagnostics === 'function') {
            try { onDiagnostics({ model, provider, status, outcome, usage, durationMs: performance.now() - startedAt }); }
            catch (error) { console.warn('Embedding diagnostics failed:', error); }
        }
    }
}

function cosineSimilarity(vecA, vecB) {
    if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) return 0;
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    return denominator ? dotProduct / denominator : 0;
}

function bumpMemoryEpoch(session) {
    if (session) session._memEpoch = (session._memEpoch || 0) + 1;
}
return { memorySearchTerms, memoryLexicalScore, memoryDedupeKey, getEmbedding, cosineSimilarity, bumpMemoryEpoch };
}
__hordeExtractRoot___________.HordeEmbeddingService = { create };
})(globalThis);
