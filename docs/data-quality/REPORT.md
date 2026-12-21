# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 2885 | 3662 | 457 | 168 | 2 | 922 | 1963 | 0 | 0 |
| h0-maerklin | 723 | 1146 | 172 | 0 | 0 | 173 | 550 | 0 | 0 |
| n-fleischmann | 1452 | 1906 | 269 | 4 | 0 | 526 | 926 | 0 | 0 |
| n-minitrix | 710 | 610 | 16 | 164 | 2 | 223 | 487 | 0 | 0 |
| Lokomotiven | 1197 | 1200 | 3 | 0 | 0 | 887 | 310 | 0 | 0 |
| Triebwagen | 49 | 49 | 0 | 0 | 0 | 12 | 37 | 0 | 0 |
| Triebzüge | 50 | 125 | 27 | 0 | 0 | 22 | 28 | 0 | 0 |
| Personenwagen | 598 | 740 | 119 | 99 | 0 | 0 | 598 | 0 | 0 |
| Güterwagen | 840 | 1268 | 240 | 68 | 0 | 0 | 840 | 0 | 0 |
| Sonderfahrzeuge | 8 | 10 | 1 | 1 | 0 | 0 | 8 | 0 | 0 |
| Unbestimmt | 141 | 266 | 65 | 0 | 0 | 0 | 141 | 0 | 0 |
| Gemischt | 2 | 4 | 2 | 0 | 2 | 1 | 1 | 0 | 0 |

Gültige Verweise: 923. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 3662 | 3658 | 4 |
| runningNumber | 3662 | 656 | 3006 |
| minRadiusMm | 3662 | 501 | 3161 |
| eras | 3830 | 3806 | 24 |
| railways | 3830 | 3527 | 303 |
| traction | 1377 | 1377 | 0 |
| powered | 1377 | 591 | 786 |
| decoder | 1316 | 1305 | 11 |
| functions | 836 | 185 | 651 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 0/1200 | 0/49 | 0/125 | 0/740 | 0/1268 | 0/10 | 0/266 | 4/4 |
| runningNumber | 558/1200 | 45/49 | 117/125 | 740/740 | 1268/1268 | 10/10 | 266/266 | 2/4 |
| minRadiusMm | 884/1200 | 42/49 | 119/125 | 591/740 | 1268/1268 | 9/10 | 244/266 | 4/4 |
| eras | 3/1200 | 0/49 | 0/125 | 0/839 | 5/1336 | 0/11 | 16/266 | 0/4 |
| railways | 61/1200 | 5/49 | 24/125 | 99/839 | 82/1336 | 1/11 | 31/266 | 0/4 |
| traction | 0/1200 | 0/49 | 0/125 | – | – | 0/1 | – | 0/2 |
| powered | 614/1200 | 47/49 | 125/125 | – | – | 0/1 | – | 0/2 |
| decoder | 7/1200 | 3/49 | 0/50 | 1/12 | – | 0/2 | 0/1 | 0/2 |
| functions | 581/760 | 32/35 | 23/25 | 11/11 | – | 2/2 | 1/1 | 1/2 |
| setLengthMm | – | – | – | 0/99 | 0/68 | 0/1 | – | – |

## Digitalfunktionen

3619 Funktionsbelegungen, davon 42 mit OTHER und 0 ohne Rolle. Die [Prüfliste](report.json) unter `functions.review` enthält Artikel, Einheitenindex (ab 0), Taste und Originaltext.

| Offene Beschriftung | Anzahl |
| --- | --- |
| Geräuschfunktion | 22 |
| Schaffner (Ton) | 3 |
| Gong | 2 |
| Hilfsdiesel (Ton) | 2 |
| Motorwagen: Innenlicht mit WC-Geräusch | 2 |
| Steuerwagen: Innenlicht mit WC-Geräusch | 2 |
| Türbetätigung (Ton) | 2 |
| Abfahrtsequenz | 1 |
| Fenster auf/zu (Ton) | 1 |
| Gasturbine (Ton) | 1 |
| Musik | 1 |
| Musik (Walkürenritt) | 1 |
| Tacho (Ton) | 1 |
| Wasserpumpe | 1 |

## Vorbilder

181 Baureihen, davon 0 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 181 | 105 | 76 |
| axleFormula | 181 | 181 | 0 |
| lengthMm | 181 | 162 | 19 |
| weightTonnes | 181 | 116 | 65 |
| vmaxKmh | 181 | 167 | 14 |
| builtFrom | 181 | 103 | 78 |
| builtTo | 181 | 91 | 90 |
| eras | 181 | 146 | 35 |
| railways | 181 | 152 | 29 |
| silhouette | 181 | 152 | 29 |
| widthMm | 181 | 151 | 30 |
| heightMm | 181 | 152 | 29 |
| powerKw | 181 | 125 | 56 |
| traction | 181 | 181 | 0 |
| src | 181 | 181 | 0 |

## Prüfhinweise

Keine Schlüsselkonflikte oder fehlenden Quellverweise.

## Modellartikel je Vorbild

| Vorbild | Artikel |
| --- | --- |
| ch-at-rail:ae-6-6 | 11 |
| ch-at-rail:ce-6-8-ii | 2 |
| ch-at-rail:re-4-4-ii | 13 |
| ch-at-rail:re-4-4-ii-1 | 4 |
| ch-at-rail:re-4-4-ii-swiss-express | 2 |
| ch-at-rail:re-420-5 | 1 |
| ch-at-rail:re-421 | 6 |
| ch-at-rail:re-460 | 20 |
| ch-at-rail:re-6-6 | 15 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1020 | 1 |
| ch-at-rail:rh-1020-hg | 8 |
| ch-at-rail:rh-1044 | 6 |
| ch-at-rail:rh-1116 | 10 |
| ch-at-rail:rh-1116-ch | 4 |
| ch-at-rail:rh-152 | 2 |
| ch-at-rail:rh-2048 | 4 |
| ch-at-rail:rh-44 | 1 |
| ch-at-rail:rh-44-ohne-bleche | 2 |
| ch-at-rail:rh-52 | 1 |
| ch-at-rail:rh-52-kabinentender | 2 |
| ch-at-rail:rh-86 | 2 |
| de-rail:br-01 | 8 |
| de-rail:br-01-10-altbau | 2 |
| de-rail:br-01-10-neubau | 3 |
| de-rail:br-01-10-oel | 4 |
| de-rail:br-01-10-stromlinie | 2 |
| de-rail:br-01-5-boxpok | 2 |
| de-rail:br-01-5-oel | 1 |
| de-rail:br-01-frueh | 2 |
| de-rail:br-01-kurztender | 1 |
| de-rail:br-01-witte | 12 |
| de-rail:br-03 | 5 |
| de-rail:br-101 | 17 |
| de-rail:br-101-met | 2 |
| de-rail:br-103 | 6 |
| de-rail:br-103-222 | 1 |
| de-rail:br-103-lang | 12 |
| de-rail:br-110 | 7 |
| de-rail:br-110-3 | 14 |
| de-rail:br-110-dr | 2 |
| de-rail:br-111 | 7 |
| de-rail:br-112-1 | 4 |
| de-rail:br-112-dr | 6 |
| de-rail:br-120 | 16 |
| de-rail:br-120-dr | 14 |
| de-rail:br-132 | 8 |
| de-rail:br-140 | 8 |
| de-rail:br-141 | 9 |
| de-rail:br-143 | 12 |
| de-rail:br-150 | 7 |
| de-rail:br-151 | 9 |
| de-rail:br-18 | 9 |
| de-rail:br-182 | 2 |
| de-rail:br-183 | 1 |
| de-rail:br-185 | 15 |
| de-rail:br-189 | 7 |
| de-rail:br-193 | 26 |
| de-rail:br-193-ac | 1 |
| de-rail:br-193-db | 10 |
| de-rail:br-193-hupac | 6 |
| de-rail:br-193-sbb | 10 |
| de-rail:br-193-xload | 8 |
| de-rail:br-203-1 | 2 |
| de-rail:br-212 | 14 |
| de-rail:br-213 | 1 |
| de-rail:br-215 | 1 |
| de-rail:br-217 | 1 |
| de-rail:br-217-hutzen | 1 |
| de-rail:br-217-prototyp | 2 |
| de-rail:br-218 | 11 |
| de-rail:br-218-1-ohne-hutzen | 1 |
| de-rail:br-218-2 | 12 |
| de-rail:br-218-2-frueh | 6 |
| de-rail:br-218-3 | 4 |
| de-rail:br-218-4 | 14 |
| de-rail:br-218-4-frueh | 1 |
| de-rail:br-218-4-mtu4000 | 1 |
| de-rail:br-221 | 9 |
| de-rail:br-225 | 1 |
| de-rail:br-23 | 2 |
| de-rail:br-24 | 6 |
| de-rail:br-254 | 5 |
| de-rail:br-38 | 10 |
| de-rail:br-41 | 4 |
| de-rail:br-411 | 6 |
| de-rail:br-44 | 4 |
| de-rail:br-44-db | 8 |
| de-rail:br-44-db-oel | 5 |
| de-rail:br-44-dr | 2 |
| de-rail:br-44-dr-oel | 4 |
| de-rail:br-44-wanne | 1 |
| de-rail:br-50 | 9 |
| de-rail:br-515 | 6 |
| de-rail:br-52 | 5 |
| de-rail:br-52-80 | 1 |
| de-rail:br-52-frostschutz | 1 |
| de-rail:br-52-gr | 4 |
| de-rail:br-52-steifrahmentender | 2 |
| de-rail:br-601 | 4 |
| de-rail:br-64 | 8 |
| de-rail:br-78 | 5 |
| de-rail:br-86 | 7 |
| de-rail:br-86-bissel-gebremst | 2 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 1 |
| de-rail:br-86-scheibe-vorn | 1 |
| de-rail:br-89 | 4 |
| de-rail:br-92 | 6 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:e-10-12 | 7 |
| de-rail:e-10-rheingold-1962 | 1 |
| de-rail:e-93 | 4 |
| de-rail:e-94 | 8 |
| de-rail:e-94-aeg | 3 |
| de-rail:e-94-ssw | 2 |
| de-rail:ice-1 | 1 |
| de-rail:ice-2 | 3 |
| de-rail:ice-3 | 1 |
| de-rail:koef-2 | 5 |
| de-rail:v-100 | 9 |
| de-rail:v-160 | 4 |
| de-rail:v-160-lollo | 3 |
| de-rail:v-180 | 15 |
| de-rail:v-200 | 3 |
| de-rail:v-200-vorserie | 2 |
| de-rail:v-300 | 1 |
| de-rail:v-320 | 1 |
| de-rail:v-320-wiebe | 1 |
| de-rail:v-60 | 15 |
| de-rail:v-90 | 8 |
| de-rail:vt-98 | 2 |
| rail-plus:150-x | 4 |
| rail-plus:150-y | 2 |
| rail-plus:bb-22200 | 4 |
| rail-plus:bb-67400 | 4 |
| rail-plus:bb-9200 | 5 |
| rail-plus:br-103-0 | 2 |
| rail-plus:br-103-0-misch | 1 |
| rail-plus:br-139 | 5 |
| rail-plus:br-146-2 | 2 |
| rail-plus:br-186 | 8 |
| rail-plus:br-187 | 2 |
| rail-plus:br-210 | 5 |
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
| rail-plus:es64u2 | 8 |
| rail-plus:es64u2-3p | 2 |
| rail-plus:es64u4 | 4 |
| rail-plus:eurodual | 3 |
| rail-plus:g-12 | 2 |
| rail-plus:g-2000 | 6 |
| rail-plus:gtl-4-4 | 3 |
| rail-plus:ns-1100 | 4 |
| rail-plus:ns-1600 | 3 |
| rail-plus:pkp-370 | 1 |
| rail-plus:pkp-370-ic | 2 |
| rail-plus:pt-2-3 | 4 |
| rail-plus:re-465 | 12 |
| rail-plus:re-475 | 3 |
| rail-plus:rh-1144 | 2 |
| rail-plus:rh-1189 | 4 |
| rail-plus:rh-1216 | 4 |
| rail-plus:rh-1293 | 3 |
| rail-plus:rh-1293-a41 | 2 |
| rail-plus:rh-1293-a60 | 2 |
| rail-plus:rh-2016 | 4 |
| rail-plus:rh-383 | 3 |
| rail-plus:rh-470 | 3 |
| rail-plus:rh-471-5 | 2 |
| rail-plus:skoda-80e | 10 |
