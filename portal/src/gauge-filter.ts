export interface GaugeSource {
  scale?: string;
  gaugeMm?: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
}

export interface GaugeOption {
  value: string;
  label: string;
}

const SCALE_GAUGE_TABLE: Record<string, Array<[number, string]>> = {
  H0: [
    [16.5, "H0"],
    [12, "H0m"],
    [10.5, "H0n3"],
    [9, "H0e"],
    [6.5, "H0f"],
  ],
  OO: [
    [16.5, "OO"],
    [12, "OOn3"],
    [9, "OO-9"],
  ],
  N: [
    [9, "N"],
    [6.5, "Nm"],
    [4.5, "Ne"],
  ],
  TT: [
    [12, "TT"],
    [9, "TTm"],
    [6.5, "TTe"],
  ],
  Z: [[6.5, "Z"]],
  "0": [
    [32, "0"],
    [22.5, "0m"],
    [16.5, "0e"],
  ],
  "1": [
    [45, "1"],
    [32, "1m"],
  ],
  G: [[45, "G"]],
  S: [[22.5, "S"]],
};

const GAUGE_LABELS: Record<string, string> = {
  H0: "H0 (16.5 mm)",
  H0m: "H0m (12 mm)",
  H0n3: "H0n3 (10.5 mm)",
  H0e: "H0e (9 mm)",
  H0f: "H0f (6.5 mm)",
  N: "N (9 mm)",
  Nm: "Nm (6.5 mm)",
  Ne: "Ne (4.5 mm)",
  TT: "TT (12 mm)",
  TTm: "TTm (9 mm)",
  TTe: "TTe (6.5 mm)",
  Z: "Z (6.5 mm)",
  OO: "OO (16.5 mm)",
  "OO-9": "OO-9 (9 mm)",
  OOn3: "OOn3 (12 mm)",
  G: "G / IIm (45 mm)",
  "1": "1 (45 mm)",
  "0": "0 (32 mm)",
  "0m": "0m (22.5 mm)",
  "0e": "0e (16.5 mm)",
  S: "S (22.5 mm)",
};

const GAUGE_ORDER = [
  "H0",
  "H0m",
  "H0n3",
  "H0e",
  "H0f",
  "N",
  "Nm",
  "Ne",
  "TT",
  "TTm",
  "TTe",
  "Z",
  "OO",
  "OO-9",
  "OOn3",
  "G",
  "1",
  "0",
  "0m",
  "0e",
  "S",
];

const GAUGE_ORDER_INDEX = new Map(GAUGE_ORDER.map((k, i) => [k, i]));

function normalizeScale(scale?: string): string | undefined {
  if (!scale) return undefined;
  const trimmed = scale.trim();
  if (!trimmed) return undefined;
  if (trimmed === "HO") return "H0";
  if (trimmed === "O") return "0";
  if (trimmed === "IIm") return "G";
  return trimmed;
}

function gaugeKeyForScaleAndMm(scale: string, gaugeMm: number): string | undefined {
  const entries = SCALE_GAUGE_TABLE[scale];
  if (!entries) return undefined;
  for (const [target, key] of entries) {
    if (Math.abs(gaugeMm - target) < 0.05) return key;
  }
  return undefined;
}

function pushUnique(out: string[], value: string | undefined): void {
  if (value && !out.includes(value)) out.push(value);
}

export function resolveGaugeKeys(src: GaugeSource): string[] {
  const scale = normalizeScale(src.scale);
  const gauges: number[] = [];
  for (const g of [src.gaugeMm, ...(src.additionalGaugesMm ?? [])]) {
    if (typeof g === "number" && Number.isFinite(g) && g > 0 && !gauges.includes(g)) {
      gauges.push(g);
    }
  }

  if (scale && gauges.length > 0) {
    const out: string[] = [];
    for (const g of gauges) {
      pushUnique(out, gaugeKeyForScaleAndMm(scale, g));
    }
    if (out.length > 0) return out;
  }

  if (src.gaugeDesignation) {
    const out: string[] = [];
    for (const part of src.gaugeDesignation.split("/")) {
      pushUnique(out, normalizeScale(part));
    }
    if (out.length > 0) return out;
  }

  return scale ? [scale] : [];
}

export function formatGaugeLabel(key: string): string {
  return GAUGE_LABELS[key] ?? key;
}

export function collectGaugeOptions(sources: GaugeSource[]): GaugeOption[] {
  const seen = new Set<string>();
  for (const src of sources) {
    for (const key of resolveGaugeKeys(src)) seen.add(key);
  }
  const sorted = [...seen].sort((a, b) => {
    const ia = GAUGE_ORDER_INDEX.get(a);
    const ib = GAUGE_ORDER_INDEX.get(b);
    if (ia !== undefined && ib !== undefined) return ia - ib;
    if (ia !== undefined) return -1;
    if (ib !== undefined) return 1;
    return a.localeCompare(b);
  });
  return sorted.map((value) => ({ value, label: formatGaugeLabel(value) }));
}

export function matchesGaugeFilter(src: GaugeSource, selectedGauge: string): boolean {
  if (!selectedGauge) return true;
  return resolveGaugeKeys(src).includes(selectedGauge);
}
