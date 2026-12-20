# Stand der Datenqualität am 20.12.2026

**[DQ-04](DQ-04.md) abgeschlossen.** Format 0.1.0. 843 von 2.885 Artikeln sind mit 93 Vorbildern verknüpft. 44 Zuordnungen wurden extern geprüft, 799 stehen noch aus.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete bei 24 Dateien keine Fehler und keine Warnungen. Alle Typechecks und 45 Tests bestanden, davon 31 Validator-, 7 Konverter-, 3 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quelldateien überein. Alle 31 geprüften Artikel zeigen im Suchindex auf das richtige Vorbild.

[Validierung #34](https://github.com/Pleff/openmodelrail/actions/runs/50555672446) und [Pages #34](https://github.com/Pleff/openmodelrail/actions/runs/50555672527) waren für ca8bc06 erfolgreich. DQ-04 wurde danach lokal geprüft.

## Nächster Einstieg

Mit [DQ-05](OPEN_ISSUES.md#dq-05) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.042 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
