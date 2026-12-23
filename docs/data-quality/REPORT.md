# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 5089 | 7120 | 1051 | 168 | 264 | 2920 | 2169 | 0 | 0 |
| h0-maerklin | 723 | 1146 | 172 | 0 | 0 | 280 | 443 | 0 | 0 |
| h0-roco-ac | 399 | 532 | 50 | 0 | 42 | 360 | 39 | 0 | 0 |
| h0-roco | 1599 | 2433 | 447 | 3 | 189 | 1190 | 409 | 0 | 0 |
| n-fleischmann | 1561 | 2141 | 319 | 0 | 16 | 749 | 812 | 0 | 0 |
| n-minitrix | 807 | 868 | 63 | 165 | 17 | 341 | 466 | 0 | 0 |
| Lokomotiven | 2378 | 2397 | 19 | 0 | 14 | 2366 | 12 | 0 | 0 |
| Triebwagen | 80 | 93 | 13 | 0 | 13 | 78 | 2 | 0 | 0 |
| Triebzüge | 125 | 422 | 102 | 0 | 59 | 116 | 9 | 0 | 0 |
| Personenwagen | 1007 | 1573 | 314 | 99 | 97 | 0 | 1007 | 0 | 0 |
| Güterwagen | 1282 | 2125 | 481 | 68 | 45 | 309 | 973 | 0 | 0 |
| Sonderfahrzeuge | 27 | 33 | 5 | 1 | 0 | 11 | 16 | 0 | 0 |
| Unbestimmt | 142 | 280 | 69 | 0 | 0 | 0 | 142 | 0 | 0 |
| Gemischt | 48 | 197 | 48 | 0 | 36 | 40 | 8 | 0 | 0 |

Gültige Verweise: 3201. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 7120 | 6199 | 921 |
| runningNumber | 7120 | 2092 | 5028 |
| minRadiusMm | 7120 | 2260 | 4860 |
| eras | 7288 | 7264 | 24 |
| railways | 7288 | 7138 | 150 |
| traction | 2954 | 2940 | 14 |
| powered | 2942 | 1902 | 1040 |
| decoder | 2787 | 2744 | 43 |
| functions | 1800 | 215 | 1585 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 28/2397 | 26/93 | 239/422 | 349/1573 | 123/2125 | 0/33 | 0/280 | 156/197 |
| runningNumber | 412/2397 | 47/93 | 381/422 | 1571/1573 | 2125/2125 | 31/33 | 280/280 | 181/197 |
| minRadiusMm | 550/2397 | 38/93 | 332/422 | 1354/1573 | 2125/2125 | 20/33 | 258/280 | 183/197 |
| eras | 3/2397 | 0/93 | 0/422 | 0/1672 | 5/2193 | 0/34 | 16/280 | 0/197 |
| railways | 46/2397 | 3/93 | 1/422 | 30/1672 | 57/2193 | 0/34 | 13/280 | 0/197 |
| traction | 0/2397 | 0/93 | 14/422 | – | – | 0/6 | – | 0/36 |
| powered | 615/2397 | 46/80 | 378/416 | – | – | 1/13 | – | 0/36 |
| decoder | 9/2397 | 2/84 | 28/140 | 1/109 | 0/4 | 0/14 | 0/1 | 3/38 |
| functions | 1337/1536 | 55/58 | 63/67 | 99/99 | 4/4 | 13/13 | 1/1 | 13/22 |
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

492 Baureihen, davon 0 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 492 | 414 | 78 |
| axleFormula | 492 | 492 | 0 |
| lengthMm | 492 | 441 | 51 |
| weightTonnes | 492 | 332 | 160 |
| vmaxKmh | 492 | 402 | 90 |
| builtFrom | 492 | 349 | 143 |
| builtTo | 492 | 288 | 204 |
| eras | 492 | 462 | 30 |
| railways | 492 | 464 | 28 |
| silhouette | 492 | 492 | 0 |
| widthMm | 492 | 319 | 173 |
| heightMm | 492 | 368 | 124 |
| powerKw | 400 | 256 | 144 |
| traction | 400 | 400 | 0 |
| src | 492 | 492 | 0 |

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
| ch-at-rail:kkstb-310 | 8 |
| ch-at-rail:kkstb-629 | 5 |
| ch-at-rail:kkstb-85 | 2 |
| ch-at-rail:noelb-mh | 4 |
| ch-at-rail:rabde-500 | 3 |
| ch-at-rail:rabe-501 | 3 |
| ch-at-rail:rabe-502 | 6 |
| ch-at-rail:rae-4-8 | 1 |
| ch-at-rail:rce-2-4 | 1 |
| ch-at-rail:re-4-4-i | 1 |
| ch-at-rail:re-4-4-ii | 30 |
| ch-at-rail:re-4-4-ii-1 | 13 |
| ch-at-rail:re-4-4-ii-swiss-express | 5 |
| ch-at-rail:re-4-4-iii | 12 |
| ch-at-rail:re-420-5 | 7 |
| ch-at-rail:re-421 | 9 |
| ch-at-rail:re-450 | 1 |
| ch-at-rail:re-460 | 30 |
| ch-at-rail:re-484 | 11 |
| ch-at-rail:re-494 | 3 |
| ch-at-rail:re-6-6 | 29 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1020-hg | 14 |
| ch-at-rail:rh-1041 | 3 |
| ch-at-rail:rh-1042 | 6 |
| ch-at-rail:rh-1042-5 | 12 |
| ch-at-rail:rh-1043 | 4 |
| ch-at-rail:rh-1044 | 25 |
| ch-at-rail:rh-1046 | 3 |
| ch-at-rail:rh-1099 | 6 |
| ch-at-rail:rh-1110 | 2 |
| ch-at-rail:rh-1110-5 | 2 |
| ch-at-rail:rh-1245 | 6 |
| ch-at-rail:rh-152 | 2 |
| ch-at-rail:rh-1670 | 3 |
| ch-at-rail:rh-2043 | 3 |
| ch-at-rail:rh-2048 | 4 |
| ch-at-rail:rh-2062 | 3 |
| ch-at-rail:rh-2067 | 6 |
| ch-at-rail:rh-2095 | 8 |
| ch-at-rail:rh-2143 | 18 |
| ch-at-rail:rh-44-ohne-bleche | 2 |
| ch-at-rail:rh-4705 | 3 |
| ch-at-rail:rh-4706 | 3 |
| ch-at-rail:rh-5042 | 3 |
| ch-at-rail:rh-52-kabinentender | 5 |
| ch-at-rail:rh-86 | 4 |
| ch-at-rail:sb-109 | 5 |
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
| de-rail:br-101 | 33 |
| de-rail:br-101-met | 2 |
| de-rail:br-103 | 10 |
| de-rail:br-103-222 | 1 |
| de-rail:br-103-lang | 17 |
| de-rail:br-108-dr | 3 |
| de-rail:br-110 | 10 |
| de-rail:br-110-3 | 17 |
| de-rail:br-110-dr | 11 |
| de-rail:br-111 | 8 |
| de-rail:br-111-dr | 4 |
| de-rail:br-112-0 | 3 |
| de-rail:br-112-1 | 7 |
| de-rail:br-112-dr | 6 |
| de-rail:br-114-db | 5 |
| de-rail:br-120 | 14 |
| de-rail:br-120-0 | 2 |
| de-rail:br-120-2 | 1 |
| de-rail:br-120-dr | 20 |
| de-rail:br-132 | 22 |
| de-rail:br-140 | 12 |
| de-rail:br-141 | 16 |
| de-rail:br-143 | 18 |
| de-rail:br-145 | 15 |
| de-rail:br-146-0 | 3 |
| de-rail:br-146-5 | 1 |
| de-rail:br-147 | 4 |
| de-rail:br-150 | 8 |
| de-rail:br-151 | 23 |
| de-rail:br-17-0 | 1 |
| de-rail:br-17-10 | 3 |
| de-rail:br-18 | 8 |
| de-rail:br-18-201 | 3 |
| de-rail:br-18-3 | 2 |
| de-rail:br-18-314 | 1 |
| de-rail:br-18-4-hochhaxige | 2 |
| de-rail:br-18-6 | 2 |
| de-rail:br-181-2 | 1 |
| de-rail:br-183 | 1 |
| de-rail:br-185-1 | 23 |
| de-rail:br-185-2 | 30 |
| de-rail:br-189 | 30 |
| de-rail:br-19-0 | 1 |
| de-rail:br-193 | 163 |
| de-rail:br-193-ac | 19 |
| de-rail:br-193-xload | 25 |
| de-rail:br-203-1 | 2 |
| de-rail:br-203-sri | 10 |
| de-rail:br-212 | 16 |
| de-rail:br-213 | 1 |
| de-rail:br-215 | 2 |
| de-rail:br-217 | 1 |
| de-rail:br-217-hutzen | 4 |
| de-rail:br-217-prototyp | 5 |
| de-rail:br-218 | 12 |
| de-rail:br-218-1-ohne-hutzen | 1 |
| de-rail:br-218-2 | 12 |
| de-rail:br-218-2-frueh | 6 |
| de-rail:br-218-3 | 10 |
| de-rail:br-218-4 | 23 |
| de-rail:br-218-4-frueh | 1 |
| de-rail:br-218-4-mtu4000 | 2 |
| de-rail:br-22 | 2 |
| de-rail:br-221 | 9 |
| de-rail:br-225 | 1 |
| de-rail:br-23 | 12 |
| de-rail:br-234 | 6 |
| de-rail:br-24 | 12 |
| de-rail:br-245 | 2 |
| de-rail:br-246 | 2 |
| de-rail:br-250-dr | 20 |
| de-rail:br-35-1 | 3 |
| de-rail:br-38 | 42 |
| de-rail:br-39 | 3 |
| de-rail:br-408 | 12 |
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
| de-rail:br-50 | 23 |
| de-rail:br-50-kabinentender | 6 |
| de-rail:br-50-neubautender | 3 |
| de-rail:br-515 | 13 |
| de-rail:br-52 | 22 |
| de-rail:br-52-80 | 4 |
| de-rail:br-52-frostschutz | 1 |
| de-rail:br-52-gr | 4 |
| de-rail:br-52-speichen | 3 |
| de-rail:br-52-steifrahmentender | 2 |
| de-rail:br-54-15 | 2 |
| de-rail:br-56-2-8 | 2 |
| de-rail:br-58-30 | 4 |
| de-rail:br-59 | 1 |
| de-rail:br-601 | 13 |
| de-rail:br-602 | 2 |
| de-rail:br-605 | 3 |
| de-rail:br-628-4 | 6 |
| de-rail:br-64 | 22 |
| de-rail:br-65 | 7 |
| de-rail:br-701 | 2 |
| de-rail:br-716 | 1 |
| de-rail:br-724 | 1 |
| de-rail:br-724-003 | 2 |
| de-rail:br-75-4 | 1 |
| de-rail:br-78 | 8 |
| de-rail:br-78-10 | 2 |
| de-rail:br-80 | 1 |
| de-rail:br-85 | 6 |
| de-rail:br-86 | 10 |
| de-rail:br-86-bissel-gebremst | 5 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 1 |
| de-rail:br-86-scheibe-vorn | 1 |
| de-rail:br-86-uek | 3 |
| de-rail:br-86-windleitbleche | 3 |
| de-rail:br-89 | 9 |
| de-rail:br-92 | 6 |
| de-rail:br-94-5 | 3 |
| de-rail:br-95-0 | 3 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:d-311 | 19 |
| de-rail:d-ii | 2 |
| de-rail:dhg-500-c | 1 |
| de-rail:e-10-12 | 8 |
| de-rail:e-10-rheingold-1962 | 1 |
| de-rail:e-16 | 6 |
| de-rail:e-19-0 | 2 |
| de-rail:e-36 | 1 |
| de-rail:e-44 | 16 |
| de-rail:e-44-5 | 7 |
| de-rail:e-52 | 2 |
| de-rail:e-60 | 3 |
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
| de-rail:v-180 | 15 |
| de-rail:v-180-6a | 13 |
| de-rail:v-200 | 4 |
| de-rail:v-200-vorserie | 2 |
| de-rail:v-240 | 3 |
| de-rail:v-300 | 2 |
| de-rail:v-300-starkenberger | 3 |
| de-rail:v-320 | 1 |
| de-rail:v-320-wiebe | 1 |
| de-rail:v-60 | 20 |
| de-rail:v-80 | 5 |
| de-rail:v-90 | 17 |
| de-rail:v-90-291 | 1 |
| de-rail:vt-18-16 | 1 |
| de-rail:vt-75-9 | 2 |
| de-rail:vt-88-9 | 2 |
| de-rail:vt-92-5 | 1 |
| de-rail:vt-95 | 6 |
| de-rail:vt-98 | 5 |
| de-rail:wr-360-c14 | 5 |
| freight-cars:ddm-9880 | 2 |
| freight-cars:ealos-t-058 | 2 |
| freight-cars:eanos-052 | 7 |
| freight-cars:eaos-106 | 7 |
| freight-cars:eas-066 | 5 |
| freight-cars:eas-069 | 1 |
| freight-cars:es-025 | 10 |
| freight-cars:f-z-120 | 4 |
| freight-cars:faals-150 | 2 |
| freight-cars:faals-151 | 2 |
| freight-cars:falns-183 | 5 |
| freight-cars:falrrs-152 | 2 |
| freight-cars:fals-wap | 8 |
| freight-cars:fammoorr-050 | 2 |
| freight-cars:fans-128 | 1 |
| freight-cars:fccpps-085 | 2 |
| freight-cars:fcs-092 | 1 |
| freight-cars:g-kassel | 5 |
| freight-cars:gabs-uic | 8 |
| freight-cars:gbs-252 | 5 |
| freight-cars:ghs-oppeln | 2 |
| freight-cars:gkks-1k | 2 |
| freight-cars:glrhs-dresden | 4 |
| freight-cars:gos-245 | 3 |
| freight-cars:gs-210 | 8 |
| freight-cars:habbiins-2739 | 3 |
| freight-cars:habbillns-351 | 5 |
| freight-cars:habbins-350 | 2 |
| freight-cars:habins-347 | 1 |
| freight-cars:hbbillns-305 | 6 |
| freight-cars:hbbins-306 | 2 |
| freight-cars:hbis-299 | 1 |
| freight-cars:hccrrs-332 | 2 |
| freight-cars:himrrs-h27 | 2 |
| freight-cars:k-wuppertal | 3 |
| freight-cars:kbs-442 | 3 |
| freight-cars:ks-446 | 5 |
| freight-cars:laaers-560 | 2 |
| freight-cars:laaprs-4395 | 2 |
| freight-cars:laekks-543 | 1 |
| freight-cars:o-halle | 3 |
| freight-cars:om-breslau | 7 |
| freight-cars:omm-linz | 3 |
| freight-cars:ommu-klagenfurt | 3 |
| freight-cars:ommu-villach | 11 |
| freight-cars:omu-reko | 1 |
| freight-cars:res-687 | 11 |
| freight-cars:res-x-679 | 1 |
| freight-cars:rilns-654 | 4 |
| freight-cars:rils-3541 | 1 |
| freight-cars:rils-652 | 2 |
| freight-cars:rkmp | 1 |
| freight-cars:rm-stuttgart | 1 |
| freight-cars:rnoos-644 | 2 |
| freight-cars:rnoos-uz-3523 | 1 |
| freight-cars:rns-3505 | 1 |
| freight-cars:rs-412za | 1 |
| freight-cars:rs-680 | 3 |
| freight-cars:rs-684 | 10 |
| freight-cars:rs-stuttgart | 4 |
| freight-cars:saadkms-690 | 5 |
| freight-cars:samms-709 | 7 |
| freight-cars:sdggmrs-738 | 19 |
| freight-cars:sdggmrs-t2000 | 8 |
| freight-cars:sdgmns-743 | 2 |
| freight-cars:sdgnss-t5 | 12 |
| freight-cars:sggmrs-715 | 1 |
| freight-cars:sgns-691 | 20 |
| freight-cars:shimmns-708 | 13 |
| freight-cars:shimmns-718 | 4 |
| freight-cars:shmmns-s12 | 4 |
| freight-cars:tadgs-959 | 2 |
| freight-cars:tads-958 | 1 |
| freight-cars:taems-889 | 1 |
| freight-cars:tbis-869 | 1 |
| freight-cars:tcs-850 | 1 |
| freight-cars:tdgs-930 | 2 |
| freight-cars:tdns-0130 | 2 |
| freight-cars:tdrrs-0884 | 1 |
| freight-cars:tims-858 | 1 |
| freight-cars:tms-851 | 1 |
| freight-cars:uacns-70 | 4 |
| freight-cars:uacs-4511 | 4 |
| freight-cars:uacs-8090 | 2 |
| freight-cars:ud-mas | 2 |
| freight-cars:uh-1r | 2 |
| freight-cars:v-altona | 1 |
| freight-cars:wtm-matisa | 1 |
| freight-cars:z-5 | 6 |
| freight-cars:zags-110 | 3 |
| freight-cars:zans-95 | 11 |
| rail-plus:150-x | 4 |
| rail-plus:a1aa1a-68000 | 3 |
| rail-plus:a1aa1a-68500 | 3 |
| rail-plus:bb-15000 | 8 |
| rail-plus:bb-22200 | 18 |
| rail-plus:bb-25150 | 2 |
| rail-plus:bb-26000 | 23 |
| rail-plus:bb-67000 | 1 |
| rail-plus:bb-67400 | 4 |
| rail-plus:bb-7200 | 9 |
| rail-plus:bb-9200 | 5 |
| rail-plus:bb-9300 | 2 |
| rail-plus:bm-t-1 | 1 |
| rail-plus:br-103-0 | 5 |
| rail-plus:br-103-0-misch | 1 |
| rail-plus:br-139 | 8 |
| rail-plus:br-146-2 | 6 |
| rail-plus:br-186 | 36 |
| rail-plus:br-187 | 5 |
| rail-plus:br-210 | 5 |
| rail-plus:br-248 | 6 |
| rail-plus:br-249 | 6 |
| rail-plus:br-285 | 3 |
| rail-plus:br-56-20 | 4 |
| rail-plus:br-62 | 6 |
| rail-plus:br-642 | 12 |
| rail-plus:br-650 | 15 |
| rail-plus:cc-6500 | 5 |
| rail-plus:cc-72000 | 4 |
| rail-plus:cc-72100 | 3 |
| rail-plus:cd-371 | 2 |
| rail-plus:cd-742-modernisiert | 2 |
| rail-plus:cd-749 | 4 |
| rail-plus:cd-750 | 8 |
| rail-plus:cd-754 | 10 |
| rail-plus:cdc-393 | 6 |
| rail-plus:cfl-4000 | 4 |
| rail-plus:class-66 | 7 |
| rail-plus:class-77 | 3 |
| rail-plus:csd-477-0 | 8 |
| rail-plus:csd-498-1 | 1 |
| rail-plus:csd-e469-1 | 10 |
| rail-plus:csd-e499-3 | 3 |
| rail-plus:csd-es499-1 | 5 |
| rail-plus:csd-m152-0 | 12 |
| rail-plus:csd-s499-2 | 2 |
| rail-plus:csd-t466-2 | 15 |
| rail-plus:csd-t478-1 | 8 |
| rail-plus:csd-t478-3 | 8 |
| rail-plus:csd-t669-0 | 6 |
| rail-plus:csd-t679-1 | 7 |
| rail-plus:d-753-it | 2 |
| rail-plus:dr-106 | 7 |
| rail-plus:dsb-eb | 2 |
| rail-plus:dsb-my | 2 |
| rail-plus:dsb-mz-iii | 1 |
| rail-plus:e-483 | 1 |
| rail-plus:edk-750 | 7 |
| rail-plus:emd-f7 | 1 |
| rail-plus:es44ac | 10 |
| rail-plus:es64u2 | 46 |
| rail-plus:es64u2-3p | 12 |
| rail-plus:es64u4 | 19 |
| rail-plus:est-241-a | 1 |
| rail-plus:euro9000 | 2 |
| rail-plus:eurodual | 3 |
| rail-plus:flirt-3-4 | 3 |
| rail-plus:flirt-3-5 | 3 |
| rail-plus:flirt-3-6 | 3 |
| rail-plus:flirt-evo-4 | 5 |
| rail-plus:fs-225-6000 | 1 |
| rail-plus:fs-aln-448-460 | 3 |
| rail-plus:fs-e412 | 3 |
| rail-plus:fs-e424 | 1 |
| rail-plus:fs-e432 | 3 |
| rail-plus:fs-e444r | 2 |
| rail-plus:fs-e656 | 2 |
| rail-plus:g-12 | 3 |
| rail-plus:g-2000 | 6 |
| rail-plus:gtl-4-4 | 5 |
| rail-plus:icm | 3 |
| rail-plus:iore | 3 |
| rail-plus:lner-a3 | 2 |
| rail-plus:mak-g-1206 | 1 |
| rail-plus:mav-302 | 2 |
| rail-plus:mav-m28 | 1 |
| rail-plus:mav-m62 | 16 |
| rail-plus:nmbs-201 | 1 |
| rail-plus:nmbs-205 | 1 |
| rail-plus:nohab-nmbs-202 | 2 |
| rail-plus:ns-1100 | 4 |
| rail-plus:ns-1200 | 8 |
| rail-plus:ns-1600 | 39 |
| rail-plus:ns-1700 | 16 |
| rail-plus:ns-200 | 8 |
| rail-plus:ns-2400 | 8 |
| rail-plus:ns-plan-v | 6 |
| rail-plus:nsb-di-3a | 1 |
| rail-plus:nsb-di-7 | 1 |
| rail-plus:pkp-ep05 | 4 |
| rail-plus:pkp-eu05 | 2 |
| rail-plus:pt-2-3 | 11 |
| rail-plus:ram-tee | 2 |
| rail-plus:re-465 | 19 |
| rail-plus:renfe-252 | 1 |
| rail-plus:renfe-340 | 4 |
| rail-plus:rh-1189 | 4 |
| rail-plus:rh-2016 | 33 |
| rail-plus:robel-54-22 | 2 |
| rail-plus:shay-d | 1 |
| rail-plus:sj-da | 3 |
| rail-plus:sj-f | 2 |
| rail-plus:sj-rc4 | 18 |
| rail-plus:sj-rc5 | 1 |
| rail-plus:sj-rc6 | 2 |
| rail-plus:sj-rm | 3 |
| rail-plus:skoda-80e | 16 |
| rail-plus:smartron | 3 |
| rail-plus:sncb-1 | 1 |
| rail-plus:sncf-141-r | 1 |
| rail-plus:sncf-cc-65000 | 1 |
| rail-plus:sncf-y-8000 | 2 |
| rail-plus:tgv-duplex | 2 |
| rail-plus:traxx-ms3 | 9 |
| rail-plus:up-big-boy | 2 |
| rail-plus:up-challenger | 1 |
| rail-plus:up-challenger-oel | 1 |
| rail-plus:usatc-s160 | 3 |
| rail-plus:vectron-dc | 2 |
