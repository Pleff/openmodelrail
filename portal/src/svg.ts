import {
  isDoubleDeck,
  roofFittings,
  resolveVehicleVisual,
  type AppearanceWheel,
  type ResolvedVehicleVisual,
} from "./vehicle-appearance.js";

export interface Vec2 {
  x: number;
  y: number;
}

export interface Pose2D {
  x: number;
  y: number;
  headingDeg: number;
}

export type Segment =
  | { type: "line"; start: Vec2; end: Vec2 }
  | { type: "arc"; center: Vec2; radiusMm: number; startDeg: number; sweepDeg: number }
  | { type: "bezier"; p0: Vec2; p1: Vec2; p2: Vec2; p3: Vec2 };

export interface PortDef {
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

export interface TrackItem {
  id: string;
  article: string;
  name: string;
  kind: string;
  gaugeMm?: number;
  powerSystem?: string;
  multiGauge?: { gaugesMm: number[]; railConfig: "SHARED_RAIL" | "SEPARATE_RAILS" };
  turntable?: {
    bridgeLengthMm: number;
    pitDiameterMm: number;
    outerDiameterMm: number;
    pitDepthMm?: number;
    squarePlate?: boolean;
  };
  transferTable?: {
    bridgeLengthMm: number;
    pitLengthMm: number;
    pitWidthMm: number;
    outerLengthMm: number;
    outerWidthMm: number;
    pitDepthMm?: number;
    travelRangeMm?: number;
    leftTracksYmm?: number[];
    rightTracksYmm?: number[];
  };
  geometry: {
    ports: PortDef[];
    paths: PathDef[];
    states?: Array<{ id: string; name?: string; activePaths: string[] }>;
  };
}

export interface PlacedTrack {
  id: string;
  trackRef: string;
  pose: Pose2D;
  structure?: string;
  hidden?: boolean;
  segments?: Segment[];
  pathSegments?: Record<string, Segment[]>;
}

export interface LayoutDoc {
  id: string;
  name: string;
  gaugeMm?: number;
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  board?: { xMm: number; yMm: number; widthMm: number; depthMm: number };
  tracks: PlacedTrack[];
  customTracks?: TrackItem[];
  digital?: {
    isolations?: Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string }; rails: string; railSide?: string }>;
    blocks?: Array<{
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
      name?: string;
      feedbackAddress?: number;
    }>;
    signals?: Array<{ id: string; at: { trackId: string; port?: string; pathId?: string; offsetMm?: number; direction?: string }; signalType: string; name?: string }>;
  };
  scenery?: {
    terrain?: {
      contours?: Array<{ heightMm: number; polygon: Vec2[] }>;
    };
    areas?: Array<{ id: string; kind: string; polygon: Vec2[] }>;
    roads?: Array<{ id: string; widthMm: number; points: Vec2[] }>;
    buildings?: Array<{ id: string; name?: string; kind?: string; footprint: Vec2[] }>;
  };
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function arcPoint(center: Vec2, radius: number, deg: number): Vec2 {
  const r = degToRad(deg);
  return { x: center.x + radius * Math.cos(r), y: center.y + radius * Math.sin(r) };
}

function transformPoint(p: Vec2, pose: Pose2D): Vec2 {
  const r = degToRad(pose.headingDeg);
  const c = Math.cos(r);
  const s = Math.sin(r);
  return {
    x: pose.x + p.x * c - p.y * s,
    y: pose.y + p.x * s + p.y * c,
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

function transformSegment(seg: Segment, pose: Pose2D): Segment {
  if (seg.type === "line") {
    return {
      type: "line",
      start: transformPoint(seg.start, pose),
      end: transformPoint(seg.end, pose),
    };
  }
  if (seg.type === "bezier") {
    return {
      type: "bezier",
      p0: transformPoint(seg.p0, pose),
      p1: transformPoint(seg.p1, pose),
      p2: transformPoint(seg.p2, pose),
      p3: transformPoint(seg.p3, pose),
    };
  }
  return {
    type: "arc",
    center: transformPoint(seg.center, pose),
    radiusMm: seg.radiusMm,
    startDeg: seg.startDeg + pose.headingDeg,
    sweepDeg: seg.sweepDeg,
  };
}

function segmentToSvgPath(seg: Segment): string {
  if (seg.type === "line") {
    return `M ${seg.start.x.toFixed(3)} ${(-seg.start.y).toFixed(3)} L ${seg.end.x.toFixed(3)} ${(-seg.end.y).toFixed(3)}`;
  }
  if (seg.type === "bezier") {
    return `M ${seg.p0.x.toFixed(3)} ${(-seg.p0.y).toFixed(3)} C ${seg.p1.x.toFixed(3)} ${(-seg.p1.y).toFixed(3)}, ${seg.p2.x.toFixed(3)} ${(-seg.p2.y).toFixed(3)}, ${seg.p3.x.toFixed(3)} ${(-seg.p3.y).toFixed(3)}`;
  }
  const p0 = arcPoint(seg.center, seg.radiusMm, seg.startDeg);
  const p1 = arcPoint(seg.center, seg.radiusMm, seg.startDeg + seg.sweepDeg);
  const largeArc = Math.abs(seg.sweepDeg) > 180 ? 1 : 0;
  // Because SVG Y is inverted relative to math Y, CCW (positive sweepDeg) maps to sweepFlag = 0.
  const sweepFlag = seg.sweepDeg >= 0 ? 0 : 1;
  return `M ${p0.x.toFixed(3)} ${(-p0.y).toFixed(3)} A ${seg.radiusMm.toFixed(3)} ${seg.radiusMm.toFixed(3)} 0 ${largeArc} ${sweepFlag} ${p1.x.toFixed(3)} ${(-p1.y).toFixed(3)}`;
}

function evalCubicBezierDeriv(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}

function offsetSegmentToSvgPath(seg: Segment, offsetMm: number): string {
  if (Math.abs(offsetMm) < 1e-6) return segmentToSvgPath(seg);
  if (seg.type === "line") {
    const dx = seg.end.x - seg.start.x;
    const dy = seg.end.y - seg.start.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) return segmentToSvgPath(seg);
    const nx = (-dy / len) * offsetMm;
    const ny = (dx / len) * offsetMm;
    return `M ${(seg.start.x + nx).toFixed(3)} ${(-(seg.start.y + ny)).toFixed(3)} L ${(seg.end.x + nx).toFixed(3)} ${(-(seg.end.y + ny)).toFixed(3)}`;
  }
  if (seg.type === "arc") {
    // For CCW arc (sweepDeg >= 0), center lies on the left (+normal), so left offset shrinks radius.
    const r = seg.sweepDeg >= 0 ? seg.radiusMm - offsetMm : seg.radiusMm + offsetMm;
    if (r <= 0.1) return segmentToSvgPath(seg);
    const p0 = arcPoint(seg.center, r, seg.startDeg);
    const p1 = arcPoint(seg.center, r, seg.startDeg + seg.sweepDeg);
    const largeArc = Math.abs(seg.sweepDeg) > 180 ? 1 : 0;
    const sweepFlag = seg.sweepDeg >= 0 ? 0 : 1;
    return `M ${p0.x.toFixed(3)} ${(-p0.y).toFixed(3)} A ${r.toFixed(3)} ${r.toFixed(3)} 0 ${largeArc} ${sweepFlag} ${p1.x.toFixed(3)} ${(-p1.y).toFixed(3)}`;
  }
  const steps = 24;
  const parts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pt = evalCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, t);
    const d = evalCubicBezierDeriv(seg.p0, seg.p1, seg.p2, seg.p3, t);
    const len = Math.hypot(d.x, d.y);
    const ox = len > 1e-9 ? pt.x + (-d.y / len) * offsetMm : pt.x;
    const oy = len > 1e-9 ? pt.y + (d.x / len) * offsetMm : pt.y;
    parts.push(`${i === 0 ? "M" : "L"} ${ox.toFixed(3)} ${(-oy).toFixed(3)}`);
  }
  return parts.join(" ");
}

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function createBounds(): Bounds {
  return { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
}

function expandBounds(b: Bounds, x: number, y: number): void {
  const sy = -y;
  if (x < b.minX) b.minX = x;
  if (x > b.maxX) b.maxX = x;
  if (sy < b.minY) b.minY = sy;
  if (sy > b.maxY) b.maxY = sy;
}

function expandSegmentBounds(b: Bounds, seg: Segment): void {
  if (seg.type === "line") {
    expandBounds(b, seg.start.x, seg.start.y);
    expandBounds(b, seg.end.x, seg.end.y);
    return;
  }
  if (seg.type === "bezier") {
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const p = evalCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, i / steps);
      expandBounds(b, p.x, p.y);
    }
    return;
  }
  const steps = Math.max(4, Math.ceil(Math.abs(seg.sweepDeg) / 5));
  for (let i = 0; i <= steps; i++) {
    const a = seg.startDeg + (seg.sweepDeg * i) / steps;
    const p = arcPoint(seg.center, seg.radiusMm, a);
    expandBounds(b, p.x, p.y);
  }
}

export function renderTrackSvg(item: TrackItem, activeStateIndex?: number, defaultGaugeMm?: number): string {
  const bounds = createBounds();
  const { ports, paths, states } = item.geometry;
  const activeSet =
    activeStateIndex !== undefined && states && states[activeStateIndex]
      ? new Set(states[activeStateIndex].activePaths)
      : null;

  const pathGauge = (p: PathDef): number | undefined => p.gaugeMm ?? item.gaugeMm ?? defaultGaugeMm;

  let maxGauge = 0;
  for (const p of paths) {
    const g = pathGauge(p);
    if (g && g > maxGauge) maxGauge = g;
    for (const seg of p.segments) expandSegmentBounds(bounds, seg);
  }
  for (const port of ports) expandBounds(bounds, port.x, port.y);
  if (item.kind === "TURNTABLE" && item.turntable) {
    const r = item.turntable.outerDiameterMm / 2;
    expandBounds(bounds, -r, -r);
    expandBounds(bounds, r, r);
  }
  if (item.kind === "TRANSFERTABLE" && item.transferTable) {
    const hx = item.transferTable.outerLengthMm / 2;
    const hy = item.transferTable.outerWidthMm / 2;
    expandBounds(bounds, -hx, -hy);
    expandBounds(bounds, hx, hy);
  }

  if (!Number.isFinite(bounds.minX)) {
    return `<svg viewBox="-10 -10 20 20" xmlns="http://www.w3.org/2000/svg"></svg>`;
  }

  if (maxGauge > 0) {
    const half = maxGauge / 2;
    bounds.minX -= half;
    bounds.maxX += half;
    bounds.minY -= half;
    bounds.maxY += half;
  }

  const w = Math.max(20, bounds.maxX - bounds.minX);
  const h = Math.max(10, bounds.maxY - bounds.minY);
  const pad = Math.max(14, Math.max(w, h) * 0.14);
  const vbX = bounds.minX - pad;
  const vbY = bounds.minY - pad;
  const vbW = w + pad * 2;
  const vbH = h + pad * 2;
  const stroke = Math.max(1.4, Math.min(4.2, Math.max(vbW, vbH) * 0.015));
  const fontSize = Math.max(6, Math.min(18, Math.max(vbW, vbH) * 0.055));

  const pathEls: string[] = [];
  if (item.kind === "TURNTABLE" && item.turntable) {
    const tt = item.turntable;
    const outerR = tt.outerDiameterMm / 2;
    const pitR = tt.pitDiameterMm / 2;
    const brHalfL = tt.bridgeLengthMm / 2;
    const brHalfW = Math.max(4, (defaultGaugeMm ?? item.gaugeMm ?? 12) * 0.9);
    if (tt.squarePlate) {
      pathEls.push(
        `<rect data-part="turntable-frame" x="${(-outerR).toFixed(2)}" y="${(-outerR).toFixed(2)}" width="${tt.outerDiameterMm.toFixed(2)}" height="${tt.outerDiameterMm.toFixed(2)}" rx="4" fill="#e2e8f0" stroke="#94a3b8" stroke-width="${(stroke * 0.5).toFixed(2)}"/>`
      );
    } else {
      pathEls.push(
        `<circle data-part="turntable-frame" cx="0" cy="0" r="${outerR.toFixed(2)}" fill="#e2e8f0" stroke="#94a3b8" stroke-width="${(stroke * 0.5).toFixed(2)}"/>`
      );
    }
    pathEls.push(
      `<circle data-part="turntable-pit" cx="0" cy="0" r="${pitR.toFixed(2)}" fill="#cbd5e1" stroke="#64748b" stroke-width="${(stroke * 0.55).toFixed(2)}"/>`
    );
    pathEls.push(
      `<rect data-part="turntable-bridge" x="${(-brHalfL).toFixed(2)}" y="${(-brHalfW).toFixed(2)}" width="${tt.bridgeLengthMm.toFixed(2)}" height="${(brHalfW * 2).toFixed(2)}" rx="1.5" fill="#94a3b8" stroke="#475569" stroke-width="${(stroke * 0.45).toFixed(2)}"/>`
    );
  } else if (item.kind === "TRANSFERTABLE" && item.transferTable) {
    const tf = item.transferTable;
    const ox = tf.outerLengthMm / 2;
    const oy = tf.outerWidthMm / 2;
    const px = tf.pitLengthMm / 2;
    const py = tf.pitWidthMm / 2;
    const brHalfL = tf.bridgeLengthMm / 2;
    const brHalfW = Math.max(4, (defaultGaugeMm ?? item.gaugeMm ?? 12) * 0.9);
    const guideX = px * 0.7;
    pathEls.push(
      `<rect data-part="transfertable-frame" x="${(-ox).toFixed(2)}" y="${(-oy).toFixed(2)}" width="${tf.outerLengthMm.toFixed(2)}" height="${tf.outerWidthMm.toFixed(2)}" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="${(stroke * 0.5).toFixed(2)}"/>`
    );
    pathEls.push(
      `<rect data-part="transfertable-pit" x="${(-px).toFixed(2)}" y="${(-py).toFixed(2)}" width="${tf.pitLengthMm.toFixed(2)}" height="${tf.pitWidthMm.toFixed(2)}" fill="#cbd5e1" stroke="#64748b" stroke-width="${(stroke * 0.55).toFixed(2)}"/>`
    );
    for (const gx of [-guideX, guideX]) {
      pathEls.push(
        `<line data-part="transfertable-guide" x1="${gx.toFixed(2)}" y1="${(-py).toFixed(2)}" x2="${gx.toFixed(2)}" y2="${py.toFixed(2)}" stroke="#475569" stroke-width="${(stroke * 0.45).toFixed(2)}" stroke-dasharray="${(stroke * 1.5).toFixed(1)} ${(stroke * 1.0).toFixed(1)}"/>`
      );
    }
    pathEls.push(
      `<rect data-part="transfertable-bridge" x="${(-brHalfL).toFixed(2)}" y="${(-brHalfW).toFixed(2)}" width="${tf.bridgeLengthMm.toFixed(2)}" height="${(brHalfW * 2).toFixed(2)}" rx="1.5" fill="#94a3b8" stroke="#475569" stroke-width="${(stroke * 0.45).toFixed(2)}"/>`
    );
  }
  // Draw inactive paths first so active paths stand out on top
  paths.forEach((p) => {
    const isActive = activeSet === null || activeSet.has(p.id);
    if (!isActive) {
      const g = pathGauge(p);
      if (g && g > 0) {
        const half = g / 2;
        const leftD = p.segments.map((s) => offsetSegmentToSvgPath(s, half)).join(" ");
        const rightD = p.segments.map((s) => offsetSegmentToSvgPath(s, -half)).join(" ");
        const sw = Math.max(0.7, stroke * 0.5).toFixed(2);
        const da = `${(stroke * 2.0).toFixed(1)} ${(stroke * 1.4).toFixed(1)}`;
        pathEls.push(
          `<path d="${leftD}" fill="none" stroke="#94a3b8" stroke-width="${sw}" stroke-dasharray="${da}" stroke-linecap="round"/>`
        );
        pathEls.push(
          `<path d="${rightD}" fill="none" stroke="#94a3b8" stroke-width="${sw}" stroke-dasharray="${da}" stroke-linecap="round"/>`
        );
      } else {
        const d = p.segments.map(segmentToSvgPath).join(" ");
        pathEls.push(
          `<path d="${d}" fill="none" stroke="#94a3b8" stroke-width="${(stroke * 0.9).toFixed(2)}" stroke-dasharray="${(stroke * 2.2).toFixed(1)} ${(stroke * 1.6).toFixed(1)}" stroke-linecap="round"/>`
        );
      }
    }
  });
  // Draw ballast ribbons underneath active rails so shared rails remain crisp on top
  paths.forEach((p) => {
    const isActive = activeSet === null || activeSet.has(p.id);
    if (isActive) {
      const g = pathGauge(p);
      const d = p.segments.map(segmentToSvgPath).join(" ");
      const bedW = g && g > 0 ? Math.max(stroke * 3.1, g + stroke * 1.8) : stroke * 3.1;
      pathEls.push(
        `<path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="${bedW.toFixed(2)}" stroke-linecap="round" opacity="0.5"/>`
      );
    }
  });
  paths.forEach((p) => {
    const isActive = activeSet === null || activeSet.has(p.id);
    if (isActive) {
      const g = pathGauge(p);
      const railColor = activeSet ? "#1d4ed8" : "#0f172a";
      if (g && g > 0) {
        const half = g / 2;
        const leftD = p.segments.map((s) => offsetSegmentToSvgPath(s, half)).join(" ");
        const rightD = p.segments.map((s) => offsetSegmentToSvgPath(s, -half)).join(" ");
        const railW = Math.max(0.85, Math.min(stroke * 0.68, g * 0.22)).toFixed(2);
        pathEls.push(
          `<path d="${leftD}" fill="none" stroke="${railColor}" stroke-width="${railW}" stroke-linecap="round"/>`
        );
        pathEls.push(
          `<path d="${rightD}" fill="none" stroke="${railColor}" stroke-width="${railW}" stroke-linecap="round"/>`
        );
      } else {
        const d = p.segments.map(segmentToSvgPath).join(" ");
        pathEls.push(
          `<path d="${d}" fill="none" stroke="${railColor}" stroke-width="${stroke.toFixed(2)}" stroke-linecap="round"/>`
        );
      }
    }
  });

  const portEls: string[] = [];
  const tickLen = Math.max(4, Math.min(14, Math.max(vbW, vbH) * 0.045));
  const rDot = Math.max(1.8, stroke * 0.85);
  for (const port of ports) {
    const hr = degToRad(port.headingDeg);
    const tx = port.x + Math.cos(hr) * tickLen;
    const ty = port.y + Math.sin(hr) * tickLen;
    const lx = port.x + Math.cos(hr) * (tickLen + fontSize * 0.85);
    const ly = port.y + Math.sin(hr) * (tickLen + fontSize * 0.85);
    portEls.push(
      `<line x1="${port.x.toFixed(2)}" y1="${(-port.y).toFixed(2)}" x2="${tx.toFixed(2)}" y2="${(-ty).toFixed(2)}" stroke="#1d4ed8" stroke-width="${(stroke * 0.45).toFixed(2)}"/>`
    );
    portEls.push(
      `<circle cx="${port.x.toFixed(2)}" cy="${(-port.y).toFixed(2)}" r="${rDot.toFixed(2)}" fill="#ffffff" stroke="#1d4ed8" stroke-width="${(stroke * 0.5).toFixed(2)}"/>`
    );
    portEls.push(
      `<text x="${lx.toFixed(2)}" y="${(-ly + fontSize * 0.32).toFixed(2)}" font-size="${fontSize.toFixed(1)}" font-family="ui-monospace, monospace" font-weight="700" fill="#1e3a8a" text-anchor="middle">${escapeAttr(port.id)}</text>`
    );
  }

  return `<svg viewBox="${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(item.name)}">
    ${pathEls.join("\n    ")}
    ${portEls.join("\n    ")}
  </svg>`;
}

export function renderLayoutSvg(
  layout: LayoutDoc,
  lookup: Map<string, TrackItem>,
  catalogGauges?: Map<string, number>
): string {
  const bounds = createBounds();
  if (layout.board) {
    expandBounds(bounds, layout.board.xMm, layout.board.yMm);
    expandBounds(bounds, layout.board.xMm + layout.board.widthMm, layout.board.yMm + layout.board.depthMm);
  }

  const placedMap = new Map<string, PlacedTrack>();
  const trackEls: string[] = [];

  const pushTrackSeg = (seg: Segment, color: string, structure?: string, hidden?: boolean, gaugeMm?: number): void => {
    if (gaugeMm && gaugeMm > 0) {
      const half = gaugeMm / 2;
      const dCenter = segmentToSvgPath(seg);
      const dL = offsetSegmentToSvgPath(seg, half);
      const dR = offsetSegmentToSvgPath(seg, -half);
      const dash = structure === "TUNNEL" || hidden ? ' stroke-dasharray="8 6"' : "";
      const opacity = structure === "TUNNEL" || hidden ? ' opacity="0.55"' : "";
      const railW = Math.max(1.1, Math.min(2.2, gaugeMm * 0.16)).toFixed(2);
      if (structure === "BRIDGE") {
        trackEls.push(
          `<path d="${dCenter}" fill="none" stroke="#94a3b8" stroke-width="${(gaugeMm + 4).toFixed(1)}" stroke-linecap="round" opacity="0.4"${dash}/>`
        );
      }
      trackEls.push(`<path d="${dL}" fill="none" stroke="${color}" stroke-width="${railW}" stroke-linecap="round"${dash}${opacity}/>`);
      trackEls.push(`<path d="${dR}" fill="none" stroke="${color}" stroke-width="${railW}" stroke-linecap="round"${dash}${opacity}/>`);
      return;
    }
    const d = segmentToSvgPath(seg);
    if (structure === "BRIDGE") {
      trackEls.push(
        `<path d="${d}" fill="none" stroke="#94a3b8" stroke-width="6.5" stroke-linecap="round" opacity="0.45"${hidden ? ' stroke-dasharray="8 6"' : ""}/>`
      );
      trackEls.push(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"${hidden ? ' stroke-dasharray="8 6" opacity="0.55"' : ""}/>`
      );
      return;
    }
    if (structure === "TUNNEL" || hidden) {
      trackEls.push(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2" stroke-dasharray="8 6" stroke-linecap="round" opacity="0.55"/>`
      );
      return;
    }
    trackEls.push(
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`
    );
  };

  const trackCatalogGauge = (trackRef: string): number | undefined => {
    const idx = trackRef.indexOf(":");
    if (idx > 0) {
      const ns = trackRef.slice(0, idx);
      if (ns !== "custom") {
        const g = catalogGauges?.get(ns);
        if (g !== undefined) return g;
      }
    }
    return layout.gaugeMm;
  };

  for (const pt of layout.tracks) {
    placedMap.set(pt.id, pt);
    const item = lookup.get(pt.trackRef);
    const catGauge = trackCatalogGauge(pt.trackRef);
    const isCustom = pt.trackRef.startsWith("custom:");
    const color = isCustom
      ? "#7c3aed"
      : item && (item.kind === "TURNOUT" || item.kind === "DOUBLE_SLIP")
        ? "#1d4ed8"
        : "#0f172a";
    if (pt.segments && pt.segments.length > 0) {
      const g = item?.geometry.paths[0]?.gaugeMm ?? item?.gaugeMm ?? catGauge;
      for (const seg of pt.segments) {
        const ts = transformSegment(seg, pt.pose);
        expandSegmentBounds(bounds, ts);
        pushTrackSeg(ts, color, pt.structure, pt.hidden, g);
      }
      continue;
    }
    if (pt.pathSegments && Object.keys(pt.pathSegments).length > 0) {
      if (item) {
        for (const p of item.geometry.paths) {
          const segs = pt.pathSegments[p.id] ?? p.segments;
          const g = p.gaugeMm ?? item.gaugeMm ?? catGauge;
          for (const seg of segs) {
            const ts = transformSegment(seg, pt.pose);
            expandSegmentBounds(bounds, ts);
            pushTrackSeg(ts, color, pt.structure, pt.hidden, g);
          }
        }
      } else {
        for (const segs of Object.values(pt.pathSegments)) {
          for (const seg of segs) {
            const ts = transformSegment(seg, pt.pose);
            expandSegmentBounds(bounds, ts);
            pushTrackSeg(ts, color, pt.structure, pt.hidden, catGauge);
          }
        }
      }
      continue;
    }
    if (!item) continue;
    for (const p of item.geometry.paths) {
      const g = p.gaugeMm ?? item.gaugeMm ?? catGauge;
      for (const seg of p.segments) {
        const ts = transformSegment(seg, pt.pose);
        expandSegmentBounds(bounds, ts);
        pushTrackSeg(ts, color, pt.structure, pt.hidden, g);
      }
    }
  }

  const worldPort = (trackId: string, portId: string): Vec2 | null => {
    const pt = placedMap.get(trackId);
    if (!pt) return null;
    const item = lookup.get(pt.trackRef);
    const port = item?.geometry.ports.find((p) => p.id === portId);
    if (!port) return { x: pt.pose.x, y: pt.pose.y };
    return transformPoint({ x: port.x, y: port.y }, pt.pose);
  };

  const overlayEls: string[] = [];
  if (layout.board) {
    const { xMm, yMm, widthMm, depthMm } = layout.board;
    overlayEls.push(
      `<rect x="${xMm.toFixed(1)}" y="${(-(yMm + depthMm)).toFixed(1)}" width="${widthMm.toFixed(1)}" height="${depthMm.toFixed(1)}" fill="#ffffff" fill-opacity="0.7" stroke="#94a3b8" stroke-width="2" stroke-dasharray="10 6"/>`
    );
  }

  if (layout.scenery) {
    const toPts = (pts: Vec2[]): string => {
      pts.forEach((p) => expandBounds(bounds, p.x, p.y));
      return pts.map((p) => `${p.x.toFixed(1)},${(-p.y).toFixed(1)}`).join(" ");
    };
    const areaColors: Record<string, { fill: string; stroke: string }> = {
      WATER: { fill: "#dbeafe", stroke: "#93c5fd" },
      FOREST: { fill: "#dcfce7", stroke: "#86efac" },
      MEADOW: { fill: "#ecfccb", stroke: "#bef264" },
      ROCK: { fill: "#e2e8f0", stroke: "#cbd5e1" },
      PAVED: { fill: "#f1f5f9", stroke: "#cbd5e1" },
      OTHER: { fill: "#f3f4f6", stroke: "#d1d5db" },
    };
    for (const area of layout.scenery.areas ?? []) {
      const col = areaColors[area.kind] ?? areaColors.OTHER;
      overlayEls.push(
        `<polygon points="${toPts(area.polygon)}" fill="${col.fill}" fill-opacity="0.75" stroke="${col.stroke}" stroke-width="1.4"/>`
      );
    }
    for (const c of layout.scenery.terrain?.contours ?? []) {
      overlayEls.push(
        `<polygon points="${toPts(c.polygon)}" fill="none" stroke="#b45309" stroke-width="1.4" stroke-dasharray="6 4" opacity="0.55"/>`
      );
    }
    for (const r of layout.scenery.roads ?? []) {
      overlayEls.push(
        `<polyline points="${toPts(r.points)}" fill="none" stroke="#cbd5e1" stroke-width="${r.widthMm.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`
      );
    }
    for (const b of layout.scenery.buildings ?? []) {
      overlayEls.push(
        `<polygon points="${toPts(b.footprint)}" fill="#fde68a" fill-opacity="0.55" stroke="#b45309" stroke-width="1.8"/>`
      );
    }
  }

  if (layout.digital?.isolations) {
    for (const iso of layout.digital.isolations) {
      const p = worldPort(iso.a.trackId, iso.a.port);
      if (p) {
        overlayEls.push(
          `<circle cx="${p.x.toFixed(1)}" cy="${(-p.y).toFixed(1)}" r="7" fill="#fee2e2" stroke="#b91c1c" stroke-width="2.5"/>`
        );
      }
    }
  }

  if (layout.digital?.signals) {
    for (const sig of layout.digital.signals) {
      const p = sig.at.port ? worldPort(sig.at.trackId, sig.at.port) : worldPort(sig.at.trackId, "a");
      if (p) {
        overlayEls.push(
          `<circle cx="${p.x.toFixed(1)}" cy="${(-p.y - 14).toFixed(1)}" r="6" fill="#15803d" stroke="#ffffff" stroke-width="2"/>`
        );
        if (sig.name) {
          overlayEls.push(
            `<text x="${p.x.toFixed(1)}" y="${(-p.y - 25).toFixed(1)}" font-size="18" font-family="ui-monospace, monospace" font-weight="700" fill="#14532d" stroke="#ffffff" stroke-width="5" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">${escapeAttr(sig.name)}</text>`
          );
        }
      }
    }
  }

  if (layout.digital?.blocks) {
    const placedLabels: Array<{ x: number; y: number }> = [];
    for (const b of layout.digital.blocks) {
      const firstId = b.trackIds?.[0] ?? b.sections?.[0]?.trackId;
      const pt = firstId ? placedMap.get(firstId) : undefined;
      if (pt && b.name) {
        const lx = pt.pose.x;
        let ly = -pt.pose.y + 26;
        while (placedLabels.some((pl) => Math.abs(pl.x - lx) < 110 && Math.abs(pl.y - ly) < 24)) {
          ly += 24;
        }
        placedLabels.push({ x: lx, y: ly });
        overlayEls.push(
          `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="18" font-family="system-ui, sans-serif" font-weight="600" fill="#1d4ed8" stroke="#ffffff" stroke-width="5" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">${escapeAttr(b.name)}</text>`
        );
      }
    }
  }

  if (!Number.isFinite(bounds.minX)) {
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"></svg>`;
  }

  const pad = 45;
  const vbX = bounds.minX - pad;
  const vbY = bounds.minY - pad;
  const vbW = bounds.maxX - bounds.minX + pad * 2;
  const vbH = bounds.maxY - bounds.minY + pad * 2;

  return `<svg viewBox="${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(layout.name)}">
    ${overlayEls.join("\n    ")}
    ${trackEls.join("\n    ")}
  </svg>`;
}

export interface PrototypeSilhouette {
  viewBox: string;
  bodyPath: string;
  detailPaths?: string[];
  wheels?: Array<{ cx: number; r: number }>;
}

const GENERIC_SILHOUETTES: Record<string, PrototypeSilhouette> = {
  STEAM: {
    viewBox: "0 0 200 60",
    bodyPath: "M 18 44 L 22 24 L 94 24 L 94 15 L 122 15 L 122 44 Z M 126 44 L 126 24 L 182 24 L 182 44 Z",
    detailPaths: ["M 28 24 L 28 15 L 34 15 L 34 24", "M 56 24 A 5 5 0 0 1 66 24", "M 98 20 L 116 20 L 116 29 L 98 29 Z", "M 12 42 L 18 42 M 182 42 L 188 42"],
    wheels: [{ cx: 30, r: 4 }, { cx: 52, r: 7 }, { cx: 70, r: 7 }, { cx: 88, r: 7 }, { cx: 138, r: 4.5 }, { cx: 170, r: 4.5 }],
  },
  ELECTRIC: {
    viewBox: "0 0 200 60",
    bodyPath: "M 22 44 L 26 20 L 174 20 L 178 44 Z",
    detailPaths: ["M 48 20 L 60 10 L 72 20 M 54 10 L 66 10", "M 128 20 L 140 10 L 152 20 M 134 10 L 146 10", "M 30 25 L 46 25 L 46 31 L 30 31 Z", "M 154 25 L 170 25 L 170 31 L 154 31 Z", "M 15 42 L 22 42 M 178 42 L 185 42"],
    wheels: [{ cx: 48, r: 5 }, { cx: 68, r: 5 }, { cx: 132, r: 5 }, { cx: 152, r: 5 }],
  },
  DIESEL: {
    viewBox: "0 0 200 60",
    bodyPath: "M 24 44 L 28 22 L 172 22 L 176 44 Z",
    detailPaths: ["M 34 27 L 50 27 L 50 32 L 34 32 Z", "M 150 27 L 166 27 L 166 32 L 150 32 Z", "M 62 29 L 138 29", "M 16 42 L 24 42 M 176 42 L 184 42"],
    wheels: [{ cx: 48, r: 5 }, { cx: 68, r: 5 }, { cx: 132, r: 5 }, { cx: 152, r: 5 }],
  },
  RAILCAR: {
    viewBox: "0 0 200 60",
    bodyPath: "M 18 44 Q 20 22 46 20 L 174 20 Q 182 20 182 28 L 182 44 Z",
    detailPaths: ["M 32 27 L 50 27 L 50 33 L 32 33 Z", "M 62 27 L 166 27 L 166 33 L 62 33 Z", "M 12 42 L 18 42 M 182 42 L 188 42"],
    wheels: [{ cx: 46, r: 4.6 }, { cx: 66, r: 4.6 }, { cx: 134, r: 4.6 }, { cx: 154, r: 4.6 }],
  },
  PASSENGER: {
    viewBox: "0 0 200 60",
    bodyPath: "M 18 45 L 18 22 Q 18 18 24 18 L 176 18 Q 182 18 182 22 L 182 45 Z",
    detailPaths: [
      "M 26 25 L 40 25 L 40 33 L 26 33 Z",
      "M 46 25 L 60 25 L 60 33 L 46 33 Z",
      "M 66 25 L 80 25 L 80 33 L 66 33 Z",
      "M 86 25 L 100 25 L 100 33 L 86 33 Z",
      "M 106 25 L 120 25 L 120 33 L 106 33 Z",
      "M 126 25 L 140 25 L 140 33 L 126 33 Z",
      "M 146 25 L 160 25 L 160 33 L 146 33 Z",
      "M 166 25 L 174 25 L 174 33 L 166 33 Z",
      "M 12 43 L 18 43 M 182 43 L 188 43",
    ],
    wheels: [{ cx: 40, r: 4.2 }, { cx: 56, r: 4.2 }, { cx: 144, r: 4.2 }, { cx: 160, r: 4.2 }],
  },
  TANK: {
    viewBox: "0 0 200 60",
    bodyPath: "M 26 42 L 174 42 L 174 45 L 26 45 Z M 40 22 L 160 22 A 10 10 0 0 1 160 42 L 40 42 A 10 10 0 0 1 40 22 Z",
    detailPaths: ["M 92 17 L 108 17 L 108 22 L 92 22 Z", "M 20 43 L 26 43 M 174 43 L 180 43"],
    wheels: [{ cx: 50, r: 4.2 }, { cx: 66, r: 4.2 }, { cx: 134, r: 4.2 }, { cx: 150, r: 4.2 }],
  },
  BOX: {
    viewBox: "0 0 200 60",
    bodyPath: "M 28 45 L 28 21 L 172 21 L 172 45 Z",
    detailPaths: ["M 84 21 L 84 45 M 116 21 L 116 45 M 28 21 Q 100 16 172 21", "M 22 43 L 28 43 M 172 43 L 178 43"],
    wheels: [{ cx: 52, r: 4.2 }, { cx: 148, r: 4.2 }],
  },
  OPEN: {
    viewBox: "0 0 200 60",
    bodyPath: "M 28 45 L 28 31 L 172 31 L 172 45 Z",
    detailPaths: ["M 52 31 L 52 45 M 76 31 L 76 45 M 100 31 L 100 45 M 124 31 L 124 45 M 148 31 L 148 45", "M 22 43 L 28 43 M 172 43 L 178 43"],
    wheels: [{ cx: 52, r: 4.2 }, { cx: 148, r: 4.2 }],
  },
  HOPPER: {
    viewBox: "0 0 200 60",
    bodyPath: "M 32 42 L 26 22 L 174 22 L 168 42 L 142 46 L 58 46 Z",
    detailPaths: ["M 68 22 L 68 44 M 100 22 L 100 46 M 132 22 L 132 44", "M 20 43 L 28 43 M 172 43 L 180 43"],
    wheels: [{ cx: 48, r: 4.2 }, { cx: 64, r: 4.2 }, { cx: 136, r: 4.2 }, { cx: 152, r: 4.2 }],
  },
  FLAT: {
    viewBox: "0 0 200 60",
    bodyPath: "M 22 45 L 22 39 L 178 39 L 178 45 Z",
    detailPaths: ["M 16 42 L 22 42 M 178 42 L 184 42"],
    wheels: [{ cx: 46, r: 4.2 }, { cx: 62, r: 4.2 }, { cx: 138, r: 4.2 }, { cx: 154, r: 4.2 }],
  },
};

let elevUid = 0;

function shadeHex(hex: string, factor: number): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : "64748b";
  const n = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function fmt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(1) : "0.0";
}

function drawTrackBed(
  bodies: Array<[number, number]>,
  railY: number,
  width = 280,
  span?: [number, number]
): string {
  const xStart = span ? Math.max(2, span[0]) : 2;
  const xEnd = span ? Math.min(width - 2, span[1]) : width - 2;
  const spanW = Math.max(20, xEnd - xStart);
  const sleepers: string[] = [];
  for (let x = xStart + 6; x <= xEnd - 6; x += 9) {
    sleepers.push(`<rect x="${fmt(x)}" y="${railY + 2}" width="4" height="3" rx="0.5" fill="#6b5e51" opacity="0.75"/>`);
  }
  const slopeInset = Math.min(8, spanW * 0.08);
  return [
    `<polygon points="${fmt(xStart)},${railY + 10} ${fmt(xStart + slopeInset)},${railY + 2.5} ${fmt(xEnd - slopeInset)},${railY + 2.5} ${fmt(xEnd)},${railY + 10}" fill="#cbd5e1" opacity="0.65"/>`,
    sleepers.join(""),
    `<rect x="${fmt(xStart)}" y="${railY}" width="${fmt(spanW)}" height="2.4" rx="0.6" fill="#475569"/>`,
    `<line x1="${fmt(xStart)}" y1="${railY + 0.4}" x2="${fmt(xEnd)}" y2="${railY + 0.4}" stroke="#cbd5e1" stroke-width="0.7"/>`,
    ...bodies.map(
      ([x0, x1]) =>
        `<ellipse cx="${fmt((x0 + x1) / 2)}" cy="${railY + 0.6}" rx="${fmt((x1 - x0) * 0.48)}" ry="1.8" fill="#0f172a" opacity="0.2"/>`
    ),
  ].join("");
}

function drawBuffers(x0: number, x1: number, beamY: number, chassisColor: string, bufLen = 5.2): string {
  const bl = Math.max(2.0, bufLen);
  const shankH = Math.max(1.4, Math.min(2.4, bl * 0.46));
  const plateW = Math.max(1.2, Math.min(1.8, bl * 0.35));
  const plateH = Math.max(3.6, Math.min(5.8, bl * 1.12));
  const beamW = Math.max(2.0, Math.min(3.5, bl * 0.67));
  const beamH = Math.max(3.8, Math.min(6.8, bl * 1.3));
  return [
    // Left buffer & hook
    `<rect x="${fmt(x0 - bl)}" y="${fmt(beamY - shankH / 2)}" width="${fmt(bl)}" height="${fmt(shankH)}" fill="#334155"/>`,
    `<rect x="${fmt(x0 - bl - plateW * 0.78)}" y="${fmt(beamY - plateH / 2)}" width="${fmt(plateW)}" height="${fmt(plateH)}" rx="0.5" fill="#64748b" stroke="#1e293b" stroke-width="0.4"/>`,
    // Right buffer & hook
    `<rect x="${fmt(x1)}" y="${fmt(beamY - shankH / 2)}" width="${fmt(bl)}" height="${fmt(shankH)}" fill="#334155"/>`,
    `<rect x="${fmt(x1 + bl - plateW * 0.22)}" y="${fmt(beamY - plateH / 2)}" width="${fmt(plateW)}" height="${fmt(plateH)}" rx="0.5" fill="#64748b" stroke="#1e293b" stroke-width="0.4"/>`,
    // Buffer beams
    `<rect x="${fmt(x0)}" y="${fmt(beamY - beamH * 0.47)}" width="${fmt(beamW)}" height="${fmt(beamH)}" rx="0.5" fill="${chassisColor}"/>`,
    `<rect x="${fmt(x1 - beamW)}" y="${fmt(beamY - beamH * 0.47)}" width="${fmt(beamW)}" height="${fmt(beamH)}" rx="0.5" fill="${chassisColor}"/>`,
  ].join("");
}

function drawWheel(cx: number, r: number, railY: number, wheelColor: string, spokes: boolean): string {
  const cy = railY - r;
  const parts: string[] = [
    `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="#64748b" stroke="#1e293b" stroke-width="0.6"/>`,
    `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r * 0.84)}" fill="${spokes ? "#1e293b" : wheelColor}" stroke="#334155" stroke-width="0.35"/>`,
  ];
  if (spokes) {
    const numSpokes = r >= 7 ? 12 : 8;
    for (let i = 0; i < numSpokes; i++) {
      const ang = (i / numSpokes) * Math.PI * 2;
      const ex = cx + Math.cos(ang) * r * 0.82;
      const ey = cy + Math.sin(ang) * r * 0.82;
      parts.push(`<line x1="${fmt(cx)}" y1="${fmt(cy)}" x2="${fmt(ex)}" y2="${fmt(ey)}" stroke="${wheelColor}" stroke-width="${r >= 7 ? 0.9 : 0.7}"/>`);
    }
    // Counterweight arc at bottom
    parts.push(`<path d="M ${fmt(cx - r * 0.5)} ${fmt(cy + r * 0.35)} A ${fmt(r * 0.75)} ${fmt(r * 0.75)} 0 0 0 ${fmt(cx + r * 0.5)} ${fmt(cy + r * 0.35)} L ${fmt(cx + r * 0.3)} ${fmt(cy + r * 0.58)} L ${fmt(cx - r * 0.3)} ${fmt(cy + r * 0.58)} Z" fill="${wheelColor}"/>`);
  }
  parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(Math.max(1.2, r * 0.25))}" fill="${spokes ? wheelColor : "#94a3b8"}" stroke="#0f172a" stroke-width="0.35"/>`);
  return parts.join("");
}

function drawBogie(xa: number, xb: number, topY: number, railY: number, chassisColor: string): string {
  const w = xb - xa;
  const dark = shadeHex(chassisColor, 0.72);
  const mid = (xa + xb) / 2;
  if (w < 12) {
    return [
      `<rect x="${fmt(xa)}" y="${fmt(topY)}" width="${fmt(Math.max(3, w))}" height="4.4" rx="0.9" fill="${chassisColor}" stroke="#0f172a" stroke-width="0.4"/>`,
      `<rect x="${fmt(mid - Math.min(2, w * 0.28))}" y="${fmt(topY + 1.2)}" width="${fmt(Math.min(4, w * 0.56))}" height="2" rx="0.5" fill="${dark}"/>`,
    ].join("");
  }
  return [
    `<rect x="${fmt(xa)}" y="${fmt(topY)}" width="${fmt(w)}" height="5.2" rx="1.2" fill="${chassisColor}" stroke="#0f172a" stroke-width="0.45"/>`,
    `<rect x="${fmt(xa + 2.5)}" y="${fmt(topY + 1.4)}" width="${fmt(Math.max(2, w - 5))}" height="2.2" rx="0.6" fill="${dark}"/>`,
    `<rect x="${fmt(mid - 3.5)}" y="${fmt(topY + 4.4)}" width="7" height="3.2" rx="0.8" fill="${dark}"/>`,
    `<line x1="${fmt(mid - 2.2)}" y1="${fmt(topY + 5.3)}" x2="${fmt(mid + 2.2)}" y2="${fmt(topY + 5.3)}" stroke="#64748b" stroke-width="0.6"/>`,
    `<line x1="${fmt(mid - 2.2)}" y1="${fmt(topY + 6.5)}" x2="${fmt(mid + 2.2)}" y2="${fmt(topY + 6.5)}" stroke="#64748b" stroke-width="0.6"/>`,
    `<rect x="${fmt(xa + 3)}" y="${fmt(railY - 5.2)}" width="4" height="3" rx="0.6" fill="${dark}"/>`,
    `<rect x="${fmt(xb - 7)}" y="${fmt(railY - 5.2)}" width="4" height="3" rx="0.6" fill="${dark}"/>`,
  ].join("");
}

function drawPantograph(
  cx: number,
  roofY: number,
  style: "DIAMOND" | "SINGLE_ARM",
  raised: boolean,
  width?: "NARROW" | "WIDE",
  pxPerMm = 0.0115
): string {
  const pScale = Math.max(0.55, Math.min(1.05, pxPerMm / 0.0115));
  const sw = Math.max(0.75, pScale);
  const h = (raised ? 9.6 : 3.1) * pScale;
  const insW = 1.6 * pScale;
  const insH = 1.4 * pScale;
  const baseY = roofY - insH;
  const baseHW = 6.2 * pScale;
  const topY = roofY - h;
  const col = "#b91c1c";
  const parts: string[] = [
    // Insulators & base frame
    `<rect x="${fmt(cx - baseHW + 0.3 * pScale)}" y="${fmt(baseY)}" width="${fmt(insW)}" height="${fmt(insH + 0.2 * pScale)}" fill="#7c2d12"/>`,
    `<rect x="${fmt(cx + baseHW - insW - 0.3 * pScale)}" y="${fmt(baseY)}" width="${fmt(insW)}" height="${fmt(insH + 0.2 * pScale)}" fill="#7c2d12"/>`,
    `<line x1="${fmt(cx - baseHW)}" y1="${fmt(baseY)}" x2="${fmt(cx + baseHW)}" y2="${fmt(baseY)}" stroke="${col}" stroke-width="${fmt(1.05 * sw)}"/>`,
  ];
  if (style === "DIAMOND") {
    const midY = (baseY + topY) / 2;
    const hw = (raised ? 6.8 : 7.6) * pScale;
    parts.push(
      `<path d="M ${fmt(cx - 3.8 * pScale)} ${fmt(baseY)} L ${fmt(cx - hw)} ${fmt(midY)} L ${fmt(cx - 2.4 * pScale)} ${fmt(topY)} M ${fmt(cx + 3.8 * pScale)} ${fmt(baseY)} L ${fmt(cx + hw)} ${fmt(midY)} L ${fmt(cx + 2.4 * pScale)} ${fmt(topY)}" fill="none" stroke="${col}" stroke-width="${fmt(0.95 * sw)}" stroke-linejoin="round"/>`,
      `<line x1="${fmt(cx - 3.2 * pScale)}" y1="${fmt(midY)}" x2="${fmt(cx + 3.2 * pScale)}" y2="${fmt(midY)}" stroke="${col}" stroke-width="${fmt(0.6 * sw)}" opacity="0.8"/>`
    );
  } else {
    const midY = (baseY + topY) / 2;
    const kneeX = cx + (raised ? 6.8 : 7.8) * pScale;
    parts.push(
      `<path d="M ${fmt(cx - 3.2 * pScale)} ${fmt(baseY)} L ${fmt(kneeX)} ${fmt(midY)} L ${fmt(cx - 1.0 * pScale)} ${fmt(topY)}" fill="none" stroke="${col}" stroke-width="${fmt(1.05 * sw)}" stroke-linecap="round" stroke-linejoin="round"/>`,
      `<line x1="${fmt(cx + 0.8 * pScale)}" y1="${fmt(baseY)}" x2="${fmt(kneeX - 1.2 * pScale)}" y2="${fmt(midY)}" stroke="${col}" stroke-width="${fmt(0.55 * sw)}" opacity="0.7"/>`
    );
  }
  // Exaggerate the transverse width difference in side elevation.
  const half = (width === "WIDE" ? 7.6 : width === "NARROW" ? 5.2 : 6.4) * pScale;
  const hornDrop = 0.7 * pScale;
  const hornInset = 1.3 * pScale;
  parts.push(
    `<path d="M ${fmt(cx - half)} ${fmt(topY + hornDrop)} L ${fmt(cx - half + hornInset)} ${fmt(topY)} L ${fmt(cx + half - hornInset)} ${fmt(topY)} L ${fmt(cx + half)} ${fmt(topY + hornDrop)}" fill="none" stroke="#334155" stroke-width="${fmt(1.1 * sw)}" stroke-linecap="round"/>`
  );
  return parts.join("");
}

function drawWindow(x: number, y: number, w: number, h: number, glassId: string, frameColor = "#cbd5e1"): string {
  return [
    `<rect x="${fmt(x - 0.5)}" y="${fmt(y - 0.5)}" width="${fmt(w + 1)}" height="${fmt(h + 1)}" rx="0.9" fill="${frameColor}"/>`,
    `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="0.6" fill="url(#${glassId})"/>`,
  ].join("");
}

function drawLouvre(x: number, y: number, w: number, h: number, baseColor: string): string {
  const recess = shadeHex(baseColor, 0.72);
  const slat = shadeHex(baseColor, 0.5);
  const parts: string[] = [
    `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="0.6" fill="${recess}" stroke="${slat}" stroke-width="0.35"/>`,
  ];
  for (let lx = x + 1.4; lx < x + w - 0.9; lx += 2.1) {
    parts.push(`<line x1="${fmt(lx)}" y1="${fmt(y + 0.8)}" x2="${fmt(lx)}" y2="${fmt(y + h - 0.8)}" stroke="${slat}" stroke-width="0.7"/>`);
  }
  return parts.join("");
}

const ELEVATION_RAIL_Y = 73;

interface VehicleElevation {
  defs: string;
  body: string;
  x0: number;
  x1: number;
  pxPerMm: number;
  bufferOverhang: number;
}

function effectiveElevationHeightMm(visual: ResolvedVehicleVisual): number {
  const gScale = Math.max(0.42, Math.min(1, (visual.prototypeGaugeMm ?? 1435) / 1435));
  if (visual.appearance.bodyStyle === "FREIGHT" && visual.freightSubtype === "FLAT") {
    const deckMm = Math.round(1150 * gScale);
    const stakeMm = visual.hasStakes ? Math.round(1100 * gScale) : Math.round(250 * gScale);
    return Math.max(visual.heightMm, deckMm + stakeMm);
  }
  return visual.heightMm;
}

/** Draws one vehicle without track, centred on canvasWidth / 2 and standing on ELEVATION_RAIL_Y. */
function drawVehicleElevation(
  visual: ResolvedVehicleVisual,
  maxBodyW: number,
  forcedPxPerMm?: number,
  canvasWidth = 280
): VehicleElevation {
  const uid = `omr-ev-${++elevUid}`;
  const glassGrad = `${uid}-g`;
  const boilerGrad = `${uid}-b`;
  const bodyShadeGrad = `${uid}-s`;
  const roofShadeGrad = `${uid}-r`;
  const bodyClip = `${uid}-c`;

  const app = visual.appearance;
  const liv = visual.livery;
  const railY = ELEVATION_RAIL_Y;
  const gScale = Math.max(0.42, Math.min(1, (visual.prototypeGaugeMm ?? 1435) / 1435));
  const effectiveH = effectiveElevationHeightMm(visual);

  // Preserve true L:H aspect ratio without stretching short vehicles or squashing long trains
  const scaleByW = Number.isFinite(maxBodyW) ? maxBodyW / Math.max(1500, visual.lengthMm) : Infinity;
  const scaleByH = 50 / Math.max(1100, effectiveH);
  const pxPerMm = forcedPxPerMm !== undefined ? forcedPxPerMm : Math.min(scaleByW, scaleByH);
  const bodyW = Math.max(
    24,
    Number.isFinite(maxBodyW) ? Math.min(maxBodyW, visual.lengthMm * pxPerMm) : visual.lengthMm * pxPerMm
  );
  const x0 = (canvasWidth - bodyW) / 2;
  const x1 = x0 + bodyW;
  const rawPxH = effectiveH * pxPerMm;
  const pxH =
    forcedPxPerMm === undefined && Number.isFinite(maxBodyW) && visual.lengthMm >= 40000 && rawPxH < 24
      ? Math.min(34, Math.max(24, rawPxH))
      : Math.min(52, Math.max(12, rawPxH));
  const roofTopY = Math.max(14, railY - pxH);

  const mapX = (pos01: number): number => x0 + pos01 * bodyW;
  const wheels: AppearanceWheel[] = app.wheels ?? [];
  const wheelsCount = wheels.length;
  const minWheelR = wheelsCount >= 24 ? 1.6 : wheelsCount >= 12 ? 2.0 : 2.2;
  const wheelRad = (dMm: number): number => Math.max(minWheelR, Math.min(11.5, (dMm / 2) * pxPerMm));
  const maxWR = wheels.length ? Math.max(...wheels.map((w) => wheelRad(w.diameterMm))) : 4;
  const deckY =
    app.bodyStyle === "FREIGHT" && visual.freightSubtype === "FLAT"
      ? railY - Math.max(maxWR * 2 + 1.5, Math.min(pxH * 0.56, 1150 * gScale * pxPerMm))
      : (() => {
          const baseDeckMm = (app.bodyStyle === "FREIGHT" ? 1150 : app.bodyStyle === "COACH" ? 1080 : 1220) * gScale;
          const deckPx = Math.max(
            Math.min(11, maxWR * 2 + 0.8),
            Math.min(pxH * 0.34, Math.max(6, baseDeckMm * pxPerMm))
          );
          return railY - deckPx;
        })();
  const bufLen = Math.max(2.4, Math.min(5.8, 520 * gScale * pxPerMm));
  const bufferOverhang = bufLen + 1.2;

  const defs = `<defs>
    <linearGradient id="${glassGrad}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#334c63"/>
      <stop offset="45%" stop-color="#1e2f3d"/>
      <stop offset="65%" stop-color="#4e708c"/>
      <stop offset="100%" stop-color="#182430"/>
    </linearGradient>
    <linearGradient id="${boilerGrad}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${shadeHex(liv.body, 0.9)}"/>
      <stop offset="28%" stop-color="${shadeHex(liv.body, 1.5)}"/>
      <stop offset="60%" stop-color="${liv.body}"/>
      <stop offset="100%" stop-color="${shadeHex(liv.body, 0.55)}"/>
    </linearGradient>
    <linearGradient id="${bodyShadeGrad}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>
      <stop offset="40%" stop-color="#ffffff" stop-opacity="0.0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.22"/>
    </linearGradient>
    <linearGradient id="${roofShadeGrad}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${shadeHex(liv.roof, 1.25)}"/>
      <stop offset="100%" stop-color="${shadeHex(liv.roof, 0.78)}"/>
    </linearGradient>
  </defs>`;

  const parts: string[] = [];

  if (app.bodyStyle === "STEAM_TENDER" || app.bodyStyle === "STEAM_TANK") {
    const isTank = app.bodyStyle === "STEAM_TANK";
    const steam = app.steam ?? {};
    const locoEndX = isTank ? x1 : mapX(steam.locoFraction ?? 0.61);
    const frameY = deckY + 0.5;
    const boilerDiaPx = Math.max(12, Math.min(22, (steam.boilerDiameterMm ?? 1700) * pxPerMm));
    const boilerCenterY = Math.max(roofTopY + boilerDiaPx * 0.55 + 3, railY - (steam.boilerCenterHeightMm ?? 2900) * pxPerMm);
    const boilerTopY = boilerCenterY - boilerDiaPx / 2;
    const boilerBotY = boilerCenterY + boilerDiaPx / 2;
    const cabW = isTank ? bodyW * 0.24 : (locoEndX - x0) * 0.24;
    const cabX0 = isTank ? x1 - bodyW * 0.44 : locoEndX - cabW;
    const cabX1 = cabX0 + cabW;
    const smokeStartX = x0 + 5.5;
    const smokeLen = Math.max(12, (cabX0 - smokeStartX) * 0.23);
    const smokeEndX = smokeStartX + smokeLen;
    const barrelLen = Math.max(10, cabX0 - smokeEndX);
    const maxDrvR = Math.max(
      5.5,
      ...wheels.filter((w) => w.driven).map((w) => wheelRad(w.diameterMm))
    );
    const runBoardY = Math.min(frameY - 2.6, Math.max(boilerBotY + 0.4, railY - maxDrvR * 2 - 1.4));
    const locoBoardEndX = isTank ? x1 - 1 : locoEndX - 1;

    // Red bar frame
    parts.push(`<rect x="${fmt(x0 + 2)}" y="${fmt(frameY - 1)}" width="${fmt((isTank ? bodyW : locoEndX - x0) - 4)}" height="7.5" rx="0.8" fill="${liv.chassis}" stroke="#450a0a" stroke-width="0.45"/>`);
    // Under-boiler structural fill (eliminates see-through gap beneath boiler)
    const saddleH = Math.max(2, frameY - (boilerBotY - 1));
    parts.push(`<rect x="${fmt(smokeStartX + 1.5)}" y="${fmt(boilerBotY - 1)}" width="${fmt(Math.max(4, smokeLen - 2))}" height="${fmt(saddleH)}" fill="#181a1e" stroke="#0f172a" stroke-width="0.35"/>`);
    const fbX0 = cabX0 - barrelLen * 0.3;
    const fbW = cabX0 + 1 - fbX0;
    parts.push(`<rect x="${fmt(fbX0)}" y="${fmt(boilerBotY - 1)}" width="${fmt(fbW)}" height="${fmt(saddleH)}" fill="${shadeHex(liv.body, 0.78)}" stroke="#0f172a" stroke-width="0.35"/>`);
    // Dark boiler cradle / frame apron spanning between smokebox saddle and firebox
    const cradleTopY = boilerBotY - 0.8;
    const cradleBotY = Math.max(cradleTopY + 1, runBoardY + 0.8);
    parts.push(`<rect x="${fmt(smokeEndX - 0.5)}" y="${fmt(cradleTopY)}" width="${fmt(Math.max(4, fbX0 - smokeEndX + 1.5))}" height="${fmt(cradleBotY - cradleTopY)}" fill="#1e2226"/>`);
    // Lower recessed chassis spine down to bar frame behind drivers
    parts.push(`<rect x="${fmt(smokeEndX - 0.5)}" y="${fmt(cradleBotY - 0.4)}" width="${fmt(Math.max(4, fbX0 - smokeEndX + 1.5))}" height="${fmt(Math.max(1, frameY - cradleBotY + 0.4))}" fill="#262a30" opacity="0.92"/>`);
    // Vertical boiler-support ribs under the barrel
    const ribCount = 3;
    for (let i = 1; i <= ribCount; i++) {
      const rx = smokeEndX + ((fbX0 - smokeEndX) * i) / (ribCount + 1);
      parts.push(`<rect x="${fmt(rx - 0.9)}" y="${fmt(boilerBotY - 0.5)}" width="1.8" height="${fmt(Math.max(2, frameY - boilerBotY + 0.5))}" fill="#14171a"/>`);
    }
    // Horizontal air reservoirs tucked under the elevated running board
    const tankW = Math.min(22, barrelLen * 0.28);
    const tankY = runBoardY + 1.2;
    if (tankW > 7 && tankY < frameY - 0.8) {
      parts.push(`<rect x="${fmt(smokeEndX + 4)}" y="${fmt(tankY)}" width="${fmt(tankW)}" height="${fmt(Math.min(3.8, frameY - tankY))}" rx="1.6" fill="#2c3138" stroke="#0f172a" stroke-width="0.35"/>`);
      if (barrelLen * 0.65 > tankW + 10) {
        parts.push(`<rect x="${fmt(smokeEndX + 8 + tankW)}" y="${fmt(tankY)}" width="${fmt(tankW * 0.82)}" height="${fmt(Math.min(3.8, frameY - tankY))}" rx="1.6" fill="#2c3138" stroke="#0f172a" stroke-width="0.35"/>`);
      }
    }
    // Elevated running board with front step down to buffer beam & red valance stripe
    const stepX = smokeEndX - 1;
    parts.push(`<path d="M ${fmt(x0 + 1)} ${fmt(frameY - 1.4)} L ${fmt(stepX - 3)} ${fmt(frameY - 1.4)} L ${fmt(stepX + 1)} ${fmt(runBoardY)} L ${fmt(locoBoardEndX)} ${fmt(runBoardY)}" fill="none" stroke="#1e2226" stroke-width="2.2" stroke-linejoin="round"/>`);
    parts.push(`<path d="M ${fmt(x0 + 1)} ${fmt(frameY - 0.3)} L ${fmt(stepX - 2.4)} ${fmt(frameY - 0.3)} L ${fmt(stepX + 1.6)} ${fmt(runBoardY + 1.1)} L ${fmt(locoBoardEndX)} ${fmt(runBoardY + 1.1)}" fill="none" stroke="${liv.chassis}" stroke-width="1.05" stroke-linejoin="round"/>`);

    // Tender (if STEAM_TENDER)
    if (!isTank) {
      const tx0 = locoEndX + 4.5;
      const tx1 = x1;
      const tenderTop = boilerTopY + 1;
      const tenderH = frameY - tenderTop;
      // Drawbar
      parts.push(`<rect x="${fmt(locoEndX - 1)}" y="${fmt(frameY + 1.5)}" width="7" height="2.4" fill="#1e2226"/>`);
      // Tender frame
      parts.push(`<rect x="${fmt(tx0)}" y="${fmt(frameY - 1)}" width="${fmt(tx1 - tx0)}" height="6.8" rx="0.6" fill="${liv.chassis}" stroke="#450a0a" stroke-width="0.45"/>`);
      // Keep the coal bunker clear of the crew cabin and the rear water tank.
      const tw = tx1 - tx0;
      const isTub = steam.tenderStyle === "TUB";
      const top = tenderTop + (isTub ? 5 : 0);
      const bunker = tw * (isTub ? 0.43 : 0.76);
      const radius = isTub ? 4 : 0.8;
      parts.push(`<rect x="${tx0}" y="${top}" width="${tw}" height="${frameY - top}" rx="${radius}" fill="${liv.body}" stroke="#0f172a" stroke-width=".5"/>`);
      parts.push(`<rect x="${tx0}" y="${top}" width="${tw}" height="${frameY - top}" rx="${radius}" fill="url(#${bodyShadeGrad})"/>`);
      if (liv.stripe) parts.push(`<path d="M${tx0 + 1} ${top + 2} h${tw - 2}" stroke="${liv.stripe}" stroke-width=".7"/>`);
      if (steam.fuel === "OIL") {
        parts.push(`<g data-part="oil-tank"><rect x="${tx0 + 2}" y="${top - 5}" width="${bunker}" height="6" rx=".8" fill="${liv.body}" stroke="#525862" stroke-width=".45"/><path d="M${tx0 + 6} ${top - 6}h5" stroke="${liv.roof}" stroke-width="1.5"/></g>`);
      } else {
        parts.push(`<path data-part="coal" d="M${tx0 + 1} ${tenderTop + 1} q${bunker / 2} -6 ${bunker} 0 Z" fill="#141518"/>`);
        parts.push(`<path d="M${tx0} ${top + 4} V${tenderTop} h${bunker} l3 ${top + 4 - tenderTop} Z" fill="${liv.body}" stroke="#444952" stroke-width=".4"/>`);
      }
      if (steam.tenderCab) {
        const left = tx0 + tw * 0.53, w = tw * 0.24;
        const y = Math.max(8, boilerTopY - 7);
        parts.push(`<g data-part="tender-cab"><rect x="${left}" y="${y}" width="${w}" height="${frameY - y}" fill="${liv.body}" stroke="#59616b" stroke-width=".55"/>
          <rect x="${left - 1.6}" y="${y - 1.5}" width="${w + 3.2}" height="2.3" rx=".8" fill="${liv.roof}"/>
          ${drawWindow(left + w * 0.19, y + 3, w * 0.62, 7, glassGrad, "#101419")}
          <path d="M${left + 1.5} ${y + 13}h${w - 3} M${left + 2} ${y + 16}v5" stroke="#868e99" stroke-width=".55"/></g>`);
      }
      if (steam.tenderFrame === "RIGID") {
        parts.push(`<rect data-part="rigid-frame" x="${tx0 + 1}" y="${frameY + 2}" width="${tw - 2}" height="5" fill="${liv.chassis}" stroke="#171b22" stroke-width=".6"/>`);
      } else {
        parts.push(drawBogie(tx0 + 6, tx0 + tw * 0.43, frameY + 3, railY, liv.chassis));
        parts.push(drawBogie(tx0 + tw * 0.56, tx1 - 6, frameY + 3, railY, liv.chassis));
      }
    }

    // Main boiler barrel & firebox
    parts.push(`<rect x="${fmt(smokeStartX + smokeLen - 1)}" y="${fmt(boilerTopY)}" width="${fmt(cabX0 - (smokeStartX + smokeLen) + 2)}" height="${fmt(boilerDiaPx)}" fill="url(#${boilerGrad})" stroke="#0f172a" stroke-width="0.45"/>`);
    // Boiler bands
    const bandCount = 3;
    for (let i = 1; i <= bandCount; i++) {
      const bx = smokeStartX + smokeLen + ((cabX0 - (smokeStartX + smokeLen)) * i) / (bandCount + 1);
      parts.push(`<line x1="${fmt(bx)}" y1="${fmt(boilerTopY)}" x2="${fmt(bx)}" y2="${fmt(boilerBotY)}" stroke="${shadeHex(liv.body, 0.55)}" stroke-width="0.65"/>`);
    }
    // Smokebox (matte black) + conical door
    parts.push(`<rect x="${fmt(smokeStartX)}" y="${fmt(boilerTopY - 0.3)}" width="${fmt(smokeLen)}" height="${fmt(boilerDiaPx + 0.6)}" rx="0.6" fill="#181a1e" stroke="#0f172a" stroke-width="0.45"/>`);
    parts.push(`<path d="M ${fmt(smokeStartX)} ${fmt(boilerTopY + 1.5)} Q ${fmt(smokeStartX - 2.6)} ${fmt(boilerCenterY)} ${fmt(smokeStartX)} ${fmt(boilerBotY - 1.5)} Z" fill="#2c3036" stroke="#0f172a" stroke-width="0.4"/>`);
    // Smokestack
    const stackX = smokeStartX + smokeLen * 0.48;
    if (steam.chimneyStyle === "GIESL") {
      parts.push(`<path data-part="giesl" d="M${stackX - 3} ${boilerTopY}l-4 -7 h14 l-4 7Z" fill="#161a1f" stroke="#414750" stroke-width=".6"/>`);
    } else {
      parts.push(`<rect x="${stackX - 2.6}" y="${boilerTopY - 8.5}" width="5.2" height="9" rx=".5" fill="#1a1d22"/>`);
      parts.push(`<rect x="${stackX - 3.4}" y="${boilerTopY - 9.2}" width="6.8" height="2" rx=".6" fill="#2a2e35"/>`);
    }
    if (steam.feedwaterHeater === "MIXING") {
      parts.push(`<rect data-part="mixing-heater" x="${smokeStartX - 1}" y="${boilerTopY - 4.5}" width="${smokeLen * 0.38}" height="5.5" rx="1" fill="#31363c" stroke="#14181d" stroke-width=".6"/>`);
    }
    if (steam.domeCover) {
      parts.push(`<path data-part="dome-cover" d="M${smokeEndX} ${boilerTopY}l4 -6 H${cabX0}v6Z" fill="${liv.body}"/>`);
    }
    // Domes
    const domeCount = steam.domeCover || steam.streamlined ? 0 : steam.domes ?? 2;
    for (let i = 0; i < domeCount; i++) {
      const frac = (i + 1) / (domeCount + 1);
      const dx = smokeStartX + smokeLen + (cabX0 - (smokeStartX + smokeLen)) * frac;
      parts.push(`<path d="M ${fmt(dx - 4.2)} ${fmt(boilerTopY + 0.6)} C ${fmt(dx - 4.2)} ${fmt(boilerTopY - 5.5)} ${fmt(dx + 4.2)} ${fmt(boilerTopY - 5.5)} ${fmt(dx + 4.2)} ${fmt(boilerTopY + 0.6)} Z" fill="${liv.body}" stroke="#0f172a" stroke-width="0.4"/>`);
    }
    // Handrail along boiler
    parts.push(`<line x1="${fmt(smokeStartX + 1)}" y1="${fmt(boilerCenterY - 1)}" x2="${fmt(cabX0)}" y2="${fmt(boilerCenterY - 1)}" stroke="#cbd5e1" stroke-width="0.55" opacity="0.8"/>`);
    // Side water tanks + coal bunker for tank locos
    if (isTank) {
      const start = smokeEndX + 4, tankTop = boilerCenterY - 1;
      const cut = (cabX0 - start) * (steam.waterTankCutout === "LONG" ? 0.45 : steam.waterTankCutout === "SHORT" ? 0.2 : 0);
      parts.push(`<path data-part="water-tank" d="M${start} ${tankTop} H${cabX0} V${frameY - 1} H${start + cut} v-4 H${start} Z" fill="${liv.body}" stroke="#48505b" stroke-width=".45"/>`);
      parts.push(`<rect x="${fmt(cabX1)}" y="${fmt(boilerTopY + 3)}" width="${fmt(x1 - cabX1 - 2)}" height="${fmt(frameY - (boilerTopY + 3) - 1)}" rx="0.8" fill="${liv.body}" stroke="#0f172a" stroke-width="0.45"/>`);
      parts.push(`<path d="M ${fmt(cabX1 + 2)} ${fmt(boilerTopY + 3)} Q ${fmt((cabX1 + x1) / 2)} ${fmt(boilerTopY - 2)} ${fmt(x1 - 4)} ${fmt(boilerTopY + 3)} Z" fill="#1e1b18"/>`);
    }
    // Cab
    const cabTopY = Math.max(8, boilerTopY - 7.5);
    parts.push(`<rect x="${fmt(cabX0)}" y="${fmt(cabTopY)}" width="${fmt(cabW)}" height="${fmt(frameY - cabTopY)}" rx="0.8" fill="${liv.body}" stroke="#0f172a" stroke-width="0.5"/>`);
    parts.push(`<rect x="${fmt(cabX0)}" y="${fmt(cabTopY)}" width="${fmt(cabW)}" height="${fmt(frameY - cabTopY)}" rx="0.8" fill="url(#${bodyShadeGrad})"/>`);
    parts.push(`<rect x="${fmt(cabX0 - 2)}" y="${fmt(cabTopY - 2)}" width="${fmt(cabW + 5)}" height="2.6" rx="0.8" fill="${liv.roof}" stroke="#0f172a" stroke-width="0.4"/>`);
    // Cab side windows
    const winW = Math.min(8.5, cabW * 0.28);
    parts.push(drawWindow(cabX0 + cabW * 0.16, cabTopY + 4.5, winW, 7.5, glassGrad, shadeHex(liv.body, 0.7)));
    parts.push(drawWindow(cabX0 + cabW * 0.56, cabTopY + 4.5, winW, 7.5, glassGrad, shadeHex(liv.body, 0.7)));
    // Stripe (e.g. Bavarian gold)
    if (liv.stripe) {
      parts.push(`<rect x="${fmt(cabX0 + 0.5)}" y="${fmt(cabTopY + 14.5)}" width="${fmt(cabW - 1)}" height="1.2" fill="${liv.stripe}"/>`);
    }
    // Wind deflectors
    if (steam.windDeflectors === "WAGNER") {
      parts.push(`<rect x="${fmt(smokeStartX - 1)}" y="${fmt(boilerTopY + 0.5)}" width="${fmt(smokeLen + 5)}" height="${fmt(frameY - boilerTopY - 3)}" rx="0.8" fill="#181a1f" stroke="#475569" stroke-width="0.45"/>`);
    } else if (steam.windDeflectors === "WITTE") {
      parts.push(`<rect x="${fmt(smokeStartX - 0.5)}" y="${fmt(boilerTopY + (steam.highDeflectors ? -2.2 : 0.2))}" width="${fmt(smokeLen + 2)}" height="${fmt(boilerDiaPx * 0.58)}" rx="0.6" fill="#181a1f" stroke="#475569" stroke-width="0.45"/>`);
    }
    if (steam.frostProtection) {
      parts.push(`<path data-part="pump-cover" d="M${smokeEndX - 6} ${boilerCenterY}h7 V${runBoardY}h-7Z M${smokeEndX + 1} ${runBoardY - 3} H${cabX0}v3 H${smokeEndX + 1}Z" fill="${liv.body}" stroke="#626770" stroke-width=".5"/>`);
    }
    if (steam.streamlined) {
      parts.push(`<path data-part="streamlining" d="M${x0} ${frameY + 2} Q${x0} ${cabTopY} ${smokeEndX} ${cabTopY} H${cabX0} V${frameY + 2}Z" fill="${liv.body}" stroke="#101720" stroke-width=".5"/>
        <path d="M${x0 + 2} ${frameY - 5} H${cabX1}" stroke="${liv.stripe ?? "#a9afb6"}" stroke-width=".9"/>`);
    }
    // Wheels
    const driven: Array<{ cx: number; r: number }> = [];
    for (const wh of wheels) {
      const cx = mapX(wh.pos);
      const r = wheelRad(wh.diameterMm);
      parts.push(drawWheel(cx, r, railY, liv.wheels, Boolean(wh.spokes)));
      if (steam.boxpok && wh.driven) {
        for (let k = 0; k < 10; k++) {
          parts.push(`<ellipse data-part="boxpok" cx="${cx}" cy="${railY - 1.55 * r}" rx="${0.12 * r}" ry="${0.19 * r}" transform="rotate(${36 * k} ${cx} ${railY - r})" fill="#171c23"/>`);
        }
      }
      if (wh.driven) driven.push({ cx, r });
    }
    // Steam cylinder & steel coupling/connecting rods
    if (driven.length >= 2) {
      const cylX = x0 + 6;
      const cylY = railY - 8.5;
      parts.push(`<rect x="${fmt(cylX)}" y="${fmt(cylY)}" width="13.5" height="8" rx="1.2" fill="#1e2226" stroke="#475569" stroke-width="0.45"/>`);
      const rodY = railY - driven[0].r * 0.68;
      parts.push(`<line x1="${fmt(driven[0].cx)}" y1="${fmt(rodY)}" x2="${fmt(driven[driven.length - 1].cx)}" y2="${fmt(rodY)}" stroke="#d1d5db" stroke-width="2.1" stroke-linecap="round"/>`);
      parts.push(`<line x1="${fmt(driven[0].cx)}" y1="${fmt(rodY)}" x2="${fmt(driven[driven.length - 1].cx)}" y2="${fmt(rodY)}" stroke="#475569" stroke-width="0.5" stroke-linecap="round"/>`);
      const mainDrv = driven[Math.min(driven.length - 1, Math.floor(driven.length / 2))];
      parts.push(`<line x1="${fmt(cylX + 12)}" y1="${fmt(cylY + 4)}" x2="${fmt(mainDrv.cx)}" y2="${fmt(rodY)}" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round"/>`);
      parts.push(`<line x1="${fmt(cylX + 12)}" y1="${fmt(cylY + 4)}" x2="${fmt(cylX + 20)}" y2="${fmt(cylY + 4)}" stroke="#cbd5e1" stroke-width="1.4"/>`);
    }
    // Warm headlamp
    parts.push(`<circle cx="${fmt(x0 + 3.5)}" cy="${fmt(frameY - 3.6)}" r="1.7" fill="#fef08a" stroke="#1e293b" stroke-width="0.4"/>`);
    parts.push(drawBuffers(x0, x1, frameY + 2.2, liv.chassis, bufLen));
  } else if (app.bodyStyle === "CENTER_CAB" || app.bodyStyle === "SHUNTER" || app.bodyStyle === "CROCODILE") {
    const frameY = deckY + 0.5;
    const isShunter = app.bodyStyle === "SHUNTER";
    const isCroc = app.bodyStyle === "CROCODILE";
    const endInset = Math.min(3, bodyW * 0.04);
    const cabX0 = app.cabLayout
      ? mapX(0.06)
      : isShunter
        ? mapX(visual.lengthMm < 6000 ? 0.56 : 0.62)
        : isCroc
          ? mapX(0.30)
          : mapX(0.35);
    const cabX1 = app.cabLayout ? mapX(0.21) : isShunter ? x1 - endInset : isCroc ? mapX(0.70) : mapX(0.57);
    const cabTopY = roofTopY + 1;
    const hoodTopY = cabTopY + Math.max(4, (frameY - cabTopY) * (isCroc ? 0.50 : isShunter ? 0.44 : 0.40));
    const frameH = Math.max(2.6, Math.min(5.8, (railY - frameY) * 0.52));

    // Frame
    parts.push(`<rect x="${fmt(x0)}" y="${fmt(frameY)}" width="${fmt(bodyW)}" height="${fmt(frameH)}" rx="0.8" fill="${liv.chassis}" stroke="#0f172a" stroke-width="0.45"/>`);
    // Hoods
    const hoodH = Math.max(1, frameY - hoodTopY);
    const frontHoodW = cabX0 - (x0 + endInset);
    const rearHoodW = x1 - endInset - cabX1;
    if (isCroc) {
      parts.push(`<polygon points="${fmt(x0 + 1)},${fmt(frameY)} ${fmt(x0 + 2)},${fmt(hoodTopY + 4)} ${fmt(cabX0)},${fmt(hoodTopY)} ${fmt(cabX0)},${fmt(frameY)}" fill="${liv.body}" stroke="#0f172a" stroke-width="0.45"/>`);
      parts.push(`<polygon points="${fmt(cabX1)},${fmt(frameY)} ${fmt(cabX1)},${fmt(hoodTopY)} ${fmt(x1 - 2)},${fmt(hoodTopY + 4)} ${fmt(x1 - 1)},${fmt(frameY)}" fill="${liv.body}" stroke="#0f172a" stroke-width="0.45"/>`);
    } else {
      if (frontHoodW >= 1) {
        parts.push(`<rect x="${fmt(x0 + endInset)}" y="${fmt(hoodTopY)}" width="${fmt(frontHoodW)}" height="${fmt(hoodH)}" rx="1.4" fill="${liv.body}" stroke="#0f172a" stroke-width="0.45"/>`);
      }
      if (!isShunter && rearHoodW >= 1) {
        parts.push(`<rect x="${fmt(cabX1)}" y="${fmt(hoodTopY)}" width="${fmt(rearHoodW)}" height="${fmt(hoodH)}" rx="1.4" fill="${liv.body}" stroke="#0f172a" stroke-width="0.45"/>`);
      }
    }
    // Louvres
    const louvreH = Math.max(2, hoodH - Math.min(8, hoodH * 0.35));
    const louvreY = hoodTopY + (hoodH - louvreH) / 2;
    for (const sp of app.louvres ?? []) {
      const lx = mapX(sp[0]), lw = mapX(sp[1]) - lx;
      if (lw >= 2 && louvreH >= 2) {
        parts.push(drawLouvre(lx, louvreY, lw, louvreH, liv.body));
      }
    }
    // Raised cab
    const cw = Math.max(4, cabX1 - cabX0);
    const cabH = Math.max(4, frameY - cabTopY);
    const roofOver = Math.min(1.5, cw * 0.08);
    parts.push(`<rect x="${fmt(cabX0)}" y="${fmt(cabTopY)}" width="${fmt(cw)}" height="${fmt(cabH)}" rx="1" fill="${liv.body}" stroke="#0f172a" stroke-width="0.5"/>`);
    parts.push(`<rect x="${fmt(cabX0)}" y="${fmt(cabTopY)}" width="${fmt(cw)}" height="${fmt(cabH)}" rx="1" fill="url(#${bodyShadeGrad})"/>`);
    parts.push(`<rect x="${fmt(cabX0 - roofOver)}" y="${fmt(cabTopY - 2)}" width="${fmt(cw + roofOver * 2)}" height="2.6" rx="1" fill="url(#${roofShadeGrad})" stroke="#0f172a" stroke-width="0.4"/>`);
    // Cab windows
    const cabWinH = Math.max(3.2, Math.min(7.5, (hoodTopY - cabTopY) * 0.62));
    const cabWinY = cabTopY + Math.max(1.8, (hoodTopY - cabTopY - cabWinH) / 2);
    const winPad = Math.min(2.5, cw * 0.10);
    const cabWinW = Math.max(1.8, (cw - winPad * 3) / 2);
    if (app.cabLayout === "BOTH_ENDS") {
      const rear = mapX(0.79);
      parts.push(`<rect x="${fmt(rear)}" y="${fmt(cabTopY)}" width="${fmt(cw)}" height="${fmt(cabH)}" fill="${liv.body}"/>
        <rect x="${fmt(rear - roofOver)}" y="${fmt(cabTopY - 2)}" width="${fmt(cw + roofOver * 2)}" height="2.6" fill="${liv.roof}"/>`);
      parts.push(drawWindow(rear + winPad, cabWinY, cabWinW, cabWinH, glassGrad));
      parts.push(drawWindow(rear + winPad * 2 + cabWinW, cabWinY, cabWinW, cabWinH, glassGrad));
    }
    if (isCroc) {
      parts.push(drawWindow(cabX0 + winPad, cabWinY, cw * 0.22, cabWinH, glassGrad));
      parts.push(drawWindow(cabX1 - winPad - cw * 0.22, cabWinY, cw * 0.22, cabWinH, glassGrad));
      parts.push(drawLouvre(cabX0 + cw * 0.34, cabWinY + 0.5, cw * 0.32, Math.max(3, cabWinH + 1.5), liv.body));
    } else if (cw >= 7) {
      parts.push(drawWindow(cabX0 + winPad, cabWinY, cabWinW, cabWinH, glassGrad));
      parts.push(drawWindow(cabX0 + winPad * 2 + cabWinW, cabWinY, cabWinW, cabWinH, glassGrad));
    } else {
      parts.push(drawWindow(cabX0 + winPad, cabWinY, Math.max(1.8, cw - winPad * 2), cabWinH, glassGrad));
    }
    if (liv.stripe && bodyW > 8) {
      parts.push(`<rect x="${fmt(x0 + endInset)}" y="${fmt(frameY - Math.min(3.4, hoodH * 0.45))}" width="${fmt(Math.max(2, bodyW - endInset * 2))}" height="${fmt(Math.min(1.8, Math.max(0.9, hoodH * 0.14)))}" fill="${liv.stripe}"/>`);
    }
    // Bogies & wheels
    for (const bg of app.bogies ?? []) {
      parts.push(drawBogie(mapX(bg[0]), mapX(bg[1]), frameY + 2, railY, liv.chassis));
    }
    const driven: Array<{ cx: number; r: number }> = [];
    for (const wh of wheels) {
      const cx = mapX(wh.pos);
      const r = wheelRad(wh.diameterMm);
      parts.push(drawWheel(cx, r, railY, liv.wheels, Boolean(wh.spokes)));
      if (wh.driven) driven.push({ cx, r });
    }
    if (driven.length >= 2) {
      // Group crocodile rods per bogie if gap > 25px
      const groups: Array<Array<{ cx: number; r: number }>> = [[]];
      for (const d of driven) {
        const cur = groups[groups.length - 1];
        if (cur.length === 0 || d.cx - cur[cur.length - 1].cx < 32) cur.push(d);
        else groups.push([d]);
      }
      for (const g of groups) {
        if (g.length < 2) continue;
        const ry = railY - g[0].r * 0.65;
        parts.push(`<line x1="${fmt(g[0].cx)}" y1="${fmt(ry)}" x2="${fmt(g[g.length - 1].cx)}" y2="${fmt(ry)}" stroke="#cbd5e1" stroke-width="${fmt(Math.max(1.0, Math.min(1.8, g[0].r * 0.28)))}" stroke-linecap="round"/>`);
      }
    }
    // Pantographs (Crocodile)
    const pantos = app.pantographs ?? [];
    pantos.forEach((p, idx) => {
      parts.push(drawPantograph(mapX(p), cabTopY - 2, app.pantographStyles?.[idx] ?? app.pantographStyle ?? "DIAMOND", idx === pantos.length - 1, app.collectorWidths?.[idx], pxPerMm));
    });
    // Headlamps
    const lampR = Math.max(0.9, Math.min(1.4, gScale * 1.4));
    parts.push(`<circle cx="${fmt(x0 + Math.min(2, bodyW * 0.04))}" cy="${fmt(frameY - lampR)}" r="${fmt(lampR)}" fill="#fef08a"/>`);
    parts.push(`<circle cx="${fmt(x1 - Math.min(2, bodyW * 0.04))}" cy="${fmt(frameY - lampR)}" r="${fmt(lampR)}" fill="#fef08a"/>`);
    parts.push(drawBuffers(x0, x1, frameY + frameH * 0.45, liv.chassis, bufLen));
  } else if (app.bodyStyle === "FREIGHT") {
    const frameY = deckY + 1;
    const frameH = Math.max(2.4, Math.min(4.8, (railY - frameY) * 0.42));
    const sub = visual.freightSubtype;
    parts.push(`<rect x="${fmt(x0)}" y="${fmt(frameY)}" width="${fmt(bodyW)}" height="${fmt(frameH)}" rx="0.6" fill="${liv.chassis}" stroke="#0f172a" stroke-width="0.45"/>`);
    if (sub === "TANK") {
      const tankInset = Math.min(8, bodyW * 0.09);
      const tx0 = x0 + tankInset, tx1 = x1 - tankInset;
      const tankW = Math.max(6, tx1 - tx0);
      const ty = Math.min(frameY - 8, roofTopY + 5);
      const th = Math.max(6, frameY - ty - 1.5);
      const domeW = Math.min(14, tankW * 0.22);
      parts.push(`<rect x="${fmt(tx0)}" y="${fmt(ty)}" width="${fmt(tankW)}" height="${fmt(th)}" rx="${fmt(th / 2)}" fill="url(#${boilerGrad})" stroke="#0f172a" stroke-width="0.5"/>`);
      if (visual.isPressureGasTank) {
        // Pressure-gas tank (Zags/Zacns): dark sun-shield cap + orange hazard waist band, no central dome
        const shieldW = Math.max(8, tankW * 0.8);
        const shieldX = (tx0 + tx1) / 2 - shieldW / 2;
        parts.push(`<rect data-part="sun-shield" x="${fmt(shieldX)}" y="${fmt(ty - 2.2)}" width="${fmt(shieldW)}" height="2.4" rx="0.9" fill="#334155" stroke="#0f172a" stroke-width="0.35"/>`);
        const stripeH = Math.max(1.8, Math.min(2.8, th * 0.16));
        parts.push(`<rect data-part="gas-stripe" x="${fmt(tx0 + 1.5)}" y="${fmt(ty + th * 0.5 - stripeH / 2)}" width="${fmt(Math.max(4, tankW - 3))}" height="${fmt(stripeH)}" rx="0.6" fill="#ea580c"/>`);
      } else {
        // Tank dome & walkway
        parts.push(`<rect x="${fmt((tx0 + tx1) / 2 - domeW / 2)}" y="${fmt(ty - 4.2)}" width="${fmt(domeW)}" height="5" rx="1" fill="${shadeHex(liv.body, 0.85)}" stroke="#0f172a" stroke-width="0.4"/>`);
        if (tankW > 28) {
          const walkInset = Math.min(12, tankW * 0.14);
          parts.push(`<rect x="${fmt(tx0 + walkInset)}" y="${fmt(ty - 1)}" width="${fmt(tankW - walkInset * 2)}" height="1.4" fill="#475569"/>`);
          parts.push(`<line x1="${fmt(tx0 + walkInset + 2)}" y1="${fmt(ty - 1)}" x2="${fmt(tx0 + walkInset + 2)}" y2="${fmt(frameY)}" stroke="#334155" stroke-width="0.8"/>`);
          parts.push(`<line x1="${fmt(tx1 - walkInset - 2)}" y1="${fmt(ty - 1)}" x2="${fmt(tx1 - walkInset - 2)}" y2="${fmt(frameY)}" stroke="#334155" stroke-width="0.8"/>`);
        }
      }
    } else if (sub === "HOPPER") {
      const hy = Math.min(frameY - 6, roofTopY + 3);
      const topIn = Math.min(4, bodyW * 0.05);
      const midIn = Math.min(12, bodyW * 0.14);
      const botIn = Math.min(36, bodyW * 0.28);
      const hopDrop = Math.min(5, Math.max(2, frameH * 0.9));
      parts.push(`<polygon points="${fmt(x0 + topIn)},${fmt(hy)} ${fmt(x1 - topIn)},${fmt(hy)} ${fmt(x1 - midIn)},${fmt(frameY)} ${fmt(x1 - botIn)},${fmt(frameY + hopDrop)} ${fmt(x0 + botIn)},${fmt(frameY + hopDrop)} ${fmt(x0 + midIn)},${fmt(frameY)}" fill="${liv.body}" stroke="#0f172a" stroke-width="0.5"/>`);
      const ribSpan = Math.max(4, bodyW - topIn * 3);
      for (let i = 1; i <= 4; i++) {
        const rx = x0 + topIn * 1.5 + (ribSpan * i) / 5;
        parts.push(`<line x1="${fmt(rx)}" y1="${fmt(hy)}" x2="${fmt(rx)}" y2="${fmt(frameY + hopDrop * 0.6)}" stroke="${shadeHex(liv.body, 0.6)}" stroke-width="1"/>`);
      }
    } else if (sub === "OPEN") {
      const openH = Math.max(6, (visual.heightMm - 1150 * gScale) * pxPerMm);
      const oy = Math.min(frameY - 4, Math.max(roofTopY + 1, frameY - openH));
      const sideH = Math.max(4, frameY - oy + 0.2);
      const endIn = Math.min(2, bodyW * 0.04);
      const loadIn = Math.min(5, bodyW * 0.09);
      const loadRise = Math.min(6, Math.max(2, sideH * 0.35));
      parts.push(`<path d="M ${fmt(x0 + loadIn)} ${fmt(oy)} Q ${fmt((x0 + x1) / 2)} ${fmt(oy - loadRise)} ${fmt(x1 - loadIn)} ${fmt(oy)} Z" fill="#2c2824"/>`);
      parts.push(`<rect x="${fmt(x0 + endIn)}" y="${fmt(oy)}" width="${fmt(Math.max(4, bodyW - endIn * 2))}" height="${fmt(sideH)}" rx="0.6" fill="${liv.body}" stroke="#0f172a" stroke-width="0.5"/>`);
      parts.push(`<rect x="${fmt(x0 + endIn)}" y="${fmt(oy)}" width="${fmt(Math.max(4, bodyW - endIn * 2))}" height="${fmt(sideH)}" rx="0.6" fill="url(#${bodyShadeGrad})"/>`);
      const ribs = Math.max(2, Math.min(5, Math.floor(bodyW / 14)));
      for (let i = 1; i <= ribs; i++) {
        const rx = x0 + endIn + ((bodyW - endIn * 2) * i) / (ribs + 1);
        parts.push(`<rect x="${fmt(rx - 0.8)}" y="${fmt(oy)}" width="1.6" height="${fmt(sideH)}" fill="${shadeHex(liv.body, 0.68)}"/>`);
      }
    } else if (sub === "FLAT") {
      const deckH = Math.max(2.0, 200 * gScale * pxPerMm);
      const deckTopY = frameY - deckH;
      parts.push(`<rect x="${fmt(x0 + 1)}" y="${fmt(deckTopY)}" width="${fmt(Math.max(4, bodyW - 2))}" height="${fmt(deckH + 0.4)}" fill="${liv.body}" stroke="#0f172a" stroke-width="0.4"/>`);
      if (visual.hasStakes) {
        const stakeH = Math.max(4, Math.min(pxH - (railY - frameY), 1050 * gScale * pxPerMm));
        const stakeInset = Math.min(8, bodyW * 0.08);
        const stakeCount = Math.max(3, Math.min(7, Math.round(visual.lengthMm / (2100 * gScale)) + 1));
        const stakeW = Math.max(1.2, Math.min(1.8, 110 * gScale * pxPerMm));
        for (let i = 0; i < stakeCount; i++) {
          const sx =
            stakeCount === 1
              ? (x0 + x1) / 2
              : x0 + stakeInset + ((bodyW - stakeInset * 2) * i) / (stakeCount - 1);
          parts.push(`<rect data-part="stake" x="${fmt(sx - stakeW / 2)}" y="${fmt(deckTopY - stakeH)}" width="${fmt(stakeW)}" height="${fmt(stakeH + 0.3)}" fill="#475569"/>`);
        }
      }
    } else if (sub === "CONTAINER") {
      const cy = Math.min(frameY - 6, roofTopY + 5);
      const cw = Math.max(4, (bodyW - 14) / 2);
      const ch = Math.max(4, frameY - cy);
      parts.push(`<rect x="${fmt(x0 + 5)}" y="${fmt(cy)}" width="${fmt(cw)}" height="${fmt(ch)}" rx="0.6" fill="${liv.body}" stroke="#0f172a" stroke-width="0.45"/>`);
      parts.push(`<rect x="${fmt(x0 + 9 + cw)}" y="${fmt(cy)}" width="${fmt(cw)}" height="${fmt(ch)}" rx="0.6" fill="#9a3412" stroke="#0f172a" stroke-width="0.45"/>`);
    } else {
      // BOX / SLIDING / REEFER
      const endIn = Math.min(2, bodyW * 0.04);
      const by = Math.min(frameY - 6, roofTopY + 3.5);
      const bh = Math.max(4, frameY - by);
      const roofRise = Math.min(5.5, Math.max(2, bh * 0.24));
      const innerW = Math.max(4, bodyW - endIn * 2);
      parts.push(`<path d="M ${fmt(x0 + endIn)} ${fmt(by)} Q ${fmt((x0 + x1) / 2)} ${fmt(by - roofRise)} ${fmt(x1 - endIn)} ${fmt(by)} Z" fill="url(#${roofShadeGrad})" stroke="#0f172a" stroke-width="0.45"/>`);
      parts.push(`<rect x="${fmt(x0 + endIn)}" y="${fmt(by)}" width="${fmt(innerW)}" height="${fmt(bh)}" rx="0.8" fill="${liv.body}" stroke="#0f172a" stroke-width="0.5"/>`);
      parts.push(`<rect x="${fmt(x0 + endIn)}" y="${fmt(by)}" width="${fmt(innerW)}" height="${fmt(bh)}" rx="0.8" fill="url(#${bodyShadeGrad})"/>`);
      const ribs = sub === "SLIDING" ? 2 : Math.max(2, Math.min(6, Math.floor(innerW / 12)));
      for (let i = 1; i < ribs; i++) {
        const rx = x0 + endIn + (innerW * i) / ribs;
        parts.push(`<line x1="${fmt(rx)}" y1="${fmt(by)}" x2="${fmt(rx)}" y2="${fmt(frameY)}" stroke="${shadeHex(liv.body, 0.6)}" stroke-width="0.9"/>`);
      }
      if (sub === "BOX") {
        const doorW = Math.min(24, innerW * 0.28);
        parts.push(`<rect x="${fmt((x0 + x1) / 2 - doorW / 2)}" y="${fmt(by + 2)}" width="${fmt(doorW)}" height="${fmt(Math.max(2, bh - 3))}" fill="none" stroke="${shadeHex(liv.body, 0.5)}" stroke-width="0.9"/>`);
      }
    }
    for (const bg of app.bogies ?? []) {
      parts.push(drawBogie(mapX(bg[0]), mapX(bg[1]), frameY + 2.5, railY, liv.chassis));
    }
    for (const wh of wheels) {
      parts.push(drawWheel(mapX(wh.pos), wheelRad(wh.diameterMm), railY, liv.wheels, Boolean(wh.spokes)));
    }
    parts.push(drawBuffers(x0, x1, frameY + frameH * 0.42, liv.chassis, bufLen));
  } else {
    // BOX, SLOPE, MODERN, RAILBUS, STREAMLINED, COACH
    const style = app.bodyStyle;
    const isCoachControl = style === "COACH" && visual.isControlTrailer;
    const isCoachRailcar = style === "COACH" && visual.isRailcar && !visual.isControlTrailer;
    const roofY = style === "RAILBUS" ? roofTopY + 5 : roofTopY + 2.5;
    const bodyTopY = roofY + 3.8;
    const bodyBotY = deckY + 1.2;
    const bodyH = bodyBotY - bodyTopY;
    const doubleDeck = (style === "COACH" || style === "STREAMLINED") && isDoubleDeck(visual);
    const slopePx =
      style === "COACH"
        ? 2
        : style === "RAILBUS"
          ? 6
          : style === "STREAMLINED"
            ? Math.min(bodyW * 0.14, bodyH * 1.45, Math.max(10, (app.frontSlope ?? 0.08) * bodyW))
            : Math.max(2, (app.frontSlope ?? 0.05) * bodyW);
    const frontSlopePx = isCoachControl
      ? doubleDeck
        ? Math.min(bodyW * 0.08, 12)
        : Math.min(bodyW * 0.05, 5.5)
      : slopePx;
    const rearSlopePx = isCoachControl ? 2 : slopePx;
    const bodyD =
      style === "STREAMLINED"
        ? `M ${fmt(x0)} ${fmt(bodyBotY)} C ${fmt(x0 - 0.8)} ${fmt(bodyBotY - bodyH * 0.36)} ${fmt(x0 + slopePx * 0.32)} ${fmt(bodyTopY + bodyH * 0.1)} ${fmt(x0 + slopePx)} ${fmt(bodyTopY)} L ${fmt(x1 - slopePx)} ${fmt(bodyTopY)} C ${fmt(x1 - slopePx * 0.32)} ${fmt(bodyTopY + bodyH * 0.1)} ${fmt(x1 + 0.8)} ${fmt(bodyBotY - bodyH * 0.36)} ${fmt(x1)} ${fmt(bodyBotY)} Z`
        : style === "RAILBUS"
          ? `M ${fmt(x0)} ${fmt(bodyBotY)} Q ${fmt(x0)} ${fmt(bodyTopY)} ${fmt(x0 + slopePx)} ${fmt(bodyTopY)} L ${fmt(x1 - slopePx)} ${fmt(bodyTopY)} Q ${fmt(x1)} ${fmt(bodyTopY)} ${fmt(x1)} ${fmt(bodyBotY)} Z`
          : `M ${fmt(x0)} ${fmt(bodyBotY)} L ${fmt(x0)} ${fmt(bodyBotY - bodyH * 0.42)} L ${fmt(x0 + frontSlopePx)} ${fmt(bodyTopY)} L ${fmt(x1 - rearSlopePx)} ${fmt(bodyTopY)} L ${fmt(x1)} ${fmt(bodyBotY - bodyH * 0.42)} L ${fmt(x1)} ${fmt(bodyBotY)} Z`;

    const roofD = `M ${fmt(x0 + frontSlopePx - 0.5)} ${fmt(bodyTopY + 0.3)} Q ${fmt(x0 + frontSlopePx + 4)} ${fmt(roofY)} ${fmt(x0 + frontSlopePx + 10)} ${fmt(roofY)} L ${fmt(x1 - rearSlopePx - 10)} ${fmt(roofY)} Q ${fmt(x1 - rearSlopePx - 4)} ${fmt(roofY)} ${fmt(x1 - rearSlopePx + 0.5)} ${fmt(bodyTopY + 0.3)} Z`;

    // Underframe & equipment skirt
    parts.push(`<rect x="${fmt(x0 + 2)}" y="${fmt(bodyBotY - 0.4)}" width="${fmt(bodyW - 4)}" height="4.4" rx="0.6" fill="${liv.chassis}"/>`);
    const midTank = bodyW * 0.28;
    if (!app.articulated) parts.push(`<rect x="${fmt((x0 + x1) / 2 - midTank / 2)}" y="${fmt(bodyBotY + 1.5)}" width="${fmt(midTank)}" height="5.5" rx="1" fill="${shadeHex(liv.chassis, 0.8)}"/>`);

    // Clip path for two-tone livery, stripe, windows, louvres, and cab doors
    parts.push(`<clipPath id="${bodyClip}"><path d="${bodyD}"/></clipPath>`);
    // Main body
    parts.push(`<path d="${bodyD}" fill="${liv.body}"/>`);
    // Secondary two-tone band (upper/lower)
    if (liv.secondary) {
      const splitY = bodyBotY - bodyH * (app.splitHeight ?? 0.38);
      if (style === "STREAMLINED" || (liv.body.toLowerCase().startsWith("#d") && !liv.secondary.toLowerCase().startsWith("#d"))) {
        // Light body + colored waist/skirt stripe (e.g. ICE)
        parts.push(`<rect clip-path="url(#${bodyClip})" x="${fmt(x0)}" y="${fmt(splitY - 2.2)}" width="${fmt(bodyW)}" height="3.2" fill="${liv.secondary}"/>`);
      } else {
        // Classic two-tone: secondary upper body (e.g. TEE beige, Ozeanblau/Beige)
        parts.push(`<rect clip-path="url(#${bodyClip})" x="${fmt(x0)}" y="${fmt(bodyTopY - 1)}" width="${fmt(bodyW)}" height="${fmt(splitY - bodyTopY + 1)}" fill="${liv.secondary}"/>`);
      }
    }
    // Waist stripe
    if (liv.stripe) {
      const sy = app.splitHeight ? bodyBotY - bodyH * app.splitHeight : bodyBotY - bodyH * 0.36;
      parts.push(`<rect clip-path="url(#${bodyClip})" x="${fmt(x0)}" y="${fmt(sy - 1.1)}" width="${fmt(bodyW)}" height="2.2" fill="${liv.stripe}"/>`);
    }
    // Vertical shading & outline
    parts.push(`<path d="${bodyD}" fill="url(#${bodyShadeGrad})" stroke="#0f172a" stroke-width="0.55" stroke-linejoin="round"/>`);
    // Roof
    parts.push(`<path d="${roofD}" fill="url(#${roofShadeGrad})" stroke="#0f172a" stroke-width="0.45"/>`);
    // Coach end bellows & roof vents
    if (style === "COACH") {
      if (!isCoachControl && !isCoachRailcar) {
        parts.push(`<rect x="${fmt(x0 - 2.2)}" y="${fmt(bodyTopY + 2)}" width="2.5" height="${fmt(bodyH - 2)}" rx="0.5" fill="#1f2226"/>`);
      }
      if (!isCoachRailcar) {
        parts.push(`<rect x="${fmt(x1 - 0.3)}" y="${fmt(bodyTopY + 2)}" width="2.5" height="${fmt(bodyH - 2)}" rx="0.5" fill="#1f2226"/>`);
      }
      for (let i = 0; i < 4; i++) {
        const vx = x0 + bodyW * (0.2 + i * 0.2);
        parts.push(`<rect x="${fmt(vx - 3)}" y="${fmt(roofY - 1.6)}" width="6" height="1.8" rx="0.6" fill="${shadeHex(liv.roof, 0.78)}"/>`);
      }
    }
    // Clipped body details: louvres, windows, cockpit glass, cab doors
    const winY = bodyTopY + bodyH * 0.14;
    const winH = bodyH * 0.38;
    const clipped: string[] = [];
    for (const sp of app.louvres ?? []) {
      const lx = mapX(sp[0]), lw = mapX(sp[1]) - lx;
      clipped.push(drawLouvre(lx, winY + 0.5, lw, winH + 1.5, liv.secondary && (app.splitHeight ?? 0) < 0.4 ? liv.secondary : liv.body));
    }
    // Windows (expand wide spans into individual framed coach/railcar windows)
    const safeMinX = style === "STREAMLINED" ? x0 + slopePx + 3.5 : isCoachControl ? x0 + frontSlopePx + 4 : -Infinity;
    const safeMaxX = style === "STREAMLINED" ? x1 - slopePx - 3.5 : Infinity;
    const drawWinRow = (wx0: number, wx1: number, y: number, h: number): string => {
      const spanW = wx1 - wx0;
      if (spanW > 28) {
        const count = Math.max(3, Math.floor(spanW / 18));
        const gap = 3.2;
        const unitW = (spanW - gap * (count - 1)) / count;
        const out: string[] = [];
        for (let i = 0; i < count; i++) {
          out.push(drawWindow(wx0 + i * (unitW + gap), y, unitW, h, glassGrad));
        }
        return out.join("");
      }
      return drawWindow(wx0, y, spanW, h, glassGrad);
    };
    const winParts: string[] = [];
    for (const sp of app.windows ?? []) {
      const wx0 = Math.max(safeMinX, mapX(sp[0]));
      const wx1 = Math.min(safeMaxX, mapX(sp[1]));
      if (wx1 - wx0 < 2.2) continue;
      if (doubleDeck) {
        winParts.push(drawWinRow(wx0, wx1, bodyTopY + bodyH * 0.11, bodyH * 0.31));
        winParts.push(drawWinRow(wx0, wx1, bodyTopY + bodyH * 0.56, bodyH * 0.31));
      } else {
        winParts.push(drawWinRow(wx0, wx1, winY, winH));
      }
    }
    if (doubleDeck && winParts.length > 0) {
      clipped.push(`<g data-part="double-deck">${winParts.join("")}</g>`);
    } else {
      clipped.push(...winParts);
    }
    // Windshield / cockpit glass on nose slope
    if (style === "STREAMLINED") {
      clipped.push(`<path d="M ${fmt(x0 + slopePx * 0.34)} ${fmt(bodyTopY + bodyH * 0.44)} C ${fmt(x0 + slopePx * 0.5)} ${fmt(bodyTopY + bodyH * 0.22)} ${fmt(x0 + slopePx * 0.72)} ${fmt(bodyTopY + bodyH * 0.14)} ${fmt(x0 + slopePx * 1.02)} ${fmt(bodyTopY + bodyH * 0.14)} L ${fmt(x0 + slopePx * 1.02)} ${fmt(bodyTopY + bodyH * 0.44)} Z" fill="url(#${glassGrad})" stroke="#cbd5e1" stroke-width="0.45"/>`);
      clipped.push(`<path d="M ${fmt(x1 - slopePx * 0.34)} ${fmt(bodyTopY + bodyH * 0.44)} C ${fmt(x1 - slopePx * 0.5)} ${fmt(bodyTopY + bodyH * 0.22)} ${fmt(x1 - slopePx * 0.72)} ${fmt(bodyTopY + bodyH * 0.14)} ${fmt(x1 - slopePx * 1.02)} ${fmt(bodyTopY + bodyH * 0.14)} L ${fmt(x1 - slopePx * 1.02)} ${fmt(bodyTopY + bodyH * 0.44)} Z" fill="url(#${glassGrad})" stroke="#cbd5e1" stroke-width="0.45"/>`);
    } else if (isCoachControl) {
      clipped.push(`<line data-part="control-cab" x1="${fmt(x0 + frontSlopePx * 0.26)}" y1="${fmt(bodyBotY - bodyH * 0.50)}" x2="${fmt(x0 + frontSlopePx * 0.92)}" y2="${fmt(bodyTopY + 2.2)}" stroke="#1e2f3d" stroke-width="2.4" stroke-linecap="round"/>`);
    } else if (style !== "COACH" || isCoachRailcar) {
      clipped.push(`<line x1="${fmt(x0 + slopePx * 0.28)}" y1="${fmt(bodyBotY - bodyH * 0.48)}" x2="${fmt(x0 + slopePx * 0.85)}" y2="${fmt(bodyTopY + 2)}" stroke="#1e2f3d" stroke-width="2.2" stroke-linecap="round"/>`);
      clipped.push(`<line x1="${fmt(x1 - slopePx * 0.28)}" y1="${fmt(bodyBotY - bodyH * 0.48)}" x2="${fmt(x1 - slopePx * 0.85)}" y2="${fmt(bodyTopY + 2)}" stroke="#1e2f3d" stroke-width="2.2" stroke-linecap="round"/>`);
    }
    // Cab doors on locomotives
    if (style !== "COACH" && style !== "RAILBUS" && style !== "STREAMLINED") {
      clipped.push(`<rect x="${fmt(x0 + slopePx + 13)}" y="${fmt(bodyTopY + 3)}" width="6" height="${fmt(bodyH - 4)}" fill="none" stroke="#0f172a" stroke-width="0.45" opacity="0.55"/>`);
      clipped.push(`<rect x="${fmt(x1 - slopePx - 19)}" y="${fmt(bodyTopY + 3)}" width="6" height="${fmt(bodyH - 4)}" fill="none" stroke="#0f172a" stroke-width="0.45" opacity="0.55"/>`);
    }
    if (clipped.length > 0) {
      parts.push(`<g clip-path="url(#${bodyClip})">${clipped.join("")}</g>`);
    }
    // Bogies & wheels
    for (const bg of app.bogies ?? []) {
      parts.push(drawBogie(mapX(bg[0]), mapX(bg[1]), bodyBotY + 1.5, railY, liv.chassis));
    }
    for (const wh of wheels) {
      parts.push(drawWheel(mapX(wh.pos), wheelRad(wh.diameterMm), railY, liv.wheels, Boolean(wh.spokes)));
    }
    const drivenBox: Array<{ cx: number; r: number }> = [];
    for (const wh of wheels) {
      if (wh.driven) drivenBox.push({ cx: mapX(wh.pos), r: wheelRad(wh.diameterMm) });
    }
    if (drivenBox.length >= 2) {
      const groups: Array<Array<{ cx: number; r: number }>> = [[]];
      for (const d of drivenBox) {
        const cur = groups[groups.length - 1];
        if (cur.length === 0 || d.cx - cur[cur.length - 1].cx < 32) cur.push(d);
        else groups.push([d]);
      }
      for (const g of groups) {
        if (g.length < 2) continue;
        const ry = railY - g[0].r * 0.65;
        parts.push(`<line data-part="coupling-rod" x1="${fmt(g[0].cx)}" y1="${fmt(ry)}" x2="${fmt(g[g.length - 1].cx)}" y2="${fmt(ry)}" stroke="#cbd5e1" stroke-width="${fmt(Math.max(1.0, Math.min(1.8, g[0].r * 0.28)))}" stroke-linecap="round"/>`);
      }
    }
    // Articulation / inter-car gangways
    const joints = visual.joints ?? (app.articulated ? [0.5] : []);
    const jointW =
      forcedPxPerMm !== undefined || bodyW > 400
        ? Math.max(3.0, Math.min(5.0, 480 * pxPerMm))
        : joints.length >= 5
          ? 2.6
          : 3.6;
    for (const pos of joints) {
      parts.push(`<rect data-part="joint" x="${fmt(mapX(pos) - jointW / 2)}" y="${fmt(roofY)}" width="${fmt(jointW)}" height="${fmt(bodyBotY - roofY)}" fill="#252931" stroke="#525762" stroke-width="0.45"/>`);
    }
    if (app.roofAC) {
      parts.push(`<rect data-part="roof-ac" x="${mapX(0.14)}" y="${roofY - 3.5}" width="13" height="4" rx=".8" fill="${liv.roof}" stroke="#262932" stroke-width=".6"/>`);
    }
    const { fans, hoods } = roofFittings(app);
    for (const pos of fans) {
      const w = app.roofFans === "LARGE" ? 22 : 9;
      parts.push(`<rect data-part="roof-fan" x="${mapX(pos) - w / 2}" y="${roofY - 2}" width="${w}" height="3" rx=".7" fill="#424952" stroke="#1b2129" stroke-width=".5"/>`);
      for (let j = 2; j < w; j += 3) parts.push(`<path d="M${mapX(pos) - w / 2 + j} ${roofY - 1.8}v2.6" stroke="#171c23"/>`);
    }
    if (app.exhaustHoods === "TURBINE") {
      parts.push(`<path data-part="turbine" d="M${mapX(0.57)} ${roofY + 1}l4 -8 h19 l3 8Z" fill="${liv.roof}" stroke="#222831" stroke-width=".65"/>`);
    }
    for (const pos of new Set(hoods)) {
      parts.push(`<path data-part="exhaust-hood" d="M${mapX(pos) - 5} ${roofY + 1}l2 -6 h6 l2 6Z" fill="${liv.roof}" stroke="#1a2129" stroke-width=".6"/>`);
    }
    // Pantographs (raise rear pantograph for realism on 2-panto locos)
    const pantos = app.pantographs ?? [];
    pantos.forEach((p, idx) => {
      parts.push(drawPantograph(mapX(p), roofY, app.pantographStyles?.[idx] ?? app.pantographStyle ?? "SINGLE_ARM", idx === pantos.length - 1, app.collectorWidths?.[idx], pxPerMm));
    });
    // Headlamps, tail lamps, and buffers / Scharfenberg coupler seam
    if (style === "STREAMLINED") {
      parts.push(`<path d="M ${fmt(x0 + 0.5)} ${fmt(bodyBotY - 1.5)} L ${fmt(x0 + 5.5)} ${fmt(bodyBotY - 1.5)}" stroke="#334155" stroke-width="0.7" stroke-linecap="round"/>`);
      parts.push(`<path d="M ${fmt(x1 - 5.5)} ${fmt(bodyBotY - 1.5)} L ${fmt(x1 - 0.5)} ${fmt(bodyBotY - 1.5)}" stroke="#334155" stroke-width="0.7" stroke-linecap="round"/>`);
      parts.push(`<circle cx="${fmt(x0 + 4.5)}" cy="${fmt(bodyBotY - 3.2)}" r="1.4" fill="#fef08a" stroke="#1e293b" stroke-width="0.35"/>`);
      parts.push(`<circle cx="${fmt(x1 - 4.5)}" cy="${fmt(bodyBotY - 3.2)}" r="1.2" fill="#ef4444" stroke="#1e293b" stroke-width="0.35"/>`);
    } else {
      if (isCoachControl) {
        parts.push(`<circle cx="${fmt(x0 + 2.2)}" cy="${fmt(bodyBotY - 4)}" r="1.5" fill="#fef08a" stroke="#1e293b" stroke-width="0.35"/>`);
      } else if (style !== "COACH" || isCoachRailcar) {
        parts.push(`<circle cx="${fmt(x0 + 2.2)}" cy="${fmt(bodyBotY - 4)}" r="1.5" fill="#fef08a" stroke="#1e293b" stroke-width="0.35"/>`);
        parts.push(`<circle cx="${fmt(x1 - 2.2)}" cy="${fmt(bodyBotY - 4)}" r="1.2" fill="#ef4444" stroke="#1e293b" stroke-width="0.35"/>`);
      }
      parts.push(drawBuffers(x0, x1, bodyBotY + 1, liv.chassis, bufLen));
    }
  }

  return { defs, body: parts.join("\n    "), x0, x1, pxPerMm, bufferOverhang };
}

const TRAIN_PX_PER_MM = 0.0095;
const LONG_VEHICLE_THRESHOLD_MM = 29000;

export function renderVehicleElevationSvg(
  visual: ResolvedVehicleVisual,
  opts?: { label?: string; fallbackSilhouette?: PrototypeSilhouette }
): string {
  if (visual.lengthMm > LONG_VEHICLE_THRESHOLD_MM) {
    const effectiveH = effectiveElevationHeightMm(visual);
    const trainPxPerMm = Math.min(50 / Math.max(1100, effectiveH), TRAIN_PX_PER_MM);
    const bodyW = Math.max(24, visual.lengthMm * trainPxPerMm);
    const svgWidth = Math.ceil(bodyW + 42);
    const { defs, body, x0, x1 } = drawVehicleElevation(visual, Infinity, trainPxPerMm, svgWidth);
    return `<svg viewBox="0 0 ${svgWidth} 86" data-scrollable="true" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(opts?.label ?? "Vehicle elevation")}" style="width:${Math.round(svgWidth * 1.5)}px;max-width:none;height:auto;display:block;margin:0 auto">
    ${defs}
    ${drawTrackBed([[x0, x1]], ELEVATION_RAIL_Y, svgWidth)}
    ${body}
  </svg>`;
  }
  const { defs, body, x0, x1 } = drawVehicleElevation(visual, 238);
  const trackSpan: [number, number] | undefined =
    x0 > 48 ? [Math.max(2, x0 - 46), Math.min(278, x1 + 46)] : undefined;
  return `<svg viewBox="0 0 280 86" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(opts?.label ?? "Vehicle elevation")}" style="width:100%;max-height:150px">
    ${defs}
    ${drawTrackBed([[x0, x1]], ELEVATION_RAIL_Y, 280, trackSpan)}
    ${body}
  </svg>`;
}

/**
 * Draws several coupled vehicles at one common scale, first vehicle on the left.
 * Each vehicle is a `<g data-train-part="index">`; the number below it is `badge`.
 */
export function renderTrainElevationSvg(
  vehicles: Array<{ visual: ResolvedVehicleVisual; badge?: string; label?: string }>,
  opts?: { label?: string }
): string {
  const railY = ELEVATION_RAIL_Y;
  const totalLengthMm = vehicles.reduce((sum, v) => sum + v.visual.lengthMm, 0);
  const maxEffectiveH = Math.max(1100, ...vehicles.map((v) => effectiveElevationHeightMm(v.visual)));
  const maxByH = 50 / maxEffectiveH;
  const trainPxPerMm = Math.min(maxByH, Math.max(TRAIN_PX_PER_MM, 260 / Math.max(1500, totalLengthMm)));

  let x = 12;
  const defs: string[] = [];
  const groups: string[] = [];
  const bodies: Array<[number, number]> = [];
  vehicles.forEach(({ visual, badge, label }, i) => {
    const e = drawVehicleElevation(visual, Infinity, trainPxPerMm);
    const start = x;
    const w = e.x1 - e.x0;
    const overhang = e.bufferOverhang;
    x += w + 2 * overhang;
    bodies.push([start + overhang, start + overhang + w]);
    defs.push(e.defs);
    const cx = (start + x) / 2;
    groups.push(`<g class="train-part" data-train-part="${i}">
      ${label ? `<title>${escapeAttr(label)}</title>` : ""}
      <rect class="train-part-hit" x="${fmt(start)}" y="4" width="${fmt(x - start)}" height="98" fill="transparent"/>
      <g transform="translate(${fmt(start + overhang - e.x0)} 0)">
    ${e.body}
      </g>
      ${badge ? `<text x="${fmt(cx)}" y="98" text-anchor="middle" font-size="13" font-weight="600" fill="#475569">${escapeAttr(badge)}</text>` : ""}
    </g>`);
  });
  const width = Math.ceil(x + 12);
  const styleAttr =
    width > 280
      ? `width:${Math.round(width * 1.45)}px;max-width:none;height:auto;display:block;margin:0 auto`
      : `width:100%;max-height:175px;min-width:${Math.round(width * 0.55)}px;max-width:${Math.max(width, Math.round(width * 1.65))}px`;
  return `<svg viewBox="0 0 ${width} 104"${width > 280 ? ' data-scrollable="true"' : ""} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(opts?.label ?? "Train elevation")}" style="${styleAttr}">
    ${defs.join("\n    ")}
    ${drawTrackBed(bodies, railY, width)}
    ${groups.join("\n    ")}
  </svg>`;
}

export function renderVehicleSilhouetteSvg(opts: {
  silhouette?: PrototypeSilhouette;
  visual?: ResolvedVehicleVisual;
  kind?: string;
  category?: string;
  traction?: string;
  label?: string;
}): string {
  const visual =
    opts.visual ??
    resolveVehicleVisual({
      unit: {
        kind: opts.kind,
        category: opts.category,
        traction: opts.traction,
      },
      article: { name: opts.label },
    });
  return renderVehicleElevationSvg(visual, {
    label: opts.label,
    fallbackSilhouette: opts.silhouette,
  });
}
