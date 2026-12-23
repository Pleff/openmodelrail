// Schematic SVG preview renderer for OpenModelRail signals (H/V, Ks, Hl, ÖBB, SBB L/N, semaphore, dwarf).

export interface SignalAspectInput {
  code: string;
  name: string;
  meaning: string;
  speedLimitKmh?: number;
  lights?: string[];
}

export interface SignalSvgOptions {
  signalSystemRef?: string;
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

function lampDot(cx: number, cy: number, r: number, lamp: { hex: string; flashing: boolean }): string {
  const cls = lamp.flashing ? ' class="lamp-dot-flash"' : "";
  const haloR = (r * 1.55).toFixed(1);
  return `<circle cx="${cx}" cy="${cy}" r="${haloR}" fill="${lamp.hex}" opacity="0.24"${cls}/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${lamp.hex}"${cls}/>`;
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

function renderDistantAuxWing(pivotX: number, pivotY: number, angleDeg: number): string {
  return `<g transform="translate(${pivotX},${pivotY}) rotate(${angleDeg})">
    <polygon points="0,-4 26,-4 33,0 26,4 0,4" fill="#f59e0b" stroke="#1e293b" stroke-width="1"/>
    <rect x="3" y="-2.2" width="18" height="4.4" fill="#f8fafc"/>
  </g>`;
}

export function renderSignalSvg(opts: SignalSvgOptions): string {
  const { signalSystemRef, construction, mastType, signalTypeCode, aspect } = opts;
  const baseY = 152;
  const lights = (aspect.lights ?? []).map(parseLamp);
  const label = escXml(aspect.code);
  const aria = escXml(`${aspect.code} – ${aspect.name}`);
  const isDwarf = construction === "DWARF" || mastType === "DWARF" || signalTypeCode === "SHUNT";
  const isSemaphore = construction === "SEMAPHORE";
  const isDistant = signalTypeCode === "DISTANT";
  const isSbbL = signalSystemRef === "ch-sbb-l:system";
  const isSbbN = signalSystemRef === "ch-sbb-n:system";
  const isHl = signalSystemRef === "de-hl:system";
  const isKs = signalSystemRef === "de-ks:system";
  const isOebb = signalSystemRef === "at-oebb:system";
  const isNs = signalSystemRef === "nl-ns:system";
  const isSncf = signalSystemRef === "fr-sncf:system";
  const isBr = signalSystemRef === "gb-br:system";

  const basePlinth = `<rect x="32" y="${baseY}" width="56" height="7" rx="2" fill="#334155"/>
    <line x1="16" y1="${baseY + 7}" x2="104" y2="${baseY + 7}" stroke="#cbd5e1" stroke-width="1.5"/>
    <text x="60" y="176" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" fill="#0f172a">${label}</text>`;

  // 1. Semaphore distant signal (Form-Vorsignal with tilting disc + optional auxiliary wing)
  if (isSemaphore && isDistant) {
    const meaning = aspect.meaning;
    const isProceed = meaning === "EXPECT_PROCEED";
    const isSlow = meaning === "EXPECT_SLOW";
    const hasAuxWing =
      isSlow ||
      /Vr2/i.test(aspect.code) ||
      (opts.allAspects ?? []).some((a) => a.meaning === "EXPECT_SLOW" || /Vr2/i.test(a.code));
    const discRy = isProceed ? 3.5 : 16;
    const lampLeft = lights[0] ?? parseLamp(isProceed ? "green" : "yellow");
    const lampRight = lights[1] ?? parseLamp(isSlow ? "green" : isProceed ? "green" : "yellow");

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "LATTICE", 56, baseY)}
      ${
        hasAuxWing
          ? `${renderDistantAuxWing(60, 74, isSlow ? 135 : 90)}
             <circle cx="60" cy="74" r="2.2" fill="#1e293b"/>`
          : ""
      }
      <ellipse cx="60" cy="52" rx="16" ry="${discRy}" fill="#f59e0b" stroke="#1e293b" stroke-width="1.5" data-disc-ry="${discRy}"/>
      <ellipse cx="60" cy="52" rx="12.5" ry="${Math.max(1.5, discRy - 3.2)}" fill="none" stroke="#f8fafc" stroke-width="2"/>
      <circle cx="48" cy="92" r="4.5" fill="#0f172a" stroke="#475569" stroke-width="1"/>
      <circle cx="48" cy="92" r="2.8" fill="${lampLeft.hex}"/>
      <circle cx="72" cy="80" r="4.5" fill="#0f172a" stroke="#475569" stroke-width="1"/>
      <circle cx="72" cy="80" r="2.8" fill="${lampRight.hex}"/>
      ${basePlinth}
    </svg>`;
  }

  // 2. Semaphore shunt signal (Form-Sperrsignal)
  if (isSemaphore && signalTypeCode === "SHUNT") {
    const isProceed = aspect.meaning === "SHUNT_PROCEED" || /Sh1/i.test(aspect.code);
    const barAngle = isProceed ? -45 : 0;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", 64, baseY)}
      <rect x="40" y="28" width="40" height="40" rx="3" fill="#0f172a" stroke="#f8fafc" stroke-width="2.5"/>
      <circle cx="60" cy="48" r="14" fill="#f8fafc"/>
      <g transform="translate(60,48) rotate(${barAngle})">
        <rect x="-15" y="-3.2" width="30" height="6.4" rx="1" fill="#0f172a"/>
      </g>
      ${basePlinth}
    </svg>`;
  }

  // 3. Semaphore main signal (1- or 2-wing Form-Hauptsignal)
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

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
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

  // 4. SBB Zwergsignal (3 white lamp positions: bottom-left, bottom-right, top-left)
  if ((isSbbL || isSbbN) && isDwarf) {
    const code = aspect.code.toLowerCase();
    const isStop = aspect.meaning === "SHUNT_STOP" || code === "halt";
    const isCaution = code.includes("vorsicht");
    const lit = isStop
      ? [
          [46, 134],
          [74, 134],
        ]
      : isCaution
        ? [
            [46, 134],
            [74, 114],
          ]
        : [
            [46, 134],
            [46, 114],
          ];
    const allPos: Array<[number, number]> = [
      [46, 134],
      [74, 134],
      [46, 114],
    ];
    const dots = allPos.map(([cx, cy]) => {
      const on = lit.some(([lx, ly]) => lx === cx && ly === cy);
      return lampDot(cx, cy, 4.6, on ? { hex: "#f8fafc", flashing: false } : { hex: "#334155", flashing: false });
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      <rect x="32" y="100" width="56" height="50" rx="6" fill="#0f172a" stroke="#e2e8f0" stroke-width="2"/>
      ${dots.join("")}
      ${basePlinth}
    </svg>`;
  }

  // 5. Generic Dwarf / Shunt light signal (DB Sh, DR Ra, ÖBB Schutz/Verschub)
  if (isDwarf) {
    const count = Math.max(2, Math.min(lights.length, 4));
    const boxH = count <= 2 ? 42 : 58;
    const boxY = baseY - boxH;
    const dots = lights.slice(0, 4).map((l, idx) => {
      const col = idx % 2 === 0 ? 48 : 72;
      const row = boxY + 14 + Math.floor(idx / 2) * 16;
      return lampDot(col, row, 4.4, l);
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      <rect x="34" y="${boxY}" width="52" height="${boxH}" rx="7" fill="#0f172a" stroke="#e2e8f0" stroke-width="2"/>
      ${dots.join("")}
      ${basePlinth}
    </svg>`;
  }

  // 6. SBB Typ N (iconic circular shield with white border + optional speed box)
  if (isSbbN) {
    const primary = lights[0] ?? parseLamp("red");
    const showSpeedBox = /FahrtV|AnkuendigungV/i.test(aspect.code);
    const speedBoxColor = aspect.code.startsWith("Ankuendigung") ? "#facc15" : "#22c55e";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", 74, baseY)}
      <rect x="57" y="106" width="6" height="22" fill="#f8fafc" stroke="#475569" stroke-width="0.6"/>
      <rect x="57" y="106" width="6" height="6" fill="#ef4444"/>
      <rect x="57" y="122" width="6" height="6" fill="#ef4444"/>
      <circle cx="60" cy="54" r="22" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.2"/>
      ${lampDot(60, 54, 8.5, primary)}
      ${
        showSpeedBox
          ? `<rect x="47" y="79" width="26" height="20" rx="3" fill="#0f172a" stroke="#e2e8f0" stroke-width="1.5"/>
             <text x="60" y="93" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${speedBoxColor}">6</text>`
          : ""
      }
      ${basePlinth}
    </svg>`;
  }

  // 7. SBB Typ L (square 2x2 shield for DISTANT, tall slim pill for MAIN)
  if (isSbbL) {
    if (isDistant) {
      const positions: Array<[number, number]> = [
        [49, 39],
        [71, 39],
        [49, 61],
        [71, 61],
      ];
      const dots = lights.slice(0, 4).map((l, idx) => lampDot(positions[idx][0], positions[idx][1], 5.4, l));
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
        ${renderMast(mastType ?? "FLAT", 72, baseY)}
        <rect x="37" y="27" width="46" height="46" rx="5" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.2"/>
        ${dots.join("")}
        ${basePlinth}
      </svg>`;
    }
    const lampCount = Math.max(1, Math.min(lights.length, 4));
    const headH = Math.max(58, lampCount * 20 + 22);
    const headY = 20;
    const stepY = lampCount === 1 ? 0 : (headH - 28) / (lampCount - 1);
    const startY = lampCount === 1 ? headY + headH / 2 : headY + 14;
    const dots = lights.slice(0, 4).map((l, idx) => lampDot(60, startY + idx * stepY, 5.6, l));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", headY + headH - 2, baseY)}
      <rect x="44" y="${headY}" width="32" height="${headH}" rx="16" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.2"/>
      ${dots.join("")}
      ${basePlinth}
    </svg>`;
  }

  // 8. DR Hl-Signalsystem (upper/lower optics + green 100 km/h or yellow 60 km/h bar)
  if (isHl) {
    const upper = lights[0] ?? parseLamp("red");
    const lower = lights[1];
    const code = aspect.code;
    const hasGreenBar = ["Hl2", "Hl5", "Hl8", "Hl11"].includes(code);
    const hasYellowBar = ["Hl3b", "Hl6b", "Hl9b", "Hl12b"].includes(code);
    const barColor = hasGreenBar ? "#22c55e" : hasYellowBar ? "#facc15" : undefined;
    const headH = isDistant ? 56 : 82;
    const headY = 20;
    const mastPlate =
      !isDistant
        ? `<rect x="57" y="${headY + headH + 10}" width="6" height="24" fill="#f8fafc" stroke="#475569" stroke-width="0.6"/>
           <rect x="57" y="${headY + headH + 10}" width="6" height="7" fill="#ef4444"/>
           <rect x="57" y="${headY + headH + 27}" width="6" height="7" fill="#ef4444"/>`
        : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", headY + headH - 2, baseY)}
      ${mastPlate}
      <rect x="38" y="${headY}" width="44" height="${headH}" rx="5" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.2"/>
      ${lampDot(60, isDistant ? headY + 28 : headY + 22, 6.2, upper)}
      ${lower ? lampDot(60, headY + 52, 6.2, lower) : ""}
      ${
        barColor
          ? `<rect x="47" y="${headY + 67}" width="26" height="6" rx="2" fill="${barColor}" data-hl-bar="${barColor}"/>`
          : ""
      }
      ${basePlinth}
    </svg>`;
  }

  // 9. DB Ks-Signalsystem (rectangular shield + optional Zs3v yellow indicator triangle)
  if (isKs) {
    const primary = lights[0] ?? parseLamp("red");
    const extras = lights.slice(1);
    const hasZs3v = aspect.code.includes("Zs3v");
    const headY = 20;
    const headH = 68;
    const mastPlate = isDistant
      ? ""
      : signalTypeCode === "COMBINED"
        ? `<rect x="57" y="${headY + headH + 12}" width="6" height="22" fill="#facc15" stroke="#475569" stroke-width="0.6"/>
           <rect x="57" y="${headY + headH + 18}" width="6" height="10" fill="#f8fafc"/>`
        : `<rect x="57" y="${headY + headH + 12}" width="6" height="22" fill="#ef4444" stroke="#475569" stroke-width="0.6"/>
           <rect x="57" y="${headY + headH + 18}" width="6" height="10" fill="#f8fafc"/>`;
    const extraDots = extras
      .slice(0, 3)
      .map((l, idx) => lampDot(50 + idx * 10, headY + 54, 3.2, l))
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", headY + headH - 2, baseY)}
      ${mastPlate}
      <rect x="38" y="${headY}" width="44" height="${headH}" rx="6" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.2"/>
      ${lampDot(60, headY + 26, 7.2, primary)}
      ${extraDots}
      ${
        hasZs3v
          ? `<g data-zs3v="true">
               <rect x="46" y="${headY + headH + 3}" width="28" height="20" rx="2" fill="#0f172a" stroke="#e2e8f0" stroke-width="1.2"/>
               <text x="60" y="${headY + headH + 17}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="#facc15">6</text>
             </g>`
          : ""
      }
      ${basePlinth}
    </svg>`;
  }

  // 10. ÖBB Lichtsignal (rectangular shield + white-red-white-red-white mast plate)
  if (isOebb) {
    const lampCount = Math.max(1, Math.min(lights.length, 4));
    const headH = Math.max(60, lampCount * 20 + 22);
    const headW = isDistant ? 48 : 42;
    const headX = 60 - headW / 2;
    const headY = 20;
    const stepY = lampCount === 1 ? 0 : (headH - 28) / (lampCount - 1);
    const startY = lampCount === 1 ? headY + headH / 2 : headY + 14;
    const dots = lights.slice(0, 4).map((l, idx) => lampDot(60, startY + idx * stepY, 5.6, l));
    const mastPlate =
      !isDistant && baseY - (headY + headH) > 40
        ? `<rect x="57" y="${headY + headH + 10}" width="6" height="28" fill="#f8fafc" stroke="#475569" stroke-width="0.6"/>
           <rect x="57" y="${headY + headH + 16}" width="6" height="5" fill="#ef4444"/>
           <rect x="57" y="${headY + headH + 27}" width="6" height="5" fill="#ef4444"/>`
        : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", headY + headH - 2, baseY)}
      ${mastPlate}
      <rect x="${headX}" y="${headY}" width="${headW}" height="${headH}" rx="6" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.2"/>
      ${dots.join("")}
      ${basePlinth}
    </svg>`;
  }

  // 10b. Dutch NS (iconic pointed-top shield for MAIN, low trapezoidal dwarf for SHUNT)
  if (isNs && !isDwarf) {
    const primary = lights[0] ?? parseLamp("red");
    const headY = 20;
    const headH = 68;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", headY + headH - 2, baseY)}
      <path d="M40,${headY + 18} L60,${headY} L80,${headY + 18} L80,${headY + headH - 6} Q80,${headY + headH} 74,${headY + headH} L46,${headY + headH} Q40,${headY + headH} 40,${headY + headH - 6} Z" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.2" data-ns-shield="true"/>
      ${lampDot(60, headY + 34, 7.2, primary)}
      ${basePlinth}
    </svg>`;
  }

  // 10c. French SNCF (tall rounded black cible with white border + Nf plate)
  if (isSncf && !isDwarf) {
    const headY = 18;
    const headH = 74;
    const isH = lights.length === 2;
    const dots = isH
      ? `${lampDot(49, headY + 37, 6.2, lights[0])}${lampDot(71, headY + 37, 6.2, lights[1])}`
      : lampDot(60, headY + 37, 6.8, lights[0] ?? parseLamp("red"));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", headY + headH - 2, baseY)}
      <rect x="34" y="${headY}" width="52" height="${headH}" rx="20" fill="#0f172a" stroke="#f8fafc" stroke-width="2.5" data-sncf-cible="true"/>
      ${dots}
      <rect x="49" y="${headY + headH + 8}" width="22" height="14" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="1"/>
      <text x="60" y="${headY + headH + 18.5}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="#0f172a">Nf</text>
      ${basePlinth}
    </svg>`;
  }

  // 10d. British Rail colour-light (vertical pill head + yellow/black plate)
  if (isBr && !isDwarf) {
    const lampCount = Math.max(1, Math.min(lights.length, 4));
    const headH = Math.max(66, lampCount * 20 + 26);
    const headY = 20;
    const stepY = lampCount === 1 ? 0 : (headH - 30) / (lampCount - 1);
    const startY = lampCount === 1 ? headY + headH / 2 : headY + 15;
    const dots = lights.slice(0, 4).map((l, idx) => lampDot(60, startY + idx * stepY, 5.8, l));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
      ${renderMast(mastType ?? "FLAT", headY + headH - 2, baseY)}
      <rect x="42" y="${headY}" width="36" height="${headH}" rx="18" fill="#0f172a" stroke="#f8fafc" stroke-width="2" data-br-head="true"/>
      ${dots.join("")}
      <rect x="48" y="${headY + headH + 8}" width="24" height="14" rx="2" fill="#facc15" stroke="#0f172a" stroke-width="1"/>
      <text x="60" y="${headY + headH + 18.5}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" font-weight="700" fill="#0f172a">A12</text>
      ${basePlinth}
    </svg>`;
  }

  // 11. Default Light signal (DB H/V)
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
  const lamps = lights.slice(0, 4).map((l, idx) => lampDot(60, startY + idx * stepY, 6, l));

  const mastPlate =
    !isDistant && baseY - (headY + headH) > 40
      ? `<rect x="57" y="${headY + headH + 14}" width="6" height="22" fill="#f8fafc" stroke="#475569" stroke-width="0.6"/>
         <rect x="57" y="${headY + headH + 14}" width="6" height="6" fill="#ef4444"/>
         <rect x="57" y="${headY + headH + 30}" width="6" height="6" fill="#ef4444"/>`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 185" class="signal-preview-svg" role="img" aria-label="${aria}">
    ${mast}
    ${mastPlate}
    ${shield}
    ${head}
    ${lamps.join("")}
    ${basePlinth}
  </svg>`;
}
