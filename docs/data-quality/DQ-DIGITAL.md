# DQ-DIGITAL · Funktionsrollen von Decodern

Stand 21.12.2026 · Format 0.1.0 · Vergleich mit e694b8c

## Ergebnis

| Kennzahl | Ausgang | Nach der Prüfung |
| --- | ---: | ---: |
| Zulässige Rollen | 18 | 66 |
| Dokumentierte Tastenbelegungen | 3.496 | 3.496 |
| Spezifische Rolle | 2.163 | 3.173 |
| OTHER | 1.294 (37,0 %) | 323 (9,2 %) |
| Ohne Rollenangabe | 39 | 0 |

971 Belegungen aus OTHER erhielten eine spezifische Rolle. Alle 39 fehlenden Rollen wurden ergänzt und 364 bereits zugeordnete Rollen korrigiert oder präzisiert. Von den 1.374 Änderungen betreffen 67 fünf Märklin-Artikel und 1.307 insgesamt 158 Minitrix-Artikel. Der Vergleich mit Git zeigt ausschließlich geänderte Rollen und die beiden Katalogrevisionen. Tasten, Texte, Reihenfolge, Quellen, Vorbilder und Ausstattung blieben erhalten.

Diese Zahlen betreffen die vorhandenen Listen von 185 Artikeln. Fleischmann enthält noch keine Funktionslisten. Der Befund sagt nichts darüber aus, ob alle realen Tasten einer Lok erfasst sind.

## Regeln für Importe

Das [Fahrzeugschema](../../spec/v0.1/vehicle-catalog.schema.json) definiert die zulässigen Rollen. Die [Formatdokumentation](../v0.1/vehicles.md#decoder-function-roles) beschreibt die Abgrenzung. Alle 18 bisherigen Werte bleiben gültig. Programme mit einer älteren festen Werteliste müssen das aktualisierte Schema übernehmen, bevor sie die neuen Kataloge streng validieren können.

- Das Prüfwerkzeug nutzt das [Wörterbuch](../../tools/data-quality/function-roles.json) mit 157 Bezeichnungen (ursprünglich geteilt mit dem inzwischen entfernten Railplanner-Exporter). Beide normalisieren Unicode (NFC), Leerraum und Groß-/Kleinschreibung. Nur vollständige Treffer gelten. Das Wörterbuch ist für deutschsprachige Beschriftungen ausgelegt.
- Eine Geräuschfunktion beweist keinen mechanischen Antrieb. 61 Kupplungsgeräusche und 16 Entkupplungsgeräusche waren bisher als betätigbare Kupplungen erfasst. Sechs Stromabnehmergeräusche galten als Stromabnehmersteuerung. Dampfablassen belegt keinen Rauchgenerator.
- Licht, Türen und Besatzung getrennt prüfen. Eine Führerstandstür ist keine Beleuchtung. Lokpfiff und Schaffnerpfiff sowie Bahnhofs- und Zugansagen besitzen eigene Rollen.
- Der Originaltext erhält Zusätze wie „aus“, die Seite und weitere Effekte. Eine Rolle allein belegt weder Tastverhalten noch Hardware. Bei mehreren gleichwertigen Bedeutungen ohne geeignete Rolle bleibt OTHER bestehen.
- Bei einer bereits gesetzten konkreten Rolle erlaubt das Werkzeug nur die dokumentierten Ersetzungen in [function-roles.ts](../../tools/data-quality/src/function-roles.ts). Artikelspezifische Ausnahmen verwenden ID, Taste und Wortlaut. Beim Import neuer Artikel keine Übertragung einer Ausnahme anhand der F-Nummer allein.

## Abgleich mit den Betriebsanleitungen

| Märklin | Befund auf Seite 5 |
| --- | --- |
| [39322](https://static.maerklin.de/damcontent/10/0d/100df46018e542d7dfbf3ccfbc1bba781682510460.pdf#page=5) | F9 und F10 betreiben Lüfterpaare mit Ton. F11 schaltet deren Geräusch ab. |
| [36435](https://static.maerklin.de/damcontent/5e/3a/5e3aff0d116f2632f73094328d8d7bca1627905164.pdf#page=5) | F10 ist ein Lüftergeräusch. |
| [36438](https://static.maerklin.de/damcontent/8b/66/8b66ada661208fda12b17616b9931c4f1782811015.pdf#page=5) | F11 ist ein Lüftergeräusch. |
| [39829](https://static.maerklin.de/damcontent/e4/4f/e44fd233da6300c1ab8c91acf5e5d0601630299669.pdf#page=5) | F13 und F14 sind Lüfter- und Kuppelgeräusche. |
| [39870](https://static.maerklin.de/damcontent/a3/3c/a33c014a1587b15ffa797eca22fdc2761733726952.pdf#page=5) | F13 ist ein Lüftergeräusch. F17 ist abgeblendetes Fernlicht. |

## Prüfliste und Wiederholung

Der [Bericht](REPORT.md#digitalfunktionen) gruppiert die 323 offenen Zuordnungen von 119 Minitrix-Artikeln nach 14 Bezeichnungen. In [report.json](report.json) enthält `functions.review` je Treffer die Artikel-ID, den nullbasierten Einheitenindex, die F-Nummer, das Label und die vorhandene Rolle. Zuerst 204 Einträge „Geräuschfunktion“, 61 „Lichtfunktion“ und 26 „Sonderfunktion“ mit den jeweiligen Anleitungen abgleichen. Auch bei spezifisch klingenden Bezeichnungen wie „Warnsignal“ bleibt die genaue Art des Signals offen.

Im Verzeichnis `tools/data-quality` zeigt `npm run functions` die vorgeschlagenen Änderungen ohne Schreibzugriff. `npm run functions -- --write` aktualisiert die Rollen in den beiden geprüften Katalogen. Danach die Katalogrevisionen bei Bedarf erhöhen und `npm run report` ausführen. Die erneute Prüfung ergab null Änderungen. Für weitere Hersteller erst Beleglage und Abdeckungsbereich prüfen.

## Tests

Mit Node.js 22.24.0 in tools/validate, tools/omrif-convert, tools/build-site, tools/data-quality und tools/ingest jeweils `npm run typecheck` und `npm test` ausführen. Zusätzlich `npm run validate`, `npm run build` und `npm run report` in den zugehörigen Werkzeugen. In einer isolierten Git-Kopie mit LF bestanden alle 70 Tests. Im Windows-Arbeitsverzeichnis bestanden die 65 Tests der ersten vier Werkzeuge. Der zusätzliche Importtest zum M-Gleis vergleicht generierte LF-Dateien byteweise mit der CRLF-Arbeitskopie. Der unveränderte Git-Stand mit LF bestand auch diesen Test.

*(Historisch — `tools/export-railplanner/` wurde inzwischen entfernt, da der Gleisplaner die OpenModelRail-Daten direkt konsumiert.)* Für den damaligen Java-Test vom Repository-Stamm aus mit vorhandenem track-core-JAR und einem leeren Ausgabeordner ausführen (Windows, JDK 24).

```powershell
javac -encoding UTF-8 -cp $jar -d $classes tools/export-railplanner/ExportFromRailplanner.java tools/export-railplanner/FunctionRolesTest.java
java -cp "$jar;$classes" FunctionRolesTest
```

Der Java-Test prüft die Rollen unabhängig vom vollständigen Export. Ein Gesamtexport würde fremde Kataloge überschreiben und wurde nicht ausgeführt. Beide Builds lieferten das aktualisierte Schema und alle 24 geprüften Modell-, Vorbild- und Gleiskataloge bytegleich mit den jeweiligen Quellen samt korrekten SHA-256-Prüfsummen.
