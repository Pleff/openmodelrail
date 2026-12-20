# Stand der Datenqualität am 20.12.2026

**[DQ-13](DQ-13.md) abgeschlossen.** Format 0.1.0. 905 von 2.885 Artikeln sind mit 152 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-13 belegen 374 aktuelle Zuordnungen. 531 verknüpfte Artikel stehen noch aus. Alle 107 Vorbilder in de-rail und ch-at-rail sowie 14 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Alle Typechecks und 59 Tests bestanden mit Node.js 22, davon 40 Validator-, 7 Konverter-, 8 Build- und 4 Analyse-Tests. Keine Fehler oder Warnungen im Validator. Portal, API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quellen überein. Alle 37 Zuordnungen aus DQ-13 wurden im Suchindex und mit dem Portalrenderer geprüft.

[Validierung #44](https://github.com/Pleff/openmodelrail/actions/runs/50680910997) und [Pages #44](https://github.com/Pleff/openmodelrail/actions/runs/50680910923) bestanden für e9a17e8 einschließlich DQ-12. DQ-13 wurde lokal und separat auf Basis von e9a17e8 ohne die parallelen Portal-, Gleis- und Importänderungen geprüft.

## Nächster Einstieg

Mit [DQ-14](OPEN_ISSUES.md#dq-14) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.980 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
