# Presets and personas

[← Manual contents](README.md)

## Personas and player identity


Open Personas in the sidebar to create the identity you want the character or campaign to encounter. Give it a name, an optional portrait, and a concise description of relevant background, voice and preferences. Keep facts concrete and avoid revealing a secret the character should not know.
Select the intended persona before starting a conversation or campaign. Session Setup in World Play also defines the played identity and story preferences. A World starting life can provide world-specific skills and perks; a general persona does not automatically grant every ability you describe in prose.
Virtual Humans share one persistent life across persona-specific conversations and relationships. Switching persona is not a new human or an automatic reset of their world. Use a separate life/timeline when you need a genuinely separate history.
In Multiplayer, each participant has a display name and public persona brief. Write a brief that is useful to the party; guests do not receive the host's private World data.

**Example**

Example player persona:
Alex Reed - a visiting archives researcher. Friendly, observant, and unfamiliar with the town. Knows restoration terminology but has never met Maya.

![Personas holds the player identities used in chats and campaigns.](screens/personas.webp)

*Personas holds the player identities used in chats and campaigns.*

## Presets, sampling and context


Character Studio > AI Config controls the prompt preset and generation parameters. Begin with a modest configuration that your model supports. A larger context allows more history and instructions but can slow local generation or increase cloud usage.
Max Tokens limits generated output, while Context Size budgets the overall request. Temperature changes variation. Top P, Top K, Min P and penalties are provider/model-dependent; unsupported controls may not have the effect you expect. Change one parameter at a time and compare a repeated test scene.
The included Freaky Frankenstein 5.4 Internal States preset provides modular prompt, styled dialogue and state presentation. Fine-Tune lets you disable modules. A 32k context and roughly 4k output tokens are a practical starting point for its full configuration; reduce modules on smaller local models.
World Play uses only compatible preset modules, with canonical World state remaining authoritative. Virtual Humans do not use this character preset. Older saves retain their selected version until you explicitly change it.
Reasoning effort applies only where the selected model/provider supports it. More reasoning may add latency or token use; it is not a replacement for coherent authored facts.

![Character Studio AI Config contains preset and model controls.](screens/character-presets.webp)

*Character Studio AI Config contains preset and model controls.*
