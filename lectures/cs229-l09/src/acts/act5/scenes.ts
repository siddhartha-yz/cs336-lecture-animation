// Stanford CS229 Spring 2026 · Lecture 9 · Act 5 (Full Backpropagation for MLPs — Algorithm 3)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero Chinese/CJK on canvas (pure math notation + sparse 1-3 word English labels)
//   - Zero jitter (100% locked 2D camera, bounded one-way settles, 60-frame static-shimmer = 0)
//   - Zero PPT headers, zero bottom banners, zero bilingualAnchor(), zero g.glass()
//   - Zero cotton-paper plates in Act 5 (all 10 scenes on pure velvet black #000000)
//   - Question #4 (s09 batch_rank_and_vectorization_question) keeps (960, 831) 100% clear for 180f gold arc
//   - Cinema 3D mathematical stages on s09 (isolated Rank-1 surfaces) and s10 (Rank-1 -> High-Rank fusion)
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  CONCRETE_MLP_CHAIN,
  GPU_COLS,
  GPU_ROWS,
  HEALTHY_AMPS,
  LOGISTIC_ERR_SAMPLE,
  LOGISTIC_P_SAMPLE,
  LOGISTIC_Y_SAMPLE,
  LOGISTIC_Z_SAMPLE,
  OUTER_AK,
  OUTER_DZ,
  VANISHING_AMPS,
  batchHighRankSurface,
  gpuCoreWakeDelay,
  outerProductCell,
  rankOneSurface,
  sampleSurfaceCurve,
  sigmoid,
  sigmoidPrime,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE compliant)
// ---------------------------------------------------------------------------

function drawCirclePoly(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0.14,
    glow = 0,
    segs = 36,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawMedallion(
  g: Stage,
  x: number,
  y: number,
  r: number,
  {
    latex,
    color,
    a = 1,
    texSize = 26,
    glow = 8,
    fillAlpha = 0.16,
    main = false,
    texColor = P.white,
  }: {
    latex: string;
    color: string;
    a?: number;
    texSize?: number;
    glow?: number;
    fillAlpha?: number;
    main?: boolean;
    texColor?: string;
  },
): void {
  if (a <= 0.005) return;
  drawCirclePoly(g, x, y, r, {fill: P.bg, a, fillAlpha: 1, main: false});
  drawCirclePoly(g, x, y, r, {fill: color, line: color, st: 2.5, a, fillAlpha, glow, main});
  g.tex(latex, x, y, texSize, 'formula', {color: texColor, a, glow: glow > 0 ? glow * 0.45 : 0});
}

function drawVectorColumn(
  g: Stage,
  cx: number,
  cy: number,
  h: number,
  w: number,
  nCells: number,
  color: string,
  {
    a = 1,
    glow = 0,
    main = true,
    values,
  }: {
    a?: number;
    glow?: number;
    main?: boolean;
    values?: readonly number[];
  } = {},
): void {
  if (a <= 0.005) return;
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  g.rect([x0, y0, w, h], color, 2.0, a * 0.9, main, false, glow);
  const cellH = h / nCells;
  for (let i = 0; i < nCells; i++) {
    const val = values ? Math.abs(values[i % values.length]) : 0.42 + 0.36 * ((i * 7 + 3) % 5) / 4;
    const pad = Math.min(4, cellH * 0.14);
    g.data(
      [x0 + 4, y0 + i * cellH + pad, w - 8, Math.max(4, cellH - pad * 2)],
      color,
      a * (0.24 + 0.58 * clamp(val)),
      glow * 0.35,
    );
  }
}

function drawMatrixBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  cols: number,
  color: string,
  color2: string,
  {
    a = 1,
    glow = 0,
    main = true,
    gridAlpha = 0.35,
  }: {
    a?: number;
    glow?: number;
    main?: boolean;
    gridAlpha?: number;
  } = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], color, color2, {
    dir: 'x',
    line: color,
    st: 2.0,
    a: a * 0.24,
    glow,
    main,
  });
  g.rect([x, y, w, h], color, 2.1, a * 0.92, main, false, glow * 0.7);
  if (gridAlpha > 0) {
    for (let r = 1; r < rows; r++) {
      const ry = y + (h * r) / rows;
      g.line([x + 2, ry, x + w - 2, ry], color, 1.0, a * gridAlpha, false, false);
    }
    for (let c = 1; c < cols; c++) {
      const cx = x + (w * c) / cols;
      g.line([cx, y + 2, cx, y + h - 2], color, 1.0, a * gridAlpha, false, false);
    }
  }
}

function drawPulseDot(
  g: Stage,
  p0: Point,
  p1: Point,
  t: number,
  color: string,
  a = 1,
): void {
  if (t <= 0.01 || t >= 0.99 || a <= 0.005) return;
  const env = Math.sin(clamp(t) * Math.PI);
  const px = mix(p0[0], p1[0], t);
  const py = mix(p0[1], p1[1], t);
  drawGlowDot(g, px, py, 6.5, color, {a: a * env, glow: 14});
}

function drawCheckMark(g: Stage, x: number, y: number, r: number, color: string, a: number): void {
  if (a <= 0.005) return;
  g.path(
    [
      [x - r * 0.55, y + r * 0.02],
      [x - r * 0.1, y + r * 0.48],
      [x + r * 0.65, y - r * 0.45],
    ],
    color,
    3.0,
    a,
    false,
    false,
    8,
  );
}

// ===========================================================================
// s01 · mlp_architecture_forward_eqs (3068f) — r-Layer MLP & Forward Eq. 7.76
// ===========================================================================
function mlpArchitectureForwardEqs(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSnap = on(b, 'mlpSnap', 54);
  const wEq776 = on(b, 'eq776', 54);
  const tInX = on(b, 'inputX', 48);
  const tL1Z = on(b, 'layer1Z', 56);
  const tL1A = on(b, 'layer1A', 54);
  const tL2 = on(b, 'layer2', 64);
  const tLR = on(b, 'layerR', 68);
  const tLoss = on(b, 'lossJ', 54);

  // Subtle architectural baseline anchor for stable framing
  const baseA = Math.max(intro * 0.42, tSnap * 0.85);

  // --- Top Eq. 7.76 Alternating Forward Rule (Single color-coded g.tex lines) ---
  if (wEq776 > 0.005) {
    g.tex(
      `\\textcolor{${P.lightCyan}}{z^{[k]}} = \\mathrm{MM}\\bigl(\\textcolor{${P.cyan}}{W^{[k]}},\\, \\textcolor{${P.cyan}}{b^{[k]}};\\, \\textcolor{${P.gold}}{a^{[k-1]}}\\bigr) = \\textcolor{${P.cyan}}{W^{[k]}} \\textcolor{${P.gold}}{a^{[k-1]}} + \\textcolor{${P.cyan}}{b^{[k]}}`,
      960,
      102,
      36,
      'formula',
      {a: clamp(wEq776 * 1.7), write: wEq776, glow: 8},
    );
    g.tex(
      `\\textcolor{${P.gold}}{a^{[k]}} = \\textcolor{${P.green}}{\\sigma}(\\textcolor{${P.lightCyan}}{z^{[k]}}), \\qquad \\textcolor{${P.coral}}{J} = \\textcolor{${P.coral}}{\\ell_{\\mathrm{logistic}}}(\\textcolor{${P.lightCyan}}{z^{[r]}},\\, y)`,
      960,
      176,
      34,
      'formula',
      {a: clamp(wEq776 * 1.6), write: wEq776, glow: 6},
    );
    safeText(g, 'Forward Eq. 7.76', 1735, 102, 22, 'anchor', {
      color: P.gloss,
      a: wEq776 * 0.85,
    });
  }

  // --- Main Horizontal r-Layer MLP Pipeline (y = 472, x = 105..1815) ---
  const cy = 472;
  const xIn = 128;
  const xMM1 = 300;
  const xZ1 = 468;
  const xSig1 = 590;
  const xA1 = 712;
  const xMM2 = 880;
  const xZ2 = 1044;
  const xSig2 = 1152;
  const xDots = 1254;
  const xARm1 = 1358;
  const xMMr = 1506;
  const xZr = 1630;
  const xLoss = 1724;
  const xJ = 1824;

  // Stage 0: Input x = a^[0]
  const aIn = Math.max(baseA, tInX);
  drawVectorColumn(g, xIn, cy, 172, 40, 4, P.cyan, {
    a: aIn,
    glow: 12 * tInX,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x} = \\textcolor{${P.gold}}{a^{[0]}}`, xIn, cy - 118, 28, 'formula', {
    a: aIn,
  });
  safeText(g, 'r-Layer MLP', xIn + 22, cy + 122, 22, 'anchor', {
    color: P.gloss,
    a: baseA * 0.85,
  });

  // Wire x -> MM1
  g.line([xIn + 24, cy, xMM1 - 68, cy], P.cyan, 2.8, Math.max(baseA * 0.7, tL1Z), true, false, false, 8 * tL1Z);
  drawPulseDot(g, [xIn + 24, cy], [xMM1 - 68, cy], onAt(b, 1242, 46), P.cyan);

  // Layer 1: MM1 -> z^[1] -> sigma -> a^[1]
  const aL1 = Math.max(baseA * 0.78, tL1Z);
  g.gradRect([xMM1 - 64, cy - 52, 128, 104], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: aL1 * 0.88,
    glow: 12 * tL1Z,
    main: true,
  });
  g.tex(`\\mathrm{MM}_1`, xMM1, cy, 28, 'formula', {color: P.white, a: aL1});

  // Parameters W^[1], b^[1] rising cleanly from below
  const pY = 716;
  g.line([xMM1, pY - 36, xMM1, cy + 56], P.cyan, 2.2, aL1 * 0.85, true, false, true);
  g.rect([xMM1 - 64, pY - 32, 128, 56], P.cyan, 1.8, aL1 * 0.78, true);
  g.tex(`\\textcolor{${P.cyan}}{W^{[1]},\\, b^{[1]}}`, xMM1, pY - 4, 24, 'formula', {a: aL1});

  // Wire MM1 -> z^[1]
  g.line([xMM1 + 66, cy, xZ1 - 24, cy], P.lightCyan, 2.8, aL1, true, false, false, 8 * tL1Z);
  drawPulseDot(g, [xMM1 + 66, cy], [xZ1 - 24, cy], onAt(b, 1340, 44), P.lightCyan);

  drawVectorColumn(g, xZ1, cy, 188, 36, 5, P.lightCyan, {
    a: aL1,
    glow: 12 * tL1Z,
    main: true,
  });
  g.tex(`\\textcolor{${P.lightCyan}}{z^{[1]}}`, xZ1, cy - 124, 28, 'formula', {a: aL1});

  // Wire z^[1] -> sigma1 -> a^[1]
  const aL1Post = Math.max(baseA * 0.72, tL1A);
  g.line([xZ1 + 20, cy, xSig1 - 38, cy], P.green, 2.8, aL1Post, true, false, false, 8 * tL1A);
  drawMedallion(g, xSig1, cy, 34, {
    latex: '\\sigma',
    color: P.green,
    a: aL1Post,
    texSize: 30,
    glow: 12 * tL1A,
    main: true,
    texColor: P.green,
  });
  g.line([xSig1 + 36, cy, xA1 - 22, cy], P.gold, 2.8, aL1Post, true, false, false, 8 * tL1A);
  drawPulseDot(g, [xSig1 + 36, cy], [xA1 - 22, cy], onAt(b, 1840, 44), P.gold);

  drawVectorColumn(g, xA1, cy, 188, 36, 5, P.gold, {
    a: aL1Post,
    glow: 12 * tL1A,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{a^{[1]}}`, xA1, cy - 124, 28, 'formula', {a: aL1Post});

  // Layer 2: MM2 -> z^[2] -> sigma2
  const aL2 = Math.max(baseA * 0.65, tL2);
  g.line([xA1 + 20, cy, xMM2 - 66, cy], P.cyan, 2.8, aL2, true, false, false, 8 * tL2);
  g.gradRect([xMM2 - 62, cy - 52, 124, 104], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: aL2 * 0.88,
    glow: 12 * tL2,
    main: true,
  });
  g.tex(`\\mathrm{MM}_2`, xMM2, cy, 28, 'formula', {color: P.white, a: aL2});
  g.line([xMM2, pY - 36, xMM2, cy + 56], P.cyan, 2.2, aL2 * 0.85, true, false, true);
  g.rect([xMM2 - 64, pY - 32, 128, 56], P.cyan, 1.8, aL2 * 0.78, true);
  g.tex(`\\textcolor{${P.cyan}}{W^{[2]},\\, b^{[2]}}`, xMM2, pY - 4, 24, 'formula', {a: aL2});

  g.line([xMM2 + 64, cy, xZ2 - 22, cy], P.lightCyan, 2.8, aL2, true, false, false, 8 * tL2);
  drawVectorColumn(g, xZ2, cy, 148, 34, 4, P.lightCyan, {
    a: aL2,
    glow: 10 * tL2,
    main: true,
  });
  g.tex(`\\textcolor{${P.lightCyan}}{z^{[2]}}`, xZ2, cy - 104, 28, 'formula', {a: aL2});

  g.line([xZ2 + 19, cy, xSig2 - 34, cy], P.green, 2.6, aL2, true);
  drawMedallion(g, xSig2, cy, 30, {
    latex: '\\sigma',
    color: P.green,
    a: aL2,
    texSize: 28,
    glow: 10 * tL2,
    main: true,
    texColor: P.green,
  });

  // Continuation ellipsis dots
  const aLR = Math.max(baseA * 0.6, tLR);
  for (let d = -1; d <= 1; d++) {
    g.dot(xDots + d * 20, cy, 4.2, P.gloss, aLR * 0.88, false, 6 * tLR);
  }

  // Layer r: a^[r-1] -> MMr -> z^[r] -> logistic -> J
  drawVectorColumn(g, xARm1, cy, 134, 32, 3, P.gold, {
    a: aLR,
    glow: 10 * tLR,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{a^{[r-1]}}`, xARm1, cy - 98, 26, 'formula', {a: aLR});

  g.line([xARm1 + 18, cy, xMMr - 58, cy], P.cyan, 2.8, aLR, true, false, false, 8 * tLR);
  g.gradRect([xMMr - 54, cy - 48, 108, 96], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: aLR * 0.88,
    glow: 12 * tLR,
    main: true,
  });
  g.tex(`\\mathrm{MM}_r`, xMMr, cy, 26, 'formula', {color: P.white, a: aLR});
  g.line([xMMr, pY - 36, xMMr, cy + 52], P.cyan, 2.2, aLR * 0.85, true, false, true);
  g.rect([xMMr - 60, pY - 32, 120, 56], P.cyan, 1.8, aLR * 0.78, true);
  g.tex(`\\textcolor{${P.cyan}}{W^{[r]},\\, b^{[r]}}`, xMMr, pY - 4, 24, 'formula', {a: aLR});

  // Scalar logit z^[r]
  g.line([xMMr + 56, cy, xZr - 24, cy], P.lightCyan, 2.8, aLR, true, false, false, 8 * tLR);
  drawMedallion(g, xZr, cy, 24, {
    latex: 'z^{[r]}',
    color: P.lightCyan,
    a: aLR,
    texSize: 22,
    glow: 10 * tLR,
    main: true,
    texColor: P.lightCyan,
  });

  // Logistic loss module & scalar J
  const aLoss = Math.max(baseA * 0.58, tLoss);
  g.line([xZr + 26, cy, xLoss - 34, cy], P.coral, 2.8, aLoss, true, false, false, 10 * tLoss);
  drawMedallion(g, xLoss, cy, 32, {
    latex: '\\ell',
    color: P.coral,
    a: aLoss,
    texSize: 30,
    glow: 14 * tLoss,
    main: true,
    texColor: P.coral,
  });
  // Label y feeding from below into logistic loss
  g.line([xLoss, cy + 94, xLoss, cy + 36], P.green, 2.2, aLoss * 0.9, true);
  g.tex(`\\textcolor{${P.green}}{y}`, xLoss, cy + 120, 28, 'formula', {a: aLoss});

  g.line([xLoss + 34, cy, xJ - 24, cy], P.coral, 2.8, aLoss, true, false, false, 12 * tLoss);
  drawGlowDot(g, xJ, cy, 18, P.coral, {a: aLoss, glow: 16 * tLoss, main: true});
  g.tex(`\\textcolor{${P.coral}}{J}`, xJ, cy - 48, 32, 'formula', {a: aLoss, glow: 8 * tLoss});

  // Luminous forward travel bar underneath showing layer sweep 1 -> r (settles at f=2900)
  const sweepProg = ease(clamp((b.frame - 1056) / 1820));
  if (sweepProg > 0.01) {
    const barY = 304;
    g.line([xIn, barY, xJ, barY], P.axis, 1.6, baseA * 0.45, false, false);
    const curX = mix(xIn, xJ, sweepProg);
    g.line([xIn, barY, curX, barY], P.cyan, 3.2, clamp(sweepProg * 3) * 0.92, true, false, false, 10);
  }
}

// ===========================================================================
// s02 · mlp_forward_cache_tape (2696f) — Dual-Track Activation Cache Tape
// ===========================================================================
function mlpForwardCacheTape(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTape = on(b, 'tapeOpen', 48);
  const tHidden = on(b, 'hiddenK', 48);
  const tZStore = on(b, 'zStore', 52);
  const tAStore = on(b, 'aStore', 52);
  const tFocus = on(b, 'focus', 48);
  const tWhy = on(b, 'whyBoth', 46);
  const wSigma = on(b, 'roleSigma', 48);
  const wOuter = on(b, 'roleOuter', 48);

  // --- Upper Compact MLP Silhouette (y = 148, visual continuity from s01) ---
  const topY = 148;
  const slots = [
    {x: 330, label: 'a^{[0]} = x', kind: 'a' as const},
    {x: 560, label: 'z^{[1]}', kind: 'z' as const},
    {x: 740, label: 'a^{[1]}', kind: 'a' as const},
    {x: 970, label: 'z^{[2]}', kind: 'z' as const},
    {x: 1150, label: 'a^{[2]}', kind: 'a' as const},
    {x: 1410, label: 'a^{[r-1]}', kind: 'a' as const},
    {x: 1620, label: 'z^{[r]}', kind: 'z' as const},
  ];
  g.line([260, topY, 1740, topY], P.axis, 2.0, intro * 0.55, true, true);
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const col = s.kind === 'z' ? P.lightCyan : P.gold;
    drawGlowDot(g, s.x, topY, 10, col, {a: intro * 0.85, glow: 8, main: true});
    g.tex(s.label, s.x, topY - 40, 24, 'formula', {color: col, a: intro * 0.9});
  }
  // Tiny operator labels between nodes
  g.tex('\\mathrm{MM}', 445, topY - 22, 20, 'formula', {color: P.cyan, a: intro * 0.65});
  g.tex('\\sigma', 650, topY - 22, 22, 'formula', {color: P.green, a: intro * 0.65});
  g.tex('\\mathrm{MM}', 855, topY - 22, 20, 'formula', {color: P.cyan, a: intro * 0.65});
  g.tex('\\sigma', 1060, topY - 22, 22, 'formula', {color: P.green, a: intro * 0.65});
  g.tex('\\cdots', 1280, topY - 22, 26, 'formula', {color: P.gloss, a: intro * 0.7});
  g.tex('\\mathrm{MM}', 1515, topY - 22, 20, 'formula', {color: P.cyan, a: intro * 0.65});
  drawGlowDot(g, 1756, topY, 11, P.coral, {a: intro * 0.85, glow: 8});
  g.tex('J', 1756, topY - 40, 26, 'formula', {color: P.coral, a: intro * 0.9});

  // --- Centerpiece: Dual-Track Activation Memory Tape (x = 130..1780, y = 330..640) ---
  const railX0 = 260;
  const railX1 = 1750;
  const zRailY = 392;
  const aRailY = 556;
  const railA = Math.max(intro * 0.5, tTape);

  // Left track labels
  safeText(g, 'Cached', 152, zRailY - 16, 22, 'anchor', {color: P.lightCyan, a: railA * 0.9});
  g.tex(`\\textcolor{${P.lightCyan}}{z^{[k]}}`, 152, zRailY + 18, 28, 'formula', {a: railA});
  safeText(g, 'Cached', 152, aRailY - 16, 22, 'anchor', {color: P.gold, a: railA * 0.9});
  g.tex(`\\textcolor{${P.gold}}{a^{[k]}}`, 152, aRailY + 18, 28, 'formula', {a: railA});

  // Upper rail (pre-activations z^[1..r])
  g.rect([railX0, zRailY - 46, railX1 - railX0, 92], P.lightCyan, 1.8, railA * 0.45, true);
  // Lower rail (post-activations a^[0..r-1])
  g.rect([railX0, aRailY - 46, railX1 - railX0, 92], P.gold, 1.8, railA * 0.45, true);

  // Drop-in memory cells for z^[k]
  const zSlots = [
    {x: 560, latex: 'z^{[1]}', cue: 540},
    {x: 970, latex: 'z^{[2]}', cue: 760},
    {x: 1320, latex: 'z^{[k]}', cue: 870},
    {x: 1620, latex: 'z^{[r]}', cue: 1300},
  ];
  for (const zs of zSlots) {
    const drop = Math.max(railA * 0.35, onAt(b, zs.cue, 46));
    const hi = Math.max(tZStore, tHidden * 0.5);
    g.line([zs.x, topY + 14, zs.x, zRailY - 48], P.lightCyan, 1.6, drop * 0.55, true, false, true);
    g.gradRect([zs.x - 66, zRailY - 34, 132, 68], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 2.0,
      a: drop * (0.45 + 0.48 * hi),
      glow: 10 * hi * (zs.latex === 'z^{[k]}' ? 1 : 0.4),
      main: true,
    });
    g.tex(zs.latex, zs.x, zRailY, 28, 'formula', {color: P.white, a: drop});
    // Green small role indicator dot on bottom edge of z slot
    if (wSigma > 0.05) {
      drawGlowDot(g, zs.x, zRailY + 46, 5.5, P.green, {a: wSigma, glow: 10});
    }
  }

  // Drop-in memory cells for a^[k]
  const aSlots = [
    {x: 330, latex: 'a^{[0]} = x', cue: 1180},
    {x: 740, latex: 'a^{[1]}', cue: 660},
    {x: 1150, latex: 'a^{[2]}', cue: 960},
    {x: 1410, latex: 'a^{[r-1]}', cue: 1040},
  ];
  for (const as of aSlots) {
    const drop = Math.max(railA * 0.35, onAt(b, as.cue, 46));
    const hi = Math.max(tAStore, tFocus * 0.6);
    g.line([as.x, topY + 14, as.x, aRailY - 48], P.gold, 1.6, drop * 0.42, true, false, true);
    g.gradRect([as.x - 74, aRailY - 34, 148, 68], P.orange, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 2.0,
      a: drop * (0.42 + 0.5 * hi),
      glow: 10 * hi * (as.latex === 'a^{[0]} = x' ? tFocus : 0.45),
      main: true,
    });
    g.tex(as.latex, as.x, aRailY, 26, 'formula', {color: P.white, a: drop});
    // Gold small role indicator dot on bottom edge of a slot
    if (wOuter > 0.05) {
      drawGlowDot(g, as.x, aRailY + 46, 5.5, P.gold, {a: wOuter, glow: 10});
    }
  }

  // --- Bottom Dual Algebraic Role Targets (y = 675..835) ---
  if (wSigma > 0.005) {
    const sx = 580;
    const sy = 760;
    g.bezier([560, zRailY + 48], [560, 670], [sx, 660], [sx, sy - 46], P.green, {
      st: 2.8,
      a: clamp(wSigma * 1.5),
      t: wSigma,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.rect([sx - 230, sy - 42, 460, 88], P.green, 2.0, wSigma * 0.82, true, false, 8 * wSigma);
    g.tex(
      `\\textcolor{${P.green}}{\\sigma'}(\\textcolor{${P.lightCyan}}{z^{[k]}}) \\odot \\frac{\\partial J}{\\partial a^{[k]}}`,
      sx,
      sy - 6,
      30,
      'formula',
      {a: clamp(wSigma * 1.7), write: wSigma},
    );
    safeText(g, 'Local Slope', sx, sy + 68, 22, 'anchor', {
      color: P.green,
      a: wSigma * 0.95,
      weight: 700,
    });
  }

  if (wOuter > 0.005) {
    const ox = 1360;
    const oy = 760;
    g.bezier([1410, aRailY + 48], [1410, 665], [ox, 665], [ox, oy - 46], P.gold, {
      st: 2.8,
      a: clamp(wOuter * 1.5),
      t: wOuter,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.rect([ox - 230, oy - 42, 460, 88], P.gold, 2.0, wOuter * 0.82, true, false, 8 * wOuter);
    g.tex(
      `\\frac{\\partial J}{\\partial z^{[k+1]}} \\,\\textcolor{${P.gold}}{a^{[k]\\top}}`,
      ox,
      oy - 6,
      32,
      'formula',
      {a: clamp(wOuter * 1.7), write: wOuter},
    );
    safeText(g, 'Outer Product', ox, oy + 68, 22, 'anchor', {
      color: P.gold,
      a: wOuter * 0.95,
      weight: 700,
    });
  }

  // Subtle center divider when both roles are contrasted
  if (tWhy > 0.05) {
    g.line([960, 682, 960, 828], P.axis, 1.5, tWhy * 0.5, false, false, true);
  }
}

// ===========================================================================
// s03 · mlp_backward_seed_logistic (2888f) — Output Seed & Sigmoid Residual
// ===========================================================================
function mlpBackwardSeedLogistic(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq777 = on(b, 'eq777', 52);
  const tSubst = on(b, 'substV', 52);
  const tFocus = on(b, 'focus', 46);
  const wEq780 = on(b, 'writeEq', 54);
  const tResid = on(b, 'residual', 58);

  // --- Top Centered Master Formula: Eq. 7.80 ---
  if (wEq780 > 0.005) {
    g.tex(
      `\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[r]}}} = B[\\ell_{\\mathrm{logistic}}, z^{[r]}](\\textcolor{${P.gold}}{1}) = \\textcolor{${P.cyan}}{\\frac{1}{1 + \\exp(-z^{[r]})}} - \\textcolor{${P.green}}{y}`,
      960,
      112,
      38,
      'formula',
      {a: clamp(wEq780 * 1.7), write: wEq780, glow: 10},
    );
    safeText(g, 'Eq. 7.80', 1785, 112, 22, 'anchor', {color: P.gloss, a: wEq780 * 0.85});
  }

  // --- Left Stage (x = 95..920, y = 260..790): Zoomed Right-End MLP Output Module ---
  const cy = 510;
  const xAr = 152;
  const xMMr = 328;
  const xZr = 504;
  const xLoss = 678;
  const xJ = 852;

  // Dim forward wire spine
  g.line([xAr + 22, cy, xMMr - 62, cy], P.cyan, 2.4, intro * 0.55, true, true);
  g.line([xMMr + 62, cy, xZr - 30, cy], P.lightCyan, 2.4, intro * 0.55, true);
  g.line([xZr + 30, cy, xLoss - 48, cy], P.lightCyan, 2.4, intro * 0.55, true);
  g.line([xLoss + 48, cy, xJ - 24, cy], P.coral, 2.4, intro * 0.55, true);

  drawVectorColumn(g, xAr, cy, 148, 36, 4, P.gold, {a: intro * 0.7, main: true});
  g.tex(`a^{[r-1]}`, xAr, cy - 104, 26, 'formula', {color: P.gold, a: intro * 0.8});

  g.gradRect([xMMr - 58, cy - 54, 116, 108], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: intro * 0.65,
    main: true,
  });
  g.tex(`\\mathrm{MM}_r`, xMMr, cy, 28, 'formula', {color: P.white, a: intro * 0.8});

  drawMedallion(g, xZr, cy, 30, {
    latex: 'z^{[r]}',
    color: P.lightCyan,
    a: intro * 0.9,
    texSize: 24,
    glow: 10 * tSubst,
    main: true,
    texColor: P.lightCyan,
  });

  drawMedallion(g, xLoss, cy, 46, {
    latex: '\\ell_{\\mathrm{log}}',
    color: P.coral,
    a: Math.max(intro * 0.85, tEq777),
    texSize: 26,
    glow: 16 * Math.max(tEq777, tFocus),
    main: true,
    texColor: P.coral,
  });
  // Ground truth y entering from below
  g.line([xLoss, cy + 124, xLoss, cy + 50], P.green, 2.6, intro * 0.88, true, true);
  g.tex(`\\textcolor{${P.green}}{y \\in \\{0, 1\\}}`, xLoss, cy + 156, 26, 'formula', {a: intro * 0.95});

  // Scalar Loss J
  drawGlowDot(g, xJ, cy, 22, P.coral, {a: Math.max(intro * 0.85, tEq777), glow: 14 * tEq777, main: true});
  g.tex(`\\textcolor{${P.coral}}{J}`, xJ, cy - 52, 34, 'formula', {a: intro});

  // Backward Seed Arc: dJ/dJ = 1 entering right backward port of logistic loss!
  if (tEq777 > 0.005) {
    g.bezier([xJ - 12, cy - 26], [800, cy - 156], [735, cy - 156], [xLoss + 24, cy - 48], P.gold, {
      st: 3.8,
      a: clamp(tEq777 * 1.5),
      t: tEq777,
      arrow: true,
      glow: 14,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial J} = 1}`, 784, cy - 196, 30, 'formula', {
      a: tEq777,
      glow: 8,
    });
    safeText(g, 'Backward Seed', 784, cy - 244, 22, 'anchor', {
      color: P.gold,
      a: tEq777 * 0.92,
      weight: 700,
    });
  }

  // Backward Error Arc emerging left from logistic loss -> z^[r]
  if (tSubst > 0.005) {
    g.bezier([xLoss - 26, cy - 48], [610, cy - 154], [556, cy - 154], [xZr + 14, cy - 34], P.coral, {
      st: 4.0,
      a: clamp(tSubst * 1.5),
      t: tSubst,
      arrow: true,
      glow: 16,
      main: true,
    });
    g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[r]}}}`, 582, cy - 196, 32, 'formula', {
      a: tSubst,
      glow: 10,
    });
  }

  // --- Right Stage (x = 1045..1815, y = 240..780): Sigmoid Probability & Residual Bar ---
  const ax = createAxes2D({
    x0: 1085,
    y0: 710,
    x1: 1790,
    y1: 280,
    xRange: [-4, 4],
    yRange: [0, 1.12],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`z^{[r]}`, 1815, 710, 26, 'formula', {color: P.gloss, a: intro * 0.9, align: 'left'});
  g.tex(`\\sigma(z^{[r]})`, 1122, 248, 26, 'formula', {color: P.cyan, a: intro * 0.9});

  // Smooth sigmoid curve
  const curveT = ease(clamp((b.frame - 120) / 140));
  drawCurve2D(g, ax, z => sigmoid(z), {
    color: P.cyan,
    st: 4.0,
    a: intro * 0.96,
    t: curveT,
    glow: 12,
    main: true,
  });

  // Reference target line y = 1
  const sxSample = ax.px(LOGISTIC_Z_SAMPLE);
  const syProb = ax.py(LOGISTIC_P_SAMPLE);
  const syTarget = ax.py(LOGISTIC_Y_SAMPLE);

  const probReveal = Math.max(tSubst * 0.7, tFocus);
  if (probReveal > 0.02) {
    // Dashed horizontal y = 1 ground truth line
    g.line([ax.x0, syTarget, ax.x1, syTarget], P.green, 2.0, probReveal * 0.72, false, false, true);
    g.tex(`\\textcolor{${P.green}}{y = 1}`, ax.x1 - 36, syTarget - 24, 24, 'formula', {a: probReveal});

    // Vertical drop from x-axis to sigmoid(z^[r])
    g.line([sxSample, ax.y0, sxSample, syProb], P.lightCyan, 2.0, probReveal * 0.75, false, false, true);
    drawGlowDot(g, sxSample, syProb, 8.5, P.cyan, {a: probReveal, glow: 12});
    g.tex(
      `\\textcolor{${P.cyan}}{\\hat{p} = ${LOGISTIC_P_SAMPLE.toFixed(3)}}`,
      sxSample + 112,
      syProb + 24,
      24,
      'formula',
      {a: probReveal},
    );
  }

  // Luminous Coral Prediction Error Residual Bar (syProb <-> syTarget)
  if (tResid > 0.005) {
    const barEndY = mix(syProb, syTarget, tResid);
    g.line([sxSample, syProb, sxSample, barEndY], P.coral, 5.2, clamp(tResid * 1.5), false, true, false, 16);
    drawGlowDot(g, sxSample, syTarget, 8.5, P.green, {a: tResid, glow: 12});

    // Bracket & residual readout cleanly to the left of the sample vertical
    drawBracket(g, sxSample - 18, syTarget, syProb, 'left', {
      color: P.coral,
      st: 2.6,
      a: tResid,
      hook: 10,
      glow: 8,
    });
    g.tex(
      `\\textcolor{${P.coral}}{\\hat{p} - y = ${LOGISTIC_ERR_SAMPLE.toFixed(3)}}`,
      sxSample - 165,
      (syProb + syTarget) * 0.5,
      26,
      'formula',
      {a: tResid, glow: 8},
    );
    safeText(g, 'Prediction Error', 1438, 782, 24, 'anchor', {
      color: P.coral,
      a: tResid * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s04 · mlp_activation_recursion_step (3141f) — Two-Step Backward Leap
// ===========================================================================
function mlpActivationRecursionStep(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSweep = on(b, 'sweep', 48);
  const tMM = on(b, 'mmStep', 54);
  const wEq783 = on(b, 'eq783', 54);
  const tFocus = on(b, 'focus', 48);
  const tSig = on(b, 'sigStep', 54);
  const wEq784 = on(b, 'eq784', 54);
  const tAlt = on(b, 'altFlow', 54);

  // --- Top Dual-Equation Shelf (Cleanly separated left/right) ---
  if (wEq783 > 0.005) {
    g.tex(
      `\\textcolor{${P.purple}}{\\frac{\\partial J}{\\partial a^{[k]}}} = \\textcolor{${P.cyan}}{W^{[k+1]\\top}} \\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k+1]}}}`,
      1380,
      104,
      38,
      'formula',
      {a: clamp(wEq783 * 1.7), write: wEq783, glow: 8},
    );
    safeText(g, 'Eq. 7.83 · Transpose Step', 1380, 174, 22, 'anchor', {
      color: P.cyan,
      a: wEq783 * 0.88,
    });
  }
  if (wEq784 > 0.005) {
    g.tex(
      `\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k]}}} = \\textcolor{${P.green}}{\\sigma'(z^{[k]})} \\odot \\textcolor{${P.purple}}{\\frac{\\partial J}{\\partial a^{[k]}}}`,
      540,
      104,
      38,
      'formula',
      {a: clamp(wEq784 * 1.7), write: wEq784, glow: 8},
    );
    safeText(g, 'Eq. 7.84 · Hadamard Gate', 540, 174, 22, 'anchor', {
      color: P.green,
      a: wEq784 * 0.88,
    });
  }

  // --- Dimmed Upper Forward Reference Track (y = 296) ---
  const fwdY = 296;
  const xZk = 230;
  const xSig = 550;
  const xAk = 910;
  const xW = 1280;
  const xZkp1 = 1660;

  const fwdA = intro * 0.42;
  g.line([xZk + 24, fwdY, xSig - 32, fwdY], P.axis, 2.0, fwdA, true, true);
  g.line([xSig + 32, fwdY, xAk - 24, fwdY], P.axis, 2.0, fwdA, true);
  g.line([xAk + 24, fwdY, xW - 76, fwdY], P.axis, 2.0, fwdA, true);
  g.line([xW + 76, fwdY, xZkp1 - 24, fwdY], P.axis, 2.0, fwdA, true);

  g.tex(`z^{[k]}`, xZk, fwdY, 26, 'formula', {color: P.lightCyan, a: fwdA * 1.5});
  drawMedallion(g, xSig, fwdY, 26, {latex: '\\sigma', color: P.axis, a: fwdA * 1.3, texSize: 24, glow: 0});
  g.tex(`a^{[k]}`, xAk, fwdY, 26, 'formula', {color: P.gold, a: fwdA * 1.5});
  g.rect([xW - 68, fwdY - 26, 136, 52], P.axis, 1.6, fwdA * 1.3, false);
  g.tex(`W^{[k+1]}`, xW, fwdY, 24, 'formula', {color: P.gloss, a: fwdA * 1.5});
  g.tex(`z^{[k+1]}`, xZkp1, fwdY, 26, 'formula', {color: P.lightCyan, a: fwdA * 1.5});

  // --- Main Luminous Backward Track (y = 516, Flowing RIGHT -> LEFT!) ---
  const bwdY = 516;

  // 1) Upstream gradient dJ/dz^[k+1] (far right)
  const aUp = Math.max(intro * 0.72, tSweep);
  drawVectorColumn(g, xZkp1, bwdY, 152, 42, 4, P.coral, {
    a: aUp,
    glow: 14 * Math.max(tSweep, tAlt),
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k+1]}}}`, xZkp1, bwdY - 118, 30, 'formula', {a: aUp});

  // 2) Transpose Matrix Block W^[k+1]^T (right-center)
  const aW = Math.max(intro * 0.55, tMM);
  g.line([xZkp1 - 26, bwdY, xW + 92, bwdY], P.coral, 3.6, aW, true, false, false, 12 * tMM);
  drawPulseDot(g, [xZkp1 - 26, bwdY], [xW + 92, bwdY], onAt(b, 740, 56), P.coral);

  drawMatrixBox(g, xW - 86, bwdY - 68, 172, 136, 5, 4, P.cyan, P.blue, {
    a: aW,
    glow: 14 * Math.max(tMM, tFocus),
    main: true,
  });
  // Subtle diagonal transpose symmetry guide inside matrix
  g.line([xW - 76, bwdY - 58, xW + 76, bwdY + 58], P.lightCyan, 1.4, aW * 0.45, false, false, true);
  g.tex(`\\textcolor{${P.white}}{W^{[k+1]\\top}}`, xW, bwdY, 30, 'formula', {a: aW, glow: 6 * tFocus});

  // 3) Intermediate activation gradient dJ/da^[k] (center)
  const aDa = Math.max(intro * 0.45, wEq783, tFocus);
  g.line([xW - 90, bwdY, xAk + 26, bwdY], P.purple, 3.6, aDa, true, false, false, 12 * tFocus);
  drawPulseDot(g, [xW - 90, bwdY], [xAk + 26, bwdY], onAt(b, 1320, 56), P.purple);

  drawVectorColumn(g, xAk, bwdY, 178, 42, 5, P.purple, {
    a: aDa,
    glow: 14 * Math.max(tFocus, tSig),
    main: true,
  });
  g.tex(`\\textcolor{${P.purple}}{\\frac{\\partial J}{\\partial a^{[k]}}}`, xAk, bwdY - 128, 30, 'formula', {a: aDa});

  // 4) Entrywise Hadamard Gate (center-left) + Cached z^[k] rising from bottom tape!
  const aSig = Math.max(intro * 0.4, tSig);
  g.line([xAk - 26, bwdY, xSig + 44, bwdY], P.purple, 3.6, aSig, true, false, false, 12 * tSig);
  drawPulseDot(g, [xAk - 26, bwdY], [xSig + 44, bwdY], onAt(b, 1780, 56), P.purple);

  drawMedallion(g, xSig, bwdY, 40, {
    latex: '\\odot',
    color: P.green,
    a: aSig,
    texSize: 38,
    glow: 14 * Math.max(tSig, wEq784),
    main: true,
    texColor: P.green,
  });

  // Cached z^[k] -> sigma'(z^[k]) feed from below (y = 738 -> 645 -> 560)
  const cacheY = 738;
  g.rect([xSig - 72, cacheY - 26, 144, 52], P.lightCyan, 1.8, aSig * 0.85, true);
  g.tex(`\\text{Tape: } \\textcolor{${P.lightCyan}}{z^{[k]}}`, xSig, cacheY, 22, 'formula', {color: P.gloss, a: aSig});
  g.line([xSig, cacheY - 28, xSig, bwdY + 124], P.lightCyan, 2.4, aSig * 0.88, true);

  // Local slope badge sigma'(z^[k])
  g.rect([xSig - 78, bwdY + 72, 156, 48], P.green, 1.8, aSig * 0.9, true, false, 8 * tSig);
  g.tex(`\\textcolor{${P.green}}{\\sigma'(z^{[k]})}`, xSig, bwdY + 96, 25, 'formula', {a: aSig});
  g.line([xSig, bwdY + 70, xSig, bwdY + 44], P.green, 2.8, aSig, true, false, false, 10 * tSig);

  // 5) Resulting pre-activation gradient dJ/dz^[k] (far left)
  const aOut = Math.max(intro * 0.35, wEq784, tAlt);
  g.line([xSig - 44, bwdY, xZk + 26, bwdY], P.coral, 3.8, aOut, true, false, false, 14 * tAlt);
  drawPulseDot(g, [xSig - 44, bwdY], [xZk + 26, bwdY], onAt(b, 2400, 56), P.coral);

  drawVectorColumn(g, xZk, bwdY, 178, 42, 5, P.coral, {
    a: aOut,
    glow: 14 * tAlt,
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k]}}}`, xZk, bwdY - 128, 30, 'formula', {a: aOut});

  // Smooth recursion loop indicator cleanly underneath the tape box when alternating flow arrives
  if (tAlt > 0.005) {
    g.bezier([xZk, bwdY + 104], [230, 868], [1660, 868], [xZkp1, bwdY + 92], P.gloss, {
      st: 2.0,
      a: tAlt * 0.55,
      t: tAlt,
      dashed: true,
      arrow: false,
    });
    safeText(g, 'Repeat Downward to Layer 1', 1120, 842, 22, 'anchor', {
      color: P.gloss,
      a: tAlt * 0.85,
    });
  }
}

// ===========================================================================
// s05 · mlp_parameter_gradients_step (2652f) — Outer Product & Bias Fork
// ===========================================================================
function mlpParameterGradientsStep(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tUp = on(b, 'upstream', 48);
  const tInvoke = on(b, 'invoke', 48);
  const tFocus = on(b, 'focus', 48);
  const wOuter = on(b, 'outerEq', 54);
  const tCacheA = on(b, 'cacheA', 52);
  const wBias = on(b, 'biasEq', 54);

  // --- Top Equations (Left: Eq. 7.81 Weight Outer Product; Right: Eq. 7.82 Bias Identity) ---
  if (wOuter > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial W^{[k+1]}}} = \\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k+1]}}} \\,\\textcolor{${P.cyan}}{a^{[k]\\top}}`,
      580,
      106,
      40,
      'formula',
      {a: clamp(wOuter * 1.7), write: wOuter, glow: 10},
    );
    safeText(g, 'Weight Outer Product', 580, 180, 22, 'anchor', {
      color: P.gold,
      a: wOuter * 0.92,
      weight: 700,
    });
  }
  if (wBias > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\frac{\\partial J}{\\partial b^{[k+1]}}} = \\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k+1]}}}`,
      1460,
      106,
      40,
      'formula',
      {a: clamp(wBias * 1.7), write: wBias, glow: 10},
    );
    safeText(g, 'Bias Gradient', 1460, 180, 22, 'anchor', {
      color: P.green,
      a: wBias * 0.92,
      weight: 700,
    });
  }

  // --- Left-Center Stage: Live 4 x 5 Outer Product Matrix Sweep ---
  const matX = 420;
  const matY = 390;
  const cellW = 76;
  const cellH = 66;
  const nRows = OUTER_DZ.length; // 4
  const nCols = OUTER_AK.length; // 5
  const matW = nCols * cellW; // 380
  const matH = nRows * cellH; // 264

  // Vertical coral column vector dJ/dz^[k+1] to the left of the matrix
  const vecX = 290;
  const vecCy = matY + matH * 0.5;
  const aUp = Math.max(intro * 0.72, tUp);
  drawVectorColumn(g, vecX, vecCy, matH, 52, nRows, P.coral, {
    a: aUp,
    glow: 14 * Math.max(tUp, tFocus),
    main: true,
    values: OUTER_DZ,
  });
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k+1]}}}`, vecX - 110, vecCy, 30, 'formula', {
    a: aUp,
  });

  // Horizontal cyan row vector a^[k]^T rising smoothly above the matrix from tape below
  const rowY = 304;
  const aRow = Math.max(intro * 0.65, tInvoke, tCacheA);
  g.rect([matX, rowY - 26, matW, 52], P.cyan, 2.0, aRow * 0.92, true, false, 10 * tCacheA);
  for (let j = 0; j < nCols; j++) {
    const val = OUTER_AK[j];
    g.data(
      [matX + j * cellW + 5, rowY - 21, cellW - 10, 42],
      P.cyan,
      aRow * (0.25 + 0.6 * val),
      6 * tCacheA,
    );
  }
  g.tex(`\\textcolor{${P.cyan}}{a^{[k]\\top}}`, matX + matW + 58, rowY, 30, 'formula', {a: aRow});

  // Tape source indicator for a^[0] = x (clean vertical clearance below dJ/dW^[k+1])
  if (tCacheA > 0.02) {
    g.tex(
      `\\text{Cached } \\textcolor{${P.cyan}}{a^{[k]}} \\; (\\textcolor{${P.cyan}}{a^{[0]} = x})`,
      matX + matW * 0.5,
      798,
      25,
      'formula',
      {color: P.gloss, a: tCacheA * 0.92},
    );
    g.bezier([756, 796], [895, 760], [905, 360], [matX + matW + 14, rowY + 12], P.cyan, {
      st: 2.0,
      a: tCacheA * 0.62,
      t: tCacheA,
      dashed: true,
      arrow: true,
    });
  }

  // Outer-product 4x5 matrix cells sweeping smoothly left-to-right, top-to-bottom (completes cleanly by f=1720!)
  const sweepProgress = ease(clamp((b.frame - 1194) / 480));
  const matBaseA = Math.max(intro * 0.42, tInvoke * 0.65, wOuter);
  g.rect([matX, matY, matW, matH], P.gold, 2.2, matBaseA * 0.9, true, false, 10 * sweepProgress);
  for (let i = 0; i < nRows; i++) {
    for (let j = 0; j < nCols; j++) {
      const idx = i * nCols + j;
      const cellReveal = ease(clamp((sweepProgress * (nRows * nCols + 3) - idx) / 3));
      const prod = outerProductCell(i, j);
      const cellCol = prod >= 0 ? P.gold : P.orange;
      const intensity = Math.min(1, Math.abs(prod) * 1.15);
      const cx0 = matX + j * cellW + 5;
      const cy0 = matY + i * cellH + 5;
      if (cellReveal > 0.01) {
        g.data(
          [cx0, cy0, cellW - 10, cellH - 10],
          cellCol,
          cellReveal * (0.2 + 0.68 * intensity),
          6 * cellReveal * intensity,
        );
      }
      g.rect([cx0, cy0, cellW - 10, cellH - 10], P.axis, 1.0, matBaseA * 0.35, false);
    }
  }
  g.tex(`\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial W^{[k+1]}}}`, matX + matW * 0.5, matY + matH + 46, 30, 'formula', {
    a: Math.max(matBaseA * 0.7, sweepProgress),
  });

  // --- Right Stage (x = 1135..1790): Direct Identity Bypass for Bias Gradient ---
  g.line([1060, 260, 1060, 790], P.axis, 1.4, intro * 0.35, false, false, true);

  const bxSrc = 1200;
  const bxId = 1455;
  const bxDst = 1710;
  const bCy = 522;
  const aBias = Math.max(intro * 0.55, wBias);

  drawVectorColumn(g, bxSrc, bCy, 240, 48, nRows, P.coral, {
    a: aBias,
    glow: 10 * wBias,
    main: true,
    values: OUTER_DZ,
  });
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k+1]}}}`, bxSrc, bCy - 156, 28, 'formula', {a: aBias});

  // Smooth direct copy flow through Identity medallion I
  g.line([bxSrc + 28, bCy, bxId - 42, bCy], P.coral, 3.4, aBias, true, false, false, 10 * wBias);
  drawMedallion(g, bxId, bCy, 36, {
    latex: 'I',
    color: P.green,
    a: aBias,
    texSize: 32,
    glow: 12 * wBias,
    main: true,
    texColor: P.green,
  });
  g.line([bxId + 40, bCy, bxDst - 28, bCy], P.green, 3.6, aBias, true, false, false, 12 * wBias);
  drawPulseDot(g, [bxSrc + 28, bCy], [bxDst - 28, bCy], onAt(b, 2120, 64), P.green);

  drawVectorColumn(g, bxDst, bCy, 240, 48, nRows, P.green, {
    a: aBias,
    glow: 14 * wBias,
    main: true,
    values: OUTER_DZ,
  });
  g.tex(`\\textcolor{${P.green}}{\\frac{\\partial J}{\\partial b^{[k+1]}}}`, bxDst, bCy - 156, 28, 'formula', {a: aBias});
  safeText(g, 'Direct Copy', bxId, bCy + 148, 22, 'anchor', {
    color: P.green,
    a: wBias * 0.9,
  });
}

// ===========================================================================
// s06 · algorithm_3_interleaved_loop (2939f) — Cinema Algorithm 3 Instrument
// ===========================================================================
function algorithm3InterleavedLoop(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAlg = on(b, 'alg3', 48);
  const tL1 = on(b, 'line1', 48);
  const tL2 = on(b, 'line2', 48);
  const tL3 = on(b, 'line3', 48);
  const tL4 = on(b, 'line4', 54);
  const tL5 = on(b, 'line5', 54);

  // --- Left Stage (x = 76..970): Crisp Velvet-Black 5-Line Algorithm 3 Instrument ---
  const leftX = 96;
  const rightX = 968;
  safeText(g, 'Algorithm 3', leftX, 86, 30, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.85, tAlg),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Interleaved Loop', rightX, 86, 22, 'anchor', {
    color: P.gloss,
    a: Math.max(intro * 0.7, tAlg),
    align: 'right',
  });
  g.line([leftX, 114, rightX, 114], P.gold, 2.0, Math.max(intro * 0.6, tAlg), false, true);
  g.line([leftX, 824, rightX, 824], P.axis, 1.4, intro * 0.55, false, true);

  const rowYs = [170, 278, 378, 498, 690];
  const line5Focus = ease(clamp((b.frame - 2414) / 56));
  // Smooth golden scanning pointer gliding across lines 1 -> 2 -> 3 -> 4 -> 5 (settles at f=2470!)
  const ptrY =
    mix(
      mix(
        mix(
          mix(rowYs[0], rowYs[1], ease(clamp((b.frame - 890) / 56))),
          rowYs[2],
          ease(clamp((b.frame - 1388) / 56)),
        ),
        rowYs[3],
        ease(clamp((b.frame - 1718) / 56)),
      ),
      rowYs[4],
      line5Focus,
    );
  const ptrHalfH = mix(38, 86, line5Focus);
  const ptrA = Math.max(tL1, tL2, tL3, tL4, tL5);
  if (ptrA > 0.01) {
    // Sleek vertical golden rail indicator framing active line (expands smoothly to cover both equations of line 5!)
    g.line([leftX - 10, ptrY - ptrHalfH + 6, leftX - 10, ptrY + ptrHalfH - 6], P.gold, 4.5, ptrA, false, false, false, 14);
    g.data([leftX, ptrY - ptrHalfH, rightX - leftX, ptrHalfH * 2], P.gold, ptrA * 0.09, 0);
  }

  // Line 1: Forward pass (dim standby before cue -> always write: 1, animate brightness smoothly)
  const a1 = Math.max(intro * 0.36, tL1);
  g.text('1:', leftX + 10, rowYs[0], 24, 'formula', {color: P.cyan, a: a1, font: 'mono', align: 'left', weight: 700});
  g.tex(
    `\\text{Forward: store } \\textcolor{${P.gold}}{a^{[k]}},\\; \\textcolor{${P.lightCyan}}{z^{[k]}},\\; \\textcolor{${P.coral}}{J} \\; \\text{(Eq. 7.76)}`,
    leftX + 54,
    rowYs[0],
    27,
    'formula',
    {color: P.white, a: a1, align: 'left', write: 1},
  );

  // Line 2: Top seed Eq. 7.80
  const a2 = Math.max(intro * 0.32, tL2);
  g.text('2:', leftX + 10, rowYs[1], 24, 'formula', {color: P.coral, a: a2, font: 'mono', align: 'left', weight: 700});
  g.tex(
    `\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[r]}}} = \\frac{1}{1 + \\exp(-z^{[r]})} - y`,
    leftX + 54,
    rowYs[1],
    29,
    'formula',
    {color: P.white, a: a2, align: 'left', write: 1},
  );

  // Line 3: Loop header
  const a3 = Math.max(intro * 0.3, tL3);
  g.text('3:', leftX + 10, rowYs[2], 24, 'formula', {color: P.gold, a: a3, font: 'mono', align: 'left', weight: 700});
  g.tex(
    `\\mathbf{for}\\; \\textcolor{${P.gold}}{k = r - 1} \\;\\mathbf{down\\;to}\\; \\textcolor{${P.gold}}{0} \\;\\mathbf{do}`,
    leftX + 54,
    rowYs[2],
    29,
    'formula',
    {color: P.white, a: a3, align: 'left', write: 1},
  );

  // Indentation vertical guide for loop body (lines 4..5)
  g.line([leftX + 64, rowYs[2] + 34, leftX + 64, rowYs[4] + 74], P.gold, 1.8, a3 * 0.65, false, false);

  // Line 4: Parameter gradients (interleaved immediately)
  const a4 = Math.max(intro * 0.28, tL4);
  g.text('4:', leftX + 10, rowYs[3], 24, 'formula', {color: P.gold, a: a4, font: 'mono', align: 'left', weight: 700});
  g.tex(
    `\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial W^{[k+1]}}} = \\frac{\\partial J}{\\partial z^{[k+1]}} a^{[k]\\top},\\quad \\textcolor{${P.green}}{\\frac{\\partial J}{\\partial b^{[k+1]}}} = \\frac{\\partial J}{\\partial z^{[k+1]}}`,
    leftX + 86,
    rowYs[3],
    27,
    'formula',
    {color: P.white, a: a4, align: 'left', write: 1},
  );

  // Line 5: Propagate downward if k >= 1 (generous 92px spacing between the two stacked fractions!)
  const a5 = Math.max(intro * 0.28, tL5);
  g.text('5:', leftX + 10, rowYs[4] - 46, 24, 'formula', {color: P.purple, a: a5, font: 'mono', align: 'left', weight: 700});
  g.tex(
    `\\mathbf{if}\\; k \\ge 1:\\; \\textcolor{${P.purple}}{\\frac{\\partial J}{\\partial a^{[k]}}} = \\textcolor{${P.cyan}}{W^{[k+1]\\top}}\\frac{\\partial J}{\\partial z^{[k+1]}}`,
    leftX + 86,
    rowYs[4] - 46,
    27,
    'formula',
    {color: P.white, a: a5, align: 'left', write: 1},
  );
  g.tex(
    `\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[k]}}} = \\textcolor{${P.green}}{\\sigma'(z^{[k]})} \\odot \\textcolor{${P.purple}}{\\frac{\\partial J}{\\partial a^{[k]}}}`,
    leftX + 196,
    rowYs[4] + 46,
    27,
    'formula',
    {color: P.white, a: a5, align: 'left', write: 1},
  );

  // --- Right Stage (x = 1045..1845, y = 120..825): Live Synchronized 3-Layer MLP Execution Tower ---
  const spineX = 1280;
  const paramX = 1665;
  const levelYs = [772, 608, 444, 276, 152]; // a^[0], z^[1]/a^[1], z^[2]/a^[2], z^[3], J
  const levelLabels = ['a^{[0]} = x', 'z^{[1]},\\, a^{[1]}', 'z^{[2]},\\, a^{[2]}', 'z^{[3]}', 'J'];

  // Forward cyan spine rising bottom -> top during Line 1
  const fwdWave = ease(clamp((b.frame - 486) / 340));
  for (let lv = 0; lv < levelYs.length - 1; lv++) {
    const yBot = levelYs[lv];
    const yTop = levelYs[lv + 1];
    const segT = ease(clamp(fwdWave * 4 - lv));
    g.line([spineX - 24, yBot - 24, spineX - 24, yTop + 24], P.axis, 2.0, intro * 0.4, true, true);
    if (segT > 0.01) {
      const curY = mix(yBot - 24, yTop + 24, segT);
      g.line([spineX - 24, yBot - 24, spineX - 24, curY], P.cyan, 3.4, segT * 0.92, true, false, false, 10);
    }
  }

  // Spine nodes
  for (let lv = 0; lv < levelYs.length; lv++) {
    const ny = levelYs[lv];
    const isJ = lv === levelYs.length - 1;
    const isZ3 = lv === 3;
    const nodeCol = isJ ? P.coral : isZ3 ? P.lightCyan : lv === 0 ? P.cyan : P.gold;
    const glow = isJ || isZ3 ? 14 * tL2 : 8 * tL1;
    g.rect([spineX - 96, ny - 26, 192, 52], nodeCol, 2.2, Math.max(intro * 0.65, tL1), true, false, glow);
    g.tex(levelLabels[lv], spineX, ny, 24, 'formula', {color: nodeCol, a: Math.max(intro * 0.78, tL1)});
  }

  // Backward Seed at J -> z^[3] on Line 2
  if (tL2 > 0.01) {
    g.line([spineX + 26, levelYs[4] + 28, spineX + 26, levelYs[3] - 28], P.coral, 3.8, tL2, true, true, false, 14);
    g.tex(`\\textcolor{${P.gold}}{1}`, spineX + 54, (levelYs[4] + levelYs[3]) * 0.5, 24, 'formula', {a: tL2});
  }

  // Interleaved Parameter Side-Branches (k = 2, 1, 0) & Downward Activation Propagation (k = 2, 1)
  const kStages = [
    {k: 2, yNode: levelYs[3], yBelow: levelYs[2], cueParam: 1728, cueProp: 2424, wTex: '\\partial W^{[3]},\\, \\partial b^{[3]}'},
    {k: 1, yNode: levelYs[2], yBelow: levelYs[1], cueParam: 2040, cueProp: 2560, wTex: '\\partial W^{[2]},\\, \\partial b^{[2]}'},
    {k: 0, yNode: levelYs[1], yBelow: levelYs[0], cueParam: 2240, cueProp: -1, wTex: '\\partial W^{[1]},\\, \\partial b^{[1]}'},
  ];

  for (const st of kStages) {
    const pT = onAt(b, st.cueParam, 56);
    const branchA = Math.max(intro * 0.22, pT);
    // Horizontal golden fork right to (dW, db)
    g.bezier([spineX + 98, st.yNode], [1455, st.yNode], [1485, st.yNode], [paramX - 116, st.yNode], P.gold, {
      st: 3.0,
      a: branchA,
      t: Math.max(0.25, pT),
      arrow: true,
      glow: 12 * pT,
      main: true,
    });
    g.rect([paramX - 112, st.yNode - 26, 224, 52], P.gold, 2.0, branchA, true, false, 10 * pT);
    g.tex(st.wTex, paramX, st.yNode, 24, 'formula', {color: P.gold, a: branchA});
    g.tex(`k=${st.k}`, spineX - 134, st.yNode, 22, 'formula', {color: P.gold, a: pT * 0.9});

    // Downward activation propagation (ONLY for k >= 1!)
    if (st.cueProp > 0) {
      const propT = onAt(b, st.cueProp, 56);
      if (propT > 0.01) {
        g.line([spineX + 26, st.yNode + 28, spineX + 26, st.yBelow - 28], P.coral, 3.6, propT, true, true, false, 14);
        g.tex(`\\partial a^{[${st.k}]},\\, \\partial z^{[${st.k}]}`, spineX + 108, (st.yNode + st.yBelow) * 0.5, 20, 'formula', {
          color: P.purple,
          a: propT * 0.92,
        });
      }
    }
  }

  // Stop marker at k = 0 (no propagation past a^[0] = x)
  if (tL5 > 0.05) {
    safeText(g, 'Stop at k = 0', paramX, levelYs[0], 22, 'anchor', {
      color: P.gloss,
      a: tL5 * 0.85,
    });
  }
}

// ===========================================================================
// s07 · tracing_concrete_three_layer_mlp (2579f) — Exact Scaled 3-Layer Trace
// ===========================================================================
function tracingConcreteThreeLayerMlp(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSetup = on(b, 'setup', 46);
  const tDims = on(b, 'dims', 54);
  const tWeights = on(b, 'weights', 54);
  const tFocus = on(b, 'focus', 48);
  const tK2 = on(b, 'k2', 48);
  const tK1 = on(b, 'k1', 48);
  const tK0 = on(b, 'k0', 48);

  // Top subtle anchor
  g.tex(`r = 3 \\text{ Concrete MLP}`, 235, 86, 28, 'formula', {
    color: P.gold,
    a: Math.max(intro * 0.85, tSetup),
  });
  safeText(g, 'Exact Tensor Shapes', 1690, 86, 22, 'anchor', {
    color: P.gloss,
    a: Math.max(intro * 0.75, tSetup),
  });

  // --- Upper Tier (y = 140..445): Scaled Proportional Tensor Boxes (4 -> 5 -> 3 -> 1) ---
  const unit = 32; // 1 matrix entry = 32px!
  const cy = 285;
  const xs = [145, 360, 560, 795, 1020, 1245, 1480];
  const activeStep = tK0 > 0.5 ? 0 : tK1 > 0.5 ? 1 : tK2 > 0.5 ? 2 : -1;

  for (let i = 0; i < CONCRETE_MLP_CHAIN.length; i++) {
    const spec = CONCRETE_MLP_CHAIN[i];
    const cx = xs[i];
    const w = Math.max(36, spec.cols * unit);
    const h = Math.max(36, spec.rows * unit);
    const isMat = spec.kind === 'mat';
    const baseCol = isMat ? P.cyan : i === 0 ? P.lightCyan : i === CONCRETE_MLP_CHAIN.length - 1 ? P.coral : P.gold;
    const revA = isMat ? Math.max(intro * 0.55, tWeights) : Math.max(intro * 0.65, tDims);

    // Highlight glow matching backward pass k=2 (W3, a2, z3) -> k=1 (W2, a1) -> k=0 (W1, x)
    const stepGlow =
      (i >= 4 && tK2 > 0.05 ? tK2 * (1 - tK1 * 0.65) : 0) +
      (i >= 2 && i <= 4 && tK1 > 0.05 ? tK1 * (1 - tK0 * 0.65) : 0) +
      (i <= 2 && tK0 > 0.05 ? tK0 : 0);

    if (isMat) {
      drawMatrixBox(g, cx - w * 0.5, cy - h * 0.5, w, h, spec.rows, spec.cols, baseCol, P.blue, {
        a: revA,
        glow: 14 * stepGlow,
        main: true,
      });
    } else {
      drawVectorColumn(g, cx, cy, h, w, spec.rows, baseCol, {
        a: revA,
        glow: 14 * stepGlow,
        main: true,
      });
    }

    // Symbol above & exact dimension below
    g.tex(spec.latex, cx, cy - h * 0.5 - 32, 24, 'formula', {color: baseCol, a: revA});
    g.tex(`${spec.rows} \\times ${spec.cols}`, cx, cy + h * 0.5 + 32, 22, 'formula', {
      color: P.gloss,
      a: revA * 0.95,
    });

    // Forward connecting wire to next tensor
    if (i < CONCRETE_MLP_CHAIN.length - 1) {
      const next = CONCRETE_MLP_CHAIN[i + 1];
      const nw = Math.max(36, next.cols * unit);
      g.line(
        [cx + w * 0.5 + 8, cy, xs[i + 1] - nw * 0.5 - 8, cy],
        P.axis,
        2.0,
        revA * 0.7,
        true,
        false,
      );
    }
  }

  // Far-right Loss scalar J feeding backward seed
  const xJ = 1715;
  g.line([1480 + 22, cy, xJ - 26, cy], P.coral, 2.6, Math.max(intro * 0.6, tDims), true);
  drawGlowDot(g, xJ, cy, 20, P.coral, {a: Math.max(intro * 0.7, tFocus), glow: 14 * tFocus, main: true});
  g.tex(`\\textcolor{${P.coral}}{J} \\; (1\\times 1)`, xJ, cy - 52, 26, 'formula', {a: Math.max(intro * 0.75, tFocus)});

  // Backward sweeping ribbon above tensor chain (xJ -> x) synced to k=2, k=1, k=0
  if (tFocus > 0.01) {
    const bwdSpan = mix(xJ, xs[0], ease(clamp((b.frame - 1158) / 1220)));
    g.line([xJ, 142, bwdSpan, 142], P.coral, 3.6, clamp(tFocus * 1.5), true, false, false, 12);
  }

  // --- Lower Tier (y = 490..836): 3-Column Backward Dimension Verification Ledger (Right -> Left!) ---
  const ledgerY = 508;
  const colW = 540;
  const colH = 312;
  const cols = [
    {
      x: 1296, // Right column: k = 2 (runs first!)
      kLabel: 'k = 2',
      t: tK2,
      eq1: `\\frac{\\partial J}{\\partial W^{[3]}}: (1\\times\\textcolor{${P.green}}{1})(\\textcolor{${P.green}}{1}\\times 3) = \\textcolor{${P.gold}}{1\\times 3}`,
      eq2: `\\frac{\\partial J}{\\partial a^{[2]}}: (3\\times\\textcolor{${P.green}}{1})(\\textcolor{${P.green}}{1}\\times 1) = \\textcolor{${P.purple}}{3\\times 1}`,
      active: activeStep === 2,
    },
    {
      x: 690, // Middle column: k = 1 (runs second!)
      kLabel: 'k = 1',
      t: tK1,
      eq1: `\\frac{\\partial J}{\\partial W^{[2]}}: (3\\times\\textcolor{${P.green}}{1})(\\textcolor{${P.green}}{1}\\times 5) = \\textcolor{${P.gold}}{3\\times 5}`,
      eq2: `\\frac{\\partial J}{\\partial a^{[1]}}: (5\\times\\textcolor{${P.green}}{3})(\\textcolor{${P.green}}{3}\\times 1) = \\textcolor{${P.purple}}{5\\times 1}`,
      active: activeStep === 1,
    },
    {
      x: 84, // Left column: k = 0 (finishes trace!)
      kLabel: 'k = 0',
      t: tK0,
      eq1: `\\frac{\\partial J}{\\partial W^{[1]}}: (5\\times\\textcolor{${P.green}}{1})(\\textcolor{${P.green}}{1}\\times 4) = \\textcolor{${P.gold}}{5\\times 4}`,
      eq2: `\\text{Uses } \\textcolor{${P.lightCyan}}{x^{\\top}} (1\\times 4) \\;\\longrightarrow\\; \\text{Done}`,
      active: activeStep === 0,
    },
  ];

  for (const col of cols) {
    const ca = Math.max(intro * 0.16, col.t);
    // Smooth border crossfade without 1-frame snap
    const [aDim, aLit] = crossfade(col.t);
    g.rect([col.x, ledgerY, colW, colH], P.axis, 1.8, intro * 0.25 * aDim, true);
    g.rect([col.x, ledgerY, colW, colH], P.green, 2.2, aLit * 0.85, true, false, 10 * aLit);

    // Header row inside box
    g.tex(`\\textcolor{${P.gold}}{${col.kLabel}}`, col.x + 58, ledgerY + 42, 28, 'formula', {a: ca});
    drawCheckMark(g, col.x + colW - 42, ledgerY + 42, 16, P.green, col.t);
    g.line([col.x + 20, ledgerY + 76, col.x + colW - 20, ledgerY + 76], P.axis, 1.2, ca * 0.55, false, false);

    // Shape equations
    if (col.t > 0.005) {
      g.tex(col.eq1, col.x + colW * 0.5, ledgerY + 148, 25, 'formula', {
        color: P.white,
        a: clamp(col.t * 1.7),
        write: col.t,
      });
      g.tex(col.eq2, col.x + colW * 0.5, ledgerY + 240, 25, 'formula', {
        color: P.white,
        a: clamp(col.t * 1.6),
        write: col.t,
      });
    }
  }

  // Right-to-left arrows connecting ledger columns (k=2 -> k=1 -> k=0)
  if (tK1 > 0.02) {
    g.line([1290, ledgerY + 42, 1236, ledgerY + 42], P.coral, 3.0, tK1, true, false, false, 8);
  }
  if (tK0 > 0.02) {
    g.line([684, ledgerY + 42, 630, ledgerY + 42], P.coral, 3.0, tK0, true, false, false, 8);
  }
}

// ===========================================================================
// s08 · gradient_flow_and_vanishing_intuition (2577f) — Dual-Channel Depth Flow
// ===========================================================================
function gradientFlowAndVanishingIntuition(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTravel = on(b, 'travel', 48);
  const wProd = on(b, 'prodRule', 54);
  const tVanish = on(b, 'vanish', 64);
  const tWeights = on(b, 'weights', 52);
  const tRem = on(b, 'remedies', 58);

  // --- Top Unifying Product Equation ---
  if (wProd > 0.005) {
    g.tex(
      `\\frac{\\partial J}{\\partial z^{[1]}} = \\prod_{k=1}^{r-1} \\Bigl(\\textcolor{${P.green}}{\\mathrm{diag}(\\sigma'(z^{[k]}))}\\, \\textcolor{${P.cyan}}{W^{[k+1]\\top}}\\Bigr)\\, \\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial z^{[r]}}}`,
      960,
      96,
      36,
      'formula',
      {a: clamp(wProd * 1.7), write: wProd, glow: 8},
    );
  }

  const layerXs = [210, 440, 670, 900, 1130, 1360]; // Layer 1 (left) .. Layer 6 (right)
  const upperY = 306;
  const lowerY = 636;

  // --- UPPER CHANNEL: Saturated Sigmoid (Vanishing Signal) ---
  const upA = Math.max(intro * 0.65, tTravel);
  safeText(g, 'Vanishing Signal', 164, upperY - 94, 24, 'anchor', {
    color: P.coral,
    a: Math.max(upA * 0.6, tVanish),
    align: 'left',
    weight: 700,
  });

  // Right-to-left vanishing wave progress (settles cleanly at f=1720!)
  const vanWave = ease(clamp((b.frame - 1242) / 460));
  for (let i = layerXs.length - 1; i > 0; i--) {
    const xR = layerXs[i] - 32;
    const xL = layerXs[i - 1] + 32;
    const ampR = VANISHING_AMPS[i];
    const ampL = VANISHING_AMPS[i - 1];
    const hopIdx = layerXs.length - 1 - i; // 0 for 6->5, ..., 4 for 2->1
    const hopT = ease(clamp(vanWave * 5 - hopIdx * 0.72));

    // Tapering coral gradient ribbon using zoomRibbon (vertical height shrinks exponentially!)
    const hR = mix(34, 34 * ampR, tVanish);
    const hL = mix(34, 34 * ampL, tVanish);
    const visT = Math.max(upA * 0.35, hopT);
    const pts: Point[] = [
      [xR, upperY - hR],
      [xL, upperY - Math.max(1.5, hL)],
      [xL, upperY + Math.max(1.5, hL)],
      [xR, upperY + hR],
    ];
    g.poly(pts, {
      fill: P.coral,
      fill2: P.orange,
      line: P.coral,
      st: 1.4,
      a: visT * (0.22 + 0.68 * Math.max(ampR, 0.12)),
      fillAlpha: 0.48,
      glow: 10 * ampR * visT,
      main: true,
    });
    // Center backward arrow
    g.line([xR, upperY, xL, upperY], P.coral, Math.max(1.2, 4.0 * ampR), visT * Math.max(0.25, ampR), true);
  }

  for (let i = 0; i < layerXs.length; i++) {
    const lx = layerXs[i];
    const amp = mix(0.85, VANISHING_AMPS[i], tVanish);
    drawMedallion(g, lx, upperY, 30, {
      latex: `z^{[${i + 1}]}`,
      color: P.coral,
      a: Math.max(upA * 0.45, upA * Math.max(0.32, amp)),
      texSize: 22,
      glow: 14 * amp,
      main: true,
      texColor: P.white,
    });
    // Amplitude readout bar underneath each node
    const barH = Math.max(3, 52 * VANISHING_AMPS[i]);
    if (tVanish > 0.05) {
      g.data([lx - 10, upperY + 94 - barH, 20, barH], P.coral, tVanish * (0.35 + 0.65 * VANISHING_AMPS[i]), 6 * VANISHING_AMPS[i]);
      g.text(VANISHING_AMPS[i] < 0.01 ? '0.005' : VANISHING_AMPS[i].toFixed(2), lx, upperY + 114, 20, 'number', {
        color: P.coral,
        a: tVanish * 0.9,
      });
    }
  }

  // Far-Right Inset: Saturated Sigmoid Curve (showing flat slope sigma' ~ 0.08)
  const insetAx = createAxes2D({
    x0: 1515,
    y0: 410,
    x1: 1810,
    y1: 235,
    xRange: [-4.5, 4.5],
    yRange: [-0.05, 1.1],
  });
  drawAxes2D(g, insetAx, {
    a: Math.max(intro * 0.45, tVanish),
    gridAlpha: 0.1,
    main: true,
  });
  drawCurve2D(g, insetAx, z => sigmoid(z), {
    color: P.cyan,
    st: 3.0,
    a: Math.max(intro * 0.55, tVanish),
    glow: 8,
    main: true,
  });
  // Highlight saturated flat point z = 2.6 where sigma'(2.6) ~ 0.064
  if (tVanish > 0.05) {
    const sz = 2.6;
    const sp = sigmoid(sz);
    const slope = sigmoidPrime(sz);
    const px = insetAx.px(sz);
    const py = insetAx.py(sp);
    drawGlowDot(g, px, py, 7, P.coral, {a: tVanish, glow: 12});
    // Flat tangent segment
    g.line(
      [insetAx.px(sz - 1.3), insetAx.py(sp - 1.3 * slope), insetAx.px(sz + 1.3), insetAx.py(sp + 1.3 * slope)],
      P.coral,
      2.8,
      tVanish,
      false,
      false,
      false,
      10,
    );
    g.tex(`\\textcolor{${P.coral}}{\\sigma'(z) \\approx 0.06}`, 1668, 212, 24, 'formula', {a: tVanish});
  }

  // Subtle horizontal divider between tracks
  g.line([120, 476, 1800, 476], P.axis, 1.4, intro * 0.35, false, false, true);

  // --- LOWER CHANNEL: Healthy Slope + Residual Skip Connections + Normalization ---
  const lowA = Math.max(intro * 0.35, tWeights * 0.6, tRem);
  safeText(g, 'Healthy Gradient Flow', 164, lowerY - 108, 24, 'anchor', {
    color: P.green,
    a: lowA,
    align: 'left',
    weight: 700,
  });

  const remWave = ease(clamp((b.frame - 2226) / 220));
  for (let i = layerXs.length - 1; i > 0; i--) {
    const xR = layerXs[i] - 32;
    const xL = layerXs[i - 1] + 32;
    const ampR = HEALTHY_AMPS[i];
    const ampL = HEALTHY_AMPS[i - 1];
    const hR = 24 * ampR;
    const hL = 24 * ampL;
    const pts: Point[] = [
      [xR, lowerY - hR],
      [xL, lowerY - hL],
      [xL, lowerY + hL],
      [xR, lowerY + hR],
    ];
    g.poly(pts, {
      fill: P.green,
      fill2: P.cyan,
      line: P.green,
      st: 1.5,
      a: lowA * 0.72,
      fillAlpha: 0.36,
      glow: 10 * tRem,
      main: true,
    });
    g.line([xR, lowerY, xL, lowerY], P.green, 3.4, lowA * 0.92, true);
  }

  // Luminous Gold Residual Skip Highways arching cleanly over 2-layer blocks!
  if (tRem > 0.02) {
    g.bezier([layerXs[5], lowerY - 34], [1240, lowerY - 122], [1020, lowerY - 122], [layerXs[3], lowerY - 34], P.gold, {
      st: 3.2,
      a: tRem * 0.92,
      t: remWave,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.bezier([layerXs[3], lowerY - 34], [780, lowerY - 122], [560, lowerY - 122], [layerXs[1], lowerY - 34], P.gold, {
      st: 3.2,
      a: tRem * 0.92,
      t: remWave,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{+I}`, 1130, lowerY - 126, 24, 'formula', {a: tRem});
    g.tex(`\\textcolor{${P.gold}}{+I}`, 670, lowerY - 126, 24, 'formula', {a: tRem});
  }

  for (let i = 0; i < layerXs.length; i++) {
    const lx = layerXs[i];
    drawMedallion(g, lx, lowerY, 30, {
      latex: `z^{[${i + 1}]}`,
      color: P.green,
      a: lowA,
      texSize: 22,
      glow: 12 * tRem,
      main: true,
      texColor: P.white,
    });
    const barH = 52 * HEALTHY_AMPS[i];
    if (lowA > 0.1) {
      g.data([lx - 10, lowerY + 94 - barH, 20, barH], P.green, lowA * 0.85, 6 * tRem);
      g.text(HEALTHY_AMPS[i].toFixed(2), lx, lowerY + 114, 20, 'number', {
        color: P.green,
        a: lowA * 0.92,
      });
    }
  }

  // Right-bottom design takeaways (3 concise 1-2 word pills/labels, no clutter!)
  if (tRem > 0.02) {
    const rx = 1660;
    const tR1 = onAt(b, 2245, 42);
    const tR2 = onAt(b, 2320, 42);
    const tR3 = onAt(b, 2405, 42);
    drawGlowDot(g, rx - 130, 566, 6, P.cyan, {a: tR1, glow: 8});
    safeText(g, 'Activations', rx - 110, 566, 24, 'anchor', {color: P.cyan, a: tR1, align: 'left', weight: 700});
    drawGlowDot(g, rx - 130, 636, 6, P.gold, {a: tR2, glow: 8});
    safeText(g, 'Residual Skips', rx - 110, 636, 24, 'anchor', {color: P.gold, a: tR2, align: 'left', weight: 700});
    drawGlowDot(g, rx - 130, 706, 6, P.green, {a: tR3, glow: 8});
    safeText(g, 'Normalization', rx - 110, 706, 24, 'anchor', {color: P.green, a: tR3, align: 'left', weight: 700});
  }
}

// ===========================================================================
// s09 · batch_rank_and_vectorization_question (2519f + 180f hold, Question #4!)
// STRICT clearance around (960, 831) r=34 for the 180f #FFD43B countdown ring!
// ===========================================================================
function batchRankAndVectorizationQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSingle = on(b, 'singleEx', 46);
  const wRank1 = on(b, 'rankOne', 48);
  const tMini = on(b, 'miniBatch', 52);
  const tFocus = on(b, 'focus', 48);
  const tIdle = on(b, 'idleGpu', 52);
  const tQ = on(b, 'question', 54);

  // Smooth one-way 3D settle for right-side mini rank-1 surfaces (locks at f=600 -> 0 shimmer!)
  const camSettle = ease(clamp(b.frame / 600));
  const yaw = mix(-0.78, -0.58, camSettle);

  // --- Top-Center Question Header (safely at y = 84, leaving bottom-center (960, 831) 100% open!) ---
  if (tQ > 0.005) {
    safeText(g, 'Parallel Batch Matrix Ops & Gradient Rank?', 960, 80, 32, 'question', {
      color: P.gold,
      a: tQ,
      weight: 700,
    });
    g.line([540, 114, 1380, 114], P.gold, 1.6, tQ * 0.65, false, false);
  }

  // --- LEFT HALF (x = 95..885, y = 165..745): Serial Python Loop + 95% Idle GPU Core Array ---
  const gpuX0 = 112;
  const gpuY0 = 294;
  const cellW = 62;
  const cellH = 58;
  const gpuW = GPU_COLS * cellW; // 744
  const gpuH = GPU_ROWS * cellH; // 348

  // Serial loop header above GPU array
  const aSerial = Math.max(intro * 0.7, tFocus);
  g.text('for i = 1..B:  W x(i)', gpuX0 + gpuW * 0.5, 206, 26, 'formula', {
    color: P.coral,
    a: aSerial,
    font: 'mono',
    weight: 700,
  });
  safeText(g, 'Serial Loop', gpuX0 + gpuW * 0.5, 250, 24, 'anchor', {
    color: P.gloss,
    a: aSerial * 0.9,
  });

  // 12 x 6 GPU Core Array — ONLY 1 tiny active core while 71/72 cores sit dark/idle!
  g.rect([gpuX0 - 12, gpuY0 - 12, gpuW + 24, gpuH + 24], P.axis, 2.0, intro * 0.72, true);
  // Single active core steps deterministically across row 0 during f=1128..1780, then settles on core (0, 0) cleanly!
  const stepT = ease(clamp((b.frame - 1128) / 620));
  const activePos = mix(0, 2, stepT); // smoothly settles at column 2 before f=1760
  for (let r = 0; r < GPU_ROWS; r++) {
    for (let c = 0; c < GPU_COLS; c++) {
      const cx = gpuX0 + c * cellW + 5;
      const cy = gpuY0 + r * cellH + 5;
      const isActive = r === 0 && Math.abs(c - activePos) < 0.7;
      const activeW = r === 0 ? clamp(1 - Math.abs(c - activePos)) : 0;
      // Idle dark axis core
      g.data([cx, cy, cellW - 10, cellH - 10], P.axis, intro * 0.18 * (1 - activeW * 0.8), 0);
      g.rect([cx, cy, cellW - 10, cellH - 10], P.axis, 1.0, intro * 0.42, false);
      // Glowing single active core
      if (isActive && activeW > 0.02) {
        g.data([cx, cy, cellW - 10, cellH - 10], P.coral, Math.max(intro * 0.75, tIdle) * activeW, 14 * activeW);
        g.rect([cx, cy, cellW - 10, cellH - 10], P.gold, 2.2, activeW, false, false, 10 * activeW);
      }
    }
  }

  // Utilization readout safely on the left (y = 706, far away from center x=960, y=831!)
  safeText(g, '1 / 72 Cores Active', gpuX0 + gpuW * 0.5, 702, 24, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.5, tIdle),
    weight: 700,
  });
  safeText(g, 'Hardware Nearly Idle', gpuX0 + gpuW * 0.5, 742, 22, 'anchor', {
    color: P.gloss,
    a: tIdle * 0.88,
  });

  // Center vertical divider (stops at y = 720 so (960, 831) countdown ring has HUGE open space!)
  g.line([960, 175, 960, 710], P.axis, 1.5, intro * 0.42, false, false, true);

  // --- RIGHT HALF (x = 1020..1845, y = 165..745): Isolated Rank-1 3D Mini-Surfaces ---
  const aRank = Math.max(intro * 0.65, tSingle, wRank1);
  if (wRank1 > 0.005) {
    g.tex(
      `\\mathrm{rank}\\!\\left(\\textcolor{${P.coral}}{v^{(i)}} \\textcolor{${P.cyan}}{z^{(i)\\top}}\\right) = \\textcolor{${P.gold}}{1}`,
      1430,
      206,
      34,
      'formula',
      {a: clamp(wRank1 * 1.7), write: wRank1, glow: 8},
    );
  }
  safeText(g, 'Rank-1 Updates', 1430, 260, 24, 'anchor', {
    color: P.gold,
    a: aRank * 0.92,
    weight: 700,
  });

  // Three floating isolated 3D Rank-1 mini-surfaces: i = 1, 2, ..., B
  const miniCxs = [1155, 1430, 1705];
  const miniLabels = [`v^{(1)} z^{(1)\\top}`, `v^{(2)} z^{(2)\\top}`, `v^{(B)} z^{(B)\\top}`];
  const miniColors: readonly [string, string][] = [
    [P.cyan, P.blue],
    [P.lightCyan, P.blue],
    [P.gold, P.orange],
  ];

  for (let m = 0; m < 3; m++) {
    const showA = m === 0 ? aRank : Math.max(aRank * 0.45, tMini);
    const camMini = makeCam3D({
      yaw,
      pitch: 0.46,
      dist: 5.4,
      cx: miniCxs[m],
      cy: 472,
      scale: 390,
      target: [0, 0, 0.42],
    });
    drawGrid3D(g, camMini, {
      xRange: [-1.1, 1.1],
      yRange: [-1.1, 1.1],
      z: 0,
      stepX: 0.55,
      stepY: 0.55,
      color: P.axis,
      borderColor: miniColors[m][0],
      a: showA * 0.3,
      borderAlpha: showA * 0.62,
      st: 1.0,
      main: true,
    });
    drawSurface3D(g, camMini, (u, v): Vec3 => [u, v, rankOneSurface(m, u, v)], [-1.05, 1.05], [-1.05, 1.05], {
      nu: 10,
      nv: 10,
      color: miniColors[m][0],
      color2: miniColors[m][1],
      wireColor: miniColors[m][0],
      wireSt: 0.55,
      a: showA * 0.62,
      shadeStrength: 0.48,
      zClip: [0.04, 1.35],
      yMaxScreen: 700,
      main: true,
    });
    g.tex(miniLabels[m], miniCxs[m], 628, 25, 'formula', {
      color: miniColors[m][0],
      a: showA,
    });
  }
  // Subtle ellipsis between surface 2 and B
  g.tex('\\cdots', 1568, 472, 30, 'formula', {color: P.gloss, a: Math.max(aRank * 0.4, tMini)});

  // Bottom-right note safely away from center countdown ring
  safeText(g, 'Isolated Rank-1 Surfaces', 1430, 702, 23, 'anchor', {
    color: P.gloss,
    a: Math.max(aRank * 0.55, tMini * 0.9),
  });
}

// ===========================================================================
// s10 · from_single_example_to_batch_parallelism (2616f) — 3D Math Spectacle
// ===========================================================================
function fromSingleExampleToBatchParallelism(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tStack = on(b, 'stackX', 120); // smooth column vectors sliding into matrix X (378..498)
  const wGemm = on(b, 'denseGemm', 48); // 816..864
  const tFocus = on(b, 'focus', 48);
  const tRank1 = on(b, 'rankOneRecall', 48);
  const wFuse = on(b, 'fuseBatch', 54); // 1794..1848
  const fuseMorph = ease(clamp((b.frame - 1794) / 300)); // 1794..2094, locks at 1.0 -> 0 shimmer!
  const wBound = on(b, 'rankBound', 48); // 2208..2256
  const tClimax = on(b, 'climax', 48);

  // Smooth one-way 3D orbital settle (0..640f -> locks permanently for 0 shimmer!)
  const camSettle = ease(clamp(b.frame / 640));
  const cam3D = makeCam3D({
    yaw: mix(-0.88, -0.60, camSettle),
    pitch: mix(0.38, 0.45, camSettle),
    dist: 5.4,
    cx: 1430,
    cy: 432,
    scale: 810,
    target: [0, 0, 0.54],
  });

  // =========================================================================
  // LEFT HALF (x = 76..900): Vectorized Matrix Packing + Full-Throttle GPU GEMM
  // =========================================================================
  const packY = 128;
  const packH = 178;
  const wMatX = 120;
  const wMatW = 196;

  // Weight matrix W (left of X)
  drawMatrixBox(g, wMatX, packY, wMatW, packH, 4, 4, P.gold, P.orange, {
    a: Math.max(intro * 0.72, wGemm),
    glow: 12 * wGemm,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{W}`, wMatX + wMatW * 0.5, packY + packH * 0.5, 34, 'formula', {a: intro});

  // B column vectors sliding horizontally together to fuse into dense matrix X!
  const nCols = 6;
  const colW = 42;
  const xStartPacked = 392;
  const xPackedW = nCols * colW; // 252
  const extraGap = mix(34, 0, tStack);

  for (let c = 0; c < nCols; c++) {
    const cx = xStartPacked + c * (colW + extraGap) + colW * 0.5;
    drawVectorColumn(g, cx, packY + packH * 0.5, packH, colW - 4, 4, P.cyan, {
      a: intro * 0.92,
      glow: 10 * tStack,
      main: true,
    });
    if (extraGap > 6) {
      g.tex(`x^{(${c + 1})}`, cx, packY - 24, 20, 'formula', {
        color: P.lightCyan,
        a: intro * clamp(extraGap / 20),
      });
    }
  }
  // Unified dense matrix X frame + label once columns pack together
  if (tStack > 0.35) {
    const packA = ease((tStack - 0.35) / 0.65);
    g.rect([xStartPacked - 2, packY - 2, xPackedW + 4, packH + 4], P.lightCyan, 2.4, packA * 0.95, true, false, 12 * packA);
    g.tex(`\\textcolor{${P.cyan}}{X} \\in \\mathbb{R}^{d \\times B}`, xStartPacked + xPackedW * 0.5, packY - 28, 26, 'formula', {
      a: packA,
    });
  }

  // Resulting dense output matrix Z = WX + b~
  if (wGemm > 0.05) {
    g.tex('=', 674, packY + packH * 0.5, 32, 'formula', {color: P.white, a: wGemm});
    drawMatrixBox(g, 706, packY, 178, packH, 4, 5, P.green, P.cyan, {
      a: wGemm,
      glow: 14 * tFocus,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{Z}`, 795, packY + packH * 0.5, 34, 'formula', {a: wGemm});
  }

  // Dense GEMM equation right below packing diagram
  if (wGemm > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{Z} = \\textcolor{${P.gold}}{W}\\,\\textcolor{${P.cyan}}{X} + \\tilde{b}`,
      496,
      368,
      36,
      'formula',
      {a: clamp(wGemm * 1.7), write: wGemm, glow: 8},
    );
  }

  // Full-Throttle 12 x 6 GPU Core Array (visual payoff from s09!)
  // Smooth diagonal wake-up wave from f=816..1180, locking 100% lit before f=1200!
  const gpuX0 = 112;
  const gpuY0 = 434;
  const cellW = 62;
  const cellH = 54;
  const gpuW = GPU_COLS * cellW; // 744
  const gpuH = GPU_ROWS * cellH; // 324
  const gpuWave = ease(clamp((b.frame - 816) / 340));

  g.rect([gpuX0 - 10, gpuY0 - 10, gpuW + 20, gpuH + 20], P.cyan, 2.0, Math.max(intro * 0.45, wGemm * 0.92), true, false, 10 * tFocus);
  for (let r = 0; r < GPU_ROWS; r++) {
    for (let c = 0; c < GPU_COLS; c++) {
      const cx = gpuX0 + c * cellW + 5;
      const cy = gpuY0 + r * cellH + 5;
      const delay = gpuCoreWakeDelay(r, c);
      const lit = ease(clamp((gpuWave - delay) / 0.28));
      const coreCol = (r + c) % 3 === 0 ? P.gold : P.cyan;
      // Dim baseline
      g.data([cx, cy, cellW - 10, cellH - 10], P.axis, intro * 0.16 * (1 - lit), 0);
      g.rect([cx, cy, cellW - 10, cellH - 10], P.axis, 1.0, 0.38 * (1 - lit), false);
      // Full parallel luminous core
      if (lit > 0.01) {
        g.data([cx, cy, cellW - 10, cellH - 10], coreCol, lit * (0.42 + 0.45 * ((r * 3 + c) % 4) / 3), 8 * lit * tFocus);
        g.rect([cx, cy, cellW - 10, cellH - 10], coreCol, 1.1, 0.83 * lit, false);
      }
    }
  }
  safeText(g, 'Dense GEMM · Full GPU Parallelism', gpuX0 + gpuW * 0.5, 810, 24, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.45, wGemm),
    weight: 700,
  });

  // =========================================================================
  // RIGHT HALF (x = 960..1860): 3D Rank-1 -> High-Rank Gradient Surface Fusion
  // =========================================================================
  // Top-right batch gradient matrix equation (mutually exclusive phaseSwap handoff!)
  const [outR1, inFuse] = phaseSwap(wFuse);
  if (tRank1 * outR1 > 0.005) {
    g.tex(
      `\\text{Single Example: } \\textcolor{${P.coral}}{v}\\,\\textcolor{${P.cyan}}{z^{\\top}} \\; (\\mathrm{rank} = 1)`,
      1430,
      104,
      30,
      'formula',
      {color: P.gloss, a: tRank1 * outR1},
    );
  }
  if (inFuse > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial W}} = \\sum_{i=1}^{B} \\textcolor{${P.coral}}{v^{(i)}} \\textcolor{${P.cyan}}{z^{(i)\\top}} = \\textcolor{${P.coral}}{V}\\,\\textcolor{${P.cyan}}{Z^{\\top}}`,
      1430,
      104,
      36,
      'formula',
      {a: clamp(inFuse * 1.6), write: inFuse, glow: 10},
    );
  }

  // 3D Reference Grid & Axes
  drawGrid3D(g, cam3D, {
    xRange: [-1.32, 1.32],
    yRange: [-1.32, 1.32],
    z: 0,
    stepX: 0.528,
    stepY: 0.528,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.36,
    borderAlpha: intro * 0.72,
    main: true,
  });
  drawAxes3D(g, cam3D, {
    xRange: [-1.32, 1.32],
    yRange: [-1.32, 1.32],
    zRange: [0, 1.65],
    origin: [-1.32, -1.32, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.82,
    st: 1.9,
    main: true,
  });

  // Painter-sorted 3D Surface smoothly morphing from Rank-1 ridge -> Rich High-Rank Landscape!
  const [aSurfCyan, aSurfGold] = crossfade(fuseMorph);
  if (aSurfCyan > 0.01) {
    drawSurface3D(
      g,
      cam3D,
      (u, v): Vec3 => [u, v, batchHighRankSurface(u, v, fuseMorph)],
      [-1.25, 1.25],
      [-1.25, 1.25],
      {
        nu: 18,
        nv: 18,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: intro * 0.62 * aSurfCyan,
        shadeStrength: 0.5,
        zClip: [0.04, 1.65],
        yMaxScreen: 750,
        main: true,
      },
    );
  }
  if (aSurfGold > 0.01) {
    drawSurface3D(
      g,
      cam3D,
      (u, v): Vec3 => [u, v, batchHighRankSurface(u, v, fuseMorph)],
      [-1.25, 1.25],
      [-1.25, 1.25],
      {
        nu: 18,
        nv: 18,
        color: P.gold,
        color2: P.cyan,
        wireColor: P.gold,
        wireSt: 0.7,
        a: intro * 0.68 * aSurfGold,
        shadeStrength: 0.52,
        zClip: [0.04, 1.65],
        yMaxScreen: 750,
        main: true,
      },
    );
  }

  // Luminous golden crest slices highlighting multi-mode structure as rank rises!
  if (fuseMorph > 0.08) {
    drawCurve3D(g, cam3D, sampleSurfaceCurve(0.25, fuseMorph), P.gold, {
      st: 3.4,
      a: fuseMorph * 0.92,
      glow: 12,
      main: true,
    });
    drawCurve3D(g, cam3D, sampleSurfaceCurve(-0.52, fuseMorph), P.coral, {
      st: 3.0,
      a: fuseMorph * 0.88,
      glow: 10,
      main: true,
    });
  }

  // Bottom-Right Climax Rank Bound Equation
  if (wBound > 0.005) {
    g.tex(
      `\\mathrm{rank}\\!\\left(\\frac{\\partial J}{\\partial W}\\right) \\le \\min(\\textcolor{${P.gold}}{B},\\, \\textcolor{${P.cyan}}{n},\\, \\textcolor{${P.green}}{m})`,
      1430,
      786,
      36,
      'formula',
      {a: clamp(wBound * 1.7), write: wBound, glow: 10},
    );
    safeText(g, 'Higher-Rank Update', 1430, 844, 24, 'anchor', {
      color: P.gold,
      a: Math.max(wBound * 0.85, tClimax),
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  mlp_architecture_forward_eqs: mlpArchitectureForwardEqs,
  mlp_forward_cache_tape: mlpForwardCacheTape,
  mlp_backward_seed_logistic: mlpBackwardSeedLogistic,
  mlp_activation_recursion_step: mlpActivationRecursionStep,
  mlp_parameter_gradients_step: mlpParameterGradientsStep,
  algorithm_3_interleaved_loop: algorithm3InterleavedLoop,
  tracing_concrete_three_layer_mlp: tracingConcreteThreeLayerMlp,
  gradient_flow_and_vanishing_intuition: gradientFlowAndVanishingIntuition,
  batch_rank_and_vectorization_question: batchRankAndVectorizationQuestion,
  from_single_example_to_batch_parallelism: fromSingleExampleToBatchParallelism,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
