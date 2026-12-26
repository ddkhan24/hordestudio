![Horde Studio 18 — Build characters. Shape worlds. Simulate lives.](assets/marketing/v18.0.0/github-hero.png)

# Horde Studio 18

### Build characters. Shape worlds. Simulate lives.

**A free, self-hosted creative studio for AI roleplay, persistent worlds and simulated lives.**

Character cards & group rooms · Living Worlds · Virtual Humans 2.0 · Optional RPG rules · Multiplayer · Video Adventures

[**Download v18.3.6**](https://github.com/ddkhan24/hordestudio/releases/tag/v18.3.6) · [Release notes](docs/releases/v18.3.6.md) · [Quick start](#quick-start) · [Discord](https://discord.gg/9eyjcMbsST)

Horde Studio brings your characters, stories and simulations into one local application. Import a character card and start a conversation, build a world with places and consequences, host a campaign with friends, or create a virtual human whose conversations draw on an ongoing life. Connect your own local models or cloud providers; the application does not include paid inference.

> [!NOTE]
> **About this fork:** `Frief84/hordestudio` includes the Worlds changes described below. The v18.3.6 download and release notes above point to the upstream release and do not include these fork changes. To try them, run this repository's `main` branch from source using the [development instructions](#development). These changes have not been merged upstream.

## Built-in user manual and Pip

Read the [chaptered English user manual](docs/user/README.md) for installation, screenshots, step-by-step workflows, troubleshooting and a glossary.

Open **User manual** directly beneath **Pip** in the sidebar. The complete illustrated guide includes searchable setup instructions, real screenshots, examples, workflow diagrams and a linked A–Z index, with detailed routes for Worlds and Virtual Humans. **Print manual** prepares the full guide for printing or your browser’s Save as PDF option.

Pip searches this same knowledge offline. In **Pip → Assistant settings**, choose a separate provider and model for guided answers, including DeepSeek through OpenRouter. Configure credentials in **Settings → Connections** first; an exact model ID is accepted even when it is absent from the provider catalog. The selected LLM generates each answer using retrieved manual and control-reference passages. **Test assistant** confirms a real model response and its active identity. Optional **Semantic + full-text retrieval** uses the embedding model in **Settings → Memory**; **Build semantic index** indexes product documentation only, with no library or timeline data. Cloud chat and embedding requests use provider credits.

## New in v18: Virtual Humans 2.0

### The texts are a window into a life.

A message is one part of what is happening. Virtual Humans 2.0 connects conversations to a persistent simulation of places, travel, needs, supporting people, relationships and personal calendars. Open **Life** to inspect that state; open the social profile to see posts, photos and clips.

**Aslyn Jonas is included as a starting point.** Explore her authored places and social profile, or use the AI builder to create someone of your own. Each new life starts without the publisher's personal chats, player relationships or memories.

<table>
  <tr>
    <td width="50%"><img src="assets/marketing/v18.0.0/screenshots/chat.png" alt="Virtual Humans 2.0: Aslyn's conversation in a staged demo life" /></td>
    <td width="50%"><img src="assets/marketing/v18.0.0/screenshots/feed.png" alt="Aslyn's social feed with an existing generated photo and caption" /></td>
  </tr>
  <tr>
    <td><strong>Conversations with context</strong><br />Current activity and personal history inform the conversation, with optional short message bursts.</td>
    <td><strong>A shared social life</strong><br />Feed, Gallery and Clips belong to the same life across persona-specific conversations.</td>
  </tr>
  <tr>
    <td><img src="assets/marketing/v18.0.0/screenshots/map.png" alt="Virtual Humans 2.0 map showing places in the demo life" /></td>
    <td><img src="assets/marketing/v18.0.0/screenshots/life.png" alt="Virtual Humans 2.0 Life view showing recorded simulation state" /></td>
  </tr>
  <tr>
    <td><strong>Places and journeys</strong><br />Geography, travel and supporting people's activity are recorded state.</td>
    <td><strong>Inspect the life behind the chat</strong><br />Review activity, people, needs, calendars and autonomy controls.</td>
  </tr>
</table>

*Actual app screens from a staged demonstration, with AI replies and existing generated media. Starter posts are authored content; the screenshots do not imply that every pictured event happened autonomously.*

What changes in practice:

- **One life, distinct relationships.** Different player personas have their own conversations and relationship histories within the same persistent life.
- **A day beyond the inbox.** Needs, travel, supporting people, calendars and bounded story proposals connect to activity and conversation context.
- **Media with references.** Character, place and room references can guide supported image and video providers. New clips render on demand; public captions remain separate from production instructions.
- **Visible controls.** Review autonomous permissions and spending limits. Gallery ideas can retain prompts and references before generating a paid image.
- **Portable lives.** Export a clean character template or a Full Portable Human containing the saved life and conversations. ZIP packages keep media and compressed life data in separate files.

Aslyn includes **28 starter posts, two private gallery photos, five clips and 62 approved visual references**, covering all **22 authored places and six rooms**. These are included starter assets, not a promise of automatic paid generation.

By default the local server must stay running for background life. Version 18.2 can instead move one running life to a private VH2 server in a hosting account you control, while this computer keeps a paused recovery mirror. See the in-app **Always-on private server** walkthrough or the [private-server guide](deploy/vh2-self-host/README.md). This is a model of decisions and continuity, not a claim of consciousness or guaranteed human realism. Results vary by the model and provider you connect.

[Start with Virtual Humans 2.0 →](docs/vh2/START-HERE.md)

### How is this different from character chat?

[SillyTavern](https://docs.sillytavern.app/) is an established LLM frontend with character cards, group chat, lorebooks, media integrations and an extensive [extension ecosystem](https://docs.sillytavern.app/extensions/). Horde Studio is a separate application that also imports SillyTavern-compatible character cards and presets.

Horde's focus is the **built-in simulation around the conversation**: a saved life with spatial activity, needs and supporting people; structured World state and optional game rules; and host-owned multiplayer campaigns. These are integrated application systems rather than facts you must keep in a chat prompt. SillyTavern's core is not presented as this same integrated life simulator; its scripts and extensions can add substantial capabilities, and this is not a claim about everything its community can build.

## The rest of the studio

Virtual Humans 2.0 is the new flagship. Character roleplay, worldbuilding and shared campaigns remain central to Horde Studio.

| Experience | What you can build or play |
| --- | --- |
| **Characters & Group Rooms** | Individual characters or a cast sharing a room, with personas, greetings, lorebooks, presets, regex scripts, rerolls and SillyTavern-compatible imports. |
| **Living Worlds** | Settings with locations, rooms, routes, NPCs, factions, quests, inventories, time, weather and persistent consequences. Author starting lives, homes and social ties. |
| **Optional RPG systems** | Choose Off for narrative, Light for equipment and checks, or Full for progression, requirements, resources and persistent effects. Rules are system-agnostic. |
| **Dedicated Multiplayer** | Host a shared campaign over LAN or a configured Internet relay. The host owns canonical state and supplies the model connection; each player keeps their persona, sheet, inventory and turn. |
| **Video Adventures** | Choose the next story beat and render it as a short video scene. A text Director plans choices; only the chosen path incurs video generation costs. Separate from simulation Worlds. |
| **Persistent story memory** | Carry facts, relationships and unresolved threads across character-chat sessions. Inspect, pin, edit or archive memories, and continue, fork or start fresh. |

<table>
  <tr>
    <td width="50%"><img src="assets/marketing/v16.6.0/reddit-pack/screenshots/08-living-world-gameplay.png" alt="Living World gameplay with location, time, character stats and outfit state" /></td>
    <td width="50%"><img src="assets/marketing/v16.6.0/reddit-pack/screenshots/04-multiplayer-hub.png" alt="Dedicated Multiplayer campaign hub" /></td>
  </tr>
  <tr>
    <td><strong>Build a playable world</strong><br />State and consequences stay attached to the campaign.</td>
    <td><strong>Bring your party</strong><br />A shared campaign with independent player identities.</td>
  </tr>
</table>

*Living Worlds and Multiplayer screenshots are from v16.6 and illustrate those continuing modes.*

### Worlds changes in this fork

The goal is to make the authored map, the model's account of a scene, and the saved game agree. Previously, a plausible sentence could imply movement or an opened door while the map and saved state still said otherwise. Large worlds also need enough local context for NPCs to make grounded decisions without sending the entire world to a model on every turn.

| Area | What changed | Why |
| --- | --- | --- |
| **World structure and lore** | **Generate World Structure** in World Overview or World Lore builds a stable place and connection index from existing records without AI by default. Optional AI suggestions are staged for review. The place guide shows routes, access, contents and who knows a place. | The DM and NPC simulation can use relevant, bounded place information while authored lore and permissions remain the source of truth. Generation does not invent routes or silently replace hand-written content. |
| **Map and floor plan** | World Architect now offers an editable floor plan alongside the graph. Place or move rooms, resize markers, connect rooms, bend paths with waypoints, pan, zoom and fit the map. A connection inspector can set its initial lock, required key or item, and whether an unlock check is allowed. | Authors can see and edit the same connections the travel rules use. Moving a marker or bending a line changes only the drawing; creating a connection changes the actual route. The map does not grant travel through a blocked or nonexistent exit. |
| **Travel and doors** | Player movement, companions and NPC travel use shared directed exits, travel times, access rules and current door state. Keys and permitted checks can open mapped doors; blocked routes stay blocked and are reported. The play map marks the current location. | The story, NPC locations and map should reflect the same confirmed journey, including multi-step travel and people moving together. |
| **Linked World actions** | A World turn can contain ordered actions with explicit dependencies and typed effects. The engine validates them against a temporary working state, then saves the complete result atomically. Model-written narration waits until that commit succeeds; a later blocked step may follow an earlier confirmed success. Turn failures remain visible beside the input. | Compound requests can keep real partial outcomes without saving a broken half-turn or presenting an uncommitted result as fact. New wording and combinations of existing operations do not need a new language-specific parser. |
| **Existing campaigns** | Legacy V2/V3 receipts retain their replay path. Isolated copies of two existing campaigns, **The Submission Vault** and **Aurelia**, were continued for several turns, saved and reloaded while preserving their prior world state. | Existing saves need to remain playable, not merely importable. The test copies did not overwrite the original saves. |

The map is an authoring and inspection tool, not a shortcut around World rules: selecting a place during play shows its details; travel still follows valid exits and confirmed actions. Technical effects remain limited to registered operations. A model that proposes an unknown effect or an invalid action reference cannot commit it. Successful turns use the existing regular model call; a malformed response can still require bounded repair, and waiting for validation and storage may delay when story text first appears.

For implementation details and acceptance evidence, see [World Lore and structure](docs/world-lore.md) and [linked World actions](worlds/LINKED_WORLD_ACTIONS_IMPLEMENTATION.md).

## Your models, your machine

Horde Studio is free to run and its source is available in this repository. The browser interface and local services run on your computer. Connect local OpenAI-compatible text servers, ComfyUI and supported local image endpoints, or choose cloud text and media providers.

**Local storage does not make cloud generation private or free.** Selected providers receive the content required for their requests and may charge for generation. Video generation can take time and fail; reference support and output quality vary. Check connections and autonomous spending controls before enabling them.

- Local browser data and a local Virtual Humans 2.0 simulation database
- Exportable characters, worlds, conversations and saved lives
- Provider credentials excluded from normal project exports
- Vanilla HTML, CSS and JavaScript; Python bridge and Node.js simulation runtime
- No frontend build process or dependency installation for the included application

---

## Supported providers

### Text generation

| Mode | Examples |
|---|---|
| Cloud | OpenRouter, GPTProto, NanoGPT, NVIDIA NIM, Amazon Bedrock |
| Local / self-hosted | Ollama, LM Studio, KoboldCpp, llama.cpp, vLLM, text-generation-webui, and other OpenAI-compatible servers |

### Images and creative tools

| Integration | Use |
|---|---|
| ComfyUI | Run API-format image workflows locally |
| OpenAI-compatible local image servers | Generate images through a local-device or private-LAN endpoint |
| Higgsfield MCP | Connected creative-media tools through the local bridge |
| Magnific MCP | Connected enhancement tools through the local bridge |

### Additional services

- Open-Meteo geocoding and weather data
- Browser and provider-based text-to-speech options

---

## Quick start

Download the [v18.3.6 portable ZIP](https://github.com/ddkhan24/hordestudio/releases/tag/v18.3.6), extract the complete folder, then run the launcher for your operating system. Do not open `index.html` by itself. When updating, keep a verified backup, restart the launcher and refresh the browser.

That portable ZIP is the upstream release. For the Worlds changes in this fork, clone or download this repository's `main` branch and launch it from the source folder as shown under [Development](#development).

### Requirements

- Python 3
- Node.js 18 or newer for Virtual Humans 2.0 when launching a source checkout (or set `HORDE_NODE_EXECUTABLE`). Portable packages built from this checkout include a verified Node.js runtime for macOS, Windows and glibc Linux on supported architectures; Alpine/musl Linux and older published ZIPs still need a separate Node installation.
- A modern desktop browser
- An AI provider or local model server for generation

No `npm install`, build command, virtual environment, or `pip install` is required for the included application.

### macOS

Double-click:

```text
Start Horde Studio.command
```

If macOS blocks execution, run this once inside the project directory:

```bash
chmod +x "Start Horde Studio.command" start-horde-studio.sh
./start-horde-studio.sh
```

### Windows

Double-click:

```text
Start Horde Studio.bat
```

### Linux / Chromebook Linux environment

```bash
chmod +x start-horde-studio.sh
./start-horde-studio.sh
```

### Direct launch

```bash
python3 horde_mcp_bridge.py --open
```

Horde Studio opens at:

```text
http://127.0.0.1:43127
```

Running the launcher again is safe. If Horde Studio already owns the port, it opens the existing instance rather than starting a duplicate bridge.

To use a different port:

```bash
HORDE_SERVER_PORT=43128 python3 horde_mcp_bridge.py --open
```

---

## First-time setup

1. Launch Horde Studio.
2. Open **Settings → Connections**.
3. Choose a text provider:
   - Add an OpenRouter or GPTProto key, or
   - Configure a local OpenAI-compatible server.
4. Select a model and test the connection.
5. Optionally configure image generation, voice, weather grounding, and MCP providers.
6. Import or create a character, start a World, or open **Virtual Humans 2.0** and select Aslyn Jonas.
7. For a Virtual Human, review **Life** and its autonomy controls before starting background activity.

---

## Local model examples

Use the base URL exposed by your local server. Exact model IDs and endpoints depend on the application running the model.

| Server | Common base URL |
|---|---|
| Ollama | `http://127.0.0.1:11434/v1` |
| LM Studio | `http://127.0.0.1:1234/v1` |
| KoboldCpp | `http://127.0.0.1:5001/v1` |
| llama.cpp server | `http://127.0.0.1:8080/v1` |

> [!TIP]
> If your model server runs on another computer on your LAN, the application's Content Security Policy must explicitly allow that machine's IP address.

---

## ComfyUI setup

1. Start ComfyUI, normally at `http://127.0.0.1:8188`.
2. Export your workflow in **API format**.
3. In Horde Studio, open **Settings → ComfyUI & local image servers**.
4. Paste the workflow JSON.
5. Confirm or override the detected prompt and seed nodes.
6. Add a `LoadImage` node ID when the workflow should receive a Virtual Human identity reference.
7. Run the built-in photo test before enabling autonomous image generation.

The local bridge uploads configured references, queues the graph, polls its history, and retrieves the generated image without exposing bridge credentials to the browser application.

---

## Import and export

Horde Studio supports portable project data and common roleplay formats.

### Character and chat formats

- `.horde`
- `.nexus`
- SillyTavern PNG character cards
- SillyTavern-style chat-completion preset JSON
- Full Horde Studio backups

The built-in preset list includes Freaky Frankenstein 5.4 Internal States. Select it in Character Studio for its full modular prompt, styled dialogue, graphics and collapsible state panels. Fine-Tune can turn individual modules on or off. A 32k context and roughly 4k output tokens are a practical starting point for the full default configuration; smaller local models may need fewer modules. It is optional in World Play, where only compatible prose, NPC-voice and presentation modules run; Horde's canonical clock, dice, inventory, quests and NPC state remain authoritative. Virtual Humans do not use this preset. Existing saves using 4 MAX keep that version until you choose 5.4; no preset is silently rewritten.

### World formats

- `.horde_world`

### Virtual Human data

- `.horde_human.zip`: import directly without unpacking
- Clean templates for sharing a character without personal player history
- Full Portable Human packages with conversations, saved life and media
- Legacy JSON `.horde_human` imports remain supported

Imported lives are isolated copies. Keep the original installation until you have verified the restored life and media.

Keep backups of important projects before upgrading or making large structural changes.

---

## Data and privacy

### Application data

Browser application data is stored in **IndexedDB** under the Horde Studio origin. Virtual Humans 2.0 also persists life state in the local service's **SQLite** database (`vh2-worlds.sqlite`) in the application configuration directory.

Deleting browser site data, using a different browser profile, or changing the local origin can make that state unavailable. Export regular backups.

### MCP credentials

OAuth credentials used by the local bridge are stored with owner-only permissions outside the browser app:

| Platform | Location |
|---|---|
| macOS | `~/Library/Application Support/Horde Studio/mcp-auth.json` |
| Linux | `~/.config/horde-studio/mcp-auth.json` |
| Windows | `%APPDATA%/Horde Studio/mcp-auth.json` |

Normal Virtual Human exports and full application backups do **not** include this credential file.

### Network scope

The included bridge binds to `127.0.0.1` rather than exposing the application to the wider network.

---

## Project structure

```text
hordestudio/
├── index.html                  # Application shell and views
├── style.css                   # Complete visual system
├── app.js                      # State, UI, chat, worlds, and simulations
├── rpg-mechanics.js            # Shared optional RPG and equipment rules
├── multiplayer-engine.js       # Canonical multiplayer campaign state
├── multiplayer.js              # LAN/Internet party UI and synchronization
├── presets.js                  # Included system presets
├── horde_mcp_bridge.py         # Local server, MCP auth, and image relay
├── virtual_humans/             # VH2 and shared Virtual Human code
│   ├── frontend/               # Workspace, page builders, browser UI and CSS
│   ├── engine/                 # Simulation engines, Node workers and schemas
│   └── backend/                # Python services, persistence and providers
├── MCP_SETUP.md                # Detailed bridge and media setup
├── Start Horde Studio.command  # macOS launcher
├── Start Horde Studio.bat      # Windows launcher
├── start-horde-studio.sh       # Linux/macOS shell launcher
└── scratch/                    # Audits, fixtures, and stress tests
```

Virtual Human implementation files are grouped in `virtual_humans/`; none need to be kept loose beside the launchers. Portable builds preserve the same structure inside `app/`, with the platform launchers and `START HERE.txt` at the package top level.

---

## Architecture

Horde Studio intentionally keeps its stack simple and portable.

- **Frontend:** vanilla HTML, CSS, and JavaScript
- **Persistence:** IndexedDB plus SQLite for Virtual Humans 2.0
- **Local bridge:** Python standard library
- **Virtual Humans 2.0:** local Python service and Node.js simulation runtime
- **Text APIs:** OpenAI-compatible chat-completion patterns plus supported cloud providers
- **Media:** ComfyUI, compatible local image endpoints, MCP integrations, and TTS
- **Build system:** none

This makes the project easy to inspect, modify, back up, and run without a package manager.

---

## Development

Clone or download the repository, then run the local bridge:

```bash
git clone https://github.com/Frief84/hordestudio.git
cd hordestudio
python3 horde_mcp_bridge.py --open
```

Edit the source files directly and reload the browser; there is no frontend compilation step. For current module ownership, startup, backend routes, and portable packaging, start with the [developer documentation](docs/development/README.md). `index.html` registers browser scripts, while domain behavior lives primarily under `chat/`, `worlds/`, `virtual_humans/`, `infrastructure/`, and `ui/`.

The `scratch/` directory contains browser harnesses, world fixtures, audits, and stress tests for systems such as movement, factions, quests, shops, simulation state, timeline seeds, and world consistency.

---

## Safety notes

- Never commit API keys, OAuth files, exported private conversations, or personal Virtual Human archives.
- Review third-party model and media-provider privacy policies before sending sensitive content.
- Only import character cards, presets, worlds, and backups from sources you trust.
- Keep the bridge bound to loopback unless you fully understand the security implications of exposing it.

---

## Feedback and contributions

Horde Studio is built for writers, roleplayers, worldbuilders, local-model users, and creators who want deeper simulation than a standard chatbot provides.

Useful feedback includes:

- Reproducible bugs
- Model-specific prompt or formatting failures
- Broken import/export cases
- World-state inconsistencies
- Performance issues in long-running timelines
- Accessibility and usability improvements

When reporting an issue, include your operating system, browser, provider, model, reproduction steps, and a redacted export when possible.

---

<div align="center">

## Launch your universe.

**Characters that remember. Worlds that evolve. Lives that continue.**

</div>
