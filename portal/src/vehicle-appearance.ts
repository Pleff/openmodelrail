export type BodyStyle =
  | "STEAM_TENDER"
  | "STEAM_TANK"
  | "BOX"
  | "SLOPE"
  | "MODERN"
  | "CENTER_CAB"
  | "SHUNTER"
  | "CROCODILE"
  | "RAILBUS"
  | "STREAMLINED"
  | "COACH"
  | "FREIGHT";

export type FreightSubtype = "TANK" | "HOPPER" | "OPEN" | "FLAT" | "BOX" | "SLIDING" | "REEFER" | "CONTAINER";

export type Span01 = [number, number];

export interface VehicleLivery {
  body: string;
  secondary?: string;
  roof?: string;
  chassis?: string;
  wheels?: string;
  stripe?: string;
  label?: string;
}

export interface AppearanceWheel {
  pos: number;
  diameterMm: number;
  spokes?: boolean;
  driven?: boolean;
}

export interface SteamDetails {
  boilerDiameterMm?: number;
  boilerCenterHeightMm?: number;
  windDeflectors?: "NONE" | "WAGNER" | "WITTE";
  domes?: number;
  tenderStyle?: "NONE" | "BOX" | "TUB";
  tenderCab?: boolean;
  tenderFrame?: "BOGIES" | "RIGID";
  fuel?: "COAL" | "OIL";
  chimneyStyle?: "STANDARD" | "GIESL";
  feedwaterHeater?: "NONE" | "MIXING";
  waterTankCutout?: "NONE" | "SHORT" | "LONG";
  frostProtection?: boolean;
  streamlined?: boolean;
  domeCover?: boolean;
  highDeflectors?: boolean;
  boxpok?: boolean;
  locoFraction?: number;
}

export interface VehicleAppearance {
  bodyStyle: BodyStyle;
  widthMm?: number;
  heightMm?: number;
  frontSlope?: number;
  splitHeight?: number;
  cabLayout?: "FRONT" | "BOTH_ENDS";
  articulated?: boolean;
  roofAC?: boolean;
  collectorWidths?: ("NARROW" | "WIDE")[];
  pantographStyles?: ("DIAMOND" | "SINGLE_ARM")[];
  exhaustHoods?: "PAIRED" | "OFFSET" | "SEPARATE" | "TURBINE";
  roofFans?: "TWIN" | "LARGE";
  pantographs?: number[];
  pantographStyle?: "DIAMOND" | "SINGLE_ARM";
  windows?: Span01[];
  louvres?: Span01[];
  bogies?: Span01[];
  wheels?: AppearanceWheel[];
  steam?: SteamDetails;
}

// Roof positions along the vehicle. Paired exhausts overlap in side elevation.
export function roofFittings(app: VehicleAppearance) {
  const fans = app.roofFans === "LARGE" ? [0.31] : app.roofFans === "TWIN" ? [0.26, 0.36] : [];
  const hoods = app.exhaustHoods === "OFFSET" ? [0.51, 0.61]
    : app.exhaustHoods === "SEPARATE" ? [0.35, 0.59]
    : app.exhaustHoods === "PAIRED" ? [0.56, 0.56] : [];
  return { fans, hoods };
}

const DOUBLE_DECK_RE =
  /(?:doppelstock|double[- ]?deck|ic\s*2000|\bdosto\b|twindexx|dbpza|dabpza|dbbzfa|dbpbzfa|\bdbz\b|\bdabz\b|dbmu|dbmue|\bkiss\b|rabe\s*502|\b4705\b|\b4706\b)/i;

const CONTROL_TRAILER_RE = /\b(?:steuerwagen|driving\s+trailer|dvt)\b/i;
const MULTI_SET_NAME_RE = /\b(?:set|wagenset|zugpackung|zugset|triebzug|[2-9]-?tlg|[2-9]-?teilig|[2-9]er[- ]?set)\b/i;
const STAKE_CAR_RE =
  /rungenwagen|langholz|drehschemel|\br(?:s|mms|es|lmms|02|10|20)\b|\bk(?:s|b|bs|lmm)\b|\bs(?:nps|ps|amm|s)\b/i;
const NO_STAKE_FLAT_RE =
  /autotransport|tieflade|schwerlast|taschenwagen|kranwagen|container|behälter|wechselbrücke|offs|laae|sdgg|sggm/i;
const PRESSURE_GAS_TANK_RE = /\b(?:zags|zacns|zagkks|druckgas)\b/i;
const GAS_TANK_WAGON_RE = /\bgaskesselwagen\b/i;

function parseRgb(hex: string): [number, number, number] | null {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function isDoubleDeck(
  visual: Pick<ResolvedVehicleVisual, "heightMm" | "prototypeClass"> & { isDoubleDeckCar?: boolean }
): boolean {
  return (
    Boolean(visual.isDoubleDeckCar) ||
    visual.heightMm >= 4550 ||
    DOUBLE_DECK_RE.test(visual.prototypeClass ?? "")
  );
}

export interface ResolvedVehicleVisual {
  appearance: VehicleAppearance;
  livery: Required<Pick<VehicleLivery, "body" | "roof" | "chassis" | "wheels">> &
    Pick<VehicleLivery, "secondary" | "stripe" | "label">;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  prototypeGaugeMm: number;
  freightSubtype: FreightSubtype;
  isElectric: boolean;
  isBaggage: boolean;
  isControlTrailer: boolean;
  isRailcar: boolean;
  hasStakes: boolean;
  isPressureGasTank: boolean;
  isDoubleDeckCar: boolean;
  isPrototypeSpecific: boolean;
  hasInferredLivery: boolean;
  prototypeClass?: string;
  /** Relative positions of car joints when this body stands for several coupled cars of a set. */
  joints?: number[];
}

export interface ResolveVisualInput {
  prototype?: {
    class?: string;
    kind?: string;
    category?: string;
    traction?: string;
    axleFormula?: string;
    lengthMm?: number;
    eras?: string[];
    railways?: string[];
    railwayRefs?: string[];
    appearance?: VehicleAppearance;
    livery?: VehicleLivery;
  };
  unit?: {
    kind?: string;
    category?: string;
    traction?: string;
    axleFormula?: string;
    lengthMm?: number;
    eras?: string[];
    railways?: string[];
    railwayRefs?: string[];
    name?: string;
    appearance?: VehicleAppearance;
    livery?: VehicleLivery;
  };
  article?: {
    name?: string;
    category?: string;
    eras?: string[];
    railways?: string[];
    railwayRefs?: string[];
    appearance?: VehicleAppearance;
    livery?: VehicleLivery;
  };
  scale?: string;
  scaleRatio?: number;
  gaugeMm?: number;
  prototypeGaugeMm?: number;
}

const SCALE_PROTO_GAUGE_TABLE: Record<string, Array<[number, number]>> = {
  H0: [
    [16.5, 1435],
    [12, 1000],
    [10.5, 914],
    [9, 750],
    [6.5, 600],
  ],
  OO: [
    [16.5, 1435],
    [12, 914],
    [9, 750],
  ],
  N: [
    [9, 1435],
    [6.5, 1000],
    [4.5, 750],
  ],
  TT: [
    [12, 1435],
    [9, 1000],
    [6.5, 750],
  ],
  Z: [[6.5, 1435]],
  "0": [
    [32, 1435],
    [22.5, 1000],
    [16.5, 750],
  ],
  "1": [
    [45, 1435],
    [32, 1000],
  ],
  G: [[45, 1000]],
  IIm: [[45, 1000]],
  S: [[22.5, 1435]],
};

function normalizeScaleCode(scale?: string): string | undefined {
  if (!scale) return undefined;
  const trimmed = scale.trim();
  if (!trimmed) return undefined;
  if (trimmed === "HO") return "H0";
  if (trimmed === "O") return "0";
  if (trimmed === "IIm") return "G";
  return trimmed;
}

export function resolvePrototypeGaugeMm(opts: {
  scale?: string;
  scaleRatio?: number;
  gaugeMm?: number;
  prototypeGaugeMm?: number;
  widthMm?: number;
}): number {
  if (typeof opts.prototypeGaugeMm === "number" && Number.isFinite(opts.prototypeGaugeMm) && opts.prototypeGaugeMm > 0) {
    return Math.round(opts.prototypeGaugeMm);
  }
  const scale = normalizeScaleCode(opts.scale);
  if (scale && typeof opts.gaugeMm === "number" && Number.isFinite(opts.gaugeMm) && opts.gaugeMm > 0) {
    const entries = SCALE_PROTO_GAUGE_TABLE[scale];
    if (entries) {
      for (const [modelMm, protoMm] of entries) {
        if (Math.abs(opts.gaugeMm - modelMm) < 0.05) return protoMm;
      }
    }
  }
  if (
    typeof opts.gaugeMm === "number" &&
    Number.isFinite(opts.gaugeMm) &&
    opts.gaugeMm > 0 &&
    typeof opts.scaleRatio === "number" &&
    Number.isFinite(opts.scaleRatio) &&
    opts.scaleRatio > 0
  ) {
    return Math.max(500, Math.min(1676, Math.round(opts.gaugeMm * opts.scaleRatio)));
  }
  if (typeof opts.widthMm === "number" && Number.isFinite(opts.widthMm) && opts.widthMm > 0) {
    if (opts.widthMm < 1600) return 600;
    if (opts.widthMm < 2150) return 750;
    if (opts.widthMm < 2560) return 1000;
  }
  return 1435;
}

function loadingGaugeFactors(prototypeGaugeMm: number): {
  widthFactor: number;
  heightFactor: number;
  wheelFactor: number;
} {
  if (prototypeGaugeMm >= 1300) return { widthFactor: 1, heightFactor: 1, wheelFactor: 1 };
  if (prototypeGaugeMm >= 900) return { widthFactor: 0.82, heightFactor: 0.83, wheelFactor: 0.78 };
  if (prototypeGaugeMm >= 675) return { widthFactor: 0.72, heightFactor: 0.76, wheelFactor: 0.65 };
  return { widthFactor: 0.44, heightFactor: 0.56, wheelFactor: 0.42 };
}

function parseSimpleAxleFormula(formula?: string): { rigid?: number; bogies?: [number, number] } | null {
  if (!formula) return null;
  const f = formula.trim().replace(/[()]/g, "").replace(/\s+/g, "");
  if (!f) return null;
  if (/^(1|A|Ao)$/i.test(f)) return { rigid: 1 };
  if (/^(B|Bo|2)$/i.test(f)) return { rigid: 2 };
  if (/^(C|Co|3)$/i.test(f)) return { rigid: 3 };
  if (/^(D|Do|4)$/i.test(f)) return { rigid: 4 };
  if (/^(Bo'?Bo'|B'?B'|2'?2'|B'?2'|2'?B')$/i.test(f)) return { bogies: [2, 2] };
  if (/^(Co'?Co'|C'?C'|3'?3')$/i.test(f)) return { bogies: [3, 3] };
  return null;
}

function synthesizeWheelsFromAxleFormula(
  axleFormula: string | undefined,
  fallbackWheels: AppearanceWheel[],
  fallbackBogies: Span01[] | undefined,
  wheelDiaMm: number,
  driven: boolean,
  spokes: boolean
): { wheels: AppearanceWheel[]; bogies?: Span01[] } {
  const parsed = parseSimpleAxleFormula(axleFormula);
  if (!parsed) return { wheels: fallbackWheels, bogies: fallbackBogies };
  const makeWheel = (pos: number): AppearanceWheel => ({
    pos,
    diameterMm: wheelDiaMm,
    ...(driven ? { driven: true } : {}),
    ...(spokes ? { spokes: true } : {}),
  });
  if (parsed.rigid !== undefined) {
    const positions =
      parsed.rigid === 1
        ? [0.5]
        : parsed.rigid === 2
          ? [0.25, 0.75]
          : parsed.rigid === 3
            ? [0.22, 0.5, 0.78]
            : [0.18, 0.39, 0.61, 0.82];
    return { wheels: positions.map(makeWheel), bogies: undefined };
  }
  if (parsed.bogies?.[0] === 2 && parsed.bogies?.[1] === 2) {
    return {
      bogies: [[0.14, 0.35], [0.65, 0.86]],
      wheels: [0.17, 0.32, 0.68, 0.83].map(makeWheel),
    };
  }
  return {
    bogies: [[0.12, 0.37], [0.63, 0.88]],
    wheels: [0.15, 0.245, 0.34, 0.66, 0.755, 0.85].map(makeWheel),
  };
}

const DEFAULT_LIVERIES: Record<string, VehicleLivery> = {
  STEAM: { body: "#1f2226", roof: "#17191d", chassis: "#9e2320", wheels: "#b02621", label: "Schwarz / Rot" },
  ELECTRIC: { body: "#244d7a", roof: "#7d8288", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#d0d5da", label: "Elektro-Standard" },
  DIESEL: { body: "#7a2326", roof: "#7d8288", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#d8dce0", label: "Diesel-Standard" },
  RAILCAR: { body: "#8c262a", roof: "#858a90", chassis: "#2d3138", wheels: "#2d3138", stripe: "#e4d8bd", label: "Triebwagen-Rot" },
  PASSENGER: { body: "#2d5a3b", roof: "#7b8085", chassis: "#282c32", wheels: "#282c32", stripe: "#c8cdd2", label: "Reisezug-Grün" },
  DINING: { body: "#8c1d24", roof: "#7d8288", chassis: "#282c32", wheels: "#282c32", stripe: "#d4af37", label: "Speisewagen-Rot" },
  SLEEPING: { body: "#1e3a6d", roof: "#7d8288", chassis: "#282c32", wheels: "#282c32", stripe: "#d4af37", label: "Schlafwagen-Blau" },
  BAGGAGE: { body: "#2d5a3b", roof: "#7b8085", chassis: "#282c32", wheels: "#282c32", label: "Gepäckwagen-Grün" },
  BOX: { body: "#7a3e28", roof: "#6d7175", chassis: "#2b2e33", wheels: "#2b2e33", label: "Güterwagen-Braun" },
  SLIDING: { body: "#8b3b2c", roof: "#767a7e", chassis: "#2b2e33", wheels: "#2b2e33", label: "Schiebewand-Braun" },
  REEFER: { body: "#dcdfd8", roof: "#7e8286", chassis: "#2f3338", wheels: "#2f3338", label: "Kühlwagen-Weiß" },
  TANK: { body: "#454a50", roof: "#5c6268", chassis: "#272a2f", wheels: "#272a2f", label: "Kessel-Grau" },
  HOPPER: { body: "#6d482e", roof: "#5a3c26", chassis: "#2a2d32", wheels: "#2a2d32", label: "Schüttgut-Braun" },
  OPEN: { body: "#6f3e29", roof: "#5c3423", chassis: "#2a2d32", wheels: "#2a2d32", label: "O-Wagen-Braun" },
  FLAT: { body: "#5c4b39", roof: "#5c4b39", chassis: "#2c3035", wheels: "#2c3035", label: "Flachwagen" },
  CONTAINER: { body: "#2d608e", roof: "#245076", chassis: "#2c3035", wheels: "#2c3035", stripe: "#d4dce4", label: "Container-Blau" },
};

function inferFreightSubtype(category: string, name: string, protoCategory?: string): FreightSubtype {
  const n = name.toLowerCase();
  const effCat =
    category && !["OTHER", "FREIGHT", "FREIGHTMIX", "UNIVERSAL"].includes(category)
      ? category
      : (protoCategory ?? category);
  if (effCat === "TANK" || /kesselwagen|tankwagen|silo|staubgut/.test(n)) return "TANK";
  if (effCat === "HOPPER" || /schüttgut|selbstentlade|erzwagen|trichter|hopper|schwenkdach|tadgs?|tads|tdgs?|getreidesilo/.test(n)) return "HOPPER";
  if (/container|tragwagen|taschenwagen|wechselbrücke|sggm|sdgg/.test(n)) return "CONTAINER";
  if (/schiebewand|haubenwagen|teleskop|schiebedach|kmmks/.test(n)) return "SLIDING";
  if (/kühlwagen|interfrigo|bieran|bierwagen/.test(n)) return "REEFER";
  if (effCat === "OPEN" || /offener güterwagen|hochbord|niederbord/.test(n)) return "OPEN";
  if (effCat === "FLAT" || /flachwagen|rungenwagen|schwerlast|tieflade/.test(n)) return "FLAT";
  return "BOX";
}

function inferLiveryFromMetadata(
  text: string,
  railway: string,
  isSteam: boolean,
  isCar = false,
  hasProtoLivery = false
): VehicleLivery | null {
  const t = `${text} ${railway}`.toLowerCase();
  if (isSteam) {
    if (/bayer|s\s*3\/6|k[.-]?bay|grün/.test(t) && !/güter/.test(t)) {
      return { body: "#2d5a3b", secondary: "#1f2226", roof: "#1c1f24", chassis: "#9e2320", wheels: "#b02621", stripe: "#c49a3a", label: "Grün / Schwarz" };
    }
    if (/preuß|k[.-]?p[.-]?e[.-]?v|kpev|oliv/.test(t)) {
      return { body: "#4b5539", secondary: "#1f2226", roof: "#1c1f24", chassis: "#8d2420", wheels: "#9f2822", label: "Preußisch Oliv/Rot" };
    }
    if (/fotolack|fotoanstrich|grau/.test(t)) {
      return { body: "#7f848a", roof: "#5f646a", chassis: "#3b3f45", wheels: "#555a60", label: "Fotolack Grau" };
    }
    return null;
  }

  if (isCar) {
    if (/\bic\s*2000\b/.test(t)) {
      return { body: "#e5e7eb", secondary: "#1f2937", roof: "#6b7280", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#c81e1e", label: "SBB IC2000" };
    }
    if (/\bmetronom\b/.test(t)) {
      return { body: "#eef1f5", secondary: "#1b467a", roof: "#1b467a", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#e6b800", label: "Metronom Weiß / Blau / Gelb" };
    }
  } else if (!hasProtoLivery && /\bmetronom\b/.test(t)) {
    return { body: "#eef1f5", secondary: "#1b467a", roof: "#1b467a", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#e6b800", label: "Metronom Weiß / Blau / Gelb" };
  }
  if (/\bouigo\b/.test(t)) {
    return { body: "#2096c4", secondary: "#d82678", roof: "#6e747a", chassis: "#2e333a", wheels: "#2e333a", stripe: "#f0f2f4", label: "OUIGO Türkis / Pink" };
  }
  if (/\bthalys\b/.test(t)) {
    return { body: "#7b1d2e", secondary: "#b8bdc4", roof: "#6e747a", chassis: "#2e333a", wheels: "#2e333a", stripe: "#e0e3e7", label: "Thalys Bordeaux" };
  }
  if (/\b(?:tgv|inoui|eurostar)\b/.test(t) && !/orange/.test(t)) {
    return { body: "#d9dde2", secondary: "#2a3548", roof: "#7e848b", chassis: "#2e333a", wheels: "#2e333a", stripe: "#c41e3a", label: "TGV / Eurostar Silber" };
  }
  if (/\bxmpr\b/.test(t)) {
    return { body: "#e8ecef", secondary: "#1b7a58", roof: "#787e85", chassis: "#2e3339", wheels: "#2e3339", stripe: "#1e4a7a", label: "FS XMPR" };
  }

  if (/verkehrsrot/.test(t)) {
    return { body: "#bf1e24", roof: "#7a8086", chassis: "#363b42", wheels: "#363b42", stripe: "#f0f2f4", label: "Verkehrsrot" };
  }
  if (/orientrot/.test(t)) {
    return { body: "#b5262a", roof: "#7a8086", chassis: "#30343a", wheels: "#30343a", stripe: "#eceff2", label: "Orientrot" };
  }
  if (/ozeanblau/.test(t) || (/\bbeige\b/.test(t) && /\bblau\b/.test(t))) {
    return { body: "#2a5d73", secondary: "#dfd2b2", roof: "#7d8288", chassis: "#2d3138", wheels: "#2d3138", stripe: "#dfd2b2", label: "Ozeanblau / Beige" };
  }
  if (/\btee\b|rheingold/.test(t) && /rot|beige|elfenbein/.test(t)) {
    return { body: "#9c1e22", secondary: "#e2d4b0", roof: "#8c9298", chassis: "#2b2f36", wheels: "#2b2f36", stripe: "#d4b06a", label: "TEE Rot / Beige" };
  }
  if (/kobaltblau/.test(t)) {
    return { body: "#1e4175", roof: "#8c9298", chassis: "#2a2e35", wheels: "#2a2e35", stripe: "#c9cfd6", label: "Kobaltblau" };
  }
  if (/bordeaux/.test(t)) {
    return { body: "#7f232c", roof: "#84898f", chassis: "#30343a", wheels: "#30343a", stripe: "#e4d8bd", label: "Bordeauxrot" };
  }
  if (/blutorange/.test(t)) {
    return { body: "#c8461c", roof: "#90959a", chassis: "#30343a", wheels: "#30343a", stripe: "#e8e3d6", label: "Blutorange" };
  }
  if (/purpurrot|altrot/.test(t)) {
    return { body: "#6f1f24", roof: "#7f848a", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#d7dbe0", label: "Purpurrot" };
  }
  if (/mintgrün|mint/.test(t)) {
    return { body: "#3c8c80", secondary: "#e2e6e4", roof: "#7a8086", chassis: "#32373d", wheels: "#32373d", stripe: "#e2e6e4", label: "Mintgrün" };
  }
  if (/silberling|silber/.test(t)) {
    return { body: "#c4c9ce", roof: "#7b8086", chassis: "#2e3238", wheels: "#2e3238", stripe: "#3b4046", label: "Silber" };
  }
  if (/tannengrün|chromoxid|flaschengrün|\bgrün\b/.test(t)) {
    return { body: "#294d36", roof: "#777c82", chassis: "#292d33", wheels: "#292d33", stripe: "#c2c7cc", label: "Grün" };
  }
  if (/cargo|railion/.test(t)) {
    return { body: "#bc2025", roof: "#6d7278", chassis: "#32363d", wheels: "#32363d", stripe: "#e8ebee", label: "Cargo Rot" };
  }
  if (/\bgelb\b/.test(t)) {
    return { body: "#d4a626", roof: "#74797e", chassis: "#2f3339", wheels: "#2f3339", stripe: "#343940", label: "Gelb" };
  }
  if (/\bice\b/.test(t)) {
    return { body: "#d5d8dc", secondary: "#b82226", roof: "#8a9096", chassis: "#343940", wheels: "#343940", stripe: "#b82226", label: "ICE Lichtgrau / Rot" };
  }
  if (
    isCar &&
    !/\bic\s*2000\b/.test(t) &&
    (/\b(?:ic|ec)[ -]?(?:wagen|reisezugwagen|großraumwagen|abteilwagen|steuerwagen|speisewagen|bordbistro)\b/.test(t) ||
      (/\b(?:ic|ec)\b/.test(t) && /db\s*ag|fernverkehr/.test(t)))
  ) {
    return { body: "#dce0e4", roof: "#7e848a", chassis: "#32373d", wheels: "#32373d", stripe: "#c41e22", label: "DB IC Lichtgrau / Verkehrsrot" };
  }
  if (/\bweiß\b|\bweiss\b/.test(t)) {
    return { body: "#d8dcd9", roof: "#7f848a", chassis: "#30343a", wheels: "#30343a", label: "Weiß" };
  }
  if (/\bblau\b/.test(t)) {
    return { body: "#244d82", roof: "#82878d", chassis: "#2c3036", wheels: "#2c3036", stripe: "#d5dae0", label: "Blau" };
  }
  if (/\brot\b/.test(t)) {
    return { body: "#9c2626", roof: "#7c8187", chassis: "#2d3137", wheels: "#2d3137", stripe: "#e2e5e8", label: "Rot" };
  }
  if (isCar && /kühlwagen|bierwagen|interfrigo/.test(t) && !/braun|schwarz/.test(t)) {
    return { body: "#e5e7e2", roof: "#7e8286", chassis: "#2f3338", wheels: "#2f3338", label: "Kühlwagen-Weiß" };
  }
  return null;
}

// Drawing fallback only: types without a documented height keep the proportions of their body style.
const DRAWN_HEIGHT_MM: Record<string, number> = { FREIGHT: 3900, RAILBUS: 3500, SHUNTER: 3500 };

// Passenger-carrying cars without own appearance are drawn as coaches.
const COACH_CATEGORIES = new Set(["PASSENGER", "CONTROL_TRAILER", "DINING", "SLEEPING"]);

function synthesizeGenericAppearance(
  kind: string,
  category: string,
  traction: string,
  lengthMm: number,
  freightSubtype: FreightSubtype,
  axleFormula: string | undefined,
  prototypeGaugeMm: number,
  name = ""
): VehicleAppearance {
  const { widthFactor, heightFactor, wheelFactor } = loadingGaugeFactors(prototypeGaugeMm);
  const sw = (mm: number) => Math.round(mm * widthFactor);
  const sh = (mm: number) => Math.round(mm * heightFactor);
  const sd = (mm: number) => Math.max(300, Math.round(mm * wheelFactor));
  const isDoubleDeckName = DOUBLE_DECK_RE.test(name);
  const forceBogies = /\bdrehgestell/i.test(name);

  if (category === "STEAM" || traction === "STEAM") {
    const isTank = lengthMm < 15000;
    const defaultTankWheels: AppearanceWheel[] =
      lengthMm < 6500
        ? [
            { pos: 0.28, diameterMm: sd(1000), spokes: true, driven: true },
            { pos: 0.72, diameterMm: sd(1000), spokes: true, driven: true },
          ]
        : lengthMm < 8800
          ? [
              { pos: 0.22, diameterMm: sd(1150), spokes: true, driven: true },
              { pos: 0.50, diameterMm: sd(1150), spokes: true, driven: true },
              { pos: 0.78, diameterMm: sd(1150), spokes: true, driven: true },
            ]
          : [
              { pos: 0.16, diameterMm: sd(900), spokes: true },
              { pos: 0.34, diameterMm: sd(1450), spokes: true, driven: true },
              { pos: 0.50, diameterMm: sd(1450), spokes: true, driven: true },
              { pos: 0.66, diameterMm: sd(1450), spokes: true, driven: true },
              { pos: 0.84, diameterMm: sd(900), spokes: true },
            ];
    const tankWheels = isTank
      ? synthesizeWheelsFromAxleFormula(axleFormula, defaultTankWheels, undefined, sd(1100), true, true).wheels
      : [
          { pos: 0.12, diameterMm: sd(900), spokes: true },
          { pos: 0.24, diameterMm: sd(1550), spokes: true, driven: true },
          { pos: 0.35, diameterMm: sd(1550), spokes: true, driven: true },
          { pos: 0.46, diameterMm: sd(1550), spokes: true, driven: true },
          { pos: 0.69, diameterMm: sd(1000), spokes: true },
          { pos: 0.77, diameterMm: sd(1000), spokes: true },
          { pos: 0.85, diameterMm: sd(1000), spokes: true },
          { pos: 0.92, diameterMm: sd(1000), spokes: true },
        ];
    return {
      bodyStyle: isTank ? "STEAM_TANK" : "STEAM_TENDER",
      widthMm: sw(3000),
      heightMm: sh(4300),
      steam: {
        boilerDiameterMm: sh(1650),
        boilerCenterHeightMm: sh(2850),
        windDeflectors: isTank ? "NONE" : "WITTE",
        domes: 2,
        tenderStyle: isTank ? "NONE" : "BOX",
        locoFraction: isTank ? 1.0 : 0.61,
      },
      wheels: tankWheels,
    };
  }

  if (category === "ELECTRIC" || (kind === "LOCO" && traction === "ELECTRIC")) {
    const running = synthesizeWheelsFromAxleFormula(
      axleFormula,
      [
        { pos: 0.17, diameterMm: sd(1250) },
        { pos: 0.32, diameterMm: sd(1250) },
        { pos: 0.68, diameterMm: sd(1250) },
        { pos: 0.83, diameterMm: sd(1250) },
      ],
      [[0.14, 0.35], [0.65, 0.86]],
      sd(1250),
      false,
      false
    );
    return {
      bodyStyle: "BOX",
      widthMm: sw(3050),
      heightMm: sh(4380),
      frontSlope: 0.04,
      pantographs: [0.28, 0.72],
      pantographStyle: "SINGLE_ARM",
      windows: [[0.08, 0.14], [0.86, 0.92]],
      louvres: [[0.25, 0.40], [0.60, 0.75]],
      bogies: running.bogies,
      wheels: running.wheels,
    };
  }

  if (category === "DIESEL" || (kind === "LOCO" && traction === "DIESEL")) {
    const parsedAxles = parseSimpleAxleFormula(axleFormula);
    const isShunter = lengthMm < 7500 || (lengthMm < 9500 && parsedAxles?.rigid === 2);
    const isShort = !isShunter && lengthMm < 13000;
    const bodyStyle: BodyStyle = isShunter ? "SHUNTER" : isShort ? "CENTER_CAB" : "SLOPE";
    const defaultDia = sd(isShunter ? 950 : isShort ? 1100 : 1000);
    const fallbackWheels = isShunter
      ? [
          { pos: 0.25, diameterMm: defaultDia, driven: true },
          { pos: 0.75, diameterMm: defaultDia, driven: true },
        ]
      : isShort
        ? [
            { pos: 0.22, diameterMm: defaultDia, driven: true },
            { pos: 0.50, diameterMm: defaultDia, driven: true },
            { pos: 0.78, diameterMm: defaultDia, driven: true },
          ]
        : [
            { pos: 0.17, diameterMm: defaultDia },
            { pos: 0.33, diameterMm: defaultDia },
            { pos: 0.67, diameterMm: defaultDia },
            { pos: 0.83, diameterMm: defaultDia },
          ];
    const fallbackBogies: Span01[] | undefined = isShunter || isShort ? undefined : [[0.14, 0.36], [0.64, 0.86]];
    const running = synthesizeWheelsFromAxleFormula(
      axleFormula,
      fallbackWheels,
      fallbackBogies,
      defaultDia,
      isShunter || isShort,
      false
    );
    return {
      bodyStyle,
      widthMm: sw(3020),
      heightMm: sh(isShunter ? 3500 : 4250),
      frontSlope: isShunter || isShort ? 0 : 0.08,
      windows: isShunter ? [[0.62, 0.88]] : isShort ? [[0.38, 0.54]] : [[0.10, 0.16], [0.84, 0.90]],
      louvres: isShunter
        ? [[0.10, 0.50]]
        : isShort
          ? [[0.10, 0.31], [0.61, 0.89]]
          : [[0.28, 0.43], [0.57, 0.72]],
      bogies: running.bogies,
      wheels: running.wheels,
    };
  }

  if (kind === "LOCO" && traction === "HYBRID") {
    const isCoCo = lengthMm >= 21000 || /co'?co'/i.test(axleFormula ?? "");
    const defaultDia = sd(1200);
    const running = synthesizeWheelsFromAxleFormula(
      axleFormula,
      isCoCo
        ? [
            { pos: 0.14, diameterMm: defaultDia },
            { pos: 0.24, diameterMm: defaultDia },
            { pos: 0.34, diameterMm: defaultDia },
            { pos: 0.66, diameterMm: defaultDia },
            { pos: 0.76, diameterMm: defaultDia },
            { pos: 0.86, diameterMm: defaultDia },
          ]
        : [
            { pos: 0.17, diameterMm: defaultDia },
            { pos: 0.32, diameterMm: defaultDia },
            { pos: 0.68, diameterMm: defaultDia },
            { pos: 0.83, diameterMm: defaultDia },
          ],
      isCoCo ? [[0.11, 0.37], [0.63, 0.89]] : [[0.14, 0.35], [0.65, 0.86]],
      defaultDia,
      false,
      false
    );
    return {
      bodyStyle: "MODERN",
      widthMm: sw(3050),
      heightMm: sh(4320),
      frontSlope: 0.08,
      pantographs: [0.26, 0.74],
      pantographStyle: "SINGLE_ARM",
      exhaustHoods: "OFFSET",
      windows: [[0.08, 0.14], [0.86, 0.92]],
      louvres: [[0.24, 0.42], [0.58, 0.76]],
      bogies: running.bogies,
      wheels: running.wheels,
    };
  }

  if (kind === "LOCO") {
    const isShunter = lengthMm < 9500 || category === "SHUNTING";
    const isShort = !isShunter && lengthMm < 13500;
    const bodyStyle: BodyStyle = isShunter ? "SHUNTER" : isShort ? "CENTER_CAB" : "SLOPE";
    const defaultDia = sd(isShunter ? 950 : isShort ? 1100 : 1050);
    const fallbackWheels = isShunter
      ? [
          { pos: 0.25, diameterMm: defaultDia, driven: true },
          { pos: 0.75, diameterMm: defaultDia, driven: true },
        ]
      : isShort
        ? [
            { pos: 0.22, diameterMm: defaultDia, driven: true },
            { pos: 0.50, diameterMm: defaultDia, driven: true },
            { pos: 0.78, diameterMm: defaultDia, driven: true },
          ]
        : [
            { pos: 0.17, diameterMm: defaultDia },
            { pos: 0.33, diameterMm: defaultDia },
            { pos: 0.67, diameterMm: defaultDia },
            { pos: 0.83, diameterMm: defaultDia },
          ];
    const fallbackBogies: Span01[] | undefined = isShunter || isShort ? undefined : [[0.14, 0.36], [0.64, 0.86]];
    const running = synthesizeWheelsFromAxleFormula(
      axleFormula,
      fallbackWheels,
      fallbackBogies,
      defaultDia,
      isShunter || isShort,
      false
    );
    return {
      bodyStyle,
      widthMm: sw(3020),
      heightMm: sh(isShunter ? 3500 : 4250),
      frontSlope: isShunter || isShort ? 0 : 0.08,
      windows: isShunter ? [[0.62, 0.88]] : isShort ? [[0.38, 0.54]] : [[0.10, 0.16], [0.84, 0.90]],
      louvres: isShunter
        ? [[0.10, 0.50]]
        : isShort
          ? [[0.10, 0.31], [0.61, 0.89]]
          : [[0.28, 0.43], [0.57, 0.72]],
      bogies: running.bogies,
      wheels: running.wheels,
    };
  }

  if (category === "RAILCAR" || kind === "RAILCAR") {
    const running = synthesizeWheelsFromAxleFormula(
      axleFormula,
      [
        { pos: 0.19, diameterMm: sd(950) },
        { pos: 0.27, diameterMm: sd(950) },
        { pos: 0.73, diameterMm: sd(950) },
        { pos: 0.81, diameterMm: sd(950) },
      ],
      [[0.15, 0.31], [0.69, 0.85]],
      sd(950),
      false,
      false
    );
    return {
      bodyStyle: "STREAMLINED",
      widthMm: sw(2950),
      heightMm: sh(isDoubleDeckName ? 4630 : 4050),
      frontSlope: 0.14,
      ...(traction === "ELECTRIC" ? { pantographs: [0.22], pantographStyle: "SINGLE_ARM" as const } : {}),
      windows: [[0.12, 0.90]],
      bogies: running.bogies,
      wheels: running.wheels,
    };
  }

  if (COACH_CATEGORIES.has(category) || category === "BAGGAGE") {
    const isLong = lengthMm >= 17000 || (prototypeGaugeMm < 1300 && lengthMm >= 11500) || forceBogies;
    const coachDia = sd(isLong ? 920 : 950);
    const running = synthesizeWheelsFromAxleFormula(
      axleFormula,
      isLong
        ? [
            { pos: 0.14, diameterMm: coachDia },
            { pos: 0.23, diameterMm: coachDia },
            { pos: 0.77, diameterMm: coachDia },
            { pos: 0.86, diameterMm: coachDia },
          ]
        : [
            { pos: 0.23, diameterMm: coachDia },
            { pos: 0.77, diameterMm: coachDia },
          ],
      isLong ? [[0.11, 0.26], [0.74, 0.89]] : undefined,
      coachDia,
      false,
      false
    );
    return {
      bodyStyle: "COACH",
      widthMm: sw(2880),
      heightMm: sh(isDoubleDeckName ? 4630 : 4050),
      windows: category === "BAGGAGE" ? [[0.08, 0.16], [0.84, 0.92]] : [[0.08, 0.92]],
      bogies: running.bogies,
      wheels: running.wheels,
    };
  }

  const isBogieWagon = lengthMm >= 13500 || freightSubtype === "CONTAINER" || freightSubtype === "SLIDING" || forceBogies;
  const freightDia = sd(920);
  const running = synthesizeWheelsFromAxleFormula(
    axleFormula,
    isBogieWagon
      ? [
          { pos: 0.15, diameterMm: freightDia },
          { pos: 0.25, diameterMm: freightDia },
          { pos: 0.75, diameterMm: freightDia },
          { pos: 0.85, diameterMm: freightDia },
        ]
      : [
          { pos: 0.24, diameterMm: freightDia },
          { pos: 0.76, diameterMm: freightDia },
        ],
    isBogieWagon ? [[0.12, 0.28], [0.72, 0.88]] : undefined,
    freightDia,
    false,
    false
  );
  return {
    bodyStyle: "FREIGHT",
    widthMm: sw(2920),
    heightMm: freightSubtype === "FLAT" ? sh(1300) : freightSubtype === "OPEN" ? sh(2850) : sh(3950),
    bogies: running.bogies,
    wheels: running.wheels,
  };
}

function defaultLengthFor(category: string, kind: string, traction: string): number {
  if (traction === "STEAM" || category === "STEAM") return 21500;
  if (traction === "ELECTRIC" || category === "ELECTRIC") return 18000;
  if (traction === "DIESEL" || category === "DIESEL") return 16400;
  if (kind === "LOCO") return 18000;
  if (category === "RAILCAR" || kind === "RAILCAR") return 20000;
  if (COACH_CATEGORIES.has(category)) return 26400;
  if (category === "BAGGAGE") return 21000;
  return 11500;
}

export function resolveVehicleVisual(input: ResolveVisualInput): ResolvedVehicleVisual {
  const proto = input.prototype;
  const unit = input.unit;
  const article = input.article;

  const kind = (unit?.kind ?? proto?.kind ?? "CAR").toUpperCase();
  const category = (unit?.category ?? article?.category ?? proto?.category ?? "").toUpperCase();
  const traction = (unit?.traction ?? proto?.traction ?? "NONE").toUpperCase();
  const name = `${unit?.name ?? ""} ${article?.name ?? ""}`.trim();
  const hasModelContext = Boolean(unit || article);
  const modelRailway = (unit?.railways ?? unit?.railwayRefs ?? article?.railways ?? article?.railwayRefs ?? []).join(" ");
  const railway = hasModelContext ? modelRailway : (proto?.railways ?? proto?.railwayRefs ?? []).join(" ");
  const scaleRatio = input.scaleRatio ?? 160;

  const freightSubtype = inferFreightSubtype(category, name, proto?.category);
  // Drawing fallback only: tank engines without a documented length are sized by their axle count.
  const protoTankAxles = proto?.appearance?.bodyStyle === "STEAM_TANK" ? proto.appearance.wheels?.length : undefined;
  const lengthMm =
    proto?.lengthMm ??
    (unit?.lengthMm
      ? Math.round(unit.lengthMm * scaleRatio)
      : protoTankAxles
        ? 3500 + 1800 * protoTankAxles
        : defaultLengthFor(category, kind, traction));

  const explicitAppearance = unit?.appearance ?? article?.appearance;
  const prototypeGaugeMm = resolvePrototypeGaugeMm({
    scale: input.scale,
    scaleRatio: input.scaleRatio,
    gaugeMm: input.gaugeMm,
    prototypeGaugeMm: input.prototypeGaugeMm,
    widthMm: explicitAppearance?.widthMm ?? proto?.appearance?.widthMm,
  });
  const { widthFactor, heightFactor } = loadingGaugeFactors(prototypeGaugeMm);
  const axleFormula = unit?.axleFormula ?? proto?.axleFormula;
  const isPrototypeSpecific = Boolean(explicitAppearance || proto?.appearance);
  const appearance =
    explicitAppearance ??
    proto?.appearance ??
    synthesizeGenericAppearance(kind, category, traction, lengthMm, freightSubtype, axleFormula, prototypeGaugeMm, name);

  const combinedText = `${name} ${proto?.class ?? ""}`.trim();
  const isSteam = appearance.bodyStyle === "STEAM_TENDER" || appearance.bodyStyle === "STEAM_TANK";
  const isElectric =
    (appearance.pantographs?.length ?? 0) > 0 ||
    category === "ELECTRIC" ||
    traction === "ELECTRIC";
  const isBaggage = category === "BAGGAGE";
  const isRailcar = kind === "RAILCAR" || category === "RAILCAR";
  const isCar = kind === "CAR" && !isRailcar;
  const isControlTrailer =
    category === "CONTROL_TRAILER" ||
    (isCar && !MULTI_SET_NAME_RE.test(name) && CONTROL_TRAILER_RE.test(name));
  const hasStakes =
    appearance.bodyStyle === "FREIGHT" &&
    freightSubtype === "FLAT" &&
    STAKE_CAR_RE.test(combinedText) &&
    !NO_STAKE_FLAT_RE.test(combinedText);
  const effectiveEras = new Set((unit?.eras ?? article?.eras ?? proto?.eras ?? []).map((e) => e.toUpperCase()));
  const hasModernEra = effectiveEras.has("IV") || effectiveEras.has("V") || effectiveEras.has("VI");
  const isPressureGasTank =
    appearance.bodyStyle === "FREIGHT" &&
    freightSubtype === "TANK" &&
    (PRESSURE_GAS_TANK_RE.test(combinedText) || (GAS_TANK_WAGON_RE.test(combinedText) && hasModernEra));
  const isDoubleDeckCar =
    (appearance.bodyStyle === "COACH" || appearance.bodyStyle === "STREAMLINED") &&
    DOUBLE_DECK_RE.test(combinedText);

  const protoLivery = proto?.livery;
  const explicitLivery = unit?.livery ?? article?.livery;
  const inferredLivery =
    !explicitLivery && (hasModelContext || !protoLivery)
      ? inferLiveryFromMetadata(name, hasModelContext ? modelRailway : railway, isSteam, isCar, Boolean(protoLivery))
      : null;

  let adaptedProtoLivery: VehicleLivery | null = null;
  if (hasModelContext && !explicitLivery && !inferredLivery && protoLivery) {
    const modelEras = new Set((unit?.eras ?? article?.eras ?? []).map((e) => e.toUpperCase()));
    const rgb = parseRgb(protoLivery.body);
    if (
      isSteam &&
      rgb &&
      (rgb[0] > 0x45 || rgb[1] > 0x45 || rgb[2] > 0x45) &&
      (modelEras.has("III") || modelEras.has("IV")) &&
      !modelEras.has("I") &&
      !modelEras.has("II") &&
      !/museum|grün|oliv|bayer|preuß|k\.bay|k\.p\.e\.v|fotolack|grau|blau|rot/i.test(name)
    ) {
      const rwLow = railway.toLowerCase();
      if (rwLow.includes("railway:br") || rwLow.includes("british railways")) {
        adaptedProtoLivery = { body: "#1a1d21", roof: "#16181c", chassis: "#1f2226", wheels: "#1f2226", label: "BR Schwarz" };
      } else {
        adaptedProtoLivery = { body: "#1f2226", roof: "#17191d", chassis: "#9e2320", wheels: "#b02621", label: "Schwarz / Rot (Ep. III/IV)" };
      }
    } else if (
      rgb &&
      rgb[1] > rgb[0] + 10 &&
      railway.toLowerCase().includes("rhb") &&
      (modelEras.has("V") || modelEras.has("VI")) &&
      !modelEras.has("I") &&
      !modelEras.has("II") &&
      !modelEras.has("III") &&
      !/grün|historisch|museum/i.test(name)
    ) {
      adaptedProtoLivery = { ...protoLivery, body: "#b81c22", label: "RhB Rot (Ep. V/VI)" };
    } else if (
      rgb &&
      rgb[1] > rgb[0] + 10 &&
      (category === "DINING" || category === "SLEEPING") &&
      proto?.category === "PASSENGER" &&
      !/grün/i.test(name)
    ) {
      adaptedProtoLivery = category === "DINING" ? DEFAULT_LIVERIES.DINING : DEFAULT_LIVERIES.SLEEPING;
    } else if (
      rgb &&
      rgb[1] > rgb[0] + 10 &&
      isCar &&
      (COACH_CATEGORIES.has(category) || proto?.category === "PASSENGER" || proto?.category === "CONTROL_TRAILER") &&
      railway.toLowerCase().includes("railway:db-ag") &&
      (modelEras.has("V") || modelEras.has("VI")) &&
      !modelEras.has("I") &&
      !modelEras.has("II") &&
      !modelEras.has("III") &&
      !modelEras.has("IV") &&
      !/grün|historisch|museum|nostalgie|mint|interregio|s-bahn|city-?bahn|alex|trilex|oberelbe|vvo/i.test(name)
    ) {
      adaptedProtoLivery = {
        body: "#bf1e24",
        roof: "#7a8086",
        chassis: "#363b42",
        wheels: "#363b42",
        stripe: "#f0f2f4",
        label: "DB Verkehrsrot (Ep. V/VI)",
      };
    }
  }

  const fallbackCategoryKey = isSteam
    ? "STEAM"
    : isElectric
      ? "ELECTRIC"
      : category === "DINING"
        ? "DINING"
        : category === "SLEEPING"
          ? "SLEEPING"
          : COACH_CATEGORIES.has(category)
            ? "PASSENGER"
            : category === "BAGGAGE"
              ? "BAGGAGE"
              : kind === "RAILCAR" || category === "RAILCAR"
                ? "RAILCAR"
                : traction === "DIESEL" || category === "DIESEL"
                  ? "DIESEL"
                  : kind === "LOCO"
                    ? "DIESEL"
                    : freightSubtype;
  const baseLivery =
    explicitLivery ??
    inferredLivery ??
    adaptedProtoLivery ??
    protoLivery ??
    DEFAULT_LIVERIES[fallbackCategoryKey] ??
    DEFAULT_LIVERIES.BOX;

  const defaultChassis = isSteam ? "#9e2320" : "#2c3036";
  const livery = {
    body: baseLivery.body,
    secondary: baseLivery.secondary ?? (explicitLivery ? undefined : protoLivery?.secondary),
    roof: baseLivery.roof ?? protoLivery?.roof ?? (isSteam ? "#181b1f" : "#7c8187"),
    chassis: baseLivery.chassis ?? protoLivery?.chassis ?? defaultChassis,
    wheels: baseLivery.wheels ?? baseLivery.chassis ?? protoLivery?.wheels ?? defaultChassis,
    stripe: baseLivery.stripe ?? (explicitLivery ? undefined : protoLivery?.stripe),
    label: baseLivery.label ?? protoLivery?.label,
  };

  let joints: number[] | undefined;
  if (appearance.articulated && (appearance.windows?.length ?? 0) >= 2) {
    const sorted = [...appearance.windows!].sort((a, b) => a[0] - b[0]);
    const derived: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i][0] - sorted[i - 1][1];
      if (gap >= 0.012) derived.push(Number(((sorted[i - 1][1] + sorted[i][0]) / 2).toFixed(4)));
    }
    if (derived.length > 0) joints = derived;
  }

  const drawnHeightFallback = Math.round((DRAWN_HEIGHT_MM[appearance.bodyStyle] ?? 4300) * heightFactor);
  return {
    appearance,
    livery,
    lengthMm: Math.max(1500, lengthMm),
    widthMm: appearance.widthMm ?? Math.round(3000 * widthFactor),
    heightMm: appearance.heightMm ?? drawnHeightFallback,
    prototypeGaugeMm,
    freightSubtype,
    isElectric,
    isBaggage,
    isControlTrailer,
    isRailcar,
    hasStakes,
    isPressureGasTank,
    isDoubleDeckCar,
    isPrototypeSpecific,
    hasInferredLivery: Boolean(!explicitLivery && (inferredLivery || adaptedProtoLivery)),
    prototypeClass: proto?.class,
    ...(joints ? { joints } : {}),
  };
}
