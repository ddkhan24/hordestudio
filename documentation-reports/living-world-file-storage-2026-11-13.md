# Living Worlds: file storage, import and export result

Date: 13 November 2026. Base: active `app` tree, including pre-existing uncommitted Living Worlds repairs. The audit `LIVING_WORLDS_AUDIT.md` and subsequent repair reports were reviewed before implementation. Existing gameplay and campaign code was retained.

## Implemented

- Versioned, per-timeline `.liv_world` JSON files in `app/worlds/`, with complete current World and timeline objects and timeline-owned content isolated by `sessionOrigin`.
- Atomic file replacement, serialized writes, shared content-addressed media including local BGM, missing-media detection, and preservation of the previous valid file on failure.
- Mirror after existing IndexedDB turn commits and World saves, with all timelines refreshed on Studio template save; migration of missing files from existing IndexedDB timelines on startup. Bridge failures produce a visible warning while leaving the committed browser save and previous file intact.
- Local-only HTTP list, save, load, export, import-preview and delete routes. The existing World UI now offers Save .liv_world, Load .liv_world and Export timeline ZIP. The existing Import World control accepts the new ZIP and resolves conflicts as independent copies.
- Exact ZIP manifest with SHA-256 checks, strict version and path checks, bounded archive parsing, and no archive extraction. Existing `.horde_world` and `.horde_campaign` flows remain available.

## Changed files

`living_world_storage.py` (new file store and ZIP validation), `horde_mcp_bridge.py` (HTTP routes), `app.js` (commit mirror, import and UI actions), `index.html` (timeline actions), `.gitignore` (private save files), `docs/LIVING_WORLD_FILE_FORMAT.md` (format and operations), `scratch/living_world_storage_test.py`, `scratch/living_world_http_test.py`, and `scratch/living_world_files_browser_audit.js` (new regressions).

## Tests actually run

| Command | Result |
|---|---|
| `python -B scratch/living_world_storage_test.py` | PASS, 6 tests: independent timelines, shared media, atomic write failure, export/import roundtrip, missing media/BGM, version/corruption/traversal rejection |
| `python -B scratch/living_world_http_test.py` | PASS, local save/list/load/export/import-preview and forbidden foreign Origin |
| `node scratch/living_world_files_browser_audit.js` | PASS, per-timeline save isolation, conflict-safe independent import, and rollback after a simulated file failure |
| `node scratch/worlds2_atomic_turn_persistence_browser_audit.js` | PASS, pending turn does not become durable |
| `node scratch/worlds2_persistence_browser_audit.js` | PASS, scoped World saves and reload |
| `node scratch/worlds2_campaign_browser_audit.js` | PASS, legacy campaign/full-backup ZIP, media, corruption and rollback |
| `node scratch/living_worlds_editor_regression.js` | PASS, World Studio create/save/reload/edit and failed-save isolation |
| `node --check app.js`; Python AST parse; `git diff --check` | PASS |

Browser tests used the installed local Chrome executable in isolated profiles. The file and HTTP tests used temporary directories and did not touch user Worlds.
Initial sandboxed runs could not create Python test directories or launch Chrome; the same tests passed with the workspace/Chrome execution permissions needed for those isolated checks. No product assertion failed in the final runs.

## Remaining limits

- IndexedDB is still the gameplay commit boundary. It and the file system cannot commit atomically together. If the file mirror fails after a confirmed turn, the browser save is newer; the UI warns and a later save retries. The last valid file remains intact.
- The ZIP exports one timeline at a time. The existing `.horde_campaign` ZIP remains the route for transferring all timelines in one archive.
- Shared media is retained after deletion; automatic garbage collection is intentionally absent to prevent removal of another timeline's asset.
- Imports/loads with a conflict create an independent World copy after user confirmation. In-place replacement is not offered.
- Live model/provider behavior, large archives near the 512 MiB bound, long-running concurrent browser tabs, and all UI viewport sizes were not exercised in this change.
