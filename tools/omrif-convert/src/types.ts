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
  gaugeMm?: number;
  jointId?: string;
  powerSystem?: string;
}

export interface OmrailPath {
  id: string;
  from: string;
  to: string;
  gaugeMm?: number;
  powerSystem?: string;
  lengthMm: number;
  segments: OmrailSegment[];
}

export interface OmrailTrackState {
  id: string;
  name?: string;
  activePaths: string[];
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
  gaugeMm?: number;
  powerSystem?: string;
  multiGauge?: { gaugesMm: number[]; railConfig: "SHARED_RAIL" | "SEPARATE_RAILS" };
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
  portHeightsMm?: Record<string, number>;
  structure?: "SURFACE" | "BRIDGE" | "TUNNEL";
  hidden?: boolean;
  segments?: OmrailSegment[];
  pathSegments?: Record<string, OmrailSegment[]>;
}

export interface OmrailBlock {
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
    role?: "ENTER" | "BRAKE" | "IN" | "OCCUPANCY";
  }>;
  name?: string;
  feedbackAddress?: number;
  feedbackBus?: string;
}

export interface OmrailProfiles {
  required: string[];
  optional?: string[];
}

export interface OmrailCatalogRef {
  id: string;
  revision?: string;
  sha256?: string;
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
  additionalGaugesMm?: number[];
  gaugeDesignation?: string;
  powerSystem?: string;
  profiles: OmrailProfiles;
  catalogRefs?: OmrailCatalogRef[];
  board?: { xMm: number; yMm: number; widthMm: number; depthMm: number; outline?: Vec2[] };
  levels?: Array<{ id?: string; name: string; heightMm: number }>;
  customTracks?: OmrailTrackItem[];
  tracks: OmrailPlacedTrack[];
  connections?: Array<{ a: OmrailTrackEnd; b: OmrailTrackEnd }>;
  digital?: {
    isolations?: Array<{
      a: OmrailTrackEnd;
      b: OmrailTrackEnd;
      rails: "SINGLE" | "BOTH";
      railSide?: "LEFT" | "RIGHT" | "UNKNOWN";
    }>;
    feeders?: string[];
    blocks?: OmrailBlock[];
    turnouts?: Array<{ trackId: string; address?: number; motorized?: boolean; decoderRef?: string }>;
    signals?: Array<{
      id: string;
      at: { trackId: string; port?: string; pathId?: string; offsetMm?: number; direction?: "FORWARD" | "REVERSE" | "BOTH" };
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
      settings: Array<{ trackId: string; stateId: string; pathId?: string }>;
    }>;
  };
}

// --- OMRIF v1.0 Types (supports both official OMRIFSchema.v1.0.json and simplified variant) ---

export interface OmrifAttributes {
  name?: string;
  description?: string;
  units?: string;
  length?: number; // Official OMRIF v1.0 horizontal X extent
  width?: number;  // Official OMRIF v1.0 vertical Y extent (or simplified X)
  height?: number; // Simplified vertical Y extent
  scale?: string;
  gauge?: number;
  [key: string]: unknown;
}

export interface OmrifEndpoint {
  id?: string | number;
  // Official OMRIF v1.0 fields (Y-down, direction 0 = up CCW)
  coord?: number[];
  direction?: number;
  // Simplified fields (Y-up)
  x?: number;
  y?: number;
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

export interface OmrifOfficialDrawing {
  lines?: Array<{ p1: number[]; p2: number[]; width?: number }>;
  arcs?: Array<{
    p1: number[];
    p2: number[];
    center: number[];
    radius: number;
    angle: number;
    direction?: number;
    width?: number;
  }>;
  beziers?: Array<{
    cp1: number[];
    cp2: number[];
    cp3: number[];
    cp4: number[];
    width?: number;
    approximation?: number[][];
  }>;
}

export type OmrifOfficialRouteSeg =
  | { type: "line" | "gap"; p1: number[]; p2: number[] }
  | {
      type: "arc";
      p1: number[];
      p2: number[];
      center: number[];
      radius: number;
      angle: number;
      direction?: number;
    }
  | {
      type: "bezier";
      cp1: number[];
      cp2: number[];
      cp3: number[];
      cp4: number[];
      approximation?: number[][];
    };

export interface OmrifRoute {
  id?: string;
  from: string | number;
  to: string | number;
  length?: number;
  section?: number | string;
  "direction-of-travel"?: string;
  route?: OmrifOfficialRouteSeg[];
  drawing?: OmrifDrawingPrimitive[];
  [key: string]: unknown;
}

export interface OmrifOfficialPartAttributes {
  id: number;
  guid?: string;
  bridge?: boolean;
  hidden?: boolean;
  label?: string;
  type?: string;
  [key: string]: unknown;
}

export interface OmrifPart {
  // Simplified fields
  id?: string | number;
  guid?: string;
  name?: string;
  type?: string;
  partno?: string;
  library?: string;
  section?: string | number;
  structure?: string;
  layer?: string;
  endpoints?: string[];
  drawing?: OmrifDrawingPrimitive[] | OmrifOfficialDrawing | null;
  // Official OMRIF v1.0 fields
  attributes?: OmrifOfficialPartAttributes;
  "endpoint-ids"?: number[];
  routes?: OmrifRoute[];
  [key: string]: unknown;
}

export interface OmrifSection {
  id: string | number;
  name?: string;
  length?: number;
  parts?: Array<string | number>;
  endpoints?: Array<string | number>;
  [key: string]: unknown;
}

export interface OmrifClearancePoint {
  id?: string;
  // Simplified fields
  upper?: string;
  lower?: string;
  upperTrackId?: string;
  lowerTrackId?: string;
  x?: number;
  y?: number;
  at?: Vec2;
  minRequired?: number;
  // Official OMRIF v1.0 fields
  part1?: number;
  part2?: number;
  pos?: number[];
  clearance: number;
  [key: string]: unknown;
}

export type OmrifConnection =
  | [string | number, string | number]
  | { a: string | number; b: string | number }
  | { from: string | number; to: string | number }
  | { endpoint1: string | number; endpoint2: string | number };

export interface OmrifLayout {
  attributes?: OmrifAttributes;
  endpoints?: OmrifEndpoint[] | Record<string, OmrifEndpoint>;
  connections?: OmrifConnection[];
  parts?: OmrifPart[];
  sections?: OmrifSection[];
  stretches?: Array<Array<string | number>>;
  vclearancepoints?: OmrifClearancePoint[];
  [key: string]: unknown;
}

export interface OmrifDocument {
  version?: string;
  layout: OmrifLayout;
  [key: string]: unknown;
}
