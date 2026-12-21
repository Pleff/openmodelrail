# Stand der Datenqualität am 21.12.2026

**[DQ-DIGITAL-02](DQ-DIGITAL-02.md) abgeschlossen.** 119 Minitrix-Artikel geprüft. Von 3.619 Funktionsbelegungen haben 3.577 eine spezifische Rolle. [42 offene Belegungen](REPORT.md#digitalfunktionen) betreffen 18 Artikel.

**[DQ-16](DQ-16.md) abgeschlossen.** 26 Artikel der Re 4/4 II mit 27 Lokomotiven geprüft. Format 0.1.0. 916 von 2.885 Artikeln sind mit 164 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-16 belegen 463 aktuelle Zuordnungen. 453 verknüpfte Artikel stehen noch aus. Alle 118 Vorbilder in de-rail und ch-at-rail sowie 16 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Node.js 22, alle Typechecks, Validator ohne Fehler oder Warnungen und erfolgreicher Portal- und API-Build. 46 Validator-, sieben Konverter-, elf Build- und sechs Analyse-Tests bestanden. Alle fünf Importtests bestanden in der isolierten Kopie. Lokal scheitert der M-Gleis-Vergleich an CRLF. [Prüfdetails](DQ-16.md#prüfstand)

## Nächster Einstieg

Mit [DQ-17](OPEN_ISSUES.md#dq-17) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.969 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
