# OpenModelRail Issue-to-Data Mapping Reference

Maps `omrail-report v0.2` domains, subtypes, and flat form field keys to actual
repository files and JSON Schema paths (`spec/v0.1/`).

## 1. Domain → Data Files

| Domain | Subtype | Data File(s) | Schema |
| --- | --- | --- | --- |
| `track` | — | `data/tracks/<catalog-id>.omrail.json` | `spec/v0.1/track-system.schema.json` |
| `track` (missing, no geometry) | — | `data/tracks/missing-tracks.omrail.json` | `spec/v0.1/track-backlog.schema.json` |
| `track` (compatibility) | — | `data/tracks/compatibility.omrail.json` | `spec/v0.1/compatibility.schema.json` |
| `vehicle` | — | `data/vehicles/<catalog-id>.omrail.json` | `spec/v0.1/vehicle-catalog.schema.json` |
| `prototype` | — | `data/prototypes/{de-rail,ch-at-rail,rail-plus,freight-cars,passenger-cars}.omrail.json` | `spec/v0.1/prototype-catalog.schema.json` |
| `signal` (system / aspects) | — | `data/digital/signals/{at-oebb,ch-sbb-l,ch-sbb-n,de-hl,de-hv,de-ks,fr-sncf,gb-br,nl-ns}.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `signal` (hardware articles) | — | `data/digital/signals/{hl-signals,krois-oebb,maerklin,sbb-signals,viessmann}.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `digital` | `COMMAND_STATION` | `data/digital/command-stations/command-stations.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `digital` | `BOOSTER` | `data/digital/boosters/boosters.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `digital` | `FEEDBACK` | `data/digital/feedback/feedback-modules.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `digital` | `DECODER` | `data/digital/decoders/loco-decoders.omrail.json`, `nmra-dcc-baseline.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `digital` | `ACCESSORY_DECODER` | `data/digital/decoders/accessory-decoders.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `digital` | `TURNOUT_DRIVE` | `data/digital/drives/turnout-drives.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |
| `digital` | `REVERSE_LOOP` | `data/digital/reverse-loops/reverse-loops.omrail.json` | `spec/v0.1/digital-hardware.schema.json` |

## 2. Report Field Key → JSON Path

### `track`
- `name`, `kind`, `hand`, `productUrl`, `manualUrl` → `items[].<key>`
- `lengthMm`, `radiusMm`, `angleDeg` → `items[].parametric.<key>` *(also check `items[].geometry.ports` / `paths` when changing geometry!)*
- `frogType`, `drive` → `items[].electric.<key>`
- `buildHeightMm`, `railCode` → catalog root (`doc.<key>`)

### `vehicle`
- `name`, `ean`, `productUrl`, `manualUrl` → `articles[].<key>`
- `runningNumber`, `railways`, `eras`, `lengthMm`, `minRadiusMm`, `prototypeRef` → `articles[].units[0].<key>` (for unsplit sets without `units`, `railways`/`eras`/`prototypeRef` live on `articles[]`; `setLengthMm` is the set-level length)
- `decoder`, `interface`, `sound` → `articles[].units[0].digital.<key>`
- `functions` → `articles[].units[0].digital.functions` (array of `{ key, label, role? }`, sorted ascending by `key` `0..68`; check `tools/data-quality/function-roles.json` for canonical roles)
- Comma-separated strings (`railways`, `eras`) → string arrays (trimmed, deduplicated)

### `prototype`
- `class`, `name`, `kind`, `traction`, `axleFormula`, `lengthMm`, `vmaxKmh`, `powerKw`, `weightTonnes`, `builtFrom`, `builtTo`, `railways`, `eras`, `wikidataId` → `prototypes[].<key>`

### `signal`
- Hardware article (`SIGNAL_HARDWARE`): `maker`, `scale`, `article`, `name`, `signalSystemRef`, `signalTypeCode`, `supportedAspects` (string array), `construction`, `mastType`, `controlMethod`, `heightMm`, `recommendedDecoderRef`, `productUrl`, `manualUrl` → `items[].<key>`
- Signal system (`SIGNAL_SYSTEM`): `signalSystemRef`, `signalTypeCode`, `name`, `supportedAspects` → `items[].signalTypes[]`

### `digital` (all 7 subtypes)
- Common: `maker`, `article`, `name`, `productUrl`, `manualUrl` → `items[].<key>`
- `COMMAND_STATION`: `trackProtocols` (array), `feedbackBuses` (array), `hostProtocols` (array), `maxCurrentMa` (number)
- `BOOSTER`: `boosterBus`, `trackProtocols` (array), `maxCurrentMa` (number), `voltageRange` → `voltageRangeV: { min, max }`
- `FEEDBACK`: `bus`, `detectionMethod`, `channels` (number), `powerSystem`
- `TURNOUT_DRIVE`: `driveType`, `mounting`, `hand`, `frogPolarization` (boolean), `compatibleTrackSystems` (array), `recommendedDecoderRef`
- `REVERSE_LOOP`: `detectionMethod`, `maxCurrentMa` (number), `railComCompatible` (boolean), `powerSystem`
- `DECODER` / `ACCESSORY_DECODER`: `category`, `interface`, `protocols` (array), `maxMotorCurrentMa` (number), `auxOutputs` (number), `nmraManufacturerId` (number)

## 3. Provenance & Certainty (Slim Model)

Keep provenance minimal — use `spec/v0.1/common.schema.json` enums verbatim:

- **`certainty` enum:**
  - `CONFIRMED` — verified against manufacturer catalog, manual, or official datasheet
  - `MEASURED` — physically measured by a contributor (e.g. caliper measurement)
  - `CONFLICTING` — contradictory credible sources
  - `ASSUMED` — plausible report or inferred value without primary verification
- **`sources[key].type` enum:**
  `MANUFACTURER`, `DEALER`, `FORUM`, `COMMUNITY_REPORT`, `COMMUNITY_MEASURED`,
  `DERIVED`, `ASSUMED`, `OTHER`
- **`sources[key].kind` enum (optional):**
  `CATALOG`, `PRICE_LIST`, `PRODUCT_PAGE`, `MANUAL`, `DATABASE`, `MEASUREMENT`
- Direct links (`productUrl`, `manualUrl`) go straight on the item/article
  instead of creating duplicate `sources` entries.
- When citing an issue as provenance, add a shared key like
  `"issue-<nr>"` to `sources`:
  ```json
  "issue-42": {
    "type": "COMMUNITY_REPORT",
    "title": "Portal report Issue #42",
    "date": "2026-12-24",
    "url": "https://github.com/Pleff/openmodelrail/issues/42"
  }
  ```
  (Use `"COMMUNITY_MEASURED"` when the contributor states they physically
  measured the model.)

## 4. Missing Tracks Backlog

If a `missing-article` issue for `domain: "track"` lacks the geometry needed to
add a full `track-system` item, add an entry to
`data/tracks/missing-tracks.omrail.json` with required fields:
`catalogId`, `article`, `name`, `scale`, `gaugeMm`, `reason`
(`MISSING_SOURCE`, `MISSING_GEOMETRY`, `MISSING_SYSTEM`, `SET_OR_PART`,
`NEEDS_MEASUREMENT`), `status` (`OPEN`, `BLOCKED`, `OUT_OF_SCOPE`), `priority`
(`HIGH`, `MEDIUM`, `LOW`), and `neededInfo`.

When an issue supplies the missing data for an existing backlog item, add the
full item to `data/tracks/<catalog-id>.omrail.json` and remove it from
`missing-tracks.omrail.json`.
