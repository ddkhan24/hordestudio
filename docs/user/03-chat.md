# Chat and conversations

[← Manual contents](README.md)

## Conversation tools and timelines

The conversation view shows the active session and whether it shares memory with another session. Check **This session** or the number of linked sessions before pinning a memory. The reader can show a pinned entry for the current character and persona. Changing sessions switches that entry too.

Send a message with a clear action or question. Use Continue when you want the character to advance without a new player utterance. Reroll requests another answer and can incur another provider request. Inspect the conversation after a reroll so the story follows the version you intended.
Use the available message actions to edit or manage individual messages. Editing visible prose is not the same as correcting every memory or game-state value; inspect those separately if continuity has already changed.
Keep separate chats for alternate stories. New chats use **Fresh memory** by default. Choose **Copy memory from this chat** to take a snapshot of its memories into an independent chat, or **Share memory with this chat** to let both chats read and update the same memories. Both options start a separate transcript. Each chat saves its own persona.

Older chats that shared memories under the previous default are separated on reload. Memories with a recorded source return to that chat. The original shared collection remains in full backups, including unattributed entries.
A downloaded transcript preserves readable text. Use application backups for restorable library data. Before deleting a timeline, export what you want to retain.
Optional image mode appears only for a character whose image capability, provider and model are configured. A successful image attachment must contain actual decodable image output, not just a written image prompt.

![A bundled character conversation showing its authored opening greeting; no model reply was generated.](screens/chat-conversation.webp)

*A bundled character conversation showing its authored opening greeting; no model reply was generated.*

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
