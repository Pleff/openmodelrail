import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkTrackGeometry, type TrackItemDoc, type ValidationIssue } from "../../validate/src/validate.js";
import { analyze, type Prototypes, type Vehicles } from "../../data-quality/src/quality.js";
import { diffCatalogIds, type IdDiff } from "./evidence.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const DATA_DIR = path.join(REPO_ROOT, "data");
const DIST_DIR = path.join(REPO_ROOT, "dist");

interface TrackCatalogDoc {
  id: string;
  maker?: string;
  scale: string;
  gaugeMm: number;
  kind: string;
  sources?: Record<string, unknown>;
  items: Array<
    TrackItemDoc & {
      article: string;
      name: string;
      kind: string;
      hand?: string;
      mirrorRef?: string;
      parametric?: Record<string, number>;
      src?: string;
      certainty?: string;
    }
  >;
}

interface TrackSystemAudit {
  id: string;
  maker: string;
  scale: string;
  gaugeMm: number;
  items: number;
  duplicateIds: number;
  missingFunctionalDims: number;
  missingSources: number;
  geometryErrors: number;
  brokenMirrorRefs: number;
  assumedItems: number;
}

export interface AuditSnapshot {
  capturedAt: string;
  tracks: {
    catalogCount: number;
    uniqueItemCount: number;
    duplicateItemCount: number;
    missingFunctionalDims: number;
    missingSources: number;
    geometryErrors: number;
    brokenMirrorRefs: number;
    assumedItems: number;
    bySystem: TrackSystemAudit[];
    itemIds: string[];
  };
  vehicles: {
    catalogCount: number;
    uniqueArticleCount: number;
    unitCount: number;
    explicitVariantCount: number;
    missingLengthMm: number;
    missingMinRadiusMm: number;
    missingDecoder: number;
    missingPowered: number;
    missingRunningNumber: number;
    invalidPrototypeRefs: number;
    sourceIssues: number;
    duplicateGroups: number;
    byCatalog: Array<{ id: string; articles: number; units: number; unsplit: number; invalidRefs: number }>;
    articleIds: string[];
  };
  prototypes: {
    catalogCount: number;
    count: number;
    prototypeIds: string[];
  };
  distComparison: {
    distPresent: boolean;
    tracksApiDiff?: IdDiff;
    tracksSearchDiff?: IdDiff;
    vehiclesApiDiff?: IdDiff;
    vehiclesSearchDiff?: IdDiff;
    prototypesApiDiff?: IdDiff;
    prototypesSearchDiff?: IdDiff;
    missingInDistTotal: number;
  };
  intentionalFiltersNote: string[];
}

function readOmrailJson<T>(dir: string, kindFilter?: string): T[] {
  if (!fs.existsSync(dir)) return [];
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".omrail.json"))
    .sort();
  const docs: T[] = [];
  for (const file of files) {
    const parsed = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as T & { kind?: string };
    if (!kindFilter || parsed.kind === kindFilter) {
      docs.push(parsed);
    }
  }
  return docs;
}

function countMissingTrackFunctionalDims(item: TrackCatalogDoc["items"][number]): number {
  const p = item.parametric ?? {};
  let missing = 0;
  if (item.kind === "STRAIGHT" || item.kind === "BUFFER") {
    if (p.lengthMm === undefined) missing++;
  } else if (item.kind === "CURVE") {
    if (p.radiusMm === undefined) missing++;
    if (p.angleDeg === undefined) missing++;
  } else if (item.kind === "TURNOUT" || item.kind === "THREE_WAY") {
    if (p.lengthMm === undefined) missing++;
    if (p.radiusMm === undefined) missing++;
    if (p.angleDeg === undefined) missing++;
  } else if (item.kind === "CROSSING" || item.kind === "DOUBLE_SLIP" || item.kind === "SINGLE_SLIP") {
    if (p.lengthMm === undefined) missing++;
    if (p.angleDeg === undefined) missing++;
  }
  return missing;
}

export function runAudit(): AuditSnapshot {
  const trackCatalogs = readOmrailJson<TrackCatalogDoc>(path.join(DATA_DIR, "tracks"), "track-system");
  const vehicleCatalogs = readOmrailJson<Vehicles>(path.join(DATA_DIR, "vehicles"), "vehicle-catalog");
  const prototypeCatalogs = readOmrailJson<Prototypes>(path.join(DATA_DIR, "prototypes"), "prototype-catalog");

  const allTrackIds: string[] = [];
  const seenTrackIds = new Set<string>();
  let dupTracks = 0;
  let trackMissingDims = 0;
  let trackMissingSources = 0;
  let trackGeomErrors = 0;
  let trackBrokenMirrors = 0;
  let trackAssumed = 0;
  const bySystem: TrackSystemAudit[] = [];

  for (const cat of trackCatalogs) {
    const localIds = new Set(cat.items.map((i) => i.id));
    let sysDups = 0;
    let sysMissingDims = 0;
    let sysMissingSources = 0;
    let sysGeomErrors = 0;
    let sysBrokenMirrors = 0;
    let sysAssumed = 0;

    for (const item of cat.items) {
      if (seenTrackIds.has(item.id)) {
        dupTracks++;
        sysDups++;
      } else {
        seenTrackIds.add(item.id);
        allTrackIds.push(item.id);
      }

      const md = countMissingTrackFunctionalDims(item);
      trackMissingDims += md;
      sysMissingDims += md;

      if (!item.src || !(cat.sources && Object.hasOwn(cat.sources, item.src))) {
        trackMissingSources++;
        sysMissingSources++;
      }

      const issues: ValidationIssue[] = [];
      checkTrackGeometry(item, `${cat.id}.omrail.json`, issues);
      if (issues.length > 0) {
        trackGeomErrors += issues.length;
        sysGeomErrors += issues.length;
      }

      if (item.mirrorRef && !localIds.has(item.mirrorRef)) {
        trackBrokenMirrors++;
        sysBrokenMirrors++;
      }

      if (item.certainty === "ASSUMED") {
        trackAssumed++;
        sysAssumed++;
      }
    }

    bySystem.push({
      id: cat.id,
      maker: cat.maker ?? "(unknown)",
      scale: cat.scale,
      gaugeMm: cat.gaugeMm,
      items: cat.items.length,
      duplicateIds: sysDups,
      missingFunctionalDims: sysMissingDims,
      missingSources: sysMissingSources,
      geometryErrors: sysGeomErrors,
      brokenMirrorRefs: sysBrokenMirrors,
      assumedItems: sysAssumed,
    });
  }

  const vq = analyze(vehicleCatalogs, prototypeCatalogs);
  const allVehicleIds = vehicleCatalogs.flatMap((c) => c.articles.map((a) => a.id)).sort();
  const allProtoIds = prototypeCatalogs.flatMap((c) => c.prototypes.map((p) => p.id)).sort();

  const distIndexPath = path.join(DIST_DIR, "api", "v0.1", "index.json");
  const distSearchPath = path.join(DIST_DIR, "data", "search-index.json");

  let distComparison: AuditSnapshot["distComparison"] = {
    distPresent: false,
    missingInDistTotal: 0,
  };

  if (fs.existsSync(distIndexPath) && fs.existsSync(distSearchPath)) {
    const idx = JSON.parse(fs.readFileSync(distIndexPath, "utf8")) as {
      tracks: Array<{ id: string; url: string }>;
      vehicles: Array<{ id: string; url: string }>;
      prototypes: Array<{ id: string; url: string }>;
    };
    const search = JSON.parse(fs.readFileSync(distSearchPath, "utf8")) as {
      tracks: Array<{ id: string }>;
      vehicles: Array<{ id: string }>;
      prototypes: Array<{ id: string }>;
    };

    const apiTrackIds: string[] = [];
    for (const entry of idx.tracks) {
      const p = path.join(DIST_DIR, entry.url.replace(/^\.\//, ""));
      if (fs.existsSync(p)) {
        const doc = JSON.parse(fs.readFileSync(p, "utf8")) as TrackCatalogDoc;
        apiTrackIds.push(...doc.items.map((i) => i.id));
      }
    }
    const apiVehicleIds: string[] = [];
    for (const entry of idx.vehicles) {
      const p = path.join(DIST_DIR, entry.url.replace(/^\.\//, ""));
      if (fs.existsSync(p)) {
        const doc = JSON.parse(fs.readFileSync(p, "utf8")) as Vehicles;
        apiVehicleIds.push(...doc.articles.map((a) => a.id));
      }
    }
    const apiProtoIds: string[] = [];
    for (const entry of idx.prototypes) {
      const p = path.join(DIST_DIR, entry.url.replace(/^\.\//, ""));
      if (fs.existsSync(p)) {
        const doc = JSON.parse(fs.readFileSync(p, "utf8")) as Prototypes;
        apiProtoIds.push(...doc.prototypes.map((pr) => pr.id));
      }
    }

    const tracksApiDiff = diffCatalogIds(allTrackIds, apiTrackIds);
    const tracksSearchDiff = diffCatalogIds(
      allTrackIds,
      search.tracks.map((t) => t.id)
    );
    const vehiclesApiDiff = diffCatalogIds(allVehicleIds, apiVehicleIds);
    const vehiclesSearchDiff = diffCatalogIds(
      allVehicleIds,
      search.vehicles.map((v) => v.id)
    );
    const prototypesApiDiff = diffCatalogIds(allProtoIds, apiProtoIds);
    const prototypesSearchDiff = diffCatalogIds(
      allProtoIds,
      search.prototypes.map((p) => p.id)
    );

    const missingInDistTotal =
      tracksApiDiff.removed.length +
      tracksSearchDiff.removed.length +
      vehiclesApiDiff.removed.length +
      vehiclesSearchDiff.removed.length +
      prototypesApiDiff.removed.length +
      prototypesSearchDiff.removed.length;

    distComparison = {
      distPresent: true,
      tracksApiDiff,
      tracksSearchDiff,
      vehiclesApiDiff,
      vehiclesSearchDiff,
      prototypesApiDiff,
      prototypesSearchDiff,
      missingInDistTotal,
    };
  }

  return {
    capturedAt: new Date().toISOString(),
    tracks: {
      catalogCount: trackCatalogs.length,
      uniqueItemCount: allTrackIds.length,
      duplicateItemCount: dupTracks,
      missingFunctionalDims: trackMissingDims,
      missingSources: trackMissingSources,
      geometryErrors: trackGeomErrors,
      brokenMirrorRefs: trackBrokenMirrors,
      assumedItems: trackAssumed,
      bySystem,
      itemIds: allTrackIds.sort(),
    },
    vehicles: {
      catalogCount: vehicleCatalogs.length,
      uniqueArticleCount: vq.total.articles,
      unitCount: vq.total.units,
      explicitVariantCount: 0,
      missingLengthMm: vq.total.fields.lengthMm?.missing ?? 0,
      missingMinRadiusMm: vq.total.fields.minRadiusMm?.missing ?? 0,
      missingDecoder: vq.total.fields.decoder?.missing ?? 0,
      missingPowered: vq.total.fields.powered?.missing ?? 0,
      missingRunningNumber: vq.total.fields.runningNumber?.missing ?? 0,
      invalidPrototypeRefs: vq.invalid.length,
      sourceIssues: vq.sourceIssues.length,
      duplicateGroups: vq.vehicleDuplicates.length,
      byCatalog: Object.entries(vq.byCatalog).map(([id, m]) => ({
        id,
        articles: m.articles,
        units: m.units,
        unsplit: m.unsplit,
        invalidRefs: m.invalidRefs,
      })),
      articleIds: allVehicleIds,
    },
    prototypes: {
      catalogCount: prototypeCatalogs.length,
      count: vq.prototypes.count,
      prototypeIds: allProtoIds,
    },
    distComparison,
    intentionalFiltersNote: [
      "compatibility.omrail.json and h0-compatibility.omrail.json are track-compatibility documents, excluded from track-system item counts.",
      "Schema v0.1 has no explicit variants[] field on vehicleArticle; explicitVariantCount is 0 (multi-unit packs counted via unitCount).",
      "Retail pack/set articles without standalone geometry (e.g. Märklin 5202 = 5203 + 5204) are tracked in evidence ledgers, not duplicated as track items.",
    ],
  };
}

function main() {
  const args = process.argv.slice(2);
  const snapshot = runAudit();

  const jsonIdx = args.indexOf("--json");
  if (jsonIdx >= 0 && args[jsonIdx + 1]) {
    const outPath = args[jsonIdx + 1];
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
    console.log(`Saved audit snapshot to ${outPath}`);
  }

  console.log("=== OpenModelRail Inventory Audit ===");
  console.log(
    `Tracks    : ${snapshot.tracks.catalogCount} systems, ${snapshot.tracks.uniqueItemCount} unique items, ` +
      `missingDims=${snapshot.tracks.missingFunctionalDims}, geomErrors=${snapshot.tracks.geometryErrors}, ` +
      `brokenMirror=${snapshot.tracks.brokenMirrorRefs}, missingSrc=${snapshot.tracks.missingSources}, assumed=${snapshot.tracks.assumedItems}`
  );
  console.log(
    `Vehicles  : ${snapshot.vehicles.catalogCount} catalogs, ${snapshot.vehicles.uniqueArticleCount} articles, ` +
      `${snapshot.vehicles.unitCount} units, ${snapshot.vehicles.explicitVariantCount} explicit variants, ` +
      `invalidProtoRefs=${snapshot.vehicles.invalidPrototypeRefs}, srcIssues=${snapshot.vehicles.sourceIssues}, dupGroups=${snapshot.vehicles.duplicateGroups}`
  );
  console.log(
    `Prototypes: ${snapshot.prototypes.catalogCount} catalogs, ${snapshot.prototypes.count} prototypes`
  );
  if (snapshot.distComparison.distPresent) {
    console.log(`dist diff : missingInDistTotal=${snapshot.distComparison.missingInDistTotal}`);
    console.log(
      `  tracks  api(+${snapshot.distComparison.tracksApiDiff?.added.length}/-${snapshot.distComparison.tracksApiDiff?.removed.length}) ` +
        `search(+${snapshot.distComparison.tracksSearchDiff?.added.length}/-${snapshot.distComparison.tracksSearchDiff?.removed.length})`
    );
    console.log(
      `  vehicles api(+${snapshot.distComparison.vehiclesApiDiff?.added.length}/-${snapshot.distComparison.vehiclesApiDiff?.removed.length}) ` +
        `search(+${snapshot.distComparison.vehiclesSearchDiff?.added.length}/-${snapshot.distComparison.vehiclesSearchDiff?.removed.length})`
    );
    console.log(
      `  protos   api(+${snapshot.distComparison.prototypesApiDiff?.added.length}/-${snapshot.distComparison.prototypesApiDiff?.removed.length}) ` +
        `search(+${snapshot.distComparison.prototypesSearchDiff?.added.length}/-${snapshot.distComparison.prototypesSearchDiff?.removed.length})`
    );
  } else {
    console.log("dist diff : dist/ not present");
  }

  console.log("\nTrack systems:");
  for (const s of snapshot.tracks.bySystem) {
    console.log(
      `  ${s.id.padEnd(24)} ${s.scale.padEnd(3)} ${String(s.gaugeMm).padStart(4)}mm  items=${String(s.items).padStart(3)}  ` +
        `missDim=${s.missingFunctionalDims} geomErr=${s.geometryErrors} mirrorErr=${s.brokenMirrorRefs} assumed=${s.assumedItems}`
    );
  }

  const cmpIdx = args.indexOf("--compare");
  if (cmpIdx >= 0 && args[cmpIdx + 1]) {
    const baseline = JSON.parse(fs.readFileSync(args[cmpIdx + 1], "utf8")) as AuditSnapshot;
    const trackDiff = diffCatalogIds(baseline.tracks.itemIds, snapshot.tracks.itemIds);
    const vehicleDiff = diffCatalogIds(baseline.vehicles.articleIds, snapshot.vehicles.articleIds);
    const protoDiff = diffCatalogIds(baseline.prototypes.prototypeIds, snapshot.prototypes.prototypeIds);

    console.log("\n=== Before / After Comparison ===");
    console.log(`Tracks     : ${baseline.tracks.uniqueItemCount} -> ${snapshot.tracks.uniqueItemCount} (+${trackDiff.added.length} / -${trackDiff.removed.length})`);
    if (trackDiff.added.length) console.log(`  Added tracks  : ${trackDiff.added.join(", ")}`);
    if (trackDiff.removed.length) console.log(`  Removed tracks: ${trackDiff.removed.join(", ")}`);
    console.log(`Vehicles   : ${baseline.vehicles.uniqueArticleCount} -> ${snapshot.vehicles.uniqueArticleCount} (+${vehicleDiff.added.length} / -${vehicleDiff.removed.length})`);
    if (vehicleDiff.added.length) console.log(`  Added vehicles  : ${vehicleDiff.added.join(", ")}`);
    if (vehicleDiff.removed.length) console.log(`  Removed vehicles: ${vehicleDiff.removed.join(", ")}`);
    console.log(`Prototypes : ${baseline.prototypes.count} -> ${snapshot.prototypes.count} (+${protoDiff.added.length} / -${protoDiff.removed.length})`);
    if (protoDiff.added.length) console.log(`  Added protos  : ${protoDiff.added.join(", ")}`);
    if (protoDiff.removed.length) console.log(`  Removed protos: ${protoDiff.removed.join(", ")}`);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
