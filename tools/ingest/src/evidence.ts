export type EvidenceLevel = "PRIMARY" | "TWO_INDEPENDENT" | "SINGLE_SECONDARY" | "CONFLICT" | "DERIVED" | "NONE";
export type EvidenceDecision = "ACCEPT" | "PROVISIONAL" | "CONFLICT" | "REJECT";
export type LicenseStatus = "CC0_FACTS_ALLOWED" | "GPL_V2_CROSSCHECK_ONLY" | "BLOCKED_OR_UNCLEAR";

export interface EvidenceRecord {
  targetId: string;
  variantKey?: string;
  field: string;
  previousValue: unknown;
  sourceValue: unknown;
  sourceUnit: string | null;
  normalizedValue: unknown;
  sourceTitle: string;
  sourceUrl: string;
  retrievedAt: string;
  sourceRevision?: string;
  derivation?: string;
  licenseStatus: LicenseStatus;
  evidenceLevel: EvidenceLevel;
  decision: EvidenceDecision;
  note?: string;
}

export interface EvidenceLedger {
  pilot: string;
  createdAt: string;
  scope: string;
  records: EvidenceRecord[];
}

/**
 * Preserves article numbers strictly as strings (keeps prefixes like "HN" and leading zeros like "032204").
 */
export function preserveArticleKey(raw: string): string {
  return raw.trim();
}

/**
 * Normalized lookup key for candidate search ONLY — must never be used as a stable ID.
 */
export function normalizeSearchKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

/**
 * Computes the UIC / DB EDV check digit for a 6-digit locomotive number (weights 1,2,1,2,1,2).
 */
export function computeUicCheckDigit(sixDigits: string): number {
  const digits = sixDigits.replace(/\D/g, "");
  if (digits.length !== 6) {
    throw new Error(`Expected 6 digits for UIC check digit, got '${sixDigits}'`);
  }
  let sum = 0;
  for (let i = 0; i < 6; i++) {
    const product = Number(digits[i]) * (i % 2 === 0 ? 1 : 2);
    sum += product >= 10 ? Math.floor(product / 10) + (product % 10) : product;
  }
  return (10 - (sum % 10)) % 10;
}

export interface UicVerificationResult {
  input: string;
  valid: boolean;
  expectedCheckDigit: number;
  printedCheckDigit: number;
  corrected: string;
}

export function verifyUicNumber(runningNumber: string): UicVerificationResult {
  const match = /^(\d{3}\s*\d{3})-(\d)$/.exec(runningNumber.trim());
  if (!match) {
    throw new Error(`Unsupported UIC running number format: '${runningNumber}'`);
  }
  const base = match[1];
  const printed = Number(match[2]);
  const expected = computeUicCheckDigit(base);
  return {
    input: runningNumber,
    valid: printed === expected,
    expectedCheckDigit: expected,
    printedCheckDigit: printed,
    corrected: `${base}-${expected}`,
  };
}

export interface NumericClaim {
  source: string;
  value: number;
  unit: string;
}

export interface ConflictEvaluation {
  status: "AGREE" | "CONFLICT";
  values: NumericClaim[];
  maxSpread?: number;
}

/**
 * Evaluates numeric claims from multiple sources without ever averaging conflicting values.
 */
export function evaluateFieldConflict(values: NumericClaim[], tolerance = 0.01): ConflictEvaluation {
  if (values.length <= 1) {
    return { status: "AGREE", values };
  }
  const units = new Set(values.map((v) => v.unit));
  if (units.size > 1) {
    return { status: "CONFLICT", values };
  }
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v.value < min) min = v.value;
    if (v.value > max) max = v.value;
  }
  const spread = max - min;
  return {
    status: spread <= tolerance ? "AGREE" : "CONFLICT",
    values,
    maxSpread: Math.round(spread * 1e6) / 1e6,
  };
}

export interface IdDiff {
  beforeCount: number;
  afterCount: number;
  added: string[];
  removed: string[];
}

export function diffCatalogIds(before: Iterable<string>, after: Iterable<string>): IdDiff {
  const bSet = new Set(before);
  const aSet = new Set(after);
  const added = [...aSet].filter((id) => !bSet.has(id)).sort();
  const removed = [...bSet].filter((id) => !aSet.has(id)).sort();
  return {
    beforeCount: bSet.size,
    afterCount: aSet.size,
    added,
    removed,
  };
}

export interface SafeMergeResult<T> {
  merged: T[];
  addedIds: string[];
  updatedIds: string[];
  removedIds: string[];
  aborted: boolean;
  reason?: string;
}

/**
 * Merges incoming catalog entries safely. A null/undefined/empty incoming payload
 * (e.g. due to a failed fetch) MUST NEVER delete existing records.
 */
export function safeMergeCatalog<T>(
  existing: T[],
  incoming: T[] | null | undefined,
  getId: (item: T) => string,
  opts?: { allowEmpty?: boolean }
): SafeMergeResult<T> {
  if (!incoming || (incoming.length === 0 && !opts?.allowEmpty)) {
    return {
      merged: existing.slice(),
      addedIds: [],
      updatedIds: [],
      removedIds: [],
      aborted: true,
      reason: "Incoming payload missing or empty — existing data preserved",
    };
  }

  const existingMap = new Map<string, T>();
  for (const item of existing) {
    existingMap.set(getId(item), item);
  }

  const addedIds: string[] = [];
  const updatedIds: string[] = [];
  const mergedMap = new Map<string, T>(existingMap);

  for (const item of incoming) {
    const id = getId(item);
    if (!existingMap.has(id)) {
      addedIds.push(id);
      mergedMap.set(id, item);
    } else if (JSON.stringify(existingMap.get(id)) !== JSON.stringify(item)) {
      updatedIds.push(id);
      mergedMap.set(id, item);
    }
  }

  return {
    merged: [...mergedMap.values()],
    addedIds: addedIds.sort(),
    updatedIds: updatedIds.sort(),
    removedIds: [],
    aborted: false,
  };
}

export interface DryRunChange {
  id: string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  source: string;
  reason: string;
}

export function formatDryRunDiff(changes: DryRunChange[]): string {
  if (changes.length === 0) {
    return "No changes (idempotent).";
  }
  const header = "| ID | Field | Old | New | Source | Reason |";
  const sep = "| --- | --- | --- | --- | --- | --- |";
  const rows = changes.map(
    (c) =>
      `| ${c.id} | ${c.field} | ${JSON.stringify(c.oldValue)} | ${JSON.stringify(c.newValue)} | ${c.source} | ${c.reason} |`
  );
  return [header, sep, ...rows].join("\n");
}
