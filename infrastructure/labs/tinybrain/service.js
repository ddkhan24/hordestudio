/* Foreground code owns the rules. This service only classifies submitted text. */
(function (root) {
'use strict';
const modes = ['world', 'chat', 'human', 'help', 'editor'];
function create(ports) {
    let scopes = new Set(), policy = 'off', worker, nextId = 0, generation = 0;
    let status = 'off', history = [], retryAt = 0;
    const jobs = new Map();
    const enabled = mode => policy !== 'off' && scopes.has(mode);
    const snapshot = () => ({ status, policy, pending: jobs.size, generation, records: history.map(r => ({ ...r })) });
    function notify() { ports.update?.(); }
    function reset(failed = false) {
        generation++;
        worker?.terminate();
        worker = null;
        for (const job of jobs.values()) {
            clearTimeout(job.timer);
            job.resolve(null);
        }
        jobs.clear();
        if (!failed) history = [];
        retryAt = failed ? Date.now() + 10000 : 0;
        status = failed ? 'unavailable' : policy === 'off' ? 'off' : 'idle';
        notify();
    }
    function configure(config) {
        const opts = config.tinyBrain3 || {};
        policy = config.enabled && config.runtime === 'tinybrain3' ? opts.policy || 'shadow' : 'off';
        scopes = new Set(modes.filter(m => opts[m] === true));
        reset();
    }
    function launch() {
        const local = worker = ports.createWorker();
        status = 'loading';
        local.onerror = local.onmessageerror = () => { if (worker === local) reset(true); };
        local.onmessage = ({ data }) => {
            if (worker !== local || !jobs.has(data?.id)) return;
            const { id, result } = data;
            if (!result || !Number.isFinite(result.score) || result.score < 0 || result.score > 1
                || !/^[a-z]{2,14}$/.test(result.label) || !result.spans) return reset(true);
            const job = jobs.get(id);
            jobs.delete(id);
            clearTimeout(job.timer);
            status = 'ready';
            // Only bounded, non-text diagnostics live past a request. Never persist them.
            const record = { mode: job.mode, label: result.label,
                ...(result.label === 'sequence' ? { count: result.steps?.length } : {}), score: Math.round(result.score * 100),
                ms: Math.round(performance.now() - job.start), outcome: result.label === 'none' ? 'abstained' : 'observed' };
            history = [record, ...history].slice(0, 20);
            job.resolve({ ...result, generation, policy, mark(outcome) {
                if (history.includes(record) && ['abstained','matched','different','unbound','grounded','review','blocked','applied','stale'].includes(outcome)) {
                    record.outcome = outcome;
                    notify();
                }
            } });
            notify();
        };
    }
    function read(mode, text) {
        if (!enabled(mode) || typeof text !== 'string' || !text.trim() || text.length > 512
            || jobs.size >= 6 || Date.now() < retryAt) return Promise.resolve(null);
        return new Promise(resolve => {
            try {
                if (!worker) launch();
                const id = ++nextId;
                const timer = setTimeout(() => { if (jobs.has(id)) reset(true); }, status === 'ready' ? 3200 : 6000);
                jobs.set(id, { mode, start: performance.now(), resolve, timer });
                worker.postMessage({ id, mode, text });
            } catch { reset(true); resolve(null); }
        });
    }
    return { configure, enabled, read, snapshot, clear: () => reset(), modes,
        current: prediction => prediction?.generation === generation,
        observe(mode,text) { if (enabled(mode)) void read(mode,text); } };
}
if (typeof module === 'object') module.exports = { create };
else root.HordeTinyBrain3 = create({
    createWorker: () => new Worker('infrastructure/labs/tinybrain/worker.js?v=tb3-2'),
    update: () => root.dispatchEvent(new Event('tinybrain-status'))
});
})(globalThis);
