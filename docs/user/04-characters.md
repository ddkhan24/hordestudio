# Characters and Character Studio

[← Manual contents](README.md)

## Create or import a character


Open Chat Library. Use New Character for an original card, or Import for a supported Horde/Nexus file or SillyTavern PNG card. Inspect imported instructions, greetings and provider settings before playing.
In Character Studio, start with Basics: name, description/personality, scenario and opening greeting. Write the greeting as the scene you want the player to encounter. Add example dialogue only when it demonstrates a useful voice or interaction pattern.
Open AI Config and confirm the effective text model. Use the shared default initially. Save the character, then begin a short chat. Refine one field at a time after observing the response.
The AI Builder is a drafting tool for character authoring. Give it a focused description, choose a generator model and review the resulting fields before saving. This is separate from the retired whole-human generator in Virtual Humans.
A card is a starting template. Its played conversations and persistent memory are separate session data. Sharing a card does not necessarily include all the histories you have played.

**Example**

Scenario: The player arrives at a coastal museum after closing. The curator needs help identifying a mislabeled painting.
Greeting: "You must be the researcher. I hope you brought a notebook - our catalogue has become a puzzle."

![Character Studio Basics is the starting point for a new card.](screens/character-basics.webp)

*Character Studio Basics is the starting point for a new card.*

## Lorebooks, author notes and regex


Character Studio > Lore Book holds background entries that can be injected on keywords or kept constant. Use short titles, relevant trigger words and concise facts. World Truth describes an established fact; Character Knowledge describes what the character believes. Keep mistaken beliefs distinct from actual truth.
Probability controls whether a triggered entry fires. For essential information, use a reliable trigger or a constant entry. Too many constant entries consume context even when unrelated to the current scene.
Author's Note adds a compact writing direction at a chosen injection depth and frequency. Use it for tone, pacing or an immediate instruction. Avoid repeating the entire character profile. Disable it when the direction is no longer needed.
Regex scripts and output cleanup can transform displayed/generated text. Review imported scripts and test with a short message. An over-broad rule can strip legitimate dialogue or required formatting. If output disappears or looks corrupted, disable the newest script and compare.
Settings → Behavior includes immersion and output-cleanup controls. Preset styling, author notes and regex can interact, so test them together before a long campaign.

**Example**

Lore entry: East Gallery
Keywords: east gallery, missing painting
World Truth: The empty frame belongs to a landscape on loan from the Reed family.
Author note: Keep clues concrete; ask before advancing to the next location.

![Lore Book and authored notes belong to the character editor.](screens/character-lore.webp)

*Lore Book and authored notes belong to the character editor.*

![HUD and Meters in Character Studio](screens/character-hud.webp)

*Optional HUD meters belong to a character timeline.*
