/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_______) {
function create(__hordeExtractPorts_______) {
function normalizeWorldLedgerEntry(value) {
    if (value === null || value === undefined) return '';
    let entry = String(value)
        .replace(/^\s*\[MEMORY\]\s*:?\s*/i, '')
        .replace(/^\s*<\/?memory>\s*/i, '')
        .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '')
        .replace(/^\s*["']|["']\s*$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!entry || /^(?:no[_\s-]?memory|none|nothing consequential)\.?$/i.test(entry)) return '';
    return entry.slice(0, 500);
}

function worldLedgerEntryKey(value) {
    return (0, __hordeExtractPorts_______.normalizeWorldLedgerEntry)(value)
        .toLocaleLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}

function appendWorldLedgerEntry(session, value) {
    if (!session) return null;
    const entry = (0, __hordeExtractPorts_______.normalizeWorldLedgerEntry)(value);
    if (!entry) return null;

    const key = (0, __hordeExtractPorts_______.worldLedgerEntryKey)(entry);
    const alreadyRecorded = String(session.ledger || '')
        .split('\n')
        .some(line => (0, __hordeExtractPorts_______.worldLedgerEntryKey)(line) === key);
    if (!alreadyRecorded) {
        const existing = String(session.ledger || '').trim();
        session.ledger = `${existing}${existing ? '\n' : ''}• ${entry}`;
        session.ledgerRevision = (Number(session.ledgerRevision) || 0) + 1;
        (0, __hordeExtractPorts_______.compactWorldLedger)(session);
    }
    return entry;
}

function compactWorldLedger(session) {
    if (!session) return;
    let lines = String(session.ledger || '').split('\n').map(line => line.trim()).filter(Boolean);
    if (lines.length <= (0, __hordeExtractPorts_______.WORLD_LEDGER_HOT_LINES) && lines.join('\n').length <= (0, __hordeExtractPorts_______.WORLD_LEDGER_HOT_CHARS)) return;
    if (!Array.isArray(session.ledgerArchive)) session.ledgerArchive = [];
    let keepFrom = Math.max(0, lines.length - (0, __hordeExtractPorts_______.WORLD_LEDGER_HOT_LINES));
    while (keepFrom < lines.length - 1 && lines.slice(keepFrom).join('\n').length > (0, __hordeExtractPorts_______.WORLD_LEDGER_HOT_CHARS)) keepFrom++;
    keepFrom = Math.max(1, keepFrom);
    const archived = lines.slice(0, keepFrom);
    session.ledger = lines.slice(keepFrom).join('\n');
    session.ledgerArchive.push({
        id: `ledger_archive_${Date.now()}_${session.ledgerArchive.length + 1}`,
        fromTurn: Math.max(1, (Number(session.turnCount) || 1) - lines.length),
        toTurn: Math.max(1, Number(session.turnCount) || 1),
        lines: archived.slice(0, 120),
        createdAt: Date.now()
    });
    session.ledgerArchive = session.ledgerArchive.slice(-120);
}

function retrieveWorldLedgerArchive(session, query, limit = 12) {
    const archives = Array.isArray(session?.ledgerArchive) ? session.ledgerArchive : [];
    if (!archives.length) return '';
    const terms = [...new Set(String(query || '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])].slice(0, 40);
    const candidates = [];
    archives.forEach((archive, archiveIndex) => {
        (Array.isArray(archive.lines) ? archive.lines : []).forEach((line, lineIndex) => {
            const lower = String(line || '').toLowerCase();
            const matches = terms.reduce((score, term) => score + (lower.includes(term) ? 1 : 0), 0);
            if (matches > 0) candidates.push({ line, matches, recency: archiveIndex * 1000 + lineIndex });
        });
    });
    return candidates.sort((a, b) => b.matches - a.matches || b.recency - a.recency)
        .slice(0, limit).map(item => item.line).join('\n').slice(0, 6000);
}

function syncCurrentWorldSnapshotLedger(session) {
    if (!session || !Array.isArray(session.history) || !session.history.length) return false;
    const message = session.history[session.history.length - 1];
    if (message?.role !== 'dm') return false;
    const patch = snapshot => {
        if (!snapshot?.session) return;
        snapshot.session.ledger = session.ledger;
        snapshot.session.ledgerRevision = session.ledgerRevision;
        snapshot.session.ledgerManualRevision = session.ledgerManualRevision;
        snapshot.session.ledgerManualOverrideText = session.ledgerManualOverrideText;
        snapshot.session.ledgerDiagnostics = (0, __hordeExtractPorts_______.safeJsonClone)(session.ledgerDiagnostics || {});
    };
    patch(message.postSnapshot);
    const currentVersion = message.currentVersion ?? ((message.versions || []).length - 1);
    if (Array.isArray(message.versionSnapshots) && currentVersion >= 0) {
        patch(message.versionSnapshots[currentVersion]);
    }
    return true;
}

function replaceWorldLedger(session, value) {
    if (!session) return false;
    const next = String(value || '').replace(/\r\n?/g, '\n').trim().slice(0, 200000);
    if (next === String(session.ledger || '').trim()) return false;
    session.ledger = next;
    session.ledgerRevision = (Number(session.ledgerRevision) || 0) + 1;
    session.ledgerManualRevision = (Number(session.ledgerManualRevision) || 0) + 1;
    session.ledgerManualOverrideText = next;
    session.ledgerDiagnostics = {
        turn: Math.max(1, parseInt(session.turnCount) || 1),
        status: 'updated',
        source: 'manual'
    };
    (0, __hordeExtractPorts_______.syncCurrentWorldSnapshotLedger)(session);
    return true;
}

function extractWorldLedgerEntry(text) {
    if (!text) return '';
    const source = String(text);
    const tagged = source.match(/\[MEMORY\]\s*:?\s*([^\r\n]+)/i)
        || source.match(/<memory>\s*([\s\S]*?)<\/memory>/i)
        || source.match(/(?:^|\n)\s*MEMORY\s*:\s*([^\r\n]+)/i);
    return tagged ? (0, __hordeExtractPorts_______.normalizeWorldLedgerEntry)(tagged[1]) : '';
}

function stripWorldLedgerDirective(text) {
    if (!text) return text;
    return String(text)
        .replace(/\s*<memory>[\s\S]*?<\/memory>\s*/gi, '\n')
        .replace(/\s*\[MEMORY\]\s*:?[^\r\n]*/gi, '')
        .replace(/(?:^|\n)\s*MEMORY\s*:\s*[^\r\n]*/gi, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function buildStructuredLedgerFallback(world, session, args = {}, questResult = {}, mechanics = {}) {
    if (!world || !session || args.ledger_update) return '';
    const facts = [];
    const names = values => [...new Set((Array.isArray(values) ? values : [])
        .map(value => String(value || '').trim())
        .filter(Boolean))];
    const npcName = ref => {
        const id = (0, __hordeExtractPorts_______.resolveNpcId)(world, ref, session);
        return world.entities.find(entity => entity.id === id)?.name || String(ref || '').trim();
    };

    const introduced = names((args.location_introduced || []).map(item => item?.name));
    if (introduced.length) facts.push(`The world gained the newly discovered location${introduced.length === 1 ? '' : 's'} ${introduced.join(', ')}`);
    if (args.label) facts.push(`The secret "${String(args.label).trim()}" was uncovered`);

    names(args.inventory_add).forEach(item => facts.push(`The player obtained ${item}`));
    names(args.inventory_remove).forEach(item => facts.push(`The player lost ${item}`));
    (Array.isArray(mechanics.transactions) ? mechanics.transactions : [])
        .filter(transaction => transaction?.success)
        .forEach(transaction => facts.push(`The player ${transaction.type === 'sell' ? 'sold' : 'bought'} ${transaction.quantity} ${transaction.item}`));
    (Array.isArray(mechanics.checks) ? mechanics.checks : [])
        .filter(check => !check?.success && check?.failureCost?.condition)
        .forEach(check => facts.push(`The player suffered ${check.failureCost.condition} after failing ${check.label}`));

    (Array.isArray(args.npc_status_changes) ? args.npc_status_changes : []).forEach(update => {
        const name = npcName(update?.npc_id);
        const status = String(update?.status || '').trim();
        if (!name || !status) return;
        facts.push(`${name} became ${status}${update.cause ? ` because ${String(update.cause).trim()}` : ''}`);
    });
    names((args.npc_introduced || []).map(item => item?.name))
        .forEach(name => facts.push(`The player encountered ${name}`));
    (Array.isArray(args.npc_goal_updates) ? args.npc_goal_updates : []).forEach(update => {
        const name = npcName(update?.npc_id);
        const goal = String(update?.goal || '').trim();
        if (name && goal) facts.push(`${name} began pursuing "${goal}"`);
    });

    (Array.isArray(args.npc_disposition_changes) ? args.npc_disposition_changes : []).forEach(update => {
        const name = npcName(update?.npc_id);
        const reason = String(update?.reason || '').trim();
        if (name && reason) facts.push(`${name}'s feelings toward the player changed because ${reason}`);
    });
    (Array.isArray(args.npc_relationship_updates) ? args.npc_relationship_updates : []).forEach(update => {
        const source = npcName(update?.source_npc_id);
        const target = npcName(update?.target_npc_id);
        const reason = String(update?.reason || '').trim();
        if (source && target && reason) facts.push(`${source} and ${target}'s relationship changed because ${reason}`);
    });

    (Array.isArray(args.quests_update) ? args.quests_update : []).forEach(update => {
        const quest = (0, __hordeExtractPorts_______.findSessionQuest)(session, update?.id, update?.title);
        if (!quest) return;
        const suppliedStatus = String(update?.status || '').trim();
        if (suppliedStatus === 'completed' || suppliedStatus === 'failed' || suppliedStatus === 'abandoned') {
            facts.push(`The quest "${quest.title}" became ${suppliedStatus}`);
        } else if (!update?.id && update?.title) {
            facts.push(`The player accepted the quest "${quest.title}"`);
        }
    });
    for (const id of questResult.completed || []) {
        const quest = (0, __hordeExtractPorts_______.findSessionQuest)(session, id);
        if (quest) facts.push(`The player completed the quest "${quest.title}"`);
    }
    for (const id of questResult.failed || []) {
        const quest = (0, __hordeExtractPorts_______.findSessionQuest)(session, id);
        if (quest) facts.push(`The player failed the quest "${quest.title}"`);
    }

    (Array.isArray(args.threads_update) ? args.threads_update : []).forEach(update => {
        if (update?.status === 'resolved' && update.text) facts.push(`The story thread "${String(update.text).trim()}" was resolved`);
    });
    (Array.isArray(args.location_state_updates) ? args.location_state_updates : []).forEach(update => {
        const location = (0, __hordeExtractPorts_______.getLocationRef)(world, update?.location_id);
        if (!location) return;
        const conditions = names([
            ...(Array.isArray(update.set_conditions) ? update.set_conditions : []),
            ...(Array.isArray(update.add_conditions) ? update.add_conditions : [])
        ].map(condition => typeof condition === 'string' ? condition : condition?.label));
        if (conditions.length) facts.push(`${location.name} came under the lasting condition${conditions.length === 1 ? '' : 's'} ${conditions.join(', ')}`);
    });
    (Array.isArray(args.faction_updates) ? args.faction_updates : []).forEach(update => {
        const faction = String(update?.name || update?.id || '').trim();
        if (!faction) return;
        if (['defeated', 'disbanded'].includes(update.status)) facts.push(`${faction} was ${update.status}`);
        else if (update.goal) facts.push(`${faction} committed to the goal "${String(update.goal).trim()}"`);
    });
    names((args.world_events || []).map(event => event?.title))
        .forEach(title => facts.push(`The future event "${title}" was set in motion`));

    const uniqueFacts = [...new Map(facts.map(fact => [(0, __hordeExtractPorts_______.worldLedgerEntryKey)(fact), fact])).values()];
    if (!uniqueFacts.length) return '';
    const summary = uniqueFacts.slice(0, 3).join('; ');
    return `${summary.replace(/[.;]\s*$/, '')}.`;
}

function buildLocalNarrativeLedgerFallback(userInput, narrative) {
    const strippedDirective = (0, __hordeExtractPorts_______.stripWorldLedgerDirective)(String(narrative || ''));
    const source = (typeof (0, __hordeExtractPorts_______.stripSpokenDialogue) === 'function' ? (0, __hordeExtractPorts_______.stripSpokenDialogue)(strippedDirective) : strippedDirective)
        .replace(/<details[\s\S]*?<\/details>/gi, ' ')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/[*_~#>`]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!source) return '';

    const decisivePatterns = [
        { score: 12, pattern: /\b(?:died|is dead|was killed|was slain|has fallen|permanently departed|left (?:the \w+\s+)?forever)\b/i },
        { score: 11, pattern: /\b(?:was destroyed|collapsed|burned down|was shattered|was sealed|was opened|was conquered|was liberated)\b/i },
        { score: 10, pattern: /\b(?:obtained|acquired|received|claimed|recovered|lost|surrendered|gave away|spent|sold|bought)\b/i },
        { score: 10, pattern: /\b(?:accepted|completed|failed|abandoned)\b.{0,50}\b(?:quest|mission|task|oath|contract)\b|\b(?:quest|mission|task|oath|contract)\b.{0,50}\b(?:accepted|completed|failed|abandoned)\b/i },
        { score: 9, pattern: /\b(?:discovered|uncovered|revealed|learned|confirmed|exposed)\b/i },
        { score: 8, pattern: /\b(?:promised|swore|pledged|joined|betrayed|forgave|rescued|freed|arrested|banished)\b/i },
        { score: 7, pattern: /\b(?:became allies|became enemies|fell in love|ended their alliance|took control|declared war|made peace)\b/i }
    ];
    const uncertain = /\b(?:almost|nearly|tries?|attempts?|might|may|could|would|perhaps|maybe|rumou?r|seems?|appears?|if|unless|claims?|claimed|says?|said|alleges?|alleged|lies?|lied|according to|supposedly|reportedly|believes?|suspects?)\b/i;
    const negativeOutcome = /\b(?:not|never|didn'?t|doesn'?t|hasn'?t|hadn'?t|failed to)\b.{0,45}\b(?:die|dead|killed|slain|destroyed|collapsed|obtained|acquired|received|lost|accepted|completed|discovered|revealed|promised|joined|betrayed|rescued|freed|arrested)\b/i;
    const candidates = (source.match(/[^.!?\n]+[.!?]?/g) || [])
        .map(sentence => sentence.trim())
        .filter(sentence => sentence.length >= 12 && sentence.length <= 420 && !sentence.endsWith('?'))
        .map((sentence, index) => {
            if (uncertain.test(sentence) || negativeOutcome.test(sentence)) return null;
            let score = 0;
            decisivePatterns.forEach(rule => {
                if (rule.pattern.test(sentence)) score = Math.max(score, rule.score);
            });
            if (!score) return null;
            if (/\b(?:the player|you|your)\b/i.test(sentence)) score += 1;
            return { sentence, score, index };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score || a.index - b.index);
    if (!candidates.length) return '';

    let entry = candidates[0].sentence
        .replace(/^(?:meanwhile|afterward|finally|then)[,:]?\s*/i, '')
        .replace(/^you\b/i, 'The player')
        .replace(/^your character\b/i, 'The player')
        .replace(/\s+/g, ' ')
        .trim();
    if (!/[.!?]$/.test(entry)) entry += '.';
    return (0, __hordeExtractPorts_______.normalizeWorldLedgerEntry)(entry);
}

async function recoverWorldLedgerEntry(modelId, userInput, narrative, signal, onDiagnostics = null) {
    if (!narrative || !String(narrative).trim()) return '';
    const startedAt = performance.now();
    let status = 0;
    let usage = null;
    let outcome = 'network_error';
    try {
        const response = await fetch((0, __hordeExtractPorts_______.apiBase)() + '/chat/completions', {
            method: 'POST',
            signal,
            headers: {
                ...(0, __hordeExtractPorts_______.authHeaders)(),
                'Content-Type': 'application/json',
                ...(0, __hordeExtractPorts_______.attributionHeaders)()
            },
            body: JSON.stringify({
                model: modelId,
                stream: false,
                temperature: 0,
                // Reasoning models spend this budget on hidden thinking before
                // emitting a single visible token. At 120 they return empty
                // content every time, which silently killed the chronicle.
                max_tokens: 900,
                messages: (0, __hordeExtractPorts_______.sanitizeMessagesForProvider)([
                    {
                        role: 'system',
                        content: 'You maintain a fictional world chronicle. Return exactly NO_MEMORY for description, repetition, small talk, or ordinary movement between known places. Otherwise return one concise factual sentence (max 35 words) only when canon permanently changed: a major choice, new discovery, promise, relationship shift, item gained/lost, quest change, lasting world condition, or death/departure. Never invent details.'
                    },
                    {
                        role: 'user',
                        content: `PLAYER ACTION:\n${String(userInput || '(continued scene)').slice(0, 1200)}\n\nDM OUTCOME:\n${String(narrative).slice(0, 4000)}`
                    }
                ])
            })
        });
        status = response.status;
        if (!response.ok) {
            outcome = 'http_error';
            console.warn(`Horde Engine: Chronicle classifier unavailable (${response.status}); using local recovery.`);
            return '';
        }
        const data = await response.json();
        usage = data.usage || null;
        outcome = 'ok';
        const message = data.choices?.[0]?.message;
        let result = message?.content || '';
        if (Array.isArray(result)) result = result.map(part => part?.text || '').join(' ');
        result = String(result).trim();
        if (!result) {
            outcome = 'empty_output';
            // Content empty but the model clearly worked: it spent the whole
            // budget reasoning. Say so rather than failing invisibly.
            console.warn(`Horde Engine: chronicle classifier returned no content${
                message?.reasoning ? ' (budget consumed by hidden reasoning — raise max_tokens)' : ''
            }; falling back to local recovery.`);
            return '';
        }
        // Strip visible chain-of-thought wrappers before reading the verdict.
        result = result.replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, '').trim();
        if (/^NO[_\s-]?MEMORY\b/i.test(result)) return '';
        return (0, __hordeExtractPorts_______.extractWorldLedgerEntry)(result) || (0, __hordeExtractPorts_______.normalizeWorldLedgerEntry)(result.split('\n').find(Boolean) || '');
    } catch (err) {
        outcome = err?.name === 'AbortError' ? 'aborted'
            : status >= 200 && status < 300 ? 'invalid_response' : 'network_error';
        if (err?.name !== 'AbortError') console.warn('Horde Engine: Chronicle recovery failed', err);
        return '';
    } finally {
        if (typeof onDiagnostics === 'function') onDiagnostics({ startedAt, status, usage, outcome });
    }
}
return { normalizeWorldLedgerEntry, worldLedgerEntryKey, appendWorldLedgerEntry, compactWorldLedger, retrieveWorldLedgerArchive, syncCurrentWorldSnapshotLedger, replaceWorldLedger, extractWorldLedgerEntry, stripWorldLedgerDirective, buildStructuredLedgerFallback, buildLocalNarrativeLedgerFallback, recoverWorldLedgerEntry };
}
__hordeExtractRoot_______.HordeWorldLedger = { create };
})(globalThis);
