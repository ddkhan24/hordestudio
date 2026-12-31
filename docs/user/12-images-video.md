# Image and video generation

[← Manual contents](README.md)

Image generation, Virtual Human media and Video Adventures are separate workflows. Each requires a compatible provider; media requests may cost money and can fail or remain pending. Video Adventures is marked **ALPHA** in the sidebar.

## Photos and identity references


Edit human → Appearance, photos & voice configures the image capability, provider/model, personal photo direction and identity anchors. Start by selecting a supported image connection. A working text model alone cannot generate photos.
Use one clear identity reference that matches the authored appearance. Additional approved angles can help supported models. Describe stable features in appearance and use photo direction for framing, camera style and exclusions.
Test one manual photo before enabling autonomous images. Confirm actual image bytes appear in the app. A written prompt or failed download is not a completed photo. Review Image activity for submitted work and errors.
Live human → Reference Library organizes portraits, character sheets, room and place references, clothes and props. Approve relevant references and link them to the correct entity. Provider reference count and format limits still apply; more images are not always better.
For a new character, keep identity, one room and one outfit visually consistent before building a large reference bible. Existing imported starter assets do not prove that your newly configured provider can generate fresh images.

**Example**

Photo direction: Natural window light, documentary framing, normal proportions. Preserve dark shoulder-length hair and brown eyes. At home, use the navy cardigan and the green task lamp in the work corner.

## Chat media permissions and camera behavior


Edit human → Appearance, photos & voice includes explicit chat media permissions. Allow generated photos and selfies in chat and Allow voice notes in chat control whether those capabilities appear among the human's tools. Disable a capability you do not want requested during conversation.
Neural voice audio is generated when a note is played. In Photos & Voice, set separate daily limits for spontaneous rendering and direct chat requests. They reset at 00:00 UTC. Use Request only to stop unsolicited chat photos while keeping direct requests available. Image Settings in Live Human also controls the background provider. Manual generation has its own confirmation.
For a direct request, describe one image and include any changes to the scene, such as “Send me a wide photo in the garden wearing the red coat.” The photo arrives in a separate message after rendering. Check Image activity if the photo remains pending.
Who holds the camera? offers Smart context, Self-captured only, Allow plausible photographers and Follow scene wording. Smart context chooses an appropriate front-camera, mirror, timer, group or third-person approach from the actual scene and present people. Choose self-captured only for a deliberately personal phone-photo style.
Photo continuity minutes keeps follow-up context within the configured interval; 0 disables it. Use personal photo direction for consistent framing and appearance for stable physical traits. Do not force a photographer into an empty room through a caption.
Review provider/model and references, test one manual image, then inspect Image activity. A request timeout should be checked before another submission. Fictional gift/money permissions remain separate from these real media-generation actions.

| Control | What it governs |
| --- | --- |
| Chat photo permission | Photo/selfie tools during conversation |
| Chat voice-note permission | Voice-note capability; playback generates neural audio |
| Automatic and requested photos | Separate allowances for spontaneous rendering and direct chat requests |
| Chat photo behavior | Natural, Request only, or Photo friendly |
| Camera policy | How a plausible photo is captured |
| Continuity interval | Reuse of recent photo context |

## Reference Library and asset bible


Open Live human → Reference Library. References are grouped so a portrait, room, place, garment or prop can be found and reused. The library is a visual continuity system, not the life clock or a replacement for authored facts.
1. Select the entity you want to illustrate. Check that its name and description match the life.
2. Add or generate a relevant reference through the available controls. Inspect the result before approving it.
3. Link it to the correct person, place, room or object. A beautiful room image linked to the wrong place can mislead later photo generation.
4. Test one scene using a small compatible reference set. Review the actual provider output for identity and setting continuity.
Aslyn's bundled example includes approved references for 22 authored places and six rooms. A newly discovered map venue may only have geographic data. It still needs its own authored/approved visual reference when you want a consistent interior.
Keep a concise art/asset bible: stable appearance, clothing, room features and recurring props. Export the human after verifying that referenced media is present. Export warnings about missing assets deserve inspection before deleting the original installation.

## Social feed, gallery and media jobs


Edit human → Social presence defines caption voice, posting rules and access boundaries. The social drawer in Chat contains Feed, Gallery and Clips. These belong to the shared life, even when conversations are persona-specific.
Feed shows published social content. Gallery can hold private photos and ideas. An idea can store a prompt and references without submitting a paid image. Treat a draft idea, a submitted job and a published post as three different stages.
Live human → Media is the author view for captured moments, generation jobs and publishing controls. Use Image activity to inspect successful output or failures. Automatic background photos have separate enable/limit controls from a manual generation action.
Review a caption and access setting before publishing within the simulation. A generation prompt is production direction; it is not automatically the text other characters see.
Photos retain their proportions. Use a clear identity reference and a relevant room/place reference, then inspect one manual result. If jobs fail, fix the provider or reference problem before queuing multiple retries. A provider timeout can leave an uncertain job; check its existing status first.

## Social profile setup and audience boundaries


Open Edit human → Social presence. Choose an identity/profile, posting cadence, audience and the player's initial social role. These settings describe the authored social starting point; the player's private chat relationship is a related but separate history.
Cadence can be rare, weekly, daily or very active. Begin with a low cadence or automatic posts off while testing. Caption voice and posting rules should reflect the same person as Chat, but captions need not mimic private messages word for word.
Select the content categories you intend: everyday life, work, hobbies, travel, thoughts or other available categories. Photo-post ratio controls the intended balance, not proof that an image provider is ready. Adult/intimacy-related categories and intensity controls should match the authored access boundaries and supported provider route.
Audience can be public, friends/followers or private. The player's starting role can be stranger, follower, mutual, friend or a supported subscriber role. Review access rules deliberately; a new acquaintance should not accidentally start with every private-media permission.
Inspect the social drawer's Feed, Gallery and Clips after saving. Existing starter posts are authored assets. New background posts may use text requests, and newly rendered photos/clips have separate provider requirements and costs.

**Example**

Maya: low-frequency work and hobby updates; friends/followers audience; player begins as a stranger. Captions are observant and understated. Leave automatic paid media off until one manual test succeeds.

## Video clips and voice

Open **Social Media** in a conversation, or **Social** on a phone. Feed shows posts and comments. Gallery opens photos at full size. Clips shows that person's videos. To browse across public profiles, use **Clips** in the Virtual Humans library. A private profile or one without published media can leave the feed empty.

Scroll or use the up and down arrows to change clips. Select a video to pause or play. With keyboard focus on the feed, Space does the same. Sound starts muted. If you use reduced motion, press play to begin. A heart marks a favorite. If a video is missing, choose **Try again** to reload it. This does not start a new render.


Edit human → Video & clips configures clip style and provider routing. The social drawer's Clips tab presents available clips. Generate a clip on demand rather than assuming every social moment automatically produces a video.
Write production direction describing subject, setting, movement, framing and continuity. Keep it separate from the public caption. Use Edit caption to change what viewers read below the video without treating that caption as the render instructions.
Supported references and model capabilities vary. Choose a provider/model that supports the type of clip you need, inspect the configured reference set and test a short example. Existing bundled clips are starter assets, not evidence of a new successful request.
Photos & Voice also configures voice notes/calls and browser or provider TTS options. Local speech servers are configured in Settings → Local Runtime when they implement the compatible speech endpoint. Choose the desired engine per human.
Calls share life transcript and attention. A sleeping or occupied human may not be available just because a voice engine is configured. Test text and life status first, then test speech playback. Check browser audio permissions if a successful speech response cannot be heard.

**Example**

Clip production direction: Maya stands beside the museum workbench, turns a small frame toward the window and examines a corner. Slow handheld medium shot. Preserve the cardigan and workshop references.
Caption: A small repair before opening.

![Virtual Human video and clip controls.](screens/virtual-human-video.webp)

*Virtual Human video and clip controls.*

## Plan a branching film


Video Adventures is a separate mode from simulation Worlds. It plans a persistent branching film: a text Director prepares choices and only the chosen path incurs video generation.
Open Video Adventures > Create Video Adventure. Define the premise, tone, recurring cast and references. Keep a first story small: one place, one character and two meaningful next choices. Confirm the Director text model before rendering.
In production settings, choose the provider route, primary renderer and optional fallbacks. Configure required keys through the relevant connection controls. Standard uses Fal; alternate adult-content routes use HotAPI where configured. Mandatory provider/model checks can still reject requests.
Choose resolution, duration, aspect ratio and session spending limit. Review the estimated block cost shown by the app rather than treating a printed manual as a current price list.
Save and open a timeline. Plan & prepare produces the next planned block. Review direction/choices and render the path you want. Keep production text concrete: subject, action, setting, framing and continuity. This mode does not inherit all the canonical map/RPG behavior of World Play.

![Video Adventures entry point.](screens/video-adventures.webp)

*Video Adventures entry point.*

## References, render jobs and timelines


Character reference handling offers Smart auto, direct supported multi-reference routes and a composed identity-anchor strategy. Smart auto selects a suitable route; an anchor may require a separate image-generation step. Reference support depends on the selected model.
Use consistent cast descriptions and a small approved reference set. Review the first rendered shot for face, costume, setting and motion continuity before extending the story. A successful planning response is not a completed video.
The play screen shows the player, timeline, choices and recorded spend. New timeline creates another story run; rename runs to distinguish branches. Choose a next beat before generating the corresponding video block.
Fallback renderers can improve recovery but may change style or incur another provider attempt. For an uncertain timeout, inspect the existing job/status before submitting a duplicate. Completed clips are downloaded locally through the bridge.
Short durations and modest resolution help with a first test. Provider model names, capabilities and prices change; use the live catalog and current estimates. Export/back up your broader app data and inspect what the supported backup includes before deleting a run or moving machines.

![Video Adventures studio in a fresh demonstration profile.](screens/video-studio.webp)

*Video Adventures studio in a fresh demonstration profile.*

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

## Generation boundary

The screenshots show configuration and editor controls only. This documentation run did not submit a paid image or video job. A successful render depends on a configured provider, its current availability, compatible model and any required references. Inspect the provider's cost and the app's job status before retrying a timeout.
