# Application settings and local tools

[← Manual contents](README.md)

## Connect a text model


1. Open Settings → Connections. Configure the provider you intend to use. Cloud services need an account key; local or self-hosted services need their OpenAI-compatible base URL and, if required, a key.
2. Open Settings → AI & Models. Choose that provider, refresh its catalog, then select or type an exact text model ID. A provider name is not a model ID. The ID is sent as entered.
3. Save the settings. Check the connection using the available test and a short real conversation. A saved key or populated model field alone does not prove generation works.
4. When using a local model, start its server and load a model before testing. Enter its API base URL, including /v1 when that server requires it. Do not paste a webpage URL or append /chat/completions to a base that Horde extends itself.
5. Open the character or World model page to confirm the effective provider and model. Per-character and per-world choices can override the shared default. Virtual Human photos and voice use separate connections.
If the catalog is empty, verify the URL/key and model availability. An exact custom ID can work even when catalog discovery is unavailable.

![Choose a provider and exact model in AI & Models.](screens/settings-models.webp)

*Choose a provider and exact model in AI & Models.*

## Connections, local servers and credentials


Settings → Connections exposes the supported text accounts: OpenRouter, GPTProto, NanoGPT, NVIDIA NIM, Amazon Bedrock, Custom API and Local / self-hosted. Configure only the service you use. Account-specific endpoints and headers must match that provider's instructions.
Custom API uses an OpenAI-compatible contract. Horde calls BASE_URL/models and BASE_URL/chat/completions. Use HTTPS for cloud services or localhost HTTP for a local server. For a LAN text server, the application's Content Security Policy must allow that machine's address; changing an endpoint alone may not be enough.
Cloud generation sends the required prompt and references to the chosen service. Review the connection's remember/device-storage option before saving a key on a shared computer. Exports do not substitute for reconnecting provider accounts on another installation.
Use the URL your model server actually reports. Common local defaults are examples, not guarantees. A server must expose a compatible API, have a model loaded, and accept the configured model identifier.

| Local application | Common API base |
| --- | --- |
| LM Studio | http://127.0.0.1:1234/v1 |
| Ollama | http://127.0.0.1:11434/v1 |
| KoboldCpp | http://127.0.0.1:5001/v1 |
| llama.cpp server | http://127.0.0.1:8080/v1 |

![Connections holds cloud accounts and local endpoints.](screens/settings-connections.webp)

*Connections holds cloud accounts and local endpoints.*

## Images: ComfyUI and compatible local endpoints


Settings → Images configures MCP media and ComfyUI/local image servers. A local text server and local image server are different connections.
1. Start ComfyUI and confirm its actual URL, commonly http://127.0.0.1:8188. Export a working workflow in API format, not the ordinary visual-editor format.
2. Paste the JSON into the ComfyUI workflow field. Confirm or override the detected prompt and seed node IDs.
3. Supply a LoadImage node ID when the workflow should receive a Virtual Human identity reference. The graph must actually use that input for useful continuity.
4. Run the built-in photo test. Check that the bridge uploads references, queues the graph, polls history and retrieves a real image.
5. Select that image route per character/human and test manual generation before enabling background photos.
Private-LAN local image endpoints are supported where configured. The remote ComfyUI machine must listen on its LAN interface and allow the relevant port; public Internet hosts are blocked in this local-server flow. Keep uploaded reference data consistent with the workflow's expected formats.

![Image provider and ComfyUI settings.](screens/settings-images.webp)

*Image provider and ComfyUI settings.*

## MCP media, speech and certificate problems


Settings → Images contains Higgsfield and Magnific MCP connection cards. Connect/authenticate through the local bridge, then select the provider per human under Photos & Voice. A connected bridge and a connected media account are separate checks.
OAuth credentials are stored outside the browser application in an owner-only mcp-auth.json file in the platform's Horde Studio configuration directory. Ordinary human exports and full browser backups do not include that file; reconnect on another machine.
For HTTPS certificate failures, the bridge uses its default trust store plus installed certifi or an explicit HORDE_CA_BUNDLE. Do not disable certificate verification. An expired provider/proxy certificate must be renewed by its operator. The repository's MCP_SETUP.md has the detailed procedure.
Settings → Local Runtime also exposes local speech integration for servers implementing POST /v1/audio/speech. Choose the local engine for each human in Photos & Voice. Test audio playback and browser permissions separately from text replies.
Keep the application launcher running; it owns the loopback bridge. If an MCP card says offline, inspect the launcher status and local address before repeatedly reconnecting the external account.

![Virtual Human voice controls.](screens/virtual-human-voice.webp)

*Virtual Human voice controls.*

## Labs and TinyBrain local cognition


Fresh setups use [TinyBrain 3](tinybrain-3.md) in Worlds. Select **TinyBrain** beside the composer or open **Labs** to change the setting. **Assist with clear actions** handles movement, clothing and objects, including up to three linked steps. Choose Review each suggestion to approve them yourself. On an older installation, choose **Set up TinyBrain 3 for Worlds**, then **Save Labs setup**. This switches your local runtime. The World must also allow local commands. The engine handles exact commands first. TinyBrain can interpret other short actions, and the DM handles conversation and longer roleplay. Other areas are observation only.

For the older runtimes, choose Connected local server, TinyBrain 2 - Needle, or the legacy embedded runtime. The connected route needs a running localhost server, optional key and a compatible selected model. Use Discover local servers and Test connection before saving.
TinyBrain 2 is a structured router, not a roleplay writer. Its model downloads only after Download & install. The confidence gate rejects low-confidence proposals and keeps the deterministic fallback; valid JSON does not bypass world-state validation.
Choose Off, Shadow or Assist separately for Chat, Worlds and Virtual Humans. Start in Shadow so you can inspect proposals before allowing assistance. Review the Trust dashboard for speed and validity, then enable Assist only for the workspace you tested.
Select a compute budget: Eco allows up to 6 calls/hour, Balanced up to 18, Responsive up to 40. Private diagnostics can be retained without prompt text. Save Labs setup and compare a short repeatable scene with the baseline.
A timeout or malformed result falls back to the normal engine. Your main text, image and voice connections remain separate. Labs supports selected local cognition; it cannot replace every World rule or generate the main conversation through Needle.

## Pip, customization and reading comfort

Open **Appearance** in the sidebar. Choose **Follow device**, **Light**, **Dark** or **Custom**. Preview dialogue and narration, adjust the Chat and Worlds reading size from 10 to 40 pixels, then select **Save appearance**. Changing a preset preserves your custom colours.

Pip is the built-in local Horde Studio guide. Open Pip, ask where a feature lives, paste a redacted error or use the suggested prompts. It answers from the local handbook. TinyBrain may route a question, but Pip cannot alter a save.
Use Pip for product navigation and initial troubleshooting, then inspect the relevant feature's own status and diagnostics. A support answer is not a receipt proving a World correction or life change was applied.
Customize and Settings → Appearance adjust presentation, including editor text/window styling where provided. Choose readable font size, contrast and backgrounds. Test long text fields after changing editor appearance.
On smaller screens, side panels may collapse or group navigation. Open the relevant HUD/life group rather than assuming the feature disappeared. Use search inside Live human to find a setting by name. Expand advanced settings only when needed.
Classic World presentation is useful for accessibility and performance. In screenshots, zoom your PDF reader to inspect small UI labels; the manual's prose repeats the important path and action so the screenshot is not the sole source of instructions.

![Pip provides help from the manual.](screens/pip-help.webp)

*Pip provides help from the manual.*

## Settings map

Open **Settings** at the bottom of the sidebar. **Connections** stores provider endpoints and credentials. **AI & Models** selects text models. **ComfyUI & local image servers** handles local image workflows. **Memory** selects retrieval and consolidation behavior. **Behavior**, **Appearance**, **Runtime** and **Data** hold the corresponding application defaults and maintenance controls. Save a change, then make one small test request in the affected workspace.

![Memory settings](screens/settings-memory.webp)

*Memory configuration in a fresh demonstration profile.*

![Local Runtime settings](screens/settings-runtime.webp)

*Local Runtime shows bridge and launcher controls.*
