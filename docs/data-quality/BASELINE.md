# Ausgangsbestand vom 20.12.2026

Grundlage ist der lokal reparierte Stand `7ad7611` vor fachlichen Datenänderungen in Paket A. Format 0.1.0. Der Katalog rail-plus gehört bereits zur Ausgangsbasis. Die erste Version von [report.json](report.json) in Git enthält die vollständige Messung. [REPORT.md](REPORT.md) und report.json werden bei jedem Berichtslauf neu erzeugt. Diese Seite bleibt als Vergleich erhalten.

| Fahrzeugkatalog | Artikel | Einheiten | Verknüpft | Ohne Verweis |
| --- | ---: | ---: | ---: | ---: |
| h0-maerklin | 723 | 1.145 | 165 | 558 |
| n-fleischmann | 1.452 | 1.906 | 473 | 979 |
| n-minitrix | 710 | 610 | 205 | 505 |
| Gesamt | 2.885 | 3.661 | 843 | 2.042 |

Alle 89 Vorbilder aus ch-at-rail (8), de-rail (47) und rail-plus (34) haben mindestens ein Modell. Die 843 gespeicherten Verweise sind auflösbar. 456 Artikel sind nach Stückzahl mehrteilig, 168 haben keine Einheitenliste und zwei haben Einheiten ohne Einzellängen. Alle Artikel und Vorbilder haben auflösbare Standardquellen.

| Fehlende Fahrzeugangabe | Fehlend | Geprüft |
| --- | ---: | ---: |
| Betriebsnummer | 3.401 | 3.661 |
| Einzellänge | 4 | 3.661 |
| Mindestradius | 3.419 | 3.661 |
| Epochen | 24 | 3.829 |
| Bahngesellschaften | 326 | 3.829 |
| Traktion | 0 | 1.376 |
| Modellmotorisierung | 1.331 | 1.376 |
| Decoderstatus | 11 | 1.315 |
| Funktionsbelegung | 652 | 831 |
| Gesamtlänge bei fehlender Einheitenliste | 0 | 168 |

Insgesamt fehlen 9.168 Fahrzeugfeldwerte und 340 Vorbildfeldwerte in den ausgewerteten Feldern, darunter 34 Silhouetten, 34 Aliaslisten und keine Achsfolgen. Die Summen zählen einzelne leere Felder. Fehlende Verweise, ungeklärte Zusammensetzungen und Dublettenkandidaten werden separat ausgewiesen. Optionale Angaben können im Einzelfall entfallen.

## Zählregeln

- Ein Artikel zählt je Vorbild einmal, auch wenn mehrere Einheiten darauf verweisen. Jeder explizite Verweis wird aufgelöst. Gemischte gültige und ungültige Verweise zählen als verknüpfter Artikel mit separatem Fehler. Ohne Verweis bedeutet, dass weder Artikel noch Einheiten einen Verweis enthalten.
- Nur explizite Einheiten zählen als Fahrzeuge. Mehrteilig bedeutet mindestens zwei Einheiten oder unitCount größer eins. Ohne Einheitenliste ist der Inhalt unbekannt, auch bei einer Setlänge. Teilweise bedeutet eine kleinere Liste als unitCount oder fehlende Einzellängen. Die Merkmale können sich überschneiden.
- Eine Artikelgruppe umfasst alle zugehörigen Einheiten. LOCO bezeichnet Lokomotiven. RAILCAR mit „Triebzug“ oder „Triebzüge“ im Namen oder mehrteiliger fester Zusammenstellung gilt als Triebzug, sonst als Triebwagen. Wagen folgen der Kategorie, einschließlich Gepäck- und Steuerwagen bei Personenwagen. MAINTENANCE und Namen mit Kranwagen, Kranzug, Schienenreinigungswagen, Messsteuerwagen oder Schneepflug markieren Sonderfahrzeugkandidaten. Verschiedene Gruppen ergeben Gemischt. Unklare Wagen bleiben unbestimmt. Diese Einteilung ist eine Heuristik.
- Epochen und Bahnen verwenden zuerst die Einheit, dann den Artikel. Ohne Einheitenliste werden beide am Artikel geprüft. Länge, Nummer und Mindestradius beziehen sich auf die einzelne Einheit. Eine Setlänge ersetzt keine Einzellänge.
- Traktion wird für LOCO und RAILCAR betrachtet. Motorisierung gilt für potenzielle Triebfahrzeuge ohne explizite Traktion NONE sowie ausdrücklich angetriebene Modelle. Ein explizites false ist eine Angabe.
- Decoderstatus wird bei vorhandenen Digitaldaten, motorisierten Einheiten sowie Lokomotiven und einzelnen Triebwagen ohne Ausschluss des Antriebs geprüft. Bei mehreren Einheiten mit Triebwagen und ungeklärter Decoderausstattung zählt eine gemeinsame Lücke, wenn kein Triebwagen Digitaldaten oder bestätigten Antrieb hat und mindestens einer als Antrieb infrage kommt. Nur INSTALLED erfordert eine Funktionsliste für die Auswertung.
- Bei Vorbildern werden Breite und Höhe aus appearance gelesen. Leistung und Traktion beziehen sich auf Fahrzeuge außer CAR und ohne explizites NONE. Leere Listen zählen als fehlend. Die Vollständigkeit einzelner Listeneinträge bleibt offen.

## Reproduktion

Im Repository mit Node.js 22 ausführen. Die Analyse liest die Quelldaten, schreibt ausschließlich die beiden Berichte und ist von den blockierenden CI-Prüfungen getrennt.

```sh
cd tools/data-quality
npm ci
npm run typecheck
npm test
npm run report
```
