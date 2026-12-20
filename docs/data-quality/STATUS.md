# Stand der Datenqualität am 20.12.2026

**[DQ-14](DQ-14.md) abgeschlossen.** Format 0.1.0. 906 von 2.885 Artikeln sind mit 152 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-14 belegen 406 aktuelle Zuordnungen. 500 verknüpfte Artikel stehen noch aus. Alle 107 Vorbilder in de-rail und ch-at-rail sowie 15 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Alle Typechecks und 61 Tests bestanden mit Node.js 22, davon 41 Validator-, 7 Konverter-, 9 Build- und 4 Analyse-Tests. Keine Fehler oder Warnungen im Validator. Portal, API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quellen überein. Alle 32 Zuordnungen aus DQ-14 wurden im Suchindex und mit dem Portalrenderer geprüft.

[Validierung #45](https://github.com/Pleff/openmodelrail/actions/runs/50682033441) und [Pages #45](https://github.com/Pleff/openmodelrail/actions/runs/50682033458) bestanden für 35d3b16 einschließlich DQ-13. DQ-14 wurde lokal und separat auf Basis von 35d3b16 ohne die parallelen Portal-, Gleis- und Importänderungen geprüft.

## Nächster Einstieg

Mit [DQ-15](OPEN_ISSUES.md#dq-15) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.979 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
