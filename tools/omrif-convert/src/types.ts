export interface Vec2 {
  x: number;
  y: number;
}

export interface Pose2D {
  x: number;
  y: number;
  headingDeg: number;
}

export type OmrailSegment =
  | { type: "line"; start: Vec2; end: Vec2 }
  | { type: "arc"; center: Vec2; radiusMm: number; startDeg: number; sweepDeg: number }
  | { type: "bezier"; p0: Vec2; p1: Vec2; p2: Vec2; p3: Vec2 };

export interface OmrailPort {
  id: string;
  x: number;
  y: number;
  headingDeg: number;
}

export interface OmrailPath {
  id?: string;
  from: string;
  to: string;
  lengthMm: number;
  segments: OmrailSegment[];
}

export interface OmrailTrackState {
  id: string;
  name?: string;
  activePaths: number[];
}

export type OmrailTrackKind =
  | "STRAIGHT"
  | "CURVE"
  | "TURNOUT"
  | "CROSSING"
  | "DOUBLE_SLIP"
  | "SINGLE_SLIP"
  | "THREE_WAY"
  | "BUFFER"
  | "TURNTABLE"
  | "OTHER";

export interface OmrailTrackItem {
  id: string;
  article: string;
  name: string;
  kind: OmrailTrackKind;
  externalRefs?: Record<string, string | string[]>;
  geometry: {
    ports: OmrailPort[];
    paths: OmrailPath[];
    states?: OmrailTrackState[];
  };
}

export interface OmrailTrackEnd {
  trackId: string;
  port: string;
}

export interface OmrailPlacedTrack {
  id: string;
  guid?: string;
  trackRef: string;
  pose: Pose2D;
  levelId?: string;
  zMm?: number;
  portHeightsMm?: Record<string, number>;
  structure?: "SURFACE" | "BRIDGE" | "TUNNEL" | "HIDDEN";
  segments?: OmrailSegment[];
  lengthMm?: number;
  group?: string;
}

export interface OmrailBlock {
  id: string;
  trackIds: string[];
  name?: string;
  lengthMm?: number;
  feedbackAddress?: number;
  feedbackBus?: string;
}

export interface OmrailClearance {
  id?: string;
  upperTrackId: string;
  lowerTrackId: string;
  at: Vec2;
  clearanceMm: number;
  minRequiredMm?: number;
}

export interface OmrailLayoutDoc {
  $schema?: string;
  omrail: string;
  kind: "layout";
  id: string;
  name: string;
  description?: string;
  lang: string;
  license?: string;
  createdBy?: { app: string; version?: string };
  scale: string;
  scaleRatio: number;
  gaugeMm: number;
  powerSystem?: string;
  profiles: Array<"topology" | "digital" | "rolling-stock" | "scenery" | "construction">;
  catalogRefs?: string[];
  board?: { xMm: number; yMm: number; widthMm: number; depthMm: number; outline?: Vec2[] };
  levels?: Array<{ id?: string; name: string; heightMm: number }>;
  customTracks?: OmrailTrackItem[];
  tracks: OmrailPlacedTrack[];
  connections?: Array<{ a: OmrailTrackEnd; b: OmrailTrackEnd }>;
  clearances?: OmrailClearance[];
  digital?: {
    isolations?: Array<{ a: OmrailTrackEnd; b: OmrailTrackEnd; rails: "SINGLE" | "BOTH" }>;
    feeders?: string[];
    blocks?: OmrailBlock[];
    turnouts?: Array<{ trackId: string; address?: number; motorized?: boolean; decoderRef?: string }>;
    signals?: Array<{
      id: string;
      at: OmrailTrackEnd;
      signalSystem?: string;
      signalType: string;
      style?: "SEMAPHORE" | "LIGHT";
      distantOnMast?: boolean;
      address?: number;
      name?: string;
    }>;
    routes?: Array<{
      id: string;
      name?: string;
      from: OmrailTrackEnd;
      to: OmrailTrackEnd;
      settings: Array<{ trackId: string; pathIndex: number }>;
    }>;
  };
}

// --- OMRIF v1.0 Types (tolerant for real-world exporter variations) ---

export interface OmrifAttributes {
  name?: string;
  description?: string;
  units?: string;
  width?: number;
  height?: number;
  scale?: string;
  gauge?: number;
  [key: string]: unknown;
}

export interface OmrifEndpoint {
  id?: string;
  x: number;
  y: number;
  z?: number;
  angle?: number;
  headingDeg?: number;
  [key: string]: unknown;
}

export type OmrifDrawingPrimitive =
  | {
      type: "line";
      x1?: number;
      y1?: number;
      x2?: number;
      y2?: number;
      start?: Vec2;
      end?: Vec2;
      p0?: Vec2;
      p1?: Vec2;
      [key: string]: unknown;
    }
  | {
      type: "arc";
      cx?: number;
      cy?: number;
      r?: number;
      radius?: number;
      radiusMm?: number;
      center?: Vec2;
      startAngle?: number;
      startDeg?: number;
      sweepAngle?: number;
      sweepDeg?: number;
      endAngle?: number;
      [key: string]: unknown;
    }
  | {
      type: "bezier";
      cp1?: Vec2;
      cp2?: Vec2;
      cp3?: Vec2;
      cp4?: Vec2;
      p0?: Vec2;
      p1?: Vec2;
      p2?: Vec2;
      p3?: Vec2;
      [key: string]: unknown;
    };

export interface OmrifRoute {
  id?: string;
  from: string;
  to: string;
  length?: number;
  drawing?: OmrifDrawingPrimitive[];
  [key: string]: unknown;
}

export interface OmrifPart {
  id: string;
  guid?: string;
  name?: string;
  type?: string;
  partno?: string;
  library?: string;
  section?: string;
  structure?: string;
  layer?: string;
  endpoints?: string[];
  drawing?: OmrifDrawingPrimitive[];
  routes?: OmrifRoute[];
  [key: string]: unknown;
}

export interface OmrifSection {
  id: string;
  name?: string;
  length?: number;
  parts?: string[];
  endpoints?: string[];
  [key: string]: unknown;
}

export interface OmrifClearancePoint {
  id?: string;
  upper?: string;
  lower?: string;
  upperTrackId?: string;
  lowerTrackId?: string;
  x?: number;
  y?: number;
  at?: Vec2;
  clearance: number;
  minRequired?: number;
  [key: string]: unknown;
}

export type OmrifConnection =
  | [string, string]
  | { a: string; b: string }
  | { from: string; to: string }
  | { endpoint1: string; endpoint2: string };

export interface OmrifLayout {
  attributes?: OmrifAttributes;
  endpoints?: OmrifEndpoint[] | Record<string, OmrifEndpoint>;
  connections?: OmrifConnection[];
  parts?: OmrifPart[];
  sections?: OmrifSection[];
  stretches?: string[][];
  vclearancepoints?: OmrifClearancePoint[];
  [key: string]: unknown;
}

export interface OmrifDocument {
  version: string;
  layout: OmrifLayout;
  [key: string]: unknown;
}
