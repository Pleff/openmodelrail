# Abgleich „Gleissysteme N H0e Z ChatGPT.xlsx“ mit dem OMRAIL-Gleiskatalog

Stand: 2026-12-20 · Quelle: `Gleissysteme N H0e Z ChatGPT.xlsx`, Blatt `TRACK_MASTER_ALL (2)` (1.021 Zeilen, 28 Systeme)

Grundsatz: Nur Werte, die mit einer Herstellerquelle belegt werden konnten, wurden eingetragen. Alles andere steht in diesem Bericht und wurde **nicht** geändert.

## 1. Ergebnis in Zahlen

| | Zeilen | eindeutige Artikel |
|---|---:|---:|
| Systeme, die es in OMRAIL schon gibt | 538 | 425 |
| – davon direkt per Artikelnummer gefunden | | 332 |
| – davon über `externalRefs` (WinTrack/WinRail-Nummern) gefunden | | 23 |
| – in OMRAIL nicht vorhanden | | 70 |
| Systeme, die es in OMRAIL noch nicht gibt | 483 | – |

**Neu eingetragen: 8 Gleise** (Abschnitt 4). **Korrigiert: nichts.** Bei keinem Artikel gab es einen geometrischen Widerspruch, für den die Recherche das Excel bestätigt hätte.

Zuordnung der Excel-Systeme:

| Excel | OMRAIL |
|---|---|
| N Fleischmann | `n-fleischmann` |
| N Fleischmann Piccolo | `n-fleischmann-piccolo` |
| N Kato Unitrack | `n-kato-unitrack` |
| N MiniTrix | `n-minitrix` |
| N MiniTrix Code 60 | `n-minitrix-beton` (Betonschwellen Code 60, alle 39 Artikel gefunden, keine Abweichung) |
| N Peco Setrack Code 80, N Peco Streamline Code 80 | `n-peco-code80` |
| N Peco Streamline Code 55 (Finescale) | `n-peco-code55` |
| Z Märklin | `z-maerklin` |

## 2. Validierung der vorhandenen Artikel

Verglichen wurden Radius, Winkel und Länge. Die Werte stammen aus dem Rohtext des Excel, weil die Spalten dort zum Teil verrutscht sind (Abschnitt 6).

Echte Abweichungen, recherchiert:

| Artikel | Excel | OMRAIL | Befund |
|---|---|---|---|
| Kato 20-320 Kreuzung 90° | 33 mm | 124 mm | Kato USA und Händler nennen 124 mm (X90): 33-mm-Kreuzungsstück plus mitgelieferte Anschlussgeraden. Das Excel nennt nur das Kreuzungsstück. **OMRAIL bleibt.** |
| Peco SL-E393F Kreuzung kurz 20° | 102,4 mm | 104 mm | Händlerangaben (Rails of Sheffield, Buffers): 104 mm, 20°. **OMRAIL bleibt.** |

Nur scheinbare Abweichungen, die sich aus der Modellierung erklären. Hier ist nichts zu tun:

- **Flexgleise** (22200, 22201, 9106, 14901, 14501, 21-000, SL-300/302/303, SL-300F/302F): In OMRAIL steht `lengthMm` = 200 als Planungs-Standardlänge. Die Stangenlänge steht in `flex.pieceLengthMm` und stimmt mit dem Excel überein.
- **Ausgleichsgleise** (9110, 14975, 8592): Das Excel nennt die Maximallänge, OMRAIL nennt die Grundlänge und den Bereich `adjustable`. Die Bereiche stimmen überein.
- **Kato-Doppelgleisbögen** (20-181/183/185/187, 20-182/184/186/188 L/R, 20-544, 20-545 L/R): Das Radienpaar ist identisch. Das Excel nennt den inneren Radius zuerst, OMRAIL den äußeren.

## 3. In OMRAIL gefundene Verweise, die nicht sicher stimmen (nicht geändert)

Diese Einträge widersprechen dem Excel oder dem Katalog selbst. Die Recherche konnte sie aber nicht entscheiden, deshalb bleiben sie unverändert:

1. **`n-fleischmann-piccolo:9116`** (Gleis mit Prellbock) trägt `externalRefs.wintrack/winrail = "9153"`. 9153 ist aber das Drehscheiben-Ergänzungsset (Excel; OMRAIL `9152C.turntable.extensionArticle = "9153"`; Händler). Vermutlich ein falscher Verweis. Wie WinTrack/WinRail ihre Artikel intern benennen, ließ sich nicht prüfen.
2. **`n-fleischmann-piccolo:9170`** hat `externalRefs.legacy = ["9172", "9168"]`. 9168 ist im selben Katalog aber ein eigener Artikel (Bogenweiche links, leitendes Herzstück).
3. **piccolo 9176 / 9177**: Im Excel ist 9176 die linke und 9177 die rechte Bogenweiche. In OMRAIL steht 9176 als WinRail-Verweis auf 9175 (rechts) und 9177 auf 9174 (links). fleischmann.de findet die beiden Nummern nicht mehr, eine Herstellerquelle fehlt.
4. **`n-peco-code55:SL-E390F`** (Doppelkreuzungsweiche) trägt `externalRefs.wintrack = "SL-E380F"` und `winrail = ["SL-380F", "SL-E380F"]`, das sind die Nummern der einfachen Kreuzungsweiche. Vermutlich ein Kopierfehler.

## 4. Neu eingetragen (mit Herstellerbeleg)

| Katalog | Artikel | Eintrag | Beleg |
|---|---|---|---|
| `z-maerklin` | 8529 | Schaltgleis gebogen R195 30° (`CONTACT`) | maerklin.de/…/8529 |
| `z-maerklin` | 8539 | Schaltgleis gebogen R220 30° (`CONTACT`) | maerklin.de/…/8539 |
| `z-maerklin` | 8991 | Prellbock zum Aufstecken, 15 mm | maerklin.de/…/8991 |
| `z-maerklin` | 8931 | Prellbock mit beleuchtetem Sperrsignal, 16 mm | maerklin.de/…/8931 |
| `n-minitrix` | 14981 | Bogenweiche links R3/R4, 30°, Handbetrieb (`drive: PREPARED`) | trix.de/…/14981 |
| `n-minitrix` | 14983 | Bogenweiche rechts R3/R4, 30°, Handbetrieb (`drive: PREPARED`) | trix.de/…/14983 |
| `n-kato-unitrack` | 20-530 | Viaduktbogen R348-45V | katousa.com, SKU 20-530 |
| `n-kato-unitrack` | 20-454 | Blechträgerbrücke S186T schwarz, 186 mm | katousa.com, SKU 20-454 |

Jeder Artikel hat einen eigenen Eintrag in `sources` (Produktseite, URL, Abrufdatum). Die Geometrie stammt jeweils von einem vorhandenen Artikel mit denselben Maßen (im `note` genannt). 14981/14983 sind `ASSUMED`, weil auch die Vorlage 14947/14948 einen angenäherten Innenbogen hat. Die Prellböcke sind wie `n-peco-code80:ST-8` als Endstück modelliert.

`npm run validate`: 0 Fehler, 0 Warnungen. `npm test`: 32/32 bestanden.

## 5. Nicht eingetragen: Artikel aus vorhandenen Systemen

### Keine Herstellerseite (mehr), nur Händler- oder Excel-Angaben

| Katalog | Artikel | Excel | Grund |
|---|---|---|---|
| Fleischmann N | 22216 | Prellbock 2,1 cm | fleischmann.de: „Prellbock (Bausatz)“, kann an beliebiger Stelle aufs Gleis gesetzt werden. **Keine Längenangabe.** Länge wäre erfunden. |
| piccolo | 9158 | Dreiwegweiche mit Antrieb | nicht auf fleischmann.de; OMRAIL hat 9157 |
| piccolo | 9182, 9183 | Bogenweiche 45° mit Antrieb | nicht auf fleischmann.de, Seitenzuordnung unklar (vgl. 9176/9177) |
| piccolo | 9151, 9153 | Drehscheiben-Übergangsgleis 28,5 / 34,5 mm | keine Maße beim Hersteller gefunden |
| piccolo | 9119 | Flexgleis Zahnradbahn 222 mm | nicht belegt |
| piccolo | 9150 | Drehscheibe Hand | keine Drehscheibenmaße gefunden |
| piccolo | 640000, 942101 | „Motor“ | Antrieb bzw. Zubehör, kein Gleis (640000 steht schon unter `accessories.turnoutDrive`) |
| Minitrix | 14959, 14978 | DKW 15° / 30° Hand | trix.de: kein Produkt |
| Minitrix | 14964, 14965 | Weiche 15° mit Antrieb | trix.de: kein Produkt |
| Minitrix | 14940, 14949 | Dreiwegweiche | trix.de: kein Produkt |
| Minitrix | 66540 | Schiebebühne | trix.de belegt Außenmaß 220 × 300 mm, 2 Zufahrts- und 6 Abstellgleise. Gleisabstand und Anschlussgeometrie fehlen, deshalb nicht modellierbar. |
| Minitrix | 66571 | „Übergangsgleis Drehscheibe 1,9 cm“ | trix.de: Erweiterungssatz mit 8 Gleisanschluss-Randsegmenten, schon als `66570.turntable.extensionArticle` erfasst. Keine Gleislänge. |
| Märklin Z | 8597, 8598, 8599 | Entkupplungs-, Trenn-, Schaltgleis 110 mm | maerklin.de und marklin.com: kein Produkt. 8598 laut eBay-Händlern Trenngleis 110 mm, das reicht nicht als Beleg. |
| Märklin Z | 8993 | „Kehrschleife 11 cm“ | maerklin.de: Garnitur aus 3 Trenngleisen 110 mm und 1 Gerade 25 mm. Ein Set, kein Einzelgleis; die Einzel-Trenngleise haben keine eigene Herstellerseite. |
| Märklin Z | 8997 | „Übergangsgleis Drehscheibe 1,9 cm“ | maerklin.de: Erweiterungssatz mit 8 Randsegmenten, werksseitig ausverkauft. Keine Gleislänge. |
| Märklin Z | 8998, 89981 | Drehscheibe Ø 13,2 cm | Brückenlänge, Teilung und Abgänge nicht belegt |
| Märklin Z | 8994, 89941 | Schiebebühne | nicht belegt |

### Peco (peco-uk.com sperrt automatische Abfragen mit HTTP 429)

ST-20, ST-21 (Bahnübergang), ST-43 (Gerade; im Excel widersprüchlich: 4,31 cm / 2,16 cm), ST-44, ST-45 (Bogenweichen; bei Peco gibt es nur ein Gleisplan-PDF, die Geometrie der Bogenweiche lässt sich daraus nicht sicher ablesen), ST-47 (Bogen 11,25° ohne Radius), SL-384, SL-385 (Entgleisungseinrichtung), NB-56F (Untersuchungsgrube), SL-394F, SL-390F (ältere Insulfrog-Nummern, vermutlich durch die E-Varianten ersetzt). NB-55 steht schon in `n-peco-code80`.

### Kato

Auf katousa.com nicht gefunden: 20-435 (laut Händler zweigleisige Fachwerkbrücke, nicht eingleisig wie im Excel), 20-541, 20-605 (Signalgleis 124 mm, laut Händler belegt, aber nicht bei Kato USA), 20-875 (laut Händler 248 mm Beton eingleisig; im Excel steht dieselbe Nummer als 24,8 cm), 20-112, 20-650/651/652-Varianten (Bahnübergänge), 20-283-Teile (Drehscheibe), 20-871a/b (Set V12), 23-240 (Ringlokschuppen, kein Gleis), „R381-10“ (keine Kato-Artikelnummer), „9153 (Fleischmann)“ (gehört zu piccolo).

## 6. Auffälligkeiten im Excel

- **Verrutschte Spalten:** Außer bei Märklin Z und Rokuhan steht die Artikelnummer in `_System2` und die Beschreibung in `_ArticleNo`; die Spalten ab `_System2` sind um eine Stelle verschoben. Die Artikelnummer ist am verlässlichsten im `RawText`.
- **Dubletten:** Die Kato-Unitrack-Zeilen sind fast alle doppelt (227 Zeilen, 114 Artikel). Bei den Doppelungen weicht `Length_1` teils ab, z. B. 20-435 mit 24,8 / 49,6 cm, 20-650C mit 6,2 / 49,6 cm und 20-871b mit 18,6 / 37,2 cm.
- **Fehlwerte:** `#VALUE!` (Minitrix 14573), `?` als Länge bei Weichen und Prellböcken, Weichen-`Length_1` als Summe von gerader und abzweigender Länge.
- **Zeichensatz:** Umlaute und Gradzeichen sind defekt (`�`).
- **Bogenlänge statt Sehne:** `Length_1` ist bei Bögen die Bogenlänge.

## 7. Systeme, die es in OMRAIL noch nicht gibt (483 Zeilen, nicht eingetragen)

| Spur | System | Zeilen |
|---|---|---:|
| N | Tomix Fine Track | 171 |
| N | Tomix Wide Tram Track | 15 |
| N | Arnold | 28 |
| N | Arnold-1995 | 42 |
| N | Roco | 39 |
| N | Kato Unitram | 18 |
| Z | Rokuhan | 86 |
| H0e | Egger-Bahn (1963–65 / 1965–67) | 33 |
| H0e | Roco | 10 |
| H0e | Bemo | 5 |
| H0e | Shinohara Code 70 | 4 |
| H0e | Kato Unitrack / Peco Setrack | 2 |
| H0n3 | Shinohara Code 70 | 10 |
| H0n3 | Peco Code 70 | 3 |
| OO-9 | Peco Code 80 / Setrack, Kato Unitrack | 17 |

### Nachtrag: Recherche der neuen Systeme (2026-12-20)

Die Systeme wurden einzeln anhand der Herstellerangaben (Produktseiten, Normblätter, Anleitungen) recherchiert. Aufgenommen wurde nur, was dort belegt ist; jeder Artikel verweist mit `src` auf seine Quelle. Werte, die aus einer maßstäblichen Herstellerzeichnung abgegriffen oder aus der Geometrie berechnet sind, tragen `MEASURED` bzw. `ASSUMED` und einen Hinweis im `note`.

| Neuer Katalog | Artikel | Quelle | Nicht aufgenommen |
|---|---|---|---|
| `z-rokuhan` | 57 | rokuhan.com Produktseiten und Anleitungen | siehe unten |
| `n-tomix-finetrack` (inkl. Wide Tram) | 124 | tomytec.co.jp Produktseiten, Namensschema und Gleisnorm (PDF) | siehe unten |
| `n-kato-unitram` | 6 | katomodels.com, katousa.com | Bögen, Weichen, Kreuzung |
| `oo9-peco` (OO-9/H0e) | 12 | peco-uk.com Produktseiten | Flexgleis, Drehscheibe, Prellbock |
| `h0n3-peco-code70` | 2 | peco-uk.com Produktseiten | Flexgleis SL-1500 |
| `h0e-roco` | 6 | roco.cc Produktseiten | Flexgleis, 24°-Weichen |

**Nicht als eigenes System angelegt:**

- **Roco N (39 Zeilen):** Das sind die Artikel 222xx des vorhandenen Katalogs `n-fleischmann` (Gleis ohne Bettung, früher Roco). Alle 39 Artikel sind dort schon vorhanden. Abweichung: Excel nennt für 22245 (Kreuzung 15°) 129,8 mm, fleischmann.de nennt 112,6 mm wie OMRAIL. **OMRAIL ist richtig, nichts geändert.**
- **Arnold / Arnold-1995 (70 Zeilen), Egger-Bahn (33), Bemo H0e 4002–4011 (5), Shinohara Code 70 H0e/H0n3 (14), Kato OO-9 52-xxx (4):** Für keinen dieser Artikel gibt es eine aktuelle Herstellerseite oder einen Herstellerkatalog mit Maßen. Die Werte stammen nur aus dem Excel, also wurden sie nicht übernommen.

**Rokuhan, nicht aufgenommen:**
- R022/R023 (55-mm-Weichen): ohne Winkel und Radius.
- R013/R029 (Prellböcke) und R077 (elektrisches Entkupplungsgleis): ohne Länge.
- R016 (Flexgleis 330 mm): kein Mindestradius angegeben.
- S037 (Drehscheibe): keine Geometrie.
- R078/R082 (Gleiswechsel): keine Geometrie.
- Nur im Excel, nicht auf rokuhan.com: R006, R007, R008, die „A“-Teilstücke, A013 und A035.

Rokuhan, als `ASSUMED` aufgenommen:
- Bogenweichen R026/R027/R057/R058 und DKW R034/R035/R068/R069: Radien, Winkel und Länge vom Hersteller; der Verlauf innerhalb der Weiche ist angenähert.
- Die Länge der Kreuzung R020 (112,8 mm) ist aus dem Gleisplan der Anleitung abgeleitet.

**Tomix:**
- Grundlage ist das offizielle Namensschema (`S140` = Gerade 140 mm, `C280-45` = Bogen R280 45°, `PR541-15` = Weiche rechts mit Abzweig R541 15°) zusammen mit der Gleisnorm.
- Die Prellbocklängen (112, 46, 40 und 80 mm) sind aus der maßstäblichen Gleisnorm abgegriffen, daher `MEASURED`. Sie stimmen mit dem Excel überein.
- Als `ASSUMED` aufgenommen:
  - Bogenweichen N-CPR/CPL317/280-45: Verlauf innerhalb der Weiche angenähert.
  - DKW N-PXR/PXL140-15: der Radius der Zungen ist nicht veröffentlicht.
- Nicht aufgenommen:
  - Y-Weiche N-PY280-15: kein Verlauf angegeben.
  - Dreiwegweichen 1261/1262: versetzte Abzweige R541/R280, Versatz unbekannt.
  - Gleiswechsel N-PX280.
  - Drehscheiben 1633, 93543 und 93552 sowie Zubehör 1632.
  - Brücken 30xx/32xx, die teils ohne Gleis geliefert werden.
  - Sets 91036 und 91045.
- Ohne Produktseite (alte Nummern): 1071–1076, 1099, 1127, 1143–1145, 1171–1174, 1215/1216, 1422, 1790/1791.
- Doppelgleis-Geraden und -Bögen (DS/DC) sind mit Gleisabstand 37 mm als `OTHER` mit vier Anschlüssen modelliert.
- Nachgetragen: 1750 (Bogen C605-10-WP, R605 10° ohne Überhöhung, Packung mit A- und B-Bögen und S70-WP).

**Kato Unitram:**
- Die Excel-Nummern 40-010/020/021/031/101/102/210/211/300 stehen auf keiner Herstellerseite mehr. Aufgenommen sind die aktuellen Gleisplatten 40-014/024/033 und ihre E-Ausführungen: zweigleisig, Gleisabstand 25 mm.
- Bogen „R180mm-45°“ (40-103/104) und Weichen R180 (40-212/213): Es ist nicht angegeben, welches der beiden Gleise R180 hat. Nicht aufgenommen.

**Peco:**
- ST-403 ist `ASSUMED`: Der Radius ist derselbe wie bei ST-412 (Nr. 1, 9 Zoll). Der Winkel von 22,5° als halber Double-Bogen steht nicht auf der Produktseite.
- Die H0n3-Weichen heißen richtig SL-U1551/SL-U1552 (Unifrog), nicht SL-1551/1552 wie im Excel.
- Flexgleise SL-400, SL-404 und SL-1500: Peco nennt keinen Mindestradius, daher kein Eintrag (das Schema verlangt `flex.minRadiusMm`).

**Roco H0e:**
- Die Weichen 32409/32411 sind `ASSUMED`. Roco nennt 15° und R493, empfiehlt als Gegenbogen aber 32205 mit 13,1°. Der genaue Abzweigverlauf ist damit nicht gesichert.
- 32401/32403 (24°), 32201 und das Flexgleis 32200 (kein Mindestradius) wurden nicht aufgenommen.
- Excel-Fehler: 32202 ist laut Roco 134,4 mm lang, nicht 134,3 mm.

## 8. Hinweis zum Export aus railplanner

> Überholt: Der Exporter schreibt nur noch Fahrzeugkataloge. Gleiskataloge werden hier in `data/tracks` gepflegt.

`n-minitrix` und `n-kato-unitrack` werden von `tools/export-railplanner/ExportFromRailplanner.java` aus railplanner erzeugt. Ein erneuter Export würde die hier eingetragenen Artikel 14981, 14983, 20-530 und 20-454 überschreiben, solange sie nicht auch im railplanner-Katalog stehen. `z-maerklin` gehört nicht zum Export.
