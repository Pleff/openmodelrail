# Stand der Datenqualität am 20.12.2026

**[DQ-07](DQ-07.md) abgeschlossen.** Format 0.1.0. 852 von 2.885 Artikeln sind mit 100 Vorbildern verknüpft. [DQ-01](DQ-01.md), [DQ-04](DQ-04.md), [DQ-05](DQ-05.md), [DQ-06](DQ-06.md) und DQ-07 belegen 106 aktuelle Zuordnungen. 746 verknüpfte Artikel stehen noch aus. Märklin 37809 bleibt als fiktive Ausführung ohne eindeutige Serie.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete keine Fehler und keine Warnungen. Alle Typechecks und 48 Tests bestanden, davon 34 Validator-, 7 Konverter-, 3 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quelldateien überein. Die 16 geprüften Verweise aus DQ-07 stimmen im Suchindex mit den Quellen überein. 37809 steht ohne Verweis im Index. Der Build-Test vergleicht alle Gleis-IDs im Suchindex mit den Quellen.

[Validierung #37](https://github.com/Pleff/openmodelrail/actions/runs/50618590102) und [Pages #37](https://github.com/Pleff/openmodelrail/actions/runs/50618590047) bestanden für cc67605 einschließlich DQ-06. DQ-07 wurde lokal geprüft.

## Nächster Einstieg

Mit [DQ-08](OPEN_ISSUES.md#dq-08) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.033 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
