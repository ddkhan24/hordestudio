# Playing and authoring the RPG simulation

See [NPC relationships, competing goals and memory](NPC_SOCIAL_LIFE.md) to test a disagreement, a missed appointment and the effect of a favor.

## Try the same scene two ways

Start a fresh **Linnet Reach** timeline at Ferry Square at 5 PM. Keep the default one-minute actions. Finish session setup, then send one line at a time. For dialogue, select a working text model. Movement, waiting, handling registered items and checking Object notes work locally.

```text
west
take the cup
put the cup on the table
east
wait 8 min
where is the cup?
west
I ask the tea keeper in a flour-dusted apron, “Where did you put the green cup?”
north
inspect the green cup
```

You left the cup on the Tea Table at Steam & Salt. From the square, **Room actions → Object notes** should give the last place you left it and say its current location is unknown. The lookup costs no game time. The tea keeper finishes a delivery, returns to work, notices the cup, picks it up, walks north, leaves it on the Washstand and walks back. Ask him when he’s present, then check the Washstand in Linen Court. Reload there. The cup should still be on the Washstand.

Now start another fresh timeline. Go west, take the cup, put it on the table and **stay in the tea shop**. Wait five minutes. At 5:08 PM, take the cup again. Wait three minutes. The tea keeper had no opportunity to collect it. It stays in your pack. Try asking while holding it up.

> I hold up the green cup and ask the tea keeper in a flour-dusted apron, “Does that crack mean I owe you for it?”

The model writes his answer. Showing the cup leaves it in your hand. A spoken price or a promise does not transfer money or objects. If the person is away, a question addressed by their exact public label should tell you they’re unavailable without revealing their whereabouts.

## What else changes

| Resident | What you can test |
| --- | --- |
| Tea keeper | Stay away until 5:09 PM and he can have the cup in his pack. A locked next leg stops passage. Once he can reach the Washstand, he can complete delivery. |
| Courier | After delivering the Flood Ledger he heads to Pump Walk. If the Last Currant Bun is available he can take and eat it. Removing the bun before he arrives sends him to Steam & Salt for a meal break. The live test starts you at Pump Walk for this variation. |
| Medic | Fatigue can interrupt the shift in Market Passage. She takes a timed break in Steam & Salt, recovers, and can return to work or head home depending on the clock. |

These three people have authored independent routines. Other characters may use existing goals, schedules or dialogue. The same simulation is available in other Worlds through Studio.

## Give a character a routine

1. In Studio, enable **Living World**. Enable **Inventory** for object work. **Resolve exact commands locally** gives room buttons and matching typed actions the same rules. Choose a nonzero action duration if you want handling an item to advance time.
2. Connect each destination with traversable exits, including the way back. Set travel times and test locked doors. A room with no usable route will be skipped when choosing a destination.
3. Open **People**, choose the character and select **Simulation → Independent routines**. Pick a home. Use **Add shift** for each daily block. The start is inclusive, the end exclusive. A shift can cross midnight. Enter only what the player could observe under **Visible activity**.
4. Open **NPC Basic Needs → Enable Needs Simulation** and enable the relevant need. Use **Add break** to set a pressure threshold, destination and duration. For an easy test set initial rest pressure to 75, choose a threshold of 70 and use a five-minute break. Start a new playtest so the initial values apply.
5. For a meal, enable **Use available supplies when needed** and mark a non-quest item as **Edible supply for residents**. A new edible supply gets a hunger effect if no need effects are set. Residents consider suitable supplies at 65 pressure or higher. An item in another room, a player’s pack or a closed container is unavailable to them.
6. For deliveries, mark two objects with **Acts as a surface for placed items**. Use **Add item return** to select the single object to move, its pickup surface and its return surface. Put the item on the pickup surface where the character will see it. A stack must be separated into single objects for this rule.
7. Save and playtest. Compare leaving the object, keeping it, and blocking one exit. Reload during a long walk. The traveller should be absent from both rooms until arrival and retain what they carry.

## What drives a turn

The simulation uses elapsed World time. Each active resident chooses at most one step per tick, with no model call for that decision. A scripted job takes priority. In free time residents weigh needs, available supplies, things they can see or carry, shifts and home. If a route is blocked, they can choose another reachable activity. Pausing autonomy, escorting the player or being asleep can prevent a decision. Routines take over ordinary schedules while enabled.

The game checks room, holder, quantity, supports, containers and barriers before committing an action. It keeps committed changes in the timeline. An object mentioned only in decorative prose has no independent state until registered by the World. Authored room stock is initialized for fresh timelines. Existing saves keep their previous inventory and history.

A character's answer can draw on their own handling and recent witnessed events. A report about where someone left an item can go stale. The location remains real even if an old memory ages out. Optional narration can embellish a description. Inspect the scene and Object notes to confirm what happened.

Long jumps use one-minute steps for the first two hours, then up to ten minutes per step. A long skip can miss brief opportunities. The exact quoted-question shortcut and the English dialogue checks cover specific phrasing. Broader roleplay still uses model interpretation.

## What the live tests showed

Each scenario below ran with both OpenRouter models in isolated Chromium profiles. The table uses the latest complete replay of each scenario during iteration. Some turns use one model call for the interpretation and another for speech. Exact actions run locally, with optional descriptions enabled in the observation and food runs.

| Scenario | Steps per model including reloads | Provider calls per model | Observed result |
| --- | ---: | ---: | --- |
| Return | 11 | 2 | The tea keeper carried the cup across rooms and identified the Washstand when asked. |
| Intercept | 7 | 1 | The player took the cup first and kept it in their pack. Showing it created no sale. |
| Presence | 9 | 4 | The keeper answered while holding the cup. The medic did not answer for him while he was away. |
| Watch | 7 | 6 | The player watched the pickup and delivery. The Washstand still held the cup after reload. |
| Supper | 4 | 3 | Taking the last serving changed the courier’s destination. |
| Arrival | 10 | 2 | The same delivery and subsequent conversation worked from Ferry Square. |
| Public hearing | 15 | 2 | A public notice survived reload. The original stayed in inventory. |
| Protected review | 17 | 1 | The first door attempt failed without a key. The protected review survived reload. |

Across the two models, 138 inputs and 22 reloads completed. The deliberate blocked actions preserved state. The runs showed no observed duplicate holder or held-and-placed conflict. One Aion completion ran out of tokens during optional pickup prose. The local item transfer succeeded.

The median elapsed time for the 17 inputs that used a provider per model was 2.7 seconds with DeepSeek V4 Flash and 15.9 seconds with Aion 2.0. These are observations from a small mixed workload with concurrent browser sessions. They include interpretation and UI updates. They are not a provider benchmark.

Earlier runs exposed several failures. Aion classified a held object as an observation, causing scene correction to reject a turn. It also timed out trying to interpret a simple reading. DeepSeek invented a history for a damaged cup. Both models initially allowed a bystander to answer a directed question. The focused tests now check those cases. A model may still add unsupported texture, particularly in optional room prose. A brief answer can lose some of the character’s voice when an unsupported explanation is removed.

## Repeat the checks

The two offline tests compare a 15-minute wait with fifteen individual waits and reload after a full simulated day. They exercise item conservation, two residents competing for one object, blocked access, travel, food, needs, save and reload, and the editor.

```sh
node scratch/world_rpg_simulation_audit.js
node scratch/world_rpg_browser_audit.js
```

The optional [six live scenarios](../../worlds/tests/rpg-live.json) run in fresh browser profiles with DeepSeek V4 Flash and Aion 2.0 through OpenRouter. They cost provider credits. Install the same browser dependencies as the Worlds checks. With a key already in the environment, run from the source directory.

```sh
report_dir="$(mktemp -d)"
printf '%s' "$OPENROUTER_API_KEY" | node scratch/linnet_reach_live.cjs --live "$report_dir" worlds/tests/rpg-live.json
```

Append `intercept` to run only the held-cup question. The runner checks the actor, placement, inventory, known names and reload state. It also checks the expected speaker and key location words on directed questions. Read the actual replies when evaluating writing quality. The report is for local inspection and stays outside the source tree.

For both investigation endings use `worlds/tests/rpg-endings-live.json` with the same runner. The protected path opens the Registry door with the key in one turn and crosses in the next. An explicit open persists across that crossing. Unlocking and passing through a previously locked door in a single compound action can relock it. At the Witness Cabinet, the engine recognizes a request to hold up a carried document and read its signature. It returns the authored text locally. The final question about the press still uses the selected model.

These scenarios check observable outcomes. A provider can truncate optional description text. The room action remains committed in that case. Freeform turns can still time out and should leave the input available for retry.
