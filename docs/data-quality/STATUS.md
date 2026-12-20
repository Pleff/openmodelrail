# Stand der Datenqualität am 20.12.2026

**[DQ-10](DQ-10.md) abgeschlossen.** Format 0.1.0. 874 von 2.885 Artikeln sind mit 117 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-10 belegen 184 aktuelle Zuordnungen. 690 verknüpfte Artikel stehen noch aus. Alle 79 Vorbilder in de-rail und ch-at-rail sowie fünf in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Alle Typechecks und 53 Tests bestanden mit Node.js 22, davon 37 Validator-, 7 Konverter-, 5 Build- und 4 Analyse-Tests. Keine Fehler oder Warnungen im Validator. Portal, API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quellen überein. Alle 39 Zuordnungen aus DQ-10 wurden im Suchindex und mit dem Portalrenderer geprüft.

[Validierung #41](https://github.com/Pleff/openmodelrail/actions/runs/50651554067) und [Pages #41](https://github.com/Pleff/openmodelrail/actions/runs/50651554096) bestanden für f0680eb einschließlich DQ-09. DQ-10 wurde lokal und separat auf Basis von f0680eb ohne parallele Portaländerungen geprüft.

## Nächster Einstieg

Mit [DQ-11](OPEN_ISSUES.md#dq-11) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.011 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
