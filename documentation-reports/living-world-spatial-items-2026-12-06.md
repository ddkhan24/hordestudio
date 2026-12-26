# Living Worlds: räumliche Gegenstände (06.12.2026)

## Ursache und bestehende Architektur

Der bisherige Linked-Action-Pfad besaß `item_transfer` nur für Ort→Akteur,
Akteur→Ort und Akteur→Akteur. Eine Beziehung zu Tisch, Anrichte oder Regal
fehlte. `buildWorldResolvedIntentDraft` übersetzte nur `take`, `drop`, `give`
und `consume`. Dadurch konnte ein Oberflächenwechsel als physische
`interaction` mit `status: completed`, aber `effects: {}` durchlaufen. In
`executeLinkedActions` genügte ein bezeugtes Interaktionsereignis als
Erfolgsbeleg für einen effektfreien physischen Vorgang. Ein Scene-Draft-Fallback
mit `request: "continue"` konnte diese Lücke besonders leicht auslösen.

Autorisierte Szenengegenstände stammen bereits aus `location.items` und werden
durch `seedAuthoredSceneItems` als `entities` mit `sceneOrigin` und Zustand in
`session.entityStates` angelegt. Dynamische Einführung nutzt weiterhin
`item_introduce` beziehungsweise `contextual_object_introduce` mit den
bestehenden Evidenz- und Regelprüfungen. Beschreibungsprosa allein ist keine
verbindliche Itemquelle. Das optionale Inventarmodul steuert weiterhin
`item_transfer`, `item_consume` und `item_introduce`.

## Änderungen

- `worlds/effect-registry.js`: `item_transfer` akzeptiert `anchor_id`,
  `from_anchor_id` und die sprachunabhängige Relation `on`, `under` oder `near`.
- `worlds/linked-world-actions.js`: derselbe Reducer prüft Akteur, Ort,
  Quelle, Zielanker, Erreichbarkeit, Container und Mengen. Ein lokaler
  Ort→Ort-Transfer ersetzt die Ankerrelation. Bei einer Teilmenge entsteht
  eine einzelne Instanz mit stabiler ID und `splitFromId`; die Restmenge
  behält ihre ID. Teil-Pickups verwenden dieselbe Trennung. Eine explizit
  geleerte Container- oder Ankerrelation überschreibt auch alte
  Startdefinitionen. Bestätigte Effekte enthalten Akteur, Quell- und
  Zielzustand sowie neu abgetrennte Instanzen.
- `worlds/resolved-intent.js` und `app.js`: der Intent-Vertrag kennt nun
  `move` und Ankerreferenzen; `buildWorldResolvedIntentDraft` erzeugt daraus
  den bestehenden `item_transfer`. Deutsche und englische Eingaben werden
  auf dieselben IDs, Operationen und Relationen abgebildet. Der Prompt zeigt
  registrierte lokale Anker und aktuelle Itempositionen. Die Nach-Erzählung
  erhält diese Positionen aus dem bestätigten Zustand.
- `worlds/npc-goal-actions.js`: NPC-Zieloptionen können registrierte Items
  aufnehmen, ablegen, lokal umstellen und an anwesende Akteure weitergeben.
  `executeNpcGoalStep` verwendet unverändert `executeLinkedActions` und den
  gemeinsamen Reducer. Zieloptionen sind Vorschläge; blockierte Effekte
  ändern den Weltzustand nicht.
- `app.js`: autonome Debug-Aktivitäten erhalten eine stabile rundenbezogene
  Turn-ID, auch wenn ein älterer Receipt keine `turn_id` trägt.
- `worlds/linked-world-actions.js`: eine effektfreie physische Aktion mit
  `request: "continue"`, `"look"` oder `"init"` kann nicht mehr durch ein
  bloßes Interaktionsereignis als Erfolg gelten. Liegt ein strukturierter
  Transfer-Intent vor, muss die zugehörige Teilhandlung außerdem einen
  tatsächlich geänderten `item_transfer`- oder `item_consume`-Effekt haben.

Geänderte Tests: `scratch/world_scene_items_audit.js`,
`scratch/world_generalized_response_audit.js` und
`scratch/world_physical_reachability_audit.js`. Neu:
`scratch/world_spatial_item_regression.js`.

## Prüfungen

Die neue Regression prüft DE/EN-Intent-Auflösung und Sprachwechsel in beiden
Richtungen bei unveränderter Objekt-ID, eine von drei Instanzen,
NPC-Aufnahme und -Übergabe, NPC-Raumtransport und Ablage, konkurrierenden
Zugriff, Fernzugriff, Reload per serialisiertem Prepared State, abhängige
Teilaktionen, fehlenden physischen Effekt und `module_disabled`. Die
bestehende Szenenitem-Suite prüft zusätzlich echte `working.commit`- und
Save/Rollback-Pfade. Alle 34 deterministischen Suiten aus
`scratch/living_worlds_core_consistency_20261113/run_regressions.ps1`
bestanden, ebenso die neue Regression und `node --check` für die geänderten
JavaScript-Module. `git diff --check` meldete keine Patchfehler.

Der Playwright-eigene Chromium fehlte. Über die vorhandene Harness-Option
`HORDE_BROWSER_EXECUTABLE` liefen elf Browser-Suiten mit dem bereits
installierten Chrome außerhalb der Prozesssandbox erfolgreich:
Debug-Aufzeichnung, Resolved Intent samt Save/Reload, NPC-Reaktionen,
Scene Draft, NPC-Zieltick, zwei Persistenzprüfungen, Receipt-Grenze,
Linked-Action-Kette, negierte Bewegung und RPG-Modi. Es wurde kein Browser
nachinstalliert. Ein echter
Modelllauf mit der konkreten Nutzerwelt fand nicht statt.
Die zusätzlich gestartete mehrsprachige Browsermatrix bestand mit 29
deutschen, englischen und gemischten Fixture-Fällen.

## Grenzen und manuelle Prüfung

Die automatische Freigabe lehnte eine Änderung ab, die `item_transfer` bei
Ort→Ort-Bewegungen trotz deaktiviertem Inventarmodul zugelassen hätte. Deshalb
bleibt `module_disabled` für **alle** `item_transfer`-Vorgänge verbindlich.
Eine spätere Trennung zwischen allgemeinen räumlichen Objekten und optionalem
Spielerinventar braucht eine ausdrücklich freigegebene Modulpolitik.

Eine Oberfläche muss als registrierte Entität am aktuellen Ort vorliegen.
Ein Item muss aus `location.items`, einer bereits gespeicherten Entität oder
einer nach bestehenden Regeln autorisierten Einführung stammen. Nur in
Beschreibungstext erwähnte Tassen oder Anrichten werden derzeit nicht
automatisch in verbindliche Objekte umgewandelt.
Bereits registrierte und zusätzlich als `location.items` angegebene
gleichnamige Bestände mit verschiedenen Ankerrelationen werden getrennt
behandelt. Ob sie identisch sein sollen, ist ohne eindeutige ID oder
Herkunftsangabe nicht beweisbar. Die automatische Freigabe lehnte eine
Zusammenführung allein nach Namen ab, weil sie getrennte Bestände vermischen
könnte.

Für ein generisches
effektfreies physisches Scene-Draft-Ereignis ohne gebundenen Transfer-Intent ist
die semantische Erfolgssperre nicht vollständig; die neue Sperre deckt den
beobachteten `continue`-Pfad und gebundene Transfer-Intents ab. Ohne
Live-Modelltest mit der Nutzerwelt ist das
Abnahmekriterium für die konkrete Nutzerwelt nicht endgültig nachgewiesen.

Für „Unter dem Apfelbaum“ in **einer Kopie** der Welt und einem neuen
Testspielstand prüfen:

1. Im Debugzustand kontrollieren, dass Tisch und Anrichte registrierte lokale
   Entitäten sind und die Tassen als Iteminstanzen oder `location.items`-Menge
   vorliegen. Falls nicht, die strukturierten Weltangaben ergänzen.
2. „Ich nehme eine der Tassen vom Holztisch und stelle sie auf die Anrichte
   neben die Gießkanne.“ ausführen. Im Receipt nach `item_transfer` mit
   `actor_id: player`, kanonischer Item-ID und `anchor_id` der Anrichte suchen.
   Bei drei Tassen müssen danach zwei auf dem Tisch und genau eine an der
   Anrichte stehen; bei einer abgetrennten Instanz `splitFromId` prüfen.
3. Spielstand speichern, neu laden und auf Englisch nach der Tasse fragen.
   Den strukturierten Zustand, nicht nur den Erzähltext, vergleichen.
4. Elif dieselbe Tasse aufnehmen, in einen anderen Raum tragen, ablegen und
   an Jonas weitergeben lassen. Jeden NPC-Effekt, die Turn-ID und den
   gespeicherten Zustand nach Reload prüfen. Einen konkurrierenden Zugriff
   des Spielers versuchen; er darf keinen zweiten Erfolg erhalten.

Es wurden keine Nutzerwelten geändert, keine Commits und kein Push ausgeführt.
