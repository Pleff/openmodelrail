# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 4096 | 5645 | 814 | 168 | 147 | 1980 | 2116 | 0 | 0 |
| h0-maerklin | 723 | 1146 | 172 | 0 | 0 | 280 | 443 | 0 | 0 |
| h0-roco-ac | 198 | 265 | 25 | 0 | 20 | 176 | 22 | 0 | 0 |
| h0-roco | 807 | 1225 | 235 | 3 | 94 | 434 | 373 | 0 | 0 |
| n-fleischmann | 1561 | 2141 | 319 | 0 | 16 | 749 | 812 | 0 | 0 |
| n-minitrix | 807 | 868 | 63 | 165 | 17 | 341 | 466 | 0 | 0 |
| Lokomotiven | 1812 | 1822 | 10 | 0 | 5 | 1800 | 12 | 0 | 0 |
| Triebwagen | 64 | 73 | 9 | 0 | 9 | 62 | 2 | 0 | 0 |
| Triebzüge | 88 | 289 | 65 | 0 | 27 | 79 | 9 | 0 | 0 |
| Personenwagen | 853 | 1233 | 238 | 99 | 55 | 0 | 853 | 0 | 0 |
| Güterwagen | 1078 | 1761 | 380 | 68 | 24 | 0 | 1078 | 0 | 0 |
| Sonderfahrzeuge | 19 | 23 | 3 | 1 | 0 | 7 | 12 | 0 | 0 |
| Unbestimmt | 143 | 283 | 70 | 0 | 0 | 0 | 143 | 0 | 0 |
| Gemischt | 39 | 161 | 39 | 0 | 27 | 32 | 7 | 0 | 0 |

Gültige Verweise: 1992. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 5645 | 5123 | 522 |
| runningNumber | 5645 | 1523 | 4122 |
| minRadiusMm | 5645 | 1584 | 4061 |
| eras | 5813 | 5789 | 24 |
| railways | 5813 | 5663 | 150 |
| traction | 2224 | 2210 | 14 |
| powered | 2216 | 1290 | 926 |
| decoder | 2088 | 2058 | 30 |
| functions | 1337 | 215 | 1122 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 10/1822 | 18/73 | 126/289 | 184/1233 | 64/1761 | 0/23 | 0/283 | 120/161 |
| runningNumber | 374/1822 | 36/73 | 269/289 | 1231/1233 | 1761/1761 | 21/23 | 283/283 | 147/161 |
| minRadiusMm | 550/1822 | 34/73 | 234/289 | 1059/1233 | 1761/1761 | 13/23 | 261/283 | 149/161 |
| eras | 3/1822 | 0/73 | 0/289 | 0/1332 | 5/1829 | 0/24 | 16/283 | 0/161 |
| railways | 46/1822 | 3/73 | 1/289 | 30/1332 | 57/1829 | 0/24 | 13/283 | 0/161 |
| traction | 0/1822 | 0/73 | 14/289 | – | – | 0/6 | – | 0/34 |
| powered | 615/1822 | 46/64 | 264/286 | – | – | 1/10 | – | 0/34 |
| decoder | 9/1822 | 2/68 | 15/95 | 1/54 | 0/2 | 0/11 | 0/1 | 3/35 |
| functions | 962/1161 | 46/49 | 41/45 | 49/49 | 2/2 | 10/10 | 1/1 | 11/20 |
| setLengthMm | – | – | – | 0/99 | 0/68 | 0/1 | – | – |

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

372 Baureihen, davon 0 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 372 | 308 | 64 |
| axleFormula | 372 | 372 | 0 |
| lengthMm | 372 | 331 | 41 |
| weightTonnes | 372 | 243 | 129 |
| vmaxKmh | 372 | 333 | 39 |
| builtFrom | 372 | 268 | 104 |
| builtTo | 372 | 247 | 125 |
| eras | 372 | 342 | 30 |
| railways | 372 | 345 | 27 |
| silhouette | 372 | 372 | 0 |
| widthMm | 372 | 301 | 71 |
| heightMm | 372 | 302 | 70 |
| powerKw | 371 | 232 | 139 |
| traction | 371 | 371 | 0 |
| src | 372 | 372 | 0 |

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
| ch-at-rail:bls-re-4-4 | 3 |
| ch-at-rail:c-5-6 | 1 |
| ch-at-rail:ce-6-8-i | 1 |
| ch-at-rail:ce-6-8-ii | 2 |
| ch-at-rail:ce-6-8-iii | 1 |
| ch-at-rail:de-4-4-stahlkasten | 3 |
| ch-at-rail:eb-3-5 | 1 |
| ch-at-rail:ee-3-3 | 1 |
| ch-at-rail:kkstb-310 | 6 |
| ch-at-rail:kkstb-629 | 5 |
| ch-at-rail:kkstb-85 | 2 |
| ch-at-rail:rabde-500 | 3 |
| ch-at-rail:rabe-501 | 3 |
| ch-at-rail:rabe-502 | 3 |
| ch-at-rail:rae-4-8 | 1 |
| ch-at-rail:rce-2-4 | 1 |
| ch-at-rail:re-4-4-i | 1 |
| ch-at-rail:re-4-4-ii | 24 |
| ch-at-rail:re-4-4-ii-1 | 7 |
| ch-at-rail:re-4-4-ii-swiss-express | 5 |
| ch-at-rail:re-4-4-iii | 6 |
| ch-at-rail:re-420-5 | 4 |
| ch-at-rail:re-421 | 6 |
| ch-at-rail:re-450 | 1 |
| ch-at-rail:re-460 | 24 |
| ch-at-rail:re-484 | 8 |
| ch-at-rail:re-6-6 | 26 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1020-hg | 11 |
| ch-at-rail:rh-1041 | 3 |
| ch-at-rail:rh-1042-5 | 6 |
| ch-at-rail:rh-1043 | 1 |
| ch-at-rail:rh-1044 | 19 |
| ch-at-rail:rh-1099 | 4 |
| ch-at-rail:rh-1110 | 2 |
| ch-at-rail:rh-1110-5 | 2 |
| ch-at-rail:rh-1245 | 3 |
| ch-at-rail:rh-152 | 2 |
| ch-at-rail:rh-2048 | 4 |
| ch-at-rail:rh-2062 | 1 |
| ch-at-rail:rh-2067 | 3 |
| ch-at-rail:rh-2095 | 6 |
| ch-at-rail:rh-2143 | 9 |
| ch-at-rail:rh-44-ohne-bleche | 2 |
| ch-at-rail:rh-4706 | 3 |
| ch-at-rail:rh-5042 | 3 |
| ch-at-rail:rh-52-kabinentender | 2 |
| ch-at-rail:rh-86 | 4 |
| ch-at-rail:sb-109 | 3 |
| de-rail:bb-ii | 1 |
| de-rail:br-01 | 8 |
| de-rail:br-01-10-altbau | 2 |
| de-rail:br-01-10-neubau | 3 |
| de-rail:br-01-10-oel | 4 |
| de-rail:br-01-10-stromlinie | 2 |
| de-rail:br-01-5-boxpok | 2 |
| de-rail:br-01-5-oel | 4 |
| de-rail:br-01-frueh | 2 |
| de-rail:br-01-kurztender | 1 |
| de-rail:br-01-witte | 12 |
| de-rail:br-03 | 4 |
| de-rail:br-03-10-db | 1 |
| de-rail:br-03-10-dr | 1 |
| de-rail:br-03-10-stromlinie | 1 |
| de-rail:br-06 | 1 |
| de-rail:br-06-stromlinie | 1 |
| de-rail:br-10 | 3 |
| de-rail:br-101 | 24 |
| de-rail:br-101-met | 2 |
| de-rail:br-103 | 10 |
| de-rail:br-103-222 | 1 |
| de-rail:br-103-lang | 17 |
| de-rail:br-108-dr | 3 |
| de-rail:br-110 | 7 |
| de-rail:br-110-3 | 17 |
| de-rail:br-110-dr | 5 |
| de-rail:br-111 | 8 |
| de-rail:br-111-dr | 2 |
| de-rail:br-112-0 | 3 |
| de-rail:br-112-1 | 7 |
| de-rail:br-112-dr | 6 |
| de-rail:br-114-db | 2 |
| de-rail:br-120 | 14 |
| de-rail:br-120-0 | 2 |
| de-rail:br-120-2 | 1 |
| de-rail:br-120-dr | 17 |
| de-rail:br-132 | 16 |
| de-rail:br-140 | 12 |
| de-rail:br-141 | 13 |
| de-rail:br-143 | 15 |
| de-rail:br-145 | 6 |
| de-rail:br-146-5 | 1 |
| de-rail:br-147 | 4 |
| de-rail:br-150 | 8 |
| de-rail:br-151 | 20 |
| de-rail:br-17-0 | 1 |
| de-rail:br-17-10 | 3 |
| de-rail:br-18 | 8 |
| de-rail:br-18-3 | 2 |
| de-rail:br-18-314 | 1 |
| de-rail:br-18-4-hochhaxige | 2 |
| de-rail:br-18-6 | 2 |
| de-rail:br-181-2 | 1 |
| de-rail:br-183 | 1 |
| de-rail:br-185-1 | 14 |
| de-rail:br-185-2 | 21 |
| de-rail:br-189 | 24 |
| de-rail:br-19-0 | 1 |
| de-rail:br-193 | 118 |
| de-rail:br-193-ac | 10 |
| de-rail:br-193-xload | 19 |
| de-rail:br-203-1 | 2 |
| de-rail:br-203-sri | 7 |
| de-rail:br-212 | 16 |
| de-rail:br-213 | 1 |
| de-rail:br-215 | 2 |
| de-rail:br-217 | 1 |
| de-rail:br-217-hutzen | 1 |
| de-rail:br-217-prototyp | 5 |
| de-rail:br-218 | 12 |
| de-rail:br-218-1-ohne-hutzen | 1 |
| de-rail:br-218-2 | 12 |
| de-rail:br-218-2-frueh | 6 |
| de-rail:br-218-3 | 4 |
| de-rail:br-218-4 | 20 |
| de-rail:br-218-4-frueh | 1 |
| de-rail:br-218-4-mtu4000 | 2 |
| de-rail:br-22 | 2 |
| de-rail:br-221 | 9 |
| de-rail:br-225 | 1 |
| de-rail:br-23 | 10 |
| de-rail:br-234 | 6 |
| de-rail:br-24 | 6 |
| de-rail:br-245 | 2 |
| de-rail:br-246 | 2 |
| de-rail:br-250-dr | 8 |
| de-rail:br-35-1 | 3 |
| de-rail:br-38 | 33 |
| de-rail:br-39 | 3 |
| de-rail:br-408 | 6 |
| de-rail:br-41 | 4 |
| de-rail:br-41-db-neubaukessel | 2 |
| de-rail:br-411 | 8 |
| de-rail:br-42-90 | 1 |
| de-rail:br-44 | 5 |
| de-rail:br-44-db | 8 |
| de-rail:br-44-db-oel | 8 |
| de-rail:br-44-dr | 2 |
| de-rail:br-44-dr-oel | 4 |
| de-rail:br-44-wanne | 2 |
| de-rail:br-45 | 1 |
| de-rail:br-462 | 2 |
| de-rail:br-50 | 16 |
| de-rail:br-50-kabinentender | 3 |
| de-rail:br-50-neubautender | 3 |
| de-rail:br-515 | 13 |
| de-rail:br-52 | 14 |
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
| de-rail:br-628-4 | 3 |
| de-rail:br-64 | 13 |
| de-rail:br-65 | 7 |
| de-rail:br-701 | 2 |
| de-rail:br-716 | 1 |
| de-rail:br-724 | 1 |
| de-rail:br-724-003 | 2 |
| de-rail:br-75-4 | 1 |
| de-rail:br-78 | 8 |
| de-rail:br-78-10 | 2 |
| de-rail:br-80 | 1 |
| de-rail:br-86 | 10 |
| de-rail:br-86-bissel-gebremst | 2 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 1 |
| de-rail:br-86-scheibe-vorn | 1 |
| de-rail:br-86-uek | 3 |
| de-rail:br-86-windleitbleche | 3 |
| de-rail:br-89 | 3 |
| de-rail:br-92 | 6 |
| de-rail:br-94-5 | 3 |
| de-rail:br-95-0 | 3 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:d-311 | 13 |
| de-rail:d-ii | 2 |
| de-rail:dhg-500-c | 1 |
| de-rail:e-10-12 | 8 |
| de-rail:e-10-rheingold-1962 | 1 |
| de-rail:e-16 | 3 |
| de-rail:e-19-0 | 2 |
| de-rail:e-36 | 1 |
| de-rail:e-44 | 13 |
| de-rail:e-44-5 | 7 |
| de-rail:e-52 | 2 |
| de-rail:e-69-05 | 5 |
| de-rail:e-70-0 | 2 |
| de-rail:e-70-2 | 1 |
| de-rail:e-71-1 | 1 |
| de-rail:e-93 | 4 |
| de-rail:e-94 | 17 |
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
| de-rail:ice-s | 2 |
| de-rail:koef-2 | 6 |
| de-rail:koef-3 | 5 |
| de-rail:lint-41 | 6 |
| de-rail:ptl-2-2 | 3 |
| de-rail:r-3-3 | 2 |
| de-rail:r-4-4 | 5 |
| de-rail:s-2-6 | 1 |
| de-rail:svt-137-hamburg | 2 |
| de-rail:v-100 | 14 |
| de-rail:v-160 | 4 |
| de-rail:v-160-lollo | 3 |
| de-rail:v-180 | 9 |
| de-rail:v-180-6a | 13 |
| de-rail:v-200 | 4 |
| de-rail:v-200-vorserie | 2 |
| de-rail:v-300 | 2 |
| de-rail:v-300-starkenberger | 3 |
| de-rail:v-320 | 1 |
| de-rail:v-320-wiebe | 1 |
| de-rail:v-60 | 20 |
| de-rail:v-80 | 2 |
| de-rail:v-90 | 11 |
| de-rail:v-90-291 | 1 |
| de-rail:vt-18-16 | 1 |
| de-rail:vt-75-9 | 2 |
| de-rail:vt-88-9 | 2 |
| de-rail:vt-92-5 | 1 |
| de-rail:vt-95 | 6 |
| de-rail:vt-98 | 5 |
| de-rail:wr-360-c14 | 5 |
| rail-plus:150-x | 4 |
| rail-plus:a1aa1a-68500 | 3 |
| rail-plus:bb-15000 | 8 |
| rail-plus:bb-22200 | 12 |
| rail-plus:bb-25150 | 2 |
| rail-plus:bb-26000 | 20 |
| rail-plus:bb-67000 | 1 |
| rail-plus:bb-67400 | 4 |
| rail-plus:bb-7200 | 7 |
| rail-plus:bb-9200 | 5 |
| rail-plus:bm-t-1 | 1 |
| rail-plus:br-103-0 | 2 |
| rail-plus:br-103-0-misch | 1 |
| rail-plus:br-139 | 5 |
| rail-plus:br-146-2 | 3 |
| rail-plus:br-186 | 27 |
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
| rail-plus:cc-72000 | 4 |
| rail-plus:cd-371 | 2 |
| rail-plus:cd-742-modernisiert | 2 |
| rail-plus:cd-749 | 2 |
| rail-plus:cd-750 | 6 |
| rail-plus:cd-754 | 5 |
| rail-plus:cdc-393 | 6 |
| rail-plus:cfl-4000 | 4 |
| rail-plus:class-66 | 7 |
| rail-plus:class-77 | 3 |
| rail-plus:csd-477-0 | 4 |
| rail-plus:csd-498-1 | 1 |
| rail-plus:csd-e469-1 | 4 |
| rail-plus:csd-m152-0 | 6 |
| rail-plus:csd-s499-2 | 2 |
| rail-plus:csd-t466-2 | 6 |
| rail-plus:csd-t478-1 | 2 |
| rail-plus:csd-t478-3 | 6 |
| rail-plus:csd-t669-0 | 2 |
| rail-plus:csd-t679-1 | 5 |
| rail-plus:d-753-it | 2 |
| rail-plus:dr-106 | 4 |
| rail-plus:dsb-eb | 2 |
| rail-plus:dsb-my | 2 |
| rail-plus:dsb-mz-iii | 1 |
| rail-plus:e-483 | 1 |
| rail-plus:edk-750 | 4 |
| rail-plus:emd-f7 | 1 |
| rail-plus:es44ac | 10 |
| rail-plus:es64u2 | 34 |
| rail-plus:es64u2-3p | 9 |
| rail-plus:es64u4 | 11 |
| rail-plus:est-241-a | 1 |
| rail-plus:euro9000 | 2 |
| rail-plus:eurodual | 3 |
| rail-plus:flirt-3-5 | 3 |
| rail-plus:flirt-3-6 | 3 |
| rail-plus:fs-e424 | 1 |
| rail-plus:fs-e432 | 3 |
| rail-plus:fs-e444r | 2 |
| rail-plus:g-12 | 3 |
| rail-plus:g-2000 | 6 |
| rail-plus:gtl-4-4 | 5 |
| rail-plus:icm | 3 |
| rail-plus:lner-a3 | 2 |
| rail-plus:mak-g-1206 | 1 |
| rail-plus:mav-302 | 2 |
| rail-plus:mav-m28 | 1 |
| rail-plus:mav-m62 | 12 |
| rail-plus:nmbs-201 | 1 |
| rail-plus:nmbs-205 | 1 |
| rail-plus:nohab-nmbs-202 | 2 |
| rail-plus:ns-1100 | 4 |
| rail-plus:ns-1200 | 5 |
| rail-plus:ns-1600 | 27 |
| rail-plus:ns-1700 | 16 |
| rail-plus:ns-200 | 4 |
| rail-plus:ns-2400 | 5 |
| rail-plus:ns-plan-v | 3 |
| rail-plus:nsb-di-3a | 1 |
| rail-plus:nsb-di-7 | 1 |
| rail-plus:pkp-ep05 | 2 |
| rail-plus:pkp-eu05 | 2 |
| rail-plus:pt-2-3 | 11 |
| rail-plus:ram-tee | 2 |
| rail-plus:re-465 | 16 |
| rail-plus:renfe-252 | 1 |
| rail-plus:renfe-340 | 4 |
| rail-plus:rh-1189 | 4 |
| rail-plus:rh-2016 | 18 |
| rail-plus:robel-54-22 | 2 |
| rail-plus:shay-d | 1 |
| rail-plus:sj-da | 3 |
| rail-plus:sj-f | 2 |
| rail-plus:sj-rc4 | 9 |
| rail-plus:sj-rc5 | 1 |
| rail-plus:sj-rc6 | 2 |
| rail-plus:skoda-80e | 13 |
| rail-plus:sncb-1 | 1 |
| rail-plus:sncf-141-r | 1 |
| rail-plus:sncf-cc-65000 | 1 |
| rail-plus:sncf-y-8000 | 2 |
| rail-plus:tgv-duplex | 2 |
| rail-plus:traxx-ms3 | 3 |
| rail-plus:up-big-boy | 2 |
| rail-plus:up-challenger | 1 |
| rail-plus:up-challenger-oel | 1 |
| rail-plus:vectron-dc | 2 |
