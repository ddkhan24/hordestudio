# NPC Health System: Phase 3

## Architecture audit

The World rule configuration already exposes health, conditions and stats switches. Player vital statistics are held in `playerStats`; NPCs can carry `entityStates[id].stats.health` or `resources.health`. Linked `condition_change` owns the existing named condition list, while `effect-registry.js` and `linked-world-actions.js` own validated technical operations and isolated receipt candidates. `world-time.js` calculates the absolute World minute. `session-state.js` and `persistence.js` already save timeline entity state and snapshots. `npc-needs.js` stores individual Basic Needs causes in `entityStates[id].needState`. The Editor edits authored NPC definitions, and the Director reads the current timeline. No existing persistent NPC injury/progression model was found.

## Implementation

- `npc-health.js` holds configurable rules, profiles, exposure accounting, conditions, general health and confirmed-effect application. Dynamic state lives in `entityStates[id].healthState`; authored defaults live in `world.settings.npcHealthProfile`, and NPC overrides in `npc.healthProfile`.
- Legacy worlds have health disabled unless explicitly enabled. New worlds enable it by default. Playable NPCs and selected player entities are excluded.
- Rules read individual need causes. Pressure must exceed a configurable threshold for a configurable exposure duration. An interpolated crossing fraction handles large World-minute advances. Rules configure progression, general health damage, recovery and causal source conditions. Recovery requires pressure below the rule's recovery threshold and does not erase damage or conditions immediately.
- Existing `stats.health` or `resources.health` is the canonical general health value when present. Otherwise the timeline stores `healthState.general`.
- Health-to-Needs influences use the existing Needs influence registry. The Needs timeline records health-origin feedback, which the Health engine subtracts from subsequent exposure readings. This keeps injury-induced pain or illness-induced fatigue from amplifying the originating condition.
- The registered `npc_health_change` linked operation applies damage, healing, treatment, rest or a condition to the isolated receipt candidate. `applyConfirmed` requires a committed proof ID and rejects replay. Authored consumables with `properties.healthEffects` apply after a committed NPC `item_consume` receipt. Environmental exposure is handled by configured Need-to-Health rules. Magic or supernatural effects use the same typed operation with an authored cause.
- The Editor exposes a World Health toggle and default thresholds/durations, plus NPC enablement, initial conditions, sensitivity, recovery, resistances, immunities, environmental tolerance, causal rules, health-to-Needs influences, mortality and incapacitation. Profile edits do not replace timeline state. The Director shows general health, conditions, causes, severity, duration, exposures, changes, estimated recovery and active Needs influences.

## Boundaries

This phase adds no new clock, scheduler, effect registry, save store, personality, motivation or activity system. The simulation runs without a model. See `NPC_HEALTH_VERIFICATION.md` for measured tests and remaining limits.
