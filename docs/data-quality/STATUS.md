# Stand der Datenqualität am 20.12.2026

**Paket A ist abgeschlossen.** Format 0.1.0. Der Ausgangsbestand umfasst 2.885 Artikel und 89 Vorbilder. 843 Artikel haben auflösbare Verweise. Die fachliche Prüfung der Zuordnungen steht aus.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete bei 24 Dateien keine Fehler und keine Warnungen. Alle Typechecks und 43 Tests bestanden, davon 29 Validator-, 7 Konverter-, 3 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Zwei Berichtsläufe erzeugten bytegleiche Ergebnisse.

Die letzten abgerufenen GitHub-Läufe [Validierung #33](https://github.com/Pleff/openmodelrail/actions/runs/50552744345) und [Pages #33](https://github.com/Pleff/openmodelrail/actions/runs/50552744343) betreffen 9e33539. Der lokale Fix 7ad7611 ist darin noch nicht enthalten.

## Nächster Einstieg

Mit [DQ-01](OPEN_ISSUES.md#dq-01) beginnen. Zuerst die beiden Vorbilddatensätze und die 13 betroffenen Modellartikel anhand konkreter Quellen prüfen. Danach die übrigen bestehenden Zuordnungen sichten und die 2.042 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
