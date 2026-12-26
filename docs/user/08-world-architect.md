# World Architect and AI Builder

[← Manual contents](README.md)

## World Architect, Architect Agent and AI Builder


World Architect is the visual map editor. Use it to inspect locations and connections. Keep graph links consistent with actual exits; map decoration does not override travel rules.
Architect Agent expands/refines a World conversationally. Describe the desired change, choose scope, change policy, detail and batch size, then Plan changes. The agent shows assumptions, batches and expected calls before generation. It stages typed changes for review rather than rewriting live state invisibly.
Use Add only for safe expansion, Fill gaps when completing sparse records, or the available safe-edit policy when deliberate edits are needed. Review changed locations, people, lore and dependencies before applying/saving.
AI Builder is a separate authoring route for generated World content. Choose its generator model and a bounded description. Inspect resulting records, map links, starting locations and rules before entering.
Use small batches, such as adding a cafe and its owner, then run World Audit and test the result. Large generated settings are harder to verify. Keep a template backup before a major architect operation, and test a new timeline when opening content changed.

**Example**

Architect request: Add a harbour cafe connected to Museum lobby by an eight-minute walk. Add one owner with a grounded routine. Preserve existing IDs, clues and starting location. Stage changes for review.

![World Architect map and graph controls.](screens/world-architect.webp)

*World Architect map and graph controls.*

## Edit a floor plan

Open **Worlds → Edit World → World Architect**. Choose **Map** to place and move room markers, resize them, create connections and add waypoints. **Graph** gives an automatic route overview. Use **Fit map** after panning or zooming. A marker’s position is visual; a connection is an actual route. Inspect a connection to set a lock, required item or permitted unlock check. **Architect Agent** and **AI Builder** can suggest material, but review and save the authored definition yourself.

![World Architect tab in a new demo world](screens/world-editor-map.webp)

*The floor-plan editor in an isolated new World. The empty “The Void” map is a starting canvas, not a finished level.*

![AI Builder tab in World Editor](screens/world-ai-builder.webp)

*AI Builder offers assisted world authoring; review suggestions before saving them.*
