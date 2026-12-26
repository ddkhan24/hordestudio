# Multiplayer

[← Manual contents](README.md)

Multiplayer is marked **BETA** in the current sidebar. The host owns the canonical session and provider connection.

## Host a shared Chat or World session


Multiplayer is host-authoritative, turn-based shared-party play for Chat Library and Worlds. The host owns the canonical save and model connection. Virtual Human multiplayer is not included.
1. Start Horde with its launcher and open Multiplayer, or choose Play Together in Chat Library/Worlds.
2. Select Same Wi-Fi / LAN or Internet room, then select a character, group room or World. Use a tested single-player setup first.
3. Create the room and share its generated LAN link or HS1 Internet invite code with your intended players.
4. Each participant sets a display name/public persona brief. Players submit one action in a fixed order. After everyone is ready, the host explicitly commits the round.
5. The host runs the existing engine with the named actions. Only sanitized visible transcript, location and round metadata are published to guests.
The mode supports up to 12 players. World participants share one canonical party location rather than independent map positions. The host supplies the provider connection; guests do not receive its API key or hidden World state.

![Multiplayer hub with host and join options.](screens/multiplayer-hub.webp)

*Multiplayer hub with host and join options.*

## Invites, voting and Internet relay


LAN rooms exist in the running Horde process. Keep the host launcher and browser active. Guests must be able to reach the LAN link; localhost refers to their own machine and is not a shareable host address.
Internet rooms require a configured online room server. Horde does not ship a centrally operated public relay. The Multiplayer screen includes setup guidance for the self-hostable Cloudflare Durable Object relay in multiplayer-relay/. Deploy it in your account, then enter its HTTPS address under Internet room > Online room server address.
Internet rooms last up to 24 hours. Credentials recover from session storage after a tab refresh in the same session and are deliberately excluded from exports. There is no host migration/account identity system.
Rerolls and hard timeline resets require majority votes. Approval does not mutate the save until the host applies the decision. Guests can submit their own turns and vote; the host alone commits rounds, applies approved decisions and closes rooms.
The public party service is separate from the localhost provider bridge. Do not expose the provider bridge to make a room work. Diagnose invite reachability, room status and turn order before changing API settings.

## Demonstration boundary

The hub screenshot is from a fresh local profile. No remote player or Internet relay was connected for this manual. A LAN session needs a reachable host; Internet play needs the separately configured relay described in the hub and [multiplayer guide](../../docs/multiplayer.md).
