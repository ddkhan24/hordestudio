# Living Worlds playtest

**Verdict**  Both Linnet Reach endings were playable with DeepSeek V4.1 Flash and Gemma 4 31B IT. Use TinyBrain 3 Assist as an opt-in aid for short English actions. The largest remaining cost to play is an unnecessary pause on ordinary writing. Free-form narration can still invent details.

This audit started from `c9850f3`. It covered the shared Worlds runtime, the Linnet Reach campaign, and a Cedar Station test fixture. The browser tests used disposable storage. None of the campaigns ran against a player's saves. This build changes action binding and engine behavior. It uses the existing TinyBrain weights and the same automatic confidence threshold.

The portable archive is `Horde-Studio-Living-Worlds-Playtest.zip`. It uses the checksum-verified TinyBrain Auto package as a base. All 18 changed runtime files were replaced from source and compared byte for byte inside the new archive. The archive passed portable verification and extracted-app tests.

**SHA-256**  `752495ac5bb16a9520acec9ecef2ac8dd8b4d9c4c85cd3f590f58f84e9199a05`

## Findings and changes

| Area | Failure seen or reproduced | Result to verify |
| --- | --- | --- |
| Quests | A visit could disappear on leaving the room. A DM update could bypass tracked objectives or rewrite the reward. | A multi-room quest retains visits, checks required holdings and named stats, and pays once. Manual story objectives stay editable. Unpayable rewards remain pending. |
| Inventory and commerce | A substring could satisfy an item check. Empty stacks, incorrect international names and invalid transaction quantities could pass. | A Monkey cannot unlock a Key gate. Exit gates use exact IDs or normalized names. Removing an item can also resolve a unique whole-word match. A purchase must be local, have a valid quantity and respect currency limits. |
| Factions | Reputation text could show the requested change even at a cap. | Going from 98 to a maximum of 100 shows +2. Standing appears in the faction panel. Ambiguous reward targets stay pending. |
| Clock, needs and life simulation | The first elapsed interval could vanish. Manual clock edits could disagree with resident plans, need timers or one of the clocks. | Forward edits tick the simulation and schedules. Rewinding rebases timers and preserves events. Crossing midnight, then adding five minutes, advances needs and updates both clock displays. |
| Attributes, meters and checks | Invalid health values, duplicate names, unbounded bars and inconsistent modifiers produced misleading results. | Invalid edits fail. A lethal hit stays lethal. Unbounded values can be negative. The test roll of 9 with a preview of d20+6 resolves to 15 with gear, skill, stat and situation included. |
| Roleplay rules and saving | A failed write could leave an edit in memory. | Simulated storage failures restore the clock, resident state, stat, quest and RPG profile. Toggling the optional mechanics preserves the saved build and inventory. |
| Movement | A conflicting direction could be guessed. A second command could target the previous room. Rejected narration could describe an attempted move after arrival. | Resolve each step against the live room. Recheck access after time advances. Keep unclear travel for review. A single confirmed arrival can supply a grounded receipt and room description if narration fails. |
| Point of view and writing | A clerk question became a generic gesture. Both narrators could miss text in a document or invent what happened to it. | Preserve quoted speech and a clear addressee. Read visible records from authored evidence. Report a witnessed handoff without disclosing names, distant rooms or hidden possessions. Show whether the player still holds the document after filing. |
| Model reliability | Gemma sometimes repeated travel until the output limit. DeepSeek could treat a thought as an ongoing activity. | Retry a truncated Gemma interpretation once using the complete original input. Discard partial proposals. Treat reflective passages around a reading action as context when there is no separate action. |

## What happened in play

The [campaign script](../../worlds/tests/linnet-messy-live.json) contains the actual inputs and assertions. Each run began with a new profile. The browser sent messages through the composer and read the transcript, receipts, saved state, inventory, physical ledger and both location and time displays. Narrow-screen layout also has a separate browser suite.

| Route | Per model | Result |
| --- | ---: | --- |
| Registry and protected review | 16 inputs and 3 reloads | The unkeyed door stopped the player. The key later opened the route. After the return trip the key stayed on the counter. The witness remained unnamed and the press could not issue a second notice. |
| Market and public hearing | 11 inputs and 2 reloads | The courier dropped off the ledger. A second resident collected it. The player recovered it at Intake, checked the contradictory gate entries and posted the hearing. The choice survived reload. |

Across both models these are 54 inputs and 10 reloads. A clarification or blocked attempt counts as a pass only when expected. In each Registry run the conflicting direction and “I go back” required clarification. The locked route spent no time. In each Market run the tester explicitly accepted **Try 2 steps** to open the records case and take the ledger. These were assisted runs.

### A few revealing turns

> I'm not going into Dispatch House. I keep walking north into Market Passage, shoulders hunched against the rain.

The engine selected the north exit. Conversely, “I walk east into Market Passage” stayed at Ferry Square. Direction and destination pointed at different exits.

> I lower my voice. “Hey, sorry. Who actually gets hurt if I put the names up? And what's your name?”

The clerk answered in one model call. In one live run DeepSeek answered “The signers. Their names go on the board, and their neighbors read them. That's who gets hurt. I'm Mara Vale.” This gave an immediate consequence and a natural introduction. The spoken answer is model-generated and can vary.

The longest Registry input was 581 characters. The player reflected on posting the names, paused for a minute and reread the slip before deciding. The clock advanced one minute, the press stayed ready, and the current room and warning-bell evidence survived reload. The full interpreter received the paragraph intact. TinyBrain's short-input path did not execute a truncated command.

After filing, a question suggested the slot had swallowed the slip. A live response put it in the slot even though the inventory still held it. The revised inspection uses the reachable press's committed result and the live owner. It answers the question without a second prose call. The same check with an NPC owner withholds the item's whereabouts.

### Scope of the evidence

Live Chromium campaigns used `deepseek/deepseek-v4.1-flash` and `google/gemma-4-31b-it` on OpenRouter. Both public hearings completed on the first portable candidate and both protected reviews on the next. A further live arrival check reproduced a truncated Gemma reply and recovered with its compact retry. The final ZIP was checked with recorded replies from both models through all 64 checkpoints and the two additional three-turn arrival sequences. The obsolete second narration call for the slip inspection was removed from the replay input. The final full routes are offline reproductions of live responses. They cannot measure provider availability or sampling variation.

## TinyBrain results

The [gameplay evaluator](../../scripts/tinybrain/evaluate-gameplay.cjs) measures model classification together with automatic authorization and local target binding. It uses controlled scenes. A held action asks for review or defers instead of executing.

| Set | Clear singles executed correctly | Compounds executed correctly | Ambiguous actions held | Ordinary prose paused | Wrong automatic actions |
| --- | ---: | ---: | ---: | ---: | ---: |
| Development | 9/9 | 17/17 | 14/14 | 4/20 | 0 |
| Fresh | 12/12 | 14/16 | 20/20 | 1/12 | 0 |
| Held out | 26/26 | 30/30 | 38/38 | 9/46 | 0 |
| Total | 47/47 | 61/63 | 72/72 | 14/78 | 0 |

The two missed compounds paused. Fourteen unnecessary pauses across 78 prose cases are the strongest reason to keep Assist optional. Timing for the held-out run on this machine was 115 ms median and 359 ms at the 95th percentile under load. These timings exclude provider calls.

## Reproduce

In Labs, check **Enable Labs**, choose **TinyBrain 3 · Preview**, enable **Worlds**, select **Assist with clear actions**, then **Save Labs setup**. A fresh setup can otherwise observe without executing.

Run from the source root with the browser and bridge dependencies in the [development guide](DEVELOPMENT_GUIDE.md). The standard gates passed 167 engine suites and 38 Worlds browser suites, including the [27 mechanical assertions](../../scratch/world_mechanics_browser_audit.js). The portable checks also extracted the archive and ran five focused browser suites against the packaged app.

```sh
node scripts/check-engine.js
node scripts/check-worlds-browser.js
node scratch/linnet_reach_model_regression.js
model=infrastructure/labs/tinybrain/model.bin
TB3_DEV=1 GATE=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
TB3_FRESH=1 GATE=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
GATE=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
```

The [optional live runner](../../scratch/linnet_reach_live.cjs) incurs provider charges. Use a private report directory outside the repository. Supply a key on standard input only. Keep traces private because they contain prompts and generated prose. For an offline replay use a separate empty directory and a matching run report with the same scenarios and call counts.

```sh
script=worlds/tests/linnet-messy-live.json
node scratch/linnet_reach_live.cjs --live "$REPORT_DIR" "$script" < "$KEY_FILE"
node scratch/linnet_reach_live.cjs --replay "$REPLAY_DIR" "$script" < "$REPORT_DIR/linnet-messy-live-run.json"
```

## Remaining risks

- Only Linnet Reach received full live runs. Custom Worlds can have ambiguous place names, sparse public descriptions or contradictory authored text. Test those separately.
- Large clock jumps sample plans at coarser intervals and may miss short events. Rewinding time does not undo an action. Use an earlier save to restore history.
- Automatic execution covers short, grounded actions. Mixed dialogue, pronouns and long paragraphs can need the full interpreter or clarification. These examples cannot establish a zero error rate in unrestricted play.
- The engine can verify the destination, evidence and item ownership. Atmospheric details and NPC phrasing can still vary. A witnessed sequence can read more plainly than a fully narrated scene.
