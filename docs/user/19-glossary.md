# Glossary and feature map

[← Manual contents](README.md)

## Feature map and quickest paths


Use this map when you know the task but not its location. The displayed wording can shorten on narrow screens; the primary Edit human / Live human distinction remains the same.
For advanced life features, open the relevant navigation group or use Find a setting or feature. For template edits, save through the editor and read the destination receipt. For live changes, inspect the selected timeline after saving.

| Task | Path |
| --- | --- |
| Shared text credentials | Settings > Connections |
| Default text model | Settings > AI & Models |
| Image workflows / MCP | Settings > Images |
| Library backup | Settings > Data & Backup |
| Player identity | Personas |
| Character card / preset / lore | Chat Library > Character Studio |
| World opening / places / rules | Worlds > Edit > World Studio |
| Campaign repair | World Play > Timeline > Correct world state |
| Human identity and starting world | Edit human |
| Running routine / places / people | Live human |
| Human media jobs / references | Live human > Images & media |
| Human feeds / Maps / events | Live human > Settings & cloud |
| Reply failures and token reports | Chat > Life status > Text usage & reply attempts |
| Private hosting / recovery | Live human > Always-on server |
| Shared party | Multiplayer / Play Together |
| Local help | Pip |

## Glossary: authoring and simulation


Template: authored starting content. It is different from a played timeline.
Timeline / life: a persistent instance with its own history and state.
Canonical state: the application's authoritative record, such as player location, inventory or a human's current activity.
Persona: the player's reusable identity. It is separate from the character/human being played with.
Commitment: reserved recurring time in a human's schedule.
Activity: a flexible opportunity with a separate duration.
Place / room: a saved location and an interior belonging to that location.
Supporting person: a known person in a human's life; participation also needs valid location setup.
Starting Life: a World-specific starting role and state for a new timeline.
Ledger: persistent continuity records used by the World system.
Receipt: confirmation/diagnostic evidence about a requested change or operation.
Consequence: a persistent outcome that can escalate, decay or resolve.
Inspector: author-only internal evidence, not automatically player knowledge.
Recovery mirror: a paused local copy retained when a life runs on a private server.
Catch-up: processing resumed after downtime; it does not mean a local computer simulated while powered off.

## Glossary: models, media and storage


Provider: the service or local server that receives generation requests.
Model ID: the exact identifier sent to a provider; a friendly provider name is not a model ID.
Context: the instructions/history/data available to a model in a request.
Max Tokens: the configured output limit; it is separate from context size.
Embedding: a vector representation used for semantic retrieval.
Consolidation: a process that summarizes/archives continuity for later use.
Reference: an approved visual asset associated with a person, room, place, garment or prop.
Asset bible: the organized visual continuity description/reference library.
Generation job: a submitted provider task; it may still be pending, failed or uncertain.
Caption: public text associated with media, distinct from production direction.
API-format workflow: executable ComfyUI graph data, different from ordinary editor layout JSON.
MCP: a connected tool protocol reached through Horde's local bridge.
IndexedDB: browser-origin storage for the application library.
SQLite: service database storage used by persistent VH2 lives.
Origin: scheme, host and port identifying browser storage, such as http://127.0.0.1:43127.
Relay: a multiplayer room service that coordinates actions and sanitized shared state.
