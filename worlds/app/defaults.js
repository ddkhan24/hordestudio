const WORLD_PLAYER_INPUT_FIDELITY = '[PLAYER WORDING AND INTENT]\nOn player-action turns, the final user message is the player\'s complete action. Continue immediately with its consequence, an NPC response, or a new event; never open by restating, paraphrasing, or re-voicing the player\'s words or attempted action. Do not rewrite their dialogue as a new speech. An NPC may naturally quote a relevant phrase when responding, with its speaker clearly attributed. Preserve the player\'s intent: do not invent motives, threats, promises, permissions, refusals or actions for them. Minor typo interpretation must preserve meaning, negation, actor, target and scope. If unclear wording would change an action or its consequences, ask a brief in-character clarification and leave that part unresolved.';

const WORLD_PLAYER_INPUT_NOTATION = '[OPTIONAL PLAYER NOTATION]\nText the player puts in quotation marks ("..." or “...”) is spoken aloud by the player. Text the player puts between asterisks (*...*) describes an action the player attempts. The player may mix both in one message. Plain unmarked text remains fully valid: classify its meaning from context. A spoken request for an NPC to act does not mean the player performed that physical action. Keep the player’s exact words and intent.';

const LEGACY_PINNED_STARTER_WORLD_MODELS = Object.freeze({
    world_vaelora_living_realm: 'openrouter/auto',
    world_bellwether_2005: 'openrouter/auto',
    world_aldenmere: 'deepseek/deepseek-v4-pro'
});

const WORLD_MEDIA_SCHEMA_VERSION = 1;

const WORLD_MEDIA_ASSET_LIMIT = 10000;

const WORLD_MEDIA_ASSET_BYTES_LIMIT = 8_000_000;

const ENGINE_STATE_KEYS = Object.freeze([
    'location_id', 'location_introduced', 'location_state_updates', 'npc_moves', 'stat_changes',
    'stat_change_cause', 'capability_progress', 'transactions', 'checks', 'player_condition_updates', 'inventory_add',
    'inventory_remove', 'npc_observations', 'npc_introduced', 'npc_goal_updates', 'access_grants',
    'npc_disposition_changes', 'npc_relationship_updates', 'npc_status_changes', 'schedule_updates',
    'world_events', 'faction_updates', 'economy_updates', 'player_preference_updates',
    'player_identity_update', 'threads_update', 'time_skip_minutes', 'ledger_update', 'quests_update', 'outfit_update'
]);

const WORLD_TURN_EVENT_TYPES = Object.freeze([
    'movement', 'escort', 'activity', 'interaction', 'outfit', 'inventory', 'condition',
    'time', 'observation', 'status', 'relationship', 'quest', 'discovery',
    'environment', 'dialogue', 'other'
]);

const WORLD_RESTRAINT_REPAIR_RULE = '\nIf the player actually frees a bound NPC, use a completed interaction event with actor_id:"player", participants:["exact NPC ID"] and evidence of the release, then set that NPC’s unbound activity in entity_updates. An explicit agreement to follow needs a separate completed escort join event with the NPC as actor. Never invent per-NPC state_updates flags such as tomas_bound.';

const WORLD_LEDGER_HOT_LINES = 100;

const WORLD_LEDGER_HOT_CHARS = 24000;

const WORLD_STUDIO_PAGE_SIZE = 24;

const WORLD_DIRECTORY_DEPTHS = ['background', 'recurring', 'core'];

const WORLD_SCHEMA_VERSION = 4;

const WORLD_SCHEMA_LABEL = 'Roles, knowledge provenance & consequence lifecycle';

const WORLD_TRAVEL_MODES = Object.freeze({
    walk: 'Walk', swim: 'Swim', road: 'Road', bus: 'Bus', taxi: 'Taxi', car: 'Drive', ferry: 'Ferry', train: 'Train', boat: 'Boat',
    horse: 'Horse', carriage: 'Carriage', caravan: 'Caravan', air: 'Air',
    dragon: 'Dragon', portal: 'Portal', custom: 'Custom'
});

const WORLD_MAP_TYPES = new Set(['region', 'transit', 'route', 'building', 'outdoor', 'room', 'area']);

const WORLD_HISTORY_PAGE_SIZE = 20;

const WORLD_MESSAGE_WINDOW_SIZE = 160;

const WORLD_MESSAGE_WINDOW_MAX = 240;

const WORLD_MODEL_ATTEMPT_LIMIT = 120;

const WORLD_DEBUG_ENABLED_KEY = 'horde_world_debug_enabled_v1';

const WORLD_DEBUG_LIMIT = 20;

const WORLD_DEBUG_ACTIVITY_LIMIT = 300;

const WORLD_DEBUG_ACTIVITY_BYTES = 384000;

const WORLD_RULE_MODULE_KEYS = Object.freeze([
    'stats',
    'health',
    'conditions',
    'checks',
    'inventory',
    'equipment',
    'commerce',
    'quests',
    'relationships',
    'schedules',
    'livingWorld'
]);

const WORLD_OPTIONAL_RPG_MODULE_KEYS = Object.freeze([
    'stats', 'health', 'conditions', 'checks', 'equipment', 'commerce', 'quests'
]);

const WORLD_RULE_PROFILES = Object.freeze({
    pure_narrative: {
        name: 'Pure Narrative',
        description: 'No stats, dice, quests, economy, schedules, or simulation. World objects, ownership, movement, memory, canon, and NPC identity still persist.',
        modules: {
            stats: false, health: false, conditions: false, checks: false,
            inventory: true, equipment: false, commerce: false, quests: false, relationships: false,
            schedules: false, livingWorld: false
        }
    },
    slice_of_life: {
        name: 'Slice of Life',
        description: 'Relationships, routines, money, possessions, and a living community—without mandatory combat, health, dice, or quest structure.',
        modules: {
            stats: true, health: false, conditions: false, checks: false,
            inventory: true, equipment: false, commerce: true, quests: false, relationships: true,
            schedules: true, livingWorld: true
        }
    },
    mystery: {
        name: 'Mystery',
        description: 'Clues, inventory, quests, consequential checks, relationships, schedules, and evolving suspects—without mandatory health or combat.',
        modules: {
            stats: true, health: false, conditions: true, checks: true,
            inventory: true, equipment: true, commerce: false, quests: true, relationships: true,
            schedules: true, livingWorld: true
        }
    },
    adventure: {
        name: 'Adventure',
        description: 'Stats, health, conditions, checks, inventory, commerce, quests, relationships, and world events. NPC schedules remain optional.',
        modules: {
            stats: true, health: true, conditions: true, checks: true,
            inventory: true, equipment: true, commerce: true, quests: true, relationships: true,
            schedules: false, livingWorld: true
        }
    },
    full_rpg: {
        name: 'Full RPG Simulation',
        description: 'Every available rules and simulation module is enabled.',
        modules: {
            stats: true, health: true, conditions: true, checks: true,
            inventory: true, equipment: true, commerce: true, quests: true, relationships: true,
            schedules: true, livingWorld: true
        }
    }
});

const QUEST_STATUSES = new Set(['active', 'completed', 'failed', 'abandoned']);

const QUEST_OBJECTIVE_TYPES = new Set(['manual', 'location', 'inventory', 'stat', 'secret', 'npc_status', 'interactable_state', 'thread']);

const WORLD_SPEECH_VERBS = 'says?|asks?|replies?|answers?|murmurs?|whispers?|shouts?|calls?|adds?|continues?|snaps?|laughs?|yells?|grunts?|mutters?|notes?|insists?|warns?|offers?|admits?|tells?|remarks?';

const WORLD_SNAPSHOT_CHECKPOINT_INTERVAL = 25;

const WORLD_TAKE_METADATA_FIELDS = [
    'location', 'witnesses', 'worldAudit', 'narrativeAuditWarnings',
    'missingPlace', 'stateSource', 'stateFallbackArmed', 'ledgerStatus',
    'narratedMove', 'narratedPresence', 'narratedOutfit', 'visibleRelationshipChanges', 'turnChanges', 'sceneMemory',
    'speechAttributions', 'checkResults', 'debugTurnId', 'debugAttemptId', 'debugRetryOfAttemptId',
    'debugIntent', 'debugIntentValidation'
];

const WORLD_TURN_MAX_DURATION_MS = 5 * 60 * 1000;

const WORLD_ACTION_OUTCOME_STATUSES = new Set([
    'succeeded', 'blocked', 'already_satisfied', 'unresolved',
    'pending_check', 'needs_clarification', 'skipped'
]);

const PRESENCE_VERBS = 'is|s|stands|sits|leans|steps|walks|moves|enters|arrives|appears|freezes|pauses|turns|looks|watches|grins|smiles|laughs|nods|shrugs|reaches|holds|takes|blocks|waits|follows|lingers|hovers|crosses|slips|ducks|settles|glances|tilts|shifts|stares|hesitates|hovers|kneels|crouches|rises|stops';

const ELSEWHERE_MARKERS = /\b(?:downstairs|upstairs|outside|elsewhere|in the (?:kitchen|hall|garden|car|basement|yard|other room|distance)|from (?:the )?(?:other|another) room|(?:from|out of|through) (?:his|her|their|the) (?:office|room|hall|kitchen|basement|car|yard)|back (?:home|at work)|still (?:at|in) (?:the|her|his|work|school)|(?:had|has|have) (?:left|gone)|is gone|walks? away|walked away|turns? away|turned away|far away|miles away|(?:on|in|through|from) (?:an? |the )?(?:photo|photograph|picture|portrait|screen|video|recording|voicemail|answering machine|speaker|radio|television))\b/i;

const NAME_TITLES = /^(?:mr|mrs|ms|miss|dr|ser|sir|lord|lady|master|mistress|sister|brother|father|mother|captain|foreman|duchess|duke|thornmother)\.?$/i;

const PERSON_ATTRIBUTES = 'voice|hand|hands|fingers|arm|arms|elbow|shoulder|shoulders|face|eyes|gaze|mouth|lips|smile|grin|laugh|laughter|breath|breathing|hair|head|knee|knees|leg|legs|foot|feet|body|silhouette|shadow|weight|skin|throat|chin|jaw|brow|voice_';

const OUTFIT_CHANGE_PATTERNS = Object.freeze([
    // "you change into the red dress", "you slip into your armour"
    /\byou\b[^.!?]{0,30}\b(?:change|changed|slip|slipped|dress|dressed|shrug|shrugged)\s+(?:in)?to\s+([^.!?;]{3,80})/i,
    // "you pull on your boots", "you put on the cloak", "you don the mask"
    /\byou\b[^.!?]{0,20}\b(?:put|pull|throw|tug)\s+on\s+([^.!?;]{3,80})/i,
    /\byou\b[^.!?]{0,20}\bdon(?:ned)?\s+([^.!?;]{3,80})/i,
    // "you are now wearing …", "you're dressed in …"
    /\byou(?:'re| are)\s+(?:now\s+)?(?:wearing|dressed\s+in|clad\s+in)\s+([^.!?;]{3,80})/i,
    // "you strip out of the gown and into …" — take the destination
    /\byou\b[^.!?]{0,40}\bout\s+of\s+[^.!?;]{3,40}\s+and\s+into\s+([^.!?;]{3,80})/i
]);

const OUTFIT_REMOVAL_PATTERN =
    /\byou\b[^.!?]{0,30}\b(?:strip|stripped|undress|undressed|peel|peeled)\b[^.!?]{0,20}\b(?:off|out of|down|naked|bare)\b/i;

const OUTFIT_CLAUSE_START = new RegExp(
    '^(?:and\\s+)?(?:' +
        '\\w+ing\\s+(?:the|a|an|your|his|her|their|its|my|our|it|them)\\b' +
        '|(?:he|she|they|it|you|his|her|their|its|the|a|an)\\b[^,]{0,60}?\\b' +
          '(?:is|are|was|were|says?|said|moves?|moved|turns?|turned|looks?|looked' +
          '|watches?|watched|steps?|stepped|leaves?|left|stands?|stood|feels?|felt|hangs?|hung)\\b' +
    ')', 'i');

const OUTFIT_NEXT_ACTION = new RegExp(
    '\\s+and\\s+(?=(?:' +
        '\\S+\\s+(?:on|off|onto|into|over|around|up|out|to|at|through)\\b' +
        '|(?:pull|put|belt|buckle|strap|sling|pick|take|grab|head|leave|step|walk|cross' +
        '|tie|lace|fasten|sheathe|draw|push|open|close|climb|descend|ring|wait|turn|look|follow' +
        '|disappear|vanish|stride|hurry|slip|move|go|set)\\b' +
    '))', 'i');

const CHECK_GUARDED_ACTION_FIELDS = Object.freeze([
    'location_id', 'location_introduced', 'time_skip_minutes', 'transactions',
    'inventory_add', 'inventory_remove', 'stat_changes', 'capability_progress', 'player_condition_updates',
    'outfit_update', 'player_identity_update', 'quests_update', 'npc_moves',
    'npc_introduced', 'npc_goal_updates', 'npc_disposition_changes',
    'npc_relationship_updates', 'npc_observations', 'world_events',
    'location_state_updates', 'faction_updates', 'economy_updates',
    'schedule_updates', 'player_preference_updates', 'relationship_update',
    'relationship_event', 'memory_write', 'ledger_update', 'exit_unlocks'
]);

const WORLD_WEEKDAYS = Object.freeze(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);

const WORLD_WEATHER_TYPES = [
    { id: 'clear',    label: 'clear skies',               emoji: '☀️', weight: 4 },
    { id: 'breeze',   label: 'a gentle breeze',           emoji: '🍃', weight: 2 },
    { id: 'crisp',    label: 'crisp, cold air',           emoji: '🌬️', weight: 1 },
    { id: 'overcast', label: 'overcast, muted light',     emoji: '☁️', weight: 2 },
    { id: 'fog',      label: 'thick fog rolling through', emoji: '🌫️', weight: 1 },
    { id: 'drizzle',  label: 'a light drizzle',           emoji: '🌦️', weight: 1 },
    { id: 'rain',     label: 'steady rain',               emoji: '🌧️', weight: 1 },
    { id: 'wind',     label: 'blustery wind',             emoji: '💨', weight: 1 },
    { id: 'storm',    label: 'a brewing storm',           emoji: '⛈️', weight: 1 }
];

const FACTION_STATUSES = ['active', 'weakened', 'defeated', 'disbanded'];

const RELATIONSHIP_CAP = 2000;

const WORLD_KNOWLEDGE_SOURCES = new Set(['witnessed', 'told', 'public', 'suspected', 'believed', 'life_seed', 'unknown']);

const WORLD_CONSEQUENCE_STATES = new Set(['created', 'active', 'escalating', 'decaying', 'resolved']);

const LIVING_ROOM_CAP = 12;

const LIVING_GOSSIP_ITEMS = 12;

const LIVING_GOSSIP_ROOMS = 40;

const FACTION_ALLY_AT = 30;

const FACTION_HOSTILE_AT = -30;

const FACTION_WAR_AT = -70;

const FACTION_AMBIENT_FLOOR = -60;

const FACTION_PAIR_CAP = 12;

const WORLD_AGENT_FIELDS = Object.freeze([
    'world_events', 'npc_goal_updates', 'npc_goal_actions', 'npc_moves', 'faction_updates',
    'location_state_updates', 'npc_relationship_updates', 'economy_updates',
    'schedule_updates'
]);

const WORLD_ARCHITECT_OPERATION_TYPES = new Set([
    'add_region', 'update_region', 'add_location', 'update_location', 'connect_locations',
    'add_character', 'update_character', 'add_item', 'update_item', 'add_group',
    'update_group', 'merge_groups', 'delete_group', 'add_faction', 'update_faction', 'add_relationship',
    'add_lore', 'update_lore'
]);

const WORLD_ARCHITECT_POLICIES = new Set(['add_only', 'fill_gaps', 'allow_edits']);

const WORLD_ARCHITECT_MAP_TYPES = new Set(['region', 'transit', 'route', 'building', 'outdoor', 'room', 'area']);

const WORLD_ARCHITECT_EXACT_TYPES = {
    regions: 'add_region', locations: 'add_location', rooms: 'add_location',
    people: 'add_character', items: 'add_item', groups: 'add_group',
    factions: 'add_faction', lore: 'add_lore'
};

const STRUCTURED_PARAM_FLAGS = Object.freeze(['response_format', 'structured_outputs']);

const REASONING_PARAM_FLAGS = Object.freeze(['reasoning', 'include_reasoning', 'thinking']);

const STRUCTURED_MIN_OUTPUT_TOKENS = 8000;

const CALIBRATION_PASSES = Object.freeze({
    structure: {
        label: 'Structure',
        blurb: 'Place hierarchy, region descriptions, physical route gaps and travel times. Also proposes the place knowledge needed by authored NPC schedules; access rules stay unchanged.'
    },
    people: {
        label: 'People',
        blurb: 'Where each character lives and starts, how they speak, who they belong with, their daily routine, and the agenda they pursue when you are not watching.'
    },
    items: {
        label: 'Items',
        blurb: 'Separately enriches objects with a useful description, placement and search tags—without treating them like people.'
    },
    society: {
        label: 'Society',
        blurb: 'Who stands in what relation to whom, which powers exist and who belongs to them, and how safe or prosperous each place is before play begins.'
    }
});

const SOCIETY_PAIR_CAP = 60;

const SOCIETY_SMALL_CAST = 40;

const CALIBRATION_BATCH_SIZES = Object.freeze({
    structure: 40,   // a line or two of JSON each
    people: 10,      // persona + schedule + beats + pool: the longest answers
    items: 24,       // description + placement + tags are compact
    society: 15      // a judged pair plus a place, each a short object
});

const AI_AUDIT_FIELD_WHITELIST = {
    region: ['name', 'description'],
    location: ['name', 'description', 'hiddenDescription', 'region', 'regionId', 'parentLocationId', 'mapType', 'mapFloor'],
    entity: ['name', 'description', 'persona', 'homeLocation', 'startLocation', 'goal'],
    group: ['name', 'description', 'homeLocationId'],
    lore: ['keyword', 'text'],
    world: ['description', 'dmPrompt', 'authorNote', 'intro'],
    secret: ['label', 'hint', 'truth']
};
