# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 5851 | 8162 | 1211 | 168 | 333 | 3510 | 2341 | 0 | 0 |
| h0-maerklin | 723 | 1146 | 172 | 0 | 0 | 280 | 443 | 0 | 0 |
| h0-roco-ac | 477 | 630 | 57 | 0 | 47 | 436 | 41 | 0 | 0 |
| h0-roco | 1911 | 2870 | 510 | 3 | 214 | 1440 | 471 | 0 | 0 |
| n-fleischmann | 1561 | 2141 | 319 | 0 | 16 | 749 | 812 | 0 | 0 |
| n-minitrix | 807 | 868 | 63 | 165 | 17 | 341 | 466 | 0 | 0 |
| n-piko | 372 | 507 | 90 | 0 | 39 | 264 | 108 | 0 | 0 |
| Lokomotiven | 2807 | 2829 | 22 | 0 | 17 | 2795 | 12 | 0 | 0 |
| Triebwagen | 113 | 130 | 17 | 0 | 17 | 111 | 2 | 0 | 0 |
| Triebzüge | 158 | 524 | 135 | 0 | 90 | 149 | 9 | 0 | 0 |
| Personenwagen | 1166 | 1835 | 378 | 99 | 114 | 0 | 1166 | 0 | 0 |
| Güterwagen | 1365 | 2264 | 516 | 68 | 47 | 381 | 984 | 0 | 0 |
| Sonderfahrzeuge | 32 | 41 | 6 | 1 | 0 | 14 | 18 | 0 | 0 |
| Unbestimmt | 142 | 280 | 69 | 0 | 0 | 0 | 142 | 0 | 0 |
| Gemischt | 68 | 259 | 68 | 0 | 48 | 60 | 8 | 0 | 0 |

Gültige Verweise: 3837. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 8162 | 7033 | 1129 |
| runningNumber | 8162 | 2417 | 5745 |
| minRadiusMm | 8162 | 3018 | 5144 |
| eras | 8330 | 8290 | 40 |
| railways | 8330 | 8179 | 151 |
| traction | 3543 | 3529 | 14 |
| powered | 3531 | 2177 | 1354 |
| decoder | 3318 | 3273 | 45 |
| functions | 2058 | 215 | 1843 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 34/2829 | 34/130 | 333/524 | 398/1835 | 128/2264 | 0/41 | 0/280 | 202/259 |
| runningNumber | 540/2829 | 73/130 | 477/524 | 1830/1835 | 2263/2264 | 39/41 | 280/280 | 243/259 |
| minRadiusMm | 550/2829 | 42/130 | 403/524 | 1449/1835 | 2231/2264 | 20/41 | 258/280 | 191/259 |
| eras | 11/2829 | 0/130 | 0/524 | 4/1934 | 9/2332 | 0/42 | 16/280 | 0/259 |
| railways | 47/2829 | 3/130 | 1/524 | 30/1934 | 57/2332 | 0/42 | 13/280 | 0/259 |
| traction | 0/2829 | 0/130 | 14/524 | – | – | 0/6 | – | 0/54 |
| powered | 788/2829 | 70/113 | 480/518 | – | – | 1/17 | – | 15/54 |
| decoder | 9/2829 | 2/118 | 30/175 | 1/113 | 0/4 | 0/18 | 0/1 | 3/60 |
| functions | 1562/1761 | 66/69 | 70/74 | 101/101 | 4/4 | 17/17 | 1/1 | 22/31 |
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

537 Baureihen, davon 0 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 537 | 452 | 85 |
| axleFormula | 537 | 537 | 0 |
| lengthMm | 537 | 483 | 54 |
| weightTonnes | 537 | 372 | 165 |
| vmaxKmh | 537 | 443 | 94 |
| builtFrom | 537 | 390 | 147 |
| builtTo | 537 | 329 | 208 |
| eras | 537 | 509 | 28 |
| railways | 537 | 511 | 26 |
| silhouette | 537 | 537 | 0 |
| widthMm | 537 | 337 | 200 |
| heightMm | 537 | 386 | 151 |
| powerKw | 438 | 290 | 148 |
| traction | 438 | 438 | 0 |
| src | 537 | 537 | 0 |

## Prüfhinweise

Keine Schlüsselkonflikte oder fehlenden Quellverweise.

## Modellartikel je Vorbild

| Vorbild | Artikel |
| --- | --- |
| ch-at-rail:ae-3-5 | 1 |
| ch-at-rail:ae-3-6-i | 11 |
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
| ch-at-rail:kkstb-310 | 11 |
| ch-at-rail:kkstb-629 | 10 |
| ch-at-rail:kkstb-85 | 2 |
| ch-at-rail:noelb-mh | 4 |
| ch-at-rail:rabde-500 | 3 |
| ch-at-rail:rabe-501 | 3 |
| ch-at-rail:rabe-502 | 6 |
| ch-at-rail:rabe-526-gtw3 | 4 |
| ch-at-rail:rae-4-8 | 1 |
| ch-at-rail:rbe-4-4 | 8 |
| ch-at-rail:rbe-4-4-prototyp | 2 |
| ch-at-rail:rce-2-4 | 1 |
| ch-at-rail:re-4-4-i | 1 |
| ch-at-rail:re-4-4-ii | 33 |
| ch-at-rail:re-4-4-ii-1 | 13 |
| ch-at-rail:re-4-4-ii-swiss-express | 8 |
| ch-at-rail:re-4-4-iii | 12 |
| ch-at-rail:re-420-5 | 7 |
| ch-at-rail:re-421 | 9 |
| ch-at-rail:re-450 | 1 |
| ch-at-rail:re-460 | 33 |
| ch-at-rail:re-484 | 14 |
| ch-at-rail:re-494 | 3 |
| ch-at-rail:re-6-6 | 32 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1020-hg | 17 |
| ch-at-rail:rh-1041 | 3 |
| ch-at-rail:rh-1042 | 6 |
| ch-at-rail:rh-1042-5 | 15 |
| ch-at-rail:rh-1043 | 4 |
| ch-at-rail:rh-1044 | 28 |
| ch-at-rail:rh-1046 | 6 |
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
| ch-at-rail:rh-2095 | 10 |
| ch-at-rail:rh-2143 | 18 |
| ch-at-rail:rh-44-ohne-bleche | 2 |
| ch-at-rail:rh-4705 | 3 |
| ch-at-rail:rh-4706 | 3 |
| ch-at-rail:rh-5042 | 3 |
| ch-at-rail:rh-5081 | 2 |
| ch-at-rail:rh-52-kabinentender | 7 |
| ch-at-rail:rh-86 | 4 |
| ch-at-rail:sb-109 | 5 |
| de-rail:bb-ii | 1 |
| de-rail:br-01 | 8 |
| de-rail:br-01-10-altbau | 2 |
| de-rail:br-01-10-neubau | 6 |
| de-rail:br-01-10-oel | 4 |
| de-rail:br-01-10-stromlinie | 2 |
| de-rail:br-01-5-boxpok | 5 |
| de-rail:br-01-5-oel | 4 |
| de-rail:br-01-frueh | 2 |
| de-rail:br-01-kurztender | 1 |
| de-rail:br-01-witte | 12 |
| de-rail:br-03 | 4 |
| de-rail:br-03-10-db | 4 |
| de-rail:br-03-10-dr | 4 |
| de-rail:br-03-10-stromlinie | 1 |
| de-rail:br-06 | 1 |
| de-rail:br-06-stromlinie | 1 |
| de-rail:br-10 | 3 |
| de-rail:br-101 | 48 |
| de-rail:br-101-met | 2 |
| de-rail:br-103 | 13 |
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
| de-rail:br-112-dr | 9 |
| de-rail:br-114-db | 5 |
| de-rail:br-120 | 14 |
| de-rail:br-120-0 | 2 |
| de-rail:br-120-2 | 1 |
| de-rail:br-120-dr | 22 |
| de-rail:br-132 | 22 |
| de-rail:br-140 | 12 |
| de-rail:br-141 | 16 |
| de-rail:br-143 | 24 |
| de-rail:br-1440-1-breisgau | 1 |
| de-rail:br-145 | 15 |
| de-rail:br-146-0 | 3 |
| de-rail:br-146-5 | 1 |
| de-rail:br-147 | 4 |
| de-rail:br-150 | 8 |
| de-rail:br-151 | 23 |
| de-rail:br-152 | 4 |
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
| de-rail:br-185-1 | 39 |
| de-rail:br-185-2 | 30 |
| de-rail:br-189 | 35 |
| de-rail:br-19-0 | 1 |
| de-rail:br-193 | 191 |
| de-rail:br-193-ac | 25 |
| de-rail:br-193-xload | 25 |
| de-rail:br-203-1 | 2 |
| de-rail:br-203-sri | 10 |
| de-rail:br-212 | 19 |
| de-rail:br-213 | 1 |
| de-rail:br-215 | 2 |
| de-rail:br-217 | 1 |
| de-rail:br-217-hutzen | 4 |
| de-rail:br-217-prototyp | 5 |
| de-rail:br-218 | 15 |
| de-rail:br-218-1-ohne-hutzen | 1 |
| de-rail:br-218-2 | 15 |
| de-rail:br-218-2-frueh | 6 |
| de-rail:br-218-3 | 10 |
| de-rail:br-218-4 | 29 |
| de-rail:br-218-4-frueh | 1 |
| de-rail:br-218-4-mtu4000 | 2 |
| de-rail:br-22 | 2 |
| de-rail:br-221 | 25 |
| de-rail:br-225 | 1 |
| de-rail:br-23 | 12 |
| de-rail:br-234 | 6 |
| de-rail:br-24 | 15 |
| de-rail:br-245 | 2 |
| de-rail:br-246 | 2 |
| de-rail:br-250-dr | 20 |
| de-rail:br-35-1 | 3 |
| de-rail:br-38 | 45 |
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
| de-rail:br-440-0 | 1 |
| de-rail:br-440-1 | 1 |
| de-rail:br-440-2 | 1 |
| de-rail:br-440-3-lang | 1 |
| de-rail:br-45 | 1 |
| de-rail:br-462 | 2 |
| de-rail:br-50 | 23 |
| de-rail:br-50-kabinentender | 6 |
| de-rail:br-50-neubautender | 5 |
| de-rail:br-515 | 13 |
| de-rail:br-52 | 24 |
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
| de-rail:br-602 | 7 |
| de-rail:br-605 | 3 |
| de-rail:br-628-4 | 6 |
| de-rail:br-64 | 25 |
| de-rail:br-646 | 3 |
| de-rail:br-65 | 7 |
| de-rail:br-701 | 2 |
| de-rail:br-716 | 1 |
| de-rail:br-724 | 1 |
| de-rail:br-724-003 | 2 |
| de-rail:br-75-4 | 1 |
| de-rail:br-78 | 8 |
| de-rail:br-78-10 | 2 |
| de-rail:br-80 | 1 |
| de-rail:br-82 | 6 |
| de-rail:br-85 | 6 |
| de-rail:br-86 | 12 |
| de-rail:br-86-bissel-gebremst | 5 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 1 |
| de-rail:br-86-scheibe-vorn | 1 |
| de-rail:br-86-uek | 3 |
| de-rail:br-86-windleitbleche | 3 |
| de-rail:br-89 | 11 |
| de-rail:br-92 | 6 |
| de-rail:br-94-5 | 3 |
| de-rail:br-95 | 3 |
| de-rail:br-95-0 | 3 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:d-311 | 22 |
| de-rail:d-ii | 2 |
| de-rail:dhg-500-c | 1 |
| de-rail:e-10-12 | 8 |
| de-rail:e-10-rheingold-1962 | 1 |
| de-rail:e-16 | 18 |
| de-rail:e-18 | 9 |
| de-rail:e-19-0 | 2 |
| de-rail:e-32 | 4 |
| de-rail:e-36 | 1 |
| de-rail:e-44 | 16 |
| de-rail:e-44-5 | 7 |
| de-rail:e-52 | 5 |
| de-rail:e-60 | 3 |
| de-rail:e-69-05 | 5 |
| de-rail:e-70-0 | 2 |
| de-rail:e-70-2 | 1 |
| de-rail:e-71-1 | 1 |
| de-rail:e-91-9 | 6 |
| de-rail:e-93 | 4 |
| de-rail:e-94 | 19 |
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
| de-rail:talent-2-2 | 1 |
| de-rail:talent-2-3 | 6 |
| de-rail:talent-2-4 | 2 |
| de-rail:talent-2-5 | 1 |
| de-rail:v-100 | 20 |
| de-rail:v-160 | 18 |
| de-rail:v-160-lollo | 3 |
| de-rail:v-180 | 15 |
| de-rail:v-180-6a | 16 |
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
| de-rail:vt-24 | 3 |
| de-rail:vt-75-9 | 2 |
| de-rail:vt-88-9 | 2 |
| de-rail:vt-92-5 | 1 |
| de-rail:vt-95 | 6 |
| de-rail:vt-98 | 10 |
| de-rail:wr-360-c14 | 8 |
| freight-cars:ddm-9880 | 2 |
| freight-cars:ealos-t-058 | 2 |
| freight-cars:eanos-052 | 9 |
| freight-cars:eaos-106 | 9 |
| freight-cars:eas-066 | 6 |
| freight-cars:eas-069 | 1 |
| freight-cars:es-025 | 11 |
| freight-cars:f-z-120 | 4 |
| freight-cars:faals-150 | 2 |
| freight-cars:faals-151 | 2 |
| freight-cars:falns-183 | 19 |
| freight-cars:falrrs-152 | 2 |
| freight-cars:fals-wap | 8 |
| freight-cars:fammoorr-050 | 2 |
| freight-cars:fans-128 | 1 |
| freight-cars:fccpps-085 | 2 |
| freight-cars:fcs-092 | 1 |
| freight-cars:g-kassel | 5 |
| freight-cars:gabs-uic | 9 |
| freight-cars:gbs-252 | 5 |
| freight-cars:ghs-oppeln | 2 |
| freight-cars:gkks-1k | 3 |
| freight-cars:glrhs-dresden | 4 |
| freight-cars:gos-245 | 6 |
| freight-cars:gs-210 | 8 |
| freight-cars:habbiins-2739 | 4 |
| freight-cars:habbillns-351 | 5 |
| freight-cars:habbins-350 | 2 |
| freight-cars:habins-347 | 1 |
| freight-cars:hbbillns-305 | 8 |
| freight-cars:hbbins-306 | 2 |
| freight-cars:hbis-299 | 1 |
| freight-cars:hccrrs-332 | 2 |
| freight-cars:hes-358 | 1 |
| freight-cars:himrrs-h27 | 2 |
| freight-cars:k-wuppertal | 3 |
| freight-cars:kbs-442 | 3 |
| freight-cars:ks-446 | 6 |
| freight-cars:laabkkmms-588 | 2 |
| freight-cars:laaekms-541 | 1 |
| freight-cars:laaers-560 | 2 |
| freight-cars:laaprs-4395 | 2 |
| freight-cars:laekks-543 | 1 |
| freight-cars:o-halle | 3 |
| freight-cars:om-breslau | 7 |
| freight-cars:omm-linz | 3 |
| freight-cars:ommu-klagenfurt | 3 |
| freight-cars:ommu-villach | 11 |
| freight-cars:omu-reko | 1 |
| freight-cars:res-687 | 13 |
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
| freight-cars:sdggmrs-738 | 26 |
| freight-cars:sdggmrs-t2000 | 9 |
| freight-cars:sdgmns-743 | 5 |
| freight-cars:sdgnss-t5 | 12 |
| freight-cars:sggmrs-715 | 1 |
| freight-cars:sgns-691 | 22 |
| freight-cars:shimmns-708 | 13 |
| freight-cars:shimmns-718 | 5 |
| freight-cars:shmmns-s12 | 4 |
| freight-cars:slmmps | 9 |
| freight-cars:ss-koeln | 1 |
| freight-cars:ssy-koeln | 2 |
| freight-cars:tadgs-959 | 2 |
| freight-cars:tads-958 | 1 |
| freight-cars:taems-889 | 1 |
| freight-cars:tbis-869 | 1 |
| freight-cars:tcs-850 | 2 |
| freight-cars:tdgs-930 | 3 |
| freight-cars:tdns-0130 | 2 |
| freight-cars:tdrrs-0884 | 1 |
| freight-cars:tims-858 | 2 |
| freight-cars:tms-851 | 1 |
| freight-cars:uacns-70 | 4 |
| freight-cars:uacs-4511 | 7 |
| freight-cars:uacs-8090 | 2 |
| freight-cars:ud-mas | 2 |
| freight-cars:uh-1r | 2 |
| freight-cars:v-altona | 1 |
| freight-cars:wtm-matisa | 1 |
| freight-cars:z-5 | 6 |
| freight-cars:zacens-75 | 5 |
| freight-cars:zags-110 | 3 |
| freight-cars:zans-95 | 15 |
| rail-plus:150-x | 4 |
| rail-plus:a1aa1a-68000 | 3 |
| rail-plus:a1aa1a-68500 | 3 |
| rail-plus:bb-15000 | 8 |
| rail-plus:bb-22200 | 18 |
| rail-plus:bb-25150 | 2 |
| rail-plus:bb-25500-lang | 1 |
| rail-plus:bb-26000 | 27 |
| rail-plus:bb-66000 | 2 |
| rail-plus:bb-67000 | 1 |
| rail-plus:bb-67400 | 4 |
| rail-plus:bb-7200 | 9 |
| rail-plus:bb-9200 | 5 |
| rail-plus:bb-9300 | 2 |
| rail-plus:bm-t-1 | 1 |
| rail-plus:br-103-0 | 5 |
| rail-plus:br-103-0-misch | 1 |
| rail-plus:br-139 | 8 |
| rail-plus:br-146-2 | 8 |
| rail-plus:br-186 | 47 |
| rail-plus:br-187 | 5 |
| rail-plus:br-210 | 5 |
| rail-plus:br-248 | 6 |
| rail-plus:br-249 | 6 |
| rail-plus:br-285 | 3 |
| rail-plus:br-56-20 | 6 |
| rail-plus:br-62 | 6 |
| rail-plus:br-642 | 12 |
| rail-plus:br-650 | 24 |
| rail-plus:cc-6500 | 8 |
| rail-plus:cc-72000 | 4 |
| rail-plus:cc-72100 | 3 |
| rail-plus:cd-371 | 4 |
| rail-plus:cd-742-modernisiert | 2 |
| rail-plus:cd-749 | 6 |
| rail-plus:cd-750 | 10 |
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
| rail-plus:csd-m152-0 | 18 |
| rail-plus:csd-s499-2 | 2 |
| rail-plus:csd-t466-2 | 18 |
| rail-plus:csd-t478-1 | 10 |
| rail-plus:csd-t478-3 | 10 |
| rail-plus:csd-t669-0 | 6 |
| rail-plus:csd-t679-1 | 7 |
| rail-plus:d-753-it | 2 |
| rail-plus:dr-106 | 7 |
| rail-plus:dsb-eb | 2 |
| rail-plus:dsb-my | 2 |
| rail-plus:dsb-mz-iii | 1 |
| rail-plus:e-483 | 1 |
| rail-plus:edk-750 | 10 |
| rail-plus:emd-f7 | 1 |
| rail-plus:es44ac | 10 |
| rail-plus:es64u2 | 64 |
| rail-plus:es64u2-3p | 12 |
| rail-plus:es64u4 | 22 |
| rail-plus:est-241-a | 1 |
| rail-plus:euro9000 | 2 |
| rail-plus:eurodual | 3 |
| rail-plus:flirt-3-4 | 3 |
| rail-plus:flirt-3-5 | 3 |
| rail-plus:flirt-3-6 | 3 |
| rail-plus:flirt-evo-4 | 5 |
| rail-plus:fs-225-6000 | 1 |
| rail-plus:fs-aln-448-460 | 3 |
| rail-plus:fs-d343 | 2 |
| rail-plus:fs-e412 | 3 |
| rail-plus:fs-e424 | 1 |
| rail-plus:fs-e432 | 6 |
| rail-plus:fs-e444r | 2 |
| rail-plus:fs-e656 | 2 |
| rail-plus:g-12 | 3 |
| rail-plus:g-2000 | 6 |
| rail-plus:gtl-4-4 | 5 |
| rail-plus:gtw4-2-6-diesel | 2 |
| rail-plus:gtw4-2-6-elektro | 1 |
| rail-plus:gtw4-2-8-diesel | 3 |
| rail-plus:gtw4-2-8-elektro | 3 |
| rail-plus:icm | 3 |
| rail-plus:iore | 3 |
| rail-plus:lner-a3 | 2 |
| rail-plus:mak-de-6400 | 2 |
| rail-plus:mak-g-1206 | 16 |
| rail-plus:mav-302 | 2 |
| rail-plus:mav-m28 | 1 |
| rail-plus:mav-m62 | 16 |
| rail-plus:nmbs-201 | 1 |
| rail-plus:nmbs-205 | 1 |
| rail-plus:nohab-nmbs-202 | 2 |
| rail-plus:ns-1100 | 6 |
| rail-plus:ns-1100-ursprung | 10 |
| rail-plus:ns-1200 | 17 |
| rail-plus:ns-1600 | 42 |
| rail-plus:ns-1700 | 19 |
| rail-plus:ns-200 | 8 |
| rail-plus:ns-2200 | 9 |
| rail-plus:ns-2400 | 22 |
| rail-plus:ns-mat54-2 | 6 |
| rail-plus:ns-mat57 | 1 |
| rail-plus:ns-plan-v | 9 |
| rail-plus:nsb-di-3a | 1 |
| rail-plus:nsb-di-7 | 1 |
| rail-plus:nsb-el-18 | 1 |
| rail-plus:pkp-ep05 | 4 |
| rail-plus:pkp-eu05 | 2 |
| rail-plus:pt-2-3 | 11 |
| rail-plus:ram-tee | 2 |
| rail-plus:re-465 | 22 |
| rail-plus:renfe-252 | 1 |
| rail-plus:renfe-340 | 4 |
| rail-plus:rh-1189 | 4 |
| rail-plus:rh-2016 | 39 |
| rail-plus:robel-54-22 | 2 |
| rail-plus:shay-d | 1 |
| rail-plus:sj-da | 3 |
| rail-plus:sj-dm3 | 3 |
| rail-plus:sj-f | 2 |
| rail-plus:sj-rc4 | 18 |
| rail-plus:sj-rc5 | 1 |
| rail-plus:sj-rc6 | 2 |
| rail-plus:sj-rm | 3 |
| rail-plus:skoda-80e | 16 |
| rail-plus:smartron | 3 |
| rail-plus:sncb-1 | 1 |
| rail-plus:sncb-20 | 3 |
| rail-plus:sncf-141-r | 1 |
| rail-plus:sncf-231-e | 3 |
| rail-plus:sncf-cc-65000 | 1 |
| rail-plus:sncf-y-8000 | 4 |
| rail-plus:tgv-duplex | 2 |
| rail-plus:traxx-ms3 | 9 |
| rail-plus:up-big-boy | 2 |
| rail-plus:up-challenger | 1 |
| rail-plus:up-challenger-oel | 1 |
| rail-plus:usatc-s160 | 3 |
| rail-plus:vectron-dc | 2 |
| rail-plus:whitcomb-65-de-19a | 12 |
