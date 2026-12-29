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

export function isDoubleDeck(visual: Pick<ResolvedVehicleVisual, "heightMm" | "prototypeClass">): boolean {
  return (
    visual.heightMm >= 4550 ||
    /\b(?:DBpza|DABpza|DBbzfa|DBpbzfa|DBmu|DBmue|Twindexx|Dosto|RABe\s*502|KISS|4705|4706)\b/i.test(
      visual.prototypeClass ?? ""
    )
  );
}

export interface ResolvedVehicleVisual {
  appearance: VehicleAppearance;
  livery: Required<Pick<VehicleLivery, "body" | "roof" | "chassis" | "wheels">> &
    Pick<VehicleLivery, "secondary" | "stripe" | "label">;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  freightSubtype: FreightSubtype;
  isElectric: boolean;
  isBaggage: boolean;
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
  scaleRatio?: number;
}

const DEFAULT_LIVERIES: Record<string, VehicleLivery> = {
  STEAM: { body: "#1f2226", roof: "#17191d", chassis: "#9e2320", wheels: "#b02621", label: "Schwarz / Rot" },
  ELECTRIC: { body: "#244d7a", roof: "#7d8288", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#d0d5da", label: "Elektro-Standard" },
  DIESEL: { body: "#7a2326", roof: "#7d8288", chassis: "#2b2f35", wheels: "#2b2f35", stripe: "#d8dce0", label: "Diesel-Standard" },
  RAILCAR: { body: "#8c262a", roof: "#858a90", chassis: "#2d3138", wheels: "#2d3138", stripe: "#e4d8bd", label: "Triebwagen-Rot" },
  PASSENGER: { body: "#2d5a3b", roof: "#7b8085", chassis: "#282c32", wheels: "#282c32", stripe: "#c8cdd2", label: "Reisezug-Grün" },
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

function inferFreightSubtype(category: string, name: string): FreightSubtype {
  const n = name.toLowerCase();
  if (category === "TANK" || /kesselwagen|tankwagen|silo|staubgut/.test(n)) return "TANK";
  if (category === "HOPPER" || /schüttgut|selbstentlade|erzwagen|trichter|hopper/.test(n)) return "HOPPER";
  if (/container|tragwagen/.test(n)) return "CONTAINER";
  if (/schiebewand|haubenwagen|teleskop/.test(n)) return "SLIDING";
  if (/kühlwagen|interfrigo|bieran/.test(n)) return "REEFER";
  if (category === "OPEN" || /offener güterwagen|hochbord|niederbord/.test(n)) return "OPEN";
  if (category === "FLAT" || /flachwagen|rungenwagen|schwerlast|tieflade/.test(n)) return "FLAT";
  return "BOX";
}

function inferLiveryFromMetadata(text: string, railway: string, isSteam: boolean): VehicleLivery | null {
  const t = `${text} ${railway}`.toLowerCase();
  if (isSteam) {
    if (/bayer|s\s*3\/6|k[.-]?bay|grün/.test(t) && !/güter/.test(t)) {
      return { body: "#2d5a3b", secondary: "#1f2226", roof: "#1c1f24", chassis: "#9e2320", wheels: "#b02621", stripe: "#c49a3a", label: "Grün / Schwarz" };
    }
    if (/preuß|k[.-]?p[.-]?e[.-]?v|kpev|oliv/.test(t)) {
      return { body: "#4b5539", secondary: "#1f2226", roof: "#1c1f24", chassis: "#8d2420", wheels: "#9f2822", label: "Preußisch Oliv/Rot" };
    }
    if (/fotolack|grau/.test(t)) {
      return { body: "#7f848a", roof: "#5f646a", chassis: "#3b3f45", wheels: "#555a60", label: "Fotolack Grau" };
    }
    return null;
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
  if (/\bweiß\b|\bweiss\b/.test(t)) {
    return { body: "#d8dcd9", roof: "#7f848a", chassis: "#30343a", wheels: "#30343a", label: "Weiß" };
  }
  if (/\bblau\b/.test(t)) {
    return { body: "#244d82", roof: "#82878d", chassis: "#2c3036", wheels: "#2c3036", stripe: "#d5dae0", label: "Blau" };
  }
  if (/\brot\b/.test(t)) {
    return { body: "#9c2626", roof: "#7c8187", chassis: "#2d3137", wheels: "#2d3137", stripe: "#e2e5e8", label: "Rot" };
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
  freightSubtype: FreightSubtype
): VehicleAppearance {
  if (category === "STEAM" || traction === "STEAM") {
    const isTank = lengthMm < 15000;
    return {
      bodyStyle: isTank ? "STEAM_TANK" : "STEAM_TENDER",
      widthMm: 3000,
      heightMm: 4300,
      steam: {
        boilerDiameterMm: 1650,
        boilerCenterHeightMm: 2850,
        windDeflectors: isTank ? "NONE" : "WITTE",
        domes: 2,
        tenderStyle: isTank ? "NONE" : "BOX",
        locoFraction: isTank ? 1.0 : 0.61,
      },
      wheels: isTank
        ? [
            { pos: 0.16, diameterMm: 900, spokes: true },
            { pos: 0.34, diameterMm: 1450, spokes: true, driven: true },
            { pos: 0.50, diameterMm: 1450, spokes: true, driven: true },
            { pos: 0.66, diameterMm: 1450, spokes: true, driven: true },
            { pos: 0.84, diameterMm: 900, spokes: true },
          ]
        : [
            { pos: 0.12, diameterMm: 900, spokes: true },
            { pos: 0.24, diameterMm: 1550, spokes: true, driven: true },
            { pos: 0.35, diameterMm: 1550, spokes: true, driven: true },
            { pos: 0.46, diameterMm: 1550, spokes: true, driven: true },
            { pos: 0.69, diameterMm: 1000, spokes: true },
            { pos: 0.77, diameterMm: 1000, spokes: true },
            { pos: 0.85, diameterMm: 1000, spokes: true },
            { pos: 0.92, diameterMm: 1000, spokes: true },
          ],
    };
  }

  if (category === "ELECTRIC" || (kind === "LOCO" && traction === "ELECTRIC")) {
    return {
      bodyStyle: "BOX",
      widthMm: 3050,
      heightMm: 4380,
      frontSlope: 0.04,
      pantographs: [0.28, 0.72],
      pantographStyle: "SINGLE_ARM",
      windows: [[0.08, 0.14], [0.86, 0.92]],
      louvres: [[0.25, 0.40], [0.60, 0.75]],
      bogies: [[0.14, 0.35], [0.65, 0.86]],
      wheels: [
        { pos: 0.17, diameterMm: 1250 },
        { pos: 0.32, diameterMm: 1250 },
        { pos: 0.68, diameterMm: 1250 },
        { pos: 0.83, diameterMm: 1250 },
      ],
    };
  }

  if (category === "DIESEL" || (kind === "LOCO" && traction === "DIESEL")) {
    const isShort = lengthMm < 13000;
    return {
      bodyStyle: isShort ? "CENTER_CAB" : "SLOPE",
      widthMm: 3020,
      heightMm: 4250,
      frontSlope: isShort ? 0 : 0.08,
      windows: isShort ? [[0.38, 0.54]] : [[0.10, 0.16], [0.84, 0.90]],
      louvres: isShort ? [[0.10, 0.31], [0.61, 0.89]] : [[0.28, 0.43], [0.57, 0.72]],
      bogies: isShort ? undefined : [[0.14, 0.36], [0.64, 0.86]],
      wheels: isShort
        ? [
            { pos: 0.22, diameterMm: 1100, driven: true },
            { pos: 0.50, diameterMm: 1100, driven: true },
            { pos: 0.78, diameterMm: 1100, driven: true },
          ]
        : [
            { pos: 0.17, diameterMm: 1000 },
            { pos: 0.33, diameterMm: 1000 },
            { pos: 0.67, diameterMm: 1000 },
            { pos: 0.83, diameterMm: 1000 },
          ],
    };
  }

  if (category === "RAILCAR" || kind === "RAILCAR") {
    return {
      bodyStyle: "STREAMLINED",
      widthMm: 2950,
      heightMm: 4050,
      frontSlope: 0.14,
      windows: [[0.12, 0.90]],
      bogies: [[0.15, 0.31], [0.69, 0.85]],
      wheels: [
        { pos: 0.19, diameterMm: 950 },
        { pos: 0.27, diameterMm: 950 },
        { pos: 0.73, diameterMm: 950 },
        { pos: 0.81, diameterMm: 950 },
      ],
    };
  }

  if (COACH_CATEGORIES.has(category) || category === "BAGGAGE") {
    const isLong = lengthMm >= 17000;
    return {
      bodyStyle: "COACH",
      widthMm: 2880,
      heightMm: 4050,
      windows: category === "BAGGAGE" ? [[0.08, 0.16], [0.84, 0.92]] : [[0.08, 0.92]],
      bogies: isLong ? [[0.11, 0.26], [0.74, 0.89]] : undefined,
      wheels: isLong
        ? [
            { pos: 0.14, diameterMm: 920 },
            { pos: 0.23, diameterMm: 920 },
            { pos: 0.77, diameterMm: 920 },
            { pos: 0.86, diameterMm: 920 },
          ]
        : [
            { pos: 0.23, diameterMm: 950 },
            { pos: 0.77, diameterMm: 950 },
          ],
    };
  }

  const isBogieWagon = lengthMm >= 13500 || freightSubtype === "CONTAINER" || freightSubtype === "SLIDING";
  return {
    bodyStyle: "FREIGHT",
    widthMm: 2920,
    heightMm: freightSubtype === "FLAT" ? 1300 : freightSubtype === "OPEN" ? 2850 : 3950,
    bogies: isBogieWagon ? [[0.12, 0.28], [0.72, 0.88]] : undefined,
    wheels: isBogieWagon
      ? [
          { pos: 0.15, diameterMm: 920 },
          { pos: 0.25, diameterMm: 920 },
          { pos: 0.75, diameterMm: 920 },
          { pos: 0.85, diameterMm: 920 },
        ]
      : [
          { pos: 0.24, diameterMm: 920 },
          { pos: 0.76, diameterMm: 920 },
        ],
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

  const freightSubtype = inferFreightSubtype(category, name);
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
  const isPrototypeSpecific = Boolean(explicitAppearance || proto?.appearance);
  const appearance =
    explicitAppearance ??
    proto?.appearance ??
    synthesizeGenericAppearance(kind, category, traction, lengthMm, freightSubtype);

  const isSteam = appearance.bodyStyle === "STEAM_TENDER" || appearance.bodyStyle === "STEAM_TANK";
  const isElectric =
    (appearance.pantographs?.length ?? 0) > 0 ||
    category === "ELECTRIC" ||
    traction === "ELECTRIC";
  const isBaggage = category === "BAGGAGE";

  const protoLivery = proto?.livery;
  const explicitLivery = unit?.livery ?? article?.livery;
  const inferredLivery =
    !explicitLivery && (hasModelContext || !protoLivery)
      ? inferLiveryFromMetadata(name, hasModelContext ? modelRailway : railway, isSteam)
      : null;
  const fallbackCategoryKey = isSteam
    ? "STEAM"
    : isElectric
      ? "ELECTRIC"
      : COACH_CATEGORIES.has(category)
        ? "PASSENGER"
        : category === "BAGGAGE"
          ? "BAGGAGE"
          : kind === "RAILCAR" || category === "RAILCAR"
            ? "RAILCAR"
            : traction === "DIESEL" || category === "DIESEL"
              ? "DIESEL"
              : freightSubtype;
  const baseLivery =
    explicitLivery ??
    inferredLivery ??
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

  return {
    appearance,
    livery,
    lengthMm: Math.max(5500, lengthMm),
    widthMm: appearance.widthMm ?? 3000,
    heightMm: appearance.heightMm ?? DRAWN_HEIGHT_MM[appearance.bodyStyle] ?? 4300,
    freightSubtype,
    isElectric,
    isBaggage,
    isPrototypeSpecific,
    hasInferredLivery: Boolean(!explicitLivery && inferredLivery),
    prototypeClass: proto?.class,
    ...(joints ? { joints } : {}),
  };
}
