# A first session worth continuing

**Horde Studio · Design review and roleplay research · 31 December 2026**

Let players try something before they have to understand the engine. A one-time, skippable welcome screen earns its place if it gets someone into a scene faster. A timed splash would cost every returning player an extra wait.

## Try the new build

**Five minutes, no AI generation required.** Open Chat Library → Start here if you already have a library. Pick Worlds and choose The Last Signal. Read the opening, then use Playtest. Type `go to Signal Box`, then `go to North Platform`. Exit to return to the draft. Save the World if you want to keep the template. Once you connect a model, ask the porter why the time matters. Listen for the difference between their answer and the narrator’s description.

**For a first conversation**, choose Virtual Humans → New human → Try an example. Change one of Mina’s habits. Choose how she texts and who starts the conversation. Pick the human-first option to supply the exact first line. A saved opening works without generation. A generated response needs a working provider and may cost money. Background life, posting, calls and photos can wait.

**For the advanced controls**, open Systems, Stats & Quests → Clock or Quests. In Settings, search for Default Text Model or the name of a provider and its API key label. On a phone, the section menu gives access to all eight Settings areas.

## What changed after testing

| Surface | What got in the way | What the build does |
| --- | --- | --- |
| First visit | The first decision was a provider choice. | Three illustrated paths, a library shortcut and an explicit model setup action. Direct manual links bypass the welcome dialog. |
| Virtual Humans | A new player had to navigate seven systems to create a person. | Identity, writing voice and first contact share the original form. The example fills blanks. Missing age, name and first text get inline guidance. The full sections remain available. |
| Worlds | A blank room gave no example of how to connect places, people and play. | Three editable scenes cover mystery, everyday life and adventure. Each creates two connected places, a person, a goal, a dialogue style, an opening and a narrator direction. Blank creation remains available. |
| Advanced editors | Small screens lost controls in Lore Book, Memory, Social and Video. Long rule and AI forms were difficult to navigate. | Responsive rows, compact controls, field shortcuts, clearer labels and section navigation. Character memory now identifies its cross-chat scope. |
| Settings | Eight mobile tabs competed for space. An empty provider could appear active. | The mobile picker exposes each section. Search jumps to fields. Provider shortcuts focus the right key or URL. Badges distinguish an entered value from a verified connection. |
| Background activity | The included person’s supporting cast tried to request a completion on reload with no cloud credentials. | Planning checks credentials before reserving a batch and again after the save. New installs of the starter person default to manual posting and no proactive, always-on or supporting-person planning. Existing preferences are preserved. |
| Visual identity | Plain covers made finished starter content look unfinished. | One original sheet supplies eight illustrations across the welcome screen, library, templates and Video Adventures. Settings has matching line icons. Custom banners take precedence. |

Connecting a model still takes judgment. A new user can build offline, but a provider name and model ID alone cannot guarantee a working reply. The next onboarding experiment should be a single optional test message showing the actual model, elapsed time, result and any cost warning. A failed test should retain the draft and focus the relevant field.

## Where roleplay still breaks

### 1. A real event can leave different memories

Imagine the player puts a green cup on a table. Jo sees it. Ren arrives later, after another character has moved it. The engine should know where the cup is. Jo should be able to point to the wrong table honestly. Ren should be able to say “I didn’t see it.” A narrator who silently gives both people the engine’s answer has broken the scene even if the map is correct.

Horde already has a strong starting point. The room engine checks containers and reachable objects. Worlds tracks introductions and sightings, social ties and past favors. Chat has session and persona boundaries, keyed replacements, and a last-reply view of selected notes. The remaining gap is a consistent way to explain **who witnessed an event, what they inferred and which later event corrected it** across play, conversations and summaries.

December’s [DualMem preprint](https://arxiv.org/abs/2612.06745) studies separate factual and persona-conditioned memory. [DREAM](https://arxiv.org/abs/2608.05170) connects events, beliefs and consequences over time. These are promising designs for experiments. Neither demonstrates that Horde needs a new database, a second model on every turn or an automatic rewrite of a person’s biography.

**Build first.** Reuse the committed event ID. Link a character’s observation to the event, witness, time and source. Store interpretations as private, revisable beliefs. A correction should supersede a belief while keeping its history. Require evidence before another character gets it. Reroll, edit, branch and deletion must invalidate only the affected descendants. Keep character-wide biography separate from session events and private World facts.

### 2. A retrieved memory can still be used badly

Chat’s Last reply view checks the assistant message ID and version and matches a fingerprint of each note. This is useful evidence about the prompt. It cannot prove what caused the model to write a sentence. Similarity can also favor yesterday’s answer to a question about today.

[MemConflict](https://arxiv.org/abs/2605.20926) distinguishes retrieval failures from failure to apply available evidence, including time-sensitive and conditional conflicts. [AI Dungeon’s context controls](https://help.voyage.io/how-do-i-manage-context) give players a way to inspect input. [SillyTavern World Info](https://docs.sillytavern.app/usage/core-concepts/worldinfo/) scopes lorebooks to characters, personas or chats and supports recursive activation.

**Next change.** Extend the existing inspection UI with a player-safe view of what was eligible, what fit, what was superseded and what was omitted for budget. Show exact sources and validity only in an authorized author view. Never leak another session, another player’s private notes or a hidden plot through exclusion reasons. Track answer correctness separately with test questions that have known answers.

### 3. A blocked action still needs a satisfying turn

If the door is locked and the input is “I try the handle and ask who’s inside,” resolve the handle and the question separately. A failed entry must leave the player outside. The unanswered part can still create a scene. The map and transcript should agree even if the provider times out.

Horde already has deterministic room actions, rule profiles, typed commands, scene outcomes, checks and practice bouts. TinyBrain can help identify uncertain intent. A fluent model should never receive the power to move an object through a locked door merely by describing it.

[CriticaLLM](https://arxiv.org/abs/2610.21525) tests a tabletop GM across exploration and combat with players. [Open Tabletop GM](https://github.com/Bobby-Gray/open-tabletop-gm) documents modular rules systems. Those are useful references for separating game phases. A project README describes its intended design. Reliability still needs testing.

**Next change.** Make the result of each clause available to the narrator as a short, filtered scene update. On a generation failure, show the committed action and keep the next input available. Preserve unresolved social dialogue for an optional retry without replaying a successful move, advancing the clock twice or deducting an item again. Ask for clarification only when two plausible interpretations change the outcome. Keep tactical turns opt-in.

### 4. A distinct voice comes from what a person wants

The narration layer already supports a world style, individual speech direction, recent speech and fallback rhythms. The new starters set an actual speech style. A fallback cadence alone cannot decide what someone avoids discussing. Repeating a verbal tic every turn creates a different kind of sameness.

**Example from The Last Signal.** The player asks why the train stopped. The porter has not been introduced.

> The porter turns a watch face down on the counter. “Eleven sixteen.” The second hand ticks against the wood. “That’s the time you tell them.”

The watch and reply are observable. The name, employer’s orders and hidden motive can wait. If the player asks a second time, the porter can change tactics. They should not repeat the time simply to sound distinctive.

[SillyTavern’s Author’s Note](https://docs.sillytavern.app/usage/core-concepts/authors-note/) makes instruction placement and frequency configurable. [Voice Under Revision](https://arxiv.org/abs/2604.22142) finds stylistic convergence in rewritten personal narratives. That study concerns rewriting, so applying its result to RPG prose is a hypothesis. [Long-horizon roleplay research](https://arxiv.org/abs/2611.07469) also investigates bounded revisions to memory, persona and per-turn prompting on an internal distribution.

**Next change.** Give each speaker two short contrasting examples, a current objective, a relationship-dependent register and something they will not volunteer. Keep narrator style separate. Compare first drafts with targeted corrections in blind readings. Leave correct lines untouched. Record any revealed private fact, invented player feeling, repeated sentence frame or unearned reconciliation.

### 5. Long play needs tests that reward dramatic consequences

[When Stories Evolve](https://arxiv.org/abs/2608.15654) measures continuation, canon consistency and meaningful story development separately. Its results caution against assuming that a larger model or more agents improve every dimension. [Lost in Stories](https://arxiv.org/abs/2603.05890) finds factual and temporal problems that often surface midway through long stories. [Narrative Commitment Preservation](https://arxiv.org/abs/2608.08160) tests whether earlier commitments survive later player interventions.

[REMP](https://aclanthology.org/2026.findings-emnlp.602/) organizes roleplay probes around relationship, emotion, memory and persona. [SENSE](https://arxiv.org/abs/2610.07666) explores path-aware emotional progression in branching visual novels. This suggests a practical check for Worlds. After a betrayal, does an NPC actually change their plan or the help they offer? A lower trust number alone is weak evidence of a meaningful consequence.

**Next change.** Put the same interrupted promise into two timelines. In one the player keeps it. In the other they publicly break it and apologize in private. Test what the witness knows after a scene change, a time jump and a reload. Judge consequences from actions and dialogue. Permit plausible forgiveness, reluctance or refusal. Do not hard-code one acceptable line.

## What I would build next

| Priority | Experiment | Proposed acceptance test |
| --- | --- | --- |
| 1 · Privacy and continuity | Link evidence to witnesses and later corrections. | No private fact crosses a fresh chat, hidden observer boundary or divergent timeline in the fixture set. Rewind restores the earlier evidence. |
| 2 · Playability | Resolve independent actions once and keep dialogue playable on failure. | A timeout, reroll or repeated click cannot duplicate movement, items or costs. Every valid local action returns control. |
| 3 · Voice and viewpoint | Compare small speaker examples against current direction using blinded transcripts. | Readers identify speakers above the current baseline. No unintroduced names, player thoughts or off-screen facts appear in the scripted cases. |
| 4 · Consequences | Follow one object, one favor and one public promise through a district. | Two branches cause distinguishable NPC decisions 20 turns later. Both survive reload and remain playable after a failed check. |
| 5 · First session | Watch newcomers set up a character and run a first World without coaching. | Measure completion, time to first meaningful action, wrong turns and recovery. Ask what will be saved before they press Playtest. |

**Proposed model trial.** Use identical inputs with two providers or models and record the exact routed model. Start with short 12-turn checks and repeat the hard cases over 50 turns in Cedar Station, Linnet Reach and one new blank World. Fork after a promise. Reload in the middle. Introduce a contradictory rumor and an unreachable object. Include long dialogue that should cause no mechanical action. Report contradictions, invalid commits, lost turns, viewpoint leaks, speaker recognition, time to first response and cost separately. These are proposed experiments. No live model score is claimed here.

## How this build was checked

- Clean browser profiles with isolated storage and intercepted provider requests. The guides ran at 1366 × 850, 390 × 844 and 320 × 568 CSS pixels. These are Chromium viewport tests, with touch enabled at mobile sizes.
- Desktop and narrow-screen coverage included eight Character Studio tabs, fifteen World Studio tabs, nine Virtual Human tabs, eight Settings sections and seven additional editor or dialog surfaces. This is a screen and interaction audit. It does not certify every possible setting combination or a physical iOS or Android device.
- The guided test enters an authored first message, edits the person’s name through the regular form, reloads, builds a World, renames a destination, walks there and back, exits the preview and checks the saved template. It verifies all eight text-provider shortcuts. The desktop test also exercises the two alternative starters and blank creation.
- All 167 engine suites, 39 Worlds browser suites and 15 Virtual Human UX suites passed. The additional Chat, memory isolation, handbook and Pip checks passed on fixtures. The portable archive passed the package verifier and a separate guided playthrough after extraction. No paid model generation or live provider quality comparison was performed for this review.

**Evidence in the repository.** See `worlds/player-view.js`, `worlds/narration.js`, `worlds/npc-social.js`, `worlds/app/scene-controls.js`, `worlds/app/turn/resolved-intent-drafts.js`, `chat/memory/continuity.js`, `ui/memory-viewer.js`, `virtual_humans/engine/companion-agency.js` and `scratch/studio_onboarding_browser_audit.js`. Research links point to primary papers, product documentation or project descriptions. Preprints and benchmark results inform the proposed tests. They are not measurements of this build.
