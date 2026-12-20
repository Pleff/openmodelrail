# Stand der Datenqualität am 20.12.2026

**[DQ-12](DQ-12.md) abgeschlossen.** Format 0.1.0. 897 von 2.885 Artikeln sind mit 143 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-12 belegen 337 aktuelle Zuordnungen. 560 verknüpfte Artikel stehen noch aus. Alle 98 Vorbilder in de-rail und ch-at-rail sowie 14 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Alle Typechecks und 57 Tests bestanden mit Node.js 22, davon 39 Validator-, 7 Konverter-, 7 Build- und 4 Analyse-Tests. Keine Fehler oder Warnungen im Validator. Portal, API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quellen überein. Alle 70 Zuordnungen aus DQ-12 wurden im Suchindex und mit dem Portalrenderer geprüft.

[Validierung #43](https://github.com/Pleff/openmodelrail/actions/runs/50673999373) und [Pages #43](https://github.com/Pleff/openmodelrail/actions/runs/50673999333) bestanden für 3aefc26 einschließlich DQ-11. DQ-12 wurde lokal und separat auf Basis von 3aefc26 ohne parallele Portaländerungen geprüft.

## Nächster Einstieg

Mit [DQ-13](OPEN_ISSUES.md#dq-13) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.988 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
