import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  checkDigitalCatalog,
  checkLayout,
  checkTrackCatalog,
  checkTrackGeometry,
  checkVehicleCatalog,
  createAjv,
  validateDocumentSchema,
  validateRepository,
} from "../src/validate.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SPEC_DIR = path.join(REPO_ROOT, "spec", "v0.1");

test("all v0.1 JSON schemas compile cleanly", () => {
  const ajv = createAjv(SPEC_DIR);
  for (const name of [
    "common",
    "track-system",
    "compatibility",
    "vehicle-catalog",
    "digital-hardware",
    "layout",
  ]) {
    const schema = ajv.getSchema(`https://openmodelrail.org/schema/v0.1/${name}.schema.json`);
    assert.ok(schema !== undefined || name === "common", `Missing schema: ${name}`);
  }
});

test("all repository data files pass schema, semantic, and geometry validation", () => {
  const summary = validateRepository(REPO_ROOT);
  assert.equal(summary.errors.length, 0, JSON.stringify(summary.errors.slice(0, 10), null, 2));
  assert.equal(summary.trackCatalogs, 7);
  assert.equal(summary.compatibilityFiles, 1);
  assert.equal(summary.vehicleCatalogs, 2);
  assert.equal(summary.digitalCatalogs, 3);
  assert.equal(summary.layouts, 2);
});

test("rejects unknown document kind", () => {
  const ajv = createAjv(SPEC_DIR);
  const errs = validateDocumentSchema(ajv, { omrail: "0.1.0", kind: "unknown" }, "bad.omrail.json");
  assert.equal(errs.length, 1);
  assert.match(errs[0].message, /Unknown or missing document kind/);
});

test("rejects broken port reference in track geometry", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkTrackGeometry(
    {
      id: "test:bad-port",
      article: "bad-port",
      geometry: {
        ports: [{ id: "a", x: 0, y: 0, headingDeg: 180 }],
        paths: [
          {
            from: "a",
            to: "missing",
            lengthMm: 100,
            segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }],
          },
        ],
      },
    },
    "test.omrail.json",
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("missing port 'missing'")));
});

test("rejects dangling src reference in vehicle catalog", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkVehicleCatalog(
    {
      sources: { known: { type: "MANUFACTURER", title: "Catalog" } },
      articles: [{ id: "test:1", article: "1", src: "does-not-exist" }],
    },
    "veh.omrail.json",
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("unknown src 'does-not-exist'")));
});

test("rejects invalid era in vehicle catalog schema", () => {
  const ajv = createAjv(SPEC_DIR);
  const errs = validateDocumentSchema(
    ajv,
    {
      omrail: "0.1.0",
      kind: "vehicle-catalog",
      id: "test",
      name: "Test",
      lang: "en",
      scale: "N",
      scaleRatio: 160,
      sources: { s1: { type: "ASSUMED", title: "Test" } },
      articles: [
        {
          id: "test:1",
          article: "1",
          name: "Bad Era Loco",
          src: "s1",
          units: [{ kind: "LOCO", lengthMm: 100, era: "IX" }],
        },
      ],
    },
    "bad-era.omrail.json"
  );
  assert.ok(errs.length > 0);
});

test("rejects broken trackId in layout digital block", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkLayout(
    {
      tracks: [{ id: "t1", trackRef: "minitrix-n:14904" }],
      digital: {
        blocks: [{ anchorTrackId: "t-missing", name: "Ghost Block" }],
      },
    },
    "layout.omrail.json",
    new Set(["minitrix-n:14904"]),
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("unknown anchorTrackId 't-missing'")));
});

test("rejects drifted through-path endpoint in track geometry", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkTrackGeometry(
    {
      id: "test:drifted",
      article: "drifted",
      kind: "STRAIGHT",
      geometry: {
        ports: [
          { id: "a", x: 0, y: 0, headingDeg: 180 },
          { id: "b", x: 100, y: 0, headingDeg: 0 },
        ],
        paths: [
          {
            from: "a",
            to: "b",
            lengthMm: 102,
            segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 102, y: 0 } }],
          },
        ],
      },
    },
    "test.omrail.json",
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("end drift 2.000 mm")));
});

test("rejects stale prov field path in vehicle catalog", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkVehicleCatalog(
    {
      sources: { known: { type: "MANUFACTURER", title: "Catalog" } },
      articles: [
        {
          id: "test:1",
          article: "1",
          src: "known",
          units: [{ kind: "LOCO", lengthMm: 100 }],
          prov: { "units[0].digital.iface": "known" },
        },
      ],
    },
    "veh.omrail.json",
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("invalid prov field path 'units[0].digital.iface'")));
});

test("rejects unresolved vehicle id and dangling buildingId in layout", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkLayout(
    {
      tracks: [{ id: "t1", trackRef: "minitrix-n:14904" }],
      trains: [
        {
          id: "z1",
          vehicles: ["minitrix-n:99999"],
          schedule: { stops: [{ buildingId: "gb-missing" }] },
        },
      ],
    },
    "layout.omrail.json",
    new Set(["minitrix-n:14904"]),
    errs,
    new Set(["minitrix-n:12264"])
  );
  assert.ok(errs.some((e) => e.message.includes("unresolved vehicle id 'minitrix-n:99999'")));
  assert.ok(errs.some((e) => e.message.includes("unknown buildingId 'gb-missing'")));
});

test("all json omrail-example blocks in docs/v0.1/*.md pass schema and semantic validation", () => {
  const docsDir = path.join(REPO_ROOT, "docs", "v0.1");
  const ajv = createAjv(SPEC_DIR);
  const mdFiles = fs.readdirSync(docsDir).filter((f) => f.endsWith(".md")).sort();

  const knownTrackIds = new Set<string>();
  const knownVehicleIds = new Set<string>();
  for (const rel of ["data/tracks/minitrix-n.omrail.json"]) {
    const d = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf8"));
    for (const it of d.items) knownTrackIds.add(it.id);
  }
  for (const rel of ["data/vehicles/minitrix-n.omrail.json"]) {
    const d = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf8"));
    for (const a of d.articles) knownVehicleIds.add(a.id);
  }

  const re = /```json omrail-example\r?\n([\s\S]*?)```/g;
  const errors: Array<{ file: string; message: string }> = [];
  let exampleCount = 0;

  for (const file of mdFiles) {
    const content = fs.readFileSync(path.join(docsDir, file), "utf8");
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) {
      exampleCount++;
      const label = `docs/v0.1/${file}#${exampleCount}`;
      const doc = JSON.parse(m[1]) as Record<string, unknown>;
      errors.push(...validateDocumentSchema(ajv, doc, label));
      if (doc.kind === "track-system") {
        checkTrackCatalog(doc, label, errors);
      } else if (doc.kind === "vehicle-catalog") {
        checkVehicleCatalog(doc, label, errors);
      } else if (doc.kind === "digital-catalog") {
        checkDigitalCatalog(doc, label, errors);
      } else if (doc.kind === "layout") {
        checkLayout(doc, label, knownTrackIds, errors, knownVehicleIds);
      }
    }
  }

  assert.ok(exampleCount >= 6, `Expected at least 6 omrail-example blocks, found ${exampleCount}`);
  assert.equal(errors.length, 0, JSON.stringify(errors, null, 2));
});
