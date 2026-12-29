# 3. Digital Hardware & Signal Systems (`digital-catalog`)

Schema: [`digital-hardware.schema.json`](../../spec/v0.1/digital-hardware.schema.json)  
Back to: [Format Overview](README.md)

---

## Domains & Item Types

A `digital-catalog` declares its `domain` (`DECODER`, `FEEDBACK`, `SIGNAL_SYSTEM`, `SIGNAL_HARDWARE`, `COMMAND_STATION`, `BOOSTER`, `ACCESSORY_DECODER`, `TURNOUT_DRIVE`, or `REVERSE_LOOP`) and contains one or more typed items:

| Item `type` | Purpose | Key Fields |
| --- | --- | --- |
| `decoder` | Loco, function, sound, turnout, signal, or servo decoders | `category`, `interface`, `protocols`, `dimensionsMm`, `maxMotorCurrentMa`, `auxOutputs`, `nmraManufacturerId`, **`cvs[]`** (with optional `bitmask[]`) |
| `feedback-module` | Track occupancy / position detectors | `bus` (`S88`, `S88N`, `LOCONET`, `BIDIB`, `RBUS`, `CAN`, `LCC`, `XPRESSNET`, `MQTT`, `OTHER`), `detectionMethod` (`CURRENT`, `RAILCOM`, `HALL`, `REED`, `OPTICAL`, `CONTACT`, `AXLE_COUNTER`), `channels`, `isolatedGroups` |
| `signal-system` | Country/era signaling rules & aspects | `country`, `era`, `signalTypes[]` → `aspects[]` (`code`, `name`, `meaning`, `speedLimitKmh`, `lights`) |
| `signal-hardware` | Concrete model railway signal articles | `scale`, `signalSystemRef`, `signalTypeCode`, `supportedAspects`, `construction`, `mastType`, `controlMethod`, `recommendedDecoderRef`, `protocols`, `dccAddresses`, `heightMm` |
| `command-station` | Digital central units & protocol bridges | `trackProtocols[]`, `feedbackBuses[]`, `hostProtocols[]`, `maxCurrentMa` |
| `booster` | External track power amplifiers | `trackProtocols[]`, `boosterBus`, `maxCurrentMa`, `railComCutout`, `adjustableVoltage`, `voltageRangeV`, `shortCircuitDetection` |
| `turnout-drive` | Electric turnout motors, solenoids & servos | `driveType`, `mounting`, `hand`, `frogPolarization`, `endSwitch`, `feedbackContacts`, `integratedDecoder`, `recommendedDecoderRef`, `universal`, `compatibleTrackSystems[]` |
| `reverse-loop` | Automatic reverse loop polarity-reversing modules | `detectionMethod`, `maxCurrentMa`, `railComCompatible`, `powerSystem` |

---

## Complete Field Reference

### `digital-catalog` Root Object

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `omrail`, `kind`, `id`, `name`, `lang`, `i18n`, `license`, `makerRef`, `sources`, `extensions` | — | — | Standard envelope (`kind: "digital-catalog"`; omit `makerRef` for vendor-neutral standards). |
| `domain` | enum | yes | `DECODER`, `FEEDBACK`, `SIGNAL_SYSTEM`, `SIGNAL_HARDWARE`, `COMMAND_STATION`, `BOOSTER`, `ACCESSORY_DECODER`, `TURNOUT_DRIVE`, `REVERSE_LOOP`. |
| `items` | array | yes | Typed item objects discriminated by `type`. |

### `decoder` Item & `cvs[]`

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"decoder"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `makerRef`, `src`, `certainty`, `productUrl`, `manualUrl`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields (optional direct `productUrl` and `manualUrl` HTTP/HTTPS links). |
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
| `id`, `article`, `name`, `i18n`, `makerRef`, `src`, `certainty`, `productUrl`, `manualUrl`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields (optional direct `productUrl` and `manualUrl` HTTP/HTTPS links). |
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
| `aspects` | object[] | yes | Indications inside each signal type (`code`, `name`, `meaning`, `speedLimitKmh`, `lights`, `i18n`). `meaning` is language-neutral (`STOP`, `PROCEED`, `PROCEED_SLOW`, `EXPECT_STOP`, `EXPECT_PROCEED`, `EXPECT_SLOW`, `SHUNT_STOP`, `SHUNT_PROCEED`, `OTHER`); `lights` is an ordered array of lamp colors (`red`, `green`, `yellow`, `white`, `blue`, `off`, `flashing-red`, `flashing-green`, `flashing-yellow`, `flashing-white`). |

### `signal-hardware` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"signal-hardware"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `makerRef`, `src`, `certainty`, `productUrl`, `manualUrl`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields (optional direct `productUrl` and `manualUrl` HTTP/HTTPS links). |
| `scale` | enum | yes | Model scale designation (`H0`, `N`, `TT`, …). |
| `signalSystemRef` | globalId | yes | Reference to an abstract `signal-system` entry (e.g. `de-hv:system`). |
| `signalTypeCode` | string | yes | Signal category code within the referenced `signal-system` (e.g. `MAIN`, `DISTANT`, `SHUNT`). |
| `supportedAspects` | string[] | yes | Unique aspect codes supported by this physical signal (must exist in the referenced signal type). |
| `construction` | enum | no | `LIGHT`, `SEMAPHORE`, `DWARF`, `GANTRY`, `OTHER`. |
| `mastType` | enum | no | `FLAT`, `LATTICE`, `GANTRY`, `DWARF`, `WALL`, `OTHER`. |
| `controlMethod` | enum | yes | `DIGITAL_DECODER`, `MULTIPLEX`, `CONVENTIONAL_DC`, `SOLENOID`, `SERVO`, `MOTOR`, `OTHER`. |
| `recommendedDecoderRef` | globalId | no | Optional reference to a recommended accessory or signal decoder (e.g. `roco:10837`). |
| `protocols` | string[] | no | Supported digital protocols when fitted with a decoder (e.g. `DCC`, `MM`, `mfx`). |
| `dccAddresses` | int >= 1 | no | Number of consecutive accessory decoder addresses used. |
| `heightMm` | number > 0 | no | Overall mast height above track base in mm. |

### `command-station` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"command-station"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `makerRef`, `src`, `certainty`, `productUrl`, `manualUrl`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields (optional direct `productUrl` and `manualUrl` HTTP/HTTPS links). |
| `trackProtocols` | string[] | yes | Track-level digital protocols (e.g. `DCC`, `MM`, `mfx`, `SX`). |
| `feedbackBuses` | string[] | yes | Supported feedback buses (e.g. `S88N`, `LOCONET`, `BIDIB`). |
| `hostProtocols` | string[] | yes | Host/network control protocols (e.g. `Z21-UDP`, `SRCP`, `MQTT`). |
| `maxCurrentMa` | int > 0 | no | Integrated booster max output current in mA. |

### `booster` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"booster"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `makerRef`, `src`, `certainty`, `productUrl`, `manualUrl`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields (optional direct `productUrl` and `manualUrl` HTTP/HTTPS links). |
| `trackProtocols` | string[] | yes | Supported track-level digital protocols amplified by the booster. |
| `boosterBus` | enum | no | `CDE`, `LOCONET`, `CAN`, `BIDIB`, `BBUS`, `ECOSLINK`, `MAERKLIN_BUS`, `TRACK_SNIFFER`, `OTHER`. |
| `maxCurrentMa` | int > 0 | yes | Continuous max booster output current in mA. |
| `railComCutout` | boolean | no | `true` if the booster supports the DCC RailCom cutout. |
| `adjustableVoltage` | boolean | no | `true` if output voltage can be adjusted. |
| `voltageRangeV` | object | no | Output voltage range `{ min, max }` in volts (`min` <= `max`). |
| `shortCircuitDetection` | boolean | no | `true` if integrated short-circuit detection/cutout is provided. |

### `turnout-drive` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"turnout-drive"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `makerRef`, `src`, `certainty`, `productUrl`, `manualUrl`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields (optional direct `productUrl` and `manualUrl` HTTP/HTTPS links). |
| `driveType` | enum | yes | `SOLENOID`, `MOTOR`, `SERVO`, or `MEMORY_WIRE`. |
| `mounting` | enum | yes | `CLIP_ON`, `UNDER_TABLE`, `SURFACE`, or `BEDDING_INTEGRATED`. |
| `hand` | enum | no | Optional turnout hand orientation (`UNIVERSAL`, `LEFT`, `RIGHT`) when separate left/right drives exist. |
| `frogPolarization` | boolean | no | `true` if an integrated switch contact polarizes conductive frogs. |
| `endSwitch` | boolean | no | `true` if integrated end-position cutoff switches are included. |
| `feedbackContacts` | int >= 0 | no | Number of auxiliary SPDT contacts for position feedback or frog switching. |
| `integratedDecoder` | boolean | no | `true` if a digital accessory decoder is built into the drive unit. |
| `protocols` | string[] | no | Supported digital protocols when `integratedDecoder` is `true`. |
| `recommendedDecoderRef` | globalId | no | Optional global ID of a recommended accessory or servo decoder. |
| `universal` | boolean | no | `true` for universal under-table drives compatible with most track systems. |
| `compatibleTrackSystems` | slug[] | no | Explicit list of compatible `track-system` catalog IDs (e.g. `h0-maerklin-c`, `n-minitrix`). |

### `reverse-loop` Item

| Field | Type | Req. | Semantics |
| --- | --- | --- | --- |
| `type` | `"reverse-loop"` | yes | Item discriminator. |
| `id`, `article`, `name`, `i18n`, `makerRef`, `src`, `certainty`, `productUrl`, `manualUrl`, `extensions` | — | `id`, `article`, `name` | Standard identity and provenance fields (optional direct `productUrl` and `manualUrl` HTTP/HTTPS links). |
| `detectionMethod` | enum | yes | Polarity-reversal detection method: `SHORT_CIRCUIT`, `SENSOR_TRACK`, or `CURRENT`. |
| `maxCurrentMa` | int > 0 | yes | Continuous maximum track current handled by the module in mA. |
| `railComCompatible` | boolean | no | `true` if the module transparently supports the DCC RailCom cutout. |
| `powerSystem` | enum | no | Compatible rail power system (typically `2L-DC`). |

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

---

## Example 5: Turnout Drive Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-turnout-drives",
  "name": "Example Turnout Drive",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "TURNOUT_DRIVE",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "turnout-drive",
      "id": "example-drive:u1",
      "article": "u1",
      "name": "Example Motor Under-Table Drive",
      "driveType": "MOTOR",
      "mounting": "UNDER_TABLE",
      "hand": "UNIVERSAL",
      "frogPolarization": true,
      "endSwitch": true,
      "feedbackContacts": 2,
      "universal": true,
      "compatibleTrackSystems": ["h0-tillig-elite"],
      "recommendedDecoderRef": "esu:51830",
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

---

## Example 6: Reverse Loop Module Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-reverse-loops",
  "name": "Example Reverse Loop Module",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "REVERSE_LOOP",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "reverse-loop",
      "id": "example-rl:rl-1",
      "article": "rl-1",
      "name": "Example Sensor-Track Reverse Loop Module",
      "detectionMethod": "SENSOR_TRACK",
      "maxCurrentMa": 5000,
      "railComCompatible": true,
      "powerSystem": "2L-DC",
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

For real signal-system and occupancy-feedback files in this repository, see [`data/digital/signals/de-hv.omrail.json`](../../data/digital/signals/de-hv.omrail.json) and [`data/digital/feedback/feedback-modules.omrail.json`](../../data/digital/feedback/feedback-modules.omrail.json).

---

## Example 3: Booster Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-booster",
  "name": "Example DCC Track Booster",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "BOOSTER",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "booster",
      "id": "example-booster:b-3a",
      "article": "b-3a",
      "name": "Example 3 A Dual Booster",
      "trackProtocols": ["DCC", "RailCom"],
      "boosterBus": "CAN",
      "maxCurrentMa": 3000,
      "railComCutout": true,
      "adjustableVoltage": true,
      "voltageRangeV": { "min": 12, "max": 20 },
      "shortCircuitDetection": true,
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

---

## Example 5: Turnout Drive Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-turnout-drives",
  "name": "Example Turnout Drive",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "TURNOUT_DRIVE",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "turnout-drive",
      "id": "example-drive:u1",
      "article": "u1",
      "name": "Example Motor Under-Table Drive",
      "driveType": "MOTOR",
      "mounting": "UNDER_TABLE",
      "hand": "UNIVERSAL",
      "frogPolarization": true,
      "endSwitch": true,
      "feedbackContacts": 2,
      "universal": true,
      "compatibleTrackSystems": ["h0-tillig-elite"],
      "recommendedDecoderRef": "esu:51830",
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

---

## Example 6: Reverse Loop Module Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-reverse-loops",
  "name": "Example Reverse Loop Module",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "REVERSE_LOOP",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "reverse-loop",
      "id": "example-rl:rl-1",
      "article": "rl-1",
      "name": "Example Sensor-Track Reverse Loop Module",
      "detectionMethod": "SENSOR_TRACK",
      "maxCurrentMa": 5000,
      "railComCompatible": true,
      "powerSystem": "2L-DC",
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

---

## Example 4: Signal Hardware Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-signal-hardware",
  "name": "Example H0 Light Signal",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "SIGNAL_HARDWARE",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "signal-hardware",
      "id": "example-sig-h0:4011",
      "article": "4011",
      "name": "Example DB H/V Entry Signal",
      "scale": "H0",
      "signalSystemRef": "de-hv:system",
      "signalTypeCode": "MAIN",
      "supportedAspects": ["Hp0", "Hp1", "Hp2"],
      "construction": "LIGHT",
      "mastType": "FLAT",
      "controlMethod": "DIGITAL_DECODER",
      "recommendedDecoderRef": "roco:10837",
      "protocols": ["DCC", "MM"],
      "dccAddresses": 2,
      "heightMm": 95,
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

---

## Example 5: Turnout Drive Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-turnout-drives",
  "name": "Example Turnout Drive",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "TURNOUT_DRIVE",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "turnout-drive",
      "id": "example-drive:u1",
      "article": "u1",
      "name": "Example Motor Under-Table Drive",
      "driveType": "MOTOR",
      "mounting": "UNDER_TABLE",
      "hand": "UNIVERSAL",
      "frogPolarization": true,
      "endSwitch": true,
      "feedbackContacts": 2,
      "universal": true,
      "compatibleTrackSystems": ["h0-tillig-elite"],
      "recommendedDecoderRef": "esu:51830",
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```

---

## Example 6: Reverse Loop Module Catalog

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
  "omrail": "0.1.0",
  "kind": "digital-catalog",
  "id": "demo-reverse-loops",
  "name": "Example Reverse Loop Module",
  "lang": "en",
  "license": "CC0-1.0",
  "domain": "REVERSE_LOOP",
  "sources": {
    "spec": { "type": "ASSUMED", "title": "Illustrative reference entry" }
  },
  "items": [
    {
      "type": "reverse-loop",
      "id": "example-rl:rl-1",
      "article": "rl-1",
      "name": "Example Sensor-Track Reverse Loop Module",
      "detectionMethod": "SENSOR_TRACK",
      "maxCurrentMa": 5000,
      "railComCompatible": true,
      "powerSystem": "2L-DC",
      "src": "spec",
      "certainty": "ASSUMED"
    }
  ]
}
```
