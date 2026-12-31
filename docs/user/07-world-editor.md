# World Editor

[← Manual contents](README.md)

## Build a place

Open **World Studio → Room builder → + Build a place**. Choose a preset and name the place. Check the proposed connection at the top before you press **Build**. A new plan can replace the starting Void. In an existing plan the selected address determines where the new place connects. **Undo** removes the generated places and their new vendors together.

1. For a two-storey home, choose **House**. Rename rooms, set each count and use **+ Room** or **+ Floor** to change the plan. The builder sizes the hall and connects floors by stairs. For a ship, try **Spaceship**. It starts with a main deck and two crew quarters.
2. To add one room yourself, select its neighbour, set the connection type and minutes, give the new place a name and select a room button. For a locked door, supply a key item and make the key obtainable. **Connect existing places** adds a second route. The room’s parent determines its address. Movement follows the exits, so an upstairs bedroom still needs a way downstairs.
3. To build a neighbourhood, use **Village**, **City block** or **Commercial district**. Pick a street to change its curve. Select a building to inspect its rooms. Add vendors and stock when you want working counters. Set a currency and enable commerce in the World rules. If a counter needs a vendor, the assigned NPC must be there to trade.
4. For open country, choose a **Field** and leave its landmark list empty for one open space. Add stops along a **Trail** or **Road** in travel order. Set **Minutes per leg** and the travel mode. A lake has a shoreline loop. Connect two banks by boat or ferry for a crossing.

For a bus or taxi, set a **Route name** so neighbouring legs belong to the same service. Leave the ride free or select **Fare currency** and a positive amount per leg. The list uses existing player stats. In **Locations** you can edit a fare as an amount and stat, such as **3 gold**. On a return route, check that the price matches what you intended.

**Rural school** links a boarding school to a village through the countryside. The bus takes ten minutes per leg by default. Pick walking instead for a footpath. **Summer camp** combines a lakeside loop, cabins, a mess hall and a woodland trail. Try searching at the cave mouth in a playtest.

**Rooms** arranges the local area for you. Use search, the floor controls and the exit list to explore larger plans. A symbol describes how a space is used. Add a real bed, key or other movable object in **Items & objects** when it needs its own state. **Layout** and **Graph** remain available for manual work. Run **Playtest draft** to check both directions, locks and the starting position before saving.

### Build a place you can swim in

Choose **Room builder → + Build a place**. **Pool** starts on a dry deck and adds lanes. **Lake** adds a walkable shoreline and shallows. **Sea** gives you a beach with a coastal path. **Summer camp** includes a swimming cove off the second stop, Swimming beach. A **Forest** has a trail fork, old growth and a creek bank. Rename the stops to suit your setting.

For an existing spot, select the dry place on the map. Enter a name for the water and set the travel minutes. Pick **Pool**, **Lake** or **Sea** beside **+ Swimming area**. Read the two names and minutes underneath, then select **+ Swimming area**. It creates a destination and a return route in a single undo step. Try adding a pool to a hotel, a cove to a wooded trail or a bathing spot to a riverbank.

A place can have several entries to different swimming areas. Each area leads back to its own bank. For a crossing, connect the two landings separately, for example with a boat. Keep the return route open. If a storm should prevent entry, block the water destination so a swimmer can still reach the bank.

Open **Swimming and water** to enable depth, sea tides, endurance, wet outfits or leisure swims separately. Set **Water depth** on a swimming location to override automatic depth. Automatic pools are deep. Automatic seas become deep at high tide when tides are enabled.

For autonomous swims, turn on Living World and leisure swims. In **People → Simulation**, enable **Swims for leisure** for an unscheduled person at the bank. Leave Independent routines off for that person. Between 8 am and 6 pm they can take a short swim if free, with a usable return route. They avoid strong currents and outdoor storms. After a departure they wait at least three hours before starting another swim.

Under **Locations**, choose **Map terrain** on the parent area for a particular landscape. Use **Browse illustrations** to pick a scene image. Uploaded images take priority. Terrain and pictures change the view. Add an actual location with exits for any forest, building or stretch of water you want the player to enter.

## Locations, regions and connected exits


World Studio > Locations shows compact location cards and regions. Use + Location for an actual playable place, and + Region to organize larger maps. Open a location card to edit its full simulation and visual record.
Name locations clearly and choose an appropriate type: room/interior, building, street/path, yard/outdoor, area or transit hub. Use a parent/region relationship to express containment, and explicit exits to express movement. Being in the same region does not create a route by itself.
For each exit, choose an existing destination, travel time and any condition or one-way rule. If players should return, author the reverse connection or use the relevant bidirectional control. Check that names and target references remain consistent after renaming.
Cross-region travel links actual departure and arrival locations. You can author transport such as walking, train or starship, along with route name, minutes, cost and one-way behavior. A decorative map line or prose mention is not enough.
Use World Architect to inspect the graph visually. Run World Audit after deleting or moving locations. Test every essential exit in a fresh timeline, including locked/unlocked routes and return journeys.

**Example**

Museum lobby <-> East gallery: walk, 1 minute.
Museum lobby <-> Harbour cafe: walk, 8 minutes.
East gallery is inside the museum; the cafe is a separate building.

![Author places and exits in World Editor.](screens/world-editor-locations.webp)

*Author places and exits in World Editor.*

## People, knowledge and NPC schedules

Give strangers a **Label before introduction** that someone in the room could pick out, such as “the clerk with a red pencil”. Put observable details in **What the player can see or hear**. Keep private motives and past events in the character's own notes. Select **The player already knows this name** for an established friend. In Playtest, compare the People tab before and after an introduction.

A schedule tells someone where to be. A plan gives them specific work. To see the difference, open a copy of Linnet Reach and follow the Flood Ledger through Transfer Court. Wait five minutes and check the table again. Try taking the ledger first on a new timeline. The courier needs the same physical ledger you took to complete the handoff.


World Studio > People defines persistent NPCs. Add a stable identity, personality, appearance, current/default place and relevant knowledge. A public description introduces the person; private facts and beliefs belong in the appropriate knowledge/authoring fields.
Use authored relationships and affiliations when they matter. Avoid making every NPC know all hidden World facts. Distinguish what Jo saw from what Jo suspects. NPC identity remains active even when optional RPG modules are off.
NPC Schedules assigns recurring activity/location rules. Confirm that referenced places exist and the schedule makes sense with travel. Enable NPC Schedules in the applicable World controls when you want schedule-driven movement.
In play, inspect the present cast and state after time advances. A person may leave because their schedule changed, not because the narrator forgot them. Test a short time interval and a crossing of a scheduled boundary.
For large worlds, develop one coherent region at a time. A hundred shallow NPC names are harder to debug than a small cast with valid locations, knowledge and relationships.

**Example**

Jo Patel - museum coordinator. Public: efficient, raincoat still damp. Knowledge: the gallery was intact at 08:30; the delivery driver arrived at 08:45. Private uncertainty: Jo has not checked the loading entrance.

![People and entities in World Editor.](screens/world-editor-entities.webp)

*People and entities in World Editor.*

## Items, equipment and commerce


World Studio > Items creates authored item cards. Use them when possession, equipment, bonuses, requirements or trade needs a structured rule. Give each item a stable ID, readable name and clear description.
HUD, Stats & Quests controls Inventory, Equipment & item bonuses, Money & commerce and equipment slots. A tool can add a check, stat or skill bonus while equipped; an item in the inventory is not necessarily equipped.
Choose a currency stat/name for commerce. Keep health, money and XP out of ability checks unless you deliberately intend them as check stats. Starting Lives can provide possessions; new item definitions do not automatically grant them to every existing player.
During play, verify acquisitions, consumption, equipment and purchases in the HUD or inventory. Do not rely only on narration that says "you now have the key." Check the canonical result and any relevant receipt.
Legacy text inventories still work, but item cards are the right place for real bonuses and requirements. Start with one key and one useful tool, test pickup/use, then add shops, prices and complex equipment.

**Example**

Conservation kit: practical tools for examining a frame. Add a small examination bonus only if the appropriate equipment/check modules are enabled.
Gallery key: opens the staff entrance; define the actual access condition separately.

![Items and commerce editing controls.](screens/world-editor-items.webp)

*Items and commerce editing controls.*

## Factions, lore and private information


World Studio > Factions describes organizations and power groups. Define their purpose, relationships and relevant places. Use factions when affiliations or society consequences matter, not simply as another text block to repeat the narrator.
Global Lore holds setting knowledge. Separate established truth from a person's belief and from information the player has discovered. A hidden faction goal should remain hidden until the story provides evidence.
Author's Note is a compact direction for narration, with depth/frequency controls where provided. Use it for current tone or pacing. Avoid instructions that contradict the actual clock, location, inventory or quest state.
Living society and political systems can connect factions to territory, legitimacy, conflict and obligations. Start with authored foundations before enabling procedural growth. A generated development should fit the existing map and powers.
Test with a player who does not know the secrets. Ask an ordinary question and confirm the narrator does not disclose every private record. In multiplayer, only the sanitized visible transcript and permitted room metadata are shared with guests.

![Factions editing controls.](screens/world-editor-factions.webp)

*Factions editing controls.*

## Starting Lives and sandbox society


World Studio > Sandbox defines Starting Lives and optional society simulation. A Starting Life can change the opening place, role, title, possessions, stats, faction, reputation, duties and opening scene.
Create one starting role first, save the World, then start a New timeline to test it. An existing timeline keeps the life it began with. An obligation is story context; add a tracked starting quest separately if it needs progress and rewards.
Society switches cover settlement food/wealth/safety/unrest, politics and succession, conflict/war, law/reputation, seasons/harvest and procedural growth. Choose an appropriate scale and calendar, then write principles that explain what can change.
Enable only the systems relevant to your setting. A small museum mystery may need no kingdom politics. A medieval sandbox needs settlements, powers, geography and plausible seasonal pressure before procedural developments become useful.
Inspect changed state after time advances. Keep a clean template export and a tested campaign backup before making large society-rule changes. Optional modules can be changed without deleting their saved data, but their absence changes what is enforced during play.

**Example**

Starting Life: Visiting researcher. Start at Museum lobby, modest funds, a notebook and examination skill. Obligation: help catalogue the loan collection. Add a separate tracked quest if that obligation needs rewards.

![Starting life and sandbox society controls.](screens/world-editor-sandbox.webp)

*Starting life and sandbox society controls.*

## Choose mechanical depth and HUD modules


Open HUD, Stats & Quests. Choose a rule pack or customize the modules individually. Off / Pure Narrative is a good first test; Light adds selected everyday mechanics; Full RPG enables a broader rules set. Mystery and Adventure offer other starting configurations.
Player stats, health/defeat, conditions, checks, inventory, equipment, commerce, quests, relationship scores, NPC schedules and off-screen simulation are optional modules. Core movement, memory, world canon and NPC identity stay active.
HUD visibility is separate from rule enforcement. Hiding a module does not mean its rules are disabled. Likewise, an attractive displayed value is not automatically an ability-check modifier.
Define custom stats with stable internal IDs, display names, initial values, min/max and color. A maximum of 0 means uncapped. Mark only appropriate abilities Usable in checks, and choose a supported roll formula/direction.
Choose the vital/health stat and fail-forward or lethal defeat behavior deliberately. Lethal mode can produce a timeline game over. You can pause/restore optional mechanics from World Play > More > Mechanics without deleting saved character data.

## Dice checks, skills, perks and flaws


HUD, Stats & Quests > Check engine controls resolution mode, base die, stat modifier, difficulty, roll visibility and critical minimum/maximum behavior.
Automatic resolution lets the engine roll. Player-roll mode lets the DM request a canonical check and stop before the result; the Roll button resolves that exact check, persists it across rerolls, then asks the DM to narrate the authoritative outcome. Rerolling prose is not a new chance to roll the same check.
Per-stat mechanics lets each usable stat define its formula. Older direct/ability modes remain for compatibility; do not assume a money value of 100 means a +100 roll bonus. Resource stats usually should not be usable in checks.
World-specific Skills, Perks and Flaws belong to this World, not the reusable persona. Enter one record per line in the displayed format and set the starting point budget. Progression is optional.
Test one easy and one hard check before a long campaign. Inspect the die, modifier, difficulty and outcome. Explain requirements through canonical rules and item/skill configuration rather than hoping the narrator enforces a paragraph consistently.

**Example**

Capability format:
Examination | Inspect objects and notice restoration details | 1 | 2
Local contact | Knows museum staff | 2 | 1
Outsider | Unfamiliar with town customs | 1 | -1

## Quests, consequences and the clock


Starting Quests are objectives granted to each new timeline. Add a clear goal and define the supported progress/reward conditions. Existing timelines are not changed by editing the template's starting list. Rewards occur on completion, not when the quest is created.
Set the starting hour, minute and minutes per turn in **HUD, Stats & Quests → Clock**. Set **Day 1 date** for a real calendar. The date determines the weekday, including leap years. Leave it blank to choose a weekday without a date. **Show Day Count** adds the campaign day. The sandbox’s seasonal cycle uses its own season length.

Travel can take several minutes. If you leave at 11:58 PM on February 28, 2024 and walk for eight minutes, the clock should read 12:06 AM on February 29. Ask someone a question and check their schedule after a trip. A locked door can keep them from reaching their next stop.

Select the weather in **Now** to choose a manual override. **Auto** picks weather in three-hour blocks. Consecutive blocks can have the same weather. A weather description alone does not close an exit. An event or rule has to change the route. Adjusting the clock backwards preserves events already played. Use timeline rollback to undo a scene.
Persistent consequences record injuries, social fallout, legal trouble, losses and discoveries when enabled. Configure maximum active records and escalation/decay defaults deliberately. A severe unresolved outcome can worsen; minor outcomes can fade according to the configured rules.
Avoid a tracked quest with no achievable objective or an impossible dependency. For a first World, use one clue-discovery goal and test its completion in a fresh timeline.
NPC schedules and off-screen developments share the evolving world. After a long wait or journey, inspect people, place, quests and consequences together. If something is wrong, correct the specific current state and preserve a backup; do not try to fix every system through narration alone.

**Example**

Starting quest: Inspect the empty frame. Make the required discovery achievable in East gallery.
Consequence example: Trespassing reported - a recorded legal/social outcome, with a clear resolution rather than indefinite vague suspicion.

## AI Config, scene compiler and repair policy


World Studio > AI Config selects the DM model and scene-compiler options. Leave the model blank to follow Settings; choosing a model intentionally pins this World.
The one-call scene compiler sends a compact authoritative scene packet instead of the whole world. Its location budget prioritizes the current, adjacent and explicitly referenced places. Local mechanics still resolve locally.
Memory retrieval can use the canonical ledger without embedding calls, or semantic archives with extra background calls. Choose the canonical route for a simple first setup. Semantic memory needs a working compatible embedding configuration.
Missing receipt policy controls uncertain canon changes. Adaptive repairs likely changes; Always repair can add requests; Never repair freezes uncertain state. A narrative success may therefore be unconfirmed state under the selected policy. Inspect records after important actions.
The optional Background World Agent runs after responses when future momentum is low. It proposes grounded off-screen developments and cannot move, harm or reward your player. The local kernel can advance known schedules/consequences without an API request.
Use a model that follows the structured tool contract. If text looks good but state changes fail, inspect the receipt/repair policy and model behavior before enabling more agents.

![World AI Config controls.](screens/world-editor-ai.webp)

*World AI Config controls.*

## Visual presentation and consistent art


World Studio > Visuals enables optional presentation. Existing/imported worlds remain Classic until enabled. Recommended Experience can choose Classic Reader or Cinematic; Allow players to switch view preserves a player choice.
Set art style and an Art Bible / Prompt Appendix for consistency. Define era, palette, materials, costume and camera language. Upload or generate location art, portraits and a map skin through the relevant media controls.
A map skin is decorative beneath the live map. It cannot add an exit or change a route. Background darkness and narrative panel opacity control readability; inspect a scene with both bright and dark art.
Choose the image provider/model separately from the DM text model. Refresh the compatible catalog or enter an exact supported ID. Do not treat an image-model recommendation in the interface as a guarantee of price or availability.
Uploaded/generated images are normalized, deduplicated and embedded in World exports/full backups. Inspect export warnings and restored assets. Switch back to Classic when performance, contrast or accessibility suffers; the simulation state does not depend on the cinematic skin.

**Example**

Art bible: Coastal museum in overcast daylight, muted navy and warm wood, documentary realism, practical clothing. Keep gallery architecture consistent. No decorative text labels in generated room art.
