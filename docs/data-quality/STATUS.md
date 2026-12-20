# Stand der Datenqualität am 20.12.2026

**[DQ-08](DQ-08.md) abgeschlossen.** Format 0.1.0. 861 von 2.885 Artikeln sind mit 105 Vorbildern verknüpft. [DQ-01](DQ-01.md), [DQ-04](DQ-04.md), [DQ-05](DQ-05.md), [DQ-06](DQ-06.md), [DQ-07](DQ-07.md) und DQ-08 belegen 133 aktuelle Zuordnungen. 728 verknüpfte Artikel stehen noch aus.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete keine Fehler und keine Warnungen. Alle Typechecks und 49 Tests bestanden, davon 35 Validator-, 7 Konverter-, 3 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quelldateien überein. Die 27 geprüften Verweise aus DQ-08 stimmen im Suchindex mit den Quellen überein. Der Build-Test vergleicht alle Gleis-IDs im Suchindex mit den Quellen.

[Validierung #38](https://github.com/Pleff/openmodelrail/actions/runs/50619309640) und [Pages #38](https://github.com/Pleff/openmodelrail/actions/runs/50619309603) bestanden für 11c743f einschließlich DQ-07. DQ-08 wurde lokal geprüft.

## Nächster Einstieg

Mit [DQ-09](OPEN_ISSUES.md#dq-09) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.024 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
