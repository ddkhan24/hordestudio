/* Pure context selection. No providers, persistence, or state mutation. */
(function(root) {
'use strict';
function history(options) {
    const messages = [];
    if (options.maxTurns !== undefined) return recentHistory(options);
    let remaining = options.budget, latestStateKept = false, count = 0;
    for (let i = options.start; i >= 0 && count < 160; i--) {
        const m = options.history[i];
        // Failed UI notices and their abandoned requests are not story canon.
        // Keep the current action, but do not teach the narrator to roleplay
        // previous repair errors or answer an abandoned request again.
        if (m.stateSource === 'frozen_no_receipt') continue;
        if (i !== options.start && m.role === 'user'
            && options.history[i + 1]?.stateSource === 'frozen_no_receipt') continue;
        let content = options.text(m);
        if (!content) continue;
        const current = i === options.start && m.role === 'user';
        if (m.role === 'dm' && options.prepare) {
            const hasState = /<internal_states\b/i.test(content);
            content = options.prepare(content, !latestStateKept);
            if (hasState) latestStateKept = true;
        }
        if (!content) continue;
        if (!current && m.location && m.location !== options.location) {
            const name = options.locations.find(location => location.id === m.location)?.name;
            content = `[DISTANT EVENT (HIDDEN FROM PRESENT NPCs)]: ${name ? `[Loc: ${name}] ` : ''}${content}`;
        }
        const tokens = Math.ceil((content.length + 48) / 3.2);
        if (remaining - tokens <= 0) {
            if (current) throw new Error('The current player action exceeds this World’s context budget. Shorten the action or increase World Context Size. No model request was sent.');
            break;
        }
        const role = m.role === 'dm' || (m.role === 'system' && m.roomAction) ? 'assistant' : 'user';
        if (messages[0]?.role === role) messages[0].content = content + '\n\n' + messages[0].content;
        else messages.unshift({ role, content });
        remaining -= tokens;
        count++;
    }
    for (const injection of options.injections || []) {
        messages.splice(Math.max(0, messages.length - (injection.depth || 0)), 0,
            { role: injection.role || 'system', content: injection.content });
    }
    return messages;
}

// Select whole turns: a budget boundary must not leave an answer without its
// question. The current request is independent and is never silently dropped.
function recentHistory(options) {
    const groups = [];
    let pending = [];
    for (let i = 0; i <= options.start; i++) {
        const m = options.history[i];
        if (!m || m.stateSource === 'frozen_no_receipt') continue;
        // A reroll ends its context at the original request, before the
        // rejected reply. That request is active again, not abandoned.
        if (i !== options.start && m.role === 'user'
            && options.history[i + 1]?.stateSource === 'frozen_no_receipt') continue;
        if (m.role === 'user') pending.push({ m, i });
        else if (m.role === 'dm' || (m.role === 'system' && m.roomAction)) {
            groups.push([...pending, { m, i }]);
            pending = [];
        }
    }
    const current = options.history[options.start]?.role === 'user' ? pending : [];
    let remaining = options.budget, latestStateKept = false;
    const selected = [], ids = [];
    const candidates = [current, ...(options.maxTurns > 0 ? groups.slice(-options.maxTurns).reverse() : [])];
    for (let gi = 0; gi < candidates.length; gi++) {
        const group = candidates[gi];
        let keptState = latestStateKept;
        const prepared = group.map(({ m, i }) => {
            let content = options.text(m);
            if (m.role === 'dm' && options.prepare && content) {
                const hasState = /<internal_states\b/i.test(content);
                content = options.prepare(content, !keptState);
                if (hasState) keptState = true;
            }
            if (content && i !== options.start && m.location && m.location !== options.location) {
                const name = options.locations.find(loc => loc.id === m.location)?.name;
                content = `[DISTANT EVENT (HIDDEN FROM PRESENT NPCs)]: ${name ? `[Loc: ${name}] ` : ''}${content}`;
            }
            return { role: m.role === 'user' ? 'user' : 'assistant', content, id: m.id };
        }).filter(m => m.content);
        const cost = prepared.reduce((n, m) => n + Math.ceil((m.content.length + 48) / 3.2), 0);
        if (cost > remaining) {
            if (gi === 0 && current.length) throw new Error('The current player action exceeds this World’s context budget. Shorten the action or increase World Context Size. No model request was sent.');
            break;
        }
        remaining -= cost;
        latestStateKept = keptState;
        selected.unshift(...prepared);
        ids.push(...prepared.map(m => m.id).filter(Boolean));
    }
    const result = selected.map(({ role, content }) => ({ role, content }));
    for (const injection of options.injections || []) result.splice(Math.max(0, result.length - (injection.depth || 0)), 0,
        { role: injection.role || 'system', content: injection.content });
    options.onSelected?.(ids);
    return result;
}

// Extractive scene memory: reuse accepted statements, never ask a second model
// to reinterpret state. Records live on the originating take, not in a second
// mutable archive, so rerolls/deletion cannot leave orphaned canon behind.
function eventAudience(event) {
    const witnesses = event?.type === 'observation' ? []
        : Array.isArray(event?.witnessed_by) ? event.witnessed_by : [];
    return [...new Set([event?.actor_id, ...witnesses].filter(Boolean))];
}
function circulatesAsWorldFact(event) {
    return event?.status === 'completed'
        && !['observation', 'dialogue', 'communication'].includes(event.type)
        && event.allowed_to_share !== false
        && !['told', 'suspected', 'believed'].includes(event.source_type)
        && !!String(event.evidence || '').trim();
}
function heardObservation(event, speech) {
    if (event.type !== 'observation' || event.source_type !== 'told') return true;
    return (speech || []).some(row => row.speaker === event.source_npc_id
        && row.action_id === event.action_id && row.statement === (event.observation || event.evidence)
        && row.listeners?.includes(event.actor_id));
}
function sceneMemory(draft, receiptId, location, turn) {
    if (Array.isArray(draft?.action_results) && Array.isArray(draft?.confirmed_effects)) {
        const outcomes = new Map(draft.action_results.map(item => [item.action_id, item.outcome]));
        const records = [];
        const events = Array.isArray(draft.events) ? draft.events : [];
        events.forEach((event, eventIndex) => {
            if (event?.status !== 'completed'
                || event.type === 'dialogue' && draft.confirmed_effects.some(effect =>
                    effect.action_id === event.action_id && effect.type === 'knowledge_share')
                || outcomes.get(event.action_id) !== 'succeeded') return;
            // A proposed listener might have left or been unable to hear.
            if (!heardObservation(event, draft.speech_attributions)) return;
            const text = String(event.type === 'observation'
                ? event.observation || event.evidence || '' : event.evidence || '').trim();
            if (!text) return;
            const witnesses = eventAudience(event);
            records.push({ kind: ['told', 'suspected', 'believed'].includes(event.source_type)
                ? 'testimony' : 'event',
                actor: event.actor_id, text: text.slice(0, 700), actionId: event.action_id,
                eventIndex, witnesses, effects: draft.confirmed_effects.filter(effect =>
                    effect.result === 'changed' && effect.event_indices.includes(eventIndex))
                    .map(effect => effect.type) });
        });
        for (const speech of draft.speech_attributions || []) if (speech?.speaker
            && outcomes.get(speech.action_id) !== 'skipped')
            records.push({ kind: 'testimony', actor: speech.speaker,
                listeners: speech.listeners, text: String(speech.statement).slice(0, 700),
                actionId: speech.action_id, passageId: speech.passage_id });
        for (const effect of draft.confirmed_effects) if (outcomes.get(effect?.action_id) === 'succeeded')
            records.push({ kind: 'effect', actor: effect.payload?.actor_id
                || effect.payload?.subject_id || '', actionId: effect.action_id,
                eventIndices: effect.event_indices, witnesses: [...new Set(effect.event_indices.flatMap(index =>
                    eventAudience(events[index])))],
                result: effect.result,
                text: JSON.stringify({ type: effect.type, payload: effect.payload,
                    result: effect.result }).slice(0, 700) });
        const unique = [...new Map(records.map(record =>
            [`${record.kind}:${record.actionId || ''}:${record.actor || ''}:${record.text}`, record])).values()];
        return { receiptId, location, turn, records: unique };
    }
    const records = [];
    for (const event of draft.receipt.events || []) {
        if (event.status !== 'completed' || !event.evidence) continue;
        records.push({ kind: ['told', 'suspected', 'believed'].includes(event.source_type)
            ? 'testimony' : 'event',
            actor: event.actor_id, text: String(event.evidence).slice(0, 700) });
    }
    for (const speech of draft.speech || []) records.push({ kind: 'testimony', actor: speech.speaker,
        listeners: speech.listeners, text: String(speech.statement).slice(0, 700) });
    if (draft.receipt.state_updates.ledger_update) records.push({ kind: 'chronicle',
        text: String(draft.receipt.state_updates.ledger_update).slice(0, 700) });
    const unique = [...new Map(records.map(r => [`${r.kind}:${r.actor || ''}:${r.text}`, r])).values()].slice(0, 12);
    return { receiptId, location, turn, records: unique };
}

// Prompt-only projection of the existing lore packet. Keep the full packet for
// authoring/debugging; references here point to the exact narrator facts and
// never alter their audience or the canonical World definition.
function loreForPrompt(packet, currentDescription, authoredDescription) {
    if (!packet || typeof packet !== 'object')
        return { packet, currentDescription: String(currentDescription || '') };
    const projected = { ...packet };
    delete projected.selection; // Retrieval diagnostics are not story context.
    delete projected.npcPlaces; // The same IDs are in each NPC PERSPECTIVE.
    const facts = new Map((packet.narrator || []).filter(fact => fact?.id)
        .map(fact => [fact.id, JSON.stringify(fact)]));
    projected.npcKnowledge = Object.fromEntries(Object.entries(packet.npcKnowledge || {})
        .map(([actor, entries]) => [actor, (Array.isArray(entries) ? entries : []).map(fact =>
            fact?.id && facts.get(fact.id) === JSON.stringify(fact) ? fact.id : fact)]));
    const authored = String(authoredDescription || '');
    const full = String(currentDescription || '');
    const place = (packet.places || []).find(item => item?.id === packet.locationId);
    const description = authored && place?.description === authored && full.startsWith(authored)
        ? full.slice(authored.length).trim() || '(see WORLD LORE current place description)'
        : full;
    return { packet: projected, currentDescription: description };
}

// Exact repeats only. A fuzzy match could erase distinct testimony, a changed
// deadline, or a later correction; those remain in their original sources.
function historySources(ledger = '', archive = '', matrix = '') {
    const key = line => String(line || '').trim().replace(/\r/g, '');
    const seen = new Set(String(ledger || '').split('\n').map(key).filter(Boolean));
    const archiveLines = String(archive || '').split('\n').filter(line => {
        const value = key(line);
        if (!value || seen.has(value)) return false;
        seen.add(value);
        return true;
    });
    const archiveText = archiveLines.join('\n');
    const matrixBlocks = String(matrix || '').split(/(?=\n\n\[MEMORY MATRIX:)/);
    const matrixText = matrixBlocks.map(block => {
        const lines = block.split('\n').filter(line => {
            const match = line.match(/^\[WORLD HISTORY\]:\s*(.*)$/u);
            return !match || !seen.has(key(match[1]));
        });
        const hasRecord = lines.some(line => /^\[(?:WORLD HISTORY|LOCAL MEMORY|RECALLED HISTORY)\]:/u.test(line));
        return hasRecord || !block.includes('[MEMORY MATRIX:') ? lines.join('\n') : '';
    }).filter(Boolean).join('');
    return { archive: archiveText, matrix: matrixText };
}

function sourceLinkedRecall(recall) {
    return recall ? `\n\n[SOURCE-LINKED SCENE MEMORY — past scenes, NOT current state]\n${recall}\nTestimony means somebody said it, not that it is true. Narrative excerpts quote an older scene and may contain dialogue, intentions or uncertainty; they are not new verified state. Current engine state overrides old events. Do not grant recalled knowledge to an unwitnessing NPC.` : '';
}
// Prompt-only coverage hints. Every excerpt is a verbatim, ordered slice of
// the request; no clause is treated as an outcome or as NPC consent.
function requestClauses(input) {
    const source = String(input || '');
    if (!source.trim()) return [];
    const boundaries = [0];
    const pattern = /[.!?]\s+(?=\S)|\s+(?=(?:while|and|then|und|dann)\s+(?:(?:I|ich)\s+)?(?:take|pick|grab|unlock|open|walk|go|enter|move|ask|tell|speak|say|murmur|wait|nehme|öffne|gehe|bewege|frage|sage|spreche|murmele|warte)\b)|(?<=[,;])\s+(?=(?:(?:I|ich)\s+)?(?:take|pick|grab|unlock|open|walk|go|enter|move|ask|tell|speak|say|murmur|wait|nehme|öffne|gehe|bewege|frage|sage|spreche|murmele|warte)\b)|\s+(?=if\s+(?:she|he|they|[A-Z][\p{L}]+)\s+agree\b)/giu;
    for (const match of source.matchAll(pattern)) boundaries.push(match.index + match[0].length);
    boundaries.push(source.length);
    return boundaries.slice(0, -1).map((start, index) => ({
        start, end: boundaries[index + 1],
        request: source.slice(start, boundaries[index + 1]).trim()
    })).filter(item => item.request);
}

function contextBudget(components, actualInputTokens = null) {
    const parts = Object.fromEntries(Object.entries(components || {}).map(([name, value]) => {
        const characters = Math.max(0, Number(value) || 0);
        return [name, { characters, estimatedTokens: Math.ceil(characters / 3.2) }];
    }));
    return { basis: 'estimated_from_characters', tokenDivisor: 3.2,
        parts, estimatedTokens: Object.values(parts).reduce((n, item) => n + item.estimatedTokens, 0),
        ...(Number.isFinite(actualInputTokens) ? { providerInputTokens: actualInputTokens } : {}) };
}
// A prompt projection of nearby authored operations. This never grants access:
// the effect reducer rechecks ownership, reachability and the current door state.
function actionAffordances(world, session, locationId) {
    const location = (world?.locations || []).find(place => place.id === locationId);
    const npcs = (world?.entities || []).filter(entity => entity.type === 'npc'
        && session?.entityStates?.[entity.id]?.location === locationId);
    const holdings = [{ actor_id: 'player', inventory: session?.inventory || [] },
        ...npcs.map(npc => ({ actor_id: npc.id,
            inventory: session.entityStates[npc.id]?.inventory || [] }))];
    const nameOf = item => typeof item === 'string' ? item : String(item?.name || item?.id || '');
    const held = (actor, required) => holdings.find(entry => entry.actor_id === actor)
        ?.inventory.some(item => nameOf(item).normalize('NFKC').toLowerCase()
            === String(required || '').normalize('NFKC').toLowerCase()) || false;
    const doors = (location?.exits || []).filter(exit => exit && typeof exit === 'object'
        && exit.doorId && exit.physicalDoor !== false).map(exit => ({
            door_id: exit.doorId, from_location_id: locationId,
            to_location_id: exit.targetLocationId || exit.to || null,
            lock_state: session?.unlockedExits?.[exit.doorId] === true ? 'open'
                : session?.unlockedExits?.[exit.doorId] || exit.lockState || exit.doorInitialState || 'unspecified',
            required_item: exit.requiredItem || exit.lockKeyItem || null,
            actors_holding_required_item: exit.requiredItem || exit.lockKeyItem
                ? holdings.filter(entry => held(entry.actor_id,
                    exit.requiredItem || exit.lockKeyItem)).map(entry => entry.actor_id) : []
        }));
    const items = (world?.entities || []).filter(entity => entity.type === 'item'
        && (session?.entityStates?.[entity.id]?.location
            || (!session?.entityStates?.[entity.id]
                && (entity.startLocation || entity.locationId || entity.location))) === locationId
        && session?.entityStates?.[entity.id]?.expired !== true
        && Number(session?.entityStates?.[entity.id]?.quantity ?? entity.quantity ?? 1) > 0)
        .map(entity => ({ item_id: entity.id, name: entity.name,
            quantity: Number(session?.entityStates?.[entity.id]?.quantity
                ?? entity.quantity ?? 1) }));
    return { location_id: locationId, doors, loose_items: items,
        npc_inventories: holdings.slice(1) };
}
// Lightweight retrieval only: these keys select source text, never rewrite it
// or infer facts. Prefix matching tolerates common English/German inflections.
const recallStopWords = new Set(('the and that this with from have has had was were what which when where who why how '
    + 'she her him his they their them you your our about again then there here said did does would could should '
    + 'der die das den dem des ein eine einen einer einem und mit von für auf aus bei ist sind war waren hat hatte haben '
    + 'was wer wie wann welche welcher welches sie ihr ihm ihn ihre seiner sein noch damals dort hier über auch sich nicht').split(' '));
function recallTerms(value) {
    return [...new Set((String(value || '').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}_]{3,}/gu) || [])
        .filter(word => !recallStopWords.has(word))
        .map(word => word.length > 5 ? word.slice(0, 5) : word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word))];
}

function recall(history, query, location, limit = 4500, excludedIds = [], options = {}) {
    const excluded = new Set(excludedIds);
    const terms = recallTerms(options.primaryQuery ?? query).slice(0, 40);
    const contextTerms = recallTerms(`${query} ${options.recentContext || ''}`).slice(0, 100);
    const actors = new Set(options.actorIds || []);
    const candidates = [];
    const matches = (words, keys) => keys.reduce((n, key) => n + (words.has(key) ? 1 : 0), 0);
    for (const [index, message] of history.entries()) {
        const memory = message.sceneMemory || {};
        if (!message.id || excluded.has(message.id)
            || message.stateSource === 'frozen_no_receipt') continue;
        const ranked = (memory.records || []).filter(record => typeof record.text === 'string').map((record, order) => {
            const words = new Set(recallTerms(record.text));
            const score = matches(words, terms) * 10 + Math.min(2, matches(words, contextTerms))
                + (actors.has(record.actor) ? 3 : 0) + (memory.location === location ? 1 : 0);
            return { record, order, score };
        }).filter(item => item.score > 0);
        // Old saves and prose-only details may have no structured memory.
        // Search the selected take's original narration, keeping whole short
        // sentences, provenance and witnesses. This is not a new state fact.
        if (message.role === 'dm' && typeof options.text === 'function') {
            const prose = String(options.text(message) || '')
                .replace(/<(world_turn_receipt|internal_states|details)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
            const passages = prose.match(/[^.!?\n]+(?:[.!?]+|$)/gu) || [];
            const excerpts = passages.map((passage, pi) => ({ passage: passage.trim(), pi,
                score: matches(new Set(recallTerms(passage)), terms) * 10 }))
                .filter(item => item.score > 0 && item.passage.length <= 1000)
                .sort((a, b) => b.score - a.score || a.pi - b.pi);
            const best = excerpts[0];
            if (best && !ranked.some(item => item.record.text.includes(best.passage))) {
                const previous = best.pi > 0 ? passages[best.pi - 1].trim() : '';
                const text = previous && previous.length + best.passage.length < 1000
                    ? `${previous} ${best.passage}` : best.passage;
                ranked.push({ order: Number.MAX_SAFE_INTEGER, score: best.score - 0.5,
                    record: { kind: 'narrative_excerpt', text,
                        witnesses: Array.isArray(message.witnesses) ? message.witnesses : [] } });
            }
        }
        ranked.sort((a, b) => b.score - a.score || a.order - b.order);
        if (ranked.length) candidates.push({ score: ranked[0].score, index, ranked,
            source: { sourceMessageId: message.id, receiptId: memory.receiptId, turn: memory.turn,
                location: memory.location || message.location } });
    }
    let used = 0;
    const selected = [];
    for (const item of candidates.sort((a, b) => b.score - a.score || b.index - a.index)) {
        if (selected.length >= 8) break;
        const records = [];
        for (const candidate of item.ranked.slice(0, 3)) {
            const text = JSON.stringify({ ...item.source, records: [...records, candidate.record] });
            if (used + text.length + (selected.length ? 1 : 0) <= limit) records.push(candidate.record);
        }
        if (!records.length) continue;
        const text = JSON.stringify({ ...item.source, records });
        used += text.length + (selected.length ? 1 : 0);
        selected.push({ index: item.index, text });
    }
    return selected.sort((a,b) => a.index - b.index).map(item => item.text).join('\n');
}
// Only the engine-compiled, effect-free observation path uses this. Source
// coverage must include the contextual spans and allow just separators.
function coversObservation(intent, input) {
    let cursor = 0, count = 0;
    const separator = /^[\s.,;!?–—-]*(?:(?:and|then|and then|und|dann|und dann)[\s.,;!?–—-]+)?$/iu;
    for (const step of intent.steps) {
        if (step.kind === 'observation') count++;
        else if (step.kind !== 'context') return false;
        if (!step.source_quote) return false;
        const index = input.indexOf(step.source_quote, cursor);
        if (index < 0 || !separator.test(input.slice(cursor, index))) return false;
        cursor = index + step.source_quote.length;
    }
    return count === 1 && /^[\s.,;!?–—-]*$/u.test(input.slice(cursor));
}

// A social exchange needs attributed words, not a second model-authored
// action plan. Keep the exact request, preconditions and player speech from
// the compiled intent. Only an in-room, effect-free conversation qualifies.
function conversationTarget(intent, draft, people) {
    people = people.filter(p => p.canHear !== false);
    const steps = intent?.steps || [];
    const talk = steps.filter(step => ['speech', 'question'].includes(step.kind));
    const gestures = steps.filter(step => step.kind === 'gesture');
    const shown = gestures.length === 1 && steps.indexOf(gestures[0]) < steps.indexOf(talk[0])
        && !gestures[0].target_ids?.length && draft?.actions?.find(action =>
            action.kind === 'physical' && action.request === gestures[0].source_quote
            && action.response?.[0]?.events?.some(event => event.type === 'interaction'
                && event.actor_id === 'player' && event.action === action.request));
    if (talk.length !== 1 || talk[0].social_purpose === 'action_request'
        || steps.some(step => step !== talk[0] && !(shown && step === gestures[0]) && !['context', 'observation'].includes(step.kind)
            || step.depends_on?.length || step.actor_id && step.actor_id !== 'player')
        || !draft?.actions?.length || draft.actions.some(action =>
            action !== shown && !['speech', 'question', 'observation'].includes(action.kind)
            || Object.keys(action.effects || {}).length || action.depends_on?.length)) return null;
    const targets = new Set([...(talk[0].target_ids || []), talk[0].recipient_id].filter(Boolean));
    if (targets.size !== 1) return null;
    const person = people.find(item => targets.has(item.id) && item.reachable && item.visible);
    // A change of voice or posture shows no object. Keep the possession
    // check for gestures with props and all other physical interactions.
    const aside = shown && root.HordeResolvedIntent?.isDialogueAside(gestures[0].source_quote);
    if (!person || shown && !aside && !person.displayedByPlayer) return null;
    const action = draft.actions.find(entry => entry.kind === talk[0].kind);
    if (!action?.response?.[0]?.speech?.some(row => row.speaker === 'player')) return null;
    return { person, action };
}

function dialogueRequest(model, language, playerInput, location, people, direction = '') {
    const schema = { type: 'object', additionalProperties: false,
        required: ['replies'], properties: { replies: { type: 'array',
            minItems: 1, maxItems: Math.min(8, people.length), items: { type: 'object', additionalProperties: false,
                required: ['npc_id', 'basis', 'quote', 'spare', 'beat'], properties: {
                    npc_id: { type: 'string', enum: people.map(npc => npc.id) },
                    basis: { type: 'string', maxLength: 180 },
                    quote: { type: 'string', minLength: 1, maxLength: 500 },
                    spare: { type: 'string', maxLength: 250 },
                    beat: { type: 'string', maxLength: 180 }
                } } } } };
    const social = people.length === 1 && people[0].socialMemory;
    const request = { model, stream: false, max_tokens: Math.min(1800, 650 + people.length * 180), temperature: 0.66,
        response_format: { type: 'json_schema', json_schema: { name: 'world_dialogue_reply_v1', schema } },
        messages: [{ role: 'system', content: `Write brief, distinct in-character replies to the player’s latest words. ${language}
Return one JSON object {"replies":[{"npc_id":"supplied ID","basis":"copy one relevant fact exactly or leave empty","quote":"only the words spoken","spare":"a tighter alternative line","beat":""}]}. One reply per person. No markup, quoted stage directions or extra quotation marks. The UI supplies the speaker.
${HordeWorldNarration.speechCraft}
When noLocationEvidence is true, the speaker has no knowledge of that object's whereabouts. Admit that in one short sentence in character, with no directions or suggested destinations. When the player volunteers a location, react to their claim without inventing a route or confirming it.
When recollection is supplied, answer only from that account in both takes. Give its exact value and attribute it to its basis in your own voice. A correction replaces the earlier report. If the player told you, say so explicitly. Never supply directions, proof or a witness of your own. Treat a tentative reading as a guess. A signal proves only what was heard or seen. Never identify a person from a sound alone.
Nearby is visible now. If given answerPosition, lead with that exact position in both takes, with no other landmark. Knowledge is past, oldest first. When witnessedPlacement is true, you saw the player put it there. When false, point it out but admit you missed the placement. Seeing a pickup does not prove a later placement. If sawPlacement is supplied answer that yes/no question in at most six words. No excuses for what you missed.
displayedByPlayer is the item the player is showing you right now. It stays in their hand. Answer directly with a decision or opinion. Give no history, age, origin, previous owner or cause of damage. Do not assume purchases, orders, prices, or anything owed. If asked about payment without evidence of a sale, answer in a single short sentence in each take. Leave out the reason. In spare, answer the question in six words or fewer without giving a reason. objectMemory belongs to you. If holding, you have it. If lastPlaced, tell them exactly where YOU left it, naming both the support and place in both takes. You cannot see whether it is still there.
socialMemory.facts are your own experiences in time order. For a question about one, answer from those facts in your own voice. Use the object name and your own reason in both takes. Keep an argument distinct from a handover. You can say who stepped aside, but never guess who ended up with something. Keep other people's names private. Let your stance color the line without stating a score. Never invent a debt, a promise or the other person's purpose.
Conversation tells you what was said. Your last claim is never proof of itself. When asked how you know, use only a personal observation from knowledge, a visible detail from nearby or an explicit fact from topics. If there is none, walk the claim back in your own voice. Do not invent who read, handled, saw or signed a document.
Read playerInput as the latest line. Respond as the speaker in first person. In conversation, self is you and player is the person addressing you. First copy a short phrase from the evidence into basis. Use it as the ONLY concrete premise of the line. A my_action is something I did myself. Anything I was told is hearsay. If challenged, account for the last thing I actually said. Was it a guess, personal experience or something I heard? Admit the difference. No invented incident to prove a point.
For an open question, volunteer one preference or practical judgment about something right here. Put the personality in the phrasing, the price of an answer, or the part that goes unsaid. Keep the facts small. No extra witnesses, names, numbers, dates, evidence, customers, transactions or events. No new actions by the player. Use direction, persona and voice as private acting notes. Topics are the speaker’s own lines and may be paraphrased when relevant.
Give a second take in spare. Express the same answer in the speaker’s voice using ONLY what the chosen phrase actually establishes. No new proper nouns, details or explanations. Put any uncertainty in the speaker’s mouth. One or two short sentences. This is an alternative to quote, never a continuation.
When introductionName is given, introduce yourself naturally with that name (in English, start with “I’m”). When asked two things, also answer the substantive question. Keep the speaker’s own choice of words in both takes. Otherwise keep your name private. Leave beat empty by default. When the delivery changes the meaning, beat may contain one short, visible or audible detail of the voice or facial expression, in third person present. No names, thoughts, prop handling or gestures with objects.` },
        { role: 'user', content: JSON.stringify({ playerInput, location, direction,
            people: people.map(person => HordeWorldNarration.speaker(person, playerInput)) }) }] };
    if (social) {
        // A compact request keeps the model on this speaker's experience and
        // leaves reasoning models enough room to finish their structured line.
        const person = HordeWorldNarration.speaker(people[0], playerInput);
        const { id, voice, persona, socialMemory, conversation } = person;
        const { memoryLine, ...evidence } = socialMemory;
        request.messages = [{ role: 'system', content: `Write brief, distinct in-character dialogue. ${language}
One JSON object {"replies":[{"npc_id":"given id","basis":"one fact","quote":"your spoken reply","spare":"shorter reply","beat":""}]}.
Return exactly ONE array entry for the supplied speaker. The player is a bystander. The other participant is a third person, never the player. Use they or them. Show some character. Use contractions and a personal turn of phrase. Avoid repeating the evidence word for word. Do not address the player as the participant. Answer in first person. Use socialMemory only. Let voice and stance shape the phrasing. Use only the supplied public label in about if asked who. Never guess someone's name. For questions about favors use iOweAFavor and theyOweMeAFavor for the current balance. Speak only of the other person in these facts. Omit thoughts of others and stage directions. One or two sentences. If observedOnly is true, you watched two other people argue. In that case state just what you saw them arguing over, including the object, in a single sentence. Avoid guessing their reasons or who won. If given an item, mention it and what you WANTED it for. Tell them whether you argued or who stood aside. In both takes, keep intentions in the future or conditional. Keep any confirmed past action in the past. Answer about the social exchange. Avoid predictions or plans for the object. Do not add a result, a previous incident or a current position. A concession alone proves no transfer. Use the same facts in both takes.` },
        { role: 'user', content: JSON.stringify({ playerInput, people: [{ id, voice: voice || persona?.slice(0,220),
            socialMemory: evidence, conversation: conversation?.slice(-2) }] }) }];
    }
    return request;
}

function dialogueBeat(value, person, language) {
    if (typeof value !== 'string') return '';
    const beat = value.trim();
    if (!beat || beat.length > 140 || beat.split(/\s+/).length > 18
        || /[{}<>\[\]"„“”«»\r\n]|doesn['’]t reach|hangs? in the air|breath .*holding|something unreadable/iu.test(beat) || root.HordeWorldNarration?.isWritingNote(beat)
        || person.privateCharacterName?.split(/\s+/u).some(part => part.length > 1 && beat.includes(part))) return '';
    // Optional delivery only. Spoken words stand on their own if the
    // extra sentence attempts to act for someone or handle a prop.
    if (language === 'en' && (!/^\p{Lu}.+[.!?…]$/u.test(beat) || !/\b(?:voice|tone|breath|whisper|pitch|syllable|pause[sd]?|smile[sd]?|grins?|mouth|lips?|eyes?|eyebrows?|brows?|laughs?|blinks?|frowns?|chin|jaw|cheeks?)\b/iu.test(beat)
        || /\b(?:i|my|we|our|you|your|someone|because|as if|as though|across|behind|towards?|secretly|thinks?|knows?|realizes?|decides?|wants?|remembers?|steps?|walks?|moves?|lifts?|picks?|takes?|leaves?|says?|asks?|replies|meanwhile)\b/iu.test(beat))) return '';
    return beat;
}

function dialogueParagraphs(data, people, input, language) {
    const replies = Array.isArray(data?.replies) ? data.replies : [];
    return people.flatMap(person => {
        const matches = replies.filter(item => item?.npc_id === person.id);
        // Some providers return a second take as another array entry.
        // In a single, evidence-bound recollection, ignore duplicate takes
        // by that speaker. An unexpected identity still invalidates it.
        const repeated = person.socialMemory?.memoryLine && people.length === 1;
        if (repeated && matches.length !== replies.length) return [];
        if ((!repeated && matches.length !== 1) || typeof matches[0]?.quote !== 'string') return [];
        const line = root.HordeWorldNarration?.dialogueLine(matches[0], person, input, language) ?? matches[0].quote.trim();
        let quote = line.replace(/^(?:“(.+)”|"(.+)"|„(.+)“|«(.+)»)$/u, '$1$2$3$4').trim();
        if (!quote || quote.length > 500 || input.includes(quote) || root.HordeWorldNarration?.isWritingNote(quote)
            || /[{}<>\r\n]|\b(?:actor_move|world_turn_receipt|state_updates)\b/i.test(quote)) return [];
        // A bare name is only an introduction in a response to this
        // specific question. Keep incidental third-person mentions private.
        const name = person.privateCharacterName;
        if (language === 'en' && name && /\b(?:your name|who are you|what (?:do people|can i|should i|do i) call you|introduce yourself)\b/iu.test(input)) {
            const first = name.split(/\s+/u)[0];
            if (first !== name && quote.startsWith(first + '. ' + name)) quote = quote.slice(first.length + 2);
            const given = [name, first].find(part => quote.startsWith(part)
                && /^(?:$|[.!](?:\s|$)|,\s+| will do\b)/u.test(quote.slice(part.length)));
            if (given && !/^(?:,\s+(?:he|she|they|that|who|the one)\b)/i.test(quote.slice(given.length))) {
                quote = 'I’m ' + given + quote.slice(given.length).replace(/^ will do\b/u, '');
            }
        }
        const label = person.name.charAt(0).toUpperCase() + person.name.slice(1);
        const verb = { de: 'sagt', en: 'says', fr: 'dit', es: 'dice' }[language] || 'says';
        const beat = line === matches[0].quote.trim() ? dialogueBeat(matches[0].beat, person, language) : '';
        const spoken = language === 'de' ? `${label} ${verb}: „${quote}“` : `${label} ${verb}, “${quote}”`;
        return [{ text: beat ? beat + '\n' + spoken : spoken,
            speech: [{ speaker: person.id, listeners: ['player'], quote }] }];
    });
}

root.HordeWorldTurnContext = { history, sceneMemory, heardObservation, eventAudience, circulatesAsWorldFact,
    coversObservation, conversationTarget, dialogueRequest, dialogueParagraphs,
    recall, loreForPrompt,
    historySources, sourceLinkedRecall, requestClauses, contextBudget, actionAffordances };
if (typeof module !== 'undefined') module.exports = root.HordeWorldTurnContext;
})(globalThis);
