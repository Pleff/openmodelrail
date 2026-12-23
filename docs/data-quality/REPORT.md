# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 3091 | 4153 | 552 | 165 | 31 | 1334 | 1757 | 0 | 0 |
| h0-maerklin | 723 | 1146 | 172 | 0 | 0 | 271 | 452 | 0 | 0 |
| n-fleischmann | 1561 | 2139 | 317 | 0 | 14 | 728 | 833 | 0 | 0 |
| n-minitrix | 807 | 868 | 63 | 165 | 17 | 335 | 472 | 0 | 0 |
| Lokomotiven | 1252 | 1257 | 5 | 0 | 0 | 1220 | 32 | 0 | 0 |
| Triebwagen | 49 | 49 | 0 | 0 | 0 | 43 | 6 | 0 | 0 |
| Triebzüge | 61 | 163 | 38 | 0 | 3 | 50 | 11 | 0 | 0 |
| Personenwagen | 653 | 846 | 139 | 97 | 5 | 0 | 653 | 0 | 0 |
| Güterwagen | 892 | 1414 | 271 | 68 | 2 | 0 | 892 | 0 | 0 |
| Sonderfahrzeuge | 14 | 19 | 2 | 0 | 0 | 0 | 14 | 0 | 0 |
| Unbestimmt | 141 | 277 | 68 | 0 | 0 | 0 | 141 | 0 | 0 |
| Gemischt | 29 | 128 | 29 | 0 | 21 | 21 | 8 | 0 | 0 |

Gültige Verweise: 1341. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 4153 | 4023 | 130 |
| runningNumber | 4153 | 954 | 3199 |
| minRadiusMm | 4153 | 942 | 3211 |
| eras | 4318 | 4294 | 24 |
| railways | 4318 | 4168 | 150 |
| traction | 1503 | 1489 | 14 |
| powered | 1503 | 690 | 813 |
| decoder | 1420 | 1399 | 21 |
| functions | 894 | 215 | 679 |
| setLengthMm | 165 | 165 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 0/1257 | 0/49 | 12/163 | 18/846 | 5/1414 | 0/19 | 0/277 | 95/128 |
| runningNumber | 348/1257 | 27/49 | 152/163 | 844/846 | 1414/1414 | 17/19 | 277/277 | 120/128 |
| minRadiusMm | 550/1257 | 25/49 | 135/163 | 697/846 | 1414/1414 | 13/19 | 255/277 | 122/128 |
| eras | 3/1257 | 0/49 | 0/163 | 0/943 | 5/1482 | 0/19 | 16/277 | 0/128 |
| railways | 46/1257 | 3/49 | 1/163 | 30/943 | 57/1482 | 0/19 | 13/277 | 0/128 |
| traction | 0/1257 | 0/49 | 14/163 | – | – | 0/6 | – | 0/28 |
| powered | 613/1257 | 46/49 | 153/163 | – | – | 1/6 | – | 0/28 |
| decoder | 9/1257 | 2/49 | 6/62 | 1/15 | – | 0/7 | 0/1 | 3/29 |
| functions | 596/795 | 33/36 | 25/29 | 11/11 | – | 6/6 | 1/1 | 7/16 |
| setLengthMm | – | – | – | 0/97 | 0/68 | – | – | – |

## Digitalfunktionen

4088 Funktionsbelegungen, davon 77 mit OTHER und 0 ohne Rolle. Die [Prüfliste](report.json) unter `functions.review` enthält Artikel, Einheitenindex (ab 0), Taste und Originaltext.

| Offene Beschriftung | Anzahl |
| --- | --- |
| Geräuschfunktion | 44 |
| Lichtfunktion | 5 |
| Schaffner (Ton) | 3 |
| Sonderfunktion | 3 |
| Gong | 2 |
| Hilfsbläser | 2 |
| Hilfsdiesel (Ton) | 2 |
| Motorwagen: Innenlicht mit WC-Geräusch | 2 |
| Steuerwagen: Innenlicht mit WC-Geräusch | 2 |
| Türbetätigung (Ton) | 2 |
| Abfahrtsequenz | 1 |
| Ablauffunktion | 1 |
| Fenster auf/zu (Ton) | 1 |
| Gasturbine (Ton) | 1 |
| Musik | 1 |
| Musik (Walkürenritt) | 1 |
| Nummerntafelbeleuchtung | 1 |
| Schaltfunktion | 1 |
| Tacho (Ton) | 1 |
| Wasserpumpe | 1 |

## Vorbilder

294 Baureihen, davon 0 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 294 | 233 | 61 |
| axleFormula | 294 | 294 | 0 |
| lengthMm | 294 | 262 | 32 |
| weightTonnes | 294 | 186 | 108 |
| vmaxKmh | 294 | 267 | 27 |
| builtFrom | 294 | 209 | 85 |
| builtTo | 294 | 190 | 104 |
| eras | 294 | 264 | 30 |
| railways | 294 | 267 | 27 |
| silhouette | 294 | 294 | 0 |
| widthMm | 294 | 241 | 53 |
| heightMm | 294 | 242 | 52 |
| powerKw | 294 | 180 | 114 |
| traction | 294 | 294 | 0 |
| src | 294 | 294 | 0 |

## Prüfhinweise

Keine Schlüsselkonflikte oder fehlenden Quellverweise.

## Modellartikel je Vorbild

| Vorbild | Artikel |
| --- | --- |
| ch-at-rail:ae-3-5 | 1 |
| ch-at-rail:ae-3-6-i | 1 |
| ch-at-rail:ae-3-6-ii | 1 |
| ch-at-rail:ae-6-6 | 13 |
| ch-at-rail:ae-6-8 | 1 |
| ch-at-rail:ae-8-14-11852 | 1 |
| ch-at-rail:am-842 | 1 |
| ch-at-rail:be-4-6 | 2 |
| ch-at-rail:c-5-6 | 1 |
| ch-at-rail:ce-6-8-i | 1 |
| ch-at-rail:ce-6-8-ii | 2 |
| ch-at-rail:ce-6-8-iii | 1 |
| ch-at-rail:eb-3-5 | 1 |
| ch-at-rail:ee-3-3 | 1 |
| ch-at-rail:rabe-501 | 3 |
| ch-at-rail:rae-4-8 | 1 |
| ch-at-rail:rce-2-4 | 1 |
| ch-at-rail:re-4-4-i | 1 |
| ch-at-rail:re-4-4-ii | 13 |
| ch-at-rail:re-4-4-ii-1 | 4 |
| ch-at-rail:re-4-4-ii-swiss-express | 2 |
| ch-at-rail:re-420-5 | 1 |
| ch-at-rail:re-421 | 6 |
| ch-at-rail:re-460 | 21 |
| ch-at-rail:re-484 | 5 |
| ch-at-rail:re-6-6 | 15 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1020-hg | 8 |
| ch-at-rail:rh-1043 | 1 |
| ch-at-rail:rh-1044 | 10 |
| ch-at-rail:rh-1110 | 2 |
| ch-at-rail:rh-1110-5 | 2 |
| ch-at-rail:rh-152 | 2 |
| ch-at-rail:rh-2048 | 4 |
| ch-at-rail:rh-44-ohne-bleche | 2 |
| ch-at-rail:rh-52-kabinentender | 2 |
| ch-at-rail:rh-86 | 4 |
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
| de-rail:br-03 | 4 |
| de-rail:br-03-10-db | 1 |
| de-rail:br-03-10-dr | 1 |
| de-rail:br-03-10-stromlinie | 1 |
| de-rail:br-06 | 1 |
| de-rail:br-06-stromlinie | 1 |
| de-rail:br-101 | 18 |
| de-rail:br-101-met | 2 |
| de-rail:br-103 | 7 |
| de-rail:br-103-222 | 1 |
| de-rail:br-103-lang | 14 |
| de-rail:br-110 | 7 |
| de-rail:br-110-3 | 17 |
| de-rail:br-110-dr | 2 |
| de-rail:br-111 | 8 |
| de-rail:br-111-dr | 2 |
| de-rail:br-112-1 | 4 |
| de-rail:br-112-dr | 6 |
| de-rail:br-114-db | 2 |
| de-rail:br-120 | 14 |
| de-rail:br-120-0 | 2 |
| de-rail:br-120-2 | 1 |
| de-rail:br-120-dr | 14 |
| de-rail:br-132 | 8 |
| de-rail:br-140 | 9 |
| de-rail:br-141 | 10 |
| de-rail:br-143 | 12 |
| de-rail:br-146-5 | 1 |
| de-rail:br-150 | 8 |
| de-rail:br-151 | 14 |
| de-rail:br-17-0 | 1 |
| de-rail:br-18 | 8 |
| de-rail:br-18-3 | 2 |
| de-rail:br-18-314 | 1 |
| de-rail:br-18-4-hochhaxige | 2 |
| de-rail:br-18-6 | 2 |
| de-rail:br-181-2 | 1 |
| de-rail:br-183 | 1 |
| de-rail:br-185-1 | 4 |
| de-rail:br-185-2 | 15 |
| de-rail:br-189 | 9 |
| de-rail:br-19-0 | 1 |
| de-rail:br-193 | 73 |
| de-rail:br-193-ac | 1 |
| de-rail:br-193-xload | 10 |
| de-rail:br-203-1 | 2 |
| de-rail:br-203-sri | 7 |
| de-rail:br-212 | 15 |
| de-rail:br-213 | 1 |
| de-rail:br-215 | 2 |
| de-rail:br-217 | 1 |
| de-rail:br-217-hutzen | 1 |
| de-rail:br-217-prototyp | 2 |
| de-rail:br-218 | 11 |
| de-rail:br-218-1-ohne-hutzen | 1 |
| de-rail:br-218-2 | 12 |
| de-rail:br-218-2-frueh | 6 |
| de-rail:br-218-3 | 4 |
| de-rail:br-218-4 | 15 |
| de-rail:br-218-4-frueh | 1 |
| de-rail:br-218-4-mtu4000 | 2 |
| de-rail:br-221 | 9 |
| de-rail:br-225 | 1 |
| de-rail:br-23 | 8 |
| de-rail:br-24 | 6 |
| de-rail:br-245 | 2 |
| de-rail:br-246 | 2 |
| de-rail:br-250-dr | 2 |
| de-rail:br-38 | 16 |
| de-rail:br-41 | 4 |
| de-rail:br-41-db-neubaukessel | 2 |
| de-rail:br-411 | 8 |
| de-rail:br-44 | 5 |
| de-rail:br-44-db | 8 |
| de-rail:br-44-db-oel | 5 |
| de-rail:br-44-dr | 2 |
| de-rail:br-44-dr-oel | 4 |
| de-rail:br-44-wanne | 2 |
| de-rail:br-45 | 1 |
| de-rail:br-462 | 2 |
| de-rail:br-50 | 10 |
| de-rail:br-50-kabinentender | 3 |
| de-rail:br-515 | 10 |
| de-rail:br-52 | 5 |
| de-rail:br-52-80 | 1 |
| de-rail:br-52-frostschutz | 1 |
| de-rail:br-52-gr | 4 |
| de-rail:br-52-speichen | 3 |
| de-rail:br-52-steifrahmentender | 2 |
| de-rail:br-54-15 | 2 |
| de-rail:br-56-2-8 | 2 |
| de-rail:br-59 | 1 |
| de-rail:br-601 | 8 |
| de-rail:br-602 | 2 |
| de-rail:br-64 | 13 |
| de-rail:br-65 | 7 |
| de-rail:br-701 | 2 |
| de-rail:br-724 | 1 |
| de-rail:br-75-4 | 1 |
| de-rail:br-78 | 8 |
| de-rail:br-78-10 | 2 |
| de-rail:br-80 | 1 |
| de-rail:br-86 | 7 |
| de-rail:br-86-bissel-gebremst | 2 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 1 |
| de-rail:br-86-scheibe-vorn | 1 |
| de-rail:br-89 | 1 |
| de-rail:br-92 | 6 |
| de-rail:br-94-5 | 3 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:d-311 | 10 |
| de-rail:d-ii | 2 |
| de-rail:e-10-12 | 8 |
| de-rail:e-10-rheingold-1962 | 1 |
| de-rail:e-19-0 | 1 |
| de-rail:e-36 | 1 |
| de-rail:e-44 | 4 |
| de-rail:e-44-5 | 1 |
| de-rail:e-52 | 2 |
| de-rail:e-69-05 | 2 |
| de-rail:e-70-0 | 2 |
| de-rail:e-71-1 | 1 |
| de-rail:e-93 | 4 |
| de-rail:e-94 | 14 |
| de-rail:e-94-aeg | 3 |
| de-rail:e-94-ssw | 2 |
| de-rail:e-95 | 1 |
| de-rail:es64p | 1 |
| de-rail:et-85 | 2 |
| de-rail:et-87 | 1 |
| de-rail:et-91 | 1 |
| de-rail:g-8-1 | 9 |
| de-rail:ice-1 | 5 |
| de-rail:ice-2 | 3 |
| de-rail:ice-3 | 1 |
| de-rail:koef-2 | 6 |
| de-rail:koef-3 | 1 |
| de-rail:lint-41 | 6 |
| de-rail:r-3-3 | 2 |
| de-rail:r-4-4 | 5 |
| de-rail:s-2-6 | 1 |
| de-rail:svt-137-hamburg | 2 |
| de-rail:v-100 | 11 |
| de-rail:v-160 | 4 |
| de-rail:v-160-lollo | 3 |
| de-rail:v-180 | 6 |
| de-rail:v-180-6a | 10 |
| de-rail:v-200 | 4 |
| de-rail:v-200-vorserie | 2 |
| de-rail:v-300 | 2 |
| de-rail:v-320 | 1 |
| de-rail:v-320-wiebe | 1 |
| de-rail:v-60 | 20 |
| de-rail:v-80 | 2 |
| de-rail:v-90 | 8 |
| de-rail:v-90-291 | 1 |
| de-rail:vt-18-16 | 1 |
| de-rail:vt-75-9 | 2 |
| de-rail:vt-88-9 | 2 |
| de-rail:vt-95 | 6 |
| de-rail:vt-98 | 4 |
| rail-plus:150-x | 4 |
| rail-plus:bb-15000 | 2 |
| rail-plus:bb-22200 | 12 |
| rail-plus:bb-26000 | 14 |
| rail-plus:bb-67000 | 1 |
| rail-plus:bb-67400 | 4 |
| rail-plus:bb-7200 | 7 |
| rail-plus:bb-9200 | 5 |
| rail-plus:br-103-0 | 2 |
| rail-plus:br-103-0-misch | 1 |
| rail-plus:br-139 | 5 |
| rail-plus:br-146-2 | 3 |
| rail-plus:br-186 | 9 |
| rail-plus:br-187 | 5 |
| rail-plus:br-210 | 5 |
| rail-plus:br-248 | 6 |
| rail-plus:br-249 | 6 |
| rail-plus:br-285 | 3 |
| rail-plus:br-56-20 | 4 |
| rail-plus:br-62 | 6 |
| rail-plus:br-642 | 12 |
| rail-plus:br-650 | 5 |
| rail-plus:cc-6500 | 2 |
| rail-plus:cc-72000 | 1 |
| rail-plus:cd-371 | 2 |
| rail-plus:cd-750 | 4 |
| rail-plus:cd-754 | 1 |
| rail-plus:cfl-4000 | 1 |
| rail-plus:class-66 | 7 |
| rail-plus:class-77 | 3 |
| rail-plus:csd-477-0 | 1 |
| rail-plus:csd-498-1 | 1 |
| rail-plus:csd-t478-3 | 1 |
| rail-plus:csd-t679-1 | 3 |
| rail-plus:d-753-it | 2 |
| rail-plus:dr-106 | 4 |
| rail-plus:dsb-eb | 2 |
| rail-plus:dsb-my | 2 |
| rail-plus:dsb-mz-iii | 1 |
| rail-plus:e-483 | 1 |
| rail-plus:emd-f7 | 1 |
| rail-plus:es44ac | 10 |
| rail-plus:es64u2 | 26 |
| rail-plus:es64u2-3p | 6 |
| rail-plus:es64u4 | 8 |
| rail-plus:est-241-a | 1 |
| rail-plus:euro9000 | 2 |
| rail-plus:eurodual | 3 |
| rail-plus:fs-e424 | 1 |
| rail-plus:g-12 | 3 |
| rail-plus:g-2000 | 6 |
| rail-plus:gtl-4-4 | 5 |
| rail-plus:icm | 3 |
| rail-plus:lner-a3 | 2 |
| rail-plus:mak-g-1206 | 1 |
| rail-plus:mav-m28 | 1 |
| rail-plus:mav-m62 | 4 |
| rail-plus:nmbs-201 | 1 |
| rail-plus:nmbs-205 | 1 |
| rail-plus:nohab-nmbs-202 | 2 |
| rail-plus:ns-1100 | 4 |
| rail-plus:ns-1200 | 2 |
| rail-plus:ns-1600 | 22 |
| rail-plus:ns-1700 | 7 |
| rail-plus:nsb-di-3a | 1 |
| rail-plus:nsb-di-7 | 1 |
| rail-plus:pt-2-3 | 6 |
| rail-plus:ram-tee | 2 |
| rail-plus:re-465 | 13 |
| rail-plus:renfe-252 | 1 |
| rail-plus:renfe-340 | 4 |
| rail-plus:rh-1189 | 4 |
| rail-plus:rh-2016 | 12 |
| rail-plus:shay-d | 1 |
| rail-plus:sj-f | 2 |
| rail-plus:sj-rc5 | 1 |
| rail-plus:sj-rc6 | 2 |
| rail-plus:skoda-80e | 10 |
| rail-plus:sncb-1 | 1 |
| rail-plus:sncf-141-r | 1 |
| rail-plus:sncf-cc-65000 | 1 |
| rail-plus:tgv-duplex | 2 |
| rail-plus:up-big-boy | 2 |
| rail-plus:up-challenger | 1 |
