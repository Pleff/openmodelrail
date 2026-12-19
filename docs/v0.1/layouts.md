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
* **`customTracks`:** Embedded `trackItem` definitions using the `custom:` namespace so layouts with homemade/custom geometry stay 100% self-contained.
* **`tracks`:** Placed instances referencing a `trackRef` plus `pose: { x, y, headingDeg }`. Optional fields handle bent straights (`bendDeg`), adjustable straights (`lengthMm`), flex tracks (`flexPoints`, `flexEndHeadingDeg`), and turntables (`turntableExitsDeg`, `turntableBridgeDeg`).
* **`connections`:** Explicit graph edges connecting `{ trackId, port }` pairs.
* **`digital`:**
  * `isolations`: rail cuts at a joint with `rails: "SINGLE" | "BOTH"` (single-rail for current occupancy detection, double-rail for booster boundaries or reverse loops).
  * `feeders`: list of `trackId`s wired to track bus power.
  * `blocks`: logical blocks anchored by `anchorTrackId`, optional `name`, `feedbackAddress`, `feedbackBus`.
  * `turnouts`: `trackId`, accessory `address`, `motorized` boolean, optional `decoderRef`.
  * `signals`: `id`, `at: { trackId, port }`, `signalSystem` (e.g. `"de-hv:system"`), `signalType`, `style` (`"SEMAPHORE" | "LIGHT"`), `distantOnMast`, `address`, `name`.
  * `routes`: named routes from `from` to `to` with turnout `settings: [{ trackId, pathIndex }]`.
* **`trains`:** Consists referencing **global vehicle IDs** (e.g. `["minitrix-n:12264"]`), optional `dccAddress` (`1..10239`), `flippedIndices`, and `schedule`.

---

## Example: Minimal Self-Contained `layout`

This example embeds a `custom:` straight track, connects two pieces, adds an occupancy block with a single-rail isolation and a German H/V signal, places one train referencing a real repository vehicle (`minitrix-n:12264`), and links a platform building (`gb1`):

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
  "board": { "xMm": -50, "yMm": -80, "widthMm": 320, "depthMm": 160 },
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
    }
  ],
  "tracks": [
    { "id": "t1", "trackRef": "custom:E-s100", "pose": { "x": 0, "y": 0, "headingDeg": 0 } },
    { "id": "t2", "trackRef": "custom:E-s100", "pose": { "x": 100, "y": 0, "headingDeg": 0 } }
  ],
  "connections": [
    {
      "a": { "trackId": "t1", "port": "b" },
      "b": { "trackId": "t2", "port": "a" }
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
      { "anchorTrackId": "t1", "name": "Platform 1", "feedbackAddress": 1, "feedbackBus": "S88N" }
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
        "stops": [
          { "buildingId": "gb1", "edge": 0, "dwellSeconds": 10, "speedPercent": 75 }
        ],
        "end": "STOP"
      }
    }
  ],
  "scenery": {
    "buildings": [
      {
        "id": "gb1",
        "name": "Platform 1",
        "kind": "PLATFORM",
        "points": [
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
