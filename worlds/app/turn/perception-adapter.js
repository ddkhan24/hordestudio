/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot___) {
function create(__hordeExtractPorts___) {
function stripSpokenDialogue(text) {
    // Double and smart quotes only: apostrophes are possessives, not speech.
    return String(text || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/<details[\s\S]*?<\/details>/gi, ' ')
        .replace(/"[^"]*"/g, ' ')
        .replace(/[“][^”]*[”]/g, ' ');
}

function narratedNpcNameVariants(world, sess, npc) {
    const fullName = String(npc?.name || '').trim();
    if (!fullName) return [];
    const parts = fullName.split(/[\s,]+/).filter(Boolean);
    let shortName = parts[0] || '';
    if ((0, __hordeExtractPorts___.NAME_TITLES).test(shortName) && parts[1]) shortName = parts[1];
    const shortKey = shortName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const shortIsUnique = shortName.length >= 3 && (0, __hordeExtractPorts___.sessionNpcs)(world, sess).filter(candidate => {
        const candidateParts = String(candidate?.name || '').trim().split(/[\s,]+/).filter(Boolean);
        let candidateShort = candidateParts[0] || '';
        if ((0, __hordeExtractPorts___.NAME_TITLES).test(candidateShort) && candidateParts[1]) candidateShort = candidateParts[1];
        return candidateShort.toLowerCase().replace(/[^a-z0-9]/g, '') === shortKey;
    }).length === 1;
    return [...new Set([fullName, shortIsUnique ? shortName : ''])]
        .filter(name => name.length >= 3)
        .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

function worldNarratedNpcLocationConflicts(world, sess, narrative) {
    const prose = (0, __hordeExtractPorts___.stripSpokenDialogue)(narrative);
    if (!prose.trim()) return [];
    const view = (0, __hordeExtractPorts___.worldForSession)(world, sess);
    // These patterns require a literal place name and NPC name in the prose.
    // Narrow both sets before compiling a pattern for each possible pair.
    const mentionedPlaces = [];
    for (const location of view.locations || []) {
        if (!location.name) continue;
        const name = String(location.name).replace(/[.*+?^{}()|[\]\\]/g, '\\$&');
        const pattern = '\\b(?:im|in der|in dem|am|auf dem|in the|at the)\\s+' + name + '\\b';
        if (new RegExp(pattern, 'iu').test(prose)) mentionedPlaces.push({ id: location.id, pattern });
    }
    if (!mentionedPlaces.length) return [];
    const conflicts = [];
    for (const npc of (0, __hordeExtractPorts___.sessionNpcs)(world, sess)) {
        const stored = sess.entityStates?.[npc.id]?.location;
        if (!stored || !(0, __hordeExtractPorts___.isNpcActive)(sess.entityStates[npc.id])) continue;
        const variants = (0, __hordeExtractPorts___.narratedNpcNameVariants)(world, sess, npc);
        const namedVariants = variants.filter(variant => new RegExp('\\b' + variant + '\\b', 'iu').test(prose));
        if (!namedVariants.length) continue;
        for (const location of mentionedPlaces) {
            if (location.id === stored) continue;
            for (const variant of namedVariants) {
                // A location-first clause such as "Im Wohnzimmer hält Elif inne"
                // describes her body there, not sound reaching that room.
                const action = '(?:hält|steht|sitzt|wartet|lehnt|geht|weicht|blickt|schaut|schreibt|zeichnet|dreht|nickt|arbeitet|läuft|spricht|redet|lacht|seufzt|räuspert|bewegt|steht\\s+auf|sits|stands|waits|leans|walks|looks|writes|draws|turns|nods|works|runs|speaks|laughs|sighs|moves)';
                const atPlace = location.pattern;
                const pattern = new RegExp(
                    `(?:${atPlace}[^.!?\\n]{0,45}(?:\\b${action}\\s+${variant}\\b|\\b${variant}\\b[^.!?\\n]{0,30}\\b${action}\\b)|\\b${variant}\\b[^.!?\\n]{0,45}(?:${atPlace}[^.!?\\n]{0,25}\\b${action}\\b|\\b${action}\\b[^.!?\\n]{0,35}${atPlace}))`, 'iu');
                const match = prose.match(pattern);
                if (match) {
                    conflicts.push({ reason: 'npc_location_contradicts_state', detail: `${npc.id}: ${match[0].trim().slice(0, 100)}` });
                    break;
                }
            }
        }
    }
    return conflicts;
}

function detectNarratedPresence(world, sess, narrative, options = {}) {
    const prose = (0, __hordeExtractPorts___.stripSpokenDialogue)(narrative);
    if (!prose.trim()) return [];
    const remotelyLocatedPrefix = index => {
        const start = Math.max(prose.lastIndexOf('.', index - 1), prose.lastIndexOf('!', index - 1),
            prose.lastIndexOf('?', index - 1), prose.lastIndexOf('\n', index - 1)) + 1;
        return /\b(?:in|from)\s+(?:his|her|their)\s+(?:office|room|study)\s*,?\s*$/i
            .test(prose.slice(start, index));
    };
    const found = [];
    (0, __hordeExtractPorts___.sessionNpcs)(world, sess).forEach(npc => {
        const entState = sess.entityStates?.[npc.id];
        if (!entState || !(0, __hordeExtractPorts___.isNpcActive)(entState)) return;
        if (entState.location === sess.playerLocation) return;   // already here
        if (!options.includePinned && (0, __hordeExtractPorts___.isNpcPinned)(sess, entState)) return; // explicitly placed elsewhere

        const fullName = String(npc.name || '').trim();
        if (!fullName) return;
        const variants = (0, __hordeExtractPorts___.narratedNpcNameVariants)(world, sess, npc);
        if (!variants.length) return;

        for (const variant of variants) {
            // "Emily's voice cuts through" — a person's own voice/hands/breath
            // place them here even when their name never governs a verb.
            const attributePattern = new RegExp(
                `\\b${variant}[’']s\\s+(?:${(0, __hordeExtractPorts___.PERSON_ATTRIBUTES)})\\b([^.!?\\n]{0,60})`, 'ig');
            for (const attributeMatch of prose.matchAll(attributePattern)) {
                if ((0, __hordeExtractPorts___.ELSEWHERE_MARKERS).test(attributeMatch[1] || '')
                    || remotelyLocatedPrefix(attributeMatch.index)) continue;
                found.push({ id: npc.id, name: fullName, evidence: attributeMatch[0].trim().slice(0, 80) });
                break;
            }
            if (found.some(hit => hit.id === npc.id)) break;

            // German narration often puts the local action in a relative clause:
            // "Jonas, der immer noch im Flur steht". Keep the cue tied to the
            // player's room so a remote action in the garden is not mistaken
            // for presence here.
            const playerRoom = (0, __hordeExtractPorts___.getLocationRef)(world, sess.playerLocation)?.name || '';
            const roomWords = [playerRoom, ...String(playerRoom).split(/\s+/)]
                .map(value => value.trim()).filter(value => value.length >= 3)
                .map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
            const localPlace = roomWords.length ? `(?:${roomWords.join('|')})` : '(?:hier|neben dir)';
            const germanLocal = new RegExp(
                `\\b${variant}\\b[^.!?\\n]{0,65}\\b(?:im|in der|in dem|am|auf dem|hier)\\s+${localPlace}\\b[^.!?\\n]{0,35}\\b(?:steht|sitzt|wartet|lehnt|geht|weicht|blickt|schaut)\\b`, 'iu');
            const localMatch = prose.match(germanLocal);
            if (localMatch) {
                found.push({ id: npc.id, name: fullName, evidence: localMatch[0].trim().slice(0, 80) });
                break;
            }

            const pattern = new RegExp(
                `\\b${variant}\\b(?:[’']s)?\\s+(?:${(0, __hordeExtractPorts___.PRESENCE_VERBS)})\\b([^.!?\\n]{0,60})`, 'ig');
            for (const match of prose.matchAll(pattern)) {
                const tail = match[1] || '';
                if ((0, __hordeExtractPorts___.ELSEWHERE_MARKERS).test(tail) || remotelyLocatedPrefix(match.index)) continue;
                // "is/s" alone is weak — require it to land on an actual presence cue.
                const verb = match[0].slice(variant.replace(/\\/g, '').length).trim().split(/\s+/)[0].toLowerCase();
                if ((verb === 'is' || verb === 's')
                    && !/\b(?:right )?(?:here|there|beside|next to|in front of|behind|across from|standing|sitting|leaning|waiting|already)\b/i.test(tail)) {
                    continue;
                }
                found.push({ id: npc.id, name: fullName, evidence: match[0].trim().slice(0, 80) });
                break;
            }
            if (found.some(hit => hit.id === npc.id)) break;
        }
    });
    return found;
}

function detectNarratedDepartures(world, sess, narrative) {
    const prose = (0, __hordeExtractPorts___.stripSpokenDialogue)(narrative);
    if (!prose.trim()) return [];
    const view = typeof (0, __hordeExtractPorts___.worldForSession) === 'function' ? (0, __hordeExtractPorts___.worldForSession)(world, sess) : world;
    const currentLocation = (0, __hordeExtractPorts___.getLocationRef)(view, sess.playerLocation);
    const currentExits = [...new Set((currentLocation?.exits || [])
        .map(exit => (0, __hordeExtractPorts___.resolveWorldExitTarget)(view, exit)?.id).filter(Boolean))];
    const found = [];
    (0, __hordeExtractPorts___.sessionNpcs)(world, sess).forEach(npc => {
        const entState = sess.entityStates?.[npc.id];
        if (!entState || !(0, __hordeExtractPorts___.isNpcActive)(entState) || entState.location !== sess.playerLocation) return;
        const variants = (0, __hordeExtractPorts___.narratedNpcNameVariants)(world, sess, npc);
        for (const variant of variants) {
            const departurePattern = new RegExp(
                `\\b${variant}\\s+(?:(?:quietly|quickly|slowly|suddenly|silently|reluctantly)\\s+)?(?:` +
                `leave(?:s)?(?=\\s*(?:[,.!?;]|the\\s+(?:room|scene|office|hall|house|building)))` +
                `|exit(?:s|ed)?(?=\\s*(?:[,.!?;]|the\\s+(?:room|scene|office|hall|house|building)))` +
                `|depart(?:s|ed)?` +
                `|(?:walk|step|head|go|run|slip|duck)(?:s|ed)?\\s+(?:back\\s+)?out` +
                `|is\\s+(?:now\\s+)?(?:gone|no longer here)|has\\s+gone` +
                `)\\b([^.!?\\n]{0,60})`, 'ig');
            for (const match of prose.matchAll(departurePattern)) {
                const evidence = match[0].trim().slice(0, 120);
                let destinationId = '';
                for (const location of view.locations || []) {
                    if (location.id === sess.playerLocation) continue;
                    const name = String(location.name || '').trim();
                    if (name.length < 3) continue;
                    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    if (new RegExp(`\\b${escaped}\\b`, 'i').test(match[0])
                        && (0, __hordeExtractPorts___.findWorldTravelPath)(view, sess.playerLocation, location.id)) {
                        destinationId = location.id;
                        break;
                    }
                }
                if (!destinationId && currentExits.length === 1) destinationId = currentExits[0];
                found.push({ id: npc.id, name: npc.name, destinationId, evidence });
                return;
            }
        }
    });
    return found;
}

function shouldAuditNarratedWorldLocation(command, turnSnapshot, movedThisTurn) {
    if (command === 'init' || movedThisTurn) return false;
    // An exit-button click commits mapped travel before the arrival "look"
    // turn begins. Its opening prose can naturally name the place just left;
    // that is not a new, uncommitted move back to the origin.
    return !(command === 'look'
        && turnSnapshot?.receiptCheckpoint?.tail?.audit?.source === 'engine_travel');
}

function detectNarratedLocation(world, sess, narrative) {
    const opening = (0, __hordeExtractPorts___.stripSpokenDialogue)(narrative).slice(0, 400);
    if (!opening.trim()) return null;
    const contextualMove = opening.match(
        /\byou\b[^.!?]{0,20}\b(?:go|walk|head|move|run|ride|climb|return|enter|step|cross|duck|slip|arrive)(?:s|ed|ped)?\b\s*(?:(?:to|towards?|into|inside|through|across|up|down|in)\s+)?([^.!?;,]{1,80})/i);
    if (contextualMove) {
        const phrase = String(contextualMove[1] || '')
            .split(/\s+(?:and|then|while|as|where|before|after)\s+/i)[0]
            .trim();
        const contextualTarget = (0, __hordeExtractPorts___.resolveWorldMovementTarget)(typeof (0, __hordeExtractPorts___.worldForSession) === 'function' ? (0, __hordeExtractPorts___.worldForSession)(world, sess) : world, sess.playerLocation, phrase, true, sess);
        if (contextualTarget) return contextualTarget;
    }
    for (const location of world.locations || []) {
        if (location.id === sess.playerLocation) continue;
        const name = String(location.name || '').trim();
        if (name.length < 4) continue;
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const framed = new RegExp(
            `(?:^|[.!?]\\s+)(?:the\\s+)?${escaped}\\b|` +                       // opens the scene
            `\\byou(?:'re| are)?\\s+(?:now\\s+)?(?:step|steps|stepped|walk|walks|walked|enter|enters|entered|move|moved|slip|slipped|duck|ducked|arrive|arrived|stand|standing)\\b[^.!?]{0,40}\\b${escaped}\\b`,
            'i');
        if (!framed.test(opening)) continue;
        if (!(0, __hordeExtractPorts___.findWorldTravelPath)(typeof (0, __hordeExtractPorts___.worldForSession) === 'function' ? (0, __hordeExtractPorts___.worldForSession)(world, sess) : world, sess.playerLocation, location.id, { session: sess })) continue;
        return location;
    }
    return null;
}

function applyNarratedLocation(world, sess, narrative) {
    const target = (0, __hordeExtractPorts___.detectNarratedLocation)(world, sess, narrative);
    if (!target) return null;
    const previous = sess.playerLocation;
    sess.playerLocation = target.id;
    sess.playerMovementSerial = Math.max(0, parseInt(sess.playerMovementSerial) || 0) + 1;
    console.warn(`Horde Engine: the scene reads as "${target.name}" but no location_id was recorded — moved the player there from ${previous}.`);
    return { from: previous, to: target.id, name: target.name };
}

function trimOutfitPhrase(phrase) {
    let text = String(phrase || '');
    // Cut the trailing clauses FIRST, so the garment scan below is judging
    // clothes rather than the rest of the sentence.
    // The next action: "…leathers and belt on the sword" is one garment and one
    // thing done afterwards; the following preposition gives it away. "black
    // and gold doublet" has none, so it survives.
    text = text.split((0, __hordeExtractPorts___.OUTFIT_NEXT_ACTION))[0];
    // And why they put it on: "a heavy wool cloak against the rain".
    text = text.split(/\s+(?:against|despite|because|for\s+(?:the\s+)?(?:warmth|cold|rain|journey|road|night|evening|occasion)|to\s+(?:keep|ward|hide|cover|stave))\b/i)[0];

    // What is left may still be a list of garments, which is worth keeping.
    const kept = [];
    for (const rawSegment of text.split(',')) {
        const segment = rawSegment.trim();
        if (!segment) break;
        // Once at least one garment has been captured, a relative clause is
        // narration about it, not another item: "the dress, which Maera left
        // out". Keep "that black dress" valid when it is the actual first
        // garment rather than treating every demonstrative as a clause.
        if (kept.length && /^(?:which|who|that)\b/i.test(segment)) break;
        if ((0, __hordeExtractPorts___.OUTFIT_CLAUSE_START).test(segment)) break;
        // Real outfits are often a coordinated list without commas ("a thin
        // pair of boxer shorts and an old tshirt"). Action/scene clauses have
        // already been cut by OUTFIT_NEXT_ACTION and OUTFIT_CLAUSE_START, so a
        // six-word ceiling discarded valid clothing far more often than it
        // protected us. Keep the capture bounded, but allow a natural outfit.
        if (segment.split(/\s+/).length > 14) break;
        kept.push(segment);
        if (kept.length >= 4) break;
    }
    return kept.join(', ').replace(/[,;:.\s]+$/, '').trim();
}

function normalizeOutfitItem(phrase) {
    const item = (0, __hordeExtractPorts___.trimOutfitPhrase)(String(phrase || '')
        .replace(/\s+/g, ' ')
        .replace(/^(?:my|your|the|a|an|some)\s+/i, '')
        .trim());
    if (item.length < 2 || item.length > 100) return '';
    if (/^(?:it|them|this|that|something|anything|nothing|clothes?)$/i.test(item)) return '';
    return item;
}

function detectPlayerOutfitIntent(input) {
    const prose = (0, __hordeExtractPorts___.stripSpokenDialogue)(String(input || '')).replace(/[*_~]/g, ' ');
    if (!prose.trim()) return null;
    // Deterministic state only follows completed first-person actions. Attempts,
    // refusals, hypotheticals and explicit negation belong to narration.
    if (/\bI\b[^.!?]{0,35}\b(?:try|tries|tried|attempt|attempted|want|wanted|plan|planned|might|may|could|would|refuse|refused|don['’]?t|do not|didn['’]?t|did not|never)\b[^.!?]{0,40}\b(?:change|dress|slip|swap|put|pull|throw|tug|don|wrap|fasten|buckle|strap|take|peel|strip|undress)\b/i.test(prose)) {
        return null;
    }
    const replacePatterns = [
        /\bI\b[^.!?]{0,25}\b(?:change|changed|slip|slipped|dress|dressed)\s+(?:in)?to\s+([^.!?;]{2,100})/i,
        // Treat explicit first-person clothing declarations as authoritative.
        // Players routinely type contractions without apostrophes ("im wearing")
        // or with a curly apostrophe; neither should require the model to repeat
        // the same fact in a tool call before the HUD can reflect it.
        /\bI(?:\s+am|['’]?m)\s+(?:now\s+)?(?:wearing|dressed\s+in|clad\s+in)\s+([^.!?;]{2,100})/i,
        /\bI\s+have\s+([^.!?;]{2,100}?)\s+on\b/i,
        /\bmy\s+(?:current\s+)?outfit\s+is\s+([^.!?;]{2,100})/i,
        /\bI\b[^.!?]{0,25}\b(?:swap|swapped)\s+(?:my\s+)?(?:outfit|clothes?)\s+(?:for|to)\s+([^.!?;]{2,100})/i
    ];
    for (const pattern of replacePatterns) {
        const match = prose.match(pattern);
        const item = (0, __hordeExtractPorts___.normalizeOutfitItem)(match?.[1]);
        if (item) return { mode: 'replace', item };
    }
    const addPatterns = [
        /\bI\b[^.!?]{0,20}\b(?:put|pull|throw|tug|slip|slipped)\s+on\s+([^.!?;]{2,100})/i,
        /\bI\b[^.!?]{0,20}\bdon(?:ned)?\s+([^.!?;]{2,100})/i,
        /\bI\b[^.!?]{0,20}\b(?:wrap|wrapped|fasten|fastened|buckle|buckled|strap|strapped)\s+([^.!?;]{2,100}?)(?:\s+(?:around|over|onto)\b|$)/i
    ];
    for (const pattern of addPatterns) {
        const match = prose.match(pattern);
        const item = (0, __hordeExtractPorts___.normalizeOutfitItem)(match?.[1]);
        if (item) return { mode: 'add', item };
    }
    const remove = prose.match(
        /\bI\b[^.!?]{0,20}\b(?:take|took|pull|pulled|slip|slipped|peel|peeled|throw|threw)\s+off\s+([^.!?;]{2,100})/i);
    if (remove) {
        const item = (0, __hordeExtractPorts___.normalizeOutfitItem)(remove[1]);
        if (item) return { mode: 'remove', item };
    }
    if (/\bI\s+(?:completely\s+)?undress(?:ed)?(?:\s+completely)?(?=\s*(?:[.!?,;]|$)|\s+(?:and|then)\b)/i.test(prose)
        || /\bI\b[^.!?]{0,25}\b(?:strip|stripped|undress|undressed|get|got)\b[^.!?]{0,20}\b(?:naked|undressed|bare|out of my clothes)\b/i.test(prose)) {
        return { mode: 'clear', item: '' };
    }
    return null;
}

function applyPlayerOutfitIntent(sess, input) {
    const intent = (0, __hordeExtractPorts___.detectPlayerOutfitIntent)(input);
    if (!intent) return null;
    const previous = String(sess.outfit || '').trim();
    let next = previous;
    if (intent.mode === 'replace') {
        next = intent.item;
    } else if (intent.mode === 'clear') {
        next = 'Undressed.';
    } else if (intent.mode === 'add') {
        const alreadyWorn = previous.toLowerCase().includes(intent.item.toLowerCase());
        next = alreadyWorn ? previous : [previous, intent.item].filter(Boolean).join(', ');
    } else if (intent.mode === 'remove') {
        if (!previous) return null; // Unknown clothing cannot become a known undressed state.
        const escaped = intent.item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        next = previous
            .replace(new RegExp(`(?:^|,|\\band\\b)\\s*(?:the\\s+|a\\s+|an\\s+)?${escaped}\\s*(?=,|\\band\\b|$)`, 'ig'), '')
            .replace(/\s*,\s*,+/g, ', ')
            .replace(/^\s*(?:,|and)\s*|\s*(?:,|and)\s*$/gi, '')
            .trim();
        if (next === previous && previous.toLowerCase().includes(intent.item.toLowerCase())) {
            next = previous.replace(new RegExp(escaped, 'ig'), '').replace(/\s*,\s*,+/g, ', ').trim();
        }
        if (!next) next = 'Undressed.';
    }
    next = String(next || '').replace(/\s+/g, ' ').replace(/^,\s*|\s*,$/g, '').slice(0, 240);
    if (!next || next.toLowerCase() === previous.toLowerCase()) return null;
    sess.outfit = next;
    console.log(`Horde Engine: Player-authored outfit ${intent.mode} — "${previous}" → "${next}".`);
    return { from: previous, to: next, mode: intent.mode, item: intent.item };
}

function detectNarratedOutfit(narrative) {
    // Dialogue is somebody TALKING about clothes, not the player changing.
    const prose = (0, __hordeExtractPorts___.stripSpokenDialogue)(String(narrative || ''));
    if (!prose.trim()) return null;

    for (const pattern of (0, __hordeExtractPorts___.OUTFIT_CHANGE_PATTERNS)) {
        const match = pattern.exec(prose);
        if (!match) continue;
        let outfit = String(match[1] || '')
            .replace(/\s+/g, ' ')
            .replace(/^(?:your|the|a|an|some)\s+/i, '')
            .replace(/[,;:]\s*$/, '')
            .trim();
        outfit = (0, __hordeExtractPorts___.trimOutfitPhrase)(outfit);
        if (outfit.length < 3 || outfit.length > 80) continue;
        // A pronoun or a bare verb is not a garment.
        if (/^(?:it|them|this|that|him|her|something|anything|nothing)$/i.test(outfit)) continue;
        return outfit;
    }
    if ((0, __hordeExtractPorts___.OUTFIT_REMOVAL_PATTERN).test(prose)) return 'Undressed.';
    return null;
}

function applyNarratedOutfit(sess, narrative) {
    const detected = (0, __hordeExtractPorts___.detectNarratedOutfit)(narrative);
    if (!detected) return null;
    const previous = String(sess.outfit || '');
    // Do not churn the field when the prose merely restates what they wear.
    if (previous.trim().toLowerCase() === detected.trim().toLowerCase()) return null;
    sess.outfit = detected;
    console.warn(`Horde Engine: the prose changed the player's outfit but no outfit_update was recorded — set to "${detected}".`);
    return { from: previous, to: detected };
}

function applyNarratedPresence(world, sess, narrative) {
    const detected = (0, __hordeExtractPorts___.detectNarratedPresence)(world, sess, narrative)
        .filter(hit => (0, __hordeExtractPorts___.worldNpcCanMove)(world, sess, hit.id, sess.playerLocation));
    detected.forEach(hit => {
        sess.entityStates[hit.id].location = sess.playerLocation;
        // The narration explicitly placed them here. Give that placement the
        // same authority as npc_moves so the next schedule sync cannot
        // immediately teleport them back out and make the cast flicker.
        sess.entityStates[hit.id].pinnedUntilTurn = (sess.turnCount || 1) + 6;
        console.warn(`Horde Engine: "${hit.name}" was narrated present but never recorded — pulled into the scene ("${hit.evidence}").`);
    });
    return detected;
}

function rollForScenePopulation(locationId, persist = true) {
    const world = (0, __hordeExtractPorts___.state).worlds.find(w => w.id === (0, __hordeExtractPorts___.state).activeWorldId);
    const sess = (0, __hordeExtractPorts___.getCurrentWorldSession)();
    if (!world || !sess) return;
    if (!(0, __hordeExtractPorts___.normalizeWorldGameRules)(world).modules.livingWorld) return;

    console.log(`Horde Engine: Rolling for scene density at ${locationId}`);

    // Every other subsystem draws from stableWorldRoll so that restoring a
    // snapshot and replaying a turn reproduces it exactly. Scene population is
    // replayed on reroll too (via applyUserDirectedMovement), so it seeds from
    // the same turn coordinates instead of Math.random — otherwise rerolling
    // silently rewrites who is standing in the room.
    const sceneSeed = `${world.id}|${sess.id}|${sess.turnCount || 1}|${locationId}`;

    // 1. Determine how many "extra" people should be here (0 to 3)
    const densityRoll = Math.floor((0, __hordeExtractPorts___.stableWorldRoll)(`${sceneSeed}|density`) * 4); // 0, 1, 2, or 3
    if (densityRoll === 0) return;

    // 2. Get NPCs that are "eligible" to be in this room
    const availableNPCs = world.entities.filter(ent => {
        if (ent.type !== 'npc') return false;
        if (ent.id === sess.playerEntityId) return false;
        if (!(0, __hordeExtractPorts___.worldNpcAccess)((0, __hordeExtractPorts___.worldForSession)(world, sess), ent.id, locationId, sess).ok) return false;
        if (!(0, __hordeExtractPorts___.isVisibleToSession)(ent, sess)) return false; // other timeline's NPC
        const entState = sess.entityStates[ent.id];
        if (!entState) return false;
        if (!(0, __hordeExtractPorts___.isNpcActive)(entState)) return false;         // the dead don't wander

        // Density is not a movement authority. Only unplaced actors are
        // eligible; existing positions and journeys survive entering a room.
        if (entState.location != null || entState.journey) return false;

        // ARBITRATION: never randomly teleport an NPC the narrative placed somewhere,
        // and never override NPCs whose whereabouts a schedule governs.
        if ((0, __hordeExtractPorts___.isNpcPinned)(sess, entState)) return false;
        const hasTimelineSchedule = Object.prototype.hasOwnProperty.call(sess.npcScheduleOverrides || {}, ent.id)
            && sess.npcScheduleOverrides[ent.id].length > 0;
        if (hasTimelineSchedule || (world.hudConfig?.enableSchedules && ent.schedule && ent.schedule.length > 0)) return false;

        // Resident Logic: Are they "Home"?
        // Home may be written as an id or a name, in any casing, so resolve it
        // the same way every other location reference in the engine is.
        const homeRef = ent.homeLocation || ent.startLocation;
        const belongsHere = !!homeRef && (0, __hordeExtractPorts___.getLocationRef)(world, homeRef)?.id === locationId;
        const npcRoll = (0, __hordeExtractPorts___.stableWorldRoll)(`${sceneSeed}|${ent.id}`);

        if (belongsHere) {
            // Time-based probability
            const hour = (0, __hordeExtractPorts___.getWorldTimeData)(world, sess).hours24;
            const isNight = hour < 8 || hour >= 20; // 8 PM to 8 AM

            const homeChance = isNight ? 0.95 : 0.50; // 95% at night, 50% during day
            return npcRoll < homeChance;
        }

        // Wanderer Logic
        const isMentionedElsewhere = world.locations.some(l => l.description && l.description.toLowerCase().includes(ent.name.toLowerCase()));
        const isWanderer = !homeRef && !isMentionedElsewhere;

        // 15% chance for a wanderer to appear
        return isWanderer && npcRoll < 0.15;
    });

    // 3. Order deterministically and pick. (A `0.5 - random()` comparator is
    // both non-uniform and inconsistent, which some engines reject outright.)
    const selected = [...availableNPCs]
        .sort((a, b) => (0, __hordeExtractPorts___.stableWorldRoll)(`${sceneSeed}|pick|${a.id}`) - (0, __hordeExtractPorts___.stableWorldRoll)(`${sceneSeed}|pick|${b.id}`))
        .slice(0, densityRoll);

    selected.forEach(npc => {
        if (sess.entityStates[npc.id]) {
            sess.entityStates[npc.id].location = locationId;
            // Presence must be storytold, never silent — tell the DM they're here.
            (0, __hordeExtractPorts___.queueEngineEvent)(sess, `${npc.name} is present in this location — establish their presence naturally in the scene.`);
            console.log(`Horde Engine: Living World — ${npc.name} moved to scene.`);
        }
    });

    if (persist) (0, __hordeExtractPorts___.saveWorldsState)().catch(() => {});
}
return { stripSpokenDialogue, narratedNpcNameVariants, worldNarratedNpcLocationConflicts, detectNarratedPresence, detectNarratedDepartures, shouldAuditNarratedWorldLocation, detectNarratedLocation, applyNarratedLocation, trimOutfitPhrase, normalizeOutfitItem, detectPlayerOutfitIntent, applyPlayerOutfitIntent, detectNarratedOutfit, applyNarratedOutfit, applyNarratedPresence, rollForScenePopulation };
}
__hordeExtractRoot___.HordeWorldPerceptionAdapter = { create };
})(globalThis);
