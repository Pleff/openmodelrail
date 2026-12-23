export const COMPAT_GAUGE_TOLERANCE_MM = 0.1;
export const COMPAT_HEIGHT_TOLERANCE_MM = 0.15;

export type CompatibilityLevel = "DIRECT" | "ADAPTER" | "INCOMPATIBLE";
export type CompatibilityReason =
  | "POWER_SYSTEM"
  | "PROFILE_HEIGHT"
  | "BALLAST_HEIGHT"
  | "JOINER"
  | "GAUGE";

export interface TrackSystemCompatMeta {
  id: string;
  name?: string;
  scale: string;
  gaugeMm: number;
  additionalGaugesMm?: number[];
  powerSystem?: string;
  railShape?: string;
  railHeightMm?: number;
  ballastIntegrated?: boolean;
}

export interface CompatibilityOverride {
  systemA: string;
  systemB: string;
  gaugeMm?: number;
  compatibility: CompatibilityLevel;
  reasons?: CompatibilityReason[];
  adapterRefs?: string[];
  adapterNote?: string;
  note?: string;
}

export interface ResolvedCompatibility {
  systemA: string;
  systemB: string;
  otherId: string;
  gaugeMm?: number;
  compatibility: CompatibilityLevel;
  reasons: CompatibilityReason[];
  adapterRefs?: string[];
  adapterNote?: string;
  note?: string;
  source: "override" | "derived";
}

export function compatPairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

export function scaleFamily(scale: string): string {
  if (
    scale === "H0" ||
    scale === "HO" ||
    scale === "H0m" ||
    scale === "H0e" ||
    scale === "H0n3" ||
    scale === "H0f"
  ) {
    return "H0";
  }
  if (scale === "0" || scale === "O" || scale === "0m" || scale === "0e") {
    return "0";
  }
  if (scale === "OO" || scale === "OO-9") {
    return "OO";
  }
  return scale;
}

export function getCatalogGauges(
  meta: Pick<TrackSystemCompatMeta, "gaugeMm" | "additionalGaugesMm">
): number[] {
  const result: number[] = [meta.gaugeMm];
  for (const g of meta.additionalGaugesMm ?? []) {
    if (!result.some((existing) => Math.abs(existing - g) <= COMPAT_GAUGE_TOLERANCE_MM)) {
      result.push(g);
    }
  }
  return result;
}

export function getSharedGauges(
  a: Pick<TrackSystemCompatMeta, "gaugeMm" | "additionalGaugesMm">,
  b: Pick<TrackSystemCompatMeta, "gaugeMm" | "additionalGaugesMm">
): number[] {
  const gaugesA = getCatalogGauges(a);
  const gaugesB = getCatalogGauges(b);
  const shared: number[] = [];
  for (const ga of gaugesA) {
    if (gaugesB.some((gb) => Math.abs(ga - gb) <= COMPAT_GAUGE_TOLERANCE_MM)) {
      if (!shared.some((existing) => Math.abs(existing - ga) <= COMPAT_GAUGE_TOLERANCE_MM)) {
        shared.push(ga);
      }
    }
  }
  return shared;
}

export function buildCompatibilityOverrideMap(
  pairs: Iterable<CompatibilityOverride>
): Map<string, CompatibilityOverride> {
  const map = new Map<string, CompatibilityOverride>();
  for (const pair of pairs) {
    const baseKey = compatPairKey(pair.systemA, pair.systemB);
    const key = pair.gaugeMm !== undefined ? `${baseKey}|${pair.gaugeMm}` : baseKey;
    map.set(key, pair);
  }
  return map;
}

export function lookupCompatibilityOverride(
  overrides: Map<string, CompatibilityOverride> | undefined,
  aId: string,
  bId: string,
  gaugeMm?: number
): CompatibilityOverride | undefined {
  if (!overrides) return undefined;
  const baseKey = compatPairKey(aId, bId);
  if (gaugeMm !== undefined) {
    const exact = overrides.get(`${baseKey}|${gaugeMm}`);
    if (exact) return exact;
    for (const info of overrides.values()) {
      if (
        info.gaugeMm !== undefined &&
        compatPairKey(info.systemA, info.systemB) === baseKey &&
        Math.abs(info.gaugeMm - gaugeMm) <= COMPAT_GAUGE_TOLERANCE_MM
      ) {
        return info;
      }
    }
    return overrides.get(baseKey);
  }
  return overrides.get(baseKey);
}

export function resolveTrackCompatibility(
  a: TrackSystemCompatMeta,
  b: TrackSystemCompatMeta,
  overrides?: Map<string, CompatibilityOverride>,
  sharedGaugeOverride?: number
): ResolvedCompatibility {
  let override = lookupCompatibilityOverride(overrides, a.id, b.id, sharedGaugeOverride);
  if (!override && sharedGaugeOverride === undefined && overrides) {
    const sharedGauges = getSharedGauges(a, b);
    for (const g of sharedGauges) {
      const candidate = lookupCompatibilityOverride(overrides, a.id, b.id, g);
      if (candidate) {
        override = candidate;
        break;
      }
    }
  }

  if (override) {
    return {
      systemA: a.id,
      systemB: b.id,
      otherId: b.id,
      gaugeMm: override.gaugeMm ?? sharedGaugeOverride,
      compatibility: override.compatibility,
      reasons: override.reasons ?? [],
      adapterRefs: override.adapterRefs,
      adapterNote: override.adapterNote,
      note: override.note,
      source: "override",
    };
  }

  const sharedGauges = getSharedGauges(a, b);
  if (sharedGaugeOverride !== undefined) {
    const aHas = getCatalogGauges(a).some(
      (g) => Math.abs(g - sharedGaugeOverride) <= COMPAT_GAUGE_TOLERANCE_MM
    );
    const bHas = getCatalogGauges(b).some(
      (g) => Math.abs(g - sharedGaugeOverride) <= COMPAT_GAUGE_TOLERANCE_MM
    );
    if (!aHas || !bHas) {
      return {
        systemA: a.id,
        systemB: b.id,
        otherId: b.id,
        gaugeMm: sharedGaugeOverride,
        compatibility: "INCOMPATIBLE",
        reasons: ["GAUGE"],
        source: "derived",
      };
    }
  } else if (sharedGauges.length === 0) {
    return {
      systemA: a.id,
      systemB: b.id,
      otherId: b.id,
      compatibility: "INCOMPATIBLE",
      reasons: ["GAUGE"],
      source: "derived",
    };
  }

  const effectiveGauge = sharedGaugeOverride ?? sharedGauges[0];
  const isMultiGauge = Boolean(a.additionalGaugesMm?.length || b.additionalGaugesMm?.length);
  const outGaugeMm = sharedGaugeOverride ?? (isMultiGauge ? effectiveGauge : undefined);

  const heightDiff =
    a.railHeightMm !== undefined && b.railHeightMm !== undefined
      ? Math.abs(a.railHeightMm - b.railHeightMm)
      : 0;
  const profileMismatch =
    heightDiff > COMPAT_HEIGHT_TOLERANCE_MM ||
    (a.railShape !== undefined && b.railShape !== undefined && a.railShape !== b.railShape);
  const ballastMismatch = Boolean(a.ballastIntegrated) || Boolean(b.ballastIntegrated);
  const powerMismatch =
    a.powerSystem !== undefined && b.powerSystem !== undefined && a.powerSystem !== b.powerSystem;

  if (powerMismatch) {
    const reasons: CompatibilityReason[] = ["POWER_SYSTEM"];
    if (profileMismatch) reasons.push("PROFILE_HEIGHT");
    if (ballastMismatch) reasons.push("BALLAST_HEIGHT");
    reasons.push("JOINER");
    return {
      systemA: a.id,
      systemB: b.id,
      otherId: b.id,
      gaugeMm: outGaugeMm,
      compatibility: "INCOMPATIBLE",
      reasons,
      source: "derived",
    };
  }

  if (profileMismatch || ballastMismatch) {
    const reasons: CompatibilityReason[] = [];
    if (profileMismatch) reasons.push("PROFILE_HEIGHT");
    if (ballastMismatch) reasons.push("BALLAST_HEIGHT");
    reasons.push("JOINER");
    return {
      systemA: a.id,
      systemB: b.id,
      otherId: b.id,
      gaugeMm: outGaugeMm,
      compatibility: "ADAPTER",
      reasons,
      source: "derived",
    };
  }

  return {
    systemA: a.id,
    systemB: b.id,
    otherId: b.id,
    gaugeMm: outGaugeMm,
    compatibility: "DIRECT",
    reasons: [],
    source: "derived",
  };
}

const COMPAT_PRIORITY: Record<CompatibilityLevel, number> = {
  DIRECT: 0,
  ADAPTER: 1,
  INCOMPATIBLE: 2,
};

function hasCuratedAdapterInfo(entry: ResolvedCompatibility): boolean {
  return Boolean((entry.adapterRefs && entry.adapterRefs.length > 0) || entry.adapterNote);
}

export function listCompatibleSystemsForCatalog(
  catalog: TrackSystemCompatMeta,
  allCatalogs: TrackSystemCompatMeta[],
  overrides?: Map<string, CompatibilityOverride>
): ResolvedCompatibility[] {
  const results: ResolvedCompatibility[] = [];
  const catFamily = scaleFamily(catalog.scale);

  for (const other of allCatalogs) {
    if (other.id === catalog.id) continue;
    const sharedGauges = getSharedGauges(catalog, other);
    const sameFamily = scaleFamily(other.scale) === catFamily;
    const isMultiGauge = Boolean(
      catalog.additionalGaugesMm?.length || other.additionalGaugesMm?.length
    );

    if (sameFamily && sharedGauges.length > 0) {
      for (const g of sharedGauges) {
        results.push(
          resolveTrackCompatibility(
            catalog,
            other,
            overrides,
            sharedGauges.length > 1 || isMultiGauge ? g : undefined
          )
        );
      }
      continue;
    }

    if (overrides) {
      const baseKey = compatPairKey(catalog.id, other.id);
      let matched = false;
      for (const info of overrides.values()) {
        if (compatPairKey(info.systemA, info.systemB) !== baseKey) continue;
        matched = true;
        results.push({
          systemA: catalog.id,
          systemB: other.id,
          otherId: other.id,
          gaugeMm: info.gaugeMm,
          compatibility: info.compatibility,
          reasons: info.reasons ?? [],
          adapterRefs: info.adapterRefs,
          adapterNote: info.adapterNote,
          note: info.note,
          source: "override",
        });
      }
      if (matched) continue;
    }
  }

  results.sort((x, y) => {
    const pDiff = COMPAT_PRIORITY[x.compatibility] - COMPAT_PRIORITY[y.compatibility];
    if (pDiff !== 0) return pDiff;
    const cDiff = Number(hasCuratedAdapterInfo(y)) - Number(hasCuratedAdapterInfo(x));
    if (cDiff !== 0) return cDiff;
    const idDiff = x.otherId.localeCompare(y.otherId);
    if (idDiff !== 0) return idDiff;
    return (x.gaugeMm ?? 0) - (y.gaugeMm ?? 0);
  });

  return results;
}
