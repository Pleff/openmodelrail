# 4. Layout Exchange Format (`layout`)

Schema: [`layout.schema.json`](../../spec/v0.1/layout.schema.json)  
Back to: [Format Overview](README.md)

---

## Modular Profiles

Not every tool supports scenery, construction woodwork, or train schedules. Every `layout` declares its **`profiles`** as `{ required, optional? }`:
* **`required`**: profiles essential for a complete import (must include **`topology`**). If a reader does not understand a required profile, it should reject full import with a clear diagnostic.
* **`optional`**: profiles that consumers may ignore while **preserving their data on save**. External extensions can use namespaced profile IDs (`vendor:profile`).

| Core Profile | Enables | Typical Consumer |
| --- | --- | --- |
| `topology` | `tracks`, `connections`, `customTracks`, `levels`, `heightPoints`, `board` | All planners, 3D viewers, controllers |
| `digital` | `digital` (`isolations`, `feeders`, `blocks`, `turnouts`, `signals`, `routes`) | Layout control software (hand-off from planner!) |
| `rolling-stock` | `trains` (structured `trainVehicle[]` references, `dccAddress`, `schedule`) | Control software, simulators |
| `scenery` | `scenery` (`terrain`, `buildings`, `roads`, `areas`) | Planners, 3D viewers |
| `construction` | Optional substructure/benchwork metadata (via `extensions` or future profile) | Woodworking / 3D printing tools |

---

## Reproducible Catalog Binding & Object Identity

* **`catalogRefs`:** Optional array of `{ id, revision?, sha256? }` pinning exact track catalog revisions used by `tracks[].trackRef`. **Hybrid exports** keep both `catalogRefs` and embedded `customTracks` (embedded definitions win when offline; missing pinned revisions should be flagged instead of silently substituting changed geometry).
* **Stable IDs across re-exports:** Moving, rotating, or renaming an object keeps its `id` (and optional `guid`); duplicating creates a new ID; deleted IDs should not be reused.

---

## Key Layout Sections

* **`board`:** Rectangular bounding area `{ xMm, yMm, widthMm, depthMm }` plus optional polygon `outline`.
* **`levels`, `heightPoints` & `groups`:** Minimal 3-tier elevation model (`portHeightsMm` > `levels[].heightMm` via `levelId` > `0 mm`, plus `heightPoints[]` anchored by `trackId` and optional `pathId` / `offsetMm`).
  * Elevations are measured at **railhead top** relative to `0 mm`; distances (`offsetMm`, `fromMm`, `toMm`) are measured along the **horizontal centerline**.
  * Default interpolation between elevation constraints is **linear**; connected ports defining `portHeightsMm` are checked within **`0.5 mm`** tolerance.
  * When both `terrain.heightGrid` and `terrain.contours` are present, **`heightGrid` is authoritative** for 3D viewers/CNC/printing (`contours` capture 2D planner intent).
  * Independent logical track groups (`id`, `name`, optional `colorHex`, `trackIds[]`; a track may belong to multiple groups).
* **`customTracks`:** Embedded `trackItem` definitions using the `custom:` namespace so layouts with homemade/custom geometry stay 100% self-contained.
* **`tracks`:** Placed instances referencing a `trackRef` plus `pose: { x, y, headingDeg }`. For flex, bent, or adjustable tracks, **`segments`** provides the single universal resolved geometry override. Turntables keep `turntableExitsDeg` and `turntableBridgeDeg`.
* **`connections`:** Explicit graph edges connecting `{ trackId, port }` pairs (each port may appear in at most one connection).
* **`digital`:**
  * `isolations`: rail cuts at a joint with `rails: "SINGLE" | "BOTH"` and optional `railSide: "LEFT" | "RIGHT" | "UNKNOWN"` (facing from `a` toward `b` for single-rail cuts).
  * `feeders`: list of `trackId`s wired to track bus power.
  * `blocks`: logical blocks listing full `trackIds[]` and/or sub-track **`sections[]`** (`{ id?, trackId, pathId?, fromMm, toMm, feedbackAddress?, feedbackBus?, role? }`, e.g. multiple occupancy detectors `ENTER`/`BRAKE`/`IN` along one station track). Block-level and section-level `feedbackAddress` must not both be set on the same block.
  * `turnouts`: `trackId`, accessory `address`, `motorized` boolean, optional `decoderRef`, optional `drives[]` (`{ id, address, bus?, decoderRef?, inverted? }`) for multi-drive switches (e.g. three-way turnouts), and optional `stateCommands` mapping `stateId → accessoryCommand[]`.
  * `signals`: `id`, `at` (`trackLocation`: `{ trackId, port }` or `{ trackId, pathId?, offsetMm, direction? }`), `signalSystem` (e.g. `"de-hv:system"`), `signalType`, `style`, `distantOnMast`, `address`, optional `aspectCommands` (`aspect → accessoryCommand[]`), `name`.
  * `stoppingPoints`: operational halts `{ id, name?, blockId?, at: trackLocation, align?: "FRONT"|"CENTER"|"REAR", buildingId? }` decoupled from scenery so schedules run even without `scenery`.
  * `routes`: named routes from `from` to `to` with turnout `settings`, optional ordered `trackIds[]`, optional `maxSpeedKmh`, and optional `signals: [{ signalId, aspect }]`.
* **`trains`:** Consists referencing structured **`vehicles[]`** objects (`{ ref, unitId?, instanceId?, reversed?, dccAddress? }`), optional lead `dccAddress` (`1..10239`), and `schedule`.

---

## Complete Field Reference

### `layout` Root Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail`, `kind`, `id`, `name`, `lang`, `i18n`, `license`, `extensions` | — | `omrail`, `kind`, `id`, `name`, `lang` | Standard envelope (`kind: "layout"`). |
| `description` | string | no | Free-text summary of the layout plan, era, or operating concept. |
| `createdBy` | object | no | Exporting tool metadata `{ app, version? }`. |
| `scale`, `scaleRatio`, `gaugeMm`, `powerSystem` | — | `scale`, `scaleRatio`, `gaugeMm` | Scale code, denominator, gauge (mm), and power system. |
| `additionalGaugesMm` | number[] | no | Optional additional track gauges present in a multi-gauge layout in mm (e.g. `[12.0]`, `[9.0]`). |
| `gaugeDesignation` | string | no | Optional NEM 010 / NMRA gauge designation (e.g. `H0/H0m`, `H0e`, `OO-9`). |
| `profiles` | object | yes | `{ required, optional? }` — `required` must contain `topology`; `optional` lists ignorable profiles preserved on save. External profiles may use `vendor:name`. |
| `catalogRefs` | object[] | no | Pinned track catalog dependencies (`id`, optional `revision`, optional `sha256` hex digest) for reproducible imports across catalog updates. |
| `board` | object | no | `{ xMm, yMm, widthMm, depthMm, outline? }` — baseboard footprint in world mm (`outline` is optional polygon `vec2[]`). |
| `levels` | object[] | no | Named elevation levels `{ id?, name, heightMm }` relative to `0 mm`. |
| `groups` | object[] | no | Named logical track groups `{ id, name, colorHex?, trackIds[] }` independent of elevation levels (a track may belong to multiple groups). |
| `customTracks` | `trackItem[]` | no | Embedded self-contained custom track definitions (`custom:<article>`). |
| `tracks` | `placedTrack[]` | yes | All placed track instances. |
| `connections` | `connection[]` | no | Explicit `{ a: trackEnd, b: trackEnd }` joint edges. |
| `heightPoints` | object[] | no | Elevation constraints (`additionalProperties: false`): `trackId`, optional `pathId` (stable path ID), optional `offsetMm` (distance from path start), and `heightMm`. |
| `digital` | `digitalLayer` | no | Wiring, occupancy blocks, signals, turnouts, and routes. |
| `trains` | `train[]` | no | Configured train consists, DCC addresses, and schedules. |
| `scenery` | object | no | Optional universal scenery layer (`additionalProperties: false`) — see `scenery` Layer table below. |

### `placedTrack` & `trackEnd`

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `trackEnd.trackId` | string | yes | ID in `layout.tracks` (or `#prellbock`-style sentinel where supported). |
| `trackEnd.port` | string | yes | Port ID on the referenced track item's canonical geometry. |
| `tracks[].id` | string | yes | Unique placed track ID within the layout (e.g. `t1`). |
| `tracks[].guid` | string | no | Globally unique identifier stable across re-exports so control software preserves bindings. |
| `tracks[].trackRef` | `globalId` | yes | Global track catalog ID (e.g. `n-minitrix:14954`) or `customTracks` ID. |
| `tracks[].pose` | `pose2d` | yes | World position (`x`, `y` in mm) and CCW rotation (`headingDeg`). |
| `tracks[].levelId` | string | no | Optional reference to a named level `id` in `layout.levels[]`. |
| `tracks[].portHeightsMm` | map<number> | no | Optional explicit railhead elevation in mm keyed by port ID. **Precedence:** `portHeightsMm` > `levels[].heightMm` (via `levelId`) > `0 mm`. |
| `tracks[].structure` | enum | no | Optional structural form: `SURFACE`, `BRIDGE`, or `TUNNEL` (independent of `hidden`). |
| `tracks[].hidden` | boolean | no | `true` if concealed below scenery or inside a hidden/staging yard (allows e.g. a hidden bridge). |
| `tracks[].segments` | `segment[]` | no | Optional resolved `line`/`arc`/`bezier` centerline segments (local mm) overriding catalog geometry for flex, bent, or adjustable tracks. |
| `tracks[].pathSegments` | map<`segment[]`> | no | Optional per-path resolved centerline geometry overrides keyed by `geometry.paths[].id` for bent/flexible multi-gauge tracks (mutually exclusive with `segments`). |
| `tracks[].turntableExitsDeg` | number[] | no | Active local rim exit angles (deg) on a placed turntable. |
| `tracks[].turntableBridgeDeg` | number | no | Current local rotation angle (deg) of the turntable bridge. |
| `tracks[].extensions` | object | no | App-specific extension data. |

### `digital` Layer (`digitalLayer`)

Shared helper types:
* **`trackLocation`**: anchor a trackside item at a port (`trackId`, `port`) or along a path (`trackId`, optional `pathId`, `offsetMm`), with optional `direction` (`"FORWARD" | "REVERSE" | "BOTH"`). Used by `signals[].at` and `stoppingPoints[].at`.
* **`accessoryCommand`**: single decoder switching command with `address`, `output` (`"STRAIGHT" | "DIVERGING" | "RED" | "GREEN" | "ON" | "OFF"`), and optional `bus`. Used by `turnouts[].stateCommands` and `signals[].aspectCommands`.

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `isolations[]` | object | no | `{ a: trackEnd, b: trackEnd, rails: "SINGLE" \| "BOTH", railSide?: "LEFT" \| "RIGHT" \| "UNKNOWN" }` (`railSide` faces from `a` toward `b`). |
| `feeders[]` | string[] | no | List of `trackId`s connected to track bus power feeds. |
| `blocks[]` | object | no | `{ id, trackIds?, sections?, name?, feedbackAddress?, feedbackBus? }` — at least one of `trackIds` or `sections` is required. |
| `blocks[].sections[]` | object[] | no | Sub-track intervals `{ id?, trackId, pathId?, fromMm, toMm, feedbackAddress?, feedbackBus?, role? }` (`fromMm < toMm`; detector `role`: `ENTER`, `BRAKE`, `IN`, `OCCUPANCY`). |
| `turnouts[]` | object | no | `{ trackId, address?, motorized?, decoderRef?, drives?, stateCommands? }`. |
| `drives` (`turnouts[].drives[]`) | object[] | no | Individual switch drives with `id`, `address`, optional `bus`, optional `decoderRef`, and optional `inverted` (true when straight/diverging outputs are swapped) for multi-drive turnouts. |
| `turnouts[].stateCommands` | map<`accessoryCommand[]`> | no | Maps `geometry.states[].id` to accessory output commands. |
| `signals[]` | object | no | `{ id, at: trackLocation, signalSystem?, signalType, style?: "SEMAPHORE" \| "LIGHT", distantOnMast?, address?, aspectCommands?, name? }`. |
| `signals[].aspectCommands` | map<`accessoryCommand[]`> | no | Maps signal aspect code (e.g. `Hp0`, `Hp1`, `Hp2`) to accessory output commands. |
| `stoppingPoints[]` | object[] | no | Operational stopping points with `id`, optional `name`, optional `blockId`, `at` (`trackLocation`), optional `align` (`"FRONT" | "CENTER" | "REAR"`), and optional `buildingId` linking to `scenery.buildings[].id`. |
| `routes[]` | object | no | `{ id, name?, from: trackEnd, to: trackEnd, trackIds?, maxSpeedKmh?, settings, signals? }` — interlocked train route (`maxSpeedKmh` is route speed limit). |
| `settings` | object[] | yes | Required switch positions `{ trackId, stateId, pathId? }` along a route (`stateId` references `geometry.states[].id`; optional `pathId` must be active in `stateId`). |
| `routes[].signals[]` | object[] | no | Required signal aspects when the route is locked: `signalId` (references `digital.signals[].id`) and `aspect` (e.g. `Hp1`, `Hp2`, `Sh1`). |

### `trains[]` Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `id` | string | yes | Unique train ID within the layout. |
| `name` | string | yes | Display name of the train consist. |
| `dccAddress` | int `1..10239` | no | DCC locomotive address of the lead decoder. |
| `vehicles` | `trainVehicle[]` | yes | Ordered front-to-rear list of `{ ref, unitId?, instanceId?, reversed?, dccAddress? }` (`ref`: global vehicle ID; `unitId`: matches `units[].id`; `instanceId`: user exemplar ID; `reversed`: oriented backwards; `dccAddress`: individual decoder address for double-heading). |
| `schedule` | object | no | Automated operating schedule with `mode` (`"STOP"`, `"LOOP"`, `"SHUTTLE"`), optional `autoSwitches`, optional `allowReverse`, and `stops` (`stoppingPointId`, `blockId`, `trackId`, `name`, `dwellSeconds`, `speedPercent`). |
| `extensions` | object | no | App-specific extension data. |

### `scenery` Layer (Universal, Vendor-Neutral)

Follows the *"less is more"* principle: no planner-specific landform or benchwork math, only 4 portable primitives plus `extensions` (`additionalProperties: false`):

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `terrain` | object | no | Universal terrain surface as `contours[]` and/or a resolved `heightGrid`. |
| `terrain.contours[]` | object[] | no | Closed 2D contour polygons `{ heightMm, polygon }` (`vec2[]`, min 3 vertices) for 2D planners. |
| `terrain.contours[].heightMm` | number | yes | Constant elevation of the contour line in mm relative to `0 mm`. |
| `terrain.contours[].polygon` | `vec2[]` | yes | Closed contour polygon vertices in world mm. |
| `terrain.heightGrid` | object | no | Resolved regular elevation grid (mini-DEM) for exact 3D viewers, CNC, or printing. |
| `terrain.heightGrid.origin` | `vec2` | yes | World `(x, y)` mm of grid sample `(col=0, row=0)`. |
| `terrain.heightGrid.stepMm` | number > 0 | yes | Uniform grid spacing in mm along `+x` and `+y`. |
| `terrain.heightGrid.cols` | int >= 2 | yes | Number of columns along `+x`. |
| `terrain.heightGrid.rows` | int >= 2 | yes | Number of rows along `+y`. |
| `terrain.heightGrid.heightsMm` | number[] | yes | Row-major elevation samples in mm (`index = row * cols + col`; exact length **`cols * rows`**). |
| `buildings[]` | object[] | no | Buildings, stations, and platforms with `id`, optional `name`, optional `kind` (e.g. `PLATFORM`, `STATION`, `DEPOT`), closed `footprint` (`vec2[]`), optional `heightMm`, and optional `station` (parent station name). |
| `roads[]` | object[] | no | Road/path centerline polylines with `id`, optional `name`, `widthMm` (`> 0`), and `points` (`vec2[]`, min 2 vertices). |
| `areas[]` | object[] | no | Unified land-cover & water polygons `{ id, name?, kind, heightMm?, polygon }` instead of separate arrays per surface type. |
| `areas[].kind` | enum | yes | `WATER`, `FOREST`, `MEADOW`, `ROCK`, `PAVED`, `OTHER`. |
| `areas[].heightMm` | number | no | Optional flat surface elevation in mm (e.g. lake water level). |
| `areas[].polygon` | `vec2[]` | yes | Closed area boundary polygon vertices in world mm. |
| `extensions` | object | no | App-specific scenery details (e.g. tree scatter, textures, benchwork ribs). |

---

## Example: Minimal Self-Contained `layout`

This example embeds both a `custom:` straight track and a cubic `bezier` flex track, assigns `levels`, `groups`, `guid`, `levelId`, `portHeightsMm`, and `structure`, adds a `heightPoints` constraint, an occupancy block with a single-rail isolation, a German H/V signal, one train referencing a real repository vehicle (`n-minitrix:12264`), and a platform building (`gb1`):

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
  "catalogRefs": [
    { "id": "n-minitrix", "revision": "2026.12.1" }
  ],
  "profiles": {
    "required": ["topology"],
    "optional": ["digital", "rolling-stock", "scenery"]
  },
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
      "portHeightsMm": { "a": 0, "b": 0 },
      "structure": "SURFACE"
    },
    {
      "id": "t2",
      "guid": "00000000-0000-4000-8000-000000000002",
      "trackRef": "custom:flex-s",
      "pose": { "x": 100, "y": 0, "headingDeg": 0 },
      "levelId": "L0",
      "portHeightsMm": { "a": 0, "b": 2.5 },
      "structure": "SURFACE"
    },
    {
      "id": "t3",
      "guid": "00000000-0000-4000-8000-000000000003",
      "trackRef": "custom:E-s100",
      "pose": { "x": 50, "y": -50, "headingDeg": 90 },
      "levelId": "L1",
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
    { "trackId": "t2", "pathId": "p0", "offsetMm": 50, "heightMm": 1.25 }
  ],
  "digital": {
    "isolations": [
      {
        "a": { "trackId": "t1", "port": "b" },
        "b": { "trackId": "t2", "port": "a" },
        "rails": "SINGLE",
        "railSide": "RIGHT"
      }
    ],
    "feeders": ["t1"],
    "blocks": [
      {
        "id": "blk1",
        "trackIds": ["t1"],
        "sections": [{ "trackId": "t2", "pathId": "p0", "fromMm": 0, "toMm": 50 }],
        "name": "Platform 1",
        "feedbackAddress": 1,
        "feedbackBus": "S88N"
      }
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
      "vehicles": [{ "ref": "n-minitrix:12264" }],
      "schedule": {
        "mode": "STOP",
        "stops": [
          { "blockId": "blk1", "trackId": "t1", "name": "Platform 1", "dwellSeconds": 10, "speedPercent": 75 }
        ]
      }
    }
  ],
  "scenery": {
    "terrain": {
      "contours": [
        {
          "heightMm": 20,
          "polygon": [
            { "x": -40, "y": 40 },
            { "x": 120, "y": 40 },
            { "x": 120, "y": 90 },
            { "x": -40, "y": 90 }
          ]
        }
      ],
      "heightGrid": {
        "origin": { "x": -50, "y": -80 },
        "stepMm": 100,
        "cols": 2,
        "rows": 2,
        "heightsMm": [0, 0, 5, 10]
      }
    },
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
    ],
    "roads": [
      {
        "id": "rd1",
        "name": "Station Road",
        "widthMm": 24,
        "points": [
          { "x": 10, "y": -45 },
          { "x": 200, "y": -45 }
        ]
      }
    ],
    "areas": [
      {
        "id": "ar1",
        "name": "Pond",
        "kind": "WATER",
        "heightMm": -2,
        "polygon": [
          { "x": 240, "y": -60 },
          { "x": 320, "y": -60 },
          { "x": 320, "y": -10 },
          { "x": 240, "y": -10 }
        ]
      }
    ]
  }
}
```

---

## OMRIF Interoperability (`tools/omrif-convert`)

To bridge the **Open Model Railroad Interchange Format (OMRIF)** ecosystem (AnyRail, JMRI, Rocrail, iTrain, TrainPlayer) with OpenModelRail, the repository provides a bidirectional TypeScript converter under [`tools/omrif-convert/`](../../tools/omrif-convert/):

* **`omrif → omrail`:** imports parts (with `line`/`arc`/`bezier` geometry into self-contained `customTracks`), stable `guid`s, per-port `z` elevations (`portHeightsMm`), `sections` → `digital.blocks`, and `connections`.
* **`omrail → omrif`:** resolves `customTracks` and catalog `trackRef`s into world-space OMRIF v1.0 `endpoints`, `parts`, `routes`, `connections`, and `sections` (computing block lengths dynamically).
