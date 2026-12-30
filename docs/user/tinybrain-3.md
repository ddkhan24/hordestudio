# TinyBrain 3 and World actions

## Try a player action

TinyBrain 3 reads short English actions on your device. It identifies what you are trying to do and which words name the target. Worlds checks those words against your current room, exits, inventory and outfit. The same engine that runs room actions checks locks, travel time and ownership. Your selected narrator can describe the result after it is saved.

1. Open Labs in the sidebar. Select TinyBrain 3 · Preview, check Enable Labs and leave Worlds selected. Choose Review each suggestion and click Save Labs setup. The first submitted line loads the bundled model.
2. Start Cedar Station on a fresh timeline. In Session Setup, enable the optional narration of room actions if you want the DM to add prose. With narration off, the engine still reports what happened.
3. In the Character section, choose Outfit. Save “white shirt, jeans and boots” as your outfit. Send “I take off my shirt.” Choose Take off white shirt beside the composer. Check that jeans and boots remain. Send “I put my shirt back on.” A garment described in text can be put back on. It has no price, stats or independent map position. A real equipped shirt stays in inventory when removed and its equipment bonus stops.
4. From Rain Platform send “I wander into the Lobby.” Choose Go to Lobby. Check the location, then send “I take the stairs up.” You should reach the Landing. A closed door may open during travel. A locked door still needs its usual key or check.
5. If a suggestion is wrong, choose Edit or Send as story. Editing the draft cancels the suggestion. Send as story uses your ordinary DM path. A changed timeline or room invalidates the old suggestion. For some short commands where a target is missing or ambiguous, you can edit the line, choose the specific exit or item, or send the line as story.

## Choose a mode

Observe only compares proposed actions in the background. It changes nothing about play. Review each suggestion asks before applying a new model interpretation. Existing exact commands and buttons continue to work immediately. Assist with clear actions can carry out short first-person travel, pickup, inspection and clothing actions directly. Other supported proposals still ask for review. Try Review first, especially on an important save.

In Labs, Recent interpretations shows the last 20 results for this window. Matched compares the chosen action and target with an existing command. Grounded means the model found a target but the original command parser supplied no direct match. Applied means the engine accepted and saved the action, or completed a read-only inspection. Blocked means the rules refused it. Unbound means a safe target was missing. Abstained means the model supplied no usable intent. A score is a model estimate, even when it rounds to 100%.

The model can misread a line. Use short actions, mention one object by name, and give one destination at a time. Spoken dialogue, multiple actions, unsupported languages, uncertain input and worker failures can still go through the regular DM path. That path can make its own interpretation. Use a room button to select a specific exit or object if the result is unclear. The optional description never moves the player or reverses a saved action.

Chat, Virtual Humans, Pip and the character and World builders have separate observation switches. Each switch sends the submitted line to a local worker. These switches do not change conversation memory, take photos or run editor actions. No messages are added to a training set. Clearing the log or reloading the page removes the recent labels. Your usual chat and narration providers still receive their ordinary requests.
