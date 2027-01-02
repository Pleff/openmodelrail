import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  buildCompatibilityOverrideMap,
  checkDigitalCatalog,
  checkLayout,
  checkManufacturerCatalog,
  checkPrototypeCatalog,
  checkRailwayCatalog,
  checkTrackBacklog,
  checkTrackCatalog,
  checkTrackGeometry,
  checkVehicleCatalog,
  createAjv,
  resolveTrackCompatibility,
  validateDocumentSchema,
  validateRepository,
  type CompatibilityPairInfo,
  type TrackCatalogMeta,
  type ValidationIssue,
} from "../src/validate.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SPEC_DIR = path.join(REPO_ROOT, "spec", "v0.1");

test("all v0.1 JSON schemas compile cleanly", () => {
  const ajv = createAjv(SPEC_DIR);
  for (const name of [
    "common",
    "track-system",
    "compatibility",
    "track-backlog",
    "manufacturer-catalog",
    "railway-catalog",
    "prototype-catalog",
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
  assert.equal(summary.warnings.length, 0, JSON.stringify(summary.warnings.slice(0, 10), null, 2));
  const trackDir = path.join(REPO_ROOT, "data", "tracks");
  const trackDocs = fs.readdirSync(trackDir)
    .filter(file => file.endsWith(".omrail.json"))
    .map(file => JSON.parse(fs.readFileSync(path.join(trackDir, file), "utf8")));
  const systems = trackDocs.filter(doc => doc.kind === "track-system");
  const compatibility = trackDocs.filter(doc => doc.kind === "track-compatibility");
  const backlogs = trackDocs.filter(doc => doc.kind === "track-backlog");
  assert.ok(systems.length >= 11 && compatibility.length === 1 && backlogs.length >= 1);
  assert.equal(summary.trackCatalogs, systems.length);
  assert.equal(summary.trackItems, systems.reduce((total, doc) => total + doc.items.length, 0));
  assert.equal(summary.compatibilityFiles, compatibility.length);
  assert.equal(summary.trackBacklogFiles, backlogs.length);
  assert.equal(summary.trackBacklogItems, backlogs.reduce((total, doc) => total + doc.items.length, 0));
  assert.ok(summary.trackBacklogItems > 0);
  const catalogCount = (folder: string) => fs.readdirSync(path.join(REPO_ROOT, "data", folder))
    .filter(file => file.endsWith(".omrail.json")).length;
  assert.ok(summary.prototypeCatalogs >= 3 && summary.vehicleCatalogs >= 3);
  assert.equal(summary.prototypeCatalogs, catalogCount("prototypes"));
  assert.ok(summary.prototypeItems >= 89, `Expected >= 89 prototypes, got ${summary.prototypeItems}`);
  assert.equal(summary.vehicleCatalogs, catalogCount("vehicles"));
  assert.ok(summary.digitalCatalogs >= 15);
  assert.equal(summary.layouts, 2);
});

test("DQ-01: distinguish E 40.11 / BR 139 from E 40 / BR 140 on reviewed models", () => {
  const read = (file: string) => JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, "data", file + ".omrail.json"), "utf8")
  );
  const br139 = read("prototypes/rail-plus").prototypes.find((p: { id: string }) => p.id === "rail-plus:br-139");
  const br140 = read("prototypes/de-rail").prototypes.find((p: { id: string }) => p.id === "de-rail:br-140");
  assert.ok(br139.aliases.includes("E 40.11"));
  assert.ok(br140.aliases.includes("E 40"));
  assert.ok(!br140.aliases.includes("BR 139") && !br140.aliases.includes("E 40.11"));

  const reviewed: Record<string, Record<string, string>> = {
    "h0-maerklin": { "37407": "140 800-4" },
    "n-minitrix": {
      "16403": "140 169-4", "16404": "140 678-4", "16407": "140 024-1", "16961": "139 313-1"
    },
    "n-fleischmann": {
      "733004": "140 107-4", "733074": "140 107-4", "733102": "139 314-9", "733172": "139 314-9",
      "7560033": "139 558-1", "7570033": "139 558-1", "7560051": "140 047-2", "7570051": "140 047-2"
    }
  };
  for (const [catalog, numbers] of Object.entries(reviewed)) {
    const { articles, sources } = read("vehicles/" + catalog);
    for (const [id, number] of Object.entries(numbers)) {
      const article = articles.find((a: { article: string }) => a.article === id);
      const unit = article.units[0];
      assert.equal(unit.runningNumber, number, id);
      assert.equal(unit.prototypeRef, number.startsWith("139 ") ? br139.id : br140.id, id);
      for (const _field of ["runningNumber", "prototypeRef"]) {
        assert.ok(article.productUrl || article.manualUrl || sources[article.src]?.url, id);
      }
      if (id === "733074") assert.deepEqual(unit.eras, ["IV"]);
    }
  }
});

test("DQ-04: distinguish E 10 variants, renumbered 115s and the unrelated 112.1", () => {
  const expected: Record<string, number[]> = {
    "de-rail:br-110": [7560058, 7570058, 12111, 16109, 16106, 16105, 16107],
    "de-rail:e-10-12": [30391, 39126, 733809, 733879, 733810, 733890, 16100],
    "de-rail:e-10-rheingold-1962": [16102],
    "de-rail:br-112-1": [734508, 734578],
    "de-rail:br-110-3": [39128, 39125, 37019, 39127, 733811, 733881, 7560082, 7570082, 733605, 733675, 12110, 16268, 16108, 16267],
  };
  const remaining = new Map(Object.entries(expected).flatMap(([ref, ids]) =>
    ids.map(id => [String(id), ref] as const)
  ));
  assert.equal(remaining.size, 31);
  for (const name of ["n-minitrix", "n-fleischmann", "h0-maerklin"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", name + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      if (!remaining.has(a.article)) continue;
      const u = a.units[0];
      assert.equal(u.prototypeRef, remaining.get(a.article), a.id);
      assert.ok(u.runningNumber, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (u.runningNumber === "110 504-8") {
        assert.deepEqual(u.eras, ["V"]);
        assert.deepEqual(u.railwayRefs, ["railway:db-ag"]);
        assert.equal(u.vmaxKmh, 140);
      }
      if (a.article === "12111") assert.deepEqual(u.eras, ["VI"]);
      if (u.runningNumber.startsWith("115 ")) assert.equal(u.vmaxKmh, 140);
      remaining.delete(a.article);
    }
  }
  assert.deepEqual([...remaining.keys()], []);
});

test("DQ-05: keep 120 km/h DR 243 and 160 km/h 112.1 separate", () => {
  const read = (file: string) => JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, "data", file + ".omrail.json"), "utf8")
  );
  const { prototypes } = read("prototypes/de-rail");
  const slow = prototypes.find((p: { code: string }) => p.code === "br-143");
  const fast = prototypes.find((p: { code: string }) => p.code === "br-112-1");
  assert.equal(slow.vmaxKmh, 120);
  assert.equal(slow.powerKw, 3500);
  assert.ok(!slow.aliases.includes("BR 112.1") && !slow.aliases.includes("BR 114"));
  assert.equal(fast.vmaxKmh, 160);
  const reviewed: Record<string, string[]> = {
    "n-fleischmann": ["7560007", "7570007", "7560015", "7570015", "7560043", "7570043",
      "7560075", "7570075", "7560103", "7570103"],
    "n-minitrix": ["12364", "16431", "16433", "16435"],
  };
  for (const [catalog, ids] of Object.entries(reviewed)) {
    const { articles, sources } = read("vehicles/" + catalog);
    for (const id of ids) {
      const article = articles.find((a: { article: string }) => a.article === id);
      const u = article.units[0];
      for (const _field of ["runningNumber", "prototypeRef", "powered"]) {
        const url = article.productUrl || article.manualUrl || sources[article.src]?.url;
        assert.ok(url, id);
        if (article.productUrl) {
          assert.ok(article.productUrl.includes(id), id);
        }
      }
      const is112 = id === "7560043" || id === "7570043";
      assert.equal(u.prototypeRef, is112 ? fast.id : slow.id, id);
      if (is112) assert.equal(u.runningNumber, "112 172-2");
      else assert.match(u.runningNumber, /^(143|243) \d{3}-\d$/);
    }
  }
});

test("DQ-09: distinguish Ludmilla, CTHS rebuild, V 320 and V 300 by number and period", () => {
  const reviewed = new Map<string, [string, string, number?]>([
    ["n-minitrix:12595", ["232 284-0", "br-132"]],
    ["n-minitrix:16231", ["232 002-8", "cths-232-002", 2]],
    ["n-minitrix:16232", ["132 478-9", "br-132"]],
    ["n-minitrix:16233", ["232 600-7", "br-132", 16]],
    ["n-minitrix:16234", ["132 372-4", "br-132", 21]],
    ["n-minitrix:16235", ["232 357-4", "br-132", 24]],
    ["n-minitrix:16771", ["230 001-0", "v-300"]],
    ["h0-maerklin:36435", ["232 241-0", "br-132", 16]],
    ["h0-maerklin:36436", ["132 457-3", "br-132"]],
    ["h0-maerklin:36438", ["232 202-6", "br-132", 16]],
    ["h0-maerklin:39321", ["320 001-1", "v-320-wiebe"]],
    ["h0-maerklin:39322", ["232 001-8", "v-320", 28]],
  ]);
  for (const catalog of ["h0-maerklin", "n-minitrix"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const expected = reviewed.get(a.id);
      if (!expected) continue;
      const [number, code, functionCount] = expected;
      const u = a.units[0];
      assert.equal(u.prototypeRef, "de-rail:" + code, a.id);
      assert.equal(u.runningNumber, number, a.id);
      assert.equal(u.powered, true, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (functionCount) {
        const keys = u.digital.functions;
        assert.equal(keys.length, functionCount, a.id);
        assert.deepEqual(keys.map((f: { key: number }) => f.key),
          a.article === "16231" ? [0, 4] : Array.from({ length: functionCount }, (_, i) => i), a.id);
        assert.equal(keys.find((f: { key: number }) => f.key === 4).role, "DIRECT_CONTROL", a.id);
        assert.ok(a.manualUrl || a.productUrl || sources[a.src]?.url, a.id);
      }
      if (a.article === "16233") {
        assert.deepEqual(u.railwayRefs, ["railway:db-ag"]);
        assert.ok(u.digital.protocols.includes("mfx"));
        assert.equal(u.digital.functions[9].label, "Schaffnerpfiff");
        assert.equal(u.digital.functions[9].role, "CONDUCTOR_WHISTLE");
      }
      if (a.article === "16231") assert.equal(u.digital.decoder, "INSTALLED");
      if (a.article === "12595") {
        assert.deepEqual(u.eras, ["V"]);
        assert.equal(u.digital.interface, "NEM651");
      }
      if (a.article === "16771") assert.equal(u.vmaxKmh, 140);
      reviewed.delete(a.id);
    }
  }
  assert.deepEqual([...reviewed.keys()], []);
});

test("DQ-08: distinguish E 94 production groups and ÖBB 1020 rebuilds", () => {
  const reviewed = new Map<string, [string, string]>([
    ["h0-maerklin:39990", ["194 050-1", "de-rail:e-94"]],
    ["h0-maerklin:39991", ["254 106-8", "de-rail:e-94"]],
    ["h0-maerklin:39992", ["1020.27", "de-rail:e-94"]],
    ["h0-maerklin:39993", ["E 94 026", "de-rail:e-94"]],
    ["h0-maerklin:39994", ["194 178-0", "de-rail:e-94-aeg"]],
    ["n-fleischmann:739416", ["254 059-9", "de-rail:e-94"]],
    ["n-fleischmann:739417", ["1020.17", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:739418", ["E 94 044", "de-rail:e-94"]],
    ["n-fleischmann:739419", ["194 054-3", "de-rail:e-94"]],
    ["n-fleischmann:739420", ["1020 016-0", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:739421", ["194 178-0", "de-rail:e-94-aeg"]],
    ["n-fleischmann:739422", ["1020.027-7", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:739476", ["254 059-9", "de-rail:e-94"]],
    ["n-fleischmann:739477", ["1020.17", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:739478", ["E 94 044", "de-rail:e-94"]],
    ["n-fleischmann:739489", ["194 054-3", "de-rail:e-94"]],
    ["n-fleischmann:739490", ["1020 016-0", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:739491", ["194 178-0", "de-rail:e-94-aeg"]],
    ["n-fleischmann:739492", ["1020.027-7", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:7560004", ["254 017-7", "de-rail:e-94"]],
    ["n-fleischmann:7560005", ["E 94 282", "de-rail:e-94-ssw"]],
    ["n-fleischmann:7560069", ["1020 012-9", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:7560071", ["E 94 003", "de-rail:e-94"]],
    ["n-fleischmann:7570004", ["254 017-7", "de-rail:e-94"]],
    ["n-fleischmann:7570005", ["E 94 282", "de-rail:e-94-ssw"]],
    ["n-fleischmann:7570069", ["1020 012-9", "ch-at-rail:rh-1020-hg"]],
    ["n-fleischmann:7570071", ["E 94 003", "de-rail:e-94"]],
  ]);
  for (const catalog of ["h0-maerklin", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const expected = reviewed.get(a.id);
      if (!expected) continue;
      const u = a.units[0];
      assert.deepEqual([u.runningNumber, u.prototypeRef], expected, a.id);
      assert.equal(u.traction, "ELECTRIC", a.id);
      assert.equal(u.powered, true, a.id);
      const fields = ["runningNumber", "prototypeRef", "powered"];
      if (catalog === "n-fleischmann") {
        assert.equal(u.digital.interface, "NEM651", a.id);
        fields.push("digital.interface");
      }
      if (a.article === "739489") assert.equal(u.digital.sound, "INSTALLED");
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      reviewed.delete(a.id);
    }
  }
  assert.deepEqual([...reviewed.keys()], []);
});

test("DQ-07: distinguish DB V 200 variants, DR 120, FER rebuild and fictional DBG livery", () => {
  const read = (file: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", file + ".omrail.json"), "utf8"));
  const prototypes = read("prototypes/de-rail").prototypes;
  const series = prototypes.find((p: { code: string }) => p.code === "v-200");
  assert.ok(!series.aliases.includes("BR 221"));
  const models = new Map<string, { number: string, code?: string }>();
  const reviewed: [string, string, string | undefined][] = [
    ["n-minitrix:12321", "221 123-3", "br-221"],
    ["n-minitrix:12337", "D 220.011", "d-220-fer"],
    ["n-minitrix:16201", "V 200 116", "br-221"],
    ["n-minitrix:16202", "221 134-0", "br-221"],
    ["n-minitrix:16222", "220 012-9", "v-200"],
    ["n-minitrix:16223", "220 085-5", "v-200"],
    ["n-minitrix:16225", "V 200 002", "v-200-vorserie"],
    ["n-minitrix:16226", "220 004-6", "v-200-vorserie"],
    ["n-minitrix:16227", "V 200 037", "v-200"],
    ["h0-maerklin:37809", "92 80 1 220 230-7", undefined],
    ["h0-maerklin:37824", "221 120-9", "br-221"],
    ["h0-maerklin:37825", "221 126-6", "br-221"],
    ["h0-maerklin:39201", "220 274", "br-120-dr"],
    ["n-fleischmann:725009", "221 103-5", "br-221"],
    ["n-fleischmann:725079", "221 103-5", "br-221"],
    ["n-fleischmann:7360007", "V 200 126", "br-221"],
    ["n-fleischmann:7370007", "V 200 126", "br-221"],
  ];
  for (const [id, number, code] of reviewed) models.set(id, { number, code });
  for (const catalog of ["h0-maerklin", "n-fleischmann", "n-minitrix"]) {
    const { articles, sources } = read("vehicles/" + catalog);
    for (const a of articles) {
      const expected = models.get(a.id);
      if (!expected) continue;
      const u = a.units[0];
      assert.equal(u.prototypeRef, expected.code && "de-rail:" + expected.code, a.id);
      assert.equal(u.runningNumber, expected.number, a.id);
      assert.equal(u.powered, true, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (a.article === "12337") {
        assert.deepEqual(u.railwayRefs, ["railway:fer"]);
        assert.equal(u.digital.interface, "mTc14");
      }
      if (a.article === "16202") assert.deepEqual(u.railwayRefs, ["railway:rts"]);
      models.delete(a.id);
    }
  }
  assert.deepEqual([...models.keys()], []);
});

test("DQ-06: keep DB V 100 variants and DR diesel classes separate", () => {
  const reviewed: Record<string, Record<string, string>> = {
    "v-100": {
      "38100": "211 140-9", "721210": "211 236-5", "721280": "211 236-5",
      "7360024": "211 319-9", "7370024": "211 319-9", "721213": "V 100.53",
      "721283": "V 100.53", "16125": "V 100 1365", "16123": "211 293-6"
    },
    "br-212": {
      "37176": "V 100 2209", "7360016": "V 100 2027", "7370016": "V 100 2027",
      "7360041": "212 176-2", "7370041": "212 176-2", "7360044": "212 053-3",
      "7370044": "212 053-3", "721211": "212 055-8", "721281": "212 055-8",
      "723008": "212 294-3", "723088": "212 294-3", "16124": "V 100 2027",
      "12339": "212 105-1", "16126": "212 372-7"
    },
    "br-213": {
      "16131": "213 336-1"
    },
    "br-110-dr": {
      "7360046": "110 613-7", "7370046": "110 613-7"
    },
    "br-112-dr": {
      "721016": "112 303-3", "721086": "112 303-3", "7360006": "112 311-6",
      "7370006": "112 311-6", "7360018": "112 278-7", "7370018": "112 278-7"
    },
  };
  const expected = new Map(Object.entries(reviewed).flatMap(([code, articles]) =>
    Object.entries(articles).map(([id, number]) => [id, { number, ref: "de-rail:" + code }] as const)
  ));
  assert.equal(expected.size, 32);
  for (const name of ["h0-maerklin", "n-fleischmann", "n-minitrix"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", name + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const row = expected.get(a.article);
      if (!row) continue;
      const u = a.units[0];
      assert.equal(u.traction, "DIESEL", a.id);
      assert.equal(u.prototypeRef, row.ref, a.id);
      assert.equal(u.runningNumber, row.number, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (["721086", "721280", "721281", "721283"].includes(a.article)) {
        assert.equal(u.digital.sound, "INSTALLED", a.id);
      }
      expected.delete(a.article);
    }
    if (name === "n-fleischmann") {
      const snow = articles.find((a: { article: string }) => a.article === "7370040");
      assert.match(snow.name, /Beilhack/);
      assert.equal(snow.units[0].category, "MAINTENANCE");
      assert.equal(snow.units[0].lengthMm, 104);
      assert.notEqual(snow.units[0].prototypeRef, "de-rail:v-100");
      assert.notEqual(snow.units[0].prototypeRef, "de-rail:br-212");
    }
  }
  assert.deepEqual([...expected.keys()], []);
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
            id: "p0",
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
          units: [{ kind: "LOCO", lengthMm: 100, eras: ["IX"] }],
        },
      ],
    },
    "bad-era.omrail.json"
  );
  assert.ok(errs.length > 0);
});

test("supports multi-era and multi-railway models and rejects empty or duplicate lists", () => {
  const ajv = createAjv(SPEC_DIR);
  const base = {
    omrail: "0.1.0",
    kind: "vehicle-catalog",
    id: "test",
    name: "Test",
    lang: "en",
    scale: "H0",
    scaleRatio: 87,
    sources: { s1: { type: "ASSUMED", title: "Test" } },
  };
  const okErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:1",
          article: "1",
          name: "Leasing Vectron",
          src: "s1",
          units: [{ kind: "LOCO", lengthMm: 218, eras: ["V", "VI"], railwayRefs: ["railway:mrce", "railway:sbb-cargo"] }],
        },
      ],
    },
    "multi-ok.omrail.json"
  );
  assert.equal(okErrs.length, 0);

  const dupErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:2",
          article: "2",
          name: "Dup Era Loco",
          src: "s1",
          units: [{ kind: "LOCO", lengthMm: 218, eras: ["IV", "IV"] }],
        },
      ],
    },
    "dup-era.omrail.json"
  );
  assert.ok(dupErrs.length > 0);

  const emptyErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:3",
          article: "3",
          name: "Empty Era Loco",
          src: "s1",
          units: [{ kind: "LOCO", lengthMm: 218, eras: [] }],
        },
      ],
    },
    "empty-era.omrail.json"
  );
  assert.ok(emptyErrs.length > 0);
});

test("validates structured lightingSpec and rejects empty lighting or legacy lights string", () => {
  const ajv = createAjv(SPEC_DIR);
  const base = {
    omrail: "0.1.0",
    kind: "vehicle-catalog",
    id: "test",
    name: "Test",
    lang: "en",
    scale: "N",
    scaleRatio: 160,
    sources: { s1: { type: "ASSUMED", title: "Test" } },
  };
  const okErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:1",
          article: "1",
          name: "Lit Loco",
          src: "s1",
          productUrl: "https://example.org/products/1",
          units: [
            {
              kind: "LOCO",
              lengthMm: 100,
              lighting: {
                technology: "LED",
                headlights: "TRIPLE",
                rearLights: "DUAL_RED",
                directional: true,
                cab: "INSTALLED",
                interior: "INSTALLED",
                features: ["HIGH_BEAM", "ENGINE_ROOM"],
              },
            },
          ],
        },
      ],
    },
    "lighting-ok.omrail.json"
  );
  assert.equal(okErrs.length, 0);

  const emptyLightingErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:2",
          article: "2",
          name: "Empty Lighting",
          src: "s1",
          units: [{ kind: "LOCO", lengthMm: 100, lighting: {} }],
        },
      ],
    },
    "lighting-empty.omrail.json"
  );
  assert.ok(emptyLightingErrs.length > 0);

  const legacyLightsErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:3",
          article: "3",
          name: "Legacy Lights String",
          src: "s1",
          units: [{ kind: "LOCO", lengthMm: 100, lights: "LED" }],
        },
      ],
    },
    "lighting-legacy.omrail.json"
  );
  assert.ok(legacyLightsErrs.length > 0);
});

test("validates unified equipmentState enum across decoder, sound, interior, and cab", () => {
  const ajv = createAjv(SPEC_DIR);
  const base = {
    omrail: "0.1.0",
    kind: "vehicle-catalog",
    id: "test",
    name: "Test",
    lang: "en",
    scale: "N",
    scaleRatio: 160,
    sources: { s1: { type: "ASSUMED", title: "Test" } },
  };
  for (const val of ["NONE", "PREPARED", "INSTALLED"]) {
    const errs = validateDocumentSchema(
      ajv,
      {
        ...base,
        articles: [
          {
            id: `test:${val.toLowerCase()}`,
            article: val,
            name: `Equip ${val}`,
            src: "s1",
            units: [
              {
                kind: "LOCO",
                lengthMm: 100,
                lighting: { cab: val, interior: val },
                digital: { decoder: val, sound: val },
              },
            ],
          },
        ],
      },
      `equip-${val}.omrail.json`
    );
    assert.equal(errs.length, 0);
  }
  const legacyCases = [
    { name: "builtin-decoder", digital: { decoder: "BUILTIN" } },
    { name: "interface-decoder", digital: { decoder: "INTERFACE" } },
    { name: "builtin-sound", digital: { sound: "BUILTIN" } },
    { name: "bool-sound", digital: { decoder: "INSTALLED", sound: true } },
    { name: "bool-cab", lighting: { cab: true } },
  ];
  for (const tc of legacyCases) {
    const errs = validateDocumentSchema(
      ajv,
      {
        ...base,
        articles: [
          {
            id: `test:${tc.name}`,
            article: tc.name,
            name: tc.name,
            src: "s1",
            units: [{ kind: "LOCO", lengthMm: 100, ...("digital" in tc ? { digital: tc.digital } : {}), ...("lighting" in tc ? { lighting: tc.lighting } : {}) }],
          },
        ],
      },
      `${tc.name}.omrail.json`
    );
    assert.ok(errs.length > 0, `Expected schema rejection for ${tc.name}`);
  }
});

test("rejects broken trackId in layout digital block", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkLayout(
    {
      tracks: [{ id: "t1", trackRef: "n-minitrix:14904" }],
      digital: {
        blocks: [{ id: "blk1", trackIds: ["t-missing"], name: "Ghost Block" }],
      },
    },
    "layout.omrail.json",
    new Set(["n-minitrix:14904"]),
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("unknown trackId 't-missing'")));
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
            id: "p0",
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

test("rejects legacy prov/docs and invalid productUrl/manualUrl in vehicle catalog", () => {
  const ajv = createAjv(SPEC_DIR);
  const base = {
    $schema: "https://openmodelrail.org/schema/v0.1/vehicle-catalog.schema.json",
    omrail: "0.1.0",
    kind: "vehicle-catalog",
    id: "test",
    name: "Test",
    lang: "en",
    scale: "N",
    scaleRatio: 160,
    sources: { known: { type: "MANUFACTURER", title: "Catalog" } },
  };
  const legacyErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:1",
          article: "1",
          name: "Legacy Prov",
          src: "known",
          units: [{ kind: "LOCO", lengthMm: 100 }],
          prov: { "units[0].lengthMm": "known" },
        },
      ],
    },
    "veh.omrail.json"
  );
  assert.ok(legacyErrs.length > 0, "expected legacy prov to be rejected by schema");
  const badUrlErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:1",
          article: "1",
          name: "Bad URL",
          src: "known",
          productUrl: "ftp://example.org/1",
          units: [{ kind: "LOCO", lengthMm: 100 }],
        },
      ],
    },
    "veh.omrail.json"
  );
  assert.ok(badUrlErrs.length > 0, "expected non-HTTP productUrl to be rejected by schema");
  const okErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      articles: [
        {
          id: "test:1",
          article: "1",
          name: "Valid URLs",
          src: "known",
          productUrl: "https://example.org/products/1",
          manualUrl: "https://example.org/manuals/1.pdf",
          units: [{ kind: "LOCO", lengthMm: 100 }],
        },
      ],
    },
    "veh.omrail.json"
  );
  assert.deepEqual(okErrs, []);
});

test("rejects unresolved vehicle id and unknown blockId in layout schedule", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkLayout(
    {
      tracks: [{ id: "t1", trackRef: "n-minitrix:14904" }],
      digital: { blocks: [{ id: "blk1", trackIds: ["t1"] }] },
      trains: [
        {
          id: "z1",
          vehicles: [{ ref: "n-minitrix:99999" }],
          schedule: { mode: "STOP", stops: [{ blockId: "blk-missing" }] },
        },
      ],
    },
    "layout.omrail.json",
    new Set(["n-minitrix:14904"]),
    errs,
    new Set(["n-minitrix:12264"])
  );
  assert.ok(errs.some((e) => e.message.includes("unresolved vehicle id 'n-minitrix:99999'")));
  assert.ok(errs.some((e) => e.message.includes("unknown blockId 'blk-missing'")));
});

test("rejects path lengthMm mismatch against segments", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkTrackGeometry(
    {
      id: "test:bad-len",
      article: "bad-len",
      kind: "STRAIGHT",
      geometry: {
        ports: [
          { id: "a", x: 0, y: 0, headingDeg: 180 },
          { id: "b", x: 100, y: 0, headingDeg: 0 },
        ],
        paths: [
          {
            id: "p0",
            from: "a",
            to: "b",
            lengthMm: 95,
            segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }],
          },
        ],
      },
    },
    "track.omrail.json",
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("lengthMm 95 differs from segment sum 100.000 mm")));
});

test("rejects id mismatch against catalog:article", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkVehicleCatalog(
    {
      id: "my-cat",
      sources: { known: { type: "ASSUMED", title: "Test" } },
      articles: [{ id: "wrong:1", article: "1", src: "known", units: [{ kind: "CAR", lengthMm: 50 }] }],
    },
    "veh.omrail.json",
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("expected id 'my-cat:1'")));
});

test("rejects group and bare mirrorRef on track items, and checks mirrorRef symmetry", () => {
  const ajv = createAjv(SPEC_DIR);
  const geom = {
    ports: [
      { id: "a", x: 0, y: 0, headingDeg: 180 },
      { id: "b", x: 100, y: 0, headingDeg: 0 },
    ],
    paths: [{ id: "main", from: "a", to: "b", lengthMm: 100, segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] }],
  };
  const base = {
    omrail: "0.1.0",
    kind: "track-system",
    id: "n-test",
    name: "Test",
    lang: "en",
    scale: "N",
    scaleRatio: 160,
    gaugeMm: 9,
  };
  const groupErrs = validateDocumentSchema(
    ajv,
    { ...base, items: [{ id: "n-test:1", article: "1", name: "T1", kind: "STRAIGHT", group: "Gerade", geometry: geom }] },
    "bad-group.omrail.json"
  );
  assert.ok(groupErrs.length > 0);

  const bareMirrorErrs = validateDocumentSchema(
    ajv,
    { ...base, items: [{ id: "n-test:1", article: "1", name: "T1", kind: "TURNOUT", mirrorRef: "2", geometry: geom }] },
    "bare-mirror.omrail.json"
  );
  assert.ok(bareMirrorErrs.length > 0);

  const okErrs = validateDocumentSchema(
    ajv,
    {
      ...base,
      items: [
        { id: "n-test:1", article: "1", name: "WL", kind: "TURNOUT", mirrorRef: "n-test:2", geometry: geom },
        { id: "n-test:2", article: "2", name: "WR", kind: "TURNOUT", mirrorRef: "n-test:1", geometry: geom },
      ],
    },
    "ok-mirror.omrail.json"
  );
  assert.equal(okErrs.length, 0);

  const semErrs: Array<{ file: string; message: string }> = [];
  checkTrackCatalog(
    {
      id: "n-test",
      items: [
        { id: "n-test:1", article: "1", kind: "TURNOUT", mirrorRef: "n-test:2", geometry: geom },
        { id: "n-test:2", article: "2", kind: "TURNOUT", mirrorRef: "n-test:3", geometry: geom },
      ],
    },
    "asym-mirror.omrail.json",
    semErrs
  );
  assert.ok(semErrs.some((e) => e.message.includes("asymmetric mirrorRef")));
  assert.ok(semErrs.some((e) => e.message.includes("mirrorRef 'n-test:3' not found")));
});

test("validates cleaned electric spec and rejects hand on non-branching track kinds", () => {
  const ajv = createAjv(SPEC_DIR);
  const geom = {
    ports: [
      { id: "a", x: 0, y: 0, headingDeg: 180 },
      { id: "b", x: 100, y: 0, headingDeg: 0 },
    ],
    paths: [{ id: "main", from: "a", to: "b", lengthMm: 100, segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] }],
  };
  const base = {
    omrail: "0.1.0",
    kind: "track-system",
    id: "n-test",
    name: "Test",
    lang: "en",
    scale: "N",
    scaleRatio: 160,
    gaugeMm: 9,
  };
  assert.equal(
    validateDocumentSchema(
      ajv,
      {
        ...base,
        items: [
          {
            id: "n-test:1",
            article: "1",
            name: "T1",
            kind: "TURNOUT",
            geometry: geom,
            electric: { frogType: "POLARIZED", drive: "INSTALLED", driveAddresses: 1, function: "FEEDER" },
          },
        ],
      },
      "ok-electric.omrail.json"
    ).length,
    0
  );
  for (const [label, electric] of [
    ["driveIncluded", { driveIncluded: true }],
    ["functionSymbol", { functionSymbol: "FEEDER" }],
    ["powerRouting", { powerRouting: true }],
    ["frogType-none", { frogType: "NONE" }],
  ] as const) {
    assert.ok(
      validateDocumentSchema(
        ajv,
        { ...base, items: [{ id: "n-test:1", article: "1", name: "T1", kind: "TURNOUT", geometry: geom, electric }] },
        `${label}.omrail.json`
      ).length > 0,
      `Expected schema rejection for ${label}`
    );
  }
  const handErrs: Array<{ file: string; message: string }> = [];
  checkTrackCatalog(
    {
      id: "n-test",
      items: [
        { id: "n-test:1", article: "1", kind: "STRAIGHT", hand: "LEFT", geometry: geom },
        { id: "n-test:2", article: "2", kind: "CURVE", hand: "RIGHT", geometry: geom },
      ],
    },
    "bad-hand.omrail.json",
    handErrs
  );
  assert.ok(handErrs.some((e) => e.message.includes("not valid on track kind 'STRAIGHT'")));
  assert.ok(handErrs.some((e) => e.message.includes("not valid on track kind 'CURVE'")));
});

test("validates cubic bezier track geometry and rejects drift or length mismatch", () => {
  const okErrs: Array<{ file: string; message: string }> = [];
  checkTrackGeometry(
    {
      id: "custom:flex-bezier",
      article: "flex-bezier",
      kind: "OTHER",
      geometry: {
        ports: [
          { id: "a", x: 0, y: 0, headingDeg: 180 },
          { id: "b", x: 100, y: 20, headingDeg: 0 },
        ],
        paths: [
          {
            id: "p0",
            from: "a",
            to: "b",
            lengthMm: 102.39,
            segments: [
              {
                type: "bezier",
                p0: { x: 0, y: 0 },
                p1: { x: 35, y: 0 },
                p2: { x: 65, y: 20 },
                p3: { x: 100, y: 20 },
              },
            ],
          },
        ],
      },
    },
    "bezier.omrail.json",
    okErrs
  );
  assert.equal(okErrs.length, 0, JSON.stringify(okErrs));

  const badErrs: Array<{ file: string; message: string }> = [];
  checkTrackGeometry(
    {
      id: "custom:flex-bezier-bad",
      article: "flex-bezier-bad",
      kind: "OTHER",
      geometry: {
        ports: [
          { id: "a", x: 0, y: 0, headingDeg: 180 },
          { id: "b", x: 100, y: 20, headingDeg: 0 },
        ],
        paths: [
          {
            id: "p0",
            from: "a",
            to: "b",
            lengthMm: 95,
            segments: [
              {
                type: "bezier",
                p0: { x: 0, y: 0 },
                p1: { x: 35, y: 0 },
                p2: { x: 65, y: 20 },
                p3: { x: 103, y: 20 },
              },
            ],
          },
        ],
      },
    },
    "bezier-bad.omrail.json",
    badErrs
  );
  assert.ok(badErrs.some((e) => e.message.includes("end drift 3.000 mm")));
  assert.ok(badErrs.some((e) => e.message.includes("differs from segment sum")));
});

test("rejects duplicate guid, unknown levelId, and unknown heightPoints trackId in layout", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkLayout(
    {
      levels: [{ id: "L0", name: "Base", heightMm: 0 }],
      tracks: [
        { id: "t1", guid: "g-1", levelId: "L0", trackRef: "n-minitrix:14904" },
        { id: "t2", guid: "g-1", levelId: "L99", trackRef: "n-minitrix:14904" },
      ],
      heightPoints: [{ trackId: "t-missing", heightMm: 10 }],
    },
    "layout.omrail.json",
    new Set(["n-minitrix:14904"]),
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("duplicate guid 'g-1'")));
  assert.ok(errs.some((e) => e.message.includes("unknown levelId 'L99'")));
  assert.ok(errs.some((e) => e.message.includes("heightPoints[0]: unknown trackId 't-missing'")));
});

test("rejects duplicate group id and unknown trackId in layout groups", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkLayout(
    {
      tracks: [{ id: "t1", trackRef: "n-minitrix:14904" }],
      groups: [
        { id: "gr1", name: "Main", trackIds: ["t1", "t-missing"] },
        { id: "gr1", name: "Dup", trackIds: ["t1"] },
      ],
    },
    "layout.omrail.json",
    new Set(["n-minitrix:14904"]),
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("unknown trackId 't-missing'")));
  assert.ok(errs.some((e) => e.message.includes("duplicate group id 'gr1'")));
});

test("rejects mismatched heightGrid size and duplicate scenery IDs", () => {
  const errs: Array<{ file: string; message: string }> = [];
  checkLayout(
    {
      tracks: [{ id: "t1", trackRef: "n-minitrix:14904" }],
      scenery: {
        terrain: { heightGrid: { cols: 3, rows: 2, heightsMm: [0, 1, 2, 3] } },
        buildings: [{ id: "b1" }, { id: "b1" }],
        roads: [{ id: "r1" }, { id: "r1" }],
        areas: [{ id: "a1" }, { id: "a1" }],
      },
    },
    "layout.omrail.json",
    new Set(["n-minitrix:14904"]),
    errs
  );
  assert.ok(errs.some((e) => e.message.includes("expected 6 heightsMm entries (3x2), got 4")));
  assert.ok(errs.some((e) => e.message.includes("scenery.buildings[1]: duplicate id 'b1'")));
  assert.ok(errs.some((e) => e.message.includes("scenery.roads[1]: duplicate id 'r1'")));
  assert.ok(errs.some((e) => e.message.includes("scenery.areas[1]: duplicate id 'a1'")));
});

test("validates prototype-catalog invariants and unresolved vehicle prototypeRef", () => {
  const protoErrs: Array<{ file: string; message: string }> = [];
  checkPrototypeCatalog(
    {
      id: "de-rail",
      sources: { s1: { type: "OTHER", title: "Ref" } },
      prototypes: [
        { id: "wrong:br-103", code: "br-103", builtFrom: 1975, builtTo: 1970, src: "missing" },
      ],
    },
    "proto.omrail.json",
    protoErrs
  );
  assert.ok(protoErrs.some((e) => e.message.includes("expected id 'de-rail:br-103'")));
  assert.ok(protoErrs.some((e) => e.message.includes("unknown source key 'missing'")));
  assert.ok(protoErrs.some((e) => e.message.includes("builtFrom (1975) > builtTo (1970)")));

  const vehErrs: Array<{ file: string; message: string }> = [];
  checkVehicleCatalog(
    {
      id: "test-cat",
      sources: { s1: { type: "ASSUMED", title: "Test" } },
      articles: [
        {
          id: "test-cat:1",
          article: "1",
          src: "s1",
          prototypeRef: "de-rail:missing-article",
          units: [{ kind: "LOCO", lengthMm: 100, prototypeRef: "de-rail:missing-unit" }],
        },
      ],
    },
    "veh.omrail.json",
    vehErrs,
    new Set(["de-rail:br-103"])
  );
  assert.ok(vehErrs.some((e) => e.message.includes("unresolved prototypeRef 'de-rail:missing-article'")));
  assert.ok(vehErrs.some((e) => e.message.includes("unresolved prototypeRef 'de-rail:missing-unit'")));
});

test("validates appearance spans, steam rules, and livery schema", () => {
  const ajv = createAjv(SPEC_DIR);
  const validDoc = {
    omrail: "0.1.0",
    kind: "prototype-catalog",
    id: "app-test",
    name: "Appearance Test",
    lang: "en",
    prototypes: [
      {
        id: "app-test:br-01",
        code: "br-01",
        class: "BR 01",
        name: "Express steam loco",
        kind: "LOCO",
        category: "EXPRESS",
        traction: "STEAM",
        axleFormula: "2'C1' h2",
        lengthMm: 23940,
        appearance: {
          bodyStyle: "STEAM_TENDER",
          widthMm: 3060,
          heightMm: 4550,
          steam: {
            boilerDiameterMm: 1900,
            boilerCenterHeightMm: 3100,
            windDeflectors: "WAGNER",
            domes: 3,
            tenderStyle: "BOX",
            locoFraction: 0.62,
          },
          wheels: [{ pos: 0.25, diameterMm: 2000, spokes: true, driven: true }],
        },
        livery: {
          body: "#1e2024",
          roof: "#14161a",
          chassis: "#9f221f",
          wheels: "#b02621",
          label: "RAL 9005/3002",
        },
      },
    ],
  };
  assert.equal(validateDocumentSchema(ajv, validDoc, "valid.omrail.json").length, 0);
  const validErrs: Array<{ file: string; message: string }> = [];
  checkPrototypeCatalog(validDoc, "valid.omrail.json", validErrs);
  assert.equal(validErrs.length, 0);

  const badErrs: Array<{ file: string; message: string }> = [];
  checkPrototypeCatalog(
    {
      id: "app-test",
      prototypes: [
        {
          id: "app-test:t1",
          code: "t1",
          appearance: {
            bodyStyle: "STEAM_TANK",
            windows: [[0.5, 0.3]],
            louvres: [[0.4, 0.4]],
            bogies: [[0.8, 0.2]],
            steam: { tenderStyle: "BOX" },
          },
        },
        {
          id: "app-test:t2",
          code: "t2",
          appearance: {
            bodyStyle: "STEAM_TENDER",
            steam: { locoFraction: 1.0 },
          },
        },
      ],
    },
    "bad.omrail.json",
    badErrs
  );
  assert.ok(badErrs.some((e) => e.message.includes("appearance.windows[0]")));
  assert.ok(badErrs.some((e) => e.message.includes("appearance.louvres[0]")));
  assert.ok(badErrs.some((e) => e.message.includes("appearance.bogies[0]")));
  assert.ok(badErrs.some((e) => e.message.includes("tenderStyle must be 'NONE' for STEAM_TANK")));
  assert.ok(badErrs.some((e) => e.message.includes("locoFraction must be < 1 for STEAM_TENDER")));
});

test("enforces v0.2 design review rules (pathId, stateId, profiles, catalogRefs, ports, sections, block warnings)", () => {
  const geomErrs: Array<{ file: string; message: string; code?: string }> = [];
  checkTrackGeometry(
    {
      id: "t:sw",
      article: "sw",
      kind: "TURNOUT",
      geometry: {
        ports: [
          { id: "a", x: 0, y: 0, headingDeg: 180 },
          { id: "b", x: 100, y: 0, headingDeg: 0 },
        ],
        paths: [
          { id: "main", from: "a", to: "b", lengthMm: 100, segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
          { id: "main", from: "a", to: "b", lengthMm: 100, segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
        ],
        states: [{ id: "straight", activePaths: ["missing-path"] }],
      },
    },
    "sw.omrail.json",
    geomErrs
  );
  assert.ok(geomErrs.some((e) => e.code === "E_DUPLICATE_PATH_ID"));
  assert.ok(geomErrs.some((e) => e.code === "E_UNKNOWN_PATH_ID"));

  const turnoutItem = {
    id: "cat:sw1",
    article: "sw1",
    kind: "TURNOUT",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 100, y: 0, headingDeg: 0 },
        { id: "c", x: 100, y: -20, headingDeg: -15 },
      ],
      paths: [
        { id: "main", from: "a", to: "b", lengthMm: 100, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
        { id: "branch", from: "a", to: "c", lengthMm: 101.98, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: -20 } }] },
      ],
      states: [
        { id: "straight", activePaths: ["main"] },
        { id: "diverging", activePaths: ["branch"] },
      ],
    },
  };

  const errs: Array<{ file: string; message: string; code?: string }> = [];
  const warns: Array<{ file: string; message: string; code?: string }> = [];
  checkLayout(
    {
      profiles: { required: ["digital"] },
      catalogRefs: [
        { id: "cat", revision: "2026.01.1" },
        { id: "cat", revision: "2026.01.1" },
      ],
      tracks: [
        { id: "t1", trackRef: "cat:sw1", pose: { x: 0, y: 0, headingDeg: 0 }, portHeightsMm: { b: 0 } },
        { id: "t2", trackRef: "cat:sw1", pose: { x: 105, y: 0, headingDeg: 0 }, portHeightsMm: { a: 3 } },
      ],
      connections: [
        { a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } },
        { a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "c" } },
      ],
      heightPoints: [{ trackId: "t1", pathId: "main", offsetMm: 120, heightMm: 5 }],
      digital: {
        blocks: [
          { id: "b1", trackIds: ["t1"], feedbackAddress: 1 },
          { id: "b2", trackIds: ["t1"], feedbackAddress: 2 },
          { id: "b3", sections: [{ trackId: "t1", pathId: "main", fromMm: 60, toMm: 40 }] },
        ],
        routes: [
          {
            id: "r1",
            from: { trackId: "t1", port: "a" },
            to: { trackId: "t1", port: "b" },
            settings: [{ trackId: "t1", stateId: "straight", pathId: "branch" }],
          },
        ],
      },
      trains: [{ id: "z1", vehicles: [] }],
    },
    "layout-v02.omrail.json",
    new Set(["cat:sw1"]),
    errs,
    undefined,
    new Map([["cat:sw1", turnoutItem]]),
    new Map([["cat", "2026.12.1"]]),
    warns
  );
  assert.ok(errs.some((e) => e.code === "E_MISSING_TOPOLOGY_PROFILE"));
  assert.ok(errs.some((e) => e.code === "E_UNDECLARED_PROFILE" && e.message.includes("rolling-stock")));
  assert.ok(errs.some((e) => e.code === "E_DUPLICATE_CATALOG_REF"));
  assert.ok(errs.some((e) => e.code === "E_CATALOG_REVISION_MISMATCH"));
  assert.ok(errs.some((e) => e.code === "E_PORT_REUSED"));
  assert.ok(errs.some((e) => e.code === "E_PORT_HEIGHT_MISMATCH"));
  assert.ok(errs.some((e) => e.code === "E_OFFSET_OUT_OF_RANGE"));
  assert.ok(errs.some((e) => e.code === "E_INVALID_SECTION_RANGE"));
  assert.ok(errs.some((e) => e.code === "E_PATH_NOT_ACTIVE_IN_STATE"));
  assert.ok(warns.some((w) => w.code === "W_PORT_POSITION_DRIFT"));
  assert.ok(warns.some((w) => w.code === "W_DUPLICATE_BLOCK_TRACKS"));
});

test("all json omrail-example blocks in docs/v0.1/*.md pass schema and semantic validation", () => {
  const docsDir = path.join(REPO_ROOT, "docs", "v0.1");
  const ajv = createAjv(SPEC_DIR);
  const mdFiles = fs.readdirSync(docsDir).filter((f) => f.endsWith(".md")).sort();

  const knownTrackIds = new Set<string>();
  const knownVehicleIds = new Set<string>();
  for (const rel of ["data/tracks/n-minitrix.omrail.json"]) {
    const d = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf8"));
    for (const it of d.items) knownTrackIds.add(it.id);
  }
  for (const rel of ["data/vehicles/n-minitrix.omrail.json"]) {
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
      } else if (doc.kind === "prototype-catalog") {
        checkPrototypeCatalog(doc, label, errors);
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

test("every schema property has a description and is documented in docs/v0.1/*.md", () => {
  const docsDir = path.join(REPO_ROOT, "docs", "v0.1");
  const allDocs = fs
    .readdirSync(docsDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => fs.readFileSync(path.join(docsDir, f), "utf8"))
    .join("\n");

  const missingDesc: string[] = [];
  const missingInDocs: string[] = [];

  const visit = (node: Record<string, unknown>, prefix: string, file: string): void => {
    if (node.properties && typeof node.properties === "object") {
      for (const [key, rawProp] of Object.entries(node.properties as Record<string, Record<string, unknown>>)) {
        if (key === "$schema") continue;
        const full = prefix ? `${prefix}.${key}` : key;
        if (typeof rawProp.description !== "string" || rawProp.description.trim().length < 8) {
          missingDesc.push(`${file}: ${full}`);
        }
        if (!allDocs.includes(`\`${key}\``) && !allDocs.includes(`.${key}\``) && !allDocs.includes(`"${key}"`)) {
          missingInDocs.push(`${file}: ${full}`);
        }
        visit(rawProp, full, file);
      }
    }
    if (node.items && typeof node.items === "object" && !Array.isArray(node.items)) {
      visit(node.items as Record<string, unknown>, `${prefix}[]`, file);
    }
    if (node.additionalProperties && typeof node.additionalProperties === "object") {
      visit(node.additionalProperties as Record<string, unknown>, `${prefix}.*`, file);
    }
    if (node.$defs && typeof node.$defs === "object") {
      for (const [dk, dv] of Object.entries(node.$defs as Record<string, Record<string, unknown>>)) {
        visit(dv, `$defs.${dk}`, file);
      }
    }
  };

  for (const sf of fs.readdirSync(SPEC_DIR).filter((f) => f.endsWith(".schema.json")).sort()) {
    const schema = JSON.parse(fs.readFileSync(path.join(SPEC_DIR, sf), "utf8")) as Record<string, unknown>;
    visit(schema, "", sf);
  }

  assert.equal(missingDesc.length, 0, `Properties missing description:\n${missingDesc.join("\n")}`);
  assert.equal(missingInDocs.length, 0, `Properties missing in docs/v0.1/*.md:\n${missingInDocs.join("\n")}`);
});

test("Review-02: flex bounds, ambiguous pathId, rotated bezier tangents, and catalogRefs sha256 verification", () => {
  const flexItem = {
    id: "n-test:flex",
    article: "flex",
    kind: "STRAIGHT",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 200, y: 0, headingDeg: 0 },
      ],
      paths: [
        {
          id: "p0",
          from: "a",
          to: "b",
          lengthMm: 200,
          segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 200, y: 0 } }],
        },
      ],
    },
  };
  const turnoutItem = {
    id: "n-test:sw",
    article: "sw",
    kind: "TURNOUT",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 100, y: 0, headingDeg: 0 },
        { id: "c", x: 96, y: 20, headingDeg: 15 },
      ],
      paths: [
        { id: "main", from: "a", to: "b", lengthMm: 100, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
        { id: "branch", from: "a", to: "c", lengthMm: 102, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 96, y: 20 } }] },
      ],
    },
  };

  // 1. Flex track extended to 220 mm: 210 mm accepted (even without pathId), 225 mm rejected
  const okErrs: Array<{ file: string; message: string; code?: string }> = [];
  const okWarns: Array<{ file: string; message: string; code?: string }> = [];
  checkLayout(
    {
      profiles: { required: ["topology"], optional: ["digital"] },
      tracks: [
        {
          id: "t52",
          trackRef: "n-test:flex",
          pose: { x: 200, y: -70, headingDeg: 0 },
          segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 220, y: 0 } }],
        },
      ],
      heightPoints: [{ trackId: "t52", offsetMm: 210, heightMm: 5 }],
      digital: { blocks: [{ id: "b1", sections: [{ trackId: "t52", fromMm: 0, toMm: 210 }] }] },
    },
    "flex-ok.omrail.json",
    new Set(["n-test:flex"]),
    okErrs,
    undefined,
    new Map([["n-test:flex", flexItem]]),
    undefined,
    okWarns
  );
  assert.equal(okErrs.length, 0, JSON.stringify(okErrs));

  const oobErrs: Array<{ file: string; message: string; code?: string }> = [];
  checkLayout(
    {
      profiles: { required: ["topology"], optional: ["digital"] },
      tracks: [
        {
          id: "t52",
          trackRef: "n-test:flex",
          pose: { x: 200, y: -70, headingDeg: 0 },
          segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 220, y: 0 } }],
        },
        { id: "sw1", trackRef: "n-test:sw", pose: { x: 0, y: 0, headingDeg: 0 } },
      ],
      heightPoints: [
        { trackId: "t52", offsetMm: 225, heightMm: 5 },
        { trackId: "sw1", offsetMm: 50, heightMm: 0 },
      ],
      digital: {
        blocks: [
          { id: "b1", sections: [{ trackId: "t52", fromMm: 0, toMm: 225 }] },
          { id: "b2", sections: [{ trackId: "sw1", fromMm: 0, toMm: 50 }] },
        ],
      },
    },
    "flex-oob.omrail.json",
    new Set(["n-test:flex", "n-test:sw"]),
    oobErrs,
    undefined,
    new Map([
      ["n-test:flex", flexItem],
      ["n-test:sw", turnoutItem],
    ])
  );
  assert.equal(oobErrs.filter((e) => e.code === "E_OFFSET_OUT_OF_RANGE").length, 2);
  assert.equal(oobErrs.filter((e) => e.code === "E_AMBIGUOUS_PATH_ID").length, 2);

  // 2. Rotated bezier connection: aligned tangent passes, misaligned tangent warns
  const bezAlignedWarns: Array<{ file: string; message: string; code?: string }> = [];
  const bezAlignedErrs: Array<{ file: string; message: string; code?: string }> = [];
  // Track t1 rotated 30°, ends at local (100,0) with end tangent 0° -> world heading 30°
  const endRad = (30 * Math.PI) / 180;
  const wx = 100 * Math.cos(endRad);
  const wy = 100 * Math.sin(endRad);
  checkLayout(
    {
      profiles: { required: ["topology"] },
      tracks: [
        {
          id: "t1",
          trackRef: "n-test:flex",
          pose: { x: 0, y: 0, headingDeg: 30 },
          segments: [
            {
              type: "bezier",
              p0: { x: 0, y: 0 },
              p1: { x: 30, y: 0 },
              p2: { x: 70, y: 0 },
              p3: { x: 100, y: 0 },
            },
          ],
        },
        { id: "t2", trackRef: "n-test:flex", pose: { x: wx, y: wy, headingDeg: 30 } },
      ],
      connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
    },
    "bez-ok.omrail.json",
    new Set(["n-test:flex"]),
    bezAlignedErrs,
    undefined,
    new Map([["n-test:flex", flexItem]]),
    undefined,
    bezAlignedWarns
  );
  assert.equal(bezAlignedErrs.length, 0);
  assert.equal(bezAlignedWarns.length, 0, JSON.stringify(bezAlignedWarns));

  const bezSkewWarns: Array<{ file: string; message: string; code?: string }> = [];
  checkLayout(
    {
      profiles: { required: ["topology"] },
      tracks: [
        {
          id: "t1",
          trackRef: "n-test:flex",
          pose: { x: 0, y: 0, headingDeg: 30 },
          segments: [
            {
              type: "bezier",
              p0: { x: 0, y: 0 },
              p1: { x: 30, y: 0 },
              p2: { x: 70, y: 25 },
              p3: { x: 100, y: 0 },
            },
          ],
        },
        { id: "t2", trackRef: "n-test:flex", pose: { x: wx, y: wy, headingDeg: 30 } },
      ],
      connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
    },
    "bez-skew.omrail.json",
    new Set(["n-test:flex"]),
    [],
    undefined,
    new Map([["n-test:flex", flexItem]]),
    undefined,
    bezSkewWarns
  );
  assert.ok(bezSkewWarns.some((w) => w.code === "W_PORT_TANGENT_DRIFT"));
  assert.ok(!bezSkewWarns.some((w) => w.code === "W_PORT_POSITION_DRIFT"));

  // 3. catalogRefs verification matrix
  const goodSha = "a".repeat(64);
  const badSha = "b".repeat(64);
  const revs = new Map([["n-test", "2026.12.1"]]);
  const shas = new Map([["n-test", goodSha]]);
  const loaded = new Set(["n-test"]);

  const runRefCheck = (catalogRefs: Array<Record<string, unknown>>) => {
    const e: Array<{ file: string; message: string; code?: string }> = [];
    const w: Array<{ file: string; message: string; code?: string }> = [];
    checkLayout(
      { profiles: { required: ["topology"] }, catalogRefs, tracks: [] },
      "refs.omrail.json",
      new Set(),
      e,
      undefined,
      undefined,
      revs,
      w,
      shas,
      loaded
    );
    return { e, w };
  };

  assert.deepEqual(runRefCheck([{ id: "n-test", revision: "2026.12.1", sha256: goodSha }]), { e: [], w: [] });
  assert.deepEqual(runRefCheck([]), { e: [], w: [] });
  assert.ok(runRefCheck([{ id: "n-test" }]).w.some((x) => x.code === "W_UNVERIFIED_CATALOG_REF"));
  assert.ok(runRefCheck([{ id: "n-unknown", revision: "2026.12.1" }]).w.some((x) => x.code === "W_UNVERIFIED_CATALOG_REF"));
  assert.ok(runRefCheck([{ id: "n-test", revision: "2026.01.1" }]).e.some((x) => x.code === "E_CATALOG_REVISION_MISMATCH"));
  assert.ok(runRefCheck([{ id: "n-test", sha256: badSha }]).e.some((x) => x.code === "E_CATALOG_SHA256_MISMATCH"));
});

test("data/**/*.omrail.json note and description fields contain no railplanner UI/renderer instructions", () => {
  const forbidden =
    /in der Auswahl|Lücke füllen|Verbinden mit|Stückliste (?:rechnet|in Stangen)|Wird als (?:Brücke|Viadukt|Bahnübergang) gezeichnet|das Gelände bleibt unverändert|Gleishöhen bleiben wie geplant|Im Plan als|nicht dargestellt|vorübergehend nicht lieferbar/i;
  const dataDir = path.join(REPO_ROOT, "data");
  const hits: string[] = [];

  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith(".omrail.json")) {
        const rel = path.relative(REPO_ROOT, full).replace(/\\/g, "/");
        const doc = JSON.parse(fs.readFileSync(full, "utf8")) as unknown;
        const scan = (node: unknown, jsonPath: string): void => {
          if (!node || typeof node !== "object") return;
          if (Array.isArray(node)) {
            node.forEach((v, i) => scan(v, `${jsonPath}[${i}]`));
            return;
          }
          for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
            const next = jsonPath ? `${jsonPath}.${k}` : k;
            if (typeof v === "string" && (k === "note" || k === "description")) {
              if (forbidden.test(v)) {
                hits.push(`${rel} ${next}: ${v}`);
              }
            } else {
              scan(v, next);
            }
          }
        };
        scan(doc, "");
      }
    }
  };

  walk(dataDir);
  assert.equal(hits.length, 0, `Found railplanner-specific notes:\n${hits.join("\n")}`);
});

test("Fachreview-03: all 6 acceptance cases and new schema/semantic constraints", () => {
  const ajv = createAjv(SPEC_DIR);

  // 1. Railbus 16981: known units without individual lengthMm + setLengthMm valid; missing setLengthMm rejected
  const vehDoc = {
    omrail: "0.1.0",
    kind: "vehicle-catalog",
    id: "n-test",
    name: "Test",
    lang: "de",
    scale: "N",
    scaleRatio: 160,
    sources: { s1: { type: "MANUFACTURER", title: "Spec" } },
    articles: [
      {
        id: "n-test:16981",
        article: "16981",
        name: "VT 98 + VS 98",
        setLengthMm: 175,
        fixedConsist: false,
        units: [
          { id: "motor", kind: "RAILCAR", traction: "DIESEL", powered: true, runningNumber: "VT 98 9719" },
          { id: "control", kind: "CAR", category: "CONTROL_TRAILER", traction: "NONE", powered: false, runningNumber: "VS 98 004" },
        ],
        src: "s1",
      },
      {
        id: "n-test:dummy",
        article: "dummy",
        name: "Unmotorisierte Diesellok",
        units: [
          { id: "loco", kind: "LOCO", traction: "DIESEL", powered: false, lengthMm: 110 },
        ],
        src: "s1",
      },
    ],
  };
  const vehSchemaErrs = validateDocumentSchema(ajv, vehDoc, "veh-f3.omrail.json");
  assert.equal(vehSchemaErrs.length, 0, JSON.stringify(vehSchemaErrs));
  const vehSemErrs: Array<{ file: string; message: string; code?: string }> = [];
  const vehIds = checkVehicleCatalog(vehDoc, "veh-f3.omrail.json", vehSemErrs);
  assert.equal(vehSemErrs.length, 0, JSON.stringify(vehSemErrs));

  const missingLenDoc = {
    ...vehDoc,
    articles: [{ id: "n-test:bad", article: "bad", name: "No length", units: [{ id: "u1", kind: "LOCO" }], src: "s1" }],
  };
  const missingLenErrs: Array<{ file: string; message: string; code?: string }> = [];
  checkVehicleCatalog(missingLenDoc, "veh-bad.omrail.json", missingLenErrs);
  assert.ok(missingLenErrs.some((e) => e.code === "E_MISSING_LENGTH"));

  // Legacy unsplitSet rejected by schema
  const legacyUnsplit = {
    ...vehDoc,
    articles: [{ id: "n-test:old", article: "old", name: "Old", unsplitSet: true, setLengthMm: 120, src: "s1" }],
  };
  assert.ok(validateDocumentSchema(ajv, legacyUnsplit, "old.omrail.json").length > 0);

  // 2..5: Double-heading, three-way switch, 3-detector block + stoppingPoints without scenery, signal routes
  const threeWayItem = {
    id: "n-test:3way",
    article: "3way",
    kind: "THREE_WAY",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 100, y: 0, headingDeg: 0 },
        { id: "c", x: 100, y: 20, headingDeg: 15 },
        { id: "d", x: 100, y: -20, headingDeg: -15 },
      ],
      paths: [
        { id: "straight", from: "a", to: "b", lengthMm: 100, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
        { id: "left", from: "a", to: "c", lengthMm: 102, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 20 } }] },
        { id: "right", from: "a", to: "d", lengthMm: 102, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: -20 } }] },
      ],
      states: [
        { id: "straight", activePaths: ["straight"] },
        { id: "left", activePaths: ["left"] },
        { id: "right", activePaths: ["right"] },
      ],
    },
  };
  const straightItem = {
    id: "n-test:s300",
    article: "s300",
    kind: "STRAIGHT",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 300, y: 0, headingDeg: 0 },
      ],
      paths: [
        { id: "p0", from: "a", to: "b", lengthMm: 300, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 300, y: 0 } }] },
      ],
    },
  };
  const layoutDoc = {
    omrail: "0.1.0",
    kind: "layout",
    id: "f3-layout",
    name: "Fachreview 03",
    lang: "de",
    scale: "N",
    scaleRatio: 160,
    gaugeMm: 9,
    profiles: { required: ["topology", "digital", "rolling-stock"] },
    tracks: [
      { id: "t1", trackRef: "n-test:3way", pose: { x: 0, y: 0, headingDeg: 0 }, structure: "BRIDGE", hidden: true },
      { id: "t2", trackRef: "n-test:s300", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    digital: {
      blocks: [
        {
          id: "blk-st1",
          sections: [
            { id: "enter", trackId: "t2", fromMm: 0, toMm: 80, feedbackAddress: 10, role: "ENTER" },
            { id: "brake", trackId: "t2", fromMm: 80, toMm: 220, feedbackAddress: 11, role: "BRAKE" },
            { id: "in", trackId: "t2", fromMm: 220, toMm: 300, feedbackAddress: 12, role: "IN" },
          ],
        },
      ],
      turnouts: [
        {
          trackId: "t1",
          drives: [
            { id: "left", address: 17 },
            { id: "right", address: 42, inverted: true },
          ],
          stateCommands: {
            straight: [
              { address: 17, output: "STRAIGHT" },
              { address: 42, output: "STRAIGHT" },
            ],
            left: [
              { address: 17, output: "DIVERGING" },
              { address: 42, output: "STRAIGHT" },
            ],
            right: [
              { address: 17, output: "STRAIGHT" },
              { address: 42, output: "DIVERGING" },
            ],
          },
        },
      ],
      signals: [
        {
          id: "sig-exit",
          at: { trackId: "t2", offsetMm: 295, direction: "FORWARD" },
          signalType: "MAIN",
          aspectCommands: {
            Hp0: [{ address: 201, output: "RED" }],
            Hp1: [{ address: 201, output: "GREEN" }],
            Hp2: [
              { address: 201, output: "GREEN" },
              { address: 202, output: "GREEN" },
            ],
          },
        },
      ],
      stoppingPoints: [
        { id: "sp-fwd", name: "Gl. 1 Ost", blockId: "blk-st1", at: { trackId: "t2", offsetMm: 280, direction: "FORWARD" }, align: "FRONT" },
        { id: "sp-rev", name: "Gl. 1 West", blockId: "blk-st1", at: { trackId: "t2", offsetMm: 20, direction: "REVERSE" }, align: "FRONT" },
      ],
      routes: [
        {
          id: "r-hp1",
          from: { trackId: "t1", port: "a" },
          to: { trackId: "t2", port: "b" },
          trackIds: ["t1", "t2"],
          maxSpeedKmh: 100,
          settings: [{ trackId: "t1", stateId: "straight", pathId: "straight" }],
          signals: [{ signalId: "sig-exit", aspect: "Hp1" }],
        },
        {
          id: "r-hp2",
          from: { trackId: "t1", port: "a" },
          to: { trackId: "t2", port: "b" },
          maxSpeedKmh: 40,
          settings: [{ trackId: "t1", stateId: "left", pathId: "left" }],
          signals: [{ signalId: "sig-exit", aspect: "Hp2" }],
        },
      ],
    },
    trains: [
      {
        id: "z-double",
        name: "Doppeltraktion",
        vehicles: [
          { ref: "n-test:dummy", instanceId: "lok-a", dccAddress: 10, reversed: false },
          { ref: "n-test:dummy", instanceId: "lok-b", dccAddress: 11, reversed: true },
        ],
        schedule: { mode: "SHUTTLE", stops: [{ stoppingPointId: "sp-fwd" }, { stoppingPointId: "sp-rev" }] },
      },
      {
        id: "z-single-vt98",
        name: "Solofahrt VT 98",
        vehicles: [{ ref: "n-test:16981", unitId: "motor", dccAddress: 20 }],
      },
    ],
  };

  assert.equal(validateDocumentSchema(ajv, layoutDoc, "f3.omrail.json").length, 0);
  const layErrs: Array<{ file: string; message: string; code?: string }> = [];
  const vehArticles = new Map(vehDoc.articles.map((a) => [a.id, a]));
  checkLayout(
    layoutDoc,
    "f3.omrail.json",
    new Set(["n-test:3way", "n-test:s300"]),
    layErrs,
    vehIds,
    new Map([
      ["n-test:3way", threeWayItem],
      ["n-test:s300", straightItem],
    ]),
    undefined,
    undefined,
    undefined,
    undefined,
    vehArticles
  );
  assert.equal(layErrs.length, 0, JSON.stringify(layErrs));

  // Negative semantic checks: conflicting block feedback, unknown stateCommand, unknown signal, unknown unitId
  const badLayout = structuredClone(layoutDoc) as Record<string, any>;
  badLayout.digital.blocks[0].feedbackAddress = 99;
  badLayout.digital.turnouts[0].stateCommands.invalid = [{ address: 17, output: "ON" }];
  badLayout.digital.routes[0].signals = [{ signalId: "sig-missing", aspect: "Hp1" }];
  badLayout.trains[1].vehicles[0].unitId = "nonexistent";
  const badErrs: Array<{ file: string; message: string; code?: string }> = [];
  checkLayout(
    badLayout,
    "bad.omrail.json",
    new Set(["n-test:3way", "n-test:s300"]),
    badErrs,
    vehIds,
    new Map([
      ["n-test:3way", threeWayItem],
      ["n-test:s300", straightItem],
    ]),
    undefined,
    undefined,
    undefined,
    undefined,
    vehArticles
  );
  assert.ok(badErrs.some((e) => e.code === "E_CONFLICTING_BLOCK_FEEDBACK"));
  assert.ok(badErrs.some((e) => e.code === "E_UNKNOWN_STATE_ID"));
  assert.ok(badErrs.some((e) => e.code === "E_UNKNOWN_SIGNAL_ID"));
  assert.ok(badErrs.some((e) => e.code === "E_UNKNOWN_UNIT_ID"));

  // Legacy structure: "HIDDEN" rejected by schema
  const badHidden = structuredClone(layoutDoc) as Record<string, any>;
  badHidden.tracks[0].structure = "HIDDEN";
  assert.ok(validateDocumentSchema(ajv, badHidden, "hidden.omrail.json").length > 0);
});

test("DQ-10: Taurus references, operating numbers and decoder interfaces", () => {
  const expected: Record<string, string[]> = {
    "rail-plus:es64u2": ["12290", "16955", "16959", "39872", "7560026", "7560079", "7570026", "7570079", "16952", "16953", "16954", "16957", "39829", "781703", "781705", "781773", "781775", "7560016", "7560039", "7560091", "7570016", "7570039", "7570091"],
    "de-rail:br-183": ["16951"],
    "ch-at-rail:rh-1016": ["39870"],
    "rail-plus:es64u4": ["7560024", "7560041", "7570024", "7570041", "781804", "781874", "7560029", "7570029"],
    "rail-plus:es64u2-3p": ["7560084", "7570084", "7560070", "7560095", "7570070", "7570095"],
  };
  const reviewed = new Set<string>();
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const match = Object.entries(expected).find(([, numbers]) => numbers.includes(a.article));
      if (!match) continue;
      const u = a.units[0];
      assert.equal(u.prototypeRef, match[0], a.id);
      assert.match(u.runningNumber, /^\d{3,4} \d{3}(-\d)?$/, a.id);
      assert.equal(u.powered, true, a.id);
      assert.equal(u.vmaxKmh, 230, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (catalog === "n-fleischmann" || a.article === "12290") {
        assert.equal(u.digital.interface, u.digital.decoder === "PREPARED" ? "NEM651" : undefined, a.id);
      }
      reviewed.add(a.id);
    }
  }
  assert.equal(reviewed.size, 39);
});

test("DQ-11: distinguish E 93, Vectron AC, MS and XLoad variants regardless of operator", () => {
  const groups: Record<string, number[]> = {
    "de-rail:e-93": [16931, 16932, 16933, 37873],
    "de-rail:br-193": [39332, 39335, 739278, 739279, 739282, 739284, 739290, 739306, 739309, 739312, 739318, 739348, 739349, 739352, 739354, 739360, 739376, 739392, 739398, 739399, 7560011, 7560056, 7560094, 7570011, 7570056, 7570094, 16831, 39197, 39329, 39330, 739277, 739311, 739317, 739347, 739391, 739397, 16832, 39199, 739283, 739291, 739319, 739353, 739361, 739389, 7560027, 7570027, 39198, 739314, 739394, 39333, 739315, 739395, 39334, 7560010, 7570010, 39336, 739281, 739351, 739285, 739310, 739316, 739355, 739390, 739396, 739308, 739378, 7560093, 7570093],
    "de-rail:br-193-ac": [39337],
    "de-rail:br-193-xload": [7560048, 7560074, 7560088, 7560107, 7570048, 7570074, 7570088, 7570107, 7560101, 7570101],
  };
  const expected = new Map(Object.entries(groups).flatMap(([id, numbers]) =>
    numbers.map(n => [n, id] as const)));
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const n = Number(a.article);
      if (!expected.has(n)) continue;
      const u = a.units[0];
      assert.equal(u.prototypeRef, expected.get(n), a.id);
      expected.delete(n);
      assert.equal(u.powered, true, a.id);
      assert.ok(u.runningNumber, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if ([37873, 16931].includes(n)) {
        assert.equal(u.runningNumber, "193 008-0");
        assert.equal(u.vmaxKmh, 70);
      }
      if (u.railwayRefs?.[0] === "railway:db-ag") assert.equal(u.vmaxKmh, 160);
      if (n === 739390) assert.equal(u.runningNumber, "193 492-6");
      if (n === 739389) assert.equal(u.runningNumber, "193 521-2");
      if (catalog === "n-fleischmann") {
        assert.equal(u.lengthMm, 119, a.id);
        const sound = n >= 7570000 || (n >= 739347 && n <= 739399);
        assert.equal(u.digital.decoder, sound ? "INSTALLED" : "PREPARED", a.id);
        assert.equal(u.digital.sound === "INSTALLED", sound, a.id);
        assert.equal(u.digital.protocols?.includes("DCC") ?? false, sound, a.id);
      }
    }
  }
  assert.deepEqual([...expected.keys()], []);
});

test("DQ-12: distinguish DB V 160 relatives, PRESS 218 054 and HVLE V 160.6", () => {
  const groups: Record<string, number[]> = {
    "de-rail:br-203-1": [7360033, 7370033],
    "de-rail:br-215": [16251],
    "de-rail:br-217": [39274],
    "de-rail:br-217-hutzen": [16271],
    "de-rail:br-217-prototyp": [16272, 16273],
    "de-rail:br-218": [12393, 16826, 39228, 724220, 724221, 724222, 724300, 724301, 724302, 7360023, 7370023],
    "de-rail:br-218-1-ohne-hutzen": [16286],
    "de-rail:br-218-2": [12392, 12394, 12395, 16281, 16283, 16288, 16822, 39279, 724218, 724298, 7360050, 7370050],
    "de-rail:br-218-2-frueh": [12391, 16828, 724219, 724289, 7360036, 7370036],
    "de-rail:br-218-3": [16827, 39276, 7360042, 7370042],
    "de-rail:br-218-4": [16284, 16285, 16824, 16825, 39216, 39217, 7360011, 7360022, 7360034, 7360045, 7370011, 7370022, 7370034, 7370045],
    "de-rail:br-218-4-frueh": [39215],
    "de-rail:br-218-4-mtu4000": [16821],
    "de-rail:br-225": [16252],
    "de-rail:v-160": [12323, 12324, 16161, 36217],
    "de-rail:v-160-lollo": [12461, 16162, 16166],
    "rail-plus:br-210": [16210, 724210, 724290, 7360008, 7370008],
  };
  const expected = new Map(Object.entries(groups).flatMap(([id, numbers]) =>
    numbers.map(n => [n, id] as const)));
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const n = Number(a.article);
      if (!expected.has(n)) continue;
      const u = a.units[0];
      assert.equal(u.prototypeRef, expected.get(n), a.id);
      expected.delete(n);
      assert.equal(u.powered, true, a.id);
      assert.ok(u.runningNumber, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if ([16824, 7360022, 7370022].includes(n)) {
        assert.equal(u.runningNumber, "218 054-3");
        assert.deepEqual(u.railwayRefs, ["railway:press"]);
      }
      if (n === 16162) assert.equal(u.runningNumber, "V 160 003");
      if (n === 16252) assert.equal(u.runningNumber, "225 073-6");
      if (n === 16281) assert.equal(u.digital.interface, "14pol");
      if (n === 12323) assert.equal(u.digital.interface, "NEM651");
      if (u.prototypeRef === "de-rail:br-217-prototyp") assert.equal(u.vmaxKmh, 120);
      if (u.prototypeRef.startsWith("de-rail:br-218")) assert.equal(u.vmaxKmh, 140);
      if (catalog === "n-fleischmann") {
        const sound = n >= 7370000 || (n >= 724289 && n <= 724302);
        assert.equal(u.digital.decoder, sound ? "INSTALLED" : "PREPARED", a.id);
        assert.equal(u.digital.sound === "INSTALLED", sound, a.id);
        assert.equal(u.digital.protocols?.includes("DCC") ?? false, sound, a.id);
      }
    }
  }
  assert.deepEqual([...expected.keys()], []);
});

test("DQ-13: distinguish BR 01, DR reconstructions and three-cylinder engines", () => {
  const expected = new Map<number, string>();
  const groups = {
    "br-01-5-oel": [12119],
    "br-01-frueh": [12276, 16016],
    "br-01": [16011, 39003, 714501, 714502, 714503, 714571, 714572, 714573],
    "br-01-witte": [16013, 16014, 16017, 39004, 714500, 714504, 714505, 714570, 714574, 714575, 7160029, 7170029],
    "br-01-kurztender": [16630],
    "br-01-5-boxpok": [38205, 38206],
    "br-01-10-neubau": [39105, 716905, 716975],
    "br-01-10-altbau": [39760, 39761],
    "br-01-10-oel": [716904, 716906, 716974, 716976],
    "br-01-10-stromlinie": [717405, 717475],
  };
  for (const [code, numbers] of Object.entries(groups)) {
    for (const n of numbers) expected.set(n, "de-rail:" + code);
  }
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const n = Number(a.article);
      if (!expected.has(n)) continue;
      const u = a.units[0];
      assert.equal(u.prototypeRef, expected.get(n), a.id);
      expected.delete(n);
      assert.equal(u.powered, true, a.id);
      assert.match(u.runningNumber, /^(01 |001 |012 )\d{3,4}(-\d)?$/, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (n === 16011) assert.deepEqual(u.railwayRefs, ["railway:hef"]);
      if (n === 12119) assert.equal(u.runningNumber, "01 0505-6");
      if (n === 714501 || n === 714571) assert.equal(u.runningNumber, "01 2226-7");
      const speed = [12276, 16016, 16630].includes(n) ? 120
        : [717405, 717475].includes(n) ? 150
        : u.prototypeRef.includes("br-01-10-") ? 140 : 130;
      assert.equal(u.vmaxKmh, speed, a.id);
    }
  }
  assert.equal(expected.size, 0);
});

test("DQ-14: separate SBB Re 460 from BLS Re 465 and verify model equipment", () => {
  const sbb = new Set([
    16761, 16762, 16763, 16764, 39463, 39469, 731300, 731319, 731370, 731399,
    731402, 731472, 731501, 731571, 7560012, 7560050, 7560053, 7570012, 7570050, 7570053,
  ]);
  const bls = new Set([12387, 39462, 731318, 731321, 731391, 731398, 731401, 731471, 7560013, 7560083, 7570013, 7570083]);
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const n = Number(a.article);
      if (!sbb.has(n) && !bls.has(n)) continue;
      const isBls = bls.has(n);
      const u = a.units[0];
      assert.equal(u.prototypeRef, isBls ? "rail-plus:re-465" : "ch-at-rail:re-460", a.id);
      assert.deepEqual(u.railwayRefs, [isBls ? "railway:bls" : "railway:sbb"], a.id);
      assert.equal(u.vmaxKmh, isBls ? 160 : 200, a.id);
      assert.equal(u.powered, true, a.id);
      assert.match(u.runningNumber, isBls ? /^465 \d{3}-\d$/ : /^460 \d{3}(-\d)?$/, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (u.digital.decoder === "PREPARED") {
        assert.equal(u.digital.interface, [16761, 16762].includes(n) ? "mTc14" : "NEM651", a.id);
      }
      if (n === 39469) assert.equal(u.runningNumber, "460 104");
      if (n === 16764) assert.equal(u.runningNumber, "460 118-3");
      sbb.delete(n);
      bls.delete(n);
    }
  }
  assert.equal(sbb.size + bls.size, 0);
});

test("DQ-DIGITAL: v0.1 accepts the role dictionary and rejects unknown roles and keys", () => {
  const ajv = createAjv(SPEC_DIR);
  const schemaId = "https://openmodelrail.org/schema/v0.1/vehicle-catalog.schema.json";
  const validate = ajv.compile({ $ref: schemaId + "#/$defs/digitalFunction" });
  const dictionary = JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "tools/data-quality/function-roles.json"), "utf8"));
  for (const role of [...Object.keys(dictionary), "AUX", "OTHER"]) {
    assert.ok(validate({ key: 68, label: "Test", role }), role);
  }
  assert.ok(validate({ key: 0, label: "Licht" }));
  assert.ok(!validate({ key: 69, label: "Sanden", role: "SANDING" }));
  assert.ok(!validate({ key: 1, label: "Test", role: "UNRECOGNIZED" }));
});

test("DQ-DIGITAL: catalog sound effects must not imply physical actuators", () => {
  const expected = new Map([
    ["Kupplungsgeräusch", "COUPLING_SOUND"], ["Abkuppelgeräusch", "UNCOUPLING_SOUND"],
    ["Stromabnehmergeräusch", "PANTOGRAPH_SOUND"], ["Dampf ablassen", "STEAM_RELEASE"],
    ["Führerstandstür (Ton)", "CAB_DOOR"], ["Schaffnerpfiff", "CONDUCTOR_WHISTLE"]
  ]);
  const seen = new Set<string>();
  for (const catalog of ["h0-maerklin", "n-minitrix"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    for (const a of JSON.parse(fs.readFileSync(file, "utf8")).articles) {
      for (const u of a.units ?? []) {
        for (const fn of u.digital?.functions ?? []) {
          if (expected.has(fn.label)) {
            assert.equal(fn.role, expected.get(fn.label), a.id + " F" + fn.key);
            seen.add(fn.label);
          }
          if (a.id === "h0-maerklin:39829" && fn.key === 14) assert.equal(fn.role, "COUPLING_SOUND");
          if (a.id === "h0-maerklin:39322" && [9, 10].includes(fn.key)) assert.equal(fn.role, "FAN");
        }
      }
    }
  }
  assert.equal(seen.size, expected.size);
});

test("Minitrix DCC tables preserve gaps, ranges, alternate key columns and manual provenance", () => {
  const file = path.join(REPO_ROOT, "data/vehicles/n-minitrix.omrail.json");
  const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
  const keys = (n: number) => {
    const a = articles.find((item: { article: string }) => item.article === String(n));
    assert.ok(a.manualUrl, a.id);
    const functions: { key: number; role: string; label: string }[] = a.units[0].digital.functions;
    const map = new Map(functions.map(f => [f.key, f]));
    assert.equal(map.size, functions.length);
    return map;
  };
  const shunter = keys(16293);
  assert.ok(!shunter.has(5) && !shunter.has(7));
  assert.equal(shunter.get(9)?.role, "BRAKE_SQUEAL");
  assert.equal(shunter.get(15)?.role, "COUPLING_SOUND");
  const railcar = keys(16482);
  for (let key = 16; key <= 20; key++) assert.equal(railcar.get(key)?.role, "STATION_ANNOUNCEMENT");
  assert.ok(!railcar.has(21));
  assert.equal(keys(16343).get(1)?.role, "ENGINE_ROOM_LIGHT");
  assert.equal(keys(16343).get(5)?.role, "CAB_LIGHT");
  assert.equal(keys(16681).get(19)?.role, "PANTOGRAPH_SOUND");
  assert.equal(keys(16345).get(29)?.role, "PANTOGRAPH");
  assert.equal(keys(16445).get(15)?.role, "SOUND_FADE");
  assert.equal(keys(16445).get(28)?.role, "ANNOUNCEMENT");
  assert.equal(keys(16874).get(28)?.role, "REAR_LIGHT");
  assert.match(keys(16240).get(10)!.label, /F2/);
  assert.match(keys(16240).get(12)!.label, /F3/);
});

test("DQ-15: distinguish DB 043/044, DR 44.0, BBÖ and SNCF by operating number", () => {
  const expected = new Map<string, [string, string, string]>([
    ["150 X 192", ["rail-plus:150-x", "SNCF", "39744"]],
    ["44 1143", ["de-rail:br-44-wanne", "DB", "39745"]],
    ["44 542", ["de-rail:br-44", "BBÖ", "39888"]],
    ["44 1315", ["de-rail:br-44-db-oel", "DB", "39889 16445"]],
    ["043 087-6", ["de-rail:br-44-db-oel", "DB", "39884"]],
    ["044 657-5", ["de-rail:br-44-db", "DB", "39885"]],
    ["44 141", ["de-rail:br-44", "DRG", "714403 714473"]],
    ["44 089", ["de-rail:br-44", "DRG", "7160026 7170026"]],
    ["150 X 5", ["rail-plus:150-x", "SNCF", "714407 714477"]],
    ["44 1098", ["ch-at-rail:rh-44-ohne-bleche", "BBÖ", "714408 714478"]],
    ["44 1325", ["de-rail:br-44-db", "DB", "714409 714479"]],
    ["044 256-6", ["de-rail:br-44-db", "DB", "714401 714471"]],
    ["44 0592-4", ["de-rail:br-44-dr-oel", "DR", "714402 714472"]],
    ["043 574-3", ["de-rail:br-44-db-oel", "DB", "714404 714474"]],
    ["044 119-6", ["de-rail:br-44-db", "DB", "714405 714475"]],
    ["44 1281-3", ["de-rail:br-44-dr", "DR", "714406 714476"]],
    ["44 0104-8", ["de-rail:br-44-dr-oel", "DR", "7160028 7170028"]],
    ["44 618", ["de-rail:br-44-db", "DB", "12344"]],
    ["150 X 6", ["rail-plus:150-x", "SNCF", "16442"]],
  ]);
  const seen = new Set<string>();
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const u = a.units?.[0];
      const entry = expected.get(u?.runningNumber);
      if (!entry || !entry[2].split(" ").includes(a.article)) continue;
      assert.equal(u.prototypeRef, entry[0], a.id);
      assert.deepEqual(u.railwayRefs, [({ BBÖ: "railway:bboe", DB: "railway:db", DRG: "railway:drg", SNCF: "railway:sncf", DR: "railway:dr" } as Record<string, string>)[entry[1]]], a.id);
      assert.equal(u.powered, true, a.id);
      assert.equal(u.vmaxKmh, 80, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      seen.add(a.id);
    }
  }
  assert.equal(seen.size, 31);
});

test("DQ-16: check Re 4/4 II identities, production numbers and both IRSI locomotives", () => {
  const groups: [string, string, string][] = [
    ["38420", "11141", "re-4-4-ii-swiss-express"],
    ["37300", "421 393-0,421 387-2", "re-421"],
    ["37340", "421 378-1", "re-421"],
    ["37875", "420 251-1", "re-4-4-ii"],
    ["16881", "11131", "re-4-4-ii-1"],
    ["16882", "11139", "re-4-4-ii-1"],
    ["16883", "11141", "re-4-4-ii-swiss-express"],
    ["16884", "420 503-5", "re-420-5"],
    ["12326", "11134", "re-4-4-ii-1"],
    ["12335", "11108", "re-4-4-ii-1"],
    ["732400 732470", "11251", "re-4-4-ii"],
    ["732401 732471", "11214", "re-4-4-ii"],
    ["732402 732472", "421 389-8", "re-421"],
    ["732405 732475", "421 394-8", "re-421"],
    ["734014 734094", "420 294-1", "re-4-4-ii"],
    ["7560045 7570045", "420 275-0", "re-4-4-ii"],
    ["7560077 7570077", "11181", "re-4-4-ii"],
    ["7560108 7570108", "11181", "re-4-4-ii"],
  ];
  const checked = new Set<string>();
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const group = groups.find(([numbers]) => numbers.split(" ").includes(a.article));
      if (!group) continue;
      checked.add(a.id);
      assert.deepEqual(a.units.map((u: {runningNumber: string}) => u.runningNumber), group[1].split(","), a.id);
      for (const [j, u] of a.units.entries()) {
        assert.equal(u.prototypeRef, "ch-at-rail:" + group[2], a.id);
        assert.equal(u.vmaxKmh, 140, a.id);
        assert.equal(u.powered, true, a.id);
        if (catalog === "n-fleischmann") assert.equal(u.minRadiusMm, 192, a.id);
        assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
        if (a.article === "37300") {
          assert.equal(u.lengthMm, 171);
          assert.deepEqual(u.railwayRefs, ["railway:irsi", "railway:tr-trans-rail"]);
          assert.equal(u.digital.sound, "INSTALLED");
        }
        if (u.runningNumber === "11251") {
          assert.match(a.name, /11251/);
          assert.deepEqual(u.eras, ["IV", "V"]);
        }
        if (a.article === "734014") assert.equal(u.digital.interface, "NEM651");
      }
    }
  }
  assert.equal(checked.size, 26);
});

test("DQ-17: verify BR 103 road numbers, variants and equipment", () => {
  const cases: [string, string, string][] = [
    ["39151", "103 152-5", "de-rail:br-103"],
    ["39152", "103 144-2", "de-rail:br-103"],
    ["39173", "103 050-1", "de-rail:br-103-lang"],
    ["12194", "103 107-9", "de-rail:br-103"],
    ["16301", "103 203-6", "de-rail:br-103"],
    ["16304", "103 128-5", "de-rail:br-103"],
    ["16345", "103 237-4", "de-rail:br-103-lang"],
    ["16351", "103 003-0", "rail-plus:br-103-0-misch"],
    ["16303", "103 101-2", "de-rail:br-103"],
    ["16343", "103 220-0", "de-rail:br-103-lang"],
    ["16344", "103 228-3", "de-rail:br-103-lang"],
    ["16341", "103 235-8", "de-rail:br-103-lang"],
    ["16342", "103 245-7", "de-rail:br-103-lang"],
    ["16346", "103 222-6", "de-rail:br-103-222"],
    ["737812", "103 244-0", "de-rail:br-103-lang"],
    ["737882", "103 244-0", "de-rail:br-103-lang"],
    ["7560006", "103 232-5", "de-rail:br-103-lang"],
    ["7570006", "103 232-5", "de-rail:br-103-lang"],
    ["781506", "103 002-2", "rail-plus:br-103-0"],
    ["781576", "103 002-2", "rail-plus:br-103-0"],
    ["7560034", "103 233-3", "de-rail:br-103-lang"],
    ["7570034", "103 233-3", "de-rail:br-103-lang"],
  ];
  const checked = new Set<string>();
  for (const catalog of ["h0-maerklin", "n-minitrix", "n-fleischmann"]) {
    const file = path.join(REPO_ROOT, "data", "vehicles", catalog + ".omrail.json");
    const { articles, sources } = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const a of articles) {
      const expected = cases.find(([n]) => n === a.article);
      if (!expected) continue;
      checked.add(a.id);
      const u = a.units[0];
      assert.equal(u.runningNumber, expected[1], a.id);
      assert.equal(u.prototypeRef, expected[2], a.id);
      assert.equal(u.vmaxKmh, a.article === "16346" ? 280 : 200, a.id);
      assert.equal(u.powered, true, a.id);
      assert.ok(a.productUrl || a.manualUrl || sources[a.src]?.url, a.id);
      if (catalog === "n-fleischmann" || a.article === "12194") assert.equal(u.digital.interface, "NEM651");
      if (catalog === "n-fleischmann") assert.equal(u.minRadiusMm, 192);
      if (a.article === "737882") assert.equal(u.digital.sound, "INSTALLED");
      if (["16342", "7560034", "7570034"].includes(a.article)) assert.deepEqual(u.railwayRefs, ["railway:db-ag"]);
    }
  }
  assert.equal(checked.size, cases.length);
});

test("Multi-Gauge Phase 1: connection gauge, compatibility, scale, and powerSystem checks", () => {
  const makeStraight = (id: string, article: string) => ({
    id,
    article,
    kind: "STRAIGHT",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 100, y: 0, headingDeg: 0 },
      ],
      paths: [
        {
          id: "p0",
          from: "a",
          to: "b",
          lengthMm: 100,
          segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }],
        },
      ],
    },
  });

  const items = new Map([
    ["h0-roco-line:s1", makeStraight("h0-roco-line:s1", "s1")],
    ["h0-maerklin-c:s1", makeStraight("h0-maerklin-c:s1", "s1")],
    ["h0-ho-alias:s1", makeStraight("h0-ho-alias:s1", "s1")],
    ["h0e-roco:s1", makeStraight("h0e-roco:s1", "s1")],
    ["oo9-peco:s1", makeStraight("oo9-peco:s1", "s1")],
    ["h0n3-a:s1", makeStraight("h0n3-a:s1", "s1")],
    ["h0n3-b:s1", makeStraight("h0n3-b:s1", "s1")],
    ["h0n3-c:s1", makeStraight("h0n3-c:s1", "s1")],
  ]);
  const knownIds = new Set(items.keys());

  const meta = new Map<string, TrackCatalogMeta>([
    ["h0-roco-line", { id: "h0-roco-line", scale: "H0", scaleRatio: 87, gaugeMm: 16.5, powerSystem: "2L-DC" }],
    ["h0-maerklin-c", { id: "h0-maerklin-c", scale: "H0", scaleRatio: 87, gaugeMm: 16.5, powerSystem: "3L-AC" }],
    ["h0-ho-alias", { id: "h0-ho-alias", scale: "HO", scaleRatio: 87, gaugeMm: 16.5, powerSystem: "2L-DC" }],
    ["h0e-roco", { id: "h0e-roco", scale: "H0", scaleRatio: 87, gaugeMm: 9.0, powerSystem: "2L-DC" }],
    ["oo9-peco", { id: "oo9-peco", scale: "OO", scaleRatio: 76.2, gaugeMm: 9.0, powerSystem: "2L-DC" }],
    ["h0n3-a", { id: "h0n3-a", scale: "H0", scaleRatio: 87, gaugeMm: 10.5, powerSystem: "2L-DC" }],
    ["h0n3-b", { id: "h0n3-b", scale: "H0", scaleRatio: 87, gaugeMm: 10.48, powerSystem: "2L-DC" }],
    ["h0n3-c", { id: "h0n3-c", scale: "H0", scaleRatio: 87, gaugeMm: 10.35, powerSystem: "2L-DC" }],
  ]);

  const compat = new Map<string, CompatibilityPairInfo>([
    [
      "h0-maerklin-c|h0-roco-line",
      {
        systemA: "h0-maerklin-c",
        systemB: "h0-roco-line",
        compatibility: "INCOMPATIBLE",
        reasons: ["POWER_SYSTEM", "BALLAST_HEIGHT"],
      },
    ],
  ]);

  const runCheck = (layout: Record<string, unknown>) => {
    const errors: ValidationIssue[] = [];
    const warnings: ValidationIssue[] = [];
    checkLayout(
      layout,
      "test.omrail.json",
      knownIds,
      errors,
      undefined,
      items,
      undefined,
      warnings,
      undefined,
      undefined,
      undefined,
      meta,
      compat
    );
    return { errors, warnings };
  };

  // 1. Connecting H0 (16.5 mm) to H0e (9.0 mm) emits E_CONNECTION_GAUGE_MISMATCH
  const r1 = runCheck({
    scale: "H0",
    gaugeMm: 16.5,
    powerSystem: "2L-DC",
    tracks: [
      { id: "t1", trackRef: "h0-roco-line:s1", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0e-roco:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.ok(r1.errors.some((e) => e.code === "E_CONNECTION_GAUGE_MISMATCH"));
  assert.ok(!r1.warnings.some((w) => w.code === "W_CONNECTION_SCALE_MISMATCH"));

  // 2. Tolerance check: 10.5 <-> 10.48 passes, 10.5 <-> 10.35 fails
  const r2ok = runCheck({
    scale: "H0",
    gaugeMm: 10.5,
    tracks: [
      { id: "t1", trackRef: "h0n3-a:s1", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0n3-b:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.equal(r2ok.errors.length, 0);
  assert.equal(r2ok.warnings.length, 0);

  const r2bad = runCheck({
    scale: "H0",
    gaugeMm: 10.5,
    tracks: [
      { id: "t1", trackRef: "h0n3-a:s1", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0n3-c:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.ok(r2bad.errors.some((e) => e.code === "E_CONNECTION_GAUGE_MISMATCH"));

  // 3. Multi-gauge layout with separate unconnected H0 and H0e sub-networks emits 0 errors & 0 warnings
  const r3 = runCheck({
    scale: "H0",
    gaugeMm: 16.5,
    additionalGaugesMm: [9.0],
    powerSystem: "2L-DC",
    tracks: [
      { id: "h1", trackRef: "h0-roco-line:s1", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "h2", trackRef: "h0-roco-line:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
      { id: "e1", trackRef: "h0e-roco:s1", pose: { x: 0, y: 100, headingDeg: 0 } },
      { id: "e2", trackRef: "h0e-roco:s1", pose: { x: 100, y: 100, headingDeg: 0 } },
    ],
    connections: [
      { a: { trackId: "h1", port: "b" }, b: { trackId: "h2", port: "a" } },
      { a: { trackId: "e1", port: "b" }, b: { trackId: "e2", port: "a" } },
    ],
  });
  assert.equal(r3.errors.length, 0);
  assert.equal(r3.warnings.length, 0);

  // 4. INCOMPATIBLE + powerSystem mismatch emits warnings only
  const r4 = runCheck({
    scale: "H0",
    gaugeMm: 16.5,
    tracks: [
      { id: "t1", trackRef: "h0-maerklin-c:s1", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0-roco-line:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.equal(r4.errors.length, 0);
  assert.ok(r4.warnings.some((w) => w.code === "W_CONNECTION_INCOMPATIBLE_SYSTEMS"));
  assert.ok(r4.warnings.some((w) => w.code === "W_CONNECTION_POWER_SYSTEM_MISMATCH"));

  // 5. OO-9 <-> H0e at shared 9.0 mm emits W_CONNECTION_SCALE_MISMATCH warning only
  const r5 = runCheck({
    scale: "H0",
    gaugeMm: 9.0,
    tracks: [
      { id: "t1", trackRef: "oo9-peco:s1", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0e-roco:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.equal(r5.errors.length, 0);
  assert.ok(r5.warnings.some((w) => w.code === "W_CONNECTION_SCALE_MISMATCH"));

  // 6. Scale aliases H0 <-> HO at 16.5 mm emit 0 errors & 0 warnings
  const r6 = runCheck({
    scale: "H0",
    gaugeMm: 16.5,
    tracks: [
      { id: "t1", trackRef: "h0-roco-line:s1", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0-ho-alias:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.equal(r6.errors.length, 0);
  assert.equal(r6.warnings.length, 0);

  // 7. custom: track inheriting layout gaugeMm (16.5) connected to H0e (9.0) emits E_CONNECTION_GAUGE_MISMATCH
  const r7 = runCheck({
    scale: "H0",
    gaugeMm: 16.5,
    powerSystem: "2L-DC",
    customTracks: [makeStraight("custom:s100", "s100")],
    tracks: [
      { id: "t1", trackRef: "custom:s100", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0e-roco:s1", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.ok(r7.errors.some((e) => e.code === "E_CONNECTION_GAUGE_MISMATCH"));

  // 8. Single sparse compatibility override file + deterministic rule engine covers all catalogs
  const tracksDir = path.join(REPO_ROOT, "data", "tracks");
  const trackFiles = fs.readdirSync(tracksDir).filter((f) => f.endsWith(".omrail.json"));
  const compatFiles = trackFiles.filter((f) => f.includes("compatibility"));
  assert.deepEqual(compatFiles, ["compatibility.omrail.json"]);

  const compatDoc = JSON.parse(
    fs.readFileSync(path.join(tracksDir, "compatibility.omrail.json"), "utf8")
  ) as {
    pairs: Array<{
      systemA: string;
      systemB: string;
      gaugeMm?: number;
      compatibility: "DIRECT" | "ADAPTER" | "INCOMPATIBLE";
      reasons?: Array<"POWER_SYSTEM" | "PROFILE_HEIGHT" | "BALLAST_HEIGHT" | "JOINER" | "GAUGE">;
      adapterRefs?: string[];
    }>;
  };
  assert.ok(compatDoc.pairs.length >= 40 && compatDoc.pairs.length < 150);

  const catalogMetas = new Map<string, TrackCatalogMeta>();
  for (const file of trackFiles) {
    const doc = JSON.parse(fs.readFileSync(path.join(tracksDir, file), "utf8")) as Record<string, unknown>;
    if (doc.kind !== "track-system") continue;
    catalogMetas.set(String(doc.id), {
      id: String(doc.id),
      scale: String(doc.scale),
      scaleRatio: Number(doc.scaleRatio),
      gaugeMm: Number(doc.gaugeMm),
      additionalGaugesMm: Array.isArray(doc.additionalGaugesMm)
        ? (doc.additionalGaugesMm as number[])
        : undefined,
      gaugeDesignation: typeof doc.gaugeDesignation === "string" ? doc.gaugeDesignation : undefined,
      powerSystem: typeof doc.powerSystem === "string" ? doc.powerSystem : undefined,
      railShape: typeof doc.railShape === "string" ? doc.railShape : undefined,
      railHeightMm: typeof doc.railHeightMm === "number" ? doc.railHeightMm : undefined,
      ballastIntegrated: Boolean((doc.ballast as { integrated?: boolean } | undefined)?.integrated),
    });
  }
  const overrides = buildCompatibilityOverrideMap(compatDoc.pairs);
  const resolvePair = (a: string, b: string, gaugeMm?: number) => {
    const metaA = catalogMetas.get(a);
    const metaB = catalogMetas.get(b);
    assert.ok(metaA && metaB, `Missing catalog meta for ${a} <-> ${b}`);
    return resolveTrackCompatibility(metaA, metaB, overrides, gaugeMm);
  };
  for (const [a, b] of [
    ["h0e-roco", "h0-piko-a"],
    ["h0e-roco", "h0-roco-line"],
    ["h0e-roco", "h0-maerklin-c"],
    ["h0e-roco", "h0-maerklin-m"],
    ["h0n3-peco-code70", "h0-piko-a"],
    ["h0n3-peco-code70", "h0-roco-line"],
    ["h0n3-peco-code70", "h0-maerklin-c"],
    ["h0n3-peco-code70", "h0-maerklin-m"],
    ["h0e-roco", "h0n3-peco-code70"],
    ["h0-h0m-tillig-elite", "h0e-roco"],
    ["h0-h0m-tillig-elite", "h0n3-peco-code70"],
    ["h0e-tillig-elite", "h0-h0m-tillig-elite"],
    ["h0m-tillig-elite", "h0e-tillig-elite"],
    ["h0-h0e-tillig-elite", "h0m-tillig-elite"],
  ]) {
    const pair = resolvePair(a, b);
    assert.equal(pair.compatibility, "INCOMPATIBLE", `Expected INCOMPATIBLE for ${a} <-> ${b}`);
    assert.ok(pair.reasons.includes("GAUGE"), `Pair ${a} <-> ${b} must include GAUGE reason`);
  }
  const tilligRoco = resolvePair("h0-h0m-tillig-elite", "h0-roco-line");
  assert.equal(tilligRoco.gaugeMm, 16.5);
  assert.equal(tilligRoco.compatibility, "DIRECT");
  const tilligH0m = resolvePair("h0-h0m-tillig-elite", "h0m-tillig-elite");
  assert.equal(tilligH0m.gaugeMm, 12.0);
  assert.equal(tilligH0m.compatibility, "DIRECT");
  const tilligH0e = resolvePair("h0-h0e-tillig-elite", "h0e-tillig-elite");
  assert.equal(tilligH0e.gaugeMm, 9.0);
  assert.equal(tilligH0e.compatibility, "DIRECT");
  const tilligDualDual = resolvePair("h0-h0e-tillig-elite", "h0-h0m-tillig-elite");
  assert.equal(tilligDualDual.gaugeMm, 16.5);
  assert.equal(tilligDualDual.compatibility, "DIRECT");
  const tilligH0eRoco = resolvePair("h0e-tillig-elite", "h0e-roco");
  assert.equal(tilligH0eRoco.compatibility, "DIRECT");
  const tilligStdPiko = resolvePair("h0-tillig-standard", "h0-piko-a");
  assert.equal(tilligStdPiko.compatibility, "DIRECT");
  const tilligEliteDual = resolvePair("h0-tillig-elite", "h0-h0m-tillig-elite");
  assert.equal(tilligEliteDual.gaugeMm, 16.5);
  assert.equal(tilligEliteDual.compatibility, "DIRECT");
  const tilligStdElite = resolvePair("h0-tillig-standard", "h0-tillig-elite");
  assert.equal(tilligStdElite.compatibility, "ADAPTER");
  const maerklinKC = resolvePair("h0-maerklin-k", "h0-maerklin-c");
  assert.equal(maerklinKC.compatibility, "ADAPTER");
  assert.ok((maerklinKC.adapterRefs?.length ?? 0) > 0);
  const maerklinKM = resolvePair("h0-maerklin-k", "h0-maerklin-m");
  assert.equal(maerklinKM.compatibility, "ADAPTER");
  assert.ok((maerklinKM.adapterRefs?.length ?? 0) > 0);
  const trixMaerklinC = resolvePair("h0-trix-c", "h0-maerklin-c");
  assert.equal(trixMaerklinC.compatibility, "INCOMPATIBLE");
  assert.ok(trixMaerklinC.reasons.includes("POWER_SYSTEM"));
  const trixRoco = resolvePair("h0-trix-c", "h0-roco-line");
  assert.equal(trixRoco.compatibility, "ADAPTER");
  const bemoTillig = resolvePair("h0m-bemo", "h0m-tillig-elite");
  assert.equal(bemoTillig.compatibility, "DIRECT");
  const bemoDual = resolvePair("h0m-bemo", "h0-h0m-tillig-elite");
  assert.equal(bemoDual.gaugeMm, 12.0);
  assert.equal(bemoDual.compatibility, "DIRECT");

  // Curated cross-scale overrides and exceptions
  const nPeco = resolvePair("n-minitrix", "n-peco-code55");
  assert.equal(nPeco.compatibility, "DIRECT");
  assert.equal(nPeco.source, "override");
  const nFlTrix = resolvePair("n-fleischmann-piccolo", "n-minitrix");
  assert.equal(nFlTrix.compatibility, "ADAPTER");
  assert.ok(nFlTrix.adapterRefs?.includes("n-fleischmann-piccolo:9117"));
  const ttBttb = resolvePair("tt-bttb", "tt-tillig-modellgleis");
  assert.equal(ttBttb.compatibility, "ADAPTER");
  assert.ok(ttBttb.adapterNote?.includes("83132"));
  const rocoGeo = resolvePair("h0-roco-geoline", "h0-roco-line-bettung");
  assert.equal(rocoGeo.compatibility, "ADAPTER");
  assert.ok(rocoGeo.adapterRefs?.includes("h0-roco-geoline:61120"));
});

test("Multi-Gauge Phase 2: dual-gauge schema, Stage-2 validation rules, and Tillig Elite H0/H0m catalog", () => {
  const ajv = createAjv(SPEC_DIR);
  const tilligDoc = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, "data", "tracks", "h0-h0m-tillig-elite.omrail.json"), "utf8")
  ) as Record<string, unknown> & {
    items: Array<{ id: string; article: string; geometry: Record<string, unknown> }>;
  };
  assert.equal(validateDocumentSchema(ajv, tilligDoc, "h0-h0m-tillig-elite.omrail.json").length, 0);
  const tilligItems = new Map(tilligDoc.items.map((it) => [it.id, it as any]));
  const flex = tilligItems.get("h0-h0m-tillig-elite:85127");
  const swLeft = tilligItems.get("h0-h0m-tillig-elite:85194");
  const splitRight = tilligItems.get("h0-h0m-tillig-elite:85183");
  assert.ok(flex && swLeft && splitRight);

  const rocoLineStraight = {
    id: "h0-roco-line:s228",
    article: "s228",
    kind: "STRAIGHT",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 228, y: 0, headingDeg: 0 },
      ],
      paths: [
        {
          id: "p0",
          from: "a",
          to: "b",
          lengthMm: 228,
          segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 228, y: 0 } }],
        },
      ],
    },
  };
  const h0eStraight = {
    id: "h0e-roco:s100",
    article: "s100",
    kind: "STRAIGHT",
    geometry: {
      ports: [
        { id: "a", x: 0, y: 0, headingDeg: 180 },
        { id: "b", x: 100, y: 0, headingDeg: 0 },
      ],
      paths: [
        {
          id: "p0",
          from: "a",
          to: "b",
          lengthMm: 100,
          segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }],
        },
      ],
    },
  };

  const trackItems = new Map<string, any>([
    ...tilligItems.entries(),
    ["h0-roco-line:s228", rocoLineStraight],
    ["h0e-roco:s100", h0eStraight],
  ]);
  const knownTrackIds = new Set(trackItems.keys());
  const meta = new Map<string, TrackCatalogMeta>([
    ["h0-h0m-tillig-elite", { id: "h0-h0m-tillig-elite", scale: "H0", scaleRatio: 87, gaugeMm: 16.5, additionalGaugesMm: [12.0], gaugeDesignation: "H0/H0m", powerSystem: "2L-DC" }],
    ["h0-roco-line", { id: "h0-roco-line", scale: "H0", scaleRatio: 87, gaugeMm: 16.5, powerSystem: "2L-DC" }],
    ["h0e-roco", { id: "h0e-roco", scale: "H0", scaleRatio: 87, gaugeMm: 9.0, powerSystem: "2L-DC" }],
  ]);

  const vehArticles = new Map([
    ["h0-test:loco", { catalogGaugeMm: 16.5, units: [{ id: "u1" }] }],
    ["h0m-test:loco", { gaugeMm: 12.0, units: [{ id: "u1" }] }],
  ]);
  const knownVehIds = new Set(vehArticles.keys());

  const checkLay = (layout: Record<string, unknown>) => {
    const errors: ValidationIssue[] = [];
    const warnings: ValidationIssue[] = [];
    checkLayout(
      layout,
      "dg-test.omrail.json",
      knownTrackIds,
      errors,
      knownVehIds,
      trackItems,
      undefined,
      warnings,
      undefined,
      undefined,
      vehArticles,
      meta,
      undefined
    );
    return { errors, warnings };
  };

  // 1. E_PATH_GAUGE_MISMATCH, E_PORT_JOINT_DUPLICATE_GAUGE, E_PORT_JOINT_HEADING_MISMATCH
  const badGeomErrs: ValidationIssue[] = [];
  checkTrackGeometry(
    {
      id: "bad:dg",
      article: "dg",
      geometry: {
        ports: [
          { id: "a", jointId: "a", x: 0, y: 0, headingDeg: 180, gaugeMm: 16.5 },
          { id: "a_dup", jointId: "a", x: 0, y: 2.25, headingDeg: 185, gaugeMm: 16.5 },
          { id: "b", x: 100, y: 0, headingDeg: 0, gaugeMm: 12.0 },
        ],
        paths: [
          {
            id: "p0",
            from: "a",
            to: "b",
            gaugeMm: 16.5,
            lengthMm: 100,
            segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }],
          },
        ],
      },
    },
    "bad.omrail.json",
    badGeomErrs
  );
  assert.ok(badGeomErrs.some((e) => e.code === "E_PATH_GAUGE_MISMATCH"));
  assert.ok(badGeomErrs.some((e) => e.code === "E_PORT_JOINT_DUPLICATE_GAUGE"));
  assert.ok(badGeomErrs.some((e) => e.code === "E_PORT_JOINT_HEADING_MISMATCH"));

  // 2. Positive dual-gauge layout: bent 85127 via pathSegments snapped cleanly to 85194
  const arcDeg = 15;
  const rH0 = 500;
  const rH0m = 497.75;
  const rad = (arcDeg * Math.PI) / 180;
  const endH0 = { x: rH0 * Math.sin(rad), y: rH0 - rH0 * Math.cos(rad) };
  const positiveLayout = {
    omrail: "0.1.0",
    kind: "layout",
    id: "dg-pos",
    name: "Dual-Gauge Test",
    lang: "de",
    scale: "H0",
    scaleRatio: 87,
    gaugeMm: 16.5,
    additionalGaugesMm: [12.0],
    gaugeDesignation: "H0/H0m",
    powerSystem: "2L-DC",
    profiles: { required: ["topology"], optional: ["rolling-stock"] },
    tracks: [
      {
        id: "t1",
        trackRef: "h0-h0m-tillig-elite:85127",
        pose: { x: 0, y: 0, headingDeg: 0 },
        pathSegments: {
          p0: [{ type: "arc", center: { x: 0, y: rH0 }, radiusMm: rH0, startDeg: -90, sweepDeg: arcDeg }],
          p1: [{ type: "arc", center: { x: 0, y: rH0 }, radiusMm: rH0m, startDeg: -90, sweepDeg: arcDeg }],
        },
      },
      {
        id: "t2",
        trackRef: "h0-h0m-tillig-elite:85194",
        pose: { x: endH0.x, y: endH0.y, headingDeg: arcDeg },
      },
    ],
    connections: [
      { a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } },
      { a: { trackId: "t1", port: "b_n" }, b: { trackId: "t2", port: "a_n" } },
    ],
    trains: [
      {
        id: "tr-h0m",
        name: "H0m Triebwagen",
        vehicles: [{ ref: "h0m-test:loco", unitId: "u1" }],
        schedule: { mode: "STOP", stops: [{ trackId: "t1" }, { trackId: "t2" }] },
      },
    ],
  };
  assert.equal(validateDocumentSchema(ajv, positiveLayout, "dg-pos.omrail.json").length, 0);
  const posRes = checkLay(positiveLayout);
  assert.equal(posRes.errors.length, 0, JSON.stringify(posRes.errors));
  assert.equal(posRes.warnings.length, 0, JSON.stringify(posRes.warnings));

  // 3. E_SEGMENTS_AND_PATH_SEGMENTS_CONFLICT & E_UNKNOWN_PATH_SEGMENTS_KEY
  const rConflict = checkLay({
    scale: "H0",
    gaugeMm: 16.5,
    additionalGaugesMm: [12.0],
    tracks: [
      {
        id: "t1",
        trackRef: "h0-h0m-tillig-elite:85127",
        pose: { x: 0, y: 0, headingDeg: 0 },
        segments: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }],
        pathSegments: { p0: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
      },
      {
        id: "t2",
        trackRef: "h0-h0m-tillig-elite:85127",
        pose: { x: 0, y: 100, headingDeg: 0 },
        pathSegments: { nonexistent: [{ type: "line", start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
      },
    ],
  });
  assert.ok(rConflict.errors.some((e) => e.code === "E_SEGMENTS_AND_PATH_SEGMENTS_CONFLICT"));
  assert.ok(rConflict.errors.some((e) => e.code === "E_UNKNOWN_PATH_SEGMENTS_KEY"));

  // 4. E_JOINT_HEIGHT_MISMATCH & W_LAYOUT_UNDECLARED_GAUGE
  const rHeightUndecl = checkLay({
    scale: "H0",
    gaugeMm: 16.5,
    tracks: [
      {
        id: "t1",
        trackRef: "h0-h0m-tillig-elite:85127",
        pose: { x: 0, y: 0, headingDeg: 0 },
        portHeightsMm: { a: 0, a_n: 2.0 },
      },
    ],
  });
  assert.ok(rHeightUndecl.errors.some((e) => e.code === "E_JOINT_HEIGHT_MISMATCH"));
  assert.ok(rHeightUndecl.warnings.some((w) => w.code === "W_LAYOUT_UNDECLARED_GAUGE"));

  // 5. W_INCOMPLETE_MULTIGAUGE_JOINT & W_UNTERMINATED_GAUGE_AT_JOINT
  const rIncomplete = checkLay({
    scale: "H0",
    gaugeMm: 16.5,
    additionalGaugesMm: [12.0],
    tracks: [
      { id: "t1", trackRef: "h0-h0m-tillig-elite:85127", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0-h0m-tillig-elite:85194", pose: { x: 680, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.ok(rIncomplete.warnings.some((w) => w.code === "W_INCOMPLETE_MULTIGAUGE_JOINT"));

  const rUnterm = checkLay({
    scale: "H0",
    gaugeMm: 16.5,
    additionalGaugesMm: [12.0],
    tracks: [
      { id: "t1", trackRef: "h0-h0m-tillig-elite:85127", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "t2", trackRef: "h0-roco-line:s228", pose: { x: 680, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "t1", port: "b" }, b: { trackId: "t2", port: "a" } }],
  });
  assert.ok(rUnterm.warnings.some((w) => w.code === "W_UNTERMINATED_GAUGE_AT_JOINT"));

  // 6. E_TRAIN_GAUGE_MISMATCH (H0 train on H0e track)
  const rTrain = checkLay({
    scale: "H0",
    gaugeMm: 16.5,
    additionalGaugesMm: [9.0],
    tracks: [{ id: "e1", trackRef: "h0e-roco:s100", pose: { x: 0, y: 0, headingDeg: 0 } }],
    trains: [
      {
        id: "tr-bad",
        name: "H0 auf H0e",
        vehicles: [{ ref: "h0-test:loco", unitId: "u1" }],
        schedule: { mode: "STOP", stops: [{ trackId: "e1" }] },
      },
    ],
  });
  assert.ok(rTrain.errors.some((e) => e.code === "E_TRAIN_GAUGE_MISMATCH"));

  // 7. Mixed 3L-AC / 2L-DC per-port powerSystem check
  const mixedItem = {
    id: "custom:mixed-dg",
    article: "mixed-dg",
    kind: "STRAIGHT",
    multiGauge: { gaugesMm: [16.5, 12.0], railConfig: "SHARED_RAIL" as const },
    geometry: {
      ports: [
        { id: "a", jointId: "a", x: 0, y: 0, headingDeg: 180, gaugeMm: 16.5, powerSystem: "3L-AC" },
        { id: "a_n", jointId: "a", x: 0, y: 2.25, headingDeg: 180, gaugeMm: 12.0, powerSystem: "2L-DC" },
        { id: "b", jointId: "b", x: 100, y: 0, headingDeg: 0, gaugeMm: 16.5, powerSystem: "3L-AC" },
        { id: "b_n", jointId: "b", x: 100, y: 2.25, headingDeg: 0, gaugeMm: 12.0, powerSystem: "2L-DC" },
      ],
      paths: [
        { id: "p0", from: "a", to: "b", gaugeMm: 16.5, powerSystem: "3L-AC", lengthMm: 100, segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }] },
        { id: "p1", from: "a_n", to: "b_n", gaugeMm: 12.0, powerSystem: "2L-DC", lengthMm: 100, segments: [{ type: "line" as const, start: { x: 0, y: 2.25 }, end: { x: 100, y: 2.25 } }] },
      ],
    },
  };
  const rMixed = checkLay({
    scale: "H0",
    gaugeMm: 16.5,
    additionalGaugesMm: [12.0],
    powerSystem: "2L-DC",
    customTracks: [mixedItem],
    tracks: [
      { id: "m1", trackRef: "custom:mixed-dg", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "r1", trackRef: "h0-roco-line:s228", pose: { x: 100, y: 0, headingDeg: 0 } },
    ],
    connections: [{ a: { trackId: "m1", port: "b" }, b: { trackId: "r1", port: "a" } }],
  });
  assert.ok(rMixed.warnings.some((w) => w.code === "W_CONNECTION_POWER_SYSTEM_MISMATCH"));

  // 8. 85183 port c (12.0 mm) connected to h0-roco-line (16.5 mm) fails with E_CONNECTION_GAUGE_MISMATCH
  const rSplitBad = checkLay({
    scale: "H0",
    gaugeMm: 16.5,
    additionalGaugesMm: [12.0],
    tracks: [
      { id: "s1", trackRef: "h0-h0m-tillig-elite:85183", pose: { x: 0, y: 0, headingDeg: 0 } },
      { id: "r1", trackRef: "h0-roco-line:s228", pose: { x: 228, y: -50.537162, headingDeg: -15 } },
    ],
    connections: [{ a: { trackId: "s1", port: "c" }, b: { trackId: "r1", port: "a" } }],
  });
  assert.ok(rSplitBad.errors.some((e) => e.code === "E_CONNECTION_GAUGE_MISMATCH"));
});

test("Track cross-section schema fields and consistency invariants", () => {
  const ajv = createAjv(SPEC_DIR);
  const geom = {
    ports: [
      { id: "a", x: 0, y: 0, headingDeg: 180 },
      { id: "b", x: 100, y: 0, headingDeg: 0 },
    ],
    paths: [
      {
        id: "p0",
        from: "a",
        to: "b",
        lengthMm: 100,
        segments: [{ type: "line" as const, start: { x: 0, y: 0 }, end: { x: 100, y: 0 } }],
      },
    ],
  };
  const validDoc = {
    omrail: "0.1.0",
    kind: "track-system",
    id: "cs-test",
    name: "Cross-Section Test",
    lang: "de",
    scale: "H0",
    scaleRatio: 87,
    gaugeMm: 16.5,
    standard: "NEM",
    maxFlangeHeightMm: 1.2,
    flangewayWidthMm: 1.3,
    railCode: 83,
    railHeightMm: 2.1,
    railHeadWidthMm: 0.9,
    railFootWidthMm: 1.8,
    buildHeightMm: 10.1,
    ballast: { integrated: true, heightMm: 8.0, widthMm: 40.0, topWidthMm: 28.0 },
    sleeper: { widthMm: 27.0, heightMm: 1.8, lengthMm: 2.4, pitchMm: 6.8, material: "WOOD" },
    items: [{ id: "cs-test:1", article: "1", name: "Turnout #6", kind: "TURNOUT", frogNumber: 6, geometry: geom }],
  };
  assert.equal(validateDocumentSchema(ajv, validDoc, "cs-valid.omrail.json").length, 0);
  const okErrs: ValidationIssue[] = [];
  const okWarns: ValidationIssue[] = [];
  checkTrackCatalog(validDoc, "cs-valid.omrail.json", okErrs, okWarns);
  assert.equal(okErrs.length, 0, JSON.stringify(okErrs));
  assert.equal(okWarns.length, 0, JSON.stringify(okWarns));

  const badDoc = {
    ...validDoc,
    id: "cs-bad",
    buildHeightMm: 1.2,
    railCode: 100,
    railHeightMm: 1.4,
    maxFlangeHeightMm: 1.8,
    railHeadWidthMm: 2.2,
    railFootWidthMm: 1.8,
    ballast: { integrated: true, heightMm: 8.0, widthMm: 30.0, topWidthMm: 35.0 },
    sleeper: { widthMm: 27.0, heightMm: 1.8, lengthMm: 8.0, pitchMm: 6.5, material: "WOOD" },
    items: [{ id: "cs-bad:1", article: "1", name: "Straight 100", kind: "STRAIGHT", frogNumber: 6, geometry: geom }],
  };
  const badErrs: ValidationIssue[] = [];
  const badWarns: ValidationIssue[] = [];
  checkTrackCatalog(badDoc, "cs-bad.omrail.json", badErrs, badWarns);
  assert.ok(badErrs.some((e) => e.code === "E_BUILD_HEIGHT_BELOW_RAIL"));
  assert.ok(badErrs.some((e) => e.code === "E_BALLAST_TOP_WIDER_THAN_BASE"));
  assert.ok(badErrs.some((e) => e.code === "E_RAIL_HEAD_WIDER_THAN_FOOT"));
  assert.ok(badErrs.some((e) => e.code === "E_SLEEPER_LENGTH_EXCEEDS_PITCH"));
  assert.ok(badErrs.some((e) => e.code === "E_FLANGE_HEIGHT_EXCEEDS_RAIL"));
  assert.ok(badErrs.some((e) => e.code === "E_FROG_NUMBER_ON_NON_BRANCHING"));
  assert.ok(badWarns.some((w) => w.code === "W_RAIL_CODE_HEIGHT_MISMATCH"));

  // Item-level sleeper override: valid CONCRETE override passes; length > pitch fails
  const overrideDoc = {
    ...validDoc,
    id: "cs-override",
    items: [
      { id: "cs-override:1", article: "1", name: "Concrete straight", kind: "STRAIGHT", sleeper: { material: "CONCRETE" }, geometry: geom },
      { id: "cs-override:2", article: "2", name: "Bad sleeper spacing", kind: "STRAIGHT", sleeper: { lengthMm: 9, pitchMm: 6 }, geometry: geom },
    ],
  };
  assert.equal(validateDocumentSchema(ajv, overrideDoc, "cs-override.omrail.json").length, 0);
  const ovErrs: ValidationIssue[] = [];
  checkTrackCatalog(overrideDoc, "cs-override.omrail.json", ovErrs);
  assert.ok(ovErrs.some((e) => e.code === "E_SLEEPER_LENGTH_EXCEEDS_PITCH" && e.message.includes("cs-override:2")));
  assert.ok(!ovErrs.some((e) => e.message.includes("cs-override:1")));
});

test("TRANSFERTABLE schema & semantics and relaxed turntableSpec optional fields", () => {
  const ajv = createAjv(SPEC_DIR);
  const tfGeom = {
    ports: [
      { id: "l0", x: -110, y: 0, headingDeg: 180 },
      { id: "r0", x: 110, y: 0, headingDeg: 0 },
    ],
    paths: [
      { id: "p0", from: "l0", to: "l0", lengthMm: 170, segments: [{ type: "line", start: { x: -85, y: 0 }, end: { x: 85, y: 0 } }] },
      { id: "pl0", from: "l0", to: "l0", lengthMm: 25, segments: [{ type: "line", start: { x: -110, y: 0 }, end: { x: -85, y: 0 } }] },
      { id: "pr0", from: "r0", to: "r0", lengthMm: 25, segments: [{ type: "line", start: { x: 110, y: 0 }, end: { x: 85, y: 0 } }] },
    ],
  };
  const ttGeom = {
    ports: [
      { id: "t0", x: 100, y: 0, headingDeg: 0 },
      { id: "t180", x: -100, y: 0, headingDeg: 180 },
    ],
    paths: [
      { id: "p0", from: "t0", to: "t0", lengthMm: 150, segments: [{ type: "line", start: { x: -75, y: 0 }, end: { x: 75, y: 0 } }] },
      { id: "p1", from: "t0", to: "t0", lengthMm: 20, segments: [{ type: "line", start: { x: 100, y: 0 }, end: { x: 80, y: 0 } }] },
      { id: "p2", from: "t180", to: "t180", lengthMm: 20, segments: [{ type: "line", start: { x: -100, y: 0 }, end: { x: -80, y: 0 } }] },
    ],
  };
  const validDoc = {
    omrail: "0.1.0",
    kind: "track-system",
    id: "tt-test",
    name: "Turntable & TransferTable Test",
    lang: "de",
    scale: "N",
    scaleRatio: 160,
    gaugeMm: 9,
    items: [
      {
        id: "tt-test:tf1",
        article: "tf1",
        name: "Transfer Table",
        kind: "TRANSFERTABLE",
        geometry: tfGeom,
        transferTable: {
          bridgeLengthMm: 170,
          pitLengthMm: 170,
          pitWidthMm: 240,
          outerLengthMm: 220,
          outerWidthMm: 260,
          travelRangeMm: 160,
          leftTracksYmm: [0],
          rightTracksYmm: [0],
        },
      },
      {
        id: "tt-test:tt1",
        article: "tt1",
        name: "Minimal Turntable",
        kind: "TURNTABLE",
        geometry: ttGeom,
        turntable: {
          bridgeLengthMm: 150,
          pitDiameterMm: 160,
          outerDiameterMm: 200,
          stepDeg: 15,
          minSpacingDeg: 15,
          maxExits: 24,
          defaultExitsDeg: [0, 180],
        },
      },
    ],
  };
  assert.equal(validateDocumentSchema(ajv, validDoc, "tt-valid.omrail.json").length, 0);
  const okErrs: ValidationIssue[] = [];
  checkTrackCatalog(validDoc, "tt-valid.omrail.json", okErrs);
  assert.equal(okErrs.length, 0, JSON.stringify(okErrs));

  const badDoc = {
    ...validDoc,
    id: "tt-bad",
    items: [
      { id: "tt-bad:no-spec", article: "no-spec", name: "Missing spec", kind: "TRANSFERTABLE", geometry: tfGeom },
      {
        id: "tt-bad:bad-dims",
        article: "bad-dims",
        name: "Bad dims",
        kind: "TRANSFERTABLE",
        geometry: tfGeom,
        transferTable: {
          bridgeLengthMm: 250,
          pitLengthMm: 230,
          pitWidthMm: 280,
          outerLengthMm: 220,
          outerWidthMm: 260,
          travelRangeMm: 300,
          leftTracksYmm: [],
          rightTracksYmm: [],
        },
      },
      {
        id: "tt-bad:tt-dims",
        article: "tt-dims",
        name: "Bad turntable dims",
        kind: "TURNTABLE",
        geometry: ttGeom,
        turntable: {
          bridgeLengthMm: 190,
          pitDiameterMm: 160,
          outerDiameterMm: 150,
          stepDeg: 15,
          minSpacingDeg: 15,
          maxExits: 24,
          defaultExitsDeg: [0, 180],
        },
      },
    ],
  };
  const badErrs: ValidationIssue[] = [];
  checkTrackCatalog(badDoc, "tt-bad.omrail.json", badErrs);
  assert.ok(badErrs.some((e) => e.code === "E_MISSING_TRANSFERTABLE_SPEC"));
  assert.ok(badErrs.some((e) => e.code === "E_TRANSFERTABLE_DIMENSIONS" && e.message.includes("bridgeLengthMm")));
  assert.ok(badErrs.some((e) => e.code === "E_TRANSFERTABLE_DIMENSIONS" && e.message.includes("travelRangeMm")));
  assert.ok(badErrs.some((e) => e.code === "E_TRANSFERTABLE_NO_EXITS"));
  assert.ok(badErrs.some((e) => e.code === "E_TURNTABLE_DIMENSIONS" && e.message.includes("bridgeLengthMm")));
  assert.ok(badErrs.some((e) => e.code === "E_TURNTABLE_DIMENSIONS" && e.message.includes("pitDiameterMm")));
});

test("track-backlog schema and semantic cross-checks", () => {
  const ajv = createAjv(SPEC_DIR);
  const validBacklog = {
    omrail: "0.1.0",
    kind: "track-backlog",
    id: "test-backlog",
    name: "Test Backlog",
    lang: "de",
    items: [
      {
        catalogId: "n-test",
        article: "100",
        name: "Open item",
        scale: "N",
        gaugeMm: 9,
        expectedKind: "TURNOUT",
        status: "OPEN",
        reason: "MISSING_GEOMETRY",
        priority: "HIGH",
        neededInfo: "Need exact angle and length.",
        knownSpecs: { branchRadiusMm: 280 },
        relatedRefs: ["n-test:1"],
      },
      {
        catalogId: "h0-h0n3-planned",
        makerRef: "maker:shinohara",
        article: "D-1001R",
        name: "Planned dual-gauge turnout",
        scale: "H0",
        gaugeMm: 16.5,
        additionalGaugesMm: [10.5],
        gaugeDesignation: "H0/H0n3",
        status: "OPEN",
        reason: "MISSING_SYSTEM",
        priority: "HIGH",
        neededInfo: "Create catalog and add geometry.",
      },
      {
        catalogId: "n-test",
        article: "999",
        name: "Excluded motor",
        scale: "N",
        gaugeMm: 9,
        status: "OUT_OF_SCOPE",
        reason: "SET_OR_PART",
        priority: "LOW",
        neededInfo: "Accessory, not a track.",
      },
    ],
  };
  assert.equal(validateDocumentSchema(ajv, validBacklog, "backlog-ok.omrail.json").length, 0);

  const meta = new Map<string, TrackCatalogMeta>([
    ["n-test", { id: "n-test", scale: "N", scaleRatio: 160, gaugeMm: 9 }],
  ]);
  const lookup = new Map<string, Set<string>>([
    ["n-test", new Set(["1", "OLD-1", "999"])],
  ]);
  const allIds = new Set<string>(["n-test:1"]);

  const okErrs: ValidationIssue[] = [];
  checkTrackBacklog(validBacklog, "backlog-ok.omrail.json", meta, lookup, allIds, okErrs);
  assert.equal(okErrs.length, 0, JSON.stringify(okErrs));

  const badBacklog = {
    ...validBacklog,
    items: [
      { ...validBacklog.items[0], article: "1", relatedRefs: ["n-test:missing"] },
      { ...validBacklog.items[0], article: "1", scale: "H0", gaugeMm: 16.5 },
      { ...validBacklog.items[0], article: "OLD-1" },
    ],
  };
  const badErrs: ValidationIssue[] = [];
  checkTrackBacklog(badBacklog, "backlog-bad.omrail.json", meta, lookup, allIds, badErrs);
  assert.ok(badErrs.some((e) => e.code === "E_DUPLICATE_BACKLOG_ITEM"));
  assert.ok(badErrs.some((e) => e.code === "E_UNKNOWN_RELATED_REF"));
  assert.ok(badErrs.some((e) => e.code === "E_BACKLOG_SCALE_MISMATCH"));
  assert.ok(badErrs.some((e) => e.code === "E_BACKLOG_GAUGE_MISMATCH"));
  assert.ok(badErrs.filter((e) => e.code === "E_BACKLOG_ALREADY_IN_CATALOG").length >= 2);
});

test("DQ-26: one prototype per construction, operator liveries stay on the models", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"].flatMap(n => read("prototypes", n).prototypes);
  const names = new Map<string, string>();
  for (const p of prototypes) {
    for (const name of new Set<string>([p.class, ...(p.aliases ?? [])].map((s: string) => s.toLowerCase()))) {
      assert.ok(!names.has(name), `${name}: ${names.get(name)} / ${p.id}`);
      names.set(name, p.id);
    }
  }
  const articles = ["h0-maerklin", "n-fleischmann", "n-minitrix"].flatMap(n => read("vehicles", n).articles);
  const expected: [string, string, string][] = [
    ["7560028", "de-rail:br-193", "PKP"],
    ["738512", "de-rail:br-185-1", "BLS"],
    ["7160020", "de-rail:br-38", "SNCB"],
    ["12383", "de-rail:br-50", "SNCF"],
    ["37244", "de-rail:v-60", "NSB"],
    ["742206", "rail-plus:br-642", "ÖBB"],
  ];
  for (const [number, id, railway] of expected) {
    const unit = articles.find(a => a.article === number).units[0];
    assert.equal(unit.prototypeRef, id, number);
    assert.deepEqual(unit.railwayRefs, [({ PKP: "railway:pkp", BLS: "railway:bls", SNCB: "railway:sncb", SNCF: "railway:sncf", NSB: "railway:nsb", ÖBB: "railway:oebb" } as Record<string, string>)[railway]], number);
    // SNCF 150 Z shares the black and red of the class 50 and inherits it
    if (number !== "12383") assert.ok(unit.livery?.body, number);
  }
});

test("DQ-28: every traction unit has a prototype unless it is a documented exception", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  // Fictional railways, stage props and types without a usable source, see DQ-28
  const open = new Set(("7500075 7510075 5560001 5570001 737110 737190 36873 39966 37809 39544 39546 " +
    "721015 796804 796805 796884 796885 7370020 7370021 7370040 740004 740074 " +
    // Design study, fictional liveries and an unreadable number, see DQ-36
    "22061 22380 25492 " +
    // Unbuilt design, fictional locomotives and a toy without a road number, see DQ-37
    "36161 36218 36702 37020 " +
    // Types without a usable source, an unbuilt design and unreadable numbers, see DQ-38
    "36829 37023 37259 37596 39192 " +
    // Undecided classes, a loco with unproven origin and generic steam locos, see DQ-43
    "21760 21797 21798 21799 22010 22011 22012 50500 50501 51724 51725 51726 " +
    "52333 52334 52335 52550").split(" "));
  // Unpowered intermediate cars of RAm TEE (linked since DQ-118), ICE 1 and ICE 3 (linked since DQ-46)
  const cars = new Set<string>([]);
  const seen = new Set<string>();
  for (const name of ["h0-maerklin", "h0-piko", "h0-piko-ac", "h0-roco", "h0-roco-ac", "h0-trix",
    "n-fleischmann", "n-minitrix", "n-piko"]) {
    for (const a of read("vehicles", name).articles) {
      if (name === "n-fleischmann" && a.src === "fleischmann-n-archiv-2026-12-27") continue;
      if (a.src === "maerklin-archiv-2026-12-28" || a.src === "trix-archiv-2026-12-28" || a.src === "minitrix-archiv-2026-12-28") continue;
      if ((name === "h0-roco" || name === "h0-roco-ac") && a.src === "roco-h0-archiv-2026-12-27") continue;
      if (a.src === "piko-archiv-2026-12-28") continue;
      const missing = !a.prototypeRef && (a.units ?? []).some((u: any) =>
        !u.prototypeRef && (u.kind !== "CAR") && u.traction !== "NONE");
      if (!missing) continue;
      assert.ok(open.has(a.article) || cars.has(a.article), `${a.id} has no prototype`);
      seen.add(a.article);
    }
  }
  assert.deepEqual([...open, ...cars].filter(n => !seen.has(n)), [], "exceptions that are no longer needed");
});

test("digital hardware schema extensions: booster, signal-hardware, and flashing lamps", () => {
  const ajv = createAjv(SPEC_DIR);
  const systems = new Map<string, Map<string, Set<string>>>([
    [
      "de-hv:system",
      new Map([
        ["MAIN", new Set(["Hp0", "Hp1", "Hp2"])],
        ["DISTANT", new Set(["Vr0", "Vr1", "Vr2"])],
      ]),
    ],
  ]);

  const validBooster = {
    $schema: "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
    omrail: "0.1.0",
    kind: "digital-catalog",
    id: "test-booster",
    name: "Test Booster",
    lang: "de",
    domain: "BOOSTER",
    items: [
      {
        type: "booster",
        id: "roco:10806",
        article: "10806",
        name: "Z21 Dual Booster",
        trackProtocols: ["DCC", "MM"],
        boosterBus: "CAN",
        maxCurrentMa: 3000,
        railComCutout: true,
        adjustableVoltage: true,
        voltageRangeV: { min: 12, max: 20 },
        shortCircuitDetection: true,
      },
    ],
  };
  assert.equal(validateDocumentSchema(ajv, validBooster, "test-booster.omrail.json").length, 0);
  const boosterErrs: ValidationIssue[] = [];
  checkDigitalCatalog(validBooster, "test-booster.omrail.json", boosterErrs, systems);
  assert.equal(boosterErrs.length, 0);

  const badBooster = structuredClone(validBooster);
  badBooster.items[0].voltageRangeV = { min: 22, max: 14 };
  const badBoosterErrs: ValidationIssue[] = [];
  checkDigitalCatalog(badBooster, "bad-booster.omrail.json", badBoosterErrs, systems);
  assert.ok(badBoosterErrs.some((e) => e.code === "E_INVALID_VOLTAGE_RANGE"));

  const validSigHw = {
    $schema: "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
    omrail: "0.1.0",
    kind: "digital-catalog",
    id: "test-sig-hw",
    name: "Test Signal Hardware",
    lang: "de",
    domain: "SIGNAL_HARDWARE",
    items: [
      {
        type: "signal-hardware",
        id: "viessmann-h0:4011",
        article: "4011",
        name: "Ausfahrsignal H/V",
        scale: "H0",
        signalSystemRef: "de-hv:system",
        signalTypeCode: "MAIN",
        supportedAspects: ["Hp0", "Hp1", "Hp2"],
        construction: "LIGHT",
        mastType: "FLAT",
        controlMethod: "CONVENTIONAL_DC",
        recommendedDecoderRef: "roco:10837",
        heightMm: 95,
      },
    ],
  };
  const decoders = new Set(["roco:10837"]);
  assert.equal(validateDocumentSchema(ajv, validSigHw, "test-sig-hw.omrail.json").length, 0);
  const sigOkErrs: ValidationIssue[] = [];
  checkDigitalCatalog(validSigHw, "test-sig-hw.omrail.json", sigOkErrs, systems, decoders);
  assert.equal(sigOkErrs.length, 0);

  const badDec = structuredClone(validSigHw);
  badDec.items[0].recommendedDecoderRef = "unknown:9999";
  const badDecErrs: ValidationIssue[] = [];
  checkDigitalCatalog(badDec, "bad-dec.omrail.json", badDecErrs, systems, decoders);
  assert.ok(badDecErrs.some((e) => e.code === "E_UNKNOWN_DECODER_REF"));

  const badSys = structuredClone(validSigHw);
  badSys.items[0].signalSystemRef = "missing:system";
  const badSysErrs: ValidationIssue[] = [];
  checkDigitalCatalog(badSys, "bad-sys.omrail.json", badSysErrs, systems);
  assert.ok(badSysErrs.some((e) => e.code === "E_UNKNOWN_SIGNAL_SYSTEM"));

  const badType = structuredClone(validSigHw);
  badType.items[0].signalTypeCode = "SHUNT";
  const badTypeErrs: ValidationIssue[] = [];
  checkDigitalCatalog(badType, "bad-type.omrail.json", badTypeErrs, systems);
  assert.ok(badTypeErrs.some((e) => e.code === "E_UNKNOWN_SIGNAL_TYPE"));

  const badAspect = structuredClone(validSigHw);
  badAspect.items[0].supportedAspects = ["Hp0", "Ks1"];
  const badAspectErrs: ValidationIssue[] = [];
  checkDigitalCatalog(badAspect, "bad-aspect.omrail.json", badAspectErrs, systems);
  assert.ok(badAspectErrs.some((e) => e.code === "E_UNKNOWN_SIGNAL_ASPECT"));
});

test("turnout-drive and reverse-loop schema and semantic cross-checks", () => {
  const ajv = createAjv(SPEC_DIR);
  const driveDoc = {
    $schema: "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
    omrail: "0.1.0",
    kind: "digital-catalog",
    id: "test-drives",
    name: "Test Drives",
    lang: "en",
    domain: "TURNOUT_DRIVE",
    sources: { s1: { type: "ASSUMED", title: "Test" } },
    items: [
      {
        type: "turnout-drive",
        id: "test:d1",
        article: "d1",
        name: "Test Motor Drive",
        driveType: "MOTOR",
        mounting: "UNDER_TABLE",
        frogPolarization: true,
        universal: true,
        compatibleTrackSystems: ["missing-system"],
        recommendedDecoderRef: "missing:dec",
        src: "s1",
      },
    ],
  };
  assert.deepEqual(validateDocumentSchema(ajv, driveDoc, "drives.omrail.json"), []);
  const semErrs: ValidationIssue[] = [];
  checkDigitalCatalog(
    driveDoc,
    "drives.omrail.json",
    semErrs,
    undefined,
    new Set(["esu:51830"]),
    new Set(["h0-maerklin-c"])
  );
  assert.ok(semErrs.some((e) => e.code === "E_UNKNOWN_TRACK_SYSTEM_REF"));
  assert.ok(semErrs.some((e) => e.code === "E_UNKNOWN_DECODER_REF"));

  const rlDoc = {
    $schema: "https://openmodelrail.org/schema/v0.1/digital-hardware.schema.json",
    omrail: "0.1.0",
    kind: "digital-catalog",
    id: "test-rl",
    name: "Test Reverse Loop",
    lang: "en",
    domain: "REVERSE_LOOP",
    sources: { s1: { type: "ASSUMED", title: "Test" } },
    items: [
      {
        type: "reverse-loop",
        id: "test:rl1",
        article: "rl1",
        name: "Test Reverse Loop Module",
        detectionMethod: "SENSOR_TRACK",
        maxCurrentMa: 5000,
        railComCompatible: true,
        powerSystem: "2L-DC",
        src: "s1",
      },
    ],
  };
  assert.deepEqual(validateDocumentSchema(ajv, rlDoc, "rl.omrail.json"), []);
});

test("DQ-33: every freight wagon has a prototype unless it is a documented exception", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(read("prototypes", "freight-cars").prototypes.map((p: any) => [p.id, p]));
  const freight = new Set(["FLAT", "BOX", "TANK", "HOPPER", "OPEN", "FREIGHTMIX", "OTHER", "MAINTENANCE"]);
  // No independent source for the type, or the type cannot be told from the model, see DQ-33 and DQ-34
  const open = new Set(("34068 46400 71003 76315 76323 76555 76602 76604 76844 77021 77038 77047 5540001 " +
    "5550001 6200010 6200266 6200291 6210277 6600014 6600018 6600037 6600039 " +
    "6600044 6600046 6600056 6600060 6600062 6600073 6600079 6600082 6600086 " +
    "6600088 6600090 6600092 6600093 6600094 6600101 6600114 6600126 6600140 6600148 6600162 " +
    "6600163 6600174 6600176 6600193 6600195 6600196 6600199 6600203 6600218 6600223 6600224 " +
    "6600229 6600233 6600245 6600246 6600247 6600249 6600251 6600255 6600258 6600259 6600261 " +
    "6600266 6600276 6600280 6600287 6600302 6600309 6600328 6600345 " +
    "6600347 6600350 6600358 6600367 6600372 6600378 6600379 6600382 6600383 6600384 6600387 " +
    "6600395 6600420 6600422 6600423 6600438 6600465 6600467 6600469 " +
    "6600474 6600484 6640001 6640002 6640003 6640004 6640005 6640007 6640008 6640009 " +
    // Set without a list of its wagons, see DQ-28
    "6200134 " +
    // SBB work train made of former coaches, see DQ-35
    "94346 " +
    // Trix H0, see DQ-36
    "21344 21348 21833 22867 22973 23057 23457 23540 23567 24022 24046 24075 24088 " +
    "24092 24093 24094 24104 24113 24114 24116 24126 24134 24135 " +
    "24137 24148 24161 24162 24205 24213 24221 24243 " +
    "24316 24364 24367 24428 24429 24547 24554 24555 24570 24575 24713 24714 " +
    "24720 24721 24726 24814 24816 24819 24821 24822 24826 24903 24911 24914 " +
    "24915 24922 24966 24991 " +
    // Maerklin H0, see DQ-37
    "26077 26614 26621 26833 37869 39935 39973 44126 44218 44219 44221 44222 44223 44224 44225 " +
    "44226 44227 44234 44251 44252 44253 44254 44292 44293 44295 44296 44297 44404 44506 44752 " +
    "44825 44827 44828 44829 44830 44831 44832 44952 45028 45029 45030 45031 45033 45040 45041 " +
    "45080 45600 45665 45666 45667 45712 45900 45901 45902 45903 45904 45905 45906 " +
    "45907 45908 45909 45910 46015 46018 46067 46102 46146 46173 " +
    "46268 46269 46270 46278 46279 46336 46345 46346 46351 46358 46394 " +
    "46432 46463 46464 46465 46472 " +
    "46491 46530 46545 46564 46567 46568 46575 46628 46632 46719 46720 " +
    "46755 46805 46890 46930 47111 47120 47349 " +
    "47370 47401 47430 47431 47432 47438 47439 47568 47569 47621 47623 47624 " +
    "47625 47626 47680 47690 47918 47946 48063 48065 48126 48165 48166 48170 48171 " +
    "48174 48176 48263 48264 48422 48433 48458 48459 48460 48480 48487 " +
    "48518 48519 48834 48837 48842 48880 48882 48883 48884 48900 " +
    "48939 48955 49570 49571 49954 49966 49970 " +
    // Maerklin H0 (older articles), see DQ-38
    "26553 26562 26565 26569 26571 26578 26579 26591 26602 26603 26731 44083 44139 44140 " +
    "44198 44199 44200 44201 44202 44205 44206 44207 44208 44209 44210 44212 44213 44220 44231 " +
    "44310 44420 44452 44504 44592 44600 44700 44735 44810 44812 44813 44814 45089 45090 45097 " +
    "45250 45251 45252 45260 45642 45644 45645 45649 45653 45654 45655 45656 45657 45658 45659 " +
    "45660 45661 45662 46024 46056 46068 46069 46080 46082 46084 46085 46086 46088 " +
    "46095 46097 46098 46099 46142 46143 46144 46145 46160 46190 46199 46206 " +
    "46263 46265 46266 46331 46341 46342 46343 46344 46426 46436 46455 46457 46458 46461 " +
    "46533 46541 46542 46543 46544 46548 46565 46626 46775 46779 46806 " +
    "47075 47367 47404 47458 47562 47566 47723 47724 47873 " +
    "48056 48058 48110 48112 48114 48159 48164 48273 48274 48294 48410 48411 " +
    "48412 48415 48416 48431 48432 48434 48457 48486 48505 48507 48508 48510 48516 48613 48615 " +
    "48616 48617 48640 48771 48772 48773 48774 48778 48779 48800 48811 48814 " +
    "48948 49955 49967 " +
    // Minitrix, see DQ-39
    "11617 11631 11632 11636 15000 15002 15061 15070 15074 15094 15179 15220 " +
    "15280 15285 15286 15300 15301 15302 15303 15304 15363 15365 15401 15416 " +
    "15418 15419 15421 15443 15447 15448 15457 15463 15464 15476 15516 15550 " +
    "15553 15555 15564 15638 15649 15659 15666 15667 15668 15678 15706 15715 15732 " +
    "15821 15925 15926 15927 15954 15956 15959 15994 18081 18084 18085 18098 18226 18266 " +
    "18267 18290 18291 18297 18430 18722 18723 18726 18922 18923 18924 18926 " +
    "18971 18979 18991 18994 " +
    // Covered wagon of an unnamed "Dresden" type in a Minitrix coach set, see DQ-41
    "15681 " +
    // Fleischmann N, see DQ-39
    "781210 781290 809005 820532 820802 820803 822301 822914 822920 823305 823606 823702 " +
    "825736 825746 825810 825811 825812 825813 825814 825816 825817 825818 825819 825820 " +
    "826002 826003 826205 826304 826708 830352 830353 830356 " +
    "830359 831407 832601 834802 835705 836304 837706 838101 " +
    "838312 838313 838321 841010 841402 841601 842003 842615 845605 845707 845708 845709 " +
    "845710 845711 845712 846007 848027 848028 848029 851502 859902 880904 880905 880906 " +
    "880907 880909 881222 881224 881810 881907 6260032 6260125 6270124 " +
    "6660018 6660021 6660031 6660032 6660034 6660042 6660043 6660044 6660057 6660058 " +
    "6660061 6660068 6660071 6660073 6660077 6660096 6660107 6660120 6660127 6660128 " +
    "6660145 6660148 6660152 6660154 6660156 6660157 6660158 6660167 6660170 6660171 " +
    "6660172 6660184 6660200 " +
    // Goods wagons of the Leipzig-Dresden railway in the Saxonia set, see DQ-43
    "58105 58205 " +
    // Piko H0 wagons, see DQ-44
    "24502 24503 24505 24506 24508 24509 24512 24514 24515 24518 24520 24522 24523 24524 " +
    "24526 24529 24530 24531 24532 24535 24537 24538 24540 24541 24542 24544 24546 24549 " +
    "24551 24554 24555 24557 24561 24563 24565 24603 24612 24613 24627 24628 24629 24630 " +
    "24633 24642 27702 27708 27711 27712 27713 27714 27715 27716 27723 27725 27729 27730 " +
    "27731 27732 27734 27735 27736 27737 27752 27753 27754 28301 28309 28316 28327 28328 " +
    "28329 28330 28331 28332 28347 53139 54179 54189 54191 54194 54196 54278 54304 54305 " +
    "54308 54314 54315 54318 54320 54345 54346 54424 54443 54450 54451 54457 54495 54497 " +
    "54503 54519 54531 54538 54539 54598 54599 54620 54626 54698 54759 54909 54912 54988 " +
    "57639 57701 57702 57703 57705 57708 57709 57715 57716 57717 57719 57754 57782 58228 " +
    "58398 58405 58493 58726 58777 58926 58962 58968 58970 58983 58984 58993 58997 " +
    "95354 95355 95356 95357 95359 95362 95755 95756 96637 96638 97124 97136 97155 97156 " +
    "97157 97163 97306").split(" "));
  const seen = new Set<string>();
  const used = new Set<string>();
  for (const [name, scale] of [["h0-roco", 87], ["h0-roco-ac", 87], ["n-piko", 160], ["h0-trix", 87], ["h0-maerklin", 87],
    ["h0-piko", 87], ["h0-piko-ac", 87], ["n-minitrix", 160], ["n-fleischmann", 160]] as const) {
    for (const a of read("vehicles", name).articles) {
      // Sets without a list of their wagons carry the category themselves
      for (const u of a.units ?? [{ kind: "CAR", ...a }]) {
        // Goods train brake vans count as baggage cars
        if (u.prototypeRef) used.add(u.prototypeRef);
        if (name === "n-fleischmann" && a.src === "fleischmann-n-archiv-2026-12-27") continue;
        if (a.src === "maerklin-archiv-2026-12-28" || a.src === "trix-archiv-2026-12-28" || a.src === "minitrix-archiv-2026-12-28") continue;
        if ((name === "h0-roco" || name === "h0-roco-ac") && a.src === "roco-h0-archiv-2026-12-27") continue;
        if (a.src === "piko-archiv-2026-12-28") continue;
        if (u.kind !== "CAR" || !freight.has(u.category)) continue;
        if (!u.prototypeRef) {
          assert.ok(open.has(a.article), `${name}:${a.article} ${u.name ?? ""}`);
          seen.add(a.article);
          continue;
        }
        const p = prototypes.get(u.prototypeRef);
        if (!p) continue;
        used.add(p.id);
        // Wagons with a brake platform are up to 0.7 m longer than the documented base length
        if (u.lengthMm && p.lengthMm) {
          // Minitrix 15150 has the brakeman's cab, that version of the type is 7.3 m long, see DQ-39.
          // Minitrix 18718 is a shortened model of the named type, see DQ-48
          const limit = ["n-minitrix:15150", "n-minitrix:18718"].includes(a.id) ? 0.12 : 0.09;
          assert.ok(Math.abs(u.lengthMm * scale / p.lengthMm - 1) < limit, `${a.article} ${u.lengthMm} mm / ${p.id}`);
        }
      }
    }
  }
  // Narrow gauge, gauge 0, Roco N/H0e/TT and Trix Express H0 have their own tests, see DQ-54, DQ-55, DQ-57a, DQ-57b, DQ-57c and DQ-58a
  for (const name of ["h0m-bemo", "h0e-bemo", "0m-bemo", "h0-bemo", "h0-bemo-ac", "0-lenz", "n-roco", "h0e-roco", "tt-roco", "h0f-busch", "tt-busch", "g-train-line-45", "h0-trix-express", "h0-fleischmann", "h0-fleischmann-ac", "h0-esu", "h0-esu-ac", "g-esu", "tt-tillig", "h0-tillig", "h0m-tillig", "h0e-tillig", "h0-brawa", "h0-brawa-ac", "n-brawa", "g-lgb", "1-km1", "0-km1", "z-maerklin", "1-maerklin", "h0-sudexpress", "h0-sudexpress-ac", "n-sudexpress", "tt-sudexpress", "h0-liliput", "h0-liliput-ac", "h0e-liliput", "n-liliput", "h0-jaegerndorfer", "h0-jaegerndorfer-ac", "n-jaegerndorfer", "g-piko", "tt-piko"])
    for (const a of read("vehicles", name).articles) for (const u of a.units ?? []) if (u.prototypeRef) used.add(u.prototypeRef);
  assert.deepEqual([...open].filter(n => !seen.has(n)), []);
  assert.deepEqual([...prototypes.keys()].filter(id => !used.has(id)), []);
});

test("DQ-35: Piko N models match the documented size of their prototypes", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const catalog = read("vehicles", "n-piko");
  const byArticle = new Map<string, any>(catalog.articles.map((a: any) => [a.article, a]));
  assert.ok(catalog.articles.length >= 372);
  const conflicting: string[] = [];
  // Catalog lengths that differ from the prototype by 3 to 5 %, see DQ-35
  const off = new Set("40222 40228 40235 40540 40541 40542 40543 40544 40545".split(" "));
  for (const a of catalog.articles) {
    if (a.src === "piko-archiv-2026-12-28") continue;
    // Printed lengths that contradict each other, the lettering of the model or the prototype
    if (a.certainty === "CONFLICTING") conflicting.push(a.article);
    else for (const [ref, length] of [[a.prototypeRef, a.setLengthMm], ...a.units.map((u: any) => [u.prototypeRef, u.lengthMm])]) {
      const p = prototypes.get(ref);
      if (!p?.lengthMm || !length) continue;
      const deviation = Math.abs(length * 160 / p.lengthMm - 1);
      assert.ok(deviation < (off.has(a.article) ? 0.05 : 0.03), `${a.article} ${length} mm / ${ref}`);
      assert.equal(off.has(a.article), deviation >= 0.03, a.article);
    }
    for (const u of a.units) {
      const p = prototypes.get(u.prototypeRef ?? a.prototypeRef);
      if (!p) continue;
      for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.article} ${r} / ${p.id}`);
      for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.article} ${e} / ${p.id}`);
    }
  }
  assert.deepEqual(conflicting, ("40274 40370 40371 40374 40375 40378 40379 40710 40711 40712 40713 40714 40715 " +
    "40716 40717 40718 40719 40900 40901 40906 94147").split(" "));
  // NS 1100 before and after the rebuild with crash noses
  assert.equal(byArticle.get("40370").units[0].prototypeRef, "rail-plus:ns-1100-ursprung");
  assert.equal(byArticle.get("40372").units[0].prototypeRef, "rail-plus:ns-1100");
  const maerklin = read("vehicles", "h0-maerklin").articles;
  for (const n of ["30130", "30131", "38110", "38111"]) {
    assert.equal(maerklin.find((a: any) => a.article === n).units[0].prototypeRef, "rail-plus:ns-1100-ursprung", n);
  }
});

test("DQ-36: Trix H0 models match the documented size, railways and eras of their prototypes", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const catalog = read("vehicles", "h0-trix");
  const byArticle = new Map<string, any>(catalog.articles.map((a: any) => [a.article, a]));
  assert.ok(catalog.articles.length >= 881);
  // Shortened trains and model lengths that differ by 3 % or more, see DQ-36
  const off = new Set(("22047 22048 22049 22065 22077 22183 22256 22262 22271 22274 22277 22403 22471 22602 22676 " +
    "22809 22835 22843 22844 22846 22849 22880 22966 22971 24050 24992 25015 25100 25350 25435 " +
    "25810 25811 25875 25976 25978").split(" "));
  const seen = new Set<string>();
  for (const a of catalog.articles) {
    for (const u of a.units ?? []) {
      const p = prototypes.get(u.prototypeRef);
      if (!p) continue;
      if (u.lengthMm && p.lengthMm && Math.abs(u.lengthMm * 87 / p.lengthMm - 1) >= 0.03) {
        assert.ok(off.has(a.article), `${a.article} ${u.lengthMm} mm / ${p.id}`);
        seen.add(a.article);
      }
      // Light Mikado in Santa Fe lettering, a livery without a documented prototype
      if (a.article !== "22591" && p.railwayRefs) {
        for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.article} ${r} / ${p.id}`);
      }
      if (p.eras) for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.article} ${e} / ${p.id}`);
    }
  }
  assert.deepEqual([...off].filter(n => !seen.has(n)), []);
  // Short and long Oppeln box cars are two types
  assert.equal(byArticle.get("24823").units[0].prototypeRef, "freight-cars:gs-oppeln");
  assert.equal(byArticle.get("25532").units[0].prototypeRef, "de-rail:br-52-frostschutz");
  const maerklin = read("vehicles", "h0-maerklin").articles;
  for (const [n, id] of [["37946", "rail-plus:sj-t44"], ["39913", "rail-plus:up-challenger-oel"], ["39958", "de-rail:br-724-003"]]) {
    assert.equal(maerklin.find((a: any) => a.article === n).units[0].prototypeRef, id, n);
  }
});

test("DQ-37: Maerklin H0 models match the documented size, railways and eras of their prototypes", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const catalog = read("vehicles", "h0-maerklin");
  const byArticle = new Map<string, any>(catalog.articles.map((a: any) => [a.article, a]));
  assert.ok(catalog.articles.length >= 2042);
  // Shortened trains and model lengths that differ by 3 % or more, see DQ-37, DQ-38 and DQ-42
  const off = new Set(("30111 30130 30131 36340 36348 37015 37016 37018 37117 37119 37300 37304 37340 37347 37351 " +
    "37423 37754 37775 37776 37875 38015 38350 38462 38463 39030 39082 39101 39435 39436 39438 " +
    "39705 39714 39716 39718 39810 39811 39812 44500 46027 46238 46239 46370 46371 46373 47302 " +
    "47412 48423 48424 " +
    "36140 36341 36342 36640 36641 37116 37204 37205 37260 37268 37269 37348 37349 37356 37359 " +
    "37671 37676 37677 37777 44113 45098 45099 46049 46372 47405 47417 47419 47952 48111 48113 48115 48160 " +
    "48162 48509 48513 48759").split(" "));
  // Fictional liveries that name a railway the type never belonged to
  const fictional = new Set("36025 36647 37149 37217 39904 47811 48345 48423 48424 48425 48426".split(" "));
  // Museum and advertising wagons without a named owner, some of them in a later era than the type
  const museum = new Set("45023 47323 48190 48509 48511 48512 48513".split(" "));
  const seen = new Set<string>();
  for (const a of catalog.articles) {
    for (const u of a.units ?? []) {
      const p = prototypes.get(u.prototypeRef);
      if (!p) continue;
      if (u.lengthMm && p.lengthMm && Math.abs(u.lengthMm * 87 / p.lengthMm - 1) >= 0.03) {
        assert.ok(off.has(a.article), `${a.article} ${u.lengthMm} mm / ${p.id}`);
        seen.add(a.article);
      }
      for (const r of u.railwayRefs ?? []) {
        if (!p.railwayRefs || p.railwayRefs.includes(r)) continue;
        assert.ok(fictional.has(a.article) || museum.has(a.article), `${a.article} ${r} / ${p.id}`);
        seen.add(a.article);
      }
      if (p.eras && !museum.has(a.article)) {
        for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.article} ${e} / ${p.id}`);
      }
    }
  }
  assert.deepEqual([...off, ...fictional, ...museum].filter(n => !seen.has(n)), []);
  // These sets hold twice as many wagons as their Trix counterparts
  assert.deepEqual(["46210", "46230"].map(n => byArticle.get(n).units.length), [24, 12]);
  // Double traction set: only one of the two locomotives has a decoder
  const pair = byArticle.get("37602");
  assert.equal(pair.setLengthMm, 450);
  assert.deepEqual(pair.units.map((u: any) => [u.lengthMm, u.digital?.decoder]), [[225, "INSTALLED"], [225, undefined]]);
});

test("DQ-37: function keys follow the manual, not the row of the product page", () => {
  const read = (name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", "vehicles", name + ".omrail.json"), "utf8")).articles;
  for (const name of ["h0-maerklin", "h0-trix"]) {
    for (const a of read(name)) {
      for (const u of a.units ?? []) {
        const functions: { key: number }[] | undefined = u.digital?.functions;
        if (!functions) continue;
        assert.ok(a.manualUrl, `${a.id} has function keys without a manual`);
        const keys = functions.map(f => f.key);
        assert.equal(new Set(keys).size, keys.length, `${a.id} assigns a key twice`);
      }
    }
  }
  const keys = (name: string, article: string) => read(name).find((a: any) => a.article === article)
    .units.find((u: any) => u.digital?.functions).digital.functions.map((f: any) => f.key);
  assert.deepEqual(keys("h0-trix", "22176"), [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.deepEqual(keys("n-minitrix", "16297"), [0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.deepEqual(keys("h0-maerklin", "36353"), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15]);
});

test("DQ-38: older Maerklin H0 articles keep the facts that were checked by hand", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const byArticle = new Map<string, any>(read("vehicles", "h0-maerklin").articles.map((a: any) => [a.article, a]));
  const unit = (n: string, i = 0) => byArticle.get(n).units[i];
  // The road number decides the electrical system: MRCE 193 874 to 879 are AC locomotives
  assert.equal(unit("36194").prototypeRef, "de-rail:br-193-ac");
  // Wuerttemberg T 3 is a type of its own, not the Prussian T 3
  assert.equal(unit("36140").prototypeRef, "de-rail:t-3-wue");
  // A former Bavarian milk van called Geh 20 is not the interchangeable G 20
  assert.deepEqual([2, 3].map(i => unit("48816", i).prototypeRef), Array(2).fill("freight-cars:gk-bay-372"));
  // Permanently coupled pairs are one unit with the length over both wagons
  assert.deepEqual(["48009", "48854"].map(n => [byArticle.get(n).units.length, unit(n).lengthMm]), [[1, 266], [1, 266]]);
  // Keys with gaps: the manual lists f0 and f4 only, the sound wagon starts at f1
  assert.deepEqual(unit("36501").digital.functions.map((f: any) => f.key), [0, 4]);
  assert.deepEqual(unit("44083", 2).digital.functions.map((f: any) => f.key), [1, 2, 3, 4]);
  // Without a readable manual there is no function list
  for (const n of ["37225", "37320", "37323", "37417", "37756", "37862", "37912"]) {
    assert.ok(byArticle.get(n).units.some((u: any) => u.digital?.decoder === "INSTALLED"), n);
    assert.ok(byArticle.get(n).units.every((u: any) => !u.digital?.functions), n);
  }
  // The prototypes added for these articles are in use
  const used = new Set([...byArticle.values()].flatMap((a: any) => (a.units ?? []).map((u: any) => u.prototypeRef)));
  for (const id of ["de-rail:br-81", "de-rail:br-628-2", "de-rail:e-69-02", "de-rail:t-3-wue", "ch-at-rail:rh-1012",
    "ch-at-rail:rae-tee-ii", "ch-at-rail:snb-d-1-3", "rail-plus:sncb-25", "rail-plus:sj-rc2", "rail-plus:sj-rc3",
    "rail-plus:sj-dm", "rail-plus:mak-de-1002", "rail-plus:alco-pa", "freight-cars:fas-126", "freight-cars:hbils-297",
    "freight-cars:rs-683", "freight-cars:x-erfurt", "freight-cars:sm-augsburg", "freight-cars:v-hamburg",
    "freight-cars:laae-540"]) assert.ok(used.has(id), id);
});

test("DQ-39: N scale freight wagons keep the facts that were checked by hand", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(read("prototypes", "freight-cars").prototypes.map((p: any) => [p.id, p]));
  const articles = (name: string) => new Map<string, any>(read("vehicles", name).articles.map((a: any) => [a.article, a]));
  const minitrix = articles("n-minitrix");
  const fleischmann = articles("n-fleischmann");
  const lengths = (a: any) => a.units.map((u: any) => u.lengthMm);
  // Mixed sets used to carry the average on every wagon, now the wagons add up to the printed total
  for (const [catalog, n] of [[minitrix, "15286"], [minitrix, "18722"], [fleischmann, "6660013"], [fleischmann, "6660044"],
    [fleischmann, "6660096"], [fleischmann, "6660119"], [fleischmann, "880908"], [fleischmann, "880909"]] as const) {
    const a = catalog.get(n);
    assert.equal(lengths(a).reduce((x: number, y: number) => x + y, 0), a.setLengthMm, n);
    assert.ok(new Set(lengths(a)).size > 1, n);
  }
  // The printed total of 162 mm does not fit four silo wagons, so there is no length per wagon
  assert.deepEqual([minitrix.get("15087").setLengthMm, minitrix.get("15087").certainty, lengths(minitrix.get("15087"))],
    [162, "CONFLICTING", [undefined, undefined, undefined, undefined]]);
  // The printed length is that of one wagon here and that of the coupled pair there
  assert.deepEqual([lengths(fleischmann.get("831514")), lengths(fleischmann.get("833507"))], [[88, 88], [88, 88]]);
  // Two container wagons coupled with a rod are one unit, as in the other articles with this model
  for (const n of ["823302", "823303", "823304", "823306", "823307"]) {
    assert.deepEqual(fleischmann.get(n).units.map((u: any) => [u.lengthMm, u.prototypeRef]), [[110, "freight-cars:laabkkmms-588"]], n);
  }
  // Several types fit these models, or the only type found has other dimensions
  for (const n of ["6660107", "825813", "830356", "6660154"]) {
    assert.ok(fleischmann.get(n).units.every((u: any) => !u.prototypeRef), n);
  }
  // Model lengths that differ from the prototype by 3 % or more, see DQ-39 and DQ-48
  const off = new Set(("15150 15270 15283 15364 15366 15410 15411 15544 15567 18021 18224 18718 18722 823302 823303 823304 " +
    "823306 823307 827008 827112 881804 881914 6660046 6660106").split(" "));
  const seen = new Set<string>();
  for (const a of [...minitrix.values(), ...fleischmann.values()]) {
    for (const u of a.units ?? []) {
      const p = prototypes.get(u.prototypeRef);
      if (!p?.lengthMm || !u.lengthMm || Math.abs(u.lengthMm * 160 / p.lengthMm - 1) < 0.03) continue;
      assert.ok(off.has(a.article), `${a.article} ${u.lengthMm} mm / ${p.id}`);
      seen.add(a.article);
    }
  }
  assert.deepEqual([...off].filter(n => !seen.has(n)), []);
  // Types without a documented length have none, instead of the length of a model
  for (const id of ["kkt-57", "es-045", "gllmghs-37", "ibblps-8256", "dampfschneeschleuder-henschel"]) {
    assert.equal(prototypes.get("freight-cars:" + id).lengthMm, undefined, id);
  }
});

test("DQ-40: coaches are linked to one prototype per type with documented dimensions", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const catalog = read("prototypes", "passenger-cars");
  const prototypes = new Map<string, any>(catalog.prototypes.map((p: any) => [p.id, p]));
  assert.equal(prototypes.size, 407);
  for (const p of prototypes.values()) {
    assert.ok(catalog.sources[p.src], p.id);
    // No documented length: the drawing says so instead of showing a guess as a fact
    assert.equal(!p.lengthMm, /Länge nicht belegt/.test(p.note ?? ""), p.id);
  }
  const names = ["h0-roco", "h0-roco-ac", "h0-trix", "h0-maerklin", "n-minitrix", "n-fleischmann", "n-piko", "h0-piko", "h0-piko-ac"];
  const catalogs = new Map<string, any>(names.map(n => [n, read("vehicles", n)]));
  const unit = (c: string, n: string, i = 0) => {
    const a = catalogs.get(c).articles.find((x: any) => x.article === n);
    return a.units?.[i] ?? a;
  };
  // Exact scale models that differ from the prototype by 3 % or more, see DQ-40, DQ-41 and DQ-49
  const off = new Set(("h0-roco:6200274 n-minitrix:11628 n-minitrix:18474 n-minitrix:15377 n-minitrix:15459 " +
    "n-minitrix:15880 n-minitrix:15887 n-piko:40660 n-piko:40661 n-piko:40663 n-piko:40672 " +
    "n-piko:40664 n-piko:40665 n-piko:40666 n-piko:40667 n-piko:40669 n-piko:40670 n-piko:40671 n-fleischmann:6260109").split(" "));
  // Maerklin and Trix shorten their coaches to these lengths
  const shortened = new Set([220, 230, 240, 260, 264, 265, 265.3, 267, 268, 270, 271, 273, 275, 282, 282.5, 283, 285, 286, 301]);
  // Roco shortens its ICE 1 coaches as well, see DQ-46
  const short = new Set(["h0-roco:54273", "h0-roco:54274"]);
  const seen = new Set<string>(), used = new Set<string>();
  let links = 0;
  for (const [name, c] of catalogs) {
    const scale = name.startsWith("n-") ? 160 : 87;
    for (const a of c.articles) {
      for (const u of a.units?.length ? a.units : [a]) {
        const p = prototypes.get(u.prototypeRef);
        if (!p) continue;
        links++;
        used.add(p.id);
        for (const r of u.railwayRefs ?? []) if (r !== "railway:private") assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
        for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
        if (!p.lengthMm || !u.lengthMm) continue;
        const d = u.lengthMm * scale / p.lengthMm - 1;
        if (Math.abs(d) < 0.03) continue;
        if (name === "h0-trix" || name === "h0-maerklin") assert.ok(d < 0 && shortened.has(u.lengthMm), `${a.id} ${u.lengthMm} mm / ${p.id}`);
        else if (name.startsWith("h0-piko")) assert.equal(a.certainty, "CONFLICTING", a.id);
        else if (short.has(a.id)) assert.equal(u.lengthMm, 264, a.id);
        else { assert.ok(off.has(a.id) && Math.abs(d) < 0.05, `${a.id} ${u.lengthMm} mm / ${p.id}`); seen.add(a.id); }
      }
    }
  }
  assert.ok(links >= 1650, String(links));
  assert.deepEqual([...off].filter(n => !seen.has(n)), []);
  // Narrow gauge, gauge 0, Roco N/H0e/TT and Trix Express H0 have their own tests, see DQ-54, DQ-55, DQ-57a, DQ-57b, DQ-57c and DQ-58a
  for (const name of ["h0m-bemo", "h0e-bemo", "0m-bemo", "h0-bemo", "h0-bemo-ac", "0-lenz", "n-roco", "h0e-roco", "tt-roco", "h0f-busch", "tt-busch", "g-train-line-45", "h0-trix-express", "h0-fleischmann", "h0-fleischmann-ac", "h0-esu", "h0-esu-ac", "g-esu", "tt-tillig", "h0-tillig", "h0m-tillig", "h0e-tillig", "h0-brawa", "h0-brawa-ac", "n-brawa", "g-lgb", "1-km1", "0-km1", "z-maerklin", "1-maerklin", "h0-sudexpress", "h0-sudexpress-ac", "n-sudexpress", "tt-sudexpress", "h0-liliput", "h0-liliput-ac", "h0e-liliput", "n-liliput", "h0-jaegerndorfer", "h0-jaegerndorfer-ac", "n-jaegerndorfer", "g-piko", "tt-piko"])
    for (const a of read("vehicles", name).articles) for (const u of a.units ?? []) if (u.prototypeRef) used.add(u.prototypeRef);
  assert.deepEqual([...prototypes.keys()].filter(id => !used.has(id)), []);
  // UIC-Y and its revision Y/B 70 share body and dimensions: one prototype per class, not two
  assert.deepEqual([0, 1, 3].map(i => unit("h0-maerklin", "42980", i).prototypeRef),
    ["passenger-cars:bdmse-y", "passenger-cars:bme-y", "passenger-cars:abme-y"]);
  assert.ok(![...prototypes.values()].some(p => /Y\/B/.test(p.class)));
  // The type is named in the text about the prototype only
  assert.equal(unit("h0-maerklin", "42652").prototypeRef, "passenger-cars:icr-a");
  assert.equal(unit("h0-maerklin", "43510").prototypeRef, "passenger-cars:eurofima-1kl");
  assert.equal(unit("n-minitrix", "15085").prototypeRef, "passenger-cars:ec-bpm");
  // Same body, other name: DB renumberings, class changes of 1956 and sister cars of other railways
  assert.equal(unit("h0-maerklin", "42500").prototypeRef, "passenger-cars:ab4ue-28");
  assert.equal(unit("n-fleischmann", "864707").prototypeRef, "passenger-cars:wlabmh-174");
  // The second Railjet generation is a different construction
  assert.ok(prototypes.has("passenger-cars:rj-bmpz") && prototypes.has("passenger-cars:rj2-bmpz"));
  // 23.7 m fits EW I and EW II alike: no guess
  for (const n of ["6200279", "6200281"]) assert.equal(unit("h0-roco", n).prototypeRef, undefined, n);
  // CD Apmz 143 on the body of a DB Bpmz: the text about the model is no evidence for the prototype
  assert.equal(unit("h0-maerklin", "43762").prototypeRef, undefined);
});

test("DQ-41: Minitrix coach sets list every car with its own type", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const articles = new Map<string, any>(read("vehicles", "n-minitrix").articles.map((a: any) => [a.article, a]));
  const prototypes = new Map<string, any>(read("prototypes", "passenger-cars").prototypes.map((p: any) => [p.id, p]));
  const refs = (n: string) => articles.get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  const coach = new Set(["PASSENGER", "DINING", "SLEEPING", "BAGGAGE", "CONTROL_TRAILER"]);
  // Car lengths add up to the printed length of the set wherever all of them are known
  let sets = 0;
  for (const a of articles.values()) {
    if (!a.setLengthMm || !(a.units?.length > 1)) continue;
    if (!a.units.some((u: any) => coach.has(u.category)) || a.units.some((u: any) => u.kind !== "CAR")) continue;
    // The set data live on the cars, not twice
    for (const k of ["category", "railwayRefs", "eras", "lighting", "prototypeRef"]) assert.equal(a[k], undefined, `${a.id} ${k}`);
    if (a.units.some((u: any) => !u.lengthMm)) continue;
    sets++;
    const sum = a.units.reduce((n: number, u: any) => n + u.lengthMm, 0);
    assert.ok(Math.abs(sum - a.setLengthMm) <= 1, `${a.id} ${sum} / ${a.setLengthMm}`);
  }
  assert.ok(sets >= 77, String(sets));
  // Mixed sets used to be linked by their first car only
  assert.deepEqual(refs("18219"), ["sncf-uic-a9", "sncf-vru", "sncf-uic-b10"]);
  assert.deepEqual(refs("18298"), ["dbpza-753", "dabpza-758"]);
  // No independent source for the type: the car is listed, the link stays open
  assert.deepEqual(refs("15426"), ["eurofima-1kl", "bpmz-291", "bpmz-291", "wrmz-137", undefined]);
  // Bvmkz 856 was rebuilt from the first class Eurofima coach, not from Bvmz 185
  for (const [c, n] of [["h0-trix", "23060"], ["h0-maerklin", "43660"]]) {
    const a = read("vehicles", c).articles.find((x: any) => x.article === n);
    const u = (a.units ?? [a]).map((x: any) => x.prototypeRef);
    assert.ok(u.includes("passenger-cars:eurofima-1kl") && !u.includes("passenger-cars:bvmz-185"), a.id);
  }
  // The source gives 26.8 m for other double-deck cars, 24.7 m for the second class EW II only
  for (const id of ["dbpza-780", "dbpza-682", "dapza-687", "ew-ii-ab"])
    assert.equal(prototypes.get("passenger-cars:" + id).lengthMm, undefined, id);
  // 781 has high entrances, 780 low ones
  assert.ok(!prototypes.get("passenger-cars:dbpza-780").aliases.includes("DBpza 781"));
  // One name, one prototype
  const names = [...prototypes.values()].flatMap((p: any) => [p.class, ...(p.aliases ?? [])]);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});

test("DQ-42: freight wagon prototypes carry the values of their own type", () => {
  const doc = JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", "prototypes", "freight-cars.omrail.json"), "utf8"));
  const p = new Map<string, any>(doc.prototypes.map((x: any) => [x.code, x]));
  const axles = (c: string) => p.get(c).appearance.wheels.map((w: any) => w.pos * p.get(c).lengthMm);
  const near = (value: number, expected: number, c: string) => assert.ok(Math.abs(value - expected) <= 5, `${c} ${value}`);
  // The sources give the loading width of these wagons, not the width of the body
  for (const c of ["rlmmps-650", "rlmmps-651", "sdgkms-707", "sammp-705", "roos-639"])
    assert.equal(p.get(c).appearance.widthMm, undefined, c);
  // 4,400 mm is the tipping position; 23.6 t and 1976 belong to R(p)s 689; 80 km/h is the loaded speed
  assert.equal(p.get("fans-128").appearance.heightMm, 3512);
  assert.deepEqual([p.get("rs-684").weightTonnes, p.get("rs-684").builtFrom], [25.7, 1970]);
  assert.equal(p.get("f-z-120").vmaxKmh, 100);
  // Values that the source gives for another type or for all types together
  assert.equal(p.get("ibdlps-383").weightTonnes, undefined);
  assert.equal(p.get("ddm-9880").vmaxKmh, undefined);
  // Lengths that were marked as undocumented, with their axle distances
  for (const [c, length, outer] of [["falns-182", 12540, 9300], ["talns-968", 12540, 9300],
    ["sm-augsburg", 14400, 8000], ["v-hamburg", 9100, 4500], ["laaers-560", 31000, 25160]] as [string, number, number][]) {
    assert.equal(p.get(c).lengthMm, length, c);
    near(axles(c).at(-1) - axles(c)[0], outer, c);
  }
  near(axles("laaprs-4395")[1] - axles("laaprs-4395")[0], 9000, "laaprs-4395");
  // Same type number, other wagon: the 22,240 mm of the former DR Rs-u 679 are not the length of Res-x 679
  assert.equal(p.get("res-x-679").lengthMm, undefined);
  // A missing length is always named, and never claimed where a length is given
  for (const x of doc.prototypes)
    assert.equal(/Länge nicht belegt/.test(x.note ?? ""), x.lengthMm === undefined, x.code);
});

test("the mute function has the same label in all vehicle catalogs", () => {
  const dir = path.join(REPO_ROOT, "data", "vehicles");
  let count = 0;
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".omrail.json"))) {
    for (const a of JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")).articles ?? [])
      for (const u of a.units ?? []) for (const f of u.digital?.functions ?? []) {
        assert.equal(f.label === "Lautlos", f.role === "SOUND_FADE", `${a.id} F${f.key}`);
        if (f.role === "SOUND_FADE") count++;
      }
  }
  assert.ok(count >= 303);
});

test("DQ-43: Piko H0 models match the documented size, railways and eras of their prototypes", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const dc = read("vehicles", "h0-piko").articles.filter((a: any) => a.src !== "piko-archiv-2026-12-28");
  const ac = read("vehicles", "h0-piko-ac").articles.filter((a: any) => a.src !== "piko-archiv-2026-12-28");
  assert.deepEqual([dc.length, ac.length], [1782, 437]);
  const byArticle = new Map<string, any>([...dc, ...ac].map((a: any) => [a.article, a]));
  assert.equal(byArticle.size, 2219, "an article number belongs to one power system");
  // Four-part sets of longer trains, the ICE 3 is described by its end car
  const partial = new Set("51400 51401 51402 51403 51404 51406 57305 96720 96724".split(" "));
  // Eras as printed in the catalog that the prototype did not reach, see DQ-43
  const printed = new Set("52896 52897 52898 96724".split(" "));
  const seen = new Set<string>(), seenEra = new Set<string>();
  let conflicting = 0;
  for (const a of byArticle.values()) {
    let off = false;
    const flagged = a.certainty === "CONFLICTING" || a.units.some((u: any) => u.certainty === "CONFLICTING");
    for (const [ref, length] of [[a.prototypeRef, a.setLengthMm], ...a.units.map((u: any) => [u.prototypeRef, u.lengthMm])]) {
      const p = prototypes.get(ref);
      if (p?.lengthMm && length && Math.abs(length * 87 / p.lengthMm - 1) >= 0.03) off = true;
    }
    if (flagged) conflicting++;
    if (partial.has(a.article)) seen.add(a.article);
    // A printed length that contradicts the prototype is marked, and nothing else is
    assert.equal(off, flagged || partial.has(a.article), a.id);
    for (const u of a.units) {
      const p = prototypes.get(u.prototypeRef ?? (u.kind === "CAR" ? undefined : a.prototypeRef));
      if (!p) continue;
      if (p.railwayRefs) for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
      if (p.eras) for (const e of u.eras ?? []) {
        if (printed.has(a.article)) { assert.ok(!p.eras.includes(e), a.id); seenEra.add(a.article); }
        else assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
      }
    }
  }
  assert.equal(conflicting, 109);
  assert.deepEqual([seen.size, seenEra.size], [partial.size, printed.size]);
  // Classes that look alike or share a number
  for (const [n, id] of [["51470", "de-rail:e-94-5"], ["52924", "rail-plus:pkp-st44"], ["51364", "rail-plus:ns-1100-ursprung"],
    ["96551", "rail-plus:sncb-28"], ["97500", "rail-plus:ns-1000"], ["97416", "rail-plus:bdz-44"], ["52584", "de-rail:v-180"]]) {
    assert.equal(byArticle.get(n).units[0].prototypeRef, id, n);
  }
  assert.deepEqual(byArticle.get("58113").units.map((u: any) => u.prototypeRef),
    ["de-rail:br-141", "passenger-cars:bn-719", "passenger-cars:abn-703", "passenger-cars:bdnrzf-740"]);
  // Motor car, intermediate and control trailer of the "Blauer Blitz"
  assert.deepEqual(byArticle.get("52070").units.map((u: any) => u.traction), ["DIESEL", "NONE", "NONE"]);
});

test("DQ-44: Piko H0 wagons keep to the printed data and to documented types", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const articles: any[] = ["h0-piko", "h0-piko-ac"].flatMap(n => read("vehicles", n).articles.filter((a: any) => a.src !== "piko-archiv-2026-12-28"));
  const byArticle = new Map<string, any>(articles.map(a => [a.article, a]));
  const wagons = articles.filter(a => a.units.every((u: any) => u.kind === "CAR"));
  assert.equal(wagons.length, 762);
  // No length printed: taken over from the identical body of another Piko article and marked as such
  const assumed = new Set(("23603 28325 57650 57651 57652 57653 57654 57655 57667 57668 57669 58250 58395 58481 97302 " +
    "97303 97607 97622 97623 97625 97626 97627 97628").split(" "));
  assert.deepEqual(wagons.filter(a => a.certainty === "ASSUMED").map(a => a.article).sort(), [...assumed].sort());
  for (const a of wagons) {
    assert.ok(a.setLengthMm || a.units.every((u: any) => u.lengthMm), a.id);
    // A set is as long as its wagons
    const sum = a.units.reduce((n: number, u: any) => n + (u.lengthMm ?? NaN), 0);
    if (a.units.length > 1 && a.setLengthMm && sum) assert.ok(Math.abs(a.setLengthMm / sum - 1) < 0.02, a.id);
  }
  // Neither the catalog nor the shop gives a length
  for (const n of ["28334", "53235", "54409", "55054", "55055", "55060", "97307", "97311"]) assert.ok(!byArticle.has(n), n);
  const refs = (n: string) => byArticle.get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  // The compositions of these sets are read from the pictures
  assert.deepEqual(refs("28319"), ["abme-y", "bme-y", "bcme-y"]);
  assert.deepEqual(refs("97310"), ["corail-vu", "corail-b6du"]);
  assert.deepEqual(refs("58131"), ["es64u4", "rj-ampz", "rj-bmpz", "rj-afmpz"]);
  // Straight sides and 12.9 m: not the Polish Wap with its flared body
  for (const n of ["24526", "28329", "28332"]) assert.ok(refs(n).every((x: any) => x === undefined), n);
  assert.deepEqual(refs("58291"), ["fals-wap", "fals-wap"]);
  // The kitchen car of the Intercityrijtuig is a type of its own
  assert.ok(!read("prototypes", "passenger-cars").prototypes.find((p: any) => p.code === "icr-b").aliases.includes("ICR BKD"));
});

test("DQ-45: sets of Fleischmann N, Roco H0 and Piko N name the type of every car they can prove", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const names = ["n-fleischmann", "h0-roco", "h0-roco-ac", "n-piko"];
  const catalogs = new Map<string, any>(names.map(n => [n, new Map(read("vehicles", n).articles.map((a: any) => [a.article, a]))]));
  const refs = (c: string, n: string) => catalogs.get(c).get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  const passenger = new Map<string, any>(read("prototypes", "passenger-cars").prototypes.map((p: any) => [p.code, p]));

  // Mixed sets: one type per car, in the order of the article
  assert.deepEqual(refs("n-fleischmann", "6260132"), ["bdms-273", "abm-225", "bm-234"]);
  assert.deepEqual(refs("n-fleischmann", "814713"), ["plan-w", "plan-w", "plan-w"]);
  assert.deepEqual(refs("h0-roco", "6200049"), ["plan-d-ab", "plan-d-c", "plan-d-c", "plan-d-rd"]);
  assert.deepEqual(refs("h0-roco", "74044"), ["eurofima-2kl", "eurofima-1kl", "wrmz-88-70"]);
  assert.deepEqual(refs("n-piko", "94339"), ["corail-a9c9", "corail-b7c7"]);

  // Three Aüm and one dining car, not four Aüm
  assert.deepEqual(refs("n-fleischmann", "881910"), [undefined, undefined, undefined, "wr4ue-39"]);
  // The leaflet shows a pair of three-axle coaches and two old ones: four cars, 324 mm in all
  assert.equal(catalogs.get("n-fleischmann").get("6260114").units.length, 4);
  // A printed set length is stored once and not as an average per car
  for (const a of catalogs.get("n-fleischmann").values()) {
    const lengths = (a.units ?? []).map((u: any) => u.lengthMm);
    if (lengths.length < 2 || lengths.some((l: any) => !l)) continue;
    if (a.setLengthMm) assert.ok(Math.abs(lengths.reduce((n: number, l: number) => n + l, 0) - a.setLengthMm) <= 1, a.id);
    assert.ok(new Set(lengths).size > 1 || Number.isInteger(lengths[0]), `${a.id} ${lengths[0]}`);
  }

  // Wrong links of earlier packages: narrow gauge, two-axle, old four-axle and centre-door coaches
  // (DQ-50 found the right types of the narrow gauge and the ČSD coaches)
  for (const r of refs("h0-roco", "6240007")) assert.doesNotMatch(r, /^schlieren/);
  assert.equal(refs("h0-roco", "6200050")[3], undefined);
  assert.deepEqual(refs("h0-roco", "6200037"), ["c4i-30", "c4i-30"]);
  for (const n of ["6200108", "6200109", "6200110"]) {
    const a = catalogs.get("h0-roco").get(n);
    assert.equal((a.units?.[0] ?? a).prototypeRef, undefined, n);
  }
  assert.deepEqual(refs("h0-roco", "6200022"), ["ew-iv-a", "ew-ii-b", "ew-ii-b"]);
  assert.ok(!passenger.get("schlieren-bp").aliases.includes("B4ipho"));

  // AC and DC versions of the same set share their types
  for (const n of ["0144", "0148", "0248", "0250", "0320"])
    assert.deepEqual(refs("h0-roco", "621" + n), refs("h0-roco-ac", "622" + n), n);
});

test("DQ-46: coach sets of Maerklin H0 and Trix H0 name the type of every car they can prove", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const names = ["h0-maerklin", "h0-trix", "h0-roco", "n-fleischmann", "n-minitrix"];
  const catalogs = new Map<string, any>(names.map(n => [n, new Map(read("vehicles", n).articles.map((a: any) => [a.article, a]))]));
  const refs = (c: string, n: string) => {
    const a = catalogs.get(c).get(n);
    return (a.units ?? [a]).map((u: any) => u.prototypeRef?.split(":")[1]);
  };
  const passenger = new Map<string, any>(read("prototypes", "passenger-cars").prototypes.map((p: any) => [p.code, p]));

  // Trailers of train sets have their own prototype, the power cars keep theirs
  assert.deepEqual(refs("h0-maerklin", "37790"), ["tgv-pos", "tgv-reseau-endwagen", "tgv-reseau-endwagen", "tgv-pos"]);
  assert.deepEqual(refs("h0-trix", "22381"), ["tgv-duplex", "tgv-duplex-endwagen", "tgv-duplex-endwagen", "tgv-duplex"]);
  assert.deepEqual(refs("h0-maerklin", "36712"), ["ice-2", "ice-2-mittelwagen", "ice-2-mittelwagen", "ice-2-steuerwagen"]);
  assert.deepEqual(refs("n-fleischmann", "7760014"), Array(3).fill("ice-1-mittelwagen"));

  // One prototype per construction: renamed coaches of DB and DR share it
  assert.deepEqual(refs("h0-trix", "23321"), ["ci-28", "ci-28", "d-21"]);
  assert.deepEqual(refs("h0-trix", "23307"), ["bc-21"]);
  assert.deepEqual(refs("n-minitrix", "18724"), ["bc-21", "d-21", "d-21", "pwi-30"]);
  assert.deepEqual(refs("h0-maerklin", "42259").filter((c: string) => c === "ccue-bay-08").length, 2);
  // Class 2 and 3 of the Prussian three-axle coaches: DB renamed B3 to A3 and C3 to B3 in 1956
  assert.deepEqual(refs("h0-maerklin", "42046"), ["c3-pr", "b3-pr", "c3-pr", "c3-pr"]);
  assert.deepEqual(refs("h0-maerklin", "26195").slice(1), ["b3-pr", "c3-pr", "c3-pr"]);

  // Same set in both catalogs, same types
  for (const [m, t] of [["43320", "24609"], ["42795", "24793"], ["41101", "24809"], ["26360", "21360"], ["43385", "23133"]])
    assert.deepEqual(refs("h0-maerklin", m), refs("h0-trix", t), `${m} / ${t}`);

  // Shared bogies: the middle car sits on the bogies of its neighbours
  for (const c of ["tgv-reseau-mittelwagen", "tgv-duplex-mittelwagen", "giruno-mittelwagen", "vt-10-5-mittelwagen"])
    assert.equal(passenger.get(c).appearance.wheels.length, 2, c);

  // Type not proven: the car is listed, the link stays open
  for (const [c, n] of [["h0-maerklin", "42470"], ["h0-maerklin", "42981"], ["h0-maerklin", "42980"],
    ["h0-maerklin", "43476"], ["h0-trix", "23394"]])
    assert.ok(refs(c, n).includes(undefined), `${c}:${n}`);
});

test("DQ-47: freight sets of Maerklin H0 keep the facts that were checked by hand", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const catalogs = new Map<string, any>();
  const refs = (c: string, n: string) => {
    if (!catalogs.has(c)) catalogs.set(c, new Map(read("vehicles", c).articles.map((a: any) => [a.article, a])));
    return catalogs.get(c).get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  };
  const freight = new Map<string, any>(read("prototypes", "freight-cars").prototypes.map((p: any) => [p.code, p]));

  // Shimmns 708 has telescopic hoods, Shimmns 718 a tarpaulin. Both were swapped from DQ-33 to DQ-46
  assert.match(freight.get("shimmns-708").name, /Teleskophauben/);
  assert.match(freight.get("shimmns-718").name, /Schiebeplane/);
  for (const c of ["h0-maerklin", "h0-trix", "h0-roco", "h0-piko", "n-fleischmann"]) {
    for (const a of read("vehicles", c).articles) for (const u of a.units ?? [a]) {
      const code = u.prototypeRef?.split(":")[1], name = `${a.name} ${u.name ?? ""}`;
      if (!code?.startsWith("shimmns-7")) continue;
      if (/hauben/i.test(name)) assert.equal(code, "shimmns-708", `${c}:${a.article}`);
      if (/plane/i.test(name)) assert.equal(code, "shimmns-718", `${c}:${a.article}`);
    }
  }
  assert.deepEqual([refs("h0-maerklin", "47200"), refs("h0-maerklin", "47039")[1]], [["shimmns-718"], "shimmns-708"]);

  // Ore wagons "Saarbruecken": the height of the body decides, IIId is the highest and Id the lowest
  for (const [c, n, code] of [["h0-maerklin", "46210", "ootz-41"], ["h0-trix", "24129", "ootz-41"],
    ["h0-maerklin", "46230", "ootz-43"], ["h0-trix", "24122", "ootz-43"], ["n-minitrix", "15013", "ootz-43"],
    ["h0-maerklin", "46221", "ootz-44"], ["h0-trix", "24120", "ootz-44"]])
    assert.deepEqual([...new Set(refs(c, n))], [code], `${c}:${n}`);

  // The road numbers on the models are in the lists of jernbanen.dk; the pressure gas wagon has no documented length
  assert.deepEqual(refs("h0-maerklin", "48834"), ["gs-oppeln", "ial-dsb", "o-nuernberg", "tf-dsb", undefined]);
  // Bavarian wagons by the sheets of the official list
  assert.deepEqual(refs("h0-maerklin", "46085"),
    [undefined, "om-breslau", "gefluegelwagen-bay-433", undefined, undefined, "nml-bay-281", "g-kassel"]);
  assert.deepEqual(refs("h0-maerklin", "45250"), ["bierwagen-bay-422", "bierwagen-bay-422", undefined]);
  // Two different wagons, the average of the set length is not the length of either
  for (const n of ["46405", "46407"]) {
    assert.deepEqual(refs("h0-maerklin", n), ["ks-446", "res-687"], n);
    assert.ok(catalogs.get("h0-maerklin").get(n).units.every((u: any) => u.lengthMm === undefined), n);
  }
  // Type not proven: the wagon is listed, the link stays open
  for (const n of ["46067", "46457", "46533", "47370", "48273", "48431", "48480", "48811", "48842"])
    assert.ok(refs("h0-maerklin", n).includes(undefined), n);
});

test("DQ-48: freight sets of Trix H0 and Minitrix keep the facts that were checked by hand", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const catalogs = new Map<string, any>(["h0-maerklin", "h0-trix", "n-minitrix", "n-fleischmann"]
    .map(c => [c, new Map(read("vehicles", c).articles.map((a: any) => [a.article, a]))]));
  const refs = (c: string, n: string) =>
    catalogs.get(c).get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  const freight = new Map<string, any>(read("prototypes", "freight-cars").prototypes.map((p: any) => [p.code, p]));

  // Bavarian wagons by the sheets of the official list, the road numbers are on the models
  assert.deepEqual(["kranwagen-bay-460", "hrz-bay-339", "ssk-koeln"].map(c => freight.get(c).lengthMm), [7400, 9224, 13300]);
  assert.deepEqual(refs("n-minitrix", "15000").slice(1), ["hrz-bay-339", "ssw-koeln", "kranwagen-bay-460", undefined]);
  assert.deepEqual(refs("h0-maerklin", "26603").slice(1),
    ["hrz-bay-339", "hrz-bay-339", undefined, "kranwagen-bay-460", undefined]);
  for (const n of ["828506", "828507"]) assert.deepEqual([...new Set(refs("n-fleischmann", n))], ["ssk-koeln"], n);
  // Riveted tank wagons of the DWV and welded ones in the same set family are different types
  for (const [c, n] of [["h0-trix", "24170"], ["h0-maerklin", "46467"], ["h0-maerklin", "46502"]])
    assert.deepEqual([...new Set(refs(c, n))], ["verbands-kesselwagen"], n);
  assert.equal(refs("h0-trix", "24022")[2], "leichtbaukesselwagen-uerdingen");

  // Sets that used to be one entry, or had more wagons than the text and the picture
  for (const [n, count, total] of [["15001", 3], ["15070", 6], ["15419", 4], ["15448", 3], ["15464", 3], ["15516", 5],
    ["15678", 4, 152], ["15715", 5], ["18290", 2], ["18723", 3, 372], ["18726", 3]] as const) {
    const a = catalogs.get("n-minitrix").get(n);
    assert.equal(a.units.length, count, n);
    if (total) assert.equal(a.setLengthMm, total, n);
  }
  assert.deepEqual(catalogs.get("n-minitrix").get("15651").units.map((u: any) => u.railwayRefs),
    [["railway:millet"], ["railway:sbb"], ["railway:hupac"]]);
  // Type not proven: the wagon is listed, the link stays open
  for (const [c, n] of [["n-minitrix", "15302"], ["n-minitrix", "15401"], ["n-minitrix", "15715"], ["n-minitrix", "18726"],
    ["n-minitrix", "15994"], ["h0-trix", "24116"], ["h0-trix", "24367"], ["h0-trix", "24547"]])
    assert.ok(refs(c, n).includes(undefined), n);
});

test("DQ-49: Fleischmann N coaches follow the captions printed below the pictures", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const articles = new Map<string, any>(read("vehicles", "n-fleischmann").articles.map((a: any) => [a.article, a]));
  const units = (n: string) => articles.get(n).units ?? [articles.get(n)];
  const refs = (n: string) => units(n).map((u: any) => u.prototypeRef?.split(":")[1]);
  const coaches = new Map<string, any>(read("prototypes", "passenger-cars").prototypes.map((p: any) => [p.code, p]));

  // Riveted and welded express coaches are different types with different lengths
  assert.deepEqual(["c4i-30", "c4i-36", "bc4i-37"].map(c => coaches.get(c).lengthMm), [20960, 20860, 21035]);
  for (const n of ["867506", "6260020", "867711", "867713", "6260063"]) assert.deepEqual(refs(n), ["c4i-36"], n);
  assert.deepEqual(refs("6260067"), ["bc4i-37", "c4i-36", "c4i-36"]);
  assert.deepEqual(["bryl-446", "c4-pr-04", "bc4-pr-04"].map(c => coaches.get(c).lengthMm), [26400, 18550, 18550]);
  for (const n of ["781209", "781289"])
    assert.deepEqual(refs(n), ["br-78", "c4-pr-04", "bc4-pr-04", "c4-pr-04"], n);
  // Twelve compartments in the picture: series 8500, the ten of the series 8000 second class do not fit
  assert.deepEqual([refs("863901"), refs("863902")], [["renfe-aa-8000"], ["renfe-bb-8500"]]);
  // Wide windows of the second class tell the type of 1963 from the one of 1954
  for (const n of ["863922", "863923", "6260070", "6260071"]) assert.deepEqual(refs(n), ["bm-234"], n);
  // A later flyer corrects the captions of the first one
  assert.deepEqual(units("881915").map((u: any) => u.name), ["Avmz", "Bpmbz", "Bpmz", "Bpmz"]);
  assert.deepEqual(refs("881915"), ["avmz-111", "bpmz-291", "bpmz-291", "bpmz-291"]);
  // Names were cut off
  for (const a of articles.values()) assert.doesNotMatch(a.name, /Eilzugwage$|2\. K$/, a.id);

  // Several types fit, or there is no independent source: the link stays open
  for (const n of ["863920", "6260068", "861204", "6260044", "862901", "862902", "6260099", "813908", "805304"]) assert.deepEqual(refs(n), [undefined], n);
  for (const n of ["6260004", "6260019", "6260054", "6260104", "881901", "881903", "881910", "881912"])
    assert.ok(refs(n).includes(undefined), n);
});

test("DQ-50: Roco H0 coaches are linked only where body and source name one type", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const articles = new Map<string, any>(read("vehicles", "h0-roco").articles.map((a: any) => [a.article, a]));
  const refs = (n: string) => (articles.get(n).units ?? [articles.get(n)]).map((u: any) => u.prototypeRef?.split(":")[1]);
  const coaches = new Map<string, any>(read("prototypes", "passenger-cars").prototypes.map((p: any) => [p.code, p]));

  // Control cars are a type of their own, the intermediate car no longer carries their name
  for (const n of ["6210193", "6210087", "74047", "6200200"]) assert.equal(refs(n)[0], "bmpz-s", n);
  assert.equal(coaches.get("bmpz-l").aliases.includes("Bmpz-s"), false);
  // Every trailer sold with the railcar M 152.0 / 810 is linked, and the single one too
  for (const a of articles.values())
    (a.units ?? []).forEach((u: any, i: number) => {
      if (a.units[0].prototypeRef === "rail-plus:csd-m152-0" && u.name === "Beiwagen") assert.equal(refs(a.article)[i], "btax-780", a.id);
    });
  assert.deepEqual(refs("74242"), ["btax-780"]);
  assert.equal(coaches.get("btax-780").lengthMm, 13970);
  // Height and wheelbase as in the source, which gives no width
  const m152 = read("prototypes", "rail-plus").prototypes.find((p: any) => p.code === "csd-m152-0").appearance;
  for (const x of [m152, coaches.get("btax-780").appearance]) {
    assert.deepEqual([x.heightMm, x.widthMm], [3500, undefined]);
    assert.ok(Math.abs((x.wheels[1].pos - x.wheels[0].pos) * 13970 - 8000) < 5);
  }
  // 949 mm fit three coaches of 241 mm and the short van of 19,680 mm, not the express van
  assert.deepEqual(refs("6200056"), ["pw4i-31", "c4i-30", "c4i-30", "c4i-30"]);
  assert.equal(coaches.get("pw4i-31").lengthMm, 19680);
  // 118 mm is the freight train van Pwgs 41, 137 mm the van rebuilt with the ribbed body
  for (const n of ["74220", "74221", "74225", "6200101"]) assert.deepEqual(refs(n), ["pwgs-41"], n);
  assert.deepEqual(["6200050", "6200316", "6600434"].map(n => refs(n)[0]), ["pwgs-41", "diho", "diho"]);
  // Narrow gauge: 760 mm, no length without a source
  for (const c of ["bi-s", "b4ip-s", "ab4ip-s", "bd4ip-s"])
    assert.deepEqual([coaches.get(c).gaugeMm, coaches.get(c).lengthMm], [760, undefined], c);
  assert.deepEqual(refs("6240007"), ["b4ip-s", "ab4ip-s", "b4ip-s"]);
  assert.deepEqual(refs("6240006"), ["b4ip-s", "b4ip-s", "bd4ip-s"]);

  // Several types fit, or there is no independent source: the link stays open
  for (const n of ["6200092", "6200108", "6200125", "6200279", "6200285", "6200328", "6210307", "6600417"])
    assert.deepEqual(refs(n), [undefined], n);
  for (const n of ["74011", "74193", "6200036", "6200055", "6200112", "6200132", "6200292"]) assert.ok(refs(n).includes(undefined), n);
});

test("DQ-51: width and height of locomotives follow the cited source", () => {
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus"].flatMap(name => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", "prototypes", name + ".omrail.json"), "utf8")).prototypes).map((p: any) => [p.code, p]));
  const size = (code: string) => {
    assert.ok(prototypes.has(code), code);
    const { widthMm, heightMm } = prototypes.get(code).appearance;
    return [widthMm, heightMm];
  };
  // Copied from a similar class before, now the values of the class itself
  assert.deepEqual(size("koef-3"), [2990, 3305]);
  assert.deepEqual(size("rh-2095"), [2404, 3351]);
  assert.deepEqual(size("cd-742-modernisiert"), [3130, 4472]);
  // Italian source: length x height x width
  assert.deepEqual(size("fs-225-6000"), [3030, 3260]);
  // One article, several designs: each takes the values of its own column
  assert.deepEqual(size("br-145"), [2978, 4385]);
  assert.deepEqual(size("br-147"), [2977, 4283]);
  assert.deepEqual(size("vectron-dc"), [3010, 4250]);
  assert.deepEqual(size("vectron-de"), [3020, 4220]);
  // The height belongs to another car or another design, so it stays open
  assert.deepEqual(size("br-462"), [2820, undefined]);
  assert.deepEqual(size("br-628-4"), [2850, undefined]);
  // Nothing in the source: no value instead of a borrowed one
  for (const code of ["br-18-3", "traxx-ms3", "cd-749", "robel-54-22", "up-challenger-oel", "flirt-3-5", "fs-e444r"])
    assert.deepEqual(size(code), [undefined, undefined], code);
});

test("DQ-52: older locomotives have documented dimensions and a real source", () => {
  const catalogs = ["de-rail", "ch-at-rail", "rail-plus"].map(name => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", "prototypes", name + ".omrail.json"), "utf8")));
  const prototypes = new Map<string, any>(catalogs.flatMap(c => c.prototypes).map((p: any) => [p.code, p]));
  const size = (code: string) => {
    assert.ok(prototypes.has(code), code);
    const { widthMm, heightMm } = prototypes.get(code).appearance;
    return [widthMm, heightMm];
  };
  // Total height with lowered pantographs where the source gives several heights
  assert.deepEqual(size("br-103"), [3090, 4492]);
  assert.deepEqual(size("br-140"), [3060, 4495]);
  assert.deepEqual(size("br-101"), [2950, 4405]);
  // Steam locomotives: height of the roof, not of the chimney
  assert.deepEqual(size("br-38"), [2900, 4150]);
  // One article, several designs: each takes the values of its own column
  assert.deepEqual(size("br-193"), [3010, 4250]);
  assert.deepEqual(size("br-248"), [3024, 4220]);
  assert.deepEqual(size("br-249"), [3020, 4220]);
  assert.deepEqual(size("v-100"), [undefined, 3990]);
  assert.deepEqual(size("br-212"), [undefined, 4275]);
  // Contradicting sources: the value stays open
  for (const code of ["br-120", "br-120-0", "br-120-2"]) assert.deepEqual(size(code), [undefined, 3930], code);
  assert.deepEqual(size("br-111"), [undefined, 4489]);
  assert.deepEqual(size("br-515"), [2920, undefined]);
  assert.deepEqual(size("br-52-80"), [undefined, undefined]);
  // Added from another source than the article on the whole family
  assert.deepEqual(size("br-185-2"), [2978, undefined]);
  // Values of the converted class, not of the DB 212
  const rh2048 = prototypes.get("rh-2048");
  assert.deepEqual([rh2048.powerKw, rh2048.weightTonnes, rh2048.builtTo], [809, 62, 1994]);
  // No prototype rests on an unlinked note or on an unpinned Wikipedia article
  for (const c of catalogs) for (const p of c.prototypes) {
    assert.notEqual(p.src, "ref-facts", p.id);
    assert.ok(c.sources[p.src], p.id);
    assert.doesNotMatch(c.sources[p.src].url ?? "", /wikipedia\.org\/wiki\//, p.id);
  }
});

test("DQ-53: articles without a prototype are linked where an independent source names the type", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const catalogs = new Map<string, Map<string, any>>(["h0-maerklin", "h0-piko", "h0-roco", "h0-trix", "n-fleischmann", "n-minitrix"]
    .map(c => [c, new Map<string, any>(read("vehicles", c).articles.map((a: any) => [a.article, a]))]));
  const refs = (c: string, n: string) => (catalogs.get(c)!.get(n).units ?? [catalogs.get(c)!.get(n)])
    .map((u: any) => u.prototypeRef?.split(":")[1]);
  const every = (c: string, code: string, list: string) => {
    for (const n of list.split(" ")) assert.ok(refs(c, n).every((r: string) => r === code), `${c}:${n} ${refs(c, n)}`);
  };
  const prototypes = new Map<string, any>(["passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.code, p]));

  // The source lists the article numbers of the Prussian express coaches, the brochure prints "BC4ü pr09" for 878002
  every("n-fleischmann", "c4ue-pr-08", "878103 878104");
  every("n-fleischmann", "bc4ue-pr-11", "878002");
  every("n-fleischmann", "pw4ue-pr-04", "808002 6260103");
  every("h0-roco", "ab6ue-pr-06", "6200237");
  for (const c of ["abc4ue-pr-09", "bc4ue-pr-11", "c4ue-pr-08"]) assert.equal(prototypes.get(c).lengthMm, 19775, c);
  every("n-fleischmann", "bc3-pr-03", "806501 806504");
  every("n-fleischmann", "c-pr-21", "807101 807104");
  every("n-fleischmann", "pw3-pr-11", "806801 806804 6260010 6260129");
  assert.deepEqual(refs("n-fleischmann", "6260128"), ["c3-pr", "c3-pr", "c-pr-21"]);
  assert.deepEqual(refs("h0-roco", "6200254"), ["c3-pr", "c3-pr", "c-pr-21"]);
  // 160 mm is printed for the set, not half of it for each car
  const krefeld = catalogs.get("n-fleischmann")!.get("6260115");
  assert.deepEqual([krefeld.setLengthMm, krefeld.units.map((u: any) => u.lengthMm)], [160, [undefined, undefined]]);
  assert.deepEqual(refs("n-fleischmann", "6260115"), ["c3-pr", "pw3-pr-11"]);

  every("h0-roco", "fals-6650", "77019 6600071");
  every("h0-roco", "uahs-franco-belge", "6600030 6600392 6600433");
  every("n-fleischmann", "tgpps-sbb", "830310 830311 830312 831313 6660012 6660123");
  every("n-minitrix", "sgmmns-40", "18703");
  every("n-minitrix", "hbils-sbb", "15223 15307 15610 15798");
  every("h0-maerklin", "hbils-sbb", "48344");
  every("h0-maerklin", "faccnpps-48", "45805 45806");
  every("h0-roco", "schotterwagen-talbot-370", "6600265 6600269 6600283");
  every("n-fleischmann", "schotterwagen-talbot-370", "822706 6660159");
  every("n-fleischmann", "glleh-dresden", "6660033 830604 830605 830606");
  // The Swiss sliding wall wagon is longer than the German one of the same letters
  assert.deepEqual(["hbils-sbb", "hbils-297"].map(c => prototypes.get(c).lengthMm), [14610, 14020]);
  // Text and drawing of the data sheet disagree on the pivot distance
  assert.match(prototypes.get("faccnpps-48").note, /7\.640 mm/);
  for (const c of ["pw4ue-pr-04", "ab6ue-pr-06", "bc3-pr-03", "c-pr-21", "pw3-pr-11", "tgpps-sbb", "schotterwagen-talbot-370",
    "glleh-dresden"]) assert.equal(prototypes.get(c).lengthMm, undefined, c);

  // Existing prototypes that fit as well
  every("n-fleischmann", "tbis-870", "6660015 833408");
  every("h0-trix", "tdgs-930", "24169");
  every("h0-maerklin", "habbiillnss", "48055");
  assert.equal(catalogs.get("h0-piko")!.get("58741").certainty, "CONFLICTING");

  // Same length or a similar name is not enough
  for (const [c, list] of [["h0-roco", "6600044 6600195 6600218 6600328 6600395 6200240 6600255"], ["h0-maerklin", "46548 46265 48063 47430"],
    ["n-fleischmann", "6660157 6660032 822914 845605"], ["h0-piko", "24627 54189"]] as const)
    for (const n of list.split(" ")) assert.ok(refs(c, n).every((r: string) => r === undefined), `${c}:${n}`);
});

test("DQ-54: Bemo articles follow the product pages, links need an independent source", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const names = [["h0m-bemo", 87, 524], ["h0e-bemo", 87, 107], ["0m-bemo", 45, 58], ["h0-bemo", 87, 73], ["h0-bemo-ac", 87, 73]] as const;
  // Wagons without an independent source for their type
  const open = new Set(("2250259 2253212 2253253 2253262 2253264 2253271 2257190 2257196 2257226 2258101 2258106 2276308 2294111 " +
    "2294119 2294191 2294195 2294197 2296111 2296112 2296113 2296114 2296115 2296211 2296212 2296320 2296328 " +
    "2296329 2296551 2296552 2296553 2296592 3233120 3233121 3233125 3233165 3233197 3246224 3246225 3246241 " +
    "3246242 3246243 3265115 2001816 2002806 2002817 2003811 2004811 2005810 2006812 2007802 2007812 3001802 " +
    "3002800 3002821 3013803 3020800 3020812 3020857 3020858 3020867 3020890 3020895 3020896 3020897 3020898 " +
    "3020899 3021812 3021813 3021857 3021858 3021859 3021867 3022820 3022821 3022822 3022830 3022831 3022832 " +
    "3065831 9463104 9464101 9482194").split(" "));
  // The manufacturer names an era before the construction or rebuilding of the prototype
  const early = new Set(("1258115 1263202 1286116 1358115 1363202 1386116 2250106 2250108 2250109 2278103 3256101 3270116 3275208 " +
    "3275209").split(" "));
  const seen = new Set<string>(), seenEarly = new Set<string>(), all = new Map<string, any>();
  for (const [name, scale, count] of names) {
    const { articles } = read("vehicles", name);
    assert.equal(articles.length, count, name);
    for (const a of articles) {
      all.set(a.id, a);
      let off = false, linked = false;
      for (const u of a.units) {
        const p = prototypes.get(u.prototypeRef ?? a.prototypeRef);
        if (!p) continue;
        linked = true;
        for (const e of u.eras ?? []) if (!p.eras.includes(e)) { assert.ok(early.has(a.article), `${a.id} ${e} / ${p.id}`); seenEarly.add(a.article); }
        for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
        if (p.lengthMm && u.lengthMm && Math.abs(u.lengthMm * scale / p.lengthMm - 1) >= 0.0295) off = true;
      }
      if (off) assert.equal(a.certainty, "CONFLICTING", a.id);
      if (a.certainty === "CONFLICTING") assert.ok(off, a.id);
      if (!linked) { assert.ok(open.has(a.article), a.id); seen.add(a.article); }
    }
  }
  assert.deepEqual([...open].filter(n => !seen.has(n)), []);
  assert.deepEqual([...early].filter(n => !seenEarly.has(n)), []);
  const ref = (id: string) => all.get(id).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  // The long and the shortened body of the RhB railcars are two prototypes
  assert.deepEqual(ref("h0m-bemo:1268134"), ["rhb-abe-4-4-i-kurz"]);
  // Coaches of the same railway and class, but from three generations
  assert.deepEqual(ref("h0m-bemo:3244100"), ["rhb-ew-iv-bd"]);
  assert.deepEqual(ref("0m-bemo:9555137"), ["rhb-ew-i-b-kurz"]);
  assert.deepEqual(ref("h0-bemo:3647351"), ["gpe-interface-wagen"]);
  // Two and three rail versions of one model share the prototype
  for (const [dc, ac] of [["1759181", "1559181"], ["3644106", "3544106"], ["3688311", "3588311"], ["3694157", "3594157"]])
    assert.deepEqual(ref(`h0-bemo:${dc}`), ref(`h0-bemo-ac:${ac}`), dc);
  // The shop prints "Ap 1392" for the three rail version of Ap 1292
  assert.equal(all.get("h0-bemo-ac:3593157").units[0].runningNumber, "Ap 1292");
});

test("DQ-55: Lenz gauge 0 articles follow the product pages and keep doubtful links open", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const { articles } = read("vehicles", "0-lenz");
  assert.equal(articles.length, 642);
  const byId = new Map<string, any>(articles.map((a: any) => [a.article, a]));
  // Vehicles without an independent source for their type
  const open = new Set(("40182-01 41111-01 41111-02 41253-02 42139-05 42139-06 42139-07 42139-08 42139-09 42139-10 42152-09 " +
    "42152-10 42232-01 42244-01 42245-06 42246-02 42246-03 42246-04 42246-05 42246-06 42246-07 42246-08 " +
    "42310-03 42310-04 42310-05 42310-06 42310-07 42310-10 42312-03 42313-02 42314-01 42317-01 42317-02 " +
    "42317-03 42318-01 42318-02 42319-01 42319-02 42319-03 42319-04 42319-05 42320-01 42322-01").split(" "));
  // Sets with some units still open
  const partly = new Set("43136-01 43151-01 43210-01 43237-01".split(" "));
  // Wagons with a brakeman's platform, 10,800 mm according to the note of the prototype
  const brake = new Set("42131-01 42134-01 42134-02 42137-01".split(" "));
  const seen = new Set<string>(), seenPartly = new Set<string>();
  for (const a of articles) {
    let off = false, links = 0;
    for (const u of a.units) {
      const p = prototypes.get(u.prototypeRef);
      if (!p) continue;
      links++;
      for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
      for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
      if (p.lengthMm && u.lengthMm && Math.abs(u.lengthMm * 45 / p.lengthMm - 1) >= 0.0295) off = true;
    }
    if (brake.has(a.article)) { assert.ok(a.units.every((u: any) => u.lengthMm * 45 === 10800), a.id); off = false; }
    assert.equal(a.certainty === "CONFLICTING", off, a.id);
    if (!links) { assert.ok(open.has(a.article), a.id); seen.add(a.article); }
    else if (links < a.units.length) { assert.ok(partly.has(a.article), a.id); seenPartly.add(a.article); }
  }
  assert.deepEqual([...open].filter(n => !seen.has(n)), []);
  assert.deepEqual([...partly].filter(n => !seenPartly.has(n)), []);
  const ref = (n: string) => byId.get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  // The tender decides about the prototype
  assert.deepEqual(ref("40237-01"), ["br-38"]);
  assert.deepEqual(ref("40238-01"), ["br-38-wannentender"]);
  assert.deepEqual(ref("40252-01"), ["br-50-wannentender"]);
  assert.deepEqual(ref("40251-01"), ["br-50-kabinentender"]);
  // The Bavarian GtL 4/4 exists once, for the state railway, DRG, DB and Tegernsee railway
  for (const n of ["40298-01", "40298-03", "40298-05", "40298-06"]) assert.deepEqual(ref(n), ["gtl-4-4"], n);
  // From 01 102 on the class 01 has 1,000 mm leading wheels, 86 050 has the early trailing axles
  for (const n of ["40201-01", "40201-09", "40201-10", "40201-13"]) assert.deepEqual(ref(n), ["br-01"], n);
  assert.deepEqual(ref("40286-13"), ["br-86-frueh"]);
  assert.deepEqual(ref("40286-01"), ["br-86"]);
  // PRESS 218 055 is the former 218 458 of the fourth series
  assert.deepEqual(ref("40180-10"), ["br-218-4"]);
  // Omm 43 is a rebuilt wagon of its own, not an Omm 33
  assert.deepEqual(ref("42139-03"), ["omm-43"]);
  assert.deepEqual(ref("42133-01"), ["ommu-villach"]);
  assert.equal(byId.get("41160-80").setLengthMm, 855);
});

test("Fleischmann N function keys: switching direction and roles", () => {
  const doc = JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", "vehicles", "n-fleischmann.omrail.json"), "utf8"));
  const keys = (n: string) => new Map<number, any>(doc.articles.find((a: any) => a.article === n)
    .units.flatMap((u: any) => u.digital?.functions ?? []).map((f: any) => [f.key, f]));
  for (const a of doc.articles) for (const u of a.units) {
    const functions: any[] = u.digital?.functions ?? [];
    assert.equal(new Set(functions.map(f => f.key)).size, functions.length, a.id);
    for (const f of functions) {
      assert.ok(f.role, `${a.id} F${f.key}`);
    }
  }
  // "aus/ein" on the sheet: the key switches the light of this cab off. Other sheets say "ein/aus" or nothing.
  const lights = (n: string) => [...keys(n).values()].map(f => f.label)
    .filter(l => /^Spitzenlicht Führerstand [12]( aus)?$/.test(l)).sort();
  for (const n of ["721371", "721471", "721472", "721473", "724289", "724290", "724298", "733074", "733675", "733890",
    "734094", "737294", "738975", "739376", "739390", "739391", "739393", "739394", "739397", "739399", "781971"])
    assert.deepEqual(lights(n), ["Spitzenlicht Führerstand 1 aus", "Spitzenlicht Führerstand 2 aus"], n);
  for (const n of ["731398", "731399", "731471", "731571", "733172"])
    assert.deepEqual(lights(n), ["Spitzenlicht Führerstand 1", "Spitzenlicht Führerstand 2"], n);
  for (const n of ["721371", "721471", "721472"]) {
    assert.deepEqual([keys(n).get(6).role, keys(n).get(21).role], ["HORN", "DIRECT_CONTROL"], n);
    assert.equal(keys(n).size, 25, n);
  }
  assert.equal(keys("737294").get(5).label, "Führerstandstür schließen");
  assert.equal(keys("7570055").get(22).label, "Kompressor Stromabnehmer");
  assert.deepEqual([keys("725079").get(14).label, keys("725080").get(8).label], ["Dieselmotor 2 aus", "Dieselmotor 2 aus"]);
});

test("DQ-56a: Fleischmann N archive enrichment keeps wrong-class sheets open", () => {
  const doc = JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", "vehicles", "n-fleischmann.omrail.json"), "utf8"));
  const legacyArticles = doc.articles.filter((a: any) => a.src !== "fleischmann-n-archiv-2026-12-27");
  const byArt = new Map<string, any>(doc.articles.map((a: any) => [a.article, a]));
  assert.equal(legacyArticles.length, 1561);
  assert.ok(doc.articles.filter((a: any) => a.ean).length >= 1544);
  assert.ok(doc.articles.filter((a: any) => a.productUrl).length >= 1547);
  assert.ok(doc.articles.filter((a: any) => a.units.some((u: any) => u.digital?.functions?.length > 0)).length >= 303);
  for (const n of ["714570", "714573", "7170016", "724300", "732172", "739348", "740074", "7570010", "7770003"]) {
    const a = byArt.get(n);
    assert.ok(a?.ean && a?.productUrl && a?.manualUrl, n);
    assert.ok(a.units[0].digital?.functions?.length >= 10, n);
  }
  // DQ-96: two products also have a matching second sheet. Never use the first, unrelated PDF.
  for (const [n, sheet, count] of [["726089", "80781971940", 21], ["739492", "80739477940", 16]] as const) {
    const a = byArt.get(n);
    assert.ok(a.manualUrl.endsWith("/" + sheet + ".pdf"), n);
    assert.equal(a.units[0].digital.functions.length, count, n);
  }
  // Articles without a matching sheet still stay open.
  for (const n of ["708683", "737190", "731472", "734174", "7570049", "7570051", "7570089"]) {
    const a = byArt.get(n);
    assert.ok(a.units.every((u: any) => !u.digital?.functions?.length), `${n} must stay without functions`);
  }
  // Layout B uncoupling/coupling separation and omitted contradictory volume keys
  for (const [n, kOff, kOn] of [["714473", 11, 12], ["714475", 11, 12], ["737295", 7, 8]] as const) {
    const fns = new Map<number, any>(byArt.get(n).units[0].digital.functions.map((f: any) => [f.key, f]));
    assert.deepEqual([fns.get(kOff)?.label, fns.get(kOff)?.role], ["Abkuppelgeräusch", "UNCOUPLING_SOUND"], `${n} F${kOff}`);
    assert.deepEqual([fns.get(kOn)?.label, fns.get(kOn)?.role], ["Ankuppelgeräusch", "COUPLING_SOUND"], `${n} F${kOn}`);
    if (n !== "737295") {
      assert.equal(fns.has(23), false, `${n} F23`);
      assert.equal(fns.has(24), false, `${n} F24`);
    }
  }
  // Ambiguous An-/Abkuppeln and pantograph keys use OTHER
  for (const [n, k] of [["7570014", 18], ["732172", 18], ["7570002", 17], ["7570020", 17], ["7570036", 17], ["721474", 5], ["731391", 16]] as const) {
    const f = byArt.get(n).units[0].digital.functions.find((x: any) => x.key === k);
    assert.equal(f?.role, "OTHER", `${n} F${k}`);
  }
  // Ensure no unassigned dashes or leaked English/French headers in function labels
  for (const a of doc.articles) for (const u of a.units) {
    for (const f of u.digital?.functions ?? []) {
      assert.ok(!/^[-–—]+$/.test(f.label), `${a.id} F${f.key}`);
      assert.ok(!/Forced braking|Driver’s cabin light|Rapid switches on|must be deactivated/i.test(f.label), `${a.id} F${f.key}: ${f.label}`);
    }
  }
});

test("DQ-57a: Roco N articles follow the product pages and keep doubtful links open", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const { articles } = read("vehicles", "n-roco");
  assert.equal(articles.length, 96);
  const byId = new Map<string, any>(articles.map((a: any) => [a.article, a]));
  const open = new Set(("24028 24029 24030 24031 24032 24033 24042 24265 24390 24391 24398 " +
    "24433 24455 24456 24466 24467 24468 24482 24510 24549 24552 25581 " +
    "25651 25652 25653 25654 25659 25675 25685").split(" "));
  // 23386 and 23387 print 127 mm (one car) for a two-car railcar set
  const setConflict = new Set(["23386", "23387"]);
  const seen = new Set<string>();
  for (const a of articles) {
    let off = setConflict.has(a.article), linked = Boolean(a.prototypeRef);
    for (const u of a.units) {
      const p = prototypes.get(u.prototypeRef ?? a.prototypeRef);
      if (!p) continue;
      linked = true;
      for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
      for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
      if (p.lengthMm && u.lengthMm && Math.abs(u.lengthMm * 160 / p.lengthMm - 1) >= 0.0295) off = true;
    }
    assert.equal(a.certainty === "CONFLICTING", off, a.id);
    if (!linked) { assert.ok(open.has(a.article), a.id); seen.add(a.article); }
  }
  assert.deepEqual([...open].filter(n => !seen.has(n)), []);
  const ref = (n: string) => byId.get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  // DB BR 232 (143 mm in N = 22.88 m) is V 320 001, not DR 132
  assert.deepEqual(ref("23268"), ["v-320"]);
  assert.deepEqual(ref("23385"), ["et-90"]);
  assert.deepEqual(ref("23386"), ["et-85", "es-85"]);
  assert.deepEqual(ref("23387"), ["et-85", "es-85"]);
  assert.equal(byId.get("23390").prototypeRef, "de-rail:eta-180");
  assert.equal(byId.get("23391").prototypeRef, "de-rail:eta-180");
  assert.deepEqual(ref("23393"), ["e-44-5"]);
  assert.deepEqual(ref("23435"), ["d-311"]);
  assert.deepEqual(ref("23402"), ["br-150"]);
  assert.equal(byId.get("23402").certainty, "ASSUMED");
  assert.equal(byId.get("24432").certainty, "ASSUMED");
  assert.deepEqual(ref("24026"), ["samms-710", "samms-710", "samms-710"]);
  assert.deepEqual(ref("24038"), ["shimmns-708", "shimmns-708"]);
  assert.deepEqual(ref("24040"), ["faals-150", "faals-150", "faals-150"]);
  assert.deepEqual(ref("24312"), ["brbumh-282"]);
  assert.deepEqual(ref("24472"), ["corail-vtu"]);
  assert.deepEqual(ref("24493"), ["bm-234"]);
  assert.deepEqual(ref("24511"), ["c4i-36"]);
  assert.deepEqual(ref("24513"), ["bc4i-37"]);
  assert.deepEqual(ref("25129"), ["mdyg-986"]);
});

test("DQ-58a: Trix Express H0 catalog links verified prototypes and keeps doubtful articles open", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const catalog = read("vehicles", "h0-trix-express");
  assert.equal(catalog.powerSystem, "3L-DC");
  assert.equal(catalog.scale, "H0");
  assert.equal(catalog.scaleRatio, 87);
  assert.equal(catalog.gaugeMm, 16.5);
  assert.equal(catalog.articles.length, 51);
  const byId = new Map<string, any>(catalog.articles.map((a: any) => [a.article, a]));
  const open = new Set("31163 31164 32248 33017 33725 33914 33916 33919 33921 33922 33954 33955 33963 33964 33965 33967".split(" "));
  const seen = new Set<string>();
  for (const a of catalog.articles) {
    let linked = false;
    for (const u of a.units) {
      const p = prototypes.get(u.prototypeRef);
      if (!p) continue;
      linked = true;
      if (p.eras) for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
      if (p.railwayRefs) for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
      if (!p.lengthMm || !u.lengthMm) continue;
      const dev = Math.abs(u.lengthMm * 87 / p.lengthMm - 1);
      if (a.article === "32399") {
        assert.equal(a.certainty, "CONFLICTING", a.id);
        assert.ok(dev >= 0.03, a.id);
      } else if (u.prototypeRef.startsWith("passenger-cars:") && u.lengthMm === 264) {
        // Shortened 1:100 coaches (Mimara)
        assert.ok(u.lengthMm * 87 < p.lengthMm, a.id);
      } else if (u.prototypeRef.startsWith("freight-cars:")) {
        assert.ok(dev < 0.09, `${a.id} ${u.lengthMm} mm / ${p.id}`);
      } else {
        assert.ok(dev < 0.03, `${a.id} ${u.lengthMm} mm / ${p.id}`);
      }
    }
    if (!linked) {
      assert.ok(open.has(a.article), a.id);
      seen.add(a.article);
    }
  }
  assert.deepEqual([...open].filter(n => !seen.has(n)), []);
  const ref = (n: string) => byId.get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  assert.deepEqual(ref("31161"), ["gosa-z1"]);
  assert.deepEqual(ref("31162"), ["gosa-z1"]);
  assert.deepEqual(ref("33951"), ["kran-bauart-100", undefined, undefined]);
  assert.deepEqual(ref("31347"), ["v-100", "es-050", "es-050", "es-050"]);
  assert.deepEqual(ref("33006"), ["c4ue-38"]);
  assert.deepEqual(ref("31167"), ["k-verbandsbauart", "k-verbandsbauart"]);
  assert.deepEqual(ref("33966"), ["k-verbandsbauart", "k-verbandsbauart"]);
  assert.deepEqual(ref("33968"), ["k-verbandsbauart", "k-verbandsbauart"]);
  assert.equal(byId.get("32399").certainty, "CONFLICTING");
  for (const n of ["32021", "32161", "32441"]) {
    assert.equal(byId.get(n).units[0].digital?.functions?.length, 16, n);
  }
});

test("DQ-57b: Roco H0e catalog links verified narrow-gauge prototypes and keeps doubtful articles open", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const catalog = read("vehicles", "h0e-roco");
  assert.equal(catalog.scale, "H0");
  assert.equal(catalog.scaleRatio, 87);
  assert.equal(catalog.gaugeMm, 9);
  assert.equal(catalog.powerSystem, "2L-DC");
  assert.equal(catalog.articles.length, 170);
  const byId = new Map<string, any>(catalog.articles.map((a: any) => [a.article, a]));
  const assumed = new Set("33211 33224 33226 33227 33228 33255 33265 34019 34026 34027 34028 34029 34090 34528 34529 34535".split(" "));
  const open = new Set(("31027 31029 31030 31031 31034 31035 33206 33207 33208 33209 33238 33241 33242 " +
    "33314 33315 34030 34040 34041 34042 34043 34048 34049 34060 34061 34062 34063 34064 34065 34068 " +
    "34090 34498 34499 34515 34559 34575 34589 34599 34600 34601 34602 34603 34604 34607 34620 34622 " +
    "5130001 5140001 5150001 6640008").split(" "));
  const seenOpen = new Set<string>();
  let fnTables = 0;
  for (const a of catalog.articles) {
    assert.equal(a.certainty === "ASSUMED", assumed.has(a.article), a.id);
    assert.equal(a.certainty === "CONFLICTING", a.article === "33253", a.id);
    let linked = false;
    for (const u of a.units) {
      const fns = u.digital?.functions;
      if (fns?.length) {
        fnTables++;
        for (const f of fns) {
          assert.ok(!/^[-–—]+$/.test(f.label), `${a.id} F${f.key}`);
          if (f.label === "Lautlos") assert.equal(f.role, "SOUND_FADE", `${a.id} F${f.key}`);
          if (f.label === "An-/Abkuppeln" || /^Pantograph /.test(f.label)) assert.equal(f.role, "OTHER", `${a.id} F${f.key}`);
        }
      }
      const p = prototypes.get(u.prototypeRef);
      if (!p) continue;
      linked = true;
      if (p.eras) for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
      if (p.railwayRefs) for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
      if (p.lengthMm && u.lengthMm) {
        const dev = Math.abs(u.lengthMm * 87 / p.lengthMm - 1);
        if (a.article === "33253") assert.ok(dev >= 0.03, a.id);
        else if (u.prototypeRef.startsWith("freight-cars:")) assert.ok(dev < 0.09, `${a.id} ${u.lengthMm} mm / ${p.id}`);
        else assert.ok(dev < 0.03, `${a.id} ${u.lengthMm} mm / ${p.id}`);
      }
    }
    if (!linked) { assert.ok(open.has(a.article), a.id); seenOpen.add(a.article); }
  }
  assert.deepEqual([...open].filter(n => !seenOpen.has(n)), []);
  assert.equal(fnTables, 18);
  const ref = (n: string) => byId.get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  assert.deepEqual(ref("33236"), ["hf-110-c"]);
  assert.deepEqual(ref("33237"), ["hf-110-c"]);
  assert.deepEqual(ref("33253"), ["hf-110-c"]);
  assert.deepEqual(ref("34536"), ["oebb-ggm-s"]);
  assert.deepEqual(ref("6640001"), ["oebb-ggm-s", "oebb-ggm-s"]);
  assert.deepEqual(ref("34537"), ["oebb-oom-s"]);
  assert.deepEqual(ref("6640004"), ["oebb-oom-s", "oebb-oom-s"]);
  assert.deepEqual(ref("34580"), ["oebb-ssm-s"]);
  assert.deepEqual(ref("6640009"), ["oebb-ssm-s", "oebb-ssm-s"]);
  assert.deepEqual(ref("34571"), ["dr-rollwagen-rf4"]);
  assert.deepEqual(ref("6640002"), ["dr-rollwagen-rf4", "dr-rollwagen-rf4"]);
  assert.deepEqual(ref("6640005"), ["oebb-ww-s", "oebb-ww-s"]);
  assert.deepEqual(ref("6640007"), ["oebb-ww-s", "oebb-ww-s"]);
  assert.deepEqual(ref("33314"), [undefined]);
  assert.deepEqual(ref("33315"), [undefined]);
  assert.deepEqual(ref("33238"), [undefined]);
});

test("DQ-57c: Roco TT catalog links verified prototypes, documents exceptions, and attaches clean function tables", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const catalog = read("vehicles", "tt-roco");
  assert.equal(catalog.scale, "TT");
  assert.equal(catalog.scaleRatio, 120);
  assert.equal(catalog.gaugeMm, 12);
  assert.equal(catalog.powerSystem, "2L-DC");
  assert.equal(catalog.articles.length, 532);
  const byId = new Map<string, any>(catalog.articles.map((a: any) => [a.article, a]));
  const assumed = new Set(["37583", "37584", "37585", "37621", "6280032"]);
  const conflicting = new Set(["5190002", "5190003"]);
  const open = new Set(["37509", "37513", "37514", "37515", "37516", "6280085", "6280086"]);
  const seenOpen = new Set<string>();
  let linkedCount = 0;
  let fnTables = 0;
  for (const a of catalog.articles) {
    assert.equal(a.certainty === "ASSUMED", assumed.has(a.article), a.id);
    assert.equal(a.certainty === "CONFLICTING", conflicting.has(a.article), a.id);
    let linked = false;
    for (const u of a.units) {
      const fns = u.digital?.functions;
      if (fns?.length) {
        fnTables++;
        const keys = new Set<number>();
        for (const f of fns) {
          assert.ok(!keys.has(f.key), `${a.id} duplicate F${f.key}`);
          keys.add(f.key);
          assert.ok(f.label.trim().length > 0 && !/^[-–—]+$/.test(f.label), `${a.id} F${f.key}`);
          if (f.label === "Lautlos") assert.equal(f.role, "SOUND_FADE", `${a.id} F${f.key}`);
          if (f.label === "An-/Abkuppeln" || /^Pantograph /.test(f.label)) assert.equal(f.role, "OTHER", `${a.id} F${f.key}`);
        }
      }
      const p = prototypes.get(u.prototypeRef);
      if (!p) continue;
      linked = true;
      if (p.eras) for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
      if (p.railwayRefs) for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
      if (p.lengthMm && u.lengthMm) {
        const dev = Math.abs(u.lengthMm * 120 / p.lengthMm - 1);
        assert.ok(dev < 0.03, `${a.id} ${u.lengthMm} mm / ${p.id}`);
      }
    }
    if (linked) linkedCount++;
    else { assert.ok(open.has(a.article), a.id); seenOpen.add(a.article); }
  }
  assert.ok(linkedCount >= 520, String(linkedCount));
  assert.deepEqual([...open].filter(n => !seenOpen.has(n)), []);
  assert.ok(fnTables >= 105, String(fnTables));
  for (const id of [
    "de-rail:e-42", "de-rail:br-114-dr", "de-rail:br-241",
    "rail-plus:cz-loko-753-6",
    "passenger-cars:c4i-35a", "passenger-cars:bc4i-35a",
    "freight-cars:csd-ds-k",
  ]) {
    assert.ok(prototypes.has(id), `missing prototype ${id}`);
  }
  const ref = (n: string) => byId.get(n).units.map((u: any) => u.prototypeRef?.split(":")[1]);
  assert.equal(byId.get("6680066").units[0].kind, "CAR");
  assert.equal(byId.get("6680066").units[0].category, "FLAT");
  assert.deepEqual(ref("6680066"), ["sdgnss-t5"]);
  assert.deepEqual(ref("7580027"), ["e-42"]);
  assert.deepEqual(ref("7380036"), ["cz-loko-753-6"]);
  assert.deepEqual(ref("36221"), ["br-241"]);
  assert.deepEqual(ref("36302"), ["br-114-dr"]);
  assert.deepEqual(ref("6280001"), ["c4i-35a", "c4i-35a", "bc4i-35a"]);
  assert.deepEqual(ref("6680042"), ["csd-ds-k"]);
  assert.deepEqual(ref("6680043"), ["csd-ds-k"]);
  assert.deepEqual(ref("6680044"), ["csd-ds-k"]);
  assert.deepEqual(ref("37509"), [undefined]);
  assert.deepEqual(ref("6280086"), [undefined]);
});

test("DQ-58b: Busch H0f/TT and Train Line 45 G catalogs link verified prototypes and keep doubtful articles open", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  for (const id of [
    "de-rail:lkm-ns-2f", "de-rail:bba-b-360", "de-rail:nwe-99-590",
    "de-rail:nwe-99-610", "de-rail:ghe-t1", "ch-at-rail:rhb-gmf-4-4", "ch-at-rail:rhb-tmf-2-2",
  ]) {
    assert.ok(prototypes.has(id), `missing prototype ${id}`);
  }
  const h0f = read("vehicles", "h0f-busch");
  assert.equal(h0f.scale, "H0");
  assert.equal(h0f.gaugeMm, 6.5);
  assert.equal(h0f.articles.length, 55);
  const ttb = read("vehicles", "tt-busch");
  assert.equal(ttb.scale, "TT");
  assert.equal(ttb.gaugeMm, 12);
  assert.equal(ttb.articles.length, 36);
  const tl45 = read("vehicles", "g-train-line-45");
  assert.equal(tl45.scale, "G");
  assert.equal(tl45.scaleRatio, 22.5);
  assert.equal(tl45.gaugeMm, 45);
  assert.equal(tl45.articles.length, 81);
  let fnTables = 0;
  for (const [cat, ratio] of [[h0f, 87], [ttb, 120], [tl45, 22.5]] as const) {
    for (const a of cat.articles) {
      for (const u of a.units) {
        const fns = u.digital?.functions;
        if (fns?.length) {
          fnTables++;
          for (const f of fns) {
            if (f.label === "Lautlos") assert.equal(f.role, "SOUND_FADE", `${a.id} F${f.key}`);
          }
        }
        const p = prototypes.get(u.prototypeRef);
        if (!p) continue;
        if (p.eras) for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
        if (p.railwayRefs) for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
        if (p.lengthMm && u.lengthMm && a.certainty !== "CONFLICTING") {
          const dev = Math.abs(u.lengthMm * ratio / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm} mm / ${p.id}`);
        }
      }
    }
  }
  assert.equal(fnTables, 14);
  const m2011302 = tl45.articles.find((a: any) => a.article === "2011302");
  assert.equal(m2011302.certainty, "CONFLICTING");
});

test("DQ-56b: Fleischmann H0 DC and AC catalogs link verified prototypes and attach clean function tables", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  for (const id of ["de-rail:br-43", "de-rail:pr-s-6", "de-rail:pr-p-6", "de-rail:pr-t-10", "de-rail:bay-d-vi", "de-rail:br-407"]) {
    assert.ok(prototypes.has(id), `missing prototype ${id}`);
  }
  const dc = read("vehicles", "h0-fleischmann");
  const ac = read("vehicles", "h0-fleischmann-ac");
  assert.equal(dc.powerSystem, "2L-DC");
  assert.equal(ac.powerSystem, "3L-AC");
  assert.equal(dc.articles.length, 785);
  assert.equal(ac.articles.length, 41);
  let fnTables = 0;
  for (const cat of [dc, ac]) {
    for (const a of cat.articles) {
      for (const u of a.units) {
        const fns = u.digital?.functions;
        if (fns?.length) {
          fnTables++;
          const keys = new Set<number>();
          for (const f of fns) {
            assert.ok(!keys.has(f.key), `${a.id} duplicate F${f.key}`);
            keys.add(f.key);
            if (f.label === "Lautlos") assert.equal(f.role, "SOUND_FADE", `${a.id} F${f.key}`);
          }
        }
        const p = prototypes.get(u.prototypeRef);
        if (!p) continue;
        if (p.eras) for (const e of u.eras ?? []) assert.ok(p.eras.includes(e), `${a.id} ${e} / ${p.id}`);
        if (p.railwayRefs) for (const r of u.railwayRefs ?? []) assert.ok(p.railwayRefs.includes(r), `${a.id} ${r} / ${p.id}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs(u.lengthMm * 87 / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} mm / ${p.id}`);
        }
      }
    }
  }
  assert.equal(fnTables, 55);
});

test("DQ-56c: Fleischmann N archive adds 1,326 articles with length-verified links and clean function tables", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const doc = read("vehicles", "n-fleischmann");
  const added = doc.articles.filter((a: any) => a.src === "fleischmann-n-archiv-2026-12-27");
  assert.equal(doc.articles.length, 2887);
  assert.equal(added.length, 1326);
  let linked = 0, fnTables = 0;
  for (const a of added) {
    assert.ok(a.productUrl && a.ean, a.id);
    for (const u of a.units) {
      if (u.digital?.functions?.length) {
        fnTables++;
        const keys = new Set<number>();
        for (const f of u.digital.functions) {
          assert.ok(!keys.has(f.key), `${a.id} duplicate F${f.key}`);
          keys.add(f.key);
          assert.ok(f.role, `${a.id} F${f.key} missing role`);
          if (f.label === "Lautlos") assert.equal(f.role, "SOUND_FADE", `${a.id} F${f.key}`);
        }
      }
      if (!u.prototypeRef) continue;
      linked++;
      const p = prototypes.get(u.prototypeRef);
      assert.ok(p, `${a.id} unknown prototype ${u.prototypeRef}`);
      if (p.lengthMm && u.lengthMm) {
        assert.ok(Math.abs(u.lengthMm * 160 / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} mm / ${p.id}`);
      }
    }
  }
  assert.ok(linked >= 240, `linked=${linked}`);
  assert.ok(fnTables >= 80, `fnTables=${fnTables}`);
});

test("DQ-59: ESU H0/G catalogs and VELMO Spur Z decoder catalog validate cleanly", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  assert.ok(prototypes.has("de-rail:voith-gravita-10-bb"), "missing de-rail:voith-gravita-10-bb");

  const esuDc = read("vehicles", "h0-esu");
  const esuAc = read("vehicles", "h0-esu-ac");
  const esuG = read("vehicles", "g-esu");
  assert.equal(esuDc.powerSystem, "2L-DC");
  assert.equal(esuAc.powerSystem, "3L-AC");
  assert.equal(esuG.powerSystem, "2L-DC");
  assert.equal(esuDc.articles.length, 93);
  assert.equal(esuAc.articles.length, 10);
  assert.equal(esuG.articles.length, 25);
  for (const cat of [esuDc, esuAc]) {
    for (const a of cat.articles) {
      for (const u of a.units) {
        if (!u.prototypeRef) continue;
        const p = prototypes.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs(u.lengthMm * 87 / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
    }
  }
  assert.ok(esuG.articles.every((a: any) => a.units.every((u: any) => !u.prototypeRef)), "shortened G models stay unlinked");

  const velmo = JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", "digital", "decoders", "velmo-decoders.omrail.json"), "utf8"));
  assert.equal(velmo.domain, "DECODER");
  assert.equal(velmo.items.length, 54);
  for (const it of velmo.items) {
    assert.ok(it.category === "LOCO" || it.category === "SOUND", it.id);
    assert.deepEqual(it.protocols, ["DCC", "SX1", "SX2"], it.id);
    assert.equal(it.nmraManufacturerId, 97, it.id);
  }
  assert.ok(velmo.items.filter((it: any) => it.dimensionsMm).length >= 45);
});

test("DQ-60: TILLIG TT/H0/H0m/H0e catalogs and five new prototypes validate cleanly", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  for (const id of ["de-rail:br-252", "de-rail:br-84", "de-rail:e-77", "de-rail:br-99-23-24", "rail-plus:ckd-t448-0"]) {
    assert.ok(prototypes.has(id), `missing prototype ${id}`);
  }
  const specs: [string, string, number, number, number][] = [
    ["tt-tillig", "TT", 120, 12, 3241],
    ["h0-tillig", "H0", 87, 16.5, 849],
    ["h0m-tillig", "H0", 87, 12, 137],
    ["h0e-tillig", "H0", 87, 9, 110],
  ];
  let totalLinked = 0;
  for (const [name, scale, denom, gauge, count] of specs) {
    const doc = read("vehicles", name);
    assert.equal(doc.scale, scale, name);
    assert.equal(doc.scaleRatio, denom, name);
    assert.equal(doc.gaugeMm, gauge, name);
    assert.equal(doc.powerSystem, "2L-DC", name);
    assert.equal(doc.articles.length, count, name);
    for (const a of doc.articles) {
      assert.ok(a.productUrl, `${a.id} missing productUrl`);
      for (const u of a.units) {
        if (!u.prototypeRef) continue;
        totalLinked++;
        const p = prototypes.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs(u.lengthMm * denom / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
    }
  }
  assert.ok(totalLinked >= 330, `totalLinked=${totalLinked}`);
});

test("DQ-61a: alias-aware locomotive and railcar linking across new catalogs keeps <3% length tolerance", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const targets: [string, number, number][] = [
    ["tt-tillig", 120, 520],
    ["h0-esu", 87, 85],
    ["h0-fleischmann", 87, 145],
  ];
  for (const [name, denom, minLinked] of targets) {
    const doc = read("vehicles", name);
    let linked = 0;
    for (const a of doc.articles) {
      for (const u of a.units) {
        if (!u.prototypeRef) continue;
        linked++;
        const p = prototypes.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs(u.lengthMm * denom / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
    }
    assert.ok(linked >= minLinked, `${name}: linked=${linked} < ${minLinked}`);
  }
});

test("DQ-61b: Gattung-aware freight and passenger wagon linking keeps <3% length tolerance", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  assert.equal(prototypes.get("freight-cars:ddm-915")?.lengthMm, 26400);
  assert.equal(prototypes.get("passenger-cars:dbza-751")?.lengthMm, 26800);
  assert.equal(prototypes.get("passenger-cars:dabza-756")?.lengthMm, 26800);
  const targets: [string, number, number][] = [
    ["tt-tillig", 120, 950],
    ["h0-tillig", 87, 150],
    ["h0-fleischmann", 87, 180],
    ["n-fleischmann", 160, 1850],
  ];
  for (const [name, denom, minLinked] of targets) {
    const doc = read("vehicles", name);
    let linked = 0;
    for (const a of doc.articles) {
      for (const u of a.units) {
        if (!u.prototypeRef) continue;
        linked++;
        if (name === "n-fleischmann" && a.src !== "fleischmann-n-archiv-2026-12-27") continue;
        const p = prototypes.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs(u.lengthMm * denom / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
    }
    assert.ok(linked >= minLinked, `${name}: linked=${linked} < ${minLinked}`);
  }
});

test("DQ-62a: Wikipedia-sourced prototypes carry verified wikidataId values", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  let withWd = 0;
  for (const p of prototypes.values()) {
    if (!p.wikidataId) continue;
    assert.match(p.wikidataId, /^Q[1-9][0-9]*$/, p.id);
    withWd++;
  }
  assert.ok(withWd >= 1000, `withWd=${withWd}`);
  assert.equal(prototypes.get("ch-at-rail:ae-6-6")?.wikidataId, "Q301942");
  assert.equal(prototypes.get("de-rail:br-01")?.wikidataId, "Q678415");
  assert.equal(prototypes.get("de-rail:voith-gravita-10-bb")?.wikidataId, "Q2530530");
  assert.equal(prototypes.get("de-rail:br-252")?.wikidataId, "Q881351");
});

test("DQ-62b: new freight wagon prototypes, deeper wagon links, and uniform set resolution keep <3% tolerance", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  for (const id of ["freight-cars:sggmrss-90", "freight-cars:faccns-126", "freight-cars:sgmmns-4505"]) {
    assert.ok(prototypes.has(id), `missing prototype ${id}`);
  }
  const specs: [string, number, number][] = [
    ["tt-tillig", 120, 1060],
    ["h0-tillig", 87, 240],
    ["n-fleischmann", 160, 1915],
    ["h0-fleischmann", 87, 190],
  ];
  for (const [name, denom, minLinked] of specs) {
    const doc = read("vehicles", name);
    let linked = 0;
    for (const a of doc.articles) {
      if (a.units.some((u: any) => u.prototypeRef)) linked++;
      if (name === "n-fleischmann" && a.src !== "fleischmann-n-archiv-2026-12-27") continue;
      for (const u of a.units) {
        if (!u.prototypeRef) continue;
        const p = prototypes.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs(u.lengthMm * denom / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
      if (a.setLengthMm && a.units.length > 1 && a.units.every((u: any) => u.prototypeRef && u.prototypeRef === a.units[0].prototypeRef)) {
        const p = prototypes.get(a.units[0].prototypeRef);
        if (p?.lengthMm) {
          assert.ok(Math.abs((a.setLengthMm / a.units.length) * denom / p.lengthMm - 1) < 0.03, `${a.id} setLen=${a.setLengthMm}`);
        }
      }
    }
    assert.ok(linked >= minLinked, `${name}: linked=${linked} < ${minLinked}`);
  }
});

test("DQ-63: railway-catalog invariants, homonyms, multilingual names, dangling-ref rejection, and clean railwayRefs migration", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const rwDoc = read("railways", "railways");
  assert.equal(rwDoc.kind, "railway-catalog");
  assert.equal(rwDoc.id, "railway");
  assert.ok(rwDoc.railways.length >= 530, `railways=${rwDoc.railways.length}`);

  const byId = new Map<string, any>(rwDoc.railways.map((r: any) => [r.id, r]));
  const qids = new Map<string, string>();
  for (const r of rwDoc.railways) {
    if (!r.wikidataId) continue;
    assert.ok(!qids.has(r.wikidataId), `duplicate wikidataId ${r.wikidataId}: ${qids.get(r.wikidataId)} / ${r.id}`);
    qids.set(r.wikidataId, r.id);
  }
  assert.ok(qids.size >= 110, `unique wikidataId count=${qids.size}`);

  // Homonyms remain separate
  assert.deepEqual(byId.get("railway:oebb")?.countries, ["AT"]);
  assert.deepEqual(byId.get("railway:oebb-ch")?.countries, ["CH"]);
  assert.notEqual(byId.get("railway:oebb")?.wikidataId, byId.get("railway:oebb-ch")?.wikidataId);
  assert.deepEqual(byId.get("railway:ns")?.countries, ["NL"]);
  assert.deepEqual(byId.get("railway:ns-us")?.countries, ["US"]);
  assert.notEqual(byId.get("railway:ns")?.wikidataId, byId.get("railway:ns-us")?.wikidataId);

  // Multilingual shortNames
  assert.equal(byId.get("railway:sbb")?.i18n?.fr?.shortName, "CFF");
  assert.equal(byId.get("railway:sbb")?.i18n?.it?.shortName, "FFS");
  assert.equal(byId.get("railway:sncb")?.i18n?.nl?.shortName, "NMBS");

  // Negative checks: dangling parentRef, self parentRef, unresolved railwayRef in prototype and vehicle
  const rwErrs: ValidationIssue[] = [];
  const rwWarns: ValidationIssue[] = [];
  const knownRw = checkRailwayCatalog(
    {
      id: "rwtest",
      railways: [
        { id: "rwtest:a", code: "a", shortName: "A", name: "A", parentRef: "rwtest:missing" },
        { id: "rwtest:b", code: "b", shortName: "B", name: "B", parentRef: "rwtest:b" },
      ],
    },
    "rwtest.omrail.json",
    rwErrs,
    rwWarns
  );
  assert.ok(rwErrs.some((e) => e.message.includes("unresolved parentRef 'rwtest:missing'")));
  assert.ok(rwErrs.some((e) => e.message.includes("parentRef cannot reference itself")));

  const pErrs: ValidationIssue[] = [];
  checkPrototypeCatalog(
    {
      id: "ptest",
      prototypes: [{ id: "ptest:x", code: "x", railwayRefs: ["railway:does-not-exist"] }],
    },
    "ptest.omrail.json",
    pErrs,
    knownRw
  );
  assert.ok(pErrs.some((e) => e.message.includes("unresolved railwayRef 'railway:does-not-exist'")));

  const vErrs: ValidationIssue[] = [];
  checkVehicleCatalog(
    {
      id: "vtest",
      sources: { s1: { type: "ASSUMED", title: "Test" } },
      articles: [
        {
          id: "vtest:1",
          article: "1",
          src: "s1",
          railwayRefs: ["railway:missing-art"],
          units: [{ lengthMm: 100, railwayRefs: ["railway:missing-unit"] }],
        },
      ],
    },
    "vtest.omrail.json",
    vErrs,
    undefined,
    knownRw
  );
  assert.ok(vErrs.some((e) => e.message.includes("unresolved railwayRef 'railway:missing-art'")));
  assert.ok(vErrs.some((e) => e.message.includes("unresolved railwayRef 'railway:missing-unit'")));

  // Zero legacy `railways` keys remain on prototypes or vehicles
  for (const dir of ["prototypes", "vehicles"]) {
    for (const file of fs.readdirSync(path.join(REPO_ROOT, "data", dir)).filter((f) => f.endsWith(".omrail.json"))) {
      const doc = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", dir, file), "utf8"));
      if (dir === "prototypes") {
        for (const p of doc.prototypes) assert.equal(p.railways, undefined, `${file}:${p.id}`);
      } else {
        assert.match(doc.name, /^(Z|N|TT|H0[efm]?|0[em]?|1|G|S|00|OO) – /, `${file}: catalog name '${doc.name}' must start with '<Spur> – '`);
        for (const a of doc.articles) {
          assert.equal(a.railways, undefined, `${file}:${a.id}`);
          for (const u of a.units ?? []) assert.equal(u.railways, undefined, `${file}:${a.id}.unit`);
        }
      }
    }
  }
});

test("DQ-65: BRAWA H0/H0-AC/N catalogs and five new de-rail prototypes validate with <3% length tolerance", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const protos = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  for (const id of ["de-rail:br-65-10", "de-rail:pr-g-10", "de-rail:br-02", "de-rail:br-425", "de-rail:br-426"]) {
    assert.ok(protos.has(id), `missing ${id}`);
    assert.match(protos.get(id).wikidataId, /^Q[1-9][0-9]*$/, id);
  }
  const specs: [string, number, number, number][] = [
    ["h0-brawa", 87, 1100, 300],
    ["h0-brawa-ac", 87, 180, 35],
    ["n-brawa", 160, 50, 15],
  ];
  for (const [cid, denom, minTotal, minLinked] of specs) {
    const doc = read("vehicles", cid);
    assert.ok(doc.articles.length >= minTotal, `${cid}: ${doc.articles.length}`);
    let linked = 0;
    for (const a of doc.articles) {
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        linked++;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs((u.lengthMm * denom) / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
    }
    assert.ok(linked >= minLinked, `${cid}: linked=${linked} < ${minLinked}`);
  }
});

test("DQ-66: LGB Spur G catalog validates with <3% tolerance and clean decoder/function invariants", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const protos = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const doc = read("vehicles", "g-lgb");
  assert.match(doc.name, /^G – /);
  assert.ok(doc.articles.length >= 800, `g-lgb: ${doc.articles.length}`);
  let linked = 0;
  for (const a of doc.articles) {
    for (const u of a.units ?? []) {
      const fns = u.digital?.functions;
      if (fns?.length) {
        assert.equal(u.digital?.decoder, "INSTALLED", `${a.id}: functions require INSTALLED decoder`);
      }
      if (!u.prototypeRef) continue;
      linked++;
      const p = protos.get(u.prototypeRef);
      assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
      if (p.lengthMm && u.lengthMm) {
        assert.ok(Math.abs((u.lengthMm * 22.5) / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
      }
    }
  }
  assert.ok(linked >= 40, `g-lgb: linked=${linked} < 40`);
  const rw = read("railways", "railways");
  assert.ok(rw.railways.some((r: any) => r.id === "railway:wpyr"), "missing railway:wpyr");
});

test("DQ-67: KM1 Spur 1/0 catalogs validate with <3% tolerance, clean scale routing, and car classification", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const protos = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  const specs: [string, RegExp, number, number, number][] = [
    ["1-km1", /^1 – /, 32, 1450, 600],
    ["0-km1", /^0 – /, 45, 230, 50],
  ];
  for (const [cid, nameRe, denom, minTotal, minLinked] of specs) {
    const doc = read("vehicles", cid);
    assert.match(doc.name, nameRe);
    assert.ok(doc.articles.length >= minTotal, `${cid}: ${doc.articles.length}`);
    let linked = 0;
    for (const a of doc.articles) {
      if (cid === "0-km1") {
        assert.ok(!a.name.includes("|1:32|"), `${a.id}: misfiled |1:32| article in 0-km1`);
      }
      for (const u of a.units ?? []) {
        if (/talbot t 3|sdgmns|sdgms/i.test(a.name)) {
          assert.equal(u.kind, "CAR", `${a.id}: pocket wagon must be CAR`);
          assert.equal(u.category, "FLAT", `${a.id}: pocket wagon must be FLAT`);
        }
        if (!u.prototypeRef) continue;
        linked++;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs((u.lengthMm * denom) / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
    }
    assert.ok(linked >= minLinked, `${cid}: linked=${linked} < ${minLinked}`);
  }
});

test("DQ-68: prototype lengths, new freight wagons, KM1 loco fixes, and PDF-mined links validate cleanly", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const protos = new Map<string, any>(["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
    .flatMap(n => read("prototypes", n).prototypes).map((p: any) => [p.id, p]));
  for (const [id, len] of [
    ["freight-cars:fads-175", 11950],
    ["freight-cars:rmms-3960", 12500],
    ["freight-cars:g-02", 9600],
    ["de-rail:gt-2x4-4", 17500],
    ["de-rail:br-203-sri", 13940],
    ["de-rail:br-112-dr", 13940],
    ["de-rail:br-110-dr", 13940],
    ["de-rail:br-114-dr", 13940],
    ["passenger-cars:pw4ue-36", 21720],
    ["freight-cars:uacs-4511", 14540],
    ["freight-cars:omm-52", 10000],
    ["freight-cars:gms-44", 10580],
  ] as [string, number][]) {
    assert.equal(protos.get(id)?.lengthMm, len, `${id} lengthMm`);
  }
  const km1 = new Map<string, any>(read("vehicles", "1-km1").articles.map((a: any) => [a.article, a]));
  assert.equal(km1.get("100401").units[0].kind, "LOCO");
  assert.equal(km1.get("100401").units[0].traction, "ELECTRIC");
  assert.equal(km1.get("100401").units[0].prototypeRef, "de-rail:e-04");
  assert.equal(km1.get("101601").units[0].kind, "LOCO");
  assert.equal(km1.get("101601").units[0].traction, "ELECTRIC");
  assert.equal(km1.get("101601").units[0].prototypeRef, "de-rail:e-16");

  // Strict <3% tolerance on all archive catalogs touched by DQ-68
  const archive: [string, number][] = [
    ["1-km1", 32], ["0-km1", 45], ["tt-tillig", 120], ["h0-tillig", 87],
    ["h0-brawa", 87], ["h0-brawa-ac", 87], ["n-brawa", 160], ["g-lgb", 22.5],
    ["h0-fleischmann", 87], ["h0-fleischmann-ac", 87],
  ];
  for (const [cid, denom] of archive) {
    for (const a of read("vehicles", cid).articles) {
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs((u.lengthMm * denom) / p.lengthMm - 1) < 0.03, `${a.id} ${u.lengthMm} / ${p.id}`);
        }
      }
    }
  }
  // Total linked articles across all 37 catalogs meets DQ-68 baseline
  let totalLinked = 0;
  for (const f of fs.readdirSync(path.join(REPO_ROOT, "data", "vehicles")).filter(x => x.endsWith(".omrail.json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", "vehicles", f), "utf8"));
    for (const a of doc.articles) {
      if (a.prototypeRef || (a.units ?? []).some((u: any) => u.prototypeRef)) totalLinked++;
    }
  }
  assert.ok(totalLinked >= 15450, `totalLinked=${totalLinked} < 15450`);
});

test("DQ-69: manufacturer-catalog invariants, CV 8 IDs, dangling-ref rejection, and clean makerRef migration", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const mDoc = read("manufacturers/manufacturers.omrail.json");
  assert.equal(mDoc.kind, "manufacturer-catalog");
  assert.ok(mDoc.manufacturers.length >= 55, `manufacturers=${mDoc.manufacturers.length}`);
  const byId = new Map<string, any>(mDoc.manufacturers.map((m: any) => [m.id, m]));
  assert.equal(byId.get("maker:trix")?.parentRef, "maker:maerklin");
  assert.equal(byId.get("maker:roco")?.parentRef, "maker:modelleisenbahn-gmbh");
  assert.equal(byId.get("maker:arnold")?.parentRef, "maker:hornby");
  assert.equal(byId.get("maker:esu")?.nmraManufacturerId, 151);
  assert.equal(byId.get("maker:lenz")?.nmraManufacturerId, 99);
  assert.equal(byId.get("maker:zimo")?.nmraManufacturerId, 145);
  assert.equal(byId.get("maker:maerklin")?.nmraManufacturerId, 131);
  assert.equal(byId.get("maker:brawa")?.nmraManufacturerId, 186);

  // Dangling makerRef rejection
  const knownMakerIds = new Set<string>(byId.keys());
  const errs: ValidationIssue[] = [];
  const warns: ValidationIssue[] = [];
  checkManufacturerCatalog(
    {
      omrail: "0.1.0",
      kind: "manufacturer-catalog",
      id: "maker",
      name: "Test",
      lang: "de",
      manufacturers: [{ id: "maker:bad", code: "bad", shortName: "Bad", name: "Bad", parentRef: "maker:missing" }],
    },
    "mtest.omrail.json",
    errs,
    warns
  );
  assert.ok(errs.some((e) => e.message.includes("unresolved parentRef 'maker:missing'")));

  const dErrs: ValidationIssue[] = [];
  checkDigitalCatalog(
    {
      omrail: "0.1.0",
      kind: "digital-catalog",
      id: "dtest",
      name: "Test",
      lang: "de",
      domain: "decoders",
      makerRef: "maker:missing-top",
      items: [{ id: "dtest:1", type: "decoder", makerRef: "maker:missing-item" }],
    },
    "dtest.omrail.json",
    dErrs,
    undefined,
    undefined,
    undefined,
    undefined,
    knownMakerIds
  );
  assert.ok(dErrs.some((e) => e.code === "E_UNRESOLVED_MAKER_REF" && e.message.includes("maker:missing-top")));
  assert.ok(dErrs.some((e) => e.code === "E_UNRESOLVED_MAKER_REF" && e.message.includes("maker:missing-item")));

  // Zero legacy `maker` keys remain on track, vehicle, digital, or backlog files (outside sources)
  const scanDir = (dir: string) => {
    const abs = path.join(REPO_ROOT, "data", dir);
    for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
      const sub = path.join(dir, ent.name);
      if (ent.isDirectory()) scanDir(sub);
      else if (ent.name.endsWith(".omrail.json")) {
        const doc = read(sub);
        if (!["track-system", "vehicle-catalog", "digital-catalog", "track-backlog"].includes(doc.kind)) continue;
        assert.equal(doc.maker, undefined, `${sub}: legacy top-level maker`);
        for (const it of doc.items ?? []) {
          assert.equal(it.maker, undefined, `${sub}:${it.id ?? it.article}: legacy item maker`);
        }
      }
    }
  };
  for (const d of ["tracks", "vehicles", "digital"]) scanDir(d);
});

test("DQ-70: new loco/wagon prototypes, verified lengths, alias disambiguation, and <3% link tolerance", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  const newEntries: Array<[string, number, string | undefined]> = [
    ["de-rail:bay-p-3-5-h", 19440, "Q1155057"],
    ["de-rail:et-89", 21900, "Q1155241"],
    ["de-rail:vt-137-347", 22080, "Q1155529"],
    ["de-rail:br-424", 67500, "Q3721997"],
    ["de-rail:voith-gravita-15-bb", 16860, "Q2530530"],
    ["de-rail:bay-eg-4", 10990, "Q1155276"],
    ["ch-at-rail:rh-4024", 66870, "Q89210789"],
    ["ch-at-rail:kkstb-178", 9358, "Q492291"],
    ["rail-plus:csd-t-334-0", 9440, "Q337228"],
    ["freight-cars:g-10-ohne-bh", 9300, "Q1499052"],
    ["freight-cars:o-02-schwerin", 7300, undefined],
    ["freight-cars:rgs-3910", 19900, undefined],
  ];
  for (const [id, len, wd] of newEntries) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
    if (wd) assert.equal(p.wikidataId, wd, id);
  }
  for (const [id, len] of [
    ["de-rail:br-03-10-db", 23905],
    ["de-rail:br-03-10-dr", 23905],
    ["de-rail:br-03-10-stromlinie", 23905],
    ["passenger-cars:bc-21", 13920],
  ] as const) {
    assert.equal(protos.get(id)?.lengthMm, len, id);
  }
  // DQ-26 disambiguation: V 36 alias narrowed to T 334.004; E 42 includes Ae 477
  assert.ok(!protos.get("de-rail:wr-360-c14")?.aliases?.includes("ČSD T 334.0"));
  assert.ok(protos.get("de-rail:e-42")?.aliases?.includes("Ae 477"));

  // Every link targeting a new DQ-70 prototype must stay within <3% length tolerance
  const newIds = new Set(newEntries.map(([id]) => id));
  let totalLinked = 0;
  let newLinks = 0;
  for (const f of fs.readdirSync(path.join(REPO_ROOT, "data/vehicles")).filter((n) => n.endsWith(".omrail.json"))) {
    const doc = read(`vehicles/${f}`);
    const ratio = doc.scaleRatio as number;
    for (const a of doc.articles) {
      const units = a.units ?? [];
      if (a.prototypeRef || units.some((u: any) => u.prototypeRef)) totalLinked++;
      for (const u of units) {
        if (newIds.has(u.prototypeRef)) {
          newLinks++;
          if (u.lengthMm) {
            const plen = protos.get(u.prototypeRef).lengthMm as number;
            const err = Math.abs(u.lengthMm * ratio - plen) / plen;
            assert.ok(err < 0.03, `${doc.id}:${a.article} -> ${u.prototypeRef}: ${(err * 100).toFixed(2)}%`);
          }
        }
      }
    }
  }
  assert.ok(newLinks >= 115, `newLinks=${newLinks} < 115`);
  assert.ok(totalLinked >= 15780, `totalLinked=${totalLinked} < 15780`);
});

test("DQ-71: CV8 consistency check, Twindexx/DR prototypes, and uniform wagon set resolution", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));

  // Qdecoder CV 8 fixed to official NMRA ID 55
  const acc = read("digital/decoders/accessory-decoders.omrail.json");
  const z1 = acc.items.find((i: any) => i.id === "qdecoder:Z1-16Signal");
  const za1 = acc.items.find((i: any) => i.id === "qdecoder:ZA1-16plus");
  assert.equal(z1?.nmraManufacturerId, 55);
  assert.equal(z1?.cvs?.find((c: any) => c.cv === 8)?.defaultValue, 55);
  assert.equal(za1?.nmraManufacturerId, 55);

  // Validator rejects mismatched nmraManufacturerId and CV 8 defaultValue
  const cv8Errs: ValidationIssue[] = [];
  checkDigitalCatalog(
    {
      omrail: "0.1.0",
      kind: "digital-catalog",
      id: "cv8test",
      name: "CV8 Test",
      lang: "de",
      domain: "DECODER",
      items: [
        {
          id: "cv8test:1",
          type: "decoder",
          makerRef: "maker:qdecoder",
          nmraManufacturerId: 85,
          cvs: [{ cv: 8, name: "CV8", defaultValue: 99 }],
        },
      ],
    },
    "cv8test.omrail.json",
    cv8Errs,
    undefined,
    undefined,
    undefined,
    undefined,
    new Set(["maker:qdecoder"]),
    new Map([["maker:qdecoder", 55]])
  );
  assert.equal(cv8Errs.filter((e) => e.code === "E_CV8_MISMATCH").length, 2);

  // New DQ-71 prototypes carry verified lengthMm, wikidataId, and visual fields
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  for (const [id, len, wd] of [
    ["de-rail:twindexx-vario-3tlg", 78760, "Q687696"],
    ["passenger-cars:twindexx-vario-mw", 26800, "Q687696"],
    ["de-rail:dr-757-762", 21020, "Q23786384"],
    ["de-rail:dr-vt-135-061", 12280, "Q1155489"],
  ] as const) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
  }

  // Misclassified Twindexx Mittelwagen are CAR (not RAILCAR)
  const brawa = read("vehicles/h0-brawa.omrail.json");
  for (const art of ["44536", "44537", "44540", "44541", "44545"]) {
    const a = brawa.articles.find((x: any) => x.article === art);
    assert.equal(a?.units?.[0]?.kind, "CAR", `h0-brawa:${art}`);
    assert.equal(a?.units?.[0]?.prototypeRef, "passenger-cars:twindexx-vario-mw", `h0-brawa:${art}`);
  }

  // Spot-check uniform set resolution keeps no fabricated per-unit lengthMm
  const tt = read("vehicles/tt-tillig.omrail.json");
  const s01039 = tt.articles.find((x: any) => x.article === "01039");
  assert.equal(s01039?.units?.length, 2);
  assert.ok(s01039.units.every((u: any) => u.prototypeRef === "freight-cars:faccns-126" && u.lengthMm === undefined));
});

test("DQ-72: Maerklin/Trix/Minitrix archive expansion including Z and 1 catalogs validates with <3% tolerance", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }

  const expectations: Array<[string, number, string, number]> = [
    ["h0-maerklin", 3763, "maerklin-archiv-2026-12-28", 87],
    ["h0-trix", 1401, "trix-archiv-2026-12-28", 87],
    ["n-minitrix", 1446, "minitrix-archiv-2026-12-28", 160],
    ["z-maerklin", 1078, "maerklin-z-archiv-2026-12-28", 220],
    ["1-maerklin", 471, "maerklin-1-archiv-2026-12-28", 32],
  ];

  let totalArchiveLinks = 0;
  let totalArchiveFns = 0;
  for (const [cid, minCount, srcKey, ratio] of expectations) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    assert.ok(cat.articles.length >= minCount, `${cid} count ${cat.articles.length} < ${minCount}`);
    assert.ok(cat.sources[srcKey], `${cid} missing source ${srcKey}`);
    for (const a of cat.articles) {
      if (a.src !== srcKey) continue;
      for (const u of a.units ?? []) {
        if (u.digital?.functions?.length) {
          assert.ok(a.manualUrl, `${a.id} has functions without manualUrl`);
          const keys = u.digital.functions.map((f: any) => f.key);
          assert.equal(new Set(keys).size, keys.length, `${a.id} duplicate function key`);
          totalArchiveFns++;
        }
        if (!u.prototypeRef) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unresolved prototype ${u.prototypeRef}`);
        if (u.lengthMm && p.lengthMm) {
          const dev = Math.abs((u.lengthMm * ratio) / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * ${ratio} vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
        }
        for (const r of u.railwayRefs ?? []) {
          assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
        }
        for (const e of u.eras ?? []) {
          assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
        }
        totalArchiveLinks++;
      }
    }
  }
  assert.ok(totalArchiveLinks >= 700, `expected >= 700 DQ-72 links, got ${totalArchiveLinks}`);
  assert.ok(totalArchiveFns >= 200, `expected >= 200 DQ-72 function tables, got ${totalArchiveFns}`);

  // DQ-38 no-manual articles stay without manualUrl/functions
  const hm = new Map<string, any>(read("vehicles/h0-maerklin.omrail.json").articles.map((a: any) => [a.article, a]));
  for (const n of ["37225", "37320", "37323", "37417", "37756", "37862", "37912"]) {
    assert.ok(hm.get(n)?.units?.every((u: any) => !u.digital?.functions), `DQ-38 ${n} must stay without functions`);
  }
});

test("DQ-73: Roco H0 DC and AC archive expansion validates with clean DC/AC split and <3% tolerance", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }

  const dc = read("vehicles/h0-roco.omrail.json");
  const ac = read("vehicles/h0-roco-ac.omrail.json");
  assert.ok(dc.articles.length >= 7775, `h0-roco count ${dc.articles.length} < 7775`);
  assert.ok(ac.articles.length >= 1691, `h0-roco-ac count ${ac.articles.length} < 1691`);
  assert.ok(dc.sources["roco-h0-archiv-2026-12-27"]);
  assert.ok(ac.sources["roco-h0-archiv-2026-12-27"]);

  const dcNums = new Set<string>(dc.articles.map((a: any) => String(a.article)));
  const acNums = new Set<string>(ac.articles.map((a: any) => String(a.article)));
  const overlap = [...dcNums].filter((n) => acNums.has(n));
  assert.deepEqual(overlap, [], `unexpected DC/AC overlap: ${overlap.join(", ")}`);

  let totalArchiveLinks = 0;
  for (const cat of [dc, ac]) {
    for (const a of cat.articles) {
      if (a.src !== "roco-h0-archiv-2026-12-27") continue;
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unresolved prototype ${u.prototypeRef}`);
        if (u.lengthMm && p.lengthMm) {
          const dev = Math.abs((u.lengthMm * 87) / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * 87 vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
        }
        for (const r of u.railwayRefs ?? []) {
          assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
        }
        for (const e of u.eras ?? []) {
          assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
        }
        totalArchiveLinks++;
      }
    }
  }
  assert.ok(totalArchiveLinks >= 1700, `expected >= 1700 DQ-73 links, got ${totalArchiveLinks}`);
});

test("DQ-74: prototype metadata hygiene and multi-strategy linking across all 39 vehicle catalogs", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }

  // Prototype metadata hygiene
  assert.ok(protos.get("ch-at-rail:re-421")?.railwayRefs?.includes("railway:sbb"));
  assert.ok(protos.get("de-rail:br-605")?.railwayRefs?.includes("railway:dsb"));
  assert.ok(protos.get("de-rail:br-52")?.railwayRefs?.includes("railway:drg"));
  assert.ok(protos.get("de-rail:e-94")?.eras?.includes("V"));
  assert.ok(protos.get("rail-plus:br-186")?.eras?.includes("V") && protos.get("rail-plus:br-186")?.eras?.includes("VI"));
  assert.ok(protos.get("rail-plus:br-146-2")?.eras?.includes("V") && protos.get("rail-plus:br-146-2")?.eras?.includes("VI"));
  assert.ok(protos.get("rail-plus:br-187")?.eras?.includes("VI") && (protos.get("rail-plus:br-187")?.railwayRefs?.length ?? 0) >= 13);

  // Total linked articles floor across all 39 vehicle catalogs
  const vehicleDir = path.join(REPO_ROOT, "data", "vehicles");
  let linked = 0;
  let total = 0;
  const byId = new Map<string, any>();
  for (const file of fs.readdirSync(vehicleDir).filter((f) => f.endsWith(".omrail.json"))) {
    const cat = read(`vehicles/${file}`);
    for (const a of cat.articles) {
      total++;
      byId.set(a.id, a);
      if (a.prototypeRef || (a.units ?? []).some((u: any) => u.prototypeRef)) linked++;
    }
  }
  assert.ok(total >= 34816, `expected >= 34816 articles, got ${total}`);
  assert.ok(linked >= 19300, `expected >= 19300 linked articles, got ${linked}`);

  // Spot-check verified Pass 2 road-number links and uniform set resolution
  assert.equal(byId.get("h0-roco-ac:68149")?.units?.[0]?.prototypeRef, "de-rail:br-52");
  assert.equal(byId.get("h0-roco-ac:68542")?.units?.[0]?.prototypeRef, "ch-at-rail:rh-1042-5");
  const s66125 = byId.get("h0-roco:66125");
  assert.equal(s66125?.units?.length, 3);
  assert.ok(s66125.units.every((u: any) => u.prototypeRef === "freight-cars:shimmns-718" && u.lengthMm === undefined));

  // Verify mixed/wrong sets stay reverted without fabricated units
  for (const id of ["h0-roco:64095", "h0-roco:64097", "h0-roco:64107", "h0-roco:66009"]) {
    assert.equal(byId.get(id)?.units, undefined, `${id} should remain setLengthMm-only`);
  }
});

test("DQ-75: 8 new verified European prototypes and targeted linking wave", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  assert.ok(protos.size >= 1345, `expected >= 1345 prototypes, got ${protos.size}`);

  const newProtos: Array<[string, number, string]> = [
    ["rail-plus:fs-e636", 18250, "Q928322"],
    ["rail-plus:fs-e645", 18290, "Q17377487"],
    ["rail-plus:fs-gr-875", 9172, "Q3836198"],
    ["ch-at-rail:rh-93", 11960, "Q18391217"],
    ["ch-at-rail:rh-1045", 10400, "Q787235"],
    ["de-rail:br-93-5", 14500, "Q2109269"],
    ["rail-plus:sncf-bb-63000", 14680, "Q250029"],
    ["rail-plus:sncf-bb-16000", 16200, "Q837266"],
  ];

  // Count usage and total linked articles
  const usage = new Map<string, number>();
  let linked = 0;
  let total = 0;
  const byId = new Map<string, any>();
  const vehicleDir = path.join(REPO_ROOT, "data", "vehicles");
  for (const file of fs.readdirSync(vehicleDir).filter((f) => f.endsWith(".omrail.json"))) {
    for (const a of read(`vehicles/${file}`).articles) {
      total++;
      byId.set(a.id, a);
      const refs = new Set<string>();
      if (a.prototypeRef) refs.add(a.prototypeRef);
      for (const u of a.units ?? []) if (u.prototypeRef) refs.add(u.prototypeRef);
      if (refs.size > 0) linked++;
      for (const r of refs) usage.set(r, (usage.get(r) ?? 0) + 1);
    }
  }

  for (const [id, len, wd] of newProtos) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
    assert.ok((usage.get(id) ?? 0) >= 1, `${id} should be used by at least 1 article`);
  }

  // Omm 55 resolves canonically to freight-cars:es-050 (no duplicate per DQ-26)
  assert.ok(!protos.has("freight-cars:omm-55"));
  const s66118 = byId.get("h0-roco:66118");
  assert.equal(s66118?.units?.length, 3);
  assert.ok(s66118.units.every((u: any) => u.prototypeRef === "freight-cars:es-050" && u.lengthMm === undefined));

  assert.ok(total >= 34816, `expected >= 34816 articles, got ${total}`);
  assert.ok(linked >= 19700, `expected >= 19700 linked articles, got ${linked}`);
});

test("DQ-76: Welle D archives (Sudexpress, Liliput, Jaegerndorfer), manufacturers, and Euro9000 length", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const mDoc = read("manufacturers/manufacturers.omrail.json");
  const makers = new Map<string, any>(mDoc.manufacturers.map((m: any) => [m.id, m]));
  assert.ok(makers.size >= 61, `manufacturers=${makers.size}`);
  assert.equal(makers.get("maker:sudexpress")?.country, "PT");
  assert.equal(makers.get("maker:liliput")?.parentRef, "maker:bachmann");
  assert.equal(makers.get("maker:liliput")?.wikidataId, "Q1442771");
  assert.equal(makers.get("maker:jaegerndorfer")?.country, "AT");

  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  assert.equal(protos.get("rail-plus:euro9000")?.lengthMm, 23020);
  assert.equal(protos.get("rail-plus:euro9000")?.vmaxKmh, 120);

  const specs: Array<[string, number, number]> = [
    ["h0-sudexpress", 414, 87],
    ["h0-sudexpress-ac", 107, 87],
    ["n-sudexpress", 60, 160],
    ["tt-sudexpress", 18, 120],
    ["h0-liliput", 84, 87],
    ["h0-liliput-ac", 14, 87],
    ["h0e-liliput", 43, 87],
    ["n-liliput", 74, 160],
    ["h0-jaegerndorfer", 85, 87],
    ["h0-jaegerndorfer-ac", 73, 87],
    ["n-jaegerndorfer", 27, 160],
  ];

  const byCid = new Map<string, any>();
  let totalLinks = 0;
  for (const [cid, minCount, ratio] of specs) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    byCid.set(cid, cat);
    assert.match(cat.name, /^(Z|N|TT|H0[efm]?|0[em]?|1|G|S|00|OO) – /, `${cid}: name`);
    assert.ok(cat.articles.length >= minCount, `${cid}: ${cat.articles.length} < ${minCount}`);
    for (const a of cat.articles) {
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (u.lengthMm && p.lengthMm) {
          const dev = Math.abs((u.lengthMm * ratio) / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * ${ratio} vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
        }
        for (const r of u.railwayRefs ?? []) {
          assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
        }
        for (const e of u.eras ?? []) {
          assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
        }
        totalLinks++;
      }
    }
  }

  // Zero DC/AC overlap per manufacturer
  for (const [dcId, acId] of [
    ["h0-sudexpress", "h0-sudexpress-ac"],
    ["h0-liliput", "h0-liliput-ac"],
    ["h0-jaegerndorfer", "h0-jaegerndorfer-ac"],
  ] as const) {
    const dcSet = new Set<string>(byCid.get(dcId).articles.map((a: any) => a.article));
    const acOverlap = byCid.get(acId).articles.filter((a: any) => dcSet.has(a.article)).map((a: any) => a.article);
    assert.deepEqual(acOverlap, [], `${dcId}/${acId} overlap: ${acOverlap.join(", ")}`);
  }

  // Known shop typos remain marked CONFLICTING; DQ-101 removed the bogus 335 mm on n-jaegerndorfer 60200/60202 and linked rh-1189
  const jcN = new Map<string, any>(byCid.get("n-jaegerndorfer").articles.map((a: any) => [a.article, a]));
  assert.equal(jcN.get("60200_2")?.certainty, "CONFLICTING");
  assert.equal(jcN.get("60200_2")?.units?.[0]?.prototypeRef, "rail-plus:rh-1189");
  assert.equal(jcN.get("60200_2")?.units?.[0]?.lengthMm, undefined);
  const jcH0 = new Map<string, any>(byCid.get("h0-jaegerndorfer").articles.map((a: any) => [a.article, a]));
  assert.equal(jcH0.get("49900")?.certainty, "CONFLICTING");
  assert.equal(jcH0.get("49900")?.units?.[0]?.prototypeRef, undefined);

  assert.ok(totalLinks >= 300, `expected >= 300 Welle D links, got ${totalLinks}`);
});

test("DQ-77: 13 new verified Welle D European prototypes and conservative link wave", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  assert.ok(protos.size >= 1358, `expected >= 1358 prototypes, got ${protos.size}`);
  assert.equal(protos.get("rail-plus:euro9000")?.wikidataId, "Q110460783");

  const newProtos: Array<[string, number, string]> = [
    ["rail-plus:euro6000", 23020, "Q119003344"],
    ["rail-plus:euro4000", 23020, "Q1184937"],
    ["rail-plus:cp-1400", 12720, "Q2931913"],
    ["rail-plus:stadler-kiss-4", 100360, "Q672992"],
    ["ch-at-rail:rh-2050", 17740, "Q293664"],
    ["ch-at-rail:rh-1280", 12100, "Q787236"],
    ["ch-at-rail:rh-2060", 6640, "Q293666"],
    ["ch-at-rail:rh-1822", 19300, "Q293656"],
    ["ch-at-rail:rh-1073", 12810, "Q787228"],
    ["ch-at-rail:rh-4746", 75152, "Q124657243"],
    ["ch-at-rail:rh-4030", 69570, "Q293693"],
    ["ch-at-rail:rh-4130", 92760, "Q293697"],
    ["de-rail:br-614", 79460, "Q814455"],
  ];
  const targetIds = new Set(newProtos.map(([id]) => id));
  const usage = new Map<string, number>();
  let targetLinks = 0;

  for (const file of fs.readdirSync(path.join(REPO_ROOT, "data", "vehicles")).filter((f) => f.endsWith(".omrail.json"))) {
    const cat = read(`vehicles/${file}`);
    const ratio = cat.scaleRatio as number;
    for (const a of cat.articles) {
      for (const u of a.units ?? []) {
        if (!targetIds.has(u.prototypeRef)) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (u.lengthMm && p.lengthMm) {
          const dev = Math.abs((u.lengthMm * ratio) / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * ${ratio} vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
        }
        for (const r of u.railwayRefs ?? []) {
          assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
        }
        for (const e of u.eras ?? []) {
          assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
        }
        usage.set(u.prototypeRef, (usage.get(u.prototypeRef) ?? 0) + 1);
        targetLinks++;
      }
    }
  }

  for (const [id, len, wd] of newProtos) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
    assert.ok((usage.get(id) ?? 0) >= 1, `${id} should be linked by at least 1 article`);
  }
  assert.ok(targetLinks >= 160, `expected >= 160 DQ-77 links, got ${targetLinks}`);
});

test("DQ-78: PIKO archive expansion (G, TT, H0/N) validates with clean DC/AC split and <3% tolerance", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  const specs: Array<[string, number, number]> = [
    ["g-piko", 215, 22.5],
    ["tt-piko", 134, 120],
    ["h0-piko", 1874, 87],
    ["h0-piko-ac", 456, 87],
    ["n-piko", 372, 160],
  ];
  const byCid = new Map<string, any>();
  let archiveLinks = 0;
  for (const [cid, minCount, ratio] of specs) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    byCid.set(cid, cat);
    assert.match(cat.name, /^(Z|N|TT|H0[efm]?|0[em]?|1|G|S|00|OO) – /, `${cid}: name`);
    assert.ok(cat.articles.length >= minCount, `${cid}: ${cat.articles.length} < ${minCount}`);
    assert.ok(cat.sources["piko-archiv-2026-12-28"], `${cid}: missing source`);
    for (const a of cat.articles) {
      if (a.src !== "piko-archiv-2026-12-28") continue;
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (u.lengthMm && p.lengthMm) {
          const dev = Math.abs((u.lengthMm * ratio) / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * ${ratio} vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
        }
        for (const r of u.railwayRefs ?? []) {
          assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
        }
        for (const e of u.eras ?? []) {
          assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
        }
        archiveLinks++;
      }
    }
  }
  const dcSet = new Set<string>(byCid.get("h0-piko").articles.map((a: any) => a.article));
  const overlap = byCid.get("h0-piko-ac").articles.filter((a: any) => dcSet.has(a.article)).map((a: any) => a.article);
  assert.deepEqual(overlap, [], `H0 PIKO DC/AC overlap: ${overlap.join(", ")}`);
  assert.ok(archiveLinks >= 60, `expected >= 60 DQ-78 links, got ${archiveLinks}`);
});

test("DQ-79: conservative freight and passenger wagon link wave preserves <3% tolerance", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  const vehicleDir = path.join(REPO_ROOT, "data", "vehicles");
  let linked = 0;
  let total = 0;
  const byId = new Map<string, any>();
  for (const f of fs.readdirSync(vehicleDir).filter((n) => n.endsWith(".omrail.json"))) {
    for (const a of read(`vehicles/${f}`).articles) {
      total++;
      byId.set(a.id, a);
      if (a.prototypeRef || (a.units ?? []).some((u: any) => u.prototypeRef)) linked++;
    }
  }
  assert.ok(total >= 36275, `total=${total}`);
  assert.ok(linked >= 20300, `expected >= 20300 linked articles after DQ-79, got ${linked}`);
  // Spot-check verified DQ-79 links
  assert.equal(byId.get("h0-roco:76809")?.units?.[0]?.prototypeRef, "freight-cars:eaos-106");
  assert.equal(byId.get("h0-roco:45730")?.units?.[0]?.prototypeRef, "passenger-cars:corail-vtu");
  assert.equal(byId.get("h0-maerklin:47163")?.units?.[0]?.prototypeRef, "freight-cars:rilns-654");
  assert.equal(byId.get("tt-piko:47777")?.units?.[0]?.prototypeRef, "freight-cars:g-02");
  assert.equal(byId.get("tt-tillig:16603")?.units?.[0]?.prototypeRef, "passenger-cars:bdghws-reko");
});

// A parenthesized condition may name another key. Outside a condition
// a second key typically starts the next column of a PDF table.
function embeddedFunctionColumn(label: string): boolean {
  return /(?:^|\s)F\d{1,2}\s/.test(label.replace(/\([^()]*\)/g, " "));
}

test("DQ-80: official decoder function tables preserve DQ-DIGITAL, mute, and manualUrl invariants", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const targets = [
    "h0-roco", "h0-roco-ac",
    "h0-piko", "h0-piko-ac", "n-piko", "g-piko", "tt-piko",
    "h0-jaegerndorfer", "h0-jaegerndorfer-ac", "n-jaegerndorfer",
  ];
  let totalTables = 0;
  let totalKeys = 0;
  for (const cid of targets) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    for (const a of cat.articles) {
      for (const u of a.units ?? []) {
        const fns = u.digital?.functions;
        if (!fns?.length) continue;
        totalTables++;
        totalKeys += fns.length;
        assert.equal(u.digital?.decoder, "INSTALLED", `${a.id}: functions require INSTALLED decoder`);
        assert.ok(a.manualUrl, `${a.id}: functions require manualUrl`);
        const keys = fns.map((f: any) => f.key);
        assert.equal(new Set(keys).size, keys.length, `${a.id}: duplicate function key`);
        for (const f of fns) {
          assert.ok(f.key >= 0 && f.key <= 68, `${a.id}: invalid key ${f.key}`);
          assert.ok(!embeddedFunctionColumn(f.label), `${a.id} F${f.key}: embedded multi-column key in '${f.label}'`);
          assert.equal(f.role === "SOUND_FADE", f.label === "Lautlos", `${a.id} F${f.key}: mute mismatch '${f.label}' / ${f.role}`);
          if (f.role === "ENGINE_ROOM_LIGHT") {
            assert.ok(!/tür|door|porta/i.test(f.label), `${a.id} F${f.key}: door mapped to ENGINE_ROOM_LIGHT`);
          }
          if (["PANTOGRAPH", "COUPLER", "FAN"].includes(f.role)) {
            assert.ok(!/geräusch|\(ton\)|sound/i.test(f.label), `${a.id} F${f.key}: sound mapped to actuator ${f.role}`);
          }
        }
      }
    }
  }
  assert.ok(totalTables >= 2200, `expected >= 2200 tables, got ${totalTables}`);
  assert.ok(totalKeys >= 47000, `expected >= 47000 keys, got ${totalKeys}`);
});

test("DQ-81: prototype quality sprint (specs, Wikidata, authentic base liveries, BATTERY fix, Twindexx relink)", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  assert.equal(protos.get("de-rail:bba-b-360")?.traction, "BATTERY");

  // 0 electric traction prototypes without pantographs
  let withWd = 0;
  for (const p of protos.values()) {
    if (p.wikidataId) withWd++;
    if (p.kind !== "CAR" && p.traction === "ELECTRIC") {
      assert.ok(p.appearance?.pantographs?.length > 0, `${p.id}: electric prototype missing pantographs`);
    }
  }
  assert.ok(withWd >= 1140, `expected >= 1140 prototypes with wikidataId, got ${withWd}`);
  assert.equal(protos.get("ch-at-rail:re-4-4-ii")?.wikidataId, "Q672390");
  assert.equal(protos.get("ch-at-rail:re-460")?.wikidataId, "Q690293");
  assert.equal(protos.get("de-rail:br-103")?.wikidataId, "Q388564");
  assert.equal(protos.get("de-rail:br-86")?.wikidataId, "Q1155113");

  // Authentic base liveries on top prototypes (none left schematic)
  for (const [id, expectedLabel] of [
    ["de-rail:br-185-2", "DB Verkehrsrot"],
    ["de-rail:e-44", "DRG/DB Flaschengrün"],
    ["rail-plus:rh-2016", "ÖBB Verkehrsrot (Hercules)"],
    ["rail-plus:ns-1600", "NS Gelb/Grau"],
    ["de-rail:br-18-201", "DR 18 201 Grün/Weiß"],
    ["rail-plus:eurodual", "Stadler EuroDual Silber/Anthrazit"],
  ] as const) {
    assert.equal(protos.get(id)?.livery?.label, expectedLabel, id);
  }

  // Twindexx Vario 3-car links (strict <3%)
  let twindexxLinks = 0;
  for (const cid of ["h0-brawa", "h0-brawa-ac", "n-brawa"]) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    for (const a of cat.articles) {
      for (const u of a.units ?? []) {
        if (u.prototypeRef !== "de-rail:twindexx-vario-3tlg") continue;
        twindexxLinks++;
        const dev = Math.abs((u.lengthMm * cat.scaleRatio) / 78760 - 1);
        assert.ok(dev < 0.03, `${a.id}: dev=${dev.toFixed(4)}`);
      }
    }
  }
  assert.ok(twindexxLinks >= 17, `expected >= 17 twindexx-vario-3tlg links, got ${twindexxLinks}`);
});

test("DQ-82: 9 verified European prototypes, Sudexpress classification fixes, and conservative link wave", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  const sourceUrls = new Map<string, string>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    const doc = read(`prototypes/${fn}.omrail.json`);
    for (const p of doc.prototypes) {
      protos.set(p.id, p);
      if (p.src && doc.sources?.[p.src]?.url) sourceUrls.set(p.id, doc.sources[p.src].url);
    }
  }
  assert.ok(protos.size >= 1367, `expected >= 1367 prototypes, got ${protos.size}`);

  const newProtos: Array<[string, number, string]> = [
    ["de-rail:br-423", 67400, "Q256736"],
    ["de-rail:br-704", 23400, "Q1151836"],
    ["ch-at-rail:rh-4010", 149120, "Q293688"],
    ["ch-at-rail:kkstb-170", 17428, "Q288770"],
    ["ch-at-rail:re-4-4-iv", 15800, "Q444985"],
    ["rail-plus:stadler-kiss-3", 79840, "Q672992"],
    ["rail-plus:stadler-kiss-6", 150000, "Q3722002"],
    ["rail-plus:flirt-1-3", 58166, "Q668935"],
    ["rail-plus:flirt-1-4", 74266, "Q668935"],
  ];
  const newIds = new Set(newProtos.map(([id]) => id));
  const usage = new Map<string, number>();
  const byId = new Map<string, any>();
  let linked = 0;
  let total = 0;

  for (const file of fs.readdirSync(path.join(REPO_ROOT, "data", "vehicles")).filter((f) => f.endsWith(".omrail.json"))) {
    const cat = read(`vehicles/${file}`);
    const ratio = cat.scaleRatio as number;
    for (const a of cat.articles) {
      total++;
      byId.set(a.id, a);
      const refs = new Set<string>();
      if (a.prototypeRef) refs.add(a.prototypeRef);
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        refs.add(u.prototypeRef);
        if (newIds.has(u.prototypeRef)) {
          const p = protos.get(u.prototypeRef);
          assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
          if (u.lengthMm && p.lengthMm) {
            const dev = Math.abs((u.lengthMm * ratio) / p.lengthMm - 1);
            assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * ${ratio} vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
          }
          for (const r of u.railwayRefs ?? []) {
            assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
          }
          for (const e of u.eras ?? []) {
            assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
          }
        }
      }
      if (refs.size > 0) linked++;
      for (const r of refs) usage.set(r, (usage.get(r) ?? 0) + 1);
    }
  }

  for (const [id, len, wd] of newProtos) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.match(sourceUrls.get(id) ?? "", /oldid=\d+/, `${id}: source must use pinned oldid`);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
    if (p.traction === "ELECTRIC") {
      assert.ok(p.appearance?.pantographs?.length > 0, `${id}: electric prototype missing pantographs`);
    }
    assert.ok((usage.get(id) ?? 0) >= 1, `${id}: expected >= 1 linked article`);
  }

  // Sudexpress classification fixes
  const sud = read("vehicles/h0-sudexpress.omrail.json");
  for (const a of sud.articles) {
    if (/(?:CP Sgs|CP Lyv|CP Kbs)/.test(a.name) && a.units?.length === 1 && a.units[0].lengthMm === 162) {
      assert.equal(a.units[0].kind, "CAR", a.id);
      assert.equal(a.units[0].traction, "NONE", a.id);
    }
  }
  assert.equal(byId.get("h0-sudexpress:146417DC")?.units?.[0]?.traction, "DIESEL");
  assert.equal(byId.get("h0-sudexpress:MB-SE1")?.units?.[0]?.traction, "DIESEL");
  assert.equal(byId.get("h0-sudexpress:MB-SE1-S")?.units?.[0]?.traction, "DIESEL");
  assert.equal(byId.get("h0-sudexpress:NMJE89902")?.units?.[0]?.traction, "DIESEL");
  assert.equal(byId.get("h0-sudexpress:NMJE89902")?.units?.[0]?.prototypeRef, "rail-plus:euro4000");

  // Spot-checks across new and existing prototypes
  const checks: Array<[string, string]> = [
    ["h0-jaegerndorfer:27010", "de-rail:br-193"],
    ["h0-roco:72994", "de-rail:wr-360-c14"],
    ["h0-roco:72120", "ch-at-rail:sb-109"],
    ["h0-roco:63183", "rail-plus:br-650"],
    ["h0-roco-ac:79255", "ch-at-rail:re-4-4-ii"],
    ["h0-maerklin:47802", "freight-cars:sggrss-733"],
    ["h0-roco:63934", "de-rail:v-200-vorserie"],
    ["h0-liliput:L133240", "de-rail:br-704"],
    ["h0-liliput:L133860", "rail-plus:stadler-kiss-3"],
    ["h0-liliput:L133862", "rail-plus:flirt-1-3"],
    ["h0-liliput:L133863", "rail-plus:flirt-1-4"],
    ["h0-liliput:L133864", "rail-plus:stadler-kiss-6"],
    ["h0-roco:63052", "de-rail:br-423"],
    ["h0-roco-ac:69043", "ch-at-rail:rh-4010"],
    ["h0-piko:50803", "ch-at-rail:kkstb-170"],
    ["h0-maerklin:37301", "ch-at-rail:re-4-4-iv"],
  ];
  for (const [aid, expectedRef] of checks) {
    assert.equal(byId.get(aid)?.units?.[0]?.prototypeRef, expectedRef, aid);
  }

  assert.ok(total >= 36275, `expected >= 36275 articles, got ${total}`);
  assert.ok(linked >= 20500, `expected >= 20500 linked articles after DQ-82, got ${linked}`);
});

test("DQ-83: Hornby Group catalogs (11 catalogs, 2,821 articles), 2 makers, 13 railways, and 22 verified prototypes", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const mDoc = read("manufacturers/manufacturers.omrail.json");
  const makers = new Map<string, any>(mDoc.manufacturers.map((m: any) => [m.id, m]));
  assert.ok(makers.size >= 63, `manufacturers=${makers.size}`);
  assert.equal(makers.get("maker:rivarossi")?.parentRef, "maker:hornby");
  assert.equal(makers.get("maker:rivarossi")?.wikidataId, "Q2005933");
  assert.equal(makers.get("maker:electrotren")?.parentRef, "maker:hornby");
  assert.equal(makers.get("maker:electrotren")?.wikidataId, "Q1326186");
  for (const id of ["maker:hornby", "maker:arnold", "maker:jouef", "maker:lima"]) {
    assert.ok(makers.get(id)?.domains?.includes("VEHICLES"), `${id}: missing VEHICLES domain`);
  }

  const rwDoc = read("railways/railways.omrail.json");
  const rws = new Map<string, any>(rwDoc.railways.map((r: any) => [r.id, r]));
  assert.ok(rws.size >= 549, `railways=${rws.size}`);
  for (const id of ["railway:gwr", "railway:lms", "railway:sr", "railway:gbrf", "railway:drs", "railway:trenord", "railway:adif"]) {
    assert.ok(rws.has(id), `missing ${id}`);
  }
  assert.ok(rws.get("railway:db-cargo-uk")?.aliases?.includes("EWS"));

  const protos = new Map<string, any>();
  const srcUrls = new Map<string, string>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    const doc = read(`prototypes/${fn}.omrail.json`);
    for (const p of doc.prototypes) {
      protos.set(p.id, p);
      if (p.src && doc.sources?.[p.src]?.url) srcUrls.set(p.id, doc.sources[p.src].url);
    }
  }
  assert.ok(protos.size >= 1389, `prototypes=${protos.size}`);

  const newProtos: Array<[string, number, string]> = [
    ["rail-plus:lner-a4", 21650, "Q938253"],
    ["rail-plus:lbscr-a1x-terrier", 7938, "Q6457227"],
    ["rail-plus:gwr-castle", 19863, "Q5514956"],
    ["rail-plus:br-9f", 20168, "Q4034744"],
    ["rail-plus:br-class-37", 18745, "Q3306037"],
    ["rail-plus:br-class-47", 19380, "Q3246420"],
    ["rail-plus:br-class-50", 20879, "Q4970826"],
    ["rail-plus:br-class-55-deltic", 21184, "Q796898"],
    ["rail-plus:br-class-60", 21340, "Q2975723"],
    ["rail-plus:br-class-91", 19400, "Q1114573"],
    ["rail-plus:fs-e464", 15930, "Q898467"],
    ["rail-plus:fs-etr-470", 236600, "Q668075"],
    ["rail-plus:fs-etr-610", 187400, "Q1023756"],
    ["rail-plus:renfe-444", 78350, "Q3425403"],
    ["rail-plus:renfe-440", 80164, "Q788189"],
    ["rail-plus:renfe-591", 13298, "Q3425418"],
    ["rail-plus:renfe-309", 9960, "Q2736163"],
    ["rail-plus:sncf-241-p", 27117, "Q2815194"],
    ["rail-plus:sncf-bb-36000", 19110, "Q945370"],
    ["rail-plus:sncf-x-73500", 28900, "Q445916"],
    ["ch-at-rail:rh-1040", 12920, "Q293631"],
    ["de-rail:br-627-0", 22500, "Q325311"],
  ];
  const newIds = new Set(newProtos.map(([id]) => id));
  const usage = new Map<string, number>();

  const specs: Array<[string, number, number]> = [
    ["oo-hornby", 863, 76.2],
    ["tt-hornby", 171, 120],
    ["n-arnold", 630, 160],
    ["tt-arnold", 92, 120],
    ["h0-rivarossi", 460, 87],
    ["h0-rivarossi-ac", 15, 87],
    ["h0-jouef", 263, 87],
    ["h0-jouef-ac", 1, 87],
    ["h0-electrotren", 243, 87],
    ["h0-electrotren-ac", 2, 87],
    ["h0-lima", 81, 87],
  ];
  const byCid = new Map<string, any>();
  let hornbyLinked = 0;
  for (const [cid, minCount, ratio] of specs) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    byCid.set(cid, cat);
    assert.match(cat.name, /^(Z|N|TT|H0[efm]?|0[em]?|1|G|S|00|OO) – /, `${cid}: name`);
    assert.ok(cat.articles.length >= minCount, `${cid}: ${cat.articles.length} < ${minCount}`);
    for (const a of cat.articles) {
      assert.doesNotMatch(a.name, /Test Train \d|Steampunk Paint Pack|Acrylic Paint/i, a.id);
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (u.lengthMm && p.lengthMm) {
          const dev = Math.abs((u.lengthMm * ratio) / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * ${ratio} vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
        }
        for (const r of u.railwayRefs ?? []) {
          assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
        }
        for (const e of u.eras ?? []) {
          assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
        }
        if (newIds.has(u.prototypeRef)) usage.set(u.prototypeRef, (usage.get(u.prototypeRef) ?? 0) + 1);
        hornbyLinked++;
      }
    }
  }

  for (const [dcId, acId] of [
    ["h0-rivarossi", "h0-rivarossi-ac"],
    ["h0-jouef", "h0-jouef-ac"],
    ["h0-electrotren", "h0-electrotren-ac"],
  ] as const) {
    const dcSet = new Set<string>(byCid.get(dcId).articles.map((a: any) => a.article));
    const overlap = byCid.get(acId).articles.filter((a: any) => dcSet.has(a.article)).map((a: any) => a.article);
    assert.deepEqual(overlap, [], `${dcId}/${acId} overlap: ${overlap.join(", ")}`);
  }

  for (const [id, len, wd] of newProtos) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.match(srcUrls.get(id) ?? "", /oldid=\d+/, `${id}: source must use pinned oldid`);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
    if (p.traction === "ELECTRIC") {
      assert.ok(p.appearance?.pantographs?.length > 0, `${id}: electric prototype missing pantographs`);
    }
    assert.ok((usage.get(id) ?? 0) >= 1, `${id}: expected >= 1 linked Hornby article`);
  }
  assert.ok(hornbyLinked >= 350, `expected >= 350 Hornby Group links, got ${hornbyLinked}`);

  // Option C: E_MISSING_LENGTH relaxed only when linked prototype has lengthMm or extensions.lengthNotPublished === true
  const baseDoc = {
    omrail: "0.1.0",
    kind: "vehicle-catalog",
    id: "n-optc",
    name: "N – Test",
    lang: "en",
    scale: "N",
    scaleRatio: 160,
    sources: { s1: { type: "MANUFACTURER", title: "Test" } },
  };
  const protoLens = new Map<string, number>([["rail-plus:fs-e464", 15930]]);
  const okProto: ValidationIssue[] = [];
  checkVehicleCatalog(
    { ...baseDoc, articles: [{ id: "n-optc:1", article: "1", name: "Linked", src: "s1", units: [{ kind: "LOCO", prototypeRef: "rail-plus:fs-e464" }] }] },
    "optc-proto.omrail.json",
    okProto,
    new Set(["rail-plus:fs-e464"]),
    undefined,
    undefined,
    protoLens
  );
  assert.equal(okProto.length, 0, JSON.stringify(okProto));
  const okFlag: ValidationIssue[] = [];
  checkVehicleCatalog(
    { ...baseDoc, articles: [{ id: "n-optc:2", article: "2", name: "Unpublished", src: "s1", extensions: { lengthNotPublished: true }, units: [{ kind: "CAR" }] }] },
    "optc-flag.omrail.json",
    okFlag,
    new Set(),
    undefined,
    undefined,
    protoLens
  );
  assert.equal(okFlag.length, 0, JSON.stringify(okFlag));
  const stillErr: ValidationIssue[] = [];
  checkVehicleCatalog(
    { ...baseDoc, articles: [{ id: "n-optc:3", article: "3", name: "Missing", src: "s1", units: [{ kind: "CAR" }] }] },
    "optc-err.omrail.json",
    stillErr,
    new Set(),
    undefined,
    undefined,
    protoLens
  );
  assert.ok(stillErr.some((e) => e.code === "E_MISSING_LENGTH"));
});

test("DQ-84: Hornby Group linking offensive, UK blister-length cleanup, and 20 new UK/EU prototypes", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  const srcUrls = new Map<string, string>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    const doc = read(`prototypes/${fn}.omrail.json`);
    for (const p of doc.prototypes) {
      protos.set(p.id, p);
      if (p.src && doc.sources?.[p.src]?.url) srcUrls.set(p.id, doc.sources[p.src].url);
    }
  }
  assert.ok(protos.size >= 1409, `expected >= 1409 prototypes, got ${protos.size}`);

  const newProtos: Array<[string, number, string]> = [
    ["rail-plus:lms-coronation", 22498, "Q6459091"],
    ["rail-plus:lms-princess-royal", 22663, "Q6459129"],
    ["rail-plus:sr-merchant-navy", 21234, "Q7392898"],
    ["rail-plus:lms-black-5", 19399, "Q6459158"],
    ["rail-plus:br-class-08", 8915, "Q12053606"],
    ["rail-plus:br-class-31", 17297, "Q4970767"],
    ["rail-plus:br-class-73", 16360, "Q4970846"],
    ["rail-plus:br-class-87", 17831, "Q3306530"],
    ["rail-plus:br-class-90", 18745, "Q2401812"],
    ["rail-plus:br-mk1", 19355, "Q4970953"],
    ["rail-plus:br-mk2", 19660, "Q3301225"],
    ["rail-plus:br-mk3", 23000, "Q2271383"],
    ["rail-plus:br-mk4", 23000, "Q4970934"],
    ["rail-plus:fs-e652", 17800, "Q577882"],
    ["rail-plus:fs-aln-668", 22110, "Q948511"],
    ["rail-plus:fs-d245", 9240, "Q3836081"],
    ["rail-plus:renfe-443", 107170, "Q732849"],
    ["rail-plus:renfe-592", 70214, "Q851594"],
    ["rail-plus:renfe-277", 20567, "Q3425362"],
    ["rail-plus:cc-21000", 20190, "Q823904"],
  ];
  const newIds = new Set(newProtos.map(([id]) => id));
  const usage = new Map<string, number>();

  const hornbyCids = [
    "oo-hornby", "tt-hornby", "n-arnold", "tt-arnold",
    "h0-rivarossi", "h0-rivarossi-ac", "h0-jouef", "h0-jouef-ac",
    "h0-electrotren", "h0-electrotren-ac", "h0-lima",
  ];
  const byId = new Map<string, any>();
  let hornbyLinked = 0;
  for (const cid of hornbyCids) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    const ratio = cat.scaleRatio as number;
    for (const a of cat.articles) {
      byId.set(a.id, a);
      assert.equal(a.extensions?.shopLengthCm, undefined, `${a.id}: shopLengthCm must not exist`);
      for (const u of a.units ?? []) {
        if (!u.prototypeRef) continue;
        const p = protos.get(u.prototypeRef);
        assert.ok(p, `${a.id} unknown ${u.prototypeRef}`);
        if (u.lengthMm && p.lengthMm) {
          const dev = Math.abs((u.lengthMm * ratio) / p.lengthMm - 1);
          assert.ok(dev < 0.03, `${a.id} ${u.lengthMm}mm * ${ratio} vs ${p.id} ${p.lengthMm}mm (dev=${dev.toFixed(4)})`);
        }
        for (const r of u.railwayRefs ?? []) {
          assert.ok(!p.railwayRefs?.length || p.railwayRefs.includes(r), `${a.id} railway ${r} not in ${p.id}`);
        }
        for (const e of u.eras ?? []) {
          assert.ok(!p.eras?.length || p.eras.includes(e), `${a.id} era ${e} not in ${p.id}`);
        }
        if (newIds.has(u.prototypeRef)) usage.set(u.prototypeRef, (usage.get(u.prototypeRef) ?? 0) + 1);
        hornbyLinked++;
      }
    }
  }

  for (const [id, len, wd] of newProtos) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.match(srcUrls.get(id) ?? "", /oldid=\d+/, `${id}: source must use pinned oldid`);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
    if (p.traction === "ELECTRIC") {
      assert.ok(p.appearance?.pantographs?.length > 0, `${id}: electric prototype missing pantographs`);
    }
    assert.ok((usage.get(id) ?? 0) >= 1, `${id}: expected >= 1 linked article`);
  }

  // Spot-checks including Class 08 diesel/FGW fix, blister-length removal, UK coaches, EU locos
  assert.equal(byId.get("oo-hornby:R3899")?.units?.[0]?.traction, "DIESEL");
  assert.equal(byId.get("oo-hornby:R3899")?.units?.[0]?.prototypeRef, "rail-plus:br-class-08");
  assert.equal(byId.get("oo-hornby:R3900")?.units?.[0]?.prototypeRef, "rail-plus:br-class-08");
  assert.equal(byId.get("oo-hornby:R30041TTS")?.units?.[0]?.prototypeRef, "rail-plus:br-class-37");
  assert.equal(byId.get("oo-hornby:R30041TTS")?.units?.[0]?.lengthMm, undefined);
  assert.equal(byId.get("tt-hornby:TT3011M")?.units?.[0]?.prototypeRef, "rail-plus:lms-coronation");
  assert.equal(byId.get("oo-hornby:R4847")?.units?.[0]?.prototypeRef, "rail-plus:br-mk1");
  assert.equal(byId.get("oo-hornby:R40494")?.units?.[0]?.prototypeRef, "rail-plus:br-mk3");
  assert.equal(byId.get("h0-rivarossi:HR2701")?.units?.[0]?.prototypeRef, "rail-plus:fs-e652");
  assert.equal(byId.get("n-arnold:HN2491S")?.units?.[0]?.prototypeRef, "de-rail:br-181-2");
  assert.equal(byId.get("n-arnold:HN2648S")?.units?.[0]?.prototypeRef, "rail-plus:cc-21000");
  assert.equal(byId.get("h0-electrotren:E3420D")?.units?.[0]?.prototypeRef, "rail-plus:renfe-592");
  assert.equal(byId.get("n-arnold:HN6426")?.units?.[0]?.prototypeRef, undefined);
  assert.equal(byId.get("h0-rivarossi:HR4410")?.units?.[0]?.prototypeRef, undefined);

  assert.ok(hornbyLinked >= 720, `expected >= 720 Hornby Group links after DQ-84, got ${hornbyLinked}`);
});

test("DQ-85: verified single-unit sets split into individual units with <3% prototype length match", () => {
  const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(
    path.join(REPO_ROOT, "data", dir, name + ".omrail.json"), "utf8"));
  const prototypes = new Map<string, any>(
    ["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
      .flatMap((n) => read("prototypes", n).prototypes)
      .map((p: any) => [p.id, p])
  );

  const checkTolerance = (ratio: number, art: any) => {
    for (let i = 0; i < art.units.length; i++) {
      const u = art.units[i];
      if (!u.prototypeRef) continue;
      const p = prototypes.get(u.prototypeRef);
      assert.ok(p, `${art.id}.units[${i}] unknown ${u.prototypeRef}`);
      if (p.lengthMm && u.lengthMm) {
        assert.ok(Math.abs((u.lengthMm * ratio) / p.lengthMm - 1) < 0.03,
          `${art.id}.units[${i}]: ${u.lengthMm} mm * ${ratio} vs ${p.id} ${p.lengthMm} mm`);
      }
    }
  };

  const h0fl = read("vehicles", "h0-fleischmann");
  const h0flById = new Map<string, any>(h0fl.articles.map((a: any) => [a.id, a]));
  for (const id of ["h0-fleischmann:445001", "h0-fleischmann:445071"]) {
    const a = h0flById.get(id);
    assert.equal(a.units.length, 2, id);
    assert.equal(a.units[0].prototypeRef, "de-rail:ice-1");
    assert.equal(a.units[1].prototypeRef, "de-rail:ice-1");
    assert.equal(a.units[0].powered, true);
    assert.equal(a.units[1].powered, false);
    assert.equal(a.units[0].lengthMm, 236);
    assert.equal(a.units[1].lengthMm, 236);
    assert.equal(a.units[1].digital, undefined);
    checkTolerance(h0fl.scaleRatio, a);
  }
  for (const id of ["h0-fleischmann:440501", "h0-fleischmann:440571"]) {
    const a = h0flById.get(id);
    assert.equal(a.units.length, 2, id);
    assert.equal(a.units[0].prototypeRef, "de-rail:vt-95");
    assert.equal(a.units[0].lengthMm, 153);
    assert.equal(a.units[1].prototypeRef, "passenger-cars:vb-142");
    assert.equal(a.units[1].lengthMm, 127);
    assert.equal(a.units[1].digital, undefined);
    checkTolerance(h0fl.scaleRatio, a);
  }
  for (const [id, n, ref] of [
    ["h0-fleischmann:531104", 3, "freight-cars:gs-210"],
    ["h0-fleischmann:533705", 2, "freight-cars:hbis-299"],
    ["h0-fleischmann:552314", 2, "freight-cars:falns-183"],
    ["h0-fleischmann:552315", 2, "freight-cars:falns-183"],
    ["h0-fleischmann:552316", 3, "freight-cars:falns-183"],
    ["h0-fleischmann:552317", 3, "freight-cars:falns-183"],
  ] as const) {
    const a = h0flById.get(id);
    assert.equal(a.units.length, n, id);
    for (const u of a.units) assert.equal(u.prototypeRef, ref, id);
    checkTolerance(h0fl.scaleRatio, a);
  }

  const nfl = read("vehicles", "n-fleischmann");
  const nflById = new Map<string, any>(nfl.articles.map((a: any) => [a.id, a]));
  for (const id of ["n-fleischmann:741003", "n-fleischmann:741073"]) {
    const a = nflById.get(id);
    assert.equal(a.units.length, 4, id);
    assert.equal(a.units[0].prototypeRef, "de-rail:br-601");
    assert.equal(a.units[1].prototypeRef, "passenger-cars:vt-11-5-mittelwagen");
    assert.equal(a.units[2].prototypeRef, "passenger-cars:vt-11-5-mittelwagen");
    assert.equal(a.units[3].prototypeRef, "de-rail:br-601");
    assert.equal(a.units[0].powered, true);
    assert.equal(a.units[3].powered, false);
    checkTolerance(nfl.scaleRatio, a);
  }
  for (const [id, n, ref] of [
    ["n-fleischmann:845101", 2, "freight-cars:f-z-120"],
    ["n-fleischmann:845102", 2, "freight-cars:f-z-120"],
    ["n-fleischmann:845103", 2, "freight-cars:f-z-120"],
    ["n-fleischmann:852416", 2, "freight-cars:falns-183"],
    ["n-fleischmann:852417", 2, "freight-cars:falns-183"],
  ] as const) {
    const a = nflById.get(id);
    assert.equal(a.units.length, n, id);
    for (const u of a.units) assert.equal(u.prototypeRef, ref, id);
    checkTolerance(nfl.scaleRatio, a);
  }

  const h0ti = read("vehicles", "h0-tillig");
  const h0tiById = new Map<string, any>(h0ti.articles.map((a: any) => [a.id, a]));
  assert.equal(h0tiById.get("h0-tillig:79003").units.length, 2);
  assert.equal(h0tiById.get("h0-tillig:79003").units[0].traction, "DIESEL");
  assert.equal(h0tiById.get("h0-tillig:79003").units[0].prototypeRef, "de-rail:vt-2-09");
  assert.equal(h0tiById.get("h0-tillig:79004").units.length, 2);
  assert.equal(h0tiById.get("h0-tillig:79004").units[0].prototypeRef, "de-rail:vt-2-09");
  checkTolerance(h0ti.scaleRatio, h0tiById.get("h0-tillig:79003"));
  checkTolerance(h0ti.scaleRatio, h0tiById.get("h0-tillig:79004"));

  const ttti = read("vehicles", "tt-tillig");
  const tttiById = new Map<string, any>(ttti.articles.map((a: any) => [a.id, a]));
  for (const id of ["tt-tillig:01353", "tt-tillig:01368"]) {
    const a = tttiById.get(id);
    assert.equal(a.units.length, 3, id);
    assert.equal(a.units[0].prototypeRef, "de-rail:ice-1");
    assert.equal(a.units[1].prototypeRef, "passenger-cars:ice-1-mittelwagen");
    assert.equal(a.units[2].prototypeRef, "de-rail:ice-1");
    checkTolerance(ttti.scaleRatio, a);
  }
  for (const id of ["tt-tillig:01052", "tt-tillig:01082"]) {
    const a = tttiById.get(id);
    assert.equal(a.units.length, 3, id);
    for (const u of a.units) {
      assert.equal(u.kind, "CAR", id);
      assert.equal(u.prototypeRef, "passenger-cars:ice-1-mittelwagen", id);
    }
    checkTolerance(ttti.scaleRatio, a);
  }
});

test("DQ-86: traction fixes, dirty title cleanup, category reclassification, and mis-imported multi-car set splits", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const files = fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"));
  const readCat = (name: string) => JSON.parse(fs.readFileSync(path.join(vehDir, `${name}.omrail.json`), "utf8"));
  const prototypes = new Map<string, any>(
    ["de-rail", "ch-at-rail", "rail-plus", "passenger-cars", "freight-cars"]
      .flatMap((n) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", "prototypes", `${n}.omrail.json`), "utf8")).prototypes)
      .map((p: any) => [p.id, p])
  );

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    for (const art of doc.articles) {
      assert.doesNotMatch(art.name, /\bwerksseitig(?:\s+ausverkauft)?\s*-?\s*$/i, `dirty title: ${art.id} => ${art.name}`);
      for (const u of art.units ?? []) {
        if ((u.kind === "LOCO" || u.kind === "RAILCAR") && u.traction === "ELECTRIC") {
          const text = `${u.name ?? ""} ${art.name}`;
          const isHybrid = /zweikraft|hybrid|dual[- ]?mode|bi-?mode/i.test(text);
          const isTrailer = /\b(?:beiwagen|steuerwagen|mittelwagen|ohne\s+antrieb|dummy)\b/i.test(u.name ?? "");
          if (!isHybrid && !isTrailer) {
            assert.doesNotMatch(
              text,
              /\b(?:dieselloks?(?:omotive)?|dieseltriebwagen|dieseltriebzug|diesel-?rangierlok|diesel-?doppellok(?:omotive)?|diesel-?hydraulisch\w*|diesel-?elektrisch\w*)\b/i,
              `diesel mistagged ELECTRIC: ${art.id} => ${text}`
            );
          }
        }
      }
    }
  }

  // Verified split sets & <3% prototype length match
  const checks: Array<[string, string, number]> = [
    ["tt-tillig", "tt-tillig:01061", 2],
    ["tt-tillig", "tt-tillig:01611", 3],
    ["tt-tillig", "tt-tillig:01612", 3],
    ["h0-maerklin", "h0-maerklin:43172", 2],
    ["h0-maerklin", "h0-maerklin:43173", 2],
    ["h0-fleischmann", "h0-fleischmann:509601", 2],
    ["1-maerklin", "1-maerklin:55303", 2],
    ["h0-piko", "h0-piko:96854", 2],
    ["h0-brawa-ac", "h0-brawa-ac:44577", 3],
    ["n-brawa", "n-brawa:64545", 3],
    ["h0-roco", "h0-roco:67028", 2],
  ];
  for (const [catName, aid, expectedUnits] of checks) {
    const cat = readCat(catName);
    const art = cat.articles.find((a: any) => a.id === aid);
    assert.ok(art, `missing ${aid}`);
    assert.equal(art.units.length, expectedUnits, `${aid} unit count`);
    for (let i = 1; i < art.units.length; i++) {
      assert.equal(art.units[i].digital, undefined, `${aid}.units[${i}] must not duplicate digital`);
    }
    for (const u of art.units) {
      if (u.prototypeRef) {
        const p = prototypes.get(u.prototypeRef);
        assert.ok(p, `${aid} unknown ${u.prototypeRef}`);
        if (p.lengthMm && u.lengthMm) {
          assert.ok(Math.abs((u.lengthMm * cat.scaleRatio) / p.lengthMm - 1) < 0.03,
            `${aid}: ${u.lengthMm} * ${cat.scaleRatio} vs ${p.id} ${p.lengthMm}`);
        }
      }
    }
  }

  // Category & traction spot-checks
  const m1 = readCat("1-maerklin").articles.find((a: any) => a.id === "1-maerklin:55303");
  assert.equal(m1.units[0].traction, "DIESEL");
  assert.equal(m1.units[0].powered, true);
  assert.equal(m1.units[1].powered, false);
  const iceAdd = readCat("tt-tillig").articles.find((a: any) => a.id === "tt-tillig:01611");
  assert.equal(iceAdd.units[0].kind, "CAR");
  assert.equal(iceAdd.units[0].prototypeRef, "passenger-cars:ice-1-mittelwagen");
  assert.equal(iceAdd.units[2].category, "DINING");
  const npz = readCat("h0-piko").articles.find((a: any) => a.id === "h0-piko:96854");
  assert.equal(npz.units[0].kind, "RAILCAR");
  assert.equal(npz.units[1].category, "CONTROL_TRAILER");
  const metro = readCat("h0-brawa-ac").articles.find((a: any) => a.id === "h0-brawa-ac:44577");
  assert.equal(metro.units[0].category, "CONTROL_TRAILER");
  const h0b = readCat("h0-brawa").articles.find((a: any) => a.id === "h0-brawa:46635");
  if (h0b) assert.notEqual(h0b.units[0].category, "BOX");
  const m58 = readCat("1-maerklin").articles.find((a: any) => a.id === "1-maerklin:58119");
  if (m58) assert.notEqual(m58.units[0].category, "BOX");

  // DQ-86 prototype updates
  const rhbGe66 = prototypes.get("ch-at-rail:rhb-ge-6-6-ii");
  assert.equal(rhbGe66.appearance.articulated, true);
  for (const pid of ["de-rail:e-52", "de-rail:e-77", "de-rail:e-91"]) {
    const p = prototypes.get(pid);
    assert.equal(p.livery.wheels, "#9e2320", pid);
    assert.ok(p.appearance.wheels.every((w: any) => w.spokes === true), `${pid} spokes`);
    assert.ok(p.appearance.wheels.some((w: any) => w.driven === true), `${pid} driven`);
  }
});

test("DQ-87: official PDF enrichment preserves schema validity, scale radius bounds, and baselines", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const files = fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"));
  const bounds: Record<string, [number, number]> = {
    Z: [145, 500], N: [190, 600], TT: [260, 700],
    H0: [300, 1200], HO: [300, 1200], OO: [300, 1200],
    H0m: [100, 600], H0e: [100, 600], H0f: [100, 600],
    "0": [500, 2500], "0m": [500, 2500], "1": [600, 3000],
    G: [550, 2500], IIm: [550, 2500],
  };

  let coupler = 0;
  let lighting = 0;
  let minRadiusMm = 0;
  let railwayRefs = 0;
  let tractionTires = 0;
  let runningNumber = 0;
  const byId = new Map<string, any>();

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    const cid: string = doc.id;
    const defCpl = Boolean(doc.defaults?.coupler);
    const scaleKey = cid.startsWith("h0m-") ? "H0m"
      : cid.startsWith("h0e-") ? "H0e"
      : cid.startsWith("h0f-") ? "H0f"
      : cid.startsWith("0m-") ? "0m"
      : doc.scale;
    const lim = bounds[scaleKey];

    for (const art of doc.articles) {
      byId.set(art.id, art);
      if (art.lighting) assert.ok(Object.keys(art.lighting).length > 0, `empty article lighting: ${art.id}`);
      for (const u of art.units ?? []) {
        if (defCpl || art.coupler || u.coupler) coupler++;
        const lgt = u.lighting ?? art.lighting;
        if (lgt) {
          assert.ok(Object.keys(lgt).length > 0, `empty unit lighting: ${art.id}`);
          lighting++;
        }
        if (u.minRadiusMm !== undefined) {
          minRadiusMm++;
          const g = u.gaugeMm ?? art.gaugeMm ?? doc.gaugeMm;
          const isNarrowH0 = scaleKey === "H0" && g !== undefined && g < 16;
          const isTram = /straßenbahn|tram/i.test(art.name);
          if (lim && !isNarrowH0 && !isTram) {
            assert.ok(u.minRadiusMm >= lim[0] - 50 && u.minRadiusMm <= lim[1] + 500,
              `out-of-bounds minRadiusMm ${u.minRadiusMm} on ${art.id} (${scaleKey})`);
          } else if (isNarrowH0 || isTram) {
            assert.ok(u.minRadiusMm >= 100 && u.minRadiusMm <= 1200,
              `out-of-bounds narrow/tram minRadiusMm ${u.minRadiusMm} on ${art.id}`);
          }
        }
        if (art.railwayRefs || u.railwayRefs) railwayRefs++;
        if (u.physics?.tractionTires !== undefined) tractionTires++;
        if (u.runningNumber) runningNumber++;
      }
    }
  }

  assert.ok(coupler >= 29000, `expected >= 29000 coupler units, got ${coupler}`);
  assert.ok(lighting >= 22400, `expected >= 22400 lighting units, got ${lighting}`);
  assert.ok(minRadiusMm >= 15400, `expected >= 15400 minRadiusMm units, got ${minRadiusMm}`);
  assert.ok(railwayRefs >= 36000, `expected >= 36000 railwayRefs units, got ${railwayRefs}`);
  assert.ok(tractionTires >= 6200, `expected >= 6200 tractionTires units, got ${tractionTires}`);
  assert.ok(runningNumber >= 8700, `expected >= 8700 runningNumber units, got ${runningNumber}`);

  // Representative spot-checks across manufacturers
  const r52538 = byId.get("h0-roco:52538");
  assert.equal(r52538?.units[0].coupler, "NEM 362 mit KK-Kinematik");
  assert.equal(r52538?.units[0].minRadiusMm, 358);
  assert.equal(r52538?.units[0].runningNumber, "212 053-3");
  assert.equal(r52538?.units[0].physics?.tractionTires, 1);

  const t01121 = byId.get("tt-tillig:01121");
  assert.equal(t01121?.units[0].coupler, "NEM 358 mit KK-Kinematik");

  const h1294 = byId.get("oo-hornby:R1294M");
  assert.equal(h1294?.units[0].coupler, "Tension Lock");
  assert.equal(h1294?.units[0].minRadiusMm, 371);

  const lgb20121 = byId.get("g-lgb:20121");
  assert.equal(lgb20121?.units[0].lighting?.technology, "LED");
  assert.equal(lgb20121?.units[0].lighting?.directional, true);
});

test("DQ-88: Round 2 targeted fixes, category alignment, missing category/traction cleanup", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const readCat = (name: string) => JSON.parse(fs.readFileSync(path.join(vehDir, `${name}.omrail.json`), "utf8"));
  const files = fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"));

  const t96112 = readCat("tt-tillig").articles.find((a: any) => a.id === "tt-tillig:96112");
  assert.equal(t96112.name, "Diesellokomotive V 60 DR");
  assert.deepEqual(t96112.units[0].railwayRefs, ["railway:dr"]);

  const m26800 = readCat("h0-maerklin").articles.find((a: any) => a.id === "h0-maerklin:26800");
  assert.ok(m26800.units.filter((u: any) => u.kind === "LOCO").every((u: any) => u.traction !== "NONE"));

  const fl564204 = readCat("h0-fleischmann").articles.find((a: any) => a.id === "h0-fleischmann:564204");
  assert.equal(fl564204.units.length, 2);
  assert.equal(fl564204.units[0].category, "PASSENGER");

  const t01034 = readCat("tt-tillig").articles.find((a: any) => a.id === "tt-tillig:01034");
  assert.equal(t01034.units.length, 2);
  assert.equal(t01034.units[0].category, "BOX");

  const h70083 = readCat("h0-tillig").articles.find((a: any) => a.id === "h0-tillig:70083");
  assert.equal(h70083.units.length, 3);
  assert.equal(h70083.units[0].category, "CONTROL_TRAILER");
  assert.equal(h70083.units[1].category, "PASSENGER");
  assert.equal(h70083.units[1].lighting?.headlights, undefined);

  const klv = readCat("1-km1").articles.find((a: any) => a.id === "1-km1:101201");
  assert.equal(klv.units[0].kind, "RAILCAR");
  assert.equal(klv.units[0].category, "MAINTENANCE");
  assert.equal(klv.units[0].traction, "DIESEL");

  const m47801 = readCat("h0-maerklin").articles.find((a: any) => a.id === "h0-maerklin:47801");
  assert.equal(m47801.units[0].category, "FLAT");

  let carMissingCat = 0;
  let locoMissingTr = 0;
  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    for (const art of doc.articles) {
      for (const u of art.units ?? []) {
        if (u.kind === "CAR" && !u.category && !art.category) carMissingCat++;
        if ((u.kind === "LOCO" || u.kind === "RAILCAR") && !u.traction) locoMissingTr++;
      }
    }
  }
  assert.ok(carMissingCat <= 500, `expected <= 500 cars missing category, got ${carMissingCat}`);
  assert.ok(locoMissingTr <= 210, `expected <= 210 locos/railcars missing traction, got ${locoMissingTr}`);
});

test("DQ-89: Wave 2 PDF enrichment baselines across 17 archives and control-trailer interfaces", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const files = fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"));
  const byId = new Map<string, any>();
  let coupler = 0;
  let lighting = 0;
  let minRadiusMm = 0;
  let digitalInterface = 0;
  let weightGrams = 0;

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    const defCpl = Boolean(doc.defaults?.coupler);
    for (const art of doc.articles) {
      byId.set(art.id, art);
      for (const u of art.units ?? []) {
        if (defCpl || art.coupler || u.coupler) coupler++;
        const lgt = u.lighting ?? art.lighting;
        if (lgt && Object.keys(lgt).length > 0) lighting++;
        if (u.minRadiusMm !== undefined) minRadiusMm++;
        if (u.digital?.interface) digitalInterface++;
        if (u.physics?.weightGrams !== undefined) weightGrams++;
      }
    }
  }

  assert.ok(coupler >= 32600, `expected >= 32600 coupler units, got ${coupler}`);
  assert.ok(lighting >= 23400, `expected >= 23400 lighting units, got ${lighting}`);
  assert.ok(minRadiusMm >= 15700, `expected >= 15700 minRadiusMm units, got ${minRadiusMm}`);
  assert.ok(digitalInterface >= 10600, `expected >= 10600 digital.interface units, got ${digitalInterface}`);
  assert.ok(weightGrams >= 710, `expected >= 710 weightGrams units, got ${weightGrams}`);

  assert.equal(byId.get("h0-piko:55050")?.units[0].coupler, "NEM 362 mit KK-Kinematik");
  assert.equal(byId.get("h0-piko:55050")?.units[0].minRadiusMm, 358);
  assert.equal(byId.get("h0-sudexpress:S1592170")?.units[0].coupler, "NEM 362 mit KK-Kinematik");
  assert.equal(byId.get("tt-hornby:TT3011M")?.units[0].minRadiusMm, 310);
  assert.equal(byId.get("tt-hornby:TT3011M")?.units[0].physics?.weightGrams, 160);
  assert.equal(byId.get("tt-tillig:16809")?.units[0].digital?.interface, "NEM 651");
});

test("DQ-91: dependencies in parentheses are not additional table columns", () => {
  assert.equal(embeddedFunctionColumn("Kurvenquietschen (nur mit F1 und bei Fahrt)"), false);
  assert.equal(embeddedFunctionColumn("Licht (weiß/rot) F10 Tür"), true);
  assert.equal(embeddedFunctionColumn("Licht (nur mit F1 und bei Fahrt"), true);
});

test("DQ-90–98: preserve variants, conditions, omitted keys and documented conflicts", () => {
  const catalogs = new Map<string, Map<string, any>>();
  const article = (id: string) => {
    const cid = id.split(":")[0];
    if (!catalogs.has(cid)) {
      const file = path.join(REPO_ROOT, "data/vehicles", cid + ".omrail.json");
      catalogs.set(cid, new Map(JSON.parse(fs.readFileSync(file, "utf8")).articles.map((a: any) => [a.id, a])));
    }
    const a = catalogs.get(cid)!.get(id);
    assert.ok(a, id);
    return a;
  };
  const digital = (id: string) => article(id).units[0].digital;
  const fn = (id: string, key: number) => digital(id).functions?.find((f: any) => f.key === key);
  for (const key of [7, 10]) {
    assert.match(fn("h0-roco:70024", key).label, /F1.*Fahrt/);
  }
  assert.equal(fn("h0-roco-ac:78603", 0).role, "HEADLIGHT");
  assert.equal(fn("h0-maerklin:39568", 9).role, "COUPLING_SOUND");
  for (const id of ["h0-tillig:73131", "h0-tillig:73132"]) {
    assert.equal(article(id).units[0].traction, "DIESEL");
    assert.equal(digital(id).decoder, "INSTALLED");
    assert.equal(digital(id).interface, undefined);
    assert.deepEqual(digital(id).protocols, ["DCC", "MM"]);
    assert.equal(fn(id, 3).role, "INTERIOR_LIGHT");
  }
  assert.equal(digital("tt-tillig:04240").interface, undefined);
  assert.deepEqual(digital("tt-tillig:04240").functions.map((f: any) => f.key), [0, 3, 4, 5]);
  assert.equal(digital("n-arnold:HN2683S").interface, "Next18");
  assert.equal(digital("n-arnold:HN2683S").sound, "INSTALLED");
  assert.match(article("h0-tillig:72026").manualUrl, /72026_27/);
  assert.match(article("0-km1:169832").manualUrl, /Bedienungsanleitung_BR98/);
  assert.equal(article("0-km1:167501").units[0].minRadiusMm, 910);
  assert.equal(digital("0-km1:167501").functions, undefined);
  assert.match(fn("0-km1:168201", 3).label, /CV 164/);
  assert.match(fn("h0-piko-ac:55929", 13).label, /versionsabhängig/);
  for (const key of [10, 11, 12, 13]) assert.equal(fn("h0-roco:71402", key).label, "Ansage");
  for (const id of ["h0-maerklin:36026", "h0-trix:25030"]) assert.equal(fn(id, 31), undefined);
  assert.equal(fn("h0-roco:71386", 23), undefined);
  assert.match(fn("h0-roco:71386", 25).label, /Lautstärke -/);
  assert.equal(fn("n-fleischmann:717474", 17), undefined);
  assert.equal(fn("n-fleischmann:717474", 18).role, "GENERATOR_SOUND");
  assert.equal(fn("g-lgb:28516", 0), undefined);
  assert.match(fn("g-lgb:28516", 24).label, /Bahnhof/);
  // DQ-95: preserve sparse assignments and separate controller addresses.
  const numbers = (id: string) => digital(id).functions.map((f: any) => f.key);
  assert.deepEqual(numbers("h0-maerklin:37384"), [0, 3, 4]);
  assert.deepEqual(numbers("h0-maerklin:36473"), [4]);
  assert.deepEqual(numbers("h0-trix:22210"), [2, 3, 4, 6, 7, 8, 9, 10]);
  assert.equal(fn("h0-trix:22210", 2).role, "SOUND_MASTER");
  assert.match(fn("h0-trix:22028", 5).label, /mit F2/);
  assert.equal(fn("h0-trix:25012", 31), undefined);
  assert.deepEqual(numbers("n-minitrix:16581"), [0, 4, 6, 8]);
  assert.equal(fn("n-minitrix:12449", 8).role, "SOUND_FADE");
  for (const id of ["h0-jaegerndorfer:29702", "h0-jaegerndorfer-ac:19702"]) {
    assert.match(fn(id, 7).label, /F11.*rückwärts/);
    for (const key of [2, 3, 5, 11, 14, 22, 23]) assert.equal(fn(id, key), undefined);
  }
  assert.equal(fn("n-jaegerndorfer:63102", 9).label, "Lautlos");
  assert.match(article("tt-tillig:02763").manualUrl, /364596/);
  assert.match(article("tt-tillig:16033").manualUrl, /16030-56_367356-preu/);
  // DQ-96: second product documents, variant columns and conflicting translations.
  assert.equal(fn("n-fleischmann:726089", 0).role, "HEADLIGHT");
  assert.match(fn("n-fleischmann:739492", 13).label, /F1.*Fahrt/);
  for (const key of [16, 17]) assert.equal(fn("n-fleischmann:739492", key), undefined);
  assert.equal(fn("h0-roco:72263", 2).role, "SMOKE");
  assert.equal(fn("h0-roco:72267", 2).role, "WHISTLE");
  assert.equal(fn("h0-roco-ac:78263", 15).role, "COAL_SHOVELING");
  assert.equal(fn("h0-roco-ac:78267", 15).role, "FEED_PUMP");
  assert.equal(fn("h0-roco-ac:7120058", 12), undefined);
  assert.equal(fn("h0-roco:7110058", 12).role, "INJECTOR");
  assert.equal(fn("h0-roco:7110058", 2), undefined);
  for (const key of [11, 12, 13]) assert.equal(fn("h0-roco:73282", key).label, "Bahnhofsansage");
  assert.match(fn("h0-roco:73057", 16).label, /F1.*Fahrt/);
  assert.deepEqual(numbers("tt-roco:36026"), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14]);
  // DQ-97: PIKO decoder revisions, conditional functions and adjacent columns.
  assert.match(article("n-piko:40103").manualUrl, /id=21270$/);
  assert.equal(fn("n-piko:40103", 2).role, "WHISTLE");
  assert.match(article("h0-piko:52388").manualUrl, /id=49002$/);
  assert.match(fn("h0-piko:21002", 23).label, /nur mit F1/);
  assert.match(fn("h0-piko-ac:52378", 11).label, /verzögert aus/);
  assert.equal(fn("h0-piko-ac:52378", 15), undefined);
  for (const id of ["h0-piko:22062", "h0-piko-ac:22063"]) {
    assert.equal(fn(id, 22), undefined);
    assert.ok(fn(id, 23));
  }
  for (const id of ["h0-piko:21643", "h0-piko-ac:21644", "n-piko:40501"]) {
    assert.equal(digital(id).functions?.length ?? 0, 0);
  }
  assert.equal(fn("h0-piko:55924", 4).role, "FIREBOX_FLICKER");
  assert.equal(fn("h0-piko-ac:55927", 14).label, "Lautstärkeregelung");
  assert.equal(fn("n-piko:40371", 0).label, "Licht");
  assert.equal(fn("n-piko:40371", 10).label, "Horn, doppelt");
  assert.equal(fn("n-piko:40371", 20).role, "WHEEL_CREAK");
  assert.equal(fn("n-piko:40803", 4), undefined);
  assert.match(fn("n-piko:40803", 6).label, /−$/);
  assert.equal(fn("n-piko:40861", 17), undefined);
  assert.equal(fn("g-piko:37403", 12).label, "Pantograph");
  assert.match(fn("g-piko:37471", 4).label, /nur mit F1/);
  assert.equal(fn("tt-piko:47133", 8).role, "RUNNING_GEAR_LIGHT");
  assert.match(fn("tt-piko:47212", 20).label, /mit F1/);
  assert.equal(fn("1-maerklin:55804", 3).role, "HORN");
  assert.equal(fn("1-maerklin:55804", 6).role, "HEADLIGHT");
  assert.match(fn("1-maerklin:55381", 10).label, /F1.*halten/);
  assert.equal(fn("1-maerklin:55901", 2).role, "SOUND_MASTER");
  assert.equal(fn("1-maerklin:55901", 8), undefined);
  assert.deepEqual(numbers("h0-maerklin:37184"), [3, 4]);
  assert.equal(fn("h0-maerklin:37184", 4).role, "BELL");
  assert.deepEqual(numbers("h0-maerklin:37654"), [4]);
  assert.equal(fn("h0-maerklin:37696", 15), undefined);
  assert.match(fn("h0-maerklin:37696", 6).label, /mit F0/);
  assert.deepEqual(numbers("h0-maerklin:39864"), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.match(fn("h0-maerklin:49964", 13).label, /nur mit F5/);
  for (const id of ["h0-maerklin:36820", "h0-maerklin:37644"]) {
    assert.equal(digital(id).functions?.length ?? 0, 0);
  }
});

test("Fleischmann piccolo: two turnouts joined at the branch give the manufacturer's 33.6 mm track spacing", () => {
  const cat = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", "tracks", "n-fleischmann-piccolo.omrail.json"), "utf8"));
  for (const article of ["9170", "9171", "9178", "9179", "9157", "9158"]) {
    const item = cat.items.find((a: any) => a.article === article);
    for (const port of item.geometry.ports.filter((p: any) => p.id === "c" || p.id === "d")) {
      assert.equal(2 * Math.abs(port.y), cat.trackSpacingMm, article);
      // both straight tracks stay on the 111 mm grid
      assert.equal(port.x, 111, article);
      assert.equal(Math.abs(port.headingDeg), 15, article);
    }
  }
});

test("DQ-99: passenger/railcar/freightmix classification fixes and zero powered traction contradictions", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const protoDir = path.join(REPO_ROOT, "data", "prototypes");
  const protos = new Map<string, any>();
  for (const file of fs.readdirSync(protoDir).filter((f) => f.endsWith(".omrail.json"))) {
    for (const p of JSON.parse(fs.readFileSync(path.join(protoDir, file), "utf8")).prototypes ?? []) {
      protos.set(p.id, p);
    }
  }
  const byId = new Map<string, any>();
  let trContra = 0;
  for (const file of fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    for (const art of doc.articles) {
      byId.set(art.id, art);
      for (const u of art.units ?? []) {
        const p = protos.get(u.prototypeRef ?? art.prototypeRef);
        if (
          p?.traction &&
          p.traction !== "NONE" &&
          u.traction &&
          u.traction !== "NONE" &&
          u.traction !== p.traction
        ) {
          trContra++;
        }
      }
    }
  }
  assert.equal(trContra, 0, `expected 0 powered traction contradictions, got ${trContra}`);

  assert.equal(byId.get("h0-brawa:46654")?.units[0].category, "PASSENGER");
  assert.equal(byId.get("h0-brawa-ac:45417")?.units[0].category, "PASSENGER");
  assert.equal(byId.get("1-km1:205301")?.units[0].category, "PASSENGER");
  assert.equal(byId.get("g-piko:37630")?.units[0].category, "PASSENGER");
  assert.equal(byId.get("h0-rivarossi:HR4321")?.units[0].category, "SLEEPING");
  assert.equal(byId.get("h0-brawa:44560")?.units[0].traction, "ELECTRIC");
  assert.equal(byId.get("n-brawa:64528")?.units[0].traction, "ELECTRIC");
  assert.equal(byId.get("tt-tillig:04868")?.units[0].traction, "HYBRID");
  assert.equal(byId.get("h0m-bemo:1267211")?.units[0].traction, "DIESEL");
  assert.equal(byId.get("h0-sudexpress:S140423")?.units[0].traction, "DIESEL");
  assert.equal(byId.get("g-esu:30130")?.units[0].kind, "RAILCAR");
  assert.equal(byId.get("g-esu:30130")?.units[0].traction, "ELECTRIC");
  assert.equal(byId.get("h0-jouef-ac:HJ2358ACS")?.units[0].kind, "RAILCAR");
  assert.equal(byId.get("h0-jouef-ac:HJ2358ACS")?.units[0].traction, "ELECTRIC");
  assert.equal(byId.get("g-piko:37865")?.units[0].category, "TANK");
  assert.equal(byId.get("g-piko:37017")?.units[0].category, "BOX");
  assert.equal(byId.get("g-piko:37611")?.units[0].category, "MAINTENANCE");
});

test("DQ-100: Wave 3 PDF enrichment baselines, subtitle enrichment, and spot checks", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const GEN_RE = /^(?:diesellokomotive|elektrolokomotive|dampflokomotive|schnellzugwagen|personenzugwagen|güterwagen|reisezugwagen|triebwagen|triebzug|tenderlokomotive|rangierlokomotive|schlepptenderlokomotive|eilzugwagen|nahverkehrswagen|speisewagen|schlafwagen|gepäckwagen|kesselwagen|flachwagen|rungenwagen|selbstentladewagen|schiebewandwagen|gedeckter\s+güterwagen|offener\s+güterwagen)\.?$/i;
  const byId = new Map<string, any>();
  let coupler = 0;
  let minRadiusMm = 0;
  let railwayRefs = 0;
  let tractionTires = 0;
  let weightGrams = 0;
  let runningNumber = 0;
  let genUnlinked = 0;

  for (const file of fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    const defCpl = Boolean(doc.defaults?.coupler);
    for (const art of doc.articles) {
      byId.set(art.id, art);
      const units = art.units ?? [];
      if (GEN_RE.test((art.name ?? "").trim()) && units.every((u: any) => !u.prototypeRef)) {
        genUnlinked++;
      }
      for (const u of units) {
        if (defCpl || art.coupler || u.coupler) coupler++;
        if (u.minRadiusMm !== undefined) minRadiusMm++;
        if (u.railwayRefs?.length || art.railwayRefs?.length) railwayRefs++;
        if (u.physics?.tractionTires !== undefined) tractionTires++;
        if (u.physics?.weightGrams !== undefined) weightGrams++;
        if (u.runningNumber) runningNumber++;
      }
    }
  }

  assert.ok(coupler >= 32800, `expected >= 32800 coupler units, got ${coupler}`);
  assert.ok(minRadiusMm >= 16000, `expected >= 16000 minRadiusMm units, got ${minRadiusMm}`);
  assert.ok(railwayRefs >= 36500, `expected >= 36500 railwayRefs units, got ${railwayRefs}`);
  assert.ok(tractionTires >= 7800, `expected >= 7800 tractionTires units, got ${tractionTires}`);
  assert.ok(weightGrams >= 2450, `expected >= 2450 weightGrams units, got ${weightGrams}`);
  assert.ok(runningNumber >= 8750, `expected >= 8750 runningNumber units, got ${runningNumber}`);
  assert.ok(genUnlinked <= 330, `expected <= 330 generic unlinked titles, got ${genUnlinked}`);

  assert.equal(byId.get("n-minitrix:12402")?.name, "Diesellokomotive V 200.0");
  assert.deepEqual(byId.get("n-minitrix:12402")?.units[0].railwayRefs, ["railway:db"]);
  assert.equal(byId.get("n-minitrix:12402")?.units[0].physics?.tractionTires, 2);
  assert.equal(byId.get("1-maerklin:55224")?.units[0].minRadiusMm, 1020);
  assert.equal(byId.get("1-maerklin:55224")?.units[0].runningNumber, "194 111-1");
  assert.equal(byId.get("h0-jaegerndorfer:20512")?.units[0].minRadiusMm, 358);
  assert.equal(byId.get("h0-jaegerndorfer:20512")?.units[0].physics?.tractionTires, 2);
  assert.equal(byId.get("1-km1:115058")?.units[0].physics?.weightGrams, 5600);
  assert.equal(byId.get("h0-roco:64612")?.units[0].runningNumber, undefined);
  assert.equal(byId.get("h0-roco:64613")?.units[0].runningNumber, undefined);
});

test("DQ-101: wrong, cm-as-mm, H0-in-N, and unsplit multi-car lengths are fixed with zero implausible entries", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const byId = new Map<string, any>();
  let implausible = 0;
  let oversizedNonSetLoco = 0;
  const SET_RE = /set\b|sets\b|set[ -]|packung|zug\b|züge|garnitur|display|pack\b|bestehend|\bmit\b|train/i;

  for (const file of fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    const sr = doc.scaleRatio as number;
    for (const a of doc.articles) {
      byId.set(a.id, a);
      const units = a.units ?? [];
      if (a.setLengthMm !== undefined && (a.setLengthMm < 15 || a.setLengthMm * sr < 1500)) implausible++;
      for (const u of units) {
        if (u.lengthMm !== undefined && (u.lengthMm < 15 || u.lengthMm * sr < 1500)) implausible++;
      }
      if (units.length === 1 && units[0].kind === "LOCO" && !SET_RE.test(a.name ?? "")) {
        const mm = units[0].lengthMm ?? a.setLengthMm ?? 0;
        if (mm * sr > 50500) oversizedNonSetLoco++;
      }
    }
  }
  assert.equal(implausible, 0, `expected 0 implausible lengths, got ${implausible}`);
  assert.equal(oversizedNonSetLoco, 0, `expected 0 oversized non-set locos, got ${oversizedNonSetLoco}`);

  assert.equal(byId.get("n-liliput:L260130")?.setLengthMm, 234);
  assert.equal(byId.get("n-liliput:L260130")?.units.length, 3);
  assert.equal(byId.get("n-liliput:L265052")?.units[0].lengthMm, 78);
  assert.equal(byId.get("n-jaegerndorfer:60200_2")?.units[0].lengthMm, undefined);
  assert.equal(byId.get("n-jaegerndorfer:60200_2")?.units[0].prototypeRef, "rail-plus:rh-1189");
  assert.equal(byId.get("1-maerklin:58269")?.units[0].lengthMm, 315);
  assert.equal(byId.get("1-maerklin:58269")?.units[0].runningNumber, undefined);
  assert.equal(byId.get("h0-trix:22941")?.units[0].lengthMm, 304);
  assert.equal(byId.get("n-sudexpress:N1592400")?.units[0].lengthMm, 144);
  assert.equal(byId.get("n-sudexpress:N1592400")?.units[0].minRadiusMm, 228);
  assert.equal(byId.get("n-sudexpress:N1592400")?.units[0].prototypeRef, "rail-plus:eurodual");
  assert.equal(byId.get("oo-hornby:R3943")?.units[0].lengthMm, 55);
  assert.equal(byId.get("oo-hornby:R3943")?.units[0].traction, "DIESEL");
  assert.equal(byId.get("h0-roco:64061")?.units.length, 3);
  assert.equal(byId.get("h0-roco:64096")?.units.length, 3);
  assert.equal(byId.get("h0-roco:67037")?.units.length, 3);
  assert.equal(byId.get("h0-roco:63154")?.units[0].kind, "RAILCAR");
});

test("DQ-102: oversized single-unit starter packs and train sets are split into documented units", () => {
  const vehDir = path.join(REPO_ROOT, "data", "vehicles");
  const protoDir = path.join(REPO_ROOT, "data", "prototypes");
  const protos = new Map<string, any>();
  for (const file of fs.readdirSync(protoDir).filter((f) => f.endsWith(".omrail.json"))) {
    for (const p of JSON.parse(fs.readFileSync(path.join(protoDir, file), "utf8")).prototypes ?? []) {
      protos.set(p.id, p);
    }
  }
  const SET_RE = /set\b|sets\b|set[ -]|packung|zug\b|züge|garnitur|display|pack\b|bestehend|\bmit\b|train/i;
  const byId = new Map<string, any>();
  let remainingOversizedPacks = 0;

  for (const file of fs.readdirSync(vehDir).filter((f) => f.endsWith(".omrail.json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(vehDir, file), "utf8"));
    const sr = doc.scaleRatio as number;
    for (const a of doc.articles) {
      byId.set(a.id, a);
      const units = a.units ?? [];
      if (units.length !== 1 || units[0].kind !== "LOCO" || !SET_RE.test(a.name ?? "")) continue;
      const mm = units[0].lengthMm ?? a.setLengthMm ?? 0;
      if (mm * sr <= 40000) continue;
      const p = protos.get(units[0].prototypeRef ?? a.prototypeRef);
      const locoEst = p?.lengthMm ? Math.round(p.lengthMm / sr) : Math.round(18000 / sr);
      if (locoEst <= 0.7 * mm) remainingOversizedPacks++;
    }
  }
  assert.equal(remainingOversizedPacks, 0, `expected 0 oversized single-unit loco packs, got ${remainingOversizedPacks}`);

  assert.equal(byId.get("h0-jaegerndorfer:71610")?.units.length, 4);
  assert.equal(byId.get("h0-roco:51313")?.units.length, 5);
  assert.equal(byId.get("n-fleischmann:5170001")?.units.length, 4);
  assert.equal(byId.get("n-fleischmann:931205")?.units[0].kind, "RAILCAR");
  assert.equal(byId.get("tt-tillig:01441")?.units.length, 4);
  assert.equal(byId.get("tt-tillig:01595")?.units.length, 3);
  assert.ok(byId.get("tt-tillig:01595")?.units.every((u: any) => u.kind === "CAR"));
  assert.equal(byId.get("n-minitrix:12422")?.units.length, 2);
});

test("DQ-103: 7 new + 2 extended verified European prototypes, Hornby-Group linking wave, and uniform set splitting", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  const srcUrls = new Map<string, string>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    const doc = read(`prototypes/${fn}.omrail.json`);
    for (const p of doc.prototypes) {
      protos.set(p.id, p);
      if (p.src && doc.sources?.[p.src]?.url) srcUrls.set(p.id, doc.sources[p.src].url);
    }
  }
  const newProtos: Array<[string, number, string]> = [
    ["de-rail:e-251", 18640, "Q315816"],
    ["rail-plus:renfe-269", 17270, "Q1244130"],
    ["rail-plus:renfe-279", 17270, "Q820598"],
    ["rail-plus:renfe-309", 9960, "Q2736163"],
    ["rail-plus:renfe-303", 9800, "Q1244141"],
    ["rail-plus:renfe-321", 18567, "Q932466"],
    ["rail-plus:sncf-dev-inox", 23344, "Q1654209"],
    ["rail-plus:fs-uic-z1", 26400, "Q54891024"],
  ];
  const usage = new Map<string, number>();
  const hornbyCids = [
    "oo-hornby", "tt-hornby", "n-arnold", "tt-arnold",
    "h0-rivarossi", "h0-rivarossi-ac", "h0-jouef", "h0-jouef-ac",
    "h0-electrotren", "h0-electrotren-ac", "h0-lima",
  ];
  let scalable = 0;
  let unusable = 0;
  for (const cid of hornbyCids) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    const sr = cat.scaleRatio as number;
    for (const a of cat.articles) {
      const units = a.units ?? [];
      for (const u of units) {
        if (u.prototypeRef) usage.set(u.prototypeRef, (usage.get(u.prototypeRef) ?? 0) + 1);
      }
      const hasLen = (a.setLengthMm >= 15) || (units.length > 0 && units.every((u: any) => u.lengthMm >= 15));
      if (!hasLen) {
        const canScale = units.length > 0 && units.every((u: any) =>
          (u.lengthMm >= 15) || (u.kind !== "RAILCAR" && protos.get(u.prototypeRef ?? a.prototypeRef)?.lengthMm)
        );
        if (canScale) scalable++;
        else unusable++;
      }
    }
  }
  for (const [id, len, wd] of newProtos) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.match(srcUrls.get(id) ?? "", /oldid=\d+/, `${id}: source must use pinned oldid`);
    assert.ok(p.appearance?.bodyStyle && p.livery?.body && p.silhouette?.bodyPath, id);
    if (p.traction === "ELECTRIC") assert.ok(p.appearance?.pantographs?.length > 0, id);
    assert.ok((usage.get(id) ?? 0) >= 1, `${id}: expected >= 1 linked Hornby unit`);
  }
  assert.equal(protos.get("rail-plus:g-12")?.lengthMm, 18495);
  assert.ok((usage.get("rail-plus:g-12") ?? 0) >= 6, `expected >= 6 Hornby units linked to rail-plus:g-12, got ${usage.get("rail-plus:g-12") ?? 0}`);
  assert.ok(scalable >= 605, `expected >= 605 scalable Hornby articles, got ${scalable}`);
  assert.ok(unusable <= 1390, `expected <= 1390 unusable Hornby articles, got ${unusable}`);
});

test("DQ-104: core-field quick wins and Wave 4 PDF enrichment baselines", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const vDir = path.join(REPO_ROOT, "data", "vehicles");
  let totPow = 0, hasTr = 0, totCar = 0, hasCat = 0, totU = 0, hasEr = 0, hasRw = 0, hasCpl = 0;
  for (const fn of fs.readdirSync(vDir).filter(f => f.endsWith(".omrail.json")).sort()) {
    const doc = read(`vehicles/${fn}`);
    const defCpl = Boolean(doc.defaults?.coupler);
    for (const a of doc.articles) {
      for (const u of a.units ?? []) {
        totU++;
        if (u.kind === "LOCO" || u.kind === "RAILCAR") {
          totPow++;
          if (u.traction) hasTr++;
        }
        if (u.kind === "CAR") {
          totCar++;
          if (u.category) hasCat++;
        }
        if (u.eras?.length) hasEr++;
        if (u.railwayRefs?.length) hasRw++;
        if (defCpl || u.coupler || a.coupler) hasCpl++;
      }
    }
  }
  assert.ok(hasTr >= 18500, `expected >= 18500 LOCO/RAILCAR with traction, got ${hasTr}/${totPow}`);
  assert.ok(hasCat >= 24420, `expected >= 24420 CAR with category, got ${hasCat}/${totCar}`);
  assert.ok(hasEr >= 41390, `expected >= 41390 units with eras, got ${hasEr}/${totU}`);
  assert.ok(hasRw >= 38000, `expected >= 38000 units with railwayRefs, got ${hasRw}/${totU}`);
  assert.ok(hasCpl >= 35000, `expected >= 35000 units with coupler, got ${hasCpl}/${totU}`);
  // Spot checks: ORE closed wagon must be BOX, multi-unit Talgo cafeteria set must be PASSENGER
  const et = read("vehicles/h0-electrotren.omrail.json");
  assert.equal(et.articles.find((a: any) => a.id === "h0-electrotren:E19043")?.units[0].category, "BOX");
  assert.equal(et.articles.find((a: any) => a.id === "h0-electrotren:E3342")?.units[0].category, "PASSENGER");
  // Spot check Wave 4 KM1 coupler & Märklin railwayRefs
  const km1 = read("vehicles/1-km1.omrail.json");
  const km1Cpl = km1.articles.filter((a: any) => a.units?.some((u: any) => u.coupler === "Originalschraubenkupplung")).length;
  assert.ok(km1Cpl >= 1200, `expected >= 1200 1-km1 Originalschraubenkupplung articles, got ${km1Cpl}`);
});

test("DQ-105: 13 new verified Hornby Round 2 European prototypes and Hornby linking wave", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  const srcUrls = new Map<string, string>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    const doc = read(`prototypes/${fn}.omrail.json`);
    for (const p of doc.prototypes) {
      protos.set(p.id, p);
      if (p.src && doc.sources?.[p.src]?.url) srcUrls.set(p.id, doc.sources[p.src].url);
    }
  }
  const newProtos: Array<[string, number, string]> = [
    ["rail-plus:fs-e632", 17800, "Q897836"],
    ["rail-plus:sncf-cc-14100", 18890, "Q2931158"],
    ["rail-plus:sncf-x-2700", 52650, "Q3570508"],
    ["rail-plus:sncf-x-3800", 21851, "Q93545"],
    ["rail-plus:sncf-x-72500", 52900, "Q3570526"],
    ["rail-plus:renfe-596", 24260, "Q3425428"],
    ["rail-plus:renfe-s114", 107900, "Q220953"],
    ["rail-plus:renfe-316", 17938, "Q6125764"],
    ["rail-plus:renfe-354", 19920, "Q825334"],
    ["rail-plus:fs-etr-460", 236600, "Q902316"],
    ["rail-plus:fs-etr-450", 234000, "Q941461"],
    ["rail-plus:fs-etr-401", 105900, "Q737869"],
    ["rail-plus:gwr-5101", 12497, "Q4039205"],
  ];
  const usage = new Map<string, number>();
  const hornbyCids = [
    "oo-hornby", "tt-hornby", "n-arnold", "tt-arnold",
    "h0-rivarossi", "h0-rivarossi-ac", "h0-jouef", "h0-jouef-ac",
    "h0-electrotren", "h0-electrotren-ac", "h0-lima",
  ];
  for (const cid of hornbyCids) {
    const cat = read(`vehicles/${cid}.omrail.json`);
    for (const a of cat.articles) {
      for (const u of a.units ?? []) {
        if (u.prototypeRef) usage.set(u.prototypeRef, (usage.get(u.prototypeRef) ?? 0) + 1);
      }
    }
  }
  for (const [id, len, wd] of newProtos) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.match(srcUrls.get(id) ?? "", /oldid=\d+/, `${id}: source must use pinned oldid`);
    assert.ok((usage.get(id) ?? 0) >= 1, `${id}: expected >= 1 linked Hornby unit`);
  }
  // Keep blister-length R3725 unlinked and passenger-cars count unchanged (DQ-40)
  const oo = read("vehicles/oo-hornby.omrail.json");
  assert.equal(oo.articles.find((a: any) => a.id === "oo-hornby:R3725")?.units[0].prototypeRef, undefined);
  assert.equal(read("prototypes/passenger-cars.omrail.json").prototypes.length, 407);
});

test("DQ-106: conservative big linking wave preserves <3% tolerance and subset invariants", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const checks: Array<[string, string, string]> = [
    ["h0-roco", "h0-roco:62753", "de-rail:br-130"],
    ["h0-roco", "h0-roco:73193", "rail-plus:sncf-x-2700"],
    ["h0-maerklin", "h0-maerklin:39602", "ch-at-rail:re-460"],
    ["h0-maerklin", "h0-maerklin:39606", "rail-plus:re-465"],
    ["h0-trix", "h0-trix:22606", "de-rail:e-19-0"],
    ["1-maerklin", "1-maerklin:55286", "de-rail:d-311"],
    ["n-minitrix", "n-minitrix:12515", "de-rail:br-120-dr"],
  ];
  for (const [cid, aid, expected] of checks) {
    const doc = read(`vehicles/${cid}.omrail.json`);
    const art = doc.articles.find((a: any) => a.id === aid);
    assert.equal(art?.units[0].prototypeRef, expected, aid);
  }
  const vDir = path.join(REPO_ROOT, "data", "vehicles");
  let linkedAny = 0;
  for (const fn of fs.readdirSync(vDir).filter(f => f.endsWith(".omrail.json"))) {
    const doc = read(`vehicles/${fn}`);
    for (const a of doc.articles) {
      for (const u of a.units ?? []) {
        if (u.prototypeRef || a.prototypeRef) linkedAny++;
      }
    }
  }
  assert.ok(linkedAny >= 26100, `expected >= 26100 linked units (incl. article fallback), got ${linkedAny}`);
});

test("DQ-107: Spur-N hard factual fixes (Liliput units/Köf/fireless, ICE coaches, sound+decoder, Arnold mixed sets)", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const lil = read("vehicles/n-liliput.omrail.json");
  for (const id of ["L163215", "L163216", "L163217", "L163218"]) {
    const a = lil.articles.find((x: any) => x.article === id);
    assert.ok(a?.units?.length === 1 && a.units[0].kind === "RAILCAR", id);
  }
  for (const id of ["L161001", "L161003"]) {
    assert.equal(lil.articles.find((x: any) => x.article === id)?.units[0].traction, "STEAM", id);
  }
  for (const id of ["L162585", "L162587", "L162590", "L162597"]) {
    const u = lil.articles.find((x: any) => x.article === id)?.units[0];
    assert.equal(u?.kind, "LOCO", id);
    assert.equal(u?.traction, "DIESEL", id);
    assert.equal(u?.prototypeRef, "de-rail:koef-3", id);
  }
  const fl = read("vehicles/n-fleischmann.omrail.json");
  const mt = read("vehicles/n-minitrix.omrail.json");
  for (const id of ["744202", "744302", "744502", "7760004", "7760013", "7760014"]) {
    const a = fl.articles.find((x: any) => x.article === id);
    assert.ok(a.units.every((u: any) => u.kind === "CAR" && u.traction === "NONE"), `FL ${id}`);
  }
  for (const id of ["744002", "7760012", "7770012"]) {
    const a = fl.articles.find((x: any) => x.article === id);
    assert.equal(a.setLengthMm, 588, `FL ${id}`);
    assert.deepEqual(a.units.map((u: any) => u.kind), ["RAILCAR", "CAR", "CAR", "RAILCAR"], `FL ${id}`);
  }
  assert.equal(fl.articles.find((x: any) => x.article === "828809")?.units.length, 2);
  assert.equal(fl.articles.find((x: any) => x.article === "828809")?.setLengthMm, 248);
  for (const [doc, id] of [[fl, "737871"], [fl, "781574"], [mt, "12361"], [mt, "12549"]] as const) {
    assert.equal(doc.articles.find((x: any) => x.article === id)?.units[0].digital?.decoder, "INSTALLED", id);
  }
  assert.equal(mt.articles.find((x: any) => x.article === "16187")?.name, "Schnellzug-Schlepptenderlokomotive BR 18 614, DB");
  assert.equal(mt.articles.find((x: any) => x.article === "12352")?.certainty, "CONFLICTING");
  const jc = read("vehicles/n-jaegerndorfer.omrail.json");
  assert.equal(jc.articles.find((x: any) => x.article === "63500")?.units[0].digital?.interface, "NEM651");
  const ar = read("vehicles/n-arnold.omrail.json");
  assert.equal(ar.articles.find((x: any) => x.article === "HN2300")?.units.length, 3);
  assert.equal(ar.articles.find((x: any) => x.article === "HN2499")?.units.length, 4);
  assert.equal(ar.articles.find((x: any) => x.article === "HN2662")?.units[0].kind, "LOCO");
  assert.equal(ar.articles.find((x: any) => x.article === "HN2662")?.units.length, 3);
  assert.ok(ar.articles.find((x: any) => x.article === "HN6490")?.units.every((u: any) => u.kind === "CAR"));
});

test("DQ-108: Spur-N railcar+trailer and uniform car set splits eliminate +85%..+104% errors", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const fl = read("vehicles/n-fleischmann.omrail.json");
  for (const id of ["740100", "740101", "740102", "740103", "740170", "740171", "740172", "740173", "7760019", "7770019"]) {
    const a = fl.articles.find((x: any) => x.article === id);
    assert.equal(a?.units.length, 2, `BR 515 ${id}`);
    assert.equal(a.units[0].kind, "RAILCAR");
    assert.equal(a.units[1].kind, "CAR");
  }
  for (const id of ["740205", "740275", "7760005", "7760021", "7770005", "7770021"]) {
    const a = fl.articles.find((x: any) => x.article === id);
    assert.equal(a?.units.length, 2, `VT 95 ${id}`);
    assert.equal(a.units[0].lengthMm, 84);
    assert.equal(a.units[1].lengthMm, 69);
  }
  const mt = read("vehicles/n-minitrix.omrail.json");
  assert.equal(mt.articles.find((x: any) => x.article === "12528")?.units.length, 2);
  assert.equal(mt.articles.find((x: any) => x.article === "16982")?.units.length, 2);
  const ar = read("vehicles/n-arnold.omrail.json");
  assert.equal(ar.articles.find((x: any) => x.article === "HN6426")?.units[0].prototypeRef, undefined);
});

test("DQ-109: Spur-N PDF enrichment (Sudexpress NEM 355, protocols, Jägerndorfer interfaces, generic titles)", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const se = read("vehicles/n-sudexpress.omrail.json");
  const seCpl = se.articles.filter((a: any) => a.units?.every((u: any) => u.coupler?.startsWith("NEM 355"))).length;
  assert.equal(seCpl, se.articles.length, "all 60 n-sudexpress articles should have NEM 355 coupler");
  const fl = read("vehicles/n-fleischmann.omrail.json");
  const flNoProto = fl.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => (u.kind === "LOCO" || u.kind === "RAILCAR") && u.digital?.decoder === "INSTALLED" && !u.digital?.protocols?.length).length;
  assert.ok(flNoProto <= 5, `expected <= 5 n-fleischmann LOCO/RAILCAR installed decoders without protocols, got ${flNoProto}`);
  const jc = read("vehicles/n-jaegerndorfer.omrail.json");
  const jcIf = jc.articles.filter((a: any) => a.units?.[0].digital?.interface).length;
  assert.ok(jcIf >= 18, `expected >= 18 n-jaegerndorfer articles with interface, got ${jcIf}`);
});

test("DQ-110: Spur-N prototype railway/era subset hygiene", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  const fl = read("vehicles/n-fleischmann.omrail.json");
  assert.equal(fl.articles.find((x: any) => x.article === "740201")?.units[0].prototypeRef, "rail-plus:renfe-591");
  const mt = read("vehicles/n-minitrix.omrail.json");
  assert.deepEqual(mt.articles.find((x: any) => x.article === "16904")?.units[0].railwayRefs, ["railway:db-ag"]);
  assert.deepEqual(mt.articles.find((x: any) => x.article === "16041")?.units[0].railwayRefs, ["railway:drb"]);
  let rwX = 0, erX = 0;
  for (const fn of fs.readdirSync(path.join(REPO_ROOT, "data", "vehicles")).filter(f => f.startsWith("n-") && f.endsWith(".omrail.json"))) {
    const doc = read(`vehicles/${fn}`);
    for (const a of doc.articles) {
      for (const u of a.units ?? []) {
        const p = protos.get(u.prototypeRef ?? a.prototypeRef);
        if (!p) continue;
        if (u.railwayRefs?.length && p.railwayRefs?.length && !u.railwayRefs.every((r: string) => p.railwayRefs.includes(r))) rwX++;
        if (u.eras?.length && p.eras?.length && !u.eras.every((e: string) => p.eras.includes(e))) erX++;
      }
    }
  }
  assert.ok(rwX <= 10, `expected <= 10 Spur-N railwayRefs mismatches, got ${rwX}`);
  assert.ok(erX <= 6, `expected <= 6 Spur-N eras mismatches, got ${erX}`);
});

test("DQ-111: Spur-N explicit livery enrichment baselines and steam black/red chassis rule", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const ar = read("vehicles/n-arnold.omrail.json");
  const arLiv = ar.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.livery?.body).length;
  assert.ok(arLiv >= 450, `expected >= 450 n-arnold units with explicit livery, got ${arLiv}`);
  const s42 = ar.articles.find((x: any) => x.article === "HN2335S")?.units[0].livery;
  assert.equal(s42?.body, "#24272b");
  assert.equal(s42?.chassis, "#b8262b");
});

test("Fleischmann piccolo: turnout, 15° crossing or double slip, and turnout give 67.2 mm over three tracks", () => {
  const cat = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", "tracks", "n-fleischmann-piccolo.omrail.json"), "utf8"));
  const items = new Map<string, any>(cat.items.map((a: any) => [a.article, a]));
  const at = (item: any, id: string) => item.geometry.ports.find((p: any) => p.id === id);
  for (const [article, turnout, twin] of [
    ["9184", "9170", "9185"], ["9185", "9171", "9184"], ["9162", "9170", "9163"], ["9163", "9171", "9162"],
  ]) {
    const item = items.get(article), branch = at(items.get(turnout), "c"), c = at(item, "c"), d = at(item, "d");
    assert.equal(Math.abs(d.y - c.y + 2 * branch.y), 2 * cat.trackSpacingMm, article);
    // left and right versions are mirror images and keep all three straight tracks on the 111 mm grid
    assert.deepEqual([d.x, d.y, d.headingDeg], [branch.x, branch.y, branch.headingDeg], article);
    assert.equal(c.x, 0, article);
    assert.equal(c.y, -d.y, article);
    assert.equal(item.mirrorRef, `n-fleischmann-piccolo:${twin}`);
  }
});

test("DQ-112: all 107 n-minitrix articles have structured units arrays", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const mt = read("vehicles/n-minitrix.omrail.json");
  const missing = mt.articles.filter((a: any) => !a.units?.length).map((a: any) => a.article);
  assert.deepEqual(missing, [], "no n-minitrix article may lack units");
  assert.equal(mt.articles.find((a: any) => a.article === "11134")?.units[0].kind, "RAILCAR");
  assert.equal(mt.articles.find((a: any) => a.article === "11134")?.units[0].traction, "DIESEL");
  assert.equal(mt.articles.find((a: any) => a.article === "11158")?.units.length, 4);
  assert.equal(mt.articles.find((a: any) => a.article === "11159")?.units[0].runningNumber, "150 014-9");
  assert.equal(mt.articles.find((a: any) => a.article === "11600")?.units.length, 6);
  assert.equal(mt.articles.find((a: any) => a.article === "15803")?.units[0].lengthMm, 133);
  assert.equal(mt.articles.find((a: any) => a.article === "18209")?.units.length, 3);
  assert.ok(mt.articles.find((a: any) => a.article === "18209")?.units.every((u: any) => u.kind === "CAR"));
});

test("DQ-113: 7 new verified Spur-N European prototypes and Arnold/Liliput/Minitrix links", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  const srcUrls = new Map<string, string>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    const doc = read(`prototypes/${fn}.omrail.json`);
    for (const p of doc.prototypes) {
      protos.set(p.id, p);
      if (p.src && doc.sources?.[p.src]?.url) srcUrls.set(p.id, doc.sources[p.src].url);
    }
  }
  const expected: Array<[string, number, string]> = [
    ["rail-plus:fs-etr-1000", 202020, "Q370895"],
    ["rail-plus:renfe-s103", 200320, "Q434540"],
    ["rail-plus:renfe-253", 18900, "Q1244132"],
    ["rail-plus:renfe-352", 17450, "Q2680689"],
    ["rail-plus:renfe-353", 19000, "Q850615"],
    ["rail-plus:sncf-cc-14000", 18890, "Q2931156"],
    ["de-rail:br-628-0", 44350, "Q452325"],
  ];
  for (const [id, len, wd] of expected) {
    const p = protos.get(id);
    assert.ok(p, id);
    assert.equal(p.lengthMm, len, id);
    assert.equal(p.wikidataId, wd, id);
    assert.match(srcUrls.get(id) ?? "", /oldid=\d+/, `${id}: pinned oldid required`);
  }
  const lil = read("vehicles/n-liliput.omrail.json");
  for (const id of ["L163215", "L163216", "L163217", "L163218"]) {
    assert.equal(lil.articles.find((a: any) => a.article === id)?.units[0].prototypeRef, "de-rail:br-628-0", id);
  }
  const ar = read("vehicles/n-arnold.omrail.json");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2445")?.units[0].prototypeRef, "rail-plus:renfe-s103");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2619D")?.units[0].prototypeRef, "rail-plus:fs-etr-1000");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2478")?.units[0].prototypeRef, "rail-plus:sncf-x-73500");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2456")?.units[0].prototypeRef, "rail-plus:sncf-x-73500");
  const mt = read("vehicles/n-minitrix.omrail.json");
  assert.equal(mt.articles.find((a: any) => a.article === "16704")?.units[0].prototypeRef, "rail-plus:bb-67400");
  assert.equal(read("prototypes/passenger-cars.omrail.json").prototypes.length, 407);
});

test("DQ-114: Doppeltraktion BR 221 split, Arnold E 483/353 links, and conflicting old toolings flagged", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const fl = read("vehicles/n-fleischmann.omrail.json");
  const dt = fl.articles.find((a: any) => a.article === "725071");
  assert.equal(dt?.units.length, 2);
  assert.equal(dt?.setLengthMm, 232);
  assert.deepEqual(dt?.units.map((u: any) => u.lengthMm), [116, 116]);
  assert.equal(fl.articles.find((a: any) => a.article === "725010")?.certainty, "CONFLICTING");
  assert.equal(fl.articles.find((a: any) => a.article === "734104")?.certainty, "CONFLICTING");
  const ar = read("vehicles/n-arnold.omrail.json");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2435D")?.units[0].prototypeRef, "rail-plus:e-483");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2446")?.units[0].prototypeRef, "rail-plus:e-483");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2503")?.units[0].prototypeRef, "rail-plus:renfe-353");
});

test("DQ-115/DQ-116: Spur-N runningNumbers, Minitrix Vorbild titles, technical PDF depth, and Arnold Colour liveries", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const mt = read("vehicles/n-minitrix.omrail.json");
  assert.match(mt.articles.find((a: any) => a.article === "15780")?.name ?? "", /SA4ü-28/);
  assert.match(mt.articles.find((a: any) => a.article === "18621")?.name ?? "", /Bpm/);
  const ar = read("vehicles/n-arnold.omrail.json");
  const arLiv = ar.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.livery?.body).length;
  assert.ok(arLiv >= 680, `expected >= 680 n-arnold units with explicit livery, got ${arLiv}`);
  const arRn = ar.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.runningNumber).length;
  assert.ok(arRn >= 120, `expected >= 120 n-arnold units with runningNumber, got ${arRn}`);
  assert.equal(ar.articles.find((a: any) => a.article === "HN2351")?.units[0].runningNumber, undefined);
  const fl = read("vehicles/n-fleischmann.omrail.json");
  const flRn = fl.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.runningNumber).length;
  assert.ok(flRn >= 680, `expected >= 680 n-fleischmann units with runningNumber, got ${flRn}`);
});

test("DQ-118: new private railways, 6 verified Spur-N prototypes, and powered links", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const rwIds = new Set<string>(read("railways/railways.omrail.json").railways.map((r: any) => r.id));
  for (const id of ["railway:takargo", "railway:comsa", "railway:iryo", "railway:bsas", "railway:vfli", "railway:euro-express"]) {
    assert.ok(rwIds.has(id), id);
  }
  const protos = new Map<string, any>();
  const srcUrls = new Map<string, string>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    const doc = read(`prototypes/${fn}.omrail.json`);
    for (const p of doc.prototypes) {
      protos.set(p.id, p);
      if (p.src && doc.sources?.[p.src]?.url) srcUrls.set(p.id, doc.sources[p.src].url);
    }
  }
  for (const id of ["ch-at-rail:rh-5047", "de-rail:duewag-gt6", "de-rail:asf", "de-rail:meiningen-flc", "rail-plus:renfe-141f", "de-rail:br-18-5"]) {
    assert.ok(protos.has(id), id);
    assert.ok(protos.get(id).axleFormula, `${id} axleFormula required`);
    assert.ok(srcUrls.get(id), `${id} source url required`);
  }
  assert.equal(read("prototypes/passenger-cars.omrail.json").prototypes.length, 407);
  const br = read("vehicles/n-brawa.omrail.json");
  assert.equal(br.articles.find((a: any) => a.article === "64326")?.units.length, 2);
  assert.equal(br.articles.find((a: any) => a.article === "64327")?.units.length, 2);
  const lil = read("vehicles/n-liliput.omrail.json");
  const lilUnlinked = lil.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => (u.kind === "LOCO" || u.kind === "RAILCAR") && !u.prototypeRef);
  assert.equal(lilUnlinked.length, 0, "n-liliput should have 100% powered prototype links");
  const mt = read("vehicles/n-minitrix.omrail.json");
  assert.equal(mt.articles.find((a: any) => a.article === "16181")?.units[0].prototypeRef, "de-rail:br-18-5");
  assert.equal(mt.articles.find((a: any) => a.article === "15840")?.units[0].kind, "CAR");
});

test("DQ-119: Spur-N multi-car sets split accurately while articulated twins stay single units", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  assert.equal(read("vehicles/n-arnold.omrail.json").articles.find((a: any) => a.article === "HN4265")?.units.length, 4);
  const mt = read("vehicles/n-minitrix.omrail.json");
  assert.equal(mt.articles.find((a: any) => a.article === "15368")?.units.length, 3);
  assert.equal(mt.articles.find((a: any) => a.article === "15389")?.units.length, 6);
  const fl = read("vehicles/n-fleischmann.omrail.json");
  assert.equal(fl.articles.find((a: any) => a.article === "811801")?.units.length, 2);
  const lion = fl.articles.find((a: any) => a.article === "734006");
  assert.equal(lion?.units.length, 4);
  assert.equal(lion?.units[0].lengthMm, 98);
  assert.equal(fl.articles.find((a: any) => a.article === "823302")?.units.length, 1);
  assert.equal(read("vehicles/n-sudexpress.omrail.json").articles.find((a: any) => a.article === "N657888")?.units.length, 2);
});

test("DQ-120: Spur-N length outliers (>4%) are flagged CONFLICTING without altering model lengths", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const protos = new Map<string, any>();
  for (const fn of ["de-rail", "ch-at-rail", "rail-plus", "freight-cars", "passenger-cars"]) {
    for (const p of read(`prototypes/${fn}.omrail.json`).prototypes) protos.set(p.id, p);
  }
  const fl = read("vehicles/n-fleischmann.omrail.json");
  assert.equal(fl.articles.find((a: any) => a.article === "7360026")?.certainty, "CONFLICTING");
  const mt = read("vehicles/n-minitrix.omrail.json");
  assert.equal(mt.articles.find((a: any) => a.article === "18718")?.certainty, "CONFLICTING");
  const pikoOff = new Set("40222 40228 40235 40540 40541 40542 40543 40544 40545".split(" "));
  const pikoExtra = new Set("40660 40661 40663 40664 40665 40666 40667 40669 40670 40671 40672".split(" "));
  for (const fn of fs.readdirSync(path.join(REPO_ROOT, "data", "vehicles")).filter((f) => f.startsWith("n-") && f.endsWith(".omrail.json"))) {
    const doc = read(`vehicles/${fn}`);
    for (const a of doc.articles) {
      if (a.certainty === "CONFLICTING") continue;
      if (fn === "n-piko.omrail.json" && (pikoOff.has(a.article) || pikoExtra.has(a.article))) continue;
      for (const u of a.units ?? []) {
        const p = protos.get(u.prototypeRef);
        if (u.lengthMm && p?.lengthMm) {
          const pct = Math.abs((u.lengthMm * 160 / p.lengthMm - 1) * 100);
          assert.ok(pct <= 4.0, `${fn}:${a.article} ${u.lengthMm}mm vs ${p.id} (${pct.toFixed(1)}%)`);
        }
      }
    }
  }
});

test("DQ-121/DQ-122/DQ-123: Spur-N couplers, Next18 normalization, encoding, liveries, railways, and car links", () => {
  const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", rel), "utf8"));
  const fl = read("vehicles/n-fleischmann.omrail.json");
  const flCpl = fl.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.coupler).length;
  assert.ok(flCpl >= 3300, `expected >= 3300 n-fleischmann explicit couplers, got ${flCpl}`);
  assert.equal(fl.articles.filter((a: any) => /\?[SD]\b/.test(a.name ?? "")).length, 0, "no broken ?S/?D encodings left");
  const flLiv = fl.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.livery?.body).length;
  assert.ok(flLiv >= 290, `expected >= 290 n-fleischmann liveries, got ${flLiv}`);
  assert.equal(fl.articles.find((a: any) => a.article === "744101")?.units[0].livery?.body, "#e8ecef");
  const mt = read("vehicles/n-minitrix.omrail.json");
  const mtLiv = mt.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.livery?.body).length;
  assert.ok(mtLiv >= 240, `expected >= 240 n-minitrix liveries, got ${mtLiv}`);
  const ar = read("vehicles/n-arnold.omrail.json");
  const next18Upper = ar.articles.flatMap((a: any) => a.units ?? []).filter((u: any) => u.digital?.interface === "NEXT18").length;
  assert.equal(next18Upper, 0, "no uppercase NEXT18 remaining in n-arnold");
  assert.equal(ar.articles.find((a: any) => a.article === "HN2640")?.units[0].traction, "BATTERY");
  const seRw = read("vehicles/n-sudexpress.omrail.json").articles.filter((a: any) => a.units?.every((u: any) => u.railwayRefs?.length)).length;
  assert.ok(seRw >= 48, `expected >= 48 n-sudexpress articles with railwayRefs, got ${seRw}`);
  const jcRw = read("vehicles/n-jaegerndorfer.omrail.json").articles.filter((a: any) => a.units?.every((u: any) => u.railwayRefs?.length)).length;
  assert.ok(jcRw >= 17, `expected >= 17 n-jaegerndorfer articles with railwayRefs, got ${jcRw}`);
});
