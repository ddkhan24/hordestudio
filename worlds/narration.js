/* Pure, turn-local writing direction. No simulation, provider or save access. */
(function (root) {
'use strict';
const line = (value, limit = 320) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const notes = (world, key) => root.HordeBundledWriting?.lookup(world?.id, key) || '';
const sceneCraft = 'Begin at the point of contact with the player’s last move. Stay in close second person and present tense. Let distance, resistance, sound or a change in a familiar detail tell us what happened. Choose what this player can perceive from here. No cutaways, private thoughts, author asides, unearned names or decisions for the player. Let the reader interpret a reaction. Vary rhythm and focus from the last paragraph. Skip the recap, atmospheric preamble, stock similes and closing invitation. A small moment can end in a single line.';
const speechCraft = 'Play this particular person, in the language and period of the scene. What do they need from this exchange? Let that shape what they answer plainly, brush past or correct. Give each speaker a different rhythm, degree of candor and choice of everyday words. Carry the last exchange forward. Do not echo the question, recite a biography, explain subtext or turn everyone into a witty guide. Answer the particular thing that worries this person. If a premise is wrong, pick out the word you would correct. Draw on a relevant topic in your own words. Leave the other options alone unless asked. Allow a blunt or incomplete sentence. Borrow the ear of any sample line, never its facts unless relevant.';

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
    const water=session && root.HordeSwimming?.report(world,session);
    return [sceneCraft, speechCraft, water && 'Confirmed water conditions: '+water+'. Keep the player at the confirmed location. Describe sensations without quoting meters or inventing movement.', setting && 'Writing direction only. ' + setting].filter(Boolean).join('\n');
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
        }
    }
    return turns.slice(-6);
}

const introduction = /\b(?:your name|who are you|who (?:am i|are we) (?:speaking|talking) (?:to|with)|what (?:do people|can i|should i|do i) call you|introduce yourself|wie hei(?:ß|ss)t|wer bist du|comment (?:vous appelez|tu t.appelles)|c[oó]mo te llamas)\b/iu;
// A question about one physical object is particularly prone to merging
// adjacent props. Keep the speaker's own evidence about that object and
// leave other errands out. Broad or ambiguous questions keep the full scene.
function focusObject(role, input) {
    // "My cup was on the table" names two props. Current custody and
    // first-hand transfers take precedence over the old landmark.
    if (role.objectMemory || role.displayedByPlayer) {
        const item = role.objectMemory || role.displayedByPlayer;
        const nearby = (role.nearby || []).filter(row => row.name === item.name);
        if (!nearby.length) {
            const fact = role.objectMemory?.holding ? 'I am carrying the ' + item.name + '.'
                : role.objectMemory?.lastPlaced ? 'I left the ' + item.name + ' ' + role.objectMemory.relation
                    + ' the ' + role.objectMemory.lastPlaced + ' at ' + role.objectMemory.at + '.' : '';
            return { ...role, nearby, knowledge: fact ? [{ source: 'my_action', text: fact }] : [],
                topics: [], activity: '' };
        }
        role = { ...role, nearby, objectMemory: undefined };
    }
    if (!role.nearby?.length) return role;
    const followUp = /(?:^|["“])\s*(?:(?:how do you know|are you sure)|did you (?:see|watch) (?:that|it|me(?: (?:put|leave|set|place|drop) [^?]+)?))\?["”]?\s*$/iu.test(input);
    const words = value => String(value || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    const current = new Set(words(input));
    const question = followUp && !role.nearby.some(item => current.has(words(item.name).at(-1)))
        ? role.conversation?.findLast(turn => turn.role === 'player')?.text || input : input;
    if (!question || !/\b(?:where|put|placed|set down|left|picked up|moved|holding)\b/iu.test(question)) return role;
    const mentioned = new Set(words(question));
    const matches = role.nearby.filter(item => mentioned.has(words(item.name).at(-1)));
    if (matches.length !== 1) return role;
    const noun = words(matches[0].name).at(-1);
    const knowledge = role.knowledge.filter(fact => words(fact.text).includes(noun));
    const position = matches[0].position;
    const locating = position && /\bwhere(?:['’]s| is| did I (?:put|leave|set|place)| have I (?:put|left|placed))\b/iu.test(input)
        && !/\b(?:and|or|but|why|how|if)\b/iu.test(input.split(/\bwhere\b/iu).at(-1))
        && !/\b(?:from|originally|before|yesterday|usually|made|kept|supposed to|going)\b/iu.test(input);
    const aboutPlacement = followUp && typeof matches[0].witnessedPlacement === 'boolean'
        && /\b(?:put|placed|set down|left|leave|dropped)\b/iu.test(question + ' ' + input);
    // "If I put a name on that board, who gets blamed?" is about
    // consequences. A nearby prop in the lead-in must not silence the
    // character's knowledge of the subject.
    if (!locating && !aboutPlacement
        && !/\b(?:where|who (?:put|left|took|moved|has)|did (?:you|i|they) (?:see|put|move|take|leave)|holding)\b/iu.test(question))
        return role;
    return { ...role, nearby: matches, knowledge, activity: '', topics: [],
        ...(aboutPlacement ? { sawPlacement: matches[0].witnessedPlacement } : {}),
        ...(locating ? { answerPosition: position } : {}) };
}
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
    const role = focusObject({ ...publicAndVoice, ...(introduce && privateCharacterName ? { introductionName: privateCharacterName } : {}),
        topics: lines, knowledge: facts }, input);
    if (role.answerPosition || role.displayedByPlayer || role.objectMemory || role.socialMemory || introduce) {
        delete role.recollection;
        delete role.noLocationEvidence;
    } else if (role.recollection) {
        delete role.noLocationEvidence;
        if (role.recollection.signal) role.recollection = { ...role.recollection, signal: asSpeaker(role.recollection.signal) };
        role.recollection = { ...role.recollection, subject: asSpeaker(role.recollection.subject),
            value: asSpeaker(role.recollection.value) };
        // Keep the chosen account isolated from superseded versions and other props.
        Object.assign(role, { knowledge: [], topics: [], conversation: [], nearby: [], activity: '' });
    }
    if (role.noLocationEvidence) {
        Object.assign(role, { knowledge: [], topics: [], conversation: [], nearby: [], activity: '' });
    }
    return role;
}

// V2 lacks an intent planner. Recognize only a simple addressed question,
// with a unique public referent and a conversational question or greeting.
// Any ambiguity or potential command goes back to the full scene.
const normalize = value => line(value, 200).normalize('NFKC').toLowerCase().replace(/^(?:the|a|an)\s+/, '').replace(/[’]/g, "'");
function addressedQuestion(input, people, previous = []) {
    people = people.filter(p => p.canHear !== false);
    const text = String(input || '').trim();
    const direct = /^(?:(?:I\s+)?(?:ask|tell|say to|reply to)\s+([^"“”!?.,:;\n]{1,100}?)\s*[:,]?\s*)?["“]([^"“”\n]{1,500})["”][.!?]?$/iu.exec(text);
    const indirect = !direct && /^(?:I\s+)?ask\s+([^"“”!?.,:;\n]{1,100})\s*[:,]\s*([^"“”\n]{2,500}\?)$/iu.exec(text);
    const match = direct || indirect;
    if (!match) return null;
    const words = match[2].trim();
    const question = /^(?:I (?:have|am|feel|only have|don['’]t have) [^.!?]{1,50}\.\s+)?(?:who|what|where|why|when|whose|how|is|are|did|do|does|have|has|which|was|were)\b[^.!?]+\?$/iu;
    const questions = words.replace(/^(?:hey|hi|hello|sorry|um|uh)(?:,\s*(?:sorry|um|uh))?[,.!]\s+/iu,'')
        .split(/\?\s+(?:and\s+)?(?=\p{L})/iu);
    const shortExchange = questions.length <= 3 && questions.every((part,index) =>
        question.test(part + (index < questions.length - 1 ? '?' : '')));
    if (!shortExchange && !/^(?:hi|hello|hey|thanks|thank you|good (?:morning|evening))[.!?]?$/iu.test(words)) return null;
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

// Preserve a short body beat and the exact spoken words when the
// visible scene supplies one unambiguous, reachable listener.
function asideQuestion(world, session, input) {
    if (!world.actionRules?.unified || !root.HordeWorldPlayerView) return null;
    const pair = /^([^“”"\n]{1,60}?)\s+([“"][^“”"\n]{1,500}[”"])$/u.exec(input.trim());
    if (!pair || !root.HordeResolvedIntent?.isDialogueAside(pair[1])) return null;
    const people = root.HordeWorldPlayerView.scene(world,session).people.map(p => ({ ...p,visible:true }));
    const addressed = addressedQuestion(pair[2],people);
    if (!addressed || !addressed.words.endsWith('?')) return null;
    return { protocol:'resolved_intent_v1',steps:[
        { kind:'gesture', source_quote:pair[1], actor_id:'player', target_ids:[] },
        { kind:'question', source_quote:pair[2], target_ids:[addressed.person.id],
            utterance:addressed.words, social_purpose:'conversation' }
    ] };
}

// Directed words and their answers belong to the same participants.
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
    const role = speaker(person, input);
    const chosen = chooseLine(reply, person, input, language, role);
    if (language !== 'en') return chosen;
    const takes = [...new Set([chosen, reply.spare, reply.quote])].filter(take =>
        typeof take === 'string' && take.trim() && take.length <= 500 && !input.includes(take.trim())
        && !isWritingNote(take) && !/[{}<>\r\n]/u.test(take));
    if (role.noLocationEvidence) {
        // A model may add a made-up route to an otherwise excellent admission.
        // Prefer an intact first sentence or the alternate take.
        const safe = takes.flatMap(take => take.split(/(?<=[.!?])\s+/u)).find(sentence =>
            /\b(?:no (?:idea|clue)|don['’]?t know|can['’]?t (?:say|tell)|haven['’]?t|no telling|wouldn['’]?t know|never seen|beats me|not a clue|not sure)\b/iu.test(sentence)
            && !/\b(?:ask|try|head|past|perhaps|probably|but|check|near|under|above|down|at the|in the|across|upstairs|downstairs)\b/iu.test(sentence));
        return safe || 'I couldn’t tell you. I haven’t seen it.';
    }
    if (role.recollection?.heardOnly && role.recollection.tentative) {
        const { signal, value } = role.recollection;
        const identifies = /\b(?:i (?:saw|watched|recognized|recognised|know who)|it was (?:him|her)|(?:he|she|they) (?:rang|pulled|struck)|definitely|for sure)\b/iu;
        const uncertain = /\b(?:guess|might|could be|perhaps|likely|maybe|think|i['’]d say|i['’]d call|my reading|reckon|sounds? like|couldn['’]t see|didn['’]t see)\b/iu;
        const answer = takes.find(take => uncertain.test(take) && !identifies.test(take)
            && !/\b(?:[Ii]t was |[Pp]robably |[Mm]aybe |[Ii] think (?:it was )?)[A-Z][\p{L}'’-]+|\b[A-Z][\p{L}'’-]+ (?:rang|struck|pulled|sounded)\b/u.test(take));
        return answer || signal + ' My guess? ' + value + '.';
    }
    if (role.recollection?.basis === 'the player told me' && input.includes('?')) {
        const { value } = role.recollection;
        const fact = value.replace(/^(?:in|on|at|by|near|behind|inside|under|with) (?:the )?/iu, '');
        const normalized = s => ' ' + s.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim() + ' ';
        const answer = takes.map(take => take.split(/\s+[—–]\s+|;\s+/u)[0]
            .replace(/([^.!?])$/u, '$1.')).find(take => normalized(take).includes(normalized(fact))
            && !/\b(?:not|never|isn['’]t|wasn['’]t|instead|actually|but it['’]s)\b/iu.test(take)
            && (!role.recollection.tentative || /\b(?:maybe|think|might|guess|if|suppose|unsure|heard)\b/iu.test(take))
            && /\b(?:you (?:told|said|mentioned|put|just|gave|were)|your (?:word|say|story|version)|from you|on you|according to you)\b/iu.test(take)
            && !/\b(?:past the|upstairs|downstairs|across from|next to|i (?:saw|watched|read|checked|found|took|went|was there|put|moved|know for sure)|i['’]ve (?:seen|checked|found)|my own eyes)\b/iu.test(take));
        if (!answer && role.recollection.tentative) return 'You said it might be ' + value + '. I can’t be sure.';
        return answer || (role.recollection.corrected
            ? 'You said it was ' + value + ' this time. I’m taking your word for it.'
            : 'You told me it was ' + value + '. I haven’t seen it myself.');
    }
    if (role.socialMemory?.observedOnly) {
        const { subject, memoryLine } = role.socialMemory;
        const noun = subject.toLowerCase().split(' ').at(-1);
        return takes.flatMap(line => line.split(/(?<=[.!?])\s+/u)).find(line =>
            line.toLowerCase().includes(noun) && /\b(?:argu\w*|disagree\w*|quarrel\w*|squabbl\w*|disput\w*|row|at odds)\b/iu.test(line)
            && !/\b(?:we|you|my|wanted|needed|because|for the|took|got|gave|picked|won|lost|used|I argued|mine|why|faces|shoved|grabbed|stood aside|stepped back)\b/iu.test(line)) || memoryLine;
    }
    if (role.socialMemory?.memoryLine) {
        const { item, intention, exchange, memoryLine } = role.socialMemory;
        const keywords = (intention.toLowerCase().match(/[\p{L}]{4,}/gu) || [])
            .filter(word => !['that','with','from','before','after','until','when','while','into'].includes(word));
        const noun = item.toLowerCase().split(' ').at(-1);
        const candidates = takes.flatMap(take => {
            // Keep a complete grounded answer when the take tails off into
            // speculation, or starts by addressing the player with a compliment.
            const sentences = take.split(/(?<=[.!?])\s+/u);
            return [sentences.slice(0,2).join(' '), sentences.slice(-2).join(' '),
                ...sentences, ...take.split(/;\s+/u).slice(1), take.split(/(?:, | — |—)(?:but |and |so )?(?:I |I['’]ll |it['’]s )?(?:still|intend|already|kept thinking)\b/iu)[0]
                    .replace(/([^.!?])$/u,'$1.')];
        });
        const askingWhy = /\bwhy did you (?:want|need)\b/iu.test(input);
        const reasons = [];
        const plausible = candidates.filter(line => {
            const answer = line.toLowerCase();
            const words = new Set(answer.match(/[\p{L}]+/gu));
            const matches = keywords.filter(word => words.has(word));
            if (!matches.length || matches.length < 2 && !answer.includes(noun)
                && !/\b(?:it|that|one)\b/iu.test(line)) return false;
            if (/\b(?:you|your|yours|still|sitting there|right now|now on|you['’]ve|intend to put|will put|going to put)\b/iu.test(line)) return false;
            if (/\b(?:called|rang|phoned|signed(?! off\b)|sealed|approved|paid for|sent|pitched|used|lit|saved|managed|kept|stayed|handed|gave|finished|delivered|already|still there|got it done|you took)\b/iu.test(line)) return false;
            // Keep a complete answer to a motive question even if the speaker
            // doesn't recount the dispute. Never infer custody from wanting it.
            if (askingWhy && matches.length >= 2 && /^[^.!?]*[.!?]?$/u.test(line)
                && /^(?:I(?:['’]ve)? (?:want(?:ed)?|need(?:ed)?|meant|hoped|was hoping|gotta)|(?:need(?:ed)?|wanted) (?:it|to|the)|to \p{L}+)\b/iu.test(line)
                && !/\b(?:but|and|then|now|they|he|she|we|won|lost|first|took|got|grabbed|put|placed|left|owned|stood|argu\w*|disagree\w*)\b/iu.test(line))
                reasons.push(line);
            if (exchange.startsWith('We')) {
                if (/\b(?:stood aside|stepped (?:back|aside)|backed off|yielded|gave way|let (?:me|them|him|her) go|didn['’]t argue|no argument)\b/iu.test(line)) return false;
                return /\b(?:argu\w*|row|fight|fought|disagree\w*|tussl\w*|quarrel\w*|disput\w*|clashed|butted heads|words|wouldn['’]t budge|object\w*|contested|both wanted|had a (?:real )?go at it)\b/iu.test(line);
            }
            return exchange.startsWith('They') ? /\b(?:let me|my turn|stood aside|stepped (?:back|aside)|gave way|I (?:got|went) first|backed off|yielded)\b/iu.test(line)
                : /\b(?:I (?:let|stepped|stood|backed|yielded)|their turn|they (?:got|went) first)\b/iu.test(line);
        });
        return plausible[0] || reasons[0] || memoryLine;
    }
    if (role.displayedByPlayer && !role.objectMemory) {
        // A visible crack establishes nothing about who caused it or when.
        // Keep a character's judgement even if a take invents a backstory.
        // The speaker can decline payment. An explanation after the
        // verdict can introduce a sale, owner or accident that never happened.
        if (/\b(?:owe|pay for|charge me)\b/iu.test(input)) {
            const item = role.displayedByPlayer.name.toLowerCase();
            for (const take of takes) {
                const sentence = take.split(/(?<=[.!?])\s+|[—;]/u)[0].trim();
                if (/^not for (?:this|that|it)[.!]?$/iu.test(sentence)) return sentence;
                const flaw = /^not for (?:a |an )?([\p{L}-]+)(?: like that)?[.!]?$/iu.exec(sentence);
                if (flaw && ['hairline','crack','chip','scratch','dent'].includes(flaw[1].toLowerCase())
                    && role.displayedByPlayer.detail?.toLowerCase().includes(flaw[1].toLowerCase())) return sentence;
                const verdict = sentence.split(/\s+(?:for|because|since|when|if|unless|but|that was)\s+/iu)[0].trim();
                if (/^(?:no(?:pe)?\b[,.!]?\s*)?(?:no (?:charge|debt)|nothing|that['’]s nothing|you (?:don['’]t|do not) owe (?:me|us)(?: (?:anything|a thing))?|you owe (?:me )?nothing|we['’]re (?:even|square)|keep your money|i['’]m not charging you|you['’]re (?:fine|good))[.!]?$/iu.test(verdict)) {
                    const subject = sentence.slice(verdict.length).toLowerCase().replace(/^ for (?:the )?/u, '').replace(/[.!]$/u, '');
                    if (subject && (['this','that','it'].includes(subject) || item.split(' ').includes(subject))) return sentence;
                    return /[.!]$/u.test(verdict) ? verdict : verdict + '.';
                }
                if (/^(?:no|nah|nope)[.! ,]/iu.test(sentence)) return sentence.split(/[,.! ]/u)[0] + '.';
            }
            return 'I’d need more than that to put it on your bill.';
        }
        const backstory = /\b(?:since|already|when I|last|before|yesterday|always|years?|been|old|came in|first got|winter|summer|spring|autumn|that['’]s from|from the|caused|cracked|broke|you owe|you paid|you bought|you ordered|I (?:made|saw|heard|remember|watched|bought|sold|fired|dropped|broke|fixed|told)|you (?:made|broke|dropped|cracked))\b/iu;
        const grounded = takes.find(take => !backstory.test(take));
        if (grounded) return grounded;
        const line = takes.flatMap(take => take.split(/(?<=[.!?])\s+/u)).find(part =>
            !backstory.test(part) && part.split(/\s+/u).length >= 2);
        if (line) return line;
        return 'Let me have a closer look.';
    }
    if (role.objectMemory && /\b(?:where|moved|who took|what happened to)\b/iu.test(input)) {
        const { lastPlaced, at, holding } = role.objectMemory;
        if (holding) return takes.map(take => take.split(/(?<=[.!?])\s+/u)[0])
            .find(take => /^I(?:(?:['’]ve| have) (?:got )?it|['’]m (?:holding|carrying) it)[.!]?$/iu.test(take))
            || 'I’ve got it.';
        if (lastPlaced) {
            const grounded = takes.find(take => [lastPlaced, at].every(name => take.toLowerCase().includes(name.toLowerCase()))
                && /\bI (?:put|left|set|took|moved|carried|brought|dropped)\b/iu.test(take)
                && !/\b(?:still|didn['’]t|never|haven['’]t|wasn['’]t)\b/iu.test(take));
            const sentence = grounded?.split(/(?<=[.!?])\s+/u)[0].split(/,\s+/u)[0];
            return sentence && [lastPlaced, at].every(name => sentence.toLowerCase().includes(name.toLowerCase()))
                && !/\b(?:after|before|because|while|when|until|since)\b/iu.test(sentence)
                ? sentence.replace(/([^.!?])$/u, '$1.') : role.knowledge[0].text;
        }
    }
    // Keep the speaker's direct answer. Discard an invented excuse for
    // missing the event, or an unsupported second sensory channel.
    if (role.sawPlacement !== undefined) {
        for (const take of takes) {
            const answer = take.split(/(?<=[.!?])\s+|[,—]\s*/u)[0].trim();
            const yes = /^(?:yes|yeah|yep|(?:i )?(?:saw|watched) you (?:put|place|set|leave|drop) it(?: (?:there|down))?)[.!]?$/iu;
            const no = /^(?:no|nope|(?:i )?(?:missed (?:it|that|that part)|didn['’]t (?:see|catch) (?:that|it)))[.!]?$/iu;
            if ((role.sawPlacement ? yes : no).test(answer) && !(/^how\b/iu.test(input.replace(/^[“"]+/u, '')) && answer.length < 8))
                return /[.!]$/u.test(answer) ? answer : answer + '.';
        }
        return role.sawPlacement ? 'I saw you set it down.' : 'No. I can see it now.';
    }
    if (/(?:^|["“])\s*how do you know\?["”]?\s*$/iu.test(input) && role.topics.length) {
        const proof = [...role.knowledge.map(k => k.text), ...role.topics.map(t => t.reply)].join(' ');
        const supported = takes.find(take => [...take.matchAll(/\bI (?:read|signed|saw|checked|held|wrote|copied) (?:the |an? )?[\p{L}-]+/giu)]
            .every(([claim]) => proof.toLowerCase().includes(claim.toLowerCase())));
        if (supported) return supported;
        if (takes.length) {
            const basis = line(reply.basis, 180);
            if (/^I\b/u.test(basis) && proof.includes(basis) && !/[{}<>\r\n]/u.test(basis))
                return basis.replace(/[.!]?$/u, '.') + ' That much I know.';
            return 'I can’t vouch for that.';
        }
    }
    // Only when there is one visible, named object and a direct location
    // question. A guess about the speaker's equipment is not a landmark.
    if (!role.answerPosition) return chosen;
    const [relation, ...name] = role.answerPosition.split(' ');
    const target = name.join(' ').toLowerCase().replace(/^the /u, '');
    const spot = relation + ' the ' + target;
    const seen = role.nearby[0].witnessedPlacement;
    for (const take of takes) {
        const lower = take.toLowerCase().replace(/\bfloor\b/gu, 'ground');
        const part = lower.includes(spot) ? spot : relation + ' ' + target;
        if (!lower.includes(part)) continue;
        const rest = lower.replace(part, '');
        if (/\b(?:by|beside|behind|near|under|against|next to|between|since|earlier|ago|always|usually)\b/u.test(rest)) continue;
        if (seen !== true && /\b(?:you (?:put|left|set|placed)|(?:saw|watched) you|where you)\b/u.test(
            rest.replace(/\b(?:i )?saw you (?:take|pick|grab)\b/gu, '').replace(/\b(?:didn['’]t (?:see|clock) |not )where you (?:dropped|put|set) it\b/gu, ''))) continue;
        return take.trim();
    }
    // The live placement remains usable even if both takes omit it.
    const where = relation.charAt(0).toUpperCase() + relation.slice(1) + ' the ' + target + '.';
    return seen === false && /\b(?:did I|have I)\b/iu.test(input)
        ? where + ' I missed you putting it there.' : where;
}
function chooseLine(reply, person, input, language, role) {
    const spoken = value => typeof value === 'string' ? value.trim() : '';
    const first = spoken(reply.quote), second = spoken(reply.spare);
    if (!second || second.length > 250 || input.includes(second) || isWritingNote(second)
        || /[{}<>\r\n]/u.test(second)) return first;
    if (!first || isWritingNote(first) || /[{}<>\r\n]/u.test(first)) return second;
    if (language !== 'en') return first;
    const witnessedPlacement = role.nearby?.length === 1 ? role.nearby[0].witnessedPlacement : undefined;
    const evidence = [role.introductionName, role.name, role.description, role.activity, input,
        ...(role.nearby || []).flatMap(item => [item.name, item.position, item.state]),
        ...(role.socialMemory?.facts || []), ...role.knowledge.map(k => k.text), ...role.topics.map(t => t.reply)].filter(Boolean).join(' ').toLowerCase();
    const evidenceWords = new Set(evidence.match(/[\p{L}\p{N}]+/gu));
    const basis = spoken(reply.basis).toLowerCase().match(/\p{L}{4,}/gu)?.filter(word => evidenceWords.has(word)) || [];
    function risk(quote) {
        const lower = quote.toLowerCase();
        const claims = lower.match(/\b(?:yesterday|tomorrow|tonight|morning|afternoon|evening|midnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|hours?|minutes?|weeks?|months?|years?|two|three|four|five|six|seven|eight|nine|ten|clerk|reeve|inspector|mayor|client|boss|invoice|signatures?|initials|deadline|date|page|letter|seal|contract|entry|evidence|instructions|office|key|lock|sample|witness|\d+)\b/gu) || [];
        let score = claims.filter(word => !evidenceWords.has(word)).length * 2;
        // Prefer the take that preserves the subject of an authored
        // consequence, especially when the player is asking about a third party.
        for (const [,subject,condition] of lower.matchAll(/\b(you|your name) (safe|anonymous|unnamed|hidden|protected)\b/gu)) {
            const topics = role.topics.map(t => t.reply.toLowerCase());
            if (!topics.some(text => text.includes(subject + ' ' + condition))
                && topics.some(text => new RegExp('\\b(?:the|a) [\\p{L}-]+ ' + condition + '\\b','u').test(text)))
                score += 4;
        }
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
            && !witnessedPlacement && role.knowledge.some(k => k.source === 'my_action')) score += 5;
        if (witnessedPlacement === false && /\b(?:you (?:put|left|set|placed)|i (?:saw|watched) you (?:put|set|place))\b/u.test(lower)) score += 6;
        if (witnessedPlacement !== undefined && /\bwhere\b/u.test(input.toLowerCase())) {
            const spot = role.nearby[0].position?.toLowerCase().split(' ').at(-1);
            if (spot && !lower.includes(spot) && !(spot === 'ground' && lower.includes('floor'))) score += 8;
        }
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

function sensoryRequest(...args) {
    return roomRequest(...args).request;
}

// Keep a straightforward arrival separate from the full scene prompt.
// Supply the player's phrasing, but no other rooms, hidden biographies,
// stale inventory, or descriptions of what an unchosen option would do.
function arrivalMessages(language, evidence) {
    const { narrativeVoice, currentLocationName, playerRequest, scene, presentPeople, earlierHere } = evidence;
    const frame = { place: currentLocationName, scene, narrativeVoice, playerRequest, earlierHere,
        people: presentPeople.slice(0,8).map(({name,description,activity}) => ({name,description,activity})),
        currentInteractables: evidence.currentInteractables.slice(0,12)
            .map(({id,name,state,visibleContents}) => ({id,name,state,visibleContents})) };
    return [{ role:'system', content:'The World Engine has confirmed your arrival. ' + language + ' ' + sceneCraft
        + ' Write one paragraph of 25 to 65 words. Use the rhythm and physical detail of playerRequest to choose what catches the eye or ear NOW, in place. The player is already there. The scene and visible people supply the only facts. Choose a concrete detail that matters to the player’s last line. Follow it through to a second, more precise observation. On a return visit, take the familiar for granted. Describe something changing only if the scene records that change. Leave movement, doors, object handling, entrances and dialogue to the game. Keep people as described. Skip the travel announcement, list of furnishings, routine smells and weather report. End on a detail already present in scene. Nobody says or offers anything. Keep any written words exactly as supplied.' },
        { role:'user', content:JSON.stringify(frame) }];
}
function unconfirmedAction(text) {
    return /\b(?:door|gate|lock|latch)\b(?:[^.!?\n]{0,30}\b(?:clicks?|swings?|slams?|snaps?|falls?|pulls?|pushes?|slides?))? (?:open|shut|closed)\b|\b(?:shuts?|closes?|opens?|locks?|unlocks?) (?:the |a )?(?:door|gate|lock|latch)\b|\b(?:hands?|passes|slides|gives|offers) you (?:a|an|the)\b/iu.test(text);
}
// Salvage an independent detail after a made-up door action. Require
// a fresh subject from the public scene and never splice around dialogue.
function arrivalPassage(prose, scene) {
    if (!unconfirmedAction(prose) || /["“”„«»]/u.test(prose)) return prose;
    const subjects = new Set(String(scene || '').toLowerCase().match(/\p{L}{4,}/gu) || []);
    return prose.split(/(?<=[.!?])\s+/u).filter(sentence =>
        !unconfirmedAction(sentence) && !/^(?:their|they|this|that|he|she|it|then|now|also)\b|\b(?:you|still|just)\b/iu.test(sentence)
        && (sentence.toLowerCase().match(/\p{L}{4,}/gu) || []).some(word => subjects.has(word))).join(' ');
}
function matchesPosition(prose, focus) {
    const lower = prose.toLowerCase();
    const position = focus.position?.toLowerCase();
    if (!position) return !/\b(?:rests?|sits?|lies?|stands?) (?:on|under|inside|at|beside)\b/u.test(lower);
    const [relation, ...target] = position.split(' ');
    const spot = target.join(' ').replace(/^the /u, '');
    const words = lower.replace(/\bonto\b/gu,'on').replace(/\binto\b/gu,'in')
        .replace(/[^\p{L}\p{N}'’\-]+/gu,' ');
    const targetWords = spot.replace(/[^\p{L}\p{N}'’\-]+/gu,' ').trim();
    return ['','the ','a ','an '].some(article => (' ' + words + ' ').includes(' ' + relation + ' ' + article + targetWords + ' '));
}

// An optional impression must agree with the end of a witnessed transfer.
// At pickup there is no evidence here for the old surface. A placement
// exposes the real spatial relation, including containers and undersides.
function matchesHandling(prose, handling) {
    const lower = prose.toLowerCase();
    const noun = handling.item.toLowerCase().split(/\s+/u).at(-1);
    if (!lower.includes(noun)) return false;
    if (handling.action === 'pickup') {
        // "Under the handle" can be a recorded flaw on the cup. Distinguish
        // that detail from an invented origin such as "from the counter".
        const detail = String(handling.detail || '').toLowerCase();
        const relation = /\b(?:from|off|out of|on|under|onto|beside|inside|into|back to)\s+(?:(?:an?|the|its|their)\s+)?[\p{L}-]+/giu;
        return !/\b(?:sets? down|puts? down|drops?|leaves?)\b/iu.test(prose)
            && !(lower.match(relation) || []).some(phrase => !detail.includes(phrase));
    }
    return !handling.position || matchesPosition(prose,handling);
}

function roomRequest(model, language, input, world, session, view, facts, action = '') {
    const redact = value => root.HordeWorldPlayerView.redactNarration(world, view, value);
    const describe = value => redact(line(value, 300));
    const evidence = {
        request: input, style: style(world, session), place: redact(view.locationName),
        ...(view.address?.length ? { inside: view.address.slice(-8).map(redact) } : {}),
        vehicle:root.HordeWorldTransport?.status(world,session)?.instruction,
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
    if (session.outfit) evidence.currentOutfit = describe(session.outfit);
    if (['wear', 'remove'].includes(action)) {
        // The engine log can include NPC actions on the same tick. Keep
        // those events in the log and focus this close-up on the garment.
        const change = { request: input.split('\n')[0], currentOutfit: evidence.currentOutfit,
            clothingResult: action === 'remove' ? 'Removed and retained, no longer worn.' : 'Now worn.' };
        return { request: { model, stream: false, temperature: 0.55, max_tokens: 120, messages: [
            { role: 'system', content: 'The World already resolved this clothing change. ' + language
                + ' Write one brief sentence about how the garment feels as it moves. Use present tense and only what the player can sense. End at the reported change. No surrounding scene, other people, invented materials, extra gestures or subsequent actions. Reply with that sentence alone.' },
            { role: 'user', content: JSON.stringify(change) }
        ] } };
    }
    if (action) {
        // A portrait is not a recurring action. In particular it cannot
        // spawn a prop in a new room when someone has walked there.
        evidence.people = evidence.people.map(({ label, visibleActivity }) => ({ label, visibleActivity }));
        if (facts.subject) {
            const item = facts.subject;
            evidence.focus = { name: describe(item.name), detail: describe(item.playerDescription
                || item.properties?.visibleDescription), ...(action === 'take' ? { position: 'now in your hand' } : {}) };
        }
        if (['take', 'place'].includes(action)) {
            // Give the narrator the actual point of contact only. Nearby
            // shelves and another person's possessions are not that place.
            evidence.people = [];
            evidence.objects = evidence.objects.filter(item => item.name === evidence.focus?.name);
            if (action === 'place' && evidence.focus && evidence.objects.length === 1)
                evidence.focus.position = evidence.objects[0].position;
            evidence.fixtures = [];
            evidence.scene = '';
            evidence.avoidRepeating = [];
        }
        if (action === 'wait' && facts.handling) {
            evidence.handling = Object.fromEntries(Object.entries(facts.handling)
                .filter(([, value]) => value).map(([field, value]) => [field, describe(value)]));
            evidence.request = 'Observe the confirmed transfer.';
            evidence.people = [];
            evidence.objects = [];
            evidence.fixtures = [];
            evidence.scene = '';
            evidence.avoidRepeating = [];
        }
        // Offer one real subject. A bag of unrelated nouns encourages
        // invented interactions between them, particularly during a look.
        if (action === 'look' || action === 'travel') {
            const placed = evidence.objects.find(item => item.position);
            const detail = placed || evidence.objects.find(item => item.detail)
                || evidence.fixtures.find(item => item.description);
            evidence.people = [];
            evidence.objects = [];
            evidence.fixtures = [];
            if (detail && (action === 'look' || placed)) {
                evidence.focus = detail;
                evidence.scene = '';
            }
        }
    }
    const door = action === 'transition' && facts.doors?.find(d => input.toLowerCase().includes(d.name.toLowerCase()));
    if (door) {
        evidence.focus = {name:door.name, state:door.current};
        evidence.people = [];
        evidence.fixtures = [];
        evidence.objects = [];
        evidence.scene = '';
    }
    if (facts.clock) evidence.clock = facts.clock;
    const craft = door
        ? 'One sentence from this side of the door about the handle or latch, consistent with its final state. The player stays here. Leave everything on the far side undescribed.'
        : evidence.handling
        ? 'Describe only the witnessed transfer in one sentence. Identify the actor by the supplied label. For a pickup, describe the object already in their hands. Omit the starting point. For placement, use the supplied position and exact spatial relation. Use one listed detail. Do not explain its history or add new lighting. No extra gestures, prop, sound, dialogue or explanation.'
        : action === 'take' && evidence.focus?.detail
        ? 'Give one close-up of the item already in hand. Use a single sentence with one specific physical detail from focus.detail. No new materials, person, sound, weather, origin or movement. Leave any conclusions to the player.'
        : action === 'place' && evidence.focus?.position
        ? 'Show the object at rest in one sentence. Name the object and its exact position from focus. Use one listed detail. Omit the person who placed it, movement, backstory and any other surface.'
        : evidence.focus && (action === 'look' || action === 'travel')
        ? 'Zoom in on focus. Name the object and its supplied position in ordinary prose. Use only its listed material, detail and surroundings. If position is blank, leave its support unspecified. A single sentence is enough. No other people, sounds, props, signs, damage, additions or invented history. Keep the object still.'
        : action === 'travel'
        ? 'Write a short arrival in close second person. The player has already arrived. Start with the one detail in scene that changes how this place feels or what is possible here. Carry it into a second, shorter sentence if that adds something. Use the style and vary the opening from avoidRepeating. Leave out the travel announcement, directions, summaries and inventory. Avoid familiar openings about rain, smells and air. Keep numbers, materials and signs exact. No new objects, people, lighting, weather or actions. Aim for 20–55 words.'
        : action && action !== 'look'
        ? 'The request is the actual result of a ' + action + ' action. Open on its physical consequence, close enough to feel it. Choose one precise detail specific to the object or place, in 15–45 words. The result is already printed below your paragraph. Do not restate it. Use only the supplied physical detail. No origin, age, imagined use, ownership, damage, weather or lighting. Freeze positions at the supplied end state. No further movement, dialogue, damage, clue, backstory or new prop. No roll call or list.'
        : quietCraft;
    const request = { model, stream: false, temperature: 0.55, max_tokens: 550,
        messages: [{ role: 'system', content: 'The World already resolved this observation. ' + language + ' '
            + craft + ' Write in present tense, strictly limited to the player’s senses. Leave their feelings and decisions open. Treat style as writing direction only. Use objects and fixtures for continuity. Portraits are appearance only. Do not invent the text of signs or documents. For a pickup start with the object already in hand. Render inventory names as ordinary prose. Reply with the finished paragraph alone, no markup.' },
            { role: 'user', content: JSON.stringify(evidence) }] };
    return { request, focus: evidence.focus };
}

// A silent look cannot change a fixture or act on the player's behalf.
// If the model appends a plot beat, keep the close-up before it. With no
// usable line, the authored public room remains available without a reroll.
function observation(raw, world, view, fallback = view.description) {
    const pov = root.HordeWorldPlayerView;
    const text = pov.quietPassage(raw).trim();
    const onset = /\b(?:meanwhile|unbeknownst|secretly|doesn['’]t know it yet|(?:he|she|they) (?:thinks?|knows?|hopes?|decides?|wants?|remembers?|wishes?)|you (?:decide|realize|remember|reach|step|walk|pick up|take|turn|wonder|think|feel compelled)|(?:clicks?|snaps?|swings?|slams?|slides?|falls?) (?:open|shut|closed)|(?:opens?|closes?|locks?|unlocks?|picks? up|puts? down|tucks?|slips?|feeds?) (?:the|a|an|his|her|their|it)\b)/iu;
    let kept = '';
    if (!isWritingNote(text) && !/[{}<>]/u.test(text)) {
        const seen = new Set();
        for (const sentence of text.split(/(?<=[.!?…])\s+/u)) {
            if (onset.test(sentence)) break;
            const key = sentence.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            kept += (kept ? ' ' : '') + sentence;
        }
    }
    return pov.redactNarration(world, view, kept || fallback);
}

const api = Object.freeze({ arrivalMessages, arrivalPassage, unconfirmedAction, isWritingNote, quietLook, quietCraft, sensoryRequest, roomRequest, matchesPosition, matchesHandling, observation, style, voice, direction, sceneCraft, speechCraft, speaker, conversation, addressedQuestion, asideQuestion, listeners, dialogueLine, dialogueDraft, displayReply });
root.HordeWorldNarration = api;
if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
