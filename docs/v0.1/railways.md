# 6. Railway Operators & Administrations (`railway-catalog`)

Scale- and manufacturer-independent reference catalog of railway operators, state administrations, regional lines, wagon keepers, lessors, infrastructure managers, and heritage railways.

* **JSON Schema:** [`spec/v0.1/railway-catalog.schema.json`](../../spec/v0.1/railway-catalog.schema.json)
* **Shared definitions:** [`spec/v0.1/common.schema.json`](../../spec/v0.1/common.schema.json) (`railwayRefList`, `railwayI18nMap`)
* **Catalog file:** `data/railways/railways.omrail.json` (`id: "railway"`, global IDs `railway:<slug>`)

---

## 1. Why a Separate Railway Catalog?

1. **Stable global IDs (`railwayRefs`):** Vehicle catalogs, prototype catalogs, and signal systems reference canonical IDs such as `railway:db-ag`, `railway:oebb`, or `railway:sbb` instead of repeating free-text strings.
2. **Homonym disambiguation:** Distinct railways sharing similar abbreviations stay cleanly separated:
   * `railway:oebb` (`ÖBB`, Österreichische Bundesbahnen, `AT`) vs. `railway:oebb-ch` (`OeBB`, Oensingen-Balsthal-Bahn, `CH`)
   * `railway:ns` (`NS`, Nederlandse Spoorwegen, `NL`) vs. `railway:ns-us` (`Norfolk Southern`, `US`)
3. **Aliases & importer matching:** Alternative codes, historical abbreviations, and ASCII variants (`CFF`, `FFS`, `NMBS`, `MAV`, `KBSB`, `KPEV`) live in `aliases` so search and data imports resolve to the same canonical entity.
4. **Multilingual display (`i18n`):** Language-dependent abbreviations and full names are stored via `railwayI18nMap` (`shortName`, `name`, `note`) — for example, `railway:sbb` renders as `SBB` (DE/EN), `CFF` (FR), and `FFS` (IT); `railway:sncb` renders as `SNCB` (FR/DE/EN) and `NMBS` (NL).
5. **Corporate & historical genealogy:** `parentRef`, `predecessorRefs`, and `successorRefs` model groups, mergers, and rebrandings (e.g., `railway:db-ag` succeeds `railway:db` and `railway:dr`; `railway:mgb` succeeds `railway:fo` and `railway:bvz`).

---

## 2. Document Envelope (`railway-catalog`)

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `$schema` | string | no | Schema URI (`https://openmodelrail.org/schema/v0.1/railway-catalog.schema.json`). |
| `omrail` | string | **yes** | Format version (`"0.1.0"`). |
| `revision` | string | no | Optional immutable catalog revision identifier. |
| `kind` | const | **yes** | Fixed to `"railway-catalog"`. |
| `id` | slug | **yes** | Catalog slug used as ID namespace prefix (e.g. `"railway"`). |
| `name` | string | **yes** | Display name of the railway catalog. |
| `lang` | langTag | **yes** | Primary BCP 47 language tag (e.g. `"de"`). |
| `i18n` | i18nMap | no | Optional translations for catalog name or notes. |
| `license` | string | no | SPDX license identifier (`"CC0-1.0"`). |
| `note` | string | no | Scope note covering catalog conventions. |
| `sources` | sourcesMap | no | Shared register of reference sources cited via `src`. |
| `railways` | railwayItem[] | **yes** | Non-empty list of canonical railway entries. |
| `extensions` | object | no | Optional app-specific extension namespace. |

---

## 3. Railway Entry Fields (`railwayItem`)

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | globalId | **yes** | Globally unique ID formatted as `<catalog-id>:<code>` (e.g. `railway:sbb`). |
| `code` | slug | **yes** | Lowercase URL-safe identifier unique within the catalog (e.g. `sbb`). |
| `shortName` | string | **yes** | Compact canonical abbreviation or brand name for badges and tables (e.g. `SBB`, `DB AG`, `ÖBB`). |
| `name` | string | **yes** | Full official name in the catalog's primary language (`lang`). |
| `aliases` | string[] | no | Unique alternative abbreviations, historical codes, or ASCII variants for search and matching. |
| `i18n` | railwayI18nMap | no | Optional localized `shortName`, `name`, and `note` keyed by BCP 47 language tag. |
| `kind` | enum | no | `STATE`, `REGIONAL`, `PRIVATE_OPERATOR`, `FREIGHT_OPERATOR`, `LESSOR`, `INFRASTRUCTURE`, `HERITAGE`, `INDUSTRIAL`, or `GENERIC`. |
| `countries` | string[] | no | ISO 3166-1 alpha-2 country code(s) (e.g. `["CH"]`, `["AT", "HU"]`). |
| `uicCode` | string | no | Optional 4-digit UIC/RICS company code (e.g. `"0085"`). |
| `vkm` | string | no | Optional ERA Vehicle Keeper Marking (e.g. `"CH-SBB"`, `"D-DB"`). |
| `founded` | integer | no | Founding year (`1800..2100`). |
| `dissolved` | integer | no | Dissolution, merger, or rebranding year (`1800..2100`, must be `>= founded`). |
| `eras` | eraList | no | NEM 800 eras in which the railway operated. |
| `parentRef` | globalId | no | Optional global ID of the parent group or holding railway. |
| `predecessorRefs` | railwayRefList | no | Optional global IDs of predecessor railways merged or rebranded into this entry. |
| `successorRefs` | railwayRefList | no | Optional global IDs of successor railways replacing this entry. |
| `wikidataId` | string | no | Optional verified Wikidata entity ID (`^Q[1-9][0-9]*$`). |
| `website` | httpUrl | no | Optional official website URL. |
| `src` | string | no | Optional source key into `sources`. |
| `certainty` | certainty | no | Confidence level (`CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`). |
| `note` | string | no | Factual note on history, naming, or disambiguation. |
| `extensions` | object | no | Optional app-specific extension data. |

---

## 4. Referencing Railways (`railwayRefs`)

Prototypes (`prototype-catalog`), vehicles (`vehicle-catalog` at article or unit level), and signal systems (`digital-catalog` `signal-system` items) reference railway entries using `railwayRefs`:

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/railway-catalog.schema.json",
  "omrail": "0.1.0",
  "kind": "railway-catalog",
  "id": "railway",
  "name": "Example Railway Catalog",
  "lang": "de",
  "license": "CC0-1.0",
  "sources": {
    "wikidata": {
      "type": "OTHER",
      "kind": "DATABASE",
      "title": "Wikidata Entity Registry",
      "url": "https://www.wikidata.org/"
    }
  },
  "railways": [
    {
      "id": "railway:sbb",
      "code": "sbb",
      "shortName": "SBB",
      "name": "Schweizerische Bundesbahnen",
      "aliases": ["CFF", "FFS", "SBB CFF FFS"],
      "i18n": {
        "en": { "shortName": "SBB", "name": "Swiss Federal Railways" },
        "fr": { "shortName": "CFF", "name": "Chemins de fer fédéraux suisses" },
        "it": { "shortName": "FFS", "name": "Ferrovie federali svizzere" }
      },
      "kind": "STATE",
      "countries": ["CH"],
      "uicCode": "0085",
      "vkm": "CH-SBB",
      "founded": 1902,
      "eras": ["I", "II", "III", "IV", "V", "VI"],
      "wikidataId": "Q83835",
      "website": "https://www.sbb.ch/",
      "src": "wikidata",
      "certainty": "CONFIRMED"
    },
    {
      "id": "railway:sbb-cargo",
      "code": "sbb-cargo",
      "shortName": "SBB Cargo",
      "name": "SBB Cargo AG",
      "i18n": {
        "fr": { "shortName": "CFF Cargo", "name": "CFF Cargo SA" },
        "it": { "shortName": "FFS Cargo", "name": "FFS Cargo SA" }
      },
      "kind": "FREIGHT_OPERATOR",
      "countries": ["CH"],
      "vkm": "CH-SBBC",
      "founded": 1999,
      "eras": ["V", "VI"],
      "parentRef": "railway:sbb",
      "certainty": "CONFIRMED"
    }
  ]
}
```
