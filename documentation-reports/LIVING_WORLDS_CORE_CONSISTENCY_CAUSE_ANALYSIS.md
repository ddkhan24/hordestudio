# Living Worlds: Ursachenanalyse vor der Reparatur

Stand: 13.11.2026. Grundlage sind die fünf vorhandenen Audits, die isolierten Audit-Timelines und der aktuelle Produktcode. Bestehende Benutzerwelten und Timelines wurden nicht geöffnet oder verändert.

## Verbindlichkeit im Verarbeitungspfad

| Abschnitt | Verbindliche Daten | Risiko |
|---|---|---|
| Eingabe und Intent-Modell | Originaleingabe; Modellantwort ist nur ein Vorschlag | Das Modell kann eine unpassende Aktionsart oder falsche Referenz wählen. |
| Normalisierung und Validierung | Quellspannen, kanonische IDs, Referenz- und Abhängigkeitsprüfung | `other` kann eine mechanische Objektaktion verdecken. Gleichzeitigkeit und gegenseitige Ausschlüsse werden nicht vollständig geprüft. |
| Draft und Linked Executor | Engine-Regeln und Working State; nur bestätigte Effekte und Outcomes sind verbindlich | Ein erfolgloses, aber als `resolved` markiertes Ereignis ohne Effekt kann ein Erfolgs-Outcome erhalten. Dialog- und Beobachtungsziele werden nicht durchgehend gegen den aktuellen Ort geprüft. |
| Narration | Receipts, bestätigte Effekte und kanonischer Zustand | Der zweite Modellaufruf kann aus einer Bitte eine Übergabe oder aus Benutzung eine Aufnahme machen. Der vorhandene Konfliktcheck erfasst nur einen Teil solcher Aussagen, insbesondere bei deutschem Text. |
| Persistenz | Prepared Working State, Receipt, World State | Die bisherigen Live-Audits fanden keinen IndexedDB-Abstand; das ist eine Kontrollgrenze, keine bewiesene allgemeine Fehlerfreiheit. |

## Nachgewiesene Ursachen und Korrekturplan

- **LW-012:** `narrateResolvedIntent` erhält zwar Effekte, aber nicht für alle erwähnten Gegenstände einen expliziten Besitzer. Die nachgelagerte Textprüfung prüft Aufnahmen überwiegend anhand englischer Formulierungen. Korrektur: Erzähl-Evidenz um kanonische Besitzverhältnisse und Ausführungsstatus erweitern; unbelegte physische Erfolgsbehauptungen vor Veröffentlichung abweisen und auf eine receiptbasierte, neutrale Darstellung zurückfallen. Eine NPC-Zusage bleibt Dialog ohne Transfer.
- **LW-014:** Die Intent-Referenzen enthalten NPC-Orte, doch Speech/Question/Observation werden als erfolgreiche Aktionen ohne verbindliche Ziel-Reichweitenprüfung kompiliert. Korrektur: Zielort unmittelbar im abgetrennten Ausführungszustand prüfen und entfernte direkte Aktionen kontrolliert blockieren. Explizite Fernkommunikation bleibt nur über vorhandene Mechanismen erlaubt.
- **LW-015:** Quellspannen und Abhängigkeiten prüfen Reihenfolge, aber nicht, ob eine Anweisung gleichzeitig inkompatible Zustände verlangt. Ein bereits erreichter Ort kann deshalb als zweite erfolgreiche Aktion gelten. Korrektur: Vor der Ausführung einen Konflikt über Intent und Originalspannen erkennen; nur den widersprüchlichen Spielzug abweisen, ohne eine Priorität zu erfinden.
- **LW-016:** Der Intent-Prompt ist klein und separat; danach wird trotzdem der vollständige Szenen-Payload gebaut. `worldReceiptRepairOutputLimit` reserviert mindestens 4096 Ausgabetokens und kann bei wachsendem Welt-/Verlaufsprompt unter 1024 fallen. Der bisherige Preflight überspringt die harte Prüfung bei einem bereits kompilierten Intent, misst den späteren Payload aber trotzdem. Korrektur: diesen Pfad auf seinen tatsächlichen Bedarf begrenzen, pro Aufruf Eingabe-/Ausgabebudget protokollieren und bei nicht erfüllbarem Budget kontrolliert scheitern. Die vorhandene History-Auswahl und Recall-Funktionen nutzen; keine pauschale Kontextvergrößerung.
- **LW-017:** `other` erzeugt ein abgeschlossenes `interaction`-Event ohne technischen Effekt. Korrektur: zielgerichtete Zustandsverben mit nicht registriertem Ziel vor der Engine abweisen; freie, effektfreie Handlungen erhalten keine Behauptung einer mechanischen Zustandsänderung.
- **LW-018:** `item_transfer` löst eine registrierte ID auf, schreibt für manche registrierte Items aber weiterhin nur den Anzeigenamen als Inventarstring. Erst der Folgeturn materialisiert die ID. Korrektur: bei registrierten Transfers die ID sofort schreiben; Legacy-Namen nur beim Lesen eindeutig auflösen und Mehrdeutigkeit sicher behandeln.

Die Änderungen bleiben auf Intent-Vertrag, Draft/Executor, Erzählgrenze und Kontextbudget begrenzt. Die bestehenden Suiten M1/M2 sowie BHC-06 sind bekannte, getrennte Ausgangsfehler.
