import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildTrackMesh,
  buildTrainMesh,
  buildVehicleMesh,
  renderSignalSvg,
  renderTrackCrossSectionSvg,
  renderTrackSvg,
  renderTrainElevationSvg,
  renderVehicleElevationSvg,
  resolveTrackCompatibility,
  resolveTrackProfile,
  resolvePrototypeGaugeMm,
  resolveVehicleSet,
  resolveVehicleVisual,
} from "../dist/index.js";

const PKG_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(PKG_DIR, "..", "..");
const DIST_DIR = path.join(PKG_DIR, "dist");

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, relPath), "utf8"));
}

test("dist contains index and all 8 module JS + .d.ts files", () => {
  const modules = [
    "index",
    "svg",
    "signal-svg",
    "track-profile",
    "vehicle-appearance",
    "vehicle-set",
    "track3d",
    "vehicle3d",
    "track-compatibility",
  ];
  for (const mod of modules) {
    assert.ok(fs.existsSync(path.join(DIST_DIR, `${mod}.js`)), `missing ${mod}.js`);
    assert.ok(fs.existsSync(path.join(DIST_DIR, `${mod}.d.ts`)), `missing ${mod}.d.ts`);
  }
});

test("renders 2D track SVG, cross-section SVG, and 3D track mesh from real catalog data", () => {
  const catalog = readJson("data/tracks/h0-maerklin-c.omrail.json");
  const straight = catalog.items.find((it) => it.article === "24188");
  assert.ok(straight, "expected h0-maerklin-c:24188");

  const svg = renderTrackSvg(straight, undefined, catalog.gaugeMm);
  assert.ok(svg.includes("<svg") && svg.includes("<path"));
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);

  const profile = resolveTrackProfile(catalog, straight);
  const crossSvg = renderTrackCrossSectionSvg(profile, "de", { clearance: "NEM102" });
  assert.ok(crossSvg.includes("<svg"));
  assert.doesNotMatch(crossSvg, /NaN|undefined|Infinity/);

  const meshData = buildTrackMesh(straight, profile);
  assert.ok(Array.isArray(meshData.mesh.pos) && meshData.mesh.pos.length > 0);
  assert.ok(meshData.mesh.pos.every((n) => Number.isFinite(n)));
});

test("renders 2-wing semaphore signal SVG with folded lower wing at Hp0", () => {
  const hp0 = { code: "Hp0", name: "Halt", meaning: "STOP", lights: ["red"] };
  const hp2 = { code: "Hp2", name: "Langsamfahrt", meaning: "PROCEED_SLOW", lights: ["green", "yellow"] };
  const svgHp0 = renderSignalSvg({
    signalSystemRef: "de-hv:system",
    construction: "SEMAPHORE",
    mastType: "LATTICE",
    aspect: hp0,
    allAspects: [hp0, hp2],
  });
  assert.ok(svgHp0.includes("translate(60,74) rotate(90)"));
  const svgHp2 = renderSignalSvg({
    signalSystemRef: "de-hv:system",
    construction: "SEMAPHORE",
    mastType: "LATTICE",
    aspect: hp2,
    allAspects: [hp0, hp2],
  });
  assert.ok(svgHp2.includes("translate(60,74) rotate(-42)"));
});

test("renders vehicle elevation SVG and 3D mesh from real catalog data", () => {
  const prototypes = readJson("data/prototypes/de-rail.omrail.json").prototypes;
  const vehicles = readJson("data/vehicles/h0-maerklin.omrail.json").articles;
  const article = vehicles.find((a) => a.article === "39322");
  assert.ok(article, "expected h0-maerklin:39322");
  const unit = article.units[0];
  const prototype = prototypes.find((p) => p.id === unit.prototypeRef);
  assert.ok(prototype, "expected linked prototype for 39322");

  const visual = resolveVehicleVisual({ prototype, unit, article });
  const svg = renderVehicleElevationSvg(visual);
  assert.ok(svg.includes("<svg"));
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);

  const { mesh } = buildVehicleMesh(visual);
  assert.ok(Array.isArray(mesh.pos) && mesh.pos.length > 0);
  assert.ok(mesh.pos.every((n) => Number.isFinite(n)));
});

test("renders every unit of a set as one train", () => {
  const catalog = readJson("data/vehicles/h0-maerklin.omrail.json");
  const byId = new Map(readJson("data/prototypes/freight-cars.omrail.json").prototypes.map((p) => [p.id, p]));
  const article = catalog.articles.find((a) => a.article === "46094");
  assert.ok(article, "expected h0-maerklin:46094");
  const parts = resolveVehicleSet(article, catalog.scaleRatio, (id) => byId.get(id));
  assert.equal(parts.length, article.units.length);
  const svg = renderTrainElevationSvg(parts.map((p) => ({ visual: p.visual, badge: `${p.firstUnit + 1}` })));
  assert.equal(svg.match(/data-train-part=/g).length, article.units.length);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  assert.ok(buildTrainMesh(parts.map((p) => p.visual)).mesh.pos.every((n) => Number.isFinite(n)));
});

test("resolves narrow-gauge Feldbahn proportions with true length and axle count", () => {
  const h0f = readJson("data/vehicles/h0f-busch.omrail.json");
  const gmeinder = h0f.articles.find((a) => a.article === "12116");
  assert.ok(gmeinder, "expected h0f-busch:12116");
  assert.equal(resolvePrototypeGaugeMm({ scale: h0f.scale, scaleRatio: h0f.scaleRatio, gaugeMm: h0f.gaugeMm }), 600);
  const visual = resolveVehicleVisual({
    unit: gmeinder.units[0],
    article: gmeinder,
    scale: h0f.scale,
    scaleRatio: h0f.scaleRatio,
    gaugeMm: h0f.gaugeMm,
  });
  assert.equal(visual.prototypeGaugeMm, 600);
  assert.equal(visual.lengthMm, 3045);
  assert.equal(visual.appearance.bodyStyle, "SHUNTER");
  assert.equal(visual.appearance.wheels.length, 2);
  const svg = renderVehicleElevationSvg(visual);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|(?:width|height|r)="-/);
  const { mesh } = buildVehicleMesh(visual);
  assert.ok(mesh.pos.every((n) => Number.isFinite(n)));
});

test("renders long multi-car trainset at true scale in scrollable SVG", () => {
  const prototypes = readJson("data/prototypes/de-rail.omrail.json").prototypes;
  const ice4 = prototypes.find((p) => p.id === "de-rail:ice-4");
  assert.ok(ice4, "expected de-rail:ice-4");
  const visual = resolveVehicleVisual({ prototype: ice4 });
  const svg = renderVehicleElevationSvg(visual);
  assert.ok(svg.includes('data-scrollable="true"'));
  const vbMatch = svg.match(/viewBox="0 0 (\d+) 86"/);
  assert.ok(vbMatch && Number(vbMatch[1]) >= 3000, `expected wide viewBox, got ${vbMatch?.[1]}`);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|(?:width|height|r)="-/);
});

test("resolves track compatibility between h0-maerklin-c and h0-trix-c", () => {
  const maerklinC = readJson("data/tracks/h0-maerklin-c.omrail.json");
  const trixC = readJson("data/tracks/h0-trix-c.omrail.json");
  const compat = resolveTrackCompatibility(maerklinC, trixC, new Map());
  assert.equal(compat.compatibility, "INCOMPATIBLE");
  assert.ok(compat.reasons.includes("POWER_SYSTEM"));
});

test("renders asymmetric control trailer, stake-free flatcar, gas tank, and vintage electric rods", () => {
  const ct = resolveVehicleVisual({
    unit: { kind: "CAR", category: "CONTROL_TRAILER", lengthMm: 303 },
    article: { name: "Steuerwagen IC" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.ok(renderVehicleElevationSvg(ct).includes('data-part="control-cab"'));
  assert.ok(buildVehicleMesh(ct).mesh.pos.every((n) => Number.isFinite(n)));

  const autoFlat = resolveVehicleVisual({
    unit: { kind: "CAR", category: "FLAT", lengthMm: 300 },
    article: { name: "Autotransportwagen" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(autoFlat.hasStakes, false);
  assert.ok(!renderVehicleElevationSvg(autoFlat).includes('data-part="stake"'));

  const gas = resolveVehicleVisual({
    unit: { kind: "CAR", category: "TANK", lengthMm: 190 },
    article: { name: "Druckgaskesselwagen Zags" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  const gasSvg = renderVehicleElevationSvg(gas);
  assert.ok(gasSvg.includes('data-part="sun-shield"'));
  assert.ok(gasSvg.includes('data-part="gas-stripe"'));
  assert.ok(buildVehicleMesh(gas).mesh.pos.every((n) => Number.isFinite(n)));

  const e52 = readJson("data/prototypes/de-rail.omrail.json").prototypes.find((p) => p.id === "de-rail:e-52");
  assert.ok(renderVehicleElevationSvg(resolveVehicleVisual({ prototype: e52 })).includes('data-part="coupling-rod"'));
});

test("renders battery/hybrid locos as locos, dining/sleeping colors, and Schwenkdach hopper", () => {
  const batt = resolveVehicleVisual({
    unit: { kind: "LOCO", traction: "BATTERY", lengthMm: 74 },
    article: { name: "Akku-Lokomotive BR Ka" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(batt.appearance.bodyStyle, "SHUNTER");

  const dining = resolveVehicleVisual({
    unit: { kind: "CAR", category: "DINING", lengthMm: 303 },
    article: { name: "Speisewagen" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(dining.livery.body, "#8c1d24");

  const tadgs = resolveVehicleVisual({
    unit: { kind: "CAR", category: "OTHER", lengthMm: 159 },
    article: { name: "Schwenkdachwagen Tadgs-y" },
    scale: "TT", scaleRatio: 120, gaugeMm: 12,
  });
  assert.equal(tadgs.freightSubtype, "HOPPER");
});

test("DQ-VISUAL-07: DB AG Era V/VI coaches, FS XMPR, steam Fotoanstrich, and Era II gas tank guard", () => {
  const dbmu = readJson("data/prototypes/passenger-cars.omrail.json").prototypes.find((p) => p.id === "passenger-cars:dbmu-1974");
  assert.ok(dbmu, "expected passenger-cars:dbmu-1974");
  const dbuza = resolveVehicleVisual({
    prototype: dbmu,
    unit: { kind: "CAR", category: "PASSENGER", eras: ["V", "VI"], railwayRefs: ["railway:db-ag"] },
    article: { name: "2-tlg. Set 2: Doppelstockwagen, DB AG" },
    scale: "TT", scaleRatio: 120, gaugeMm: 12,
  });
  assert.equal(dbuza.livery.body, "#bf1e24");
  assert.equal(dbuza.livery.label, "DB Verkehrsrot (Ep. V/VI)");

  const xmpr = resolveVehicleVisual({
    unit: { kind: "LOCO", traction: "ELECTRIC", eras: ["V"], railwayRefs: ["railway:fs"] },
    article: { name: 'FS, electric locomotive class E.652 019, "XMPR 2" livery' },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(xmpr.livery.body, "#e8ecef");
  assert.equal(xmpr.livery.label, "FS XMPR");

  const foto = resolveVehicleVisual({
    unit: { kind: "LOCO", traction: "STEAM", eras: ["I"] },
    article: { name: "Dampflokomotive Typ U Lok 3 der NÖLB Fotoanstrich Ep.I" },
    scale: "H0e", scaleRatio: 87, gaugeMm: 9,
  });
  assert.equal(foto.livery.body, "#7f848a");
  assert.equal(foto.livery.label, "Fotolack Grau");

  const gasEra2 = resolveVehicleVisual({
    unit: { kind: "CAR", category: "TANK", eras: ["II"], railwayRefs: ["railway:drg"], lengthMm: 290 },
    article: { name: "Gaskesselwagen." },
    scale: "1", scaleRatio: 32, gaugeMm: 45,
  });
  assert.equal(gasEra2.isPressureGasTank, false);

  const gasEra5 = resolveVehicleVisual({
    unit: { kind: "CAR", category: "TANK", eras: ["V"], railwayRefs: ["railway:db-ag"], lengthMm: 180 },
    article: { name: "Gaskesselwagen DB AG" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(gasEra5.isPressureGasTank, true);
});
