# Play interface and usable terrain

## What each screen owns

Chat keeps the speaker, selected session, persona and linked memory scope together. The reader panel checks the conversation owner, active session, record status, continuity and persona before showing a pin. Narrow layouts keep the composer and move secondary tools into the existing menus.

Virtual Humans uses a message thread with a life indicator. Contact shortcuts read the active timeline. The social view and gallery keep their existing media filters. The contact panel must never treat the private gallery as a public feed.

Worlds leaves the transcript central. Current location, a small map, weather, exits and nearby people live in Now. Character, Inventory, People, Journal and History are separate. Director and Debug use their own controls. When resizing, follow the most recent message only if the reader was following the end of the transcript. Player and guest views must be checked separately. Changing themes or opening a tool must preserve the draft.

The theme factory in `ui/theme.js` resolves device, preset and custom colours. `ui/appearance.css` loads after existing styles. `ui/studio.js` maps public names to 54 illustrations using three WebP sheets. Explicit images have priority and illustration choice can be disabled. Serve new artwork through the bridge static file table and verify it in the portable build.

## Design references

[Inkle’s 80 Days](https://www.inklestudios.com/80days/) makes travel time, routes and resources part of the story. Here the map previews the cost and each action travels one leg. [Roll20’s dice controls](https://help.roll20.net/hc/en-us/articles/360039674933-Dice-Roller) separate common rolls from more involved choices. [Larian’s custom difficulty settings](https://baldursgate3.game/news/community-update-25-ain-t-no-party-like-a-withers-party_100) illustrate the value of controlling what a player sees about a check. Worlds previews the actual modifiers and chance for public checks and conceals private checks from the visible roll log.

[Game Accessibility Guidelines on objective reminders](https://gameaccessibilityguidelines.com/indicate-allow-reminder-of-current-objectives-during-gameplay/) informed the on-demand Journal. [Xbox accessibility guideline 112](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/112) informed keyboard focus and return paths. These are design references, not a conformance assessment.

## From a shoreline to a playable area

1. Room builder creates ordinary locations and paired exits. The hand placement tool is `builder.swimmingSpot` in `assets/worlds/room-plan.js`. A water location has `mapWater` set to Pool, Lake or Sea, an explicit entrance, and `explicitAccessOnly` enabled. The parent gives it an address. Only an exit gives it access.
2. The renderer takes a player projection. Dry destinations determine the shoreline. A swim marker sits inside the water. The water surface can select a single known destination. Multiple areas require individual markers. Selection previews the route. Only confirming travel advances the simulation. A manually selected illustration or map terrain never adds an exit.
3. In `worlds/app/scene-controls.js`, a short swim command binds against currently visible exits before TinyBrain. Named choices use the current target. A stale choice fails revalidation. Dialogue and longer actions remain available to the normal roleplay path. A timed swim uses the same World clock as a wait, with swimming recorded in the result. Entering and leaving use separate travel actions. Transport stays in `worlds/transport.js`.
4. `worlds/app/travel.js` excludes swim edges from inferred footpaths and autonomous NPC routes. A follower remains on shore. An entry restriction belongs on the water destination. A swimmer can return to an open landing if the water closes. Authors must keep at least one dry exit usable. Adding other locks or closing the landing can still cut off the return.
5. Bellwether’s new municipal pool and public beach each have one water destination. The starter upgrade preserves previous geography patch comparisons and respects locally edited descriptions. An existing installation gains no automatic water links in saved Worlds. The builder can add spots where wanted.

The maps are local diagrams. `worlds/swimming.js` uses the World clock and opt-in `actionRules.water` flags for discrete depth, sea tides, endurance, wet outfits and leisure swims. The travel reducer stores player swim state. The schedule pass handles opted-in idle NPCs with checked outbound and return journeys. Painted terrain outside those places has no physical effect.

## Repeatable checks

- `node scripts/check-engine.js` covers mechanical rules, World content, chat, and Virtual Humans.
- `node scripts/check-worlds-browser.js` includes the appearance checks and the Room builder tests. Use `node scratch/world_room_map_browser_audit.js` for a focused playthrough of generated pool, lake, coast, camp, forest, transport and household plans. It covers ambiguous and hidden routes, closures, walking, time, player possessions, follower positions, map selection, quick actions and mobile reflow.
- `node scratch/appearance_browser_audit.js` verifies the local image sheets, theme persistence, player projection, inventory and draft retention, check visibility and mobile navigation.
- `node scratch/chat_session_isolation_browser_audit.js`, `node scratch/vh2_long_chat_media_browser_audit.js` and `node scratch/vh_social_profile_browser_audit.js` cover the other reading views.

Use isolated storage and a temporary browser profile. For a manual check, import the separate Heron Lake example into a playtest library. Start at School gate, visit Lido deck, then try the last bus to Village green. Visit South beach before taking the ferry to Old jetty. Walk to Swimming beach, enter the cove and reload. Confirm money, clock, belongings, quest status and the way back. Repeat on a phone with the info panel closed.
