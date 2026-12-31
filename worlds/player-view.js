/* Read-only projection shared by World play surfaces and narration. */
(function (root) {
'use strict';

const list = value => Array.isArray(value) ? value : [];
const text = value => typeof value === 'string' ? value.trim() : '';
const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isForTimeline = (entry, session) => !entry.sessionOrigin || entry.sessionOrigin === session.id;
const isConcealed = entry => entry?.visible === false || entry?.hidden === true || entry?.secret === true;
const readableEvidence = event => text(event.statement || event.quote || event.observation || event.evidence);
const spokenText = /("[^"\n]+"|“[^”\n]+”|«[^»\n]+»|„[^“\n]+“)/u;
const narrationGuidance = 'Write close second person, anchored to this player\'s senses in the present scene. Use a supplied distinguishing detail or label for a stranger. Give their name only after a witnessed introduction, an audible address, or a visible name tag or signature. Dialogue and what the player can see, hear, touch, or reasonably infer carry the scene. Leave the player\'s thoughts, words, and choices to them. Keep private motives, offstage events, unseen possessions and future outcomes out of the prose. Choose a telling detail or reaction over a room inventory or a roll call. Stranger numbers are interface references. In prose use a visible action or detail instead. When asked for a name, let the speaker introduce themselves in their own voice or decline in character.';

function introducedName(npc, speech) {
    const name = text(npc.name);
    const firstName = name.split(/\s+/)[0];
    if (!firstName) return '';
    // Only explicit self-introductions establish an identity. Ordinary prose,
    // a question from the player, and third-person mentions remain unknown.
    const prefix = String.raw`(?:i\s*['’]m|i am|my name is|call me|ich hei(?:ß|ss)e|mein name ist|je m['’]appelle|me llamo)`;
    const first = new RegExp(String.raw`(?:^|[^\p{L}\p{N}])${prefix}\s+${escapePattern(firstName)}(?![\p{L}\p{N}])`, 'iu');
    if (!first.test(speech)) return '';
    const full = new RegExp(String.raw`(?:^|[^\p{L}\p{N}])${prefix}\s+${escapePattern(name)}(?![\p{L}\p{N}])`, 'iu');
    return full.test(speech) ? name : firstName;
}

// Only player-facing details may identify strangers. Never mine the private
// biography, goal, faction, occupation or internal ID for a physical trait.
function publicLabel(npc) {
    const authored = text(npc.playerLabel);
    if (authored && !/^(?:an? |the )?(?:unfamiliar person|stranger|unknown|someone)$/i.test(authored)) return authored;
    const detail = text(npc.playerDescription).split(/[.!?;\n]/)[0].trim();
    const first = text(npc.name).split(/\s/)[0];
    if (!detail || first && detail.toLowerCase().includes(first.toLowerCase())) return 'Stranger';
    const look = /^(?:a |an |the )?((?:[\p{L}-]+ ){0,2}(?:person|woman|man|girl|boy|teen|child|guard|clerk|driver|worker|stranger|camper|student|traveler|traveller|attendant|bartender|sailor)(?: (?:with|in|wearing|carrying) [\p{L} -]{1,30})?)$/iu.exec(detail);
    if (look) return 'The ' + look[1].replace(/^./, c => c.toLowerCase());
    const clothing = /^(?:an? |the )?((?:[\p{L}-]+ ){0,3}(?:cap|coat|hat|jacket|scarf|hoodie|shirt|uniform|apron|cloak|mask|helmet|vest|dress|sweater))$/iu.exec(detail);
    return clothing ? 'The one in the ' + clothing[1].toLowerCase() : 'Stranger';
}
function displayName(view, npc) {
    return view.names.get(npc.id) || view.people?.find(p=>p.id===npc.id)?.name || publicLabel(npc);
}

function project(world, session, options = {}) {
    const entry = session || {};
    const places = list(world?.locations).filter(place => isForTimeline(place, entry));
    const placeById = new Map(places.map(place => [place.id, place]));
    const byPlaceName = new Map(places.map(place => [text(place.name).toLowerCase(), place]));
    const npcs = list(world?.entities).filter(npc => npc.type === 'npc' && isForTimeline(npc, entry)
        && npc.id !== entry.playerEntityId && !list(npc.playerOriginIds).includes(entry.originId));
    const byId = new Map(npcs.map(npc => [npc.id, npc]));
    const shown = new Map(), names = new Map(), entries = new Map(), visited = new Set();
    const remembered = options.beforeMessage ? {} : entry.playerKnowledge || {};
    const rememberedNames = remembered.names || {};
    const readPlace = ref => placeById.get(ref) || byPlaceName.get(text(ref).toLowerCase());
    const visit = ref => { const place = readPlace(ref); if (place) visited.add(place.id); };
    const mark = (id, location, messageId, turn = 0) => {
        if (!byId.has(id)) return;
        const previous = shown.get(id);
        if (previous?.turn > turn || previous?.turn === turn && previous.messageId && !messageId) return;
        shown.set(id, { locationId: readPlace(location)?.id || previous?.locationId || '', messageId, turn });
    };
    const remember = (npc, value) => {
        const canonical = text(npc.name);
        if (!value || names.get(npc.id) === canonical) return;
        names.set(npc.id, value);
    };
    const deriveSubject = record => record.speaker || record.actor_id || record.npc_id;

    list(remembered.visited).forEach(visit);
    const origin = list(world?.startingLives).find(life => life.id === entry.originId);
    const profile = entry.playerEntityId && list(world?.entities).find(entity => entity.id === entry.playerEntityId);
    const knownAtStart = new Set([
        ...list(entry.lifeSeed?.people).map(person => person.npcId || person.id),
        ...list(origin?.startingRelationships).map(relationship => relationship.npcId),
        ...list(profile?.startingRelationships).map(relationship => relationship.npcId)
    ].filter(Boolean));
    for (const npc of npcs) {
        const playerName = text(rememberedNames[npc.id]);
        const startup = npc.knownToPlayer === true || knownAtStart.has(npc.id);
        if (startup) remember(npc, text(npc.name));
        else if (playerName === text(npc.name) || playerName === text(npc.name).split(/\s+/)[0]) remember(npc, playerName);
        const sighting = remembered.sightings?.[npc.id];
        if (sighting) mark(npc.id, sighting.locationId, sighting.messageId, sighting.turn);
        const evidence = list(remembered.evidence?.[npc.id]);
        if (evidence.length) entries.set(npc.id, evidence.slice(-8));
    }

    for (const message of list(entry.history)) {
        if (options.beforeMessage === message && !options.includeMessage) break;
        const valid = message && ['user', 'dm', 'system'].includes(message.role)
            && message.stateSource !== 'frozen_no_receipt';
        if (valid) {
            visit(message.location);
            if (message.role === 'dm' || (message.role === 'system' && message.roomAction === 'ask')) {
                const records = list(message.speechAttributions);
                const visibleWitnesses = [];
                for (const witness of list(message.witnesses)) {
                    const npc = byId.get(witness);
                    if (npc && !isConcealed(npc) && !isConcealed(entry.entityStates?.[witness])) {
                        mark(witness, message.location, message.id, message.sceneMemory?.turn ?? 0);
                        visibleWitnesses.push(npc);
                    }
                }
                for (const record of records) {
                    const id = deriveSubject(record);
                    const npc = byId.get(id);
                    if (npc && (record.listeners === undefined || list(record.listeners).includes('player'))) {
                        mark(id, message.location, message.id, message.sceneMemory?.turn ?? 0);
                        remember(npc, introducedName(npc, readableEvidence(record)));
                    }
                }
                // Older providers can return prose without speaker rows. Only
                // a quoted self-introduction from one identifiable witness counts.
                if (!records.length && visibleWitnesses.length && /\b(?:name|i am|call me|hei|llamo|appelle)|i['’]m/iu.test(message.text || '')) {
                    const quotes = String(message.text || '').split(spokenText);
                    for (let i = 1; i < quotes.length; i += 2) {
                        const candidates = visibleWitnesses.map(npc => [npc, introducedName(npc, quotes[i])]).filter(([, name]) => name);
                        if (candidates.length === 1) remember(...candidates[0]);
                    }
                }
            }
        }
        if (options.beforeMessage === message) break;
    }

    // Scene history is intentionally bounded in some established campaigns.
    // Ledger events and persisted introduction evidence survive normal reloads.
    if (!options.beforeMessage) for (const event of list(entry.turnEvents)) {
        if (event?.committed !== true || event.status !== 'completed') continue;
        const id = deriveSubject(event);
        if (event.type === 'movement' && id === 'player') {
            visit(event.from_location_id);
            visit(event.to_location_id);
        }
        if (!list(event.witnessed_by).includes('player')) continue;
        const npc = byId.get(id);
        if (npc && ['dialogue', 'observation', 'knowledge', 'discovery'].includes(event.type)) {
            const evidence = readableEvidence(event);
            if (event.known_name === npc.name) remember(npc, text(npc.name));
            else if (event.type === 'dialogue') remember(npc, introducedName(npc, evidence));
            if (evidence) {
                const records = entries.get(id) || [];
                if (!records.includes(evidence)) entries.set(id, [...records, evidence].slice(-8));
            }
            mark(id, event.location_id, null, Number(event.turn) || 0);
        }
    }
    const sceneLocation = options.beforeMessage ? options.beforeMessage.location || '' : entry.playerLocation;
    visit(sceneLocation);
    const people = npcs.flatMap(npc => {
        const state = entry.entityStates?.[npc.id] || {};
        const present = state.location === sceneLocation && !!sceneLocation
            && !['dead', 'gone', 'departed'].includes(state.status) && !isConcealed(npc) && !isConcealed(state);
        const seen = shown.get(npc.id);
        const knownName = names.get(npc.id) || '';
        if (!present && !seen && !knownName) return [];
        const label = publicLabel(npc);
        const place = present ? readPlace(sceneLocation) : readPlace(seen?.locationId);
        return [{ id: npc.id, name: knownName || label, knownName, description: text(npc.playerDescription),
            present, locationId: place?.id || '', locationName: place?.name || '', lastSeenMessageId: seen?.messageId,
            reachable: present && state.reachable !== false && npc.reachable !== false,
            activity: present && state.activityPrivate !== true && state.activityVisible !== false
                ? text(state.currentActivity ?? state.activity) : '',
            evidence: (entries.get(npc.id) || []).slice(-8) }];
    });
    // Number only people actually encountered, in first-sighting order.
    const groups = new Map();
    for (const p of people) {
        const label = publicLabel(byId.get(p.id));
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(p);
    }
    for (const [label, group] of groups) {
        if (group.length < 2 && label !== 'Stranger') continue;
        group.sort((a,b)=>(shown.get(a.id)?.turn ?? Infinity)-(shown.get(b.id)?.turn ?? Infinity));
        group.forEach((p,i)=>{ if (!p.knownName) p.name=label+' '+(i+1); });
    }
    const here = readPlace(sceneLocation);
    const chain = here?.parentLocationId || here?.regionId || here?.mapFloor != null
        ? root.HordeWorldLore?.locationChain?.(world, here.id, entry, true) || [] : [];
    const address = chain.slice(1).reverse().map(row=>row.name).filter(Boolean);
    const trip = entry.vehicleTrip && entry.playerLocation===here?.id && root.HordeWorldTransport?.status(world,entry);
    if(trip)address.push(trip.heading);
    const floor = chain[0]?.floor;
    if (floor) address.push(/^[-+]?\d+$/.test(floor) ? 'Level '+floor : floor);
    else if (here?.explicitAccessOnly && here.parentLocationId && here.mapType === 'room') address.push('Ground');
    return { locationId: here?.id || sceneLocation || '', locationName: text(here?.name), address,
        description: trip ? trip.direction : text(here?.playerDescription || here?.description), visited, names, sightings: shown, people };
}

function remember(world, session, message) {
    if (!session || !world || message?.stateSource === 'frozen_no_receipt') return;
    const view = project(world, session);
    const sightings = new Map(view.sightings);
    const turn = Number(session.turnCount) || 0;
    for (const person of view.people) {
        if (!person.present) continue;
        const previous = sightings.get(person.id);
        if (previous?.locationId !== view.locationId || !previous?.messageId) {
            sightings.set(person.id, { locationId: view.locationId, messageId: message?.id, turn });
        }
    }
    session.playerKnowledge = {
        names: Object.fromEntries(view.names), visited: [...view.visited], sightings: Object.fromEntries(sightings),
        evidence: Object.fromEntries(view.people.filter(person => person.evidence.length).map(person => [person.id, person.evidence]))
    };
}

function scene(world, session, options) {
    const view = project(world, session, options);
    return { ...view, people: view.people.filter(person => person.present) };
}

function person(world, session, id) {
    return project(world, session).people.find(person => person.id === id) || null;
}

function allowedExits(world, session, location, resolveExit, visited = project(world, session).visited) {
    return list(location?.exits).flatMap((exit, index) => {
        const target = resolveExit(world, exit);
        if (!target || !isForTimeline(target, session || {})) return [];
        const concealed = isConcealed(exit) || isConcealed(target);
        return !concealed || visited.has(target.id) || (!isConcealed(exit) && target.discoveryFrom===location.id && session?.discoveredPassages?.includes(target.id)) ? [{ exit, target, index }] : [];
    });
}

function map(world, session, resolveExit) {
    const view = project(world, session);
    const visited = view.visited;
    const known = new Set(visited);
    const locations = list(world?.locations);
    const exitsById = new Map();
    for (const location of locations) {
        if (!visited.has(location.id)) continue;
        const options = allowedExits(world, session, location, resolveExit, visited);
        exitsById.set(location.id, options);
        for (const { target } of options) known.add(target.id);
    }
    // A public container can label the floor plan even when the player
    // started upstairs. Its own exits and contents still require a visit.
    if (root.HordeWorldLore?.locationChain) root.HordeWorldLore.withIndex(world, () => {
        for (const id of visited) {
            for (const row of root.HordeWorldLore.locationChain(world,id,session,true).slice(1))
                if (row.kind === 'location') known.add(row.id);
        }
    });
    const hiddenLabels = new Set(locations.filter(place => !known.has(place.id))
        .flatMap(place => [place.id, text(place.name).toLowerCase()]));
    return { ...world, locations: locations.filter(place => known.has(place.id)).map(place => {
        const explored = visited.has(place.id);
        return { ...place, description: explored ? text(place.playerDescription || place.description) : 'You have not visited this place.',
            region: hiddenLabels.has(text(place.region).toLowerCase()) ? '' : place.region,
            exits: (exitsById.get(place.id) || []).map(option => option.exit),
            parentLocationId: known.has(place.parentLocationId) ? place.parentLocationId : '' };
    }) };
}

// The known name at this point in a scene is used by dialogue cards as well as
// prose. Redaction is a display safeguard for models and older transcripts.
function redact(world, view, prose, aliases = null) {
    if (typeof prose !== 'string' || !prose) return prose;
    const present = new Map(view.people.map(person => [person.id, person]));
    const npcs = list(world?.entities).filter(npc => npc.type === 'npc' && text(npc.name));
    const claimed = new Map();
    for (const npc of npcs) {
        const words = npc.name.trim().split(/\s+/u);
        // A title by itself is not an identity. A title followed by a
        // given name is a common way for a narrator to leak that name.
        const titled = words.length > 1 && /^(?:sister|brother|father|mother|captain|sir|ser|lady|lord|queen|king|officer|professor|doctor|dr\.?|ms\.?|mrs?\.?|miss|dame|admiral|chief|mayor)$/iu.test(words[0]);
        for (const label of [npc.name, words[titled ? 1 : 0], ...list(npc.aliases)]) {
            if (!text(label) || label.length < 3) continue;
            let owners = claimed.get(label.toLocaleLowerCase());
            if (!owners) claimed.set(label.toLocaleLowerCase(), owners = new Map());
            owners.set(npc.id, { npc, label });
        }
    }
    const replacements = [...claimed.values()].filter(owners => owners.size === 1)
        .map(owners => [...owners.values()][0]).filter(({ npc, label }) => {
            if (aliases && !aliases.has(npc.id)) return false;
            const known = view.names.get(npc.id);
            return known !== npc.name && (!known || label.toLocaleLowerCase() !== known.toLocaleLowerCase());
        });
    if (!replacements.length) return prose;
    replacements.sort((a, b) => b.label.length - a.label.length);
    const byLabel = new Map(replacements.map(({ npc, label }) => [label.toLocaleLowerCase(), npc]));
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${replacements.map(({ label }) => escapePattern(label)).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
    return prose.replace(pattern, (match, index) => {
        const npc = byLabel.get(match.toLocaleLowerCase());
        // One-word names should match their authored case to avoid rewriting
        // lower-case nouns and verbs (for example May and Chase).
        if (!match.includes(' ') && !/^\p{Lu}/u.test(match)) return match;
        const replacement = view.names.get(npc.id) || present.get(npc.id)?.name || text(npc.playerLabel) || 'someone';
        return index === 0 || /(?:[.!?]|\n)\s*$/.test(prose.slice(0, index))
            ? replacement.charAt(0).toUpperCase() + replacement.slice(1) : replacement;
    });
}

// Remove authorial name glosses before substituting a public label.
// Otherwise "the clerk (Mara)" becomes "the clerk (a clerk)". Keep
// dialogue, genuine introductions and statements of uncertainty intact.
function removeGloss(world, view, prose) {
    if (!/[—(,]/u.test(prose)) return prose;
    const unknown = new Set();
    for (const npc of list(world?.entities)) {
        if (npc.type !== 'npc' || !text(npc.name) || view.names.has(npc.id)) continue;
        unknown.add(npc.name.trim());
        unknown.add(npc.name.split(/\s+/)[0]);
    }
    return prose.replace(/\s*([—(,])\s*(\p{Lu}[\p{L}.’'-]*(?: \p{Lu}[\p{L}.’'-]*){0,4})(?:,\s*(?:though|but|although|even if) you (?:don['’]t|do not|wouldn['’]t|can['’]t) know (?:that|it|(?:her|his|their) name)(?: yet)?)?\s*([—),])/gu,
        (whole, open, name, close) => unknown.has(name)
            && (open === '(' && close === ')' || open === '—' && close === '—'
                || open === ',' && close === ',' && /you /u.test(whole)) ? '' : whole);
}

function redactNarration(world, view, prose, actorIds) {
    // Spoken names can be introductions or hearsay. A name in dialogue alone
    // never updates the journal unless that speaker actually introduced themself.
    return String(prose || '').split(spokenText)
        .map((part, index) => index % 2 ? part : redact(world, view, removeGloss(world, view, part), actorIds)).join('');
}

function audibleNarration(prose, attributions) {
    const isAudible = record => !Array.isArray(record?.listeners) || record.speaker === 'player'
        || record.listeners.includes('player');
    const spoken = new Set(list(attributions).filter(isAudible).map(readableEvidence));
    const privateSpeech = new Set(list(attributions).filter(record => !isAudible(record))
        .map(readableEvidence).filter(statement => statement && !spoken.has(statement)));
    if (!privateSpeech.size) return prose;
    return String(prose || '').split(/\n{2,}/u).flatMap(paragraph => {
        if (privateSpeech.has(paragraph.trim())) return [];
        return paragraph.split(spokenText).map((part, index) => index % 2
            && privateSpeech.has(part.slice(1, -1).trim()) ? '“…”' : part).join('');
    }).join('\n\n');
}

// Keep sensory evidence separate from the resolver's omniscient object index.
// A closed container can be seen. Its contents cannot.
function narrationContext(world, session, resolveExit, history, excludedMessageId) {
    const view = scene(world, session);
    const location = list(world.locations).find(place => place.id === session.playerLocation);
    const controls = root.HordeWorldSceneControls;
    const room = controls?.roomContents?.(world, session);
    const describe = item => redactNarration(world, view, text(item.playerDescription || item.description).slice(0, 480));
    const currentInteractables = list(room?.fixtures).slice(0, 40).map(item => {
        const state = session.entityStates?.[item.id]?.interactableState || item.interactable?.initialState || '';
        const outcome = list(item.interactable?.transitions).find(step => step.to === state && step.explicitChoice);
        const contents = controls.visibleContents(item, room, session);
        return { id: item.id, name: item.name, state, description: describe(item),
            ...(contents ? { visibleContents: contents.slice(0, 48) } : {}),
            ...(outcome?.resultText ? { printedResult: redactNarration(world, view, text(outcome.resultText).slice(0, 480)) } : {}) };
    });
    const doors = controls?.physicalDoors?.(world, session, location, resolveExit, view.visited) || [];
    // Only carry prose from this uninterrupted visit. A previous visit
    // can describe people who have left and objects that were moved.
    const previous = [];
    for (let i = list(history).length - 1; i >= 0 && previous.length < 2; i--) {
        const message = history[i];
        if (!message || message.id === excludedMessageId || message.stateSource === 'frozen_no_receipt') continue;
        if (message.location && message.location !== view.locationId) break;
        if (message.location !== view.locationId || !(message.role === 'dm' || message.roomAction) || !text(message.text)) continue;
        previous.unshift(redactNarration(world, view,
            audibleNarration(text(message.text), message.speechAttributions)).slice(0, 640));
    }
    return { room, describe, currentInteractables, doors, previous };
}

// A failed door attempt does not grant a view of the destination.
// Describe the room actually reached and the engine's local lock result.
function blockedDoor(intent, outcomes, facts, arrival) {
    const steps = intent.steps.filter(step => step.kind !== 'context');
    if (steps.length !== outcomes.length || !steps.length) return '';
    const last = steps.at(-1);
    const outcome = outcomes.at(-1);
    if (last.kind !== 'interaction' || !['open', 'unlock'].includes(last.operation)
        || outcome.outcome !== 'blocked' || !['required_item', 'door_locked'].includes(outcome.reason)
        || steps.slice(0, -1).some((step, index) => step.kind !== 'travel'
            || outcomes[index].outcome !== 'succeeded')) return '';
    const matched = list(facts.doors).find(door => door.id === last.target_id);
    if (!matched || !['locked', 'sealed'].includes(matched.current)) return '';
    const lead = steps.length > 1 ? 'You reach ' + arrival.locationName + '. ' + arrival.scene : '';
    const key = matched.requiredItem && !/^\w+_/u.test(matched.requiredItem)
        ? ' You need the ' + matched.requiredItem + '.' : '';
    return [lead, 'The handle stops halfway down. The ' + matched.name + ' is locked.' + key]
        .filter(Boolean).join('\n\n');
}

// Draft passages describe an attempt. A confirmed move needs an arrival,
// even if the optional description failed or invented a door transition.
// Never collapse a multi-stop route, a blocked step, or a separate action.
function confirmedArrival(intent, linked, from, arrival, language) {
    if (!['en', 'de'].includes(language) || !arrival?.locationName || !arrival.locationId
        || !from || from === arrival.locationId) return '';
    const steps = list(intent?.steps).filter(step => step.kind !== 'context');
    const travel = steps.findIndex(step => step.kind === 'travel');
    if (travel < 0 || steps[travel].destination_id !== arrival.locationId
        || steps.length !== linked.outcomes.size
        || [...linked.outcomes.values()].some(value => value !== 'succeeded')
        || !steps.every((step, index) => (!step.actor_id || step.actor_id === 'player')
            && (index === travel || !step.target_id && !step.recipient_id && !step.target_ids?.length
                && (step.kind === 'gesture' || index < travel && ['activity','observation'].includes(step.kind))))) return '';
    const moves = list(linked.events).filter(event => event.type === 'movement' && event.actor_id === 'player'
        && event.status === 'completed' && linked.outcomes.get(event.action_id) === 'succeeded');
    if (moves.length !== 1 || moves[0].from_location_id !== from
        || moves[0].to_location_id !== arrival.locationId) return '';
    return language === 'de' ? 'Du bist jetzt hier – ' + arrival.locationName + '.'
        : 'You arrive at ' + arrival.locationName + '.';
}

// A movement-only turn has no attributed speakers. Keep intact paragraphs
// of sensory prose if a provider adds an unrequested conversation.
function quietPassage(prose) {
    return String(prose || '').split(/\n\s*\n/u).filter(paragraph => {
        const quotes = [...paragraph.matchAll(/["“„«]([^"”»\n]+)["”»]/gu)];
        // Preserve a printed sign or label in capitals.
        return quotes.every(([, words]) => !/\p{Ll}/u.test(words) && !/[?!]/u.test(words));
    }).join('\n\n').trim();
}

// Answer a headcount from the visible scene. A question directed to an
// NPC, or a separate action, still needs the normal turn pipeline.
function visibleCompany(intent, input, people) {
    if (!intent.steps.some(step => step.kind === 'observation')
        || !intent.steps.every(step => ['observation', 'context', 'question'].includes(step.kind)
            && !step.target_ids?.length && !step.recipient_id)
        || /["“„«]/u.test(input)
        || !/\b(?:who(?:['’]s| is)(?: actually| else| still)? (?:here|with me|in (?:this|the) room)|am i (?:here )?alone)(?: with me| right now)?[.?!\s]*$/iu.test(input))
        return '';
    const visible = people.filter(person => person.visible && person.name);
    if (!visible.length) return 'You can’t see anyone else here.';
    const names = visible.map(person => person.name.replace(/^an? /iu, 'the '));
    const subject = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
    return 'You can see ' + subject + '.' + (visible.length === 1 ? ' No one else is in sight.' : '');
}

function describeContents(name, contents) {
    if (!contents.length) return 'You see nothing inside the ' + name + '.';
    return 'Inside the ' + name + ' you see ' + contents.join(', ') + '.';
}

// Exact text for authored documents. A request to read a record cannot
// introduce a new signature, time or accusation into the investigation.
function readRecord(intent, input, world, facts, positions) {
    // Time can pass while the player reads. Use the end-of-turn positions,
    // and inspect only the text that requested observation. A reference in
    // an earlier thought is not a second document or a choice at a fixture.
    const actors = new Set(list(world.entities).filter(entity => entity.type === 'npc').map(entity => entity.id));
    if (!intent.steps.some(step => step.kind === 'observation')
        || intent.steps.some(step => !['context','observation','question','wait'].includes(step.kind)
            || step.recipient_id || step.actor_id && step.actor_id !== 'player'
            || (step.target_ids || []).some(id => actors.has(id)) || actors.has(step.target_id))
        || intent.steps.some(step => step.kind !== 'context' && /["“„«]/u.test(step.source_quote || ''))) return '';
    const observations = intent.steps.filter(step => ['observation','question'].includes(step.kind));
    // A recalled quote can contain directions or the name of another
    // document. Only inspect an independently grounded, unquoted request.
    if (/["“„«]/u.test(input)) {
        if (!observations.every(step => step.source_quote && input.includes(step.source_quote))) return '';
        let outside = input;
        for (const q of (root.HordeResolvedIntent?.privateQuotes(input) || []).reverse())
            outside = outside.slice(0,q.start) + ' ' + outside.slice(q.end);
        if (/["“„«]/u.test(outside) || !observations.every(step => outside.includes(step.source_quote))) return '';
        input = outside;
    }
    const quoted = observations.map(step => step.source_quote).filter(Boolean).join(' ');
    if (quoted && observations.every(step => step.source_quote)) {
        // “I keep hold of the ledger and compare the entries” can put the
        // only document name in a context step. Preserve that reference.
        const named = list(world.entities).some(item => item.type === 'item' && item.properties?.readable
            && item.name && quoted.toLowerCase().includes(item.name.toLowerCase()));
        if (named || observations.some(step => step.target_id || step.target_ids?.length)) input = quoted;
    }
    const targets = new Set(observations.flatMap(step => [step.target_id,...(step.target_ids || [])]).filter(Boolean));
    if (/\b(?:listen|hear)\b/iu.test(input) && /\bdoor\b/iu.test(input)) {
        const doors = list(facts.doors).filter(door => door.closedListenText
            && (targets.has(door.id) || !targets.size && facts.doors.length === 1));
        if (doors.length === 1) return doors[0].closedListenText;
    }
    const mentions = name => !!name && new RegExp('(?:^|[^\\p{L}\\p{N}])' + escapePattern(name)
        + '(?![\\p{L}\\p{N}])', 'iu').test(input);
    if (world.actionRules?.unified && world.outputLanguage === 'en'
        && /\b(?:look (?:inside|into|in)|what(?:['’]s| is| was| did I leave) (?:inside|in)|contents? of|inspect|check inside)\b/iu.test(input)) {
        const containers = list(facts.currentInteractables).filter(entry =>
            ['open', 'closed', 'locked'].includes(entry.state) && (targets.has(entry.id) || mentions(entry.name)));
        if (containers.length === 1) {
            const container = containers[0];
            return container.visibleContents
                ? describeContents(container.name, container.visibleContents)
                : 'The ' + container.name + ' is ' + container.state + '. You can’t see inside.';
        }
    }
    if (!/\b(?:read|compare|check|inspect|study|examine|reread|re-read|look\s+at)\b/iu.test(input)) return '';
    const outcomes = list(facts.currentInteractables).filter(entry => {
        const fixture = world.entities.find(item => item.id === entry.id);
        if (!fixture || !list(fixture.interactable?.transitions).some(step => step.explicitChoice)) return false;
        // "I keep my hands off the press. I read it again." may leave
        // only the pronoun in the observation. The fixture must be here.
        return targets.size === 1 && targets.has(entry.id)
            || [entry.name, ...list(fixture.aliases)].some(mentions);
    });
    if (outcomes.length === 1) {
        const entry = outcomes[0];
        if (!entry.printedResult) return entry.description;
        // A prerequisite is not a transfer. Only the live inventory can
        // establish that the player still holds the qualifying document.
        const fixture = world.entities.find(item => item.id === entry.id);
        const choices = list(fixture.interactable.transitions).filter(step => step.explicitChoice && step.to === entry.state);
        const held = choices.length === 1 && choices[0].requiredItem && positions.find(item =>
            item.id === choices[0].requiredItem && item.owner_id === 'player');
        const item = held && world.entities.find(entity => entity.id === held.id && entity.type === 'item');
        return item?.properties?.readable && item.name && world.outputLanguage === 'en'
            ? entry.printedResult + ' You still have the ' + item.name + '.' : entry.printedResult;
    }
    const documents = list(world.entities).filter(item => item.type === 'item' && item.properties?.readable === true
        && ([item.name, ...list(item.aliases)].some(mentions) || targets.size === 1 && targets.has(item.id)
            && positions.some(entry => entry.id === item.id && (!entry.owner_id || entry.owner_id === 'player'))));
    if (documents.length !== 1) return '';
    const item = documents[0];
    if (!positions.some(entry => entry.id === item.id && (!entry.owner_id || entry.owner_id === 'player')))
        return 'You can’t see the ' + item.name + ' from here.';
    return facts.describe(item);
}

// Keep visible actions in order. Reuse the same evidence in both paths,
// without letting a second narrator guess what happened offstage.
function watchPassage(minutes, notes) {
    if (!notes.length) return minutes === 1 ? 'A minute passes.' : minutes + ' minutes pass.';
    const elapsed = ({1:'a minute',2:'two minutes',3:'three minutes',4:'four minutes',
        5:'five minutes',10:'ten minutes',15:'a quarter of an hour',30:'half an hour'})[minutes] || minutes + ' minutes';
    const paragraphs = [];
    for (const line of notes) {
        const current = paragraphs.at(-1);
        if (!current || current.length >= 2 || line.startsWith('Before leaving, ')) paragraphs.push([line]);
        else current.push(line);
    }
    const first = paragraphs[0][0];
    // Attach elapsed time to what the player saw. Keep proper names
    // capitalized and leave the exact order of witnessed events intact.
    if (/^(?:The |A |An )/u.test(first))
        paragraphs[0][0] = 'Over the next ' + elapsed + ', ' + first[0].toLowerCase() + first.slice(1);
    else paragraphs[0][0] = 'You watch for ' + elapsed + '. ' + first;
    return paragraphs.map(rows => rows.join(' ')).join('\n\n');
}

// During a wait several people can cross the room and leave before the
// next snapshot. Use just this turn's committed, locally visible actions.
function waitNotes(world, session, prior = null, before = null) {
    const events = list(session.turnEvents).filter(event => event?.committed && event.status === 'completed'
        && (prior ? !prior.has(event.id) : event.turn === session.turnCount) && event.action_id?.startsWith('npc_goal_'));
    if (!events.length && !before) return [];
    const entities = new Map(list(world.entities).filter(entity => isForTimeline(entity, session)
        && !isConcealed(entity) && !isConcealed(entity.properties) && !isConcealed(session.entityStates?.[entity.id])).map(entity => [entity.id, entity]));
    const view = scene(world, session);
    const here = session.playerLocation;
    const lines = [];
    const moved = new Set();
    let heardAside = false;
    const subjectOf = label => (label.charAt(0).toUpperCase() + label.slice(1)).replace(/^An? /u, 'The ');
    // Shorten an unnamed person's visible description after the first
    // mention. Keep the distinguishing detail if two roles would collide.
    const mentions = new Set();
    const short = label => /^(?:the|an?) ([\p{L}-]+(?: [\p{L}-]+){0,2}?) (?:in|with|wearing|carrying)\b/iu.exec(label)?.[1];
    const roles = new Map();
    for (const npc of entities.values()) if (npc.type === 'npc') {
        const role = short(text(npc.playerLabel))?.toLowerCase();
        if (role) roles.set(role, (roles.get(role) || 0) + 1);
    }
    const refer = (npc, label) => {
        const role = short(label);
        return !view.names.has(npc.id) && mentions.has(npc.id) && roles.get(role?.toLowerCase()) === 1
            ? 'The ' + role : subjectOf(label);
    };
    let pickup;
    for (const event of events) {
        const npc = entities.get(event.actor_id);
        if (npc?.type !== 'npc' || isConcealed(event)) continue;
        const label = displayName(view,npc);
        const article = (person, text) => view.names.has(person.id) || /^(?:an?|the|someone)\b/iu.test(text)
            ? text : 'the ' + text.replace(/^./u,c => c.toLowerCase());
        const subject = refer(npc, event.type === 'social' ? article(npc,label) : label);
        const count = lines.length;
        if (event.type === 'social' && event.location_id === here && event.witnessed_by?.includes('player')) {
            const other = entities.get(event.target_id);
            if (other?.type !== 'npc') continue;
            const name = displayName(view,other);
            const peer = refer(other,article(other,name));
            const object = entities.get(event.item)?.name;
            // Retain all memories, but play only one incidental exchange per beat.
            if (!object && heardAside) continue;
            const line = {
                contested: object && subject + ' reaches for the ' + object + '. ' + peer + ' objects.',
                conceded: object && peer + ' steps back, leaving the ' + object + ' within reach.',
                repaid: object && peer + ' gestures at the ' + object + '. “Your turn.”',
                offered: peer + ' makes time for a word. ' + subject + ' nods.',
                invited: '“Got a minute?” ' + subject.replace(/^The /u, 'the ') + ' asks. ' + peer + ' nods.',
                helped: peer + ' stops to listen.',
                returned: peer + ' stops to listen. “I owed you one.”',
                refused: '“Got a minute?” ' + subject.replace(/^The /u, 'the ') + ' asks. ' + peer + ' gives a quick shake of the head.'
            }[event.action];
            if (line) {
                lines.push(line);
                if (!object) heardAside = true;
                if (['contested','offered','invited','refused'].includes(event.action)) mentions.add(npc.id);
                mentions.add(other.id);
            }
        } else if (event.type === 'movement' && event.from_location_id !== event.to_location_id) {
            moved.add(npc.id);
            if (event.from_location_id === here && event.departure_minute == null) {
                const elapsed = event.world_time?.absolute_minute - pickup?.minute;
                if (pickup?.id === npc.id && pickup.index === count - 1 && elapsed >= 0 && elapsed <= 1) {
                    const last = lines.pop().replace(/^The /u, 'the ');
                    lines.push('Before leaving, ' + last);
                    pickup = null;
                } else lines.push(subject + ' leaves.');
            }
            if (event.to_location_id === here) lines.push(subject + ' arrives.');
        } else if (event.type === 'inventory' && event.location_id === here) {
            const item = entities.get(event.item_id || event.item);
            if (item?.type !== 'item' || !item.name) continue;
            if (event.action === 'pickup') {
                pickup = { id:npc.id, index:count, minute:event.world_time?.absolute_minute };
                lines.push(subject + ' picks up the ' + item.name + '.');
            }
            if (event.action === 'place') lines.push(subject + ' sets down the ' + item.name + '.');
            if (event.action === 'consume') lines.push(subject + ' uses the ' + item.name + '.');
        } else if (event.type === 'environment' && event.location_id === here) {
            const target = entities.get(event.target_id);
            const verb = ({ closed: 'closes', open: 'opens', locked: 'locks' })[event.action];
            if (target?.name && verb) lines.push(subject + ' ' + verb + ' the ' + target.name + '.');
        }
        if (lines.length > count && event.type !== 'social') mentions.add(npc.id);
    }
    // Schedule departures and arrivals do not have a goal event. Only
    // describe a change the stationary player could see, never its route.
    if (before && before.locationId === here) {
        const then = new Map(before.people.map(person => [person.id, person.name]));
        const now = new Map(view.people.map(person => [person.id, person.name]));
        for (const [id, label] of then) if (entities.has(id) && !now.has(id) && !moved.has(id))
            lines.push(refer(entities.get(id), label) + ' leaves.');
        for (const [id, label] of now) if (entities.has(id) && !then.has(id) && !moved.has(id))
            lines.push(subjectOf(label) + ' arrives.');
    }
    return lines.map(line => redactNarration(world, view, line));
}

const api = Object.freeze({ displayName, watchPassage, describeContents, blockedDoor, confirmedArrival, quietPassage, visibleCompany, waitNotes, project, scene, person, map, allowedExits, introducedName, redactNarration, audibleNarration, remember, narrationGuidance, narrationContext, readRecord });
root.HordeWorldPlayerView = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
