# 5. Prototype Rolling Stock (`prototype-catalog`)

Schema: [`prototype-catalog.schema.json`](../../spec/v0.1/prototype-catalog.schema.json)  
Back to: [Format Overview](README.md)

---

## Why Separate Prototype & Model?

The same real-world locomotive (e.g. **DB BR 103**, **BR 218**, **V 200**, **BR 01**) is manufactured across dozens of scales (`Z`, `N`, `TT`, `H0`, `0`, `1`, `G`) and brands. Storing prototype facts once in a **`prototype-catalog`** eliminates duplication and unlocks three benefits:

1. **Single source of truth:** `axleFormula`, prototype `lengthMm`, `vmaxKmh`, `powerKw`, `weightTonnes`, production years, and `railways` apply to every scale and brand.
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
| `vmaxKmh` | int > 0 | no | Prototype maximum operating speed in km/h. |
| `powerKw` | number > 0 | no | Nominal/continuous prototype power output in kW. |
| `weightTonnes` | number > 0 | no | Approximate prototype service mass in metric tonnes. |
| `builtFrom` | int `1800..2100` | no | First year of series production. |
| `builtTo` | int `1800..2100` | no | Last year of series production (must be `>= builtFrom`). |
| `eras` | string[] | no | NEM 800 eras of regular prototype service (`III`, `IV`, `V`, `VI`). |
| `railways` | string[] | no | Notable operators/administrations (`DB`, `DR`, `DB AG`, `ÖBB`, `SBB`). |
| `wikidataId` | string | no | Optional verified Wikidata entity ID (`^Q[1-9][0-9]*$`). |
| `silhouette` | `silhouette` | no | Optional abstract side-profile SVG silhouette. |
| `src` | string | no | Key into catalog `sources`. |
| `certainty` | enum | no | `CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`. |
| `note` | string | no | Factual notes on variants, rebuilds, or tender types. |
| `extensions` | object | no | App-specific extension data. |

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
      "category": "DIESEL",
      "traction": "DIESEL",
      "axleFormula": "B'B'",
      "lengthMm": 16400,
      "vmaxKmh": 140,
      "powerKw": 2060,
      "weightTonnes": 78,
      "builtFrom": 1968,
      "builtTo": 1979,
      "eras": ["IV", "V", "VI"],
      "railways": ["DB", "DB AG"],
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
