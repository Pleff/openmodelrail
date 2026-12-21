import type {
  OmrailBlock,
  OmrailLayoutDoc,
  OmrailPath,
  OmrailPlacedTrack,
  OmrailPort,
  OmrailSegment,
  OmrailTrackEnd,
  OmrailTrackItem,
  OmrailTrackKind,
  OmrifConnection,
  OmrifDocument,
  OmrifDrawingPrimitive,
  OmrifEndpoint,
  OmrifOfficialDrawing,
  OmrifOfficialRouteSeg,
  OmrifPart,
  OmrifRoute,
  OmrifSection,
  Pose2D,
  Vec2,
} from "./types.js";

const SCALE_DEFAULTS: Record<string, { scaleRatio: number; gaugeMm: number }> = {
  Z: { scaleRatio: 220, gaugeMm: 6.5 },
  N: { scaleRatio: 160, gaugeMm: 9.0 },
  TT: { scaleRatio: 120, gaugeMm: 12.0 },
  H0: { scaleRatio: 87, gaugeMm: 16.5 },
  HO: { scaleRatio: 87, gaugeMm: 16.5 },
  OO: { scaleRatio: 76, gaugeMm: 16.5 },
  S: { scaleRatio: 64, gaugeMm: 22.5 },
  "0": { scaleRatio: 45, gaugeMm: 32.0 },
  O: { scaleRatio: 45, gaugeMm: 32.0 },
  "1": { scaleRatio: 32, gaugeMm: 45.0 },
  G: { scaleRatio: 22.5, gaugeMm: 45.0 },
};

const VALID_SCALES = new Set(["Z", "N", "TT", "H0", "HO", "OO", "S", "0", "O", "1", "G", "IIm", "OTHER"]);

export interface OmrifToOmrailOptions {
  id?: string;
  name?: string;
  lang?: string;
  scale?: string;
  scaleRatio?: number;
  gaugeMm?: number;
  license?: string;
}

function round(n: number, digits = 3): number {
  const f = 10 ** digits;
  const r = Math.round(n * f) / f;
  return Object.is(r, -0) ? 0 : r;
}

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function unitToMmFactor(units?: string): number {
  switch ((units ?? "mm").trim().toLowerCase()) {
    case "mm":
    case "millimeter":
    case "millimeters":
      return 1;
    case "cm":
    case "centimeter":
    case "centimeters":
      return 10;
    case "m":
    case "meter":
    case "meters":
      return 1000;
    case "in":
    case "inch":
    case "inches":
      return 25.4;
    case "ft":
    case "foot":
    case "feet":
      return 304.8;
    default:
      return 1;
  }
}

function sanitizeSlug(raw: string, fallback = "item"): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeArticle(raw: string, fallback = "part"): string {
  const cleaned = raw.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.length > 0 ? cleaned : fallback;
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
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

function segmentStart(seg: OmrailSegment): Vec2 {
  if (seg.type === "line") return seg.start;
  if (seg.type === "bezier") return seg.p0;
  const rad = degToRad(seg.startDeg);
  return {
    x: seg.center.x + seg.radiusMm * Math.cos(rad),
    y: seg.center.y + seg.radiusMm * Math.sin(rad),
  };
}

function segmentEnd(seg: OmrailSegment): Vec2 {
  if (seg.type === "line") return seg.end;
  if (seg.type === "bezier") return seg.p3;
  const rad = degToRad(seg.startDeg + seg.sweepDeg);
  return {
    x: seg.center.x + seg.radiusMm * Math.cos(rad),
    y: seg.center.y + seg.radiusMm * Math.sin(rad),
  };
}

function segmentLength(seg: OmrailSegment): number {
  if (seg.type === "line") return dist(seg.start, seg.end);
  if (seg.type === "arc") return seg.radiusMm * Math.abs(degToRad(seg.sweepDeg));
  const steps = 64;
  let total = 0;
  let prev = seg.p0;
  for (let i = 1; i <= steps; i++) {
    const pt = evalCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, i / steps);
    total += dist(prev, pt);
    prev = pt;
  }
  return total;
}

function reverseSegment(seg: OmrailSegment): OmrailSegment {
  if (seg.type === "line") {
    return { type: "line", start: { ...seg.end }, end: { ...seg.start } };
  }
  if (seg.type === "bezier") {
    return {
      type: "bezier",
      p0: { ...seg.p3 },
      p1: { ...seg.p2 },
      p2: { ...seg.p1 },
      p3: { ...seg.p0 },
    };
  }
  return {
    type: "arc",
    center: { ...seg.center },
    radiusMm: seg.radiusMm,
    startDeg: round(seg.startDeg + seg.sweepDeg),
    sweepDeg: round(-seg.sweepDeg),
  };
}

function transformPoint(p: Vec2, pose: Pose2D): Vec2 {
  const r = degToRad(pose.headingDeg);
  const c = Math.cos(r);
  const s = Math.sin(r);
  return {
    x: round(pose.x + p.x * c - p.y * s),
    y: round(pose.y + p.x * s + p.y * c),
  };
}

function isOfficialOmrif(omrifDoc: OmrifDocument): boolean {
  const layout = omrifDoc.layout ?? {};
  const eps = layout.endpoints;
  if (Array.isArray(eps) && eps.length > 0 && Array.isArray(eps[0].coord)) return true;
  const parts = layout.parts ?? [];
  if (parts.length > 0) {
    const p0 = parts[0];
    if (p0.attributes && typeof p0.attributes === "object") return true;
    if (Array.isArray(p0["endpoint-ids"])) return true;
    if (p0.drawing && !Array.isArray(p0.drawing) && typeof p0.drawing === "object") return true;
  }
  return false;
}

function mapOfficialTypeToKind(rawType: string | undefined, epCount: number, segs: OmrailSegment[]): OmrailTrackKind {
  switch ((rawType ?? "").trim().toLowerCase()) {
    case "straight":
      return "STRAIGHT";
    case "curve":
      return "CURVE";
    case "flex":
      return "OTHER";
    case "turnout":
    case "turnout-left":
    case "turnout-right":
      return "TURNOUT";
    case "threeway":
      return "THREE_WAY";
    case "crossing":
    case "crossover":
    case "fourway":
      return "CROSSING";
    case "slipswitch":
      return epCount >= 4 ? "DOUBLE_SLIP" : "TURNOUT";
    case "buffer":
    case "stubs":
      return "BUFFER";
    case "turntable":
      return "TURNTABLE";
    default:
      if (epCount === 1) return "BUFFER";
      if (epCount === 4) return "CROSSING";
      if (epCount === 3) return "TURNOUT";
      if (segs.length > 0 && segs.every((s) => s.type === "arc")) return "CURVE";
      if (segs.length > 0 && segs.every((s) => s.type === "line")) return "STRAIGHT";
      return "OTHER";
  }
}

function inferScaleFromMedianGauge(medianGaugeMm: number): { scale: string; scaleRatio: number; gaugeMm: number } {
  if (medianGaugeMm <= 0) return { scale: "N", scaleRatio: 160, gaugeMm: 9.0 };
  const candidates: Array<{ scale: string; scaleRatio: number; gaugeMm: number }> = [
    { scale: "Z", scaleRatio: 220, gaugeMm: 6.5 },
    { scale: "N", scaleRatio: 160, gaugeMm: 9.0 },
    { scale: "TT", scaleRatio: 120, gaugeMm: 12.0 },
    { scale: "H0", scaleRatio: 87, gaugeMm: 16.5 },
    { scale: "0", scaleRatio: 45, gaugeMm: 32.0 },
    { scale: "1", scaleRatio: 32, gaugeMm: 45.0 },
  ];
  let best = candidates[1];
  let bestDiff = Infinity;
  for (const c of candidates) {
    const d = Math.abs(c.gaugeMm - medianGaugeMm);
    if (d < bestDiff) {
      bestDiff = d;
      best = c;
    }
  }
  return bestDiff <= 2.5 ? best : { scale: "OTHER", scaleRatio: 87, gaugeMm: round(medianGaugeMm, 1) };
}

function convertOfficialPoint(coord: number[], factor: number, flipYRaw: number, origin: Vec2): Vec2 {
  const wx = coord[0] * factor;
  const wy = (flipYRaw - coord[1]) * factor;
  return { x: round(wx - origin.x), y: round(wy - origin.y) };
}

function convertOfficialArc(
  p1Coord: number[],
  p2Coord: number[],
  centerCoord: number[],
  radiusRaw: number,
  angleRaw: number,
  factor: number,
  flipYRaw: number,
  origin: Vec2
): OmrailSegment | null {
  const r = radiusRaw * factor;
  const absAngle = Math.abs(angleRaw);
  if (r <= 0.05 || absAngle <= 1e-6) return null;
  const p1 = convertOfficialPoint(p1Coord, factor, flipYRaw, origin);
  const p2 = convertOfficialPoint(p2Coord, factor, flipYRaw, origin);
  const center = convertOfficialPoint(centerCoord, factor, flipYRaw, origin);
  const v1x = p1.x - center.x;
  const v1y = p1.y - center.y;
  const v2x = p2.x - center.x;
  const v2y = p2.y - center.y;
  const startDeg = radToDeg(Math.atan2(v1y, v1x));
  const cross = v1x * v2y - v1y * v2x;
  const sweepDeg = cross >= 0 ? absAngle : -absAngle;
  return {
    type: "arc",
    center,
    radiusMm: round(r),
    startDeg: round(startDeg),
    sweepDeg: round(sweepDeg),
  };
}

function convertOfficialDrawing(
  drawing: OmrifOfficialDrawing | null | undefined,
  factor: number,
  flipYRaw: number,
  origin: Vec2,
  widthsMm: number[]
): OmrailSegment[] {
  if (!drawing) return [];
  const segs: OmrailSegment[] = [];
  for (const l of drawing.lines ?? []) {
    if (l.p1.length >= 2 && l.p2.length >= 2) {
      if (l.width && l.width > 0) widthsMm.push(l.width * factor);
      segs.push({
        type: "line",
        start: convertOfficialPoint(l.p1, factor, flipYRaw, origin),
        end: convertOfficialPoint(l.p2, factor, flipYRaw, origin),
      });
    }
  }
  for (const a of drawing.arcs ?? []) {
    if (a.p1.length >= 2 && a.p2.length >= 2 && a.center.length >= 2) {
      if (a.width && a.width > 0) widthsMm.push(a.width * factor);
      const seg = convertOfficialArc(a.p1, a.p2, a.center, a.radius, a.angle, factor, flipYRaw, origin);
      if (seg) segs.push(seg);
    }
  }
  for (const b of drawing.beziers ?? []) {
    if (b.cp1.length >= 2 && b.cp2.length >= 2 && b.cp3.length >= 2 && b.cp4.length >= 2) {
      if (b.width && b.width > 0) widthsMm.push(b.width * factor);
      segs.push({
        type: "bezier",
        p0: convertOfficialPoint(b.cp1, factor, flipYRaw, origin),
        p1: convertOfficialPoint(b.cp2, factor, flipYRaw, origin),
        p2: convertOfficialPoint(b.cp3, factor, flipYRaw, origin),
        p3: convertOfficialPoint(b.cp4, factor, flipYRaw, origin),
      });
    }
  }
  return segs;
}

function convertOfficialRouteSegs(
  routeSegs: OmrifOfficialRouteSeg[] | undefined,
  factor: number,
  flipYRaw: number,
  origin: Vec2
): OmrailSegment[] {
  if (!routeSegs) return [];
  const segs: OmrailSegment[] = [];
  for (const rs of routeSegs) {
    if (rs.type === "gap") continue;
    if (rs.type === "line" && rs.p1.length >= 2 && rs.p2.length >= 2) {
      segs.push({
        type: "line",
        start: convertOfficialPoint(rs.p1, factor, flipYRaw, origin),
        end: convertOfficialPoint(rs.p2, factor, flipYRaw, origin),
      });
    } else if (rs.type === "arc" && rs.p1.length >= 2 && rs.p2.length >= 2 && rs.center.length >= 2) {
      const seg = convertOfficialArc(rs.p1, rs.p2, rs.center, rs.radius, rs.angle, factor, flipYRaw, origin);
      if (seg) segs.push(seg);
    } else if (rs.type === "bezier" && rs.cp1.length >= 2 && rs.cp2.length >= 2 && rs.cp3.length >= 2 && rs.cp4.length >= 2) {
      segs.push({
        type: "bezier",
        p0: convertOfficialPoint(rs.cp1, factor, flipYRaw, origin),
        p1: convertOfficialPoint(rs.cp2, factor, flipYRaw, origin),
        p2: convertOfficialPoint(rs.cp3, factor, flipYRaw, origin),
        p3: convertOfficialPoint(rs.cp4, factor, flipYRaw, origin),
      });
    }
  }
  return segs;
}

function convertDrawingPrimitive(
  prim: OmrifDrawingPrimitive,
  scale: number,
  origin: Vec2
): OmrailSegment | null {
  const localPt = (x: number, y: number): Vec2 => ({
    x: round(x * scale - origin.x),
    y: round(y * scale - origin.y),
  });

  if (prim.type === "line") {
    const p0 = prim.start ?? prim.p0;
    const p1 = prim.end ?? prim.p1;
    const x1 = p0 ? p0.x : prim.x1;
    const y1 = p0 ? p0.y : prim.y1;
    const x2 = p1 ? p1.x : prim.x2;
    const y2 = p1 ? p1.y : prim.y2;
    if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) return null;
    return { type: "line", start: localPt(x1, y1), end: localPt(x2, y2) };
  }

  if (prim.type === "arc") {
    const cx = prim.center ? prim.center.x : prim.cx;
    const cy = prim.center ? prim.center.y : prim.cy;
    const r = prim.radiusMm ?? prim.radius ?? prim.r;
    const startDeg = prim.startDeg ?? prim.startAngle;
    let sweepDeg = prim.sweepDeg ?? prim.sweepAngle;
    if (sweepDeg === undefined && startDeg !== undefined && prim.endAngle !== undefined) {
      sweepDeg = prim.endAngle - startDeg;
    }
    if (cx === undefined || cy === undefined || r === undefined || r <= 0 || startDeg === undefined || sweepDeg === undefined) {
      return null;
    }
    return {
      type: "arc",
      center: localPt(cx, cy),
      radiusMm: round(r * scale),
      startDeg: round(startDeg),
      sweepDeg: round(sweepDeg),
    };
  }

  if (prim.type === "bezier") {
    const a = prim.cp1 ?? prim.p0;
    const b = prim.cp2 ?? prim.p1;
    const c = prim.cp3 ?? prim.p2;
    const d = prim.cp4 ?? prim.p3;
    if (!a || !b || !c || !d) return null;
    return {
      type: "bezier",
      p0: localPt(a.x, a.y),
      p1: localPt(b.x, b.y),
      p2: localPt(c.x, c.y),
      p3: localPt(d.x, d.y),
    };
  }

  return null;
}

function normalizeEndpointsMap(
  raw: OmrifEndpoint[] | Record<string, OmrifEndpoint> | undefined
): Map<string, OmrifEndpoint> {
  const map = new Map<string, OmrifEndpoint>();
  if (!raw) return map;
  if (Array.isArray(raw)) {
    raw.forEach((ep, idx) => {
      const id = ep.id !== undefined ? String(ep.id) : `ep${idx}`;
      map.set(id, { ...ep, id });
    });
  } else {
    for (const [key, ep] of Object.entries(raw)) {
      const id = ep.id !== undefined ? String(ep.id) : key;
      map.set(id, { ...ep, id });
    }
  }
  return map;
}

function normalizeConnectionPair(conn: OmrifConnection): [string, string] | null {
  if (Array.isArray(conn) && conn.length === 2) {
    return [String(conn[0]), String(conn[1])];
  }
  if ("a" in conn && "b" in conn) return [String(conn.a), String(conn.b)];
  if ("from" in conn && "to" in conn) return [String(conn.from), String(conn.to)];
  if ("endpoint1" in conn && "endpoint2" in conn) return [String(conn.endpoint1), String(conn.endpoint2)];
  return null;
}

function inferTrackKind(part: OmrifPart, epCount: number, segs: OmrailSegment[]): OmrailTrackKind {
  const t = (part.type ?? part.name ?? "").toUpperCase();
  if (t.includes("TURNTABLE")) return "TURNTABLE";
  if (t.includes("BUFFER") || epCount === 1) return "BUFFER";
  if (t.includes("DOUBLE_SLIP") || t.includes("DKW")) return "DOUBLE_SLIP";
  if (t.includes("SINGLE_SLIP") || t.includes("EKW")) return "SINGLE_SLIP";
  if (t.includes("THREE_WAY") || t.includes("3-WAY")) return "THREE_WAY";
  if (t.includes("CROSS") || epCount === 4) return "CROSSING";
  if (t.includes("TURNOUT") || t.includes("SWITCH") || t.includes("WEICHE") || epCount === 3) return "TURNOUT";
  if (segs.length > 0 && segs.every((s) => s.type === "arc")) return "CURVE";
  if (segs.length > 0 && segs.every((s) => s.type === "line")) return "STRAIGHT";
  return "OTHER";
}

function inferStructureAndHidden(raw?: string): { structure?: "SURFACE" | "BRIDGE" | "TUNNEL"; hidden?: boolean } {
  if (!raw) return {};
  const u = raw.trim().toUpperCase();
  if (u === "SURFACE" || u === "BRIDGE" || u === "TUNNEL") return { structure: u };
  if (u === "HIDDEN" || u.includes("HIDDEN") || u.includes("VERDECKT")) return { hidden: true };
  if (u.includes("TUNNEL")) return { structure: "TUNNEL" };
  if (u.includes("BRIDGE") || u.includes("BRUECKE") || u.includes("BRÜCKE")) return { structure: "BRIDGE" };
  return {};
}

function chainSegmentsBetween(
  pool: OmrailSegment[],
  fromPt: Vec2,
  toPt: Vec2,
  toleranceMm = 0.5
): OmrailSegment[] | null {
  if (pool.length === 0) return null;

  for (const seg of pool) {
    const s = segmentStart(seg);
    const e = segmentEnd(seg);
    if (dist(s, fromPt) <= toleranceMm && dist(e, toPt) <= toleranceMm) return [seg];
    if (dist(e, fromPt) <= toleranceMm && dist(s, toPt) <= toleranceMm) return [reverseSegment(seg)];
  }

  const used = new Array<boolean>(pool.length).fill(false);
  const path: OmrailSegment[] = [];

  const dfs = (cur: Vec2): boolean => {
    if (path.length > 0 && dist(cur, toPt) <= toleranceMm) return true;
    for (let i = 0; i < pool.length; i++) {
      if (used[i]) continue;
      const seg = pool[i];
      const s = segmentStart(seg);
      const e = segmentEnd(seg);
      if (dist(s, cur) <= toleranceMm) {
        used[i] = true;
        path.push(seg);
        if (dfs(e)) return true;
        path.pop();
        used[i] = false;
      } else if (dist(e, cur) <= toleranceMm) {
        used[i] = true;
        path.push(reverseSegment(seg));
        if (dfs(s)) return true;
        path.pop();
        used[i] = false;
      }
    }
    return false;
  };

  return dfs(fromPt) ? path : null;
}

function parseScaleCode(raw?: string): { scale: string; scaleRatio: number; gaugeMm: number } {
  if (!raw) return { scale: "N", scaleRatio: 160, gaugeMm: 9.0 };
  const trimmed = raw.trim();
  const ratioMatch = /^1\s*[:/]\s*(\d+(?:\.\d+)?)$/.exec(trimmed);
  if (ratioMatch) {
    const r = Number(ratioMatch[1]);
    for (const [code, info] of Object.entries(SCALE_DEFAULTS)) {
      if (Math.abs(info.scaleRatio - r) < 0.6) {
        return { scale: code === "HO" ? "H0" : code, scaleRatio: info.scaleRatio, gaugeMm: info.gaugeMm };
      }
    }
    return { scale: "OTHER", scaleRatio: r, gaugeMm: 9.0 };
  }
  const upper = trimmed.toUpperCase();
  if (VALID_SCALES.has(upper) && upper in SCALE_DEFAULTS) {
    const info = SCALE_DEFAULTS[upper];
    return { scale: upper === "HO" ? "H0" : upper, scaleRatio: info.scaleRatio, gaugeMm: info.gaugeMm };
  }
  return { scale: "N", scaleRatio: 160, gaugeMm: 9.0 };
}

function convertOfficialOmrifToOmrail(omrifDoc: OmrifDocument, options: OmrifToOmrailOptions): OmrailLayoutDoc {
  const layout = omrifDoc.layout ?? {};
  const attrs = layout.attributes ?? {};
  const factor = unitToMmFactor(attrs.units);
  // Official OMRIF v1.0: length = horizontal X, width = vertical Y (Y-down!)
  const boardLengthRaw = attrs.length ?? attrs.width ?? 200;
  const boardDepthRaw = attrs.length !== undefined ? (attrs.width ?? 100) : (attrs.height ?? 100);
  const endpointsMap = normalizeEndpointsMap(layout.endpoints);
  const parts = layout.parts ?? [];

  const widthsMm: number[] = [];
  const customTracks: OmrailTrackItem[] = [];
  const tracks: OmrailPlacedTrack[] = [];
  const endpointToTrackEnd = new Map<string, OmrailTrackEnd>();
  const partIdToTrackId = new Map<string, string>();
  const partAvgZ = new Map<string, number>();
  const sectionToTrackIds = new Map<string, Set<string>>();

  for (let pIdx = 0; pIdx < parts.length; pIdx++) {
    const part = parts[pIdx];
    const pa = part.attributes;
    const rawId = pa ? String(pa.id) : String(part.id ?? pIdx + 1);
    const sanitizedTrackId = `t-${sanitizeSlug(rawId, String(pIdx + 1))}`;
    const artSlug = `omrif-${sanitizeArticle(rawId, String(pIdx + 1))}`;
    const trackRef = `custom:${artSlug}`;

    partIdToTrackId.set(rawId, sanitizedTrackId);
    if (pa?.guid) partIdToTrackId.set(pa.guid, sanitizedTrackId);

    const epIds = (part["endpoint-ids"] ?? part.endpoints ?? []).map(String);
    const partEps = epIds.map((eid) => endpointsMap.get(eid)).filter((e): e is OmrifEndpoint => Boolean(e));

    // Local origin in world mm (Y-up)
    let origin: Vec2 = { x: 0, y: 0 };
    if (partEps.length > 0 && Array.isArray(partEps[0].coord)) {
      origin = {
        x: round(partEps[0].coord[0] * factor),
        y: round((boardDepthRaw - partEps[0].coord[1]) * factor),
      };
    }

    const officialDraw = part.drawing && !Array.isArray(part.drawing) ? (part.drawing as OmrifOfficialDrawing) : null;
    const drawSegs = convertOfficialDrawing(officialDraw, factor, boardDepthRaw, origin, widthsMm);

    const ports: OmrailPort[] = [];
    const epIdToPortId = new Map<string, string>();
    const portHeightsMm: Record<string, number> = {};
    let hasPortHeights = false;
    let zSum = 0;
    let zCount = 0;

    partEps.forEach((ep, i) => {
      const portId = i < 26 ? String.fromCharCode(97 + i) : `p${i}`;
      const coord = Array.isArray(ep.coord) ? ep.coord : [ep.x ?? 0, ep.y ?? 0];
      const wx = round(coord[0] * factor);
      const wy = round((boardDepthRaw - coord[1]) * factor);
      const headingDeg = round(normalizeDeg((ep.direction ?? 0) + 90));
      ports.push({
        id: portId,
        x: round(wx - origin.x),
        y: round(wy - origin.y),
        headingDeg,
      });
      const epKey = String(ep.id ?? epIds[i]);
      epIdToPortId.set(epKey, portId);
      endpointToTrackEnd.set(epKey, { trackId: sanitizedTrackId, port: portId });
      if (coord.length >= 3 && Number.isFinite(coord[2])) {
        const z = round(coord[2] * factor);
        portHeightsMm[portId] = z;
        hasPortHeights = true;
        zSum += z;
        zCount++;
      }
    });
    partAvgZ.set(sanitizedTrackId, zCount > 0 ? zSum / zCount : 0);

    const portById = new Map<string, OmrailPort>(ports.map((p) => [p.id, p]));
    const paths: OmrailPath[] = [];

    const addPath = (fromPortId: string, toPortId: string, segs: OmrailSegment[], pathId?: string): void => {
      const fp = portById.get(fromPortId);
      const tp = portById.get(toPortId);
      let finalSegs = segs;
      if (fp && tp && fromPortId !== toPortId) {
        if (finalSegs.length === 0) {
          finalSegs = [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
        } else {
          // Ensure route endpoints satisfy <= 0.5 mm continuity
          const first = segmentStart(finalSegs[0]);
          const last = segmentEnd(finalSegs[finalSegs.length - 1]);
          const dFwd = dist(first, fp) + dist(last, tp);
          const dRev = dist(first, tp) + dist(last, fp);
          if (Math.min(dFwd, dRev) > 0.5) {
            const chained = chainSegmentsBetween(finalSegs, fp, tp, 0.5);
            finalSegs = chained ?? [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
          }
          // Check internal segment gaps
          for (let s = 1; s < finalSegs.length; s++) {
            if (dist(segmentEnd(finalSegs[s - 1]), segmentStart(finalSegs[s])) > 0.5) {
              finalSegs = [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
              break;
            }
          }
        }
      }
      const len = finalSegs.reduce((acc, s) => acc + segmentLength(s), 0);
      paths.push({
        id: pathId ?? `p${paths.length}`,
        from: fromPortId,
        to: toPortId,
        lengthMm: round(len, 2),
        segments: finalSegs,
      });
    };

    const routeSeen = new Set<string>();
    for (const route of part.routes ?? []) {
      if (route.section !== undefined) {
        const secKey = String(route.section);
        const set = sectionToTrackIds.get(secKey) ?? new Set<string>();
        set.add(sanitizedTrackId);
        sectionToTrackIds.set(secKey, set);
      }
      const fromPortId = epIdToPortId.get(String(route.from));
      const toPortId = epIdToPortId.get(String(route.to));
      if (!fromPortId || !toPortId) continue;
      // Deduplicate reverse duplicate routes (e.g. a->b and b->a)
      const rk = [fromPortId, toPortId].sort().join("-");
      if (routeSeen.has(rk)) continue;
      routeSeen.add(rk);

      const fp = portById.get(fromPortId)!;
      const tp = portById.get(toPortId)!;
      let segs = convertOfficialRouteSegs(route.route, factor, boardDepthRaw, origin);
      if (segs.length === 0) {
        segs = chainSegmentsBetween(drawSegs, fp, tp, 0.5) ?? [];
      }
      addPath(fromPortId, toPortId, segs, route.id);
    }

    if (paths.length === 0 && ports.length >= 2) {
      const fp = ports[0];
      const tp = ports[1];
      const chained = chainSegmentsBetween(drawSegs, fp, tp, 0.5);
      addPath(fp.id, tp.id, chained ?? []);
    } else if (paths.length === 0 && ports.length === 1) {
      const fp = ports[0];
      const attached = drawSegs.find(
        (s) => dist(segmentStart(s), fp) <= 0.5 || dist(segmentEnd(s), fp) <= 0.5
      );
      addPath(fp.id, fp.id, attached ? [attached] : [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: fp.x, y: fp.y } }]);
    }

    const kind = mapOfficialTypeToKind(pa?.type, ports.length, drawSegs);
    const states =
      (kind === "TURNOUT" || kind === "THREE_WAY" || kind === "DOUBLE_SLIP" || kind === "SINGLE_SLIP") && paths.length >= 2
        ? paths.map((p, idx) => ({ id: p.id || `s${idx}`, activePaths: [p.id] }))
        : undefined;

    const customItem: OmrailTrackItem = {
      id: trackRef,
      article: artSlug,
      name: pa?.label?.trim() || `${pa?.type ?? "track"} #${rawId}`,
      kind,
      geometry: {
        ports,
        paths,
        ...(states ? { states } : {}),
      },
    };
    customTracks.push(customItem);

    const structure: OmrailPlacedTrack["structure"] = pa?.bridge ? "BRIDGE" : undefined;
    const hidden = pa?.hidden ? true : undefined;

    tracks.push({
      id: sanitizedTrackId,
      ...(pa?.guid ? { guid: pa.guid } : {}),
      trackRef,
      pose: { x: origin.x, y: origin.y, headingDeg: 0 },
      ...(hasPortHeights ? { portHeightsMm } : {}),
      ...(structure ? { structure } : {}),
      ...(hidden ? { hidden } : {}),
    });
  }

  const connections: Array<{ a: OmrailTrackEnd; b: OmrailTrackEnd }> = [];
  for (const rawConn of layout.connections ?? []) {
    const pair = normalizeConnectionPair(rawConn);
    if (!pair) continue;
    const endA = endpointToTrackEnd.get(pair[0]);
    const endB = endpointToTrackEnd.get(pair[1]);
    if (endA && endB) connections.push({ a: endA, b: endB });
  }

  const blocks: OmrailBlock[] = [];
  for (const sec of layout.sections ?? []) {
    const secKey = String(sec.id);
    const trackIds = sectionToTrackIds.get(secKey);
    if (!trackIds || trackIds.size === 0) continue;
    blocks.push({
      id: `sec-${sanitizeSlug(secKey, String(blocks.length + 1))}`,
      trackIds: Array.from(trackIds),
      ...(sec.name ? { name: sec.name } : {}),
    });
  }

  widthsMm.sort((a, b) => a - b);
  const medianGauge = widthsMm.length > 0 ? widthsMm[Math.floor(widthsMm.length / 2)] : 0;
  const inferred = options.scale ? parseScaleCode(options.scale) : inferScaleFromMedianGauge(medianGauge);

  const profiles: { required: string[]; optional?: string[] } = {
    required: ["topology"],
    ...(blocks.length > 0 ? { optional: ["digital"] } : {}),
  };

  return {
    $schema: "https://openmodelrail.org/schema/v0.1/layout.schema.json",
    omrail: "0.1.0",
    kind: "layout",
    id: sanitizeSlug(options.id ?? attrs.name ?? "omrif-import", "omrif-import"),
    name: options.name ?? attrs.name ?? "Imported OMRIF v1.0 Layout",
    lang: options.lang ?? "en",
    ...(options.license ? { license: options.license } : {}),
    createdBy: { app: "omrail-omrif-convert", version: "0.1.0" },
    scale: inferred.scale,
    scaleRatio: options.scaleRatio ?? inferred.scaleRatio,
    gaugeMm: options.gaugeMm ?? inferred.gaugeMm,
    profiles,
    board: {
      xMm: 0,
      yMm: 0,
      widthMm: Math.max(100, round(boardLengthRaw * factor)),
      depthMm: Math.max(100, round(boardDepthRaw * factor)),
    },
    customTracks,
    tracks,
    ...(connections.length > 0 ? { connections } : {}),
    ...(blocks.length > 0 ? { digital: { blocks } } : {}),
  };
}

export function omrifToOmrail(omrifDoc: OmrifDocument, options: OmrifToOmrailOptions = {}): OmrailLayoutDoc {
  if (isOfficialOmrif(omrifDoc)) {
    return convertOfficialOmrifToOmrail(omrifDoc, options);
  }

  const layout = omrifDoc.layout ?? {};
  const attrs = layout.attributes ?? {};
  const scaleFactor = unitToMmFactor(attrs.units);
  const endpointsMap = normalizeEndpointsMap(layout.endpoints);
  const parts = layout.parts ?? [];

  const parsedScale = parseScaleCode(options.scale ?? attrs.scale);
  const scaleRatio = options.scaleRatio ?? parsedScale.scaleRatio;
  const gaugeMm = options.gaugeMm ?? (attrs.gauge ? round(attrs.gauge * scaleFactor) : parsedScale.gaugeMm);

  const customTracks: OmrailTrackItem[] = [];
  const tracks: OmrailPlacedTrack[] = [];
  const endpointToTrackEnd = new Map<string, OmrailTrackEnd>();
  const partIdToTrackId = new Map<string, string>();
  const partSectionMap = new Map<string, string[]>();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const expand = (x: number, y: number): void => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  for (let pIdx = 0; pIdx < parts.length; pIdx++) {
    const part = parts[pIdx];
    const partIdStr = String(part.id ?? pIdx + 1);
    const partEpIds = (part.endpoints ?? []).map(String);
    const partEps = partEpIds.map((eid) => endpointsMap.get(eid)).filter((e): e is OmrifEndpoint => Boolean(e));

    let origin: Vec2 = { x: 0, y: 0 };
    if (partEps.length > 0 && partEps[0].x !== undefined && partEps[0].y !== undefined) {
      origin = { x: round(partEps[0].x * scaleFactor), y: round(partEps[0].y * scaleFactor) };
    } else if (Array.isArray(part.drawing) && part.drawing.length > 0) {
      const dummy = convertDrawingPrimitive(part.drawing[0], scaleFactor, { x: 0, y: 0 });
      if (dummy) origin = segmentStart(dummy);
    }

    const sanitizedTrackId = `t-${sanitizeSlug(partIdStr, String(pIdx + 1))}`;
    const artSlug = `omrif-${sanitizeArticle(partIdStr, String(pIdx + 1))}`;
    const trackRef = `custom:${artSlug}`;
    partIdToTrackId.set(partIdStr, sanitizedTrackId);
    if (part.guid) partIdToTrackId.set(part.guid, sanitizedTrackId);

    const drawingSegs: OmrailSegment[] = [];
    if (Array.isArray(part.drawing)) {
      for (const prim of part.drawing) {
        const seg = convertDrawingPrimitive(prim, scaleFactor, origin);
        if (seg) drawingSegs.push(seg);
      }
    }

    const ports: OmrailPort[] = [];
    const epIdToPortId = new Map<string, string>();
    const portHeightsMm: Record<string, number> = {};
    let hasPortHeights = false;

    partEps.forEach((ep, i) => {
      const actualId = i < 26 ? String.fromCharCode(97 + i) : `p${i}`;
      const wx = round((ep.x ?? 0) * scaleFactor);
      const wy = round((ep.y ?? 0) * scaleFactor);
      expand(wx, wy);
      const lx = round(wx - origin.x);
      const ly = round(wy - origin.y);
      const headingDeg = round(ep.angle ?? ep.headingDeg ?? 0);
      ports.push({ id: actualId, x: lx, y: ly, headingDeg });
      const epKey = String(ep.id ?? partEpIds[i]);
      epIdToPortId.set(epKey, actualId);
      endpointToTrackEnd.set(epKey, { trackId: sanitizedTrackId, port: actualId });
      if (ep.z !== undefined) {
        portHeightsMm[actualId] = round(ep.z * scaleFactor);
        hasPortHeights = true;
      }
    });

    if (ports.length === 0 && drawingSegs.length > 0) {
      const s = segmentStart(drawingSegs[0]);
      const e = segmentEnd(drawingSegs[drawingSegs.length - 1]);
      ports.push({ id: "a", x: round(s.x), y: round(s.y), headingDeg: 180 });
      ports.push({ id: "b", x: round(e.x), y: round(e.y), headingDeg: 0 });
    }

    const paths: OmrailPath[] = [];
    const portById = new Map<string, OmrailPort>(ports.map((p) => [p.id, p]));

    const addPath = (fromPortId: string, toPortId: string, segs: OmrailSegment[], pathId?: string): void => {
      const len = segs.reduce((acc, s) => acc + segmentLength(s), 0);
      paths.push({
        id: pathId ?? `p${paths.length}`,
        from: fromPortId,
        to: toPortId,
        lengthMm: round(len, 2),
        segments: segs,
      });
    };

    if (part.routes && part.routes.length > 0) {
      for (const route of part.routes) {
        const fromPortId = epIdToPortId.get(String(route.from));
        const toPortId = epIdToPortId.get(String(route.to));
        if (!fromPortId || !toPortId) continue;
        const fp = portById.get(fromPortId)!;
        const tp = portById.get(toPortId)!;
        let segs: OmrailSegment[] | null = null;
        if (route.drawing && route.drawing.length > 0) {
          const rSegs = route.drawing
            .map((d) => convertDrawingPrimitive(d, scaleFactor, origin))
            .filter((s): s is OmrailSegment => Boolean(s));
          segs = chainSegmentsBetween(rSegs, { x: fp.x, y: fp.y }, { x: tp.x, y: tp.y });
        }
        if (!segs) segs = chainSegmentsBetween(drawingSegs, { x: fp.x, y: fp.y }, { x: tp.x, y: tp.y });
        if (!segs) segs = [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
        addPath(fromPortId, toPortId, segs, route.id);
      }
    } else if (ports.length >= 2) {
      const fp = ports[0];
      const tp = ports[1];
      const segs =
        chainSegmentsBetween(drawingSegs, { x: fp.x, y: fp.y }, { x: tp.x, y: tp.y }) ??
        (drawingSegs.length > 0
          ? drawingSegs
          : [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }]);
      addPath(fp.id, tp.id, segs);
    } else if (ports.length === 1) {
      const fp = ports[0];
      const segs: OmrailSegment[] =
        drawingSegs.length > 0 ? drawingSegs : [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: fp.x, y: fp.y } }];
      addPath(fp.id, fp.id, segs);
    }

    const kind = inferTrackKind(part, ports.length, drawingSegs);
    const states =
      (kind === "TURNOUT" || kind === "THREE_WAY" || kind === "DOUBLE_SLIP" || kind === "SINGLE_SLIP") && paths.length >= 2
        ? paths.map((p, idx) => ({ id: p.id || `s${idx}`, activePaths: [p.id] }))
        : undefined;

    customTracks.push({
      id: trackRef,
      article: artSlug,
      name: part.name ?? part.partno ?? `OMRIF Part ${partIdStr}`,
      kind,
      geometry: {
        ports,
        paths,
        ...(states ? { states } : {}),
      },
      ...(part.partno ? { externalRefs: { omrif: part.partno } } : {}),
    });

    const { structure, hidden } = inferStructureAndHidden(part.structure ?? part.layer);
    tracks.push({
      id: sanitizedTrackId,
      ...(part.guid ? { guid: part.guid } : {}),
      trackRef,
      pose: { x: origin.x, y: origin.y, headingDeg: 0 },
      ...(hasPortHeights ? { portHeightsMm } : {}),
      ...(structure ? { structure } : {}),
      ...(hidden ? { hidden } : {}),
    });

    if (part.section !== undefined) {
      const secKey = String(part.section);
      const list = partSectionMap.get(secKey) ?? [];
      list.push(sanitizedTrackId);
      partSectionMap.set(secKey, list);
    }
  }

  const connections: Array<{ a: OmrailTrackEnd; b: OmrailTrackEnd }> = [];
  for (const rawConn of layout.connections ?? []) {
    const pair = normalizeConnectionPair(rawConn);
    if (!pair) continue;
    const endA = endpointToTrackEnd.get(pair[0]);
    const endB = endpointToTrackEnd.get(pair[1]);
    if (endA && endB) connections.push({ a: endA, b: endB });
  }

  const blocks: OmrailBlock[] = [];
  for (const sec of layout.sections ?? []) {
    const secKey = String(sec.id);
    const trackIds = new Set<string>();
    for (const pid of sec.parts ?? []) {
      const tid = partIdToTrackId.get(String(pid));
      if (tid) trackIds.add(tid);
    }
    for (const eid of sec.endpoints ?? []) {
      const end = endpointToTrackEnd.get(String(eid));
      if (end) trackIds.add(end.trackId);
    }
    for (const tid of partSectionMap.get(secKey) ?? []) {
      trackIds.add(tid);
    }
    if (trackIds.size === 0) continue;
    blocks.push({
      id: sanitizeSlug(secKey, `blk${blocks.length + 1}`),
      trackIds: Array.from(trackIds),
      ...(sec.name ? { name: sec.name } : {}),
    });
  }

  const profiles: { required: string[]; optional?: string[] } = {
    required: ["topology"],
    ...(blocks.length > 0 ? { optional: ["digital"] } : {}),
  };

  let board: OmrailLayoutDoc["board"] | undefined;
  if (attrs.width && attrs.width > 0 && attrs.height && attrs.height > 0) {
    board = {
      xMm: Number.isFinite(minX) ? round(Math.min(0, minX)) : 0,
      yMm: Number.isFinite(minY) ? round(Math.min(0, minY)) : 0,
      widthMm: round(attrs.width * scaleFactor),
      depthMm: round(attrs.height * scaleFactor),
    };
  } else if (Number.isFinite(minX)) {
    board = {
      xMm: round(minX),
      yMm: round(minY),
      widthMm: Math.max(100, round(maxX - minX)),
      depthMm: Math.max(100, round(maxY - minY)),
    };
  }

  return {
    $schema: "https://openmodelrail.org/schema/v0.1/layout.schema.json",
    omrail: "0.1.0",
    kind: "layout",
    id: sanitizeSlug(options.id ?? attrs.name ?? "omrif-import", "omrif-import"),
    name: options.name ?? attrs.name ?? "Imported OMRIF Layout",
    ...(attrs.description ? { description: attrs.description } : {}),
    lang: options.lang ?? "en",
    ...(options.license ? { license: options.license } : {}),
    createdBy: { app: "omrail-omrif-convert", version: "0.1.0" },
    scale: parsedScale.scale,
    scaleRatio,
    gaugeMm,
    profiles,
    ...(board ? { board } : {}),
    customTracks,
    tracks,
    ...(connections.length > 0 ? { connections } : {}),
    ...(blocks.length > 0 ? { digital: { blocks } } : {}),
  };
}

function segmentToOmrifDrawing(seg: OmrailSegment, pose: Pose2D): OmrifDrawingPrimitive {
  if (seg.type === "line") {
    const start = transformPoint(seg.start, pose);
    const end = transformPoint(seg.end, pose);
    return { type: "line", x1: start.x, y1: start.y, x2: end.x, y2: end.y };
  }
  if (seg.type === "bezier") {
    return {
      type: "bezier",
      cp1: transformPoint(seg.p0, pose),
      cp2: transformPoint(seg.p1, pose),
      cp3: transformPoint(seg.p2, pose),
      cp4: transformPoint(seg.p3, pose),
    };
  }
  const center = transformPoint(seg.center, pose);
  return {
    type: "arc",
    cx: center.x,
    cy: center.y,
    r: round(seg.radiusMm),
    startAngle: round(seg.startDeg + pose.headingDeg),
    sweepAngle: round(seg.sweepDeg),
  };
}

export interface OmrailToOmrifOptions {
  allowPartialExport?: boolean;
}

export interface OmrifExportWarning {
  code:
    | "W_MISSING_TRACK_CATALOG"
    | "W_DROPPED_CONNECTION"
    | "W_OMRIF_SECTION_BOUNDS_LOST"
    | "W_OVERLAPPING_BLOCK_SECTION"
    | "W_OMRIF_MULTIGAUGE_LOST";
  message: string;
}

export interface OmrifExportReport {
  document: OmrifDocument;
  warnings: OmrifExportWarning[];
  missingTrackRefs: Array<{ trackId: string; trackRef: string }>;
  droppedConnections: Array<{ index: number; a: string; b: string; reason: string }>;
}

function vecAngleDeg(dx: number, dy: number): number {
  return normalizeDeg(radToDeg(Math.atan2(dy, dx)));
}

function segmentStartOutwardDeg(seg: OmrailSegment): number {
  if (seg.type === "line") {
    return vecAngleDeg(seg.start.x - seg.end.x, seg.start.y - seg.end.y);
  }
  if (seg.type === "arc") {
    const travelDeg = seg.startDeg + (seg.sweepDeg >= 0 ? 90 : -90);
    return normalizeDeg(travelDeg + 180);
  }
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
  return normalizeDeg(vecAngleDeg(dx, dy) + 180);
}

function segmentEndOutwardDeg(seg: OmrailSegment): number {
  if (seg.type === "line") {
    return vecAngleDeg(seg.end.x - seg.start.x, seg.end.y - seg.start.y);
  }
  if (seg.type === "arc") {
    return normalizeDeg(seg.startDeg + seg.sweepDeg + (seg.sweepDeg >= 0 ? 90 : -90));
  }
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

export interface EffectivePlacedGeometry {
  ports: Map<string, { x: number; y: number; headingDeg: number }>;
  paths: Array<{ id: string; from: string; to: string; lengthMm: number; segments: OmrailSegment[] }>;
}

export function resolvePlacedTrackGeometry(
  pt: OmrailPlacedTrack,
  item?: OmrailTrackItem
): EffectivePlacedGeometry {
  const pose = pt.pose ?? { x: 0, y: 0, headingDeg: 0 };
  const ports = new Map<string, { x: number; y: number; headingDeg: number }>();

  const hasSegments = !!(pt.segments && pt.segments.length > 0);
  const pathSegKeys = pt.pathSegments ? Object.keys(pt.pathSegments) : [];
  const hasPathSegments = pathSegKeys.length > 0;

  if (hasSegments && hasPathSegments) {
    throw new Error(`track '${pt.id}': cannot specify both 'segments' and 'pathSegments'`);
  }

  if (hasPathSegments && pt.pathSegments) {
    if (item) {
      const validIds = new Set(item.geometry.paths.map((p, idx) => p.id ?? `p${idx}`));
      for (const k of pathSegKeys) {
        if (!validIds.has(k)) {
          throw new Error(`track '${pt.id}': pathSegments key '${k}' does not exist in '${item.id}'`);
        }
      }
      for (const port of item.geometry.ports) {
        const wp = transformPoint({ x: port.x, y: port.y }, pose);
        ports.set(port.id, {
          x: wp.x,
          y: wp.y,
          headingDeg: round(normalizeDeg(port.headingDeg + pose.headingDeg)),
        });
      }
      const paths = item.geometry.paths.map((p, idx) => {
        const pid = p.id ?? `p${idx}`;
        const overrideSegs = pt.pathSegments?.[pid];
        if (overrideSegs && overrideSegs.length > 0) {
          const firstSeg = overrideSegs[0];
          const lastSeg = overrideSegs[overrideSegs.length - 1];
          const startWorld = transformPoint(segmentStart(firstSeg), pose);
          const endWorld = transformPoint(segmentEnd(lastSeg), pose);
          const len = overrideSegs.reduce((s, seg) => s + segmentLength(seg), 0);
          ports.set(p.from, {
            x: startWorld.x,
            y: startWorld.y,
            headingDeg: round(normalizeDeg(segmentStartOutwardDeg(firstSeg) + pose.headingDeg)),
          });
          ports.set(p.to, {
            x: endWorld.x,
            y: endWorld.y,
            headingDeg: round(normalizeDeg(segmentEndOutwardDeg(lastSeg) + pose.headingDeg)),
          });
          return { id: pid, from: p.from, to: p.to, lengthMm: len, segments: overrideSegs };
        }
        return { id: pid, from: p.from, to: p.to, lengthMm: p.lengthMm, segments: p.segments };
      });
      return { ports, paths };
    }
    const paths: Array<{ id: string; from: string; to: string; lengthMm: number; segments: OmrailSegment[] }> = [];
    for (const [pid, segs] of Object.entries(pt.pathSegments)) {
      if (!segs || segs.length === 0) continue;
      const firstSeg = segs[0];
      const lastSeg = segs[segs.length - 1];
      const fromId = `${pid}:a`;
      const toId = `${pid}:b`;
      const startWorld = transformPoint(segmentStart(firstSeg), pose);
      const endWorld = transformPoint(segmentEnd(lastSeg), pose);
      const len = segs.reduce((s, seg) => s + segmentLength(seg), 0);
      ports.set(fromId, {
        x: startWorld.x,
        y: startWorld.y,
        headingDeg: round(normalizeDeg(segmentStartOutwardDeg(firstSeg) + pose.headingDeg)),
      });
      ports.set(toId, {
        x: endWorld.x,
        y: endWorld.y,
        headingDeg: round(normalizeDeg(segmentEndOutwardDeg(lastSeg) + pose.headingDeg)),
      });
      paths.push({ id: pid, from: fromId, to: toId, lengthMm: len, segments: segs });
    }
    return { ports, paths };
  }

  if (pt.segments && pt.segments.length > 0) {
    if (item && item.geometry.paths.length > 1) {
      throw new Error(
        `track '${pt.id}': segments override cannot be mapped unambiguously onto multi-path catalog item '${item.id}'`
      );
    }
    const basePath = item?.geometry.paths[0];
    const fromId = basePath?.from ?? "a";
    const toId = basePath?.to ?? "b";
    const pathId = basePath?.id ?? "p0";
    const firstSeg = pt.segments[0];
    const lastSeg = pt.segments[pt.segments.length - 1];
    const startWorld = transformPoint(segmentStart(firstSeg), pose);
    const endWorld = transformPoint(segmentEnd(lastSeg), pose);
    const len = pt.segments.reduce((s, seg) => s + segmentLength(seg), 0);

    ports.set(fromId, {
      x: startWorld.x,
      y: startWorld.y,
      headingDeg: round(normalizeDeg(segmentStartOutwardDeg(firstSeg) + pose.headingDeg)),
    });
    ports.set(toId, {
      x: endWorld.x,
      y: endWorld.y,
      headingDeg: round(normalizeDeg(segmentEndOutwardDeg(lastSeg) + pose.headingDeg)),
    });
    return {
      ports,
      paths: [{ id: pathId, from: fromId, to: toId, lengthMm: len, segments: pt.segments }],
    };
  }

  if (item) {
    for (const port of item.geometry.ports) {
      const wp = transformPoint({ x: port.x, y: port.y }, pose);
      ports.set(port.id, {
        x: wp.x,
        y: wp.y,
        headingDeg: round(normalizeDeg(port.headingDeg + pose.headingDeg)),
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

export function omrailToOmrifWithReport(
  layoutDoc: OmrailLayoutDoc,
  trackLookup: Map<string, OmrailTrackItem> = new Map(),
  options: OmrailToOmrifOptions = {}
): OmrifExportReport {
  const combinedLookup = new Map<string, OmrailTrackItem>(trackLookup);
  for (const ct of layoutDoc.customTracks ?? []) {
    combinedLookup.set(ct.id, ct);
  }

  const warnings: OmrifExportWarning[] = [];
  const missingTrackRefs: Array<{ trackId: string; trackRef: string }> = [];
  const droppedConnections: Array<{ index: number; a: string; b: string; reason: string }> = [];

  for (const pt of layoutDoc.tracks) {
    if (!combinedLookup.has(pt.trackRef)) {
      missingTrackRefs.push({ trackId: pt.id, trackRef: pt.trackRef });
    }
  }
  if (missingTrackRefs.length > 0 && !options.allowPartialExport) {
    const sample = missingTrackRefs
      .slice(0, 8)
      .map((m) => `${m.trackId} (${m.trackRef})`)
      .join(", ");
    throw new Error(
      `Cannot export complete OMRIF: missing ${missingTrackRefs.length} track catalog definition(s): ${sample}${missingTrackRefs.length > 8 ? ", ..." : ""}. Provide the required track catalogs or pass { allowPartialExport: true }.`
    );
  }
  for (const m of missingTrackRefs) {
    warnings.push({
      code: "W_MISSING_TRACK_CATALOG",
      message: `Missing track catalog definition for ${m.trackId} (${m.trackRef}); exported without catalog endpoints.`,
    });
  }

  const endpoints: OmrifEndpoint[] = [];
  const parts: OmrifPart[] = [];
  const trackPortToEpId = new Map<string, string>();
  const trackLengthMap = new Map<string, number>();
  const levelHeights = new Map<string, number>();
  for (const lvl of layoutDoc.levels ?? []) {
    if (lvl.id) levelHeights.set(lvl.id, lvl.heightMm);
  }

  for (const pt of layoutDoc.tracks) {
    const item = combinedLookup.get(pt.trackRef);
    const pose = pt.pose ?? { x: 0, y: 0, headingDeg: 0 };
    const eff = resolvePlacedTrackGeometry(pt, item);
    const epIds: string[] = [];
    const drawing: OmrifDrawingPrimitive[] = [];
    const routes: OmrifRoute[] = [];

    for (const [portId, worldPort] of eff.ports.entries()) {
      const epId = `${pt.id}:${portId}`;
      const z = pt.portHeightsMm?.[portId] ?? (pt.levelId ? levelHeights.get(pt.levelId) : undefined);
      endpoints.push({
        id: epId,
        x: worldPort.x,
        y: worldPort.y,
        ...(z !== undefined ? { z: round(z) } : {}),
        angle: worldPort.headingDeg,
      });
      epIds.push(epId);
      trackPortToEpId.set(`${pt.id}|${portId}`, epId);
    }

    let maxLen = 0;
    for (const path of eff.paths) {
      const routeDrawing = path.segments.map((s) => segmentToOmrifDrawing(s, pose));
      drawing.push(...routeDrawing);
      if (path.lengthMm > maxLen) maxLen = path.lengthMm;
      const fromEp = trackPortToEpId.get(`${pt.id}|${path.from}`);
      const toEp = trackPortToEpId.get(`${pt.id}|${path.to}`);
      if (fromEp && toEp) {
        routes.push({
          id: path.id,
          from: fromEp,
          to: toEp,
          length: round(path.lengthMm, 2),
          drawing: routeDrawing,
        });
      }
    }
    if (maxLen > 0) trackLengthMap.set(pt.id, maxLen);

    parts.push({
      id: pt.id,
      guid: pt.guid ?? pt.id,
      name: item?.name ?? pt.trackRef,
      type: item?.kind ?? "OTHER",
      partno: item?.article ?? pt.trackRef,
      ...(pt.structure ? { structure: pt.structure } : pt.hidden ? { structure: "HIDDEN" } : {}),
      endpoints: epIds,
      drawing,
      ...(routes.length > 0 ? { routes } : {}),
    });
  }

  const connections: OmrifConnection[] = [];
  const rawConns = layoutDoc.connections ?? [];
  for (let i = 0; i < rawConns.length; i++) {
    const conn = rawConns[i];
    const aKey = `${conn.a.trackId}.${conn.a.port}`;
    const bKey = `${conn.b.trackId}.${conn.b.port}`;
    const epA = trackPortToEpId.get(`${conn.a.trackId}|${conn.a.port}`);
    const epB = trackPortToEpId.get(`${conn.b.trackId}|${conn.b.port}`);
    if (epA && epB) {
      connections.push([epA, epB]);
    } else {
      const reason = !epA && !epB ? "both endpoints unresolved" : !epA ? `endpoint ${aKey} unresolved` : `endpoint ${bKey} unresolved`;
      droppedConnections.push({ index: i, a: aKey, b: bKey, reason });
      warnings.push({
        code: "W_DROPPED_CONNECTION",
        message: `connections[${i}] (${aKey} <-> ${bKey}) dropped: ${reason}`,
      });
    }
  }
  if (droppedConnections.length > 0 && !options.allowPartialExport) {
    throw new Error(
      `Cannot export complete OMRIF: ${droppedConnections.length} connection(s) could not be resolved. Pass { allowPartialExport: true } to export partially.`
    );
  }

  const sections: OmrifSection[] = [];
  for (const blk of layoutDoc.digital?.blocks ?? []) {
    const fullIds = new Set(blk.trackIds ?? []);
    const secList = blk.sections ?? [];
    const memberIds = [...new Set([...(blk.trackIds ?? []), ...secList.map((s) => s.trackId)])];
    const fullLen = [...fullIds].reduce((sum, tid) => sum + (trackLengthMap.get(tid) ?? 0), 0);
    let secLen = 0;
    for (const s of secList) {
      if (fullIds.has(s.trackId)) {
        warnings.push({
          code: "W_OVERLAPPING_BLOCK_SECTION",
          message: `Block '${blk.id}': track '${s.trackId}' is listed in both trackIds and sections; length counted once.`,
        });
      } else {
        secLen += s.toMm - s.fromMm;
      }
    }
    if (secList.length > 0) {
      const desc = secList.map((s) => `${s.trackId} [${s.fromMm}..${s.toMm} mm]`).join(", ");
      warnings.push({
        code: "W_OMRIF_SECTION_BOUNDS_LOST",
        message: `Block '${blk.id}': OMRIF v1.0 cannot represent partial track intervals; bounds lost for ${desc}.`,
      });
    }
    const computedLen = fullLen + secLen;
    sections.push({
      id: blk.id,
      ...(blk.name ? { name: blk.name } : {}),
      ...(computedLen > 0 ? { length: round(computedLen, 2) } : {}),
      parts: memberIds,
    });
  }

  const distinctGauges: number[] = [];
  const addGauge = (g?: number): void => {
    if (typeof g !== "number" || !Number.isFinite(g) || g <= 0) return;
    if (!distinctGauges.some((existing) => Math.abs(existing - g) <= 0.1)) {
      distinctGauges.push(g);
    }
  };
  addGauge(layoutDoc.gaugeMm);
  for (const g of layoutDoc.additionalGaugesMm ?? []) addGauge(g);
  for (const pt of layoutDoc.tracks) {
    const item = combinedLookup.get(pt.trackRef);
    if (!item) continue;
    addGauge(item.gaugeMm);
    for (const g of item.multiGauge?.gaugesMm ?? []) addGauge(g);
    for (const p of item.geometry.ports) addGauge(p.gaugeMm);
  }
  if (distinctGauges.length > 1) {
    warnings.push({
      code: "W_OMRIF_MULTIGAUGE_LOST",
      message: `Layout uses multiple track gauges (${distinctGauges.join(", ")} mm); OMRIF v1.0 only supports a single document-level gauge (${layoutDoc.gaugeMm} mm).`,
    });
  }

  const document: OmrifDocument = {
    version: "1.0",
    layout: {
      attributes: {
        name: layoutDoc.name,
        ...(layoutDoc.description ? { description: layoutDoc.description } : {}),
        units: "mm",
        ...(layoutDoc.board ? { width: layoutDoc.board.widthMm, height: layoutDoc.board.depthMm } : {}),
        scale: `1:${layoutDoc.scaleRatio}`,
        gauge: layoutDoc.gaugeMm,
      },
      endpoints,
      connections,
      parts,
      ...(sections.length > 0 ? { sections } : {}),
    },
  };

  return { document, warnings, missingTrackRefs, droppedConnections };
}

export function omrailToOmrif(
  layoutDoc: OmrailLayoutDoc,
  trackLookup: Map<string, OmrailTrackItem> = new Map(),
  options?: OmrailToOmrifOptions
): OmrifDocument {
  return omrailToOmrifWithReport(layoutDoc, trackLookup, options).document;
}
