# Living Worlds: Turnpfade und physische Effektbelege (07.12.2026)

## Ergänzung 09.12.2026: manuelle Spieltests

Der technische Status `committed`/`turnResolution.status: clean` bestätigt weiterhin nur Speicherung und fehlerfreie Verarbeitung. Das neue Feld `audit.actionExecution` zeigt getrennt den semantischen Handlungsstatus, die Einzelresultate und Intent-/Reparaturdiagnostik. Ein nicht auflösbarer Intent kann als effektfreier Turn persistiert werden, ohne `turnCount`, Weltuhr, NPC-Schedules oder den Living-Worlds-Tick weiterzuschalten. Ein in der Spielwelt tatsächlich ausgeführter gescheiterter Versuch bleibt ein normaler Turn. Die Browserfixture-Regressionsprüfung deckt den lokalen und servergebundenen Pfad ab.

Für `appearance`/`activity` bleibt ein fehlender Akteur ein Risiko, wenn ein Modell eine kontextabhängige Aufforderung falsch als Spielerhandlung klassifiziert. Ein eindeutig vorangestellter authored NPC-Name mit Anredezeichen wird nun als Spielerrede normalisiert; ausdrücklich NPC-zugeschriebene Handlungen aus einem Spieler-Intent werden abgelehnt. Abgekürzte Äußerungen ohne eindeutige Anrede benötigen weitere Kontextprüfung. Details und die offenen Befunde stehen in `../../LIVING_WORLDS_MANUAL_TEST_FIXES.md`.

## Bestandsaufnahme des produktiven Codes

| Pfad | Auswahl und Verarbeitung | Autorität |
| --- | --- | --- |
| Resolved Intent | Bei einem normalen V3-Spielerturn mit `resolveFirst` interpretiert `interpretWorldAction` die gesamte Eingabe als `resolved_intent_v1`. `HordeResolvedIntent` prüft Quellspannen, Arten und Referenzen. `HordeContextualObjectResolution` kann belegte neue Referenzen einführen; Dynamic Discovery ist ein gesonderter optionaler Pfad. `buildWorldResolvedIntentDraft` liefert einen V3-Entwurf. | Keine Mutation durch den Interpreter. Erst Binding/Compiler und `executeLinkedActions` führen registrierte Effekte aus. |
| Hauptmodell und Scene Draft | `app.js` sendet `commit_world_turn` bzw. den JSON-Transport. V3 wird durch `HordeWorldSceneDraft.compile` geprüft, lokal oder über `/worlds/bind-turn` mit `HordeWorldTurnBinding` gebunden. `scene_draft_v2` und abgeschaltete Scene Drafts behalten ältere Kompatibilitätspfade. `init`, `look` und `continue` überspringen den Spieler-Intent. | V3 benutzt `HordeWorkingState`, `HordeEffectRegistry` und `executeLinkedActions`. Ältere Protokolle nutzen die bestehenden Receipt-/Audit-Validatoren und Legacy-Änderungen. |
| Receipt Repair und Fallback | Fehlender, ungültiger oder abgelehnter Haupt-Receipt kann `receiptRepair` auslösen. Reparierte Scene Drafts gehen erneut durch denselben Binder, Compiler und Executor; `repairLosses`/`repairEventLosses` schützen bereits geprüfte Teile. Weitere Fallbacks umfassen Inline-Receipt, Root-Feld-Normalisierung, Recovery Draft und effektfreien Intent-Fehler-Draft. | Ein Reparaturaufruf hat keine eigene Schreibautorität. Nur ein akzeptierter Working-State-Kandidat wird persistiert. |
| NPC und Commit | NPC-Zielschritte verwenden `executeNpcGoalStep` und denselben Linked-Executor. Der Spielerturn prüft Kandidat und Receipt, ruft `persistPreparedWorldTurn` auf und veröffentlicht erst danach Welt, Sitzung, History und Audit. Savepoints/Rollback verhindern Teilmutationen bei verworfenen Kandidaten. | `confirmed_effects`, `action_results` und gespeicherte `entityStates` sind die Effektbelege; `audit.accepted` zählt akzeptierte Ereignisse, nicht Transfers. |

`sceneDraftProtocol`, `sceneDrafts`, `kernel.enabled`, `resolveFirst`, `serverBindings`, `effectMode`, die Spielregelmodule und Dynamic Discovery stammen aus Welt- und Sitzungszustand. `normalizeWorldKernelConfig` setzte bisher ein gespeichertes `resolveFirst:false` unverändert um. Die Browserregressionen hatten dieses Feld nicht und erhielten dadurch den Default `true`.

## Befund am gemeldeten Turn

Der bereitgestellte Debugdatensatz belegt `scene_draft_v3`, `main → receiptRepair`, `repair_scene_draft`, `intent:null`, `binding:null`, ein abgeschlossenes `activity`-Ereignis und keine `confirmed_effects`/`item_transfer`. Eine Änderung der Tassenposition ist dadurch nicht belegt. `binding:null` allein unterscheidet einen lokalen Binder nicht sicher von einem fehlenden Binding. Der gespeicherte Wert von `resolveFirst` ist aus diesem Datensatz nicht direkt ablesbar; `false` ist wegen der Aufrufreihenfolge bei normaler Eingabe die naheliegende Erklärung. Das Fehlen eines `latestActionText` wäre eine weitere Verzweigung, ist bei der sichtbaren Spielereingabe aber weniger plausibel.

In der aktuell geöffneten Oberfläche war die zugehörige Sitzung **„Haus am Apfelbaum – NPC-Testwelt“, New Timeline 2** mit Gemma4 sichtbar. Im World Studio waren Kernel aktiviert, Receipt Repair auf *Adaptive*, **Inventory deaktiviert**, Dynamic Object Discovery deaktiviert und gewöhnliche kontextuelle Objekte erlaubt. `serverBindings`, `effectMode` und der versteckte gespeicherte `resolveFirst`-Wert waren dort nicht sichtbar. Die Oberfläche zeigte denselben Tassen-Input und den effektfreien Erfolgstext. Diese Feststellungen sind read-only; es wurde keine produktive Nutzerwelt bearbeitet.

Die V3-Ausführung akzeptierte bisher `kind:physical` mit `activity` oder `interaction` als Erfolgsbeleg, auch wenn ein dauerhafter Transfer erforderlich war. `receiptRepair` konnte daher einen formal akzeptablen, aber effektfreien Entwurf liefern. Bei ausgeschaltetem Inventory muss `item_transfer` durch die bestehende Modulregel blockiert werden; diese Sperre darf nicht durch ein `activity`-Ereignis umgangen werden.

## Änderungen

1. `app.js`: Jeder normale V3-Spielerturn nutzt jetzt den bestehenden Resolved-Intent-Pfad, auch wenn ein älterer Weltstand `resolveFirst:false` trägt. Ein fehlgeschlagener Intent fällt auf den vorhandenen effektfreien Antwort-Draft zurück und nicht auf einen freien physischen Scene Draft. Die ursprüngliche und effektive Pfadkonfiguration wird im Audit und im Debugturn erfasst.
2. `app.js` und `worlds/linked-world-actions.js`: Der Linked-Executor verlangt für kanonisch erkannte Transfers, Zustandsübergänge und Outfitwechsel einen tatsächlich geänderten Effekt des passenden Registry-Typs. Ein `activity`- oder `interaction`-Ereignis kann diesen Beleg nicht ersetzen. Zulässige zustandsfreie Aktionen bleiben möglich.
3. `app.js`: Bei einer durch Modulgrenzen blockierten servergebundenen Aktion nennt die sichtbare Antwort das deaktivierte Modul. Die nachgelagerte Narration ersetzt diesen bestätigten Ablehnungsgrund nicht. Bei einer einzelnen blockierten Aktion wird auch `action_resolution.status` auf `blocked` gesetzt.
4. `scratch/world_resolved_intent_browser_audit.js` und `scratch/world_spatial_item_regression.js`: Alt-Konfiguration mit `resolveFirst:false`, beide Binding-Modi, Effektbelege, Save/Reload, Fallbacks und effektfreie Scheinbelege für Transfer/Tür/Outfit; servergebundene Ablehnung bei ausgeschaltetem Inventory.

Es gibt keinen neuen Interpreter, Objekt-Store, Transfer-Reducer oder Persistenzpfad. Die bereits vor diesem Auftrag uncommitteten Änderungen an Objektauflösung, Binding und Spatial-Items wurden beibehalten.

## Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| `node --check` für geänderte JS-Dateien und `git diff --check` | Bestanden. |
| 34 vorhandene Node-Suiten aus `run_regressions.ps1`, ohne alte Logdateien zu überschreiben | 34/34 bestanden. |
| `world_spatial_item_regression.js`, `world_contextual_chain_regression.js` | Bestanden: IDs, Split, Relationen, NPC-Transfer, Modulgrenze, Rollback und Reload. |
| Vollständiger Chrome-UI-Fixtureturn mit `HORDE_LEGACY_RESOLVE_FIRST=1`, lokales und servergebundenes Binding | Beide bestanden: DE/EN, zusammengesetzte Transfers, Tassenfall, zwei bestätigte `item_transfer`-Effekte, `cups_2`, Zielanker und Save/Reload. Debug zeigt gespeichertes `false`, effektives `true`; der Hauptmodellpfad für diese physische Eingabe wird nicht mehr benutzt. |
| Servergebundener Browserturn mit Inventory aus | Bestanden: `blocked`, keine bestätigten Transfers, unveränderter Objektzustand und konkreter sichtbarer Modulhinweis. |
| Echter lokaler Gemma-Turn mit der neuen Alt-Konfiguration | **Nicht durchgeführt:** Der Modellladeversuch endete vor dem ersten Turn nach Timeout. Die früheren Live-Gemma-Ergebnisse stammen von der vorherigen Konfiguration. |
| Produktive Nutzersitzung | Read-only in der Oberfläche geprüft; kein neuer Turn und kein Reload mit dem geänderten Code, um die Nutzerwelt nicht zu verändern. |

## Grenzen und nächste manuelle Prüfung

Die hier nachgewiesene Invariante gilt für normale V3-Spielerturns. Die alten V2- und kernel-/scene-draft-abgeschalteten Kompatibilitätspfade sowie frei formulierte autonome NPC-Ziele sind damit noch nicht vollständig Ende zu Ende auf dieselbe semantische Vorprüfung gebracht. `main` und `receiptRepair` wurden als vorhandene produktive Pfade analysiert; der neue Test prüft deren früheren physischen Einstieg durch Umschalten der Alt-Konfiguration, aber keine neue Live-Modellantwort auf einem solchen alten Pfad. Eine vollständige Abnahme aller geforderten Modi und der echten Nutzersitzung wäre daher verfrüht.

Für den nächsten manuellen Test zuerst den lokalen Server neu starten und die Seite neu laden. Dann in **einer Kopie** der Welt und Timeline den Tassen-Satz erneut ausführen. Bei weiterhin deaktiviertem Inventory muss das Ergebnis `blocked` sein, `confirmed_effects` leer bleiben und die Antwort das Modul nennen. Für den positiven Transferfall Inventory in der Kopie einschalten, dieselben belegten Objekte und Anker prüfen und den Satz erneut ausführen. Im Debug `pathConfig`, `resolvedIntent`, `intentValidation`, zwei `item_transfer`-Effekte, die tatsächlich bewegte ID, `splitFromId`, `anchorId`, `relation:on`, `action_results` und Save/Reload vergleichen. Reroll/Rollback darf weder einen zweiten Becher noch einen zweiten Transfer erzeugen. Einen echten Gemma-Turn erst nach erfolgreichem Modellstart als Live-Nachweis zählen.
