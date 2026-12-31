/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____) {
function create(__hordeExtractPorts____) {
function worldSpeakerAliases(world) {
    const npcs = (world?.entities || []).filter(entity => entity?.type === 'npc' || !entity?.type);
    const firstNameCounts = new Map();
    npcs.forEach(entity => {
        const first = String(entity.name || '').trim().split(/\s+/)[0].toLowerCase();
        if (first) firstNameCounts.set(first, (firstNameCounts.get(first) || 0) + 1);
    });
    const aliases = [];
    npcs.forEach(entity => {
        const full = String(entity.name || '').trim();
        if (!full) return;
        aliases.push({ entity, value: full, specificity: 2 });
        const first = full.split(/\s+/)[0];
        if (first.length >= 2 && firstNameCounts.get(first.toLowerCase()) === 1 && first.toLowerCase() !== full.toLowerCase()) {
            aliases.push({ entity, value: first, specificity: 1 });
        }
    });
    return aliases.sort((a, b) => b.value.length - a.value.length || b.specificity - a.specificity);
}

function maskWorldQuotedText(text) {
    return String(text || '').replace(/“[^”\n]*”|"[^"\n]*"/g, match => ' '.repeat(match.length));
}

function worldNpcMentions(world, text, { ignoreDialogue = false } = {}) {
    const source = ignoreDialogue ? (0, __hordeExtractPorts____.maskWorldQuotedText)(text) : String(text || '');
    const mentions = [];
    (0, __hordeExtractPorts____.worldSpeakerAliases)(world).forEach(alias => {
        const escaped = alias.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        for (const match of source.matchAll(new RegExp(`\\b${escaped}(?:'s|’s)?\\b`, 'gi'))) {
            mentions.push({
                entity: alias.entity,
                index: match.index || 0,
                end: (match.index || 0) + match[0].length,
                specificity: alias.specificity
            });
        }
    });
    const deduped = new Map();
    mentions.forEach(mention => {
        const key = `${mention.entity.id}:${mention.index}`;
        const previous = deduped.get(key);
        if (!previous || mention.specificity > previous.specificity) deduped.set(key, mention);
    });
    return [...deduped.values()].sort((a, b) => a.index - b.index || b.specificity - a.specificity);
}

function worldNarrativeFocus(world, prose, current = null) {
    const source = (0, __hordeExtractPorts____.maskWorldQuotedText)(prose).trim();
    if (!source) return current;
    const aliases = (0, __hordeExtractPorts____.worldSpeakerAliases)(world);
    const clauses = source.split(/(?:[.!?]\s+|\n+|;\s+)/).filter(Boolean);
    for (const clause of clauses) {
        let explicit = null;
        for (const alias of aliases) {
            const escaped = alias.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Prefer a grammatical subject or an explicit speech tag. A name
            // merely mentioned as an object must not steal the next quote.
            const subject = new RegExp(`^\\s*(?:then\\s+|and\\s+|but\\s+)?${escaped}(?:'s|’s)?\\b`, 'i');
            const speech = new RegExp(`\\b${escaped}\\b.{0,48}?\\b(?:${(0, __hordeExtractPorts____.WORLD_SPEECH_VERBS)})\\b`, 'i');
            if (subject.test(clause) || speech.test(clause)) {
                explicit = alias.entity;
                break;
            }
        }
        if (explicit) current = explicit;
    }
    if (current) return current;
    const mentions = (0, __hordeExtractPorts____.worldNpcMentions)(world, source, { ignoreDialogue: true });
    const unique = [...new Set(mentions.map(mention => mention.entity.id))];
    return unique.length === 1 ? mentions[mentions.length - 1].entity : null;
}

function worldDialogueSpeaker(world, paragraph, quoteStart, quoteEnd, currentFocus = null) {
    if (!world || !paragraph) return null;
    const masked = (0, __hordeExtractPorts____.maskWorldQuotedText)(paragraph);
    const before = masked.slice(Math.max(0, quoteStart - 420), quoteStart);
    const after = masked.slice(quoteEnd, Math.min(masked.length, quoteEnd + 220));
    const aliases = (0, __hordeExtractPorts____.worldSpeakerAliases)(world);
    for (const alias of aliases) {
        const escaped = alias.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const afterTag = new RegExp(`^\\s*[,—–-]?\\s*${escaped}\\s+(?:${(0, __hordeExtractPorts____.WORLD_SPEECH_VERBS)})\\b`, 'i');
        const beforeTag = new RegExp(`(?:\\b${escaped}\\b\\s*(?:${(0, __hordeExtractPorts____.WORLD_SPEECH_VERBS)})?\\s*[,—–:-]?\\s*)$`, 'i');
        if (afterTag.test(after) || beforeTag.test(before)) return alias.entity;
    }
    const focused = (0, __hordeExtractPorts____.worldNarrativeFocus)(world, before, currentFocus);
    const pronounTag = /^\s*[,—–-]?\s*(?:he|she|they)\s+(?:says?|asks?|replies?|answers?|murmurs?|whispers?|shouts?|calls?|adds?|continues?|snaps?|laughs?|yells?|grunts?|mutters?|notes?|insists?|warns?|offers?|admits?|remarks?)\b/i.test(after);
    if (pronounTag && focused) return focused;
    const precedingPronounTag = /\b(?:he|she|they)\s+(?:says?|asks?|replies?|answers?|murmurs?|whispers?|shouts?|calls?|adds?|continues?|snaps?|laughs?|yells?|grunts?|mutters?|notes?|insists?|warns?|offers?|admits?|remarks?)[^.!?]{0,100}[.!?]?\s*$/i.test(before);
    if (precedingPronounTag && focused) return focused;
    const nearby = (0, __hordeExtractPorts____.worldNpcMentions)(world, `${before.slice(-180)} ${after.slice(0, 120)}`, { ignoreDialogue: true });
    const unique = [...new Set(nearby.map(mention => mention.entity.id))];
    return unique.length === 1 ? nearby[nearby.length - 1].entity : null;
}

function renderWorldDialogueCard(world, speaker, dialogue, className = 'world-npc-dialogue') {
    const portrait = (0, __hordeExtractPorts____.worldMediaSource)(world, speaker?.visuals?.portraitAssetId);
    const initials = String(speaker?.name || '?').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
    const color = (0, __hordeExtractPorts____.cssColor)(speaker?.visuals?.dialogueColor || 'var(--accent)');
    return `<div class="${className}" data-speaker-id="${(0, __hordeExtractPorts____.escapeHTML)(speaker?.id || '')}" style="--speaker-color:${color}">
        <span class="world-npc-dialogue-avatar" style="${portrait ? `background-image:url('${(0, __hordeExtractPorts____.cssUrl)(portrait)}')` : ''}">${portrait ? '' : (0, __hordeExtractPorts____.escapeHTML)(initials)}</span>
        <span class="world-npc-dialogue-copy"><strong>${(0, __hordeExtractPorts____.escapeHTML)(speaker?.name || 'Unknown')}</strong><span>${(0, __hordeExtractPorts____.parseHordeMarkdown)(dialogue)}</span></span>
    </div>`;
}

function worldNarrativeSegments(world, text, speechAttributions = []) {
    const source = String(text || '');
    if (!source) return [];
    if (!world) return [{kind:'narration',text:source}];
    const paragraphs = source.split(/\n{2,}/);
    const quotePattern = /“([^”\n]+)”|"([^"\n]+)"/g;
    let carriedSpeaker = null;
    let carryAge = 99;
    const segments = [];
    const usedSpeech = new Set();
    paragraphs.forEach(paragraph => {
        const hasStructuredSpeech = speechAttributions.length > 0;
        const passageMatches = speechAttributions.flatMap((record, index) =>
            !usedSpeech.has(index) && String(record?.statement || '').trim() === paragraph.trim()
                ? [{ record, index }] : []);
        const passageSpeakerIds = [...new Set(passageMatches.map(match => match.record.speaker))];
        const passageSpeaker = passageSpeakerIds.length === 1
            ? (world.entities || []).find(entity => entity.id === passageSpeakerIds[0]) || null : null;
        passageMatches.forEach(match => usedSpeech.add(match.index));
        const screenplay = /^\s*(?:\*\*)?([^:*\n]{2,60})(?:\*\*)?:\s+([\s\S]+)$/.exec(paragraph);
        if (screenplay) {
            const label = screenplay[1].trim().toLowerCase();
            const matchingAliases = (0, __hordeExtractPorts____.worldSpeakerAliases)(world).filter(alias => alias.value.toLowerCase() === label);
            const speaker = hasStructuredSpeech ? passageSpeaker
                : matchingAliases.length === 1 ? matchingAliases[0].entity : null;
            if (speaker) {
                carriedSpeaker = speaker;
                carryAge = 0;
                segments.push({kind:'dialogue',speaker,text:screenplay[2],confirmed:hasStructuredSpeech});
                return;
            }
        }

        const matches = [...paragraph.matchAll(quotePattern)];
        if (!matches.length) {
            const nextFocus = (0, __hordeExtractPorts____.worldNarrativeFocus)(world, paragraph, carriedSpeaker);
            if (nextFocus) {
                carriedSpeaker = nextFocus;
                carryAge = 0;
            } else {
                carryAge++;
                if (carryAge > 2) carriedSpeaker = null;
            }
            segments.push({kind:'narration',text:paragraph});
            return;
        }

        let cursor = 0;
        matches.forEach(match => {
            const start = match.index || 0;
            const end = start + match[0].length;
            const lead = paragraph.slice(cursor, start);
            const leadFocus = (0, __hordeExtractPorts____.worldNarrativeFocus)(world, lead, carriedSpeaker);
            if (leadFocus) carriedSpeaker = leadFocus;
            if (lead.trim()) segments.push({kind:'narration',text:lead});
            const spokenText = (match[1] ?? match[2] ?? '').trim();
            const speechIndex = speechAttributions.findIndex((record, index) => !usedSpeech.has(index)
                && String(record?.statement || '').trim() === spokenText);
            if (speechIndex >= 0) usedSpeech.add(speechIndex);
            let speaker = passageSpeaker || (speechIndex >= 0
                ? (world.entities || []).find(entity => entity.id === speechAttributions[speechIndex].speaker) || null
                : hasStructuredSpeech ? null : (0, __hordeExtractPorts____.worldDialogueSpeaker)(world, paragraph, start, end, carriedSpeaker));
            // A continuation such as "He pauses. \"Tell me...\"" keeps the
            // established speaker even when their name has fallen outside the
            // nearby-name window. A newly named person cancels this shortcut.
            if (!hasStructuredSpeech && !speaker && carriedSpeaker && /^\s*(?:he|she|they)\b/i.test(lead)
                && !(0, __hordeExtractPorts____.worldNpcMentions)(world,lead,{ignoreDialogue:true})
                    .some(mention => mention.entity.id !== carriedSpeaker.id)) speaker = carriedSpeaker;
            // A quote without a reliable speaker stays in the narrator's
            // voice; never attribute it to a nearby NPC by guessing.
            segments.push(speaker
                ? {kind:'dialogue',speaker,text:match[1] ?? match[2] ?? '',
                    confirmed:!!(passageSpeaker || speechIndex >= 0)}
                : {kind:'narration',text:match[0]});
            cursor = end;
            if (speaker) { carriedSpeaker = speaker; carryAge = 0; }
        });
        const tail = paragraph.slice(cursor);
        if (tail.trim()) {
            segments.push({kind:'narration',text:tail});
            const tailFocus = (0, __hordeExtractPorts____.worldNarrativeFocus)(world, tail, carriedSpeaker);
            if (tailFocus) carriedSpeaker = tailFocus;
        }
    });
    return segments;
}

function renderWorldNarrativeHtml(world, text, speechAttributions = [], playerView = null) {
    const pov = globalThis.HordeWorldPlayerView;
    const audible = speechAttributions.filter(item => !Array.isArray(item?.listeners) || item.speaker === 'player' || item.listeners.includes('player'));
    if (playerView) text = pov.audibleNarration(text, speechAttributions);
    const segments = (0, __hordeExtractPorts____.worldNarrativeSegments)(world,text,audible);
    const prose = source => (0, __hordeExtractPorts____.parseHordeMarkdown)(playerView
        ? pov.redactNarration(world, playerView, source) : String(source || ''));
    const publicSpeaker = speaker => playerView ? { ...speaker,
        name: playerView.names.get(speaker.id) || speaker.playerLabel || 'An unfamiliar person' } : speaker;
    if (!segments.some(segment => segment.kind === 'dialogue')) return prose(text);
    return segments.map(segment => segment.kind === 'dialogue'
        ? (0, __hordeExtractPorts____.renderWorldDialogueCard)(world,publicSpeaker(segment.speaker),segment.text)
        : `<div class="world-narrative-prose">${prose(segment.text)}</div>`).join('');
}

function worldPlayerMessageForReply(sess, replyIndex) {
    const history = sess?.history;
    if (!Array.isArray(history) || !Number.isInteger(replyIndex)
        || replyIndex < 0 || history[replyIndex]?.role !== 'dm') return null;
    for (let i = replyIndex - 1; i >= 0; i--) {
        if (history[i]?.role === 'dm') break;
        if (history[i]?.role === 'user') return history[i];
    }
    return null;
}

function renderWorldPlayerMessageHtml(sess, text) {
    const persona = (0, __hordeExtractPorts____.getTimelinePersona)(sess);
    const name = persona?.name || 'You';
    const world = (0, __hordeExtractPorts____.state).worlds.find(item => item.id === (0, __hordeExtractPorts____.state).activeWorldId);
    const person = (world?.entities || []).find(item => item.id === sess?.playerEntityId);
    const avatar = (0, __hordeExtractPorts____.worldMediaSource)(world, person?.visuals?.portraitAssetId) || persona?.avatar || '';
    const initials = String(name).split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'YOU';
    const color = (0, __hordeExtractPorts____.cssColor)(persona?.color || '#4A90E2', '#4A90E2');
    return `<div class="world-npc-dialogue world-player-dialogue" style="--speaker-color:${color}">
        <span class="world-npc-dialogue-avatar" style="${avatar ? `background-image:url('${(0, __hordeExtractPorts____.cssUrl)(avatar)}')` : ''}">${avatar ? '' : (0, __hordeExtractPorts____.escapeHTML)(initials)}</span>
        <span class="world-npc-dialogue-copy"><strong>${(0, __hordeExtractPorts____.escapeHTML)(name)}</strong><span>${(0, __hordeExtractPorts____.parseHordeMarkdown)(text)}</span></span>
    </div>`;
}

function worldMessageRenderSignature(msg, isLastEntry) {
    const versions = Array.isArray(msg.versions) ? msg.versions : [msg.text];
    const current = msg.currentVersion === undefined ? versions.length - 1 : msg.currentVersion;
    return JSON.stringify([
        msg.id, msg.role, msg.text, versions.length, current, versions[current],
        msg.location, msg.command, msg.ledgerEntry, msg.stateSource, msg.stateFallbackArmed,
        msg.worldAudit, msg.checkResults, msg.narrativeAuditWarnings, msg.callAudit, msg.turnDurationMs, msg.narratedMove,
        msg.speechAttributions,
        msg.missingPlace, msg.narratedPresence, msg.narratedOutfit, msg.ledgerStatus,
        msg.debugTurnId, msg.debugAttemptId, msg.debugRetryOfAttemptId, msg.debugIntent,
        msg.debugIntentValidation, msg.sceneMemory?.receiptId,
        isLastEntry
    ]);
}

function reconcileWorldMessages(world, sess, presentationMode) {
    const container = document.getElementById('world-messages-container');
    if (!container) return;
    if (!container._worldScrollIntentBound) {
        // Track deliberate browsing separately from scrollTop. Removing the
        // temporary streaming bubble can clamp scrollTop before the committed
        // reply is inserted, which otherwise looks like a user scrolled away.
        const detach = (towardLatest = false) => {
            if (!(0, __hordeExtractPorts____.worldMessageWindow)) return;
            (0, __hordeExtractPorts____.worldMessageWindow).followLatest = false;
            (0, __hordeExtractPorts____.worldMessageWindow).manualBrowse = true;
            (0, __hordeExtractPorts____.worldMessageWindow).resumeOnBottom = towardLatest;
        };
        const resumeAtBottom = () => {
            if (!(0, __hordeExtractPorts____.worldMessageWindow)?.manualBrowse || !(0, __hordeExtractPorts____.worldMessageWindow).resumeOnBottom) return;
            if (container.scrollHeight - container.scrollTop - container.clientHeight <= 4) {
                (0, __hordeExtractPorts____.worldMessageWindow).followLatest = true;
                (0, __hordeExtractPorts____.worldMessageWindow).manualBrowse = false;
                (0, __hordeExtractPorts____.worldMessageWindow).resumeOnBottom = false;
            }
        };
        container.addEventListener('wheel', event => detach(event.deltaY > 0), { passive: true });
        let touchY = null;
        container.addEventListener('touchstart', event => {
            touchY = event.touches[0]?.clientY ?? null;
        }, { passive: true });
        container.addEventListener('touchmove', event => {
            const nextY = event.touches[0]?.clientY;
            if (touchY != null && nextY != null) detach(nextY < touchY);
            touchY = nextY ?? null;
        }, { passive: true });
        container.addEventListener('scroll', resumeAtBottom, { passive: true });
        container.addEventListener('keydown', event => {
            if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
                detach(['ArrowDown', 'PageDown', 'End'].includes(event.key)
                    || (event.key === ' ' && !event.shiftKey));
            }
        });
        container.addEventListener('pointerdown', event => {
            if (event.target === container && event.clientX >= container.getBoundingClientRect().right - 24) detach(true);
        });
        container._worldScrollIntentBound = true;
    }
    const renderKey = `${world.id}|${sess.id}|${presentationMode}`;
    const changedTimeline = container.dataset.worldRenderKey !== renderKey;
    const total = (sess.history || []).length;
    const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 96;
    if (!(0, __hordeExtractPorts____.worldMessageWindow) || (0, __hordeExtractPorts____.worldMessageWindow).key !== renderKey || changedTimeline) {
        __hordeExtractPorts____.worldMessageWindow = {
            key: renderKey,
            start: Math.max(0, total - (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_SIZE)),
            end: total,
            total,
            forceAnchor: false,
            followLatest: true,
            manualBrowse: false,
            resumeOnBottom: false
        };
    } else {
        const wasAtLatest = (0, __hordeExtractPorts____.worldMessageWindow).end >= (0, __hordeExtractPorts____.worldMessageWindow).total;
        const historyGrew = total > (0, __hordeExtractPorts____.worldMessageWindow).total;
        const explicitAnchor = (0, __hordeExtractPorts____.worldMessageWindow).forceAnchor;
        if (atBottom && !explicitAnchor && !(0, __hordeExtractPorts____.worldMessageWindow).manualBrowse) (0, __hordeExtractPorts____.worldMessageWindow).followLatest = true;
        // If no new history arrived and the reader is above the bottom,
        // preserve that position even if the scroll came from a scrollbar.
        else if (!historyGrew && !explicitAnchor && !atBottom
            && !container.querySelector('.msg:not([data-world-message-id])')) {
            (0, __hordeExtractPorts____.worldMessageWindow).followLatest = false;
        }
        (0, __hordeExtractPorts____.worldMessageWindow).start = Math.min((0, __hordeExtractPorts____.worldMessageWindow).start, total);
        (0, __hordeExtractPorts____.worldMessageWindow).end = Math.min((0, __hordeExtractPorts____.worldMessageWindow).end, total);
        if (total && (0, __hordeExtractPorts____.worldMessageWindow).end <= (0, __hordeExtractPorts____.worldMessageWindow).start) {
            (0, __hordeExtractPorts____.worldMessageWindow).start = Math.max(0, total - (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_SIZE));
            (0, __hordeExtractPorts____.worldMessageWindow).end = total;
        }
        if (wasAtLatest) {
            if ((0, __hordeExtractPorts____.worldMessageWindow).followLatest && !explicitAnchor) {
                (0, __hordeExtractPorts____.worldMessageWindow).end = total;
                (0, __hordeExtractPorts____.worldMessageWindow).start = Math.max(0, total - (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_SIZE));
            }
        }
        // A reader parked on old history must not accumulate every new turn
        // into the DOM. Keep a bounded page and offer Jump to latest instead.
        if ((0, __hordeExtractPorts____.worldMessageWindow).end - (0, __hordeExtractPorts____.worldMessageWindow).start > (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_MAX)) {
            if ((0, __hordeExtractPorts____.worldMessageWindow).followLatest && !explicitAnchor) {
                (0, __hordeExtractPorts____.worldMessageWindow).start = (0, __hordeExtractPorts____.worldMessageWindow).end - (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_MAX);
            } else {
                (0, __hordeExtractPorts____.worldMessageWindow).end = (0, __hordeExtractPorts____.worldMessageWindow).start + (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_MAX);
            }
        }
    }
    const nearBottom = !(0, __hordeExtractPorts____.worldMessageWindow).forceAnchor
        && (changedTimeline || ((0, __hordeExtractPorts____.worldMessageWindow).followLatest && (0, __hordeExtractPorts____.worldMessageWindow).end === total));
    const firstVisible = changedTimeline ? null : [...container.children].find(node =>
        node.dataset.worldMessageId && node.getBoundingClientRect().bottom > container.getBoundingClientRect().top);
    const anchorId = firstVisible?.dataset.worldMessageId;
    const anchorTop = firstVisible?.getBoundingClientRect().top;
    const existingById = new Map([...container.children]
        .filter(node => node.dataset.worldMessageId)
        .map(node => [node.dataset.worldMessageId, node]));
    const desired = [];
    if ((0, __hordeExtractPorts____.worldMessageWindow).start > 0) {
        const older = container.querySelector('[data-world-window-action="older"]') || document.createElement('button');
        older.type = 'button';
        older.className = 'world-transcript-window-action';
        older.dataset.worldWindowAction = 'older';
        older.textContent = `Load earlier messages · ${(0, __hordeExtractPorts____.worldMessageWindow).start} above`;
        older.onclick = () => {
            const previousStart = (0, __hordeExtractPorts____.worldMessageWindow).start;
            (0, __hordeExtractPorts____.worldMessageWindow).start = Math.max(0, previousStart - (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_SIZE));
            (0, __hordeExtractPorts____.worldMessageWindow).end = Math.min((0, __hordeExtractPorts____.worldMessageWindow).end, (0, __hordeExtractPorts____.worldMessageWindow).start + (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_MAX));
            (0, __hordeExtractPorts____.worldMessageWindow).forceAnchor = true;
            (0, __hordeExtractPorts____.worldMessageWindow).followLatest = false;
            (0, __hordeExtractPorts____.worldMessageWindow).manualBrowse = true;
            (0, __hordeExtractPorts____.reconcileWorldMessages)(world, sess, presentationMode);
        };
        desired.push(older);
    }
    for (let index = (0, __hordeExtractPorts____.worldMessageWindow).start; index < (0, __hordeExtractPorts____.worldMessageWindow).end; index++) {
        const msg = sess.history[index];
        const id = String(msg.id || `legacy-${index}`);
        const signature = (0, __hordeExtractPorts____.worldMessageRenderSignature)(msg, index === sess.history.length - 1);
        let node = existingById.get(id);
        if (!node || changedTimeline || node._worldRenderSignature !== signature) {
            node = (0, __hordeExtractPorts____.appendWorldMessageUI)(msg, index);
            node.dataset.worldMessageId = id;
            node._worldRenderSignature = signature;
        }
        desired.push(node);
    }
    if ((0, __hordeExtractPorts____.worldMessageWindow).end < total) {
        const latest = container.querySelector('[data-world-window-action="latest"]') || document.createElement('button');
        latest.type = 'button';
        latest.className = 'world-transcript-window-action';
        latest.dataset.worldWindowAction = 'latest';
        latest.textContent = `Jump to latest · ${total - (0, __hordeExtractPorts____.worldMessageWindow).end} newer messages`;
        latest.onclick = () => {
            (0, __hordeExtractPorts____.worldMessageWindow).start = Math.max(0, sess.history.length - (0, __hordeExtractPorts____.WORLD_MESSAGE_WINDOW_SIZE));
            (0, __hordeExtractPorts____.worldMessageWindow).end = sess.history.length;
            (0, __hordeExtractPorts____.worldMessageWindow).forceAnchor = false;
            (0, __hordeExtractPorts____.worldMessageWindow).followLatest = true;
            (0, __hordeExtractPorts____.worldMessageWindow).manualBrowse = false;
            (0, __hordeExtractPorts____.worldMessageWindow).resumeOnBottom = false;
            (0, __hordeExtractPorts____.reconcileWorldMessages)(world, sess, presentationMode);
            container.scrollTop = container.scrollHeight;
        };
        desired.push(latest);
    }
    const pending = (0, __hordeExtractPorts____.worldPendingTurnUI);
    if (pending?.world.id === world.id && pending.session.id === sess.id && (0, __hordeExtractPorts____.worldMessageWindow).end === total) {
        if (pending.userNode && !desired.some(node => node.dataset.worldMessageId === pending.userMessageId))
            desired.push(pending.userNode);
        desired.push(pending.statusNode);
    }
    if (desired.length !== container.children.length
        || desired.some((node, index) => container.children[index] !== node)) {
        container.replaceChildren(...desired);
    }
    container.dataset.worldRenderKey = renderKey;
    (0, __hordeExtractPorts____.worldMessageWindow).total = total;
    (0, __hordeExtractPorts____.worldMessageWindow).forceAnchor = false;
    if (nearBottom) container.scrollTop = container.scrollHeight;
    else if (anchorId && Number.isFinite(anchorTop)) {
        const anchor = [...container.children].find(node => node.dataset.worldMessageId === anchorId);
        if (anchor) container.scrollTop += anchor.getBoundingClientRect().top - anchorTop;
    }
}

function appendWorldMessageUI(msg, index = null) {
    const container = document.getElementById('world-messages-container');
    const div = document.createElement('div');
    div.className = `msg msg-${msg.role}`;
    const roomAction = msg.role === 'system' && !!msg.roomAction;
    if (roomAction) div.classList.add('world-room-result');
    
    const versions = msg.versions || [msg.text];
    const currentVersionIdx = msg.currentVersion !== undefined ? msg.currentVersion : (versions.length - 1);
    const displayText = versions[currentVersionIdx] || msg.text;

    // Per-message metadata line (revealed by the 👁️ Metadata toggle)
    const world = (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);
    const activeSession = (0, __hordeExtractPorts____.getCurrentWorldSession)();
    const presentation = (0, __hordeExtractPorts____.worldPresentationForDisplay)(world);
    const presentationMode = ['classic', 'cinematic'].includes(activeSession?.presentationMode)
        ? activeSession.presentationMode
        : (presentation?.enabled ? presentation.mode : 'classic');
    const pov = globalThis.HordeWorldPlayerView;
    const playerView = msg.role === 'dm' && world && activeSession && pov
        ? pov.project(world, activeSession, { beforeMessage: msg, includeMessage: true }) : null;
    const playerProse = playerView
        ? pov.redactNarration(world, playerView, pov.audibleNarration(displayText, msg.speechAttributions)) : displayText;
    const messageHtml = msg.role === 'dm' && world?.activePresetId === FREAKY_FRANKENSTEIN_5_4_ID
        && !msg.speechAttributions?.length
        ? renderFreakyPresetMessage(playerProse)
        : msg.role === 'dm' && (presentationMode !== 'classic'
            || Array.isArray(msg.speechAttributions) && msg.speechAttributions.length > 0)
        ? (0, __hordeExtractPorts____.renderWorldNarrativeHtml)(world, displayText, msg.speechAttributions || [], playerView)
        : msg.role === 'user' && presentationMode !== 'classic'
            ? (0, __hordeExtractPorts____.renderWorldPlayerMessageHtml)(activeSession, displayText)
            : (0, __hordeExtractPorts____.parseHordeMarkdown)(playerProse);
    const metaParts = [];
    if (msg.location) {
        const locObj = world ? world.locations.find(l => l.id === msg.location) : null;
        metaParts.push(`📍 ${(0, __hordeExtractPorts____.escapeHTML)(locObj ? locObj.name : msg.location)}`);
    }
    if (msg.command) metaParts.push(`⚙️ ${(0, __hordeExtractPorts____.escapeHTML)(msg.command)}`);
    if (versions.length > 1) metaParts.push(`🔄 take ${currentVersionIdx + 1}/${versions.length}`);
    if (msg.ledgerEntry) metaParts.push(`📜 ${(0, __hordeExtractPorts____.escapeHTML)(msg.ledgerEntry)}`);
    // Whether this turn's world state actually landed, and how. Without this a
    // model that narrates changes but never records them fails invisibly.
    if (msg.role === 'dm' && msg.stateSource) {
        metaParts.push(msg.stateSource === 'tool_call' ? '⚙️ canonical turn committed'
            : msg.stateSource === 'inline_rescue' ? '⚙️ tagged turn receipt recovered'
            : msg.stateSource === 'receipt_repair' ? '🩹 missing receipt repaired'
            : msg.stateSource === 'frozen_no_receipt' ? '🧊 unverified reply discarded — receipt missing'
            : msg.stateSource === 'engine_intro' ? '⚙️ engine-authored scene committed'
            : msg.stateSource === 'local_intent' ? '🔧 state: applied from your action'
            : msg.stateFallbackArmed
                ? 'state: no persistent change recorded (tool + text failsafe were available)'
                : 'state: no persistent change recorded');
        if (msg.worldAudit) {
            metaParts.push(`🧾 world v${(0, __hordeExtractPorts____.escapeHTML)(msg.worldAudit.version)}: ${(0, __hordeExtractPorts____.escapeHTML)(msg.worldAudit.accepted)} committed, ${(0, __hordeExtractPorts____.escapeHTML)(msg.worldAudit.informational)} tracked, ${(0, __hordeExtractPorts____.escapeHTML)(msg.worldAudit.rejected)} rejected`);
            if (!msg.worldAudit.castChecksum) metaParts.push('⚠️ ending cast checksum disagreed with canonical presence');
        }
        if (msg.narrativeAuditWarnings) {
            metaParts.push(`⚠️ ${(0, __hordeExtractPorts____.escapeHTML)(msg.narrativeAuditWarnings)} prose/state contradiction${msg.narrativeAuditWarnings === 1 ? '' : 's'} frozen`);
        }
        if (msg.callAudit?.foregroundTotal) {
            const extras = [];
            if (msg.callAudit.providerFallback) extras.push('provider fallback');
            if (msg.callAudit.receiptRepair) extras.push('receipt repair');
            if (msg.callAudit.narrativeFollowUp) extras.push('dice/tool narration');
            if (msg.callAudit.narrativeRescue) extras.push('empty-reply rescue');
            if (msg.callAudit.chronicleClassifier) extras.push('chronicle classifier');
            metaParts.push(`🧮 ${(0, __hordeExtractPorts____.escapeHTML)(msg.callAudit.foregroundTotal)} foreground model call${msg.callAudit.foregroundTotal === 1 ? '' : 's'}${extras.length ? ` · ${(0, __hordeExtractPorts____.escapeHTML)(extras.join(', '))}` : ' · scene kernel'}`);
        }
        if (Number(msg.turnDurationMs) > 0) metaParts.push(`⏱ ${(0, __hordeExtractPorts____.escapeHTML)((msg.turnDurationMs / 1000).toFixed(1))}s total turn time`);
        if (msg.narratedMove) {
            metaParts.push(`📍 followed the prose to ${(0, __hordeExtractPorts____.escapeHTML)(msg.narratedMove)} (no location_id was recorded)`);
        }
        if (msg.missingPlace) {
            metaParts.push(`🗺️ "${(0, __hordeExtractPorts____.escapeHTML)(msg.missingPlace)}" is not a location in this world — add it, or have the DM register it with location_introduced`);
        }
        if (msg.narratedPresence?.length) {
            metaParts.push(`👥 pulled into scene from the prose: ${(0, __hordeExtractPorts____.escapeHTML)(msg.narratedPresence.join(', '))}`);
        }
        if (msg.narratedOutfit) {
            metaParts.push(`👕 outfit read from the prose: ${(0, __hordeExtractPorts____.escapeHTML)(msg.narratedOutfit)} (no outfit_update was recorded)`);
        }
        if (!msg.ledgerEntry) {
            metaParts.push(msg.ledgerStatus === 'classifier_empty'
                ? '📜 chronicle: classifier returned nothing (see console)'
                : '📜 chronicle: judged not a milestone');
        }
    }
    const metaHtml = metaParts.length
        ? `<div class="world-msg-meta">${metaParts.join(' &nbsp;·&nbsp; ')}</div>`
        : '';
    const checksHtml = msg.role === 'dm' && Array.isArray(msg.checkResults)
        ? msg.checkResults.filter(check => check.actor_id === 'player').map(check => {
            const details = [
                ...check.values.map(value => `${value.key} ${value.actual}`),
                ...check.modifiers.map(mod => `${mod.id} ${mod.value >= 0 ? '+' : ''}${mod.value}`),
                check.random === null ? '' : `Random ${check.random}`,
                `Total ${check.total ?? '—'} vs ${check.difficulty}`,
                check.receipt_id ? `Receipt ${check.receipt_id}` : ''
            ].filter(Boolean).map(value => `<li>${(0, __hordeExtractPorts____.escapeHTML)(String(value))}</li>`).join('');
            const label = { success: 'Success', partial: 'Partial success', failure: 'Failure', blocked: 'Blocked' }[check.kind]
                || check.result_id;
            return `<details class="world-check-card"><summary><strong>${(0, __hordeExtractPorts____.escapeHTML)(check.name)}</strong> · ${(0, __hordeExtractPorts____.escapeHTML)(String(check.difficulty))} · ${(0, __hordeExtractPorts____.escapeHTML)(label)}</summary><ul>${details}</ul></details>`;
        }).join('') : '';
    const changesHtml = msg.role === 'dm' && Array.isArray(msg.turnChanges) && msg.turnChanges.length
        ? `<details class="world-turn-changes"><summary>What changed this turn</summary><ul>${msg.turnChanges
            .map(change => `<li>${(0, __hordeExtractPorts____.escapeHTML)(playerView
                ? pov.redactNarration(world, playerView, change) : change)}</li>`).join('')}</ul></details>` : '';

    // Version nav restores that take's world-state snapshot — only safe on the
    // LAST entry. Allowing it mid-history rewound stats/NPCs/ledger underneath
    // newer narrative (the "memory is iffy on rerolls" corruption).
    const navSess = (0, __hordeExtractPorts____.getCurrentWorldSession)();
    const isLastEntry = navSess && index !== null && index === navSess.history.length - 1;

    // Allow editing/deletion for parity
    div.innerHTML = `
        <div class="msg-bubble">
            <div class="msg-text">${messageHtml}</div>
            ${msg.role === 'dm' && (msg.debugTurnId || msg.sceneMemory?.receiptId || msg.debugAttemptId)
                && !document.getElementById('world-play-view')?.classList.contains('multiplayer-guest-view')
                ? '<button type="button" class="world-message-debug-link tool-btn">Turn · Debug</button>' : ''}
            ${checksHtml}
            ${changesHtml}
            ${metaHtml}
            <textarea class="msg-edit-area hidden" style="width:100%; background:var(--surface); color:var(--text); border:1px solid var(--border); border-radius:4px; padding:8px; margin-top:8px; font-family:inherit; font-size:inherit;"></textarea>
            ${msg.role === 'dm' && versions.length > 1 && !isLastEntry ? `
                <div style="font-size:0.65rem; color:var(--text-3); margin-top:6px;" title="Takes can only be switched on the latest response — switching older ones would rewind the world state underneath everything that happened since.">🔒 take ${currentVersionIdx + 1}/${versions.length} (locked — older turn)</div>
            ` : ''}
            ${msg.role === 'dm' && versions.length > 1 && isLastEntry ? `
                <div class="reroll-nav">
                    <div class="reroll-nav-btn prev-ver">←</div>
                    <div class="reroll-count">${currentVersionIdx + 1} / ${versions.length}</div>
                    <div class="reroll-nav-btn next-ver">→</div>
                </div>
            ` : ''}

            <div class="msg-actions" style="display:flex; gap:8px; margin-top:8px; justify-content:flex-end;">
                ${index !== null && !roomAction ? `
                <button class="msg-edit-btn" style="background:none; border:none; color:var(--text-3); font-size:0.7rem; cursor:pointer;">✎ Edit</button>
                <button class="msg-cancel-edit-btn hidden" style="background:none; border:none; color:var(--text-3); font-size:0.7rem; cursor:pointer;">Cancel</button>
                <button class="msg-del-btn" style="background:none; border:none; color:var(--text-3); font-size:0.7rem; cursor:pointer;">🗑️ Delete</button>
                ` : ''}
            </div>
        </div>
    `;

    const debugLink = div.querySelector('.world-message-debug-link');
    if (debugLink) {
        const turnId = msg.debugTurnId || msg.sceneMemory?.receiptId;
        debugLink.textContent = `Turn ${msg.worldAudit?.turn ?? '—'} · Debug`;
        debugLink.onclick = () => {
            (0, __hordeExtractPorts____.setWorldStatusTab)('debug');
            const rows = (0, __hordeExtractPorts____.worldTurnDebugRows)(world, activeSession);
            const match = rows.find(row => turnId && row.turnId === turnId && row.kind === 'committed')
                || rows.find(row => msg.debugAttemptId && row.attemptId === msg.debugAttemptId);
            if (match) __hordeExtractPorts____.worldDebugSelectedTurnKey = match.key;
            if (world && activeSession) (0, __hordeExtractPorts____.renderWorldTurnDebug)(world, activeSession);
        };
    }

    if (index !== null && !roomAction) {
        const editBtn = div.querySelector('.msg-edit-btn');
        const delBtn = div.querySelector('.msg-del-btn');
        const cancelBtn = div.querySelector('.msg-cancel-edit-btn');
        const editArea = div.querySelector('.msg-edit-area');
        const textDiv = div.querySelector('.msg-text');
        const sess = (0, __hordeExtractPorts____.getCurrentWorldSession)();

        if (msg.role === 'dm' && versions.length > 1 && isLastEntry) {
            div.querySelector('.prev-ver').onclick = async () => {
                if ((0, __hordeExtractPorts____.worldTurnInProgress) || (0, __hordeExtractPorts____.worldMutationInProgress)) return (0, __hordeExtractPorts____.showToast)('Finish the current World action before changing its history.', 'info');
                msg.currentVersion = Math.max(0, currentVersionIdx - 1);
                msg.text = msg.versions[msg.currentVersion]; // keep canonical for API context
                (0, __hordeExtractPorts____.applyWorldTakeMetadata)(msg, msg.versionTakeMetadata?.[msg.currentVersion]);
                if (Array.isArray(msg.versionCallAudits)) {
                    msg.callAudit = msg.versionCallAudits[msg.currentVersion] || null;
                    msg.turnDurationMs = msg.versionTurnDurations?.[msg.currentVersion] || 0;
                }
                const ledgerEntry = msg.versionLedgerEntries?.[msg.currentVersion] || null;
                if (ledgerEntry) msg.ledgerEntry = ledgerEntry;
                else delete msg.ledgerEntry;
                const sess = (0, __hordeExtractPorts____.getCurrentWorldSession)();
                const world = (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);
                const snapshot = msg.versionSnapshots?.[msg.currentVersion];
                if (world && snapshot) (0, __hordeExtractPorts____.restoreWorldTurnState)(world, sess, snapshot);
                if (sess) (0, __hordeExtractPorts____.invalidateEpisodicFrom)(sess, sess.history.indexOf(msg));
                await (0, __hordeExtractPorts____.saveWorldsState)();
                (0, __hordeExtractPorts____.renderWorldPlayState)();
            };
            div.querySelector('.next-ver').onclick = async () => {
                if ((0, __hordeExtractPorts____.worldTurnInProgress) || (0, __hordeExtractPorts____.worldMutationInProgress)) return (0, __hordeExtractPorts____.showToast)('Finish the current World action before changing its history.', 'info');
                msg.currentVersion = Math.min(versions.length - 1, currentVersionIdx + 1);
                msg.text = msg.versions[msg.currentVersion]; // keep canonical for API context
                (0, __hordeExtractPorts____.applyWorldTakeMetadata)(msg, msg.versionTakeMetadata?.[msg.currentVersion]);
                if (Array.isArray(msg.versionCallAudits)) {
                    msg.callAudit = msg.versionCallAudits[msg.currentVersion] || null;
                    msg.turnDurationMs = msg.versionTurnDurations?.[msg.currentVersion] || 0;
                }
                const ledgerEntry = msg.versionLedgerEntries?.[msg.currentVersion] || null;
                if (ledgerEntry) msg.ledgerEntry = ledgerEntry;
                else delete msg.ledgerEntry;
                const sess = (0, __hordeExtractPorts____.getCurrentWorldSession)();
                const world = (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);
                const snapshot = msg.versionSnapshots?.[msg.currentVersion];
                if (world && snapshot) (0, __hordeExtractPorts____.restoreWorldTurnState)(world, sess, snapshot);
                if (sess) (0, __hordeExtractPorts____.invalidateEpisodicFrom)(sess, sess.history.indexOf(msg));
                await (0, __hordeExtractPorts____.saveWorldsState)();
                (0, __hordeExtractPorts____.renderWorldPlayState)();
            };
        }

        const messageId = msg.id;
        const timelineId = sess?.id;
        const rewind = async action => {
            const current = (0, __hordeExtractPorts____.getCurrentWorldSession)();
            const world = (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);
            if (!world || !current || current.id !== timelineId) throw new Error('The active timeline changed.');
            if ((0, __hordeExtractPorts____.worldTurnInProgress) || (0, __hordeExtractPorts____.worldMutationInProgress))
                throw new Error('Finish the current World action before changing its history.');
            const before = (0, __hordeExtractPorts____.captureWorldTurnState)(world, current);
            const history = current.history.slice();
            let result = null;
            __hordeExtractPorts____.worldMutationInProgress = true;
            try {
                result = (0, __hordeExtractPorts____.rollbackWorldTimeline)(world, current, messageId, action);
                (0, __hordeExtractPorts____.invalidateEpisodicFrom)(current, result.start);
                await (0, __hordeExtractPorts____.saveWorldsState)({ worldId: world.id });
                (0, __hordeExtractPorts____.renderWorldPlayState)();
                return result;
            } catch (error) {
                if (current.history.length !== history.length) {
                    (0, __hordeExtractPorts____.restoreWorldTurnState)(world, current, before);
                    current.history = history;
                }
                if (result?.audit) {
                    result.audit.consistency = 'failed_persistence';
                    result.audit.error = String(error.message || error);
                }
                (0, __hordeExtractPorts____.renderWorldPlayState)();
                throw error;
            } finally {
                __hordeExtractPorts____.worldMutationInProgress = false;
            }
        };
        delBtn.onclick = () => {
            (0, __hordeExtractPorts____.showConfirmModal)('Delete Timeline Entry', 'This entry and everything after it will be removed so world state stays consistent. Continue?', async () => {
                try { await rewind('delete'); }
                catch (error) { (0, __hordeExtractPorts____.showToast)(`Timeline was left intact: ${error.message || error}`, 'error'); }
            });
        };

        let isEditing = false;
        const cancelEdit = () => {
            isEditing = false;
            editArea.classList.add('hidden');
            textDiv.classList.remove('hidden');
            cancelBtn.classList.add('hidden');
            editBtn.textContent = '✎ Edit';
        };
        cancelBtn.onclick = cancelEdit;
        editArea.onkeydown = event => { if (event.key === 'Escape') cancelEdit(); };
        editBtn.onclick = async () => {
                if ((0, __hordeExtractPorts____.worldTurnInProgress) || (0, __hordeExtractPorts____.worldMutationInProgress)) return (0, __hordeExtractPorts____.showToast)('Finish the current World action before changing its history.', 'info');
            if (!isEditing) {
                isEditing = true;
                textDiv.classList.add('hidden');
                editArea.classList.remove('hidden');
                editArea.value = displayText;
                editBtn.textContent = '💾 Save';
                cancelBtn.classList.remove('hidden');
                editArea.focus();
            } else {
                const changed = editArea.value.trim();
                if (changed === displayText.trim()) {
                    cancelEdit();
                    return;
                }
                if (msg.role !== 'user') {
                    (0, __hordeExtractPorts____.showToast)('Generated dialogue cannot be edited without validating its World effects. Reroll the response instead.', 'error');
                    return;
                }
                if (!changed) return (0, __hordeExtractPorts____.showToast)('Enter a player action.', 'info');
                try {
                    await rewind('edit_player_input');
                    const input = document.getElementById('world-user-input');
                    input.value = changed;
                    await (0, __hordeExtractPorts____.executeWorldTurn)();
                } catch (error) {
                    (0, __hordeExtractPorts____.showToast)(`Edit could not be applied: ${error.message || error}`, 'error');
                }
            }
        };
    }

    if (msg.role === 'dm' && world && (0, __hordeExtractPorts____.state).globalSettings.ttsProvider !== 'none') {
        const speechWorld = activeSession ? (0, __hordeExtractPorts____.worldForSession)(world,activeSession) : world;
        const fullTurnParts = (0, __hordeExtractPorts____.worldTurnSpeechParts)(speechWorld,activeSession,msg,index);
        if (fullTurnParts.length) {
            const controls = document.createElement('div');
            controls.className = 'world-speech-controls';
            const fullTurnButton = document.createElement('button');
            fullTurnButton.type = 'button'; fullTurnButton.className = 'kokoro-tts-btn btn btn-ghost';
            fullTurnButton.textContent = '🔊 Read full turn';
            fullTurnButton.title = 'Read the player action first, then the full response, switching between narrator and speakers.';
            fullTurnButton.setAttribute('aria-label','Read the entire World turn aloud');
            fullTurnButton.onclick = event => {
                event.stopPropagation();
                const session = (0, __hordeExtractPorts____.getCurrentWorldSession)();
                const currentWorld = (0, __hordeExtractPorts____.state).worlds.find(item => item.id === (0, __hordeExtractPorts____.state).activeWorldId);
                if (!session || !currentWorld) return;
                const currentParts = (0, __hordeExtractPorts____.worldTurnSpeechParts)((0, __hordeExtractPorts____.worldForSession)(currentWorld,session),
                    session,msg,session.history.indexOf(msg));
                void (0, __hordeExtractPorts____.playWorldSpeechParts)(currentParts,currentWorld.id,session.id,fullTurnButton);
            };
            controls.append(fullTurnButton);
            div.querySelector('.msg-actions')?.before(controls);
        }
    }
    if (roomAction) globalThis.HordeWorldSceneControls?.restoreImpression?.(div,activeSession,msg);
    container.appendChild(div);
    return div;
}

function addWorldMessage(role, text, metadata = {}, targetSession = null, targetWorld = null) {
    // A generated turn is bound to the timeline that started it. Looking the
    // session up again after an awaited provider call can redirect its message
    // into a timeline the user selected while generation was in flight.
    const sess = targetSession || (0, __hordeExtractPorts____.getCurrentWorldSession)();
    if (!sess) return;
    
    const msgId = Date.now().toString(36) + Math.random().toString(36).substring(2);
    const currentWorld = () => targetWorld || (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);

    let targetMsgRef = null;

    // Check if we should append as a version (Reroll)
    if (metadata.isReroll && sess.history.length > 0) {
        const lastMsg = sess.history[sess.history.length - 1];
        if (lastMsg.role === 'dm') {
            lastMsg.versions = lastMsg.versions || [lastMsg.text];
            const previousVersion = Number.isInteger(lastMsg.currentVersion)
                ? lastMsg.currentVersion : lastMsg.versions.length - 1;
            lastMsg.versionTakeMetadata = Array.isArray(lastMsg.versionTakeMetadata)
                ? lastMsg.versionTakeMetadata.slice(0, lastMsg.versions.length)
                : Array(lastMsg.versions.length).fill(null);
            while (lastMsg.versionTakeMetadata.length < lastMsg.versions.length) lastMsg.versionTakeMetadata.push(null);
            lastMsg.versionTakeMetadata[previousVersion] = (0, __hordeExtractPorts____.captureWorldTakeMetadata)(lastMsg);
            if (!Array.isArray(lastMsg.versionCallAudits)) {
                lastMsg.versionCallAudits = lastMsg.versions.map((_, index) =>
                    index === previousVersion ? (lastMsg.callAudit || null) : null);
            }
            if (!Array.isArray(lastMsg.versionTurnDurations)) {
                lastMsg.versionTurnDurations = lastMsg.versions.map((_, index) =>
                    index === previousVersion ? (lastMsg.turnDurationMs || 0) : 0);
            }
            lastMsg.versions.push(text);
            lastMsg.currentVersion = lastMsg.versions.length - 1;
            const newTakeMetadata = (0, __hordeExtractPorts____.captureWorldTakeMetadata)(metadata);
            lastMsg.versionTakeMetadata.push(newTakeMetadata);
            (0, __hordeExtractPorts____.applyWorldTakeMetadata)(lastMsg, newTakeMetadata);
            lastMsg.versionCallAudits.push(metadata.callAudit || null);
            lastMsg.versionTurnDurations.push(metadata.turnDurationMs || 0);
            lastMsg.callAudit = metadata.callAudit || null;
            lastMsg.turnDurationMs = metadata.turnDurationMs || 0;
            // CRITICAL: keep .text canonical — it's what gets sent to the API on
            // later turns. Without this, rerolled-away content bleeds back into context.
            lastMsg.text = text;
            
            // Scrub NPC observations for the previous version. An explicit
            // witness list is the scene transaction's authority; location is
            // only a backwards-compatible fallback for older call sites.
            if (lastMsg.id) {
                const world = targetWorld || (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);
                if (world) {
                    const explicitWitnesses = Array.isArray(metadata.witnesses)
                        ? new Set(metadata.witnesses.map(String)) : null;
                    (0, __hordeExtractPorts____.sessionNpcs)(world, sess).forEach(ent => {
                        if (sess.entityStates[ent.id]) {
                            const entState = sess.entityStates[ent.id];
                            const shouldObserve = explicitWitnesses
                                ? explicitWitnesses.has(ent.id)
                                : metadata.location === entState.location;
                            if (entState.observations) {
                                const obsIdx = entState.observations.findIndex(o => o.msgId === lastMsg.id);
                                if (obsIdx !== -1 && shouldObserve) {
                                    entState.observations[obsIdx].text = text;
                                } else if (obsIdx !== -1) {
                                    entState.observations.splice(obsIdx, 1);
                                } else if (shouldObserve) {
                                    entState.observations.push({ role, text, msgId: lastMsg.id });
                                }
                            } else if (shouldObserve) {
                                entState.observations = [{ role, text, msgId: lastMsg.id }];
                            }
                        }
                    });
                }
            }
            
            // Chronicle metadata follows the selected reroll take just like its
            // narrative and state snapshot do.
            lastMsg.versionLedgerEntries = Array.isArray(lastMsg.versionLedgerEntries)
                ? lastMsg.versionLedgerEntries
                : lastMsg.versions.slice(0, -1).map((_, i, arr) => i === arr.length - 1 ? (lastMsg.ledgerEntry || null) : null);
            lastMsg.versionLedgerEntries.push(metadata.ledgerEntry || null);
            if (metadata.ledgerEntry) lastMsg.ledgerEntry = metadata.ledgerEntry;
            else delete lastMsg.ledgerEntry;
            if (metadata.turnSnapshot && !lastMsg.turnSnapshot) lastMsg.turnSnapshot = metadata.turnSnapshot;
            if (metadata.postSnapshot) {
                lastMsg.versionSnapshots = Array.isArray(lastMsg.versionSnapshots)
                    ? lastMsg.versionSnapshots
                    : [lastMsg.postSnapshot || null];
                lastMsg.versionSnapshots.push(metadata.postSnapshot);
                lastMsg.postSnapshot = metadata.postSnapshot;
            }
            targetMsgRef = lastMsg;

            // Canon text changed → drop any episodic memory covering this message
            (0, __hordeExtractPorts____.invalidateEpisodicFrom)(sess, sess.history.length - 1);
            globalThis.HordeWorldPlayerView?.remember(currentWorld(), sess, lastMsg);

            if (!metadata.deferPersist) {
                (0, __hordeExtractPorts____.saveWorldsState)({ worldId: targetWorld?.id || (0, __hordeExtractPorts____.state).activeWorldId }).catch(() => {});
                (0, __hordeExtractPorts____.renderWorldPlayState)();
            }
        }
    } else {
        const newMsg = { id: msgId, role, text, versions: [text], currentVersion: 0, ...metadata };
        // Persistence and embedding are dispatch options, not story data.
        delete newMsg.deferPersist;
        delete newMsg.deferEmbedding;
        delete newMsg.isReroll;
        sess.history.push(newMsg);
        targetMsgRef = newMsg;
        
        // NPC Observation Logic. Completed world turns supply their committed
        // witness set explicitly. Do not recompute it from a later schedule
        // state or a newly selected timeline.
        const world = targetWorld || (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);
        if (world) {
            const explicitWitnesses = Array.isArray(metadata.witnesses)
                ? new Set(metadata.witnesses.map(String)) : null;
            (0, __hordeExtractPorts____.sessionNpcs)(world, sess).forEach(ent => {
                const entState = sess.entityStates[ent.id];
                if (entState) {
                    const shouldObserve = explicitWitnesses
                        ? explicitWitnesses.has(ent.id)
                        : metadata.location === entState.location;
                    if (shouldObserve) {
                        entState.observations = entState.observations || [];
                        entState.observations.push({ role, text, msgId });
                    }
                }
            });
        }

        if (role === 'dm' || role === 'system') globalThis.HordeWorldPlayerView?.remember(world, sess, newMsg);
        if (!metadata.deferPersist) {
            (0, __hordeExtractPorts____.saveWorldsState)({ worldId: targetWorld?.id || (0, __hordeExtractPorts____.state).activeWorldId }).catch(() => {});
            (0, __hordeExtractPorts____.renderWorldPlayState)();
        }
    }

    // Background, non-blocking asynchronous embedding pre-computation for future world turns
    const embeddingWorld = targetWorld || (0, __hordeExtractPorts____.state).worlds.find(w => w.id === (0, __hordeExtractPorts____.state).activeWorldId);
    const shouldEmbedMessage = !metadata.deferEmbedding && (!embeddingWorld
        || !(0, __hordeExtractPorts____.normalizeWorldKernelConfig)(embeddingWorld).enabled
        || (0, __hordeExtractPorts____.normalizeWorldKernelConfig)(embeddingWorld).memoryMode === 'semantic');
    if (targetMsgRef && text && shouldEmbedMessage) {
        const msgText = text;
        const msgRef = targetMsgRef;
        (async () => {
            try {
                const emb = await (0, __hordeExtractPorts____.HordeVectorMemory).getCachedEmbedding(msgText,
                    diagnostic => (0, __hordeExtractPorts____.recordWorldEmbeddingAttempt)(embeddingWorld, sess, 'messageEmbedding', diagnostic));
                if (emb) {
                    msgRef.embedding = emb;
                    await (0, __hordeExtractPorts____.saveWorldsState)({ worldId: embeddingWorld?.id || (0, __hordeExtractPorts____.state).activeWorldId });
                    console.log(`World Mode: Asynchronously generated/cached embedding for event.`);
                }
            } catch (err) {
                console.warn(`World Mode background embedding failed:`, err);
            }
        })();
    }
    return targetMsgRef;
}
return { worldSpeakerAliases, maskWorldQuotedText, worldNpcMentions, worldNarrativeFocus, worldDialogueSpeaker, renderWorldDialogueCard, worldNarrativeSegments, renderWorldNarrativeHtml, worldPlayerMessageForReply, renderWorldPlayerMessageHtml, worldMessageRenderSignature, reconcileWorldMessages, appendWorldMessageUI, addWorldMessage };
}
__hordeExtractRoot____.HordeWorldMessagesUi = { create };
})(globalThis);
