import { buildTrainMesh, buildVehicleMesh } from "../../../portal/src/vehicle3d.js";
import { findSingleArticles, resolveVehicleSet } from "../../../portal/src/vehicle-set.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { resolvePrototypeGaugeMm, resolveVehicleVisual } from "../../../portal/src/vehicle-appearance.js";
import { renderTrackSvg, renderTrainElevationSvg, renderVehicleElevationSvg } from "../../../portal/src/svg.js";
import { renderSignalSvg } from "../../../portal/src/signal-svg.js";
import {
  buildAbsolutePermalink,
  buildPermalinkHash,
  parsePermalinkHash,
} from "../../../portal/src/permalink.js";
import { OpenModelRailClient } from "../../../examples/typescript-consumer/omrail-client.js";
import {
  buildGithubIssueUrl,
  buildIssueMarkdown,
  computeFieldChanges,
  functionsEqual,
  getEntityFieldDefs,
  parseFunctionLines,
  validateReportInput,
} from "../../../portal/src/report.js";
import {
  buildCompatibilityOverrideMap,
  listCompatibleSystemsForCatalog,
  type CompatibilityOverride,
  type TrackSystemCompatMeta,
} from "../../../portal/src/track-compatibility.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const DIST = path.join(REPO_ROOT, "dist");

function catalogs(folder: string) {
  const dir = path.join(REPO_ROOT, "data", folder);
  return fs.readdirSync(dir).filter(file => file.endsWith(".omrail.json"))
    .map(file => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")));
}

test("DQ-51: small vehicles without a documented height keep small proportions", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  for (const [id, documented, drawn] of [
    ["rail-plus:br-650", 3700, 3700],
    ["rail-plus:robel-54-22", undefined, 3500],
    ["rail-plus:cd-749", undefined, 4300],
    ["de-rail:koef-3", 3305, 3305],
  ] as const) {
    const prototype = prototypes.find(p => p.id === id);
    assert.ok(prototype, id);
    assert.equal(prototype.appearance.heightMm, documented, id);
    assert.equal(resolveVehicleVisual({ prototype }).heightMm, drawn, id);
  }
});

test("prototype view preserves explicit prototype livery even when railways include Cargo or Railion", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const ae66 = prototypes.find(p => p.id === "ch-at-rail:ae-6-6");
  assert.ok(ae66, "ch-at-rail:ae-6-6");
  const pure = resolveVehicleVisual({ prototype: ae66 });
  assert.equal(pure.livery.body, "#264935");
  assert.equal(pure.livery.label, "SBB Tannengrün");
  assert.equal(pure.hasInferredLivery, false);

  const cargoModel = resolveVehicleVisual({
    prototype: ae66,
    unit: { railwayRefs: ["railway:sbb-cargo"] },
    article: { name: "Ae 6/6 SBB Cargo" },
  });
  assert.equal(cargoModel.livery.body, "#bc2025");
  assert.equal(cargoModel.hasInferredLivery, true);

  for (const p of prototypes) {
    if (!p.livery?.body) continue;
    const visual = resolveVehicleVisual({ prototype: p });
    assert.equal(visual.livery.body, p.livery.body, p.id);
    assert.equal(visual.hasInferredLivery, false, p.id);
  }
});

test("reviewed variants retain their specific visuals in the portal", () => {
  const prototypes = catalogs("prototypes")
    .filter(c => ["de-rail", "ch-at-rail"].includes(c.id))
    .flatMap(c => c.prototypes);
  for (const p of prototypes) {
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, p.id);
  }
  const families: [string, number, string[]][] = [
    ["CROCODILE", 6, ["e-94", "e-94-aeg", "e-94-ssw", "rh-1020-hg"]],
    ["SLOPE", 6, ["v-320", "v-320-wiebe", "v-300", "cths-232-002"]],
    ["SLOPE", 4, ["v-200-vorserie", "br-221", "d-220-fer", "br-110-3", "e-10-12"]],
    ["BOX", 4, ["e-10-rheingold-1962", "br-112-1"]],
    ["CENTER_CAB", 4, ["br-212", "br-213", "br-110-dr", "br-112-dr"]],
  ];
  for (const [style, axles, variants] of families) {
    for (const code of variants) {
      const prototype = prototypes.find(p => p.code === code);
      assert.ok(prototype, code);
      const visual = resolveVehicleVisual({ prototype });
      assert.ok(visual.isPrototypeSpecific, code);
      assert.equal(visual.appearance.bodyStyle, style, code);
      assert.equal(visual.appearance.wheels?.length, axles, code);
      assert.equal(prototype.silhouette.wheels.length, axles, code);
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, code);
    }
  }
  const article = catalogs("vehicles").flatMap(c => c.articles)
    .find(a => a.id === "n-fleischmann:7570005");
  const unit = article.units[0];
  assert.equal(unit.prototypeRef, "de-rail:e-94-ssw");
  const prototype = prototypes.find(p => p.id === unit.prototypeRef);
  const { appearance, isPrototypeSpecific } = resolveVehicleVisual({ prototype, unit, article });
  assert.ok(isPrototypeSpecific);
  assert.equal(appearance.bodyStyle, "CROCODILE");
  assert.equal(appearance.pantographStyle, "DIAMOND");
  assert.equal(appearance.pantographs?.length, 2);
});

test("search index preserves all prototype IDs and vehicle links from the catalogs", () => {
  const search = JSON.parse(fs.readFileSync(path.join(DIST, "data/search-index.json"), "utf8"));
  const ids = new Set<string>();
  for (const catalog of catalogs("prototypes")) {
    for (const prototype of catalog.prototypes) ids.add(prototype.id);
  }
  assert.ok(ids.size >= 89);
  assert.deepEqual(search.prototypes.map((p: { id: string }) => p.id).sort(), [...ids].sort());

  const links = new Map<string, string | undefined>();
  const targets = new Set<string>();
  let linked = 0;
  for (const catalog of catalogs("vehicles")) {
    for (const article of catalog.articles) {
      const ref = article.units?.[0]?.prototypeRef ?? article.prototypeRef;
      links.set(article.id, ref);
      if (ref) {
        targets.add(ref);
        linked++;
      }
    }
  }
  assert.ok(linked >= 843);
  assert.ok(targets.size >= 89);
  for (const target of targets) assert.ok(ids.has(target), target);
  for (const vehicle of search.vehicles) {
    assert.ok(links.has(vehicle.id), vehicle.id);
    assert.equal(vehicle.prototypeRef, links.get(vehicle.id), vehicle.id);
    links.delete(vehicle.id);
  }
  assert.equal(links.size, 0, "Articles missing from search index");
});

test("dist contains core portal, API, llms.txt, and schema files", () => {
  for (const rel of [
    "index.html",
    "styles.css",
    "js/app.js",
    "js/gauge-filter.js",
    "js/track-compatibility.js",
    "js/signal-svg.js",
    "js/docs.js",
    "js/svg.js",
    "js/vehicle-appearance.js",
    "js/vehicle3d.js",
    "js/omrif.js",
    "js/tools.js",
    "js/report.js",
    "js/i18n.js",
    "docs/v0.1/README.md",
    "docs/v0.1/README.de.md",
    "docs/v0.1/tracks.md",
    "docs/v0.1/prototypes.md",
    "docs/v0.1/railways.md",
    "docs/v0.1/manufacturers.md",
    "docs/v0.1/vehicles.md",
    "docs/v0.1/digital.md",
    "docs/v0.1/layouts.md",
    "llms.txt",
    ".nojekyll",
    "api/v0.1/index.json",
    "data/search-index.json",
    "data/field-descriptions.json",
    "schema/v0.1/common.schema.json",
    "schema/v0.1/track-system.schema.json",
    "schema/v0.1/compatibility.schema.json",
    "schema/v0.1/track-backlog.schema.json",
    "schema/v0.1/manufacturer-catalog.schema.json",
    "schema/v0.1/railway-catalog.schema.json",
    "schema/v0.1/prototype-catalog.schema.json",
    "schema/v0.1/vehicle-catalog.schema.json",
    "schema/v0.1/digital-hardware.schema.json",
    "schema/v0.1/layout.schema.json",
  ]) {
    assert.ok(fs.existsSync(path.join(DIST, rel)), `Missing dist/${rel}`);
  }
});

test("api index counts match repository baseline and all URLs resolve", () => {
  const index = JSON.parse(fs.readFileSync(path.join(DIST, "api/v0.1/index.json"), "utf8"));
  const trackFiles = catalogs("tracks");
  const tracks = trackFiles.filter(c => c.kind === "track-system");
  const checkCatalogs = (key: string, docs: { id: string }[], minimum: number) => {
    assert.ok(docs.length >= minimum, key);
    assert.deepEqual(index[key].map((c: { id: string }) => c.id).sort(), docs.map(c => c.id).sort());
  };
  checkCatalogs("tracks", tracks, 11);
  checkCatalogs("compatibility", trackFiles.filter(c => c.kind === "track-compatibility"), 1);
  assert.equal(index.compatibility.length, 1);
  checkCatalogs("manufacturers", catalogs("manufacturers"), 1);
  checkCatalogs("railways", catalogs("railways"), 1);
  checkCatalogs("prototypes", catalogs("prototypes"), 3);
  checkCatalogs("vehicles", catalogs("vehicles"), 3);
  assert.ok(index.digital.length >= 9);
  assert.equal(index.layouts.length, 2);

  const allEntries = [
    ...index.tracks,
    ...index.compatibility,
    ...index.manufacturers,
    ...index.railways,
    ...index.prototypes,
    ...index.vehicles,
    ...index.digital,
    ...index.layouts,
  ];
  for (const e of allEntries) {
    assert.ok(e.sha256 && e.sha256.length === 64, `Invalid sha256 for ${e.id}`);
    const target = path.join(DIST, e.url.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(target), `Broken URL ${e.url} in index.json`);
  }

  const search = JSON.parse(fs.readFileSync(path.join(DIST, "data/search-index.json"), "utf8"));
  const trackIds = tracks.flatMap(c => c.items.map((item: { id: string }) => item.id));
  assert.ok(new Set(trackIds).size >= 491);

  // Verify api/v0.1/index.json exposes rule-engine metadata and resolves compatibility dynamically
  const compatFile = JSON.parse(
    fs.readFileSync(path.join(DIST, index.compatibility[0].url.replace(/^\.\//, "")), "utf8")
  ) as { pairs: CompatibilityOverride[] };
  const overrides = buildCompatibilityOverrideMap(compatFile.pairs);
  const metas: TrackSystemCompatMeta[] = index.tracks;
  for (const m of metas) {
    assert.equal(typeof m.ballastIntegrated, "boolean", `Missing ballastIntegrated for ${m.id}`);
    assert.ok(m.powerSystem, `Missing powerSystem for ${m.id}`);
  }
  const byId = new Map(metas.map((m) => [m.id, m]));
  const maerklinC = listCompatibleSystemsForCatalog(byId.get("h0-maerklin-c")!, metas, overrides);
  assert.ok(maerklinC.some((r) => r.otherId === "h0-maerklin-k" && r.compatibility === "ADAPTER"));
  assert.ok(maerklinC.some((r) => r.otherId === "h0-roco-line" && r.compatibility === "INCOMPATIBLE"));
  const minitrix = listCompatibleSystemsForCatalog(byId.get("n-minitrix")!, metas, overrides);
  assert.ok(minitrix.some((r) => r.otherId === "n-peco-code55" && r.compatibility === "DIRECT"));
  assert.ok(minitrix.some((r) => r.otherId === "n-fleischmann-piccolo" && r.compatibility === "ADAPTER"));
  const bttb = listCompatibleSystemsForCatalog(byId.get("tt-bttb")!, metas, overrides);
  assert.ok(bttb.some((r) => r.otherId === "tt-tillig-modellgleis" && r.compatibility === "ADAPTER"));
  assert.deepEqual(search.tracks.map((track: { id: string }) => track.id).sort(), trackIds.sort());
  assert.ok(search.prototypes.length >= 89);
  assert.ok(search.vehicles.length >= 2885);
  assert.ok(search.digital.length >= 25);
  assert.equal(search.layouts.length, 2);

  // Verify interactive signal SVG renderer across construction styles & flashing lamps
  const lightSvg = renderSignalSvg({
    construction: "LIGHT",
    mastType: "FLAT",
    signalTypeCode: "COMBINED",
    aspect: { code: "Ks1+Zs3v", name: "Fahrt mit Voranzeiger", meaning: "EXPECT_SLOW", lights: ["flashing-green"] },
  });
  assert.match(lightSvg, /<svg[^>]*>/);
  assert.match(lightSvg, /lamp-dot-flash/);
  assert.doesNotMatch(lightSvg, /NaN|undefined|Infinity/);

  const semSvg = renderSignalSvg({
    construction: "SEMAPHORE",
    mastType: "LATTICE",
    signalTypeCode: "MAIN",
    aspect: { code: "Hp2", name: "Langsamfahrt", meaning: "PROCEED_SLOW", speedLimitKmh: 40, lights: ["green", "yellow"] },
  });
  assert.match(semSvg, /rotate\(-42\)/);
  assert.doesNotMatch(semSvg, /NaN|undefined|Infinity/);

  const dwarfSvg = renderSignalSvg({
    construction: "DWARF",
    mastType: "DWARF",
    signalTypeCode: "SHUNT",
    aspect: { code: "Sh1", name: "Fahrverbot aufgehoben", meaning: "SHUNT_PROCEED", lights: ["white", "white"] },
  });
  assert.match(dwarfSvg, /Sh1/);
  assert.doesNotMatch(dwarfSvg, /NaN|undefined|Infinity/);

  const sigHw = (search.digital as Array<{ type: string; signalSystemRef?: string; scale?: string }>).filter(
    (d) => d.type === "signal-hardware"
  );
  assert.ok(sigHw.length >= 24);
  assert.ok(sigHw.every((s) => s.signalSystemRef && s.scale));

  const descs = JSON.parse(fs.readFileSync(path.join(DIST, "data/field-descriptions.json"), "utf8"));
  assert.ok(Array.isArray(index.trackBacklog) && index.trackBacklog.length >= 1);
  assert.ok(Array.isArray(search.trackBacklog) && search.trackBacklog.length > 0);
  assert.ok(typeof descs.track.mirrorRef === "string" && descs.track.mirrorRef.length > 0);
  assert.ok(typeof descs.backlog.neededInfo === "string" && descs.backlog.neededInfo.length > 0);
  assert.ok(typeof descs.track.src === "string" && descs.track.src.length > 0);
  assert.ok(typeof descs.vehicle["digital.decoder"] === "string" && descs.vehicle["digital.decoder"].length > 0);
  assert.ok(typeof descs.vehicle["lighting.headlights"] === "string" && descs.vehicle["lighting.headlights"].length > 0);
  assert.ok(typeof descs.vehicle["physics.weightGrams"] === "string" && descs.vehicle["physics.weightGrams"].length > 0);
  assert.ok(typeof descs.prototype.axleFormula === "string" && descs.prototype.axleFormula.length > 0);
  assert.ok(typeof descs.prototype["appearance.bodyStyle"] === "string" && descs.prototype["appearance.bodyStyle"].length > 0);
});

test("Taurus variants render with the correct number of single-arm pantographs", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const variants: [number, string[]][] = [
    [2, ["rh-1016", "br-183", "es64u2"]],
    [3, ["es64u2-3p"]],
    [4, ["es64u4"]],
  ];
  for (const [count, codes] of variants) {
    for (const code of codes) {
      const prototype = prototypes.find(p => p.code === code);
      assert.ok(prototype?.appearance && prototype.livery?.body && prototype.silhouette?.bodyPath, code);
      const visual = resolveVehicleVisual({ prototype });
      assert.ok(visual.isPrototypeSpecific, code);
      assert.equal(visual.appearance.pantographStyle, "SINGLE_ARM", code);
      assert.equal(visual.appearance.pantographs?.length, count, code);
      assert.equal(prototype.silhouette.wheels.length, 4, code);
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, code);
    }
  }
});

test("DQ-11: render historic 193 and Vectron variants with matching roofs", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const variants = ["br-193", "br-193-ac", "br-193-xload", "e-93"];
  for (const code of variants) {
    const prototype = prototypes.find(p => p.code === code);
    assert.ok(prototype?.appearance && prototype.livery?.body && prototype.silhouette?.bodyPath, code);
    const article = articles.find(a => a.units?.[0]?.prototypeRef === prototype.id);
    assert.ok(article, code);
    const visual = resolveVehicleVisual({ prototype, unit: article.units[0], article });
    const historic = code === "e-93";
    const count = historic || code === "br-193-ac" ? 2 : 4;
    assert.ok(visual.isPrototypeSpecific, code);
    assert.equal(visual.appearance.bodyStyle, historic ? "CROCODILE" : "MODERN", code);
    assert.equal(visual.appearance.wheels?.length, historic ? 6 : 4, code);
    assert.equal(visual.appearance.pantographStyle, historic ? "DIAMOND" : "SINGLE_ARM", code);
    assert.equal(visual.appearance.pantographs?.length, count, code);
    if (!historic) {
      const roof = prototype.silhouette.detailPaths.filter((s: string) => /L \d+ 9 /.test(s));
      assert.equal(roof.length, count, code);
    }
    assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, code);
  }
  for (const article of articles.filter(a => [739315, 39333, 39336, 39337, 7560010, 7560074, 7570088].includes(Number(a.article)))) {
    const unit = article.units[0];
    const prototype = prototypes.find(p => p.id === unit.prototypeRef);
    const visual = resolveVehicleVisual({ prototype, unit, article });
    assert.ok(unit.livery?.body, article.id);
    assert.equal(visual.livery.body, unit.livery.body, article.id);
    assert.notEqual(visual.livery.label, "Cargo Rot", article.id);
  }
});

test("DQ-12: preserve diesel bodies, roof variants and model liveries", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const codes = [
    "v-160", "v-160-lollo", "br-203-1", "br-210", "br-215", "br-225",
    "br-217", "br-217-hutzen", "br-217-prototyp", "br-218", "br-218-1-ohne-hutzen",
    "br-218-2", "br-218-2-frueh", "br-218-3", "br-218-4", "br-218-4-frueh", "br-218-4-mtu4000",
  ];
  const byCode = (code: string) => prototypes.find(p => p.code === code);
  for (const code of codes) {
    const prototype = byCode(code);
    assert.ok(prototype?.appearance && prototype.livery?.body && prototype.silhouette?.bodyPath, code);
    const models = articles.filter(a => a.units?.[0]?.prototypeRef === prototype.id);
    assert.ok(models.length, code);
    for (const article of models) {
      const unit = article.units[0];
      const visual = resolveVehicleVisual({ prototype, unit, article });
      assert.ok(visual.isPrototypeSpecific, article.id);
      assert.equal(visual.appearance.bodyStyle, code === "br-203-1" ? "CENTER_CAB" : "SLOPE", article.id);
      assert.equal(visual.appearance.wheels?.length, 4, article.id);
      assert.equal(visual.appearance.pantographs?.length ?? 0, 0, article.id);
      if (unit.livery) assert.equal(visual.livery.body, unit.livery.body, article.id);
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
    }
  }
  assert.notEqual(byCode("v-160").silhouette.bodyPath, byCode("v-160-lollo").silhouette.bodyPath);
  const roofs = ["br-218-4-frueh", "br-218-4", "br-218-4-mtu4000"]
    .map(code => JSON.stringify(byCode(code).silhouette.detailPaths));
  assert.equal(new Set(roofs).size, 3);
});

test("DQ-13: preserve steam profiles, tender axles, deflectors and model colors", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const colors = new Map<string, string>();
  for (const article of articles) {
    const unit = article.units?.[0];
    if (!unit?.prototypeRef?.startsWith("de-rail:br-01")) continue;
    const prototype = prototypes.find(p => p.id === unit.prototypeRef);
    const { appearance, silhouette, livery, code } = prototype;
    assert.ok(silhouette?.bodyPath && livery?.body && appearance?.steam, code);
    const triple = code.startsWith("br-01-10-");
    assert.equal(prototype.axleFormula, triple ? "2'C1' h3" : "2'C1' h2");
    const visual = resolveVehicleVisual({ prototype, unit, article });
    assert.ok(visual.isPrototypeSpecific, article.id);
    assert.equal(visual.appearance.bodyStyle, "STEAM_TENDER");
    assert.equal(visual.appearance.wheels?.length, triple ? 11 : 10);
    assert.equal(silhouette.wheels.length, triple ? 11 : 10);
    assert.equal(appearance.wheels[0].diameterMm, unit.vmaxKmh === 120 ? 850 : 1000);
    assert.equal(appearance.steam.tenderStyle, "BOX");
    const deflectors = ["br-01", "br-01-frueh"].includes(code) ? "WAGNER"
      : code === "br-01-10-stromlinie" ? "NONE" : "WITTE";
    assert.equal(visual.appearance.steam?.windDeflectors, deflectors, article.id);
    if (code.startsWith("br-01-5-")) assert.equal(appearance.wheels[2].spokes, /-(oel|speichen)$/.test(code));
    if (code === "br-01-kurztender") assert.ok(appearance.steam.locoFraction > 0.61);
    assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
    colors.set(article.article, visual.livery.body);
  }
  assert.notEqual(colors.get("38205"), colors.get("38206"));
  assert.notEqual(colors.get("39760"), colors.get("39761"));
});

test("DQ-14: render Lok 2000 profiles and preserve operator and advertising colors", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const colors = new Map<string, string>();
  for (const id of ["ch-at-rail:re-460", "rail-plus:re-465"]) {
    const prototype = prototypes.find(p => p.id === id);
    assert.ok(prototype.appearance && prototype.livery && prototype.silhouette.bodyPath);
    assert.equal(prototype.silhouette.wheels.length, 4);
    assert.equal(prototype.powerKw, id === "rail-plus:re-465" ? 6400 : 6100);
    if (id === "ch-at-rail:re-460") assert.ok(!prototype.aliases.includes("Re 465"));
    for (const article of articles.filter(a => a.units?.[0]?.prototypeRef === id)) {
      const unit = article.units[0];
      const visual = resolveVehicleVisual({ prototype, unit, article });
      assert.ok(visual.isPrototypeSpecific, article.id);
      assert.equal(visual.appearance.pantographStyle, "SINGLE_ARM");
      assert.equal(visual.appearance.pantographs?.length, 2);
      assert.equal(visual.appearance.wheels?.length, 4);
      assert.equal(visual.livery.body, (unit.livery ?? prototype.livery).body, article.id);
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
      colors.set(article.article, visual.livery.body);
    }
  }
  assert.equal(colors.get("731321"), colors.get("39462"));
  assert.equal(colors.get("731401"), colors.get("12387"));
  const examples = ["731401", "731321", "731318", "16761", "16762", "16763"];
  assert.ok(examples.every(n => colors.has(n)));
  assert.equal(new Set(examples.map(n => colors.get(n))).size, examples.length);
});

test("DQ-15: render the BR 44 family with matching deflectors, running gear and tenders", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  for (const [id, deflectors] of [
    ["de-rail:br-44", "WAGNER"],
    ["de-rail:br-44-db", "WITTE"],
    ["de-rail:br-44-wanne", "WITTE"],
    ["de-rail:br-44-db-oel", "WITTE"],
    ["de-rail:br-44-dr", "WITTE"],
    ["de-rail:br-44-dr-oel", "WITTE"],
    ["ch-at-rail:rh-44-ohne-bleche", "NONE"],
    ["rail-plus:150-x", "NONE"],
  ]) {
    const prototype = prototypes.find(p => p.id === id);
    assert.ok(prototype.appearance && prototype.livery && prototype.silhouette.bodyPath, id);
    assert.equal(prototype.silhouette.wheels.length, 10);
    assert.equal(prototype.powerKw, id.endsWith("-oel") ? 1545 : 1405);
    const models = articles.filter(a => a.units?.[0]?.prototypeRef === id);
    assert.ok(models.length, id);
    for (const article of models) {
      const visual = resolveVehicleVisual({ prototype, unit: article.units[0], article });
      assert.ok(visual.isPrototypeSpecific, article.id);
      assert.equal(visual.appearance.bodyStyle, "STEAM_TENDER");
      assert.equal(visual.appearance.steam?.windDeflectors, deflectors);
      assert.equal(visual.appearance.steam?.tenderStyle, id.endsWith("-wanne") ? "TUB" : "BOX");
      assert.equal(visual.appearance.wheels?.filter(w => w.driven).length, 5);
      assert.equal(visual.livery.wheels, article.units[0].livery?.wheels ?? prototype.livery.wheels);
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
    }
  }
});

test("DQ-16: render the short, Swiss Express, BLS, long and cross-border Re 4/4 II profiles", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const profiles: [string, number, number, string][] = [
    ["re-4-4-ii-1", 14900, 1, "DIAMOND"],
    ["re-4-4-ii-swiss-express", 15570, 1, "DIAMOND"],
    ["re-420-5", 14900, 1, "SINGLE_ARM"],
    ["re-4-4-ii", 15410, 2, "SINGLE_ARM"],
    ["re-421", 15410, 2, "SINGLE_ARM"],
  ];
  const colors = new Map<string, string>();
  for (const [code, length, count, style] of profiles) {
    const prototype = prototypes.find(p => p.id === "ch-at-rail:" + code);
    assert.ok(prototype.appearance && prototype.livery && prototype.silhouette.bodyPath);
    assert.equal(prototype.lengthMm, length);
    assert.equal(prototype.silhouette.wheels.length, 4);
    for (const article of articles) {
      for (const [i, unit] of (article.units ?? []).entries()) {
        if (unit.prototypeRef !== prototype.id) continue;
        const visual = resolveVehicleVisual({ prototype, unit, article });
        assert.ok(visual.isPrototypeSpecific, article.id);
        assert.equal(visual.appearance.pantographStyle, style);
        assert.equal(visual.appearance.pantographs?.length, count);
        assert.equal(visual.livery.body, (unit.livery ?? prototype.livery).body);
        assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
        if (article.article === "37300") assert.equal(visual.livery.secondary, "#efdcb1");
        if (["37340", "732402", "732472"].includes(article.article)) {
          assert.equal(visual.livery.body, "#24448c");
          assert.equal(visual.hasInferredLivery, false);
        }
        colors.set(article.article + "-" + i, visual.livery.body);
      }
    }
  }
  assert.notEqual(colors.get("37300-0"), colors.get("37300-1"));
  assert.notEqual(colors.get("7560077-0"), colors.get("7560108-0"));
});

test("DQ-17: render the BR 103 pre-series, short and extended cabs and special liveries", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const profiles: [string, number, number][] = [
    ["rail-plus:br-103-0", 19500, 5940],
    ["rail-plus:br-103-0-misch", 19500, 5940],
    ["de-rail:br-103", 19500, 7440],
    ["de-rail:br-103-lang", 20200, 7440],
    ["de-rail:br-103-222", 20200, 7440],
  ];
  for (const [id, length, power] of profiles) {
    const prototype = prototypes.find(p => p.id === id);
    assert.ok(prototype.appearance && prototype.livery && prototype.silhouette.bodyPath, id);
    assert.equal(prototype.lengthMm, length);
    assert.equal(prototype.powerKw, power);
    assert.equal(prototype.silhouette.wheels.length, 6);
    assert.equal(Boolean(prototype.aliases?.includes("E 03")), id === "rail-plus:br-103-0");
    const models = articles.filter(a => a.units?.[0]?.prototypeRef === id);
    assert.ok(models.length, id);
    for (const article of models) {
      const unit = article.units[0];
      const visual = resolveVehicleVisual({ prototype, unit, article });
      assert.ok(visual.isPrototypeSpecific, article.id);
      assert.equal(visual.appearance.pantographs?.length, 2);
      assert.equal(visual.appearance.wheels?.length, 6);
      assert.equal(visual.livery.body, (unit.livery ?? prototype.livery).body, article.id);
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
    }
  }
  const profile = (code: string) => prototypes.find(p => p.code === code);
  assert.notDeepEqual(profile("br-103").silhouette, profile("br-103-lang").silhouette);
  assert.notDeepEqual(profile("br-103-0").silhouette, profile("br-103-0-misch").silhouette);
});

test("DQ-18: distinguish the Metropolitan equipment from the BR 101 paint scheme", () => {
  const cases: [string, string, number][] = [
    ["39376", "101 032-1", 200],
    ["39377 16089", "101 088-3", 200],
    ["39478", "101 131-1", 220],
    ["39479 16080", "101 127-9", 200],
    ["16081", "101 113-9", 200],
    ["16083", "101 071-9", 200],
    ["16085", "101 130-3", 220],
    ["7560032 7570032", "101 003-2", 220],
    ["735509 735579", "101 013-1", 200],
    ["7560003 7570003", "101 019-8", 200],
    ["7560106 7570106", "101 139-4", 200],
    ["7560117 7570117", "101 110-5", 200],
  ];
  const checked = new Set<string>();
  for (const { id: catId, articles, sources } of catalogs("vehicles")) {
    if (!["h0-maerklin", "n-minitrix", "n-fleischmann"].includes(catId)) continue;
    for (const a of articles) {
      const expected = cases.find(([numbers]) => numbers.split(" ").includes(a.article));
      if (!expected) continue;
      const u = a.units[0];
      const met = ["16085", "39478"].includes(a.article);
      assert.equal(u.prototypeRef, met ? "de-rail:br-101-met" : "de-rail:br-101", a.id);
      assert.equal(u.runningNumber, expected[1], a.id);
      assert.equal(u.vmaxKmh, expected[2], a.id);
      assert.deepEqual(u.railwayRefs, ["railway:db-ag"], a.id);
      assert.equal(u.powered, true, a.id);
      if (met) assert.deepEqual(u.eras, [a.article === "16085" ? "V" : "VI"], a.id);
      if (a.id.startsWith("n-fleischmann:")) {
        assert.equal(u.minRadiusMm, 192, a.id);
        assert.equal(u.digital.interface, "NEM651", a.id);
      }
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      checked.add(a.id);
    }
  }
  assert.equal(checked.size, 19);
});

test("DQ-18: BR 101 wheelbase and liveries survive portal resolution", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const colors = new Map<string, string>();
  for (const id of ["de-rail:br-101", "de-rail:br-101-met"]) {
    const prototype = prototypes.find(p => p.id === id);
    assert.ok(prototype.appearance && prototype.livery && prototype.silhouette.bodyPath, id);
    assert.equal(prototype.silhouette.wheels.length, 4);
    const wheels = prototype.appearance.wheels;
    const distance = (i: number, j: number) => Math.round((wheels[j].pos - wheels[i].pos) * prototype.lengthMm);
    assert.equal(distance(0, 3), 13600);
    assert.equal(distance(0, 1), 2650);
    assert.equal(distance(2, 3), 2650);
    for (const article of articles.filter(a => a.units?.[0]?.prototypeRef === id)) {
      const unit = article.units[0];
      const visual = resolveVehicleVisual({ prototype, unit, article });
      assert.ok(visual.isPrototypeSpecific, article.id);
      assert.equal(visual.appearance.pantographStyle, "SINGLE_ARM");
      assert.equal(visual.appearance.pantographs?.length, 2);
      assert.equal(visual.appearance.wheels?.filter(w => w.driven).length, 4);
      assert.equal(visual.livery.body, (unit.livery ?? prototype.livery).body, article.id);
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
      colors.set(article.article, visual.livery.body);
    }
  }
  assert.equal(colors.get("39478"), colors.get("39376"));
  assert.notEqual(colors.get("16085"), colors.get("39478"));
  assert.equal(colors.get("39377"), colors.get("16089"));
  assert.equal(colors.get("39479"), colors.get("16080"));
  assert.notEqual(colors.get("735509"), colors.get("7560117"));
});

test("Multi-Gauge Phase 3: api index metadata and gauge-aware SVG rail rendering for Tillig catalogs", () => {
  const index = JSON.parse(fs.readFileSync(path.join(DIST, "api/v0.1/index.json"), "utf8"));
  const h0h0m = index.tracks.find((c: { id: string }) => c.id === "h0-h0m-tillig-elite");
  const h0h0e = index.tracks.find((c: { id: string }) => c.id === "h0-h0e-tillig-elite");
  const h0e = index.tracks.find((c: { id: string }) => c.id === "h0e-tillig-elite");
  const h0m = index.tracks.find((c: { id: string }) => c.id === "h0m-tillig-elite");
  assert.ok(h0h0m && h0h0e && h0e && h0m);
  assert.deepEqual(h0h0m.additionalGaugesMm, [12.0]);
  assert.equal(h0h0m.gaugeDesignation, "H0/H0m");
  assert.deepEqual(h0h0e.additionalGaugesMm, [9.0]);
  assert.equal(h0h0e.gaugeDesignation, "H0/H0e");
  assert.equal(h0e.gaugeDesignation, "H0e");
  assert.equal(h0m.gaugeDesignation, "H0m");

  const trackDocs = catalogs("tracks").filter((c) => c.kind === "track-system");
  const findItem = (catId: string, art: string) =>
    trackDocs.find((c) => c.id === catId)?.items.find((it: { article: string }) => it.article === art);

  for (const [catId, art, defaultGauge] of [
    ["h0-h0m-tillig-elite", "85127", 16.5],
    ["h0-h0m-tillig-elite", "85187", 16.5],
    ["h0-h0m-tillig-elite", "85198", 16.5],
    ["h0-h0e-tillig-elite", "85126", 16.5],
    ["h0-h0e-tillig-elite", "85196", 16.5],
    ["h0e-tillig-elite", "85638", 9],
    ["h0m-tillig-elite", "85632", 12],
  ] as const) {
    const item = findItem(catId, art);
    assert.ok(item, `Missing ${catId}:${art}`);
    const svg = renderTrackSvg(item, item.geometry.states?.length ? 0 : undefined, defaultGauge);
    assert.ok(svg.includes("<svg") && svg.includes("<path"), `${catId}:${art} SVG missing path`);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${catId}:${art} SVG contains invalid number`);
  }

  // On straight dual-gauge 85127 (H0 16.5 mm + H0m 12.0 mm, offset +2.25 mm), left rail of both paths shares y = -8.25 in SVG
  const flex85127 = findItem("h0-h0m-tillig-elite", "85127");
  const svg85127 = renderTrackSvg(flex85127, undefined, 16.5);
  assert.ok(svg85127.includes("-8.250"), "Expected shared rail at SVG y = -8.250");
  assert.ok(svg85127.includes("8.250"), "Expected outer H0 rail at SVG y = 8.250");
  assert.ok(svg85127.includes("3.750"), "Expected inner H0m rail at SVG y = 3.750");
});

test("DQ-19: match BR 86 by original number, running gear and operator", () => {
  const cases: [string, string, string, number][] = [
    ["37086", "86 507", "de-rail:br-86-scheibe-vorn", 80],
    ["37087", "86 1360-6", "de-rail:br-86-scheibe-hinten", 80],
    ["37088", "086 795-2", "de-rail:br-86", 80],
    ["7160036 7170036", "86 261", "de-rail:br-86-bissel-gebremst", 80],
    ["708603 708683", "86 432", "de-rail:br-86", 80],
    ["7160008 7170008", "86 201", "de-rail:br-86-frueh", 70],
    ["7160016 7170016", "86 049", "de-rail:br-86-frueh", 70],
    ["708604 708674", "086 400-9", "de-rail:br-86", 80],
    ["708702 708782", "86.453", "ch-at-rail:rh-86", 80],
    ["708703 708783", "86 1184-0", "de-rail:br-86-frueh", 70],
    ["708704 708774", "86 1435-6", "de-rail:br-86", 80],
  ];
  const checked = new Set<string>();
  for (const { id: catId, articles, sources } of catalogs("vehicles")) {
    if (!["h0-maerklin", "n-minitrix", "n-fleischmann"].includes(catId)) continue;
    for (const a of articles) {
      const expected = cases.find(([numbers]) => numbers.split(" ").includes(a.article));
      if (!expected) continue;
      const u = a.units[0];
      assert.equal(u.runningNumber, expected[1], a.id);
      assert.equal(u.prototypeRef, expected[2], a.id);
      assert.equal(u.vmaxKmh, expected[3], a.id);
      assert.equal(u.powered, true, a.id);
      if (u.runningNumber === "86.453") {
        assert.deepEqual(u.railwayRefs, ["railway:oebb"]);
        assert.deepEqual(u.eras, ["III", "IV"]);
      }
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      checked.add(a.id);
    }
  }
  assert.equal(checked.size, 19);
});

test("DQ-19: BR 86 tank engines retain four coupled axles and distinct carrying wheels", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const profiles = new Set<string>();
  const numbers = new Set("37086 37087 37088 7160036 7170036 708603 708683 7160008 7160016 7170008 7170016 708604 708674 708702 708703 708704 708774 708782 708783".split(" "));
  for (const article of articles) {
    if (!numbers.has(article.article)) continue;
    const unit = article.units[0];
    const id = unit.prototypeRef;
    const prototype = prototypes.find(p => p.id === id);
    profiles.add(id);
    assert.ok(prototype.appearance && prototype.livery && prototype.silhouette.bodyPath, id);
    assert.equal(prototype.silhouette.wheels.length, 6);
    assert.equal(prototype.lengthMm, unit.vmaxKmh === 70 ? 13820 : 13920);
    const wheels = prototype.appearance.wheels;
    assert.deepEqual(wheels.map((w: { diameterMm: number }) => w.diameterMm), [850, 1400, 1400, 1400, 1400, 850]);
    assert.equal(Math.round((wheels[5].pos - wheels[0].pos) * prototype.lengthMm), 10300);
    assert.equal(wheels[0].spokes, article.article !== "37086", article.id);
    assert.equal(wheels[5].spokes, article.article !== "37087", article.id);
    const visual = resolveVehicleVisual({ prototype, unit, article });
    assert.ok(visual.isPrototypeSpecific, article.id);
    assert.equal(visual.appearance.bodyStyle, "STEAM_TANK");
    assert.equal(visual.appearance.steam?.domes, 4);
    assert.equal(visual.appearance.wheels?.filter(w => w.driven).length, 4);
    assert.equal(visual.livery.chassis, id === "ch-at-rail:rh-86" ? "#17191d" : "#9e2320");
    assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
  }
  assert.equal(profiles.size, 6);
});

const br52Cases: [string, string, string][] = [
  ["39532", "52 1400", "de-rail:br-52-frostschutz"],
  ["39530", "52 1530", "de-rail:br-52"],
  ["39533", "52 3810", "de-rail:br-52-speichen"],
  ["39535 12325", "52 6884", "de-rail:br-52-steifrahmentender"],
  ["16521", "52 8154-8", "de-rail:br-52-80"],
  ["715213 715293", "52 2606", "de-rail:br-52"],
  ["7160037 7170037", "150.Y.3", "de-rail:br-52-speichen"],
  ["7160038 7170038", "52 5365", "de-rail:br-52"],
  ["715212 715292", "52.3440", "ch-at-rail:rh-52-kabinentender"],
  ["715214 715294", "52 5468-5", "de-rail:br-52-gr"],
  ["7160001 7170001", "52 5354-7", "de-rail:br-52-gr"],
  ["7160011 7170011", "152 288", "ch-at-rail:rh-152"],
];

test("DQ-20: distinguish BR 52, general repairs, reconstruction and foreign variants", () => {
  const checked = new Set<string>();
  for (const { id: catId, articles, sources } of catalogs("vehicles")) {
    if (!["h0-maerklin", "n-minitrix", "n-fleischmann"].includes(catId)) continue;
    for (const a of articles) {
      const expected = br52Cases.find(([numbers]) => numbers.split(" ").includes(a.article));
      if (!expected) continue;
      const u = a.units[0];
      assert.equal(u.runningNumber, expected[1], a.id);
      assert.equal(u.prototypeRef, expected[2], a.id);
      assert.equal(u.vmaxKmh, 80, a.id);
      assert.equal(u.powered, true, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (a.article === "16521") {
        assert.equal(u.lighting.headlights, "TRIPLE");
        assert.equal(u.lighting.rearLights, "DUAL_RED");
        assert.equal(u.digital.functions.length, 29);
      }
      if (a.article === "39532") assert.deepEqual(u.railwayRefs, ["railway:drb"]);
      if (a.article === "12325") {
        assert.equal(u.digital.interface, "NEM651");
        assert.deepEqual(u.lighting, { headlights: "DUAL", directional: true });
      }
      if (a.id.startsWith("n-fleischmann:")) {
        assert.equal(u.digital.interface, "NEM651", a.id);
        assert.equal(u.lighting.headlights, expected[2] === "de-rail:br-52-gr" ? "TRIPLE" : "DUAL", a.id);
        if (u.railwayRefs.includes("railway:oebb")) assert.deepEqual(u.eras, ["III", "IV"]);
      }
      checked.add(a.id);
    }
  }
  assert.equal(checked.size, 20);
});

test("DQ-20: BR 52 tender geometry, deflectors and reconstruction survive visual resolution", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  const profile = (code: string) => prototypes.find(p => p.code === code);
  assert.equal(profile("br-52-80").powerKw, 1177);
  assert.equal(profile("br-52-gr").powerKw, 1192);
  assert.ok(!profile("br-52").aliases.includes("BR 52.80"));
  assert.notDeepEqual(profile("br-52-80").silhouette, profile("br-52-gr").silhouette);
  assert.notDeepEqual(profile("br-52-speichen").silhouette, profile("rh-52-kabinentender").silhouette);
  assert.notDeepEqual(profile("br-52-speichen").silhouette, profile("rh-152").silhouette);
  for (const [numbers, , id] of br52Cases) {
    const prototype = prototypes.find(p => p.id === id);
    assert.ok(prototype.appearance && prototype.livery && prototype.silhouette.bodyPath, id);
    assert.equal(prototype.silhouette.wheels.length, 10);
    const wheels = prototype.appearance.wheels;
    assert.equal(Math.round((wheels[5].pos - wheels[0].pos) * prototype.lengthMm), 9200);
    for (const number of numbers.split(" ")) {
      const article = articles.find(a => a.article === number);
      const unit = article.units[0];
      const visual = resolveVehicleVisual({ prototype, unit, article });
      assert.ok(visual.isPrototypeSpecific, article.id);
      assert.equal(visual.appearance.bodyStyle, "STEAM_TENDER");
      assert.equal(visual.appearance.wheels?.filter(w => w.driven).length, 5);
      assert.equal(visual.appearance.steam?.tenderStyle, unit.runningNumber === "52 6884" ? "BOX" : "TUB");
      assert.equal(visual.appearance.steam?.windDeflectors, number === "39532" ? "NONE" : "WITTE");
      if (number === "39532") assert.equal(visual.livery.body, "#373b3e");
      if (unit.runningNumber === "150.Y.3") assert.equal(visual.livery.stripe, "#b02621");
      assert.doesNotMatch(renderVehicleElevationSvg(visual), /NaN|undefined|Infinity/, article.id);
    }
  }
});

test("DQ-VISUAL-01: every catalog prototype resolves to finite SVG and mesh geometry", () => {
  for (const p of catalogs("prototypes").flatMap(c => c.prototypes)) {
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, p.id);
    const v = resolveVehicleVisual({ prototype: p });
    assert.ok(v.isPrototypeSpecific, p.id);
    const svg = renderVehicleElevationSvg(v);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|(?:width|height|r)="-/, p.id);
    const { mesh } = buildVehicleMesh(v);
    assert.ok(mesh.pos.length > 0 && mesh.pos.length % 9 === 0, p.id);
    assert.equal(mesh.pos.length, mesh.nrm.length, p.id);
    assert.equal(mesh.pos.length, mesh.col.length, p.id);
    assert.equal(mesh.pos.length, mesh.spec.length * 3, p.id);
    for (const values of [mesh.pos, mesh.nrm, mesh.col, mesh.spec]) {
      assert.ok(values.every(Number.isFinite), p.id);
    }
  }
});

test("sets are drawn with every unit exactly once", () => {
  const prototypes = new Map(catalogs("prototypes").flatMap(c => c.prototypes).map(p => [p.id, p]));
  let sets = 0;
  for (const c of catalogs("vehicles")) {
    for (const a of c.articles.filter((a: any) => (a.units?.length ?? 0) > 1)) {
      const parts = resolveVehicleSet(a, c.scaleRatio, id => prototypes.get(id));
      const units = parts.flatMap(p => Array.from({ length: p.lastUnit - p.firstUnit + 1 }, (_, i) => p.firstUnit + i));
      assert.deepEqual(units, a.units.map((_: unknown, i: number) => i), a.id);
      const svg = renderTrainElevationSvg(parts.map((p, i) => ({ visual: p.visual, badge: String(i + 1) })));
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|(?:width|height|r)="-/, a.id);
      assert.equal(svg.match(/data-train-part=/g)?.length, parts.length, a.id);
      sets++;
    }
  }
  assert.ok(sets > 2000);
});

test("a trainset prototype is drawn once for all its cars, other units stay separate", () => {
  const prototypes = new Map(catalogs("prototypes").flatMap(c => c.prototypes).map(p => [p.id, p]));
  const cases: [string, number, string][] = [
    ["h0-maerklin", 6, "46094"],  // six different freight wagons
    ["h0-maerklin", 13, "26800"], // three-part Dm3 and twelve ore wagons
    ["h0-maerklin", 2, "37719"],  // two complete LINT 41 in multiple
    ["h0-maerklin", 1, "37546"],  // six-car RABe with the prototype on the motor car only
    ["h0-piko-ac", 1, "52289"],     // two-part Desiro
    ["h0-roco", 1, "7700017"],    // four of the eight cars of an ICE 3neo drawn as one articulated body
  ];
  for (const [catalog, bodies, number] of cases) {
    const c = catalogs("vehicles").find(c => c.id === catalog);
    const a = c.articles.find((a: { article: string }) => a.article === number);
    assert.ok(a, number);
    const parts = resolveVehicleSet(a, c.scaleRatio, id => prototypes.get(id));
    assert.equal(parts.length, bodies, number);
    const metres = parts.reduce((sum, p) => sum + p.visual.lengthMm, 0) / 1000;
    const { mesh, length } = buildTrainMesh(parts.map(p => p.visual));
    assert.ok(Math.abs(length - metres) < 0.01, number);
    assert.equal(mesh.pos.length, mesh.spec.length * 3, number);
    assert.ok(mesh.pos.every(Number.isFinite), number);
  }
});

test("single articles of a set unit share its prototype and never contradict railway or era", () => {
  const overlap = (a?: string[], b?: string[]) => !a?.length || !b?.length || a.some(x => b.includes(x));
  let units = 0;
  for (const c of catalogs("vehicles")) {
    for (const a of c.articles.filter((a: any) => (a.units?.length ?? 0) > 1)) {
      for (const u of a.units) {
        const matches = findSingleArticles(c.articles as any[], a, u);
        if (matches.length) units++;
        for (const { article: s } of matches) {
          assert.equal(s.units.length, 1, a.id);
          assert.equal(s.units[0].prototypeRef ?? s.prototypeRef, u.prototypeRef, a.id);
          assert.ok(overlap(u.railwayRefs ?? a.railwayRefs, s.units[0].railwayRefs ?? s.railwayRefs), a.id);
          assert.ok(overlap(u.eras ?? a.eras, s.units[0].eras ?? s.eras), a.id);
        }
      }
    }
  }
  assert.ok(units > 900);
  const maerklin = catalogs("vehicles").find(c => c.id === "h0-maerklin");
  const museum = maerklin.articles.find((a: { article: string }) => a.article === "26141");
  const [first] = findSingleArticles(maerklin.articles as any[], museum, museum.units[0]);
  assert.equal(first.article.article, "38141");
  assert.ok(first.sameRunningNumber);
});

test("DQ-VISUAL-01: removing a variant feature changes the drawing and the mesh", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const fields = ["tenderCab", "tenderFrame", "chimneyStyle", "feedwaterHeater", "fuel",
    "frostProtection", "streamlined", "boxpok", "domeCover", "highDeflectors", "waterTankCutout",
    "pantographStyles", "collectorWidths", "exhaustHoods", "roofFans", "roofAC", "cabLayout", "articulated"];
  const exercised = new Set<string>();
  for (const p of prototypes) {
    for (const field of fields) {
      const plain = structuredClone(p);
      const target = field in plain.appearance ? plain.appearance : plain.appearance.steam;
      if (!target || !(field in target)) continue;
      delete target[field];
      const original = resolveVehicleVisual({ prototype: p });
      const reduced = resolveVehicleVisual({ prototype: plain });
      const draw = (v: typeof original) => renderVehicleElevationSvg(v)
        .replace(/omr-ev-\d+/g, "id").replace(/ data-part="[^"]*"/g, "");
      const message = p.id + " " + field;
      assert.ok(draw(original) !== draw(reduced), message);
      const a = buildVehicleMesh(original).mesh.pos, b = buildVehicleMesh(reduced).mesh.pos;
      assert.ok(a.length !== b.length || a.some((x, i) => x !== b[i]), message);
      exercised.add(field);
    }
  }
  assert.deepEqual(exercised, new Set(fields));
});

test("DQ-VISUAL-01: the ÖBB tender cabin has its own windows and rises above the bunker", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const articles = catalogs("vehicles").flatMap(c => c.articles);
  for (const number of ["715212", "715292", "39533"]) {
    const article = articles.find(a => a.article === number);
    const unit = article.units[0];
    const prototype = prototypes.find(p => p.id === unit.prototypeRef);
    const v = resolveVehicleVisual({ prototype, unit, article });
    const cab = number !== "39533";
    assert.equal(/data-part="tender-cab"[^]*?<\/g>/.test(renderVehicleElevationSvg(v)), cab, number);
    const xyz = buildVehicleMesh(v).mesh.pos;
    const length = v.lengthMm / 1000;
    for (const sign of [-1, 1]) {
      const raisedSide = xyz.some((x, i) => i % 3 === 0 && x < -length * 0.26 && x > -length * 0.43
        && xyz[i + 1] * sign > 1.4 && xyz[i + 2] > 4);
      assert.equal(raisedSide, cab, number);
    }
  }
});

test("DQ-VISUAL-02: streamlined, multi-car, ICE, and double-deck rendering invariants", () => {
  const prototypes = catalogs("prototypes").flatMap(c => c.prototypes);
  const byId = new Map(prototypes.map((p) => [p.id, p]));

  // All STREAMLINED prototypes clip windows/doors and omit steel buffers
  for (const p of prototypes.filter((p) => p.appearance?.bodyStyle === "STREAMLINED")) {
    const svg = renderVehicleElevationSvg(resolveVehicleVisual({ prototype: p }));
    assert.ok(svg.includes('clip-path="url(#'), `${p.id} should clip body details`);
    assert.ok(!svg.includes('width="1.8" height="5.8"'), `${p.id} should not render steel buffer plates`);
  }

  // Articulated multi-car trains derive inter-car gangway joints from segmented windows
  const br408 = byId.get("de-rail:br-408");
  assert.ok(br408, "de-rail:br-408 exists");
  const br408Visual = resolveVehicleVisual({ prototype: br408 });
  const br408Svg = renderVehicleElevationSvg(br408Visual);
  assert.ok((br408Svg.match(/data-part="joint"/g) ?? []).length >= 7, "ICE 3neo should show >= 7 inter-car joints");
  assert.ok(br408Svg.includes("#c41e22"), "ICE 3neo should render red ICE stripe");

  const twindexx3 = byId.get("de-rail:twindexx-vario-3tlg");
  assert.ok(twindexx3, "de-rail:twindexx-vario-3tlg exists");
  const twindexx3Svg = renderVehicleElevationSvg(resolveVehicleVisual({ prototype: twindexx3 }));
  assert.ok((twindexx3Svg.match(/data-part="joint"/g) ?? []).length >= 2, "Twindexx 3-car should show >= 2 inter-car joints");

  // All ICE trainsets and ICE coaches render the red ICE stripe (#c41e22)
  for (const id of [
    "de-rail:br-408",
    "de-rail:br-407",
    "de-rail:ice-4",
    "de-rail:br-605",
    "de-rail:ice-s",
    "passenger-cars:ice-1-mittelwagen",
    "passenger-cars:ice-2-mittelwagen",
    "passenger-cars:ice-2-steuerwagen",
    "passenger-cars:ice-3-mittelwagen",
    "passenger-cars:ice-4-mittelwagen",
  ]) {
    const p = byId.get(id);
    assert.ok(p, `${id} exists`);
    assert.equal(p.livery?.stripe?.toLowerCase(), "#c41e22", `${id} has red ICE stripe`);
    const svg = renderVehicleElevationSvg(resolveVehicleVisual({ prototype: p }));
    assert.ok(svg.toLowerCase().includes("#c41e22"), `${id} SVG renders red ICE stripe`);
  }

  // BR 407 label fixed
  assert.ok(!byId.get("de-rail:br-407")?.livery?.label?.includes("BR 408"), "BR 407 livery label must not say BR 408");

  // Double-deck coaches and trainsets render two window rows
  for (const id of [
    "passenger-cars:twindexx-vario-mw",
    "passenger-cars:dbbzfa-761",
    "de-rail:twindexx-vario-3tlg",
    "ch-at-rail:rabe-502",
  ]) {
    const p = byId.get(id);
    assert.ok(p, `${id} exists`);
    const svg = renderVehicleElevationSvg(resolveVehicleVisual({ prototype: p }));
    assert.ok(svg.includes('data-part="double-deck"'), `${id} should render double-deck windows`);
  }

  // Electric railcars have pantographs
  for (const id of ["ch-at-rail:rae-4-8", "ch-at-rail:rae-tee-ii", "de-rail:et-91", "rail-plus:ns-plan-v"]) {
    const p = byId.get(id);
    assert.ok((p?.appearance?.pantographs?.length ?? 0) >= 1, `${id} should have pantograph(s)`);
  }
});

test("2-wing semaphore keeps lower wing folded on mast at Hp0/Hp1 and raises it at Hp2", () => {
  const hp0 = { code: "Hp0", name: "Halt", meaning: "STOP", lights: ["red"] };
  const hp1 = { code: "Hp1", name: "Fahrt", meaning: "PROCEED", lights: ["green"] };
  const hp2 = {
    code: "Hp2",
    name: "Langsamfahrt",
    meaning: "PROCEED_SLOW",
    speedLimitKmh: 40,
    lights: ["green", "yellow"],
  };
  const twoWingAspects = [hp0, hp1, hp2];
  const oneWingAspects = [hp0, hp1];

  const svg2Hp0 = renderSignalSvg({ construction: "SEMAPHORE", mastType: "LATTICE", aspect: hp0, allAspects: twoWingAspects });
  assert.ok(svg2Hp0.includes("translate(60,40) rotate(0)"), "2-wing Hp0 top arm horizontal");
  assert.ok(svg2Hp0.includes("translate(60,74) rotate(90)"), "2-wing Hp0 lower arm folded down along mast");
  assert.ok(svg2Hp0.includes('cy="74" r="2.8" fill="#334155"'), "2-wing Hp0 lower lamp dark");

  const svg2Hp1 = renderSignalSvg({ construction: "SEMAPHORE", mastType: "LATTICE", aspect: hp1, allAspects: twoWingAspects });
  assert.ok(svg2Hp1.includes("translate(60,40) rotate(-42)"), "2-wing Hp1 top arm raised");
  assert.ok(svg2Hp1.includes("translate(60,74) rotate(90)"), "2-wing Hp1 lower arm folded down along mast");
  assert.ok(svg2Hp1.includes('cy="74" r="2.8" fill="#334155"'), "2-wing Hp1 lower lamp dark");

  const svg2Hp2 = renderSignalSvg({ construction: "SEMAPHORE", mastType: "LATTICE", aspect: hp2, allAspects: twoWingAspects });
  assert.ok(svg2Hp2.includes("translate(60,40) rotate(-42)"), "2-wing Hp2 top arm raised");
  assert.ok(svg2Hp2.includes("translate(60,74) rotate(-42)"), "2-wing Hp2 lower arm raised");
  assert.ok(svg2Hp2.includes('cy="74" r="2.8" fill="#facc15"'), "2-wing Hp2 lower lamp yellow");

  for (const asp of oneWingAspects) {
    const svg1 = renderSignalSvg({ construction: "SEMAPHORE", mastType: "LATTICE", aspect: asp, allAspects: oneWingAspects });
    assert.ok(svg1.includes("translate(60,40)"), `1-wing ${asp.code} has top arm`);
    assert.ok(!svg1.includes("translate(60,74)"), `1-wing ${asp.code} has no lower arm`);
  }
});

test("signal SVG renders Form-Vorsignal, Hl bars, SBB Typ N/Zwerg, and Ks Zs3v", () => {
  const vr0 = { code: "Vr0", name: "Halt erwarten", meaning: "EXPECT_STOP", lights: ["yellow", "yellow"] };
  const vr1 = { code: "Vr1", name: "Fahrt erwarten", meaning: "EXPECT_PROCEED", lights: ["green", "green"] };
  const vr2 = { code: "Vr2", name: "Langsamfahrt erwarten", meaning: "EXPECT_SLOW", lights: ["green", "yellow"] };
  const allVr = [vr0, vr1, vr2];

  assert.ok(
    renderSignalSvg({ construction: "SEMAPHORE", signalTypeCode: "DISTANT", aspect: vr0, allAspects: allVr }).includes('data-disc-ry="16"'),
    "Form-Vorsignal Vr0 shows full disc"
  );
  assert.ok(
    renderSignalSvg({ construction: "SEMAPHORE", signalTypeCode: "DISTANT", aspect: vr1, allAspects: allVr }).includes('data-disc-ry="3.5"'),
    "Form-Vorsignal Vr1 shows tilted flat disc"
  );
  assert.ok(
    renderSignalSvg({ construction: "SEMAPHORE", signalTypeCode: "DISTANT", aspect: vr2, allAspects: allVr }).includes("rotate(135)"),
    "Form-Vorsignal Vr2 extends auxiliary wing"
  );

  const hl2 = renderSignalSvg({
    signalSystemRef: "de-hl:system",
    signalTypeCode: "COMBINED",
    aspect: { code: "Hl2", name: "100 km/h", meaning: "PROCEED_SLOW", lights: ["green", "yellow"] },
  });
  assert.ok(hl2.includes('data-hl-bar="#22c55e"'), "Hl2 draws green 100 km/h bar");

  const hl3b = renderSignalSvg({
    signalSystemRef: "de-hl:system",
    signalTypeCode: "COMBINED",
    aspect: { code: "Hl3b", name: "60 km/h", meaning: "PROCEED_SLOW", lights: ["green", "yellow"] },
  });
  assert.ok(hl3b.includes('data-hl-bar="#facc15"'), "Hl3b draws yellow 60 km/h bar");

  const sbbN = renderSignalSvg({
    signalSystemRef: "ch-sbb-n:system",
    signalTypeCode: "MAIN",
    aspect: { code: "FahrtV", name: "Fahrt V", meaning: "PROCEED_SLOW", lights: ["green"] },
  });
  assert.ok(sbbN.includes('<circle cx="60" cy="54" r="22"'), "SBB Typ N uses circular shield");

  const sbbZwergStop = renderSignalSvg({
    signalSystemRef: "ch-sbb-l:system",
    construction: "DWARF",
    signalTypeCode: "SHUNT",
    aspect: { code: "Halt", name: "Halt", meaning: "SHUNT_STOP", lights: ["white", "white"] },
  });
  assert.ok(sbbZwergStop.includes('cx="74" cy="134" r="4.6" fill="#f8fafc"'), "SBB Zwerg Halt horizontal pair");

  const ksZs3v = renderSignalSvg({
    signalSystemRef: "de-ks:system",
    signalTypeCode: "COMBINED",
    aspect: { code: "Ks1+Zs3v", name: "Fahrt mit Zs3v", meaning: "EXPECT_SLOW", lights: ["flashing-green"] },
  });
  assert.ok(ksZs3v.includes('data-zs3v="true"'), "Ks1+Zs3v renders Zs3v indicator");
  assert.ok(ksZs3v.includes("lamp-dot-flash"), "Ks1+Zs3v flashes green optic");
});

test("expanded digital and signal catalogs have CV tables, URLs, and valid decoder refs", () => {
  const index = JSON.parse(fs.readFileSync(path.join(DIST, "api/v0.1/index.json"), "utf8"));
  const digitalDocs = index.digital.map((e: { url: string }) =>
    JSON.parse(fs.readFileSync(path.join(DIST, e.url.replace(/^\.\//, "")), "utf8"))
  );
  const decoderIds = new Set<string>();
  let cvRichDecoders = 0;
  let hardwareCount = 0;
  let hardwareWithUrl = 0;

  for (const doc of digitalDocs) {
    for (const it of doc.items) {
      if (it.type === "signal-system") continue;
      hardwareCount++;
      const isStandard = it.id.startsWith("nmra:");
      if (it.productUrl) hardwareWithUrl++;
      else if (isStandard) hardwareWithUrl++;
      if (it.type === "decoder") {
        decoderIds.add(it.id);
        if (Array.isArray(it.cvs) && it.cvs.length >= 5) cvRichDecoders++;
      }
    }
  }
  assert.ok(hardwareCount >= 140, `Expected >= 140 digital/signal hardware items, got ${hardwareCount}`);
  assert.equal(hardwareWithUrl, hardwareCount, "Every manufacturer digital/signal hardware item should carry a productUrl");
  assert.ok(cvRichDecoders >= 12, `Expected >= 12 decoders with CV tables, got ${cvRichDecoders}`);

  for (const doc of digitalDocs) {
    if (doc.domain !== "SIGNAL_HARDWARE") continue;
    for (const it of doc.items) {
      if (it.recommendedDecoderRef) {
        assert.ok(decoderIds.has(it.recommendedDecoderRef), `${it.id}: unknown decoder ${it.recommendedDecoderRef}`);
      }
    }
  }
});

test("turnout drives link to valid track systems/decoders, reverse loops exist, and NL/FR/GB SVGs render", () => {
  const index = JSON.parse(fs.readFileSync(path.join(DIST, "api/v0.1/index.json"), "utf8"));
  const trackSysIds = new Set<string>(index.tracks.map((t: { id: string }) => t.id));
  const digitalDocs = index.digital.map((e: { url: string }) =>
    JSON.parse(fs.readFileSync(path.join(DIST, e.url.replace(/^\.\//, "")), "utf8"))
  );
  const decoderIds = new Set<string>();
  let driveCount = 0;
  let reverseLoopCount = 0;
  let functionDecoderCount = 0;
  for (const doc of digitalDocs) {
    for (const it of doc.items) {
      if (it.type === "decoder") {
        decoderIds.add(it.id);
        if (it.category === "FUNCTION") functionDecoderCount++;
      }
      if (it.type === "turnout-drive") driveCount++;
      if (it.type === "reverse-loop") reverseLoopCount++;
    }
  }
  assert.ok(driveCount >= 22, `Expected >= 22 turnout drives, got ${driveCount}`);
  assert.ok(reverseLoopCount >= 6, `Expected >= 6 reverse loop modules, got ${reverseLoopCount}`);
  assert.ok(functionDecoderCount >= 6, `Expected >= 6 function decoders, got ${functionDecoderCount}`);

  for (const doc of digitalDocs) {
    if (doc.domain !== "TURNOUT_DRIVE") continue;
    for (const it of doc.items) {
      for (const sysId of it.compatibleTrackSystems ?? []) {
        assert.ok(trackSysIds.has(sysId), `${it.id}: unknown track system ${sysId}`);
      }
      if (it.recommendedDecoderRef) {
        assert.ok(decoderIds.has(it.recommendedDecoderRef), `${it.id}: unknown decoder ${it.recommendedDecoderRef}`);
      }
    }
  }

  assert.ok(
    renderSignalSvg({
      signalSystemRef: "nl-ns:system",
      signalTypeCode: "MAIN",
      aspect: { code: "Groen", name: "Doorrijden", meaning: "PROCEED", lights: ["green"] },
    }).includes('data-ns-shield="true"'),
    "NL NS shield renders"
  );
  assert.ok(
    renderSignalSvg({
      signalSystemRef: "fr-sncf:system",
      signalTypeCode: "MAIN",
      aspect: { code: "Carre", name: "Carré", meaning: "STOP", lights: ["red", "red"] },
    }).includes('data-sncf-cible="true"'),
    "FR SNCF cible renders"
  );
  assert.ok(
    renderSignalSvg({
      signalSystemRef: "gb-br:system",
      signalTypeCode: "MAIN",
      aspect: { code: "PrelimCaution", name: "Double Yellow", meaning: "EXPECT_SLOW", lights: ["yellow", "yellow"] },
    }).includes('data-br-head="true"'),
    "GB BR head renders"
  );
});

test("TypeScript consumer client and enriched llms.txt work end-to-end against dist/", async () => {
  const llms = fs.readFileSync(path.join(DIST, "llms.txt"), "utf8");
  assert.ok(llms.includes("## Summary Counts"), "llms.txt includes Summary Counts");
  assert.ok(llms.includes("turnout drives"), "llms.txt mentions turnout drives");
  assert.ok(llms.includes("reverse loop modules"), "llms.txt mentions reverse loop modules");

  const client = OpenModelRailClient.fromLocalDist(DIST);
  const drives = await client.findCompatibleDrives("n-minitrix", "LEFT");
  assert.ok(drives.systemSpecific.some((d) => d.id === "minitrix:14934"), "includes left Minitrix drive");
  assert.ok(!drives.systemSpecific.some((d) => d.id === "minitrix:14935"), "excludes right Minitrix drive");
  assert.ok(drives.universal.some((d) => d.id === "mtb:MP1"), "includes universal MTB MP1 drive");

  const sig = await client.getSignalWithAspects("viessmann-h0:4503");
  assert.equal(sig?.hardware.recommendedDecoderRef, "esu:51830");
  assert.deepEqual(
    sig?.aspects.map((a) => a.code),
    ["Hp0", "Hp1", "Hp2"]
  );

  const dec = await client.getDecoder("esu:59610");
  assert.equal(dec?.nmraManufacturerId, 151);
  const cv29 = dec?.cvs?.find((c) => c.cv === 29);
  assert.equal(cv29?.bitmask?.length, 5);

  const veh = await client.resolveVehicleWithPrototype("h0-maerklin", "39322");
  assert.equal(veh?.prototype?.id, "de-rail:v-320");
  assert.ok(veh?.effective.axleFormula);
});

test("unified reporting pure helpers compute diffs, parse F-keys, validate, and build issues", () => {
  const trackDefs = getEntityFieldDefs("track", undefined, "correction");
  const changes = computeFieldChanges(
    trackDefs,
    { name: "Gerade 104,2", lengthMm: "104.2", radiusMm: "" },
    { name: "Gerade 104,2", lengthMm: "104.5", radiusMm: "" },
    "de"
  );
  assert.equal(changes.length, 1);
  assert.equal(changes[0].field, "lengthMm");
  assert.equal(changes[0].before, "104.2");
  assert.equal(changes[0].after, "104.5");

  const parsedFns = parseFunctionLines("F0: Spitzenlicht\n1 Sound ein\nF2 - Horn\ninvalid\nF99: Out of range");
  assert.deepEqual(parsedFns, [
    { key: 0, label: "Spitzenlicht" },
    { key: 1, label: "Sound ein" },
    { key: 2, label: "Horn" },
  ]);
  assert.equal(functionsEqual(parsedFns, [...parsedFns]), true);
  assert.equal(functionsEqual(parsedFns, parsedFns.slice(0, 2)), false);

  assert.equal(
    validateReportInput({ omrailReport: "0.2", mode: "correction", domain: "track", changes: [], created: "2026-12-24T00:00:00Z" }).ok,
    false
  );
  assert.equal(
    validateReportInput({ omrailReport: "0.2", mode: "correction", domain: "vehicle", functionsChanged: true, created: "2026-12-24T00:00:00Z" }).ok,
    true
  );
  assert.equal(
    validateReportInput({ omrailReport: "0.2", mode: "missing", domain: "signal", data: {}, created: "2026-12-24T00:00:00Z" }).ok,
    false
  );
  assert.equal(
    validateReportInput({ omrailReport: "0.2", mode: "missing", domain: "signal", data: { article: "4509" }, created: "2026-12-24T00:00:00Z" }).ok,
    true
  );

  const payload = {
    omrailReport: "0.2" as const,
    mode: "correction" as const,
    domain: "vehicle" as const,
    target: { catalog: "n-minitrix", article: "16233", itemId: "n-minitrix:16233", itemName: "BR 218" },
    changes,
    functions: parsedFns,
    functionsChanged: true,
    comment: "Testkommentar",
    created: "2026-12-24T08:00:00Z",
    _hp: "should-be-stripped",
  };
  const md = buildIssueMarkdown(payload);
  assert.match(md, /104\.5/);
  assert.match(md, /\*\*F0\*\* \| Spitzenlicht/);
  assert.match(md, /https:\/\/pleff\.github\.io\/openmodelrail\/#vehicles\/n-minitrix:16233/);
  assert.doesNotMatch(md, /should-be-stripped/);

  const ghUrl = buildGithubIssueUrl(payload);
  assert.ok(ghUrl.startsWith("https://github.com/Pleff/openmodelrail/issues/new?"));
  assert.ok(ghUrl.includes("labels=data-correction"));
  assert.ok(fs.existsSync(path.join(DIST, "config.js")), "dist/config.js copied");
});

test("DQ-63: api index, search index, and field descriptions expose canonical railways catalog", () => {
  const index = JSON.parse(fs.readFileSync(path.join(DIST, "api", "v0.1", "index.json"), "utf8"));
  assert.ok(Array.isArray(index.railways) && index.railways.length >= 1);
  assert.equal(index.railways[0].id, "railway");
  assert.ok(index.railways[0].itemCount >= 530);
  assert.equal(index.docs.railways, "./docs/v0.1/railways.md");
  assert.equal(index.schemas["railway-catalog"], "./schema/v0.1/railway-catalog.schema.json");

  const search = JSON.parse(fs.readFileSync(path.join(DIST, "data", "search-index.json"), "utf8"));
  assert.ok(Array.isArray(search.railways) && search.railways.length >= 530);
  const byId = new Map<string, any>(search.railways.map((r: any) => [r.id, r]));
  const sbb = byId.get("railway:sbb");
  assert.ok(sbb, "railway:sbb");
  assert.equal(sbb.i18n?.fr?.shortName, "CFF");
  assert.equal(sbb.i18n?.it?.shortName, "FFS");
  assert.ok(sbb.prototypeCount > 0);
  assert.ok(sbb.vehicleCount > 0);
  assert.deepEqual(byId.get("railway:oebb")?.countries, ["AT"]);
  assert.deepEqual(byId.get("railway:oebb-ch")?.countries, ["CH"]);

  const fields = JSON.parse(fs.readFileSync(path.join(DIST, "data", "field-descriptions.json"), "utf8"));
  assert.ok(fields.railway && fields.railway.shortName && fields.railway.parentRef);

  const appSource = fs.readFileSync(path.join(REPO_ROOT, "portal", "src", "app.ts"), "utf8");
  assert.doesNotMatch(appSource, /valOrMuted\([^)]*renderRailwayBadges\(/);
});

test("DQ-69: api index, search index, and field descriptions expose canonical manufacturers catalog", () => {
  const index = JSON.parse(fs.readFileSync(path.join(DIST, "api", "v0.1", "index.json"), "utf8"));
  assert.ok(Array.isArray(index.manufacturers) && index.manufacturers.length >= 1);
  assert.equal(index.manufacturers[0].id, "maker");
  assert.ok(index.manufacturers[0].itemCount >= 58);
  assert.equal(index.docs.manufacturers, "./docs/v0.1/manufacturers.md");
  assert.equal(index.schemas["manufacturer-catalog"], "./schema/v0.1/manufacturer-catalog.schema.json");

  const search = JSON.parse(fs.readFileSync(path.join(DIST, "data", "search-index.json"), "utf8"));
  assert.ok(Array.isArray(search.manufacturers) && search.manufacturers.length >= 58);
  const byId = new Map<string, any>(search.manufacturers.map((m: any) => [m.id, m]));
  const maerklin = byId.get("maker:maerklin");
  assert.ok(maerklin, "maker:maerklin");
  assert.equal(maerklin.nmraManufacturerId, 131);
  assert.ok(maerklin.trackCatalogCount > 0);
  assert.ok(maerklin.vehicleCatalogCount > 0);
  assert.ok(maerklin.digitalItemCount > 0);
  assert.equal(byId.get("maker:trix")?.parentRef, "maker:maerklin");
  assert.equal(byId.get("maker:esu")?.nmraManufacturerId, 151);

  const fields = JSON.parse(fs.readFileSync(path.join(DIST, "data", "field-descriptions.json"), "utf8"));
  assert.ok(fields.manufacturer && fields.manufacturer.shortName && fields.manufacturer.nmraManufacturerId && fields.manufacturer.parentRef);
  assert.ok(typeof fields.track.makerRef === "string" && fields.track.makerRef.length > 0);
  assert.ok(typeof fields.vehicle.makerRef === "string" && fields.vehicle.makerRef.length > 0);

  const appSource = fs.readFileSync(path.join(REPO_ROOT, "portal", "src", "app.ts"), "utf8");
  assert.doesNotMatch(appSource, /valOrMuted\([^)]*renderMakerBadge\(/);
  assert.ok(
    appSource.includes('kvRow("makerRef", renderMakerBadge(doc.makerRef), "makerRef", false, "track")'),
    "Track detail shows clickable makerRef link"
  );
  assert.ok(
    appSource.includes('kvRow("makerRef", renderMakerBadge(doc.makerRef), "makerRef", false, "vehicle")'),
    "Vehicle detail shows clickable makerRef link"
  );
});

test("permalinks round-trip all entity types, slashes, aliases, and invalid hashes", () => {
  const cases: Array<["tracks" | "vehicles" | "prototypes" | "railways" | "manufacturers" | "signals" | "digital" | "layouts" | "backlog" | "tools" | "docs" | "api", string | undefined]> = [
    ["tracks", "n-minitrix:14954"],
    ["vehicles", "h0-maerklin:37526"],
    ["vehicles", "n-fleischmann:6260006/2"],
    ["prototypes", "ch-at-rail:ae-6-6"],
    ["railways", "railway:sbb"],
    ["manufacturers", "maker:maerklin"],
    ["signals", "de-hv:system|MAIN"],
    ["digital", "esu-lokpilot:59619"],
    ["layouts", "demo-oval"],
    ["backlog", "n-minitrix:14999"],
    ["tools", undefined],
    ["docs", undefined],
    ["api", undefined],
  ];
  for (const [tab, id] of cases) {
    const hash = buildPermalinkHash(tab, id);
    const parsed = parsePermalinkHash(hash);
    assert.deepEqual(parsed, id ? { tab, id } : { tab }, hash);
  }
  assert.equal(buildPermalinkHash("vehicles", "h0-maerklin:37526"), "#vehicles/h0-maerklin:37526");
  assert.equal(buildPermalinkHash("vehicles", "n-fleischmann:6260006/2"), "#vehicles/n-fleischmann:6260006/2");
  assert.deepEqual(parsePermalinkHash("#vehicle/h0-maerklin:37526"), { tab: "vehicles", id: "h0-maerklin:37526" });
  assert.deepEqual(parsePermalinkHash("#track/n-minitrix:14954"), { tab: "tracks", id: "n-minitrix:14954" });
  assert.deepEqual(parsePermalinkHash("#prototype/de-rail:br-01"), { tab: "prototypes", id: "de-rail:br-01" });
  assert.deepEqual(parsePermalinkHash("#railway/sbb"), { tab: "railways", id: "railway:sbb" });
  assert.deepEqual(parsePermalinkHash("#manufacturer/maerklin"), { tab: "manufacturers", id: "maker:maerklin" });
  assert.deepEqual(parsePermalinkHash("#maker/esu"), { tab: "manufacturers", id: "maker:esu" });
  assert.equal(
    buildAbsolutePermalink("railways", "railway:sbb", "https://example.org/portal/#vehicles/x"),
    "https://example.org/portal/#railways/railway:sbb"
  );
  assert.equal(parsePermalinkHash(""), null);
  assert.equal(parsePermalinkHash("#"), null);
  assert.equal(parsePermalinkHash("#unknown/foo"), null);
});

test("DQ-VISUAL-03: narrow-gauge & short-vehicle proportions in 2D and 3D", () => {
  const vehicleCatalogs = catalogs("vehicles");
  const byCat = new Map(vehicleCatalogs.map((c) => [c.id, c]));
  const prototypes = new Map(catalogs("prototypes").flatMap((c) => c.prototypes).map((p) => [p.id, p]));

  // NEM 010 / NMRA prototype gauge mapping (including OO at 16.5 mm -> 1435 mm)
  assert.equal(resolvePrototypeGaugeMm({ scale: "H0", scaleRatio: 87, gaugeMm: 6.5 }), 600);
  assert.equal(resolvePrototypeGaugeMm({ scale: "H0", scaleRatio: 87, gaugeMm: 9 }), 750);
  assert.equal(resolvePrototypeGaugeMm({ scale: "H0", scaleRatio: 87, gaugeMm: 12 }), 1000);
  assert.equal(resolvePrototypeGaugeMm({ scale: "G", scaleRatio: 22.5, gaugeMm: 45 }), 1000);
  assert.equal(resolvePrototypeGaugeMm({ scale: "OO", scaleRatio: 76.2, gaugeMm: 16.5 }), 1435);

  for (const [catId, expectedProtoGauge] of [
    ["oo-hornby", 1435],
    ["h0m-bemo", 1000],
    ["h0e-bemo", 750],
    ["g-lgb", 1000],
    ["h0f-busch", 600],
  ] as const) {
    const c = byCat.get(catId);
    assert.ok(c, catId);
    const a = c.articles[0];
    const vis = resolveVehicleVisual({
      unit: a.units?.[0],
      article: a,
      scale: c.scale,
      scaleRatio: c.scaleRatio,
      gaugeMm: c.gaugeMm,
    });
    assert.equal(vis.prototypeGaugeMm, expectedProtoGauge, catId);
  }

  // h0f-busch:12116 — Gmeinder 15/18 (35 mm in 1:87 = 3045 mm, axleFormula "B", 600 mm gauge)
  const h0f = byCat.get("h0f-busch");
  const gmeinder = h0f.articles.find((a: { id: string }) => a.id === "h0f-busch:12116");
  assert.ok(gmeinder, "h0f-busch:12116");
  const gVis = resolveVehicleVisual({
    unit: gmeinder.units[0],
    article: gmeinder,
    scale: h0f.scale,
    scaleRatio: h0f.scaleRatio,
    gaugeMm: h0f.gaugeMm,
  });
  assert.equal(gVis.prototypeGaugeMm, 600);
  assert.equal(gVis.lengthMm, 3045);
  assert.ok(gVis.widthMm < 1600, `widthMm=${gVis.widthMm}`);
  assert.ok(gVis.heightMm < 2600, `heightMm=${gVis.heightMm}`);
  assert.equal(gVis.appearance.bodyStyle, "SHUNTER");
  assert.equal(gVis.appearance.wheels?.length, 2);

  const gSvg = renderVehicleElevationSvg(gVis);
  assert.doesNotMatch(gSvg, /NaN|undefined|Infinity|(?:width|height|r)="-/);
  const { mesh: gMesh } = buildVehicleMesh(gVis);
  let maxAbsY = 0;
  for (let i = 1; i < gMesh.pos.length; i += 3) {
    maxAbsY = Math.max(maxAbsY, Math.abs(gMesh.pos[i]));
  }
  assert.ok(maxAbsY < 0.9, `expected narrow-gauge 3D max|y| < 0.9, got ${maxAbsY}`);
  assert.ok(gMesh.pos.every(Number.isFinite));

  // h0f-busch:12218 — 2-wagon Feldbahn flatcar set (29 mm each = 2523 mm, 600 mm gauge)
  const flatSet = h0f.articles.find((a: { id: string }) => a.id === "h0f-busch:12218");
  assert.ok(flatSet, "h0f-busch:12218");
  const parts = resolveVehicleSet(flatSet, h0f.scaleRatio, (id) => prototypes.get(id), {
    scale: h0f.scale,
    gaugeMm: h0f.gaugeMm,
  });
  assert.equal(parts.length, 2);
  for (const part of parts) {
    assert.equal(part.visual.lengthMm, 2523);
    assert.equal(part.visual.prototypeGaugeMm, 600);
  }
  const trainSvg = renderTrainElevationSvg(parts.map((p, i) => ({ visual: p.visual, badge: String(i + 1) })));
  const vbMatch = trainSvg.match(/viewBox="0 0 (\d+) 104"/);
  assert.ok(vbMatch && Number(vbMatch[1]) >= 180, `expected train viewBox width >= 180, got ${vbMatch?.[1]}`);
  assert.doesNotMatch(trainSvg, /NaN|undefined|Infinity|(?:width|height|r)="-/);
  const trainMesh = buildTrainMesh(parts.map((p) => p.visual));
  assert.ok(trainMesh.mesh.pos.every(Number.isFinite));

  // Verify every set across all 63 vehicle catalogs renders cleanly with gauge/scale context
  let checkedSets = 0;
  for (const c of vehicleCatalogs) {
    for (const a of c.articles.filter((x: any) => (x.units?.length ?? 0) > 1)) {
      const setParts = resolveVehicleSet(a, c.scaleRatio, (id) => prototypes.get(id), {
        scale: c.scale,
        gaugeMm: c.gaugeMm,
      });
      const svg = renderTrainElevationSvg(setParts.map((p, i) => ({ visual: p.visual, badge: String(i + 1) })));
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|(?:width|height|r)="-/, a.id);
      checkedSets++;
    }
  }
  assert.ok(checkedSets > 2000);
});

test("DQ-VISUAL-04: long multi-car trainsets render scrollable true-scale 2D elevations with sleek pantographs", () => {
  const prototypes = new Map(catalogs("prototypes").flatMap((c) => c.prototypes).map((p) => [p.id, p]));
  const vehicleCatalogs = catalogs("vehicles");

  for (const [id, minViewBoxW] of [
    ["de-rail:ice-4", 3000],
    ["de-rail:br-408", 1800],
    ["rail-plus:stadler-kiss-6", 1350],
  ] as const) {
    const proto = prototypes.get(id);
    assert.ok(proto, id);
    const vis = resolveVehicleVisual({ prototype: proto });
    const svg = renderVehicleElevationSvg(vis);
    assert.ok(svg.includes('data-scrollable="true"'), `${id} should be scrollable`);
    const vbMatch = svg.match(/viewBox="0 0 (\d+) 86"/);
    assert.ok(vbMatch && Number(vbMatch[1]) >= minViewBoxW, `${id} viewBox width ${vbMatch?.[1]} < ${minViewBoxW}`);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|(?:width|height|r)="-/, id);
    // Verify pantographs stay sleek above roof (height < 11 px in viewBox units)
    const pantoSpans = [...svg.matchAll(/stroke="#b91c1c"[^>]*\/>/g)];
    assert.ok(pantoSpans.length >= 2, `${id} should render pantographs`);
    const baseYs = [...svg.matchAll(/x1="[\d.]+" y1="([\d.]+)" x2="[\d.]+" y2="\1" stroke="#b91c1c"/g)].map((m) => Number(m[1]));
    const panTopYs = [...svg.matchAll(/stroke="#334155" stroke-width="[\d.]+" stroke-linecap="round"\/>/g)];
    assert.ok(baseYs.length >= 1 && panTopYs.length >= 1, id);
    const panYMatches = [...svg.matchAll(/L [\d.]+ ([\d.]+) L [\d.]+ \1 L [\d.]+ [\d.]+" fill="none" stroke="#334155"/g)].map((m) => Number(m[1]));
    for (let i = 0; i < Math.min(baseYs.length, panYMatches.length); i++) {
      const rise = baseYs[i] - panYMatches[i];
      assert.ok(rise > 0 && rise < 11, `${id} pantograph rise ${rise} should be between 0 and 11`);
    }
  }

  // Standard single vehicles stay compact without data-scrollable
  const br101 = prototypes.get("de-rail:br-101");
  assert.ok(br101, "de-rail:br-101");
  const br101Svg = renderVehicleElevationSvg(resolveVehicleVisual({ prototype: br101 }));
  assert.ok(!br101Svg.includes('data-scrollable="true"'), "BR 101 should not be scrollable");
  assert.ok(br101Svg.includes('viewBox="0 0 280 86"'), "BR 101 keeps compact 280x86 viewBox");
  const br101BaseYs = [...br101Svg.matchAll(/x1="[\d.]+" y1="([\d.]+)" x2="[\d.]+" y2="\1" stroke="#b91c1c"/g)].map((m) => Number(m[1]));
  const br101PanYs = [...br101Svg.matchAll(/L [\d.]+ ([\d.]+) L [\d.]+ \1 L [\d.]+ [\d.]+" fill="none" stroke="#334155"/g)].map((m) => Number(m[1]));
  assert.ok(br101BaseYs.length >= 1 && br101PanYs.length >= 1);
  for (let i = 0; i < Math.min(br101BaseYs.length, br101PanYs.length); i++) {
    const rise = br101BaseYs[i] - br101PanYs[i];
    assert.ok(rise > 0 && rise < 11, `BR 101 pantograph rise ${rise} should be between 0 and 11`);
  }

  const h0f = vehicleCatalogs.find((c) => c.id === "h0f-busch");
  const gmeinder = h0f.articles.find((a: { id: string }) => a.id === "h0f-busch:12116");
  const gSvg = renderVehicleElevationSvg(
    resolveVehicleVisual({ unit: gmeinder.units[0], article: gmeinder, scale: h0f.scale, scaleRatio: h0f.scaleRatio, gaugeMm: h0f.gaugeMm })
  );
  assert.ok(!gSvg.includes('data-scrollable="true"'), "Gmeinder 15/18 should not be scrollable");
  assert.ok(gSvg.includes('viewBox="0 0 280 86"'));

  // All 79 long prototypes (> 29 m) render clean scrollable SVGs
  let longCount = 0;
  for (const p of prototypes.values()) {
    if ((p.lengthMm ?? 0) > 29000) {
      const svg = renderVehicleElevationSvg(resolveVehicleVisual({ prototype: p }));
      assert.ok(svg.includes('data-scrollable="true"'), `${p.id} (${p.lengthMm} mm) should be scrollable`);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|(?:width|height|r)="-/, p.id);
      longCount++;
    }
  }
  assert.ok(longCount >= 75, `expected >= 75 long prototypes, got ${longCount}`);
});

test("DQ-85: split ICE 1 set resolves to 2 prototype power cars and electric generic railcar shows pantograph", () => {
  const prototypes = new Map(catalogs("prototypes").flatMap((c) => c.prototypes).map((p) => [p.id, p]));
  const h0fl = catalogs("vehicles").find((c) => c.id === "h0-fleischmann");
  const iceSet = h0fl.articles.find((a: { id: string }) => a.id === "h0-fleischmann:445001");
  assert.ok(iceSet, "h0-fleischmann:445001");
  const parts = resolveVehicleSet(iceSet, h0fl.scaleRatio, (id) => prototypes.get(id), {
    scale: h0fl.scale,
    gaugeMm: h0fl.gaugeMm,
  });
  assert.equal(parts.length, 2);
  for (const part of parts) {
    assert.equal(part.visual.isPrototypeSpecific, true);
    assert.equal(part.visual.prototypeClass, "ICE 1 / BR 401");
  }

  const genericElecRailcar = resolveVehicleVisual({
    unit: { kind: "RAILCAR", traction: "ELECTRIC" },
    article: { name: "Unbekannter Elektrotriebwagen" },
    scale: "H0",
    scaleRatio: 87,
    gaugeMm: 16.5,
  });
  assert.equal(genericElecRailcar.appearance.pantographs?.length, 1);
  assert.equal(genericElecRailcar.appearance.pantographStyle, "SINGLE_ARM");
  assert.ok(renderVehicleElevationSvg(genericElecRailcar).includes("#b91c1c"));
});

test("DQ-VISUAL-05: control trailers, stakes, pressure-gas tanks, double-deck, era liveries, and vintage rods", () => {
  const prototypes = new Map(catalogs("prototypes").flatMap((c) => c.prototypes).map((p) => [p.id, p]));

  // 1. Asymmetric CONTROL_TRAILER vs regular COACH in 2D and 3D
  const regularCoach = resolveVehicleVisual({
    unit: { kind: "CAR", category: "PASSENGER", lengthMm: 303 },
    article: { name: "Reisezugwagen 2. Klasse" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  const controlTrailer = resolveVehicleVisual({
    unit: { kind: "CAR", category: "CONTROL_TRAILER", lengthMm: 303 },
    article: { name: "Steuerwagen IC" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(regularCoach.isControlTrailer, false);
  assert.equal(controlTrailer.isControlTrailer, true);
  const ctSvg = renderVehicleElevationSvg(controlTrailer);
  assert.ok(ctSvg.includes('data-part="control-cab"'));
  assert.notEqual(
    buildVehicleMesh(regularCoach).mesh.pos.length,
    buildVehicleMesh(controlTrailer).mesh.pos.length
  );

  // 2. Stakes only on true stake/timber flatcars
  const autoFlat = resolveVehicleVisual({
    unit: { kind: "CAR", category: "FLAT", lengthMm: 300 },
    article: { name: "Autotransportwagen Offs 55" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  const stakeFlat = resolveVehicleVisual({
    unit: { kind: "CAR", category: "FLAT", lengthMm: 229 },
    article: { name: "Rungenwagen Rs 680" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(autoFlat.hasStakes, false);
  assert.equal(stakeFlat.hasStakes, true);
  assert.ok(!renderVehicleElevationSvg(autoFlat).includes('data-part="stake"'));
  assert.ok(renderVehicleElevationSvg(stakeFlat).includes('data-part="stake"'));

  // 3. Pressure-gas tank car (Zags/Druckgas)
  const gasTank = resolveVehicleVisual({
    unit: { kind: "CAR", category: "TANK", lengthMm: 190 },
    article: { name: "Druckgaskesselwagen Zags" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(gasTank.isPressureGasTank, true);
  const gasSvg = renderVehicleElevationSvg(gasTank);
  assert.ok(gasSvg.includes('data-part="sun-shield"'));
  assert.ok(gasSvg.includes('data-part="gas-stripe"'));

  // 4. Unlinked Doppelstockwagen
  const dosto = resolveVehicleVisual({
    unit: { kind: "CAR", category: "PASSENGER", lengthMm: 308 },
    article: { name: "Doppelstockwagen 2. Klasse DB AG" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(dosto.isDoubleDeckCar, true);
  assert.ok(dosto.heightMm >= 4550);
  assert.ok(renderVehicleElevationSvg(dosto).includes('data-part="double-deck"'));

  // 5. Era III/IV steam & Era V/VI RhB livery adaptation + SBB IC2000 & Metronom
  const greenSteamProto = {
    kind: "LOCO", category: "EXPRESS", traction: "STEAM", lengthMm: 21000,
    appearance: { bodyStyle: "STEAM_TENDER" as const, wheels: [{ pos: 0.2, diameterMm: 1500, driven: true, spokes: true }, { pos: 0.4, diameterMm: 1500, driven: true, spokes: true }] },
    livery: { body: "#2d5a3b", roof: "#1c1f24", chassis: "#9e2320", wheels: "#b02621" },
  };
  const dbEra3 = resolveVehicleVisual({
    prototype: greenSteamProto,
    unit: { kind: "LOCO", traction: "STEAM", eras: ["III"], railwayRefs: ["railway:db"] },
    article: { name: "Dampflokomotive 18 505" },
  });
  assert.equal(dbEra3.livery.body, "#1f2226");
  const brEra3 = resolveVehicleVisual({
    prototype: greenSteamProto,
    unit: { kind: "LOCO", traction: "STEAM", eras: ["III"], railwayRefs: ["railway:br"] },
    article: { name: "Steam Locomotive 46200" },
  });
  assert.equal(brEra3.livery.body, "#1a1d21");

  const rhbGe66 = prototypes.get("ch-at-rail:rhb-ge-6-6-ii");
  assert.ok(rhbGe66, "ch-at-rail:rhb-ge-6-6-ii");
  assert.ok(renderVehicleElevationSvg(resolveVehicleVisual({ prototype: rhbGe66 })).includes('data-part="joint"'));
  const rhbEra6 = resolveVehicleVisual({
    prototype: rhbGe66,
    unit: { kind: "LOCO", traction: "ELECTRIC", eras: ["VI"], railwayRefs: ["railway:rhb"] },
    article: { name: "Ge 6/6 II 702 RhB" },
  });
  assert.equal(rhbEra6.livery.body, "#b81c22");

  const ic2000 = resolveVehicleVisual({
    unit: { kind: "CAR", category: "PASSENGER", lengthMm: 308 },
    article: { name: "SBB IC2000 Doppelstockwagen 1. Klasse" },
  });
  assert.equal(ic2000.livery.label, "SBB IC2000");
  const metronom = resolveVehicleVisual({
    unit: { kind: "CAR", category: "PASSENGER", lengthMm: 308 },
    article: { name: "Doppelstockwagen Metronom" },
  });
  assert.equal(metronom.livery.label, "Metronom Weiß / Blau / Gelb");

  // 6. Small unlinked steam tank, short Drehgestell car, and RAILCAR with COACH style
  const tinySteam = resolveVehicleVisual({
    unit: { kind: "LOCO", traction: "STEAM", lengthMm: 60 },
    article: { name: "Kleine Tenderlok" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(tinySteam.appearance.wheels?.length, 2);
  const cSteam = resolveVehicleVisual({
    unit: { kind: "LOCO", traction: "STEAM", lengthMm: 90 },
    article: { name: "Tenderlok C" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(cSteam.appearance.wheels?.length, 3);
  const shortBogie = resolveVehicleVisual({
    unit: { kind: "CAR", category: "PASSENGER", lengthMm: 100 },
    article: { name: "Drehgestellwagen 2. Klasse" },
    scale: "H0e", scaleRatio: 87, gaugeMm: 9,
  });
  assert.equal(shortBogie.appearance.bogies?.length, 2);
  assert.equal(shortBogie.appearance.wheels?.length, 4);

  const railcarCoach = resolveVehicleVisual({
    prototype: {
      kind: "RAILCAR", traction: "ELECTRIC", lengthMm: 18000,
      appearance: { bodyStyle: "COACH", windows: [[0.1, 0.9]], wheels: [{ pos: 0.2, diameterMm: 920 }, { pos: 0.8, diameterMm: 920 }] },
    },
  });
  assert.equal(railcarCoach.isRailcar, true);
  assert.ok(!renderVehicleElevationSvg(railcarCoach).includes('fill="#1f2226"'));

  // 7. Vintage electrics de-rail:e-52 and de-rail:e-91 show coupling rods & red spoked wheels
  for (const pid of ["de-rail:e-52", "de-rail:e-91"]) {
    const p = prototypes.get(pid);
    assert.ok(p, pid);
    const v = resolveVehicleVisual({ prototype: p });
    assert.equal(v.livery.wheels, "#9e2320", pid);
    assert.ok(renderVehicleElevationSvg(v).includes('data-part="coupling-rod"'), pid);
  }
});

test("DQ-VISUAL-06: battery/hybrid/untyped locos never render as freight boxcars; dining/sleeping/hopper/TGV fixes", () => {
  const prototypes = new Map(catalogs("prototypes").flatMap((c) => c.prototypes).map((p) => [p.id, p]));
  const vehById = (cid: string, aid: string) => {
    const cat = catalogs("vehicles").find((c) => c.id === cid);
    const art = cat.articles.find((a: { id: string }) => a.id === aid);
    return { cat, art };
  };

  // 1. h0-trix:22120 (BATTERY), unlinked HYBRID, and untyped LOCO never render as FREIGHT
  const { cat: trix, art: ka } = vehById("h0-trix", "h0-trix:22120");
  const kaVisual = resolveVehicleVisual({ unit: ka.units[0], article: ka, scale: trix.scale, scaleRatio: trix.scaleRatio, gaugeMm: trix.gaugeMm });
  assert.equal(kaVisual.appearance.bodyStyle, "SHUNTER");
  assert.notEqual(kaVisual.appearance.bodyStyle, "FREIGHT");
  assert.ok(buildVehicleMesh(kaVisual).mesh.pos.every((n) => Number.isFinite(n)));

  const hybridVisual = resolveVehicleVisual({
    unit: { kind: "LOCO", traction: "HYBRID", lengthMm: 265 },
    article: { name: "Unbekannte Zweikraftlok" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(hybridVisual.appearance.bodyStyle, "MODERN");
  assert.equal(hybridVisual.appearance.pantographs?.length, 2);

  const untypedLoco = resolveVehicleVisual({
    unit: { kind: "LOCO", lengthMm: 200 },
    article: { name: "Unbekannte Lokomotive" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(untypedLoco.appearance.bodyStyle, "SLOPE");

  // 2. DINING & SLEEPING authentic defaults (incl. green Y/B 70 prototype override)
  const diningVisual = resolveVehicleVisual({
    unit: { kind: "CAR", category: "DINING", lengthMm: 303 },
    article: { name: "Speisewagen WR" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(diningVisual.livery.body, "#8c1d24");

  const { cat: ttti, art: a16404 } = vehById("tt-tillig", "tt-tillig:16404");
  const yb70 = prototypes.get(a16404.units[0].prototypeRef);
  const sleepVisual = resolveVehicleVisual({ prototype: yb70, unit: a16404.units[0], article: a16404, scale: ttti.scale, scaleRatio: ttti.scaleRatio, gaugeMm: ttti.gaugeMm });
  assert.equal(sleepVisual.livery.body, "#1e3a6d");

  // 3. Schwenkdachwagen Tadgs-y -> HOPPER
  const { art: a15350 } = vehById("tt-tillig", "tt-tillig:15350");
  const tadgsProto = prototypes.get(a15350.units[0].prototypeRef);
  const tadgsVisual = resolveVehicleVisual({ prototype: tadgsProto, unit: a15350.units[0], article: a15350, scale: ttti.scale, scaleRatio: ttti.scaleRatio, gaugeMm: ttti.gaugeMm });
  assert.equal(tadgsVisual.freightSubtype, "HOPPER");

  // 4. TGV inOui (h0-jouef:HJ1060) -> ELECTRIC + pantograph + TGV silver
  const { cat: jf, art: hj1060 } = vehById("h0-jouef", "h0-jouef:HJ1060");
  const tgvVisual = resolveVehicleVisual({ unit: hj1060.units[0], article: hj1060, scale: jf.scale, scaleRatio: jf.scaleRatio, gaugeMm: jf.gaugeMm });
  assert.equal(tgvVisual.isElectric, true);
  assert.ok((tgvVisual.appearance.pantographs?.length ?? 0) >= 1);
  assert.equal(tgvVisual.livery.label, "TGV / Eurostar Silber");
});

test("DQ-VISUAL-07: DB AG Era V/VI coaches, FS XMPR, steam Fotoanstrich, and Era II gas tank guard", () => {
  const prototypes = new Map(catalogs("prototypes").flatMap((c) => c.prototypes).map((p) => [p.id, p]));
  const vehById = (cid: string, aid: string) => {
    const cat = catalogs("vehicles").find((c) => c.id === cid);
    const art = cat.articles.find((a: { id: string }) => a.id === aid);
    return { cat, art };
  };

  // 1. tt-roco:6280072 (DBuza, DB AG Era V/VI on green DR prototype) -> Verkehrsrot
  const { cat: ttr, art: a6280072 } = vehById("tt-roco", "tt-roco:6280072");
  const dbuzaProto = prototypes.get(a6280072.units[0].prototypeRef);
  const dbuzaVisual = resolveVehicleVisual({
    prototype: dbuzaProto, unit: a6280072.units[0], article: a6280072,
    scale: ttr.scale, scaleRatio: ttr.scaleRatio, gaugeMm: ttr.gaugeMm,
  });
  assert.equal(dbuzaVisual.livery.body, "#bf1e24");
  assert.equal(dbuzaVisual.livery.label, "DB Verkehrsrot (Ep. V/VI)");
  assert.doesNotMatch(renderVehicleElevationSvg(dbuzaVisual), /NaN|undefined|Infinity/);
  assert.ok(buildVehicleMesh(dbuzaVisual).mesh.pos.every((n) => Number.isFinite(n)));

  // 2. h0-rivarossi:HR2713 (FS E.652 019 XMPR 2) -> FS XMPR
  const { cat: riv, art: hr2713 } = vehById("h0-rivarossi", "h0-rivarossi:HR2713");
  const e652Proto = prototypes.get(hr2713.units[0].prototypeRef);
  const xmprVisual = resolveVehicleVisual({
    prototype: e652Proto, unit: hr2713.units[0], article: hr2713,
    scale: riv.scale, scaleRatio: riv.scaleRatio, gaugeMm: riv.gaugeMm,
  });
  assert.equal(xmprVisual.livery.body, "#e8ecef");
  assert.equal(xmprVisual.livery.label, "FS XMPR");
  assert.ok(buildVehicleMesh(xmprVisual).mesh.pos.every((n) => Number.isFinite(n)));

  // 3. h0e-liliput:L141474 (Typ U Fotoanstrich) -> Fotolack Grau
  const { cat: lil, art: l141474 } = vehById("h0e-liliput", "h0e-liliput:L141474");
  const fotoVisual = resolveVehicleVisual({
    unit: l141474.units[0], article: l141474,
    scale: lil.scale, scaleRatio: lil.scaleRatio, gaugeMm: lil.gaugeMm,
  });
  assert.equal(fotoVisual.livery.body, "#7f848a");
  assert.equal(fotoVisual.livery.label, "Fotolack Grau");
  assert.ok(buildVehicleMesh(fotoVisual).mesh.pos.every((n) => Number.isFinite(n)));

  // 4. 1-maerklin:58073 (Era II Gaskesselwagen) -> no modern orange stripe; Era V -> stripe
  const { cat: m1, art: a58073 } = vehById("1-maerklin", "1-maerklin:58073");
  const gasEra2 = resolveVehicleVisual({
    unit: a58073.units[0], article: a58073,
    scale: m1.scale, scaleRatio: m1.scaleRatio, gaugeMm: m1.gaugeMm,
  });
  assert.equal(gasEra2.isPressureGasTank, false);
  assert.ok(!renderVehicleElevationSvg(gasEra2).includes('data-part="gas-stripe"'));
  assert.ok(buildVehicleMesh(gasEra2).mesh.pos.every((n) => Number.isFinite(n)));

  const gasEra5 = resolveVehicleVisual({
    unit: { kind: "CAR", category: "TANK", eras: ["V"], railwayRefs: ["railway:db-ag"], lengthMm: 180 },
    article: { name: "Gaskesselwagen DB AG" },
    scale: "H0", scaleRatio: 87, gaugeMm: 16.5,
  });
  assert.equal(gasEra5.isPressureGasTank, true);
  assert.ok(renderVehicleElevationSvg(gasEra5).includes('data-part="gas-stripe"'));
});
