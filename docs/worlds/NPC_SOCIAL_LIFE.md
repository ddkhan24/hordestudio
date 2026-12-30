# NPC relationships, competing plans and memory

Use the [player walkthrough](../user/world-social-life.md) for a two-minute test in Aldenmere or to find the disagreement in each starter. For the underlying object and route rules, see [RPG simulation](RPG_SIMULATION.md).

## Content and upgrade behavior

The six starter definitions contain 344 NPCs with at least one relationship each. Each world has one authored dispute over an item. The rest of the cast can develop relationships through encounters. There are limits to this simulation. Time advances with the World clock. Residents choose among available tasks, visits and social responses. They cannot invent new buildings or jobs.

`worlds/bundled/social.js` supplies starting ties, familiar meeting places and two distinct motives for wanting the same object. `assets/worlds/bundled-content.js` applies this once per eligible definition. An explicit social configuration takes precedence. During the society import, pay attention to the older `sourceNpcId` and `targetNpcId` names used by Bellwether. Never replace the scores on a played timeline with the starter values.

To adapt a custom definition, use the same fields as the bundled installer. Enable `socialRules.enabled`, Living World and Relationships. Enable Inventory to exercise item custody. A contact names the actor, the other resident and a place the actor has reason to try. A dispute names a room and one physical item. Each bid needs a resident ID, a numeric drive, a purpose and a reachable placement surface. Use existing entity and location IDs. Keep the item separate from quest objects.

## State and turn ordering

- `worlds/app/npc-simulation.js` integrates the social planner into timed simulation. The planner excludes unavailable characters and respects actions already spent on other tasks.
- `worlds/npc-social.js` evaluates competing needs, relationships, prior help and obligations. A concession gives someone a plan to collect an object. Pickup and placement still require the physical item to be accessible. The player can take it first.
- A resident can agree to help, postpone, refuse, miss an appointment, check in with a friend or go looking for someone. Visits follow known meeting places one edge at a time. Doors, interrupted trips and the other person's own plans matter.
- `session.npcRelationships` holds the shared relationship score. Each resident's `session.entityStates[id].socialLife` holds plans, visits, up to 16 individual ties and 24 experiences. Opinion and debts are directional. The retention policy protects recent and important experiences preferentially. It can eventually forget old events.
- Social data travels with the timeline. Never put evolving plans in the World definition. Keep private plans in Director notes. Room actions offer questions about witnessed exchanges. An Ask button prepares a message and preserves an existing draft. Sending a message is a separate action.
- The narrator receives a limited account from the speaker's perspective. A witness can describe what happened without learning the private reason either side wanted the item. If generated speech conflicts with a recalled fact, the engine can give the resident's recorded account. No background model calls are necessary for planning.

## Verification

Run these from the checkout using synthetic worlds and isolated storage.

```sh
node scratch/world_social_simulation_audit.js
node scratch/world_social_browser_audit.js
node scripts/check-engine.js
node scripts/check-worlds-browser.js
```

The simulation suite covers every starter, repeat installation, a different winner when a debt is owed, route interruption, missed plans and selective recall across 49 simulated days. The browser suite checks player intervention, offscreen actions, separate perspectives, saving and reloading.

### Optional live narration checks

The live harness uses a real OpenRouter account and costs money. It reads a key on standard input. Only run it against a trusted checkout or a verified package. Set `HORDE_TEST_APP` to the absolute path of the extracted `Horde Studio/app` folder to check an archive. Use a private report directory outside the source tree. Reports include test dialogue and request content. The harness uses a shared estimate of $1.50 and a 250-call cap per directory. Run one job at a time in that directory.

```sh
report_dir="$(mktemp -d)"
for suite in social-live rpg-live rpg-endings-live
do
    printf '%s' "$OPENROUTER_API_KEY" | node scratch/linnet_reach_live.cjs --live "$report_dir" "worlds/tests/$suite.json" || break
done
```

The default pair is DeepSeek V4 Flash and Aion 2.0. To test the other pair, copy each JSON file outside the checkout and set its top-level `models` array to `["deepseek/deepseek-v4.1-flash", "google/gemma-4-31b-it"]`. Give each report a unique file stem. Check actual returned model IDs, completion reasons and the dialogue shown after validation. A successful provider response alone does not establish that the text reached the player.
