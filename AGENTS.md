# Horde Studio agent guide

Start with [docs/development/README.md](docs/development/README.md), then read only the section of [MODULE_MAP.md](docs/development/MODULE_MAP.md) for the feature you are changing. Use [ARCHITECTURE.md](docs/development/ARCHITECTURE.md) for boot, state, and integration contracts; use [DEVELOPMENT_GUIDE.md](docs/development/DEVELOPMENT_GUIDE.md) for registration and packaging steps. Treat the current source and `index.html` script order as authoritative. Historical plans under `docs/architecture/` are reference material, not current interfaces.

## Ownership and boundaries

- `chat/` owns character chat, sessions, rooms, personas, presets, presentation, and chat memory. `worlds/` owns World Editor definitions, World Runtime state, turns, simulation, and World memory. `virtual_humans/` owns Virtual Humans and VH2 life state. `infrastructure/` owns cross-product persistence, providers, transfers, and composition; `ui/` owns shared controls.
- `app.js` owns the legacy shared bindings, startup, state orchestration, and compatibility entry points. Keep domain rules in their owner. Existing modules expose `create(ports)` factories; composition adapters wire their dependencies through live getters. Preserve those contracts and script order.
- The Python bridge, `horde_mcp_bridge.py`, owns local HTTP/MCP routes and integration with `virtual_humans/backend/` and `living_world_storage.py`. Keep browser code free of bridge secrets and backend database writes.
- Preserve existing data formats, public behavior, UI, and recovery paths unless the task explicitly changes them. Use isolated fixtures for tests; never write test data to productive worlds, characters, chats, humans, or timelines.

## Working method

1. Locate the owning directory in the module map. Inspect the specific module, its composition adapter, and its direct callers. Avoid loading all of `app.js`, all VH2 files, or unrelated source trees into a limited context window.
2. Before adding a module, identify its owner, public factory or route, state dependencies, load order, and portable package path. Update the developer docs when a boundary or workflow changes.
3. Keep source comments and all new or updated documentation in clear English. Preserve user-facing text, prompt and world content, and third-party notices when doing comment-only work.
4. Check the working tree before staging. Stage only task files, review the staged diff, and follow the requested commit boundary. Do not stage scratch artifacts or historical migration reports.
