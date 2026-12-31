# TinyBrain 3 and World actions

## Play with automatic actions

TinyBrain 3 reads short English actions on your device. Worlds checks each step against the exits, objects and clothing you can actually use. Your selected narrator can describe the result after the game saves it.

1. On a fresh setup, **TinyBrain · Assist** appears beside **Wait 5 min**. Select it to change modes or turn it off. If you already use another Labs runtime, select **TinyBrain 3 · Preview**, check **Enable Labs** and **Worlds**, choose **Assist with clear actions**, and save. The local model loads on first use.
2. For a practice run, open **Cedar Station** on a new timeline. In **Session Setup**, turn on optional room action narration if you want the DM to add prose. Leave it off to play with engine descriptions alone.
3. In **Character**, open **Outfit** and save “white shirt, jeans and boots”. Start on the **Rain Platform**. Try the lines below in order. Check the room name, clock, outfit and inventory after each line.

In a World that explicitly disables local commands, the shortcut reads **DM only**. An author can switch on **Resolve exact commands locally** in World Studio. If the local model is unavailable, the original draft continues to the DM. A trip that needs both a lock change and movement also goes through the World interpreter as one request.

### A walk through Cedar Station

1. “I take off my shirt and walk into the Lobby.” You should reach the Lobby wearing jeans and boots. A text-only garment can be worn again. It has no stats, price or map position. Removing an equipped inventory shirt keeps it in your pack and ends its equipment bonus.
2. “I pick up the blue mug and put it on the worktable.” Check the worktable. The mug should be there, with no extra copy in your pack.
3. “I put my shirt back on and take the stairs up.” You should reach the Landing wearing the shirt again.
4. “I go downstairs, then pick up the blue mug and inspect it.” You should return to the Lobby, see the mug in your pack and get a description. Here “it” means the mug you just named.
5. “I set the blue mug on the worktable and head outside.” On the Rain Platform, reload the game. Return to the Lobby to check the mug. In a living World someone else can move it while you are away.

## When Worlds asks you to choose

Use one destination per step. Name an adjacent room or a clear direction. “I head to the Lobby or the Service Yard” asks for a choice. “I go east to the Lobby” conflicts with the platform map, where east leads to the Service Yard. Choose the exit in World Info or edit the line. **Send as story** hands the text to the regular DM, which can interpret it differently.

A linked action can have two or three steps. Travel, clothing, pickup and placement can be combined. Put an inspection or look around last. Use “it” for an item just picked up or a garment just removed in this line. Avoid using “it” for a thing mentioned several turns back. Choose paid exits separately. Use the usual controls for checks, combat, waiting, decisions and door operations.

If a step fails, Worlds explains which step stopped the sequence and keeps your draft. None of its steps are saved. For example, try putting the mug in a closed cabinet after picking it up. The mug stays where it started. Open the cabinet first or give a different instruction. If you want to stop at the locked door even when you cannot enter, send the walk and entry as separate turns.

## Choose a mode

**Observe only** compares predictions in the background. **Review each suggestion** lets you approve a proposed action or choose **Try 2 steps** or **Try 3 steps**. Editing the draft cancels a pending suggestion. **Assist with clear actions** runs short, high-confidence first-person actions automatically. Exact commands and room buttons continue to work in all three modes. A changed room or timeline invalidates an old suggestion.

The model can get a sentence wrong. It sometimes asks you to clarify ordinary prose, especially a change of mind. Dialogue, long or unsupported input, and unavailable local inference can still reach the regular storyteller. Use the room buttons when a particular outcome matters. Optional narration cannot reverse a saved action.

In **Labs → Recent interpretations**, **Matched** means the model agreed with an existing command. **Grounded** means it found a target where no direct command matched. **Applied** means the engine accepted the action or inspection. **Blocked** means a rule or save stopped it. **Unbound** means it lacked a safe interpretation. **Abstained** means no usable intent was supplied. A score is an estimate even if it rounds to 100%.

Only the latest 20 diagnostic entries are kept in this window. They contain labels and timings without your input text. Reloading clears them. Chat, Virtual Humans, Pip and the builders have separate observation switches. They cannot execute TinyBrain 3 actions. Ordinary chat, saves and narration continue to use your configured storage and providers.
