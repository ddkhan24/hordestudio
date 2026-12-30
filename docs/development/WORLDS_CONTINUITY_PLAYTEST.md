# Testing a living scene

Start each experiment in a disposable timeline. The room list and the story should agree even after a reload, a change of speaker or a failed model call.

## Follow an object through Cedar Station

1. Enter the Lobby from the Rain Platform. Try **Take Blue Mug**, then type `put the mug on the table`. Inspect the mug. The worktable should be named as its support.
2. Ask the sound engineer in headphones “Where did I put the mug?” Then ask “How do you know?” She can have seen the placement. Her name should stay private until introduced.
3. Walk upstairs and back. Reload and inspect the mug again. It should still be on the worktable.
4. Start a fresh timeline. Reach the Lobby, take the mug and go upstairs before the engineer. Drop it on the landing. Wait for her to arrive, then ask the same questions. She can see the mug now. Seeing the earlier pickup gives her no evidence of the drop.

For the locked-door variant, take the Studio Key from the cabinet. Lock the Studio door from the Landing. Wait through the engineer’s appointment and check that she stays outside. Once the platform floods, the Service Yard exit should give a reason for the closure.

## Follow a delivery through Linnet Reach

The automated fixture starts at Steam & Salt at 17:00. Take the green cup, put it on the tea table, and reload. Go east to Ferry Square, north to Market Passage and north again to Clinic Porch. At 17:05, the tea keeper should have finished the delivery. Look around. The gauze is on the clinic bench. The cup is still back at Steam & Salt. Showing someone carrying the cup in this scene would be a writing error even if both item records were correct.

In another timeline at Ferry Square, ask the clerk “What did they get wrong on that notice?” Then ask “How do you know?” Listen for a distinction between crossing out WEATHER and knowing who signed the order. Check whether the reply invents a document, exposes a private name or gives the player a thought.

## How the scene is stored

| Question | Authoritative record |
| --- | --- |
| Where is the player? | The timeline’s `playerLocation` and the current route and door state. |
| Where is a prop? | The item’s location, inventory owner, `containerId` or `anchorId` and `spatialRelation`. An explicit empty parent clears a previous placement. |
| Where is an NPC? | The actor’s current location or `journey`. For a multi-minute planned walk, the traveller is absent from both rooms. The engine checks access again at arrival. A failed crossing returns the actor to the origin and keeps the goal incomplete. |
| Who saw an action? | Committed events, the relevant NPC’s own observations and authored perception rules. The recent event list is bounded. Seeing an item now is separate from witnessing its history. |
| What can the model change? | A freeform turn may propose actions for the engine to resolve. Optional room descriptions have no tools and cannot change the timeline. |

In Worlds with unified actions, open **Session Setup** and enable **Narrate room actions** to try a short description after looking, inspecting, moving, waiting or handling a prop. It is off by default. Each eligible action may use the selected World model and incur a provider charge. You can keep playing during generation. A new command cancels pending narration. The result of the action survives reload. The extra paragraph is temporary and is excluded from future memory.

## Run the checks

Run `node scripts/check-engine.js` and `node scripts/check-worlds-browser.js`. The browser suite uses isolated saves and controlled providers. The Cedar Station check holds a model response open across the next action and simulates an outage. The NPC goal check locks a door during a three-minute journey, restores the saved traveller and checks a later retry. See the [district walkthrough](LINNET_REACH_PLAYTEST.md) for the two endings.

For an optional paid comparison with DeepSeek V4 Flash and Aion 2.0, follow the [live runner setup](LINNET_REACH_PLAYTEST.md) and substitute [the four continuity scenarios](../../scratch/fixtures/worlds-scene-continuity.json). The runner starts each scenario at a controlled location, compares item placements across reloads and checks the expected clock, location and delivery. Its reports contain model output. Keep them outside the checkout. Review the displayed responses manually for invented details and voice, even when every mechanical assertion passes.

## Preview results

The final comparison used a 65,536-token context setting and a generation ceiling of 4,096 tokens for each model. Each model played four separate scenarios with 25 steps, including three reloads. The two district endings were checked separately in Chromium with controlled provider responses.

| Measure | DeepSeek V4 Flash | Aion 2.0 |
| --- | ---: | ---: |
| Successful OpenRouter completions | 20 of 20 | 20 of 20 |
| Median elapsed time for the 17 steps that called the model | 1.7 s | 12.6 s |
| Optional descriptions displayed | 8 of 10 | 10 of 10 |
| Frozen turns | 0 | 0 |

The runner waited for optional descriptions when measuring elapsed time. Players can continue immediately after the engine confirms a room action. Two DeepSeek looks showed the local result only. Both models correctly distinguished the witnessed placement from the later discovery and both located the delivered packet. These short runs still contained invented sensory details, including a coffee smell with no recorded contents. They do not establish long-campaign reliability. A scene can only track objects, routes and goals represented in the simulation. Freeform details in dialogue do not automatically create persistent objects.
