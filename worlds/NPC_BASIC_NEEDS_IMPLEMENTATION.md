# NPC Basic Needs implementation report

## Status

**Fully implemented:** Six configurable categories with independent causes, deterministic elapsed-minute updates, per-NPC enablement and profiles, idempotent time updates, playable-character exclusion, legacy need migration, timeline-owned state, editor and Director inspection, optional influence registration, confirmed effect API, and validated semantic environment cache.

**Partially implemented:** Environment input accepts authored profiles, dynamic location-state profiles and validated semantic results, but no model caller is connected. Automatic confirmed-effect integration covers NPC `item_consume` when the authored item has `properties.needEffects`; other committed operations can call `applyConfirmed`. Environment input covers selected conditions. Broader physical, weather and activity inputs require providers.

**Not implemented:** An NPC activity engine, personality/motivation engine, general effect-to-need inference, and automatic LLM analysis of room descriptions.

**Not verified:** Provider-backed live play, automatic LLM room analysis and the old all-in-one Living Worlds audit in this environment. Browser editor, Director and timeline behavior were verified in an isolated Playwright context; see `NPC_BASIC_NEEDS_VERIFICATION.md`.

## Starting architecture and reuse

`world-time.js` calculates absolute game minutes from `worldClock`, turn count and bonus minutes. `background-sim.js` advances that clock and invokes the existing schedule callback. `worlds/app/npc-simulation.js` runs the Living World tick and chooses goals through `HordeNpcGoalActions`; priority rules read `entityStates[id].needs`. Schedules and journeys already own movement. `session-state.js` owns timeline entity and location states, snapshots and restoration. Linked actions and the Effect Registry validate and commit NPC goal effects. `world-agent.js` calls the same world tick for clock catch-up. The editor uses authored NPC definitions; the Director reads the current timeline state. This implementation uses those contracts and introduces no alternate clock, NPC scheduler or save store.

## Changed files and interfaces

- `npc-needs.js`: `defaultProfile`, `normalizeProfile`, `ensure`, `tick`, `applyConfirmed`, `registerInfluence`.
- `npc-needs-environment.js`: `validate`, `signature`, `acceptSemanticResult`, `resolve`, `influence`.
- `app/npc-simulation.js`: needs update before goal selection; confirmed item consumption hook.
- `app/session-state.js`: new timeline state starts at the initial clock minute.
- `app/session-controller.js`: background clock callback updates needs on its working snapshot.
- `app/play-ui.js`: explicit clock changes update needs.
- `app/editor/controller.js`, `app/editor/entities-ui.js`: new-world default, world enable toggle in the people directory, and NPC Basic Needs editor.
- `app/director-ui.js`: current values, causes, rates, deltas, influences and last update.
- `../index.html`, `../docs/development/MODULE_MAP.md`: module load and ownership.
- `tests/npc-needs.test.js`: isolated automated tests.

## Data model, formulas and defaults

An authored NPC stores `needProfile = {enabled, needs: {category: {enabled, start, rate, sensitivity, causes: {cause: {enabled, weight, start, rate}}}}}`. World-level `settings.npcNeedsEnabled` is the inherited default. Older worlds lack the property and inherit `false`; newly created worlds set it to `true`. A per-NPC `enabled` value overrides the world default. Profiles use generic properties without species checks.

Each timeline stores `entityStates[id].needState = {causes, lastMinute, lastDelta, lastCause, influences, appliedProofIds}`. Existing `entityStates[id].needs` remains the category interface for goal priorities; unrelated keys survive migration. On first initialization, existing category values from the entity state or authored `npc.needs` seed every cause unless a cause has an explicit start. Initialization starts at the current World minute and does not backfill earlier time. Editor changes alter authored profiles only, preserving live timeline causes.

| Category | Start | Rate per game hour | Default causes |
| --- | ---: | ---: | --- |
| Sustenance | 25 | 0.60 | hunger, thirst |
| Rest | 20 | 0.45 | fatigue, physicalExhaustion, mentalExhaustion |
| Comfort | 15 | 0.20 | cold, heat, hygiene, bodilyNeeds, pain |
| Safety | 10 | 0 | environmentalDanger, threats, insecurity |
| Social | 30 | 0.30 | loneliness, lackOfAffection, lackOfBelonging, lackOfPrivacy |
| Engagement | 35 | 0.40 | boredom, lackOfStimulation, unfulfilledInterests |

For enabled cause `c`, elapsed pressure is `clamp(old + elapsedMinutes / 60 × causeRate × categorySensitivity, 0, 100)`. The cause rate inherits the category rate unless overridden. The category value is the weighted mean of enabled causes with positive weights, clamped to 0–100. Disabled categories retain their prior value. Confirmed cause changes apply separately, so a hunger reduction cannot also satisfy thirst. Co-present actors reduce loneliness growth by at most 0.24 points/hour. Explicit semantic environment values can increase cold, heat, danger, privacy, loneliness or stimulation pressure and reduce fatigue in restful places. Unknown environment fields produce no effect.

`tick` uses the existing World minute. A repeated call at the same minute makes no time change. Each optional influence provider receives world, session, NPC, entity state, elapsed minutes, location, dynamic location state and present count; its unregister function removes it. Provider exceptions do not stop the tick. `applyConfirmed` requires a committed proof with a stable ID and remembers recent IDs to prevent replay. Neither function creates goals or activities.

Semantic profiles are validated values (0–100 fields and cold/neutral/hot temperature). `acceptSemanticResult` stores a profile in the timeline's existing location state with a signature of relevant description and conditions. `resolve` ignores a stale cache and gives dynamic location state precedence over authored profile and cached semantics. The cache creates no items, resources or world changes. No model request is made by the tick.

## Persistence and migration

Profiles are stored in the existing world NPC definitions. Dynamic causes and cache are stored in existing timeline entity and location states. Existing snapshot and transaction cloning therefore includes them without a new database or codec. Initialization is lazy and idempotent. Separate session objects have separate need states. Background updates happen on the existing cloned working session before the existing save/rollback transaction.

## Tests and performance

`node --test --test-isolation=none worlds/tests/npc-needs.test.js`: 11 passing. Covers defaults, profile overrides, live profile edits, disabled categories, bounds, clock progression, duplicate calls, large jumps, migration, playable exclusion, committed proof replay, semantic cache, dynamic environment, co-presence, background clock, timeline copies, and snapshot replay. A 1,000-NPC/100-day calculation took about 95 ms in the latest Node run. `node --check` passed for touched JavaScript modules. Existing `world_npc_goal_priority_audit.js`, `world_npc_goal_actions_audit.js` and `world_npc_goal_progress_audit.js` passed. `living_worlds_editor_regression.js` passed using locally installed Chrome as Playwright's Chromium executable. `worlds/tests/npc-needs-browser.test.js` passed across editor, clock, Director, linked consumption and two timelines. See `NPC_BASIC_NEEDS_VERIFICATION.md` for measured values, screenshots and limits. The older `living_world_audit.js` failed before execution while loading pre-existing changed `scratch/app_source.js` dependencies; this did not exercise the implementation.

## Architecture decisions and next integration

Cause values are canonical; category values are a projection for existing priority rules. A future Activity System should call `applyConfirmed` only after a linked effect or receipt commits, using a stable effect ID and an explicit cause change. Weather, health, combat, magic and social modules should register independent providers and base inputs on confirmed state. A future semantic-analysis caller may request one validated profile per changed room signature and pass it to `acceptSemanticResult` asynchronously; simulation must continue if that request fails. Broader linked-effect coverage and browser verification remain open.
