import { applyStaticTranslations, getLang, setLang, t } from "./i18n.js";
import { initReportModal, openReportModal } from "./report.js";
import { renderLayoutSvg, renderTrackSvg, type LayoutDoc, type TrackItem } from "./svg.js";

interface ApiIndexEntry {
  id: string;
  name: string;
  maker?: string;
  scale?: string;
  gaugeMm?: number;
  domain?: string;
  itemCount?: number;
  articleCount?: number;
  trackCount?: number;
  profiles?: string[];
  url: string;
  sha256: string;
}

interface ApiIndex {
  omrail: string;
  generatedAt: string;
  licenseData: string;
  licenseSpec: string;
  schemas: Record<string, string>;
  tracks: ApiIndexEntry[];
  compatibility: ApiIndexEntry[];
  vehicles: ApiIndexEntry[];
  digital: ApiIndexEntry[];
  layouts: ApiIndexEntry[];
}

interface SearchTrack {
  catalogId: string;
  id: string;
  article: string;
  name: string;
  kind: string;
  group?: string;
  hand?: string;
  code?: string;
  aliases?: string[];
  certainty?: string;
}

interface SearchVehicle {
  catalogId: string;
  id: string;
  article: string;
  name: string;
  ean?: string;
  kind: string;
  category?: string;
  era?: string;
  railway?: string;
  lengthMm: number;
  digitalVariant?: string;
  sound?: boolean;
  certainty?: string;
}

interface SearchIndex {
  tracks: SearchTrack[];
  vehicles: SearchVehicle[];
}

interface SourceEntry {
  type: string;
  kind?: string;
  title: string;
  maker?: string;
  date?: string;
  url?: string;
  file?: string;
}

interface TrackCatalogDoc {
  id: string;
  name: string;
  maker?: string;
  scale: string;
  gaugeMm: number;
  buildHeightMm?: number;
  trackSpacingMm?: number;
  railProfile?: string;
  sources?: Record<string, SourceEntry>;
  items: Array<
    TrackItem & {
      group?: string;
      hand?: string;
      mirrorArticle?: string;
      doubleTrack?: boolean;
      parametric?: Record<string, unknown>;
      electric?: Record<string, unknown>;
      structure?: Record<string, unknown>;
      externalRefs?: Record<string, string | string[]>;
      src?: string;
      certainty?: string;
      note?: string;
    }
  >;
}

interface CompatDoc {
  pairs: Array<{
    systemA: string;
    systemB: string;
    compatibility: string;
    adapterNote?: string;
    note?: string;
  }>;
}

interface VehicleCatalogDoc {
  id: string;
  name: string;
  sources: Record<string, SourceEntry>;
  articles: Array<{
    id: string;
    article: string;
    name: string;
    ean?: string;
    family?: string;
    status?: string;
    setLengthMm?: number;
    fixedConsist?: boolean;
    src: string;
    prov?: Record<string, string>;
    certainty?: string;
    docs?: string[];
    units: Array<{
      name?: string;
      kind?: string;
      category?: string;
      traction?: string;
      railway?: string;
      era?: string;
      lengthMm?: number;
      count?: number;
      vmaxKmh?: number;
      minRadiusMm?: number;
      coupler?: string;
      lights?: string;
      digital?: {
        variant?: string;
        interface?: string;
        protocols?: string[];
        sound?: boolean;
        functions?: Array<{ key: number; label: string; role?: string }>;
      };
    }>;
  }>;
}

const MAX_LIST = 250;
let apiIndex: ApiIndex;
let searchIndex: SearchIndex;
const jsonCache = new Map<string, unknown>();

let selectedTrackId: string | null = null;
let selectedTrackStateIdx: number | undefined = undefined;
let selectedVehicleId: string | null = null;
let digitalLoaded = false;
let layoutsLoaded = false;

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function certaintyBadge(cert?: string): string {
  if (!cert) return "";
  const cls = cert === "CONFIRMED" || cert === "MEASURED" ? "pill-ok" : cert === "CONFLICTING" ? "pill-err" : "pill-warn";
  return `<span class="pill ${cls}">${esc(cert)}</span>`;
}

async function fetchJson<T>(url: string): Promise<T> {
  if (jsonCache.has(url)) return jsonCache.get(url) as T;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const data = (await res.json()) as T;
  jsonCache.set(url, data);
  return data;
}

function setStatus(msg: string | null): void {
  const bar = document.getElementById("status-bar")!;
  if (!msg) {
    bar.hidden = true;
    bar.textContent = "";
  } else {
    bar.hidden = false;
    bar.textContent = msg;
  }
}

function uniqueSorted(values: Array<string | undefined>): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b));
}

function fillSelect(id: string, allLabel: string, options: Array<{ value: string; label: string }>): void {
  const sel = document.getElementById(id) as HTMLSelectElement;
  const prev = sel.value;
  sel.innerHTML =
    `<option value="">${esc(allLabel)}</option>` +
    options.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join("");
  if (options.some((o) => o.value === prev)) sel.value = prev;
}

function renderTrackList(): void {
  const q = (document.getElementById("track-search") as HTMLInputElement).value.trim().toLowerCase();
  const cat = (document.getElementById("track-catalog-filter") as HTMLSelectElement).value;
  const kind = (document.getElementById("track-kind-filter") as HTMLSelectElement).value;

  const matches = searchIndex.tracks.filter((item) => {
    if (cat && item.catalogId !== cat) return false;
    if (kind && item.kind !== kind) return false;
    if (!q) return true;
    return (
      item.article.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      (item.code?.toLowerCase().includes(q) ?? false) ||
      (item.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false)
    );
  });

  document.getElementById("track-count")!.textContent = String(matches.length);
  const pane = document.getElementById("track-list")!;
  if (matches.length === 0) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return;
  }

  const slice = matches.slice(0, MAX_LIST);
  pane.innerHTML =
    slice
      .map(
        (m) => `<button type="button" class="list-item ${m.id === selectedTrackId ? "selected" : ""}" data-id="${esc(m.id)}" data-cat="${esc(m.catalogId)}">
          <div class="list-item-top">
            <span class="list-article">${esc(m.article)}${m.code ? ` · ${esc(m.code)}` : ""}</span>
            <span class="pill">${esc(m.kind)}</span>
          </div>
          <div class="list-name">${esc(m.name)}</div>
          <div class="list-meta">
            <span>${esc(m.catalogId)}</span>
            ${m.certainty ? `<span>${esc(m.certainty)}</span>` : ""}
          </div>
        </button>`
      )
      .join("") +
    (matches.length > MAX_LIST
      ? `<div class="list-truncated">${esc(t("truncatedHint", { n: MAX_LIST, total: matches.length }))}</div>`
      : "");

  pane.querySelectorAll<HTMLButtonElement>(".list-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedTrackId = btn.dataset.id!;
      selectedTrackStateIdx = undefined;
      pane.querySelectorAll(".list-item").forEach((el) => el.classList.remove("selected"));
      btn.classList.add("selected");
      void showTrackDetail(btn.dataset.cat!, btn.dataset.id!);
    });
  });
}

async function showTrackDetail(catalogId: string, itemId: string): Promise<void> {
  const pane = document.getElementById("track-detail")!;
  const entry = apiIndex.tracks.find((c) => c.id === catalogId);
  if (!entry) return;
  try {
    const doc = await fetchJson<TrackCatalogDoc>(entry.url);
    const item = doc.items.find((i) => i.id === itemId);
    if (!item) return;

    const compatEntry = apiIndex.compatibility[0];
    const compatDoc = compatEntry ? await fetchJson<CompatDoc>(compatEntry.url) : null;
    const compatPairs = compatDoc
      ? compatDoc.pairs.filter((p) => p.systemA === catalogId || p.systemB === catalogId)
      : [];

    const states = item.geometry.states ?? [];
    if (selectedTrackStateIdx === undefined && states.length > 0) {
      selectedTrackStateIdx = 0;
    }

    const paramRows = item.parametric
      ? Object.entries(item.parametric)
          .map(([k, v]) => `<tr><th class="mono">${esc(k)}</th><td class="mono">${esc(v)}</td></tr>`)
          .join("")
      : "";

    const electricRows = item.electric
      ? Object.entries(item.electric)
          .map(([k, v]) => `<tr><th class="mono">${esc(k)}</th><td class="mono">${esc(v)}</td></tr>`)
          .join("")
      : "";

    const extRows = item.externalRefs
      ? Object.entries(item.externalRefs)
          .map(
            ([k, v]) =>
              `<tr><th class="mono">${esc(k)}</th><td class="mono">${esc(Array.isArray(v) ? v.join(", ") : v)}</td></tr>`
          )
          .join("")
      : "";

    const srcInfo = item.src && doc.sources ? doc.sources[item.src] : undefined;

    pane.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(item.id)}</span>
          <h2>${esc(item.name)}</h2>
          <div class="pill-row">
            <span class="pill">${esc(item.kind)}</span>
            ${item.hand ? `<span class="pill">${esc(item.hand)}</span>` : ""}
            ${item.doubleTrack ? `<span class="pill">DOUBLE TRACK</span>` : ""}
            ${certaintyBadge(item.certainty)}
            ${doc.railProfile ? `<span class="pill">${esc(doc.railProfile)}</span>` : ""}
            ${doc.buildHeightMm !== undefined ? `<span class="pill">${esc(doc.buildHeightMm)} mm</span>` : ""}
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-track-json">${esc(t("copyJson"))}</button>
          <button type="button" class="btn btn-sm btn-primary" id="btn-report-track">${esc(t("reportError"))}</button>
        </div>
      </div>

      <div class="svg-box" id="track-svg-wrap">${renderTrackSvg(item, selectedTrackStateIdx)}</div>
      ${
        states.length > 0
          ? `<div class="state-bar"><span class="inline-label">${esc(t("geometryState"))}</span>` +
            states
              .map(
                (st, idx) =>
                  `<button type="button" class="btn btn-sm btn-state ${idx === selectedTrackStateIdx ? "active" : ""}" data-state-idx="${idx}">${esc(st.name ?? st.id)}</button>`
              )
              .join("") +
            `</div>`
          : ""
      }

      ${item.note ? `<p style="font-size:13px;color:var(--muted);margin:10px 0 0">${esc(item.note)}</p>` : ""}

      <div class="section-block">
        <h3>${esc(t("parametric"))}</h3>
        <table class="kv-table">
          <tbody>
            <tr><th>catalog</th><td class="mono">${esc(doc.id)} (${esc(doc.scale)}, ${esc(doc.gaugeMm)} mm)</td></tr>
            ${item.mirrorArticle ? `<tr><th>mirrorArticle</th><td class="mono">${esc(item.mirrorArticle)}</td></tr>` : ""}
            ${paramRows}
            ${srcInfo ? `<tr><th>${esc(t("source"))}</th><td>${esc(srcInfo.type)} — ${esc(srcInfo.title)}</td></tr>` : ""}
          </tbody>
        </table>
      </div>

      ${
        electricRows
          ? `<div class="section-block"><h3>${esc(t("electric"))}</h3><table class="kv-table"><tbody>${electricRows}</tbody></table></div>`
          : ""
      }
      ${
        extRows
          ? `<div class="section-block"><h3>${esc(t("externalRefs"))}</h3><table class="kv-table"><tbody>${extRows}</tbody></table></div>`
          : ""
      }
      ${
        compatPairs.length > 0
          ? `<div class="section-block"><h3>${esc(t("compatibility"))}</h3><table class="data-table"><thead><tr><th>System</th><th>Status</th><th>Adapter / Note</th></tr></thead><tbody>` +
            compatPairs
              .map((p) => {
                const other = p.systemA === catalogId ? p.systemB : p.systemA;
                const cls = p.compatibility === "DIRECT" ? "pill-ok" : p.compatibility === "ADAPTER" ? "pill-warn" : "pill-err";
                return `<tr><td class="mono">${esc(other)}</td><td><span class="pill ${cls}">${esc(p.compatibility)}</span></td><td>${esc(p.adapterNote ?? p.note ?? "")}</td></tr>`;
              })
              .join("") +
            `</tbody></table></div>`
          : ""
      }
    `;

    pane.querySelectorAll<HTMLButtonElement>(".btn-state").forEach((b) => {
      b.addEventListener("click", () => {
        selectedTrackStateIdx = Number(b.dataset.stateIdx);
        pane.querySelectorAll(".btn-state").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        document.getElementById("track-svg-wrap")!.innerHTML = renderTrackSvg(item, selectedTrackStateIdx);
      });
    });

    document.getElementById("btn-copy-track-json")?.addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(JSON.stringify(item, null, 2));
      (e.currentTarget as HTMLButtonElement).textContent = t("copied");
    });

    document.getElementById("btn-report-track")?.addEventListener("click", () => {
      const fields = [
        { path: "name", current: item.name },
        { path: "geometry", current: `${item.geometry.ports.length} ports / ${item.geometry.paths.length} paths` },
        ...Object.entries(item.parametric ?? {}).map(([k, v]) => ({ path: `parametric.${k}`, current: String(v) })),
      ];
      openReportModal({ mode: "correction", domain: "track", catalog: doc.id, article: item.article, fields });
    });
  } catch (e) {
    setStatus((e as Error).message);
  }
}

function renderVehicleList(): void {
  const q = (document.getElementById("vehicle-search") as HTMLInputElement).value.trim().toLowerCase();
  const cat = (document.getElementById("vehicle-catalog-filter") as HTMLSelectElement).value;
  const kind = (document.getElementById("vehicle-kind-filter") as HTMLSelectElement).value;
  const category = (document.getElementById("vehicle-category-filter") as HTMLSelectElement).value;
  const era = (document.getElementById("vehicle-era-filter") as HTMLSelectElement).value;
  const digital = (document.getElementById("vehicle-digital-filter") as HTMLSelectElement).value;

  const matches = searchIndex.vehicles.filter((v) => {
    if (cat && v.catalogId !== cat) return false;
    if (kind && v.kind !== kind) return false;
    if (category && v.category !== category) return false;
    if (era && v.era !== era) return false;
    if (digital && v.digitalVariant !== digital) return false;
    if (!q) return true;
    return (
      v.article.toLowerCase().includes(q) ||
      v.name.toLowerCase().includes(q) ||
      (v.ean?.includes(q) ?? false) ||
      (v.railway?.toLowerCase().includes(q) ?? false)
    );
  });

  document.getElementById("vehicle-count")!.textContent = String(matches.length);
  const pane = document.getElementById("vehicle-list")!;
  if (matches.length === 0) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return;
  }

  const slice = matches.slice(0, MAX_LIST);
  pane.innerHTML =
    slice
      .map(
        (v) => `<button type="button" class="list-item ${v.id === selectedVehicleId ? "selected" : ""}" data-id="${esc(v.id)}" data-cat="${esc(v.catalogId)}">
          <div class="list-item-top">
            <span class="list-article">${esc(v.article)}</span>
            <span class="pill">${esc(v.era ?? v.kind)}</span>
          </div>
          <div class="list-name">${esc(v.name)}</div>
          <div class="list-meta">
            <span>${esc(v.catalogId)}</span>
            <span>${esc(v.lengthMm)} mm</span>
            ${v.railway ? `<span>${esc(v.railway)}</span>` : ""}
            ${v.digitalVariant ? `<span>${esc(v.digitalVariant)}</span>` : ""}
          </div>
        </button>`
      )
      .join("") +
    (matches.length > MAX_LIST
      ? `<div class="list-truncated">${esc(t("truncatedHint", { n: MAX_LIST, total: matches.length }))}</div>`
      : "");

  pane.querySelectorAll<HTMLButtonElement>(".list-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedVehicleId = btn.dataset.id!;
      pane.querySelectorAll(".list-item").forEach((el) => el.classList.remove("selected"));
      btn.classList.add("selected");
      void showVehicleDetail(btn.dataset.cat!, btn.dataset.id!);
    });
  });
}

function formatSource(src?: SourceEntry): string {
  if (!src) return "—";
  const label = `${src.type}${src.kind ? ` / ${src.kind}` : ""}: ${src.title}${src.date ? ` (${src.date})` : ""}`;
  if (src.url && /^https?:\/\//.test(src.url)) {
    return `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  }
  return esc(label);
}

async function showVehicleDetail(catalogId: string, vehicleId: string): Promise<void> {
  const pane = document.getElementById("vehicle-detail")!;
  const entry = apiIndex.vehicles.find((c) => c.id === catalogId);
  if (!entry) return;
  try {
    const doc = await fetchJson<VehicleCatalogDoc>(entry.url);
    const v = doc.articles.find((a) => a.id === vehicleId);
    if (!v) return;
    const u0 = v.units[0] ?? {};

    const unitRows = v.units
      .map(
        (u) => `<tr>
          <td>${esc(u.name ?? v.name)}</td>
          <td class="mono">${esc(u.kind ?? "")} / ${esc(u.category ?? "")}</td>
          <td class="mono">${esc(u.count ?? 1)}×</td>
          <td class="mono">${esc(u.lengthMm ?? "")} mm</td>
          <td>${esc(u.railway ?? "")} ${u.era ? `(${esc(u.era)})` : ""}</td>
        </tr>`
      )
      .join("");

    const fns = u0.digital?.functions ?? [];
    const fnTable =
      fns.length > 0
        ? `<div class="section-block">
            <h3>${esc(t("digitalFunctions"))}</h3>
            <table class="data-table">
              <thead><tr><th>${esc(t("key"))}</th><th>${esc(t("role"))}</th><th>${esc(t("label"))}</th></tr></thead>
              <tbody>${fns
                .map(
                  (f) =>
                    `<tr><td class="mono"><strong>F${f.key}</strong></td><td><span class="pill pill-mono">${esc(f.role ?? "OTHER")}</span></td><td>${esc(f.label)}</td></tr>`
                )
                .join("")}</tbody>
            </table>
          </div>`
        : "";

    const provEntries = Object.entries(v.prov ?? {});
    const provRows = [
      `<tr><th class="mono">* (default)</th><td>${formatSource(doc.sources[v.src])}</td></tr>`,
      ...provEntries.map(
        ([field, srcKey]) => `<tr><th class="mono">${esc(field)}</th><td>${formatSource(doc.sources[srcKey])}</td></tr>`
      ),
    ].join("");

    pane.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(v.id)}</span>
          <h2>${esc(v.name)}</h2>
          <div class="pill-row">
            ${v.ean ? `<span class="pill pill-mono">EAN ${esc(v.ean)}</span>` : ""}
            ${v.status ? `<span class="pill">${esc(v.status)}</span>` : ""}
            ${v.fixedConsist ? `<span class="pill">FIXED CONSIST</span>` : ""}
            ${certaintyBadge(v.certainty)}
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-vehicle-json">${esc(t("copyJson"))}</button>
          <button type="button" class="btn btn-sm btn-primary" id="btn-report-vehicle">${esc(t("reportError"))}</button>
        </div>
      </div>

      <table class="kv-table">
        <tbody>
          ${v.setLengthMm ? `<tr><th>setLengthMm</th><td class="mono">${esc(v.setLengthMm)} mm</td></tr>` : ""}
          ${u0.vmaxKmh ? `<tr><th>vmaxKmh</th><td class="mono">${esc(u0.vmaxKmh)} km/h</td></tr>` : ""}
          ${u0.minRadiusMm ? `<tr><th>minRadiusMm</th><td class="mono">${esc(u0.minRadiusMm)} mm</td></tr>` : ""}
          ${u0.coupler ? `<tr><th>coupler</th><td class="mono">${esc(u0.coupler)}</td></tr>` : ""}
          ${u0.lights ? `<tr><th>lights</th><td>${esc(u0.lights)}</td></tr>` : ""}
          ${u0.digital?.variant ? `<tr><th>digital.variant</th><td class="mono">${esc(u0.digital.variant)}</td></tr>` : ""}
          ${u0.digital?.interface ? `<tr><th>digital.interface</th><td class="mono">${esc(u0.digital.interface)}</td></tr>` : ""}
          ${u0.digital?.protocols?.length ? `<tr><th>digital.protocols</th><td class="mono">${esc(u0.digital.protocols.join(", "))}</td></tr>` : ""}
          ${u0.digital?.sound !== undefined ? `<tr><th>digital.sound</th><td class="mono">${esc(u0.digital.sound)}</td></tr>` : ""}
        </tbody>
      </table>

      <div class="section-block">
        <h3>${esc(t("units"))}</h3>
        <table class="data-table">
          <thead><tr><th>Name</th><th>Kind / Category</th><th>Count</th><th>Length</th><th>Railway / Era</th></tr></thead>
          <tbody>${unitRows}</tbody>
        </table>
      </div>

      ${fnTable}

      <div class="section-block">
        <h3>${esc(t("provenance"))}</h3>
        <table class="kv-table">
          <thead><tr><th>${esc(t("field"))}</th><th>${esc(t("source"))}</th></tr></thead>
          <tbody>${provRows}</tbody>
        </table>
      </div>
    `;

    document.getElementById("btn-copy-vehicle-json")?.addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(JSON.stringify(v, null, 2));
      (e.currentTarget as HTMLButtonElement).textContent = t("copied");
    });

    document.getElementById("btn-report-vehicle")?.addEventListener("click", () => {
      const fields = [
        { path: "units[0].lengthMm", current: String(u0.lengthMm ?? "") },
        { path: "units[0].vmaxKmh", current: String(u0.vmaxKmh ?? "") },
        { path: "units[0].minRadiusMm", current: String(u0.minRadiusMm ?? "") },
        { path: "units[0].era", current: u0.era ?? "" },
        { path: "units[0].digital.variant", current: u0.digital?.variant ?? "" },
        { path: "units[0].digital.interface", current: u0.digital?.interface ?? "" },
        { path: "units[0].digital.protocols", current: (u0.digital?.protocols ?? []).join(", ") },
        { path: "ean", current: v.ean ?? "" },
        { path: "name", current: v.name },
      ];
      openReportModal({ mode: "correction", domain: "vehicle", catalog: doc.id, article: v.article, fields });
    });
  } catch (e) {
    setStatus((e as Error).message);
  }
}

function renderLampDots(lights?: string): string {
  if (!lights) return "";
  const colorMap: Record<string, string> = {
    red: "#ef4444",
    green: "#22c55e",
    yellow: "#facc15",
    white: "#f8fafc",
  };
  const dots = lights
    .split("+")
    .map((c) => `<span class="lamp-dot" style="background:${colorMap[c.trim()] ?? "#94a3b8"}"></span>`)
    .join("");
  return `<span class="lamp-dots" aria-hidden="true">${dots}</span>`;
}

async function loadDigitalTab(): Promise<void> {
  if (digitalLoaded) return;
  digitalLoaded = true;
  const host = document.getElementById("digital-content")!;
  const cards: string[] = [];

  for (const entry of apiIndex.digital) {
    const doc = await fetchJson<{
      id: string;
      name: string;
      domain: string;
      items: Array<Record<string, unknown>>;
    }>(entry.url);

    if (doc.domain === "SIGNAL_SYSTEM") {
      const sys = doc.items[0];
      const types = (sys.signalTypes as Array<{ code: string; name: string; aspects: Array<{ code: string; name: string; meaning: string; speedLimitKmh?: number; lights?: string }> }>) ?? [];
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
            <button type="button" class="btn btn-sm" data-report-digital="${esc(doc.id)}">${esc(t("reportError"))}</button>
          </div>
          <div class="signal-grid">
            ${types
              .map(
                (st) => `<div class="signal-card">
                  <strong>${esc(st.name)}</strong> <span class="pill pill-mono">${esc(st.code)}</span>
                  <div style="margin-top:8px">
                    ${st.aspects
                      .map(
                        (a) => `<div class="aspect-row">
                          ${renderLampDots(a.lights)}
                          <span class="mono"><strong>${esc(a.code)}</strong></span>
                          <span>${esc(a.name)}</span>
                          ${a.speedLimitKmh !== undefined ? `<span class="pill">${a.speedLimitKmh} km/h</span>` : ""}
                        </div>`
                      )
                      .join("")}
                  </div>
                </div>`
              )
              .join("")}
          </div>
        </div>
      `);
    } else if (doc.domain === "DECODER") {
      const dec = doc.items[0];
      const cvs = (dec.cvs as Array<{ cv: number; name: string; description?: string; defaultValue?: number; min?: number; max?: number; readOnly?: boolean; bitmask?: Array<{ bit: number; name: string; description?: string }> }>) ?? [];
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(dec.id)}</span><h2>${esc(doc.name)}</h2></div>
            <button type="button" class="btn btn-sm" data-report-digital="${esc(doc.id)}">${esc(t("reportError"))}</button>
          </div>
          <table class="data-table">
            <thead><tr><th>CV</th><th>Name</th><th>Default</th><th>Range</th><th>Description / Bits</th></tr></thead>
            <tbody>
              ${cvs
                .map(
                  (cv) => `<tr>
                    <td class="mono"><strong>CV${cv.cv}</strong></td>
                    <td>${esc(cv.name)}</td>
                    <td class="mono">${cv.defaultValue ?? (cv.readOnly ? "RO" : "—")}</td>
                    <td class="mono">${cv.min ?? 0}..${cv.max ?? 255}</td>
                    <td>
                      ${esc(cv.description ?? "")}
                      ${
                        cv.bitmask
                          ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:12px">${cv.bitmask
                              .map((b) => `<li><span class="mono"><strong>Bit ${b.bit}</strong></span> ${esc(b.name)}: ${esc(b.description ?? "")}</li>`)
                              .join("")}</ul>`
                          : ""
                      }
                    </td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `);
    } else {
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
            <button type="button" class="btn btn-sm" data-report-digital="${esc(doc.id)}">${esc(t("reportError"))}</button>
          </div>
          <table class="data-table">
            <thead><tr><th>ID</th><th>Name</th><th>Bus</th><th>Detection</th><th>Channels</th><th>Certainty</th></tr></thead>
            <tbody>
              ${doc.items
                .map(
                  (it) => `<tr>
                    <td class="mono">${esc(it.id)}</td>
                    <td>${esc(it.name)}</td>
                    <td class="mono">${esc(it.bus ?? "")}</td>
                    <td class="mono">${esc(it.detectionMethod ?? "")}</td>
                    <td class="mono">${esc(it.channels ?? "")}</td>
                    <td>${certaintyBadge(it.certainty as string | undefined)}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `);
    }
  }

  host.innerHTML = cards.join("");
  host.querySelectorAll<HTMLButtonElement>("[data-report-digital]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openReportModal({ mode: "correction", domain: "digital", catalog: btn.dataset.reportDigital, article: "" });
    });
  });
}

async function loadLayoutsTab(): Promise<void> {
  if (layoutsLoaded) return;
  layoutsLoaded = true;
  const sel = document.getElementById("layout-select") as HTMLSelectElement;
  sel.innerHTML = apiIndex.layouts
    .map((l) => `<option value="${esc(l.url)}">${esc(l.name)} (${l.trackCount} tracks)</option>`)
    .join("");
  sel.addEventListener("change", () => void showLayout(sel.value));
  if (apiIndex.layouts[0]) {
    await showLayout(apiIndex.layouts[0].url);
  }
}

async function showLayout(url: string): Promise<void> {
  const host = document.getElementById("layout-content")!;
  const layout = await fetchJson<
    LayoutDoc & {
      description?: string;
      scale: string;
      gaugeMm: number;
      profiles: string[];
      catalogRefs?: string[];
      digital?: {
        isolations?: Array<unknown>;
        feeders?: string[];
        blocks?: Array<{ anchorTrackId: string; name?: string; feedbackAddress?: number }>;
        turnouts?: Array<{ trackId: string; address?: number }>;
        signals?: Array<{ id: string; at: { trackId: string; port: string }; signalType: string; name?: string; address?: number }>;
      };
      trains?: Array<{ id: string; name: string; dccAddress?: number; vehicles: string[] }>;
    }
  >(url);

  const lookup = new Map<string, TrackItem>();
  for (const ct of layout.customTracks ?? []) lookup.set(ct.id, ct);
  for (const ref of layout.catalogRefs ?? []) {
    const entry = apiIndex.tracks.find((c) => c.id === ref);
    if (!entry) continue;
    const catDoc = await fetchJson<TrackCatalogDoc>(entry.url);
    for (const it of catDoc.items) lookup.set(it.id, it);
  }

  document.getElementById("layout-meta")!.textContent = `${layout.scale} · ${layout.gaugeMm} mm · ${layout.tracks.length} tracks`;

  host.innerHTML = `
    <div class="card">
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(layout.id)}</span>
          <h2>${esc(layout.name)}</h2>
          <div class="pill-row">
            ${layout.profiles.map((p) => `<span class="pill">${esc(p)}</span>`).join("")}
            ${(layout.catalogRefs ?? []).map((c) => `<span class="pill pill-mono">${esc(c)}</span>`).join("")}
          </div>
          ${layout.description ? `<p style="font-size:13px;color:var(--muted);margin:8px 0 0">${esc(layout.description)}</p>` : ""}
        </div>
        <div class="detail-actions">
          <a class="btn btn-sm" href="${esc(url)}" target="_blank" rel="noopener">${esc(t("downloadJson"))}</a>
        </div>
      </div>

      <div class="svg-box svg-layout">${renderLayoutSvg(layout, lookup)}</div>

      <div class="api-grid">
        ${
          layout.digital
            ? `<div>
                <h3>${esc(t("digitalLayer"))}</h3>
                <table class="kv-table">
                  <tbody>
                    <tr><th>${esc(t("isolations"))}</th><td class="mono">${layout.digital.isolations?.length ?? 0}</td></tr>
                    <tr><th>${esc(t("feeders"))}</th><td class="mono">${layout.digital.feeders?.length ?? 0}</td></tr>
                    <tr><th>${esc(t("blocks"))}</th><td class="mono">${layout.digital.blocks?.length ?? 0}</td></tr>
                    <tr><th>${esc(t("turnouts"))}</th><td class="mono">${layout.digital.turnouts?.length ?? 0}</td></tr>
                    <tr><th>${esc(t("signals"))}</th><td class="mono">${layout.digital.signals?.length ?? 0}</td></tr>
                  </tbody>
                </table>
              </div>`
            : ""
        }
        ${
          layout.trains && layout.trains.length > 0
            ? `<div>
                <h3>${esc(t("trains"))}</h3>
                <table class="data-table">
                  <thead><tr><th>Name</th><th>DCC</th><th>Vehicles</th></tr></thead>
                  <tbody>${layout.trains
                    .map(
                      (tr) =>
                        `<tr><td>${esc(tr.name)}</td><td class="mono">${tr.dccAddress ?? "—"}</td><td class="mono">${esc(tr.vehicles.join(", "))}</td></tr>`
                    )
                    .join("")}</tbody>
                </table>
              </div>`
            : ""
        }
      </div>
    </div>
  `;
}

function renderApiTab(): void {
  const base = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, "");
  const indexUrl = `${base}/api/v0.1/index.json`;
  const host = document.getElementById("api-content")!;
  host.innerHTML = `
    <div class="card">
      <h3>Endpoints &amp; AI Discovery</h3>
      <table class="kv-table">
        <tbody>
          <tr><th>API Manifest</th><td><a class="mono" href="./api/v0.1/index.json" target="_blank" rel="noopener">./api/v0.1/index.json</a></td></tr>
          <tr><th>Search Index</th><td><a class="mono" href="./data/search-index.json" target="_blank" rel="noopener">./data/search-index.json</a></td></tr>
          <tr><th>AI Discovery</th><td><a class="mono" href="./llms.txt" target="_blank" rel="noopener">./llms.txt</a></td></tr>
          ${Object.entries(apiIndex.schemas)
            .map(([k, u]) => `<tr><th>Schema: ${esc(k)}</th><td><a class="mono" href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a></td></tr>`)
            .join("")}
        </tbody>
      </table>
    </div>
    <div class="card">
      <h3>TypeScript / JavaScript</h3>
      <pre class="code-block">const index = await fetch("${esc(indexUrl)}").then(r => r.json());
const trackCat = await fetch(index.tracks[0].url).then(r => r.json());
console.log(trackCat.id, trackCat.items.length, trackCat.items[0].geometry);</pre>
      <h3 style="margin-top:14px">Python</h3>
      <pre class="code-block">import urllib.request, json
base = "${esc(base)}/"
index = json.load(urllib.request.urlopen(base + "api/v0.1/index.json"))
print(len(index["tracks"]), "track catalogs,", len(index["vehicles"]), "vehicle catalogs")</pre>
    </div>
    <div class="card">
      <h3>Dataset Summary (CC0 1.0)</h3>
      <table class="kv-table">
        <tbody>
          <tr><th>OpenModelRail</th><td class="mono">${esc(apiIndex.omrail)}</td></tr>
          <tr><th>Track catalogs</th><td class="mono">${apiIndex.tracks.length} (${apiIndex.tracks.reduce((a, b) => a + (b.itemCount ?? 0), 0)} items)</td></tr>
          <tr><th>Vehicle catalogs</th><td class="mono">${apiIndex.vehicles.length} (${apiIndex.vehicles.reduce((a, b) => a + (b.articleCount ?? 0), 0)} articles)</td></tr>
          <tr><th>Digital catalogs</th><td class="mono">${apiIndex.digital.length} (${apiIndex.digital.reduce((a, b) => a + (b.itemCount ?? 0), 0)} items)</td></tr>
          <tr><th>Layouts</th><td class="mono">${apiIndex.layouts.length}</td></tr>
        </tbody>
      </table>
    </div>
  `;
}

function wireTabs(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>(".tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab!;
      tabs.forEach((x) => {
        const active = x === tab;
        x.classList.toggle("active", active);
        x.setAttribute("aria-selected", String(active));
      });
      document.querySelectorAll<HTMLElement>(".view").forEach((v) => {
        const match = v.id === `view-${target}`;
        v.hidden = !match;
        v.classList.toggle("active", match);
      });
      if (target === "digital") void loadDigitalTab();
      if (target === "layouts") void loadLayoutsTab();
      if (target === "api") renderApiTab();
    });
  });
}

function populateFilters(): void {
  fillSelect(
    "track-catalog-filter",
    t("allCatalogs"),
    apiIndex.tracks.map((c) => ({ value: c.id, label: `${c.name} (${c.itemCount ?? 0})` }))
  );
  fillSelect(
    "track-kind-filter",
    t("allKinds"),
    uniqueSorted(searchIndex.tracks.map((i) => i.kind)).map((v) => ({ value: v, label: v }))
  );

  fillSelect(
    "vehicle-catalog-filter",
    t("allCatalogs"),
    apiIndex.vehicles.map((c) => ({ value: c.id, label: `${c.name} (${c.articleCount ?? 0})` }))
  );
  fillSelect(
    "vehicle-kind-filter",
    t("allKinds"),
    uniqueSorted(searchIndex.vehicles.map((v) => v.kind)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "vehicle-category-filter",
    t("allCategories"),
    uniqueSorted(searchIndex.vehicles.map((v) => v.category)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "vehicle-era-filter",
    t("allEras"),
    uniqueSorted(searchIndex.vehicles.map((v) => v.era)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "vehicle-digital-filter",
    t("allDigital"),
    uniqueSorted(searchIndex.vehicles.map((v) => v.digitalVariant)).map((v) => ({ value: v, label: v }))
  );
}

async function init(): Promise<void> {
  document.querySelectorAll<HTMLButtonElement>(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === getLang());
    btn.addEventListener("click", () => {
      const lang = btn.dataset.lang as "de" | "en";
      setLang(lang);
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.toggle("active", (b as HTMLButtonElement).dataset.lang === lang));
      applyStaticTranslations();
      if (apiIndex && searchIndex) {
        populateFilters();
        renderTrackList();
        renderVehicleList();
        if (selectedTrackId) {
          const tItem = searchIndex.tracks.find((x) => x.id === selectedTrackId);
          if (tItem) void showTrackDetail(tItem.catalogId, tItem.id);
        }
        if (selectedVehicleId) {
          const vItem = searchIndex.vehicles.find((x) => x.id === selectedVehicleId);
          if (vItem) void showVehicleDetail(vItem.catalogId, vItem.id);
        }
      }
    });
  });

  applyStaticTranslations();
  initReportModal();
  wireTabs();

  document.getElementById("btn-report-missing")?.addEventListener("click", () => {
    openReportModal({ mode: "missing", domain: "track" });
  });

  try {
    [apiIndex, searchIndex] = await Promise.all([
      fetchJson<ApiIndex>("./api/v0.1/index.json"),
      fetchJson<SearchIndex>("./data/search-index.json"),
    ]);
    populateFilters();
    ["track-search", "track-catalog-filter", "track-kind-filter"].forEach((id) =>
      document.getElementById(id)?.addEventListener("input", renderTrackList)
    );
    ["vehicle-search", "vehicle-catalog-filter", "vehicle-kind-filter", "vehicle-category-filter", "vehicle-era-filter", "vehicle-digital-filter"].forEach(
      (id) => document.getElementById(id)?.addEventListener("input", renderVehicleList)
    );
    renderTrackList();
    renderVehicleList();
    // Auto-select a turnout to immediately showcase interactive SVG state switching
    const firstTurnout = searchIndex.tracks.find((x) => x.kind === "TURNOUT") ?? searchIndex.tracks[0];
    if (firstTurnout) {
      selectedTrackId = firstTurnout.id;
      renderTrackList();
      void showTrackDetail(firstTurnout.catalogId, firstTurnout.id);
    }
    const firstVehicle = searchIndex.vehicles[0];
    if (firstVehicle) {
      selectedVehicleId = firstVehicle.id;
      renderVehicleList();
      void showVehicleDetail(firstVehicle.catalogId, firstVehicle.id);
    }
  } catch (e) {
    setStatus(`Error loading OpenModelRail data: ${(e as Error).message}`);
  }
}

void init();
