# Development guide

## Run locally

From the repository root, use the platform launcher (`Start Horde Studio.bat`, `Start Horde Studio.command`, or `start-horde-studio.sh`), or run `python3 horde_mcp_bridge.py --open`. The Windows launcher prefers a local `.venv`, then `uv`, then system Python. The bridge defaults to `127.0.0.1:43127`; `.env.example` documents optional settings. A source checkout needs Node.js 18+ for VH2 simulation (or `HORDE_NODE_EXECUTABLE`). Reload the browser after editing classic scripts or styles; there is no frontend build step. Do not launch the UI from a `file:` URL.

## Change an existing feature

1. Find the owning row in [MODULE_MAP.md](MODULE_MAP.md). Read that module, its composition adapter, and direct caller. For shared state or startup, also read the relevant part of [ARCHITECTURE.md](ARCHITECTURE.md).
2. Keep behavior in the owning domain: chat model/session/preset behavior in `chat/`, authored Worlds in `worlds/app/editor/`, World turn semantics in `worlds/` engines and `worlds/app/turn/`, companion behavior in `virtual_humans/`, and common provider/UI infrastructure in `infrastructure/` or `ui/`.
3. Keep changes to persisted shapes, import/export, and recovery coordinated with the owning persistence module. Exercise an isolated fixture for any stateful change; do not use a productive campaign or life as a test database.

## Add a browser module

Choose a domain directory and a small public API, usually `create(ports)` on a named `Horde*` global. Inject the state, service functions, and callbacks it actually needs; use live getter/setter ports when a value changes after startup. Register the factory in `index.html` before its consumers. Add or extend the domain's composition adapter under `infrastructure/composition/`, `worlds/composition/`, or `virtual_humans/composition/`; load the adapter before `app.js`. Wire a setup call from `app.js` only when the module needs startup or UI activation. Check worker scripts separately because they are loaded by callers. Preserve existing compatibility entry points and script order.

## Add a backend route

Put HTTP dispatch in `BridgeHandler` in `horde_mcp_bridge.py`, and put substantial domain behavior in the appropriate backend service: `virtual_humans/backend/vh2_*.py`, `living_world_storage.py`, or the existing bridge integration. Respect origin and loopback checks, input validation, and response/error conventions. Add separately served frontend/worker files to the bridge static route map. Keep MCP OAuth tokens and SQLite writes in backend code; direct provider keys may be held in browser settings. Match the browser caller's request and response shape.

## Shared state and persistence

`app.js` owns the shared `state`, `loadState()`, save orchestration, and `HordeDB`; `infrastructure/persistence/` adapts shared persistence. World sessions have browser shards and a local file service through `worlds/app/persistence.js`; World turn commits must remain consistent with both. Chat memory lives in `chat/memory/`. VH2 life state lives in backend SQLite through `/vh2/*` routes. Extend only the relevant schema, migration, import/export, and recovery path. Do not store provider credentials in project exports or bundled data.

## Bundled Worlds and assets

Browser World definitions live in `worlds/bundled/` (with the existing root `policy-panic-world.js`); add a new script to `index.html` before World Editor/Runtime registration and keep media under the appropriate `assets/` path. Treat prompts, descriptions, dialogue, and narrative strings as content. VH2 geography packs use `world-packs/catalog.json` and pack JSON files; `virtual_humans/backend/vh2_world_packs.py` handles installed packs. Bundled human assets use `assets/bundled/` and the `bundled-humans.js`/`human-package.js` path. Confirm the new path survives portable staging.

`assets/worlds/bundled-content.js` applies versioned updates to starter definitions when they are added or loaded. Revision 1 repairs geography and opening schedules. Revision 2 adds local objects, NPC goal actions and witnessed cues to the original five Worlds. Preserve existing objects, edited goals and perception settings when updating a definition. Session state, including object placement and completed goals, belongs to the timeline. Run `node scratch/bundled_world_content_audit.js` and the Worlds browser gate after updating bundled content.

## World simulation and narration

The [NPC social playtest](../worlds/NPC_SOCIAL_LIFE.md) covers relationship changes, memory, travel and disputes. Keep personal experiences on `session.entityStates[id].socialLife`. A shared score belongs in `session.npcRelationships`. Send only the speaker's relevant evidence to the dialogue writer. Run the offline social audits after changing a World definition or an NPC action.

The [resident playtest](../worlds/RPG_SIMULATION.md) covers the RPG layer. Keep one physical record per item instance. Rebuild `HordeRpgSimulation.ledger(world, session)` after a commit from `entityStates` and inventory entries. A holder owns the item while travelling, even when their room is null. Use `reachable` on the current working state for preconditions inside multi-step actions. Use the player projection for public labels. Keep the raw object index, private motivations, remote positions and resident plans out of the narrator's scene.

Author routines in `actionRules.residents[npcId]`. `choose` evaluates local evidence and returns a single proposed step. `advance` tracks the decision and break timer on `entityStates[npcId].rpgLife`. Movement and transfers still run through `executeNpcGoalStep` and the linked reducer. Routines may never certify scripted goal completion. `turnEvents` records confirmed events for recall and diagnostics. It is bounded, so a missing old observation does not imply that an item disappeared.

Register runtime scripts in `index.html` and the bridge route table. Run `node scripts/check-engine.js` and `node scripts/check-worlds-browser.js` after changing shared effects or scene projection. The optional live tests use a separate report directory and provider budget.

Evennia models exits as links between rooms and supports locks on traversal. Inform distinguishes objects placed on supporters from objects put inside containers. TextWorld records facts about rooms, doors and entities that actions can inspect and change. Talemate uses world state to give language-model narration continuity. [Evennia exits](https://www.evennia.com/docs/5.x/Components/Exits.html) · [Inform standard rules](https://ganelson.github.io/inform/standard_rules/pwm.html) · [TextWorld world generator](https://github.com/microsoft/TextWorld/blob/main/textworld/generator/world.py) · [Talemate](https://github.com/vegu-ai/talemate)

In Horde Studio, the map defines traversable exits. The timeline stores actor locations, item placement, door state, time and event receipts. Player controls can resolve directly through the engine. For freeform turns, Linked Actions turns the model’s interpretation into typed proposals. The engine checks the route, access, inventory or other prerequisites before committing any changes. The narrator receives the resolved outcomes and witnessed scene facts. Failed proposals can still leave room for dialogue or an observation of the last confirmed scene.

Cedar Station is the bundled walkthrough for stair travel, doors, schedules, keys, fixtures and save/reload. Run `node scratch/cedar_station_browser_audit.js` along with the Worlds browser gate when changing the interaction pipeline.

Linnet Reach exercises concurrent NPC plans, physical evidence handoffs, perception and an irreversible choice. Its `actionRules.unified` setting resolves button and matching typed actions through the same pipeline. Interactable transitions can supply an `actionLabel`, a `resultText`, a `requiredItem` and `explicitChoice: true` to require the player's direct action. A starting quest with an `interactable_state` objective tracks an object ID and accepts one or more declared states separated by `|`. Run `node scratch/linnet_reach_browser_audit.js` to cover both endings, provider failure, local files and timeline reload.

The [Linnet Reach playtest](LINNET_REACH_PLAYTEST.md) covers the two endings, NPC deliveries, dialogue and player knowledge. It includes offline checks and optional paid OpenRouter runs.

Use the [scene continuity walkthrough](WORLDS_CONTINUITY_PLAYTEST.md) when changing travel times, room actions, eyewitness memory or NPC dialogue. The optional **Narrate room actions** setting belongs to the current timeline. Treat these paragraphs as temporary UI output. Keep the original engine result available throughout the request and across reloads.

## Local input interpretation

The [TinyBrain 3 guide](TINYBRAIN_3.md) covers the local model, training workflow, authorizations, worker boundary, World actions and isolated live test. Run the gameplay evaluation with `GATE=1`, both TinyBrain browser audits and the engine suite when changing the checkpoint, tokenizer, action binding, turn handoff or wardrobe. Use the isolated live fixtures only for an authorized paid test. The browser bridge must serve the model bytes without transformation.

## Offline NPC checks

Run `node scripts/check-engine.js` for the engine and `node scripts/check-worlds-browser.js` with Playwright and Chromium installed for the browser. Both runners include tests adapted from [Frief84’s fork at c76006e](https://github.com/Frief84/hordestudio/tree/c76006e3524612b3d8b20e7d4c6122aac03cc16b). The scripts in `worlds/tests/` cover rollback, travel, needs, health, motivation and debugging. The `scratch/world_npc_*.js` checks cover arrivals, knowledge, reactions, scheduled activity and goal execution.

The arrival fixture is synthetic. Check the public arrival frame for visible activity and the Director view for private travel. A legacy map without awareness rules keeps its existing routes. An explicit unknown location stays unknown until discovery, even if a routine refers to it.

Browser screenshots go to temporary directories by default. Set `HORDE_TEST_ARTIFACT_DIR` to retain them in one folder. The Virtual Human UX runner uses its `--output` folder. Keep these images outside the source tree.

## Portable package and checks

`scripts/build-portable.sh` copies explicit root files, stages the `TREES` in `scripts/portable-package.py`, includes pinned Node runtimes, then invokes portable verifiers. Update the explicit root list or tree list when adding a runtime path; check bridge static serving for separately routed files. Keep private state and symlinks out of archives. Use the existing focused check for the touched domain; release workflows in `.github/workflows/` run broader browser, VH2, and package checks. Do not treat historical migration inventories as release gates.

The ZIP uses `scripts/portable/README.md` as the offline getting-started page. Keep its links and the screenshots referenced from `docs/user/` inside the staged app. The portable verifier checks these files after extraction.

## Conventions and commits

Write developer documentation and source comments in English. Keep public interfaces and data formats stable unless the task calls for a change. Prefer an owning module and explicit port over another global dependency. Document new boundaries, route registration, storage behavior, and packaging requirements here. Before a production commit, inspect `git status`, review the diff and staged paths, run relevant existing checks, and keep scratch files, local databases, secrets, and generated reports out of the commit. The commit message should describe the actual behavior or documentation change; do not mix unrelated work.

## Guided creation

The persistence loader checks for existing settings, characters, chats and Worlds before installing starters. The boot path skips the welcome screen for manual links and configured libraries. The welcome action, Settings and keyboard dismissal share a dialog lifecycle. Reopen through Chat Library → Start here.

Register the shared field helpers before the guides in `index.html`. The guides mirror existing form controls and dispatch the native events. Keep validation, model selection, save and playtest in their existing owners. A World guide is registered only for a fresh editor object. It tracks generated place and NPC IDs in a WeakMap, adds no exported fields and never re-seeds an existing World. The human guide edits the same inputs as the full authoring pages. The starter person installer disables background generation only for new installations of the bundled template.

The welcome illustration, chapter drawings and starter art use `map-party.webp`, `horde-guides.webp` and `fieldbook.webp` in `assets/bundled/`. Keep these files on the static media allowlist and honor reduced motion. Preserve custom banners and existing user content. Runtime assets use the existing UI, Worlds and Virtual Humans package trees. Update the three guided topics in `docs/user/` and regenerate the handbook using `scripts/build-html-handbook.py`. The three illustrated topics also appear in Pip.

Run `node scratch/studio_onboarding_browser_audit.js` using the project browser runtime. It creates isolated origins and checks setup, provider field navigation, session reload, starter rules, movement and preview cleanup without generation requests.

## NPC knowledge and clip playback

Load `worlds/npc-beliefs.js` before the effect registry and action modules. The browser bridge serves it from the Worlds runtime tree. It derives active beliefs from a single actor's observations in chronological order. Keep corrections, hearsay and firsthand evidence in that actor's existing timeline. Never feed an entire transcript into the observation list. The linked action runner captures listeners and witnesses at the time of each action. Sensory rules can describe an uncertain interpretation through `interpretation` or `remoteInterpretation` on a stimulus. Use `node worlds/tests/npc-beliefs.test.js` for an offline check. The optional `worlds/tests/linnet-beliefs-live.json` uses the live runner and incurs provider charges.

Both the profile and discovery views use the clip viewer exposed by the companion library through the UI composition adapter. Dispose it before replacing the content or switching profiles. Run `node scratch/vh_social_profile_browser_audit.js` to check both views with isolated local videos and a temporary social profile.

### Starter catalog checks

New authored adventures belong in source, even when first prototyped in an export. Follow the registration in `worlds/bundled/heron-lake.js` with a stable World ID and a distinct one-time installation receipt. Add its script to the index and the bridge routes, connect its cast in `worlds/bundled/social.js` and assign a cover in `ui/studio.js`. Keep personal saves, private profiles, credentials and test scenarios outside the catalog. The portable staging tree includes the entire bundled directory.

Run `node scratch/world_catalog_audit.js` for browser registration, visual coverage, layout, exits, origins and NPC stops. Run the bundled content and social browser audits on an isolated profile. Check the expected cast and World counts when adding a title. Keep authored locations readable without the narrator. The builder flags missing descriptions and unresolved exits as editable warnings. A map edge does not bypass a lock, a hidden route or a timed closure.
