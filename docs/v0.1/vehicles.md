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

To reference a specific car inside a multi-unit article (e.g., in a layout train consist), append a 1-based unit index:

```text
fleischmann-n:6260006/2
```

For CC0 1.0 hygiene and longevity, **commercial/ephemeral fields (`price`, `status`, `soldPerUnit`) are intentionally excluded**.

---

## Core Enums

* **`unit.kind`:** `LOCO`, `RAILCAR`, `CAR`, `CARSET`
* **`unit.category`:** `STEAM`, `DIESEL`, `ELECTRIC`, `RAILCAR`, `PASSENGER`, `BAGGAGE`, `BOX`, `OPEN`, `TANK`, `HOPPER`, `FLAT`, `FREIGHTMIX`, `MAINTENANCE`, `OTHER`
* **`unit.traction`:** `STEAM`, `DIESEL`, `ELECTRIC`, `HYBRID`, `BATTERY`, `NONE`
* **`unit.era`:** NEM 800 era pattern, e.g. `"III"`, `"IVa"`, `"III-IV"`, `"VI"`
* **`digital.variant`:** `ANALOG`, `INTERFACE`, `DECODER`, `DECODER_SOUND`
* **`digital.functions[].role`:** Language-neutral semantics so control software understands functions regardless of label language:
  `HEADLIGHT`, `REAR_LIGHT`, `CAB_LIGHT`, `INTERIOR_LIGHT`, `SHUNTING_MODE`, `SHUNTING_LIGHT`, `DIRECT_CONTROL`, `SOUND_MASTER`, `HORN`, `WHISTLE`, `BELL`, `BRAKE_SQUEAL`, `STATION_ANNOUNCEMENT`, `COUPLER`, `SMOKE`, `PANTOGRAPH`, `AUX`, `OTHER`.

---

## Optional `physics` Block (Automation & Stopping Accuracy)

For layout control software and accurate stopping at block sensors, units can optionally include:
`weightGrams`, `wheelArrangement`, `bogieSpacingMm`, `overhangMm`, `widthMm`, `heightMm`, `pickupAxles`, `tractionTires`, `pickupOffsetFrontMm`, `pickupOffsetRearMm`, `magnetPositionMm`.

---

## Field-Level Provenance (`prov`)

`article.src` specifies the default source for the entire article. Whenever a single field comes from a different source (e.g. a user caliper measurement or derived prototype speed), record it in `prov`:

```json
"prov": {
  "units[0].lengthMm": "user-measure-1",
  "units[0].digital.interface": "manual-2025"
}
```

The validator enforces that every `prov` key is a valid schema path and every unit index is `< units.length`.

---

## Example: Complete Mini `vehicle-catalog`

Shows both a single sound-equipped diesel locomotive (with `physics`, semantic function roles, and field-level `prov`) and a 2-unit fixed railcar trainset:

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/vehicle-catalog.schema.json",
  "omrail": "0.1.0",
  "kind": "vehicle-catalog",
  "id": "demo-vehicles-n",
  "name": "Demo Rolling Stock N",
  "lang": "en",
  "license": "CC0-1.0",
  "maker": "Example Rail",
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
    },
    "caliper-1": {
      "type": "COMMUNITY_MEASURED",
      "kind": "MEASUREMENT",
      "title": "Digital caliper measurement over buffers",
      "date": "2026-12-01"
    }
  },
  "articles": [
    {
      "id": "demo-vehicles-n:12001",
      "article": "12001",
      "name": "Class 218 Diesel Locomotive",
      "ean": "4012345678901",
      "src": "cat-2025",
      "prov": {
        "units[0].lengthMm": "caliper-1"
      },
      "certainty": "MEASURED",
      "units": [
        {
          "kind": "LOCO",
          "category": "DIESEL",
          "traction": "DIESEL",
          "railway": "DB",
          "era": "IV",
          "lengthMm": 102.5,
          "vmaxKmh": 140,
          "minRadiusMm": 192,
          "lights": "3-headlight / 2-red, direction-dependent",
          "physics": {
            "weightGrams": 115,
            "wheelArrangement": "B'B'",
            "bogieSpacingMm": 53.8,
            "tractionTires": 2,
            "pickupAxles": 4
          },
          "digital": {
            "variant": "DECODER_SOUND",
            "interface": "Next18",
            "protocols": ["DCC", "RailCom"],
            "sound": true,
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
      "setLengthMm": 174,
      "fixedConsist": true,
      "src": "cat-2025",
      "units": [
        {
          "name": "VT 98 motor unit",
          "kind": "RAILCAR",
          "category": "RAILCAR",
          "traction": "DIESEL",
          "railway": "DB",
          "era": "III",
          "lengthMm": 87,
          "vmaxKmh": 90,
          "digital": {
            "variant": "INTERFACE",
            "interface": "Next18"
          }
        },
        {
          "name": "VS 98 control trailer",
          "kind": "RAILCAR",
          "category": "RAILCAR",
          "traction": "NONE",
          "railway": "DB",
          "era": "III",
          "lengthMm": 87,
          "vmaxKmh": 90
        }
      ]
    }
  ]
}
```
