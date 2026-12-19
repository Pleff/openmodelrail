import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { omrailToOmrif, omrifToOmrail } from "../src/convert.js";
import type { OmrailLayoutDoc, OmrailTrackItem, OmrifDocument } from "../src/types.js";
import { checkLayout, createAjv, validateDocumentSchema } from "../../validate/src/validate.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SPEC_DIR = path.join(REPO_ROOT, "spec", "v0.1");

function loadAllTrackItems(): Map<string, OmrailTrackItem> {
  const dir = path.join(REPO_ROOT, "data", "tracks");
  const map = new Map<string, OmrailTrackItem>();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".omrail.json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as {
      kind?: string;
      items?: OmrailTrackItem[];
    };
    if (doc.kind === "track-system" && Array.isArray(doc.items)) {
      for (const item of doc.items) map.set(item.id, item);
    }
  }
  return map;
}

test("imports synthetic OMRIF v1.0 layout with line, arc, bezier, turnout, z-heights, sections, and clearances", () => {
  const omrif: OmrifDocument = {
    version: "1.0",
    layout: {
      attributes: {
        name: "Synthetic OMRIF Test",
        units: "mm",
        width: 800,
        height: 400,
        scale: "1:160",
      },
      endpoints: [
        { id: "e1", x: 0, y: 0, z: 0, angle: 180 },
        { id: "e2", x: 100, y: 0, z: 2, angle: 0 },
        { id: "e3", x: 100, y: 0, z: 2, angle: 180 },
        { id: "e4", x: 200, y: 20, z: 4, angle: 0 },
        { id: "e5", x: 200, y: 20, z: 4, angle: 180 },
        { id: "e6", x: 300, y: 20, z: 4, angle: 0 },
        { id: "e7", x: 280, y: 0, z: 4, angle: -25 },
        { id: "e8", x: 300, y: 20, z: 4, angle: 180 },
        { id: "e9", x: 350, y: 70, z: 4, angle: 90 },
        { id: "e10", x: 50, y: -40, z: 40, angle: 270 },
        { id: "e11", x: 50, y: 60, z: 40, angle: 90 },
      ],
      connections: [
        ["e2", "e3"],
        ["e4", "e5"],
        ["e6", "e8"],
      ],
      parts: [
        {
          id: "P1",
          guid: "guid-p1",
          name: "Straight 100",
          type: "STRAIGHT",
          partno: "S100",
          section: "sec-main",
          endpoints: ["e1", "e2"],
          drawing: [{ type: "line", x1: 0, y1: 0, x2: 100, y2: 0 }],
        },
        {
          id: "P2",
          guid: "guid-p2",
          name: "Flex Bezier",
          type: "OTHER",
          section: "sec-main",
          endpoints: ["e3", "e4"],
          drawing: [
            {
              type: "bezier",
              cp1: { x: 100, y: 0 },
              cp2: { x: 135, y: 0 },
              cp3: { x: 165, y: 20 },
              cp4: { x: 200, y: 20 },
            },
          ],
        },
        {
          id: "P3",
          guid: "guid-p3",
          name: "Turnout R",
          type: "TURNOUT",
          partno: "W1",
          endpoints: ["e5", "e6", "e7"],
          routes: [
            { id: "r0", from: "e5", to: "e6" },
            { id: "r1", from: "e5", to: "e7" },
          ],
          drawing: [
            { type: "line", x1: 200, y1: 20, x2: 300, y2: 20 },
            { type: "line", x1: 200, y1: 20, x2: 280, y2: 0 },
          ],
        },
        {
          id: "P4",
          guid: "guid-p4",
          name: "Curve 90",
          type: "CURVE",
          endpoints: ["e8", "e9"],
          drawing: [{ type: "arc", cx: 300, cy: 70, r: 50, startAngle: -90, sweepAngle: 90 }],
        },
        {
          id: "P5",
          guid: "guid-p5",
          name: "Bridge Straight",
          type: "STRAIGHT",
          structure: "BRIDGE",
          endpoints: ["e10", "e11"],
          drawing: [{ type: "line", x1: 50, y1: -40, x2: 50, y2: 60 }],
        },
      ],
      sections: [{ id: "sec-main", name: "Main Block", length: 202.39, parts: ["P1", "P2"] }],
      vclearancepoints: [
        { id: "vc1", upper: "P5", lower: "P1", x: 50, y: 0, clearance: 36, minRequired: 33 },
      ],
    },
  };

  const omrail = omrifToOmrail(omrif);
  const ajv = createAjv(SPEC_DIR);
  const schemaErrors = validateDocumentSchema(ajv, omrail, "omrif-synthetic.omrail.json");
  assert.equal(schemaErrors.length, 0, JSON.stringify(schemaErrors, null, 2));

  const semanticErrors: Array<{ file: string; message: string }> = [];
  checkLayout(omrail as unknown as Record<string, unknown>, "omrif-synthetic.omrail.json", new Set(), semanticErrors);
  assert.equal(semanticErrors.length, 0, JSON.stringify(semanticErrors, null, 2));

  assert.equal(omrail.tracks.length, 5);
  assert.equal(omrail.connections?.length, 3);
  assert.equal(omrail.tracks[0].guid, "guid-p1");
  assert.deepEqual(omrail.tracks[0].portHeightsMm, { a: 0, b: 2 });
  assert.equal(omrail.tracks[4].structure, "BRIDGE");
  assert.equal(omrail.digital?.blocks?.[0].lengthMm, 202.39);
  assert.equal(omrail.clearances?.[0].clearanceMm, 36);
  assert.ok(omrail.customTracks?.[1].geometry.paths[0].segments[0].type === "bezier");
  assert.equal(omrail.customTracks?.[2].kind, "TURNOUT");
  assert.equal(omrail.customTracks?.[2].geometry.paths.length, 2);
});

test("round-trips real repository layout demo-digital-oval via omrail -> omrif -> omrail", () => {
  const layoutPath = path.join(REPO_ROOT, "data", "layouts", "demo-digital-oval.omrail.json");
  const original = JSON.parse(fs.readFileSync(layoutPath, "utf8")) as OmrailLayoutDoc;
  const catalogItems = loadAllTrackItems();

  const omrif = omrailToOmrif(original, catalogItems);
  assert.equal(omrif.version, "1.0");
  assert.equal(omrif.layout.parts?.length, original.tracks.length);

  const roundTripped = omrifToOmrail(omrif, { id: "demo-digital-oval-rt", name: "Roundtrip" });
  const ajv = createAjv(SPEC_DIR);
  const schemaErrors = validateDocumentSchema(ajv, roundTripped, "roundtrip.omrail.json");
  assert.equal(schemaErrors.length, 0, JSON.stringify(schemaErrors, null, 2));

  const semanticErrors: Array<{ file: string; message: string }> = [];
  checkLayout(roundTripped as unknown as Record<string, unknown>, "roundtrip.omrail.json", new Set(), semanticErrors);
  assert.equal(semanticErrors.length, 0, JSON.stringify(semanticErrors, null, 2));

  assert.equal(roundTripped.tracks.length, original.tracks.length);
  assert.equal(roundTripped.connections?.length, original.connections?.length);
  assert.equal(roundTripped.digital?.blocks?.length, original.digital?.blocks?.length);
});

test("converts cm and inch units accurately into millimeters", () => {
  const cmDoc: OmrifDocument = {
    version: "1.0",
    layout: {
      attributes: { name: "CM Layout", units: "cm", width: 100, height: 50, scale: "N" },
      endpoints: [
        { id: "a", x: 0, y: 0, z: 1.5, angle: 180 },
        { id: "b", x: 10, y: 0, z: 2.0, angle: 0 },
      ],
      parts: [
        {
          id: "c1",
          type: "STRAIGHT",
          endpoints: ["a", "b"],
          drawing: [{ type: "line", x1: 0, y1: 0, x2: 10, y2: 0 }],
        },
      ],
      sections: [{ id: "s1", length: 10, parts: ["c1"] }],
    },
  };
  const cmOut = omrifToOmrail(cmDoc);
  assert.equal(cmOut.board?.widthMm, 1000);
  assert.equal(cmOut.customTracks?.[0].geometry.paths[0].lengthMm, 100);
  assert.equal(cmOut.tracks[0].portHeightsMm?.b, 20);
  assert.equal(cmOut.digital?.blocks?.[0].lengthMm, 100);

  const inDoc: OmrifDocument = {
    version: "1.0",
    layout: {
      attributes: { name: "Inch Layout", units: "in", scale: "H0" },
      endpoints: [
        { id: "a", x: 0, y: 0, angle: 180 },
        { id: "b", x: 10, y: 0, angle: 0 },
      ],
      parts: [
        {
          id: "i1",
          type: "STRAIGHT",
          endpoints: ["a", "b"],
          drawing: [{ type: "line", x1: 0, y1: 0, x2: 10, y2: 0 }],
        },
      ],
    },
  };
  const inOut = omrifToOmrail(inDoc);
  assert.equal(inOut.scale, "H0");
  assert.equal(inOut.customTracks?.[0].geometry.paths[0].lengthMm, 254);
});

test("imports official OMRIFSchema.v1.0.json document (Y-down, coord, direction, bridge, bezier, section, vclearancepoints)", () => {
  const official: OmrifDocument = {
    version: "1.0",
    layout: {
      attributes: { units: "cm", length: 120, width: 60 },
      endpoints: [
        { id: 1, coord: [10, 30, 0], direction: 90 },
        { id: 2, coord: [20, 30, 0.5], direction: 270 },
        { id: 3, coord: [20, 30, 0.5], direction: 90 },
        { id: 4, coord: [30, 28, 1.0], direction: 270 },
        { id: 5, coord: [15, 35, 4.5], direction: 0 },
        { id: 6, coord: [15, 25, 4.5], direction: 180 },
      ],
      connections: [[2, 3]],
      parts: [
        {
          attributes: {
            id: 10,
            guid: "11111111-2222-4333-8444-555555555555",
            bridge: false,
            hidden: false,
            label: "S100",
            type: "straight",
          },
          "endpoint-ids": [1, 2],
          drawing: {
            lines: [{ p1: [10, 30, 0], p2: [20, 30, 0.5], width: 0.9 }],
          },
          routes: [
            {
              from: 1,
              to: 2,
              length: 10,
              section: 7,
              "direction-of-travel": "both",
              route: [{ type: "line", p1: [10, 30, 0], p2: [20, 30, 0.5] }],
            },
          ],
        },
        {
          attributes: {
            id: 11,
            guid: "11111111-2222-4333-8444-666666666666",
            bridge: false,
            hidden: true,
            label: "Flex1",
            type: "flex",
          },
          "endpoint-ids": [3, 4],
          drawing: {
            beziers: [
              {
                cp1: [20, 30, 0.5],
                cp2: [23.5, 30],
                cp3: [26.5, 28],
                cp4: [30, 28, 1.0],
                width: 0.9,
              },
            ],
          },
          routes: [
            {
              from: 3,
              to: 4,
              length: 10.24,
              section: 7,
              "direction-of-travel": "both",
              route: [
                {
                  type: "bezier",
                  cp1: [20, 30, 0.5],
                  cp2: [23.5, 30],
                  cp3: [26.5, 28],
                  cp4: [30, 28, 1.0],
                },
              ],
            },
          ],
        },
        {
          attributes: {
            id: 12,
            guid: "11111111-2222-4333-8444-777777777777",
            bridge: true,
            hidden: false,
            label: "Bridge1",
            type: "straight",
          },
          "endpoint-ids": [5, 6],
          drawing: {
            lines: [{ p1: [15, 35, 4.5], p2: [15, 25, 4.5], width: 0.9 }],
          },
          routes: [
            {
              from: 5,
              to: 6,
              length: 10,
              "direction-of-travel": "both",
              route: [{ type: "line", p1: [15, 35, 4.5], p2: [15, 25, 4.5] }],
            },
          ],
        },
      ],
      sections: [{ id: 7, name: "Block Nord", length: 20.24 }],
      vclearancepoints: [{ part1: 10, part2: 12, pos: [15, 30], clearance: 4.0 }],
    },
  };

  const omrail = omrifToOmrail(official);
  const ajv = createAjv(SPEC_DIR);
  const schemaErrors = validateDocumentSchema(ajv, omrail, "official-omrif.omrail.json");
  assert.equal(schemaErrors.length, 0, JSON.stringify(schemaErrors, null, 2));

  const semanticErrors: Array<{ file: string; message: string }> = [];
  checkLayout(omrail as unknown as Record<string, unknown>, "official-omrif.omrail.json", new Set(), semanticErrors);
  assert.equal(semanticErrors.length, 0, JSON.stringify(semanticErrors, null, 2));

  assert.equal(omrail.scale, "N");
  assert.equal(omrail.gaugeMm, 9);
  assert.equal(omrail.board?.widthMm, 1200);
  assert.equal(omrail.board?.depthMm, 600);
  assert.equal(omrail.tracks.length, 3);
  assert.equal(omrail.tracks[0].guid, "11111111-2222-4333-8444-555555555555");
  assert.equal(omrail.tracks[0].pose.y, 300); // Y flipped: (60 - 30) * 10
  assert.deepEqual(omrail.tracks[0].portHeightsMm, { a: 0, b: 5 });
  assert.equal(omrail.tracks[1].structure, "TUNNEL");
  assert.equal(omrail.tracks[2].structure, "BRIDGE");
  assert.equal(omrail.customTracks?.[1].geometry.paths[0].segments[0].type, "bezier");
  assert.equal(omrail.digital?.blocks?.[0].name, "Block Nord");
  assert.equal(omrail.digital?.blocks?.[0].lengthMm, 202.4);
  assert.equal(omrail.clearances?.[0].upperTrackId, "t-12");
  assert.equal(omrail.clearances?.[0].lowerTrackId, "t-10");
  assert.equal(omrail.clearances?.[0].clearanceMm, 40);
});
