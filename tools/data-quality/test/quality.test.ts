import assert from "node:assert/strict";
import test from "node:test";
import { inferFunctionRole, reviewedRole } from "../src/function-roles.js";
import { analyze, type Vehicles, type Prototypes } from "../src/quality.js";

const sources = { original: {} };
const prototypes: Prototypes[] = [{ id: "p", sources, prototypes: [
  { id: "p:a", class: "BR 1", src: "original", aliases: ["V 1"] },
  { id: "p:b", class: "V1", src: "original" },
] }];
const base = { id: "v:1", article: "1", name: "Modell", src: "original" };
function run(...articles: Vehicles["articles"]) {
  return analyze([{ id: "v", sources, articles }], prototypes);
}

test("count all references, distinct models and broken targets independently", () => {
  const r = run({ ...base, prototypeRef: "p:a", units: [
    { kind: "LOCO", prototypeRef: "p:a" }, { kind: "LOCO", prototypeRef: "p:bad" }
  ] });
  assert.equal(r.total.linked, 1);
  assert.equal(r.total.validRefs, 2);
  assert.equal(r.total.invalidRefs, 1);
  assert.equal(r.invalid[0].path, "units[1].prototypeRef");
  assert.deepEqual(r.prototypes.modelCounts, { "p:a": 1, "p:b": 0 });
  assert.deepEqual(r.prototypes.unlinked, ["p:b"]);
  assert.equal(r.prototypes.duplicates.length, 1);
  assert.equal(run({ ...base, prototypeRef: "p:bad" }).total.invalidOnly, 1);
});

test("do not invent units or transfer set length to individual cars", () => {
  const r = run({ ...base, unitCount: 3, setLengthMm: 300, category: "BOX" },
    { ...base, id: "v:2", article: "2", setLengthMm: 200, eras: ["IV"], units: [
      { kind: "CAR", category: "BOX" }, { kind: "CAR", category: "BOX", lengthMm: 90 }
    ] });
  assert.equal(r.total.units, 2);
  assert.equal(r.total.unsplit, 1);
  assert.equal(r.total.partial, 1);
  assert.equal(r.total.multipart, 2);
  assert.equal(r.total.fields.lengthMm.missing, 1);
  assert.equal(r.total.fields.eras.missing, 1);
  assert.equal(r.total.fields.decoder, undefined);
  assert.equal(r.total.fields.powered, undefined);
  assert.equal(r.byGroup.Güterwagen.articles, 2);
});

test("distinguish decoder preparation, fitted devices and unknown trainset drive", () => {
  const r = run({ ...base, name: "Triebzug", units: [
    { kind: "RAILCAR", powered: false }, { kind: "RAILCAR", digital: { decoder: "PREPARED" } },
    { kind: "RAILCAR", powered: true, digital: { decoder: "INSTALLED", functions: [] } }
  ] });
  assert.equal(r.byGroup.Triebzüge.articles, 1);
  assert.equal(r.total.fields.powered.missing, 1);
  assert.deepEqual(r.total.fields.decoder, { applicable: 2, missing: 0 });
  assert.deepEqual(r.total.fields.functions, { applicable: 1, missing: 1 });
  const unknown = run({ ...base, units: [{ kind: "RAILCAR" }, { kind: "RAILCAR" }] });
  assert.equal(unknown.total.fields.decoder.missing, 1);
});

test("report missing source keys and shared EANs without merging articles", () => {
  const r = run({ ...base, src: "unknown", ean: "12345678" },
    { ...base, id: "v:2", article: "2", ean: "12345678", prov: { eras: "missing" } });
  assert.equal(r.total.missingSources, 1);
  assert.deepEqual(r.sourceIssues, ["v:1", "v:2.eras"]);
  assert.equal(r.vehicleDuplicates.length, 1);
  assert.equal(r.total.articles, 2);
});

test("count functions once and preserve the unit and key of open labels", () => {
  const { functions } = run({ ...base, units: [
    { kind: "LOCO", digital: { functions: [{ key: 0, label: "Fernlicht", role: "HIGH_BEAM" }] } },
    { kind: "CAR", digital: { functions: [
      { key: 0, label: "Lichtfunktion", role: "OTHER" }, { key: 68, label: "offen" }
    ] } }
  ] });
  assert.equal(functions.total, 3);
  assert.equal(functions.other, 1);
  assert.equal(functions.missing, 1);
  assert.deepEqual(functions.review.map(f => [f.article, f.unit, f.key]), [["v:1", 1, 0], ["v:1", 1, 68]]);
});

test("infer only whole labels and separate sound, movement and lighting", () => {
  for (const [label, role] of Object.entries({
    "  LU\u0308FTERGERÄUSCH ": "FAN_SOUND", "Lüfterpaar 1 mit Ton": "FAN",
    "Druckluft   ablassen": "AIR_RELEASE", "Dampf ablassen": "STEAM_RELEASE",
    "Kupplungsgeräusch": "COUPLING_SOUND", "Telex-Kupplung": "COUPLER",
    "Stromabnehmer steuern": "PANTOGRAPH", "Stromabnehmergeräusch": "PANTOGRAPH_SOUND",
    "Führerstandstür": "CAB_DOOR", "Führerstandsbeleuchtung": "CAB_LIGHT",
    "Handbremse": "HANDBRAKE", "Geräuschfunktion": "OTHER", "Dampflok": "OTHER",
    "Ankuppeln / Abkuppeln": "OTHER", "Sanden und Fernlicht": "OTHER"
  })) assert.equal(inferFunctionRole(label), role, label);
  const fn = { key: 14, label: "Ankuppeln / Abkuppeln" };
  assert.equal(reviewedRole("h0-maerklin:39829", fn), "COUPLING_SOUND");
  assert.equal(reviewedRole("h0-maerklin:39829", { ...fn, key: 13 }), "OTHER");
  assert.equal(reviewedRole("v:1", { ...fn, role: "COUPLER" }), "COUPLER");
  assert.equal(reviewedRole("v:1", { ...fn, label: "Entkupplungsgeräusch", role: "COUPLER" }), "UNCOUPLING_SOUND");
});
