# Living Worlds: Submission Vault, LW-01 bis LW-15 (08.12.2026)

## Grundlage und Abgrenzung

Die Datei `C:/Users/Frieder/Downloads/The_Submission_Vault (2).horde_world` wurde lesend ausgewertet. Sie enthält unter `locations[loc_antechamber].items` den String `Wooden table with three pairs of handcuffs`; `worldStructure.nodes[].contents` wiederholt ihn als generierten Ortsindex. Ein eigenständiges Objekt für genau diese drei Paar fehlt. Das separat angelegte `item_steel_handcuffs` heißt `Heavy-Duty Steel Handcuffs` und beginnt in `loc_storage`. Ein weiteres authored Objekt `ent_1791702539759` heißt `Wooden Storrage box` und beginnt im Antechamber. Die Datei enthält keine Session, keine 17-Turn-Debugspur und keinen Receipt der ursprünglichen Testreihe.

Für die Regression wurde nur eine isolierte Browserwelt verwendet. Der dort ausschließlich über den Items-Tab angelegte Testgegenstand `LW15 Canonical Amber Token 1208` wurde nicht in die Nutzerwelt oder ihre Raumbeschreibung geschrieben. Die ursprüngliche Exportdatei wurde nicht verändert.

## Gemeinsame Ursache

Die Runtime besitzt bereits `world.entities`, `session.entityStates`, `quantity` und einen atomaren `item_transfer`. Der Legacy-Raumeintrag war jedoch weder ein kanonisches Item noch als Menge interpretierbar: `seedAuthoredSceneItems` erkannte Mengen nur am Stringanfang. Vor dem ersten Linked-Transfer bekam die Intent Resolution den rohen Freitext statt der später erzeugten ID. Nach der Materialisierung blieben derselbe Freitext und der generierte Ortsindex als potenziell veraltete Erzählquelle verfügbar. Diese Übergänge erklären LW-02, LW-09 und wesentliche Teile von LW-01/LW-04/LW-10, ohne für jede Formulierung einen eigenen Objektbestand anzulegen.

## LW-01: Erste Gegenstandsaufnahme

**Teilweise bestätigt; ursprünglicher `main → receiptRepair`-Pfad nicht reproduziert.** Der normale V3-Spielerturn soll laut aktuellem `executeWorldTurn` über Resolved Intent laufen; `init`, `look` und `continue` überspringen ihn. Die bereitgestellte Welt hat `kernel.enabled`, `sceneDrafts`, `resolveFirst` und `serverBindings` auf `true`. Der gemeldete Debugpfad mit `intent:null` und `main` lässt sich allein aus dieser Datei deshalb nicht erklären. Er kann auf einen anderen laufenden Code-/Sessionstand oder eine andere Turnart hinweisen; das bleibt eine Hypothese. Der genaue 41,468-ms-Fehler wurde ohne ursprüngliches Debugartefakt und Live-Modell nicht erneut ausgeführt.

**Änderung:** `previewAuthoredSceneItems` stellt vor der Intent Resolution dieselben stabilen Stock-IDs bereit, die der Linked-Executor beim Commit materialisiert. Die Vorschau mutiert die kanonische Welt nicht. Die Regression bestätigt, dass die erste Entnahme ohne vorangegangene Tischuntersuchung den Bestand von drei auf zwei reduziert. Sie bestätigt keinen Live-Modellturn und keinen früheren Receipt-Repair-Fehler.

## LW-02: Ursprüngliche Mengen

**Ursache bestätigt und behoben.** Der Parser erkannte `three pairs` nur am Zeilenanfang und behandelte den gesamten Tischsatz als ein Objekt der Menge eins. Die gemeinsame Parserfunktion erkennt nun auch `... with three pairs of ...` und materialisiert `pair of handcuffs` mit `quantity:3`. Die getestete Entnahme einer Einheit hinterlässt zwei; die Entnahme der restlichen zwei hinterlässt null. Die ursprüngliche Position „auf dem Tisch“ bleibt ohne kanonisches Tischobjekt nur Freitext; der Test belegt den Ortsbestand, keine strukturierte Ankerrelation.

## LW-03: Zwei Inventarereignisse

**Doppelbuchung im untersuchten Linked-Pfad widerlegt.** Ein isolierter Receipt mit zwei abgeschlossenen Inventarereignissen, eines mit Name und eines mit ID, und genau einem `item_transfer` wurde akzeptiert. `confirmedEffects` enthielt genau einen Transfer; Inventar plus Restbestand änderten sich um genau eine Einheit. Die doppelten Receipt-Ereignisse sind weiterhin redundante Protokollierung. Eine allgemeine Deduplizierung beliebiger Receipt-Quellen wurde nicht eingeführt.

## LW-04: Rückfrage bei Mehrdeutigkeit

**Fallback-Symptom im Code bestätigt; gezielt verbessert.** `buildWorldResolvedIntentFailureDraft` gab bei mehrdeutigen Referenzen bisher eine generische Stillstandsmeldung mit `needs_clarification` aus. Bei `ambiguous_intent_*` fragt er jetzt nach Standort oder unterscheidendem Merkmal und nennt die unklare Referenz. Für „alle“ verwendet die normalisierte `take`-Aktion den verfügbaren Bestand der kanonischen ID; die Menge ist kein zweites Objekt. Der Test prüft den Rückfragetext und den Transfer der Restmenge. Ein echter Modelllauf mit dem Originalsatz wurde nicht durchgeführt.

## LW-05: Identische NPC-Zielkandidaten

**Kein Duplikatfehler bestätigt.** `selectNpcGoal` dedupliziert Definitionen nach getrimmtem Zieltext, bevor es Kandidaten bewertet. Die authored Zielpools von Cassy, Alexis und Linda enthalten in der Datei keine gleichen Zielstrings. Wiederholte identische Einträge in aufeinanderfolgenden Debugturns können neue Bewertungen desselben Ziels sein. Ohne die vollständigen 17 Debugturns ist nicht feststellbar, ob innerhalb eines einzelnen `goalSelection.candidates` tatsächlich Duplikate standen. Keine Änderung am Zielranking.

## LW-06: Nicht ausführbare NPC-Ziele

**Kein Fehler bestätigt.** `executable:false` bedeutet in `selectNpcGoal`: kein authored Aktionsschritt, keine passende lokale Option und kein gespeicherter Vorschlag. `awaiting_goal_decision` ist der Wartezustand für eine konkrete Entscheidung. Das ist keine Aussage, dass die NPCs den Raum verlassen könnten. Die Raumgrenzen der Testwelt wurden nicht gelockert. Die Agentenentscheidung für mögliche Handlungen innerhalb des Raumes müsste mit einer vollständigen Zielvorschlags- und Effektspur geprüft werden.

## LW-07: Herkunft der Weltnachrichten

**Codequelle identifiziert; konkreter Übergang nicht rekonstruiert.** `driftLocationStates` verändert Gefahr/Wohlstand höchstens schrittweise auf Basis von `locationPressure`. Erst beim Übertritt einer Gefahr- oder Wohlstandsbandgrenze schreibt es die Meldung `has settled; people move more freely there again.` mit `playerVisible:false` und ortsgebundenen Zeugen. Sie stammt damit aus der allgemeinen Orts-/Society-Simulation, nicht aus einer beobachteten Spielerhandlung und nicht aus einem Faction-Receipt. Für künftige Turns schreibt `location_state_drift` nun Vorher-, Nachher- und Zielwerte sowie die Bandwechsel ins Debugprotokoll. Die konkreten Nachrichten der Testreihe sind ohne damaligen Ortszustand nicht nachgerechnet.

## LW-08: Zeitstempel

**Differenz nicht als Fehler bestätigt.** `runLivingWorldTick` simuliert NPC-Schritte mit `simulationMinute` und setzt `sess.worldClock` während eines Schritts kurz auf diese Minute; anschließend wird die vorherige Clock-Struktur wiederhergestellt. Der Prompt ruft später `getWorldTimeData` auf. Ein Unterschied zwischen einem NPC-Debugereignis und einem anderen Kontext kann deshalb Start-/Ziel- oder Zwischenschrittzeit bezeichnen. Für die beobachteten 490/485 fehlen die zugehörigen Clock-, Turn- und Auditdaten; eine veraltete Narration ist damit weder belegt noch ausgeschlossen. Das Turn-Audit enthält nun `clockPhases` mit Vor-/Nach-Simulationsminute, letzter NPC-Simulationsminute und Narrationsminute. Die Uhrmutation selbst blieb unverändert.

## LW-09: Statischer Raumtext gegen dynamischen Bestand

**Konflikt im Lore-Pfad bestätigt und behoben.** `HordeWorldLore.context` führte zuvor `locations[].items` auch nach dem Seeding unverändert in `places[].contents` auf. Bei einer gestarteten Session verwendet es jetzt den aktuellen `entityStates`-Bestand und unterdrückt die alten Listeneinträge. Die Regression prüft: nach einer Entnahme erscheint die dynamische Handfesselposition, nicht mehr `three pairs ...`; nach Entnahme aller Einheiten ist sie aus den aktuellen Contents verschwunden. Der authored String und der generierte `worldStructure`-Index bleiben als Startdefinition erhalten.

## LW-10: Zählen

**Ursache im Beobachtungspfad bestätigt und verbessert.** Die besondere Beobachtungsantwort für ein kontextuelles Objekt meldete lediglich dessen Anwesenheit. Für eine einzelne `observation` mit Zählformulierung und kanonischer Item-ID ermittelt die Engine jetzt die Summe der am aktuellen Ort befindlichen Einheiten aus `entityStates`/Definition und gibt die Zahl direkt aus. Die Regression prüft 2 und 0 nach den jeweiligen Transfers. Der Sprach-/Intentpfad muss weiterhin die Zählabsicht und Ziel-ID korrekt erkennen; ein Live-Modelltest steht aus.

## LW-11: Versteckte Rauminhalte

**Bestätigt und bearbeitbar gemacht.** Die Location-Übersicht zeigte `locations[].items` bislang nicht, obwohl die Runtime sie liest. Der Location-Inspector zeigt und bearbeitet nun diese Legacy-Startliste als JSON-Array. `worldStructure.nodes[].contents` ist ein generierter Index aus Ortsliste plus authored Items, keine zweite editierbare Quelle; World Studio synchronisiert ihn aus den authored Daten. Der Browser-Test sieht die drei Paar im neuen Feld. Für neue kanonische Gegenstände ist der Items-Tab vorgesehen.

## LW-12: Truhe und „Wooden Storrage box“

**Autorabsicht offen.** In `locations[].items` steht eine Truhe mit Kleidung; separat existiert `ent_1791702539759` mit eigenem Namen, eigener ID, Beschreibung und Startort. Der generierte Ortsindex enthält beide. Der Code führt sie nicht anhand ähnlicher Beschreibungen zusammen. Ob die Welt zwei Gegenstände oder eine doppelte Autoreneingabe meint, lässt sich nicht technisch entscheiden. Keine automatische Zusammenführung oder Löschung.

## LW-13: Mengenverwaltung im Objekteditor

**Fehlendes Feld bestätigt und ergänzt.** Der Items-Inspector bietet nun „Initial quantity“ (1–100), direkt auf dem bestehenden Entity-Feld `quantity`. Ein Session-Transfer schreibt die aktuelle Menge nach `entityStates`. Die separate wiederverwendbare Item-Katalogdefinition hat bereits ein eigenes Mengenfeld und wurde nicht mit World-Instanzen vermischt.

## LW-14: Initialer und aktueller Standort

**Darstellungslücke bestätigt und verbessert.** Sessiongebundene `ctx_`- und `scene_`-Entitäten stehen in `world.entities`, tragen aber `sessionOrigin` und sind nur in ihrer Timeline sichtbar. Der Items-Inspector zeigt für sie jetzt eine schreibgeschützte aktuelle Platzierung und Menge statt eines irreführenden „Unplaced item“-Startortes. Authored Items zeigen weiterhin editierbaren Startort und Startmenge. Der isolierte UI-Test bestätigt die Unterscheidung. Eine Session-Entität wird durch diese Anzeige nicht zur wiederverwendbaren Katalogdefinition; beim Löschen einer Timeline entfernt `removeWorldTimelineOwnedContent` ihre sessiongebundenen Entitäten.

## LW-15: Items-Tab bis zur Runtime

**Isolierter Pfad bestanden; Live-Modell- und echte Dateioperationen offen.** Ein eindeutig benannter Gegenstand wurde ausschließlich über den Items-Tab angelegt, mit Beschreibung, `quantity:2` und `startLocation:loc_antechamber`. `seedAuthoredItemStates` initialisiert ihn nun ausdrücklich in `session.entityStates`, auch bei Reset. Der Test prüft Sichtbarkeit über die Item-Definition, Auffindbarkeit der Beschreibung im bestehenden World-Lore-Paket bei gezielter Nachfrage, Aufnahme, Ablage, erneute Aufnahme, stabile ID und keine kontextuelle Kopie. JSON-Speichern/Laden und der vorhandene `validateWorldData`-Importvalidator erhalten ID, Ort, Menge und Beschreibung. Die UI-Downloads für `.horde_world` und `.horde_campaign`, ein echter Server-Save/Reload sowie ein Live-Modellturn wurden nicht ausgeführt. Der Template-Export enthält laut Code keine gespielten Timelines; ein Campaign-Export ist dafür vorgesehen.

## Verifikation und Grenzen

- `node --check` für geänderte JS-Dateien und `git diff --check`: bestanden.
- `scratch/world_spatial_item_regression.js` und `scratch/world_contextual_chain_regression.js`: bestanden.
- `scratch/world_submission_vault_regression.js` mit installiertem Chrome: bestanden. Er prüft die bereitgestellte Weltdatei lesend, ein isoliertes Items-Tab-UI, Startzustand, Transfers, Lore-Contents, Beschreibung, Rückfrage und JSON-Roundtrip.
- Die ursprüngliche Modell-/Receipt-Sequenz und 17 Spieleraktionen lagen nicht als ausführbare Spur vor. Die offenen Befunde sind deshalb ausdrücklich keine bestätigten neuen Runtimefehler.
- Eine vorgeschlagene zusätzliche Übermittlung authored Item-Beschreibungen im Resolved-Intent-Prompt an einen Modellanbieter wurde von der automatischen Freigabeprüfung wegen möglicher sensibler Weltinhalte abgelehnt und nicht eingebaut. Die vorhandene World-Lore-Suche liefert die Beschreibung bei gezielter Item-Nachfrage im isolierten Test bereits ohne diese Änderung.
