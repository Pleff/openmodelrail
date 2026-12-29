# 1. Track Systems & Compatibility

Schemas: [`track-system.schema.json`](../../spec/v0.1/track-system.schema.json) · [`compatibility.schema.json`](../../spec/v0.1/compatibility.schema.json)  
Back to: [Format Overview](README.md)

---

## Why Dual Geometry?

Track catalogs serve two different audiences:
1. **Maintainers & BOM tools** want clean parametric numbers (`lengthMm: 104.2`, `radiusMm: 194.6`, `angleDeg: 30`).
2. **Track planners, 3D viewers & layout controllers** need exact centerline geometry without re-implementing vendor-specific turnout quirks.

Therefore, every `trackItem` carries **both**:
* **`parametric`** — purely numeric dimensions with SI suffixes (`*Mm`, `*Deg`).
* **`geometry`** — canonical `ports` (connection points with outward `headingDeg`), `paths` (sequences of `line`, `arc`, and `bezier` segments), and optional `states` (switchable combinations of path indices for turnouts and slips).

---

## Geometry Math (`line`, `arc`, `bezier`, `ports`, `states`)

### `line` segment
A straight segment from `start` to `end`:
```text
length = hypot(end.x - start.x, end.y - start.y)
```

### `arc` segment
A circular arc centered at `center` with radius `radiusMm`:
* `startDeg`: polar angle of the start point measured from `center` (`0°` = `+x`, CCW positive).
* `sweepDeg`: signed angular sweep (`> 0` = counter-clockwise / left turn, `< 0` = clockwise / right turn).
* Exact endpoints:
  ```text
  start = (center.x + r * cos(startDeg), center.y + r * sin(startDeg))
  end   = (center.x + r * cos(startDeg + sweepDeg), center.y + r * sin(startDeg + sweepDeg))
  length = r * |toRadians(sweepDeg)|
  ```

### `bezier` segment
A cubic Bézier curve defined by four control points `p0`, `p1`, `p2`, `p3` (ideal for flex tracks and transition curves):
```text
B(t) = (1-t)^3 * p0 + 3*(1-t)^2*t * p1 + 3*(1-t)*t^2 * p2 + t^3 * p3   (t in [0, 1])
```
* Start endpoint is `p0`, end endpoint is `p3`; start tangent points along `p1 - p0`, end tangent along `p3 - p2`.
* In SVG (Y-down), map directly to `M p0.x -p0.y C p1.x -p1.y, p2.x -p2.y, p3.x -p3.y`.
* Arc length is verified numerically (64 uniform samples along `t ∈ [0, 1]`).

### Curved & Staggered Turnouts
Canonical geometry uses exact multi-segment paths (`line` + `arc`) whenever branches do not start at the same curve origin:
* **Parallel-grid curved turnouts** (e.g. Piko A `55222`, Roco Line `42464`, Märklin Z `8568`, Rokuhan `R026`): the inner branch is an `arc` of radius `R_inner` from `(0, 0)`, while the outer branch prepends a straight lead `line` of length `outerLeadMm` (typically `trackSpacingMm = R_outer - R_inner`, e.g. `61.88 mm` or `25 mm`) followed by the same `R_inner` arc so both exits remain aligned on the parallel grid.
* **Staggered three-way turnouts** (e.g. LGB `12360`): one curved branch starts at `(0, 0)` while the opposite branch prepends a straight lead `line` of `branchOffsetMm` (e.g. `75 mm`) before its `arc`, matching the physical offset of the two turnout frogs.

### Snapping Two Tracks Together
To snap **port `a`** of track `T2` onto **port `b`** of an already placed track `T1`:
1. Transform `T1.b` into world coordinates → `(wx, wy, wHeadingDeg)`.
2. Since outward headings meet head-on, compute the new rotation of `T2`:
   ```text
   T2.pose.headingDeg = wHeadingDeg + 180 - T2.a.headingDeg
   ```
3. Rotate `T2.a`'s local `(x, y)` by `T2.pose.headingDeg` and subtract from `(wx, wy)` to obtain `T2.pose.x`, `T2.pose.y`.

### Validation Invariants
* Every through-path (`from !== to`) must have its segment endpoints match the referenced `ports` within **`0.5 mm`**.
* Consecutive segments inside a single path must meet within **`0.5 mm`**.
* Dead-end stubs (`from === to`, e.g., buffer stops, turntable approach aprons, or transfer-table approach tracks) must have one endpoint touch the named port within **`0.5 mm`**.
* For `TURNTABLE` and `TRANSFERTABLE` items, `paths[0]` represents the movable bridge centered at `(0, 0)`.

---

## Key Optional Blocks on a Track Item

| Field | Purpose |
| --- | --- |
| `electric` | `frogType` (`INSULATED`, `POLARIZED`, `CONDUCTIVE`, `UNIFROG`), `drive` (`NONE`, `PREPARED`, `INSTALLED`), `driveAddresses`, `function` (`FEEDER`, `ISOLATOR`, `UNCOUPLER`, `CONTACT`, `SENSOR`) |
| `flex` | Flexible track metadata: `pieceLengthMm`, `minRadiusMm` |
| `adjustable` | Telescoping compensation straight: `minLengthMm`, `maxLengthMm` |
| `turntable` | `bridgeLengthMm`, `pitDiameterMm`, `outerDiameterMm`, `stepDeg`, `minSpacingDeg`, `maxExits`, `defaultExitsDeg` (optional: `pitDepthMm`, `includedExits`, `squarePlate`, `extensionArticle`, `extensionPack`) |
| `transferTable` | `bridgeLengthMm`, `pitLengthMm`, `pitWidthMm`, `outerLengthMm`, `outerWidthMm`, `travelRangeMm`, `leftTracksYmm`, `rightTracksYmm` (optional: `pitDepthMm`, `trackSpacingMm`, `maxTracksPerSide`, `extensionArticle`) |
| `bedCut` | One-sided ballast chamfer next to turnouts (`side: "LEFT" \| "RIGHT"`, optional `lengthMm`) |
| `structure` | Self-supporting bridge or crossing look (`kind`, `colorHex`, `roadWidthMm`, `barriers`) |
| `externalRefs` | Aliases & legacy codes from external tools (e.g. `manufacturerCode`, `wintrack`, `winrail`, `xtrackcad`, `replaces`) |

---

## Complete Field Reference

### `track-system` Root Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail` | string | yes | Schema version (`0.1.0`). |
| `revision` | string | no | Optional immutable catalog data revision (e.g. `2026.12.1`) pinned by layout `catalogRefs`. |
| `kind` | `"track-system"` | yes | Document discriminator. |
| `id` | slug | yes | Unique system slug used as ID namespace (e.g. `n-minitrix`). |
| `name` | string | yes | Display name in `lang`. |
| `lang` | BCP 47 | yes | Primary language tag for human-readable text. |
| `i18n` | `i18nMap` | no | Optional translated name/features/note. |
| `license` | string | no | SPDX license identifier (`CC0-1.0`). |
| `makerRef` | globalId | no | Reference to a canonical [`manufacturer-catalog`](manufacturers.md) entry (e.g. `maker:minitrix`). |
| `scale` | enum | yes | Scale code (`Z`, `N`, `TT`, `H0`, `0`, `1`, `G`, …). |
| `scaleRatio` | number > 0 | yes | Scale denominator (e.g. `160` for 1:160). |
| `gaugeMm` | number > 0 | yes | Inner rail-to-rail gauge in mm (e.g. `9.0` for N). |
| `additionalGaugesMm` | number[] | no | Optional additional track gauges carried by this multi-gauge catalog in mm (e.g. `[12.0]` for H0/H0m). |
| `gaugeDesignation` | string | no | Optional NEM 010 / NMRA gauge designation (e.g. `H0e`, `H0m`, `H0/H0m`, `OO-9`). |
| `powerSystem` | enum | no | `2L-DC`, `3L-AC`, `3L-DC`, `2L-AC`, `BATTERY`, `NONE`. |
| `trackSpacingMm` | number > 0 | no | Standard parallel centerline spacing in mm. |
| `standard` | enum | no | Primary wheel-rail trackwork standard family: `NEM`, `NMRA`, `FINESCALE`, or `PROPRIETARY`. |
| `maxFlangeHeightMm` | number > 0 | no | Maximum wheel flange depth/height safely cleared by rail clips and frogs in mm. |
| `flangewayWidthMm` | number > 0 | no | Flangeway channel width at frogs and guard rails in mm (per NEM 110 or NMRA S-3.2). |
| `railCode` | integer > 0 | no | NMRA rail profile code in thousandths of an inch (e.g. `55`, `60`, `70`, `75`, `80`, `83`, `100`, `124`, `143`, `250`, `332`; nominal height ≈ `Code × 0.0254 mm`). |
| `railMaterial` | enum | no | Base metal alloy of the model rails: `NICKEL_SILVER`, `BRASS`, or `STEEL`. |
| `railShape` | enum | no | Cross-sectional rail construction form: `VIGNOLES` (solid I-profile), `HOLLOW` (stamped sheet-metal profile), or `GROOVED` (streetcar/tramway rail). |
| `railHeightMm` | number > 0 | no | Single rail profile height from rail foot to railhead in mm (e.g. `2.07` for Code 83, `2.5` for Code 100, `8.5` for Code 332). |
| `railHeadWidthMm` | number > 0 | no | Single railhead width in mm (e.g. `0.9` for NEM Profil 20 / Code 83). |
| `railFootWidthMm` | number > 0 | no | Single rail foot flange width in mm (e.g. `1.8` for NEM Profil 20 / Code 83). |
| `buildHeightMm` | number >= 0 | no | Total vertical height from underside of sleepers/ballast to top of railhead in mm. |
| `ballast` | object | no | Integrated roadbed geometry with `integrated`, `heightMm` (roadbed body only, excluding rail height), `widthMm` (base width), `topWidthMm` (upper crown width beneath the sleepers), and `note`. |
| `sleeper` | object | no | Optional prototype sleeper/tie cross-section and spacing geometry: `widthMm` (perpendicular to track), `heightMm` (thickness), `lengthMm` (along track), `pitchMm` (center-to-center spacing), and `material` (`WOOD`, `CONCRETE`, `STEEL`). |
| `joiner` | string | no | Standard rail joiner/connector type. |
| `features` | string[] | no | Short factual highlights of the track system. |
| `accessories` | map | no | Companion articles keyed by role (`isolator`, `feeder`, `turnoutDriveLeft`/`Right`), each with `article`, `name`, and optional `packSize` (pieces per pack). |
| `sources` | `sourcesMap` | no | Reference source register cited via `src`. |
| `items` | `trackItem[]` | yes | Track articles in this catalog. |
| `extensions` | object | no | App-specific extension data. |

### `trackItem` Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `id` | `globalId` | yes | `<system-id>:<article>` (or `custom:<article>` inside layouts). |
| `article` | string | yes | Manufacturer article number unique within the catalog. |
| `name` | string | yes | Display name in catalog `lang`. |
| `i18n` | `i18nMap` | no | Optional translated name/note. |
| `kind` | enum | yes | `STRAIGHT`, `CURVE`, `TURNOUT`, `CROSSING`, `DOUBLE_SLIP`, `SINGLE_SLIP`, `THREE_WAY`, `BUFFER`, `TURNTABLE`, `TRANSFERTABLE`, `OTHER`. |
| `gaugeMm` | number > 0 | no | Optional item-level gauge override in mm (for `customTracks` or mixed-gauge catalogs). |
| `powerSystem` | enum | no | Optional item-level electrical system override (`2L-DC`, `3L-AC`, …). |
| `multiGauge` | object | no | Multi-gauge metadata with `gaugesMm` (`number[]`, min 2) and `railConfig` (`"SHARED_RAIL"` = dual-gauge track with shared rail; `"SEPARATE_RAILS"` = concentric four-rail track or multi-gauge crossing). |
| `hand` | enum | no | Branch orientation viewed from port `a`: `LEFT`, `RIGHT`, `SYMMETRIC`. |
| `frogNumber` | number > 0 | no | Turnout or crossing frog number ratio `1:n` (e.g. `6` for a `#6` turnout or `9` for `1:9` per NMRA RP-12). |
| `mirrorRef` | `globalId` | no | Global ID of the mirror-image counterpart (e.g. `n-minitrix:14955`). |
| `parametric` | map<number> | no | Nominal unit-suffixed numeric specs (`lengthMm`, `radiusMm`, `angleDeg`, `branchExtensionMm`, etc.). |
| `geometry` | `trackGeometry` | yes | Canonical `ports`, `paths`, and optional `states`. |
| `flex` | object | no | `{ pieceLengthMm, minRadiusMm }` for flexible tracks. |
| `adjustable` | object | no | `{ minLengthMm, maxLengthMm }` for telescoping compensation straights. |
| `turntable` | object | no | `{ bridgeLengthMm, pitDiameterMm, outerDiameterMm, pitDepthMm?, stepDeg, minSpacingDeg, maxExits, includedExits?, defaultExitsDeg, squarePlate?, extensionArticle?, extensionPack? }`. |
| `transferTable` | object | no | `{ bridgeLengthMm, pitLengthMm, pitWidthMm, outerLengthMm, outerWidthMm, pitDepthMm?, trackSpacingMm?, travelRangeMm, leftTracksYmm, rightTracksYmm, maxTracksPerSide?, extensionArticle? }`. |
| `bedCut` | object | no | Ballast chamfer viewed from `a` toward `b`: `side` (`"LEFT"` or `"RIGHT"`) and optional `lengthMm`. |
| `sleeper` | object | no | Optional item-level sleeper/tie override (`widthMm`, `heightMm`, `lengthMm`, `pitchMm`, `material`: `WOOD` \| `CONCRETE` \| `STEEL`) for mixed-sleeper catalogs. |
| `electric` | object | no | `{ frogType?, drive?, driveAddresses?, function? }`. |
| `structure` | object | no | `{ kind: "TRUSS_BRIDGE" \| "GIRDER_BRIDGE" \| "DECK_BRIDGE" \| "VIADUCT" \| "LEVEL_CROSSING", colorHex?, roadWidthMm?, barriers? }`. |
| `externalRefs` | map | no | Cross-references (`manufacturerCode`, `wintrack`, `winrail`, `xtrackcad`, `replaces`). |
| `src` | string | no | Key into catalog `sources`. |
| `certainty` | enum | no | `CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`. |
| `productUrl` | string (URI) | no | Optional direct HTTP/HTTPS URL of the manufacturer's product page for this track item. |
| `manualUrl` | string (URI) | no | Optional direct HTTP/HTTPS URL of the operating manual, geometry sheet, or parts PDF. |
| `note` | string | no | Factual note on geometry approximations or special behavior. |
| `extensions` | object | no | App-specific extension data. |

### `track-compatibility` Root & `pairs[]`

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail`, `kind`, `id`, `lang`, `license`, `note`, `extensions` | — | see above | `kind` is fixed to `"track-compatibility"`. |
| `pairs[].systemA`, `pairs[].systemB` | slug | yes | Unordered symmetric pair of track system catalog IDs. |
| `pairs[].gaugeMm` | number > 0 | no | Optional gauge scope in mm when declaring compatibility for one gauge of a multi-gauge track system. |
| `pairs[].compatibility` | enum | yes | `DIRECT` (standard joiner), `ADAPTER` (transition track/joiner), `INCOMPATIBLE`. |
| `pairs[].reasons` | enum[] | no | Structured reasons for `ADAPTER`/`INCOMPATIBLE`: `POWER_SYSTEM`, `PROFILE_HEIGHT`, `BALLAST_HEIGHT`, `JOINER`, `GAUGE`. |
| `pairs[].adapterRefs` | `globalId[]` | no | Fully-qualified global IDs of transition tracks/adapters (e.g. `n-kato-unitrack:20-045`). |
| `pairs[].adapterNote` | string | no | Factual instructions for building the transition. |
| `pairs[].note` | string | no | Extra remarks (height offset derives from each system's `buildHeightMm`). |
| `pairs[].i18n` | `i18nMap` | no | Optional translated pair notes. |

---

## Example: Minimal `track-system`

Contains a straight (`104.2 mm`), a curve (`R=194.6 mm`, `30°`), and a left turnout with `states` and `electric`:

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/track-system.schema.json",
  "omrail": "0.1.0",
  "kind": "track-system",
  "id": "demo-n",
  "name": "Demo Spur N Track System",
  "lang": "en",
  "license": "CC0-1.0",
  "makerRef": "maker:example-rail",
  "scale": "N",
  "scaleRatio": 160,
  "gaugeMm": 9.0,
  "powerSystem": "2L-DC",
  "trackSpacingMm": 33.6,
  "railCode": 80,
  "railMaterial": "NICKEL_SILVER",
  "railShape": "VIGNOLES",
  "buildHeightMm": 3.7,
  "ballast": { "integrated": false },
  "sources": {
    "mfr": { "type": "MANUFACTURER", "kind": "CATALOG", "title": "Example Catalog 2026" }
  },
  "items": [
    {
      "id": "demo-n:101",
      "article": "101",
      "name": "Straight 104.2 mm",
      "kind": "STRAIGHT",
      "parametric": { "lengthMm": 104.2 },
      "geometry": {
        "ports": [
          { "id": "a", "x": 0, "y": 0, "headingDeg": 180 },
          { "id": "b", "x": 104.2, "y": 0, "headingDeg": 0 }
        ],
        "paths": [
          {
            "id": "p0",
            "from": "a",
            "to": "b",
            "lengthMm": 104.2,
            "segments": [
              { "type": "line", "start": { "x": 0, "y": 0 }, "end": { "x": 104.2, "y": 0 } }
            ]
          }
        ]
      },
      "src": "mfr",
      "certainty": "CONFIRMED"
    },
    {
      "id": "demo-n:201",
      "article": "201",
      "name": "Curve R1 30 deg",
      "kind": "CURVE",
      "parametric": { "radiusMm": 194.6, "angleDeg": 30 },
      "geometry": {
        "ports": [
          { "id": "a", "x": 0, "y": 0, "headingDeg": 180 },
          { "id": "b", "x": 97.3, "y": 26.071456, "headingDeg": 30 }
        ],
        "paths": [
          {
            "id": "p0",
            "from": "a",
            "to": "b",
            "lengthMm": 101.892322,
            "segments": [
              {
                "type": "arc",
                "center": { "x": 0, "y": 194.6 },
                "radiusMm": 194.6,
                "startDeg": -90,
                "sweepDeg": 30
              }
            ]
          }
        ]
      },
      "src": "mfr",
      "certainty": "CONFIRMED"
    },
    {
      "id": "demo-n:301",
      "article": "301",
      "name": "Left Turnout 24 deg",
      "kind": "TURNOUT",
      "hand": "LEFT",
      "parametric": { "lengthMm": 104.2, "radiusMm": 194.6, "angleDeg": 24 },
      "geometry": {
        "ports": [
          { "id": "a", "x": 0, "y": 0, "headingDeg": 180 },
          { "id": "b", "x": 104.2, "y": 0, "headingDeg": 0 },
          { "id": "c", "x": 79.150951, "y": 16.824054, "headingDeg": 24 }
        ],
        "paths": [
          {
            "id": "p0",
            "from": "a",
            "to": "b",
            "lengthMm": 104.2,
            "segments": [
              { "type": "line", "start": { "x": 0, "y": 0 }, "end": { "x": 104.2, "y": 0 } }
            ]
          },
          {
            "id": "p1",
            "from": "a",
            "to": "c",
            "lengthMm": 81.513857,
            "segments": [
              {
                "type": "arc",
                "center": { "x": 0, "y": 194.6 },
                "radiusMm": 194.6,
                "startDeg": -90,
                "sweepDeg": 24
              }
            ]
          }
        ],
        "states": [
          { "id": "straight", "name": "Main", "activePaths": ["p0"] },
          { "id": "diverging", "name": "Branch", "activePaths": ["p1"] }
        ]
      },
      "electric": { "frogType": "POLARIZED", "driveAddresses": 1, "drive": "PREPARED" },
      "src": "mfr",
      "certainty": "CONFIRMED"
    }
  ]
}
```

---

## Example: `track-compatibility`

Describes how two track systems connect (order-independent symmetric pairs). OpenModelRail avoids quadratic O(n²) full pair matrices: **baseline compatibility is derived deterministically in O(n)** from each catalog's `gaugeMm` / `additionalGaugesMm`, `powerSystem`, `railShape`, `railHeightMm` (0.15 mm height tolerance), and `ballast.integrated`. The single sparse override registry [`data/tracks/compatibility.omrail.json`](../../data/tracks/compatibility.omrail.json) only stores pairs that either document concrete adapter articles / transition notes (`adapterRefs`, `adapterNote`) or represent genuine physical exceptions (such as Peco N Code 55's embedded Code 80 rail foot matching standard Code 80 joiners):

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/compatibility.schema.json",
  "omrail": "0.1.0",
  "kind": "track-compatibility",
  "id": "example-compat",
  "lang": "en",
  "license": "CC0-1.0",
  "pairs": [
    {
      "systemA": "n-minitrix",
      "systemB": "n-fleischmann",
      "compatibility": "DIRECT",
      "note": "Matching rail profile and standard joiners."
    },
    {
      "systemA": "n-kato-unitrack",
      "systemB": "n-minitrix",
      "compatibility": "ADAPTER",
      "reasons": ["BALLAST_HEIGHT"],
      "adapterRefs": ["n-kato-unitrack:20-045"],
      "adapterNote": "Use Kato adapter track 20-045 and shim the lower system."
    }
  ]
}
```

---

## Track Backlog (`track-backlog`)

Schema: [`track-backlog.schema.json`](../../spec/v0.1/track-backlog.schema.json)

Tracks known **missing, incomplete, blocked, or out-of-scope** track articles outside productive `track-system` catalogs, so catalogs remain 100% geometrically complete while contributors can work through open items systematically. Items that are already modeled with `"certainty": "ASSUMED"` belong in the catalog itself, not in `track-backlog`.

`tools/validate` automatically cross-checks every backlog file against all `track-system` catalogs (rejecting duplicate `(catalogId, article)` keys, scale/gauge mismatches, dangling `relatedRefs`, and stale non-`OUT_OF_SCOPE` entries whose article is already present in a catalog).

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/track-backlog.schema.json",
  "omrail": "0.1.0",
  "kind": "track-backlog",
  "id": "example-backlog",
  "name": "Example Track Backlog",
  "lang": "en",
  "license": "CC0-1.0",
  "items": [
    {
      "catalogId": "n-tomix-finetrack",
      "article": "1261",
      "name": "Three-way turnout N-PRL541/280-15",
      "scale": "N",
      "gaugeMm": 9,
      "expectedKind": "THREE_WAY",
      "status": "OPEN",
      "reason": "MISSING_GEOMETRY",
      "priority": "HIGH",
      "neededInfo": "Exact longitudinal offset between R541 and R280 diverging branches.",
      "knownSpecs": { "branchRadiusMm": 541, "branchAngleDeg": 15 }
    }
  ]
}
```
