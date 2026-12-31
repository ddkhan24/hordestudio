# NPC relationships, favors and competing goals

[← World gameplay and simulation](09-world-gameplay.md)

## Try a two-minute scene

Enter **The Shattered Crown of Aldenmere** on a new timeline. Begin in **Emberwick Village Square** and type `wait 1 minute`. A merchant and a stablehand both want the Last Ferry Token. Watch what they do before deciding whether to intervene.

Open **Room actions**. Under **Last Ferry Token**, choose **Ask** beside one of the two people. Check the draft in the message box and send it. Try asking the other person too. The two have different reasons for wanting the token. Choosing Ask costs no time and preserves text you already typed. Sending the question uses your selected text model and can advance time.

To change the outcome, start a second timeline and wait one minute again. This time, type `take the Last Ferry Token` before anyone picks it up. Check your inventory and wait again. Someone can still want the token while you carry it. They must find another way forward.

## What other people remember

People remember events from their own point of view. The person beside you can see you put down a book. Someone asleep or in a different room misses that action. A sound can travel farther if the author has set up a rule for it. In Linnet Reach, a distant bell might mean a tide warning to a listener who has no idea who rang it.

Try telling the lamplighter “The Flood Ledger is in Dispatch House.” Ask where it is and whether she saw it herself. Then say “I was wrong. The Flood Ledger is in the Registry Room.” Ask again. She can revise what you told her without the book moving or anyone else learning its location. A report that conflicts with something she saw can make her doubt her last sighting.

If you just mentioned one document, try “Actually, I was wrong. It’s in the Registry Room.” Then ask “Where’s the ledger now?” or “How do you know?” If you mentioned two objects or came back later, name the document again. Each listener needs to hear the correction. Short, direct English statements work best. Questions and complicated sentences can remain dialogue.

When reading a document to yourself, try “I read the ledger. Am I missing something?” To involve someone else, say who you ask and put the question in quotes.

To inspect the evidence while testing, open the NPC’s **Personal knowledge** in Director. It can reveal details your character has yet to discover.

A person can offer to listen, refuse, repay a favor or miss an appointment. Trust changes what they do next. Someone who was turned away may look for a friend where they last met. A locked route can stop a visit. Someone who arrives late can miss a conversation.

Ask a nearby person, “Do you owe anyone a favor?” or “Who helped you?” Use the name or description you see in **People**. For example, in Bramble & Pike you can ask the man with the lanyards about the booking card. A witness can recall seeing an argument without knowing what either participant privately wanted.

**Look around** leaves the clock alone. Use **Wait** or another timed action to let people make their next move. One-minute waits make it easier to see individual steps. A longer wait gives others time to act while you are away. The simulation advances with World time. You can close the app and resume the same timeline later.

## Ask someone to come along or do a favor

Try this in a World with **Living World** and **Inventory** enabled, a mapped House and Kitchen, a single loose Blue Mug in the Kitchen, and Ivy by your side. Use a DM that supports linked actions. Replace these names with the names in your own World.

1. Ask “Ivy, will you come with me?” If she agrees and the DM records the agreement, **People** shows **In your party**. Travel through a connected exit. She must be able to use the route too.
2. In the House, ask “Ivy, could you bring me the Blue Mug from the Kitchen? I'll wait here.” Give her a chance to answer. She learns the pickup name from this exchange. She still needs to know the route. **Agreed to bring** in **People** means there is a recorded task. A spoken promise alone can be missing the action data the game needs.
3. Wait a few minutes. For a two-minute walk to the Hall and one more minute to the Kitchen, allow eight minutes in total. The trip takes three minutes each way, with another minute each for pickup and handoff. A companion on this errand leaves the party temporarily and rejoins on delivery.
4. Try leaving before she returns. She brings the object back to the room where you asked and waits there. Go back, advance time and check **Inventory**. Only an actual handoff changes **People** to **Delivered**.

You can ask another person to do a different job at the same time. A locked door, a moved object or a shift starting soon can delay a favor. The courier can try again if the route opens or the object becomes available. A clock change alone cannot deliver an item.

Start with one unambiguous item and a single named pickup room. Use the exact names. A private possession, quest item, stack or item inside a container needs a separate interaction. More general promises can become personal goals. They need suitable actions and completion conditions to make progress.

## Give someone a routine without writing a timetable

For a home routine, enable **Living World** and NPC needs. Give the NPC a home and leave their schedule empty. Connect a single Bedroom and a single Kitchen to the home and set the home as their parent location. Include connecting halls under the same home. Mark private or secret rooms explicitly. A custom resident plan takes priority. An NPC with no needs, schedule, goal or other motivation may stay put.

When the rest meter reaches 70, the resident can walk to the Bedroom and sleep for four game hours. When hunger reaches 65, they can visit the Kitchen. Eating requires an actual supply marked for NPC consumption with a hunger effect. If the shelf is empty, the need stays unmet. For specific shifts and places, use **NPC Schedules**.

## Find a disagreement in each starter World

In **Aldenmere**, begin in Emberwick Village Square. A merchant needs the Last Ferry Token to get a sample to market. A stablehand has a message to send.

In **Bellwether, 2005**, try **Suburban Parent** at 102 Juniper Lane. Who needs the last minutes on the Prepaid Phone Card more, the person hoping to reach a roofer or the one trying to get a ride to school?

In **Vaelora**, choose **Heir of Stagwatch** at Stagwatch Manor. The Last Waiver Seal can go on a rent petition or an audit petition. Check which one holds it.

In **Cedar Station**, go east from Rain Platform to the Service Yard. The porter and cyclist need the Canvas Rain Cover for different loads. The journey takes two minutes, so you may find the cover has already changed hands.

In **Linnet Reach**, look for the Spare Oil Flask in Lamplighter Nook, north of Pump Walk. The clinic steps and the service lamp both need light. The district investigation has its own two endings.

In **Policy Panic at Bramble & Pike**, try **Hungry Sales Agent** in the Main Bullpen. Wait a minute at a time and watch the Projector Booking Card. A third person may offer to listen after the argument. Ask the witness what they saw.

## If the room seems quiet

Open a new timeline to repeat an opening dispute. A dispute can happen while you are elsewhere, and the same object only triggers it once per timeline. Check that **Living World**, **Relationships** and **Inventory** are enabled. If you are looking for the Ask buttons, both you and a participant need to be back in the room where you witnessed the exchange. Otherwise type a question to someone you can reach.

The **Director** view can spoil the story. To debug a character, expand **Director notes & controls** and look for **Social plans and memories**. This shows private plans, recent experiences and favors. A plan can fail. Use the actual inventory or location to check who has an object.
