# World gameplay and simulation

[← Manual contents](README.md)

## Take a turn

Select **Enter World**, choose a role in Session Setup and select **Begin Adventure**. The opening shows where you are. Use **Look around** to check the scene without advancing time. Tap **Room actions** beside the composer to reach the objects, people and choices available here. On a phone, use **World info** to switch back to the transcript.

In all six starter Worlds you can type a single command or use its button. The engine checks the route, inventory, time and who is present. A blocked exit shows the obstacle. A closed container must be opened before you can take anything inside. If several things share a name, use the specific control in **Room actions**.

| What you want to do | Example to type | What to check |
| --- | --- | --- |
| Walk through a connected exit | `go to Lobby` | The location and clock change together. |
| Check an object | `inspect Blue Mug` | Looking and inspecting take no time. |
| Get a key | `open Cabinet`, then `take Studio Key` in a separate turn | The key appears in inventory. |
| Leave something behind | `put Blue Mug on Worktable` | Look again after leaving and returning. |
| Let someone finish a task | `wait 5 minutes` | The clock, room contents and people can change. |
| Learn a name in Linnet Reach | `ask a clerk with a red pencil about your name` | The People tab uses the name you heard. |

The examples use exact English commands. Conversations beyond the listed topics, complex actions and ordinary roleplay go to the selected narrator. You can keep exploring with supported commands if the provider is down. **Continue** asks for narration. **Reroll** retries a generated response. If a local action is blocked, read the reason and address the obstacle first.

For your own World, open **Studio → Systems, Stats & Quests → Resolve exact commands locally**. Set **Minutes per item or dialogue action** from 0 to 60. Cedar Station uses zero for practice. The other starters use one minute. Travel uses the duration of the exit. Waiting uses the requested number of minutes from 1 to 1,440.

For automatic movement, clothing and object handling, see [TinyBrain 3 and World actions](tinybrain-3.md). Assist can take up to three steps in order, such as “I pick up the blue mug and put it on the worktable.” A blocked step leaves the whole sequence unsaved.

### Swim and return to shore

In a new Bellwether World, try **Bellwether Municipal Pool** or **Lake Bellwether Public Beach**. In a new **Summer camp** plan, visit **Swimming beach**. In an older World you can add a swimming area in the Room builder.

At the edge, choose **Swim here** or type “I go for a swim.” On the full map, choose the swimmer symbol to preview the trip, then confirm **Swim**. With one known swimming area you can select the water itself. When there are several choices, use the named exit.

Once in the water, **Swim 5 min** keeps you there. For a different duration, type “I swim for 7 minutes.” **Get out** or “I swim back to shore” uses the return route. One minute in each direction and seven minutes swimming takes nine minutes on the World clock. Your belongings stay with you unless you set them down. Followers on the bank stay there. A boat ride has its own stops and fares.

With optional rules on, watch the water status above the action buttons. A swim uses one endurance point per minute plus one each for deep water and strong currents. The sea cycles through low, rising, high and falling tides in three-hour phases. Currents are strong on rising and falling tides. You can always take an open exit. Rest on land to regain two points a minute up to 30. Your current outfit dries after 30 minutes ashore.

### Try the room controls in Cedar Station

1. From Rain Platform, enter the Lobby. Type `take Studio Key` to see why it is out of reach. The closed Cabinet keeps it out of reach.
2. Open **Room actions** and choose **Open Cabinet**. Take the key and Blue Mug. Select the mug and **On Worktable** under **Place a carried item** and choose **Place item**.
3. Walk up the stairs to the Landing. Lock the Studio door. The sound engineer needs access to pass that door. Compare what happens when you leave it open on another timeline.
4. Return to the Lobby and look for the mug on the Worktable. Someone else can move an object if they reach it.
5. Wait until after 5:20 p.m. and return to Rain Platform. The storm closes the route to the Service Yard. Check the exit and the map.

| Moving through the Lobby on a phone | Opening Room actions on the same turn |
| --- | --- |
| ![Cedar Station draft showing exits above the transcript and actions above the composer](screens/world-cedar-mobile.png) | ![Room actions panel with a button to take the Blue Mug](screens/world-cedar-actions.png) |

For a longer investigation, try the [Linnet Reach walkthrough](world-linnet-reach.md). It includes both endings and explains how to follow evidence as people move it.

### Practice bouts

Begin a fresh Linnet Reach timeline. Stay in Ferry Square and wait five minutes. In **Room actions**, choose **Spar with** the ferryman. Authors can enable **Offers practice bouts** on an NPC in a World with local commands enabled.

- Each participant rolls a d20 for initiative. The higher roll acts first, with ties going to the player. You have two action points per turn.
- Use **Close distance** to get near enough for **Practice strike**. A roll of 11 or more scores. **Guard** raises the target to 15. **Step back** makes the other person close the gap.
- **End turn** gives up unused points. A resolved round costs one World minute. You can save mid-round and resume with your position, score and remaining points intact.
- First to three points wins. After eight rounds, score decides and initiative breaks a tie. **Withdraw** ends the bout early. Practice leaves campaign health alone.

![The authored Aldenmere opening, World controls and current state panel.](screens/world-gameplay-current.webp)

*The authored Aldenmere opening, World controls and current state panel.*

## Ride a vehicle

Start at a stop with a timed bus, taxi, train, car, ferry or boat exit. Choose the exit, or type “I take the bus to Lower field.” For a car, try “I drive to Village green.” Pick the next stop on the route. If more than one bus leaves here, use the exit list to choose.

Boarding checks the route, entry permissions and fare. Companions who are here, following and allowed through can come with you. You are now inside the vehicle. Talk to a passenger or look out the window. On a bus or in a taxi, try asking the driver about the route. You can also say “I board the bus and ask the driver, ‘Where do I change?’” Boarding saves first, so a failed reply cannot charge you twice. **Map** shows progress. **+1 min** advances the World clock and **To stop** finishes the current leg. You can also type “wait 3 minutes” or “finish the ride.” Saving during a ride keeps the time left and the occupants.

At a stop you are still aboard. Use **Get out** to enter the destination or **Stay aboard** for an available onward leg. Each paid leg charges its own fare. To change lines, get out and choose the new route. If a stop closes during travel, wait for it to reopen or return to the previous stop when available. A car stays where you get out.

Try the **Rural school** preset. From School gate, take the bus to Lower field. Finish the ride and stay aboard to Country bend, then continue to Village green. With the default times the three legs take 30 minutes. Get out to meet the people in the village.

Unmarked travel in story text does not create a route. If the World lacks the connection, add it with a positive travel time in the Room builder. For older Worlds, check the exit’s travel mode and destination. You can keep walking paths alongside vehicle routes.

At a staffed shop, open **Room actions** and use **Buy**, or type “buy” followed by the item name. Check the stock and your balance. A closed or unattended counter cannot complete a sale.

## Map, ledger, memory and state inspection


Open **Now** for the current location, weather and a small live map. Select the map to preview a route. The header clock opens time controls. **Character** groups stats and outfit. Open **Inventory** for possessions and **Journal** for objectives. **Check** previews a roll and its modifiers when the rules allow it. A private GM check can hide its difficulty and odds.

The play map reveals visited places and nearby exits. The People tab and journal use the introductions and observations available on this timeline. In **Here with you**, use **Ask name** to draft an introduction. Send or edit it as you like. Strangers use a visible description or a numbered label until you learn their name. Authors can set a visible label or mark a familiar face as already known in People. **Director** and **Debug** can reveal private information and future events. Avoid those views if you want to play without spoilers.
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

The Cedar Station images show a draft playtest at 320 × 568. The Aldenmere images show the opening before a generated turn. The model name in the header identifies the selected narrator. The engine handles the room controls directly.

![New Session Setup in Aldenmere](screens/world-session-setup.webp)

*Choose a starting identity before the first scene; this screenshot precedes the play view above.*

![Map of Aldenmere during play](screens/world-map-current.webp)

*The play map marks the current location and shows authored routes. Selecting a place inspects it; it does not bypass travel rules.*
