// Act 2 · Scenes 1–4 (Refined 3Blue1Brown Cinema):
// 1. Scale-Out 28 Parallel RL Specialists — 3D Constellation Stage (Table 1)
// 2. CISPO Clipped IS Objective & FP4 Alignment (Eq 21–22)
// 3. LM Head Softmax Residual Drift Question — 3D Vocabulary Skyline (Eq 23)
// 4. AdamW Selective Epsilon Damping & FP4 Stability Toggles (Eq 24)
import {makeCam3D, drawCurve3D, drawGrid3D, type Vec3} from '../../cinema3d';
import {
  P, axes2D, cite, clamp, col, cycle, dimTo, fall, focalDot, glideBox, gradBox, hash, hBrace,
  ink, mix, mono, projHairlines, pulseDot, ramp, sPath, surround, tex, texW, trace,
  type Bounds, type Draw, type Ink, type XY,
} from './kit';

// ── Scene 1: Scale-Out 28 Parallel RL Specialists (Table 1 · 3D Stage) ──────
type DomainSpec = {
  readonly name: string;
  readonly zh: string;
  readonly count: number;
  readonly color: Ink;
  readonly color2: Ink;
  readonly row: 0 | 1;
  readonly start: number;
  readonly end: number;
};

// Exact Table 1 counts: 9 + 6 + 4 + 2 + 2 + 2 + 1 + 2 = 28 experts across 7+ domains.
const DOMAINS: readonly DomainSpec[] = [
  {name: 'Coding', zh: '代码工程', count: 9, color: P.cyan, color2: P.blue, row: 0, start: 1584, end: 1662},
  {name: 'Terminal & Agent', zh: '终端与智能体', count: 6, color: P.green, color2: P.cyan, row: 0, start: 1662, end: 1806},
  {name: 'Computer Use', zh: '桌面操作', count: 4, color: P.gold, color2: P.orange, row: 0, start: 1806, end: 1902},
  {name: 'Design & Artifacts', zh: '设计与产物', count: 2, color: P.purple, color2: P.magenta, row: 1, start: 1902, end: 2022},
  {name: 'Science', zh: '科学计算', count: 2, color: P.lightCyan, color2: P.blue, row: 1, start: 2022, end: 2094},
  {name: 'Finance', zh: '金融分析', count: 2, color: P.blue, color2: P.green, row: 1, start: 2094, end: 2166},
  {name: 'Cybersecurity', zh: '网络安全', count: 1, color: P.coral, color2: P.orange, row: 1, start: 2166, end: 2280},
  {name: 'Legal & Circuit', zh: '法务与电路', count: 2, color: P.pink, color2: P.purple, row: 1, start: 2280, end: 2410},
];

function computeTilePositions(): {
  domainIdx: number;
  localIdx: number;
  x: number;
  y: number;
  w: number;
  h: number;
  groupX0: number;
  groupX1: number;
}[] {
  const out: {
    domainIdx: number;
    localIdx: number;
    x: number;
    y: number;
    w: number;
    h: number;
    groupX0: number;
    groupX1: number;
  }[] = [];

  // Row 0: 9 + 6 + 4 = 19 tiles
  const r0W = 58, r0H = 98, r0Gap = 6, r0GroupGap = 62;
  const r0Specs = DOMAINS.map((d, idx) => ({d, idx})).filter(e => e.d.row === 0);
  const r0Widths = r0Specs.map(({d}) => d.count * r0W + (d.count - 1) * r0Gap);
  const r0Total = r0Widths.reduce((a, b) => a + b, 0) + (r0Specs.length - 1) * r0GroupGap;
  let curX = 960 - r0Total * 0.5;
  r0Specs.forEach(({d, idx}, gIdx) => {
    const gx0 = curX;
    const gx1 = curX + r0Widths[gIdx];
    for (let k = 0; k < d.count; k++) {
      out.push({
        domainIdx: idx,
        localIdx: k,
        x: curX + k * (r0W + r0Gap),
        y: 348,
        w: r0W,
        h: r0H,
        groupX0: gx0,
        groupX1: gx1,
      });
    }
    curX = gx1 + r0GroupGap;
  });

  // Row 1: 2 + 2 + 2 + 1 + 2 = 9 tiles
  const r1W = 76, r1H = 98, r1Gap = 8, r1GroupGap = 70;
  const r1Specs = DOMAINS.map((d, idx) => ({d, idx})).filter(e => e.d.row === 1);
  const r1Widths = r1Specs.map(({d}) => d.count * r1W + (d.count - 1) * r1Gap);
  const r1Total = r1Widths.reduce((a, b) => a + b, 0) + (r1Specs.length - 1) * r1GroupGap;
  curX = 960 - r1Total * 0.5;
  r1Specs.forEach(({d, idx}, gIdx) => {
    const gx0 = curX;
    const gx1 = curX + r1Widths[gIdx];
    for (let k = 0; k < d.count; k++) {
      out.push({
        domainIdx: idx,
        localIdx: k,
        x: curX + k * (r1W + r1Gap),
        y: 604,
        w: r1W,
        h: r1H,
        groupX0: gx0,
        groupX1: gx1,
      });
    }
    curX = gx1 + r1GroupGap;
  });

  return out;
}

const TILES = computeTilePositions();

export const scaleOut28Experts: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.012, ramp(f, 1100, 1200)), 0, 0, [960, 460]);

  // Phase 1 (f = 0..1060): Monolithic generalist pulled apart by 3 opposing forces
  const monoFade = base * fall(f, 1020, 48);
  const splitT = ramp(f, 1056, 110); // reaches 1.0 at f = 1166 (before stableFrames[0]=1176)
  const sftA = ramp(f, 1044, 46);

  if (monoFade > 0.005) {
    const tug1 = ramp(f, 560, 44); // horizon@612
    const tug2 = ramp(f, 640, 44); // protocol@696
    const tug3 = ramp(f, 720, 44); // sparsity@774
    const clash = ramp(f, 860, 68); // interference@972

    const cx = 960 + Math.sin(f * 0.24) * 10 * clash;
    const cy = 442 + Math.cos(f * 0.19) * 8 * clash;

    // 3 opposing force vectors pulling the monolithic policy apart (kept strictly below title lane)
    const forces: readonly [number, string, string, Ink, number][] = [
      [Math.PI * 0.96, 'Horizon', '长视界差异', P.cyan, tug1],
      [Math.PI * 0.04, 'Tool Protocol', '工具协议', P.gold, tug2],
      [Math.PI * 0.5, 'Reward Sparsity', '奖励稀疏', P.purple, tug3],
    ];

    for (const [ang, en, zh, color, t] of forces) {
      if (t <= 0.01) continue;
      const len = mix(116, 286, t) + 24 * clash * Math.sin(f * 0.16 + ang);
      const x0 = cx + Math.cos(ang) * 48;
      const y0 = cy + Math.sin(ang) * 48;
      const x1 = cx + Math.cos(ang) * len;
      const y1 = cy + Math.sin(ang) * len;
      g.line([x0, y0, x1, y1], color, 2.8, monoFade * t, true, true);
      const lx = cx + Math.cos(ang) * (len + 46);
      const ly = cy + Math.sin(ang) * (len + 44);
      const align = Math.cos(ang) < -0.2 ? 'right' : Math.cos(ang) > 0.2 ? 'left' : 'center';
      ink(g, en, lx, ly - 12, 24, monoFade * t, color, align, 'anchor', 700);
      ink(g, zh, lx, ly + 18, 20, monoFade * t * 0.82, P.gloss, align);
    }

    // Center monolithic dot + tension ring (restrained focal glow = 6 on core)
    g.dot(cx, cy, 34, P.coral, monoFade * mix(0.25, 0.88, clash), true);
    g.dot(cx, cy, 24, P.bg, monoFade);
    g.dot(cx, cy, 18, P.white, monoFade * (1 - clash * 0.65));
    g.dot(cx, cy, 18, P.coral, monoFade * clash, false, 6 * clash);

    // Strictly finish old label fade-out BEFORE new label fade-in (zero overlap!)
    const monoLblA = monoFade * fall(f, 836, 24);
    const clashLblA = monoFade * ramp(f, 872, 34);
    if (monoLblA > 0.01) {
      ink(g, '1 Monolithic Policy', cx, cy - 82, 25, monoLblA, P.white, 'center', 'anchor', 700);
    }
    if (clashLblA > 0.01) {
      ink(g, 'Cross-Domain Interference', cx, cy - 98, 25, clashLblA, P.coral, 'center', 'anchor', 700);
      ink(g, '跨域干扰', cx, cy - 64, 20, clashLblA * 0.88, P.gloss);
    }
  }

  // Phase 2 (f >= 1044): 3D 28-Expert Constellation Stage + Jewel-Gradient Specialist Pillars
  if (sftA > 0.005) {
    const sftX = 960;
    const sftY = mix(442, 134, splitT);

    // Gently orbiting 3D terraced constellation stage (2 perspective decks cleanly cradling Row 0 & Row 1, 100% clear of labels!)
    const stageA = sftA * splitT;
    if (stageA > 0.01) {
      const yaw = -0.035 + 0.035 * Math.sin(f * 0.0045);
      const cam3d = makeCam3D({
        yaw,
        pitch: 0.38,
        dist: 6.0,
        cx: 960,
        cy: 510,
        scale: 880,
        target: [0, 0, 0],
      });
      const drawTerrace = (
        xRange: readonly [number, number],
        yRange: readonly [number, number],
        z: number,
        stepX: number,
      ) => {
        drawGrid3D(g, cam3d, {
          xRange,
          yRange,
          z,
          stepX,
          stepY: (yRange[1] - yRange[0]) * 0.5,
          color: P.blue,
          borderColor: P.cyan,
          a: 0.17 * stageA,
          borderAlpha: 0.20 * stageA,
          st: 1.0,
          main: false,
        });
        const perim: Vec3[] = [
          [xRange[0], yRange[0], z],
          [xRange[1], yRange[0], z],
          [xRange[1], yRange[1], z],
          [xRange[0], yRange[1], z],
          [xRange[0], yRange[0], z],
        ];
        drawCurve3D(g, cam3d, perim, P.cyan, {st: 1.35, a: 0.44 * stageA, main: false});
      };

      // Upper 3D terrace cradling the 19 Row-0 specialist pillars (projected y ~ 380..438)
      drawTerrace([-4.15, 4.15], [-0.25, 0.78], 0.68, 0.83);
      // Lower 3D terrace cradling the 9 Row-1 specialist pillars (projected y ~ 608..694)
      drawTerrace([-3.55, 3.55], [-0.92, 0.12], -0.82, 0.71);

      // Subtle 3D constellation star-anchors along the front rim of each terrace
      DOMAINS.forEach((d, dIdx) => {
        const isRow0 = d.row === 0;
        const frac = isRow0 ? (dIdx + 0.5) / 3 : (dIdx - 3 + 0.5) / 5;
        const x3 = isRow0 ? mix(-3.2, 3.2, frac) : mix(-2.8, 2.8, frac);
        const p3: Vec3 = isRow0 ? [x3, -0.25, 0.69] : [x3, -0.92, -0.81];
        const pr = cam3d.project(p3);
        if (pr.visible && pr.y < 840) {
          g.dot(pr.x, pr.y, 4.0, d.color, 0.62 * stageA);
          g.dot(pr.x, pr.y, 1.7, P.white, 0.72 * stageA);
        }
      });
    }

    // Elevated SFT origin apex (restrained focal glow = 6 on the outer halo bead)
    g.dot(sftX, sftY, 34, P.cyan, sftA * 0.92, true, 6 * splitT);
    g.dot(sftX, sftY, 29, P.bg, sftA);
    ink(g, 'SFT', sftX, sftY + 1, 22, sftA, P.white, 'center', 'anchor', 700);
    ink(g, 'Shared Cold-Start (2.74T / 66B)', sftX, sftY - 52, 21, sftA * 0.85, P.gloss);

    // Spotlight envelope: during domain callouts (1570..2410), active family = 1.0, others = 0.30
    const spotlightActive = ramp(f, 1560, 32) * fall(f, 2410, 38);

    // Group stems from SFT origin to each of the 8 domain groups
    const drawnGroup = new Set<number>();
    for (const tile of TILES) {
      const d = DOMAINS[tile.domainIdx];
      const isLit = ramp(f, d.start - 14, 24) * fall(f, d.end - 10, 24);
      const groupAlpha = sftA * mix(1, dimTo(isLit, 0.30), spotlightActive);

      if (!drawnGroup.has(tile.domainIdx)) {
        drawnGroup.add(tile.domainIdx);
        const gx = (tile.groupX0 + tile.groupX1) * 0.5;
        const gy = tile.y - 12;
        const stem = sPath([sftX, sftY + 34], [gx, gy], 28);
        const stemT = ramp(f, 1086 + tile.domainIdx * 10, 56);
        g.path(trace(stem, stemT), d.color, mix(1.3, 2.2, isLit * spotlightActive), groupAlpha * 0.62);
        if (splitT > 0.8) {
          pulseDot(g, stem, cycle(f, 96, tile.domainIdx * 0.13), d.color, groupAlpha * 0.88, 4.5);
        }

        // Thin 1.5px Manim SurroundingRectangle highlighting the active domain family
        const spotRing = isLit * spotlightActive;
        if (spotRing > 0.02) {
          surround(
            g,
            [tile.groupX0 - 6, tile.y - 6, tile.groupX1 - tile.groupX0 + 12, tile.h + 12],
            P.yellow,
            spotRing * 0.92,
            1.5,
          );
        }

        // Crisp Manim under-brace + domain label + exact Table 1 count
        const braceA = ramp(f, 1140 + tile.domainIdx * 8, 36) * groupAlpha;
        const by = tile.y + tile.h + 10;
        hBrace(g, tile.groupX0, tile.groupX1, by, 1, d.color, braceA * 0.85, 11, 1.4);
        ink(g, d.name, gx, by + 32, 20, braceA, P.white, 'center', 'anchor', 700);
        ink(g, `${d.zh} (${d.count})`, gx, by + 58, 20, braceA * 0.88, d.color);
      }

      // Tile glides smoothly out from SFT origin into its exact Table 1 slot with jewel-like gradient
      const delay = tile.domainIdx * 7 + tile.localIdx * 2.5;
      const moveT = ramp(f, 1072 + delay, 62);
      const tx = mix(sftX - tile.w * 0.5, tile.x, moveT);
      const ty = mix(sftY - tile.h * 0.5, tile.y, moveT);
      const tw = mix(10, tile.w, moveT);
      const th = mix(10, tile.h, moveT);

      gradBox(g, [tx, ty, tw, th], d.color, d.color2, groupAlpha * moveT, {
        dir: 'y',
        fillAlpha: mix(0.80, 0.94, isLit * spotlightActive),
        line: P.white,
        st: mix(1.1, 1.4, isLit * spotlightActive),
        main: true,
      });
    }

    // Clean live total counter once all 28 land
    const sumA = ramp(f, 1300, 36);
    tex(g, `9 + 6 + 4 + 2 + 2 + 2 + 1 + 2 = ${col(P.gold, '28')}`, 960, 266, 26, {
      a: sumA * mix(0.78, 1, 1 - spotlightActive),
    });

    cite(g, 'Table 1 — 28 Parallel RL Specialists', sumA);
  }
};

// ── Scene 2: CISPO Objective & FP4 Alignment (Eq 21–22) ─────────────────────
export const cispoObjective: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.012, ramp(f, 700, 1100)), 0, 0, [960, 450]);

  // Beat timings (stableFrames = [985, 1789] — ZERO half-written tex on either!)
  const eq21W = ramp(f, 320, 52); // done at f = 372
  const eq22W = ramp(f, 400, 44); // done at f = 444
  const clipT = ramp(f, 720, 140); // upper-clips@720 -> threshold c@1014
  const boxEnv = ramp(f, 1080, 32) * fall(f, 1740, 36);
  const boxGlide = ramp(f, 1384, 34); // smooth Manim SurroundingRectangle glide sg -> norm
  const sgTextA = ramp(f, 1080, 32) * fall(f, 1362, 24); // done at 1386 (zero overlap!)
  const normTextA = ramp(f, 1406, 32) * fall(f, 1740, 36); // starts at 1406
  const fp4On = ramp(f, 1810, 44); // FP4@1872

  // ── Top Floating Hero LaTeX: Eq 21 & Eq 22 (ZERO headers or cards!) ──
  const eq21Prefix = `\\mathcal{J}_{\\mathrm{CISPO}}(\\theta) = \\mathbb{E}\\!\\left[`;
  const eq21Norm = `\\frac{1}{\\sum_{i=1}^{G} |y_{i}|}`;
  const eq21Mid = `\\sum_{i=1}^{G} \\sum_{t=1}^{|y_{i}|} `;
  const eq21Sg = `\\mathrm{sg}[\\min(r_{i,t}(\\theta),\\, c)]`;
  const eq21 =
    `${eq21Prefix}${col(P.gold, eq21Norm)}${eq21Mid}` +
    `${col(P.cyan, eq21Sg)}\\,${col(P.green, '\\hat{A}_{i,t}')}\\,` +
    `${col(P.purple, '\\log \\pi_{\\theta}(y_{i,t} \\mid x, y_{i,<t})')}\\right]`;

  const eq21Size = 31;
  const eq21Y = 92;
  tex(g, eq21, 960, eq21Y, eq21Size, {a: clamp(eq21W), write: eq21W});

  // Gliding 1.5px yellow SurroundingRectangle snapping cleanly across focal terms
  const fullW21 = texW(eq21, eq21Size);
  const left21 = 960 - fullW21 * 0.5;
  const wPref = texW(`\\mathcal{J}_{\\mathrm{CISPO}}(\\theta) = \\mathbb{E}[`, eq21Size);
  const wNorm = texW(eq21Norm, eq21Size);
  const wMid = texW(eq21Mid, eq21Size);
  const wSg = texW(eq21Sg, eq21Size);

  const sx = left21 + wPref + wNorm + wMid - 8;
  const nx = left21 + wPref - 8;
  const sgBox: Bounds = [sx, eq21Y - 34, wSg + 16, 66];
  const normBox: Bounds = [nx, eq21Y - 46, wNorm + 16, 92];

  if (boxEnv > 0.01) {
    surround(g, glideBox(sgBox, normBox, boxGlide), P.yellow, boxEnv, 1.5);
  }
  if (sgTextA > 0.01) {
    ink(g, 'Stop-Gradient Clipped Weight', sx + wSg * 0.5, 190, 21, sgTextA, P.cyan, 'center', 'anchor', 700);
  }
  if (normTextA > 0.01) {
    ink(g, 'Total-Token Normalization', nx + wNorm * 0.5 + 80, 190, 21, normTextA, P.gold, 'center', 'anchor', 700);
  }

  // Eq 22 cleanly centered below Eq 21 callout lane
  const eq22 = `${col(P.cyan, 'r_{i,t}(\\theta)')} = \\frac{\\pi_{\\theta}(y_{i,t} \\mid x, y_{i,<t})}{\\pi_{\\mathrm{old}}(y_{i,t} \\mid x, y_{i,<t})}`;
  tex(g, eq22, 960, 268, 26, {a: clamp(eq22W) * mix(1, 0.35, fp4On * 0.5), write: eq22W});

  // ── Bottom-Left: Clean Matte Clipped Importance-Ratio Plot ──
  const plotDim = dimTo(1 - fp4On * 0.65, 0.24);
  const ox = 216, oy = 758, pw = 768, ph = 390;
  axes2D(g, ox, oy, pw, ph, base * plotDim, {gridY: 4, gridAlpha: 0.26});

  const rMax = 2.4;
  const cVal = 1.45;
  const xOfR = (r: number) => ox + (r / rMax) * pw;
  const yOfW = (w: number) => oy - (w / rMax) * ph;

  // Axis labels
  tex(g, col(P.cyan, 'r_{i,t}(\\theta)'), ox + pw - 16, oy + 38, 22, {a: base * plotDim, align: 'right'});
  ink(g, 'Weight', ox + 16, oy - ph - 20, 20, base * plotDim, P.gloss, 'left');

  // Unclipped diagonal y = r (quiet dashed line)
  g.line([xOfR(0), yOfW(0), xOfR(rMax), yOfW(rMax)], P.axis, 1.6, base * plotDim * 0.55, false, false, true);

  // Horizontal threshold hairline c
  const cy = yOfW(cVal);
  const cxClip = xOfR(cVal);
  g.line([ox, cy, ox + pw, cy], P.gold, 1.8, base * plotDim * 0.85, false, false, true);
  tex(g, col(P.gold, 'c'), ox - 20, cy, 24, {a: base * plotDim, align: 'right'});
  tex(g, col(P.gold, 'c'), cxClip, oy + 28, 22, {a: base * plotDim});
  g.line([cxClip, oy, cxClip, cy], P.gold, 1.2, base * plotDim * 0.45, false, false, true);

  // Crisp luminous cyan clipped curve min(r, c) + subtle jewel-gradient fill beneath
  const curvePts: XY[] = [
    [xOfR(0), yOfW(0)],
    [cxClip, cy],
    [xOfR(rMax), cy],
  ];
  const tracedCurve = trace(curvePts, Math.max(0.35, clipT));
  if (tracedCurve.length >= 2) {
    const endPt = tracedCurve[tracedCurve.length - 1];
    g.poly([[xOfR(0), yOfW(0)], ...tracedCurve, [endPt[0], yOfW(0)]], {
      fill: P.lightCyan,
      fill2: P.blue,
      a: base * plotDim,
      fillAlpha: 0.14,
      st: 0,
      main: false,
    });
    g.path(tracedCurve, P.cyan, 3.6, base * plotDim, true);
  }

  // Travelling ratio dot climbing r and physically clamping flat along c
  const probeU = mix(0.18, 0.92, ramp(f, 740, 560));
  const probeR = probeU * rMax;
  const probeW = Math.min(probeR, cVal);
  const px = xOfR(probeR);
  const pyClip = yOfW(probeW);
  const pyRaw = yOfW(probeR);

  // Crisp dashed orthogonal projection hairlines tracking the active ratio dot
  projHairlines(g, px, pyClip, ox, oy, P.cyan, base * plotDim * 0.38);

  if (probeR > cVal + 0.02) {
    // Show clipped excess above c with crisp coral hairline; place label cleanly above top gridline
    g.line([px, pyRaw, px, pyClip], P.coral, 2.0, base * plotDim * 0.85, false, false, true);
    focalDot(g, px, pyRaw, 5.5, P.coral, base * plotDim * 0.82, {glow: 5, main: false, core: false});
    ink(g, 'Upper-Clipped', ox + pw, oy - ph - 20, 20, base * plotDim, P.coral, 'right', 'anchor', 700);
  }
  focalDot(g, px, pyClip, 8.5, P.cyan, base * plotDim, {glow: 7, main: true});

  // ── Bottom-Right: Jewel-Gradient FP4 Precision Bucket Alignment ──
  const fpA = base * dimTo(fp4On, 0.24);
  const rx0 = 1140, rx1 = 1710;
  const trainY = 508, inferY = 648;
  const alignT = ramp(f, 1850, 96);

  ink(g, 'FP4 RL Training', rx0, trainY - 40, 22, fpA, P.cyan, 'left', 'anchor', 700);
  ink(g, 'FP4 Online Inference', rx0, inferY + 40, 22, fpA, P.green, 'left', 'anchor', 700);

  g.line([rx0, trainY, rx1, trainY], P.cyan, 2.2, fpA, false, true);
  g.line([rx0, inferY, rx1, inferY], P.green, 2.2, fpA, false, true);

  // 9 discrete FP4 quantization jewel bars gliding into exact 1-to-1 vertical alignment
  const N_TICKS = 9;
  for (let i = 0; i < N_TICKS; i++) {
    const u = (i + 0.5) / N_TICKS;
    const txInfer = mix(rx0 + 28, rx1 - 28, u);
    const drift = (i % 2 === 0 ? 1 : -1) * 18 * (1 - alignT);
    const txTrain = txInfer + drift;

    gradBox(g, [txTrain - 9, trainY - 15, 18, 30], P.lightCyan, P.blue, fpA, {
      dir: 'y',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.1,
      main: true,
    });
    gradBox(g, [txInfer - 9, inferY - 15, 18, 30], P.green, P.cyan, fpA, {
      dir: 'y',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.1,
      main: true,
    });
    g.line([txTrain, trainY + 18, txInfer, inferY - 18], P.gold, 1.2, fpA * mix(0.25, 0.82, alignT), false, false, true);
  }
  ink(g, 'Zero Precision Mismatch', (rx0 + rx1) * 0.5, inferY + 90, 21, fpA * alignT, P.gold, 'center', 'anchor', 700);

  cite(g, 'Eq 21–22, CISPO + FP4', base);
};

// ── Scene 3: LM Head Softmax Residual Drift Question (Eq 23 · QUESTION) ─────
export const lmHeadDriftQuestion: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.01, ramp(f, 900, 1200)), 0, 0, [960, 440]);

  // Beat timings (stableFrames = [1093, 1956], holdFrames = 180 after f = 2301)
  const optDim = dimTo(1 - ramp(f, 860, 40) * 0.65, 0.35);
  const muonOn = ramp(f, 408, 36);
  const adamOn = ramp(f, 612, 36);
  const eq23W = ramp(f, 860, 48); // done at f = 908 (well before 1093)
  const unsampW = ramp(f, 1400, 46); // done at f = 1446 (well before 1956)
  const blowUp = ramp(f, 1974, 170); // why@1974 -> blow up@2010 -> drift@2184
  const askOn = ramp(f, 2010, 42);

  // ── Top Quiet Inline Optimizer Assignment (ZERO boxes!) ──
  ink(g, '2D Backbone → Muon', 890, 64, 22, Math.max(base * 0.3, muonOn) * optDim, P.cyan, 'right', 'anchor', 700);
  g.line([920, 50, 920, 78], P.axis, 1.4, base * optDim * 0.65);
  ink(g, 'Emb, Norm, LM Head → AdamW', 950, 64, 22, Math.max(base * 0.3, adamOn) * optDim, P.coral, 'left', 'anchor', 700);

  // ── Centered Hero Floating LaTeX Eq 23 (y = 154) ──
  const eq23Lead = `g_{t,k} = -A_{t}(\\mathbf{1}[y_{t} = k] - `;
  const eq23Pi = `\\pi_{\\theta}(k \\mid x, y_{<t})`;
  const eq23 =
    `g_{t,k} = -A_{t}\\!\\left(${col(P.cyan, '\\mathbf{1}[y_{t} = k]')} - ` +
    `${col(P.coral, eq23Pi)}\\right) h_{t}`;
  const eq23Size = 38;
  tex(g, eq23, 960, 154, eq23Size, {a: clamp(eq23W), write: eq23W});

  // Thin 1.5px Manim SurroundingRectangle spotlighting the residual softmax probability term
  const piSpot = ramp(f, 1450, 32) * fall(f, 1950, 34);
  if (piSpot > 0.01) {
    const w23 = texW(eq23, eq23Size);
    const wLead = texW(eq23Lead, eq23Size);
    const wPi = texW(eq23Pi, eq23Size);
    surround(g, [960 - w23 * 0.5 + wLead - 6, 154 - 30, wPi + 12, 60], P.yellow, piSpot, 1.5);
  }

  // Clean unboxed two-case split right below Eq 23 (y = 244)
  const sampA = ramp(f, 1140, 36);
  tex(g, `${col(P.cyan, 'k = y_{t}')}:\\; -A_{t}(1 - \\pi_{\\theta})h_{t}`, 560, 244, 24, {
    a: sampA * dimTo(1 - unsampW * 0.55, 0.24),
  });
  tex(g, `${col(P.coral, 'k \\neq y_{t}')}:\\; +A_{t}\\,${col(P.coral, '\\pi_{\\theta}(k)')}\\,h_{t}`, 1340, 244, 24, {
    a: clamp(unsampW),
    write: unsampW,
  });

  // ── Centerpiece: 3D Perspective Vocabulary Skyline (y = 336..712, strictly clear of (960, 843)!) ──
  const BX0 = 188, BX1 = 1732, BY_TOP = 336, BY_BASE = 712;
  const BW = BX1 - BX0;
  const BH = BY_BASE - BY_TOP;

  // Subtle 3D perspective floor horizon receding behind the vocabulary skyline
  const vocabCam = makeCam3D({
    yaw: -0.05 + 0.03 * Math.sin(f * 0.005),
    pitch: 0.34,
    dist: 6.2,
    cx: 960,
    cy: 642,
    scale: 880,
    target: [0, 0, 0],
  });
  drawGrid3D(g, vocabCam, {
    xRange: [-3.8, 3.8],
    yRange: [-0.95, 0.95],
    z: 0,
    stepX: 0.76,
    stepY: 0.475,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.16 * base,
    borderAlpha: 0.20 * base,
    st: 1.0,
    main: false,
  });

  // 4 ultra-quiet 1px horizontal hairlines (94px lanes: 336, 430, 524, 618)
  for (let i = 1; i <= 4; i++) {
    const hy = BY_BASE - (BH * i) / 4;
    g.line([BX0, hy, BX1, hy], P.axis, 1, base * 0.26, false, i === 4);
  }
  // Crisp white baseline
  g.line([BX0, BY_BASE, BX1, BY_BASE], P.white, 1.8, base * 0.92, false, true);

  // 44 jewel-gradient bars across vocabulary (index 5 = sampled token y_t; 43 others = unsampled)
  const N_BARS = 44;
  const SAMP_IDX = 5;
  const step = BW / N_BARS;
  const barW = step - 7;

  for (let i = 0; i < N_BARS; i++) {
    const x = BX0 + i * step + 3.5;
    if (i === SAMP_IDX) {
      const h = 296 * Math.max(base * 0.5, sampA);
      // Spotlight dimming gently lowers sampled bar once coral drift explodes
      const aSamp = base * mix(1, 0.58, blowUp);
      gradBox(g, [x - 1, BY_BASE - h, barW + 2, h], P.lightCyan, P.blue, aSamp, {
        dir: 'y',
        fillAlpha: 0.92,
        line: P.white,
        st: 1.4,
        main: true,
      });
      focalDot(g, x + barW * 0.5, BY_BASE - h, 5.2, P.cyan, aSamp, {glow: 6, main: false});
      tex(g, col(P.cyan, 'y_{t}'), x + barW * 0.5, BY_BASE - h - 24, 24, {a: aSamp});
      ink(g, 'Sampled', x + barW * 0.5, BY_BASE - h - 54, 20, aSamp * 0.85, P.gloss);
    } else {
      const tinyH = 4 + 5 * hash(i, 3);
      const wave = 0.78 + 0.22 * Math.sin(f * 0.065 + i * 0.42);
      const tallH = (118 + 68 * hash(i, 7)) * wave;
      const h = mix(tinyH, tallH, blowUp);

      // Smooth dual-layer alpha cross-fade from faint cyan ripples to luminous coral->orange bars
      const restA = base * (1 - blowUp * 0.8);
      if (restA > 0.01) {
        gradBox(g, [x, BY_BASE - h, barW, h], P.lightCyan, P.blue, restA * 0.55, {
          dir: 'y',
          fillAlpha: 0.72,
          line: P.cyan,
          st: 0.9,
          main: false,
        });
      }
      if (blowUp > 0.01) {
        gradBox(g, [x, BY_BASE - h, barW, h], P.coral, P.orange, blowUp * 0.92, {
          dir: 'y',
          fillAlpha: 0.88,
          line: P.white,
          st: 1.1,
          main: true,
        });
      }
    }
  }

  // Axis caption right under baseline (y = 740, leaving y = 760..890 wide open for (960, 831) ring!)
  ink(g, 'Vocabulary Tokens', BX0, BY_BASE + 28, 20, base * 0.75, P.gloss, 'left');
  ink(g, 'Unsampled Tokens', BX1, BY_BASE + 28, 20, Math.max(base * 0.35, unsampW), P.coral, 'right');

  // Floating quiet label strictly inside 430..524 inter-gridline lane; fades out before question arrives
  const microA = unsampW * fall(f, 1940, 32);
  if (microA > 0.01) {
    ink(g, 'Microscopic Residuals', 1180, 476, 24, microA, P.gloss);
  }
  // Gold Question prompt strictly inside 336..430 inter-gridline lane
  if (askOn > 0.01) {
    ink(g, 'Why Do Tiny Residuals Blow Up Under AdamW?', 1170, 366, 27, askOn, P.gold, 'center', 'question', 700);
    ink(g, '微小残差为何在 AdamW 下放大为全词表漂移？', 1170, 404, 21, askOn * 0.92, P.white, 'center', 'question');
  }
};

// ── Scene 4: AdamW Selective Epsilon Damping & FP4 Stability (Eq 24) ────────
export const adamwEpsilonReveal: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.01, ramp(f, 1272, 1000)), 0, 0, [960, 450]);

  // Beat timings (stableFrames = [1136, 2079] — ZERO half-written tex!)
  const eq24W = ramp(f, 150, 48); // done at f = 198 (far before 1136)
  const trapOn = ramp(f, 438, 40);
  const fixT = ramp(f, 1272, 160); // epsilon glides smoothly right: 10^-8.3 -> 10^-5.0
  const dampOn = ramp(f, 1660, 44);
  const fp4On = ramp(f, 2004, 44);
  const masterOn = ramp(f, 2214, 40);
  const stochOn = ramp(f, 2340, 40);

  // ── Top Floating Hero LaTeX Eq 24 (ε strictly OUTSIDE \sqrt{\hat{v}_k^{(s)}}!) ──
  const eq24 =
    `\\Delta w_{k}^{(s)} = -\\eta_{s}\\,\\frac{\\hat{m}_{k}^{(s)}}{\\sqrt{\\hat{v}_{k}^{(s)}} + ${col(P.gold, '\\varepsilon')}}`;
  const eq24Y = 104;
  const eq24Size = 42;
  tex(g, eq24, 960, eq24Y, eq24Size, {a: clamp(eq24W), write: eq24W});

  // Thin 1.5px yellow SurroundingRectangle spotlighting \varepsilon as the fix arrives
  const epsSpot = ramp(f, 1240, 32) * fall(f, 1980, 40);
  if (epsSpot > 0.01) {
    const w24 = texW(eq24, eq24Size);
    surround(g, [960 + w24 * 0.5 - 50, eq24Y + 4, 52, 52], P.yellow, epsSpot, 1.5);
  }

  // Concise floating regime equation cleanly >= 36px below Eq 24 (zero fade overlap!)
  const trapA = trapOn * fall(f, 1254, 24); // hits 0 at f = 1278
  const fixFormulaA = ramp(f, 1296, 36); // starts at f = 1296 (strictly after trapA = 0!)
  if (trapA > 0.01) {
    tex(g, `\\varepsilon \\ll \\sqrt{\\hat{v}} \\implies \\frac{\\hat{m}}{\\sqrt{\\hat{v}} + \\varepsilon} \\approx ${col(P.coral, '\\pm 1')}`, 960, 246, 24, {
      a: trapA,
    });
  }
  if (fixFormulaA > 0.01) {
    tex(g, `${col(P.coral, '\\mathrm{Residual}')} \\ll ${col(P.gold, '\\varepsilon')} \\ll ${col(P.green, '\\mathrm{Signal}')}`, 960, 246, 26, {
      a: fixFormulaA,
    });
  }

  // ── Left/Center: Living Log-Scale Gain Curve + Collapsing Coral Bars ──
  const plotDim = dimTo(1 - fp4On * 0.55, 0.38);
  const ox = 186, oy = 748, pw = 1030, ph = 408;
  axes2D(g, ox, oy, pw, ph, base * plotDim, {gridY: 4, gridAlpha: 0.25});

  mono(g, '1.0', ox - 18, oy - ph, 20, base * plotDim * 0.8, P.gloss, 'right');
  mono(g, '0.5', ox - 18, oy - ph * 0.5, 20, base * plotDim * 0.8, P.gloss, 'right');
  ink(g, 'Effective Gain', ox + 14, oy - ph - 22, 20, base * plotDim, P.cyan, 'left');

  const logMin = -9, logMax = -1;
  const xAtLog = (lg: number) => ox + pw * ((lg - logMin) / (logMax - logMin));

  for (let exp = -9; exp <= -1; exp += 2) {
    const tx = xAtLog(exp);
    g.line([tx, oy - 5, tx, oy + 5], P.white, 1.5, base * plotDim * 0.8);
    tex(g, `10^{${exp}}`, tx, oy + 32, 20, {a: base * plotDim * 0.85, color: P.gloss});
  }
  tex(g, `\\sqrt{\\hat{v}_{k}^{(s)}}`, ox + pw + 18, oy + 4, 22, {a: base * plotDim, align: 'left'});

  // Current epsilon glides continuously from 10^-8.3 (trap) -> 10^-5.0 (selective damping)
  const epsLog = mix(-8.3, -5.0, fixT);
  const epsVal = Math.pow(10, epsLog);
  const epsX = xAtLog(epsLog);

  // 10 coral->orange residual bars (10^-8.2 .. 10^-6.6) physically flattening as ε glides right!
  for (let i = 0; i < 10; i++) {
    const lg = mix(-8.2, -6.6, i / 9);
    const s = Math.pow(10, lg);
    const gain = s / (s + epsVal);
    const bx = xAtLog(lg) - 8;
    const bh = Math.max(3, ph * gain);
    gradBox(g, [bx, oy - bh, 16, bh], P.coral, P.orange, base * plotDim * 0.90, {
      dir: 'y',
      fillAlpha: 0.86,
      line: P.white,
      st: 1.0,
      main: true,
    });
  }

  // 8 bright green->cyan signal bars (10^-3.4 .. 10^-1.8) staying completely untouched at 1.0!
  for (let i = 0; i < 8; i++) {
    const lg = mix(-3.4, -1.8, i / 7);
    const s = Math.pow(10, lg);
    const gain = s / (s + epsVal);
    const bx = xAtLog(lg) - 9;
    const bh = ph * gain;
    gradBox(g, [bx, oy - bh, 18, bh], P.green, P.cyan, base * plotDim * 0.92, {
      dir: 'y',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.1,
      main: true,
    });
  }

  // Smooth luminous cyan transfer curve G(s) = s / (s + ε)
  const curvePts: XY[] = Array.from({length: 65}, (_, i) => {
    const lg = mix(logMin, logMax, i / 64);
    const s = Math.pow(10, lg);
    const gain = s / (s + epsVal);
    return [xAtLog(lg), oy - ph * gain] as XY;
  });
  g.path(curvePts, P.cyan, 3.4, base * plotDim, true);

  // Crisp vertical golden gate line ε + dashed half-gain projection hairline to G = 0.5
  g.line([epsX, oy, epsX, oy - ph - 8], P.gold, 2.8, base * plotDim, false, true);
  g.line([ox, oy - ph * 0.5, epsX, oy - ph * 0.5], P.gold, 1.2, base * plotDim * 0.52, false, false, true);
  focalDot(g, epsX, oy - ph * 0.5, 7.5, P.gold, base * plotDim, {glow: 7, main: false});
  tex(g, col(P.gold, '\\varepsilon'), epsX + 20, oy - ph * 0.5 - 24, 28, {a: base * plotDim});

  // Clean direct annotations
  ink(g, 'Residuals', xAtLog(-7.4), oy - ph - 18, 20, base * plotDim, P.coral, 'center', 'anchor', 700);
  ink(g, 'Damped → 0', xAtLog(-7.4), oy - 64, 20, dampOn * plotDim, P.green, 'center', 'anchor', 700);
  ink(g, 'Informative Signal', xAtLog(-2.6), oy - ph - 18, 20, base * plotDim, P.green, 'center', 'anchor', 700);

  // ── Right: Two Jewel-Gradient FP4 Stability Toggles (ZERO outer container walls!) ──
  const tx = 1368;
  const fpA = base * dimTo(fp4On, 0.24);
  ink(g, 'FP4 Update Stability', tx, 344, 22, fpA, P.white, 'left', 'anchor', 700);
  ink(g, '低精度更新稳定开关', tx, 376, 20, fpA * 0.78, P.gloss, 'left');

  // Toggle 1: High-Precision SFT Master Weights
  const drawToggle = (y: number, active: number, en: string, zh: string) => {
    const ta = fpA * dimTo(active, 0.65);
    const trackW = 54, trackH = 26;
    g.rect([tx, y - trackH * 0.5, trackW, trackH], P.axis, 1.5, ta * (1 - active * 0.6), true);
    if (active > 0.01) {
      gradBox(g, [tx, y - trackH * 0.5, trackW, trackH], P.cyan, P.green, ta * active, {
        dir: 'x',
        fillAlpha: 0.86,
        line: P.white,
        st: 1.2,
        main: true,
      });
    }
    const knobX = mix(tx + 13, tx + trackW - 13, active);
    g.dot(knobX, y, 9, P.white, ta);
    ink(g, en, tx + 72, y - 10, 21, ta, P.white, 'left', 'anchor', 700);
    ink(g, zh, tx + 72, y + 18, 20, ta * 0.85, P.gloss, 'left');
  };

  drawToggle(458, masterOn, 'High-Precision SFT Master', '高精度主权重承接更新');
  // Subtle micro-diagram beneath Toggle 1
  const mA = fpA * Math.max(0.35, masterOn);
  mono(g, 'BF16 / FP32', tx + 72, 514, 20, mA, P.cyan, 'left');
  g.line([tx + 216, 514, tx + 266, 514], P.gold, 2.0, mA, true);
  mono(g, 'FP4', tx + 280, 514, 20, mA, P.green, 'left');

  drawToggle(614, stochOn, 'Stochastic Rounding', '随机舍入无偏进位');
  // Subtle micro-diagram beneath Toggle 2: quantization grid ticks + probabilistic arc
  const sA = fpA * Math.max(0.35, stochOn);
  const qx0 = tx + 72, qx1 = tx + 332, qy = 694;
  g.line([qx0, qy, qx1, qy], P.white, 1.6, sA * 0.85);
  g.line([qx0, qy - 12, qx0, qy + 12], P.cyan, 2.2, sA);
  g.line([qx1, qy - 12, qx1, qy + 12], P.green, 2.2, sA);
  const uPos = mix(qx0 + 54, qx0 + 116, 0.5 + 0.5 * Math.sin(f * 0.045));
  focalDot(g, uPos, qy, 6.2, P.gold, sA, {glow: 6, main: false});
  g.bezier([uPos, qy - 8], [uPos + 40, qy - 48], [qx1 - 42, qy - 48], [qx1 - 2, qy - 12], P.green, {
    st: 2.0,
    a: sA,
    arrow: true,
  });
  ink(g, 'k', qx0, qy + 26, 20, sA * 0.8, P.cyan);
  ink(g, 'k + 1', qx1, qy + 26, 20, sA * 0.8, P.green);

  cite(g, 'Eq 24, AdamW ε Damping', base);
};
