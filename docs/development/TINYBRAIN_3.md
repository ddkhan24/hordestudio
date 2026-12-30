# TinyBrain 3 · From a player’s sentence to a saved action

**Playtest decision.** Start with **Review each suggestion**. The 23 MB model runs locally. It identifies an action and points to words in the player’s sentence. Worlds decides what those words refer to, checks whether the move is legal and saves the outcome. The narrator can then describe that outcome. See the [player guide](../user/tinybrain-3.md) to try this in Cedar Station.

## Two examples

| Player’s line | Interpretation | What the engine must establish | What survives a reload |
| --- | --- | --- | --- |
| “I step outside into the front yard.” | Travel, destination “front yard” | One visible exit leads there. The player can act, the lock and travel rules permit it, and the same timeline is active. | The destination and the engine’s travel result. The HUD, map and the next request read the saved location. |
| “I take off my shirt.” | Remove, item “shirt” | The current outfit or equipped inventory contains one matching garment. | A real shirt is unequipped, remains in inventory and stops contributing equipment bonuses. A text-only shirt leaves the outfit and appears under removed clothing. |
| “I brush the dust off my shirt.” | The raw classifier incorrectly predicted removal with two targets. | No unique target. TinyBrain issues no wardrobe operation. | The ordinary story path can still interpret the line. This is a regression case. |

For the two positive examples, the order of operations is the important part.

1. **Read the line.** The browser worker sees the current mode and one submitted line. It returns a label, score and spans of the input. It has no World object, room IDs, tool credentials, history or save access.
2. **Resolve references.** [Action binding](../../worlds/action-binding.js) checks literal evidence against public choices in the current scene. “House” alone cannot pick any arbitrary house. When the player literally wrote “Dispatch House” the resolver can recover the full visible exit name from a partial model tag.
3. **Ask where needed.** Review shows the proposed action alongside Edit and Send as story. Assist can directly apply short, high-scoring, first-person movement, pickup, inspection and clothing changes. It still asks before other supported proposals. Certain unresolvable short commands ask for clarification. A clicked inventory chip identifies an exact item even when two shirts have the same name.
4. **Use the room action engine.** [Scene controls](../../worlds/app/scene-controls.js) recheck the current draft, timeline, location, state version and proposed action. The existing World transaction owns locks, available inventory, placement, time, events, NPC effects, persistence and rollback. The action appears in the UI after commit. Observation and inspection can be read-only.
5. **Describe what happened.** The optional [room narration request](../../worlds/narration.js) uses committed facts. A travel description gets the actual place and outfit. A clothing close-up gets only the garment change and final outfit, leaving simultaneous NPC actions in the engine log. Obvious contradictory English claims can be dropped. The reply has no authority to move the player, put a shirt back on or invalidate a saved move. If the provider fails, the engine result remains playable.

### What the preview covers

- **Worlds.** Existing exact commands and buttons keep their normal route. The learned interpreter gets an opportunity on other input. It can propose travel, look, wait, take, inspect, place, wear, remove and supported door or fixture transitions. It cannot choose a story ending on the player’s behalf. Explicit encounter rules and guest restrictions stay in force.
- **Chat, Virtual Humans, Pip and builders.** Separate opt-in switches exercise the same local model in observation mode. These predictions have no authority over messages, memory, photos, schedules or editor changes. The worker discards non-World spans before posting results.
- **Fallback.** Uncertain, long, compound, quoted, non-English or unsupported lines can continue through the ordinary DM path. Existing commands and that path still have their own parsing and validation. A fallback line can produce a different interpretation from the narrator. This preview cannot guarantee agreement for every piece of free prose.
- **Wardrobe.** Prefer named, slotted inventory entries for clothes with real game effects. The field `removedGarments` is a bounded list of carried descriptions for older text outfits. It cannot create tradeable objects, modifiers or a physical item on the floor. A phrase like “everyday clothes” does not establish a particular shirt. Specify the garment in Outfit first.

## Why a small encoder

This is a joint intent and slot-filling task. The sentence-level head chooses a verb. A second head tags the words carrying its arguments. Separately testing when to do nothing is important because ordinary dialogue contains actionable words. See [Chen, Zhuo and Wang on joint prediction](https://arxiv.org/abs/1902.10909) and [Larson et al. on out-of-scope examples](https://aclanthology.org/D19-1131/).

We trained four related encoders using the same generator and tested their quantized exports in Horde Studio’s JavaScript runtime. Upstream descriptions identify the starting weights. All scores below come from this project. [MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) originally produces sentence embeddings. Here its token representations feed new supervised heads. No vector database, semantic search index or private player corpus is required.

| Starting checkpoint | Export size | Intended labels correct / 118 | Missed / wrong label | Unwanted / 106 | Median / p95 per line |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Google BERT, 2 layers](https://huggingface.co/google/bert_uncased_L-2_H-128_A-2) | 4.75 MB | 82 | 36 / 0 | 6 | 4.6 / 6.4 ms |
| [TinyBERT, 2 layers](https://huggingface.co/cross-encoder/ms-marco-TinyBERT-L2-v2) | 4.75 MB | 85 | 32 / 1 | 4 | 4.6 / 6.6 ms |
| [MiniLM, 2 layers](https://huggingface.co/cross-encoder/ms-marco-MiniLM-L2-v2) | 15.78 MB | 92 | 26 / 0 | 7 | 36.3 / 49.4 ms |
| [MiniLM, 6 layers](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) | 23.00 MB | 92 | 26 / 0 | 4 | 110.2 / 154.6 ms |

These 224 synthetic development lines were available during iteration. They measure intent only. Timings are one local Node CPU run on an M5 Pro with 24 GB of memory. They exclude loading the checkpoint, worker startup, binding, saving and any remote generation. Test slower devices separately.

**Choice.** The six-layer model tied the best development coverage and made three fewer unwanted predictions than the two-layer MiniLM. It ships in this preview. The faster two-layer model remains worth testing on low-power devices. This evidence does not establish a universal winner.

### A separate 86-line check

The second set was written after training. It contains 43 intended actions and 43 negatives. There are 54 World lines and eight each for Chat, Virtual Humans, help and the editor. Only 26 positive lines have explicit argument annotations, all in Worlds. A pass in the second column requires the right label and every annotated field with the expected single span. This comparison runs **before** binding or engine validation.

| Model | Label plus required fields / 43 | World subset / 27 | Unwanted actions / 43 negatives | World unwanted / 27 negatives |
| --- | ---: | ---: | ---: | ---: |
| Google BERT | 31 | 18 | 2 | 2 |
| TinyBERT | 32 | 19 | 5 | 4 |
| MiniLM, 2 layers | 35 | 20 | 2 | 2 |
| MiniLM, 6 layers | 37 | 21 | 3 | 3 |

The six-layer classifier identified 39 of 43 intended labels. Two of those missed the required fields. It missed three actions entirely and misread the direction of a lock change. It also suggested three unwanted actions at scores above 99%. **A model score is not the probability that executing an action will be correct.** The grounder now vetoes the three observed false positives in the regression fixtures. The two-place case “downstairs to the loading bay” is allowed only when both spans resolve to the same exit. These examples informed subsequent guard changes. Use fresh unseen examples to evaluate the next release.

[FunctionGemma](https://ai.google.dev/gemma/docs/functiongemma) is a 270M function-calling alternative worth testing if a later version must propose a sequence of typed tool calls. [GLiNER2](https://huggingface.co/fastino/gliner2-base-v1) is an alternative for extracting open-ended fields. Neither was trained or benchmarked in this comparison. Multi-action planning would also require rules for interruptions, partial success and rechecking the world after every step.

## Training and export

The checked-in trainer uses Python 3.12 and Apple MLX. Training requires Apple Silicon for this tested workflow. The bundled inference runtime uses JavaScript in a Web Worker. End users do not need Python training dependencies or a model download.

- [Examples](../../scripts/tinybrain/examples.py) generates 46,082 distinct mode and text pairs after filtering. Synthetic templates vary names, arguments, voice and phrasing. Negatives include questions, quoted dialogue, denials, hypothetical and multi-action lines. No private saves, chats or provider traces are training examples. The script excludes normalized evaluation text. Shared template families still limit how much generalization the test demonstrates.
- The [trainer](../../scripts/tinybrain/train.py) starts from pinned revisions and verifies the contents against [checkpoint hashes](../../scripts/tinybrain/checkpoints.json). Input is an uncased WordPiece sequence with a domain prefix and a 48-token limit including special tokens. Runtime overflow abstains to avoid losing a final negation.
- Train one 32-way intent head including `none`, plus token tags for outside, place, item, person, surface and time. Freeze token, position and type embedding matrices. Update the encoder blocks, normalization and both heads. Body AdamW learning rates are 0.00022 for 128 dimensions and 0.000045 for 384. Heads use 0.002. Weight decay is 0.01, dropout is 0.12, batch size is 96, seed is 731 and the run lasts four epochs. Intent loss weights `none` at 0.56. The auxiliary loss uses 0.55 times the masked token loss with weights 5 for arguments and 0.5 for other tokens.
- [Export](../../scripts/tinybrain/export.py) uses signed 8-bit matrix rows with float scales, preserving float biases and normalization vectors. The selected version contains 22,401,830 parameters in 22,999,156 bytes including vocabulary and metadata. The SHA-256 is `f7f4d6b804fe469130149d43bc5d6e81184f8f0f036589b683974784d4f1794c`. The [worker](../../infrastructure/labs/tinybrain/worker.js) checks the digest before use.

Run from the repository root. Use a separate working directory outside the repository. The first training run downloads the pinned base files. These commands train and evaluate candidates without changing the installed model.

```sh
work="$(mktemp -d)"
python3.12 -m venv "$work/train"
py="$work/train/bin/python"
"$py" -m pip install -r scripts/tinybrain/requirements.txt
"$py" scripts/tinybrain/train.py --base "$work" --models tiny bert mini2 mini6 --run v3
for model in tiny bert mini2 mini6
do
  "$py" scripts/tinybrain/export.py --base "$work" --model "$model" --run v3 "$work/$model-v3.bin"
done
node scripts/tinybrain/evaluate.cjs "$work"/*-v3.bin
HELDOUT=1 node scripts/tinybrain/evaluate.cjs "$work"/*-v3.bin
TB3_MODE=world HELDOUT=1 DETAIL=1 node scripts/tinybrain/evaluate.cjs "$work/mini6-v3.bin"
```

For a new candidate, compare the actual exported model first. Promote the model and worker digest together, refresh any changed script cache keys, update the attribution and run the packaged browser tests. Hardware and library changes can alter weights. Keep the digest tied to the exact bytes being shipped.

## Reproduce the playtests

```sh
node scratch/tinybrain_audit.js
node scratch/tinybrain_browser_audit.js
node scripts/check-engine.js
node scripts/check-worlds-browser.js
```

The browser test uses a disposable Cedar Station copy with Bedroom and Front Yard as room names, and a slotted shirt in inventory. It checks review, Assist, cancellation, ambiguous or missing targets, equipment, text clothing, stale edits, duplicate sends, desktop and mobile labels, actual narration payloads, an intentionally contradictory response, provider outage, reload, corrupt model bytes and local observation. The full engine and Worlds browser runs passed 167 and 36 suites respectively. The freshly unpacked portable build also passed TinyBrain, Cedar Station and Linnet Reach checks, including both endings.

**Optional live tests incur provider charges.** They use fresh profiles, synthetic scenes and a key piped on standard input. Keep the report directory private and outside the repository. The test guard tracks up to 250 calls and an estimated $1.50 per report directory. Check the price assumptions before another run. Trace reports can include prompts and replies. Do not distribute them or add them to the training data.

```sh
reports="$(mktemp -d)"
printf '%s' "$OPENROUTER_API_KEY" | node scratch/linnet_reach_live.cjs --live "$reports" worlds/tests/tinybrain-live.json
printf '%s' "$OPENROUTER_API_KEY" | node scratch/linnet_reach_live.cjs --live "$reports" worlds/tests/tinybrain-shadow.json
```

Both jobs use DeepSeek V4.1 Flash and Gemma 4 31B IT via OpenRouter as narrators. TinyBrain runs on the local device for both.

| Test | Scope | Outcome |
| --- | --- | --- |
| Observe only | 23 scripted routes per narrator, six bundled Worlds, 312 steps | 176 matches to direct commands, 54 abstentions, 82 reloads, no scenario failures. Repeated waits and other exact commands are common. This measures consistency on those paths. |
| Assist on the extracted build | Cedar Station and Linnet Reach with each narrator, 24 steps | 16 applied actions, two correctly blocked attempts at the locked Registry, six reloads, no scenario failures. The harness accepts review suggestions. |

The first live runs exposed missed waits and named doors, a partial “Dispatch House” span and a mistaken test expectation about a closed, unlocked door. The current fixtures separately test the genuinely locked route. All 16 final narration requests returned HTTP 200. Twelve displayed additional prose. Four used only the saved engine result. Optional narration can be omitted even when the provider responds. The clothing test also runs alongside a scheduled NPC opening a drawer. Both providers received just the garment result and final outfit for that close-up. The NPC action remained in the engine log. These counts do not measure writing quality or general free-form roleplay.

## Runtime boundaries and next experiments

The [service](../../infrastructure/labs/tinybrain/service.js) is active only when explicitly enabled in Labs. Observe only is the default policy. The lazy worker has a six-job limit, startup and request deadlines, cancellation on configuration changes and a short retry delay after failure. The latest 20 diagnostics contain mode, label, rounded score, latency and outcome in memory. The UI does not keep raw inputs in this log. Ordinary chat, history, saves and remote narration retain their existing data paths.

Collect new, consented and de-identified test cases separately from training. Split by author, World and wording family. Test pronouns, typos, similar exit names, interruptions, changes of mind and third-person speech. Track wrong **committed** actions, missed actions, clarification burden and divergence among the saved state, UI and narration. Evaluate on lower-end hardware. Keep Review available and leave other product areas in observation until each has its own scoped validation and rollback tests.
