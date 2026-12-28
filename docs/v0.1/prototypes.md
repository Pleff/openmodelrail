# 5. Prototype Rolling Stock (`prototype-catalog`)

Schema: [`prototype-catalog.schema.json`](../../spec/v0.1/prototype-catalog.schema.json)  
Back to: [Format Overview](README.md)

---

## Why Separate Prototype & Model?

The same real-world locomotive (e.g. **DB BR 103**, **BR 218**, **V 200**, **BR 01**) is manufactured across dozens of scales (`Z`, `N`, `TT`, `H0`, `0`, `1`, `G`) and brands. Storing prototype facts once in a **`prototype-catalog`** eliminates duplication and unlocks three benefits:

1. **Single source of truth:** `axleFormula`, prototype `lengthMm`, `vmaxKmh`, `powerKw`, `weightTonnes`, production years, and `railwayRefs` apply to every scale and brand.
2. **Scale-free silhouettes:** Abstract, license-free SVG side-profile vectors (`silhouette`) can be rendered by planners, controllers, and portals regardless of livery or manufacturer — with built-in generic fallbacks when no class silhouette exists yet.
3. **Plausibility checks:** Consumers can compare a model's `lengthMm` against `prototype.lengthMm / scaleRatio` (spotting scale compromises such as `1:100` shortened H0 coaches or entry typos).

### Override Rule (`model > prototype`)

Linking a model unit or article via optional **`prototypeRef`** (e.g. `"de-rail:br-218"`) is strictly additive:
* **Explicit model fields always win** over inherited prototype values (e.g. museum locomotives with reduced `vmaxKmh` or shortened model coaches).
* Model catalogs stay self-contained when `prototypeRef` is omitted or when a consumer runs offline without prototype catalogs.

---

## Silhouette Vector Convention (`200 × 60`)

Every `silhouette` uses a minimal, livery-tintable SVG coordinate frame:
* **`viewBox`:** `"0 0 200 60"` (front left, rear right, **railhead baseline at `y = 54`**).
* **`bodyPath`:** single SVG path `d` describing the main body outline (filled with the active UI or livery color).
* **`detailPaths`:** optional array of SVG path `d` strokes for pantographs, chimneys, domes, cab windows, and buffers.
* **`wheels`:** optional array of `{ cx, r }` circles automatically resting on the railhead (`cy = 54 - r`).

---

## Complete Field Reference

### `prototype-catalog` Root Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail` | string | yes | Schema version (`0.1.0`). |
| `revision` | string | no | Optional immutable catalog data revision (e.g. `2026.12.1`). |
| `kind` | `"prototype-catalog"` | yes | Document discriminator. |
| `id` | slug | yes | Unique namespace prefix for prototype IDs (e.g. `de-rail`). |
| `name` | string | yes | Display name of the prototype catalog. |
| `lang` | BCP 47 | yes | Primary language tag for human-readable labels and notes. |
| `i18n` | `i18nMap` | no | Optional translations for catalog name or notes. |
| `license` | string | no | SPDX license identifier (`CC0-1.0`). |
| `note` | string | no | Scope note summarizing coverage and conventions. |
| `sources` | `sourcesMap` | no | Reference source register cited by `src`. |
| `prototypes` | `prototypeItem[]` | yes | Real-world locomotive, railcar, or car prototypes. |
| `extensions` | object | no | App-specific extension data. |

### `prototypeItem` Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `id` | `globalId` | yes | `<catalog-id>:<code>` (e.g. `de-rail:br-103`). |
| `code` | slug | yes | URL-safe lowercase ID unique within this catalog (`br-103`). |
| `class` | string | yes | Primary class designation (`BR 103.1`, `BR 218`, `V 200`). |
| `aliases` | string[] | no | Alternative or historical designations (`E 03`, `BR 220`, `VT 11.5`). |
| `name` | string | yes | Human-readable class name or description. |
| `i18n` | `i18nMap` | no | Optional translated name or notes. |
| `kind` | enum | yes | `LOCO`, `RAILCAR`, or `CAR`. |
| `category` | enum | no | Detailed body/service category (`STEAM`, `DIESEL`, `ELECTRIC`, `RAILCAR`, `PASSENGER`, …). |
| `traction` | enum | yes | `STEAM`, `DIESEL`, `ELECTRIC`, `HYBRID`, `BATTERY`, or `NONE`. |
| `axleFormula` | string | yes | Standard UIC wheel arrangement (`Co'Co'`, `Bo'Bo'`, `B'B'`, `2'C1' h2`). |
| `lengthMm` | number > 0 | no | Real-world prototype length over buffers in mm. |
| `gaugeMm` | number > 0 | no | Optional real-world prototype track gauge in mm (e.g. `1435`, `1000`, `750`, `760`). |
| `vmaxKmh` | int > 0 | no | Prototype maximum operating speed in km/h. |
| `powerKw` | number > 0 | no | Nominal/continuous prototype power output in kW. |
| `weightTonnes` | number > 0 | no | Approximate prototype service mass in metric tonnes. |
| `builtFrom` | int `1800..2100` | no | First year of series production. |
| `builtTo` | int `1800..2100` | no | Last year of series production (must be `>= builtFrom`). |
| `eras` | string[] | no | NEM 800 eras of regular prototype service (`["III", "IV", "V", "VI"]`), using shared `eraList` from `common.schema.json`. |
| `railwayRefs` | globalId[] | no | Notable operators/administrations referencing `railway-catalog` IDs (`["railway:db", "railway:dr", "railway:db-ag", "railway:oebb", "railway:sbb"]`), using shared `railwayRefList` from `common.schema.json`. |
| `wikidataId` | string | no | Optional verified Wikidata entity ID (`^Q[1-9][0-9]*$`). |
| `appearance` | `appearanceSpec` | no | Shared parametric 2D/3D body proportions, axle positions, and mechanical details (defined in `common.schema.json`). |
| `livery` | `livery` | no | Default iconic prototype color scheme stored alongside `appearance` (overridable by model article or unit `livery`). |
| `silhouette` | `silhouette` | no | Optional abstract side-profile SVG silhouette. |
| `src` | string | no | Key into catalog `sources`. |
| `certainty` | enum | no | `CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`. |
| `note` | string | no | Factual notes on variants, rebuilds, or tender types. |
| `extensions` | object | no | App-specific extension data. |

### Parametric `appearance` (`appearanceSpec`) — 2D & 3D Ready

Instead of flat monochrome vectors, prototypes can describe their **real-world proportions and styling cues** in a compact parametric model usable for both shaded 2D technical side elevations and procedural 3D models. All longitudinal positions (`pos`, interval bounds) are normalized to `[0..1]` (`0` = front buffer, `1` = rear buffer). See [Vehicle Appearance Details](vehicle-appearance.md) for the extended optional steam, roof, and pantograph variant fields.

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `bodyStyle` | enum | yes | `STEAM_TENDER`, `STEAM_TANK`, `BOX`, `SLOPE`, `MODERN`, `CENTER_CAB`, `SHUNTER`, `CROCODILE`, `RAILBUS`, `STREAMLINED`, `COACH`, or `FREIGHT`. |
| `widthMm` | number > 0 | no | Real-world prototype body width in millimeters. |
| `heightMm` | number > 0 | no | Real-world prototype roof height above railhead in millimeters (pantographs lowered). |
| `frontSlope` | number `0..0.35` | no | Normalized fraction of body length sloped at each cab nose. |
| `splitHeight` | number `0..1` | no | Normalized vertical split (`0` = bottom, `1` = roof) between `body` and `secondary` colors. |
| `pantographs` | number[] | no | Normalized longitudinal roof positions (`0..1`) of pantographs. |
| `pantographStyle` | enum | no | `DIAMOND` (scissors frame) or `SINGLE_ARM` (Z-frame). |
| `windows` | `[number, number][]` | no | Normalized `[from, to]` intervals (`from < to`) for side windows or window bands. |
| `louvres` | `[number, number][]` | no | Normalized `[from, to]` intervals (`from < to`) for ventilation grilles. |
| `bogies` | `[number, number][]` | no | Normalized `[from, to]` intervals (`from < to`) for bogie side frames. |
| `wheels` | `appearanceWheel[]` | no | Real-world axle positions and wheel diameters along the vehicle length. |
| `steam` | `steamDetails` | no | Optional steam-locomotive boiler, deflector, dome, and tender proportions. |

#### `appearanceWheel` (`appearance.wheels[]`)

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `pos` | number `0..1` | yes | Normalized longitudinal axle position (`0` = front buffer, `1` = rear buffer). |
| `diameterMm` | number > 0 | yes | Real-world wheel tread diameter in millimeters. |
| `spokes` | boolean | no | `true` for spoked wheels (steam & vintage electric locos). |
| `driven` | boolean | no | `true` for powered/coupled driving axles linked by side rods. |

#### `steamDetails` (`appearance.steam`)

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `boilerDiameterMm` | number > 0 | no | Outer boiler barrel diameter in millimeters. |
| `boilerCenterHeightMm` | number > 0 | no | Boiler centerline height above the railhead in millimeters. |
| `windDeflectors` | enum | no | Smoke deflectors beside the smokebox: `NONE`, `WAGNER`, or `WITTE`. |
| `domes` | int `1..4` | no | Number of steam and sand domes along the boiler top. |
| `tenderStyle` | enum | no | `NONE` (required for `STEAM_TANK`), `BOX` (standard rectangular tender), or `TUB` (Wannentender). |
| `locoFraction` | number `0.45..1.0` | no | Fraction of total length occupied by the locomotive before the tender (must be `< 1` for `STEAM_TENDER`). |

#### `livery` (Shared Color Scheme in `common.schema.json`)

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `body` | `#RRGGBB` | yes | Primary carbody or steam boiler color. |
| `secondary` | `#RRGGBB` | no | Optional secondary contrast color for two-tone upper/lower body schemes. |
| `roof` | `#RRGGBB` | no | Optional roof color. |
| `chassis` | `#RRGGBB` | no | Optional frame, underbody, and bogie color. |
| `wheels` | `#RRGGBB` | no | Optional wheel center and spoke color (defaults to `chassis`). |
| `stripe` | `#RRGGBB` | no | Optional decorative waist or front stripe color. |
| `label` | string | no | Short factual livery label (e.g. `RAL 3004 Purpurrot`, `TEE Rot/Beige`, `Verkehrsrot`). |

### `silhouette` & `silhouetteWheel`

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `viewBox` | string | yes | SVG coordinate frame (convention: `"0 0 200 60"`, railhead at `y = 54`). |
| `bodyPath` | string | yes | SVG path `d` for the main body outline (tintable for liveries). |
| `detailPaths` | string[] | no | Optional SVG path `d` accents (pantographs, chimneys, windows, buffers). |
| `wheels` | object[] | no | Optional wheel circles resting on `y = 54`. |
| `wheels[].cx` | number | yes | Horizontal wheel center in viewBox units. |
| `wheels[].r` | number > 0 | yes | Wheel radius in viewBox units (`cy = 54 - r`). |

---

## Example: Minimal `prototype-catalog`

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/prototype-catalog.schema.json",
  "omrail": "0.1.0",
  "kind": "prototype-catalog",
  "id": "demo-proto",
  "name": "Demo Prototype Catalog",
  "lang": "en",
  "license": "CC0-1.0",
  "sources": {
    "ref": { "type": "OTHER", "title": "General technical class specifications" }
  },
  "prototypes": [
    {
      "id": "demo-proto:br-218",
      "code": "br-218",
      "class": "BR 218",
      "aliases": ["218"],
      "name": "Diesel-hydraulic universal locomotive BR 218",
      "kind": "LOCO",
      "category": "UNIVERSAL",
      "traction": "DIESEL",
      "axleFormula": "B'B'",
      "lengthMm": 16400,
      "vmaxKmh": 140,
      "powerKw": 2060,
      "weightTonnes": 78,
      "builtFrom": 1968,
      "builtTo": 1979,
      "eras": ["IV", "V", "VI"],
      "railwayRefs": ["railway:db", "railway:db-ag"],
      "appearance": {
        "bodyStyle": "SLOPE",
        "widthMm": 3050,
        "heightMm": 4290,
        "frontSlope": 0.08,
        "windows": [[0.10, 0.17], [0.83, 0.90]],
        "louvres": [[0.28, 0.42], [0.58, 0.72]],
        "bogies": [[0.14, 0.36], [0.64, 0.86]],
        "wheels": [
          { "pos": 0.168, "diameterMm": 1000 },
          { "pos": 0.332, "diameterMm": 1000 },
          { "pos": 0.668, "diameterMm": 1000 },
          { "pos": 0.832, "diameterMm": 1000 }
        ]
      },
      "livery": {
        "body": "#6f1f24",
        "roof": "#7f848a",
        "chassis": "#2b2f35",
        "stripe": "#d7dbe0",
        "label": "RAL 3004 Purpurrot"
      },
      "silhouette": {
        "viewBox": "0 0 200 60",
        "bodyPath": "M 22 44 L 26 24 Q 28 20 34 20 L 166 20 Q 172 20 174 24 L 178 44 Z",
        "detailPaths": [
          "M 32 25 L 48 25 L 48 31 L 32 31 Z",
          "M 152 25 L 168 25 L 168 31 L 152 31 Z"
        ],
        "wheels": [
          { "cx": 48, "r": 5 },
          { "cx": 68, "r": 5 },
          { "cx": 132, "r": 5 },
          { "cx": 152, "r": 5 }
        ]
      },
      "src": "ref",
      "certainty": "CONFIRMED"
    }
  ]
}
```
