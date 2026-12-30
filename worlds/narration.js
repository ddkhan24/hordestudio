/* Pure, turn-local writing direction. No simulation, provider or save access. */
(function (root) {
'use strict';
const line = (value, limit = 320) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const notes = (world, key) => root.HordeBundledWriting?.lookup(world?.id, key) || '';
const sceneCraft = 'Begin at the point of contact with the player’s last move. Stay in close second person and present tense. Let distance, resistance, sound or a change in a familiar detail tell us what happened. Choose what this player can perceive from here. No cutaways, private thoughts, author asides, unearned names or decisions for the player. Let the reader interpret a reaction. Vary rhythm and focus from the last paragraph. Skip the recap, atmospheric preamble, stock similes and closing invitation. A small moment can end in a single line.';
const speechCraft = 'Play this particular person, in the language and period of the scene. What do they need from this exchange? Let that shape what they answer plainly, brush past or correct. Give each speaker a different rhythm, degree of candor and choice of everyday words. Carry the last exchange forward. Do not echo the question, recite a biography, explain subtext or turn everyone into a witty guide. Use specific, speakable words. Allow a blunt or incomplete sentence. Borrow the ear of any sample line, never its facts unless relevant.';

// Only voice directions belong in the small narrator. Dumping dmPrompt or
// authorNote here can reveal information reserved for a future scene.
function style(world, session) {
    const prefs = session?.storyPrefs || {};
    const voice = line(world?.narrationStyle, 480) || notes(world, 'style')
        || line(String(world?.dmPrompt || '').match(/^(?:narration|prose style|writing style|narrative voice)\s*:\s*([^\n]+)/im)?.[1]);
    return [voice, ...['tone', 'pacing', 'focus', 'notes'].map(key => line(prefs[key], 200)
        && key + ' — ' + line(prefs[key], 200))].filter(Boolean).join(' ');
}

// Give lightly sketched characters a repeatable rhythm without assigning
// accents, intelligence, class or history from a name or appearance.
const rhythms = [
    'Lead with the useful part. Add detail in short afterthoughts.',
    'Think aloud in linked clauses and narrow the answer as you go.',
    'Leave a little unsaid. Choose a concrete everyday verb over an explanation.',
    'Ease in conversationally. Land on a short, unusually precise last phrase.',
    'Take a word the other person used seriously. Clarify it in your own words.',
    'Talk easily until the sensitive part, then be economical.',
    'Prefer a particular example to a general claim. Let the listener draw the conclusion.',
    'Weigh possibilities out loud, then settle on one.'
];
function voice(world, npc) {
    const authored = line(npc.speechStyle) || line(npc.dialogueStyle) || line(npc.speakingStyle)
        || line(npc.voiceStyle) || notes(world, npc.id);
    if (authored) return authored;
    const seed = Array.from(String(npc.id || npc.name || '')).reduce((n, c) =>
        (Math.imul(n, 31) + c.codePointAt(0)) >>> 0, 0);
    return 'If consistent with their own voice, ' + rhythms[seed % rhythms.length].toLowerCase();
}

function direction(world, session, includePrefs = true) {
    const setting = style(world, includePrefs ? session : null);
    return [sceneCraft, speechCraft, setting && 'Writing direction only. ' + setting].filter(Boolean).join('\n');
}

// In a crowded room the speaker's history is smaller than the DM transcript.
// Prefer the speaker and audience on a line to a room-wide witness stamp.
function conversation(history, id, excludedMessageId) {
    const turns = [];
    for (let i = (history || []).length - 1; i >= 0 && turns.length < 6; i--) {
        const m = history[i];
        if (!m || m.stateSource === 'frozen_no_receipt' || excludedMessageId && m.id === excludedMessageId) continue;
        const rows = m.speechAttributions || [];
        if (rows.length) {
            const heard = rows.filter(row => row.speaker === id || row.listeners?.includes(id))
                .filter(row => row.speaker === 'player' || row.listeners?.includes('player'))
                .map(row => ({ role: row.speaker === id ? 'self' : row.speaker === 'player' ? 'player' : 'other',
                    text: line(row.statement || row.quote, 450) })).filter(row => row.text);
            turns.unshift(...heard);
        } else if (m.witnesses?.includes(id) && ['user','dm'].includes(m.role)) {
            const reply = history[i + 1];
            // An unresolved input, its abandoned take or someone's private
            // conversation is never an independent memory.
            if (m.role === 'user' && (!reply || reply.role !== 'dm' || reply.speechAttributions?.length
                || reply.stateSource === 'frozen_no_receipt' || excludedMessageId && reply.id === excludedMessageId)) continue;
            const text = line(m.text, 500);
            if (text) turns.unshift({ role: m.role, text });
        }
    }
    return turns.slice(-6);
}

const introduction = /\b(?:your name|who are you|who (?:am i|are we) (?:speaking|talking) (?:to|with)|what (?:do people|can i|should i|do i) call you|introduce yourself|wie hei(?:ß|ss)t|wer bist du|comment (?:vous appelez|tu t.appelles)|c[oó]mo te llamas)\b/iu;
function speaker(person, input) {
    const { privateCharacterName, topics, knowledge, goal, ...publicAndVoice } = person;
    const introduce = introduction.test(input);
    const allowed = (topics || []).filter(entry => introduce || !/^(?:your name|introduction|name)$/i.test(entry.topic));
    const self = privateCharacterName || (person.nameKnown ? person.name : '');
    const privateTokens = privateCharacterName?.split(/\s+/u).filter(token => token.length > 2) || [];
    const asSpeaker = (text = '') => {
        for (const part of [self, ...privateTokens].filter(Boolean)) {
            const literal = part.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
            text = text.replace(new RegExp('(?<![\\p{L}\\p{N}])' + literal + '(?![\\p{L}\\p{N}])', 'gu'), 'the speaker');
        }
        return text;
    };
    // Descriptions such as “Jane filed the quote” must read as the
    // speaker's own experience. Keep unshared memories out altogether.
    for (const key of ['persona', 'activity', 'description', 'relationship', 'voice']) {
        publicAndVoice[key] = asSpeaker(line(person[key], key === 'persona' ? 640 : 320));
    }
    // A second, flattened copy of the chat in observations loses the
    // speaker/listener distinction. Use only the attributed copy above.
    const facts = (knowledge || []).filter(item => item && item.allowedToShare !== false
        && item.allowed_to_share !== false && !item.contradicted && !(item.role && item.msgId)
        && line(item.text, 500) !== line(input, 500)).flatMap(item => {
            const source = item.sourceType || item.source_type || item.source;
            if (item.sourceNpcId === 'player' && person.conversation?.some(turn => turn.role === 'player'
                && turn.text === item.text)) return [];
            const text = asSpeaker(line(item.text, 350));
            if (!source || source === 'unknown' || !text) return [];
            if (/^the speaker /u.test(text) && source === 'witnessed') {
                return [{ source: 'my_action', text: text.replace(/^the speaker /u, 'I ') }];
            }
            return [{ source, text }];
        });
    const lines = introduce ? allowed : allowed.map(entry => ({ topic: asSpeaker(entry.topic), reply: asSpeaker(entry.reply) }));
    return { ...publicAndVoice, ...(introduce && privateCharacterName ? { introductionName: privateCharacterName } : {}),
        topics: lines, knowledge: facts };
}

// V2 lacks an intent planner. Recognize only a simple addressed question,
// with a unique public referent and a conversational question or greeting.
// Any ambiguity or potential command goes back to the full scene.
const normalize = value => line(value, 200).normalize('NFKC').toLowerCase().replace(/^(?:the|a|an)\s+/, '').replace(/[’]/g, "'");
function addressedQuestion(input, people, previous = []) {
    const text = String(input || '').trim();
    const direct = /^(?:(?:I\s+)?(?:ask|tell|say to|reply to)\s+([^"“”!?.,:;\n]{1,100}?)\s*[:,]?\s*)?["“]([^"“”\n]{1,500})["”][.!?]?$/iu.exec(text);
    const indirect = !direct && /^(?:I\s+)?ask\s+([^"“”!?.,:;\n]{1,100})\s*[:,]\s*([^"“”\n]{2,500}\?)$/iu.exec(text);
    const match = direct || indirect;
    if (!match) return null;
    const words = match[2].trim();
    const question = /^(?:I (?:have|am|feel|only have|don['’]t have) [^.!?]{1,50}\.\s+)?(?:who|what|where|why|when|whose|how|is|are|did|do|does|have|has|which|was|were)\b[^.!?]+\?$/iu;
    if (!question.test(words) && !/^(?:hi|hello|hey|thanks|thank you|good (?:morning|evening))[.!?]?$/iu.test(words)) return null;
    if (/\b(?:please|let[’']?s|can you|could you|will you|would you|follow|bring|give|take|open|close|unlock|lock|move|wait|buy|sell|trade|pay (?!attention)|price|meet|promise|agree|offer|accept|threaten|persuade|check|roll|deadline|due|tomorrow|tonight)\b|;|\d\s*(?:am|pm)\b/iu.test(words)) return null;
    let choices;
    if (match[1]) {
        const target = normalize(match[1]);
        choices = people.filter(p => [p.name, p.nameKnown && p.name.split(/\s+/)[0]].some(name =>
            name && normalize(name) === target));
    } else {
        const ids = new Set(previous.filter(row => row.speaker !== 'player' && row.listeners?.includes('player')).map(row => row.speaker));
        choices = ids.size ? people.filter(p => ids.has(p.id)) : people;
        if (ids.size > 1 || !ids.size && !words.endsWith('?')) return null;
    }
    const person = choices[0];
    if (choices.length !== 1 || !person?.visible || !person.reachable) return null;
    return { person, words };
}

// Directed words and their answers belong to the same participants.
// Keep the ordinary room audience for public speech or mixed actions.
function listeners(witnesses, addressed, intent) {
    if (addressed) return witnesses.filter(id => id === addressed.person.id);
    const steps = intent?.steps || [];
    if (!steps.length || !steps.every(step => ['context', 'speech', 'question'].includes(step.kind))) return witnesses;
    const targets = new Set(steps.filter(step => step.kind !== 'context')
        .flatMap(step => [...(step.target_ids || []), step.recipient_id].filter(Boolean)));
    const selected = witnesses.filter(id => targets.has(id));
    return selected.length ? selected : witnesses;
}

// Ask for two readings in the same completion. Prefer the fuller line,
// unless a spare take carries the evidence with fewer new factual claims.
// This is a writing choice only. Neither take can authorize an effect.
function dialogueLine(reply, person, input, language) {
    const spoken = value => typeof value === 'string' ? value.trim() : '';
    const first = spoken(reply.quote), second = spoken(reply.spare);
    if (!second || second.length > 250 || input.includes(second) || isWritingNote(second)
        || /[{}<>\r\n]/u.test(second)) return first;
    if (!first || isWritingNote(first) || /[{}<>\r\n]/u.test(first)) return second;
    if (language !== 'en') return first;
    const role = speaker(person, input);
    const evidence = [role.introductionName, role.name, role.description, role.activity, input,
        ...role.knowledge.map(k => k.text), ...role.topics.map(t => t.reply)].filter(Boolean).join(' ').toLowerCase();
    const evidenceWords = new Set(evidence.match(/[\p{L}\p{N}]+/gu));
    const basis = spoken(reply.basis).toLowerCase().match(/\p{L}{4,}/gu)?.filter(word => evidenceWords.has(word)) || [];
    function risk(quote) {
        const lower = quote.toLowerCase();
        const claims = lower.match(/\b(?:yesterday|tomorrow|tonight|morning|afternoon|evening|midnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|hours?|minutes?|weeks?|months?|years?|two|three|four|five|six|seven|eight|nine|ten|clerk|reeve|inspector|mayor|client|boss|invoice|signatures?|initials|deadline|date|page|letter|seal|contract|entry|evidence|instructions|office|key|lock|sample|witness|\d+)\b/gu) || [];
        let score = claims.filter(word => !evidenceWords.has(word)).length * 2;
        if (role.introductionName && !lower.includes(role.introductionName.toLowerCase().split(' ')[0])) score += 6;
        if (basis.length && !basis.some(word => lower.includes(word))) score++;
        // A second quote inside someone's answer often invents the
        // contents of a document or an exchange the player never heard.
        for (const [, words] of lower.matchAll(/(?:^|\s)['‘"“]([^'’"”]{5,})['’"”]/gu)) {
            if (!evidence.includes(words)) score += 4;
        }
        if (person.conversation?.some(line => line.role === 'self' && line.text === quote)) score += 3;
        if (/\b(?:he|she|they) (?:doesn['’]t know|don['’]t know|secretly|thinks?|believes?|wishes?)\b/u.test(lower)) score += 2;
        if (/\byou (?:put|kept|slid|took|stole|tucked|picked|filed|pocketed|hid|left|brought|gave|signed|wrote)\b/u.test(lower)
            && role.knowledge.some(k => k.source === 'my_action')) score += 5;
        for (const name of lower.match(/\b(?:mr|mrs|miss|ms|dr|sir|captain|sister)\.?\s+\p{L}+/gu) || []) {
            if (!evidence.includes(name)) score += 3;
        }
        return score;
    }
    return risk(second) < risk(first) ? second : first;
}

// The compiler still sees the attributed sentence. A dialogue card
// supplies the name, so only keep the preceding beat and spoken line.
function displayReply(response) {
    const quote = response.speech[0].quote;
    const beat = response.text.includes('\n') ? response.text.split('\n')[0] : '';
    return { quote, beat, text: [beat, '“' + quote + '”'].filter(Boolean).join('\n\n') };
}

function dialogueDraft(input, target, response) {
    const question = target.words.endsWith('?');
    return { protocol: 'scene_draft_v2',
        narrative: [{ id: 'answer', text: response.text }, { id: 'spoken', text: '“' + target.words + '”' }],
        actions: [{ request: input, kind: question ? 'question' : 'speech', status: question ? 'answered' : 'resolved', response_id: 'answer' }],
        events: [], effects: {}, commitments: [], speech: [
            { speaker: 'player', listeners: [target.person.id], passage_id: 'spoken', quote: target.words },
            { ...response.speech[0], passage_id: 'answer' }
        ] };
}

// Narrow, anchored phrases only. Other observations can be inquiries,
// checks, searches, or part of a longer action and still need the planner.
function quietLook(input) {
    return /^(?:I (?:hang back|stay (?:still|quiet)|stand still|pause|keep quiet|take a moment)(?: in silence| quietly)?[.,]\s+)?(?:what (?:catches my (?:eye|attention)|stands out|(?:can|do) I (?:see|hear|notice|make out))(?: (?:here|from here|around me|in this room|right now))?|(?:I )?(?:look (?:around|about)(?: the room)?|listen)(?: (?:quietly|carefully|closely|in silence|without speaking))?)[.?!]?$/iu.test(String(input || '').trim());
}

const quietCraft = 'The player stays still. Write a brief close-up of ONE detail in scene or people, usually 25–55 words. Follow the eye or the ear. A physical contrast or how long a small sound lasts can carry the whole paragraph. Write it in your own words, with a different opening from last time. Freeze all object states, positions and actions exactly as given. The scene is complete. No new gesture, dialogue, prop, damage, writing, sound source, backstory or clue. End on the detail itself.';
function isWritingNote(text) {
    return /(?:^|\n)\s*(?:the player (?:asks|wants|hangs back)|i (?:need|have|should) to (?:write|compose|generate|describe)|(?:analysis|reasoning|thinking|final answer|narrative instructions)\s*:)|\b(?:close second person|(?:present|past) tense|(?:write|return) (?:plain |only )?prose|system prompt|supplied (?:facts|evidence)|(?:one|a) short paragraph|word (?:limit|count))\b/iu.test(text);
}

function sensoryRequest(model, language, input, world, session, view, facts) {
    const redact = value => root.HordeWorldPlayerView.redactNarration(world, view, value);
    const describe = value => redact(line(value, 300));
    const evidence = {
        request: input, style: style(world, session), place: redact(view.locationName),
        scene: redact(view.description).slice(0, 900),
        people: view.people.slice(0, 10).map(p => ({ label: p.name, detail: describe(p.description),
            visibleActivity: describe(p.activity) })),
        objects: (facts.room?.items || []).slice(0, 16).map(item => ({
            name: describe(item.name), position: describe(root.HordeWorldSceneControls.placement(item, facts.room, session)),
            detail: describe(item.playerDescription || item.properties?.visibleDescription) })),
        fixtures: facts.currentInteractables.slice(0, 12).map(({name,state,description,visibleContents}) =>
            ({ name: describe(name), state, description: describe(description), visibleContents: visibleContents?.map(describe) })),
        avoidRepeating: facts.previous.map(text => text.split(/\s+/u).slice(0, 5).join(' '))
    };
    return { model, stream: false, temperature: 0.55, max_tokens: 550,
        messages: [{ role: 'system', content: 'The World already resolved this observation. ' + language + ' '
            + quietCraft + ' Write in present tense, strictly limited to the player’s senses. Leave their feelings and decisions open. Treat style as writing direction only. Use objects and fixtures for continuity. Reply with the finished paragraph alone.' },
            { role: 'user', content: JSON.stringify(evidence) }] };
}

// A silent look cannot change a fixture or act on the player's behalf.
// If the model appends a plot beat, keep the close-up before it. With no
// usable line, the authored public room remains available without a reroll.
function observation(raw, world, view) {
    const pov = root.HordeWorldPlayerView;
    const text = pov.quietPassage(raw).trim();
    const onset = /\b(?:meanwhile|unbeknownst|secretly|doesn['’]t know it yet|(?:he|she|they) (?:thinks?|knows?|hopes?|decides?|wants?|remembers?|wishes?)|you (?:decide|realize|remember|reach|step|walk|pick up|take|turn|wonder|think|feel compelled)|(?:clicks?|snaps?|swings?|slams?|slides?|falls?) (?:open|shut|closed)|(?:opens?|closes?|locks?|unlocks?|picks? up|puts? down|tucks?|slips?|feeds?) (?:the|a|an|his|her|their|it)\b)/iu;
    let kept = '';
    if (!isWritingNote(text) && !/[{}<>]/u.test(text)) {
        for (const sentence of text.split(/(?<=[.!?…])\s+/u)) {
            if (onset.test(sentence)) break;
            kept += (kept ? ' ' : '') + sentence;
        }
    }
    return pov.redactNarration(world, view, kept || view.description);
}

const api = Object.freeze({ isWritingNote, quietLook, quietCraft, sensoryRequest, observation, style, voice, direction, sceneCraft, speechCraft, speaker, conversation, addressedQuestion, listeners, dialogueLine, dialogueDraft, displayReply });
root.HordeWorldNarration = api;
if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
