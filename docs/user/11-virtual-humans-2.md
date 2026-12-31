# Virtual Humans 2

[← Manual contents](README.md)

Virtual Humans 2 is the **running life**: conversation, location, routines, needs, supporting people, social presence and recorded history. Changes to a template do not rewrite an existing life. This is separate from World campaigns.

## Start the persistent life and verify it


1. Save the authored person and confirm the text connection works in Chat.
2. Open Live human. Before a timeline starts, this page explains the difference between the saved character and persistent state. Choose Review starting world to inspect its setup.
3. Review routine, people, places and generation permissions. Choose Start persistent life when you are ready. Starting can use the configured text provider and enabled allowance.
4. In Overview, confirm that a persistent timeline exists and inspect its current activity, location and service health. Open Routine & goals and Places to confirm the authored setup arrived.
5. Return to Chat. The status shows the character's availability. Try one message when they have free attention. If no reply arrives, inspect the waiting reason before changing identity fields.
6. Pause the life when making major repairs or when you want to prevent further background activity. Resume after checking the saved changes.
The local launcher/service must remain running for local background simulation. Closing the computer does not leave a hidden local simulation running. Catch-up can resume when the service returns.

![The Life page before a persistent timeline is started.](screens/virtual-humans-2-overview.webp)

*The Life page before a persistent timeline is started.*

## Call a Virtual Human

Open a conversation, then use **••• → Call**. The human needs a working conversation model and, for a persistent life, a running timeline and time to answer. Calls have their own replies even when automatic text replies are off. You can type what you say or use the optional recording controls. Each reply appears in the transcript. **End call** stops playback.

### Choose an ElevenLabs voice

1. Launch Horde Studio locally and open **••• → Call voice**. You can also use **Edit human → Appearance, photos & voice → Set up call voice**.
2. Select **ElevenLabs**. Open **ElevenLabs key**, paste your key and select **Save key on device**. The launcher stores the key in its device credential file. You can instead set `ELEVENLABS_API_KEY` before startup. A saved key takes precedence. **Remove saved key** returns to the environment setting if present.
3. Choose **Flash v2.5** for fast replies, **Multilingual v2** for conversational speech or **Eleven v3** for expressive delivery. Select **Load voices** and pick one, or paste a voice ID. You can request another page with **Load more**.
4. Enter a short line under **Try the call voice**, press **Test voice**, then choose **Save call voice**. Repeat for other humans as desired. The choice belongs to this human in this browser. To undo it, select **Use this human’s speech settings** and save.

### Design a voice from words

Expand **Design a new voice** and give a 20–1,000 character description. Try “A warm, slightly husky adult voice with a light Dublin accent. Quick and dry when telling a joke, quieter at the end of a sentence.” Use a 100–1,000 character script or leave the sample blank. Keep private details out of this prompt.

Choose **Generate previews**, listen to the alternatives, select one, and enter a name. **Create voice in ElevenLabs** adds that voice to the account and uses a library slot. Click **Save call voice** to assign it. Closing the dialog or changing the call voice leaves an already created library voice in place.

### Speak or type

With ElevenLabs selected, press **Record**, allow microphone access, then **Stop**. The recording limit is one minute or 2 MB. **Discard** clears the recording locally. **Transcribe** sends it to ElevenLabs and fills in an editable draft. Check it before you press **Send**. The microphone does not stay open between turns. If your browser cannot record, use the text box.

Speech, design previews and transcription may use credits. Your conversation provider still generates the dialogue. ElevenLabs receives the text being spoken, submitted design and sample requests, and recordings you choose to transcribe. The call setting leaves voice notes and normal text chat unchanged.

If audio is blocked, press play or **Skip audio**. If **No TTS** is selected in Settings, calls are text only. If you receive an error, check key permissions, credits, model access and the selected voice ID. If voice creation times out, refresh the library before trying again to avoid creating another voice. Check **Life settings** for a paused, busy or disconnected human.

## Read the life overview and reply status

Open **Social** from a conversation to see posts, photos and clips. On a wide screen the contact panel has shortcuts to shared media. On a phone the **+** beside the composer opens additional message options. **Life status** shows the running state of this timeline.

Live human → Overview is the first place to inspect what is happening now. The current activity and place describe simulation state; system health describes whether the service and connections are working.
In Chat, Life status shows waiting reasons and controls such as Pause/Resume, activity editing and access to restart. A busy commitment can allow attention breaks; private time and sleep can defer a response. This is different from an HTTP error or missing model.
If a reply is delayed, check in order: Is the life paused? Is the character sleeping or in private time? Is a commitment occupying the day? Is the provider configured? Does Reply details show a failed request? Repair the specific cause instead of restarting immediately.
Use Text usage & reply attempts to inspect foreground and background requests. Provider-reported token usage appears when available; an unavailable report is not a zero-cost report.
The app no longer enforces daily text-request caps, including older saved shared caps. Provider billing, credits and rate limits still apply. Automatic posts and adviser reviews can make text requests while enabled.

## Routines: commitments versus activities


Open Live human → Routine & goals. A recurring commitment reserves time, such as work from 09:00 to 17:00. An everyday activity is an option the person may choose during an opportunity window; its actual duration is a separate value.
1. Add commitment for a fixed obligation. Set its days, start/end, place and relevant availability. Leave free periods between obligations and enough time to travel.
2. Add activity for a flexible action. Define when it may be chosen, how long it lasts, and the place or conditions it requires. Do not set a meal to occupy the whole day when you mean a short opportunity.
3. Review Now and the schedule timing message. Use Fix schedule conflicts to inspect overlaps and travel gaps. Save through the relevant dialog/action and verify the displayed activity.
4. Add goals or plans only when they have a clear target and fit the calendar. Shared plans and trips can constrain the same clock.
For debugging, start with an empty schedule or one commitment. Add the next rule after seeing the first behave as expected. Routine expresses possibility and pressure; it does not guarantee the model will narrate a particular scene.

**Example**

Commitment: Museum shift, weekdays 09:00-17:00, Town museum.
Activity: Read restoration notes, opportunity 18:00-21:00, duration 30 minutes, home.
Keep a gap for the journey home and leave time for sleep.

## Hands-on: add a museum work commitment


Use this form after creating Town museum in Places. Open Live human → Routine & goals > Add commitment. The form uses the character's local time and affects future choices, not past events.
Enter Museum shift in Name. Select Monday through Friday. Set From to 09:00 and Until to 17:00, carefully checking AM/PM where the browser uses a twelve-hour clock. Read the duration statement: this should occupy 480 minutes, or eight hours.
Set Conversation availability to Busy - occasional phone checks if Maya can answer during breaks. Available to chat permits attention; Private - no phone checks defers it; Asleep - wait until awake represents sleep. Choose Town museum in Place rather than accepting the default home.
Choose Save commitment. Confirm the commitment appears in the routine and run the schedule check. Leave time for the journey and evening needs. Add a separate short Everyday activity for reading; do not reserve the full 18:00-21:00 window as three hours of mandatory reading.
If Maya stops replying all day, return to this form and inspect time, duration and availability before restarting the life.

## Places, rooms and local time


Open Live human → Places. Add place for a location such as home, museum or cafe. Open place & rooms to define interiors. A room is inside a place; it is not a second city-level location.
Give each place a stable name and type. Add meaningful details for activity and photo continuity. Configure the residence and local-time settings in the relevant advanced/world setup controls. Check geography before expecting live weather or realistic routes.
A fictional place can work without map coordinates. The interface may show Coordinates not set; this does not mean the character's identity failed. Use authored travel estimates or an offline world pack when real Maps is unnecessary.
For photo continuity, describe the room's distinguishing features and link approved references. A location can have geographic data without a dedicated visual reference; map discovery does not automatically produce room art.
To remove a place, first change any current-location, journey, routine, residence or active-rule dependencies. Remove place cannot erase a location still required by the life. Removal keeps recorded history and archives linked references. Do not delete the current home to fix a route error.

**Example**

Place: Harbour apartment (home).
Room: Work corner - a narrow oak desk, green task lamp and framed harbour map.
Room: Living room - navy sofa, pale walls, books on conservation.

## Maps, travel and transport


Open Live human → Providers, feeds & events > Set up Maps when you want geographic grounding. Configure the chosen provider, then search a saved place and review the match. Do not accept the first similarly named venue without checking its address and coordinates.
Automatic live routes is a separate switch. Off uses authored travel estimates; manual Maps searches can still work. Turning it off stops future automatic submissions. The UI displays calls and local limits shared across lives for each provider.
Places and advanced transport controls hold saved routes and scheduled services. A route must connect actual saved places. Review journey timing, arrival location and commitments after changing it.
Air travel - no key needed estimates a simulated journey using open geography. Its label is not a confirmed commercial booking or live flight status. Optional flight-provider connections add their own setup requirements.
Trips, overnight visits and temporary stays affect the active life. Review travel disruption recovery when a journey or destination becomes invalid. Start with a home-to-work route before adding airports, recurring transport or long vacations.

## Supporting people and independent lives


Open Live human → People. Add person creates an authored supporting relationship. Define name, role, background, relationship and a meaningful location. A name in the social circle alone does not make that person an active simulated participant.
The page shows participation status. People with established residence and position are prepared automatically; explicit roommates start at the shared home. Others may show Needs location - not yet participating. Open person or Life & location and resolve that setup before expecting visits.
Use Prepare existing people after inspecting saved people and places. Draft people's routines with AI can propose independent schedules, but you must review destinations and timing. Keep their rules consistent with their occupation and the main human's world.
Meeting new people and Social connections govern opportunities and progression. Visits, contact and romantic development depend on the life and permissions; a prose friendship description does not force every encounter.
For a beginner, use one person with a clear home/work location. Check that they participate, then add a routine. Large casts multiply relationships, geography and scheduling dependencies.

**Example**

Jo Patel: museum coordinator, established colleague. Lives in town; works at Town museum. Friendly and practical, but does not know the player. Add a location before drafting Jo's weekday routine.

## Relationships, emotions and memory


Live human → Inspector exposes author-only needs, decisions, emotional state and remembered evidence. Internal state is not automatically player knowledge. A character can privately hold an impression without having stated it in Chat.
Inspect connection, emotions & history when a relationship or reply seems inconsistent. Check the selected persona and life first. A different persona has a different conversational relationship within the same shared life.
Relationship pace and personal boundaries control progression; experience and memory connect events to continuity. Use concrete authored expectations and inspect evidence instead of treating a single numerical value as a complete explanation of the person.
Conversation emotions affect expression alongside the template's voice. If a reply feels abrupt, inspect current activity, attention and recent evidence before changing the entire personality.
Inspector is useful for debugging and authoring, but avoid feeding private state back as if the player had learned it naturally. In a story, let disclosed information come through actual conversation and observed events. Export a full life before major recovery changes; VH2 timeline rewinds are not currently supported through this workspace.

## Wardrobe, outfits and possessions


Live human → Belongings expands to Wardrobe, Gifts & possessions and Money. Wardrobe separates style preferences, saved outfits and owned clothing. A style profile describes how combinations should look; an outfit is a particular combination; a garment is an individual item.
Start with a small practical closet. Give items stable descriptions and use references when visual consistency matters. Inspect current clothing after changing a preset or outfit; a written style intention is not the same as current worn state.
Gifts & possessions can include food, tickets, vehicles and other belongings. Review the life-owned permissions before sending gifts. Direct gifts, mailed gifts and money have visible keyboard-operable checkboxes and must be saved to the selected life.
Possessions can support activities and photo context. Keep related place/person references valid. Removing a room or reference should not leave an important object described in an impossible location.
Simulation possessions and money are fictional. They do not purchase a real item or pay a media provider. Provider generation charges remain governed by separate connections and media permissions.

**Example**

Starter wardrobe:
Navy cardigan; cream linen shirt; dark trousers; practical trainers.
Museum outfit: shirt + cardigan + trousers.
Harbour walk: cardigan + trainers, with a light raincoat if appropriate.

## Money, costs and autonomy permissions


Live human → Money shows fictional balances, purchases, currencies and recurring expenses. Use it when finances matter to the authored life. Keep income and costs plausible for that setting rather than adding a bank balance with no supporting routine.
Purchases and wardrobe conversion can connect acquired items to possessions. Inspect the saved result and any receipts after a change. Financial state belongs to this timeline; changing the character template does not retroactively refund a purchase.
Autonomy is a set of permissions and configured opportunities, not a single promise that every feature runs. Review exploration, spontaneous plans, check-ins, background posts, adviser reviews and media rendering individually.
Begin with automatic images/posts off, verify ordinary conversation and the routine, then enable one background behavior at a time. Inspect its activity before enabling the next. Pause agency in the main sidebar helps stop proactive work quickly; use life controls for the selected timeline as well.
Horde does not enforce a daily text-request cap in this version. Media spending controls and provider-side limits are separate. A fictional money balance does not limit your real provider invoice.

## World information, feeds and events


Live human → Providers, feeds & events separates Conversation, Photos, Places & travel, and World information. Configure each service only when you need it. Saving a provider key is not the same as verifying a response.
Add RSS / source URL for a feed you want the human to discover. Use the preview/validation flow and inspect recent titles. Find relevant feeds can propose sources, but review their relevance and validity before adding them.
Find Ticketmaster events is for configured event discovery, not automatic attendance or ticket purchase. An event must fit geography, time, interests and permissions before becoming a plausible plan.
Maps and live routes have their own quotas. Weather/daylight grounding depends on appropriate geography and enabled configuration. A fictional life can operate without live feeds or real venues.
Outside information becomes context through the configured awareness system; it does not give the character unlimited knowledge or make a social post a verified report. Check source labels and timings when an event looks stale or out of place.
Turn off optional automatic services you do not want running. Adding a source should be followed by one inspection of its actual items, not immediate broad background enablement.

## Save destinations, errors and diagnostics


When editing a running human, the save destination can be Character template only or Template + this life's expression. Expression updates cover the person's expressive profile; live routines, places and references are edited through Live human.
Read the receipt after saving. The template can save successfully while the active-life update still needs attention. If the life update is not confirmed, reconnect and inspect the current life instead of assuming both destinations changed.
If device storage fails, the editor keeps the draft. Do not reload immediately or close the tab before preserving important authored text. Oversized fields must be shortened before saving; the error identifies the field and limit.
Edit human → More actions > Error log shows recent authoring errors for the current page session. Reloading clears that log. Saved provider-job failures remain available in Chat reply details and Image activity.
Life status > Text usage & reply attempts > Reply details exposes the attempt's model, status, reason, provider-reported token usage when available and a bounded redacted prompt preview. Record those details when reporting a failure. Avoid sharing keys or private conversations in a public report.

## Always-on server and recovery


By default, the local server must remain running for background life. Catch-up resumes after downtime; no local process runs while the computer is off. A cloud text provider by itself does not keep the simulation alive.
Open Live human → Always-on private server to use the guided move to a private VH2 service in a hosting account you control. The flow keeps a paused local recovery mirror. The remote host needs persistent storage and a cloud-capable text connection; a local LM Studio endpoint cannot answer after this computer turns off.
Before moving, export a Full Portable Human and verify it. Follow the in-app host checks and service URL/authentication steps. Confirm the remote service is healthy and the intended life is active there. Keep the recovery mirror paused so two copies do not independently diverge.
Use the guided switch-back and recovery controls rather than copying arbitrary database files over a running service. Inspect which instance owns the active life after recovery.
The repository's deploy/vh2-self-host/README.md covers complete hosting, persistent storage and recovery details. This is advanced optional setup; a new user can remain local until ordinary conversation and the life work reliably.

## Worked example: Maya's first complete life


Build this example in stages and check each result before moving on. It is deliberately small enough to diagnose.
1. Author Maya's identity and short texting voice. Use a new-acquaintance player persona. Save and obtain one successful text reply.
2. Add Harbour apartment and Town museum. Add one room to the apartment. Check that every room links to its intended place.
3. Add a weekday museum commitment and one evening reading activity. Leave travel/free-time gaps. Run Audit VH and resolve schedule/dependency errors.
4. Add Jo with an actual location. Prepare existing people and check that Jo participates. Add Jo's routine only after the location is valid.
5. Review permissions with automatic media/posts off. Start the persistent life. Inspect Overview, Routine & goals and Places. Test Chat when Maya has attention.
6. Add one identity reference and one room reference. Test a manual photo, review Image activity, then consider an optional background image allowance.
7. Export a Full Portable Human. Import into a separate copy and inspect the timeline and media before treating the backup as verified.
If a stage fails, repair that stage. Do not expand the cast or buy more provider credits to compensate for an invalid route, sleep rule or model ID.

**Example**

Success checklist: a saved person; a working text reply; valid home/destination; a sensible routine; an active supporting person; visible life state; optional tested media; a verified portable backup.

## Demonstration boundary

The screenshot shows the included Aslyn template at **Start a persistent life**. This documentation run did not start a life or issue a provider request, so later life controls are described from the current interface and source rather than presented as completed autonomous activity. Starting and running a life requires the local service, an appropriate text provider and the permissions you choose.
