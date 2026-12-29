# OpenModelRail (`omrail`) v0.1 — Format Specification

> [!WARNING]
> **Under Development (Draft v0.1)** — Schemas, field names, catalog IDs, and data structures are still evolving and **may change without notice**. Do not rely on this draft as a stable contract yet.

> **Human-readable handbook** for the **OpenModelRail (`omrail`) v0.1** open data standard.  
> **Machine-readable schemas:** [`spec/v0.1/`](../../spec/v0.1/) (JSON Schema Draft 2020-12)  
> **Deutsche Übersicht:** [README.de.md](README.de.md)

## Chapters

| Chapter | Covers | Schema |
| --- | --- | --- |
| **[1. Tracks & Compatibility](tracks.md)** | Parametric dimensions, canonical `ports`/`paths`/`states`, arc math, snapping, electrics, turntables, compatibility matrix, missing-track backlog | [`track-system.schema.json`](../../spec/v0.1/track-system.schema.json)<br>[`compatibility.schema.json`](../../spec/v0.1/compatibility.schema.json)<br>[`track-backlog.schema.json`](../../spec/v0.1/track-backlog.schema.json) |
| **[2. Rolling Stock](vehicles.md)** | Explicit `units[]` model, `fixedConsist` vs. divisible sets, semantic `F0..F68` function roles, optional `physics`, direct `productUrl`/`manualUrl` & `certainty` | [`vehicle-catalog.schema.json`](../../spec/v0.1/vehicle-catalog.schema.json) |
| **[3. Digital Hardware & Signals](digital.md)** | Decoders & CVs (with bitmasks & banks), feedback modules, boosters, turnout drives (linked to tracks), reverse loops, signal systems & hardware, command stations | [`digital-hardware.schema.json`](../../spec/v0.1/digital-hardware.schema.json) |
| **[4. Layout Exchange](layouts.md)** | Modular `profiles`, `customTracks`, placed tracks & connections, digital layer (blocks/signals/routes), trains, scenery | [`layout.schema.json`](../../spec/v0.1/layout.schema.json) |
| **[5. Prototypes & Silhouettes](prototypes.md)** | Scale-free real-world classes, `axleFormula`, `lengthMm`, `vmaxKmh`, `silhouette` side profiles, `prototypeRef` override rule | [`prototype-catalog.schema.json`](../../spec/v0.1/prototype-catalog.schema.json) |
| **[6. Railway Operators & Administrations](railways.md)** | Canonical `railway:<slug>` IDs, `aliases`, multilingual `shortName`/`name` (`i18n`), UIC/VKM codes, corporate genealogy, `railwayRefs` | [`railway-catalog.schema.json`](../../spec/v0.1/railway-catalog.schema.json) |
| **[7. Model-Railway Manufacturers & Brands](manufacturers.md)** | Canonical `maker:<slug>` IDs, `aliases`, product domains, NMRA CV 8 IDs, corporate genealogy, `makerRef` | [`manufacturer-catalog.schema.json`](../../spec/v0.1/manufacturer-catalog.schema.json) |
| **[Vehicle Appearance Details](vehicle-appearance.md)** | Optional 2D/3D detail fields in `appearance` and `appearance.steam` (tender cabins, chimneys, pantographs, roof fittings) | [`common.schema.json`](../../spec/v0.1/common.schema.json) |

All fenced ```` ```json omrail-example ```` blocks in these chapters are **automatically validated** by `tools/validate` on every commit.

---

## 1. The 4-Layer Architecture

OpenModelRail separates static reference catalogs from layout instances so every kind of model railway tool — **CAD planners, 3D viewers, layout controllers, decoder programmers, inventory apps, and AI tools** — only needs to implement the layers it uses:

| Layer | Document `kind` | Typical Consumers |
| --- | --- | --- |
| **0. Common** | *(shared `$defs`)* | All tools (`common.schema.json`) |
| **1. Infrastructure** | `track-system`, `track-compatibility`, `track-backlog` | Track planners, 3D viewers, BOM calculators, contributor triage |
| **2. Rolling Stock & Digital** | `manufacturer-catalog`, `railway-catalog`, `prototype-catalog`, `vehicle-catalog`, `digital-catalog` | Control software, decoder programmers, operations sims, inventories |
| **3. Layout Exchange** | `layout` | Planner ↔ planner transfer, planner → control software handoff |

---

## 2. File Naming & Document Envelope

* **File extension:** `*.omrail.json` (UTF-8, RFC 8259 JSON, no comments).
* **Common top-level envelope fields:**

| Field | Required | Meaning |
| --- | --- | --- |
| `$schema` | no | URL or path to the JSON Schema (e.g. `https://openmodelrail.org/schema/v0.1/track-system.schema.json`). |
| `omrail` | **yes** | Format version string, e.g. `"0.1.0"`. |
| `kind` | **yes** | Discriminator: `"track-system"`, `"track-compatibility"`, `"track-backlog"`, `"manufacturer-catalog"`, `"railway-catalog"`, `"prototype-catalog"`, `"vehicle-catalog"`, `"digital-catalog"`, or `"layout"`. |
| `id` | **yes** | URL-safe lowercase slug (`^[a-z0-9][a-z0-9-]*$`), e.g. `"n-minitrix"`. |
| `name` | most kinds | Human-readable name in the document's primary language (`lang`). |
| `lang` | **yes** | BCP 47 language tag (e.g. `"de"`, `"en"`, `"en-US"`). |
| `license` | no | Recommended: `"CC0-1.0"` for public reference catalogs. |
| `extensions` | no | Vendor/app-specific custom data (see Section 7). |

---

## 3. Global Identifiers

Every catalog entity carries a globally unique **`id`** formatted as:

```text
<namespace>:<local-id>
```

Examples:
* `n-minitrix:14954` — Minitrix Spur N turnout 14954
* `n-kato-unitrack:20-000` — Kato Unitrack straight S248
* `n-fleischmann:741005` — Fleischmann BR 601 trainset
* `n-fleischmann:6260006/2` — 2nd physical unit (1-based index) inside article `6260006`
* `de-hv:system` — German H/V signal system
* `custom:E-g150` — layout-local custom track defined in `layout.customTracks`

Because namespaces are globally unique, two manufacturers sharing the same local article number can coexist in the same layout without collisions.

---

## 4. Units & Coordinate System

All physical quantities use consistent SI-based model railway units:

| Quantity | Unit | Field suffix |
| --- | --- | --- |
| Lengths, coordinates, radii, heights | **millimeters (`mm`)** | `*Mm` (or `x`, `y` in geometry objects) |
| Angles & headings | **degrees (`deg`)** | `*Deg` |
| Prototype speeds | **kilometers per hour (`km/h`)** | `*Kmh` |
| Weights | **grams (`g`)** | `*Grams` |
| Electrical currents | **milliamps (`mA`)** | `*Ma` |

### 2D Coordinate Convention

* **Right-handed mathematical plane:** `+x` points right, `+y` points up.
* **Angles (`headingDeg`, `startDeg`, `sweepDeg`):** `0°` points along `+x`. Positive angles rotate **counter-clockwise** (CCW).
* **Track port headings:** `port.headingDeg` points **outward** from the track piece (the direction the next track continues). For a straight piece along `+x` from `(0, 0)` to `(104.2, 0)`, port `a` has `headingDeg: 180` and port `b` has `headingDeg: 0`.
* **Rendering in SVG / Canvas (Y-down screen coordinates):**
  * Convert `(x, y)` → `(x, -y)`.
  * For SVG arc commands (`A rx ry 0 largeArc sweepFlag x2 y2`), flip the sweep flag: `sweepFlag = sweepDeg >= 0 ? 0 : 1`.

---

## 5. Localization (`lang` + `i18n`)

* **Technical keys and enum values** are always English (`STRAIGHT`, `TURNOUT`, `HEADLIGHT`, `PROCEED_SLOW`).
* **Human-readable text** (`name`, `note`, `features`) is stored as a **plain string** in the document's primary `lang` (keeping files compact and easy to maintain).
* **Optional translations** attach via an `i18n` overlay keyed by BCP 47 tag:

```json
"lang": "de",
"name": "Weiche links 15° (112,6 mm)",
"i18n": {
  "en": { "name": "Left turnout 15° (112.6 mm)" }
}
```

* **Domain standards stay authentic:** NEM 800 eras (`eras`: `["III"]`, `["IVa", "V"]`), coupler standards (`"NEM 355"`), and signal aspects (`"Hp1"`, `"Vr0"`) are never translated. Language-neutral semantics live in dedicated enums such as `function.role` (`"HEADLIGHT"`) and `aspect.meaning` (`"STOP"`).

---

## 6. Provenance & Data Quality (`sources`, `src`, `certainty`, `productUrl`, `manualUrl`)

OpenModelRail uses a **lean, uniform 3-part provenance model** across all catalog domains:

* `sources` + `src`: a dictionary of **shared** sources (catalogs, standards, databases, multi-article brochures) referenced by each item's `src` key. Single-use per-article URLs do not belong in `sources`.
* `certainty`: how reliable the data is:
  * `CONFIRMED` — verified from official manufacturer specification/manual.
  * `MEASURED` — physically measured by a contributor (typically paired with `type: "COMMUNITY_MEASURED"`).
  * `CONFLICTING` — authoritative sources disagree.
  * `ASSUMED` — estimated or approximated; needs verification.
* `productUrl` & `manualUrl`: optional direct `https://` / `http://` URLs stored straight on items/articles for the manufacturer's product page and operating manual / decoder sheet / spare-parts PDF.

> **CC0 1.0 Data Hygiene:** Reference files under `data/` contain **pure facts and measurements only** — no retail prices/MSRP and no copied marketing prose.

---

## 7. Extensibility (`extensions`)

Every major object accepts an optional `"extensions"` object so tools can attach proprietary or experimental metadata without breaking schema validation:

```json
"extensions": {
  "my-control-app": {
    "lastMaintained": "2026-12-01",
    "customTag": "shunting-yard"
  }
}
```

Use your application name or reverse domain as the key to avoid collisions with other tools.

---

## 8. Common Schema Field Reference (`common.schema.json`)

Every field below is also documented inline via `"description"` in [`common.schema.json`](../../spec/v0.1/common.schema.json).

### `sourceEntry` (inside `sources`)

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | enum | yes | Origin category: `MANUFACTURER`, `DEALER`, `FORUM`, `COMMUNITY_REPORT`, `COMMUNITY_MEASURED`, `DERIVED`, `ASSUMED`, `OTHER`. |
| `kind` | enum | no | Document format: `CATALOG`, `PRICE_LIST`, `PRODUCT_PAGE`, `MANUAL`, `DATABASE`, `MEASUREMENT`. |
| `title` | string | yes | Human-readable source title or measurement description. |
| `maker` | string | no | Publisher/manufacturer issuing the source. |
| `date` | string | no | Publication or retrieval date (ISO year or `YYYY-MM-DD`). |
| `url` | URI | no | Optional HTTP/HTTPS link to the source. |
| `file` | string | no | Original source filename (e.g. brochure PDF). |

### `i18nMap` entry

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `name` | string | no | Translated display name in the target BCP 47 language. |
| `note` | string | no | Translated explanatory note. |
| `features` | string[] | no | Translated list of key feature bullet points. |

### Geometry Primitives (`vec2`, `pose2d`, `segment`, `port`, `path`, `trackState`, `trackGeometry`)

| Object / Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `vec2.x`, `vec2.y` | number | yes | 2D Cartesian point in mm (`+x` right, `+y` up). |
| `pose2d.x`, `pose2d.y` | number | yes | World placement origin in mm (`+y` up). |
| `pose2d.headingDeg` | number | yes | Counter-clockwise rotation angle from `+x` in degrees. |
| `lineSegment.type` | `"line"` | yes | Discriminator for straight segment. |
| `lineSegment.start`, `end` | `vec2` | yes | Start and end points of the straight centerline in local mm. |
| `arcSegment.type` | `"arc"` | yes | Discriminator for circular arc segment. |
| `arcSegment.center` | `vec2` | yes | Circle center in local mm. |
| `arcSegment.radiusMm` | number > 0 | yes | Arc centerline radius in mm. |
| `arcSegment.startDeg` | number | yes | Polar angle from `center` to start point (deg, `0` = `+x`, CCW positive). |
| `arcSegment.sweepDeg` | number | yes | Signed angular sweep in deg (`> 0` = CCW/left, `< 0` = CW/right). |
| `bezierSegment.type` | `"bezier"` | yes | Discriminator for cubic Bézier curve segment (flex tracks & transition curves). |
| `bezierSegment.p0`, `p1`, `p2`, `p3` | `vec2` | yes | Start endpoint (`p0`), first/second control handles (`p1`, `p2`), and end endpoint (`p3`) in local mm. |
| `port.id` | string | yes | Unique port ID within track item (`a`, `b`, `c`, `d`, or `t0`/`t15` for turntables). |
| `port.x`, `port.y` | number | yes | Local port coordinates on track centerline in mm. |
| `port.headingDeg` | number | yes | **Outward** direction in degrees (direction in which the next connected track continues). |
| `port.gaugeMm` | number > 0 | no | Optional track gauge at this port in mm (for multi-gauge tracks; overrides item/catalog `gaugeMm`). |
| `port.jointId` | string | no | Optional shared physical track-end ID grouping co-located ports of different gauges on a multi-gauge track. |
| `port.powerSystem` | enum | no | Optional electrical system override at this port (`2L-DC`, `3L-AC`, …). |
| `path.id` | string | yes | Stable unique path ID within the track item (e.g. `p0`, `p1`, `main`, `branch`). |
| `path.from`, `path.to` | string | yes | Start/end port IDs (`from === to` for stubs or turntable bridge `paths[0]`). |
| `path.gaugeMm` | number > 0 | no | Optional track gauge of this path in mm (for multi-gauge tracks). |
| `path.powerSystem` | enum | no | Optional electrical system override of this path (`2L-DC`, `3L-AC`, …). |
| `path.lengthMm` | number >= 0 | yes | Total centerline length in mm (sum of segment lengths). |
| `path.segments` | `segment[]` | yes | Ordered connected `line`/`arc`/`bezier` primitives. |
| `trackState.id` | string | yes | Unique switch state ID (e.g. `straight`, `diverging`). |
| `trackState.name` | string | no | Human-readable label for the switch position. |
| `trackState.activePaths` | string[] | yes | Stable path IDs (`geometry.paths[].id`) active in this switch state. |
| `revision` | string | no | Optional immutable catalog data revision (e.g. `2026.12.1`) decoupled from schema version. |
| `profileId` | string | — | Core profile name or namespaced external profile (`vendor:profile`). |
| `trackGeometry.ports` | `port[]` | yes | All connectable ports of the track piece. |
| `trackGeometry.paths` | `path[]` | yes | All drivable centerline paths through the track piece. |
| `trackGeometry.states` | `trackState[]` | no | Optional switchable combinations of `paths`. |
| `vehicleKind`, `vehicleCategory`, `tractionType`, `axleFormula`, `appearanceSpec`, `livery` | shared `$defs` | — | Shared rolling-stock core definitions reused identically by both `prototype-catalog` and `vehicle-catalog` (`livery` sits beside `appearance`). |
