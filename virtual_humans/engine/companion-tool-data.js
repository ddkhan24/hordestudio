(function(root) {
function createCOMPANION_TURN_COMMIT_TOOL(COMPANION_CONVERSATION_SCHEMA, COMPANION_MOOD_LABELS, COMPANION_EMOTIONS, COMPANION_INTIMACY_AFTEREFFECTS, COMPANION_SOCIAL_CONTENT_TYPES) { return {
    type: 'function',
    function: {
        name: 'commit_human_turn',
        description: 'MANDATORY private simulation receipt for every reply. Commit emotional state and explicitly decide whether each enabled medium is being used, refused, postponed, or not relevant.',
        parameters: {
            type: 'object',
            properties: {
                state: {
                    type: 'object',
                    properties: {
                        conversation: COMPANION_CONVERSATION_SCHEMA,
                        valence_change: { type: 'number' },
                        arousal_change: { type: 'number' },
                        mood_label: { type: 'string', enum: [...COMPANION_MOOD_LABELS] },
                        relationship_change: { type: 'number' },
                        trust_change: { type: 'number', description: '-20 to 20' },
                        warmth_change: { type: 'number', description: '-20 to 20' },
                        attraction_change: { type: 'number', description: '-20 to 20' },
                        resentment_change: { type: 'number', description: '-20 to 20' },
                        stability_change: { type: 'number', description: '-20 to 20' },
                        familiarity_change: { type: 'number', description: 'Evidence-based change in how well they actually know one another.' },
                        respect_change: { type: 'number', description: 'Change in regard for the player, independent of warmth.' },
                        comfort_change: { type: 'number', description: 'Change in ease and felt interpersonal comfort.' },
                        dependence_change: { type: 'number', description: 'Change in practical or emotional reliance; normally changes very slowly.' },
                        fear_change: { type: 'number', description: 'Player-directed fear only, not unrelated anxiety.' },
                        obligation_change: { type: 'number', description: 'Change in felt debt, duty or responsibility toward the player.' },
                        power_imbalance_change: { type: 'number', description: 'Positive means the player gained leverage; negative means this person gained leverage.' },
                        compatibility_change: { type: 'number', description: 'Change in perceived fit, independent of attraction.' },
                        emotion_appraisal: {
                            type: 'object',
                            description: 'Private appraisal of what actually happened before changing emotion.',
                            properties: {
                                summary: { type: 'string', description: 'Concise factual trigger, not interpretation presented as fact.' },
                                goal_impact: { type: 'number', description: '-100 obstructed to 100 supported.' },
                                threat: { type: 'number', description: '0 to 100 perceived threat.' },
                                loss: { type: 'number', description: '0 to 100 perceived loss.' },
                                novelty: { type: 'number', description: '0 to 100 unexpectedness.' },
                                norm_violation: { type: 'number', description: '0 to 100 violation of values or boundaries.' },
                                control: { type: 'number', description: '0 to 100 perceived ability to affect the outcome.' },
                                certainty: { type: 'number', description: '0 to 100 confidence in the interpretation.' },
                                social_safety: { type: 'number', description: '0 to 100 felt interpersonal safety.' },
                                responsibility: { type: 'string', enum: ['player', 'self', 'other', 'circumstance', 'unclear'] }
                            },
                            required: ['goal_impact', 'threat', 'loss', 'novelty', 'norm_violation', 'control', 'certainty', 'social_safety', 'responsibility']
                        },
                        emotion_changes: {
                            type: 'object',
                            description: 'Optional -30 to 30 refinements to the appraisal-derived felt emotions.',
                            properties: Object.fromEntries(COMPANION_EMOTIONS.map(emotion => [emotion, { type: 'number', description: '-30 to 30' }]))
                        },
                        toward_player_emotions: {
                            type: 'object',
                            description: 'Only -30 to 30 changes genuinely directed at the player, never unrelated spillover.',
                            properties: Object.fromEntries(COMPANION_EMOTIONS.map(emotion => [emotion, { type: 'number', description: '-30 to 30' }]))
                        },
                        masking_change: { type: 'number', description: '-30 to 30. Positive hides more of what is felt; negative reveals more.' },
                        delayed_reaction_minutes: { type: 'integer', description: '0 to 4320. Delay part of the emotional reaction only when justified.' },
                        emotional_trigger: { type: 'string', description: 'Private factual trigger attached to a delayed reaction.' },
                        energy_change: { type: 'number', description: '-30 to 30. Use only when this exchange materially energizes or drains you.' },
                        stress_change: { type: 'number', description: '-30 to 30. Immediate regulation pressure caused or relieved by this exchange.' },
                        social_need_change: { type: 'number', description: '-30 to 30. Positive means more lonely/disconnected; negative means socially nourished.' },
                        anger_change: { type: 'number', description: '-30 to 30. Anger caused or relieved by this exchange; do not equate all negative emotion with anger.' },
                        intoxication_change: { type: 'number', description: '-30 to 30. Non-zero only when alcohol use is visibly established in life state or the reply.' },
                        desire_change: { type: 'number', description: '-30 to 30. Adult private libido pressure; independent of trust and not necessarily directed at the player.' },
                        sexual_arousal_change: { type: 'number', description: '-30 to 30. Momentary adult sexual activation from a relevant impulse or established intimate context; ordinary kindness is not a trigger.' },
                        sexual_frustration_change: { type: 'number', description: '-30 to 30. Unresolved desire pressure, not anger and not entitlement.' },
                        intimacy_outcome: { type: 'string', enum: [...COMPANION_INTIMACY_AFTEREFFECTS], description: 'Private aftereffect only for an outcome visibly established by this exchange or authoritative life context.' },
                        sexual_cooldown_minutes: { type: 'integer', description: '0 to 1440. Temporary refractory, reflective or emotional space after an established intimate outcome.' },
                        cool_off_minutes: { type: 'integer', description: '0 to 1440. Time genuinely needed before engaging again after conflict.' },
                        cooldown_reason: { type: 'string', description: 'Private factual reason for needing space.' },
                        trauma_add: {
                            type: 'object',
                            properties: { label: { type: 'string' }, severity: { type: 'number' } }
                        }
                    },
                    required: ['valence_change', 'arousal_change', 'mood_label', 'relationship_change', 'emotion_appraisal']
                },
                photo: {
                    type: 'object',
                    properties: {
                        decision: { type: 'string', enum: ['none', 'send', 'refuse', 'postpone', 'negotiate'] },
                        scene: { type: 'string' },
                        caption: { type: 'string' },
                        capture_type: {
                            type: 'string',
                            enum: ['auto', 'front_camera_selfie', 'mirror_selfie', 'group_selfie', 'timer_or_propped', 'taken_by_someone'],
                            description: 'How the camera is physically operated. Use taken_by_someone only when that person is actually present.'
                        },
                        photographer: { type: 'string', description: 'Name of the person actually present and holding the camera. Only for taken_by_someone.' },
                        due_in_minutes: { type: 'integer', description: 'When postponing, a realistic estimate before you may follow through. Omit if you made no promise.' },
                        reason: { type: 'string', description: 'Private concise reason for the decision; never shown as narration.' }
                    },
                    required: ['decision']
                },
                voice_note: {
                    type: 'object',
                    properties: {
                        decision: { type: 'string', enum: ['none', 'send', 'refuse', 'postpone'] },
                        text: { type: 'string' },
                        reason: { type: 'string' }
                    },
                    required: ['decision']
                },
                video_clip: {
                    type: 'object',
                    description: 'Respond to an explicit player clip request. Never propose or generate a clip autonomously. Accept only when the request fits your personality, boundaries, present situation and configured video permission; otherwise refuse, postpone or counter with a more plausible version.',
                    properties: {
                        decision: { type: 'string', enum: ['none', 'accept', 'refuse', 'postpone', 'counter'] },
                        request_id: { type: 'string' },
                        concept: { type: 'string', description: 'The final agreed visual concept, grounded in current place, outfit and company.' },
                        caption: { type: 'string' },
                        clip_type: { type: 'string', enum: ['selfie', 'dance', 'outfit', 'storytime', 'day_in_life', 'comedy', 'trend', 'custom'] },
                        camera_rig: { type: 'string', enum: ['selfie', 'handheld', 'fixed'] },
                        dialogue: { type: 'string', description: 'Optional short spoken line when native audio is enabled.' },
                        reason: { type: 'string', description: 'Private grounded reason for the decision.' }
                    },
                    required: ['decision']
                },
                relationship_event: { type: 'string', description: 'Optional factual relationship milestone or rupture established by this exchange.' },
                memory_write: { type: 'string', description: 'Optional durable fact worth remembering after the short-term transcript expires.' },
                persona_visual_memory: { type: 'string', description: 'When the player profile image is newly supplied, a neutral concise visual description of only what is visibly present. Blank otherwise.' },
                player_media_memory: { type: 'string', description: 'When the player sends a photo or voice note, a concise factual description/transcript worth retaining for this message. Never invent unseen details.' },
                social_post: {
                    type: 'object',
                    description: 'Optional post to the simulated social feed. Obey the authored frequency, content categories, photo ratio, audience, writing voice and custom rules.',
                    properties: {
                        decision: { type: 'string', enum: ['none', 'post'] },
                        kind: { type: 'string', enum: ['status', 'photo'] },
                        category: { type: 'string', enum: COMPANION_SOCIAL_CONTENT_TYPES },
                        visibility: { type: 'string', enum: ['public', 'followers', 'subscribers', 'paid'] },
                        unlock_price: { type: 'number', description: 'Fictional roleplay price only when visibility is paid.' },
                        text: { type: 'string' },
                        scene: { type: 'string', description: 'Grounded photo-generation scene for a photo post.' },
                        reason: { type: 'string', description: 'Private grounding reason.' }
                    },
                    required: ['decision']
                },
                life_event: { type: 'string', description: 'Optional concrete event in your own life that became canon in this exchange.' }
                ,
                commitments: {
                    type: 'array',
                    description: 'Promises or plans that now require future follow-through, or resolutions of an existing commitment.',
                    items: {
                        type: 'object',
                        properties: {
                            action: { type: 'string', enum: ['create', 'fulfill', 'cancel'] },
                            id: { type: 'string', description: 'Existing commitment ID when fulfilling or cancelling.' },
                            text: { type: 'string' },
                            medium: { type: 'string', enum: ['text', 'photo', 'voice', 'call', 'link'] },
                            due_in_minutes: { type: 'integer' }
                        },
                        required: ['action']
                    }
                },
                life_state: {
                    type: 'object',
                    description: 'Only concrete continuity established in the visible response. A temporary situation is a bounded deviation from the generated schedule, never an unmentioned invention.',
                    properties: {
                        outfit: { type: 'string' },
                        location_detail: { type: 'string' },
                        temporary_situation: {
                            type: 'object',
                            properties: {
                                activity: { type: 'string' },
                                place_label: { type: 'string' },
                                with_names: { type: 'array', items: { type: 'string' } },
                                availability: { type: 'string', enum: ['available', 'busy', 'private'] },
                                duration_minutes: { type: 'integer', description: '15 to 720 minutes.' },
                                reason: { type: 'string', description: 'The visible fact that established this deviation.' }
                            },
                            required: ['activity', 'duration_minutes', 'reason']
                        }
                    }
                },
                agency: {
                    type: 'object',
                    description: 'Private perception, interpretation and intention receipt. Record what was actually perceived, then the fallible meaning assigned to it and the reason for the chosen action.',
                    properties: {
                        perceived_event: { type: 'string', description: 'Concrete information actually seen or heard. Never include unread messages or hidden facts.' },
                        interpretation: { type: 'string', description: 'The person’s fallible private interpretation. May be uncertain or wrong.' },
                        confidence: { type: 'number', description: '0 to 100 confidence in that interpretation.' },
                        decision: { type: 'string', description: 'What they chose to do or not do this turn.' },
                        pressures: { type: 'array', items: { type: 'string' }, description: 'Up to six competing motives, obligations, emotions or constraints that mattered.' },
                        conversation_goal: {
                            type: 'object',
                            description: 'The private purpose of this reply. Choose one purpose before writing; it is not shown to the player.',
                            properties: {
                                type: { type: 'string', enum: ['respond', 'learn', 'connect', 'impress', 'flirt', 'reassure', 'seek_reassurance', 'entertain', 'sell', 'obtain_money', 'recruit', 'avoid_disclosure', 'change_subject', 'test_boundary', 'enforce_boundary', 'repair', 'deescalate', 'delay_commitment', 'end_conversation', 'maintain_access', 'practical', 'other'] },
                                objective: { type: 'string' },
                                reason: { type: 'string' }
                            },
                            required: ['type', 'objective', 'reason']
                        },
                        player_model_updates: {
                            type: 'array',
                            description: 'Update what this person believes about the player. A profile is a public claim; repeated observed conduct is a demonstrated pattern.',
                            items: { type: 'object', properties: {
                                operation: { type: 'string', enum: ['add', 'upsert', 'reinforce', 'weaken', 'revise', 'discard'] },
                                id: { type: 'string' },
                                kind: { type: 'string', enum: ['public_claim', 'stated_fact', 'demonstrated_pattern', 'inferred_motive', 'perceived_player_view'] },
                                statement: { type: 'string' },
                                source: { type: 'string', enum: ['persona', 'player_statement', 'observed_behavior', 'social_interaction', 'third_party', 'inference'] },
                                confidence: { type: 'number' },
                                evidence: { type: 'array', items: { type: 'string' } }
                            }, required: ['operation', 'kind', 'statement', 'source', 'confidence'] }
                        },
                        boundary_updates: {
                            type: 'array',
                            items: { type: 'object', properties: {
                                operation: { type: 'string', enum: ['create', 'update', 'test', 'respect', 'violate', 'retire'] },
                                id: { type: 'string' }, topic: { type: 'string' }, rule: { type: 'string' },
                                strength: { type: 'string', enum: ['preference', 'soft', 'firm', 'hard'] },
                                source: { type: 'string', enum: ['authored', 'stated', 'inferred', 'event'] }
                            }, required: ['operation'] }
                        },
                        truth_updates: {
                            type: 'array',
                            description: 'Private truth ledger. Create only a fact already established about this person or a lie/omission the visible reply actually introduces.',
                            items: { type: 'object', properties: {
                                operation: { type: 'string', enum: ['create', 'update', 'tell', 'disclose', 'discover'] },
                                id: { type: 'string' }, truth: { type: 'string' }, told_player: { type: 'string' },
                                cover_story: { type: 'string' }, discovery_risk: { type: 'number' }, emotional_cost: { type: 'number' }
                            }, required: ['operation'] }
                        },
                        milestones: {
                            type: 'array',
                            items: { type: 'object', properties: {
                                type: { type: 'string', enum: ['first_message', 'first_joke', 'first_photo', 'first_voice_note', 'first_call', 'first_conflict', 'first_apology', 'first_secret', 'first_meeting', 'betrayal', 'reconciliation', 'other'] },
                                summary: { type: 'string' }
                            }, required: ['type', 'summary'] }
                        },
                        belief_updates: {
                            type: 'array', items: { type: 'object', properties: {
                                subject: { type: 'string' }, proposition: { type: 'string' }, confidence: { type: 'number' },
                                basis: { type: 'string' }, evidence_strength: { type: 'number' },
                                action: { type: 'string', enum: ['add', 'reinforce', 'weaken', 'revise', 'discard'] }, id: { type: 'string' }
                            }, required: ['proposition', 'confidence', 'action'] }
                        },
                        intention_updates: {
                            type: 'array', items: { type: 'object', properties: {
                                action: { type: 'string' }, kind: { type: 'string', enum: ['reply', 'relationship', 'life', 'social', 'commitment', 'avoidance'] },
                                reason: { type: 'string' }, operation: { type: 'string', enum: ['create', 'complete', 'abandon', 'block'] },
                                id: { type: 'string' }, priority: { type: 'number' }, due_in_minutes: { type: 'integer' },
                                channel: { type: 'string', enum: ['text', 'photo', 'voice', 'call', 'social', 'internal'] },
                                execution_mode: { type: 'string', enum: ['reach_out', 'social_post', 'remind', 'commitment', 'internal'] },
                                outcome: { type: 'string' }
                            }, required: ['operation'] }
                        },
                        episode_updates: {
                            type: 'array', items: { type: 'object', properties: {
                                operation: { type: 'string', enum: ['remember', 'reinterpret', 'archive'] }, id: { type: 'string' },
                                title: { type: 'string' }, summary: { type: 'string' }, emotional_meaning: { type: 'string' },
                                participants: { type: 'array', items: { type: 'string' } }, importance: { type: 'number' },
                                emotional_tone: { type: 'string' }, relationship_impact: { type: 'number' },
                                thread_ids: { type: 'array', items: { type: 'string' } }
                            }, required: ['operation'] }
                        },
                        thread_updates: {
                            type: 'array', items: { type: 'object', properties: {
                                topic: { type: 'string' }, summary: { type: 'string' }, stakes: { type: 'string' },
                                operation: { type: 'string', enum: ['open', 'escalate', 'dormant', 'resolve'] },
                                id: { type: 'string' }, salience: { type: 'number' }
                            }, required: ['operation'] }
                        }
                    },
                    required: ['perceived_event', 'interpretation', 'confidence', 'decision', 'pressures', 'conversation_goal']
                }
            },
            required: ['state', 'photo', 'voice_note', 'video_clip']
        }
    }
}; }

function createCOMPANION_OBSERVER_COMMIT_TOOL(COMPANION_TURN_COMMIT_TOOL) { return Object.freeze({
    type: 'function',
    function: {
        name: 'commit_human_turn',
        description: 'Private evidence-backed state transaction for an exchange that has already been shown to the player.',
        parameters: {
            type: 'object',
            properties: Object.fromEntries([
                'state', 'relationship_event', 'memory_write', 'persona_visual_memory',
                'player_media_memory', 'life_event', 'commitments', 'life_state', 'agency'
            ].map(key => [key, COMPANION_TURN_COMMIT_TOOL.function.parameters.properties[key]])),
            required: ['state']
        }
    }
}); }

function createCOMPANION_STATE_TOOL(COMPANION_MOOD_LABELS, COMPANION_EMOTIONS, COMPANION_INTIMACY_AFTEREFFECTS) { return Object.freeze({
    type: 'function',
    function: {
        name: 'companion_state',
        description: "Report how this exchange affected you emotionally. Called every reply — small changes are normal and expected, not just big swings.",
        parameters: {
            type: 'object',
            properties: {
                activity_goal: { type: 'object', description: 'An intention to execute a supported activity; never claim it is already done.', properties: { kind: { type: 'string', enum: ['recovery', 'meal', 'focus'] }, label: { type: 'string' } }, required: ['kind'] },
                conversation: COMPANION_CONVERSATION_SCHEMA,
                conversation_goal: COMPANION_TURN_COMMIT_TOOL.function.parameters.properties.agency.properties.conversation_goal,
                commitments: COMPANION_TURN_COMMIT_TOOL.function.parameters.properties.commitments,
                valence_change: { type: 'number', description: '-40 to 40. How much better or worse this exchange made you feel.' },
                arousal_change: { type: 'number', description: '-40 to 40. How much calmer or more activated/anxious you now feel.' },
                mood_label: { type: 'string', enum: [...COMPANION_MOOD_LABELS], description: 'The single word that best names your mood now.' },
                relationship_change: { type: 'number', description: '-20 to 20. How this exchange moved your feelings toward the player.' },
                trust_change: { type: 'number', description: '-20 to 20. Evidence-based change in trust.' },
                warmth_change: { type: 'number', description: '-20 to 20. Change in emotional warmth or fondness.' },
                attraction_change: { type: 'number', description: '-20 to 20. Change in attraction; zero unless the relationship actually carries it.' },
                resentment_change: { type: 'number', description: '-20 to 20. Change in stored resentment.' },
                stability_change: { type: 'number', description: '-20 to 20. Change in how secure or volatile the connection feels.' },
                familiarity_change: { type: 'number' },
                respect_change: { type: 'number' },
                comfort_change: { type: 'number' },
                dependence_change: { type: 'number' },
                fear_change: { type: 'number' },
                obligation_change: { type: 'number' },
                power_imbalance_change: { type: 'number' },
                compatibility_change: { type: 'number' },
                emotion_appraisal: {
                    type: 'object',
                    properties: {
                        summary: { type: 'string' }, goal_impact: { type: 'number' }, threat: { type: 'number' },
                        loss: { type: 'number' }, novelty: { type: 'number' }, norm_violation: { type: 'number' },
                        control: { type: 'number' }, certainty: { type: 'number' }, social_safety: { type: 'number' },
                        responsibility: { type: 'string', enum: ['player', 'self', 'other', 'circumstance', 'unclear'] }
                    }
                },
                emotion_changes: { type: 'object', properties: Object.fromEntries(COMPANION_EMOTIONS.map(emotion => [emotion, { type: 'number' }])) },
                toward_player_emotions: { type: 'object', properties: Object.fromEntries(COMPANION_EMOTIONS.map(emotion => [emotion, { type: 'number' }])) },
                masking_change: { type: 'number', description: '-30 to 30.' },
                delayed_reaction_minutes: { type: 'integer', description: '0 to 4320.' },
                emotional_trigger: { type: 'string' },
                energy_change: { type: 'number', description: '-30 to 30. Immediate energy change.' },
                stress_change: { type: 'number', description: '-30 to 30. Immediate stress change.' },
                social_need_change: { type: 'number', description: '-30 to 30. Positive is more disconnected; negative is socially nourished.' },
                anger_change: { type: 'number', description: '-30 to 30. Anger caused or relieved.' },
                intoxication_change: { type: 'number', description: '-30 to 30, only with established alcohol use.' },
                desire_change: { type: 'number', description: '-30 to 30. Adult libido pressure, independent of trust.' },
                sexual_arousal_change: { type: 'number', description: '-30 to 30. Momentary sexual activation from relevant context.' },
                sexual_frustration_change: { type: 'number', description: '-30 to 30. Unresolved desire pressure without entitlement.' },
                intimacy_outcome: { type: 'string', enum: [...COMPANION_INTIMACY_AFTEREFFECTS] },
                sexual_cooldown_minutes: { type: 'integer', description: '0 to 1440.' },
                cool_off_minutes: { type: 'integer', description: '0 to 1440 minutes before they want to engage again.' },
                cooldown_reason: { type: 'string' },
                trauma_add: {
                    type: 'object',
                    description: 'Only when something genuinely wounding just happened — not for ordinary disagreements.',
                    properties: { label: { type: 'string' }, severity: { type: 'number' } }
                }
            },
            required: ['valence_change', 'arousal_change', 'mood_label', 'relationship_change']
        }
    }
}); }

function createCOMPANION_TOOLS(COMPANION_TURN_COMMIT_TOOL, COMPANION_STATE_TOOL, COMPANION_SEND_PHOTO_TOOL, COMPANION_SEND_VOICE_TOOL, COMPANION_SHARE_LINK_TOOL, COMPANION_SOCIAL_POST_TOOL, COMPANION_WEB_SEARCH_TOOL) { return Object.freeze([
    COMPANION_TURN_COMMIT_TOOL, COMPANION_STATE_TOOL, COMPANION_SEND_PHOTO_TOOL,
    COMPANION_SEND_VOICE_TOOL, COMPANION_SHARE_LINK_TOOL
]); }

function createVH_DRAFT_COMPLETION_SECTIONS(VH_LIFE_POLICY_LABELS) { return {
    socialCircle: 'people',
    wardrobe: 'saved outfits',
    styleProfiles: 'wardrobe styles',
    peopleLives: 'independent supporting lives',
    routes: 'estimated travel connections',
    referencePlan: 'reference plans',
    places: 'places',
    rooms: 'rooms',
    personalCalendar: 'birthdays and important dates',
    weeklySchedule: 'commitments',
    activityOptions: 'activities', ...VH_LIFE_POLICY_LABELS,finance:'income and costs',sleepPolicy:'sleep needs',breakPolicy:'food access and breaks'
}; }

function createDEFAULT_DRAFT_COMPLETION_SECTIONS(VH_LIFE_POLICY_LABELS) { return ['places', 'socialCircle', 'wardrobe', 'styleProfiles', 'rooms', 'personalCalendar', 'weeklySchedule', 'activityOptions', 'peopleLives', 'routes', 'referencePlan','finance','sleepPolicy','breakPolicy',...Object.keys(VH_LIFE_POLICY_LABELS).filter(k=>k!=='socialPrivateVisitPermissions')]; }
root.HordeCompanionToolData = { createCOMPANION_TURN_COMMIT_TOOL, createCOMPANION_OBSERVER_COMMIT_TOOL, createCOMPANION_STATE_TOOL, createCOMPANION_TOOLS, createVH_DRAFT_COMPLETION_SECTIONS, createDEFAULT_DRAFT_COMPLETION_SECTIONS };
})(globalThis);
