# Stand der Datenqualität am 20.12.2026

**[DQ-05](DQ-05.md) abgeschlossen.** Format 0.1.0. 845 von 2.885 Artikeln sind mit 93 Vorbildern verknüpft. Die Prüfungen [DQ-01](DQ-01.md), [DQ-04](DQ-04.md) und DQ-05 belegen 58 Zuordnungen, darunter zwei Erstverknüpfungen. 787 verknüpfte Artikel stehen noch aus.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete bei 24 Dateien keine Fehler und keine Warnungen. Alle Typechecks und 46 Tests bestanden, davon 32 Validator-, 7 Konverter-, 3 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quelldateien überein. Alle 14 in DQ-05 geprüften Artikel zeigen im Suchindex auf das richtige Vorbild.

[Validierung #34](https://github.com/Pleff/openmodelrail/actions/runs/50555672446) und [Pages #34](https://github.com/Pleff/openmodelrail/actions/runs/50555672527) waren für ca8bc06 erfolgreich. DQ-04 und DQ-05 wurden danach lokal geprüft.

## Nächster Einstieg

Mit [DQ-06](OPEN_ISSUES.md#dq-06) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.040 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
