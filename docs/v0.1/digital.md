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

## Complete Field Reference

### `digital-catalog` Root Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail`, `kind`, `id`, `name`, `lang`, `i18n`, `license`, `maker`, `sources`, `extensions` | — | — | Standard envelope (`kind: "digital-catalog"`; omit `maker` for vendor-neutral standards). |
| `domain` | enum | yes | `DECODER`, `FEEDBACK`, `SIGNAL_SYSTEM`, `SIGNAL_HARDWARE`, `COMMAND_STATION`, `ACCESSORY_DECODER`. |
| `items` | array | yes | Typed item objects discriminated by `type`. |

### `decoder` Item & `cvs[]`

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"decoder"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `maker`, `src`, `certainty`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields. |
| `category` | enum | yes | `LOCO`, `FUNCTION`, `SOUND`, `TURNOUT`, `SIGNAL`, `SERVO`. |
| `interface` | string | no | Plug/socket standard (e.g. `Next18`, `PluX16`, `21MTC`, `NEM651`). |
| `protocols` | string[] | yes | Supported track protocols (e.g. `DCC`, `mfx`, `MM`, `RailCom`). |
| `dimensionsMm` | object | no | Physical PCB envelope `{ length, width, height }` in mm. |
| `maxMotorCurrentMa` | int > 0 | no | Continuous max motor output current in mA. |
| `maxTotalCurrentMa` | int > 0 | no | Combined max current across motor and all auxiliary outputs in mA. |
| `auxOutputs` | int >= 0 | no | Number of auxiliary function outputs. |
| `nmraManufacturerId` | int `0..255` | no | NMRA-assigned manufacturer ID reported by CV8. |
| `cvs[].cv` | int `1..1024` | yes | CV register number. |
| `cvs[].bank` | object | no | Optional indexed CV bank selector `{ cv31?, cv32? }` (`0..255` each) for modern multi-bank decoders. |
| `cvs[].name` | string | yes | Human-readable CV name. |
| `cvs[].description` | string | no | Functional explanation of the CV. |
| `cvs[].defaultValue` | int `0..255` | no | Factory default byte value. |
| `cvs[].min`, `cvs[].max` | int `0..255` | no | Valid writable value bounds. |
| `cvs[].readOnly` | boolean | no | `true` for read-only registers (e.g. CV7 firmware version, CV8 manufacturer ID). |
| `cvs[].bitmask[]` | object[] | no | Bit flags `{ bit: 0..7, name, description? }` (`0` = LSB, `7` = MSB). |

### `feedback-module` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"feedback-module"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `maker`, `src`, `certainty`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields. |
| `bus` | enum | yes | `S88`, `S88N`, `LOCONET`, `BIDIB`, `RBUS`, `CAN`, `LCC`, `XPRESSNET`, `MQTT`, `OTHER`. |
| `detectionMethod` | enum | yes | `CURRENT`, `RAILCOM`, `HALL`, `REED`, `OPTICAL`, `CONTACT`, `AXLE_COUNTER`. |
| `channels` | int >= 1 | yes | Number of independent detector channels. |
| `powerSystem` | enum | no | Compatible rail system (`2L-DC`, `3L-AC`, …). |
| `isolatedGroups` | int >= 1 | no | Number of galvanically isolated booster groups supported. |

### `signal-system` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"signal-system"` | yes | Item discriminator. |
| `id`, `name`, `i18n`, `src`, `extensions` | — | `id`, `name` | Standard identity and provenance fields (e.g. `de-hv:system`). |
| `country` | string (2–3 chars) | yes | ISO country code (e.g. `DE`, `AT`, `CH`). |
| `era` | string | no | Prototypical era range (e.g. `III-VI`). |
| `signalTypes` | object[] | yes | Signal categories with `code`, `name`, and `aspects`. `code` is referenced by `layout.digital.signals[].signalType`. |
| `aspects` | object[] | yes | Indications inside each signal type (`code`, `name`, `meaning`, `speedLimitKmh`, `lights`, `i18n`). `meaning` is language-neutral (`STOP`, `PROCEED`, `PROCEED_SLOW`, `EXPECT_STOP`, `EXPECT_PROCEED`, `EXPECT_SLOW`, `SHUNT_STOP`, `SHUNT_PROCEED`, `OTHER`); `lights` is an ordered array of lamp colors (`["green", "yellow"]`). |

### `command-station` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"command-station"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `maker`, `src`, `certainty`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields. |
| `trackProtocols` | string[] | yes | Track-level digital protocols (e.g. `DCC`, `MM`, `mfx`, `SX`). |
| `feedbackBuses` | string[] | yes | Supported feedback buses (e.g. `S88N`, `LOCONET`, `BIDIB`). |
| `hostProtocols` | string[] | yes | Host/network control protocols (e.g. `Z21-UDP`, `SRCP`, `MQTT`). |
| `maxCurrentMa` | int > 0 | no | Integrated booster max output current in mA. |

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
          "bank": { "cv31": 16, "cv32": 0 },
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
