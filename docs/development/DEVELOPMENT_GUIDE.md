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

## Portable package and checks

`scripts/build-portable.sh` copies explicit root files, stages the `TREES` in `scripts/portable-package.py`, includes pinned Node runtimes, then invokes portable verifiers. Update the explicit root list or tree list when adding a runtime path; check bridge static serving for separately routed files. Keep private state and symlinks out of archives. Use the existing focused check for the touched domain; release workflows in `.github/workflows/` run broader browser, VH2, and package checks. Do not treat historical migration inventories as release gates.

## Conventions and commits

Write developer documentation and source comments in English. Keep public interfaces and data formats stable unless the task calls for a change. Prefer an owning module and explicit port over another global dependency. Document new boundaries, route registration, storage behavior, and packaging requirements here. Before a production commit, inspect `git status`, review the diff and staged paths, run relevant existing checks, and keep scratch files, local databases, secrets, and generated reports out of the commit. The commit message should describe the actual behavior or documentation change; do not mix unrelated work.
