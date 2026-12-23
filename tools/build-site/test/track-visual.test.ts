import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { renderTrackCrossSectionSvg, resolveTrackProfile } from "../../../portal/src/track-profile.js";
import {
  collectGaugeOptions,
  formatGaugeLabel,
  matchesGaugeFilter,
  resolveGaugeKeys,
} from "../../../portal/src/gauge-filter.js";
import { renderTrackSvg } from "../../../portal/src/svg.js";
import { buildTrackMesh } from "../../../portal/src/track3d.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const DIST = path.join(REPO_ROOT, "dist");

function trackCatalogs() {
  const dir = path.join(REPO_ROOT, "data", "tracks");
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".omrail.json"))
    .map((file) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")))
    .filter((c) => c.kind === "track-system");
}

test("Track Cross-Section & 3D Mesh: all 102 track catalogs resolve to valid SVG and finite 3D meshes", () => {
  const cats = trackCatalogs();
  assert.equal(cats.length, 102);

  for (const cat of cats) {
    const samples: any[] = [];
    for (const kind of ["STRAIGHT", "CURVE", "TURNOUT", "BUFFER"]) {
      const found = cat.items.find((it: any) => it.kind === kind);
      if (found && !samples.includes(found)) samples.push(found);
    }
    const mg = cat.items.find((it: any) => it.multiGauge);
    if (mg && !samples.includes(mg)) samples.push(mg);
    if (samples.length === 0) samples.push(cat.items[0]);

    for (const item of samples) {
      const profile = resolveTrackProfile(cat, item);
      assert.ok(profile.railHeightMm > 0 && Number.isFinite(profile.railHeightMm), item.id);
      assert.ok(profile.railHeadWidthMm > 0 && profile.railFootWidthMm >= profile.railHeadWidthMm, item.id);
      assert.ok(profile.buildHeightMm >= profile.railHeightMm, item.id);
      if (cat.railCode !== undefined) {
        assert.equal(profile.railCode, cat.railCode, item.id);
      }

      const svg = renderTrackCrossSectionSvg(profile, "de");
      assert.match(svg, /^<svg /, item.id);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, item.id);

      assert.doesNotMatch(svg, /data-part="rail-code"/, item.id);

      if (cat.id === "h0-h0m-tillig-elite" && item.multiGauge) {
        assert.equal((svg.match(/data-part="rail"/g) ?? []).length, 3, item.id);
      }
      if (cat.id === "h0-maerklin-c") {
        assert.match(svg, /data-part="center-stud"/, item.id);
        assert.match(svg, /data-part="ballast"/, item.id);
      }
      if (cat.id === "n-kato-unitrack") {
        assert.match(svg, /data-part="ballast"/, item.id);
      }

      const stateIdx = item.geometry.states?.length ? 0 : undefined;
      const { mesh, span } = buildTrackMesh(item, profile, stateIdx);
      assert.ok(span > 0 && Number.isFinite(span), item.id);
      assert.ok(mesh.pos.length > 0 && mesh.pos.length % 9 === 0, item.id);
      assert.equal(mesh.pos.length, mesh.nrm.length, item.id);
      assert.equal(mesh.pos.length, mesh.col.length, item.id);
      assert.equal(mesh.pos.length, mesh.spec.length * 3, item.id);
      for (const arr of [mesh.pos, mesh.nrm, mesh.col, mesh.spec]) {
        assert.ok(arr.every(Number.isFinite), item.id);
      }
    }
  }
});

test("dist API index, search index, and field descriptions expose railCode", () => {
  const apiIndex = JSON.parse(fs.readFileSync(path.join(DIST, "api", "v0.1", "index.json"), "utf8"));
  const searchIndex = JSON.parse(fs.readFileSync(path.join(DIST, "data", "search-index.json"), "utf8"));
  const descs = JSON.parse(fs.readFileSync(path.join(DIST, "data", "field-descriptions.json"), "utf8"));

  const roco = apiIndex.tracks.find((t: any) => t.id === "h0-roco-line");
  const lgb = apiIndex.tracks.find((t: any) => t.id === "g-lgb");
  const maerklinC = apiIndex.tracks.find((t: any) => t.id === "h0-maerklin-c");
  assert.equal(roco?.railCode, 83);
  assert.equal(lgb?.railCode, 332);
  assert.equal(maerklinC?.railCode, undefined);

  const searchRoco = searchIndex.tracks.find((t: any) => t.catalogId === "h0-roco-line");
  assert.equal(searchRoco?.railCode, 83);
  assert.ok(typeof descs.track.railCode === "string" && descs.track.railCode.length > 0);
  assert.ok(typeof descs.track.railHeightMm === "string" && descs.track.railHeightMm.length > 0);
  assert.ok(typeof descs.track.standard === "string" && descs.track.standard.length > 0);
});

test("NMRA RP-15.1 lookup, clearance envelope overlays, and prototype sleeper materials", () => {
  const cats = trackCatalogs();
  for (const cat of cats) {
    assert.notEqual(cat.sleeper?.material, "PLASTIC", `${cat.id} must use prototype sleeper material`);
  }

  const p83 = resolveTrackProfile({ id: "t-83", scale: "H0", scaleRatio: 87, gaugeMm: 16.5, railCode: 83 });
  assert.equal(p83.railFootWidthMm, 2.03);
  assert.equal(p83.railHeadWidthMm, 1.02);

  const p100 = resolveTrackProfile({ id: "t-100", scale: "H0", scaleRatio: 87, gaugeMm: 16.5, railCode: 100 });
  assert.equal(p100.railFootWidthMm, 2.29);
  assert.equal(p100.railHeadWidthMm, 1.14);

  for (const mode of ["NEM102", "NMRA_CLASSIC", "NMRA_MODERN"] as const) {
    const svg = renderTrackCrossSectionSvg(p83, "de", { clearance: mode });
    assert.match(svg, /data-part="clearance-envelope"/, mode);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, mode);
    if (mode === "NEM102") {
      assert.match(svg, /data-part="catenary-line"/);
    }
  }
});

test("3D ballast sits strictly below sleepers with warm stone colors (n-fleischmann-piccolo:9101, h0-maerklin-c:24188)", () => {
  const cats = trackCatalogs();
  for (const [catId, article] of [
    ["n-fleischmann-piccolo", "9101"],
    ["h0-maerklin-c", "24188"],
  ] as const) {
    const cat = cats.find((c) => c.id === catId);
    assert.ok(cat, catId);
    const item = cat.items.find((it: any) => it.article === article);
    assert.ok(item, `${catId}:${article}`);
    const profile = resolveTrackProfile(cat, item);
    const railFootZ = Math.max(0, profile.buildHeightMm - profile.railHeightMm);
    const { mesh } = buildTrackMesh(item, profile);

    let ballastVerts = 0;
    let maxBallastZ = -Infinity;
    let hasUpperSleeperOrRail = false;

    for (let i = 0; i < mesh.spec.length; i++) {
      const z = mesh.pos[i * 3 + 2];
      if (mesh.spec[i] < -0.5) {
        ballastVerts++;
        if (z > maxBallastZ) maxBallastZ = z;
        const r = mesh.col[i * 3];
        const g = mesh.col[i * 3 + 1];
        const b = mesh.col[i * 3 + 2];
        assert.ok(r >= g && g >= b, `${catId}:${article} ballast vertex should be warm stone gray/brown`);
      } else if (z >= railFootZ - 1e-4) {
        hasUpperSleeperOrRail = true;
      }
    }

    assert.ok(ballastVerts > 0, `${catId}:${article} must emit ballast geometry`);
    assert.ok(maxBallastZ < railFootZ - 0.3, `${catId}:${article} ballast (${maxBallastZ}) must sit below railFootZ (${railFootZ}) - 0.3`);
    assert.ok(hasUpperSleeperOrRail, `${catId}:${article} must emit sleepers/rails at or above railFootZ`);
  }
});

test("item-level sleeper override applies in resolveTrackProfile and new ballasted catalogs resolve cleanly", () => {
  const cats = trackCatalogs();
  const pikoA = cats.find((c) => c.id === "h0-piko-a");
  const tilligElite = cats.find((c) => c.id === "h0-tillig-elite");
  const tilligH0mBettung = cats.find((c) => c.id === "h0m-tillig-bettung");
  const pikoABettung = cats.find((c) => c.id === "h0-piko-a-bettung");
  assert.ok(pikoA && tilligElite && tilligH0mBettung && pikoABettung);

  assert.equal(resolveTrackProfile(pikoA, pikoA.items.find((i: any) => i.article === "55170")).sleeper.material, "CONCRETE");
  assert.equal(resolveTrackProfile(pikoA, pikoA.items.find((i: any) => i.article === "55200")).sleeper.material, "WOOD");
  assert.equal(resolveTrackProfile(tilligElite, tilligElite.items.find((i: any) => i.article === "85136")).sleeper.material, "STEEL");

  const h0mProf = resolveTrackProfile(tilligH0mBettung, tilligH0mBettung.items[0]);
  assert.equal(h0mProf.railCode, 83);
  assert.equal(h0mProf.railHeightMm, 2.07);
  assert.equal(h0mProf.buildHeightMm, 8.6);
  assert.equal(h0mProf.ballast.heightMm, 6.5);
  assert.equal(h0mProf.sleeper.material, "WOOD");

  const pikoBProf = resolveTrackProfile(pikoABettung, pikoABettung.items[0]);
  assert.equal(pikoBProf.railCode, 100);
  assert.equal(pikoBProf.sleeper.material, "WOOD");
});

test("all TURNTABLE and TRANSFERTABLE items render valid 2D SVG and finite 3D meshes", () => {
  const cats = trackCatalogs();
  let turntables = 0;
  let transferTables = 0;
  for (const cat of cats) {
    for (const item of cat.items) {
      if (item.kind !== "TURNTABLE" && item.kind !== "TRANSFERTABLE") continue;
      if (item.kind === "TURNTABLE") turntables++;
      if (item.kind === "TRANSFERTABLE") transferTables++;

      const svg = renderTrackSvg(item, undefined, cat.gaugeMm);
      assert.match(svg, /^<svg /, item.id);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, item.id);
      if (item.kind === "TURNTABLE") {
        assert.match(svg, /data-part="turntable-pit"/, item.id);
        assert.match(svg, /data-part="turntable-bridge"/, item.id);
      } else {
        assert.match(svg, /data-part="transfertable-pit"/, item.id);
        assert.match(svg, /data-part="transfertable-bridge"/, item.id);
      }

      const profile = resolveTrackProfile(cat, item);
      const { mesh, span } = buildTrackMesh(item, profile);
      assert.ok(span > 0 && Number.isFinite(span), item.id);
      assert.ok(mesh.pos.length > 0 && mesh.pos.length % 9 === 0, item.id);
      for (const arr of [mesh.pos, mesh.nrm, mesh.col, mesh.spec]) {
        assert.ok(arr.every(Number.isFinite), item.id);
      }
    }
  }
  assert.ok(turntables >= 17, `Expected >= 17 turntables, got ${turntables}`);
  assert.ok(transferTables >= 3, `Expected >= 3 transfer tables, got ${transferTables}`);
});

test("railMaterial and railShape enums replace legacy railProfile across all 102 track catalogs", () => {
  const cats = trackCatalogs();
  assert.equal(cats.length, 102);
  const validMaterials = new Set(["NICKEL_SILVER", "BRASS", "STEEL"]);
  const validShapes = new Set(["VIGNOLES", "HOLLOW", "GROOVED"]);
  for (const cat of cats) {
    assert.equal(cat.railProfile, undefined, `${cat.id}: legacy railProfile must be removed`);
    assert.ok(validMaterials.has(cat.railMaterial), `${cat.id}: invalid railMaterial '${cat.railMaterial}'`);
    assert.ok(validShapes.has(cat.railShape), `${cat.id}: invalid railShape '${cat.railShape}'`);
  }
  const lgb = cats.find((c) => c.id === "g-lgb");
  assert.ok(lgb);
  assert.equal(lgb.railMaterial, "BRASS");
  assert.equal(resolveTrackProfile(lgb, lgb.items[0]).railColorHex, "#b88928");

  const customBrass = resolveTrackProfile({
    id: "custom-brass",
    scale: "G",
    scaleRatio: 22.5,
    gaugeMm: 45,
    railMaterial: "BRASS",
  });
  assert.equal(customBrass.railColorHex, "#b88928");

  const descs = JSON.parse(fs.readFileSync(path.join(DIST, "data", "field-descriptions.json"), "utf8"));
  assert.ok(typeof descs.track.railMaterial === "string" && descs.track.railMaterial.length > 0);
  assert.ok(typeof descs.track.railShape === "string" && descs.track.railShape.length > 0);
});

test("gauge-filter resolves canonical designations including narrow and dual gauges", () => {
  const cats = trackCatalogs();
  assert.equal(cats.length, 102);
  for (const cat of cats) {
    const keys = resolveGaugeKeys(cat);
    assert.ok(keys.length >= 1, `${cat.id}: expected at least one gauge key`);
  }

  const byId = (id: string) => cats.find((c) => c.id === id);
  assert.deepEqual(resolveGaugeKeys(byId("h0-h0e-tillig-elite")), ["H0", "H0e"]);
  assert.deepEqual(resolveGaugeKeys(byId("h0-h0m-tillig-elite")), ["H0", "H0m"]);
  assert.deepEqual(resolveGaugeKeys(byId("h0e-roco")), ["H0e"]);
  assert.deepEqual(resolveGaugeKeys(byId("h0n3-peco-code70")), ["H0n3"]);
  assert.deepEqual(resolveGaugeKeys(byId("oo9-peco")), ["OO-9"]);
  assert.deepEqual(resolveGaugeKeys(byId("g-lgb")), ["G"]);

  assert.equal(matchesGaugeFilter(byId("h0-h0e-tillig-elite"), "H0"), true);
  assert.equal(matchesGaugeFilter(byId("h0-h0e-tillig-elite"), "H0e"), true);
  assert.equal(matchesGaugeFilter(byId("h0-h0e-tillig-elite"), "H0m"), false);
  assert.equal(matchesGaugeFilter(byId("h0-h0m-tillig-elite"), "H0"), true);
  assert.equal(matchesGaugeFilter(byId("h0-h0m-tillig-elite"), "H0m"), true);
  assert.equal(matchesGaugeFilter(byId("h0-h0m-tillig-elite"), "H0e"), false);
  assert.equal(matchesGaugeFilter(byId("h0e-roco"), "N"), false);
  assert.equal(matchesGaugeFilter(byId("oo9-peco"), "N"), false);
  assert.equal(matchesGaugeFilter(byId("n-minitrix"), ""), true);

  const apiIndex = JSON.parse(fs.readFileSync(path.join(DIST, "api", "v0.1", "index.json"), "utf8"));
  const searchIndex = JSON.parse(fs.readFileSync(path.join(DIST, "data", "search-index.json"), "utf8"));

  const dualTrack = searchIndex.tracks.find((t: any) => t.catalogId === "h0-h0e-tillig-elite");
  assert.ok(dualTrack);
  assert.deepEqual(dualTrack.additionalGaugesMm, [9]);
  assert.equal(matchesGaugeFilter(dualTrack, "H0e"), true);
  assert.equal(matchesGaugeFilter(dualTrack, "H0"), true);

  const h0VehicleCat = apiIndex.vehicles.find((v: any) => v.id === "h0-maerklin");
  assert.equal(h0VehicleCat?.gaugeMm, 16.5);
  const h0VehicleItem = searchIndex.vehicles.find((v: any) => v.catalogId === "h0-maerklin");
  assert.equal(h0VehicleItem?.gaugeMm, 16.5);

  const opts = collectGaugeOptions([...apiIndex.tracks, ...apiIndex.vehicles, ...apiIndex.layouts]);
  assert.deepEqual(
    opts.map((o) => o.value),
    ["H0", "H0m", "H0n3", "H0e", "H0f", "N", "TT", "Z", "OO", "OO-9", "G", "1", "0", "0m", "0e", "S"]
  );
  assert.equal(formatGaugeLabel("H0"), "H0 (16.5 mm)");
  assert.equal(formatGaugeLabel("H0e"), "H0e (9 mm)");
  assert.equal(formatGaugeLabel("G"), "G / IIm (45 mm)");
});
