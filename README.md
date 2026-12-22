# OpenModelRail (`omrail`)

> [!WARNING]
> **Under Development (Pre-release Draft)** — Schemas, field names, catalog IDs, and data structures are actively evolving and **may change without notice**. Please do not rely on this draft as a stable production API yet.

**OpenModelRail (`omrail`)** is an open, machine- and AI-readable data standard and curated baseline dataset for model railway software — covering **track systems**, **rolling stock**, **digital control hardware**, and **layout exchange**.

> **Status:** `v0.1` (Under Development — unstable draft; breaking changes expected)  
> **Web Portal & Static API:** <https://pleff.github.io/openmodelrail/> *(enable GitHub Pages → Source: GitHub Actions)*  
> **Deutsche Einführung:** [README.de.md](README.de.md) · **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md)

## Why OpenModelRail?

Modern model railway planners, layout controllers, decoder programmers, inventory apps, and AI-assisted hobby projects all need accurate, structured reference data — yet existing formats are fragmented across proprietary CAD tools and tool-specific XML dialects.

OpenModelRail provides:

1. **JSON + JSON Schema (Draft 2020-12)** — validate and generate types in any language (TypeScript, Python, Java, Rust, C#).
2. **Dual track geometry** — every track item carries both *parametric* dimensions (for maintenance & BOMs) and *canonical `geometry.ports` / `geometry.paths` / `geometry.states`* (exact lines, circular arcs, and cubic Bézier curves), so consumers never have to re-implement vendor-specific turnout math.
3. **Field-level provenance** — every catalog ships a `sources` register, per-field `prov` references, and explicit `certainty` levels (`CONFIRMED`, `MEASURED`, `CONFLICTING`, `ASSUMED`).
4. **Scale & power-system agnostic** — seeded with **31 track catalogs (959 items across `Z`, `N`, `TT`, `H0`, `H0e`, `H0m`, `H0n3`, `OO-9`, and `G`, incl. dual-gauge 3-rail systems plus N/H0 compatibility matrices)**, ready for `0`, `1`, and `BATTERY`.
5. **Extensible without breaking** — every major object accepts an `extensions` namespace, and layouts declare explicit `profiles`.
6. **AI & Web Ready** — built with a static REST-like manifest (`api/v0.1/index.json` with SHA-256 checksums), `llms.txt` discovery file, and an interactive DE/EN catalog & reporting portal (including 2D layout preview, technical cross-section SVG with NEM 102 / NMRA RP-7.1 clearance envelopes, and WebGL 3D track preview).

## Format Documentation

* **Human-readable handbook (EN):** [`docs/v0.1/README.md`](docs/v0.1/README.md) — [Tracks](docs/v0.1/tracks.md) · [Vehicles](docs/v0.1/vehicles.md) · [Prototypes](docs/v0.1/prototypes.md) · [Digital & Signals](docs/v0.1/digital.md) · [Layouts](docs/v0.1/layouts.md)
* **Deutsche Kurzübersicht:** [`docs/v0.1/README.de.md`](docs/v0.1/README.de.md)
* **Interactive guide & coordinate diagram:** Web Portal → **Format & Docs** tab

## 4-Layer Architecture

| Layer | Schema | Purpose |
| --- | --- | --- |
| **0. Common** | [`spec/v0.1/common.schema.json`](spec/v0.1/common.schema.json) | Global IDs (`maker:article`), SI units (`mm`, `deg`, `km/h`), `sources`/`prov`/`certainty`, `lang`/`i18n`, `extensions`, canonical 2D geometry (`port`, `path`, `segment`, `trackState`) |
| **1. Infrastructure** | [`spec/v0.1/track-system.schema.json`](spec/v0.1/track-system.schema.json)<br>[`spec/v0.1/compatibility.schema.json`](spec/v0.1/compatibility.schema.json) | Track systems, accessories, electrical frog/drive properties, structures, external tool aliases, and inter-system compatibility matrix |
| **2. Rolling Stock & Digital** | [`spec/v0.1/prototype-catalog.schema.json`](spec/v0.1/prototype-catalog.schema.json)<br>[`spec/v0.1/vehicle-catalog.schema.json`](spec/v0.1/vehicle-catalog.schema.json)<br>[`spec/v0.1/digital-hardware.schema.json`](spec/v0.1/digital-hardware.schema.json) | Real-world prototype classes & SVG silhouettes, models with `prototypeRef` overrides, semantic digital function roles (`F0..F68`), decoders & CVs, feedback modules, signal systems, command stations |
| **3. Layout Exchange** | [`spec/v0.1/layout.schema.json`](spec/v0.1/layout.schema.json) | Track topology, custom tracks, connections, levels/groups/heightPoints, digital layer (isolations, feeders, blocks, turnouts, signals, routes), trains, and universal scenery (`terrain`, `buildings`, `roads`, `areas`) |

## File & Naming Conventions

- **File extension:** `*.omrail.json`
- **Global IDs:** `<system-or-maker>:<article>` (e.g. `n-minitrix:14954`, `de-hv:system`)
- **Schema URIs:** `https://openmodelrail.org/schema/v0.1/<name>.schema.json`
- **Localization:** Technical keys and enums are in English. Human-readable strings (`name`, `note`, `features`) are stored in the document's primary `lang` (BCP 47, e.g. `"de"` or `"en"`), with optional `i18n` overlays for translations. Standardized concepts (e.g. function `role`, `eras` per NEM 800, `coupler`) remain language-neutral.

## Repository Layout

```text
openmodelrail/
├── spec/v0.1/                    # JSON Schema Draft 2020-12 definitions (MIT)
├── data/                         # Curated baseline datasets (CC0 1.0, no retail prices)
│   ├── tracks/                   # Track catalogs + compatibility matrices
│   ├── prototypes/               # Real-world prototype catalogs & SVG silhouettes
│   ├── vehicles/                 # Rolling stock catalogs (with provenance & function roles)
│   ├── digital/                  # Signal systems, baseline decoder CVs, feedback templates
│   └── layouts/                  # Reference layouts in the exchange format
├── portal/                       # Interactive DE/EN catalog, SVG preview, validator/converter & reporting portal (MIT)
├── tools/
│   ├── validate/                 # Node.js + TypeScript schema & geometry validator (MIT)
│   ├── build-site/               # Builds dist/: portal + api/v0.1/index.json + llms.txt (MIT)
│   ├── omrif-convert/            # Bidirectional OMRIF v1.0 ↔ OpenModelRail converter (MIT)
│   └── export-railplanner/       # Reproducible vehicle exporter from railplanner/track-core (MIT)
└── .github/
    ├── ISSUE_TEMPLATE/           # Forms for data corrections, missing items & schema proposals
    └── workflows/                # CI validation + GitHub Pages deployment
```

## Quickstart: Validate & Build Locally

Requires Node.js >= 20. (On Windows PowerShell, use `npm.cmd` instead of `npm`.)

```bash
# Validate schemas, references, and port/path geometry
cd tools/validate
npm ci
npm run typecheck
npm test
npm run validate

# Build the web portal, static API, search index, and llms.txt into dist/
cd ../build-site
npm ci
npm run typecheck
npm run build
npm test

# Convert between OMRIF v1.0 and OpenModelRail layouts
cd ../omrif-convert
npm ci
npm run typecheck
npm test
npm run to-omrail -- input.omrif.json output.omrail.json
npm run to-omrif -- output.omrail.json roundtrip.omrif.json
```

## Contributing & Data Hygiene

See [CONTRIBUTING.md](CONTRIBUTING.md).

- **No Git required:** Use **"Fehler melden"** in the web portal or open a structured GitHub Issue.
- **Pure facts & measurements only in `data/`:** No retail prices or copyrighted catalog prose.
- **Cite your source:** Add an entry to `sources` and link it via `src` / `prov`. Use `COMMUNITY_MEASURED` with `certainty: "MEASURED"` for self-measured items.

## Licensing

- `data/`: **CC0 1.0 Universal** ([`LICENSE-DATA`](LICENSE-DATA))
- `spec/`, `portal/`, and `tools/`: **MIT License** ([`LICENSE-CODE`](LICENSE-CODE))
- Overview: [`LICENSE`](LICENSE)
