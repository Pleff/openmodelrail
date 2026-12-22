import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { checkTrackGeometry, type TrackItemDoc, type ValidationIssue } from "../../validate/src/validate.js";
import {
  buildCurveGeometry,
  verifyCircleClosure,
  verifyEquivalentChain,
  verifyTurnoutCounterCurve,
} from "../src/geometry.js";
import {
  diffCatalogIds,
  evaluateFieldConflict,
  normalizeSearchKey,
  preserveArticleKey,
  safeMergeCatalog,
  verifyUicNumber,
} from "../src/evidence.js";
import { INCH_TO_MM, parseXtp, xtpAngleToOmrailHeadingDeg } from "../src/xtp.js";
import { buildMaerklinMCatalog } from "../src/pilot-maerklin-m.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

test("XTP parser converts inches to mm (x25.4) and headings accurately", () => {
  const sample = [
    "CONTENTS Synthetic Test Track",
    "SUBCONTENTS Curves",
    'TURNOUT HO "Demo\tCurved R360 30d\t5100"',
    '\tU "Curve" "test" "Demo" "30d" "5100" 14.173228 30.000000',
    '\tP "Normal" 1',
    "\tE 0.000000 0.000000 270.000000",
    "\tE 7.086614 1.898853 60.000000",
    "\tC 0 0.000000 -14.173228 0.000000 14.173228 150.000000 30.000000",
    "\tL3 0 0.05 0 0 0 1 1 0",
    "\tEND$SEGS",
  ].join("\n");

  const parsed = parseXtp(sample, "sample.xtp");
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.entries.length, 1);

  const e = parsed.entries[0];
  assert.equal(e.article, "5100");
  assert.equal(e.endpoints.length, 2);
  assert.ok(Math.abs(e.endpoints[1].xMm - 7.086614 * INCH_TO_MM) < 1e-6);
  assert.ok(Math.abs(e.endpoints[1].xMm - 180) < 0.001);
  assert.equal(e.endpoints[0].omrailHeadingDeg, 180);
  assert.equal(e.endpoints[1].omrailHeadingDeg, 30);
  assert.equal(xtpAngleToOmrailHeadingDeg(0), 90);
  assert.equal(xtpAngleToOmrailHeadingDeg(90), 0);
  // GPL L3 drawing primitive is intentionally ignored (only centerline segment C retained)
  assert.equal(e.segments.length, 1);
  assert.equal(e.segments[0].type, "C");
  if (e.segments[0].type === "C") {
    assert.ok(Math.abs(e.segments[0].radiusMm - 360) < 0.001);
    assert.ok(e.segments[0].signedRadiusMm < 0);
  }
});

test("XTP parser visibly reports bad formats, invalid numbers, duplicates, and unterminated entries", () => {
  const unknown = parseXtp("hello world\nnot an xtp file", "bad.txt");
  assert.ok(unknown.errors.some((e) => e.includes("unrecognized format")));

  const broken = [
    "CONTENTS Broken",
    'TURNOUT HO "Demo\tBad\t100"',
    "\tE not_a_number 0 270",
    "\tC 0 0 0 0 0 0 30",
    "\tEND",
    'TURNOUT HO "Demo\tDup\t100"',
    "\tE 0 0 270",
  ].join("\n");
  const res = parseXtp(broken, "broken.xtp");
  assert.ok(res.errors.some((e) => e.includes("invalid numeric value")));
  assert.ok(res.errors.some((e) => e.includes("zero radius")));
  assert.ok(res.errors.some((e) => e.includes("duplicate article '100'")));
  assert.ok(res.errors.some((e) => e.includes("not terminated")));
});

test("Pilot A Märklin M-Gleis catalog passes geometry, closure, diameter, equivalence, and mirror checks", () => {
  const trackPath = path.join(REPO_ROOT, "data", "tracks", "h0-maerklin-m.omrail.json");
  const catalog = JSON.parse(fs.readFileSync(trackPath, "utf8")) as {
    id: string;
    items: Array<TrackItemDoc & { article: string; mirrorRef?: string }>;
  };
  const byArt = new Map(catalog.items.map((i) => [i.article, i]));
  const get = (a: string) => {
    const item = byArt.get(a);
    assert.ok(item, `Missing article ${a}`);
    return item;
  };

  for (const item of catalog.items) {
    const issues: ValidationIssue[] = [];
    checkTrackGeometry(item, "h0-maerklin-m.omrail.json", issues);
    assert.equal(issues.length, 0, `${item.id}: ${issues.map((i) => i.message).join("; ")}`);
  }

  // Circle closure + independent diameter check
  const c5100 = verifyCircleClosure(get("5100"), 12, 720.0);
  assert.ok(c5100.withinTolerance, JSON.stringify(c5100));
  assert.ok(c5100.posErrorMm < 0.01);
  assert.ok(c5100.diameterErrorMm < 0.01);
  assert.ok(c5100.headingErrorDeg < 0.01);

  const c5200 = verifyCircleClosure(get("5200"), 12, 874.8);
  assert.ok(c5200.withinTolerance, JSON.stringify(c5200));
  assert.ok(c5200.posErrorMm < 0.01);
  assert.ok(c5200.diameterErrorMm < 0.01);
  assert.ok(c5200.headingErrorDeg < 0.01);

  // Equivalence checks
  assert.ok(verifyEquivalentChain(get("5100"), [get("5101"), get("5101")]).posErrorMm < 0.01);
  assert.ok(verifyEquivalentChain(get("5100"), [get("5102"), get("5102"), get("5102"), get("5102")]).posErrorMm < 0.01);
  assert.ok(verifyEquivalentChain(get("5200"), [get("5201"), get("5201")]).posErrorMm < 0.01);
  assert.ok(verifyEquivalentChain(get("5200"), [get("5205"), get("5206")]).posErrorMm < 0.01);

  // Turnout + counter-curve parallel offset = 77.4 mm
  const ccLeft = verifyTurnoutCounterCurve(get("5203"), get("5206"), "LEFT", 77.4);
  assert.ok(ccLeft.withinTolerance, JSON.stringify(ccLeft));
  assert.ok(ccLeft.spacingErrorMm < 0.01);
  assert.ok(ccLeft.headingErrorDeg < 0.01);

  const ccRight = verifyTurnoutCounterCurve(get("5204"), get("5206"), "RIGHT", 77.4);
  assert.ok(ccRight.withinTolerance, JSON.stringify(ccRight));
  assert.ok(ccRight.spacingErrorMm < 0.01);
  assert.ok(ccRight.headingErrorDeg < 0.01);

  // Industriekreis R0 circle closure (8 × 5120 -> diameter 572.0 mm)
  const c5120 = verifyCircleClosure(get("5120"), 8, 572.0);
  assert.ok(c5120.withinTolerance, JSON.stringify(c5120));
  assert.ok(c5120.posErrorMm < 0.01);
  assert.ok(c5120.diameterErrorMm < 0.01);
  assert.ok(c5120.headingErrorDeg < 0.01);

  // Mirror symmetry across all turnout pairs & no duplicate set articles
  for (const [l, r] of [
    ["5118", "5119"],
    ["5138", "5139"],
    ["5141", "5142"],
    ["5203", "5204"],
    ["5222", "5223"],
  ] as const) {
    assert.equal(get(l).mirrorRef, `h0-maerklin-m:${r}`);
    assert.equal(get(r).mirrorRef, `h0-maerklin-m:${l}`);
  }
  for (const setArt of ["5117", "5137", "5140", "5202", "5221"]) {
    assert.equal(byArt.has(setArt), false, `Set article ${setArt} must not be duplicated`);
  }

  // Deterministic pilot generator self-reproducibility
  assert.equal(JSON.stringify(buildMaerklinMCatalog()), JSON.stringify(buildMaerklinMCatalog()));
});

test("wrong radius fails diameter check even when circle closes", () => {
  const wrongRadius: TrackItemDoc = {
    id: "test:wrong-r",
    article: "wrong-r",
    geometry: buildCurveGeometry(350, 30),
  };
  const report = verifyCircleClosure(wrongRadius, 12, 720.0);
  assert.ok(report.posErrorMm < 0.01, "circle still closes");
  assert.ok(report.headingErrorDeg < 0.01, "heading still sums to 360°");
  assert.ok(Math.abs(report.diameterErrorMm - 20) < 0.01, "diameter catches wrong radius");
  assert.equal(report.withinTolerance, false);
});

test("Pilot B safeguards: string article keys, UIC check digit, conflict detection, and safe merge", () => {
  // Article keys preserved as strings
  assert.notEqual(preserveArticleKey("2353"), preserveArticleKey("HN2353"));
  assert.equal(preserveArticleKey("032204"), "032204");
  assert.equal(normalizeSearchKey(" 032204 "), "032204");

  // Counter-example: Roco 64740 and 64739 stay separate IDs
  const diff = diffCatalogIds(["h0-roco:64740"], ["h0-roco:64740", "h0-roco:64739"]);
  assert.deepEqual(diff.added, ["h0-roco:64739"]);
  assert.deepEqual(diff.removed, []);

  // UIC check digits for Arnold 2353 variants
  const v1 = verifyUicNumber("103 115-2");
  assert.equal(v1.valid, true);
  assert.equal(v1.expectedCheckDigit, 2);

  const v2 = verifyUicNumber("103 170-2");
  assert.equal(v2.valid, false);
  assert.equal(v2.expectedCheckDigit, 7);
  assert.equal(v2.corrected, "103 170-7");

  // Conflicting sources must NOT be averaged
  const conflict = evaluateFieldConflict([
    { source: "src-a", value: 360, unit: "mm" },
    { source: "src-b", value: 365, unit: "mm" },
  ]);
  assert.equal(conflict.status, "CONFLICT");
  assert.equal(conflict.maxSpread, 5);

  const unitMismatch = evaluateFieldConflict([
    { source: "src-a", value: 180, unit: "mm" },
    { source: "src-b", value: 18, unit: "cm" },
  ]);
  assert.equal(unitMismatch.status, "CONFLICT");

  // Failed/empty fetch never deletes existing catalog entries
  const existing = [{ id: "n-arnold:2353", name: "BR 103" }];
  const failedFetch = safeMergeCatalog(existing, null, (x) => x.id);
  assert.equal(failedFetch.aborted, true);
  assert.equal(failedFetch.merged.length, 1);
  assert.deepEqual(failedFetch.removedIds, []);

  const emptyFetch = safeMergeCatalog(existing, [], (x) => x.id);
  assert.equal(emptyFetch.aborted, true);
  assert.equal(emptyFetch.merged.length, 1);

  // Idempotent merge on repeated run
  const run1 = safeMergeCatalog(existing, [{ id: "n-arnold:2353", name: "BR 103" }], (x) => x.id);
  assert.equal(run1.aborted, false);
  assert.deepEqual(run1.addedIds, []);
  assert.deepEqual(run1.updatedIds, []);
  assert.deepEqual(run1.removedIds, []);
});
