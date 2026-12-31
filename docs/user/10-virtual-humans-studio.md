# Virtual Humans Studio

[← Manual contents](README.md)

Virtual Humans Studio is the **authoring** area for a person: identity, voice, starting relationships and a starting world. The human’s saved template is distinct from a running Virtual Humans 2 life. The current sidebar calls this workspace **Virtual Humans 2.0**.

## Understand the person and the life


A Virtual Human has an authored character and an evolving life. Edit human defines identity, psychology, relationship starting context, expression and the starting world. Live human controls a particular persistent timeline: current location, routine, people, possessions, media, memory and events.
Start with identity and one working text connection. You can chat before starting a persistent life. You do not need supporting people, a job, a full week of appointments, Maps, photos or video to begin.
When a life exists, its state influences availability and conversation. A sleeping or occupied character may defer a reply intentionally. System health and character availability are different checks: a healthy service can show a character who is currently unavailable.
Different player personas maintain their own conversations and relationship histories inside the shared life. An imported full life is a separate restored copy. Editing the template does not automatically rewrite all prior lives.
Think of the template as the starting dossier and the timeline as what happened after that start. Read save receipts carefully to see which destination was updated.

![Virtual Humans 2.0 library and entry point.](screens/virtual-humans-library.webp)

*Virtual Humans 2.0 library and entry point.*

## Create a human with Quick setup

1. Choose Virtual Humans → New human. In Identity, enter a name, an adult age from 18 to 120 and a sentence about their personality. A concrete habit and a contradiction give you a useful first draft. Pronouns are optional.
2. To use a sample instead, start with empty fields and select Try an example. Mina works nights at a radio station. Change her name or rewrite her habits to make the character your own.
3. Once you have a valid name, adult age and personality, select **Skip to opening** to start sooner. Choose Voice to customize how they write and how you meet. You can leave either field blank. Spoken audio lives in Appearance, photos & voice.
4. In Opening, choose who starts. If the human sends the first message, write the exact text. It appears once in a new conversation. The player can also start.
5. Save human keeps the profile. Save & open chat opens a conversation. A model is required for AI replies. Open **Life, photos and advanced options** when you want to add a full history, life schedule, speech or image generation.

New copies of the included example start with proactive messages, automatic social posting, supporting-person planning and always-on mode switched off. Existing templates keep their settings.

![The three creation steps and optional full editor.](screens/human-quick-setup.png)

## First conversation: the shortest setup


1. Open Virtual Humans 2.0. Select the included Aslyn Jonas to explore a complete authored example, or choose New human to create your own.
2. Open Edit human → Identity & history. Enter a name, age, personality and a short background. Use a fictional adult example with a clear occupation or interest. Photos are optional.
3. Open Conversation & expression. Describe how they write and add one brief example exchange. Keep the voice natural and consistent.
4. Open Models & providers. Select the text provider whose credentials you configured in Settings, then choose a conversation model. Confirm the effective model, not just the catalog selection.
5. Choose Save human. Read the save status. Open Chat and send a small greeting such as "Hi Maya - how is the museum restoration going?"
6. Confirm that a real reply arrives before adding life simulation. If it fails, check the provider, exact model ID and reply details. Do not solve a connection failure by filling every optional character field.
This route creates a usable conversation without starting background life or submitting image/video work.

**Example**

Beginner dossier:
Maya Chen, 29, museum conservator. Patient and observant, quietly funny. Recently moved to a coastal town. Writes short thoughtful messages and admits uncertainty. The player is a new acquaintance.

![The Virtual Human Studio system map.](screens/virtual-human-studio.webp)

*The Virtual Human Studio system map.*

## Identity, appearance and history


Edit human → Identity & history describes who the person is. Use name, pronouns and age consistently. Occupation and social world explain the pressures and opportunities that shape everyday conversation.
Write personality as concrete behavior. "Careful and skeptical; asks for evidence before agreeing" is easier to enact than a stack of abstract adjectives. Behavior examples can show how the same trait changes under stress, with strangers or among friends.
Background explains meaningful history. Avoid declaring that the human has already shared experiences with the player unless that is an intentional starting relationship. Appearance should describe stable visual traits; do not pack the whole personality into the photo prompt.
The interface also exposes appearance and body/access settings in the relevant identity/media controls. Review their help and boundaries deliberately rather than accepting generated assumptions.
Relevant fields have a ? help control and character counts. Oversized pasted text stays in the editor and blocks saving with the field name and limit. Shorten that field; do not assume it was silently clipped. Very long profiles may also exceed later provider context budgets even when the editor can save them.

**Example**

Personality: Maya notices small inconsistencies and asks one precise follow-up. She is warm with familiar people but needs time to trust strangers. Under stress, she becomes terse rather than theatrical.

![Identity and history editing for the bundled Aslyn example.](screens/virtual-human-identity.webp)

*Identity and history editing for the bundled Aslyn example.*

## Psychology and starting relationship


Edit human → Psychology & relationship contains values, contradictions, vulnerabilities, habits, private life and relationship style. Give each field a different job. Values explain priorities; contradictions create tension; habits describe recurring choices.
Starting scenario and initial motive explain why contact makes sense now. Player knowledge defines what they actually know about the selected player. Avoid omniscient knowledge of the player's private thoughts or real-world identity.
Set prior contact and relationship context to match your story. For a first meeting, choose the never-spoken/new-acquaintance path and write only facts they could know. Existing friendship requires a concise authored history, not a claim that unrelated stored chats happened.
Relationship style and boundaries guide expression. Live relationship pace and current emotional state belong to the selected running life. A change in the template is not a promise of an immediate specific autonomous event.
Use fewer strong details rather than contradictory instructions. Test the voice through several situations before adding more psychology. Strange, solitary or fictional characters can have sparse social lives; a full modern lifestyle is optional.

**Example**

Values: Preserve objects and tell the truth about their provenance.
Contradiction: She dislikes status games but wants her work recognized.
Initial motive: Find a reliable outside perspective on the museum catalogue.

## Conversation, expression and opening messages


Edit human → Conversation & expression controls writing voice, conversational habits, example exchanges and habits to avoid. Describe vocabulary, punctuation, message length and cadence in terms you can observe.
Keep sample exchanges short. They demonstrate voice, not completed shared history. Avoid samples that force a romantic relationship or a specific reply regardless of the actual context.
Choose who starts the conversation. If the human starts, write the opening message; an empty opening in that mode blocks saving. Choose the player-starts option when you want to initiate naturally.
A specialized chat-style drafting tool can propose style fields and voice details for review. Check its output against the person before applying it. The character model remains separate from any model you choose for drafting.
Live emotions, attention and memory can change how the authored voice appears in a particular moment. If every reply sounds identical, reduce repetitive examples and avoid directing the model to repeat a signature phrase each time. If it becomes overly verbose, specify brief messages and test with a simple exchange.

**Example**

Player: Was the delivery useful?
Maya: yes. one frame was mislabeled, though.
Player: Another mystery?
Maya: a very small one. my favourite kind.

## Use AI drafts without losing control


Use the AI draft action beside one field when you want a targeted suggestion. Page-level drafting starts with no fields selected. Select exactly the fields you want, enter your direction and review the displayed request count before generating.
Each selected field makes a separate small text request. The tool does not generate the whole human or their world in one response. Credentials, numeric controls and actual media generation remain explicit settings/actions.
Review the proposed text. Edit it, select only the results to keep, and choose Apply selected drafts to editor. Applying copies text into the editor; it does not finish saving. Choose Save changes and close or the main Save human / Save changes action.
Stop generating preserves finished results in the open review window. Retry only the failed field after resolving its error. Closing the review window discards results that have not been copied to the editor.
For life sections, use Review completed sections or Retry missing sections after interruption. Finished sections are retained while the dialog remains open. Read dependency warnings: a room must link to a place, and a routine needs an actual destination.

**Example**

A focused drafting request:
Draft only Personality and Behavior examples. Preserve Maya's museum job and reserved voice. Show curiosity through precise questions. Do not invent a shared past with the player.

![Model and provider configuration in Virtual Humans Studio.](screens/virtual-human-models.webp)

*Model and provider configuration in Virtual Humans Studio.*

## Build a small starting world


Open Edit human → World & autonomous life. The starting-world cards lead to Places & rooms, Wardrobe & presets, People, Routine & goals, Identity references and Models & providers.
For a first life, add one home, one regular destination and a small activity set. Keep place names stable. Add one supporting person only if they matter to the character. You can leave optional social and media systems empty.
Use Start manually to author details yourself, or Generate a section to request one focused draft. AI helpers show their section request count. Places, people, clothing and routine are separate choices; generation never requires a full cast and schedule.
Check schedule timing and run Audit VH before starting. Resolve overlaps or insufficient travel gaps. A valid character can still have intentionally sparse setup; an audit helps distinguish an empty optional system from a broken dependency.
The starting world is used when creating a persistent life. Once a life is running, edit its routine and places in Live human. Saving a changed template alone will not relocate the current life or rewrite its history.

**Example**

Minimal world:
Home: Harbour apartment.
Destination: Town museum.
Optional social place: Corner cafe.
Activities: Read restoration notes; walk along the harbour.
Supporting person: Jo Patel, museum coordinator.

![Starting world and autonomous life authoring.](screens/virtual-human-life.webp)

*Starting world and autonomous life authoring.*
