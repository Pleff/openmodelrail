import { t } from "./i18n.js";
import {
  detectFormat,
  omrailToOmrifWithReport,
  omrifToOmrail,
  segmentEnd,
  segmentLength,
  segmentStart,
  type BrowserLayoutDoc,
} from "./omrif.js";
import { renderLayoutSvg, renderTrackSvg, type TrackItem } from "./svg.js";

export interface ToolsHost {
  fetchJson: <T>(url: string) => Promise<T>;
  getTrackCatalogUrls: () => Array<{ id: string; url: string }>;
}

const KNOWN_KINDS = new Set([
  "track-system",
  "track-compatibility",
  "prototype-catalog",
  "vehicle-catalog",
  "digital-catalog",
  "layout",
]);

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

const SAMPLE_OMRIF_V1 = {
  version: "1.0",
  layout: {
    attributes: { units: "cm", length: 80, width: 45 },
    endpoints: [
      { id: 1, coord: [10, 25, 0], direction: 90 },
      { id: 2, coord: [28.83, 25, 0.5], direction: 270 },
      { id: 3, coord: [28.83, 25, 0.5], direction: 90 },
      { id: 4, coord: [48.83, 21, 1.0], direction: 270 },
      { id: 5, coord: [48.83, 21, 1.0], direction: 90 },
      { id: 6, coord: [63.83, 21, 1.0], direction: 270 },
      { id: 7, coord: [19.4, 34, 4.5], direction: 0 },
      { id: 8, coord: [19.4, 16, 4.5], direction: 180 },
    ],
    connections: [
      [2, 3],
      [4, 5],
    ],
    parts: [
      {
        attributes: { id: 1, guid: "00000000-0000-4000-8000-000000000101", bridge: false, hidden: false, label: "S188.3", type: "straight" },
        "endpoint-ids": [1, 2],
        drawing: { lines: [{ p1: [10, 25, 0], p2: [28.83, 25, 0.5], width: 1.65 }] },
        routes: [{ from: 1, to: 2, length: 18.83, section: 1, "direction-of-travel": "both", route: [{ type: "line", p1: [10, 25, 0], p2: [28.83, 25, 0.5] }] }],
      },
      {
        attributes: { id: 2, guid: "00000000-0000-4000-8000-000000000102", bridge: false, hidden: false, label: "Flex Bézier", type: "flex" },
        "endpoint-ids": [3, 4],
        drawing: { beziers: [{ cp1: [28.83, 25, 0.5], cp2: [35.5, 25], cp3: [42, 21], cp4: [48.83, 21, 1.0], width: 1.65 }] },
        routes: [{ from: 3, to: 4, length: 20.4, section: 1, "direction-of-travel": "both", route: [{ type: "bezier", cp1: [28.83, 25, 0.5], cp2: [35.5, 25], cp3: [42, 21], cp4: [48.83, 21, 1.0] }] }],
      },
      {
        attributes: { id: 3, guid: "00000000-0000-4000-8000-000000000103", bridge: false, hidden: true, label: "Tunnel S150", type: "straight" },
        "endpoint-ids": [5, 6],
        drawing: { lines: [{ p1: [48.83, 21, 1.0], p2: [63.83, 21, 1.0], width: 1.65 }] },
        routes: [{ from: 5, to: 6, length: 15, section: 2, "direction-of-travel": "both", route: [{ type: "line", p1: [48.83, 21, 1.0], p2: [63.83, 21, 1.0] }] }],
      },
      {
        attributes: { id: 4, guid: "00000000-0000-4000-8000-000000000104", bridge: true, hidden: false, label: "Bridge S180", type: "straight" },
        "endpoint-ids": [7, 8],
        drawing: { lines: [{ p1: [19.4, 34, 4.5], p2: [19.4, 16, 4.5], width: 1.65 }] },
        routes: [{ from: 7, to: 8, length: 18, "direction-of-travel": "both", route: [{ type: "line", p1: [19.4, 34, 4.5], p2: [19.4, 16, 4.5] }] }],
      },
    ],
    sections: [
      { id: 1, name: "Ramp East", length: 39.23 },
      { id: 2, name: "Tunnel Portal", length: 15 },
    ],
    vclearancepoints: [{ part1: 1, part2: 4, pos: [19.4, 25], clearance: 4.0 }],
  },
};

function checkTrackItemGeom(item: TrackItem, errs: string[]): void {
  const ports = new Map<string, { x: number; y: number }>();
  for (const p of item.geometry.ports ?? []) {
    if (ports.has(p.id)) errs.push(`${item.id}: duplicate port '${p.id}'`);
    ports.set(p.id, { x: p.x, y: p.y });
  }
  for (let i = 0; i < (item.geometry.paths ?? []).length; i++) {
    const path = item.geometry.paths[i];
    const fp = ports.get(path.from);
    const tp = ports.get(path.to);
    if (!fp || !tp) {
      errs.push(`${item.id} path[${i}]: missing port '${!fp ? path.from : path.to}'`);
      continue;
    }
    const segs = path.segments ?? [];
    if (segs.length === 0) {
      errs.push(`${item.id} path[${i}]: empty segments[]`);
      continue;
    }
    const s0 = segmentStart(segs[0]);
    const eN = segmentEnd(segs[segs.length - 1]);
    if (path.from !== path.to) {
      const fwd = Math.hypot(s0.x - fp.x, s0.y - fp.y) + Math.hypot(eN.x - tp.x, eN.y - tp.y);
      const rev = Math.hypot(s0.x - tp.x, s0.y - tp.y) + Math.hypot(eN.x - fp.x, eN.y - fp.y);
      if (Math.min(fwd, rev) > 0.5) {
        errs.push(`${item.id} path[${i}] (${path.from}->${path.to}): endpoint drift > 0.5 mm`);
      }
    }
    for (let s = 1; s < segs.length; s++) {
      const prevEnd = segmentEnd(segs[s - 1]);
      const curStart = segmentStart(segs[s]);
      if (Math.hypot(prevEnd.x - curStart.x, prevEnd.y - curStart.y) > 0.5) {
        errs.push(`${item.id} path[${i}]: segment gap > 0.5 mm at index ${s}`);
      }
    }
    const computed = segs.reduce((acc, s) => acc + segmentLength(s), 0);
    if (Math.abs(path.lengthMm - computed) > 0.25) {
      errs.push(`${item.id} path[${i}]: lengthMm ${path.lengthMm} != segment sum ${computed.toFixed(2)} mm`);
    }
  }
}

export function validateOmrailClient(doc: Record<string, unknown>): string[] {
  const errs: string[] = [];
  if (typeof doc.omrail !== "string" || !/^0\.1(\.\d+)?$/.test(doc.omrail)) {
    errs.push("Field 'omrail' must match '0.1' or '0.1.x'.");
  }
  const kind = doc.kind;
  if (typeof kind !== "string" || !KNOWN_KINDS.has(kind)) {
    errs.push(`Unknown or missing document kind: ${String(kind)}`);
    return errs;
  }
  if (typeof doc.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(doc.id)) {
    errs.push("Field 'id' must be a lowercase slug (^[a-z0-9][a-z0-9-]*$).");
  }
  if (typeof doc.lang !== "string" || !doc.lang) {
    errs.push("Missing required field 'lang'.");
  }

  if (kind === "track-system") {
    const items = doc.items as TrackItem[] | undefined;
    if (!Array.isArray(items) || items.length === 0) errs.push("Missing non-empty 'items[]'.");
    else items.forEach((it) => checkTrackItemGeom(it, errs));
  }

  if (kind === "layout") {
    const customTracks = (doc.customTracks as TrackItem[] | undefined) ?? [];
    customTracks.forEach((ct) => checkTrackItemGeom(ct, errs));

    const tracks = (doc.tracks as Array<{ id: string; guid?: string; levelId?: string }> | undefined) ?? [];
    const placedIds = new Set<string>();
    const guids = new Set<string>();
    const levelIds = new Set<string>(((doc.levels as Array<{ id?: string }> | undefined) ?? []).map((l) => l.id).filter(Boolean) as string[]);

    for (const tr of tracks) {
      if (placedIds.has(tr.id)) errs.push(`Duplicate track id '${tr.id}'.`);
      placedIds.add(tr.id);
      if (tr.guid) {
        if (guids.has(tr.guid)) errs.push(`Duplicate guid '${tr.guid}'.`);
        guids.add(tr.guid);
      }
      if (tr.levelId && !levelIds.has(tr.levelId)) errs.push(`track '${tr.id}': unknown levelId '${tr.levelId}'.`);
    }
    const usedPorts = new Map<string, number>();
    const conns = (doc.connections as Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string } }> | undefined) ?? [];
    conns.forEach((c, ci) => {
      if (!placedIds.has(c.a.trackId) && !c.a.trackId.startsWith("#")) errs.push(`connection: unknown trackId '${c.a.trackId}'.`);
      if (!placedIds.has(c.b.trackId) && !c.b.trackId.startsWith("#")) errs.push(`connection: unknown trackId '${c.b.trackId}'.`);
      for (const end of [c.a, c.b]) {
        if (end.trackId.startsWith("#")) continue;
        const pk = `${end.trackId}:${end.port}`;
        if (usedPorts.has(pk)) errs.push(`connections[${ci}]: port '${pk}' already used in connections[${usedPorts.get(pk)}].`);
        else usedPorts.set(pk, ci);
      }
    });
    const groupIds = new Set<string>();
    for (const g of (doc.groups as Array<{ id: string; trackIds: string[] }> | undefined) ?? []) {
      if (groupIds.has(g.id)) errs.push(`group: duplicate id '${g.id}'.`);
      groupIds.add(g.id);
      for (const tid of g.trackIds ?? []) {
        if (!placedIds.has(tid)) errs.push(`group '${g.id}': unknown trackId '${tid}'.`);
      }
    }
    const scenery = doc.scenery as
      | {
          terrain?: { heightGrid?: { cols: number; rows: number; heightsMm: number[] } };
          buildings?: Array<{ id: string }>;
          roads?: Array<{ id: string }>;
          areas?: Array<{ id: string }>;
        }
      | undefined;
    if (scenery?.terrain?.heightGrid) {
      const hg = scenery.terrain.heightGrid;
      if (hg.heightsMm.length !== hg.cols * hg.rows) {
        errs.push(`scenery.terrain.heightGrid: expected ${hg.cols * hg.rows} heightsMm entries, got ${hg.heightsMm.length}.`);
      }
    }
    const checkSceneryIds = (label: string, items?: Array<{ id: string }>) => {
      const seen = new Set<string>();
      for (const it of items ?? []) {
        if (seen.has(it.id)) errs.push(`${label}: duplicate id '${it.id}'.`);
        seen.add(it.id);
      }
    };
    checkSceneryIds("scenery.buildings", scenery?.buildings);
    checkSceneryIds("scenery.roads", scenery?.roads);
    checkSceneryIds("scenery.areas", scenery?.areas);
  }
  return errs;
}

let cachedRawInput = "";
let cachedFilename = "layout";

export function renderToolsTab(host: ToolsHost): void {
  const container = document.getElementById("tools-content");
  if (!container) return;

  container.innerHTML = `
    <div class="card">
      <h2>${esc(t("toolsTitle"))}</h2>
      <p class="subtitle">${esc(t("toolsIntro"))}</p>
      <div class="dropzone" id="tools-dropzone" tabindex="0" role="button" aria-label="${esc(t("dropHint"))}">
        <input type="file" id="tools-file-input" accept=".json,.omrif,.omrail.json" hidden />
        <div class="dropzone-title">${esc(t("dropHint"))}</div>
        <div class="dropzone-sub">${esc(t("dropSub"))}</div>
      </div>
      <div class="tools-samples">
        <span class="inline-label">${esc(t("toolsSamples"))}</span>
        <button type="button" class="btn btn-sm" id="sample-omrif">${esc(t("sampleOmrif"))}</button>
        <button type="button" class="btn btn-sm" id="sample-layout">${esc(t("sampleLayout"))}</button>
        <button type="button" class="btn btn-sm" id="sample-h0">${esc(t("sampleH0"))}</button>
      </div>
      <textarea id="tools-textarea" class="tools-textarea" rows="8" placeholder="{ &quot;omrail&quot;: &quot;0.1.0&quot;, ... } / { &quot;version&quot;: &quot;1.0&quot;, &quot;layout&quot;: { ... } }"></textarea>
      <div class="modal-actions" style="margin-top:10px">
        <button type="button" class="btn btn-primary" id="tools-run">${esc(t("toolsValidateBtn"))}</button>
        <button type="button" class="btn" id="tools-clear">${esc(t("toolsClearBtn"))}</button>
      </div>
    </div>
    <div id="tools-result"></div>
  `;

  const dropzone = document.getElementById("tools-dropzone")!;
  const fileInput = document.getElementById("tools-file-input") as HTMLInputElement;
  const textarea = document.getElementById("tools-textarea") as HTMLTextAreaElement;
  const resultEl = document.getElementById("tools-result")!;

  if (cachedRawInput) textarea.value = cachedRawInput;

  const loadText = (text: string, filename: string) => {
    cachedRawInput = text;
    cachedFilename = filename.replace(/\.(omrail\.json|omrif|json)$/i, "") || "layout";
    textarea.value = text;
    void processInput(text, cachedFilename, resultEl, host);
  };

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    void file.text().then((txt) => loadText(txt, file.name));
  });
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    void file.text().then((txt) => loadText(txt, file.name));
  });

  document.getElementById("sample-omrif")?.addEventListener("click", () => {
    loadText(JSON.stringify(SAMPLE_OMRIF_V1, null, 2), "sample-anyrail.omrif");
  });
  document.getElementById("sample-layout")?.addEventListener("click", async () => {
    const doc = await host.fetchJson<Record<string, unknown>>("./api/v0.1/layouts/demo-digital-oval.omrail.json");
    loadText(JSON.stringify(doc, null, 2), "demo-digital-oval.omrail.json");
  });
  document.getElementById("sample-h0")?.addEventListener("click", async () => {
    const doc = await host.fetchJson<{ items: Array<{ article: string }> }>("./api/v0.1/tracks/h0-maerklin-c.omrail.json");
    const turnout = doc.items.find((i) => i.article === "24611") ?? doc.items[0];
    loadText(JSON.stringify(turnout, null, 2), "h0-maerklin-c-24611.json");
  });

  document.getElementById("tools-run")?.addEventListener("click", () => {
    cachedRawInput = textarea.value;
    void processInput(textarea.value, cachedFilename, resultEl, host);
  });
  document.getElementById("tools-clear")?.addEventListener("click", () => {
    cachedRawInput = "";
    textarea.value = "";
    resultEl.innerHTML = "";
  });

  if (cachedRawInput) {
    void processInput(cachedRawInput, cachedFilename, resultEl, host);
  }
}

async function processInput(raw: string, baseName: string, resultEl: HTMLElement, host: ToolsHost): Promise<void> {
  if (!raw.trim()) return;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    resultEl.innerHTML = `<div class="card validation-err"><strong>JSON Parse Error:</strong> ${esc((e as Error).message)}</div>`;
    return;
  }

  const rec = parsed as Record<string, unknown>;
  const fmt = detectFormat(parsed);

  // Single trackItem preview helper
  if (fmt === "unknown" && rec && typeof rec === "object" && rec.geometry && Array.isArray((rec.geometry as Record<string, unknown>).ports)) {
    const item = rec as unknown as TrackItem;
    const errs: string[] = [];
    checkTrackItemGeom(item, errs);
    resultEl.innerHTML = `
      <div class="card">
        <div class="pill-row" style="margin-top:0">
          <span class="pill pill-accent">trackItem</span>
          <span class="pill ${errs.length === 0 ? "pill-ok" : "pill-err"}">${errs.length === 0 ? esc(t("toolsValidOk")) : `${errs.length} Fehler`}</span>
        </div>
        <h3 style="margin:10px 0 4px">${esc(item.name ?? item.id)}</h3>
        <div class="svg-box">${renderTrackSvg(item, item.geometry.states?.length ? 0 : undefined)}</div>
        ${errs.length ? `<ul class="validation-list">${errs.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
      </div>
    `;
    return;
  }

  if (fmt === "unknown") {
    resultEl.innerHTML = `<div class="card validation-err">${esc(t("toolsUnknownFmt"))}</div>`;
    return;
  }

  const isOmrif = fmt === "omrif-official" || fmt === "omrif-simple";
  const workingDoc: Record<string, unknown> = isOmrif
    ? (omrifToOmrail(rec, baseName) as unknown as Record<string, unknown>)
    : rec;

  const errs = validateOmrailClient(workingDoc);
  const fmtLabel =
    fmt === "omrif-official"
      ? "OMRIF v1.0 (AnyRail) → omrail"
      : fmt === "omrif-simple"
        ? "OMRIF → omrail"
        : `OpenModelRail (${String(workingDoc.kind)})`;

  let svgHtml = "";
  let statsHtml = "";
  let convertOutput = "";
  let convertFilename = "";
  let convertLabel = "";
  let exportWarnings: string[] = [];

  if (workingDoc.kind === "layout") {
    const layout = workingDoc as unknown as BrowserLayoutDoc;
    const lookup = new Map<string, TrackItem>();
    const catalogGauges = new Map<string, number>();
    for (const ct of layout.customTracks ?? []) lookup.set(ct.id, ct);
    const catalogUrls = host.getTrackCatalogUrls();
    const neededCatalogs = new Set<string>();
    for (const tr of layout.tracks) {
      const ns = tr.trackRef.split(":")[0];
      if (ns && ns !== "custom") neededCatalogs.add(ns);
    }
    for (const cid of neededCatalogs) {
      const entry = catalogUrls.find((c) => c.id === cid);
      if (entry) {
        try {
          const cat = await host.fetchJson<{ gaugeMm?: number; items: TrackItem[] }>(entry.url);
          if (typeof cat.gaugeMm === "number") catalogGauges.set(cid, cat.gaugeMm);
          for (const it of cat.items) lookup.set(it.id, it);
        } catch {
          // ignore offline catalog fetch errors
        }
      }
    }
    svgHtml = `<div class="svg-box svg-layout">${renderLayoutSvg(layout, lookup, catalogGauges)}</div>`;
    statsHtml = `
      <div class="pill-row">
        <span class="pill pill-mono">${esc(layout.scale)} (${esc(layout.gaugeMm)} mm)</span>
        <span class="pill">${esc(layout.tracks.length)} tracks</span>
        <span class="pill">${esc(layout.connections?.length ?? 0)} connections</span>
        <span class="pill">${esc(layout.digital?.blocks?.length ?? 0)} blocks</span>
      </div>
    `;
    if (isOmrif) {
      convertOutput = JSON.stringify(workingDoc, null, 2);
      convertFilename = `${baseName}.omrail.json`;
      convertLabel = t("toolsDownloadOmrail");
    } else {
      const report = omrailToOmrifWithReport(layout, lookup, { allowPartialExport: true });
      convertOutput = JSON.stringify(report.document, null, 2);
      exportWarnings = report.warnings.map((w) => `[${w.code}] ${w.message}`);
      convertFilename = `${baseName}.omrif`;
      convertLabel = t("toolsDownloadOmrif");
    }
  } else if (workingDoc.kind === "track-system") {
    const items = (workingDoc.items as TrackItem[] | undefined) ?? [];
    const defaultGauge = typeof workingDoc.gaugeMm === "number" ? workingDoc.gaugeMm : undefined;
    const extraGauges = Array.isArray(workingDoc.additionalGaugesMm) ? (workingDoc.additionalGaugesMm as number[]) : [];
    const gaugeText = [defaultGauge, ...extraGauges].filter((g) => g !== undefined).join(" / ");
    statsHtml = `<div class="pill-row"><span class="pill pill-mono">${esc(workingDoc.gaugeDesignation ?? workingDoc.scale)} (${esc(gaugeText)} mm)</span><span class="pill">${items.length} items</span></div>`;
    if (items[0]) svgHtml = `<div class="svg-box">${renderTrackSvg(items[0], items[0].geometry.states?.length ? 0 : undefined, defaultGauge)}</div>`;
  }

  resultEl.innerHTML = `
    <div class="card">
      <div class="detail-header">
        <div>
          <div class="pill-row" style="margin-top:0">
            <span class="pill pill-accent">${esc(fmtLabel)}</span>
            <span class="pill ${errs.length === 0 ? "pill-ok" : "pill-err"}">${errs.length === 0 ? esc(t("toolsValidOk")) : `${errs.length} ${esc(t("toolsErrors"))}`}</span>
          </div>
          ${statsHtml}
        </div>
        ${
          convertOutput
            ? `<div class="detail-actions">
                <button type="button" class="btn btn-primary btn-sm" id="tools-dl-converted">${esc(convertLabel)}</button>
                <button type="button" class="btn btn-sm" id="tools-copy-converted">${esc(t("copyJson"))}</button>
              </div>`
            : ""
        }
      </div>
      ${errs.length > 0 ? `<ul class="validation-list">${errs.slice(0, 25).map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
      ${exportWarnings.length > 0 ? `<ul class="validation-list" style="background:#fef3c7;border-color:#f59e0b;color:#78350f">${exportWarnings.slice(0, 25).map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
      ${svgHtml}
      ${
        convertOutput
          ? `<details class="raw-json-details" style="margin-top:12px">
              <summary>${esc(t("toolsConvertedPreview"))}</summary>
              <pre class="code-box"><code>${esc(convertOutput.slice(0, 12000))}${convertOutput.length > 12000 ? "\n… (truncated preview; download for full file)" : ""}</code></pre>
            </details>`
          : ""
      }
    </div>
  `;

  document.getElementById("tools-dl-converted")?.addEventListener("click", () => {
    downloadText(convertFilename, convertOutput + "\n");
  });
  document.getElementById("tools-copy-converted")?.addEventListener("click", (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    void navigator.clipboard.writeText(convertOutput).then(() => {
      const old = btn.textContent;
      btn.textContent = t("copied");
      setTimeout(() => { btn.textContent = old; }, 1200);
    });
  });
}
