# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 2885 | 3662 | 457 | 168 | 2 | 1260 | 1625 | 0 | 0 |
| h0-maerklin | 723 | 1146 | 172 | 0 | 0 | 271 | 452 | 0 | 0 |
| n-fleischmann | 1452 | 1906 | 269 | 4 | 0 | 694 | 758 | 0 | 0 |
| n-minitrix | 710 | 610 | 16 | 164 | 2 | 295 | 415 | 0 | 0 |
| Lokomotiven | 1196 | 1199 | 3 | 0 | 0 | 1173 | 23 | 0 | 0 |
| Triebwagen | 48 | 48 | 0 | 0 | 0 | 42 | 6 | 0 | 0 |
| Triebzüge | 50 | 125 | 27 | 0 | 0 | 43 | 7 | 0 | 0 |
| Personenwagen | 599 | 741 | 119 | 99 | 0 | 0 | 599 | 0 | 0 |
| Güterwagen | 840 | 1268 | 240 | 68 | 0 | 0 | 840 | 0 | 0 |
| Sonderfahrzeuge | 9 | 11 | 1 | 1 | 0 | 0 | 9 | 0 | 0 |
| Unbestimmt | 141 | 266 | 65 | 0 | 0 | 0 | 141 | 0 | 0 |
| Gemischt | 2 | 4 | 2 | 0 | 2 | 2 | 0 | 0 | 0 |

Gültige Verweise: 1263. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 3662 | 3658 | 4 |
| runningNumber | 3662 | 906 | 2756 |
| minRadiusMm | 3662 | 502 | 3160 |
| eras | 3830 | 3806 | 24 |
| railways | 3830 | 3528 | 302 |
| traction | 1376 | 1376 | 0 |
| powered | 1376 | 591 | 785 |
| decoder | 1315 | 1305 | 10 |
| functions | 836 | 185 | 651 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 0/1199 | 0/48 | 0/125 | 0/741 | 0/1268 | 0/11 | 0/266 | 4/4 |
| runningNumber | 328/1199 | 27/48 | 114/125 | 740/741 | 1268/1268 | 11/11 | 266/266 | 2/4 |
| minRadiusMm | 883/1199 | 41/48 | 119/125 | 592/741 | 1268/1268 | 9/11 | 244/266 | 4/4 |
| eras | 3/1199 | 0/48 | 0/125 | 0/840 | 5/1336 | 0/12 | 16/266 | 0/4 |
| railways | 60/1199 | 5/48 | 24/125 | 99/840 | 82/1336 | 1/12 | 31/266 | 0/4 |
| traction | 0/1199 | 0/48 | 0/125 | – | – | 0/2 | – | 0/2 |
| powered | 613/1199 | 46/48 | 125/125 | – | – | 1/2 | – | 0/2 |
| decoder | 7/1199 | 2/48 | 0/50 | 1/12 | – | 0/3 | 0/1 | 0/2 |
| functions | 580/759 | 32/35 | 23/25 | 11/11 | – | 3/3 | 1/1 | 1/2 |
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

331 Baureihen, davon 0 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 331 | 249 | 82 |
| axleFormula | 331 | 331 | 0 |
| lengthMm | 331 | 294 | 37 |
| weightTonnes | 331 | 197 | 134 |
| vmaxKmh | 331 | 299 | 32 |
| builtFrom | 331 | 214 | 117 |
| builtTo | 331 | 194 | 137 |
| eras | 331 | 296 | 35 |
| railways | 331 | 301 | 30 |
| silhouette | 331 | 331 | 0 |
| widthMm | 331 | 277 | 54 |
| heightMm | 331 | 278 | 53 |
| powerKw | 331 | 199 | 132 |
| traction | 331 | 331 | 0 |
| src | 331 | 331 | 0 |

## Prüfhinweise

Keine Schlüsselkonflikte oder fehlenden Quellverweise.

## Modellartikel je Vorbild

| Vorbild | Artikel |
| --- | --- |
| ch-at-rail:ae-3-5 | 1 |
| ch-at-rail:ae-3-6-i | 1 |
| ch-at-rail:ae-3-6-ii | 1 |
| ch-at-rail:ae-6-6 | 11 |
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
| ch-at-rail:re-460 | 20 |
| ch-at-rail:re-482 | 1 |
| ch-at-rail:re-484 | 4 |
| ch-at-rail:re-485 | 1 |
| ch-at-rail:re-486 | 1 |
| ch-at-rail:re-6-6 | 15 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1020 | 1 |
| ch-at-rail:rh-1020-hg | 8 |
| ch-at-rail:rh-1043 | 1 |
| ch-at-rail:rh-1044 | 6 |
| ch-at-rail:rh-1110 | 2 |
| ch-at-rail:rh-1110-5 | 2 |
| ch-at-rail:rh-1116 | 10 |
| ch-at-rail:rh-1116-ch | 4 |
| ch-at-rail:rh-152 | 2 |
| ch-at-rail:rh-2048 | 4 |
| ch-at-rail:rh-44 | 1 |
| ch-at-rail:rh-44-ohne-bleche | 2 |
| ch-at-rail:rh-5022 | 2 |
| ch-at-rail:rh-52 | 1 |
| ch-at-rail:rh-52-kabinentender | 2 |
| ch-at-rail:rh-638 | 3 |
| ch-at-rail:rh-792 | 2 |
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
| de-rail:br-03 | 4 |
| de-rail:br-03-10-db | 1 |
| de-rail:br-03-10-dr | 1 |
| de-rail:br-03-10-stromlinie | 1 |
| de-rail:br-06 | 1 |
| de-rail:br-06-stromlinie | 1 |
| de-rail:br-101 | 17 |
| de-rail:br-101-met | 2 |
| de-rail:br-103 | 6 |
| de-rail:br-103-222 | 1 |
| de-rail:br-103-lang | 12 |
| de-rail:br-110 | 7 |
| de-rail:br-110-3 | 14 |
| de-rail:br-110-dr | 2 |
| de-rail:br-111 | 7 |
| de-rail:br-111-dr | 2 |
| de-rail:br-112-1 | 4 |
| de-rail:br-112-dr | 6 |
| de-rail:br-114-db | 1 |
| de-rail:br-120 | 13 |
| de-rail:br-120-0 | 2 |
| de-rail:br-120-2 | 1 |
| de-rail:br-120-dr | 14 |
| de-rail:br-132 | 8 |
| de-rail:br-140 | 8 |
| de-rail:br-141 | 9 |
| de-rail:br-143 | 12 |
| de-rail:br-146-5 | 1 |
| de-rail:br-150 | 7 |
| de-rail:br-151 | 13 |
| de-rail:br-17-0 | 1 |
| de-rail:br-18 | 7 |
| de-rail:br-18-3 | 2 |
| de-rail:br-18-314 | 1 |
| de-rail:br-18-4-hochhaxige | 2 |
| de-rail:br-18-6 | 2 |
| de-rail:br-181-2 | 1 |
| de-rail:br-182 | 2 |
| de-rail:br-183 | 1 |
| de-rail:br-185 | 2 |
| de-rail:br-185-1 | 2 |
| de-rail:br-185-2 | 11 |
| de-rail:br-189 | 9 |
| de-rail:br-19-0 | 1 |
| de-rail:br-193 | 26 |
| de-rail:br-193-ac | 1 |
| de-rail:br-193-db | 10 |
| de-rail:br-193-hupac | 6 |
| de-rail:br-193-sbb | 10 |
| de-rail:br-193-xload | 8 |
| de-rail:br-203-1 | 2 |
| de-rail:br-203-sri | 7 |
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
| de-rail:br-23 | 6 |
| de-rail:br-24 | 6 |
| de-rail:br-245 | 2 |
| de-rail:br-246 | 1 |
| de-rail:br-250-dr | 2 |
| de-rail:br-254 | 5 |
| de-rail:br-38 | 11 |
| de-rail:br-41 | 4 |
| de-rail:br-41-db-neubaukessel | 2 |
| de-rail:br-411 | 6 |
| de-rail:br-44 | 4 |
| de-rail:br-44-db | 8 |
| de-rail:br-44-db-oel | 5 |
| de-rail:br-44-dr | 2 |
| de-rail:br-44-dr-oel | 4 |
| de-rail:br-44-wanne | 1 |
| de-rail:br-45 | 1 |
| de-rail:br-462 | 2 |
| de-rail:br-50 | 8 |
| de-rail:br-50-kabinentender | 1 |
| de-rail:br-515 | 10 |
| de-rail:br-52 | 5 |
| de-rail:br-52-80 | 1 |
| de-rail:br-52-frostschutz | 1 |
| de-rail:br-52-gr | 4 |
| de-rail:br-52-steifrahmentender | 2 |
| de-rail:br-54-15 | 2 |
| de-rail:br-56-2-8 | 2 |
| de-rail:br-59 | 1 |
| de-rail:br-601 | 6 |
| de-rail:br-602 | 2 |
| de-rail:br-64 | 13 |
| de-rail:br-65 | 7 |
| de-rail:br-701 | 2 |
| de-rail:br-724 | 1 |
| de-rail:br-75-4 | 1 |
| de-rail:br-78 | 4 |
| de-rail:br-78-10 | 2 |
| de-rail:br-80 | 1 |
| de-rail:br-86 | 7 |
| de-rail:br-86-bissel-gebremst | 2 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 1 |
| de-rail:br-86-scheibe-vorn | 1 |
| de-rail:br-89 | 1 |
| de-rail:br-92 | 4 |
| de-rail:br-94-5 | 1 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:d-311 | 2 |
| de-rail:d-ii | 2 |
| de-rail:e-10-12 | 7 |
| de-rail:e-10-rheingold-1962 | 1 |
| de-rail:e-19-0 | 1 |
| de-rail:e-36 | 1 |
| de-rail:e-44 | 2 |
| de-rail:e-44-5 | 1 |
| de-rail:e-52 | 2 |
| de-rail:e-69-05 | 2 |
| de-rail:e-70-0 | 2 |
| de-rail:e-71-1 | 1 |
| de-rail:e-93 | 4 |
| de-rail:e-94 | 8 |
| de-rail:e-94-aeg | 3 |
| de-rail:e-94-ssw | 2 |
| de-rail:e-95 | 1 |
| de-rail:es64p | 1 |
| de-rail:et-85 | 2 |
| de-rail:et-87 | 1 |
| de-rail:et-91 | 1 |
| de-rail:g-8-1 | 6 |
| de-rail:ice-1 | 3 |
| de-rail:ice-2 | 3 |
| de-rail:ice-3 | 1 |
| de-rail:koef-2 | 6 |
| de-rail:koef-3 | 1 |
| de-rail:lint-41 | 6 |
| de-rail:r-3-3 | 2 |
| de-rail:r-4-4 | 4 |
| de-rail:s-2-6 | 1 |
| de-rail:svt-137-hamburg | 1 |
| de-rail:v-100 | 11 |
| de-rail:v-160 | 4 |
| de-rail:v-160-lollo | 3 |
| de-rail:v-180 | 6 |
| de-rail:v-180-6a | 10 |
| de-rail:v-200 | 4 |
| de-rail:v-200-vorserie | 2 |
| de-rail:v-300 | 1 |
| de-rail:v-320 | 1 |
| de-rail:v-320-wiebe | 1 |
| de-rail:v-60 | 19 |
| de-rail:v-80 | 2 |
| de-rail:v-90 | 8 |
| de-rail:v-90-291 | 1 |
| de-rail:vt-18-16 | 1 |
| de-rail:vt-75-9 | 2 |
| de-rail:vt-88-9 | 2 |
| de-rail:vt-95 | 6 |
| de-rail:vt-98 | 3 |
| rail-plus:150-x | 4 |
| rail-plus:150-y | 2 |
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
| rail-plus:br-186 | 8 |
| rail-plus:br-187 | 3 |
| rail-plus:br-210 | 5 |
| rail-plus:br-248 | 6 |
| rail-plus:br-249 | 6 |
| rail-plus:br-285 | 2 |
| rail-plus:br-56-20 | 2 |
| rail-plus:br-62 | 6 |
| rail-plus:br-642 | 10 |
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
| rail-plus:es64u2 | 8 |
| rail-plus:es64u2-3p | 2 |
| rail-plus:es64u4 | 4 |
| rail-plus:est-241-a | 1 |
| rail-plus:euro9000 | 2 |
| rail-plus:eurodual | 3 |
| rail-plus:fs-460 | 2 |
| rail-plus:fs-e424 | 1 |
| rail-plus:g-12 | 3 |
| rail-plus:g-2000 | 6 |
| rail-plus:gc-re | 1 |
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
| rail-plus:ns-1600 | 21 |
| rail-plus:ns-1700 | 7 |
| rail-plus:nsb-di-3a | 1 |
| rail-plus:nsb-di-5 | 1 |
| rail-plus:nsb-di-7 | 1 |
| rail-plus:pkp-370 | 1 |
| rail-plus:pkp-370-ic | 2 |
| rail-plus:pkp-eu46 | 2 |
| rail-plus:pkp-ty5 | 1 |
| rail-plus:pt-2-3 | 6 |
| rail-plus:ram-tee | 1 |
| rail-plus:re-465 | 12 |
| rail-plus:re-475 | 3 |
| rail-plus:renfe-252 | 1 |
| rail-plus:renfe-340 | 4 |
| rail-plus:rh-1144 | 2 |
| rail-plus:rh-1189 | 4 |
| rail-plus:rh-1216 | 4 |
| rail-plus:rh-1293 | 3 |
| rail-plus:rh-1293-a41 | 2 |
| rail-plus:rh-1293-a60 | 2 |
| rail-plus:rh-2016 | 12 |
| rail-plus:rh-383 | 3 |
| rail-plus:rh-470 | 3 |
| rail-plus:rh-471-5 | 2 |
| rail-plus:shay-d | 1 |
| rail-plus:sj-f | 2 |
| rail-plus:sj-rc5 | 1 |
| rail-plus:sj-rc6 | 2 |
| rail-plus:skoda-80e | 10 |
| rail-plus:sncb-1 | 1 |
| rail-plus:sncb-64 | 2 |
| rail-plus:sncb-81 | 1 |
| rail-plus:sncf-141-r | 1 |
| rail-plus:sncf-150-z | 1 |
| rail-plus:sncf-232-tc | 2 |
| rail-plus:sncf-cc-65000 | 1 |
| rail-plus:tgv-duplex | 2 |
| rail-plus:up-big-boy | 1 |
| rail-plus:up-challenger | 1 |
