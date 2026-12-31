# Installation and first run

[← Manual contents](README.md)

## How to use this manual


This manual follows the current Horde Studio interface. Use the linked contents to open a task, the PDF bookmarks to move between sections, and the alphabetical index to find a setting. Search with Ctrl+F on Windows/Linux or Command+F on macOS. Screenshots are real application screens captured in an isolated demonstration library; Maya Chen and Harbour Museum Mystery are teaching examples, not included character packs.
For your first session, follow Installation, Connect a text model, and Choose your experience. Then take either the Virtual Human first conversation route or the World first playable scene route. You can finish both without generating any images or video.
Each topic explains where to go, what to enter, and what to check. The example boxes contain suggested authored text; they are not model responses. Screenshots show the relevant part of the interface and can be enlarged in your PDF reader. Advanced controls belong after the basic route works.
The app saves different kinds of data in different places. Character templates define starting content. Timelines contain played history. A text transcript is useful for reading but cannot restore a playable campaign. The backup chapters explain which export to choose.

## Installation and first launch


1. Download the Horde Studio portable ZIP. Extract the entire archive into a normal writable folder. Keep the app folder beside the launchers; do not move one launcher away from the rest of the package.
2. Install Python 3 if it is not available. The portable package includes the Node runtime for supported macOS, Windows and glibc Linux architectures. A source checkout, older package, or Alpine/musl system needs Node 18 or newer.
3. Run the launcher for your operating system. Leave its terminal running while using the app. Open the local address shown by the launcher; the default is http://127.0.0.1:43127. Opening index.html directly skips the local services.
4. Use a modern desktop browser. Keep the same browser profile and local address when returning to your library. Browser data belongs to that origin.
5. Open Settings, connect a text model, and test one small conversation before adding optional services. No npm install or application build step is needed for the portable package.

| System | Launcher |
| --- | --- |
| Windows | Start Horde Studio.bat |
| macOS | Start Horde Studio.command |
| Linux / Chromebook Linux | start-horde-studio.sh |

**Example**

macOS / Linux terminal alternative:
chmod +x start-horde-studio.sh
./start-horde-studio.sh

![The first-run application shell and sidebar.](screens/main-navigation.webp)

*The first-run application shell and sidebar.*

## Start here

The first time you open a fresh library, choose a path on the illustrated welcome screen. Skip to library dismisses it. To return, open Chat Library → Start here.

1. Choose Chat to browse characters. Play opens a character. The first AI reply needs a configured text model.
2. Choose Virtual Humans to create a person in three steps. Try an example fills only blank fields.
3. Choose Worlds to resume a story or explore the included adventures. Choose Build your own world to start a new draft.
4. Choose Set up a model to open Settings. Select a provider, use the shortcut beneath it to reach its key or server address, then return to AI & Models and select a model. Save changes and try a short conversation. An entered key doesn’t confirm a successful connection.
5. On a phone, use the section selector beneath the Settings search field. Search for a field such as Default Text Model to jump to it directly.

![The welcome choices on a new installation.](screens/start-here.png)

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

## Configure Ollama

1. Install Ollama from its official distribution, start its local server, and download a chat model using Ollama's own instructions. Keep the server running while using Horde Studio.
2. In **Settings → Connections**, choose **Local / self-hosted** and enter `http://127.0.0.1:11434/v1` as the usual OpenAI-compatible base URL. Use the actual host and port shown by your Ollama setup if they differ.
3. In **Settings → AI & Models**, choose that local connection. Refresh the catalog or enter the exact installed model ID. Save changes.
4. Open a simple character chat and send a short message. If it fails, check that Ollama has a model installed and that the model ID, URL and server availability match. A blank catalog by itself does not prove that Ollama cannot work.

A local Ollama text model does not automatically provide images, video, speech or the VH2 simulation service. Those use their own settings and local runtime. A remote Ollama server on another computer may also need the app's network access policy adjusted; using the local loopback address is the simplest first test.
