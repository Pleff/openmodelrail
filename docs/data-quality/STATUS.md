# Stand der Datenqualität am 20.12.2026

**[DQ-09](DQ-09.md) abgeschlossen.** Format 0.1.0. 863 von 2.885 Artikeln sind mit 109 Vorbildern verknüpft. [DQ-01](DQ-01.md), [DQ-04](DQ-04.md), [DQ-05](DQ-05.md), [DQ-06](DQ-06.md), [DQ-07](DQ-07.md), [DQ-08](DQ-08.md) und DQ-09 belegen 145 aktuelle Zuordnungen. 718 verknüpfte Artikel stehen noch aus. Alle 75 Vorbilder in de-rail und ch-at-rail haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete keine Fehler und keine Warnungen. Alle Typechecks und 51 Tests bestanden, davon 36 Validator-, 7 Konverter-, 4 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quelldateien überein. Die zwölf geprüften Verweise aus DQ-09 stimmen im Suchindex mit den Quellen überein. Der Portaltest prüft 20 Varianten und das Krokodil 7570005 mit zwei Scherenstromabnehmern. Der Build-Test vergleicht alle Gleis-IDs im Suchindex mit den Quellen.

[Validierung #39](https://github.com/Pleff/openmodelrail/actions/runs/50624745029) und [Pages #39](https://github.com/Pleff/openmodelrail/actions/runs/50624745069) bestanden für 653c5fb einschließlich DQ-08. DQ-09 wurde lokal im laufenden Arbeitsstand und separat auf Basis von 653c5fb geprüft.

## Nächster Einstieg

Mit [DQ-10](OPEN_ISSUES.md#dq-10) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.022 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
