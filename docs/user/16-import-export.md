# Import, export and backups

[← Manual contents](README.md)

A readable transcript, reusable template and full restorable backup serve different purposes. Verify a backup before deleting or moving local data.

## Back up, share and restore a human


Use Export to choose the kind of package you need. Clean character template is for sharing the authored person without personal player history. Full Portable Human includes conversations, saved life and media. Editable JSON Template is for hand-editing authored fields in a text editor.
New portable exports are .horde_human.zip files. Import the ZIP directly without unpacking. character.json is the manifest; media and compressed life backups are separate files. Older JSON .horde_human imports remain supported.
A restored life is an isolated copy; existing lives are not overwritten. Uncertain paid jobs are not automatically resubmitted. After importing, inspect the character, timeline, conversations, gallery/references and required provider settings.
Keep the original installation until the restored copy has been verified. Export reports missing assets and backup errors; do not ignore them and then delete the source.
Editable JSON keeps embedded starter media. Preserve embedded image/video data when changing text fields, then import through the ordinary Import button to create a separate character. Use Full Portable Human for historical backup rather than a text-edited template.

| Goal | Export choice |
| --- | --- |
| Share a fresh character | Clean character template |
| Preserve the full played life | Full Portable Human |
| Edit authored fields externally | Editable JSON Template |

## Export a template or a playable campaign


World Studio offers Export world template and Export playable campaign. These serve different purposes. A template shares authored starting content and media; it does not include played timelines.
Export playable campaign creates a verified portable ZIP containing this World, every played timeline and its media. Use it to preserve the actual campaign state. Import the supported package through Import World, then inspect the restored timeline, map, HUD and assets.
World Play > More > Transcript downloads readable text. It is useful for reading or sharing a session, but cannot restore a playable campaign. Keep a campaign export alongside the transcript when the history matters.
A full application backup can preserve broader browser-library data. Virtual Humans also have service-owned life data, so use the human's Full Portable Human export for a complete individual life backup.
Keep the original until an imported copy is verified. Check export errors or missing assets before moving computers. Reconnect provider credentials as needed; a portable project is not a guarantee that another machine has your provider access.

| Need | Choose |
| --- | --- |
| Share a reusable setting | Export world template |
| Preserve played state and all timelines | Export playable campaign |
| Read the story as text | Transcript |
| Back up the broader library | Settings > Data & Backup |

## Data storage, backup and upgrades


Browser application data lives in IndexedDB under the Horde Studio origin. Changing the port, browser profile or site-data settings can make a library appear empty. Return to the original origin/profile before assuming data was deleted.
Virtual Humans 2.0 also stores persistent life state in the service's vh2-worlds.sqlite database in the application configuration directory. A browser transcript is not a complete backup of that service state.
Use Settings → Data & Backup for broader application exports, Export playable campaign for World histories, and Full Portable Human for individual lives. Verify a restored copy before deleting the original or replacing an installation.
To upgrade, export important data, extract the complete new portable package, restart the launcher and refresh the browser. Keep the same intended origin/profile and preserve the configuration directory. Do not overwrite random database files while the service is running.
MCP authentication and private-host tokens are deliberately omitted from ordinary exports. Reconnect required credentials after moving. A verified content backup and working provider access are two separate parts of recovery.
Keep one recent local backup and another copy outside the installation folder for important projects.

![Data and backup settings.](screens/settings-data.webp)

*Data and backup settings.*

## Service storage and database maintenance


A long-running VH2 service can accumulate engine history and provider-job data. Open its storage controls to inspect the displayed policy and use Optimize service storage only when needed.
Before optimizing, pause every life on that service, wait for provider jobs to finish, close other connected Horde windows and ensure the host has enough free disk for a SQLite rebuild. The operation is service-wide, not limited to the currently selected human.
The optimizer creates verified checkpoints, applies the memory-retention policy, compacts completed-job payloads/old capture context, rebuilds the database and verifies integrity/canonical replay. It preserves exact chats, relationships, authored facts, media, important/pinned memories, active jobs and recovery snapshots.
Removed low-level diagnostic steps, stale routine/notable memory rows and completed-job payloads cannot be inspected afterward. Export important lives first. Existing photos are not recompressed by this maintenance action.
An upgrade can prevent future unbounded growth without instantly shrinking a large existing SQLite file. Unused database pages may remain reusable until reclamation or explicit rebuilding returns space to disk. Keep the app/server running until optimization verification completes.
