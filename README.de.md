# OpenModelRail (`omrail`) – Deutsche Einführung

> [!WARNING]
> **In Entwicklung (Vorab-Entwurf)** – Schemas, Feldnamen, Katalog-IDs und Datenstrukturen befinden sich noch im aktiven Umbau und **können sich jederzeit ohne Vorankündigung ändern**. Bitte noch nicht als stabile Produktiv-Schnittstelle einbinden.

**OpenModelRail (`omrail`)** ist ein offenes, maschinen- und KI-lesbares Austauschformat sowie eine kuratierte Datenbasis für Modellbahn-Software – für **Gleissysteme**, **rollendes Material**, **Digital-Hardware/Signale** und den **Austausch ganzer Anlagen**.

* **Web-Portal & statische API:** <https://pleff.github.io/openmodelrail/> *(einmalig in GitHub unter Settings → Pages → Source: GitHub Actions aktivieren)*
* **Englische Übersicht:** [README.md](README.md) · **Mitmachen:** [CONTRIBUTING.md](CONTRIBUTING.md)

## Format-Dokumentation (menschenlesbar + Beispiele)

* **Deutsches Format-Handbuch:** [`docs/v0.1/README.de.md`](docs/v0.1/README.de.md)
* **Vollständige Kapitel (EN, automatisch validierte JSON-Beispiele):** [Übersicht](docs/v0.1/README.md) · [Gleise](docs/v0.1/tracks.md) · [Fahrzeuge](docs/v0.1/vehicles.md) · [Vorbilder](docs/v0.1/prototypes.md) · [Digital & Signale](docs/v0.1/digital.md) · [Anlagen](docs/v0.1/layouts.md)
* **Im Browser:** Web-Portal → Tab **„Format & Doku“** (inkl. Koordinatensystem-Grafik & Kopier-Buttons)

## Was steckt in v0.1?

- **4-Schichten-Schema (`spec/v0.1/`):**
  1. `common.schema.json` – Globale IDs, Einheiten (`mm`, `deg`, `km/h`), Quellenregister (`sources`), Feld-Provenienz (`prov`), Sicherheitsstufen (`certainty`), Mehrsprachigkeit (`lang`/`i18n`), Erweiterungen (`extensions`) und kanonische 2D-Geometrie (`ports`/`paths`/`states`).
  2. `track-system.schema.json` & `compatibility.schema.json` – Gleiskataloge mit *parametrischen* Angaben **und** exakt berechneter Anschluss-/Pfadgeometrie (Geraden, Kreisbögen, kubische Bézier-Kurven), Elektrik (Herzstück, Antriebe), Zubehör, Fremdformat-Aliasen und Verträglichkeitsmatrix.
  3. `prototype-catalog.schema.json`, `vehicle-catalog.schema.json` & `digital-hardware.schema.json` – Vorbild-Baureihen inkl. abstrakter SVG-Seitenansichten, Rollendes Material (mit optionaler `prototypeRef`-Verknüpfung; Modell überschreibt Vorbild) sowie Decoder/CVs, Rückmelder, Signalsysteme und Zentralen.
  4. `layout.schema.json` – Anlagenaustausch (Gleise inkl. `guid`, `levelId`, `portHeightsMm`, `structure`, `segments`, Ebenen `levels`, Höhenpunkte `heightPoints`, Gruppen `groups`, Verbindungen, Digital-Ebene mit Blöcken/Meldern/Weichen/Signalen/Fahrstraßen, Züge und universelle Szenerie: `terrain` mit `contours`/`heightGrid`, `buildings`, `roads`, `areas`).
- **Startdaten (`data/`):**
  - **36 Gleissysteme (1.053 Artikel)** über **Z, N, TT, H0, H0e, H0m, H0n3, OO-9 und G** (inkl. Dreischienengleisen H0/H0e & H0/H0m, `2L-DC` / `3L-AC`) + N-/H0-Kompatibilitätsmatrizen (28 + 190 Paare).
  - **3 Vorbild-Kataloge (`de-rail`, `ch-at-rail`, `rail-plus`: 181 Baureihen)** mit Achsfolge, LüP, Vmax & SVG-Seitenansichten.
  - **3 Fahrzeugkataloge (2.885 Artikel**: 2× Spur N + 1× Märklin H0) mit Quellenregister und Feld-Provenienz.
  - Erste Digital-Referenzen (DB-H/V-Signalsystem, NMRA-DCC-Basis-CVs, Belegtmelder-Vorlagen).
  - 2 Referenz-Anlagen im `omrail`-Format.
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
- Jede Angabe sollte nachvollziehbar über `sources` / `src` (bzw. `prov` pro Feld) belegt sein. Selbst nachgemessene Werte erhalten `type: "COMMUNITY_MEASURED"` und `certainty: "MEASURED"`.

## Lokal prüfen & Portal bauen

```bash
cd tools/validate
npm ci && npm run typecheck && npm test && npm run validate

cd ../build-site
npm ci && npm run typecheck && npm run build && npm test
```

Unter Windows PowerShell ggf. `npm.cmd` statt `npm` verwenden.
