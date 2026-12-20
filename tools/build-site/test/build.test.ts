import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const DIST = path.join(REPO_ROOT, "dist");

function catalogs(folder: string) {
  const dir = path.join(REPO_ROOT, "data", folder);
  return fs.readdirSync(dir).filter(file => file.endsWith(".omrail.json"))
    .map(file => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")));
}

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
  checkCatalogs("compatibility", trackFiles.filter(c => c.kind === "track-compatibility"), 2);
  checkCatalogs("prototypes", catalogs("prototypes"), 3);
  checkCatalogs("vehicles", catalogs("vehicles"), 3);
  assert.equal(index.digital.length, 3);
  assert.equal(index.layouts.length, 2);

  const allEntries = [
    ...index.tracks,
    ...index.compatibility,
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
  assert.deepEqual(search.tracks.map((track: { id: string }) => track.id).sort(), trackIds.sort());
  assert.ok(search.prototypes.length >= 89);
  assert.ok(search.vehicles.length >= 2885);
  assert.equal(search.digital.length, 5);
  assert.equal(search.layouts.length, 2);

  const descs = JSON.parse(fs.readFileSync(path.join(DIST, "data/field-descriptions.json"), "utf8"));
  assert.ok(typeof descs.track.mirrorRef === "string" && descs.track.mirrorRef.length > 0);
  assert.ok(typeof descs.track.src === "string" && descs.track.src.length > 0);
  assert.ok(typeof descs.vehicle["digital.decoder"] === "string" && descs.vehicle["digital.decoder"].length > 0);
  assert.ok(typeof descs.vehicle["lighting.headlights"] === "string" && descs.vehicle["lighting.headlights"].length > 0);
  assert.ok(typeof descs.vehicle["physics.weightGrams"] === "string" && descs.vehicle["physics.weightGrams"].length > 0);
  assert.ok(typeof descs.prototype.axleFormula === "string" && descs.prototype.axleFormula.length > 0);
  assert.ok(typeof descs.prototype["appearance.bodyStyle"] === "string" && descs.prototype["appearance.bodyStyle"].length > 0);
});
