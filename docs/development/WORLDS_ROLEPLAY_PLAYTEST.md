# Worlds roleplay playtest

Both OpenRouter narrators finished both Linnet Reach endings. The biggest improvement was letting ordinary prose reach the DM intact. The local classifier and its confidence thresholds are unchanged. These results cover synthetic English inputs in disposable timelines.

## Try it

In **Labs**, enable **TinyBrain 3 · Preview** and **Worlds**, choose **Assist with clear actions**, and save the setup. Start a new Linnet Reach timeline with room action narration enabled. Choose a narrator and look for the following behavior.

| Try this | What should happen |
| --- | --- |
| I go quiet when the clerk folds the paper. | No TinyBrain request for a destination. The DM receives the entire line. |
| I walk right past the turn for Market Passage. I duck into Dispatch House, wiping my feet. | Dispatch House is the destination. The engine should never add a trip into Market Passage or make wiping feet a persistent occupation. |
| I go back. | Review the destination before moving. Edit the line to name the room or use a visible exit. |
| I read the Witness Slip. What does it say about the bell? | With the slip in hand, the evidence comes from the authored document. The question has no new listener. |

The [two complete routes](../../worlds/tests/linnet-roleplay-live.json) include the original longer paragraphs, two different choices at the press and checks after reload. The [earlier audit](LIVING_WORLDS_PLAYTEST.md) describes the underlying simulation.

## Live results

Each entry below is a completed run from the opening through the final evidence check. Earlier iterations stopped on real failures. The successful runs came from two rounds of testing. The final build replayed all four with their recorded provider responses. The final fallback and review changes were checked by replay and offline tests. A replay checks how the app handles a known response. It cannot predict the next response from a live provider.

| Model | Public hearing | Protected review | Provider calls in the completed runs |
| --- | --- | --- | ---: |
| DeepSeek V4.1 Flash | 13/13 | 19/19 | 33 |
| Gemma 4 31B IT | 13/13 | 19/19 | 35 |

- The four runs covered 54 player submissions and ten reloads. All 24 inputs longer than 160 characters reached the story without a review panel. The longest was 526 characters. Two of those inputs exceeded the local encoder limit and went to the regular interpreter.
- Both models stopped at the locked registry door. Neither attempt advanced the clock or called a narrator. The ambiguous return was held for clarification. On each public route the tester confirmed the two-step plan to open the records case and take the ledger.
- In Transfer Court the player waited five minutes and saw the handoff. The ledger ended inside the records case in Intake Office. The player learned about the locally witnessed actions without seeing the delivery offstage.
- The protected route checked the key on the counter, the witness slip in the pack, a one-minute pause while rereading it and the sealed receipt. Both routes ended in Dispatch House with the quest complete and one final press choice, preserved across reload.
- A clean extraction replayed all 68 provider calls. All 64 checkpoints matched the live runs for room, minute, quest, press, inventory, item placements, door state, outfit, state version, review and confirmation. The browser runner also compares the saved room and clock with the desktop and mobile controls.
- Across all attempts, including diagnosis and retries, the harness counted 244 provider requests and recorded about $0.077 in reported usage. No provider keys, live traces or personal saves are included in this repository or the archive.

## What broke and what changed

**TinyBrain interruptions.** A fallback treated a leading verb or a comma as enough reason to interrupt even when the model found no action. The handoff checks for credible movement or object choices and linked commands. Dialogue, recalled remarks, gestures and unsupported prose reach the normal interpreter. The handoff never authorizes a game action by itself.

**Movement.** Gemma chose Dispatch House, then the host read the words “walk right past” as a second movement and put the player in Market Passage. A compiled intent now supplies its effects once. The host still validates them, records witnesses and checks followers. Legacy drafts retain their repair path.

**Player knowledge.** A memory could turn into audible speech, even when the interpreter had marked it silent. Both the normalizer and the host check private quotes. An empty speech record stays silent in subsequent conversation. An object mentioned in a hypothetical question no longer removes the speaker's broader topic knowledge. The clerk can distinguish who signed the ledger from who carried it.

**Writing.** Straightforward arrivals get a short prompt containing the destination, visible people and fixture states. For optional room narration, the saved result stays accessible under **Room details** or **Inventory change**. The transient close-up does not enter the save or future prompts. Offline play, rejected prose and reloads keep the exact result. Commitments, irreversible choices and simultaneous NPC events stay visible.

**Remaining limits.** One Gemma reply repeated itself until truncation. Its bounded retry succeeded. DeepSeek invented a door closing and, on another arrival, dialogue about an unrecorded change to the ferry board. The arrival checks preserved the actual room. The final replay kept the independently grounded sentence about the press on the return visit. Generated atmosphere and dialogue can still contain inventions. A door state, item ownership or a quest outcome should always be checked against the game state. Only Linnet Reach received these live campaigns.

## Regression checks

The [TinyBrain results](TINYBRAIN_3.md) now include [24 additional prose lines and eight ambiguous requests](../../scripts/tinybrain/gameplay-roleplay.json). The earlier 78 prose cases had 14 unwanted interruptions. The additional 24 initially had 17. Both sets finished with zero on these examples. All 80 ambiguous cases were held. The local model and binding rules selected 47 of 47 single actions and 63 of 63 compound actions correctly with zero incorrect automatic selections after normalizing two equivalent final clauses. These sets were used during iteration.

The final source run passed 167 of 167 engine suites and 38 of 38 Worlds browser suites. Run the following from source with the local browser and bridge dependencies installed. The optional live runner incurs provider charges. Provide a private report directory outside the repository and a key on standard input. Use a separate empty directory for replay and keep reports private.

```sh
node scripts/check-engine.js
node scripts/check-worlds-browser.js
node scratch/linnet_reach_model_regression.js
model=infrastructure/labs/tinybrain/model.bin
GATE=1 TB3_ROLEPLAY=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
script=worlds/tests/linnet-roleplay-live.json
node scratch/linnet_reach_live.cjs --live "$REPORT_DIR" "$script" < "$KEY_FILE"
node scratch/linnet_reach_live.cjs --replay "$REPLAY_DIR" "$script" < "$REPORT_DIR/linnet-roleplay-live-run.json"
```

## Portable playtest

`Horde-Studio-Worlds-Roleplay-Playtest.zip` uses the checksum-verified portable runtime from `1d38ae9`. All 14 changed runtime files were compared byte for byte with the packaged copies. The portable verifier and five extracted-app suites passed, including TinyBrain, action sequences, Cedar Station, Linnet Reach and 27 mechanics checks.

**SHA-256**  `ec1c1cb8b66c0a7c5108df3ad24ea420437ddacbabb74e89b994a2ec1831df54`
