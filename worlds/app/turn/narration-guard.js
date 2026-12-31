/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____) {
function create(__hordeExtractPorts____) {
function scrubNarrativeArtifacts(text) {
    if (!text) return text;
    const KEY_ALT = (0, __hordeExtractPorts____.ENGINE_STATE_KEYS).join('|');
    // Coerce: this is fed straight from provider payloads, and an array or
    // object arriving here used to throw on .replace and kill the whole turn.
    let t = typeof text === 'string' ? text : String(text);
    // The explicit tool-free state channel: applied by the engine, never shown.
    t = t.replace(/<world_turn_receipt>[\s\S]*?(?:<\/world_turn_receipt>|$)/gi, '')
         .replace(/<world_state_json>[\s\S]*?(?:<\/world_state_json>|$)/gi, '');
    // A few providers print their tool channel as visible content, e.g.
    // <|tool_call>call:checks{...}. This is never player-facing prose. Drop
    // the entire tail, not just the marker, so multiline arguments cannot leak.
    t = t.replace(/<\|tool_call\|?>[\s\S]*$/gi, '')
         .replace(/\bcall\s*:\s*[a-z_]\w*\s*(?:\{|\()[\s\S]*$/gi, '');
    // XML-ish tool-call wrappers various providers emit as visible text
    t = t.replace(/<\|?\/?tool[_-]?calls?\|?>/gi, '')
         .replace(/<function(_call)?[^>]*>[\s\S]*?(<\/function(_call)?>|$)/gi, '');
    // Some compatible providers expose channel markers and a pseudo-Python
    // function call in content rather than a tool delta. Neither is story.
    t = t.replace(/<\|channel>thought[\s\S]*?(?=<\|channel>final|$)/gi, '')
         .replace(/<\|channel>final|<\|(?:im_start|im_end|eot_id)\|>/gi, '')
         .replace(/(?:^|\n)\s*(?:assistant\s+to=)?commit_world_turn\s*\([\s\S]*?\)\s*;?\s*(?=\n|$)/gi, '');
    // Some models print a JavaScript-shaped "call commit_world_turn { ... }"
    // block as a tail. It is not story text and must never enter the transcript.
    t = t.replace(/(?:^|\n)\s*call\s+commit_world_turn\b[\s\S]*$/gi, '');
    // Fenced JSON blocks that are clearly engine payloads
    t = t.replace(new RegExp('```(?:json)?[^`]*?(?:' + KEY_ALT + ')[\\s\\S]*?(?:```|$)', 'gi'), '');
    // Some tool-capable models echo a malformed pseudo-tag such as
    // `<{ "scene": ... }<` after otherwise usable prose. The leading `<`
    // bypassed the bare-object filter and exposed the receipt and its OOC
    // postamble to the player. Once a line starts an engine-shaped object,
    // everything after it is private protocol, even if the JSON is broken.
    t = t.replace(/(?:^|\n)\s*<\s*\{[\s\S]*$/gi, '');
    t = t.replace(/(?:^|\n)\s*<?\s*\{\s*"(?:scene|events|entity_updates|state_updates|commit_world_turn)"\s*:[\s\S]*$/gi, '');
    // Bare JSON object lines carrying engine keys
    t = t.replace(new RegExp('^\\s*\\{[^\\n]*"(?:' + KEY_ALT + ')"[^\\n]*\\}?\\s*$', 'gim'), '');
    // Pseudo function-call lines printed as prose
    t = t.replace(/^\s*(?:commit_world_turn|update_world_state|investigate_secret)\s*\(\s*\{[\s\S]*?\}\s*\)\s*;?\s*$/gim, '');
    // Legacy/system tag echoes copied from context
    t = t.replace(/\[(?:STATEUPDATE|LEDGERUPDATE)[^\]]*\]/gi, '')
         .replace(/^\s*\[(?:ENGINE EVENTS?|MANDATE|FINAL MANDATE|SYSTEM)[^\]]*\]\s*$/gim, '');
    // A cut-off streamed scene draft can leave its JSON array/object seam
    // attached to the final prose passage. This suffix is protocol, not story.
    t = t.replace(/(?:\}\]\}\s*,\s*\{)+\s*$/u, '');
    // Collapse the gaps scrubbing leaves behind
    return t.replace(/\n{3,}/g, '\n\n')
        .replace(/(?:^|\n)\s*(?:\*{3,}|-{3,}|_{3,})\s*$/, '')
        .trim();
}

function trimDanglingWorldDialogue(text) {
    const source = String(text || '').trimEnd();
    const opens = (source.match(/“/g) || []).length;
    const closes = (source.match(/”/g) || []).length;
    if (opens <= closes) return source;
    const openAt = source.lastIndexOf('“');
    const lineAt = source.lastIndexOf('\n', openAt) + 1;
    if (openAt < lineAt || source.length - openAt > 120 || lineAt < source.length - 180) return source;
    // Some providers report finish_reason=stop in the middle of a quoted
    // sentence. Keep the completed scene and discard only the dangling final
    // speaker line; never show a visibly broken "Go..." as a finished reply.
    const linePrefix = source.slice(lineAt, openAt);
    const cutAt = /^[\p{L}\p{N} ._'’-]{1,80}:\s*$/u.test(linePrefix) ? lineAt : openAt;
    const complete = source.slice(0, cutAt).trimEnd();
    return complete.length >= 60 ? complete : source;
}

function hasReadableWorldNarrative(text) {
    const visible = String((0, __hordeExtractPorts____.stripWorldLedgerDirective)((0, __hordeExtractPorts____.scrubNarrativeArtifacts)(text || '')) || '').trim();
    return HordeWorldSceneDraft.hasReadableText(visible) && !(0, __hordeExtractPorts____.unwrapWorldTurnReceipt)(visible);
}

function worldCheckScaffoldStart(text) {
    const prose = String(text || '');
    const headings = [
        /(?:^|\n)\s*\*{0,2}\s*check\s+required\s*(?:\*{0,2}\s*:|:\s*\*{0,2})/im,
        // Models commonly replace "Check Required" with a stat-first block.
        // Require a following numeric difficulty so ordinary prose about a
        // "safety check" is not mistaken for a pending game mechanic.
        /(?:^|\n)\s*\*{0,2}\s*[\p{L}][\p{L}\p{N}' -]{0,40}\s+check\s*:[^\n]{0,120}\n\s*\*{0,2}\s*(?:difficulty|dc)\s*\*{0,2}\s*:\s*\*{0,2}\s*\d{1,2}\b/imu
    ];
    const starts = headings.map(pattern => pattern.exec(prose)?.index).filter(Number.isInteger);
    return starts.length ? Math.min(...starts) : -1;
}

function worldImperativeCheckRequestStart(text) {
    const prose = String(text || '');
    const request = /(^|[.!?]\s+|\n)(\s*(?:(?:please|kindly)\s+|you\s+(?:must|need to|should)\s+|can you\s+)?(?:provide|make|roll|perform|take)\s+(?:a|an)\s+(?:[\p{L}\p{N}'-]+\s+){0,3}check\b)/imu.exec(prose);
    return request ? request.index + request[1].length : -1;
}

function worldNarrativeRequestsCheck(text) {
    const prose = String((0, __hordeExtractPorts____.scrubNarrativeArtifacts)(text || '') || '');
    return (0, __hordeExtractPorts____.worldCheckScaffoldStart)(prose) >= 0
        || (0, __hordeExtractPorts____.worldImperativeCheckRequestStart)(prose) >= 0
        || /\b(?:requires|needs|calls for)\s+(?:a|an)\s+(?:[\p{L}\p{N}'-]+\s+){0,3}check\b/iu
            .test((0, __hordeExtractPorts____.stripSpokenDialogue)(prose));
}

function stripWorldCheckScaffolding(text) {
    const source = String(text || '');
    const scaffoldAt = (0, __hordeExtractPorts____.worldCheckScaffoldStart)(source);
    const imperativeAt = (0, __hordeExtractPorts____.worldImperativeCheckRequestStart)(source);
    const cutAt = [scaffoldAt, imperativeAt].filter(index => index >= 0);
    const visible = (cutAt.length ? source.slice(0, Math.min(...cutAt)) : source)
        .replace(/(?:^|\n)\s*(?:\*{3,}|-{3,}|_{3,})\s*$/, '').trim();
    return `${visible ? `${visible}\n\n` : ''}A check is ready. Use the 🎲 Check button to roll before continuing.`;
}

function worldConversationDraft(input, narrative, command, world, session) {
    const request = String(input || '').trim();
    const visible = String(narrative || '').trim();
    if (!hasReadableWorldNarrative(visible) || /<world_turn_receipt>|^[\[{]/i.test(visible)) return null;

    let kind;
    if (['init', 'look', 'continue'].includes(command)) kind = 'command';
    else if (request.length <= 600 && !/[;\n]|\b(?:and then|then I|then we)\b/i.test(request)) {
        if (/^(?:(?:I|we)\s+)?(?:look (?:around|about)|(?:take in|observe|examine) the surroundings|listen(?: (?:carefully|closely))?)[.!? ]*$/i.test(request)) kind = 'observation';
        else if (/^(?:hello|hi|hey|good morning|good evening)[.!? ]*$/i.test(request)
            || /^(?:"[^"\n]+"|“[^”\n]+”)[.!? ]*$/.test(request)) kind = 'speech';
        else if (/^(?:what|who|where|when|why|how)\b/i.test(request)
            && !/\b(?:take|give|buy|sell|consume|drink|eat|attack|hit|unlock|open|close|move|go|walk|run|follow|travel|wait|roll|check|heal|pick up)\b/i.test(request)) kind = 'question';
    }
    if (!kind) return null;

    const account = __hordeExtractPorts____.stripSpokenDialogue(visible);
    if (/\b(?:you|we)\s+(?:have\s+)?(?:receive[ds]?|(?:take|took)(?!\s+(?:in\b|(?:a\s+|one\s+)?(?:look|breath|moment|step)\b))|pocket(?:ed)?|collect(?:ed)?|gain(?:ed)?|acquire[ds]?|buy|bought|sell|sold|pay|paid|consume[ds]?|drink|drank|eat|ate|equip(?:ped)?)\b|\byour\s+(?:inventory|balance|health|hit points)\s+(?:now|increases?|decreases?)\b/i.test(account)) return null;
    // Direct speech can mention a transfer or movement. The narrator still
    // needs a proper receipt to claim it actually happened.
    if (/\b(?:you|we)\s+(?:have\s+)?(?:hand(?:ed)?|give|gave|open(?:ed)?|unlock(?:ed)?|lock(?:ed)?|close[ds]?|drop(?:ped)?|put|plac(?:e|ed)|wear|wore)\b/i.test(account)) return null;
    const view = __hordeExtractPorts____.worldForSession(world, session);
    const current = __hordeExtractPorts____.getLocationRef(view, session.playerLocation);
    const here = new Set((globalThis.HordeWorldLore?.locationChain?.(view,current?.id,session,true) || [])
        .filter(row=>row.kind==='location').map(row=>row.id));
    const claimsOtherLocation = __hordeExtractPorts____.sessionLocations(world, session).some(place => {
        if (place.id === session.playerLocation || here.has(place.id)) return false;
        const name = String(place.name || '').trim();
        if (name.length < 4) return false;
        const escaped = name.replace(/[.*+?^{}()|[\]\\]/g, '\\$&');
        return new RegExp("\\byou(?:'re| are)\\s+(?:now\\s+)?(?:in|at|inside)\\s+(?:the\\s+)?" + escaped + "\\b", 'i').test(account);
    });
    if (claimsOtherLocation) return null;

    return {
        protocol: 'scene_draft_v2', narrative: [{ id: 'conversation', text: visible }],
        actions: kind === 'command' ? [] : [{
            request, kind, status: kind === 'question' ? 'answered' : 'resolved', response_id: 'conversation'
        }],
        events: [], effects: {}, speech: [], commitments: []
    };
}

function worldUnverifiedTurnNotice(world) {
    return (0, __hordeExtractPorts____.worldMovementFallback)('unverified_turn', '', world);
}

function parseExplicitWorldWaitMinutes(input, currentTotalMinutes = null) {
    const source = String(input || '').slice(0, 1200)
        .replace(/[“"][^”"]*[”"]/g, ' ');
    const numbers = { one: 1, two: 2, three: 3, four: 4, five: 5,
        six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11,
        twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
        sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
        twenty: 20, 'twenty-four': 24 };
    const durations = [];
    for (const sentence of source.match(/[^.!?\n]+[.!?]?/g) || []) {
        const clause = sentence.trim();
        if (!/^(?:i|we)\b/i.test(clause) || clause.endsWith('?')) continue;
        const match = clause.match(/^\s*(?:i|we)\b([^.!?]{0,120}?)\bwait\s+(?:for\s+)?(\d{1,3}|twenty-four|twenty|nineteen|eighteen|seventeen|sixteen|fifteen|fourteen|thirteen|twelve|eleven|ten|nine|eight|seven|six|five|four|three|two|one)\s*(hours?|minutes?)\b/i);
        if (!match) continue;
        const lead = String(match[1] || '').replace(/[’]/g, "'");
        if (/\b(?:if|unless|might|may|could|would|should|consider|ask|tell|say|said|imagine|pretend|plan|try|tried|attempt|want|hope)\b|\b(?:do not|don't|never|will not|won't)\s*$/i.test(lead)) continue;
        const amount = Number(match[2]) || numbers[match[2].toLowerCase()] || 0;
        const minutes = amount * (/^hour/i.test(match[3]) ? 60 : 1);
        if (minutes >= 1 && minutes <= 1440) durations.push(minutes);
    }
    // Multiple waits or a hypothetical/question do not authorize the engine
    // to guess how much time the player really spent.
    if (durations.length) return durations.length === 1 ? durations[0] : null;
    if (!Number.isFinite(currentTotalMinutes) || currentTotalMinutes < 0) return null;
    const namedWaits = [];
    for (const sentence of source.match(/[^.!?\n]+[.!?]?/g) || []) {
        const clause = sentence.trim();
        if (!/^(?:i|we)\b/i.test(clause) || clause.endsWith('?')) continue;
        const match = clause.match(/^\s*(?:i|we)\b([^.!?]{0,120}?)\bwait\b([^.!?]{0,120}?)\buntil\s+(?:(just|shortly|immediately)\s+after\s+)?(?:the\s+)?(?:(?:next|following)\s+)?(dawn|daybreak|sunrise|first\s+light)\b/i);
        if (!match) continue;
        const lead = String(match[1] || '').replace(/[’]/g, "'");
        if (/\b(?:if|unless|might|may|could|would|should|consider|ask|tell|say|said|imagine|pretend|plan|try|tried|attempt|want|hope)\b|\b(?:do not|don't|never|will not|won't)\s*$/i.test(lead)) continue;
        const beforeUntil = String(match[2] || '');
        if (/\b(?:if|unless|might|may|could|would|should)\b/i.test(beforeUntil)) continue;
        // The clock's existing dawn/daybreak/sunrise convention is 06:00.
        // "Just after" has no numeric minute in the player's wording; one
        // five-minute clock tick reaches the first deterministic point after it.
        const targetToday = Math.floor(currentTotalMinutes / 1440) * 1440
            + 360 + (match[3] ? 5 : 0);
        const target = targetToday > currentTotalMinutes ? targetToday : targetToday + 1440;
        const minutes = Math.ceil(target - currentTotalMinutes);
        if (minutes >= 1 && minutes <= 1440) namedWaits.push(minutes);
    }
    return namedWaits.length === 1 ? namedWaits[0] : null;
}

function worldNarrativeCompletesExplicitWait(narrative) {
    const prose = String(narrative || '').slice(0, 12000);
    return /\b(?:you|the player)\s+(?:spend|spent|wait(?:ed)?)\s+(?:(?:through|for|until)\s+)?(?:the\s+)?(?:night|hours?|morning|dawn)\b/i.test(prose)
        || /\b(?:you|the player)\s+wait(?:ed)?\b[^.!?\n]{0,100}\b(?:until|through|past)\s+(?:just\s+after\s+)?(?:dawn|first\s+light|daybreak|morning)\b/i.test(prose)
        || /\bfor\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\s+hours?\s*,?\s+(?:you|the player)\s+(?:remain|stay|wait|stand|sit)\b/i.test(prose)
        || /\b(?:hours?\s+(?:pass|passed|later)|after\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+hours?|(?:as\s+)?(?:the\s+)?first\s+(?:grey|gray|morning)\s+light\s+of\s+dawn|as\s+(?:the\s+)?first\s+(?:grey|gray|morning)\s+light|when\s+dawn\s+(?:breaks|comes)|by\s+(?:the\s+)?(?:next\s+)?(?:dawn|morning))\b/i.test(prose);
}

function worldWaitNarrativeContradictsPlayerPresence(world, sess, input, narrative, currentTotalMinutes) {
    if (!(0, __hordeExtractPorts____.parseExplicitWorldWaitMinutes)(input, currentTotalMinutes)
        || !(0, __hordeExtractPorts____.worldNarrativeCompletesExplicitWait)(narrative)) return false;
    const role = String(sess.playerIdentity?.role
        || (world.startingLives || []).find(life => life.id === sess.originId)?.role || '');
    const roleWord = (role.toLowerCase().match(/[a-z]{4,}/g) || []).at(-1);
    if (!roleWord || !/\b(?:watch(?:es|ed|ing)?|glanc(?:es|ed|ing)?)\s+(?:at\s+)?you\b/i
        .test((0, __hordeExtractPorts____.stripSpokenDialogue)(narrative))) return false;
    const spoken = [...String(narrative || '').matchAll(/(?:^|\n)\s*[^\n:]{2,80}:\s*[“"]([^”"\n]{1,500})[”"]/g)]
        .map(match => match[1]);
    return spoken.some(line => new RegExp(`\\bthe\\s+${roleWord}\\s*(?:['’]s|is|has)?\\s+(?:gone\\s+missing|missing|dead|died)\\b`, 'i')
        .test(line));
}

function worldUnmetConditionalSearchClaims(world, sess, validation, narrative) {
    const unmet = (sess.scheduledEvents || []).filter(event => event.conditionResolution === 'player_present'
        && event.conditionResolvedTurn === (sess.turnCount || 1)
        && event.playerAbsentCondition?.action === 'search_party');
    if (!unmet.length) return [];
    const mobilizes = text => /\b(?:organiz|assembl|gather|mobiliz|dispatch|send|summon|call|lead|march|pull)\w*\b[^.!?\n]{0,110}\b(?:search|party|watch|men|guards|scouts)\b/i.test(text)
        || /\b(?:search\s+party|watchmen|men|guards|scouts)\b[^.!?\n]{0,90}\b(?:assembl|gather|mobiliz|depart|march)\w*\b/i.test(text)
        || /\b(?:arriv|appear|form|muster|show(?:ed)?\s+up)\w*\b[^.!?\n]{0,90}\bsearch\s+party\b/i.test(text);
    const plannedOnly = text => /\b(?:if|would|could|might|may|planned?|planning|promised?|intended?|cancelled|called\s+off|never|no|not|didn['’]?t|hasn['’]?t|won['’]?t)\b/i.test(text);
    const assertedMobilization = text => (0, __hordeExtractPorts____.worldNarrativeSentences)(text)
        .some(sentence => mobilizes(sentence) && !plannedOnly(sentence));
    const visible = String((0, __hordeExtractPorts____.stripWorldLedgerDirective)((0, __hordeExtractPorts____.scrubNarrativeArtifacts)(narrative || ''))).slice(0, 12000);
    const narrativeClaim = /\b(?:search\s+party|search\s+(?:the|for)|search\s+tower)\b/i.test(visible)
        && (0, __hordeExtractPorts____.worldNarrativeSentences)((0, __hordeExtractPorts____.stripSpokenDialogue)(visible)).some(sentence =>
            mobilizes(sentence) && !plannedOnly(sentence));
    return unmet.flatMap(event => {
        const promisorId = event.playerAbsentCondition.promisorId;
        const patched = (validation.entityPatches || []).some(patch =>
            patch.entity_id === promisorId && assertedMobilization(String(patch.activity || '')));
        const completed = (validation.acceptedEvents || []).some(action => action.actor_id === promisorId
            && action.status === 'completed'
            && assertedMobilization(`${action.action || ''} ${action.activity || ''} ${action.evidence || ''}`));
        const summarySentences = (0, __hordeExtractPorts____.worldNarrativeSentences)(validation.receipt?.summary || '');
        const summaryClaim = summarySentences.some(sentence => assertedMobilization(sentence));
        const ledgerClaim = assertedMobilization(validation.legacyArgs?.ledger_update || '');
        if (!(patched || completed || summaryClaim || ledgerClaim || narrativeClaim)) return [];
        return [{ reason: 'conditional_deadline_not_met', detail: event.id,
            ...(summaryClaim && !patched && !completed && !ledgerClaim && !narrativeClaim
                ? { summaryOnly: true, safeSummary: summarySentences
                    .filter(sentence => !assertedMobilization(sentence)).join(' ').trim().slice(0, 300) }
                : {}) }];
    });
}

function worldNarratedUncommittedRouteClosures(world, sess, narrative) {
    const locations = ((typeof (0, __hordeExtractPorts____.worldForSession) === 'function' ? (0, __hordeExtractPorts____.worldForSession)(world, sess) : world)
        .locations || []).filter(location => String(location?.name || '').trim().length >= 4);
    const nameCounts = new Map();
    locations.forEach(location => {
        const name = String(location.name).trim().toLowerCase();
        nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
    });
    const namedLocations = locations.filter(location =>
        nameCounts.get(String(location.name).trim().toLowerCase()) === 1);
    const closureTerms = /\b(?:impassable|inaccessible|unreachable|sealed(?:\s+off)?|blocked|closed(?:\s+off)?|cut\s+off|severed|washed\s+(?:out|away)|obliterat(?:ed|es|ing)|vanish(?:ed|es|ing)|erased?|gone|no\s+longer\s+(?:passable|there)|(?:just\s+)?stops?\s+(?:in|at)\s+(?:the\s+)?water)\b/gi;
    const missing = new Map();
    const source = String(narrative || '').slice(0, 12000);
    // A quoted speaker can be followed by a separate narrator assertion on
    // the same line. Remove the attributed quote *with its speaker label* so
    // that later narrator prose is audited instead of skipped as dialogue.
    const withoutLeadingSpeech = source.replace(/(^|\n)\s*(?:[\w.'’-]+\s+){0,4}[\w.'’-]+\s*:\s*[“"][^”"]*[”"]/g,
        '$1');
    const prose = typeof (0, __hordeExtractPorts____.stripSpokenDialogue) === 'function'
        ? (0, __hordeExtractPorts____.stripSpokenDialogue)(withoutLeadingSpeech) : withoutLeadingSpeech;
    for (const sentence of prose.split(/(?<=[.!?])\s+|\n+/).filter(Boolean)) {
        const lower = sentence.toLowerCase();
        if (sentence.trim().endsWith('?')) continue;
        // Unquoted lines and indirect reports are still character testimony,
        // not an omniscient assertion. The player may investigate or try the
        // route; only an observed narrator fact or accepted state can seal it.
        if (/^\s*(?:[\w.'’-]+\s+){0,4}[\w.'’-]+\s*:\s*\S/.test(sentence)
            || /\b(?:according\s+to|reports?|reported|claims?|claimed|says?|said|warns?|warned|insists?|insisted|rumou?rs?)\b/i.test(sentence)) continue;
        if (!/\b(?:road|route|path|bridge|crossing|causeway|entrance|passage|access)\b/i.test(sentence)) continue;
        const mentions = namedLocations.flatMap(location => {
            const name = String(location.name).trim();
            const pattern = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
            return [...sentence.matchAll(pattern)].map(match => ({ location, start: match.index,
                end: match.index + match[0].length }));
        });
        if (!mentions.length) continue;
        for (const term of sentence.matchAll(closureTerms)) {
            const local = lower.slice(Math.max(0, term.index - 60), term.index + term[0].length + 60);
            if (!/\b(?:road|route|path|bridge|crossing|causeway|entrance|passage|access)\b/.test(local)) continue;
            const before = lower.slice(Math.max(0, term.index - 75), term.index);
            const after = lower.slice(term.index + term[0].length, term.index + term[0].length + 100);
            if (/\b(?:if|might|may|could|would|will|perhaps|possibly|rumou?r|fear|predict|threaten|risk|seem|seemed|appears?|appeared)\b/.test(before)
                || /\b(?:if|unless|reopen(?:s|ed)?|open again|passable now|cleared|restored)\b/.test(after)
                || /\b(?:not|never)\s+$/.test(before)) continue;
            const nearest = mentions.map(mention => ({ ...mention,
                gap: Math.max(0, mention.start - (term.index + term[0].length), term.index - mention.end) }))
                .sort((a, b) => a.gap - b.gap)[0];
            if (!nearest || nearest.gap > 110) continue;
            const active = !!(0, __hordeExtractPorts____.worldLocationTravelBlock)(sess, nearest.location.id);
            if (!active) missing.set(nearest.location.id, nearest.location.name);
        }
    }
    return [...missing].map(([id, name]) => ({ id, name }));
}

function worldRouteClosureReceiptRepairInstruction(world, sess, narrative) {
    const missing = (0, __hordeExtractPorts____.worldNarratedUncommittedRouteClosures)(world, sess, narrative);
    if (!missing.length) return '';
    return `\nCRITICAL ROUTE STATE: The authoritative narrator says ${missing.map(location =>
        `${location.name} (id:${location.id})`).join(', ')} became impassable. If that is a completed, physical closure, add state_updates.location_state_updates with the exact location_id and add_conditions:["impassable"]. A summary, ledger sentence, generic "flooded" hazard, or NPC report alone cannot disable travel. Do not convert a quoted or attributed character claim into a physical closure without independent narrated evidence.`;
}

function worldWaitReceiptRepairInstruction(input, narrative, currentTotalMinutes = null) {
    const minutes = (0, __hordeExtractPorts____.parseExplicitWorldWaitMinutes)(input, currentTotalMinutes);
    if (!minutes || !(0, __hordeExtractPorts____.worldNarrativeCompletesExplicitWait)(narrative)) return '';
    return `\nCRITICAL: The scene says the player's explicit ${minutes}-minute wait completed. An empty state_updates:{} and events:[] receipt is invalid. Record exactly one completed time event in events with type:"time" (not "time_event"), actor_id:"player", status:"completed", minutes_elapsed:${minutes}. Do not cancel a scheduled deadline just because its time passed; the engine fires it. If the scene says a named route became impassable, sealed, or cut off, record state_updates.location_state_updates with that exact location_id and add_conditions:["impassable"] (or another explicit route-blocking condition). A ledger sentence or summary alone does not close the route. Do not invent an unobserved injury or death.`;
}

function restoreExplicitWorldWaitOnReceiptRepair(receipt, input, narrative, currentTotalMinutes = null) {
    const minutes = (0, __hordeExtractPorts____.parseExplicitWorldWaitMinutes)(input, currentTotalMinutes);
    if (!minutes || !(0, __hordeExtractPorts____.worldNarrativeCompletesExplicitWait)(narrative)
        || !isPlainObject(receipt) || !Array.isArray(receipt.events)
        || !isPlainObject(receipt.state_updates)) return receipt;
    const narratedDurations = [
        ...String(narrative).matchAll(/\b(?:you|the player)\s+(?:wait(?:ed)?|spend|spent)\s+(?:for\s+)?(\d{1,3}|[a-z-]+)\s*(hours?|minutes?)\b/gi),
        ...String(narrative).matchAll(/\bfor\s+(\d{1,3}|[a-z-]+)\s*(hours?|minutes?)\s*,?\s+(?:you|the player)\s+(?:remain|stay|wait|stand|sit)\b/gi)
    ];
    if (narratedDurations.some(match => {
        const claimed = (0, __hordeExtractPorts____.parseExplicitWorldWaitMinutes)(`I wait ${match[1]} ${match[2]}.`);
        return claimed && claimed !== minutes;
    })) return receipt;
    if (receipt.events.some(event => event?.type === 'time')
        || Number(receipt.state_updates.time_skip_minutes) > 0) return receipt;
    return {
        ...receipt,
        events: [{ type: 'time', actor_id: 'player', status: 'completed',
            minutes_elapsed: minutes, witnessed_by: ['player'],
            evidence: `Player explicitly waited ${minutes} minutes.` }, ...receipt.events]
    };
}

function omitUnnamedWorldRepairCrowd(receipt, narrative) {
    const introduced = receipt?.state_updates?.npc_introduced;
    if (!Array.isArray(introduced) || !introduced.length) return receipt;
    const otherFields = JSON.stringify({ ...receipt,
        state_updates: { ...receipt.state_updates, npc_introduced: undefined } }).toLowerCase();
    let unsupportedReference = false;
    const remaining = introduced.filter(person => {
        const name = String(person?.name || '').trim();
        const id = String(person?.id || '').trim();
        const placeholder = /^(?:villager|guard|townsperson|local|person|stranger|watchman)\s+[1-9]\d?$/i.test(name)
            && id.toLowerCase() === name.toLowerCase().replace(/\s+/g, '_');
        if (!placeholder) return true;
        const namedInStory = String(narrative || '').toLowerCase().includes(name.toLowerCase());
        const referencedElsewhere = otherFields.includes(`"${id.toLowerCase()}"`);
        if (referencedElsewhere && !namedInStory) unsupportedReference = true;
        return namedInStory || referencedElsewhere;
    });
    // A fake named actor that participates in the scene or an event cannot
    // be safely erased. Reject that repair rather than canonizing the actor.
    if (unsupportedReference) return null;
    if (remaining.length === introduced.length) return receipt;
    const stateUpdates = { ...receipt.state_updates };
    if (remaining.length) stateUpdates.npc_introduced = remaining;
    else delete stateUpdates.npc_introduced;
    return { ...receipt, state_updates: stateUpdates };
}

function worldUnverifiedWaitNotice(world, sess, minutes, replyFailed = false) {
    const clock = (0, __hordeExtractPorts____.getWorldTimeData)(world, sess);
    const hour = clock.hours24 % 12 || 12;
    const when = `Day ${clock.days}, ${hour}:${String(clock.mins).padStart(2, '0')} ${clock.hours24 >= 12 ? 'PM' : 'AM'}`;
    const duration = minutes % 60 === 0 ? `${minutes / 60} hour${minutes === 60 ? '' : 's'}`
        : minutes < 60 ? `${minutes} minutes` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
    const due = (sess.scheduledEvents || []).filter(event => event.urgent === true
        && event.status === 'triggered' && event.lastTriggeredTurn === sess.turnCount
        && (event.reportedWarning || !event.locationId || event.locationId === sess.playerLocation));
    const aftermath = due.length
        ? ` ${due.slice(0, 2).map(event => `Deadline reached: ${event.title}. ${event.reportedWarning
            ? 'The warned harm is not confirmed.' : 'Check the World state for its consequence.'}`).join(' ')}` : '';
    const unmet = (sess.scheduledEvents || []).filter(event => event.conditionResolution === 'player_present'
        && event.conditionResolvedTurn === sess.turnCount).slice(0, 2);
    const avoided = unmet.length ? ` ${unmet.map(event => {
        const place = (0, __hordeExtractPorts____.getLocationRef)(world, event.playerAbsentCondition?.returnLocationId)?.name || 'the meeting place';
        return `You remained at ${place}; the condition for ${event.title} was not met, so that promised search did not start.`;
    }).join(' ')}` : '';
    return `You waited ${duration}. The world clock is now ${when}.${aftermath}${avoided} ${replyFailed
        ? 'The DM reply failed, but your wait was saved. Continue from here.'
        : "The DM's unverified story was discarded; no unverified outcome became canon. Continue or Reroll for a new scene."}`;
}

function worldMissingCheckNotice() {
    return 'The DM asked for a check but did not register one, so no roll or outcome was applied. Use the 🎲 Check button to create the roll yourself, or Reroll this response.';
}

function worldChecksDisabledNotice() {
    return 'The DM asked for a check, but this World has checks disabled. No roll or check outcome was applied. Change the World rules to enable checks, or Reroll this response.';
}

function worldResolvedCheckNotice(result) {
    const label = String(result?.label || 'The check').trim().slice(0, 120);
    const total = Number(result?.total);
    const difficulty = Number(result?.difficulty);
    const comparison = Number.isFinite(total) && Number.isFinite(difficulty)
        ? ` (${total} vs ${difficulty})` : '';
    const settled = String(result?.narrativeOutcome || '').trim();
    if (settled) return `${settled}\n\n${label} ${result?.success ? 'succeeded' : 'failed'}${comparison}.`;
    return `${label} ${result?.success ? 'succeeded' : 'failed'}${comparison}. The engine saved the result, but the DM did not provide a settled scene. Review the current World state, then Continue or Reroll this response.`;
}

function worldConflictingNarrativeNotice(world) {
    return (0, __hordeExtractPorts____.worldMovementFallback)('conflicting_narrative', '', world);
}

function worldInventoryUnits(session, query, exact = true) {
    const target = String(query || '').trim().toLowerCase();
    if (!target) return 0;
    return (Array.isArray(session?.inventory) ? session.inventory : []).reduce((total, item) => {
        const name = String(globalThis.HordeRpgMechanics?.itemName(item) || item?.name || item || '')
            .trim().toLowerCase();
        if (!(exact ? name === target : name.includes(target))) return total;
        const quantity = typeof item === 'object' && item !== null ? Number(item.quantity) : 1;
        return total + (Number.isFinite(quantity) && quantity > 0 ? quantity : 1);
    }, 0);
}

function worldLockedExitClaimConflict(world, sess, text) {
    const view = typeof (0, __hordeExtractPorts____.worldForSession) === 'function' ? (0, __hordeExtractPorts____.worldForSession)(world, sess) : world;
    const current = (0, __hordeExtractPorts____.getLocationRef)(view, sess.playerLocation);
    if (!current) return null;
    const locked = (current.exits || []).filter(exit => exit && typeof exit === 'object'
        && (exit.allowCheckUnlock === true || String(exit.requiredItem || '').trim())
        && !(0, __hordeExtractPorts____.worldExitRequirement)(sess, exit, current.id, '', world).ok);
    if (!locked.length) return null;
    const sentences = (0, __hordeExtractPorts____.worldNarrativeSentences)((0, __hordeExtractPorts____.stripSpokenDialogue)(String(text || '')));
    const claim = sentences.find(sentence => {
        if ((0, __hordeExtractPorts____.worldNegatedActionClaim)(sentence)
            || /\b(?:try|tried|attempt|attempted|could|would|might|should|if|before|not yet|ask|asks|asked)\b/i.test(sentence)) return false;
        const saysOpen = /\b(?:you|player)\b[^.!?]{0,60}\b(?:successfully\s+)?(?:unlocked|opened|picked)\b[^.!?]{0,40}\b(?:gate|door|barrier|lock|latch)\b/i.test(sentence)
            || /\b(?:gate|door|barrier|lock|bolt|latch|way|passage|entrance)\b[^.!?]{0,70}\b(?:swings?|slides?|clicks?|snaps?|is|was|stands?|lies?|has|had|gives?|opens?|unlocks?)\b[^.!?]{0,20}\b(?:open|unlocked|wide|back|free|way)\b/i.test(sentence);
        if (!saysOpen) return false;
        if (locked.length === 1) return true;
        return locked.some(exit => {
            const target = (0, __hordeExtractPorts____.resolveWorldExitTarget)(view, exit);
            return target && String(sentence).toLowerCase().includes(String(target.name).toLowerCase());
        });
    });
    return claim ? { reason: 'uncommitted_exit_unlock_claim', detail: current.id } : null;
}

function worldAbsentLocationAliases(world, location) {
    const full = String(location?.name || '').trim();
    if (!full) return [];
    const last = full.match(/[\p{L}\p{N}]{5,}$/u)?.[0] || '';
    const sameLast = last && (world.locations || []).filter(candidate =>
        String(candidate.name || '').toLocaleLowerCase().match(/[\p{L}\p{N}]{5,}$/u)?.[0] === last.toLocaleLowerCase());
    return [...new Set([full, sameLast?.length === 1 ? last : ''].filter(Boolean))];
}

function worldAbsentPersonRefs(npc) {
    const variants = (0, __hordeExtractPorts____.npcReferenceVariants)(npc).filter(value => value.length >= 3);
    const role = String(npc?.description || '').match(/^\s*(?:a|an|the)?\s*(?:missing|lost|captured|trapped)\s+([\p{L}]{4,})\b/iu)?.[1] || '';
    return [...new Set([...variants, role].filter(Boolean))];
}

function worldAbsentNpcIsSearchFocus(sess, npc) {
    if (/^\s*(?:a|an|the)?\s*(?:missing|lost|captured|trapped)\b/i.test(String(npc?.description || ''))) return true;
    const names = (0, __hordeExtractPorts____.npcReferenceVariants)(npc).filter(value => value.length >= 3);
    return (sess.quests || []).some(quest => {
        if (quest.status !== 'active') return false;
        const source = `${quest.title || ''} ${quest.description || ''} ${(quest.objectives || []).map(item => item.text || '').join(' ')}`;
        return /\b(?:find|locate|search|rescue|missing|fate|captive|captured)\b/i.test(source)
            && names.some(name => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(source));
    });
}

function worldNpcHasWhereaboutsEvidence(world, sess, speaker, target, location) {
    if (sess.entityStates?.[speaker.id]?.location === location.id) return true;
    const escapedRefs = (0, __hordeExtractPorts____.worldAbsentPersonRefs)(target).map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const escapedLocations = (0, __hordeExtractPorts____.worldAbsentLocationAliases)(world, location)
        .map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!escapedRefs.length || !escapedLocations.length) return false;
    const person = new RegExp(`\\b(?:${escapedRefs.join('|')})\\b`, 'i');
    const place = new RegExp(`\\b(?:${escapedLocations.join('|')})\\b`, 'i');
    const own = [speaker.description, speaker.persona,
        ...(globalThis.HordeWorldLore?.knowledge(world, speaker.id) || []).map(f => f.text),
        ...(globalThis.HordeNpcBeliefs?.project(sess.entityStates?.[speaker.id]?.observations).active
            || sess.entityStates?.[speaker.id]?.observations || [])
            .filter(item => typeof item === 'string' || (item?.contradicted !== true
                && item?.allowedToShare !== false && item?.allowed_to_share !== false
                && !item?.belief?.guess && item?.evidenceMode !== 'inference'
                && !['suspected', 'believed', 'inferred'].includes(String(item?.sourceType || item?.source || '').toLowerCase())))
            .map(item => typeof item === 'string' ? item : item?.text || item?.observation || '')];
    return own.some(source => {
        const text = String(source || '').slice(0, 3000);
        const people = [...text.matchAll(new RegExp(person.source, 'ig'))].slice(0, 12);
        const places = [...text.matchAll(new RegExp(place.source, 'ig'))].slice(0, 12);
        return people.some(personMatch => places.some(placeMatch =>
            Math.abs((personMatch.index || 0) - (placeMatch.index || 0)) <= 160));
    });
}

function worldAttributedNpcQuotes(world, narrative) {
    const quotes = [];
    let carried = null;
    for (const paragraph of String(narrative || '').split(/\n{2,}/).slice(0, 80)) {
        const screenplay = /^\s*(?:\*\*)?([^:*\n]{2,60})(?:\*\*)?:\s+([\s\S]+)$/.exec(paragraph);
        if (screenplay) {
            const speaker = (0, __hordeExtractPorts____.worldSpeakerAliases)(world).find(alias =>
                alias.value.toLocaleLowerCase() === screenplay[1].trim().toLocaleLowerCase())?.entity;
            if (speaker) { quotes.push({ speaker, text: screenplay[2] }); carried = speaker; continue; }
        }
        for (const match of paragraph.matchAll(/“([^”\n]+)”|"([^"\n]+)"/g)) {
            const start = match.index || 0;
            const speaker = (0, __hordeExtractPorts____.worldDialogueSpeaker)(world, paragraph, start, start + match[0].length, carried);
            if (speaker) { quotes.push({ speaker, text: match[1] || match[2] }); carried = speaker; }
        }
        if (!/“[^”\n]+”|"[^"\n]+"/.test(paragraph)) carried = (0, __hordeExtractPorts____.worldNarrativeFocus)(world, paragraph, carried);
    }
    return quotes.slice(0, 80);
}

function worldUnprovenNpcWhereaboutsClaims(world, sess, narrative, playerInput = '') {
    if (!world || !sess) return [];
    const inputTargets = (0, __hordeExtractPorts____.findReferencedWorldNpcs)(world, sess, playerInput)
        .filter(npc => sess.entityStates?.[npc.id]?.location !== sess.playerLocation);
    const focusedInputTargets = inputTargets.filter(npc => (0, __hordeExtractPorts____.worldAbsentNpcIsSearchFocus)(sess, npc));
    const claims = [];
    for (const { speaker, text } of (0, __hordeExtractPorts____.worldAttributedNpcQuotes)(world, narrative)) {
        if (sess.entityStates?.[speaker.id]?.location !== sess.playerLocation) continue;
        const targets = (0, __hordeExtractPorts____.findReferencedWorldNpcs)(world, sess, text)
            .concat(inputTargets).filter((npc, index, all) => all.findIndex(other => other.id === npc.id) === index)
            .filter(npc => npc.id !== speaker.id && sess.entityStates?.[npc.id]?.location !== sess.playerLocation)
            .slice(0, 8);
        for (const target of targets) {
            const location = (0, __hordeExtractPorts____.getLocationRef)(world, sess.entityStates?.[target.id]?.location);
            if (!location || (0, __hordeExtractPorts____.worldNpcHasWhereaboutsEvidence)(world, sess, speaker, target, location)) continue;
            const places = (0, __hordeExtractPorts____.worldAbsentLocationAliases)(world, location)
                .map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
            const locationClaim = new RegExp(`\\b(?:in|inside|at|beneath|under|within)\\s+(?:(?:the|that|this|a|an)\\s+)?(?:${places.join('|')})\\b`, 'ig');
            const refs = (0, __hordeExtractPorts____.worldAbsentPersonRefs)(target)
                .map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
            const namedPerson = new RegExp(`\\b(?:${refs.join('|')})\\b`, 'i');
            const soleInputTarget = (inputTargets.length === 1 && inputTargets[0].id === target.id)
                || (focusedInputTargets.length === 1 && focusedInputTargets[0].id === target.id);
            for (const placeMatch of text.matchAll(locationClaim)) {
                const placeAt = placeMatch.index || 0;
                const sentenceStart = Math.max(text.lastIndexOf('.', placeAt), text.lastIndexOf('!', placeAt),
                    text.lastIndexOf('?', placeAt)) + 1;
                const beforePlace = text.slice(sentenceStart, placeAt);
                const subject = beforePlace.slice(-120);
                const personTiedToPlace = namedPerson.test(subject)
                    || (soleInputTarget && /\b(?:he|she|they|him|her|them|citizen|person|someone|prisoner|captive)\b/i.test(subject));
                if (!personTiedToPlace) continue;
                const clauseStart = Math.max(beforePlace.lastIndexOf(','), beforePlace.lastIndexOf(';')) + 1;
                const assertionClause = beforePlace.slice(clauseStart);
                if (/\b(?:if|perhaps|maybe|possibly|suspect|guess|wonder|think|believe|rumou?r|heard|seems?|appears?|likely|probably)\b/i.test(assertionClause)
                    || /\b(?:might|may|could)\s+(?:still\s+|actually\s+|possibly\s+)?(?:be|have\s+been)\b/i.test(assertionClause)) continue;
                claims.push({ reason: 'npc_unproven_absent_whereabouts',
                    detail: `${speaker.name} stated ${target.name}'s unproven location (${location.id}).`,
                    quote: text, locationPhrase: placeMatch[0], targetName: target.name });
                break;
            }
        }
    }
    return claims;
}

function worldRedactUnprovenNpcWhereabouts(world, sess, narrative, playerInput = '') {
    let safeText = String(narrative || '');
    const redacted = [];
    for (let pass = 0; pass < 8; pass++) {
        const claim = (0, __hordeExtractPorts____.worldUnprovenNpcWhereaboutsClaims)(world, sess, safeText, playerInput)[0];
        if (!claim) break;
        const sentenceAt = claim.quote.indexOf(claim.locationPhrase);
        if (sentenceAt < 0) break;
        const sentenceStart = Math.max(claim.quote.lastIndexOf('.', sentenceAt),
            claim.quote.lastIndexOf('!', sentenceAt), claim.quote.lastIndexOf('?', sentenceAt)) + 1;
        const endOffsets = ['.', '!', '?'].map(mark => claim.quote.indexOf(mark, sentenceAt)).filter(value => value >= 0);
        const sentenceEnd = endOffsets.length ? Math.min(...endOffsets) + 1 : claim.quote.length;
        const sentence = claim.quote.slice(sentenceStart, sentenceEnd);
        const directLocationClaim = /\b(?:is|was|remains?|stays?|lies?|sits?|has been|had been)\s*$/i
            .test(claim.quote.slice(sentenceStart, sentenceAt).trim());
        const unverifiedCondition = /\b(?:dead|alive|captive|captured|restrained|imprisoned|trapped|held hostage)\b/i
            .test(sentence);
        const replacement = directLocationClaim || unverifiedCondition
            ? ` I don't yet know where ${claim.targetName} is.`
            : sentence.replace(claim.locationPhrase, 'out there');
        const revisedQuote = claim.quote.slice(0, sentenceStart) + replacement
            + claim.quote.slice(sentenceEnd);
        if (revisedQuote === claim.quote || !safeText.includes(claim.quote)) break;
        safeText = safeText.replace(claim.quote, revisedQuote);
        redacted.push(claim);
    }
    return { text: safeText, claims: redacted };
}

function worldWithoutUnprovenNpcObservations(world, sess, rawReceipt, playerInput = '') {
    if (!rawReceipt || typeof rawReceipt !== 'object') return { receipt: rawReceipt, dropped: 0 };
    if (!Array.isArray(rawReceipt.npc_observations)
        && !Array.isArray(rawReceipt.state_updates?.npc_observations)
        && !(Array.isArray(rawReceipt.events) && rawReceipt.events.some(event => event?.type === 'observation')))
        return { receipt: rawReceipt, dropped: 0 };
    const receipt = structuredClone(rawReceipt);
    let dropped = 0;
    const unsupported = (npcRef, observation) => {
        const npcId = (0, __hordeExtractPorts____.resolveNpcId)(world, npcRef, sess);
        const speaker = (0, __hordeExtractPorts____.sessionNpcs)(world, sess).find(npc => npc.id === npcId);
        if (!speaker || !observation) return false;
        const attributed = `${speaker.name}: “${String(observation).replace(/[“”]/g, '')}”`;
        return (0, __hordeExtractPorts____.worldUnprovenNpcWhereaboutsClaims)(world, sess, attributed, playerInput).length > 0;
    };
    const filterObservations = values => (Array.isArray(values) ? values.filter(item => {
        const remove = unsupported(item?.npc_id, item?.observation);
        if (remove) dropped++;
        return !remove;
    }) : values);
    if (Array.isArray(receipt.npc_observations))
        receipt.npc_observations = filterObservations(receipt.npc_observations);
    if (Array.isArray(receipt.state_updates?.npc_observations))
        receipt.state_updates.npc_observations = filterObservations(receipt.state_updates.npc_observations);
    if (Array.isArray(receipt.events)) receipt.events = receipt.events.filter(event => {
        if (event?.type !== 'observation') return true;
        const remove = unsupported(event.actor_id, event.observation || event.fact);
        if (remove) dropped++;
        return !remove;
    });
    return { receipt, dropped };
}

function worldClockClaimIsHistorical(narrative, anchorIndex, anchorLength) {
    const text = String(narrative || '');
    const index = Number(anchorIndex);
    const afterClock = text.slice(index + anchorLength);
    if (/^\s*(?:yesterday|last\s+(?:night|morning|evening|week|month|year))\b/i.test(afterClock)) return true;
    const lineStart = text.lastIndexOf('\n', index) + 1;
    const lineEnd = text.indexOf('\n', index);
    const line = text.slice(lineStart, lineEnd < 0 ? text.length : lineEnd);
    const future = /\b(?:will|shall|must|need\s+to|have\s+to|has\s+to|tomorrow|tonight|or\s+else|otherwise|unless)\b|['’]ll\b/i.test(line);
    return !future && /\b(?:yesterday|previously|ago|last\s+(?:night|morning|evening|week|month|year)|used\s+to|was|were|had|arrived|returned|finished|delivered|left|closed|died|ended|expired|missed|passed)\b/i.test(line);
}

function worldNarratedUrgentClockClaim(narrative) {
    // A clock mention alone is not a new obligation. In particular, testimony
    // about yesterday and routine opening/meal times must remain ordinary prose.
    // Normalize dotted clock suffixes before splitting so "4 p.m. or else..."
    // stays in the same sentence as the consequence that makes it urgent.
    const prose = String(narrative || '').split(/<details\b/i)[0]
        .replace(/\b([ap])\.m\./gi, '$1m');
    const clock = /\b(?:deadline\s+(?:is|at|falls?\s+at)|by|before|within)\s+(?:today\s+|tomorrow\s+|tonight\s+)?(?:\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d+\s*(?:minutes?|hours?)|midnight|dawn|daybreak|sunrise|first\s+light|noon|sunset|dusk)\b/i;
    for (const sentence of (0, __hordeExtractPorts____.worldNarrativeSentences)(prose)) {
        const match = sentence.match(clock);
        if (!match) continue;
        if ((0, __hordeExtractPorts____.worldClockClaimIsHistorical)(sentence, match.index, match[0].length)
            || /\b(?:no|not\s+(?:a|any)|no\s+longer)\s+(?:urgent\s+)?deadline\b|\bdeadline\b[^.!?]{0,40}\b(?:cancelled|canceled|withdrawn|no\s+longer|does\s+not|is\s+not|isn['’]t)\b/i.test(sentence)) continue;
        const obligation = /\b(?:deadline|due|must|need\s+to|have\s+to|has\s+to|or\s+else|otherwise)\b/i.test(sentence);
        const consequence = /\b(?:risk\w*|danger|drown\w*|die|dies|kill\w*|flood\w*|collapse\w*|fail\w*|expire\w*|closes?|miss\w*|lose|lost|trap\w*|stranded|block\w*|attack\w*|burn\w*|destroy\w*|impassable|unreachable)\b|too\s+late|cut\s+off/i.test(sentence);
        if (obligation || consequence) return match[0];
    }
    return '';
}

function worldPassagePresenceConflicts(world, beforeSession, receipt) {
    const phase = (0, __hordeExtractPorts____.safeJsonClone)(beforeSession);
    if (receipt.start_scene) {
        phase.playerLocation = receipt.start_scene.player_location_id;
        phase.entityStates ||= {};
        for (const [id, location] of Object.entries(receipt.start_scene.actor_locations)) {
            phase.entityStates[id] ||= {};
            phase.entityStates[id].location = location;
        }
    }
    const conflicts = [];
    const outcomes = new Map((receipt.action_results || []).map(result =>
        [result.action_id, result.outcome]));
    const movedActors = new Set();
    const applyMove = event => {
        movedActors.add(event.actor_id);
        if (event.actor_id === 'player') phase.playerLocation = event.to_location_id;
        else {
            phase.entityStates ||= {};
            phase.entityStates[event.actor_id] ||= {};
            phase.entityStates[event.actor_id].location = event.to_location_id;
        }
    };
    for (const passage of receipt.passages) {
        if (passage.action_id && outcomes.has(passage.action_id)
            && !['succeeded', 'failed', 'pending'].includes(outcomes.get(passage.action_id))) continue;
        const moves = receipt.events.filter(event => event.type === 'movement'
            && event.status === 'completed' && event.passage_id === passage.id);
        // An arrival makes the actor visible in its arrival passage. A departure
        // takes effect after that passage, so earlier speech remains legitimate.
        for (const move of moves) if (move.actor_id === 'player'
            || move.to_location_id === phase.playerLocation) applyMove(move);
        (0, __hordeExtractPorts____.detectNarratedPresence)(world, phase, passage.text, { includePinned: true })
            .forEach(hit => conflicts.push({ reason: 'uncommitted_npc_presence_claim', detail: hit.evidence }));
        (0, __hordeExtractPorts____.detectNarratedDepartures)(world, phase, passage.text)
            .filter(hit => !moves.some(move => move.actor_id === hit.id
                && move.to_location_id !== phase.playerLocation))
            .forEach(hit => conflicts.push({ reason: 'uncommitted_npc_departure_claim', detail: hit.evidence }));
        const prose = (0, __hordeExtractPorts____.stripSpokenDialogue)(passage.text);
        for (const npc of (0, __hordeExtractPorts____.sessionNpcs)(world, phase)) {
            if (phase.entityStates?.[npc.id]?.location !== phase.playerLocation
                || movedActors.has(npc.id)
                || moves.some(move => move.actor_id === npc.id)) continue;
            const named = (0, __hordeExtractPorts____.narratedNpcNameVariants)(world, phase, npc).some(variant => {
                const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                return new RegExp(`\\b${escaped}\\b`, 'iu').test(prose);
            });
            if (named && (/\b(?:folgt|begleitet|tritt|geht|läuft|schreitet|follows|accompanies|steps|walks|enters)\b[^.!?\n]{0,100}\b(?:durch|through|into)\b[^.!?\n]{0,55}\b(?:tor|tür|pforte|schwelle|durchgang|gate|door|portal|threshold|entrance|exit)\b/iu.test(prose)
                || /\b(?:folgt|begleitet|follows|accompanies)\b[^.!?\n]{0,110}(?:\b(?:betret\w*|enter\w*)\b[^.!?\n]{0,45}\b(?:raum|zimmer|halle|ort|room|hall|place)\b|\b(?:raum|zimmer|halle|ort|room|hall|place)\b[^.!?\n]{0,45}\b(?:betret\w*|enter\w*)\b)/iu.test(prose)))
                conflicts.push({ reason: 'uncommitted_npc_passage_claim', detail: npc.id });
        }
        for (const move of moves) applyMove(move);
    }
    return conflicts;
}

function worldFinalNarrativeConflicts(world, beforeSession, afterSession, narrative, playerInput = '', receipt = null, committedDoor = null) {
    if (!beforeSession || !afterSession) return [];
    const modules = (0, __hordeExtractPorts____.normalizeWorldGameRules)(world).modules;
    const sentences = (0, __hordeExtractPorts____.worldNarrativeSentences)((0, __hordeExtractPorts____.scrubNarrativeArtifacts)(narrative));
    const conflicts = [];
    const playerActivity = String(afterSession.playerActivity || '');
    if (/\b(?:sitz\w*|sit\w*|seated)\b/iu.test(playerActivity)
        && /\b(?:setz(?:e)?\s+dich|nimm\s+platz|sit\s+down|take\s+a\s+seat)\b/iu
            .test(String(narrative || ''))
        && !/\b(?:setz(?:e)?\s+dich\s+nicht|don'?t\s+sit\s+down)\b/iu
            .test(String(narrative || '')))
        conflicts.push({ reason: 'player_already_seated', detail: playerActivity.slice(0, 100) });
    conflicts.push(...(0, __hordeExtractPorts____.worldUnmetConditionalSearchClaims)(world, afterSession, {
        receipt: {}, legacyArgs: {}, entityPatches: [], acceptedEvents: []
    }, narrative));
    const lockedExitClaim = (0, __hordeExtractPorts____.worldLockedExitClaimConflict)(world, afterSession, narrative);
    if (lockedExitClaim) conflicts.push(lockedExitClaim);
    // A completed interaction event describes an attempt's result, but cannot
    // itself change the mapped door. Require the authoritative shared lock to
    // be open before accepting a receipt that reports a successful unlock.
    for (const event of Array.isArray(receipt?.events) ? receipt.events : []) {
        if (event?.type !== 'interaction' || event.status !== 'completed'
            || !['unlock', 'open'].includes(String(event.action || '').toLowerCase())) continue;
        const doorId = String(event.target_id || '');
        if (!doorId) continue;
        const authoredLockedDoor = (world.locations || []).some(location =>
            (location.exits || []).some(exit => exit?.doorId === doorId
                && exit.lockState === 'locked'));
        if (authoredLockedDoor && afterSession.unlockedExits?.[doorId] !== true)
            conflicts.push({ reason: 'uncommitted_door_opening', detail: doorId });
    }
    const startLocation = (0, __hordeExtractPorts____.getLocationRef)(world, beforeSession.playerLocation);
    const namedInput = (0, __hordeExtractPorts____.normalizeLocationSearchText)(playerInput);
    const namedNarrative = (0, __hordeExtractPorts____.normalizeLocationSearchText)(narrative);
    const lockedDoors = (startLocation?.exits || []).map(exit => ({ exit,
        target: (0, __hordeExtractPorts____.resolveWorldExitTarget)(world, exit) })).filter(({ exit, target }) =>
        target && exit.lockState === 'locked');
    for (const { exit, target } of lockedDoors) {
        const doorId = String(exit.doorId || '');
        if (!doorId || afterSession.unlockedExits?.[doorId] === true) continue;
        const name = (0, __hordeExtractPorts____.normalizeLocationSearchText)(target.name);
        if (!(name && (namedInput.includes(name) || namedNarrative.includes(name))
            || lockedDoors.length === 1)) continue;
        const claimedOpen = (0, __hordeExtractPorts____.worldNarrativeSentences)((0, __hordeExtractPorts____.stripSpokenDialogue)(narrative)).some(sentence =>
            /\b(?:door|gate)\b[^.!?]{0,100}\b(?:swings?\s+open|opens?|opened|unlocks?|unlocked)\b|\b(?:open|opened|unlock|unlocked)\b[^.!?]{0,100}\b(?:door|gate)\b/i.test(sentence)
            && !(0, __hordeExtractPorts____.worldNegatedActionClaim)(sentence)
            && !/\b(?:try|tried|attempt|attempted|could|would|might|refus(?:e|es|ed)|fail(?:s|ed)?|cannot|can't|won't|not)\b/i.test(sentence));
        if (claimedOpen && !conflicts.some(item => item.reason === 'uncommitted_door_opening'
            && item.detail === doorId))
            conflicts.push({ reason: 'uncommitted_door_opening', detail: doorId });
    }
    if (committedDoor?.action === 'locked' && committedDoor.committed) {
        const account = (0, __hordeExtractPorts____.stripSpokenDialogue)(narrative);
        const inventedOneWayLock = /\b(?:lock|bolt|mechanism)\b[^.!?]{0,65}\bone[ -]?way\b|\bsecured\s+only\s+from\b[^.!?]{0,70}\bside\b/i.test(account)
            && !/\b(?:no|not|never)\s+(?:a\s+)?one[ -]?way\b/i.test(account);
        if (inventedOneWayLock || /\b(?:key|lock|bolt)\b[^.!?]{0,100}\b(?:refuses? to (?:turn|rotate|lock)|fails? to (?:turn|rotate|lock)|cannot (?:turn|rotate|lock)|won'?t (?:turn|rotate|lock)|stays? (?:stationary|open)|remains? (?:stationary|open))\b|\bdoor\b[^.!?]{0,100}\b(?:remains?|stays?)\s+(?:open|unlocked|a\s+(?:gap|yawning\s+gap))\b/i.test(account))
            conflicts.push({ reason: 'contradicted_precommitted_door', detail: committedDoor.toId });
    }
    (0, __hordeExtractPorts____.worldNarratedUncommittedRouteClosures)(world, afterSession, narrative)
        .forEach(location => conflicts.push({ reason: 'uncommitted_route_closure', detail: location.id }));
    // The receipt, not its presentation writer, decides who entered the scene.
    // An audit entry alone is too late: the false arrival would already be
    // visible to the player and could contaminate the next turn's context.
    if (Array.isArray(receipt?.passages)) conflicts.push(...(0, __hordeExtractPorts____.worldPassagePresenceConflicts)(world, beforeSession, receipt));
    else {
        (0, __hordeExtractPorts____.detectNarratedPresence)(world, afterSession, narrative, { includePinned: true }).forEach(hit =>
            conflicts.push({ reason: 'uncommitted_npc_presence_claim', detail: hit.evidence }));
        (0, __hordeExtractPorts____.detectNarratedDepartures)(world, afterSession, narrative).forEach(hit =>
            conflicts.push({ reason: 'uncommitted_npc_departure_claim', detail: hit.evidence }));
    }
    conflicts.push(...(0, __hordeExtractPorts____.worldNarratedNpcLocationConflicts)(world, afterSession, narrative));
    const currentUrgentEvents = Array.isArray(receipt?.state_updates?.world_events)
        ? receipt.state_updates.world_events : [];
    const existingUrgentEvents = Array.isArray(afterSession.scheduledEvents)
        ? afterSession.scheduledEvents : [];
    if (receipt && !currentUrgentEvents.some(event =>
        event?.status === 'scheduled' && event?.urgent === true)
        && !existingUrgentEvents.some(event =>
            event?.status === 'scheduled' && event?.urgent === true)) {
        // A newly stated clock deadline is a durable, player-known stake. It
        // must have been part of the accepted receipt, not invented by the
        // tool-free narrator. This conservative guard only looks for explicit
        // deadlines; it never tries to turn prose into a state transaction.
        const clockDeadline = (0, __hordeExtractPorts____.worldNarratedUrgentClockClaim)(narrative);
        if (clockDeadline) conflicts.push({ reason: 'uncommitted_urgent_deadline',
            detail: clockDeadline.slice(0, 100) });
    }
    const committedEvents = (Array.isArray(afterSession.turnEvents) ? afterSession.turnEvents : [])
        .filter(event => event?.committed === true
            && event.world_state_version === afterSession.worldStateVersion);
    if (modules.inventory) {
        const ownedConsumables = (Array.isArray(beforeSession.inventory) ? beforeSession.inventory : [])
            .map(item => String(globalThis.HordeRpgMechanics?.itemName(item) || item?.name || item || '').trim())
            .filter(name => name && /\b(?:draught|potion|elixir|medicine|ration|food|drink|meal|pill|dose|water|bread|fruit)\b/i.test(name));
        [...new Set(ownedConsumables)].forEach(name => {
            if (!sentences.some(sentence => (0, __hordeExtractPorts____.worldPlayerConsumptionClaim)(sentence)
                && (0, __hordeExtractPorts____.worldConsumptionMentionsItem)(sentence, name, ownedConsumables))) return;
            const typedConsumption = committedEvents.some(event => event.type === 'inventory'
                && event.actor_id === 'player'
                && ['remove', 'lose', 'consume', 'give', 'drop'].includes(event.action)
                && (0, __hordeExtractPorts____.worldItemReferenceMatches)(event.item, name, ownedConsumables));
            if ((0, __hordeExtractPorts____.worldInventoryUnits)(afterSession, name) >= (0, __hordeExtractPorts____.worldInventoryUnits)(beforeSession, name)
                && !typedConsumption) {
                conflicts.push({ reason: 'uncommitted_consumable_use', detail: name.slice(0, 120) });
            }
        });
        const itemWord = (0, __hordeExtractPorts____.worldPickupIntentWord)(playerInput, world, afterSession);
        const confirmedPickup = itemWord
            && sentences.some(sentence => sentence.toLowerCase().includes(itemWord)
                && /\b(?:you|your)\b[^.!?]{0,100}\b(?:tuck|pocket|stash|collect|take|pick\s*up|carry|hold)\b/i.test(sentence)
                && !(0, __hordeExtractPorts____.worldNegatedActionClaim)(sentence)
                && !/\b(?:try|tried|attempt|attempted|could|would|might|should|can't|cannot|refus(?:e|es|ed)|stops?)\b/i.test(sentence));
        const typedPickup = committedEvents.some(event => event.type === 'inventory'
            && event.actor_id === 'player' && ['add', 'gain', 'take'].includes(event.action)
            && String(event.item || '').toLowerCase().includes(itemWord));
        if (confirmedPickup && (0, __hordeExtractPorts____.worldInventoryUnits)(afterSession, itemWord, false)
            <= (0, __hordeExtractPorts____.worldInventoryUnits)(beforeSession, itemWord, false) && !typedPickup) {
            conflicts.push({ reason: 'uncommitted_item_pickup', detail: itemWord.slice(0, 120) });
        }
    }
    if ((modules.health || modules.conditions) && sentences.some((0, __hordeExtractPorts____.worldPlayerInjuryClaim))) {
        const vitalStat = String((0, __hordeExtractPorts____.normalizeWorldGameRules)(world).vitalStatId || 'hp');
        const defaultVital = (world.hudConfig?.stats || []).find(stat => stat.id === vitalStat)?.value;
        const beforeVital = Number(beforeSession.playerStats?.[vitalStat] ?? defaultVital);
        const afterVital = Number(afterSession.playerStats?.[vitalStat] ?? defaultVital);
        const damaged = Number.isFinite(beforeVital) && Number.isFinite(afterVital) && afterVital < beforeVital;
        const previousConditions = new Set((beforeSession.playerState?.conditions || [])
            .map(value => String(value).toLowerCase()));
        const newCondition = (afterSession.playerState?.conditions || [])
            .some(value => !previousConditions.has(String(value).toLowerCase()));
        const typedInjury = committedEvents.some(event => event.type === 'condition'
            && event.actor_id === 'player' && event.action === 'add');
        if (!damaged && !newCondition && !typedInjury) conflicts.push({ reason: 'uncommitted_player_injury',
            detail: 'No damage or condition accompanied narrated injury.' });
    }
    const opening = (0, __hordeExtractPorts____.stripSpokenDialogue)(narrative).slice(0, 700);
    const completedTravel = opening.match(/\byou\b[^.!?\n]{0,15}\b(?:go|walk|head|move|run|ride|climb|return|enter|step|cross|duck|slip|arrive)(?:s|ed|ped)?\b\s*(?:(?:to|into|inside|through|across|up|down|in)\s+)?([^.!?;,\n]{1,80})/i);
    if (completedTravel && !/\b(?:try|attempt|could|would|might|but|before|stop|halt|blocked|refused)\b/i.test(completedTravel[0])) {
        const phrase = String(completedTravel[1] || '').split(/\s+(?:and|then|while|as|where)\s+/i)[0].trim();
        const destination = (0, __hordeExtractPorts____.findFuzzyLocation)(phrase, (0, __hordeExtractPorts____.sessionLocations)(world, afterSession));
        if (destination && destination.id !== afterSession.playerLocation
            && !(globalThis.HordeWorldLore?.within(world,afterSession,afterSession.playerLocation,destination.id)
                && !globalThis.HordeWorldLore.within(world,beforeSession,beforeSession.playerLocation,destination.id))) {
            conflicts.push({ reason: 'uncommitted_player_location_claim', detail: destination.id });
        }
    }
    const presentNpcs = (0, __hordeExtractPorts____.sessionNpcs)(world, afterSession);
    const visibleProse = (0, __hordeExtractPorts____.stripSpokenDialogue)(narrative);
    if (beforeSession.playerLocation !== afterSession.playerLocation) {
        const transported = (0, __hordeExtractPorts____.worldPhysicalTransportCandidates)(
            world, beforeSession, playerInput);
        if (transported.length === 1) {
            const npc = transported[0];
            const remained = beforeSession.entityStates?.[npc.id]?.location === beforeSession.playerLocation
                && afterSession.entityStates?.[npc.id]?.location !== afterSession.playerLocation;
            const namedFailure = new RegExp(`\\b${String(npc.name || npc.id)
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b[^.!?\\n]{0,130}\\b(?:refus\\w*|resist\\w*|stays?|left behind|fail\\w*|weigert\\w*|widersteh\\w*|bleib\\w*|scheiter\\w*)\\b`, 'iu')
                .test(visibleProse);
            if (remained && !namedFailure) conflicts.push({ reason: 'incomplete_joint_transport',
                detail: npc.id });
        }
    }
    const sceneObjectSupport = [
        (0, __hordeExtractPorts____.getLocationRef)(world, beforeSession.playerLocation)?.description,
        (0, __hordeExtractPorts____.getLocationRef)(world, afterSession.playerLocation)?.description,
        ...(afterSession.inventory || []).map(item =>
            globalThis.HordeRpgMechanics?.itemName(item) || item?.name || String(item || '')),
        ...(world.entities || []).filter(entity => [beforeSession.playerLocation,
            afterSession.playerLocation].includes(afterSession.entityStates?.[entity.id]?.location
                || entity.locationId || entity.startLocation)).map(entity => entity.name)
    ].join(' ').toLocaleLowerCase();
    for (const [term, form] of [
        ['lampe', 'lampe'], ['lamp', 'lamp'], ['vorhang', 'vorhang'],
        ['curtain', 'curtain'], ['kamin', 'kamin(?:s)?'], ['fireplace', 'fireplace'],
        ['marmorboden', 'marmorboden'], ['marble floor', 'marble floor']
    ]) {
        const objectClaim = new RegExp(`(?:^|[.!?]\\s+|\\s+)(?:der|die|das|den|dem|des|ein|eine|einen|einem|eines|the|a|an)\\s+(?:[\\p{L}-]+\\s+){0,2}${form}(?:$|[^\\p{L}])`, 'iu');
        const hit = objectClaim.exec(visibleProse);
        if (hit && !sceneObjectSupport.includes(term)
            && !/\b(?:wie|als ob|like|as if)\s+$/iu.test(visibleProse.slice(
                Math.max(0, hit.index - 15), hit.index)))
            conflicts.push({ reason: 'unsupported_scene_object', detail: term });
    }
    presentNpcs.forEach(npc => {
        const npcState = afterSession.entityStates?.[npc.id];
        if (!npcState) return;
        const unsupportedGermanArrival = npcState.location !== afterSession.playerLocation
            && (0, __hordeExtractPorts____.narratedNpcNameVariants)(world, afterSession, npc).some(variant =>
                new RegExp(`\\b${variant}\\b[^.!?\\n]{0,65}\\b(?:folgt\\s+(?:dir|dich|ihm|ihr)|begleitet\\s+(?:dich|ihn|sie)|geht\\s+mit\\s+(?:dir|ihm|ihr)|tritt[^.!?\\n]{0,30}hinein|kommt[^.!?\\n]{0,30}mit|(?:steht|tritt|erscheint)[^.!?\\n]{0,24}\\bneben\\s+dir|neben\\s+dir\\s+(?:steht|tritt|erscheint)|(?:dir|dich)[^.!?\\n]{0,16}\\bgefolgt\\s+(?:ist|sein))\\b`, 'iu')
                    .test(visibleProse));
        if (unsupportedGermanArrival) conflicts.push({ reason: 'uncommitted_npc_escort',
            detail: npc.id });
        if (npcState.followingPlayer === true) return;
        const escorted = (0, __hordeExtractPorts____.narratedNpcNameVariants)(world, afterSession, npc).some(variant =>
            new RegExp(`\\b${variant}\\b[^.!?\\n]{0,60}\\b(?:follows? you (?:to|into|through|out|down|up)|agrees? to (?:come|go|leave) with you)\\b`, 'i')
                .test(visibleProse));
        if (escorted) conflicts.push({ reason: 'uncommitted_npc_escort', detail: npc.id });
    });
    return conflicts;
}
return { scrubNarrativeArtifacts, trimDanglingWorldDialogue, hasReadableWorldNarrative, worldCheckScaffoldStart, worldImperativeCheckRequestStart, worldNarrativeRequestsCheck, stripWorldCheckScaffolding, worldConversationDraft, worldUnverifiedTurnNotice, parseExplicitWorldWaitMinutes, worldNarrativeCompletesExplicitWait, worldWaitNarrativeContradictsPlayerPresence, worldUnmetConditionalSearchClaims, worldNarratedUncommittedRouteClosures, worldRouteClosureReceiptRepairInstruction, worldWaitReceiptRepairInstruction, restoreExplicitWorldWaitOnReceiptRepair, omitUnnamedWorldRepairCrowd, worldUnverifiedWaitNotice, worldMissingCheckNotice, worldChecksDisabledNotice, worldResolvedCheckNotice, worldConflictingNarrativeNotice, worldInventoryUnits, worldLockedExitClaimConflict, worldAbsentLocationAliases, worldAbsentPersonRefs, worldAbsentNpcIsSearchFocus, worldNpcHasWhereaboutsEvidence, worldAttributedNpcQuotes, worldUnprovenNpcWhereaboutsClaims, worldRedactUnprovenNpcWhereabouts, worldWithoutUnprovenNpcObservations, worldClockClaimIsHistorical, worldNarratedUrgentClockClaim, worldPassagePresenceConflicts, worldFinalNarrativeConflicts };
}
__hordeExtractRoot____.HordeWorldNarrationGuard = { create };
})(globalThis);
