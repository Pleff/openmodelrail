# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 6732 | 9557 | 1392 | 168 | 488 | 4178 | 2554 | 0 | 0 |
| h0-maerklin | 723 | 1146 | 172 | 0 | 0 | 280 | 443 | 0 | 0 |
| h0-roco-ac | 477 | 630 | 57 | 0 | 47 | 436 | 41 | 0 | 0 |
| h0-roco | 1911 | 2870 | 510 | 3 | 214 | 1440 | 471 | 0 | 0 |
| h0-trix | 881 | 1395 | 181 | 0 | 155 | 668 | 213 | 0 | 0 |
| n-fleischmann | 1561 | 2141 | 319 | 0 | 16 | 749 | 812 | 0 | 0 |
| n-minitrix | 807 | 868 | 63 | 165 | 17 | 341 | 466 | 0 | 0 |
| n-piko | 372 | 507 | 90 | 0 | 39 | 264 | 108 | 0 | 0 |
| Lokomotiven | 3298 | 3324 | 26 | 0 | 17 | 3282 | 16 | 0 | 0 |
| Triebwagen | 149 | 170 | 21 | 0 | 21 | 147 | 2 | 0 | 0 |
| Triebzüge | 185 | 591 | 149 | 0 | 104 | 176 | 9 | 0 | 0 |
| Personenwagen | 1314 | 2158 | 450 | 99 | 184 | 6 | 1308 | 0 | 0 |
| Güterwagen | 1510 | 2615 | 577 | 68 | 88 | 471 | 1039 | 0 | 0 |
| Sonderfahrzeuge | 35 | 47 | 8 | 1 | 2 | 16 | 19 | 0 | 0 |
| Unbestimmt | 150 | 289 | 70 | 0 | 1 | 2 | 148 | 0 | 0 |
| Gemischt | 91 | 363 | 91 | 0 | 71 | 78 | 13 | 0 | 0 |

Gültige Verweise: 4659. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 9557 | 7883 | 1674 |
| runningNumber | 9557 | 2877 | 6680 |
| minRadiusMm | 9557 | 3257 | 6300 |
| eras | 9725 | 9681 | 44 |
| railways | 9725 | 9556 | 169 |
| traction | 4160 | 4145 | 15 |
| powered | 4114 | 2206 | 1908 |
| decoder | 3921 | 3875 | 46 |
| functions | 2606 | 758 | 1848 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 34/3324 | 42/170 | 387/591 | 622/2158 | 278/2615 | 5/47 | 2/289 | 304/363 |
| runningNumber | 620/3324 | 90/170 | 530/591 | 2153/2158 | 2614/2615 | 45/47 | 289/289 | 339/363 |
| minRadiusMm | 928/3324 | 74/170 | 451/591 | 1679/2158 | 2582/2615 | 26/47 | 267/289 | 293/363 |
| eras | 14/3324 | 0/170 | 0/591 | 4/2257 | 10/2683 | 0/48 | 16/289 | 0/363 |
| railways | 50/3324 | 3/170 | 1/591 | 30/2257 | 69/2683 | 2/48 | 14/289 | 0/363 |
| traction | 0/3324 | 0/170 | 15/591 | – | – | 0/6 | – | 0/69 |
| powered | 1283/3324 | 102/149 | 494/555 | – | – | 1/17 | – | 28/69 |
| decoder | 9/3324 | 2/154 | 31/212 | 1/127 | 0/4 | 0/19 | 0/4 | 3/77 |
| functions | 1566/2212 | 66/102 | 70/105 | 101/115 | 4/4 | 17/18 | 1/4 | 23/46 |
| setLengthMm | – | – | – | 0/99 | 0/68 | 0/1 | – | – |

## Digitalfunktionen

14491 Funktionsbelegungen, davon 882 mit OTHER und 0 ohne Rolle. Die [Prüfliste](report.json) unter `functions.review` enthält Artikel, Einheitenindex (ab 0), Taste und Originaltext.

| Offene Beschriftung | Anzahl |
| --- | --- |
| Lichtfunktion | 191 |
| Wasserpumpe | 102 |
| Geräuschfunktion | 79 |
| Kipprost | 62 |
| Umgebungsgeräusch | 53 |
| Ablauffunktion | 36 |
| Lichtfunktion 1 | 32 |
| Bahnübergang | 25 |
| Lichtfunktion 2 | 25 |
| Führerstandsseitenfenster öffnen | 21 |
| Nummerntafelbeleuchtung | 18 |
| Fahrpultbeleuchtung | 14 |
| Lichtfunktion 3 | 12 |
| Lüfterantrieb | 12 |
| Schaltfunktion | 12 |
| Sonderfunktion | 12 |
| Hilfsbläser | 11 |
| Kupplungswalzer | 11 |
| Strom führende Kupplung | 10 |
| Schaffner | 8 |
| Geräusch Bahnschranke öffnet | 7 |
| Geräusch Bahnschranke schließt | 7 |
| Tischlampen | 7 |
| Zugzielanzeige | 7 |
| Anfahrlampe | 5 |
| Fenster | 5 |
| Arbeitsbühne drehen | 4 |
| Arbeitsbühne heben/senken | 4 |
| Bestellung | 4 |
| Umgebungsgeräusch 1 | 4 |
| Umgebungsgeräusch 2 | 4 |
| Beladen | 3 |
| Betriebsgeräusch Kran | 3 |
| Fahrkarte bitte | 3 |
| Jubel | 3 |
| Kranausleger drehen | 3 |
| Kranausleger heben/senken | 3 |
| Kranhaken auf/ab | 3 |
| Laderaumtür | 3 |
| Licht Kabine | 3 |
| Pantograph 1 | 3 |
| Schaffner (Ton) | 3 |
| Schaltwerk-Klacken | 3 |
| Toilettenspülung | 3 |
| Umgebungsgeräusch 3 | 3 |
| Bierflasche | 2 |
| Fangesang | 2 |
| Gong | 2 |
| Hilfsdiesel | 2 |
| Hilfsdiesel (Ton) | 2 |
| Lokführer | 2 |
| Motorwagen: Innenlicht mit WC-Geräusch | 2 |
| Pantograph 2 | 2 |
| Steuerwagen: Innenlicht mit WC-Geräusch | 2 |
| Türbetätigung (Ton) | 2 |
| Abfahrtsequenz | 1 |
| Aufladen – Panne | 1 |
| Bezahlen | 1 |
| Elektrokarre | 1 |
| Fenster auf/zu (Ton) | 1 |
| Feststellbremse | 1 |
| Frachtpapiere | 1 |
| Gasturbine (Ton) | 1 |
| Guten Appetit | 1 |
| Lichtfunktion Halt CZ, SK | 1 |
| Musik | 1 |
| Musik (Walkürenritt) | 1 |
| Schnarchen | 1 |
| Tacho (Ton) | 1 |
| Zugführer – Toilette | 1 |
| Zugführer – Verspätung | 1 |

## Vorbilder

619 Baureihen, davon 1 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 619 | 534 | 85 |
| axleFormula | 619 | 619 | 0 |
| lengthMm | 619 | 548 | 71 |
| weightTonnes | 619 | 421 | 198 |
| vmaxKmh | 619 | 501 | 118 |
| builtFrom | 619 | 461 | 158 |
| builtTo | 619 | 379 | 240 |
| eras | 619 | 592 | 27 |
| railways | 619 | 594 | 25 |
| silhouette | 619 | 619 | 0 |
| widthMm | 619 | 383 | 236 |
| heightMm | 619 | 435 | 184 |
| powerKw | 488 | 323 | 165 |
| traction | 488 | 488 | 0 |
| src | 619 | 619 | 0 |

## Prüfhinweise

Keine Schlüsselkonflikte oder fehlenden Quellverweise.

## Modellartikel je Vorbild

| Vorbild | Artikel |
| --- | --- |
| ch-at-rail:ae-3-5 | 2 |
| ch-at-rail:ae-3-6-i | 12 |
| ch-at-rail:ae-3-6-ii | 1 |
| ch-at-rail:ae-6-6 | 16 |
| ch-at-rail:ae-6-8 | 2 |
| ch-at-rail:ae-8-14-11801 | 1 |
| ch-at-rail:ae-8-14-11852 | 2 |
| ch-at-rail:am-842 | 1 |
| ch-at-rail:bbo-214 | 1 |
| ch-at-rail:be-4-6 | 5 |
| ch-at-rail:bls-ae-4-4 | 1 |
| ch-at-rail:bls-re-4-4 | 3 |
| ch-at-rail:c-5-6 | 3 |
| ch-at-rail:c-5-6-oel | 1 |
| ch-at-rail:ce-6-8-i | 4 |
| ch-at-rail:ce-6-8-ii | 8 |
| ch-at-rail:ce-6-8-iii | 3 |
| ch-at-rail:de-4-4-stahlkasten | 3 |
| ch-at-rail:de-6-6 | 2 |
| ch-at-rail:eb-3-5 | 1 |
| ch-at-rail:ee-3-3 | 4 |
| ch-at-rail:kkstb-310 | 11 |
| ch-at-rail:kkstb-629 | 10 |
| ch-at-rail:kkstb-85 | 2 |
| ch-at-rail:noelb-mh | 4 |
| ch-at-rail:rabde-500 | 3 |
| ch-at-rail:rabe-501 | 5 |
| ch-at-rail:rabe-502 | 6 |
| ch-at-rail:rabe-526-gtw3 | 4 |
| ch-at-rail:rae-4-8 | 2 |
| ch-at-rail:rbe-4-4 | 8 |
| ch-at-rail:rbe-4-4-prototyp | 2 |
| ch-at-rail:rce-2-4 | 5 |
| ch-at-rail:re-4-4-i | 3 |
| ch-at-rail:re-4-4-i-2 | 3 |
| ch-at-rail:re-4-4-ii | 38 |
| ch-at-rail:re-4-4-ii-1 | 13 |
| ch-at-rail:re-4-4-ii-swiss-express | 9 |
| ch-at-rail:re-4-4-iii | 12 |
| ch-at-rail:re-420-5 | 7 |
| ch-at-rail:re-421 | 11 |
| ch-at-rail:re-450 | 1 |
| ch-at-rail:re-460 | 39 |
| ch-at-rail:re-484 | 14 |
| ch-at-rail:re-494 | 3 |
| ch-at-rail:re-6-6 | 35 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1018 | 1 |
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
| ch-at-rail:rh-2070 | 1 |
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
| de-rail:adler | 1 |
| de-rail:b-vi | 4 |
| de-rail:badischer-121a | 1 |
| de-rail:bb-ii | 1 |
| de-rail:br-01 | 11 |
| de-rail:br-01-10-altbau | 3 |
| de-rail:br-01-10-neubau | 7 |
| de-rail:br-01-10-oel | 4 |
| de-rail:br-01-10-stromlinie | 2 |
| de-rail:br-01-5-boxpok | 8 |
| de-rail:br-01-5-oel | 5 |
| de-rail:br-01-5-oel-boxpok | 1 |
| de-rail:br-01-5-speichen | 1 |
| de-rail:br-01-frueh | 2 |
| de-rail:br-01-kurztender | 1 |
| de-rail:br-01-witte | 13 |
| de-rail:br-03 | 7 |
| de-rail:br-03-10-db | 5 |
| de-rail:br-03-10-dr | 4 |
| de-rail:br-03-10-stromlinie | 1 |
| de-rail:br-05-003 | 1 |
| de-rail:br-05-stromlinie | 1 |
| de-rail:br-06 | 2 |
| de-rail:br-06-stromlinie | 2 |
| de-rail:br-10 | 4 |
| de-rail:br-101 | 54 |
| de-rail:br-101-met | 2 |
| de-rail:br-103 | 19 |
| de-rail:br-103-222 | 1 |
| de-rail:br-103-lang | 19 |
| de-rail:br-108-dr | 3 |
| de-rail:br-110 | 11 |
| de-rail:br-110-3 | 24 |
| de-rail:br-110-dr | 11 |
| de-rail:br-111 | 8 |
| de-rail:br-111-dr | 4 |
| de-rail:br-112-0 | 3 |
| de-rail:br-112-1 | 7 |
| de-rail:br-112-dr | 9 |
| de-rail:br-114-db | 6 |
| de-rail:br-120 | 17 |
| de-rail:br-120-0 | 3 |
| de-rail:br-120-2 | 1 |
| de-rail:br-120-dr | 25 |
| de-rail:br-132 | 27 |
| de-rail:br-140 | 13 |
| de-rail:br-141 | 19 |
| de-rail:br-143 | 24 |
| de-rail:br-1440-1-breisgau | 1 |
| de-rail:br-145 | 15 |
| de-rail:br-146-0 | 3 |
| de-rail:br-146-5 | 3 |
| de-rail:br-147 | 6 |
| de-rail:br-150 | 11 |
| de-rail:br-151 | 27 |
| de-rail:br-152 | 5 |
| de-rail:br-17-0 | 2 |
| de-rail:br-17-10 | 3 |
| de-rail:br-18 | 10 |
| de-rail:br-18-1 | 2 |
| de-rail:br-18-201 | 3 |
| de-rail:br-18-3 | 5 |
| de-rail:br-18-314 | 2 |
| de-rail:br-18-4-hochhaxige | 5 |
| de-rail:br-18-6 | 2 |
| de-rail:br-181-2 | 2 |
| de-rail:br-183 | 1 |
| de-rail:br-185-1 | 40 |
| de-rail:br-185-2 | 38 |
| de-rail:br-189 | 39 |
| de-rail:br-19-0 | 2 |
| de-rail:br-193 | 201 |
| de-rail:br-193-ac | 30 |
| de-rail:br-193-xload | 25 |
| de-rail:br-203-1 | 2 |
| de-rail:br-203-sri | 10 |
| de-rail:br-212 | 25 |
| de-rail:br-213 | 1 |
| de-rail:br-215 | 2 |
| de-rail:br-217 | 2 |
| de-rail:br-217-hutzen | 5 |
| de-rail:br-217-prototyp | 5 |
| de-rail:br-218 | 17 |
| de-rail:br-218-1-ohne-hutzen | 1 |
| de-rail:br-218-2 | 17 |
| de-rail:br-218-2-frueh | 6 |
| de-rail:br-218-3 | 11 |
| de-rail:br-218-4 | 31 |
| de-rail:br-218-4-frueh | 2 |
| de-rail:br-218-4-mtu4000 | 2 |
| de-rail:br-22 | 2 |
| de-rail:br-221 | 26 |
| de-rail:br-225 | 1 |
| de-rail:br-23 | 15 |
| de-rail:br-233 | 1 |
| de-rail:br-234 | 6 |
| de-rail:br-24 | 19 |
| de-rail:br-245 | 3 |
| de-rail:br-246 | 2 |
| de-rail:br-250-dr | 20 |
| de-rail:br-35-1 | 3 |
| de-rail:br-38 | 47 |
| de-rail:br-39 | 6 |
| de-rail:br-403-1973 | 1 |
| de-rail:br-408 | 12 |
| de-rail:br-41 | 6 |
| de-rail:br-41-db-neubaukessel | 8 |
| de-rail:br-411 | 8 |
| de-rail:br-42 | 8 |
| de-rail:br-42-90 | 2 |
| de-rail:br-420 | 3 |
| de-rail:br-44 | 6 |
| de-rail:br-44-db | 11 |
| de-rail:br-44-db-oel | 12 |
| de-rail:br-44-dr | 2 |
| de-rail:br-44-dr-oel | 4 |
| de-rail:br-44-wanne | 3 |
| de-rail:br-440-0 | 1 |
| de-rail:br-440-1 | 1 |
| de-rail:br-440-2 | 1 |
| de-rail:br-440-3-lang | 1 |
| de-rail:br-45 | 2 |
| de-rail:br-462 | 4 |
| de-rail:br-50 | 26 |
| de-rail:br-50-40 | 1 |
| de-rail:br-50-kabinentender | 9 |
| de-rail:br-50-neubautender | 5 |
| de-rail:br-515 | 13 |
| de-rail:br-52 | 27 |
| de-rail:br-52-80 | 4 |
| de-rail:br-52-frostschutz | 2 |
| de-rail:br-52-gr | 4 |
| de-rail:br-52-speichen | 3 |
| de-rail:br-52-steifrahmentender | 3 |
| de-rail:br-54-15 | 2 |
| de-rail:br-56-2-8 | 5 |
| de-rail:br-58-30 | 4 |
| de-rail:br-59 | 2 |
| de-rail:br-601 | 14 |
| de-rail:br-602 | 7 |
| de-rail:br-605 | 3 |
| de-rail:br-628-4 | 6 |
| de-rail:br-64 | 29 |
| de-rail:br-646 | 3 |
| de-rail:br-65 | 8 |
| de-rail:br-701 | 5 |
| de-rail:br-716 | 1 |
| de-rail:br-724 | 0 |
| de-rail:br-724-003 | 5 |
| de-rail:br-75-4 | 3 |
| de-rail:br-78 | 12 |
| de-rail:br-78-10 | 3 |
| de-rail:br-80 | 4 |
| de-rail:br-82 | 6 |
| de-rail:br-85 | 7 |
| de-rail:br-86 | 12 |
| de-rail:br-86-bissel-gebremst | 5 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 2 |
| de-rail:br-86-scheibe-vorn | 2 |
| de-rail:br-86-uek | 3 |
| de-rail:br-86-windleitbleche | 3 |
| de-rail:br-89 | 14 |
| de-rail:br-89-80 | 1 |
| de-rail:br-92 | 8 |
| de-rail:br-94-5 | 12 |
| de-rail:br-95 | 5 |
| de-rail:br-95-0 | 4 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:d-311 | 22 |
| de-rail:d-ii | 2 |
| de-rail:d-xii | 2 |
| de-rail:dhg-500-c | 1 |
| de-rail:e-10-12 | 9 |
| de-rail:e-10-rheingold-1962 | 2 |
| de-rail:e-16 | 18 |
| de-rail:e-17 | 1 |
| de-rail:e-18 | 10 |
| de-rail:e-19-0 | 3 |
| de-rail:e-19-1 | 1 |
| de-rail:e-32 | 4 |
| de-rail:e-36 | 2 |
| de-rail:e-44 | 18 |
| de-rail:e-44-5 | 8 |
| de-rail:e-52 | 6 |
| de-rail:e-60 | 3 |
| de-rail:e-69-05 | 5 |
| de-rail:e-70-0 | 3 |
| de-rail:e-70-2 | 4 |
| de-rail:e-71-1 | 2 |
| de-rail:e-91-9 | 6 |
| de-rail:e-93 | 7 |
| de-rail:e-94 | 23 |
| de-rail:e-94-aeg | 3 |
| de-rail:e-94-ssw | 2 |
| de-rail:e-95 | 2 |
| de-rail:es64p | 1 |
| de-rail:et-85 | 4 |
| de-rail:et-87 | 2 |
| de-rail:et-91 | 4 |
| de-rail:g-5-5 | 2 |
| de-rail:g-8-1 | 11 |
| de-rail:gt-2x4-4 | 3 |
| de-rail:ice-1 | 5 |
| de-rail:ice-2 | 3 |
| de-rail:ice-3 | 2 |
| de-rail:ice-4 | 3 |
| de-rail:ice-s | 2 |
| de-rail:koef-2 | 8 |
| de-rail:koef-3 | 9 |
| de-rail:lag-895 | 1 |
| de-rail:lint-27 | 1 |
| de-rail:lint-41 | 11 |
| de-rail:ptl-2-2 | 5 |
| de-rail:ptl-2-2-1911 | 1 |
| de-rail:r-3-3 | 2 |
| de-rail:r-4-4 | 5 |
| de-rail:s-2-6 | 5 |
| de-rail:svt-137-hamburg | 4 |
| de-rail:t-12 | 5 |
| de-rail:talent-2-2 | 1 |
| de-rail:talent-2-3 | 6 |
| de-rail:talent-2-4 | 2 |
| de-rail:talent-2-5 | 1 |
| de-rail:v-100 | 23 |
| de-rail:v-140-001 | 1 |
| de-rail:v-160 | 18 |
| de-rail:v-160-lollo | 6 |
| de-rail:v-180 | 15 |
| de-rail:v-180-6a | 16 |
| de-rail:v-200 | 6 |
| de-rail:v-200-vorserie | 2 |
| de-rail:v-240 | 3 |
| de-rail:v-300 | 2 |
| de-rail:v-300-starkenberger | 3 |
| de-rail:v-320 | 3 |
| de-rail:v-320-wiebe | 2 |
| de-rail:v-60 | 24 |
| de-rail:v-80 | 6 |
| de-rail:v-90 | 22 |
| de-rail:v-90-291 | 1 |
| de-rail:vt-08-5 | 1 |
| de-rail:vt-10-501 | 1 |
| de-rail:vt-18-16 | 2 |
| de-rail:vt-24 | 3 |
| de-rail:vt-75-9 | 4 |
| de-rail:vt-88-9 | 4 |
| de-rail:vt-92-5 | 1 |
| de-rail:vt-95 | 8 |
| de-rail:vt-98 | 12 |
| de-rail:wr-360-c14 | 8 |
| freight-cars:ddm-9880 | 2 |
| freight-cars:ealos-t-058 | 2 |
| freight-cars:eanos-052 | 10 |
| freight-cars:eaos-106 | 13 |
| freight-cars:eas-066 | 6 |
| freight-cars:eas-069 | 1 |
| freight-cars:es-025 | 13 |
| freight-cars:f-z-120 | 7 |
| freight-cars:faals-150 | 2 |
| freight-cars:faals-151 | 2 |
| freight-cars:falns-182 | 1 |
| freight-cars:falns-183 | 19 |
| freight-cars:falrrs-152 | 2 |
| freight-cars:fals-wap | 8 |
| freight-cars:fammoorr-050 | 2 |
| freight-cars:fans-128 | 1 |
| freight-cars:fccpps-085 | 2 |
| freight-cars:fcs-092 | 5 |
| freight-cars:g-kassel | 9 |
| freight-cars:gabs-uic | 9 |
| freight-cars:gbs-252 | 7 |
| freight-cars:ghs-oppeln | 2 |
| freight-cars:gkks-1k | 3 |
| freight-cars:gl-dresden | 4 |
| freight-cars:glrhs-dresden | 4 |
| freight-cars:gmhs-53 | 1 |
| freight-cars:gmhs-55 | 1 |
| freight-cars:gos-245 | 6 |
| freight-cars:gr-kassel | 1 |
| freight-cars:gs-210 | 9 |
| freight-cars:gs-oppeln | 3 |
| freight-cars:habbiins-2739 | 4 |
| freight-cars:habbillns-351 | 5 |
| freight-cars:habbins-350 | 2 |
| freight-cars:habins-347 | 1 |
| freight-cars:hbbillns-305 | 9 |
| freight-cars:hbbins-306 | 2 |
| freight-cars:hbis-299 | 1 |
| freight-cars:hccrrs-332 | 2 |
| freight-cars:hes-358 | 1 |
| freight-cars:himrrs-h27 | 2 |
| freight-cars:ibdlps-383 | 2 |
| freight-cars:k-verbandsbauart | 3 |
| freight-cars:k-wuppertal | 3 |
| freight-cars:kbs-442 | 7 |
| freight-cars:kds-54 | 1 |
| freight-cars:klima-schneepflug | 1 |
| freight-cars:ks-446 | 8 |
| freight-cars:laabkkmms-588 | 2 |
| freight-cars:laaekms-541 | 3 |
| freight-cars:laaers-560 | 2 |
| freight-cars:laaprs-4395 | 2 |
| freight-cars:laekks-543 | 1 |
| freight-cars:lbgjs-598 | 1 |
| freight-cars:lgs-580 | 1 |
| freight-cars:o-halle | 3 |
| freight-cars:o-nuernberg | 2 |
| freight-cars:ok-nuernberg | 2 |
| freight-cars:om-breslau | 9 |
| freight-cars:om-koenigsberg | 2 |
| freight-cars:omm-37 | 2 |
| freight-cars:omm-52 | 1 |
| freight-cars:omm-linz | 3 |
| freight-cars:ommu-klagenfurt | 3 |
| freight-cars:ommu-villach | 11 |
| freight-cars:omu-reko | 1 |
| freight-cars:oot-oldenburg | 1 |
| freight-cars:pwg-pr-14 | 3 |
| freight-cars:pwgs-41 | 4 |
| freight-cars:r-stuttgart | 2 |
| freight-cars:rens-uic | 1 |
| freight-cars:res-687 | 17 |
| freight-cars:res-x-679 | 1 |
| freight-cars:rilns-654 | 4 |
| freight-cars:rils-3541 | 1 |
| freight-cars:rils-652 | 2 |
| freight-cars:rkmp | 1 |
| freight-cars:rlmmps-650 | 4 |
| freight-cars:rlmmps-651 | 1 |
| freight-cars:rm-stuttgart | 1 |
| freight-cars:rnoos-644 | 2 |
| freight-cars:rnoos-uz-3523 | 1 |
| freight-cars:rns-3505 | 1 |
| freight-cars:roos-639 | 1 |
| freight-cars:rs-412za | 1 |
| freight-cars:rs-680 | 3 |
| freight-cars:rs-684 | 11 |
| freight-cars:rs-stuttgart | 4 |
| freight-cars:saadkms-690 | 6 |
| freight-cars:sammp-705 | 1 |
| freight-cars:samms-709 | 8 |
| freight-cars:sbb-db-sputnik | 1 |
| freight-cars:sdggmrs-738 | 33 |
| freight-cars:sdggmrs-t2000 | 9 |
| freight-cars:sdgkms-707 | 2 |
| freight-cars:sdgmns-743 | 5 |
| freight-cars:sdgnss-t5 | 12 |
| freight-cars:sggmrs-715 | 1 |
| freight-cars:sggrss-733 | 4 |
| freight-cars:sgns-691 | 32 |
| freight-cars:shimmns-708 | 13 |
| freight-cars:shimmns-718 | 6 |
| freight-cars:shmmns-s12 | 4 |
| freight-cars:slmmps | 9 |
| freight-cars:snps-719 | 2 |
| freight-cars:ss-koeln | 1 |
| freight-cars:ssy-koeln | 2 |
| freight-cars:tadgs-959 | 2 |
| freight-cars:tads-958 | 1 |
| freight-cars:taems-889 | 1 |
| freight-cars:talns-968 | 1 |
| freight-cars:tbis-869 | 1 |
| freight-cars:tcs-850 | 2 |
| freight-cars:tdgs-930 | 4 |
| freight-cars:tdns-0130 | 2 |
| freight-cars:tdrrs-0884 | 1 |
| freight-cars:tims-858 | 3 |
| freight-cars:tms-851 | 2 |
| freight-cars:topfwagen-1928 | 1 |
| freight-cars:uacns-70 | 4 |
| freight-cars:uacs-4511 | 7 |
| freight-cars:uacs-8090 | 2 |
| freight-cars:ud-mas | 5 |
| freight-cars:uh-1r | 2 |
| freight-cars:v-altona | 1 |
| freight-cars:wtm-matisa | 1 |
| freight-cars:z-5 | 6 |
| freight-cars:zacens-75 | 5 |
| freight-cars:zags-110 | 3 |
| freight-cars:zans-95 | 21 |
| rail-plus:150-x | 5 |
| rail-plus:a1aa1a-68000 | 3 |
| rail-plus:a1aa1a-68500 | 3 |
| rail-plus:bb-12000 | 2 |
| rail-plus:bb-15000 | 8 |
| rail-plus:bb-22200 | 19 |
| rail-plus:bb-25150 | 2 |
| rail-plus:bb-25500-lang | 1 |
| rail-plus:bb-26000 | 27 |
| rail-plus:bb-66000 | 2 |
| rail-plus:bb-67000 | 1 |
| rail-plus:bb-67400 | 4 |
| rail-plus:bb-7200 | 9 |
| rail-plus:bb-9200 | 5 |
| rail-plus:bb-9300 | 2 |
| rail-plus:bm-t-1 | 2 |
| rail-plus:br-103-0 | 5 |
| rail-plus:br-103-0-misch | 1 |
| rail-plus:br-139 | 8 |
| rail-plus:br-146-2 | 8 |
| rail-plus:br-186 | 53 |
| rail-plus:br-187 | 8 |
| rail-plus:br-210 | 5 |
| rail-plus:br-248 | 10 |
| rail-plus:br-249 | 10 |
| rail-plus:br-285 | 4 |
| rail-plus:br-56-20 | 6 |
| rail-plus:br-62 | 6 |
| rail-plus:br-642 | 12 |
| rail-plus:br-650 | 29 |
| rail-plus:cc-40100 | 1 |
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
| rail-plus:class-66 | 16 |
| rail-plus:class-77 | 7 |
| rail-plus:csd-477-0 | 9 |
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
| rail-plus:csd-t679-1 | 8 |
| rail-plus:d-753-it | 2 |
| rail-plus:dr-106 | 7 |
| rail-plus:dsb-eb | 3 |
| rail-plus:dsb-my | 5 |
| rail-plus:dsb-mz-iii | 1 |
| rail-plus:e-483 | 2 |
| rail-plus:edk-750 | 10 |
| rail-plus:emd-f7 | 1 |
| rail-plus:es44ac | 20 |
| rail-plus:es64u2 | 67 |
| rail-plus:es64u2-3p | 12 |
| rail-plus:es64u4 | 22 |
| rail-plus:est-241-a | 3 |
| rail-plus:euro9000 | 4 |
| rail-plus:eurodual | 6 |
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
| rail-plus:g-12 | 8 |
| rail-plus:g-2000 | 17 |
| rail-plus:gtl-4-4 | 5 |
| rail-plus:gtw4-2-6-diesel | 2 |
| rail-plus:gtw4-2-6-elektro | 1 |
| rail-plus:gtw4-2-8-diesel | 3 |
| rail-plus:gtw4-2-8-elektro | 3 |
| rail-plus:icm | 6 |
| rail-plus:icm-4 | 1 |
| rail-plus:iore | 3 |
| rail-plus:lner-a3 | 4 |
| rail-plus:mak-de-6400 | 2 |
| rail-plus:mak-g-1206 | 16 |
| rail-plus:mav-302 | 2 |
| rail-plus:mav-m28 | 3 |
| rail-plus:mav-m62 | 16 |
| rail-plus:nmbs-201 | 1 |
| rail-plus:nmbs-205 | 1 |
| rail-plus:nohab-nmbs-202 | 5 |
| rail-plus:ns-1100 | 6 |
| rail-plus:ns-1100-ursprung | 12 |
| rail-plus:ns-1200 | 20 |
| rail-plus:ns-1600 | 43 |
| rail-plus:ns-1700 | 20 |
| rail-plus:ns-200 | 8 |
| rail-plus:ns-2200 | 9 |
| rail-plus:ns-2400 | 22 |
| rail-plus:ns-mat54-2 | 6 |
| rail-plus:ns-mat57 | 1 |
| rail-plus:ns-plan-v | 9 |
| rail-plus:nsb-di-3a | 2 |
| rail-plus:nsb-el-12 | 2 |
| rail-plus:nsb-el-18 | 2 |
| rail-plus:pkp-ep05 | 4 |
| rail-plus:pkp-eu05 | 2 |
| rail-plus:pt-2-3 | 11 |
| rail-plus:ram-tee | 4 |
| rail-plus:re-465 | 23 |
| rail-plus:renfe-252 | 1 |
| rail-plus:renfe-340 | 4 |
| rail-plus:rh-1189 | 8 |
| rail-plus:rh-2016 | 39 |
| rail-plus:robel-54-22 | 2 |
| rail-plus:shay-d | 2 |
| rail-plus:sj-da | 3 |
| rail-plus:sj-dm3 | 5 |
| rail-plus:sj-f | 4 |
| rail-plus:sj-rc4 | 18 |
| rail-plus:sj-rc5 | 2 |
| rail-plus:sj-rc6 | 3 |
| rail-plus:sj-rm | 3 |
| rail-plus:sj-t44 | 3 |
| rail-plus:sj-ub | 2 |
| rail-plus:sj-ue | 2 |
| rail-plus:skoda-109-e | 7 |
| rail-plus:skoda-80e | 16 |
| rail-plus:smartron | 3 |
| rail-plus:sncb-1 | 3 |
| rail-plus:sncb-18-alsthom | 1 |
| rail-plus:sncb-20 | 3 |
| rail-plus:sncf-141-r | 2 |
| rail-plus:sncf-231-e | 3 |
| rail-plus:sncf-cc-65000 | 1 |
| rail-plus:sncf-y-8000 | 4 |
| rail-plus:tgv-duplex | 4 |
| rail-plus:tgv-pos | 2 |
| rail-plus:thalys-pbka | 1 |
| rail-plus:traxx-dc3 | 1 |
| rail-plus:traxx-ms3 | 9 |
| rail-plus:up-big-boy | 5 |
| rail-plus:up-big-boy-oel | 2 |
| rail-plus:up-challenger | 1 |
| rail-plus:up-challenger-oel | 3 |
| rail-plus:up-fef-3 | 1 |
| rail-plus:usatc-s160 | 3 |
| rail-plus:usra-light-mikado | 2 |
| rail-plus:vectron-dc | 4 |
| rail-plus:vectron-de | 1 |
| rail-plus:whitcomb-65-de-19a | 12 |
