# Stand der Datenqualität am 21.12.2026

**[DQ-DIGITAL-02](DQ-DIGITAL-02.md) abgeschlossen.** 119 Minitrix-Artikel geprüft. Von 3.619 Funktionsbelegungen haben 3.577 eine spezifische Rolle. [42 offene Belegungen](REPORT.md#digitalfunktionen) betreffen 18 Artikel.

[DQ-14](DQ-14.md) bleibt der letzte Stand der Vorbildprüfung. Format 0.1.0. 906 von 2.885 Artikeln sind mit 152 Vorbildern verknüpft. [DQ-01](DQ-01.md) und DQ-04 bis DQ-14 belegen 406 aktuelle Zuordnungen. 500 verknüpfte Artikel stehen noch aus. Alle 107 Vorbilder in de-rail und ch-at-rail sowie 15 in rail-plus haben die drei visuellen Felder.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Mit Node.js 22 bestanden alle Typechecks, der Validator ohne Fehler oder Warnungen sowie der Portal- und API-Build. 44 Validator-, sieben Konverter-, neun Build- und sechs Analyse-Tests bestanden. In der isolierten Git-Kopie mit LF bestanden auch alle fünf Importtests. Der M-Gleis-Vergleich scheitert lokal an CRLF. Der Java-Test für den Exporter bestand. [Prüfdetails](DQ-DIGITAL-02.md#prüfstand)

## Nächster Einstieg

Mit [DQ-15](OPEN_ISSUES.md#dq-15) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 1.979 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
