# Memory and continuity

[← Manual contents](README.md)

## Memory, HUD meters and group rooms


**Set up meters.** In a one-to-one chat, choose **Meters**. If the panel is already set up, choose **Edit meters**. In Character Studio, open **HUD & Meters**. Choose Relationship for Trust, Closeness and Tension, Mystery for Suspicion and Evidence, or Survival for Health, Stamina and Supplies. A set adds missing meters and leaves existing ones in place. You can combine sets or add custom meters up to a total of eight.

**Give each meter a rule.** Set the range, starting value, color and update guidance. Keep the ID stable so saved values stay connected. A useful Trust rule is “Increase when someone keeps a difficult promise. A compliment alone changes nothing.” Use **Save & open chat**. Each chat starts with its own values, including chats that share memories. These indicators track the conversation. Worlds manages its own rules.

**Choose who updates them.** Manual only lets you use the plus and minus buttons when manual adjustment is enabled. Chat model requests an update with the normal reply. A changed score needs an excerpt from the exchange. Open **Why it changed** to inspect that excerpt for the latest change. Check the interpretation yourself. Labs needs a compatible local model. If the model returns no usable update, the conversation can continue. Switching between new versions of the latest reply also switches its saved meter values.

**Keep a fact.** Open **Memory** in a one-to-one chat. Check the chat name and sharing label. Choose **+ Add**, select Fact, Relationship, Open thread or Current state, then write one specific note. For example, “Mara promised to bring the spare key to the ferry on Friday.” Leave **Pin for recall** checked for important details and choose **Save memory**. Pinning raises priority within the available context. Keep permanent character details in Character Studio.

**See what went into a reply.** When available, **Last reply** shows unchanged notes found in the outgoing system messages for the latest answer. A long note may be cut short. This view covers saved notes that still match, excluding the transcript and character background. It cannot tell you whether the model followed a note.

**Check a memory.** Typing filters locally. **Pinned only** narrows the list. **Find related** can send your search phrase to the configured embedding service. **Edit** corrects a note and **Delete** removes it after confirmation. The original transcript remains available and can still influence replies. **Background** shows authored material. **Archive messages** asks the memory model to process complete batches of eight messages.

**Choose what carries over.** Use the selector next to **New chat**, under **More** on smaller screens. **Fresh memory** starts empty. **Copy memory from this chat** takes an independent snapshot. **Share memory with this chat** links the chats, so later changes and deletions affect both. For alternate stories, use Fresh or Copy. Check the sharing label before editing.

Group Rooms combine a cast under shared room settings. Create a room from the library's room view, add the participating characters and confirm the room's shared model. Keep names and voices distinct. Use the room's session controls for alternate histories.
Begin with two characters and one simple scene; expand only when turn order and identity remain clear.

![Character memory controls and continuity options.](screens/character-memory.webp)

*Character memory controls and continuity options.*

## Relationships, emotions and memory


Live human → Inspector exposes author-only needs, decisions, emotional state and remembered evidence. Internal state is not automatically player knowledge. A character can privately hold an impression without having stated it in Chat.
Inspect connection, emotions & history when a relationship or reply seems inconsistent. Check the selected persona and life first. A different persona has a different conversational relationship within the same shared life.
Relationship pace and personal boundaries control progression; experience and memory connect events to continuity. Use concrete authored expectations and inspect evidence instead of treating a single numerical value as a complete explanation of the person.
Conversation emotions affect expression alongside the template's voice. If a reply feels abrupt, inspect current activity, attention and recent evidence before changing the entire personality.
Inspector is useful for debugging and authoring, but avoid feeding private state back as if the player had learned it naturally. In a story, let disclosed information come through actual conversation and observed events. Export a full life before major recovery changes; VH2 timeline rewinds are not currently supported through this workspace.

## Map, ledger, memory and state inspection


Map shows the locations and routes relevant to play. A reachable route must exist in authored/canonical state; asking the narrator to teleport does not create a legitimate exit. Check locked routes and travel requirements in the relevant records.
The persistent ledger summarizes World continuity. Inventory, quests, stats, NPC state and consequence records are structured alongside readable narration. Use the status tabs and inspection tools to distinguish a remembered statement from an enforced rule.
More > Memory opens World vector memories when configured. More > Summarize reduces readable history/context through the selected model. A summary is useful context, not a substitute for the playable save or a transcript archive.
Inspect state after a surprising outcome before correcting it. Identify the specific location, item, stat, quest or NPC fact that is wrong. World Audit checks authored consistency; a current timeline correction addresses played state.
When reporting a bug, include the timeline, action, expected change, actual HUD/record result and model/provider. A readable transcript alone can omit the structured record that explains the failure.
