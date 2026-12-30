# 2. Rolling Stock (`vehicle-catalog`)

Schema: [`vehicle-catalog.schema.json`](../../spec/v0.1/vehicle-catalog.schema.json)  
Back to: [Format Overview](README.md)

---

## The Explicit `units[]` Model

Every catalog article represents what is sold under one manufacturer article number. Inside `units[]`, **every physical vehicle standing on the rails is listed explicitly**:

* A **single locomotive** has `units.length === 1`.
* A **2-unit fixed railcar trainset** has `units.length === 2` and `"fixedConsist": true`.
* A **3-car freight set** has `units.length === 3` (and omits `fixedConsist`, meaning the cars can be uncoupled individually).

There is **no** `count` or `quantity` field — parsers simply iterate over `article.units`.

To reference a specific unit inside a multi-unit article (e.g., in a layout train consist), use `{ "ref": "n-minitrix:16981", "unitId": "motor" }`.

For CC0 1.0 hygiene and longevity, **commercial/ephemeral fields (`price`, `status`, `soldPerUnit`) are intentionally excluded**.

---

## Core Enums

* **`unit.kind`:** `LOCO`, `RAILCAR`, `CAR` (every element in `units[]` is a single physical vehicle; when individual car composition is unknown, omit `units` and provide `setLengthMm` plus optional `unitCount`).
* **`unit.category`:** Body/service category independent of `kind` and `traction`: `EXPRESS`, `FREIGHT`, `UNIVERSAL`, `SHUNTING`, `REGIONAL`, `HIGH_SPEED`, `PASSENGER`, `CONTROL_TRAILER`, `BAGGAGE`, `DINING`, `SLEEPING`, `BOX`, `OPEN`, `TANK`, `HOPPER`, `FLAT`, `FREIGHTMIX`, `MAINTENANCE`, `OTHER`.
* **`unit.traction`:** `STEAM`, `DIESEL`, `ELECTRIC`, `HYBRID`, `BATTERY`, `NONE` (prototype/unit propulsion type; use `powered: false` for unmotorized dummy locomotives or trailers).
* **`unit.eras`:** Array of NEM 800 era codes, e.g. `["III"]`, `["IVa"]`, `["V", "VI"]` (unique entries, at least one when present)
* **`equipmentState` (`digital.decoder`, `digital.sound`, `lighting.interior`, `lighting.cab`):** Unified enum `NONE`, `PREPARED`, `INSTALLED` defined in `common.schema.json` (`NONE` = not present/unprepared; `PREPARED` = socket/enclosure/wiring prepared for retrofit; `INSTALLED` = factory-installed).
* **`digital.functions[].role`** gives a function key a language-neutral meaning. Keep the original label even when the role is known. One exception: the bundled catalogs label every `SOUND_FADE` key “Lautlos”.

### Decoder function roles

| Group | Roles |
| --- | --- |
| Lighting | `HEADLIGHT`, `REAR_LIGHT`, `CAB_LIGHT`, `INTERIOR_LIGHT`, `HIGH_BEAM`, `RUNNING_GEAR_LIGHT`, `ENGINE_ROOM_LIGHT`, `ONCOMING_TRAIN_LIGHT`, `LIGHT_TEST`, `FIREBOX_FLICKER`, `DIPPING_LIGHT`, `SWISS_LIGHTING`, `WARNING_LIGHT`, `WRONG_LINE_LIGHT` |
| Driving and shunting | `SHUNTING_MODE`, `SHUNTING_LIGHT`, `DIRECT_CONTROL` |
| Sound and signals | `SOUND_MASTER`, `SOUND_FADE`, `HORN`, `WHISTLE`, `CONDUCTOR_WHISTLE`, `BELL`, `BRAKE_SQUEAL`, `BRAKE_SOUND`, `SIGNAL_SOUND`, `WHEEL_CREAK`, `DOOR_RELEASE_SOUND` |
| Announcements, radio and alerts | `ANNOUNCEMENT`, `CAB_ANNOUNCEMENT`, `STATION_ANNOUNCEMENT`, `TRAIN_ANNOUNCEMENT`, `CONDUCTOR_ANNOUNCEMENT`, `WARNING_ANNOUNCEMENT`, `DIALOGUE`, `TRAIN_RADIO`, `SIFA_WARNING`, `TRAIN_PROTECTION_WARNING`, `DOOR_WARNING` |
| Coupling, smoke and pantographs | `COUPLER`, `COUPLING_SOUND`, `UNCOUPLING_SOUND`, `BUFFER_IMPACT`, `SMOKE`, `PANTOGRAPH`, `PANTOGRAPH_SOUND` |
| Equipment and operating effects | `SANDING`, `FAN_SOUND`, `GENERATOR_SOUND`, `RAIL_JOINT_SOUND`, `DOOR_CLOSE`, `CAB_DOOR`, `AIR_RELEASE`, `STEAM_RELEASE`, `BRAKE_COMPRESSOR`, `COMPRESSOR`, `AIR_PUMP` |
| Supplies and auxiliaries | `REFUELING`, `WATER_REFILL`, `COAL_REFILL`, `SAND_REFILL`, `INJECTOR`, `MAIN_SWITCH`, `COAL_SHOVELING`, `FEED_PUMP`, `SAFETY_VALVE`, `GRATE_SHAKING`, `WINDSHIELD_WIPER`, `HANDBRAKE`, `PRELUBE_PUMP`, `HEATING`, `HEATING_DIESEL`, `FAN`, `PRESSURE_RELEASE` |
| Maintenance and operation | `CYLINDER_BLOWDOWN`, `LUBRICATION_PUMP`, `ROD_INSPECTION`, `SMOKEBOX_CLEANING`, `TRAIN_LENGTH_COUNTER`, `TUBE_BLOWING` |
| Fallbacks | `AUX`, `OTHER` |

A role describes the primary function of the key. It does not specify the state after pressing it, whether the function is momentary, or what hardware is installed. Preserve qualifiers such as “off”, the cab number and secondary effects in the label.

* Use `COUPLER`, `PANTOGRAPH` and `FAN` for operating the respective mechanism. Use `COUPLING_SOUND`, `UNCOUPLING_SOUND`, `PANTOGRAPH_SOUND` and `FAN_SOUND` for recordings. A paired coupling/uncoupling recording can use `COUPLING_SOUND`.
* `STEAM_RELEASE` and `AIR_RELEASE` describe the represented event. Use `PRESSURE_RELEASE` for a combined steam/air release. Reserve `SMOKE` for a smoke generator. Event roles such as `SANDING` may describe simulated effects.
* `WHISTLE` identifies the locomotive whistle. Use `CONDUCTOR_WHISTLE` for the conductor's signal. Separate announcements on the train from those at a station.
* Use `ANNOUNCEMENT` for speech with no documented location and `CAB_ANNOUNCEMENT` for speech in the cab. `SIGNAL_SOUND` is an audible signal of unspecified type. `WARNING_LIGHT` and `WRONG_LINE_LIGHT` identify visual signals, including country-specific patterns. Keep the country in the label.
* `DIPPING_LIGHT` describes brief dimming, `SWISS_LIGHTING` the Swiss light change. `BRAKE_SOUND` covers brake application and release, distinct from squealing. `DOOR_RELEASE_SOUND` does not unlock a door. `ROD_INSPECTION` represents tapping the running gear and `TUBE_BLOWING` cleaning boiler tubes.
* Use `AUX` for a documented auxiliary output. Use `OTHER` when the label is ambiguous or the vocabulary has no appropriate role. A missing role remains valid. Never use a guessed role to trigger an actuator.

The [role dictionary](../../tools/data-quality/function-roles.json) contains examples for importers. The [vehicle schema](../../spec/v0.1/vehicle-catalog.schema.json) defines the accepted values. Format 0.1.0 retains all earlier roles. Validators with a cached earlier enum need the updated schema before they can accept the additional roles. Readers should display the label for unfamiliar roles.

---

## Optional `physics` Block (Automation & Stopping Accuracy)

For layout control software and accurate stopping at block sensors, units can optionally include:
`weightGrams`, `bogieSpacingMm`, `overhangMm`, `widthMm`, `heightMm`, `pickupAxles`, `tractionTires`, `pickupOffsetFrontMm`, `pickupOffsetRearMm`, `magnetPositionMm`. (Axle notation uses the unified top-level `axleFormula` field shared with prototypes.)

---

## Provenance & Direct Links (`sources`, `src`, `certainty`, `productUrl`, `manualUrl`)

Every article uses the unified slim provenance model shared across OpenModelRail:

* `src` references a **shared** source entry in the catalog's `sources` map (e.g. a manufacturer catalog, product database, or standard).
* `certainty` states the overall confidence level (`CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`).
* `productUrl` stores the optional direct HTTP/HTTPS link to the manufacturer's product page for that article.
* `manualUrl` stores the optional direct HTTP/HTTPS link to the operating manual, decoder sheet, or spare-parts PDF.

---

## Complete Field Reference

### `vehicle-catalog` Root Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail`, `revision`, `kind`, `id`, `name`, `lang`, `i18n`, `license`, `makerRef`, `extensions` | — | — | Standard envelope (`kind: "vehicle-catalog"`, optional immutable data `revision`, `makerRef` referencing `manufacturer-catalog`). |
| `scale`, `scaleRatio`, `gaugeMm`, `powerSystem` | — | `scale`, `scaleRatio` | Scale code, denominator, track gauge (mm), and electrical system. |
| `note` | string | no | Scope note summarizing catalog coverage. |
| `defaults.coupler` | string | no | Default coupler standard applied when omitted on a unit (e.g. `NEM 355`). |
| `sources` | `sourcesMap` | yes | Register of shared sources (catalogs, databases, standards) cited by `src`. |
| `articles` | `vehicleArticle[]` | yes | All retail rolling stock articles. |

### `vehicleArticle` Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `id` | `globalId` | yes | `<catalog-id>:<article>`. |
| `article` | string | yes | Manufacturer article number unique within the catalog. |
| `name` | string | yes | Display designation in `lang`. |
| `i18n` | `i18nMap` | no | Optional translated name/note. |
| `ean` | string | no | EAN/GTIN barcode digits (8–14 digits, no separators). |
| `family` | string | no | Model family/tooling identifier linking variants sharing the same body mold. |
| `prototypeRef` | `globalId` | no | Optional link to a [`prototype-catalog`](prototypes.md) entry (e.g. `de-rail:br-601`). Explicit model fields always override inherited prototype values. |
| `unitCount` | int >= 1 | no | Optional known number of physical vehicle units in the set when `units` is omitted or only partially listed. |
| `category`, `railwayRefs`, `eras`, `coupler`, `lighting` | — | no | Article-level metadata used when `units` is omitted or shared across units. |
| `appearance` | `appearanceSpec` | no | Optional article-level parametric 2D/3D body proportions (defined in `common.schema.json`) overriding linked prototype appearance. |
| `livery` | `livery` | no | Optional article-level color scheme (`body`, `secondary?`, `roof?`, `chassis?`, `wheels?`, `stripe?`, `label?`) overriding the linked prototype livery. |
| `setLengthMm` | number > 0 | no | Required when `units` is omitted or any unit lacks `lengthMm`, unless a linked prototype carries `lengthMm` or `extensions.lengthNotPublished: true` is set; otherwise set when coupled length differs from `sum(units[].lengthMm)`. |
| `gaugeMm` | number > 0 | no | Optional article-level model track gauge override in mm (for mixed-gauge catalogs). |
| `fixedConsist` | boolean | no | `true` for operationally indivisible fixed trainsets (`false` when units can be uncoupled and run separately). |
| `complements` | string[] | no | Article numbers of base trainsets/packs this expansion article complements. |
| `units` | `vehicleUnit[]` | conditional | Explicit list of physical units on the rails (may be omitted when only total `setLengthMm` is known). |
| `src` | string | yes | Primary source key referencing a shared entry in `sources`. |
| `certainty` | enum | no | `CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`. |
| `productUrl` | string (URI) | no | Optional direct HTTP/HTTPS URL to the manufacturer's product page for this article. |
| `manualUrl` | string (URI) | no | Optional direct HTTP/HTTPS URL to the operating manual, decoder sheet, or spare-parts PDF. |
| `extensions` | object | no | App-specific extension data. |

### `vehicleUnit` Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `id` | string | no | Optional stable unit identifier unique within the article (e.g. `motor`, `control`, `u1`). |
| `name` | string | no | Optional unit-specific name (e.g. `VT 98 motor unit`). |
| `runningNumber` | string | no | Printed prototype road/running number on this model variant (e.g. `VT 98 9719`), distinct from article number and user inventory ID. |
| `prototypeRef` | `globalId` | no | Optional link to a [`prototype-catalog`](prototypes.md) entry (e.g. `de-rail:br-218`). Explicit unit fields always override inherited prototype values. |
| `kind` | enum | yes | `LOCO`, `RAILCAR`, `CAR`. |
| `category` | enum | no | Body/service class independent of `kind` and `traction` (`EXPRESS`, `FREIGHT`, `UNIVERSAL`, `SHUNTING`, `REGIONAL`, `HIGH_SPEED`, `PASSENGER`, `CONTROL_TRAILER`, `BAGGAGE`, `DINING`, `SLEEPING`, `BOX`, `OPEN`, `TANK`, `HOPPER`, `FLAT`, `FREIGHTMIX`, `MAINTENANCE`, `OTHER`). |
| `traction` | enum | no | `STEAM`, `DIESEL`, `ELECTRIC`, `HYBRID`, `BATTERY`, `NONE` (shared `tractionType` enum). |
| `powered` | boolean | no | `true` if motorized with traction drive; `false` for unpowered dummy locomotives, trailers, or control cars. |
| `axleFormula` | string | no | Standard UIC wheel arrangement (e.g. `Bo'Bo'`, `2'C1'`, `B'B'`) overriding linked prototype `axleFormula` when set. |
| `railwayRefs` | globalId[] | no | Model-specific prototype railway operator(s)/administration(s) referencing `railway-catalog` IDs (e.g. `["railway:db"]`, `["railway:mrce", "railway:sbb-cargo"]`), using shared `railwayRefList` from `common.schema.json`. Identical to `prototype-catalog`; overrides linked prototype `railwayRefs` when set. |
| `eras` | string[] | no | Model-specific NEM 800 era code(s) (e.g. `["III"]`, `["V", "VI"]`), using shared `eraList` from `common.schema.json`. Identical to `prototype-catalog`; overrides linked prototype `eras` when set. |
| `lengthMm` | number > 0 | conditional | Length over buffers of this single physical unit in mm (may be omitted when `setLengthMm` is given on the parent article, a linked prototype carries `lengthMm`, or `extensions.lengthNotPublished: true` marks an unpublished manufacturer length). |
| `gaugeMm` | number > 0 | no | Optional unit-level model track gauge override in mm (overrides article and catalog `gaugeMm`). |
| `vmaxKmh` | int > 0 | no | Prototype maximum operating speed in km/h (omitted on linked models when identical to the prototype). |
| `minRadiusMm` | number > 0 | no | Minimum traversable track centerline radius in mm. |
| `coupler` | string | no | Coupler/pocket standard overriding `defaults.coupler`. |
| `lighting` | `lightingSpec` | no | Structured physical lighting hardware equipment (see below). Distinct from decoder function-key mapping in `digital.functions[]`. |
| `appearance` | `appearanceSpec` | no | Optional unit-specific parametric 2D/3D body proportions overriding article and prototype appearance (`model > prototype`). |
| `livery` | `livery` | no | Optional unit-specific color scheme overriding article and prototype liveries (`model > prototype`). |
| `contents` | string[] | no | Included set items or car descriptions. |
| `physics` | object | no | Optional automation/stopping measurements (see below). |
| `digital` | object | no | `{ decoder?, interface?, protocols?, sound?, decoderRef?, functions? }`. |

### `lighting` Object (`lightingSpec`)

Models **physical lighting hardware** independent of decoder configuration (also applicable to analog locomotives and unpowered passenger/freight cars without `digital.functions[]`). Decoder function-key assignments (`F0`, `F1`, …) live exclusively in `digital.functions[]`. At least one property must be set.

| Field | Type | Semantics |
| --- | --- | --- |
| `technology` | enum | Light emitter technology: `LED` or `BULB`. |
| `headlights` | enum | Physical front headlight arrangement: `NONE`, `SINGLE`, `DUAL`, `TRIPLE`, `QUAD`, or `GENERIC`. |
| `rearLights` | enum | Physical rear/tail light equipment: `NONE`, `PREPARED`, `SINGLE_WHITE`, `DUAL_WHITE`, `SINGLE_RED`, `DUAL_RED`, or `GENERIC`. |
| `directional` | boolean | `true` if headlights/tail lights switch automatically with the direction of travel. |
| `cab` | enum | Driver cab lighting state: `NONE`, `PREPARED` (retrofit-ready), or `INSTALLED` (shared `equipmentState`). |
| `interior` | enum | Passenger/coach interior lighting: `NONE`, `PREPARED` (retrofit-ready), or `INSTALLED`. |
| `features` | enum[] | Unique additional hardware lighting features: `HIGH_BEAM`, `PASSING_LIGHT`, `RUNNING_GEAR`, `FIREBOX`, `ENGINE_ROOM`, `DESTINATION_DISPLAY`. |

### `physics` Object (exact measurement origins)

| Field | Type | Semantics |
| --- | --- | --- |
| `weightGrams` | number > 0 | Total model mass in grams. |
| `bogieSpacingMm` | number > 0 | Center-to-center distance between bogie pivots in mm. |
| `overhangMm` | number >= 0 | Distance from buffer face to outermost axle/bogie pivot in mm. |
| `widthMm` | number > 0 | Maximum body width in mm. |
| `heightMm` | number > 0 | Maximum height above railhead in mm (pantograph lowered). |
| `pickupAxles` | int >= 0 | Number of axles collecting track power. |
| `tractionTires` | int >= 0 | Number of wheels fitted with traction tires. |
| `pickupOffsetFrontMm` | number >= 0 | Distance from **front buffer face** to first current-picking axle/slider in forward direction (mm). |
| `pickupOffsetRearMm` | number >= 0 | Distance from **rear buffer face** to last current-picking axle/slider (mm). |
| `magnetPositionMm` | number >= 0 | Distance from **front buffer face** to mounted reed/Hall magnet (mm). |

### `digitalFunction` Object (`digital.functions[]`)

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `key` | int `0..68` | yes | DCC function key number (`0` = F0, `1` = F1, …). |
| `label` | string | yes | Human-readable label in catalog `lang`. |
| `role` | enum | no | Language-neutral semantic code (`HEADLIGHT`, `HORN`, `SHUNTING_MODE`, …). |
| `momentary` | boolean | no | `true` for push-button/momentary functions; `false`/omitted for latching toggles. |
| `i18n` | `i18nMap` | no | Optional translated function label. |

---

## Example: Complete Mini `vehicle-catalog`

Shows both a single sound-equipped diesel locomotive (with `physics`, semantic function roles, `productUrl`, and `manualUrl`) and a 2-unit fixed railcar trainset:

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/vehicle-catalog.schema.json",
  "omrail": "0.1.0",
  "kind": "vehicle-catalog",
  "id": "demo-vehicles-n",
  "name": "Demo Rolling Stock N",
  "lang": "en",
  "license": "CC0-1.0",
  "makerRef": "maker:example-rail",
  "scale": "N",
  "scaleRatio": 160,
  "gaugeMm": 9.0,
  "powerSystem": "2L-DC",
  "defaults": { "coupler": "NEM 355" },
  "sources": {
    "cat-2025": {
      "type": "MANUFACTURER",
      "kind": "CATALOG",
      "title": "Example Rail Catalog 2025",
      "date": "2025"
    }
  },
  "articles": [
    {
      "id": "demo-vehicles-n:12001",
      "article": "12001",
      "name": "Class 218 Diesel Locomotive",
      "ean": "4012345678901",
      "src": "cat-2025",
      "certainty": "MEASURED",
      "productUrl": "https://example.org/products/12001",
      "manualUrl": "https://example.org/manuals/12001.pdf",
      "units": [
        {
          "id": "loco",
          "kind": "LOCO",
          "traction": "DIESEL",
          "powered": true,
          "railwayRefs": ["railway:db"],
          "eras": ["IV"],
          "axleFormula": "B'B'",
          "lengthMm": 102.5,
          "vmaxKmh": 140,
          "minRadiusMm": 192,
          "lighting": {
            "technology": "LED",
            "headlights": "TRIPLE",
            "rearLights": "DUAL_RED",
            "directional": true
          },
          "physics": {
            "weightGrams": 115,
            "bogieSpacingMm": 53.8,
            "tractionTires": 2,
            "pickupAxles": 4
          },
          "digital": {
            "decoder": "INSTALLED",
            "interface": "Next18",
            "protocols": ["DCC", "RailCom"],
            "sound": "INSTALLED",
            "functions": [
              { "key": 0, "label": "Headlight", "role": "HEADLIGHT" },
              { "key": 1, "label": "Engine sound", "role": "SOUND_MASTER" },
              { "key": 2, "label": "Typhon horn", "role": "HORN", "momentary": true },
              { "key": 3, "label": "Shunting mode", "role": "SHUNTING_MODE" }
            ]
          }
        }
      ]
    },
    {
      "id": "demo-vehicles-n:12002",
      "article": "12002",
      "name": "2-Unit Railcar VT 98 + VS 98",
      "setLengthMm": 175,
      "fixedConsist": false,
      "src": "cat-2025",
      "units": [
        {
          "id": "motor",
          "name": "VT 98 motor unit",
          "runningNumber": "VT 98 9719",
          "kind": "RAILCAR",
          "traction": "DIESEL",
          "powered": true,
          "railwayRefs": ["railway:db"],
          "eras": ["III", "IV"],
          "vmaxKmh": 90,
          "digital": {
            "decoder": "PREPARED",
            "interface": "Next18"
          }
        },
        {
          "id": "control",
          "name": "VS 98 control trailer",
          "runningNumber": "VS 98 004",
          "kind": "CAR",
          "category": "CONTROL_TRAILER",
          "traction": "NONE",
          "powered": false,
          "railwayRefs": ["railway:db"],
          "eras": ["III", "IV"],
          "vmaxKmh": 90
        }
      ]
    }
  ]
}
```
