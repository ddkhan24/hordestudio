# Living Worlds – Reparaturbericht

Stand: 12.11.2026. Änderungen betreffen `app/`. Alle Browserläufe verwendeten temporäre Chrome-Profile und Test-Origins. Kein produktiver Spielstand wurde geöffnet, keine externe kostenpflichtige KI aufgerufen und nichts gepusht.

## Befunde und Änderungen

| ID | Ursache und Reproduktion vor Änderung | Reparatur und Dateien | Nachweis / Status |
|---|---|---|---|
| LW-004 / BHC-02 | Der Builder erwartete bei NPCs `locationId`; `resetWorldTimeline` liest `startLocation`. Der Audit zeigte fünf NPCs am ersten Weltort. | `app/app.js`: Builder-Schema auf `startLocation`/`homeLocation` ausgerichtet; alte NPC-`locationId`-Antworten gezielt nach `startLocation` übertragen; ungültige Ortsreferenzen abgewiesen. Merge bewahrt einen bereits expliziten Start-/Heimatort, wenn nur der Legacy-Alias geliefert wird. | Isolierter Browserlauf mit fünf NPCs nach Speichern und Reload: `inn`, `inn_kitchen`, `smithy`, `river_gate`, `village_square` wie angefordert. Ein weiterer Browserlauf prüfte Merge/Overwrite; explizite bestehende Start- und Heimatorte blieben im Merge `old`. **Behoben für geprüfte Pfade.** |
| LW-003 / BHC-01 | `worldPersistenceManifest` führte `ensureWorldDoorIds` am Bibliotheksobjekt aus. Ein String-Exit wurde dabei in ein Objekt umgeschrieben. | `app/app.js`: Persistenzmanifest wird aus einer Kopie gebaut; Legacy-Welten bekommen bis zum autorisierten Upgrade keine Tür-ID-Normalisierung im Speicherpfad. Der Rollback bestätigt den geschriebenen Weltzustand per Readback und meldet eine fehlgeschlagene Wiederherstellung ausdrücklich. | Vorher: nach fehlgeschlagenem Upgrade `{"text":...,"doorId":...}`. Nachher: rohe IndexedDB-Daten vor und nach Reload enthalten exakt `"back to Smith House"`. Gültiges Upgrade erhält IDs; zweiter simulierter Speicherfehler wurde separat ausgeführt. **Behoben für geprüfte Speicherfehler.** Mehrteilige echte IndexedDB-Fehler bleiben offen. |
| LW-007 / BHC-05 | Der Builder teilte jeden Netzwerk-Chunk direkt an `\n`; fragmentierte `data:`-Zeilen konnten verloren gehen. | `app/app.js`: gepufferter SSE-Parser mit Streaming-`TextDecoder`, Ereignisgrenzen, CRLF, mehreren Ereignissen und Abschlussbehandlung. Fehlerhaftes JSON wird als Fehler sichtbar. | Automatisierter Test teilt die Antwort an **jeder Byteposition**, einschließlich UTF-8-Zeichen und JSON-Escape. Gleiche Ausgabe bei jeder Teilung. **Behoben für geprüfte Fälle.** Abgebrochener Live-HTTP-Stream wurde nicht im Browser erzwungen. |
| LW-005 / BHC-03 | Bei 1280×720 lag der letzte Tab unter der Aktionsleiste. | `app/style.css`: eigene scrollbare Tab-Spalte mit begrenzter Höhe. | Echte Playwright-Pointer-Klicks trafen den AI-Builder-Tab bei 1280×720, 1280×900, 1920×1080 und 390×844. **Behoben für geprüfte Größen.** Browserzoom und Tastatur wurden nicht erneut geprüft. |
| LW-006 / BHC-04 | Manuelle Modell-ID löste keine Aktualisierung des Capability-Badges aus. | `app/app.js`: manuelle Eingabe und Änderung aktualisieren den Badge anhand des Katalogs; unbekannte IDs enden bei `Unknown` statt `Checking...`. | Isolierter Browsertest mit `manual-model`: Badge `Unknown`. **Behoben für manuelle unbekannte IDs.** Katalogdaten sind weiterhin keine Live-Fähigkeitsprüfung. |
| LW-008 | Reproduzierter Teilfall: Ein explizit angelegter Alias `Beil` für die Axt wurde als `unknown_intent_item` abgewiesen; Namen wurden zwar akzeptiert, aber nicht auf die ID abgebildet. Die konkrete Modellantwort vom gemeldeten Turn lag nicht vor. | `app/worlds/resolved-intent.js`, `app/app.js`: explizite Gegenstands-Aliasse gehen in Modellreferenzen und Intent-Validierung ein. Eindeutige Namen/Aliasse werden auf kanonische IDs abgebildet; doppelte Aliasse bleiben mehrdeutig und werden abgewiesen. Der Modellkontext enthält für registrierte Items jetzt den kanonischen Besitzer, Ort und Behälter, soweit aus dem Sessionzustand bekannt. | Unit-Test: eindeutiger Alias → `axe_1`; zwei gleiche Aliasse → `ambiguous_intent_item`. Bestehende Linked-Action-Suite prüft Transfer, NPC-Bewegung, Rollback und Reload. **Teilreparatur; gemeldeter Axt-Turn und die zehn angeforderten Inventarabläufe nicht vollständig reproduziert.** |
| Health Check | 100/100 misst laut Vertrag Verzeichnisvollständigkeit, nicht Fehlerfreiheit. | `app/app.js`: Score als Vollständigkeit bezeichnet; Struktur- und Referenzwarnungen ausdrücklich getrennt erklärt. Formel unverändert. | Code- und Syntaxprüfung. **Klarstellung umgesetzt.** |
| LW-001, LW-002 | Screenshot-Befunde ohne unabhängige Reproduktion. | Keine Produktänderung. | **Offen / NOT TESTED.** |

## Testreihen

| Reihe | Ergebnis |
|---|---|
| `living_world_repair_unit_20261112.js`: Manifest, fünf NPCs, ungültiger Ort, SSE an jeder Byteposition, eindeutiger/mehrdeutiger Item-Alias | **PASS** |
| Isolierte Browserläufe: Migration, Rollback, Readback, Reload, zweiter Rollback-Fehler | **PASS** für geprüfte Daten; UI-Fehlermeldung nicht automatisiert assertiert |
| Isolierter 5-NPC-Builder-Browserlauf mit Speichern, Reload, Session und Bewegung | **PASS** |
| Isolierter Builder-Merge-/Overwrite-/Invalid-JSON-/HTTP-503-Browserlauf | **PASS** |
| Pointer-Navigation in vier Viewports | **PASS** |
| Manuelle Modell-ID im Builder | **PASS**: `Unknown` statt dauerhaftem `Checking...` |
| `world_schema_migration_audit.js` (8), `world_lore_audit.js`, `world_architect_agent_audit.js` (36), `world_architect_batch_resume_audit.js` | **PASS** |
| `world_resolved_intent_contract_audit.js`, `world_linked_execution_audit.js`, `world_linked_contract_audit.js`, `world_linked_hardening_audit.js`, `world_intent_reliability_audit.js` (18) | **PASS** |
| `world_resolved_intent_browser_audit.js`: acht zusammengesetzte Aktionen, Fehlerfälle, Save/Reload | **PASS** |
| `calibration_audit.js` | **FAIL**: eine vorbestehende Assertion zu `runWorldAgent` und explizitem Modell-Override (BHC-06); 73 andere Checks laut Ausgangsaudit grün. Nicht abgeschwächt. |
| Live-Modelltest des gemeldeten LW-008-Turns, kompletter NPC-/Truhen-/Inventar-Zehnschritt, echte mehrteilige IndexedDB-Unterbrechung, Browserzoom, Tastatur, LW-001/002 | **NOT TESTED** |

## Verbleibende Grenzen und Datenwirkung

Bestehende Weltdaten werden durch den Builder nur bei autorisiertem Apply geändert. Legacy-Welten werden im Persistenzmanifest bis zum Upgrade nicht stillschweigend normalisiert. Der Runtime-Editor kann eine Legacy-Welt im Arbeitsspeicher weiterhin für die Anzeige normalisieren; der rohe gespeicherte Eintrag blieb im Rollback-Test unverändert. Die neue Alias-Auflösung ändert keine gespeicherten Gegenstände; sie bindet nur gültige Intent-Referenzen an vorhandene IDs. LW-008 bleibt insgesamt offen, bis der gemeldete lokale Modellpfad und die vollständigen Besitzwechsel über mehrere Züge und Reload erfolgreich geprüft sind. M1 (verschachtelte Routen), M2 (alte Browser-Assertion) und L1 (Live-Modellqualität) aus `LIVING_WORLDS_AUDIT.md` bleiben offen.
