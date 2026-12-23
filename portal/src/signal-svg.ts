// Schematic SVG preview renderer for OpenModelRail signals (light, semaphore, dwarf).

export interface SignalAspectInput {
  code: string;
  name: string;
  meaning: string;
  speedLimitKmh?: number;
  lights?: string[];
}

export interface SignalSvgOptions {
  construction?: string;
  mastType?: string;
  signalTypeCode?: string;
  aspect: SignalAspectInput;
  allAspects?: SignalAspectInput[];
}

const LAMP_HEX: Record<string, string> = {
  red: "#ef4444",
  green: "#22c55e",
  yellow: "#facc15",
  white: "#f8fafc",
  blue: "#3b82f6",
  off: "#334155",
};

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseLamp(raw: string): { color: string; hex: string; flashing: boolean } {
  const trimmed = raw.trim();
  const flashing = trimmed.startsWith("flashing-");
  const color = flashing ? trimmed.slice("flashing-".length) : trimmed;
  return { color, hex: LAMP_HEX[color] ?? "#94a3b8", flashing };
}

function renderMast(mastType: string | undefined, topY: number, baseY: number): string {
  const cx = 60;
  if (mastType === "LATTICE") {
    const xL = cx - 4;
    const xR = cx + 4;
    const parts: string[] = [
      `<line x1="${xL}" y1="${topY}" x2="${xL}" y2="${baseY}" stroke="#475569" stroke-width="1.6"/>`,
      `<line x1="${xR}" y1="${topY}" x2="${xR}" y2="${baseY}" stroke="#475569" stroke-width="1.6"/>`,
    ];
    for (let y = topY; y < baseY; y += 12) {
      const yNext = Math.min(baseY, y + 12);
      parts.push(
        `<line x1="${xL}" y1="${y}" x2="${xR}" y2="${yNext}" stroke="#64748b" stroke-width="1"/>`,
        `<line x1="${xR}" y1="${y}" x2="${xL}" y2="${yNext}" stroke="#64748b" stroke-width="1"/>`
      );
    }
    return parts.join("");
  }
  return `<rect x="${cx - 2.5}" y="${topY}" width="5" height="${baseY - topY}" rx="1.5" fill="#475569"/>`;
}

function renderSemaphoreArm(pivotX: number, pivotY: number, angleDeg: number): string {
  return `<g transform="translate(${pivotX},${pivotY}) rotate(${angleDeg})">
    <rect x="0" y="-4" width="36" height="8" rx="1" fill="#f8fafc" stroke="#1e293b" stroke-width="1"/>
    <rect x="3" y="-4" width="22" height="8" fill="#ef4444"/>
    <circle cx="36" cy="0" r="7.5" fill="#ef4444" stroke="#f8fafc" stroke-width="2"/>
  </g>`;
}

export function renderSignalSvg(opts: SignalSvgOptions): string {
  const { construction, mastType, signalTypeCode, aspect } = opts;
  const baseY = 152;
  const lights = (aspect.lights ?? []).map(parseLamp);
  const label = escXml(aspect.code);
  const isDwarf = construction === "DWARF" || mastType === "DWARF" || signalTypeCode === "SHUNT";
  const isSemaphore = construction === "SEMAPHORE";
  const isDistant = signalTypeCode === "DISTANT";

  const basePlinth = `<rect x="32" y="${baseY}" width="56" height="7" rx="2" fill="#334155"/>
    <line x1="16" y1="${baseY + 7}" x2="104" y2="${baseY + 7}" stroke="#cbd5e1" stroke-width="1.5"/>
    <text x="60" y="176" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" fill="#0f172a">${label}</text>`;

  if (isSemaphore) {
    const meaning = aspect.meaning;
    const isProceed = meaning === "PROCEED" || meaning === "PROCEED_SLOW";
    const isSlow = meaning === "PROCEED_SLOW";
    const hasLowerArm =
      isSlow ||
      /Hp2|40|60|2/.test(aspect.code) ||
      (opts.allAspects ?? []).some((a) => a.meaning === "PROCEED_SLOW" || /Hp2/i.test(a.code));
    const topArmAngle = isProceed ? -42 : 0;
    const lowerArmAngle = isSlow ? -42 : 90;
    const lamp1 = lights[0]?.hex ?? (isProceed ? "#22c55e" : "#ef4444");
    const lamp2 = isSlow ? (lights[1]?.hex ?? "#facc15") : "#334155";

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${escXml(aspect.code + " – " + aspect.name)}">
      ${renderMast(mastType ?? "LATTICE", 26, baseY)}
      <circle cx="60" cy="26" r="3.5" fill="#475569"/>
      ${renderSemaphoreArm(60, 40, topArmAngle)}
      <circle cx="60" cy="40" r="2.2" fill="#1e293b"/>
      <circle cx="51" cy="40" r="4.5" fill="#0f172a" stroke="#475569" stroke-width="1"/>
      <circle cx="51" cy="40" r="2.8" fill="${lamp1}"/>
      ${
        hasLowerArm
          ? `${renderSemaphoreArm(60, 74, lowerArmAngle)}
             <circle cx="60" cy="74" r="2.2" fill="#1e293b"/>
             <circle cx="51" cy="74" r="4.5" fill="#0f172a" stroke="#475569" stroke-width="1"/>
             <circle cx="51" cy="74" r="2.8" fill="${lamp2}"/>`
          : ""
      }
      ${basePlinth}
    </svg>`;
  }

  if (isDwarf) {
    const count = Math.max(2, Math.min(lights.length, 4));
    const boxH = count <= 2 ? 42 : 58;
    const boxY = baseY - boxH;
    const dots = lights.slice(0, 4).map((l, idx) => {
      const col = idx % 2 === 0 ? 48 : 72;
      const row = boxY + 14 + Math.floor(idx / 2) * 16;
      const cls = l.flashing ? "lamp-dot-flash" : "";
      return `<circle cx="${col}" cy="${row}" r="6.5" fill="${l.hex}" opacity="0.22" class="${cls}"/>
        <circle cx="${col}" cy="${row}" r="4.4" fill="${l.hex}" class="${cls}"/>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${escXml(aspect.code + " – " + aspect.name)}">
      <rect x="34" y="${boxY}" width="52" height="${boxH}" rx="7" fill="#0f172a" stroke="#e2e8f0" stroke-width="2"/>
      ${dots.join("")}
      ${basePlinth}
    </svg>`;
  }

  // Light signal (MAIN, COMBINED, DISTANT)
  const lampCount = Math.max(1, Math.min(lights.length, 4));
  const headH = Math.max(58, lampCount * 22 + 24);
  const headW = isDistant ? 48 : 38;
  const headX = 60 - headW / 2;
  const headY = 20;

  const mast = renderMast(mastType ?? "FLAT", headY + headH - 2, baseY);
  const shield = isDistant
    ? `<rect x="${headX - 3}" y="${headY - 3}" width="${headW + 6}" height="${headH + 6}" rx="12" fill="#f8fafc" transform="rotate(-12 60 ${headY + headH / 2})" opacity="0.9"/>`
    : "";
  const head = `<rect x="${headX}" y="${headY}" width="${headW}" height="${headH}" rx="11" fill="#0f172a" stroke="#e2e8f0" stroke-width="2"/>`;
  const stepY = lampCount === 1 ? 0 : (headH - 30) / (lampCount - 1);
  const startY = lampCount === 1 ? headY + headH / 2 : headY + 15;
  const lamps = lights.slice(0, 4).map((l, idx) => {
    const cy = startY + idx * stepY;
    const cls = l.flashing ? "lamp-dot-flash" : "";
    return `<circle cx="60" cy="${cy}" r="9.5" fill="${l.hex}" opacity="0.22" class="${cls}"/>
      <circle cx="60" cy="${cy}" r="6" fill="${l.hex}" class="${cls}"/>`;
  });

  // Subtle DB/AT mast plate (red-white-red) for main/combined light signals
  const mastPlate =
    !isDistant && baseY - (headY + headH) > 40
      ? `<rect x="57" y="${headY + headH + 14}" width="6" height="22" fill="#f8fafc" stroke="#475569" stroke-width="0.6"/>
         <rect x="57" y="${headY + headH + 14}" width="6" height="6" fill="#ef4444"/>
         <rect x="57" y="${headY + headH + 30}" width="6" height="6" fill="#ef4444"/>`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${escXml(aspect.code + " – " + aspect.name)}">
    ${mast}
    ${mastPlate}
    ${shield}
    ${head}
    ${lamps.join("")}
    ${basePlinth}
  </svg>`;
}
