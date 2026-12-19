# Stand der Datenqualität am 20.12.2026

**Paket A und [DQ-01](DQ-01.md) sind abgeschlossen.** Format 0.1.0. Von 2.885 Artikeln sind 843 mit 89 Vorbildern verknüpft. Für 13 Artikel wurde die Zuordnung extern geprüft. Drei Verweise wurden korrigiert. Fünf Modelle gehören zur BR 139 und acht zur BR 140. Noch 830 verknüpfte Artikel sind fachlich zu prüfen.

- [Ausgangswerte und Reproduktion](BASELINE.md) · [Aktueller Bericht](REPORT.md) · [JSON](report.json)
- [Änderungsprotokoll](CHANGELOG.md) · [Offene Befunde](OPEN_ISSUES.md) · [Reihenfolge](ROADMAP.md)
- [Zuordnungsregeln](MATCHING_RULES.md) · [Quellennachweise](SOURCES.md)

## Prüfstand

Die lokalen Prüfungen mit Node.js 22 bestanden. Der Validator meldete bei 24 Dateien keine Fehler und keine Warnungen. Alle Typechecks und 44 Tests bestanden, davon 30 Validator-, 7 Konverter-, 3 Build- und 4 Analyse-Tests. Portal, statische API und Suchindex wurden gebaut. Die sechs API-Kataloge stimmen byteweise mit den Quelldateien überein. Alle 13 geprüften Artikel zeigen im Suchindex auf das richtige Vorbild.

Die letzten abgerufenen GitHub-Läufe [Validierung #33](https://github.com/Pleff/openmodelrail/actions/runs/50552744345) und [Pages #33](https://github.com/Pleff/openmodelrail/actions/runs/50552744343) betreffen 9e33539. Der lokale Fix 7ad7611 ist darin noch nicht enthalten.

## Nächster Einstieg

Mit [DQ-04](OPEN_ISSUES.md#dq-04) fortfahren. Danach die übrigen bestehenden Zuordnungen prüfen und 2.042 Artikel ohne Verweis für Paket B gruppieren. Nach jeder Datenänderung den Bericht erneut erzeugen und die Abweichung zur Baseline dokumentieren.
