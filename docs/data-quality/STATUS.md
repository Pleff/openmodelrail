# Stand der Datenqualität am 20.12.2026

**[DQ-06](DQ-06.md) abgeschlossen.** Format 0.1.0. 852 von 2.885 Artikeln sind mit 97 Vorbildern verknüpft. [DQ-01](DQ-01.md), [DQ-04](DQ-04.md), [DQ-05](DQ-05.md) und DQ-06 belegen 90 aktuelle Zuordnungen. 762 verknüpfte Artikel stehen noch aus. Für die ebenfalls geprüfte Schneeschleuder 7370040 wurde der falsche Verweis entfernt.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete keine Fehler und keine Warnungen. Alle Typechecks und 47 Tests bestanden, davon 33 Validator-, 7 Konverter-, 3 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quelldateien überein. Die 32 geprüften V-100-Modelle sind im Index korrekt verknüpft. 7370040 steht ohne Vorbildverweis im Index. Der Build-Test vergleicht alle Gleis-IDs im Suchindex mit den Quellen.

[Validierung #35](https://github.com/Pleff/openmodelrail/actions/runs/50609454804) und [Pages #35](https://github.com/Pleff/openmodelrail/actions/runs/50609454833) waren für 7d27760 erfolgreich. DQ-06 wurde lokal mit den Gleisdaten aus 1eb1ba3 und anschließend mit dem zusätzlichen lokalen Rokuhan-Katalog geprüft. Die Tests ermitteln die Katalog- und Artikelzahlen aus den Quelldateien.

## Nächster Einstieg

Mit [DQ-07](OPEN_ISSUES.md#dq-07) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.033 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
