/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
function getLocationRef(world, ref) {
    if (!ref || !world.locations) return null;
    const clean = String(ref).trim().toLowerCase();
    // IDs are authoritative. Do not let an earlier location whose *name*
    // happens to equal another record's ID steal that canonical reference.
    const idMatches = world.locations.filter(location =>
        String(location.id || '').trim().toLowerCase() === clean);
    if (idMatches.length === 1) return idMatches[0];
    if (idMatches.length > 1) return null;

    // A display name is a convenience reference only when it is unique. The
    // fuzzy resolver and exit resolver already follow this rule; using it here
    // prevents normalization from permanently binding ambiguous imported exits
    // to whichever duplicate happened to be first in the array.
    const nameMatches = world.locations.filter(location =>
        String(location.name || '').trim().toLowerCase() === clean);
    return nameMatches.length === 1 ? nameMatches[0] : null;
}

function describeWorldEventDeadline(world, sess, event, clock = null) {
    const now = clock || (0, __hordeExtractPorts_.getWorldTimeData)(world, sess);
    if (event?.dueMinute != null) {
        const remaining = Math.ceil(Number(event.dueMinute) - now.currentTotalMinutes);
        if (remaining <= 0) return 'due now';
        if (remaining <= 120) return `in ${remaining} min`;
        const minute = Number(event.dueMinute);
        const day = Math.floor(minute / 1440) + 1;
        const hour24 = Math.floor((minute % 1440) / 60);
        const hour12 = hour24 % 12 || 12;
        return `Day ${day}, ${hour12}:${String(minute % 60).padStart(2, '0')} ${hour24 >= 12 ? 'PM' : 'AM'}`;
    }
    if (event?.dueTurn != null) {
        const remaining = Number(event.dueTurn) - (sess.turnCount || 1);
        return remaining <= 0 ? 'due now' : `in ${remaining} turn${remaining === 1 ? '' : 's'}`;
    }
    return 'time unknown';
}

function worldEventMinutesRemaining(world, sess, event, clock = null) {
    const now = clock || (0, __hordeExtractPorts_.getWorldTimeData)(world, sess);
    if (event?.dueMinute != null) return Math.max(0, Number(event.dueMinute) - now.currentTotalMinutes);
    if (event?.dueTurn != null) return Math.max(0, Number(event.dueTurn) - (sess.turnCount || 1)) * now.timeStep;
    return Number.MAX_SAFE_INTEGER;
}

function parseWorldSpokenClockHour(value, dayPart) {
    const spoken = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
        seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    const raw = String(value || '').toLowerCase();
    const hour = Object.hasOwn(spoken, raw) ? spoken[raw] : Number(raw);
    if (!Number.isInteger(hour) || hour < 1 || hour > 12) return null;
    const part = String(dayPart || '').toLowerCase();
    return hour % 12 + (['afternoon', 'evening', 'night'].includes(part) ? 12 : 0);
}

function worldConditionalSearchPromise(world, sess, narrative, speakerName, anchorIndex = 0,
    playerRequestedSearch = false) {
    const name = String(speakerName || '').trim().toLowerCase();
    const speakers = (0, __hordeExtractPorts_.sessionNpcs)(world, sess).filter(npc => String(npc.name || '').trim().toLowerCase() === name);
    if (speakers.length !== 1 || !sess.playerLocation
        || sess.entityStates?.[speakers[0].id]?.location !== sess.playerLocation) return null;
    const visible = String(narrative || '').split(/<details\b/i)[0].slice(0, 12000);
    const index = Math.max(0, Math.min(visible.length, Number(anchorIndex) || 0));
    const nearby = visible.slice(Math.max(0, index - 160), Math.min(visible.length, index + 190));
    const absent = /\bif\b[^.!?\n]{0,100}?\b(?:you|the\s+(?:player|ranger))\s+(?:(?:aren['’]?t|are\s+not|isn['’]?t|is\s+not)\s+back|(?:haven['’]?t|have\s+not|hasn['’]?t|has\s+not|don['’]?t|do\s+not|doesn['’]?t|does\s+not)\s+(?:return\w*|come\s+back|send|sent)\b)/i;
    const searchCues = /\b(?:search|party|watch|men|guards|scouts|dispatch|pull)\b/i.test(nearby);
    const requestedTeam = playerRequestedSearch
        && /\b(?:best|riders|villagers|people|crew|team)\b/i.test(nearby)
        && /\b(?:take|send|ride|gather|assemble|lead)\b/i.test(nearby);
    const requestedExpedition = playerRequestedSearch
        && /\b(?:i|we)\s*(?:['’]ll|\s+will)\s+(?:lead|send|take|pull|ride|push)\b/i.test(nearby)
        && /\b(?:push|marsh|mire|tower|search|party)\b/i.test(nearby);
    const absentHere = playerRequestedSearch
        && /\bif\b[^.!?\n]{0,100}?\byou\s+(?:aren['’]?t|are\s+not)\s+(?:standing\s+)?(?:here|at\s+(?:this|the)\s+(?:spot|well|square))\b/i.test(nearby);
    const acceptedRequest = playerRequestedSearch
        && /\b(?:agreement\s+stands|you\s+have\s+it|agreed|yes|fine|fair)\b/i.test(nearby)
        && /\b(?:i|we)\s*(?:['’]ll|\s+will|\s+am\s+going\s+to)?\s+(?:send|gather|assemble|lead|take|pull|dispatch)\w*\b/i.test(nearby);
    if ((!absent.test(nearby) && !absentHere && !acceptedRequest)
        || (!searchCues && !requestedTeam && !requestedExpedition)) return null;
    return {
        type: 'player_absent_at_meeting_place',
        returnLocationId: sess.playerLocation,
        promisorId: speakers[0].id,
        playerMovementSerial: Math.max(0, parseInt(sess.playerMovementSerial) || 0),
        action: 'search_party'
    };
}

function worldDeadlineNarrativeSourceKey(narrative, anchorIndex) {
    const visible = String(narrative || '').split(/<details\b/i)[0].slice(0, 12000);
    const index = Number(anchorIndex);
    if (!Number.isInteger(index) || index < 0 || index >= visible.length) return '';
    const start = visible.lastIndexOf('\n', index) + 1;
    const next = visible.indexOf('\n', index);
    return visible.slice(start, next < 0 ? visible.length : next)
        .trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 500);
}

function reconcileNarratedWorldDeadlines(world, sess, receipt, legacyArgs, narrative, playerInput = '') {
    const updates = legacyArgs?.world_events;
    if (!Array.isArray(updates) || !updates.length) return [];
    updates.forEach(update => {
        if (!isPlainObject(update)) return;
        (0, __hordeExtractPorts_.WORLD_ENGINE_DEADLINE_META).delete(update);
        delete update.player_absent_condition;
        delete update.narrated_warning_source_key;
    });
    if (!narrative) return [];
    const namedHours = { midnight: 0, dawn: 6, daybreak: 6, sunrise: 6, 'first light': 6,
        noon: 12, dusk: 18, sunset: 18 };
    const claims = [...String(narrative).split(/<details\b/i)[0].slice(0, 12000).matchAll(
        /\b(deadline\s+(?:is|was|falls?\s+at)|by|before|at)\s+(?:(tomorrow|tonight|the\s+next\s+day)\s+)?(?:the\s+)?(midnight|dawn|daybreak|sunrise|first\s+light|noon|dusk|sunset)\b/ig)]
        .map(match => ({ index: match.index, phrase: match[0], qualifier: String(match[2] || '').toLowerCase(),
            label: String(match[3] || '').toLowerCase(), explicitDeadline: /^deadline\b/i.test(match[1]) }));
    claims.push(...[...String(narrative).split(/<details\b/i)[0].slice(0, 12000).matchAll(
        /\b(?:if|when|once)\s+(?:(tomorrow|tonight)\s+)?(?:the\s+)?(midnight|dawn|daybreak|sunrise|noon|dusk|sunset)\s+(?:comes?|breaks?|arrives?)\b/ig)]
        .map(match => ({ index: match.index, phrase: match[0], qualifier: String(match[1] || '').toLowerCase(),
            label: String(match[2] || '').toLowerCase(), explicitDeadline: false })));
    claims.push(...[...String(narrative).split(/<details\b/i)[0].slice(0, 12000).matchAll(
        /\b(deadline\s+(?:is|was|falls?\s+at)|by|before|at)\s+(?:(tomorrow|tonight)\s+)?(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})(?::(\d{2})|\s+o['’]?clock)?\s+(?:(tomorrow|tonight)\s+)?(morning|afternoon|evening|night)\b/ig)]
        .map(match => ({ index: match.index, phrase: match[0], qualifier: String(match[5] || match[2] || '').toLowerCase(),
            label: `${match[3]} ${match[6]}`.toLowerCase(),
            hour24: (0, __hordeExtractPorts_.parseWorldSpokenClockHour)(match[3], match[6]), minute: Number(match[4] || 0),
            explicitDeadline: /^deadline\b/i.test(match[1]) }))
        .filter(claim => claim.hour24 != null && claim.minute <= 59));
    const urgent = updates.filter(update => update?.urgent === true && update.status !== 'cancelled');
    // Some models answer an explicit player request with a short assent such
    // as “First light, then,” while putting the full agreement in ledger_update
    // and an arbitrary turn count in world_events. The player, visible reply,
    // and same receipt must independently agree on ONE named time before we
    // convert that turn count to clock minutes. Neither a lone prose mention
    // nor the model's ledger by itself can move a deadline.
    if (urgent.length === 1) {
        const playerRequest = String(playerInput || '');
        const ledger = String(receipt?.state_updates?.ledger_update
            || legacyArgs?.ledger_update || '');
        const visible = String(narrative).split(/<details\b/i)[0].slice(0, 12000);
        if (/\b(?:agreed|promised|committed|confirmed|scheduled|pledged)\b/i.test(ledger)
            && !/\b(?:refused|declined|rejected|cancelled|wouldn't|won't)\b/i.test(ledger)
            && !/\b(?:agreed|promised|committed|confirmed|scheduled|pledged)\s+(?:not|never)\b/i.test(ledger)) {
            const corroborated = Object.keys(namedHours).filter(label => {
                const pattern = new RegExp(`\\b${label.replace(/\s+/g, '\\s+')}\\b`, 'i');
                return pattern.test(playerRequest) && pattern.test(visible) && pattern.test(ledger);
            });
            if (corroborated.length === 1) {
                const matching = claims.filter(claim => claim.label === corroborated[0]);
                if (matching.length === 1) matching[0].corroboratedAgreement = true;
                else if (!matching.length) claims.push({ index: visible.toLowerCase().indexOf(corroborated[0]),
                    phrase: corroborated[0], qualifier: '',
                    label: corroborated[0], explicitDeadline: false,
                    corroboratedAgreement: true });
            }
        }
    }
    if (!claims.length) return [];
    const declaredSkip = Math.max(0, Math.min(14400, Number(legacyArgs.time_skip_minutes) || 0),
        ...(receipt.events || []).filter(event => event?.type === 'time' && event.status === 'completed')
            .map(event => Math.max(0, Math.min(14400, Number(event.minutes_elapsed ?? event.minutes) || 0))));
    const now = (0, __hordeExtractPorts_.getWorldTimeData)(world, sess).currentTotalMinutes + declaredSkip;
    const corrections = [];
    urgent.forEach(update => {
        const title = `${update.title || ''} ${update.description || ''}`.toLowerCase();
        const futureClaims = claims.filter(claim => !(0, __hordeExtractPorts_.worldClockClaimIsHistorical)(
            narrative, claim.index, claim.phrase.length));
        const linked = futureClaims.filter(claim => new RegExp(`\\b${claim.label}\\b`, 'i').test(title));
        const candidates = linked.length ? linked : urgent.length === 1
            ? futureClaims.filter(claim => claim.explicitDeadline || claim.corroboratedAgreement) : [];
        if (candidates.length !== 1) return;
        const claim = candidates[0];
        const dayStart = Math.floor(now / 1440) * 1440;
        let dueMinute = dayStart + (claim.hour24 ?? namedHours[claim.label]) * 60 + (claim.minute || 0);
        if (claim.qualifier === 'tomorrow' || claim.qualifier === 'the next day') dueMinute += 1440;
        else if (dueMinute <= now) dueMinute += 1440;
        const requestedDelay = dueMinute - now;
        if (requestedDelay <= 0 || requestedDelay > 1440) return;
        const originalDelay = Number(update.due_in_minutes);
        const sourceKey = (0, __hordeExtractPorts_.worldDeadlineNarrativeSourceKey)(narrative, claim.index);
        if (sourceKey) {
            update.narrated_warning_source_key = sourceKey;
            (0, __hordeExtractPorts_.WORLD_ENGINE_DEADLINE_META).set(update, { sourceKey });
        }
        if (claim.corroboratedAgreement && /\bif\b/i.test(String(receipt?.state_updates?.ledger_update
            || legacyArgs?.ledger_update || ''))) {
            // An "if you have not returned" promise is a review point, not
            // proof the NPC will depart. Preserve that uncertainty through
            // the clock tick; the later receipt may show what actually happened.
            update.reported_warning = true;
            const visible = String(narrative).split(/<details\b/i)[0].slice(0, 12000);
            const ledger = String(receipt?.state_updates?.ledger_update
                || legacyArgs?.ledger_update || '');
            const speakers = (0, __hordeExtractPorts_.sessionNpcs)(world, sess).filter(npc => {
                const name = String(npc.name || '');
                return name.length >= 4 && visible.includes(name) && ledger.includes(name);
            });
            if (speakers.length === 1) {
                update.reported_warning_speaker = speakers[0].name;
                const anchor = visible.toLowerCase().indexOf(claim.label);
                const condition = (0, __hordeExtractPorts_.worldConditionalSearchPromise)(world, sess, visible,
                    speakers[0].name, Math.max(0, anchor));
                if (condition) {
                    update.player_absent_condition = condition;
                    (0, __hordeExtractPorts_.WORLD_ENGINE_DEADLINE_META).set(update, {
                        ...(0, __hordeExtractPorts_.WORLD_ENGINE_DEADLINE_META).get(update), condition });
                }
            }
        }
        if (Number.isFinite(originalDelay) && Math.abs(originalDelay - requestedDelay) <= 5
            && update.due_in_turns === undefined) return;
        update.due_in_minutes = requestedDelay;
        delete update.due_in_turns;
        corrections.push({ id: String(update.id || update.title || '').slice(0, 80),
            from_minutes: Number.isFinite(originalDelay) ? originalDelay : null,
            to_minutes: requestedDelay, anchor: claim.phrase.slice(0, 60) });
    });
    return corrections;
}

function recoverNarratedUrgentDeadline(world, sess, narrative, playerInput = '') {
    if (!(0, __hordeExtractPorts_.normalizeWorldGameRules)(world).modules.livingWorld || !sess || !narrative) return null;
    // A model may speak a concrete warning but omit world_events from its
    // otherwise valid receipt. Recover an explicit future time paired with
    // nearby stakes, or a first-light search promise corroborated by the
    // player's request and a named NPC's affirmative reply. This records a
    // player-known deadline to reassess,
    // never the threatened injury, death, or environmental change as fact.
    // The provider may print a pseudo tool call after its prose. Never mine
    // its technical arguments for a player-heard warning: those often contain
    // model summaries and can invent or shift the deadline.
    const visible = String((0, __hordeExtractPorts_.stripWorldLedgerDirective)((0, __hordeExtractPorts_.scrubNarrativeArtifacts)(narrative)))
        .split(/<details\b/i)[0].slice(0, 12000);
    const now = (0, __hordeExtractPorts_.getWorldTimeData)(world, sess);
    const pattern = /\b(?:(?:deadline\s+(?:is|was|falls?\s+at)|by|before|at|within|in)\s+(?:(tomorrow|tonight)\s+)?(?:the\s+)?(midnight|dawn|daybreak|sunrise|first\s+light|morning|noon|sunset|dusk|\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)|\d+\s*(?:minutes?|hours?))|(?:if|when|once)\s+(?:(tomorrow|tonight)\s+)?(?:the\s+)?(midnight|dawn|daybreak|sunrise|first\s+light|morning|noon|sunset|dusk)\s+(?:comes?|breaks?|arrives?))\b/ig;
    const numericPattern = /\b(?:deadline\s+(?:is|was|falls?\s+at)|by|before|at)\s+(?:(tomorrow|tonight)\s+)?(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})(?::(\d{2})|\s+o['’]?clock)?\s+(?:(tomorrow|tonight)\s+)?(morning|afternoon|evening|night)\b/ig;
    const timeClaims = [...visible.matchAll(pattern)].map(match => ({
        index: match.index, phrase: match[0], qualifier: String(match[1] || match[3] || '').toLowerCase(),
        unit: String(match[2] || match[4] || '').toLowerCase().replace(/\./g, '').trim()
    }));
    timeClaims.push(...[...visible.matchAll(numericPattern)].map(match => ({
        index: match.index, phrase: match[0], qualifier: String(match[4] || match[1] || '').toLowerCase(),
        hour24: (0, __hordeExtractPorts_.parseWorldSpokenClockHour)(match[2], match[5]), minute: Number(match[3] || 0)
    })).filter(claim => claim.hour24 != null && claim.minute <= 59));
    const requestedFirstLightSearch = /\bfirst\s+light\b/i.test(playerInput)
        && (/\b(?:search|scouts?|find)\b/i.test(playerInput)
            || /\b(?:send|organize|gather|dispatch)\b[^.!?\n]{0,60}\b(?:party|people|men|watch|guards|rangers|scouts)\b/i.test(playerInput))
        && /\bif\s+i\s+(?:(?:am|['’]m)\s+not\s+back|(?:do\s+not|don['’]?t|have\s+not|haven['’]?t)\s+(?:return|come\s+back))\b/i.test(playerInput);
    if (requestedFirstLightSearch) {
        // "First light, you have it" is a precise assent to the player's
        // requested hour even when the speaker restates it poetically as
        // "by the time the sun hits the road." Do not infer a clock time
        // from that metaphor on its own.
        [...visible.matchAll(/\bfirst\s+light\b/gi)].forEach(match => {
            if (!timeClaims.some(claim => Math.abs(claim.index - match.index) <= 10)) {
                timeClaims.push({ index: match.index, phrase: match[0], qualifier: '', unit: 'first light' });
            }
        });
        // A speaker may assent to "first light" by saying "when the sun
        // rises tomorrow." Use that as the same clock only when the player
        // explicitly requested the conditional search; the later named-NPC
        // and affirmative-promise checks still have to pass.
        [...visible.matchAll(/\b(?:sun\s+rises?|sun\s+comes\s+up)\s+(tomorrow)\b/gi)]
            .forEach(match => timeClaims.push({ index: match.index, phrase: match[0],
                qualifier: 'tomorrow', unit: 'first light' }));
    }
    timeClaims.sort((a, b) => a.index - b.index);
    const stakes = /\b(?:risk\w*|danger|deadline|drown\w*|dead|die|kill\w*|flood\w*|collapse\w*|fail\w*|expire|close\w*|miss\w*|lose|lost|gone|trap\w*|stranded|block\w*|attack\w*|burn\w*|destroy\w*|rescue|save|swallow\w*|sink\w*|impassable|unreachable|surviv\w*|breath\w*|sick\w*|foul\w*|poison\w*|plague\w*)\b|too late|cut off/i;
    for (const claim of timeClaims) {
        if ((0, __hordeExtractPorts_.worldClockClaimIsHistorical)(visible, claim.index, claim.phrase.length)) continue;
        const nearby = visible.slice(Math.max(0, claim.index - 160), Math.min(visible.length, claim.index + 300));
        const speaker = visible.slice(0, claim.index).match(/(?:^|\n)\s*([A-Z][A-Za-z.' -]{1,48}):\s*[“"]?[^\n“"]*$/)?.[1]?.trim() || '';
        const spokenLine = (0, __hordeExtractPorts_.worldDeadlineNarrativeSourceKey)(visible, claim.index);
        const playerAbsentCondition = (0, __hordeExtractPorts_.worldConditionalSearchPromise)(world, sess, visible, speaker,
            claim.index, requestedFirstLightSearch);
        const conditionalStart = spokenLine.search(/\bif\b/i);
        const acceptedRequest = requestedFirstLightSearch
            && /\b(?:agreement\s+stands|you\s+have\s+it|agreed|yes|fine|fair)\b/i.test(spokenLine);
        const searchCommitment = conditionalStart >= 0 ? spokenLine.slice(conditionalStart)
            : acceptedRequest ? spokenLine : '';
        const affirmativeSearch = !!searchCommitment
            && /\b(?:i|we)\s*(?:['’]ll|\s+will|\s+am\s+going\s+to)?\s+(?:pull|send|dispatch|take|gather|assemble|organiz|lead|search|sweep)\w*\b/i
                .test(searchCommitment);
        const agreedFirstLightSearch = requestedFirstLightSearch
            && claim.unit === 'first light' && playerAbsentCondition && affirmativeSearch;
        if (requestedFirstLightSearch && claim.unit === 'first light'
            && playerAbsentCondition && !affirmativeSearch) continue;
        if (!stakes.test(nearby) && !agreedFirstLightSearch) continue;
        const qualifier = claim.qualifier;
        const unit = claim.unit || '';
        let dueMinute = null;
        const duration = unit.match(/^(\d+)\s*(minute|hour)s?$/);
        if (claim.hour24 != null) {
            const today = Math.floor(now.currentTotalMinutes / 1440) * 1440;
            dueMinute = today + claim.hour24 * 60 + claim.minute;
            if (qualifier === 'tomorrow') dueMinute += 1440;
            else if (dueMinute <= now.currentTotalMinutes) dueMinute += 1440;
        } else if (duration) {
            const count = Number(duration[1]);
            if (count < 1 || count > 48) continue;
            dueMinute = now.currentTotalMinutes + count * (duration[2] === 'hour' ? 60 : 1);
        } else {
            const namedHours = { midnight: 0, dawn: 6, daybreak: 6, sunrise: 6, 'first light': 6,
                morning: 8, noon: 12, sunset: 18, dusk: 18 };
            let hour24;
            let minute = 0;
            if (Object.hasOwn(namedHours, unit)) hour24 = namedHours[unit];
            else {
                const numeric = unit.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
                if (!numeric || Number(numeric[1]) > 12 || Number(numeric[2] || 0) > 59) continue;
                hour24 = Number(numeric[1]) % 12 + (numeric[3] === 'pm' ? 12 : 0);
                minute = Number(numeric[2] || 0);
            }
            const today = Math.floor(now.currentTotalMinutes / 1440) * 1440;
            dueMinute = today + hour24 * 60 + minute;
            if (qualifier === 'tomorrow') dueMinute += 1440;
            else if (dueMinute <= now.currentTotalMinutes) dueMinute += 1440;
        }
        if (!Number.isFinite(dueMinute) || dueMinute <= now.currentTotalMinutes) continue;
        const sentenceStart = Math.max(visible.lastIndexOf('.', claim.index - 1),
            visible.lastIndexOf('\n', claim.index - 1), visible.lastIndexOf('"', claim.index - 1),
            visible.lastIndexOf('“', claim.index - 1));
        const subject = visible.slice(sentenceStart + 1, claim.index)
            .replace(/^\s*[^:\n]{1,50}:\s*/, '').trim().replace(/^[“"'\s]+/, '').slice(0, 66);
        const label = claim.phrase.replace(/\s+/g, ' ').trim();
        const spokenTail = visible.slice(claim.index + claim.phrase.length, claim.index + 240)
            .split(/[”"\n]/)[0].trim();
        const clauses = spokenTail.replace(/^[\s,.;:—-]+/, '').split(/[.!?]+/)
            .map(clause => clause.trim()).filter(Boolean);
        const actionClause = clauses.find(clause =>
            /\b(?:send|dispatch|report|rescu|evacuat|warn|order|close|block|burn|search|march|pull|lead|take)\w*\b/i.test(clause));
        const nextClause = actionClause
            || clauses.find(clause =>
                /\b(?:fall\s+sick|die|drown|collapse)\b/i.test(clause))
            || clauses[0] || '';
        const actionStart = nextClause.search(/\b(?:I(?:['’]ll| will| must| have to| am)|we(?:['’]ll| will| must| have to| are))\b/i);
        const conciseClause = actionClause && actionStart >= 0 ? nextClause.slice(actionStart) : nextClause;
        const shorten = (value, limit) => value.length > limit
            ? `${value.slice(0, limit).replace(/\s+\S*$/, '').replace(/[\s,;:—-]+$/, '')}…`
            : value;
        const choice = actionClause && conciseClause.length >= 8 ? shorten(conciseClause, 68)
            : subject && subject.length > 5 ? shorten(subject, 60)
                : nextClause.length >= 8 ? shorten(nextClause, 68) : '';
        const topic = choice ? `${speaker ? `${speaker}: ` : ''}${choice}` : speaker || 'urgent choice';
        const title = `Warning: ${topic} · ${label}`.slice(0, 120);
        const idPrefix = `warning_${String(topic || label).toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 45)}_`;
        const id = `${idPrefix}${dueMinute}`.slice(0, 80);
        const sourceKey = (0, __hordeExtractPorts_.worldDeadlineNarrativeSourceKey)(visible, claim.index);
        const existing = (sess.scheduledEvents || []).find(event => event.id === id
            || (event.reportedWarning && String(event.id || '').startsWith(idPrefix))
            || (sourceKey && event.narratedWarningSourceKey === sourceKey
                && event.status === 'scheduled' && event.urgent === true
                && event.dueMinute != null && Math.abs(event.dueMinute - dueMinute) <= 5)
            || (playerAbsentCondition && event.status === 'scheduled' && event.urgent === true
                && event.dueMinute != null && Math.abs(event.dueMinute - dueMinute) <= 5
                && event.playerAbsentCondition?.type === playerAbsentCondition.type
                && event.playerAbsentCondition.promisorId === playerAbsentCondition.promisorId
                && event.playerAbsentCondition.returnLocationId === playerAbsentCondition.returnLocationId
                && event.playerAbsentCondition.action === playerAbsentCondition.action));
        if (existing) return existing;
        // The same accepted receipt may schedule a model event using an
        // arbitrary turn count while its spoken promise names a real hour.
        // Reconcile that event in place, rather than adding a second HUD
        // deadline. Only a current-turn, accepted search-party event may be
        // linked to the witnessed conditional promise; unrelated future
        // events (or untrusted model metadata) are never absorbed.
        if (playerAbsentCondition && affirmativeSearch) {
            const latest = (sess.worldTurnReceipts || []).at(-1);
            const updates = latest?.turn === (sess.turnCount || 1)
                && Array.isArray(latest.receipt?.state_updates?.world_events)
                ? latest.receipt.state_updates.world_events : [];
            const matching = updates.filter(update => update?.status === 'scheduled'
                && update.urgent === true && /\bsearch\s*(?:party)?\b/i.test(String(update.title || '')))
                .map(update => (sess.scheduledEvents || []).find(event =>
                    event.id === String(update.id || '').slice(0, 80)
                    && event.status === 'scheduled' && event.urgent === true))
                .filter(Boolean);
            if (matching.length === 1) {
                const event = matching[0];
                event.dueTurn = null;
                event.dueMinute = dueMinute;
                event.reportedWarning = true;
                event.reportedWarningSpeaker = speaker.slice(0, 80);
                event.narratedWarningSourceKey = sourceKey;
                event.playerAbsentCondition = (0, __hordeExtractPorts_.safeJsonClone)(playerAbsentCondition);
                return event;
            }
        }
        if (!Array.isArray(sess.scheduledEvents)) sess.scheduledEvents = [];
        const event = {
            id, title,
            description: `${speaker || 'A character'} warned: “${(`${subject && subject.length > 5 ? `${subject} ` : ''}${label}${spokenTail}`).slice(0, 220)}” At the deadline, verify the situation; the predicted harm is not automatically true.`.slice(0, 500),
            status: 'scheduled', urgent: true, reportedWarning: true,
            reportedWarningSpeaker: speaker.slice(0, 80), dueTurn: null, dueMinute,
            narratedWarningSourceKey: sourceKey,
            playerAbsentCondition,
            repeatEveryTurns: 0, repeatEveryMinutes: 0, locationId: null,
            conditionOnTrigger: '', conditionDurationTurns: 0,
            factionId: '', influenceChange: 0, lastTriggeredTurn: 0
        };
        sess.scheduledEvents.push(event);
        sess.scheduledEvents = sess.scheduledEvents.slice(-500);
        return event;
    }
    return null;
}

function getWorldWeekday(world, dayNumber) {
    const dated = globalThis.HordeWorldTime?.calendar?.(world?.hudConfig?.startDate, Number(dayNumber));
    if (dated) return dated.weekday;
    const authored = String(world?.hudConfig?.startWeekday || 'Monday').trim().toLowerCase();
    const startIndex = Math.max(0, (0, __hordeExtractPorts_.WORLD_WEEKDAYS).findIndex(day => day.toLowerCase() === authored));
    const offset = Math.max(0, (parseInt(dayNumber) || 1) - 1);
    return (0, __hordeExtractPorts_.WORLD_WEEKDAYS)[(startIndex + offset) % (0, __hordeExtractPorts_.WORLD_WEEKDAYS).length];
}

function isScheduleBlockForWorldDay(world, block, dayNumber) {
    const raw = block?.days ?? block?.day;
    if (raw == null || raw === '' || (Array.isArray(raw) && raw.length === 0)) return true;
    const wanted = new Set((Array.isArray(raw) ? raw : String(raw).split(','))
        .map(value => String(value || '').trim().toLowerCase()).filter(Boolean));
    const weekday = (0, __hordeExtractPorts_.getWorldWeekday)(world, dayNumber).toLowerCase();
    const short = weekday.slice(0, 3);
    const dayIndex = (0, __hordeExtractPorts_.WORLD_WEEKDAYS).findIndex(day => day.toLowerCase() === weekday) + 1;
    return wanted.has(weekday) || wanted.has(short) || wanted.has(String(dayIndex))
        || (wanted.has('weekday') && dayIndex <= 5) || (wanted.has('weekend') && dayIndex >= 6)
        || (wanted.has('daily') || wanted.has('everyday'));
}
return { getLocationRef, describeWorldEventDeadline, worldEventMinutesRemaining, parseWorldSpokenClockHour, worldConditionalSearchPromise, worldDeadlineNarrativeSourceKey, reconcileNarratedWorldDeadlines, recoverNarratedUrgentDeadline, getWorldWeekday, isScheduleBlockForWorldDay };
}
__hordeExtractRoot_.HordeWorldStateProjection = { create };
})(globalThis);
