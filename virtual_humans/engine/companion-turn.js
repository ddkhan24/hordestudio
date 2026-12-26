/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_________) {
function create(__hordeExtractPorts_________) {
function applyCompanionAgencyCommit(companion, rawAgency, nowMs, sourceMessageIds = [], sourceResponseGroupId = '') {
    const agency = isPlainObject(rawAgency) ? rawAgency : {};
    const runtime = companionContinuity(companion);
    const perceived = String(agency.perceived_event || '').trim().slice(0, 700);
    const interpretation = String(agency.interpretation || '').trim().slice(0, 700);
    const decision = String(agency.decision || '').trim().slice(0, 400);
    const pressures = (Array.isArray(agency.pressures) ? agency.pressures : [])
        .map(value => String(value).trim().slice(0, 240)).filter(Boolean).slice(0, 8);
    const goal = isPlainObject(agency.conversation_goal) ? agency.conversation_goal : {};
    const goalTypes = ['respond', 'learn', 'connect', 'impress', 'flirt', 'reassure', 'seek_reassurance',
        'entertain', 'sell', 'obtain_money', 'recruit', 'avoid_disclosure', 'change_subject', 'test_boundary',
        'enforce_boundary', 'repair', 'deescalate', 'delay_commitment', 'end_conversation', 'maintain_access',
        'practical', 'other'];
    runtime.conversationGoal = {
        type: goalTypes.includes(goal.type) ? goal.type : 'respond',
        objective: String(goal.objective || decision || 'Respond to what the player actually said.').trim().slice(0, 400),
        reason: String(goal.reason || interpretation || 'This is the most fitting immediate response.').trim().slice(0, 500),
        chosenAt: nowMs
    };
    if (decision || perceived || interpretation) {
        companionSetDecisionEvidence(companion, {
            decision: decision || 'Respond naturally', perceived, interpretation,
            pressures: pressures.length ? pressures : (0, __hordeExtractPorts_________.companionDecisionPressures)(companion, nowMs),
            confidence: agency.confidence, source: 'model', createdAt: nowMs
        });
    }
    const decisionEvent = companionRecordContinuityEvent(companion, {
        type: decision ? 'response_sent' : 'system',
        summary: decision || perceived,
        interpretation,
        certainty: agency.confidence,
        sourceMessageIds,
        sourceResponseGroupId,
        createdAt: nowMs,
        perceivedAt: nowMs,
        dedupeKey: sourceMessageIds.length ? `decision:${sourceMessageIds.join(',')}:${nowMs}` : ''
    });
    (Array.isArray(agency.belief_updates) ? agency.belief_updates : []).slice(0, 12)
        .forEach(raw => (0, __hordeExtractPorts_________.companionApplyBeliefUpdate)(companion, raw, nowMs, decisionEvent?.id || ''));
    (Array.isArray(agency.player_model_updates) ? agency.player_model_updates : []).slice(0, 12)
        .forEach(raw => (0, __hordeExtractPorts_________.companionApplyPlayerModelUpdate)(companion, raw, nowMs, decisionEvent?.id || ''));
    (Array.isArray(agency.boundary_updates) ? agency.boundary_updates : []).slice(0, 8)
        .forEach(raw => (0, __hordeExtractPorts_________.companionApplyBoundaryUpdate)(companion, raw, nowMs));
    (Array.isArray(agency.truth_updates) ? agency.truth_updates : []).slice(0, 6)
        .forEach(raw => (0, __hordeExtractPorts_________.companionApplyTruthUpdate)(companion, raw, nowMs));
    (Array.isArray(agency.milestones) ? agency.milestones : []).slice(0, 4)
        .forEach(raw => (0, __hordeExtractPorts_________.companionRecordMilestone)(companion, raw, nowMs));
    (Array.isArray(agency.intention_updates) ? agency.intention_updates : []).slice(0, 12)
        .forEach(raw => (0, __hordeExtractPorts_________.companionApplyIntentionUpdate)(companion, raw, nowMs, decisionEvent?.id || ''));
    (Array.isArray(agency.episode_updates) ? agency.episode_updates : []).slice(0, 6).forEach(raw => {
        const existing = runtime.episodes.find(item => item.id === raw?.id);
        if (existing && raw.operation === 'archive') {
            existing.status = 'archived'; existing.updatedAt = nowMs;
        } else if (existing && raw.operation === 'reinterpret') {
            existing.status = 'reinterpreted';
            existing.emotionalMeaning = String(raw.emotional_meaning || existing.emotionalMeaning).trim().slice(0, 700);
            existing.emotionalTone = String(raw.emotional_tone || existing.emotionalTone).trim().slice(0, 120);
            existing.relationshipImpact = livingClamp(Number.isFinite(Number(raw.relationship_impact)) ? Number(raw.relationship_impact) : existing.relationshipImpact, -100, 100);
            existing.updatedAt = nowMs;
        } else if (raw?.operation === 'remember' && String(raw?.summary || '').trim()) {
            companionRecordEpisode(companion, {
                title: raw.title, summary: raw.summary, emotionalMeaning: raw.emotional_meaning,
                participants: raw.participants, importance: raw.importance, emotionalTone: raw.emotional_tone,
                relationshipImpact: raw.relationship_impact, unresolvedThreadIds: raw.thread_ids,
                sourceEventIds: decisionEvent?.id ? [decisionEvent.id] : [], createdAt: nowMs
            }, nowMs);
        }
    });
    (Array.isArray(agency.thread_updates) ? agency.thread_updates : []).slice(0, 12).forEach((raw, index) => {
        const existing = runtime.openThreads.find(item => item.id === raw?.id)
            || runtime.openThreads.find(item => item.status !== 'resolved'
                && item.topic.toLowerCase() === String(raw?.topic || '').trim().toLowerCase());
        if (existing) {
            existing.status = raw.operation === 'resolve' ? 'resolved' : raw.operation === 'escalate' ? 'escalating'
                : raw.operation === 'dormant' ? 'dormant' : 'open';
            existing.summary = String(raw.summary || existing.summary).trim().slice(0, 700);
            existing.stakes = String(raw.stakes || existing.stakes).trim().slice(0, 500);
            existing.salience = livingClamp(Number.isFinite(Number(raw.salience)) ? Number(raw.salience) : existing.salience, 0, 100);
            existing.updatedAt = nowMs;
            if (existing.status === 'resolved') existing.resolvedAt = nowMs;
        } else if (raw?.operation === 'open' && String(raw?.topic || '').trim()) {
            runtime.openThreads.push(normalizeCompanionOpenThread({ ...raw, status: 'open', createdAt: nowMs, updatedAt: nowMs }, runtime.openThreads.length + index));
        }
    });
    runtime.beliefs = runtime.beliefs.slice(-120);
    runtime.intentions = runtime.intentions.slice(-100);
    runtime.openThreads = runtime.openThreads.slice(-80);
    runtime.episodes = runtime.episodes.slice(-120);
    runtime.playerModel = runtime.playerModel.slice(-160);
    runtime.boundaries = runtime.boundaries.slice(-100);
    runtime.truthLedger = runtime.truthLedger.slice(-100);
    runtime.milestones = runtime.milestones.slice(-120);
}

function applyCompanionTurnCommit(companion, commit, nowMs, source = 'turn', sourceMessageIds = [], sourceResponseGroupId = '') {
    if (!isPlainObject(commit)) return;
    (0, __hordeExtractPorts_________.applyCompanionAgencyCommit)(companion, commit.agency, nowMs, sourceMessageIds, sourceResponseGroupId);
    if (sourceMessageIds.length) (0, __hordeExtractPorts_________.companionRecordMilestone)(companion, {
        type: 'first_message', summary: `First active exchange between ${companion.name} and the player.`
    }, nowMs);
    const lifeEvent = String(commit.life_event || '').trim();
    if (lifeEvent) {
        companion.lifeEvents.push(normalizeCompanionLifeEvent({
            text: lifeEvent, createdAt: nowMs, source
        }));
        companionRecordContinuityEvent(companion, {
            type: 'life_event', summary: lifeEvent, certainty: 100,
            createdAt: nowMs, perceivedAt: nowMs,
            dedupeKey: `life:${source}:${nowMs}:${lifeEvent.slice(0, 80)}`
        });
    }
    companion.lifeEvents = companion.lifeEvents.slice(-200);
    const relationshipEvent = String(commit.relationship_event || '').trim();
    if (relationshipEvent && !(commit.agency?.episode_updates || []).some(item => item?.operation === 'remember')) {
        companionRecordEpisode(companion, {
            title: relationshipEvent.slice(0, 120), summary: relationshipEvent,
            emotionalMeaning: 'A relationship moment worth retaining beyond the recent transcript.',
            participants: ['player', companion.name], importance: 62,
            relationshipImpact: Number(commit.state?.relationship_change) || 0,
            emotionalTone: String(commit.state?.mood_label || ''), createdAt: nowMs
        }, nowMs);
    }
    [
        ['memory_write', 'observation', 'observed_behavior', 65],
        ['relationship_event', 'milestone', 'observed_behavior', 78],
        ['life_event', 'milestone', 'companion_statement', 68]
    ].forEach(([field, kind, memorySource, weight]) => {
        const text = String(commit[field] || '').trim();
        if (!text) return;
        (0, __hordeExtractPorts_________.upsertCompanionMemory)(companion, {
            text: text.slice(0, 500), kind, weight, source: memorySource,
            subject: field === 'life_event' ? companion.id : 'relationship',
            sourceMessageIds, certainty: field === 'memory_write' ? 82 : 100,
            createdAt: nowMs, updatedAt: nowMs
        });
    });
    const mediaMemory = String(commit.player_media_memory || '').trim().slice(0, 600);
    if (mediaMemory && sourceMessageIds.length) {
        const thread = (0, __hordeExtractPorts_________.getCompanionThread)(companion.id);
        const mediaMessages = thread.filter(message => sourceMessageIds.includes(message.id)
            && ['photo', 'voice'].includes(message.type));
        mediaMessages.forEach(message => { message.mediaDescription = mediaMemory; });
        if (mediaMessages.length) (0, __hordeExtractPorts_________.upsertCompanionMemory)(companion, {
            text: mediaMemory, kind: 'observation', source: 'observed_media', subject: 'player',
            certainty: 92, sourceMessageIds: mediaMessages.map(message => message.id),
            weight: 52, createdAt: nowMs, updatedAt: nowMs
        });
    }
    if (isPlainObject(commit.life_state)) {
        if (String(commit.life_state.outfit || '').trim()) {
            companion.currentOutfit = String(commit.life_state.outfit).trim().slice(0, 400);
        }
        if (String(commit.life_state.location_detail || '').trim()) {
            companion.currentLocationDetail = String(commit.life_state.location_detail).trim().slice(0, 300);
        }
        if (isPlainObject(commit.life_state.temporary_situation)) {
            const temporary = commit.life_state.temporary_situation;
            const activity = String(temporary.activity || '').trim();
            const reason = String(temporary.reason || '').trim();
            const duration = livingClamp(Math.round(Number(temporary.duration_minutes) || 0), 15, 720);
            if (activity && reason) {
                companion.lifeRuntime.temporarySituation = normalizeCompanionLifeRuntime({
                    temporarySituation: {
                        activity,
                        placeLabel: temporary.place_label,
                        withNames: temporary.with_names,
                        availability: temporary.availability,
                        outfit: commit.life_state.outfit,
                        startedAt: nowMs,
                        endsAt: nowMs + duration * 60000,
                        reason
                    }
                }).temporarySituation;
            }
        }
    }
    (Array.isArray(commit.commitments) ? commit.commitments : []).slice(0, 20).forEach(raw => {
        const action = raw?.action;
        if (action === 'create' && String(raw.text || '').trim()) {
            const dueMinutes = livingClamp(Number(raw.due_in_minutes) || 0, 0, 60 * 24 * 90);
            const semanticText = String(raw.text).trim().toLowerCase().replace(/\s+/g, ' ');
            const duplicate = companion.commitments.find(item => item.status === 'pending'
                && item.medium === raw.medium
                && String(item.text || '').trim().toLowerCase().replace(/\s+/g, ' ') === semanticText);
            if (duplicate) {
                if (dueMinutes) duplicate.dueAt = nowMs + dueMinutes * 60 * 1000;
                return;
            }
            companion.commitments.push((0, __hordeExtractPorts_________.normalizeCompanionCommitment)({
                text: raw.text,
                medium: raw.medium,
                dueAt: dueMinutes ? nowMs + dueMinutes * 60 * 1000 : 0,
                createdAt: nowMs
            }));
            companionRecordContinuityEvent(companion, {
                type: 'commitment', summary: `Made a commitment: ${String(raw.text).trim()}`,
                certainty: 100, createdAt: nowMs, perceivedAt: nowMs
            });
            return;
        }
        const existing = companion.commitments.find(item => item.id === raw?.id && item.status === 'pending');
        if (existing && ['fulfill', 'cancel'].includes(action)) {
            existing.status = action === 'fulfill' ? 'fulfilled' : 'cancelled';
            existing.resolvedAt = nowMs;
            companionRecordContinuityEvent(companion, {
                type: 'commitment',
                summary: `${action === 'fulfill' ? 'Fulfilled' : 'Cancelled'} commitment: ${existing.text}`,
                certainty: 100, createdAt: nowMs, perceivedAt: nowMs
            });
        }
    });
    if (commit.photo?.decision === 'postpone' && Number(commit.photo.due_in_minutes) > 0) {
        const text = String(commit.photo.reason || 'Send the promised photo').trim();
        if (!companion.commitments.some(item => item.status === 'pending' && item.medium === 'photo'
            && String(item.text).trim().toLowerCase() === text.toLowerCase())) {
            companion.commitments.push((0, __hordeExtractPorts_________.normalizeCompanionCommitment)({
                text, medium: 'photo',
                dueAt: nowMs + livingClamp(Number(commit.photo.due_in_minutes), 1, 60 * 24 * 30) * 60 * 1000,
                createdAt: nowMs
            }));
        }
    }
    const fulfillOldest = medium => {
        const pending = companion.commitments.find(item => item.status === 'pending' && item.medium === medium);
        if (pending) {
            pending.status = 'fulfilled';
            pending.resolvedAt = nowMs;
        }
    };
    if (commit.photo?.decision === 'send') {
        fulfillOldest('photo');
        (0, __hordeExtractPorts_________.companionRecordMilestone)(companion, { type: 'first_photo', summary: `${companion.name} chose to send the player a photo.` }, nowMs);
    }
    if (commit.voice_note?.decision === 'send') {
        fulfillOldest('voice');
        (0, __hordeExtractPorts_________.companionRecordMilestone)(companion, { type: 'first_voice_note', summary: `${companion.name} chose to send the player a voice note.` }, nowMs);
    }
    companion.commitments = companion.commitments.slice(-100);
    if (String(commit.persona_visual_memory || '').trim()) {
        const activePersona = (0, __hordeExtractPorts_________.companionActivePersona)(companion);
        if (activePersona?.avatar) {
            companion.personaVisualMemory = {
                personaId: activePersona.id,
                avatarFingerprint: (0, __hordeExtractPorts_________.companionMediaFingerprint)(activePersona.avatar),
                description: String(commit.persona_visual_memory).trim().slice(0, 600),
                seenAt: nowMs
            };
        }
    }
    const video = commit.video_clip;
    if (isPlainObject(video) && video.decision && video.decision !== 'none') {
        const existing = [...companion.videoJobs].reverse().find(job =>
            job.status === 'requested' && (!video.request_id || job.id === video.request_id));
        if (existing) {
            existing.status = video.decision === 'accept' || video.decision === 'counter'
                ? 'accepted' : video.decision === 'refuse' ? 'refused' : 'requested';
            existing.concept = String(video.concept || existing.requestText).trim().slice(0, 1800);
            existing.caption = String(video.caption || '').trim().slice(0, 1200);
            existing.clipType = ['selfie', 'dance', 'outfit', 'storytime', 'day_in_life', 'comedy', 'trend', 'custom'].includes(video.clip_type)
                ? video.clip_type : existing.clipType;
            existing.cameraRig = ['selfie', 'handheld', 'fixed'].includes(video.camera_rig)
                ? video.camera_rig : existing.cameraRig;
            existing.reason = String(video.reason || '').trim().slice(0, 1000);
            existing.updatedAt = nowMs;
        }
    }
}

function applyCompanionSocialPostCommit(companion, commit, nowMs, source = 'turn') {
    const raw = commit?.social_post;
    if (!companion.socialFeedEnabled || raw?.decision !== 'post') return null;
    if (companion.socialPostFrequency === 'manual' && source !== 'manual') return null;
    // The feed is a life surface, not a second transcript. Even if a model
    // eagerly proposes a post on every turn, keep public activity human-scale.
    const lastPostAt = Number(companion.socialFeedRuntime?.lastPostAt) || 0;
    if (source !== 'manual' && lastPostAt && nowMs - lastPostAt < (0, __hordeExtractPorts_________.companionSocialMinimumGapMs)(companion)) return null;
    const allowedTypes = companion.socialContentTypes?.length ? companion.socialContentTypes : ['everyday'];
    const category = allowedTypes.includes(raw.category) ? raw.category : allowedTypes[0];
    const monetized = companion.socialMonetization !== 'none';
    const visibility = monetized && ['public', 'followers', 'subscribers', 'paid'].includes(raw.visibility)
        ? raw.visibility : 'public';
    const text = String(raw.text || '').trim().slice(0, 1200);
    const wantsPhoto = raw.kind === 'photo' && companion.socialFeedImages && companion.allowPhotos
        && String(raw.scene || '').trim();
    if (!text && !wantsPhoto) return null;
    const post = (0, __hordeExtractPorts_________.normalizeCompanionSocialPost)({
        text,
        kind: wantsPhoto ? 'photo' : 'status',
        scene: wantsPhoto ? String(raw.scene).trim() : '',
        category,
        visibility,
        unlockPrice: visibility === 'paid'
            ? livingClamp(Number(raw.unlock_price) || companion.socialSubscriptionPrice || 10, 0, 1000000) : 0,
        pending: wantsPhoto,
        createdAt: nowMs,
        lifeAnchor: String(raw.reason || '').trim(),
        source
    });
    companion.socialPosts.push(post);
    companion.socialPosts = companion.socialPosts.slice(-200);
    companion.socialFeedRuntime.lastPostAt = nowMs;
    companion.socialFeedRuntime.nextPostAt = (0, __hordeExtractPorts_________.companionNextSocialPostAt)(companion, nowMs);
    companion.socialFeedRuntime.lastError = '';
    companion.socialFeedRuntime.lastErrorAt = 0;
    companion.socialFeedRuntime.consecutiveFailures = 0;
    companionRecordContinuityEvent(companion, {
        type: 'social_post',
        summary: `They posted ${wantsPhoto ? 'a photo' : 'a status'}: “${text || raw.scene}”`,
        interpretation: String(raw.reason || '').trim(), certainty: 100,
        createdAt: nowMs, perceivedAt: nowMs, dedupeKey: `social_post:${post.id}`
    });
    return wantsPhoto ? post : null;
}
return { applyCompanionAgencyCommit, applyCompanionTurnCommit, applyCompanionSocialPostCommit };
}
__hordeExtractRoot_________.HordeCompanionTurn = { create };
})(globalThis);
