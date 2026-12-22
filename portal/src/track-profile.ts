// Pure track cross-section profile resolver for OpenModelRail portal (2D SVG & 3D WebGL).

export type SleeperMaterial = "WOOD" | "CONCRETE" | "STEEL";
export type TrackStandard = "NEM" | "NMRA" | "FINESCALE" | "PROPRIETARY";
export type ClearanceMode = "NONE" | "NEM102" | "NMRA_CLASSIC" | "NMRA_MODERN";

export interface ClearanceEnvelope {
  mode: Exclude<ClearanceMode, "NONE">;
  label: string;
  widthMm: number;
  heightMm: number;
  catenaryHeightMm?: number;
  polygon: Array<[number, number]>;
}

// Combined NMRA RP-15.1 / NEM 120 reference rail profile dimensions (mm)
const RAIL_CODE_SPECS: Record<
  number,
  { heightMm: number; footWidthMm: number; headWidthMm: number; webWidthMm: number }
> = {
  40: { heightMm: 1.02, footWidthMm: 1.02, headWidthMm: 0.51, webWidthMm: 0.2 },
  55: { heightMm: 1.4, footWidthMm: 1.4, headWidthMm: 0.71, webWidthMm: 0.28 },
  60: { heightMm: 1.52, footWidthMm: 1.5, headWidthMm: 0.76, webWidthMm: 0.3 },
  70: { heightMm: 1.78, footWidthMm: 1.78, headWidthMm: 0.89, webWidthMm: 0.36 },
  75: { heightMm: 1.91, footWidthMm: 1.85, headWidthMm: 0.94, webWidthMm: 0.38 },
  80: { heightMm: 2.03, footWidthMm: 1.8, headWidthMm: 0.9, webWidthMm: 0.38 },
  83: { heightMm: 2.11, footWidthMm: 2.03, headWidthMm: 1.02, webWidthMm: 0.41 },
  100: { heightMm: 2.54, footWidthMm: 2.29, headWidthMm: 1.14, webWidthMm: 0.46 },
  124: { heightMm: 3.15, footWidthMm: 2.9, headWidthMm: 1.45, webWidthMm: 0.52 },
  125: { heightMm: 3.18, footWidthMm: 3.18, headWidthMm: 1.6, webWidthMm: 0.53 },
  143: { heightMm: 3.63, footWidthMm: 3.25, headWidthMm: 1.63, webWidthMm: 0.62 },
  148: { heightMm: 3.76, footWidthMm: 3.35, headWidthMm: 1.68, webWidthMm: 0.66 },
  250: { heightMm: 6.35, footWidthMm: 5.69, headWidthMm: 2.84, webWidthMm: 1.12 },
  332: { heightMm: 8.43, footWidthMm: 7.4, headWidthMm: 3.2, webWidthMm: 1.35 },
};

export interface TrackProfileCatalogInput {
  id: string;
  scale?: string;
  scaleRatio?: number;
  gaugeMm: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  powerSystem?: string;
  standard?: TrackStandard;
  maxFlangeHeightMm?: number;
  flangewayWidthMm?: number;
  railProfile?: string;
  railCode?: number;
  railHeightMm?: number;
  railHeadWidthMm?: number;
  railFootWidthMm?: number;
  buildHeightMm?: number;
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
}

export interface TrackProfileItemInput {
  kind?: string;
  gaugeMm?: number;
  powerSystem?: string;
  multiGauge?: {
    gaugesMm: number[];
    railConfig: "SHARED_RAIL" | "SEPARATE_RAILS";
  };
  sleeper?: TrackProfileCatalogInput["sleeper"];
}

export interface ResolvedTrackProfile {
  catalogId: string;
  scaleRatio: number;
  gaugeMm: number;
  gaugesMm: number[];
  railConfig: "SINGLE" | "SHARED_RAIL" | "SEPARATE_RAILS";
  standard?: TrackStandard;
  maxFlangeHeightMm?: number;
  flangewayWidthMm?: number;
  railCode?: number;
  railHeightMm: number;
  railHeadWidthMm: number;
  railFootWidthMm: number;
  railWebWidthMm: number;
  buildHeightMm: number;
  ballast: {
    integrated: boolean;
    heightMm: number;
    widthMm: number;
    topWidthMm: number;
  };
  sleeper: {
    widthMm: number;
    heightMm: number;
    lengthMm: number;
    pitchMm: number;
    material: SleeperMaterial;
  };
  railPositionsMm: number[];
  hasCenterStuds: boolean;
  railColorHex: string;
  railTopColorHex: string;
  exact: {
    buildHeight: boolean;
    railHeight: boolean;
    railHeadWidth: boolean;
    railFootWidth: boolean;
    ballastHeight: boolean;
    ballastWidth: boolean;
    ballastTopWidth: boolean;
    sleeperWidth: boolean;
    sleeperHeight: boolean;
    sleeperLength: boolean;
    sleeperPitch: boolean;
  };
  allExact: boolean;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

function parseRailHeightFromCode(railProfile?: string): number | undefined {
  if (!railProfile) return undefined;
  const codeMap: Array<[RegExp, number]> = [
    [/Code\s*332/i, 8.5],
    [/Code\s*250/i, 6.35],
    [/Code\s*148/i, 3.8],
    [/Code\s*125/i, 3.2],
    [/Code\s*100/i, 2.5],
    [/Code\s*83/i, 2.1],
    [/Code\s*80/i, 2.0],
    [/Code\s*70/i, 1.8],
    [/Code\s*60/i, 1.5],
    [/Code\s*55/i, 1.4],
    [/Code\s*40/i, 1.0],
  ];
  for (const [re, h] of codeMap) {
    if (re.test(railProfile)) return h;
  }
  const mmMatch = /(\d+(?:[.,]\d+)?)\s*mm/i.exec(railProfile);
  if (mmMatch) {
    const parsed = Number(mmMatch[1].replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0 && parsed < 20) return parsed;
  }
  return undefined;
}

function defaultScaleRatio(scale?: string): number {
  switch (scale) {
    case "Z":
      return 220;
    case "N":
      return 160;
    case "TT":
      return 120;
    case "H0":
    case "HO":
      return 87;
    case "OO":
      return 76;
    case "S":
      return 64;
    case "0":
    case "O":
      return 45;
    case "1":
      return 32;
    case "G":
    case "IIm":
      return 22.5;
    default:
      return 87;
  }
}

export function resolveTrackProfile(
  catalog: TrackProfileCatalogInput,
  item?: TrackProfileItemInput
): ResolvedTrackProfile {
  const scaleRatio = catalog.scaleRatio && catalog.scaleRatio > 0 ? catalog.scaleRatio : defaultScaleRatio(catalog.scale);

  const rawGauges =
    item?.multiGauge?.gaugesMm && item.multiGauge.gaugesMm.length >= 2
      ? [...item.multiGauge.gaugesMm]
      : [item?.gaugeMm ?? catalog.gaugeMm, ...(item?.gaugeMm !== undefined ? [] : catalog.additionalGaugesMm ?? [])];
  const gaugesMm = [...new Set(rawGauges.filter((g) => Number.isFinite(g) && g > 0))].sort((a, b) => b - a);
  const maxGauge = gaugesMm[0] ?? catalog.gaugeMm;

  const railConfig: "SINGLE" | "SHARED_RAIL" | "SEPARATE_RAILS" =
    gaugesMm.length > 1
      ? (item?.multiGauge?.railConfig ?? "SHARED_RAIL")
      : "SINGLE";

  const railCode =
    typeof catalog.railCode === "number" && Number.isInteger(catalog.railCode) && catalog.railCode > 0
      ? catalog.railCode
      : undefined;
  const codeSpec = railCode !== undefined ? RAIL_CODE_SPECS[railCode] : undefined;
  const hasExactRailHeight = typeof catalog.railHeightMm === "number" && catalog.railHeightMm > 0;
  const railHeightMm = hasExactRailHeight
    ? catalog.railHeightMm!
    : round2(
        codeSpec?.heightMm ??
          (railCode !== undefined
            ? railCode * 0.0254
            : parseRailHeightFromCode(catalog.railProfile) ?? Math.max(1.2, 180 / scaleRatio))
      );

  const hasExactFoot = typeof catalog.railFootWidthMm === "number" && catalog.railFootWidthMm > 0;
  const railFootWidthMm = hasExactFoot
    ? catalog.railFootWidthMm!
    : (codeSpec?.footWidthMm ?? round2(railHeightMm * 0.88));

  const hasExactHead = typeof catalog.railHeadWidthMm === "number" && catalog.railHeadWidthMm > 0;
  const railHeadWidthMm = hasExactHead
    ? catalog.railHeadWidthMm!
    : (codeSpec?.headWidthMm ?? round2(railHeightMm * 0.44));

  const railWebWidthMm =
    !hasExactHead && codeSpec?.webWidthMm ? codeSpec.webWidthMm : round2(railHeadWidthMm * 0.52);

  const ballastIntegrated = Boolean(catalog.ballast?.integrated);
  const hasExactBallastH = ballastIntegrated && typeof catalog.ballast?.heightMm === "number" && catalog.ballast.heightMm > 0;
  const hasExactBallastW = ballastIntegrated && typeof catalog.ballast?.widthMm === "number" && catalog.ballast.widthMm > 0;
  const hasExactBallastTopW =
    ballastIntegrated && typeof catalog.ballast?.topWidthMm === "number" && catalog.ballast.topWidthMm > 0;

  const hasExactBuildH = typeof catalog.buildHeightMm === "number" && catalog.buildHeightMm > 0;

  let ballastHeightMm = 0;
  let ballastWidthMm = 0;
  let ballastTopWidthMm = 0;
  if (ballastIntegrated) {
    if (hasExactBallastH) {
      ballastHeightMm = catalog.ballast!.heightMm!;
    } else if (hasExactBuildH && catalog.buildHeightMm! > railHeightMm) {
      ballastHeightMm = round2(catalog.buildHeightMm! - railHeightMm);
    } else {
      ballastHeightMm = round2(maxGauge * 0.48);
    }
    ballastWidthMm = hasExactBallastW ? catalog.ballast!.widthMm! : round2(maxGauge * 2.4);
    ballastTopWidthMm = hasExactBallastTopW ? catalog.ballast!.topWidthMm! : round2(ballastWidthMm * 0.72);
    if (ballastTopWidthMm > ballastWidthMm) ballastTopWidthMm = ballastWidthMm;
  }

  const sleeperInput = item?.sleeper ? { ...catalog.sleeper, ...item.sleeper } : catalog.sleeper;
  const hasExactSleeperW = typeof sleeperInput?.widthMm === "number" && sleeperInput.widthMm > 0;
  const hasExactSleeperH = typeof sleeperInput?.heightMm === "number" && sleeperInput.heightMm > 0;
  const hasExactSleeperL = typeof sleeperInput?.lengthMm === "number" && sleeperInput.lengthMm > 0;
  const hasExactSleeperP = typeof sleeperInput?.pitchMm === "number" && sleeperInput.pitchMm > 0;

  const defaultSleeperW = round2(maxGauge * 1.75);
  const sleeperWidthMm = hasExactSleeperW
    ? sleeperInput!.widthMm!
    : ballastIntegrated
      ? Math.min(defaultSleeperW, round2(ballastTopWidthMm * 0.94))
      : defaultSleeperW;

  let sleeperHeightMm: number;
  if (hasExactSleeperH) {
    sleeperHeightMm = sleeperInput!.heightMm!;
  } else if (!ballastIntegrated && hasExactBuildH && catalog.buildHeightMm! > railHeightMm) {
    sleeperHeightMm = round2(catalog.buildHeightMm! - railHeightMm);
  } else if (ballastIntegrated) {
    sleeperHeightMm = round2(railHeightMm * 0.55);
  } else {
    sleeperHeightMm = round2(railHeightMm * 0.85);
  }

  const sleeperLengthMm = hasExactSleeperL ? sleeperInput!.lengthMm! : round2(Math.max(1.0, maxGauge * 0.16));
  const sleeperPitchMm = hasExactSleeperP ? sleeperInput!.pitchMm! : round2(Math.max(2.4, maxGauge * 0.42));
  const sleeperMaterial: SleeperMaterial = sleeperInput?.material ?? "WOOD";

  const buildHeightMm = hasExactBuildH
    ? catalog.buildHeightMm!
    : round2((ballastIntegrated ? ballastHeightMm : sleeperHeightMm) + railHeightMm);

  const railPositionsMm: number[] = [];
  const halfHead = railHeadWidthMm / 2;
  if (gaugesMm.length >= 2) {
    const gWide = gaugesMm[0];
    const gNarrow = gaugesMm[1];
    if (railConfig === "SHARED_RAIL") {
      // Shared left rail inner edge at -gWide/2; wide right rail inner edge at +gWide/2; narrow right rail inner edge at -gWide/2 + gNarrow.
      railPositionsMm.push(
        round2(-gWide / 2 - halfHead),
        round2(-gWide / 2 + gNarrow + halfHead),
        round2(gWide / 2 + halfHead)
      );
    } else {
      // Concentric four-rail arrangement
      railPositionsMm.push(
        round2(-gWide / 2 - halfHead),
        round2(-gNarrow / 2 - halfHead),
        round2(gNarrow / 2 + halfHead),
        round2(gWide / 2 + halfHead)
      );
    }
  } else {
    railPositionsMm.push(round2(-maxGauge / 2 - halfHead), round2(maxGauge / 2 + halfHead));
  }

  const powerSystem = item?.powerSystem ?? catalog.powerSystem;
  const hasCenterStuds = powerSystem === "3L-AC";

  const idLow = catalog.id.toLowerCase();
  const profLow = (catalog.railProfile ?? "").toLowerCase();
  const isBrass = idLow === "g-lgb" || profLow.includes("messing") || profLow.includes("brass");
  const isBurnished = idLow.includes("tillig-elite");
  const railColorHex = isBrass ? "#b88928" : isBurnished ? "#6b5d52" : "#8b96a3";
  const railTopColorHex = isBrass ? "#e6c36a" : isBurnished ? "#b8afa6" : "#d4dde7";

  const exact = {
    buildHeight: hasExactBuildH,
    railHeight: hasExactRailHeight,
    railHeadWidth: hasExactHead,
    railFootWidth: hasExactFoot,
    ballastHeight: hasExactBallastH,
    ballastWidth: hasExactBallastW,
    ballastTopWidth: hasExactBallastTopW,
    sleeperWidth: hasExactSleeperW,
    sleeperHeight: hasExactSleeperH,
    sleeperLength: hasExactSleeperL,
    sleeperPitch: hasExactSleeperP,
  };

  const allExact =
    exact.buildHeight &&
    exact.railHeight &&
    exact.railHeadWidth &&
    exact.railFootWidth &&
    exact.sleeperWidth &&
    (!ballastIntegrated || (exact.ballastHeight && exact.ballastWidth && exact.ballastTopWidth));

  return {
    catalogId: catalog.id,
    scaleRatio,
    gaugeMm: maxGauge,
    gaugesMm,
    railConfig,
    ...(catalog.standard ? { standard: catalog.standard } : {}),
    ...(catalog.maxFlangeHeightMm !== undefined ? { maxFlangeHeightMm: catalog.maxFlangeHeightMm } : {}),
    ...(catalog.flangewayWidthMm !== undefined ? { flangewayWidthMm: catalog.flangewayWidthMm } : {}),
    ...(railCode !== undefined ? { railCode } : {}),
    railHeightMm,
    railHeadWidthMm,
    railFootWidthMm,
    railWebWidthMm,
    buildHeightMm,
    ballast: {
      integrated: ballastIntegrated,
      heightMm: ballastHeightMm,
      widthMm: ballastWidthMm,
      topWidthMm: ballastTopWidthMm,
    },
    sleeper: {
      widthMm: sleeperWidthMm,
      heightMm: sleeperHeightMm,
      lengthMm: sleeperLengthMm,
      pitchMm: sleeperPitchMm,
      material: sleeperMaterial,
    },
    railPositionsMm,
    hasCenterStuds,
    railColorHex,
    railTopColorHex,
    exact,
    allExact,
  };
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fmtMm(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(v < 1 ? 2 : 1).replace(/\.0$/, "");
}

function dimVal(v: number, exact: boolean): string {
  return `${exact ? "" : "~"}${fmtMm(v)} mm`;
}

export function resolveClearanceEnvelope(
  profile: ResolvedTrackProfile,
  mode: ClearanceMode
): ClearanceEnvelope | null {
  if (mode === "NONE") return null;

  const makeNemPolygon = (bl1: number, bl2: number, bl3: number, hl1: number, hl2: number, hl3: number, hl4: number): Array<[number, number]> => {
    const h1 = bl1 / 2;
    const h2 = bl2 / 2;
    const h3 = bl3 / 2;
    return [
      [-h2, 0],
      [h2, 0],
      [h2, hl1],
      [h1, hl2],
      [h1, hl3],
      [h3, hl4],
      [-h3, hl4],
      [-h1, hl3],
      [-h1, hl2],
      [-h2, hl1],
    ];
  };

  if (mode === "NEM102") {
    const r = profile.scaleRatio;
    const g = profile.gaugeMm;
    const id = profile.catalogId.toLowerCase();
    // Exact NEM 102 full widths (BL1=max width, BL2=lower/platform, BL3=roof crown) & heights above railhead (HL1..HL4, HL5=catenary)
    if (r >= 200) {
      return { mode, label: "NEM 102 (Z)", widthMm: 20, heightMm: 23, catenaryHeightMm: 27, polygon: makeNemPolygon(20, 14, 16, 4.5, 5, 18, 23) };
    }
    if (r >= 145) {
      return { mode, label: "NEM 102 (N)", widthMm: 27, heightMm: 31, catenaryHeightMm: 37, polygon: makeNemPolygon(27, 18, 22, 6, 7, 25, 31) };
    }
    if (r >= 105) {
      return { mode, label: "NEM 102 (TT)", widthMm: 36, heightMm: 41, catenaryHeightMm: 48, polygon: makeNemPolygon(36, 24, 28, 8, 9.5, 33, 41) };
    }
    if (r >= 70 && r < 105) {
      if (g <= 9.5 || id.includes("h0e") || id.includes("oo9")) {
        return { mode, label: "NEM 102 / 104 (H0e)", widthMm: 32, heightMm: 48, polygon: makeNemPolygon(32, 22, 26, 7, 10, 38, 48) };
      }
      if (g <= 11.0 || id.includes("h0n3")) {
        return { mode, label: "NEM 102 (H0n3)", widthMm: 34, heightMm: 50, polygon: makeNemPolygon(34, 24, 28, 8, 11, 39, 50) };
      }
      if (g <= 13.0 && !id.includes("h0-h0m")) {
        return { mode, label: "NEM 102 / 104 (H0m)", widthMm: 36, heightMm: 52, polygon: makeNemPolygon(36, 26, 30, 8, 12, 40, 52) };
      }
      return { mode, label: "NEM 102 (H0)", widthMm: 48, heightMm: 59, catenaryHeightMm: 65, polygon: makeNemPolygon(48, 32, 38, 11, 14, 45, 59) };
    }
    if (r <= 25) {
      return { mode, label: "NEM 102 (G / IIm)", widthMm: 142, heightMm: 190, polygon: makeNemPolygon(142, 100, 118, 28, 40, 148, 190) };
    }
    const w = round2(4200 / r);
    const h = round2(5100 / r);
    return { mode, label: "NEM 102", widthMm: w, heightMm: h, polygon: makeNemPolygon(w, w * 0.68, w * 0.8, h * 0.18, h * 0.24, h * 0.76, h) };
  }

  const isModern = mode === "NMRA_MODERN";
  const w = round2((isModern ? 4000 : 3650) / profile.scaleRatio);
  const h = round2((isModern ? 5920 : 5480) / profile.scaleRatio);
  const hw = w / 2;
  const shoulderW = hw * 0.78;
  const lowerW = hw * 0.86;
  return {
    mode,
    label: isModern ? "NMRA RP-7.1 (Modern)" : "NMRA RP-7.1 (Classic)",
    widthMm: w,
    heightMm: h,
    polygon: [
      [-lowerW, 0],
      [lowerW, 0],
      [hw, h * 0.18],
      [hw, h * 0.84],
      [shoulderW, h],
      [-shoulderW, h],
      [-hw, h * 0.84],
      [-hw, h * 0.18],
    ],
  };
}

export function renderTrackCrossSectionSvg(
  profile: ResolvedTrackProfile,
  lang: "de" | "en" = "de",
  options?: { clearance?: ClearanceMode }
): string {
  const W = 680;
  const env = options?.clearance ? resolveClearanceEnvelope(profile, options.clearance) : null;
  const H = env ? 360 : 300;
  const padL = 70;
  const padR = 140;
  const padT = env ? 42 : 56;
  const padB = 64;

  const railFootY = Math.max(0, profile.buildHeightMm - profile.railHeightMm);
  const railTopY = railFootY + profile.railHeightMm;

  const totalWidthMm = Math.max(
    profile.ballast.integrated ? profile.ballast.widthMm : 0,
    profile.sleeper.widthMm,
    profile.gaugeMm + profile.railFootWidthMm * 3,
    env ? env.widthMm * 1.08 : 0
  );
  const maxEnvY = env ? Math.max(env.heightMm, env.catenaryHeightMm ?? 0) : 0;
  const totalHeightMm = Math.max(
    profile.buildHeightMm,
    profile.railHeightMm + 0.5,
    env ? railTopY + maxEnvY : 0
  );

  const scaleX = (W - padL - padR) / totalWidthMm;
  const scaleY = (H - padT - padB) / totalHeightMm;
  const sc = Math.min(scaleX, scaleY);

  const cx = padL + (W - padL - padR) / 2;
  const groundY = H - padB;
  const sx = (xMm: number) => cx + xMm * sc;
  const sy = (yMm: number) => groundY - yMm * sc;

  const sleeperPalette: Record<string, { fill: string; stroke: string }> = {
    WOOD: { fill: "#7c5c41", stroke: "#4a3525" },
    CONCRETE: { fill: "#cbd5e1", stroke: "#64748b" },
    STEEL: { fill: "#64748b", stroke: "#334155" },
  };
  const slPal = sleeperPalette[profile.sleeper.material] ?? sleeperPalette.WOOD;

  const parts: string[] = [];

  if (profile.railCode !== undefined) {
    parts.push(
      `<text data-part="rail-code" x="16" y="24" font-size="12" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1e293b">Code ${profile.railCode}</text>`
    );
  }

  // Optional clearance envelope overlay (NEM 102 / NMRA RP-7.1) behind rails
  if (env) {
    const poly = env.polygon
      .map(([px, py]) => `${sx(px).toFixed(1)},${sy(railTopY + py).toFixed(1)}`)
      .join(" ");
    parts.push(
      `<polygon data-part="clearance-envelope" points="${poly}" fill="#0d9488" fill-opacity="0.10" stroke="#0d9488" stroke-width="1.5" stroke-dasharray="6 4"/>`
    );
    parts.push(
      `<text x="${sx(0).toFixed(1)}" y="${(sy(railTopY + env.heightMm) + 14).toFixed(1)}" text-anchor="middle" font-size="10.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#0f766e">${escapeAttr(`${env.label} · ${fmtMm(env.widthMm)}×${fmtMm(env.heightMm)} mm`)}</text>`
    );
    if (env.catenaryHeightMm !== undefined) {
      const cy = sy(railTopY + env.catenaryHeightMm);
      const cw = env.widthMm * 0.42;
      parts.push(
        `<line data-part="catenary-line" x1="${sx(-cw).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${sx(cw).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="#0284c7" stroke-width="1.3" stroke-dasharray="4 3"/>`,
        `<text x="${(sx(cw) + 6).toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" font-size="9.5" font-family="ui-monospace,Consolas,monospace" fill="#0369a1">${escapeAttr(`${lang === "de" ? "Fahrdraht" : "Wire"} ${fmtMm(env.catenaryHeightMm)} mm`)}</text>`
      );
    }
  }

  // Ground datum line + subtle hatching
  const hatchX0 = Math.max(24, sx(-totalWidthMm * 0.56));
  const hatchX1 = Math.min(W - padR + 18, sx(totalWidthMm * 0.56));
  parts.push(`<line x1="${hatchX0.toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${hatchX1.toFixed(1)}" y2="${groundY.toFixed(1)}" stroke="#64748b" stroke-width="1.4"/>`);
  for (let hx = hatchX0 + 8; hx < hatchX1; hx += 12) {
    parts.push(`<line x1="${hx.toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${(hx - 6).toFixed(1)}" y2="${(groundY + 7).toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>`);
  }

  // Ballast roadbed trapezoid
  if (profile.ballast.integrated && profile.ballast.heightMm > 0) {
    const bw = profile.ballast.widthMm / 2;
    const tw = profile.ballast.topWidthMm / 2;
    const sleeperReveal = Math.max(0.3, Math.min(profile.sleeper.heightMm * 0.45, railFootY * 0.4));
    const bh = Math.max(0.2, Math.min(profile.ballast.heightMm, railFootY) - sleeperReveal);
    parts.push(
      `<polygon data-part="ballast" points="${sx(-bw).toFixed(1)},${sy(0).toFixed(1)} ${sx(bw).toFixed(1)},${sy(0).toFixed(1)} ${sx(tw).toFixed(1)},${sy(bh).toFixed(1)} ${sx(-tw).toFixed(1)},${sy(bh).toFixed(1)}" fill="#8c847a" stroke="#57514a" stroke-width="1.2"/>`
    );
    const dotRows = 3;
    for (let r = 0; r < dotRows; r++) {
      const f = (r + 0.5) / dotRows;
      const ry = bh * f;
      const halfSpan = (bw + (tw - bw) * f) * 0.88;
      const step = Math.max(14, (halfSpan * 2 * sc) / 14);
      for (let xPx = sx(-halfSpan) + (r % 2) * (step / 2); xPx < sx(halfSpan); xPx += step) {
        parts.push(`<circle cx="${xPx.toFixed(1)}" cy="${sy(ry).toFixed(1)}" r="1.15" fill="${r % 2 === 0 ? "#57514a" : "#cfc9c0"}" opacity="0.78"/>`);
      }
    }
  }

  // Sleeper cross-section
  const slHalfW = profile.sleeper.widthMm / 2;
  const slBotY = Math.max(0, railFootY - profile.sleeper.heightMm);
  const slTopY = railFootY;
  const slSvgY = sy(slTopY);
  const slSvgH = Math.max(2, (slTopY - slBotY) * sc);
  parts.push(
    `<rect data-part="sleeper" x="${sx(-slHalfW).toFixed(1)}" y="${slSvgY.toFixed(1)}" width="${(profile.sleeper.widthMm * sc).toFixed(1)}" height="${slSvgH.toFixed(1)}" rx="1.5" fill="${slPal.fill}" stroke="${slPal.stroke}" stroke-width="1.2"/>`
  );

  // Center contact stud (3L-AC Puko)
  if (profile.hasCenterStuds) {
    const studH = Math.max(profile.railHeightMm * 0.96, 1.0);
    const studW = Math.max(0.45, profile.railHeadWidthMm * 0.6);
    parts.push(
      `<rect data-part="center-stud" x="${sx(-studW / 2).toFixed(1)}" y="${sy(railFootY + studH).toFixed(1)}" width="${Math.max(2.5, studW * sc).toFixed(1)}" height="${(studH * sc).toFixed(1)}" rx="1" fill="#d4dde7" stroke="#475569" stroke-width="0.9"/>`
    );
  }

  // Vignoles I-profile rails + rail clips
  const h = profile.railHeightMm;
  const hf = profile.railFootWidthMm / 2;
  const hw = profile.railWebWidthMm / 2;
  const hh = profile.railHeadWidthMm / 2;

  for (const rx of profile.railPositionsMm) {
    const clipW = Math.max(hf * 0.28, 0.2);
    const clipH = Math.max(h * 0.14, 0.2);
    parts.push(
      `<rect x="${sx(rx - hf - clipW).toFixed(1)}" y="${sy(railFootY + clipH).toFixed(1)}" width="${(clipW * 1.15 * sc).toFixed(1)}" height="${(clipH * sc).toFixed(1)}" fill="#334155"/>`
    );
    parts.push(
      `<rect x="${sx(rx + hf - clipW * 0.15).toFixed(1)}" y="${sy(railFootY + clipH).toFixed(1)}" width="${(clipW * 1.15 * sc).toFixed(1)}" height="${(clipH * sc).toFixed(1)}" fill="#334155"/>`
    );

    const pts: Array<[number, number]> = [
      [rx - hf, railFootY],
      [rx + hf, railFootY],
      [rx + hf, railFootY + 0.09 * h],
      [rx + hw, railFootY + 0.22 * h],
      [rx + hw, railFootY + 0.68 * h],
      [rx + hh, railFootY + 0.75 * h],
      [rx + hh, railFootY + 0.94 * h],
      [rx + hh * 0.72, railTopY],
      [rx - hh * 0.72, railTopY],
      [rx - hh, railFootY + 0.94 * h],
      [rx - hh, railFootY + 0.75 * h],
      [rx - hw, railFootY + 0.68 * h],
      [rx - hw, railFootY + 0.22 * h],
      [rx - hf, railFootY + 0.09 * h],
    ];
    const poly = pts.map(([px, py]) => `${sx(px).toFixed(1)},${sy(py).toFixed(1)}`).join(" ");
    parts.push(
      `<polygon data-part="rail" points="${poly}" fill="${escapeAttr(profile.railColorHex)}" stroke="#1e293b" stroke-width="1.05" stroke-linejoin="round"/>`
    );
    parts.push(
      `<line x1="${sx(rx - hh * 0.7).toFixed(1)}" y1="${(sy(railTopY) + 0.9).toFixed(1)}" x2="${sx(rx + hh * 0.7).toFixed(1)}" y2="${(sy(railTopY) + 0.9).toFixed(1)}" stroke="${escapeAttr(profile.railTopColorHex)}" stroke-width="1.6" stroke-linecap="round"/>`
    );
  }

  // Helper for CAD dimension lines
  const dimLineH = (x0: number, x1: number, y: number, label: string, above = true) => {
    const ext = above ? -10 : 10;
    const textY = above ? y - 5 : y + 13;
    const mx = (x0 + x1) / 2;
    return [
      `<line x1="${x0.toFixed(1)}" y1="${(y - ext * 0.5).toFixed(1)}" x2="${x0.toFixed(1)}" y2="${(y + ext * 0.4).toFixed(1)}" stroke="#475569" stroke-width="0.9"/>`,
      `<line x1="${x1.toFixed(1)}" y1="${(y - ext * 0.5).toFixed(1)}" x2="${x1.toFixed(1)}" y2="${(y + ext * 0.4).toFixed(1)}" stroke="#475569" stroke-width="0.9"/>`,
      `<line x1="${x0.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1d4ed8" stroke-width="1.1" marker-start="url(#omr-dim-arr)" marker-end="url(#omr-dim-arr)"/>`,
      `<text x="${mx.toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="middle" font-size="11" font-family="ui-monospace,Consolas,monospace" font-weight="600" fill="#1e293b">${escapeAttr(label)}</text>`,
    ].join("");
  };

  const dimLineV = (x: number, y0: number, y1: number, label: string) => {
    const my = (y0 + y1) / 2;
    return [
      `<line x1="${(x - 6).toFixed(1)}" y1="${y0.toFixed(1)}" x2="${(x + 5).toFixed(1)}" y2="${y0.toFixed(1)}" stroke="#475569" stroke-width="0.9"/>`,
      `<line x1="${(x - 6).toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(x + 5).toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#475569" stroke-width="0.9"/>`,
      `<line x1="${x.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#1d4ed8" stroke-width="1.1" marker-start="url(#omr-dim-arr)" marker-end="url(#omr-dim-arr)"/>`,
      `<text x="${(x + 7).toFixed(1)}" y="${(my + 3.5).toFixed(1)}" text-anchor="start" font-size="10.5" font-family="ui-monospace,Consolas,monospace" font-weight="600" fill="#1e293b">${escapeAttr(label)}</text>`,
    ].join("");
  };

  // Top gauge dimension (inner rail edges)
  const topY = sy(railTopY) - 20;
  const innerLeft = -profile.gaugeMm / 2;
  const innerRight = profile.gaugeMm / 2;
  parts.push(dimLineH(sx(innerLeft), sx(innerRight), topY, `${fmtMm(profile.gaugeMm)} mm`, true));
  if (profile.gaugesMm.length >= 2) {
    const gNarrow = profile.gaugesMm[1];
    const nLeft = profile.railConfig === "SHARED_RAIL" ? innerLeft : -gNarrow / 2;
    const nRight = nLeft + gNarrow;
    parts.push(dimLineH(sx(nLeft), sx(nRight), topY + 14, `${fmtMm(gNarrow)} mm`, false));
  }

  // Railhead width callout on rightmost rail
  const rightRailX = profile.railPositionsMm[profile.railPositionsMm.length - 1];
  const rHeadLabel = `${lang === "de" ? "Kopf" : "Head"} ${dimVal(profile.railHeadWidthMm, profile.exact.railHeadWidth)}`;
  parts.push(
    `<line x1="${sx(rightRailX + hh).toFixed(1)}" y1="${sy(railTopY - h * 0.1).toFixed(1)}" x2="${(sx(rightRailX + hh) + 18).toFixed(1)}" y2="${(sy(railTopY) - 14).toFixed(1)}" stroke="#64748b" stroke-width="0.9"/>`,
    `<text x="${(sx(rightRailX + hh) + 21).toFixed(1)}" y="${(sy(railTopY) - 11).toFixed(1)}" font-size="10" font-family="ui-monospace,Consolas,monospace" fill="#475569">${escapeAttr(rHeadLabel)}</text>`
  );

  // Right vertical dimensions: railHeightMm, ballast/sleeper height, buildHeightMm
  const rightBaseX = Math.max(
    sx(profile.ballast.integrated ? profile.ballast.widthMm / 2 : profile.sleeper.widthMm / 2),
    sx(rightRailX + hf)
  );
  const dimX1 = Math.min(W - 120, rightBaseX + 18);
  const dimX2 = Math.min(W - 72, dimX1 + 52);

  parts.push(dimLineV(dimX1, sy(railTopY), sy(railFootY), dimVal(profile.railHeightMm, profile.exact.railHeight)));
  if (profile.ballast.integrated && profile.ballast.heightMm > 0) {
    parts.push(dimLineV(dimX1, sy(profile.ballast.heightMm), sy(0), dimVal(profile.ballast.heightMm, profile.exact.ballastHeight)));
  } else if (railFootY > 0.2) {
    parts.push(dimLineV(dimX1, sy(railFootY), sy(0), dimVal(profile.sleeper.heightMm, profile.exact.sleeperHeight)));
  }
  parts.push(dimLineV(dimX2, sy(railTopY), sy(0), dimVal(profile.buildHeightMm, profile.exact.buildHeight)));

  // Bottom horizontal dimensions: sleeper width & ballast base width
  const botY1 = groundY + 18;
  parts.push(dimLineH(sx(-slHalfW), sx(slHalfW), botY1, `${lang === "de" ? "Schwelle" : "Sleeper"} ${dimVal(profile.sleeper.widthMm, profile.exact.sleeperWidth)}`, false));
  if (profile.ballast.integrated && profile.ballast.widthMm > 0) {
    const bw = profile.ballast.widthMm / 2;
    parts.push(dimLineH(sx(-bw), sx(bw), botY1 + 21, `${lang === "de" ? "Bettung" : "Ballast"} ${dimVal(profile.ballast.widthMm, profile.exact.ballastWidth)}`, false));
  }

  // Footer legend
  const legend = profile.allExact
    ? (lang === "de" ? "Alle Maße aus Katalog / Herstellerangabe" : "All dimensions from catalog / manufacturer data")
    : (lang === "de" ? "Werte mit ~ sind NEM-120- / Maßstabs-Richtwerte" : "Values marked ~ are NEM 120 / scale defaults");
  parts.push(`<text x="16" y="${H - 8}" font-size="10.5" fill="#64748b">${escapeAttr(legend)}</text>`);

  const aria = `${profile.catalogId} cross-section (${profile.gaugesMm.join("/")} mm)`;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(aria)}">
    <defs>
      <marker id="omr-dim-arr" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M 0 1 L 6 3 L 0 5 z" fill="#1d4ed8"/>
      </marker>
    </defs>
    ${parts.join("\n    ")}
  </svg>`;
}
