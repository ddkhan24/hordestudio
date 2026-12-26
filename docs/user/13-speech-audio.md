# Speech synthesis and audio

[← Manual contents](README.md)

## Choose a speech engine

Open **Settings → AI & Models → Text-to-Speech**. The **TTS system** menu offers **No TTS**, **Kokoro TTS**, **Ming 3.0 TTS** and **Local Neural TTS (OpenAI-compatible)**. Text chat can work with **No TTS**; speech is optional. For Kokoro or Ming, use the displayed install and status controls, then choose the processing device or model. GPU mode needs a working CUDA provider; it does not silently switch to CPU. For an existing local speech server, enter its **Server Base URL**, optional API key and run **Test local TTS server**. That server must support `POST /v1/audio/speech`.

In **Virtual Humans Studio → Appearance, photos & voice**, choose the person's **Speech Engine**. Available choices include **Browser Web Speech API (Offline)**, **Cloud Neural TTS (High Quality)**, **Local Neural TTS (OpenAI-compatible)** and **Kokoro Local (ONNX)**. For neural speech, select a compatible model and voice, then review audio format and speed. Use **Play Sample Line** to test intelligibility and volume before using voice notes in conversation. The browser's own voice list and audio permissions vary by browser and operating system.

In **World Editor**, optional Kokoro controls set a narrator or World voice. A configured text model does not itself produce speech. If text replies work but playback is silent, check the selected engine, speech model, browser audio permission and the local service status separately.

**Example:** For a first local test, select **Kokoro TTS** in Settings, confirm **Check Kokoro status**, select **Kokoro Local (ONNX)** for a Virtual Human, and play the sample line. Install the model only if you intend to use local synthesis; downloads and disk space are separate from the included app.

## MCP media, speech and certificate problems


Settings → Images contains Higgsfield and Magnific MCP connection cards. Connect/authenticate through the local bridge, then select the provider per human under Photos & Voice. A connected bridge and a connected media account are separate checks.
OAuth credentials are stored outside the browser application in an owner-only mcp-auth.json file in the platform's Horde Studio configuration directory. Ordinary human exports and full browser backups do not include that file; reconnect on another machine.
For HTTPS certificate failures, the bridge uses its default trust store plus installed certifi or an explicit HORDE_CA_BUNDLE. Do not disable certificate verification. An expired provider/proxy certificate must be renewed by its operator. The repository's MCP_SETUP.md has the detailed procedure.
Settings → Local Runtime also exposes local speech integration for servers implementing POST /v1/audio/speech. Choose the local engine for each human in Photos & Voice. Test audio playback and browser permissions separately from text replies.
Keep the application launcher running; it owns the loopback bridge. If an MCP card says offline, inspect the launcher status and local address before repeatedly reconnecting the external account.

![Virtual Human voice controls.](screens/virtual-human-voice.webp)

*Virtual Human voice controls.*
