# Datenqualität der Modell- und Vorbildkataloge

Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.

## Fahrzeugartikel

Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.

| Gruppe | Artikel | Einheiten | Mehrteilig | Ohne Einheiten | Teilweise | Verknüpft | Ohne Ref. | Nur ungültig | Ohne Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gesamt | 7161 | 10299 | 1500 | 168 | 625 | 4648 | 2513 | 0 | 0 |
| h0-maerklin | 1152 | 1888 | 280 | 0 | 137 | 749 | 403 | 0 | 0 |
| h0-roco-ac | 477 | 630 | 57 | 0 | 47 | 436 | 41 | 0 | 0 |
| h0-roco | 1911 | 2870 | 510 | 3 | 214 | 1440 | 471 | 0 | 0 |
| h0-trix | 881 | 1395 | 181 | 0 | 155 | 669 | 212 | 0 | 0 |
| n-fleischmann | 1561 | 2141 | 319 | 0 | 16 | 749 | 812 | 0 | 0 |
| n-minitrix | 807 | 868 | 63 | 165 | 17 | 341 | 466 | 0 | 0 |
| n-piko | 372 | 507 | 90 | 0 | 39 | 264 | 108 | 0 | 0 |
| Lokomotiven | 3519 | 3549 | 30 | 0 | 17 | 3499 | 20 | 0 | 0 |
| Triebwagen | 170 | 193 | 23 | 0 | 23 | 168 | 2 | 0 | 0 |
| Triebzüge | 196 | 619 | 155 | 0 | 110 | 187 | 9 | 0 | 0 |
| Personenwagen | 1397 | 2337 | 497 | 99 | 258 | 14 | 1383 | 0 | 0 |
| Güterwagen | 1642 | 2894 | 619 | 68 | 112 | 658 | 984 | 0 | 0 |
| Sonderfahrzeuge | 38 | 55 | 11 | 1 | 5 | 17 | 21 | 0 | 0 |
| Unbestimmt | 81 | 166 | 47 | 0 | 2 | 2 | 79 | 0 | 0 |
| Gemischt | 118 | 486 | 118 | 0 | 98 | 103 | 15 | 0 | 0 |

Gültige Verweise: 5347. Ungültige Verweise: 0. Dublettengruppen: 0.

## Fahrzeugfelder

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| lengthMm | 10299 | 8121 | 2178 |
| runningNumber | 10299 | 3065 | 7234 |
| minRadiusMm | 10299 | 3419 | 6880 |
| eras | 10467 | 10396 | 71 |
| railways | 10467 | 10356 | 111 |
| traction | 4459 | 4444 | 15 |
| powered | 4398 | 2220 | 2178 |
| decoder | 4219 | 4172 | 47 |
| functions | 2903 | 1304 | 1599 |
| setLengthMm | 168 | 168 | 0 |

### Fehlend / anwendbar nach Artikelgruppe

| Feld | Lokomotiven | Triebwagen | Triebzüge | Personenwagen | Güterwagen | Sonderfahrzeuge | Unbestimmt | Gemischt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lengthMm | 34/3549 | 46/193 | 410/619 | 868/2337 | 377/2894 | 13/55 | 5/166 | 425/486 |
| runningNumber | 690/3549 | 100/193 | 550/619 | 2332/2337 | 2893/2894 | 53/55 | 166/166 | 450/486 |
| minRadiusMm | 1094/3549 | 94/193 | 471/619 | 1767/2337 | 2861/2894 | 34/55 | 166/166 | 393/486 |
| eras | 16/3549 | 0/193 | 0/619 | 4/2436 | 47/2962 | 0/56 | 4/166 | 0/486 |
| railways | 29/3549 | 1/193 | 1/619 | 18/2436 | 56/2962 | 2/56 | 4/166 | 0/486 |
| traction | 0/3549 | 0/193 | 15/619 | – | – | 0/6 | – | 0/92 |
| powered | 1508/3549 | 121/170 | 499/570 | – | – | 1/17 | – | 49/92 |
| decoder | 10/3549 | 2/175 | 31/227 | 1/134 | 0/4 | 0/21 | 0/7 | 3/102 |
| functions | 1354/2436 | 45/123 | 64/120 | 91/122 | 4/4 | 16/20 | 0/7 | 25/71 |
| setLengthMm | – | – | – | 0/99 | 0/68 | 0/1 | – | – |

## Digitalfunktionen

25742 Funktionsbelegungen, davon 1442 mit OTHER und 0 ohne Rolle. Die [Prüfliste](report.json) unter `functions.review` enthält Artikel, Einheitenindex (ab 0), Taste und Originaltext.

| Offene Beschriftung | Anzahl |
| --- | --- |
| Wasserpumpe | 213 |
| Kipprost | 121 |
| Bahnübergang | 85 |
| Fahrpultbeleuchtung | 73 |
| Fenster | 66 |
| Umgebungsgeräusch Bahnhof | 58 |
| Ölpumpe | 32 |
| Nummerntafelbeleuchtung | 29 |
| Untere Spitzenlichter blinkend | 29 |
| Strom führende Kupplung | 28 |
| Blinklicht | 26 |
| Öl nachfüllen | 23 |
| Geräuschfunktion | 22 |
| Hilfsbläser | 21 |
| Öl in den Brennraum | 21 |
| Ventil öffnen und schließen | 21 |
| Ablauffunktion | 18 |
| Anfahrlicht | 17 |
| Hilfsdiesel | 15 |
| Hämmern | 14 |
| Schritte im Maschinenraum | 14 |
| Zugzielanzeige | 14 |
| Lichtfunktion | 13 |
| Türen öffnen | 13 |
| Jubel | 11 |
| Musik | 11 |
| Tischlampen | 11 |
| Bestellung | 10 |
| Lichtfunktion Parkstellung | 10 |
| Verladegeräusch | 10 |
| Notlicht | 9 |
| Toilettenspülung | 9 |
| Abschlammen | 8 |
| Bohren | 8 |
| E-Gitarre | 8 |
| Elektroschweißen | 8 |
| Kranausleger drehen | 8 |
| Kranausleger heben/senken | 8 |
| Kranhaken auf/ab | 8 |
| Schleifbock | 8 |
| Arbeitsscheinwerfer | 7 |
| Betriebsgeräusch Kran | 7 |
| Sonderlicht | 7 |
| Beifall | 6 |
| Fahrkartenkontrolle | 6 |
| Flasche öffnen | 6 |
| Markierungslicht | 6 |
| Schaltwerk-Klacken | 6 |
| Tachometer | 6 |
| Tierstimme | 6 |
| Winkelschleifer | 6 |
| Dampfmaschine | 5 |
| Küchengeräusch | 5 |
| Laderaumtür | 5 |
| Rangiergeräusch | 5 |
| Rülpser | 5 |
| Schneeschleuder | 5 |
| Arbeitsbühne 90° nach links drehen | 4 |
| Arbeitsbühne 90° nach rechts drehen | 4 |
| Arbeitsbühne einrichten | 4 |
| Arbeitsbühne heben | 4 |
| Arbeitsbühne nach links drehen | 4 |
| Arbeitsbühne nach rechts drehen | 4 |
| Arbeitsbühne senken | 4 |
| Bezahlen | 4 |
| Drahtbürste | 4 |
| Drittes Spitzenlicht rot blinkend | 4 |
| Fahrkarte bitte | 4 |
| Fangesang | 4 |
| Kettenzug | 4 |
| Konzertgeräusch | 4 |
| Kranrückführung in Nullstellung | 4 |
| Lokführer ab- und aufsteigen | 4 |
| Lüftungsklappe | 4 |
| Lüftungsklappe öffnen | 4 |
| Markierungslicht hinten | 4 |
| Metallsäge | 4 |
| Ölbrenner | 4 |
| Servicefunktion | 4 |
| Tür öffnen und schließen | 4 |
| Umschalten Fahr-/Kranbetrieb | 4 |
| Umschalten Fahrbetrieb und Arbeitsbühne | 4 |
| Weichenquietschen | 4 |
| Weihnachtsmusik | 4 |
| Feuer schüren | 3 |
| Geräusch fahrender Güterzug | 3 |
| Guten Appetit | 3 |
| Nummerntafel- und Markierungslicht vorne | 3 |
| Schaffner (Ton) | 3 |
| Ablaufberg | 2 |
| Beleuchtung Teufelshörner | 2 |
| Betten machen | 2 |
| Brennergeräusch | 2 |
| Dampfturbine | 2 |
| Druckluft aufbauen | 2 |
| Druckluftdüsen | 2 |
| Elektrokarre | 2 |
| Glocke Bahnübergang | 2 |
| Gong | 2 |
| Heizkessel (Ton) | 2 |
| Hilfsdiesel (Ton) | 2 |
| Kanonenfeuer | 2 |
| Klassifizierungslichter Motorwagen | 2 |
| Klassifizierungslichter Steuerwagen | 2 |
| Kohlenladung heben und senken | 2 |
| Lichtfunktion Halt CZ, SK | 2 |
| Motorwagen: Innenlicht mit WC-Geräusch | 2 |
| Öleinfüllstutzen öffnen | 2 |
| Schaltschütz | 2 |
| Schnarchen | 2 |
| Steuerstrom einschalten | 2 |
| Steuerwagen: Innenlicht mit WC-Geräusch | 2 |
| Türbetätigung (Ton) | 2 |
| Türen öffnen und schließen | 2 |
| Wechsel Arbeitsscheinwerfer und Signallampen | 2 |
| Abfahrtsequenz | 1 |
| Alarmmelder | 1 |
| Anfahrgeräusch | 1 |
| Anstoßen | 1 |
| Arbeitsgeräusche | 1 |
| Arbeitsmodus | 1 |
| Bremslichter | 1 |
| Drehtür | 1 |
| Einfüllstutzen öffnen und schließen | 1 |
| Fahrberechtigungssignal | 1 |
| Fehlstart | 1 |
| Fenster auf/zu (Ton) | 1 |
| Fernsteuerungswarnlicht | 1 |
| Funkspruch Einsatzalarm | 1 |
| Gasturbine (Ton) | 1 |
| Hämmern und Schweißen | 1 |
| Hände waschen | 1 |
| Heizspannungsumschalter | 1 |
| Kellner | 1 |
| Motorraumtüren | 1 |
| Musik (Walkürenritt) | 1 |
| Musik anhalten | 1 |
| Musik lauter | 1 |
| Musik leiser | 1 |
| Nächstes Lied | 1 |
| Nummerntafelbeleuchtung und Markierungslicht vorn | 1 |
| Propeller (bei Vorwärtsfahrt) | 1 |
| Schaffner in Bewegung | 1 |
| Schlitten nach hinten | 1 |
| Schlitten nach vorne | 1 |
| Stopfen | 1 |
| Tacho (Ton) | 1 |
| Türenbeleuchtung gedimmt | 1 |
| Türenschließen mit Schaffnerpfiff | 1 |
| Umgebungsgeräusch Baustelle | 1 |
| Umgebungsgeräusch Rangierbahnhof | 1 |
| Vorheriges Lied | 1 |

## Vorbilder

638 Baureihen, davon 1 ohne Modell. Potenzielle Dublettengruppen: 0.

| Feld | Anwendbar | Vorhanden | Fehlt |
| --- | --- | --- | --- |
| aliases | 638 | 548 | 90 |
| axleFormula | 638 | 638 | 0 |
| lengthMm | 638 | 563 | 75 |
| weightTonnes | 638 | 435 | 203 |
| vmaxKmh | 638 | 516 | 122 |
| builtFrom | 638 | 477 | 161 |
| builtTo | 638 | 383 | 255 |
| eras | 638 | 611 | 27 |
| railways | 638 | 613 | 25 |
| silhouette | 638 | 638 | 0 |
| widthMm | 638 | 385 | 253 |
| heightMm | 638 | 448 | 190 |
| powerKw | 491 | 326 | 165 |
| traction | 491 | 491 | 0 |
| src | 638 | 638 | 0 |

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
| ch-at-rail:ae-8-14-11801 | 2 |
| ch-at-rail:ae-8-14-11852 | 2 |
| ch-at-rail:am-842 | 1 |
| ch-at-rail:bbo-214 | 2 |
| ch-at-rail:be-4-6 | 6 |
| ch-at-rail:bls-ae-4-4 | 2 |
| ch-at-rail:bls-re-4-4 | 3 |
| ch-at-rail:c-5-6 | 4 |
| ch-at-rail:c-5-6-oel | 2 |
| ch-at-rail:ce-6-8-i | 6 |
| ch-at-rail:ce-6-8-ii | 12 |
| ch-at-rail:ce-6-8-iii | 4 |
| ch-at-rail:de-4-4-stahlkasten | 3 |
| ch-at-rail:de-6-6 | 4 |
| ch-at-rail:eb-3-5 | 1 |
| ch-at-rail:ee-3-3 | 6 |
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
| ch-at-rail:rce-2-4 | 7 |
| ch-at-rail:re-4-4-i | 4 |
| ch-at-rail:re-4-4-i-2 | 4 |
| ch-at-rail:re-4-4-ii | 41 |
| ch-at-rail:re-4-4-ii-1 | 13 |
| ch-at-rail:re-4-4-ii-swiss-express | 9 |
| ch-at-rail:re-4-4-iii | 12 |
| ch-at-rail:re-420-5 | 7 |
| ch-at-rail:re-421 | 11 |
| ch-at-rail:re-450 | 1 |
| ch-at-rail:re-460 | 43 |
| ch-at-rail:re-484 | 14 |
| ch-at-rail:re-494 | 3 |
| ch-at-rail:re-6-6 | 36 |
| ch-at-rail:rh-1016 | 1 |
| ch-at-rail:rh-1018 | 2 |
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
| ch-at-rail:rh-2070 | 2 |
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
| de-rail:adler | 2 |
| de-rail:b-vi | 6 |
| de-rail:badischer-121a | 2 |
| de-rail:bb-ii | 1 |
| de-rail:br-01 | 12 |
| de-rail:br-01-10-altbau | 3 |
| de-rail:br-01-10-neubau | 7 |
| de-rail:br-01-10-oel | 4 |
| de-rail:br-01-10-stromlinie | 2 |
| de-rail:br-01-5-boxpok | 9 |
| de-rail:br-01-5-oel | 6 |
| de-rail:br-01-5-oel-boxpok | 2 |
| de-rail:br-01-5-speichen | 2 |
| de-rail:br-01-frueh | 2 |
| de-rail:br-01-kurztender | 1 |
| de-rail:br-01-witte | 14 |
| de-rail:br-03 | 9 |
| de-rail:br-03-10-db | 6 |
| de-rail:br-03-10-dr | 4 |
| de-rail:br-03-10-stromlinie | 1 |
| de-rail:br-05-003 | 2 |
| de-rail:br-05-stromlinie | 2 |
| de-rail:br-06 | 2 |
| de-rail:br-06-stromlinie | 2 |
| de-rail:br-10 | 5 |
| de-rail:br-101 | 57 |
| de-rail:br-101-met | 3 |
| de-rail:br-103 | 22 |
| de-rail:br-103-222 | 1 |
| de-rail:br-103-lang | 20 |
| de-rail:br-108-dr | 3 |
| de-rail:br-110 | 12 |
| de-rail:br-110-3 | 26 |
| de-rail:br-110-dr | 11 |
| de-rail:br-111 | 8 |
| de-rail:br-111-dr | 4 |
| de-rail:br-112-0 | 3 |
| de-rail:br-112-1 | 7 |
| de-rail:br-112-dr | 9 |
| de-rail:br-114-db | 7 |
| de-rail:br-120 | 18 |
| de-rail:br-120-0 | 3 |
| de-rail:br-120-2 | 1 |
| de-rail:br-120-dr | 25 |
| de-rail:br-132 | 30 |
| de-rail:br-140 | 13 |
| de-rail:br-141 | 22 |
| de-rail:br-143 | 25 |
| de-rail:br-1440-1-breisgau | 1 |
| de-rail:br-145 | 15 |
| de-rail:br-146-0 | 3 |
| de-rail:br-146-5 | 4 |
| de-rail:br-147 | 8 |
| de-rail:br-150 | 13 |
| de-rail:br-151 | 28 |
| de-rail:br-152 | 5 |
| de-rail:br-17-0 | 2 |
| de-rail:br-17-10 | 3 |
| de-rail:br-18 | 12 |
| de-rail:br-18-1 | 4 |
| de-rail:br-18-201 | 3 |
| de-rail:br-18-3 | 8 |
| de-rail:br-18-314 | 2 |
| de-rail:br-18-4-hochhaxige | 7 |
| de-rail:br-18-6 | 2 |
| de-rail:br-181-2 | 2 |
| de-rail:br-183 | 1 |
| de-rail:br-185-1 | 40 |
| de-rail:br-185-2 | 43 |
| de-rail:br-189 | 41 |
| de-rail:br-19-0 | 2 |
| de-rail:br-193 | 201 |
| de-rail:br-193-ac | 32 |
| de-rail:br-193-xload | 25 |
| de-rail:br-203-1 | 2 |
| de-rail:br-203-sri | 10 |
| de-rail:br-212 | 29 |
| de-rail:br-213 | 1 |
| de-rail:br-215 | 2 |
| de-rail:br-217 | 2 |
| de-rail:br-217-hutzen | 6 |
| de-rail:br-217-prototyp | 5 |
| de-rail:br-218 | 18 |
| de-rail:br-218-1-ohne-hutzen | 1 |
| de-rail:br-218-2 | 18 |
| de-rail:br-218-2-frueh | 6 |
| de-rail:br-218-3 | 11 |
| de-rail:br-218-4 | 32 |
| de-rail:br-218-4-frueh | 2 |
| de-rail:br-218-4-mtu4000 | 2 |
| de-rail:br-22 | 2 |
| de-rail:br-221 | 26 |
| de-rail:br-225 | 1 |
| de-rail:br-23 | 18 |
| de-rail:br-233 | 1 |
| de-rail:br-234 | 6 |
| de-rail:br-24 | 20 |
| de-rail:br-245 | 3 |
| de-rail:br-246 | 2 |
| de-rail:br-250-dr | 20 |
| de-rail:br-35-1 | 3 |
| de-rail:br-38 | 47 |
| de-rail:br-39 | 9 |
| de-rail:br-403-1973 | 2 |
| de-rail:br-408 | 12 |
| de-rail:br-41 | 7 |
| de-rail:br-41-db-neubaukessel | 13 |
| de-rail:br-411 | 8 |
| de-rail:br-42 | 12 |
| de-rail:br-42-90 | 3 |
| de-rail:br-420 | 4 |
| de-rail:br-44 | 6 |
| de-rail:br-44-db | 13 |
| de-rail:br-44-db-oel | 14 |
| de-rail:br-44-dr | 2 |
| de-rail:br-44-dr-oel | 4 |
| de-rail:br-44-wanne | 3 |
| de-rail:br-440-0 | 1 |
| de-rail:br-440-1 | 1 |
| de-rail:br-440-2 | 1 |
| de-rail:br-440-3-lang | 1 |
| de-rail:br-45 | 3 |
| de-rail:br-462 | 4 |
| de-rail:br-50 | 30 |
| de-rail:br-50-40 | 2 |
| de-rail:br-50-kabinentender | 11 |
| de-rail:br-50-neubautender | 5 |
| de-rail:br-515 | 13 |
| de-rail:br-52 | 29 |
| de-rail:br-52-80 | 4 |
| de-rail:br-52-frostschutz | 2 |
| de-rail:br-52-gr | 4 |
| de-rail:br-52-speichen | 3 |
| de-rail:br-52-steifrahmentender | 3 |
| de-rail:br-54-15 | 2 |
| de-rail:br-56-2-8 | 5 |
| de-rail:br-58-30 | 4 |
| de-rail:br-59 | 2 |
| de-rail:br-601 | 15 |
| de-rail:br-602 | 7 |
| de-rail:br-605 | 3 |
| de-rail:br-628-4 | 6 |
| de-rail:br-64 | 31 |
| de-rail:br-646 | 3 |
| de-rail:br-65 | 8 |
| de-rail:br-701 | 7 |
| de-rail:br-716 | 1 |
| de-rail:br-724 | 0 |
| de-rail:br-724-003 | 6 |
| de-rail:br-75-4 | 4 |
| de-rail:br-78 | 14 |
| de-rail:br-78-10 | 3 |
| de-rail:br-80 | 7 |
| de-rail:br-82 | 6 |
| de-rail:br-85 | 7 |
| de-rail:br-86 | 12 |
| de-rail:br-86-bissel-gebremst | 5 |
| de-rail:br-86-frueh | 6 |
| de-rail:br-86-scheibe-hinten | 2 |
| de-rail:br-86-scheibe-vorn | 2 |
| de-rail:br-86-uek | 3 |
| de-rail:br-86-windleitbleche | 3 |
| de-rail:br-89 | 16 |
| de-rail:br-89-80 | 2 |
| de-rail:br-92 | 10 |
| de-rail:br-94-5 | 20 |
| de-rail:br-95 | 7 |
| de-rail:br-95-0 | 5 |
| de-rail:cths-232-002 | 1 |
| de-rail:d-220-fer | 1 |
| de-rail:d-311 | 22 |
| de-rail:d-ii | 2 |
| de-rail:d-xii | 3 |
| de-rail:dhg-500-c | 2 |
| de-rail:e-10-12 | 10 |
| de-rail:e-10-rheingold-1962 | 3 |
| de-rail:e-16 | 18 |
| de-rail:e-17 | 2 |
| de-rail:e-18 | 10 |
| de-rail:e-19-0 | 3 |
| de-rail:e-19-1 | 2 |
| de-rail:e-32 | 4 |
| de-rail:e-36 | 3 |
| de-rail:e-44 | 20 |
| de-rail:e-44-5 | 8 |
| de-rail:e-52 | 7 |
| de-rail:e-60 | 3 |
| de-rail:e-69-05 | 5 |
| de-rail:e-70-0 | 3 |
| de-rail:e-70-2 | 6 |
| de-rail:e-71-1 | 2 |
| de-rail:e-75 | 1 |
| de-rail:e-91-9 | 6 |
| de-rail:e-93 | 9 |
| de-rail:e-94 | 23 |
| de-rail:e-94-aeg | 3 |
| de-rail:e-94-ssw | 2 |
| de-rail:e-95 | 2 |
| de-rail:es64p | 1 |
| de-rail:et-85 | 4 |
| de-rail:et-87 | 3 |
| de-rail:et-91 | 7 |
| de-rail:g-5-5 | 4 |
| de-rail:g-8-1 | 12 |
| de-rail:gt-2x4-4 | 5 |
| de-rail:ice-1 | 5 |
| de-rail:ice-2 | 3 |
| de-rail:ice-3 | 2 |
| de-rail:ice-4 | 6 |
| de-rail:ice-s | 2 |
| de-rail:koef-2 | 9 |
| de-rail:koef-3 | 12 |
| de-rail:lag-895 | 1 |
| de-rail:lint-27 | 1 |
| de-rail:lint-41 | 12 |
| de-rail:ptl-2-2 | 7 |
| de-rail:ptl-2-2-1911 | 1 |
| de-rail:r-3-3 | 2 |
| de-rail:r-4-4 | 5 |
| de-rail:s-2-6 | 8 |
| de-rail:schienenzeppelin | 1 |
| de-rail:svt-137-hamburg | 6 |
| de-rail:t-12 | 7 |
| de-rail:talent-2-2 | 1 |
| de-rail:talent-2-3 | 6 |
| de-rail:talent-2-4 | 2 |
| de-rail:talent-2-5 | 1 |
| de-rail:v-100 | 23 |
| de-rail:v-140-001 | 2 |
| de-rail:v-160 | 18 |
| de-rail:v-160-lollo | 9 |
| de-rail:v-180 | 15 |
| de-rail:v-180-6a | 16 |
| de-rail:v-200 | 7 |
| de-rail:v-200-vorserie | 2 |
| de-rail:v-240 | 3 |
| de-rail:v-300 | 2 |
| de-rail:v-300-starkenberger | 3 |
| de-rail:v-320 | 4 |
| de-rail:v-320-wiebe | 2 |
| de-rail:v-60 | 26 |
| de-rail:v-80 | 7 |
| de-rail:v-90 | 23 |
| de-rail:v-90-291 | 1 |
| de-rail:vt-08-5 | 2 |
| de-rail:vt-10-501 | 2 |
| de-rail:vt-18-16 | 2 |
| de-rail:vt-24 | 3 |
| de-rail:vt-75-9 | 5 |
| de-rail:vt-88-9 | 4 |
| de-rail:vt-92-5 | 1 |
| de-rail:vt-95 | 10 |
| de-rail:vt-98 | 14 |
| de-rail:wr-360-c14 | 9 |
| freight-cars:ddm-9880 | 2 |
| freight-cars:ealos-t-058 | 2 |
| freight-cars:eanos-052 | 11 |
| freight-cars:eaos-106 | 18 |
| freight-cars:eas-066 | 7 |
| freight-cars:eas-069 | 1 |
| freight-cars:el-u-061 | 1 |
| freight-cars:es-025 | 13 |
| freight-cars:f-z-120 | 13 |
| freight-cars:faals-150 | 2 |
| freight-cars:faals-151 | 2 |
| freight-cars:facns-133 | 2 |
| freight-cars:fakks-127 | 1 |
| freight-cars:falns-182 | 2 |
| freight-cars:falns-183 | 19 |
| freight-cars:falrrs-152 | 2 |
| freight-cars:fals-176 | 2 |
| freight-cars:fals-wap | 8 |
| freight-cars:fammoorr-050 | 2 |
| freight-cars:fans-128 | 1 |
| freight-cars:fccpps-085 | 2 |
| freight-cars:fcs-092 | 9 |
| freight-cars:g-kassel | 14 |
| freight-cars:gabs-uic | 9 |
| freight-cars:gbs-252 | 12 |
| freight-cars:ghs-oppeln | 2 |
| freight-cars:gkks-1k | 3 |
| freight-cars:gl-dresden | 18 |
| freight-cars:glrhs-dresden | 4 |
| freight-cars:gmhs-53 | 1 |
| freight-cars:gmhs-55 | 2 |
| freight-cars:gos-245 | 6 |
| freight-cars:gr-kassel | 2 |
| freight-cars:gs-210 | 10 |
| freight-cars:gs-oppeln | 7 |
| freight-cars:habbiins-2739 | 4 |
| freight-cars:habbillns-351 | 5 |
| freight-cars:habbins-350 | 4 |
| freight-cars:habins-347 | 1 |
| freight-cars:hbbillns-305 | 13 |
| freight-cars:hbbins-306 | 2 |
| freight-cars:hbcs-300 | 2 |
| freight-cars:hbis-299 | 4 |
| freight-cars:hccrrs-332 | 2 |
| freight-cars:hes-358 | 1 |
| freight-cars:himrrs-h27 | 2 |
| freight-cars:hirrs-tt-325 | 1 |
| freight-cars:ibblps-379 | 1 |
| freight-cars:ibdlps-383 | 4 |
| freight-cars:k-verbandsbauart | 3 |
| freight-cars:k-wuppertal | 3 |
| freight-cars:kbs-442 | 17 |
| freight-cars:kds-54 | 1 |
| freight-cars:klima-schneepflug | 2 |
| freight-cars:ks-446 | 13 |
| freight-cars:laabkkmms-588 | 2 |
| freight-cars:laaekms-541 | 6 |
| freight-cars:laaeks-553 | 2 |
| freight-cars:laaers-560 | 2 |
| freight-cars:laaprs-4395 | 2 |
| freight-cars:laekks-543 | 1 |
| freight-cars:lbgjs-598 | 2 |
| freight-cars:lgs-580 | 3 |
| freight-cars:o-halle | 3 |
| freight-cars:o-nuernberg | 4 |
| freight-cars:ok-nuernberg | 2 |
| freight-cars:om-breslau | 10 |
| freight-cars:om-koenigsberg | 4 |
| freight-cars:omm-37 | 4 |
| freight-cars:omm-52 | 3 |
| freight-cars:omm-linz | 3 |
| freight-cars:ommu-klagenfurt | 4 |
| freight-cars:ommu-villach | 11 |
| freight-cars:omu-reko | 1 |
| freight-cars:oot-oldenburg | 2 |
| freight-cars:pwg-pr-14 | 6 |
| freight-cars:pwgs-41 | 8 |
| freight-cars:r-stuttgart | 2 |
| freight-cars:rens-uic | 2 |
| freight-cars:res-687 | 24 |
| freight-cars:res-x-679 | 1 |
| freight-cars:rilns-654 | 8 |
| freight-cars:rils-3541 | 1 |
| freight-cars:rils-652 | 4 |
| freight-cars:rkmp | 1 |
| freight-cars:rlmmps-650 | 14 |
| freight-cars:rlmmps-651 | 1 |
| freight-cars:rm-stuttgart | 1 |
| freight-cars:rnoos-644 | 2 |
| freight-cars:rnoos-uz-3523 | 1 |
| freight-cars:rns-3505 | 1 |
| freight-cars:roos-639 | 1 |
| freight-cars:rs-412za | 1 |
| freight-cars:rs-680 | 3 |
| freight-cars:rs-684 | 16 |
| freight-cars:rs-stuttgart | 11 |
| freight-cars:saadkms-690 | 8 |
| freight-cars:sammp-705 | 4 |
| freight-cars:samms-709 | 11 |
| freight-cars:samms-710 | 1 |
| freight-cars:sbb-db-sputnik | 3 |
| freight-cars:sdggmrs-738 | 42 |
| freight-cars:sdggmrs-t2000 | 9 |
| freight-cars:sdgkms-707 | 3 |
| freight-cars:sdgmns-743 | 5 |
| freight-cars:sdgnss-t5 | 12 |
| freight-cars:sggmrs-715 | 1 |
| freight-cars:sggrss-733 | 10 |
| freight-cars:sgns-691 | 43 |
| freight-cars:sgns-694 | 1 |
| freight-cars:sgs-693 | 1 |
| freight-cars:shimmns-708 | 18 |
| freight-cars:shimmns-718 | 6 |
| freight-cars:shmmns-s12 | 4 |
| freight-cars:slmmps | 9 |
| freight-cars:snps-719 | 6 |
| freight-cars:ss-koeln | 1 |
| freight-cars:ssy-koeln | 2 |
| freight-cars:tadgs-959 | 2 |
| freight-cars:tads-958 | 1 |
| freight-cars:taems-889 | 1 |
| freight-cars:talns-968 | 1 |
| freight-cars:tanoos-896 | 2 |
| freight-cars:taoos-894 | 1 |
| freight-cars:tbis-869 | 3 |
| freight-cars:tbis-870 | 4 |
| freight-cars:tbis-871 | 2 |
| freight-cars:tcs-850 | 2 |
| freight-cars:tdgs-930 | 7 |
| freight-cars:tdns-0130 | 2 |
| freight-cars:tdrrs-0884 | 2 |
| freight-cars:tehs-50 | 1 |
| freight-cars:tims-858 | 4 |
| freight-cars:tms-851 | 5 |
| freight-cars:topfwagen-1928 | 2 |
| freight-cars:uacns-70 | 4 |
| freight-cars:uacs-4511 | 7 |
| freight-cars:uacs-8090 | 2 |
| freight-cars:ud-mas | 8 |
| freight-cars:uh-1r | 2 |
| freight-cars:v-altona | 1 |
| freight-cars:wtm-matisa | 1 |
| freight-cars:z-5 | 6 |
| freight-cars:zacens-75 | 5 |
| freight-cars:zags-110 | 3 |
| freight-cars:zans-95 | 30 |
| rail-plus:150-x | 5 |
| rail-plus:a1aa1a-68000 | 3 |
| rail-plus:a1aa1a-68500 | 3 |
| rail-plus:bb-12000 | 3 |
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
| rail-plus:br-187 | 9 |
| rail-plus:br-210 | 5 |
| rail-plus:br-248 | 10 |
| rail-plus:br-249 | 10 |
| rail-plus:br-285 | 6 |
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
| rail-plus:class-66 | 21 |
| rail-plus:class-77 | 8 |
| rail-plus:csd-477-0 | 9 |
| rail-plus:csd-498-1 | 2 |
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
| rail-plus:de-18 | 1 |
| rail-plus:dr-106 | 7 |
| rail-plus:dsb-eb | 3 |
| rail-plus:dsb-my | 6 |
| rail-plus:dsb-mz-iii | 1 |
| rail-plus:e-483 | 2 |
| rail-plus:edk-750 | 10 |
| rail-plus:emd-f7 | 1 |
| rail-plus:es44ac | 20 |
| rail-plus:es64u2 | 68 |
| rail-plus:es64u2-3p | 12 |
| rail-plus:es64u4 | 22 |
| rail-plus:est-241-a | 4 |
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
| rail-plus:g-12 | 11 |
| rail-plus:g-2000 | 23 |
| rail-plus:gtl-4-4 | 5 |
| rail-plus:gtw4-2-6-diesel | 2 |
| rail-plus:gtw4-2-6-elektro | 1 |
| rail-plus:gtw4-2-8-diesel | 3 |
| rail-plus:gtw4-2-8-elektro | 3 |
| rail-plus:icm | 6 |
| rail-plus:icm-4 | 2 |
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
| rail-plus:nsb-el-12 | 3 |
| rail-plus:nsb-el-18 | 3 |
| rail-plus:pkp-ep05 | 4 |
| rail-plus:pkp-eu05 | 2 |
| rail-plus:pt-2-3 | 11 |
| rail-plus:ram-tee | 5 |
| rail-plus:re-465 | 23 |
| rail-plus:renfe-252 | 1 |
| rail-plus:renfe-340 | 4 |
| rail-plus:rh-1189 | 8 |
| rail-plus:rh-2016 | 39 |
| rail-plus:robel-54-22 | 2 |
| rail-plus:shay-d | 2 |
| rail-plus:sj-da | 3 |
| rail-plus:sj-dm3 | 6 |
| rail-plus:sj-f | 4 |
| rail-plus:sj-rc4 | 18 |
| rail-plus:sj-rc5 | 2 |
| rail-plus:sj-rc6 | 3 |
| rail-plus:sj-rm | 3 |
| rail-plus:sj-t44 | 4 |
| rail-plus:sj-ub | 2 |
| rail-plus:sj-ue | 4 |
| rail-plus:skoda-109-e | 12 |
| rail-plus:skoda-80e | 16 |
| rail-plus:smartron | 3 |
| rail-plus:sncb-1 | 4 |
| rail-plus:sncb-18-alsthom | 1 |
| rail-plus:sncb-20 | 3 |
| rail-plus:sncf-141-r | 3 |
| rail-plus:sncf-231-e | 3 |
| rail-plus:sncf-cc-65000 | 1 |
| rail-plus:sncf-y-8000 | 4 |
| rail-plus:tgv-duplex | 4 |
| rail-plus:tgv-pos | 4 |
| rail-plus:thalys-pbka | 2 |
| rail-plus:traxx-dc3 | 2 |
| rail-plus:traxx-ms3 | 9 |
| rail-plus:up-big-boy | 7 |
| rail-plus:up-big-boy-oel | 3 |
| rail-plus:up-challenger | 2 |
| rail-plus:up-challenger-oel | 3 |
| rail-plus:up-fef-3 | 2 |
| rail-plus:usatc-s160 | 3 |
| rail-plus:usra-light-mikado | 3 |
| rail-plus:vectron-dc | 5 |
| rail-plus:vectron-de | 2 |
| rail-plus:whitcomb-65-de-19a | 12 |
