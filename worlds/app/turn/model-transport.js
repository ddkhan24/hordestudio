/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot) {
function create(__hordeExtractPorts) {
function worldContinuationMessages(messages, playerInput, providerId = (0, __hordeExtractPorts.state).globalSettings.apiProvider) {
    const action = String(playerInput || '').trim();
    if (!action) return (0, __hordeExtractPorts.sanitizeMessagesForProvider)(messages, providerId);
    const current = messages.findLastIndex(message => message.role === 'user'
        && typeof message.content === 'string' && message.content.trim() === action);
    if (current < 0) throw new Error('The current player action is missing from the World prompt. No model request was sent.');
    const context = messages.filter((_, index) => index !== current)
        .map(message => message.role === 'system'
            ? { ...message, content: (0, __hordeExtractPorts.worldControlWithoutCurrentAction)(message.content, action) }
            : message);
    const prepared = (0, __hordeExtractPorts.sanitizeMessagesForProvider)(context, providerId).map(message => ({ ...message }));
    if ((0, __hordeExtractPorts.normalizedProviderId)(providerId) === 'local' && prepared.at(-1)?.role === 'user')
        prepared.push({ role: 'assistant', content: '(Scene context received.)' });
    prepared.push({ role: 'user', content: action });
    return prepared;
}

function worldControlWithoutCurrentAction(content, playerInput) {
    const action = String(playerInput || '').trim();
    if (!action) return String(content || '');
    let result = String(content || '');
    for (const copy of [JSON.stringify(action), action]) {
        if (copy.length >= 24) result = result.split(copy).join('[current player message]');
    }
    return result;
}

function worldPlayerEchoPrefix(text, playerInput) {
    const action = String(playerInput || '').trim();
    const output = String(text || '');
    const words = action.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
    // Short or generic replies, especially NPC quotations, are ambiguous.
    if (action.length < 55 || words.length < 10) return 0;
    const leading = output.match(/^\s*/)?.[0].length || 0;
    const body = output.slice(leading);
    // A named speaker quoting the player is dialogue, not a narrator preamble.
    if (/^[^\n:]{1,80}:\s*["“„]/u.test(body)) return 0;
    if (body.startsWith(action) && (!body[action.length] || /[\s\p{P}]/u.test(body[action.length])))
        return leading + action.length;
    const outputWords = [...body.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)];
    let matched = 0;
    while (matched < words.length && matched < outputWords.length
        && words[matched].toLocaleLowerCase() === outputWords[matched][0].toLocaleLowerCase()) matched++;
    if (matched < 10 || matched < Math.ceil(words.length * 0.8)) return 0;
    const end = outputWords[matched - 1].index + outputWords[matched - 1][0].length;
    // Near-verbatim cleanup only at a sentence/paragraph boundary. Never cut
    // into a continuing NPC response or an unfinished action clause.
    const remainder = body.slice(end);
    return /^(?:[\s\p{P}]*[.!?。！？]|\s*\n)/u.test(remainder) || !remainder.trim()
        ? leading + end : 0;
}

function stripWorldPlayerEchoPrefix(text, playerInput) {
    const end = (0, __hordeExtractPorts.worldPlayerEchoPrefix)(text, playerInput);
    if (!end) return String(text || '');
    const rest = String(text).slice(end).replace(/^[\s.!?。！？—–:;]+/u, '').trimStart();
    return rest || String(text || '');
}

function worldStreamingPlayerEcho(text, playerInput) {
    const action = String(playerInput || '').trim();
    const output = String(text || '').trimStart();
    const inputWords = action.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
    if (action.length < 55 || inputWords.length < 10 || output.length < 55
        || /^[^\n:]{1,80}:\s*["“„]/u.test(output)) return false;
    const outputWords = [...output.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)];
    if (outputWords.length < 10) return false;
    return inputWords.slice(0, 10).every((word, index) =>
        word.toLocaleLowerCase() === outputWords[index][0].toLocaleLowerCase())
        && outputWords[9].index + outputWords[9][0].length >= 45;
}

function worldPlayerEchoProbePending(text, playerInput) {
    const action = String(playerInput || '').trim();
    const inputWords = action.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
    if (action.length < 55 || inputWords.length < 10) return false;
    const output = String(text || '').trimStart();
    if (/^[^\n:]{1,80}:\s*["“„]/u.test(output)) return false;
    const words = output.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
    if (words.length >= 10) return false;
    return words.every((word, index) => index === words.length - 1
        ? inputWords[index].toLocaleLowerCase().startsWith(word.toLocaleLowerCase())
        : inputWords[index].toLocaleLowerCase() === word.toLocaleLowerCase());
}

function extractInlineWorldStatePayload(text) {
    const source = String(text || '');
    if (!source) return null;
    const hasEngineKey = value => value && typeof value === 'object' && !Array.isArray(value)
        && (0, __hordeExtractPorts.ENGINE_STATE_KEYS).some(key => Object.prototype.hasOwnProperty.call(value, key));

    // The explicit channel opened for models that never emit tool calls. It is
    // unambiguous, so it wins over anything found loose in the prose.
    const tagged = source.match(/<world_state_json>\s*([\s\S]*?)\s*<\/world_state_json>/i);
    if (tagged) {
        const parsed = (0, __hordeExtractPorts.safeParseJSONRepair)(tagged[1]);
        if (hasEngineKey(parsed)) return parsed;
    }

    // Walk every '{' and take the first balanced object that parses and carries
    // engine keys. String-aware so braces inside prose values don't derail it.
    for (let start = source.indexOf('{'); start >= 0; start = source.indexOf('{', start + 1)) {
        let depth = 0;
        let quote = null;
        let escaped = false;
        for (let i = start; i < source.length; i++) {
            const char = source[i];
            if (quote) {
                if (escaped) escaped = false;
                else if (char === '\\') escaped = true;
                else if (char === quote) quote = null;
                continue;
            }
            if (char === '"' || char === "'") { quote = char; continue; }
            if (char === '{') depth++;
            else if (char === '}' && --depth === 0) {
                const candidate = source.slice(start, i + 1);
                try {
                    const parsed = (0, __hordeExtractPorts.safeParseJSONRepair)(candidate);
                    if (!parsed) throw new Error('Not JSON');
                    if (hasEngineKey(parsed)) return parsed;
                    // Providers sometimes wrap it: {"name":"update_world_state","arguments":{...}}
                    const nested = parsed?.arguments ?? parsed?.parameters ?? parsed?.args;
                    if (typeof nested === 'string') {
                        const inner = (0, __hordeExtractPorts.safeParseJSONRepair)(nested);
                        if (hasEngineKey(inner)) return inner;
                    } else if (hasEngineKey(nested)) {
                        return nested;
                    }
                } catch (error) { /* not valid JSON — keep scanning */ }
                break;
            }
        }
    }
    return null;
}

function accumulateWorldToolCall(streamedToolCalls, tc) {
    if (!tc || typeof tc !== 'object') return;
    let key = (Number.isInteger(tc.index) || typeof tc.index === 'string'
        && /^(?:0|[1-9]\d*)$/.test(tc.index)) ? `index:${Number(tc.index)}` : '';
    if (!key && tc.id) {
        const existingById = [...streamedToolCalls.entries()].find(([, call]) => call.id === tc.id);
        key = existingById?.[0] || `id:${tc.id}`;
    }
    if (!key) {
        const calls = [...streamedToolCalls.entries()];
        if (calls.length === 1) key = calls[0][0];
        else {
            const name = String(tc.function?.name || '');
            const compatible = calls.filter(([, call]) => !name || !call.function.name || call.function.name === name);
            key = compatible.length === 1 ? compatible[0][0] : `anonymous:${streamedToolCalls.size}`;
        }
    }
    const existing = streamedToolCalls.get(key) || {
        id: tc.id || `call_${streamedToolCalls.size + 1}`,
        type: 'function',
        function: { name: '', arguments: '' }
    };
    if (tc.id) existing.id = tc.id;
    if (tc.function?.name) {
        const name = String(tc.function.name);
        if (!existing.function.name || name.startsWith(existing.function.name)) existing.function.name = name;
        else if (existing.function.name !== name) existing.function.name += name;
    }
    if (tc.function?.arguments !== undefined && tc.function?.arguments !== null) {
        const fragment = typeof tc.function.arguments === 'string'
            ? tc.function.arguments : JSON.stringify(tc.function.arguments);
        // Some OpenAI-compatible providers resend the entire arguments object
        // on every delta instead of sending fragments. Prefer the complete
        // object rather than producing `{"x":1}{"x":1}`.
        const completeObject = value => {
            try { const parsed = JSON.parse(value); return parsed && typeof parsed === 'object' && !Array.isArray(parsed); }
            catch { return false; }
        };
        if (fragment && existing.function.arguments && completeObject(fragment)
            && (fragment.startsWith(existing.function.arguments) || completeObject(existing.function.arguments))) {
            existing.function.arguments = fragment;
        } else if (fragment) {
            existing.function.arguments = HordeWorldModelClient.mergeStreamText(
                existing.function.arguments, fragment);
        }
    }
    streamedToolCalls.set(key, existing);
}

function parseWorldToolArguments(raw) {
    let parsed = raw && typeof raw === 'object' ? raw : (0, __hordeExtractPorts.safeParseJSONRepair)(raw || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Tool arguments were not a valid JSON object.');
    }
    const nested = parsed.arguments ?? parsed.parameters ?? parsed.args;
    if (!(0, __hordeExtractPorts.ENGINE_STATE_KEYS).some(key => Object.prototype.hasOwnProperty.call(parsed, key)) && nested) {
        const unwrapped = typeof nested === 'string' ? (0, __hordeExtractPorts.safeParseJSONRepair)(nested) : nested;
        if (unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)) parsed = unwrapped;
    }
    return parsed;
}

function worldReportedModelUsage(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const count = value => value == null || value === '' ? null
        : Number.isFinite(Number(value)) && Number(value) >= 0 ? Math.round(Number(value)) : null;
    const dollars = value => value == null || value === '' ? null
        : Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
    const input = count(raw.prompt_tokens ?? raw.input_tokens);
    const output = count(raw.completion_tokens ?? raw.output_tokens);
    const total = count(raw.total_tokens);
    const costUsd = dollars(raw.cost ?? raw.total_cost ?? raw.cost_usd);
    return [input, output, total, costUsd].some(value => value !== null)
        ? { input, output, total, costUsd } : null;
}

function recordWorldModelAttempt(world, sess, detail, persist = false) {
    if (!world || !sess || !detail) return null;
    const usage = (0, __hordeExtractPorts.worldReportedModelUsage)(detail.usage);
    const status = Number(detail.status) || 0;
    const entry = {
        at: Date.now(),
        kind: String(detail.kind || 'model call').slice(0, 80),
        provider: String(detail.provider || (0, __hordeExtractPorts.state).globalSettings?.apiProvider || 'unknown').slice(0, 40),
        model: String(detail.model || '').slice(0, 150),
        status,
        outcome: String(detail.outcome || (status >= 200 && status < 300 ? 'response' : status ? 'http_error' : 'network_error')).slice(0, 40),
        durationMs: Math.max(0, Math.round(Number(detail.durationMs) || 0)),
        background: detail.background === true,
        billing: detail.billing === 'local' ? 'local' : 'unknown',
        turn: Math.max(0, Number(detail.turn ?? sess.turnCount) || 0),
        attemptId: detail.attemptId || null,
        retryOfAttemptId: detail.retryOfAttemptId || null,
        turnId: detail.turnId || (detail.background
            ? [...(sess.worldTurnReceipts || [])].reverse().find(item =>
                Number(item.turn ?? item.audit?.turn) === Number(detail.turn ?? sess.turnCount))?.receipt?.turn_id || null
            : null),
        sessionId: sess.id || null,
        usage
    };
    const attempts = Array.isArray(sess.worldModelAttempts) ? sess.worldModelAttempts : [];
    attempts.push(entry);
    if (attempts.length > (0, __hordeExtractPorts.WORLD_MODEL_ATTEMPT_LIMIT)) attempts.splice(0, attempts.length - (0, __hordeExtractPorts.WORLD_MODEL_ATTEMPT_LIMIT));
    sess.worldModelAttempts = attempts;
    const totals = sess.worldModelTotals && typeof sess.worldModelTotals === 'object'
        ? sess.worldModelTotals : {
            attempts: 0, foreground: 0, background: 0, local: 0,
            reportedInputTokens: 0, reportedOutputTokens: 0, reportedCostUsd: 0,
            unpricedProviderAttempts: 0, usageUnknownAttempts: 0
        };
    totals.attempts = (Number(totals.attempts) || 0) + 1;
    totals[entry.background ? 'background' : 'foreground'] =
        (Number(totals[entry.background ? 'background' : 'foreground']) || 0) + 1;
    if (entry.billing === 'local') totals.local = (Number(totals.local) || 0) + 1;
    else if (usage?.costUsd == null) totals.unpricedProviderAttempts = (Number(totals.unpricedProviderAttempts) || 0) + 1;
    else totals.reportedCostUsd = (Number(totals.reportedCostUsd) || 0) + usage.costUsd;
    if (usage?.input != null) totals.reportedInputTokens = (Number(totals.reportedInputTokens) || 0) + usage.input;
    if (usage?.output != null) totals.reportedOutputTokens = (Number(totals.reportedOutputTokens) || 0) + usage.output;
    if (!usage || [usage.input, usage.output, usage.total].every(value => value == null)) {
        totals.usageUnknownAttempts = (Number(totals.usageUnknownAttempts) || 0) + 1;
    }
    sess.worldModelTotals = totals;
    if (persist) (0, __hordeExtractPorts.saveWorldsState)({ worldId: world.id })
        .catch(error => console.warn('World model diagnostic save failed:', error));
    return entry;
}

function recordWorldEmbeddingAttempt(world, sess, kind, diagnostic) {
    if (!diagnostic) return;
    (0, __hordeExtractPorts.recordWorldModelAttempt)(world, sess, {
        kind, provider: diagnostic.provider || (0, __hordeExtractPorts.state).globalSettings?.apiProvider,
        model: diagnostic.model, status: diagnostic.status,
        outcome: diagnostic.outcome,
        durationMs: diagnostic.durationMs, usage: diagnostic.usage,
        background: kind !== 'semanticSearch'
    }, true);
}

function recordWorldLabsResult(world, sess, kind, result, background = false) {
    if (!result || result.skipped || result.source === 'cache') return;
    const settings = window.HordeLabs?.currentConfig?.() || {};
    const runtime = String(settings.runtime || 'unknown');
    (0, __hordeExtractPorts.recordWorldModelAttempt)(world, sess, {
        kind, provider: `Labs ${runtime}`, model: settings.model || runtime,
        status: 0, outcome: result.ok ? 'ok' : 'failed',
        durationMs: result.latencyMs, background,
        billing: ['needle', 'embedded'].includes(runtime) ? 'local' : 'unknown'
    }, background);
}

async function fetchWorldObservedJSON(world, sess, kind, body, options = {}, background = true,
    turnBinding = null) {
    const provider = (0, __hordeExtractPorts.state).globalSettings?.apiProvider || 'unknown';
    let entry = null;
    const result = await HordeWorldModelClient.json({
        url: (0, __hordeExtractPorts.apiBase)() + '/chat/completions', body, init: options,
        onSettled: detail => {
        entry = (0, __hordeExtractPorts.recordWorldModelAttempt)(world, sess, {
            kind, provider, model: body?.model, status: detail.status,
            outcome: detail.outcome, durationMs: detail.durationMs,
            usage: detail.usage, background,
            turn: turnBinding?.turn, turnId: turnBinding?.turnId
        }, true);
        }
    });
    return { ...result, diagnostic: () => entry };
}
return { worldContinuationMessages, worldControlWithoutCurrentAction, worldPlayerEchoPrefix, stripWorldPlayerEchoPrefix, worldStreamingPlayerEcho, worldPlayerEchoProbePending, extractInlineWorldStatePayload, accumulateWorldToolCall, parseWorldToolArguments, worldReportedModelUsage, recordWorldModelAttempt, recordWorldEmbeddingAttempt, recordWorldLabsResult, fetchWorldObservedJSON };
}
__hordeExtractRoot.HordeWorldModelTransport = { create };
})(globalThis);
