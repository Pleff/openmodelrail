import type {
  OmrailBlock,
  OmrailClearance,
  OmrailLayoutDoc,
  OmrailPath,
  OmrailPlacedTrack,
  OmrailPort,
  OmrailSegment,
  OmrailTrackEnd,
  OmrailTrackItem,
  OmrailTrackKind,
  OmrifClearancePoint,
  OmrifConnection,
  OmrifDocument,
  OmrifDrawingPrimitive,
  OmrifEndpoint,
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
      const id = ep.id ?? `ep${idx}`;
      map.set(id, { ...ep, id });
    });
  } else {
    for (const [key, ep] of Object.entries(raw)) {
      const id = ep.id ?? key;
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

function inferStructure(raw?: string): "SURFACE" | "BRIDGE" | "TUNNEL" | "HIDDEN" | undefined {
  if (!raw) return undefined;
  const u = raw.trim().toUpperCase();
  if (u === "SURFACE" || u === "BRIDGE" || u === "TUNNEL" || u === "HIDDEN") return u;
  if (u.includes("TUNNEL")) return "TUNNEL";
  if (u.includes("BRIDGE") || u.includes("BRUECKE") || u.includes("BRÜCKE")) return "BRIDGE";
  if (u.includes("HIDDEN") || u.includes("VERDECKT")) return "HIDDEN";
  return undefined;
}

function chainSegmentsBetween(
  pool: OmrailSegment[],
  fromPt: Vec2,
  toPt: Vec2,
  toleranceMm = 0.5
): OmrailSegment[] | null {
  if (pool.length === 0) return null;

  // 1. Direct single segment match
  for (const seg of pool) {
    const s = segmentStart(seg);
    const e = segmentEnd(seg);
    if (dist(s, fromPt) <= toleranceMm && dist(e, toPt) <= toleranceMm) {
      return [seg];
    }
    if (dist(e, fromPt) <= toleranceMm && dist(s, toPt) <= toleranceMm) {
      return [reverseSegment(seg)];
    }
  }

  // 2. DFS chain of segments connecting fromPt -> toPt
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

export function omrifToOmrail(omrifDoc: OmrifDocument, options: OmrifToOmrailOptions = {}): OmrailLayoutDoc {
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
    const partEpIds = part.endpoints ?? [];
    const partEps = partEpIds.map((eid) => endpointsMap.get(eid)).filter((e): e is OmrifEndpoint => Boolean(e));

    // Local origin in world mm: first endpoint, or first drawing coordinate, or (0,0)
    let origin: Vec2 = { x: 0, y: 0 };
    if (partEps.length > 0) {
      origin = { x: round(partEps[0].x * scaleFactor), y: round(partEps[0].y * scaleFactor) };
    } else if (part.drawing && part.drawing.length > 0) {
      const dummy = convertDrawingPrimitive(part.drawing[0], scaleFactor, { x: 0, y: 0 });
      if (dummy) origin = segmentStart(dummy);
    }

    const sanitizedTrackId = `t-${sanitizeSlug(part.id, String(pIdx + 1))}`;
    const artSlug = `omrif-${sanitizeArticle(part.id, String(pIdx + 1))}`;
    const trackRef = `custom:${artSlug}`;
    partIdToTrackId.set(part.id, sanitizedTrackId);
    if (part.guid) partIdToTrackId.set(part.guid, sanitizedTrackId);

    const drawingSegs: OmrailSegment[] = [];
    for (const prim of part.drawing ?? []) {
      const seg = convertDrawingPrimitive(prim, scaleFactor, origin);
      if (seg) drawingSegs.push(seg);
    }

    const ports: OmrailPort[] = [];
    const epIdToPortId = new Map<string, string>();
    const portHeightsMm: Record<string, number> = {};
    let hasPortHeights = false;

    partEps.forEach((ep, i) => {
      const portId = String.fromCharCode(97 + i); // a, b, c, d...
      const actualId = i < 26 ? portId : `p${i}`;
      const wx = round(ep.x * scaleFactor);
      const wy = round(ep.y * scaleFactor);
      expand(wx, wy);
      const lx = round(wx - origin.x);
      const ly = round(wy - origin.y);
      const headingDeg = round(ep.angle ?? ep.headingDeg ?? 0);
      ports.push({ id: actualId, x: lx, y: ly, headingDeg });
      const epKey = ep.id ?? partEpIds[i];
      epIdToPortId.set(epKey, actualId);
      endpointToTrackEnd.set(epKey, { trackId: sanitizedTrackId, port: actualId });
      if (ep.z !== undefined) {
        portHeightsMm[actualId] = round(ep.z * scaleFactor);
        hasPortHeights = true;
      }
    });

    // If a part has no explicit endpoints, synthesize from drawing endpoints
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
        const fromPortId = epIdToPortId.get(route.from);
        const toPortId = epIdToPortId.get(route.to);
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
        if (!segs) {
          segs = chainSegmentsBetween(drawingSegs, { x: fp.x, y: fp.y }, { x: tp.x, y: tp.y });
        }
        if (!segs) {
          segs = [{ type: "line", start: { x: fp.x, y: fp.y }, end: { x: tp.x, y: tp.y } }];
        }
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
        ? paths.map((p, idx) => ({ id: p.id ?? `s${idx}`, activePaths: [idx] }))
        : undefined;

    const customItem: OmrailTrackItem = {
      id: trackRef,
      article: artSlug,
      name: part.name ?? part.partno ?? `OMRIF Part ${part.id}`,
      kind,
      geometry: {
        ports,
        paths,
        ...(states ? { states } : {}),
      },
      ...(part.partno ? { externalRefs: { omrif: part.partno } } : {}),
    };
    customTracks.push(customItem);

    const structure = inferStructure(part.structure ?? part.layer);
    const placed: OmrailPlacedTrack = {
      id: sanitizedTrackId,
      ...(part.guid ? { guid: part.guid } : {}),
      trackRef,
      pose: { x: origin.x, y: origin.y, headingDeg: 0 },
      ...(hasPortHeights && ports[0] && portHeightsMm[ports[0].id] !== undefined
        ? { zMm: portHeightsMm[ports[0].id] }
        : {}),
      ...(hasPortHeights ? { portHeightsMm } : {}),
      ...(structure ? { structure } : {}),
    };
    tracks.push(placed);

    if (part.section) {
      const list = partSectionMap.get(part.section) ?? [];
      list.push(sanitizedTrackId);
      partSectionMap.set(part.section, list);
    }
  }

  const connections: Array<{ a: OmrailTrackEnd; b: OmrailTrackEnd }> = [];
  for (const rawConn of layout.connections ?? []) {
    const pair = normalizeConnectionPair(rawConn);
    if (!pair) continue;
    const endA = endpointToTrackEnd.get(pair[0]);
    const endB = endpointToTrackEnd.get(pair[1]);
    if (endA && endB) {
      connections.push({ a: endA, b: endB });
    }
  }

  const blocks: OmrailBlock[] = [];
  for (const sec of layout.sections ?? []) {
    const trackIds = new Set<string>();
    for (const pid of sec.parts ?? []) {
      const tid = partIdToTrackId.get(pid);
      if (tid) trackIds.add(tid);
    }
    for (const eid of sec.endpoints ?? []) {
      const end = endpointToTrackEnd.get(eid);
      if (end) trackIds.add(end.trackId);
    }
    for (const tid of partSectionMap.get(sec.id) ?? []) {
      trackIds.add(tid);
    }
    if (trackIds.size === 0) continue;
    blocks.push({
      id: sanitizeSlug(sec.id, `blk${blocks.length + 1}`),
      trackIds: Array.from(trackIds),
      ...(sec.name ? { name: sec.name } : {}),
      ...(sec.length !== undefined && sec.length > 0 ? { lengthMm: round(sec.length * scaleFactor, 2) } : {}),
    });
  }

  const clearances: OmrailClearance[] = [];
  for (const vc of layout.vclearancepoints ?? []) {
    const upperRef = vc.upperTrackId ?? vc.upper;
    const lowerRef = vc.lowerTrackId ?? vc.lower;
    if (!upperRef || !lowerRef) continue;
    const upperTrackId = partIdToTrackId.get(upperRef);
    const lowerTrackId = partIdToTrackId.get(lowerRef);
    if (!upperTrackId || !lowerTrackId || upperTrackId === lowerTrackId) continue;
    const ax = vc.at ? vc.at.x : vc.x;
    const ay = vc.at ? vc.at.y : vc.y;
    if (ax === undefined || ay === undefined) continue;
    clearances.push({
      ...(vc.id ? { id: vc.id } : {}),
      upperTrackId,
      lowerTrackId,
      at: { x: round(ax * scaleFactor), y: round(ay * scaleFactor) },
      clearanceMm: round(vc.clearance * scaleFactor, 2),
      ...(vc.minRequired !== undefined ? { minRequiredMm: round(vc.minRequired * scaleFactor, 2) } : {}),
    });
  }

  const profiles: Array<"topology" | "digital" | "rolling-stock" | "scenery" | "construction"> = ["topology"];
  if (blocks.length > 0) profiles.push("digital");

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

  const layoutId = sanitizeSlug(options.id ?? attrs.name ?? "omrif-import", "omrif-import");
  return {
    $schema: "https://openmodelrail.org/schema/v0.1/layout.schema.json",
    omrail: "0.1.0",
    kind: "layout",
    id: layoutId,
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
    ...(clearances.length > 0 ? { clearances } : {}),
    ...(blocks.length > 0 ? { digital: { blocks } } : {}),
  };
}

function segmentToOmrifDrawing(seg: OmrailSegment, pose: Pose2D): OmrifDrawingPrimitive {
  if (seg.type === "line") {
    const start = transformPoint(seg.start, pose);
    const end = transformPoint(seg.end, pose);
    return {
      type: "line",
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
    };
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

export function omrailToOmrif(
  layoutDoc: OmrailLayoutDoc,
  trackLookup: Map<string, OmrailTrackItem> = new Map()
): OmrifDocument {
  const combinedLookup = new Map<string, OmrailTrackItem>(trackLookup);
  for (const ct of layoutDoc.customTracks ?? []) {
    combinedLookup.set(ct.id, ct);
  }

  const endpoints: OmrifEndpoint[] = [];
  const parts: OmrifPart[] = [];
  const trackPortToEpId = new Map<string, string>();
  const trackLengthMap = new Map<string, number>();

  for (const pt of layoutDoc.tracks) {
    const item = combinedLookup.get(pt.trackRef);
    const epIds: string[] = [];
    const drawing: OmrifDrawingPrimitive[] = [];
    const routes: OmrifRoute[] = [];

    if (item) {
      for (const port of item.geometry.ports) {
        const epId = `${pt.id}:${port.id}`;
        const worldPos = transformPoint({ x: port.x, y: port.y }, pt.pose);
        const z = pt.portHeightsMm?.[port.id] ?? pt.zMm;
        endpoints.push({
          id: epId,
          x: worldPos.x,
          y: worldPos.y,
          ...(z !== undefined ? { z: round(z) } : {}),
          angle: round(port.headingDeg + pt.pose.headingDeg),
        });
        epIds.push(epId);
        trackPortToEpId.set(`${pt.id}|${port.id}`, epId);
      }

      if (pt.segments && pt.segments.length > 0) {
        let len = 0;
        for (const seg of pt.segments) {
          drawing.push(segmentToOmrifDrawing(seg, pt.pose));
          len += segmentLength(seg);
        }
        trackLengthMap.set(pt.id, len);
        if (epIds.length >= 2) {
          routes.push({
            id: "p0",
            from: epIds[0],
            to: epIds[1],
            length: round(len, 2),
            drawing: [...drawing],
          });
        }
      } else {
        let maxLen = 0;
        for (const path of item.geometry.paths) {
          const fromEp = trackPortToEpId.get(`${pt.id}|${path.from}`);
          const toEp = trackPortToEpId.get(`${pt.id}|${path.to}`);
          const routeDrawing = path.segments.map((s) => segmentToOmrifDrawing(s, pt.pose));
          drawing.push(...routeDrawing);
          if (path.lengthMm > maxLen) maxLen = path.lengthMm;
          if (fromEp && toEp) {
            routes.push({
              id: path.id ?? `p${routes.length}`,
              from: fromEp,
              to: toEp,
              length: round(path.lengthMm, 2),
              drawing: routeDrawing,
            });
          }
        }
        trackLengthMap.set(pt.id, maxLen);
      }
    } else if (pt.segments && pt.segments.length > 0) {
      let len = 0;
      for (const seg of pt.segments) {
        drawing.push(segmentToOmrifDrawing(seg, pt.pose));
        len += segmentLength(seg);
      }
      trackLengthMap.set(pt.id, len);
    }

    const part: OmrifPart = {
      id: pt.id,
      guid: pt.guid ?? pt.id,
      name: item?.name ?? pt.trackRef,
      type: item?.kind ?? "OTHER",
      partno: item?.article ?? pt.trackRef,
      ...(pt.structure ? { structure: pt.structure } : {}),
      endpoints: epIds,
      drawing,
      ...(routes.length > 0 ? { routes } : {}),
    };
    parts.push(part);
  }

  const connections: OmrifConnection[] = [];
  for (const conn of layoutDoc.connections ?? []) {
    const epA = trackPortToEpId.get(`${conn.a.trackId}|${conn.a.port}`);
    const epB = trackPortToEpId.get(`${conn.b.trackId}|${conn.b.port}`);
    if (epA && epB) {
      connections.push([epA, epB]);
    }
  }

  const sections: OmrifSection[] = [];
  for (const blk of layoutDoc.digital?.blocks ?? []) {
    const computedLen = blk.trackIds.reduce((sum, tid) => sum + (trackLengthMap.get(tid) ?? 0), 0);
    const len = blk.lengthMm ?? (computedLen > 0 ? round(computedLen, 2) : undefined);
    sections.push({
      id: blk.id,
      ...(blk.name ? { name: blk.name } : {}),
      ...(len !== undefined ? { length: len } : {}),
      parts: [...blk.trackIds],
    });
  }

  const vclearancepoints: OmrifClearancePoint[] = [];
  for (const cl of layoutDoc.clearances ?? []) {
    vclearancepoints.push({
      ...(cl.id ? { id: cl.id } : {}),
      upper: cl.upperTrackId,
      lower: cl.lowerTrackId,
      x: round(cl.at.x),
      y: round(cl.at.y),
      clearance: round(cl.clearanceMm, 2),
      ...(cl.minRequiredMm !== undefined ? { minRequired: round(cl.minRequiredMm, 2) } : {}),
    });
  }

  return {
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
      ...(vclearancepoints.length > 0 ? { vclearancepoints } : {}),
    },
  };
}
