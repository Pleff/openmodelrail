import { renderDocsTab } from "./docs.js";
import {
  collectGaugeOptions,
  formatGaugeLabel,
  matchesGaugeFilter,
  resolveGaugeKeys,
} from "./gauge-filter.js";
import { applyStaticTranslations, getLang, setLang, t } from "./i18n.js";
import {
  buildAbsolutePermalink,
  buildPermalinkHash,
  parsePermalinkHash,
  type PermalinkTab,
} from "./permalink.js";
import { initReportModal, openReportModal, type DigitalSubtype } from "./report.js";
import { renderSignalSvg, type SignalAspectInput } from "./signal-svg.js";
import {
  renderLayoutSvg,
  renderTrackSvg,
  renderTrainElevationSvg,
  renderVehicleElevationSvg,
  type LayoutDoc,
  type PrototypeSilhouette,
  type TrackItem,
} from "./svg.js";
import { renderToolsTab } from "./tools.js";
import {
  buildCompatibilityOverrideMap,
  listCompatibleSystemsForCatalog,
  type CompatibilityOverride,
  type TrackSystemCompatMeta,
} from "./track-compatibility.js";
import {
  renderTrackCrossSectionSvg,
  resolveTrackProfile,
  type ClearanceMode,
  type RailMaterial,
  type RailShape,
  type SleeperMaterial,
  type TrackStandard,
} from "./track-profile.js";
import { mountTrack3D } from "./track3d.js";
import {
  resolveVehicleVisual,
  type VehicleAppearance,
  type VehicleLivery,
} from "./vehicle-appearance.js";
import { findSingleArticles, resolveVehicleSet } from "./vehicle-set.js";
import { mountVehicle3D } from "./vehicle3d.js";

interface ApiIndexEntry {
  id: string;
  name: string;
  maker?: string;
  makerRef?: string;
  scale?: string;
  gaugeMm?: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  powerSystem?: string;
  railShape?: string;
  railHeightMm?: number;
  ballastIntegrated?: boolean;
  domain?: string;
  itemCount?: number;
  articleCount?: number;
  trackCount?: number;
  profiles?: { required: string[]; optional?: string[] } | string[];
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
  trackBacklog?: ApiIndexEntry[];
  manufacturers?: ApiIndexEntry[];
  railways?: ApiIndexEntry[];
  prototypes?: ApiIndexEntry[];
  vehicles: ApiIndexEntry[];
  digital: ApiIndexEntry[];
  layouts: ApiIndexEntry[];
}

interface SearchTrack {
  catalogId: string;
  scale?: string;
  gaugeMm?: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  railCode?: number;
  powerSystem?: string;
  id: string;
  article: string;
  name: string;
  kind: string;
  hand?: string;
  code?: string;
  aliases?: string[];
  certainty?: string;
}

interface SearchVehicle {
  catalogId: string;
  scale?: string;
  gaugeMm?: number;
  powerSystem?: string;
  id: string;
  article: string;
  name: string;
  ean?: string;
  kind: string;
  category?: string;
  eras?: string[];
  railwayRefs?: string[];
  lengthMm: number;
  prototypeRef?: string;
  digitalDecoder?: EquipmentState;
  sound?: EquipmentState;
  certainty?: string;
}

interface SearchPrototype {
  catalogId: string;
  id: string;
  code: string;
  class: string;
  aliases?: string[];
  name: string;
  kind: string;
  category?: string;
  traction: string;
  axleFormula: string;
  lengthMm?: number;
  vmaxKmh?: number;
  builtFrom?: number;
  builtTo?: number;
  eras?: string[];
  railwayRefs?: string[];
  certainty?: string;
}

interface SearchManufacturer {
  catalogId: string;
  id: string;
  code: string;
  shortName: string;
  name: string;
  aliases?: string[];
  i18n?: Record<string, { shortName?: string; name?: string; note?: string }>;
  domains?: string[];
  country?: string;
  founded?: number;
  dissolved?: number;
  nmraManufacturerId?: number;
  parentRef?: string;
  predecessorRefs?: string[];
  successorRefs?: string[];
  wikidataId?: string;
  website?: string;
  certainty?: string;
  note?: string;
  trackCatalogCount?: number;
  vehicleCatalogCount?: number;
  vehicleArticleCount?: number;
  digitalItemCount?: number;
}

interface SearchRailway {
  catalogId: string;
  id: string;
  code: string;
  shortName: string;
  name: string;
  aliases?: string[];
  i18n?: Record<string, { shortName?: string; name?: string; note?: string }>;
  kind?: string;
  countries?: string[];
  uicCode?: string;
  vkm?: string;
  founded?: number;
  dissolved?: number;
  eras?: string[];
  parentRef?: string;
  predecessorRefs?: string[];
  successorRefs?: string[];
  wikidataId?: string;
  website?: string;
  certainty?: string;
  note?: string;
  prototypeCount?: number;
  vehicleCount?: number;
}

interface SearchBacklogItem {
  backlogId: string;
  id: string;
  catalogId: string;
  maker?: string;
  makerRef?: string;
  article: string;
  name: string;
  scale: string;
  gaugeMm: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  expectedKind?: string;
  status: "OPEN" | "BLOCKED" | "OUT_OF_SCOPE";
  reason: "MISSING_SOURCE" | "MISSING_GEOMETRY" | "MISSING_SYSTEM" | "SET_OR_PART" | "NEEDS_MEASUREMENT";
  priority: "HIGH" | "MEDIUM" | "LOW";
  neededInfo: string;
  knownSpecs?: Record<string, string | number | boolean>;
  relatedRefs?: string[];
  origin?: string;
  note?: string;
}

interface SearchIndex {
  tracks: SearchTrack[];
  trackBacklog?: SearchBacklogItem[];
  manufacturers?: SearchManufacturer[];
  railways?: SearchRailway[];
  prototypes: SearchPrototype[];
  vehicles: SearchVehicle[];
}

type EquipmentState = "NONE" | "PREPARED" | "INSTALLED";

interface LightingSpec {
  technology?: "LED" | "BULB";
  headlights?: string;
  rearLights?: string;
  directional?: boolean;
  cab?: EquipmentState;
  interior?: EquipmentState;
  features?: string[];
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
  makerRef?: string;
  scale: string;
  scaleRatio?: number;
  gaugeMm: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  powerSystem?: string;
  standard?: TrackStandard;
  maxFlangeHeightMm?: number;
  flangewayWidthMm?: number;
  buildHeightMm?: number;
  trackSpacingMm?: number;
  railCode?: number;
  railMaterial?: RailMaterial;
  railShape?: RailShape;
  railHeightMm?: number;
  railHeadWidthMm?: number;
  railFootWidthMm?: number;
  ballast?: {
    integrated: boolean;
    heightMm?: number;
    widthMm?: number;
    topWidthMm?: number;
    note?: string;
  };
  sleeper?: {
    widthMm?: number;
    heightMm?: number;
    lengthMm?: number;
    pitchMm?: number;
    material?: SleeperMaterial;
  };
  sources?: Record<string, SourceEntry>;
  items: Array<
    TrackItem & {
      hand?: string;
      frogNumber?: number;
      mirrorRef?: string;
      parametric?: Record<string, number>;
      flex?: Record<string, number>;
      adjustable?: Record<string, number>;
      turntable?: Record<string, unknown>;
      transferTable?: Record<string, unknown>;
      bedCut?: Record<string, unknown>;
      electric?: Record<string, unknown>;
      structure?: Record<string, unknown>;
      externalRefs?: Record<string, string | string[]>;
      src?: string;
      certainty?: string;
      productUrl?: string;
      manualUrl?: string;
      note?: string;
    }
  >;
}

interface CompatDoc {
  pairs: Array<{
    systemA: string;
    systemB: string;
    gaugeMm?: number;
    compatibility: string;
    reasons?: string[];
    adapterRefs?: string[];
    adapterNote?: string;
    note?: string;
  }>;
}

interface PrototypeItem {
  id: string;
  code: string;
  class: string;
  aliases?: string[];
  name: string;
  kind: string;
  category?: string;
  traction: string;
  axleFormula: string;
  lengthMm?: number;
  vmaxKmh?: number;
  powerKw?: number;
  weightTonnes?: number;
  builtFrom?: number;
  builtTo?: number;
  eras?: string[];
  railwayRefs?: string[];
  wikidataId?: string;
  appearance?: VehicleAppearance;
  livery?: VehicleLivery;
  silhouette?: PrototypeSilhouette;
  src?: string;
  certainty?: string;
  note?: string;
}

interface PrototypeCatalogDoc {
  id: string;
  name: string;
  sources?: Record<string, SourceEntry>;
  prototypes: PrototypeItem[];
}

interface VehicleCatalogDoc {
  id: string;
  name: string;
  makerRef?: string;
  scale?: string;
  scaleRatio?: number;
  gaugeMm?: number;
  powerSystem?: string;
  sources: Record<string, SourceEntry>;
  articles: Array<{
    id: string;
    article: string;
    name: string;
    ean?: string;
    family?: string;
    prototypeRef?: string;
    unitCount?: number;
    category?: string;
    railwayRefs?: string[];
    eras?: string[];
    coupler?: string;
    lighting?: LightingSpec;
    appearance?: VehicleAppearance;
    livery?: VehicleLivery;
    setLengthMm?: number;
    fixedConsist?: boolean;
    complements?: string[];
    src: string;
    certainty?: string;
    productUrl?: string;
    manualUrl?: string;
    units?: Array<{
      id?: string;
      name?: string;
      runningNumber?: string;
      prototypeRef?: string;
      kind?: string;
      category?: string;
      traction?: string;
      powered?: boolean;
      axleFormula?: string;
      railwayRefs?: string[];
      eras?: string[];
      lengthMm?: number;
      vmaxKmh?: number;
      minRadiusMm?: number;
      coupler?: string;
      lighting?: LightingSpec;
      appearance?: VehicleAppearance;
      livery?: VehicleLivery;
      contents?: string[];
      physics?: Record<string, unknown>;
      digital?: {
        decoder?: EquipmentState;
        interface?: string;
        protocols?: string[];
        sound?: EquipmentState;
        decoderRef?: string;
        functions?: Array<{ key: number; label: string; role?: string }>;
      };
    }>;
  }>;
}

const MAX_LIST = 250;
let apiIndex: ApiIndex;
let searchIndex: SearchIndex;
type FieldDomain = "track" | "vehicle" | "prototype" | "railway" | "manufacturer" | "backlog";

const PARAMETRIC_FALLBACK_DESCS: Record<string, string> = {
  lengthMm: "Nominal track length along the centerline in millimeters.",
  radiusMm: "Nominal centerline curve radius in millimeters.",
  angleDeg: "Nominal curve or branch angle in degrees.",
  crossingAngleDeg: "Angle between the two intersecting tracks in degrees.",
  branchRadiusMm: "Diverging branch centerline radius in millimeters.",
  branchAngleDeg: "Diverging branch angle in degrees.",
  branchExtensionMm: "Straight extension at the diverging branch end in millimeters.",
  trackSpacingMm: "Center-to-center distance between parallel tracks in millimeters.",
  parallelOffsetMm: "Lateral offset between parallel tracks in millimeters.",
};

const jsonCache = new Map<string, unknown>();
let fieldDescriptions: Record<FieldDomain, Record<string, string>> = {
  track: {},
  vehicle: {},
  prototype: {},
  railway: {},
  manufacturer: {},
  backlog: {},
};

const manufacturerById = new Map<string, SearchManufacturer>();
const railwayById = new Map<string, SearchRailway>();

function getMakerShortName(ref: string | undefined): string {
  if (!ref) return "";
  const m = manufacturerById.get(ref);
  if (!m) return ref;
  const lang = getLang();
  return m.i18n?.[lang]?.shortName ?? m.shortName;
}

function getMakerFullName(ref: string | undefined): string {
  if (!ref) return "";
  const m = manufacturerById.get(ref);
  if (!m) return ref;
  const lang = getLang();
  return m.i18n?.[lang]?.name ?? m.name;
}

function renderMakerBadge(ref: string | undefined, fallback?: string): string {
  if (!ref) return fallback ? esc(fallback) : "";
  const label = getMakerShortName(ref);
  const title = getMakerFullName(ref);
  if (manufacturerById.has(ref)) {
    return `<button type="button" class="btn-link" data-jump-maker="${esc(ref)}" title="${esc(`${title} (${ref})`)}">${esc(label)}</button>`;
  }
  return `<span title="${esc(ref)}">${esc(fallback || label)}</span>`;
}

function renderMakerBadges(refs: string[] | undefined, sep = ", "): string {
  if (!refs?.length) return "";
  return refs.map((r) => renderMakerBadge(r)).join(sep);
}

function wireMakerJumpButtons(root: HTMLElement): void {
  root.querySelectorAll<HTMLButtonElement>("[data-jump-maker]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const mid = btn.dataset.jumpMaker!;
      if (!manufacturerById.has(mid)) return;
      selectedManufacturerId = mid;
      switchToTab("manufacturers");
    });
  });
}

function normSearchText(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function getRailwayShortName(ref: string): string {
  const r = railwayById.get(ref);
  if (!r) return ref;
  const lang = getLang();
  return r.i18n?.[lang]?.shortName ?? r.shortName;
}

function getRailwayFullName(ref: string): string {
  const r = railwayById.get(ref);
  if (!r) return ref;
  const lang = getLang();
  return r.i18n?.[lang]?.name ?? r.name;
}

function railwayMatchesQuery(ref: string, rawQuery: string): boolean {
  const q = normSearchText(rawQuery);
  if (!q) return true;
  if (q.startsWith("railway:")) {
    return normSearchText(ref) === q;
  }
  if (normSearchText(ref).includes(q)) return true;
  const r = railwayById.get(ref);
  if (!r) return false;
  if (
    normSearchText(r.code).includes(q) ||
    normSearchText(r.shortName).includes(q) ||
    normSearchText(r.name).includes(q) ||
    (r.vkm ? normSearchText(r.vkm).includes(q) : false) ||
    (r.aliases?.some((a) => normSearchText(a).includes(q)) ?? false) ||
    (r.countries?.some((c) => normSearchText(c).includes(q)) ?? false)
  ) {
    return true;
  }
  if (r.i18n) {
    for (const tr of Object.values(r.i18n)) {
      if (
        (tr.shortName && normSearchText(tr.shortName).includes(q)) ||
        (tr.name && normSearchText(tr.name).includes(q))
      ) {
        return true;
      }
    }
  }
  return false;
}

function renderRailwayBadges(refs: string[] | undefined, sep = " "): string {
  if (!refs?.length) return "";
  return refs
    .map((ref) => {
      const label = getRailwayShortName(ref);
      const title = getRailwayFullName(ref);
      if (railwayById.has(ref)) {
        return `<button type="button" class="btn-link" data-jump-railway="${esc(ref)}" title="${esc(`${title} (${ref})`)}">${esc(label)}</button>`;
      }
      return `<span title="${esc(ref)}">${esc(label)}</span>`;
    })
    .join(sep);
}

function formatRailwayPlain(refs: string[] | undefined, sep = " / "): string {
  if (!refs?.length) return "";
  return refs.map((ref) => getRailwayShortName(ref)).join(sep);
}

let applyingHash = false;
let portalInitialized = false;

function syncUrlHash(tab: PermalinkTab, id?: string | null, push = portalInitialized): void {
  if (applyingHash) return;
  const next = buildPermalinkHash(tab, id);
  if (window.location.hash === next) return;
  try {
    if (push) {
      window.history.pushState(null, "", next);
    } else {
      window.history.replaceState(null, "", next);
    }
  } catch {
    // ignore restricted history environments
  }
}

async function copyPermalink(btn: HTMLButtonElement, tab: PermalinkTab, id?: string | null): Promise<void> {
  const url = buildAbsolutePermalink(tab, id, window.location.href);
  await navigator.clipboard.writeText(url);
  btn.textContent = t("linkCopied");
  window.setTimeout(() => {
    btn.textContent = t("copyLink");
  }, 1800);
}

async function navigateToHash(rawHash: string): Promise<boolean> {
  const parsed = parsePermalinkHash(rawHash);
  if (!parsed || !apiIndex || !searchIndex) return false;
  applyingHash = true;
  try {
    const clearGaugeIfHidden = (item: Parameters<typeof matchesGaugeFilter>[0]) => {
      if (globalGaugeFilter && !matchesGaugeFilter(item, globalGaugeFilter)) {
        globalGaugeFilter = "";
        saveGaugeFilter("");
        syncGlobalGaugeUi();
        populateFilters();
      }
    };

    switch (parsed.tab) {
      case "tracks": {
        if (parsed.id) {
          const item = searchIndex.tracks.find((x) => x.id === parsed.id);
          if (item) {
            clearGaugeIfHidden(item);
            selectedTrackId = item.id;
            selectedTrackStateIdx = undefined;
            switchToTab("tracks");
            renderTrackList();
            await showTrackDetail(item.catalogId, item.id);
            document.querySelector(`#track-list .list-item[data-id="${CSS.escape(item.id)}"]`)?.scrollIntoView({ block: "nearest" });
            return true;
          }
        }
        switchToTab("tracks");
        return true;
      }
      case "vehicles": {
        if (parsed.id) {
          const item = searchIndex.vehicles.find((x) => x.id === parsed.id);
          if (item) {
            clearGaugeIfHidden(item);
            selectedVehicleId = item.id;
            switchToTab("vehicles");
            renderVehicleList();
            await showVehicleDetail(item.catalogId, item.id);
            document.querySelector(`#vehicle-list .list-item[data-id="${CSS.escape(item.id)}"]`)?.scrollIntoView({ block: "nearest" });
            return true;
          }
        }
        switchToTab("vehicles");
        return true;
      }
      case "prototypes": {
        if (parsed.id) {
          const item = (searchIndex.prototypes ?? []).find((x) => x.id === parsed.id);
          if (item) {
            selectedPrototypeId = item.id;
            switchToTab("prototypes");
            renderPrototypeList();
            await showPrototypeDetail(item.catalogId, item.id);
            document.querySelector(`#prototype-list .list-item[data-id="${CSS.escape(item.id)}"]`)?.scrollIntoView({ block: "nearest" });
            return true;
          }
        }
        switchToTab("prototypes");
        return true;
      }
      case "manufacturers": {
        if (parsed.id && manufacturerById.has(parsed.id)) {
          selectedManufacturerId = parsed.id;
          switchToTab("manufacturers");
          renderManufacturerList();
          showManufacturerDetail(parsed.id);
          document.querySelector(`#manufacturer-list .list-item[data-id="${CSS.escape(parsed.id)}"]`)?.scrollIntoView({ block: "nearest" });
          return true;
        }
        switchToTab("manufacturers");
        return true;
      }
      case "railways": {
        if (parsed.id && railwayById.has(parsed.id)) {
          selectedRailwayId = parsed.id;
          switchToTab("railways");
          renderRailwayList();
          showRailwayDetail(parsed.id);
          document.querySelector(`#railway-list .list-item[data-id="${CSS.escape(parsed.id)}"]`)?.scrollIntoView({ block: "nearest" });
          return true;
        }
        switchToTab("railways");
        return true;
      }
      case "signals": {
        await ensureSignalsLoaded();
        if (parsed.id) {
          const protoMatch = signalProtoRows.find((r) => r.key === parsed.id || r.systemId === parsed.id);
          if (protoMatch) {
            signalSubMode = "prototypes";
            selectedSignalProtoKey = protoMatch.key;
            selectedSignalAspectIdx = 0;
            switchToTab("signals");
            renderSignalList();
            showSignalDetail();
            return true;
          }
          const artMatch = signalArticleRows.find((a) => a.id === parsed.id);
          if (artMatch) {
            signalSubMode = "articles";
            selectedSignalArticleId = artMatch.id;
            selectedSignalAspectIdx = 0;
            switchToTab("signals");
            renderSignalList();
            showSignalDetail();
            return true;
          }
        }
        switchToTab("signals");
        return true;
      }
      case "digital": {
        if (parsed.id) {
          await jumpToDigitalItem(parsed.id);
        } else {
          switchToTab("digital");
        }
        return true;
      }
      case "layouts": {
        switchToTab("layouts");
        await loadLayoutsTab();
        if (parsed.id) {
          const lEntry = apiIndex.layouts.find((l) => l.id === parsed.id);
          if (lEntry) {
            const sel = document.getElementById("layout-select") as HTMLSelectElement | null;
            if (sel) sel.value = lEntry.url;
            await showLayout(lEntry.url);
          }
        }
        return true;
      }
      case "backlog": {
        if (parsed.id) {
          const item = (searchIndex.trackBacklog ?? []).find((x) => x.id === parsed.id);
          if (item) {
            clearGaugeIfHidden(item);
            const statusSel = document.getElementById("backlog-status-filter") as HTMLSelectElement | null;
            if (statusSel && statusSel.value && statusSel.value !== item.status) {
              statusSel.value = "";
            }
            selectedBacklogId = item.id;
            switchToTab("backlog");
            renderBacklogList();
            showBacklogDetail(item.id);
            document.querySelector(`#backlog-list .list-item[data-id="${CSS.escape(item.id)}"]`)?.scrollIntoView({ block: "nearest" });
            return true;
          }
        }
        switchToTab("backlog");
        return true;
      }
      case "tools":
      case "docs":
      case "api":
        switchToTab(parsed.tab);
        return true;
    }
  } finally {
    applyingHash = false;
  }
}

function wireRailwayJumpButtons(root: HTMLElement): void {
  root.querySelectorAll<HTMLButtonElement>("[data-jump-railway]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const rid = btn.dataset.jumpRailway!;
      if (!railwayById.has(rid)) return;
      selectedRailwayId = rid;
      switchToTab("railways");
    });
  });
}

function lookupFieldDesc(domain: FieldDomain | undefined, key: string): string | undefined {
  if (!domain) return undefined;
  const cleaned = key.replace(/^units\[\d+\]\./, "").replace(/\s*\(1:1\)$/, "").trim();
  const dict = fieldDescriptions[domain];
  if (dict[cleaned]) return dict[cleaned];
  if (cleaned.startsWith("parametric.")) {
    const paramKey = cleaned.slice("parametric.".length);
    return PARAMETRIC_FALLBACK_DESCS[paramKey] ?? dict.parametric;
  }
  return undefined;
}

function fieldInfoBadge(desc?: string): string {
  if (!desc) return "";
  return `<span class="field-info" tabindex="0" data-tip="${esc(desc)}" title="${esc(desc)}" aria-label="${esc(desc)}">i</span>`;
}
const prototypeMap = new Map<string, PrototypeItem>();
const prototypeCatalogMap = new Map<string, PrototypeCatalogDoc>();
let prototypesLoaded = false;

async function ensurePrototypesLoaded(): Promise<void> {
  if (prototypesLoaded) return;
  prototypesLoaded = true;
  for (const entry of apiIndex.prototypes ?? []) {
    try {
      const pDoc = await fetchJson<PrototypeCatalogDoc>(entry.url);
      prototypeCatalogMap.set(pDoc.id, pDoc);
      for (const p of pDoc.prototypes) prototypeMap.set(p.id, p);
    } catch {
      // ignore offline or missing prototype catalog
    }
  }
}

function formatLighting(l?: LightingSpec): string {
  if (!l) return "";
  const parts: string[] = [];
  if (l.technology) parts.push(l.technology);
  if (l.headlights || l.rearLights) {
    parts.push(`${l.headlights ?? "—"} / ${l.rearLights ?? "—"}`);
  }
  if (l.directional) parts.push("directional");
  if (l.cab) parts.push(`cab: ${l.cab}`);
  if (l.interior) parts.push(`interior: ${l.interior}`);
  if (l.features?.length) parts.push(l.features.join(", "));
  return parts.join(" · ");
}

function extractDigitalValues(_domain: string, it: Record<string, unknown>): Record<string, string> {
  const arr = (v: unknown) => (Array.isArray(v) ? v.map(String).join(", ") : "");
  const vr = it.voltageRangeV as { min: number; max: number } | undefined;
  return {
    maker: typeof it.makerRef === "string" ? getMakerShortName(it.makerRef) : String(it.maker ?? ""),
    name: String(it.name ?? ""),
    trackProtocols: arr(it.trackProtocols),
    feedbackBuses: arr(it.feedbackBuses),
    hostProtocols: arr(it.hostProtocols),
    maxCurrentMa: it.maxCurrentMa !== undefined ? String(it.maxCurrentMa) : "",
    boosterBus: String(it.boosterBus ?? ""),
    voltageRange: vr ? `${vr.min}–${vr.max}` : "",
    bus: String(it.bus ?? ""),
    detectionMethod: String(it.detectionMethod ?? ""),
    channels: it.channels !== undefined ? String(it.channels) : "",
    powerSystem: String(it.powerSystem ?? ""),
    driveType: String(it.driveType ?? ""),
    mounting: String(it.mounting ?? ""),
    hand: String(it.hand ?? ""),
    frogPolarization: typeof it.frogPolarization === "boolean" ? String(it.frogPolarization) : "",
    compatibleTrackSystems: arr(it.compatibleTrackSystems),
    recommendedDecoderRef: String(it.recommendedDecoderRef ?? ""),
    railComCompatible: typeof it.railComCompatible === "boolean" ? String(it.railComCompatible) : "",
    category: String(it.category ?? ""),
    interface: String(it.interface ?? ""),
    protocols: arr(it.protocols),
    maxMotorCurrentMa: it.maxMotorCurrentMa !== undefined ? String(it.maxMotorCurrentMa) : "",
    auxOutputs: it.auxOutputs !== undefined ? String(it.auxOutputs) : "",
    nmraManufacturerId: it.nmraManufacturerId !== undefined ? String(it.nmraManufacturerId) : "",
    productUrl: String(it.productUrl ?? ""),
    manualUrl: String(it.manualUrl ?? ""),
  };
}

function getActiveTab(): string {
  return document.querySelector<HTMLButtonElement>(".tab.active")?.dataset.tab ?? "tracks";
}

const GAUGE_STORAGE_KEY = "omrail-gauge-filter";
let globalGaugeFilter = "";
let selectedTrackId: string | null = null;
let loadedTrackId: string | null = null;
let selectedTrackStateIdx: number | undefined = undefined;
let trackPreviewMode: "plan" | "section" | "3d" = "plan";
let trackClearanceMode: ClearanceMode = "NONE";
let selectedVehicleId: string | null = null;
let loadedVehicleId: string | null = null;
let selectedPrototypeId: string | null = null;
let selectedManufacturerId: string | null = null;
let selectedRailwayId: string | null = null;
let selectedBacklogId: string | null = null;
let loadedBacklogId: string | null = null;
let backlogStatusInitialized = false;
let vehiclePreviewMode: "2d" | "3d" = "2d";
let prototypePreviewMode: "2d" | "3d" = "2d";
let activeVehicle3dDestroy: (() => void) | null = null;
let digitalLoaded = false;
let digitalCategory = "COMMAND_STATION";
let digitalDocsCache: Array<{
  id: string;
  name: string;
  domain: string;
  items: Array<Record<string, unknown>>;
}> = [];
let signalsLoaded = false;
let signalSubMode: "prototypes" | "articles" = "prototypes";
let selectedSignalProtoKey: string | null = null;
let selectedSignalArticleId: string | null = null;
let selectedSignalAspectIdx = 0;

interface SignalSystemTypeRow {
  key: string; // `${systemId}|${typeCode}`
  catalogId: string;
  systemId: string;
  systemName: string;
  country: string;
  era?: string;
  typeCode: string;
  typeName: string;
  aspects: SignalAspectInput[];
  rawDoc: Record<string, unknown>;
}

interface SignalHardwareRow {
  id: string;
  catalogId: string;
  article: string;
  name: string;
  maker?: string;
  makerRef?: string;
  scale: string;
  signalSystemRef: string;
  signalTypeCode: string;
  supportedAspects: string[];
  construction?: string;
  mastType?: string;
  controlMethod: string;
  recommendedDecoderRef?: string;
  protocols?: string[];
  dccAddresses?: number;
  heightMm?: number;
  certainty?: string;
  src?: string;
  sourceEntry?: SourceEntry;
  productUrl?: string;
  manualUrl?: string;
  rawItem: Record<string, unknown>;
}

let signalProtoRows: SignalSystemTypeRow[] = [];
let signalArticleRows: SignalHardwareRow[] = [];
let signalFiltersPopulated = false;
let layoutsLoaded = false;

function destroyActive3d(): void {
  if (activeVehicle3dDestroy) {
    activeVehicle3dDestroy();
    activeVehicle3dDestroy = null;
  }
}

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

function loadSavedGaugeFilter(): string {
  try {
    return localStorage.getItem(GAUGE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveGaugeFilter(val: string): void {
  try {
    if (val) localStorage.setItem(GAUGE_STORAGE_KEY, val);
    else localStorage.removeItem(GAUGE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function syncGlobalGaugeUi(): void {
  const sel = document.getElementById("global-gauge-filter") as HTMLSelectElement | null;
  if (sel) sel.value = globalGaugeFilter;
  const wrap = document.getElementById("global-gauge-wrap");
  if (wrap) wrap.classList.toggle("active", Boolean(globalGaugeFilter));
  const resetBtn = document.getElementById("global-gauge-reset") as HTMLButtonElement | null;
  if (resetBtn) {
    resetBtn.hidden = !globalGaugeFilter;
    resetBtn.title = t("resetGaugeFilter");
    resetBtn.setAttribute("aria-label", t("resetGaugeFilter"));
  }
}

function populateGlobalGaugeFilter(): void {
  const opts = collectGaugeOptions([
    ...apiIndex.tracks,
    ...apiIndex.vehicles,
    ...apiIndex.layouts,
    ...(searchIndex.trackBacklog ?? []),
  ]);
  fillSelect("global-gauge-filter", t("allGauges"), opts);
  if (globalGaugeFilter && !opts.some((o) => o.value === globalGaugeFilter)) {
    globalGaugeFilter = "";
    saveGaugeFilter("");
  }
  syncGlobalGaugeUi();
}

function emptyGaugeMessage(): string {
  return globalGaugeFilter
    ? t("noItemsForGauge", { gauge: formatGaugeLabel(globalGaugeFilter) })
    : t("noResults");
}

function renderTrackList(): SearchTrack[] {
  const q = (document.getElementById("track-search") as HTMLInputElement).value.trim().toLowerCase();
  const cat = (document.getElementById("track-catalog-filter") as HTMLSelectElement).value;
  const kind = (document.getElementById("track-kind-filter") as HTMLSelectElement).value;

  const matches = searchIndex.tracks.filter((item) => {
    if (!matchesGaugeFilter(item, globalGaugeFilter)) return false;
    if (cat && item.catalogId !== cat) return false;
    if (kind && item.kind !== kind) return false;
    if (!q) return true;
    return (
      item.article.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      (item.code?.toLowerCase().includes(q) ?? false) ||
      (item.railCode !== undefined && `code ${item.railCode}`.includes(q)) ||
      (item.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false)
    );
  });

  document.getElementById("track-count")!.textContent = String(matches.length);
  const pane = document.getElementById("track-list")!;
  if (matches.length === 0) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return matches;
  }

  const slice = matches.slice(0, MAX_LIST);
  pane.innerHTML =
    slice
      .map((m) => {
        const gaugeBadge = m.gaugeDesignation ?? resolveGaugeKeys(m).join("/");
        return `<button type="button" class="list-item ${m.id === selectedTrackId ? "selected" : ""}" data-id="${esc(m.id)}" data-cat="${esc(m.catalogId)}">
          <div class="list-item-top">
            <span class="list-article">${esc(m.article)}${m.code ? ` · ${esc(m.code)}` : ""}</span>
            <span class="pill">${esc(m.kind)}</span>
          </div>
          <div class="list-name">${esc(m.name)}</div>
          <div class="list-meta">
            <span>${esc(m.catalogId)}</span>
            ${gaugeBadge ? `<span class="pill pill-mono" style="padding:0 6px;font-size:10.5px">${esc(gaugeBadge)}</span>` : ""}
            ${m.certainty ? `<span>${esc(m.certainty)}</span>` : ""}
          </div>
        </button>`;
      })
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

  return matches;
}

function formatNumberLocale(n: number): string {
  const s = Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
  return getLang() === "de" ? s.replace(".", ",") : s;
}

function formatScaleGaugeBadge(
  scale?: string,
  scaleRatio?: number,
  gaugeMm?: number,
  additionalGaugesMm?: number[]
): string {
  const keys = resolveGaugeKeys({ scale, gaugeMm, additionalGaugesMm });
  const parts: string[] = [];
  if (keys.length > 0) parts.push(keys.join("/"));
  else if (scale) parts.push(scale);
  if (typeof scaleRatio === "number" && Number.isFinite(scaleRatio) && scaleRatio > 0) {
    parts.push(`1:${formatNumberLocale(scaleRatio)}`);
  }
  const gauges = [gaugeMm, ...(additionalGaugesMm ?? [])].filter(
    (g): g is number => typeof g === "number" && Number.isFinite(g) && g > 0
  );
  if (gauges.length > 0) {
    parts.push(`${gauges.map(formatNumberLocale).join(" / ")} mm`);
  }
  return parts.join(" · ");
}

function renderScrollableElevation(vp: HTMLElement, svgHtml: string): void {
  vp.innerHTML = `<div class="train-scroll">${svgHtml}</div>`;
  const scrollEl = vp.querySelector<HTMLElement>(".train-scroll");
  if (!scrollEl) return;
  requestAnimationFrame(() => {
    if (!scrollEl.isConnected) return;
    if (scrollEl.scrollWidth > scrollEl.clientWidth + 4 && !vp.querySelector(".train-scroll-hint")) {
      const hint = document.createElement("div");
      hint.className = "train-scroll-hint";
      hint.textContent = t("scrollTrainHint");
      vp.appendChild(hint);
    }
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
    loadedTrackId = item.id;
    destroyActive3d();
    const profile = resolveTrackProfile(doc, item);

    const compatDocs = await Promise.all(
      apiIndex.compatibility.map((entry) => fetchJson<CompatDoc>(entry.url))
    );
    const overrideMap = buildCompatibilityOverrideMap(
      compatDocs.flatMap((d) => d.pairs as CompatibilityOverride[])
    );
    const currentCompatMeta: TrackSystemCompatMeta = {
      id: doc.id,
      name: doc.name,
      scale: doc.scale,
      gaugeMm: doc.gaugeMm,
      additionalGaugesMm: doc.additionalGaugesMm,
      powerSystem: doc.powerSystem,
      railShape: doc.railShape,
      railHeightMm: doc.railHeightMm,
      ballastIntegrated: Boolean(doc.ballast?.integrated),
    };
    const allCompatMetas: TrackSystemCompatMeta[] = apiIndex.tracks
      .filter((c) => c.scale !== undefined && c.gaugeMm !== undefined)
      .map((c) => ({
        id: c.id,
        name: c.name,
        scale: c.scale!,
        gaugeMm: c.gaugeMm!,
        additionalGaugesMm: c.additionalGaugesMm,
        powerSystem: c.powerSystem,
        railShape: c.railShape,
        railHeightMm: c.railHeightMm,
        ballastIntegrated: c.ballastIntegrated,
      }));
    const compatRows = listCompatibleSystemsForCatalog(
      currentCompatMeta,
      allCompatMetas,
      overrideMap
    );

    const states = item.geometry.states ?? [];
    if (selectedTrackStateIdx === undefined && states.length > 0) {
      selectedTrackStateIdx = 0;
    }

    const srcInfo = item.src && doc.sources ? doc.sources[item.src] : undefined;

    const isBranching = ["TURNOUT", "CROSSING", "DOUBLE_SLIP", "SINGLE_SLIP", "THREE_WAY"].includes(item.kind);
    const showMirror = isBranching || Boolean(item.bedCut) || Boolean(item.mirrorRef);
    const hasDriveContext =
      isBranching ||
      item.electric?.function === "UNCOUPLER" ||
      item.electric?.drive !== undefined ||
      item.electric?.driveAddresses !== undefined;

    const openTrackReport = () =>
      openReportModal({
        mode: "correction",
        domain: "track",
        catalog: doc.id,
        article: item.article,
        itemId: item.id,
        itemName: item.name,
        values: {
          name: item.name,
          kind: item.kind,
          hand: item.hand ?? "",
          lengthMm: item.parametric?.lengthMm !== undefined ? String(item.parametric.lengthMm) : "",
          radiusMm: item.parametric?.radiusMm !== undefined ? String(item.parametric.radiusMm) : "",
          angleDeg: item.parametric?.angleDeg !== undefined ? String(item.parametric.angleDeg) : "",
          frogType: String(item.electric?.frogType ?? ""),
          drive: String(item.electric?.drive ?? ""),
          buildHeightMm: doc.buildHeightMm !== undefined ? String(doc.buildHeightMm) : "",
          railCode: doc.railCode !== undefined ? String(doc.railCode) : "",
          productUrl: item.productUrl ?? "",
          manualUrl: item.manualUrl ?? "",
        },
      });

    const gaugeLabel = [doc.gaugeMm, ...(doc.additionalGaugesMm ?? [])].join(" / ");
    const scaleLabel = doc.gaugeDesignation ?? doc.scale;
    const baseRows = [
      kvRow("catalog", `${esc(doc.id)} (${esc(scaleLabel)}, ${esc(gaugeLabel)} mm)`, undefined, true, "track"),
      ...(doc.makerRef ? [kvRow("makerRef", renderMakerBadge(doc.makerRef), "makerRef", false, "track")] : []),
      ...(item.multiGauge
        ? [kvRow("multiGauge", `${esc(item.multiGauge.gaugesMm.join(" / "))} mm (${esc(item.multiGauge.railConfig)})`, undefined, true, "track")]
        : []),
      kvRow("name", valOrMuted(item.name), "name", false, "track"),
      kvRow("kind", valOrMuted(item.kind), "kind", true, "track"),
      ...(isBranching || item.hand ? [kvRow("hand", valOrMuted(item.hand), "hand", true, "track")] : []),
      ...(item.frogNumber !== undefined ? [kvRow("frogNumber", `#${esc(item.frogNumber)} (1:${esc(item.frogNumber)})`, undefined, true, "track")] : []),
      ...(showMirror
        ? [
            kvRow(
              "mirrorRef",
              item.mirrorRef
                ? `<button type="button" class="btn-link mono" data-jump-track="${esc(item.mirrorRef)}">${esc(item.mirrorRef)}</button>`
                : valOrMuted(undefined),
              "mirrorRef",
              true,
              "track"
            ),
          ]
        : []),
      kvRow("note", valOrMuted(item.note), "note", false, "track"),
      ...Object.entries(item.parametric ?? {}).map(([k, v]) =>
        kvRow(k, esc(v), `parametric.${k}`, true, "track")
      ),
      ...(srcInfo ? [kvRow("src", formatSource(srcInfo), undefined, false, "track")] : []),
      ...(item.productUrl && /^https?:\/\//.test(item.productUrl)
        ? [kvRow("productUrl", `<a href="${esc(item.productUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.productUrl)}</a>`, undefined, false, "track")]
        : []),
      ...(item.manualUrl && /^https?:\/\//.test(item.manualUrl)
        ? [kvRow("manualUrl", `<a href="${esc(item.manualUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.manualUrl)}</a>`, undefined, false, "track")]
        : []),
    ].join("");

    const specialRows = [
      ...Object.entries(item.flex ?? {}).map(([k, v]) => kvRow(`flex.${k}`, esc(v), `flex.${k}`, true, "track")),
      ...Object.entries(item.adjustable ?? {}).map(([k, v]) => kvRow(`adjustable.${k}`, esc(v), `adjustable.${k}`, true, "track")),
      ...Object.entries(item.turntable ?? {}).map(([k, v]) =>
        kvRow(`turntable.${k}`, esc(Array.isArray(v) ? v.join(", ") : v), `turntable.${k}`, true, "track")
      ),
      ...Object.entries(item.transferTable ?? {}).map(([k, v]) =>
        kvRow(`transferTable.${k}`, esc(Array.isArray(v) ? v.join(", ") : v), `transferTable.${k}`, true, "track")
      ),
      ...Object.entries(item.bedCut ?? {}).map(([k, v]) => kvRow(`bedCut.${k}`, esc(v), `bedCut.${k}`, true, "track")),
    ].join("");

    const electricRows = [
      ...(isBranching || item.electric?.frogType
        ? [kvRow("frogType", valOrMuted(item.electric?.frogType), "electric.frogType", true, "track")]
        : []),
      ...(hasDriveContext
        ? [
            kvRow("drive", valOrMuted(item.electric?.drive), "electric.drive", true, "track"),
            kvRow("driveAddresses", valOrMuted(item.electric?.driveAddresses), "electric.driveAddresses", true, "track"),
          ]
        : []),
      kvRow("function", valOrMuted(item.electric?.function), "electric.function", true, "track"),
    ].join("");

    const structureRows = item.structure
      ? Object.entries(item.structure)
          .map(([k, v]) => kvRow(k, esc(v), `structure.${k}`, true, "track"))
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

    const hasPortGauge = item.geometry.ports.some((p) => p.gaugeMm !== undefined || p.jointId !== undefined);
    const portsTableRows = item.geometry.ports
      .map(
        (p) =>
          `<tr><td class="mono"><strong>${esc(p.id)}</strong>${p.jointId ? ` <span style="color:var(--muted);font-size:11px">[${esc(p.jointId)}]</span>` : ""}</td><td class="mono">${esc(p.x)}</td><td class="mono">${esc(p.y)}</td><td class="mono">${esc(p.headingDeg)}°</td>${hasPortGauge ? `<td class="mono">${p.gaugeMm !== undefined ? `${esc(p.gaugeMm)} mm` : "—"}</td>` : ""}</tr>`
      )
      .join("");
    const hasPathGauge = item.geometry.paths.some((p) => p.gaugeMm !== undefined);
    const pathsTableRows = item.geometry.paths
      .map(
        (p, idx) =>
          `<tr><td class="mono">${esc(p.id ?? `p${idx}`)}</td><td class="mono">${esc(p.from)} → ${esc(p.to)}</td>${hasPathGauge ? `<td class="mono">${p.gaugeMm !== undefined ? `${esc(p.gaugeMm)} mm` : "—"}</td>` : ""}<td class="mono">${esc(p.lengthMm)} mm</td><td class="mono">${esc(p.segments.map((s) => s.type).join(" + "))}</td></tr>`
      )
      .join("");

    const profileRows = [
      ...(doc.standard !== undefined
        ? [kvRow("standard", esc(doc.standard), undefined, true, "track")]
        : []),
      ...(doc.railCode !== undefined
        ? [kvRow("railCode", `Code ${esc(doc.railCode)}`, undefined, true, "track")]
        : []),
      ...(doc.railMaterial !== undefined
        ? [kvRow("railMaterial", esc(doc.railMaterial), undefined, true, "track")]
        : []),
      ...(doc.railShape !== undefined
        ? [kvRow("railShape", esc(doc.railShape), undefined, true, "track")]
        : []),
      ...(doc.maxFlangeHeightMm !== undefined
        ? [kvRow("maxFlangeHeightMm", `${esc(doc.maxFlangeHeightMm)} mm`, undefined, true, "track")]
        : []),
      ...(doc.flangewayWidthMm !== undefined
        ? [kvRow("flangewayWidthMm", `${esc(doc.flangewayWidthMm)} mm`, undefined, true, "track")]
        : []),
      kvRow(
        "buildHeightMm",
        `${doc.buildHeightMm !== undefined ? `${esc(doc.buildHeightMm)} mm` : `<span class="kv-muted">~${esc(profile.buildHeightMm)} mm</span>`}`,
        undefined,
        true,
        "track"
      ),
      kvRow(
        "railHeightMm",
        `${doc.railHeightMm !== undefined ? `${esc(doc.railHeightMm)} mm` : `<span class="kv-muted">~${esc(profile.railHeightMm)} mm</span>`}`,
        undefined,
        true,
        "track"
      ),
      kvRow(
        "railHeadWidthMm",
        `${doc.railHeadWidthMm !== undefined ? `${esc(doc.railHeadWidthMm)} mm` : `<span class="kv-muted">~${esc(profile.railHeadWidthMm)} mm</span>`}`,
        undefined,
        true,
        "track"
      ),
      kvRow(
        "railFootWidthMm",
        `${doc.railFootWidthMm !== undefined ? `${esc(doc.railFootWidthMm)} mm` : `<span class="kv-muted">~${esc(profile.railFootWidthMm)} mm</span>`}`,
        undefined,
        true,
        "track"
      ),
      ...(doc.ballast?.integrated
        ? [
            kvRow("ballast.heightMm", doc.ballast.heightMm !== undefined ? `${esc(doc.ballast.heightMm)} mm` : `<span class="kv-muted">~${esc(profile.ballast.heightMm)} mm</span>`, undefined, true, "track"),
            kvRow("ballast.widthMm", doc.ballast.widthMm !== undefined ? `${esc(doc.ballast.widthMm)} mm` : `<span class="kv-muted">~${esc(profile.ballast.widthMm)} mm</span>`, undefined, true, "track"),
            kvRow("ballast.topWidthMm", doc.ballast.topWidthMm !== undefined ? `${esc(doc.ballast.topWidthMm)} mm` : `<span class="kv-muted">~${esc(profile.ballast.topWidthMm)} mm</span>`, undefined, true, "track"),
          ]
        : []),
      kvRow("sleeper.widthMm", doc.sleeper?.widthMm !== undefined ? `${esc(doc.sleeper.widthMm)} mm` : `<span class="kv-muted">~${esc(profile.sleeper.widthMm)} mm</span>`, undefined, true, "track"),
      kvRow("sleeper.heightMm", doc.sleeper?.heightMm !== undefined ? `${esc(doc.sleeper.heightMm)} mm` : `<span class="kv-muted">~${esc(profile.sleeper.heightMm)} mm</span>`, undefined, true, "track"),
      kvRow("sleeper.material", esc(profile.sleeper.material), undefined, true, "track"),
    ].join("");

    pane.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(item.id)}</span>
          <h2>${esc(item.name)}</h2>
          <div class="pill-row">
            <span class="pill">${esc(item.kind)}</span>
            ${item.hand ? `<span class="pill">${esc(item.hand)}</span>` : ""}
            ${item.geometry.ports.length === 4 && item.geometry.paths.length === 2 ? `<span class="pill">DOUBLE TRACK</span>` : ""}
            ${certaintyBadge(item.certainty)}
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-track-link">${esc(t("copyLink"))}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-track-json">${esc(t("copyJson"))}</button>
          <button type="button" class="btn btn-sm btn-primary" id="btn-report-track">${esc(t("reportError"))}</button>
        </div>
      </div>

      <div class="svg-box vehicle-preview-box">
        <div class="vehicle-preview-bar">
          <div class="pill-row">
            <span class="pill pill-mono pill-accent">${esc(formatScaleGaugeBadge(doc.gaugeDesignation ?? doc.scale, doc.scaleRatio, doc.gaugeMm, doc.additionalGaugesMm) || `${t("badgeGauge")} ${profile.gaugesMm.join(" / ")} mm`)}</span>
            ${doc.powerSystem ? `<span class="pill">${esc(doc.powerSystem)}</span>` : ""}
            ${profile.railCode !== undefined ? `<span class="pill pill-mono">Code ${esc(profile.railCode)}</span>` : `<span class="pill">${esc(t(profile.railShape === "HOLLOW" ? "railShapeHollow" : profile.railShape === "GROOVED" ? "railShapeGrooved" : "railShapeVignoles"))}</span>`}
            <span class="pill pill-mono">${esc(t("badgeRail"))} ${profile.exact.railHeight ? "" : "~"}${esc(profile.railHeightMm)} mm</span>
            <span class="pill pill-mono">${esc(t("badgeBuildHeight"))} ${profile.exact.buildHeight ? "" : "~"}${esc(profile.buildHeightMm)} mm</span>
            <span class="pill ${profile.allExact ? "pill-ok" : ""}">${esc(profile.allExact ? t("crossSectionBadgeExact") : t("crossSectionBadgeEst"))}</span>
          </div>
          <div class="view-toggle" role="group" aria-label="2D / Cross-section / 3D">
            <button type="button" class="view-toggle-btn ${trackPreviewMode === "plan" ? "active" : ""}" data-track-preview-mode="plan">${esc(t("view2dPlan"))}</button>
            <button type="button" class="view-toggle-btn ${trackPreviewMode === "section" ? "active" : ""}" data-track-preview-mode="section">${esc(t("viewCrossSection"))}</button>
            <button type="button" class="view-toggle-btn ${trackPreviewMode === "3d" ? "active" : ""}" data-track-preview-mode="3d">${esc(t("view3dModel"))}</button>
          </div>
        </div>
        <div id="track-preview-viewport"></div>
      </div>
      <div class="state-bar" id="track-clearance-bar" ${trackPreviewMode === "section" ? "" : "hidden"}>
        <span class="inline-label">${esc(t("clearanceLabel"))}</span>
        ${(["NONE", "NEM102", "NMRA_CLASSIC", "NMRA_MODERN"] as const)
          .map((m) => {
            const labelKey =
              m === "NONE"
                ? "clearanceNone"
                : m === "NEM102"
                  ? "clearanceNem102"
                  : m === "NMRA_CLASSIC"
                    ? "clearanceNmraClassic"
                    : "clearanceNmraModern";
            return `<button type="button" class="btn btn-sm btn-clearance ${trackClearanceMode === m ? "active" : ""}" data-clearance-mode="${m}">${esc(t(labelKey))}</button>`;
          })
          .join("")}
      </div>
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

      <div class="section-block">
        <h3>${esc(t("parametric"))}</h3>
        <table class="kv-table"><tbody>${baseRows}</tbody></table>
      </div>

      <div class="section-block">
        <h3>${esc(t("profileCrossSection"))}</h3>
        <table class="kv-table"><tbody>${profileRows}</tbody></table>
      </div>

      ${
        specialRows
          ? `<div class="section-block"><h3>${esc(t("specialFeatures"))}</h3><table class="kv-table"><tbody>${specialRows}</tbody></table></div>`
          : ""
      }

      <div class="section-block">
        <h3>${esc(t("electric"))}</h3>
        <table class="kv-table"><tbody>${electricRows}</tbody></table>
      </div>

      ${
        structureRows
          ? `<div class="section-block"><h3>${esc(t("structure"))}</h3><table class="kv-table"><tbody>${structureRows}</tbody></table></div>`
          : ""
      }

      <div class="section-block">
        <h3>${esc(t("geometrySummary"))}</h3>
        <table class="data-table" style="margin-bottom:8px">
          <thead><tr><th>Port</th><th>X (mm)</th><th>Y (mm)</th><th>Heading</th>${hasPortGauge ? `<th>Gauge</th>` : ""}</tr></thead>
          <tbody>${portsTableRows}</tbody>
        </table>
        <table class="data-table">
          <thead><tr><th>Path</th><th>From → To</th>${hasPathGauge ? `<th>Gauge</th>` : ""}<th>Length</th><th>Segments</th></tr></thead>
          <tbody>${pathsTableRows}</tbody>
        </table>
      </div>

      ${
        extRows
          ? `<div class="section-block"><h3>${esc(t("externalRefs"))}</h3><table class="kv-table"><tbody>${extRows}</tbody></table></div>`
          : ""
      }
      ${
        compatRows.length > 0
          ? `<div class="section-block"><h3>${esc(t("compatibility"))}</h3><table class="data-table"><thead><tr><th>System</th><th>Status</th><th>Reasons / Adapter / Note</th></tr></thead><tbody>` +
            compatRows
              .map((p) => {
                const other = p.otherId;
                const cls = p.compatibility === "DIRECT" ? "pill-ok" : p.compatibility === "ADAPTER" ? "pill-warn" : "pill-err";
                const gaugePill = p.gaugeMm !== undefined ? `<span class="pill pill-mono" style="margin-right:4px;font-size:10.5px">${esc(p.gaugeMm)} mm</span>` : "";
                const reasonsHtml = (p.reasons ?? []).map((r) => `<span class="pill" style="margin-right:4px;font-size:10.5px">${esc(r)}</span>`).join("");
                const adaptersHtml = (p.adapterRefs ?? [])
                  .map((ref) => `<button type="button" class="btn-link mono" data-jump-track="${esc(ref)}" style="margin-right:6px;font-size:12px">${esc(ref)}</button>`)
                  .join("");
                const detail = [gaugePill, reasonsHtml, adaptersHtml, esc(p.adapterNote ?? p.note ?? "")].filter(Boolean).join(" ");
                return `<tr><td class="mono">${esc(other)}</td><td><span class="pill ${cls}">${esc(p.compatibility)}</span></td><td>${detail}</td></tr>`;
              })
              .join("") +
            `</tbody></table></div>`
          : ""
      }

      <div id="track-drives-section"></div>
      ${rawJsonBlock(item)}
    `;

    // Lazily populate compatible turnout drives on branching track items
    const isDriveRelevant = ["TURNOUT", "DOUBLE_SLIP", "SINGLE_SLIP", "THREE_WAY"].includes(item.kind);
    if (isDriveRelevant) {
      void ensureDigitalDocsLoaded().then(() => {
        if (selectedTrackId !== itemId) return;
        const targetEl = document.getElementById("track-drives-section");
        if (!targetEl) return;
        const allDrives = digitalDocsCache
          .filter((d) => d.domain === "TURNOUT_DRIVE")
          .flatMap((d) => d.items);
        const sysMatches = allDrives.filter((dr) => {
          const sysList = Array.isArray(dr.compatibleTrackSystems) ? dr.compatibleTrackSystems.map(String) : [];
          if (!sysList.includes(doc.id)) return false;
          const dh = typeof dr.hand === "string" ? dr.hand : "UNIVERSAL";
          if (dh === "UNIVERSAL" || !item.hand || item.hand === "SYMMETRIC") return true;
          return dh === item.hand;
        });
        const sysIds = new Set(sysMatches.map((d) => String(d.id)));
        const isPolarized = item.electric?.frogType === "POLARIZED";
        const univMatches = allDrives
          .filter((dr) => dr.universal === true && !sysIds.has(String(dr.id)))
          .sort((a, b) => {
            if (!isPolarized) return 0;
            return Number(b.frogPolarization === true) - Number(a.frogPolarization === true);
          });
        if (sysMatches.length === 0 && univMatches.length === 0) return;
        const driveRow = (dr: Record<string, unknown>) => {
          const tags: string[] = [];
          if (typeof dr.driveType === "string") tags.push(`<span class="pill pill-mono" style="font-size:10.5px">${esc(dr.driveType)}</span>`);
          if (typeof dr.mounting === "string") tags.push(`<span class="pill pill-mono" style="font-size:10.5px">${esc(dr.mounting)}</span>`);
          if (dr.frogPolarization === true) tags.push(`<span class="pill pill-ok" style="font-size:10.5px">Polarisierung</span>`);
          if (dr.integratedDecoder === true) tags.push(`<span class="pill pill-accent" style="font-size:10.5px">Decoder int.</span>`);
          return `<tr>
            <td><button type="button" class="btn-link mono" data-jump-digital="${esc(dr.id)}">${esc(dr.id)}</button></td>
            <td>${esc(dr.name ?? "")}</td>
            <td>${tags.join(" ")}</td>
          </tr>`;
        };
        targetEl.innerHTML = `<div class="section-block">
          <h3>${esc(t("compatibleTurnoutDrives"))} ${isPolarized ? `<span class="pill pill-warn" style="font-size:10.5px;margin-left:6px">${esc(t("polarizedFrogHint"))}</span>` : ""}</h3>
          ${
            sysMatches.length > 0
              ? `<div style="font-size:12px;color:var(--muted);margin-bottom:4px">${esc(t("systemSpecificDrives"))}</div>
                 <table class="data-table" style="margin-bottom:10px"><tbody>${sysMatches.map(driveRow).join("")}</tbody></table>`
              : ""
          }
          ${
            univMatches.length > 0
              ? `<div style="font-size:12px;color:var(--muted);margin-bottom:4px">${esc(t("universalDrives"))}</div>
                 <table class="data-table"><tbody>${univMatches.map(driveRow).join("")}</tbody></table>`
              : ""
          }
        </div>`;
        targetEl.querySelectorAll<HTMLButtonElement>("[data-jump-digital]").forEach((btn) => {
          btn.addEventListener("click", () => void jumpToDigitalItem(btn.dataset.jumpDigital!));
        });
      });
    }

    const renderTrackPreview = () => {
      destroyActive3d();
      const vp = document.getElementById("track-preview-viewport");
      const cbar = document.getElementById("track-clearance-bar");
      if (cbar) cbar.hidden = trackPreviewMode !== "section";
      if (!vp) return;
      if (trackPreviewMode === "section") {
        vp.innerHTML = renderTrackCrossSectionSvg(profile, getLang(), { clearance: trackClearanceMode });
      } else if (trackPreviewMode === "3d") {
        const handle = mountTrack3D(
          vp,
          item,
          profile,
          {
            autoRotate: t("autoRotate3d"),
            resetView: t("resetView3d"),
            dragHint: t("dragHint3d"),
            webglFallback: t("webglFallback"),
          },
          selectedTrackStateIdx
        );
        activeVehicle3dDestroy = handle.destroy;
      } else {
        vp.innerHTML = renderTrackSvg(item, selectedTrackStateIdx, doc.gaugeMm);
      }
    };
    renderTrackPreview();

    pane.querySelectorAll<HTMLButtonElement>("[data-track-preview-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        trackPreviewMode = btn.dataset.trackPreviewMode as "plan" | "section" | "3d";
        pane.querySelectorAll("[data-track-preview-mode]").forEach((x) =>
          x.classList.toggle("active", (x as HTMLButtonElement).dataset.trackPreviewMode === trackPreviewMode)
        );
        renderTrackPreview();
      });
    });

    pane.querySelectorAll<HTMLButtonElement>("[data-clearance-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        trackClearanceMode = btn.dataset.clearanceMode as ClearanceMode;
        pane.querySelectorAll("[data-clearance-mode]").forEach((x) =>
          x.classList.toggle("active", (x as HTMLButtonElement).dataset.clearanceMode === trackClearanceMode)
        );
        if (trackPreviewMode === "section") renderTrackPreview();
      });
    });

    pane.querySelectorAll<HTMLButtonElement>(".btn-state").forEach((b) => {
      b.addEventListener("click", () => {
        selectedTrackStateIdx = Number(b.dataset.stateIdx);
        pane.querySelectorAll(".btn-state").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        if (trackPreviewMode !== "section") renderTrackPreview();
      });
    });

    document.getElementById("btn-copy-track-link")?.addEventListener("click", (e) => {
      void copyPermalink(e.currentTarget as HTMLButtonElement, "tracks", item.id);
    });
    document.getElementById("btn-copy-track-json")?.addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(JSON.stringify(item, null, 2));
      (e.currentTarget as HTMLButtonElement).textContent = t("copied");
    });
    if (getActiveTab() === "tracks") syncUrlHash("tracks", item.id);

    document.getElementById("btn-report-track")?.addEventListener("click", () => openTrackReport());
    pane.querySelectorAll<HTMLButtonElement>("[data-jump-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ref = btn.dataset.jumpTrack!;
        const target = searchIndex.tracks.find((x) => x.id === ref);
        if (!target) return;
        if (globalGaugeFilter && !matchesGaugeFilter(target, globalGaugeFilter)) {
          globalGaugeFilter = "";
          saveGaugeFilter("");
          syncGlobalGaugeUi();
          populateFilters();
        }
        selectedTrackId = target.id;
        selectedTrackStateIdx = undefined;
        renderTrackList();
        void showTrackDetail(target.catalogId, target.id);
      });
    });
    wireMakerJumpButtons(pane);
  } catch (e) {
    setStatus((e as Error).message);
  }
}

function renderVehicleList(): SearchVehicle[] {
  const q = (document.getElementById("vehicle-search") as HTMLInputElement).value.trim().toLowerCase();
  const cat = (document.getElementById("vehicle-catalog-filter") as HTMLSelectElement).value;
  const kind = (document.getElementById("vehicle-kind-filter") as HTMLSelectElement).value;
  const category = (document.getElementById("vehicle-category-filter") as HTMLSelectElement).value;
  const era = (document.getElementById("vehicle-era-filter") as HTMLSelectElement).value;
  const digital = (document.getElementById("vehicle-digital-filter") as HTMLSelectElement).value;

  const matches = searchIndex.vehicles.filter((v) => {
    if (!matchesGaugeFilter(v, globalGaugeFilter)) return false;
    if (cat && v.catalogId !== cat) return false;
    if (kind && v.kind !== kind) return false;
    if (category && v.category !== category) return false;
    if (era && !(v.eras ?? []).includes(era)) return false;
    if (digital && v.digitalDecoder !== digital) return false;
    if (!q) return true;
    if (q.startsWith("railway:")) {
      return v.railwayRefs?.some((r) => railwayMatchesQuery(r, q)) ?? false;
    }
    return (
      v.article.toLowerCase().includes(q) ||
      v.name.toLowerCase().includes(q) ||
      (v.ean?.includes(q) ?? false) ||
      (v.railwayRefs?.some((r) => railwayMatchesQuery(r, q)) ?? false) ||
      (v.scale?.toLowerCase().includes(q) ?? false) ||
      v.catalogId.toLowerCase().includes(q)
    );
  });

  document.getElementById("vehicle-count")!.textContent = String(matches.length);
  const pane = document.getElementById("vehicle-list")!;
  if (matches.length === 0) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return matches;
  }

  const slice = matches.slice(0, MAX_LIST);
  pane.innerHTML =
    slice
      .map(
        (v) => `<button type="button" class="list-item ${v.id === selectedVehicleId ? "selected" : ""}" data-id="${esc(v.id)}" data-cat="${esc(v.catalogId)}">
          <div class="list-item-top">
            <span class="list-article">${esc(v.article)}</span>
            <span class="pill">${esc(v.eras?.length ? v.eras.join("/") : v.kind)}</span>
          </div>
          <div class="list-name">${esc(v.name)}</div>
          <div class="list-meta">
            <span>${esc(v.catalogId)}</span>
            ${v.scale ? `<span class="pill pill-mono" style="padding:0 6px;font-size:10.5px">${esc(v.scale)}</span>` : ""}
            <span>${esc(v.lengthMm)} mm</span>
            ${v.railwayRefs?.length ? `<span>${esc(formatRailwayPlain(v.railwayRefs))}</span>` : ""}
            ${v.digitalDecoder ? `<span>${esc(v.digitalDecoder)}${v.sound === "INSTALLED" ? " + SOUND" : v.sound === "PREPARED" ? " (SOUND PREP)" : ""}</span>` : v.sound === "INSTALLED" ? `<span>SOUND</span>` : v.sound === "PREPARED" ? `<span>SOUND PREP</span>` : ""}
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

  return matches;
}

function formatSource(src?: SourceEntry): string {
  if (!src) return "—";
  const label = `${src.type}${src.kind ? ` / ${src.kind}` : ""}: ${src.title}${src.date ? ` (${src.date})` : ""}`;
  if (src.url && /^https?:\/\//.test(src.url)) {
    return `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  }
  return esc(label);
}

function kvRow(
  label: string,
  displayHtml: string,
  fieldPath?: string,
  monoVal = false,
  domain?: FieldDomain
): string {
  const desc = lookupFieldDesc(domain, fieldPath ?? label) ?? lookupFieldDesc(domain, label);
  const info = fieldInfoBadge(desc);
  return `<tr>
    <th>${esc(label)}${fieldPath ? ` <span class="mono" style="font-weight:400;font-size:11px;opacity:0.75">(${esc(fieldPath)})</span>` : ""}${info}</th>
    <td><div class="kv-val-wrap"><span class="${monoVal ? "mono" : ""}">${displayHtml}</span></div></td>
  </tr>`;
}

function valOrMuted(v: unknown, suffix = ""): string {
  if (v === undefined || v === null || v === "") return `<span class="kv-muted">—</span>`;
  return esc(`${v}${suffix}`);
}

function rawJsonBlock(obj: unknown): string {
  return `<details class="raw-json-details">
    <summary>${esc(t("allRawJson"))}</summary>
    <pre class="code-block">${esc(JSON.stringify(obj, null, 2))}</pre>
  </details>`;
}

async function showVehicleDetail(catalogId: string, vehicleId: string): Promise<void> {
  const pane = document.getElementById("vehicle-detail")!;
  const entry = apiIndex.vehicles.find((c) => c.id === catalogId);
  if (!entry) return;
  try {
    await ensurePrototypesLoaded();
    const doc = await fetchJson<VehicleCatalogDoc>(entry.url);
    const v = doc.articles.find((a) => a.id === vehicleId);
    if (!v) return;
    loadedVehicleId = v.id;
    const units = v.units ?? [];
    const u0 = units[0] ?? {};
    const isUnsplit = units.length === 0;
    const activeProtoRef = u0.prototypeRef ?? v.prototypeRef;
    const proto = activeProtoRef ? prototypeMap.get(activeProtoRef) : undefined;
    const isSinglePlaceholderSet =
      units.length === 1 && v.setLengthMm !== undefined && u0.lengthMm === undefined && !proto;
    const visual = resolveVehicleVisual({
      prototype: proto,
      unit: isUnsplit ? undefined : u0,
      article: v,
      scale: doc.scale,
      scaleRatio: doc.scaleRatio,
      gaugeMm: doc.gaugeMm,
    });
    const setParts =
      units.length > 1
        ? resolveVehicleSet(v, doc.scaleRatio, (id) => prototypeMap.get(id), {
            scale: doc.scale,
            gaugeMm: doc.gaugeMm,
          })
        : [];
    const scaleGaugePill = formatScaleGaugeBadge(doc.scale, doc.scaleRatio, doc.gaugeMm);
    const scaleGaugeFull = [scaleGaugePill, doc.powerSystem].filter(Boolean).join(" · ");
    const isTrain = setParts.length > 1;
    const partNumber = (p: (typeof setParts)[number]) =>
      p.firstUnit === p.lastUnit ? `${p.firstUnit + 1}` : `${p.firstUnit + 1}–${p.lastUnit + 1}`;
    const partName = (p: (typeof setParts)[number]) => {
      const u = units[p.firstUnit];
      return u.name ?? p.prototype?.class ?? [u.kind, u.category].filter(Boolean).join(" / ");
    };
    destroyActive3d();

    const openVehicleReport = () =>
      openReportModal({
        mode: "correction",
        domain: "vehicle",
        catalog: doc.id,
        article: v.article,
        itemId: v.id,
        itemName: v.name,
        values: {
          name: v.name,
          ean: v.ean ?? "",
          runningNumber: u0.runningNumber ?? "",
          railwayRefs: (u0.railwayRefs ?? v.railwayRefs ?? []).join(", "),
          eras: (u0.eras ?? v.eras ?? []).join(", "),
          lengthMm:
            u0.lengthMm !== undefined
              ? String(u0.lengthMm)
              : v.setLengthMm !== undefined
                ? String(v.setLengthMm)
                : "",
          minRadiusMm: u0.minRadiusMm !== undefined ? String(u0.minRadiusMm) : "",
          prototypeRef: activeProtoRef ?? "",
          decoder: u0.digital?.decoder ?? "",
          interface: u0.digital?.interface ?? "",
          sound: u0.digital?.sound ?? "",
          productUrl: v.productUrl ?? "",
          manualUrl: v.manualUrl ?? "",
        },
        functions: (u0.digital?.functions ?? []).map((f) => ({
          key: f.key,
          label: f.label,
          ...(f.role ? { role: f.role } : {}),
        })),
      });

    const singleArticlesHtml = (u: (typeof units)[number]): string => {
      if (units.length < 2) return "";
      const matches = findSingleArticles(doc.articles, v, u);
      if (matches.length === 0) return "";
      const link = ({ article, sameRunningNumber }: (typeof matches)[number]) =>
        `<button type="button" class="btn-link mono" data-jump-article="${esc(article.id)}" title="${esc(article.name)}">${esc(article.article)}</button>${
          sameRunningNumber ? ` (${esc(t("sameRunningNumber"))})` : ""
        }`;
      const shown = 3;
      const rest = matches.slice(shown);
      return `<div class="unit-singles"><span title="${esc(t("singleArticlesHint"))}">${esc(t("singleArticles"))}:</span> ${matches
        .slice(0, shown)
        .map(link)
        .join(", ")}${
        rest.length
          ? ` <details><summary>${esc(t("moreCount", { n: rest.length }))}</summary>${rest.map(link).join(", ")}</details>`
          : ""
      }</div>`;
    };

    const unitRows = units
      .map(
        (u, idx) => `<tr>
          <td class="mono">${idx + 1}${u.id ? `<div style="font-size:11px;color:var(--muted)">${esc(u.id)}</div>` : ""}</td>
          <td>${esc(u.name ?? v.name)}${u.runningNumber ? `<div class="mono" style="font-size:11.5px;color:var(--muted)">${esc(u.runningNumber)}</div>` : ""}${
            u.prototypeRef && units.length > 1
              ? `<div class="mono" style="font-size:11px">${
                  prototypeMap.has(u.prototypeRef)
                    ? `<button type="button" class="btn-link mono" data-jump-proto="${esc(u.prototypeRef)}" title="${esc(t("openInPrototypeCatalog"))}">${esc(u.prototypeRef)}</button>`
                    : esc(u.prototypeRef)
                }</div>`
              : ""
          }${singleArticlesHtml(u)}${u.contents?.length ? `<div style="font-size:11.5px;color:var(--muted)">${esc(u.contents.join("; "))}</div>` : ""}</td>
          <td class="mono">${esc([u.kind, u.category].filter(Boolean).join(" / "))}${u.traction ? `<div style="font-size:11px;color:var(--muted)">${esc(u.traction)}${u.powered === false ? " · unpowered" : u.powered === true ? " · powered" : ""}</div>` : ""}</td>
          <td class="mono">${u.lengthMm !== undefined ? `${esc(u.lengthMm)} mm` : "—"}</td>
          <td>${u.railwayRefs?.length ? renderRailwayBadges(u.railwayRefs, " / ") : ""} ${u.eras?.length ? `(${esc(u.eras.join(", "))})` : ""}</td>
        </tr>`
      )
      .join("");

    const inheritedBadge = `<span class="pill" style="margin-left:6px;font-size:10.5px;padding:0 6px">${esc(t("inheritedBadge"))}</span>`;
    const lengthDisplay =
      u0.lengthMm !== undefined
        ? `${esc(u0.lengthMm)} mm${
            proto?.lengthMm !== undefined && doc.scaleRatio
              ? ` <span style="color:var(--muted);font-size:12px">(${esc(t("scaledTargetShort", { s: `1:${doc.scaleRatio}` }))}: ${(proto.lengthMm / doc.scaleRatio).toFixed(1)} mm)</span>`
              : ""
          }`
        : valOrMuted(undefined);
    const vmaxDisplay =
      u0.vmaxKmh !== undefined
        ? `${esc(u0.vmaxKmh)} km/h`
        : proto?.vmaxKmh !== undefined
          ? `${esc(proto.vmaxKmh)} km/h${inheritedBadge}`
          : valOrMuted(undefined);
    const axleDisplay = u0.axleFormula
      ? esc(u0.axleFormula)
      : proto?.axleFormula
        ? `${esc(proto.axleFormula)}${inheritedBadge}`
        : valOrMuted(undefined);
    const railwaysDisplay = u0.railwayRefs?.length
      ? renderRailwayBadges(u0.railwayRefs, ", ")
      : proto?.railwayRefs?.length
        ? `${renderRailwayBadges(proto.railwayRefs, ", ")}${inheritedBadge}`
        : valOrMuted(undefined);
    const erasDisplay = u0.eras?.length
      ? esc(u0.eras.join(", "))
      : proto?.eras?.length
        ? `${esc(proto.eras.join(", "))}${inheritedBadge}`
        : valOrMuted(undefined);
    const unsplitRailwaysDisplay = v.railwayRefs?.length
      ? renderRailwayBadges(v.railwayRefs, ", ")
      : proto?.railwayRefs?.length
        ? `${renderRailwayBadges(proto.railwayRefs, ", ")}${inheritedBadge}`
        : valOrMuted(undefined);
    const unsplitErasDisplay = v.eras?.length
      ? esc(v.eras.join(", "))
      : proto?.eras?.length
        ? `${esc(proto.eras.join(", "))}${inheritedBadge}`
        : valOrMuted(undefined);

    const protoRefDisplay = proto
      ? `<button type="button" class="btn-link mono" data-jump-proto="${esc(proto.id)}" title="${esc(t("openInPrototypeCatalog"))}">${esc(proto.id)}</button>`
      : valOrMuted(activeProtoRef);

    const specRows = isUnsplit
      ? [
          kvRow("name", valOrMuted(v.name), "name", false, "vehicle"),
          ...(doc.makerRef ? [kvRow("makerRef", renderMakerBadge(doc.makerRef), "makerRef", false, "vehicle")] : []),
          ...(scaleGaugeFull ? [kvRow(t("scaleAndGauge"), esc(scaleGaugeFull), "scale / gaugeMm", true, "vehicle")] : []),
          kvRow("ean", valOrMuted(v.ean), "ean", true, "vehicle"),
          kvRow("family", valOrMuted(v.family), "family", true, "vehicle"),
          kvRow("setLengthMm", valOrMuted(v.setLengthMm, " mm"), "setLengthMm", true, "vehicle"),
          kvRow("unitCount", valOrMuted(v.unitCount), "unitCount", true, "vehicle"),
          kvRow("category", valOrMuted(v.category), "category", true, "vehicle"),
          ...(activeProtoRef ? [kvRow("prototypeRef", protoRefDisplay, "prototypeRef", true, "vehicle")] : []),
          kvRow("railwayRefs", unsplitRailwaysDisplay, "railwayRefs", false, "vehicle"),
          kvRow("eras", unsplitErasDisplay, "eras", true, "vehicle"),
          kvRow("coupler", valOrMuted(v.coupler), "coupler", true, "vehicle"),
          kvRow("lighting", valOrMuted(formatLighting(v.lighting)), "lighting", false, "vehicle"),
        ].join("")
      : [
          kvRow("name", valOrMuted(v.name), "name", false, "vehicle"),
          ...(doc.makerRef ? [kvRow("makerRef", renderMakerBadge(doc.makerRef), "makerRef", false, "vehicle")] : []),
          ...(scaleGaugeFull ? [kvRow(t("scaleAndGauge"), esc(scaleGaugeFull), "scale / gaugeMm", true, "vehicle")] : []),
          kvRow("ean", valOrMuted(v.ean), "ean", true, "vehicle"),
          kvRow("family", valOrMuted(v.family), "family", true, "vehicle"),
          kvRow("setLengthMm", valOrMuted(v.setLengthMm, " mm"), "setLengthMm", true, "vehicle"),
          kvRow("fixedConsist", valOrMuted(v.fixedConsist), "fixedConsist", true, "vehicle"),
          kvRow("prototypeRef", protoRefDisplay, u0.prototypeRef ? "units[0].prototypeRef" : "prototypeRef", true, "vehicle"),
          kvRow("lengthMm", lengthDisplay, "units[0].lengthMm", true, "vehicle"),
          kvRow("axleFormula", axleDisplay, "units[0].axleFormula", true, "vehicle"),
          kvRow("vmaxKmh", vmaxDisplay, "units[0].vmaxKmh", true, "vehicle"),
          kvRow("railwayRefs", railwaysDisplay, "units[0].railwayRefs", false, "vehicle"),
          kvRow("eras", erasDisplay, "units[0].eras", true, "vehicle"),
          kvRow("minRadiusMm", valOrMuted(u0.minRadiusMm, " mm"), "units[0].minRadiusMm", true, "vehicle"),
          kvRow("coupler", valOrMuted(u0.coupler), "units[0].coupler", true, "vehicle"),
          kvRow("lighting", valOrMuted(formatLighting(u0.lighting)), "units[0].lighting", false, "vehicle"),
          kvRow("digital.decoder", valOrMuted(u0.digital?.decoder), "units[0].digital.decoder", true, "vehicle"),
          kvRow("digital.interface", valOrMuted(u0.digital?.interface), "units[0].digital.interface", true, "vehicle"),
          kvRow("digital.protocols", valOrMuted(u0.digital?.protocols?.length ? u0.digital.protocols.join(", ") : undefined), "units[0].digital.protocols", true, "vehicle"),
          kvRow("digital.sound", valOrMuted(u0.digital?.sound), "units[0].digital.sound", true, "vehicle"),
          ...(u0.digital?.decoderRef
            ? [
                kvRow(
                  "digital.decoderRef",
                  `<button type="button" class="btn-link mono" data-jump-digital="${esc(u0.digital.decoderRef)}">${esc(u0.digital.decoderRef)}</button>`,
                  "units[0].digital.decoderRef",
                  true,
                  "vehicle"
                ),
              ]
            : []),
        ].join("");

    const physicsRows = u0.physics
      ? Object.entries(u0.physics)
          .map(([k, val]) => kvRow(`physics.${k}`, esc(val), `units[0].physics.${k}`, true, "vehicle"))
          .join("")
      : "";

    const complementsRow = v.complements?.length
      ? kvRow("complements", esc(v.complements.join(", ")), "complements", true, "vehicle")
      : "";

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

    const formatExtUrl = (url?: string) =>
      url && /^https?:\/\//.test(url)
        ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>`
        : "—";

    const provRows = [
      kvRow("src", formatSource(doc.sources[v.src]), "src", false, "vehicle"),
      ...(v.certainty ? [kvRow("certainty", certaintyBadge(v.certainty), "certainty", false, "vehicle")] : []),
      ...(v.productUrl ? [kvRow("productUrl", formatExtUrl(v.productUrl), "productUrl", false, "vehicle")] : []),
      ...(v.manualUrl ? [kvRow("manualUrl", formatExtUrl(v.manualUrl), "manualUrl", false, "vehicle")] : []),
    ].join("");

    pane.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(v.id)}</span>
          <h2>${esc(v.name)}</h2>
          <div class="pill-row">
            ${v.ean ? `<span class="pill pill-mono">EAN ${esc(v.ean)}</span>` : ""}
            ${isUnsplit || isSinglePlaceholderSet ? `<span class="pill pill-warn">${esc(t("unsplitSetBadge"))}</span>` : ""}
            ${units.length > 1 ? `<span class="pill">${esc(t("unitCountLabel", { n: units.length }))}</span>` : ""}
            ${v.fixedConsist ? `<span class="pill">FIXED CONSIST</span>` : ""}
            ${certaintyBadge(v.certainty)}
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-vehicle-link">${esc(t("copyLink"))}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-vehicle-json">${esc(t("copyJson"))}</button>
          <button type="button" class="btn btn-sm btn-primary" id="btn-report-vehicle">${esc(t("reportError"))}</button>
        </div>
      </div>

      <div class="svg-box vehicle-preview-box">
        <div class="vehicle-preview-bar">
          <div class="pill-row" id="vehicle-preview-pills"></div>
          <div class="view-toggle" role="group" aria-label="2D / 3D">
            <button type="button" class="view-toggle-btn ${vehiclePreviewMode === "2d" ? "active" : ""}" data-preview-mode="2d">${esc(t("view2dElevation"))}</button>
            <button type="button" class="view-toggle-btn ${vehiclePreviewMode === "3d" ? "active" : ""}" data-preview-mode="3d">${esc(t("view3dModel"))}</button>
          </div>
        </div>
        <div id="vehicle-preview-viewport"></div>
        ${
          isTrain
            ? `<div class="set-nav" role="group" aria-label="${esc(t("setNavLabel"))}">
                <button type="button" class="set-chip" data-set-part="all">${esc(t("wholeSet"))}</button>
                ${setParts
                  .map(
                    (p, i) =>
                      `<button type="button" class="set-chip" data-set-part="${i}" title="${esc(partName(p))}"><strong>${partNumber(p)}</strong>${
                        i > 0 && partName(setParts[i - 1]) === partName(p) ? "" : ` ${esc(partName(p))}`
                      }</button>`
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>

      <div class="section-block">
        <h3>${esc(t("modelSection"))} <span class="pill pill-mono">${esc(scaleGaugePill || doc.scale || "")}</span></h3>
        <table class="kv-table"><tbody>${specRows}</tbody></table>
      </div>

      ${
        proto
          ? (() => {
              const pRow = (label: string, valHtml: string, fieldPath?: string, monoVal = false) => {
                const info = fieldInfoBadge(
                  lookupFieldDesc("prototype", label) ?? lookupFieldDesc("prototype", fieldPath ?? "")
                );
                return `<tr>
                  <th>${esc(label)}${fieldPath ? ` <span class="mono" style="font-weight:400;font-size:11px;opacity:0.75">(${esc(fieldPath)})</span>` : ""}${info}</th>
                  <td><div class="kv-val-wrap"><span class="${monoVal ? "mono" : ""}">${valHtml}</span></div></td>
                </tr>`;
              };
              return `<div class="section-block">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                  <h3 style="margin:0">${esc(t("prototypeSection"))} <span class="pill pill-mono">${esc(proto.id)}</span></h3>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button type="button" class="btn btn-sm" id="btn-open-proto-catalog">${esc(t("openInPrototypeCatalog"))}</button>
                  </div>
                </div>
                <p style="font-size:12px;color:var(--muted);margin:0 0 6px">${esc(t("prototypeOverrideNote"))}</p>
                <table class="kv-table">
                  <tbody>
                    ${pRow("class", esc(proto.class), "class", true)}
                    ${proto.aliases?.length ? pRow("aliases", esc(proto.aliases.join(", ")), "aliases", true) : ""}
                    ${pRow("axleFormula", esc(proto.axleFormula), "axleFormula", true)}
                    ${proto.lengthMm !== undefined ? pRow("lengthMm (1:1)", `${esc(proto.lengthMm)} mm`, "lengthMm", true) : ""}
                    ${proto.vmaxKmh !== undefined ? pRow("vmaxKmh", `${esc(proto.vmaxKmh)} km/h`, "vmaxKmh", true) : ""}
                    ${proto.powerKw !== undefined ? pRow("powerKw", `${esc(proto.powerKw)} kW`, "powerKw", true) : ""}
                    ${proto.weightTonnes !== undefined ? pRow("weightTonnes", `${esc(proto.weightTonnes)} t`, "weightTonnes", true) : ""}
                    ${
                      proto.builtFrom !== undefined
                        ? pRow("builtFrom / builtTo", `${esc(proto.builtFrom)}${proto.builtTo ? `–${esc(proto.builtTo)}` : "–"}`, "builtFrom", true)
                        : ""
                    }
                    ${proto.eras?.length ? pRow("eras", esc(proto.eras.join(", ")), "eras", true) : ""}
                    ${proto.railwayRefs?.length ? pRow("railwayRefs", renderRailwayBadges(proto.railwayRefs, ", "), "railwayRefs") : ""}
                    ${proto.appearance?.bodyStyle ? pRow("appearance.bodyStyle", esc(proto.appearance.bodyStyle), "appearance", true) : ""}
                    ${
                      proto.livery?.label
                        ? pRow(
                            "livery",
                            `<span class="livery-dot" style="background:${esc(proto.livery.body)};margin-right:6px"></span>${esc(proto.livery.label)}`,
                            "livery"
                          )
                        : ""
                    }
                    ${
                      proto.wikidataId
                        ? pRow("wikidataId", `<a href="https://www.wikidata.org/wiki/${esc(proto.wikidataId)}" target="_blank" rel="noopener noreferrer">${esc(proto.wikidataId)}</a>`, "wikidataId", true)
                        : ""
                    }
                    ${proto.note ? pRow("note", esc(proto.note), "note") : ""}
                  </tbody>
                </table>
              </div>`;
            })()
          : ""
      }

      ${
        physicsRows
          ? `<div class="section-block"><h3>${esc(t("physics"))}</h3><table class="kv-table"><tbody>${physicsRows}</tbody></table></div>`
          : ""
      }

      <div class="section-block">
        <h3>${esc(t("units"))}</h3>
        ${
          isUnsplit
            ? `<p style="font-size:13px;color:var(--muted);margin:0">${esc(t("unsplitSetNote"))}</p>`
            : `<table class="data-table">
                <thead><tr><th>#</th><th>Name</th><th>Kind / Category</th><th>Length</th><th>Railways / Eras</th></tr></thead>
                <tbody>${unitRows}</tbody>
              </table>`
        }
      </div>

      ${fnTable}

      ${
        complementsRow
          ? `<div class="section-block"><h3>${esc(t("documents"))}</h3><table class="kv-table"><tbody>${complementsRow}</tbody></table></div>`
          : ""
      }

      <div class="section-block">
        <h3>${esc(t("provenance"))}</h3>
        <table class="kv-table">
          <tbody>${provRows}</tbody>
        </table>
      </div>

      ${rawJsonBlock(v)}
    `;

    // null shows the whole set, a number one of its vehicles
    let shownPart: number | null = isTrain ? null : 0;

    const previewPills = (vis: typeof visual, p: typeof proto, unit?: (typeof units)[number]) => {
      const unitLen = unit?.lengthMm ?? (units.length === 1 ? u0.lengthMm : undefined);
      const showSetLen = (isUnsplit || isSinglePlaceholderSet) && v.setLengthMm !== undefined;
      const axle = unit?.axleFormula ?? p?.axleFormula;
      const protoM = `${(vis.lengthMm / 1000).toFixed(2).replace(".", getLang() === "de" ? "," : ".")} m`;
      return `
      ${scaleGaugePill ? `<span class="pill pill-mono pill-accent">${esc(scaleGaugePill)}</span>` : ""}
      ${unitLen !== undefined ? `<span class="pill pill-mono" title="1:1 ≈ ${esc(protoM)}">LüP ${esc(formatNumberLocale(unitLen))} mm</span>` : showSetLen ? `<span class="pill pill-mono">Set ${esc(formatNumberLocale(v.setLengthMm!))} mm</span>` : ""}
      ${isUnsplit || isSinglePlaceholderSet ? `<span class="pill pill-warn">${esc(t("unsplitSetBadge"))}</span>` : ""}
      <span class="pill ${vis.isPrototypeSpecific ? "pill-accent" : ""}">${esc(
        vis.isPrototypeSpecific ? `${t("prototypeProfileBadge")}: ${p?.class ?? ""}` : t("genericProfileBadge")
      )}</span>
      ${axle ? `<span class="pill pill-mono pill-axle" title="${esc(axle)}">${esc(axle)}</span>` : ""}
      <span class="pill"><span class="livery-dot" style="background:${esc(vis.livery.body)}"></span>${esc(vis.livery.label ?? vis.livery.body)}</span>`;
    };

    const setPills = () => {
      const covered = (list: typeof setParts) => list.reduce((n, p) => n + p.lastUnit - p.firstUnit + 1, 0);
      const specific = covered(setParts.filter((p) => p.visual.isPrototypeSpecific));
      const totalProtoMm = setParts.reduce((s, p) => s + p.visual.lengthMm, 0);
      const setLen = v.setLengthMm ?? (doc.scaleRatio ? Math.round(totalProtoMm / doc.scaleRatio) : undefined);
      const protoM = `${(totalProtoMm / 1000).toFixed(2).replace(".", getLang() === "de" ? "," : ".")} m`;
      return `
        ${scaleGaugePill ? `<span class="pill pill-mono pill-accent">${esc(scaleGaugePill)}</span>` : ""}
        ${setLen !== undefined ? `<span class="pill pill-mono" title="1:1 ≈ ${esc(protoM)}">Set ${esc(formatNumberLocale(setLen))} mm</span>` : ""}
        <span class="pill">${esc(t("unitCountLabel", { n: units.length }))}</span>
        <span class="pill ${specific === units.length ? "pill-accent" : ""}">${esc(
          t("prototypeProfileCount", { n: specific, total: units.length })
        )}</span>`;
    };

    const mountPreview = () => {
      destroyActive3d();
      const vp = document.getElementById("vehicle-preview-viewport");
      const pills = document.getElementById("vehicle-preview-pills");
      if (!vp || !pills) return;
      const part = isTrain && shownPart !== null ? setParts[shownPart] : undefined;
      const shownVisual = part?.visual ?? visual;
      const shownProto = part ? part.prototype : proto;
      const shownUnit = part ? units[part.firstUnit] : isUnsplit ? undefined : u0;
      const showTrain = isTrain && !part;
      pills.innerHTML = showTrain ? setPills() : previewPills(shownVisual, shownProto, shownUnit);
      pane.querySelectorAll<HTMLButtonElement>("[data-set-part]").forEach((b) => {
        const active = b.dataset.setPart === (shownPart === null ? "all" : String(shownPart));
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      if (vehiclePreviewMode === "3d") {
        const handle = mountVehicle3D(vp, showTrain ? setParts.map((p) => p.visual) : shownVisual, {
          autoRotate: t("autoRotate3d"),
          resetView: t("resetView3d"),
          dragHint: t("dragHint3d"),
          webglFallback: t("webglFallback"),
        });
        activeVehicle3dDestroy = handle.destroy;
      } else if (showTrain) {
        renderScrollableElevation(
          vp,
          renderTrainElevationSvg(
            setParts.map((p) => ({ visual: p.visual, badge: partNumber(p), label: `${partNumber(p)}: ${partName(p)}` })),
            { label: v.name }
          )
        );
        vp.querySelectorAll<SVGGElement>("[data-train-part]").forEach((g) => {
          g.addEventListener("click", () => showPart(Number(g.dataset.trainPart)));
        });
      } else {
        renderScrollableElevation(
          vp,
          renderVehicleElevationSvg(shownVisual, {
            label: shownProto ? `${shownProto.class} — ${v.name}` : v.name,
            fallbackSilhouette: shownProto?.silhouette,
          })
        );
      }
    };
    const showPart = (index: number | null) => {
      shownPart = index;
      mountPreview();
    };
    mountPreview();

    pane.querySelectorAll<HTMLButtonElement>("[data-set-part]").forEach((btn) => {
      btn.addEventListener("click", () => showPart(btn.dataset.setPart === "all" ? null : Number(btn.dataset.setPart)));
    });

    pane.querySelectorAll<HTMLButtonElement>("[data-preview-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.previewMode as "2d" | "3d";
        if (next === vehiclePreviewMode) return;
        vehiclePreviewMode = next;
        pane.querySelectorAll<HTMLButtonElement>("[data-preview-mode]").forEach((b) =>
          b.classList.toggle("active", b.dataset.previewMode === next)
        );
        mountPreview();
      });
    });

    document.getElementById("btn-copy-vehicle-link")?.addEventListener("click", (e) => {
      void copyPermalink(e.currentTarget as HTMLButtonElement, "vehicles", v.id);
    });
    document.getElementById("btn-copy-vehicle-json")?.addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(JSON.stringify(v, null, 2));
      (e.currentTarget as HTMLButtonElement).textContent = t("copied");
    });
    if (getActiveTab() === "vehicles") syncUrlHash("vehicles", v.id);

    document.getElementById("btn-report-vehicle")?.addEventListener("click", () => openVehicleReport());
    const jumpToPrototype = (protoId: string) => {
      const target = prototypeMap.get(protoId);
      if (!target) return;
      const targetCatId = target.id.split(":")[0];
      selectedPrototypeId = target.id;
      switchToTab("prototypes");
      if (!searchIndex?.prototypes?.some((x) => x.id === target.id)) {
        void showPrototypeDetail(targetCatId, target.id);
      }
    };
    pane.querySelectorAll<HTMLButtonElement>("[data-jump-proto]").forEach((btn) => {
      btn.addEventListener("click", () => jumpToPrototype(btn.dataset.jumpProto!));
    });
    pane.querySelectorAll<HTMLButtonElement>("[data-jump-article]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedVehicleId = btn.dataset.jumpArticle!;
        renderVehicleList();
        void showVehicleDetail(catalogId, selectedVehicleId).then(() => pane.scrollIntoView());
      });
    });
    pane.querySelectorAll<HTMLButtonElement>("[data-jump-digital]").forEach((btn) => {
      btn.addEventListener("click", () => void jumpToDigitalItem(btn.dataset.jumpDigital!));
    });
    if (proto) {
      document.getElementById("btn-open-proto-catalog")?.addEventListener("click", () => jumpToPrototype(proto.id));
    }
    wireRailwayJumpButtons(pane);
    wireMakerJumpButtons(pane);
  } catch (e) {
    setStatus((e as Error).message);
  }
}

function renderLampDots(lights?: string[]): string {
  if (!lights || lights.length === 0) return "";
  const colorMap: Record<string, string> = {
    red: "#ef4444",
    green: "#22c55e",
    yellow: "#facc15",
    white: "#f8fafc",
    blue: "#3b82f6",
    off: "#334155",
  };
  const dots = lights
    .map((c) => {
      const raw = c.trim();
      const flashing = raw.startsWith("flashing-");
      const base = flashing ? raw.slice("flashing-".length) : raw;
      const cls = flashing ? "lamp-dot lamp-dot-flash" : "lamp-dot";
      return `<span class="${cls}" style="background:${colorMap[base] ?? "#94a3b8"}"></span>`;
    })
    .join("");
  return `<span class="lamp-dots" aria-hidden="true">${dots}</span>`;
}

const SCALE_NOMINAL_GAUGE_MM: Record<string, number> = {
  Z: 6.5,
  N: 9,
  TT: 12,
  H0: 16.5,
  HO: 16.5,
  OO: 16.5,
  S: 22.5,
  "0": 32,
  O: 32,
  "1": 45,
  G: 45,
};

function matchesSignalGauge(scale: string): boolean {
  if (!globalGaugeFilter) return true;
  const g = SCALE_NOMINAL_GAUGE_MM[scale];
  if (g === undefined) return false;
  return matchesGaugeFilter({ scale, gaugeMm: g }, globalGaugeFilter);
}

async function ensureSignalsLoaded(): Promise<void> {
  if (signalsLoaded || !apiIndex) return;
  signalsLoaded = true;
  const protos: SignalSystemTypeRow[] = [];
  const articles: SignalHardwareRow[] = [];

  for (const entry of apiIndex.digital) {
    if (entry.domain !== "SIGNAL_SYSTEM" && entry.domain !== "SIGNAL_HARDWARE") continue;
    const doc = await fetchJson<{
      id: string;
      name: string;
      domain: string;
      sources?: Record<string, SourceEntry>;
      items: Array<Record<string, unknown>>;
    }>(entry.url);

    if (doc.domain === "SIGNAL_SYSTEM") {
      const sys = doc.items[0];
      const sysId = String(sys.id);
      const sysName = String(doc.name ?? sys.name ?? sysId);
      const country = String(sys.country ?? "");
      const era = typeof sys.era === "string" ? sys.era : undefined;
      const types = (sys.signalTypes as Array<{ code: string; name: string; aspects: SignalAspectInput[] }>) ?? [];
      for (const st of types) {
        protos.push({
          key: `${sysId}|${st.code}`,
          catalogId: doc.id,
          systemId: sysId,
          systemName: sysName,
          country,
          era,
          typeCode: st.code,
          typeName: st.name,
          aspects: st.aspects ?? [],
          rawDoc: doc as unknown as Record<string, unknown>,
        });
      }
    } else if (doc.domain === "SIGNAL_HARDWARE") {
      for (const it of doc.items) {
        articles.push({
          id: String(it.id),
          catalogId: doc.id,
          article: String(it.article ?? ""),
          name: String(it.name ?? ""),
          maker:
            typeof it.makerRef === "string"
              ? getMakerShortName(it.makerRef)
              : typeof it.maker === "string"
                ? it.maker
                : undefined,
          makerRef: typeof it.makerRef === "string" ? it.makerRef : undefined,
          scale: String(it.scale ?? ""),
          signalSystemRef: String(it.signalSystemRef ?? ""),
          signalTypeCode: String(it.signalTypeCode ?? ""),
          supportedAspects: Array.isArray(it.supportedAspects) ? it.supportedAspects.map(String) : [],
          construction: typeof it.construction === "string" ? it.construction : undefined,
          mastType: typeof it.mastType === "string" ? it.mastType : undefined,
          controlMethod: String(it.controlMethod ?? ""),
          recommendedDecoderRef: typeof it.recommendedDecoderRef === "string" ? it.recommendedDecoderRef : undefined,
          protocols: Array.isArray(it.protocols) ? it.protocols.map(String) : undefined,
          dccAddresses: typeof it.dccAddresses === "number" ? it.dccAddresses : undefined,
          heightMm: typeof it.heightMm === "number" ? it.heightMm : undefined,
          certainty: typeof it.certainty === "string" ? it.certainty : undefined,
          src: typeof it.src === "string" ? it.src : undefined,
          sourceEntry: typeof it.src === "string" && doc.sources ? doc.sources[it.src] : undefined,
          productUrl: typeof it.productUrl === "string" ? it.productUrl : undefined,
          manualUrl: typeof it.manualUrl === "string" ? it.manualUrl : undefined,
          rawItem: it,
        });
      }
    }
  }

  signalProtoRows = protos;
  signalArticleRows = articles;
  populateSignalFilters();
}

function populateSignalFilters(): void {
  const prevCountry = (document.getElementById("signal-country-filter") as HTMLSelectElement | null)?.value ?? "";
  const prevSystem = (document.getElementById("signal-system-filter") as HTMLSelectElement | null)?.value ?? "";
  const prevConstruction = (document.getElementById("signal-construction-filter") as HTMLSelectElement | null)?.value ?? "";

  fillSelect(
    "signal-country-filter",
    t("allCountries"),
    uniqueSorted(signalProtoRows.map((p) => p.country)).map((c) => ({ value: c, label: c }))
  );
  const sysMap = new Map<string, string>();
  for (const p of signalProtoRows) {
    if (!sysMap.has(p.systemId)) sysMap.set(p.systemId, p.systemName);
  }
  fillSelect(
    "signal-system-filter",
    t("allSignalSystems"),
    [...sysMap.entries()]
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([id, name]) => ({ value: id, label: name }))
  );
  fillSelect(
    "signal-construction-filter",
    t("allConstructions"),
    uniqueSorted(signalArticleRows.map((a) => a.construction)).map((c) => ({ value: c, label: c }))
  );

  if (signalFiltersPopulated) {
    const cSel = document.getElementById("signal-country-filter") as HTMLSelectElement | null;
    const sSel = document.getElementById("signal-system-filter") as HTMLSelectElement | null;
    const kSel = document.getElementById("signal-construction-filter") as HTMLSelectElement | null;
    if (cSel) cSel.value = prevCountry;
    if (sSel) sSel.value = prevSystem;
    if (kSel) kSel.value = prevConstruction;
  }
  signalFiltersPopulated = true;
}

function renderSignalList(): void {
  const listEl = document.getElementById("signal-list");
  const countEl = document.getElementById("signal-count");
  if (!listEl || !countEl) return;

  const q = ((document.getElementById("signal-search") as HTMLInputElement | null)?.value ?? "").trim().toLowerCase();
  const country = (document.getElementById("signal-country-filter") as HTMLSelectElement | null)?.value ?? "";
  const sysFilter = (document.getElementById("signal-system-filter") as HTMLSelectElement | null)?.value ?? "";
  const construction = (document.getElementById("signal-construction-filter") as HTMLSelectElement | null)?.value ?? "";

  document.querySelectorAll<HTMLButtonElement>("[data-signal-mode]").forEach((b) => {
    b.classList.toggle("active", b.dataset.signalMode === signalSubMode);
  });

  if (signalSubMode === "prototypes") {
    const matches = signalProtoRows.filter((p) => {
      if (country && p.country !== country) return false;
      if (sysFilter && p.systemId !== sysFilter) return false;
      if (construction && !signalArticleRows.some((a) => a.signalSystemRef === p.systemId && a.signalTypeCode === p.typeCode && a.construction === construction)) {
        return false;
      }
      if (!q) return true;
      return (
        p.systemName.toLowerCase().includes(q) ||
        p.typeName.toLowerCase().includes(q) ||
        p.typeCode.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.aspects.some((a) => a.code.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))
      );
    });
    countEl.textContent = String(matches.length);
    if (!matches.some((m) => m.key === selectedSignalProtoKey)) {
      selectedSignalProtoKey = matches[0]?.key ?? null;
      selectedSignalAspectIdx = 0;
    }
    if (matches.length === 0) {
      listEl.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
      return;
    }
    listEl.innerHTML = matches
      .map((p) => {
        const artCount = signalArticleRows.filter(
          (a) => a.signalSystemRef === p.systemId && a.signalTypeCode === p.typeCode && matchesSignalGauge(a.scale)
        ).length;
        const active = p.key === selectedSignalProtoKey ? " selected" : "";
        return `<button type="button" class="list-item${active}" role="option" data-sig-proto="${esc(p.key)}">
          <div class="list-item-top">
            <span class="mono list-id">${esc(p.systemId)}</span>
            <span class="pill pill-mono">${esc(p.country)}</span>
          </div>
          <div class="list-name">${esc(p.systemName)} · ${esc(p.typeName)}</div>
          <div class="list-meta">
            <span>${esc(p.typeCode)}</span>
            <span>${p.aspects.length} ${esc(t("signalAspects"))}</span>
            <span>${artCount} Artikel</span>
          </div>
        </button>`;
      })
      .join("");
    listEl.querySelectorAll<HTMLButtonElement>("[data-sig-proto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedSignalProtoKey = btn.dataset.sigProto!;
        selectedSignalAspectIdx = 0;
        renderSignalList();
        showSignalDetail();
      });
    });
  } else {
    const matches = signalArticleRows.filter((a) => {
      if (!matchesSignalGauge(a.scale)) return false;
      if (sysFilter && a.signalSystemRef !== sysFilter) return false;
      if (construction && a.construction !== construction) return false;
      if (country) {
        const p = signalProtoRows.find((r) => r.systemId === a.signalSystemRef);
        if (!p || p.country !== country) return false;
      }
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.article.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        (a.maker ?? "").toLowerCase().includes(q) ||
        a.signalSystemRef.toLowerCase().includes(q) ||
        a.supportedAspects.some((s) => s.toLowerCase().includes(q))
      );
    });
    countEl.textContent = String(matches.length);
    if (!matches.some((m) => m.id === selectedSignalArticleId)) {
      selectedSignalArticleId = matches[0]?.id ?? null;
      selectedSignalAspectIdx = 0;
    }
    if (matches.length === 0) {
      listEl.innerHTML = `<div class="empty-state">${esc(globalGaugeFilter ? emptyGaugeMessage() : t("noResults"))}</div>`;
      return;
    }
    listEl.innerHTML = matches
      .map((a) => {
        const active = a.id === selectedSignalArticleId ? " selected" : "";
        return `<button type="button" class="list-item${active}" role="option" data-sig-art="${esc(a.id)}">
          <div class="list-item-top">
            <span class="mono list-id">${esc(a.id)}</span>
            <span class="pill pill-mono">${esc(a.scale)}</span>
          </div>
          <div class="list-name">${esc(a.name)}</div>
          <div class="list-meta">
            <span>${esc(a.maker ?? "")}</span>
            <span>${esc(a.construction ?? "")}</span>
            <span>${esc(a.supportedAspects.join(", "))}</span>
          </div>
        </button>`;
      })
      .join("");
    listEl.querySelectorAll<HTMLButtonElement>("[data-sig-art]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedSignalArticleId = btn.dataset.sigArt!;
        selectedSignalAspectIdx = 0;
        renderSignalList();
        showSignalDetail();
      });
    });
  }
}

function showSignalDetail(): void {
  const pane = document.getElementById("signal-detail");
  if (!pane) return;

  if (signalSubMode === "prototypes") {
    const row = signalProtoRows.find((r) => r.key === selectedSignalProtoKey);
    if (!row) {
      pane.innerHTML = `<div class="empty-state">${esc(t("selectItem"))}</div>`;
      return;
    }
    const idx = Math.max(0, Math.min(selectedSignalAspectIdx, Math.max(0, row.aspects.length - 1)));
    const activeAspect = row.aspects[idx];
    const matchingArticles = signalArticleRows.filter(
      (a) => a.signalSystemRef === row.systemId && a.signalTypeCode === row.typeCode && matchesSignalGauge(a.scale)
    );
    const previewSvg = activeAspect
      ? renderSignalSvg({
          signalSystemRef: row.systemId,
          construction: row.typeCode === "SHUNT" ? "DWARF" : "LIGHT",
          signalTypeCode: row.typeCode,
          aspect: activeAspect,
          allAspects: row.aspects,
        })
      : "";

    pane.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(row.systemId)}</span>
          <span class="pill pill-mono">${esc(row.country)}</span>
          ${row.era ? `<span class="pill pill-mono">Ep. ${esc(row.era)}</span>` : ""}
          <span class="pill pill-mono">${esc(row.typeCode)}</span>
          <h2>${esc(row.systemName)} · ${esc(row.typeName)}</h2>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-signal-proto-link">${esc(t("copyLink"))}</button>
          <button type="button" class="btn btn-sm" id="btn-report-signal-proto">${esc(t("reportError"))}</button>
        </div>
      </div>
      <div class="signal-detail-top">
        <div class="signal-preview-wrap">
          <div id="signal-svg-host">${previewSvg}</div>
          <div class="signal-preview-hint">${esc(t("signalPreviewHint"))}</div>
        </div>
        <div>
          <h3 style="margin-top:0">${esc(t("signalAspects"))}</h3>
          <table class="data-table">
            <thead><tr><th>Signal</th><th>Code</th><th>Name</th><th>Meaning</th><th>km/h</th></tr></thead>
            <tbody>
              ${row.aspects
                .map(
                  (a, i) => `<tr class="signal-aspect-row${i === idx ? " active" : ""}" data-aspect-idx="${i}">
                    <td>${renderLampDots(a.lights)}</td>
                    <td class="mono"><strong>${esc(a.code)}</strong></td>
                    <td>${esc(a.name)}</td>
                    <td class="mono">${esc(a.meaning)}</td>
                    <td class="mono">${a.speedLimitKmh !== undefined ? a.speedLimitKmh : "—"}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
      <div class="section-block">
        <h3>${esc(t("matchingSignalArticles"))} (${matchingArticles.length})</h3>
        ${
          matchingArticles.length > 0
            ? `<table class="data-table">
                <thead><tr><th>ID</th><th>Maker</th><th>Scale</th><th>Name</th><th>Bauart</th><th>Begriffe</th><th>Ansteuerung</th></tr></thead>
                <tbody>
                  ${matchingArticles
                    .map(
                      (a) => `<tr>
                        <td><button type="button" class="btn-link mono" data-jump-sig-art="${esc(a.id)}">${esc(a.id)}</button></td>
                        <td>${renderMakerBadge(a.makerRef, a.maker)}</td>
                        <td class="mono">${esc(a.scale)}</td>
                        <td>${esc(a.name)}</td>
                        <td class="mono">${esc(a.construction ?? "—")}</td>
                        <td class="mono">${esc(a.supportedAspects.join(", "))}</td>
                        <td class="mono">${esc(a.controlMethod)}</td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>`
            : `<p class="muted">${esc(t("noMatchingSignalArticles"))}</p>`
        }
      </div>
      ${rawJsonBlock(row.rawDoc)}
    `;

    pane.querySelectorAll<HTMLTableRowElement>("[data-aspect-idx]").forEach((tr) => {
      tr.addEventListener("click", () => {
        selectedSignalAspectIdx = Number(tr.dataset.aspectIdx);
        const asp = row.aspects[selectedSignalAspectIdx];
        if (!asp) return;
        pane.querySelectorAll(".signal-aspect-row").forEach((r, i) => r.classList.toggle("active", i === selectedSignalAspectIdx));
        const host = document.getElementById("signal-svg-host");
        if (host) {
          host.innerHTML = renderSignalSvg({
            signalSystemRef: row.systemId,
            construction: row.typeCode === "SHUNT" ? "DWARF" : "LIGHT",
            signalTypeCode: row.typeCode,
            aspect: asp,
            allAspects: row.aspects,
          });
        }
      });
    });
    pane.querySelectorAll<HTMLButtonElement>("[data-jump-sig-art]").forEach((btn) => {
      btn.addEventListener("click", () => {
        signalSubMode = "articles";
        selectedSignalArticleId = btn.dataset.jumpSigArt!;
        selectedSignalAspectIdx = 0;
        renderSignalList();
        showSignalDetail();
      });
    });
    document.getElementById("btn-copy-signal-proto-link")?.addEventListener("click", (e) => {
      void copyPermalink(e.currentTarget as HTMLButtonElement, "signals", row.key);
    });
    wireMakerJumpButtons(pane);
    if (getActiveTab() === "signals") syncUrlHash("signals", row.key);
    document.getElementById("btn-report-signal-proto")?.addEventListener("click", () => {
      openReportModal({
        mode: "correction",
        domain: "signal",
        catalog: row.catalogId,
        article: row.systemId,
        itemId: row.systemId,
        itemName: `${row.systemName} · ${row.typeName}`,
        values: {
          signalSystemRef: row.systemId,
          signalTypeCode: row.typeCode,
          name: row.typeName,
          supportedAspects: row.aspects.map((a) => a.code).join(", "),
        },
      });
    });
  } else {
    const art = signalArticleRows.find((a) => a.id === selectedSignalArticleId);
    if (!art) {
      pane.innerHTML = `<div class="empty-state">${esc(globalGaugeFilter ? emptyGaugeMessage() : t("selectItem"))}</div>`;
      return;
    }
    const protoRow = signalProtoRows.find(
      (r) => r.systemId === art.signalSystemRef && r.typeCode === art.signalTypeCode
    );
    const articleAspects: SignalAspectInput[] = art.supportedAspects.map((code) => {
      const found = protoRow?.aspects.find((a) => a.code === code);
      return found ?? { code, name: code, meaning: "OTHER" };
    });
    const idx = Math.max(0, Math.min(selectedSignalAspectIdx, Math.max(0, articleAspects.length - 1)));
    const activeAspect = articleAspects[idx];
    const previewSvg = activeAspect
      ? renderSignalSvg({
          signalSystemRef: art.signalSystemRef,
          construction: art.construction,
          mastType: art.mastType,
          signalTypeCode: art.signalTypeCode,
          aspect: activeAspect,
          allAspects: articleAspects,
        })
      : "";

    pane.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(art.id)}</span>
          <span class="pill pill-mono">${esc(art.scale)}</span>
          ${art.construction ? `<span class="pill pill-mono">${esc(art.construction)}</span>` : ""}
          ${certaintyBadge(art.certainty)}
          <h2>${esc(art.name)}</h2>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-signal-art-link">${esc(t("copyLink"))}</button>
          <button type="button" class="btn btn-sm" id="btn-report-signal-art">${esc(t("reportError"))}</button>
        </div>
      </div>
      <div class="signal-detail-top">
        <div class="signal-preview-wrap">
          <div id="signal-svg-host">${previewSvg}</div>
          <div class="signal-preview-hint">${esc(t("signalPreviewHint"))}</div>
          <div class="signal-aspect-pills">
            ${articleAspects
              .map(
                (a, i) => `<button type="button" class="btn btn-sm${i === idx ? " btn-primary" : ""}" data-aspect-btn="${i}">${esc(a.code)}</button>`
              )
              .join("")}
          </div>
        </div>
        <div>
          <table class="kv-table">
            <tbody>
              <tr><th>Hersteller</th><td>${art.makerRef ? renderMakerBadge(art.makerRef, art.maker) : esc(art.maker ?? "—")}</td></tr>
              <tr><th>Artikel</th><td class="mono">${esc(art.article)}</td></tr>
              <tr><th>Maßstab</th><td class="mono">${esc(art.scale)}</td></tr>
              <tr><th>Signalsystem</th><td>${
                protoRow
                  ? `<button type="button" class="btn-link mono" id="btn-jump-sig-proto">${esc(art.signalSystemRef)} · ${esc(art.signalTypeCode)}</button>`
                  : `<span class="mono">${esc(art.signalSystemRef)} · ${esc(art.signalTypeCode)}</span>`
              }</td></tr>
              <tr><th>Bauart / Mast</th><td class="mono">${esc(art.construction ?? "—")} / ${esc(art.mastType ?? "—")}</td></tr>
              <tr><th>Ansteuerung</th><td class="mono">${esc(art.controlMethod)}</td></tr>
              ${art.protocols?.length ? `<tr><th>Protokolle</th><td class="mono">${esc(art.protocols.join(", "))}</td></tr>` : ""}
              ${art.dccAddresses !== undefined ? `<tr><th>Adressbedarf</th><td class="mono">${art.dccAddresses}</td></tr>` : ""}
              ${art.heightMm !== undefined ? `<tr><th>Masthöhe</th><td class="mono">${art.heightMm} mm</td></tr>` : ""}
              ${
                art.recommendedDecoderRef
                  ? `<tr><th>Empf. Decoder</th><td><button type="button" class="btn-link mono" id="btn-jump-sig-decoder">${esc(art.recommendedDecoderRef)}</button></td></tr>`
                  : ""
              }
              ${art.sourceEntry ? `<tr><th>Quelle</th><td>${formatSource(art.sourceEntry)}</td></tr>` : ""}
              ${
                art.productUrl && /^https?:\/\//.test(art.productUrl)
                  ? `<tr><th>Produktseite</th><td><a href="${esc(art.productUrl)}" target="_blank" rel="noopener noreferrer">${esc(art.productUrl)}</a></td></tr>`
                  : ""
              }
              ${
                art.manualUrl && /^https?:\/\//.test(art.manualUrl)
                  ? `<tr><th>Anleitung</th><td><a href="${esc(art.manualUrl)}" target="_blank" rel="noopener noreferrer">${esc(art.manualUrl)}</a></td></tr>`
                  : ""
              }
            </tbody>
          </table>
          <div style="margin-top:12px">
            <strong>${esc(t("signalAspects"))}:</strong>
            <table class="data-table" style="margin-top:6px">
              <thead><tr><th>Signal</th><th>Code</th><th>Name</th></tr></thead>
              <tbody>
                ${articleAspects
                  .map(
                    (a, i) => `<tr class="signal-aspect-row${i === idx ? " active" : ""}" data-aspect-idx="${i}">
                      <td>${renderLampDots(a.lights)}</td>
                      <td class="mono"><strong>${esc(a.code)}</strong></td>
                      <td>${esc(a.name)}</td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      ${rawJsonBlock(art.rawItem)}
    `;

    const selectAspect = (nextIdx: number) => {
      selectedSignalAspectIdx = nextIdx;
      const asp = articleAspects[selectedSignalAspectIdx];
      if (!asp) return;
      const host = document.getElementById("signal-svg-host");
      if (host) {
        host.innerHTML = renderSignalSvg({
          signalSystemRef: art.signalSystemRef,
          construction: art.construction,
          mastType: art.mastType,
          signalTypeCode: art.signalTypeCode,
          aspect: asp,
          allAspects: articleAspects,
        });
      }
      pane.querySelectorAll<HTMLButtonElement>("[data-aspect-btn]").forEach((b, i) => {
        b.classList.toggle("btn-primary", i === selectedSignalAspectIdx);
      });
      pane.querySelectorAll<HTMLTableRowElement>("[data-aspect-idx]").forEach((r, i) => {
        r.classList.toggle("active", i === selectedSignalAspectIdx);
      });
    };
    pane.querySelectorAll<HTMLButtonElement>("[data-aspect-btn]").forEach((b) => {
      b.addEventListener("click", () => selectAspect(Number(b.dataset.aspectBtn)));
    });
    pane.querySelectorAll<HTMLTableRowElement>("[data-aspect-idx]").forEach((r) => {
      r.addEventListener("click", () => selectAspect(Number(r.dataset.aspectIdx)));
    });
    document.getElementById("btn-jump-sig-decoder")?.addEventListener("click", () => {
      if (art.recommendedDecoderRef) void jumpToDigitalItem(art.recommendedDecoderRef);
    });
    document.getElementById("btn-jump-sig-proto")?.addEventListener("click", () => {
      if (!protoRow) return;
      signalSubMode = "prototypes";
      selectedSignalProtoKey = protoRow.key;
      selectedSignalAspectIdx = 0;
      renderSignalList();
      showSignalDetail();
    });
    document.getElementById("btn-copy-signal-art-link")?.addEventListener("click", (e) => {
      void copyPermalink(e.currentTarget as HTMLButtonElement, "signals", art.id);
    });
    wireMakerJumpButtons(pane);
    if (getActiveTab() === "signals") syncUrlHash("signals", art.id);
    document.getElementById("btn-report-signal-art")?.addEventListener("click", () => {
      openReportModal({
        mode: "correction",
        domain: "signal",
        catalog: art.catalogId,
        article: art.article,
        itemId: art.id,
        itemName: art.name,
        values: {
          maker: art.maker ?? "",
          scale: art.scale ?? "",
          article: art.article,
          name: art.name,
          signalSystemRef: art.signalSystemRef,
          signalTypeCode: art.signalTypeCode,
          supportedAspects: art.supportedAspects.join(", "),
          construction: art.construction ?? "",
          mastType: art.mastType ?? "",
          controlMethod: art.controlMethod ?? "",
          heightMm: art.heightMm !== undefined ? String(art.heightMm) : "",
          recommendedDecoderRef: art.recommendedDecoderRef ?? "",
          productUrl: art.productUrl ?? "",
          manualUrl: art.manualUrl ?? "",
        },
      });
    });
  }
}

async function loadSignalsTab(): Promise<void> {
  await ensureSignalsLoaded();
  renderSignalList();
  showSignalDetail();
}

const DIGITAL_CAT_OPTIONS: Array<{ key: string; i18n: string }> = [
  { key: "COMMAND_STATION", i18n: "digitalCommandStations" },
  { key: "BOOSTER", i18n: "digitalBoosters" },
  { key: "FEEDBACK", i18n: "digitalFeedback" },
  { key: "DECODER", i18n: "digitalLocoDecoders" },
  { key: "ACCESSORY_DECODER", i18n: "digitalAccessoryDecoders" },
  { key: "TURNOUT_DRIVE", i18n: "digitalTurnoutDrives" },
  { key: "REVERSE_LOOP", i18n: "digitalReverseLoops" },
  { key: "ALL", i18n: "digitalAll" },
];

const DIGITAL_DOMAIN_ORDER: Record<string, number> = {
  COMMAND_STATION: 0,
  BOOSTER: 1,
  FEEDBACK: 2,
  DECODER: 3,
  ACCESSORY_DECODER: 4,
  TURNOUT_DRIVE: 5,
  REVERSE_LOOP: 6,
};

function renderDigitalLinks(it: Record<string, unknown>): string {
  const parts: string[] = [];
  const pUrl = typeof it.productUrl === "string" && /^https?:\/\//.test(it.productUrl) ? it.productUrl : undefined;
  const mUrl = typeof it.manualUrl === "string" && /^https?:\/\//.test(it.manualUrl) ? it.manualUrl : undefined;
  if (pUrl) {
    parts.push(`<a href="${esc(pUrl)}" target="_blank" rel="noopener noreferrer">Produkt</a>`);
  }
  if (mUrl) {
    parts.push(`<a href="${esc(mUrl)}" target="_blank" rel="noopener noreferrer">Anleitung</a>`);
  }
  return parts.length > 0 ? parts.join(" · ") : "—";
}

type CvRow = {
  cv: number;
  bank?: { cv31?: number; cv32?: number };
  name: string;
  description?: string;
  defaultValue?: number;
  min?: number;
  max?: number;
  readOnly?: boolean;
  bitmask?: Array<{ bit: number; name: string; description?: string }>;
};

function renderCvTable(cvs: CvRow[]): string {
  return `<table class="data-table">
    <thead><tr><th>CV</th><th>Name</th><th>Default</th><th>Range</th><th>Description / Bits</th></tr></thead>
    <tbody>
      ${cvs
        .map((cv) => {
          const bankTag =
            cv.bank && (cv.bank.cv31 !== undefined || cv.bank.cv32 !== undefined)
              ? `<div class="muted" style="font-size:11px">Bank ${cv.bank.cv31 ?? "—"}/${cv.bank.cv32 ?? "—"}</div>`
              : "";
          return `<tr>
            <td class="mono"><strong>CV${cv.cv}</strong>${bankTag}</td>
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
          </tr>`;
        })
        .join("")}
    </tbody>
  </table>`;
}

let pendingDigitalHighlightId: string | null = null;

async function jumpToDigitalItem(itemId: string): Promise<void> {
  if (!digitalLoaded) {
    await loadDigitalTab();
  }
  const doc = digitalDocsCache.find((d) => d.items.some((it) => String(it.id) === itemId));
  if (doc) {
    digitalCategory = doc.domain;
  }
  const searchEl = document.getElementById("digital-search") as HTMLInputElement | null;
  if (searchEl) searchEl.value = "";
  pendingDigitalHighlightId = itemId;
  switchToTab("digital");
  renderDigitalTab();
  syncUrlHash("digital", itemId);
  const row = document.querySelector<HTMLElement>(`[data-digital-id="${CSS.escape(itemId)}"]`);
  if (row) {
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row.style.outline = "2px solid var(--accent, #2563eb)";
    row.style.background = "rgba(37, 99, 235, 0.08)";
    window.setTimeout(() => {
      row.style.outline = "";
      row.style.background = "";
    }, 2400);
  }
  pendingDigitalHighlightId = null;
}

function renderDigitalTab(): void {
  const host = document.getElementById("digital-content")!;
  const catBar = document.getElementById("digital-category-bar");
  const countEl = document.getElementById("digital-count");
  const q = ((document.getElementById("digital-search") as HTMLInputElement | null)?.value ?? "").trim().toLowerCase();

  if (catBar) {
    catBar.innerHTML = DIGITAL_CAT_OPTIONS.map((opt) => {
      const cnt = digitalDocsCache
        .filter((d) => opt.key === "ALL" || d.domain === opt.key)
        .reduce((s, d) => s + d.items.length, 0);
      return `<button type="button" class="digital-cat-pill${digitalCategory === opt.key ? " active" : ""}" data-digital-cat="${opt.key}">${esc(t(opt.i18n))} (${cnt})</button>`;
    }).join("");
    catBar.querySelectorAll<HTMLButtonElement>("[data-digital-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        digitalCategory = btn.dataset.digitalCat!;
        renderDigitalTab();
      });
    });
  }

  const cards: string[] = [];
  let totalVisible = 0;

  const filteredDocs = digitalDocsCache
    .filter((d) => digitalCategory === "ALL" || d.domain === digitalCategory)
    .sort((a, b) => {
      const oa = DIGITAL_DOMAIN_ORDER[a.domain] ?? 99;
      const ob = DIGITAL_DOMAIN_ORDER[b.domain] ?? 99;
      if (oa !== ob) return oa - ob;
      return a.id.localeCompare(b.id);
    });

  for (const doc of filteredDocs) {
    const items = q
      ? doc.items.filter((it) => JSON.stringify(it).toLowerCase().includes(q))
      : doc.items;
    if (items.length === 0) continue;
    totalVisible += items.length;

    if (doc.domain === "COMMAND_STATION") {
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
          </div>
          <table class="data-table">
            <thead><tr><th>ID</th><th>Maker</th><th>Name</th><th>Track Protocols</th><th>Feedback Buses</th><th>Host Protocols</th><th>Max Current</th><th>Links</th><th>Certainty</th><th></th></tr></thead>
            <tbody>
              ${items
                .map((it) => {
                  const tp = Array.isArray(it.trackProtocols) ? it.trackProtocols.join(", ") : "";
                  const fb = Array.isArray(it.feedbackBuses) ? it.feedbackBuses.join(", ") : "";
                  const hp = Array.isArray(it.hostProtocols) && it.hostProtocols.length > 0 ? it.hostProtocols.join(", ") : "—";
                  const cur = typeof it.maxCurrentMa === "number" ? `${(it.maxCurrentMa / 1000).toFixed(1)} A` : "—";
                  return `<tr data-digital-id="${esc(it.id)}">
                    <td class="mono">${esc(it.id)}</td>
                    <td>${renderMakerBadge(typeof it.makerRef === "string" ? it.makerRef : undefined, typeof it.maker === "string" ? it.maker : undefined)}</td>
                    <td>${esc(it.name)}</td>
                    <td class="mono">${esc(tp)}</td>
                    <td class="mono">${esc(fb)}</td>
                    <td class="mono">${esc(hp)}</td>
                    <td class="mono">${esc(cur)}</td>
                    <td style="white-space:nowrap">${renderDigitalLinks(it)}</td>
                    <td>${certaintyBadge(it.certainty as string | undefined)}</td>
                    <td style="white-space:nowrap"><button type="button" class="btn btn-xs" data-report-digital-item="${esc(doc.id)}|${esc(it.id)}">${esc(t("reportRowShort"))}</button></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
          ${rawJsonBlock(doc)}
        </div>
      `);
    } else if (doc.domain === "BOOSTER") {
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
          </div>
          <table class="data-table">
            <thead><tr><th>ID</th><th>Maker</th><th>Name</th><th>Bus</th><th>Track Protocols</th><th>Max Current</th><th>RailCom</th><th>Voltage</th><th>Links</th><th>Certainty</th><th></th></tr></thead>
            <tbody>
              ${items
                .map((it) => {
                  const tp = Array.isArray(it.trackProtocols) ? it.trackProtocols.join(", ") : "";
                  const cur = typeof it.maxCurrentMa === "number" ? `${(it.maxCurrentMa / 1000).toFixed(1)} A` : "—";
                  const vr = it.voltageRangeV as { min: number; max: number } | undefined;
                  const vStr = vr ? `${vr.min}–${vr.max} V` : "—";
                  const rc = it.railComCutout === true ? "Yes" : it.railComCutout === false ? "No" : "—";
                  return `<tr data-digital-id="${esc(it.id)}">
                    <td class="mono">${esc(it.id)}</td>
                    <td>${renderMakerBadge(typeof it.makerRef === "string" ? it.makerRef : undefined, typeof it.maker === "string" ? it.maker : undefined)}</td>
                    <td>${esc(it.name)}</td>
                    <td class="mono">${esc(it.boosterBus ?? "—")}</td>
                    <td class="mono">${esc(tp)}</td>
                    <td class="mono">${esc(cur)}</td>
                    <td>${esc(rc)}</td>
                    <td class="mono">${esc(vStr)}</td>
                    <td style="white-space:nowrap">${renderDigitalLinks(it)}</td>
                    <td>${certaintyBadge(it.certainty as string | undefined)}</td>
                    <td style="white-space:nowrap"><button type="button" class="btn btn-xs" data-report-digital-item="${esc(doc.id)}|${esc(it.id)}">${esc(t("reportRowShort"))}</button></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
          ${rawJsonBlock(doc)}
        </div>
      `);
    } else if (doc.domain === "DECODER" || doc.domain === "ACCESSORY_DECODER") {
      const dec = items[0];
      const singleCvs = (dec?.cvs as CvRow[] | undefined) ?? [];
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
          </div>
          ${
            items.length > 1 || singleCvs.length === 0
              ? `<table class="data-table" style="margin-bottom:12px">
                  <thead><tr><th>ID</th><th>Maker</th><th>Name</th><th>Category</th><th>Interface</th><th>Protocols</th><th>Max I</th><th>Outputs</th><th>CVs</th><th>Links</th><th>Certainty</th><th></th></tr></thead>
                  <tbody>
                    ${items
                      .map((it) => {
                        const pr = Array.isArray(it.protocols) ? it.protocols.join(", ") : "";
                        const cur = typeof it.maxMotorCurrentMa === "number" ? `${it.maxMotorCurrentMa} mA` : "—";
                        const itemCvs = (it.cvs as CvRow[] | undefined) ?? [];
                        const isOpen = pendingDigitalHighlightId === String(it.id);
                        const cvToggle =
                          itemCvs.length > 0
                            ? `<details${isOpen ? " open" : ""}><summary class="btn-link mono" style="cursor:pointer">CVs (${itemCvs.length})</summary><div style="margin-top:8px;min-width:440px">${renderCvTable(itemCvs)}</div></details>`
                            : "—";
                        return `<tr data-digital-id="${esc(it.id)}">
                          <td class="mono">${esc(it.id)}</td>
                          <td>${renderMakerBadge(typeof it.makerRef === "string" ? it.makerRef : undefined, typeof it.maker === "string" ? it.maker : undefined)}</td>
                          <td>${esc(it.name)}</td>
                          <td class="mono">${esc(it.category ?? "")}</td>
                          <td class="mono">${esc(it.interface ?? "—")}</td>
                          <td class="mono">${esc(pr)}</td>
                          <td class="mono">${esc(cur)}</td>
                          <td class="mono">${esc(it.auxOutputs ?? "—")}</td>
                          <td>${cvToggle}</td>
                          <td style="white-space:nowrap">${renderDigitalLinks(it)}</td>
                          <td>${certaintyBadge(it.certainty as string | undefined)}</td>
                          <td style="white-space:nowrap"><button type="button" class="btn btn-xs" data-report-digital-item="${esc(doc.id)}|${esc(it.id)}">${esc(t("reportRowShort"))}</button></td>
                        </tr>`;
                      })
                      .join("")}
                  </tbody>
                </table>`
              : `<div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button type="button" class="btn btn-xs" data-report-digital-item="${esc(doc.id)}|${esc(dec.id)}">${esc(t("reportRowShort"))}</button></div>`
          }
          ${singleCvs.length > 0 && items.length === 1 ? renderCvTable(singleCvs) : ""}
          ${rawJsonBlock(doc)}
        </div>
      `);
    } else if (doc.domain === "TURNOUT_DRIVE") {
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
          </div>
          <table class="data-table">
            <thead><tr><th>ID</th><th>Maker</th><th>Name</th><th>Type</th><th>Mounting</th><th>Frog / End</th><th>Compatible Systems</th><th>Decoder</th><th>Links</th><th>Certainty</th><th></th></tr></thead>
            <tbody>
              ${items
                .map((it) => {
                  const frogEnd = [
                    it.frogPolarization === true ? "Polar" : "",
                    it.endSwitch === true ? "Endsch." : "",
                    typeof it.feedbackContacts === "number" && it.feedbackContacts > 0 ? `${it.feedbackContacts}×SPDT` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  const sysList = Array.isArray(it.compatibleTrackSystems)
                    ? it.compatibleTrackSystems
                        .map((s) => `<button type="button" class="btn-link mono" data-jump-track-sys="${esc(s)}" style="margin-right:4px;font-size:11.5px">${esc(s)}</button>`)
                        .join("")
                    : "";
                  const compatHtml = `${sysList}${it.universal === true ? `<span class="pill pill-ok" style="font-size:10.5px">Universal</span>` : ""}` || "—";
                  const decHtml =
                    it.integratedDecoder === true
                      ? `<span class="pill pill-accent" style="font-size:10.5px">Integriert${Array.isArray(it.protocols) ? ` (${esc(it.protocols.join(", "))})` : ""}</span>`
                      : typeof it.recommendedDecoderRef === "string"
                        ? `<button type="button" class="btn-link mono" data-jump-digital="${esc(it.recommendedDecoderRef)}">${esc(it.recommendedDecoderRef)}</button>`
                        : "—";
                  return `<tr data-digital-id="${esc(it.id)}">
                    <td class="mono">${esc(it.id)}</td>
                    <td>${renderMakerBadge(typeof it.makerRef === "string" ? it.makerRef : undefined, typeof it.maker === "string" ? it.maker : undefined)}</td>
                    <td>${esc(it.name)}${it.hand && it.hand !== "UNIVERSAL" ? ` <span class="pill pill-mono" style="font-size:10px">${esc(it.hand)}</span>` : ""}</td>
                    <td class="mono">${esc(it.driveType ?? "—")}</td>
                    <td class="mono">${esc(it.mounting ?? "—")}</td>
                    <td class="mono">${frogEnd || "—"}</td>
                    <td>${compatHtml}</td>
                    <td>${decHtml}</td>
                    <td style="white-space:nowrap">${renderDigitalLinks(it)}</td>
                    <td>${certaintyBadge(it.certainty as string | undefined)}</td>
                    <td style="white-space:nowrap"><button type="button" class="btn btn-xs" data-report-digital-item="${esc(doc.id)}|${esc(it.id)}">${esc(t("reportRowShort"))}</button></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
          ${rawJsonBlock(doc)}
        </div>
      `);
    } else if (doc.domain === "REVERSE_LOOP") {
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
          </div>
          <table class="data-table">
            <thead><tr><th>ID</th><th>Maker</th><th>Name</th><th>Detection</th><th>Max Current</th><th>RailCom</th><th>Power</th><th>Links</th><th>Certainty</th><th></th></tr></thead>
            <tbody>
              ${items
                .map((it) => {
                  const cur = typeof it.maxCurrentMa === "number" ? `${(it.maxCurrentMa / 1000).toFixed(1)} A` : "—";
                  const rc = it.railComCompatible === true ? "Yes" : it.railComCompatible === false ? "No" : "—";
                  return `<tr data-digital-id="${esc(it.id)}">
                    <td class="mono">${esc(it.id)}</td>
                    <td>${renderMakerBadge(typeof it.makerRef === "string" ? it.makerRef : undefined, typeof it.maker === "string" ? it.maker : undefined)}</td>
                    <td>${esc(it.name)}</td>
                    <td class="mono">${esc(it.detectionMethod ?? "—")}</td>
                    <td class="mono">${esc(cur)}</td>
                    <td>${esc(rc)}</td>
                    <td class="mono">${esc(it.powerSystem ?? "—")}</td>
                    <td style="white-space:nowrap">${renderDigitalLinks(it)}</td>
                    <td>${certaintyBadge(it.certainty as string | undefined)}</td>
                    <td style="white-space:nowrap"><button type="button" class="btn btn-xs" data-report-digital-item="${esc(doc.id)}|${esc(it.id)}">${esc(t("reportRowShort"))}</button></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
          ${rawJsonBlock(doc)}
        </div>
      `);
    } else {
      cards.push(`
        <div class="card">
          <div class="detail-header" style="margin-bottom:10px">
            <div><span class="pill pill-mono pill-accent">${esc(doc.id)}</span><h2>${esc(doc.name)}</h2></div>
          </div>
          <table class="data-table">
            <thead><tr><th>ID</th><th>Maker</th><th>Name</th><th>Bus</th><th>Detection</th><th>Channels</th><th>Power</th><th>Links</th><th>Certainty</th><th></th></tr></thead>
            <tbody>
              ${items
                .map(
                  (it) => `<tr data-digital-id="${esc(it.id)}">
                    <td class="mono">${esc(it.id)}</td>
                    <td>${renderMakerBadge(typeof it.makerRef === "string" ? it.makerRef : undefined, typeof it.maker === "string" ? it.maker : undefined)}</td>
                    <td>${esc(it.name)}</td>
                    <td class="mono">${esc(it.bus ?? "")}</td>
                    <td class="mono">${esc(it.detectionMethod ?? "")}</td>
                    <td class="mono">${esc(it.channels ?? "")}</td>
                    <td class="mono">${esc(it.powerSystem ?? "—")}</td>
                    <td style="white-space:nowrap">${renderDigitalLinks(it)}</td>
                    <td>${certaintyBadge(it.certainty as string | undefined)}</td>
                    <td style="white-space:nowrap"><button type="button" class="btn btn-xs" data-report-digital-item="${esc(doc.id)}|${esc(it.id)}">${esc(t("reportRowShort"))}</button></td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
          ${rawJsonBlock(doc)}
        </div>
      `);
    }
  }

  if (countEl) countEl.textContent = String(totalVisible);
  host.innerHTML = cards.length > 0 ? cards.join("") : `<div class="empty-state">${esc(t("noResults"))}</div>`;
  host.querySelectorAll<HTMLButtonElement>("[data-jump-digital]").forEach((btn) => {
    btn.addEventListener("click", () => void jumpToDigitalItem(btn.dataset.jumpDigital!));
  });
  host.querySelectorAll<HTMLButtonElement>("[data-jump-track-sys]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const catId = btn.dataset.jumpTrackSys!;
      const catFilter = document.getElementById("track-catalog-filter") as HTMLSelectElement | null;
      if (catFilter) catFilter.value = catId;
      const searchEl = document.getElementById("track-search") as HTMLInputElement | null;
      if (searchEl) searchEl.value = "";
      switchToTab("tracks");
      const matches = renderTrackList();
      const turnout = matches.find((m) => m.kind === "TURNOUT") ?? matches[0];
      if (turnout) {
        selectedTrackId = turnout.id;
        selectedTrackStateIdx = undefined;
        renderTrackList();
        void showTrackDetail(turnout.catalogId, turnout.id);
      }
    });
  });
  wireMakerJumpButtons(host);
  host.querySelectorAll<HTMLButtonElement>("[data-report-digital-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [catId, itemId] = btn.dataset.reportDigitalItem!.split("|");
      const doc = digitalDocsCache.find((d) => d.id === catId);
      const it = doc?.items.find((x) => String(x.id) === itemId);
      if (!doc || !it) return;
      openReportModal({
        mode: "correction",
        domain: "digital",
        subtype: doc.domain as DigitalSubtype,
        catalog: doc.id,
        article: String(it.article ?? it.id),
        itemId: String(it.id),
        itemName: String(it.name ?? ""),
        values: extractDigitalValues(doc.domain, it),
      });
    });
  });
}

let digitalLoadPromise: Promise<void> | null = null;

async function ensureDigitalDocsLoaded(): Promise<void> {
  if (digitalLoaded) return;
  if (!digitalLoadPromise) {
    digitalLoadPromise = (async () => {
      const loaded: typeof digitalDocsCache = [];
      for (const entry of apiIndex.digital) {
        if (entry.domain === "SIGNAL_SYSTEM" || entry.domain === "SIGNAL_HARDWARE") continue;
        const doc = await fetchJson<{
          id: string;
          name: string;
          domain: string;
          items: Array<Record<string, unknown>>;
        }>(entry.url);
        loaded.push(doc);
      }
      digitalDocsCache = loaded;
      digitalLoaded = true;
    })();
  }
  await digitalLoadPromise;
}

async function loadDigitalTab(): Promise<void> {
  await ensureDigitalDocsLoaded();
  renderDigitalTab();
}

async function refreshLayoutsTab(): Promise<void> {
  const sel = document.getElementById("layout-select") as HTMLSelectElement;
  const host = document.getElementById("layout-content")!;
  const meta = document.getElementById("layout-meta")!;
  const filtered = apiIndex.layouts.filter((l) => matchesGaugeFilter(l, globalGaugeFilter));
  if (filtered.length === 0) {
    sel.innerHTML = `<option value="" disabled selected>—</option>`;
    meta.textContent = "0";
    host.innerHTML = `<div class="card"><div class="empty-state">${esc(emptyGaugeMessage())}</div></div>`;
    return;
  }
  const prev = sel.value;
  sel.innerHTML = filtered
    .map((l) => `<option value="${esc(l.url)}">${esc(l.name)} (${l.trackCount} tracks)</option>`)
    .join("");
  if (filtered.some((l) => l.url === prev)) {
    sel.value = prev;
  }
  await showLayout(sel.value);
}

async function loadLayoutsTab(): Promise<void> {
  if (!layoutsLoaded) {
    layoutsLoaded = true;
    const sel = document.getElementById("layout-select") as HTMLSelectElement;
    sel.addEventListener("change", () => {
      if (sel.value) void showLayout(sel.value);
    });
  }
  await refreshLayoutsTab();
}

async function showLayout(url: string): Promise<void> {
  const host = document.getElementById("layout-content")!;
  const layout = await fetchJson<
    LayoutDoc & {
      description?: string;
      scale: string;
      gaugeMm: number;
      profiles: { required: string[]; optional?: string[] } | string[];
      levels?: Array<{ id?: string; name: string; heightMm: number }>;
      groups?: Array<{ id: string; name: string; colorHex?: string; trackIds: string[] }>;
      heightPoints?: Array<{ trackId: string; heightMm: number }>;
      digital?: {
        isolations?: Array<unknown>;
        feeders?: string[];
        blocks?: Array<{ id: string; trackIds: string[]; name?: string; feedbackAddress?: number }>;
        turnouts?: Array<{ trackId: string; address?: number }>;
        signals?: Array<{ id: string; at: { trackId: string; port: string }; signalType: string; name?: string; address?: number }>;
      };
      trains?: Array<{
        id: string;
        name: string;
        dccAddress?: number;
        vehicles: string[];
        schedule?: { mode: string; stops: Array<{ blockId?: string; trackId?: string; name?: string }> };
      }>;
    }
  >(url);

  const lookup = new Map<string, TrackItem>();
  const catalogGauges = new Map<string, number>();
  for (const ct of layout.customTracks ?? []) lookup.set(ct.id, ct);
  const catalogSlugs = Array.from(
    new Set(
      layout.tracks
        .map((tr) => tr.trackRef.split(":")[0])
        .filter((ns) => ns && ns !== "custom")
    )
  ).sort();
  for (const ref of catalogSlugs) {
    const entry = apiIndex.tracks.find((c) => c.id === ref);
    if (!entry) continue;
    const catDoc = await fetchJson<TrackCatalogDoc>(entry.url);
    catalogGauges.set(catDoc.id, catDoc.gaugeMm);
    for (const it of catDoc.items) lookup.set(it.id, it);
  }

  const layoutGaugeText = [layout.gaugeMm, ...(layout.additionalGaugesMm ?? [])].join(" / ");
  document.getElementById("layout-meta")!.textContent = `${layout.gaugeDesignation ?? layout.scale} · ${layoutGaugeText} mm · ${layout.tracks.length} tracks`;

  host.innerHTML = `
    <div class="card">
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(layout.id)}</span>
          <h2>${esc(layout.name)}</h2>
          <div class="pill-row">
            ${(Array.isArray(layout.profiles) ? layout.profiles : [...layout.profiles.required, ...(layout.profiles.optional ?? [])]).map((p) => `<span class="pill">${esc(p)}</span>`).join("")}
            ${catalogSlugs.map((c) => `<span class="pill pill-mono">${esc(c)}</span>`).join("")}
          </div>
          ${layout.description ? `<p style="font-size:13px;color:var(--muted);margin:8px 0 0">${esc(layout.description)}</p>` : ""}
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-layout-link">${esc(t("copyLink"))}</button>
          <a class="btn btn-sm" href="${esc(url)}" target="_blank" rel="noopener">${esc(t("downloadJson"))}</a>
        </div>
      </div>

      <div class="svg-box svg-layout">${renderLayoutSvg(layout, lookup, catalogGauges)}</div>

      ${
        (layout.levels?.length ?? 0) > 0 ||
        (layout.groups?.length ?? 0) > 0 ||
        (layout.heightPoints?.length ?? 0) > 0
          ? `<div class="api-grid" style="margin-bottom:14px">
              ${
                layout.levels && layout.levels.length > 0
                  ? `<div>
                      <h3>${esc(t("levels"))}</h3>
                      <table class="kv-table">
                        <tbody>${layout.levels
                          .map(
                            (lvl) =>
                              `<tr><th>${esc(lvl.name)}${lvl.id ? ` <span class="mono" style="font-weight:400">(${esc(lvl.id)})</span>` : ""}</th><td class="mono">${esc(lvl.heightMm)} mm</td></tr>`
                          )
                          .join("")}</tbody>
                      </table>
                    </div>`
                  : ""
              }
              ${
                layout.groups && layout.groups.length > 0
                  ? `<div>
                      <h3>${esc(t("groups"))}</h3>
                      <div class="pill-row">${layout.groups
                        .map(
                          (g) =>
                            `<span class="pill" style="${g.colorHex ? `border-left:4px solid ${esc(g.colorHex)};padding-left:7px` : ""}">${esc(g.name)} <span class="mono">(${g.trackIds.length})</span></span>`
                        )
                        .join("")}</div>
                    </div>`
                  : ""
              }
              ${
                layout.heightPoints && layout.heightPoints.length > 0
                  ? `<div>
                      <h3>${esc(t("heightPoints"))}</h3>
                      <table class="kv-table">
                        <tbody>
                          <tr><th>${esc(t("heightPoints"))}</th><td class="mono">${layout.heightPoints.length}</td></tr>
                        </tbody>
                      </table>
                    </div>`
                  : ""
              }
            </div>`
          : ""
      }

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
                  <thead><tr><th>Name</th><th>DCC</th><th>Vehicles</th><th>Schedule</th></tr></thead>
                  <tbody>${layout.trains
                    .map(
                      (tr) =>
                        `<tr><td>${esc(tr.name)}</td><td class="mono">${tr.dccAddress ?? "—"}</td><td class="mono">${esc(tr.vehicles.join(", "))}</td><td class="mono">${tr.schedule ? `${esc(tr.schedule.mode)} (${tr.schedule.stops.length})` : "—"}</td></tr>`
                    )
                    .join("")}</tbody>
                </table>
              </div>`
            : ""
        }
      </div>
    </div>
  `;

  document.getElementById("btn-copy-layout-link")?.addEventListener("click", (e) => {
    void copyPermalink(e.currentTarget as HTMLButtonElement, "layouts", layout.id);
  });
  if (getActiveTab() === "layouts") syncUrlHash("layouts", layout.id);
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
          <tr><th>Manufacturer catalogs</th><td class="mono">${(apiIndex.manufacturers ?? []).length} (${(searchIndex.manufacturers ?? []).length} manufacturers)</td></tr>
          <tr><th>Railway catalogs</th><td class="mono">${(apiIndex.railways ?? []).length} (${(searchIndex.railways ?? []).length} railways)</td></tr>
          <tr><th>Prototype catalogs</th><td class="mono">${(apiIndex.prototypes ?? []).length} (${(searchIndex.prototypes ?? []).length} prototypes)</td></tr>
          <tr><th>Vehicle catalogs</th><td class="mono">${apiIndex.vehicles.length} (${apiIndex.vehicles.reduce((a, b) => a + (b.articleCount ?? 0), 0)} articles)</td></tr>
          <tr><th>Digital catalogs</th><td class="mono">${apiIndex.digital.length} (${apiIndex.digital.reduce((a, b) => a + (b.itemCount ?? 0), 0)} items)</td></tr>
          <tr><th>Track backlog</th><td class="mono">${(apiIndex.trackBacklog ?? []).length} (${(searchIndex.trackBacklog ?? []).filter((b) => b.status === "OPEN").length} open / ${(searchIndex.trackBacklog ?? []).length} total)</td></tr>
          <tr><th>Layouts</th><td class="mono">${apiIndex.layouts.length}</td></tr>
        </tbody>
      </table>
    </div>
  `;
}

function renderManufacturerList(): void {
  const q = normSearchText((document.getElementById("manufacturer-search") as HTMLInputElement | null)?.value.trim() ?? "");
  const domain = (document.getElementById("manufacturer-domain-filter") as HTMLSelectElement | null)?.value ?? "";
  const country = (document.getElementById("manufacturer-country-filter") as HTMLSelectElement | null)?.value ?? "";

  const matches = (searchIndex.manufacturers ?? []).filter((m) => {
    if (domain && !(m.domains ?? []).includes(domain)) return false;
    if (country && m.country !== country) return false;
    if (!q) return true;
    if (q.startsWith("maker:")) return normSearchText(m.id) === q;
    return (
      normSearchText(m.id).includes(q) ||
      normSearchText(m.shortName).includes(q) ||
      normSearchText(m.name).includes(q) ||
      (m.country ? normSearchText(m.country).includes(q) : false) ||
      (m.nmraManufacturerId !== undefined ? String(m.nmraManufacturerId) === q || `cv8 ${m.nmraManufacturerId}`.includes(q) : false) ||
      (m.aliases?.some((a) => normSearchText(a).includes(q)) ?? false)
    );
  });

  const countEl = document.getElementById("manufacturer-count");
  if (countEl) countEl.textContent = String(matches.length);
  const host = document.getElementById("manufacturer-list");
  if (!host) return;
  if (!matches.length) {
    host.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return;
  }

  host.innerHTML = matches
    .slice(0, MAX_LIST)
    .map((m) => {
      const metaParts = [
        m.country ?? "",
        m.nmraManufacturerId !== undefined ? `CV 8 = ${m.nmraManufacturerId}` : "",
        m.trackCatalogCount ? `${m.trackCatalogCount}G` : "",
        m.vehicleArticleCount ? `${m.vehicleArticleCount}F` : "",
        m.digitalItemCount ? `${m.digitalItemCount}D` : "",
      ].filter(Boolean);
      return `<button type="button" class="list-item ${m.id === selectedManufacturerId ? "selected" : ""}" data-id="${esc(m.id)}">
        <div class="list-item-title">${esc(m.shortName)} <span class="mono" style="color:var(--muted);font-weight:400;font-size:11.5px">${esc(m.id)}</span></div>
        <div class="list-item-sub">${esc(m.name)}</div>
        <div class="list-item-meta">${esc(metaParts.join(" · "))}</div>
      </button>`;
    })
    .join("");

  host.querySelectorAll<HTMLButtonElement>(".list-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedManufacturerId = btn.dataset.id!;
      renderManufacturerList();
      showManufacturerDetail(selectedManufacturerId);
    });
  });
}

function showManufacturerDetail(id: string): void {
  const pane = document.getElementById("manufacturer-detail");
  if (!pane) return;
  const m = manufacturerById.get(id);
  if (!m) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return;
  }

  const linkedTracks = apiIndex.tracks.filter((c) => c.makerRef === m.id);
  const linkedVehicles = apiIndex.vehicles.filter((c) => c.makerRef === m.id);
  const digitalCount = m.digitalItemCount ?? 0;

  pane.innerHTML = `
    <div class="detail-header">
      <div>
        <h2>${esc(m.shortName)} — ${esc(m.name)}</h2>
        <div class="badge-row">
          ${m.domains?.map((d) => `<span class="badge">${esc(d)}</span>`).join("") ?? ""}
          ${m.country ? `<span class="badge">${esc(m.country)}</span>` : ""}
          ${m.nmraManufacturerId !== undefined ? `<span class="badge badge-accent mono">NMRA CV 8 = ${m.nmraManufacturerId}</span>` : ""}
          ${certaintyBadge(m.certainty)}
        </div>
      </div>
      <div class="detail-actions">
        <button type="button" class="btn btn-sm" id="btn-copy-maker-link">${esc(t("copyLink"))}</button>
        <button type="button" class="btn btn-sm" id="btn-copy-maker-json">${esc(t("copyJson"))}</button>
      </div>
    </div>

    <div class="section-block">
      <h3>${esc(t("manufacturerSection"))}</h3>
      <table class="kv-table">
        <tbody>
          ${kvRow("id", esc(m.id), "id", true, "manufacturer")}
          ${kvRow("shortName", valOrMuted(m.shortName), "shortName", false, "manufacturer")}
          ${kvRow("name", valOrMuted(m.name), "name", false, "manufacturer")}
          ${kvRow("aliases", valOrMuted(m.aliases?.length ? m.aliases.join(", ") : undefined), "aliases", false, "manufacturer")}
          ${kvRow("domains", valOrMuted(m.domains?.length ? m.domains.join(", ") : undefined), "domains", true, "manufacturer")}
          ${kvRow("country", valOrMuted(m.country), "country", true, "manufacturer")}
          ${kvRow("founded", valOrMuted(m.founded), "founded", true, "manufacturer")}
          ${kvRow("dissolved", valOrMuted(m.dissolved), "dissolved", true, "manufacturer")}
          ${kvRow("nmraManufacturerId", m.nmraManufacturerId !== undefined ? `CV 8 = ${m.nmraManufacturerId}` : valOrMuted(undefined), "nmraManufacturerId", true, "manufacturer")}
          ${
            m.wikidataId
              ? kvRow("wikidataId", `<a href="https://www.wikidata.org/wiki/${esc(m.wikidataId)}" target="_blank" rel="noopener">${esc(m.wikidataId)}</a>`, "wikidataId", true, "manufacturer")
              : kvRow("wikidataId", valOrMuted(undefined), "wikidataId", true, "manufacturer")
          }
          ${
            m.website
              ? kvRow("website", `<a href="${esc(m.website)}" target="_blank" rel="noopener">${esc(m.website)}</a>`, "website", false, "manufacturer")
              : kvRow("website", valOrMuted(undefined), "website", false, "manufacturer")
          }
          ${kvRow("note", valOrMuted(m.note), "note", false, "manufacturer")}
        </tbody>
      </table>
    </div>

    ${
      m.parentRef || m.predecessorRefs?.length || m.successorRefs?.length
        ? `<div class="section-block">
            <h3>${esc(t("manufacturerGenealogy"))}</h3>
            <table class="kv-table">
              <tbody>
                ${m.parentRef ? kvRow("parentRef", renderMakerBadge(m.parentRef), "parentRef", false, "manufacturer") : ""}
                ${m.predecessorRefs?.length ? kvRow("predecessorRefs", renderMakerBadges(m.predecessorRefs, ", "), "predecessorRefs", false, "manufacturer") : ""}
                ${m.successorRefs?.length ? kvRow("successorRefs", renderMakerBadges(m.successorRefs, ", "), "successorRefs", false, "manufacturer") : ""}
              </tbody>
            </table>
          </div>`
        : ""
    }

    <div class="section-block">
      <h3>${esc(t("manufacturerTracks"))} <span class="count-pill">${linkedTracks.length}</span></h3>
      ${
        linkedTracks.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px">${linkedTracks
              .map(
                (c) =>
                  `<button type="button" class="btn btn-sm" data-mk-jump-track="${esc(c.id)}">${esc(c.name)} <span class="mono">(${c.itemCount ?? 0})</span></button>`
              )
              .join("")}</div>`
          : `<p style="font-size:13px;color:var(--muted);margin:0">${esc(t("noManufacturerLinks"))}</p>`
      }
    </div>

    <div class="section-block">
      <h3>${esc(t("manufacturerVehicles"))} <span class="count-pill">${linkedVehicles.length}</span></h3>
      ${
        linkedVehicles.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px">${linkedVehicles
              .map(
                (c) =>
                  `<button type="button" class="btn btn-sm" data-mk-jump-vehicle="${esc(c.id)}">${esc(c.name)} <span class="mono">(${c.articleCount ?? 0})</span></button>`
              )
              .join("")}</div>`
          : `<p style="font-size:13px;color:var(--muted);margin:0">${esc(t("noManufacturerLinks"))}</p>`
      }
    </div>

    ${
      digitalCount > 0
        ? `<div class="section-block">
            <h3>${esc(t("manufacturerDigital"))} <span class="count-pill">${digitalCount}</span></h3>
            <button type="button" class="btn btn-sm" id="btn-mk-jump-digital">${esc(m.shortName)} → Digital (${digitalCount})</button>
          </div>`
        : ""
    }
  `;

  document.getElementById("btn-copy-maker-link")?.addEventListener("click", (e) => {
    void copyPermalink(e.currentTarget as HTMLButtonElement, "manufacturers", m.id);
  });
  document.getElementById("btn-copy-maker-json")?.addEventListener("click", async (e) => {
    await navigator.clipboard.writeText(JSON.stringify(m, null, 2));
    (e.currentTarget as HTMLButtonElement).textContent = t("copied");
  });
  pane.querySelectorAll<HTMLButtonElement>("[data-mk-jump-track]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const catId = btn.dataset.mkJumpTrack!;
      if (globalGaugeFilter) {
        globalGaugeFilter = "";
        saveGaugeFilter("");
        syncGlobalGaugeUi();
        populateFilters();
      }
      const sel = document.getElementById("track-catalog-filter") as HTMLSelectElement | null;
      if (sel) sel.value = catId;
      switchToTab("tracks");
      const matches = renderTrackList();
      if (matches[0]) {
        selectedTrackId = matches[0].id;
        void showTrackDetail(matches[0].catalogId, matches[0].id);
      }
    });
  });
  pane.querySelectorAll<HTMLButtonElement>("[data-mk-jump-vehicle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const catId = btn.dataset.mkJumpVehicle!;
      if (globalGaugeFilter) {
        globalGaugeFilter = "";
        saveGaugeFilter("");
        syncGlobalGaugeUi();
        populateFilters();
      }
      const sel = document.getElementById("vehicle-catalog-filter") as HTMLSelectElement | null;
      if (sel) sel.value = catId;
      switchToTab("vehicles");
      const matches = renderVehicleList();
      if (matches[0]) {
        selectedVehicleId = matches[0].id;
        void showVehicleDetail(matches[0].catalogId, matches[0].id);
      }
    });
  });
  document.getElementById("btn-mk-jump-digital")?.addEventListener("click", () => {
    const inp = document.getElementById("digital-search") as HTMLInputElement | null;
    if (inp) inp.value = m.shortName;
    switchToTab("digital");
    if (digitalLoaded) renderDigitalTab();
  });
  wireMakerJumpButtons(pane);
  if (getActiveTab() === "manufacturers") syncUrlHash("manufacturers", m.id);
}

function renderRailwayList(): void {
  const q = (document.getElementById("railway-search") as HTMLInputElement | null)?.value.trim() ?? "";
  const country = (document.getElementById("railway-country-filter") as HTMLSelectElement | null)?.value ?? "";
  const kind = (document.getElementById("railway-kind-filter") as HTMLSelectElement | null)?.value ?? "";
  const era = (document.getElementById("railway-era-filter") as HTMLSelectElement | null)?.value ?? "";

  const matches = (searchIndex.railways ?? []).filter((r) => {
    if (country && !(r.countries ?? []).includes(country)) return false;
    if (kind && r.kind !== kind) return false;
    if (era && !(r.eras ?? []).includes(era)) return false;
    if (!q) return true;
    return railwayMatchesQuery(r.id, q);
  });

  const countEl = document.getElementById("railway-count");
  if (countEl) countEl.textContent = String(matches.length);
  const pane = document.getElementById("railway-list");
  if (!pane) return;
  if (matches.length === 0) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return;
  }

  const slice = matches.slice(0, MAX_LIST);
  pane.innerHTML =
    slice
      .map((r) => {
        const shortLabel = getRailwayShortName(r.id);
        const fullLabel = getRailwayFullName(r.id);
        return `<button type="button" class="list-item ${r.id === selectedRailwayId ? "selected" : ""}" data-id="${esc(r.id)}">
          <div class="list-item-top">
            <span class="list-article">${esc(shortLabel)}</span>
            ${r.countries?.length ? `<span class="pill pill-mono">${esc(r.countries.join("/"))}</span>` : r.kind ? `<span class="pill">${esc(r.kind)}</span>` : ""}
          </div>
          <div class="list-name">${esc(fullLabel)}</div>
          <div class="list-meta">
            ${r.kind ? `<span>${esc(r.kind)}</span>` : ""}
            ${r.vkm ? `<span class="pill pill-mono" style="padding:0 6px;font-size:10.5px">${esc(r.vkm)}</span>` : ""}
            <span>${esc(String(r.prototypeCount ?? 0))} P · ${esc(String(r.vehicleCount ?? 0))} M</span>
          </div>
        </button>`;
      })
      .join("") +
    (matches.length > MAX_LIST
      ? `<div class="list-truncated">${esc(t("truncatedHint", { n: MAX_LIST, total: matches.length }))}</div>`
      : "");

  pane.querySelectorAll<HTMLButtonElement>(".list-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRailwayId = btn.dataset.id!;
      pane.querySelectorAll(".list-item").forEach((x) => x.classList.toggle("selected", x === btn));
      showRailwayDetail(selectedRailwayId);
    });
  });
}

function showRailwayDetail(railwayId: string): void {
  const pane = document.getElementById("railway-detail");
  if (!pane) return;
  const r = railwayById.get(railwayId);
  if (!r) {
    pane.innerHTML = `<div class="empty-state">${esc(t("selectItem"))}</div>`;
    return;
  }

  destroyActive3d();
  const shortLabel = getRailwayShortName(r.id);
  const fullLabel = getRailwayFullName(r.id);

  const i18nRows = r.i18n
    ? Object.entries(r.i18n)
        .map(
          ([langKey, tr]) =>
            `<tr><th class="mono">${esc(langKey)}</th><td>${tr.shortName ? `<strong>${esc(tr.shortName)}</strong> — ` : ""}${esc(tr.name ?? "")}${tr.note ? `<div style="font-size:12px;color:var(--muted)">${esc(tr.note)}</div>` : ""}</td></tr>`
        )
        .join("")
    : "";

  const RAILWAY_INLINE_LIMIT = 20;
  const linkedProtos = (searchIndex.prototypes ?? []).filter((p) => (p.railwayRefs ?? []).includes(r.id));
  const protoBreakdown = new Map<string, { label: string; kind: string; traction: string; count: number }>();
  for (const p of linkedProtos) {
    const trKey = p.kind === "LOCO" && p.traction && p.traction !== "NONE" ? p.traction : "";
    const key = trKey ? `${p.kind}|${trKey}` : p.kind;
    const label = trKey ? `${p.kind} · ${trKey}` : p.kind;
    const cur = protoBreakdown.get(key);
    if (cur) cur.count++;
    else protoBreakdown.set(key, { label, kind: p.kind, traction: trKey, count: 1 });
  }
  const protoBreakdownSorted = [...protoBreakdown.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const protoRows =
    linkedProtos.length <= RAILWAY_INLINE_LIMIT
      ? linkedProtos
          .map(
            (p) => `<tr class="clickable-row" data-rw-jump-proto="${esc(p.id)}" data-rw-jump-cat="${esc(p.catalogId)}" style="cursor:pointer">
              <td class="mono">${esc(p.class)}</td>
              <td>${esc(p.name)}</td>
              <td class="mono">${esc(p.axleFormula)}</td>
              <td>${esc((p.eras ?? []).join(", "))}</td>
            </tr>`
          )
          .join("")
      : "";

  const linkedVehicles = searchIndex.vehicles.filter((v) => (v.railwayRefs ?? []).includes(r.id));
  const scaleCounts = new Map<string, number>();
  const catalogCounts = new Map<string, number>();
  for (const v of linkedVehicles) {
    const sc = v.scale ?? "OTHER";
    scaleCounts.set(sc, (scaleCounts.get(sc) ?? 0) + 1);
    catalogCounts.set(v.catalogId, (catalogCounts.get(v.catalogId) ?? 0) + 1);
  }
  const scaleSorted = [...scaleCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const catalogSorted = [...catalogCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);

  const vehicleRows =
    linkedVehicles.length <= RAILWAY_INLINE_LIMIT
      ? linkedVehicles
          .map(
            (v) => `<tr class="clickable-row" data-rw-jump-vehicle="${esc(v.id)}" data-rw-jump-cat="${esc(v.catalogId)}" style="cursor:pointer">
              <td class="mono">${esc(v.article)}</td>
              <td>${esc(v.name)}</td>
              <td><span class="pill pill-mono">${esc(v.scale ?? "")}</span> ${esc(v.catalogId)}</td>
              <td>${esc((v.eras ?? []).join(", "))}</td>
            </tr>`
          )
          .join("")
      : "";

  const hasGenealogy = Boolean(r.parentRef || r.predecessorRefs?.length || r.successorRefs?.length);

  pane.innerHTML = `
    <div class="detail-header">
      <div>
        <span class="pill pill-mono pill-accent">${esc(r.id)}</span>
        <h2>${esc(shortLabel)}${fullLabel !== shortLabel ? ` – ${esc(fullLabel)}` : ""}</h2>
        <div class="pill-row">
          ${r.kind ? `<span class="pill pill-accent">${esc(r.kind)}</span>` : ""}
          ${(r.countries ?? []).map((c) => `<span class="pill pill-mono">${esc(c)}</span>`).join("")}
          ${r.eras?.length ? `<span class="pill">${esc(r.eras.join(", "))}</span>` : ""}
          ${certaintyBadge(r.certainty)}
        </div>
      </div>
      <div class="detail-actions">
        <button type="button" class="btn btn-sm" id="btn-copy-railway-link">${esc(t("copyLink"))}</button>
        <button type="button" class="btn btn-sm" id="btn-copy-railway-json">${esc(t("copyJson"))}</button>
      </div>
    </div>

    <div class="section-block">
      <h3>${esc(t("railwaySection"))}</h3>
      <table class="kv-table">
        <tbody>
          ${kvRow("id", esc(r.id), "id", true, "railway")}
          ${kvRow("shortName", valOrMuted(r.shortName), "shortName", false, "railway")}
          ${kvRow("name", valOrMuted(r.name), "name", false, "railway")}
          ${kvRow("aliases", valOrMuted(r.aliases?.length ? r.aliases.join(", ") : undefined), "aliases", false, "railway")}
          ${kvRow("kind", valOrMuted(r.kind), "kind", true, "railway")}
          ${kvRow("countries", valOrMuted(r.countries?.length ? r.countries.join(", ") : undefined), "countries", true, "railway")}
          ${kvRow("uicCode", valOrMuted(r.uicCode), "uicCode", true, "railway")}
          ${kvRow("vkm", valOrMuted(r.vkm), "vkm", true, "railway")}
          ${kvRow("founded", valOrMuted(r.founded), "founded", true, "railway")}
          ${kvRow("dissolved", valOrMuted(r.dissolved), "dissolved", true, "railway")}
          ${kvRow("eras", valOrMuted(r.eras?.length ? r.eras.join(", ") : undefined), "eras", true, "railway")}
          ${kvRow(
            "wikidataId",
            r.wikidataId
              ? `<a href="https://www.wikidata.org/wiki/${esc(r.wikidataId)}" target="_blank" rel="noopener noreferrer">${esc(r.wikidataId)}</a>`
              : valOrMuted(undefined),
            "wikidataId",
            true,
            "railway"
          )}
          ${kvRow(
            "website",
            r.website
              ? `<a href="${esc(r.website)}" target="_blank" rel="noopener noreferrer">${esc(r.website)}</a>`
              : valOrMuted(undefined),
            "website",
            false,
            "railway"
          )}
          ${kvRow("note", valOrMuted(r.note), "note", false, "railway")}
        </tbody>
      </table>
    </div>

    ${
      hasGenealogy
        ? `<div class="section-block">
            <h3>${esc(t("railwayGenealogy"))}</h3>
            <table class="kv-table">
              <tbody>
                ${r.parentRef ? kvRow("parentRef", renderRailwayBadges([r.parentRef]), "parentRef", false, "railway") : ""}
                ${r.predecessorRefs?.length ? kvRow("predecessorRefs", renderRailwayBadges(r.predecessorRefs, ", "), "predecessorRefs", false, "railway") : ""}
                ${r.successorRefs?.length ? kvRow("successorRefs", renderRailwayBadges(r.successorRefs, ", "), "successorRefs", false, "railway") : ""}
              </tbody>
            </table>
          </div>`
        : ""
    }

    ${
      i18nRows
        ? `<div class="section-block">
            <h3>${esc(t("localizedNames"))}</h3>
            <table class="kv-table"><tbody>${i18nRows}</tbody></table>
          </div>`
        : ""
    }

    <div class="section-block">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <h3 style="margin:0">${esc(t("railwayPrototypes"))} <span class="count-pill">${linkedProtos.length}</span></h3>
        ${
          linkedProtos.length > 0
            ? `<button type="button" class="btn btn-sm" id="btn-show-rw-prototypes">${esc(t("showAllInPrototypes"))}</button>`
            : ""
        }
      </div>
      ${
        linkedProtos.length === 0
          ? `<p style="font-size:13px;color:var(--muted);margin:0">${esc(t("noRailwayPrototypes"))}</p>`
          : linkedProtos.length <= RAILWAY_INLINE_LIMIT
            ? `<table class="data-table">
                <thead><tr><th>Class</th><th>Name</th><th>Axles</th><th>Eras</th></tr></thead>
                <tbody>${protoRows}</tbody>
              </table>`
            : `<div style="font-size:12px;color:var(--muted);margin-bottom:6px">${esc(t("breakdownByKind"))}</div>
               <div class="pill-row">
                 ${protoBreakdownSorted
                   .map(
                     (b) =>
                       `<button type="button" class="btn btn-sm" data-rw-proto-kind="${esc(b.kind)}" data-rw-proto-traction="${esc(b.traction)}">${esc(b.label)} <span class="count-pill" style="margin-left:4px">${b.count}</span></button>`
                   )
                   .join("")}
               </div>`
      }
    </div>

    <div class="section-block">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <h3 style="margin:0">${esc(t("railwayVehicles"))} <span class="count-pill">${linkedVehicles.length}</span></h3>
        ${
          linkedVehicles.length > 0
            ? `<button type="button" class="btn btn-sm" id="btn-show-rw-vehicles">${esc(t("showAllInVehicles"))}</button>`
            : ""
        }
      </div>
      ${
        linkedVehicles.length === 0
          ? `<p style="font-size:13px;color:var(--muted);margin:0">${esc(t("noRailwayVehicles"))}</p>`
          : linkedVehicles.length <= RAILWAY_INLINE_LIMIT
            ? `<table class="data-table">
                <thead><tr><th>Article</th><th>Name</th><th>Catalog</th><th>Eras</th></tr></thead>
                <tbody>${vehicleRows}</tbody>
              </table>`
            : `<div style="font-size:12px;color:var(--muted);margin-bottom:6px">${esc(t("breakdownByScale"))}</div>
               <div class="pill-row" style="margin-bottom:10px">
                 ${scaleSorted
                   .map(
                     ([sc, cnt]) =>
                       `<button type="button" class="btn btn-sm" data-rw-veh-scale="${esc(sc)}">${esc(sc)} <span class="count-pill" style="margin-left:4px">${cnt}</span></button>`
                   )
                   .join("")}
               </div>
               <div style="font-size:12px;color:var(--muted);margin-bottom:6px">${esc(t("breakdownByCatalog"))}</div>
               <div class="pill-row">
                 ${catalogSorted
                   .map(([cid, cnt]) => {
                     const meta = apiIndex.vehicles.find((c) => c.id === cid);
                     return `<button type="button" class="btn btn-sm" data-rw-veh-cat="${esc(cid)}">${esc(meta?.name ?? cid)} <span class="count-pill" style="margin-left:4px">${cnt}</span></button>`;
                   })
                   .join("")}
               </div>`
      }
    </div>

    ${rawJsonBlock(r)}
  `;

  document.getElementById("btn-copy-railway-link")?.addEventListener("click", (e) => {
    void copyPermalink(e.currentTarget as HTMLButtonElement, "railways", r.id);
  });
  document.getElementById("btn-copy-railway-json")?.addEventListener("click", async (e) => {
    await navigator.clipboard.writeText(JSON.stringify(r, null, 2));
    (e.currentTarget as HTMLButtonElement).textContent = t("copied");
  });
  if (getActiveTab() === "railways") syncUrlHash("railways", r.id);

  const openFilteredPrototypes = (kind = "", traction = "") => {
    (document.getElementById("prototype-catalog-filter") as HTMLSelectElement).value = "";
    (document.getElementById("prototype-kind-filter") as HTMLSelectElement).value = kind;
    (document.getElementById("prototype-traction-filter") as HTMLSelectElement).value = traction;
    (document.getElementById("prototype-era-filter") as HTMLSelectElement).value = "";
    (document.getElementById("prototype-search") as HTMLInputElement).value = r.id;
    const first = (searchIndex.prototypes ?? []).find(
      (p) =>
        (p.railwayRefs ?? []).includes(r.id) &&
        (!kind || p.kind === kind) &&
        (!traction || p.traction === traction)
    );
    if (first) selectedPrototypeId = first.id;
    switchToTab("prototypes");
    renderPrototypeList();
  };

  const openFilteredVehicles = (catalogId = "", scale = "") => {
    const clearGauge = () => {
      if (globalGaugeFilter) {
        globalGaugeFilter = "";
        saveGaugeFilter("");
        syncGlobalGaugeUi();
        populateFilters();
      }
    };
    if (scale) {
      const sample = linkedVehicles.find((v) => (v.scale ?? "OTHER") === scale);
      const gaugeSel = document.getElementById("global-gauge-filter") as HTMLSelectElement | null;
      const sampleKeys = sample ? resolveGaugeKeys(sample) : [];
      const optMatch = sampleKeys.find((k) =>
        gaugeSel ? Array.from(gaugeSel.options).some((o) => o.value === k) : false
      );
      if (optMatch && globalGaugeFilter !== optMatch) {
        globalGaugeFilter = optMatch;
        saveGaugeFilter(optMatch);
        syncGlobalGaugeUi();
        populateFilters();
      } else if (!optMatch) {
        clearGauge();
      }
    } else if (catalogId) {
      const catMeta = apiIndex.vehicles.find((c) => c.id === catalogId);
      if (catMeta && globalGaugeFilter && !matchesGaugeFilter(catMeta, globalGaugeFilter)) {
        clearGauge();
      }
    } else if (globalGaugeFilter && linkedVehicles.some((v) => !matchesGaugeFilter(v, globalGaugeFilter))) {
      clearGauge();
    }
    (document.getElementById("vehicle-catalog-filter") as HTMLSelectElement).value = catalogId;
    (document.getElementById("vehicle-kind-filter") as HTMLSelectElement).value = "";
    (document.getElementById("vehicle-category-filter") as HTMLSelectElement).value = "";
    (document.getElementById("vehicle-era-filter") as HTMLSelectElement).value = "";
    (document.getElementById("vehicle-digital-filter") as HTMLSelectElement).value = "";
    (document.getElementById("vehicle-search") as HTMLInputElement).value = r.id;
    const first = linkedVehicles.find(
      (v) =>
        matchesGaugeFilter(v, globalGaugeFilter) &&
        (!catalogId || v.catalogId === catalogId) &&
        (!scale || (v.scale ?? "OTHER") === scale)
    );
    if (first) selectedVehicleId = first.id;
    switchToTab("vehicles");
    renderVehicleList();
    if (first) void showVehicleDetail(first.catalogId, first.id);
  };

  document.getElementById("btn-show-rw-prototypes")?.addEventListener("click", () => openFilteredPrototypes());
  document.getElementById("btn-show-rw-vehicles")?.addEventListener("click", () => openFilteredVehicles());
  pane.querySelectorAll<HTMLButtonElement>("[data-rw-proto-kind]").forEach((btn) => {
    btn.addEventListener("click", () =>
      openFilteredPrototypes(btn.dataset.rwProtoKind ?? "", btn.dataset.rwProtoTraction ?? "")
    );
  });
  pane.querySelectorAll<HTMLButtonElement>("[data-rw-veh-scale]").forEach((btn) => {
    btn.addEventListener("click", () => openFilteredVehicles("", btn.dataset.rwVehScale ?? ""));
  });
  pane.querySelectorAll<HTMLButtonElement>("[data-rw-veh-cat]").forEach((btn) => {
    btn.addEventListener("click", () => openFilteredVehicles(btn.dataset.rwVehCat ?? "", ""));
  });

  pane.querySelectorAll<HTMLTableRowElement>("[data-rw-jump-proto]").forEach((row) => {
    row.addEventListener("click", () => {
      selectedPrototypeId = row.dataset.rwJumpProto!;
      switchToTab("prototypes");
    });
  });

  pane.querySelectorAll<HTMLTableRowElement>("[data-rw-jump-vehicle]").forEach((row) => {
    row.addEventListener("click", () => {
      const vid = row.dataset.rwJumpVehicle!;
      const vcat = row.dataset.rwJumpCat!;
      const target = searchIndex.vehicles.find((x) => x.id === vid);
      if (target && globalGaugeFilter && !matchesGaugeFilter(target, globalGaugeFilter)) {
        globalGaugeFilter = "";
        saveGaugeFilter("");
        syncGlobalGaugeUi();
        populateFilters();
      }
      selectedVehicleId = vid;
      switchToTab("vehicles");
      renderVehicleList();
      void showVehicleDetail(vcat, vid);
    });
  });

  wireRailwayJumpButtons(pane);
}

function renderPrototypeList(): void {
  const q = (document.getElementById("prototype-search") as HTMLInputElement).value.trim().toLowerCase();
  const cat = (document.getElementById("prototype-catalog-filter") as HTMLSelectElement).value;
  const kind = (document.getElementById("prototype-kind-filter") as HTMLSelectElement).value;
  const traction = (document.getElementById("prototype-traction-filter") as HTMLSelectElement).value;
  const era = (document.getElementById("prototype-era-filter") as HTMLSelectElement).value;

  const matches = (searchIndex.prototypes ?? []).filter((p) => {
    if (cat && p.catalogId !== cat) return false;
    if (kind && p.kind !== kind) return false;
    if (traction && p.traction !== traction) return false;
    if (era && !(p.eras ?? []).includes(era)) return false;
    if (!q) return true;
    if (q.startsWith("railway:")) {
      return p.railwayRefs?.some((r) => railwayMatchesQuery(r, q)) ?? false;
    }
    return (
      p.id.toLowerCase().includes(q) ||
      p.class.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false) ||
      (p.railwayRefs?.some((r) => railwayMatchesQuery(r, q)) ?? false) ||
      p.axleFormula.toLowerCase().includes(q)
    );
  });

  document.getElementById("prototype-count")!.textContent = String(matches.length);
  const pane = document.getElementById("prototype-list")!;
  if (matches.length === 0) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return;
  }

  pane.innerHTML = matches
    .slice(0, MAX_LIST)
    .map(
      (p) => `<button type="button" class="list-item ${p.id === selectedPrototypeId ? "selected" : ""}" data-id="${esc(p.id)}" data-cat="${esc(p.catalogId)}">
        <div class="list-item-top">
          <span class="list-article">${esc(p.class)}</span>
          <span class="pill">${esc(p.eras?.length ? p.eras.join("/") : p.kind)}</span>
        </div>
        <div class="list-name">${esc(p.name)}</div>
        <div class="list-meta">
          <span>${esc(p.catalogId)}</span>
          <span class="pill pill-mono" style="padding:0 6px;font-size:10.5px">${esc(p.axleFormula)}</span>
          <span>${esc(p.traction)}</span>
          ${p.railwayRefs?.length ? `<span>${esc(formatRailwayPlain(p.railwayRefs))}</span>` : ""}
        </div>
      </button>`
    )
    .join("");

  pane.querySelectorAll<HTMLButtonElement>(".list-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPrototypeId = btn.dataset.id!;
      pane.querySelectorAll(".list-item").forEach((x) => x.classList.toggle("selected", x === btn));
      void showPrototypeDetail(btn.dataset.cat!, selectedPrototypeId);
    });
  });
}

async function showPrototypeDetail(catalogId: string, protoId: string): Promise<void> {
  const pane = document.getElementById("prototype-detail")!;
  try {
    await ensurePrototypesLoaded();
    const pDoc = prototypeCatalogMap.get(catalogId);
    const p = prototypeMap.get(protoId);
    if (!p || !pDoc) return;

    const visual = resolveVehicleVisual({ prototype: p, scaleRatio: 160 });
    destroyActive3d();

    const openProtoReport = () =>
      openReportModal({
        mode: "correction",
        domain: "prototype",
        catalog: pDoc.id,
        article: p.code,
        itemId: p.id,
        itemName: `${p.class} – ${p.name}`,
        values: {
          class: p.class ?? "",
          name: p.name ?? "",
          kind: p.kind ?? "",
          traction: p.traction ?? "",
          axleFormula: p.axleFormula ?? "",
          lengthMm: p.lengthMm !== undefined ? String(p.lengthMm) : "",
          vmaxKmh: p.vmaxKmh !== undefined ? String(p.vmaxKmh) : "",
          powerKw: p.powerKw !== undefined ? String(p.powerKw) : "",
          weightTonnes: p.weightTonnes !== undefined ? String(p.weightTonnes) : "",
          builtFrom: p.builtFrom !== undefined ? String(p.builtFrom) : "",
          builtTo: p.builtTo !== undefined ? String(p.builtTo) : "",
          railwayRefs: (p.railwayRefs ?? []).join(", "),
          eras: (p.eras ?? []).join(", "),
          wikidataId: p.wikidataId ?? "",
        },
      });

    const linked = searchIndex.vehicles.filter((v) => v.prototypeRef === p.id);
    const linkedRows = linked
      .map(
        (v) => `<tr class="clickable-row" data-jump-vehicle="${esc(v.id)}" data-jump-cat="${esc(v.catalogId)}" style="cursor:pointer">
          <td class="mono">${esc(v.article)}</td>
          <td>${esc(v.name)}</td>
          <td><span class="pill pill-mono">${esc(v.scale ?? "")}</span> ${esc(v.catalogId)}</td>
          <td class="mono">${esc(v.lengthMm)} mm</td>
          <td>${esc((v.eras ?? []).join(", "))}</td>
        </tr>`
      )
      .join("");

    const srcEntry = p.src ? pDoc.sources?.[p.src] : undefined;

    pane.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="pill pill-mono pill-accent">${esc(p.id)}</span>
          <h2>${esc(p.class)} – ${esc(p.name)}</h2>
          <div class="pill-row">
            <span class="pill pill-accent">${esc(p.kind)}</span>
            ${p.category ? `<span class="pill">${esc(p.category)}</span>` : ""}
            <span class="pill">${esc(p.traction)}</span>
            <span class="pill pill-mono">${esc(p.axleFormula)}</span>
            ${certaintyBadge(p.certainty)}
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="btn-copy-proto-link">${esc(t("copyLink"))}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-proto-json">${esc(t("copyJson"))}</button>
          <button type="button" class="btn btn-sm" id="btn-dl-proto-json">${esc(t("downloadJson"))}</button>
          <button type="button" class="btn btn-sm btn-primary" id="btn-report-prototype">${esc(t("reportError"))}</button>
        </div>
      </div>

      <div class="svg-box vehicle-preview-box">
        <div class="vehicle-preview-bar">
          <div class="pill-row">
            <span class="pill pill-mono pill-accent">1:1 · ${esc(visual.prototypeGaugeMm)} mm</span>
            ${p.lengthMm !== undefined ? `<span class="pill pill-mono">LüP ${esc((p.lengthMm / 1000).toFixed(2).replace(".", getLang() === "de" ? "," : "."))} m</span>` : ""}
            <span class="pill pill-accent">${esc(t("prototypeProfileBadge"))}: ${esc(p.class)}</span>
            <span class="pill pill-mono pill-axle" title="${esc(p.axleFormula)}">${esc(p.axleFormula)}</span>
            <span class="pill"><span class="livery-dot" style="background:${esc(visual.livery.body)}"></span>${esc(visual.livery.label ?? visual.livery.body)}</span>
          </div>
          <div class="view-toggle" role="group" aria-label="2D / 3D">
            <button type="button" class="view-toggle-btn ${prototypePreviewMode === "2d" ? "active" : ""}" data-proto-preview-mode="2d">${esc(t("view2dElevation"))}</button>
            <button type="button" class="view-toggle-btn ${prototypePreviewMode === "3d" ? "active" : ""}" data-proto-preview-mode="3d">${esc(t("view3dModel"))}</button>
          </div>
        </div>
        <div id="prototype-preview-viewport"></div>
      </div>

      <div class="section-block">
        <h3>${esc(t("prototypeSection"))}</h3>
        <table class="kv-table">
          <tbody>
            ${kvRow("class", valOrMuted(p.class), "class", true, "prototype")}
            ${kvRow("aliases", valOrMuted(p.aliases?.length ? p.aliases.join(", ") : undefined), "aliases", true, "prototype")}
            ${kvRow("name", valOrMuted(p.name), "name", false, "prototype")}
            ${kvRow("kind", valOrMuted(p.kind), "kind", true, "prototype")}
            ${kvRow("category", valOrMuted(p.category), "category", true, "prototype")}
            ${kvRow("traction", valOrMuted(p.traction), "traction", true, "prototype")}
            ${kvRow("axleFormula", valOrMuted(p.axleFormula), "axleFormula", true, "prototype")}
            ${kvRow("lengthMm (1:1)", valOrMuted(p.lengthMm, " mm"), "lengthMm", true, "prototype")}
            ${kvRow("vmaxKmh", valOrMuted(p.vmaxKmh, " km/h"), "vmaxKmh", true, "prototype")}
            ${kvRow("powerKw", valOrMuted(p.powerKw, " kW"), "powerKw", true, "prototype")}
            ${kvRow("weightTonnes", valOrMuted(p.weightTonnes, " t"), "weightTonnes", true, "prototype")}
            ${kvRow("builtFrom", valOrMuted(p.builtFrom), "builtFrom", true, "prototype")}
            ${kvRow("builtTo", valOrMuted(p.builtTo), "builtTo", true, "prototype")}
            ${kvRow("eras", valOrMuted(p.eras?.length ? p.eras.join(", ") : undefined), "eras", true, "prototype")}
            ${kvRow("railwayRefs", p.railwayRefs?.length ? renderRailwayBadges(p.railwayRefs, ", ") : valOrMuted(undefined), "railwayRefs", false, "prototype")}
            ${kvRow("appearance.bodyStyle", valOrMuted(p.appearance?.bodyStyle), "appearance", true, "prototype")}
            ${kvRow(
              "livery",
              p.livery
                ? `<span class="livery-dot" style="background:${esc(p.livery.body)};margin-right:6px"></span>${esc(p.livery.label ?? p.livery.body)}`
                : valOrMuted(undefined),
              "livery",
              false,
              "prototype"
            )}
            ${kvRow(
              "wikidataId",
              p.wikidataId
                ? `<a href="https://www.wikidata.org/wiki/${esc(p.wikidataId)}" target="_blank" rel="noopener noreferrer">${esc(p.wikidataId)}</a>`
                : valOrMuted(undefined),
              "wikidataId",
              true,
              "prototype"
            )}
            ${kvRow("note", valOrMuted(p.note), "note", false, "prototype")}
          </tbody>
        </table>
      </div>

      <div class="section-block">
        <h3>${esc(t("linkedModels"))} <span class="count-pill">${linked.length}</span></h3>
        ${
          linked.length === 0
            ? `<p style="font-size:13px;color:var(--muted);margin:0">${esc(t("noLinkedModels"))}</p>`
            : `<table class="data-table">
                <thead><tr><th>Article</th><th>Name</th><th>Catalog</th><th>Length</th><th>Eras</th></tr></thead>
                <tbody>${linkedRows}</tbody>
              </table>`
        }
      </div>

      ${
        srcEntry
          ? `<div class="section-block">
              <h3>${esc(t("sourcesSection"))}</h3>
              <table class="kv-table"><tbody><tr><th class="mono">${esc(p.src)}</th><td>${formatSource(srcEntry)}</td></tr></tbody></table>
            </div>`
          : ""
      }

      ${rawJsonBlock(p)}
    `;

    const mountPreview = () => {
      destroyActive3d();
      const vp = document.getElementById("prototype-preview-viewport");
      if (!vp) return;
      if (prototypePreviewMode === "3d") {
        const handle = mountVehicle3D(vp, visual, {
          autoRotate: t("autoRotate3d"),
          resetView: t("resetView3d"),
          dragHint: t("dragHint3d"),
          webglFallback: t("webglFallback"),
        });
        activeVehicle3dDestroy = handle.destroy;
      } else {
        renderScrollableElevation(
          vp,
          renderVehicleElevationSvg(visual, {
            label: `${p.class} — ${p.name}`,
            fallbackSilhouette: p.silhouette,
          })
        );
      }
    };
    mountPreview();

    pane.querySelectorAll<HTMLButtonElement>("[data-proto-preview-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.protoPreviewMode as "2d" | "3d";
        if (next === prototypePreviewMode) return;
        prototypePreviewMode = next;
        pane.querySelectorAll<HTMLButtonElement>("[data-proto-preview-mode]").forEach((b) =>
          b.classList.toggle("active", b.dataset.protoPreviewMode === next)
        );
        mountPreview();
      });
    });

    document.getElementById("btn-copy-proto-link")?.addEventListener("click", (e) => {
      void copyPermalink(e.currentTarget as HTMLButtonElement, "prototypes", p.id);
    });
    document.getElementById("btn-copy-proto-json")?.addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(JSON.stringify(p, null, 2));
      (e.currentTarget as HTMLButtonElement).textContent = t("copied");
    });
    if (getActiveTab() === "prototypes") syncUrlHash("prototypes", p.id);

    document.getElementById("btn-dl-proto-json")?.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${pDoc.id}-${p.code}.omrail.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("btn-report-prototype")?.addEventListener("click", () => openProtoReport());

    pane.querySelectorAll<HTMLTableRowElement>("[data-jump-vehicle]").forEach((row) => {
      row.addEventListener("click", () => {
        const vid = row.dataset.jumpVehicle!;
        const vcat = row.dataset.jumpCat!;
        const target = searchIndex.vehicles.find((x) => x.id === vid);
        if (target && globalGaugeFilter && !matchesGaugeFilter(target, globalGaugeFilter)) {
          globalGaugeFilter = "";
          saveGaugeFilter("");
          syncGlobalGaugeUi();
          populateFilters();
        }
        selectedVehicleId = vid;
        switchToTab("vehicles");
        renderVehicleList();
        void showVehicleDetail(vcat, vid);
      });
    });
    wireRailwayJumpButtons(pane);
    wireMakerJumpButtons(pane);
  } catch (e) {
    setStatus(`Fehler beim Laden des Vorbilds: ${(e as Error).message}`);
  }
}

const PRIORITY_RANK: Record<SearchBacklogItem["priority"], number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

function priorityPillClass(priority: SearchBacklogItem["priority"]): string {
  if (priority === "HIGH") return "pill-err";
  if (priority === "MEDIUM") return "pill-warn";
  return "";
}

function statusPillClass(status: SearchBacklogItem["status"]): string {
  if (status === "OPEN") return "pill-accent";
  if (status === "BLOCKED") return "pill-warn";
  return "";
}

function renderBacklogList(): SearchBacklogItem[] {
  const q = (document.getElementById("backlog-search") as HTMLInputElement).value.trim().toLowerCase();
  const cat = (document.getElementById("backlog-catalog-filter") as HTMLSelectElement).value;
  const reason = (document.getElementById("backlog-reason-filter") as HTMLSelectElement).value;
  const priority = (document.getElementById("backlog-priority-filter") as HTMLSelectElement).value;
  const status = (document.getElementById("backlog-status-filter") as HTMLSelectElement).value;

  const matches = (searchIndex.trackBacklog ?? [])
    .filter((item) => {
      if (!matchesGaugeFilter(item, globalGaugeFilter)) return false;
      if (cat && item.catalogId !== cat) return false;
      if (reason && item.reason !== reason) return false;
      if (priority && item.priority !== priority) return false;
      if (status && item.status !== status) return false;
      if (!q) return true;
      return (
        item.article.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.catalogId.toLowerCase().includes(q) ||
        item.neededInfo.toLowerCase().includes(q) ||
        (item.maker?.toLowerCase().includes(q) ?? false)
      );
    })
    .sort((a, b) => {
      const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pr !== 0) return pr;
      const cr = a.catalogId.localeCompare(b.catalogId);
      if (cr !== 0) return cr;
      return a.article.localeCompare(b.article);
    });

  document.getElementById("backlog-count")!.textContent = String(matches.length);
  const pane = document.getElementById("backlog-list")!;
  if (matches.length === 0) {
    pane.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
    return matches;
  }

  const slice = matches.slice(0, MAX_LIST);
  pane.innerHTML =
    slice
      .map((item) => {
        const gaugeBadge = item.gaugeDesignation ?? resolveGaugeKeys(item).join("/");
        return `<button type="button" class="list-item ${item.id === selectedBacklogId ? "selected" : ""}" data-id="${esc(item.id)}">
          <div class="list-item-top">
            <span class="list-article">${esc(item.article)}</span>
            <span class="pill ${priorityPillClass(item.priority)}">${esc(t(`priority_${item.priority}`))}</span>
          </div>
          <div class="list-name">${esc(item.name)}</div>
          <div class="list-meta">
            <span>${esc(item.catalogId)}</span>
            ${gaugeBadge ? `<span class="pill pill-mono" style="padding:0 6px;font-size:10.5px">${esc(gaugeBadge)}</span>` : ""}
            <span>${esc(t(`reason_${item.reason}`))}</span>
            ${item.status !== "OPEN" ? `<span class="pill ${statusPillClass(item.status)}" style="padding:0 6px;font-size:10.5px">${esc(t(`status_${item.status}`))}</span>` : ""}
          </div>
        </button>`;
      })
      .join("") +
    (matches.length > MAX_LIST
      ? `<div class="list-truncated">${esc(t("truncatedHint", { n: MAX_LIST, total: matches.length }))}</div>`
      : "");

  pane.querySelectorAll<HTMLButtonElement>(".list-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedBacklogId = btn.dataset.id!;
      pane.querySelectorAll(".list-item").forEach((el) => el.classList.remove("selected"));
      btn.classList.add("selected");
      showBacklogDetail(selectedBacklogId);
    });
  });

  return matches;
}

function showBacklogDetail(itemId: string): void {
  const pane = document.getElementById("backlog-detail")!;
  const item = (searchIndex.trackBacklog ?? []).find((x) => x.id === itemId);
  if (!item) {
    loadedBacklogId = null;
    pane.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
    return;
  }
  loadedBacklogId = item.id;

  const existingCat = apiIndex.tracks.find((c) => c.id === item.catalogId);
  const gaugeText = [item.gaugeMm, ...(item.additionalGaugesMm ?? [])].join(" / ");
  const scaleText = item.gaugeDesignation ?? item.scale;

  const relatedHtml = item.relatedRefs?.length
    ? item.relatedRefs
        .map(
          (ref) =>
            `<button type="button" class="btn-link mono" data-jump-track="${esc(ref)}" style="margin-right:8px">${esc(ref)}</button>`
        )
        .join("")
    : "";

  const knownRows = item.knownSpecs
    ? Object.entries(item.knownSpecs)
        .map(([k, v]) => `<tr><th class="mono">${esc(k)}</th><td class="mono">${esc(v)}</td></tr>`)
        .join("")
    : "";

  pane.innerHTML = `
    <div class="detail-header">
      <div>
        <span class="pill pill-mono pill-accent">${esc(item.id)}</span>
        <h2>${esc(item.name)}</h2>
        <div class="pill-row">
          <span class="pill ${statusPillClass(item.status)}">${esc(t(`status_${item.status}`))}</span>
          <span class="pill ${priorityPillClass(item.priority)}">${esc(t(`priority_${item.priority}`))}</span>
          <span class="pill">${esc(t(`reason_${item.reason}`))}</span>
          ${item.expectedKind ? `<span class="pill pill-mono">${esc(item.expectedKind)}</span>` : ""}
          ${!existingCat ? `<span class="pill pill-warn">${esc(t("backlogNewSystemBadge"))}</span>` : ""}
        </div>
      </div>
      <div class="detail-actions">
        <button type="button" class="btn btn-sm" id="btn-copy-backlog-link">${esc(t("copyLink"))}</button>
        <button type="button" class="btn btn-sm" id="btn-copy-backlog-json">${esc(t("copyJson"))}</button>
        <button type="button" class="btn btn-sm btn-primary" id="btn-contribute-backlog">${esc(t("backlogContribute"))}</button>
      </div>
    </div>

    <div class="backlog-callout">
      <div class="backlog-callout-title">${esc(t("backlogNeededInfo"))}</div>
      <p>${esc(item.neededInfo)}</p>
    </div>

    <div class="section-block">
      <h3>${esc(t("backlogMeta"))}</h3>
      <table class="kv-table">
        <tbody>
          ${kvRow("catalogId", `${esc(item.catalogId)}${existingCat ? ` (${esc(existingCat.name)})` : ""}`, undefined, true, "backlog")}
          ${kvRow("article", esc(item.article), undefined, true, "backlog")}
          ${item.makerRef || existingCat?.makerRef ? kvRow("makerRef", renderMakerBadge(item.makerRef ?? existingCat?.makerRef, item.maker ?? existingCat?.maker), "makerRef", false, "backlog") : ""}
          ${kvRow("scale / gauge", `${esc(scaleText)}, ${esc(gaugeText)} mm`, undefined, true, "backlog")}
          ${item.expectedKind ? kvRow("expectedKind", esc(item.expectedKind), undefined, true, "backlog") : ""}
          ${kvRow("reason", `${esc(t(`reason_${item.reason}`))} <span class="mono" style="color:var(--muted);font-size:11.5px">(${esc(item.reason)})</span>`, undefined, false, "backlog")}
          ${kvRow("priority", esc(t(`priority_${item.priority}`)), undefined, false, "backlog")}
          ${kvRow("status", esc(t(`status_${item.status}`)), undefined, false, "backlog")}
          ${relatedHtml ? kvRow("relatedRefs", relatedHtml, undefined, true, "backlog") : ""}
          ${item.origin ? kvRow("origin", esc(item.origin), undefined, true, "backlog") : ""}
          ${item.note ? kvRow("note", esc(item.note), undefined, false, "backlog") : ""}
        </tbody>
      </table>
    </div>

    ${
      knownRows
        ? `<div class="section-block">
            <h3>${esc(t("backlogKnownSpecs"))}</h3>
            <table class="kv-table"><tbody>${knownRows}</tbody></table>
          </div>`
        : ""
    }

    ${rawJsonBlock(item)}
  `;

  document.getElementById("btn-copy-backlog-link")?.addEventListener("click", (e) => {
    void copyPermalink(e.currentTarget as HTMLButtonElement, "backlog", item.id);
  });
  document.getElementById("btn-copy-backlog-json")?.addEventListener("click", async (e) => {
    await navigator.clipboard.writeText(JSON.stringify(item, null, 2));
    (e.currentTarget as HTMLButtonElement).textContent = t("copied");
  });
  wireMakerJumpButtons(pane);
  if (getActiveTab() === "backlog") syncUrlHash("backlog", item.id);

  document.getElementById("btn-contribute-backlog")?.addEventListener("click", () => {
    openReportModal({
      mode: "missing",
      domain: "track",
      catalog: item.catalogId,
      article: item.article,
      itemName: item.name,
      values: {
        catalog: item.catalogId,
        article: item.article,
        name: item.name,
        scale: item.scale,
        maker: item.maker ?? existingCat?.maker ?? "",
      },
      initialComment: `Backlog (${item.reason}): ${item.neededInfo}`,
    });
  });

  pane.querySelectorAll<HTMLButtonElement>("[data-jump-track]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ref = btn.dataset.jumpTrack!;
      const target = searchIndex.tracks.find((x) => x.id === ref);
      if (!target) return;
      if (globalGaugeFilter && !matchesGaugeFilter(target, globalGaugeFilter)) {
        globalGaugeFilter = "";
        saveGaugeFilter("");
        syncGlobalGaugeUi();
        populateFilters();
      }
      selectedTrackId = target.id;
      selectedTrackStateIdx = undefined;
      switchToTab("tracks");
      renderTrackList();
      void showTrackDetail(target.catalogId, target.id);
    });
  });
}

function applyGlobalGaugeFilter(preferTurnout = false): void {
  populateFilters();
  const trackMatches = renderTrackList();
  const vehicleMatches = renderVehicleList();
  const backlogMatches = renderBacklogList();

  if (!trackMatches.some((x) => x.id === selectedTrackId)) {
    const nextTrack =
      (preferTurnout ? trackMatches.find((x) => x.kind === "TURNOUT") : undefined) ?? trackMatches[0];
    selectedTrackId = nextTrack?.id ?? null;
    selectedTrackStateIdx = undefined;
    renderTrackList();
  }
  if (!vehicleMatches.some((x) => x.id === selectedVehicleId)) {
    selectedVehicleId = vehicleMatches[0]?.id ?? null;
    renderVehicleList();
  }
  if (!backlogMatches.some((x) => x.id === selectedBacklogId)) {
    selectedBacklogId = backlogMatches[0]?.id ?? null;
    renderBacklogList();
  }

  const activeTab = getActiveTab();
  if (activeTab === "tracks") {
    const tItem = selectedTrackId ? searchIndex.tracks.find((x) => x.id === selectedTrackId) : undefined;
    if (tItem) {
      void showTrackDetail(tItem.catalogId, tItem.id);
    } else {
      destroyActive3d();
      loadedTrackId = null;
      document.getElementById("track-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
    }
  } else if (activeTab === "vehicles") {
    const vItem = selectedVehicleId ? searchIndex.vehicles.find((x) => x.id === selectedVehicleId) : undefined;
    if (vItem) {
      void showVehicleDetail(vItem.catalogId, vItem.id);
    } else {
      destroyActive3d();
      loadedVehicleId = null;
      document.getElementById("vehicle-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
    }
  } else if (activeTab === "signals" && signalsLoaded) {
    renderSignalList();
    showSignalDetail();
  } else if (activeTab === "backlog") {
    if (selectedBacklogId) showBacklogDetail(selectedBacklogId);
    else {
      loadedBacklogId = null;
      document.getElementById("backlog-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
    }
  }
  if (activeTab === "layouts" || layoutsLoaded) {
    void refreshLayoutsTab();
  }
}

function setGlobalGaugeFilter(next: string): void {
  globalGaugeFilter = next;
  saveGaugeFilter(next);
  syncGlobalGaugeUi();
  applyGlobalGaugeFilter();
}

function switchToTab(target: string): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>(".tab");
  tabs.forEach((x) => {
    const active = x.dataset.tab === target;
    x.classList.toggle("active", active);
    x.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll<HTMLElement>(".view").forEach((v) => {
    const match = v.id === `view-${target}`;
    v.hidden = !match;
    v.classList.toggle("active", match);
  });
  if (target !== "tracks" && target !== "vehicles" && target !== "prototypes") destroyActive3d();
  if (target === "tracks") {
    const tItem = selectedTrackId ? searchIndex?.tracks.find((x) => x.id === selectedTrackId) : undefined;
    if (tItem) {
      if (loadedTrackId !== tItem.id || trackPreviewMode === "3d") {
        void showTrackDetail(tItem.catalogId, tItem.id);
      }
    } else {
      loadedTrackId = null;
      document.getElementById("track-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
    }
  }
  if (target === "vehicles") {
    const vItem = selectedVehicleId ? searchIndex?.vehicles.find((x) => x.id === selectedVehicleId) : undefined;
    if (vItem) {
      if (loadedVehicleId !== vItem.id || vehiclePreviewMode === "3d") {
        void showVehicleDetail(vItem.catalogId, vItem.id);
      }
    } else {
      loadedVehicleId = null;
      document.getElementById("vehicle-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
    }
  }
  if (target === "prototypes") {
    if (!selectedPrototypeId && searchIndex?.prototypes?.length) {
      selectedPrototypeId = searchIndex.prototypes[0].id;
    }
    renderPrototypeList();
    if (selectedPrototypeId) {
      const pItem = searchIndex?.prototypes.find((x) => x.id === selectedPrototypeId);
      if (pItem) void showPrototypeDetail(pItem.catalogId, pItem.id);
    }
  }
  if (target === "manufacturers") {
    if (!selectedManufacturerId && searchIndex?.manufacturers?.length) {
      selectedManufacturerId = searchIndex.manufacturers[0].id;
    }
    renderManufacturerList();
    if (selectedManufacturerId) showManufacturerDetail(selectedManufacturerId);
  }
  if (target === "railways") {
    if (!selectedRailwayId && searchIndex?.railways?.length) {
      selectedRailwayId = searchIndex.railways[0].id;
    }
    renderRailwayList();
    if (selectedRailwayId) showRailwayDetail(selectedRailwayId);
  }
  if (target === "signals") void loadSignalsTab();
  if (target === "digital") void loadDigitalTab();
  if (target === "layouts") void loadLayoutsTab();
  if (target === "backlog") {
    const matches = renderBacklogList();
    if (!matches.some((x) => x.id === selectedBacklogId)) {
      selectedBacklogId = matches[0]?.id ?? null;
      renderBacklogList();
    }
    if (selectedBacklogId) {
      if (loadedBacklogId !== selectedBacklogId) showBacklogDetail(selectedBacklogId);
    } else {
      loadedBacklogId = null;
      document.getElementById("backlog-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
    }
  }
  if (target === "tools" && apiIndex) {
    renderToolsTab({ fetchJson, getTrackCatalogUrls: () => apiIndex.tracks.map((c) => ({ id: c.id, url: c.url })) });
    syncUrlHash("tools");
  }
  if (target === "docs") {
    renderDocsTab();
    syncUrlHash("docs");
  }
  if (target === "api") {
    renderApiTab();
    syncUrlHash("api");
  }
  if (target === "digital") syncUrlHash("digital");
}

function wireTabs(): void {
  document.querySelectorAll<HTMLButtonElement>(".tab").forEach((tab) => {
    tab.addEventListener("click", () => switchToTab(tab.dataset.tab!));
  });
}

function populateFilters(): void {
  const trackCatalogs = apiIndex.tracks.filter((c) => matchesGaugeFilter(c, globalGaugeFilter));
  const scopedTracks = searchIndex.tracks.filter((i) => matchesGaugeFilter(i, globalGaugeFilter));
  fillSelect(
    "track-catalog-filter",
    t("allCatalogs"),
    trackCatalogs.map((c) => ({ value: c.id, label: `${c.name} (${c.itemCount ?? 0})` }))
  );
  fillSelect(
    "track-kind-filter",
    t("allKinds"),
    uniqueSorted(scopedTracks.map((i) => i.kind)).map((v) => ({ value: v, label: v }))
  );

  const vehicleCatalogs = apiIndex.vehicles.filter((c) => matchesGaugeFilter(c, globalGaugeFilter));
  const scopedVehicles = searchIndex.vehicles.filter((v) => matchesGaugeFilter(v, globalGaugeFilter));
  fillSelect(
    "vehicle-catalog-filter",
    t("allCatalogs"),
    vehicleCatalogs.map((c) => ({ value: c.id, label: `${c.name} (${c.articleCount ?? 0})` }))
  );
  fillSelect(
    "vehicle-kind-filter",
    t("allKinds"),
    uniqueSorted(scopedVehicles.map((v) => v.kind)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "vehicle-category-filter",
    t("allCategories"),
    uniqueSorted(scopedVehicles.map((v) => v.category)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "vehicle-era-filter",
    t("allEras"),
    uniqueSorted(scopedVehicles.flatMap((v) => v.eras ?? [])).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "vehicle-digital-filter",
    t("allDigital"),
    uniqueSorted(scopedVehicles.map((v) => v.digitalDecoder)).map((v) => ({ value: v, label: v }))
  );

  fillSelect(
    "prototype-catalog-filter",
    t("allCatalogs"),
    (apiIndex.prototypes ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.itemCount ?? 0})` }))
  );
  fillSelect(
    "prototype-kind-filter",
    t("allKinds"),
    uniqueSorted((searchIndex.prototypes ?? []).map((p) => p.kind)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "prototype-traction-filter",
    t("allTractions"),
    uniqueSorted((searchIndex.prototypes ?? []).map((p) => p.traction)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "prototype-era-filter",
    t("allEras"),
    uniqueSorted((searchIndex.prototypes ?? []).flatMap((p) => p.eras ?? [])).map((v) => ({ value: v, label: v }))
  );

  fillSelect(
    "manufacturer-domain-filter",
    t("allDomains"),
    uniqueSorted((searchIndex.manufacturers ?? []).flatMap((m) => m.domains ?? [])).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "manufacturer-country-filter",
    t("allCountries"),
    uniqueSorted((searchIndex.manufacturers ?? []).map((m) => m.country)).map((v) => ({ value: v, label: v }))
  );

  fillSelect(
    "railway-country-filter",
    t("allCountries"),
    uniqueSorted((searchIndex.railways ?? []).flatMap((r) => r.countries ?? [])).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "railway-kind-filter",
    t("allKinds"),
    uniqueSorted((searchIndex.railways ?? []).map((r) => r.kind)).map((v) => ({ value: v, label: v }))
  );
  fillSelect(
    "railway-era-filter",
    t("allEras"),
    uniqueSorted((searchIndex.railways ?? []).flatMap((r) => r.eras ?? [])).map((v) => ({ value: v, label: v }))
  );

  const scopedBacklog = (searchIndex.trackBacklog ?? []).filter((b) => matchesGaugeFilter(b, globalGaugeFilter));
  const backlogCatCounts = new Map<string, number>();
  for (const b of scopedBacklog) {
    backlogCatCounts.set(b.catalogId, (backlogCatCounts.get(b.catalogId) ?? 0) + 1);
  }
  fillSelect(
    "backlog-catalog-filter",
    t("allCatalogs"),
    [...backlogCatCounts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([cid, cnt]) => {
        const meta = apiIndex.tracks.find((c) => c.id === cid);
        return { value: cid, label: `${meta ? meta.name : cid} (${cnt})` };
      })
  );
  fillSelect(
    "backlog-reason-filter",
    t("allReasons"),
    (["MISSING_GEOMETRY", "MISSING_SYSTEM", "MISSING_SOURCE", "NEEDS_MEASUREMENT", "SET_OR_PART"] as const)
      .filter((r) => scopedBacklog.some((b) => b.reason === r))
      .map((r) => ({ value: r, label: t(`reason_${r}`) }))
  );
  fillSelect(
    "backlog-priority-filter",
    t("allPriorities"),
    (["HIGH", "MEDIUM", "LOW"] as const).map((p) => ({ value: p, label: t(`priority_${p}`) }))
  );
  fillSelect(
    "backlog-status-filter",
    t("allStatuses"),
    (["OPEN", "BLOCKED", "OUT_OF_SCOPE"] as const).map((s) => ({ value: s, label: t(`status_${s}`) }))
  );
  if (!backlogStatusInitialized) {
    const statusSel = document.getElementById("backlog-status-filter") as HTMLSelectElement | null;
    if (statusSel) statusSel.value = "OPEN";
    backlogStatusInitialized = true;
  }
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
        populateGlobalGaugeFilter();
        populateFilters();
        renderTrackList();
        renderVehicleList();
        renderPrototypeList();
        renderManufacturerList();
        renderRailwayList();
        renderBacklogList();
        const activeTab = getActiveTab();
        if (activeTab === "tracks") {
          const tItem = selectedTrackId ? searchIndex.tracks.find((x) => x.id === selectedTrackId) : undefined;
          if (tItem) void showTrackDetail(tItem.catalogId, tItem.id);
          else document.getElementById("track-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
        } else if (activeTab === "vehicles") {
          const vItem = selectedVehicleId ? searchIndex.vehicles.find((x) => x.id === selectedVehicleId) : undefined;
          if (vItem) void showVehicleDetail(vItem.catalogId, vItem.id);
          else document.getElementById("vehicle-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
        } else if (activeTab === "prototypes" && selectedPrototypeId) {
          const pItem = (searchIndex.prototypes ?? []).find((x) => x.id === selectedPrototypeId);
          if (pItem) void showPrototypeDetail(pItem.catalogId, pItem.id);
        } else if (activeTab === "manufacturers" && selectedManufacturerId) {
          showManufacturerDetail(selectedManufacturerId);
        } else if (activeTab === "railways" && selectedRailwayId) {
          showRailwayDetail(selectedRailwayId);
        } else if (activeTab === "signals" && signalsLoaded) {
          populateSignalFilters();
          renderSignalList();
          showSignalDetail();
        } else if (activeTab === "digital" && digitalLoaded) {
          renderDigitalTab();
        } else if (activeTab === "backlog") {
          if (selectedBacklogId) showBacklogDetail(selectedBacklogId);
          else document.getElementById("backlog-detail")!.innerHTML = `<div class="empty-state">${esc(emptyGaugeMessage())}</div>`;
        }
        if (layoutsLoaded) {
          void refreshLayoutsTab();
        }
        renderDocsTab();
        if (!document.getElementById("view-tools")?.hidden) {
          renderToolsTab({ fetchJson, getTrackCatalogUrls: () => apiIndex.tracks.map((c) => ({ id: c.id, url: c.url })) });
        }
      }
    });
  });

  applyStaticTranslations();
  initReportModal();
  wireTabs();

  document.getElementById("btn-report-missing")?.addEventListener("click", () => {
    const tab = getActiveTab();
    const domain =
      tab === "prototypes"
        ? "prototype"
        : tab === "vehicles"
          ? "vehicle"
          : tab === "signals"
            ? "signal"
            : tab === "digital"
              ? "digital"
              : "track";
    openReportModal({ mode: "missing", domain });
  });

  try {
    [apiIndex, searchIndex] = await Promise.all([
      fetchJson<ApiIndex>("./api/v0.1/index.json"),
      fetchJson<SearchIndex>("./data/search-index.json"),
    ]);
    manufacturerById.clear();
    for (const m of searchIndex.manufacturers ?? []) {
      manufacturerById.set(m.id, m);
    }
    railwayById.clear();
    for (const r of searchIndex.railways ?? []) {
      railwayById.set(r.id, r);
    }
    try {
      fieldDescriptions = await fetchJson<Record<FieldDomain, Record<string, string>>>("./data/field-descriptions.json");
    } catch {
      // optional metadata
    }
    globalGaugeFilter = loadSavedGaugeFilter();
    populateGlobalGaugeFilter();
    document.getElementById("global-gauge-filter")?.addEventListener("change", (e) => {
      setGlobalGaugeFilter((e.currentTarget as HTMLSelectElement).value);
    });
    document.getElementById("global-gauge-reset")?.addEventListener("click", () => {
      setGlobalGaugeFilter("");
    });
    ["track-search", "track-catalog-filter", "track-kind-filter"].forEach((id) =>
      document.getElementById(id)?.addEventListener("input", renderTrackList)
    );
    ["vehicle-search", "vehicle-catalog-filter", "vehicle-kind-filter", "vehicle-category-filter", "vehicle-era-filter", "vehicle-digital-filter"].forEach(
      (id) => document.getElementById(id)?.addEventListener("input", renderVehicleList)
    );
    ["prototype-search", "prototype-catalog-filter", "prototype-kind-filter", "prototype-traction-filter", "prototype-era-filter"].forEach(
      (id) => document.getElementById(id)?.addEventListener("input", renderPrototypeList)
    );
    ["manufacturer-search", "manufacturer-domain-filter", "manufacturer-country-filter"].forEach(
      (id) => document.getElementById(id)?.addEventListener("input", renderManufacturerList)
    );
    ["railway-search", "railway-country-filter", "railway-kind-filter", "railway-era-filter"].forEach(
      (id) => document.getElementById(id)?.addEventListener("input", renderRailwayList)
    );
    document.querySelectorAll<HTMLButtonElement>("[data-signal-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        signalSubMode = btn.dataset.signalMode as "prototypes" | "articles";
        selectedSignalAspectIdx = 0;
        renderSignalList();
        showSignalDetail();
      });
    });
    ["signal-search", "signal-country-filter", "signal-system-filter", "signal-construction-filter"].forEach((id) =>
      document.getElementById(id)?.addEventListener("input", () => {
        renderSignalList();
        showSignalDetail();
      })
    );
    document.getElementById("digital-search")?.addEventListener("input", renderDigitalTab);
    ["backlog-search", "backlog-catalog-filter", "backlog-reason-filter", "backlog-priority-filter", "backlog-status-filter"].forEach(
      (id) =>
        document.getElementById(id)?.addEventListener("input", () => {
          const matches = renderBacklogList();
          if (getActiveTab() === "backlog") {
            if (!matches.some((x) => x.id === selectedBacklogId)) {
              selectedBacklogId = matches[0]?.id ?? null;
              renderBacklogList();
            }
            if (selectedBacklogId) showBacklogDetail(selectedBacklogId);
            else {
              loadedBacklogId = null;
              document.getElementById("backlog-detail")!.innerHTML = `<div class="empty-state">${esc(t("noResults"))}</div>`;
            }
          }
        })
    );
    renderPrototypeList();
    renderManufacturerList();
    renderRailwayList();
    const routed = window.location.hash ? await navigateToHash(window.location.hash) : false;
    if (!routed) {
      applyGlobalGaugeFilter(true);
    } else {
      populateFilters();
      renderTrackList();
      renderVehicleList();
      renderBacklogList();
    }
    portalInitialized = true;
    window.addEventListener("hashchange", () => {
      if (!applyingHash) void navigateToHash(window.location.hash);
    });
  } catch (e) {
    setStatus(`Error loading OpenModelRail data: ${(e as Error).message}`);
  }
}

void init();
