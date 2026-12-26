/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot______) {
function create(__hordeExtractPorts______) {
function upsertCompanionMemory(companion, raw) {
    const candidate = (0, __hordeExtractPorts______.normalizeCompanionMemoryEntry)(raw);
    if (!candidate.text) return null;
    const memories = companion.memory.longTerm;
    let existing = candidate.supersedes ? memories.find(item => item.id === candidate.supersedes) : null;
    if (existing) {
        existing.status = 'superseded';
        existing.updatedAt = candidate.updatedAt;
    }
    existing = memories.find(item => item.status === 'active'
        && item.semanticKey && item.semanticKey === candidate.semanticKey
        && item.subject === candidate.subject);
    if (existing) {
        existing.weight = Math.max(existing.weight, candidate.weight);
        existing.certainty = Math.max(existing.certainty, candidate.certainty);
        existing.sourceMessageIds = [...new Set([...existing.sourceMessageIds, ...candidate.sourceMessageIds])].slice(-20);
        existing.updatedAt = Math.max(existing.updatedAt, candidate.updatedAt);
        return existing;
    }
    memories.push(candidate);
    // Keep tombstones and superseded claims for audit/reversal. Active memory
    // sorts first so historical provenance can never evict facts still in use.
    companion.memory.longTerm = memories.sort((left, right) =>
        Number(right.status === 'active') - Number(left.status === 'active')
        || (right.weight - left.weight)
        || (right.updatedAt - left.updatedAt)).slice(0, 200);
    return candidate;
}

function consolidateCompanionMemory(companion, messages) {
    const total = messages.length;
    if (total - companion.memory.consolidatedThroughIndex < (0, __hordeExtractPorts______.COMPANION_SHORT_TERM_LIMIT) + (0, __hordeExtractPorts______.COMPANION_CONSOLIDATE_CHUNK)) {
        return 0;
    }
    const chunkEnd = total - (0, __hordeExtractPorts______.COMPANION_SHORT_TERM_LIMIT);
    const chunk = messages.slice(companion.memory.consolidatedThroughIndex, chunkEnd);
    let added = 0;
    chunk.forEach(message => {
        if (message.type !== 'text' || message.role !== 'user') return;
        const text = message.text.trim();
        if (text.length < 8 || text.length > 500 || /\?$/.test(text)) return;
        if (!/\b(?:i am|i'm|i live|i work|i study|i like|i love|i hate|i prefer|my (?:name|birthday|job|family|favorite)|remember that)\b/i.test(text)) return;
        if ((0, __hordeExtractPorts______.upsertCompanionMemory)(companion, {
            text: `The player stated: ${text}`.slice(0, 500), kind: 'claim',
            source: 'player_statement', subject: 'player', certainty: 82,
            sourceMessageIds: [message.id], weight: 46, createdAt: message.timestamp
        })) added++;
    });
    companion.memory.consolidatedThroughIndex = chunkEnd;
    return added;
}

async function applyCompanionLabsMemoryGate(companion, userMessage, replyMessages, nowMs = Date.now()) {
    const exchange = [userMessage, ...(Array.isArray(replyMessages) ? replyMessages : [])]
        .filter(Boolean).map(message => `${message.role === 'companion' ? companion.name : 'Player'}: ${message.type === 'photo'
            ? `[photo] ${message.text || message.mediaDescription || ''}`
            : message.type === 'voice' ? `[voice note] ${message.text || message.mediaDescription || ''}`
            : message.text || ''}`).join('\n').slice(0, 4200);
    if (!exchange.trim()) return null;
    const owner = (0, __hordeExtractPorts______.getActiveCompanionTimeline)(companion.id);
    const revision = companionContinuity(companion).revision;
    const result = await (0, __hordeExtractPorts______.labsProposal)('memory_gate', {
        text: exchange,
        message: exchange,
        allowedSubjectIds: ['player', companion.id],
        allowedWitnessIds: ['player', companion.id]
    }, 'humans', { priority: 70 });
    if ((0, __hordeExtractPorts______.getActiveCompanionTimeline)(companion.id) !== owner || companionContinuity(companion).revision !== revision) return null;
    const candidate = result?.candidate;
    if (!candidate || candidate.memoryClass === 'discard' || !String(candidate.factualSentence || '').trim()) return result;
    const text = String(candidate.factualSentence).trim().slice(0, 500);
    (0, __hordeExtractPorts______.upsertCompanionMemory)(companion, {
        text,
        kind: ['preference', 'milestone'].includes(candidate.kind) ? candidate.kind : 'observation',
        source: 'observed_behavior', subject: 'player', certainty: candidate.confidence * 100 || 70,
        sourceMessageIds: [userMessage?.id, ...(replyMessages || []).map(message => message.id)].filter(Boolean),
        weight: candidate.memoryClass === 'durable'
            ? 55 + (Number(candidate.emotionalWeight) || 0) * 10
            : 35 + (Number(candidate.novelty) || 0) * 6,
        createdAt: nowMs
    });
    return result;
}
return { upsertCompanionMemory, consolidateCompanionMemory, applyCompanionLabsMemoryGate };
}
__hordeExtractRoot______.HordeCompanionMemory = { create };
})(globalThis);
