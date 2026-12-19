import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const DIST = path.join(REPO_ROOT, "dist");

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
  assert.equal(index.tracks.length, 11);
  assert.equal(index.compatibility.length, 2);
  assert.equal(index.prototypes.length, 2);
  assert.equal(index.vehicles.length, 3);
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
  assert.equal(search.tracks.length, 483);
  assert.ok(search.prototypes.length >= 55);
  assert.equal(search.vehicles.length, 2885);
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
