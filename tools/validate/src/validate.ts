import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { ValidateFunction } from "ajv";
import {
  buildCompatibilityOverrideMap,
  compatPairKey,
  lookupCompatibilityOverride,
  resolveTrackCompatibility,
  type CompatibilityLevel,
  type CompatibilityOverride,
  type CompatibilityReason,
} from "../../../portal/src/track-compatibility.js";

export { buildCompatibilityOverrideMap, resolveTrackCompatibility };

const SCHEMA_BASE = "https://openmodelrail.org/schema/v0.1/";
const GEOMETRY_TOLERANCE_MM = 0.5;
export const GAUGE_TOLERANCE_MM = 0.1;

export interface TrackCatalogMeta {
  id: string;
  scale: string;
  scaleRatio: number;
  gaugeMm: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  powerSystem?: string;
  railShape?: string;
  railHeightMm?: number;
  ballastIntegrated?: boolean;
}

export interface CompatibilityPairInfo {
  systemA: string;
  systemB: string;
  gaugeMm?: number;
  compatibility: CompatibilityLevel;
  reasons?: CompatibilityReason[];
  adapterRefs?: string[];
  adapterNote?: string;
  note?: string;
}

function trackRefCatalogId(trackRef: string): string | undefined {
  const idx = trackRef.indexOf(":");
  if (idx <= 0) return undefined;
  const ns = trackRef.slice(0, idx);
  return ns === "custom" ? undefined : ns;
}

function canonicalScale(scale: string): string {
  if (scale === "HO") return "H0";
  if (scale === "O") return "0";
  return scale;
}

const KIND_TO_SCHEMA: Record<string, string> = {
  "track-system": `${SCHEMA_BASE}track-system.schema.json`,
  "track-compatibility": `${SCHEMA_BASE}compatibility.schema.json`,
  "track-backlog": `${SCHEMA_BASE}track-backlog.schema.json`,
  "railway-catalog": `${SCHEMA_BASE}railway-catalog.schema.json`,
  "manufacturer-catalog": `${SCHEMA_BASE}manufacturer-catalog.schema.json`,
  "prototype-catalog": `${SCHEMA_BASE}prototype-catalog.schema.json`,
  "vehicle-catalog": `${SCHEMA_BASE}vehicle-catalog.schema.json`,
  "digital-catalog": `${SCHEMA_BASE}digital-hardware.schema.json`,
  layout: `${SCHEMA_BASE}layout.schema.json`,
};

export interface ValidationIssue {
  file: string;
  message: string;
  severity?: "error" | "warning";
  code?: string;
}

export interface ValidationSummary {
  files: number;
  trackCatalogs: number;
  trackItems: number;
  compatibilityFiles: number;
  trackBacklogFiles: number;
  trackBacklogItems: number;
  railwayCatalogs: number;
  railwayItems: number;
  manufacturerCatalogs: number;
  manufacturerItems: number;
  prototypeCatalogs: number;
  prototypeItems: number;
  vehicleCatalogs: number;
  vehicleArticles: number;
  digitalCatalogs: number;
  digitalItems: number;
  layouts: number;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

interface Vec2 {
  x: number;
  y: number;
}

interface Segment {
  type: "line" | "arc" | "bezier";
  start?: Vec2;
  end?: Vec2;
  center?: Vec2;
  radiusMm?: number;
  startDeg?: number;
  sweepDeg?: number;
  p0?: Vec2;
  p1?: Vec2;
  p2?: Vec2;
  p3?: Vec2;
}

interface PortDef {
  id: string;
  x: number;
  y: number;
  headingDeg: number;
  gaugeMm?: number;
  jointId?: string;
  powerSystem?: string;
}

export interface PathDef {
  id: string;
  from: string;
  to: string;
  gaugeMm?: number;
  powerSystem?: string;
  lengthMm: number;
  segments: Segment[];
}

export interface TrackItemDoc {
  id: string;
  article: string;
  kind?: string;
  hand?: string;
  frogNumber?: number;
  sleeper?: {
    widthMm?: number;
    heightMm?: number;
    lengthMm?: number;
    pitchMm?: number;
    material?: string;
  };
  turntable?: {
    bridgeLengthMm: number;
    pitDiameterMm: number;
    outerDiameterMm: number;
    pitDepthMm?: number;
    stepDeg: number;
    minSpacingDeg: number;
    maxExits: number;
    includedExits?: number;
    defaultExitsDeg: number[];
    squarePlate?: boolean;
    extensionArticle?: string;
    extensionPack?: number;
  };
  transferTable?: {
    bridgeLengthMm: number;
    pitLengthMm: number;
    pitWidthMm: number;
    outerLengthMm: number;
    outerWidthMm: number;
    pitDepthMm?: number;
    trackSpacingMm?: number;
    travelRangeMm: number;
    leftTracksYmm: number[];
    rightTracksYmm: number[];
    maxTracksPerSide?: number;
    extensionArticle?: string;
  };
  mirrorRef?: string;
  externalRefs?: Record<string, string | string[]>;
  src?: string;
  gaugeMm?: number;
  powerSystem?: string;
  multiGauge?: {
    gaugesMm: number[];
    railConfig: "SHARED_RAIL" | "SEPARATE_RAILS";
  };
  geometry: {
    ports: PortDef[];
    paths: PathDef[];
    states?: Array<{ id: string; activePaths: string[] }>;
  };
}

function evalCubicBezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const u = 1 - t;
  const u2 = u * u;
  const u3 = u2 * u;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: u3 * p0.x + 3 * u2 * t * p1.x + 3 * u * t2 * p2.x + t3 * p3.x,
    y: u3 * p0.y + 3 * u2 * t * p1.y + 3 * u * t2 * p2.y + t3 * p3.y,
  };
}

function segmentStart(seg: Segment): Vec2 {
  if (seg.type === "line" && seg.start) return seg.start;
  if (seg.type === "arc" && seg.center && seg.radiusMm !== undefined && seg.startDeg !== undefined) {
    const rad = (seg.startDeg * Math.PI) / 180;
    return {
      x: seg.center.x + seg.radiusMm * Math.cos(rad),
      y: seg.center.y + seg.radiusMm * Math.sin(rad),
    };
  }
  if (seg.type === "bezier" && seg.p0) return seg.p0;
  throw new Error("Invalid segment");
}

function segmentEnd(seg: Segment): Vec2 {
  if (seg.type === "line" && seg.end) return seg.end;
  if (
    seg.type === "arc" &&
    seg.center &&
    seg.radiusMm !== undefined &&
    seg.startDeg !== undefined &&
    seg.sweepDeg !== undefined
  ) {
    const rad = ((seg.startDeg + seg.sweepDeg) * Math.PI) / 180;
    return {
      x: seg.center.x + seg.radiusMm * Math.cos(rad),
      y: seg.center.y + seg.radiusMm * Math.sin(rad),
    };
  }
  if (seg.type === "bezier" && seg.p3) return seg.p3;
  throw new Error("Invalid segment");
}

function segmentLength(seg: Segment): number {
  if (seg.type === "line" && seg.start && seg.end) {
    return distance(seg.start, seg.end);
  }
  if (seg.type === "arc" && seg.radiusMm !== undefined && seg.sweepDeg !== undefined) {
    return seg.radiusMm * Math.abs((seg.sweepDeg * Math.PI) / 180);
  }
  if (seg.type === "bezier" && seg.p0 && seg.p1 && seg.p2 && seg.p3) {
    const steps = 64;
    let total = 0;
    let prev = seg.p0;
    for (let i = 1; i <= steps; i++) {
      const pt = evalCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, i / steps);
      total += distance(prev, pt);
      prev = pt;
    }
    return total;
  }
  throw new Error("Invalid segment");
}

function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function normDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function shortestAngleDiffDeg(a: number, b: number): number {
  const diff = Math.abs(normDeg(a) - normDeg(b));
  return diff > 180 ? 360 - diff : diff;
}

function vecAngleDeg(dx: number, dy: number): number {
  return normDeg((Math.atan2(dy, dx) * 180) / Math.PI);
}

function segmentStartOutwardDeg(seg: Segment): number {
  if (seg.type === "line" && seg.start && seg.end) {
    return vecAngleDeg(seg.start.x - seg.end.x, seg.start.y - seg.end.y);
  }
  if (seg.type === "arc" && seg.startDeg !== undefined && seg.sweepDeg !== undefined) {
    const travelDeg = seg.startDeg + (seg.sweepDeg >= 0 ? 90 : -90);
    return normDeg(travelDeg + 180);
  }
  if (seg.type === "bezier" && seg.p0 && seg.p1 && seg.p2 && seg.p3) {
    let dx = seg.p1.x - seg.p0.x;
    let dy = seg.p1.y - seg.p0.y;
    if (Math.hypot(dx, dy) < 1e-9) {
      dx = seg.p2.x - seg.p0.x;
      dy = seg.p2.y - seg.p0.y;
    }
    if (Math.hypot(dx, dy) < 1e-9) {
      dx = seg.p3.x - seg.p0.x;
      dy = seg.p3.y - seg.p0.y;
    }
    return normDeg(vecAngleDeg(dx, dy) + 180);
  }
  throw new Error("Invalid segment");
}

function segmentEndOutwardDeg(seg: Segment): number {
  if (seg.type === "line" && seg.start && seg.end) {
    return vecAngleDeg(seg.end.x - seg.start.x, seg.end.y - seg.start.y);
  }
  if (seg.type === "arc" && seg.startDeg !== undefined && seg.sweepDeg !== undefined) {
    return normDeg(seg.startDeg + seg.sweepDeg + (seg.sweepDeg >= 0 ? 90 : -90));
  }
  if (seg.type === "bezier" && seg.p0 && seg.p1 && seg.p2 && seg.p3) {
    let dx = seg.p3.x - seg.p2.x;
    let dy = seg.p3.y - seg.p2.y;
    if (Math.hypot(dx, dy) < 1e-9) {
      dx = seg.p3.x - seg.p1.x;
      dy = seg.p3.y - seg.p1.y;
    }
    if (Math.hypot(dx, dy) < 1e-9) {
      dx = seg.p3.x - seg.p0.x;
      dy = seg.p3.y - seg.p0.y;
    }
    return vecAngleDeg(dx, dy);
  }
  throw new Error("Invalid segment");
}

export interface EffectivePlacedGeometry {
  ports: Map<string, { x: number; y: number; headingDeg: number }>;
  paths: Array<{ id: string; from: string; to: string; lengthMm: number; segments: Segment[] }>;
  error?: { code: string; message: string };
}

export function resolvePlacedTrackGeometry(
  placed: {
    id: string;
    pose?: { x: number; y: number; headingDeg: number };
    segments?: Segment[];
    pathSegments?: Record<string, Segment[]>;
  },
  item?: TrackItemDoc
): EffectivePlacedGeometry {
  const pose = placed.pose ?? { x: 0, y: 0, headingDeg: 0 };
  const ports = new Map<string, { x: number; y: number; headingDeg: number }>();

  const hasSegments = !!(placed.segments && placed.segments.length > 0);
  const pathSegKeys = placed.pathSegments ? Object.keys(placed.pathSegments) : [];
  const hasPathSegments = pathSegKeys.length > 0;

  if (hasSegments && hasPathSegments) {
    return {
      ports,
      paths: [],
      error: {
        code: "E_SEGMENTS_AND_PATH_SEGMENTS_CONFLICT",
        message: `track '${placed.id}': cannot specify both 'segments' and 'pathSegments'`,
      },
    };
  }

  if (hasPathSegments && placed.pathSegments) {
    if (item) {
      const validPathIds = new Set(item.geometry.paths.map((p, idx) => p.id ?? `p${idx}`));
      for (const k of pathSegKeys) {
        if (!validPathIds.has(k)) {
          return {
            ports,
            paths: [],
            error: {
              code: "E_UNKNOWN_PATH_SEGMENTS_KEY",
              message: `track '${placed.id}': pathSegments key '${k}' does not exist in '${item.id}'`,
            },
          };
        }
      }
      for (const p of item.geometry.ports) {
        const wp = transformPortToWorld(p, pose);
        ports.set(p.id, {
          x: wp.x,
          y: wp.y,
          headingDeg: normDeg(p.headingDeg + pose.headingDeg),
        });
      }
      const paths = item.geometry.paths.map((p, idx) => {
        const pid = p.id ?? `p${idx}`;
        const overrideSegs = placed.pathSegments?.[pid];
        if (overrideSegs && overrideSegs.length > 0) {
          const firstSeg = overrideSegs[0];
          const lastSeg = overrideSegs[overrideSegs.length - 1];
          const startWorld = transformPortToWorld(segmentStart(firstSeg), pose);
          const endWorld = transformPortToWorld(segmentEnd(lastSeg), pose);
          const len = overrideSegs.reduce((s, seg) => s + segmentLength(seg), 0);
          ports.set(p.from, {
            x: startWorld.x,
            y: startWorld.y,
            headingDeg: normDeg(segmentStartOutwardDeg(firstSeg) + pose.headingDeg),
          });
          ports.set(p.to, {
            x: endWorld.x,
            y: endWorld.y,
            headingDeg: normDeg(segmentEndOutwardDeg(lastSeg) + pose.headingDeg),
          });
          return { id: pid, from: p.from, to: p.to, lengthMm: len, segments: overrideSegs };
        }
        return { id: pid, from: p.from, to: p.to, lengthMm: p.lengthMm, segments: p.segments };
      });
      return { ports, paths };
    }
    const paths: Array<{ id: string; from: string; to: string; lengthMm: number; segments: Segment[] }> = [];
    for (const [pid, segs] of Object.entries(placed.pathSegments)) {
      if (!segs || segs.length === 0) continue;
      const firstSeg = segs[0];
      const lastSeg = segs[segs.length - 1];
      const fromId = `${pid}:a`;
      const toId = `${pid}:b`;
      const startWorld = transformPortToWorld(segmentStart(firstSeg), pose);
      const endWorld = transformPortToWorld(segmentEnd(lastSeg), pose);
      const len = segs.reduce((s, seg) => s + segmentLength(seg), 0);
      ports.set(fromId, {
        x: startWorld.x,
        y: startWorld.y,
        headingDeg: normDeg(segmentStartOutwardDeg(firstSeg) + pose.headingDeg),
      });
      ports.set(toId, {
        x: endWorld.x,
        y: endWorld.y,
        headingDeg: normDeg(segmentEndOutwardDeg(lastSeg) + pose.headingDeg),
      });
      paths.push({ id: pid, from: fromId, to: toId, lengthMm: len, segments: segs });
    }
    return { ports, paths };
  }

  if (placed.segments && placed.segments.length > 0) {
    if (item && item.geometry.paths.length > 1) {
      return {
        ports,
        paths: [],
        error: {
          code: "E_AMBIGUOUS_SEGMENTS_OVERRIDE",
          message: `track '${placed.id}': segments override cannot be mapped unambiguously onto multi-path catalog item '${item.id}'`,
        },
      };
    }
    const basePath = item?.geometry.paths[0];
    const fromId = basePath?.from ?? "a";
    const toId = basePath?.to ?? "b";
    const pathId = basePath?.id ?? "p0";
    const firstSeg = placed.segments[0];
    const lastSeg = placed.segments[placed.segments.length - 1];
    const startLocal = segmentStart(firstSeg);
    const endLocal = segmentEnd(lastSeg);
    const startWorld = transformPortToWorld(startLocal, pose);
    const endWorld = transformPortToWorld(endLocal, pose);
    const len = placed.segments.reduce((s, seg) => s + segmentLength(seg), 0);

    ports.set(fromId, {
      x: startWorld.x,
      y: startWorld.y,
      headingDeg: normDeg(segmentStartOutwardDeg(firstSeg) + pose.headingDeg),
    });
    ports.set(toId, {
      x: endWorld.x,
      y: endWorld.y,
      headingDeg: normDeg(segmentEndOutwardDeg(lastSeg) + pose.headingDeg),
    });
    return {
      ports,
      paths: [{ id: pathId, from: fromId, to: toId, lengthMm: len, segments: placed.segments }],
    };
  }

  if (item) {
    for (const p of item.geometry.ports) {
      const wp = transformPortToWorld(p, pose);
      ports.set(p.id, {
        x: wp.x,
        y: wp.y,
        headingDeg: normDeg(p.headingDeg + pose.headingDeg),
      });
    }
    return {
      ports,
      paths: item.geometry.paths.map((p, idx) => ({
        id: p.id ?? `p${idx}`,
        from: p.from,
        to: p.to,
        lengthMm: p.lengthMm,
        segments: p.segments,
      })),
    };
  }

  return { ports, paths: [] };
}

export function createAjv(specDir: string): Ajv2020 {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats.default(ajv);
  const schemaFiles = fs.readdirSync(specDir).filter((f) => f.endsWith(".schema.json")).sort();
  for (const file of schemaFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(specDir, file), "utf8"));
    ajv.addSchema(raw);
  }
  return ajv;
}

function collectDataFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectDataFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".omrail.json")) {
      out.push(full);
    }
  }
  return out.sort();
}

export function validateDocumentSchema(
  ajv: Ajv2020,
  doc: unknown,
  fileLabel: string
): ValidationIssue[] {
  if (typeof doc !== "object" || doc === null || Array.isArray(doc)) {
    return [{ file: fileLabel, message: "Root value must be a JSON object." }];
  }
  const kind = (doc as Record<string, unknown>).kind;
  if (typeof kind !== "string" || !(kind in KIND_TO_SCHEMA)) {
    return [{ file: fileLabel, message: `Unknown or missing document kind: ${String(kind)}` }];
  }
  const validate = ajv.getSchema(KIND_TO_SCHEMA[kind]) as ValidateFunction | undefined;
  if (!validate) {
    return [{ file: fileLabel, message: `Schema not loaded for kind '${kind}'.` }];
  }
  const ok = validate(doc);
  if (ok) return [];
  return (validate.errors ?? []).map((err) => ({
    file: fileLabel,
    message: `${err.instancePath || "/"}: ${err.message ?? "schema validation error"}`,
  }));
}

export function checkTrackGeometry(
  item: TrackItemDoc,
  fileLabel: string,
  errors: ValidationIssue[],
  catalogGaugeMm?: number
): void {
  const portMap = new Map<string, PortDef>();
  const jointGroups = new Map<string, PortDef[]>();
  const effPortGauge = (p: PortDef): number | undefined => p.gaugeMm ?? item.gaugeMm ?? catalogGaugeMm;
  const effPathGauge = (pd: PathDef): number | undefined => pd.gaugeMm ?? item.gaugeMm ?? catalogGaugeMm;

  for (const p of item.geometry.ports) {
    if (portMap.has(p.id)) {
      errors.push({ file: fileLabel, message: `${item.id}: duplicate port '${p.id}'` });
    }
    portMap.set(p.id, p);
    if (p.jointId) {
      const grp = jointGroups.get(p.jointId) ?? [];
      grp.push(p);
      jointGroups.set(p.jointId, grp);
    }
  }
  for (const [jid, grp] of jointGroups.entries()) {
    if (grp.length < 2) continue;
    const baseHeading = grp[0].headingDeg;
    for (let i = 0; i < grp.length; i++) {
      if (i > 0 && shortestAngleDiffDeg(grp[i].headingDeg, baseHeading) > 1.0) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_PORT_JOINT_HEADING_MISMATCH",
          message: `${item.id} joint '${jid}': port '${grp[i].id}' heading ${grp[i].headingDeg}° differs from '${grp[0].id}' heading ${baseHeading}°`,
        });
      }
      const gi = effPortGauge(grp[i]);
      for (let j = i + 1; j < grp.length; j++) {
        const gj = effPortGauge(grp[j]);
        const sameGauge =
          (gi === undefined && gj === undefined) ||
          (gi !== undefined && gj !== undefined && Math.abs(gi - gj) <= GAUGE_TOLERANCE_MM);
        if (sameGauge) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_PORT_JOINT_DUPLICATE_GAUGE",
            message: `${item.id} joint '${jid}': ports '${grp[i].id}' and '${grp[j].id}' share duplicate gauge ${gi ?? "default"} mm`,
          });
        }
      }
    }
  }
  const pathIds = new Set<string>();
  for (let i = 0; i < item.geometry.paths.length; i++) {
    const pathDef = item.geometry.paths[i];
    if (pathDef.id) {
      if (pathIds.has(pathDef.id)) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_DUPLICATE_PATH_ID",
          message: `${item.id} path[${i}]: duplicate path id '${pathDef.id}'`,
        });
      }
      pathIds.add(pathDef.id);
    }
    const fromPort = portMap.get(pathDef.from);
    const toPort = portMap.get(pathDef.to);
    if (!fromPort) {
      errors.push({
        file: fileLabel,
        message: `${item.id} path[${i}]: missing port '${pathDef.from}'`,
      });
      continue;
    }
    if (!toPort) {
      errors.push({
        file: fileLabel,
        message: `${item.id} path[${i}]: missing port '${pathDef.to}'`,
      });
      continue;
    }
    const gFrom = effPortGauge(fromPort);
    const gTo = effPortGauge(toPort);
    const gPath = effPathGauge(pathDef);
    if (gFrom !== undefined && gTo !== undefined && Math.abs(gFrom - gTo) > GAUGE_TOLERANCE_MM) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_PATH_GAUGE_MISMATCH",
        message: `${item.id} path[${i}] ('${pathDef.id}'): port '${fromPort.id}' gauge ${gFrom} mm != port '${toPort.id}' gauge ${gTo} mm`,
      });
    } else if (
      gPath !== undefined &&
      ((gFrom !== undefined && Math.abs(gPath - gFrom) > GAUGE_TOLERANCE_MM) ||
        (gTo !== undefined && Math.abs(gPath - gTo) > GAUGE_TOLERANCE_MM))
    ) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_PATH_GAUGE_MISMATCH",
        message: `${item.id} path[${i}] ('${pathDef.id}'): path gauge ${gPath} mm does not match endpoint gauge (${gFrom ?? "?"} / ${gTo ?? "?"} mm)`,
      });
    }
    const segs = pathDef.segments;
    const firstStart = segmentStart(segs[0]);
    const lastEnd = segmentEnd(segs[segs.length - 1]);

    if (pathDef.from === pathDef.to) {
      // Movable turntable/transfer-table bridge (path[0]) floats centered at the pit origin and does not attach to a fixed rim port.
      const isMovableBridge = (item.kind === "TURNTABLE" || item.kind === "TRANSFERTABLE") && i === 0;
      if (!isMovableBridge) {
        // Dead-end stub (buffer stop, turntable approach apron, or transfer-table approach track): one end must attach to the named port.
        const attachErr = Math.min(distance(firstStart, fromPort), distance(lastEnd, fromPort));
        if (attachErr > GEOMETRY_TOLERANCE_MM) {
          errors.push({
            file: fileLabel,
            message: `${item.id} path[${i}] (stub ${pathDef.from}): attach drift ${attachErr.toFixed(3)} mm > ${GEOMETRY_TOLERANCE_MM} mm`,
          });
        }
      }
    } else {
      const dForward = distance(firstStart, fromPort) + distance(lastEnd, toPort);
      const dReverse = distance(firstStart, toPort) + distance(lastEnd, fromPort);
      const startErr = dForward <= dReverse ? distance(firstStart, fromPort) : distance(firstStart, toPort);
      const endErr = dForward <= dReverse ? distance(lastEnd, toPort) : distance(lastEnd, fromPort);

      if (startErr > GEOMETRY_TOLERANCE_MM) {
        errors.push({
          file: fileLabel,
          message: `${item.id} path[${i}] (${pathDef.from}->${pathDef.to}): start drift ${startErr.toFixed(3)} mm > ${GEOMETRY_TOLERANCE_MM} mm`,
        });
      }
      if (endErr > GEOMETRY_TOLERANCE_MM) {
        errors.push({
          file: fileLabel,
          message: `${item.id} path[${i}] (${pathDef.from}->${pathDef.to}): end drift ${endErr.toFixed(3)} mm > ${GEOMETRY_TOLERANCE_MM} mm`,
        });
      }
    }
    for (let s = 1; s < segs.length; s++) {
      const gap = distance(segmentEnd(segs[s - 1]), segmentStart(segs[s]));
      if (gap > GEOMETRY_TOLERANCE_MM) {
        errors.push({
          file: fileLabel,
          message: `${item.id} path[${i}]: segment gap ${gap.toFixed(3)} mm between segment ${s - 1} and ${s}`,
        });
      }
    }
    const computedLen = segs.reduce((sum, seg) => sum + segmentLength(seg), 0);
    if (Math.abs(pathDef.lengthMm - computedLen) > 0.25) {
      errors.push({
        file: fileLabel,
        message: `${item.id} path[${i}]: lengthMm ${pathDef.lengthMm} differs from segment sum ${computedLen.toFixed(3)} mm`,
      });
    }
  }
  if (item.geometry.states) {
    for (const st of item.geometry.states) {
      for (const pid of st.activePaths) {
        if (!pathIds.has(pid)) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNKNOWN_PATH_ID",
            message: `${item.id} state '${st.id}': unknown pathId '${pid}'`,
          });
        }
      }
    }
  }
}

const NON_BRANCHING_KINDS = new Set(["STRAIGHT", "CURVE", "BUFFER", "TURNTABLE", "TRANSFERTABLE"]);

export function checkTrackCatalog(
  doc: Record<string, unknown>,
  fileLabel: string,
  errors: ValidationIssue[],
  warnings?: ValidationIssue[],
  knownMakerIds?: Set<string>
): Set<string> {
  if (knownMakerIds && typeof doc.makerRef === "string" && !knownMakerIds.has(doc.makerRef)) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_UNRESOLVED_MAKER_REF",
      message: `${String(doc.id)}: unresolved makerRef '${doc.makerRef}'`,
    });
  }
  const sources = (doc.sources as Record<string, unknown> | undefined) ?? {};
  const items = doc.items as TrackItemDoc[];
  const ids = new Set<string>();
  const itemsById = new Map<string, TrackItemDoc>();
  const articles = new Set<string>();

  const buildHeightMm = typeof doc.buildHeightMm === "number" ? doc.buildHeightMm : undefined;
  const railCode = typeof doc.railCode === "number" ? doc.railCode : undefined;
  const railHeightMm = typeof doc.railHeightMm === "number" ? doc.railHeightMm : undefined;
  const railHeadWidthMm = typeof doc.railHeadWidthMm === "number" ? doc.railHeadWidthMm : undefined;
  const railFootWidthMm = typeof doc.railFootWidthMm === "number" ? doc.railFootWidthMm : undefined;
  const maxFlangeHeightMm = typeof doc.maxFlangeHeightMm === "number" ? doc.maxFlangeHeightMm : undefined;
  const ballast = doc.ballast as { widthMm?: number; topWidthMm?: number } | undefined;
  const sleeper = doc.sleeper as { lengthMm?: number; pitchMm?: number } | undefined;

  if (maxFlangeHeightMm !== undefined && railHeightMm !== undefined && maxFlangeHeightMm > railHeightMm) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_FLANGE_HEIGHT_EXCEEDS_RAIL",
      message: `${String(doc.id)}: maxFlangeHeightMm (${maxFlangeHeightMm}) > railHeightMm (${railHeightMm})`,
    });
  }

  if (railCode !== undefined && railHeightMm !== undefined) {
    const nominalMm = railCode * 0.0254;
    if (Math.abs(railHeightMm - nominalMm) > 0.3) {
      warnings?.push({
        file: fileLabel,
        severity: "warning",
        code: "W_RAIL_CODE_HEIGHT_MISMATCH",
        message: `${String(doc.id)}: railHeightMm (${railHeightMm}) differs from Code ${railCode} nominal height (${nominalMm.toFixed(2)} mm) by more than 0.3 mm`,
      });
    }
  }

  if (buildHeightMm !== undefined && railHeightMm !== undefined && buildHeightMm < railHeightMm) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_BUILD_HEIGHT_BELOW_RAIL",
      message: `${String(doc.id)}: buildHeightMm (${buildHeightMm}) < railHeightMm (${railHeightMm})`,
    });
  }
  if (ballast?.topWidthMm !== undefined && ballast.widthMm !== undefined && ballast.topWidthMm > ballast.widthMm) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_BALLAST_TOP_WIDER_THAN_BASE",
      message: `${String(doc.id)}: ballast.topWidthMm (${ballast.topWidthMm}) > ballast.widthMm (${ballast.widthMm})`,
    });
  }
  if (railHeadWidthMm !== undefined && railFootWidthMm !== undefined && railHeadWidthMm > railFootWidthMm) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_RAIL_HEAD_WIDER_THAN_FOOT",
      message: `${String(doc.id)}: railHeadWidthMm (${railHeadWidthMm}) > railFootWidthMm (${railFootWidthMm})`,
    });
  }
  if (sleeper?.lengthMm !== undefined && sleeper.pitchMm !== undefined && sleeper.lengthMm > sleeper.pitchMm) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_SLEEPER_LENGTH_EXCEEDS_PITCH",
      message: `${String(doc.id)}: sleeper.lengthMm (${sleeper.lengthMm}) > sleeper.pitchMm (${sleeper.pitchMm})`,
    });
  }

  for (const item of items) {
    const expectedId = `${String(doc.id)}:${item.article}`;
    if (item.id !== expectedId) {
      errors.push({ file: fileLabel, message: `${item.id}: expected id '${expectedId}'` });
    }
    if (ids.has(item.id)) {
      errors.push({ file: fileLabel, message: `Duplicate track item id '${item.id}'` });
    }
    ids.add(item.id);
    itemsById.set(item.id, item);
    if (articles.has(item.article)) {
      errors.push({ file: fileLabel, message: `Duplicate track article '${item.article}'` });
    }
    articles.add(item.article);
    if (item.src && !(item.src in sources)) {
      errors.push({ file: fileLabel, message: `${item.id}: unknown source key '${item.src}'` });
    }
    if (item.hand && item.kind && NON_BRANCHING_KINDS.has(item.kind)) {
      errors.push({
        file: fileLabel,
        message: `${item.id}: hand '${item.hand}' is not valid on track kind '${item.kind}'`,
      });
    }
    if (item.frogNumber !== undefined && item.kind && NON_BRANCHING_KINDS.has(item.kind)) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_FROG_NUMBER_ON_NON_BRANCHING",
        message: `${item.id}: frogNumber (${item.frogNumber}) is not valid on track kind '${item.kind}'`,
      });
    }
    if (item.sleeper) {
      const effLen = item.sleeper.lengthMm ?? sleeper?.lengthMm;
      const effPitch = item.sleeper.pitchMm ?? sleeper?.pitchMm;
      if (effLen !== undefined && effPitch !== undefined && effLen > effPitch) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_SLEEPER_LENGTH_EXCEEDS_PITCH",
          message: `${item.id}: sleeper.lengthMm (${effLen}) > sleeper.pitchMm (${effPitch})`,
        });
      }
    }
    if (item.kind === "TURNTABLE" && item.turntable) {
      const tt = item.turntable;
      if (tt.bridgeLengthMm > tt.pitDiameterMm + 1e-6) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_TURNTABLE_DIMENSIONS",
          message: `${item.id}: turntable.bridgeLengthMm (${tt.bridgeLengthMm}) > pitDiameterMm (${tt.pitDiameterMm})`,
        });
      }
      if (tt.pitDiameterMm > tt.outerDiameterMm + 1e-6) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_TURNTABLE_DIMENSIONS",
          message: `${item.id}: turntable.pitDiameterMm (${tt.pitDiameterMm}) > outerDiameterMm (${tt.outerDiameterMm})`,
        });
      }
    }
    if (item.kind === "TRANSFERTABLE") {
      const tf = item.transferTable;
      if (!tf) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_MISSING_TRANSFERTABLE_SPEC",
          message: `${item.id}: TRANSFERTABLE item requires transferTable spec`,
        });
      } else {
        if (tf.bridgeLengthMm > tf.outerLengthMm + 1e-6) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_TRANSFERTABLE_DIMENSIONS",
            message: `${item.id}: transferTable.bridgeLengthMm (${tf.bridgeLengthMm}) > outerLengthMm (${tf.outerLengthMm})`,
          });
        }
        if (tf.pitLengthMm > tf.outerLengthMm + 1e-6) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_TRANSFERTABLE_DIMENSIONS",
            message: `${item.id}: transferTable.pitLengthMm (${tf.pitLengthMm}) > outerLengthMm (${tf.outerLengthMm})`,
          });
        }
        if (tf.pitWidthMm > tf.outerWidthMm + 1e-6) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_TRANSFERTABLE_DIMENSIONS",
            message: `${item.id}: transferTable.pitWidthMm (${tf.pitWidthMm}) > outerWidthMm (${tf.outerWidthMm})`,
          });
        }
        if (tf.travelRangeMm > tf.pitWidthMm + 1e-6) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_TRANSFERTABLE_DIMENSIONS",
            message: `${item.id}: transferTable.travelRangeMm (${tf.travelRangeMm}) > pitWidthMm (${tf.pitWidthMm})`,
          });
        }
        if (tf.leftTracksYmm.length + tf.rightTracksYmm.length === 0) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_TRANSFERTABLE_NO_EXITS",
            message: `${item.id}: transferTable must declare at least one exit track in leftTracksYmm or rightTracksYmm`,
          });
        }
      }
    }
    checkTrackGeometry(
      item,
      fileLabel,
      errors,
      typeof doc.gaugeMm === "number" ? doc.gaugeMm : undefined
    );
  }
  for (const item of items) {
    if (item.mirrorRef) {
      const mirror = itemsById.get(item.mirrorRef);
      if (!mirror) {
        errors.push({
          file: fileLabel,
          message: `${item.id}: mirrorRef '${item.mirrorRef}' not found in catalog`,
        });
      } else if (mirror.mirrorRef && mirror.mirrorRef !== item.id) {
        errors.push({
          file: fileLabel,
          message: `${item.id}: asymmetric mirrorRef '${item.mirrorRef}' points to '${mirror.mirrorRef}'`,
        });
      }
    }
  }
  return ids;
}

export function checkRailwayCatalog(
  doc: Record<string, unknown>,
  fileLabel: string,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
  knownRailwayIds?: Set<string>
): Set<string> {
  const sources = (doc.sources as Record<string, unknown> | undefined) ?? {};
  const items = doc.railways as Array<{
    id: string;
    code: string;
    shortName: string;
    name: string;
    countries?: string[];
    founded?: number;
    dissolved?: number;
    parentRef?: string;
    predecessorRefs?: string[];
    successorRefs?: string[];
    src?: string;
  }>;
  const ids = new Set<string>();
  const codes = new Set<string>();
  const normShortByCountry = new Map<string, string>();
  const normShort = (s: string) =>
    s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

  for (const item of items) {
    const expectedId = `${String(doc.id)}:${item.code}`;
    if (item.id !== expectedId) {
      errors.push({ file: fileLabel, message: `${item.id}: expected id '${expectedId}'` });
    }
    if (ids.has(item.id)) {
      errors.push({ file: fileLabel, message: `Duplicate railway id '${item.id}'` });
    }
    ids.add(item.id);
    if (codes.has(item.code)) {
      errors.push({ file: fileLabel, message: `Duplicate railway code '${item.code}'` });
    }
    codes.add(item.code);
    if (item.src && !(item.src in sources)) {
      errors.push({ file: fileLabel, message: `${item.id}: unknown source key '${item.src}'` });
    }
    if (item.founded !== undefined && item.dissolved !== undefined && item.founded > item.dissolved) {
      errors.push({
        file: fileLabel,
        message: `${item.id}: founded (${item.founded}) > dissolved (${item.dissolved})`,
      });
    }
    const ns = normShort(item.shortName);
    if (ns) {
      const countryKeys = item.countries?.length ? item.countries : ["*"];
      for (const c of countryKeys) {
        const key = `${c}|${ns}`;
        const prev = normShortByCountry.get(key);
        if (prev && prev !== item.id) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_RAILWAY_SHORTNAME_COLLISION",
            message: `${item.id}: normalized shortName '${item.shortName}' collides with '${prev}' in country '${c}'`,
          });
        } else {
          normShortByCountry.set(key, item.id);
        }
      }
    }
  }

  const refSet = knownRailwayIds ?? ids;
  for (const item of items) {
    if (item.parentRef) {
      if (item.parentRef === item.id) {
        errors.push({ file: fileLabel, message: `${item.id}: parentRef cannot reference itself` });
      } else if (!refSet.has(item.parentRef)) {
        errors.push({ file: fileLabel, message: `${item.id}: unresolved parentRef '${item.parentRef}'` });
      }
    }
    for (const pred of item.predecessorRefs ?? []) {
      if (pred === item.id) {
        errors.push({ file: fileLabel, message: `${item.id}: predecessorRefs cannot reference itself` });
      } else if (!refSet.has(pred)) {
        errors.push({ file: fileLabel, message: `${item.id}: unresolved predecessorRef '${pred}'` });
      }
    }
    for (const succ of item.successorRefs ?? []) {
      if (succ === item.id) {
        errors.push({ file: fileLabel, message: `${item.id}: successorRefs cannot reference itself` });
      } else if (!refSet.has(succ)) {
        errors.push({ file: fileLabel, message: `${item.id}: unresolved successorRef '${succ}'` });
      }
    }
  }
  return ids;
}

export function checkManufacturerCatalog(
  doc: Record<string, unknown>,
  fileLabel: string,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
  knownMakerIds?: Set<string>
): Set<string> {
  const sources = (doc.sources as Record<string, unknown> | undefined) ?? {};
  const items = doc.manufacturers as Array<{
    id: string;
    code: string;
    shortName: string;
    name: string;
    founded?: number;
    dissolved?: number;
    parentRef?: string;
    predecessorRefs?: string[];
    successorRefs?: string[];
    src?: string;
  }>;
  const ids = new Set<string>();
  const codes = new Set<string>();
  const normShortMap = new Map<string, string>();
  const normShort = (s: string) =>
    s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

  for (const item of items) {
    const expectedId = `${String(doc.id)}:${item.code}`;
    if (item.id !== expectedId) {
      errors.push({ file: fileLabel, message: `${item.id}: expected id '${expectedId}'` });
    }
    if (ids.has(item.id)) {
      errors.push({ file: fileLabel, message: `Duplicate manufacturer id '${item.id}'` });
    }
    ids.add(item.id);
    if (codes.has(item.code)) {
      errors.push({ file: fileLabel, message: `Duplicate manufacturer code '${item.code}'` });
    }
    codes.add(item.code);
    if (item.src && !(item.src in sources)) {
      errors.push({ file: fileLabel, message: `${item.id}: unknown source key '${item.src}'` });
    }
    if (item.founded !== undefined && item.dissolved !== undefined && item.founded > item.dissolved) {
      errors.push({
        file: fileLabel,
        message: `${item.id}: founded (${item.founded}) > dissolved (${item.dissolved})`,
      });
    }
    const ns = normShort(item.shortName);
    if (ns) {
      const prev = normShortMap.get(ns);
      if (prev && prev !== item.id) {
        warnings.push({
          file: fileLabel,
          severity: "warning",
          code: "W_MANUFACTURER_SHORTNAME_COLLISION",
          message: `${item.id}: normalized shortName '${item.shortName}' collides with '${prev}'`,
        });
      } else {
        normShortMap.set(ns, item.id);
      }
    }
  }

  const refSet = knownMakerIds ?? ids;
  for (const item of items) {
    if (item.parentRef) {
      if (item.parentRef === item.id) {
        errors.push({ file: fileLabel, message: `${item.id}: parentRef cannot reference itself` });
      } else if (!refSet.has(item.parentRef)) {
        errors.push({ file: fileLabel, message: `${item.id}: unresolved parentRef '${item.parentRef}'` });
      }
    }
    for (const pred of item.predecessorRefs ?? []) {
      if (pred === item.id) {
        errors.push({ file: fileLabel, message: `${item.id}: predecessorRefs cannot reference itself` });
      } else if (!refSet.has(pred)) {
        errors.push({ file: fileLabel, message: `${item.id}: unresolved predecessorRef '${pred}'` });
      }
    }
    for (const succ of item.successorRefs ?? []) {
      if (succ === item.id) {
        errors.push({ file: fileLabel, message: `${item.id}: successorRefs cannot reference itself` });
      } else if (!refSet.has(succ)) {
        errors.push({ file: fileLabel, message: `${item.id}: unresolved successorRef '${succ}'` });
      }
    }
  }
  return ids;
}

export function checkPrototypeCatalog(
  doc: Record<string, unknown>,
  fileLabel: string,
  errors: ValidationIssue[],
  knownRailwayIds?: Set<string>
): Set<string> {
  const sources = (doc.sources as Record<string, unknown> | undefined) ?? {};
  const items = doc.prototypes as Array<{
    id: string;
    code: string;
    src?: string;
    railwayRefs?: string[];
    builtFrom?: number;
    builtTo?: number;
    appearance?: {
      bodyStyle?: string;
      windows?: Array<[number, number]>;
      louvres?: Array<[number, number]>;
      bogies?: Array<[number, number]>;
      steam?: {
        tenderStyle?: string;
        locoFraction?: number;
      };
    };
  }>;
  const ids = new Set<string>();
  const codes = new Set<string>();
  for (const item of items) {
    const expectedId = `${String(doc.id)}:${item.code}`;
    if (item.id !== expectedId) {
      errors.push({ file: fileLabel, message: `${item.id}: expected id '${expectedId}'` });
    }
    if (ids.has(item.id)) {
      errors.push({ file: fileLabel, message: `Duplicate prototype id '${item.id}'` });
    }
    ids.add(item.id);
    if (codes.has(item.code)) {
      errors.push({ file: fileLabel, message: `Duplicate prototype code '${item.code}'` });
    }
    codes.add(item.code);
    if (item.src && !(item.src in sources)) {
      errors.push({ file: fileLabel, message: `${item.id}: unknown source key '${item.src}'` });
    }
    if (item.builtFrom !== undefined && item.builtTo !== undefined && item.builtFrom > item.builtTo) {
      errors.push({
        file: fileLabel,
        message: `${item.id}: builtFrom (${item.builtFrom}) > builtTo (${item.builtTo})`,
      });
    }
    if (knownRailwayIds) {
      for (const rref of item.railwayRefs ?? []) {
        if (!knownRailwayIds.has(rref)) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNRESOLVED_RAILWAY_REF",
            message: `${item.id}: unresolved railwayRef '${rref}'`,
          });
        }
      }
    }
    if (item.appearance) {
      const app = item.appearance;
      for (const field of ["windows", "louvres", "bogies"] as const) {
        const spans = app[field];
        if (!spans) continue;
        spans.forEach((sp, idx) => {
          if (Array.isArray(sp) && sp.length === 2 && sp[0] >= sp[1]) {
            errors.push({
              file: fileLabel,
              message: `${item.id}.appearance.${field}[${idx}]: span start (${sp[0]}) must be < end (${sp[1]})`,
            });
          }
        });
      }
      if (
        app.bodyStyle === "STEAM_TENDER" &&
        app.steam?.locoFraction !== undefined &&
        app.steam.locoFraction >= 1
      ) {
        errors.push({
          file: fileLabel,
          message: `${item.id}.appearance.steam.locoFraction must be < 1 for STEAM_TENDER`,
        });
      }
      if (
        app.bodyStyle === "STEAM_TANK" &&
        app.steam?.tenderStyle !== undefined &&
        app.steam.tenderStyle !== "NONE"
      ) {
        errors.push({
          file: fileLabel,
          message: `${item.id}.appearance.steam.tenderStyle must be 'NONE' for STEAM_TANK`,
        });
      }
    }
  }
  return ids;
}

export function checkVehicleCatalog(
  doc: Record<string, unknown>,
  fileLabel: string,
  errors: ValidationIssue[],
  knownPrototypeIds?: Set<string>,
  knownRailwayIds?: Set<string>,
  knownMakerIds?: Set<string>,
  knownPrototypeLengths?: Map<string, number>
): Set<string> {
  if (knownMakerIds && typeof doc.makerRef === "string" && !knownMakerIds.has(doc.makerRef)) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_UNRESOLVED_MAKER_REF",
      message: `${String(doc.id)}: unresolved makerRef '${doc.makerRef}'`,
    });
  }
  const sources = doc.sources as Record<string, unknown>;
  const articles = doc.articles as Array<{
    id: string;
    article: string;
    src: string;
    prototypeRef?: string;
    railwayRefs?: string[];
    setLengthMm?: number;
    extensions?: Record<string, unknown>;
    units?: Array<{ id?: string; prototypeRef?: string; railwayRefs?: string[]; lengthMm?: number }>;
  }>;
  const ids = new Set<string>();
  const artNos = new Set<string>();
  for (const art of articles) {
    const expectedId = `${String(doc.id)}:${art.article}`;
    if (art.id !== expectedId) {
      errors.push({ file: fileLabel, message: `${art.id}: expected id '${expectedId}'` });
    }
    if (ids.has(art.id)) {
      errors.push({ file: fileLabel, message: `Duplicate vehicle id '${art.id}'` });
    }
    ids.add(art.id);
    if (artNos.has(art.article)) {
      errors.push({ file: fileLabel, message: `Duplicate vehicle article '${art.article}'` });
    }
    artNos.add(art.article);
    if (!(art.src in sources)) {
      errors.push({ file: fileLabel, message: `${art.id}: unknown src '${art.src}'` });
    }
    const unitCount = Array.isArray(art.units) ? art.units.length : 0;
    if (unitCount === 0) {
      if (art.setLengthMm === undefined) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_MISSING_LENGTH",
          message: `${art.id}: missing both units[] and setLengthMm`,
        });
      }
    } else {
      const seenUnitIds = new Set<string>();
      for (let i = 0; i < art.units!.length; i++) {
        const u = art.units![i];
        if (u.id) {
          if (seenUnitIds.has(u.id)) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_DUPLICATE_UNIT_ID",
              message: `${art.id}.units[${i}]: duplicate unit id '${u.id}'`,
            });
          }
          seenUnitIds.add(u.id);
        }
        if (u.lengthMm === undefined && art.setLengthMm === undefined) {
          const ref = u.prototypeRef ?? art.prototypeRef;
          const hasProtoLength = Boolean(ref && knownPrototypeLengths?.has(ref));
          const lengthNotPublished = art.extensions?.lengthNotPublished === true;
          if (!hasProtoLength && !lengthNotPublished) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_MISSING_LENGTH",
              message: `${art.id}.units[${i}]: lengthMm is required when article has no setLengthMm`,
            });
          }
        }
      }
    }
    if (knownPrototypeIds) {
      if (art.prototypeRef && !knownPrototypeIds.has(art.prototypeRef)) {
        errors.push({
          file: fileLabel,
          message: `${art.id}: unresolved prototypeRef '${art.prototypeRef}'`,
        });
      }
      (art.units ?? []).forEach((u, idx) => {
        if (u.prototypeRef && !knownPrototypeIds.has(u.prototypeRef)) {
          errors.push({
            file: fileLabel,
            message: `${art.id}.units[${idx}]: unresolved prototypeRef '${u.prototypeRef}'`,
          });
        }
      });
    }
    if (knownRailwayIds) {
      for (const rref of art.railwayRefs ?? []) {
        if (!knownRailwayIds.has(rref)) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNRESOLVED_RAILWAY_REF",
            message: `${art.id}: unresolved railwayRef '${rref}'`,
          });
        }
      }
      (art.units ?? []).forEach((u, idx) => {
        for (const rref of u.railwayRefs ?? []) {
          if (!knownRailwayIds.has(rref)) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_UNRESOLVED_RAILWAY_REF",
              message: `${art.id}.units[${idx}]: unresolved railwayRef '${rref}'`,
            });
          }
        }
      });
    }
  }
  return ids;
}

export type SignalSystemRegistry = Map<string, Map<string, Set<string>>>;

export function checkDigitalCatalog(
  doc: Record<string, unknown>,
  fileLabel: string,
  errors: ValidationIssue[],
  knownSignalSystems?: SignalSystemRegistry,
  knownDecoderIds?: Set<string>,
  knownTrackSystemIds?: Set<string>,
  knownRailwayIds?: Set<string>,
  knownMakerIds?: Set<string>,
  knownMakerCv8?: Map<string, number>
): void {
  if (knownMakerIds && typeof doc.makerRef === "string" && !knownMakerIds.has(doc.makerRef)) {
    errors.push({
      file: fileLabel,
      severity: "error",
      code: "E_UNRESOLVED_MAKER_REF",
      message: `${String(doc.id)}: unresolved makerRef '${doc.makerRef}'`,
    });
  }
  const sources = (doc.sources as Record<string, unknown> | undefined) ?? {};
  const items = doc.items as Array<{
    type?: string;
    id: string;
    src?: string;
    makerRef?: string;
    nmraManufacturerId?: number;
    cvs?: Array<{ cv?: number; defaultValue?: number }>;
    railwayRefs?: string[];
    voltageRangeV?: { min: number; max: number };
    signalSystemRef?: string;
    signalTypeCode?: string;
    supportedAspects?: string[];
    recommendedDecoderRef?: string;
    compatibleTrackSystems?: string[];
  }>;
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) {
      errors.push({ file: fileLabel, message: `Duplicate digital item id '${item.id}'` });
    }
    ids.add(item.id);
    if (item.src && !(item.src in sources)) {
      errors.push({ file: fileLabel, message: `${item.id}: unknown source key '${item.src}'` });
    }
    if (knownMakerIds && item.makerRef && !knownMakerIds.has(item.makerRef)) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_UNRESOLVED_MAKER_REF",
        message: `${item.id}: unresolved makerRef '${item.makerRef}'`,
      });
    }
    const effectiveMakerRef = item.makerRef ?? (typeof doc.makerRef === "string" ? doc.makerRef : undefined);
    if (knownMakerCv8 && effectiveMakerRef && knownMakerCv8.has(effectiveMakerRef)) {
      const expected = knownMakerCv8.get(effectiveMakerRef)!;
      if (typeof item.nmraManufacturerId === "number" && item.nmraManufacturerId !== expected) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_CV8_MISMATCH",
          message: `${item.id}: nmraManufacturerId ${item.nmraManufacturerId} does not match ${effectiveMakerRef} (${expected})`,
        });
      }
      for (const cvEntry of item.cvs ?? []) {
        if (cvEntry.cv === 8 && typeof cvEntry.defaultValue === "number" && cvEntry.defaultValue !== expected) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_CV8_MISMATCH",
            message: `${item.id}: CV 8 defaultValue ${cvEntry.defaultValue} does not match ${effectiveMakerRef} (${expected})`,
          });
        }
      }
    }
    if (item.type === "signal-system" && knownRailwayIds) {
      for (const rref of item.railwayRefs ?? []) {
        if (!knownRailwayIds.has(rref)) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNRESOLVED_RAILWAY_REF",
            message: `${item.id}: unresolved railwayRef '${rref}'`,
          });
        }
      }
    }
    if (item.type === "booster" && item.voltageRangeV) {
      if (item.voltageRangeV.min > item.voltageRangeV.max) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_INVALID_VOLTAGE_RANGE",
          message: `${item.id}: voltageRangeV.min (${item.voltageRangeV.min}) must be <= max (${item.voltageRangeV.max})`,
        });
      }
    }
    if (
      (item.type === "signal-hardware" || item.type === "turnout-drive") &&
      item.recommendedDecoderRef &&
      knownDecoderIds
    ) {
      if (!knownDecoderIds.has(item.recommendedDecoderRef)) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_UNKNOWN_DECODER_REF",
          message: `${item.id}: unresolved recommendedDecoderRef '${item.recommendedDecoderRef}'`,
        });
      }
    }
    if (item.type === "turnout-drive" && item.compatibleTrackSystems && knownTrackSystemIds) {
      for (const sysId of item.compatibleTrackSystems) {
        if (!knownTrackSystemIds.has(sysId)) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNKNOWN_TRACK_SYSTEM_REF",
            message: `${item.id}: unresolved compatibleTrackSystems entry '${sysId}'`,
          });
        }
      }
    }
    if (item.type === "signal-hardware" && knownSignalSystems) {
      const sysRef = item.signalSystemRef;
      const typeCode = item.signalTypeCode;
      const typeMap = sysRef ? knownSignalSystems.get(sysRef) : undefined;
      if (!typeMap) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_UNKNOWN_SIGNAL_SYSTEM",
          message: `${item.id}: unresolved signalSystemRef '${sysRef}'`,
        });
      } else {
        const aspectSet = typeCode ? typeMap.get(typeCode) : undefined;
        if (!aspectSet) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNKNOWN_SIGNAL_TYPE",
            message: `${item.id}: unknown signalTypeCode '${typeCode}' in signal system '${sysRef}'`,
          });
        } else {
          for (const asp of item.supportedAspects ?? []) {
            if (!aspectSet.has(asp)) {
              errors.push({
                file: fileLabel,
                severity: "error",
                code: "E_UNKNOWN_SIGNAL_ASPECT",
                message: `${item.id}: unknown aspect '${asp}' for signal type '${typeCode}' in '${sysRef}'`,
              });
            }
          }
        }
      }
    }
  }
}

function transformPortToWorld(
  port: Vec2,
  pose?: { x: number; y: number; headingDeg: number }
): Vec2 {
  if (!pose) return { x: port.x, y: port.y };
  const rad = (pose.headingDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: pose.x + port.x * c - port.y * s,
    y: pose.y + port.x * s + port.y * c,
  };
}

export function checkLayout(
  doc: Record<string, unknown>,
  fileLabel: string,
  knownTrackIds: Set<string>,
  errors: ValidationIssue[],
  knownVehicleIds?: Set<string>,
  knownTrackItems?: Map<string, TrackItemDoc>,
  knownCatalogRevisions?: Map<string, string>,
  warnings?: ValidationIssue[],
  catalogChecksums?: Map<string, string>,
  loadedCatalogIds?: Set<string>,
  knownVehicleArticles?: Map<string, { gaugeMm?: number; catalogGaugeMm?: number; units?: Array<{ id?: string; gaugeMm?: number }> }>,
  trackCatalogMeta?: Map<string, TrackCatalogMeta>,
  compatibilityPairs?: Map<string, CompatibilityPairInfo>
): void {
  const customTracks = (doc.customTracks as TrackItemDoc[] | undefined) ?? [];
  const localTrackIds = new Set<string>(knownTrackIds);
  const localTrackItems = new Map<string, TrackItemDoc>(knownTrackItems ?? []);
  const docGaugeMm = typeof doc.gaugeMm === "number" ? doc.gaugeMm : undefined;
  const docScale = typeof doc.scale === "string" ? doc.scale : undefined;
  const docPowerSystem = typeof doc.powerSystem === "string" ? doc.powerSystem : undefined;
  for (const ct of customTracks) {
    localTrackIds.add(ct.id);
    localTrackItems.set(ct.id, ct);
    checkTrackGeometry(ct, fileLabel, errors, docGaugeMm);
  }

  const resolveTrackMeta = (
    trackRef: string,
    portId?: string
  ): { catalogId?: string; gaugeMm?: number; scale?: string; powerSystem?: string } => {
    const item = localTrackItems.get(trackRef);
    const portDef = portId ? item?.geometry.ports.find((p) => p.id === portId) : undefined;
    const catId = trackRefCatalogId(trackRef);
    if (catId) {
      const meta = trackCatalogMeta?.get(catId);
      const gaugeMm = portDef?.gaugeMm ?? item?.gaugeMm ?? meta?.gaugeMm;
      const powerSystem = portDef?.powerSystem ?? item?.powerSystem ?? meta?.powerSystem;
      if (meta || item) {
        return {
          catalogId: meta?.id,
          gaugeMm,
          scale: meta?.scale,
          powerSystem,
        };
      }
      return {};
    }
    if (trackRef.startsWith("custom:")) {
      return {
        gaugeMm: portDef?.gaugeMm ?? item?.gaugeMm ?? docGaugeMm,
        scale: docScale,
        powerSystem: portDef?.powerSystem ?? item?.powerSystem ?? docPowerSystem,
      };
    }
    return {};
  };

  const resolveSupportedGauges = (trackRef: string, pathId?: string): number[] => {
    const item = localTrackItems.get(trackRef);
    const base = resolveTrackMeta(trackRef).gaugeMm;
    if (pathId && item) {
      const pdef = item.geometry.paths.find((p) => p.id === pathId);
      if (pdef) {
        const pg = pdef.gaugeMm ?? item.gaugeMm ?? base;
        return pg !== undefined ? [pg] : [];
      }
    }
    if (item?.multiGauge?.gaugesMm && item.multiGauge.gaugesMm.length > 0) {
      return item.multiGauge.gaugesMm;
    }
    if (item) {
      const fromPorts: number[] = [];
      for (const p of item.geometry.ports) {
        const pg = p.gaugeMm ?? item.gaugeMm ?? base;
        if (pg !== undefined && !fromPorts.some((g) => Math.abs(g - pg) <= GAUGE_TOLERANCE_MM)) {
          fromPorts.push(pg);
        }
      }
      if (fromPorts.length > 0) return fromPorts;
    }
    return base !== undefined ? [base] : [];
  };

  // Validate profiles.required / profiles.optional consistency
  const profiles = doc.profiles as { required?: string[]; optional?: string[] } | undefined;
  if (profiles) {
    const req = new Set(profiles.required ?? []);
    const allDeclared = new Set([...req, ...(profiles.optional ?? [])]);
    if (!req.has("topology")) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_MISSING_TOPOLOGY_PROFILE",
        message: "profiles.required must include 'topology'",
      });
    }
    const sectionProfileMap: Array<[string, string]> = [
      ["digital", "digital"],
      ["trains", "rolling-stock"],
      ["scenery", "scenery"],
    ];
    for (const [sec, prof] of sectionProfileMap) {
      if (doc[sec] !== undefined && !allDeclared.has(prof)) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_UNDECLARED_PROFILE",
          message: `section '${sec}' is populated but profile '${prof}' is not declared in profiles.required or profiles.optional`,
        });
      }
    }
  }

  // Validate catalogRefs uniqueness, revision match, sha256 match, and unverifiable references
  const catalogRefs = (doc.catalogRefs as Array<{ id: string; revision?: string; sha256?: string }> | undefined) ?? [];
  const seenCatalogRefs = new Set<string>();
  for (let i = 0; i < catalogRefs.length; i++) {
    const cr = catalogRefs[i];
    if (seenCatalogRefs.has(cr.id)) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_DUPLICATE_CATALOG_REF",
        message: `catalogRefs[${i}]: duplicate catalog id '${cr.id}'`,
      });
    }
    seenCatalogRefs.add(cr.id);
    if (loadedCatalogIds && !loadedCatalogIds.has(cr.id)) {
      warnings?.push({
        file: fileLabel,
        severity: "warning",
        code: "W_UNVERIFIED_CATALOG_REF",
        message: `catalogRefs['${cr.id}']: catalog is not loaded; reference cannot be verified`,
      });
      continue;
    }
    let checkedBinding = false;
    if (cr.revision) {
      if (knownCatalogRevisions?.has(cr.id)) {
        checkedBinding = true;
        const actualRev = knownCatalogRevisions.get(cr.id)!;
        if (actualRev !== cr.revision) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_CATALOG_REVISION_MISMATCH",
            message: `catalogRefs['${cr.id}']: pinned revision '${cr.revision}' does not match loaded revision '${actualRev}'`,
          });
        }
      } else if (knownCatalogRevisions) {
        warnings?.push({
          file: fileLabel,
          severity: "warning",
          code: "W_UNVERIFIED_CATALOG_REF",
          message: `catalogRefs['${cr.id}']: loaded catalog has no revision to compare against pinned '${cr.revision}'`,
        });
      }
    }
    if (cr.sha256) {
      if (catalogChecksums?.has(cr.id)) {
        checkedBinding = true;
        const actualSha = catalogChecksums.get(cr.id)!.toLowerCase();
        if (actualSha !== cr.sha256.toLowerCase()) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_CATALOG_SHA256_MISMATCH",
            message: `catalogRefs['${cr.id}']: pinned sha256 '${cr.sha256}' does not match loaded checksum '${actualSha}'`,
          });
        }
      } else if (catalogChecksums) {
        warnings?.push({
          file: fileLabel,
          severity: "warning",
          code: "W_UNVERIFIED_CATALOG_REF",
          message: `catalogRefs['${cr.id}']: no checksum available for loaded catalog`,
        });
      }
    }
    if (!checkedBinding && !cr.revision && !cr.sha256 && warnings) {
      warnings.push({
        file: fileLabel,
        severity: "warning",
        code: "W_UNVERIFIED_CATALOG_REF",
        message: `catalogRefs['${cr.id}']: unpinned catalog reference (neither revision nor sha256 specified)`,
      });
    }
  }

  const levels = (doc.levels as Array<{ id?: string }> | undefined) ?? [];
  const levelIds = new Set<string>();
  for (const lvl of levels) {
    if (lvl.id) levelIds.add(lvl.id);
  }
  const tracks = doc.tracks as Array<{
    id: string;
    guid?: string;
    levelId?: string;
    trackRef: string;
    pose?: { x: number; y: number; headingDeg: number };
    portHeightsMm?: Record<string, number>;
    segments?: Segment[];
    pathSegments?: Record<string, Segment[]>;
  }>;
  const declaredGauges =
    docGaugeMm !== undefined
      ? [docGaugeMm, ...((doc.additionalGaugesMm as number[] | undefined) ?? [])]
      : [];
  const placedMap = new Map<string, (typeof tracks)[number]>();
  const effectiveMap = new Map<string, EffectivePlacedGeometry>();
  const placedIds = new Set<string>();
  const seenGuids = new Set<string>();
  for (const t of tracks) {
    if (placedIds.has(t.id)) {
      errors.push({ file: fileLabel, code: "E_DUPLICATE_TRACK_ID", message: `Duplicate placed track id '${t.id}'` });
    }
    placedIds.add(t.id);
    placedMap.set(t.id, t);
    if (t.guid) {
      if (seenGuids.has(t.guid)) {
        errors.push({ file: fileLabel, message: `track '${t.id}': duplicate guid '${t.guid}'` });
      }
      seenGuids.add(t.guid);
    }
    if (t.levelId && !levelIds.has(t.levelId)) {
      errors.push({ file: fileLabel, message: `track '${t.id}': unknown levelId '${t.levelId}'` });
    }
    if (!localTrackIds.has(t.trackRef)) {
      errors.push({ file: fileLabel, message: `track '${t.id}': unresolved trackRef '${t.trackRef}'` });
    }
    const eff = resolvePlacedTrackGeometry(t, localTrackItems.get(t.trackRef));
    if (eff.error) {
      errors.push({ file: fileLabel, severity: "error", code: eff.error.code, message: eff.error.message });
    }
    effectiveMap.set(t.id, eff);
    const placedItem = localTrackItems.get(t.trackRef);
    if (placedItem && t.portHeightsMm) {
      const byJoint = new Map<string, PortDef[]>();
      for (const p of placedItem.geometry.ports) {
        if (!p.jointId) continue;
        const list = byJoint.get(p.jointId) ?? [];
        list.push(p);
        byJoint.set(p.jointId, list);
      }
      for (const [jid, grp] of byJoint.entries()) {
        for (let i = 0; i < grp.length; i++) {
          const hi = t.portHeightsMm[grp[i].id];
          if (hi === undefined) continue;
          for (let j = i + 1; j < grp.length; j++) {
            const hj = t.portHeightsMm[grp[j].id];
            if (hj !== undefined && Math.abs(hi - hj) > 0.5) {
              errors.push({
                file: fileLabel,
                severity: "error",
                code: "E_JOINT_HEIGHT_MISMATCH",
                message: `track '${t.id}' joint '${jid}': height mismatch ${hi} mm vs ${hj} mm between ports '${grp[i].id}' and '${grp[j].id}'`,
              });
            }
          }
        }
      }
    }
    if (warnings && declaredGauges.length > 0) {
      for (const g of resolveSupportedGauges(t.trackRef)) {
        if (!declaredGauges.some((dg) => Math.abs(dg - g) <= GAUGE_TOLERANCE_MM)) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_LAYOUT_UNDECLARED_GAUGE",
            message: `track '${t.id}' (${t.trackRef}): gauge ${g} mm is not declared in layout gaugeMm or additionalGaugesMm`,
          });
        }
      }
    }
  }
  const checkEnd = (ctx: string, end: { trackId: string; port: string }) => {
    if (end.trackId.startsWith("#")) return;
    const placed = placedMap.get(end.trackId);
    if (!placed) {
      errors.push({ file: fileLabel, code: "E_UNKNOWN_TRACK", message: `${ctx}: unknown trackId '${end.trackId}'` });
      return;
    }
    const eff = effectiveMap.get(end.trackId);
    if (eff && eff.ports.size > 0 && !eff.ports.has(end.port)) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_UNKNOWN_PORT",
        message: `${ctx}: unknown port '${end.port}' on track '${end.trackId}' (${placed.trackRef})`,
      });
    }
  };
  const conns = (doc.connections as Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string } }> | undefined) ?? [];
  const usedPorts = new Map<string, number>();
  const portPartner = new Map<string, { trackId: string; port: string }>();
  for (let i = 0; i < conns.length; i++) {
    const conn = conns[i];
    if (!conn.a.trackId.startsWith("#") && !conn.b.trackId.startsWith("#")) {
      portPartner.set(`${conn.a.trackId}:${conn.a.port}`, conn.b);
      portPartner.set(`${conn.b.trackId}:${conn.b.port}`, conn.a);
    }
    checkEnd(`connections[${i}].a`, conn.a);
    checkEnd(`connections[${i}].b`, conn.b);
    for (const end of [conn.a, conn.b]) {
      if (end.trackId.startsWith("#")) continue;
      const pk = `${end.trackId}:${end.port}`;
      if (usedPorts.has(pk)) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_PORT_REUSED",
          message: `connections[${i}]: port '${pk}' already used in connections[${usedPorts.get(pk)}]`,
        });
      } else {
        usedPorts.set(pk, i);
      }
    }
    const ta = placedMap.get(conn.a.trackId);
    const tb = placedMap.get(conn.b.trackId);
    if (ta && tb) {
      const ha = ta.portHeightsMm?.[conn.a.port];
      const hb = tb.portHeightsMm?.[conn.b.port];
      if (ha !== undefined && hb !== undefined && Math.abs(ha - hb) > 0.5) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_PORT_HEIGHT_MISMATCH",
          message: `connections[${i}]: height mismatch ${ha} mm vs ${hb} mm between ${conn.a.trackId}.${conn.a.port} and ${conn.b.trackId}.${conn.b.port}`,
        });
      }
      if (warnings && ta.pose && tb.pose) {
        const wa = effectiveMap.get(ta.id)?.ports.get(conn.a.port);
        const wb = effectiveMap.get(tb.id)?.ports.get(conn.b.port);
        if (wa && wb) {
          const drift = distance(wa, wb);
          if (drift > 1.5) {
            warnings.push({
              file: fileLabel,
              severity: "warning",
              code: "W_PORT_POSITION_DRIFT",
              message: `connections[${i}]: world port drift ${drift.toFixed(2)} mm > 1.5 mm between ${conn.a.trackId}.${conn.a.port} and ${conn.b.trackId}.${conn.b.port}`,
            });
          }
          const tangentDiff = shortestAngleDiffDeg(wa.headingDeg, wb.headingDeg + 180);
          if (tangentDiff > 5.0) {
            warnings.push({
              file: fileLabel,
              severity: "warning",
              code: "W_PORT_TANGENT_DRIFT",
              message: `connections[${i}]: tangent mismatch ${tangentDiff.toFixed(2)}° > 5.0° between ${conn.a.trackId}.${conn.a.port} and ${conn.b.trackId}.${conn.b.port}`,
            });
          }
        }
      }
      const infoA = resolveTrackMeta(ta.trackRef, conn.a.port);
      const infoB = resolveTrackMeta(tb.trackRef, conn.b.port);
      const gaugesKnown = infoA.gaugeMm !== undefined && infoB.gaugeMm !== undefined;
      const gaugeDiff = gaugesKnown ? Math.abs(infoA.gaugeMm! - infoB.gaugeMm!) : 0;
      if (gaugesKnown && gaugeDiff > GAUGE_TOLERANCE_MM) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_CONNECTION_GAUGE_MISMATCH",
          message: `connections[${i}]: gauge mismatch ${infoA.gaugeMm} mm vs ${infoB.gaugeMm} mm between ${conn.a.trackId}.${conn.a.port} (${ta.trackRef}) and ${conn.b.trackId}.${conn.b.port} (${tb.trackRef})`,
        });
      }
      if (warnings) {
        if (infoA.catalogId && infoB.catalogId && infoA.catalogId !== infoB.catalogId) {
          const sharedGauge = gaugesKnown && gaugeDiff <= GAUGE_TOLERANCE_MM ? infoA.gaugeMm : undefined;
          const metaA = trackCatalogMeta?.get(infoA.catalogId);
          const metaB = trackCatalogMeta?.get(infoB.catalogId);
          const resolvedCompat =
            metaA && metaB
              ? resolveTrackCompatibility(metaA, metaB, compatibilityPairs, sharedGauge)
              : lookupCompatibilityOverride(compatibilityPairs, infoA.catalogId, infoB.catalogId, sharedGauge);
          if (resolvedCompat?.compatibility === "INCOMPATIBLE") {
            const reasonsText =
              resolvedCompat.reasons && resolvedCompat.reasons.length > 0
                ? ` (${resolvedCompat.reasons.join(", ")})`
                : "";
            warnings.push({
              file: fileLabel,
              severity: "warning",
              code: "W_CONNECTION_INCOMPATIBLE_SYSTEMS",
              message: `connections[${i}]: track systems '${infoA.catalogId}' and '${infoB.catalogId}' are marked INCOMPATIBLE${reasonsText}`,
            });
          }
        }
        if (infoA.powerSystem !== undefined && infoB.powerSystem !== undefined && infoA.powerSystem !== infoB.powerSystem) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_CONNECTION_POWER_SYSTEM_MISMATCH",
            message: `connections[${i}]: powerSystem mismatch ${infoA.powerSystem} vs ${infoB.powerSystem} between ${conn.a.trackId}.${conn.a.port} (${ta.trackRef}) and ${conn.b.trackId}.${conn.b.port} (${tb.trackRef})`,
          });
        }
        if (
          gaugesKnown &&
          gaugeDiff <= GAUGE_TOLERANCE_MM &&
          infoA.scale !== undefined &&
          infoB.scale !== undefined &&
          canonicalScale(infoA.scale) !== canonicalScale(infoB.scale)
        ) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_CONNECTION_SCALE_MISMATCH",
            message: `connections[${i}]: scale mismatch ${infoA.scale} vs ${infoB.scale} at shared gauge ${infoA.gaugeMm} mm between ${conn.a.trackId}.${conn.a.port} (${ta.trackRef}) and ${conn.b.trackId}.${conn.b.port} (${tb.trackRef})`,
          });
        }
      }
    }
  }
  if (warnings) {
    const checkedJointPairs = new Set<string>();
    const getJointGroup = (trackRef: string, portId: string): { jid?: string; ports: PortDef[] } => {
      const item = localTrackItems.get(trackRef);
      const pd = item?.geometry.ports.find((p) => p.id === portId);
      if (!item || !pd) return { ports: [] };
      if (!pd.jointId) return { ports: [pd] };
      return { jid: pd.jointId, ports: item.geometry.ports.filter((p) => p.jointId === pd.jointId) };
    };
    const checkSide = (
      srcTrack: { id: string; trackRef: string },
      srcGroup: PortDef[],
      dstTrack: { id: string; trackRef: string },
      dstGroup: PortDef[]
    ) => {
      const dstPortIds = new Set(dstGroup.map((p) => p.id));
      for (const sp of srcGroup) {
        const partner = portPartner.get(`${srcTrack.id}:${sp.id}`);
        if (partner && partner.trackId === dstTrack.id && dstPortIds.has(partner.port)) continue;
        const sg = resolveTrackMeta(srcTrack.trackRef, sp.id).gaugeMm;
        const dstHasMatchingGauge =
          sg !== undefined &&
          dstGroup.some((dp) => {
            const dg = resolveTrackMeta(dstTrack.trackRef, dp.id).gaugeMm;
            return dg !== undefined && Math.abs(dg - sg) <= GAUGE_TOLERANCE_MM;
          });
        if (dstHasMatchingGauge) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_INCOMPLETE_MULTIGAUGE_JOINT",
            message: `joint between '${srcTrack.id}' and '${dstTrack.id}': port '${srcTrack.id}.${sp.id}' (${sg} mm) is not connected to its matching gauge on '${dstTrack.id}'`,
          });
        } else if (!partner) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_UNTERMINATED_GAUGE_AT_JOINT",
            message: `joint between '${srcTrack.id}' and '${dstTrack.id}': port '${srcTrack.id}.${sp.id}' (${sg ?? "?"} mm) terminates without a counterpart on '${dstTrack.id}'`,
          });
        }
      }
    };
    for (const conn of conns) {
      const ta = placedMap.get(conn.a.trackId);
      const tb = placedMap.get(conn.b.trackId);
      if (!ta || !tb) continue;
      const ga = getJointGroup(ta.trackRef, conn.a.port);
      const gb = getJointGroup(tb.trackRef, conn.b.port);
      if (ga.ports.length <= 1 && gb.ports.length <= 1) continue;
      const keyA = `${ta.id}#${ga.jid ?? conn.a.port}`;
      const keyB = `${tb.id}#${gb.jid ?? conn.b.port}`;
      const pairKey = [keyA, keyB].sort().join("|");
      if (checkedJointPairs.has(pairKey)) continue;
      checkedJointPairs.add(pairKey);
      checkSide(ta, ga.ports, tb, gb.ports);
      checkSide(tb, gb.ports, ta, ga.ports);
    }
  }
  const heightPoints = (doc.heightPoints as Array<{ trackId: string; pathId?: string; offsetMm?: number; heightMm: number }> | undefined) ?? [];
  for (let i = 0; i < heightPoints.length; i++) {
    const hp = heightPoints[i];
    const placed = placedMap.get(hp.trackId);
    if (!placed) {
      errors.push({ file: fileLabel, message: `heightPoints[${i}]: unknown trackId '${hp.trackId}'` });
      continue;
    }
    const eff = effectiveMap.get(hp.trackId);
    if (eff && eff.paths.length > 0) {
      if (hp.pathId !== undefined) {
        const pathObj = eff.paths.find((p) => p.id === hp.pathId);
        if (!pathObj) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNKNOWN_PATH_ID",
            message: `heightPoints[${i}]: unknown pathId '${hp.pathId}' on track '${hp.trackId}'`,
          });
        } else if (hp.offsetMm !== undefined && hp.offsetMm > pathObj.lengthMm + 0.5) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_OFFSET_OUT_OF_RANGE",
            message: `heightPoints[${i}]: offsetMm ${hp.offsetMm} exceeds path '${hp.pathId}' length ${pathObj.lengthMm.toFixed(2)} mm`,
          });
        }
      } else if (hp.offsetMm !== undefined) {
        if (eff.paths.length === 1) {
          const pathObj = eff.paths[0];
          if (hp.offsetMm > pathObj.lengthMm + 0.5) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_OFFSET_OUT_OF_RANGE",
              message: `heightPoints[${i}]: offsetMm ${hp.offsetMm} exceeds track '${hp.trackId}' length ${pathObj.lengthMm.toFixed(2)} mm`,
            });
          }
        } else {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_AMBIGUOUS_PATH_ID",
            message: `heightPoints[${i}]: pathId is required when track '${hp.trackId}' has multiple paths (${eff.paths.length})`,
          });
        }
      }
    }
  }
  const groups = (doc.groups as Array<{ id: string; trackIds: string[] }> | undefined) ?? [];
  const groupIds = new Set<string>();
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (groupIds.has(g.id)) {
      errors.push({ file: fileLabel, message: `groups[${i}]: duplicate group id '${g.id}'` });
    }
    groupIds.add(g.id);
    for (let j = 0; j < g.trackIds.length; j++) {
      const tid = g.trackIds[j];
      if (!placedIds.has(tid)) {
        errors.push({
          file: fileLabel,
          message: `groups['${g.id}'].trackIds[${j}]: unknown trackId '${tid}'`,
        });
      }
    }
  }
  const checkTrackLocation = (
    ctx: string,
    loc: { trackId: string; port?: string; pathId?: string; offsetMm?: number; direction?: string }
  ) => {
    const placed = placedMap.get(loc.trackId);
    if (!placed) {
      errors.push({ file: fileLabel, message: `${ctx}: unknown trackId '${loc.trackId}'` });
      return;
    }
    if (loc.port !== undefined) {
      checkEnd(ctx, { trackId: loc.trackId, port: loc.port });
      return;
    }
    if (loc.offsetMm === undefined) {
      errors.push({ file: fileLabel, message: `${ctx}: either port or offsetMm is required` });
      return;
    }
    const eff = effectiveMap.get(loc.trackId);
    if (eff && eff.paths.length > 0) {
      if (loc.pathId !== undefined) {
        const pathObj = eff.paths.find((p) => p.id === loc.pathId);
        if (!pathObj) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNKNOWN_PATH_ID",
            message: `${ctx}: unknown pathId '${loc.pathId}' on track '${loc.trackId}'`,
          });
        } else if (loc.offsetMm > pathObj.lengthMm + 0.5) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_OFFSET_OUT_OF_RANGE",
            message: `${ctx}: offsetMm (${loc.offsetMm}) exceeds path '${loc.pathId}' length ${pathObj.lengthMm.toFixed(2)} mm`,
          });
        }
      } else if (eff.paths.length === 1) {
        const pathObj = eff.paths[0];
        if (loc.offsetMm > pathObj.lengthMm + 0.5) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_OFFSET_OUT_OF_RANGE",
            message: `${ctx}: offsetMm (${loc.offsetMm}) exceeds track '${loc.trackId}' length ${pathObj.lengthMm.toFixed(2)} mm`,
          });
        }
      } else {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_AMBIGUOUS_PATH_ID",
          message: `${ctx}: pathId is required when track '${loc.trackId}' has multiple paths (${eff.paths.length})`,
        });
      }
    }
  };

  const sceneryBuildings = new Set<string>(
    (((doc.scenery as { buildings?: Array<{ id: string }> } | undefined)?.buildings) ?? []).map((b) => b.id)
  );
  const digital = doc.digital as Record<string, unknown> | undefined;
  const blockIds = new Set<string>();
  const signalIds = new Set<string>();
  const stoppingPointIds = new Set<string>();
  if (digital) {
    const isos = (digital.isolations as Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string } }> | undefined) ?? [];
    isos.forEach((iso, i) => {
      checkEnd(`digital.isolations[${i}].a`, iso.a);
      checkEnd(`digital.isolations[${i}].b`, iso.b);
    });
    const feeders = (digital.feeders as string[] | undefined) ?? [];
    feeders.forEach((fid, i) => {
      if (!placedIds.has(fid)) errors.push({ file: fileLabel, message: `digital.feeders[${i}]: unknown trackId '${fid}'` });
    });
    const blocks = (digital.blocks as Array<{
      id: string;
      trackIds?: string[];
      sections?: Array<{
        id?: string;
        trackId: string;
        pathId?: string;
        fromMm: number;
        toMm: number;
        feedbackAddress?: number;
        feedbackBus?: string;
        role?: string;
      }>;
      feedbackAddress?: number;
    }> | undefined) ?? [];
    const blockTrackSets = new Map<string, { id: string; addr?: number }>();
    blocks.forEach((b, i) => {
      if (blockIds.has(b.id)) {
        errors.push({ file: fileLabel, message: `digital.blocks[${i}]: duplicate block id '${b.id}'` });
      }
      blockIds.add(b.id);
      (b.trackIds ?? []).forEach((tid, j) => {
        if (!placedIds.has(tid)) {
          errors.push({ file: fileLabel, message: `digital.blocks['${b.id}'].trackIds[${j}]: unknown trackId '${tid}'` });
        }
      });
      const seenSecIds = new Set<string>();
      const hasSectionFeedback = (b.sections ?? []).some((s) => s.feedbackAddress !== undefined);
      if (b.feedbackAddress !== undefined && hasSectionFeedback) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_CONFLICTING_BLOCK_FEEDBACK",
          message: `digital.blocks['${b.id}']: cannot define both block-level feedbackAddress and section-level feedbackAddress`,
        });
      }
      (b.sections ?? []).forEach((sec, j) => {
        if (sec.id) {
          if (seenSecIds.has(sec.id)) {
            errors.push({
              file: fileLabel,
              message: `digital.blocks['${b.id}'].sections[${j}]: duplicate section id '${sec.id}'`,
            });
          }
          seenSecIds.add(sec.id);
        }
        const placed = placedMap.get(sec.trackId);
        if (!placed) {
          errors.push({ file: fileLabel, message: `digital.blocks['${b.id}'].sections[${j}]: unknown trackId '${sec.trackId}'` });
          return;
        }
        if (sec.fromMm >= sec.toMm) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_INVALID_SECTION_RANGE",
            message: `digital.blocks['${b.id}'].sections[${j}]: fromMm (${sec.fromMm}) must be < toMm (${sec.toMm})`,
          });
        }
        const eff = effectiveMap.get(sec.trackId);
        if (eff && eff.paths.length > 0) {
          if (sec.pathId !== undefined) {
            const pathObj = eff.paths.find((p) => p.id === sec.pathId);
            if (!pathObj) {
              errors.push({
                file: fileLabel,
                severity: "error",
                code: "E_UNKNOWN_PATH_ID",
                message: `digital.blocks['${b.id}'].sections[${j}]: unknown pathId '${sec.pathId}' on track '${sec.trackId}'`,
              });
            } else if (sec.toMm > pathObj.lengthMm + 0.5) {
              errors.push({
                file: fileLabel,
                severity: "error",
                code: "E_OFFSET_OUT_OF_RANGE",
                message: `digital.blocks['${b.id}'].sections[${j}]: toMm (${sec.toMm}) exceeds path '${sec.pathId}' length ${pathObj.lengthMm.toFixed(2)} mm`,
              });
            }
          } else if (eff.paths.length === 1) {
            const pathObj = eff.paths[0];
            if (sec.toMm > pathObj.lengthMm + 0.5) {
              errors.push({
                file: fileLabel,
                severity: "error",
                code: "E_OFFSET_OUT_OF_RANGE",
                message: `digital.blocks['${b.id}'].sections[${j}]: toMm (${sec.toMm}) exceeds track '${sec.trackId}' length ${pathObj.lengthMm.toFixed(2)} mm`,
              });
            }
          } else {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_AMBIGUOUS_PATH_ID",
              message: `digital.blocks['${b.id}'].sections[${j}]: pathId is required when track '${sec.trackId}' has multiple paths (${eff.paths.length})`,
            });
          }
        }
        if (warnings && b.trackIds?.includes(sec.trackId)) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_OVERLAPPING_BLOCK_SECTION",
            message: `digital.blocks['${b.id}'].sections[${j}]: track '${sec.trackId}' is already listed as a full track in trackIds`,
          });
        }
      });
      if (warnings && b.trackIds && b.trackIds.length > 0) {
        const sig = [...new Set(b.trackIds)].sort().join(",");
        const prev = blockTrackSets.get(sig);
        if (prev && (prev.addr !== b.feedbackAddress || b.feedbackAddress !== undefined)) {
          warnings.push({
            file: fileLabel,
            severity: "warning",
            code: "W_DUPLICATE_BLOCK_TRACKS",
            message: `digital.blocks '${prev.id}' and '${b.id}' share the exact same trackIds set`,
          });
        } else {
          blockTrackSets.set(sig, { id: b.id, addr: b.feedbackAddress });
        }
      }
    });
    const turnouts = (digital.turnouts as Array<{
      trackId: string;
      drives?: Array<{ id: string; address: number }>;
      stateCommands?: Record<string, unknown>;
    }> | undefined) ?? [];
    turnouts.forEach((t, i) => {
      const placed = placedMap.get(t.trackId);
      if (!placed) {
        errors.push({ file: fileLabel, message: `digital.turnouts[${i}]: unknown trackId '${t.trackId}'` });
        return;
      }
      if (t.drives) {
        const seenDrives = new Set<string>();
        for (let d = 0; d < t.drives.length; d++) {
          const did = t.drives[d].id;
          if (seenDrives.has(did)) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_DUPLICATE_DRIVE_ID",
              message: `digital.turnouts[${i}].drives[${d}]: duplicate drive id '${did}'`,
            });
          }
          seenDrives.add(did);
        }
      }
      if (t.stateCommands) {
        const item = localTrackItems.get(placed.trackRef);
        if (item?.geometry.states) {
          const validStates = new Set(item.geometry.states.map((st) => st.id));
          for (const stateId of Object.keys(t.stateCommands)) {
            if (!validStates.has(stateId)) {
              errors.push({
                file: fileLabel,
                severity: "error",
                code: "E_UNKNOWN_STATE_ID",
                message: `digital.turnouts[${i}].stateCommands['${stateId}']: unknown stateId on track '${t.trackId}' (${placed.trackRef})`,
              });
            }
          }
        }
      }
    });
    const signals = (digital.signals as Array<{
      id: string;
      at: { trackId: string; port?: string; pathId?: string; offsetMm?: number; direction?: string };
    }> | undefined) ?? [];
    signals.forEach((s, i) => {
      if (signalIds.has(s.id)) {
        errors.push({ file: fileLabel, message: `digital.signals[${i}]: duplicate signal id '${s.id}'` });
      }
      signalIds.add(s.id);
      checkTrackLocation(`digital.signals['${s.id}'].at`, s.at);
    });
    const stoppingPoints = (digital.stoppingPoints as Array<{
      id: string;
      blockId?: string;
      at: { trackId: string; port?: string; pathId?: string; offsetMm?: number; direction?: string };
      buildingId?: string;
    }> | undefined) ?? [];
    stoppingPoints.forEach((sp, i) => {
      if (stoppingPointIds.has(sp.id)) {
        errors.push({ file: fileLabel, message: `digital.stoppingPoints[${i}]: duplicate stopping point id '${sp.id}'` });
      }
      stoppingPointIds.add(sp.id);
      checkTrackLocation(`digital.stoppingPoints['${sp.id}'].at`, sp.at);
      if (sp.blockId && !blockIds.has(sp.blockId)) {
        errors.push({
          file: fileLabel,
          message: `digital.stoppingPoints['${sp.id}'].blockId: unknown blockId '${sp.blockId}'`,
        });
      }
      if (sp.buildingId && sceneryBuildings.size > 0 && !sceneryBuildings.has(sp.buildingId)) {
        errors.push({
          file: fileLabel,
          message: `digital.stoppingPoints['${sp.id}'].buildingId: unknown buildingId '${sp.buildingId}'`,
        });
      }
    });
    const routes = (digital.routes as Array<{
      id: string;
      from: { trackId: string; port: string };
      to: { trackId: string; port: string };
      trackIds?: string[];
      settings: Array<{ trackId: string; stateId: string; pathId?: string }>;
      signals?: Array<{ signalId: string; aspect: string }>;
    }> | undefined) ?? [];
    routes.forEach((r) => {
      checkEnd(`digital.routes['${r.id}'].from`, r.from);
      checkEnd(`digital.routes['${r.id}'].to`, r.to);
      (r.trackIds ?? []).forEach((tid, i) => {
        if (!placedIds.has(tid)) {
          errors.push({
            file: fileLabel,
            message: `digital.routes['${r.id}'].trackIds[${i}]: unknown trackId '${tid}'`,
          });
        }
      });
      r.settings.forEach((st, i) => {
        const placed = placedMap.get(st.trackId);
        if (!placed) {
          errors.push({ file: fileLabel, message: `digital.routes['${r.id}'].settings[${i}]: unknown trackId '${st.trackId}'` });
          return;
        }
        const item = localTrackItems.get(placed.trackRef);
        if (item && st.stateId) {
          const stateDef = item.geometry.states?.find((s) => s.id === st.stateId);
          if (!stateDef) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_UNKNOWN_STATE_ID",
              message: `digital.routes['${r.id}'].settings[${i}]: unknown stateId '${st.stateId}' on track '${st.trackId}' (${placed.trackRef})`,
            });
          } else if (st.pathId && !stateDef.activePaths.includes(st.pathId)) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_PATH_NOT_ACTIVE_IN_STATE",
              message: `digital.routes['${r.id}'].settings[${i}]: pathId '${st.pathId}' is not active in state '${st.stateId}' on track '${st.trackId}'`,
            });
          }
        }
      });
      (r.signals ?? []).forEach((sigRef, i) => {
        if (!signalIds.has(sigRef.signalId)) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNKNOWN_SIGNAL_ID",
            message: `digital.routes['${r.id}'].signals[${i}]: unknown signalId '${sigRef.signalId}'`,
          });
        }
      });
    });
  }

  const trains = (doc.trains as Array<{
    id: string;
    vehicles?: Array<{ ref: string; unitId?: string; instanceId?: string; reversed?: boolean; dccAddress?: number }>;
    schedule?: { stops?: Array<{ stoppingPointId?: string; blockId?: string; trackId?: string }> };
  }> | undefined) ?? [];
  const blockMap = new Map<string, { trackIds?: string[]; sections?: Array<{ trackId: string; pathId?: string }> }>();
  const stoppingPointMap = new Map<string, { trackId: string; pathId?: string }>();
  if (digital) {
    for (const b of (digital.blocks as Array<{ id: string; trackIds?: string[]; sections?: Array<{ trackId: string; pathId?: string }> }> | undefined) ?? []) {
      blockMap.set(b.id, b);
    }
    for (const sp of (digital.stoppingPoints as Array<{ id: string; at: { trackId: string; pathId?: string } }> | undefined) ?? []) {
      stoppingPointMap.set(sp.id, sp.at);
    }
  }
  for (const tr of trains) {
    const trainGauges: Array<{ ref: string; gaugeMm: number }> = [];
    if (tr.vehicles) {
      for (let i = 0; i < tr.vehicles.length; i++) {
        const v = tr.vehicles[i];
        if (knownVehicleIds && !knownVehicleIds.has(v.ref)) {
          errors.push({
            file: fileLabel,
            message: `trains['${tr.id}'].vehicles[${i}]: unresolved vehicle id '${v.ref}'`,
          });
        } else if (knownVehicleArticles) {
          const art = knownVehicleArticles.get(v.ref);
          const matchedUnit = v.unitId ? art?.units?.find((u) => u.id === v.unitId) : art?.units?.[0];
          if (v.unitId && art && !matchedUnit) {
            errors.push({
              file: fileLabel,
              severity: "error",
              code: "E_UNKNOWN_UNIT_ID",
              message: `trains['${tr.id}'].vehicles[${i}]: unknown unitId '${v.unitId}' in article '${v.ref}'`,
            });
          }
          const vehGauge = matchedUnit?.gaugeMm ?? art?.gaugeMm ?? art?.catalogGaugeMm;
          if (vehGauge !== undefined) {
            trainGauges.push({ ref: v.ref, gaugeMm: vehGauge });
          }
        }
      }
    }
    const stops = tr.schedule?.stops ?? [];
    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i];
      const stopTargets: Array<{ trackId: string; pathId?: string }> = [];
      if (stop.stoppingPointId) {
        if (!stoppingPointIds.has(stop.stoppingPointId)) {
          errors.push({
            file: fileLabel,
            severity: "error",
            code: "E_UNKNOWN_STOPPING_POINT_ID",
            message: `trains['${tr.id}'].schedule.stops[${i}]: unknown stoppingPointId '${stop.stoppingPointId}'`,
          });
        } else {
          const spAt = stoppingPointMap.get(stop.stoppingPointId);
          if (spAt) stopTargets.push({ trackId: spAt.trackId, pathId: spAt.pathId });
        }
      }
      if (stop.blockId) {
        if (!blockIds.has(stop.blockId)) {
          errors.push({
            file: fileLabel,
            message: `trains['${tr.id}'].schedule.stops[${i}]: unknown blockId '${stop.blockId}'`,
          });
        } else {
          const blk = blockMap.get(stop.blockId);
          for (const tid of blk?.trackIds ?? []) stopTargets.push({ trackId: tid });
          for (const sec of blk?.sections ?? []) stopTargets.push({ trackId: sec.trackId, pathId: sec.pathId });
        }
      }
      if (stop.trackId) {
        if (!placedIds.has(stop.trackId)) {
          errors.push({
            file: fileLabel,
            message: `trains['${tr.id}'].schedule.stops[${i}]: unknown trackId '${stop.trackId}'`,
          });
        } else {
          stopTargets.push({ trackId: stop.trackId });
        }
      }
      if (trainGauges.length > 0 && stopTargets.length > 0) {
        for (const tgt of stopTargets) {
          const placed = placedMap.get(tgt.trackId);
          if (!placed) continue;
          const supported = resolveSupportedGauges(placed.trackRef, tgt.pathId);
          if (supported.length === 0) continue;
          for (const vg of trainGauges) {
            if (!supported.some((sg) => Math.abs(sg - vg.gaugeMm) <= GAUGE_TOLERANCE_MM)) {
              errors.push({
                file: fileLabel,
                severity: "error",
                code: "E_TRAIN_GAUGE_MISMATCH",
                message: `trains['${tr.id}'].schedule.stops[${i}]: vehicle '${vg.ref}' (${vg.gaugeMm} mm) does not match track '${tgt.trackId}' (${placed.trackRef}) supported gauge(s) [${supported.join(", ")} mm]`,
              });
            }
          }
        }
      }
    }
  }

  const scenery = doc.scenery as
    | {
        terrain?: { heightGrid?: { cols: number; rows: number; heightsMm: number[] } };
        buildings?: Array<{ id: string }>;
        roads?: Array<{ id: string }>;
        areas?: Array<{ id: string }>;
      }
    | undefined;
  if (scenery) {
    const grid = scenery.terrain?.heightGrid;
    if (grid) {
      const expected = grid.cols * grid.rows;
      if (grid.heightsMm.length !== expected) {
        errors.push({
          file: fileLabel,
          message: `scenery.terrain.heightGrid: expected ${expected} heightsMm entries (${grid.cols}x${grid.rows}), got ${grid.heightsMm.length}`,
        });
      }
    }
    const checkUnique = (label: string, list?: Array<{ id: string }>) => {
      if (!list) return;
      const seen = new Set<string>();
      for (let i = 0; i < list.length; i++) {
        const id = list[i].id;
        if (seen.has(id)) {
          errors.push({ file: fileLabel, message: `${label}[${i}]: duplicate id '${id}'` });
        }
        seen.add(id);
      }
    };
    checkUnique("scenery.buildings", scenery.buildings);
    checkUnique("scenery.roads", scenery.roads);
    checkUnique("scenery.areas", scenery.areas);
  }
}

export function checkTrackBacklog(
  doc: Record<string, unknown>,
  fileLabel: string,
  trackCatalogMeta: Map<string, TrackCatalogMeta>,
  catalogArticleLookup: Map<string, Set<string>>,
  allTrackItemIds: Set<string>,
  errors: ValidationIssue[],
  knownMakerIds?: Set<string>
): void {
  const sources = (doc.sources as Record<string, unknown> | undefined) ?? {};
  const items = (doc.items as Array<{
    catalogId: string;
    makerRef?: string;
    article: string;
    name: string;
    scale: string;
    gaugeMm: number;
    status: "OPEN" | "BLOCKED" | "OUT_OF_SCOPE";
    relatedRefs?: string[];
    src?: string;
  }>) ?? [];

  const seen = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const key = `${it.catalogId}:${it.article}`;
    if (seen.has(key)) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_DUPLICATE_BACKLOG_ITEM",
        message: `items[${i}]: duplicate backlog entry '${key}'`,
      });
    }
    seen.add(key);

    if (knownMakerIds && it.makerRef && !knownMakerIds.has(it.makerRef)) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_UNRESOLVED_MAKER_REF",
        message: `items[${i}] ('${key}'): unresolved makerRef '${it.makerRef}'`,
      });
    }

    if (it.src && !(it.src in sources)) {
      errors.push({
        file: fileLabel,
        severity: "error",
        code: "E_UNKNOWN_SRC",
        message: `items[${i}] ('${key}'): unknown src '${it.src}'`,
      });
    }

    for (const ref of it.relatedRefs ?? []) {
      if (!allTrackItemIds.has(ref)) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_UNKNOWN_RELATED_REF",
          message: `items[${i}] ('${key}'): unknown relatedRef '${ref}'`,
        });
      }
    }

    const meta = trackCatalogMeta.get(it.catalogId);
    if (meta) {
      if (canonicalScale(it.scale) !== canonicalScale(meta.scale)) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_BACKLOG_SCALE_MISMATCH",
          message: `items[${i}] ('${key}'): scale '${it.scale}' does not match catalog '${it.catalogId}' scale '${meta.scale}'`,
        });
      }
      if (Math.abs(it.gaugeMm - meta.gaugeMm) > GAUGE_TOLERANCE_MM) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_BACKLOG_GAUGE_MISMATCH",
          message: `items[${i}] ('${key}'): gaugeMm ${it.gaugeMm} does not match catalog '${it.catalogId}' gaugeMm ${meta.gaugeMm}`,
        });
      }
      if (it.status !== "OUT_OF_SCOPE" && catalogArticleLookup.get(it.catalogId)?.has(it.article)) {
        errors.push({
          file: fileLabel,
          severity: "error",
          code: "E_BACKLOG_ALREADY_IN_CATALOG",
          message: `items[${i}] ('${key}'): article already exists in track catalog '${it.catalogId}' and should be removed from the backlog`,
        });
      }
    }
  }
}

export function validateRepository(repoRoot: string): ValidationSummary {
  const specDir = path.join(repoRoot, "spec", "v0.1");
  const dataDir = path.join(repoRoot, "data");
  const ajv = createAjv(specDir);
  const files = collectDataFiles(dataDir);

  const summary: ValidationSummary = {
    files: files.length,
    trackCatalogs: 0,
    trackItems: 0,
    compatibilityFiles: 0,
    trackBacklogFiles: 0,
    trackBacklogItems: 0,
    railwayCatalogs: 0,
    railwayItems: 0,
    manufacturerCatalogs: 0,
    manufacturerItems: 0,
    prototypeCatalogs: 0,
    prototypeItems: 0,
    vehicleCatalogs: 0,
    vehicleArticles: 0,
    digitalCatalogs: 0,
    digitalItems: 0,
    layouts: 0,
    errors: [],
    warnings: [],
  };

  const trackCatalogIds = new Set<string>();
  const trackCatalogMeta = new Map<string, TrackCatalogMeta>();
  const catalogArticleLookup = new Map<string, Set<string>>();
  const compatibilityPairs = new Map<string, CompatibilityPairInfo>();
  const catalogRevisions = new Map<string, string>();
  const catalogChecksums = new Map<string, string>();
  const allTrackItemIds = new Set<string>();
  const allTrackItems = new Map<string, TrackItemDoc>();
  const allRailwayIds = new Set<string>();
  const allMakerIds = new Set<string>();
  const allMakerCv8 = new Map<string, number>();
  const allPrototypeIds = new Set<string>();
  const allVehicleIds = new Set<string>();
  const allVehicleArticles = new Map<string, { gaugeMm?: number; catalogGaugeMm?: number; units?: Array<{ id?: string; gaugeMm?: number }> }>();
  const trackDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const compatDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const backlogDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const railwayDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const manufacturerDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const prototypeDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const vehicleDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const digitalDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];
  const signalSystems: SignalSystemRegistry = new Map();
  const knownDecoderIds = new Set<string>();
  const layoutDocs: Array<{ file: string; doc: Record<string, unknown> }> = [];

  for (const absPath of files) {
    const rel = path.relative(repoRoot, absPath).replace(/\\/g, "/");
    let rawBuf: Buffer;
    let doc: Record<string, unknown>;
    try {
      rawBuf = fs.readFileSync(absPath);
      doc = JSON.parse(rawBuf.toString("utf8")) as Record<string, unknown>;
    } catch (e) {
      summary.errors.push({ file: rel, message: `JSON parse error: ${(e as Error).message}` });
      continue;
    }

    const schemaErrs = validateDocumentSchema(ajv, doc, rel);
    if (schemaErrs.length > 0) {
      summary.errors.push(...schemaErrs);
      continue;
    }


    switch (doc.kind) {
      case "track-system": {
        summary.trackCatalogs++;
        const items = doc.items as TrackItemDoc[];
        summary.trackItems += items.length;
        const cid = String(doc.id);
        trackCatalogIds.add(cid);
        trackCatalogMeta.set(cid, {
          id: cid,
          scale: String(doc.scale),
          scaleRatio: Number(doc.scaleRatio),
          gaugeMm: Number(doc.gaugeMm),
          additionalGaugesMm: Array.isArray(doc.additionalGaugesMm) ? (doc.additionalGaugesMm as number[]) : undefined,
          gaugeDesignation: typeof doc.gaugeDesignation === "string" ? doc.gaugeDesignation : undefined,
          powerSystem: typeof doc.powerSystem === "string" ? doc.powerSystem : undefined,
          railShape: typeof doc.railShape === "string" ? doc.railShape : undefined,
          railHeightMm: typeof doc.railHeightMm === "number" ? doc.railHeightMm : undefined,
          ballastIntegrated: Boolean((doc.ballast as { integrated?: boolean } | undefined)?.integrated),
        });
        // Layout catalogRefs pin tracks only. Vehicle catalogs can share the same ID.
        catalogChecksums.set(cid, crypto.createHash("sha256").update(rawBuf).digest("hex"));
        if (typeof doc.revision === "string") catalogRevisions.set(cid, doc.revision);
        trackDocs.push({ file: rel, doc });
        const ids = new Set(items.map((it) => it.id));
        for (const id of ids) allTrackItemIds.add(id);
        const articleSet = catalogArticleLookup.get(cid) ?? new Set<string>();
        for (const it of items) {
          allTrackItems.set(it.id, it);
          articleSet.add(String(it.article));
          if (it.externalRefs) {
            for (const val of Object.values(it.externalRefs)) {
              if (Array.isArray(val)) val.forEach((x) => articleSet.add(String(x)));
              else if (typeof val === "string") articleSet.add(val);
            }
          }
        }
        catalogArticleLookup.set(cid, articleSet);
        break;
      }
      case "track-compatibility": {
        summary.compatibilityFiles++;
        compatDocs.push({ file: rel, doc });
        break;
      }
      case "track-backlog": {
        summary.trackBacklogFiles++;
        summary.trackBacklogItems += (doc.items as unknown[]).length;
        backlogDocs.push({ file: rel, doc });
        break;
      }
      case "railway-catalog": {
        summary.railwayCatalogs++;
        summary.railwayItems += (doc.railways as unknown[]).length;
        for (const r of doc.railways as Array<{ id: string }>) {
          allRailwayIds.add(r.id);
        }
        railwayDocs.push({ file: rel, doc });
        break;
      }
      case "manufacturer-catalog": {
        summary.manufacturerCatalogs++;
        summary.manufacturerItems += (doc.manufacturers as unknown[]).length;
        for (const m of doc.manufacturers as Array<{ id: string; nmraManufacturerId?: number }>) {
          allMakerIds.add(m.id);
          if (typeof m.nmraManufacturerId === "number") {
            allMakerCv8.set(m.id, m.nmraManufacturerId);
          }
        }
        manufacturerDocs.push({ file: rel, doc });
        break;
      }
      case "prototype-catalog": {
        summary.prototypeCatalogs++;
        summary.prototypeItems += (doc.prototypes as unknown[]).length;
        prototypeDocs.push({ file: rel, doc });
        break;
      }
      case "vehicle-catalog": {
        summary.vehicleCatalogs++;
        summary.vehicleArticles += (doc.articles as unknown[]).length;
        vehicleDocs.push({ file: rel, doc });
        break;
      }
      case "digital-catalog": {
        summary.digitalCatalogs++;
        const items = doc.items as Array<{
          type?: string;
          id: string;
          signalTypes?: Array<{ code: string; aspects: Array<{ code: string }> }>;
        }>;
        summary.digitalItems += items.length;
        for (const it of items) {
          if (it.type === "signal-system" && Array.isArray(it.signalTypes)) {
            const typeMap = new Map<string, Set<string>>();
            for (const st of it.signalTypes) {
              typeMap.set(st.code, new Set(st.aspects.map((a) => a.code)));
            }
            signalSystems.set(it.id, typeMap);
          } else if (it.type === "decoder") {
            knownDecoderIds.add(it.id);
          }
        }
        digitalDocs.push({ file: rel, doc });
        break;
      }
      case "layout": {
        summary.layouts++;
        layoutDocs.push({ file: rel, doc });
        break;
      }
    }
  }

  for (const { file, doc } of manufacturerDocs) {
    checkManufacturerCatalog(doc, file, summary.errors, summary.warnings, allMakerIds);
  }

  for (const { file, doc } of trackDocs) {
    checkTrackCatalog(doc, file, summary.errors, summary.warnings, allMakerIds);
  }

  for (const { file, doc } of compatDocs) {
    const pairs = doc.pairs as CompatibilityOverride[];
    const seen = new Set<string>();
    for (const pair of pairs) {
      if (!trackCatalogIds.has(pair.systemA)) {
        summary.errors.push({ file, message: `Unknown systemA '${pair.systemA}'` });
      }
      if (!trackCatalogIds.has(pair.systemB)) {
        summary.errors.push({ file, message: `Unknown systemB '${pair.systemB}'` });
      }
      for (const ref of pair.adapterRefs ?? []) {
        if (!allTrackItemIds.has(ref)) {
          summary.errors.push({
            file,
            severity: "error",
            code: "E_UNKNOWN_ADAPTER_REF",
            message: `Unknown adapterRef '${ref}' for pair '${pair.systemA}' <-> '${pair.systemB}'`,
          });
        }
      }
      const baseKey = compatPairKey(pair.systemA, pair.systemB);
      const dedupeKey = `${baseKey}|${pair.gaugeMm !== undefined ? pair.gaugeMm : "*"}`;
      if (seen.has(dedupeKey)) {
        summary.errors.push({
          file,
          message: `Duplicate compatibility pair '${pair.systemA}' <-> '${pair.systemB}'${pair.gaugeMm !== undefined ? ` (gauge ${pair.gaugeMm} mm)` : ""}`,
        });
      }
      seen.add(dedupeKey);
      compatibilityPairs.set(pair.gaugeMm !== undefined ? `${baseKey}|${pair.gaugeMm}` : baseKey, {
        systemA: pair.systemA,
        systemB: pair.systemB,
        gaugeMm: pair.gaugeMm,
        compatibility: pair.compatibility,
        reasons: pair.reasons,
        adapterRefs: pair.adapterRefs,
        adapterNote: pair.adapterNote,
        note: pair.note,
      });
    }
  }

  for (const { file, doc } of backlogDocs) {
    checkTrackBacklog(doc, file, trackCatalogMeta, catalogArticleLookup, allTrackItemIds, summary.errors, allMakerIds);
  }

  for (const { file, doc } of railwayDocs) {
    checkRailwayCatalog(doc, file, summary.errors, summary.warnings, allRailwayIds);
  }

  const allPrototypeLengths = new Map<string, number>();
  for (const { file, doc } of prototypeDocs) {
    const pids = checkPrototypeCatalog(doc, file, summary.errors, allRailwayIds);
    for (const pid of pids) allPrototypeIds.add(pid);
    for (const p of (doc.prototypes as Array<{ id?: string; lengthMm?: number }> | undefined) ?? []) {
      if (p.id && typeof p.lengthMm === "number" && p.lengthMm > 0) {
        allPrototypeLengths.set(p.id, p.lengthMm);
      }
    }
  }

  for (const { file, doc } of vehicleDocs) {
    const vids = checkVehicleCatalog(doc, file, summary.errors, allPrototypeIds, allRailwayIds, allMakerIds, allPrototypeLengths);
    for (const vid of vids) allVehicleIds.add(vid);
    const catalogGaugeMm = typeof doc.gaugeMm === "number" ? doc.gaugeMm : undefined;
    for (const art of (doc.articles as Array<{ id: string; gaugeMm?: number; units?: Array<{ id?: string; gaugeMm?: number }> }>)) {
      allVehicleArticles.set(art.id, { ...art, catalogGaugeMm });
    }
  }

  for (const { file, doc } of digitalDocs) {
    checkDigitalCatalog(doc, file, summary.errors, signalSystems, knownDecoderIds, trackCatalogIds, allRailwayIds, allMakerIds, allMakerCv8);
  }

  for (const { file, doc } of layoutDocs) {
    checkLayout(
      doc,
      file,
      allTrackItemIds,
      summary.errors,
      allVehicleIds,
      allTrackItems,
      catalogRevisions,
      summary.warnings,
      catalogChecksums,
      trackCatalogIds,
      allVehicleArticles,
      trackCatalogMeta,
      compatibilityPairs
    );
  }

  return summary;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
  const summary = validateRepository(repoRoot);

  console.log("=== OpenModelRail v0.1 Validation Summary ===");
  console.log(`Files validated      : ${summary.files}`);
  console.log(`Track catalogs       : ${summary.trackCatalogs} (${summary.trackItems} items)`);
  console.log(`Compatibility files  : ${summary.compatibilityFiles}`);
  console.log(`Track backlog files  : ${summary.trackBacklogFiles} (${summary.trackBacklogItems} items)`);
  console.log(`Railway catalogs     : ${summary.railwayCatalogs} (${summary.railwayItems} railways)`);
  console.log(`Manufacturer catalogs: ${summary.manufacturerCatalogs} (${summary.manufacturerItems} manufacturers)`);
  console.log(`Prototype catalogs   : ${summary.prototypeCatalogs} (${summary.prototypeItems} prototypes)`);
  console.log(`Vehicle catalogs     : ${summary.vehicleCatalogs} (${summary.vehicleArticles} articles)`);
  console.log(`Digital catalogs     : ${summary.digitalCatalogs} (${summary.digitalItems} items)`);
  console.log(`Layouts              : ${summary.layouts}`);
  console.log(`Warnings             : ${summary.warnings.length}`);
  console.log(`Errors               : ${summary.errors.length}`);

  if (summary.warnings.length > 0) {
    console.warn("\nValidation warnings:");
    for (const w of summary.warnings.slice(0, 50)) {
      console.warn(`  [${w.file}]${w.code ? ` (${w.code})` : ""} ${w.message}`);
    }
  }

  if (summary.errors.length > 0) {
    console.error("\nValidation errors:");
    for (const err of summary.errors.slice(0, 50)) {
      console.error(`  [${err.file}] ${err.message}`);
    }
    if (summary.errors.length > 50) {
      console.error(`  ... and ${summary.errors.length - 50} more errors.`);
    }
    process.exit(1);
  }
}
