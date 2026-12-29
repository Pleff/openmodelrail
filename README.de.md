# OpenModelRail (`omrail`) – Deutsche Einführung

> [!WARNING]
> **In Entwicklung (Vorab-Entwurf)** – Schemas, Feldnamen, Katalog-IDs und Datenstrukturen befinden sich noch im aktiven Umbau und **können sich jederzeit ohne Vorankündigung ändern**. Bitte noch nicht als stabile Produktiv-Schnittstelle einbinden.

**OpenModelRail (`omrail`)** ist ein offenes, maschinen- und KI-lesbares Austauschformat sowie eine kuratierte Datenbasis für Modellbahn-Software – für **Gleissysteme**, **rollendes Material**, **Digital-Hardware/Signale** und den **Austausch ganzer Anlagen**.

* **Web-Portal & statische API:** <https://pleff.github.io/openmodelrail/> *(einmalig in GitHub unter Settings → Pages → Source: GitHub Actions aktivieren)*
* **Englische Übersicht:** [README.md](README.md) · **Mitmachen:** [CONTRIBUTING.md](CONTRIBUTING.md)

## Format-Dokumentation (menschenlesbar + Beispiele)

* **Deutsches Format-Handbuch:** [`docs/v0.1/README.de.md`](docs/v0.1/README.de.md)
* **Vollständige Kapitel (EN, automatisch validierte JSON-Beispiele):** [Übersicht](docs/v0.1/README.md) · [Gleise](docs/v0.1/tracks.md) · [Fahrzeuge](docs/v0.1/vehicles.md) · [Vorbilder](docs/v0.1/prototypes.md) · [Bahnen](docs/v0.1/railways.md) · [Hersteller](docs/v0.1/manufacturers.md) · [Digital & Signale](docs/v0.1/digital.md) · [Anlagen](docs/v0.1/layouts.md)
* **Im Browser:** Web-Portal → Tab **„Format & Doku“** (inkl. Koordinatensystem-Grafik & Kopier-Buttons)

## Was steckt in v0.1?

- **4-Schichten-Schema (`spec/v0.1/`):**
  1. `common.schema.json` – Globale IDs, Einheiten (`mm`, `deg`, `km/h`), schlankes Quellenmodell (`sources`, `src`, `certainty`, `productUrl`, `manualUrl`), Mehrsprachigkeit (`lang`/`i18n`), Erweiterungen (`extensions`) und kanonische 2D-Geometrie (`ports`/`paths`/`states`).
  2. `track-system.schema.json`, `compatibility.schema.json` & `track-backlog.schema.json` – Gleiskataloge mit *parametrischen* Angaben **und** exakt berechneter Anschluss-/Pfadgeometrie (Geraden, Kreisbögen, kubische Bézier-Kurven), Elektrik (Herzstück, Antriebe), Zubehör, Fremdformat-Aliasen, Verträglichkeitsregeln und Backlog fehlender Gleisartikel.
  3. `manufacturer-catalog.schema.json`, `railway-catalog.schema.json`, `prototype-catalog.schema.json`, `vehicle-catalog.schema.json` & `digital-hardware.schema.json` – Modellbahn-Hersteller & Marken (`maker:<slug>`, NMRA CV 8, Konzerngenealogie, `makerRef`), Bahngesellschaften & EVU (`railway:<slug>`, Aliase, Mehrsprachigkeit, Vorgänger/Nachfolger), Vorbild-Baureihen inkl. abstrakter SVG-Seitenansichten, Rollendes Material (mit `prototypeRef` & `railwayRefs`) sowie Zentralen, Booster, Rückmelder, Decoder/CVs, Weichenantriebe (verknüpft mit Gleissystemen), Kehrschleifenmodule, Signalsysteme & Signalartikel.
  4. `layout.schema.json` – Anlagenaustausch (Gleise inkl. `guid`, `levelId`, `portHeightsMm`, `structure`, `segments`, Ebenen `levels`, Höhenpunkte `heightPoints`, Gruppen `groups`, Verbindungen, Digital-Ebene mit Blöcken/Meldern/Weichen/Signalen/Fahrstraßen, Züge und universelle Szenerie: `terrain` mit `contours`/`heightGrid`, `buildings`, `roads`, `areas`).
- **Startdaten (`data/`):**
  - **102 Gleissysteme (2.547 Artikel)** über **Z, N, TT, H0, H0e, H0m, H0f, H0n3, OO, OO-9, S, 0, 0e, 0m, 1 und G** (inkl. Dreischienengleisen, `2L-DC` / `3L-AC`), Kompatibilitäts-Regelwerk (89 Overrides) & Backlog (77 Einträge, 0 offen).
  - **1 Hersteller-Katalog (`maker`: 58 Modellbahn-Hersteller & Marken, davon 22 mit verifizierter NMRA-CV-8-Kennung, 22 mit verifizierter `wikidataId` & 49 Websites)** mit Aliasen, Produktbereichen und Konzern-/Vorgängerbeziehungen (`makerRef`; Vorbild-Hersteller und `sources.*.maker` bleiben ausgeklammert).
  - **1 Bahngesellschaften-Katalog (`railway`: 536 Einträge, davon 115 mit verifizierter `wikidataId` & 100 Websites)** mit mehrsprachigen Kürzeln (`SBB`/`CFF`/`FFS`, `SNCB`/`NMBS`), Aliasen, UIC-/VKM-Codes und Konzern-/Vorgängerbeziehungen.
  - **5 Vorbild-Kataloge (`de-rail`, `ch-at-rail`, `rail-plus`, `freight-cars`, `passenger-cars`: 1.333 Baureihen und Wagenbauarten, davon 1.039 mit verifizierter `wikidataId`)** mit Achsfolge, LüP, Vmax & SVG-Seitenansichten.
  - **37 Fahrzeugkataloge (23.309 Artikel)** mit schlanker Provenienz (`sources`/`src`, `certainty`, `productUrl`, `manualUrl`) und digitalen Funktionsrollen (`F0..F68`).
  - **23 Digital- & Signalkataloge (252 Einträge):** 20 Zentralen, 12 Booster, 20 Rückmelder, 87 Lok-/Sound-/Funktionsdecoder (inkl. CV-Tabellen mit Bitmasken und 54 VELMO Spur-Z-Decodern), 16 Zubehör-/Signaldecoder, 22 Weichenantriebe (direkt mit Gleissystemen verknüpft), 6 Kehrschleifenmodule, 9 Signalsysteme (`DE H/V`, `Ks`, `Hl`, `AT ÖBB`, `CH SBB L/N`, `NL NS`, `FR SNCF`, `GB BR`) & 60 Signalartikel.
  - **2 Referenz-Anlagen** im `omrail`-Format.
- **Render-Paket (`packages/render/`):** Eigenständiges, abhängigkeitsfreies Paket **`@openmodelrail/render`** (MIT, volle TypeScript-Typen) für alle 2D-SVGs (Gleise, Querschnitt/Lichtraum, Signale, Fahrzeuge), 3D-Meshes/WebGL-Viewer und die Gleis-Kompatibilitäts-Engine.
- **Entwickler-Beispiel (`examples/typescript-consumer/`):** Minimaler, abhängigkeitsfreier TypeScript-Client (`OpenModelRailClient`) + ausführbare Demo für Gleise/Weichenantriebe, Signale, Decoder-CVs und Fahrzeuge/Vorbilder.
- **Interaktives Web-Portal (`portal/` + `tools/build-site/`):**
  - Katalog-Browser auf **Deutsch & Englisch** mit **2D-SVG-Gleisvorschau** (inkl. umschaltbarer Weichen-/DKW-Schaltzustände), **technischem Querschnitts-SVG** (inkl. NEM 102 / NMRA RP-7.1 Lichtraumprofil), **WebGL-3D-Gleisvorschau**, **Anlagen-Karte**, Fahrzeug-/Funktions-/Provenienz-Ansicht, Signalbildern & CV-Tabellen.
  - **Browser-Tab „Prüfen & Konvertieren“:** Drag & Drop für `*.omrail.json` und **AnyRail-OMRIF-Dateien (`*.omrif`)** direkt im Browser mit Live-2D-SVG-Vorschau, Prüfbericht und Konvertierungs-Download.
  - **Niedrigschwelliges Melde-Formular** direkt am Artikel (öffnet ein vorausgefülltes GitHub-Issue oder exportiert einen JSON-Bericht – ohne Git-Kenntnisse).
  - Statische API (`api/v0.1/index.json` mit SHA-256-Prüfsummen) und KI-Einstieg (`llms.txt`).
- **Unabhängiger Validator (`tools/validate/`):** Node.js + TypeScript (`ajv` Draft 2020-12) prüft Schema-Konformität, Referenzen und geometrische Kontinuität zwischen `ports` und `paths`.
- **OMRIF-Konverter (`tools/omrif-convert/`):** Bidirektionaler Konverter zwischen **OMRIF v1.0** (z. B. AnyRail-Export) und `omrail`-Layouts.

## Hinweise zu Datenbeiträgen & Lizenzen

- **`data/` steht unter CC0 1.0** (frei nutzbar, auch für andere Open-Source-, kommerzielle oder KI-Projekte). Daher enthalten die Datensätze **keine Handelspreise/UVP** und keine kopierten Hersteller-Werbetexte.
- **`spec/`, `portal/` und `tools/` stehen unter der MIT-Lizenz.**
- Jede Angabe sollte nachvollziehbar über gemeinsame Quellen (`sources` / `src`), `certainty` und optionale direkte Links (`productUrl` / `manualUrl`) belegt sein. Selbst nachgemessene Werte erhalten `type: "COMMUNITY_MEASURED"` und `certainty: "MEASURED"`.

## Lokal prüfen & Portal bauen

```bash
cd tools/validate
npm ci && npm run typecheck && npm test && npm run validate

cd ../build-site
npm ci && npm run typecheck && npm run build && npm test
```

Unter Windows PowerShell ggf. `npm.cmd` statt `npm` verwenden.
