# Worlds and starter worlds

[← Manual contents](README.md)

Worlds are playable settings with saved campaign state. They are separate from a Virtual Human’s personal life and from Video Adventures. A World template defines the starting setting; each campaign timeline records what happened during play.

## Understand a World template and campaign


A World template defines the setting: locations, people, items, factions, lore, starting lives, rules and presentation. A played timeline contains the player's location, clock, inventory, stats, quests, NPC state, history and consequences.
Edit the template in World Studio. Play in World Play. New starting quests and Starting Lives apply to new timelines; changing them does not silently rewrite an existing campaign. Use Timeline > Correct world state when you deliberately need to repair current canonical state.
The narrator describes the scene, while Horde's local rules and state systems govern movement, checks, inventory and other enabled mechanics. A confident sentence in the prose is not proof that a canonical item or quest changed. Inspect the HUD and records after important actions.
Start with a small map and one playable situation. Add rules and society systems only when the setting needs them. Off / Pure Narrative disables optional mechanics while retaining core movement, world canon, memory and NPC identity.
Try Cedar Station to learn the controls or [Linnet Reach](world-linnet-reach.md) to investigate a district where evidence changes hands.

![Choose a World template or start a new one.](screens/world-selection.webp)

*Choose a World template or start a new one.*

## Guided setup in World Studio

1. Choose Worlds → Create New World. Start from The Last Signal for a railway mystery, Side B for a record shop reunion or The Borrowed Gate for a fantasy crossing. Write my own begins with one place. Templates apply only to fresh drafts.
2. To play a starter immediately, select **Try this story**. Exit the temporary session to return to your draft. In Story, edit the title and premise. Choose a rules profile. Pure Narrative is a light starting point. Full RPG enables more systems. Changing a profile replaces individual module choices. Open **Advanced world options** for the full editor.
3. In Places, name the starting location and its destination. In a blank World choose Add a connected place to create a two-way route. Give the rooms different names. Open Locations to adjust travel time, doors and access.
4. In Cast, describe a person, how they speak and what they want. The starter character begins in the first room. Use People for schedules, private knowledge and more characters.
5. In Play, write the opening and narrator voice. Use Playtest to explore a temporary copy. In The Last Signal, try “go to Signal Box” and “go to North Platform”. The exact movement commands work locally with the default room controls. Freeform AI turns can use your provider.
6. Exit the preview to return to the draft. Save World keeps the template. Save & Enter begins play. Later edits use the full Studio. Use the shortcuts in Systems, Stats & Quests to reach the clock, rules or dice.

![Guided setup with three editable starters.](screens/world-guided-setup.png)

## First playable scene: build a small World


1. Open Worlds > Create New World. In Basics, name it Harbour Museum Mystery and write a concise description, narrator/global rules and an optional exact intro.
2. Open Locations. Replace the blank starter location with Museum lobby; add East gallery and Harbour cafe. Select the intended starting location in its location settings. Connect lobby and gallery with valid exits.
3. Open People. Add Jo, the museum coordinator, at the lobby. Define identity and a short knowledge entry. Keep a hidden motive separate from public description.
4. Open AI Config. Leave the model blank to use Settings, or intentionally pin a model. Confirm that a short text request can work.
5. In HUD, Stats & Quests, choose Off / Pure Narrative for the first test. Set a sensible start clock and minutes per turn. Optional stats/quests can be added later.
6. Save World, run World Audit and resolve broken references. Choose Save & Enter World. Complete Session Setup for your player.
7. Inspect the start location, send one action, and use a visible exit to move. Check the HUD after each step. Export the template and a playable campaign once the test succeeds.

![World Editor Basics for a new demonstration World.](screens/world-editor-basics.webp)

*World Editor Basics for a new demonstration World.*

## Basics: narrator, rules and opening


World Studio > Basics defines the World's name, description, banner, Dungeon Master Persona / Global Rules and optional Intro Message.
The short description helps you find the world in the library. The narrator field describes voice, genre, point of view and constraints. Use concise operational directions such as "Do not reveal hidden motives before evidence is discovered" rather than a long list of contradictory stylistic demands.
Intro Message is the exact narration shown when a new session begins. Leave it empty if you want the AI to improvise an opening. An intro should place the player coherently at the actual starting location and introduce an actionable situation.
A banner is optional. Supported uploaded images are normalized for the card/play background. Visual art does not create locations or rules; author those in their own pages.
Choose **Playtest draft** to try an unsaved opening, route or Starting Life on a temporary timeline. **Exit** returns to the editor with your draft intact and discards test progress. Save the World and use **Enter World** for a campaign you want to resume.

**Example**

Narrator: Grounded coastal mystery; concise scenes and concrete clues. Respect canonical location and inventory. Keep Jo's private knowledge hidden until discovered.
Intro: Rain taps the lobby windows. Jo points toward the east gallery. "The frame is here. The painting isn't."

## Bundled Worlds

See [NPC relationships, favors and competing goals](world-social-life.md) to try a dispute in each starter World.

These are already present in **Worlds**. Open a card to read its premise before selecting **Enter World** or editing a copy.

| World | What you will find | Good first action |
| --- | --- | --- |
| **The Shattered Crown of Aldenmere** | A three-act heroic fantasy mystery about a murdered reeve, a silent mine and an old oath. The opening is in Emberwick. | Ask about the thirteenth bell, then inspect the village and mapped exits. |
| **Bellwether, 2005 — A Suburban Life** | A detailed American town in 2005 with neighborhoods, institutions and everyday social threads. | Choose a starting role and explore one neighborhood before opening a larger storyline. |
| **Vaelora: The Living Realm** | A broad medieval realm with settlements, factions, trade and living-world simulation. | Start in Dunmere, look at the local map and follow one nearby route. |
| **Cedar Station** | A radio station with a locked studio and a storm closing the service yard. | Find the key in the Lobby, then take the stairs. |
| **[Linnet Reach](world-linnet-reach.md)** | A tidal district where people carry physical evidence between rooms and a press records your choice of inquiry. | Read the Dispatch Press and ask the clerk about the notice. |
| **Policy Panic** | A workplace comedy with office politics and competing requests. | Meet the people at your starting location and explore one connected room. |

Starter Worlds include authored settings and actions. A text model generates freeform narration. The room buttons and supported typed commands use the engine directly. Duplicate or export a template before making major edits to a bundled setting.
