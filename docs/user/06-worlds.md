# Worlds and starter worlds

[← Manual contents](README.md)

Worlds are playable settings with saved campaign state. They are separate from a Virtual Human’s personal life and from Video Adventures. A World template defines the starting setting; each campaign timeline records what happened during play.

## Understand a World template and campaign


A World template defines the setting: locations, people, items, factions, lore, starting lives, rules and presentation. A played timeline contains the player's location, clock, inventory, stats, quests, NPC state, history and consequences.
Edit the template in World Studio. Play in World Play. New starting quests and Starting Lives apply to new timelines; changing them does not silently rewrite an existing campaign. Use Timeline > Correct world state when you deliberately need to repair current canonical state.
The narrator describes the scene, while Horde's local rules and state systems govern movement, checks, inventory and other enabled mechanics. A confident sentence in the prose is not proof that a canonical item or quest changed. Inspect the HUD and records after important actions.
Start with a small map and one playable situation. Add rules and society systems only when the setting needs them. Off / Pure Narrative disables optional mechanics while retaining core movement, world canon, memory and NPC identity.
The included worlds provide different examples: Vaelora for a medieval sandbox; Bellwether for a large town; The Shattered Crown for a campaign; Policy Panic for workplace comedy.

![Choose a World template or start a new one.](screens/world-selection.webp)

*Choose a World template or start a new one.*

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
Save the World before entering. Re-enter a new timeline when testing a changed opening or Starting Life. An existing campaign has its own played history and should not be used as a clean-template test.

**Example**

Narrator: Grounded coastal mystery; concise scenes and concrete clues. Respect canonical location and inventory. Keep Jo's private knowledge hidden until discovered.
Intro: Rain taps the lobby windows. Jo points toward the east gallery. "The frame is here. The painting isn't."

## The three bundled starter worlds

These are already present in **Worlds**. Open a card to read its premise before selecting **Enter World** or editing a copy.

| World | What you will find | Good first action |
| --- | --- | --- |
| **The Shattered Crown of Aldenmere** | A three-act heroic fantasy mystery about a murdered reeve, a silent mine and an old oath. The opening is in Emberwick. | Ask about the thirteenth bell, then inspect the village and mapped exits. |
| **Bellwether, 2005 — A Suburban Life** | A detailed American town in 2005 with neighborhoods, institutions and everyday social threads. | Choose a starting role and explore one neighborhood before opening a larger storyline. |
| **Vaelora: The Living Realm** | A broad medieval realm with settlements, factions, trade and living-world simulation. | Start in Dunmere, look at the local map and follow one nearby route. |

Starter content is authored setting data. A text model is still required for generated narration, and the quality of its decisions depends on the selected model. Duplicate or export a template before making major edits to a bundled setting.
