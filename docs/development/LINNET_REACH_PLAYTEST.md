# Linnet Reach playtest

For the independent routines and the green cup, see [Playing and authoring the RPG simulation](../worlds/RPG_SIMULATION.md). The ending routes below test the district investigation separately.

## Results from OpenRouter

DeepSeek V4 Flash and Aion 2.0 each reached the public hearing and the protected review in isolated Chromium sessions using the local World bridge. Both endings survived a reload. The test used the same provider model for interpretation and narration. Exact room commands and buttons resolve locally.

The five [repeatable scenarios](../../scratch/fixtures/linnet-reach-playthroughs.json) cover 120 steps across both models. Of these, 48 turns called OpenRouter, 16 reloaded the page, and 56 used local controls. These are selected successful runs from an iterative test. Earlier runs exposed the failures below. Treat them as regression cases, not an estimate of how often an arbitrary model turn will succeed.

| Scenario | What to verify |
| --- | --- |
| Public hearing | Reach Transfer Court before collection. Wait five minutes. Watch the two couriers handle the same ledger without learning their names. Find it inside the Records Case at Intake. Read it, print the notice, reload and check the spent slot. |
| Protected review | Try the locked Registry door before getting the key. Remain on Council Landing. Listen, reload, collect the key, then climb, unlock and enter in one input. Read the Witness Slip, print the sealed review and reload. |
| District | Come back via Council Landing. Allow two minutes for two edges. The Registry locks behind the player on the earlier leg. The cabinet is out of reach downstairs. The custodian at Intake can explain the case. |
| Clerk | Ask about the crossed-out word, ask for the clerk’s name, reload, and ask about publishing. The player’s name does not appear on the notice. Moving through the doorway while shaking off rain does not request an escort. |
| Drawer | Take the Registry Key and look inside its drawer. An empty drawer stays empty. Keep the key after reload. |

The final checks compare the location, clock, turn, quest, press, Registry door, inventory, learned names and NPC plan progress before and after reload. Review the prose alongside those checks. A working movement receipt cannot establish whether the narrator described a plausible sight or invented an object.

## How the models compared

| Measure across these five scenarios | DeepSeek V4 Flash | Aion 2.0 |
| --- | ---: | ---: |
| Freeform turns | 24 | 24 |
| Model requests | 40 | 39 |
| Median model request time per turn | 4.5 seconds | 21.9 seconds |
| Slowest model request time per turn | 19.0 seconds | 50.8 seconds |

Timing runs from the first model request to the final response for that turn. It excludes rendering and saving. These samples were collected during development with both models running concurrently and different provider load. They are not a controlled benchmark. Early runs used a 65,536-token context. Later runs used 32,768. Both used the 4,096-token World output setting. Across all diagnostic and replay runs, 246 of 250 requests reported a combined cost of about $0.43. Two HTTP errors and two requests without a captured response had no reported cost.

For this district, Flash is the quicker way to try a conversation or explore. Aion often stayed closer to the immediate action. Both models sometimes invented incidental objects or inferred a history from a small detail. The changes protect specific facts the engine can verify. Open-ended descriptive writing still needs human review.

## What failed during development

- A short structured response allowance could be consumed by reasoning. Aion also rejected a forced tool route. The client now uses model-specific settings, an alternate JSON transport for Aion scene drafts, and one compact retry for a truncated Aion interpretation. A partial response cannot change the World.
- A compound move could apply a door action to the starting room. The interpreter now identifies the door at the appropriate step. The reducer checks adjacency and the key. The label `unlocked` from an unlock operation maps to the same open state as the button.
- A courier who reached the player could pause for two player turns, even during a long wait. Minute plans now continue during a wait. The transcript reports only local visible handoffs.
- The narrator put a clerk back in an empty room, supplied unsupported gate times, described an envelope in a closed cabinet and added a paperclip to an empty drawer. Room history is restricted to the current visit. Authored evidence, container contents, a blocked door and the visible cast can be answered from recorded state.
- A gesture after a conversation could inherit the previous addressee. Direct conversation now uses attributed replies for eligible in-room characters with authored topics. Compare the People panel before and after a witnessed introduction.

## Running the checks

The offline checks require no credentials.

```sh
node scratch/linnet_reach_model_regression.js
node scratch/linnet_reach_browser_audit.js
```

The optional [live runner](../../scratch/linnet_reach_live.cjs) uses Playwright, Chrome or Chromium and the same Python bridge as the browser check. It reads an OpenRouter key on standard input and writes reports outside the checkout. Use a fresh private directory. Set OPENROUTER_API_KEY through your local credential manager before running. This sends the synthetic World scenarios to OpenRouter and incurs charges.

```sh
report_dir="$(mktemp -d)"
printf '%s' "$OPENROUTER_API_KEY" | node scratch/linnet_reach_live.cjs --live "$report_dir" scratch/fixtures/linnet-reach-playthroughs.json
```

Append a scenario name such as `protected` to run just that route with both models. The runner uses a 32,768-token context, a 4,096-token generation setting, a 250-request ceiling and a $1.50 estimated spending limit per report directory. It reserves a conservative amount before each call. Responses without cost data leave their reservation in place. Reservations are not charges. Reports contain synthetic story content and state. Do not add private player histories or credentials to the fixture.

The live runner stops on turn errors or mismatched expectations. Inspect the last turn in the report, including the call finish reasons, the location, the outcome, and the displayed text. A failure at the provider boundary can leave the input unsent. Check the prior state before replaying the scene.
