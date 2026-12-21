# Stand der Datenqualität am 21.12.2026

**[DQ-DIGITAL-02](DQ-DIGITAL-02.md) abgeschlossen.** 119 Minitrix-Artikel geprüft. Von 3.619 Funktionsbelegungen haben 3.577 eine spezifische Rolle. [42 offene Belegungen](REPORT.md#digitalfunktionen) betreffen 18 Artikel.

**[DQ-20](DQ-20.md) abgeschlossen.** 20 Modelle der Baureihe 52 geprüft, darunter vier erstmals verknüpfte Artikel der ÖBB und SNCF. Format 0.1.0. 922 von 2.885 Artikeln sind mit 181 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-20 belegen 543 aktuelle Zuordnungen. 379 verknüpfte Artikel stehen noch aus. Alle 133 Vorbilder in de-rail und ch-at-rail sowie 19 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Node.js 22, alle Typechecks, Validator ohne Fehler oder Warnungen und erfolgreicher Portal- und API-Build. In der isolierten Kopie bestanden 47 Validator-, sieben Konverter-, 18 Build-, sechs Analyse- und fünf Importtests. Lokal scheitert der M-Gleis-Vergleich an CRLF. [Prüfdetails](DQ-20.md#prüfstand)

## Nächster Einstieg

Mit [DQ-21](OPEN_ISSUES.md#dq-21) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.963 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
