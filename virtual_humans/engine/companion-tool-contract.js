/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_______) {
function create(__hordeExtractPorts_______) {
function companionToolsFor(companion, localProvider = false, performanceOnly = false) {
    const tools = (0, __hordeExtractPorts_______.COMPANION_TOOLS).filter(tool => {
        const name = tool.function?.name;
        if (performanceOnly && name === 'commit_human_turn') return false;
        if (name === 'share_link' && !companion.webAccess) return false;
        if (name === 'send_photo' && !companion.allowPhotos) return false;
        if (name === 'send_voice_note' && !companion.allowVoiceNotes) return false;
        return true;
    });
    if (companion.webAccess && !localProvider) tools.push((0, __hordeExtractPorts_______.COMPANION_WEB_SEARCH_TOOL));
    return tools;
}

function normalizeCompanionEmbeddedToolValue(value) {
    if (Array.isArray(value)) return value.map((0, __hordeExtractPorts_______.normalizeCompanionEmbeddedToolValue));
    if (!isPlainObject(value)) return value;
    const keyMap = {
        valencechange: 'valence_change',
        arousalchange: 'arousal_change',
        moodlabel: 'mood_label',
        relationshipchange: 'relationship_change',
        trustchange: 'trust_change',
        warmthchange: 'warmth_change',
        attractionchange: 'attraction_change',
        resentmentchange: 'resentment_change',
        stabilitychange: 'stability_change',
        familiaritychange: 'familiarity_change',
        respectchange: 'respect_change',
        comfortchange: 'comfort_change',
        dependencechange: 'dependence_change',
        fearchange: 'fear_change',
        obligationchange: 'obligation_change',
        powerimbalancechange: 'power_imbalance_change',
        compatibilitychange: 'compatibility_change',
        emotionappraisal: 'emotion_appraisal',
        emotionchanges: 'emotion_changes',
        towardplayeremotions: 'toward_player_emotions',
        maskingchange: 'masking_change',
        delayedreactionminutes: 'delayed_reaction_minutes',
        emotionaltrigger: 'emotional_trigger',
        goalimpact: 'goal_impact',
        normviolation: 'norm_violation',
        socialsafety: 'social_safety',
        energychange: 'energy_change',
        stresschange: 'stress_change',
        socialneedchange: 'social_need_change',
        angerchange: 'anger_change',
        intoxicationchange: 'intoxication_change',
        desirechange: 'desire_change',
        sexualarousalchange: 'sexual_arousal_change',
        sexualfrustrationchange: 'sexual_frustration_change',
        intimacyoutcome: 'intimacy_outcome',
        sexualcooldownminutes: 'sexual_cooldown_minutes',
        cooloffminutes: 'cool_off_minutes',
        cooldownreason: 'cooldown_reason',
        voicenote: 'voice_note',
        relationshipevent: 'relationship_event',
        memorywrite: 'memory_write',
        personavisualmemory: 'persona_visual_memory',
        playermediamemory: 'player_media_memory',
        socialpost: 'social_post',
        conversationgoal: 'conversation_goal',
        playermodelupdates: 'player_model_updates',
        boundaryupdates: 'boundary_updates',
        truthupdates: 'truth_updates',
        toldplayer: 'told_player',
        coverstory: 'cover_story',
        discoveryrisk: 'discovery_risk',
        emotionalcost: 'emotional_cost',
        lifeevent: 'life_event',
        lifestate: 'life_state',
        locationdetail: 'location_detail',
        temporarysituation: 'temporary_situation',
        placelabel: 'place_label',
        withnames: 'with_names',
        durationminutes: 'duration_minutes',
        dueinminutes: 'due_in_minutes',
        mediatype: 'media_type'
    };
    const normalized = {};
    Object.entries(value).forEach(([key, nested]) => {
        const compact = String(key).replace(/[^a-z0-9]/gi, '').toLowerCase();
        normalized[keyMap[compact] || key] = (0, __hordeExtractPorts_______.normalizeCompanionEmbeddedToolValue)(nested);
    });
    return normalized;
}

function extractCompanionEmbeddedToolCalls(rawText) {
    const source = String(rawText || '');
    const calls = [];
    let visibleText = '';
    let cursor = 0;
    const startPattern = /<(?:uncensored[_-]?)?tool[_-]?call>/gi;
    let start;
    while ((start = startPattern.exec(source))) {
        visibleText += source.slice(cursor, start.index);
        const bodyStart = startPattern.lastIndex;
        const endPattern = /<\/(?:uncensored[_-]?)?tool[_-]?call>/gi;
        endPattern.lastIndex = bodyStart;
        const end = endPattern.exec(source);
        const bodyEnd = end ? end.index : source.length;
        const body = source.slice(bodyStart, bodyEnd).trim();
        cursor = end ? endPattern.lastIndex : source.length;
        startPattern.lastIndex = cursor;

        const firstArg = body.search(/<arg[_-]?key>/i);
        const rawName = (firstArg >= 0 ? body.slice(0, firstArg) : body)
            .replace(/<[^>]+>/g, '').trim();
        const compactName = rawName.replace(/[^a-z0-9]/gi, '').toLowerCase();
        const toolNames = {
            commithumanturn: 'commit_human_turn',
            companionstate: 'companion_state',
            sendphoto: 'send_photo',
            sendvoicenote: 'send_voice_note',
            sharelink: 'share_link',
            publishsocialpost: 'publish_social_post'
        };
        const name = toolNames[compactName];
        if (!name) continue;

        const args = {};
        const pairPattern = /<arg[_-]?key>([\s\S]*?)<\/arg[_-]?key>\s*<arg[_-]?value>([\s\S]*?)<\/arg[_-]?value>/gi;
        let pair;
        while ((pair = pairPattern.exec(body))) {
            const rawKey = pair[1].replace(/<[^>]+>/g, '').trim();
            const compactKey = rawKey.replace(/[^a-z0-9]/gi, '').toLowerCase();
            const topLevelKeys = {
                voicenote: 'voice_note',
                relationshipevent: 'relationship_event',
                memorywrite: 'memory_write',
                personavisualmemory: 'persona_visual_memory',
                playermediamemory: 'player_media_memory',
                socialpost: 'social_post',
                lifeevent: 'life_event',
                lifestate: 'life_state',
                dueinminutes: 'due_in_minutes',
                mediatype: 'media_type',
                capturetype: 'capture_type'
            };
            const key = topLevelKeys[compactKey] || rawKey;
            const rawValue = pair[2].trim();
            const parsed = (0, __hordeExtractPorts_______.safeParseJSONRepair)(rawValue);
            args[key] = (0, __hordeExtractPorts_______.normalizeCompanionEmbeddedToolValue)(parsed === null ? rawValue : parsed);
        }
        calls.push({
            id: livingId('vh_embedded_tool', `${name}|${body}|${calls.length}`),
            type: 'function',
            function: { name, arguments: JSON.stringify(args) }
        });
    }
    visibleText += source.slice(cursor);
    const danglingProtocol = visibleText.search(/<\/?(?:uncensored[_-]?)?tool[_-]?call>|<\/?arg[_-]?(?:key|value)>/i);
    if (danglingProtocol >= 0) visibleText = visibleText.slice(0, danglingProtocol);
    return { visibleText: (0, __hordeExtractPorts_______.quarantineCompanionProtocolText)(visibleText), toolCalls: calls };
}

function companionProtocolLeakDetected(rawText) {
    const source = String(rawText || '');
    if (!source) return false;
    const parsed = (0, __hordeExtractPorts_______.safeParseJSONRepair)(source.replace(/^```(?:json)?\s*|\s*```$/gi, ''));
    if ((0, __hordeExtractPorts_______.companionStructuredProtocolPayload)(parsed)) return true;
    return /<\/?(?:uncensored[_-]?)?tool[_-]?call\b|<\/?arg[_-]?(?:key|value)\b|<\/?(?:invoke|function_call)\b|<\/?parameter\s+name\s*=|&lt;\/?(?:invoke|function_call|parameter)\b/i.test(source)
        || /\b(?:commit_?human_?turn|commithumanturn|companion_?state)\s*\(/i.test(source)
        || /\b(?:episode_?updates|truth_?updates|intention_?updates|boundary_?updates|player_?model_?updates|emotion_?appraisal|valence_?change|relationship_?change|memory_?write|life_?state|conversation_?goal|companion_?state)\b\s*(?:=|:)/i.test(source);
}

function companionStructuredProtocolPayload(value, depth = 0) {
    if (depth > 5 || value == null) return false;
    if (Array.isArray(value)) return value.some(item => (0, __hordeExtractPorts_______.companionStructuredProtocolPayload)(item, depth + 1));
    if (!isPlainObject(value)) return false;
    const privateKeys = new Set([
        'companionstate', 'commithumanturn', 'conversationgoal', 'emotionappraisal',
        'emotionchanges', 'towardplayeremotions', 'valencechange', 'arousalchange',
        'relationshipchange', 'trustchange', 'warmthchange', 'attractionchange',
        'resentmentchange', 'stabilitychange', 'familiaritychange', 'respectchange',
        'comfortchange', 'dependencechange', 'fearchange', 'obligationchange',
        'powerimbalancechange', 'compatibilitychange', 'memorywrite', 'lifestate',
        'episodeupdates', 'truthupdates', 'intentionupdates', 'boundaryupdates',
        'playermodelupdates', 'delayedreactionminutes', 'sexualarousalchange'
    ]);
    return Object.entries(value).some(([key, nested]) => {
        const compact = String(key).replace(/[^a-z0-9]/gi, '').toLowerCase();
        return privateKeys.has(compact) || (0, __hordeExtractPorts_______.companionStructuredProtocolPayload)(nested, depth + 1);
    });
}

function companionStructuredVisibleReply(value) {
    if (!isPlainObject(value)) return '';
    for (const key of ['visible_reply', 'visibleReply', 'reply', 'response', 'message', 'content', 'text']) {
        const candidate = value[key];
        if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
        if (Array.isArray(candidate) && candidate.length && candidate.every(item => typeof item === 'string')) {
            return candidate.map(item => item.trim()).filter(Boolean).join('\n\n');
        }
    }
    return '';
}

function quarantineCompanionProtocolText(rawText) {
    let source = VHConversationEngine.stripPrivateChannels(rawText)
        .replace(/(?:\[you sent this[^\]]*\]\s*){1,}/gi, '')
        .replace(/(?:\[player sent this[^\]]*\]\s*){1,}/gi, '');
    const unfenced = source.replace(/^```(?:json)?\s*|\s*```$/gi, '');
    const objectPayload = (0, __hordeExtractPorts_______.safeParseJSONRepair)(unfenced);
    if ((0, __hordeExtractPorts_______.companionStructuredProtocolPayload)(objectPayload)) {
        source = (0, __hordeExtractPorts_______.companionStructuredVisibleReply)(objectPayload);
    }
    // Some local chat templates serialize tool calls as
    // <invoke><parameter name="…"> rather than OpenAI tool_calls. Complete
    // envelopes can be removed without losing prose that follows them.
    source = source
        .replace(/<(?:invoke|function_call)\b[^>]*>[\s\S]*?<\/(?:invoke|function_call)>/gi, ' ')
        .replace(/&lt;(?:invoke|function_call)\b[\s\S]*?&lt;\/(?:invoke|function_call)&gt;/gi, ' ');
    const bareEnvelope = source.search(/<\/?(?:invoke|function_call)\b|&lt;\/?(?:invoke|function_call)\b/i);
    if (bareEnvelope >= 0) source = source.slice(0, bareEnvelope);
    const marker = /\b(?:commit_?human_?turn|commithumanturn|companion_?state|send_?photo|send_?voice_?note|publish_?social_?post)\s*\(/ig;
    let match;
    let guard = 0;
    while ((match = marker.exec(source)) && guard++ < 12) {
        let depth = 0;
        let quote = '';
        let escaped = false;
        let end = -1;
        for (let index = source.indexOf('(', match.index); index < source.length; index += 1) {
            const char = source[index];
            if (escaped) { escaped = false; continue; }
            if (quote && char === '\\') { escaped = true; continue; }
            if (char === '"' || char === "'") {
                if (!quote) quote = char;
                else if (quote === char) quote = '';
                continue;
            }
            if (quote) continue;
            if (char === '(') depth += 1;
            if (char === ')' && --depth === 0) { end = index + 1; break; }
        }
        // If the model truncated inside the private call, discard from the
        // marker onward. Otherwise join any genuine visible suffix back on.
        source = `${source.slice(0, match.index)} ${end < 0 ? '' : source.slice(end)}`;
        marker.lastIndex = 0;
    }
    // A bare parameter means the provider omitted or truncated the enclosing
    // invocation. Nothing from that marker onward is player-visible content.
    const bareParameter = source.search(/<\/?parameter\s+name\s*=|&lt;\/?parameter\s+name\s*=/i);
    if (bareParameter >= 0) source = source.slice(0, bareParameter);
    const dangling = source.search(/\b(?:episode_?updates|truth_?updates|intention_?updates|boundary_?updates|player_?model_?updates|valence_?change|relationship_?change|memory_?write|life_?state|emotion_?appraisal)\s*(?:=|:)/i);
    if (dangling >= 0) source = source.slice(0, dangling);
    return source.replace(/\s{2,}/g, ' ').trim();
}

function companionVisibleReplyLimit(text, companion) {
    // Token limits belong to the provider request. Character counts cannot
    // reliably measure tokens and must never silently destroy delivered text.
    return String(text || '').trim();
}

function companionProviderOutputBudget(companion) {
    const visible = Math.max(128, Number(companion?.maxTokens) || 1000);
    // The state receipt is private engine output and must not consume the
    // author's visible reply allowance. Thinking models also need headroom.
    const reserve = companion?.reasoning ? 1800 : companion?.separatedCognition !== false ? 400 : 1000;
    const effectiveModel = String(companion?.model || (0, __hordeExtractPorts_______.state).globalSettings.defaultModel || '').trim();
    const catalogModel = Array.isArray((0, __hordeExtractPorts_______.companionTextModelCatalog))
        ? (0, __hordeExtractPorts_______.companionTextModelCatalog).find(item => item.id === effectiveModel)
        : null;
    const physicalLimit = Math.max(256, Number(catalogModel?.maxOutput) || 32768);
    // Reasoning models may spend the entire short-turn budget on internal reasoning.
    const overhead = ['aion-labs/aion-2.0', 'deepseek/deepseek-v4-flash'].includes(effectiveModel.split(':')[0]) ? Math.max(reserve, 2400) : reserve;
    return Math.min(physicalLimit, visible + overhead);
}

function companionRequestTimeoutMs(companion, repair = false) {
    if (repair) return 180000;
    return companion?.reasoning ? 10 * 60 * 1000 : 3 * 60 * 1000;
}

async function fetchCompanionCompletion(url, init, companion, repair = false) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), (0, __hordeExtractPorts_______.companionRequestTimeoutMs)(companion, repair));
    try {
        return await fetch(url, { ...init, signal: controller.signal });
    } catch (error) {
        if (error?.name === 'AbortError') {
            throw new Error(!repair && companion?.reasoning
                ? 'The thinking model exceeded the 10-minute generation window. Try lower reasoning effort or a faster model.'
                : 'The model did not respond within 3 minutes. Try again or choose a faster model.');
        }
        throw error;
    } finally {
        clearTimeout(timeout);
    }
}

function extractCompanionToolCalls(toolCalls) {
    const calls = Array.isArray(toolCalls) ? toolCalls : [];
    const parse = (raw) => {
        try { return JSON.parse(raw || '{}'); }
        catch (error) { return (0, __hordeExtractPorts_______.safeParseJSONRepair)(raw); }
    };
    const commitCall = calls.find(call => call.function?.name === 'commit_human_turn');
    const stateCall = calls.find(call => call.function?.name === 'companion_state');
    const photoCall = calls.find(call => call.function?.name === 'send_photo');
    const voiceCall = calls.find(call => call.function?.name === 'send_voice_note');
    const linkCall = calls.find(call => call.function?.name === 'share_link');
    const commit = commitCall ? parse(commitCall.function.arguments) : null;
    const committedPhoto = commit?.photo?.decision === 'send' ? commit.photo : null;
    const committedVoice = commit?.voice_note?.decision === 'send' ? commit.voice_note : null;
    return {
        commit,
        state: commit?.state || (stateCall ? parse(stateCall.function.arguments) : null),
        photo: committedPhoto || (photoCall ? parse(photoCall.function.arguments) : null),
        voice: committedVoice || (voiceCall ? parse(voiceCall.function.arguments) : null),
        link: linkCall ? parse(linkCall.function.arguments) : null
    };
}

function companionHasDeliverableReply(replyText, actions, companion, links = []) {
    if (String(replyText || '').trim()) return true;
    if (Array.isArray(links) && links.length) return true;
    if (/^https?:\/\//i.test(String(actions?.link?.url || ''))) return true;
    if (companion?.allowVoiceNotes && String(actions?.voice?.text || '').trim()) return true;
    if (companion?.allowPhotos && String(actions?.photo?.scene || '').trim()) return true;
    return false;
}
return { companionToolsFor, normalizeCompanionEmbeddedToolValue, extractCompanionEmbeddedToolCalls, companionProtocolLeakDetected, companionStructuredProtocolPayload, companionStructuredVisibleReply, quarantineCompanionProtocolText, companionVisibleReplyLimit, companionProviderOutputBudget, companionRequestTimeoutMs, fetchCompanionCompletion, extractCompanionToolCalls, companionHasDeliverableReply };
}
__hordeExtractRoot_______.HordeCompanionToolContract = { create };
})(globalThis);
