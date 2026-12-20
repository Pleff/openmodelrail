import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkTrackGeometry, type TrackItemDoc, type ValidationIssue } from "../../validate/src/validate.js";
import {
  buildCurveGeometry,
  buildStraightGeometry,
  buildTurnoutGeometry,
  round6,
  verifyCircleClosure,
  verifyEquivalentChain,
  verifyTurnoutCounterCurve,
} from "./geometry.js";
import { formatDryRunDiff, type DryRunChange } from "./evidence.js";
import { parseXtp } from "./xtp.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const TRACK_OUT_PATH = path.join(REPO_ROOT, "data", "tracks", "h0-maerklin-m.omrail.json");
const COMPAT_PATH = path.join(REPO_ROOT, "data", "tracks", "h0-compatibility.omrail.json");

const CATALOG_ID = "h0-maerklin-m";
const DEG_24_17 = 24 + 17 / 60; // 24.283333...°
const DEG_5_43 = 5 + 43 / 60; // 5.716666...°

interface FullTrackItem extends TrackItemDoc {
  article: string;
  name: string;
  kind: string;
  hand?: "LEFT" | "RIGHT" | "SYMMETRIC";
  mirrorRef?: string;
  parametric: Record<string, number>;
  electric?: { drive?: "NONE" | "PREPARED" | "INSTALLED"; driveAddresses?: number };
  externalRefs?: Record<string, string>;
  src: string;
  certainty: "CONFIRMED" | "MEASURED" | "CONFLICTING" | "ASSUMED";
  note?: string;
}

export function buildMaerklinMCatalog() {
  const items: FullTrackItem[] = [
    {
      id: `${CATALOG_ID}:5106`,
      article: "5106",
      name: "Gerade 1/1 (180 mm)",
      kind: "STRAIGHT",
      parametric: { lengthMm: 180 },
      geometry: buildStraightGeometry(180),
      externalRefs: { xtrkcad: "5106" },
      src: "maerklin-5106",
      certainty: "CONFIRMED",
    },
    {
      id: `${CATALOG_ID}:5100`,
      article: "5100",
      name: "Gebogenes Gleis Normalkreis R1 30° (360 mm)",
      kind: "CURVE",
      parametric: { radiusMm: 360, angleDeg: 30 },
      geometry: buildCurveGeometry(360, 30),
      externalRefs: { xtrkcad: "5100" },
      src: "maerklin-5100",
      certainty: "CONFIRMED",
    },
    {
      id: `${CATALOG_ID}:5101`,
      article: "5101",
      name: "Gebogenes Gleis Normalkreis R1 15° (360 mm)",
      kind: "CURVE",
      parametric: { radiusMm: 360, angleDeg: 15 },
      geometry: buildCurveGeometry(360, 15),
      externalRefs: { xtrkcad: "5101" },
      src: "maerklin-5101",
      certainty: "CONFIRMED",
    },
    {
      id: `${CATALOG_ID}:5102`,
      article: "5102",
      name: "Gebogenes Gleis Normalkreis R1 7° 30' (360 mm)",
      kind: "CURVE",
      parametric: { radiusMm: 360, angleDeg: 7.5 },
      geometry: buildCurveGeometry(360, 7.5),
      externalRefs: { xtrkcad: "5102" },
      src: "maerklin-5102",
      certainty: "CONFIRMED",
    },
    {
      id: `${CATALOG_ID}:5200`,
      article: "5200",
      name: "Gebogenes Gleis Parallelkreis R2 30° (437,4 mm)",
      kind: "CURVE",
      parametric: { radiusMm: 437.4, angleDeg: 30 },
      geometry: buildCurveGeometry(437.4, 30),
      externalRefs: { xtrkcad: "5200" },
      src: "maerklin-5200",
      certainty: "CONFIRMED",
    },
    {
      id: `${CATALOG_ID}:5201`,
      article: "5201",
      name: "Gebogenes Gleis Parallelkreis R2 15° (437,4 mm)",
      kind: "CURVE",
      parametric: { radiusMm: 437.4, angleDeg: 15 },
      geometry: buildCurveGeometry(437.4, 15),
      externalRefs: { xtrkcad: "5201" },
      src: "maerklin-5201",
      certainty: "CONFIRMED",
    },
    {
      id: `${CATALOG_ID}:5205`,
      article: "5205",
      name: "Gebogenes Gleis Parallelkreis R2 5° 43' (437,4 mm)",
      kind: "CURVE",
      parametric: { radiusMm: 437.4, angleDeg: round6(DEG_5_43) },
      geometry: buildCurveGeometry(437.4, DEG_5_43),
      externalRefs: { xtrkcad: "5205" },
      src: "maerklin-5205",
      certainty: "CONFIRMED",
      note: "Ergibt zusammen mit 5206 (24° 17') den 30°-Bogen 5200.",
    },
    {
      id: `${CATALOG_ID}:5206`,
      article: "5206",
      name: "Gebogenes Gleis Parallelkreis R2 24° 17' (437,4 mm)",
      kind: "CURVE",
      parametric: { radiusMm: 437.4, angleDeg: round6(DEG_24_17) },
      geometry: buildCurveGeometry(437.4, DEG_24_17),
      externalRefs: { xtrkcad: "5206" },
      src: "maerklin-5206",
      certainty: "CONFIRMED",
      note: "Gegenbogen der Weichen 5203/5204 (Paar 5202), 5221, 5207 und 5214.",
    },
    {
      id: `${CATALOG_ID}:5203`,
      article: "5203",
      name: "Weiche links 24° 17' (180 mm)",
      kind: "TURNOUT",
      hand: "LEFT",
      mirrorRef: `${CATALOG_ID}:5204`,
      parametric: { lengthMm: 180, radiusMm: 437.4, angleDeg: round6(DEG_24_17) },
      geometry: buildTurnoutGeometry(180, 437.4, DEG_24_17, "LEFT"),
      electric: { drive: "INSTALLED", driveAddresses: 1 },
      externalRefs: { xtrkcad: "5203", legacySet: "5202" },
      src: "maerklin-5203",
      certainty: "CONFIRMED",
      note: "Gerader Strang 180 mm, Abzweig entspricht Bogen 5206 (R 437,4 mm, 24° 17'). Reines Kreisbogenmodell (Sehne X = 179,88 mm, Abweichung 0,12 mm zur Geraden). Mit elektromagnetischem Antrieb und Laterne; Teil des Weichenpaars 5202.",
    },
    {
      id: `${CATALOG_ID}:5204`,
      article: "5204",
      name: "Weiche rechts 24° 17' (180 mm)",
      kind: "TURNOUT",
      hand: "RIGHT",
      mirrorRef: `${CATALOG_ID}:5203`,
      parametric: { lengthMm: 180, radiusMm: 437.4, angleDeg: round6(DEG_24_17) },
      geometry: buildTurnoutGeometry(180, 437.4, DEG_24_17, "RIGHT"),
      electric: { drive: "INSTALLED", driveAddresses: 1 },
      externalRefs: { xtrkcad: "5204", legacySet: "5202" },
      src: "maerklin-5204",
      certainty: "CONFIRMED",
      note: "Gerader Strang 180 mm, Abzweig entspricht Bogen 5206 (R 437,4 mm, 24° 17'). Reines Kreisbogenmodell (Sehne X = 179,88 mm, Abweichung 0,12 mm zur Geraden). Mit elektromagnetischem Antrieb und Laterne; Teil des Weichenpaars 5202.",
    },
  ];

  return {
    $schema: "https://openmodelrail.org/schema/v0.1/track-system.schema.json",
    omrail: "0.1.0",
    revision: "2026.12.1",
    kind: "track-system",
    id: CATALOG_ID,
    name: "H0 – Märklin M-Gleis (Pilot-Kernbestand)",
    lang: "de",
    license: "CC0-1.0",
    maker: "Märklin",
    scale: "H0",
    scaleRatio: 87,
    gaugeMm: 16.5,
    powerSystem: "3L-AC",
    trackSpacingMm: 77.4,
    railProfile: "Mittelleiter (Punktkontakte, Metallbettung)",
    ballast: {
      integrated: true,
      note: "Integrierter Blech-/Metallbettungskörper; Bauhöhe hier noch nicht herstellerbelegt.",
    },
    joiner: "M-Gleis-Stecklaschen; Übergang zum C-Gleis über 24951, zum K-Gleis über 2291",
    features: [
      "Historisches Märklin H0 Dreileiter-Metallgleis mit integrierter Bettung",
      "Normalkreis R1 = 360 mm, Parallelkreis R2 = 437,4 mm (Parallelabstand 77,4 mm)",
      "Pilot-Kernbestand (10 belegte Artikel); Weichenpaar 5202 ist über die Einzelartikel 5203/5204 abgebildet",
    ],
    sources: {
      "maerklin-5106": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5106",
        url: "https://www.maerklin.de/de/produkte/details/article/5106",
      },
      "maerklin-5100": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5100",
        url: "https://www.maerklin.de/de/produkte/details/article/5100",
      },
      "maerklin-5101": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5101",
        url: "https://www.maerklin.de/de/produkte/details/article/5101",
      },
      "maerklin-5102": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5102",
        url: "https://www.maerklin.de/de/produkte/details/article/5102",
      },
      "maerklin-5200": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5200",
        url: "https://www.maerklin.de/de/produkte/details/article/5200",
      },
      "maerklin-5201": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5201",
        url: "https://www.maerklin.de/de/produkte/details/article/5201",
      },
      "maerklin-5205": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5205",
        url: "https://www.maerklin.de/de/produkte/details/article/5205",
      },
      "maerklin-5206": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5206",
        url: "https://www.maerklin.de/de/produkte/details/article/5206",
      },
      "maerklin-5203": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5203",
        url: "https://www.maerklin.de/de/produkte/details/article/5203",
      },
      "maerklin-5204": {
        type: "MANUFACTURER",
        kind: "PRODUCT_PAGE",
        maker: "Märklin",
        date: "2026-12-20",
        title: "Märklin Produktdatenbank (Gesamtprogramm 2000/2001) – Art.Nr. 5204",
        url: "https://www.maerklin.de/de/produkte/details/article/5204",
      },
      "3rail-m-rail": {
        type: "OTHER",
        kind: "DATABASE",
        date: "2026-12-20",
        title: "3rail Wiki – M-Rail Componenten (Sekundärabgleich)",
        url: "https://wiki.3rail.nl/index.php/M-Rail_Componenten",
      },
    },
    items,
  };
}

export function verifyMaerklinMGeometry(catalog: ReturnType<typeof buildMaerklinMCatalog>) {
  const byArt = new Map(catalog.items.map((i) => [i.article, i]));
  const get = (a: string) => {
    const item = byArt.get(a);
    if (!item) throw new Error(`Missing item ${a}`);
    return item;
  };

  const validationErrors: ValidationIssue[] = [];
  for (const item of catalog.items) {
    checkTrackGeometry(item, `${CATALOG_ID}.omrail.json`, validationErrors);
  }

  const circles = [
    verifyCircleClosure(get("5100"), 12, 720.0),
    verifyCircleClosure(get("5200"), 12, 874.8),
  ];

  const equivalents = [
    verifyEquivalentChain(get("5100"), [get("5101"), get("5101")]),
    verifyEquivalentChain(get("5100"), [get("5102"), get("5102"), get("5102"), get("5102")]),
    verifyEquivalentChain(get("5200"), [get("5201"), get("5201")]),
    verifyEquivalentChain(get("5200"), [get("5205"), get("5206")]),
  ];

  const counterCurves = [
    verifyTurnoutCounterCurve(get("5203"), get("5206"), "LEFT", 77.4),
    verifyTurnoutCounterCurve(get("5204"), get("5206"), "RIGHT", 77.4),
  ];

  const ok =
    validationErrors.length === 0 &&
    circles.every((c) => c.withinTolerance) &&
    equivalents.every((e) => e.withinTolerance) &&
    counterCurves.every((cc) => cc.withinTolerance);

  return { ok, validationErrors, circles, equivalents, counterCurves };
}

function buildUpdatedCompatibility(existingJson: string) {
  const compat = JSON.parse(existingJson) as {
    pairs: Array<{
      systemA: string;
      systemB: string;
      compatibility: string;
      reasons?: string[];
      adapterRefs?: string[];
      adapterNote?: string;
      note?: string;
    }>;
  };

  const hasPair = compat.pairs.some(
    (p) =>
      (p.systemA === "h0-maerklin-c" && p.systemB === CATALOG_ID) ||
      (p.systemA === CATALOG_ID && p.systemB === "h0-maerklin-c")
  );

  if (!hasPair) {
    compat.pairs.push({
      systemA: "h0-maerklin-c",
      systemB: CATALOG_ID,
      compatibility: "ADAPTER",
      reasons: ["JOINER", "BALLAST_HEIGHT"],
      adapterRefs: ["h0-maerklin-c:24951"],
      adapterNote: "Übergangsgleis Märklin 24951 (C-Gleis ↔ M-Gleis, 180 mm)",
      note: "Beide 3L-AC Mittelleiter; unterschiedliches Steck-/Bettungssystem.",
    });
  }

  return { compat, addedPair: !hasPair };
}

function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const xtpIdx = args.indexOf("--xtp");

  const catalog = buildMaerklinMCatalog();
  const report = verifyMaerklinMGeometry(catalog);

  console.log("=== Pilot A: Märklin M-Gleis H0 Geometry Verification ===");
  console.log(`checkTrackGeometry errors: ${report.validationErrors.length}`);
  for (const e of report.validationErrors) console.error("  ERROR:", e.message);
  for (const c of report.circles) {
    console.log(
      `Circle ${c.count}x ${c.itemId}: posErr=${c.posErrorMm}mm, headingErr=${c.headingErrorDeg}°, ` +
        `diam=${c.measuredDiameterMm}mm (expected ${c.expectedDiameterMm}mm, err=${c.diameterErrorMm}mm) -> ${c.withinTolerance ? "OK" : "FAIL"}`
    );
  }
  for (const eq of report.equivalents) {
    console.log(
      `Equiv ${eq.partIds.join(" + ")} == ${eq.referenceId}: posErr=${eq.posErrorMm}mm, headingErr=${eq.headingErrorDeg}° -> ${eq.withinTolerance ? "OK" : "FAIL"}`
    );
  }
  for (const cc of report.counterCurves) {
    console.log(
      `Turnout ${cc.turnoutId} + ${cc.counterCurveId}: end=(${cc.endXMm}, ${cc.endYMm})mm, ` +
        `spacingErr=${cc.spacingErrorMm}mm (expected ${cc.expectedSpacingMm}mm), headingErr=${cc.headingErrorDeg}° -> ${cc.withinTolerance ? "OK" : "FAIL"}`
    );
  }

  if (xtpIdx >= 0 && args[xtpIdx + 1]) {
    const xtpPath = args[xtpIdx + 1];
    const parsed = parseXtp(fs.readFileSync(xtpPath, "utf8"), path.basename(xtpPath));
    console.log(`\nXTrackCAD cross-check (${parsed.sourceName}): ${parsed.entries.length} entries, ${parsed.errors.length} errors`);
    for (const item of catalog.items) {
      const match = parsed.entries.find((e) => e.article === item.article);
      if (match) {
        const lastEp = match.endpoints[match.endpoints.length - 1];
        console.log(
          `  ${item.article}: XTP endpoints=${match.endpoints.length}, last=(${round6(lastEp.xMm)}, ${round6(lastEp.yMm)})mm`
        );
      }
    }
  }

  if (!report.ok) {
    throw new Error("Pilot A geometry verification failed — refusing to write files.");
  }

  const nextTrackJson = JSON.stringify(catalog, null, 2) + "\n";
  const prevTrackJson = fs.existsSync(TRACK_OUT_PATH) ? fs.readFileSync(TRACK_OUT_PATH, "utf8") : null;
  const changes: DryRunChange[] = [];

  if (prevTrackJson === null) {
    for (const item of catalog.items) {
      changes.push({
        id: item.id,
        field: "item",
        oldValue: null,
        newValue: item.parametric,
        source: item.src,
        reason: "Primary manufacturer page + 3rail Wiki cross-check",
      });
    }
  } else if (prevTrackJson !== nextTrackJson) {
    changes.push({
      id: CATALOG_ID,
      field: "catalog",
      oldValue: "(existing)",
      newValue: `${catalog.items.length} items`,
      source: "pilot-maerklin-m",
      reason: "Updated catalog output",
    });
  }

  const prevCompatJson = fs.readFileSync(COMPAT_PATH, "utf8");
  const { compat, addedPair } = buildUpdatedCompatibility(prevCompatJson);
  const nextCompatJson = JSON.stringify(compat, null, 2) + "\n";
  if (addedPair) {
    changes.push({
      id: `h0-compatibility:h0-maerklin-c<->${CATALOG_ID}`,
      field: "pairs[]",
      oldValue: null,
      newValue: "ADAPTER (h0-maerklin-c:24951)",
      source: "h0-maerklin-c:24951 / 3rail-m-rail",
      reason: "Verified adapter track 24951 connects C-Gleis and M-Gleis",
    });
  }

  console.log(`\n=== ${apply ? "APPLY" : "DRY-RUN"} Diff ===`);
  console.log(formatDryRunDiff(changes));

  if (apply) {
    if (prevTrackJson !== nextTrackJson) {
      fs.writeFileSync(TRACK_OUT_PATH, nextTrackJson, "utf8");
      console.log(`Wrote ${TRACK_OUT_PATH}`);
    }
    if (addedPair) {
      fs.writeFileSync(COMPAT_PATH, nextCompatJson, "utf8");
      console.log(`Updated ${COMPAT_PATH}`);
    }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
