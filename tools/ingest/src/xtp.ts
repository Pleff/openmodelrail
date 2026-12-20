export const INCH_TO_MM = 25.4;

export interface XtpEndpoint {
  xIn: number;
  yIn: number;
  xMm: number;
  yMm: number;
  xtpAngleDeg: number;
  omrailHeadingDeg: number;
}

export interface XtpLineSegment {
  type: "S";
  startMm: { x: number; y: number };
  endMm: { x: number; y: number };
}

export interface XtpArcSegment {
  type: "C";
  /** Signed XTrackCAD radius in mm (>0 clockwise, <0 counter-clockwise). */
  signedRadiusMm: number;
  radiusMm: number;
  centerMm: { x: number; y: number };
  startAngleDeg: number;
  sweepDeg: number;
}

export type XtpSegment = XtpLineSegment | XtpArcSegment;

export interface XtpEntry {
  kind: "TURNOUT" | "STRUCTURE";
  scale: string;
  rawTitle: string;
  manufacturer: string;
  description: string;
  article: string;
  endpoints: XtpEndpoint[];
  segments: XtpSegment[];
  paths: Array<{ name: string; segmentIndices: number[] }>;
  userLine?: string;
}

export interface XtpParseResult {
  sourceName: string;
  contents?: string;
  subcontents: string[];
  entries: XtpEntry[];
  warnings: string[];
  errors: string[];
}

export function normDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Converts XTrackCAD bearing (0° = North/+y, clockwise)
 * to OpenModelRail outward port heading (0° = East/+x, counter-clockwise).
 */
export function xtpAngleToOmrailHeadingDeg(xtpAngleDeg: number): number {
  return normDeg(90 - xtpAngleDeg);
}

function parseFinite(token: string | undefined, label: string, lineNo: number, errors: string[]): number | null {
  if (token === undefined) {
    errors.push(`Line ${lineNo}: missing numeric value for ${label}`);
    return null;
  }
  const value = Number(token);
  if (!Number.isFinite(value)) {
    errors.push(`Line ${lineNo}: invalid numeric value '${token}' for ${label}`);
    return null;
  }
  return value;
}

/**
 * Parses an XTrackCAD parameter file (.xtp) without copying GPL drawing primitives (L3/A3/F3/Y3).
 * Converts imperial inch coordinates strictly by factor 25.4 without premature rounding.
 */
export function parseXtp(content: string, sourceName = "<input>"): XtpParseResult {
  const lines = content.split(/\r?\n/);
  const subcontents: string[] = [];
  const entries: XtpEntry[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const seenArticles = new Set<string>();

  let contents: string | undefined;
  let current: XtpEntry | null = null;
  let hasRecognizedHeader = false;

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    if (trimmed.startsWith("CONTENTS ")) {
      contents = trimmed.slice("CONTENTS ".length).trim();
      hasRecognizedHeader = true;
      continue;
    }

    if (trimmed.startsWith("SUBCONTENTS ")) {
      subcontents.push(trimmed.slice("SUBCONTENTS ".length).trim());
      hasRecognizedHeader = true;
      continue;
    }

    if (trimmed.startsWith("TURNOUT ") || trimmed.startsWith("STRUCTURE ")) {
      hasRecognizedHeader = true;
      if (current) {
        errors.push(`Line ${lineNo}: previous entry '${current.article || current.rawTitle}' was not terminated with END/END$SEGS`);
      }
      const match = /^(TURNOUT|STRUCTURE)\s+(\S+)\s+"([^"]*)"/.exec(trimmed);
      if (!match) {
        errors.push(`Line ${lineNo}: malformed ${trimmed.split(/\s+/)[0]} header: ${trimmed}`);
        current = null;
        continue;
      }
      const [, kind, scale, rawTitle] = match;
      const parts = rawTitle.split("\t").map((p) => p.trim());
      const manufacturer = parts[0] ?? "";
      const description = parts.length >= 3 ? parts.slice(1, -1).join(" ") : (parts[1] ?? "");
      const article = parts.length >= 2 ? parts[parts.length - 1] : "";

      if (kind === "TURNOUT" && article) {
        const key = `${scale}:${article}`;
        if (seenArticles.has(key)) {
          errors.push(`Line ${lineNo}: duplicate article '${article}' for scale '${scale}'`);
        }
        seenArticles.add(key);
      }

      current = {
        kind: kind as "TURNOUT" | "STRUCTURE",
        scale,
        rawTitle,
        manufacturer,
        description,
        article,
        endpoints: [],
        segments: [],
        paths: [],
      };
      continue;
    }

    if (!current) continue;

    if (trimmed === "END" || trimmed === "END$SEGS") {
      entries.push(current);
      current = null;
      continue;
    }

    if (trimmed.startsWith("U ")) {
      current.userLine = trimmed.slice(2).trim();
      continue;
    }

    if (trimmed.startsWith("P ")) {
      const pMatch = /^P\s+"([^"]*)"\s*(.*)$/.exec(trimmed);
      if (!pMatch) {
        warnings.push(`Line ${lineNo}: could not parse path definition: ${trimmed}`);
        continue;
      }
      const segNums = pMatch[2]
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => Number(t));
      if (segNums.some((n) => !Number.isInteger(n))) {
        errors.push(`Line ${lineNo}: non-integer segment index in path '${pMatch[1]}'`);
        continue;
      }
      current.paths.push({ name: pMatch[1], segmentIndices: segNums });
      continue;
    }

    if (trimmed.startsWith("E ")) {
      const tok = trimmed.split(/\s+/);
      const xIn = parseFinite(tok[1], "E.x", lineNo, errors);
      const yIn = parseFinite(tok[2], "E.y", lineNo, errors);
      const angleDeg = parseFinite(tok[3], "E.angle", lineNo, errors);
      if (xIn === null || yIn === null || angleDeg === null) continue;
      current.endpoints.push({
        xIn,
        yIn,
        xMm: xIn * INCH_TO_MM,
        yMm: yIn * INCH_TO_MM,
        xtpAngleDeg: angleDeg,
        omrailHeadingDeg: xtpAngleToOmrailHeadingDeg(angleDeg),
      });
      continue;
    }

    if (trimmed.startsWith("S ")) {
      const tok = trimmed.split(/\s+/);
      const x1 = parseFinite(tok[3], "S.x1", lineNo, errors);
      const y1 = parseFinite(tok[4], "S.y1", lineNo, errors);
      const x2 = parseFinite(tok[5], "S.x2", lineNo, errors);
      const y2 = parseFinite(tok[6], "S.y2", lineNo, errors);
      if (x1 === null || y1 === null || x2 === null || y2 === null) continue;
      const seg: XtpLineSegment = {
        type: "S",
        startMm: { x: x1 * INCH_TO_MM, y: y1 * INCH_TO_MM },
        endMm: { x: x2 * INCH_TO_MM, y: y2 * INCH_TO_MM },
      };
      current.segments.push(seg);
      continue;
    }

    if (trimmed.startsWith("C ")) {
      const tok = trimmed.split(/\s+/);
      const signedRadiusIn = parseFinite(tok[3], "C.radius", lineNo, errors);
      const cxIn = parseFinite(tok[4], "C.cx", lineNo, errors);
      const cyIn = parseFinite(tok[5], "C.cy", lineNo, errors);
      const startAngleDeg = parseFinite(tok[6], "C.a0", lineNo, errors);
      const sweepDeg = parseFinite(tok[7], "C.a1", lineNo, errors);
      if (
        signedRadiusIn === null ||
        cxIn === null ||
        cyIn === null ||
        startAngleDeg === null ||
        sweepDeg === null
      ) {
        continue;
      }
      if (signedRadiusIn === 0) {
        errors.push(`Line ${lineNo}: arc segment C has zero radius`);
        continue;
      }
      current.segments.push({
        type: "C",
        signedRadiusMm: signedRadiusIn * INCH_TO_MM,
        radiusMm: Math.abs(signedRadiusIn) * INCH_TO_MM,
        centerMm: { x: cxIn * INCH_TO_MM, y: cyIn * INCH_TO_MM },
        startAngleDeg,
        sweepDeg,
      });
      continue;
    }

    // Drawing primitives (L3, A3, F3, Y3, G3, T3, etc.) are intentionally ignored for CC0 hygiene.
  }

  if (current) {
    errors.push(`EOF: entry '${current.article || current.rawTitle}' was not terminated with END/END$SEGS`);
  }

  if (!hasRecognizedHeader) {
    errors.push(`${sourceName}: unrecognized format (no CONTENTS, SUBCONTENTS, TURNOUT, or STRUCTURE directive found)`);
  }

  return { sourceName, contents, subcontents, entries, warnings, errors };
}
