import { roofFittings, isDoubleDeck, type AppearanceWheel, type ResolvedVehicleVisual } from "./vehicle-appearance.js";

// Zero-dependency WebGL1 procedural 3D vehicle viewer for OpenModelRail portal.
// Coordinate system: +X = front, +Y = right, +Z = up, railhead at Z = 0, scaled in meters (1 unit = 1 m).

type P3 = [number, number, number];
type P2 = [number, number];
type RGB = [number, number, number];

function parseHex(hex: string): RGB {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : "64748b";
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function dim(c: RGB, f: number): RGB {
  return [
    Math.max(0, Math.min(1, c[0] * f)),
    Math.max(0, Math.min(1, c[1] * f)),
    Math.max(0, Math.min(1, c[2] * f)),
  ];
}

const MAT = {
  black: parseHex("#1a1d22"),
  frame: parseHex("#2c3138"),
  steel: parseHex("#9ca3af"),
  tyre: parseHex("#6f7680"),
  buffer: parseHex("#4a5058"),
  glass: parseHex("#203242"),
  trim: parseHex("#d5dae0"),
  coal: parseHex("#1f1b18"),
  red: parseHex("#b91c1c"),
  insul: parseHex("#7c3b2a"),
  lamp: parseHex("#fef08a"),
  tail: parseHex("#dc2626"),
  sleeper: parseHex("#594636"),
  ballast: parseHex("#94989d"),
  wood: parseHex("#73563c"),
  bellows: parseHex("#26221f"),
};

class MeshBuilder {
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

  /** Copies another mesh into this one, moved along the track. */
  append(other: MeshBuilder, dx: number): void {
    for (let i = 0; i < other.pos.length; i += 3) this.pos.push(other.pos[i] + dx, other.pos[i + 1], other.pos[i + 2]);
    for (const v of other.nrm) this.nrm.push(v);
    for (const v of other.col) this.col.push(v);
    for (const v of other.spec) this.spec.push(v);
  }

  face(pts: P3[], c: RGB, inner: P3, s = 0.22): void {
    if (pts.length < 3) return;
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) return;
    nx /= len; ny /= len; nz /= len;
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const mz = pts.reduce((a, p) => a + p[2], 0) / pts.length;
    const flip = nx * (mx - inner[0]) + ny * (my - inner[1]) + nz * (mz - inner[2]) < 0;
    const q = flip ? [...pts].reverse() : pts;
    const n: P3 = flip ? [-nx, -ny, -nz] : [nx, ny, nz];
    for (let i = 1; i + 1 < q.length; i++) {
      this.vertex(q[0], n, c, s);
      this.vertex(q[i], n, c, s);
      this.vertex(q[i + 1], n, c, s);
    }
  }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB, s = 0.22): void {
    const loX = Math.min(x0, x1), hiX = Math.max(x0, x1);
    const loY = Math.min(y0, y1), hiY = Math.max(y0, y1);
    const loZ = Math.min(z0, z1), hiZ = Math.max(z0, z1);
    const m: P3 = [(loX + hiX) / 2, (loY + hiY) / 2, (loZ + hiZ) / 2];
    this.face([[loX, loY, loZ], [hiX, loY, loZ], [hiX, hiY, loZ], [loX, hiY, loZ]], c, m, s);
    this.face([[loX, loY, hiZ], [hiX, loY, hiZ], [hiX, hiY, hiZ], [loX, hiY, hiZ]], c, m, s);
    this.face([[loX, loY, loZ], [hiX, loY, loZ], [hiX, loY, hiZ], [loX, loY, hiZ]], c, m, s);
    this.face([[loX, hiY, loZ], [hiX, hiY, loZ], [hiX, hiY, hiZ], [loX, hiY, hiZ]], c, m, s);
    this.face([[loX, loY, loZ], [loX, hiY, loZ], [loX, hiY, hiZ], [loX, loY, hiZ]], c, m, s);
    this.face([[hiX, loY, loZ], [hiX, hiY, loZ], [hiX, hiY, hiZ], [hiX, loY, hiZ]], c, m, s);
  }

  pair(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB, s = 0.22): void {
    this.box(x0, x1, y0, y1, z0, z1, c, s);
    this.box(x0, x1, -y1, -y0, z0, z1, c, s);
  }

  lathe(
    axis: "x" | "y" | "z",
    at: P3,
    rings: P2[],
    c: RGB,
    n = 16,
    capA: RGB | null = c,
    capB: RGB | null = c,
    s = 0.35
  ): void {
    const put = (t: number, r: number, a: number): P3 => {
      const u = Math.cos(a) * r, v = Math.sin(a) * r;
      if (axis === "x") return [at[0] + t, at[1] + u, at[2] + v];
      if (axis === "y") return [at[0] + u, at[1] + t, at[2] + v];
      return [at[0] + u, at[1] + v, at[2] + t];
    };
    const norm = (dr: number, dt: number, a: number): P3 => {
      const l = Math.hypot(dr, dt) || 1;
      const k = dt / l, u = Math.cos(a) * k, v = Math.sin(a) * k, t = -dr / l;
      if (axis === "x") return [t, u, v];
      if (axis === "y") return [u, t, v];
      return [u, v, t];
    };
    for (let i = 0; i + 1 < rings.length; i++) {
      const [t0, r0] = rings[i], [t1, r1] = rings[i + 1];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const b = ((k + 1) / n) * Math.PI * 2;
        const na = norm(r1 - r0, t1 - t0, a);
        const nb = norm(r1 - r0, t1 - t0, b);
        const p = put(t0, r0, a), q = put(t0, r0, b), w1 = put(t1, r1, b), w0 = put(t1, r1, a);
        this.vertex(p, na, c, s);
        this.vertex(q, nb, c, s);
        this.vertex(w1, nb, c, s);
        this.vertex(p, na, c, s);
        this.vertex(w1, nb, c, s);
        this.vertex(w0, na, c, s);
      }
    }
    const first = rings[0], last = rings[rings.length - 1];
    const mid = put((first[0] + last[0]) / 2, 0, 0);
    for (const [ring, cc] of [[first, capA], [last, capB]] as Array<[P2, RGB | null]>) {
      if (cc && ring[1] > 1e-5) {
        const pts: P3[] = [];
        for (let k = 0; k < n; k++) pts.push(put(ring[0], ring[1], (k / n) * Math.PI * 2));
        this.face(pts, cc, mid, s);
      }
    }
  }

  loft(
    secs: Array<{ x: number; pts: P2[] }>,
    colorFn: (i: number, k: number) => RGB,
    specFn?: (i: number, k: number) => number
  ): void {
    const meanZ = (sec: { x: number; pts: P2[] }) =>
      sec.pts.reduce((sum, p) => sum + p[1], 0) / sec.pts.length;
    for (let k = 0; k + 1 < secs.length; k++) {
      const a = secs[k], b = secs[k + 1];
      const inner: P3 = [(a.x + b.x) / 2, 0, (meanZ(a) + meanZ(b)) / 2 - 0.1];
      for (let i = 0; i < a.pts.length; i++) {
        const j = (i + 1) % a.pts.length;
        const A: P3 = [a.x, a.pts[i][0], a.pts[i][1]];
        const B: P3 = [a.x, a.pts[j][0], a.pts[j][1]];
        const D: P3 = [b.x, b.pts[i][0], b.pts[i][1]];
        const E: P3 = [b.x, b.pts[j][0], b.pts[j][1]];
        const c = colorFn(i, k);
        const s = specFn ? specFn(i, k) : 0.25;
        this.face([A, B, E, D], c, inner, s);
      }
    }
    const f = secs[0], l = secs[secs.length - 1];
    this.face(f.pts.map((p) => [f.x, p[0], p[1]]), colorFn(0, 0), [(f.x + l.x) / 2, 0, meanZ(f)], 0.25);
    this.face(l.pts.map((p) => [l.x, p[0], p[1]]), colorFn(0, secs.length - 2), [(f.x + l.x) / 2, 0, meanZ(l)], 0.25);
  }

  rod(a: P3, b: P3, r: number, c: RGB, s = 0.65): void {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const dl = Math.hypot(dx, dy, dz);
    if (dl < 1e-6) return;
    const d: P3 = [dx / dl, dy / dl, dz / dl];
    const ref: P3 = Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    let ux = ref[1] * d[2] - ref[2] * d[1];
    let uy = ref[2] * d[0] - ref[0] * d[2];
    let uz = ref[0] * d[1] - ref[1] * d[0];
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    const vx = d[1] * uz - d[2] * uy;
    const vy = d[2] * ux - d[0] * uz;
    const vz = d[0] * uy - d[1] * ux;
    const at = (p: P3, k: number): P3 => {
      const su = k === 0 || k === 3 ? -r : r;
      const sv = k < 2 ? -r : r;
      return [p[0] + ux * su + vx * sv, p[1] + uy * su + vy * sv, p[2] + uz * su + vz * sv];
    };
    const m: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    for (let k = 0; k < 4; k++) {
      this.face([at(a, k), at(a, (k + 1) % 4), at(b, (k + 1) % 4), at(b, k)], c, m, s);
    }
  }
}

const ROOF_N = 10;
const GAUGE_HALF = 0.72; // 1.435 m standard gauge half-width
const BUFFER_LEN = 0.55;

function camberedProfile(z0: number, z1: number, rise: number, hw: number): P2[] {
  const pts: P2[] = [[-hw, z0], [hw, z0]];
  for (let k = 0; k <= ROOF_N; k++) {
    const ang = (Math.PI * k) / ROOF_N;
    pts.push([hw * Math.cos(ang), z1 + rise * Math.pow(Math.max(0, Math.sin(ang)), 0.78)]);
  }
  return pts;
}

function addTrackPlinth(m: MeshBuilder, L: number, gaugeHalf = GAUGE_HALF, gScale = 1): void {
  const pad = Math.max(0.8, Math.min(1.9, L * 0.22 + 0.4 * gScale));
  const hx = L / 2 + pad;
  const botHW = gaugeHalf + 0.93 * gScale;
  const topHW = gaugeHalf + 0.50 * gScale;
  const bedBotZ = -0.52 * gScale;
  const bedTopZ = -0.14 * gScale;
  const slScale = Math.max(0.65, gScale);
  const slHalfLen = gaugeHalf + 0.48 * gScale;
  const slPitch = 0.62 * slScale;
  const slHalfW = 0.13 * slScale;
  const railHalfW = 0.045 * Math.max(0.6, gScale);
  const railBotZ = -0.09 * gScale;
  // Trapezoidal gravel ballast bed
  m.loft(
    [
      { x: -hx, pts: [[-botHW, bedBotZ], [botHW, bedBotZ], [topHW, bedTopZ], [-topHW, bedTopZ]] },
      { x: hx, pts: [[-botHW, bedBotZ], [botHW, bedBotZ], [topHW, bedTopZ], [-topHW, bedTopZ]] },
    ],
    () => MAT.ballast,
    () => 0.04
  );
  // Wooden sleepers
  for (let x = -hx + 0.35 * slScale; x <= hx - 0.35 * slScale; x += slPitch) {
    m.box(x - slHalfW, x + slHalfW, -slHalfLen, slHalfLen, -0.18 * gScale, railBotZ, MAT.sleeper, 0.05);
  }
  // Twin steel rails
  m.pair(-hx, hx, gaugeHalf - railHalfW, gaugeHalf + railHalfW, railBotZ, 0.0, MAT.steel, 0.85);
}

function addAxle(
  m: MeshBuilder,
  x: number,
  r: number,
  wheelColor: RGB,
  spokes: boolean,
  gaugeHalf = GAUGE_HALF,
  gScale = 1
): void {
  const n = 20;
  const yi = Math.max(0.06, gaugeHalf - 0.07 * gScale);
  const yo = gaugeHalf + 0.08 * gScale;
  const flangeW = 0.035 * gScale;
  const flangeH = 0.055 * gScale;
  for (const s of [-1, 1]) {
    // Tread and inner flange
    m.lathe("y", [x, 0, r], [[s * yi, r], [s * yo, r]], MAT.tyre, n, MAT.tyre, MAT.tyre, 0.72);
    m.lathe("y", [x, 0, r], [[s * (yi - flangeW), r + flangeH], [s * yi, r + flangeH]], MAT.tyre, n, MAT.frame, MAT.tyre, 0.72);
    const yf = s * (yo + 0.015 * gScale);
    const disc: P3[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      disc.push([x + Math.cos(a) * r * 0.84, yf, r + Math.sin(a) * r * 0.84]);
    }
    m.face(disc, spokes ? dim(MAT.black, 0.8) : wheelColor, [x, 0, r], spokes ? 0.15 : 0.3);
    if (spokes) {
      const numSpokes = r > 0.7 ? 12 : 8;
      for (let k = 0; k < numSpokes; k++) {
        const a = (k / numSpokes) * Math.PI * 2;
        m.rod(
          [x, yf + s * 0.018 * gScale, r],
          [x + Math.cos(a) * r * 0.84, yf + s * 0.018 * gScale, r + Math.sin(a) * r * 0.84],
          0.025 * gScale,
          wheelColor,
          0.3
        );
      }
    }
    m.lathe("y", [x, 0, r], [[s * yo, r * 0.24], [s * (yo + 0.06 * gScale), r * 0.2]], spokes ? wheelColor : MAT.steel, 10, null, MAT.steel, 0.5);
  }
  m.lathe("y", [x, 0, r], [[-yi, Math.max(0.03, 0.08 * gScale)], [yi, Math.max(0.03, 0.08 * gScale)]], MAT.frame, 8, null, null, 0.2);
}

function addBuffers(
  m: MeshBuilder,
  xBody: number,
  hw: number,
  chassis: RGB,
  zBeam = 1.05,
  bufferLen = BUFFER_LEN,
  isNarrow = false,
  gScale = 1
): void {
  const beamThick = 0.14 * gScale;
  const beamDown = 0.24 * gScale;
  const beamUp = 0.20 * gScale;
  const shankLen = bufferLen * 0.65;
  const plateLen = bufferLen * 0.95;
  const ys = isNarrow ? [0] : [-Math.min(0.88, hw * 0.62), Math.min(0.88, hw * 0.62)];
  for (const s of [-1, 1]) {
    const x = s * xBody;
    m.box(x - s * beamThick, x, -hw * 0.92, hw * 0.92, zBeam - beamDown, zBeam + beamUp, chassis, 0.25);
    for (const y of ys) {
      m.lathe("x", [0, y, zBeam], [[x, 0.1 * gScale], [x + s * shankLen, 0.085 * gScale]], MAT.buffer, 10, null, null, 0.45);
      m.lathe("x", [0, y, zBeam], [[x + s * shankLen, 0.21 * gScale], [x + s * plateLen, 0.2 * gScale]], MAT.steel, 14, MAT.steel, MAT.steel, 0.72);
    }
    m.box(x, x + s * bufferLen * 0.76, -0.1 * gScale, 0.1 * gScale, zBeam - 0.18 * gScale, zBeam - 0.02 * gScale, MAT.black, 0.3);
  }
}

function addBogieFrame(
  m: MeshBuilder,
  x0: number,
  x1: number,
  hw: number,
  chassis: RGB,
  gaugeHalf = GAUGE_HALF,
  gScale = 1
): void {
  const mx = (x0 + x1) / 2;
  const sideY0 = gaugeHalf + 0.14 * gScale;
  const sideY1 = Math.max(sideY0 + 0.04 * gScale, Math.min(hw - 0.04, gaugeHalf + 0.34 * gScale));
  const halfMid = Math.min(0.45 * gScale, Math.abs(x1 - x0) * 0.25);
  m.pair(x0, x1, sideY0, sideY1, 0.52 * gScale, 0.84 * gScale, chassis, 0.22);
  m.pair(mx - halfMid, mx + halfMid, sideY0, sideY1 + 0.06 * gScale, 0.42 * gScale, 0.72 * gScale, dim(chassis, 0.8), 0.2);
  m.box(mx - 0.25 * gScale, mx + 0.25 * gScale, -sideY0, sideY0, 0.58 * gScale, 0.86 * gScale, chassis, 0.2);
}

function addPantograph3D(
  m: MeshBuilder,
  x: number,
  zRoof: number,
  style: "DIAMOND" | "SINGLE_ARM",
  raised: boolean,
  width?: "NARROW" | "WIDE",
  gScale = 1
): void {
  const pScale = Math.max(0.72, gScale);
  const h = (raised ? 0.95 : 0.28) * pScale;
  const insX = 0.48 * pScale;
  const insY = 0.42 * pScale;
  const baseZ = zRoof + 0.1 * pScale;
  // Porcelain insulators
  for (const dx of [-insX, insX]) {
    for (const y of [-insY, insY]) {
      m.lathe("z", [x + dx, y, 0], [[zRoof - 0.1 * pScale, 0.068 * pScale], [baseZ - 0.02 * pScale, 0.052 * pScale]], MAT.insul, 8, null, MAT.insul, 0.4);
    }
  }
  // Base frame
  for (const y of [-insY, insY]) m.rod([x - 0.54 * pScale, y, baseZ], [x + 0.54 * pScale, y, baseZ], 0.026 * pScale, MAT.red, 0.45);
  for (const dx of [-insX, insX]) m.rod([x + dx, -insY, baseZ], [x + dx, insY, baseZ], 0.026 * pScale, MAT.red, 0.45);

  if (style === "DIAMOND") {
    const midZ = baseZ + 0.02 * pScale + h * 0.5;
    const dxMid = (raised ? 0.72 : 0.8) * pScale;
    const ay = 0.34 * pScale;
    for (const y of [-ay, ay]) {
      m.rod([x - 0.36 * pScale, y, baseZ + 0.02 * pScale], [x - dxMid, y * 0.7, midZ], 0.022 * pScale, MAT.red, 0.45);
      m.rod([x + 0.36 * pScale, y, baseZ + 0.02 * pScale], [x + dxMid, y * 0.7, midZ], 0.022 * pScale, MAT.red, 0.45);
      m.rod([x - dxMid, y * 0.7, midZ], [x - 0.12 * pScale, y * 0.65, baseZ + 0.02 * pScale + h], 0.02 * pScale, MAT.red, 0.45);
      m.rod([x + dxMid, y * 0.7, midZ], [x + 0.12 * pScale, y * 0.65, baseZ + 0.02 * pScale + h], 0.02 * pScale, MAT.red, 0.45);
    }
    m.rod([x - dxMid, -0.24 * pScale, midZ], [x - dxMid, 0.24 * pScale, midZ], 0.02 * pScale, MAT.red, 0.45);
    m.rod([x + dxMid, -0.24 * pScale, midZ], [x + dxMid, 0.24 * pScale, midZ], 0.02 * pScale, MAT.red, 0.45);
  } else {
    const midZ = baseZ + 0.02 * pScale + h * 0.5;
    const kneeX = x + (raised ? 0.72 : 0.85) * pScale;
    const ay = 0.31 * pScale;
    for (const y of [-ay, ay]) {
      m.rod([x - 0.38 * pScale, y, baseZ + 0.02 * pScale], [kneeX, y * 0.55, midZ], 0.025 * pScale, MAT.red, 0.45);
      m.rod([kneeX, y * 0.55, midZ], [x - 0.08 * pScale, y * 0.7, baseZ + 0.02 * pScale + h], 0.022 * pScale, MAT.red, 0.45);
    }
    m.rod([kneeX, -0.17 * pScale, midZ], [kneeX, 0.17 * pScale, midZ], 0.02 * pScale, MAT.red, 0.45);
  }
  const half = (width === "WIDE" ? 0.92 : width === "NARROW" ? 0.68 : 0.78) * pScale;
  for (const dx of [-0.12 * pScale, 0.12 * pScale]) {
    m.rod([x + dx, -half, baseZ + 0.04 * pScale + h], [x + dx, half, baseZ + 0.04 * pScale + h], 0.022 * pScale, MAT.steel, 0.85);
  }
}

function addSideWindow(m: MeshBuilder, x0: number, x1: number, hw: number, z0: number, z1: number, frame = MAT.trim): void {
  m.pair(x0 - 0.05, x1 + 0.05, hw - 0.04, hw + 0.022, z0 - 0.05, z1 + 0.05, frame, 0.45);
  m.pair(x0, x1, hw + 0.005, hw + 0.036, z0, z1, MAT.glass, 0.92);
}

function addSideLouvre(m: MeshBuilder, x0: number, x1: number, hw: number, z0: number, z1: number, base: RGB): void {
  m.pair(x0, x1, hw - 0.03, hw + 0.025, z0, z1, dim(base, 0.62), 0.18);
  const steps = Math.max(2, Math.floor((z1 - z0) / 0.14));
  for (let i = 1; i < steps; i++) {
    const z = z0 + ((z1 - z0) * i) / steps;
    m.pair(x0 + 0.05, x1 - 0.05, hw + 0.01, hw + 0.04, z - 0.02, z + 0.02, dim(base, 0.45), 0.2);
  }
}

export function buildVehicleMesh(
  visual: ResolvedVehicleVisual,
  opts: { track?: boolean } = {}
): { mesh: MeshBuilder; length: number; height: number; width: number } {
  const m = new MeshBuilder();
  const app = visual.appearance;
  const liv = visual.livery;
  const body = parseHex(liv.body);
  const secondary = liv.secondary ? parseHex(liv.secondary) : null;
  const roof = parseHex(liv.roof);
  const chassis = parseHex(liv.chassis);
  const wheelCol = parseHex(liv.wheels);
  const stripe = liv.stripe ? parseHex(liv.stripe) : null;

  const L = visual.lengthMm / 1000;
  const hw = (visual.widthMm / 1000) / 2;
  const H = visual.heightMm / 1000;
  const gaugeM = Math.max(0.5, (visual.prototypeGaugeMm ?? 1435) / 1000);
  const gaugeHalf = Math.min(gaugeM / 2, hw * 0.72);
  const gScale = Math.max(0.42, Math.min(1.0, gaugeM / 1.435));
  const isNarrow = gaugeM < 1.2;
  const bufferLen = gScale >= 0.95 ? BUFFER_LEN : Math.min(BUFFER_LEN * gScale, L * 0.11);
  const xBody = L / 2 - bufferLen;
  const bodyLen = xBody * 2;
  // Note: appearance pos=0 is front (+X), pos=1 is rear (-X)
  const mapX = (pos01: number): number => xBody - pos01 * bodyLen;

  if (opts.track !== false) addTrackPlinth(m, L, gaugeHalf, gScale);

  const wheels: AppearanceWheel[] = app.wheels ?? [];
  const maxWheelDia = wheels.length ? Math.max(...wheels.map((w) => w.diameterMm / 1000)) : 0.9 * gScale;
  const zFrameBase = (base: number) =>
    gScale >= 0.95 ? base : Math.max(maxWheelDia + 0.08, Math.min(base * gScale + 0.10, H * 0.36));

  if (app.bodyStyle === "STEAM_TENDER" || app.bodyStyle === "STEAM_TANK") {
    const isTank = app.bodyStyle === "STEAM_TANK";
    const steam = app.steam ?? {};
    const locoBack = isTank ? -xBody : mapX(steam.locoFraction ?? 0.61);
    const boilerR = ((steam.boilerDiameterMm ?? 1700) / 1000) / 2;
    const zBoiler = (steam.boilerCenterHeightMm ?? 2900) / 1000;
    const locoLen = xBody - locoBack;
    const cabW = isTank ? bodyLen * 0.24 : locoLen * 0.24;
    const cabFront = isTank ? mapX(0.56) : locoBack + cabW;
    const cabBack = cabFront - cabW;
    const smokeFront = xBody - 0.55;
    const smokeBack = smokeFront - Math.max(1.6, (smokeFront - cabFront) * 0.24);
    const zFrame = 1.25;
    const maxDrvDia = Math.max(
      1.1,
      ...wheels.filter((w) => w.driven).map((w) => w.diameterMm / 1000)
    );
    const zBoard = Math.min(zBoiler - boilerR + 0.15, Math.max(zFrame + 0.15, maxDrvDia + 0.16));

    const frameHW = gScale >= 0.95 ? 0.58 : Math.min(0.58, hw * 0.5);
    // Red bar frame & elevated side running boards (stepping down at front to buffer beam)
    m.box(locoBack, xBody, -frameHW, frameHW, 0.55 * gScale, zFrame + 0.1 * gScale, chassis, 0.22);
    // Main elevated running board along boiler sides
    m.pair(locoBack, smokeBack + 0.2, 0.5, hw, zBoard, zBoard + 0.12, MAT.black, 0.25);
    m.pair(locoBack, smokeBack + 0.2, hw - 0.08, hw + 0.02, zBoard - 0.08, zBoard + 0.03, chassis, 0.25);
    // Step down & front apron above buffer beam
    m.pair(smokeBack + 0.2, smokeFront + 0.45, 0.5, hw, zFrame + 0.05, zBoard + 0.05, MAT.black, 0.22);
    m.pair(smokeFront + 0.45, xBody - 0.1, 0.5, hw, zFrame + 0.05, zFrame + 0.16, MAT.black, 0.25);
    m.pair(smokeFront + 0.45, xBody - 0.1, hw - 0.08, hw + 0.02, zFrame - 0.04, zFrame + 0.07, chassis, 0.25);

    // Boiler barrel + bands + smokebox + door
    m.lathe("x", [0, 0, zBoiler], [[cabFront - 0.1, boilerR * 1.03], [smokeBack, boilerR]], body, 24, null, null, 0.42);
    for (let i = 1; i <= 3; i++) {
      const bx = smokeBack + ((cabFront - smokeBack) * i) / 4;
      m.lathe("x", [0, 0, zBoiler], [[bx - 0.04, boilerR + 0.022], [bx + 0.04, boilerR + 0.022]], dim(body, 0.6), 24, null, null, 0.35);
    }
    m.lathe("x", [0, 0, zBoiler], [[smokeBack, boilerR + 0.025], [smokeFront, boilerR + 0.025]], MAT.black, 24, null, MAT.black, 0.18);
    m.lathe("x", [0, 0, zBoiler], [[smokeFront, boilerR * 0.85], [smokeFront + 0.28, boilerR * 0.35]], dim(MAT.black, 1.3), 20, null, MAT.steel, 0.3);
    // Saddle under smokebox
    m.box(smokeBack + 0.1, smokeFront - 0.1, -0.62, 0.62, zFrame, zBoiler - boilerR * 0.4, MAT.black, 0.18);
    // Firebox (Stehkessel) descending from rear boiler into frame ahead of cab
    const fbFront = cabFront + (smokeBack - cabFront) * 0.28;
    m.box(cabFront - 0.1, fbFront, -0.82, 0.82, zFrame, zBoiler - boilerR * 0.2, dim(body, 0.85), 0.3);
    // Under-boiler cradle / central spine preventing see-through gap beneath barrel
    m.box(fbFront - 0.1, smokeBack + 0.15, -0.54, 0.54, zFrame, zBoiler - boilerR * 0.72, MAT.black, 0.18);
    // Boiler support ribs & twin horizontal air reservoirs tucked under running boards
    for (let i = 1; i <= 3; i++) {
      const rx = fbFront + ((smokeBack - fbFront) * i) / 4;
      m.box(rx - 0.1, rx + 0.1, -0.78, 0.78, zFrame, zBoard + 0.02, dim(MAT.black, 1.15), 0.22);
    }
    const tankLen = Math.min(2.6, (smokeBack - fbFront) * 0.35);
    if (tankLen > 0.8) {
      const tankZ = Math.max(zFrame + 0.18, zBoard - 0.28);
      for (const s of [-1, 1]) {
        m.lathe("x", [0, s * (hw - 0.58), tankZ], [[smokeBack - 0.5 - tankLen, 0.22], [smokeBack - 0.5, 0.22]], MAT.frame, 12, MAT.frame, MAT.frame, 0.3);
      }
    }
    // Smokestack
    const stackX = (smokeFront + smokeBack) / 2;
    const crown = zBoiler + boilerR;
    if (steam.chimneyStyle === "GIESL") {
      m.box(stackX - 0.44, stackX + 0.44, -0.13, 0.13, crown - 0.1, crown + 0.49, MAT.black);
      m.box(stackX - 0.68, stackX + 0.68, -0.14, 0.14, crown + 0.49, crown + 0.61, MAT.frame);
    } else {
      m.lathe("z", [stackX, 0, 0], [[crown - 0.12, 0.24], [crown + 0.65, 0.2], [crown + 0.78, 0.27]], MAT.black, 16, null, MAT.coal, 0.25);
    }
    if (steam.feedwaterHeater === "MIXING") {
      m.box(stackX + 0.32, smokeFront + 0.04, -0.65, 0.65, crown - 0.23, crown + 0.35, MAT.frame);
    }
    if (steam.domeCover) m.box(cabFront, smokeBack, -0.44, 0.44, crown - 0.18, crown + 0.5, body);
    if (steam.frostProtection) {
      m.pair(smokeBack - 0.1, smokeBack + 0.54, boilerR, hw - 0.1, zBoard, zBoiler + 0.18, body);
      m.pair(cabFront, smokeBack, hw - 0.36, hw - 0.08, zBoard, zBoard + 0.34, body);
    }
    if (steam.streamlined) {
      const fairing = camberedProfile(zFrame, H - 0.27, 0.25, hw);
      m.loft([{ x: cabFront, pts: fairing }, { x: smokeBack, pts: fairing },
        { x: smokeFront + 0.46, pts: fairing.map(([y, z]): P2 => [y * 0.77, z * 0.83]) }], () => body);
      m.pair(cabBack, smokeBack, hw, hw + 0.02, zBoard, zBoard + 0.08, stripe ?? MAT.trim);
    }
    // Domes
    const domes = steam.domeCover || steam.streamlined ? 0 : steam.domes ?? 2;
    for (let i = 0; i < domes; i++) {
      const dx = smokeBack - ((smokeBack - cabFront) * (i + 1)) / (domes + 1);
      m.lathe("z", [dx, 0, 0], [[zBoiler + boilerR - 0.16, 0.38], [zBoiler + boilerR + 0.34, 0.36], [zBoiler + boilerR + 0.48, 0.18]], body, 16, null, body, 0.45);
    }
    // Handrails
    for (const s of [-1, 1]) {
      m.rod([cabFront, s * (boilerR + 0.08), zBoiler + 0.22], [smokeFront, s * (boilerR + 0.08), zBoiler + 0.22], 0.025, MAT.steel, 0.8);
    }
    // Wind deflectors
    if (steam.windDeflectors === "WAGNER") {
      m.pair(smokeBack - 0.45, smokeFront + 0.25, hw - 0.06, hw + 0.01, zFrame + 0.15, zBoiler + boilerR * 0.92, MAT.black, 0.2);
    } else if (steam.windDeflectors === "WITTE") {
      const lift = steam.highDeflectors ? 0.26 : 0;
      m.pair(smokeBack - 0.15, smokeFront + 0.15, hw - 0.1, hw - 0.03, zBoiler - 0.2 + lift, zBoiler + boilerR * 0.9 + lift, MAT.black, 0.2);
    }
    // Side water tanks & coal bunker for tank locos
    if (isTank) {
      const end = smokeBack - 0.3;
      const cut = (end - cabFront) * (steam.waterTankCutout === "LONG" ? 0.45 : steam.waterTankCutout === "SHORT" ? 0.2 : 0);
      m.pair(cabFront, end - cut, hw - 0.55, hw - 0.03, zFrame + 0.1, zBoiler + 0.05, body, 0.35);
      if (cut) m.pair(end - cut, end, hw - 0.55, hw - 0.03, zBoard + 0.34, zBoiler + 0.05, body, 0.35);
      m.box(-xBody + 0.2, cabBack, -hw + 0.05, hw - 0.05, zFrame + 0.1, zBoiler + 0.45, body, 0.35);
      m.box(-xBody + 0.3, cabBack - 0.1, -hw + 0.2, hw - 0.2, zBoiler + 0.42, zBoiler + 0.72, MAT.coal, 0.05);
    }
    // Cab
    const cabTopZ = Math.min(H - 0.28, zBoiler + boilerR + 0.55);
    m.loft([{ x: cabBack, pts: camberedProfile(zFrame + 0.05, cabTopZ, 0.28, hw - 0.02) }, { x: cabFront, pts: camberedProfile(zFrame + 0.05, cabTopZ, 0.28, hw - 0.02) }], (i) => (i >= 2 && i < 2 + ROOF_N ? roof : body));
    m.loft([{ x: cabBack - 0.25, pts: camberedProfile(cabTopZ - 0.02, cabTopZ + 0.08, 0.3, hw + 0.05) }, { x: cabFront + 0.15, pts: camberedProfile(cabTopZ - 0.02, cabTopZ + 0.08, 0.3, hw + 0.05) }], () => roof);
    const middle = (cabFront + cabBack) / 2;
    for (const x of [cabBack, middle]) {
      addSideWindow(m, x + 0.15, x + cabW / 2 - 0.15, hw - 0.02, zBoiler + 0.15, cabTopZ - 0.25, dim(body, 0.7));
    }
    if (stripe) m.pair(cabBack + 0.04, cabFront - 0.04, hw - 0.01, hw + 0.02, zFrame + 0.55, zFrame + 0.7, stripe, 0.45);
    // Tender
    if (!isTank) {
      const tFront = locoBack - 0.55;
      const tBack = -xBody;
      const tTop = zBoiler + boilerR * 0.78;
      m.box(tBack, tFront, -hw + 0.2, hw - 0.2, 1.01, zFrame + 0.08, chassis, 0.22);
      m.box(tFront, locoBack, -0.35, 0.35, 0.85, 1.05, MAT.black, 0.2);
      const span = tFront - tBack;
      const isTub = steam.tenderStyle === "TUB";
      const top = isTub ? tTop - 0.48 : tTop;
      const side = hw - 0.08;
      if (isTub) {
        const profile: P2[] = [[-side, top], [side, top]];
        for (let j = 0; j <= 12; j++) {
          const a = j * Math.PI / 12;
          profile.push([side * Math.cos(a), top - 0.56 - (top - zFrame - 0.6) * Math.sin(a)]);
        }
        m.loft([{ x: tBack, pts: profile }, { x: tFront, pts: profile }], () => body);
      } else {
        m.box(tBack, tFront, -side, side, zFrame + 0.08, top, body, 0.35);
      }
      if (stripe) m.pair(tBack, tFront, side, side + 0.02, top - 0.25, top - 0.19, stripe);
      const bunker = tFront - span * (isTub ? 0.43 : 0.76);
      if (steam.fuel === "OIL") {
        m.box(bunker, tFront - 0.15, -side + 0.1, side - 0.1, top, top + 0.47, body);
        m.lathe("z", [tFront - 0.8, 0, 0], [[top + 0.46, 0.26], [top + 0.56, 0.26]], MAT.frame, 12, null, MAT.black);
      } else {
        if (isTub) m.box(bunker, tFront, -side, side, top, tTop, body);
        m.box(bunker + 0.1, tFront - 0.15, -side + 0.14, side - 0.14, tTop, tTop + 0.25, MAT.coal, 0.05);
      }
      if (steam.tenderCab) {
        const rear = tFront - span * 0.77, front = tFront - span * 0.53;
        const w = hw - 0.03;
        m.box(rear, front, -w, w, zFrame + 0.1, cabTopZ, body);
        m.box(rear - 0.12, front + 0.12, -hw, hw, cabTopZ, cabTopZ + 0.14, roof);
        addSideWindow(m, rear + 0.22, front - 0.22, w, cabTopZ - 0.97, cabTopZ - 0.17);
        for (const x of [rear, front]) {
          m.pair(x - 0.02, x + 0.02, 0.58, w - 0.16, cabTopZ - 0.8, cabTopZ - 0.17, MAT.glass);
        }
        m.pair(rear + 0.08, rear + 0.12, w, w + 0.04, zFrame + 0.26, cabTopZ - 1.12, MAT.steel);
      }
      if (steam.tenderFrame === "RIGID") {
        m.pair(tBack + 0.12, tFront - 0.12, 0.92, hw - 0.16, 0.87, 1.24, chassis);
      } else {
        const tMid = (tBack + tFront) / 2;
        addBogieFrame(m, tMid + 0.35 * gScale, tFront - 0.35 * gScale, hw, chassis, gaugeHalf, gScale);
        addBogieFrame(m, tBack + 0.35 * gScale, tMid - 0.35 * gScale, hw, chassis, gaugeHalf, gScale);
      }
    }
    // Wheels + cylinders + coupling/connecting rods
    const driven: Array<{ x: number; r: number }> = [];
    for (const wh of wheels) {
      const wx = mapX(wh.pos);
      const wr = (wh.diameterMm / 1000) / 2;
      addAxle(m, wx, wr, wheelCol, Boolean(wh.spokes), gaugeHalf, gScale);
      if (wh.driven && steam.boxpok) {
        for (let k = 0; k < 10; k++) {
          const a = k * Math.PI / 5;
          for (const sign of [-1, 1]) {
            const y = sign * (gaugeHalf + 0.098 * gScale);
            m.lathe("y", [wx + Math.cos(a) * wr * 0.55, 0, wr + Math.sin(a) * wr * 0.55],
              [[y, wr * 0.14], [y + sign * 0.008 * gScale, wr * 0.14]], MAT.black, 10, null, MAT.black);
          }
        }
      }
      if (wh.driven) driven.push({ x: wx, r: wr });
    }
    if (driven.length >= 2) {
      const minX = Math.min(...driven.map((d) => d.x));
      const maxX = Math.max(...driven.map((d) => d.x));
      const rAvg = driven[0].r;
      const yRod = gaugeHalf + 0.2 * gScale;
      const zRod = rAvg * 0.7;
      const cylY = gScale >= 0.95 ? hw - 0.28 : hw - 0.22 * gScale;
      for (const s of [-1, 1]) {
        m.lathe("x", [0, s * cylY, rAvg * 0.72], [[xBody - 2.1 * gScale, 0.36 * gScale], [xBody - 0.85 * gScale, 0.36 * gScale]], MAT.black, 14, MAT.black, MAT.black, 0.22);
        m.rod([minX, s * yRod, zRod], [maxX, s * yRod, zRod], 0.055 * gScale, MAT.steel, 0.82);
        const main = driven[Math.floor(driven.length / 2)];
        m.rod([main.x, s * (yRod + 0.06 * gScale), zRod], [xBody - 2.1 * gScale, s * cylY, rAvg * 0.72], 0.05 * gScale, MAT.steel, 0.82);
      }
    }
    // 3-point warm headlamps at front
    const sLampY = Math.min(0.88, hw * 0.58);
    for (const y of [-sLampY, sLampY]) m.lathe("x", [0, y, zFrame + 0.3 * gScale], [[xBody - 0.2 * gScale, 0.16 * gScale], [xBody + 0.06 * gScale, 0.16 * gScale]], MAT.lamp, 10, MAT.black, MAT.lamp, 0.9);
    m.lathe("x", [0, 0, zBoiler + boilerR * 0.85], [[smokeFront - 0.15 * gScale, 0.14 * gScale], [smokeFront + 0.14 * gScale, 0.14 * gScale]], MAT.lamp, 10, MAT.black, MAT.lamp, 0.9);
    addBuffers(m, xBody, hw, chassis, 1.05 * gScale, bufferLen, isNarrow, gScale);
  } else if (app.bodyStyle === "CENTER_CAB" || app.bodyStyle === "SHUNTER" || app.bodyStyle === "CROCODILE") {
    const isShunter = app.bodyStyle === "SHUNTER";
    const isCroc = app.bodyStyle === "CROCODILE";
    const endInset = Math.min(0.25, bodyLen * 0.05);
    const cabFront = app.cabLayout
      ? mapX(0.06)
      : isShunter
        ? mapX(L < 6.0 ? 0.56 : 0.62)
        : isCroc
          ? mapX(0.30)
          : mapX(0.35);
    const cabBack = app.cabLayout ? mapX(0.21) : isShunter ? -xBody + endInset : isCroc ? mapX(0.70) : mapX(0.57);
    const zFrame = zFrameBase(1.25);
    const cabRoofRise = Math.min(0.32, Math.max(0.10, (H - zFrame) * 0.11));
    const hCab = H - cabRoofRise;
    const hHood =
      gScale >= 0.95
        ? isCroc ? 2.45 : isShunter ? 2.55 : 2.75
        : zFrame + (hCab - zFrame) * (isCroc ? 0.45 : isShunter ? 0.50 : 0.56);
    const hoodHW = hw * 0.76;
    const frameBot = Math.max(0.3, zFrame - 0.33 * gScale);

    m.box(-xBody, xBody, -hw + 0.06 * gScale, hw - 0.06 * gScale, frameBot, zFrame, chassis, 0.22);
    // Hoods
    const hoodRise = Math.min(0.16, Math.max(0.06, (hHood - zFrame) * 0.12));
    const hoodInset = Math.min(0.15, bodyLen * 0.04);
    m.loft([{ x: cabFront, pts: camberedProfile(zFrame, hHood, hoodRise, hoodHW) }, { x: xBody - hoodInset, pts: camberedProfile(zFrame, isCroc ? hHood - 0.45 * gScale : hHood, hoodRise, hoodHW) }], (i) => (i >= 2 && i < 2 + ROOF_N ? dim(body, 0.9) : body));
    if (!isShunter) {
      m.loft([{ x: -xBody + hoodInset, pts: camberedProfile(zFrame, isCroc ? hHood - 0.45 * gScale : hHood, hoodRise, hoodHW) }, { x: cabBack, pts: camberedProfile(zFrame, hHood, hoodRise, hoodHW) }], (i) => (i >= 2 && i < 2 + ROOF_N ? dim(body, 0.9) : body));
    }
    // Louvres
    const lPad = Math.min(0.32, (hHood - zFrame) * 0.18);
    if (hHood - zFrame > lPad * 2 + 0.12) {
      for (const sp of app.louvres ?? []) {
        addSideLouvre(m, mapX(sp[1]), mapX(sp[0]), hoodHW, zFrame + lPad, hHood - lPad, body);
      }
    }
    // Raised cab
    const cabSpan = Math.abs(cabFront - cabBack);
    const winPadX = Math.min(0.35, cabSpan * 0.16);
    const winZ0 = hHood + Math.min(0.18, (hCab - hHood) * 0.16);
    const winZ1 = hCab - Math.min(0.28, (hCab - hHood) * 0.18);
    m.loft([{ x: cabBack, pts: camberedProfile(zFrame, hCab, cabRoofRise, hw) }, { x: cabFront, pts: camberedProfile(zFrame, hCab, cabRoofRise, hw) }], (i) => (i >= 2 && i < 2 + ROOF_N ? roof : body));
    if (cabSpan - winPadX * 2 > 0.1 && winZ1 - winZ0 > 0.1) {
      addSideWindow(m, cabBack + winPadX, cabFront - winPadX, hw, winZ0, winZ1, MAT.trim);
    }
    if (app.cabLayout === "BOTH_ENDS") {
      const rear = mapX(0.94), front = mapX(0.79);
      m.loft([{ x: rear, pts: camberedProfile(zFrame, hCab, cabRoofRise, hw) }, { x: front, pts: camberedProfile(zFrame, hCab, cabRoofRise, hw) }], i => i >= 2 && i < 2 + ROOF_N ? roof : body);
      addSideWindow(m, rear + winPadX, front - winPadX, hw, winZ0, winZ1);
      m.pair(rear - 0.04, rear + 0.04, 0.2 * gScale, Math.min(0.9, hw * 0.65), winZ0, winZ1, MAT.glass);
    }
    // Front/rear cab windows
    const fwY = hw * 0.38;
    const fwHW = hw * 0.22;
    if (winZ1 - winZ0 > 0.1) {
      for (const y of [-fwY, fwY]) {
        m.box(cabFront - 0.04, cabFront + 0.06, y - fwHW, y + fwHW, winZ0, winZ1, MAT.glass, 0.92);
        m.box(cabBack - 0.06, cabBack + 0.04, y - fwHW, y + fwHW, winZ0, winZ1, MAT.glass, 0.92);
      }
    }
    if (stripe) m.pair(-xBody + hoodInset, xBody - hoodInset, hoodHW + 0.01, hw + 0.02, zFrame + 0.16 * gScale, zFrame + 0.32 * gScale, stripe, 0.4);
    for (const bg of app.bogies ?? []) addBogieFrame(m, mapX(bg[1]), mapX(bg[0]), hw, chassis, gaugeHalf, gScale);
    const driven: Array<{ x: number; r: number }> = [];
    for (const wh of wheels) {
      const wx = mapX(wh.pos);
      const wr = (wh.diameterMm / 1000) / 2;
      addAxle(m, wx, wr, wheelCol, Boolean(wh.spokes), gaugeHalf, gScale);
      if (wh.driven) driven.push({ x: wx, r: wr });
    }
    if (driven.length >= 2) {
      const groups: Array<Array<{ x: number; r: number }>> = [[]];
      for (const d of driven) {
        const cur = groups[groups.length - 1];
        if (cur.length === 0 || Math.abs(d.x - cur[cur.length - 1].x) < 4.5) cur.push(d);
        else groups.push([d]);
      }
      for (const g of groups) {
        if (g.length < 2) continue;
        const minX = Math.min(...g.map((v) => v.x));
        const maxX = Math.max(...g.map((v) => v.x));
        for (const s of [-1, 1]) m.rod([minX, s * (gaugeHalf + 0.19 * gScale), g[0].r * 0.68], [maxX, s * (gaugeHalf + 0.19 * gScale), g[0].r * 0.68], 0.05 * gScale, MAT.steel, 0.8);
      }
    }
    const pantos = app.pantographs ?? [];
    pantos.forEach((p, idx) => addPantograph3D(m, mapX(p), hCab + cabRoofRise, app.pantographStyles?.[idx] ?? app.pantographStyle ?? "DIAMOND", idx === pantos.length - 1, app.collectorWidths?.[idx], gScale));
    const lampY = Math.min(0.82, hw * 0.58);
    const lampR = 0.14 * gScale;
    for (const s of [-1, 1]) {
      for (const y of [-lampY, lampY]) m.lathe("x", [0, y, zFrame + 0.25 * gScale], [[s * (xBody - 0.12 * gScale), lampR], [s * (xBody + 0.04 * gScale), lampR]], MAT.lamp, 10, MAT.black, MAT.lamp, 0.9);
    }
    addBuffers(m, xBody, hw, chassis, Math.min(1.05 * gScale, zFrame - 0.08 * gScale), bufferLen, isNarrow, gScale);
  } else if (app.bodyStyle === "FREIGHT") {
    const sub = visual.freightSubtype;
    const zFrame =
      sub === "FLAT"
        ? gScale >= 0.95 ? 1.15 : Math.max(maxWheelDia + 0.06, Math.min(H * 0.85, 1.15 * gScale))
        : zFrameBase(1.15);
    const frameBot = Math.max(maxWheelDia * 0.55, zFrame - 0.27 * gScale);
    m.box(-xBody, xBody, -hw + 0.08 * gScale, hw - 0.08 * gScale, frameBot, zFrame, chassis, 0.22);
    if (sub === "TANK") {
      const rTank = Math.min(hw - 0.08 * gScale, (H - zFrame - 0.35 * gScale) / 2);
      const zc = zFrame + rTank + 0.1 * gScale;
      const hxT = xBody - Math.min(0.65, bodyLen * 0.10);
      m.lathe("x", [0, 0, zc], [[-hxT - 0.35 * gScale, rTank * 0.5], [-hxT, rTank], [hxT, rTank], [hxT + 0.35 * gScale, rTank * 0.5]], body, 24, body, body, 0.45);
      if (visual.isPressureGasTank) {
        const shieldHX = hxT * 0.78;
        m.box(-shieldHX, shieldHX, -rTank * 0.65, rTank * 0.65, zc + rTank - 0.05 * gScale, zc + rTank + 0.16 * gScale, MAT.frame, 0.3);
        m.lathe("x", [0, 0, zc], [[-hxT + 0.15 * gScale, rTank + 0.03 * gScale], [hxT - 0.15 * gScale, rTank + 0.03 * gScale]], parseHex("#ea580c"), 24, null, null, 0.4);
      } else {
        m.lathe("z", [0, 0, 0], [[zc + rTank - 0.12 * gScale, 0.52 * gScale], [zc + rTank + 0.45 * gScale, 0.48 * gScale]], dim(body, 0.86), 16, null, MAT.steel, 0.4);
        m.box(-hxT + 0.8 * gScale, hxT - 0.8 * gScale, -0.35 * gScale, 0.35 * gScale, zc + rTank - 0.04 * gScale, zc + rTank + 0.08 * gScale, MAT.frame, 0.3);
      }
    } else if (sub === "HOPPER") {
      const hIn = Math.min(0.4, bodyLen * 0.08);
      m.loft(
        [
          { x: -xBody + hIn, pts: [[-hw * 0.55, zFrame - 0.35 * gScale], [hw * 0.55, zFrame - 0.35 * gScale], [hw, H - 0.15 * gScale], [-hw, H - 0.15 * gScale]] },
          { x: xBody - hIn, pts: [[-hw * 0.55, zFrame - 0.35 * gScale], [hw * 0.55, zFrame - 0.35 * gScale], [hw, H - 0.15 * gScale], [-hw, H - 0.15 * gScale]] },
        ],
        () => body
      );
    } else if (sub === "OPEN") {
      const endIn = Math.min(0.2, bodyLen * 0.05);
      const topZ = gScale >= 0.95 ? zFrame + 1.65 : Math.max(zFrame + 0.45 * gScale, H);
      m.box(-xBody + endIn, xBody - endIn, -hw, hw, zFrame, topZ, body, 0.2);
      m.box(-xBody + endIn * 2, xBody - endIn * 2, -hw + 0.2 * gScale, hw - 0.2 * gScale, topZ - 0.08 * gScale, topZ + 0.32 * gScale, MAT.coal, 0.05);
      const ribs = Math.max(2, Math.min(5, Math.round(bodyLen / (1.8 * gScale))));
      for (let i = 1; i <= ribs; i++) {
        const rx = -xBody + (bodyLen * i) / (ribs + 1);
        m.pair(rx - 0.08 * gScale, rx + 0.08 * gScale, hw - 0.02 * gScale, hw + 0.05 * gScale, zFrame, topZ, dim(body, 0.68), 0.22);
      }
    } else if (sub === "FLAT") {
      const deckH = 0.16 * gScale;
      m.box(-xBody + 0.1 * gScale, xBody - 0.1 * gScale, -hw, hw, zFrame, zFrame + deckH, MAT.wood, 0.12);
      if (visual.hasStakes) {
        const stakeH = Math.min(1.4, Math.max(0.42, 1.25 * gScale));
        const stakeMargin = Math.min(0.55, bodyLen * 0.12);
        const stakeCount = Math.max(2, Math.min(6, Math.round(bodyLen / (2.0 * gScale))));
        const stakeHalf = 0.055 * gScale;
        for (let i = 0; i <= stakeCount; i++) {
          const sx = -xBody + stakeMargin + ((bodyLen - stakeMargin * 2) * i) / stakeCount;
          m.pair(sx - stakeHalf, sx + stakeHalf, hw - 0.06 * gScale, hw + 0.05 * gScale, zFrame, zFrame + stakeH, MAT.frame, 0.3);
        }
      }
    } else if (sub === "CONTAINER") {
      const cw = (bodyLen - 1.0 * gScale) / 2;
      m.box(0.25 * gScale, 0.25 * gScale + cw, -hw + 0.12 * gScale, hw - 0.12 * gScale, zFrame, H - 0.1 * gScale, body, 0.28);
      m.box(-0.25 * gScale - cw, -0.25 * gScale, -hw + 0.12 * gScale, hw - 0.12 * gScale, zFrame, H - 0.1 * gScale, parseHex("#9a3412"), 0.28);
    } else {
      const topZ = H - 0.45 * gScale;
      const rise = 0.42 * gScale;
      const endIn = Math.min(0.15, bodyLen * 0.04);
      m.loft([{ x: -xBody + endIn, pts: camberedProfile(zFrame, topZ, rise, hw) }, { x: xBody - endIn, pts: camberedProfile(zFrame, topZ, rise, hw) }], (i) => (i >= 2 && i < 2 + ROOF_N ? roof : body));
      const ribs = sub === "SLIDING" ? 2 : 6;
      for (let i = 1; i < ribs; i++) {
        const rx = -xBody + (bodyLen * i) / ribs;
        m.pair(rx - 0.06 * gScale, rx + 0.06 * gScale, hw - 0.02 * gScale, hw + 0.045 * gScale, zFrame, topZ, dim(body, 0.65), 0.22);
      }
    }
    for (const bg of app.bogies ?? []) addBogieFrame(m, mapX(bg[1]), mapX(bg[0]), hw, chassis, gaugeHalf, gScale);
    for (const wh of wheels) addAxle(m, mapX(wh.pos), (wh.diameterMm / 1000) / 2, wheelCol, Boolean(wh.spokes), gaugeHalf, gScale);
    addBuffers(m, xBody, hw, chassis, Math.min(1.05 * gScale, zFrame - 0.06 * gScale), bufferLen, isNarrow, gScale);
  } else {
    // BOX, SLOPE, MODERN, RAILBUS, STREAMLINED, COACH
    const style = app.bodyStyle;
    const isCoachControl = style === "COACH" && visual.isControlTrailer;
    const isCoachRailcar = style === "COACH" && visual.isRailcar && !visual.isControlTrailer;
    const doubleDeck = (style === "COACH" || style === "STREAMLINED") && isDoubleDeck(visual);
    const zBot = zFrameBase(1.08);
    const zTop = H - 0.48 * gScale;
    const rise = (style === "COACH" ? 0.52 : 0.46) * gScale;
    const slope =
      style === "COACH"
        ? 0.18
        : style === "STREAMLINED"
          ? Math.min(bodyLen * 0.14, 5.2, Math.max(1.2, (app.frontSlope ?? 0.08) * bodyLen))
          : Math.max(0.2, (app.frontSlope ?? 0.06) * bodyLen);
    const frontSlope = isCoachControl ? (doubleDeck ? 1.1 : 0.65) : slope;
    const rearSlope = isCoachControl ? 0.18 : slope;
    const full = camberedProfile(zBot, zTop, rise, hw);
    const beltZ = zBot + (zTop - zBot) * 0.42;
    const nose = full.map(([y, z]) => [y * 0.92, Math.min(z, beltZ)] as P2);

    const wallCol = (i: number, k: number): RGB => {
      if (i >= 2 && i < 2 + ROOF_N) return k === 1 ? roof : body;
      return body;
    };
    m.loft([{ x: -xBody, pts: nose }, { x: -xBody + rearSlope, pts: full }, { x: xBody - frontSlope, pts: full }, { x: xBody, pts: nose }], wallCol);

    // Secondary two-tone upper panel / stripe
    if (secondary) {
      const splitZ = zBot + (zTop - zBot) * (app.splitHeight ?? 0.38);
      if (style === "STREAMLINED" || (liv.body.toLowerCase().startsWith("#d") && !liv.secondary?.toLowerCase().startsWith("#d"))) {
        m.pair(-xBody + rearSlope * 0.5, xBody - frontSlope * 0.5, hw - 0.01, hw + 0.02, splitZ - 0.15, splitZ + 0.15, secondary, 0.38);
      } else {
        m.pair(-xBody + rearSlope, xBody - frontSlope, hw - 0.01, hw + 0.018, splitZ, zTop - 0.02, secondary, 0.32);
      }
    }
    if (stripe) {
      const sz = app.splitHeight ? zBot + (zTop - zBot) * app.splitHeight : zBot + (zTop - zBot) * 0.36;
      m.pair(-xBody + rearSlope * 0.5, xBody - frontSlope * 0.5, hw - 0.005, hw + 0.024, sz - 0.1, sz + 0.1, stripe, 0.45);
    }
    // Underbody frame & equipment tank
    m.box(-xBody + 0.25, xBody - 0.25, -hw + 0.12, hw - 0.12, 0.72, zBot + 0.04, chassis, 0.22);
    const tankHalf = bodyLen * 0.16;
    if (!app.articulated) m.box(-tankHalf, tankHalf, -hw + 0.35, hw - 0.35, 0.42, zBot, dim(chassis, 0.8), 0.2);

    // Front/rear windshields
    if (isCoachControl) {
      const at = (t: number, y: number, out: number): P3 => [
        xBody - frontSlope * t + out,
        y,
        beltZ + (zTop + rise * 0.75 - beltZ) * t,
      ];
      for (const [y0, y1] of [[-hw * 0.72, -0.06], [0.06, hw * 0.72]] as Array<[number, number]>) {
        m.face([at(0.1, y0, 0.05), at(0.1, y1, 0.05), at(0.66, y1, 0.05), at(0.66, y0, 0.05)], MAT.glass, [0, 0, zBot + 1], 0.94);
      }
      for (const y of [-hw * 0.62, hw * 0.62]) {
        m.lathe("x", [0, y, zBot + 0.52], [[xBody - 0.08, 0.15], [xBody + 0.06, 0.15]], MAT.lamp, 10, null, MAT.lamp, 0.9);
      }
      m.box(-xBody, -xBody - 0.25, -0.58, 0.58, zBot + 0.1, zTop - 0.1, MAT.bellows, 0.12);
    } else if (style !== "COACH" || isCoachRailcar) {
      for (const s of [-1, 1]) {
        const at = (t: number, y: number, out: number): P3 => [
          s * (xBody - slope * t + out),
          y,
          beltZ + (zTop + rise * 0.75 - beltZ) * t,
        ];
        const panes: Array<[number, number]> =
          style === "STREAMLINED" || style === "RAILBUS" ? [[-hw * 0.68, hw * 0.68]] : [[-hw * 0.72, -0.06], [0.06, hw * 0.72]];
        for (const [y0, y1] of panes) {
          m.face([at(0.1, y0, 0.05), at(0.1, y1, 0.05), at(0.66, y1, 0.05), at(0.66, y0, 0.05)], MAT.glass, [0, 0, zBot + 1], 0.94);
        }
        // Headlamps & taillights
        for (const y of [-hw * 0.62, hw * 0.62]) {
          m.lathe("x", [0, y, zBot + 0.52], [[s * (xBody - 0.08), 0.15], [s * (xBody + 0.06), 0.15]], s > 0 ? MAT.lamp : MAT.tail, 10, null, s > 0 ? MAT.lamp : MAT.tail, 0.9);
        }
      }
    } else {
      for (const s of [-1, 1]) {
        m.box(s * xBody, s * (xBody + 0.25), -0.58, 0.58, zBot + 0.1, zTop - 0.1, MAT.bellows, 0.12);
      }
    }
    // Side windows & louvres
    const winZ0 = zBot + (zTop - zBot) * 0.44;
    const winZ1 = zBot + (zTop - zBot) * 0.82;
    for (const sp of app.louvres ?? []) {
      addSideLouvre(m, mapX(sp[1]), mapX(sp[0]), hw, winZ0 - 0.06, winZ1 + 0.06, body);
    }
    const safeMinX = style === "STREAMLINED" ? -xBody + slope + 0.4 : -Infinity;
    const safeMaxX = style === "STREAMLINED" ? xBody - slope - 0.4 : isCoachControl ? xBody - frontSlope - 0.4 : Infinity;
    const addWinRow3D = (xa: number, xb: number, wz0: number, wz1: number): void => {
      const spanLen = xb - xa;
      if (spanLen > 3.2) {
        const count = Math.max(3, Math.floor(spanLen / 1.9));
        const gap = 0.36;
        const wLen = (spanLen - gap * (count - 1)) / count;
        for (let i = 0; i < count; i++) {
          const sx0 = xa + i * (wLen + gap);
          addSideWindow(m, sx0, sx0 + wLen, hw, wz0, wz1);
        }
      } else {
        addSideWindow(m, xa, xb, hw, wz0, wz1);
      }
    };
    for (const sp of app.windows ?? []) {
      const xa = Math.max(safeMinX, mapX(sp[1]));
      const xb = Math.min(safeMaxX, mapX(sp[0]));
      if (xb - xa < 0.3) continue;
      if (doubleDeck) {
        const bodyH3 = zTop - zBot;
        addWinRow3D(xa, xb, zBot + bodyH3 * 0.14, zBot + bodyH3 * 0.42);
        addWinRow3D(xa, xb, zBot + bodyH3 * 0.56, zBot + bodyH3 * 0.86);
      } else {
        addWinRow3D(xa, xb, winZ0, winZ1);
      }
    }
    // Bogies & wheels
    for (const bg of app.bogies ?? []) addBogieFrame(m, mapX(bg[1]), mapX(bg[0]), hw, chassis, gaugeHalf, gScale);
    const drivenBox3D: Array<{ x: number; r: number }> = [];
    for (const wh of wheels) {
      const wx = mapX(wh.pos);
      const wr = (wh.diameterMm / 1000) / 2;
      addAxle(m, wx, wr, wheelCol, Boolean(wh.spokes), gaugeHalf, gScale);
      if (wh.driven) drivenBox3D.push({ x: wx, r: wr });
    }
    if (drivenBox3D.length >= 2) {
      const groups: Array<Array<{ x: number; r: number }>> = [[]];
      for (const d of drivenBox3D) {
        const cur = groups[groups.length - 1];
        if (cur.length === 0 || Math.abs(d.x - cur[cur.length - 1].x) < 4.5) cur.push(d);
        else groups.push([d]);
      }
      for (const g of groups) {
        if (g.length < 2) continue;
        const minX = Math.min(...g.map((v) => v.x));
        const maxX = Math.max(...g.map((v) => v.x));
        for (const s of [-1, 1]) m.rod([minX, s * (gaugeHalf + 0.19 * gScale), g[0].r * 0.68], [maxX, s * (gaugeHalf + 0.19 * gScale), g[0].r * 0.68], 0.05 * gScale, MAT.steel, 0.8);
      }
    }
    for (const pos of visual.joints ?? (app.articulated ? [0.5] : [])) {
      m.box(mapX(pos) - 0.2, mapX(pos) + 0.2, -hw - 0.06, hw + 0.06, zBot, zTop + rise + 0.02, MAT.frame);
    }
    if (app.roofAC) {
      m.box(mapX(0.195), mapX(0.14), -0.75, 0.75, zTop + rise - 0.16, zTop + rise + 0.31, roof);
    }
    const { fans, hoods } = roofFittings(app);
    const roofZ = zTop + rise;
    for (const p of fans) {
      const r = app.roofFans === "LARGE" ? 0.98 : 0.64;
      m.lathe("z", [mapX(p), 0, 0], [[roofZ - 0.2, r], [roofZ + 0.12, r]], MAT.frame, 24, null, MAT.black);
      for (let j = -3; j <= 3; j++) {
        const dx = j * r / 4, w = Math.sqrt(r * r - dx * dx);
        m.box(mapX(p) + dx - 0.025, mapX(p) + dx + 0.025, -w, w, roofZ + 0.12, roofZ + 0.15, MAT.frame);
      }
    }
    if (app.exhaustHoods === "TURBINE") {
      m.box(mapX(0.71), mapX(0.57), -0.63, 0.63, roofZ - 0.19, roofZ + 0.61, roof);
      m.box(mapX(0.69), mapX(0.59), -0.54, 0.54, roofZ + 0.61, roofZ + 0.64, MAT.black);
    }
    hoods.forEach((p, i) => {
      const x = mapX(p), y = (i ? 1 : -1) * hw * 0.37;
      m.box(x - 0.38, x + 0.38, y - 0.22, y + 0.22, roofZ - 0.12, roofZ + 0.42, roof);
      m.box(x - 0.32, x + 0.32, y - 0.18, y + 0.18, roofZ + 0.42, roofZ + 0.45, MAT.black);
    });
    // Pantographs (raise rear pantograph on 2-panto locos)
    const pantos = app.pantographs ?? [];
    pantos.forEach((p, idx) => {
      addPantograph3D(m, mapX(p), zTop + rise, app.pantographStyles?.[idx] ?? app.pantographStyle ?? "SINGLE_ARM", idx === pantos.length - 1, app.collectorWidths?.[idx], gScale);
    });
    if (style !== "STREAMLINED") {
      addBuffers(m, xBody, hw, chassis, Math.min(1.05 * gScale, zBot - 0.03 * gScale), bufferLen, isNarrow, gScale);
    }
  }

  return { mesh: m, length: L, height: H, width: hw * 2 };
}

/** Coupled vehicles on one track, first vehicle in front (+X). */
export function buildTrainMesh(visuals: ResolvedVehicleVisual[]): { mesh: MeshBuilder; length: number; height: number; width: number } {
  const m = new MeshBuilder();
  const vehicles = visuals.map((v) => buildVehicleMesh(v, { track: false }));
  const length = vehicles.reduce((sum, v) => sum + v.length, 0);
  const height = Math.max(0.9, ...vehicles.map((v) => v.height));
  const width = Math.max(0.9, ...vehicles.map((v) => v.width));
  const first = visuals[0];
  const gaugeM = Math.max(0.5, (first?.prototypeGaugeMm ?? 1435) / 1000);
  const gaugeHalf = Math.min(gaugeM / 2, (width / 2) * 0.72);
  const gScale = Math.max(0.42, Math.min(1.0, gaugeM / 1.435));
  addTrackPlinth(m, length, gaugeHalf, gScale);
  let front = length / 2;
  for (const v of vehicles) {
    m.append(v.mesh, front - v.length / 2);
    front -= v.length;
  }
  return { mesh: m, length, height, width };
}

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

function lookAtMatrix(eye: P3, center: P3, up: P3): Float32Array {
  let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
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
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[r] * b[c * 4] +
        a[4 + r] * b[c * 4 + 1] +
        a[8 + r] * b[c * 4 + 2] +
        a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNrm;
attribute vec3 aCol;
attribute float aSpec;
uniform mat4 uMvp;
varying vec3 vNrm;
varying vec3 vCol;
varying float vSpec;
varying vec3 vPos;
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
varying vec3 vNrm;
varying vec3 vCol;
varying float vSpec;
varying vec3 vPos;
void main() {
  vec3 N = normalize(gl_FrontFacing ? vNrm : -vNrm);
  vec3 L1 = normalize(vec3(0.65, -0.58, 0.85));
  vec3 L2 = normalize(vec3(-0.7, 0.65, 0.35));
  vec3 V = normalize(uEye - vPos);
  float d1 = max(dot(N, L1), 0.0);
  float d2 = max(dot(N, L2), 0.0);
  float hemi = 0.42 + 0.16 * N.z;
  vec3 H = normalize(L1 + V);
  float sp = pow(max(dot(N, H), 0.0), 28.0) * vSpec * 0.55;
  vec3 col = vCol * (hemi + 0.62 * d1 + 0.28 * d2) + vec3(sp);
  gl_FragColor = vec4(col, 1.0);
}
`;

export interface Vehicle3DLabels {
  autoRotate: string;
  resetView: string;
  dragHint: string;
  webglFallback: string;
}

export interface Vehicle3DHandle {
  destroy: () => void;
}

export function mountVehicle3D(
  container: HTMLElement,
  visual: ResolvedVehicleVisual | ResolvedVehicleVisual[],
  labels: Vehicle3DLabels
): Vehicle3DHandle {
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

  const isTrain = Array.isArray(visual);
  const { mesh, length, height, width } = isTrain ? buildTrainMesh(visual) : buildVehicleMesh(visual);
  const makeBuf = (arr: number[]): WebGLBuffer => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    return b;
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
  gl.clearColor(0.933, 0.949, 0.969, 1.0); // #eef2f7 studio backdrop

  // A train is shown from the side and standing still, far enough away that both ends are in view.
  const isLongView = isTrain || length >= 45;
  const defaultYaw = isTrain ? 1.35 : isLongView ? 1.15 : 0.62;
  const halfWidthPerDist = Math.tan((19 * Math.PI) / 180) * (Math.max(100, canvas.clientWidth) / Math.max(100, canvas.clientHeight));
  const trainPad = Math.max(0.9, Math.min(2, length * 0.22));
  const trainDist = (length / 2 + trainPad) * (Math.sin(defaultYaw) / halfWidthPerDist + Math.cos(defaultYaw));
  const defaultDist = isTrain
    ? Math.max(4.8, trainDist, height * 2.3)
    : Math.max(4.0, Math.max(length * 1.05, height * 2.3, width * 2.6));
  const minDist = Math.max(2.0, Math.min(defaultDist * 0.32, height * 3.5));
  const targetZ = Math.max(0.45, height * 0.45);
  const defaultPitch = isLongView ? 0.2 : 0.28;
  const maxDist = defaultDist * 2.4;
  let yaw = defaultYaw;
  let pitch = defaultPitch;
  let dist = defaultDist;
  let autoRotate = !isLongView;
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
    yaw = defaultYaw;
    pitch = defaultPitch;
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
    pitch = Math.max(0.12, Math.min(1.3, pitch + (e.clientY - lastY) * 0.0075));
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onPointerUp = () => {
    dragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    dist = Math.max(minDist, Math.min(maxDist, dist * (1 + e.deltaY * 0.001)));
  };

  btnAuto.addEventListener("click", onAutoClick);
  btnReset.addEventListener("click", onResetClick);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  let lastTs = performance.now();
  const render = (ts: number) => {
    if (destroyed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (autoRotate && !dragging) yaw += dt * 0.34;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(100, canvas.clientWidth);
    const h = Math.max(100, canvas.clientHeight);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const target: P3 = [0, 0, targetZ];
    const eye: P3 = [
      target[0] + dist * Math.cos(pitch) * Math.cos(yaw),
      target[1] + dist * Math.cos(pitch) * Math.sin(yaw),
      target[2] + dist * Math.sin(pitch),
    ];
    const proj = perspectiveMatrix((38 * Math.PI) / 180, w / h, 0.1, Math.max(200, maxDist + length));
    const view = lookAtMatrix(eye, target, [0, 0, 1]);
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
