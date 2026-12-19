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
}

export interface PathDef {
  id?: string;
  from: string;
  to: string;
  lengthMm: number;
  segments: Segment[];
}

export interface TrackItem {
  id: string;
  article: string;
  name: string;
  kind: string;
  geometry: {
    ports: PortDef[];
    paths: PathDef[];
    states?: Array<{ id: string; name?: string; activePaths: number[] }>;
  };
}

export interface PlacedTrack {
  id: string;
  trackRef: string;
  pose: Pose2D;
  structure?: string;
  segments?: Segment[];
}

export interface LayoutDoc {
  id: string;
  name: string;
  board?: { xMm: number; yMm: number; widthMm: number; depthMm: number };
  tracks: PlacedTrack[];
  customTracks?: TrackItem[];
  digital?: {
    isolations?: Array<{ a: { trackId: string; port: string }; b: { trackId: string; port: string }; rails: string }>;
    blocks?: Array<{ id: string; trackIds: string[]; name?: string; feedbackAddress?: number }>;
    signals?: Array<{ id: string; at: { trackId: string; port: string }; signalType: string; name?: string }>;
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

export function renderTrackSvg(item: TrackItem, activeStateIndex?: number): string {
  const bounds = createBounds();
  const { ports, paths, states } = item.geometry;
  const activeSet =
    activeStateIndex !== undefined && states && states[activeStateIndex]
      ? new Set(states[activeStateIndex].activePaths)
      : null;

  for (const p of paths) {
    for (const seg of p.segments) expandSegmentBounds(bounds, seg);
  }
  for (const port of ports) expandBounds(bounds, port.x, port.y);

  if (!Number.isFinite(bounds.minX)) {
    return `<svg viewBox="-10 -10 20 20" xmlns="http://www.w3.org/2000/svg"></svg>`;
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
  // Draw inactive paths first so active paths stand out on top
  paths.forEach((p, idx) => {
    const isActive = activeSet === null || activeSet.has(idx);
    if (!isActive) {
      const d = p.segments.map(segmentToSvgPath).join(" ");
      pathEls.push(
        `<path d="${d}" fill="none" stroke="#94a3b8" stroke-width="${(stroke * 0.9).toFixed(2)}" stroke-dasharray="${(stroke * 2.2).toFixed(1)} ${(stroke * 1.6).toFixed(1)}" stroke-linecap="round"/>`
      );
    }
  });
  paths.forEach((p, idx) => {
    const isActive = activeSet === null || activeSet.has(idx);
    if (isActive) {
      const d = p.segments.map(segmentToSvgPath).join(" ");
      // Subtle ballast bed line behind rail centerline
      pathEls.push(
        `<path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="${(stroke * 3.1).toFixed(2)}" stroke-linecap="round" opacity="0.55"/>`
      );
      pathEls.push(
        `<path d="${d}" fill="none" stroke="${activeSet ? "#1d4ed8" : "#0f172a"}" stroke-width="${stroke.toFixed(2)}" stroke-linecap="round"/>`
      );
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

export function renderLayoutSvg(layout: LayoutDoc, lookup: Map<string, TrackItem>): string {
  const bounds = createBounds();
  if (layout.board) {
    expandBounds(bounds, layout.board.xMm, layout.board.yMm);
    expandBounds(bounds, layout.board.xMm + layout.board.widthMm, layout.board.yMm + layout.board.depthMm);
  }

  const placedMap = new Map<string, PlacedTrack>();
  const trackEls: string[] = [];

  const pushTrackPath = (d: string, color: string, structure?: string): void => {
    if (structure === "BRIDGE") {
      trackEls.push(
        `<path d="${d}" fill="none" stroke="#94a3b8" stroke-width="6.5" stroke-linecap="round" opacity="0.45"/>`
      );
      trackEls.push(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`
      );
      return;
    }
    if (structure === "TUNNEL" || structure === "HIDDEN") {
      trackEls.push(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2" stroke-dasharray="8 6" stroke-linecap="round" opacity="0.55"/>`
      );
      return;
    }
    trackEls.push(
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`
    );
  };

  for (const pt of layout.tracks) {
    placedMap.set(pt.id, pt);
    const item = lookup.get(pt.trackRef);
    if (pt.segments && pt.segments.length > 0) {
      for (const seg of pt.segments) {
        const ts = transformSegment(seg, pt.pose);
        expandSegmentBounds(bounds, ts);
        pushTrackPath(segmentToSvgPath(ts), "#0f172a", pt.structure);
      }
      continue;
    }
    if (!item) continue;
    const isCustom = pt.trackRef.startsWith("custom:");
    const color = isCustom ? "#7c3aed" : item.kind === "TURNOUT" || item.kind === "DOUBLE_SLIP" ? "#1d4ed8" : "#0f172a";
    for (const p of item.geometry.paths) {
      for (const seg of p.segments) {
        const ts = transformSegment(seg, pt.pose);
        expandSegmentBounds(bounds, ts);
        pushTrackPath(segmentToSvgPath(ts), color, pt.structure);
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
      const p = worldPort(sig.at.trackId, sig.at.port);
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
      const firstId = b.trackIds[0];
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

export function renderVehicleSilhouetteSvg(opts: {
  silhouette?: PrototypeSilhouette;
  kind?: string;
  category?: string;
  traction?: string;
  label?: string;
}): string {
  const pickGeneric = (): PrototypeSilhouette => {
    const cat = (opts.category ?? "").toUpperCase();
    const tr = (opts.traction ?? "").toUpperCase();
    const kind = (opts.kind ?? "").toUpperCase();
    if (cat === "STEAM" || tr === "STEAM") return GENERIC_SILHOUETTES.STEAM;
    if (cat === "ELECTRIC" || (kind === "LOCO" && tr === "ELECTRIC")) return GENERIC_SILHOUETTES.ELECTRIC;
    if (cat === "DIESEL" || (kind === "LOCO" && tr === "DIESEL")) return GENERIC_SILHOUETTES.DIESEL;
    if (cat === "RAILCAR" || kind === "RAILCAR") return GENERIC_SILHOUETTES.RAILCAR;
    if (cat === "PASSENGER" || cat === "BAGGAGE") return GENERIC_SILHOUETTES.PASSENGER;
    if (cat === "TANK") return GENERIC_SILHOUETTES.TANK;
    if (cat === "OPEN") return GENERIC_SILHOUETTES.OPEN;
    if (cat === "HOPPER") return GENERIC_SILHOUETTES.HOPPER;
    if (cat === "FLAT") return GENERIC_SILHOUETTES.FLAT;
    return GENERIC_SILHOUETTES.BOX;
  };
  const sil = opts.silhouette ?? pickGeneric();
  const isSpecific = Boolean(opts.silhouette);
  const bodyFill = isSpecific ? "#1e3a8a" : "#475569";
  const detailStroke = isSpecific ? "#93c5fd" : "#e2e8f0";
  const wheelEls = (sil.wheels ?? [])
    .map(
      (w) =>
        `<circle cx="${w.cx}" cy="${(54 - w.r).toFixed(1)}" r="${w.r}" fill="#1e293b" stroke="#0f172a" stroke-width="0.8"/>` +
        `<circle cx="${w.cx}" cy="${(54 - w.r).toFixed(1)}" r="${(w.r * 0.32).toFixed(1)}" fill="#cbd5e1"/>`
    )
    .join("");
  const detailEls = (sil.detailPaths ?? [])
    .map((d) => `<path d="${escapeAttr(d)}" fill="none" stroke="${detailStroke}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join("");

  return `<svg viewBox="${escapeAttr(sil.viewBox)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(opts.label ?? "Vehicle silhouette")}" style="max-height:115px">
    <line x1="2" y1="54" x2="198" y2="54" stroke="#94a3b8" stroke-width="1.5"/>
    <path d="${escapeAttr(sil.bodyPath)}" fill="${bodyFill}" fill-opacity="0.9" stroke="#0f172a" stroke-width="1.1" stroke-linejoin="round"/>
    ${detailEls}
    ${wheelEls}
  </svg>`;
}
