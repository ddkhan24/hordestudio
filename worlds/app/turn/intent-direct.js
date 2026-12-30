/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
function normalizeWorldPlayerCommandPronoun(value) {
    return String(value || '').replace(/^(\s*)you(?=i\b)/i, '$1')
        .replace(/^(\s*)(?:y?you)(?:\s*y?you){0,3}\b/i, '$1You');
}

function extractUserMovementTarget(userInput) {
    const original = String(userInput || '').trim();
    if (!original) return '';
    const text = (0, __hordeExtractPorts_.normalizeWorldPlayerCommandPronoun)(original.replace(/[*_~]/g, ' '))
        .replace(/\s+/g, ' ').trim();
    // Dialogue between action clauses is not part of the movement grammar.
    // Replace it with a sentence boundary so a later explicit player action
    // (… "wait" I enter the bathroom) can still be examined.
    const actionText = text
        .replace(/[“"][^”"]*[”"]/g, '. ')
        .replace(/\s+/g, ' ')
        .trim();
    // Players narrate movement in past tense as often as present ("I stepped
    // outside", "we went to the docks"), so both forms are locomotion verbs.
    // The trailing \b keeps "stepped" from matching as "step" + garbage.
    // A destination is a short noun phrase. Everything a player writes after it
    // — spoken lines, stage business, a second clause — belongs to the DM, not
    // to the pathfinder. Without this, "I head to the bathroom gently pushing
    // Emily away \"first one out gets dips\"" is taken as one location name.
    const trimTarget = phrase => {
        let value = String(phrase || '').trim();
        const quote = value.search(/["'“”‘’]/);
        if (quote >= 0) value = value.slice(0, quote);           // dialogue starts here
        value = value.split(/\s+(?:while|as|and|then|so|but|because|before|after|with|without|to\s+see|in\s+order)\s+/i)[0];
        value = value.replace(/\s+(?:gently|quietly|slowly|quickly|carefully|softly|firmly|roughly)\b[\s\S]*$/i, '');
        value = value.replace(/\s+\w+ing\s+(?:(?:the|a|an|my|our|your|his|her|their|it|them)\b|[A-Z][a-z]+)[\s\S]*$/, match =>
            // Keep participles that are part of a name ("the Burning Hall"),
            // drop them when they open a new clause ("... pushing Emily away").
            // Title-cased location components such as "Guest Wing Hallway" are
            // names, too; never discard them as if "Wing" were stage business.
            /^\s+[A-Z]/.test(match) || /^\s+(?:burning|sunken|drowned|shattered|standing|winding|whispering|rising|falling)\b/i.test(match) ? match : '');
        return value.trim().split(/\s+/).slice(0, 8).join(' ').replace(/[.,;:!?]+$/, '').trim();
    };
    const resolveMatch = match => {
        const target = trimTarget(match[1] || '');
        const whole = String(match[0] || '');
        const verbRaw = match[0].match(/\b(exit(?:ed)?|leave|left)\b/i)?.[1]?.toLowerCase();
        const verb = verbRaw ? (verbRaw.startsWith('exit') ? 'exit' : 'leave') : '';
        // "Leave the gate shut" changes no location. The coordinated-move
        // grammar can otherwise read "and leave" after a player action as
        // locomotion, then fuzzy-resolve "the gate shut" to a nearby exit.
        if (verb === 'leave'
            && /^(?:the\s+|a\s+|an\s+)?(?:gate|door|lock|latch|barrier|valve|passage|entrance|window)\b[^.!?]{0,60}\b(?:shut|closed|locked|open|opened|untouched|sealed|unlocked|ajar)\b/i.test(target)) return '';
        // "Leave the square by the east road" names the origin first. The
        // route direction, not the square, is the destination clue. Treating
        // the entire phrase as a fuzzy place once sent players back to the inn.
        const departureDirection = verb && target.match(/\bby\s+(?:the\s+)?(north|south|east|west|northeast|northwest|southeast|southwest|up|down)\b/i);
        if (departureDirection) return departureDirection[1].toLowerCase();
        // "I leave Gloria at reception" leaves a person behind; it does not
        // name Gloria's home as the player's destination. A later clause may
        // still say where the player actually goes.
        if (verb && /^[A-Z][a-z]+\s+at\s+/i.test(target)) return '';
        // "out", "outside", "out of the room/the vault/here" are all the same
        // outward intent the resolver understands as 'out'.
        if (/^out(?:side)?(?:\s+of\s+\S.*)?$/i.test(target)) return 'out';
        if (!target && /\b(?:inside|indoors?|in)\s*$/i.test(whole)) return 'inside';
        if (!target && /\bthrough\s+(?:the\s+)?(?:door|doorway|entrance|gate)\s*$/i.test(whole)) return 'inside';
        if (verb && /^(?:the\s+)?(?:room|place|area|building|house|here)?$/i.test(target)) return verb;
        // A person/object pronoun is never a place. Keep scanning: prose often
        // contains a non-destination verb first ("I cross her") followed by
        // the real move ("I enter the bathroom").
        if (/^(?:(?:right|straight)\s+)?(?:past\s+)?(?:him|her|them|you|me|us|it|someone|somebody)$/i.test(target)) return '';
        if (target) return target;
        if (verb) return verb;
        return '';
    };
    const negatedCoordinatedMove = (index, continuation = '') => {
        // In "I do not take the lantern, leave the square, or promise", the
        // negation governs the whole coordinated list. A later "then I walk"
        // or "but I leave" starts a new affirmative action.
        if (/\b(?:then|but|instead|rather)\b/i.test(continuation)) return false;
        const boundary = Math.max(actionText.lastIndexOf('.', index),
            actionText.lastIndexOf('!', index), actionText.lastIndexOf('?', index));
        const prefix = actionText.slice(boundary + 1, index);
        const subjects = [...prefix.matchAll(/\b(?:i|we)\b/gi)];
        const currentClause = subjects.length ? prefix.slice(subjects.at(-1).index).trim() : '';
        const negation = /^(?:i|we)\s+(?:(?:do|did|will)\s+not|don't|didn't|won't|never|refuse\s+to)\b/i;
        return negation.test(currentClause) && !/\b(?:then|but|instead|rather)\b/i.test(currentClause);
    };
    // Natural first-person prose often wraps the locomotion verb in a small
    // transition: "I turn to head out to the hall", "I'm walking to the
    // kitchen", or "I start to walk toward the gate". These are completed
    // player moves just as surely as "I go to..." and must be committed before
    // narration begins, otherwise the prose and authoritative ledger diverge.
    const movementCandidates = [];
    const draggedCompanion = (0, __hordeExtractPorts_.worldDraggedCompanionIntent)(actionText);
    if (draggedCompanion) movementCandidates.push({ index: draggedCompanion.index, priority: 1,
        target: trimTarget(draggedCompanion.target) });
    const movingTogether = (0, __hordeExtractPorts_.worldPlayerWithCompanionIntent)(actionText);
    if (movingTogether) movementCandidates.push({ index: movingTogether.index, priority: 1,
        target: trimTarget(movingTogether.target) });
    const actorMovement = /(?:^|[.!?]\s+|,\s+(?:but\s+)?)(?:(?:then|so)\s+)?(?:(?:i|we)(?:(?:\s+(?:am|are))|['’]m)?\s+|let'?s\s+)(?:(?:turn(?:ed)?|start(?:ed)?|begin|began)\s+(?:to\s+|and\s+)?)?(?:go|went|walk(?:ed|ing)?|head(?:ed|ing)?|travel(?:l?ed|l?ing)?|moved?|moving|run|ran|running|ride|rode|riding|climb(?:ed|ing)?|return(?:ed|ing)?|enter(?:ed|ing)?|exit(?:ed|ing)?|leave|left|leaving|step(?:ped|ping)?|cross(?:ed|ing)?|ma[dk]e\s+(?:my|our)\s+way|sleep|slept)\b\s*(?:out\s+(?=(?:to|towards?)\b))?(?:(?:to|towards?|into|inside|through|across|up|down|for|in)\s+)?([^,.;!?]+)?/ig;
    for (const actorMatch of actionText.matchAll(actorMovement)) {
        const resolved = resolveMatch(actorMatch);
        if (resolved) movementCandidates.push({ index: actorMatch.index, target: resolved });
    }

    // A first-person turn commonly begins with another action before moving:
    // "I yawn and step out", "I open the door, then walk into the hall".
    // The subject remains the player across that coordinated clause. Requiring
    // locomotion to be the first verb made the narration move while canonical
    // state stayed behind. Keep this actor-safe by requiring a coordinator
    // immediately before the movement verb; "I tell Emily to step out" and
    // "I watch as Emily leaves" therefore remain somebody else's movement.
    const continuedActorMovement = /(?:^|[.!?]\s+)(?:(?:then|so)\s+)?(?:i|we)\b[^.!?]{0,100}?(?:,\s*(?:and\s+|then\s+)?|\s+(?:and|then|so|before|after|as|while)\s+)(?:(?:i|we)(?:(?:\s+(?:am|are))|['’]m)?\s+)?(?:(?:turn(?:ed)?|start(?:ed)?|begin|began)\s+(?:to\s+|and\s+)?)?(?:go|went|walk(?:ed|ing)?|head(?:ed|ing)?|travel(?:l?ed|l?ing)?|moved?|moving|run|ran|running|ride|rode|riding|climb(?:ed|ing)?|return(?:ed|ing)?|enter(?:ed|ing)?|exit(?:ed|ing)?|leave|left|leaving|step(?:ped|ping)?|cross(?:ed|ing)?|ma[dk]e\s+(?:my|our)\s+way)\b\s*(?:out\s+(?=(?:to|towards?)\b))?(?:(?:to|towards?|into|inside|through|across|up|down|for|in)\s+)?([^,.;!?]+)?/ig;
    for (const continuedMatch of actionText.matchAll(continuedActorMovement)) {
        if (/^\s*(?:i|we)\s+(?:(?:do|did|will)\s+not|don't|didn't|won't|never|refuse\s+to)\b/i
            .test(continuedMatch[0].replace(/^[.!?]\s+/, ''))
            && !/\b(?:then|but|instead|rather)\b/i.test(continuedMatch[0])) continue;
        if (/\b(?:tell|ask|order|instruct|command)\s+\w+(?:\s+\w+)?\s+to\b/i.test(continuedMatch[0])
            && !continuedMatch[0].includes(',')) continue;
        const resolved = resolveMatch(continuedMatch);
        if (resolved) movementCandidates.push({ index: continuedMatch.index + continuedMatch[0].lastIndexOf(continuedMatch[1] || ''), target: resolved });
    }

    // Carrying an object through a route is still the player's own movement:
    // "I take my binder through the bullpen and into Denton's office."
    // Restrict this to into/through so a handoff "to Gloria" cannot resolve
    // to Gloria's home.
    const carryingMovement = /(?:^|[.!?]\s+|,\s+|(?:then|and)\s+)(?:i|we)\s+(?:take|carry|bring)\b([^.!?]{0,200})/ig;
    for (const carry of actionText.matchAll(carryingMovement)) {
        const route = String(carry[1] || '');
        const waypoints = /\b(?:into|through)\s+([^,.;!?]+?)(?=\s+and\s+(?:into|through)\b|[,.;!?]|$)/ig;
        for (const waypoint of route.matchAll(waypoints)) {
            const target = trimTarget(waypoint[1]);
            if (target) movementCandidates.push({ index: carry.index + carry[0].indexOf(route) + waypoint.index, target });
        }
    }

    // Players also use direct second-person commands in the story composer:
    // "You take Cassy with you into the round room" is a player move to that
    // mapped room. The named companion is handled separately by the travel
    // reducer; never treat "take Cassy with you" alone as a destination.
    if (!/^["'“‘]/.test(original)) {
        const accompaniedMove = /(?:^|[.!?]\s+)(?:i|we|you)\s+(?:take|bring|lead|escort)\s+[^,.;!?]{1,100}?\s+with\s+(?:me|us|you)\s+(?:to|towards?|into|through|out(?:side)?(?:\s+of)?|inside)\s+([^,.;!?]+)/ig;
        for (const match of actionText.matchAll(accompaniedMove)) {
            const target = trimTarget(match[1]);
            if (target) movementCandidates.push({ index: match.index, target });
        }
    }

    // A player may name a mapped edge rather than use "go": "I take the
    // single east-road exit to Marsh Causeway". Do not mistake an ordinary
    // "take the strap" inventory action for a move.
    const chosenExit = /(?:^|[.!?]\s+|,\s+)(?:i|we)\s+take\s+(?:the\s+|a\s+)?(?:[\w-]+\s+){0,5}?(?:exit|road|path|route)\s+to\s+([^,.;!?]+)/ig;
    for (const match of actionText.matchAll(chosenExit)) {
        const target = trimTarget(match[1]);
        if (target) movementCandidates.push({ index: match.index + match[0].lastIndexOf(match[1]), target });
    }

    // "Follow the mapped causeway toward the tower" is traversal of the
    // named route, not arrival at the tower. Require a first-person subject
    // or a continuation of the player's own clause; NPC orders stay inert.
    const followRoute = /(?:^|[.!?]\s+|,\s+)(?:i|we)\s+follow\s+([^,.;!?]+)/ig;
    for (const match of actionText.matchAll(followRoute)) {
        const target = trimTarget(match[1]).split(/\s+towards?\s+/i)[0].trim();
        if (target) movementCandidates.push({ index: match.index + match[0].lastIndexOf(match[1]), target });
    }
    const continuedFollowRoute = /(?:^|[.!?]\s+)(?:i|we)\b[^.!?]{0,140}?\s+and\s+follow\s+([^,.;!?]+)/ig;
    for (const match of actionText.matchAll(continuedFollowRoute)) {
        const target = trimTarget(match[1]).split(/\s+towards?\s+/i)[0].trim();
        if (target) movementCandidates.push({ index: match.index + match[0].lastIndexOf(match[1]), target });
    }

    // The subject carries across coordinated player actions: "I leave Gloria
    // at reception, cross the bullpen, and enter Denton's office." Prefer
    // the final destination, not an intermediate waypoint. Do not infer a
    // player action from another character's explicit subject.
    if (/(?:^|[.!?]\s+)(?:i|we|let'?s)\b/i.test(actionText)) {
        const coordinatedMovement = /(?:,\s*(?:and\s+|then\s+)?|\s+(?:and|then)\s+)(?:go|went|walk(?:ed|ing)?|head(?:ed|ing)?|travel(?:l?ed|l?ing)?|moved?|moving|run|ran|running|ride|rode|riding|climb(?:ed|ing)?|return(?:ed|ing)?|enter(?:ed|ing)?|exit(?:ed|ing)?|leave|left|leaving|step(?:ped|ping)?|cross(?:ed|ing)?)\b\s*(?:(?:to|towards?|into|inside|through|across|up|down|for|in)\s+)?([^,.;!?]+)?/ig;
        for (const match of actionText.matchAll(coordinatedMovement)) {
            const priorClause = actionText.slice(Math.max(0, actionText.lastIndexOf('.', match.index) + 1), match.index);
            if (negatedCoordinatedMove(match.index, match[0])) continue;
            if (!match[0].trimStart().startsWith(',')
                && /\b(?:tell|ask|order|instruct|command)\s+\w+(?:\s+\w+)?\s+to\b/i.test(priorClause)
                && !priorClause.includes(',')) continue;
            const resolved = resolveMatch(match);
            if (resolved) movementCandidates.push({ index: match.index, target: resolved });
        }
    }
    if (movementCandidates.length) {
        movementCandidates.sort((a, b) => a.index - b.index || (a.priority || 0) - (b.priority || 0));
        return movementCandidates[movementCandidates.length - 1].target;
    }

    // Bare commands are accepted only when the message is not quoted dialogue.
    // `"Go to the tower," I tell Rowan` must move Rowan, not the player.
    if (!/^["'“‘]/.test(original)) {
        const commandMovement = /^(?:(?:then|so)\s+)?(?:go|walk|head|travel|move|run|ride|climb|return|enter|exit|leave|step|cross)\b\s*(?:(?:to|towards?|into|inside|through|across|up|down|for|in)\s+)?([^,.;!?]+)?/i;
        const commandMatch = actionText.match(commandMovement);
        if (commandMatch) {
            const resolved = resolveMatch(commandMatch);
            if (resolved) return resolved;
        }
    }
    return '';
}

function worldDraggedCompanionIntent(userInput) {
    const input = (0, __hordeExtractPorts_.normalizeWorldPlayerCommandPronoun)(String(userInput || '').replace(/[*_~]/g, ' ')).trim();
    if (!input || /^["'“‘]/.test(input)) return null;
    const actionText = input.replace(/[“"][^”"]*[”"]/g, '. ');
    // A player can describe contact and transport in adjacent clauses. Keep
    // the named person attached to the destination across a gendered pronoun.
    const germanCoordinated = /(?:^|[.!?]\s+)(?:(?:und\s+)?dann\s+)?(?:ich|wir|du|ihr)\s+(?:pack\w*|greif\w*|fass\w*|nehm\w*|halt\w*)\s+([^,.;!?]{1,80}?)\s+(?:an\s+(?:der|dem)\s+(?:hand|arm|schulter)\s*)?(?:,?\s*(?:und|dann)\s+)(?:zieh\w*|zerr\w*|schieb\w*|trag\w*|schlepp\w*|fuehr\w*|führ\w*)\s+(?:sie|ihn|es|die\s+person|den\s+menschen)?\s*(?:mit\s+(?:(?:dir|mir|uns|euch)\s+)?)?(?:in|ins|durch|nach|zum|zur)\s+([^,.;!?]+)/iu.exec(actionText);
    if (germanCoordinated) return { index: germanCoordinated.index,
        person: germanCoordinated[1].trim(), target: germanCoordinated[2].trim() };
    const coordinated = /(?:^|[.!?]\s+)(?:(?:and\s+)?then\s+)?(?:i|we|you|youyou)\s+(?:grab(?:bed)?|gab|seiz(?:e|ed)|take|took)\s+([^,.;!?]{1,80}?)\s+(?:by\s+the\s+(?:hand|arm|wrist|shoulder)\s+)?(?:,?\s*(?:and|then)\s+)(?:drag(?:ged)?|pull(?:ed)?|carr(?:y|ied)|haul(?:ed)?|lead|led)\s+(?:him|her|them)\s+(?:to|into|through)\s+([^,.;!?]+)/i.exec(actionText);
    if (coordinated) return { index: coordinated.index, person: coordinated[1].trim(), target: coordinated[2].trim() };
    const direct = /(?:^|[.!?]\s+)(?:(?:and\s+)?then\s+)?(?:i|we|you|youyou)\s+(?:try\s+to\s+)?(?:drag(?:ged)?|pull(?:ed)?|push(?:ed)?|carr(?:y|ied)|haul(?:ed)?|lead|led|escort(?:ed)?)\s+([^,.;!?]{1,80}?)\s+(?:to|toward|towards|into|through)\s+([^,.;!?]+)/i.exec(actionText);
    if (direct) return { index: direct.index, person: direct[1].trim(), target: direct[2].trim() };
    const german = /(?:^|[.!?]\s+)(?:(?:und\s+)?dann\s+)?(?:ich|wir|du|ihr)\s+(?:zieh\w*|schieb\w*|trag\w*|schlepp\w*|zerr\w*|führ\w*)\s+([^,.;!?]{1,80}?)\s+(?:mit\s+(?:mir|dir|uns|euch)\s+)?(?:in|ins|durch|nach|zum|zur)\s+([^,.;!?]+)/iu.exec(actionText);
    if (german) return { index: german.index, person: german[1].trim(), target: german[2].trim() };
    // Only physical attempts need a resistance outcome. Plain "take Linda
    // to the cellar" is accompanied travel, like "go with Linda".
    const forced = /(?:^|[.!?]\s+)(?:i|we|you)\s+(?:take|took|bring|brought)\s+([^,.;!?]{1,80}?)\s+(?:to|into|through)\s+([^,.;!?]+)/i.exec(actionText);
    if (forced && /\b(?:by the (?:arm|wrist|shoulder)|against (?:her|his|their) will|forcibly|by force|resisting|struggling)\b/i.test(forced[0]))
        return { index: forced.index, person: forced[1].trim(), target: forced[2].trim() };
    return null;
}

function worldPhysicalTransportCandidates(world, sess, userInput) {
    const attempt = (0, __hordeExtractPorts_.worldDraggedCompanionIntent)(userInput);
    if (!attempt) return [];
    return (0, __hordeExtractPorts_.sessionNpcs)(world, sess).filter(npc => new RegExp(
        `(^|[^\\p{L}\\p{N}])${String(npc.name || npc.id)
            .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}\\p{N}]|$)`, 'iu')
        .test(attempt.person));
}

function worldPlayerWithCompanionIntent(userInput) {
    const input = (0, __hordeExtractPorts_.normalizeWorldPlayerCommandPronoun)(userInput).trim();
    if (!input || /^["'“‘]/.test(input)) return null;
    const actionText = input.replace(/[“"][^”"]*[”"]/g, '. ');
    const patterns = [
        // "I go with Linda" / "Ich gehe mit Linda an der Hand ..."
        /(?:^|[.!?]\s+)(?:i|we|you|ich|wir)\s+(?:go|went|walk(?:ed)?|head(?:ed)?|travel(?:l?ed)?|move(?:d)?|enter(?:ed)?|step(?:ped)?|gehe|gehen|laufe|laufen|betrete|betreten)\s+(?:with|mit)\s+([^,.;!?]{1,80}?)\s+(?:to|into|through|in|nach|zu|zum|zur|durch)\s+([^,.;!?]+)/i,
        // "I take Linda by the hand and walk ..." / "Ich nehme Linda an der Hand und gehe ..."
        /(?:^|[.!?]\s+)(?:i|we|you|ich|wir)\s+(?:take|took|hold|grab|nehme|nehmen|halte|halten|greife|greifen)\s+([^,.;!?]{1,80}?)\s+(?:by\s+the\s+hand|an\s+der\s+hand)\s+(?:and|und|then|dann)\s+(?:go|went|walk(?:ed)?|head(?:ed)?|move(?:d)?|gehe|gehen|laufe|laufen)\s+(?:to|into|through|in|nach|zu|zum|zur|durch)\s+([^,.;!?]+)/i,
        // "Linda follows me into the room" / "Linda folgt mir in den Raum"
        /(?:^|[.!?]\s+)([^,.;!?]{1,80}?)\s+(?:follows?\s+(?:me|us)|folgt\s+(?:mir|uns))\s+(?:to|into|through|in|nach|zu|zum|zur|durch)\s+([^,.;!?]+)/i,
        // "I go into the room and Linda follows me" (also a second sentence).
        /(?:^|[.!?]\s+)(?:i|we|you|ich|wir)\s+(?:go|went|walk(?:ed)?|head(?:ed)?|move(?:d)?|gehe|gehen|laufe|laufen)\s+(?:to|into|through|in|nach|zu|zum|zur|durch)\s+([^,.;!?]{1,80}?)\s+(?:and|und)\s+([^,.;!?]{1,80}?)\s+(?:follows?\s+(?:me|us)|folgt\s+(?:mir|uns))(?:[.!?]|$)/i,
        /(?:^|[.!?]\s+)(?:i|we|you|ich|wir)\s+(?:go|went|walk(?:ed)?|head(?:ed)?|move(?:d)?|gehe|gehen|laufe|laufen)\s+(?:to|into|through|in|nach|zu|zum|zur|durch)\s+([^,.;!?]{1,80})[.!?]\s+([^,.;!?]{1,80}?)\s+(?:follows?\s+(?:me|us)|folgt\s+(?:mir|uns))(?:[.!?]|$)/i
    ];
    for (const [index, pattern] of patterns.entries()) {
        const match = pattern.exec(actionText);
        if (!match) continue;
        const targetFirst = index >= 3;
        const person = String(targetFirst ? match[2] : match[1])
            .replace(/\s+(?:by\s+the\s+hand|an\s+der\s+hand)$/i, '').trim();
        const target = String(targetFirst ? match[1] : match[2]).trim();
        if (person && target) return { index: match.index, person, target };
    }
    // "You take Linda to the Round Room" commits the same accompanied trip.
    // An article-led object such as "the key" belongs to carrying, not escort.
    const taking = /(?:^|[.!?]\s+)(?:i|we|you|youyou)\s+(?:take|took|bring|brought)\s+([^,.;!?]{1,80}?)\s+(?:to|into|through)\s+([^,.;!?]+)/i.exec(actionText);
    if (!taking || /^(?:the|a|an|my|our|your|this|that)\s+/i.test(taking[1])) return null;
    return { index: taking.index, person: taking[1].replace(/\s+with\s+(?:me|us|you)$/i, '').trim(), target: taking[2].trim() };
}

function requestedWorldTravelCompanionIds(world, sess, userInput) {
    const input = (0, __hordeExtractPorts_.normalizeWorldPlayerCommandPronoun)(userInput).trim();
    if (!input || /^["'“‘]/.test(input)) return [];
    const pairedMove = (0, __hordeExtractPorts_.worldDraggedCompanionIntent)(input) || (0, __hordeExtractPorts_.worldPlayerWithCompanionIntent)(input);
    if (pairedMove) {
        let matches = (0, __hordeExtractPorts_.findReferencedWorldNpcs)(world, sess, pairedMove.person);
        // A one-letter slip in a single given name is safe only when exactly
        // one present NPC matches. Never infer a distant or ambiguous escort.
        if (!matches.length) {
            const requested = (0, __hordeExtractPorts_.normalizedNpcNameParts)(pairedMove.person).clean;
            const oneEdit = (left, right) => {
                if (Math.abs(left.length - right.length) > 1) return false;
                let i = 0, j = 0, edits = 0;
                while (i < left.length && j < right.length) {
                    if (left[i] === right[j]) { i++; j++; continue; }
                    if (++edits > 1) return false;
                    if (left.length >= right.length) i++;
                    if (right.length >= left.length) j++;
                }
                return edits + (left.length - i) + (right.length - j) === 1;
            };
            if (requested.length >= 4 && !requested.includes(' ')) {
                matches = (0, __hordeExtractPorts_.sessionNpcs)(world, sess).filter(npc =>
                    sess.entityStates?.[npc.id]?.location === sess.playerLocation
                    && (0, __hordeExtractPorts_.npcReferenceVariants)(npc).some(name => !name.includes(' ')
                        && oneEdit(requested, name)));
            }
        }
        return matches.length === 1 && sess.entityStates?.[matches[0].id]?.location === sess.playerLocation
            ? [matches[0].id] : [];
    }
    const request = input.match(/(?:^|[.!?]\s+)(?:i|we|you)\s+(?:take|bring|lead|escort)\s+([^,.;!?]{1,100}?)\s+with\s+(?:me|us|you)\s+(?:to|towards?|into|through|out(?:side)?(?:\s+of)?|inside)\b/i);
    if (!request) return [];
    const matches = (0, __hordeExtractPorts_.findReferencedWorldNpcs)(world, sess, request[1]);
    return matches.length === 1 && sess.entityStates?.[matches[0].id]?.location === sess.playerLocation
        ? [matches[0].id] : [];
}

function userRequestsWorldDoorRelock(userInput) {
    const input = String(userInput || '');
    const match = /\b(?:re[ -]?lock(?:s|ed|ing)?|lock(?:s|ed|ing)?\s+(?:(?:the|a|that|this|it|door|gate|lock)\s+){0,5}(?:again|behind\s+(?:me|us|you)|after\s+(?:me|us|you)))\b/i.exec(input);
    if (!match) return false;
    const preceding = input.slice(Math.max(0, match.index - 35), match.index);
    return !/\b(?:do\s+not|don't|did\s+not|didn't|never|without)\s+(?:\w+\s+){0,4}$/i.test(preceding);
}

function worldRequestedDoorTargetName(phrase) {
    return (0, __hordeExtractPorts_.normalizeLocationSearchText)(String(phrase || '')
        .split(/\s+(?:and|then|before|after|while)\b/i)[0]
        .replace(/\s+(?:with|using)\s+(?:(?:the|a|an|my|your)\s+)?[^,.;!?]{1,60}?\b(?:key|keycard)\b.*$/i, ''));
}

function worldNamedDoorKey(phrase) {
    const match = /\b(?:with|using|use|used|insert|inserted)\s+(?:(?:the|my|a|an)\s+)?([\w-]+(?:\s+[\w-]+){0,3}\s+key(?:card)?)\b/i.exec(String(phrase || ''));
    const name = String(match?.[1] || '').replace(/^(?:the|my|a|an)\s+/i, '').trim();
    return /^(?:key|keycard)$/i.test(name) ? '' : name;
}

function normalizeWorldPlayerDoorCommand(world, sess, userInput) {
    let input = (0, __hordeExtractPorts_.normalizeWorldPlayerCommandPronoun)(userInput).trim();
    if (!input || /^["'“‘]/.test(input)
        || /\b(?:if|unless|without|would|could|might|do not|don't|did not|didn't|never)\b/i.test(input)) return input;
    const personaName = String(sess?.playerIdentity?.personaName || '').trim();
    const knownNpc = personaName && (0, __hordeExtractPorts_.sessionNpcs)(world, sess).some(npc =>
        String(npc.name || '').trim().toLowerCase() === personaName.toLowerCase());
    if (personaName && !knownNpc) {
        const escaped = personaName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const named = new RegExp(`^(?:the\\s+)?${escaped}\\s+(locks?|unlocks?|opens?|closes?)\\b`, 'i').exec(input);
        if (named) input = `You ${named[1].toLowerCase().replace(/s$/, '')}${input.slice(named[0].length)}`;
    }
    input = input.replace(/^the\s+player\s+(locks?|unlocks?|opens?|closes?)\b/i,
        (_, verb) => `You ${verb.toLowerCase().replace(/s$/, '')}`);
    const inserted = /^(?:i|we|you)\s+insert(?:s|ed)?\s+(?:(?:the|a|an|my|your)\s+)?(?:[\w-]+\s+){0,3}key\b[^.!?]{0,80}?\s+and\s+turn(?:s|ed)?\s+it\s+to\s+(lock|unlock)\s+((?:(?:the|a|an)\s+)?(?:[\w-]+\s+){0,3}(?:door|gate|entrance|exit)\b[^.!?]*)/i.exec(input);
    if (inserted) return `You ${inserted[1]} ${inserted[2]}`;
    const closed = /^(?:i|we|you)\s+close(?:s|d)?\s+((?:(?:the|a|an)\s+)?(?:door|gate|entrance|exit)\b[^.!?]*?)\s+and\s+lock(?:s|ed)?\s+it(?:\s+behind\s+(?:me|us|you))?\s*[.!?]?$/i.exec(input);
    if (closed) return `You lock ${closed[1]}`;
    if (/^(?:i|we|you)\s+turn(?:s|ed)?\s+(?:the|my|a)\s+key\s+in\s+(?:the|a)\s+lock\s*[.!?]?$/i.test(input)) {
        const view = (0, __hordeExtractPorts_.worldForSession)(world, sess);
        const from = (0, __hordeExtractPorts_.getLocationRef)(view, sess.playerLocation);
        const doors = new Map((from?.exits || []).filter(exit => exit && typeof exit === 'object'
            && (0, __hordeExtractPorts_.worldExitLockConfig)(exit).requiredItem).map(exit => [exit.doorId || (0, __hordeExtractPorts_.getExitTargetName)(exit), exit]));
        if (doors.size === 1) {
            const exit = doors.values().next().value;
            const opened = sess.unlockedExits?.[exit.doorId] === true;
            return `You ${opened ? 'lock' : 'unlock'} the door`;
        }
    }
    return input;
}

function applyPlayerKeyDoorOpening(world, sess, userInput, keyPhrase = userInput) {
    const input = (0, __hordeExtractPorts_.normalizeWorldPlayerCommandPronoun)(userInput).trim();
    if (!input || /^["'“‘]/.test(input)) return null;
    const actionText = input.replace(/[“"][^”"]*[”"]/g, '. ').replace(/\s+/g, ' ');
    const match = /(?:^|[.!?]\s+)(?:i|we|you|youyou)\s+(?:(?:use|used)\s+[^.!?]{1,60}?\s+to\s+)?(?:open(?:s|ed)?|unlock(?:s|ed)?)\s+(?:(?:the|a|an|this|that)\s+)?(?:[\w-]+\s+){0,3}(?:door|gate|entrance|exit)\b(?:\s+(?:to|into|of)\s+([^,.;!?]+))?/i.exec(actionText);
    if (!match) return null;
    const clause = actionText.slice(match.index).split(/[.!?]/)[0];
    if (/\b(?:if|unless|without|would|could|might)\b/i.test(clause)) return null;
    const view = (0, __hordeExtractPorts_.worldForSession)(world, sess);
    const from = (0, __hordeExtractPorts_.getLocationRef)(view, sess.playerLocation);
    if (!from) return null;
    const targetName = (0, __hordeExtractPorts_.worldRequestedDoorTargetName)(match[1]);
    const choices = (from.exits || []).map(exit => ({ exit, to: (0, __hordeExtractPorts_.resolveWorldExitTarget)(view, exit) }))
        .filter(candidate => candidate.to && (!targetName
            || (0, __hordeExtractPorts_.normalizeLocationSearchText)(candidate.to.name) === targetName
            || (0, __hordeExtractPorts_.normalizeLocationSearchText)(candidate.to.id) === targetName));
    const distinct = [...new Map(choices.map(candidate => [
        `${candidate.to.id}::${String(candidate.exit?.requiredItem || '')}::${candidate.exit?.lockState || ''}::${candidate.exit?.allowCheckUnlock === true}`,
        candidate
    ])).values()];
    if (distinct.length !== 1) return { matched: true, committed: false,
        reason: distinct.length ? 'ambiguous_door' : 'unknown_door', targetName: match[1] || '' };
    const { exit, to } = distinct[0];
    const namedKey = (0, __hordeExtractPorts_.worldNamedDoorKey)(keyPhrase);
    const requiredKey = (0, __hordeExtractPorts_.worldExitLockConfig)(exit).requiredItem;
    if (namedKey && requiredKey && (0, __hordeExtractPorts_.questTextKey)(namedKey) !== (0, __hordeExtractPorts_.questTextKey)(requiredKey))
        return { matched: true, committed: false, reason: 'wrong_key',
            targetName: to.name, requiredItem: requiredKey, providedItem: namedKey };
    const blockedRoute = (0, __hordeExtractPorts_.worldLocationTravelBlock)(sess, to.id);
    if (blockedRoute) return { matched: true, committed: false, reason: 'sealed_route',
        targetName: to.name, detail: blockedRoute.label };
    const requirement = (0, __hordeExtractPorts_.worldExitRequirement)(sess, exit, from.id, '', view);
    if (!requirement.ok && !requirement.canUnlock) return { matched: true, committed: false,
        reason: requirement.reason, targetName: to.name, requiredItem: requirement.requiredItem,
        allowCheckUnlock: requirement.allowCheckUnlock };
    if (!isPlainObject(sess.unlockedExits)) sess.unlockedExits = {};
    const keys = typeof exit === 'object' && (0, __hordeExtractPorts_.worldPlayerHoldsExitItem)(sess, exit)
        ? (0, __hordeExtractPorts_.worldExitDoorKeys)(view, from, to, exit) : [];
    const changed = keys.some(key => sess.unlockedExits[key] !== true);
    keys.forEach(key => { sess.unlockedExits[key] = true; });
    return { matched: true, committed: true, changed, fromId: from.id,
        toId: to.id, targetName: to.name, requiredItem: requirement.requiredItem };
}

function applyPlayerKeyDoorLocking(world, sess, userInput, keyPhrase = userInput) {
    const input = (0, __hordeExtractPorts_.normalizeWorldPlayerCommandPronoun)(userInput).trim();
    if (!input || /^["'“‘]/.test(input)) return null;
    const actionText = input.replace(/[“"][^”"]*[”"]/g, '. ').replace(/\s+/g, ' ');
    const match = /(?:^|[.!?]\s+)(?:i|we|you|youyou)\s+(?:lock(?:s|ed)?|relock(?:s|ed)?)\s+(?:(?:the|a|an|this|that)\s+)?(?:[\w-]+\s+){0,3}(?:door|gate|entrance|exit)\b(?:\s+(?:to|into|of)\s+([^,.;!?]+))?/i.exec(actionText);
    if (!match) return null;
    const clause = actionText.slice(match.index).split(/[.!?]/)[0];
    if (/\b(?:if|unless|without|would|could|might)\b/i.test(clause)) return null;
    const view = (0, __hordeExtractPorts_.worldForSession)(world, sess);
    const from = (0, __hordeExtractPorts_.getLocationRef)(view, sess.playerLocation);
    if (!from) return null;
    const targetName = (0, __hordeExtractPorts_.worldRequestedDoorTargetName)(match[1]);
    const namesCurrentRoom = targetName && [from.name, from.id]
        .some(name => (0, __hordeExtractPorts_.normalizeLocationSearchText)(name) === targetName);
    const choices = (from.exits || []).map(exit => ({ exit, to: (0, __hordeExtractPorts_.resolveWorldExitTarget)(view, exit) }))
        .filter(candidate => candidate.to && typeof candidate.exit === 'object'
            && (candidate.exit.requiredItem || candidate.exit.allowCheckUnlock || candidate.exit.lockState === 'locked')
            && (!targetName || namesCurrentRoom
                || (0, __hordeExtractPorts_.normalizeLocationSearchText)(candidate.to.name) === targetName
                || (0, __hordeExtractPorts_.normalizeLocationSearchText)(candidate.to.id) === targetName));
    const distinct = [...new Map(choices.map(candidate => [
        `${candidate.to.id}::${String(candidate.exit.requiredItem || '')}::${candidate.exit.lockState || ''}`,
        candidate
    ])).values()];
    if (distinct.length !== 1) return { matched: true, committed: false, action: 'locked',
        reason: distinct.length ? 'ambiguous_door' : 'unknown_door', targetName: match[1] || '' };
    const { exit, to } = distinct[0];
    const namedKey = (0, __hordeExtractPorts_.worldNamedDoorKey)(keyPhrase);
    const requiredKey = (0, __hordeExtractPorts_.worldExitLockConfig)(exit).requiredItem;
    if (namedKey && requiredKey && (0, __hordeExtractPorts_.questTextKey)(namedKey) !== (0, __hordeExtractPorts_.questTextKey)(requiredKey))
        return { matched: true, committed: false, action: 'locked', reason: 'wrong_key',
            targetName: to.name, requiredItem: requiredKey, providedItem: namedKey };
    if (!(0, __hordeExtractPorts_.worldPlayerHoldsExitItem)(sess, exit)) return { matched: true, committed: false,
        action: 'locked', reason: 'required_item', targetName: to.name, requiredItem: exit.requiredItem };
    if (!isPlainObject(sess.unlockedExits)) sess.unlockedExits = {};
    const keys = (0, __hordeExtractPorts_.worldExitDoorKeys)(view, from, to, exit);
    const changed = keys.some(key => sess.unlockedExits[key] === true);
    keys.forEach(key => { delete sess.unlockedExits[key]; });
    return { matched: true, committed: true, changed, action: 'locked', fromId: from.id,
        toId: to.id, targetName: namesCurrentRoom ? from.name : to.name,
        requiredItem: exit.requiredItem };
}

function applyPlayerKeyDoorAction(world, sess, userInput) {
    const command = (0, __hordeExtractPorts_.normalizeWorldPlayerDoorCommand)(world, sess, userInput);
    return (0, __hordeExtractPorts_.applyPlayerKeyDoorLocking)(world, sess, command, userInput)
        || (0, __hordeExtractPorts_.applyPlayerKeyDoorOpening)(world, sess, command, userInput);
}

function worldDoorOpeningContext(result) {
    if (!result?.matched) return '';
    if (result.action === 'locked') {
        if (result.committed) return `\n[SYSTEM: The player locked the mapped door at ${result.targetName}${result.changed ? ' with the required item' : '; it was already locked'}. Its shared lock is secured from both mapped sides. The player remains at ${result.fromId}. This door action is already committed. Do not contradict it, invent a one-way lock, duplicate it as an effect, or narrate movement.]`;
        const obstacle = result.reason === 'required_item'
            ? `The player lacks ${result.requiredItem || 'the required key'}`
            : result.reason === 'wrong_key'
                ? `${result.providedItem} is not the mapped door's required key (${result.requiredItem})`
            : 'There is no unique adjacent lockable door matching that request';
        return `\n[SYSTEM: The requested door locking was not committed. ${obstacle}. Do not claim the door was locked; explain the obstacle.]`;
    }
    if (result.committed) return `\n[SYSTEM: The player opened the mapped door to ${result.targetName} from ${result.fromId}${result.changed ? ' with the required item; its lock is now unlocked' : '; its lock was already unlocked'}. The player remains at ${result.fromId}. This door action is already committed. Do not duplicate it as an effect or narrate arrival in ${result.targetName} without a separate valid move.]`;
    const obstacle = result.reason === 'sealed_route' ? `The route is blocked by ${result.detail}`
        : result.reason === 'required_item' ? `The player lacks ${result.requiredItem}`
        : result.reason === 'wrong_key' ? `${result.providedItem} is not the mapped door's required key (${result.requiredItem})`
        : result.reason === 'locked_exit' && result.allowCheckUnlock ? 'Opening this door requires a successful check'
        : 'There is no unique adjacent door matching that request';
    return `\n[SYSTEM: The requested door opening was not committed. ${obstacle}. Keep the player in the current place, do not claim the door opened, and explain the obstacle or propose the permitted next step.]`;
}

function buildWorldMicroFrameEnvelope(world, sess, userInput) {
    const view = typeof (0, __hordeExtractPorts_.worldForSession) === 'function' ? (0, __hordeExtractPorts_.worldForSession)(world, sess) : world;
    const locations = Array.isArray(view?.locations) ? view.locations : [];
    const current = locations.find(location => location.id === sess.playerLocation);
    const selectedLocations = new Map();
    const addLocation = location => {
        if (location?.id && !selectedLocations.has(location.id) && selectedLocations.size < 16) {
            selectedLocations.set(location.id, location);
        }
    };
    addLocation(current);
    (current?.exits || []).forEach(exit => addLocation((0, __hordeExtractPorts_.resolveWorldExitTarget)(view, exit)));
    // An explicitly named place is more useful to the semantic sensor than a
    // long tail of siblings in a dense hub. Add mentions before parent/child
    // expansion so the 16-location capsule cannot crowd out the user's target.
    const normalizedInput = (0, __hordeExtractPorts_.normalizeLocationSearchText)(userInput);
    locations.forEach(location => {
        const name = (0, __hordeExtractPorts_.normalizeLocationSearchText)(location.name);
        if (name && ` ${normalizedInput} `.includes(` ${name} `)) addLocation(location);
    });
    addLocation((0, __hordeExtractPorts_.resolveWorldContainmentParent)(view, current));
    locations.forEach(location => {
        if ((0, __hordeExtractPorts_.resolveWorldContainmentParent)(view, location)?.id === current?.id) addLocation(location);
    });

    const actors = new Map([['player', { id: 'player', name: 'Player' }]]);
    (0, __hordeExtractPorts_.sessionNpcs)(view, sess).filter(npc => sess.entityStates?.[npc.id]?.location === sess.playerLocation)
        .slice(0, 10).forEach(npc => actors.set(npc.id, { id: npc.id, name: npc.name }));
    (0, __hordeExtractPorts_.findReferencedWorldNpcs)(view, sess, userInput).slice(0, 6)
        .forEach(npc => actors.set(npc.id, { id: npc.id, name: npc.name }));
    const actorList = [...actors.values()];
    const locationList = [...selectedLocations.values()].map(location => ({
        id: location.id, name: location.name,
        kind: String(location.mapType || '').slice(0, 40)
    }));
    return {
        text: String(userInput || '').slice(0, 1400),
        currentLocationId: String(sess.playerLocation || ''),
        currentOutfit: String(sess.outfit || '').slice(0, 240),
        ...(globalThis.HordeWorldActionBinding?.setAside(sess).length
            ? { removedClothing: globalThis.HordeWorldActionBinding.setAside(sess).slice(-12) } : {}),
        locations: locationList, actors: actorList,
        allowedActorIds: actorList.map(actor => actor.id),
        allowedTargetIds: actorList.map(actor => actor.id),
        allowedLocationIds: locationList.map(location => location.id)
    };
}

async function requestWorldMicroFrame(world, sess, userInput) {
    if (!userInput || !window.HordeLabs) return null;
    const policy = window.HordeLabs.policyFor('worlds');
    if (policy === 'off') return null;
    const envelope = (0, __hordeExtractPorts_.buildWorldMicroFrameEnvelope)(world, sess, userInput);
    const request = window.HordeLabs.propose('world_micro_frame', envelope,
        { mode: 'worlds', priority: 135 });
    if (policy === 'shadow') {
        void request.then(result => (0, __hordeExtractPorts_.recordWorldLabsResult)(world, sess, 'labsWorldFrame', result, true)).catch(() => {});
        return null;
    }
    try {
        const result = await request;
        (0, __hordeExtractPorts_.recordWorldLabsResult)(world, sess, 'labsWorldFrame', result, false);
        return result?.accepted ? result : null;
    } catch (_) { return null; }
}

function trustedWorldMicroMove(world, sess, userInput, candidate) {
    if (!candidate || candidate.actorId !== 'player' || candidate.intent !== 'move'
        || candidate.phase !== 'completed' || Number(candidate.confidence) < 0.72
        || !candidate.destinationId || !candidate.evidence) return null;
    // A semantic sensor's positive movement proposal cannot override the
    // player's explicit "do not ... leave" when the action has no affirmative
    // movement clause. This also covers coordinated negation across commas.
    if (!(0, __hordeExtractPorts_.extractUserMovementTarget)(userInput)
        && /\b(?:i|we)\s+(?:(?:do|did|will)\s+not|don't|didn't|won't|never|refuse\s+to)\b[^.!?;]{0,140}\b(?:go|walk|head|travel|move|run|ride|climb|return|enter|exit|leave|step|cross)\b/i
            .test(String(userInput || ''))) return null;
    const view = typeof (0, __hordeExtractPorts_.worldForSession) === 'function' ? (0, __hordeExtractPorts_.worldForSession)(world, sess) : world;
    const destination = view.locations.find(location => location.id === candidate.destinationId);
    if (!destination || !(0, __hordeExtractPorts_.findWorldTravelPath)(view, sess.playerLocation, destination.id, { session: sess })) return null;
    const evidencePhrase = (0, __hordeExtractPorts_.extractUserMovementTarget)(candidate.evidence);
    const evidenceTarget = evidencePhrase
        ? (0, __hordeExtractPorts_.resolveWorldMovementTarget)(view, sess.playerLocation, evidencePhrase, true, sess) : null;
    const namedInEvidence = ` ${(0, __hordeExtractPorts_.normalizeLocationSearchText)(candidate.evidence)} `
        .includes(` ${(0, __hordeExtractPorts_.normalizeLocationSearchText)(destination.name)} `);
    return evidenceTarget?.id === destination.id || namedInEvidence ? destination : null;
}

function applyUserDirectedMovement(world, sess, userInput, microCandidate = null) {
    let targetPhrase = (0, __hordeExtractPorts_.extractUserMovementTarget)(userInput);
    const playerState = (0, __hordeExtractPorts_.normalizePlayerRulesState)(world, sess);
    if (playerState?.status !== 'active') {
        (0, __hordeExtractPorts_.showToast)(playerState.status === 'dead'
            ? 'This timeline has ended. Reroll the fatal turn or begin a new timeline.'
            : 'You are incapacitated and cannot travel until you recover.', 'info');
        return '';
    }
    const view = typeof (0, __hordeExtractPorts_.worldForSession) === 'function' ? (0, __hordeExtractPorts_.worldForSession)(world, sess) : world;
    let targetLoc = targetPhrase ? (0, __hordeExtractPorts_.resolveWorldMovementTarget)(view, sess.playerLocation, targetPhrase, true, sess) : null;
    const exactDeterministicTarget = targetLoc && [targetLoc.id, targetLoc.name]
        .some(value => (0, __hordeExtractPorts_.normalizeLocationSearchText)(value) === (0, __hordeExtractPorts_.normalizeLocationSearchText)(targetPhrase));
    const microTarget = (0, __hordeExtractPorts_.trustedWorldMicroMove)(world, sess, userInput, microCandidate);
    if (microTarget && (!targetLoc || (!exactDeterministicTarget && microTarget.id !== targetLoc.id))) {
        console.log(`Horde Labs: Micro World Sensor resolved movement to ${microTarget.name}.`);
        targetLoc = microTarget;
        targetPhrase = (0, __hordeExtractPorts_.candidateEvidenceMovementPhrase)(microCandidate) || targetPhrase || microTarget.name;
    }
    if (!targetPhrase && !targetLoc) return '';
    if (!targetLoc) {
        const knownButBlocked = (0, __hordeExtractPorts_.findFuzzyLocation)(targetPhrase, view.locations);
        if (knownButBlocked) {
            const openWithoutRequirement = (0, __hordeExtractPorts_.findWorldTravelPath)(view, sess.playerLocation,
                knownButBlocked.id, { ignoreRequirements: true });
            const blockedId = openWithoutRequirement?.slice(1).find(id => (0, __hordeExtractPorts_.worldLocationTravelBlock)(sess, id));
            if (blockedId) {
                const blockedLocation = (0, __hordeExtractPorts_.getLocationRef)(view, blockedId);
                const block = (0, __hordeExtractPorts_.worldLocationTravelBlock)(sess, blockedId);
                (0, __hordeExtractPorts_.showToast)(`${blockedLocation?.name || blockedId} is impassable: ${block?.label || 'route closed'}.`, 'info');
                return `\n[SYSTEM: The player tried to travel to ${knownButBlocked.name}, but ${blockedLocation?.name || blockedId} is impassable (${block?.label || 'route closed'}). No one moved. Explain this specific obstacle; do not narrate arrival or a completed passage.]`;
            }
            const guardedLeg = openWithoutRequirement?.slice(1).map((id, index) => {
                const from = (0, __hordeExtractPorts_.getLocationRef)(view, openWithoutRequirement[index]);
                const exit = (from?.exits || []).find(exit =>
                    (0, __hordeExtractPorts_.resolveWorldExitTarget)(view, exit)?.id === id
                    && !(0, __hordeExtractPorts_.worldExitRequirement)(sess, exit, from.id, '', view).ok);
                return exit ? { exit, fromId: from.id } : null;
            }).find(Boolean);
            const requirement = (0, __hordeExtractPorts_.worldExitRequirement)(sess, guardedLeg?.exit, guardedLeg?.fromId, '', view);
            (0, __hordeExtractPorts_.showToast)(requirement.requiredItem
                ? `${knownButBlocked.name} requires ${requirement.requiredItem}${requirement.allowCheckUnlock ? ' or a successful check' : ''}.`
                : requirement.allowCheckUnlock ? `${knownButBlocked.name} is locked. Describe how you try to open it.`
                : `${knownButBlocked.name} has no valid route from here.`, 'info');
            const obstacle = requirement.requiredItem
                ? `the route requires ${requirement.requiredItem}`
                : requirement.allowCheckUnlock ? 'the route requires a successful lock check'
                : 'there is no connected route';
            return `\n[SYSTEM: The player tried to travel to ${knownButBlocked.name}, but ${obstacle}. No one moved. Explain the specific obstacle; do not narrate arrival or a completed passage.]`;
        }
        // A line of roleplay is not a failed command. When the player is clearly
        // writing prose — dialogue, several clauses — the destination may simply
        // be somewhere the world has not registered yet. Say nothing, and let the
        // DM narrate it (and register it) instead of scolding them mid-scene.
        const looksLikeProse = /["'“”‘’]/.test(String(userInput || ''))
            || String(userInput || '').trim().split(/\s+/).length > 12;
        // Remember it either way: if the DM then narrates the scene as happening
        // there, the map has silently fallen behind the fiction and the player
        // deserves to know which place is missing rather than wonder why the
        // header never changed.
        sess.unresolvedDestination = targetPhrase.slice(0, 60);
        if (!looksLikeProse) {
            (0, __hordeExtractPorts_.showToast)(`No route from here to "${targetPhrase.slice(0, 60)}".`, 'info');
        } else {
            console.log(`Horde Engine: no registered location matches "${targetPhrase}" — leaving it to the DM.`);
        }
        return '';
    }
    // The legacy pre-commit route has no NPC resistance or carrying outcome.
    // A physical attempt must be resolved by a scene turn before anyone moves.
    if ((0, __hordeExtractPorts_.worldPhysicalTransportCandidates)(view, sess, userInput).length)
        return `\n[SYSTEM: The player attempts to move a named character physically. No movement has been committed. Resolve contact, resistance and physical feasibility before describing an outcome; do not claim arrival.]`;
    const companionIds = (0, __hordeExtractPorts_.requestedWorldTravelCompanionIds)(view, sess, userInput);
    if (((0, __hordeExtractPorts_.worldDraggedCompanionIntent)(userInput) || (0, __hordeExtractPorts_.worldPlayerWithCompanionIntent)(userInput)) && !companionIds.length) {
        (0, __hordeExtractPorts_.showToast)('The named companion is not here or cannot be identified for this move.', 'info');
        return `\n[SYSTEM: The player tried to travel with a named companion to ${targetLoc.name}, but that person is not present or cannot be identified. No one moved. Explain the obstacle; do not narrate arrival.]`;
    }
    const result = (0, __hordeExtractPorts_.movePlayerAlongWorldPath)(world, sess, targetLoc, {
        companionIds, relockLastDoor: (0, __hordeExtractPorts_.userRequestsWorldDoorRelock)(userInput), playerInput: userInput
    });
    if (!result.ok) {
        (0, __hordeExtractPorts_.showToast)(result.reason === 'impassable_destination'
            ? `${result.blockedLocationName || targetLoc.name} is impassable: ${result.blockedLabel || 'route closed'}.`
            : result.reason === 'companion_unavailable'
            ? `Your companion is not here or cannot travel with you right now.`
            : `${targetLoc.name} is not reachable from here.`, 'info');
        const obstacle = result.reason === 'impassable_destination'
            ? `${result.blockedLocationName || targetLoc.name} is impassable (${result.blockedLabel || 'route closed'})`
            : result.reason === 'companion_unavailable' ? 'the named companion cannot travel right now'
            : result.reason === 'required_item' ? `the route requires ${result.requiredItem}`
            : result.reason === 'pending_check' ? 'a pending check must be resolved first'
            : 'no valid route is currently available';
        return `\n[SYSTEM: The player tried to travel to ${targetLoc.name}, but ${obstacle}. No one moved. Explain this specific obstacle; do not narrate arrival or a completed passage.]`;
    }
    if (!result.moved) return '';
    console.log(`Horde Engine: User-Initiated Move — ${targetLoc.name}`);
    (0, __hordeExtractPorts_.showToast)(`Heading to ${targetLoc.name}...`, 'info');
    (0, __hordeExtractPorts_.rollForScenePopulation)(sess.playerLocation, false);
    const routeDescription = (result.travelLegs || []).map((0, __hordeExtractPorts_.describeWorldTravelLeg)).filter(Boolean).join('; ');
    const companionNames = (result.explicitCompanionsMoved || []).map(id =>
        (0, __hordeExtractPorts_.sessionNpcs)(view, sess).find(npc => npc.id === id)?.name || id);
    const doorContext = result.doorChanges.length
        ? ` Door state committed: ${result.doorChanges.map(change => `${change.action} ${change.from_location_id}::${change.to_location_id}`).join(', ')}.` : '';
    const relockContext = result.relockRequested && !result.relocked
        ? ' The requested re-lock could not be completed; do not claim the door was locked.' : '';
    return `\n[SYSTEM: The player has just arrived at ${targetLoc.name}${routeDescription ? ` after travelling via ${routeDescription}` : ''}. ${companionNames.length ? `${companionNames.join(', ')} accompanied the player and is already present; do not emit another movement event for this companion.` : ''} ${result.travelMinutes ? `${result.travelMinutes} minutes elapsed.` : ''}${doorContext}${relockContext} A key-opened door stays unlocked unless an explicit re-lock was committed. These route and door steps are already applied; do not duplicate their state changes. Respect transport, fare and elapsed time. If this is familiar, uneventful travel, use one or two concise sentences; do not repeat unchanged scenery or old quest exposition. If people, danger, a deadline or a new consequence matter now, show that change clearly before scenic detail.]`;
}

function classifyWorldArrivalPacing(world, sess, location, snapshot, presentNpcs, absoluteMinute, hadEngineEvents = false) {
    if (snapshot?.receiptCheckpoint?.tail?.audit?.source !== 'engine_travel' || !location) return 'ordinary';
    const previouslyDescribed = (sess.history || []).some(message =>
        message.role === 'dm' && message.location === location.id);
    const clock = Math.max(0, Number(absoluteMinute) || 0);
    const nextTurn = Math.max(1, Number(sess.turnCount) || 1) + 1;
    const imminentEvent = (sess.scheduledEvents || []).some(event =>
        event.status === 'scheduled' && (event.dueMinute != null && Number(event.dueMinute) <= clock
            || event.dueTurn != null && Number(event.dueTurn) <= nextTurn));
    const activeStakes = (sess.consequences || []).some(item =>
        item.state !== 'resolved' && (item.locationId === location.id
            || (Number(item.severity) >= 60
                && Math.max(Number(item.createdTurn) || 0, Number(item.updatedTurn) || 0) >= nextTurn - 2)));
    const firstMeeting = !previouslyDescribed && (presentNpcs || []).length > 0;
    const localThread = (sess.threads || []).some(thread => thread.status === 'open'
        && (thread.locationId || thread.location_id) === location.id);
    const changedScene = firstMeeting
        || hadEngineEvents || (sess.engineEvents || []).length > 0
        || localThread
        || (sess.locationStates?.[location.id]?.conditions || []).length > 0
        || !!sess.pendingCheck || (sess.pendingChecks || []).length > 0
        || imminentEvent || activeStakes;
    return changedScene ? 'eventful' : previouslyDescribed ? 'familiar' : 'first';
}

function candidateEvidenceMovementPhrase(candidate) {
    return (0, __hordeExtractPorts_.extractUserMovementTarget)(candidate?.evidence || '');
}

function worldOutputLanguage(world) {
    const configured = String(world?.outputLanguage || 'auto').toLowerCase();
    const browser = String(globalThis.navigator?.languages?.[0]
        || globalThis.navigator?.language || 'en').toLowerCase().split('-')[0];
    const selected = configured === 'auto' ? browser : configured.split('-')[0];
    return ['en', 'de', 'fr', 'es'].includes(selected) ? selected : 'en';
}

function worldMovementFallback(status, targetName, world) {
    const name = String(targetName || '').trim();
    const templates = {
        en: { succeeded: `You reach ${name}.`, blocked: `The way to ${name} is not accessible right now.`,
            blocked_action: 'The action is not possible under the current conditions.',
            unresolved_action: 'The result of this action is not confirmed.',
            already_satisfied: `You are already here: ${name}.`,
            needs_clarification: 'Please clarify which destination you mean.',
            unresolved: 'Your movement could not be confirmed.',
            unverified_turn: 'The DM reply could not be verified against the world state, so its story text was discarded. No unverified events from that reply became canon. Check the current World state, then Reroll this response to try again.',
            conflicting_narrative: 'The DM’s final scene conflicted with the saved world state, so its story text was discarded. The verified state changes remain; check the current World state, then Reroll this response if needed.',
            no_readable_scene: 'The world state was committed, but the DM sent no readable scene. Review the World state and continue or Reroll.',
            provider_timeout: ' The provider timed out while verifying the reply.' },
        de: { succeeded: `Du erreichst ${name}.`, blocked: `„${name}“ ist von hier aus derzeit nicht erreichbar.`,
            blocked_action: 'Die Handlung ist unter den aktuellen Bedingungen nicht möglich.',
            unresolved_action: 'Das Ergebnis dieser Handlung ist nicht bestätigt.',
            already_satisfied: `Du bist bereits hier: ${name}.`,
            needs_clarification: 'Bitte kläre, welchen Zielort du meinst.',
            unresolved: 'Deine Bewegung konnte nicht bestätigt werden.',
            unverified_turn: 'Die Antwort des Spielleiters konnte nicht mit dem Weltzustand abgeglichen werden. Ihr Erzähltext wurde verworfen; ungeprüfte Ereignisse wurden nicht kanonisch. Prüfe den aktuellen Weltzustand und würfle die Antwort bei Bedarf neu.',
            conflicting_narrative: 'Die letzte Szene widersprach dem gespeicherten Weltzustand und wurde verworfen. Bestätigte Änderungen bleiben erhalten; prüfe den Weltzustand und würfle die Antwort bei Bedarf neu.',
            no_readable_scene: 'Der Weltzustand wurde gespeichert, aber der Spielleiter lieferte keine lesbare Szene. Prüfe den Weltzustand und fahre fort oder würfle die Antwort neu.',
            provider_timeout: ' Beim Prüfen der Antwort ist der Modellanbieter abgelaufen.' },
        fr: { succeeded: `Vous arrivez à ${name}.`, blocked: `Le chemin vers ${name} est inaccessible pour le moment.`,
            blocked_action: 'Cette action est impossible dans les conditions actuelles.',
            unresolved_action: 'Le résultat de cette action n’a pas été confirmé.',
            already_satisfied: `Vous êtes déjà ici : ${name}.`,
            needs_clarification: 'Précisez le lieu que vous souhaitez atteindre.',
            unresolved: 'Votre déplacement n’a pas pu être confirmé.',
            unverified_turn: 'La réponse du maître du jeu n’a pas pu être vérifiée avec l’état du monde. Son récit a été écarté et aucun événement non vérifié n’est devenu canonique. Vérifiez l’état du monde, puis relancez cette réponse si nécessaire.',
            conflicting_narrative: 'La scène finale contredisait l’état du monde enregistré et a été écartée. Les changements confirmés restent en place ; vérifiez l’état du monde et relancez cette réponse si nécessaire.',
            no_readable_scene: 'L’état du monde a été enregistré, mais le maître du jeu n’a fourni aucune scène lisible. Vérifiez l’état du monde, puis continuez ou relancez la réponse.',
            provider_timeout: ' Le fournisseur du modèle a expiré pendant la vérification de la réponse.' },
        es: { succeeded: `Llegas a ${name}.`, blocked: `El camino hacia ${name} no está disponible ahora.`,
            blocked_action: 'Esta acción no es posible en las condiciones actuales.',
            unresolved_action: 'No se ha confirmado el resultado de esta acción.',
            already_satisfied: `Ya estás aquí: ${name}.`,
            needs_clarification: 'Aclara a qué lugar quieres ir.',
            unresolved: 'No se pudo confirmar tu movimiento.',
            unverified_turn: 'No se pudo verificar la respuesta del director de juego con el estado del mundo. Se descartó el relato y ningún evento sin verificar pasó a ser canónico. Revisa el estado del mundo y vuelve a generar la respuesta si hace falta.',
            conflicting_narrative: 'La escena final contradecía el estado del mundo guardado y se descartó. Los cambios confirmados permanecen; revisa el estado del mundo y vuelve a generar la respuesta si hace falta.',
            no_readable_scene: 'Se guardó el estado del mundo, pero el director de juego no proporcionó una escena legible. Revisa el estado del mundo y continúa o vuelve a generar la respuesta.',
            provider_timeout: ' El proveedor del modelo agotó el tiempo durante la verificación de la respuesta.' }
    };
    return templates[(0, __hordeExtractPorts_.worldOutputLanguage)(world)][status] || templates.en.unresolved;
}

function worldSpeechFallback(quote, world) {
    const spoken = String(quote || '').trim();
    return ({ en: `You say, “${spoken}”`, de: `Du sagst: „${spoken}“`,
        fr: `Vous dites : « ${spoken} »`, es: `Dices: «${spoken}»` })[(0, __hordeExtractPorts_.worldOutputLanguage)(world)];
}

function worldOutputLanguageInstruction(world) {
    const names = { en: 'English', de: 'German', fr: 'French', es: 'Spanish' };
    return `Write player-facing narration and NPC dialogue in ${names[(0, __hordeExtractPorts_.worldOutputLanguage)(world)]}. This World output language takes precedence over the language of character definitions, goals, lore, and the latest player input. Preserve proper names and expressly authored language traits.`;
}

function resolveWorldStructuredExitIntentP0(world, sess, action) {
    const view = (0, __hordeExtractPorts_.worldForSession)(world, sess);
    const from = (0, __hordeExtractPorts_.getLocationRef)(view, sess.playerLocation);
    if (!from || action.fromId !== from.id
        || !Number.isInteger(action.exitIndex) || action.exitIndex < 0)
        return { path: 'needs_clarification', reason: 'stale_or_invalid_exit' };
    const exit = from.exits?.[action.exitIndex];
    const target = exit && (0, __hordeExtractPorts_.resolveWorldExitTarget)(view, exit);
    if (!target || target.id !== action.toId)
        return { path: 'needs_clarification', reason: 'stale_or_invalid_exit' };
    const intent = { kind: 'move', targetId: target.id,
        provenance: 'structured_world_exit', sourceSpan: null,
        exitIndex: action.exitIndex };
    if (target.id === from.id) return { path: 'deterministic', status: 'already_satisfied',
        intent, targetName: target.name, reason: 'player_already_at_destination' };
    const route = (0, __hordeExtractPorts_.worldLocationTravelBlock)(sess, target.id);
    const requirement = (0, __hordeExtractPorts_.worldExitRequirement)(sess, exit, from.id, '', view);
    if (route || !requirement.ok) return { path: 'deterministic', status: 'blocked',
        intent, targetName: target.name,
        reason: route ? 'sealed_route' : requirement.reason || 'locked_exit' };
    const leg = (0, __hordeExtractPorts_.getWorldTravelLeg)(view, from.id, target.id, sess, '',
        { exitIndex: action.exitIndex });
    if (!leg || leg.cost)
        return { path: 'needs_model', reason: 'noncanonical_or_priced_exit', intent };
    return { path: 'needs_model', status: 'executable', intent,
        targetName: target.name, reason: 'structured_exit_allowed_by_existing_rules' };
}

function worldActionOutcome(status, details = {}) {
    const normalized = status === 'pending' ? 'pending_check'
        : status === 'failed' ? 'blocked' : status;
    return { status: (0, __hordeExtractPorts_.WORLD_ACTION_OUTCOME_STATUSES).has(normalized) ? normalized : 'unresolved',
        ...details };
}
return { normalizeWorldPlayerCommandPronoun, extractUserMovementTarget, worldDraggedCompanionIntent, worldPhysicalTransportCandidates, worldPlayerWithCompanionIntent, requestedWorldTravelCompanionIds, userRequestsWorldDoorRelock, worldRequestedDoorTargetName, worldNamedDoorKey, normalizeWorldPlayerDoorCommand, applyPlayerKeyDoorOpening, applyPlayerKeyDoorLocking, applyPlayerKeyDoorAction, worldDoorOpeningContext, buildWorldMicroFrameEnvelope, requestWorldMicroFrame, trustedWorldMicroMove, applyUserDirectedMovement, classifyWorldArrivalPacing, candidateEvidenceMovementPhrase, worldOutputLanguage, worldMovementFallback, worldSpeechFallback, worldOutputLanguageInstruction, resolveWorldStructuredExitIntentP0, worldActionOutcome };
}
__hordeExtractRoot_.HordeWorldDirectIntent = { create };
})(globalThis);
