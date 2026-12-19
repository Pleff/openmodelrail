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
* **`geometry`** — canonical `ports` (connection points with outward `headingDeg`), `paths` (sequences of `line` and `arc` segments), and optional `states` (switchable combinations of path indices for turnouts and slips).

---

## Geometry Math (`line`, `arc`, `ports`, `states`)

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
* Dead-end stubs (`from === to`, e.g., buffer stops or turntable approach aprons) must have one endpoint touch the named port within **`0.5 mm`**.
* For `TURNTABLE` items, `paths[0]` represents the rotating bridge centered at `(0, 0)`.

---

## Key Optional Blocks on a Track Item

| Field | Purpose |
| --- | --- |
| `electric` | `frogType` (`INSULATED`, `POLARIZED`, `CONDUCTIVE`, `UNIFROG`, `NONE`), `driveIncluded`, `driveAddresses`, `functionSymbol` (`FEEDER`, `ISOLATOR`, `UNCOUPLER`, `CONTACT`, `SENSOR`), `powerRouting` |
| `flex` | Flexible track metadata: `pieceLengthMm`, `minRadiusMm` |
| `adjustable` | Telescoping compensation straight: `minLengthMm`, `maxLengthMm` |
| `turntable` | `bridgeLengthMm`, `pitDiameterMm`, `outerDiameterMm`, `pitDepthMm`, `stepDeg`, `minSpacingDeg`, `maxExits`, `includedExits`, `defaultExitsDeg`, `squarePlate`, `extensionArticle`, `extensionPack` |
| `bedCut` | One-sided ballast chamfer next to turnouts (`side: "LEFT" \| "RIGHT"`, optional `lengthMm`) |
| `structure` | Self-supporting bridge or crossing look (`kind`, `colorHex`, `roadWidthMm`, `barriers`) |
| `externalRefs` | Aliases & legacy codes from external tools (e.g. `manufacturerCode`, `wintrack`, `winrail`, `xtrackcad`, `replaces`) |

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
  "maker": "Example Rail",
  "scale": "N",
  "scaleRatio": 160,
  "gaugeMm": 9.0,
  "powerSystem": "2L-DC",
  "trackSpacingMm": 33.6,
  "railProfile": "Code 80",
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
          { "id": "straight", "name": "Main", "activePaths": [0] },
          { "id": "diverging", "name": "Branch", "activePaths": [1] }
        ]
      },
      "electric": { "frogType": "POLARIZED", "driveAddresses": 1, "driveIncluded": false },
      "src": "mfr",
      "certainty": "CONFIRMED"
    }
  ]
}
```

---

## Example: `track-compatibility`

Describes how two track systems connect (order-independent symmetric pairs):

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
      "systemA": "minitrix-n",
      "systemB": "fleischmann-n",
      "compatibility": "DIRECT",
      "note": "Matching rail profile and standard joiners."
    },
    {
      "systemA": "kato-unitrack-n",
      "systemB": "minitrix-n",
      "compatibility": "ADAPTER",
      "adapterArticles": ["20-045"],
      "adapterNote": "Use Kato adapter track 20-045 and shim the lower system."
    }
  ]
}
```
