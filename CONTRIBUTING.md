# Contributing to OpenModelRail (`omrail`)

Thank you for contributing to **OpenModelRail**! Whether you are a model railroader spotting a wrong length or a developer extending the schemas, there are two easy ways to help.

---

## Path 1 — No Git knowledge required

1. **Web Portal:** Open the [OpenModelRail Portal](https://pleff.github.io/openmodelrail/), find the track, vehicle, or digital entry, and click **"Fehler melden"** (Report error). The portal opens a pre-filled GitHub Issue form with catalog, article, field path, and current value already populated — or lets you export a structured JSON report.
2. **GitHub Issue Forms:** Open an issue directly using our templates:
   - **Data Correction / Fehler melden** — wrong or missing value
   - **Missing Article / Fehlender Artikel** — new track piece, vehicle, decoder, feedback module, booster, turnout drive, reverse loop module, signal system, or signal hardware
   - **Schema / Format Proposal** — new fields or interoperability needs

---

## Path 2 — Pull Requests (Developers & Maintainers)

1. Fork or branch from `main`.
2. Edit files in `data/` or `spec/v0.1/`.
   - Keep `data/` formatted cleanly (`*.omrail.json`).
   - Add a shared source entry in `sources` and link it via `src` (plus optional direct `productUrl` / `manualUrl` links on individual items).
   - For self-measured items, use `"type": "COMMUNITY_MEASURED"` and `"certainty": "MEASURED"`.
3. Validate locally before opening a PR:

```bash
cd tools/validate
npm ci
npm run typecheck
npm test
npm run validate
```

4. If you changed schemas or portal code, also verify the site build:

```bash
cd tools/build-site
npm ci
npm run typecheck
npm run build
npm test
```

*(On Windows PowerShell, use `npm.cmd` instead of `npm`.)*

---

## CC0 1.0 Data Hygiene Rules

Everything under `data/` is dedicated to the public domain under **CC0 1.0 Universal**:

- **Facts and measurements only:** dimensions, angles, electrical traits, couplers, CV definitions, signal aspects, EANs, and technical references.
- **No retail prices / MSRP:** prices vary by market and become stale rapidly.
- **No copied catalog prose:** keep names/notes factual and concise.
- **Cite your source:** always reference the manufacturer page/manual, measurement method, or community report.

---

## Kurzfassung auf Deutsch

Du brauchst **kein Git**, um mitzuhelfen: Nutze im [OpenModelRail-Portal](https://pleff.github.io/openmodelrail/) einfach den Button **„Fehler melden“** oder die GitHub-Formulare oben. Bitte gib nur **reine Fakten/Maße mit Quelle** an (keine Handelspreise und keine kopierten Werbetexte), da alle Daten in `data/` unter **CC0 1.0** stehen.
