import type { PathDef, Segment, TrackItem } from "./svg.js";
import type { ResolvedTrackProfile, SleeperMaterial } from "./track-profile.js";
import type { Vehicle3DLabels } from "./vehicle3d.js";

// Zero-dependency WebGL1 procedural 3D track viewer for OpenModelRail portal.
// Coordinate system: +X/+Y = track plane in mm centered around track bbox, +Z = up, ground base at Z = 0.

type P3 = [number, number, number];
type RGB = [number, number, number];

interface Frame {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  s: number;
}

export interface TrackMeshData {
  pos: number[];
  nrm: number[];
  col: number[];
  spec: number[];
}

export interface Track3DHandle {
  destroy: () => void;
}

function parseHex(hex: string): RGB {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : "64748b";
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function brighten(c: RGB, f: number): RGB {
  return [
    Math.max(0, Math.min(1, c[0] * f)),
    Math.max(0, Math.min(1, c[1] * f)),
    Math.max(0, Math.min(1, c[2] * f)),
  ];
}

const SLEEPER_COLOR: Record<SleeperMaterial, RGB> = {
  WOOD: parseHex("#5b3c24"),
  CONCRETE: parseHex("#b8c1cb"),
  STEEL: parseHex("#56606b"),
};

const BALLAST_COLOR = parseHex("#7a7269");
const BALLAST_SIDE = parseHex("#635c55");
const CLIP_COLOR = parseHex("#2c333b");
const STUD_COLOR = parseHex("#cfd6de");
const BUFFER_RED = parseHex("#c81e1e");
const BUFFER_WHITE = parseHex("#f1f5f9");

class TrackMeshBuilder {
  pos: number[] = [];
  nrm: number[] = [];
  col: number[] = [];
  spec: number[] = [];

  private vertex(p: P3, n: P3, c: RGB, s: number): void {
    this.pos.push(p[0], p[1], p[2]);
    this.nrm.push(n[0], n[1], n[2]);
    this.col.push(c[0], c[1], c[2]);
    this.spec.push(s);
  }

  quad(p0: P3, p1: P3, p2: P3, p3: P3, c: RGB, spec = 0.25, nx?: number, ny?: number, nz?: number): void {
    let n: P3;
    if (nx !== undefined && ny !== undefined && nz !== undefined) {
      n = [nx, ny, nz];
    } else {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      const cx = uy * vz - uz * vy;
      const cy = uz * vx - ux * vz;
      const cz = ux * vy - uy * vx;
      const len = Math.hypot(cx, cy, cz) || 1;
      n = [cx / len, cy / len, cz / len];
    }
    this.vertex(p0, n, c, spec);
    this.vertex(p1, n, c, spec);
    this.vertex(p2, n, c, spec);
    this.vertex(p0, n, c, spec);
    this.vertex(p2, n, c, spec);
    this.vertex(p3, n, c, spec);
  }

  orientedBox(
    cx: number,
    cy: number,
    tx: number,
    ty: number,
    nx: number,
    ny: number,
    halfL: number,
    halfW: number,
    z0: number,
    z1: number,
    c: RGB,
    spec = 0.14
  ): void {
    const corner = (sl: number, sw: number, z: number): P3 => [
      cx + tx * sl * halfL + nx * sw * halfW,
      cy + ty * sl * halfL + ny * sw * halfW,
      z,
    ];
    const b0 = corner(-1, -1, z0), b1 = corner(1, -1, z0), b2 = corner(1, 1, z0), b3 = corner(-1, 1, z0);
    const t0 = corner(-1, -1, z1), t1 = corner(1, -1, z1), t2 = corner(1, 1, z1), t3 = corner(-1, 1, z1);
    this.quad(t0, t1, t2, t3, c, spec, 0, 0, 1);
    this.quad(b0, b3, b2, b1, brighten(c, 0.72), spec, 0, 0, -1);
    this.quad(b0, b1, t1, t0, brighten(c, 0.88), spec, -nx, -ny, 0);
    this.quad(b2, b3, t3, t2, brighten(c, 0.88), spec, nx, ny, 0);
    this.quad(b3, b0, t0, t3, brighten(c, 0.82), spec, -tx, -ty, 0);
    this.quad(b1, b2, t2, t1, brighten(c, 0.82), spec, tx, ty, 0);
  }

  sweepProfile(
    frames: Frame[],
    section: Array<[number, number]>,
    colors: RGB[],
    specs: number[],
    closed = true
  ): void {
    if (frames.length < 2 || section.length < 2) return;
    const m = section.length;
    const count = closed ? m : m - 1;
    const worldPt = (f: Frame, u: number, z: number): P3 => [f.x + f.nx * u, f.y + f.ny * u, z];

    for (let i = 0; i + 1 < frames.length; i++) {
      const f0 = frames[i];
      const f1 = frames[i + 1];
      for (let j = 0; j < count; j++) {
        const jNext = (j + 1) % m;
        const [u0, z0] = section[j];
        const [u1, z1] = section[jNext];
        const p00 = worldPt(f0, u0, z0);
        const p01 = worldPt(f0, u1, z1);
        const p11 = worldPt(f1, u1, z1);
        const p10 = worldPt(f1, u0, z0);
        const du = u1 - u0;
        const dz = z1 - z0;
        // Outward normal for CCW profile in (u, z) plane looking forward along +t
        const nLen = Math.hypot(du, dz) || 1;
        const nu = dz / nLen;
        const nz = -du / nLen;
        const avgNx = (f0.nx + f1.nx) * 0.5;
        const avgNy = (f0.ny + f1.ny) * 0.5;
        const normLen = Math.hypot(avgNx * nu, avgNy * nu, nz) || 1;
        this.quad(
          p00,
          p10,
          p11,
          p01,
          colors[j] ?? colors[0],
          specs[j] ?? specs[0],
          (avgNx * nu) / normLen,
          (avgNy * nu) / normLen,
          nz / normLen
        );
      }
    }

    // Simple end caps for closed profiles
    if (closed && m >= 3) {
      const cap = (f: Frame, sign: number) => {
        const pts = section.map(([u, z]) => worldPt(f, u, z));
        const col = brighten(colors[0], 0.85);
        for (let k = 1; k + 1 < pts.length; k++) {
          this.vertex(pts[0], [f.tx * sign, f.ty * sign, 0], col, specs[0]);
          if (sign > 0) {
            this.vertex(pts[k], [f.tx * sign, f.ty * sign, 0], col, specs[0]);
            this.vertex(pts[k + 1], [f.tx * sign, f.ty * sign, 0], col, specs[0]);
          } else {
            this.vertex(pts[k + 1], [f.tx * sign, f.ty * sign, 0], col, specs[0]);
            this.vertex(pts[k], [f.tx * sign, f.ty * sign, 0], col, specs[0]);
          }
        }
      };
      cap(frames[0], -1);
      cap(frames[frames.length - 1], 1);
    }
  }
}

function sampleSegmentPoints(seg: Segment, maxStepMm: number): Array<{ x: number; y: number; tx: number; ty: number }> {
  const out: Array<{ x: number; y: number; tx: number; ty: number }> = [];
  if (seg.type === "line") {
    const dx = seg.end.x - seg.start.x;
    const dy = seg.end.y - seg.start.y;
    const len = Math.hypot(dx, dy);
    const tx = len > 1e-9 ? dx / len : 1;
    const ty = len > 1e-9 ? dy / len : 0;
    const steps = Math.max(1, Math.ceil(len / Math.max(8, maxStepMm)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      out.push({ x: seg.start.x + dx * t, y: seg.start.y + dy * t, tx, ty });
    }
    return out;
  }
  if (seg.type === "arc") {
    const steps = Math.max(4, Math.ceil(Math.abs(seg.sweepDeg) / 4));
    const dir = seg.sweepDeg >= 0 ? 1 : -1;
    for (let i = 0; i <= steps; i++) {
      const deg = seg.startDeg + seg.sweepDeg * (i / steps);
      const r = (deg * Math.PI) / 180;
      const x = seg.center.x + seg.radiusMm * Math.cos(r);
      const y = seg.center.y + seg.radiusMm * Math.sin(r);
      const tx = -Math.sin(r) * dir;
      const ty = Math.cos(r) * dir;
      out.push({ x, y, tx, ty });
    }
    return out;
  }
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * u * seg.p0.x + 3 * u * u * t * seg.p1.x + 3 * u * t * t * seg.p2.x + t * t * t * seg.p3.x;
    const y = u * u * u * seg.p0.y + 3 * u * u * t * seg.p1.y + 3 * u * t * t * seg.p2.y + t * t * t * seg.p3.y;
    const dx = 3 * u * u * (seg.p1.x - seg.p0.x) + 6 * u * t * (seg.p2.x - seg.p1.x) + 3 * t * t * (seg.p3.x - seg.p2.x);
    const dy = 3 * u * u * (seg.p1.y - seg.p0.y) + 6 * u * t * (seg.p2.y - seg.p1.y) + 3 * t * t * (seg.p3.y - seg.p2.y);
    const len = Math.hypot(dx, dy) || 1;
    out.push({ x, y, tx: dx / len, ty: dy / len });
  }
  return out;
}

function samplePathFrames(pathDef: PathDef, maxStepMm: number): Frame[] {
  const raw: Array<{ x: number; y: number; tx: number; ty: number }> = [];
  for (let s = 0; s < pathDef.segments.length; s++) {
    const pts = sampleSegmentPoints(pathDef.segments[s], maxStepMm);
    for (let i = s === 0 ? 0 : 1; i < pts.length; i++) raw.push(pts[i]);
  }
  const frames: Frame[] = [];
  let acc = 0;
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    if (i > 0) acc += Math.hypot(p.x - raw[i - 1].x, p.y - raw[i - 1].y);
    frames.push({ x: p.x, y: p.y, tx: p.tx, ty: p.ty, nx: -p.ty, ny: p.tx, s: acc });
  }
  return frames;
}

function interpolateFrame(frames: Frame[], dist: number): Frame {
  if (frames.length === 0) return { x: 0, y: 0, tx: 1, ty: 0, nx: 0, ny: 1, s: 0 };
  if (dist <= 0) return frames[0];
  const last = frames[frames.length - 1];
  if (dist >= last.s) return last;
  for (let i = 0; i + 1 < frames.length; i++) {
    const a = frames[i], b = frames[i + 1];
    if (dist <= b.s) {
      const span = b.s - a.s;
      const t = span > 1e-6 ? (dist - a.s) / span : 0;
      const tx = a.tx + (b.tx - a.tx) * t;
      const ty = a.ty + (b.ty - a.ty) * t;
      const tl = Math.hypot(tx, ty) || 1;
      const utx = tx / tl, uty = ty / tl;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        tx: utx,
        ty: uty,
        nx: -uty,
        ny: utx,
        s: dist,
      };
    }
  }
  return last;
}

function offsetFrames(frames: Frame[], offsetMm: number): Frame[] {
  return frames.map((f) => ({
    ...f,
    x: f.x + f.nx * offsetMm,
    y: f.y + f.ny * offsetMm,
  }));
}

export function buildTrackMesh(
  item: TrackItem,
  profile: ResolvedTrackProfile,
  activeStateIdx?: number
): { mesh: TrackMeshData; span: number; center: P3 } {
  const b = new TrackMeshBuilder();
  const maxStep = Math.max(10, profile.sleeper.pitchMm * 4);

  const states = item.geometry.states ?? [];
  const activeSet =
    activeStateIdx !== undefined && states[activeStateIdx]
      ? new Set(states[activeStateIdx].activePaths)
      : null;

  const sampled = item.geometry.paths.map((pd) => ({
    pathDef: pd,
    gaugeMm: pd.gaugeMm ?? item.gaugeMm ?? profile.gaugeMm,
    active: activeSet ? activeSet.has(pd.id) : true,
    frames: samplePathFrames(pd, maxStep),
  }));

  // Center around 2D bounding box
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const sp of sampled) {
    for (const f of sp.frames) {
      if (f.x < minX) minX = f.x;
      if (f.x > maxX) maxX = f.x;
      if (f.y < minY) minY = f.y;
      if (f.y > maxY) maxY = f.y;
    }
  }
  if (item.kind === "TURNTABLE" && item.turntable) {
    const r = item.turntable.outerDiameterMm / 2;
    minX = Math.min(minX, -r);
    maxX = Math.max(maxX, r);
    minY = Math.min(minY, -r);
    maxY = Math.max(maxY, r);
  }
  if (item.kind === "TRANSFERTABLE" && item.transferTable) {
    const hx = item.transferTable.outerLengthMm / 2;
    const hy = item.transferTable.outerWidthMm / 2;
    minX = Math.min(minX, -hx);
    maxX = Math.max(maxX, hx);
    minY = Math.min(minY, -hy);
    maxY = Math.max(maxY, hy);
  }
  if (!Number.isFinite(minX)) {
    minX = -50; maxX = 50; minY = -10; maxY = 10;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  for (const sp of sampled) {
    sp.frames = sp.frames.map((f) => ({ ...f, x: f.x - cx, y: f.y - cy }));
  }

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const span = Math.max(40, Math.hypot(spanX, spanY) + profile.sleeper.widthMm);

  const railFootZ = Math.max(0, profile.buildHeightMm - profile.railHeightMm);
  const slTopZ = railFootZ;
  const slBotZ = Math.max(0, railFootZ - profile.sleeper.heightMm);

  // 0. Turntable / transfer-table pit, deck apron, and movable steel bridge
  if (item.kind === "TURNTABLE" && item.turntable) {
    const tt = item.turntable;
    const outerR = tt.outerDiameterMm / 2;
    const pitR = tt.pitDiameterMm / 2;
    const ox = -cx;
    const oy = -cy;
    const pitFloorZ = -Math.max(3, Math.min(tt.pitDepthMm ?? 10, tt.pitDiameterMm * 0.1));
    const pitFloorCol = parseHex("#64748b");
    const pitWallCol = parseHex("#475569");
    const apronCol = parseHex("#94a3b8");
    const deckCol = parseHex("#334155");
    const segs = 32;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Pit floor wedge
      b.quad(
        [ox, oy, pitFloorZ],
        [ox + c0 * pitR, oy + s0 * pitR, pitFloorZ],
        [ox + c1 * pitR, oy + s1 * pitR, pitFloorZ],
        [ox, oy, pitFloorZ],
        pitFloorCol,
        0.08,
        0,
        0,
        1
      );
      // Pit wall facing inward
      const mnX = -(c0 + c1) * 0.5;
      const mnY = -(s0 + s1) * 0.5;
      const mnL = Math.hypot(mnX, mnY) || 1;
      b.quad(
        [ox + c0 * pitR, oy + s0 * pitR, pitFloorZ],
        [ox + c1 * pitR, oy + s1 * pitR, pitFloorZ],
        [ox + c1 * pitR, oy + s1 * pitR, slBotZ],
        [ox + c0 * pitR, oy + s0 * pitR, slBotZ],
        pitWallCol,
        0.1,
        mnX / mnL,
        mnY / mnL,
        0
      );
      // Outer circular apron ring top
      if (outerR > pitR + 0.1) {
        const er0 = tt.squarePlate ? outerR / Math.max(Math.abs(c0), Math.abs(s0), 1e-4) : outerR;
        const er1 = tt.squarePlate ? outerR / Math.max(Math.abs(c1), Math.abs(s1), 1e-4) : outerR;
        b.quad(
          [ox + c0 * pitR, oy + s0 * pitR, slBotZ],
          [ox + c0 * er0, oy + s0 * er0, slBotZ],
          [ox + c1 * er1, oy + s1 * er1, slBotZ],
          [ox + c1 * pitR, oy + s1 * pitR, slBotZ],
          apronCol,
          0.12,
          0,
          0,
          1
        );
      }
    }
    b.orientedBox(ox, oy, 1, 0, 0, 1, tt.bridgeLengthMm / 2, Math.max(4, profile.gaugeMm * 0.85), Math.max(pitFloorZ + 0.6, slBotZ - 3.2), slBotZ, deckCol, 0.35);
  } else if (item.kind === "TRANSFERTABLE" && item.transferTable) {
    const tf = item.transferTable;
    const ox = -cx;
    const oy = -cy;
    const halfOL = tf.outerLengthMm / 2;
    const halfOW = tf.outerWidthMm / 2;
    const halfPL = tf.pitLengthMm / 2;
    const halfPW = tf.pitWidthMm / 2;
    const pitFloorZ = -Math.max(3, Math.min(tf.pitDepthMm ?? 10, tf.pitWidthMm * 0.08));
    const pitFloorCol = parseHex("#64748b");
    const apronCol = parseHex("#94a3b8");
    const deckCol = parseHex("#334155");
    // Pit floor
    b.quad(
      [ox - halfPL, oy - halfPW, pitFloorZ],
      [ox + halfPL, oy - halfPW, pitFloorZ],
      [ox + halfPL, oy + halfPW, pitFloorZ],
      [ox - halfPL, oy + halfPW, pitFloorZ],
      pitFloorCol,
      0.08,
      0,
      0,
      1
    );
    // 4 outer deck/apron strips around pit
    if (halfOL > halfPL + 0.1) {
      const stripHalfL = (halfOL - halfPL) / 2;
      b.orientedBox(ox - halfPL - stripHalfL, oy, 1, 0, 0, 1, stripHalfL, halfOW, pitFloorZ, slBotZ, apronCol, 0.12);
      b.orientedBox(ox + halfPL + stripHalfL, oy, 1, 0, 0, 1, stripHalfL, halfOW, pitFloorZ, slBotZ, apronCol, 0.12);
    }
    if (halfOW > halfPW + 0.1) {
      const stripHalfW = (halfOW - halfPW) / 2;
      b.orientedBox(ox, oy - halfPW - stripHalfW, 1, 0, 0, 1, halfPL, stripHalfW, pitFloorZ, slBotZ, apronCol, 0.12);
      b.orientedBox(ox, oy + halfPW + stripHalfW, 1, 0, 0, 1, halfPL, stripHalfW, pitFloorZ, slBotZ, apronCol, 0.12);
    }
    // Two lateral guide rails inside pit running along Y
    const railX = halfPL * 0.7;
    const guideCol = parseHex("#cbd5e1");
    for (const gx of [-railX, railX]) {
      b.orientedBox(ox + gx, oy, 0, 1, -1, 0, halfPW, Math.max(0.5, profile.railHeadWidthMm * 0.55), pitFloorZ, pitFloorZ + Math.max(1.2, profile.railHeightMm * 0.9), guideCol, 0.7);
    }
    // Sliding steel bridge deck underneath paths[0]
    b.orientedBox(ox, oy, 1, 0, 0, 1, tf.bridgeLengthMm / 2, Math.max(4, profile.gaugeMm * 0.85), Math.max(pitFloorZ + 0.6, slBotZ - 3.2), slBotZ, deckCol, 0.35);
  }

  // 1. Ballast roadbed prism (deduplicate close parallel secondary paths, e.g. dual-gauge SHARED_RAIL)
  // Lower the ballast crown slightly below railFootZ so sleepers sit visibly proud without Z-fighting.
  if (profile.ballast.integrated && profile.ballast.heightMm > 0) {
    const bw = profile.ballast.widthMm / 2;
    const tw = profile.ballast.topWidthMm / 2;
    const sleeperReveal = Math.max(0.35, Math.min(profile.sleeper.heightMm * 0.55, railFootZ * 0.42));
    const ballastTopZ = Math.max(0.2, Math.min(profile.ballast.heightMm, railFootZ) - sleeperReveal);
    const ballastSec: Array<[number, number]> = [
      [-bw, 0],
      [bw, 0],
      [tw, ballastTopZ],
      [-tw, ballastTopZ],
    ];
    const ballastCols: RGB[] = [BALLAST_SIDE, BALLAST_SIDE, BALLAST_COLOR, BALLAST_SIDE];
    const ballastSpecs: number[] = [-1, -1, -1, -1];
    const placedBallastMids: Array<{ x: number; y: number }> = [];
    const sorted = [...sampled].sort((a, b2) => b2.gaugeMm - a.gaugeMm);
    for (const sp of sorted) {
      if (sp.frames.length < 2) continue;
      const mid = interpolateFrame(sp.frames, sp.frames[sp.frames.length - 1].s * 0.5);
      const dup = placedBallastMids.some(
        (m) => Math.hypot(m.x - mid.x, m.y - mid.y) < profile.ballast.topWidthMm * 0.35
      );
      if (dup) continue;
      placedBallastMids.push({ x: mid.x, y: mid.y });
      b.sweepProfile(sp.frames, ballastSec, ballastCols, ballastSpecs, true);
    }
  }

  // 2. Sleepers & 3L-AC center studs (deduplicate close overlapping frog/dual-gauge sleepers)
  const slCol = SLEEPER_COLOR[profile.sleeper.material] ?? SLEEPER_COLOR.WOOD;
  const placedSleepers: Array<{ x: number; y: number }> = [];
  const halfSlL = profile.sleeper.lengthMm / 2;
  const halfSlW = profile.sleeper.widthMm / 2;
  const studHalf = Math.max(0.35, profile.railHeadWidthMm * 0.35);
  const studTopZ = railFootZ + Math.max(profile.railHeightMm * 0.94, 0.9);
  const dedupDist = profile.sleeper.pitchMm * 0.45;
  const sortedForSleepers = [...sampled].sort((a, b2) => b2.gaugeMm - a.gaugeMm);

  for (const sp of sortedForSleepers) {
    if (sp.frames.length < 2) continue;
    const totalLen = sp.frames[sp.frames.length - 1].s;
    const count = Math.max(2, Math.floor(totalLen / profile.sleeper.pitchMm));
    const step = totalLen / count;
    for (let i = 0; i <= count; i++) {
      const dist = i === 0 ? Math.min(halfSlL * 1.4, totalLen * 0.1) : i === count ? Math.max(0, totalLen - halfSlL * 1.4) : i * step;
      const f = interpolateFrame(sp.frames, dist);
      if (placedSleepers.some((ps) => Math.hypot(ps.x - f.x, ps.y - f.y) < dedupDist)) continue;
      placedSleepers.push({ x: f.x, y: f.y });
      b.orientedBox(f.x, f.y, f.tx, f.ty, f.nx, f.ny, halfSlL, halfSlW, slBotZ, slTopZ, slCol, 0.1);
      if (profile.hasCenterStuds) {
        b.orientedBox(f.x, f.y, f.tx, f.ty, f.nx, f.ny, studHalf * 0.9, studHalf, slTopZ, studTopZ, STUD_COLOR, 0.65);
      }
    }
  }

  // 3. Vignoles 3D rails (deduplicate shared rails on dual-gauge tracks)
  const h = profile.railHeightMm;
  const hf = profile.railFootWidthMm / 2;
  const hw = profile.railWebWidthMm / 2;
  const hh = profile.railHeadWidthMm / 2;
  const railSec: Array<[number, number]> = [
    [-hf, railFootZ],
    [hf, railFootZ],
    [hf, railFootZ + 0.14 * h],
    [hw, railFootZ + 0.25 * h],
    [hw, railFootZ + 0.68 * h],
    [hh, railFootZ + 0.78 * h],
    [hh, railFootZ + h],
    [-hh, railFootZ + h],
    [-hh, railFootZ + 0.78 * h],
    [-hw, railFootZ + 0.68 * h],
    [-hw, railFootZ + 0.25 * h],
    [-hf, railFootZ + 0.14 * h],
  ];
  const baseRailCol = parseHex(profile.railColorHex);
  const topRailCol = parseHex(profile.railTopColorHex);
  const railSpecs = [0.45, 0.55, 0.55, 0.5, 0.55, 0.65, 0.92, 0.65, 0.55, 0.5, 0.55, 0.55];

  const sweptRails: Array<{ s: P3; m: P3; e: P3 }> = [];
  const railDupTol = Math.max(0.4, profile.railHeadWidthMm * 0.9);
  const sortedForRails = [...sampled].sort((a, b2) => b2.gaugeMm - a.gaugeMm);

  for (const sp of sortedForRails) {
    if (sp.frames.length < 2) continue;
    const offset = sp.gaugeMm / 2 + profile.railHeadWidthMm / 2;
    const sideColor = sp.active ? brighten(baseRailCol, 1.08) : brighten(baseRailCol, 0.8);
    const headColor = sp.active ? brighten(topRailCol, 1.04) : brighten(topRailCol, 0.8);
    const rCols: RGB[] = [
      sideColor,
      sideColor,
      sideColor,
      sideColor,
      sideColor,
      sideColor,
      headColor,
      sideColor,
      sideColor,
      sideColor,
      sideColor,
      sideColor,
    ];
    for (const sign of [-1, 1]) {
      const rf = offsetFrames(sp.frames, sign * offset);
      const midF = interpolateFrame(rf, rf[rf.length - 1].s * 0.5);
      const startF = rf[0];
      const endF = rf[rf.length - 1];
      const sPt: P3 = [startF.x, startF.y, 0];
      const mPt: P3 = [midF.x, midF.y, 0];
      const ePt: P3 = [endF.x, endF.y, 0];
      const isDup = sweptRails.some(
        (r) =>
          Math.hypot(r.m[0] - mPt[0], r.m[1] - mPt[1]) < railDupTol &&
          ((Math.hypot(r.s[0] - sPt[0], r.s[1] - sPt[1]) < railDupTol * 1.4 &&
            Math.hypot(r.e[0] - ePt[0], r.e[1] - ePt[1]) < railDupTol * 1.4) ||
            (Math.hypot(r.s[0] - ePt[0], r.s[1] - ePt[1]) < railDupTol * 1.4 &&
              Math.hypot(r.e[0] - sPt[0], r.e[1] - sPt[1]) < railDupTol * 1.4))
      );
      if (isDup) continue;
      sweptRails.push({ s: sPt, m: mPt, e: ePt });
      b.sweepProfile(rf, railSec, rCols, railSpecs, true);
    }
  }

  // 4. Buffer stop trestle & beam at stub end
  if (item.kind === "BUFFER" && sampled[0]?.frames.length >= 2) {
    const endF = sampled[0].frames[sampled[0].frames.length - 1];
    const bufH = Math.max(profile.railHeightMm * 4.5, profile.gaugeMm * 0.72);
    const beamH = bufH * 0.28;
    const beamHalfW = profile.gaugeMm * 0.68;
    const beamThick = Math.max(1.2, profile.gaugeMm * 0.14);
    b.orientedBox(
      endF.x - endF.tx * beamThick,
      endF.y - endF.ty * beamThick,
      endF.tx,
      endF.ty,
      endF.nx,
      endF.ny,
      beamThick,
      beamHalfW,
      railFootZ + bufH - beamH,
      railFootZ + bufH,
      BUFFER_RED,
      0.22
    );
    b.orientedBox(
      endF.x - endF.tx * (beamThick * 1.1),
      endF.y - endF.ty * (beamThick * 1.1),
      endF.tx,
      endF.ty,
      endF.nx,
      endF.ny,
      beamThick * 0.35,
      beamHalfW * 0.62,
      railFootZ + bufH - beamH * 0.78,
      railFootZ + bufH - beamH * 0.22,
      BUFFER_WHITE,
      0.22
    );
    for (const sign of [-1, 1]) {
      const ox = endF.x + endF.nx * sign * (profile.gaugeMm * 0.5);
      const oy = endF.y + endF.ny * sign * (profile.gaugeMm * 0.5);
      b.orientedBox(ox - endF.tx * beamThick, oy - endF.ty * beamThick, endF.tx, endF.ty, endF.nx, endF.ny, beamThick * 0.8, beamThick * 0.65, railFootZ, railFootZ + bufH - beamH, CLIP_COLOR, 0.25);
    }
  }

  return {
    mesh: { pos: b.pos, nrm: b.nrm, col: b.col, spec: b.spec },
    span,
    center: [0, 0, profile.buildHeightMm * 0.5],
  };
}

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNrm;
attribute vec3 aCol;
attribute float aSpec;
uniform mat4 uMvp;
varying vec3 vPos;
varying vec3 vNrm;
varying vec3 vCol;
varying float vSpec;
void main() {
  vPos = aPos;
  vNrm = aNrm;
  vCol = aCol;
  vSpec = aSpec;
  gl_Position = uMvp * vec4(aPos, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
uniform vec3 uEye;
varying vec3 vPos;
varying vec3 vNrm;
varying vec3 vCol;
varying float vSpec;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 N = normalize(vNrm);
  if (!gl_FrontFacing) N = -N;
  vec3 baseCol = vCol;
  float specAmt = max(vSpec, 0.0);
  if (vSpec < -0.5) {
    vec2 cellA = floor(vPos.xy * 1.65 + vPos.z * 0.9);
    vec2 cellB = floor(vPos.xy * 3.1 - vPos.z * 1.3);
    float n1 = hash21(cellA);
    float n2 = hash21(cellB);
    float grain = n1 * 0.62 + n2 * 0.38;
    vec3 basalt = vec3(0.302, 0.290, 0.278);   // #4d4a47
    vec3 granite = vec3(0.490, 0.431, 0.380);  // #7d6e61
    vec3 quartz = vec3(0.729, 0.702, 0.659);   // #bab3a8
    vec3 stone = mix(basalt, granite, smoothstep(0.18, 0.68, grain));
    stone = mix(stone, quartz, smoothstep(0.78, 0.97, n2) * 0.65);
    baseCol = mix(vCol, stone, 0.78);
    specAmt = 0.0;
  }
  vec3 L1 = normalize(vec3(0.58, 0.36, 0.74));
  vec3 L2 = normalize(vec3(-0.65, -0.5, 0.42));
  vec3 V = normalize(uEye - vPos);
  vec3 H = normalize(L1 + V);
  float d1 = max(dot(N, L1), 0.0);
  float d2 = max(dot(N, L2), 0.0);
  float hemi = 0.42 + 0.2 * N.z;
  float sp = pow(max(dot(N, H), 0.0), 32.0) * specAmt * 0.6;
  vec3 col = baseCol * (hemi + 0.62 * d1 + 0.28 * d2) + vec3(sp);
  gl_FragColor = vec4(col, 1.0);
}
`;

function perspectiveMatrix(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function lookAtMatrix(eye: P3, target: P3, up: P3): Float32Array {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

function mulMat4(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

export function mountTrack3D(
  container: HTMLElement,
  item: TrackItem,
  profile: ResolvedTrackProfile,
  labels: Vehicle3DLabels,
  activeStateIdx?: number
): Track3DHandle {
  container.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "vehicle-3d-wrap";
  const canvas = document.createElement("canvas");
  canvas.className = "vehicle-3d-canvas";
  wrap.appendChild(canvas);

  const toolbar = document.createElement("div");
  toolbar.className = "vehicle-3d-toolbar";
  const hint = document.createElement("span");
  hint.className = "vehicle-3d-hint";
  hint.textContent = labels.dragHint;
  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.gap = "6px";

  const btnAuto = document.createElement("button");
  btnAuto.type = "button";
  btnAuto.className = "btn btn-sm active";
  btnAuto.textContent = labels.autoRotate;
  const btnReset = document.createElement("button");
  btnReset.type = "button";
  btnReset.className = "btn btn-sm";
  btnReset.textContent = labels.resetView;
  actions.appendChild(btnAuto);
  actions.appendChild(btnReset);
  toolbar.appendChild(hint);
  toolbar.appendChild(actions);
  wrap.appendChild(toolbar);
  container.appendChild(wrap);

  const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
  if (!gl) {
    wrap.innerHTML = `<div class="empty-state">${labels.webglFallback}</div>`;
    return { destroy: () => { container.innerHTML = ""; } };
  }

  const compile = (type: number, src: string): WebGLShader => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram()!;
  const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const { mesh, span, center } = buildTrackMesh(item, profile, activeStateIdx);
  const makeBuf = (arr: number[]): WebGLBuffer => {
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    return buf;
  };
  const bPos = makeBuf(mesh.pos);
  const bNrm = makeBuf(mesh.nrm);
  const bCol = makeBuf(mesh.col);
  const bSpec = makeBuf(mesh.spec);
  const vertCount = mesh.pos.length / 3;

  const bindAttr = (name: string, buf: WebGLBuffer, size: number) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  bindAttr("aPos", bPos, 3);
  bindAttr("aNrm", bNrm, 3);
  bindAttr("aCol", bCol, 3);
  bindAttr("aSpec", bSpec, 1);

  const uMvp = gl.getUniformLocation(prog, "uMvp");
  const uEye = gl.getUniformLocation(prog, "uEye");

  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0.933, 0.949, 0.969, 1.0);

  const defaultDist = span * 1.15;
  let yaw = 0.72;
  let pitch = 0.56;
  let dist = defaultDist;
  let autoRotate = true;
  let dragging = false;
  let lastX = 0, lastY = 0;
  let rafId = 0;
  let destroyed = false;

  const updateAutoBtn = () => {
    btnAuto.classList.toggle("active", autoRotate);
    btnAuto.setAttribute("aria-pressed", String(autoRotate));
  };
  updateAutoBtn();

  const onAutoClick = () => {
    autoRotate = !autoRotate;
    updateAutoBtn();
  };
  const onResetClick = () => {
    yaw = 0.72;
    pitch = 0.56;
    dist = defaultDist;
  };
  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    autoRotate = false;
    updateAutoBtn();
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.0085;
    pitch = Math.max(0.08, Math.min(1.42, pitch + (e.clientY - lastY) * 0.0075));
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onPointerUp = () => {
    dragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    dist = Math.max(span * 0.14, Math.min(defaultDist * 3.0, dist * (1 + e.deltaY * 0.001)));
  };

  btnAuto.addEventListener("click", onAutoClick);
  btnReset.addEventListener("click", onResetClick);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  const near = Math.max(0.5, span * 0.01);
  const far = Math.max(1200, span * 14);
  let lastTs = performance.now();
  const render = (ts: number) => {
    if (destroyed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (autoRotate && !dragging) yaw += dt * 0.28;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(100, canvas.clientWidth);
    const h = Math.max(100, canvas.clientHeight);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const eye: P3 = [
      center[0] + dist * Math.cos(pitch) * Math.cos(yaw),
      center[1] + dist * Math.cos(pitch) * Math.sin(yaw),
      center[2] + dist * Math.sin(pitch),
    ];
    const proj = perspectiveMatrix((38 * Math.PI) / 180, w / h, near, far);
    const view = lookAtMatrix(eye, center, [0, 0, 1]);
    const mvp = mulMat4(proj, view);
    gl.uniformMatrix4fv(uMvp, false, mvp);
    gl.uniform3f(uEye, eye[0], eye[1], eye[2]);
    gl.drawArrays(gl.TRIANGLES, 0, vertCount);
    rafId = requestAnimationFrame(render);
  };
  rafId = requestAnimationFrame(render);

  return {
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(rafId);
      btnAuto.removeEventListener("click", onAutoClick);
      btnReset.removeEventListener("click", onResetClick);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      gl.deleteBuffer(bPos);
      gl.deleteBuffer(bNrm);
      gl.deleteBuffer(bCol);
      gl.deleteBuffer(bSpec);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
