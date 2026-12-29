import { t, getLang } from "./i18n.js";
import { buildAbsolutePermalink, domainToPermalinkTab } from "./permalink.js";

const GITHUB_REPO = "https://github.com/Pleff/openmodelrail";
const MAX_GITHUB_URL_LEN = 7500;

declare global {
  interface Window {
    OMRAIL_CONFIG?: {
      reportEndpoint?: string;
    };
  }
}

export type ReportDomain = "track" | "vehicle" | "prototype" | "signal" | "digital";

export type DigitalSubtype =
  | "COMMAND_STATION"
  | "BOOSTER"
  | "FEEDBACK"
  | "DECODER"
  | "ACCESSORY_DECODER"
  | "TURNOUT_DRIVE"
  | "REVERSE_LOOP";

export interface ReportFunctionKey {
  key: number;
  label: string;
  role?: string;
}

export interface ReportFieldDef {
  key: string;
  labelDe: string;
  labelEn: string;
  type?: "text" | "number" | "url" | "select";
  options?: string[];
  placeholder?: string;
  span2?: boolean;
  missingOnly?: boolean;
}

export interface ReportContext {
  mode: "correction" | "missing";
  domain: ReportDomain;
  subtype?: DigitalSubtype;
  catalog?: string;
  article?: string;
  itemId?: string;
  itemName?: string;
  values?: Record<string, string>;
  functions?: ReportFunctionKey[];
  initialComment?: string;
}

export interface ReportChange {
  field: string;
  label: string;
  before: string;
  after: string;
}

export interface ReportPayload {
  omrailReport: "0.2";
  mode: "correction" | "missing";
  domain: ReportDomain;
  subtype?: DigitalSubtype;
  target?: {
    catalog?: string;
    article?: string;
    itemId?: string;
    itemName?: string;
  };
  changes?: ReportChange[];
  data?: Record<string, string>;
  functions?: ReportFunctionKey[];
  functionsChanged?: boolean;
  comment?: string;
  source?: {
    type?: string;
    title?: string;
    url?: string;
  };
  created: string;
  _hp?: string;
}

const COMMON_FN_ROLES = [
  "",
  "HEADLIGHT",
  "REAR_LIGHT",
  "HIGH_BEAM",
  "CAB_LIGHT",
  "INTERIOR_LIGHT",
  "ENGINE_ROOM_LIGHT",
  "SHUNTING_LIGHT",
  "SOUND_MASTER",
  "HORN",
  "WHISTLE",
  "BELL",
  "BRAKE_SQUEAL",
  "COUPLING_SOUND",
  "COUPLER",
  "SHUNTING_MODE",
  "DIRECT_CONTROL",
  "SMOKE",
  "PANTOGRAPH",
  "STATION_ANNOUNCEMENT",
  "CONDUCTOR_WHISTLE",
  "DOOR_SOUND",
  "FAN_SOUND",
  "OTHER",
];

export const DIGITAL_SUBTYPES: DigitalSubtype[] = [
  "COMMAND_STATION",
  "BOOSTER",
  "FEEDBACK",
  "DECODER",
  "ACCESSORY_DECODER",
  "TURNOUT_DRIVE",
  "REVERSE_LOOP",
];

export function getEntityFieldDefs(
  domain: ReportDomain,
  subtype: DigitalSubtype | undefined,
  mode: "correction" | "missing"
): ReportFieldDef[] {
  const isMissing = mode === "missing";
  switch (domain) {
    case "track":
      return ([
        { key: "catalog", labelDe: "Katalog / System", labelEn: "Catalog / System", placeholder: "z. B. n-minitrix", missingOnly: true },
        { key: "maker", labelDe: "Hersteller", labelEn: "Manufacturer", placeholder: "z. B. Minitrix", missingOnly: true },
        { key: "scale", labelDe: "Spurweite", labelEn: "Scale", type: "select", options: ["", "Z", "N", "TT", "H0", "H0e", "H0m", "H0f", "H0n3", "OO", "OO-9", "S", "0", "1", "G", "OTHER"], missingOnly: true },
        { key: "article", labelDe: "Artikelnummer", labelEn: "Article number", placeholder: "z. B. 14954", missingOnly: true },
        { key: "name", labelDe: "Bezeichnung", labelEn: "Name", span2: !isMissing },
        { key: "kind", labelDe: "Gleisart", labelEn: "Track kind", type: "select", options: ["", "STRAIGHT", "CURVE", "TURNOUT", "CROSSING", "DOUBLE_SLIP", "SINGLE_SLIP", "THREE_WAY", "BUFFER", "TURNTABLE", "TRANSFERTABLE", "OTHER"] },
        { key: "hand", labelDe: "Richtung (Weiche)", labelEn: "Hand (turnout)", type: "select", options: ["", "LEFT", "RIGHT", "SYMMETRIC"] },
        { key: "lengthMm", labelDe: "Länge (mm)", labelEn: "Length (mm)", type: "number" },
        { key: "radiusMm", labelDe: "Radius (mm)", labelEn: "Radius (mm)", type: "number" },
        { key: "angleDeg", labelDe: "Winkel (°)", labelEn: "Angle (deg)", type: "number" },
        { key: "frogType", labelDe: "Herzstück", labelEn: "Frog type", type: "select", options: ["", "INSULATED", "POLARIZED", "CONDUCTIVE", "UNIFROG"] },
        { key: "drive", labelDe: "Antrieb", labelEn: "Drive", type: "select", options: ["", "NONE", "PREPARED", "INSTALLED"] },
        { key: "buildHeightMm", labelDe: "Bauhöhe System (mm)", labelEn: "Build height (mm)", type: "number" },
        { key: "railCode", labelDe: "Profil-Code", labelEn: "Rail code", type: "number" },
        { key: "productUrl", labelDe: "Produkt-URL", labelEn: "Product URL", type: "url", span2: true },
        { key: "manualUrl", labelDe: "Anleitungs-URL (PDF)", labelEn: "Manual URL (PDF)", type: "url", span2: true },
      ] as ReportFieldDef[]).filter((f) => isMissing || !f.missingOnly);

    case "vehicle":
      return ([
        { key: "catalog", labelDe: "Katalog", labelEn: "Catalog", placeholder: "z. B. n-minitrix", missingOnly: true },
        { key: "maker", labelDe: "Hersteller", labelEn: "Manufacturer", placeholder: "z. B. Märklin / Fleischmann", missingOnly: true },
        { key: "scale", labelDe: "Spurweite", labelEn: "Scale", type: "select", options: ["", "Z", "N", "TT", "H0", "0", "1", "G", "OTHER"], missingOnly: true },
        { key: "article", labelDe: "Artikelnummer", labelEn: "Article number", placeholder: "z. B. 16233", missingOnly: true },
        { key: "name", labelDe: "Bezeichnung", labelEn: "Name", span2: !isMissing },
        { key: "ean", labelDe: "EAN / GTIN", labelEn: "EAN / GTIN" },
        { key: "runningNumber", labelDe: "Betriebsnummer", labelEn: "Running number", placeholder: "z. B. 218 105-5" },
        { key: "railwayRefs", labelDe: "Bahnverwaltung(en)", labelEn: "Railway(s)", placeholder: "railway:db, railway:oebb" },
        { key: "eras", labelDe: "Epoche(n)", labelEn: "Era(s)", placeholder: "IV, V" },
        { key: "lengthMm", labelDe: "LüP (mm)", labelEn: "Length (mm)", type: "number" },
        { key: "minRadiusMm", labelDe: "Mindestradius (mm)", labelEn: "Min. radius (mm)", type: "number" },
        { key: "prototypeRef", labelDe: "Vorbild-ID", labelEn: "Prototype ref", placeholder: "z. B. de-rail:br-218" },
        { key: "decoder", labelDe: "Decoder-Status", labelEn: "Decoder state", type: "select", options: ["", "NONE", "PREPARED", "INSTALLED"] },
        { key: "interface", labelDe: "Schnittstelle", labelEn: "Interface", placeholder: "z. B. Next18, PluX22" },
        { key: "sound", labelDe: "Sound", labelEn: "Sound", type: "select", options: ["", "NONE", "PREPARED", "INSTALLED"] },
        { key: "productUrl", labelDe: "Produkt-URL", labelEn: "Product URL", type: "url", span2: true },
        { key: "manualUrl", labelDe: "Anleitungs-URL (PDF)", labelEn: "Manual URL (PDF)", type: "url", span2: true },
      ] as ReportFieldDef[]).filter((f) => isMissing || !f.missingOnly);

    case "prototype":
      return ([
        { key: "catalog", labelDe: "Katalog", labelEn: "Catalog", placeholder: "z. B. de-rail", missingOnly: true },
        { key: "article", labelDe: "Vorbild-Code", labelEn: "Prototype code", placeholder: "z. B. br-218", missingOnly: true },
        { key: "class", labelDe: "Baureihe", labelEn: "Class", placeholder: "z. B. BR 218" },
        { key: "name", labelDe: "Bezeichnung", labelEn: "Name" },
        { key: "kind", labelDe: "Gattung", labelEn: "Kind", type: "select", options: ["", "LOCO", "RAILCAR", "CAR"] },
        { key: "traction", labelDe: "Traktion", labelEn: "Traction", type: "select", options: ["", "STEAM", "DIESEL", "ELECTRIC", "HYBRID", "BATTERY", "NONE"] },
        { key: "axleFormula", labelDe: "Achsfolge", labelEn: "Axle formula", placeholder: "z. B. B'B'" },
        { key: "lengthMm", labelDe: "LüP 1:1 (mm)", labelEn: "Length 1:1 (mm)", type: "number" },
        { key: "vmaxKmh", labelDe: "Vmax (km/h)", labelEn: "Vmax (km/h)", type: "number" },
        { key: "powerKw", labelDe: "Leistung (kW)", labelEn: "Power (kW)", type: "number" },
        { key: "weightTonnes", labelDe: "Dienstmasse (t)", labelEn: "Weight (t)", type: "number" },
        { key: "builtFrom", labelDe: "Baujahr von", labelEn: "Built from", type: "number" },
        { key: "builtTo", labelDe: "Baujahr bis", labelEn: "Built to", type: "number" },
        { key: "railwayRefs", labelDe: "Bahnverwaltung(en)", labelEn: "Railway(s)", placeholder: "railway:db, railway:dr" },
        { key: "eras", labelDe: "Epoche(n)", labelEn: "Era(s)", placeholder: "IV, V" },
        { key: "wikidataId", labelDe: "Wikidata-ID", labelEn: "Wikidata ID", placeholder: "z. B. Q12345" },
      ] as ReportFieldDef[]).filter((f) => isMissing || !f.missingOnly);

    case "signal":
      return ([
        { key: "maker", labelDe: "Hersteller", labelEn: "Manufacturer", placeholder: "z. B. Viessmann, Märklin" },
        { key: "scale", labelDe: "Spurweite", labelEn: "Scale", type: "select", options: ["", "Z", "N", "TT", "H0", "0", "1", "G", "OTHER"] },
        { key: "article", labelDe: "Artikelnummer", labelEn: "Article number", missingOnly: true },
        { key: "name", labelDe: "Bezeichnung", labelEn: "Name", span2: !isMissing },
        { key: "signalSystemRef", labelDe: "Signalsystem", labelEn: "Signal system", placeholder: "z. B. de-hv:system" },
        { key: "signalTypeCode", labelDe: "Signaltyp", labelEn: "Signal type", type: "select", options: ["", "MAIN", "COMBINED", "DISTANT", "SHUNT"] },
        { key: "supportedAspects", labelDe: "Signalbegriffe", labelEn: "Aspects", placeholder: "Hp0, Hp1, Hp2", span2: true },
        { key: "construction", labelDe: "Bauart", labelEn: "Construction", type: "select", options: ["", "LIGHT", "SEMAPHORE", "DWARF", "GANTRY", "OTHER"] },
        { key: "mastType", labelDe: "Masttyp", labelEn: "Mast type", type: "select", options: ["", "FLAT", "LATTICE", "GANTRY", "DWARF", "WALL", "OTHER"] },
        { key: "controlMethod", labelDe: "Ansteuerung", labelEn: "Control method", type: "select", options: ["", "DIGITAL_DECODER", "MULTIPLEX", "CONVENTIONAL_DC", "SOLENOID", "SERVO", "MOTOR", "OTHER"] },
        { key: "heightMm", labelDe: "Masthöhe (mm)", labelEn: "Mast height (mm)", type: "number" },
        { key: "recommendedDecoderRef", labelDe: "Empf. Decoder", labelEn: "Recommended decoder", placeholder: "z. B. esu:51830" },
        { key: "productUrl", labelDe: "Produkt-URL", labelEn: "Product URL", type: "url", span2: true },
        { key: "manualUrl", labelDe: "Anleitungs-URL (PDF)", labelEn: "Manual URL (PDF)", type: "url", span2: true },
      ] as ReportFieldDef[]).filter((f) => isMissing || !f.missingOnly);

    case "digital": {
      const common: ReportFieldDef[] = [
        { key: "maker", labelDe: "Hersteller", labelEn: "Manufacturer" },
        { key: "article", labelDe: "Artikelnummer", labelEn: "Article number", missingOnly: true },
        { key: "name", labelDe: "Bezeichnung", labelEn: "Name", span2: true },
      ];
      let specific: ReportFieldDef[] = [];
      switch (subtype) {
        case "COMMAND_STATION":
          specific = [
            { key: "trackProtocols", labelDe: "Gleisprotokolle", labelEn: "Track protocols", placeholder: "DCC, MM, mfx" },
            { key: "feedbackBuses", labelDe: "Rückmeldebusse", labelEn: "Feedback buses", placeholder: "S88N, LOCONET" },
            { key: "hostProtocols", labelDe: "PC-/Netz-Protokolle", labelEn: "Host protocols", placeholder: "Z21-UDP, WLAN" },
            { key: "maxCurrentMa", labelDe: "Max. Strom (mA)", labelEn: "Max current (mA)", type: "number" },
          ];
          break;
        case "BOOSTER":
          specific = [
            { key: "boosterBus", labelDe: "Booster-Bus", labelEn: "Booster bus" },
            { key: "trackProtocols", labelDe: "Gleisprotokolle", labelEn: "Track protocols" },
            { key: "maxCurrentMa", labelDe: "Max. Strom (mA)", labelEn: "Max current (mA)", type: "number" },
            { key: "voltageRange", labelDe: "Spannung (V)", labelEn: "Voltage range (V)", placeholder: "z. B. 12–22" },
          ];
          break;
        case "FEEDBACK":
          specific = [
            { key: "bus", labelDe: "Bus", labelEn: "Bus", type: "select", options: ["", "S88", "S88N", "LOCONET", "BIDIB", "RBUS", "CAN", "LCC", "XPRESSNET", "MQTT", "OTHER"] },
            { key: "detectionMethod", labelDe: "Messprinzip", labelEn: "Detection method", type: "select", options: ["", "CURRENT", "RAILCOM", "HALL", "REED", "OPTICAL", "CONTACT", "AXLE_COUNTER"] },
            { key: "channels", labelDe: "Kanäle", labelEn: "Channels", type: "number" },
            { key: "powerSystem", labelDe: "Stromsystem", labelEn: "Power system", type: "select", options: ["", "2L-DC", "3L-AC", "3L-DC", "2L-AC"] },
          ];
          break;
        case "TURNOUT_DRIVE":
          specific = [
            { key: "driveType", labelDe: "Antriebsart", labelEn: "Drive type", type: "select", options: ["", "SOLENOID", "MOTOR", "SERVO", "MEMORY_WIRE"] },
            { key: "mounting", labelDe: "Montage", labelEn: "Mounting", type: "select", options: ["", "CLIP_ON", "UNDER_TABLE", "SURFACE", "BEDDING_INTEGRATED"] },
            { key: "hand", labelDe: "Richtung", labelEn: "Hand", type: "select", options: ["", "UNIVERSAL", "LEFT", "RIGHT"] },
            { key: "frogPolarization", labelDe: "Herzstückpolarisierung", labelEn: "Frog polarization", type: "select", options: ["", "true", "false"] },
            { key: "compatibleTrackSystems", labelDe: "Komp. Gleissysteme", labelEn: "Compatible track systems", placeholder: "h0-maerklin-c, n-minitrix", span2: true },
            { key: "recommendedDecoderRef", labelDe: "Empf. Decoder", labelEn: "Recommended decoder" },
          ];
          break;
        case "REVERSE_LOOP":
          specific = [
            { key: "detectionMethod", labelDe: "Erkennung", labelEn: "Detection method", type: "select", options: ["", "SHORT_CIRCUIT", "SENSOR_TRACK", "CURRENT"] },
            { key: "maxCurrentMa", labelDe: "Max. Strom (mA)", labelEn: "Max current (mA)", type: "number" },
            { key: "railComCompatible", labelDe: "RailCom-fähig", labelEn: "RailCom compatible", type: "select", options: ["", "true", "false"] },
            { key: "powerSystem", labelDe: "Stromsystem", labelEn: "Power system", type: "select", options: ["", "2L-DC", "3L-AC"] },
          ];
          break;
        default:
          specific = [
            { key: "category", labelDe: "Kategorie", labelEn: "Category", type: "select", options: ["", "LOCO", "FUNCTION", "SOUND", "TURNOUT", "SIGNAL", "SERVO"] },
            { key: "interface", labelDe: "Schnittstelle", labelEn: "Interface", placeholder: "z. B. Next18, PluX22, 21MTC" },
            { key: "protocols", labelDe: "Protokolle", labelEn: "Protocols", placeholder: "DCC, mfx, MM, RailCom" },
            { key: "maxMotorCurrentMa", labelDe: "Max. Motorstrom (mA)", labelEn: "Max motor current (mA)", type: "number" },
            { key: "auxOutputs", labelDe: "Funktionsausgänge", labelEn: "AUX outputs", type: "number" },
            { key: "nmraManufacturerId", labelDe: "NMRA Hersteller-ID (CV8)", labelEn: "NMRA Mfg ID (CV8)", type: "number" },
          ];
          break;
      }
      const urls: ReportFieldDef[] = [
        { key: "productUrl", labelDe: "Produkt-URL", labelEn: "Product URL", type: "url", span2: true },
        { key: "manualUrl", labelDe: "Anleitungs-URL (PDF)", labelEn: "Manual URL (PDF)", type: "url", span2: true },
      ];
      return [...common, ...specific, ...urls].filter((f) => isMissing || !f.missingOnly);
    }
  }
}

export function parseFunctionLines(text: string): ReportFunctionKey[] {
  const out: ReportFunctionKey[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const m = /^F?(\d{1,2})\s*[:\-=.\t ]\s*(.+)$/i.exec(line);
    if (!m) continue;
    const key = Number(m[1]);
    const label = m[2].trim();
    if (Number.isInteger(key) && key >= 0 && key <= 68 && label.length > 0) {
      out.push({ key, label });
    }
  }
  return out;
}

export function computeFieldChanges(
  defs: ReportFieldDef[],
  initialValues: Record<string, string>,
  currentValues: Record<string, string>,
  lang: "de" | "en" = "de"
): ReportChange[] {
  const changes: ReportChange[] = [];
  for (const def of defs) {
    const before = (initialValues[def.key] ?? "").trim();
    const after = (currentValues[def.key] ?? "").trim();
    if (before !== after) {
      changes.push({
        field: def.key,
        label: lang === "en" ? def.labelEn : def.labelDe,
        before,
        after,
      });
    }
  }
  return changes;
}

export function functionsEqual(a: ReportFunctionKey[], b: ReportFunctionKey[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].key !== b[i].key) return false;
    if (a[i].label.trim() !== b[i].label.trim()) return false;
    if ((a[i].role ?? "").trim() !== (b[i].role ?? "").trim()) return false;
  }
  return true;
}

export function validateReportInput(payload: ReportPayload): { ok: boolean; errorKey?: string } {
  if (payload.mode === "correction") {
    const hasChanges = (payload.changes?.length ?? 0) > 0;
    const hasFnChange = Boolean(payload.functionsChanged);
    const hasComment = Boolean(payload.comment?.trim());
    if (!hasChanges && !hasFnChange && !hasComment) {
      return { ok: false, errorKey: "repErrEmptyCorrection" };
    }
    return { ok: true };
  }
  const hasName = Boolean(payload.data?.name?.trim());
  const hasArticle = Boolean(payload.data?.article?.trim());
  const hasComment = Boolean(payload.comment?.trim());
  if (!hasName && !hasArticle && !hasComment) {
    return { ok: false, errorKey: "repErrEmptyMissing" };
  }
  return { ok: true };
}

export function buildIssueTitle(p: ReportPayload): string {
  const prefix = p.mode === "missing" ? `[New:${p.domain}]` : `[Data:${p.domain}]`;
  if (p.mode === "missing") {
    const ref = [p.data?.catalog || p.data?.maker, p.data?.article, p.data?.name].filter(Boolean).join(" ").trim();
    return `${prefix} ${ref || "Neuer Artikel"}`.slice(0, 140);
  }
  const targetId = p.target?.itemId || [p.target?.catalog, p.target?.article].filter(Boolean).join(":");
  const changedFields = (p.changes ?? []).map((c) => c.field);
  if (p.functionsChanged) changedFields.push("functions");
  const suffix = changedFields.length > 0 ? changedFields.slice(0, 3).join(", ") : "Hinweis";
  return `${prefix} ${targetId || p.target?.itemName || "Eintrag"} (${suffix})`.slice(0, 140);
}

function mdCell(s: string): string {
  return (s || "—").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function buildIssueMarkdown(p: ReportPayload): string {
  const lines: string[] = [];
  if (p.mode === "correction") {
    lines.push("### Korrekturmeldung");
    if (p.target) {
      const id = p.target.itemId || [p.target.catalog, p.target.article].filter(Boolean).join(":");
      lines.push(`- **Bereich:** \`${p.domain}\`${p.subtype ? ` (\`${p.subtype}\`)` : ""}`);
      if (id) {
        lines.push(`- **ID:** \`${id}\``);
        const tab = domainToPermalinkTab(p.domain);
        if (tab) {
          lines.push(`- **Permalink:** ${buildAbsolutePermalink(tab, id)}`);
        }
      }
      if (p.target.itemName) lines.push(`- **Name:** ${p.target.itemName}`);
    }
    if (p.changes && p.changes.length > 0) {
      lines.push("", "#### Geänderte Felder", "| Feld | Alt | Neu |", "| --- | --- | --- |");
      for (const c of p.changes) {
        lines.push(`| ${mdCell(c.label)} (\`${c.field}\`) | ${mdCell(c.before)} | **${mdCell(c.after)}** |`);
      }
    }
  } else {
    lines.push("### Fehlender Artikel");
    lines.push(`- **Bereich:** \`${p.domain}\`${p.subtype ? ` (\`${p.subtype}\`)` : ""}`);
    const entries = Object.entries(p.data ?? {}).filter(([, v]) => v.trim() !== "");
    if (entries.length > 0) {
      lines.push("", "#### Angegebene Daten", "| Feld | Wert |", "| --- | --- |");
      for (const [k, v] of entries) {
        lines.push(`| \`${k}\` | ${mdCell(v)} |`);
      }
    }
  }

  if (p.functions && p.functions.length > 0 && (p.mode === "missing" || p.functionsChanged)) {
    lines.push("", "#### Funktionstasten (F0–F68)", "| Taste | Bezeichnung | Rolle |", "| --- | --- | --- |");
    for (const fn of p.functions) {
      lines.push(`| **F${fn.key}** | ${mdCell(fn.label)} | ${fn.role ? `\`${fn.role}\`` : "—"} |`);
    }
  }

  if (p.comment?.trim()) {
    lines.push("", "#### Freitext / Bemerkung", p.comment.trim());
  }

  if (p.source && (p.source.title || p.source.url)) {
    lines.push(
      "",
      "#### Quelle",
      `- **Art:** \`${p.source.type ?? "OTHER"}\``,
      ...(p.source.title ? [`- **Beleg:** ${p.source.title}`] : []),
      ...(p.source.url ? [`- **URL:** ${p.source.url}`] : [])
    );
  }

  const cleanPayload = { ...p };
  delete cleanPayload._hp;
  lines.push(
    "",
    "<details><summary>Maschinenlesbares JSON (omrail-report v0.2)</summary>",
    "",
    "```json",
    JSON.stringify(cleanPayload, null, 2),
    "```",
    "</details>"
  );
  return lines.join("\n");
}

export function buildGithubIssueUrl(p: ReportPayload): string {
  const labels = [p.mode === "missing" ? "missing-article" : "data-correction", `domain:${p.domain}`].join(",");
  let body = buildIssueMarkdown(p);
  const makeUrl = (b: string) => {
    const params = new URLSearchParams();
    params.set("title", buildIssueTitle(p));
    params.set("labels", labels);
    params.set("body", b);
    return `${GITHUB_REPO}/issues/new?${params.toString()}`;
  };
  let url = makeUrl(body);
  if (url.length > MAX_GITHUB_URL_LEN) {
    // Drop verbose JSON block if URL exceeds GitHub's GET limit
    body = body.replace(/<details>[\s\S]*<\/details>/, "_(JSON zu groß für URL – bitte bei Bedarf über „JSON kopieren“ ergänzen.)_");
    url = makeUrl(body);
  }
  return url;
}

// --- DOM Modal Controller ---

let dialogEl: HTMLDialogElement | null = null;
let currentMode: "correction" | "missing" = "correction";
let currentDomain: ReportDomain = "track";
let currentSubtype: DigitalSubtype = "COMMAND_STATION";
let currentTarget: ReportContext | null = null;
let currentDefs: ReportFieldDef[] = [];
let initialValues: Record<string, string> = {};
let initialFunctions: ReportFunctionKey[] = [];
let workingFunctions: ReportFunctionKey[] = [];

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function escHtml(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fieldLabel(def: ReportFieldDef): string {
  return getLang() === "en" ? def.labelEn : def.labelDe;
}

function readCurrentValues(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const def of currentDefs) {
    const input = document.getElementById(`rep-f-${def.key}`) as HTMLInputElement | HTMLSelectElement | null;
    out[def.key] = input ? input.value : "";
  }
  return out;
}

function updateDirtyState(): void {
  const badge = document.getElementById("rep-change-summary");
  const cur = readCurrentValues();
  let dirtyCount = 0;
  for (const def of currentDefs) {
    const input = document.getElementById(`rep-f-${def.key}`);
    const isDirty = currentMode === "correction" && (cur[def.key] ?? "").trim() !== (initialValues[def.key] ?? "").trim();
    if (isDirty) dirtyCount++;
    input?.classList.toggle("is-dirty", isDirty);
  }
  const fnChanged = currentDomain === "vehicle" && !functionsEqual(initialFunctions, workingFunctions);
  if (badge) {
    if (currentMode === "correction" && (dirtyCount > 0 || fnChanged)) {
      const total = dirtyCount + (fnChanged ? 1 : 0);
      badge.textContent = getLang() === "en" ? `${total} changed` : `${total} geändert`;
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }
}

function renderDynamicFields(prefill: Record<string, string>): void {
  const host = el<HTMLElement>("rep-dynamic-fields");
  currentDefs = getEntityFieldDefs(currentDomain, currentDomain === "digital" ? currentSubtype : undefined, currentMode);
  const lang = getLang();

  host.innerHTML = currentDefs
    .map((def) => {
      const label = lang === "en" ? def.labelEn : def.labelDe;
      const val = prefill[def.key] ?? "";
      const span = def.span2 ? " span-2" : "";
      if (def.type === "select" && def.options) {
        const opts = def.options
          .map((opt) => {
            const selected = opt === val ? " selected" : "";
            const text = opt === "" ? "—" : opt;
            return `<option value="${escHtml(opt)}"${selected}>${escHtml(text)}</option>`;
          })
          .join("");
        return `<label class="${span.trim()}"><span>${escHtml(label)}</span><select id="rep-f-${escHtml(def.key)}">${opts}</select></label>`;
      }
      const type = def.type === "number" ? "text" : (def.type ?? "text");
      const inputMode = def.type === "number" ? ' inputmode="decimal"' : "";
      return `<label class="${span.trim()}"><span>${escHtml(label)}</span><input id="rep-f-${escHtml(def.key)}" type="${type}"${inputMode} value="${escHtml(val)}" placeholder="${escHtml(def.placeholder ?? "")}" /></label>`;
    })
    .join("");

  host.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select").forEach((inp) => {
    inp.addEventListener("input", updateDirtyState);
    inp.addEventListener("change", updateDirtyState);
  });
  updateDirtyState();
}

function renderFunctionEditor(): void {
  const section = el<HTMLElement>("rep-functions-section");
  const show = currentDomain === "vehicle";
  section.hidden = !show;
  if (!show) return;

  const list = el<HTMLElement>("rep-fn-list");
  if (workingFunctions.length === 0) {
    list.innerHTML = `<p class="modal-hint" style="margin:4px 0">${escHtml(t("repFnEmpty"))}</p>`;
  } else {
    list.innerHTML = workingFunctions
      .map((fn, idx) => {
        const roleOpts = COMMON_FN_ROLES.map(
          (r) => `<option value="${r}"${(fn.role ?? "") === r ? " selected" : ""}>${r || "—"}</option>`
        ).join("");
        return `<div class="rep-fn-row" data-fn-idx="${idx}">
          <input type="number" min="0" max="68" class="rep-fn-key" value="${fn.key}" aria-label="F-key" />
          <input type="text" class="rep-fn-label" value="${escHtml(fn.label)}" placeholder="z. B. Spitzenlicht" aria-label="Function label" />
          <select class="rep-fn-role" aria-label="Function role">${roleOpts}</select>
          <button type="button" class="btn-icon rep-fn-del" data-del-fn="${idx}" title="Entfernen">×</button>
        </div>`;
      })
      .join("");

    list.querySelectorAll<HTMLElement>(".rep-fn-row").forEach((row) => {
      const idx = Number(row.dataset.fnIdx);
      row.querySelector<HTMLInputElement>(".rep-fn-key")?.addEventListener("input", (e) => {
        const v = Number((e.currentTarget as HTMLInputElement).value);
        if (Number.isInteger(v) && v >= 0 && v <= 68) workingFunctions[idx].key = v;
        updateDirtyState();
      });
      row.querySelector<HTMLInputElement>(".rep-fn-label")?.addEventListener("input", (e) => {
        workingFunctions[idx].label = (e.currentTarget as HTMLInputElement).value;
        updateDirtyState();
      });
      row.querySelector<HTMLSelectElement>(".rep-fn-role")?.addEventListener("change", (e) => {
        const val = (e.currentTarget as HTMLSelectElement).value;
        if (val) workingFunctions[idx].role = val;
        else delete workingFunctions[idx].role;
        updateDirtyState();
      });
      row.querySelector<HTMLButtonElement>("[data-del-fn]")?.addEventListener("click", () => {
        workingFunctions.splice(idx, 1);
        renderFunctionEditor();
        updateDirtyState();
      });
    });
  }
  updateDirtyState();
}

function buildPayloadFromDom(): ReportPayload {
  const cur = readCurrentValues();
  const comment = el<HTMLTextAreaElement>("rep-comment").value.trim() || undefined;
  const sourceTitle = el<HTMLInputElement>("rep-source-title").value.trim();
  const sourceUrl = el<HTMLInputElement>("rep-source-url").value.trim();
  const sourceType = el<HTMLSelectElement>("rep-source-type").value;
  const hp = el<HTMLInputElement>("rep-honeypot").value;

  const cleanFunctions = workingFunctions
    .filter((f) => f.label.trim().length > 0 && Number.isInteger(f.key) && f.key >= 0 && f.key <= 68)
    .map((f) => ({ key: f.key, label: f.label.trim(), ...(f.role ? { role: f.role } : {}) }))
    .sort((a, b) => a.key - b.key);
  const fnChanged = currentDomain === "vehicle" && !functionsEqual(initialFunctions, cleanFunctions);

  const base: ReportPayload = {
    omrailReport: "0.2",
    mode: currentMode,
    domain: currentDomain,
    ...(currentDomain === "digital" ? { subtype: currentSubtype } : {}),
    ...(currentMode === "correction"
      ? {
          target: {
            ...(currentTarget?.catalog ? { catalog: currentTarget.catalog } : {}),
            ...(currentTarget?.article ? { article: currentTarget.article } : {}),
            ...(currentTarget?.itemId ? { itemId: currentTarget.itemId } : {}),
            ...(currentTarget?.itemName ? { itemName: currentTarget.itemName } : {}),
          },
          changes: computeFieldChanges(currentDefs, initialValues, cur, getLang()),
        }
      : {
          data: Object.fromEntries(Object.entries(cur).filter(([, v]) => v.trim() !== "").map(([k, v]) => [k, v.trim()])),
        }),
    ...(currentDomain === "vehicle" && (fnChanged || (currentMode === "missing" && cleanFunctions.length > 0))
      ? { functions: cleanFunctions, functionsChanged: fnChanged }
      : {}),
    ...(comment ? { comment } : {}),
    ...(sourceTitle || sourceUrl
      ? {
          source: {
            type: sourceType,
            ...(sourceTitle ? { title: sourceTitle } : {}),
            ...(sourceUrl ? { url: sourceUrl } : {}),
          },
        }
      : {}),
    created: new Date().toISOString(),
    ...(hp ? { _hp: hp } : {}),
  };
  return base;
}

function showFeedback(htmlOrText: string, isError = false, asHtml = false): void {
  const fb = el<HTMLParagraphElement>("rep-feedback");
  if (asHtml) fb.innerHTML = htmlOrText;
  else fb.textContent = htmlOrText;
  fb.style.color = isError ? "var(--err)" : "var(--ok)";
  fb.hidden = false;
}

function ensureValid(): ReportPayload | null {
  const payload = buildPayloadFromDom();
  const check = validateReportInput(payload);
  if (!check.ok) {
    showFeedback(t(check.errorKey ?? "repErrEmptyCorrection"), true);
    return null;
  }
  return payload;
}

export function initReportModal(): void {
  dialogEl = document.getElementById("report-dialog") as HTMLDialogElement | null;
  if (!dialogEl) return;

  el<HTMLButtonElement>("report-close").addEventListener("click", () => dialogEl?.close());
  dialogEl.addEventListener("click", (ev) => {
    if (ev.target === dialogEl) dialogEl?.close();
  });

  el<HTMLSelectElement>("rep-domain").addEventListener("change", () => {
    currentDomain = el<HTMLSelectElement>("rep-domain").value as ReportDomain;
    el<HTMLElement>("rep-subtype-wrap").hidden = currentDomain !== "digital";
    renderDynamicFields({});
    renderFunctionEditor();
  });

  el<HTMLSelectElement>("rep-subtype").addEventListener("change", () => {
    currentSubtype = el<HTMLSelectElement>("rep-subtype").value as DigitalSubtype;
    renderDynamicFields({});
  });

  el<HTMLButtonElement>("rep-fn-add").addEventListener("click", () => {
    const used = new Set(workingFunctions.map((f) => f.key));
    let nextKey = 0;
    while (used.has(nextKey) && nextKey < 68) nextKey++;
    workingFunctions.push({ key: nextKey, label: "" });
    renderFunctionEditor();
  });

  el<HTMLButtonElement>("rep-fn-bulk-apply").addEventListener("click", () => {
    const ta = el<HTMLTextAreaElement>("rep-fn-bulk");
    const parsed = parseFunctionLines(ta.value);
    if (parsed.length === 0) return;
    const byKey = new Map(workingFunctions.map((f) => [f.key, f]));
    for (const p of parsed) {
      const existing = byKey.get(p.key);
      if (existing) existing.label = p.label;
      else byKey.set(p.key, { key: p.key, label: p.label });
    }
    workingFunctions = [...byKey.values()].sort((a, b) => a.key - b.key);
    ta.value = "";
    renderFunctionEditor();
  });

  el<HTMLButtonElement>("rep-open-issue").addEventListener("click", () => {
    const payload = ensureValid();
    if (!payload) return;
    window.open(buildGithubIssueUrl(payload), "_blank", "noopener,noreferrer");
  });

  el<HTMLButtonElement>("rep-copy-json").addEventListener("click", async () => {
    const payload = ensureValid();
    if (!payload) return;
    const clean = { ...payload };
    delete clean._hp;
    await navigator.clipboard.writeText(JSON.stringify(clean, null, 2));
    showFeedback(t("copied"));
  });

  el<HTMLButtonElement>("rep-download-json").addEventListener("click", () => {
    const payload = ensureValid();
    if (!payload) return;
    const clean = { ...payload };
    delete clean._hp;
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const tag = currentTarget?.itemId?.replace(/[:/]/g, "-") || currentDomain;
    a.download = `omrail-report-${tag}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const endpoint = window.OMRAIL_CONFIG?.reportEndpoint?.trim();
  const sendBtn = el<HTMLButtonElement>("rep-send-endpoint");
  const issueBtn = el<HTMLButtonElement>("rep-open-issue");
  const noteEl = el<HTMLElement>("rep-action-note");
  if (endpoint) {
    sendBtn.hidden = false;
    sendBtn.classList.add("btn-primary");
    issueBtn.classList.remove("btn-primary");
    noteEl.textContent = t("repActionNoteDirect");
    sendBtn.addEventListener("click", async () => {
      const payload = ensureValid();
      if (!payload) return;
      sendBtn.disabled = true;
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          issueUrl?: string;
          issueNumber?: number;
          error?: string;
        };
        if (!res.ok || json.ok === false) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        if (json.issueUrl && /^https:\/\/github\.com\//.test(json.issueUrl)) {
          const num = json.issueNumber ? `#${json.issueNumber}` : "";
          showFeedback(
            `${escHtml(t("sentOk"))} <a href="${escHtml(json.issueUrl)}" target="_blank" rel="noopener noreferrer">Issue ${escHtml(num)}</a>`,
            false,
            true
          );
        } else {
          showFeedback(t("sentOk"));
        }
      } catch (e) {
        showFeedback(t("sentErr") + (e as Error).message, true);
      } finally {
        sendBtn.disabled = false;
      }
    });
  } else {
    sendBtn.hidden = true;
    sendBtn.classList.remove("btn-primary");
    issueBtn.classList.add("btn-primary");
    noteEl.textContent = t("repActionNote");
  }
}

export function openReportModal(ctx: ReportContext): void {
  if (!dialogEl) return;
  currentMode = ctx.mode;
  currentDomain = ctx.domain;
  currentSubtype = ctx.subtype ?? "COMMAND_STATION";
  currentTarget = ctx;
  initialValues = { ...(ctx.values ?? {}) };
  initialFunctions = (ctx.functions ?? []).map((f) => ({ ...f }));
  workingFunctions = (ctx.functions ?? []).map((f) => ({ ...f }));

  const isMissing = ctx.mode === "missing";
  el<HTMLElement>("report-dialog-title").textContent = t(isMissing ? "reportTitleMissing" : "reportTitle");
  el<HTMLSelectElement>("rep-domain").value = currentDomain;
  el<HTMLSelectElement>("rep-subtype").value = currentSubtype;
  el<HTMLElement>("rep-domain-wrap").hidden = !isMissing;
  el<HTMLElement>("rep-subtype-wrap").hidden = !isMissing || currentDomain !== "digital";

  const banner = el<HTMLElement>("rep-context-banner");
  if (!isMissing) {
    const idLabel = ctx.itemId || [ctx.catalog, ctx.article].filter(Boolean).join(":");
    banner.innerHTML = `<span class="pill">${escHtml(ctx.domain)}${ctx.subtype ? ` · ${escHtml(ctx.subtype)}` : ""}</span>${idLabel ? ` <strong>${escHtml(idLabel)}</strong>` : ""}${ctx.itemName ? ` <span>${escHtml(ctx.itemName)}</span>` : ""} <span id="rep-change-summary" class="pill pill-warn rep-change-badge" hidden></span>`;
    banner.hidden = false;
  } else {
    banner.hidden = true;
    banner.innerHTML = "";
  }

  el<HTMLTextAreaElement>("rep-comment").value = ctx.initialComment ?? "";
  el<HTMLInputElement>("rep-source-title").value = "";
  el<HTMLInputElement>("rep-source-url").value = "";
  el<HTMLInputElement>("rep-honeypot").value = "";
  el<HTMLParagraphElement>("rep-feedback").hidden = true;
  const bulk = el<HTMLTextAreaElement>("rep-fn-bulk");
  if (bulk) bulk.value = "";

  renderDynamicFields(initialValues);
  renderFunctionEditor();
  dialogEl.showModal();
}

export { fieldLabel };
