// Minimal zero-dependency TypeScript client for OpenModelRail (omrail) v0.1.
// Supports both local dist/ folders (Node.js) and remote GitHub Pages / static HTTP endpoints.

import fs from "node:fs";
import path from "node:path";

export interface ApiIndexEntry {
  id: string;
  name: string;
  url: string;
  domain?: string;
}

export interface ApiIndex {
  omrail: string;
  status: string;
  tracks: ApiIndexEntry[];
  compatibility: ApiIndexEntry[];
  prototypes: ApiIndexEntry[];
  vehicles: ApiIndexEntry[];
  digital: ApiIndexEntry[];
  layouts: ApiIndexEntry[];
}

export interface TrackItem {
  id: string;
  article: string;
  name: string;
  kind: string;
  hand?: string;
  electric?: { frogType?: string; drive?: string };
  geometry: {
    ports: Array<{ id: string; x: number; y: number; headingDeg: number }>;
    paths: Array<{ id: string; from: string; to: string; lengthMm: number }>;
  };
}

export interface TrackCatalog {
  id: string;
  name: string;
  scale: string;
  gaugeMm: number;
  items: TrackItem[];
}

export interface CvDefinition {
  cv: number;
  bank?: { cv31?: number; cv32?: number };
  name: string;
  description?: string;
  defaultValue?: number;
  min?: number;
  max?: number;
  readOnly?: boolean;
  bitmask?: Array<{ bit: number; name: string; description?: string }>;
}

export interface DecoderItem {
  type: "decoder";
  id: string;
  article: string;
  name: string;
  maker?: string;
  makerRef?: string;
  category: string;
  interface?: string;
  protocols: string[];
  nmraManufacturerId?: number;
  cvs?: CvDefinition[];
  productUrl?: string;
  manualUrl?: string;
}

export interface TurnoutDriveItem {
  type: "turnout-drive";
  id: string;
  article: string;
  name: string;
  maker?: string;
  makerRef?: string;
  driveType: string;
  mounting: string;
  hand?: string;
  frogPolarization?: boolean;
  endSwitch?: boolean;
  feedbackContacts?: number;
  integratedDecoder?: boolean;
  protocols?: string[];
  recommendedDecoderRef?: string;
  universal?: boolean;
  compatibleTrackSystems?: string[];
  productUrl?: string;
}

export interface SignalAspect {
  code: string;
  name: string;
  meaning: string;
  speedLimitKmh?: number;
  lights?: string[];
}

export interface SignalHardwareItem {
  type: "signal-hardware";
  id: string;
  article: string;
  name: string;
  scale: string;
  signalSystemRef: string;
  signalTypeCode: string;
  supportedAspects: string[];
  construction?: string;
  mastType?: string;
  controlMethod: string;
  recommendedDecoderRef?: string;
  productUrl?: string;
}

export interface SignalSystemDoc {
  items: Array<{
    type: "signal-system";
    id: string;
    name: string;
    country: string;
    signalTypes: Array<{
      code: string;
      name: string;
      aspects: SignalAspect[];
    }>;
  }>;
}

export interface PrototypeItem {
  id: string;
  code: string;
  class: string;
  name: string;
  axleFormula: string;
  lengthMm?: number;
  vmaxKmh?: number;
  eras?: string[];
  railways?: string[];
}

export interface VehicleUnit {
  id?: string;
  runningNumber?: string;
  prototypeRef?: string;
  axleFormula?: string;
  vmaxKmh?: number;
  lengthMm?: number;
  eras?: string[];
  railways?: string[];
  digital?: {
    decoder?: string;
    decoderRef?: string;
    interface?: string;
    functions?: Array<{ key: number; label: string; role?: string }>;
  };
}

export interface VehicleArticle {
  id: string;
  article: string;
  name: string;
  prototypeRef?: string;
  src: string;
  certainty?: string;
  productUrl?: string;
  manualUrl?: string;
  units?: VehicleUnit[];
}

type JsonLoader = <T>(relUrl: string) => Promise<T>;

export class OpenModelRailClient {
  private readonly loadJson: JsonLoader;
  private indexCache: ApiIndex | null = null;
  private readonly docCache = new Map<string, unknown>();

  private constructor(loadJson: JsonLoader) {
    this.loadJson = loadJson;
  }

  static fromLocalDist(distDir: string): OpenModelRailClient {
    const resolved = path.resolve(distDir);
    return new OpenModelRailClient(async <T>(relUrl: string) => {
      const clean = relUrl.replace(/^\.\//, "");
      const raw = fs.readFileSync(path.join(resolved, clean), "utf8");
      return JSON.parse(raw) as T;
    });
  }

  static fromRemoteUrl(baseUrl = "https://pleff.github.io/openmodelrail/"): OpenModelRailClient {
    const normalized = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
    return new OpenModelRailClient(async <T>(relUrl: string) => {
      const clean = relUrl.replace(/^\.\//, "");
      const res = await fetch(`${normalized}${clean}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} loading ${clean}`);
      }
      return (await res.json()) as T;
    });
  }

  private async fetchCached<T>(relUrl: string): Promise<T> {
    if (this.docCache.has(relUrl)) return this.docCache.get(relUrl) as T;
    const data = await this.loadJson<T>(relUrl);
    this.docCache.set(relUrl, data);
    return data;
  }

  async getIndex(): Promise<ApiIndex> {
    if (!this.indexCache) {
      this.indexCache = await this.fetchCached<ApiIndex>("./api/v0.1/index.json");
    }
    return this.indexCache;
  }

  async getTrackCatalog(catalogId: string): Promise<TrackCatalog | undefined> {
    const idx = await this.getIndex();
    const entry = idx.tracks.find((t) => t.id === catalogId);
    if (!entry) return undefined;
    return this.fetchCached<TrackCatalog>(entry.url);
  }

  async findCompatibleDrives(
    trackCatalogId: string,
    turnoutHand?: "LEFT" | "RIGHT" | "SYMMETRIC"
  ): Promise<{ systemSpecific: TurnoutDriveItem[]; universal: TurnoutDriveItem[] }> {
    const idx = await this.getIndex();
    const systemSpecific: TurnoutDriveItem[] = [];
    const universal: TurnoutDriveItem[] = [];
    const seenSpecific = new Set<string>();

    for (const entry of idx.digital) {
      if (entry.domain !== "TURNOUT_DRIVE") continue;
      const doc = await this.fetchCached<{ items: TurnoutDriveItem[] }>(entry.url);
      for (const dr of doc.items) {
        const matchesSystem = dr.compatibleTrackSystems?.includes(trackCatalogId) ?? false;
        const matchesHand =
          !turnoutHand ||
          turnoutHand === "SYMMETRIC" ||
          !dr.hand ||
          dr.hand === "UNIVERSAL" ||
          dr.hand === turnoutHand;
        if (matchesSystem && matchesHand) {
          systemSpecific.push(dr);
          seenSpecific.add(dr.id);
        }
      }
      for (const dr of doc.items) {
        if (dr.universal === true && !seenSpecific.has(dr.id)) {
          universal.push(dr);
        }
      }
    }
    return { systemSpecific, universal };
  }

  async getDecoder(decoderId: string): Promise<DecoderItem | undefined> {
    const idx = await this.getIndex();
    for (const entry of idx.digital) {
      if (entry.domain !== "DECODER" && entry.domain !== "ACCESSORY_DECODER") continue;
      const doc = await this.fetchCached<{ items: DecoderItem[] }>(entry.url);
      const found = doc.items.find((d) => d.id === decoderId);
      if (found) return found;
    }
    return undefined;
  }

  async getSignalWithAspects(signalArticleId: string): Promise<
    | {
        hardware: SignalHardwareItem;
        systemName: string;
        aspects: SignalAspect[];
      }
    | undefined
  > {
    const idx = await this.getIndex();
    let hardware: SignalHardwareItem | undefined;
    for (const entry of idx.digital) {
      if (entry.domain !== "SIGNAL_HARDWARE") continue;
      const doc = await this.fetchCached<{ items: SignalHardwareItem[] }>(entry.url);
      hardware = doc.items.find((it) => it.id === signalArticleId);
      if (hardware) break;
    }
    if (!hardware) return undefined;

    for (const entry of idx.digital) {
      if (entry.domain !== "SIGNAL_SYSTEM") continue;
      const doc = await this.fetchCached<SignalSystemDoc>(entry.url);
      const sys = doc.items.find((s) => s.id === hardware!.signalSystemRef);
      if (!sys) continue;
      const sigType = sys.signalTypes.find((st) => st.code === hardware!.signalTypeCode);
      const aspectMap = new Map((sigType?.aspects ?? []).map((a) => [a.code, a]));
      const aspects = hardware.supportedAspects
        .map((code) => aspectMap.get(code))
        .filter((a): a is SignalAspect => a !== undefined);
      return { hardware, systemName: sys.name, aspects };
    }
    return undefined;
  }

  async resolveVehicleWithPrototype(
    vehicleCatalogId: string,
    articleNumber: string
  ): Promise<
    | {
        article: VehicleArticle;
        prototype?: PrototypeItem;
        effective: {
          axleFormula?: string;
          vmaxKmh?: number;
          eras?: string[];
          railways?: string[];
        };
      }
    | undefined
  > {
    const idx = await this.getIndex();
    const vEntry = idx.vehicles.find((v) => v.id === vehicleCatalogId);
    if (!vEntry) return undefined;
    const vDoc = await this.fetchCached<{ articles: VehicleArticle[] }>(vEntry.url);
    const article = vDoc.articles.find((a) => a.article === articleNumber);
    if (!article) return undefined;

    const u0 = article.units?.[0];
    const protoRef = u0?.prototypeRef ?? article.prototypeRef;
    let prototype: PrototypeItem | undefined;
    if (protoRef) {
      for (const pEntry of idx.prototypes) {
        const pDoc = await this.fetchCached<{ prototypes: PrototypeItem[] }>(pEntry.url);
        prototype = pDoc.prototypes.find((p) => p.id === protoRef);
        if (prototype) break;
      }
    }

    // OpenModelRail override rule: explicit model field always overrides prototype field
    return {
      article,
      prototype,
      effective: {
        axleFormula: u0?.axleFormula ?? prototype?.axleFormula,
        vmaxKmh: u0?.vmaxKmh ?? prototype?.vmaxKmh,
        eras: u0?.eras ?? prototype?.eras,
        railways: u0?.railways ?? prototype?.railways,
      },
    };
  }
}
