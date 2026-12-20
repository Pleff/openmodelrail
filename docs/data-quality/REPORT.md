# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 2885 | 3661 | 456 | 168 | 2 | 845 | 2040 | 0 | 0 |
| h0-maerklin | 723 | 1145 | 171 | 0 | 0 | 165 | 558 | 0 | 0 |
| n-fleischmann | 1452 | 1906 | 269 | 4 | 0 | 475 | 977 | 0 | 0 |
| n-minitrix | 710 | 610 | 16 | 164 | 2 | 205 | 505 | 0 | 0 |
| Lokomotiven | 1198 | 1200 | 2 | 0 | 0 | 810 | 388 | 0 | 0 |
| Triebwagen | 49 | 49 | 0 | 0 | 0 | 12 | 37 | 0 | 0 |
| Triebzüge | 50 | 125 | 27 | 0 | 0 | 22 | 28 | 0 | 0 |
| Personenwagen | 598 | 740 | 119 | 99 | 0 | 0 | 598 | 0 | 0 |
| Güterwagen | 840 | 1268 | 240 | 68 | 0 | 0 | 840 | 0 | 0 |
| Sonderfahrzeuge | 7 | 9 | 1 | 1 | 0 | 0 | 7 | 0 | 0 |
| Unbestimmt | 141 | 266 | 65 | 0 | 0 | 0 | 141 | 0 | 0 |
| Gemischt | 2 | 4 | 2 | 0 | 2 | 1 | 1 | 0 | 0 |

Gültige Verweise: 845. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 3661 | 3657 | 4 |
| runningNumber | 3661 | 302 | 3359 |
| minRadiusMm | 3661 | 270 | 3391 |
| eras | 3829 | 3805 | 24 |
| railways | 3829 | 3505 | 324 |
| traction | 1376 | 1376 | 0 |
| powered | 1376 | 103 | 1273 |
| decoder | 1315 | 1304 | 11 |
| functions | 831 | 179 | 652 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 0/1200 | 0/49 | 0/125 | 0/740 | 0/1268 | 0/9 | 0/266 | 4/4 |
| runningNumber | 912/1200 | 45/49 | 117/125 | 740/740 | 1268/1268 | 9/9 | 266/266 | 2/4 |
| minRadiusMm | 1114/1200 | 42/49 | 119/125 | 591/740 | 1268/1268 | 9/9 | 244/266 | 4/4 |
| eras | 3/1200 | 0/49 | 0/125 | 0/839 | 5/1336 | 0/10 | 16/266 | 0/4 |
| railways | 82/1200 | 5/49 | 24/125 | 99/839 | 82/1336 | 1/10 | 31/266 | 0/4 |
| traction | 0/1200 | 0/49 | 0/125 | – | – | – | – | 0/2 |
| powered | 1101/1200 | 47/49 | 125/125 | – | – | – | – | 0/2 |
| decoder | 7/1200 | 3/49 | 0/50 | 1/12 | – | 0/1 | 0/1 | 0/2 |
| functions | 583/756 | 32/35 | 23/25 | 11/11 | – | 1/1 | 1/1 | 1/2 |
| setLengthMm | – | – | – | 0/99 | 0/68 | 0/1 | – | – |

## Vorbilder

93 Baureihen, davon 0 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 93 | 58 | 35 |
| axleFormula | 93 | 93 | 0 |
| lengthMm | 93 | 81 | 12 |
| weightTonnes | 93 | 58 | 35 |
| vmaxKmh | 93 | 82 | 11 |
| builtFrom | 93 | 70 | 23 |
| builtTo | 93 | 65 | 28 |
| eras | 93 | 58 | 35 |
| railways | 93 | 59 | 34 |
| silhouette | 93 | 55 | 38 |
| widthMm | 93 | 55 | 38 |
| heightMm | 93 | 55 | 38 |
| powerKw | 93 | 57 | 36 |
| traction | 93 | 93 | 0 |
| src | 93 | 93 | 0 |

## Prüfhinweise

Keine Schlüsselkonflikte oder fehlenden Quellverweise.

## Modellartikel je Vorbild

| Vorbild | Artikel |
| --- | --- |
| ch-at-rail:ae-6-6 | 11 |
| ch-at-rail:ce-6-8-ii | 2 |
| ch-at-rail:re-4-4-ii | 22 |
| ch-at-rail:re-460 | 29 |
| ch-at-rail:re-6-6 | 15 |
| ch-at-rail:rh-1044 | 6 |
| ch-at-rail:rh-1116 | 24 |
| ch-at-rail:rh-2048 | 4 |
| de-rail:br-01 | 29 |
| de-rail:br-03 | 5 |
| de-rail:br-101 | 19 |
| de-rail:br-103 | 20 |
| de-rail:br-110 | 7 |
| de-rail:br-110-3 | 14 |
| de-rail:br-111 | 7 |
| de-rail:br-112-1 | 4 |
| de-rail:br-120 | 16 |
| de-rail:br-120-dr | 13 |
| de-rail:br-132 | 10 |
| de-rail:br-140 | 8 |
| de-rail:br-141 | 9 |
| de-rail:br-143 | 12 |
| de-rail:br-150 | 7 |
| de-rail:br-151 | 9 |
| de-rail:br-18 | 9 |
| de-rail:br-185 | 15 |
| de-rail:br-189 | 7 |
| de-rail:br-193 | 61 |
| de-rail:br-218 | 50 |
| de-rail:br-23 | 2 |
| de-rail:br-24 | 6 |
| de-rail:br-38 | 10 |
| de-rail:br-41 | 4 |
| de-rail:br-411 | 6 |
| de-rail:br-44 | 25 |
| de-rail:br-50 | 9 |
| de-rail:br-515 | 6 |
| de-rail:br-52 | 16 |
| de-rail:br-601 | 4 |
| de-rail:br-64 | 8 |
| de-rail:br-78 | 5 |
| de-rail:br-86 | 17 |
| de-rail:br-89 | 4 |
| de-rail:br-92 | 6 |
| de-rail:e-10-12 | 7 |
| de-rail:e-10-rheingold-1962 | 1 |
| de-rail:e-93 | 2 |
| de-rail:e-94 | 18 |
| de-rail:ice-1 | 1 |
| de-rail:ice-2 | 3 |
| de-rail:ice-3 | 1 |
| de-rail:koef-2 | 5 |
| de-rail:v-100 | 25 |
| de-rail:v-160 | 9 |
| de-rail:v-180 | 15 |
| de-rail:v-200 | 16 |
| de-rail:v-60 | 15 |
| de-rail:v-90 | 8 |
| de-rail:vt-98 | 2 |
| rail-plus:bb-22200 | 4 |
| rail-plus:bb-67400 | 4 |
| rail-plus:bb-9200 | 5 |
| rail-plus:br-103-0 | 2 |
| rail-plus:br-139 | 5 |
| rail-plus:br-146-2 | 2 |
| rail-plus:br-186 | 8 |
| rail-plus:br-187 | 2 |
| rail-plus:br-210 | 2 |
| rail-plus:br-248 | 6 |
| rail-plus:br-249 | 6 |
| rail-plus:br-285 | 2 |
| rail-plus:br-56-20 | 2 |
| rail-plus:br-62 | 4 |
| rail-plus:br-642 | 8 |
| rail-plus:br-650 | 4 |
| rail-plus:class-66 | 7 |
| rail-plus:class-77 | 3 |
| rail-plus:dr-106 | 2 |
| rail-plus:es44ac | 10 |
| rail-plus:eurodual | 3 |
| rail-plus:g-12 | 2 |
| rail-plus:g-2000 | 6 |
| rail-plus:gtl-4-4 | 3 |
| rail-plus:ns-1100 | 4 |
| rail-plus:ns-1600 | 3 |
| rail-plus:pt-2-3 | 4 |
| rail-plus:re-465 | 2 |
| rail-plus:rh-1144 | 2 |
| rail-plus:rh-1189 | 4 |
| rail-plus:rh-1216 | 4 |
| rail-plus:rh-1293 | 6 |
| rail-plus:rh-2016 | 4 |
| rail-plus:skoda-80e | 10 |
