# Living Worlds: Snapshot-Optimierung und Abschlussprüfung

Stand: 13. November 2026. Alle Änderungen und Tests liefen auf isolierten Audit-Welten. Produktive Benutzerwelten und Timelines wurden nicht verändert. Es gab keinen Commit und keinen Push.

## 1. Ursache und Speicherstruktur

Der vorherige 200-Zug-Checkpoint enthielt 400 History-Nachrichten und 200 Vor-Zug- sowie 200 Nach-Zug-Snapshots. Ein Snapshot enthält keinen früheren Snapshot rekursiv; er enthält aber eine vollständige Kopie des jeweils wachsenden kanonischen Weltzustands. Vor allem NPC-Beobachtungen wachsen über die Züge. Die wiederholten Vollkopien erzeugten deshalb stark überlineares, näherungsweise quadratisches Wachstum. Die alten 200 Vor-Zug-Kopien belegten serialisiert 38,53 MB und die 200 Nach-Zug-Kopien 38,95 MB. Ohne technische Snapshots waren es 2,10 MB.

Der aktuelle verbindliche Zustand liegt weiterhin als vollständige Session vor. Dazu gehören Inventar, Gegenstands-IDs und Besitz, NPC-Orte und Erinnerungen, Quests, Weltzeit, Events und die letzten Receipts. Die History behält Spielertext, Erzähltext, Takes und kleine Call-Audits. Historische Modellanfragen und volle Modellantworten gehören zu den Auditdateien, nicht zu jedem produktiven Rückspul-Snapshot. Das Test-Welt-Template selbst ist eine getrennte Datei von 26.903 Bytes; Medien werden separat gespeichert. Die Session ohne technische Snapshots enthielt im alten 200-Zug-Lauf unter anderem 1,23 MB History, 412 KB Receipts, 287 KB Entity-Zustände, 108 KB Turn-Events und 30 KB Modellversuchs-Metadaten.

IndexedDB speichert Welt-Instanzen als getrennte `worldInstance:<id>`-Shards mit gzip-Kompression. Die formatierte JSON-Testdatei, der kompakt serialisierte JSON-Text und der tatsächlich gespeicherte gzip-Blob sind deshalb verschiedene Größen. `navigator.storage.estimate().usage` umfasst außerdem andere Startdaten und Datenbank-Overhead.

## 2. Neues Snapshot-Format und Retention

Format 6 speichert für alte Szenen einen verlustfreien Patch zum unmittelbar vorherigen DM-Vor-Zug-Snapshot derselben Timeline. Wachsende Arrays speichern nur den angehängten Teil. Jede 25. Szene bleibt ein voller Checkpoint; die zwei neuesten Szenen bleiben vollständig. Der maximale Rekonstruktionsweg ist damit begrenzt. Einzel-Take-Szenen brauchen nach dem Verlassen des jüngsten Fensters nur den Vor-Zug-Zustand: Ihre redundante Nach-Zug-Kopie wird entfernt. Bei mehreren Takes bleiben alle Nach-Zug-Versionen für die Auswahl erhalten. Erzähltext und kanonische Erinnerung werden durch diese Bereinigung nicht zusammengefasst oder gelöscht.

Nach jedem erfolgreich vorbereiteten Linked-Turn werden höchstens acht ältere Nachrichten auf Komprimierung geprüft. Das begrenzt die Arbeit pro Zug und schreibt nur den betroffenen World-Shard. Die manuelle Schaltfläche **Optimize older scenes** kann einen langen alten Spielstand vollständig nachziehen. Eine Migration wird nur angewandt, wenn der rekonstruierte Snapshot exakt dem Original entspricht und der Patch kleiner ist. Fehlende, beschädigte oder zyklische Referenzen führen zu einem kontrollierten Fehler; beim Löschen einer Timeline-Nachricht bleibt die Timeline dann intakt. Doppelte Nachrichten-IDs werden nicht als neue Delta-Basis verwendet. Andere Timelines haben ihre eigenen Snapshot-Ketten; ein Test rekonstruierte einen alten Zustand der zweiten Timeline nach Entfernen der ersten. Beim ausdrücklichen Löschen einer Timeline oder Welt wird deren zugehöriger Backup-Shard nach erfolgreichem Speichern entfernt; die Bereinigung einer Test-Timeline wurde im Browser nachgewiesen.

Rückspulen und Löschen verwenden den Vor-Zug-Checkpoint. Reroll des letzten Zuges nutzt den vollständigen jüngsten Snapshot. Die Take-Umschaltung bleibt wie zuvor auf die letzte Nachricht begrenzt, da eine Umschaltung mitten im Verlauf neuere kanonische Ereignisse entwerten würde. Alte Multi-Take-Snapshots bleiben deshalb bestehen. Ein alter Vor-Zug-Checkpoint aus Szene 51 wurde im frischen Browser wiederhergestellt und lieferte Weltversion 50. Nach Kürzen der History auf 100 Einträge wurde dieser Zustand gespeichert und erneut geladen; Weltversion, Inventar, History-Länge und ein noch älterer Checkpoint blieben korrekt. Der 500-Zug-Stresstest rekonstruierte alle 500 Vor-Zug-Zustände exakt.

## 3. Bestehende Spielstände und Sicherung

Alte Snapshot-Schemas bleiben lesbar. Vor der ersten verlustbehafteten Entfernung redundanter Kopien aus einer alten Timeline wird die *unveränderte, zuletzt bestätigte* Session zusammen mit dem Weltmanifest und dynamischen Weltinhalten als `worldSnapshotBackup:<worldId>:<sessionId>` gesichert. Backup und migrierter World-Shard werden in derselben IndexedDB-Transaktion geschrieben. Bei vorbereiteten Turns stammt die Sicherung aus dem zuletzt bestätigten Zustand, nicht aus einem noch ungespeicherten Kandidaten. Das Format ist versioniert (`snapshotCodecVersion: 6`), die Komprimierung idempotent. Die Sicherung bleibt erhalten; sie ist keine ablaufende temporäre Kopie. Im History-Bereich kann sie als spielbare Kampagne heruntergeladen werden, sobald eine Sicherung existiert.

Ein isolierter Legacy-Browsertest bestätigte die bytegenaue alte Session im Backup, 17 gespeicherte Deltas, den alten Checkpoint nach Reload und den Download der Sicherheitskopie. Die heruntergeladene Kampagne wurde anschließend in denselben frischen Browser reimportiert; alle 40 History-Einträge, 20 vollen Vor-Zug- und 20 alten Nach-Zug-Snapshots waren wieder vorhanden. Die unveränderten alten Schemas können bei fehlgeschlagener Migration weiter geladen werden. Ein Backup einer sehr großen Alt-Timeline kostet einmalig zusätzlichen Datenbankspeicher; dieser feste Sicherheitsbestand ist im Wert des optimierten Haupt-Shards nicht enthalten.

## 4. Vorher und nachher

Die folgende erste Tabelle verwendet **dieselbe historische 200-Zug-Session** und misst ihre verlustfreie Konvertierung; sie eliminiert Unterschiede durch stochastische Modellantworten.

| Züge | Vorher serialisiert | Danach serialisiert | Reduktion | Volle Checkpoints / Deltas danach |
|---:|---:|---:|---:|---:|
| 20 | 1.386.991 B | 541.605 B | 60,9 % | 3 / 17 |
| 50 | 5.654.518 B | 1.299.782 B | 77,0 % | 4 / 46 |
| 100 | 18.346.278 B | 2.655.289 B | 85,5 % | 6 / 94 |
| 200 | 79.581.188 B | 6.894.377 B | 91,3 % | 10 / 190 |

Die ursprüngliche **formatierte** 200-Zug-Datei maß 154.470.791 B. Die konvertierte Session als unformatiertes JSON maß 6.894.377 B; das ist wegen der Formatierung kein gleichartiger Dateivergleich. Ihr gzip-Text sank von 4.649.398 auf 453.039 B. Nach der Konvertierung belegen die Vor-Zug-Snapshots zusammen 3,92 MB und die zwei verbliebenen Nach-Zug-Snapshots 0,86 MB.

Ein neuer, vollständiger **lokaler Gemma-Lauf** spielte anschließend 200 Züge mit 396 Modellaufrufen. Vier Züge benötigten nur einen statt zwei Aufrufen; alle 200 waren erfolgreich. Gemessen an den Checkpoints dieses neuen Laufs:

| Züge | Formatierte Datei | Serialisierte Session | gzip-Schätzung | Voll / Delta |
|---:|---:|---:|---:|---:|
| 20 | 1.777.215 B | 837.289 B | 69.653 B | 3 / 17 |
| 50 | 5.580.058 B | 2.519.058 B | 182.206 B | 4 / 46 |
| 100 | 12.749.344 B | 5.418.616 B | 411.346 B | 6 / 94 |
| 150 | 24.047.161 B | 9.200.014 B | 723.681 B | 8 / 142 |
| 200 | 35.963.629 B | 13.486.805 B | 1.050.170 B | 10 / 190 |

Gegenüber dem vorherigen, stochastisch anderen 200-Zug-Lauf sind das **83,1 % weniger serialisierte Bytes** (79,58 → 13,49 MB) und 76,7 % weniger Bytes in der formatierten Testdatei (154,47 → 35,96 MB). Die Unterschiede zwischen den beiden neuen 200-Zug-Messungen stammen aus verschiedenen kanonischen Weltverläufen: im neuen Live-Lauf wuchsen die NPC-Beobachtungen stärker. Die 100 letzten Züge erhöhten seine serialisierte Session um durchschnittlich etwa 80,7 KB pro Zug. Für die identische historische Session betrug der Mittelwert von Zug 100 bis 200 etwa 42,4 KB pro Zug. Das sind Intervallmittelwerte, keine isolierte Messung eines einzelnen Zuges.

Im echten Chrome-IndexedDB-Vergleich mit **100 Zügen derselben Session** fiel der gzip-Shard von 1.311.564 auf 184.221 B. Die gesamte geschätzte Browserbelegung fiel von 4.497.408 auf 3.371.008 B; ein Shard-Write dauerte 615 statt 60 ms, die drei Decode-Reads 186/156/163 statt 42/28/243 ms. Der dritte optimierte Read war ein Ausreißer; der Median sank von 163 auf 42 ms. Die direkte Übernahme der alten 200-Zug-Session per Browser-Fetch/JSON-Parse schloss den frischen Chrome-Prozess und lieferte deshalb keine gültige alte 200-Zug-IndexedDB-Messung. Der **optimierte** 200-Zug-Kampagnenimport über den echten Datei-Dialog gelang in einem frischen Profil: 453.057 B World-Shard, 3.645.440 B geschätzte gesamte Browserbelegung, Import bis zum bestätigten Shard 387 ms, Reload 1.045 ms. Inventare, NPC-Besitz und ein alter Checkpoint stimmten nach Reload überein.

Ein zusätzlicher synthetischer 500-Zug-Speicherstress auf Basis der echten Objektwelt erreichte 1.000 History-Einträge mit 22 Voll-Checkpoints und 478 Deltas. 347.984.288 B unkomprimiert wurden 12.588.992 B (−96,4 %); alle 500 Vor-Zug-Zustände rekonstruierten exakt. Dies prüft Codec und Speicherwachstum, nicht 500 Modellentscheidungen oder langfristige Erzählqualität.

## 5. Auditdaten-Bereinigung

Vor jeder Entfernung wurden Pfad, Bytegröße, SHA-256, Inhalt, Abhängigkeit und Maßnahme manifestiert. Die drei alten Auditverzeichnisse lieferten 93 archivierte beziehungsweise gzip-komprimierte Rohdateien: 351.732.655 B Rohdaten wurden zu 17.357.852 B Archiven und Fixtures, **334.374.803 B netto eingespart**. Die aktuellen 20/200-Zug-Rohtraces und formatierten Voll-Checkpoints wurden anschließend gesondert manifestiert, hash- und CRC-geprüft und komprimiert: weitere **91.863.762 B netto**. Insgesamt wurden damit **426.238.565 B** aus den aktiven Rohverzeichnissen eingespart. Keine Testskripte, Ursachenanalysen, Fehlernachweise oder produktiven Welten wurden gelöscht. Die Baseline bleibt als vier gzip-Fixtures (20/50/100/200) erhalten; aktuelle Live-Checkpoints ebenfalls als gzip-Fixtures. Die ursprünglichen Modelltraces sind bei Bedarf aus den ZIP-Archiven extrahierbar.

Nachweise: `scratch/living_worlds_snapshot_20261113/audit_cleanup_manifest.json`, `audit_cleanup_result.json`, `live_cleanup_manifest.json`, `live_cleanup_result.json` und die zugehörigen Archive.

## 6. M1, M2 und BHC-06

- **M1 – Produktfehler:** Die Pfadsuche berücksichtigte implizite Parent/Child-Containment-Kanten nicht, obwohl die Bewegungsauflösung den Parent kannte. Die Suche verwendet diese Kanten nun in beide Richtungen mit null Reisezeit. Explizit verfasste Ausgänge haben Vorrang; eine verriegelte oder absichtlich einseitige Verbindung wird nicht umgangen. Der ursprüngliche Stressfall und zusätzliche Inbound-, Outbound-, Lock- und Einbahn-Prüfungen bestehen.
- **M2 – veraltete Test-Fixture:** Der Browser-Audit lieferte `scene_draft_v3`, während die aktuelle Linked-Pipeline `resolved_intent_v1` verlangt. Die Fixture sendet nun gültige Intents für Pickup, Tor und Reise. Sie prüft außerdem teilweise blockierte Aktionen, ungültiges JSON mit korrektem `WORLD_INTENT_INVALID_JSON`, unveränderten kanonischen Zustand nach dem Fehlversuch sowie den erfolgreichen Retry. Der Browser-Audit besteht.
- **BHC-06 – Testannahme:** Der World Agent nutzt absichtlich `config.model || structuredModelFor(world)`. Der Audit prüft nun den expliziten Override und den strukturierten Fallback dynamisch. Alle 75 Kalibrierungsprüfungen bestehen.

## 7. Prüfungen und Funktionsgrenzen

Die 34 deterministischen Suiten des vorigen Kern-Audits und alle neun zugehörigen Browser-Suiten wurden erneut ausgeführt und bestanden. Zusätzlich bestanden: Snapshot-Diff/Restore für 20/50/100/200, 500-Zug-Speicherstress, Legacy-Migration samt Backup/Download/Reimport/Reload, Bereinigung eines gelöschten Test-Zeitstrangs, 100-Zug-IndexedDB-Vergleich, optimierter 200-Zug-Kampagnenimport samt altem Checkpoint und Reload, `world_insights_browser_audit`, `worlds2_turn_telemetry_browser_audit`, `calibration_audit` und Syntax/Diff-Checks. Der Gemma-Langlauf meldete 200/200 erfolgreiche Züge, **0 Speicherabweichungen pro Zug**, 0 Page-Errors sowie übereinstimmende geprüfte Felder beim Zwischen- und End-Reload. In allen 200 kanonischen Zustandsproben war keine der drei geprüften Item-IDs dupliziert. Im neuen Lauf blieb die Axt wegen eines blockierten Übergabeversuchs beim Spieler; das ist eine andere, aber intern konsistente Modell-/NPC-Trajektorie als in der älteren Referenz.

Ein zusätzlicher alter Telemetrie-Testkonflikt wurde untersucht: `worlds2_turn_telemetry_browser_audit` sendet teils einen monolithischen `<world_turn_receipt>` und erwartete dessen ungesicherten Lampen-Erzähltext wörtlich. Die aktuelle Erzählgrenze verwirft solche ungeprüften Behauptungen und zeigt je nach Recovery-Pfad `frozen_no_receipt` oder `inline_rescue`. Der Test verlangt nun ausdrücklich, dass dieser Text **nicht** veröffentlicht wird, und prüft weiterhin alle 12 Modellendpunkt-Aufrufe, Reparatur-, Fallback-, Reroll-, Fehler- und Speicherdiagnosen. Er besteht ohne deaktivierte Assertions.

Bereits dokumentierte Grenzen bleiben: freie KI-Prosa ist nicht für alle Sprachen und impliziten Erfolgsbehauptungen formal beweisbar; echte Modellauslassungen werden sicher abgewiesen. Baumfällen, Schlauchreparatur und exakte Tischoberflächenablage haben keine vollständige Spielmechanik. Die World-Oberfläche bietet mehrere getrennte Timelines, aber keine historische Fork-Funktion von einem ausgewählten alten Checkpoint; diese größere neue Mechanik war nicht Teil der Reparatur. Das Testen des Wechsels zwischen bestehenden Timelines und ihrer isolierten Rückspulketten ersetzt keinen historischen Fork-Test. Alte Backup-Shards bleiben absichtlich bestehen und begrenzen die sofortige Gesamtspeicherersparnis nach Migration eines sehr großen Alt-Spielstands. Für den neuen 200-Zug-Lauf wurde keine formale Obergrenze für Tausende Modellzüge bewiesen.
