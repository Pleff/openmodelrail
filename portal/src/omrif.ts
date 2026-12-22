import type { LayoutDoc, PathDef, PlacedTrack, PortDef, Pose2D, Segment, TrackItem, Vec2 } from "./svg.js";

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

export interface BrowserLayoutDoc extends LayoutDoc {
  $schema?: string;
  omrail: string;
  kind: "layout";
  description?: string;
  lang: string;
  license?: string;
  createdBy?: { app: string; version?: string };
  scale: string;
  scaleRatio: number;
  gaugeMm: number;
  profiles: { required: string[]; optional?: string[] };
  connections?: Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string } }>;
  digital?: {
    isolations?: Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string }; rails: string; railSide?: string }>;
    feeders?: string[];
    blocks?: Array<{ id: string; trackIds?: string[]; sections?: Array<{ id?: string; trackId: string; pathId?: string; fromMm: number; toMm: number; feedbackAddress?: number; feedbackBus?: string; role?: string }>; name?: string; feedbackAddress?: number; feedbackBus?: string }>;
    turnouts?: Array<{ trackId: string; address?: number; motorized?: boolean; decoderRef?: string }>;
    signals?: Array<{ id: string; at: { trackId: string; port?: string; pathId?: string; offsetMm?: number; direction?: string }; signalType: string; name?: string }>;
  };
}

export type DetectedFormat = "omrail" | "omrif-official" | "omrif-simple" | "unknown";

function round(n: number, digits = 3): number {
  const f = 10 ** digits;
  const r = Math.round(n * f) / f;
  return Object.is(r, -0) ? 0 : r;
}

function normDeg(deg: number): number {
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
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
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

export function evalCubicBezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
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

export function segmentStart(seg: Segment): Vec2 {
  if (seg.type === "line") return seg.start;
  if (seg.type === "bezier") return seg.p0;
  const rad = degToRad(seg.startDeg);
  return {
    x: seg.center.x + seg.radiusMm * Math.cos(rad),
    y: seg.center.y + seg.radiusMm * Math.sin(rad),
  };
}

export function segmentEnd(seg: Segment): Vec2 {
  if (seg.type === "line") return seg.end;
  if (seg.type === "bezier") return seg.p3;
  const rad = degToRad(seg.startDeg + seg.sweepDeg);
  return {
    x: seg.center.x + seg.radiusMm * Math.cos(rad),
    y: seg.center.y + seg.radiusMm * Math.sin(rad),
  };
}

export function segmentLength(seg: Segment): number {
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

function reverseSegment(seg: Segment): Segment {
  if (seg.type === "line") return { type: "line", start: { ...seg.end }, end: { ...seg.start } };
  if (seg.type === "bezier") {
    return { type: "bezier", p0: { ...seg.p3 }, p1: { ...seg.p2 }, p2: { ...seg.p1 }, p3: { ...seg.p0 } };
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

export function detectFormat(doc: unknown): DetectedFormat {
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return "unknown";
  const rec = doc as Record<string, unknown>;
  if (typeof rec.omrail === "string" && typeof rec.kind === "string") return "omrail";
  if (rec.layout && typeof rec.layout === "object" && !Array.isArray(rec.layout)) {
    const l = rec.layout as Record<string, unknown>;
    const eps = l.endpoints;
    if (Array.isArray(eps) && eps.length > 0 && Array.isArray((eps[0] as Record<string, unknown>).coord)) {
      return "omrif-official";
    }
    const parts = l.parts;
    if (Array.isArray(parts) && parts.length > 0) {
      const p0 = parts[0] as Record<string, unknown>;
      if (p0.attributes && typeof p0.attributes === "object") return "omrif-official";
      if (Array.isArray(p0["endpoint-ids"])) return "omrif-official";
      if (p0.drawing && !Array.isArray(p0.drawing) && typeof p0.drawing === "object") return "omrif-official";
    }
    if (Array.isArray(l.parts) || Array.isArray(l.endpoints)) return "omrif-simple";
  }
  return "unknown";
}

function inferScaleFromMedianGauge(medianGaugeMm: number): { scale: string; scaleRatio: number; gaugeMm: number } {
  if (medianGaugeMm <= 0) return { scale: "N", scaleRatio: 160, gaugeMm: 9.0 };
  const candidates = [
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

function mapOfficialKind(rawType: string | undefined, epCount: number, segs: Segment[]): string {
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
    case "transfertable":
    case "traverser":
      return "TRANSFERTABLE";
    default:
      if (epCount === 1) return "BUFFER";
      if (epCount === 4) return "CROSSING";
      if (epCount === 3) return "TURNOUT";
      if (segs.length > 0 && segs.every((s) => s.type === "arc")) return "CURVE";
      if (segs.length > 0 && segs.every((s) => s.type === "line")) return "STRAIGHT";
      return "OTHER";
  }
}

function chainSegmentsBetween(pool: Segment[], fromPt: Vec2, toPt: Vec2, tol = 0.5): Segment[] | null {
  if (pool.length === 0) return null;
  for (const seg of pool) {
    const s = segmentStart(seg);
    const e = segmentEnd(seg);
    if (dist(s, fromPt) <= tol && dist(e, toPt) <= tol) return [seg];
    if (dist(e, fromPt) <= tol && dist(s, toPt) <= tol) return [reverseSegment(seg)];
  }
  const used = new Array<boolean>(pool.length).fill(false);
  const path: Segment[] = [];
  const dfs = (cur: Vec2): boolean => {
    if (path.length > 0 && dist(cur, toPt) <= tol) return true;
    for (let i = 0; i < pool.length; i++) {
      if (used[i]) continue;
      const seg = pool[i];
      const s = segmentStart(seg);
      const e = segmentEnd(seg);
      if (dist(s, cur) <= tol) {
        used[i] = true;
        path.push(seg);
        if (dfs(e)) return true;
        path.pop();
        used[i] = false;
      } else if (dist(e, cur) <= tol) {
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

function officialPt(coord: number[], factor: number, flipY: number, origin: Vec2): Vec2 {
  return { x: round(coord[0] * factor - origin.x), y: round((flipY - coord[1]) * factor - origin.y) };
}

function officialArc(
  p1c: number[],
  p2c: number[],
  cc: number[],
  rRaw: number,
  angleRaw: number,
  factor: number,
  flipY: number,
  origin: Vec2
): Segment | null {
  const r = rRaw * factor;
  const absAngle = Math.abs(angleRaw);
  if (r <= 0.05 || absAngle <= 1e-6) return null;
  const p1 = officialPt(p1c, factor, flipY, origin);
  const p2 = officialPt(p2c, factor, flipY, origin);
  const center = officialPt(cc, factor, flipY, origin);
  const v1x = p1.x - center.x;
  const v1y = p1.y - center.y;
  const v2x = p2.x - center.x;
  const v2y = p2.y - center.y;
  const startDeg = radToDeg(Math.atan2(v1y, v1x));
  const sweepDeg = v1x * v2y - v1y * v2x >= 0 ? absAngle : -absAngle;
  return { type: "arc", center, radiusMm: round(r), startDeg: round(startDeg), sweepDeg: round(sweepDeg) };
}

function parseSimplePrim(prim: Record<string, unknown>, factor: number, origin: Vec2): Segment | null {
  const lp = (x: number, y: number): Vec2 => ({ x: round(x * factor - origin.x), y: round(y * factor - origin.y) });
  if (prim.type === "line") {
    const s = (prim.start ?? prim.p0) as Vec2 | undefined;
    const e = (prim.end ?? prim.p1) as Vec2 | undefined;
    const x1 = s ? s.x : (prim.x1 as number | undefined);
    const y1 = s ? s.y : (prim.y1 as number | undefined);
    const x2 = e ? e.x : (prim.x2 as number | undefined);
    const y2 = e ? e.y : (prim.y2 as number | undefined);
    if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) return null;
    return { type: "line", start: lp(x1, y1), end: lp(x2, y2) };
  }
  if (prim.type === "arc") {
    const c = prim.center as Vec2 | undefined;
    const cx = c ? c.x : (prim.cx as number | undefined);
    const cy = c ? c.y : (prim.cy as number | undefined);
    const r = (prim.radiusMm ?? prim.radius ?? prim.r) as number | undefined;
    const startDeg = (prim.startDeg ?? prim.startAngle) as number | undefined;
    let sweepDeg = (prim.sweepDeg ?? prim.sweepAngle) as number | undefined;
    if (sweepDeg === undefined && startDeg !== undefined && typeof prim.endAngle === "number") {
      sweepDeg = prim.endAngle - startDeg;
    }
    if (cx === undefined || cy === undefined || r === undefined || r <= 0 || startDeg === undefined || sweepDeg === undefined) return null;
    return { type: "arc", center: lp(cx, cy), radiusMm: round(r * factor), startDeg: round(startDeg), sweepDeg: round(sweepDeg) };
  }
  if (prim.type === "bezier") {
    const a = (prim.cp1 ?? prim.p0) as Vec2 | undefined;
    const b = (prim.cp2 ?? prim.p1) as Vec2 | undefined;
    const c = (prim.cp3 ?? prim.p2) as Vec2 | undefined;
    const d = (prim.cp4 ?? prim.p3) as Vec2 | undefined;
    if (!a || !b || !c || !d) return null;
    return { type: "bezier", p0: lp(a.x, a.y), p1: lp(b.x, b.y), p2: lp(c.x, c.y), p3: lp(d.x, d.y) };
  }
  return null;
}

export function omrifToOmrail(omrifDoc: Record<string, unknown>, nameHint?: string): BrowserLayoutDoc {
  const fmt = detectFormat(omrifDoc);
  const layout = (omrifDoc.layout ?? {}) as Record<string, unknown>;
  const attrs = (layout.attributes ?? {}) as Record<string, unknown>;
  const factor = unitToMmFactor(typeof attrs.units === "string" ? attrs.units : "mm");
  const isOfficial = fmt === "omrif-official";

  const boardLengthRaw = typeof attrs.length === "number" ? attrs.length : typeof attrs.width === "number" ? attrs.width : 200;
  const boardDepthRaw = typeof attrs.length === "number" ? (typeof attrs.width === "number" ? attrs.width : 100) : typeof attrs.height === "number" ? attrs.height : 100;

  const epMap = new Map<string, Record<string, unknown>>();
  const rawEps = layout.endpoints;
  if (Array.isArray(rawEps)) {
    rawEps.forEach((ep, i) => {
      const rec = ep as Record<string, unknown>;
      const id = rec.id !== undefined ? String(rec.id) : `ep${i}`;
      epMap.set(id, rec);
    });
  } else if (rawEps && typeof rawEps === "object") {
    for (const [k, ep] of Object.entries(rawEps as Record<string, Record<string, unknown>>)) {
      epMap.set(ep.id !== undefined ? String(ep.id) : k, ep);
    }
  }

  const widthsMm: number[] = [];
  const customTracks: TrackItem[] = [];
  const tracks: Array<PlacedTrack & { guid?: string; zMm?: number; portHeightsMm?: Record<string, number> }> = [];
  const epToTrackEnd = new Map<string, { trackId: string; port: string }>();
  const partToTrackId = new Map<string, string>();
  const partAvgZ = new Map<string, number>();
  const secToTracks = new Map<string, Set<string>>();

  const parts = Array.isArray(layout.parts) ? (layout.parts as Array<Record<string, unknown>>) : [];
  parts.forEach((part, pIdx) => {
    const pa = (part.attributes ?? {}) as Record<string, unknown>;
    const rawId = isOfficial && pa.id !== undefined ? String(pa.id) : String(part.id ?? pIdx + 1);
    const tid = `t-${sanitizeSlug(rawId, String(pIdx + 1))}`;
    const art = `omrif-${sanitizeArticle(rawId, String(pIdx + 1))}`;
    const ref = `custom:${art}`;
    partToTrackId.set(rawId, tid);
    const guid = (isOfficial ? pa.guid : part.guid) as string | undefined;
    if (guid) partToTrackId.set(guid, tid);

    const epIds = ((isOfficial ? part["endpoint-ids"] : part.endpoints) as Array<string | number> | undefined)?.map(String) ?? [];
    const partEps = epIds.map((id) => epMap.get(id)).filter((e): e is Record<string, unknown> => Boolean(e));

    let origin: Vec2 = { x: 0, y: 0 };
    if (partEps.length > 0) {
      const e0 = partEps[0];
      if (isOfficial && Array.isArray(e0.coord)) {
        origin = { x: round(Number(e0.coord[0]) * factor), y: round((boardDepthRaw - Number(e0.coord[1])) * factor) };
      } else if (typeof e0.x === "number" && typeof e0.y === "number") {
        origin = { x: round(e0.x * factor), y: round(e0.y * factor) };
      }
    }

    const drawSegs: Segment[] = [];
    if (isOfficial && part.drawing && !Array.isArray(part.drawing) && typeof part.drawing === "object") {
      const d = part.drawing as Record<string, Array<Record<string, unknown>>>;
      for (const l of d.lines ?? []) {
        const p1 = l.p1 as unknown as number[];
        const p2 = l.p2 as unknown as number[];
        if (Array.isArray(p1) && Array.isArray(p2)) {
          if (typeof l.width === "number" && l.width > 0) widthsMm.push(l.width * factor);
          drawSegs.push({ type: "line", start: officialPt(p1, factor, boardDepthRaw, origin), end: officialPt(p2, factor, boardDepthRaw, origin) });
        }
      }
      for (const a of d.arcs ?? []) {
        const p1 = a.p1 as unknown as number[];
        const p2 = a.p2 as unknown as number[];
        const c = a.center as unknown as number[];
        if (Array.isArray(p1) && Array.isArray(p2) && Array.isArray(c)) {
          if (typeof a.width === "number" && a.width > 0) widthsMm.push(a.width * factor);
          const seg = officialArc(p1, p2, c, Number(a.radius), Number(a.angle), factor, boardDepthRaw, origin);
          if (seg) drawSegs.push(seg);
        }
      }
      for (const b of d.beziers ?? []) {
        const c1 = b.cp1 as unknown as number[];
        const c2 = b.cp2 as unknown as number[];
        const c3 = b.cp3 as unknown as number[];
        const c4 = b.cp4 as unknown as number[];
        if (Array.isArray(c1) && Array.isArray(c2) && Array.isArray(c3) && Array.isArray(c4)) {
          if (typeof b.width === "number" && b.width > 0) widthsMm.push(b.width * factor);
          drawSegs.push({
            type: "bezier",
            p0: officialPt(c1, factor, boardDepthRaw, origin),
            p1: officialPt(c2, factor, boardDepthRaw, origin),
            p2: officialPt(c3, factor, boardDepthRaw, origin),
            p3: officialPt(c4, factor, boardDepthRaw, origin),
          });
        }
      }
    } else if (Array.isArray(part.drawing)) {
      for (const prim of part.drawing as Array<Record<string, unknown>>) {
        const seg = parseSimplePrim(prim, factor, origin);
        if (seg) drawSegs.push(seg);
      }
    }

    const ports: PortDef[] = [];
    const epToPort = new Map<string, string>();
    const portHeightsMm: Record<string, number> = {};
    let hasZ = false;
    let zSum = 0;
    let zCount = 0;

    partEps.forEach((ep, i) => {
      const portId = i < 26 ? String.fromCharCode(97 + i) : `p${i}`;
      let wx = 0;
      let wy = 0;
      let headingDeg = 0;
      let z: number | undefined;
      if (isOfficial && Array.isArray(ep.coord)) {
        wx = round(Number(ep.coord[0]) * factor);
        wy = round((boardDepthRaw - Number(ep.coord[1])) * factor);
        headingDeg = round(normDeg(Number(ep.direction ?? 0) + 90));
        if (ep.coord.length >= 3 && Number.isFinite(Number(ep.coord[2]))) z = round(Number(ep.coord[2]) * factor);
      } else {
        wx = round(Number(ep.x ?? 0) * factor);
        wy = round(Number(ep.y ?? 0) * factor);
        headingDeg = round(Number(ep.angle ?? ep.headingDeg ?? 0));
        if (typeof ep.z === "number") z = round(ep.z * factor);
      }
      ports.push({ id: portId, x: round(wx - origin.x), y: round(wy - origin.y), headingDeg });
      const epKey = ep.id !== undefined ? String(ep.id) : epIds[i];
      epToPort.set(epKey, portId);
      epToTrackEnd.set(epKey, { trackId: tid, port: portId });
      if (z !== undefined) {
        portHeightsMm[portId] = z;
        hasZ = true;
        zSum += z;
        zCount++;
      }
    });
    partAvgZ.set(tid, zCount > 0 ? zSum / zCount : 0);

    const portById = new Map(ports.map((p) => [p.id, p]));
    const paths: PathDef[] = [];
    const seen = new Set<string>();

    const addPath = (fromId: string, toId: string, segs: Segment[], pathId?: string): void => {
      const fp = portById.get(fromId);
      const tp = portById.get(toId);
      let finalSegs = segs;
      if (fp && tp && fromId !== toId) {
        if (finalSegs.length === 0) {
          finalSegs = [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
        } else {
          const dFwd = dist(segmentStart(finalSegs[0]), fp) + dist(segmentEnd(finalSegs[finalSegs.length - 1]), tp);
          const dRev = dist(segmentStart(finalSegs[0]), tp) + dist(segmentEnd(finalSegs[finalSegs.length - 1]), fp);
          if (Math.min(dFwd, dRev) > 0.5) {
            finalSegs = chainSegmentsBetween(finalSegs, fp, tp, 0.5) ?? [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
          }
          for (let s = 1; s < finalSegs.length; s++) {
            if (dist(segmentEnd(finalSegs[s - 1]), segmentStart(finalSegs[s])) > 0.5) {
              finalSegs = [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
              break;
            }
          }
        }
      }
      const len = finalSegs.reduce((sum, s) => sum + segmentLength(s), 0);
      paths.push({ id: pathId ?? `p${paths.length}`, from: fromId, to: toId, lengthMm: round(len, 2), segments: finalSegs });
    };

    const routes = Array.isArray(part.routes) ? (part.routes as Array<Record<string, unknown>>) : [];
    for (const r of routes) {
      if (r.section !== undefined) {
        const sk = String(r.section);
        const set = secToTracks.get(sk) ?? new Set<string>();
        set.add(tid);
        secToTracks.set(sk, set);
      }
      const fromId = epToPort.get(String(r.from));
      const toId = epToPort.get(String(r.to));
      if (!fromId || !toId) continue;
      const rk = [fromId, toId].sort().join("-");
      if (seen.has(rk)) continue;
      seen.add(rk);
      const fp = portById.get(fromId)!;
      const tp = portById.get(toId)!;
      let segs: Segment[] = [];
      if (isOfficial && Array.isArray(r.route)) {
        for (const rs of r.route as Array<Record<string, unknown>>) {
          if (rs.type === "line") segs.push({ type: "line", start: officialPt(rs.p1 as number[], factor, boardDepthRaw, origin), end: officialPt(rs.p2 as number[], factor, boardDepthRaw, origin) });
          else if (rs.type === "arc") {
            const s = officialArc(rs.p1 as number[], rs.p2 as number[], rs.center as number[], Number(rs.radius), Number(rs.angle), factor, boardDepthRaw, origin);
            if (s) segs.push(s);
          } else if (rs.type === "bezier") {
            segs.push({
              type: "bezier",
              p0: officialPt(rs.cp1 as number[], factor, boardDepthRaw, origin),
              p1: officialPt(rs.cp2 as number[], factor, boardDepthRaw, origin),
              p2: officialPt(rs.cp3 as number[], factor, boardDepthRaw, origin),
              p3: officialPt(rs.cp4 as number[], factor, boardDepthRaw, origin),
            });
          }
        }
      }
      if (segs.length === 0) segs = chainSegmentsBetween(drawSegs, fp, tp, 0.5) ?? [];
      addPath(fromId, toId, segs, typeof r.id === "string" ? r.id : undefined);
    }

    if (paths.length === 0 && ports.length >= 2) {
      addPath(ports[0].id, ports[1].id, chainSegmentsBetween(drawSegs, ports[0], ports[1], 0.5) ?? []);
    } else if (paths.length === 0 && ports.length === 1) {
      const att = drawSegs.find((s) => dist(segmentStart(s), ports[0]) <= 0.5 || dist(segmentEnd(s), ports[0]) <= 0.5);
      addPath(ports[0].id, ports[0].id, att ? [att] : [{ type: "line", start: { x: ports[0].x, y: ports[0].y }, end: { x: ports[0].x, y: ports[0].y } }]);
    }

    if (part.section !== undefined) {
      const sk = String(part.section);
      const set = secToTracks.get(sk) ?? new Set<string>();
      set.add(tid);
      secToTracks.set(sk, set);
    }

    const kind = mapOfficialKind(String(isOfficial ? (pa.type ?? "") : (part.type ?? "")), ports.length, drawSegs);
    const states =
      (kind === "TURNOUT" || kind === "THREE_WAY" || kind === "DOUBLE_SLIP" || kind === "SINGLE_SLIP") && paths.length >= 2
        ? paths.map((p, idx) => ({ id: p.id || `s${idx}`, activePaths: [p.id] }))
        : undefined;

    customTracks.push({
      id: ref,
      article: art,
      name: String((isOfficial ? pa.label : part.name) || `${kind} #${rawId}`),
      kind,
      geometry: { ports, paths, ...(states ? { states } : {}) },
    });

    let structure: string | undefined;
    if (isOfficial) {
      if (pa.bridge) structure = "BRIDGE";
      else if (pa.hidden) structure = "TUNNEL";
    } else if (typeof part.structure === "string") {
      structure = part.structure.toUpperCase();
    }

    tracks.push({
      id: tid,
      ...(guid ? { guid } : {}),
      trackRef: ref,
      pose: { x: origin.x, y: origin.y, headingDeg: 0 },
      ...(hasZ ? { portHeightsMm } : {}),
      ...(structure ? { structure } : {}),
    });
  });

  const connections: Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string } }> = [];
  for (const rawConn of (layout.connections as unknown[]) ?? []) {
    let pair: [string, string] | null = null;
    if (Array.isArray(rawConn) && rawConn.length === 2) pair = [String(rawConn[0]), String(rawConn[1])];
    else if (rawConn && typeof rawConn === "object") {
      const c = rawConn as Record<string, unknown>;
      if (c.a !== undefined && c.b !== undefined) pair = [String(c.a), String(c.b)];
      else if (c.from !== undefined && c.to !== undefined) pair = [String(c.from), String(c.to)];
    }
    if (!pair) continue;
    const a = epToTrackEnd.get(pair[0]);
    const b = epToTrackEnd.get(pair[1]);
    if (a && b) connections.push({ a, b });
  }

  const blocks: Array<{ id: string; trackIds: string[]; name?: string }> = [];
  for (const rawSec of (layout.sections as Array<Record<string, unknown>>) ?? []) {
    const sk = String(rawSec.id);
    const set = secToTracks.get(sk) ?? new Set<string>();
    if (Array.isArray(rawSec.parts)) rawSec.parts.forEach((p) => { const t = partToTrackId.get(String(p)); if (t) set.add(t); });
    if (set.size === 0) continue;
    blocks.push({
      id: `sec-${sanitizeSlug(sk, String(blocks.length + 1))}`,
      trackIds: Array.from(set),
      ...(typeof rawSec.name === "string" && rawSec.name ? { name: rawSec.name } : {}),
    });
  }

  widthsMm.sort((a, b) => a - b);
  const scaleInfo =
    typeof attrs.scale === "string" && attrs.scale.toUpperCase() in SCALE_DEFAULTS
      ? { scale: attrs.scale.toUpperCase() === "HO" ? "H0" : attrs.scale.toUpperCase(), ...SCALE_DEFAULTS[attrs.scale.toUpperCase()] }
      : inferScaleFromMedianGauge(widthsMm.length > 0 ? widthsMm[Math.floor(widthsMm.length / 2)] : 0);

  const layoutName = (typeof attrs.name === "string" && attrs.name) || nameHint || "Imported OMRIF Layout";
  return {
    $schema: "https://openmodelrail.org/schema/v0.1/layout.schema.json",
    omrail: "0.1.0",
    kind: "layout",
    id: sanitizeSlug(layoutName, "omrif-import"),
    name: layoutName,
    lang: "en",
    createdBy: { app: "openmodelrail-portal", version: "0.1.0" },
    scale: scaleInfo.scale,
    scaleRatio: scaleInfo.scaleRatio,
    gaugeMm: scaleInfo.gaugeMm,
    profiles: blocks.length > 0 ? { required: ["topology"], optional: ["digital"] } : { required: ["topology"] },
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

function segToOmrif(seg: Segment, pose: Pose2D): Record<string, unknown> {
  if (seg.type === "line") {
    const s = transformPoint(seg.start, pose);
    const e = transformPoint(seg.end, pose);
    return { type: "line", x1: s.x, y1: s.y, x2: e.x, y2: e.y };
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
  const c = transformPoint(seg.center, pose);
  return { type: "arc", cx: c.x, cy: c.y, r: round(seg.radiusMm), startAngle: round(seg.startDeg + pose.headingDeg), sweepAngle: round(seg.sweepDeg) };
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
  document: Record<string, unknown>;
  warnings: OmrifExportWarning[];
  missingTrackRefs: Array<{ trackId: string; trackRef: string }>;
  droppedConnections: Array<{ index: number; a: string; b: string; reason: string }>;
}

function vecAngleDeg(dx: number, dy: number): number {
  return normDeg(radToDeg(Math.atan2(dy, dx)));
}

function segmentStartOutwardDeg(seg: Segment): number {
  if (seg.type === "line") return vecAngleDeg(seg.start.x - seg.end.x, seg.start.y - seg.end.y);
  if (seg.type === "arc") return normDeg(seg.startDeg + (seg.sweepDeg >= 0 ? 90 : -90) + 180);
  let dx = seg.p1.x - seg.p0.x;
  let dy = seg.p1.y - seg.p0.y;
  if (Math.hypot(dx, dy) < 1e-9) { dx = seg.p2.x - seg.p0.x; dy = seg.p2.y - seg.p0.y; }
  if (Math.hypot(dx, dy) < 1e-9) { dx = seg.p3.x - seg.p0.x; dy = seg.p3.y - seg.p0.y; }
  return normDeg(vecAngleDeg(dx, dy) + 180);
}

function segmentEndOutwardDeg(seg: Segment): number {
  if (seg.type === "line") return vecAngleDeg(seg.end.x - seg.start.x, seg.end.y - seg.start.y);
  if (seg.type === "arc") return normDeg(seg.startDeg + seg.sweepDeg + (seg.sweepDeg >= 0 ? 90 : -90));
  let dx = seg.p3.x - seg.p2.x;
  let dy = seg.p3.y - seg.p2.y;
  if (Math.hypot(dx, dy) < 1e-9) { dx = seg.p3.x - seg.p1.x; dy = seg.p3.y - seg.p1.y; }
  if (Math.hypot(dx, dy) < 1e-9) { dx = seg.p3.x - seg.p0.x; dy = seg.p3.y - seg.p0.y; }
  return vecAngleDeg(dx, dy);
}

export function resolvePlacedTrackGeometry(
  pt: PlacedTrack,
  item?: TrackItem
): {
  ports: Map<string, { x: number; y: number; headingDeg: number }>;
  paths: Array<{ id: string; from: string; to: string; lengthMm: number; segments: Segment[] }>;
} {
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
      for (const p of item.geometry.ports) {
        const w = transformPoint({ x: p.x, y: p.y }, pose);
        ports.set(p.id, { x: w.x, y: w.y, headingDeg: round(normDeg(p.headingDeg + pose.headingDeg)) });
      }
      const paths = item.geometry.paths.map((p, idx) => {
        const pid = p.id ?? `p${idx}`;
        const overrideSegs = pt.pathSegments?.[pid];
        if (overrideSegs && overrideSegs.length > 0) {
          const first = overrideSegs[0];
          const last = overrideSegs[overrideSegs.length - 1];
          const sW = transformPoint(segmentStart(first), pose);
          const eW = transformPoint(segmentEnd(last), pose);
          const len = overrideSegs.reduce((s, seg) => s + segmentLength(seg), 0);
          ports.set(p.from, { x: sW.x, y: sW.y, headingDeg: round(normDeg(segmentStartOutwardDeg(first) + pose.headingDeg)) });
          ports.set(p.to, { x: eW.x, y: eW.y, headingDeg: round(normDeg(segmentEndOutwardDeg(last) + pose.headingDeg)) });
          return { id: pid, from: p.from, to: p.to, lengthMm: len, segments: overrideSegs };
        }
        return { id: pid, from: p.from, to: p.to, lengthMm: p.lengthMm, segments: p.segments };
      });
      return { ports, paths };
    }
    const paths: Array<{ id: string; from: string; to: string; lengthMm: number; segments: Segment[] }> = [];
    for (const [pid, segs] of Object.entries(pt.pathSegments)) {
      if (!segs || segs.length === 0) continue;
      const first = segs[0];
      const last = segs[segs.length - 1];
      const fromId = `${pid}:a`;
      const toId = `${pid}:b`;
      const sW = transformPoint(segmentStart(first), pose);
      const eW = transformPoint(segmentEnd(last), pose);
      const len = segs.reduce((s, seg) => s + segmentLength(seg), 0);
      ports.set(fromId, { x: sW.x, y: sW.y, headingDeg: round(normDeg(segmentStartOutwardDeg(first) + pose.headingDeg)) });
      ports.set(toId, { x: eW.x, y: eW.y, headingDeg: round(normDeg(segmentEndOutwardDeg(last) + pose.headingDeg)) });
      paths.push({ id: pid, from: fromId, to: toId, lengthMm: len, segments: segs });
    }
    return { ports, paths };
  }

  if (pt.segments && pt.segments.length > 0) {
    if (item && item.geometry.paths.length > 1) {
      throw new Error(`track '${pt.id}': segments override is ambiguous for multi-path item '${item.id}'`);
    }
    const basePath = item?.geometry.paths[0];
    const fromId = basePath?.from ?? "a";
    const toId = basePath?.to ?? "b";
    const pathId = basePath?.id ?? "p0";
    const first = pt.segments[0];
    const last = pt.segments[pt.segments.length - 1];
    const sW = transformPoint(segmentStart(first), pose);
    const eW = transformPoint(segmentEnd(last), pose);
    const len = pt.segments.reduce((s, seg) => s + segmentLength(seg), 0);
    ports.set(fromId, { x: sW.x, y: sW.y, headingDeg: round(normDeg(segmentStartOutwardDeg(first) + pose.headingDeg)) });
    ports.set(toId, { x: eW.x, y: eW.y, headingDeg: round(normDeg(segmentEndOutwardDeg(last) + pose.headingDeg)) });
    return { ports, paths: [{ id: pathId, from: fromId, to: toId, lengthMm: len, segments: pt.segments }] };
  }

  if (item) {
    for (const p of item.geometry.ports) {
      const w = transformPoint({ x: p.x, y: p.y }, pose);
      ports.set(p.id, { x: w.x, y: w.y, headingDeg: round(normDeg(p.headingDeg + pose.headingDeg)) });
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
  layoutDoc: BrowserLayoutDoc,
  lookup: Map<string, TrackItem>,
  options: OmrailToOmrifOptions = {}
): OmrifExportReport {
  const all = new Map(lookup);
  for (const ct of layoutDoc.customTracks ?? []) all.set(ct.id, ct);

  const warnings: OmrifExportWarning[] = [];
  const missingTrackRefs: Array<{ trackId: string; trackRef: string }> = [];
  const droppedConnections: Array<{ index: number; a: string; b: string; reason: string }> = [];

  for (const pt of layoutDoc.tracks) {
    if (!all.has(pt.trackRef)) missingTrackRefs.push({ trackId: pt.id, trackRef: pt.trackRef });
  }
  if (missingTrackRefs.length > 0 && !options.allowPartialExport) {
    const sample = missingTrackRefs.slice(0, 8).map((m) => `${m.trackId} (${m.trackRef})`).join(", ");
    throw new Error(`Missing ${missingTrackRefs.length} track catalog definition(s): ${sample}`);
  }
  for (const m of missingTrackRefs) {
    warnings.push({
      code: "W_MISSING_TRACK_CATALOG",
      message: `Missing catalog definition for ${m.trackId} (${m.trackRef}); exported without endpoints.`,
    });
  }

  const endpoints: Array<Record<string, unknown>> = [];
  const parts: Array<Record<string, unknown>> = [];
  const tpToEp = new Map<string, string>();
  const trackLen = new Map<string, number>();

  for (const pt of layoutDoc.tracks) {
    const item = all.get(pt.trackRef);
    const pose = pt.pose ?? { x: 0, y: 0, headingDeg: 0 };
    const eff = resolvePlacedTrackGeometry(pt, item);
    const epIds: string[] = [];
    const drawing: Array<Record<string, unknown>> = [];
    const routes: Array<Record<string, unknown>> = [];

    for (const [portId, wp] of eff.ports.entries()) {
      const epId = `${pt.id}:${portId}`;
      endpoints.push({ id: epId, x: wp.x, y: wp.y, angle: wp.headingDeg });
      epIds.push(epId);
      tpToEp.set(`${pt.id}|${portId}`, epId);
    }
    let maxLen = 0;
    for (const path of eff.paths) {
      const rd = path.segments.map((s) => segToOmrif(s, pose));
      drawing.push(...rd);
      if (path.lengthMm > maxLen) maxLen = path.lengthMm;
      const fromEp = tpToEp.get(`${pt.id}|${path.from}`);
      const toEp = tpToEp.get(`${pt.id}|${path.to}`);
      if (fromEp && toEp) {
        routes.push({ id: path.id, from: fromEp, to: toEp, length: round(path.lengthMm, 2), drawing: rd });
      }
    }
    if (maxLen > 0) trackLen.set(pt.id, maxLen);

    parts.push({
      id: pt.id,
      guid: (pt as unknown as { guid?: string }).guid ?? pt.id,
      name: item?.name ?? pt.trackRef,
      type: item?.kind ?? "OTHER",
      partno: item?.article ?? pt.trackRef,
      ...(pt.structure ? { structure: pt.structure } : {}),
      endpoints: epIds,
      drawing,
      routes,
    });
  }

  const connections: Array<[string, string]> = [];
  const rawConns = layoutDoc.connections ?? [];
  for (let i = 0; i < rawConns.length; i++) {
    const c = rawConns[i];
    const aKey = `${c.a.trackId}.${c.a.port}`;
    const bKey = `${c.b.trackId}.${c.b.port}`;
    const a = tpToEp.get(`${c.a.trackId}|${c.a.port}`);
    const b = tpToEp.get(`${c.b.trackId}|${c.b.port}`);
    if (a && b) connections.push([a, b]);
    else {
      const reason = !a && !b ? "both endpoints unresolved" : !a ? `endpoint ${aKey} unresolved` : `endpoint ${bKey} unresolved`;
      droppedConnections.push({ index: i, a: aKey, b: bKey, reason });
      warnings.push({ code: "W_DROPPED_CONNECTION", message: `connections[${i}] (${aKey} <-> ${bKey}) dropped: ${reason}` });
    }
  }
  if (droppedConnections.length > 0 && !options.allowPartialExport) {
    throw new Error(`Cannot export complete OMRIF: ${droppedConnections.length} connection(s) could not be resolved.`);
  }

  const sections = (layoutDoc.digital?.blocks ?? []).map((b) => {
    const fullIds = new Set(b.trackIds ?? []);
    const secList = b.sections ?? [];
    const ids = [...new Set([...(b.trackIds ?? []), ...secList.map((s) => s.trackId)])];
    const fullLen = [...fullIds].reduce((s, id) => s + (trackLen.get(id) ?? 0), 0);
    let secLen = 0;
    for (const sec of secList) {
      if (fullIds.has(sec.trackId)) {
        warnings.push({
          code: "W_OVERLAPPING_BLOCK_SECTION",
          message: `Block '${b.id}': track '${sec.trackId}' is listed in both trackIds and sections; length counted once.`,
        });
      } else {
        secLen += sec.toMm - sec.fromMm;
      }
    }
    if (secList.length > 0) {
      const desc = secList.map((s) => `${s.trackId} [${s.fromMm}..${s.toMm} mm]`).join(", ");
      warnings.push({
        code: "W_OMRIF_SECTION_BOUNDS_LOST",
        message: `Block '${b.id}': OMRIF v1.0 cannot represent partial track intervals; bounds lost for ${desc}.`,
      });
    }
    return {
      id: b.id,
      ...(b.name ? { name: b.name } : {}),
      length: round(fullLen + secLen, 2),
      parts: ids,
    };
  });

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
    const item = all.get(pt.trackRef);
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

  const document: Record<string, unknown> = {
    version: "1.0",
    layout: {
      attributes: {
        name: layoutDoc.name,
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
  layoutDoc: BrowserLayoutDoc,
  lookup: Map<string, TrackItem>,
  options?: OmrailToOmrifOptions
): Record<string, unknown> {
  return omrailToOmrifWithReport(layoutDoc, lookup, options).document;
}
