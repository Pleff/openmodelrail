# OpenModelRail (`omrail`) v0.1 — Format Specification

> **Human-readable handbook** for the **OpenModelRail (`omrail`) v0.1** open data standard.  
> **Machine-readable schemas:** [`spec/v0.1/`](../../spec/v0.1/) (JSON Schema Draft 2020-12)  
> **Deutsche Übersicht:** [README.de.md](README.de.md)

## Chapters

| Chapter | Covers | Schema |
| --- | --- | --- |
| **[1. Tracks & Compatibility](tracks.md)** | Parametric dimensions, canonical `ports`/`paths`/`states`, arc math, snapping, electrics, turntables, compatibility matrix | [`track-system.schema.json`](../../spec/v0.1/track-system.schema.json)<br>[`compatibility.schema.json`](../../spec/v0.1/compatibility.schema.json) |
| **[2. Rolling Stock](vehicles.md)** | Explicit `units[]` model, `fixedConsist` vs. divisible sets, semantic `F0..F68` function roles, optional `physics`, field-level `prov` | [`vehicle-catalog.schema.json`](../../spec/v0.1/vehicle-catalog.schema.json) |
| **[3. Digital Hardware & Signals](digital.md)** | Decoders & CVs (with bitmasks), occupancy feedback modules, signal systems & aspects, command stations | [`digital-hardware.schema.json`](../../spec/v0.1/digital-hardware.schema.json) |
| **[4. Layout Exchange](layouts.md)** | Modular `profiles`, `customTracks`, placed tracks & connections, digital layer (blocks/signals/routes), trains, scenery | [`layout.schema.json`](../../spec/v0.1/layout.schema.json) |

All fenced ```` ```json omrail-example ```` blocks in these chapters are **automatically validated** by `tools/validate` on every commit.

---

## 1. The 4-Layer Architecture

OpenModelRail separates static reference catalogs from layout instances so every kind of model railway tool — **CAD planners, 3D viewers, layout controllers, decoder programmers, inventory apps, and AI tools** — only needs to implement the layers it uses:

| Layer | Document `kind` | Typical Consumers |
| --- | --- | --- |
| **0. Common** | *(shared `$defs`)* | All tools (`common.schema.json`) |
| **1. Infrastructure** | `track-system`, `track-compatibility` | Track planners, 3D viewers, BOM calculators |
| **2. Rolling Stock & Digital** | `vehicle-catalog`, `digital-catalog` | Control software, decoder programmers, operations sims, inventories |
| **3. Layout Exchange** | `layout` | Planner ↔ planner transfer, planner → control software handoff |

---

## 2. File Naming & Document Envelope

* **File extension:** `*.omrail.json` (UTF-8, RFC 8259 JSON, no comments).
* **Common top-level envelope fields:**

| Field | Required | Meaning |
| --- | --- | --- |
| `$schema` | no | URL or path to the JSON Schema (e.g. `https://openmodelrail.org/schema/v0.1/track-system.schema.json`). |
| `omrail` | **yes** | Format version string, e.g. `"0.1.0"`. |
| `kind` | **yes** | Discriminator: `"track-system"`, `"track-compatibility"`, `"vehicle-catalog"`, `"digital-catalog"`, or `"layout"`. |
| `id` | **yes** | URL-safe lowercase slug (`^[a-z0-9][a-z0-9-]*$`), e.g. `"minitrix-n"`. |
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
* `minitrix-n:14954` — Minitrix Spur N turnout 14954
* `kato-unitrack-n:20-000` — Kato Unitrack straight S248
* `fleischmann-n:741005` — Fleischmann BR 601 trainset
* `fleischmann-n:6260006/2` — 2nd physical unit (1-based index) inside article `6260006`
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

* **Domain standards stay authentic:** NEM 800 eras (`"III"`, `"IVa-V"`), coupler standards (`"NEM 355"`), and signal aspects (`"Hp1"`, `"Vr0"`) are never translated. Language-neutral semantics live in dedicated enums such as `function.role` (`"HEADLIGHT"`) and `aspect.meaning` (`"STOP"`).

---

## 6. Provenance & Data Quality (`sources`, `src`, `prov`, `certainty`)

OpenModelRail treats **traceability** as a first-class feature:

* `sources`: a dictionary mapping short source IDs to metadata (`type`, optional `kind`, `title`, `maker`, `date`, `url`, `file`).
* `src`: points to the item's default source entry in `sources`.
* `prov`: optional field-level overrides mapping a field path (e.g. `"units[0].lengthMm"`, `"units[0].digital.interface"`) to a different source ID in `sources`.
* `certainty`: how reliable the data is:
  * `CONFIRMED` — verified from official manufacturer specification/manual.
  * `MEASURED` — physically measured by a contributor (typically paired with `type: "COMMUNITY_MEASURED"`).
  * `CONFLICTING` — authoritative sources disagree.
  * `ASSUMED` — estimated or approximated; needs verification.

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
