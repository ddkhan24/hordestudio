# Developer documentation

This is the maintained guide to the current source tree. Read the relevant section rather than the historical migration plans or generated function inventories.

| Need | Read |
| --- | --- |
| Understand startup, shared state, storage, or the browser/backend split | [Architecture](ARCHITECTURE.md) |
| Find the owner and entry point for a feature | [Module map](MODULE_MAP.md) |
| Run locally, add a module or route, bundle content, or prepare a release | [Development guide](DEVELOPMENT_GUIDE.md) |
| Review first-time setup, editor usability and long-form roleplay research | [Guided Studio review](GUIDED_STUDIO_REVIEW.md) |
| Test terrain, swimming, play controls and the reading view | [Play interface](PLAY_INTERFACE.md) |
| Test Chat meters, memory boundaries and mobile navigation | [Chat and interface review](CHAT_UI_REVIEW.md) |
| Investigate roleplay interruptions, movement and narrator evidence | [Worlds roleplay playtest](WORLDS_ROLEPLAY_PLAYTEST.md) |
| Audit Worlds mechanics and replay the Linnet Reach campaigns | [Living Worlds playtest](LIVING_WORLDS_PLAYTEST.md) |
| Configure call audio or evaluate simulated video options | [Virtual Human calls and avatars](VH2_LIVE_AVATARS.md) |
| Work as a coding agent | [AGENTS.md](../../AGENTS.md) |

Quick routes: character chat and presets → `chat/`; World authoring → `worlds/app/editor/`; World turns → `worlds/app/turn/` and `worlds/` engine helpers; NPC simulation → `worlds/app/npc-simulation.js` and `worlds/background-sim.js`; Virtual Humans → `virtual_humans/`; provider wiring → `infrastructure/providers/`; local HTTP/MCP behavior → `horde_mcp_bridge.py`; portable contents → `scripts/build-portable.sh` and `scripts/portable-package.py`.
