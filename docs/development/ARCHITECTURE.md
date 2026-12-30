# Application architecture

Horde Studio is a browser application served by a local Python HTTP/MCP bridge. The main UI uses classic scripts and shared global bindings, with domain factories created through composition adapters. There is no frontend compilation step. Node.js is used by VH2 simulation workers and release tooling. Browser state and local backend state have separate owners.

## Startup and module loading

`Start Horde Studio.bat`, `Start Horde Studio.command`, and `start-horde-studio.sh` launch `horde_mcp_bridge.py --open`. The bridge serves `index.html`, static assets, API routes, and the separate `virtual_humans/frontend/vh2.html` workspace. Opening `index.html` directly bypasses required services.

`index.html` is the browser script register. Its order is significant: root product scripts and VH engines load first; World engine helpers and bundled World definitions precede World Editor and Runtime modules; chat, shared UI, provider, and persistence modules follow; `infrastructure/composition/`, `worlds/composition/`, and `virtual_humans/composition/` wire factories near the end; `app.js` loads last. Workers are loaded by their callers, not by the page. A new classic script must load before its consumer and before its composition adapter.

`app.js` retains the application shell and compatibility bindings after modularization. It defines `HordeDB`, the shared `state`, storage/load orchestration, HTTP/provider helpers still used by ports, navigation and setup functions, and legacy entry points. Its `init()` loads saved state, attaches domain UI and event handlers, starts optional runtimes, renders the library, then schedules background work. It should not become the home for new domain rules.

## Factories, state, and boundaries

Most extracted browser modules expose a named global API with `create(ports)` (some also support CommonJS for tooling). The composition files provide live getter/setter ports from `app.js` and other modules, lazily cache instances, and preserve legacy function names. Read the owning factory and adapter together before changing a port. These adapters are wiring, not a second implementation of product behavior.

`state` in `app.js` is the shared application snapshot. Domain modules receive access through ports; they own interpretation of their own records. `HordeDB` persists browser state in IndexedDB. World timelines also use sharded browser records and the local `living_world_storage.py` file service; migration and recovery are coordinated by `worlds/app/persistence.js` and `infrastructure/persistence/state.js`. Chat continuity/episodic memory lives under `chat/memory/`; World memory under `worlds/memory/`. VH2 life and conversations use the Python SQLite service in `virtual_humans/backend/`, accessed over bridge routes. Do not equate browser and backend saves or write one product's schema from another.

## Domain integration

- **Chat:** `chat/application/` runs messages and sessions; `chat/characters/`, `chat/personas/`, `chat/presets/`, and `chat/rooms/` own their records and UI. Provider calls and common presentation facilities are shared through ports.
- **Worlds:** `worlds/app/editor/` owns authoring; `worlds/app/` owns play UI, session state, and World-specific persistence. `worlds/app/turn/` coordinates one turn. Engine files in `worlds/` resolve intent, validate linked actions and effects against working state, and support perception, time, and simulation. Turn narration must follow validated/committed outcomes. Bundled Worlds register from `worlds/bundled/`.
- **Living Worlds NPC personality:** Authored persona, background, goals, settings, and the validated semantic cache live on the World entity definition. `worlds/npc-personality.js` derives a read-only effective semantic view from that cache and author overrides; changes to source text make the cache stale. The Editor requests a second model verdict for each semantic candidate; author overrides take precedence in the effective view. Emotion, motivation, and development data live only in `session.entityStates[npc.id].personalityState`, so normal timeline persistence, snapshots, and branching own them. `worlds/app/npc-simulation.js` runs elapsed-time updates after Needs and Health. `worlds/npc-goal-actions.js` remains the goal selection and action boundary; personality contributes scores and subjective risk, but never changes Needs, Health, movement, or resources. The World Editor uses `HordeWorldModelClient.json` only for author-triggered semantic interpretation. Debug records use the existing bounded Director trace.
- **Virtual Humans:** `virtual_humans/engine/companion-*` and `frontend/companion-*` implement the browser companion experience. VH2 uses `engine/vh2-*`, `frontend/vh2*`, and the `backend/vh2_*` service for persistent life simulation, media, providers, and calls. The browser and backend communicate through explicit bridge routes; the VH2 worker can use Node.js.
- **Multiplayer:** `multiplayer.js` and `multiplayer-engine.js` implement the client and turn engine, `infrastructure/multiplayer/application.js` adapts shared state, and the bridge and `multiplayer-relay/worker.js` serve LAN/relay paths. The host owns canonical campaign state.
- **Media and providers:** `infrastructure/providers/` owns catalogs and provider settings. `video-worlds.js` owns Video Adventures, while `virtual_humans/frontend/` and `worlds/app/` own product-specific media UI. The bridge handles MCP/OAuth, local speech, external media proxy routes, and provider jobs. Direct provider keys can live in browser settings; MCP OAuth tokens stay in the bridge.

## World actions and player knowledge

`worlds/app/scene-controls.js` resolves a supported single command against the same options used to build Room actions. In solo play the composer checks this path before starting a model turn. The executor checks the current room and timeline again, applies movement or object effects, advances time, and saves the receipt and transcript together. A rejected action leaves the clock and actor positions alone. A failed write restores the pre-action state. Freeform input follows the normal turn controller. Explicit player choices on the Dispatch Press require a direct interaction.

`worlds/player-view.js` projects the current timeline into public names, sightings, evidence and visited places. Player views and narrative text use this projection. A historic message has a knowledge cutoff so meeting a character later cannot introduce them in an earlier scene. Director and Debug remain privileged inspection surfaces. New authoring fields must distinguish private behavior from public details.

Linnet Reach opts into `actionRules.minutePlans`. NPCs get one decision per elapsed minute for the first ten minutes of a jump and one per ten minutes thereafter. Other Worlds retain the ten-minute interval. A short final interval still runs at the destination time. `lastCheckedMinute` deduplicates decisions independently of the player turn recorded in `lastCheckedTurn`. A changed item location lets a blocked plan retry after reload.

`worlds/encounters.js` owns the practice bout rules and accepts a dice function. The scene controls check the partner, persist the encounter in the active timeline and charge a minute on round resolution. A draft playtest uses a temporary timeline excluded from campaign storage. Keep the browser tests for storage failure, reload, draft exit and both Linnet Reach outcomes in the Worlds gate.

## Packaging and current constraints

`scripts/build-portable.sh` stages root runtime files, `scripts/portable-package.py` copies named runtime trees, `scripts/stage-node-runtimes.py` includes verified Node binaries, and portable verifiers check the staged app. New runtime paths must be accounted for in these lists and in the bridge's static route map when served separately. Private settings, databases, logs, and scratch content are excluded.

The architecture still has broad shared globals, a large `app.js`, script-order coupling, and many live getter/setter ports. World and VH2 persistence have distinct recovery paths. Existing cross-module cycles and compatibility bindings are intentional constraints for changes here; follow the current interfaces rather than assuming an idealized layered design.
