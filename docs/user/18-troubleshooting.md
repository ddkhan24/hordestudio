# Troubleshooting

[← Manual contents](README.md)

## Troubleshoot by symptom


Start with the narrowest visible failure. Check the launcher, selected origin, provider and effective model before changing a large profile. Inspect a saved receipt/job status before retrying uncertain paid work.
For Virtual Humans, distinguish a healthy but unavailable person from a failed service. For Worlds, distinguish incorrect prose from incorrect canonical state. For media, distinguish an idea, a submitted job and a retrieved asset.
Preserve a backup and change one setting at a time. Record the result of a short repeatable test. If the original symptom returns, compare the same scene, model and timeline rather than a new unrelated scenario.

| Symptom | First useful check |
| --- | --- |
| Library seems empty | Same browser profile and localhost origin/port? |
| No text reply | Effective model, credentials and request status |
| Human waits all day | Sleep/private time and commitment duration |
| Supporting person inactive | Residence/position and participation status |
| World cannot reach a place | Explicit exit target, lock and route conditions |
| Narration grants an absent item | Inventory/receipt and repair policy |
| Photo is only text | Actual image output and Image activity failure |
| MCP bridge offline | Launcher running and correct local address |
| Local model cannot be reached | Server started, model loaded, API base correct |
| Restored data lacks media | Export warnings and original asset availability |

## Provider errors and useful bug reports


HTTP 401 commonly indicates an authentication problem; 403 indicates access/permissions; 402 indicates billing/credit trouble where used by the provider; 429 indicates rate/allowance limits. Inspect the provider's returned message and your account before retrying.
An empty catalog can mean model discovery failed, not necessarily that a typed exact model ID cannot run. A timeout can leave an uncertain provider job; inspect its existing status before resubmitting.
For VH text, collect Life status > Text usage & reply attempts > Reply details. For images, collect Image activity. For authoring, use More actions > Error log before reloading. For Worlds, include the action plus the saved HUD/record state and any receipt/repair message.
A good report names this checkout, operating system, browser, provider/model, workspace, exact steps, expected result and actual result. Attach a small redacted export or screenshot only when it helps reproduce the problem. Remove keys, host tokens and private conversations.
Use the repository's GitHub issues or official community links from the app. Keep the original failing backup until a fix is verified. Do not erase the evidence by resetting all settings as the first troubleshooting step.

**Example**

Report template:
Version / OS / browser:
Workspace and model:
Steps to reproduce:
Expected result:
Actual saved state or error:
Relevant redacted diagnostics:
Does a new minimal example reproduce it?
