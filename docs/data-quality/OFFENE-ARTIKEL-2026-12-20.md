# Offene Artikel aus dem Excel-Import (Stand 2026-12-20)

Diese Liste enthält alle Artikel aus `Gleissysteme N H0e Z ChatGPT.xlsx`, die **nicht** in OMRAIL übernommen wurden, jeweils mit Grund. Hintergrund und Quellen stehen in [EXCEL-IMPORT-2026-12-20.md](EXCEL-IMPORT-2026-12-20.md).

Grundlage: maschineller Abgleich aller Excel-Artikelnummern mit den Katalogen in `data/tracks/` (Artikelnummer und `externalRefs`). Abweichende Schreibweisen wurden von Hand zugeordnet und stehen nicht in der Liste. Beispiele: Roco `032204` = `32204`, Peco `SL-1551` = `SL-U1551`, Tomix `1111A` = `1111-C103-30`, `1781L` = `1781-CL`.

## Gründe

| Kürzel | Bedeutung | Was zum Nachholen fehlt |
|---|---|---|
| **Q** | Keine Herstellerquelle: Der Artikel steht auf keiner aktuellen Herstellerseite und in keinem Herstellerkatalog mit Maßen. Die Werte gibt es nur im Excel oder bei Händlern. | Herstellerkatalog (auch historisch, z. B. als PDF) oder Anleitung mit Maßen |
| **G** | Geometrie unvollständig: Der Artikel ist belegt, aber ein Maß fehlt, das für das Modell nötig ist (Winkel, Radius, Länge, Versatz). | das fehlende Maß aus Anleitung, Gleisplanheft oder Maßzeichnung |
| **F** | Flexgleis ohne Mindestradius: Das Schema verlangt `flex.minRadiusMm`, der Hersteller nennt keinen. | eine Herstellerangabe zum Mindestradius |
| **D** | Drehscheibe oder Schiebebühne: Durchmesser oder Außenmaß ist bekannt, Abgänge, Teilung oder Gleisabstand nicht. | Teilung, Anzahl und Lage der Abgänge, Brückenlänge |
| **T** | Teilstück, Set oder Zubehör: kein eigenständiges Gleis, oder schon über einen anderen Artikel abgedeckt. | meist nichts. Prüfen, ob OMRAIL Sets abbilden soll. |
| **K** | Kein Gleis: Antrieb, Gebäude oder Ähnliches. | nichts, gehört nicht in den Gleiskatalog |

Tomix 1750 (Bogen C605-10-WP) stand zunächst in dieser Liste und ist inzwischen nachgetragen. Ebenso wurden am 2026-12-22 alle **6 offenen Flexgleise (Grund F)** sowie **23 belegte G-/Q-Artikel** (insgesamt +29 Artikel + 1 Alias `20-875` → `20-007`) über 10 bestehende Kataloge nachgetragen.

---

## N – vorhandene Systeme

### Fleischmann N (`n-fleischmann`)

| Artikel | Excel | Grund |
|---|---|---|
| 22216 | Prellbock 2,1 cm | G: fleischmann.de nennt einen Prellbock-Bausatz zum Aufsetzen an beliebiger Stelle, ohne Länge |

### Fleischmann piccolo (`n-fleischmann-piccolo`)

> **Nachgetragen (2026-12-22):** `9158` (elektrische Dreiwegweiche, Geometrie wie `9157`), `9182`/`9183` (elektrische Bogenweichen R1/R2 45° mit leitendem Herzstück, Geometrie wie `9174`/`9175`, alle `ASSUMED`), `9150` (Hand-Drehscheibe, Brücke 165 mm, `ASSUMED`).

| Artikel | Excel | Grund |
|---|---|---|
| 9151 | Drehscheiben-Übergangsgleis 2,85 cm | Q: keine Maße beim Hersteller |
| 9119 | Flexgleis Zahnradbahn 22,2 cm | Q |
| 640000, 942101 | „Motor“ | K: Antrieb (640000 steht schon unter `accessories.turnoutDrive`) |

### Minitrix (`n-minitrix`)

> **Nachgetragen (2026-12-22):** `14940` (elektrische Dreiwegweiche 15°, 112,6 mm, R4) und `14949` (Hand-Dreiwegweiche), jeweils symmetrisch aus `14954`/`14955` abgeleitet (`ASSUMED`), sowie `66540` (elektrische Schiebebühne, `TRANSFERTABLE`, `CONFIRMED`).

| Artikel | Excel | Grund |
|---|---|---|
| 14959 | DKW 15° Hand | Q: kein Produkt auf trix.de |
| 14978 | DKW 30° Hand | Q: kein Produkt auf trix.de |
| 14964, 14965 | Weiche 15° li/re mit Antrieb | Q: kein Produkt auf trix.de |
| 66571 | Drehscheiben-Übergangsgleis 1,9 cm | T: Erweiterungssatz, schon als `66570.turntable.extensionArticle` erfasst |

### Kato Unitrack (`n-kato-unitrack`)

> **Nachgetragen (2026-12-22):** `20-435` (Doppelgleis-Fachwerkbrücke grün 248 mm, `CONFIRMED`), `20-605` (automatisches 3-Begriffs-Signalgleis 124 mm, `CONFIRMED`), Alias `20-875` → `20-007` (`externalRefs.replaces`).

| Artikel | Excel | Grund |
|---|---|---|
| 20-541 | Viaduktbogen R381/414 45° zweigleisig | Q: nicht auf katousa.com |
| 20-112 | Doppelgleisbogen R282/315 45° | Q: nicht auf katousa.com |
| 20-650A, 20-650SA, 20-650C, 20-651, 20-652A, 20-652B, 20-652-1A, 20-652-1B | Bahnübergänge, Schaltgleis 6,2 cm | Q: Varianten nicht auf katousa.com |
| 20-283B, 20-283FS, 20-283FSL, 20-283FSR, 20-283S | Teile der Drehscheibe 20-283 | D/T: Teilstücke der Drehscheibe, Geometrie nicht belegt |
| 20-871a, 20-871b | Teile aus Set V12 | T: Teilstücke eines Sets, nicht einzeln belegt |
| R381-10 | Bogen R381 10° | Q: keine Kato-Artikelnummer |
| 9153 | „Übergangsgleis Drehscheibe (Fleischmann)“ | T: gehört zu Fleischmann piccolo |
| 23-240 | Ringlokschuppen | K |

### Peco Code 80 / Code 55 (`n-peco-code80`, `n-peco-code55`)

> **Nachgetragen (2026-12-22):** `ST-43` (Ausgleichsgerade 22 mm, `ASSUMED`), `ST-47` (Halber Bogen R2 263,5 mm / 11,25°, `CONFIRMED`), `ST-44`/`ST-45` (Bogenweichen R2/R3, 22 mm Vorlauf + R3 22,5° / R2 33,75°, `ASSUMED`).

| Artikel | Excel | Grund |
|---|---|---|
| ST-20A, ST-20B, ST-21 | Bahnübergang 8,7 cm | Q: Geometrie nicht verifiziert (peco-uk.com sperrte damals automatische Abfragen) |
| SL-384, SL-385 | Entgleisungseinrichtung re/li | Q |
| NB-56F | Untersuchungsgrube 2,85 cm | Q |
| SL-394F, SL-390F | Kreuzung / DKW 10° | Q: ältere Insulfrog-Nummern, vermutlich durch die E-Varianten ersetzt |

NB-55 (Drehscheibe) wird beim Abgleich als fehlend gemeldet, weil das Excel sie unter Code 55 führt. Sie steht aber schon in `n-peco-code80`.

## Z – vorhandenes System

### Märklin Z (`z-maerklin`)

> **Nachgetragen (2026-12-22):** `89981` (Drehscheibe 132 mm, `externalRefs.replaces: "8998"`, `CONFIRMED`) und `89941` (Schiebebühne 220 × 220 mm, `TRANSFERTABLE`, `externalRefs.replaces: "8994"`, `ASSUMED`).

| Artikel | Excel | Grund |
|---|---|---|
| 8597 | Entkupplungsgleis 110 mm | Q: kein Produkt auf maerklin.de / marklin.com |
| 8598 | Trenngleis 110 mm | Q: nur eBay-Händler |
| 8599 | Schaltgleis 110 mm | Q |
| 8993 | „Kehrschleife 11 cm“ | T: Set aus 3 Trenngleisen 110 mm und 1 Gerade 25 mm. Die Einzel-Trenngleise haben keine eigene Herstellerseite. |
| 8997 | Drehscheiben-Übergangsgleis 1,9 cm | T: Erweiterungssatz mit 8 Randsegmenten, ohne Gleislänge |

---

## Neue Systeme – teilweise übernommen

### Tomix Fine Track / Wide Tram (`n-tomix-finetrack`)

> **Nachgetragen (2026-12-22):** `1240` (Y-Weiche N-PY280-15, `ASSUMED`), `1247` (doppelter Gleiswechsel N-PX280, 280 mm / 37 mm, `ASSUMED`), `1633` (Drehscheibe II N-AT212-15, Nachfolger `93552` in `externalRefs.successor`, `ASSUMED`) und `93543` (Hand-Drehscheibe T140-15, `ASSUMED`). `1261`/`1262` bleiben offen, da XTrackCAD sie fälschlich symmetrisch mit R541 modelliert (statt versetzt R541/R280).

| Artikel | Excel | Grund |
|---|---|---|
| 1261, 1262 | Dreiwegweiche N-PRL/PLR541/280-15 | G: versetzte Abzweige R541/R280, Versatz unbekannt (XTrackCAD weicht ab) |
| 1632 | Drehscheiben-Übergangsgleis 2,45 cm | T: Zubehör zu 1633 |
| 91045, 91045L, 91045R | Bogen und Übergangsbögen C1641-5-EM | T: nur als Set 91045 erhältlich, nicht einzeln belegt |
| 91036P | Untersuchungsgrube S175-PT | T: Teil von Set 91036 |
| 3027–3033, 3051–3053, 3221, 3222, 3226, 3237, 3238, 3241, 3247–3250, 3257, 3264–3267 | Brücken | T: teils ohne Gleis geliefert, Zuordnung zum Gleis nicht geprüft |
| 1071, 1072, 1075, 1076 | Viaduktgeraden HS140/280/99/158.5 | Q: alte Nummern, keine Produktseite |
| 1171–1174 | Viaduktbögen HC280/317/243/354-45 | Q: alte Nummern |
| 1127, 1143, 1144, 1145 | Bögen C317/243/354/391-15 | Q: alte Nummern |
| 1099B | Gerade S18.5 | Q: alte Nummer (S18.5-WP ist als 1738-S18.5 erfasst) |
| 1215, 1216 | Weiche N-PR/PL541-15 Hand | Q: alte Nummern |
| 1422 | Prellbock E mit LED | Q: alte Nummer |
| 1790, 1791 | Wide Tram S70-WT / S140-WT | Q: alte Nummern |
| 1799A, 1799B, 1799C | Wide Tram S47.5/S37/S18.5-WT aus Set 1799 | T: Beipack der Kreuzung 1799, Geometrie wie 1798-S47.5/S37/S18.5 (erfasst) |

### Rokuhan Z (`z-rokuhan`)

> **Nachgetragen (2026-12-22):** `R016` (Flexgleis 330 mm, `ASSUMED`), `R013`/`R029` (Prellböcke 42 mm, `CONFIRMED`), `R077` (elektrisches Entkupplungsgleis 55 mm, `CONFIRMED`), `R022`/`R023` (Weichen 55 mm, R127 / 26°, `CONFIRMED`), `R078`/`R082` (doppelter Gleiswechsel Classic/PC 220 mm, `ASSUMED`), `S037` (Digital-Drehscheibe 130 mm, `CONFIRMED`).

| Artikel | Excel | Grund |
|---|---|---|
| A035 | Drehscheiben-Übergangsgleis 2 cm | T: Zubehör zu S037 |
| R006, R007, R008, A013 | Weiche 110 mm 13°, Teile | Q: nur im Excel, nicht auf rokuhan.com |
| R020A, R022A, R023A, R026A, R027A, R034A, R035A, R039A, R040A, R055A, R056A, R057A, R058A, R068A, R069A | „A“-Passstücke der Weichen und Kreuzungen | T: Beipack zum Hauptartikel, kein eigener Artikel |

### Kato Unitram (`n-kato-unitram`)

> **Nachgetragen (2026-12-22):** `40-300` (Kreuzung 90° zweigleisig TW-X90, 62 mm, `CONFIRMED`). `40-101`/`40-102`/`40-210`/`40-211` bleiben offen (XTrackCAD nutzt dort 33 mm statt 25 mm Gleisabstand).

| Artikel | Excel | Grund |
|---|---|---|
| 40-101, 40-102 | Doppelgleisbogen TWR180 L/R 45° | G: nicht angegeben, welches Gleis R180 hat (XTrackCAD nutzt 33 mm statt 25 mm Abstand) |
| 40-210, 40-211 | Doppelweiche TWT180 L/R | G: wie oben |
| 40-010, 40-020, 40-021, 40-031 | Geraden TWS186/124, TWA124PC, TWS62 | Q: alte Nummern. Ersetzt durch 40-014/024/033 (erfasst) |

### Peco OO-9 (`oo9-peco`)

> **Nachgetragen (2026-12-22):** `SL-400` und `SL-404` (Flexgleise 914 mm, `minRadiusMm: 228`, `ASSUMED`), `SL-427` (Waggon-Drehscheibe Bausatz, 90°, `ASSUMED`). Alle offenen Artikel dieses Abschnitts sind damit erledigt.

### Peco H0n3 Code 70 (`h0n3-peco-code70`)

> **Nachgetragen (2026-12-22):** `SL-1500` (Flexgleis 914 mm, `minRadiusMm: 300`, `ASSUMED`). Alle offenen Artikel dieses Abschnitts sind damit erledigt.

### Roco H0e (`h0e-roco`)

> **Nachgetragen (2026-12-22):** `32200` (Flexgleis 730 mm, `minRadiusMm: 261.8`), `32201` (Feldbahn-Flexgleis 730 mm, `minRadiusMm: 194.6`), `32401`/`32403` (elektrische Feldbahn-Weichen 24°, 104,2 mm, R 194,6 mm); alle `ASSUMED`. Alle offenen Artikel dieses Abschnitts sind damit erledigt.

---

## Neue Systeme – nicht angelegt

Für diese Systeme fehlt jede Herstellerquelle mit Maßen (Grund Q für alle Artikel). Zum Nachholen braucht es einen historischen Herstellerkatalog oder ein Gleisplanheft.

### Arnold N (Gleissystem bis 1995, „HN“)

> **Inzwischen angelegt:** Als gemeinsamer Katalog [`data/tracks/n-arnold.omrail.json`](../../data/tracks/n-arnold.omrail.json) (36 Artikel: `HN80xx` mit `externalRefs.replaces` auf die klassischen `10xx–18xx`-Nummern, elektrische Alt-Varianten `1721`, `1746`, `1747`, `1749`, `1766`, `1767`, Prellbock `1810` sowie die Drehscheiben `6381`/`6388`). Offen bleiben nur `6381A`, Kontaktgleise und einzelne Spezial-Ausgleichssets.

8000, 8001, 8002 (Geraden 222/111/57,5 mm) · 8003 (Flexgleis) · 8004–8012 (Bögen R1–R4) · 8013, 8014 (Weichen) · 8015, 8016 (Bogenweichen 30°) · 8017 (DKW) · 8018 (Dreiwegweiche) · 8021, 8022, 8023 (Kreuzungen) · 8024 (Ausgleichsgleis) · 8025, 8026 (Trenngleise) · 8027, 8028 (Kontaktgleise) · 8031 (Entkupplungsgleis)

### Arnold N (ab 1995)

> **Inzwischen angelegt:** Siehe [`data/tracks/n-arnold.omrail.json`](../../data/tracks/n-arnold.omrail.json) (34 Artikel). Offen bleiben nur `6381`, `6388` (Drehscheiben, Grund D), `6381A`, Kontaktgleise (`1230` als `HN8028` / `1220` als `HN8027` teils zugeordnet) und das Ausgleichssortiment `1800`.

1010, 1020, 1030 (Geraden) · 1110 (Flexgleis) · 1200, 1210 (Trenngleise) · 1220, 1230 (Kontaktgleise) · 1260 (Entkupplungsgleis) · 1310, 1320, 1340, 1420, 1440, 1540, 1630, 1640 (Bögen R1–R4) · 1720L/R, 1721L/R (DKW) · 1741, 1742, 1746, 1747 (Weichen) · 1748, 1749 (Dreiwegweichen) · 1766 (Bogenweiche) · 1800A/B/C (Ausgleichsstücke) · 6381, 6388 (Drehscheibe, zusätzlich D) · 6381A (Übergangsgleis)

### Egger-Bahn H0e (1963–65 und 1965–67)

> **Inzwischen angelegt:** Alle 14 Artikel sind in [`data/tracks/h0e-egger.omrail.json`](../../data/tracks/h0e-egger.omrail.json) erfasst (1965–67-Nummern `3001–3700` mit `externalRefs.replaces` auf `301–308`; jeweils `ASSUMED`, da historische Sammlermaße und abgeleitete Weichengeometrie).

301-1, 301-2, 301-3, 3001, 3002, 3006 (Geraden) · 302-1, 302-2, 3101, 3102 (Bögen R139) · 303, 3003 (Anschlussgleise) · 304, 3004 (Trenngleise) · 305, 3005 (Prellböcke) · 306L/R, 306HL/HR, 3601L/R, 3602L/R, 3611L/R, 3612L/R (Weichen) · 307, 307H, 3700 (Entkupplungsgleise) · 308, 3008 (Kreuzungen)

### Bemo H0e

> **Inzwischen angelegt:** Alle 5 Artikel sind in [`data/tracks/h0e-bemo.omrail.json`](../../data/tracks/h0e-bemo.omrail.json) erfasst (`4002000`, `4006000`, `4007000`, `4010000`, `4011000`; jeweils `ASSUMED`, da Flex-Mindestradius und Zweiggleis-Verlängerung nicht veröffentlicht sind).

4002 (Flexgleis, zusätzlich F) · 4006, 4007, 4010, 4011 (Weichen)

### Shinohara Code 70 (H0e und H0n3)

> **Teilweise angelegt:** [`data/tracks/h0n3-shinohara-code70.omrail.json`](../../data/tracks/h0n3-shinohara-code70.omrail.json) (5 Artikel: `401`, `402`, `403`, `404`, `415`; jeweils `ASSUMED`). Offen bleiben `493` (#3-Y-Weiche, im Excel irrtümlich als Bogenweiche geführt) und die Kreuzungen `430–433` mangels belegter Länge/Geometrie (Grund **G**).
>
> **Korrektur zum Excel:** `D-1001R`, `D-1002L`, `D-1011R`, `D-1012L` sind **keine H0e-Weichen (9 mm)**, sondern **Shinohara Code 70 H0/H0n3 Dreischienen-Weichen #6 (Dual Gauge 16,5/10,5 mm)** ohne belegte Maßzeichnung (Grund **G**).

D-1001R, D-1002L, D-1011R, D-1012L (Weichen) · 401, 402, 403, 404 (Weichen #4/#6) · 493 (Bogenweiche #3) · 415 (Flexgleis, zusätzlich F) · 430, 431, 432, 433 (Kreuzungen 30–90°)

### Kato OO-9 (52-xxx)

> **Inzwischen angelegt:** Alle 4 hier genannten Artikel plus `52-250`, `52-300` und `52-301` sind in [`data/tracks/oo9-kato.omrail.json`](../../data/tracks/oo9-kato.omrail.json) (7 Artikel, `CONFIRMED`) erfasst.

52-120, 52-140, 52-141 (Geraden) · 52-220 (Bogen R183)

---

## Übernommen, aber unsicher (`certainty: ASSUMED`)

Diese Artikel sind im Katalog, ihr Verlauf innerhalb der Weiche ist aber angenähert. Sie lohnen eine zweite Prüfung, sobald eine Maßzeichnung auftaucht.

| Katalog | Artikel | Was angenommen ist |
|---|---|---|
| `z-rokuhan` | R026, R027, R057, R058 (Bogenweichen) | `R026`/`R027` in `3beaa6b` auf Parallelraster (`25 mm` Vorlauf + `R195 30°`) umgestellt (weiterhin `ASSUMED` bis zur Messung am Gleis); `R057`/`R058` weiter angenähert |
| `z-rokuhan` | R034, R035, R068, R069 (DKW) | Bogenverlauf der Zungen |
| `z-rokuhan` | R020 (Kreuzung) | Inzwischen im Katalog `CONFIRMED` (Länge `112,8 mm` bestätigt) |
| `n-tomix-finetrack` | 1278, 1279 (Bogenweichen CPR/CPL317/280-45) | Verlauf innerhalb der Weiche |
| `n-tomix-finetrack` | 1245, 1246 (DKW PXR/PXL140-15) | Radius der Weichenzungen |
| `oo9-peco` | ST-403 | Winkel 22,5° als halber Doppelbogen |
| `h0e-roco` | 32409, 32411 | Abzweig 15° gegenüber empfohlenem Gegenbogen 13,1° |
| `n-minitrix` | 14981, 14983 | Innenbogen angenähert wie Vorlage 14947/14948 |

> **Hinweis:** Diese Liste dokumentiert ausschließlich den Excel-Import vom 2026-12-20 (N / H0e / H0n3 / OO-9 / Z). Spätere H0-, H0m-, TT- und G-Kataloge (u. a. `h0-piko-a`, `h0-piko-a-bettung`, `h0m-tillig-bettung`, `h0-tillig-elite`, `tt-tillig-modellgleis`, `g-lgb`) führen eigene `ASSUMED`-Markierungen direkt am jeweiligen Artikel.
