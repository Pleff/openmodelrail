import type { TrackItemDoc } from "../../validate/src/validate.js";
import { resolvePlacedTrackGeometry } from "../../validate/src/validate.js";

export const DEFAULT_TOLERANCE_MM = 0.5;

export interface Pose2d {
  x: number;
  y: number;
  headingDeg: number;
}

export interface ChainStep {
  item: TrackItemDoc;
  entryPort: string;
  exitPort: string;
}

export interface ChainResult {
  poses: Array<{ id: string; pose: Pose2d }>;
  endPort: Pose2d;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  maxDiameterMm: number;
}

export function round6(n: number): number {
  const r = Math.round(n * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
}

function normDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function shortestAngleDiffDeg(a: number, b: number): number {
  const diff = Math.abs(normDeg(a) - normDeg(b));
  return diff > 180 ? 360 - diff : diff;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function buildStraightGeometry(lengthMm: number): TrackItemDoc["geometry"] {
  const len = round6(lengthMm);
  return {
    ports: [
      { id: "a", x: 0, y: 0, headingDeg: 180 },
      { id: "b", x: len, y: 0, headingDeg: 0 },
    ],
    paths: [
      {
        id: "p0",
        from: "a",
        to: "b",
        lengthMm: len,
        segments: [
          {
            type: "line",
            start: { x: 0, y: 0 },
            end: { x: len, y: 0 },
          },
        ],
      },
    ],
  };
}

/**
 * Canonical left-curving CCW arc starting at (0, 0) moving along +x.
 */
export function buildCurveGeometry(radiusMm: number, angleDeg: number): TrackItemDoc["geometry"] {
  const r = round6(radiusMm);
  const rad = degToRad(angleDeg);
  const bx = round6(radiusMm * Math.sin(rad));
  const by = round6(radiusMm * (1 - Math.cos(rad)));
  const len = round6(radiusMm * Math.abs(rad));
  return {
    ports: [
      { id: "a", x: 0, y: 0, headingDeg: 180 },
      { id: "b", x: bx, y: by, headingDeg: round6(normDeg(angleDeg)) },
    ],
    paths: [
      {
        id: "p0",
        from: "a",
        to: "b",
        lengthMm: len,
        segments: [
          {
            type: "arc",
            center: { x: 0, y: r },
            radiusMm: r,
            startDeg: -90,
            sweepDeg: round6(angleDeg),
          },
        ],
      },
    ],
  };
}

export function buildTurnoutGeometry(
  lengthMm: number,
  radiusMm: number,
  angleDeg: number,
  hand: "LEFT" | "RIGHT"
): TrackItemDoc["geometry"] {
  const len = round6(lengthMm);
  const r = round6(radiusMm);
  const sign = hand === "LEFT" ? 1 : -1;
  const rad = degToRad(angleDeg);
  const cx = round6(radiusMm * Math.sin(rad));
  const cy = round6(sign * radiusMm * (1 - Math.cos(rad)));
  const cHeading = round6(normDeg(sign * angleDeg));
  const arcLen = round6(radiusMm * Math.abs(rad));

  return {
    ports: [
      { id: "a", x: 0, y: 0, headingDeg: 180 },
      { id: "b", x: len, y: 0, headingDeg: 0 },
      { id: "c", x: cx, y: cy, headingDeg: cHeading },
    ],
    paths: [
      {
        id: "p0",
        from: "a",
        to: "b",
        lengthMm: len,
        segments: [
          {
            type: "line",
            start: { x: 0, y: 0 },
            end: { x: len, y: 0 },
          },
        ],
      },
      {
        id: "p1",
        from: "a",
        to: "c",
        lengthMm: arcLen,
        segments: [
          {
            type: "arc",
            center: { x: 0, y: round6(sign * r) },
            radiusMm: r,
            startDeg: sign > 0 ? -90 : 90,
            sweepDeg: round6(sign * angleDeg),
          },
        ],
      },
    ],
    states: [
      { id: "straight", activePaths: ["p0"] },
      { id: "diverging", activePaths: ["p1"] },
    ],
  };
}

/**
 * Places a sequence of track items port-to-port using rigid 2D transforms and
 * OpenModelRail's resolvePlacedTrackGeometry() from tools/validate.
 */
export function chainTrackPath(steps: ChainStep[], startPose: Pose2d = { x: 0, y: 0, headingDeg: 0 }): ChainResult {
  if (steps.length === 0) {
    throw new Error("chainTrackPath requires at least one step");
  }

  let cursor: Pose2d = { ...startPose };
  const poses: Array<{ id: string; pose: Pose2d }> = [];
  const samplePoints: Array<{ x: number; y: number }> = [{ x: startPose.x, y: startPose.y }];

  for (const step of steps) {
    const localEntry = step.item.geometry.ports.find((p) => p.id === step.entryPort);
    const localExit = step.item.geometry.ports.find((p) => p.id === step.exitPort);
    if (!localEntry) throw new Error(`${step.item.id}: missing entryPort '${step.entryPort}'`);
    if (!localExit) throw new Error(`${step.item.id}: missing exitPort '${step.exitPort}'`);

    // To snap localEntry onto cursor, localEntry's outward heading must point opposite to cursor.headingDeg.
    const desiredLocalEntryHeading = normDeg(cursor.headingDeg + 180);
    const rotDeg = normDeg(desiredLocalEntryHeading - localEntry.headingDeg);
    const rotRad = degToRad(rotDeg);
    const cos = Math.cos(rotRad);
    const sin = Math.sin(rotRad);

    const entryRotX = localEntry.x * cos - localEntry.y * sin;
    const entryRotY = localEntry.x * sin + localEntry.y * cos;
    const pose: Pose2d = {
      x: cursor.x - entryRotX,
      y: cursor.y - entryRotY,
      headingDeg: rotDeg,
    };

    const resolved = resolvePlacedTrackGeometry({ id: step.item.id, pose }, step.item);
    const worldExit = resolved.ports.get(step.exitPort);
    if (!worldExit) throw new Error(`${step.item.id}: exitPort '${step.exitPort}' not resolved`);

    poses.push({ id: step.item.id, pose });
    samplePoints.push({ x: worldExit.x, y: worldExit.y });
    cursor = { ...worldExit };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let maxDiameterMm = 0;

  for (let i = 0; i < samplePoints.length; i++) {
    const p = samplePoints[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    for (let j = i + 1; j < samplePoints.length; j++) {
      const q = samplePoints[j];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d > maxDiameterMm) maxDiameterMm = d;
    }
  }

  return { poses, endPort: cursor, minX, maxX, minY, maxY, maxDiameterMm };
}

export interface CircleClosureReport {
  itemId: string;
  count: number;
  expectedDiameterMm: number;
  measuredDiameterMm: number;
  diameterErrorMm: number;
  posErrorMm: number;
  headingErrorDeg: number;
  withinTolerance: boolean;
}

export function verifyCircleClosure(
  item: TrackItemDoc,
  count: number,
  expectedDiameterMm: number,
  toleranceMm = DEFAULT_TOLERANCE_MM
): CircleClosureReport {
  const steps: ChainStep[] = Array.from({ length: count }, () => ({
    item,
    entryPort: "a",
    exitPort: "b",
  }));
  const chain = chainTrackPath(steps);
  const posErrorMm = Math.hypot(chain.endPort.x, chain.endPort.y);
  const headingErrorDeg = shortestAngleDiffDeg(chain.endPort.headingDeg, 0);
  const diameterErrorMm = Math.abs(chain.maxDiameterMm - expectedDiameterMm);

  return {
    itemId: item.id,
    count,
    expectedDiameterMm,
    measuredDiameterMm: round6(chain.maxDiameterMm),
    diameterErrorMm: round6(diameterErrorMm),
    posErrorMm: round6(posErrorMm),
    headingErrorDeg: round6(headingErrorDeg),
    withinTolerance: posErrorMm <= toleranceMm && diameterErrorMm <= toleranceMm && headingErrorDeg <= 0.1,
  };
}

export interface EquivalentChainReport {
  referenceId: string;
  partIds: string[];
  posErrorMm: number;
  headingErrorDeg: number;
  withinTolerance: boolean;
}

export function verifyEquivalentChain(
  reference: TrackItemDoc,
  parts: TrackItemDoc[],
  toleranceMm = DEFAULT_TOLERANCE_MM
): EquivalentChainReport {
  const refChain = chainTrackPath([{ item: reference, entryPort: "a", exitPort: "b" }]);
  const partChain = chainTrackPath(parts.map((item) => ({ item, entryPort: "a", exitPort: "b" })));
  const posErrorMm = Math.hypot(
    partChain.endPort.x - refChain.endPort.x,
    partChain.endPort.y - refChain.endPort.y
  );
  const headingErrorDeg = shortestAngleDiffDeg(partChain.endPort.headingDeg, refChain.endPort.headingDeg);

  return {
    referenceId: reference.id,
    partIds: parts.map((p) => p.id),
    posErrorMm: round6(posErrorMm),
    headingErrorDeg: round6(headingErrorDeg),
    withinTolerance: posErrorMm <= toleranceMm && headingErrorDeg <= 0.1,
  };
}

export interface CounterCurveReport {
  turnoutId: string;
  counterCurveId: string;
  endXMm: number;
  endYMm: number;
  expectedSpacingMm: number;
  spacingErrorMm: number;
  headingErrorDeg: number;
  withinTolerance: boolean;
}

/**
 * Verifies a turnout diverging branch (a -> c) followed by a counter-curve.
 * For LEFT turnouts (curving CCW), counter-curve enters at b and exits at a (curves CW).
 * For RIGHT turnouts (curving CW), counter-curve enters at a and exits at b (curves CCW).
 */
export function verifyTurnoutCounterCurve(
  turnout: TrackItemDoc,
  counterCurve: TrackItemDoc,
  hand: "LEFT" | "RIGHT",
  expectedSpacingMm: number,
  toleranceMm = DEFAULT_TOLERANCE_MM
): CounterCurveReport {
  const counterEntry = hand === "LEFT" ? "b" : "a";
  const counterExit = hand === "LEFT" ? "a" : "b";
  const chain = chainTrackPath([
    { item: turnout, entryPort: "a", exitPort: "c" },
    { item: counterCurve, entryPort: counterEntry, exitPort: counterExit },
  ]);
  const measuredSpacing = Math.abs(chain.endPort.y);
  const spacingErrorMm = Math.abs(measuredSpacing - expectedSpacingMm);
  const headingErrorDeg = shortestAngleDiffDeg(chain.endPort.headingDeg, 0);

  return {
    turnoutId: turnout.id,
    counterCurveId: counterCurve.id,
    endXMm: round6(chain.endPort.x),
    endYMm: round6(chain.endPort.y),
    expectedSpacingMm,
    spacingErrorMm: round6(spacingErrorMm),
    headingErrorDeg: round6(headingErrorDeg),
    withinTolerance: spacingErrorMm <= toleranceMm && headingErrorDeg <= 0.1,
  };
}
