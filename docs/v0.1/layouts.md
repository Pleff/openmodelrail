# 4. Layout Exchange Format (`layout`)

Schema: [`layout.schema.json`](../../spec/v0.1/layout.schema.json)  
Back to: [Format Overview](README.md)

---

## Modular Profiles

Not every tool supports scenery, construction woodwork, or train schedules. Every `layout` therefore declares its included **`profiles`**:

| Profile | Enables | Typical Consumer |
| --- | --- | --- |
| `topology` | `tracks`, `connections`, `customTracks`, `levels`, `heightPoints`, `board` | All planners, 3D viewers, controllers |
| `digital` | `digital` (`isolations`, `feeders`, `blocks`, `turnouts`, `signals`, `routes`) | Layout control software (hand-off from planner!) |
| `rolling-stock` | `trains` (global vehicle IDs, `dccAddress`, `flippedIndices`, `schedule`) | Control software, simulators |
| `scenery` | `scenery` (e.g. `buildings` including platform IDs referenced by schedules) | Planners, 3D viewers |
| `construction` | Optional substructure/benchwork metadata (via `extensions` or future profile) | Woodworking / 3D printing tools |

---

## Key Layout Sections

* **`catalogRefs`:** List of track system IDs used by `tracks[].trackRef` (e.g. `["minitrix-n", "peco-code55-n"]`).
* **`board`:** Rectangular bounding area `{ xMm, yMm, widthMm, depthMm }` plus optional polygon `outline`.
* **`levels` & `groups`:** Named elevation levels (`heightMm` relative to `0 mm`) and independent logical track groups (`id`, `name`, optional `colorHex`, `trackIds[]`; a track may belong to multiple groups).
* **`customTracks`:** Embedded `trackItem` definitions using the `custom:` namespace so layouts with homemade/custom geometry stay 100% self-contained.
* **`tracks`:** Placed instances referencing a `trackRef` plus `pose: { x, y, headingDeg }`. Optional fields handle bent straights (`bendDeg`), adjustable straights (`lengthMm`), flex tracks (`flexPoints`, `flexEndHeadingDeg`), and turntables (`turntableExitsDeg`, `turntableBridgeDeg`).
* **`connections`:** Explicit graph edges connecting `{ trackId, port }` pairs.
* **`digital`:**
  * `isolations`: rail cuts at a joint with `rails: "SINGLE" | "BOTH"` (single-rail for current occupancy detection, double-rail for booster boundaries or reverse loops).
  * `feeders`: list of `trackId`s wired to track bus power.
  * `blocks`: logical blocks explicitly listing member `trackIds: string[]`, plus `id`, optional `name`, `feedbackAddress`, `feedbackBus`.
  * `turnouts`: `trackId`, accessory `address`, `motorized` boolean, optional `decoderRef`.
  * `signals`: `id`, `at: { trackId, port }`, `signalSystem` (e.g. `"de-hv:system"`), `signalType`, `style` (`"SEMAPHORE" | "LIGHT"`), `distantOnMast`, `address`, `name`.
  * `routes`: named routes from `from` to `to` with turnout `settings: [{ trackId, pathIndex }]`.
* **`trains`:** Consists referencing **global vehicle IDs** (e.g. `["minitrix-n:12264"]`), optional `dccAddress` (`1..10239`), `flippedIndices`, and `schedule`.

---

## Complete Field Reference

### `layout` Root Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail`, `kind`, `id`, `name`, `lang`, `i18n`, `license`, `extensions` | — | `omrail`, `kind`, `id`, `name`, `lang` | Standard envelope (`kind: "layout"`). |
| `description` | string | no | Free-text summary of the layout plan, era, or operating concept. |
| `createdBy` | object | no | Exporting tool metadata `{ app, version? }`. |
| `scale`, `scaleRatio`, `gaugeMm`, `powerSystem` | — | `scale`, `scaleRatio`, `gaugeMm` | Scale code, denominator, gauge (mm), and power system. |
| `profiles` | enum[] | yes | Populated feature layers: `topology`, `digital`, `rolling-stock`, `scenery`, `construction`. |
| `catalogRefs` | slug[] | no | External track system IDs referenced by `tracks[].trackRef`. |
| `board` | object | no | `{ xMm, yMm, widthMm, depthMm, outline? }` — baseboard footprint in world mm (`outline` is optional polygon `vec2[]`). |
| `levels` | object[] | no | Named elevation levels `{ id?, name, heightMm }` relative to `0 mm`. |
| `groups` | object[] | no | Named logical track groups `{ id, name, colorHex?, trackIds[] }` independent of elevation levels (a track may belong to multiple groups). |
| `customTracks` | `trackItem[]` | no | Embedded self-contained custom track definitions (`custom:<article>`). |
| `tracks` | `placedTrack[]` | yes | All placed track instances. |
| `connections` | `connection[]` | no | Explicit `{ a: trackEnd, b: trackEnd }` joint edges. |
| `heightPoints` | object[] | no | Elevation constraints (`additionalProperties: false`): `id`, `trackId`, `port`, `pathIndex` (0-based), `offsetMm` (distance from path start), `heightMm`, and `locked` (`true` prevents automatic grade smoothing). |
| `clearances` | object[] | no | Optional vertical clearance check points where an upper track crosses over a lower track: `{ id?, upperTrackId, lowerTrackId, at, clearanceMm, minRequiredMm? }`. |
| `digital` | `digitalLayer` | no | Wiring, occupancy blocks, signals, turnouts, and routes. |
| `trains` | `train[]` | no | Configured train consists, DCC addresses, and schedules. |
| `scenery` | object | no | Optional scenery layer containing typed `buildings[]` (`id`, `name`, `kind`, `footprint`, `heightMm`, optional `station`). |

### `placedTrack` & `trackEnd`

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `trackEnd.trackId` | string | yes | ID in `layout.tracks` (or `#prellbock`-style sentinel where supported). |
| `trackEnd.port` | string | yes | Port ID on the referenced track item's canonical geometry. |
| `tracks[].id` | string | yes | Unique placed track ID within the layout (e.g. `t1`). |
| `tracks[].guid` | string | no | Globally unique identifier stable across re-exports so control software preserves bindings. |
| `tracks[].trackRef` | `globalId` | yes | Global track catalog ID (e.g. `minitrix-n:14954`) or `customTracks` ID. |
| `tracks[].pose` | `pose2d` | yes | World position (`x`, `y` in mm) and CCW rotation (`headingDeg`). |
| `tracks[].levelId` | string | no | Optional reference to a named level `id` in `layout.levels[]`. |
| `tracks[].zMm` | number | no | Optional railhead elevation at track origin in mm relative to `0 mm`. |
| `tracks[].portHeightsMm` | map<number> | no | Optional explicit railhead elevation in mm keyed by port ID (for graded tracks without interpolation). |
| `tracks[].structure` | enum | no | Optional vertical/visibility class: `SURFACE`, `BRIDGE`, `TUNNEL`, `HIDDEN`. |
| `tracks[].segments` | `segment[]` | no | Optional resolved `line`/`arc`/`bezier` centerline segments (local mm) for flex or bent tracks. |
| `tracks[].bendDeg` | number | no | Gentle bend applied to a straight preserving centerline length (`+` = left). |
| `tracks[].lengthMm` | number > 0 | no | Configured length in mm for telescoping adjustable straights. |
| `tracks[].flexPoints` | `vec2[]` | no | Local control points (mm, starting from `(0,0)`) defining a flex-track path. |
| `tracks[].flexEndHeadingDeg` | number | no | Optional constrained exit heading (local deg) at flex-track end. |
| `tracks[].turntableExitsDeg` | number[] | no | Active local rim exit angles (deg) on a placed turntable. |
| `tracks[].turntableBridgeDeg` | number | no | Current local rotation angle (deg) of the turntable bridge. |
| `tracks[].extensions` | object | no | App-specific extension data. |

### `digital` Layer (`digitalLayer`)

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `isolations[]` | object | no | `{ a: trackEnd, b: trackEnd, rails: "SINGLE" \| "BOTH" }`. |
| `feeders[]` | string[] | no | List of `trackId`s connected to track bus power feeds. |
| `blocks[]` | object | no | `{ id, trackIds, name?, lengthMm?, feedbackAddress?, feedbackBus? }` — explicit list of placed track IDs inside the isolated block, with optional precomputed drivable `lengthMm`. |
| `turnouts[]` | object | no | `{ trackId, address?, motorized?, decoderRef? }`. |
| `signals[]` | object | no | `{ id, at: trackEnd, signalSystem?, signalType, style?: "SEMAPHORE" \| "LIGHT", distantOnMast?, address?, name? }`. **`at` applies to trains traveling along `trackId` toward `port`.** |
| `routes[]` | object | no | `{ id, name?, from: trackEnd, to: trackEnd, settings }` — interlocked train route. |
| `settings` | object[] | yes | Required switch positions `{ trackId, pathIndex }` along a route. **`pathIndex` is the 0-based index into `geometry.paths`.** |

### `trains[]` Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `id` | string | yes | Unique train ID within the layout. |
| `name` | string | yes | Display name of the train consist. |
| `dccAddress` | int `1..10239` | no | DCC locomotive address of the lead decoder. |
| `vehicles` | `globalId[]` | yes | Ordered front-to-rear global vehicle IDs (optional `/n` 1-based unit suffix). |
| `flippedIndices` | int[] | no | 0-based indices into `vehicles[]` physically reversed relative to forward travel. |
| `schedule` | object | no | Automated operating schedule with `mode` (`"STOP"`, `"LOOP"`, `"SHUTTLE"`), optional `autoSwitches`, optional `allowReverse`, and `stops` (`blockId`, `trackId`, `name`, `dwellSeconds`, `speedPercent`). |
| `extensions` | object | no | App-specific extension data. |

---

## Example: Minimal Self-Contained `layout`

This example embeds both a `custom:` straight track and a cubic `bezier` flex track, assigns `levels`, `guid`, `levelId`, `portHeightsMm`, and `structure`, adds an occupancy block with `lengthMm`, a single-rail isolation, a German H/V signal, a vertical clearance check point (`clearances`), one train referencing a real repository vehicle (`minitrix-n:12264`), and a platform building (`gb1`):

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/layout.schema.json",
  "omrail": "0.1.0",
  "kind": "layout",
  "id": "demo-mini-layout",
  "name": "Minimal Station Track",
  "lang": "en",
  "license": "CC0-1.0",
  "createdBy": { "app": "openmodelrail-docs", "version": "0.1.0" },
  "scale": "N",
  "scaleRatio": 160,
  "gaugeMm": 9.0,
  "powerSystem": "2L-DC",
  "profiles": ["topology", "digital", "rolling-stock", "scenery"],
  "board": { "xMm": -50, "yMm": -80, "widthMm": 420, "depthMm": 180 },
  "levels": [
    { "id": "L0", "name": "Base Level", "heightMm": 0 },
    { "id": "L1", "name": "Overpass Level", "heightMm": 45 }
  ],
  "groups": [
    { "id": "gr1", "name": "Station Main", "colorHex": "#2563eb", "trackIds": ["t1", "t2"] }
  ],
  "customTracks": [
    {
      "id": "custom:E-s100",
      "article": "E-s100",
      "name": "Custom Straight 100 mm",
      "kind": "STRAIGHT",
      "parametric": { "lengthMm": 100 },
      "geometry": {
        "ports": [
          { "id": "a", "x": 0, "y": 0, "headingDeg": 180 },
          { "id": "b", "x": 100, "y": 0, "headingDeg": 0 }
        ],
        "paths": [
          {
            "id": "p0",
            "from": "a",
            "to": "b",
            "lengthMm": 100,
            "segments": [
              { "type": "line", "start": { "x": 0, "y": 0 }, "end": { "x": 100, "y": 0 } }
            ]
          }
        ]
      }
    },
    {
      "id": "custom:flex-s",
      "article": "flex-s",
      "name": "Flex S-Curve (cubic Bezier)",
      "kind": "OTHER",
      "geometry": {
        "ports": [
          { "id": "a", "x": 0, "y": 0, "headingDeg": 180 },
          { "id": "b", "x": 100, "y": 20, "headingDeg": 0 }
        ],
        "paths": [
          {
            "id": "p0",
            "from": "a",
            "to": "b",
            "lengthMm": 102.39,
            "segments": [
              {
                "type": "bezier",
                "p0": { "x": 0, "y": 0 },
                "p1": { "x": 35, "y": 0 },
                "p2": { "x": 65, "y": 20 },
                "p3": { "x": 100, "y": 20 }
              }
            ]
          }
        ]
      }
    }
  ],
  "tracks": [
    {
      "id": "t1",
      "guid": "00000000-0000-4000-8000-000000000001",
      "trackRef": "custom:E-s100",
      "pose": { "x": 0, "y": 0, "headingDeg": 0 },
      "levelId": "L0",
      "zMm": 0,
      "portHeightsMm": { "a": 0, "b": 0 },
      "structure": "SURFACE"
    },
    {
      "id": "t2",
      "guid": "00000000-0000-4000-8000-000000000002",
      "trackRef": "custom:flex-s",
      "pose": { "x": 100, "y": 0, "headingDeg": 0 },
      "levelId": "L0",
      "zMm": 0,
      "portHeightsMm": { "a": 0, "b": 2.5 },
      "structure": "SURFACE"
    },
    {
      "id": "t3",
      "guid": "00000000-0000-4000-8000-000000000003",
      "trackRef": "custom:E-s100",
      "pose": { "x": 50, "y": -50, "headingDeg": 90 },
      "levelId": "L1",
      "zMm": 45,
      "structure": "BRIDGE"
    }
  ],
  "connections": [
    {
      "a": { "trackId": "t1", "port": "b" },
      "b": { "trackId": "t2", "port": "a" }
    }
  ],
  "heightPoints": [
    { "id": "h1", "trackId": "t2", "pathIndex": 0, "offsetMm": 50, "heightMm": 1.25 }
  ],
  "clearances": [
    {
      "id": "cl1",
      "upperTrackId": "t3",
      "lowerTrackId": "t1",
      "at": { "x": 50, "y": 0 },
      "clearanceMm": 40,
      "minRequiredMm": 33
    }
  ],
  "digital": {
    "isolations": [
      {
        "a": { "trackId": "t1", "port": "b" },
        "b": { "trackId": "t2", "port": "a" },
        "rails": "SINGLE"
      }
    ],
    "feeders": ["t1"],
    "blocks": [
      { "id": "blk1", "trackIds": ["t1"], "name": "Platform 1", "lengthMm": 100, "feedbackAddress": 1, "feedbackBus": "S88N" }
    ],
    "signals": [
      {
        "id": "sig1",
        "at": { "trackId": "t2", "port": "b" },
        "signalSystem": "de-hv:system",
        "signalType": "MAIN",
        "style": "LIGHT",
        "address": 101,
        "name": "A1"
      }
    ]
  },
  "trains": [
    {
      "id": "z1",
      "name": "Local Train",
      "dccAddress": 3,
      "vehicles": ["minitrix-n:12264"],
      "schedule": {
        "mode": "STOP",
        "stops": [
          { "blockId": "blk1", "trackId": "t1", "name": "Platform 1", "dwellSeconds": 10, "speedPercent": 75 }
        ]
      }
    }
  ],
  "scenery": {
    "buildings": [
      {
        "id": "gb1",
        "name": "Platform 1",
        "kind": "PLATFORM",
        "footprint": [
          { "x": 10, "y": -25 },
          { "x": 190, "y": -25 },
          { "x": 190, "y": -5 },
          { "x": 10, "y": -5 }
        ],
        "heightMm": 9
      }
    ]
  }
}
```

---

## OMRIF Interoperability (`tools/omrif-convert`)

To bridge the **Open Model Railroad Interchange Format (OMRIF)** ecosystem (AnyRail, JMRI, Rocrail, iTrain, TrainPlayer) with OpenModelRail, the repository provides a bidirectional TypeScript converter under [`tools/omrif-convert/`](../../tools/omrif-convert/):

* **`omrif → omrail`:** imports parts (with `line`/`arc`/`bezier` geometry into self-contained `customTracks`), stable `guid`s, per-port `z` elevations (`portHeightsMm`), `sections` → `digital.blocks` (with `lengthMm`), `connections`, and `vclearancepoints` → `clearances`.
* **`omrail → omrif`:** resolves `customTracks` and catalog `trackRef`s into world-space OMRIF v1.0 `endpoints`, `parts`, `routes`, `connections`, `sections`, and `vclearancepoints`.
