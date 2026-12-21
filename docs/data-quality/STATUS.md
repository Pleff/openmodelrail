# Stand der Datenqualität am 21.12.2026

**[DQ-DIGITAL-02](DQ-DIGITAL-02.md) abgeschlossen.** 119 Minitrix-Artikel geprüft. Von 3.619 Funktionsbelegungen haben 3.577 eine spezifische Rolle. [42 offene Belegungen](REPORT.md#digitalfunktionen) betreffen 18 Artikel.

**[DQ-19](DQ-19.md) abgeschlossen.** 19 Modelle der Baureihe 86 geprüft, darunter zwei erstmals verknüpfte ÖBB-Artikel. Format 0.1.0. 918 von 2.885 Artikeln sind mit 173 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-19 belegen 523 aktuelle Zuordnungen. 395 verknüpfte Artikel stehen noch aus. Alle 126 Vorbilder in de-rail und ch-at-rail sowie 18 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Node.js 22, alle Typechecks, Validator ohne Fehler oder Warnungen und erfolgreicher Portal- und API-Build. In der isolierten Kopie bestanden 47 Validator-, sieben Konverter-, 16 Build-, sechs Analyse- und fünf Importtests. Lokal scheitert der M-Gleis-Vergleich an CRLF. [Prüfdetails](DQ-19.md#prüfstand)

## Nächster Einstieg

Mit [DQ-20](OPEN_ISSUES.md#dq-20) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.967 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
