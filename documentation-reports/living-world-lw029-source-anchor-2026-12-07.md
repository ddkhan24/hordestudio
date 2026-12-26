# LW-029: Unbestätigte Ausgangsanker

## Befund

Ausgangsstand: `5e93a0277dde055243693cd7dbbdaafa27d44fad`. Der isolierte Test liest den Export `Haus_am_Apfelbaum.horde_world`; er verändert keine produktive Welt oder Timeline. Der Export nennt in der Küche Holztisch, Tassen, Teekanne, Anrichte und Gießkanne, enthält aber keine Tassen-, Tisch- oder Anrichte-Instanzen und keine gespeicherte Tasse-auf-Tisch-Relation. Ein historischer produktiver Sitzungszustand war im Export nicht enthalten.

Gemma erkannte die Originaleingabe bereits vor der Korrektur als zwei `transfer`-Schritte. Ohne IDs erfand es zunächst technische Referenzen (`item_tasse`, `anchor_holztisch`). Der bestehende Kontext-Resolver belegte die Tasse, doch eine erste Modellantwort vermischte die Existenzprüfung mit dem gewünschten Endzustand (`desired_state: on_sideboard`). Der Resolver wies diesen Zustand zurück. Der Debug-Turn zeigte danach ein generisches `other`, obwohl dies der effektfreie Fallback war und nicht die rohe typisierte Intent-Antwort. Daher erschien kein `resolvedIntentRepair`: Der anfängliche Intent enthielt kein `other`.

Nach der Trennung von Intent und Evidenzprüfung erreichten die typisierten Schritte den Resolver. Der verbleibende Blocker war `from_anchor_id`: Der räumliche Reducer behandelt dieses Feld als verbindliche Vorbedingung. Für ein erstmals aus Prosa eingeführtes Item ist die Ankerposition noch unbekannt. Die bloße Herkunftsangabe des Spielers darf sie nicht als bestätigten Weltzustand ersetzen.

## Änderung

- Der Intent erhält nur die Beschreibung des aktuellen Orts (höchstens 1800 Zeichen) als lesenden Kontext. Bekannte IDs behalten Vorrang; unbekannte Objekte werden als Nomen im bestehenden `resolved_intent_v1`-Vertrag übergeben. Weder Intent noch Prosa registrieren allein ein Objekt.
- Der Intent-Prompt unterscheidet die vom Spieler genannte Herkunft von einem gespeicherten `anchorId`. Bei unbekannter Item-Position soll er `from_anchor_id` weglassen. Bei bekanntem Anker und ausdrücklich genannter abweichender Herkunft soll er die behauptete Herkunft für die Widerspruchsprüfung übergeben.
- Falls das Modell bei einer nicht bestätigten Item-Ankerposition dennoch `from_anchor_id` setzt, entfernt die Intent-Normalisierung nur diese unbestätigte Vorbedingung und protokolliert den Grund. Bei mehreren passenden registrierten Items oder einem bekannten Anker bleibt das Feld erhalten. Der `item_transfer`-Reducer und seine Prüfung `item_source_relation_mismatch` wurden nicht geändert.
- Die bestehende Objektauflösung bewertet pro unbekannter Referenz nur Existenz und Identität. Für einen Transfer fordert der Prompt keinen gewünschten Endzustand; eine vermischte Antwort erhält höchstens einen Reparaturversuch. Semantische Fehler laufen in die bestehende Intent-Diagnose statt in einen undurchsichtigen inneren Fallback.
- Im Debug sind anfängliche Klassifikation, Reparaturentscheidung, Objektentscheidungen und Validierungsgrund getrennt sichtbar. Es wurde kein neuer Persistenz- oder Effektpfad eingeführt.
- Beim Speichern eines RPG-Profils wird das immer aktive Grundinventar als `true` berücksichtigt. Andernfalls wurde ein gewähltes Profil fälschlich als `custom` gespeichert.

## Echte Modellläufe

Lokales `gemma4:31b-it-q4_K_M` über Ollama 0.40.21 auf einem getrennten lokalen Dienst (`127.0.0.1:11435`); isolierter Chrome-Browser, aktueller Repository-Code. Keine vollständigen Prompts werden durch diese Regression dauerhaft gespeichert.

| Fall | Ergebnis |
| --- | --- |
| Apfelbaum B, nur Küchenprosa, Deutsch, lokales Binding | Zwei typisierte Transfers. `Tasse` und `Anrichte` durch bestehende Evidenzprüfung `established`. Zwei `item_transfer`-Effekte `changed`; dieselbe Kontext-ID beim Aufnehmen und Ablegen; Zielanker nach Reload stabil. |
| Apfelbaum A, registrierte Tassen mit Menge 3 und Tischanker, Deutsch | Zwei bestätigte Transfers. Der Bestand bleibt mit Menge 2 am Tisch; die bewegte Split-Instanz `cups_2` liegt nach Reload an der Anrichte. |
| Apfelbaum B, Englisch bei deutscher Raumbeschreibung | Zwei bestätigte Transfers und stabiler Reload im lokalen und servergebundenen Binding. |
| Apfelbaum B, Deutsch, servergebundenes Binding | Zwei bestätigte Transfers und stabiler Reload. |
| Andere Objektart: Teekanne aus Küchenprosa | Zwei bestätigte Transfers und stabiler Reload. |
| Nachweislich falsche Herkunft: registrierte Tassen am Tisch, Spieler nennt Anrichte | Gemma gab `from_anchor_id: Anrichte` aus; die kanonisierte Vorbedingung blieb erhalten. Der erste Transfer wurde blockiert, der zweite nicht ausgeführt; keine Transfer-Effekte. |

Beim erfolgreichen Prosa-Fall lautete Gemmas Intent verkürzt `take(item_id: "Tasse")`, `drop(item_id: "Tasse", anchor_id: "Anrichte", relation: "on")`. Die Objektentscheidungen nutzten `author_location_loc_kueche` und direkte Textbelege für `Tassen` und `Anrichte`. Bestätigte Effekte waren `contextual_object_introduce`, `item_transfer` zur Spielerhand, `contextual_object_introduce` für den Zielanker und `item_transfer` zurück in den Raum. Die Tischherkunft wurde nicht als Ankerzustand gespeichert.

## Regressionen

- 38 deterministische Core-, Intent-, Object-, Spatial-, Inventory-, NPC- und Persistenztests: bestanden.
- Neue Spatial-Regression: bestätigter, unbekannter und widersprüchlicher Ausgangsanker; anderer Raum; NPC-Besitz und NPC-Aufnahme; mehrdeutiger Name; Mengensplit, ID-Stabilität, Reload und blockierter Rollback: bestanden.
- Neun isolierte Browser-Regressionen: acht unmittelbar bestanden. Die RPG-Profil-Regression enthielt eine veraltete Erwartung an ein abschaltbares Grundinventar; nach Korrektur des Tests und der Profil-Speicherung bestand auch sie.
- Semantic-Repair-Browserregression für `other`, zusammengesetzte Handlungen und nicht unterstützte Operationen: lokales und servergebundenes Binding bestanden.
- `node --check` und `git diff --check`: bestanden.

## Grenzen und manuelle Abnahme

Der Welt-Export enthält nicht den historischen Browser-Sitzungszustand. Die bytegenau damals geladene JavaScript-Version lässt sich rückwirkend nicht belegen; der aktuelle Servercode stimmte beim Abruf mit dem Repository überein. Die reproduzierte Zwei-Aufruf-Kette erklärt jedoch das `other` im Debug als Fallback nach typisiertem Intent.

Für die manuelle Abnahme eine Kopie der Welt laden, die Originaleingabe in der Küche ausführen und im Debug zwei `transfer`-Schritte, die Objekt-Evidenz, zwei bestätigte `item_transfer`-Effekte sowie denselben bewegten Item-ID-Wert prüfen. Nach Reload die Position kontrollieren. Danach mit einer registrierten Tasse eine falsche Herkunft nennen: Es darf kein Transfer bestätigt werden. Produktive Nutzerwelten und Timelines bleiben unberührt.

Kein Commit und kein Push.
