# RFC: Mehrspurige Anlagen (Multi-Gauge) & Mehrschienengleise (Dreischienen-/Vierschienengleis)

- **Status:** Umgesetzt (Phasen 1–3 abgeschlossen; abwärtskompatibel zu v0.1.0)
- **Bezug:** `spec/v0.1/common.schema.json`, `spec/v0.1/track-system.schema.json`, `spec/v0.1/compatibility.schema.json`, `spec/v0.1/layout.schema.json`, `spec/v0.1/vehicle-catalog.schema.json`, `spec/v0.1/prototype-catalog.schema.json`, `tools/validate/src/validate.ts`
- **Abgrenzung:** Ein **Dreischienengleis** (Dual-Gauge mit gemeinsamer Fahrschiene, z. B. H0/H0m oder H0/H0e) ist technisch strikt vom **Dreileiter-Wechselstromsystem (`3L-AC`)** (Märklin Mittelleiter/Punktkontakte für *eine* Spurweite) zu trennen. Dieses RFC verwendet daher konsequent den Begriff `SHARED_RAIL` statt `THREE_RAIL`.

## Anlass

Im Modellbahnbau treten drei reale Szenarien auf, die über eine einzelne Spurweite je Anlage oder je Gleiskatalog hinausgehen:

1. **Mehrere Spurweiten im selben Maßstab auf einer Anlage:** Z. B. H0 (`16,5 mm`), H0m (`12,0 mm`), H0e (`9,0 mm`), H0n3 (`10,5 mm`) oder H0f (`6,5 mm`) in 1:87. Die Netze liegen im selben Plan nebeneinander (z. B. Übergabebahnhof), dürfen aber an Gleisverbindungen nicht direkt zusammengesteckt werden.
2. **Maßstabsübergreifende Gleisnutzung bei gleicher Spurweite:** Z. B. `oo9-peco` (`OO`, 1:76,2) und `h0e-roco` (`H0`, 1:87) – beide nutzen `9,0 mm` Spurweite und sind physisch kombinierbar.
3. **Echte Mehrschienengleise (2 Spurweiten je Gleiskörper):**
   - **Dreischienengleis (`SHARED_RAIL`):** Zwei Spurweiten teilen sich eine gemeinsame linke oder rechte Fahrschiene (z. B. Tillig/Bemo H0/H0m mit `16,5 mm` + `12,0 mm` oder H0/H0e mit `16,5 mm` + `9,0 mm`).
   - **Vierschienengleis (`SEPARATE_RAILS`):** Zwei konzentrische Spurweiten mit getrennten Schienenpaaren (Versatz `0 mm`), z. B. H0/H0m oder H0/H0e mit verschlungenen Gleisen oder Brückenabschnitten.
   - **Sonderformen:** Schienenwechsel (Seitenwechsel der gemeinsamen Schiene), Ausfädelungen (ohne bewegliche Weichenzunge), Dreischienenweichen (mit beweglichen Zungen), sowie Spurweiten-Kreuzungen (z. B. H0 × H0e).

---

## Ist-Zustand & Lücken in v0.1

Bereits vorhanden in v0.1:
- `track-system.schema.json` trennt Maßstab (`scale`, `scaleRatio`) und Spurweite (`gaugeMm`).
- Schmalspur- und Crossover-Kataloge existieren bereits im Repository: `data/tracks/h0e-roco.omrail.json` (`H0`, `1:87`, `9 mm`), `data/tracks/h0n3-peco-code70.omrail.json` (`H0`, `1:87`, `10,5 mm`) und `data/tracks/oo9-peco.omrail.json` (`OO`, `1:76,2`, `9 mm`).
- `compatibility.schema.json` kennt bereits den Grund `"GAUGE"` für `INCOMPATIBLE`-Paare (allerdings sind `h0e-roco` und `h0n3-peco-code70` noch nicht in `data/tracks/h0-compatibility.omrail.json` gepflegt).

Konkrete Lücken in v0.1:

1. **Kein `gaugeMm` auf `trackItem`, `port` oder `path`:** Weder Mehrschienengleise noch Spurweiten-Kreuzungen noch andersspurige `customTracks` innerhalb eines Layouts lassen sich abbilden.
2. **Layout-Root ist einspurig:** `layout.schema.json` kennt nur ein einzelnes Pflichtfeld `gaugeMm` und ein einzelnes `powerSystem`. In der Praxis werden z. B. H0 `3L-AC` (Hauptbahn) und H0e/H0m `2L-DC` (Schmalspur) in derselben Anlage betrieben.
3. **Fehlende Verbindungsprüfung im Validator:** `checkLayout()` in `tools/validate/src/validate.ts` prüft bei `connections[]` Portexistenz, Höhen- und Geometrietoleranz, jedoch nicht die Spurweite oder Katalog-Kompatibilität. Eine Verbindung zwischen H0 (`16,5 mm`) und H0e (`9,0 mm`) wird derzeit fehlerfrei akzeptiert.
4. **Mittellinien-Versatz & Seitenlage beim Dreischienengleis:** Ohne explizite Geometrie für die versetzte Schmalspur-Mittellinie lassen sich 180°-Verdrehungen beim Zusammenbau (gemeinsame Schiene links vs. rechts) weder verhindern noch erkennen.
5. **Flexgleis-Override erlaubt nur einen Pfad:** `resolvePlacedTrackGeometry()` bricht bei `placedTrack.segments` auf Mehrschienengleisen (≥ 2 Pfade) mit `E_AMBIGUOUS_SEGMENTS_OVERRIDE` ab – gebogene Dreischienen-Flexgleise sind damit blockiert.
6. **Elektrik & Trennstellen für 3 Schienen / gemischte Stromsysteme:** `digital.isolations` kennt nur `SINGLE`/`BOTH` und `LEFT`/`RIGHT` für ein Zweischienen-Paar. Gemischte Stromsysteme innerhalb eines Gleiskörpers (z. B. `3L-AC` + `2L-DC`) lassen sich pro Pfad/Port nicht kennzeichnen.
7. **Spurweiten-Bezeichnungen & Vorbild-Spurweite:** `scaleCode` in `common.schema.json` enthält nur Nenngrößen (`H0`, `OO`, `N`, …), keine Schmalspurkürzel (`H0e`, `H0m`, `H0n3`, `H0/H0m`). Zudem fehlt ein optionales `gaugeMm` im `prototype-catalog`.

---

## Architekturprinzipien & Kernentscheidung

### Verworfene Alternative A: Komposit-Port mit `gaugesMm[]` + `commonRailSide`

Ein einzelner Port pro physischem Gleisende mit z. B. `gaugesMm: [16.5, 12.0]` und `commonRailSide: "LEFT"` erscheint zunächst kompakt, bricht jedoch zentrale Prinzipien von OpenModelRail:
- **Implizite Geometrieberechnung im Konsumenten:** Jeder Planer, 3D-Viewer und Konverter müsste den seitlichen Versatz, unterschiedliche Bogenradien (`R` vs. `R ± Δ`) und Übergangsgeometrien selbst berechnen.
- **Scheitert an realen Elementen:** Bei Schienenwechseln (Seitenwechsel der gemeinsamen Schiene), Ausfädelungen, Dreischienenweichen und Bogenstücken genügt ein statisches `commonRailSide`-Flag nicht.
- **Mehrdeutiges `offsetMm`:** `heightPoints`, `digital.blocks[].sections`, `signals` und `stoppingPoints` benötigen exakte Pfadlängen pro Spurweite; ein einziger Referenzpfad bildet den Längenunterschied im Bogen nicht korrekt ab.

### Empfohlenes Modell: Per-Port / Per-Path `gaugeMm` + optionales `jointId`

Jede Spurweite eines Mehrschienengleises erhält **eigene kanonische `ports`** (an ihrer exakten Mittellinie!) und **eigene `paths`**, jeweils mit optionalem `gaugeMm`. Ports, die am selben physischen Gleisende sitzen, teilen sich ein optionales `jointId`.

**Fallback-Kette für die effektive Spurweite:**
- Port: `port.gaugeMm` → `trackItem.gaugeMm` → `track-system.gaugeMm` → `layout.gaugeMm`
- Pfad: `path.gaugeMm` → `trackItem.gaugeMm` → `track-system.gaugeMm` → `layout.gaugeMm`

*(Analog gilt für `powerSystem`: `port/path.powerSystem` → `trackItem.powerSystem` → `track-system.powerSystem` → `layout.powerSystem`.)*

**Die 5 entscheidenden Vorteile:**

1. **100 % abwärtskompatibel:** Bestehende einspurige Kataloge und Layouts bleiben ohne jede Änderung gültig.
2. **Automatische Erkennung verdrehter Dreischienengleise:** Da `a_n` und `b_n` auf ihrer exakten versetzten Mittellinie liegen, erkennt die bestehende Snapping- und Drift-Prüfung (`W_PORT_POSITION_DRIFT`) eine 180°-Fehlorientierung automatisch als Positionsversatz von `G_w - G_n` (`4,5 mm` bei H0/H0m, `7,5 mm` bei H0/H0e).
3. **Alle Sonderformen ohne Sonderlogik:** Gerade, Bogen (unterschiedliche Radien), Schienenwechsel (S-Kurve nur für die Schmalspur), Ausfädelung (ohne Weichenzunge), Dreischienenweiche (über `geometry.states[].activePaths`), Vierschienengleis (koaxiale Ports mit gleicher `jointId`, `offset = 0`) sowie Spurweiten-Kreuzung (H0 × H0e) nutzen exakt dasselbe Datenmodell.
4. **Saubere Trennung von Routing und Kollisionsschutz:** Topologie und Zug-Routing über `connections[]` sind strikt spurweitenrein (ein Port verbindet immer genau eine Spurweite), während `digital.blocks[].trackIds` über die gemeinsame `trackId` automatisch eine Doppelbelegung desselben Dreischienengleises durch Regel- und Schmalspur verhindert.
5. **Kompatibilität nach `gaugeMm`, nicht nach `scale`:** Dadurch bleibt `oo9-peco` (`OO`, `9 mm`) mit `h0e-roco` (`H0`, `9 mm`) zulässig, während `h0-roco-line` (`H0`, `16,5 mm`) und `h0e-roco` (`H0`, `9 mm`) abgewiesen werden.

---

## Geometrie-Konvention für Mehrschienengleise

In lokalen Gleiskoordinaten (`+x` von `a` nach `b`, `+y` links von `a` aus gesehen):

- Die **primäre (breiteste) Spurweite** `G_w` liegt auf der Referenz-Mittellinie (`y = 0`).
- Eine **schmalere Spurweite** `G_n` erhält den Mittellinien-Versatz:
  - **Gemeinsame Schiene links (`+y`):** `y_n = +(G_w - G_n) / 2`
    - H0/H0m (`16,5` / `12,0 mm`): `y_n = +2,25 mm`
    - H0/H0n3 (`16,5` / `10,5 mm`): `y_n = +3,00 mm`
    - H0/H0e (`16,5` / `9,0 mm`): `y_n = +3,75 mm`
  - **Gemeinsame Schiene rechts (`-y`):** `y_n = -(G_w - G_n) / 2`
  - **Vierschienengleis (`SEPARATE_RAILS`, konzentrisch):** `y_n = 0 mm`

**Prüfung der Schienenkanten (Beispiel H0/H0m, gemeinsame Schiene links):**
- H0-Fahrschienen: `y = +G_w/2 = +8,25 mm` und `y = -G_w/2 = -8,25 mm`
- H0m-Fahrschienen: `y = y_n + G_n/2 = 2,25 + 6,00 = +8,25 mm` *(deckungsgleich!)* und `y = y_n - G_n/2 = 2,25 - 6,00 = -3,75 mm`

Es entstehen exakt drei physische Fahrschienen ohne doppelte Schienenlinie beim Rendern.

---

## Vorgeschlagene Schema-Erweiterungen

Alle neuen Felder sind **optional** und damit vollständig abwärtskompatibel zu v0.1.0.

### 1. `spec/v0.1/common.schema.json`

- **`port`:**
  - `gaugeMm` (`number`, `exclusiveMinimum: 0`): Spurweite an diesem Port in mm. Fehlt das Feld, greift die Fallback-Kette.
  - `jointId` (`string`, `minLength: 1`): Gemeinsame logische Kennung für alle Ports am selben physischen Gleisende (z. B. `"a"` für `a` und `a_n`).
  - `powerSystem` (`$ref #/$defs/powerSystem`): Optionales Stromsystem dieses Ports (nur nötig, wenn innerhalb eines Gleises unterschiedliche Systeme vorliegen).
- **`path`:**
  - `gaugeMm` (`number`, `exclusiveMinimum: 0`): Spurweite des befahrbaren Pfads in mm.
  - `powerSystem` (`$ref #/$defs/powerSystem`): Optionales Stromsystem des Pfads.
- **`scaleCode` vs. `gaugeDesignation`:**
  - Empfehlung: `scaleCode` bleibt stabil auf den Maßstabsfamilien (`"Z"`, `"N"`, `"TT"`, `"H0"`, `"HO"`, `"OO"`, `"S"`, `"0"`, `"O"`, `"1"`, `"G"`, `"IIm"`, `"OTHER"`), statt für jede Schmalspur-Kombination zu wachsen.
  - Für Anzeige, Suche und Filterung (z. B. `"H0e"`, `"H0m"`, `"H0n3"`, `"H0/H0m"`, `"H0/H0e"`, `"OO-9"`) wird ein optionales Feld `gaugeDesignation` (`string`) auf Katalog- und Layout-Ebene eingeführt.

### 2. `spec/v0.1/track-system.schema.json`

- **Root (`track-system`):**
  - `gaugeMm` bleibt Pflichtfeld und bezeichnet die **primäre (bei Mehrschienengleisen breiteste)** Spurweite.
  - `additionalGaugesMm` (`array` of `number > 0`, `uniqueItems: true`): Optionale weitere Spurweiten des Katalogs (z. B. `[12.0]` bei H0/H0m).
  - `gaugeDesignation` (`string`, `minLength: 1`): Optionale NEM-010-/NMRA-Kurzbezeichnung (z. B. `"H0e"`, `"H0m"`, `"H0/H0m"`).
- **`trackItem`:**
  - `gaugeMm` (`number`, `exclusiveMinimum: 0`): Spurweiten-Override auf Artikelebene (insb. für `customTracks` in Layouts oder gemischte Kataloge).
  - `powerSystem` (`$ref common.schema.json#/$defs/powerSystem`): Optionaler Stromsystem-Override auf Artikelebene.
  - `multiGauge` (`object`, `additionalProperties: false`, optional):
    - `gaugesMm` (`array` of `number > 0`, `minItems: 2`, `uniqueItems: true`): Alle auf diesem Gleisstück geführten Spurweiten.
    - `railConfig` (`enum: ["SHARED_RAIL", "SEPARATE_RAILS"]`): `SHARED_RAIL` für Dreischienengleis (gemeinsame Fahrschiene), `SEPARATE_RAILS` für Vierschienengleis oder Kreuzungen. *(Bewusst **nicht** `"THREE_RAIL"`, um Verwechslungen mit Märklin `3L-AC` auszuschließen.)*

### 3. `spec/v0.1/compatibility.schema.json`

- **`pairs[]`:**
  - `gaugeMm` (`number`, `exclusiveMinimum: 0`): Optionaler Spurweiten-Filter für ein Kompatibilitätspaar. Damit kann ein Mehrschienengleis-Katalog (z. B. `h0-h0m-tillig-elite`) getrennt deklarieren, dass er auf `16,5 mm` mit `h0-tillig-elite` und auf `12,0 mm` mit `h0m-bemo` kompatibel ist.
  - Die Eindeutigkeitsprüfung im Validator erweitert den Schlüssel von `sort(systemA, systemB)` auf `sort(systemA, systemB) + "|" + (gaugeMm ?? "*")`.

### 4. `spec/v0.1/layout.schema.json`

- **Root (`layout`):**
  - `gaugeMm` und `powerSystem` bleiben die primären Angaben der Anlage.
  - `additionalGaugesMm` (`array` of `number > 0`, `uniqueItems: true`): Deklariert zusätzliche Spurweiten, die im Layout verwendet werden (z. B. `[12.0]` oder `[9.0]`).
- **`placedTrack`:**
  - `pathSegments` (`object` mapping `pathId` → `segment[]`): Optionaler Geometrie-Override **je Pfad** für gebogene/flexible Mehrschienengleise (z. B. Dreischienen-Flexgleis). Gegenseitig ausschließend mit `segments`.
- **`digital.isolations` (Abbildung von 3 Schienen):**
  - Trennstellen sind an `connections`-Endpaare (`a`, `b`) gebunden.
  - **Nicht-gemeinsame Schiene trennen:** Isolation nur an der Verbindung des betroffenen Spurweiten-Paars (`a`/`b` oder `a_n`/`b_n`) mit `rails: "SINGLE"` und passender `railSide`.
  - **Gemeinsame Schiene trennen:** Je eine Isolation mit identischer `railSide` an beiden Verbindungen derselben `jointId` (beide Spurweiten teilen diese Fahrschiene elektrisch).
  - **Vollständige Trennung (Booster-Grenze):** `rails: "BOTH"` an beiden Verbindungen der `jointId`.
- **`digital.blocks` (Belegtmeldeblöcke & Kollisionsschutz):**
  - Über `trackIds` belegt ein Zug automatisch den gesamten physischen Gleiskörper – unabhängig davon, ob er auf Regel- oder Schmalspur fährt (Kollisions-/Flankenschutz).
  - Für getrennte Melder je Spurweite auf demselben Gleisstück stehen bereits `sections[]` mit explizitem `pathId` zur Verfügung.

### 5. `spec/v0.1/prototype-catalog.schema.json` & `spec/v0.1/vehicle-catalog.schema.json`

- **`prototypeItem` (`prototype-catalog`):**
  - `gaugeMm` (`number`, `exclusiveMinimum: 0`): Optionale **Vorbild**-Spurweite in mm (z. B. `1435` Normalspur, `1000` Meterspur, `750` / `760` Schmalspur, `914` 3-Fuß-Spur).
- **`vehicleArticle` / `vehicleUnit` (`vehicle-catalog`):**
  - `gaugeMm` (`number`, `exclusiveMinimum: 0`): Optionaler Modell-Spurweiten-Override für gemischte Kataloge (Fallback: Katalog-`gaugeMm`).
- **Bewusstes Non-Goal für v0.1.x / v0.2:** Der **Rollwagen-/Rollbock-Verkehr** (Regelspurwagen werden auf Schmalspur-Rollwagen befördert) erfordert eine Parent-Child-Verladung zwischen Fahrzeugen unterschiedlicher Spurweite und wird in diesem RFC ausdrücklich nicht abgedeckt.

---

## Konkrete, mathematisch exakte JSON-Beispiele

*(Hinweis: Alle Beispiele nutzen normale ```` ```json ````-Blöcke, weil diese Felder Entwurf sind und noch nicht im Live-Schema v0.1 stehen.)*

### Beispiel 1: Dreischienengleis Gerade 166 mm (H0 `16,5 mm` + H0m `12,0 mm`, gemeinsame Schiene links/+y)

```json
{
  "id": "demo-dual:dg-s166",
  "article": "dg-s166",
  "name": "Dreischienengleis Gerade 166 mm (H0/H0m)",
  "kind": "STRAIGHT",
  "multiGauge": {
    "gaugesMm": [16.5, 12.0],
    "railConfig": "SHARED_RAIL"
  },
  "parametric": {
    "lengthMm": 166
  },
  "geometry": {
    "ports": [
      { "id": "a",   "jointId": "a", "x": 0,   "y": 0,    "headingDeg": 180, "gaugeMm": 16.5 },
      { "id": "a_n", "jointId": "a", "x": 0,   "y": 2.25, "headingDeg": 180, "gaugeMm": 12.0 },
      { "id": "b",   "jointId": "b", "x": 166, "y": 0,    "headingDeg": 0,   "gaugeMm": 16.5 },
      { "id": "b_n", "jointId": "b", "x": 166, "y": 2.25, "headingDeg": 0,   "gaugeMm": 12.0 }
    ],
    "paths": [
      {
        "id": "p0",
        "from": "a",
        "to": "b",
        "gaugeMm": 16.5,
        "lengthMm": 166,
        "segments": [
          { "type": "line", "start": { "x": 0, "y": 0 }, "end": { "x": 166, "y": 0 } }
        ]
      },
      {
        "id": "p1",
        "from": "a_n",
        "to": "b_n",
        "gaugeMm": 12.0,
        "lengthMm": 166,
        "segments": [
          { "type": "line", "start": { "x": 0, "y": 2.25 }, "end": { "x": 166, "y": 2.25 } }
        ]
      }
    ]
  }
}
```

### Beispiel 2: Dreischienengleis Bogen 30° (H0 R=425 mm + H0m R=422,75 mm)

Beide Bögen teilen den Kreismittelpunkt `(0, 425)` und die gemeinsame innere Fahrschiene (`+y`). Dadurch ergeben sich unterschiedliche Bogenlängen (`222,53 mm` vs. `221,35 mm`):

```json
{
  "id": "demo-dual:dg-r425-30",
  "article": "dg-r425-30",
  "name": "Dreischienengleis Bogen R425 / 30° (H0/H0m)",
  "kind": "CURVE",
  "multiGauge": {
    "gaugesMm": [16.5, 12.0],
    "railConfig": "SHARED_RAIL"
  },
  "parametric": {
    "radiusMm": 425,
    "angleDeg": 30
  },
  "geometry": {
    "ports": [
      { "id": "a",   "jointId": "a", "x": 0,       "y": 0,         "headingDeg": 180, "gaugeMm": 16.5 },
      { "id": "a_n", "jointId": "a", "x": 0,       "y": 2.25,      "headingDeg": 180, "gaugeMm": 12.0 },
      { "id": "b",   "jointId": "b", "x": 212.5,   "y": 56.939203, "headingDeg": 30,  "gaugeMm": 16.5 },
      { "id": "b_n", "jointId": "b", "x": 211.375, "y": 58.887761, "headingDeg": 30,  "gaugeMm": 12.0 }
    ],
    "paths": [
      {
        "id": "p0",
        "from": "a",
        "to": "b",
        "gaugeMm": 16.5,
        "lengthMm": 222.52948,
        "segments": [
          { "type": "arc", "center": { "x": 0, "y": 425 }, "radiusMm": 425, "startDeg": -90, "sweepDeg": 30 }
        ]
      },
      {
        "id": "p1",
        "from": "a_n",
        "to": "b_n",
        "gaugeMm": 12.0,
        "lengthMm": 221.351382,
        "segments": [
          { "type": "arc", "center": { "x": 0, "y": 425 }, "radiusMm": 422.75, "startDeg": -90, "sweepDeg": 30 }
        ]
      }
    ]
  }
}
```

### Beispiel 3: Ausfädelung H0/H0m → H0 gerade + H0m Abzweig 15° (ohne Weichenzunge)

Eine Ausfädelung besitzt keine bewegliche Zunge und daher keine `geometry.states`. Regelspur fährt gerade (`a → b`), Schmalspur fädelt links (`a_n → c`, `R=600 mm`, `15°`) aus:

```json
{
  "id": "demo-dual:dg-split-l",
  "article": "dg-split-l",
  "name": "Ausfädelung H0/H0m links 15°",
  "kind": "OTHER",
  "hand": "LEFT",
  "multiGauge": {
    "gaugesMm": [16.5, 12.0],
    "railConfig": "SHARED_RAIL"
  },
  "parametric": {
    "lengthMm": 228,
    "radiusMm": 600,
    "angleDeg": 15
  },
  "geometry": {
    "ports": [
      { "id": "a",   "jointId": "a", "x": 0,          "y": 0,         "headingDeg": 180, "gaugeMm": 16.5 },
      { "id": "a_n", "jointId": "a", "x": 0,          "y": 2.25,      "headingDeg": 180, "gaugeMm": 12.0 },
      { "id": "b",                   "x": 228,        "y": 0,         "headingDeg": 0,   "gaugeMm": 16.5 },
      { "id": "c",                   "x": 155.291427, "y": 22.694504, "headingDeg": 15,  "gaugeMm": 12.0 }
    ],
    "paths": [
      {
        "id": "p0",
        "from": "a",
        "to": "b",
        "gaugeMm": 16.5,
        "lengthMm": 228,
        "segments": [
          { "type": "line", "start": { "x": 0, "y": 0 }, "end": { "x": 228, "y": 0 } }
        ]
      },
      {
        "id": "p1",
        "from": "a_n",
        "to": "c",
        "gaugeMm": 12.0,
        "lengthMm": 157.079633,
        "segments": [
          { "type": "arc", "center": { "x": 0, "y": 602.25 }, "radiusMm": 600, "startDeg": -90, "sweepDeg": 15 }
        ]
      }
    ]
  }
}
```

### Beispiel 4: Kreuzung H0 (`16,5 mm`) × H0e (`9,0 mm`) (90°, 100 mm × 100 mm)

```json
{
  "id": "demo-dual:x-h0-h0e-90",
  "article": "x-h0-h0e-90",
  "name": "Kreuzung 90° H0 / H0e (100 × 100 mm)",
  "kind": "CROSSING",
  "multiGauge": {
    "gaugesMm": [16.5, 9.0],
    "railConfig": "SEPARATE_RAILS"
  },
  "parametric": {
    "lengthMm": 100,
    "angleDeg": 90
  },
  "geometry": {
    "ports": [
      { "id": "a", "x": -50, "y": 0,   "headingDeg": 180, "gaugeMm": 16.5 },
      { "id": "b", "x": 50,  "y": 0,   "headingDeg": 0,   "gaugeMm": 16.5 },
      { "id": "c", "x": 0,   "y": -50, "headingDeg": 270, "gaugeMm": 9.0 },
      { "id": "d", "x": 0,   "y": 50,  "headingDeg": 90,  "gaugeMm": 9.0 }
    ],
    "paths": [
      {
        "id": "p0",
        "from": "a",
        "to": "b",
        "gaugeMm": 16.5,
        "lengthMm": 100,
        "segments": [
          { "type": "line", "start": { "x": -50, "y": 0 }, "end": { "x": 50, "y": 0 } }
        ]
      },
      {
        "id": "p1",
        "from": "c",
        "to": "d",
        "gaugeMm": 9.0,
        "lengthMm": 100,
        "segments": [
          { "type": "line", "start": { "x": 0, "y": -50 }, "end": { "x": 0, "y": 50 } }
        ]
      }
    ]
  }
}
```

### Beispiel 5: Multi-Gauge-Layout-Auszug (H0 `3L-AC` + H0m `2L-DC` + Dreischienen-Flexgleis)

Zeigt `additionalGaugesMm`, ein gebogenes Dreischienen-Flexgleis via `pathSegments`, zwei spurweitenreine `connections` am Dual-Gauge-Stoß und einen gemeinsamen Belegtmeldeblock (`trackIds`):

```json
{
  "omrail": "0.2.0",
  "kind": "layout",
  "id": "demo-h0-h0m",
  "name": "Übergabebahnhof H0 / H0m",
  "lang": "de",
  "scale": "H0",
  "scaleRatio": 87,
  "gaugeMm": 16.5,
  "additionalGaugesMm": [12.0],
  "powerSystem": "3L-AC",
  "profiles": {
    "required": ["topology"],
    "optional": ["digital"]
  },
  "tracks": [
    {
      "id": "t1",
      "trackRef": "demo-dual:dg-s166",
      "pose": { "x": 0, "y": 0, "headingDeg": 0 }
    },
    {
      "id": "t2",
      "trackRef": "demo-dual:dg-flex",
      "pose": { "x": 166, "y": 0, "headingDeg": 0 },
      "pathSegments": {
        "p0": [
          { "type": "arc", "center": { "x": 0, "y": 500 }, "radiusMm": 500, "startDeg": -90, "sweepDeg": 15 }
        ],
        "p1": [
          { "type": "arc", "center": { "x": 0, "y": 500 }, "radiusMm": 497.75, "startDeg": -90, "sweepDeg": 15 }
        ]
      }
    }
  ],
  "connections": [
    { "a": { "trackId": "t1", "port": "b" },   "b": { "trackId": "t2", "port": "a" } },
    { "a": { "trackId": "t1", "port": "b_n" }, "b": { "trackId": "t2", "port": "a_n" } }
  ],
  "digital": {
    "blocks": [
      {
        "id": "blk-dg-1",
        "name": "Dreischienen-Einfahrt",
        "trackIds": ["t1", "t2"]
      }
    ]
  }
}
```

---

## Validierungsregeln (`tools/validate/src/validate.ts`)

### Stufe 1 – sofort umsetzbar (ohne Schemaänderung in v0.1)

| Code | Schwere | Regel |
| --- | --- | --- |
| `E_CONNECTION_GAUGE_MISMATCH` | Fehler | Zwei verbundene Ports in `connections[]` haben unterschiedliche effektive Spurweiten (`\|gaugeA - gaugeB\| > 0.1 mm`). |
| `W_CONNECTION_INCOMPATIBLE_SYSTEMS` | Warnung | Die beiden Kataloge sind in einer geladenen `track-compatibility`-Matrix als `INCOMPATIBLE` markiert. |
| `W_CONNECTION_SCALE_MISMATCH` | Warnung | Gleiche Spurweite, aber abweichender `scale`-Code (z. B. `oo9-peco` ↔ `h0e-roco` auf `9,0 mm`: Hinweis statt Fehler). |
| `W_CONNECTION_POWER_SYSTEM_MISMATCH` | Warnung | Verbundenes Portpaar weist unterschiedliche effektive `powerSystem`-Werte auf (z. B. `3L-AC` ↔ `2L-DC`). |

### Stufe 2 – mit Multi-Gauge-Schema (v0.1.x / v0.2)

| Code | Schwere | Regel |
| --- | --- | --- |
| `E_PATH_GAUGE_MISMATCH` | Fehler | Effektive `gaugeMm` eines Pfads stimmt nicht mit der Spurweite seines `from`- oder `to`-Ports überein (`> 0.1 mm`). |
| `E_PORT_JOINT_DUPLICATE_GAUGE` | Fehler | Innerhalb derselben `jointId` eines `trackItem` existieren zwei Ports mit derselben `gaugeMm`. |
| `E_PORT_JOINT_HEADING_MISMATCH` | Fehler | Ports derselben `jointId` weichen in `headingDeg` voneinander ab (`> 1.0°`). |
| `E_SEGMENTS_AND_PATH_SEGMENTS_CONFLICT` | Fehler | `placedTrack` definiert gleichzeitig `segments` und `pathSegments`. |
| `E_UNKNOWN_PATH_SEGMENTS_KEY` | Fehler | Schlüssel in `placedTrack.pathSegments` existiert nicht in `geometry.paths[].id` des `trackItem`. |
| `E_JOINT_HEIGHT_MISMATCH` | Fehler | Ports derselben `jointId` eines platzierten Gleises haben unterschiedliche `portHeightsMm` (`> 0.5 mm`). |
| `W_LAYOUT_UNDECLARED_GAUGE` | Warnung | Ein platziertes Gleis nutzt eine Spurweite, die weder `layout.gaugeMm` noch in `layout.additionalGaugesMm` enthalten ist. |
| `W_INCOMPLETE_MULTIGAUGE_JOINT` | Warnung | Zwei `jointId`-Enden sind verbunden, aber nicht alle gemeinsamen Spurweiten dieser `jointId` sind verknüpft. |
| `W_UNTERMINATED_GAUGE_AT_JOINT` | Warnung | An einer verbundenen `jointId` endet eine Spurweite abrupt ohne Gegenstück auf der Gegenseite (kein Prellbock/Ausfädelung). |
| `E_TRAIN_GAUGE_MISMATCH` | Fehler | Ein Zug in `trains[]` referenziert ein Fahrzeug, dessen effektive Spurweite nicht zu den befahrenen Blöcken/Gleisen passt. |

---

## Auswirkungen auf Werkzeuge, Portal & OMRIF

- **`tools/validate`:** Einführung in zwei Stufen (Stufe 1 ohne Schemaänderung, Stufe 2 zusammen mit den optionalen Schemafeldern und entsprechenden Negativ-/Positivtests).
- **`portal/src/svg.ts`:** Schienenstränge werden künftig pro `path` mit der effektiven `path.gaugeMm` gezeichnet. Beim Dreischienengleis fallen die beiden deckungsgleichen Schienenkanten dabei automatisch aufeinander. Im Katalog-Browser können Multi-Gauge-Badges (z. B. `H0 / H0m`) angezeigt werden.
- **`tools/build-site/src/build.ts`:** Optionales Durchreichen von `additionalGaugesMm` und `gaugeDesignation` in `api/v0.1/index.json` für Filter und Suche.
- **`tools/omrif-convert`:** OMRIF v1.0 besitzt nur ein dokumentweites `gauge`-Attribut. Beim Export von Multi-/Dual-Gauge-Layouts wird die primäre `gaugeMm` geschrieben und eine Warnung protokolliert, dass zusätzliche Spurweiten/Dreischienengleise nicht verlustfrei in OMRIF v1.0 abbildbar sind.

---

## Getroffene Entscheidungen

| # | Thema | Entscheidung | Begründung |
| --- | --- | --- | --- |
| 1 | `gaugeDesignation` | Offener optionaler String mit dokumentierter NEM-010-/NMRA-Namenskonvention (z. B. `H0e`, `H0m`, `H0/H0m`, `OO-9`) | Flexibel für seltene/internationale Normen und Kombinationen ohne Schema-Update; technische Filter- und Prüflogik läuft exakt über `gaugeMm` (+ `scaleRatio`). |
| 2 | `W_CONNECTION_SCALE_MISMATCH` | Immer als **Warnung** (kein Fehler) bei gleicher Spurweite, aber unterschiedlichem Maßstab (z. B. `oo9-peco` ↔ `h0e-roco` oder `N` ↔ `H0e`) | Physisch und elektrisch verbindbar und in der Praxis üblich (z. B. N-Gleis im H0e-Schattenbahnhof); Warnung schützt vor versehentlicher Verwechslung. |
| 3 | Spurweiten-Toleranz | **`0,1 mm`** für Spurweitenvergleiche (`E_CONNECTION_GAUGE_MISMATCH`, `E_PATH_GAUGE_MISMATCH`) | Deckt Rundungs- und Umrechnungsabweichungen (z. B. `10,48 ↔ 10,5 mm` bei H0n3) sauber ab und trennt alle realen Spurweiten zuverlässig. |
| 4 | Gemischter `3L-AC` / `2L-DC`-Betrieb im Dreischienengleis | Schlanke Modellierung über optionales `powerSystem` pro `port`/`path` (mit Fallback auf `trackItem` / Katalog) | Reale Szenarien (z. B. Märklin H0 `3L-AC` + H0m/H0e `2L-DC`) bleiben darstellbar, ohne das Schema durch spezielle Punktkontakt-Sonderfelder aufzublähen. |
| 5 | Erstes Referenzsystem (Phase 2) | **Tillig Elite H0/H0m (`16,5 / 12,0 mm`)** | Klassische Meterspur-Kombination als erstes reales Dreischienengleis-Referenzbeispiel. |

---

## Umsetzungs-Roadmap

1. **Phase 1 (v0.1, ohne Schema-Breaking-Change):**
   - `E_CONNECTION_GAUGE_MISMATCH`, `W_CONNECTION_INCOMPATIBLE_SYSTEMS`, `W_CONNECTION_SCALE_MISMATCH` und `W_CONNECTION_POWER_SYSTEM_MISMATCH` in `tools/validate/src/validate.ts` ergänzen.
   - `h0e-roco` und `h0n3-peco-code70` als `INCOMPATIBLE` mit `reasons: ["GAUGE"]` in `data/tracks/h0-compatibility.omrail.json` nachtragen.
2. **Phase 2 (v0.1.x / v0.2, nach Abnahme dieses RFC):**
   - Optionale Felder in `common.schema.json`, `track-system.schema.json`, `compatibility.schema.json`, `layout.schema.json`, `prototype-catalog.schema.json` und `vehicle-catalog.schema.json` ergänzen.
   - Stufe-2-Regeln in `tools/validate` und **Tillig Elite H0/H0m (`16,5 / 12,0 mm`)** als erstes reales Dreischienengleis-Referenzbeispiel inkl. Unit-Tests aufnehmen.
3. **Phase 3 (Tooling & Darstellung):**
   - Spurweitenabhängiges Schienen-Rendering in `portal/src/svg.ts`.
   - `additionalGaugesMm`/`gaugeDesignation` im Portal-Index (`tools/build-site/src/build.ts`).
   - Verlustwarnung beim Export von Multi-/Dual-Gauge-Layouts in `tools/omrif-convert`.
