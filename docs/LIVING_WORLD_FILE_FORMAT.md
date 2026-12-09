# Living World file format (version 1)

## Scope and identity

Horde Studio keeps its existing IndexedDB World shards as the gameplay commit boundary. After a confirmed turn commits, the local bridge mirrors the committed World and timeline to `app/worlds/<sha256(worldId + NUL + timelineId)>.liv_world`. Each timeline has a separate file. The filename is derived from IDs, never from user-provided names. The source `.horde_world` template and other timelines are not overwritten by play.

The file is UTF-8 JSON with `format: "horde-living-world"` and `version: 1`. It contains `worldId`, `timelineId`, `updatedAt`, the complete `world` object and complete `timeline` object as currently modeled by Horde Studio, plus a `media` manifest. The World copy excludes locations and entities whose `sessionOrigin` belongs to another timeline, including exits into those locations. The timeline object is not reduced to a selected field list: history, receipts, snapshots, location and entity states, relationships, inventory, events, quests, scene and other existing state fields remain present.

Embedded media data URLs in either object are replaced with references such as `{"$livMedia":"media/images/<sha256>.bin","mime":"image/png"}`. The `media` manifest lists `path`, `sha256`, `mime` and `bytes`. Binary files are stored once by content hash under `app/worlds/media/{images,audio,other}/`. Timeline deletion removes only that timeline's `.liv_world` file; shared media is retained. This intentionally leaves unreferenced media for later cleanup rather than risking deletion of a file still used elsewhere. A missing or damaged media file is reported by the file list and blocks load/export of that timeline.

Local `assets/bgm/<name>.ogg|mp3|wav|flac` references in `bgm` and `default_bgm` are read from the local audio directory and embedded in the timeline file's shared media store. An absent local file or a remote BGM URL blocks file save with an explicit error so a portable export cannot silently omit its background music. Imported audio is restored as a playable data URL.

## Save and recovery

The browser commits a turn to IndexedDB before publishing its candidate state. The local file bridge then writes any new media through temporary files and writes the timeline JSON through a temporary file, flushes both to disk, and uses `os.replace` for the final file. An in-process lock serializes writers. A failed file write leaves the previous `.liv_world` intact; the browser reports that its IndexedDB timeline is newer than the file. The next successful World save retries the mirror. Saving a World template in Studio refreshes all of its timeline files; deleting the World removes its timeline files but retains shared media. This is a two-store design: IndexedDB and the file system cannot share one atomic transaction. On a bridge failure, the browser's committed turn is still available and the last valid file stays readable.

At startup, existing IndexedDB timelines without a matching `.liv_world` file are copied to files. Existing files are never replaced by this startup migration; if a corrupt file is found, the migration stops for review. The existing IndexedDB shards are the untouched source backup. Existing `.horde_campaign` JSON and ZIP imports still use their established path; after a successful import the new timeline files are created. No old campaign is rewritten in place.

## Portable ZIP archive

The **Export timeline ZIP** command produces a standard ZIP with stored entries and the following exact top-level structure:

```text
meta.json
worlds/<sha256>.liv_world
media/images/<sha256>.bin       (when required)
media/audio/<sha256>.bin        (when required)
media/other/<sha256>.bin        (when required)
```

`meta.json` contains `format: "horde-living-world-export"`, `version: 1`, `hordeStudioVersion`, `exportedAt`, `worldId`, `worldName`, `timelineId`, `timelineName`, `worldFile`, `files` and `dependencies`. Each `files` item has `path`, `sha256` and `bytes`. `dependencies` lists all required media paths. The archive is self-contained: importing it reconstructs the original data URLs and the entire playable timeline. The ZIP filename ends in `.liv_world.zip`. The internal `.liv_world` alone is not portable if it references media; use the ZIP for transfers.

Import checks the ZIP directory and metadata before changing browser state. It rejects duplicate entries, traversal paths, encrypted entries, missing/unlisted files, hash mismatches, unsupported versions, excess files or sizes, and excessive compression expansion. It never extracts archive paths onto the filesystem and never executes content. The browser validates the World and timeline through its existing import validators, then saves them with the existing IndexedDB transaction. If a World ID, timeline ID or World name conflicts, the user must choose an independent copy or cancel; no existing save is silently replaced. On a failed browser/file save, the import restores the previous in-memory library and retries the original IndexedDB state.

## Limits and compatibility

- Format version 1 is exact; unknown versions are rejected until an explicit migration is implemented.
- ZIP upload and expanded archive: 512 MiB. Individual file: 256 MiB. Up to 10,000 entries and 128 nested data levels.
- The file bridge is available only through the local Horde Studio server on loopback with a matching same-host Origin. A static `index.html` session continues to use IndexedDB but cannot write `.liv_world` files.
- `.horde_world` remains the unplayed World template format. `.horde_campaign` remains readable for legacy played campaigns. The new ZIP contains one timeline; export several timelines separately when transferring a whole multi-timeline World.
- The file store does not automatically reconcile an older browser copy with a newer `.liv_world`. **Load .liv_world file…** imports it as an independent copy on collision so neither copy is silently lost.
- The local bridge must be able to read any referenced `assets/bgm/` file at save time. External BGM URLs require local import into Horde Studio before a portable timeline file can be made.
- The local bridge must be able to read any referenced `assets/bgm/` file at save time. External BGM URLs require local import into Horde Studio before a portable timeline file can be made.
