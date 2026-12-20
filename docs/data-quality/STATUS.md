# Stand der Datenqualität am 20.12.2026

**[DQ-11](DQ-11.md) abgeschlossen.** Format 0.1.0. 888 von 2.885 Artikeln sind mit 129 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-11 belegen 267 aktuelle Zuordnungen. 621 verknüpfte Artikel stehen noch aus. Alle 84 Vorbilder in de-rail und ch-at-rail sowie 13 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Alle Typechecks und 55 Tests bestanden mit Node.js 22, davon 38 Validator-, 7 Konverter-, 6 Build- und 4 Analyse-Tests. Keine Fehler oder Warnungen im Validator. Portal, API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quellen überein. Alle 83 Zuordnungen aus DQ-11 wurden im Suchindex und mit dem Portalrenderer geprüft.

[Validierung #42](https://github.com/Pleff/openmodelrail/actions/runs/50653566324) und [Pages #42](https://github.com/Pleff/openmodelrail/actions/runs/50653566157) bestanden für 1a3957c einschließlich DQ-10. DQ-11 wurde lokal und separat auf Basis von 1a3957c ohne parallele Portaländerungen geprüft.

## Nächster Einstieg

Mit [DQ-12](OPEN_ISSUES.md#dq-12) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.997 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
