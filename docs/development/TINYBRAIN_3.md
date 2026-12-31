# TinyBrain 3 · From a player’s sentence to a saved action

**Playtest recommendation.** Use **Assist with clear actions** in a fresh World. Try the [player guide](../user/tinybrain-3.md) for a five-line walk through Cedar Station. People who want to inspect every new interpretation can use Review. Existing Labs settings are preserved.

## How linked actions work

| Player’s line | Local interpretation | World decision |
| --- | --- | --- |
| “I take off my shirt and walk into the Lobby.” | Remove a garment, then travel. | Check the outfit, change it, advance the World, then find a current exit. Save once. |
| “I go downstairs, then pick up the blue mug and inspect it.” | Travel, take a named item, inspect the same item. | Resolve the mug after arriving. Check the identity of the item actually picked up before inspecting it. |
| “I go east to the Lobby.” | Direction and destination both matter. | On Rain Platform the east exit leads to Service Yard. Ask for clarification and leave the player in place. |
| “I put my shirt on, then go to Council Landing and step into the Registry Room.” | Three sequential changes. | Without the required key, restore the original outfit, location, history and clock. Leave the draft available to edit. |
| “I brush the dust off my shirt.” | An object mentioned in a sentence can be incidental. | The phrase cannot authorize removing a garment. Ordinary storytelling remains available. |

1. **Read.** The [worker](../../infrastructure/labs/tinybrain/worker.js) checks the model digest and runs the [encoder](../../infrastructure/labs/tinybrain/engine.js) on a submitted line and a domain. It has no access to the World state, credentials or history through this interface. The intent head predicts a single intent, `sequence`, `clarify` or `none`. The tagger marks target words and links. A sequence needs one or two recognized boundaries. The worker reclassifies each clause and uses the lowest score across the line and its clauses.
2. **Authorize.** Existing buttons and exact commands keep precedence. [Action binding](../../worlds/action-binding.js) checks the proposed operation, direction, names and visible exits. At 0.88 a proposed action can be reviewed. Assist requires at least 0.99, first-person wording, short clauses and accounted-for content. Scores are model outputs, with no probability calibration. Questions, conditions, changed minds, explicit alternatives and mixed speakers can veto execution. Route names and directions must agree even if the tagger missed a direction. A learned action cannot pay a fare.
3. **Resolve in order.** [Scene controls](../../worlds/app/scene-controls.js) recheck the active timeline, draft, room, state version and permissions. Each step uses the same mutation code as a room button. A tick can change a route, move an NPC or change ownership. The following step looks up its target again in the resulting scene. “It” can refer to one explicitly named pickup or removed garment within this line. A subsequent use must still match the concrete item or text garment. Inspection is allowed only as the final step.
4. **Save as one change.** Each physical step gets its normal cost, event and receipt. Quest objectives can complete during intermediate steps. [The session controller](../../worlds/app/session-controller.js) holds quest and reward notices until storage succeeds. A failed step or save rolls back the complete plan, including intermediate changes and receipts. A failed sequence asks for an edit. It cannot silently retry the same line through the storyteller.
5. **Describe the saved result.** The optional [room narration request](../../worlds/app/turn/controller.js) is sent once, for the final action. The narrator gets the resolved facts and current outfit. Clothing close-ups deliberately omit the room. Flavor text stays outside saved state and cannot move the player. A missed contradiction in prose is still possible.

## What the tests establish

The [roleplay audit](WORLDS_ROLEPLAY_PLAYTEST.md) covers the current decision to let the narrator handle a full draft. An abstention cannot authorize any step. With no grounded action, punctuation or a movement verb alone no longer triggers the review panel. Narrated travel keeps the saved description under **Room details** until reload.

The selected six-layer MiniLM was trained on 89,615 synthetic examples, including 75,780 World lines, 15,599 sequences and 6,017 requests labeled for clarification. The remaining examples cover Chat, Virtual Humans, Pip and editors. Only Worlds can apply new interpretations. No private play logs, conversations, saves or provider responses went into training.

| Test set | Single actions selected correctly | Linked actions selected correctly | Ambiguous cases held | Extra pauses on noncommands | Wrong automatic selections |
| --- | ---: | ---: | ---: | ---: | ---: |
| Development, 60 lines | 9 / 9 | 17 / 17 | 14 / 14 | 0 / 20 | 0 |
| Regression, 140 lines | 26 / 26 | 30 / 30 | 38 / 38 | 0 / 46 | 0 |
| Additional challenge, 60 lines | 12 / 12 | 16 / 16 | 20 / 20 | 0 / 12 | 0 |
| Roleplay, 40 lines | — | — | 10 / 10 | 0 / 30 | 0 |

These are the exported model and World binding rules running in [synthetic reference rooms](../../scripts/tinybrain/evaluate-gameplay.cjs). The evaluator checks action order and target identity. It simulates only the room and inventory changes needed to test binding. Browser tests exercise actual commits, schedules, storage and rollback. All evaluation lines were excluded from training by normalized exact text. Template families can overlap. The additional 60 lines were written after checkpoint selection. The first pass held 19 of 20 ambiguous inputs. A guard for competing directions fixed “I hit the stairs going up, or down if someone calls.” All three sets now serve as regressions. They do not estimate an error rate for unseen players.

On the 140-line set the earlier training and rules handled 23 of 30 linked actions and held 36 of 38 ambiguous requests. The second run added varied travel language, multiword surfaces, pickup and placement pairs and harder counterexamples. Two final clauses now use their familiar equivalents for classification. “Check my surroundings” after a direct move becomes “look around”. “Put it on again” after a removal becomes “put it back on”. The original draft stays intact and the same confidence, identity and physical checks still apply. The roleplay cases and the earlier sets now serve as regressions.

The raw classifier alone is weaker. On the earlier 86-line cross-product set it predicted 38 of 43 positive labels correctly, with two field misses among those 38. It returned one wrong label, missed four positives and predicted an intent for four negatives. The reference room tests include the additional authorization checks. Keep those checks in place.

## Earlier model comparison

The original single-action experiment trained four encoders with a common generator and evaluated quantized exports in JavaScript. These numbers refer to those earlier checkpoints. They explain the choice of [MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) as the base for the new training run. Token representations feed a sentence classifier and a second classifier for token roles. Background reading includes [joint intent and slot prediction](https://arxiv.org/abs/1902.10909) and [out-of-scope examples](https://aclanthology.org/D19-1131/).

| Starting checkpoint | Export size | Intended labels correct / 118 | Missed / wrong label | Unwanted / 106 | Median / p95 per line |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Google BERT, 2 layers](https://huggingface.co/google/bert_uncased_L-2_H-128_A-2) | 4.75 MB | 82 | 36 / 0 | 6 | 4.6 / 6.4 ms |
| [TinyBERT, 2 layers](https://huggingface.co/cross-encoder/ms-marco-TinyBERT-L2-v2) | 4.75 MB | 85 | 32 / 1 | 4 | 4.6 / 6.6 ms |
| [MiniLM, 2 layers](https://huggingface.co/cross-encoder/ms-marco-MiniLM-L2-v2) | 15.78 MB | 92 | 26 / 0 | 7 | 36.3 / 49.4 ms |
| [MiniLM, 6 layers](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) | 23.00 MB | 92 | 26 / 0 | 4 | 110.2 / 154.6 ms |

These 224 synthetic development lines were available during iteration. They measure intent only. Timings are one local Node CPU run on an M5 Pro with 24 GB of memory. They exclude loading the checkpoint, worker startup, binding, saving and any remote generation. Test slower devices separately.

On this earlier benchmark the six-layer model tied the best development coverage while making three fewer unwanted predictions than the two-layer MiniLM. Smaller encoders may still make sense on slower hardware. The earlier 86-line comparison below also predates sequence training. A positive counted only when the label and all annotated fields matched. The 43 positives included 26 World lines with annotated fields.

| Model | Label plus required fields / 43 | World subset / 27 | Unwanted actions / 43 negatives | World unwanted / 27 negatives |
| --- | ---: | ---: | ---: | ---: |
| Google BERT | 31 | 18 | 2 | 2 |
| TinyBERT | 32 | 19 | 5 | 4 |
| MiniLM, 2 layers | 35 | 20 | 2 | 2 |
| MiniLM, 6 layers | 37 | 21 | 3 | 3 |

## Training and export

The generator combines [five product domains](../../scripts/tinybrain/examples.py) with [gameplay examples](../../scripts/tinybrain/gameplay.py). The earlier generator marked compound commands as negatives. The new generator explicitly marks clause boundaries. It varies full names, surfaces, connectors, speaker changes, abandoned actions, negation and conditional movement. It includes steps that are intelligible in language even when a particular World would prohibit execution.

The [trainer](../../scripts/tinybrain/train.py) verifies pinned files against [checkpoint hashes](../../scripts/tinybrain/checkpoints.json). It uses uncased WordPiece with a domain prefix and a 48-token budget including special tokens. The worker abstains on overflow so a final negation cannot get cut off. The 34 intent classes include `none`, `sequence` and `clarify`. The seven token roles are outside, place, item, person, surface, time and link.

Token, position and type embedding matrices are frozen. Encoder blocks, normalization and both heads are trainable. For MiniLM-L6 the AdamW learning rates are 0.000045 for the body and 0.002 for the heads. Weight decay is 0.01, dropout is 0.12, batch size is 96 and seed is 731. The intent loss gives `none` weight 0.56. The masked token loss uses weight 5 for labeled spans and 0.5 for other non-padding tokens, then contributes with multiplier 0.55. Of three epochs, the first matched the second on the 140-line regression and performed better on the earlier cross-product checks. The third missed another compound action.

The [exporter](../../scripts/tinybrain/export.py) stores matrix rows as signed eight-bit values with float scales. Biases and normalization vectors stay in float. The bundled file has 22,402,985 parameters and 23,000,380 bytes including vocabulary and metadata. Its SHA-256 is `d9141e4289083aed5bb58cb1bde3d4cbe21430f1fdd24520700c8fb99aaa1d10`.

### Rebuild a candidate

The tested training environment uses Apple Silicon, Python 3.12 and MLX. End users run the bundled model locally in a JavaScript worker. Run these commands from the repository root. The first run downloads the pinned base checkpoint into a temporary work directory.

```
work="$(mktemp -d)"
python3.12 -m venv "$work/train"
py="$work/train/bin/python"
"$py" -m pip install -r scripts/tinybrain/requirements.txt
"$py" scripts/tinybrain/train.py --base "$work" --models mini6 --run auto2 --epochs 3
for epoch in 1 2 3
do
  "$py" scripts/tinybrain/export.py --base "$work" --model mini6 --run auto2 --epoch "$epoch" "$work/candidate-$epoch.bin"
done
node scripts/tinybrain/evaluate.cjs "$work"/candidate-*.bin
HELDOUT=1 node scripts/tinybrain/evaluate.cjs "$work"/candidate-*.bin
node scripts/tinybrain/evaluate-gameplay.cjs "$work"/candidate-*.bin
```

Compare the quantized candidates before replacing the runtime file. Hardware and library changes can alter weights. Update the model, worker digest and cache keys together. Keep the license and attribution in the package. Verify the actual archive in a fresh profile before distributing a candidate.

### World defaults and fallback

The World control reflects the Labs policy and the World's action settings. An explicit `actionRules.unified: false` keeps typed actions on the DM path. Legacy pure narrative Worlds also default to DM handling. New Labs configurations use the packaged worker in Assist mode only for Worlds. A missing prediction, unavailable worker or overlong draft falls through with the original text. Tests for a particular DM transport can opt out in the fixture. Tests of normal play should wait for both the composer busy flag and the World turn to clear.

## Reproduce the playtests

### Offline tests

```
model=infrastructure/labs/tinybrain/model.bin
GATE=1 TB3_DEV=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
GATE=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
GATE=1 TB3_FRESH=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
GATE=1 TB3_ROLEPLAY=1 node scripts/tinybrain/evaluate-gameplay.cjs "$model"
node scratch/tinybrain_audit.js
node scratch/tinybrain_browser_audit.js
node scratch/tinybrain_sequence_browser_audit.js
node scripts/check-engine.js
node scripts/check-worlds-browser.js
```

Set `DETAIL=1` for individual misses. The Node fixtures test wrong directions, reordered exits, duplicate names, conflicting destinations, clothing, costs and cancellation. Two browser tests exercise actual equipment, startup and integrity errors, provider outages, timeline changes, editing and restoring a draft during inference, repeated submission, a closed cabinet, quest rewards, simulated save failures and reload. The final engine run passed 167 of 167 suites. The Worlds browser run passed 37 of 37. The unpacked archive also passed the dedicated single-action, sequence, Cedar Station and Linnet Reach browser suites, including both endings.

### Live tests

**These tests incur provider charges.** They use isolated profiles, synthetic scenes and a key read from standard input. Keep reports outside the repository. Traces can contain requests and responses. The harness caps a shared directory at 250 calls and an estimated $1.50. Verify pricing assumptions for any new run. To exercise an extracted build, first set `HORDE_TEST_APP` to the absolute path of its `Horde Studio/app` directory.

```
reports="$(mktemp -d)"
for script in tinybrain-live tinybrain-auto tinybrain-shadow
do
  printf '%s' "$OPENROUTER_API_KEY" | node scratch/linnet_reach_live.cjs --live "$reports" "worlds/tests/$script.json" || break
done
```

The narrator models were **DeepSeek V4.1 Flash** and **Gemma 4 31B IT** via OpenRouter. The same local MiniLM interpreted both sets of inputs. The Assist fixtures never click a suggestion. A test fails if a held plan makes a provider call or an applied plan sends the wrong outfit or a conflicting room to the narrator. The clothing-only prompt contains the change and current outfit.

| Test | Scenarios across both narrators | Result |
| --- | --- | --- |
| Assist, single actions | 4 runs in Cedar Station and Linnet Reach, 24 steps | 16 applied, 2 blocked by the locked Registry Room, 6 reloads |
| Assist, linked actions and conflicting routes | 12 runs across all six bundled Worlds, 64 steps | 22 applied, 18 clarifications, 4 locked-door rollbacks, 20 reloads |
| Observe only | 46 runs across six Worlds, 312 steps | 176 direct command matches, 40 unbound, 14 abstentions, 82 reloads |

The two Assist fixtures yielded 38 successful narration requests for saved actions and no request for any of the 24 held or blocked submissions. Median local interpretation time was 247 ms and the 95th percentile was 476 ms over the 62 submitted lines on one M5 Pro. These measurements include worker startup on first use and exclude saving and remote generation. Test low-power machines separately. A successful request verifies the handoff. It does not grade the writing or guarantee that generated prose is consistent.

## Runtime limits

The [service](../../infrastructure/labs/tinybrain/service.js) defaults to Assist in Worlds on fresh installations. Existing configurations retain their chosen runtime and policy. The worker accepts up to six pending jobs with a six-second startup deadline, 3.2 seconds once ready and a ten-second retry delay on failure. Updating the configuration cancels requests. The latest 20 diagnostics contain mode, label, optional step count, score, timing and outcome in memory. No raw input is stored in that diagnostic log. Ordinary chat, history, saves and remote narration retain their existing data paths.

Ordinary storytelling can still make its own interpretation when language is unsupported or the user chooses Send as story. The preview deliberately leaves combat, clock changes, purchases, explicit decisions, independent NPC commands and unrestricted paragraph-length plans outside learned automatic execution. Text-only removed garments are kept in `removedGarments`. They cannot generate paid inventory or modifiers.

For another training round, reserve independent examples by author, World and wording family. Track wrong committed actions, valid actions interrupted, noncommands paused and location or outfit conflicts across the UI, save and prose. Keep player logs private and separate from any future training corpus.
