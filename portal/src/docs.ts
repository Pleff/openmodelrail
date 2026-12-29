import { getLang, t } from "./i18n.js";

function esc(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderCoordDiagramSvg(isDe: boolean): string {
  const lblHeading = isDe ? "headingDeg (+ = CCW)" : "headingDeg (+ = CCW)";
  const lblSvgNote = isDe ? "SVG: y → -y, sweepFlag = sweepDeg ≥ 0 ? 0 : 1" : "SVG: y → -y, sweepFlag = sweepDeg ≥ 0 ? 0 : 1";
  return `<svg viewBox="-60 -135 280 185" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="OpenModelRail 2D coordinate system">
    <defs>
      <marker id="arr-axis" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/>
      </marker>
      <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8"/>
      </marker>
    </defs>
    <!-- Axes (+x right, +y up) -->
    <line x1="-25" y1="0" x2="185" y2="0" stroke="#475569" stroke-width="1.3" marker-end="url(#arr-axis)"/>
    <line x1="0" y1="22" x2="0" y2="-112" stroke="#475569" stroke-width="1.3" marker-end="url(#arr-axis)"/>
    <text x="190" y="4" font-size="11" font-family="ui-monospace, monospace" fill="#334155">+x (mm)</text>
    <text x="6" y="-106" font-size="11" font-family="ui-monospace, monospace" fill="#334155">+y (mm)</text>

    <!-- Straight path a -> b -->
    <line x1="0" y1="0" x2="104.2" y2="0" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
    <!-- Curved branch path a -> c (CCW left) -->
    <path d="M 0 0 A 150 150 0 0 0 88 -28" fill="none" stroke="#1d4ed8" stroke-width="3.2" stroke-dasharray="6 4" stroke-linecap="round"/>

    <!-- Outward heading arrows -->
    <line x1="0" y1="0" x2="-22" y2="0" stroke="#1d4ed8" stroke-width="1.8" marker-end="url(#arr-blue)"/>
    <line x1="104.2" y1="0" x2="128" y2="0" stroke="#1d4ed8" stroke-width="1.8" marker-end="url(#arr-blue)"/>
    <line x1="88" y1="-28" x2="108" y2="-41" stroke="#1d4ed8" stroke-width="1.8" marker-end="url(#arr-blue)"/>

    <!-- Ports -->
    <circle cx="0" cy="0" r="4.5" fill="#ffffff" stroke="#1d4ed8" stroke-width="2"/>
    <circle cx="104.2" cy="0" r="4.5" fill="#ffffff" stroke="#1d4ed8" stroke-width="2"/>
    <circle cx="88" cy="-28" r="4.5" fill="#ffffff" stroke="#1d4ed8" stroke-width="2"/>

    <text x="-4" y="16" font-size="10.5" font-family="ui-monospace, monospace" font-weight="700" fill="#1e3a8a" text-anchor="end">a (0,0) · 180°</text>
    <text x="104" y="17" font-size="10.5" font-family="ui-monospace, monospace" font-weight="700" fill="#1e3a8a" text-anchor="middle">b (104.2,0) · 0°</text>
    <text x="92" y="-50" font-size="10.5" font-family="ui-monospace, monospace" font-weight="700" fill="#1e3a8a">c · sweepDeg &gt; 0</text>
    <text x="8" y="-76" font-size="10" font-family="system-ui, sans-serif" fill="#475569">${esc(lblHeading)}</text>
    <text x="8" y="-61" font-size="9.5" font-family="ui-monospace, monospace" fill="#64748b">${esc(lblSvgNote)}</text>
  </svg>`;
}

const EXAMPLE_TRACK = JSON.stringify(
  {
    id: "n-minitrix:14954",
    article: "14954",
    name: "Weiche links 15° (112,6 mm)",
    kind: "TURNOUT",
    hand: "LEFT",
    parametric: { lengthMm: 112.6, radiusMm: 362.6, angleDeg: 15, branchExtensionMm: 17.2 },
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 112.6, y: 0, headingDeg: 0 },
        { id: "c", x: 110.464, y: 16.798, headingDeg: 15 },
      ],
      paths: [
        { id: "p0", from: "a", to: "b", lengthMm: 112.6, segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 112.6, y: 0 } }] },
      ],
      states: [
        { id: "straight", name: "Main", activePaths: ["p0"] },
        { id: "diverging", name: "Branch", activePaths: ["p1"] },
      ],
    },
    electric: { frogType: "INSULATED", driveAddresses: 1 },
  },
  null,
  2
);

const EXAMPLE_VEHICLE = JSON.stringify(
  {
    id: "demo-vehicles-n:12002",
    article: "12002",
    name: "2-Unit Railcar VT 98 + VS 98",
    setLengthMm: 174,
    fixedConsist: true,
    src: "cat-2025",
    productUrl: "https://example.org/products/12002",
    units: [
      {
        id: "motor",
        name: "VT 98",
        runningNumber: "VT 98 9719",
        kind: "RAILCAR",
        traction: "DIESEL",
        powered: true,
        railwayRefs: ["railway:db"],
        eras: ["III"],
        lengthMm: 87,
        digital: {
          decoder: "PREPARED",
          interface: "Next18",
          functions: [{ key: 0, label: "Headlight", role: "HEADLIGHT" }],
        },
      },
      {
        id: "control",
        name: "VS 98",
        runningNumber: "VS 98 004",
        kind: "CAR",
        category: "CONTROL_TRAILER",
        traction: "NONE",
        powered: false,
        railwayRefs: ["railway:db"],
        eras: ["III"],
        lengthMm: 87,
      },
    ],
  },
  null,
  2
);

const EXAMPLE_MANUFACTURER = JSON.stringify(
  {
    id: "maker:maerklin",
    code: "maerklin",
    shortName: "Märklin",
    name: "Gebr. Märklin & Cie. GmbH",
    aliases: ["Maerklin", "Märklin & Cie."],
    domains: ["TRACKS", "VEHICLES", "DIGITAL"],
    country: "DE",
    founded: 1859,
    nmraManufacturerId: 131,
    predecessorRefs: ["maker:huebner"],
    wikidataId: "Q170127",
    website: "https://www.maerklin.de/",
  },
  null,
  2
);

const EXAMPLE_RAILWAY = JSON.stringify(
  {
    id: "railway:sbb",
    code: "sbb",
    shortName: "SBB",
    name: "Schweizerische Bundesbahnen",
    aliases: ["CFF", "FFS", "SBB CFF FFS"],
    i18n: {
      en: { shortName: "SBB", name: "Swiss Federal Railways" },
      fr: { shortName: "CFF", name: "Chemins de fer fédéraux suisses" },
      it: { shortName: "FFS", name: "Ferrovie federali svizzere" },
    },
    kind: "STATE",
    countries: ["CH"],
    uicCode: "0085",
    vkm: "CH-SBB",
    founded: 1902,
    wikidataId: "Q83835",
  },
  null,
  2
);

const EXAMPLE_DIGITAL = JSON.stringify(
  {
    type: "decoder",
    id: "example-dcc:n18-loco",
    article: "n18-loco",
    name: "Example Next18 4-Function Decoder",
    category: "LOCO",
    interface: "Next18",
    protocols: ["DCC", "RailCom"],
    cvs: [
      { cv: 1, name: "Primary Address", defaultValue: 3, min: 1, max: 127 },
      {
        cv: 29,
        bank: { cv31: 16, cv32: 0 },
        name: "Configuration Data #1",
        defaultValue: 6,
        bitmask: [
          { bit: 0, name: "Direction" },
          { bit: 1, name: "Speed Steps" },
          { bit: 5, name: "Address Mode" },
        ],
      },
    ],
  },
  null,
  2
);

const EXAMPLE_LAYOUT = JSON.stringify(
  {
    omrail: "0.1.0",
    kind: "layout",
    id: "demo-mini-layout",
    name: "Minimal Station Track",
    scale: "N",
    scaleRatio: 160,
    gaugeMm: 9.0,
    profiles: { required: ["topology"], optional: ["digital", "rolling-stock", "scenery"] },
    board: { xMm: -50, yMm: -80, widthMm: 320, depthMm: 160 },
    tracks: [
      { id: "t1", trackRef: "n-minitrix:14904", pose: { x: 0, y: 0, headingDeg: 0 } },
    ],
    digital: {
      blocks: [{ id: "blk1", trackIds: ["t1"], name: "Platform 1", feedbackAddress: 1, feedbackBus: "S88N" }],
      turnouts: [{ trackId: "t1", address: 1, motorized: true }],
    },
    trains: [
      {
        id: "z1",
        name: "Local Train",
        dccAddress: 3,
        vehicles: [{ ref: "n-minitrix:12264" }],
        schedule: { mode: "STOP", stops: [{ blockId: "blk1", dwellSeconds: 10 }] },
      },
    ],
  },
  null,
  2
);

export function renderDocsTab(): void {
  const host = document.getElementById("docs-content");
  if (!host) return;
  const isDe = getLang() === "de";

  const copyCard = (id: string, title: string, desc: string, docHref: string, schemaHref: string, json: string) => `
    <div class="card">
      <div class="docs-card-header">
        <div>
          <h3 style="margin:0 0 4px;font-size:16px">${esc(title)}</h3>
          <p style="margin:0;font-size:13px;color:var(--muted)">${esc(desc)}</p>
        </div>
        <div class="detail-actions">
          <a class="btn btn-sm" href="${esc(docHref)}" target="_blank" rel="noopener">${isDe ? "Kapitel (.md)" : "Chapter (.md)"}</a>
          <a class="btn btn-sm" href="${esc(schemaHref)}" target="_blank" rel="noopener">Schema</a>
          <button type="button" class="btn btn-sm" data-copy-snippet="${esc(id)}">${esc(t("copyJson"))}</button>
        </div>
      </div>
      <pre class="code-block" id="${esc(id)}">${esc(json)}</pre>
    </div>
  `;

  host.innerHTML = `
    <div class="card">
      <div class="docs-card-header">
        <div>
          <span class="pill pill-mono pill-accent">omrail v0.1</span>
          <h2 style="margin:6px 0 4px">${isDe ? "Format-Handbuch & Architektur" : "Format Handbook & Architecture"}</h2>
          <p style="margin:0;font-size:13.5px;color:var(--muted)">
            ${
              isDe
                ? "Menschenlesbare Beschreibung aller 4 Schichten mit validierten Beispielen – zusätzlich zu den maschinenlesbaren JSON-Schemas."
                : "Human-readable guide to all 4 layers with validated examples — complementing the machine-readable JSON Schemas."
            }
          </p>
        </div>
        <div class="detail-actions">
          <a class="btn btn-sm btn-primary" href="./docs/v0.1/${isDe ? "README.de.md" : "README.md"}" target="_blank" rel="noopener">${isDe ? "Deutsches Handbuch" : "English Handbook"}</a>
          <a class="btn btn-sm" href="./docs/v0.1/README.md" target="_blank" rel="noopener">README.md (EN)</a>
          <a class="btn btn-sm" href="./docs/v0.1/README.de.md" target="_blank" rel="noopener">README.de.md</a>
        </div>
      </div>
      <div class="docs-grid">
        <div>
          <table class="kv-table">
            <tbody>
              <tr><th>${isDe ? "Dateiendung" : "File extension"}</th><td class="mono">*.omrail.json</td></tr>
              <tr><th>${isDe ? "Globale IDs" : "Global IDs"}</th><td class="mono">&lt;namespace&gt;:&lt;article&gt;</td></tr>
              <tr><th>${isDe ? "Einheiten" : "Units"}</th><td class="mono">mm · deg · km/h · g · mA</td></tr>
              <tr><th>${isDe ? "Sprache" : "Localization"}</th><td>${isDe ? "Keys englisch; Texte in <code>lang</code> + optionales <code>i18n</code>" : "English keys; text in <code>lang</code> + optional <code>i18n</code>"}</td></tr>
              <tr><th>${isDe ? "Herkunft" : "Provenance"}</th><td class="mono">sources · src · certainty · productUrl · manualUrl</td></tr>
              <tr><th>${isDe ? "Erweiterungen" : "Extensions"}</th><td class="mono">extensions: { "&lt;app&gt;": { ... } }</td></tr>
              <tr><th>${isDe ? "Lizenzen" : "Licenses"}</th><td>${isDe ? "Daten CC0 1.0 (ohne Preise) · Spec & Tools MIT" : "Data CC0 1.0 (no prices) · Spec & Tools MIT"}</td></tr>
            </tbody>
          </table>
        </div>
        <div class="svg-box docs-svg-diagram" style="margin:0">
          ${renderCoordDiagramSvg(isDe)}
        </div>
      </div>
    </div>

    ${copyCard(
      "snip-track",
      isDe ? "1. Gleissysteme & kanonische Geometrie" : "1. Track Systems & Canonical Geometry",
      isDe
        ? "Doppelte Darstellung: parametrische Maße (*Mm/*Deg) für Pflege & Stücklisten sowie exakte ports/paths/states für Planer ohne eigene Weichenformeln."
        : "Dual representation: parametric specs (*Mm/*Deg) for maintenance/BOMs plus exact ports/paths/states so planners need no vendor-specific turnout math.",
      "./docs/v0.1/tracks.md",
      "./schema/v0.1/track-system.schema.json",
      EXAMPLE_TRACK
    )}

    ${copyCard(
      "snip-vehicle",
      isDe ? "2. Rollendes Material (explizite units[])" : "2. Rolling Stock (Explicit units[])",
      isDe
        ? "Kein count-Feld: Jedes physische Fahrzeug eines Sets ist ein eigener Eintrag in units[] (fixedConsist kennzeichnet feste Triebzüge). Digitalfunktionen tragen sprachneutrale role-Codes."
        : "No count field: every physical vehicle in a set is an explicit entry in units[] (fixedConsist marks coupled trainsets). Functions carry language-neutral role codes.",
      "./docs/v0.1/vehicles.md",
      "./schema/v0.1/vehicle-catalog.schema.json",
      EXAMPLE_VEHICLE
    )}

    ${copyCard(
      "snip-railway",
      isDe ? "2b. Bahngesellschaften & EVU (railway-catalog)" : "2b. Railway Operators & Administrations (railway-catalog)",
      isDe
        ? "Zentraler Referenzkatalog mit eindeutigen IDs (railway:<slug>), Aliasen, Mehrsprachigkeit (z. B. SBB/CFF/FFS, SNCB/NMBS), UIC/VKM-Codes, Wikidata-Links und Konzern-/Vorgängerbeziehungen."
        : "Central reference catalog with global IDs (railway:<slug>), aliases, multilingual names (e.g. SBB/CFF/FFS, SNCB/NMBS), UIC/VKM codes, Wikidata links, and parent/predecessor genealogy.",
      "./docs/v0.1/railways.md",
      "./schema/v0.1/railway-catalog.schema.json",
      EXAMPLE_RAILWAY
    )}

    ${copyCard(
      "snip-manufacturer",
      isDe ? "2c. Modellbahn-Hersteller & Marken (manufacturer-catalog)" : "2c. Model-Railway Manufacturers & Brands (manufacturer-catalog)",
      isDe
        ? "Zentraler Referenzkatalog mit eindeutigen IDs (maker:<slug>), Aliasen, offizieller NMRA-CV-8-Kennung, Produktbereichen, Wikidata-Links und Konzern-/Vorgängerbeziehungen."
        : "Central reference catalog with global IDs (maker:<slug>), aliases, official NMRA CV 8 IDs, product domains, Wikidata links, and parent/predecessor genealogy.",
      "./docs/v0.1/manufacturers.md",
      "./schema/v0.1/manufacturer-catalog.schema.json",
      EXAMPLE_MANUFACTURER
    )}

    ${copyCard(
      "snip-digital",
      isDe ? "3. Digital-Hardware & Signalsysteme" : "3. Digital Hardware & Signal Systems",
      isDe
        ? "Einheitliche Kataloge für Decoder (inkl. CVs & Bitmasken), Rückmelder (S88N, LocoNet, BiDiB …), Signalsysteme (DE-HV …) und Zentralen."
        : "Unified catalogs for decoders (incl. CVs & bitmasks), feedback modules (S88N, LocoNet, BiDiB …), signal systems (DE-HV …), and command stations.",
      "./docs/v0.1/digital.md",
      "./schema/v0.1/digital-hardware.schema.json",
      EXAMPLE_DIGITAL
    )}

    ${copyCard(
      "snip-layout",
      isDe ? "4. Anlagenaustausch (Profile)" : "4. Layout Exchange (Profiles)",
      isDe
        ? "Verbindet Gleisplaner und Anlagensteuerungen über modulare profiles (topology, digital, rolling-stock, scenery, construction) und globale IDs."
        : "Bridges track planners and control software via modular profiles (topology, digital, rolling-stock, scenery, construction) and global IDs.",
      "./docs/v0.1/layouts.md",
      "./schema/v0.1/layout.schema.json",
      EXAMPLE_LAYOUT
    )}
  `;

  host.querySelectorAll<HTMLButtonElement>("[data-copy-snippet]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copySnippet!);
      if (!target) return;
      await navigator.clipboard.writeText(target.textContent ?? "");
      btn.textContent = t("copied");
    });
  });
}
