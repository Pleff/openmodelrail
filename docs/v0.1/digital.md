# 3. Digital Hardware & Signal Systems (`digital-catalog`)

Schema: [`digital-hardware.schema.json`](../../spec/v0.1/digital-hardware.schema.json)  
Back to: [Format Overview](README.md)

---

## Domains & Item Types

A `digital-catalog` declares its `domain` (`DECODER`, `FEEDBACK`, `SIGNAL_SYSTEM`, `SIGNAL_HARDWARE`, `COMMAND_STATION`, or `ACCESSORY_DECODER`) and contains one or more typed items:

| Item `type` | Purpose | Key Fields |
| --- | --- | --- |
| `decoder` | Loco, function, sound, turnout, signal, or servo decoders | `category`, `interface`, `protocols`, `dimensionsMm`, `maxMotorCurrentMa`, `auxOutputs`, `nmraManufacturerId`, **`cvs[]`** (with optional `bitmask[]`) |
| `feedback-module` | Track occupancy / position detectors | `bus` (`S88`, `S88N`, `LOCONET`, `BIDIB`, `RBUS`, `CAN`, `LCC`, `XPRESSNET`, `MQTT`, `OTHER`), `detectionMethod` (`CURRENT`, `RAILCOM`, `HALL`, `REED`, `OPTICAL`, `CONTACT`, `AXLE_COUNTER`), `channels`, `isolatedGroups` |
| `signal-system` | Country/era signaling rules & aspects | `country`, `era`, `signalTypes[]` → `aspects[]` (`code`, `name`, `meaning`, `speedLimitKmh`, `lights`) |
| `command-station` | Digital central units & protocol bridges | `trackProtocols[]`, `feedbackBuses[]`, `hostProtocols[]`, `maxCurrentMa` |

---

## Example 1: Decoder Catalog with CVs & Bitmask

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-decoder",
  "name": "Example DCC Next18 Decoder",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "DECODER",
  "sources": {
    "nmra": {
      "type": "OTHER",
      "kind": "MANUAL",
      "title": "NMRA S-9.2.2 DCC Configuration Variables"
    }
  },
  "items": [
    {
      "type": "decoder",
      "id": "example-dcc:n18-loco",
      "article": "n18-loco",
      "name": "Example Next18 4-Function Decoder",
      "category": "LOCO",
      "interface": "Next18",
      "protocols": ["DCC", "RailCom"],
      "dimensionsMm": { "length": 15.0, "width": 9.5, "height": 2.8 },
      "maxMotorCurrentMa": 800,
      "auxOutputs": 4,
      "src": "nmra",
      "certainty": "ASSUMED",
      "cvs": [
        {
          "cv": 1,
          "name": "Primary Address",
          "defaultValue": 3,
          "min": 1,
          "max": 127
        },
        {
          "cv": 29,
          "name": "Configuration Data #1",
          "defaultValue": 6,
          "min": 0,
          "max": 255,
          "bitmask": [
            { "bit": 0, "name": "Direction", "description": "0 = normal, 1 = reversed" },
            { "bit": 1, "name": "Speed Steps", "description": "0 = 14, 1 = 28/128" },
            { "bit": 5, "name": "Address Mode", "description": "0 = CV1, 1 = CV17/CV18" }
          ]
        }
      ]
    }
  ]
}
```

---

## Example 2: Command Station Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-command-station",
  "name": "Example Multi-Protocol Command Station",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "COMMAND_STATION",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "command-station",
      "id": "example-cs:hub-1",
      "article": "hub-1",
      "name": "Example Central Unit",
      "trackProtocols": ["DCC", "MM", "mfx"],
      "feedbackBuses": ["S88N", "LOCONET", "BIDIB"],
      "hostProtocols": ["Z21-UDP", "SRCP", "MQTT"],
      "maxCurrentMa": 3200,
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

For real signal-system and occupancy-feedback files in this repository, see [`data/digital/signals/de-hv.omrail.json`](../../data/digital/signals/de-hv.omrail.json) and [`data/digital/feedback/generic-occupancy.omrail.json`](../../data/digital/feedback/generic-occupancy.omrail.json).
