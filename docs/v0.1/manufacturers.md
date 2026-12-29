# 7. Model-Railway Manufacturers & Brands (`manufacturer-catalog`)

Scale-independent reference catalog of model-railway manufacturers and brands (tracks, rolling stock, digital hardware, signals, scenery, and accessories). Real-world prototype builders (e.g. Borsig, Henschel, Siemens, SLM) are intentionally excluded so the catalog stays focused on the model-railway industry.

* **JSON Schema:** [`spec/v0.1/manufacturer-catalog.schema.json`](../../spec/v0.1/manufacturer-catalog.schema.json)
* **Shared definitions:** [`spec/v0.1/common.schema.json`](../../spec/v0.1/common.schema.json) (`makerRefList`, `railwayI18nMap`)
* **Catalog file:** `data/manufacturers/manufacturers.omrail.json` (`id: "maker"`, global IDs `maker:<slug>`)

---

## 1. Why a Separate Manufacturer Catalog?

1. **Stable global IDs (`makerRef`):** Track systems (`track-system`), rolling stock catalogs (`vehicle-catalog`), digital catalogs (`digital-catalog`, top-level and item-level), and track backlog items (`track-backlog`) reference canonical IDs such as `maker:maerklin`, `maker:roco`, or `maker:esu` instead of repeating free-text strings.
2. **Compound-brand consolidation:** Mixed or product-line names resolve to a single primary brand (e.g. `n-minitrix` → `maker:minitrix`, `h0-shinohara-code70` → `maker:shinohara`, `h0-walthers-*` → `maker:walthers`).
3. **Aliases & importer matching:** Alternative spellings and legal names (`Maerklin`, `Märklin & Cie.`, `Electronic Solutions Ulm`) live in `aliases` for search and import matching.
4. **NMRA CV 8 directory:** Optional `nmraManufacturerId` (`1..255`) records the official NMRA S-9.2.2 Appendix A DCC manufacturer ID reported in CV 8.
5. **Corporate genealogy:** `parentRef`, `predecessorRefs`, and `successorRefs` model holding groups, acquisitions, and brand lineage (e.g. `maker:trix`, `maker:minitrix`, and `maker:lgb` → `maker:maerklin`; `maker:roco` and `maker:fleischmann` → `maker:modelleisenbahn-gmbh`; `maker:arnold`, `maker:jouef`, and `maker:lima` → `maker:hornby`).
6. **Clean boundary:** Source attribution `sources.*.maker` remains free text, and real-world locomotive/wagon builders remain out of scope.

---

## 2. Document Envelope (`manufacturer-catalog`)

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `$schema` | string | no | Schema URI (`https://openmodelrail.org/schema/v0.1/manufacturer-catalog.schema.json`). |
| `omrail` | string | **yes** | Format version (`"0.1.0"`). |
| `revision` | string | no | Optional immutable catalog revision identifier. |
| `kind` | const | **yes** | Fixed to `"manufacturer-catalog"`. |
| `id` | slug | **yes** | Catalog slug used as ID namespace prefix (e.g. `"maker"`). |
| `name` | string | **yes** | Display name of the manufacturer catalog. |
| `lang` | langTag | **yes** | Primary BCP 47 language tag (e.g. `"de"`). |
| `i18n` | i18nMap | no | Optional translations for catalog name or notes. |
| `license` | string | no | SPDX license identifier (`"CC0-1.0"`). |
| `note` | string | no | Scope note covering catalog conventions. |
| `sources` | sourcesMap | no | Shared register of reference sources cited via `src`. |
| `manufacturers` | manufacturerItem[] | **yes** | Non-empty list of canonical model-railway manufacturers and brands. |
| `extensions` | object | no | Optional app-specific extension namespace. |

---

## 3. Manufacturer Entry Fields (`manufacturerItem`)

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | globalId | **yes** | Globally unique ID formatted as `<catalog-id>:<code>` (e.g. `maker:maerklin`). |
| `code` | slug | **yes** | URL-safe lowercase identifier unique within this catalog (e.g. `maerklin`). |
| `shortName` | string | **yes** | Compact canonical brand name shown in badges and tables (e.g. `Märklin`, `Roco`, `ESU`). |
| `name` | string | **yes** | Full official company or brand name in the catalog's primary language. |
| `aliases` | string[] | no | Unique alternative spellings, legal names, or legacy labels for search and importer matching. |
| `i18n` | railwayI18nMap | no | Optional localized `shortName`, `name`, and `note` keyed by BCP 47 language tag. |
| `domains` | enum[] | no | Product domains covered by the brand: `TRACKS`, `VEHICLES`, `DIGITAL`, `SIGNALS`, `SCENERY`, `ACCESSORIES`. |
| `country` | string | no | ISO 3166-1 alpha-2 country code where the manufacturer is headquartered (e.g. `DE`, `AT`, `JP`, `US`). |
| `founded` | integer | no | Founding year (`1800..2100`). |
| `dissolved` | integer | no | Year the manufacturer ceased independent operations or was dissolved (`1800..2100`). |
| `nmraManufacturerId` | integer | no | Official NMRA S-9.2.2 Appendix A DCC CV 8 manufacturer ID (`1..255`), when assigned. |
| `parentRef` | globalId | no | Optional global ID of the parent company or holding group (e.g. `maker:maerklin` for `maker:trix`). |
| `predecessorRefs` | makerRefList | no | Optional global IDs of predecessor manufacturers merged or renamed into this entry. |
| `successorRefs` | makerRefList | no | Optional global IDs of successor manufacturers replacing this entry. |
| `wikidataId` | string | no | Optional verified Wikidata entity ID (`^Q[1-9][0-9]*$`). |
| `website` | httpUrl | no | Optional official website URL. |
| `src` | string | no | Optional key into catalog `sources` register. |
| `certainty` | certainty | no | Confidence level (`CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`). |
| `note` | string | no | Optional factual note on brand history, ownership, or disambiguation. |
| `extensions` | object | no | Optional app-specific extension data. |

---

## 4. Example: Minimal `manufacturer-catalog`

```json omrail-example
{
  "$schema": "https://openmodelrail.org/schema/v0.1/manufacturer-catalog.schema.json",
  "omrail": "0.1.0",
  "kind": "manufacturer-catalog",
  "id": "maker",
  "name": "Example Manufacturer Catalog",
  "lang": "de",
  "license": "CC0-1.0",
  "sources": {
    "nmra-cv8": {
      "type": "OTHER",
      "kind": "MANUAL",
      "title": "NMRA S-9.2.2 Appendix A Manufacturer IDs",
      "url": "https://www.nmra.org/manufacturer-id-numbers"
    }
  },
  "manufacturers": [
    {
      "id": "maker:maerklin",
      "code": "maerklin",
      "shortName": "Märklin",
      "name": "Gebr. Märklin & Cie. GmbH",
      "aliases": ["Maerklin", "Märklin & Cie."],
      "domains": ["TRACKS", "VEHICLES", "DIGITAL"],
      "country": "DE",
      "founded": 1859,
      "nmraManufacturerId": 131,
      "wikidataId": "Q170127",
      "website": "https://www.maerklin.de/",
      "src": "nmra-cv8",
      "certainty": "CONFIRMED"
    },
    {
      "id": "maker:trix",
      "code": "trix",
      "shortName": "Trix",
      "name": "Trix Modelleisenbahn (Märklin)",
      "domains": ["TRACKS", "VEHICLES"],
      "country": "DE",
      "founded": 1935,
      "nmraManufacturerId": 131,
      "parentRef": "maker:maerklin",
      "wikidataId": "Q566514",
      "website": "https://www.trix.de/",
      "src": "nmra-cv8",
      "certainty": "CONFIRMED"
    }
  ]
}
```
