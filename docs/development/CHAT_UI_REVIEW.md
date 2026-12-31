# Chat meters, recall and interface review

## Playtest first

Use a disposable browser profile and a copy of the bundled library. Do not populate a personal database. In a one-to-one Chat, choose **Meters → Relationship → Save & open chat**. With manual adjustment enabled, raise Trust. Open another chat with Fresh memory and check that Trust starts at the character default. Repeat with copied and explicitly linked memory.

Switch to **Chat model** in Character Studio to test evidence. A model might write “You came back” and propose 45 Trust on the strength of that quote. The latest change can display the excerpt under **Why it changed**. Matching words establish that the evidence appeared in the exchange. They cannot validate the model’s interpretation. A missing or invalid update must leave the conversation playable.

Open **Memory → + Add** and pin a fact. Send a related message and check **Last reply**. Try editing and deleting it, including the confirmation cancel path. Check a fresh chat while a related search is pending. In a room, confirm that only witnessed records are eligible for each speaker’s prompt.

## Ownership and compatibility

- `chat/characters/editor-ui.js` provides starter sets on the existing character draft. The eight-meter ceiling, existing IDs, ranges, control modes and manual toggle still apply. An empty model field can inherit the global model. Saving the draft preserves that choice.
- `chat/presentation/hud.js` owns normalization, bounds, the main model evidence check and rendering. `chat/application/runtime.js` parses private meter and memory output in either order and snapshots current values. Meters belong to the session. The latest assistant turn can restore a saved take. Historical turns do not rewind subsequent scores. Old messages can lack snapshots.
- `chat/memory/continuity.js` reports which notes fit the memory budget to the requesting turn. The optional callback does not affect the assembled text. After a successful text response, `session.lastMemoryRecall` contains the message ID, take index and identifiers, text fingerprints and truncation flags for fitted lines still present in outgoing system messages. It holds no prompt copy. Only the last captured take is represented. Formatting, macros or provider conversion can prevent a literal match.
- `chat/memory/episodic.js` invalidates records derived from a rewritten tail. A failed retry restores affected records in the original store without overwriting unrelated edits. Correcting or deleting a milestone detaches matching chronicle mirrors from its source session. The source must own the same continuity, so a fork cannot edit its parent.
- `ui/memory-viewer.js` checks the active owner, session, continuity, tab and query revision before painting deferred results. Manual additions are available in one-to-one chats. Local text filtering does not request an embedding. **Find related** uses the configured service when available. The archive action uses complete eight-message batches. World edits use World persistence.
- Browser factories continue to receive live dependencies through `infrastructure/composition/`. The existing script order and portable runtime trees cover these changes. The manual topic is compiled from `docs/user/15-memory.md` by `scripts/build-html-handbook.py`. Preserve the existing topic ID so Pip search and links remain valid.

## Findings by surface

| Area | What changed | Next check |
| --- | --- | --- |
| Chat and Library | The composer stays at the bottom. Session, Memory and Meters stay visible. Secondary controls move into More on phones. Room and character queries are separate. | Check real phone keyboards, larger system fonts and long localized labels. |
| Character Studio | Mobile section picker, shorter action list and optional meter presets. | Make reusable character background even easier to distinguish from session memory. |
| Worlds | Library covers distinguish unillustrated Worlds. Title filtering and the existing recovery cards remain available. Resizing the toolbar cannot undo an immediate World Info tap. | Make the minimum playable setup clearer in the editor. |
| Virtual Humans | Blue action contrast, composer space and idle status improved. Dedicated help controls work by focus and touch. | Simplify first-run navigation and repeated persistent-life setup prompts. |
| Pip and manual | Composer width, action wrapping, readable status, searchable meter guidance. | Replace historical screenshots as their individual chapters are revised. |
| Multimedia and multiplayer | Compact navigation, stacked authoring controls and a focus jump for invite entry. | Test paid video generation and two-device play on real networks. |
| Settings, Personas, Labs and theme | Responsive headers, improved focus and shared secondary text. Duplicate alerts no longer pile up. | Add a custom-palette contrast check and verify assistive technology on devices. |

In Chromium, the same bundled Chat greeting had a 36 px tall transcript area at both phone sizes on the baseline. It measured 586 px at 390 × 844 and 310 px at 320 × 568 after the change. Desktop measured 655 px at 1366 × 850. These are rounded bounding boxes for `#messages-container` with the meter panel closed and the software keyboard absent. A visual check is separate from an end-to-end workflow test.

## Research and rationale

[RPG Status Bar & Bonds](https://github.com/tavern-rpg-suite/RPG-Status-Bar-Bonds) illustrates how roleplay extensions use presets and chat-specific state. The first-run choice here is manual. Separate the score from the remembered event and allow users to check a supporting excerpt when a model changes a score.

[SillyTavern’s summary controls](https://docs.sillytavern.app/extensions/summarize/) let users correct generated summaries. [Latitude’s context guide](https://help.voyage.io/faq/what-goes-into-the-context-sent-to-the-ai) explains why remembered material competes for limited prompt space. The local inspector distinguishes text search, retrieval and the notes included in the last captured request. A future recovery feature could retain user-controlled revision history.

The review used W3C guidance on [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) and [modal focus](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). Full accessibility conformance remains unverified.

## Regression checks

Use the repository browser runtime and isolated storage. The scripted provider exercises UI behavior and prompt assembly. It cannot establish the judgment of a live model.

```sh
node scratch/chat_meters_memory_browser_audit.js
node scratch/chat_session_isolation_browser_audit.js
node scratch/chat_release_browser_audit.js
node scratch/model_context_budget_browser_audit.js
node scratch/freaky_preset_browser_audit.js
node scratch/context_help_audit.js
node scratch/pip_knowledge_audit.cjs
python3 scratch/support_knowledge_audit.py
python3 scratch/multiplayer_integrated_ui_audit.py
node scripts/check-engine.js
node scripts/check-worlds-browser.js
python3 scripts/check-vh-ux.py --output "$(mktemp -d)"
```

For the Pip interaction check, use the disposable server in `scratch/vh2_browser_server.py` and its printed loopback port for `HORDE_SUPPORT_URL` when running `node scratch/support_browser_audit.cjs`. Keep the browser fixtures and screenshots outside portable runtime trees.
