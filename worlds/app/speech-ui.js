/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_____) {
function create(__hordeExtractPorts_____) {
function stopWorldSpeech() {
    const run = (0, __hordeExtractPorts_____.worldSpeechRun);
    if (!run) return;
    __hordeExtractPorts_____.worldSpeechRun = null;
    run.controller.abort();
    run.audio?.pause();
    if (run.button?.isConnected) run.button.textContent = run.buttonLabel;
}

function worldSpeechPlainText(text) {
    return String(text || '')
        .replace(/\[(?:ENGINE FALLBACK|SYSTEM:[^\]]*)\]/gi, ' ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/<[^>]*>/g, ' ')
        .replace(/[*_`#]+/g, '')
        .replace(/\s+/g, ' ').trim();
}

function worldSpeechChunks(text) {
    const chunks = [];
    let remaining = (0, __hordeExtractPorts_____.worldSpeechPlainText)(text);
    while (remaining.length > 950) {
        const prefix = remaining.slice(0,950);
        const cut = Math.max(prefix.lastIndexOf('. '),prefix.lastIndexOf('! '),
            prefix.lastIndexOf('? '),prefix.lastIndexOf(' '));
        const end = cut >= 480 ? cut + 1 : 950;
        chunks.push(remaining.slice(0,end).trim());
        remaining = remaining.slice(end).trimStart();
    }
    if (remaining) chunks.push(remaining);
    return chunks;
}

function worldMingEmotion(speaker, text) {
    const evidence = [String(text || ''), ...(Array.isArray(speaker?.conditions)
        ? speaker.conditions.map(item => typeof item === 'string' ? item : item?.name || '') : [])]
        .join(' ').toLowerCase();
    if (/\b(angry|furious|rage|wütend|zornig)\b/.test(evidence)) return '愤怒';
    if (/\b(sad|grief|crying|traurig|weint)\b/.test(evidence)) return '悲伤';
    if (/\b(afraid|terrified|scared|ängstlich|fürchtet)\b/.test(evidence)) return '恐惧';
    if (/\b(happy|delighted|joyful|fröhlich|glücklich)\b/.test(evidence)) return '高兴';
    if (/\b(surprised|astonished|überrascht)\b/.test(evidence)) return '惊讶';
    return '中性';
}

function worldSpeechParts(world,text,speechAttributions = [], playerView = null) {
    const provider = (0, __hordeExtractPorts_____.state).globalSettings.ttsProvider;
    if (provider === 'none') return [];
    const publicName = speaker => playerView
        ? playerView.names.get(speaker.id) || speaker.playerLabel || 'An unfamiliar person' : speaker.name;
    const audible = speechAttributions.filter(item => !Array.isArray(item?.listeners) || item.speaker === 'player' || item.listeners.includes('player'));
    if (playerView) text = globalThis.HordeWorldPlayerView.audibleNarration(text, speechAttributions);
    const segments = (0, __hordeExtractPorts_____.worldNarrativeSegments)(world,text,audible);
    if (provider === 'local') return segments
        .filter(segment => segment.kind === 'dialogue' && segment.speaker && segment.confirmed)
        .flatMap(segment => {
            const profile = (0, __hordeExtractPorts_____.worldLocalTTS).getProfileFor(segment.speaker);
            return profile ? (0, __hordeExtractPorts_____.worldSpeechChunks)(segment.text).map(chunk => ({
                text:chunk,profile,label:publicName(segment.speaker),kind:'dialogue',
                speakerId:segment.speaker.id
            })) : [];
        });
    if (provider === 'ming') return segments
        .filter(segment => segment.kind === 'dialogue' && segment.speaker && segment.confirmed)
        .flatMap(segment => {
            const profile = window.HordeMing?.getProfileFor(segment.speaker)
                || {engine:'ming',model:(0, __hordeExtractPorts_____.state).globalSettings.mingModel || '0.5b',
                    mode:'emotion',emotion:(0, __hordeExtractPorts_____.worldMingEmotion)(segment.speaker,segment.text)};
            return profile ? (0, __hordeExtractPorts_____.worldSpeechChunks)(segment.text).map(chunk => ({
                text:chunk,profile,label:publicName(segment.speaker),kind:'dialogue',
                speakerId:segment.speaker.id
            })) : [];
        });
    if (!window.HordeKokoro) return [];
    return segments
        .filter(segment => segment.kind !== 'dialogue' || segment.confirmed).flatMap(segment => {
        const profile = segment.kind === 'dialogue'
            ? window.HordeKokoro.getWorldTurnProfileFor(segment.speaker,world)
            : window.HordeKokoro.getNarratorProfile(world);
        const spoken = playerView && segment.kind === 'narration'
            ? globalThis.HordeWorldPlayerView.redactNarration(world, playerView, segment.text) : segment.text;
        return profile ? (0, __hordeExtractPorts_____.worldSpeechChunks)(spoken).map(chunk => ({
            text:chunk, profile, label:segment.kind === 'dialogue'
                ? publicName(segment.speaker) : 'Narrator', kind:segment.kind, speakerId:segment.speaker?.id || ''
        })) : [];
    });
}

function worldPlayerSpeechParts(world,sess,message) {
    if (!message || !window.HordeKokoro || (0, __hordeExtractPorts_____.state).globalSettings.ttsProvider !== 'kokoro') return [];
    const worldPerson = (world?.entities || []).find(item => item.id === sess?.playerEntityId && item.type === 'npc');
    const persona = (0, __hordeExtractPorts_____.getTimelinePersona)(sess);
    const player = {id:`player:${worldPerson?.id || persona?.id || 'default'}`,
        name:worldPerson?.name || persona?.name || 'Player',
        persona:[persona?.pronouns,persona?.text].filter(Boolean).join('. '),
        voice_profile:worldPerson?.voice_profile || persona?.voice_profile,
        voice_source:worldPerson?.voice_source || 'custom'};
    const narratorProfile = window.HordeKokoro.getNarratorProfile(world);
    const playerProfile = window.HordeKokoro.getWorldTurnProfileFor(player,world);
    const take = message.currentVersion ?? (message.versions?.length || 1) - 1;
    const text = String(message.versions?.[take] || message.text || '');
    const parts = [];
    const append = (segment,profile,kind) => {
        if (!profile) return;
        (0, __hordeExtractPorts_____.worldSpeechChunks)(segment).forEach(chunk => parts.push({text:chunk,profile,
            label:kind === 'player' ? player.name : 'Narrator',kind,
            speakerId:kind === 'player' ? player.id : ''}));
    };
    const quotes = /“([^”\n]+)”|"([^"\n]+)"/g;
    let cursor = 0;
    for (const match of text.matchAll(quotes)) {
        append(text.slice(cursor,match.index),narratorProfile,'narration');
        append(match[1] ?? match[2] ?? '',playerProfile,'player');
        cursor = match.index + match[0].length;
    }
    append(text.slice(cursor),narratorProfile,'narration');
    return parts;
}

function worldTurnSpeechParts(world,sess,message,replyIndex) {
    if (message?.role !== 'dm') return [];
    const index = Number.isInteger(replyIndex) ? replyIndex : sess?.history?.indexOf(message);
    const playerAction = (0, __hordeExtractPorts_____.worldPlayerMessageForReply)(sess,index);
    const take = message.currentVersion ?? (message.versions?.length || 1) - 1;
    const reply = message.versions?.[take] || message.text;
    const playerView = globalThis.HordeWorldPlayerView?.project(world,sess,{beforeMessage:message,includeMessage:true});
    return [...(0, __hordeExtractPorts_____.worldPlayerSpeechParts)(world,sess,playerAction),
        ...(0, __hordeExtractPorts_____.worldSpeechParts)(world,reply,message.speechAttributions || [],playerView)];
}

async function playWorldSpeechParts(parts,worldId,sessionId,button = null) {
    const provider = (0, __hordeExtractPorts_____.state).globalSettings.ttsProvider;
    if (!parts.length || provider === 'none') return;
    const speech = provider === 'ming' ? window.HordeMing
        : provider === 'local' ? (0, __hordeExtractPorts_____.worldLocalTTS) : window.HordeKokoro;
    if (!speech) return;
    if ((0, __hordeExtractPorts_____.state).globalSettings.worldAudioMuted === true) {
        if (button) (0, __hordeExtractPorts_____.showToast)('Unmute world sounds to play voices.', 'info');
        return;
    }
    if ((0, __hordeExtractPorts_____.worldSpeechRun)?.button === button && button) { (0, __hordeExtractPorts_____.stopWorldSpeech)(); return; }
    (0, __hordeExtractPorts_____.stopWorldSpeech)();
    const run = {worldId,sessionId,controller:new AbortController(),audio:null,
        button,buttonLabel:button?.textContent || ''};
    __hordeExtractPorts_____.worldSpeechRun = run;
    if (button) button.textContent = '■ Stop voice';
    const current = () => (0, __hordeExtractPorts_____.worldSpeechRun) === run && !run.controller.signal.aborted
        && (0, __hordeExtractPorts_____.state).view === 'worldPlay' && (0, __hordeExtractPorts_____.state).activeWorldId === worldId
        && (0, __hordeExtractPorts_____.getCurrentWorldSession)()?.id === sessionId && (0, __hordeExtractPorts_____.state).globalSettings.worldAudioMuted !== true
        && (0, __hordeExtractPorts_____.state).globalSettings.ttsProvider === provider;
    try {
        for (const part of parts) {
            if (!current()) break;
            const audio = await speech.play(part.text,part.profile,
                {signal:run.controller.signal,worldId});
            if (!current()) { audio.pause(); break; }
            run.audio = audio;
            await new Promise(resolve => {
                if (audio.ended) return resolve();
                const done = () => {
                    audio.removeEventListener('ended',done);
                    audio.removeEventListener('error',done);
                    run.controller.signal.removeEventListener('abort',done);
                    resolve();
                };
                audio.addEventListener('ended',done,{once:true});
                audio.addEventListener('error',done,{once:true});
                run.controller.signal.addEventListener('abort',done,{once:true});
            });
            run.audio = null;
        }
    } catch (error) {
        if (error.name !== 'AbortError' && current()) {
            (0, __hordeExtractPorts_____.showToast)(error.name === 'NotAllowedError'
                ? 'Autoplay was blocked. Click a voice button to enable speech.'
                : `${provider === 'ming' ? 'Ming' : 'Kokoro'} speech failed: ${error.message}`, 'error');
        }
    } finally {
        if ((0, __hordeExtractPorts_____.worldSpeechRun) === run) __hordeExtractPorts_____.worldSpeechRun = null;
        if (button?.isConnected) button.textContent = run.buttonLabel;
    }
}
return { stopWorldSpeech, worldSpeechPlainText, worldSpeechChunks, worldMingEmotion, worldSpeechParts, worldPlayerSpeechParts, worldTurnSpeechParts, playWorldSpeechParts };
}
__hordeExtractRoot_____.HordeWorldSpeechUi = { create };
})(globalThis);
