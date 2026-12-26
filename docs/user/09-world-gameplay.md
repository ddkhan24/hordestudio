# World gameplay and simulation

[← Manual contents](README.md)

## Play: movement, actions and the status panel


Enter World from the library and complete Session Setup. Confirm your persona/Starting Life, initial location and story preferences before the first action.
Use visible exits or the map for a known movement route. Write ordinary actions clearly: "I examine the frame's lower edge" or "I ask Jo when the delivery arrived." Avoid combining an entire day of travel, purchases and combat into one first test.
The status panel holds current location, clock and enabled game records. Read it after important actions. A scene can change in prose while a state mutation remains unconfirmed; inspect inventory, quest progress and any diagnostics before continuing as if the change happened.
Continue asks the DM to advance without new player input. Roll resolves a requested check when using player-roll mode. Reroll replaces narration but preserves canonical resolved checks. More exposes metadata, presentation, mechanics, summarization, memory and transcript tools.
On smaller screens, open the HUD/status controls when the side panel is collapsed. Prefer Classic view for a readable first session. Use Exit to return to the library without deleting the campaign.

![The authored Aldenmere opening, World controls and current state panel.](screens/world-gameplay-current.webp)

*The authored Aldenmere opening, World controls and current state panel.*

## Map, ledger, memory and state inspection


Map shows the locations and routes relevant to play. A reachable route must exist in authored/canonical state; asking the narrator to teleport does not create a legitimate exit. Check locked routes and travel requirements in the relevant records.
The persistent ledger summarizes World continuity. Inventory, quests, stats, NPC state and consequence records are structured alongside readable narration. Use the status tabs and inspection tools to distinguish a remembered statement from an enforced rule.
More > Memory opens World vector memories when configured. More > Summarize reduces readable history/context through the selected model. A summary is useful context, not a substitute for the playable save or a transcript archive.
Inspect state after a surprising outcome before correcting it. Identify the specific location, item, stat, quest or NPC fact that is wrong. World Audit checks authored consistency; a current timeline correction addresses played state.
When reporting a bug, include the timeline, action, expected change, actual HUD/record result and model/provider. A readable transcript alone can omit the structured record that explains the failure.

## Timelines, corrections and audit workflow


World Play > Timeline offers New timeline, Rename timeline, Correct world state and Delete timeline. Use named timelines for separate campaigns or tests. A new timeline starts from the World's authored setup and selected Starting Life.
Use Correct world state for an intentional repair to the active campaign. Inspect the proposed/current values and change only the inaccurate record. Editing narration alone does not necessarily update inventory, quests or NPC state.
World Studio > World Audit checks authored references and consistency. Run it after structural edits, generated content, location deletion, new schedules and rule changes. Fix the source dependency instead of adding prose that contradicts the map.
Use this iteration: save a template backup, make one change, audit, start a new test timeline, play the relevant action, inspect state, then retain or revise the change. Existing long campaigns should not be your only test of a new opening.
Deletion is permanent for the selected timeline unless you have a verified backup. Export a playable campaign before removing valuable history or making broad corrections. Read the export receipt and test an imported copy.

## Worked example: Harbour Museum Mystery


Build a three-location mystery with one NPC before adding complex RPG rules.
1. Set the narrator and intro in Basics. Create Museum lobby as the start, East gallery as the clue location and Harbour cafe as a later conversation location.
2. Connect lobby/gallery in both directions with one-minute travel. Connect lobby/cafe with eight-minute walks. Test returning to the lobby.
3. Place Jo at the lobby with knowledge of the morning delivery. Add a notebook and conservation kit only if inventory is part of this version of the mystery.
4. Begin with Off / Pure Narrative. Add a starting quest only when you want a tracked objective. Make its completion condition achievable and test that the reward is not granted at setup.
5. Enter a fresh timeline as visiting researcher Alex. Ask Jo about the delivery, move to the gallery, examine the frame, and return. Inspect location and clock after each movement.
6. Add Light/check mechanics only after the basic route works. Configure Examination as a capability and test one canonical check. Add visual art last.
7. Run World Audit and export both the reusable template and the played campaign. This gives you a small reliable starting project to expand.

**Example**

First three actions:
"I ask Jo what happened before opening."
Use the East gallery exit.
"I examine the back and lower edge of the empty frame."
Check the saved location and any quest/check result before continuing.

## What the screenshots demonstrate

The play screenshot shows the bundled Aldenmere opening and initial canonical state, before any generated turn. The isolated browser profile had no working text provider, so this guide did not submit an action or claim a generated result. After you connect a text model, describe one action, then compare the narration with the map, status and ledger before continuing.

![New Session Setup in Aldenmere](screens/world-session-setup.webp)

*Choose a starting identity before the first scene; this screenshot precedes the play view above.*

![Map of Aldenmere during play](screens/world-map-current.webp)

*The play map marks the current location and shows authored routes. Selecting a place inspects it; it does not bypass travel rules.*
